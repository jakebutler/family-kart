import { describe, expect, it } from 'vitest'
import { createRace, step, type Race } from '../packages/sim'
import { bumpers } from '../packages/sim/contacts'
function grid(n = 2) {
  const race = createRace([0, 1, 2, 3].slice(0, n))
  race.difficulty = 'normal'
  for (const k of race.karts) Object.assign(k, { s: 15, v: 15, next: 0 })
  return race
}
describe('Shared road contact', () => {
  it('splits a side scrape equally, with a single impact and no free distance', () => {
    const r = grid(),
      [a, b] = r.karts
    a.x = -0.85
    b.x = 0.85
    a.turn = 0.7
    b.turn = -0.4
    bumpers(r)
    expect(a.x + b.x).toBeCloseTo(0)
    expect(b.x - a.x).toBeCloseTo(1.86)
    expect(a.bump?.side).toBe(1)
    expect(b.bump?.side).toBe(-1)
    expect(a.bump?.force).toBeGreaterThan(0.6)
    expect([a.s, b.s, a.next, b.next]).toEqual([15, 15, 0, 0])
    r.tick++
    a.x += 0.1
    bumpers(r)
    expect(a.bump?.tick).toBe(0)
  })
  it('lets a boosted kart pass a stationary kart and keeps the stopped driver planted', () => {
    const r = grid(),
      [a, b] = r.karts
    Object.assign(a, { x: 0, s: 11, v: 17 })
    a.gift.ticks = 60
    Object.assign(b, { x: 0, v: 0 })
    const stop = new Map([[1, { brake: true, steer: 0 }]])
    let touched = false
    for (let i = 0; i < 42; i++) {
      step(r, stop)
      touched ||= !!a.bump
      expect(b.s).toBe(15)
      expect(b.x).toBeCloseTo(0, 4)
      expect(
        Math.hypot(a.x - b.x, Math.max(0, Math.abs(a.s - b.s) - 0.64)),
      ).toBeGreaterThan(1.856)
    }
    expect(touched).toBe(true)
    expect(a.s).toBeGreaterThan(b.s + 4)
  })
  it('resolves a four-car squeeze at the road edge without relying on array order', () => {
    const r = grid(4)
    r.karts.forEach((k, i) => (k.x = 2 + i * 0.98))
    const reversed = structuredClone(r)
    reversed.karts.reverse()
    for (const race of [r, reversed]) {
      bumpers(race)
      const xs = race.karts.map((k) => k.x).sort((a, b) => a - b)
      expect(xs[3]).toBeLessThanOrEqual(5)
      expect(xs[0]).toBeGreaterThanOrEqual(-5)
      for (let i = 1; i < 4; i++)
        expect(xs[i] - xs[i - 1]).toBeGreaterThan(1.85)
    }
    expect(reversed.karts.reverse()).toEqual(r.karts)
  })
  it('clears a moving kart pinched between two parked drivers on a single tick', () => {
    const r = grid(3)
    r.karts.forEach((k, i) =>
      Object.assign(k, { x: (i - 1) * 0.99, v: i === 1 ? 20 : 0 }),
    )
    bumpers(r)
    const [a, b, c] = r.karts
    expect(b.x - a.x).toBeGreaterThan(1.858)
    expect(c.x - b.x).toBeGreaterThan(1.858)
    expect(r.karts.map((k) => [k.s, k.v])).toEqual([
      [15, 0],
      [15, 20],
      [15, 0],
    ])
  })
  it('never blocks on retired, finished or ghost drivers', () => {
    const r: Race = grid(3)
    r.ghost = { s: 15, x: 0, seat: 0, turn: 0, ms: 500 }
    r.karts.forEach((k) => (k.x = 0))
    r.karts[1].retired = true
    r.karts[2].finish = 100
    const before = structuredClone(r)
    bumpers(r)
    expect(r).toEqual(before)
  })
})
