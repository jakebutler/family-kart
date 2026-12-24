import type { Model } from './clones'
import { type Bag, clamp, ink, KIND } from './mesh'
import { ball, lathe, pipe } from './shapes'

/**
 * Parked cars, about 4 m long, nose toward +z: curved bodies with glass,
 * chrome, lamps, mirrors and wheels. Hue 1 is the paint and hue 2 the second
 * colour of the roof or of a band along the side. See clones.ts.
 */

const WHITE = ink('#ffffff')
const GLASS = ink('#3d5a68')
const DARK = ink('#1b1d24')
const CHROME = '#eef2f5'

/** A place along the car, and a height or half a width there. */
type Line = readonly (readonly [z: number, v: number])[]

type Shape = {
  /** The upper edge of the body, from tail to nose. */
  top: Line
  /** Half its width. */
  wide: Line
  low: number
  wheels: readonly number[]
  r: number
  /** The glass: height, its end at the back, at the front and half a width. */
  cabin: readonly (readonly [y: number, z0: number, z1: number, w: number])[]
  /** The roof has the second colour. */
  twoTone?: boolean
  /** Fins with rockets for tail lamps. */
  fins?: boolean
  /** A bed behind the cabin, from here to there. */
  bed?: readonly [number, number]
  /** Round lamps of this size, this high and this far apart. */
  lamps: readonly [r: number, y: number, x: number]
  /** No grille: its engine is at the back. */
  plain?: boolean
  /** Surfboards on the roof. */
  rack?: boolean
}

const SHAPES: Record<CarLook, Shape> = {
  sedan: {
    top: [
      [-2.1, 0.72],
      [-1.98, 0.92],
      [-1.5, 1],
      [0.9, 0.99],
      [1.5, 0.9],
      [1.98, 0.76],
      [2.12, 0.6],
    ],
    wide: [
      [-2.1, 0.68],
      [-1.9, 0.81],
      [-1, 0.87],
      [1, 0.87],
      [1.85, 0.79],
      [2.12, 0.62],
    ],
    low: 0.27,
    wheels: [-1.28, 1.3],
    r: 0.34,
    cabin: [
      [0.96, -1.52, 1.06, 0.78],
      [1.16, -1.36, 0.8, 0.74],
      [1.38, -1.08, 0.46, 0.67],
      [1.47, -0.9, 0.26, 0.6],
      [1.5, -0.6, 0, 0.4],
    ],
    lamps: [0.13, 0.63, 0.55],
  },
  van: {
    top: [
      [-2.16, 1.08],
      [-2.05, 1.16],
      [1.7, 1.16],
      [2, 1.06],
      [2.14, 0.8],
    ],
    wide: [
      [-2.16, 0.8],
      [-2, 0.88],
      [1.6, 0.88],
      [2, 0.8],
      [2.14, 0.66],
    ],
    low: 0.28,
    wheels: [-1.32, 1.28],
    r: 0.35,
    cabin: [
      [1.12, -2.1, 1.94, 0.86],
      [1.4, -2.09, 1.78, 0.84],
      [1.7, -2.04, 1.56, 0.8],
      [1.84, -1.95, 1.36, 0.74],
      [1.94, -1.7, 1, 0.56],
      [1.97, -1.3, 0.6, 0.3],
    ],
    twoTone: true,
    lamps: [0.16, 0.76, 0.52],
    rack: true,
  },
  pickup: {
    top: [
      [-2.24, 0.98],
      [-2.2, 1.06],
      [-0.6, 1.06],
      [1, 1.08],
      [1.7, 1.02],
      [2.1, 0.88],
      [2.2, 0.7],
    ],
    wide: [
      [-2.24, 0.82],
      [-2.1, 0.87],
      [1.4, 0.87],
      [2, 0.8],
      [2.2, 0.66],
    ],
    low: 0.33,
    wheels: [-1.38, 1.34],
    r: 0.38,
    cabin: [
      [1.05, -0.62, 1.06, 0.79],
      [1.3, -0.6, 0.86, 0.75],
      [1.58, -0.54, 0.62, 0.69],
      [1.7, -0.44, 0.44, 0.62],
      [1.74, -0.24, 0.2, 0.4],
    ],
    bed: [-2.12, -0.72],
    lamps: [0.14, 0.74, 0.58],
  },
  beetle: {
    top: [
      [-1.98, 0.52],
      [-1.86, 0.78],
      [-1.5, 0.98],
      [-0.9, 1.06],
      [0.7, 1.02],
      [1.2, 0.94],
      [1.62, 0.76],
      [1.86, 0.5],
    ],
    wide: [
      [-1.98, 0.42],
      [-1.75, 0.66],
      [-1.2, 0.76],
      [0.9, 0.76],
      [1.5, 0.62],
      [1.86, 0.36],
    ],
    low: 0.29,
    wheels: [-1.14, 1.16],
    r: 0.33,
    cabin: [
      [1, -1.34, 0.86, 0.72],
      [1.2, -1.12, 0.7, 0.68],
      [1.42, -0.8, 0.44, 0.6],
      [1.54, -0.56, 0.2, 0.5],
      [1.6, -0.34, -0.04, 0.3],
    ],
    lamps: [0.14, 0.68, 0.6],
    plain: true,
  },
  fifties: {
    top: [
      [-2.62, 0.72],
      [-2.5, 0.9],
      [-1.4, 0.98],
      [0.9, 0.98],
      [1.9, 0.94],
      [2.32, 0.84],
      [2.46, 0.62],
    ],
    wide: [
      [-2.62, 0.74],
      [-2.4, 0.88],
      [-1, 0.92],
      [1.4, 0.92],
      [2.2, 0.87],
      [2.46, 0.74],
    ],
    low: 0.28,
    wheels: [-1.5, 1.5],
    r: 0.35,
    cabin: [
      [0.95, -1.34, 0.92, 0.8],
      [1.14, -1.24, 0.78, 0.77],
      [1.36, -1, 0.5, 0.7],
      [1.44, -0.84, 0.3, 0.62],
      [1.48, -0.5, 0, 0.4],
    ],
    twoTone: true,
    fins: true,
    lamps: [0.115, 0.72, 0.64],
  },
}
export type CarLook = 'sedan' | 'van' | 'pickup' | 'beetle' | 'fifties'

/** Between its corners a line bends smoothly. */
function along(line: Line, z: number) {
  if (z <= line[0][0]) return line[0][1]
  for (let i = 0; i + 1 < line.length; i++) {
    const [z0, v0] = line[i]
    const [z1, v1] = line[i + 1]
    if (z > z1) continue
    const u = (z - z0) / (z1 - z0)
    const before = i ? (v1 - line[i - 1][1]) / (z1 - line[i - 1][0]) : null
    const after =
      i + 2 < line.length ? (line[i + 2][1] - v0) / (line[i + 2][0] - z0) : null
    const slope = (v1 - v0) / (z1 - z0)
    const [m0, m1] = [before ?? slope * 1.5, after ?? slope * 1.5].map(
      (m) => m * (z1 - z0),
    )
    const [a, b] = [u * u, u * u * u]
    return (
      v0 * (2 * b - 3 * a + 1) +
      m0 * (b - 2 * a + u) +
      v1 * (3 * a - 2 * b) +
      m1 * (b - a)
    )
  }
  return line[line.length - 1][1]
}

/** The right half of the body's cross-section, from the sill to the middle. */
const SECTION: readonly (readonly [x: number, y: number])[] = [
  [0.84, 0],
  [0.95, 0.06],
  [0.99, 0.26],
  [1, 0.5],
  [0.985, 0.7],
  [0.94, 0.86],
  [0.85, 0.95],
  [0.62, 1.0],
  [0.3, 1.025],
]
const ROUGH = [0, 2, 4, 6, 8]

function hull(b: Bag, s: Shape, level: number) {
  const z0 = s.top[0][0]
  const z1 = s.top[s.top.length - 1][0]
  const n = [26, 14, 8, 5][level]
  const half = level > 1 ? ROUGH.map((k) => SECTION[k]) : SECTION
  const ring = [
    ...half,
    ...half
      .slice()
      .reverse()
      .map(([x, y]) => [-x, y] as const),
  ]
  const rows: number[][] = []
  for (let j = 0; j <= n; j++) {
    // Closer together at both ends, where it bends.
    const u = 0.5 - 0.5 * Math.cos((j / n) * Math.PI)
    const z = z0 + (z1 - z0) * (u * 0.7 + (j / n) * 0.3)
    const top = along(s.top, z)
    const wide = along(s.wide, z)
    const end = Math.min(z - z0, z1 - z)
    // Bumpers tuck under.
    const low = s.low + 0.12 * clamp(1 - end / 0.35, 0, 1)
    rows.push(
      ring.map(([x, y]) =>
        b.vert(
          x * wide,
          low + (top - low) * y,
          z,
          WHITE,
          0.62 + 0.42 * Math.min(1, y * 1.6),
        ),
      ),
    )
  }
  for (let j = 0; j < n; j++)
    for (let k = 0; k + 1 < ring.length; k++)
      b.quad(rows[j][k], rows[j][k + 1], rows[j + 1][k], rows[j + 1][k + 1])
  for (const [row, z, back] of [
    [rows[0], z0, true],
    [rows[n], z1, false],
  ] as const) {
    const y = (s.low + 0.12 + along(s.top, z)) / 2
    const mid = b.vert(0, y, z + (back ? -0.03 : 0.03), WHITE, 0.95)
    for (let k = 0; k < ring.length; k++) {
      const m = (k + 1) % ring.length
      if (back) b.tri(mid, row[m], row[k])
      else b.tri(mid, row[k], row[m])
    }
  }
}

/** A ring round the cabin, by share of half its width and length. */
const ROUND: readonly (readonly [x: number, z: number, pillar: boolean])[] = [
  // Each entry begins a stretch: the windscreen first, then clockwise.
  [-0.76, 1, false],
  [0.76, 1, true],
  [0.93, 0.96, true],
  [1, 0.86, false],
  [1, 0.06, true],
  [1, -0.05, false],
  [1, -0.8, true],
  [0.93, -0.95, true],
  [0.74, -1, false],
  [-0.74, -1, true],
  [-0.93, -0.95, true],
  [-1, -0.8, false],
  [-1, -0.05, true],
  [-1, 0.06, false],
  [-1, 0.86, true],
  [-0.93, 0.96, true],
]

function cabin(b: Bag, s: Shape, level: number) {
  const n = ROUND.length
  const roof = s.twoTone ? 2 : 1
  const at = ([y, z0, z1, w]: Shape['cabin'][number], out = 0) =>
    ROUND.map(([x, z]) => {
      const mid = (z0 + z1) / 2
      return [x * (w + out), y, mid + z * ((z1 - z0) / 2 + out)] as const
    })
  const slices = level > 2 ? [s.cabin[0], s.cabin[2], s.cabin[4]] : s.cabin
  const glazed = level > 2 ? 1 : slices.length - 3
  const skin = (
    p: readonly (readonly [number, number, number])[],
    q: typeof p,
    pick: (k: number) => boolean,
    shade: number,
    c = WHITE,
  ) => {
    for (let k = 0; k < n; k++) {
      if (!pick(k)) continue
      const m = (k + 1) % n
      const v = [p[k], p[m], q[k], q[m]].map(([x, y, z]) =>
        b.vert(x, y, z, c, shade),
      )
      b.quad(v[0], v[1], v[2], v[3])
    }
  }
  for (let j = 0; j + 1 < slices.length; j++) {
    const [p, q] = [at(slices[j]), at(slices[j + 1])]
    if (j < glazed) {
      b.slot = 0
      b.kind = KIND.glass
      skin(p, q, () => true, 0.9 + 0.25 * j, GLASS)
      b.kind = KIND.gloss
      if (level > 1) continue
      // Pillars stand a finger's width before the glass.
      b.slot = roof
      skin(
        at(slices[j], 0.014),
        at(slices[j + 1], 0.014),
        (k) => ROUND[k][2],
        0.96,
      )
    } else {
      b.slot = roof
      skin(p, q, () => true, 1.02)
    }
  }
  b.slot = roof
  const last = at(slices[slices.length - 1])
  const mid = b.vert(
    0,
    slices[slices.length - 1][0] + 0.012,
    (last[0][2] + last[8][2]) / 2,
    WHITE,
    1.05,
  )
  const ring = last.map(([x, y, z]) => b.vert(x, y, z, WHITE, 1.05))
  ring.forEach((v, k) => b.tri(mid, v, ring[(k + 1) % n]))
}

function wheel(b: Bag, x: number, z: number, r: number, level: number) {
  const side = Math.sign(x)
  b.slot = 0
  b.crisp = true
  if (level > 1) {
    b.kind = KIND.rubber
    b.tube('#26262c', x - side * 0.1, r, z, r, x + side * 0.1, r, z, r, 8)
    b.kind = KIND.chrome
    if (level < 3)
      b.tube(
        CHROME,
        x + side * 0.1,
        r,
        z,
        r * 0.6,
        x + side * 0.12,
        r,
        z,
        r * 0.4,
        7,
      )
    b.crisp = false
    return
  }
  const from = b.corners
  const n = level ? 14 : 24
  const w = 0.1
  // Turned about the y axis first, then laid on its side.
  b.kind = KIND.rubber
  lathe(
    b,
    '#25262b',
    0,
    0,
    0,
    [
      [r * 0.6, -w],
      [r * 0.86, -w * 1.02],
      [r * 0.97, -w * 0.8],
      [r, -w * 0.45],
      [r, w * 0.45],
      [r * 0.97, w * 0.8],
      [r * 0.86, w * 1.02],
      [r * 0.66, w],
    ],
    n,
  )
  b.kind = KIND.plain
  // A white wall.
  lathe(
    b,
    '#f1ede2',
    0,
    0,
    0,
    [
      [r * 0.82, w * 1.05],
      [r * 0.67, w * 1.04],
      [r * 0.64, w * 0.7],
    ],
    n,
  )
  b.kind = KIND.chrome
  lathe(
    b,
    CHROME,
    0,
    0,
    0,
    [
      [r * 0.66, w * 0.72],
      [r * 0.6, w * 0.92],
      [r * 0.5, w * 0.78],
      [r * 0.34, w * 0.86],
      [r * 0.2, w * 1.16],
      [0.004, w * 1.28],
    ],
    n,
  )
  b.crisp = false
  const list = b.pos.raw
  for (let i = from * 3; i < b.corners * 3; i += 3) {
    const [px, py, pz] = [list[i], list[i + 1], list[i + 2]]
    list[i] = x + side * py
    list[i + 1] = r + px
    list[i + 2] = z - side * pz
  }
  // Their normals turned with them: find them anew from the faces.
  const nor = b.nor.raw
  for (let i = from * 4; i < b.corners * 4; i += 4) {
    const [a, c, d] = [nor[i], nor[i + 1], nor[i + 2]]
    nor[i] = side * c
    nor[i + 1] = a
    nor[i + 2] = -side * d
  }
}

function draw(b: Bag, s: Shape, level: number) {
  const z0 = s.top[0][0]
  const z1 = s.top[s.top.length - 1][0]
  b.crease = 40
  b.kind = KIND.gloss
  b.slot = 1
  hull(b, s, level)
  cabin(b, s, level)
  const flank = (z: number) => along(s.wide, z)
  for (const z of s.wheels)
    for (const side of [-1, 1]) {
      const x = flank(z)
      wheel(b, side * (x - 0.055), z, s.r, level)
      if (level > 2) continue
      // The dark of the arch, and a lip round it.
      b.slot = 0
      b.kind = KIND.plain
      const n = [18, 12, 8][level]
      const R = s.r * 1.2
      const arch = Array.from({ length: n + 1 }, (_, k) => {
        const a = (k / n) * Math.PI * 1.1 - Math.PI * 0.05
        return [
          Math.cos(a) * R,
          Math.max(s.low, s.r + Math.sin(a) * R),
        ] as const
      })
      const mid = b.vert(side * (x + 0.006), s.r, z, DARK)
      const rim = arch.map(([dz, y]) =>
        b.vert(side * (flank(z + dz) + 0.006), y, z + dz, DARK),
      )
      for (let k = 0; k < n; k++) b.both(mid, rim[k], rim[k + 1])
      if (level > 1) continue
      b.kind = KIND.gloss
      b.slot = 1
      pipe(
        b,
        WHITE,
        arch.map(
          ([dz, y]) => [side * (flank(z + dz) + 0.002), y, z + dz] as const,
        ),
        0.026,
        6,
      )
    }
  if (s.bed) {
    const [from, to] = s.bed
    const y = along(s.top, (from + to) / 2)
    b.slot = 0
    b.kind = KIND.planks
    b.box('#4a4038', 0, y + 0.004, (from + to) / 2, 1.42, 0.05, to - from)
    b.kind = KIND.gloss
    b.slot = 1
    if (level < 3)
      for (const x of [-0.76, 0.76])
        b.box(WHITE, x, y + 0.07, (from + to) / 2, 0.1, 0.16, to - from + 0.1)
    if (level < 3) b.box(WHITE, 0, y + 0.07, from - 0.02, 1.6, 0.16, 0.08)
  }
  if (s.fins)
    for (const side of [-1, 1]) {
      const at = (u: number, out: number) => {
        const z = z0 + 0.06 + u * 1.5
        const lift = 0.34 * (1 - u) ** 1.6
        const y = along(s.top, z) - 0.05
        return [
          b.vert(side * (flank(z) * 0.93 + out), y - 0.06, z, WHITE),
          b.vert(
            side * (flank(z) * 0.95 + out * 0.3),
            y + lift,
            z - lift * 0.5,
            WHITE,
            1.06,
          ),
        ]
      }
      const steps = level > 1 ? 2 : 6
      for (let k = 0; k < steps; k++) {
        const [p, q] = [k / steps, (k + 1) / steps]
        for (const out of [-0.05, 0.05]) {
          const [a, c] = [at(p, out), at(q, out)]
          b.both(a[0], c[0], c[1])
          b.both(a[0], c[1], a[1])
        }
        if (level > 1) continue
        const [l, r] = [at(p, -0.05), at(p, 0.05)]
        const [l1, r1] = [at(q, -0.05), at(q, 0.05)]
        b.both(l[1], r[1], r1[1])
        b.both(l[1], r1[1], l1[1])
      }
    }

  // Lamps shine a little, so that they show at night.
  b.slot = 0
  const [lr, ly, lx] = s.lamps
  // They sit where the nose is broad and high enough for them.
  let z = z1
  while (
    z > 0 &&
    (flank(z) < lx + lr * 0.45 || along(s.top, z) < ly + lr * 0.2)
  )
    z -= 0.02
  for (const side of [-1, 1]) {
    b.glow = 0.5
    b.kind = KIND.glass
    ball(
      b,
      '#fff8dc',
      side * lx,
      ly,
      z,
      lr,
      undefined,
      level > 1 ? 6 : 14,
      level > 1 ? 4 : 8,
    )
    b.glow = 0
    b.kind = KIND.chrome
    if (level < 2)
      pipe(
        b,
        CHROME,
        Array.from({ length: 17 }, (_, k) => {
          const a = (k / 16) * Math.PI * 2
          return [
            side * lx + Math.cos(a) * lr,
            ly + Math.sin(a) * lr,
            z + lr * 0.4,
          ] as const
        }),
        0.022,
        6,
      )
    b.glow = 0.4
    b.kind = KIND.glass
    if (s.fins) {
      ball(
        b,
        '#ff3b2a',
        side * flank(z0) * 0.95,
        0.98,
        z0 - 0.02,
        0.055,
        0.075,
        8,
        5,
      )
      ball(
        b,
        '#ff3b2a',
        side * flank(z0) * 0.95,
        0.82,
        z0 - 0.02,
        0.055,
        0.07,
        8,
        5,
      )
    } else
      ball(
        b,
        '#ff3b2a',
        side * flank(z0) * 0.82,
        along(s.top, z0) - 0.06,
        z0 + 0.02,
        0.085,
        0.11,
        8,
        5,
      )
    b.glow = 0
  }
  if (level > 1) {
    if (level > 2) {
      b.slot = 0
      return
    }
    b.kind = KIND.chrome
    b.box(CHROME, 0, s.low + 0.12, z1 + 0.02, flank(z1) * 2.1, 0.1, 0.09)
    b.box(CHROME, 0, s.low + 0.12, z0 - 0.02, flank(z0) * 2.1, 0.1, 0.09)
    return
  }

  // Bumpers wrap round the corners.
  b.kind = KIND.chrome
  for (const [z, way] of [
    [z1, 1],
    [z0, -1],
  ] as const) {
    const w = flank(z - way * 0.2) + 0.03
    const y = s.low + 0.14
    pipe(
      b,
      CHROME,
      [
        [-w, y, z - way * 0.32],
        [-w * 0.94, y, z - way * 0.02],
        [-w * 0.55, y, z + way * 0.075],
        [0, y, z + way * 0.095],
        [w * 0.55, y, z + way * 0.075],
        [w * 0.94, y, z - way * 0.02],
        [w, y, z - way * 0.32],
      ],
      0.05,
      8,
    )
    for (const x of [-0.3, 0.3])
      ball(b, CHROME, x, y + 0.02, z + way * 0.12, 0.05, 0.09, 8, 6)
    b.kind = KIND.plain
    b.box('#fdf6e0', 0, y + 0.16, z + way * 0.045, 0.34, 0.13, 0.02)
    b.box('#35507e', 0, y + 0.16, z + way * 0.056, 0.24, 0.05, 0.01)
    b.kind = KIND.chrome
  }
  if (!s.plain) {
    // A grille, with a badge above.
    b.kind = KIND.plain
    b.box(DARK, 0, ly - 0.02, z1 + 0.02, lx * 1.24, lr * 1.3, 0.05)
    b.kind = KIND.chrome
    for (let k = 0; k < 4; k++)
      b.box(
        CHROME,
        0,
        ly - 0.02 + (k - 1.5) * lr * 0.36,
        z1 + 0.05,
        lx * 1.3,
        0.016,
        0.02,
      )
    ball(b, CHROME, 0, ly + lr * 0.95, z1 - 0.01, 0.04, undefined, 8, 6)
  }

  // Doors, handles, mirrors, wipers and trim along the side.
  const [, back, front] = s.cabin[0]
  const beltY = s.cabin[0][0]
  for (const side of [-1, 1]) {
    const seam = (z: number, y0: number, y1: number) => {
      const steps = 5
      const at = (u: number, dz: number) => {
        const y = y0 + (y1 - y0) * u
        const top = along(s.top, z)
        const f = clamp((y - s.low) / (top - s.low), 0, 1)
        let x = 1
        for (let k = 0; k + 1 < SECTION.length; k++)
          if (f >= SECTION[k][1] && f <= SECTION[k + 1][1]) {
            const [p, q] = [SECTION[k], SECTION[k + 1]]
            x = p[0] + ((q[0] - p[0]) * (f - p[1])) / (q[1] - p[1])
            break
          }
        return b.vert(side * (x * flank(z) + 0.003), y, z + dz, DARK, 1.6)
      }
      for (let k = 0; k < steps; k++) {
        const [u, v] = [k / steps, (k + 1) / steps]
        const q = [at(u, -0.006), at(u, 0.006), at(v, -0.006), at(v, 0.006)]
        b.both(q[0], q[1], q[3])
        b.both(q[0], q[3], q[2])
      }
    }
    b.kind = KIND.plain
    const mid = (back + front) / 2
    for (const z of [front - 0.12, mid + 0.02, ...(s.bed ? [] : [back + 0.5])])
      seam(z, s.low + 0.1, beltY - 0.04)
    b.kind = KIND.chrome
    for (const z of [mid + 0.2, ...(s.bed ? [] : [back + 0.68])])
      b.box(
        CHROME,
        side * (flank(z) + 0.012),
        beltY - 0.17,
        z,
        0.03,
        0.03,
        0.15,
      )
    // A strip from lamp to lamp.
    pipe(
      b,
      CHROME,
      Array.from({ length: 9 }, (_, k) => {
        const z = z0 + 0.25 + ((z1 - z0 - 0.5) * k) / 8
        return [side * (flank(z) + 0.004), s.low + 0.32, z] as const
      }),
      0.013,
      5,
    )
    pipe(
      b,
      CHROME,
      [
        [side * (flank(front) - 0.08), beltY + 0.02, front - 0.22],
        [side * (flank(front) + 0.1), beltY + 0.1, front - 0.2],
      ],
      0.014,
      5,
    )
    ball(
      b,
      CHROME,
      side * (flank(front) + 0.13),
      beltY + 0.12,
      front - 0.2,
      0.07,
      0.055,
      9,
      6,
    )
    b.kind = KIND.plain
    b.tube(
      DARK,
      side * 0.12,
      beltY + 0.05,
      front - 0.03,
      0.009,
      side * 0.5,
      beltY + 0.2,
      front - 0.2,
      0.007,
      4,
    )
  }
  b.kind = KIND.gloss
  if (s.rack) {
    b.slot = 0
    const y = s.cabin[s.cabin.length - 1][0]
    b.kind = KIND.steel
    for (const z of [-1.4, 0.3])
      pipe(
        b,
        '#59606e',
        [
          [-0.7, y - 0.12, z],
          [-0.66, y + 0.06, z],
          [0.66, y + 0.06, z],
          [0.7, y - 0.12, z],
        ],
        0.02,
        6,
      )
    b.kind = KIND.gloss
    for (const [x, c, d] of [
      [-0.3, '#ff8a4a', '#fff4dc'],
      [0.28, '#fff4dc', '#2fa8a0'],
    ] as const) {
      const from = b.corners
      ball(b, c, 0, 0, 0, 1, undefined, 18, 8)
      const list = b.pos.raw
      const nor = b.nor.raw
      const col = b.col.raw
      const stripe = ink(d)
      for (let i = from; i < b.corners; i++) {
        const [px, py, pz] = [list[i * 3], list[i * 3 + 1], list[i * 3 + 2]]
        // Pointed at the nose, broad at the tail.
        const w = 0.24 * (1 - 0.25 * pz)
        list[i * 3] = x + px * w
        list[i * 3 + 1] = y + 0.1 + py * 0.035 + 0.12 * Math.max(0, pz) ** 3
        list[i * 3 + 2] = -0.55 + pz * 1.25
        nor[i * 4] = Math.round(nor[i * 4] * 0.3)
        nor[i * 4 + 2] = Math.round(nor[i * 4 + 2] * 0.1)
        if (Math.abs(px) < 0.24) {
          col[i * 3] = stripe.r
          col[i * 3 + 1] = stripe.g
          col[i * 3 + 2] = stripe.b
        }
      }
    }
  }
}

const REACH = [15, 44, 110, Infinity]

const model = (key: string, s: Shape): Model => ({
  key,
  size: 2.4,
  hues: ['#e5533d', '#fff6e6', '#ffffff', '#ffffff'],
  reach: REACH,
  draw(b, level) {
    draw(b, s, level)
    b.slot = 0
    b.kind = KIND.plain
    b.crease = undefined
  },
})

export const CARS = {
  sedan: model('sedan', SHAPES.sedan),
  van: model('van', SHAPES.van),
  pickup: model('pickup', SHAPES.pickup),
  beetle: model('beetle', SHAPES.beetle),
  fifties: model('fifties', SHAPES.fifties),
}

/** A parked car, about 4 m long, nose toward +z. */
export function car(
  b: Bag,
  _far: boolean,
  color: string,
  look: CarLook = 'sedan',
  second = '#fff6e6',
) {
  b.stamp(CARS[look], { hues: [color, second] })
}
