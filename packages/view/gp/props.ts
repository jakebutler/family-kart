import type { GpSample, GpTrack } from '../../gp/types'
import { type Land, reach } from './land'
import { type Bag, hash, ink, KIND } from './mesh'
import type { Signs } from './signs'
import type { Plot } from './world'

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
const LAMP = '#ffe9a8'

type Site = {
  x: number
  y: number
  z: number
  /** Turns a front built on +z toward the road. */
  yaw: number
  s: number
  p: GpSample
}

export type Clearing = { s: number; lat: number; r: number }

/** Keeps the trees off every building. */
export const CLEARINGS: Clearing[] = [
  { s: 20, lat: -29, r: 17 },
  { s: 1184, lat: -21, r: 12 },
  { s: 1184, lat: 21, r: 12 },
  { s: 6, lat: 21, r: 12 },
  { s: 46, lat: 33, r: 17 },
  { s: 84, lat: -20, r: 7 },
  { s: 66, lat: -34, r: 16 },
  { s: 66, lat: 34, r: 16 },
  { s: 116, lat: -22, r: 9 },
  { s: 126, lat: -22, r: 9 },
  { s: 136, lat: -22, r: 9 },
  { s: 146, lat: -22, r: 9 },
  { s: 156, lat: -22, r: 9 },
  { s: 206, lat: -19, r: 8 },
  { s: 296, lat: 21, r: 6 },
  { s: 652, lat: 17, r: 8 },
  { s: 720, lat: -36, r: 19 },
  { s: 742, lat: -36, r: 14 },
  { s: 790, lat: -34, r: 20 },
  { s: 812, lat: -34, r: 20 },
  { s: 994, lat: -20, r: 11 },
  { s: 1040, lat: 22, r: 12 },
  { s: 1040, lat: -20, r: 10 },
  { s: 1084, lat: -28, r: 13 },
  { s: 1146, lat: 26, r: 15 },
  { s: 1166, lat: 26, r: 15 },
]

function windows(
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

function gable(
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

function depot(b: Bag, far: boolean) {
  b.box('#e9dcc0', 0, 2, 0, 17, 4, 8)
  b.box('#b7452f', 0, 0.6, 0, 17.2, 1.2, 8.2)
  b.foot = 1
  b.cone('#3f7f5c', 0, 3.9, 0, 11.6, 3.4, 4, Math.PI / 4, 0.8)
  b.foot = 0.8
  // Octagonal waiting-room tower.
  b.tube('#e9dcc0', 5.6, 0, 3.2, 2.7, 5.6, 6.2, 3.2, 2.7, 8, false)
  b.cone('#2f6a4b', 5.6, 6, 3.2, 3.6, 3.8, 8, 0, 0.8)
  if (!far) {
    b.tube('#ffd24a', 5.6, 9.7, 3.2, 0.09, 5.6, 11.1, 3.2, 0.04, 4)
    windows(b, -6.2, 1.4, 2.4, 4.03, 4)
    windows(b, 5.6, 5.6, 3.2, 5.9, 1, 1.5, 1.7)
    b.box('#5a3325', -2.4, 1.3, 4.05, 1.5, 2.5, 0.2)
  }
  b.kind = KIND.wood
  b.box('#c49a68', -1, 0.18, 6.4, 20, 0.36, 5)
  b.kind = KIND.plain
  if (!far)
    for (const x of [-9, -4.5, 0, 9]) b.box('#3a5f4c', x, 1.8, 8, 0.2, 3.2, 0.2)
  b.box('#4f9a72', -2, 3.55, 6.6, 16.5, 0.22, 4.4, { x: 0.12 })
}

function shop(b: Bag, far: boolean, n: number) {
  const wall = ['#e8b04a', '#d8584a', '#4f8fc0', '#7fb069', '#c77fb8'][n % 5]
  const trim = ['#7c4a2a', '#fff3dc', '#24466b', '#fff3dc', '#5b2f58'][n % 5]
  const h = [6.4, 7.6, 5.8, 7, 6.2][n % 5]
  b.box(wall, 0, h / 2, 0, 9, h, 7)
  b.box(trim, 0, h + 0.3, 0, 9.5, 0.6, 7.5)
  if (n % 2) b.box(trim, 0, h + 1, 3, 5, 0.9, 0.5)
  // Striped awning.
  for (let i = 0; i < (far ? 1 : 6); i++)
    b.box(
      i % 2 ? '#fff8ec' : trim === '#fff3dc' ? '#e5382f' : trim,
      far ? 0 : -3.6 + i * 1.44,
      2.95,
      4.2,
      far ? 8.6 : 1.44,
      0.16,
      1.7,
      { x: 0.38 },
    )
  b.glow = 0.45
  b.box(LAMP, -1.9, 1.5, 3.52, 4.2, 1.9, 0.1)
  b.glow = 0
  if (far) return
  b.box('#4a2f24', 2.7, 1.25, 3.53, 1.5, 2.5, 0.14)
  windows(b, -2.8, 2.8, h - 1.7, 3.5, 3, 1.1, 1.5)
}

function waterTower(b: Bag, far: boolean) {
  b.kind = KIND.wood
  for (const x of [-1.7, 1.7])
    for (const z of [-1.7, 1.7])
      b.tube(
        '#7d5233',
        x * 1.25,
        -0.4,
        z * 1.25,
        0.22,
        x,
        6.2,
        z,
        0.18,
        4,
        false,
      )
  b.tube('#b5653b', 0, 6, 0, 2.7, 0, 9.8, 0, 2.5, far ? 7 : 11)
  b.kind = KIND.plain
  b.cone('#5a6b86', 0, 9.7, 0, 3.1, 1.8, far ? 7 : 11, 0, 0.8)
  if (!far) {
    b.tube('#3a4660', 0, 6.7, 0, 2.78, 0, 6.95, 0, 2.76, 11, false)
    b.tube('#3a4660', 0, 8.7, 0, 2.64, 0, 8.95, 0, 2.62, 11, false)
    b.tube('#3a4660', 2.4, 7, 0, 0.14, 4.4, 5.8, 0, 0.14, 4)
  }
}

function museum(b: Bag, far: boolean) {
  b.box('#8f3f33', 0, 2.8, 0, 20, 5.6, 9)
  b.foot = 1
  gable(b, '#46536e', 5.5, 21, 10, 2.6)
  b.foot = 0.8
  b.box('#8f3f33', 0, 6, 0, 13, 2.2, 8.8)
  for (let i = 0; i < 3; i++) {
    const x = -6.4 + i * 6.4
    b.box('#2c2430', x, 2.1, 4.46, 4.4, 4.2, 0.2)
    if (far) continue
    // An engine peers out of each stall.
    b.tube(
      ['#2f3f55', '#355c46', '#5b2f2b'][i],
      x,
      1.9,
      3.6,
      1.1,
      x,
      1.9,
      5.6,
      1.1,
      9,
    )
    b.glow = 0.8
    b.tube('#fff1b8', x, 3.2, 5, 0.3, x, 3.2, 5.7, 0.3, 6)
    b.glow = 0
    b.box('#c33d30', x, 0.8, 5.6, 2.3, 0.5, 0.4)
  }
}

function logPile(b: Bag, far: boolean) {
  b.kind = KIND.wood
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4 - j; i++) {
      const x = 1.06 * (i + j * 0.5 - 1.5)
      const y = 0.5 + j * 0.9
      b.tube(
        j % 2 ? '#8a5232' : '#9c6240',
        x,
        y,
        -3.4,
        0.52,
        x,
        y,
        3.4,
        0.5,
        far ? 5 : 8,
      )
      if (!far) b.tube('#e2b77e', x, y, 3.38, 0.42, x, y, 3.44, 0.42, 7)
    }
  b.kind = KIND.plain
}

function lookout(b: Bag, far: boolean) {
  b.kind = KIND.wood
  for (const x of [-1.5, 1.5])
    for (const z of [-1.5, 1.5])
      b.tube('#7d5233', x * 1.3, -1, z * 1.3, 0.2, x, 7.6, z, 0.17, 4, false)
  if (!far)
    for (const y of [1.6, 4.6]) {
      b.tube('#95613a', -1.9, y, 1.8, 0.1, 1.7, y + 2.6, 1.7, 0.1, 3, false)
      b.tube('#95613a', 1.9, y, 1.8, 0.1, -1.7, y + 2.6, 1.7, 0.1, 3, false)
    }
  b.box('#b5834f', 0, 7.7, 0, 5, 0.3, 5)
  b.kind = KIND.plain
  b.box('#a24b36', 0, 9.1, 0, 3.6, 2.5, 3.6)
  b.cone('#3f6f52', 0, 10.3, 0, 3.6, 1.7, 4, Math.PI / 4, 0.8)
  windows(b, 0, 0, 9.3, 1.8, 1, 2.2, 0.9)
}

function lodge(b: Bag, far: boolean) {
  b.kind = KIND.rock
  b.box('#8a7d80', 0, 0.2, 0, 27, 4.4, 13)
  b.kind = KIND.plain
  b.box('#c27a46', 0, 5, 0, 26, 5.4, 12)
  b.box('#f2dfb8', 0, 7.9, 0, 26.6, 0.5, 12.6)
  b.foot = 1
  gable(b, '#3b6a56', 7.8, 28.4, 14, 5.4)
  b.foot = 0.8
  // A cross gable over the entrance.
  b.box('#c27a46', 0, 8.4, 4, 8, 4.6, 6)
  for (const s of [-1, 1])
    b.box('#2f5a48', s * 2.6, 12, 3.6, 6.4, 0.34, 8.4, { z: -s * 0.74 })
  b.kind = KIND.rock
  b.box('#7b7078', 9.4, 9.6, -2, 2.1, 9, 2.1)
  b.box('#7b7078', -9.4, 9, -2, 1.7, 7.6, 1.7)
  b.kind = KIND.plain
  windows(b, -10.8, -4.6, 5.2, 6.02, far ? 1 : 3, far ? 6 : 1.7, 2.2)
  windows(b, 4.6, 10.8, 5.2, 6.02, far ? 1 : 3, far ? 6 : 1.7, 2.2)
  b.glow = 0.6
  b.box(LAMP, 0, 5, 7.05, 4.6, 5.2, 0.12)
  b.glow = 0
  if (far) return
  b.kind = KIND.wood
  b.box('#c98d52', 0, 2.5, 9, 27, 0.3, 5.4)
  for (let i = 0; i < 10; i++)
    b.box('#8f5a33', -13 + i * 2.9, 3.1, 11.6, 0.2, 1.2, 0.2)
  b.box('#d9a05f', 0, 3.7, 11.6, 27, 0.18, 0.24)
  b.kind = KIND.plain
}

function wheelHouse(b: Bag, far: boolean) {
  b.box('#a4623c', 0, 3, 0, 10, 6, 8)
  b.foot = 1
  gable(b, '#7a4638', 5.9, 11.4, 9.2, 3)
  b.foot = 0.8
  windows(b, -2.6, 2.6, 3.4, 4.02, 2, 1.5, 1.5)
  // The wheel stands on the road side.
  b.kind = KIND.wood
  const n = far ? 6 : 12
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const c = Math.cos(a)
    const s = Math.sin(a)
    b.box('#8a5a34', c * 3, 2.8 + s * 3, 5.3, 1.75 * (12 / n), 0.3, 1.3, {
      z: a + Math.PI / 2,
    })
    if (!far)
      b.box('#6e4630', c * 1.5, 2.8 + s * 1.5, 5.3, 3, 0.2, 0.2, { z: a })
  }
  b.tube('#54606f', 0, 2.8, 4, 0.34, 0, 2.8, 6.2, 0.34, 7)
  b.kind = KIND.plain
}

/** The road runs through this open-sided saw shed. Local -z is ahead. */
function sawShed(b: Bag, far: boolean, half: number) {
  const w = half + 1.5
  b.kind = KIND.wood
  for (const z of [-10, -3.4, 3.4, 10])
    for (const x of [-w, w]) {
      b.box('#8a5232', x, 3.1, z, 0.6, 7.6, 0.6)
      if (far) continue
      b.box('#9c6240', x * 0.87, 6, z, 2.6, 0.3, 0.3, { z: x > 0 ? 0.8 : -0.8 })
    }
  for (const z of [-10, -3.4, 3.4, 10])
    b.box('#9c6240', 0, 6.9, z, w * 2 + 0.8, 0.5, 0.5)
  b.kind = KIND.plain
  b.foot = 1
  gable(b, '#b7452f', 7.1, w * 2 + 3, 24, 3.6)
  b.box('#5a6b86', 0, 10.8, 0, 1.4, 0.4, 24.4)
  b.foot = 0.8
  b.box('#c9663f', 0, 8.3, 10.6, w * 1.4, 2.2, 0.3)
  if (far) return
  for (const z of [-7, 0, 7]) {
    b.glow = 1
    b.box('#fff1b8', 0, 6.5, z, 1.3, 0.28, 1.3)
    b.glow = 0
  }
}

function lumber(b: Bag) {
  b.kind = KIND.wood
  for (let j = 0; j < 4; j++) {
    b.box(j % 2 ? '#e8c58a' : '#dcb374', 0, 0.35 + j * 0.62, 0, 3.4, 0.5, 6)
    b.box('#8f5a33', 0, 0.06 + j * 0.62, 1.6, 3.4, 0.12, 0.3)
  }
  b.kind = KIND.plain
}

function barn(b: Bag, far: boolean) {
  b.box('#c8432f', 0, 3, 0, 11, 6, 15)
  b.foot = 1
  for (const s of [-1, 1]) {
    b.box('#5a6b86', s * 4.7, 7.1, 0, 4, 0.3, 16, { z: -s * 1.02 })
    b.box('#5a6b86', s * 1.9, 9.2, 0, 4.4, 0.3, 16, { z: -s * 0.42 })
  }
  b.box('#c8432f', 0, 7.2, 0, 7.6, 2.8, 14.8)
  b.foot = 0.8
  b.box('#fff3dc', 0, 2.2, 7.54, 4.6, 4.4, 0.12)
  b.box('#a5321f', 0, 2.1, 7.6, 4, 4, 0.12)
  if (!far) {
    b.box('#fff3dc', 0, 2.1, 7.68, 5.2, 0.3, 0.08, { z: 0.78 })
    b.box('#fff3dc', 0, 2.1, 7.68, 5.2, 0.3, 0.08, { z: -0.78 })
    windows(b, 0, 0, 7, 7.42, 1, 1.3, 1.3)
  }
  b.tube('#cfd6dd', 9, -0.3, -2, 2.4, 9, 10, -2, 2.4, far ? 7 : 11, false)
  b.cone('#8f9bab', 9, 9.9, -2, 2.6, 2, far ? 7 : 11, 0, 0.8)
}

function balloon(b: Bag, far: boolean, n: number) {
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

function engineWreck(b: Bag) {
  b.wet = 1
  b.kind = KIND.rock
  b.tube('#5b7268', 0, 1.6, -3.4, 1.15, 0, 1.9, 2, 1.15, 9)
  b.box('#6a5a4c', 0, 2.1, 3.1, 2.7, 3, 2.4)
  b.box('#4c5f58', 0, 0.55, -0.2, 2.2, 0.7, 7.4)
  b.tube('#5b7268', 0, 2.6, -2.5, 0.34, 0, 4, -2.7, 0.46, 7)
  for (const x of [-1.2, 1.2])
    for (const z of [-2.2, 0, 2.2])
      b.tube('#7a5a44', x - 0.12, 0.6, z, 0.72, x + 0.12, 0.6, z, 0.72, 8)
  b.wet = 0
  b.kind = KIND.plain
}

function chest(b: Bag) {
  b.wet = 1
  b.kind = KIND.wood
  b.box('#9c6240', 0, 0.5, 0, 1.9, 1, 1.2)
  b.box('#8a5232', 0, 1.35, -0.75, 1.9, 0.3, 1.2, { x: -0.9 })
  b.kind = KIND.plain
  b.wet = 0
  b.glow = 0.7
  b.lump('#ffc531', 0, 1, 0, 0.8, 0.4, 0.45, 3)
  b.glow = 0
}

function stand(b: Bag, far: boolean) {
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

function fan(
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

export function buildProps(
  track: GpTrack,
  land: Land,
  plot: Plot,
  signs: Signs,
) {
  const n = track.samples.length
  const site = (s: number, lat: number, y?: number): Site => {
    const p = track.samples[Math.round(s / 2) % n]
    const x = p.x - p.nx * lat
    const z = p.z - p.nz * lat
    return {
      x,
      y: y ?? land.height(x, z),
      z,
      yaw: p.yaw + (lat < 0 ? -Math.PI / 2 : Math.PI / 2),
      s: p.s,
      p,
    }
  }
  const stand0 = (
    at: Site,
    draw: (b: Bag, far: boolean) => void,
    scale = 1,
    turn = 0,
  ) =>
    plot.at(at.s).forEach((b, level) => {
      b.place(at.x, at.y, at.z, at.yaw + turn, scale)
      draw(b, level === 1)
      b.home()
      b.kind = KIND.plain
    })
  /** A sign on a building's front, `out` metres before its middle. */
  const letter = (
    at: Site,
    text: string,
    up: number,
    out: number,
    w: number,
    h: number,
  ) =>
    signs.add(
      text,
      'board',
      at.x - Math.sin(at.yaw) * out,
      at.y + up,
      at.z + Math.cos(at.yaw) * out,
      at.yaw,
      w,
      h,
      false,
    )
  /** A sign over the road, read by drivers. */
  const over = (
    s: number,
    text: string,
    style: 'check' | 'neon' | 'wood',
    up: number,
    w: number,
    h: number,
    leg: string,
  ) => {
    const p = track.samples[Math.round(s / 2) % n]
    const l = reach(p, -1) + 0.7
    const r = reach(p, 1) + 0.7
    plot.both(p.s, (b) => {
      b.place(p.x, p.y, p.z, p.yaw)
      for (const x of [-l, r]) {
        b.box(leg, x, up / 2 - 0.6, 0, 0.8, up + 1.6, 0.8)
        b.box('#fff3dc', x, 0.5, 0, 1.2, 1.2, 1.2)
      }
      const mid = (r - l) / 2
      b.box(leg, mid, up + h * 0.62, 0, l + r + 1.4, 0.45, 0.7)
      b.box(leg, mid, up - h * 0.62, 0, l + r, 0.3, 0.4)
      b.home()
    })
    signs.add(text, style, p.x, p.y + up, p.z, p.yaw, w, h)
  }

  let at = site(20, -29)
  stand0(at, depot)
  letter(at, 'SNOQUALMIE', 3.6, 8.75, 6.4, 1.6)
  land.cast(at.x, at.z, 10, 6, 0.4)
  at = site(46, 33)
  stand0(at, museum)
  letter(at, 'RAILWAY MUSEUM', 6.2, 5.2, 9, 1.7)
  land.cast(at.x, at.z, 11, 6, 0.4)
  stand0(site(84, -20), waterTower)
  for (let i = 0; i < 5; i++) {
    at = site(116 + i * 10, -21.5)
    const k = i
    stand0(at, (b, far) => shop(b, far, k))
    land.cast(at.x, at.z, 6, 5, 0.35)
    if (i % 2 === 0)
      letter(
        at,
        ['BAKERY', '', 'TOYS', '', 'ICE CREAM'][i],
        [6.4, 0, 5.8, 0, 6.2][i] - 2.1 + 1.9,
        3.8,
        4.6,
        1.1,
      )
  }

  over(0, 'FALLS GP', 'check', 7.2, 13, 2.7, '#e5382f')
  over(646, 'GLIDER LEAP', 'neon', 8.2, 12, 2.5, '#5b3a8f')
  over(176, 'TIMBER RUN', 'wood', 7, 10, 2.1, '#8a5232')

  const p596 = site(576, 11.4)
  signs.add(
    'BIGFOOT XING',
    'warn',
    p596.x,
    p596.p.y + 2.6,
    p596.z,
    p596.p.yaw,
    4.6,
    1.3,
  )
  const post = (q: Site, up: number) =>
    plot.both(q.s, (b) =>
      b.box('#7d5233', q.x, q.p.y + up / 2, q.z, 0.22, up + 1, 0.22),
    )
  post(p596, 2)
  const elk = site(500, 7.6)
  signs.add(
    'ELK CROSSING',
    'warn',
    elk.x,
    elk.p.y + 2.6,
    elk.z,
    elk.p.yaw,
    4,
    1.15,
  )
  post(elk, 2)

  // Grandstands on both sides of the grid.
  for (const [s, lat] of [
    [1184, -18.5],
    [1184, 18.5],
    [6, 18.5],
  ]) {
    at = site(s, lat)
    const base = s * 1.7 + lat
    stand0(at, (b, far) => {
      stand(b, far)
      for (let row = 0; row < 4; row++)
        for (let k = 0; k < 8; k++) {
          if (far && (k + row) % 2) continue
          fan(
            b,
            (k - 3.5) * 1.5 + hash(base + k + row) * 0.4,
            0.5 + row * 0.5,
            -row * 0.95,
            base + row * 9 + k,
            far,
          )
        }
    })
    land.cast(at.x, at.z, 7, 4, 0.4)
  }
  // Groups at the fences.
  for (const [s, lat, many] of [
    [30, -14, 6],
    [108, -13.4, 5],
    [160, -13.2, 5],
    [398, -13, 4],
    [1074, -13, 5],
    [1120, 14, 5],
    [1160, -13.6, 6],
  ])
    for (let k = 0; k < many; k++) {
      const q = site(s + (k - many / 2) * 2, lat + (hash(k + s) - 0.5))
      plot.at(q.s).forEach((b, level) => {
        b.place(q.x, Math.max(q.y, q.p.y - 0.5), q.z, q.yaw)
        fan(b, 0, 0, 0, s + k * 3, level === 1)
        b.home()
      })
    }

  stand0(site(206, -19), logPile, 1, Math.PI / 2)
  stand0(site(346, 17), logPile, 0.9, Math.PI / 2)
  at = site(296, 21)
  stand0(at, lookout)

  // The lodge keeps watch from the rim beside the falls.
  at = site(742, -36, 37)
  stand0(at, lodge)
  letter(at, 'SALISH LODGE', 9.4, 7.2, 5.4, 1.3)
  // A viewpoint on the other rim.
  at = site(716, 24, 26.4)
  stand0(at, (b, far) => {
    b.kind = KIND.wood
    b.box('#c98d52', 0, 0, 0, 13, 0.4, 5)
    for (const x of [-6, -2, 2, 6]) b.box('#7d5233', x, -2.4, 1.8, 0.4, 5, 0.4)
    b.box('#d9a05f', 0, 1.15, 2.3, 13, 0.2, 0.2)
    b.kind = KIND.plain
    for (let k = 0; k < 7; k++)
      fan(b, -5 + k * 1.7, 0.2, 0.9 + (k % 2) * 0.5, 700 + k, far)
  })

  // On the river bed.
  const wreck = track.samples[422]
  plot
    .at(wreck.s)[0]
    .place(
      wreck.x - wreck.nx * 11,
      wreck.y,
      wreck.z - wreck.nz * 11,
      wreck.yaw + 0.5,
      1.15,
      0.1,
    )
  engineWreck(plot.at(wreck.s)[0])
  plot.at(wreck.s)[0].home()
  for (const [s, lat] of [
    [778, -13],
    [876, 9],
    [918, -9],
  ]) {
    const p = track.samples[s / 2]
    const b = plot.at(s)[0]
    b.place(p.x - p.nx * lat, p.y, p.z - p.nz * lat, p.yaw + s)
    chest(b)
    b.home()
  }

  at = site(994, -18)
  stand0(at, wheelHouse)
  land.cast(at.x, at.z, 6, 5, 0.4)
  const shed = track.samples[524]
  plot.at(shed.s).forEach((b, level) => {
    b.place(shed.x, shed.y, shed.z, shed.yaw)
    sawShed(b, level === 1, reach(shed, 1))
    b.home()
    b.kind = KIND.plain
  })
  for (const lat of [-7, 0, 7])
    for (const ds of [-8, 0, 8]) {
      const p = track.samples[524 + ds / 2]
      land.cast(p.x - p.nx * lat, p.z - p.nz * lat, 6, 0, 0.32)
    }
  signs.add(
    'SNOQUALMIE MILL CO',
    'wood',
    shed.x - Math.sin(shed.yaw) * 10.9,
    shed.y + 8.3,
    shed.z + Math.cos(shed.yaw) * 10.9,
    shed.yaw,
    10,
    1.8,
    false,
  )
  for (const [s, lat] of [
    [1026, 15],
    [1068, 14],
    [1064, -14.5],
  ])
    stand0(site(s, lat), lumber, 1.05, Math.PI / 2)

  at = site(1084, -28)
  stand0(at, barn, 1.05, 0.3)
  land.cast(at.x, at.z, 9, 6, 0.4)
  // Rows of tulips in the valley.
  for (let row = 0; row < 7; row++) {
    const tone = [
      '#ff5d73',
      '#ffd23f',
      '#ff8fc2',
      '#fff3dc',
      '#b57bff',
      '#ff7a3d',
      '#ff5d73',
    ][row]
    for (let s = 1130; s < 1180; s += 4) {
      const q = site(s, 16 + row * 2.6)
      const r = site(s + 4, 16 + row * 2.6)
      plot.both(q.s, (b) => {
        b.kind = KIND.leaf
        b.sway = 0.03
        b.phase = hash(row + s)
        b.tube(
          tone,
          q.x,
          q.y + 0.35,
          q.z,
          0.62,
          r.x,
          r.y + 0.35,
          r.z,
          0.62,
          4,
          false,
        )
        b.sway = 0
        b.kind = KIND.plain
      })
    }
  }
  for (const [s, lat, up, k] of [
    [1106, 58, 24, 0],
    [610, -62, 58, 1],
    [430, 74, 30, 1],
  ]) {
    at = site(s, lat)
    stand0({ ...at, y: at.y + up }, (b, far) => balloon(b, far, k))
  }
}
