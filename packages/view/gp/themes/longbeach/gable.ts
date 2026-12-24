import { type Bag, ink } from '../../mesh'
import { ball, pipe, plate } from '../../shapes'
import { panel, sash } from './front'
import { CREAM, MAT, type P3 } from './kit'
import { letterTube } from './pike'
import { widthOf } from './strokes'

/** What somebody has painted on the bare side of a house. */
export type Fresco = {
  text: readonly [string, string]
  /** From the horizon up to the roof. */
  sky: readonly string[]
  sea: readonly string[]
}

export const FRESCOES = {
  surf: {
    text: ['HELLO FROM', 'RETRO ROW'],
    sky: ['#ffe08a', '#ffb95e', '#ff8a5c', '#f2628a', '#a94fa8', '#553a93'],
    sea: ['#1c7f97', '#2fb3b4', '#8fe3d4'],
  },
  hats: {
    text: ['JOJO', 'SAT HERE'],
    sky: ['#fff0c2', '#ffd9a0', '#ffb3b0', '#f58fb8', '#9d7fd6', '#4d6fd0'],
    sea: ['#c4477e', '#e8709a', '#ffc2d4'],
  },
} satisfies Record<string, Fresco>

/**
 * A sunset as wide as the wall: x runs from 0 to `w`, seen from its front,
 * and y up to `h`. A cat rides the wave before the sun.
 */
export function fresco(b: Bag, far: boolean, f: Fresco, w: number, h: number) {
  let z = 0.03
  const poly = (color: string, pts: readonly (readonly [number, number])[]) => {
    const c = ink(color)
    const v = pts.map(([x, y]) => b.vert(x, y, z, c))
    for (let i = 1; i + 1 < v.length; i++) b.tri(v[0], v[i], v[i + 1])
    z += 0.004
  }
  const round = (
    x: number,
    y: number,
    rx: number,
    ry = rx,
    a0 = 0,
    a1 = Math.PI * 2,
  ) =>
    Array.from({ length: far ? 13 : 41 }, (_, i): [number, number] => {
      const a = a0 + ((a1 - a0) * i) / (far ? 12 : 40)
      return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]
    })
  const [mid, low] = [w / 2, 2.7]
  b.kind = MAT.stucco
  const step = (h - low) / f.sky.length
  f.sky.forEach((c, i) =>
    panel(b, c, 0, low + i * step, w, low + (i + 1) * step, z),
  )
  z += 0.004
  // The sun, with bars across it as on every shirt of those years.
  const r = Math.min(3.3, w * 0.34)
  poly('#fff3b8', round(mid, low, r + 0.24, r + 0.24, 0, Math.PI))
  poly('#ff5f6d', round(mid, low, r, r, 0, Math.PI))
  poly('#ffb03c', round(mid, low + r * 0.42, r * 0.905, r * 0.58, 0, Math.PI))
  for (let i = 0; i < 4; i++) {
    const y = low + 0.35 + i * 0.52
    const x = Math.sqrt(Math.max(0, r * r - (y - low) ** 2))
    const t = 0.2 - i * 0.04
    poly('#fff3b8', [
      [mid - x, y],
      [mid + x, y],
      [mid + x, y + t],
      [mid - x, y + t],
    ])
  }
  // Rays of light and three rows of waves.
  f.sea.forEach((c, k) => {
    const top = low + 0.25 - k * 0.85
    const n = far ? 12 : 44
    const line = Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const x = (i / n) * w
      const u = (x / 1.9 + k * 0.37) % 1
      return [x, top + 0.5 * (1 - u) ** 2 * (u < 0.08 ? u / 0.08 : 1)]
    })
    const [dark, light] = [ink(c), ink(CREAM)]
    for (let i = 0; i < n; i++) {
      const [p, q] = [line[i], line[i + 1]]
      b.quad(
        b.vert(p[0], 0, z, dark),
        b.vert(q[0], 0, z, dark),
        b.vert(p[0], p[1], z, dark),
        b.vert(q[0], q[1], z, dark),
      )
      if (!far)
        b.quad(
          b.vert(p[0], p[1] - 0.12, z + 0.003, light),
          b.vert(q[0], q[1] - 0.12, z + 0.003, light),
          b.vert(p[0], p[1], z + 0.003, light),
          b.vert(q[0], q[1], z + 0.003, light),
        )
    }
    z += 0.008
  })
  // Somebody large on a board.
  const [x, y] = [mid + 0.5, low + 0.35]
  poly('#fff3e0', round(x, y - 0.12, 2.1, 0.26))
  poly('#ff4f8f', round(x, y - 0.1, 1.5, 0.09))
  const FUR = '#3d2a20'
  poly(FUR, round(x + 1.35, y + 0.75, 0.28, 0.72))
  poly(FUR, round(x, y + 0.95, 1.12, 1.02))
  poly('#fff6ea', round(x - 0.12, y + 0.75, 0.68, 0.72))
  for (const s of [-1, 1]) {
    poly(FUR, [
      [x + s * 0.72, y + 2.2],
      [x + s * 0.66, y + 3.12],
      [x + s * 0.1, y + 2.62],
    ])
    poly('#fff6ea', round(x + s * 0.5, y + 0.12, 0.34, 0.2))
  }
  poly(FUR, round(x, y + 2.1, 0.86, 0.7))
  poly('#fff6ea', round(x, y + 1.82, 0.42, 0.3))
  for (const s of [-1, 1]) {
    poly('#ff2f7d', round(x + s * 0.36, y + 2.18, 0.31, 0.25))
    poly('#2a1020', round(x + s * 0.36, y + 2.18, 0.21, 0.16))
  }
  poly('#ff8fa3', round(x, y + 1.96, 0.1, 0.07))
  if (!far)
    for (const k of [-0.4, 0, 0.4])
      poly('#1f1411', [
        [x + k - 0.05, y + 2.76 - Math.abs(k) * 0.3],
        [x + k + 0.05, y + 2.76 - Math.abs(k) * 0.3],
        [x + k * 0.8, y + 2.46],
      ])
  // Palms at both edges.
  for (const s of [-1, 1]) {
    const foot = mid + s * (w / 2 - 0.9)
    const [tx, ty] = [foot - s * 0.5, low + 3.5]
    poly('#3a1f4d', [
      [foot - 0.2, low - 0.6],
      [foot + 0.2, low - 0.6],
      [tx + 0.1, ty],
      [tx - 0.1, ty],
    ])
    for (let i = 0; i < 7; i++) {
      const a = -0.5 + (i / 6) * (Math.PI + 1)
      const [c, q] = [Math.cos(a), Math.sin(a)]
      poly('#3a1f4d', [
        [tx, ty - 0.1],
        [tx + c * 0.62 + 0.05, ty + q * 0.62 + 0.24],
        [tx + c * 1.18, ty + q * 0.9 - 0.24],
        [tx + c * 0.6, ty + q * 0.5 + 0.02],
      ])
    }
  }
  // Words over it, and a frame that catches the light.
  b.kind = MAT.gloss
  const lines = [
    [f.text[0], h - 1.35, 0.62],
    [f.text[1], h - 2.75, 1.05],
  ] as const
  for (const [text, at, high] of lines) {
    const size = Math.min(high, (w - 1.4) / widthOf(text))
    const from = b.pos.length
    letterTube(b, text, '#5c1546', size, size * 0.17, far ? 3 : 7, 0)
    b.rework(from, (v) =>
      v.set(v.x + mid + 0.07, v.y + at - 0.07, v.z * 0.3 + z),
    )
    const top = b.pos.length
    letterTube(b, text, '#fffbe8', size, size * 0.12, far ? 4 : 9, 0)
    b.rework(top, (v) => v.set(v.x + mid, v.y + at, v.z * 0.6 + z + 0.05))
  }
  b.kind = MAT.stucco
  for (const [x0, y0, x1, y1] of [
    [0, 0, w, 0.7],
    [0, h - 0.34, w, h],
  ])
    plate(
      b,
      CREAM,
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      0,
      0.14,
    )
  // Two windows that somebody has kept, and a lamp over each.
  for (const s of [-1, 1]) {
    const at = mid + s * (w / 2 - 1.55)
    const from = b.pos.length
    sash(b, far, 0, 0, 1.3, 1.7, CREAM, s + w)
    b.rework(from, (v) => v.set(v.x + at, v.y + h - 4.5, v.z + 0.26))
    if (far) continue
    b.kind = MAT.chrome
    const arm: P3[] = [
      [at, h - 3.1, 0.05],
      [at, h - 2.95, 0.5],
      [at, h - 3.1, 0.75],
    ]
    pipe(b, '#dfe7ef', arm, 0.04, 6)
    b.kind = MAT.plain
    b.glow = 1
    ball(b, '#ffe2a0', at, h - 3.2, 0.75, 0.13, 0.13, 10, 8)
    b.glow = 0
  }
  b.kind = MAT.plain
}
