// Who lives in the grass has lamps too: paper lanterns that grow on stalks,
// mushrooms that shine, and candles in nutshells on the creek.
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, lathe } from '../../shapes'
import { riseOf } from '../../../../gp/rides/trough'
import { put, sampleAt } from '../../course'
import type { Stage } from '../../stage'
import { prop } from './draw'
import { R } from './layout'

const { sin, cos, PI, max } = Math

/** A stalk that bends over the road under the weight of its lanterns. */
function stalk(b: Bag, far: boolean, tall: number, hues: readonly string[]) {
  const n = far ? 5 : 12
  const at = (u: number) =>
    [
      0.5 * sin(u * 5) * 0.3,
      tall * sin(u * 1.75) * 1.02,
      u * u * tall * 0.52,
    ] as const
  b.kind = KIND.leaf
  b.sway = 0
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i / n), at((i + 1) / n)]
    const [r, t] = [0.3 - 0.2 * (i / n), 0.3 - 0.2 * ((i + 1) / n)]
    b.tube(i % 2 ? '#6d9a3f' : '#7aa848', ...p, r, ...q, t, far ? 4 : 8, false)
  }
  hues.forEach((c, k) => {
    const u = 1 - k * 0.24
    const [x, y, z] = at(u)
    const r = 0.95 - k * 0.12
    const top = y - 0.7 - k * 0.2
    b.kind = KIND.leaf
    b.tube('#6d9a3f', x, y, z, 0.07, x, top, z, 0.05, 4, false)
    // A paper lantern with six ribs, as a winter cherry makes them.
    const m = far ? 6 : 18
    const rows = far
      ? [
          [0, 0.1],
          [-0.9, 1],
          [-2.3, 0.02],
        ]
      : [
          [0, 0.12],
          [-0.16, 0.55],
          [-0.5, 0.92],
          [-0.95, 1.02],
          [-1.4, 0.84],
          [-1.85, 0.46],
          [-2.35, 0.02],
        ]
    b.kind = KIND.fabric
    let old: number[] = []
    rows.forEach(([dy, w], j) => {
      const row: number[] = []
      b.glow = j === rows.length - 1 ? 0.25 : 0.62
      for (let i = 0; i <= m; i++) {
        const a = (i / m) * PI * 2
        const rib = far ? 1 : 1 - 0.13 * Math.abs(cos(a * 3))
        row.push(
          b.vert(
            x + sin(a) * w * r * rib,
            top + dy * r,
            z + cos(a) * w * r * rib,
            ink(c),
            far || i % 3 ? 1 : 0.62,
          ),
        )
      }
      if (old.length)
        for (let i = 0; i < m; i++) {
          b.sheet(old[i], row[i], row[i + 1])
          b.sheet(old[i], row[i + 1], old[i + 1])
        }
      old = row
    })
    b.glow = 0
    b.kind = KIND.leaf
    if (!far)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2
        b.box(
          '#7aa848',
          x + sin(a) * 0.24,
          top - 0.02,
          z + cos(a) * 0.24,
          0.2,
          0.06,
          0.5,
          { y: a, x: 0.4 },
        )
      }
  })
  b.kind = KIND.plain
}

/** Small bells that shine from below: enough to read an ant's paper by. */
function bells(b: Bag, far: boolean, c: string, rim: string, seed: number) {
  const list = [
    [0, 0, 1],
    [1.5, 0.7, 0.68],
    [-1.3, 0.9, 0.78],
    [0.5, 1.9, 0.5],
    [-0.4, -1.5, 0.58],
  ]
  for (const [x, z, k] of far ? list.slice(0, 3) : list) {
    const h = (3 + hash(seed + x) * 1.4) * k
    const r = 1.25 * k
    b.kind = KIND.plain
    b.glow = 0.1
    b.tube(
      '#f3f4ff',
      x,
      -0.3,
      z,
      0.24 * k,
      x + 0.2 * k,
      h,
      z,
      0.15 * k,
      far ? 5 : 10,
      false,
    )
    b.glow = 0.26
    lathe(
      b,
      rim,
      x + 0.2 * k,
      h,
      z,
      [
        [r * 0.2, 0.1 * k],
        [r * 0.98, -0.5 * k],
      ],
      far ? 7 : 18,
    )
    b.glow = 0.13
    lathe(
      b,
      c,
      x + 0.2 * k,
      h,
      z,
      [
        [r, -0.52 * k],
        [r * 0.92, -0.1 * k],
        [r * 0.7, 0.42 * k],
        [r * 0.36, 0.8 * k],
        [0, 0.94 * k],
      ],
      far ? 7 : 18,
    )
    if (!far)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + seed
        b.glow = 0.5
        ball(
          b,
          '#ffffff',
          x + 0.2 * k + sin(a) * r * 0.74,
          h + 0.32 * k,
          z + cos(a) * r * 0.74,
          0.1 * k,
          0.07 * k,
          7,
          4,
        )
      }
  }
  b.glow = 0
  b.kind = KIND.plain
}

/** Half a walnut with a birthday candle, out for the evening. */
function nutshell(b: Bag, far: boolean) {
  const n = far ? 8 : 20
  b.kind = KIND.wood
  lathe(
    b,
    '#a9713f',
    0,
    0,
    0,
    [
      [0, -0.35],
      [0.8, -0.2],
      [1.25, 0.25],
      [1.32, 0.62],
      [1.16, 0.62],
      [1.05, 0.28],
      [0, 0.12],
    ],
    n,
  )
  b.kind = KIND.gloss
  for (let i = 0; i < 5; i++)
    b.tube(
      i % 2 ? '#e5382f' : '#fff3dc',
      0,
      0.1 + i * 0.42,
      0,
      0.26,
      0,
      0.1 + (i + 1) * 0.42,
      0,
      0.25,
      far ? 5 : 12,
      i === 4,
    )
  b.kind = KIND.plain
  b.glow = 1
  ball(b, '#ffe08a', 0, 2.62, 0, 0.17, 0.4, far ? 5 : 10, far ? 4 : 7)
  b.glow = 0
}

const WARM = [
  ['#ff8a2f', '#ffb14a', '#ff6a3a'],
  ['#ffb03a', '#ff7a3a'],
  ['#ff6f4a', '#ffa83a', '#ffc85a'],
] as const
const COOL = [
  ['#5fe0ff', '#c8f6ff', '#4fc8ff'],
  ['#b48cff', '#efe0ff', '#a070ff'],
  ['#5effb4', '#d8ffe8', '#4fe0a0'],
  ['#ff8fd0', '#ffe0f2', '#ff70c0'],
] as const

/** Lamps all the way from the mouth of the drain to the garden hose. */
export function* nightlife(stage: Stage): Generator<string, void> {
  const lantern = (s: number, side: number, k: number) => {
    const p = stage.sample(s)
    const lat = side * ((side < 0 ? p.leftW : p.rightW) + 1.6 + hash(k) * 1.4)
    const at = stage.site(s, lat)
    const tall = 8.4 + hash(k * 3) * 2.6
    prop(
      stage,
      s,
      at.x,
      at.y - 0.3,
      at.z,
      p.yaw + (side * PI) / 2 + (hash(k * 7) - 0.5) * 0.9,
      (b, far) => stalk(b, far, tall, WARM[k % 3]),
    )
    // The light falls on the way, not on the bank.
    const on = stage.onRoad(s, lat - side * 4)
    stage.lamps.add(on.x, on.y + 7, on.z, '#ffa648', 15, 1.5)
  }
  for (let s = 1062, k = 0; s < R.lawn[1] - 6; s += 13.5, k++)
    lantern(s, k % 2 ? 1 : -1, k)
  for (let s = 948, k = 30; s < R.creek[1] - 4; s += 17, k++)
    lantern(s, k % 2 ? 1 : -1, k)
  // What they and the moon leave on the path between them.
  for (let s = 1060; s < R.lawn[1]; s += 7.5) {
    const on = stage.onRoad(s, 5 * Math.sin(s * 0.7))
    stage.lamps.add(on.x, on.y + 8, on.z, '#ffc68a', 13, 0.95)
  }
  for (let s = 946; s < R.creek[1]; s += 9) {
    const on = stage.onRoad(s, 4 * Math.sin(s * 0.6))
    stage.lamps.add(on.x, on.y + 8, on.z, '#cfe0ff', 13, 0.8)
  }
  yield 'lanterns'
  const cluster = (s: number, side: number, k: number, size: number) => {
    const p = stage.sample(s)
    const lat =
      side * ((side < 0 ? p.leftW : p.rightW) + 0.9 + hash(k * 5) * 0.8)
    const at = stage.site(s, lat)
    const [c, rim, light] = COOL[k % 4]
    prop(
      stage,
      s,
      at.x,
      at.y,
      at.z,
      k * 1.3,
      (b, far) => bells(b, far, c, rim, k),
      size,
    )
    const on = stage.onRoad(s, lat - side * 2)
    stage.lamps.add(on.x, on.y + 3, on.z, light, 11, 1.25)
  }
  for (let s = 1057, k = 0; s < R.lawn[1] - 4; s += 9.4, k++)
    cluster(
      s,
      k % 3 === 1 ? -1 : k % 3 ? 1 : k % 2 ? 1 : -1,
      k,
      0.75 + hash(k) * 0.5,
    )
  for (let s = 943, k = 7; s < R.creek[1]; s += 12.5, k++)
    cluster(s, k % 2 ? 1 : -1, k, 0.7 + hash(k) * 0.4)
  yield 'mushrooms'
  const a = { x: 0, y: 0, z: 0 }
  for (let s = 952, k = 0; s < 1050; s += 11, k++) {
    const p = sampleAt(stage.track, s)
    const side = k % 2 ? 1 : -1
    const lat = side * ((side < 0 ? p.leftW : p.rightW) - 0.9)
    put(p, lat, 0, a)
    const y = p.y + max(0.3, riseOf(p, lat)) + 0.1
    prop(stage, s, a.x, y, a.z, k, nutshell, 0.8)
    stage.lamps.add(a.x, y + 3, a.z, '#ffbf6a', 10, 1.2)
  }
  yield 'candles'
}
