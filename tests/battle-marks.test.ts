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
    (turn) => rimSpots(pane, [{ turn, far: 20, size: 1 }])[0]!,
  )
  expect(left.x).toBeLessThan(3)
  expect(right.x).toBeGreaterThan(19)
  expect(back.y).toBeGreaterThan(10)
  expect(Math.abs(back.x - 11)).toBeLessThan(1)
  expect(back.angle).toBe(3.1)
})

it('keeps arrows apart, and off what is written on a pane', () => {
  for (const [w, h] of [
    [22, 12.5],
    [22, 25],
    [44, 25],
  ])
    for (const feed of [0, 1.5, 3])
      for (let n = 0; n < 400; n++) {
        const kart = h < 18 ? h * 0.14 : 0
        const rim = { ...pane, w, h, feed, kart }
        const list = [n * 1.7, n * 2.9 + 1, n * 0.37].map((a, i) => ({
          turn: Math.atan2(Math.sin(a), Math.cos(a)),
          far: 5 + ((n * (i + 3) * 7) % 60),
          size: 0.7 + ((n * (i + 2)) % 6) * 0.09,
        }))
        const spots = rimSpots(rim, list)
        const near = Math.min(...list.map((o) => o.far))
        for (const [i, spot] of spots.entries()) {
          // Only the furthest ever has to do without an arrow.
          if (list[i].far === near) expect(spot).toBeDefined()
          if (!spot) continue
          const { x, y } = spot
          const at = `${JSON.stringify(list[i])} at ${x},${y}`
          expect(x).toBeGreaterThanOrEqual(rim.inset)
          expect(x).toBeLessThanOrEqual(w - rim.inset)
          expect(y).toBeGreaterThanOrEqual(rim.gap / 2)
          expect(y).toBeLessThanOrEqual(h - rim.inset + 1e-6)
          const radar = x > w - rim.radar - 1.4 && y > h - rim.radar - 1.4
          expect(radar, at + ' over the radar').toBe(false)
          expect(x < 5 && y < rim.item, at + ' over the item').toBe(false)
          const own = Math.abs(x - w / 2) < kart + 1
          expect(!!kart && own, at + ' over the kart').toBe(false)
          for (const [j, o] of spots.entries())
            if (o && j > i)
              expect(
                Math.max(Math.abs(o.x - x), Math.abs(o.y - y)),
                at + ' over another',
              ).toBeGreaterThan(1.03 * (list[i].size + list[j].size))
        }
      }
})

it('lets the nearest one have the place, and pushes the others aside', () => {
  const one = { turn: 2.6, far: 8, size: 1.1 }
  const two = { turn: 2.7, far: 30, size: 0.9 }
  const [alone] = rimSpots(pane, [one])
  const [far, near] = rimSpots(pane, [two, one])
  expect(near).toEqual(alone)
  expect(far!.x).toBeLessThan(near!.x)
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
