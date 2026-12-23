import { beforeAll, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { gpBot, type GpSkill } from '../packages/gp/ai'
import { auditCourse, auditRace } from '../packages/gp/audit'
import {
  JET_LANE,
  SEGUNDO,
  segundoCourse as course,
} from '../packages/gp/courses/segundo'
import { hazardPose } from '../packages/gp/hazards'
import { initGp, stepGp } from '../packages/gp/race'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import type { GpKart } from '../packages/gp/types'
import { createRace } from '../packages/sim'
import { flight, party, watch } from '../packages/view/gp/themes/segundo/story'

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
const WAYS: Way[] = [
  { name: 'island', s0: 30, s1: 90, at: 63, first: (l) => l < 0 },
  { name: 'carousel', s0: 140, s1: 240, at: 193, first: (l) => l < 0 },
  { name: 'lounge', s0: 380, s1: 510, at: 450, first: (_, up) => up > 2 },
  { name: 'boardwalk', s0: 1060, s1: 1130, at: 1095, first: (l) => l > 5 },
]

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1)

/** Races four computer drivers and times both ways of every split. */
function race(skill: GpSkill, cornering: 0 | 1 | 2, seeds: number[]) {
  const ends: number[] = []
  const took = WAYS.map(() => [[], []] as [number[], number[]])
  /** Ticks at which somebody left the runway. */
  const flights: number[] = []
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
        if (past(SEGUNDO.lip)) flights.push(r.tick)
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
  }
  return { ends, took, flights }
}

describe('Jetstream Junction GP', () => {
  const runs = {} as Record<GpSkill, ReturnType<typeof race>>
  beforeAll(() => {
    runs.easy = race('easy', 0, [1, 2, 3])
    runs.normal = race('normal', 1, [1, 2, 3, 4])
    runs.hard = race('hard', 2, [1, 2, 3])
  })

  it('has a road without errors', () => {
    const errors = auditCourse(course).filter((f) => f.level === 'error')
    expect(errors).toEqual([])
  })

  it('brings every driver home on every level', () => {
    for (const { ends } of Object.values(runs))
      expect(Math.max(...ends)).toBeLessThan(215)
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

  it('gives everybody a jet to race into the air, first or last', () => {
    const { flights } = runs.normal
    expect(flights.length).toBeGreaterThan(40)
    for (const tick of flights) {
      const gaps = hazardPose(track, tick, true)
        .filter((p) => p.look?.startsWith('jet') && p.active)
        .map((p) => Math.abs(p.s - SEGUNDO.lip))
      expect(Math.min(...gaps)).toBeLessThan(30)
    }
    // Their wings pass over the road and their wheels do not.
    expect(JET_LANE).toBeGreaterThan(at(track, 600, 0).rightW + 8)
  })

  it('keeps the race open', () => {
    const r = auditRace(course, [11, 23, 37])
    expect(r.leads).toBeGreaterThan(2)
    expect(r.rescues).toBeLessThan(0.2)
    expect(r.quiet.seconds).toBeLessThan(5)
  })

  it('takes off, flies and dives', () => {
    const y = (s: number) => at(track, s, 0).y
    const { lip, water, bluff, bridge } = SEGUNDO
    expect(y(lip)).toBeGreaterThan(24)
    expect(y(lip) - y(780)).toBeGreaterThan(20)
    expect(y((water[0] + water[1]) / 2)).toBeLessThan(-6)
    expect(y(bridge) - y(bluff)).toBeGreaterThan(8)
  })

  it('says something kind or silly to whoever runs into things', () => {
    for (const h of track.hazards) {
      if (h.kind === 'wind' || h.kind === 'zone') continue
      const text = h.ouch ?? h.cheer ?? ''
      expect(text, h.look).toMatch(/^.{4,22}$/)
    }
  })

  it('sends up a rocket for late drivers too, but only on the last lap', () => {
    // Two karts at 25 m/s, the second far behind the first.
    const GAP = 20
    const seen: number[][] = [[], []]
    const play = (lap: number) => {
      for (let tick = 0; tick < 60 * 50; tick++) {
        const karts = [0, GAP].map((late) => {
          const s = 900 + 25 * (tick / 60 - late)
          return { lap: s < 1300 ? lap : lap + 1, wrapS: s % 1300 } as GpKart
        })
        watch(karts, tick, lap)
        const t = flight(tick)
        if (t === null || t < 0 || t > 3) continue
        // It leaves while they are on the sand, with the sky before them.
        karts.forEach((k, i) => {
          if (k.wrapS > 990 && k.wrapS < 1190) seen[i].push(tick)
        })
      }
    }
    play(2)
    expect(seen.flat()).toEqual([])
    expect(party()).toBe(false)
    play(3)
    expect(seen[0].length).toBeGreaterThan(60)
    expect(seen[1].length).toBeGreaterThan(60)
    expect(party()).toBe(true)
  })
})
