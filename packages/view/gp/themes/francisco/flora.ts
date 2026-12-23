import { type Bag, hash, ink, KIND } from '../../mesh'
import { pipe } from '../../shapes'
import { one } from './draw'
import { CHERRY } from './palette'

/** A cherry tree in full bloom. */
export function cherry(b: Bag, far: boolean, tall: number, seed: number) {
  const lean = (hash(seed) - 0.5) * 0.24 * tall
  b.kind = KIND.wood
  const fork = tall * 0.42
  if (far)
    b.tube('#5b3a3a', 0, -0.6, 0, 0.3, lean, tall * 0.6, 0, 0.16, 3, false)
  else {
    pipe(
      b,
      '#5b3a3a',
      [
        [0, -0.6, 0],
        [lean * 0.2, fork * 0.6, 0.1],
        [lean * 0.7, fork, 0],
      ],
      (u) => 0.42 - u * 0.16,
      6,
    )
    for (let i = 0; i < 4; i++) {
      const a = seed * 3 + i * 1.6
      b.tube(
        '#5b3a3a',
        lean * 0.7,
        fork,
        0,
        0.2,
        lean + Math.cos(a) * tall * 0.26,
        tall * (0.62 + 0.1 * (i % 2)),
        Math.sin(a) * tall * 0.26,
        0.07,
        4,
        false,
      )
    }
  }
  b.kind = KIND.leaf
  b.kind = KIND.plain
  b.sway = 0.12
  b.phase = hash(seed * 5)
  const n = far ? 2 : 6
  for (let i = 0; i < n; i++) {
    const a = seed * 3 + i * 1.6
    const out = i === 5 || (far && i) ? 0 : tall * (far ? 0.1 : 0.27)
    const r = tall * (far ? 0.4 : i === 5 ? 0.3 : 0.24 + hash(seed + i) * 0.06)
    b.lump(
      one(CHERRY, seed + i * 2.1),
      lean + Math.cos(a) * out,
      tall * (i === 5 ? 0.9 : 0.68 + 0.1 * (i % 2)),
      Math.sin(a) * out,
      r,
      r * 0.72,
      r,
      seed + i,
      far ? 0 : 1,
      '#ffabc6',
    )
  }
  b.sway = 0
  b.phase = 0
  b.kind = KIND.plain
}

/** A garden pine: a bent trunk and flat green clouds. */
export function pine(b: Bag, far: boolean, tall: number, seed: number) {
  const turn = hash(seed) * 6.28
  const [cx, cz] = [Math.cos(turn), Math.sin(turn)]
  const at = (u: number) => {
    const bow = Math.sin(u * 4.4) * 0.13 * tall
    return [cx * bow, u * tall, cz * bow] as const
  }
  b.kind = KIND.wood
  pipe(
    b,
    '#6a4a3c',
    (far ? [0, 0.5, 0.95] : [-0.08, 0.25, 0.5, 0.75, 0.95]).map(at),
    (u) => tall * (0.045 - u * 0.03),
    far ? 3 : 6,
  )
  b.kind = KIND.leaf
  b.sway = 0.05
  const n = far ? 3 : 6
  for (let i = 0; i < n; i++) {
    const u = 0.42 + (0.56 * i) / (n - 1)
    const [x, y, z] = at(u)
    const a = turn + i * 2.4
    const out = tall * 0.24 * (1.15 - u)
    const r = tall * (0.36 - u * 0.17)
    b.lump(
      i % 2 ? '#2f6b4a' : '#27593f',
      x + Math.cos(a) * out,
      y,
      z + Math.sin(a) * out,
      r,
      r * 0.32,
      r * 0.85,
      seed + i,
      far ? 0 : 1,
      '#4f9a62',
    )
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** A clump of bamboo that bends in the wind. */
export function bamboo(b: Bag, far: boolean, tall: number, seed: number) {
  const n = far ? 3 : 7
  for (let i = 0; i < n; i++) {
    const a = seed * 5 + i * 2.4
    const r = 0.35 + hash(seed + i) * 1.1
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const h = tall * (0.72 + hash(seed * 3 + i) * 0.36)
    const [tx, tz] = [x * 1.9, z * 1.9]
    const c = one(['#8fae4a', '#a3bd58', '#7a9c40'], seed + i)
    b.kind = KIND.plain
    if (far) b.tube(c, x, -0.5, z, 0.16, tx, h, tz, 0.08, 3, false)
    else
      for (let k = 0; k < 4; k++) {
        const [u, v] = [k / 4, (k + 1) / 4]
        const at = (w: number) =>
          [x + (tx - x) * w * w, -0.4 + h * w, z + (tz - z) * w * w] as const
        const [p, q] = [at(u), at(v)]
        b.sway = 0
        b.tube(
          k % 2 ? c : '#97b552',
          ...p,
          0.15 - k * 0.02,
          ...q,
          0.14 - k * 0.02,
          4,
          false,
        )
      }
    b.kind = KIND.leaf
    b.sway = 0.4
    b.phase = hash(seed)
    for (let k = 0; k < (far ? 1 : 3); k++)
      b.lump(
        k % 2 ? '#6da544' : '#82b850',
        tx * (0.7 + k * 0.2),
        h * (0.72 + k * 0.14),
        tz * (0.7 + k * 0.2),
        far ? 1.5 : 1.1,
        far ? 1.4 : 0.7,
        far ? 1.5 : 1.1,
        seed + i + k,
        0,
        '#a5cf62',
      )
    b.sway = 0
    b.phase = 0
  }
  b.kind = KIND.plain
}

const FLORET = ['#dfe6ff', '#f6d9f2', '#c6d4ff'] as const

/** Hydrangeas, blue to pink. */
export function hydrangea(
  b: Bag,
  far: boolean,
  size: number,
  seed: number,
  /** With small flowers on every head, for bushes right beside the road. */
  close = false,
) {
  const tones = ['#6f8fe8', '#9a7ae0', '#e88ac0', '#7ab8f0', '#c79af0']
  b.kind = KIND.leaf
  b.lump(
    '#3f7f45',
    0,
    size * 0.34,
    0,
    size,
    size * 0.6,
    size,
    seed,
    0,
    '#57994f',
  )
  b.kind = KIND.plain
  // Lanterns stand all along the lane: the heads catch their light.
  if (close) b.glow = 0.1
  if (!far)
    for (let i = close ? 0 : 1; i < 6; i++) {
      const a = seed + i * (close ? 1.05 : 1.57)
      const r = i === 5 ? 0 : size * 0.72
      b.lump(
        tones[Math.floor(seed + i / 2) % 5],
        Math.cos(a) * r,
        size * (i === 5 ? 0.98 : 0.66),
        Math.sin(a) * r,
        size * 0.36,
        size * 0.3,
        size * 0.36,
        seed + i,
        0,
        tones[Math.floor(seed + i / 2 + 1) % 5],
      )
      if (close)
        for (let k = 0; k < 8; k++) {
          // Spread evenly over the upper half of the head, as flat diamonds.
          const up = 1 - (k + 0.4) / 9.5
          const w = Math.sqrt(1 - up * up)
          const t = k * 2.39996 + i
          const [ct, st] = [Math.cos(t), Math.sin(t)]
          const q = size * 0.4
          const h = size * 0.13
          const c = ink(FLORET[(k + i) % 3])
          b.glow = 0.2
          const at = (u: number, v: number) =>
            b.vert(
              Math.cos(a) * r + ct * w * q - st * u * h - ct * up * v * h,
              size * (i === 5 ? 0.98 : 0.66) + up * q * 0.86 + w * v * h,
              Math.sin(a) * r + st * w * q + ct * u * h - st * up * v * h,
              c,
            )
          b.quad(at(-1, 0), at(0, 1), at(0, -1), at(1, 0))
          b.glow = 0.1
        }
    }
  else
    b.lump(
      tones[Math.floor(seed) % 5],
      0,
      size * 0.75,
      0,
      size * 0.75,
      size * 0.35,
      size * 0.75,
      seed,
      0,
    )
  b.glow = 0
  b.kind = KIND.plain
}
