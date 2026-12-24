import {
  BAIL,
  BOW,
  DRAIN,
  LANES,
  LIFT,
  RIDE,
  SHOP,
  TOP,
} from '../../../../gp/courses/longbeach'
import {
  candyCane,
  greatTree,
  lights as strand,
  present,
  SNOW,
  snowman,
  wreath,
} from '../../festive'
import { reach } from '../../land'
import { onMag } from '../../mag'
import { type Bag, hash } from '../../mesh'
import { ball, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import { ISLES } from './bay'
import { CORAL, MAT, off, type P3, spot } from './kit'
import { ROOF } from './places'
import { stationOf } from './street'

/** Christmas in Long Beach: warm sand, lit palms and trees that float. */

/** Strings with bulbs too small and too many to have rounded edges. */
const lights = (
  b: Bag,
  ...rest: Parameters<typeof strand> extends [Bag, ...infer R] ? R : never
) => {
  const { crisp } = b
  b.crisp = true
  strand(b, ...rest)
  b.crisp = crisp
}

const BULBS = ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4']

/** A tree of nothing but lights, that floats on the bay every December. */
function floater(b: Bag, far: boolean, tall: number, seed: number) {
  b.kind = MAT.planks
  b.box('#d9b27c', 0, 0.2, 0, tall * 0.5, 0.5, tall * 0.5)
  b.kind = MAT.plain
  const n = far ? 6 : 12
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2
    const foot: P3 = [Math.cos(a) * tall * 0.3, 0.8, Math.sin(a) * tall * 0.3]
    lights(b, foot, [0, tall, 0], far, -tall * 0.02, 0.8, tall * 0.02)
  }
  b.glow = 1
  const r = tall * 0.055
  ball(b, BULBS[seed % 5], 0, tall + 0.5, 0, r, r, far ? 6 : 14, far ? 4 : 9)
  b.glow = 0
}

/** A slim tree in a pot, clipped to a cone and wound with bulbs. */
function wound(b: Bag, far: boolean, tall: number, seed: number) {
  const n = far ? 7 : 26
  b.kind = MAT.gloss
  lathe(
    b,
    CORAL,
    0,
    -0.1,
    0,
    [
      [0.4, 0],
      [0.52, 0.5],
      [0.58, 0.5],
      [0.58, 0.62],
      [0.44, 0.62],
    ],
    far ? 7 : 22,
  )
  b.kind = MAT.leaf
  const tiers = far ? 1 : 5
  for (let k = 0; k < tiers; k++) {
    const u = k / tiers
    const [y, h] = [0.5 + u * tall, (tall / tiers) * 1.5]
    b.cone('#2c7a45', 0, y, 0, 0.62 * (1 - u) + 0.12, h, far ? 6 : 16)
  }
  b.kind = MAT.plain
  b.glow = 1
  b.crisp = true
  for (let i = 0; i < n; i++) {
    const u = i / n
    const a = i * 0.9
    const out = 0.66 * (1 - u) + 0.1
    const [x, z] = [Math.cos(a) * out, Math.sin(a) * out]
    ball(
      b,
      seed % 2 ? '#ffd889' : BULBS[i % 5],
      x,
      0.7 + u * tall,
      z,
      0.08,
      0.08,
      7,
      5,
    )
  }
  b.crisp = false
  b.glow = 0
}

export function* festive(stage: Stage) {
  // The shops: bulbs along the roofs, wreaths, and snow from a can.
  for (const side of [-1, 1])
    for (let n = side < 0 ? -23 : -83; n < 66; n += 14) {
      if (side > 0 && n > -34 && n < 20) continue
      const at = spot(stage, side * 15.6, n, {
        y: 4.12,
        face: side < 0 ? 90 : 270,
        s: stationOf(n),
      })
      stage.stand(at, (b, far) => {
        lights(b, [-6, 4.6, 0.9], [6, 4.6, 0.9], far, 0.25, 0.6, 0.13)
        lights(b, [-6, 7.5, 0.4], [6, 7.5, 0.4], far, 0.5, 0.7, 0.15)
        wreath(b, 0, 6.7, 0.5, 0.75, far)
        b.box(SNOW, 0, 7.66, 0.2, 12.4, 0.1, 0.5)
      })
    }
  yield 'Christmas 2'
  // Garlands over the street with a wreath in the middle of each.
  for (const n of [-70, -46, -14, 12, 36, 60]) {
    const p = stage.sample(stationOf(n))
    const l = n < -34 ? -8.3 : -(reach(p, -1) + 1.2)
    const r = reach(p, 1) + 1.2
    const mid = (l + r) / 2
    stage.stand(stage.onRoad(p.s), (b, far) => {
      for (const x of n < -34 ? [r] : [l, r])
        for (let k = 0; k < 6; k++) {
          const y = k * 1.5
          const c = k % 2 ? '#e0263a' : '#ffffff'
          b.tube(c, x, y, 0, 0.17, x, y + 1.5, 0, 0.17, far ? 6 : 16, k === 5)
        }
      lights(b, [l, 8.4, 0], [mid, 7.8, 0], far, 0.8, 0.6, 0.17)
      lights(b, [mid, 7.8, 0], [r, 8.4, 0], far, 0.8, 0.6, 0.17)
      wreath(b, mid, 7.5, 0, 1.1, far)
    })
    stage.lamp(p, '#ffcf8a', 12, 0.8, 7)
  }
  yield 'Christmas 3'
  // Candy canes and lit trees along the pavement.
  for (let n = -88, i = 0; n < 74; n += 7.6, i++)
    for (const side of [-1, 1]) {
      if (side < 0 && n < -34) continue
      const s = stationOf(n)
      const q = stage.onRoad(s, side * (reach(stage.sample(s), side) + 0.9))
      if (i % 2)
        stage.close(q, (b) => candyCane(b, 2.6, i), 1, side < 0 ? 0 : Math.PI)
      else stage.stand(q, (b, far) => wound(b, far, 2.8, i))
    }
  yield 'Christmas 4'
  // The great tree on the beach, with a snowman who has taken precautions.
  const tree = spot(stage, -258, -92, { s: 1010 })
  stage.stand(tree, (b, far) => greatTree(b, 20, far))
  stage.lamp(tree, '#ffd27a', 24, 2.2, 9)
  const man = spot(stage, -300, -104, { face: 30, s: 1010 })
  stage.stand(
    man,
    (b, far) => {
      snowman(b, far)
      b.box('#1b1430', 0, 3.02, 0.56, 0.9, 0.24, 0.1)
      b.tube('#e8edf2', 1.5, 0, 0, 0.06, 1.5, 4.8, 0, 0.06, far ? 4 : 10)
      const sides = far ? 9 : 24
      lathe(
        b,
        (_j, k) => (k % 2 ? CORAL : '#ffffff'),
        1.2,
        4.2,
        0,
        [
          [2.2, 0],
          [1.2, 0.6],
          [0, 0.95],
        ],
        sides,
      )
    },
    1.1,
  )
  yield 'Christmas 5'
  // Everybody has brought Jojo something.
  const p = stage.sample(SHOP + 14)
  const paper = [
    '#e0263a',
    '#2f6fe0',
    '#ffd23c',
    '#9a5cff',
    '#31b56b',
    '#ff7ac4',
  ]
  const roof = spot(stage, ROOF.x, ROOF.n - 6.6, {
    y: 13.9,
    face: ROOF.face,
    s: p.s,
  })
  stage.stand(roof, (b, far) => {
    for (let i = 0; i < 12; i++) {
      const [x, z] = [(hash(i) - 0.5) * 6.6, hash(i * 3) * 2.4 - 1]
      present(b, paper[i % 6], x, 0, z, 0.6 + hash(i * 5) * 0.8, i, far)
    }
  })
  stage.signs.add(
    'TO JOJO. LOVE, EVERYONE',
    { back: '#1f7a44', edge: '#ffd23c', ink: '#ffffff' },
    p.x - p.nx * -7.7,
    12.8,
    p.z - p.nz * -7.7,
    p.yaw - Math.PI / 2,
    9,
    1.1,
    false,
  )
  yield 'Christmas 6'
  // The coaster in outline, and rings of light round the stacks.
  for (let s = LIFT + 20; s < BAIL; s += 8) {
    const mag = s > TOP
    if (s > RIDE.brink && s < RIDE.flat) continue
    const at = (d: number, side: number): P3 => {
      const q = stage.sample(d)
      const lat = side * (reach(q, side) + 0.6)
      if (!mag) return off(q, lat, -0.5)
      const f = onMag(stage.track, d, lat, -0.6)
      return [f.x, f.y, f.z]
    }
    const [near, far] = stage.plot.at(s)
    for (const side of [-1, 1])
      for (const k of [0, 4]) {
        lights(
          near,
          at(s + k, side),
          at(s + k + 4, side),
          false,
          0.1,
          0.9,
          0.14,
        )
        if (!k) lights(far, at(s, side), at(s + 8, side), true, 0.1, 2, 0.24)
      }
  }
  for (const [i, d] of [52, 72, 92].entries()) {
    const q = stage.sample(BAIL + d)
    stage.plot.at(BAIL + d).forEach((b, far) => {
      b.glow = 1
      const n = far ? 8 : 26
      for (let k = 0; k < 4; k++)
        for (let j = 0; j < n; j++) {
          const a = (j / n) * Math.PI * 2
          const y = 16.5 + k * 2.6
          const [x, z] = [Math.cos(a) * 3, Math.sin(a) * 3]
          // The stacks lean toward the stern.
          const lean = (y - 13.7) * 0.12
          ball(
            b,
            BULBS[(j + k + i) % 5],
            q.x + x + lean,
            y,
            q.z + 0.4 + z,
            0.13,
            0.13,
            6,
            4,
          )
        }
      b.glow = 0
    })
  }
  yield 'Christmas 7'
  // Trees that float in the harbor, one on each island, one on the table's end.
  const pools: [number, number, number, number][] = [
    [-92, 66, 12, BAIL + 40],
    [-150, 52, 15, BAIL + 70],
    [-198, 24, 13, BAIL + 90],
    [-76, -56, 14, LANES + 120],
    [-168, -72, 16, LANES + 60],
    [-222, -62, 12, LANES + 10],
    [-330, 60, 16, BOW + 30],
    [-340, -20, 14, 930],
    [-120, 150, 14, BAIL + 60],
  ]
  for (const [i, [x, n, tall, s]] of pools.entries()) {
    const at = spot(stage, x, n, { y: 0, s })
    stage.stand(at, (b, far) => floater(b, far, tall, i))
    stage.lamp(at, i % 2 ? '#ff9ad0' : '#ffd27a', 20, 1.6, 6)
  }
  for (const [i, [x, n, r]] of ISLES.entries()) {
    const at = spot(stage, x, n - r * 0.72, { y: 1.4, s: i ? 820 : BAIL + 60 })
    stage.stand(at, (b, far) => floater(b, far, 11, i + 3))
  }
  const last = stage.onRoad(DRAIN + 24, -13)
  stage.stand(last, (b, far) => greatTree(b, 9, far))
  yield 'Christmas 8'
}
