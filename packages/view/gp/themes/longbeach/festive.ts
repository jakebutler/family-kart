import type { GpTrack } from '../../../../gp/types'
import {
  candyCane,
  greatTree,
  lights,
  present,
  SNOW,
  snowman,
  wreath,
} from '../../festive'
import { reach } from '../../land'
import { type Bag, hash } from '../../mesh'
import { ball } from '../../shapes'
import type { Stage } from '../../stage'
import { CORAL, off, spot } from './kit'
import { JOJO } from './park'
import { DINER, front, SHOPS, THEATRE } from './row'

/** Courses in their Christmas clothes, for those who dress the actors. */
export const dressed = new WeakSet<GpTrack>()

const BULBS = ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4']

/** A tree of nothing but lights, that floats on the bay every December. */
function floater(b: Bag, far: boolean, tall: number, seed: number) {
  b.box('#d9b27c', 0, 0.2, 0, tall * 0.5, 0.5, tall * 0.5)
  const n = far ? 5 : 9
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2
    lights(
      b,
      [Math.cos(a) * tall * 0.3, 0.8, Math.sin(a) * tall * 0.3],
      [0, tall, 0],
      far,
      -tall * 0.02,
      0.9,
      tall * 0.026,
    )
  }
  b.glow = 1
  ball(b, BULBS[seed % 5], 0, tall + 0.5, 0, tall * 0.055, tall * 0.055, 6, 4)
  b.glow = 0
}

/** A slim tree in a pot, clipped to a cone and wound with bulbs. */
function wound(b: Bag, far: boolean, tall: number, seed: number) {
  const n = far ? 7 : 20
  b.tube(CORAL, 0, -0.5, 0, 0.42, 0, 0.5, 0, 0.56, far ? 5 : 8)
  b.tube('#2c7a45', 0, 0.45, 0, 0.5, 0, tall + 0.6, 0, 0.08, far ? 5 : 8)
  b.glow = 1
  for (let i = 0; i < n; i++) {
    const u = i / n
    const a = i * 0.9
    const c = seed % 2 ? '#ffd889' : BULBS[i % 5]
    const out = 0.52 - u * 0.4
    b.box(
      c,
      Math.cos(a) * out,
      0.6 + u * tall,
      Math.sin(a) * out,
      0.2,
      0.2,
      0.2,
    )
  }
  b.glow = 0
}

/** Christmas in Long Beach: warm sand, lit palms and trees that float. */
export function* festive(stage: Stage) {
  dressed.add(stage.track)
  // The shops of the row: bulbs, a wreath and a little snow from a can.
  for (const e of SHOPS) {
    const at = front(stage, e.s, e.side)
    const { w, h } = e.shop
    stage.stand(at, (b, far) => {
      lights(b, [-w / 2, 3.72, 0.5], [w / 2, 3.72, 0.5], far, 0.1, 0.8, 0.18)
      lights(
        b,
        [-w / 2, h + 0.1, 0.5],
        [w / 2, h + 0.1, 0.5],
        far,
        0.4,
        0.9,
        0.22,
      )
      wreath(b, 0, h - 0.7, 0.4, 0.75, far)
      b.box(SNOW, 0, 5.62, 0.34, w, 0.16, 0.6)
    })
  }
  const eat = front(stage, DINER.s, DINER.side)
  stage.stand(eat, (b, far) => {
    lights(b, [-6.6, 5, 0.6], [6.6, 5, 0.6], far, 0.2, 0.9, 0.24)
    wreath(b, -4.6, 6.4, 0.2, 0.9, far)
  })
  stage.stand(front(stage, THEATRE.s, THEATRE.side), (b, far) => {
    for (const s of [-1, 1])
      lights(b, [s * 7.4, 11, 0.5], [0, 16.4, 2.4], far, 0.5, 0.9, 0.24)
    wreath(b, 0, 9.4, 2.4, 1.2, far)
  })
  yield 'Christmas 2'
  // Garlands over the street with a wreath in the middle of each. Gliders come
  // in low over the end of the beach, so there the poles wear the wreaths.
  for (const s of [22, 74, 1130, 1174, 1206, 1118]) {
    const p = stage.sample(s)
    const l = -(reach(p, -1) + 1.2)
    const r = reach(p, 1) + 1.2
    const mid = (l + r) / 2
    stage.stand(stage.onRoad(s), (b, far) => {
      for (const x of [l, r]) {
        for (let k = 0; k < 6; k++)
          b.tube(
            k % 2 ? '#e0263a' : '#ffffff',
            x,
            -0.6 + k * 1.5,
            0,
            0.2,
            x,
            0.9 + k * 1.5,
            0,
            0.2,
            5,
            k === 5,
          )
        b.box(SNOW, x, 8.5, 0, 0.7, 0.3, 0.7)
      }
      if (s > 1100 && s < 1150) {
        for (const x of [l, r]) wreath(b, x, 7.3, 0.3, 0.9, far)
        return
      }
      lights(b, [l, 8.2, 0], [mid, 7.6, 0], far, 0.8, 0.9, 0.26)
      lights(b, [mid, 7.6, 0], [r, 8.2, 0], far, 0.8, 0.9, 0.26)
      wreath(b, mid, 7.4, 0, 1.1, far)
    })
    stage.lamp(p, '#ffcf8a', 12, 0.8, 7)
  }
  yield 'Christmas 3'
  // Candy canes and lit trees along the road, clear of the name of the ship.
  for (let s = 0, i = 0; s < 1215; s += 13, i++) {
    if (s > 84 && s < 1040) continue
    for (const side of [-1, 1]) {
      const p = stage.sample(s)
      if (side < 0 && s > 32 && s < 72) continue
      const q = stage.onRoad(s, side * (reach(p, side) + 1.1))
      if (i % 3 === 0)
        stage.close(q, (b) => candyCane(b, 2.8, i), 1, side < 0 ? 0 : Math.PI)
      else if (i % 3 === 1) stage.stand(q, (b, far) => wound(b, far, 3.4, i))
    }
  }
  yield 'Christmas 4'
  // The great tree by the beach, dug into the sand with a snowman of sand.
  const tree = stage.site(1112, 27)
  stage.stand({ ...tree, y: Math.max(1.4, tree.y) }, (b, far) =>
    greatTree(b, 22, far),
  )
  stage.lamp(tree, '#ffd27a', 24, 2.2, 9)
  const man = stage.site(1096, -18.4)
  stage.stand(
    man,
    (b, far) => {
      snowman(b, far)
      // It is 21 degrees. He has taken precautions.
      b.box('#1b1430', 0, 3.02, 0.56, 0.9, 0.24, 0.1)
      b.tube('#e8edf2', 1.5, 0, 0, 0.06, 1.5, 4.8, 0, 0.06, 4)
      b.cone(CORAL, 1.2, 4.3, 0, 2.2, 0.9, 9)
    },
    1.1,
  )
  yield 'Christmas 5'
  // Everybody has brought Jojo something.
  const seat = spot(stage, JOJO.x, JOJO.n, { face: JOJO.face })
  stage.stand(seat, (b, far) => {
    const paper = [
      '#e0263a',
      '#2f6fe0',
      '#ffd23c',
      '#9a5cff',
      '#31b56b',
      '#ff7ac4',
    ]
    for (let i = 0; i < 15; i++) {
      const a = (i / 14 - 0.5) * 2.5
      const r = 7.6 + hash(i * 3) * 1.6
      present(
        b,
        paper[i % 6],
        Math.sin(a) * r,
        0.1,
        Math.cos(a) * r,
        1.1 + hash(i) * 0.9,
        i,
        far,
      )
    }
  })
  stage.signs.add(
    'TO JOJO. LOVE, EVERYONE',
    { back: '#1f7a44', edge: '#ffd23c', ink: '#ffffff' },
    seat.x + Math.sin(Math.PI - seat.yaw) * 10.4,
    seat.y + 1.5,
    seat.z + Math.cos(Math.PI - seat.yaw) * 10.4,
    seat.yaw,
    8,
    1.5,
  )
  yield 'Christmas 6'
  // The coaster and the ship in outline.
  for (let s = 108; s < 364; s += 8) {
    const [p, q] = [stage.sample(s), stage.sample(s + 8)]
    for (const side of [-1, 1]) {
      const a = off(p, side * (reach(p, side) + 0.5), -0.5)
      const c = off(q, side * (reach(q, side) + 0.5), -0.5)
      const [near, far] = stage.plot.at(s)
      lights(near, a, c, false, 0.5, 1.3, 0.24)
      if ((s / 4) % 4 === 0) lights(far, a, c, true, 0.5, 2, 0.24)
    }
  }
  for (const [i, x] of [61, 83, 105].entries())
    stage.plot.at(617 + x).forEach((b, far) => {
      const rings = far ? 2 : 4
      for (let k = 0; k < rings; k++) {
        const y = 18.4 + k * (16 / rings)
        const n = far ? 6 : 12
        b.glow = 1
        for (let j = 0; j < n; j++) {
          const a = (j / n) * Math.PI * 2
          b.box(
            BULBS[(j + k + i) % 5],
            x + Math.cos(a) * 3.1,
            y,
            -93.4 + Math.sin(a) * 3.1,
            0.3,
            0.36,
            0.3,
          )
        }
        b.glow = 0
      }
    })
  yield 'Christmas 7'
  // Trees that float on the lagoon and off the beach.
  const pools: [number, number, number, number][] = [
    [78, 44, 11, 600],
    [104, 18, 14, 600],
    [66, 20, 9, 600],
    [96, -124, 14, 1040],
    [48, -118, 11, 1040],
    [4, -120, 13, 1060],
    [96, 142, 14, 700],
    [44, 150, 12, 690],
    [232, 92, 15, 760],
    [176, 118, 11, 760],
    [252, -10, 14, 870],
  ]
  for (const [i, [x, n, tall, s]] of pools.entries()) {
    const at = spot(stage, x, n, { y: 0, s })
    stage.stand(at, (b, far) => floater(b, far, tall, i))
    stage.lamp(at, i % 2 ? '#ff9ad0' : '#ffd27a', 20, 1.6, 6)
  }
}
