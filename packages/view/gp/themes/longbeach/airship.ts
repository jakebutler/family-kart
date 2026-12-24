import type * as T from 'three'
import { type Bag, ink, KIND, noise2 } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe, pipe } from '../../shapes'
import { bar, BUTTER, CORAL, CREAM, type P3, TURQ } from './kit'
import { letterTube } from './pike'

/**
 * An airship in the shape of Jojo. It was not hard to find somebody whose shape
 * suits an airship.
 */

const LONG = 15
const FAT = 7.4
const FUR = '#4d3828'
const STRIPE = '#251a14'
const BELLY = '#fbf4e6'

/** Half her height at `u`, from her nose at 0 to her rump at 1. */
const girth = (u: number) => {
  const front = Math.sqrt(Math.max(0, 1 - ((0.24 - u) / 0.24) ** 2)) * 0.74
  const body = Math.sqrt(Math.max(0, 1 - ((u - 0.6) / 0.42) ** 2))
  return Math.max(u < 0.24 ? front : 0.74 - (u - 0.24) * 0.9, body) * FAT
}

function hull(b: Bag, far: boolean) {
  const [rows, sides] = far ? [24, 24] : [60, 54]
  b.kind = KIND.gloss
  const all: number[][] = []
  for (let j = 0; j <= rows; j++) {
    const u = (j / rows) ** 1.1
    const r = girth(u)
    all.push(
      Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * Math.PI * 2
        // 0 is below. White belly, white chest, and stripes round the rest.
        const low = Math.abs(a > Math.PI ? a - Math.PI * 2 : a)
        const wave = noise2(a * 2.2 + 9, u * 7) * 0.9
        const band = Math.sin(u * 34 + wave * 3.4 + Math.cos(a) * 1.2)
        const c =
          low < 1.02 - wave * 0.16 + (u < 0.24 ? 0.2 : 0)
            ? BELLY
            : band > 0.42 && u > 0.2
              ? STRIPE
              : FUR
        // The seams between her gores are drawn in a little.
        const seam = 1 - 0.018 * Math.abs(Math.cos(a * 9)) ** 12
        return b.vert(
          Math.sin(a) * r * seam,
          -Math.cos(a) * r * seam * 0.94,
          (u - 0.5) * 2 * LONG,
          ink(c),
        )
      }),
    )
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides
      b.quad(all[j][i], all[j][k], all[j + 1][i], all[j + 1][k])
    }
  b.kind = KIND.plain
}

function face(b: Bag, far: boolean) {
  const n = far ? 10 : 28
  const z = -LONG
  b.kind = KIND.gloss
  for (const s of [-1, 1]) {
    // Ears, with rose inside.
    lathe(
      b,
      FUR,
      s * 3.3,
      3.5,
      z + 4.6,
      [
        [1.9, 0],
        [1.55, 1.3],
        [0.8, 2.9],
        [0, 3.7],
      ],
      n,
    )
    lathe(
      b,
      '#e79a94',
      s * 3.2,
      3.8,
      z + 3.9,
      [
        [1.2, 0],
        [0.95, 1.1],
        [0.45, 2.2],
        [0, 2.7],
      ],
      n,
    )
    ball(b, BELLY, s * 1.25, -1.3, z + 0.7, 1.55, 1.25, n, far ? 6 : 16)
    // Eyes that are nearly shut: it is warm up here.
    pipe(
      b,
      '#120d0b',
      Array.from({ length: 11 }, (_, i): P3 => {
        const a = (i / 10) * Math.PI
        return [
          s * 2.75 - Math.cos(a) * 1.15,
          1.5 - Math.sin(a) * 0.7,
          z + 1.05 + Math.abs(s * 2.75 - Math.cos(a) * 1.15) * 0.3 - 0.25,
        ]
      }),
      0.2,
      far ? 5 : 10,
    )
    b.kind = KIND.plain
    for (const k of far ? [] : [-1, 0, 1])
      bar(
        b,
        '#ffffff',
        [s * 2, -1.1 + k * 0.3, z + 0.3],
        [s * 6.4, -0.8 + k * 1.1, z - 0.2],
        0.05,
        5,
      )
    b.kind = KIND.gloss
  }
  ball(b, '#ef8f95', 0, -0.15, z - 0.35, 0.72, 0.5, n, far ? 6 : 14)
  // Paws, which have nothing to do.
  for (const s of [-1, 1])
    for (const [at, y] of [
      [-0.1, -6.2],
      [0.62, -5.2],
    ]) {
      ball(b, BELLY, s * 3.6, y, at * LONG, 1.7, 1.5, n, far ? 6 : 16)
      for (const k of far ? [] : [-1, 0, 1])
        bar(
          b,
          '#d9cdb8',
          [s * 3.6 + k * 0.6, y - 0.3, at * LONG - 1.72],
          [s * 3.6 + k * 0.62, y - 1.1, at * LONG - 1.3],
          0.07,
          6,
        )
    }
  // A cabin hangs on her collar.
  const collar: P3[] = Array.from({ length: 41 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2
    const r = girth(0.235) + 0.12
    return [Math.sin(a) * r, Math.cos(a) * r * 0.94, -0.53 * LONG]
  })
  pipe(b, CORAL, collar, 0.42, far ? 5 : 12)
  b.box(CREAM, 0, -7.9, -0.36 * LONG, 2.8, 1.9, 7.4)
  b.box(CORAL, 0, -8.95, -0.36 * LONG, 2.9, 0.3, 7.6)
  b.box(TURQ, 0, -6.95, -0.36 * LONG, 3, 0.24, 7.6)
  b.glow = 0.9
  for (let i = 0; i < 5; i++)
    b.box('#ffe2a0', 0, -7.7, -0.36 * LONG - 2.7 + i * 1.35, 2.86, 0.85, 0.9)
  b.glow = 0
  b.kind = KIND.plain
}

export function airship(far: boolean): T.Group {
  const root = joint(null, 0, 0, 0, (b) => {
    hull(b, far)
    face(b, far)
    // What a truck of this width has to say, on both sides.
    b.glow = 1
    for (const s of [-1, 1]) {
      const from = b.pos.length
      letterTube(b, 'WIDE LOAD', '#ffb12b', 3.1, 0.24, far ? 4 : 8)
      b.rework(from, (v) => {
        const along = v.x + 2.4
        const u = along / LONG / 2 + 0.5
        const r = girth(u) * 0.985 + 0.24
        const y = v.y - 1.1
        const out = Math.sqrt(Math.max(0.1, r * r - (y / 0.94) ** 2)) + v.z
        // It reads from left to right on either side.
        v.set(s * out, y, s > 0 ? -(along - 2.4) + 2.4 : along)
      })
    }
    b.glow = 0
  })
  const tail = joint(root, 0, 2.2, LONG * 0.93, (b) => {
    b.kind = KIND.gloss
    const way: P3[] = Array.from({ length: 13 }, (_, i) => {
      const u = i / 12
      return [Math.sin(u * 3) * 0.8, u * u * 9, u * 7 - u * u * 3.4]
    })
    pipe(b, FUR, way, (u) => 1.15 - u * 0.35, far ? 7 : 20)
    for (const k of [3, 6, 9]) {
      const [x, y, z] = way[k]
      ball(b, STRIPE, x, y, z, 1.18 - k * 0.03, 0.5, far ? 7 : 20, 8)
    }
    ball(b, BELLY, ...way[12], 0.86, 0.86, far ? 7 : 20, far ? 5 : 12)
    b.kind = KIND.plain
  })
  tail.name = 'tail'
  for (const s of [-1, 1]) {
    joint(root, s * 5.2, -5.4, LONG * 0.2, (b) => {
      b.kind = KIND.gloss
      const from = b.pos.length
      lathe(
        b,
        (j) => (j < 2 ? CORAL : CREAM),
        0,
        0,
        0,
        [
          [0, -1.5],
          [0.55, -1.1],
          [0.8, 0],
          [0.6, 1.1],
          [0, 1.5],
        ],
        far ? 8 : 24,
      )
      b.rework(from, (v) => v.set(v.x, -v.z, v.y))
      bar(b, CREAM, [0, 0, 0], [-s * 2.4, 1.6, 0], 0.2, 8)
      b.kind = KIND.plain
    })
    joint(root, s * 5.2, -5.4, LONG * 0.2 + 1.6, (b) => {
      b.kind = KIND.gloss
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2
        b.box(
          BUTTER,
          Math.cos(a) * 0.95,
          Math.sin(a) * 0.95,
          0,
          1.8,
          0.34,
          0.08,
          { z: a, x: 0.5 },
        )
      }
      b.kind = KIND.plain
    }).name = s < 0 ? 'p0' : 'p1'
  }
  return root as T.Group
}
