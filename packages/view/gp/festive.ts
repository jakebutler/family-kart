// Christmas decorations that any course may use in its `festive`.
import { type Bag, hash } from './mesh'

const BULBS = ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4']
export const SNOW = '#f7fbff'

/** Coloured bulbs on a wire that sags between two ends. */
export function lights(
  b: Bag,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  far = false,
  sag = 0.5,
  gap = 1.1,
  size = 0.2,
) {
  const [x0, y0, z0] = from
  const [x1, y1, z1] = to
  const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0)
  const n = Math.max(2, Math.round(len / (far ? gap * 2.4 : gap)))
  const big = far ? size * 1.7 : size
  let last: [number, number, number] | null = null
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const x = x0 + (x1 - x0) * u
    const y = y0 + (y1 - y0) * u - 4 * sag * u * (1 - u)
    const z = z0 + (z1 - z0) * u
    if (last && !far)
      b.tube('#1c4a36', ...last, 0.035, x, y, z, 0.035, 3, false)
    last = [x, y, z]
    b.glow = 1
    b.box(BULBS[i % 5], x, y - big * 0.6, z, big, big * 1.35, big)
    b.glow = 0
  }
}

/** A ring of fir with berries and a red bow, facing +z. */
export function wreath(
  b: Bag,
  x: number,
  y: number,
  z: number,
  r: number,
  far = false,
) {
  const n = far ? 6 : 12
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const c = Math.cos(a) * r
    const s = Math.sin(a) * r
    const w = ((Math.PI * 2 * r) / n) * 1.25
    b.box(
      i % 2 ? '#1f7a44' : '#2c9455',
      x + c,
      y + s,
      z,
      w,
      r * 0.44,
      r * 0.3,
      {
        z: a + Math.PI / 2,
      },
    )
    if (far || i % 2) continue
    b.glow = 0.5
    b.box('#ff4438', x + c, y + s, z + r * 0.18, r * 0.17, r * 0.17, r * 0.12)
    b.glow = 0
  }
  for (const s of [-1, 1])
    b.box(
      '#e0263a',
      x + s * r * 0.3,
      y - r * 0.95,
      z + r * 0.2,
      r * 0.55,
      r * 0.34,
      r * 0.16,
      { z: s * 0.4 },
    )
  b.box('#b3152a', x, y - r * 0.98, z + r * 0.24, r * 0.2, r * 0.22, r * 0.18)
}

/** A great fir with a star, a spiral of lights, baubles and presents. */
export function greatTree(b: Bag, tall: number, far = false) {
  const wide = tall * 0.29
  const tiers = far ? 4 : 6
  const sides = far ? 7 : 11
  b.tube('#6e4630', 0, -0.6, 0, tall * 0.035, 0, tall * 0.16, 0, tall * 0.03, 6)
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    const y = tall * (0.1 + u * 0.78)
    const r = wide * (1 - u) ** 0.9
    const h = (tall * 0.98 - y) * (i === tiers - 1 ? 1 : 0.62)
    b.cone(i % 2 ? '#1d6b40' : '#237a49', 0, y, 0, r, h, sides, i * 0.6)
    // Snow lies on the tips.
    if (!far) b.cone(SNOW, 0, y + h * 0.62, 0, r * 0.4, h * 0.4, sides, i * 0.6)
  }
  const at = (u: number, a: number, out = 1): [number, number, number] => {
    const r = wide * (1 - u) ** 0.92 * 0.93 * out + 0.12
    return [Math.cos(a) * r, tall * (0.12 + u * 0.8), Math.sin(a) * r]
  }
  const beads = far ? 34 : 120
  b.glow = 1
  for (let i = 0; i < beads; i++) {
    const u = i / beads
    const [x, y, z] = at(u, Math.sqrt(u) * 50)
    const w = tall * (far ? 0.026 : 0.0135)
    b.box(i % 3 ? '#ffe9a8' : BULBS[((i / 3) % 5) | 0], x, y, z, w, w, w)
  }
  b.glow = 0.25
  for (let i = 0; i < (far ? 8 : 34); i++) {
    const [x, y, z] = at(hash(i * 3.1) * 0.86, i * 2.4, 1.03)
    const r = tall * 0.02 * (0.8 + hash(i) * 0.5)
    b.lump(BULBS[i % 5], x, y, z, r, r, r, 0, far ? 0 : 1)
  }
  // The star has five points and shines.
  b.glow = 1
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2
    const r = tall * 0.075
    const y = tall * 1.005
    b.tube(
      '#ffe04a',
      0,
      y,
      0,
      r * 0.42,
      Math.cos(a) * r,
      y + Math.sin(a) * r,
      0,
      0.02,
      4,
    )
  }
  b.glow = 0
  const paper = [
    '#e0263a',
    '#2f6fe0',
    '#ffd23c',
    '#9a5cff',
    '#31b56b',
    '#ff7ac4',
  ]
  for (let i = 0; i < (far ? 4 : 11); i++) {
    const a = i * 2.1 + 0.4
    const r = wide * (0.72 + hash(i * 5) * 0.36)
    const w = tall * (0.05 + hash(i * 7) * 0.035)
    present(b, paper[i % 6], Math.cos(a) * r, 0, Math.sin(a) * r, w, i, far)
  }
}

/** A wrapped box that stands on the ground. */
export function present(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  seed: number,
  far = false,
) {
  const h = w * (0.7 + hash(seed * 3) * 0.6)
  const ribbon = color === '#ffd23c' ? '#e0263a' : '#fff3c8'
  b.box(color, x, y + h / 2, z, w, h, w)
  if (far) return
  b.box(ribbon, x, y + h / 2, z, w * 1.03, h * 1.02, w * 0.2)
  b.box(ribbon, x, y + h / 2, z, w * 0.2, h * 1.02, w * 1.03)
  for (const s of [-1, 1])
    b.box(
      ribbon,
      x + s * w * 0.17,
      y + h + w * 0.08,
      z,
      w * 0.34,
      w * 0.16,
      w * 0.14,
      { z: s * 0.5 },
    )
}

/** A striped cane as tall as a driver. */
export function candyCane(b: Bag, tall: number, seed: number) {
  const r = tall * 0.055
  const n = 7
  const red = seed % 2 ? '#e0263a' : '#1f9d57'
  let k = 0
  const piece = (x0: number, y0: number, x1: number, y1: number) =>
    b.tube(k++ % 2 ? red : '#ffffff', x0, y0, 0, r, x1, y1, 0, r, 6)
  const stem = tall * 0.74
  for (let i = 0; i < n; i++) piece(0, (stem * i) / n, 0, (stem * (i + 1)) / n)
  const bend = tall * 0.16
  for (let i = 0; i < 5; i++) {
    const a = Math.PI - (i / 5) * Math.PI * 1.1
    const c = Math.PI - ((i + 1) / 5) * Math.PI * 1.1
    piece(
      bend + Math.cos(a) * bend,
      stem + Math.sin(a) * bend,
      bend + Math.cos(c) * bend,
      stem + Math.sin(c) * bend,
    )
  }
}

/** Three snowballs, a carrot, a top hat and a scarf. Faces +z. */
export function snowman(b: Bag, far = false) {
  const d = far ? 0 : 2
  b.lump(SNOW, 0, 0.75, 0, 1, 0.92, 1, 0, d)
  b.lump(SNOW, 0, 1.95, 0, 0.74, 0.7, 0.74, 0, d)
  b.lump(SNOW, 0, 2.9, 0, 0.54, 0.52, 0.54, 0, d)
  b.tube('#e0263a', 0, 2.38, 0, 0.56, 0, 2.58, 0, 0.52, 9)
  b.tube('#ff8a2a', 0, 2.88, 0.46, 0.12, 0, 2.82, 1.15, 0.01, 6)
  b.tube('#1c2338', 0, 3.3, 0, 0.66, 0, 3.38, 0, 0.66, 9)
  b.tube('#1c2338', 0, 3.36, 0, 0.42, 0, 4, 0, 0.46, 9)
  if (far) return
  b.box('#e0263a', 0.28, 2.1, 0.62, 0.26, 0.8, 0.12, { z: 0.14, x: 0.16 })
  b.tube('#e0263a', 0, 3.4, 0, 0.44, 0, 3.54, 0, 0.45, 9)
  for (const s of [-1, 1]) {
    b.lump('#1c2338', s * 0.2, 3.04, 0.47, 0.08, 0.1, 0.07, 0, 1)
    b.tube('#6e4630', s * 0.62, 2.1, 0, 0.06, s * 1.5, 2.7, 0.1, 0.04, 4)
  }
  for (let i = 0; i < 3; i++)
    b.lump('#1c2338', 0, 1.62 + i * 0.3, 0.7 - i * 0.02, 0.07, 0.07, 0.06, 0, 1)
}
