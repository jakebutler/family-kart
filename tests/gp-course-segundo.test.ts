import { beforeAll, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { gpBot, type GpSkill } from '../packages/gp/ai'
import { auditCourse, auditRace } from '../packages/gp/audit'
import {
  SEGUNDO,
  segundoCourse as course,
} from '../packages/gp/courses/segundo'
import { initGp, stepGp } from '../packages/gp/race'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import { createRace } from '../packages/sim'

const track = compileTrack(course)

/** Two ways past a stretch of road: how long each takes, by who took it. */
type Way = {
  name: string
  s0: number
  s1: number
  at: number
  /** Did this kart take the first way? `up` is its height over the road. */
  first(lat: number, up: number): boolean
}
const { xray, carousel, cabin, nose, solar, lab } = SEGUNDO
const WAYS: Way[] = [
  {
    name: 'belts',
    s0: xray,
    s1: carousel,
    at: xray + 64,
    first: (l) => l < 0,
  },
  {
    name: 'aisles',
    s0: carousel + 20,
    s1: nose,
    at: cabin[0] + 36,
    first: (l) => l < 0,
  },
  {
    name: 'modules',
    s0: solar - 20,
    s1: lab + 10,
    at: solar + 30,
    first: (l) => l < 0,
  },
]

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1)

/**
 * Races four computer drivers and times both ways of every split. It pauses
 * after each race, so that the test runner hears from it on a busy machine.
 */
async function race(skill: GpSkill, cornering: 0 | 1 | 2, seeds: number[]) {
  const ends: number[] = []
  const took = WAYS.map(() => [[], []] as [number[], number[]])
  for (const seed of seeds) {
    const r = createRace([0, 1, 2, 3], seed)
    r.cpu = [0, 1, 2, 3]
    initGp(r, track, {
      klass: 'rally',
      laps: 3,
      hazards: true,
      tune: defaultTune(),
      liveTune: false,
      cornering,
      assists: [false, false, false, false],
      autoGas: [false, false, false, false],
    })
    const gp = r.gp!
    const inputs = new Map<number, Input>()
    const from = WAYS.map(() => [0, 0, 0, 0])
    const pick = WAYS.map(() => [-1, -1, -1, -1])
    const was = [0, 0, 0, 0]
    for (let i = 0; i < 400 * 60 && !r.done; i++) {
      for (let s = 0; s < 4; s++) inputs.set(s, gpBot(r, s, skill))
      stepGp(r, inputs)
      for (const k of gp.karts) {
        if (k.lap < 1) continue
        const [a, s] = [was[k.seat], k.wrapS]
        was[k.seat] = s
        const past = (q: number) => a < q && s >= q && s < q + 20
        WAYS.forEach((w, j) => {
          if (past(w.s0)) {
            from[j][k.seat] = r.tick
            pick[j][k.seat] = -1
          }
          if (past(w.at)) {
            const p = at(track, s, 0)
            const lat =
              (k.x - p.x) * Math.cos(p.yaw) + (k.z - p.z) * Math.sin(p.yaw)
            pick[j][k.seat] = w.first(lat, k.y - p.y) ? 0 : 1
          }
          const way = pick[j][k.seat]
          if (past(w.s1) && way >= 0)
            took[j][way].push((r.tick - from[j][k.seat]) / 60)
        })
      }
    }
    for (const k of r.karts)
      ends.push(k.finish === null ? 999 : k.finish / 1000)
    await new Promise((go) => setTimeout(go))
  }
  return { ends, took }
}

describe('Jetstream Junction GP', () => {
  const runs = {} as Record<GpSkill, Awaited<ReturnType<typeof race>>>
  beforeAll(async () => {
    runs.easy = await race('easy', 0, [1, 2, 3])
    runs.normal = await race('normal', 1, [1, 2, 3, 4])
    runs.hard = await race('hard', 2, [1, 2, 3])
    // Ten whole races: a minute or two on a quiet machine. The limit is for one
    // that is busy with other things, and only there to end a race that hangs.
  }, 1_200_000)

  it('has a road without errors', () => {
    // The audit measures the outside of the wheel like a level road.
    const errors = auditCourse(course).filter(
      (f) => f.level === 'error' && (f.s < SEGUNDO.lab || f.s > SEGUNDO.wheel),
    )
    expect(errors).toEqual([])
  })

  it('brings every driver home on every level', () => {
    for (const { ends } of Object.values(runs))
      expect(Math.max(...ends)).toBeLessThan(240)
  })

  it('is quicker for Expert than for Standard, and for Standard than Family', () => {
    expect(mean(runs.hard.ends)).toBeLessThan(mean(runs.normal.ends))
    expect(mean(runs.normal.ends)).toBeLessThan(mean(runs.easy.ends))
  })

  it('has two good ways past each split', () => {
    WAYS.forEach((w, j) => {
      const all = Object.values(runs).map((r) => r.took[j])
      const [a, b] = [0, 1].map((k) => all.flatMap((t) => t[k]))
      const share = a.length / (a.length + b.length)
      const note = `${w.name}: ${a.length} took ${mean(a).toFixed(2)} s, ${b.length} took ${mean(b).toFixed(2)} s`
      expect(share, note).toBeGreaterThan(0.12)
      expect(share, note).toBeLessThan(0.88)
      expect(Math.abs(mean(a) - mean(b)), note).toBeLessThan(1.1)
    })
  })

  it('keeps the race open', () => {
    const r = auditRace(course, [11, 23, 37])
    expect(r.leads).toBeGreaterThan(2)
    expect(r.rescues).toBeLessThan(0.2)
    expect(r.quiet.seconds).toBeLessThan(5)
    // Three more whole races, so it may take as long as those above.
  }, 600_000)

  it('goes up to orbit, round the wheel and home', () => {
    const y = (s: number) => at(track, s, 0).y
    expect(y(SEGUNDO.dock) - y(SEGUNDO.runway)).toBeGreaterThan(300)
    // Half-way round the wheel karts hang below it with their heads down.
    const low = track.samples[(SEGUNDO.lab + SEGUNDO.wheel) / 4]
    expect(low.mag).toBeTruthy()
    expect(y(SEGUNDO.lab) - low.y).toBeGreaterThan(50)
    expect(y(SEGUNDO.beach)).toBeLessThan(6)
  })

  it('says something kind or silly to whoever runs into things', () => {
    for (const h of track.hazards) {
      if (h.kind === 'wind' || h.kind === 'zone') continue
      const text = h.ouch ?? h.cheer ?? ''
      expect(text, h.look).toMatch(/^.{4,22}$/)
    }
  })
})
