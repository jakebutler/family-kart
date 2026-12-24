import { BAIL, DRAIN, SHOP } from '../../../../gp/courses/longbeach'
import { reach } from '../../land'
import { hash, noise2 } from '../../mesh'
import type { Stage } from '../../stage'
import { type Dot, Paint } from './floor'
import { MAT } from './kit'

/**
 * What a street in Long Beach has on its asphalt: a painting as large as a
 * house, crossings, a lane for bicycles, lids, patches of tar and black
 * stripes of those who came before you. And the carpet of a ship.
 */

/** Brushes for the near tiles and for the far ones. */
function* at(stage: Stage, s: number, kind: number = MAT.road) {
  for (const [far, b] of stage.plot.at(s).entries()) {
    const a = new Paint(stage, b, s)
    a.kind = kind
    yield [a, far > 0] as const
  }
}

const TIGER = '#4b3527'
const DARK = '#241913'

/** Her face, for whoever comes out of the pinball table. */
function* jojo(stage: Stage) {
  const LONG = 1.55
  for (const [a, far] of at(stage, DRAIN + 34)) {
    const n = far ? 24 : 72
    const ring = (c: string, r: number, layer: number) => {
      a.layer = layer
      a.disc(c, 0, 0, r, r * LONG, n)
    }
    // A sun with two rows of rays.
    a.layer = 1
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2
      const p = (r: number, d: number): Dot => [
        Math.cos(t + d) * r * LONG,
        Math.sin(t + d) * r,
      ]
      a.poly(i % 2 ? '#ffb72b' : '#ff6f52', [
        p(6.4, -0.14),
        p(8.9, 0),
        p(6.4, 0.14),
      ])
    }
    ring('#f7ecd6', 7, 2)
    ring('#17a8a0', 6.7, 3)
    a.layer = 4
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2
      a.disc(
        i % 2 ? '#ffd23c' : '#ff8fb8',
        Math.cos(t) * 5.95 * LONG,
        Math.sin(t) * 5.95,
        0.42,
        0.42 * LONG,
        far ? 8 : 18,
      )
    }
    ring('#f7ecd6', 5.2, 4)
    ring('#e8475f', 4.95, 5)
    // Ears first, then the head, then what it is striped with.
    const poly = (c: string, layer: number, pts: Dot[]) => {
      a.layer = layer
      a.poly(
        c,
        pts.map(([y, x]): Dot => [y * LONG, x]),
      )
    }
    for (const k of [-1, 1]) {
      poly(TIGER, 6, [
        [1.6, k * 3.4],
        [4.5, k * 3.15],
        [2.9, k * 0.9],
      ])
      poly('#e79a94', 7, [
        [2.2, k * 2.95],
        [3.8, k * 2.85],
        [2.9, k * 1.6],
      ])
    }
    a.layer = 8
    a.disc(TIGER, -0.25 * LONG, 0, 3.75, 3.2 * LONG, n)
    for (const [x, d0, d1, w] of [
      [0, 2.75, 1.5, 0.5],
      [0.85, 2.6, 1.65, 0.42],
      [-0.85, 2.6, 1.65, 0.42],
    ])
      poly(DARK, 9, [
        [d0, x - w / 2],
        [d0, x + w / 2],
        [d1, x * 0.72],
      ])
    for (const k of [-1, 1])
      for (const [y, l] of [
        [0.35, 1],
        [-0.4, 1.15],
        [-1.15, 0.95],
      ])
        poly(DARK, 9, [
          [y + 0.2, k * 3.66],
          [y - 0.2, k * 3.66],
          [y - 0.08, k * (3.66 - l)],
        ])
    // A white muzzle, a pink nose, and eyes that have seen your lap.
    a.layer = 10
    for (const k of [-1, 1])
      a.disc('#fbf4e6', -1.55 * LONG, k * 0.82, 1.15, 1 * LONG, n / 2)
    a.disc('#fbf4e6', -2.4 * LONG, 0, 1, 0.75 * LONG, n / 2)
    poly('#ef8f95', 11, [
      [-0.72, -0.52],
      [-0.72, 0.52],
      [-1.3, 0],
    ])
    a.layer = 11
    const lines: Dot[][] = [-1, 1].map((k) =>
      Array.from({ length: 7 }, (_, i): Dot => {
        const t = (i / 6) * Math.PI
        return [
          (-1.72 - Math.sin(t) * 0.42) * LONG,
          k * (0.45 - Math.cos(t) * 0.45),
        ]
      }),
    )
    for (const line of [...lines, [[-1.25 * LONG, 0] as Dot, lines[0][0]]])
      a.line(DARK, line, 0.15)
    for (const k of [-1, 1]) {
      a.layer = 11
      a.disc(DARK, 0.42 * LONG, k * 1.5, 0.98, 0.8 * LONG, n / 2)
      a.layer = 12
      a.disc('#b8d94c', 0.42 * LONG, k * 1.5, 0.82, 0.66 * LONG, n / 2)
      a.layer = 13
      a.disc('#141012', 0.42 * LONG, k * 1.5, 0.34, 0.6 * LONG, n / 2)
      a.layer = 14
      a.disc('#ffffff', 0.68 * LONG, k * 1.5 + 0.24, 0.17, 0.17 * LONG, 10)
      // Whiskers.
      a.layer = 12
      for (const [y0, y1] of [
        [-1.35, -0.95],
        [-1.6, -1.65],
      ])
        a.line(
          '#fbf4e6',
          [
            [y0 * LONG, k * 1.75],
            [((y0 + y1) / 2 + 0.06) * LONG, k * 3.2],
            [y1 * LONG, k * 4.5],
          ],
          0.1,
        )
    }
  }
  yield 'mural'
}

/** Bars to walk on. The one by the record shop has eighty-eight, or nearly. */
function crossing(stage: Stage, s: number, piano = false) {
  const p = stage.sample(s)
  const [l, r] = [-reach(p, -1) + 0.4, reach(p, 1) - 0.4]
  for (const [a, far] of at(stage, s)) {
    const n = Math.floor((r - l) / 1.12)
    const step = (r - l) / n
    if (piano) {
      a.layer = 1
      a.poly('#f3ecdd', [
        [0, l],
        [4.6, l],
        [4.6, r],
        [0, r],
      ])
      a.layer = 2
      for (let i = 1; i < n; i++) {
        const x = l + i * step
        a.layer = 3
        if (!far)
          a.poly('#8a8578', [
            [0, x - 0.03],
            [4.6, x - 0.03],
            [4.6, x + 0.03],
            [0, x + 0.03],
          ])
        if (i % 7 === 3 || i % 7 === 0) continue
        a.layer = 4
        a.poly('#1c1a20', [
          [1.75, x - 0.29],
          [4.6, x - 0.29],
          [4.6, x + 0.29],
          [1.75, x + 0.29],
        ])
      }
      continue
    }
    a.layer = 1
    for (let i = 0; i < n; i++) {
      const x = l + (i + 0.5) * step
      a.poly('#e9e4d6', [
        [0, x - 0.3],
        [3.2, x - 0.3],
        [3.2, x + 0.3],
        [0, x + 0.3],
      ])
    }
    a.poly('#e9e4d6', [
      [-1.6, l],
      [-1.2, l],
      [-1.2, r],
      [-1.6, r],
    ])
  }
}

/** A green lane along the curb, with a bicycle now and then. */
function cycles(stage: Stage, s0: number, s1: number, side: number) {
  const lane = (s: number) => {
    const p = stage.sample(s)
    return side * ((side < 0 ? p.leftW : p.rightW) - 1.15)
  }
  for (let s = s0; s < s1 - 1; s += 8)
    for (const [a] of at(stage, s)) {
      a.layer = 0
      const e = Math.min(8, s1 - s)
      const [x, y] = [lane(s), lane(s + e)]
      const strip = (c: string, off: number, wide: number) =>
        a.poly(c, [
          [0, x + off - wide / 2],
          [e, y + off - wide / 2],
          [e, y + off + wide / 2],
          [0, x + off + wide / 2],
        ])
      strip('#3f9d62', 0, 1.7)
      strip('#e9e4d6', -side * 0.92, 0.13)
    }
  for (let s = s0 + 9; s < s1 - 6; s += 24)
    for (const [a, far] of at(stage, s)) {
      const x = lane(s)
      const c = '#f1ede0'
      a.layer = 1
      const n = far ? 10 : 22
      const dot = (d: number, l: number): Dot => [d, x + l]
      a.ring(c, 0.5, x - 0.42, 0.24, 0.33, 1.5, n)
      a.ring(c, 0.5, x + 0.42, 0.24, 0.33, 1.5, n)
      if (far) continue
      a.line(
        c,
        [
          dot(0.5, -0.42),
          dot(1.2, -0.2),
          dot(1.2, 0.25),
          dot(0.5, 0),
          dot(0.5, -0.42),
        ],
        0.08,
      )
      a.line(c, [dot(0.5, 0.42), dot(1.45, 0.24), dot(1.5, 0.05)], 0.08)
      a.line(c, [dot(0.5, 0), dot(1.35, -0.24)], 0.08)
      for (const d of [2.3, 2.9])
        a.line(c, [dot(d, -0.45), dot(d + 0.5, 0), dot(d, 0.45)], 0.12)
    }
}

/** Lids, tar in the cracks, and rubber where people brake too late. */
function wear(stage: Stage, s0: number, s1: number, seed: number) {
  for (let s = s0, i = seed; s < s1; s += 9 + hash(i * 3.3) * 8, i++) {
    const p = stage.sample(s)
    const lat = (hash(i * 7.1) * 2 - 1) * (p.rightW - 3)
    const [near] = stage.plot.at(s)
    const a = new Paint(stage, near, s)
    a.kind = MAT.metal
    a.layer = 0
    a.disc('#4a4f58', 0, lat, 0.46, 0.46, 24)
    a.layer = 1
    a.ring('#6b727d', 0, lat, 0.34, 0.4, 1, 24)
    for (let k = -2; k <= 2; k++)
      a.line(
        '#6b727d',
        [
          [k * 0.13, lat - 0.26 + Math.abs(k) * 0.05],
          [k * 0.13, lat + 0.26 - Math.abs(k) * 0.05],
        ],
        0.045,
        false,
      )
    // Tar runs along the cracks.
    const b = new Paint(stage, near, s)
    b.kind = MAT.gloss
    b.layer = 0
    let x = (hash(i * 5.7) * 2 - 1) * (p.rightW - 2)
    const way: Dot[] = []
    for (let k = 0; k < 14; k++) {
      way.push([2 + k * 0.62, x])
      x += (noise2(i * 9 + k * 0.7, seed) - 0.5) * 0.9
    }
    b.line('#2c3038', way, 0.09, false)
  }
}

/** It has rained: here and there water still stands and shows the sky. */
function pools(stage: Stage, s0: number, s1: number, seed: number) {
  for (let s = s0, i = seed; s < s1; s += 5 + hash(i * 1.7) * 7, i++) {
    const p = stage.sample(s)
    const lat = (hash(i * 4.3) * 2 - 1) * (p.rightW - 2.4)
    const size = 0.9 + hash(i * 2.9) ** 2 * 2.1
    // Not on what somebody has painted.
    const art = [23, 34, SHOP - 22, SHOP + 42]
    if (art.some((x) => Math.abs(s - x) < size * 1.9 + 3.4)) continue
    for (const [a, far] of at(stage, s, MAT.wet)) {
      const n = far ? 12 : 40
      const edge = (grow: number) =>
        Array.from({ length: n }, (_, k): Dot => {
          const u = (k / n) * Math.PI * 2
          const [c, q] = [Math.cos(u), Math.sin(u)]
          const r =
            size * (0.55 + 0.9 * noise2(c * 1.3 + i * 5, q * 1.3)) + grow
          return [c * r * 1.7, lat + q * r]
        })
      a.layer = 0
      if (!far) {
        // Damp round its edge, and mirrored within.
        a.kind = MAT.road
        a.poly('#565e6e', edge(0.22))
        a.kind = MAT.wet
      }
      a.layer = 1
      a.poly('#4b5567', edge(0))
    }
  }
}

/** Two black stripes that end where somebody met the fence. */
function rubber(
  stage: Stage,
  s: number,
  lat: number,
  to: number,
  long: number,
) {
  const [near] = stage.plot.at(s)
  const a = new Paint(stage, near, s)
  a.kind = MAT.road
  a.layer = 0
  for (const k of [-0.62, 0.62]) {
    const way: Dot[] = Array.from({ length: 15 }, (_, i) => {
      const u = i / 14
      return [u * long, lat + (to - lat) * u * u + k * (1 - u * 0.2)]
    })
    a.line('#363b45', way, 0.26, false)
  }
}

export function* murals(stage: Stage) {
  yield* jojo(stage)
  crossing(stage, SHOP - 22)
  crossing(stage, SHOP + 42, true)
  crossing(stage, 34)
  yield 'crossings'
  pools(stage, 2, 84, 5)
  pools(stage, DRAIN + 62, DRAIN + 164, 60)
  yield 'pools'
  cycles(stage, SHOP + 48, SHOP + 82, 1)
  cycles(stage, 10, 32, 1)
  cycles(stage, 40, 80, 1)
  cycles(stage, 40, 80, -1)
  yield 'bicycles'
  wear(stage, 8, 82, 3)
  wear(stage, DRAIN + 8, DRAIN + 162, 40)
  for (const [s, lat, to, long] of [
    [DRAIN + 52, 2, 9.5, 17],
    [DRAIN + 63, -3, 6, 21],
    [SHOP - 40, 1, -4.5, 16],
    [62, -4, -1, 18],
  ])
    rubber(stage, s, lat, to, long)
  yield 'wear'
  // A carpet, because this is a ship where one dresses for dinner.
  for (const [a, far] of at(stage, BAIL + 5, MAT.fabric)) {
    const run = (
      c: string,
      layer: number,
      half: number,
      d0: number,
      d1: number,
    ) => {
      a.layer = layer
      a.poly(c, [
        [d0, -half],
        [d1, -half],
        [d1, half],
        [d0, half],
      ])
    }
    run('#c99a3d', 1, 3.9, 0, 27)
    run('#a8202f', 2, 3.6, 0.3, 26.7)
    a.layer = 3
    for (const k of [-1, 1])
      a.line(
        '#e8c36a',
        [
          [0.9, k * 3.1],
          [26.1, k * 3.1],
        ],
        0.12,
        false,
      )
    a.text('#ffe2a0', 'WELCOME', 6, 0, 3.2, 1.05, 0.3)
    a.text('#ffe2a0', 'ABOARD', 11.4, 0, 3.2, 1.05, 0.3)
    a.disc('#e8c36a', 20, 0, 1.9, 2.5, far ? 12 : 36)
    a.layer = 4
    a.disc('#a8202f', 20, 0, 1.6, 2.15, far ? 12 : 36)
    a.layer = 5
    a.star('#ffe2a0', 20, 0, 1.5, 8, 0.4, 1.3)
  }
  yield 'carpet'
}
