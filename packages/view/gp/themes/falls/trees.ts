import { type Bag, hash, ink, KIND } from '../../mesh'
import { pipe } from '../../shapes'
import { MOSS } from './ground'

/** Dark at the foot, light at the tip. */
const FIRS = [
  ['#1f5a44', '#2a7350', '#3f9460'],
  ['#1d5e52', '#26785f', '#3a9a72'],
  ['#356336', '#457c3e', '#69a04c'],
  ['#234f3e', '#2f6a4a', '#4c8a56'],
]
const FALL = [
  ['#c9502a', '#ee7d33', '#ffa24a'],
  ['#d18f22', '#f2b832', '#ffd75a'],
  ['#b23a2c', '#db5236', '#f58550'],
]
const BIRCH = ['#e2a92c', '#f7cd48', '#ffe27a']

/** One skirt of branches: long tips that hang, short ones between them. */
function skirt(
  b: Bag,
  low: string,
  high: string,
  y: number,
  r: number,
  h: number,
  points: number,
  turn: number,
  droop: number,
) {
  const [dark, light] = [ink(low), ink(high)]
  const sway = b.sway
  const top = b.vert(0, y + h, 0, light, 1.05)
  const ring: number[] = []
  for (let i = 0; i < points * 2; i++) {
    const a = turn + (i / (points * 2)) * Math.PI * 2
    const tip = i % 2 === 0
    const out = r * (tip ? 0.92 + 0.16 * hash(turn + i) : 0.6)
    b.sway = sway * (tip ? 1.2 : 0.6)
    ring.push(
      b.vert(
        Math.cos(a) * out,
        y - (tip ? droop : -droop * 0.4),
        Math.sin(a) * out,
        tip ? light : dark,
        tip ? 0.92 : 0.55,
      ),
    )
  }
  b.sway = sway
  ring.forEach((v, i) => b.tri(top, ring[(i + 1) % ring.length], v))
}

/** A fir. `fine` 2 is for the roadside, 1 for the woods, 0 for far hills. */
export function spruce(
  b: Bag,
  tall: number,
  wide: number,
  tone: number,
  fine: 0 | 1 | 2,
  seed: number,
) {
  const c = FIRS[tone % FIRS.length]
  if (fine) {
    b.kind = KIND.wood
    b.tube(
      '#6b4a36',
      0,
      -1,
      0,
      tall * 0.026,
      0,
      tall * 0.3,
      0,
      tall * 0.02,
      fine > 1 ? 6 : 4,
      false,
    )
  }
  b.kind = KIND.leaf
  const tiers = [2, 3, 5][fine]
  const points = [4, 4, 6][fine]
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    b.sway = 0.05 + u * 0.16
    const h = tall * ([0.56, 0.44, 0.33][fine] - u * 0.1)
    const y = tall * (0.16 + u * 0.8)
    skirt(
      b,
      c[u < 0.55 ? 0 : 1],
      c[u < 0.3 ? 1 : 2],
      Math.min(y, tall - h),
      wide * (1 - u * 0.8) * (0.93 + 0.14 * hash(seed + i)),
      h,
      points,
      seed * 3 + i * 1.1,
      tall * 0.022,
    )
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** A trunk with ribs and roots, mossy on one side. Gives back its width. */
function trunk(
  b: Bag,
  tall: number,
  r: number,
  far: boolean,
  seed: number,
  tones: readonly [string, string],
) {
  const sides = far ? 6 : 12
  const rows = far
    ? [
        [-1.2, 1.6],
        [tall * 0.8, 0.5],
      ]
    : [
        [-1.2, 1.75],
        [0.5, 1.36],
        [2.4, 1.05],
        [tall * 0.32, 0.88],
        [tall * 0.8, 0.44],
      ]
  b.kind = KIND.wood
  const [bark, rib] = tones.map((t) => ink(t))
  const moss = ink(MOSS[Math.floor(hash(seed) * 4)])
  const grid = rows.map(([y, w], j) =>
    Array.from({ length: sides + 1 }, (_, i) => {
      const k = i % sides
      const a = (k / sides) * Math.PI * 2 + seed
      const out = k % 2 ? 0.86 : 1.06
      const green = !far && j < 3 && (k + Math.floor(seed)) % sides < 4
      return b.vert(
        Math.cos(a) * r * w * out,
        y,
        Math.sin(a) * r * w * out,
        green ? moss : k % 2 ? bark : rib,
        (j ? 1 : 0.6) * (k % 2 ? 0.78 : 1.06),
      )
    }),
  )
  for (let j = 0; j + 1 < grid.length; j++)
    for (let i = 0; i < sides; i++)
      b.quad(grid[j][i + 1], grid[j][i], grid[j + 1][i + 1], grid[j + 1][i])
}

/** An old giant: bare below, with drooping branches high up. */
export function giant(
  b: Bag,
  tall: number,
  r: number,
  far: boolean,
  seed: number,
) {
  trunk(b, tall, r, far, seed, ['#7c4a34', '#ab6b49'])
  if (!far) {
    b.kind = KIND.wood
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
  }
  b.kind = KIND.leaf
  const c = FIRS[seed % 2 > 1 ? 0 : 1]
  const tiers = far ? 3 : 6
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    b.sway = 0.06 + u * 0.08
    skirt(
      b,
      c[u < 0.5 ? 0 : 1],
      c[u < 0.4 ? 1 : 2],
      tall * (0.4 + u * 0.52),
      r * (4.7 - u * 3.1) * (0.9 + 0.2 * hash(seed + i)),
      tall * (far ? 0.24 : 0.17),
      far ? 4 : 7,
      seed + i * 0.9,
      tall * 0.03,
    )
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** A maple in its autumn colours, or a broad green tree. */
export function maple(
  b: Bag,
  tall: number,
  tone: number,
  fine: 0 | 1 | 2,
  seed: number,
) {
  const c = FALL[tone % FALL.length]
  const r = tall * 0.3
  b.kind = KIND.wood
  if (fine)
    b.tube(
      '#6f5140',
      0,
      -1,
      0,
      tall * 0.045,
      0,
      tall * 0.5,
      0,
      tall * 0.026,
      fine > 1 ? 6 : 4,
      false,
    )
  if (fine > 1)
    for (let i = 0; i < 3; i++) {
      const a = seed + i * 2.1
      b.tube(
        '#6f5140',
        0,
        tall * (0.26 + i * 0.05),
        0,
        tall * 0.022,
        Math.cos(a) * r * 0.75,
        tall * 0.62,
        Math.sin(a) * r * 0.75,
        tall * 0.012,
        4,
        false,
      )
    }
  b.kind = KIND.leaf
  b.sway = 0.11
  const lobes = [1, 3, 7][fine]
  for (let i = 0; i < lobes; i++) {
    const a = seed + i * 2.399
    const off = i ? r * (0.6 + 0.3 * hash(seed + i * 7)) : 0
    const size = i ? 0.55 + 0.16 * hash(seed + i * 3) : fine ? 0.85 : 1.15
    b.lump(
      c[i % 2 ? 1 : 0],
      Math.cos(a) * off,
      tall * (0.68 + (i ? 0.26 * (hash(seed + i) - 0.45) : 0.02)),
      Math.sin(a) * off,
      r * size,
      r * size * 0.82,
      r * size,
      seed + i * 5,
      0,
      c[i % 3 ? 2 : 1],
    )
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** White stems with small golden leaves. */
export function birch(b: Bag, tall: number, fine: 0 | 1 | 2, seed: number) {
  const stems = fine > 1 ? 3 : 1
  for (let k = 0; k < stems; k++) {
    const a = seed + k * 2.2
    const lean = stems > 1 ? tall * 0.13 : 0
    const h = tall * (1 - k * 0.14)
    const [x, z] = [Math.cos(a) * lean, Math.sin(a) * lean]
    b.kind = KIND.plain
    if (fine) {
      b.tube(
        '#ece6da',
        x * 0.15,
        -0.8,
        z * 0.15,
        0.17,
        x,
        h * 0.86,
        z,
        0.07,
        fine > 1 ? 6 : 4,
        false,
      )
      if (fine > 1)
        for (let i = 0; i < 4; i++) {
          const u = 0.14 + i * 0.12
          b.box(
            '#4a4440',
            x * (0.15 + 0.85 * u),
            h * 0.86 * u,
            z * (0.15 + 0.85 * u),
            0.33,
            0.07,
            0.33,
            { y: i },
          )
        }
    }
    b.kind = KIND.leaf
    b.sway = 0.14
    const lobes = fine > 1 ? 3 : 2
    for (let i = 0; i < lobes; i++)
      b.lump(
        BIRCH[i % 2],
        x + (hash(seed + i + k) - 0.5) * 0.8,
        h * (0.56 + i * (fine > 1 ? 0.18 : 0.26)),
        z + (hash(seed * 2 + i) - 0.5) * 0.8,
        tall * (0.17 - i * 0.025),
        tall * 0.15,
        tall * (0.17 - i * 0.025),
        seed + i,
        0,
        BIRCH[2],
      )
    b.sway = 0
  }
  b.kind = KIND.plain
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
    const from = b.pos.length
    spruce(b, 1.5 + hash(seed + i * 3), 0.55, 2, 1, seed + i)
    b.rework(from, (v) => v.set(v.x + x, v.y + r * 1.6, v.z))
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
export function swordFern(b: Bag, size: number, seed: number, n = 7) {
  b.kind = KIND.leaf
  for (let i = 0; i < n; i++) {
    const a = seed + (i / n) * Math.PI * 2
    const [cx, sx] = [Math.cos(a), Math.sin(a)]
    const c = ink(i % 2 ? '#57a743' : '#3f8c3a')
    const w = size * 0.17
    const len = size * (0.9 + 0.3 * hash(seed + i))
    b.sway = 0
    const root = b.vert(0, 0, 0, c, 0.45)
    b.sway = 0.1
    const l = b.vert(
      cx * len * 0.55 - sx * w,
      size * 0.62,
      sx * len * 0.55 + cx * w,
      c,
      0.85,
    )
    const r = b.vert(
      cx * len * 0.55 + sx * w,
      size * 0.62,
      sx * len * 0.55 - cx * w,
      c,
      0.85,
    )
    const tip = b.vert(cx * len * 1.15, size * 0.38, sx * len * 1.15, c, 1.2)
    b.idx.push(root, l, r, root, r, l, l, tip, r, l, r, tip)
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** Round leaves, with berries now and then. */
export function bush(b: Bag, size: number, seed: number, berry?: string) {
  b.kind = KIND.leaf
  b.sway = 0.07
  const c = [
    ['#3f7d3c', '#6aa84a'],
    ['#4f8a3a', '#86bb52'],
    ['#9a4a35', '#cf6d42'],
  ][Math.floor(hash(seed * 3) * 3)]
  for (let i = 0; i < 3; i++) {
    const a = seed + i * 2.2
    b.lump(
      c[0],
      Math.cos(a) * size * 0.45,
      size * (0.4 + 0.12 * i),
      Math.sin(a) * size * 0.45,
      size * 0.62,
      size * 0.52,
      size * 0.62,
      seed + i,
      0,
      c[1],
    )
  }
  b.sway = 0
  b.kind = KIND.plain
  if (berry)
    for (let i = 0; i < 6; i++) {
      const a = seed + i * 1.1
      b.box(
        berry,
        Math.cos(a) * size * 0.85,
        size * (0.45 + 0.3 * hash(i + seed)),
        Math.sin(a) * size * 0.85,
        0.12,
        0.12,
        0.12,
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
