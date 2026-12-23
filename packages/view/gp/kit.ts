import { type Bag, hash, ink, KIND } from './mesh'

const SKIN = ['#f3d2b0', '#e2b48a', '#c48a62', '#8d5a3c', '#f6e0c8']
const SHIRT = [
  '#e5533d',
  '#2f7fd0',
  '#ffc531',
  '#36a657',
  '#ef7fb2',
  '#fff3dc',
  '#ff8a3d',
  '#7a55c4',
]
/** Lamplight behind a window. */
export const LAMP = '#ffe9a8'

export function windows(
  b: Bag,
  x0: number,
  x1: number,
  y: number,
  z: number,
  n: number,
  w = 1.2,
  h = 1.4,
) {
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1)
    b.box('#fff3dc', x, y, z, w + 0.36, h + 0.36, 0.12)
    b.glow = 0.55
    b.box(LAMP, x, y, z + 0.05, w, h, 0.1)
    b.glow = 0
  }
}

export function gable(
  b: Bag,
  color: string,
  y: number,
  w: number,
  d: number,
  rise: number,
) {
  const a = Math.atan2(rise, w / 2)
  const len = Math.hypot(rise, w / 2) + 0.5
  for (const s of [-1, 1])
    b.box(color, (s * w) / 4, y + rise / 2, 0, len, 0.32, d, { z: -s * a })
}

export function balloon(b: Bag, far: boolean, n: number) {
  const tones = [
    ['#e5382f', '#ffc531'],
    ['#2f7fd0', '#fff3dc'],
  ][n % 2]
  const sides = far ? 8 : 12
  const rings = [
    [0.7, 0],
    [3.2, 3.2],
    [4.6, 6.6],
    [4.2, 9.6],
    [2.4, 11.6],
    [0, 12.3],
  ]
  for (let r = 0; r + 1 < rings.length; r++)
    for (let k = 0; k < sides; k++) {
      const a0 = (k / sides) * Math.PI * 2
      const a1 = ((k + 1) / sides) * Math.PI * 2
      const [r0, y0] = rings[r]
      const [r1, y1] = rings[r + 1]
      b.phase = n * 0.4
      b.sway = 0.5
      const g = ink(tones[k % 2])
      const v = [
        b.vert(Math.cos(a0) * r0, y0, Math.sin(a0) * r0, g),
        b.vert(Math.cos(a1) * r0, y0, Math.sin(a1) * r0, g),
        b.vert(Math.cos(a0) * r1, y1, Math.sin(a0) * r1, g),
        b.vert(Math.cos(a1) * r1, y1, Math.sin(a1) * r1, g),
      ]
      b.quad(v[1], v[0], v[3], v[2])
    }
  b.box('#a9713f', 0, -2.4, 0, 1.7, 1.3, 1.7)
  for (const x of [-0.7, 0.7]) b.box('#6e4630', x, -1, 0, 0.07, 2, 0.07)
  b.sway = 0
}

export function stand(b: Bag, far: boolean) {
  b.kind = KIND.wood
  for (let row = 0; row < 4; row++)
    b.box(
      row % 2 ? '#2f7fd0' : '#4a94dc',
      0,
      0.4 + row * 0.5,
      -row * 0.95,
      13,
      0.24,
      0.98,
    )
  b.box('#7d5233', 0, 0.6, -2, 13.2, 1.6, 5)
  b.kind = KIND.plain
  for (const x of [-6.2, 6.2]) {
    b.box('#fff3dc', x, 2.6, -3.6, 0.26, 5.6, 0.26)
    b.box('#fff3dc', x, 2, 1, 0.2, 4.4, 0.2)
  }
  const n = far ? 1 : 9
  for (let i = 0; i < n; i++)
    b.box(
      i % 2 ? '#fff8ec' : '#e5382f',
      n === 1 ? 0 : -6 + i * 1.5,
      4.8,
      -1.4,
      13.4 / n,
      0.16,
      6,
      { x: 0.16 },
    )
}

export function fan(
  b: Bag,
  x: number,
  y: number,
  z: number,
  seed: number,
  far: boolean,
) {
  const size = hash(seed * 3) > 0.72 ? 0.74 : 1
  const shirt = SHIRT[Math.floor(hash(seed) * SHIRT.length)]
  const skin = SKIN[Math.floor(hash(seed * 5) * SKIN.length)]
  b.phase = hash(seed * 7)
  b.cheer = 0.35 + hash(seed * 9) * 0.65
  if (far) {
    b.box(shirt, x, y + 0.7 * size, z, 0.5, 1.3 * size, 0.34)
    b.cheer = 0
    return
  }
  b.box('#33405c', x, y + 0.3 * size, z, 0.34, 0.6 * size, 0.24)
  b.box(shirt, x, y + 0.8 * size, z, 0.46, 0.56 * size, 0.3)
  b.box(skin, x, y + 1.24 * size, z, 0.32, 0.32, 0.3)
  const arms = hash(seed * 11)
  if (arms > 0.35)
    for (const s of arms > 0.7 ? [-1, 1] : [1])
      b.box(skin, x + s * 0.32, y + 1.25 * size, z, 0.12, 0.6 * size, 0.12, {
        z: -s * 0.4,
      })
  if (arms < 0.2)
    b.box(
      SHIRT[Math.floor(hash(seed * 13) * 8)],
      x + 0.3,
      y + 1.7,
      z,
      0.6,
      0.36,
      0.04,
    )
  else
    b.box(
      SHIRT[Math.floor(hash(seed * 17) * 8)],
      x,
      y + 1.44 * size,
      z,
      0.36,
      0.12,
      0.38,
    )
  b.cheer = 0
}
