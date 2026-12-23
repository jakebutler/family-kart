import { expect, test } from 'vitest'
import type { GpKart } from '../packages/gp/types'
import { Attention } from '../packages/view/gp/attention'

/** A kart on a straight road north, `ahead` metres up and `side` to the right. */
const kart = (seat: number, ahead: number, side = 0, mode = 'ground') =>
  ({ seat, x: side, y: 0, z: -ahead, vx: 0, vz: -20, yaw: 0, mode }) as GpKart

/** What the driver in seat 0 looks at while a rival goes from `a` to `b`. */
function drive(a: number, b: number, side: number, mode?: string) {
  const mind = new Attention()
  const seen: number[] = []
  for (let i = 0; i <= 60; i++) {
    const at = a + ((b - a) * i) / 60
    mind.update([kart(0, i, 0, mode), kart(1, i + at, side)], i)
    seen.push(mind.of(0))
  }
  return seen
}

test('a driver looks back at a rival who comes up, on the right side', () => {
  const right = drive(-7, -2, 1.5)
  expect(Math.max(...right)).toBeGreaterThan(1.8)
  expect(Math.min(...right)).toBe(0)
  expect(Math.min(...drive(-7, -2, -1.5))).toBeLessThan(-1.8)
})

test('and follows them past, then looks at the road again', () => {
  const mind = new Attention()
  const seen: number[] = []
  for (let i = 0; i <= 240; i++) {
    mind.update([kart(0, i), kart(1, i - 6 + i / 15, 2)], i)
    seen.push(mind.of(0))
  }
  expect(seen[60]).toBeGreaterThan(1.8)
  expect(seen[105]).toBeGreaterThan(0)
  expect(seen[105]).toBeLessThan(1.2)
  expect(seen[240]).toBe(0)
})

test('nobody looks round for a rival who falls back, or in a spin', () => {
  expect(drive(-2, -7, 1).every((a) => a === 0)).toBe(true)
  expect(drive(-7, -2, 1, 'spin').every((a) => a === 0)).toBe(true)
})

test('a rival who hangs on behind is not stared at', () => {
  const mind = new Attention()
  let stares = 0
  for (let i = 0; i < 600; i++) {
    mind.update([kart(0, i), kart(1, i - 4 + Math.sin(i / 9), 1)], i)
    if (mind.of(0)) stares++
  }
  expect(stares).toBeGreaterThan(60)
  expect(stares).toBeLessThan(260)
})
