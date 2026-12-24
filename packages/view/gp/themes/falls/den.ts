// Where Bigfoot lives, what he leaves behind on the road, and the wall that
// the scientists never look at.
import { PLANTS } from '../../foliage'
import { reach } from '../../land'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { hang, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { BAYS, rockOut } from './crag'
import { card, CREAM, GOLD, pane, RED, sub, tub } from './parts'

const HOME = BAYS[1]

/** The sole of a left foot, a metre and a half long, seen from above. */
const SOLE: [right: number, ahead: number][] = [
  [0.02, -0.76],
  [0.2, -0.68],
  [0.25, -0.45],
  [0.2, -0.15],
  [0.33, 0.12],
  [0.36, 0.33],
  [0.2, 0.44],
  [-0.12, 0.4],
  [-0.33, 0.27],
  [-0.35, 0.02],
  [-0.24, -0.25],
  [-0.23, -0.55],
  [-0.14, -0.71],
]
const TOES: [right: number, ahead: number, size: number][] = [
  [0.27, 0.6, 0.15],
  [0.05, 0.62, 0.105],
  [-0.12, 0.57, 0.095],
  [-0.27, 0.49, 0.085],
  [-0.39, 0.37, 0.075],
]

type At = (right: number, ahead: number) => [x: number, y: number, z: number]

/** One footprint, drawn wherever `at` puts it. */
function sole(b: Bag, at: At, color: string, left: number, far: boolean) {
  const c = ink(color)
  const fan = (list: readonly (readonly [number, number])[]) => {
    const all = list.map(([x, y]) => at(x * left, y))
    if (left < 0) all.reverse()
    const mid = (k: 0 | 1 | 2) => all.reduce((o, p) => o + p[k], 0) / all.length
    const m = b.vert(mid(0), mid(1), mid(2), c)
    const v = all.map((p) => b.vert(p[0], p[1], p[2], c, 0.92))
    v.forEach((q, i) => b.tri(m, q, v[(i + 1) % v.length]))
  }
  fan(SOLE)
  const n = far ? 4 : 7
  for (const [x, y, r] of TOES)
    fan(
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        return [x + Math.cos(a) * r, y + Math.sin(a) * r * 1.15] as const
      }),
    )
}

/** The road between two of its samples: a point, and the ways ahead and right. */
function between(stage: Stage, s: number) {
  const k = Math.floor(s / 2) * 2
  const [a, b] = [stage.sample(k), stage.sample(k + 2)]
  const u = (s - k) / 2
  const mix = (v: number, w: number) => v + (w - v) * u
  const step = Math.hypot(b.x - a.x, b.z - a.z) || 1
  return {
    p: a,
    x: mix(a.x, b.x),
    y: mix(a.y, b.y),
    z: mix(a.z, b.z),
    right: [-mix(a.nx, b.nx), -mix(a.ny, b.ny), -mix(a.nz, b.nz)],
    ahead: [(b.x - a.x) / step, (b.y - a.y) / step, (b.z - a.z) / step],
  }
}

/** Muddy feet cross the road. They pale with every step, as far as `dry`. */
function tracks(
  stage: Stage,
  path: readonly (readonly [s: number, lat: number])[],
  stride: number,
  dry = 0,
) {
  const spans = path.slice(1).map(([s1, l1], i) => {
    const [s0, l0] = path[i]
    return {
      s0,
      l0,
      ds: s1 - s0,
      dl: l1 - l0,
      long: Math.hypot(s1 - s0, l1 - l0),
    }
  })
  const total = spans.reduce((o, q) => o + q.long, 0)
  let left = 1
  for (let gone = 0; gone < total; gone += stride, left = -left) {
    let rest = gone
    const q = spans.find((o) =>
      rest < o.long ? true : ((rest -= o.long), false),
    )
    if (!q) break
    const [ds, dl] = [q.ds / q.long, q.dl / q.long]
    // Beside the line, and turned out a little, as people walk.
    const s = q.s0 + ds * rest + dl * left * 0.42
    const lat = q.l0 + dl * rest - ds * left * 0.42
    const o = between(stage, s)
    const edge = reach(o.p, Math.sign(lat))
    const paved = Math.abs(lat) < edge - 0.2
    const tone = paved
      ? mixed('#a88a62', '#74757a', (dry * gone) / total)
      : mixed('#4e3a28', '#6a5138', hash(s))
    const [c, n] = [Math.cos(left * 0.12), Math.sin(left * -0.12)]
    const [fs, fl] = [ds * c - dl * n, dl * c + ds * n]
    stage.plot.at(s).forEach((b, far) => {
      b.kind = KIND.plain
      sole(
        b,
        (r, a) => {
          const [u, v] = [fs * a - fl * r, lat + fl * a + fs * r]
          const at = (k: number) => o.ahead[k] * u + o.right[k] * v
          const [x, z] = [o.x + at(0), o.z + at(2)]
          const road = o.y + at(1) + (paved ? 0.03 : 0.2)
          return [
            x,
            Math.abs(lat) < edge + 3.4 ? road : stage.land.height(x, z) + 0.12,
            z,
          ]
        },
        tone,
        left,
        far > 0,
      )
    })
  }
}
const mixed = (a: string, b: string, u: number) =>
  `#${ink(a).clone().lerp(ink(b), u).getHexString()}`

/** His washing: long johns, a sock for each foot, and a scarf from his aunt. */
function washing(b: Bag, far: boolean, long: number, drop: number) {
  const top = 3.7
  b.kind = KIND.wood
  b.tube('#7d5233', 0, -0.5, 0, 0.13, 0.08, top + 0.35, 0, 0.09, 6)
  b.tube(
    '#7d5233',
    long,
    drop - 0.5,
    0,
    0.13,
    long - 0.1,
    drop + top + 0.35,
    0,
    0.09,
    6,
  )
  b.kind = KIND.fabric
  const rope = hang([0.06, top, 0], [long - 0.08, drop + top, 0], 0.32, 8)
  for (let i = 1; i < rope.length; i++)
    b.tube('#e8d9bd', ...rope[i - 1], 0.025, ...rope[i], 0.025, 3, false)
  const on = (x: number) => {
    const u = (x / long) * 8
    const i = Math.min(7, Math.floor(u))
    return rope[i][1] + (rope[i + 1][1] - rope[i][1]) * (u - i)
  }
  const peg = (x: number) =>
    far || b.box('#e2b680', x, on(x) + 0.02, 0.05, 0.07, 0.22, 0.08)
  b.sway = 0.16
  // Long johns with a flap, wide enough for two.
  sub(b, 2.1, on(2.1), 0, 0, () => {
    const legs: [number, number][] = [
      [-0.95, 0],
      [0.95, 0],
      [0.98, -0.8],
      [0.86, -2.25],
      [0.24, -2.25],
      [0.03, -1.15],
      [-0.2, -2.25],
      [-0.84, -2.25],
      [-0.98, -0.8],
    ]
    plate(b, '#d8433a', legs, -0.05, 0.05)
    plate(
      b,
      '#f2f0e8',
      [
        [-0.45, -0.2],
        [0.45, -0.2],
        [0.45, -0.78],
        [-0.45, -0.78],
      ],
      0.05,
      0.08,
    )
    if (far) return
    for (const x of [-0.36, 0.36])
      card(b, '#2b3246', x, -0.28, 0.09, 0.09, 0.09)
    for (const x of [-0.53, 0.54]) card(b, '#f2f0e8', x, -2.12, 0.06, 0.6, 0.16)
  })
  for (const x of [1.25, 2.95]) peg(x)
  // Socks: one of each, and the third one that every wash returns.
  for (const [k, x] of [3.75, 4.75, 5.7].entries()) {
    if (x > long - 0.5) break
    sub(b, x, on(x), 0, 0, () => {
      plate(
        b,
        ['#2f7f6a', GOLD, '#2f7f6a'][k],
        [
          [-0.24, 0],
          [0.24, 0],
          [0.24, -0.86],
          [0.72, -1.05],
          [0.74, -1.36],
          [0.1, -1.42],
          [-0.22, -1.2],
        ],
        -0.05,
        0.05,
      )
      if (!far)
        for (const y of [-0.14, -0.4, -0.66])
          card(b, CREAM, 0, y, 0.06, 0.48, 0.11)
    })
    peg(x)
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** An armchair of logs with a cushion of moss, and a stump for his feet. */
function chair(b: Bag, far: boolean) {
  b.kind = KIND.bark
  for (const e of [-1, 1]) {
    b.tube('#6d4630', e * 1.05, 0.1, -0.9, 0.36, e * 1.05, 0.95, 0.95, 0.36, 8)
    b.tube('#7d5233', e * 0.95, 0.2, -0.95, 0.3, e * 0.85, 2.7, -1.35, 0.24, 8)
  }
  for (const y of [1.1, 1.65, 2.2])
    b.tube(
      '#855a38',
      -1,
      y,
      -1.02 - y * 0.12,
      0.26,
      1,
      y,
      -1.02 - y * 0.12,
      0.26,
      7,
    )
  b.tube('#6d4630', 0, -0.3, 2.3, 0.62, 0, 0.55, 2.3, 0.55, 9)
  b.kind = KIND.leaf
  b.lump('#6f9a3f', 0, 0.62, -0.1, 0.95, 0.3, 0.95, 3)
  b.lump('#7da748', 0, 0.62, 2.3, 0.56, 0.16, 0.56, 5)
  b.kind = KIND.plain
  if (far) return
  // Cocoa, still warm.
  tub(b, RED, 1.05, 1.28, 0.75, 0.2, 0.34)
}

/** Grass, ferns and toadstools up to the foot of the rock. */
function garden(stage: Stage) {
  for (let i = 0; i < 96; i++) {
    const s = HOME.s - 17 + (i / 96) * 34 + hash(i) * 0.6
    const p = stage.sample(s)
    const edge = reach(p, -1)
    const free = rockOut(stage.track, stage.land, s, -1, p.y + 0.6)
    const u = hash(i * 3 + 1)
    const out = 0.9 + u * Math.max(0.1, free - 1.3)
    // The path to his door stays open.
    if (Math.abs(s - HOME.s) < 1.7 && u < 0.9) continue
    const at = stage.onRoad(s, -edge - out)
    const b = stage.plot.at(s)[0]
    const k = hash(i * 7 + 5)
    b.place(at.x, at.y + 0.04, at.z, k * 6)
    if (k < 0.12) {
      b.kind = KIND.plain
      for (const [x, z, h] of [
        [0, 0, 0.5],
        [0.32, 0.2, 0.32],
      ]) {
        b.tube(CREAM, x, -0.1, z, 0.09, x, h, z, 0.07, 6)
        b.lump(RED, x, h + 0.06, z, 0.3, 0.2, 0.3, i)
        b.box('#ffffff', x + 0.1, h + 0.24, z + 0.05, 0.08, 0.05, 0.08)
      }
    } else
      b.stamp(
        k < 0.42 ? PLANTS.fern : k < 0.55 ? PLANTS.flowers : PLANTS.grass,
        { turn: k * 40, size: 0.6 + 0.6 * hash(i + 0.3) },
      )
    b.home()
  }
}

/** What stands in front of Bigfoot's door, and who has been out last night. */
export function* den(stage: Stage) {
  garden(stage)
  const beside = (s: number, out: number) =>
    stage.onRoad(s, -reach(stage.sample(s), -1) - out)
  const [a, z] = [beside(603.6, 1.7), beside(610.4, 1.25)]
  const long = Math.hypot(z.x - a.x, z.z - a.z)
  stage.stand({ ...a, yaw: Math.atan2(z.z - a.z, z.x - a.x) }, (b, far) =>
    washing(b, far, long, z.y - a.y),
  )
  yield 'washing'
  const seat = beside(590.6, 2.5)
  stage.stand({ ...seat, yaw: seat.yaw - Math.PI / 2 - 0.35 }, chair, 1.1)
  // He calls on the scientists every night, and is home before they wake up.
  tracks(
    stage,
    [
      [538, 6.2],
      [551, 4.6],
      [566, 0.6],
      [580, -3.4],
      [591, -7],
      [597.4, -10.6],
    ],
    2.7,
    0.4,
  )
  tracks(
    stage,
    [
      [598.4, -10],
      [600, -4],
      [601, 5],
      [600, 12.4],
    ],
    2.5,
    0.3,
  )
  yield 'footprints'
}

/** Straw and mud from the barn, as far as they last. */
export function outOfBarn(stage: Stage) {
  tracks(
    stage,
    [
      [1087, -12.6],
      [1097, -6],
      [1108, -3.4],
      [1132, -2.8],
      [1150, -3.4],
    ],
    3.4,
    0.92,
  )
}

/** The side of the station that looks at the road to the leap. */
export function blindSide(b: Bag, far: boolean) {
  // Solar panels, aerials, and a chimney for the toast.
  b.kind = KIND.gloss
  for (const x of [-1.9, 0.1, 2.1])
    b.box('#1f3f78', x, 3.62, 0.9, 1.8, 0.08, 2.2, { x: 0.28 })
  b.kind = KIND.metal
  for (const [x, z, h] of [
    [2.8, -2, 2.6],
    [0.9, -2.2, 1.7],
  ]) {
    b.tube('#c3cbd4', x, 3.2, z, 0.05, x, 3.3 + h, z, 0.03, 4)
    if (!far)
      for (let i = 0; i < 4; i++)
        b.box('#c3cbd4', x, 3 + h - i * 0.28, z, 1.1 - i * 0.16, 0.05, 0.05)
  }
  b.kind = KIND.wood
  for (const x of [-3, 3])
    for (const z of [-2.5, 2.5]) b.box(CREAM, x, 1.55, z, 0.26, 3.1, 0.26)
  for (const [t, d, w] of [
    [-Math.PI / 2, 3, 5],
    [Math.PI, 2.5, 6],
  ])
    sub(b, 0, 0, 0, t, () => {
      b.kind = KIND.wood
      b.box('#58744a', 0, 0.42, d + 0.03, w - 0.2, 0.5, 0.1)
      b.box(CREAM, 0, 0.72, d + 0.05, w - 0.2, 0.1, 0.12)
      b.kind = KIND.plain
      const side = t > 0 ? 1.5 : -1.35
      pane(b, side, 1.8, d, 1.5, 1, t + 8, { frame: far ? '' : CREAM, bars: 2 })
      // Somebody walked up this wall.
      for (let i = 0; i < 3; i++) {
        const left = i % 2 ? 1 : -1
        sole(
          b,
          (r, a) => [
            (t > 0 ? -1.3 : 1.1) - left * 0.42 + r * 0.8,
            0.75 + i * 0.92 + a * 0.8,
            d + 0.055,
          ],
          '#4a3524',
          left,
          far,
        )
      }
    })
  // And over the roof.
  for (let i = 0; i < 3; i++) {
    const left = i % 2 ? 1 : -1
    sole(
      b,
      (r, a) => [-2.7 + i * 1.7 + a * 0.8, 3.42, -1.55 + left * 0.4 + r * 0.8],
      '#33261c',
      left,
      far,
    )
  }
  if (far) return
  b.kind = KIND.plain
  tub(b, '#3f78b0', -3.7, 0.1, -1.9, 0.5, 1.2)
  b.kind = KIND.wood
  b.box('#c49a68', -3.75, 0.45, 1.9, 0.9, 0.8, 0.9, { y: 0.2 })
  b.box('#b98a55', -3.7, 1.15, 1.95, 0.7, 0.6, 0.7, { y: -0.3 })
  b.kind = KIND.plain
}
