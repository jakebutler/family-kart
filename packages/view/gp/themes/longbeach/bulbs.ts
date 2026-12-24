import type { Bag } from '../../mesh'
import { ball, lathe, pipe } from '../../shapes'
import type { Model } from '../../stamps'
import { MAT, type P3 } from './kit'

/** Christmas lights: hundreds of them, and each as round as it looks. */

export const BULBS = ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4']

const bulb: Model = {
  key: 'christmas bulb',
  size: 1,
  hues: ['#ffd23c'],
  reach: [16, 50, 220],
  draw(b, level) {
    b.crisp = true
    const [sides, rows] = [
      [12, 7],
      [7, 4],
      [4, 2],
    ][level]
    b.slot = 1
    b.glow = 1
    // A drop that hangs from its socket.
    const drop = Array.from({ length: rows + 1 }, (_, j): [number, number] => {
      const v = Math.PI * (1 - j / rows)
      return [
        Math.sin(v) * (0.5 - 0.1 * Math.cos(v)),
        Math.cos(v) * 0.68 - 0.62,
      ]
    })
    lathe(b, '#ffffff', 0, 0, 0, drop, sides)
    b.slot = 0
    b.glow = 0
    if (level < 2) {
      b.kind = MAT.rubber
      b.tube('#1c3a2c', 0, -0.08, 0, 0.24, 0, 0.16, 0, 0.2, sides, true)
      b.kind = MAT.plain
    }
    b.crisp = false
  },
}

const lamp: Model = {
  key: 'round lamp',
  size: 1,
  hues: ['#ffcf6a'],
  reach: [20, 60, 320],
  draw(b, level) {
    b.crisp = true
    b.slot = 1
    b.glow = 1
    const [sides, rows] = [
      [16, 10],
      [9, 6],
      [5, 3],
    ][level]
    ball(b, '#ffffff', 0, 0, 0, 0.5, 0.5, sides, rows)
    b.slot = 0
    b.glow = 0
    b.crisp = false
  },
}

/** A round lamp of `size` metres. Along the coaster there are hundreds. */
export const globe = (b: Bag, p: P3, size: number, color: string) =>
  b.stamp(lamp, { x: p[0], y: p[1], z: p[2], size, hues: [color] })

export const light = (b: Bag, p: P3, size: number, color: string) =>
  b.stamp(bulb, { x: p[0], y: p[1], z: p[2], size, hues: [color] })

/** A string of bulbs that sags between two places. */
export function lights(
  b: Bag,
  from: P3,
  to: P3,
  far = false,
  sag = 0.5,
  gap = 1.1,
  size = 0.2,
) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const n = Math.max(2, Math.round(long / gap))
  let last: P3 | null = null
  b.crisp = true
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const p: P3 = [
      from[0] + (to[0] - from[0]) * u,
      from[1] + (to[1] - from[1]) * u - 4 * sag * u * (1 - u),
      from[2] + (to[2] - from[2]) * u,
    ]
    if (last && !far) b.tube('#1c4a36', ...last, 0.03, ...p, 0.03, 4, false)
    last = p
    light(b, p, size * 1.25, BULBS[i % 5])
  }
  b.crisp = false
}

/** Fir on a ring, with berries, bulbs and a bow of ribbon. Faces +z. */
const wreathed: Model = {
  key: 'long beach wreath',
  size: 1.5,
  hues: ['#e0263a'],
  reach: [14, 45, 150],
  draw(b, level) {
    const n = [340, 90, 0][level]
    b.kind = MAT.leaf
    const turns = [28, 16, 9][level]
    pipe(
      b,
      '#1f6a3c',
      Array.from({ length: turns + 1 }, (_, i): P3 => {
        const a = (i / turns) * Math.PI * 2
        return [Math.cos(a), Math.sin(a), 0]
      }),
      0.16,
      [10, 6, 4][level],
    )
    // Tufts of needles all round it, longer outside than inside.
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996
      const v = i * 1.7
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const out = Math.cos(v) * 0.17
      const up = Math.sin(v) * 0.17
      const [x, y, z] = [c * (1 + out), s * (1 + out), up]
      const k = level ? 1.5 : 1
      b.tube(
        ['#2c9455', '#1f7a44', '#3aa862'][i % 3],
        x,
        y,
        z,
        0.055 * k,
        x + c * out * 0.95 - s * 0.16,
        y + s * out * 0.95 + c * 0.16,
        z + up * 0.9,
        0.004,
        level ? 3 : 5,
        false,
      )
    }
    if (level < 2)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.2
        const [x, y] = [Math.cos(a), Math.sin(a)]
        b.kind = MAT.gloss
        b.glow = 0.5
        ball(b, BULBS[i % 5], x, y, 0.24, 0.09, 0.09, 14, 9)
        b.glow = 0
      }
    b.kind = MAT.fabric
    b.slot = 1
    for (const side of [-1, 1]) {
      b.lump('#ffffff', side * 0.27, -1, 0.26, 0.27, 0.17, 0.1, 3, 2)
      b.tube(
        '#ffffff',
        side * 0.04,
        -1.05,
        0.26,
        0.05,
        side * 0.24,
        -1.55,
        0.22,
        0.11,
        8,
        true,
      )
    }
    b.lump('#ffffff', 0, -1, 0.32, 0.1, 0.11, 0.1, 5, 2)
    b.slot = 0
    b.kind = MAT.plain
  },
}

export const wreath = (b: Bag, x: number, y: number, z: number, r: number) =>
  b.stamp(wreathed, { x, y, z, size: r })
