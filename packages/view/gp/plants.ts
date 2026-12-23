import { type Bag, hash, ink, KIND } from './mesh'

const FIRS = [
  ['#1c5c46', '#22704f', '#2c8558', '#3d9c62'],
  ['#1d6450', '#237a5a', '#2d9066', '#46a873'],
  ['#3a6a38', '#4a8040', '#5f9748', '#7fb052'],
]
const FALL = [
  ['#d9602c', '#f08a35'],
  ['#e0a02e', '#f5c44a'],
  ['#c9452f', '#e56a3c'],
]

export function fir(
  b: Bag,
  tall: number,
  wide: number,
  tone: number,
  far: boolean,
) {
  const c = FIRS[tone % FIRS.length]
  b.kind = KIND.wood
  if (!far) b.tube('#6e4630', 0, -0.6, 0, 0.3, 0, tall * 0.3, 0, 0.2, 4, false)
  b.kind = KIND.leaf
  const tiers = far ? 2 : 4
  const sides = far ? 5 : 7
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    b.sway = 0.08 + u * 0.16
    b.cone(
      c[far ? i * 2 : i],
      0,
      tall * (0.17 + u * 0.76),
      0,
      wide * (1 - u * 0.82),
      tall * (far ? 0.6 - u * 0.12 : 0.4 - u * 0.11),
      sides,
      i * 0.9 + b.phase * 6,
    )
  }
  b.sway = 0
}

export function maple(
  b: Bag,
  tall: number,
  tone: number,
  far: boolean,
  seed: number,
) {
  const c = FALL[tone % FALL.length]
  b.kind = KIND.wood
  if (!far)
    b.tube('#7a5136', 0, -0.5, 0, 0.26, 0, tall * 0.5, 0, 0.16, 5, false)
  b.kind = KIND.leaf
  b.sway = 0.14
  if (far) {
    // A faceted crown: wide in the middle, dark below.
    const lit = ink(c[1])
    const mid = ink(c[0])
    const top = b.vert(0, tall * 1.02, 0, lit, 1.1)
    const foot = b.vert(0, tall * 0.26, 0, mid, 0.62)
    const ring = [0, 1, 2, 3, 4].map((k) => {
      const a = seed + (k / 5) * Math.PI * 2
      const r = tall * (0.32 + 0.12 * hash(seed + k))
      const y = tall * (0.56 + 0.14 * hash(seed * 2 + k))
      return b.vert(Math.cos(a) * r, y, Math.sin(a) * r, mid, 0.95)
    })
    ring.forEach((v, k) => {
      const w = ring[(k + 1) % 5]
      b.tri(top, w, v)
      b.tri(foot, v, w)
    })
  } else {
    b.lump(
      c[0],
      0,
      tall * 0.62,
      0,
      tall * 0.4,
      tall * 0.34,
      tall * 0.4,
      seed,
      0,
      c[1],
    )
    b.lump(
      c[1],
      tall * 0.22,
      tall * 0.84,
      0.1,
      tall * 0.26,
      tall * 0.22,
      tall * 0.26,
      seed + 3,
    )
  }
  b.sway = 0
}

export function cedar(
  b: Bag,
  tall: number,
  thick: number,
  far: boolean,
  seed: number,
) {
  b.kind = KIND.wood
  const n = far ? 5 : 9
  b.tube('#a35f3f', 0, -0.8, 0, thick * 1.5, 0, 2.2, 0, thick, n, false)
  b.tube('#96563a', 0, 2.2, 0, thick, 0, tall * 0.92, 0, thick * 0.36, n, false)
  b.kind = KIND.leaf
  const rows = far ? 3 : 5
  for (let i = 0; i < rows; i++) {
    const u = i / rows
    b.sway = 0.1
    b.cone(
      FIRS[1][Math.min(3, i)],
      0,
      tall * (0.4 + u * 0.5),
      0,
      thick * (4.4 - u * 2.8),
      tall * 0.2,
      far ? 5 : 8,
      seed + i,
      0.55,
    )
  }
  b.sway = 0
}

export function fern(b: Bag, size: number, seed: number) {
  b.kind = KIND.leaf
  for (let i = 0; i < 5; i++) {
    const a = seed + i * 1.257
    const x = Math.cos(a) * size
    const z = Math.sin(a) * size
    const c = i % 2 ? '#5cb84a' : '#479c3f'
    b.sway = 0
    const p = b.vert(-z * 0.16, 0, x * 0.16, ink(c), 0.7)
    const q = b.vert(z * 0.16, 0, -x * 0.16, ink(c), 0.7)
    b.sway = 0.12
    const m = b.vert(x * 0.6 - z * 0.2, size * 0.7, z * 0.6 + x * 0.2, ink(c))
    const k = b.vert(x * 0.6 + z * 0.2, size * 0.7, z * 0.6 - x * 0.2, ink(c))
    const tip = b.vert(x * 1.2, size * 0.42, z * 1.2, ink(c), 1.15)
    b.idx.push(p, k, q, p, m, k, m, tip, k, p, q, k, p, k, m, m, k, tip)
  }
  b.sway = 0
}

export function flower(b: Bag, seed: number) {
  const tones = ['#ff6f91', '#ffd23f', '#ffffff', '#b78cff', '#ff8a3d']
  b.kind = KIND.plain
  for (let i = 0; i < 4; i++) {
    const x = (hash(seed + i) - 0.5) * 1.9
    const z = (hash(seed + i * 2.3) - 0.5) * 1.9
    b.sway = 0.05
    b.cone(tones[Math.floor(hash(seed) * 5)], x, 0.25, z, 0.17, 0.2, 4, i, 0.9)
  }
  b.sway = 0
}

export function weed(b: Bag, tall: number, seed: number) {
  b.kind = KIND.leaf
  b.wet = 1
  for (let i = 0; i < 4; i++) {
    const a = seed + i * 1.6
    const x = Math.cos(a) * 0.5
    const z = Math.sin(a) * 0.5
    const c = ink(i % 2 ? '#3f9c6a' : '#6fbf5a')
    let l = b.vert(x - 0.14, -0.1, z, c, 0.6)
    let r = b.vert(x + 0.14, -0.1, z, c, 0.6)
    for (let k = 1; k <= 3; k++) {
      b.sway = 0.13 * k
      const h = (tall * k) / 3
      const w = k === 3 ? 0.01 : 0.14
      const nl = b.vert(x - w, h, z + k * 0.06, c, 0.7 + k * 0.14)
      const nr = b.vert(x + w, h, z + k * 0.06, c, 0.7 + k * 0.14)
      b.idx.push(l, r, nr, l, nr, nl, l, nr, r, l, nl, nr)
      l = nl
      r = nr
    }
  }
  b.sway = 0
  b.wet = 0
}
