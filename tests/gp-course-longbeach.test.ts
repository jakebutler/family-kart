import { beforeAll, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { gpBot, type GpSkill } from '../packages/gp/ai'
import { auditCourse, auditRace } from '../packages/gp/audit'
import {
  BAIL,
  BOW,
  BUMP,
  DRAIN,
  LANES,
  LIFT,
  longbeachCourse as course,
  PIPE0,
  PIPE1,
  RIDE,
  SHOP,
  TOP,
} from '../packages/gp/courses/longbeach'
import { initGp, stepGp } from '../packages/gp/race'
import { place } from '../packages/gp/rides/mag'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import { createRace } from '../packages/sim'
import '../packages/view/gp/themes/longbeach'

const track = compileTrack(course)

/** Two ways past a stretch of road: how long each takes, by who took it. */
type Way = {
  name: string
  s0: number
  s1: number
  at: number
  first(lat: number, y: number): boolean
}
const WAYS: Way[] = [
  {
    name: 'lift',
    s0: LIFT,
    s1: LIFT + 72,
    at: LIFT + 36,
    first: (l) => l < 0,
  },
  {
    name: 'sun deck',
    s0: BAIL + 26,
    s1: BOW,
    at: BAIL + 78,
    first: (l) => l < -8.8,
  },
  {
    name: "Julia's shop",
    s0: SHOP - 8,
    s1: SHOP + 36,
    at: SHOP + 14,
    first: (l) => l < -8.7,
  },
]

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1)

/** Races four computer drivers and times both ways of every split. */
function race(skill: GpSkill, cornering: 0 | 1 | 2, seeds: number[]) {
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
            pick[j][k.seat] = w.first(lat, k.y) ? 0 : 1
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
  return { ends, took }
}

describe('Retro Row GP', () => {
  const runs = {} as Record<GpSkill, ReturnType<typeof race>>
  beforeAll(() => {
    runs.easy = race('easy', 0, [1, 2, 3])
    runs.normal = race('normal', 1, [1, 2, 3, 4])
    runs.hard = race('hard', 2, [1, 2, 3])
    // Ten races take long on a machine that has other work to do.
  }, 900_000)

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
      expect(share, `${w.name}: share`).toBeGreaterThan(0.12)
      expect(share, `${w.name}: share`).toBeLessThan(0.88)
      expect(Math.abs(mean(a) - mean(b)), `${w.name}: gap`).toBeLessThan(1.1)
    })
  })

  it('keeps the race open', () => {
    const r = auditRace(course, [11, 23, 37])
    expect(r.leads).toBeGreaterThan(2)
    expect(r.rescues).toBeLessThan(0.2)
    expect(r.quiet.seconds).toBeLessThan(5)
    // The bold lanes are worth having, and so are the safe ones.
    for (const share of r.used.decks) {
      expect(share).toBeGreaterThan(0.08)
      expect(share).toBeLessThan(0.92)
    }
  })

  it('rides like a coaster, and turns over twice', () => {
    const y = (s: number) => at(track, s, 0).y
    // Up the hill, over the top, and down in the length of a breath.
    expect(y(TOP) - y(LIFT)).toBeGreaterThan(22)
    expect(y(RIDE.over) - y(RIDE.flat)).toBeGreaterThan(25)
    const up = (s: number) => place(track, s, 0).uy
    const least = (s0: number, s1: number) => {
      let low = 1
      for (let s = s0; s < s1; s += 2) low = Math.min(low, up(s))
      return low
    }
    expect(least(RIDE.loop, RIDE.gap)).toBeLessThan(-0.95)
    expect(least(RIDE.screw, RIDE.end)).toBeLessThan(-0.9)
    // Off a real bow into a wave that one can drive right round.
    expect(y(BOW) - y(PIPE0)).toBeGreaterThan(10)
    const pipe = track.rides?.find((r) => r.kind === 'mag' && r.pipe)
    expect(pipe).toMatchObject({ s0: PIPE0, s1: PIPE1 })
    expect(PIPE1 - PIPE0).toBeGreaterThan(240)
  })

  it('has a pinball table as wide as a street and as long as two', () => {
    expect(DRAIN - LANES).toBeGreaterThan(200)
    for (let s = LANES + 8; s < DRAIN - 30; s += 10) {
      const p = track.samples[s / 2]
      expect(p.leftW + p.rightW).toBeGreaterThan(20)
    }
    const looks = track.hazards
      .filter((h) => h.s > LANES && h.s < DRAIN)
      .map((h) => h.look)
    for (const look of ['bumper', 'sling', 'flipper', 'longflipper', 'target'])
      expect(looks).toContain(look)
    const bumpers = track.hazards.filter((h) => h.look === 'bumper')
    expect(bumpers.length).toBeGreaterThan(2)
    expect(bumpers[0].s).toBe(BUMP)
  })

  it('has more balls on the table, and ghosts on deck, on the last lap', () => {
    const last = track.hazards.filter((h) => h.lap0 === 3).map((h) => h.look)
    expect(last).toContain('pinball')
    expect(last).toContain('ghosts')
  })

  it('says something kind or silly to whoever runs into things', () => {
    for (const h of track.hazards) {
      if (h.kind === 'wind' || h.kind === 'zone') continue
      const text = h.ouch ?? h.cheer ?? ''
      expect(text, h.look).toMatch(/^.{4,18}$/)
    }
  })
})

describe('nobody hangs or falls in Long Beach', () => {
  type Drive = (t: number) => Partial<Input>
  const hands: Record<string, Drive> = {
    left: () => ({ steer: -1 }),
    right: () => ({ steer: 1 }),
    waving: (t) => ({ steer: Math.floor(t / 23) % 2 ? 1 : -1 }),
    'on the brake': () => ({ gas: false, brake: true }),
    asleep: () => ({ gas: false }),
  }
  const mags = (course.rides ?? []).filter((r) => r.kind === 'mag')

  it.each(mags.map((r) => ({ r, what: `${r.look ?? 'mag'} at ${r.s0}` })))(
    '$what',
    ({ r }) => {
      for (const [name, hand] of Object.entries(hands))
        for (const share of [0.02, 0.2, 0.34, 0.5, 0.75]) {
          const from = Math.round(r.s0 + (r.s1 - r.s0) * share)
          const where = `${name} from ${from}`
          const race = createRace([0], 5)
          race.cpu = [0]
          initGp(race, track, {
            klass: 'rally',
            laps: 3,
            hazards: true,
            tune: defaultTune(),
            liveTune: false,
            assists: [false, false, false, false],
            autoGas: [false, false, false, false],
          })
          const gp = race.gp!
          const k = gp.karts[0]
          const inputs = new Map<number, Input>()
          while (gp.flow === 'countdown') stepGp(race, inputs)
          const f = place(track, from, 0)
          Object.assign(k, { x: f.x, y: f.y, z: f.z, vx: 0, vy: 0, vz: 0 })
          k.yaw = Math.atan2(f.fx, -f.fz)
          k.wrapS = from
          k.projI = Math.round(from / 2)
          let still = 0
          let last = from
          for (let t = 0; t < 60 * 60 && k.wrapS < r.s1; t++) {
            // It has not passed the start line, so the race takes it for lost.
            k.lostTicks = 0
            const own = { steer: 0, gas: true, brake: false, ...hand(t) }
            inputs.set(0, own as Input)
            stepGp(race, inputs)
            for (const e of gp.events) expect(e.kind, where).not.toBe('rescue')
            still = k.wrapS > last + 0.02 ? 0 : still + 1
            last = Math.max(last, k.wrapS)
            expect(still, `${where} at ${k.wrapS}`).toBeLessThan(90)
          }
          expect(k.wrapS, where).toBeGreaterThanOrEqual(r.s1)
        }
    },
    240_000,
  )
})
