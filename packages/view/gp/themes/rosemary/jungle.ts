// Plants and stones for those who are as small as a beetle. A unit is about the
// height of the plant: stamps make them ten to twenty metres tall.
import type { Model } from '../../stamps'
import { type Bag, hash, ink, KIND, noise2 } from '../../mesh'
import { ball, lathe, pipe } from '../../shapes'

const { sin, cos, PI, abs, sqrt, max, min } = Math
const WHITE = ink('#ffffff').clone()

type V = [number, number, number]

/** A bent leaf: `at` gives the middle line, `wide` half its width. */
function strap(
  b: Bag,
  long: number,
  across: number,
  at: (u: number) => V,
  side: V,
  up: V,
  wide: (u: number) => number,
  hue: (u: number, q: number) => number,
  shade: (u: number, q: number) => number,
  fold = 0.35,
  sway = 0,
) {
  let old: number[] | null = null
  for (let k = 0; k <= long; k++) {
    const u = k / long
    const [x, y, z] = at(u)
    const w = wide(u)
    b.sway = sway * u * u
    const now: number[] = []
    for (let i = 0; i <= across; i++) {
      const q = (i / across) * 2 - 1
      const lift = abs(q) * fold * w
      b.slot = hue(u, q)
      now.push(
        b.put(
          x + side[0] * q * w + up[0] * lift,
          y + side[1] * q * w + up[1] * lift,
          z + side[2] * q * w + up[2] * lift,
          up[0] - side[0] * q * fold * 1.4,
          up[1] - side[1] * q * fold * 1.4 + 0.2,
          up[2] - side[2] * q * fold * 1.4,
          0,
          WHITE,
          shade(u, q),
        ),
      )
    }
    if (old)
      for (let i = 0; i < across; i++) {
        b.sheet(old[i], old[i + 1], now[i + 1])
        b.sheet(old[i], now[i + 1], now[i])
      }
    old = now
  }
  b.sway = 0
  b.slot = 0
}

/** A drop of water that has a whole garden in it. */
export function dew(b: Bag, x: number, y: number, z: number, r: number) {
  const { slot } = b
  b.slot = 0
  b.kind = KIND.chrome
  ball(b, '#d8f3ff', x, y, z, r, r * 0.92, 18, 12)
  b.kind = KIND.plain
  b.glow = 1
  ball(
    b,
    '#ffffff',
    x - r * 0.4,
    y + r * 0.62,
    z + r * 0.5,
    r * 0.16,
    undefined,
    7,
    5,
  )
  b.glow = 0
  b.slot = slot
}

/** Sides are chosen here for each level: the pen need not add any. */
const plain = (m: Model): Model => ({
  ...m,
  draw(b, level) {
    b.crisp = true
    m.draw(b, level)
    b.crisp = false
  },
})

const clump = (key: string, n: number, bend: number, seed: number): Model =>
  plain({
    key: `rosemary ${key}`,
    size: 1,
    hues: ['#2f6d24', '#a9d84e', '#e8f29a', '#7c5a34'],
    reach: [2.4, 5.4, 13, Infinity],
    draw(b, level) {
      const long = [15, 8, 4, 2][level]
      const across = [6, 4, 2, 1][level]
      const count = level > 2 ? Math.ceil(n * 0.6) : n
      for (let i = 0; i < count; i++) {
        const h = (k: number) => hash(seed + i * 7.3 + k * 3.1)
        const turn = i * 2.4 + h(1)
        const [c, s] = [cos(turn), sin(turn)]
        const tall = i === 0 ? 1 : 0.55 + 0.42 * h(2)
        const reach = bend * (0.5 + h(3)) * tall
        const wide = (0.021 + 0.017 * h(4)) * (level > 2 ? 1.3 : 1)
        const foot = 0.012 + 0.055 * h(5)
        const twist = (h(6) - 0.5) * 1.1
        b.phase = h(7)
        b.kind = KIND.foliage
        const at = (u: number): V => {
          const o = foot + reach * u * u * (0.55 + 0.45 * u)
          return [c * o, tall * (u - 0.2 * bend * 2.2 * u ** 3), s * o]
        }
        strap(
          b,
          long,
          across,
          at,
          [
            -s * cos(twist) + c * sin(twist) * 0.3,
            0,
            c * cos(twist) + s * sin(twist) * 0.3,
          ],
          [-c * 0.75, 0.5, -s * 0.75],
          (u) =>
            wide * min(1, 0.5 + u * 2.4) * sqrt(max(0, 1 - u ** 2.6)) + 0.0008,
          // Dark at its foot, golden green toward the tip, a pale rib.
          (u, q) =>
            across > 3 && abs(q) < 0.1
              ? 2.55
              : 1.05 + 0.88 * min(1, u * 1.15 + h(8) * 0.22),
          (u, q) =>
            (0.42 + 0.62 * min(1, u * 1.8)) *
            (across > 4 && abs(abs(q) - 0.5) < 0.2 ? 0.86 : 1),
          0.42,
          0.05,
        )
        if (level === 0 && h(9) > 0.4) {
          const [x, y, z] = at(0.5 + 0.3 * h(10))
          dew(b, x - c * 0.012, y + 0.012, z - s * 0.012, 0.011 + 0.012 * h(11))
        }
      }
      b.phase = 0
      b.kind = KIND.plain
    },
  })

/** Grass, thirty years after somebody promised to mow it. */
export const BLADES: readonly Model[] = [
  clump('tall grass', 5, 0.3, 3),
  clump('wild grass', 7, 0.46, 41),
  clump('straight grass', 4, 0.16, 87),
]

/** Three hearts on a stalk; one in many has four. */
export const CLOVER: Model = plain({
  key: 'rosemary clover',
  size: 1,
  hues: ['#2c7a34', '#5cb848', '#cdf0a0', '#9ccf5e'],
  reach: [3, 7, 18, Infinity],
  draw(b, level) {
    const n = [14, 8, 5, 3][level]
    b.kind = KIND.plain
    const stalk = (x: number, z: number, top: number) => {
      b.slot = 4
      pipe(
        b,
        WHITE,
        [
          [0, 0, 0],
          [x * 0.3, top * 0.55, z * 0.3],
          [x, top, z],
        ],
        (u) => 0.014 - 0.005 * u,
        [9, 6, 4, 3][level],
      )
      b.slot = 0
    }
    const heads: [number, number, number, number, number][] = [
      [0.1, 0.94, 0.04, 0.3, 3],
      [-0.26, 0.66, 0.16, 0.24, 3],
      [0.14, 0.52, -0.28, 0.21, 4],
    ]
    heads.slice(0, level > 2 ? 2 : 3).forEach(([x, y, z, r, leaves], j) => {
      stalk(x, z, y)
      b.kind = KIND.foliage
      b.phase = j * 0.37
      for (let l = 0; l < leaves; l++) {
        const t = (l / leaves) * PI * 2 + j
        let old: number[] | null = null
        const rings = [6, 4, 2, 1][level]
        for (let k = 0; k <= rings; k++) {
          const u = k / rings
          const now: number[] = []
          for (let i = 0; i <= n; i++) {
            const q = (i / n) * 2 - 1
            // The outline of a heart, its point at the stalk.
            const a = q * (leaves > 3 ? 0.78 : 1)
            const out =
              r *
              (0.8 +
                0.24 * sin(min(1, abs(q) * 2) * PI * 0.5) -
                0.62 * max(0, abs(q) * 2 - 1) ** 1.7)
            const d = 0.02 * r + out * u
            const fold = 0.16 * abs(q) * u - 0.3 * u * u
            const g = t + a
            const band = abs(u - 0.56 + 0.14 * abs(q)) < 0.1
            b.slot = band ? 2.9 : 1.15 + 0.75 * u
            b.sway = 0.03
            now.push(
              b.put(
                x + cos(g) * d,
                y + r * (0.08 + fold),
                z + sin(g) * d,
                cos(g) * 0.42 * u,
                1,
                sin(g) * 0.42 * u,
                0,
                WHITE,
                0.78 + 0.3 * u - (abs(q) < 0.08 ? 0.14 : 0),
              ),
            )
          }
          if (old)
            for (let i = 0; i < n; i++) {
              b.sheet(old[i], old[i + 1], now[i + 1])
              b.sheet(old[i], now[i + 1], now[i])
            }
          old = now
        }
      }
      b.sway = 0
      b.phase = 0
      b.slot = 0
      if (level === 0)
        dew(b, x + r * 0.32, y + r * 0.03, z + r * 0.2, r * 0.085)
      b.kind = KIND.plain
    })
  },
})

/** A stem that leans a little, for whatever wants a head. */
function stem(b: Bag, level: number, top: V, r: number) {
  b.kind = KIND.plain
  b.slot = 1
  b.sway = 0.02
  pipe(
    b,
    WHITE,
    [[0, 0, 0], [top[0] * 0.2, top[1] * 0.5, top[2] * 0.2], top],
    (u) => r * (1.2 - 0.4 * u),
    [10, 7, 4, 3][level],
  )
  b.slot = 0
}

export const DAISY: Model = plain({
  key: 'rosemary daisy',
  size: 1,
  hues: ['#5a9a3c', '#ffffff', '#ff9ac0', '#ffc92e'],
  reach: [3, 7, 18, Infinity],
  draw(b, level) {
    const top: V = [0.1, 0.9, 0.1]
    stem(b, level, top, 0.016)
    const [x, y, z] = top
    const petals = [24, 18, 12, 8][level]
    // The head looks up and a little toward its own +z.
    const N: V = [0.12, 0.86, 0.49]
    const X: V = [1, 0, -0.24]
    const Z: V = [
      N[1] * X[2] - N[2] * X[1],
      N[2] * X[0] - N[0] * X[2],
      N[0] * X[1] - N[1] * X[0],
    ]
    const on = (px: number, py: number, pz: number): V => [
      x + X[0] * px + N[0] * py + Z[0] * pz,
      y + X[1] * px + N[1] * py + Z[1] * pz,
      z + X[2] * px + N[2] * py + Z[2] * pz,
    ]
    b.kind = KIND.foliage
    b.phase = 0.3
    for (let row = 0; row < (level > 1 ? 1 : 2); row++)
      for (let i = 0; i < petals; i++) {
        const a = ((i + row * 0.5) / petals) * PI * 2
        const [c, s] = [cos(a), sin(a)]
        const r1 = (row ? 0.17 : 0.205) * (0.92 + 0.14 * hash(i + row * 31))
        const side = on(-s, 0, c).map((v, k) => v - top[k]) as V
        const up = on(-c * 0.35, 1, -s * 0.35).map((v, k) => v - top[k]) as V
        strap(
          b,
          [6, 4, 2, 1][level],
          [4, 2, 1, 1][level],
          (u) => {
            const r = 0.035 + (r1 - 0.035) * u
            return on(
              c * r,
              0.012 * row + 0.045 * sin(u * 2.3) - 0.04 * u,
              s * r,
            )
          },
          side,
          up,
          (u) =>
            0.021 *
              sqrt(max(0, 1 - (u * 1.02 - 0.45) ** 2 * 3)) *
              (18 / petals) ** 0.5 +
            0.002,
          (u) => (row ? 2 : 2 + 0.8 * max(0, u - 0.72) * 2.6),
          (u, q) => 0.8 + 0.24 * u - (abs(q) < 0.1 ? 0.07 : 0),
          0.3,
          0.02,
        )
      }
    b.phase = 0
    b.kind = KIND.candy
    b.slot = 4
    const c0 = on(0, 0.012, 0)
    ball(
      b,
      WHITE,
      c0[0],
      c0[1],
      c0[2],
      0.058,
      0.044,
      [22, 12, 8, 5][level],
      [12, 7, 4, 3][level],
    )
    b.slot = 0
    b.kind = KIND.plain
  },
})

/** A clock of seeds, waiting for somebody fast. */
export const CLOCK: Model = plain({
  key: 'rosemary dandelion clock',
  size: 1,
  hues: ['#7fae4c', '#ffffff', '#c9b48a', '#8a6a44'],
  reach: [3, 6.5, 16, Infinity],
  draw(b, level) {
    const top: V = [0.05, 0.86, 0]
    stem(b, level, top, 0.012)
    const [x, y, z] = top
    b.slot = 4
    ball(b, WHITE, x, y, z, 0.026, undefined, 12, 8)
    const n = [150, 80, 34, 14][level]
    const R = 0.13
    b.kind = KIND.foliage
    for (let i = 0; i < n; i++) {
      const v = 1 - (2 * (i + 0.5)) / n
      const a = i * 2.39996
      const w = sqrt(1 - v * v)
      const d: V = [cos(a) * w, v, sin(a) * w]
      b.phase = hash(i)
      b.sway = 0.02
      if (level < 2) {
        b.slot = 3
        b.tube(
          WHITE,
          x + d[0] * 0.024,
          y + d[1] * 0.024,
          z + d[2] * 0.024,
          0.0012,
          x + d[0] * R,
          y + d[1] * R,
          z + d[2] * R,
          0.0009,
          3,
          false,
        )
      }
      // A parachute with eight ribs.
      b.slot = 2
      const u: V = abs(d[1]) > 0.9 ? [1, 0, 0] : [d[2] / w, 0, -d[0] / w]
      const t: V = [
        d[1] * u[2] - d[2] * u[1],
        d[2] * u[0] - d[0] * u[2],
        d[0] * u[1] - d[1] * u[0],
      ]
      const ribs = [9, 6, 5, 5][level]
      const r = [0.03, 0.034, 0.05, 0.075][level]
      const p = (o: number, up: number, ang: number) =>
        b.put(
          x + d[0] * (R + up) + (u[0] * cos(ang) + t[0] * sin(ang)) * o,
          y + d[1] * (R + up) + (u[1] * cos(ang) + t[1] * sin(ang)) * o,
          z + d[2] * (R + up) + (u[2] * cos(ang) + t[2] * sin(ang)) * o,
          d[0],
          d[1] + 0.3,
          d[2],
          0,
          WHITE,
          1.05,
        )
      for (let k = 0; k < ribs; k++) {
        const ang = (k / ribs) * PI * 2
        const thin = level > 1 ? 0.5 : 0.09
        b.sheet(p(0, 0, 0), p(r, 0.018, ang - thin), p(r, 0.018, ang + thin))
      }
    }
    b.slot = b.sway = b.phase = 0
    b.kind = KIND.plain
  },
})

/** The hat of slot 1, with warts. A unit is its height. */
export const TOADSTOOL: Model = plain({
  key: 'rosemary toadstool',
  size: 1,
  hues: ['#e5382f', '#fff3dc', '#ffffff', '#e9d3ae'],
  reach: [4, 9, 20, Infinity],
  draw(b, level) {
    const n = [36, 20, 10, 6][level]
    b.kind = KIND.plain
    b.slot = 2
    lathe(
      b,
      WHITE,
      0,
      0,
      0,
      [
        [0.15, 0],
        [0.165, 0.06],
        [0.12, 0.18],
        [0.092, 0.42],
        [0.088, 0.62],
      ],
      n,
    )
    if (level < 3) {
      // A frill round its neck.
      b.slot = 3
      lathe(
        b,
        WHITE,
        0,
        0.42,
        0,
        [
          [0.088, 0.0],
          [0.18, -0.055],
          [0.188, -0.042],
          [0.15, 0.04],
          [0.088, 0.08],
        ],
        n,
      )
    }
    // Gills.
    b.slot = 4
    if (level < 2)
      for (let k = 0; k < [44, 22][level]; k++) {
        const a = (k / [44, 22][level]) * PI * 2
        const [c, s] = [cos(a), sin(a)]
        const v = [
          [0.09, 0.6],
          [0.4, 0.62],
          [0.09, 0.68],
          [0.4, 0.655],
        ].map(([r, y]) => b.vert(c * r, y, s * r, WHITE, 0.72 + 0.3 * (k % 2)))
        b.sheet(v[0], v[1], v[3])
        b.sheet(v[0], v[3], v[2])
      }
    lathe(
      b,
      WHITE,
      0,
      0,
      0,
      [
        [0.09, 0.66],
        [0.41, 0.645],
      ],
      n,
    )
    b.kind = KIND.gloss
    b.slot = 1
    const cap: [number, number][] = [
      [0.405, 0.63],
      [0.432, 0.622],
      [0.438, 0.655],
      [0.415, 0.735],
      [0.35, 0.83],
      [0.25, 0.915],
      [0.13, 0.97],
      [0, 0.99],
    ]
    lathe(b, WHITE, 0, 0, 0, cap, n)
    b.kind = KIND.plain
    b.slot = 3
    for (let i = 0; i < [22, 14, 8, 0][level]; i++) {
      const u = 0.12 + 0.8 * sqrt((i + 0.5) / 22)
      const a = i * 2.4
      const r = 0.43 * u
      const y = 0.655 + 0.33 * sqrt(max(0, 1 - u * u))
      const d = 0.02 + 0.022 * hash(i * 3.7)
      ball(
        b,
        WHITE,
        cos(a) * r,
        y + 0.004,
        sin(a) * r,
        d,
        d * 0.55,
        [10, 7, 5, 4][level],
        5,
      )
    }
    b.slot = 0
  },
})

/** Stones that a creek has been busy with for a thousand years. */
export const STONE: Model = plain({
  key: 'rosemary river stone',
  size: 1,
  hues: ['#a89f92', '#7fae5a', '#ffffff', '#ffffff'],
  reach: [5, 14, 40, Infinity],
  draw(b, level) {
    const [n, m] = [
      [30, 18],
      [16, 10],
      [9, 6],
      [6, 4],
    ][level]
    const shell = (moss: boolean) => {
      b.kind = moss ? KIND.lawn : KIND.concrete
      b.slot = moss ? 2 : 1
      const fat = moss ? 1.025 : 1
      const at = (i: number, j: number) => {
        const a = (i / n) * PI * 2
        const e = (j / m - 0.5) * PI
        const k =
          fat * (1 + 0.32 * (noise2(cos(a) * 1.4 + 3, sin(a) * 1.4 + e) - 0.5))
        const p: V = [
          cos(a) * cos(e) * k,
          sin(e) * 0.62 * k,
          sin(a) * cos(e) * 0.82 * k,
        ]
        const band = 0.9 + 0.16 * noise2(p[1] * 9 + 4, p[0] * 0.6)
        const v = b.put(
          p[0],
          p[1],
          p[2],
          p[0],
          p[1] * 2.2,
          p[2] * 1.3,
          0,
          WHITE,
          moss ? 0.9 + 0.2 * hash(i * 3 + j) : p[1] < -0.06 ? 0.55 : band,
        )
        return { v, on: p[1] > 0.4 + 0.24 * (noise2(p[0] * 3, p[2] * 3) - 0.5) }
      }
      let old: ReturnType<typeof at>[] | null = null
      for (let j = moss ? Math.floor(m * 0.6) : 1; j <= m; j++) {
        const now = Array.from({ length: n + 1 }, (_, i) => at(i, j))
        if (old)
          for (let i = 0; i < n; i++) {
            const four = [old[i + 1], old[i], now[i + 1], now[i]]
            if (moss && !four.some((o) => o.on)) continue
            b.quad(four[0].v, four[1].v, four[2].v, four[3].v)
          }
        old = now
      }
    }
    shell(false)
    shell(true)
    b.slot = 0
    b.kind = KIND.plain
  },
})

/** Pebbles in the bed: a handful for each stamp, a unit across. */
const pebbles = (key: string, wet: number): Model =>
  plain({
    key,
    size: 1,
    hues: ['#d9a878', '#9fb0b0', '#f1dcb4', '#a8705a'],
    reach: [9, 24, 60, 110],
    draw(b, level) {
      b.kind = KIND.concrete
      b.wet = wet
      const n = [16, 12, 8, 5][level]
      for (let i = 0; i < n; i++) {
        const r = 0.94 * sqrt((i + 0.4) / n)
        const a = i * 2.4
        const d = (0.13 + 0.12 * hash(i * 5.1)) * (level > 2 ? 1.5 : 1)
        b.slot = 1 + (i % 4)
        ball(
          b,
          WHITE,
          cos(a) * r,
          d * 0.12,
          sin(a) * r,
          d,
          d * 0.42,
          [12, 8, 6, 4][level],
          [6, 4, 3, 3][level],
        )
      }
      b.slot = 0
      b.wet = 0
      b.kind = KIND.plain
    },
  })
export const PEBBLES = pebbles('rosemary pebbles', 0)
/** The same with nets of light on them, as at the bottom of a brook. */
export const BED = pebbles('rosemary bed', 1)

/** A leaf of an oak that let go. A unit long, along +z, curled. */
export function oakLeaf(b: Bag, level: number, curl = 0.2) {
  const [m, n] = [
    [26, 6],
    [14, 4],
    [8, 2],
    [4, 2],
  ][level]
  b.kind = KIND.foliage
  let old: number[] | null = null
  for (let k = 0; k <= m; k++) {
    const u = k / m
    const lobes = 0.72 + 0.28 * abs(sin(u * PI * 4.4 + 0.5))
    const w = 0.33 * sin(min(1, u * 1.06) * PI) ** 0.62 * lobes + 0.004
    const now: number[] = []
    for (let i = 0; i <= n * 2; i++) {
      const q = i / n - 1
      const rib =
        abs(q) < 0.05 || abs(((u * 8 - abs(q) * 1.4 + 9) % 1) - 0.5) < 0.09
      b.slot = 1.1 + 0.8 * abs(q) * (0.6 + 0.4 * sin(u * 9))
      now.push(
        b.put(
          q * w,
          curl * (abs(q) ** 2 * 0.6 + (u - 0.5) ** 2 * 1.4) +
            0.012 * sin(u * 22) * abs(q),
          u - 0.5,
          -q * curl * 2,
          1,
          (0.5 - u) * curl * 2,
          0,
          WHITE,
          rib ? 1.22 : 0.9,
        ),
      )
    }
    if (old)
      for (let i = 0; i < n * 2; i++) {
        b.sheet(old[i], old[i + 1], now[i + 1])
        b.sheet(old[i], now[i + 1], now[i])
      }
    old = now
  }
  b.kind = KIND.wood
  b.slot = 4
  pipe(
    b,
    WHITE,
    [
      [0, curl * 0.35, -0.5],
      [0.02, curl * 0.5, -0.62],
      [0.06, curl * 0.8, -0.74],
    ],
    0.011,
    [8, 5, 3, 3][level],
  )
  b.slot = 0
  b.kind = KIND.plain
}

export const FALLEN: Model = plain({
  key: 'rosemary fallen leaf',
  size: 1,
  hues: ['#c4652a', '#f0a63c', '#ffffff', '#8a5a34'],
  reach: [5, 12, 30, Infinity],
  draw: (b, level) => oakLeaf(b, level),
})

/** Ferns that are still thinking about it. */
export const FIDDLE: Model = plain({
  key: 'rosemary fern',
  size: 1,
  hues: ['#4d8a34', '#a6d65a', '#d8f08c', '#7a5a38'],
  reach: [3, 7, 18, Infinity],
  draw(b, level) {
    for (let f = 0; f < (level > 2 ? 2 : 4); f++) {
      const h = 0.62 + 0.38 * hash(f * 3.3 + 1)
      const a = f * 1.9
      const [c, s] = [cos(a), sin(a)]
      const r = 0.13 * h
      const n = [40, 22, 12, 7][level]
      const path = Array.from({ length: n }, (_, k): V => {
        const u = k / (n - 1)
        if (u < 0.45) {
          const v = u / 0.45
          return [
            c * (0.05 + 0.03 * v),
            v * (h - r * 1.0),
            s * (0.05 + 0.03 * v),
          ]
        }
        // Rolls up into itself.
        const v = (u - 0.45) / 0.55
        const w = v * PI * 3.6
        const q = r * (1 - v * 0.8)
        const o = 0.08 + r - cos(w) * q
        return [c * o, h - r + sin(w) * q, s * o]
      })
      b.kind = KIND.plain
      b.phase = hash(f)
      b.sway = 0.02
      b.slot = 1.5
      pipe(b, WHITE, path, (u) => 0.02 * (1 - 0.55 * u), [9, 6, 4, 3][level])
      if (level > 1) continue
      // Small leaves, folded along the outside of the curl.
      b.kind = KIND.foliage
      for (let k = 6; k < n - 2; k += level ? 2 : 1) {
        const [x, y, z] = path[k]
        for (const q of [-1, 1]) {
          b.slot = 2.2
          const l = 0.05 * (1 - (k / n) * 0.55)
          const v = [
            b.put(x, y - 0.014, z, 0, 1, 0, 0, WHITE, 0.8),
            b.put(x, y + 0.014, z, 0, 1, 0, 0, WHITE, 0.8),
            b.put(
              x - s * q * l,
              y + 0.018,
              z + c * q * l,
              0,
              1,
              0,
              0,
              WHITE,
              1.1,
            ),
          ]
          b.sheet(v[0], v[1], v[2])
        }
      }
    }
    b.slot = b.sway = b.phase = 0
    b.kind = KIND.plain
  },
})

/** Bulrushes: brown velvet on a stick, with leaves like swords. */
export const RUSH: Model = plain({
  key: 'rosemary bulrush',
  size: 1,
  hues: ['#3f7a2e', '#b4d868', '#7a4526', '#d8c48a'],
  reach: [2.6, 6, 15, Infinity],
  draw(b, level) {
    b.kind = KIND.foliage
    for (let i = 0; i < [9, 7, 5, 3][level]; i++) {
      const a = i * 2.4
      const h = 0.62 + 0.3 * hash(i * 2.7)
      const [c, s] = [cos(a), sin(a)]
      b.phase = hash(i)
      strap(
        b,
        [10, 6, 3, 2][level],
        [4, 2, 1, 1][level],
        (u) => {
          const o = 0.02 + 0.03 * (i % 3) + 0.24 * hash(i * 4.4) * u * u
          return [c * o, h * u - 0.05 * u ** 4, s * o]
        },
        [-s, 0, c],
        [c * 0.7, 0.5, s * 0.7],
        (u) => 0.017 * sqrt(max(0, 1 - u ** 3)) + 0.001,
        (u) => 1.1 + 0.85 * u,
        (u, q) => 0.5 + 0.55 * min(1, u * 1.5) - (abs(q) < 0.1 ? 0.08 : 0),
        0.3,
        0.05,
      )
    }
    const n = [14, 9, 6, 4][level]
    for (let i = 0; i < 3; i++) {
      const [x, z] = [cos(i * 2.2) * 0.05, sin(i * 2.2) * 0.05]
      const h = 0.82 + 0.18 * hash(i * 1.3)
      b.kind = KIND.plain
      b.phase = 0.3 * i
      b.sway = 0.03
      b.slot = 1.6
      b.tube(
        WHITE,
        x,
        0,
        z,
        0.006,
        x * 1.7,
        h,
        z * 1.7,
        0.003,
        n > 9 ? 7 : 4,
        false,
      )
      b.kind = KIND.carpet
      b.slot = 3
      lathe(
        b,
        WHITE,
        x * 1.55,
        h * 0.74,
        z * 1.55,
        [
          [0.002, 0],
          [0.017, 0.008],
          [0.0185, 0.08],
          [0.016, 0.145],
          [0.002, 0.155],
        ],
        n,
      )
    }
    b.slot = b.sway = b.phase = 0
    b.kind = KIND.plain
  },
})

/** A ball of dew on a blade of its own, as tall as a kart. */
export function puddle(b: Bag, r: number) {
  b.kind = KIND.wet
  lathe(
    b,
    '#7fc4d8',
    0,
    0.02,
    0,
    [
      [r, 0],
      [r * 0.94, 0.05],
      [0, 0.07],
    ],
    30,
  )
  b.kind = KIND.plain
}
