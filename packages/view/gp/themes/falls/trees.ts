import { PLANTS } from '../../foliage'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { shrub } from '../../plants'
import { ball, pipe } from '../../shapes'
import { MOSS } from './ground'

/**
 * The shade between the leaves, and those in the sun. Firs by the road are
 * warm, and every row behind them is a little bluer.
 */
const FIRS = [
  ['#1b4f34', '#7fb45c'],
  ['#1a5242', '#66b07c'],
  ['#2e5a29', '#a3c45a'],
  ['#254d2c', '#86b060'],
]
const ROWS = [
  [
    ['#123f41', '#3c8a80'],
    ['#15463f', '#4b9377'],
    ['#1a4a3a', '#5a9a68'],
    ['#113b42', '#377d80'],
  ],
  [
    ['#17503c', '#5fae6e'],
    ['#164f46', '#53a985'],
    ['#255531', '#7bb35f'],
    ['#1c4635', '#5f9f6b'],
  ],
  FIRS,
]
const FALL = [
  ['#b5431f', '#ffa24a'],
  ['#c07f18', '#ffdc62'],
  ['#9f2f22', '#fb8a55'],
]
const SHRUBS = [
  ['#2f6b34', '#83c257'],
  ['#3f7a30', '#a0d163'],
  ['#8a3d2b', '#e8854f'],
]

/** A fir. Row 2 is the roadside, 1 the woods, and 0 the far hills. */
export function spruce(
  b: Bag,
  tall: number,
  wide: number,
  tone: number,
  row: 0 | 1 | 2,
  seed: number,
) {
  const r = wide / 2.6
  b.stamp(PLANTS.fir, {
    turn: seed,
    size: [r, tall / 10, r],
    hues: ROWS[row][tone % 4],
  })
}

/** An old giant: bare below, with drooping branches high up. */
export function giant(
  b: Bag,
  tall: number,
  r: number,
  far: boolean,
  seed: number,
) {
  b.stamp(PLANTS.redwood, {
    turn: seed,
    size: [r, tall / 26, r],
    hues: [...FIRS[Math.floor(seed) % 2], '#a2603f'],
  })
  if (far) return
  b.kind = KIND.bark
  // Dead stubs, and one mossy limb.
  for (let i = 0; i < 6; i++) {
    const a = seed * 5 + i * 2.4
    const y = 5 + i * tall * 0.045
    const len = 0.9 + hash(seed + i) * 1.6
    b.tube(
      i % 3 ? '#8d6a52' : '#6d8a48',
      Math.cos(a) * r * 0.8,
      y,
      Math.sin(a) * r * 0.8,
      0.13,
      Math.cos(a) * (r + len),
      y + 0.5 - hash(i) * 0.7,
      Math.sin(a) * (r + len),
      0.05,
      4,
    )
  }
  b.kind = KIND.plain
}

/** A maple in its autumn colours, or a broad green tree. */
export function maple(
  b: Bag,
  tall: number,
  tone: number,
  _fine: 0 | 1 | 2,
  seed: number,
) {
  const k = tall / 8
  b.stamp(PLANTS.maple, {
    turn: seed,
    size: [k * 1.08, k, k * 1.08],
    hues: FALL[tone % FALL.length],
  })
}

/** White stems with small golden leaves. */
export function birch(b: Bag, tall: number, _fine: 0 | 1 | 2, seed: number) {
  const k = tall / 9
  b.stamp(PLANTS.birch, { turn: seed, size: [k * 1.15, k, k * 1.15] })
}

/** A stump of an old cut, with springboard notches and moss on top. */
export function stump(b: Bag, r: number, seed: number) {
  b.kind = KIND.wood
  const rows = [
    [-0.8, 1.7],
    [0.35, 1.25],
    [1.5, 1],
  ]
  const n = 12
  const grid = rows.map(([y, w], j) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const k = i % n
      const a = (k / n) * Math.PI * 2 + seed
      const out = r * w * (k % 2 ? 0.88 : 1.04)
      return b.vert(
        Math.cos(a) * out,
        y,
        Math.sin(a) * out,
        ink(k % 2 ? '#5f4636' : '#86644d'),
        j ? 1 : 0.7,
      )
    }),
  )
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < n; i++)
      b.quad(grid[j][i + 1], grid[j][i], grid[j + 1][i + 1], grid[j + 1][i])
  b.tube('#cfa673', 0, 1.42, 0, r * 0.95, 0, 1.52, 0, r * 0.93, n)
  b.tube('#a87f52', 0, 1.5, 0, r * 0.5, 0, 1.54, 0, r * 0.48, 8)
  for (const a of [seed, seed + 2.2])
    b.box(
      '#2f221b',
      Math.cos(a) * r * 1.06,
      0.95,
      Math.sin(a) * r * 1.06,
      0.4,
      0.24,
      0.4,
      { y: -a },
    )
  b.kind = KIND.leaf
  b.lump(MOSS[0], r * 0.45, 1.5, 0.1, r * 0.55, 0.22, r * 0.5, seed, 0, MOSS[3])
  b.kind = KIND.plain
}

/** A fallen trunk with moss, ferns and seedlings along its back. */
export function nurseLog(b: Bag, len: number, r: number, seed: number) {
  b.kind = KIND.wood
  const h = len / 2
  b.tube('#73513e', -h, r * 0.8, 0, r, h, r * 0.7, 0.3, r * 0.82, 9)
  b.tube(
    '#c69a68',
    -h + 0.02,
    r * 0.8,
    0,
    r * 0.82,
    -h - 0.04,
    r * 0.8,
    0,
    r * 0.8,
    9,
  )
  // Roots at the thick end.
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + seed
    b.tube(
      '#5d4334',
      -h + 0.3,
      r * 0.8,
      0,
      0.2,
      -h - 0.5 - hash(seed + i) * 0.5,
      r * 0.8 + Math.sin(a) * r * 1.5,
      Math.cos(a) * r * 1.5,
      0.05,
      4,
      false,
    )
  }
  b.kind = KIND.leaf
  for (let i = 0; i < len / 1.3; i++) {
    const x = -h + 0.8 + i * 1.3
    b.lump(
      MOSS[i % 4],
      x,
      r * 1.5,
      (hash(seed + i) - 0.5) * r,
      0.9,
      0.34,
      r * 0.85,
      seed + i,
      0,
      MOSS[(i + 1) % 4],
    )
  }
  b.kind = KIND.plain
  for (let i = 0; i < 2; i++) {
    const x = -h + len * (0.35 + i * 0.36)
    const tall = 1.5 + hash(seed + i * 3)
    b.stamp(PLANTS.fir, {
      x,
      y: r * 1.6,
      turn: seed + i,
      size: [0.21, tall / 10, 0.21],
      hues: FIRS[2],
    })
  }
  toadstools(b, h * 0.3, r * 0.5, r * 1.02, 4, seed, true)
}

/** Red caps with white spots, or shelves of fungus on a trunk. */
export function toadstools(
  b: Bag,
  x: number,
  y: number,
  z: number,
  n: number,
  seed: number,
  shelf = false,
) {
  b.kind = KIND.plain
  for (let i = 0; i < n; i++) {
    const s = 0.6 + hash(seed + i * 3) * 0.7
    const px = shelf ? x + (i - n / 2) * 0.62 : x + (hash(seed + i) - 0.5) * 1.5
    if (shelf) {
      const py = y + hash(seed + i * 5) * 0.4
      b.tube(
        '#f2dcb0',
        px,
        py,
        z - 0.12,
        0.3 * s,
        px,
        py + 0.08,
        z - 0.08,
        0.36 * s,
        7,
      )
      continue
    }
    const pz = z + (hash(seed * 2 + i) - 0.5) * 1.2
    const h = 0.5 * s
    b.tube(
      '#f7ead2',
      px,
      y - 0.1,
      pz,
      0.1 * s,
      px,
      y + h,
      pz,
      0.08 * s,
      5,
      false,
    )
    b.cone('#d8342c', px, y + h - 0.04, pz, 0.36 * s, 0.26 * s, 8, i, 0.75)
    for (let k = 0; k < 4; k++) {
      const a = k * 1.6 + i
      b.box(
        '#fff6e6',
        px + Math.cos(a) * 0.2 * s,
        y + h + 0.09 * s,
        pz + Math.sin(a) * 0.2 * s,
        0.08 * s,
        0.06 * s,
        0.08 * s,
      )
    }
  }
}

/** A boulder wearing a cap of moss. */
export function mossRock(
  b: Bag,
  size: number,
  seed: number,
  tone = '#807d74',
  moss = true,
) {
  b.kind = KIND.rock
  b.lump(tone, 0, size * 0.3, 0, size, size * 0.72, size * 0.86, seed, 0)
  b.lump(
    tone,
    size * 0.75,
    size * 0.12,
    size * 0.3,
    size * 0.5,
    size * 0.42,
    size * 0.5,
    seed + 4,
    0,
  )
  if (moss) {
    b.kind = KIND.leaf
    b.lump(
      MOSS[Math.floor(seed) & 3],
      -size * 0.08,
      size * 0.66,
      0,
      size * 0.74,
      size * 0.36,
      size * 0.64,
      seed + 1,
      0,
      MOSS[3],
    )
  }
  b.kind = KIND.plain
}

/** Long fronds that arch from one root. */
export function swordFern(b: Bag, size: number, seed: number) {
  b.stamp(PLANTS.fern, { turn: seed, size: size * 1.2 })
}

/** Round leaves, with berries now and then. */
export function bush(b: Bag, size: number, seed: number, berry?: string) {
  const [shade, sun] = SHRUBS[Math.floor(hash(seed * 3) * 3)]
  shrub(b, size * 2.1, size * 1.15, seed, [shade, sun])
  if (berry)
    for (let i = 0; i < 14; i++) {
      const a = seed + i * 2.4
      const up = 0.1 + 0.7 * hash(i + seed)
      const out = size * 1.06 * Math.sqrt(1 - up * up)
      ball(
        b,
        berry,
        Math.cos(a) * out,
        size * (0.48 + 0.62 * up),
        Math.sin(a) * out,
        0.055,
        undefined,
        5,
        3,
      )
    }
}

/** Roots that hang over the edge of a cliff. */
export function roots(b: Bag, len: number, seed: number) {
  b.kind = KIND.wood
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.7 + (hash(seed + i) - 0.5) * 0.5
    const l = len * (0.55 + 0.45 * hash(seed + i * 3))
    const bend = (hash(seed * 2 + i) - 0.5) * 1.6
    pipe(
      b,
      i % 2 ? '#6d5040' : '#83614c',
      [
        [x, 0.3, -0.8],
        [x + bend * 0.2, 0.1, 0.5],
        [x + bend * 0.6, -l * 0.5, 0.8],
        [x + bend, -l, 0.6],
      ],
      (u) => 0.2 * (1 - u * 0.8),
      4,
    )
  }
  b.kind = KIND.leaf
  b.sway = 0.08
  for (let i = 0; i < 3; i++)
    b.cone(
      MOSS[i],
      (i - 1) * 0.9,
      -len * (0.25 + 0.12 * i),
      0.62,
      0.42,
      len * 0.3,
      5,
      i,
      0.6,
    )
  b.sway = 0
  b.kind = KIND.plain
}
