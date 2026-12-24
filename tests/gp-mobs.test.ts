import { afterEach, describe, expect, it } from 'vitest'
import { auditCourse, auditRace } from '../packages/gp/audit'
import { hazardCueTicks, hazardPoseLap } from '../packages/gp/hazards'
import { MOB, type GpHazardPlan } from '../packages/gp/mobs'
import { setGpTrack } from '../packages/gp/session'
import { STUNT } from '../packages/gp/strikes'
import { at, corridor } from '../packages/gp/track'
import {
  GP_EVENT_KINDS,
  type GpClass,
  type GpHazardPose,
  type GpMobKind,
  type GpTrack,
} from '../packages/gp/types'
import { compactGpView } from '../packages/gp/view-codec'
import { drive, flat, flatCourse, put, startAt } from './gp-drive'

afterEach(() => {
  setGpTrack(null)
})

/** One of each, as a course might use it. */
const ONE: { [K in GpMobKind]: GpHazardPlan } = {
  cross: { kind: 'cross', look: 'cart', s: 100, every: 12 },
  roll: {
    kind: 'roll',
    look: 'orange',
    s: 240,
    s1: 60,
    every: 30,
    r: 2,
    wide: 8,
    weave: 2,
    bounce: 4,
  },
  patrol: { kind: 'patrol', look: 'keeper', s: 100, every: 4 },
  wind: { kind: 'wind', s: 80, s1: 140, every: 8, across: 5 },
  spinner: { kind: 'spinner', look: 'prop', s: 100, every: 3 },
  drop: { kind: 'drop', look: 'ball', s: 100, every: 7, wide: 8 },
  spring: { kind: 'spring', look: 'mat', s: 100 },
  escort: { kind: 'escort', look: 'jet', s: 40, s1: 280, every: 25, lat: 5 },
  swoop: { kind: 'swoop', look: 'gull', s: 100, every: 7 },
  swim: { kind: 'swim', look: 'seal', s: 100, every: 7 },
  zone: { kind: 'zone', look: 'juice', s: 90, s1: 110, grip: 0.4, pace: 0.7 },
  flipper: { kind: 'flipper', look: 'flipper', s: 100, every: 4, lat: -8 },
  bumper: { kind: 'bumper', look: 'bumper', s: 100, every: 3 },
}
const KINDS = Object.keys(MOB) as GpMobKind[]

const look = (
  track: GpTrack,
  tick: number,
  lap = 1,
  klass: GpClass = 'rally',
): GpHazardPose => ({ ...hazardPoseLap(track, tick, true, lap, klass)[0] })

/** First tick from `from` at which the hazard is as asked. */
function when(
  track: GpTrack,
  test: (p: GpHazardPose) => boolean,
  from = 600,
): number {
  for (let t = from; t < from + 6000; t++) if (test(look(track, t))) return t
  throw Error('It never happens.')
}

describe('hazards that any course can place', () => {
  it.each(KINDS)('%s depends on nothing but the tick', (kind) => {
    const track = flat([ONE[kind]])
    const ticks = [600, 777, 1234, 2500, 4001]
    const first = ticks.map((t) => look(track, t))
    // Other ticks, laps and courses in between must leave no trace.
    look(flat([ONE.roll]), 900)
    look(track, 5555, 3)
    const again = [...ticks].reverse().map((t) => look(track, t))
    expect(again.reverse()).toEqual(first)
    expect(first[0].look).toBe(ONE[kind].look)
  })

  it.each(KINDS)('%s warns before it is live, longer on Picnic', (kind) => {
    const track = flat([ONE[kind]])
    const def = track.hazards[0]
    for (const klass of ['rally', 'picnic'] as const) {
      const need = hazardCueTicks(def, klass)
      let run = Infinity
      let was = true
      for (let t = 600; t < 600 + def.periodTicks * 3; t++) {
        const p = look(track, t, 1, klass)
        if (p.active && !was) expect(run).toBeGreaterThanOrEqual(need)
        run = p.cue ? run + 1 : p.active ? run : 0
        was = p.active
      }
    }
    if (MOB[kind].warn)
      expect(hazardCueTicks(def, 'picnic')).toBe(
        hazardCueTicks(def, 'rally') * 1.5,
      )
  })

  it.each(KINDS)('%s only shows up on its own laps', (kind) => {
    const track = flat([{ ...ONE[kind], lap0: 2, lap1: 2 }])
    const seen = [1, 2, 3].map((lap) => {
      let live = 0
      for (let t = 600; t < 2000; t++) if (look(track, t, lap).active) live++
      return live > 0
    })
    expect(seen).toEqual([false, true, false])
  })

  it.each(KINDS)('%s moves smoothly while it is live', (kind) => {
    const track = flat([ONE[kind]])
    let last: GpHazardPose | null = null
    for (let t = 600; t < 600 + 2400; t++) {
      const p = look(track, t)
      if (last?.active && p.active && last.u <= p.u) {
        expect(Math.hypot(p.x - last.x, p.z - last.z)).toBeLessThan(0.6)
        expect(Math.abs(p.y - last.y)).toBeLessThan(1)
      }
      last = p
    }
  })

  it('leaves a kart alone on a raised lane beside it', () => {
    const track = flat(
      [{ ...ONE.roll, r: 1.5, tall: 3, bounce: 3, weave: 0, lanes: [6] }],
      {
        decks: [
          {
            s0: 80,
            s1: 220,
            lat0: -4,
            lat1: 4,
            rail: true,
            rise: [
              [80, 0],
              [100, 5],
              [220, 5],
            ],
          },
        ],
      },
    )
    // At this height the ball reaches past the wheels but not its middle.
    const beside = when(
      track,
      (p) => p.active && p.s > 120 && p.s < 200 && p.y > 2.05 && p.y < 2.15,
    )
    const race = startAt(track, beside)
    const k = race.gp!.karts[0]
    put(track, k, look(track, beside).s, 0, 0)
    const events = drive(race, 4)
    expect(Number.isFinite(k.x + k.y + k.z)).toBe(true)
    expect(events).toEqual([])
  })

  it('rolls down the road inside its edges, in a new lane each time', () => {
    const track = flat([ONE.roll])
    const lanes = new Set<string>()
    let most = 0
    for (let t = 600; t < 600 + 1800 * 6; t++) {
      const p = look(track, t)
      if (!p.active) continue
      const c = corridor(track, p.s)
      expect(p.lateral - p.radius).toBeGreaterThanOrEqual(c.left)
      expect(p.lateral + p.radius).toBeLessThanOrEqual(c.right)
      most = Math.max(most, p.y - p.ground)
      if (p.u < 0.002) lanes.add(p.lateral.toFixed(1))
    }
    expect(most).toBeGreaterThan(3.8)
    expect(most).toBeLessThan(4.01)
    expect(lanes.size).toBeGreaterThan(3)
  })

  it('shoves a kart aside but never stops it or turns it round', () => {
    const track = flat([{ ...ONE.roll, bounce: 0, weave: 0, lanes: [0] }])
    const t = when(track, (p) => p.active && p.s < 200)
    const race = startAt(track, t)
    const k = race.gp!.karts[0]
    put(track, k, 150, 0.4, 20)
    let least = Infinity
    const events = drive(race, 240, { gas: true }, (kart) => {
      least = Math.min(least, Math.hypot(kart.vx, kart.vz))
    })
    expect(events.filter((e) => e.kind === 'crash')).toHaveLength(1)
    expect(events.some((e) => e.kind === 'spin')).toBe(false)
    expect(least).toBeGreaterThan(6)
    expect(k.wrapS).toBeGreaterThan(190)
  })

  it('hits the same kart once, not again and again', () => {
    // One arm knocks it, and the next would be there before it is away.
    const track = flat([{ ...ONE.spinner, every: 1.6 }])
    const race = startAt(track, 600)
    put(track, race.gp!.karts[0], 94, 0.5, 6)
    const events = drive(race, 150, { gas: true })
    expect(events.filter((e) => e.kind === 'crash')).toHaveLength(1)
  })

  it('lets a kart duck under a bouncing ball, and pays for it', () => {
    const track = flat([
      { ...ONE.roll, r: 1.2, bounce: 6, weave: 0, lanes: [0] },
    ])
    const high = when(track, (p) => p.active && p.y > 5.5 && p.s < 200)
    const p = look(track, high)
    const race = startAt(track, high)
    put(track, race.gp!.karts[0], p.s - 2, 0, 21)
    const events = drive(race, 20, { gas: true })
    expect(events.some((e) => e.kind === 'crash')).toBe(false)
    expect(events.find((e) => e.kind === 'stunt')?.a).toBe(STUNT.under)
    expect(race.gp!.karts[0].boostTicks).toBeGreaterThan(0)
  })

  it('leaves a kart alone that is over the ball, or uphill of it', () => {
    const track = flat([{ ...ONE.roll, r: 1.2, bounce: 0, weave: 0 }])
    const tick = when(track, (p) => p.active && p.s < 200)
    const p = look(track, tick)
    const race = startAt(track, tick)
    const k = race.gp!.karts[0]
    put(track, k, p.s, p.lateral, 12, 5)
    const events = drive(race, 4, { gas: true })
    expect(events.some((e) => e.kind === 'crash')).toBe(false)
    expect(k.x).not.toBeNaN()
  })

  it('lets a kart fly just over the top of a ball', () => {
    const track = flat([
      { ...ONE.roll, r: 1.2, bounce: 0, weave: 0, lanes: [0] },
    ])
    const low = when(track, (p) => p.active && p.s < 200)
    const race = startAt(track, low)
    const k = race.gp!.karts[0]
    put(track, k, look(track, low).s - 20, 0, 21, 2.35)
    const events = drive(race, 3)
    expect(Number.isFinite(k.x + k.z)).toBe(true)
    expect(events.some((e) => e.kind === 'crash')).toBe(false)
  })

  it('counts a checkpoint that a spinning kart slides over', () => {
    const track = flat([])
    const race = startAt(track)
    const k = race.gp!.karts[0]
    const own = race.karts.find((o) => o.seat === 0)!
    own.next = 0
    put(track, k, 249, 0, 8)
    // Facing the wrong way, still sliding up the road.
    k.yaw += Math.PI
    drive(race, 20)
    expect(k.wrapS).toBeGreaterThan(250)
    expect(own.next).toBe(1)
  })

  it('springs a kart up and boosts it without any button', () => {
    const track = flat([ONE.spring])
    const race = startAt(track)
    put(track, race.gp!.karts[0], 92, 0, 20)
    let top = 0
    const events = drive(race, 90, { gas: true }, (k) => {
      top = Math.max(top, k.y)
    })
    expect(top).toBeGreaterThan(1.7)
    expect(events.find((e) => e.kind === 'stunt')).toMatchObject({
      a: STUNT.spring,
      b: 0,
    })
    expect(events.some((e) => e.kind === 'trickLand')).toBe(true)
  })

  it('blows karts sideways, but not one with a star', () => {
    const track = flat([{ ...ONE.wind, every: undefined }])
    const drift = (star: boolean) => {
      const race = startAt(track)
      const k = race.gp!.karts[0]
      put(track, k, 82, -4, 20)
      if (star) k.starTicks = 600
      drive(race, 60, { gas: true })
      return k.x - at(track, 82, -4).x
    }
    expect(drift(false)).toBeGreaterThan(3)
    expect(Math.abs(drift(true))).toBeLessThan(0.3)
  })

  it('slows karts in juice and speeds them up on ice', () => {
    const after = (pace: number) => {
      const track = flat([{ ...ONE.zone, s: 60, s1: 160, wide: 16, pace }])
      const race = startAt(track)
      const k = race.gp!.karts[0]
      put(track, k, 62, 0, 20)
      drive(race, 120, { gas: true })
      return Math.hypot(k.vx, k.vz)
    }
    expect(after(0.6)).toBeLessThan(after(1) - 4)
    expect(after(1.3)).toBeGreaterThan(after(1) + 2)
  })

  it('tows karts that race beside a giant', () => {
    const track = flat([ONE.escort])
    const t = when(track, (p) => p.active && p.s > 100)
    const p = look(track, t)
    const race = startAt(track, t)
    const k = race.gp!.karts[0]
    put(track, k, p.s, p.lateral - 4.5, 21)
    const events = drive(race, 90, { gas: true })
    expect(events.find((e) => e.kind === 'stunt')?.a).toBe(STUNT.escort)
    expect(events.some((e) => e.kind === 'crash')).toBe(false)
    expect(Math.hypot(k.vx, k.vz)).toBeGreaterThan(23.5)
  })

  it('snatches coins from the air and the ground', () => {
    const track = flat([{ ...ONE.swoop, run: 4 }])
    const t = when(track, (p) => p.active && Math.abs(p.u - 0.5) < 0.02)
    const p = look(track, t)
    const race = startAt(track, t)
    const k = race.gp!.karts[0]
    put(track, k, p.s, p.lateral, 0)
    k.coins = 5
    const events = drive(race, 10)
    expect(events.filter((e) => e.kind === 'snatch')).toHaveLength(1)
    expect(k.coins).toBe(3)
  })

  it('drops onto its marker and spares karts that pass under early', () => {
    const track = flat([{ ...ONE.drop, wide: 0 }])
    const t = when(track, (p) => p.cue)
    expect(look(track, t).y).toBeGreaterThan(12)
    const land = when(track, (p) => p.active && p.y < 0.2)
    const race = startAt(track, land)
    put(track, race.gp!.karts[0], 100, 0.5, 0)
    expect(drive(race, 5).some((e) => e.kind === 'crash')).toBe(true)
  })

  it('stops karts at a crossing and carries on', () => {
    const track = flat([{ ...ONE.cross, len: 26, speed: 9, fx: 'push' }])
    const t = when(track, (p) => p.active && p.u > 0.4)
    const race = startAt(track, t)
    const k = race.gp!.karts[0]
    put(track, k, 98.5, 0, 0)
    const from = k.x
    const events = drive(race, 8)
    expect(events.some((e) => e.kind === 'bump')).toBe(true)
    // It comes from the left, so karts go right.
    expect(k.x).toBeGreaterThan(from)
  })

  it('can be switched off, like the others', () => {
    const track = flat(KINDS.map((k) => ONE[k]))
    for (let t = 600; t < 1800; t += 7)
      for (const p of hazardPoseLap(track, t, false, 1)) {
        expect(p.active).toBe(false)
        expect(p.cue).toBe(false)
      }
  })

  it('shows the same poses and stunts on phones', () => {
    const track = flat([ONE.spring])
    const race = startAt(track)
    put(track, race.gp!.karts[0], 98, 0, 20)
    let sent = ''
    drive(race, 20, { gas: true }, () => {
      sent += JSON.stringify(compactGpView(race).events)
    })
    expect(sent).toContain(String(GP_EVENT_KINDS.indexOf('stunt')))
  })

  it('launches a glide from one lane only', () => {
    const track = flat([], {
      glide: [{ s: 100, vy: 5, lat0: 1, lat1: 8 }],
      air: [{ s0: 90, s1: 220, ceil: [[90, 20]] }],
    })
    const flew = [-4, 4].map((lat) => {
      const race = startAt(track)
      put(track, race.gp!.karts[0], 90, lat, 20)
      return drive(race, 60, { gas: true }).some((e) => e.kind === 'glideOn')
    })
    expect(flew).toEqual([false, true])
  })

  it('lights a pad on the laps that it belongs to', () => {
    const pad = { s: 100, lateral: 0, halfW: 2, halfL: 2, lap0: 2, lap1: 2 }
    const track = flat([], { pads: [pad] })
    const fired = [1, 2, 3].map((lap) => {
      const race = startAt(track)
      const k = race.gp!.karts[0]
      put(track, k, 90, 0, 20)
      k.lap = race.gp!.leaderLap = lap
      return drive(race, 60, { gas: true }).some((e) => e.kind === 'pad')
    })
    expect(fired).toEqual([false, true, false])
  })

  it('leaves CPU drivers a race that they can finish cleanly', () => {
    const plans = KINDS.map((k, i) => {
      const plan = { ...ONE[k] }
      const move = i * 80 + 60 - plan.s
      plan.s += move
      if (plan.s1 !== undefined) plan.s1 += move
      if (plan.s1 && plan.s1 < 0) plan.s1 = 0
      return plan
    })
    const r = auditRace(flatCourse(plans), [3, 4])
    expect(r.lost).toBe(0)
    expect(r.rescues).toBe(0)
    expect(r.lap.mean).toBeLessThan(56)
    expect(r.stunts).toBeGreaterThan(4)
    // Under one bump for every kart and lap, with eleven hazards.
    const hits = Object.values(r.hits).reduce((a, b) => a + b, 0)
    expect(hits / 12).toBeLessThan(1)
  })
})

describe('the audit', () => {
  const bad = (plans: GpHazardPlan[], more = {}) =>
    auditCourse(flatCourse(plans, more))
      .filter((f) => f.level === 'error')
      .map((f) => f.message)
      .join('\n')

  it('finds nothing wrong with hazards that leave a way through', () => {
    expect(bad(KINDS.map((k) => ONE[k]))).toBe('')
  })

  it('finds a road that never opens', () => {
    expect(
      bad([{ kind: 'patrol', look: 'wall', s: 100, wide: 0, r: 9, every: 4 }]),
    ).toContain('shuts the whole road')
    expect(
      bad([], {
        blocks: [{ s0: 80, s1: 100, lat0: -7, lat1: 7.5, look: 'house' }],
      }),
    ).toContain('no way through')
  })

  it('finds pickups inside walls and solids', () => {
    expect(
      bad([], {
        coins: [
          { id: 0, s: 90, lateral: 0 },
          { id: 1, s: 120, lateral: 12 },
        ],
        blocks: [{ s0: 80, s1: 100, lat0: -2, lat1: 2, look: 'crate' }],
      }),
    ).toMatch(/solid[^]*wall/)
  })

  it('finds a hazard that has no time for its warning', () => {
    expect(bad([{ ...ONE.cross, every: 4 }])).toContain('period is too short')
  })

  it('finds missing checkpoints', () => {
    expect(bad([], { checkpoints: [{ s: 0, kind: 'arm' }] })).toMatch(
      /exactly 3 splits[^]*"lap"/,
    )
  })
})
