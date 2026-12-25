import * as T from 'three'
import { expect, it } from 'vitest'
import {
  type ArenaKey,
  arenaOf,
  initBattle,
  stepBattle,
} from '../packages/battle'
import { spaceOf } from '../packages/battle/space'
import { createRace } from '../packages/sim'
import { blankLens, frameLens } from '../packages/view/battle/lens'
import { type Rim, rimSpots } from '../packages/view/battle/rim'
import { doorTo, spotsOf } from '../packages/view/battle/spots'

const pane: Rim = {
  w: 22,
  h: 12.5,
  item: 7,
  radar: 6.3,
  top: 1.9,
  feed: 0,
  news: 9.5,
  gap: 3,
  inset: 1.9,
}

function battle(arena: ArenaKey) {
  const race = createRace([0, 1, 2, 3], 1)
  const no = [false, false, false, false]
  initBattle(race, {
    arena,
    klass: 'rally',
    assists: no,
    autoGas: no,
    level: 'normal',
  })
  while (race.gp!.flow === 'countdown') stepBattle(race, new Map())
  return { race, space: spaceOf(arenaOf(arena)) }
}

it('points to the side to which one has to turn, lower for those behind', () => {
  const [left, right, back] = [-1.2, 1.2, 3.1].map(
    (turn) => rimSpots(pane, [turn])[0],
  )
  expect(left.x).toBeLessThan(3)
  expect(right.x).toBeGreaterThan(19)
  expect(back.y).toBeGreaterThan(10)
  expect(Math.abs(back.x - 11)).toBeLessThan(1)
  expect(back.angle).toBe(3.1)
})

it('keeps arrows apart, and off what is written on a pane', () => {
  for (const w of [14, 22, 44])
    for (const h of [12.5, 25])
      for (const feed of [0, 3])
        for (let n = 0; n < 120; n++) {
          const rim = { ...pane, w, h, feed }
          const turns = [n * 1.7, n * 2.9 + 1, n * 0.37].map((a) =>
            Math.atan2(Math.sin(a), Math.cos(a)),
          )
          const spots = rimSpots(rim, turns)
          const half = rim.gap / 2 - 1e-6
          for (const [i, { x, y }] of spots.entries()) {
            expect(x).toBeGreaterThanOrEqual(half)
            expect(x).toBeLessThanOrEqual(w - half)
            expect(y).toBeGreaterThanOrEqual(half)
            expect(y).toBeLessThanOrEqual(h - half)
            const radar = x > w - rim.radar && y > h - rim.radar
            expect(radar, `${turns[i]} over the radar`).toBe(false)
            const item = x < rim.gap && y < rim.item
            expect(item, `${turns[i]} over the item`).toBe(false)
            if (w < 20) continue
            for (const o of spots.slice(i + 1))
              expect(Math.hypot(o.x - x, o.y - y)).toBeGreaterThan(
                rim.gap * 0.7,
              )
          }
        }
})

it('knows who is in the picture, and which way to turn for the others', () => {
  const { race, space } = battle('park')
  const [k, front, right, back] = race.gp!.karts
  const cam = new T.PerspectiveCamera()
  Object.assign(k, { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, yawRate: 0 })
  // Nothing stands in the way of these.
  const open = { ...space, inRoom: space.inRoom.map(() => []), flapsIn: [[]] }
  Object.assign(front, { x: 3, y: 0, z: -20 })
  Object.assign(right, { x: 20, y: 0, z: 2 })
  Object.assign(back, { x: -2, y: 0, z: 18 })
  const see = () => {
    const st = blankLens()
    frameLens(cam, k, race.gp!.tune, st, 1, 16 / 9, false, 0, open, 0)
    cam.updateMatrixWorld(true)
    return spotsOf(open, race, k, cam).others
  }
  const [a, b, c] = see()
  expect(a.how).toBe('seen')
  expect(a.x).toBeGreaterThan(0.5)
  expect(a.x).toBeLessThan(0.7)
  expect(a.far).toBeCloseTo(Math.hypot(3, 20))
  expect(b.how).toBe('out')
  expect(b.turn).toBeGreaterThan(1)
  expect(c.how).toBe('out')
  expect(c.turn).toBeLessThan(-2.5)
  // Whoever has no balloon left is none of anybody's business.
  race.battle!.drivers[back.seat].balloons = 0
  expect(see()).toHaveLength(2)
})

it('leads through the nearest door to those in another room', () => {
  const def = arenaOf('mantel')
  const i = def.portals.findIndex((p) => def.portals[p.to].room !== p.room)
  const p = def.portals[i]
  const q = def.portals[p.to]
  const near = doorTo(def, p.room, p.x, p.z, q.room, q.x, q.z)
  expect(near.i).toBe(i)
  expect(near.far).toBeCloseTo(0)
  expect(doorTo(def, p.room, 0, 0, 99, 0, 0).i).toBe(-1)
})

it('takes up a turn softly, and looks a little to whoever is aimed at', () => {
  const { race, space } = battle('park')
  const open = { ...space, inRoom: space.inRoom.map(() => []), flapsIn: [[]] }
  const [k] = race.gp!.karts
  Object.assign(k, { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, yawRate: 0 })
  const cam = new T.PerspectiveCamera()
  const dir = new T.Vector3()
  const run = (reduced: boolean, turn: number, aim: typeof k | null) => {
    const st = blankLens()
    k.yaw = 0
    const looks: number[] = []
    for (let i = 0; i < 180; i++) {
      if (i > 30) k.yaw += turn / 60
      const { tune } = race.gp!
      frameLens(cam, k, tune, st, 1 / 60, 16 / 9, reduced, 0, open, 0, 0, aim)
      cam.updateMatrixWorld(true)
      cam.getWorldDirection(dir)
      looks.push(Math.atan2(dir.x, -dir.z))
    }
    return looks.map((a, i) => {
      const step = i ? a - looks[i - 1] : 0
      return { a, step: Math.atan2(Math.sin(step), Math.cos(step)) * 60 }
    })
  }
  // Karts turn 2.5 radians a second. The lens gets there within a moment, and
  // never faster than its kart by much.
  const swung = run(false, 2.5, null)
  const steps = swung.map((o) => o.step)
  expect(steps[31]).toBeLessThan(0.5)
  expect(Math.max(...steps)).toBeLessThan(3)
  expect(steps.at(-1)).toBeCloseTo(2.5, 1)
  const aside = Object.assign({ ...k }, { x: 9, z: -20 })
  const [calm, still] = [false, true].map((r) => run(r, 0, aside).at(-1)!.a)
  expect(calm).toBeGreaterThan(0.08)
  expect(calm).toBeLessThan(0.2)
  expect(still).toBeCloseTo(0)
})
