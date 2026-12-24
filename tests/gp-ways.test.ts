// Ways to move that are no driving: in a ball, up the walls of a flume, out of
// a cannon, with little gravity, and at toy size.
import { afterEach, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { gpBot } from '../packages/gp/ai'
import { LABS } from '../packages/gp/courses/labs'
import { lab2Course, RUN, SHOT } from '../packages/gp/courses/lab2'
import { hashGp } from '../packages/gp/hash'
import { stepGp } from '../packages/gp/race'
import { BALL_R, inBall } from '../packages/gp/rides/ball'
import { flightAt, flightHeight } from '../packages/gp/rides/cannon'
import { flickerOf, gravityAt } from '../packages/gp/rides/gravity'
import { smallAt } from '../packages/gp/rides/small'
import type { GpRide } from '../packages/gp/rides/types'
import { setGpTrack } from '../packages/gp/session'
import { at, compileTrack, groundHeight, project } from '../packages/gp/track'
import {
  type GpBlock,
  type GpEvent,
  type GpHit,
  type GpKart,
  GP_ZONE,
  type GpTrack,
} from '../packages/gp/types'
import { applyGpView, compactGpView } from '../packages/gp/view-codec'
import { drive, flat, put, startAt } from './gp-drive'

afterEach(() => {
  setGpTrack(null)
})

const rides = (...list: GpRide[]) => flat([], { rides: list })
const where = (track: GpTrack, k: GpKart) =>
  project(track, k.x, k.y, k.z, k.projI, 0, { sample: {} } as GpHit)
const kinds = (events: GpEvent[]) => events.map((e) => e.kind)
const speed = (k: GpKart) => Math.hypot(k.vx, k.vz)

/** All four drive by themselves for a while. */
function race4(
  track: GpTrack,
  ticks: number,
  each?: (gp: { karts: GpKart[]; events: GpEvent[] }) => void,
  s = 60,
) {
  const race = startAt(track)
  race.cpu = [0, 1, 2, 3]
  race.gp!.karts.forEach((k, i) => put(track, k, s - i * 6, i * 2 - 3, 20))
  const inputs = new Map<number, Input>()
  for (let t = 0; t < ticks; t++) {
    for (const k of race.gp!.karts)
      inputs.set(k.seat, gpBot(race, k.seat, 'normal'))
    stepGp(race, inputs)
    each?.(race.gp!)
  }
  return race
}

describe('in a ball', () => {
  const track = () => rides({ kind: 'ball', s0: 90, s1: 290 })

  it('packs a kart, rolls it on and squeezes it out with a boost', () => {
    const t = track()
    const race = startAt(t)
    const k = race.gp!.karts[0]
    put(t, k, 80, 0, 20)
    let least = Infinity
    let balls = 0
    const events = drive(race, 720, {}, () => {
      if (!inBall(t, k)) return
      balls++
      least = Math.min(least, speed(k))
      expect(k.girth).toBe(BALL_R)
    })
    expect(balls).toBeGreaterThan(300)
    // Without a finger on the gas.
    expect(least).toBeGreaterThan(6.5)
    expect(kinds(events)).toContain('squeeze')
    expect(k.girth).toBeUndefined()
    expect(k.ride).toBeUndefined()
  })

  it('swings back from a wall and never gets out', () => {
    const t = track()
    const race = startAt(t)
    const k = race.gp!.karts[0]
    put(t, k, 100, 0, 20)
    const events = drive(race, 400, { steer: 1 }, () => {
      if (inBall(t, k))
        expect(Math.abs(where(t, k).lateral)).toBeLessThan(9.4 - BALL_R + 0.1)
    })
    expect(events.some((e) => e.kind === 'bounce' && e.b === 0)).toBe(true)
    expect(kinds(events)).not.toContain('rescue')
  })

  it('knocks others aside, and both roll on', () => {
    const t = track()
    const race = startAt(t)
    const [a, b] = race.gp!.karts
    put(t, a, 110, -3, 20)
    put(t, b, 110, 3, 20)
    const inputs = new Map<number, Input>([
      [0, { steer: 1, brake: false }],
      [1, { steer: -1, brake: false }],
    ])
    let hits = 0
    let apart = 0
    for (let i = 0; i < 180; i++) {
      stepGp(race, inputs)
      hits += race.gp!.events.filter(
        (e) => e.kind === 'bounce' && e.b === 1,
      ).length
      if (hits) apart = Math.max(apart, Math.hypot(a.x - b.x, a.z - b.z))
      expect(Math.min(speed(a), speed(b))).toBeGreaterThan(6.5)
    }
    expect(hits).toBeGreaterThan(1)
    expect(apart).toBeGreaterThan(BALL_R * 2 + 1.5)
  })

  it('takes every chute of a split', () => {
    const wall = (lat0: number): GpBlock => ({
      s0: 200,
      s1: 240,
      lat0,
      lat1: lat0 + 0.8,
      look: 'divider',
    })
    const t = flat([], {
      rides: [{ kind: 'ball', s0: 90, s1: 290 }],
      blocks: [wall(-3), wall(2.2)],
    })
    const ways = new Set<number>()
    race4(t, 900, (gp) => {
      for (const k of gp.karts) {
        const { s, lateral } = where(t, k)
        if (s > 215 && s < 225)
          ways.add(lateral < -3 ? -1 : lateral > 3 ? 1 : 0)
      }
    })
    expect(ways.size).toBeGreaterThan(1)
  })
})

describe('a trough', () => {
  const t = rides({
    kind: 'trough',
    s0: 60,
    s1: 290,
    left: 5,
    right: [
      [80, 2],
      [200, 6],
    ],
  })

  it('stands up at the sides by as much as its keys say', () => {
    const up = (s: number, lat: number) => at(t, s, lat).y - at(t, s, 0).y
    expect(up(150, -8)).toBeCloseTo(5, 1)
    expect(up(220, 8)).toBeCloseTo(6, 1)
    expect(up(100, 8)).toBeLessThan(up(180, 8))
    expect(up(150, 0.5)).toBeCloseTo(0, 5)
    expect(at(t, 40, 8).y).toBeCloseTo(0, 5)
  })

  it('carries karts up its walls and lets them down again', () => {
    const race = startAt(t)
    const [k, ...others] = race.gp!.karts
    // Close behind, or the wind for whoever is left alone would blow.
    others.forEach((o, i) => put(t, o, 20 - i * 6, 0, 0))
    put(t, k, 90, 0, 22)
    let top = 0
    drive(race, 50, { gas: true, steer: -1 })
    drive(race, 200, { gas: true }, () => {
      const hit = where(t, k)
      top = Math.max(top, hit.lateral < 0 ? -hit.lateral : 0)
      expect(k.y).toBeGreaterThan(groundHeight(t, hit, k.y) - 0.1)
    })
    expect(top).toBeGreaterThan(4)
    expect(Math.abs(where(t, k).lateral)).toBeLessThan(8)
    expect(k.mode).not.toBe('rescue')
  })
})

describe('a cannon', () => {
  const t = compileTrack(lab2Course)
  const shot = t.rides!.find((r) => r.kind === 'cannon')!

  it('never misses, whatever the driver does', () => {
    for (const steer of [-1, 0, 1]) {
      const race = startAt(t)
      const k = race.gp!.karts[0]
      put(t, k, SHOT.s0 - 12, steer * -4, 20)
      let far = k.wrapS
      const events = drive(race, 420, { gas: true, steer }, () => {
        if (k.wrapS > SHOT.s1 + 5) return
        // It climbs, and its place on the lap only ever grows, but for the
        // few centimetres by which the barrel pulls it to the middle.
        expect(k.wrapS).toBeGreaterThanOrEqual(far - 0.1)
        far = k.wrapS
      })
      expect(kinds(events)).toContain('launch')
      expect(kinds(events)).not.toContain('rescue')
      expect(where(t, k).s).toBeGreaterThan(SHOT.s1)
    }
  })

  it('takes the time that the course says', () => {
    const race = startAt(t)
    const k = race.gp!.karts[0]
    put(t, k, SHOT.s0 - 4, 0, 20)
    let on = 0
    drive(race, 420, { gas: true }, () => {
      if (k.ride !== undefined) on++
    })
    const { seconds, hold = 0 } = shot as { seconds: number; hold?: number }
    expect(on / 60).toBeGreaterThan(seconds + hold - 0.4)
    expect(on / 60).toBeLessThan(seconds + hold + 0.4)
  })

  it('is won by rings and lost by flying into things', () => {
    const fly = (more: Partial<GpRide>) => {
      const t = compileTrack({
        ...lab2Course,
        rides: lab2Course.rides!.map((r) =>
          r.kind === 'cannon'
            ? ({ ...r, rings: [], debris: [], ...more } as GpRide)
            : r,
        ),
      })
      const race = startAt(t)
      const k = race.gp!.karts[0]
      put(t, k, SHOT.s0 - 4, 0, 20)
      let on = 0
      const events = drive(race, 420, { gas: true }, () => {
        if (k.ride !== undefined) on++
      })
      return { on, events }
    }
    const plain = fly({}).on
    const ring = fly({ rings: [[0.4, 0, 3, 3]] } as Partial<GpRide>)
    expect(plain - ring.on).toBeGreaterThan(15)
    expect(plain - ring.on).toBeLessThan(25)
    const rock = { u: 0.4, r: 1.2, look: 'rock' }
    const hit = fly({ debris: [{ ...rock, lat: 0 }] } as Partial<GpRide>)
    expect(hit.on - plain).toBeGreaterThan(12)
    expect(hit.events.find((e) => e.kind === 'debris')?.b).toBe(0)
    const near = fly({ debris: [{ ...rock, lat: 2.6 }] } as Partial<GpRide>)
    expect(near.on).toBeLessThan(plain)
    expect(near.events.find((e) => e.kind === 'debris')?.b).toBe(-1)
    const far = fly({ debris: [{ ...rock, lat: 5 }] } as Partial<GpRide>)
    expect(far.on).toBe(plain)
    const later = { ...rock, lat: 0, lap0: 2 }
    expect(fly({ debris: [later] } as Partial<GpRide>).on).toBe(plain)
  })

  it('leaves and arrives level where the course wants that', () => {
    const line = { ...shot, up: 0 } as Parameters<typeof flightHeight>[1]
    const ease = { ...line, climb: 'ease' as const }
    const drawn = {
      ...line,
      climb: [
        [0.3, 0.6],
        [0.7, 0.95],
      ] as const,
    }
    const h = (c: typeof line, u: number) => flightHeight(t, c, u, 0)
    const all = h(line, 1) - h(line, 0)
    expect(h(ease, 0.02) - h(ease, 0)).toBeLessThan(all * 0.005)
    expect(h(drawn, 0.3) - h(drawn, 0)).toBeCloseTo(all * 0.6, 3)
    expect(h(drawn, 1)).toBeCloseTo(h(line, 1), 3)
    for (const pace of ['hit', 'rocket', 'fall'] as const) {
      expect(flightAt({ ...line, pace }, 0)).toBeCloseTo(0, 5)
      expect(flightAt({ ...line, pace }, 1)).toBeCloseTo(1, 5)
      let was = 0
      for (let i = 1; i <= 50; i++) {
        const u = flightAt({ ...line, pace }, i / 50)
        expect(u).toBeGreaterThan(was)
        was = u
      }
    }
  })
})

describe('little gravity', () => {
  const ramp = [{ s: 100, length: 7, vy: 9 }]
  const leap = (list: GpRide[], input: Partial<Input> = {}) => {
    const t = flat([], { rides: list, ramps: ramp })
    const race = startAt(t)
    const k = race.gp!.karts[0]
    put(t, k, 84, 0, 21)
    let air = 0
    let side = 0
    const events = drive(race, 330, { gas: true, ...input }, () => {
      if (k.mode !== 'air') return
      air++
      side = Math.max(side, where(t, k).lateral)
    })
    return { air: air / 60, side, events, k, t }
  }
  const low: GpRide = { kind: 'gravity', s0: 60, s1: 290, g: 0.3 }

  it('makes leaps long and pays for them', () => {
    const plain = leap([])
    const long = leap([low])
    expect(long.air).toBeGreaterThan(plain.air * 2)
    expect(kinds(long.events)).toContain('float')
    expect(kinds(plain.events)).not.toContain('float')
    expect(kinds(long.events)).not.toContain('rescue')
  })

  it('lets a driver steer in the air', () => {
    expect(leap([low], { steer: 0.5 }).side).toBeGreaterThan(3)
  })

  it('fails by the clock, after a warning, and only in its laps', () => {
    const ride = {
      ...low,
      flicker: { every: 10, run: 1, lap0: 3 },
    } as GpRide & { kind: 'gravity' }
    expect(flickerOf(ride, 9.5 * 60, 2)).toBe(0)
    expect(flickerOf(ride, 5 * 60, 3)).toBe(0)
    expect(flickerOf(ride, 8.5 * 60, 3)).toBeGreaterThan(0.5)
    expect(flickerOf(ride, 9.5 * 60, 3)).toBe(1)
    const t = rides(ride)
    expect(gravityAt(t, 150, 9.5 * 60, 3)).toBeCloseTo(0, 5)
    expect(gravityAt(t, 150, 9.5 * 60, 1)).toBeCloseTo(0.3, 5)
    expect(gravityAt(t, 150)).toBeCloseTo(0.3, 5)
    expect(gravityAt(t, 400)).toBe(1)
  })
})

describe('toy size', () => {
  it('zaps at each end, also over the start line, but not at the start', () => {
    const t = flat([], { small: [{ s0: 900, s1: 120 }] })
    expect(smallAt(t, 950) && smallAt(t, 20)).toBe(true)
    expect(smallAt(t, 500)).toBe(false)
    const race = startAt(t)
    const k = race.gp!.karts[0]
    put(t, k, 90, 0, 20)
    k.small = 0
    const out = drive(race, 200, { gas: true })
    expect(out.filter((e) => e.kind === 'grow')).toHaveLength(1)
    put(t, k, 880, 0, 20)
    const back = drive(race, 400, { gas: true })
    expect(back.filter((e) => e.kind === 'shrink')).toHaveLength(1)
    expect(kinds(back)).not.toContain('grow')
  })
})

describe('the trial course with all of it', () => {
  const t = compileTrack(lab2Course)

  it('looks the same on phones', () => {
    let seen = 0
    const race = race4(t, 240, undefined, RUN.s0 + 20)
    const view = JSON.parse(JSON.stringify(compactGpView(race)))
    const far = applyGpView(race, view, t).gp!
    race.gp!.karts.forEach((k, i) => {
      if (k.ride === undefined) return
      seen++
      expect(far.karts[i].ride).toBe(k.ride)
      expect(far.karts[i].rideU ?? 0).toBeCloseTo(k.rideU ?? 0, 2)
    })
    expect(seen).toBeGreaterThan(2)
  })

  it('runs the same twice', () => {
    const run = () => hashGp(race4(t, 1500, undefined, RUN.s0 - 10))
    expect(run()).toBe(run())
  })

  it('is no use to a menu', () => {
    expect(Object.keys(LABS)).toContain('lab2')
    expect(t.samples.some((s) => s.zones & GP_ZONE.fall)).toBe(true)
  })
})
