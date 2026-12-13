import { describe, expect, it } from 'vitest'
import { neutral, type Input } from '../packages/contracts'
import {
  HZ,
  HALF,
  LENGTH,
  RADIUS,
  STRAIGHT,
  active,
  clock,
  createRace,
  crossing,
  gates,
  ordered,
  pose,
  rank,
  recover,
  step,
  trace,
  type Race,
} from '../packages/sim'

const seats = [0, 1, 2, 3]
const brake = { steer: 0, brake: true }
const idle = new Map<number, Input>()

function run(control: (tick: number, seat: number) => Input): Race {
  const r = createRace(seats)
  while (!r.done && r.tick <= HZ * 240) {
    step(r, new Map(seats.map((seat) => [seat, control(r.tick, seat)])))
  }
  return r
}

describe('closed stadium and legal crossing', () => {
  it('uses the same continuous tangent and lane offsets through both hairpins and the lap seam', () => {
    expect(2 * STRAIGHT + 2 * Math.PI * RADIUS).toBeCloseTo(320, 10)
    expect(gates).toEqual([80, 160, 240, 320])
    for (const s of [0, 40, 80, 120, 160, 200, 240, 280, 320]) {
      const center = pose(s)
      const start = pose(s - 0.001)
      const end = pose(s + 0.001)
      expect(Math.hypot(end.x - start.x, end.z - start.z)).toBeCloseTo(0.002, 7)
      expect((end.x - start.x) / 0.002).toBeCloseTo(Math.sin(center.yaw), 4)
      expect((end.z - start.z) / 0.002).toBeCloseTo(-Math.cos(center.yaw), 4)
      const right = pose(s, 3)
      expect(Math.hypot(right.x - center.x, right.z - center.z)).toBeCloseTo(
        3,
        8,
      )
      expect(right).toEqual(pose(s - LENGTH, 3))
    }
  })

  it('places all four seats abreast upstream of H with no progress or finish', () => {
    const r = createRace(seats)
    for (const [i, k] of r.karts.entries()) {
      expect(k.next).toBe(-1)
      expect(k.s).toBeLessThan(0)
      expect(k.s).toBe(r.karts[0].s)
      expect(Math.abs(k.x) + 0.75).toBeLessThan(HALF)
      if (i) expect(k.x - r.karts[i - 1].x).toBeGreaterThan(1.5)
      expect(active(k)).toBe(true)
    }
  })

  it('arms on the first H, ignores reverse, repeated, skipped and out-of-width crossings', () => {
    const k = createRace([0]).karts[0]
    function sweep(a: number, b: number) {
      k.s = b
      crossing(k, a, 1)
    }
    sweep(-1, 0)
    expect(k.next).toBe(0)
    sweep(0, -1)
    sweep(-1, 1)
    sweep(159, 161)
    sweep(319, 321)
    sweep(81, 79)
    k.x = HALF + 0.01
    sweep(79, 81)
    expect(k.next).toBe(0)
    k.x = 0
    sweep(79, 80)
    expect(k.next).toBe(1)
    sweep(80, 80.2)
    sweep(239, 241)
    sweep(319, 321)
    expect(k.next).toBe(1)
    expect(k.finish).toBeNull()
  })

  it('interpolates a valid finish within the tick, then freezes it despite resets or duplicate events', () => {
    const k = createRace([0]).karts[0]
    for (const line of [0, ...gates]) {
      k.s = line + 0.15
      crossing(k, line - 0.05, 600)
    }
    expect(k.finish).toBe(10004)
    expect(k.s).toBe(LENGTH)
    const copy = { ...k }
    recover(k)
    crossing(k, LENGTH - 1, 601)
    expect(k).toEqual(copy)
  })

  it('recovers on the legal interval and never awards a gate or the finish through teleport', () => {
    for (const next of [-1, 0, 1, 2, 3]) {
      const k = createRace([0]).karts[0]
      Object.assign(k, {
        next,
        s: LENGTH + 40,
        x: HALF,
        turn: 1,
        edgeTicks: 179,
      })
      recover(k)
      expect(k.s).toBeLessThan(next < 0 ? 0 : gates[next])
      expect(k).toMatchObject({
        next,
        finish: null,
        resets: 1,
        x: 0,
        turn: 0,
        edgeTicks: 0,
      })
    }
  })
})

describe('four-driver fixed-step controls', () => {
  it('accepts controls by seat and preserves every unrelated kart', () => {
    const r = createRace([3, 1, 2, 0])
    const ref = createRace([3, 1, 2, 0])
    const inputs = new Map<number, Input>([
      [1, { steer: -1, brake: false }],
      [2, brake],
    ])
    for (let tick = 0; tick < HZ; tick++) {
      step(r, inputs)
      step(ref, idle)
    }
    expect(r.karts[0]).toEqual(ref.karts[0])
    expect(r.karts[3]).toEqual(ref.karts[3])
    expect(r.karts[1].x).toBeLessThan(ref.karts[1].x)
    expect(r.karts[2].v).toBe(0)
    const oldTurn = r.karts[1].turn
    step(r, idle)
    expect(r.karts[1].turn).toBeGreaterThan(oldTurn)
    expect(r.karts[2].v).toBeGreaterThan(0)
  })

  it('separates the field by half a lap under brake without changing the fixed panel order', () => {
    const r = createRace(seats)
    const inputs = new Map([[0, brake]])
    for (let tick = 0; tick < 14 * HZ; tick++) step(r, inputs)
    expect(r.karts[1].s - r.karts[0].s).toBeGreaterThan(LENGTH / 2)
    expect(ordered(r).at(-1)?.seat).toBe(0)
    expect(r.karts.map((k) => k.seat)).toEqual(seats)
  })

  it('resets on three seconds pinned to the barrier, only after counting legal progress', () => {
    const r = createRace([0])
    const k = r.karts[0]
    Object.assign(k, { s: 10, next: 0, v: 7, x: -HALF, turn: -1 })
    const lock = new Map([[0, { steer: -1, brake: false }]])
    for (let i = 0; i < 3 * HZ - 1; i++) step(r, lock)
    expect(k.resets).toBe(0)
    const progress = k.s
    step(r, lock)
    expect(k).toMatchObject({ resets: 1, next: 0, x: 0, edgeTicks: 0 })
    expect(k.s).toBeGreaterThanOrEqual(progress)
    expect(k.s).toBeLessThan(gates[0])
    Object.assign(k, { x: -HALF, edgeTicks: 179, turn: -1 })
    step(r, new Map([[0, brake]]))
    expect(k).toMatchObject({ resets: 1, edgeTicks: 0 })
  })

  it('lets beginners finish neutrally, rewards a racing line, and slows sustained edge driving', () => {
    const novice = run(neutral)
    const driven = run(trace)
    for (const k of novice.karts) {
      expect(k.resets).toBe(0)
      expect(k.finish).toBeGreaterThan(0)
      expect(k.finish).toBeLessThan(30_000)
      expect(driven.karts[k.seat].finish).toBeLessThan(k.finish!)
    }
    for (const steer of [-1, 1]) {
      const edge = run(() => ({ steer, brake: false }))
      for (const k of edge.karts) {
        expect(k.finish).toBeGreaterThan(novice.karts[k.seat].finish!)
        expect(k.finish).toBeLessThan(60_000)
        expect(k.resets).toBeGreaterThan(0)
      }
    }
  })

  it('replays independent traces through three fresh races and consumes no render state', () => {
    const runs = [run(trace), run(trace), run(trace)]
    expect(runs[0].done).toBe(true)
    expect(
      runs[0].karts.every(
        (k) => k.finish !== null && k.next === 4 && k.resets === 0,
      ),
    ).toBe(true)
    expect(new Set(runs[0].karts.map((k) => k.finish)).size).toBe(4)
    expect(runs[1]).toEqual(runs[0])
    expect(runs[2]).toEqual(runs[0])
    const pristine = createRace(seats)
    expect(pristine).toMatchObject({ deadline: 240_000, tick: 0, done: false })
    expect(
      pristine.karts.every(
        (k) => k.finish === null && k.next === -1 && k.s < 0,
      ),
    ).toBe(true)
    const r = createRace(seats)
    while (!r.done && r.tick <= 240 * HZ) {
      r.karts.forEach((k) => {
        pose(k.s, k.x)
        rank(r, k)
      })
      ordered(r)
      step(r, new Map(seats.map((seat) => [seat, trace(r.tick, seat)])))
    }
    expect(r).toEqual(runs[0])
    step(r, idle)
    expect(r).toEqual(runs[0])
  })
})

describe('deadlines and rank', () => {
  it('accepts the deadline exactly, rejects the next millisecond and skips a tied place', () => {
    const r = createRace(seats)
    r.tick = 10_800
    r.deadline = 180_010
    for (const i of [0, 1])
      Object.assign(r.karts[i], { s: LENGTH, next: 4, finish: 135_010 })
    Object.assign(r.karts[2], { s: LENGTH - 0.17, next: 3, v: 17 })
    Object.assign(r.karts[3], { s: LENGTH - 0.187, next: 3, v: 17 })
    step(r, idle)
    expect(r.done).toBe(true)
    expect(r.karts[2].finish).toBe(180_010)
    expect(r.karts[3]).toMatchObject({ finish: null, retired: true })
    expect(r.karts.map((k) => rank(r, k))).toEqual([1, 1, 3, 4])
  })

  it('grants 45 seconds to trailing drivers and never credits a retired seat', () => {
    const r = createRace([0, 1, 2])
    r.tick = 1200
    Object.assign(r.karts[0], { s: LENGTH - 0.17, next: 3, v: 17 })
    r.karts[1].retired = true
    const blocked = new Map([[2, brake]])
    step(r, blocked)
    expect(r.done).toBe(false)
    expect(r.deadline).toBe(65_010)
    expect(ordered(r).map((k) => k.seat)).toEqual([0, 2, 1])
    while (!r.done && r.tick <= HZ * 240) step(r, blocked)
    expect(r.tick).toBe(Math.ceil(65.01 * HZ))
    expect(r.karts.map((k) => k.finish)).toEqual([20_010, null, null])
    expect(r.karts.map((k) => k.retired)).toEqual([false, true, true])
  })

  it('ends at four minutes with zero finishers, keeping deliberate brakes stationary', () => {
    const r = run(() => brake)
    expect(r.done).toBe(true)
    expect(r.tick).toBe(240 * HZ)
    expect(
      r.karts.every(
        (k) => k.retired && k.finish === null && k.resets === 0 && k.s === -4,
      ),
    ).toBe(true)
    expect(clock(240_000)).toBe('4:00.000')
    expect(clock(59_999.55)).toBe('1:00.000')
  })
})
