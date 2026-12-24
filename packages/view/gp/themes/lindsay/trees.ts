// The orange trees of the grove: old ones that spread over an alley, ones that
// lean across it, round ones, saplings on a stake, and the very first tree.
import type { Model } from '../../clones'
import { type Blob, crown, stars, trunk } from '../../foliage'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball } from '../../shapes'

const TAU = Math.PI * 2
/** Leaves in the shade and in the sun, bark, and fruit. */
const HUES = ['#1b5429', '#62ad3f', '#8a6a4a', '#ff8a1e']
const OLIVE = ['#24592b', '#83b843', '#7d6047', '#ff961f']
const DEEP = ['#174c2b', '#4c9a3f', '#937250', '#ff7f1a']
export const GREENS = [HUES, OLIVE, DEEP] as const

type Limb = readonly (readonly [number, number, number])[]
type Shape = {
  key: string
  /** Metres tall. */
  size: number
  stem: Limb
  thick: number
  limbs: readonly Limb[]
  blobs: readonly Blob[]
  /** The crown from afar. */
  whole: readonly Blob[]
  fruits: number
  long?: number
  dense?: number
  bloom?: boolean
  reach?: readonly number[]
}

/** Growers paint the foot of a trunk white, against the sun. */
function paint(b: Bag, level: number, { stem, thick }: Shape) {
  const [p, q] = [stem[0], stem[1]]
  const n = [12, 8, 5, 4][level]
  b.kind = KIND.plaster
  b.tube(
    '#fffaf0',
    ...([p[0], -0.15, p[2]] as const),
    thick * 1.34,
    ...([q[0], q[1], q[2]] as const),
    thick * 1.02,
    n,
    level < 2,
  )
  b.kind = KIND.plain
}

const grown = (o: Shape): Model => ({
  key: `lindsay ${o.key}`,
  hues: HUES,
  size: o.size,
  reach: o.reach ?? [20, 54, 135, Infinity],
  draw(b, level) {
    trunk(b, level, o.stem, o.thick, o.thick * 0.7)
    paint(b, level, o)
    if (level < 3)
      for (const [i, limb] of o.limbs.entries())
        if (level < 2 || i % 2 === 0)
          trunk(b, level, limb, o.thick * 0.5, o.thick * 0.16)
    crown(
      b,
      level,
      level > 2 ? o.whole : o.blobs,
      {
        long: o.long ?? 0.29,
        wide: 0.52,
        fan: 6,
        dense: o.dense ?? 5.4,
        droop: 0.32,
        sway: 0.05,
      },
      o.size,
    )
    oranges(b, level, o.blobs, o.fruits, 0.16)
    if (o.bloom) stars(b, level, o.blobs, 70, 0.17)
  },
})

/** Fruit wherever it likes, most of it low, in twos and threes. */
function oranges(
  b: Bag,
  level: number,
  blobs: readonly Blob[],
  many: number,
  r: number,
) {
  const some = Math.ceil(many * [1, 0.9, 0.5, 0.25][level])
  const fat = r * [1, 1.1, 1.4, 2][level]
  const sides = [10, 7, 6, 4][level]
  b.sway = 0.05
  b.slot = 4
  b.kind = level ? KIND.plain : KIND.peel
  b.glow = 0.12
  for (let q = 0, k = 0; q < many * 6 && k < some; q++) {
    const i = Math.floor(hash(q * 1.31 + 5) * blobs.length)
    const [x, y, z, rx, ry, rz] = blobs[i]
    const h = 0.8 - 1.6 * hash(q * 2.17 + 1) ** 0.8
    const a = hash(q * 3.71 + 9) * TAU
    const w = Math.sqrt(1 - h * h)
    const p = [
      x + Math.cos(a) * w * rx,
      y + h * ry,
      z + Math.sin(a) * w * rz,
    ] as const
    const deep = blobs.some(
      (c, m) =>
        m !== i &&
        Math.hypot(
          (p[0] - c[0]) / c[3],
          (p[1] - c[1]) / c[4],
          (p[2] - c[2]) / c[5],
        ) < 0.95,
    )
    if (deep) continue
    k++
    const size = fat * (0.85 + 0.3 * hash(q))
    ball(b, '#ffffff', ...p, size, size * 0.96, sides, [7, 5, 4, 2][level])
    if (level < 2 && hash(q * 5.3) < 0.45)
      ball(
        b,
        '#ffffff',
        p[0] + size * 1.4 * Math.cos(q),
        p[1] - size * 0.8,
        p[2] + size * 1.4 * Math.sin(q),
        size * 0.92,
        undefined,
        7,
        5,
      )
  }
  b.glow = 0
  b.slot = 0
  b.sway = 0
  b.kind = KIND.plain
}

const ring = (
  n: number,
  far: number,
  each: (a: number, k: number) => Blob,
): Blob[] => Array.from({ length: n }, (_, k) => each((k / n) * TAU + far, k))

/** Limbs that fork off at `from` and end inside each blob. */
const reachTo = (from: number, blobs: readonly Blob[], bow = 0.5): Limb[] =>
  blobs.map(([x, y, z]) => [
    [x * 0.04, from, z * 0.04],
    [x * 0.42, from + (y - from) * bow, z * 0.42],
    [x * 0.92, y - 0.15, z * 0.92],
  ])

const SPREAD: Blob[] = [
  [0, 6.9, 0, 2.5, 1.7, 2.5],
  ...ring(7, 0.4, (a, k): Blob => [
    Math.cos(a) * 2.45,
    5 + (k % 2) * 0.7 + hash(k) * 0.3,
    Math.sin(a) * 2.45,
    1.7 + (k % 3) * 0.12,
    1.45 + (k % 2) * 0.12,
    1.7 + (k % 3) * 0.12,
  ]),
]
/** Sixty years old, and as wide as an alley. */
const old = (bloom: boolean) =>
  grown({
    key: bloom ? 'old tree in bloom' : 'old tree',
    size: 8.6,
    stem: [
      [0, -0.4, 0],
      [0.06, 1.35, 0.03],
      [0, 2.3, 0],
    ],
    thick: 0.4,
    limbs: reachTo(2, SPREAD.slice(1)),
    blobs: SPREAD,
    whole: [
      [0, 5.4, 0, 4, 1.9, 4],
      [0, 7.1, 0, 2.7, 1.5, 2.7],
    ],
    fruits: 60,
    bloom,
  })

const ARCH: Blob[] = [
  [-0.9, 5, 0, 1.7, 1.45, 1.8],
  [0.7, 6.2, 0.2, 2, 1.45, 2.1],
  [2.6, 6.9, -0.3, 1.7, 0.95, 1.9],
  [4.2, 7.1, 0.5, 1.4, 0.75, 1.7],
  [0.5, 5.5, -2, 1.45, 1, 1.35],
  [0.9, 5.5, 2, 1.45, 1, 1.4],
  [2.9, 6.6, 2.1, 1.3, 0.8, 1.2],
  [2.8, 6.7, -2.2, 1.25, 0.8, 1.2],
]
/** It leans toward +x, high over the alley, to meet the one across. */
const leaning = grown({
  key: 'leaning tree',
  size: 7.8,
  stem: [
    [-0.1, -0.4, 0],
    [0.02, 1.5, 0],
    [0.3, 2.7, 0],
  ],
  thick: 0.4,
  limbs: [
    ...reachTo(2.3, ARCH.slice(0, 3)),
    [
      [0.3, 2.6, 0],
      [1.7, 5.5, 0.1],
      [4, 7, 0.4],
    ],
    ...reachTo(2.4, ARCH.slice(4, 6)),
  ],
  blobs: ARCH,
  whole: [
    [0, 5.6, 0, 2.5, 1.5, 3],
    [2.8, 6.8, 0, 2.6, 1, 2.9],
  ],
  fruits: 60,
})

const BALL: Blob[] = [
  [0, 5.5, 0, 1.85, 1.7, 1.85],
  ...ring(5, 0, (a, k): Blob => [
    Math.cos(a) * 1.3,
    4.4 + hash(k * 3) * 0.4,
    Math.sin(a) * 1.3,
    1.38,
    1.3,
    1.38,
  ]),
]
const round = grown({
  key: 'round tree',
  size: 6.6,
  stem: [
    [0, -0.4, 0],
    [0.03, 1.4, 0],
    [0, 3, 0.05],
  ],
  thick: 0.3,
  limbs: reachTo(2.5, BALL.slice(1)),
  blobs: BALL,
  whole: [[0, 4.9, 0, 2.6, 2.2, 2.6]],
  fruits: 48,
})

/** Three years old, on a stake with a ribbon. */
const young: Model = {
  key: 'lindsay sapling',
  hues: HUES,
  size: 2.7,
  reach: [5, 15, 45, Infinity],
  draw(b, level) {
    const blobs: Blob[] = [
      [0, 1.95, 0, 0.5, 0.52, 0.55],
      [0.14, 1.62, 0.3, 0.34, 0.32, 0.36],
      [-0.12, 1.66, -0.3, 0.36, 0.34, 0.36],
    ]
    trunk(
      b,
      level,
      [
        [0, -0.2, 0],
        [0.03, 0.8, 0],
        [0, 1.8, 0],
      ],
      0.055,
      0.035,
    )
    b.kind = KIND.plaster
    b.tube('#fffaf0', 0, 0, 0, 0.1, 0.02, 0.72, 0, 0.09, level ? 5 : 9)
    b.kind = KIND.wood
    b.box('#c99a62', 0.24, 1.05, 0.02, 0.07, 2.3, 0.07, { z: 0.03 })
    b.kind = KIND.fabric
    if (level < 2)
      for (const y of [0.95, 1.5])
        b.box('#f4702a', 0.13, y, 0.01, 0.28, 0.07, 0.1)
    b.kind = KIND.plain
    crown(
      b,
      level,
      level > 2 ? [blobs[0]] : blobs,
      { long: 0.19, wide: 0.52, fan: 6, dense: 13, droop: 0.3, sway: 0.05 },
      5,
    )
    oranges(b, level, blobs, 8, 0.1)
  },
}

const CLOUDS: Blob[] = [
  [0, 11.6, 0, 3.7, 2.1, 3.7],
  ...ring(9, 0.2, (a, k): Blob => [
    Math.cos(a) * (5 + (k % 2) * 0.9),
    8.6 + (k % 3) * 0.75,
    Math.sin(a) * (5 + (k % 2) * 0.9),
    2.7,
    1.65,
    2.7,
  ]),
]
/** The mother of them all. Every tree in the valley is a cutting of hers. */
export const FIRST: Model = {
  ...grown({
    key: 'first tree',
    size: 13.5,
    stem: [
      [0, -0.6, 0],
      [0.15, 1.9, 0.1],
      [0, 4.6, 0],
    ],
    thick: 1,
    limbs: reachTo(3.8, CLOUDS.slice(1), 0.42),
    blobs: CLOUDS,
    whole: [
      [0, 9.2, 0, 7.2, 2.7, 7.2],
      [0, 11.8, 0, 4, 1.8, 4],
    ],
    fruits: 120,
    long: 0.42,
    dense: 2.5,
    reach: [34, 90, 200, Infinity],
  }),
}

/** Leaves, a few oranges and twigs that fell in a patch 3 m wide. */
export const LITTER: Model = {
  key: 'lindsay litter',
  hues: ['#ffffff'],
  size: 1.5,
  reach: [11, 26, Infinity],
  draw(b, level) {
    const TONES = ['#6d8f35', '#b98a35', '#8a5a2c', '#d19a3a', '#4f7d33']
    b.kind = KIND.foliage
    const n = [46, 16, 5][level]
    for (let i = 0; i < n; i++) {
      const a = i * 2.399963
      const r = 1.5 * Math.sqrt((i + 0.5) / n) * (0.8 + 0.4 * hash(i))
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
      const t = hash(i * 3.3) * TAU
      const l = (0.09 + hash(i * 5) * 0.05) * [1, 1.6, 2.6][level]
      const [c, s] = [Math.cos(t) * l, Math.sin(t) * l]
      const up = 0.02 + hash(i * 7) * 0.035
      const tone = ink(TONES[i % TONES.length])
      const p = b.vert(x - c, up, z - s, tone)
      const q = b.vert(x + s * 0.5, up + 0.02, z - c * 0.5, tone)
      const u = b.vert(x + c, up + l * 0.35, z + s, tone)
      const v = b.vert(x - s * 0.5, up + 0.02, z + c * 0.5, tone)
      b.both(p, q, u)
      b.both(p, u, v)
    }
    b.kind = KIND.peel
    if (level < 2)
      for (let i = 0; i < 3; i++)
        ball(
          b,
          ['#ff8a1e', '#ff9b34', '#f07a14'][i],
          Math.cos(i * 2.1 + 1) * (0.5 + i * 0.3),
          0.13,
          Math.sin(i * 2.1 + 1) * (0.5 + i * 0.3),
          0.14,
          undefined,
          level ? 6 : 10,
          level ? 4 : 7,
        )
    b.kind = KIND.plain
  },
}

export const GROWN = {
  old: old(false),
  bloom: old(true),
  leaning,
  round,
  young,
}
