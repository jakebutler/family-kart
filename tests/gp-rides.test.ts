import { describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import {
  applyGpView,
  compactGpView,
  compileTrack,
  defaultTune,
  gpBot,
  hashGp,
  initGp,
  stepGp,
  type GpCourse,
  type GpEvent,
  type GpKart,
} from '../packages/gp'
import { buildPlan, PLAIN } from '../packages/gp/courses/kit'
import { LABS } from '../packages/gp/courses/labs'
import { chartsOf, locate, paceOf, place } from '../packages/gp/rides/mag'
import { rideAim } from '../packages/gp/rides'
import { mixTurn } from '../packages/gp/rides/turn'
import type { GpMag, GpRail } from '../packages/gp/rides/types'
import { hitAt } from '../packages/gp/track'
import { createRace, type Race } from '../packages/sim'

type Drive = (k: GpKart, tick: number) => Partial<Input> | null

/** One kart, put down at a station, driven by a function or by the computer. */
function ride(
  course: GpCourse,
  from: number,
  drive: Drive,
  o: {
    ticks?: number
    lap?: number
    speed?: number
    lateral?: number
    help?: boolean
    klass?: 'picnic' | 'rally'
    look?: (k: GpKart, events: GpEvent[], tick: number) => boolean | void
  } = {},
) {
  const track = compileTrack(course)
  const race = createRace([0], 5)
  race.cpu = [0]
  initGp(race, track, {
    klass: o.klass ?? 'rally',
    laps: 3,
    hazards: true,
    tune: defaultTune(),
    liveTune: false,
    assists: [!!o.help, false, false, false],
    autoGas: [false, false, false, false],
  })
  const gp = race.gp!
  const k = gp.karts[0]
  const inputs = new Map<number, Input>()
  while (gp.flow === 'countdown') stepGp(race, inputs)
  const f = place(track, from, o.lateral ?? 0)
  k.x = f.x
  k.y = f.y
  k.z = f.z
  k.yaw = Math.atan2(f.fx, -f.fz)
  k.vx = f.fx * (o.speed ?? 22)
  k.vz = f.fz * (o.speed ?? 22)
  k.vy = 0
  k.wrapS = from
  k.projI = Math.round(from / 2)
  for (let t = 0; t < (o.ticks ?? 600); t++) {
    if (o.lap) gp.leaderLap = o.lap
    // It has not passed the start line, so the race takes it for lost.
    k.lostTicks = 0
    const own = drive(k, t)
    const input = own
      ? ({ steer: 0, gas: true, brake: false, ...own } as Input)
      : gpBot(race, 0, 'normal')
    inputs.set(0, input)
    stepGp(race, inputs)
    if (o.look?.(k, [...gp.events], t)) break
  }
  return { k, race, gp, track }
}

/** Lab 1 with other cables. */
const cables = (change: (r: GpRail) => Partial<GpRail>): GpCourse => ({
  ...LABS.lab1,
  key: 'cables',
  rides: LABS.lab1.rides!.map((r) =>
    r.kind === 'rail' ? { ...r, snags: [], ...change(r) } : r,
  ),
})

const straight = (lat: number, extra = {}) => ({
  at: [
    [1536, lat, 0.4],
    [1566, lat, 2],
    [1756, lat, 3],
  ] as [number, number, number][],
  ...extra,
})

/** Cables over a road that drops and climbs by as much as 60%. */
const steep = buildPlan({
  key: 'steep',
  name: 'Steep',
  lap: 1200,
  legs: [
    { len: 330 },
    { r: 45, deg: 90 },
    { len: 100, flex: true },
    { r: 45, deg: 90 },
    { len: 200, flex: true },
    { r: 45, deg: 90 },
    { len: 100 },
    { r: 45, deg: 90 },
    { len: 20 },
  ],
  y: [
    [0, 60],
    [100, 60],
    [180, 22],
    [220, 22],
    [300, 60],
    [1200, 60],
  ],
  soft: [[0, 9]],
  left: [[0, 6]],
  right: [[0, 6]],
  attr: () => PLAIN,
  fittings: {
    ramps: [],
    glide: [],
    updrafts: [],
    rings: [],
    water: [],
    falls: [],
    decks: [],
    blocks: [],
    currents: [],
    air: [],
    pads: [],
    boxes: [],
    coins: [],
    hazards: [],
    checkpoints: [
      { s: 0, kind: 'arm' },
      { s: 300, kind: 'split' },
      { s: 600, kind: 'split' },
      { s: 900, kind: 'split' },
      { s: 0, kind: 'lap' },
    ],
    sections: [{ key: 'home', name: 'Home', s0: 0, s1: 1200 }],
    rides: [
      {
        kind: 'rail',
        s0: 80,
        s1: 320,
        lines: [
          {
            at: [
              [80, 0, 1],
              [320, 0, 1],
            ],
          },
        ],
      },
    ],
  },
  tour: [],
})

describe('cables', () => {
  it('keeps its speed on steep road, and gains a little downhill', () => {
    const at: Record<number, number> = {}
    ride(steep, 70, () => ({}), {
      look(k) {
        at[Math.round(k.wrapS / 10) * 10] = Math.hypot(k.vx, k.vz)
        return k.wrapS > 310
      },
    })
    expect(at[160]).toBeGreaterThan(at[90] + 1)
    expect(at[160]).toBeLessThan(at[90] + 8)
    expect(at[280]).toBeGreaterThan(18)
    expect(at[280]).toBeLessThan(at[160])
  })

  it('opens a line and clears a lamp with the laps', () => {
    const course = cables(() => ({
      lines: [straight(-2), straight(2, { lap0: 3 })],
      snags: [{ s: 1640, line: 0, lap1: 2 }],
    }))
    const over = (lap: number, steer: number) => {
      let crash = 0
      let line = -1
      ride(course, 1520, (k) => ({ steer: k.wrapS > 1580 ? steer : 0 }), {
        lap,
        lateral: -2,
        look(k, events) {
          crash += events.filter((e) => e.kind === 'crash').length
          if (k.ride !== undefined) line = k.rideN!
          return k.wrapS > 1700
        },
      })
      return { crash, line }
    }
    expect(over(1, 0)).toEqual({ crash: 1, line: 0 })
    expect(over(3, 0)).toEqual({ crash: 0, line: 0 })
    expect(over(1, 1).line).toBe(0)
    expect(over(3, 1).line).toBe(1)
  })

  it('leaps onto the cables along one arc, however fast', () => {
    const fly = 38
    const line = (lat: number) => ({
      at: [
        [1536, lat / 2, 0],
        [1555, lat, 5],
        [1574, lat, 1.5],
        [1756, lat, 3],
      ] as [number, number, number][],
    })
    const course = cables(() => ({
      fly,
      lines: [line(-6), line(-2), line(2), line(6)],
    }))
    const leap = (speed: number, steer: number) => {
      let top = 0
      let air = 0
      let spins = 0
      let hard = 0
      const kinds: string[] = []
      const { k } = ride(
        course,
        1524,
        (k) => ({ steer: k.ride === undefined ? 0 : steer }),
        {
          speed,
          lateral: -1,
          look(k, events) {
            for (const e of events) kinds.push(e.kind)
            for (const e of events)
              if (e.kind === 'clank') hard = Math.max(hard, e.a)
            if (k.ride !== undefined && k.wrapS < 1536 + fly) {
              expect(k.mode).toBe('air')
              air++
              if (k.trickPending) spins++
              top = Math.max(top, k.y)
            }
            return k.wrapS > 1536 + fly + 3
          },
        },
      )
      expect(k.mode).toBe('rail')
      expect(k.boostTicks).toBeGreaterThan(20)
      expect(hard).toBeGreaterThan(30)
      expect(spins).toBe(air)
      expect(kinds.filter((e) => e === 'clank')).toHaveLength(1)
      return { top, line: k.rideN }
    }
    const slow = leap(13, 0)
    const fast = leap(27, 0)
    expect(Math.abs(slow.top - fast.top)).toBeLessThan(0.4)
    expect(slow.line).toBe(1)
    expect(leap(22, 1).line).toBe(3)
    expect(leap(22, -1).line).toBe(0)
  })
})

/** Every mag road and every set of cables of the labs. */
const holds = Object.entries(LABS).flatMap(([key, course]) =>
  (course.rides ?? [])
    .filter((r) => r.kind === 'mag' || r.kind === 'rail')
    .map((r) => ({ key, course, r, what: `${key} ${r.look ?? r.kind}` })),
)

describe('nobody hangs or falls', () => {
  const hands: Record<string, Drive> = {
    left: () => ({ steer: -1 }),
    right: () => ({ steer: 1 }),
    waving: (_, t) => ({ steer: Math.floor(t / 23) % 2 ? 1 : -1 }),
    'on the brake': () => ({ gas: false, brake: true }),
    asleep: () => ({ gas: false }),
  }
  it.each(holds)('$what', ({ course, r }) => {
    for (const [name, hand] of Object.entries(hands))
      for (const help of [true, false]) {
        const air = r.kind === 'rail' && r.board === 'air'
        // From a standstill just inside, a quarter and half of the way along.
        for (const share of air ? [] : [0.02, 0.25, 0.5]) {
          const from = Math.round(r.s0 + (r.s1 - r.s0) * share)
          let still = 0
          let last = from
          const kinds = new Set<string>()
          const { k } = ride(course, from, hand, {
            speed: 0,
            help,
            ticks: 60 * 40,
            klass: help ? 'picnic' : 'rally',
            look(k, events) {
              for (const e of events) kinds.add(e.kind)
              still = k.wrapS > last + 0.02 ? 0 : still + 1
              last = Math.max(last, k.wrapS)
              expect(still, `${name} from ${from} at ${k.wrapS}`).toBeLessThan(
                75,
              )
              return k.wrapS >= r.s1
            },
          })
          const where = `${name} from ${from}, help ${help}`
          expect(k.wrapS, where).toBeGreaterThanOrEqual(r.s1)
          expect(kinds.has('rescue'), where).toBe(false)
        }
      }
  })
})

/** Four karts in a race on a lab, after so many ticks of computer driving. */
function pack(course: GpCourse, ticks: number, each?: (race: Race) => void) {
  const race = createRace([0, 1, 2, 3], 9)
  race.cpu = [0, 1, 2, 3]
  initGp(race, compileTrack(course), {
    klass: 'rally',
    laps: 3,
    hazards: true,
    tune: defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [false, false, false, false],
  })
  const inputs = new Map<number, Input>()
  for (let t = 0; t < ticks; t++) {
    for (let seat = 0; seat < 4; seat++)
      inputs.set(seat, gpBot(race, seat, 'normal'))
    stepGp(race, inputs)
    each?.(race)
  }
  return race
}

describe('two karts on the cables', () => {
  const four = cables(() => ({
    lines: [-4.5, -1.5, 1.5, 4.5].map((lat) => straight(lat)),
  }))

  /** Karts side by side or one behind the other, and what happens to them. */
  function meet(
    karts: { s: number; lat: number; speed?: number }[],
    drive: (seat: number, t: number, k: GpKart) => Partial<Input>,
    ticks = 200,
    on = four,
  ) {
    const race = createRace(
      karts.map((_, i) => i),
      5,
    )
    const track = compileTrack(on)
    initGp(race, track, {
      klass: 'gp',
      laps: 3,
      hazards: true,
      tune: defaultTune(),
      liveTune: false,
      assists: [false, false, false, false],
      autoGas: [false, false, false, false],
    })
    const gp = race.gp!
    const inputs = new Map<number, Input>()
    while (gp.flow === 'countdown') stepGp(race, inputs)
    karts.forEach(({ s, lat, speed = 22 }, i) => {
      const f = place(track, s, lat)
      const k = gp.karts.find((o) => o.seat === i)!
      Object.assign(k, { x: f.x, y: f.y, z: f.z, wrapS: s })
      k.yaw = Math.atan2(f.fx, -f.fz)
      k.vx = f.fx * speed
      k.vz = f.fz * speed
      k.projI = Math.round(s / 2)
      k.lap = k.armed = 1
    })
    const seats = karts.map((_, i) => gp.karts.find((o) => o.seat === i)!)
    const all: GpEvent[] = []
    let least = Infinity
    for (let t = 0; t < ticks; t++) {
      seats.forEach((k, i) => {
        k.lostTicks = 0
        const own = { steer: 0, gas: true, brake: false, ...drive(i, t, k) }
        inputs.set(i, own as Input)
      })
      const from = race.tick
      stepGp(race, inputs)
      // The race uses its events again and again.
      for (const e of gp.events) if (e.tick >= from) all.push({ ...e })
      for (const k of seats)
        if (t > 20 && k.mode === 'rail')
          least = Math.min(least, Math.hypot(k.vx, k.vz))
    }
    return { seats, all, least, gp }
  }
  const of = (all: GpEvent[], kind: string, seat: number) =>
    all.filter((e) => e.kind === kind && e.seat === seat)

  it('throws whoever is on a cable to the next one', () => {
    const { seats, all, least } = meet(
      [
        { s: 1532, lat: -4.5 },
        { s: 1532, lat: -1.5 },
      ],
      (seat, t) => ({ steer: seat === 0 && t > 40 && t < 50 ? 1 : 0 }),
      110,
    )
    expect(seats.map((k) => k.rideN)).toEqual([1, 2])
    expect(seats.map((k) => k.mode)).toEqual(['rail', 'rail'])
    expect(of(all, 'swap', 1)).toHaveLength(1)
    expect(of(all, 'bump', 0)).toHaveLength(1)
    expect(least).toBeGreaterThan(18)
  })

  it('costs a little speed on the last cable, and nobody falls', () => {
    const { seats, all, least } = meet(
      [
        { s: 1532, lat: 1.5 },
        { s: 1532, lat: 4.5 },
      ],
      (seat, t) => ({ steer: seat === 0 && t > 40 && t < 50 ? 1 : 0 }),
      110,
    )
    expect(of(all, 'bump', 0)).toHaveLength(1)
    expect(seats.map((k) => k.mode)).toEqual(['rail', 'rail'])
    expect(least).toBeGreaterThan(15)
    // They do not stay inside each other.
    const [a, b] = seats
    const far = Math.hypot(a.x - b.x, a.z - b.z)
    expect(far).toBeGreaterThan(1.9)
  })

  it('leaves whoever was knocked over in peace for a while', () => {
    const { all } = meet(
      [
        { s: 1532, lat: -4.5 },
        { s: 1532, lat: -1.5 },
      ],
      // The first keeps after the other.
      (seat, t) => ({ steer: seat === 0 && t > 40 ? 1 : 0 }),
      200,
    )
    const at = of(all, 'bump', 0).map((e) => e.tick)
    expect(at.length).toBeGreaterThan(1)
    for (let i = 1; i < at.length; i++)
      expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(40)
  })

  it('does not hold up a fast kart behind a slow one', () => {
    const alone = meet([{ s: 1532, lat: -1.5 }], () => ({}), 260)
    const pair = meet(
      [
        { s: 1532, lat: -1.5 },
        { s: 1537, lat: -1.5 },
      ],
      // The one in front dawdles with the brake on.
      (seat) => ({ brake: seat === 1 }),
      260,
    )
    const [fast, slow] = pair.seats
    expect(pair.all.some((e) => e.kind === 'bump')).toBe(true)
    expect(fast.wrapS).toBeGreaterThan(slow.wrapS + 10)
    expect(fast.wrapS).toBeGreaterThan(alone.seats[0].wrapS - 3)
  })

  it('has a slipstream along a cable', () => {
    const { all } = meet(
      [
        { s: 1532, lat: -1.5 },
        { s: 1539, lat: -1.5 },
      ],
      () => ({}),
      240,
    )
    expect(of(all, 'slipFire', 0).length).toBeGreaterThan(0)
  })

  it.each(['easy', 'normal', 'hard'] as const)(
    'has computer drivers head for one each, %s',
    (skill) => {
      const track = compileTrack(LABS.lab1)
      const i = track.rides!.findIndex((r) => r.kind === 'rail')
      const { s0, lines } = track.rides![i] as GpRail
      const chosen = new Set<number>()
      for (let seed = 1; seed <= 6; seed++) {
        const race = createRace([0, 1, 2, 3], seed)
        initGp(race, track, {
          klass: 'rally',
          laps: 1,
          hazards: true,
          tune: defaultTune(),
          liveTune: false,
          assists: [false, false, false, false],
          autoGas: [false, false, false, false],
        })
        const four = race.gp!.karts.map((k) => {
          k.wrapS = s0 - 30
          const hit = hitAt(track, k.wrapS, 0)
          return rideAim(race, track, k, hit, skill)!
        })
        expect(new Set(four).size, four.join(' ')).toBe(lines.length)
        chosen.add(four[0])
      }
      // Not the same one for a seat in every race.
      expect(chosen.size).toBeGreaterThan(1)
    },
  )

  it.each(['easy', 'normal', 'hard'] as const)(
    'has computer drivers come down on different ones, %s',
    (skill) => {
      const lines = new Set<number>()
      let crowd = 0
      let n = 0
      for (let seed = 1; seed <= 6; seed++) {
        const race = createRace([0, 1, 2, 3], seed)
        race.cpu = [0, 1, 2, 3]
        initGp(race, compileTrack(LABS.lab1), {
          klass: 'rally',
          laps: 1,
          hazards: true,
          tune: defaultTune(),
          liveTune: false,
          assists: [false, false, false, false],
          autoGas: [false, false, false, false],
        })
        const inputs = new Map<number, Input>()
        const first = new Map<number, number>()
        for (let t = 0; t < 60 * 110 && first.size < 4; t++) {
          for (let i = 0; i < 4; i++) inputs.set(i, gpBot(race, i, skill))
          stepGp(race, inputs)
          for (const k of race.gp!.karts)
            if (k.mode === 'rail' && !first.has(k.seat))
              first.set(k.seat, k.rideN!)
        }
        expect(first.size).toBe(4)
        for (const l of first.values()) lines.add(l)
        crowd += new Set(first.values()).size
        n++
      }
      expect(lines.size).toBe(4)
      // Of four drivers nearly three have a cable of their own, on average:
      // they come out of a bend, and not everybody gets to the one it wants.
      expect(crowd / n).toBeGreaterThanOrEqual(2.5)
    },
  )
})

describe('mag roads', () => {
  const lab1 = LABS.lab1
  const loop = lab1.rides!.find((r) => (r as GpMag).look === 'loop')!
  const pipe = lab1.rides!.find((r) => (r as GpMag).look === 'pipe')!

  it('hold a kart to the road, upside down too', () => {
    let low = Infinity
    let over = 0
    ride(lab1, loop.s0 - 20, () => null, {
      look(k) {
        if (!k.flat) return k.wrapS > loop.s1
        const p = locate(compileTrack(lab1), k, k.wrapS)
        expect(Math.abs(p.up)).toBeLessThan(0.4)
        low = Math.min(low, paceOf(k))
        // The way that is up for the kart: down at the top of the loop.
        if (Math.cos(k.roll) * Math.cos(k.pitch) < -0.9) over++
      },
    })
    expect(low).toBeGreaterThan(15)
    expect(over).toBeGreaterThan(30)
  })

  it('leave a kart as fast as it was, facing the road', () => {
    for (const r of lab1.rides!.filter((r) => r.kind === 'mag')) {
      const { k, track } = ride(lab1, r.s0 - 16, () => null, {
        ticks: 2000,
        look: (k) => k.wrapS > r.s1 + 4,
      })
      expect(k.flat).toBeUndefined()
      expect(Math.hypot(k.vx, k.vz)).toBeGreaterThan(19)
      const { yaw } = track.samples[Math.round(k.wrapS / 2)]
      expect(Math.cos(k.yaw - yaw)).toBeGreaterThan(0.9)
      expect(Math.abs(k.roll)).toBeLessThan(0.2)
    }
  })

  it('move everybody without a jump, on phones as in the race', () => {
    // A phone has a race of its own that it fills from what it is sent.
    let phone = pack(lab1, 0)
    const track = compileTrack(lab1)
    const last: { x: number; y: number; z: number }[] = []
    let mags = 0
    pack(lab1, 60 * 60, (race) => {
      if (race.tick % 3) return
      phone = applyGpView(phone, compactGpView(race), track)
      race.gp!.karts.forEach((k, i) => {
        const far = phone.gp!.karts[i]
        const off = Math.hypot(k.x - far.x, k.y - far.y, k.z - far.z)
        expect(off, `at ${k.wrapS}`).toBeLessThan(0.1)
        // At the ends a phone may change over a step earlier or later.
        const end = track.rides!.some(
          (r) =>
            Math.min(Math.abs(k.wrapS - r.s0), Math.abs(k.wrapS - r.s1)) < 1,
        )
        if (!end) expect(!!far.flat, `at ${k.wrapS} ${k.mode}`).toBe(!!k.flat)
        const up = (q: GpKart) => Math.cos(q.roll) * Math.cos(q.pitch)
        expect(Math.abs(up(k) - up(far)), `at ${k.wrapS}`).toBeLessThan(0.08)
        if (k.flat) mags++
        const was = last[i]
        const step = was ? Math.hypot(k.x - was.x, k.y - was.y, k.z - was.z) : 0
        if (k.mode !== 'rescue' && race.gp!.flow === 'race')
          expect(step, `at ${k.wrapS}`).toBeLessThan(2.4)
        last[i] = { x: k.x, y: k.y, z: k.z }
      })
    })
    expect(mags).toBeGreaterThan(300)
  })

  it('replay the same', () => {
    for (const key of ['lab1', 'lab3']) {
      const a = hashGp(pack(LABS[key], 2400))
      expect(hashGp(pack(LABS[key], 2400))).toBe(a)
    }
  })

  it.each([
    ['round the loop', loop, 0.25, 0],
    ['over the top of the pipe', pipe, 0.4, 21],
  ] as const)('carry a seeker %s', (_, r, share, lateral) => {
    const track = compileTrack(lab1)
    const from = Math.round(r.s0 + (r.s1 - r.s0) * share)
    const race = createRace([0, 1], 5)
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
    const inputs = new Map<number, Input>()
    while (gp.flow === 'countdown') stepGp(race, inputs)
    gp.karts.slice(0, 2).forEach((k, i) => {
      // The one ahead is on the other side of the pipe's top. Between ticks
      // a kart on a mag road is where it is on the flat copy.
      const s = from + i * 24
      const lat = i ? -lateral : lateral
      const charts = chartsOf(track)!
      const c = charts.index.indexOf(track.rides!.indexOf(r)) + 1
      const p = charts.list[c].samples[Math.round(s / 2)]
      const at = {
        x: p.x - p.nx * lat,
        y: p.y,
        z: p.z - p.nz * lat,
        yaw: p.yaw,
      }
      const still = { vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0 }
      Object.assign(k, place(track, s, lat), still)
      k.flat = { c, out: true, ...at, ...still }
      k.wrapS = s
      k.projI = Math.round(s / 2)
      k.lap = k.armed = 1
      race.karts.find((o) => o.seat === k.seat)!.s = k.wrapS
    })
    gp.karts[0].item = 'seeker'
    gp.karts[0].rouletteTicks = 0
    let struck = false
    for (let t = 0; t < 240 && !struck; t++) {
      for (const seat of [0, 1])
        inputs.set(seat, {
          steer: 0,
          gas: true,
          brake: false,
          use: seat === 0 && t === 2,
        } as Input)
      stepGp(race, inputs)
      for (const p of gp.projectiles)
        if (p.live) {
          const spot = locate(track, p, track.samples[Math.max(0, p.i ?? 0)].s)
          expect(Math.abs(spot.up), `at ${spot.s}`).toBeLessThan(2)
        }
      struck = gp.events.some((e) => e.kind === 'struck' && e.seat === 1)
    }
    expect(struck).toBe(true)
  })

  it('mix two ways of lying by the shortest turn', () => {
    const near = (
      a: { yaw: number; pitch: number; roll: number },
      b: typeof a,
    ) => {
      for (const key of ['yaw', 'pitch', 'roll'] as const)
        expect(Math.cos(a[key] - b[key]), key).toBeGreaterThan(0.9999)
    }
    const a = { yaw: 0.4, pitch: 0.2, roll: -0.3 }
    const b = { yaw: 0.8, pitch: 0.1, roll: -0.1 }
    near(mixTurn(a, b, 0), a)
    near(mixTurn(a, b, 1), b)
    // Past straight up the compass turns round, and the kart does not.
    const up = { yaw: 0, pitch: 1.5, roll: 0 }
    const past = { yaw: Math.PI, pitch: 1.5, roll: Math.PI }
    const mid = mixTurn(up, past, 0.5)
    expect(mid.pitch).toBeGreaterThan(1.5)
  })
})
