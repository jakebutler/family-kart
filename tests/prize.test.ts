import { expect, test } from 'vitest'
import { PLACES, Prize } from '../packages/view/show/prize'

const table = [2, 0, 3, 1].map((seat, i) => ({ seat, place: i + 1 }))
const at = (t: number, auto = true) => {
  const p = new Prize(table, auto)
  p.t = t
  return p
}

test('third, second and first drop onto their steps in this order', () => {
  const there = (t: number) => [0, 1, 2, 3].map((i) => at(t).kart(i).there)
  expect(there(1)).toEqual([false, false, false, true])
  expect(there(2.2)).toEqual([false, false, true, true])
  expect(there(3.4)).toEqual([false, true, true, true])
  expect(there(5)).toEqual([true, true, true, true])
  for (const i of [0, 1, 2])
    expect(at(5.9).kart(i).y).toBeGreaterThan(PLACES[i].high - 0.1)
})

test('nobody comes before the host has said so', () => {
  const p = at(30, false)
  expect(p.kart(0).there).toBe(false)
  p.reveal(1)
  p.t += 0.1
  expect(p.kart(0).there).toBe(true)
  expect(p.kart(1).there).toBe(false)
  expect(p.cup()).toBeNull()
  p.t += 5
  expect(p.cup()!.y).toBeCloseTo(PLACES[0].high, 1)
})

test('the last one sulks until there is a winner to clap for', () => {
  const p = at(1.2)
  expect(p.mood(3, 50).woe).toBeGreaterThan(0)
  const later = Array.from({ length: 12 }, (_, i) => at(8 + i).mood(3, 50))
  expect(later.some((m) => m.cue?.clap)).toBe(true)
  expect(later.every((m) => !m.woe)).toBe(true)
  p.cheer(1)
  expect(p.mood(3, 50).joy).toBe(1)
})
