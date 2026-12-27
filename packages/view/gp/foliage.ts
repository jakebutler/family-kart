import * as T from 'three'
import type { Model } from './clones'
import { type Bag, clamp, grow, hash, ink, KIND } from './mesh'
import { ball, lathe, pipe } from './shapes'

/**
 * Trees, bushes and flowers with leaves of their own. Each is a model for
 * `b.stamp`: see clones.ts. Hue 1 is the shade of the leaves deep inside and
 * hue 2 the one on top, where the sun is. Hue 3 is bark, hue 4 fruit or bloom.
 */

const WHITE = ink('#ffffff')
const UP = new T.Vector3(0, 1, 0)

/** A round part of a crown: its middle and how far it reaches each way. */
export type Blob = readonly [
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
]

type Leaves = {
  /** Metres from the stalk to the tip. */
  long: number
  /** Width against length. */
  wide: number
  /** Leaves on one twig. */
  fan: number
  /** Twigs on each square metre of the crown. */
  dense: number
  /** 0 stands out like a star, 1 hangs. */
  droop?: number
  /** 0 lies flat on the crown, 1 points away from it. */
  out?: number
  /** Leaves are petals of a bloom: they show their face. */
  bloom?: boolean
  /** How far wind moves them. */
  sway?: number
  /** How light it is between the leaves, 0 to 1. */
  core?: number
}

/** Share of the twigs at each level, and leaves that each of them loses. */
const SHARE = [1, 0.62, 0.24, 0.045]
const LESS = [0, 2, 2, 3]
/** How much longer the leaves are that are left. */
const GROW = [1, 1.22, 1.68, 2.5]

const tint = new T.Color()
const n0 = new T.Vector3()
const d0 = new T.Vector3()
const s0 = new T.Vector3()
const f0 = new T.Vector3()
const t0 = new T.Vector3()
const u0 = new T.Vector3()
const p0 = new T.Vector3()
const l0 = new T.Vector3()

/** How deep a place is in a blob: 1 on its skin, less inside. */
const depth = (b: Blob, x: number, y: number, z: number) =>
  Math.hypot((x - b[0]) / b[3], (y - b[1]) / b[4], (z - b[2]) / b[5])

/**
 * One leaf from `p` along `d`, folded along its rib, facing `n` if it can.
 * `soft` is the normal of the crown there, which leaves share for the light.
 */
function leaf(
  b: Bag,
  p: T.Vector3,
  d: T.Vector3,
  n: T.Vector3,
  soft: T.Vector3,
  long: number,
  wide: number,
  shade: number,
  gloss = 0.45,
  c = WHITE,
) {
  s0.crossVectors(d, n)
  if (s0.lengthSq() < 1e-6) s0.set(1, 0, 0)
  s0.normalize()
  f0.crossVectors(s0, d)
  const w = (long * wide) / 2
  const { sway } = b
  const at = (
    u: number,
    side: number,
    lift: number,
    dim: number,
    lean: number,
  ) => {
    l0.copy(soft)
      .addScaledVector(f0, gloss)
      .addScaledVector(s0, lean * gloss)
    return b.put(
      p.x + d.x * long * u + s0.x * side * w + f0.x * lift,
      p.y + d.y * long * u + s0.y * side * w + f0.y * lift,
      p.z + d.z * long * u + s0.z * side * w + f0.z * lift,
      l0.x,
      l0.y,
      l0.z,
      0,
      c,
      shade * dim,
    )
  }
  // Dark along the rib and light at its rim, so that each one reads.
  b.sway = sway * 0.8
  const root = at(0, 0, 0, 0.62, 0)
  b.sway = sway
  const left = at(0.46, -1, w * 0.36, 1.16, -0.5)
  const right = at(0.46, 1, w * 0.36, 1.1, 0.5)
  b.sway = sway * 1.25
  const tip = at(1, 0, -long * 0.12, 1.02, 0)
  b.both(root, tip, left)
  b.both(root, right, tip)
  b.sway = sway
}

/** The dark that shows between the leaves. From afar it is all there is. */
function core(
  b: Bag,
  level: number,
  blobs: readonly Blob[],
  { sway = 0.09, core: light = 0.55 }: Leaves,
  seed: number,
  slot: number,
  middle: T.Vector3,
  low: number,
  top: number,
) {
  const far = level > 2
  const lite = b.lite && level > 2
  const sides = lite ? 6 : [13, 10, 9, 7][level]
  const rows = lite ? 3 : [8, 7, 6, 4][level]
  const shrink = far ? 1.02 : level > 1 ? 0.95 : level ? 0.88 : 0.84
  for (const [i, blob] of blobs.entries()) {
    const [x, y, z, rx, ry, rz] = blob
    const ring: number[][] = []
    const deep: boolean[][] = []
    for (let j = 0; j <= rows; j++) {
      const a = (j / rows - 0.5) * Math.PI
      ring.push([])
      deep.push([])
      for (let k = 0; k < (j % rows ? sides : 1); k++) {
        const c = ((k + (j % 2) / 2) / sides) * Math.PI * 2 + i
        n0.set(
          Math.cos(a) * Math.cos(c),
          Math.sin(a),
          Math.cos(a) * Math.sin(c),
        )
        const own = hash(seed + i * 37 + j * 11 + k * 3)
        const bump = shrink * (level ? 0.84 + 0.26 * own : 0.9 + 0.2 * own)
        const px = x + n0.x * rx * bump
        const py = y + n0.y * ry * bump
        const pz = z + n0.z * rz * bump
        deep[j].push(
          blobs.some((q, m) => m !== i && depth(q, px, py, pz) < shrink * 0.86),
        )
        const lit = clamp(0.5 + 0.5 * n0.y, 0, 1)
        const h = (py - low) / (top - low)
        b.slot = slot + [0.1, 0.2, 0.34, 0.68][level] * lit * (level ? h : 1)
        b.sway = sway * 0.7
        t0.set(px, py, pz).sub(middle).normalize()
        ring[j].push(
          b.put(
            px,
            py,
            pz,
            n0.x / rx + t0.x * 0.4,
            n0.y / ry + t0.y * 0.4,
            n0.z / rz + t0.z * 0.4,
            0,
            WHITE,
            (level ? 0.62 + 0.6 * own : 1) *
              (far
                ? 0.66 + 0.42 * lit * (0.6 + 0.4 * h)
                : light * (0.62 + 0.5 * lit * (0.4 + 0.6 * h))),
          ),
        )
      }
    }
    type Spot = [row: number, side: number]
    const face = (p: Spot, q: Spot, r: Spot) => {
      if (deep[p[0]][p[1]] && deep[q[0]][q[1]] && deep[r[0]][r[1]]) return
      b.both(ring[p[0]][p[1]], ring[q[0]][q[1]], ring[r[0]][r[1]])
    }
    for (let j = 0; j < rows; j++)
      for (let k = 0; k < sides; k++) {
        const m = (k + 1) % sides
        if (j === 0) face([0, 0], [1, k], [1, m])
        else if (j === rows - 1) face([j, m], [j, k], [rows, 0])
        else if (j % 2) {
          // Every other ring is turned by half a step.
          face([j, k], [j + 1, k], [j + 1, m])
          face([j, k], [j + 1, m], [j, m])
        } else {
          face([j, k], [j + 1, k], [j, m])
          face([j, m], [j + 1, k], [j + 1, m])
        }
      }
  }
}

/** Twigs with leaves all over some blobs, and the dark that shows between. */
export function crown(
  b: Bag,
  level: number,
  blobs: readonly Blob[],
  o: Leaves,
  seed = 1,
  /** Paints the leaves with this of the clone's hues and the next. */
  slot = 1,
) {
  const { droop = 0.25, out = 0.55, sway = 0.09 } = o
  const middle = new T.Vector3()
  let weight = 0
  let low = Infinity
  let top = -Infinity
  for (const [x, y, z, rx, ry, rz] of blobs) {
    const w = rx * ry * rz
    middle.addScaledVector(t0.set(x, y, z), w)
    weight += w
    low = Math.min(low, y - ry)
    top = Math.max(top, y + ry)
  }
  middle.multiplyScalar(1 / weight)
  // The dark has the blades of a lawn, and no shine.
  b.kind = KIND.leaf
  const cloak = b.phase
  if (o.core !== 0 || level > 2)
    core(b, level, blobs, o, seed, slot, middle, low, top)
  b.kind = KIND.foliage
  // Twigs, the same ones at every level, only fewer.
  const fan = Math.max(2, o.fan - LESS[level])
  const lite = b.lite && level > 2
  const grow = GROW[level] * (lite ? 1.3 : 1)
  const long = o.long * grow
  // Long ones start deeper, so that the crown keeps its size.
  const sink = -o.long * (0.3 + 0.3 * (grow - 1))
  const across = new T.Vector3()
  const along = new T.Vector3()
  const away = new T.Vector3()
  const soft = new T.Vector3()
  for (const [i, blob] of blobs.entries()) {
    const [x, y, z, rx, ry, rz] = blob
    const p = 1.6
    const mean = ((rx * ry) ** p + (rx * rz) ** p + (ry * rz) ** p) / 3
    const many = Math.ceil(4 * Math.PI * mean ** (1 / p) * o.dense)
    const some = Math.ceil(many * SHARE[level] * (lite ? 0.4 : 1))
    for (let q = 0; q < some; q++) {
      const v = seed * 13.7 + i * 71.3 + q
      const h = 1 - (2 * (q + 0.5)) / some
      const a = q * 2.399963 + i * 1.7 + (hash(v) - 0.5) * 0.5
      const w = Math.sqrt(1 - h * h)
      n0.set(Math.cos(a) * w, h, Math.sin(a) * w)
      const skin = 0.84 + 0.2 * hash(v * 1.9)
      p0.set(x + n0.x * rx * skin, y + n0.y * ry * skin, z + n0.z * rz * skin)
      const { x: px, y: py, z: pz } = p0
      if (blobs.some((c, m) => m !== i && depth(c, px, py, pz) < 0.88)) continue
      away.set(n0.x / rx, n0.y / ry, n0.z / rz).normalize()
      t0.copy(p0).sub(middle).normalize()
      soft.copy(away).multiplyScalar(0.62).addScaledVector(t0, 0.42).normalize()
      // Two directions across the crown.
      u0.set(1, 0, 0)
      across.crossVectors(Math.abs(away.y) > 0.9 ? u0 : UP, away).normalize()
      along.crossVectors(away, across)
      const up = (py - low) / (top - low)
      const bright =
        (0.68 + 0.36 * ((skin - 0.84) / 0.2)) *
        (0.74 + 0.3 * clamp(0.5 + 0.5 * soft.y, 0, 1)) *
        (0.84 + 0.16 * up)
      b.phase = (cloak + hash(Math.floor(a * 2) + i * 5)) % 1
      b.sway = sway
      const spin = hash(v * 3.1) * 6.28
      for (let k = 0; k < fan; k++) {
        // They follow each other up the twig, and the last ones stand up.
        const up = k / fan
        const e = spin + k * 2.4 + 0.5 * hash(v + k * 1.9)
        const lift = out * (o.bloom ? 0.4 : 0.25 + 1.5 * up)
        d0.copy(across)
          .multiplyScalar(Math.cos(e))
          .addScaledVector(along, Math.sin(e))
          .addScaledVector(away, lift)
        d0.y -= droop
        d0.normalize()
        const own = hash(v * 1.3 + k * 2.7)
        // No two twigs are quite the same green, and a few leaves have turned.
        const warm = (hash(v * 5.7) - 0.4) * 0.22 + (own > 0.93 ? 0.24 : 0)
        tint.setRGB(1 + warm, 1 + warm * 0.25, 1 - Math.abs(warm) * 0.7)
        const sun = 0.5 * clamp(soft.y, 0, 1) + 0.42 * own * (0.5 + up * 0.5)
        b.slot = slot + clamp(0.06 + sun, 0, 0.98)
        leaf(
          b,
          u0
            .set(px, py, pz)
            .addScaledVector(away, sink + (o.bloom ? 0 : 0.5 * up * o.long)),
          d0,
          away,
          soft,
          long * (0.72 + 0.46 * own),
          o.wide,
          bright * (0.92 + 0.16 * own),
          o.bloom ? 0.2 : 0.45,
          o.bloom ? WHITE : tint,
        )
      }
    }
  }
  b.slot = 0
  b.sway = 0
  b.phase = cloak
  b.kind = KIND.plain
}

type Place = readonly [number, number, number]

/** Bark along a path, with a flare at its foot. */
export function trunk(
  b: Bag,
  level: number,
  path: readonly Place[],
  r: number,
  tip: number,
  kind: number = KIND.bark,
) {
  b.kind = kind
  b.slot = 3
  if (level > 2) {
    const [p, q] = [path[0], path[path.length - 1]]
    b.tube(WHITE, ...p, r * 1.2, ...q, Math.max(tip, r * 0.5), 4, false)
    b.slot = 0
    b.kind = KIND.plain
    return
  }
  const flare = path[0][1] < 0 ? 0.5 : 0
  pipe(
    b,
    WHITE,
    path,
    (u) => r + (tip - r) * u + r * flare * Math.max(0, 1 - u * 6) ** 2,
    level ? 5 : 8,
  )
  b.slot = 0
  b.kind = KIND.plain
}

/** Places on the outside of a crown: for fruit, or for blossoms. */
function hung(
  blobs: readonly Blob[],
  many: number,
  r: number,
  seed: number,
  each: (x: number, y: number, z: number, r: number, k: number) => void,
) {
  for (let q = 0, k = 0; q < many * 3 && k < many; q++) {
    const i = q % blobs.length
    const [x, y, z, rx, ry, rz] = blobs[i]
    const h = 0.75 - 1.35 * ((q * 0.618034 + seed * 0.37) % 1)
    const a = seed + q * 2.399963 + i * 1.3
    const w = Math.sqrt(1 - h * h)
    const px = x + Math.cos(a) * w * rx * 0.99
    const py = y + h * ry * 0.99
    const pz = z + Math.sin(a) * w * rz * 0.99
    if (blobs.some((c, m) => m !== i && depth(c, px, py, pz) < 0.97)) continue
    each(px, py, pz, r * (0.88 + 0.24 * hash(q)), k++)
  }
}

/** Fruit that shines a little, so that it reads at speed. */
export function fruit(
  b: Bag,
  level: number,
  blobs: readonly Blob[],
  many: number,
  r: number,
  seed: number,
) {
  const some = Math.ceil(many * [1, 1, 0.55, 0.3][level])
  const fat = r * [1, 1.1, 1.45, 2][level]
  const sides = [10, 7, 6, 4][level]
  const rows = [7, 5, 4, 2][level]
  b.sway = 0.06
  b.slot = 4
  b.kind = level ? KIND.plain : KIND.peel
  b.glow = 0.12
  hung(blobs, some, fat, seed, (x, y, z, r, k) => {
    ball(b, WHITE, x, y, z, r, r * 0.96, sides, rows)
    // They grow in twos and threes.
    if (level < 2 && k % 3 === 0)
      ball(
        b,
        WHITE,
        x + r * 1.3,
        y - r * 0.7,
        z + r * 0.6,
        r * 0.9,
        undefined,
        7,
        5,
      )
  })
  b.glow = 0
  b.slot = 0
  b.sway = 0
  b.kind = KIND.plain
}

/** Small white stars between the leaves. */
export function stars(
  b: Bag,
  level: number,
  blobs: readonly Blob[],
  many: number,
  r: number,
  color = '#fffaf0',
) {
  if (level > 2) return
  const c = ink(color)
  b.kind = KIND.plain
  b.sway = 0.06
  b.glow = 0.04
  const petals = level ? 3 : 5
  const [across, along, face] = [0, 1, 2].map(() => new T.Vector3())
  const some = Math.ceil(many * [1, 0.7, 0.4][level])
  hung(blobs, some, r * [1, 1.3, 2][level], 41, (x, y, z, r) => {
    face.set(x, y - blobs[0][1], z).normalize()
    across.crossVectors(UP, face).normalize()
    along.crossVectors(face, across)
    p0.set(x, y, z).addScaledVector(face, r * 1.3)
    for (let k = 0; k < petals; k++) {
      const a = (k / petals) * Math.PI * 2
      d0.copy(across)
        .multiplyScalar(Math.cos(a))
        .addScaledVector(along, Math.sin(a))
        .addScaledVector(face, 0.35)
        .normalize()
      s0.crossVectors(d0, face).normalize()
      const at = (u: number, w: number, dim: number) =>
        b.put(
          p0.x + (d0.x * u + s0.x * w) * r,
          p0.y + (d0.y * u + s0.y * w) * r,
          p0.z + (d0.z * u + s0.z * w) * r,
          face.x,
          face.y,
          face.z,
          0,
          c,
          dim,
        )
      const [p, q] = [at(0, 0, 0.8), at(0.7, -0.36, 1)]
      const [s, t] = [at(1.05, 0, 1), at(0.7, 0.36, 1)]
      b.both(p, s, q)
      b.both(p, t, s)
    }
  })
  b.glow = 0
  b.sway = 0
}

const REACH = [24, 62, 150, Infinity]

const tree = (
  key: string,
  size: number,
  hues: readonly string[],
  draw: Model['draw'],
  reach: readonly number[] = REACH,
): Model => ({ key, size, hues, draw, reach, wild: true })

// ---- Orchard ----------------------------------------------------------------

const scaled = (blobs: readonly Blob[], k: number) =>
  blobs.map((b) => b.map((v) => v * k) as unknown as Blob)

const DOME = scaled(
  [
    [0, 0.47, 0, 0.42, 0.42, 0.42],
    [0.2, 0.34, 0.1, 0.27, 0.27, 0.27],
    [-0.17, 0.36, 0.16, 0.28, 0.29, 0.28],
    [-0.05, 0.33, -0.22, 0.28, 0.27, 0.27],
    [0.1, 0.68, 0.06, 0.27, 0.25, 0.27],
  ],
  4.6,
)

/**
 * An orange tree 4.6 m tall: a dark, glossy dome down to the ground, heavy
 * with fruit. `bloom` has white blossoms too.
 */
const citrus = (bloom: boolean) =>
  tree(
    bloom ? 'orange in bloom' : 'orange',
    5,
    ['#1c5a2a', '#5aa63e', '#e9e2d2', '#ff8a1e'],
    (b, level) => {
      trunk(
        b,
        level,
        [
          [0, -0.4, 0],
          [0.03, 0.5, 0],
          [0, 1.5, 0.05],
        ],
        0.2,
        0.15,
      )
      crown(
        b,
        level,
        level > 2 ? scaled([[0, 0.46, 0, 0.45, 0.45, 0.45]], 4.6) : DOME,
        // Karts pass right below, so the nearest ones have leaves of true size.
        level
          ? {
              long: 0.44,
              wide: 0.5,
              fan: 6,
              dense: 4.6,
              droop: 0.3,
              sway: 0.05,
            }
          : {
              long: 0.22,
              wide: 0.55,
              fan: 7,
              dense: 12.5,
              droop: 0.3,
              sway: 0.05,
            },
        3,
      )
      fruit(b, level, DOME, 26, 0.17, 7)
      if (bloom) stars(b, level, DOME, 60, 0.2)
    },
  )

/** An old olive tree 5.4 m tall: silver clouds on a twisted trunk. */
const olive = tree(
  'olive',
  5.4,
  ['#5d7350', '#b9c8a2', '#8d7a68', '#4d4a5a'],
  (b, level) => {
    const blobs: Blob[] = [
      [0.7, 4, 0.3, 1.35, 0.95, 1.2],
      [-0.95, 3.7, 0.5, 1.2, 0.85, 1.1],
      [0, 4.5, -0.6, 1.2, 0.85, 1.15],
      [-0.4, 3.4, -1.1, 0.95, 0.7, 0.9],
      [1.2, 3.3, -0.7, 0.9, 0.7, 0.9],
    ]
    for (const [x, z, s] of [
      [0.75, 0.3, 1],
      [-0.9, 0.35, -1],
      [0.05, -0.7, 1],
    ])
      trunk(
        b,
        level,
        [
          [x * 0.08, -0.5, z * 0.1],
          [x * 0.3 + 0.16 * s, 0.9, z * 0.2 - 0.14 * s],
          [x * 0.42 - 0.1 * s, 1.8, z * 0.6 + 0.1 * s],
          [x, 3.3, z],
        ],
        0.3,
        0.1,
      )
    crown(
      b,
      level,
      level > 2
        ? [
            [0.5, 3.95, 0, 1.6, 1.05, 1.5],
            [-0.9, 3.7, 0, 1.3, 0.9, 1.4],
          ]
        : blobs,
      {
        long: 0.42,
        wide: 0.24,
        fan: 7,
        dense: 5,
        droop: 0.15,
        out: 0.8,
        core: 0.62,
      },
      5,
    )
  },
)

// ---- Broad crowns -----------------------------------------------------------

/** Lobes round a middle one, for a crown `r` metres wide at height `y`. */
function lobes(n: number, y: number, r: number, flat: number, seed: number) {
  const out: Blob[] = [
    [0, y + r * 0.16, 0, r * 0.78, r * 0.72 * flat, r * 0.78],
  ]
  for (let i = 0; i < n; i++) {
    const a = seed + (i / n) * Math.PI * 2 + (hash(seed + i) - 0.5) * 0.5
    const low = i % 2
    const d = r * (low ? 0.62 : 0.5)
    const q = r * (0.42 + 0.14 * hash(seed + i * 3))
    out.push([
      Math.cos(a) * d,
      y + r * flat * (low ? -0.22 : 0.34),
      Math.sin(a) * d,
      q,
      q * (0.62 + 0.3 * flat),
      q,
    ])
  }
  return out
}

/** A tree 8 m tall with a round crown on limbs that fork. */
const broad = (
  key: string,
  hues: readonly string[],
  leaves: Leaves,
  {
    n = 8,
    flat = 1,
    wide = 2.9,
    fork = 2.7,
    seed = 2,
    r = 0.32,
    many = 0,
    size = 0.2,
  } = {},
) =>
  tree(key, 8.4, hues, (b, level) => {
    const y = 8 - wide * flat * 0.95
    const blobs = lobes(n, y, wide, flat, seed)
    trunk(
      b,
      level,
      [
        [0, -0.6, 0],
        [0.08, fork * 0.6, -0.05],
        [0, fork, 0],
        [0, y, 0],
      ],
      r,
      r * 0.45,
    )
    if (level < 2)
      for (const [i, [x, top, z]] of blobs.entries())
        if (i && (!level || i % 2 === 0))
          trunk(
            b,
            level,
            [
              [0, fork - 0.3, 0],
              [x * 0.4, fork + (top - fork) * 0.55, z * 0.4],
              [x * 0.85, top, z * 0.85],
            ],
            r * 0.55,
            r * 0.2,
          )
    const whole: Blob = [0, y + 0.1, 0, wide * 1.02, wide * 0.86 * flat, wide]
    crown(b, level, level > 2 ? [whole] : blobs, leaves, seed)
    if (many) fruit(b, level, blobs, many, size, seed)
  })

const oak = broad('oak', ['#2f6b34', '#8cc152', '#7a5136', '#8cc152'], {
  long: 0.37,
  wide: 0.6,
  fan: 7,
  dense: 5.2,
  droop: 0.2,
})
/** The same with small leaves, for trees that one drives right up to. */
const lime = broad(
  'lime',
  ['#2f6b34', '#8cc152', '#7a5136', '#8cc152'],
  {
    long: 0.2,
    wide: 0.66,
    fan: 6,
    dense: 21,
    droop: 0.3,
    out: 0.65,
    core: 0.88,
  },
  { seed: 4, n: 9 },
)
const fruited = broad(
  'fruit tree',
  ['#2f7a34', '#6cb44c', '#7a5136', '#ff9a2e'],
  { long: 0.38, wide: 0.52, fan: 6, dense: 4.8, droop: 0.3 },
  { many: 34, seed: 5 },
)
const maple = broad(
  'maple',
  ['#a83a22', '#ffb04a', '#6f5140', '#ffd75a'],
  { long: 0.42, wide: 0.76, fan: 6, dense: 4.6, droop: 0.45, sway: 0.11 },
  { n: 7, flat: 1.12, wide: 2.6, seed: 8, r: 0.26 },
)

/** A cherry in full bloom, 7 m tall. */
const cherry = tree(
  'cherry',
  7,
  ['#e8799f', '#ffe3ec', '#5b3a3a', '#8fbf6a'],
  (b, level) => {
    const blobs: Blob[] = [
      [0.2, 5.3, 0, 1.75, 1.05, 1.7],
      [1.7, 4.3, 0.5, 1.4, 0.95, 1.35],
      [-1.5, 4.5, 0.7, 1.45, 1, 1.4],
      [0.3, 4.4, -1.6, 1.4, 0.95, 1.35],
      [-0.2, 4, 1.8, 1.25, 0.8, 1.2],
      [-1.3, 3.9, -1.2, 1.1, 0.75, 1.1],
    ]
    trunk(
      b,
      level,
      [
        [0.1, -0.6, 0],
        [-0.12, 1, 0.1],
        [0.15, 2.4, 0],
        [0.15, level > 1 ? 4.4 : 2.5, 0],
      ],
      0.36,
      0.22,
    )
    if (level < 2)
      for (const [x, y, z] of blobs)
        trunk(
          b,
          level,
          [
            [0.12, 2.2, 0],
            [x * 0.55, y - 1.2, z * 0.55],
            [x * 0.9, y - 0.1, z * 0.9],
          ],
          0.2,
          0.06,
        )
    crown(
      b,
      level,
      level > 2
        ? [
            [0.2, 5, 0, 2.2, 1.35, 2.2],
            [0, 4, 0, 2.5, 0.9, 2.5],
          ]
        : blobs,
      {
        long: 0.34,
        wide: 0.86,
        fan: 5,
        dense: 7,
        droop: 0,
        out: 0.5,
        bloom: true,
        sway: 0.1,
        core: 0.74,
      },
      6,
    )
  },
)

/** Three white stems and small golden leaves, 9 m tall. */
const birch = tree(
  'birch',
  9,
  ['#d08f1e', '#ffe27a', '#f1ece0', '#4a4440'],
  (b, level) => {
    const blobs: Blob[] = []
    for (const [i, [x, z, k]] of [
      [0.9, 0.2, 1],
      [-0.6, 0.8, 0.88],
      [-0.4, -0.9, 0.78],
    ].entries()) {
      const h = 9 * k
      trunk(
        b,
        level,
        [
          [x * 0.15, -0.6, z * 0.15],
          [x * 0.5, h * 0.4, z * 0.5],
          [x, h * 0.9, z],
        ],
        0.16,
        0.05,
        KIND.plain,
      )
      // Dark scars on white bark.
      b.slot = 4
      for (let j = 0; !level && j < 7; j++) {
        const u = 0.1 + j * 0.075
        const [q, s] = [x * (0.15 + 0.85 * u), z * (0.15 + 0.85 * u)]
        const y = h * 0.9 * u
        b.tube(
          WHITE,
          q,
          y,
          s,
          0.158 - u * 0.08,
          q,
          y + 0.07,
          s,
          0.155 - u * 0.08,
          7,
          false,
        )
      }
      b.slot = 0
      if (level > 2) blobs.push([x, h * 0.72, z, 1.2, 2.2, 1.2])
      else
        for (let j = 0; j < 3; j++)
          blobs.push([
            x + (hash(i * 3 + j) - 0.5) * 0.9,
            h * (0.56 + j * 0.17),
            z + (hash(i * 5 + j) - 0.5) * 0.9,
            1.25 - j * 0.22,
            1.2 - j * 0.12,
            1.25 - j * 0.22,
          ])
    }
    crown(
      b,
      level,
      blobs,
      {
        long: 0.36,
        wide: 0.66,
        fan: 6,
        dense: 7,
        droop: 0.5,
        sway: 0.15,
        core: 0.66,
      },
      9,
    )
  },
)

/** Tall and ragged, with sickles that hang from a pale trunk: 12 m. */
const gum = tree(
  'eucalyptus',
  12.4,
  ['#567a62', '#a9c4a0', '#e4d8c4', '#c9a98c'],
  (b, level) => {
    const blobs: Blob[] = [
      [0.9, 6.4, 0.5, 1.5, 1.3, 1.4],
      [-1.1, 7.6, -0.4, 1.6, 1.4, 1.5],
      [0.7, 9.2, -0.9, 1.6, 1.4, 1.5],
      [-0.5, 9.4, 0.9, 1.4, 1.2, 1.4],
      [0.2, 11, 0, 1.4, 1.2, 1.4],
      [-1.3, 5.2, 0.8, 1, 0.8, 1],
    ]
    trunk(
      b,
      level,
      [
        [0, -0.6, 0],
        [0.2, 3.5, 0.1],
        [-0.1, 7, 0],
        [0.2, 10.4, 0],
      ],
      0.36,
      0.1,
    )
    if (level < 2)
      for (const [x, y, z] of blobs)
        trunk(
          b,
          level,
          [
            [0.05, y - 2, 0],
            [x * 0.5, y - 0.9, z * 0.5],
            [x * 0.9, y + 0.1, z * 0.9],
          ],
          0.13,
          0.05,
        )
    crown(
      b,
      level,
      level > 2
        ? [
            [0, 6.4, 0, 1.7, 1.6, 1.6],
            [0, 9.6, 0, 1.9, 2.2, 1.9],
          ]
        : blobs,
      {
        long: 0.72,
        wide: 0.2,
        fan: 6,
        dense: 3.6,
        droop: 1.3,
        out: 0.5,
        sway: 0.18,
        core: 0.6,
      },
      11,
    )
  },
)

// ---- Needles ----------------------------------------------------------------

/**
 * One bough from the trunk outward, with sprays on both sides. `droop` is how
 * far its tip hangs, against its length.
 */
function bough(
  b: Bag,
  level: number,
  y: number,
  a: number,
  long: number,
  wide: number,
  droop: number,
  dim: number,
) {
  const [cos, sin] = [Math.cos(a), Math.sin(a)]
  const at = (
    u: number,
    side: number,
    drop: number,
    mix: number,
    shade: number,
  ) => {
    const r = long * u
    const h = long * (0.1 * Math.sin(u * 3) - droop * u * u)
    const s = Math.sign(side) * 0.35
    b.sway = 0.02 + u * 0.12
    b.slot = 1 + clamp(mix, 0, 0.98)
    return b.put(
      cos * r - sin * side,
      y + h - drop,
      sin * r + cos * side,
      cos * 0.62 - sin * s,
      0.8,
      sin * 0.62 + cos * s,
      0,
      WHITE,
      shade * dim,
    )
  }
  if (level > 1) {
    // A mat in the shape of a leaf, folded along its spine.
    const p = at(0.05, 0, 0, 0.05, 0.6)
    const l = at(0.62, -wide * 1.1, wide * 0.42, 0.4, 0.82)
    const r = at(0.62, wide * 1.1, wide * 0.42, 0.4, 0.82)
    const m = at(0.6, 0, -0.02, 0.45, 0.95)
    const t = at(1.05, 0, 0, 0.9, 1.1)
    b.both(p, m, l)
    b.both(p, r, m)
    b.both(l, m, t)
    b.both(m, r, t)
    return
  }
  const many = level ? 6 : 10
  for (let i = 0; i <= many; i++) {
    const u = 0.12 + (0.86 * i) / many
    // Sprays are longest a third of the way out.
    const w =
      wide * (0.42 + 0.9 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.12)))
    for (const s of [-1, 1]) {
      const p = at(u - 0.09, 0, 0, 0.12 + u * 0.3, 0.62 + 0.25 * u)
      const q = at(u + 0.11, 0, 0, 0.2 + u * 0.35, 0.74 + 0.25 * u)
      const tip = at(
        Math.min(1.04, u + 0.2),
        s * w * (0.86 + 0.28 * hash(i * 3 + s + a)),
        w * 0.36,
        0.5 + u * 0.45,
        1.04,
      )
      if (s > 0) b.both(p, tip, q)
      else b.both(p, q, tip)
    }
  }
  const p = at(0.84, -wide * 0.16, 0, 0.5, 0.95)
  const q = at(0.84, wide * 0.16, 0, 0.5, 0.95)
  b.both(p, q, at(1.12, 0, 0, 0.95, 1.12))
}

/** Boughs in whorls round a trunk, from `low` to the tip at `tall`. */
function boughs(
  b: Bag,
  level: number,
  tall: number,
  low: number,
  /** Metres to their tips, from the lowest (0) to the top (1). */
  r: (u: number) => number,
  rows: number,
  each: number,
  droop: number,
  seed: number,
) {
  const cloak = b.phase
  const high = tall - low
  /** A ragged skirt of needles. Many of them are the dark inside. */
  const skirt = (u: number, wide: number, shade: number, n: number) => {
    const y = low + high * u
    const w = r(u) * wide
    b.sway = 0.05
    b.slot = 1.5
    const top = Math.min(tall - 0.02, y + high * 0.26)
    const peak = b.put(0, top, 0, 0, 1, 0, 0, WHITE, shade * 1.1)
    const ring = Array.from({ length: n }, (_, k) => {
      const a = u * 40 + (k / n) * Math.PI * 2
      const [cos, sin] = [Math.cos(a), Math.sin(a)]
      const own = hash(k * 3 + u * 90)
      const q = w * (k % 2 ? 0.74 : 0.96 + 0.16 * own)
      b.slot = 1.1 + 0.2 * u + 0.24 * (k % 2 ? 0 : own)
      return b.put(
        cos * q,
        y - w * droop * (k % 2 ? 0.15 : 0.5),
        sin * q,
        cos,
        0.75,
        sin,
        0,
        WHITE,
        shade * (0.7 + 0.24 * u) * (k % 2 ? 0.66 : 1),
      )
    })
    ring.forEach((v, k) => b.both(peak, ring[(k + 1) % n], v))
  }
  b.kind = KIND.leaf
  if (level > 2)
    for (let i = 0; i < 7; i++) skirt((i / 7) * 0.95, 1.08, 1.05, 9)
  else {
    const n = [11, 9, 7][level]
    for (let i = 0; i < n; i++)
      skirt((i / n) * 0.96, level > 1 ? 0.8 : 0.72, 0.5, 9)
    b.kind = KIND.foliage
    const some = Math.round(rows * [1, 0.76, 0.5][level])
    for (let i = 0; i < some; i++) {
      const u = (i / some) ** 0.94 * 0.97
      const y = low + high * u
      const share = [1, 0.72, 0.66][level] * (0.5 + 0.5 * (1 - u))
      const n = Math.max(5, Math.round(each * share))
      for (let k = 0; k < n; k++) {
        const v = seed + i * 17 + k * 3
        const long = Math.max(0.25, r(u) * (0.84 + 0.32 * hash(v * 1.7)))
        const wide = clamp((Math.PI * long * 0.84) / n, 0.12, long * 0.46)
        b.phase = (cloak + hash(k + i * 0.2)) % 1
        bough(
          b,
          level,
          y + (hash(v * 2.3) - 0.5) * 0.2,
          i * 2.1 + ((k + 0.4 * hash(v)) / n) * Math.PI * 2,
          long,
          wide * [1, 1.2, 1.4][level],
          droop * (1 - 0.9 * u),
          0.8 + 0.26 * u,
        )
      }
    }
    b.slot = 1.9
    b.sway = 0.12
    b.cone(WHITE, 0, tall * 0.955, 0, 0.14, tall * 0.075, 5, 0, 0.9)
  }
  b.phase = cloak
  b.slot = 0
  b.sway = 0
  b.kind = KIND.plain
}

/** A fir 10 m tall and 2.7 m from the trunk to the tips. */
const fir = tree(
  'fir',
  10,
  ['#17503c', '#5fae6e', '#6b4a36', '#ffffff'],
  (b, level) => {
    trunk(
      b,
      level,
      [
        [0, -1, 0],
        [0, 1.4, 0],
        [0, 6, 0],
      ],
      0.26,
      0.12,
    )
    boughs(b, level, 10, 0.9, (u) => 2.75 * (1 - u) ** 0.86, 23, 13, 0.3, 3)
  },
)

/** A redwood 26 m tall, bare for its first 10 m. */
const redwood = tree(
  'redwood',
  26.5,
  ['#1b4f36', '#5da05a', '#9c5a3c', '#6d8a48'],
  (b, level) => {
    // Ribs of bark that widen into roots.
    const sides = [28, 9, 6, 5][level]
    const rows = [
      [-1.2, 1.75],
      [0.4, 1.34],
      [2, 1.06],
      [6, 0.92],
      [14, 0.72],
      [24, 0.2],
    ]
    b.kind = KIND.bark
    b.slot = 3
    b.crease = 60
    const grid = rows.map(([y, w], j) =>
      Array.from({ length: sides }, (_, k) => {
        const a = (k / sides) * Math.PI * 2
        const deep = !level && k % 2
        const rib = 1 + (hash(k * 3 + 1) - 0.5) * 0.14 - (deep ? 0.16 : 0)
        return b.vert(
          Math.cos(a) * w * rib,
          y,
          Math.sin(a) * w * rib,
          WHITE,
          (j ? 1 : 0.6) * (deep ? 0.6 : 1),
        )
      }),
    )
    b.crease = undefined
    for (let j = 0; j + 1 < grid.length; j++)
      for (let k = 0; k < sides; k++) {
        const m = (k + 1) % sides
        b.quad(grid[j][m], grid[j][k], grid[j + 1][m], grid[j + 1][k])
      }
    b.slot = 0
    const r = (u: number) =>
      4.3 * (1 - u * 0.86) * (0.75 + Math.min(0.5, u * 2))
    boughs(b, level, 26, 10, r, 24, 11, 0.42, 5)
  },
  [30, 80, 190, Infinity],
)

/** A garden pine 6 m tall: a bent trunk and flat clouds of needles. */
const pine = tree(
  'garden pine',
  6.4,
  ['#1f5038', '#6db06a', '#6a4a3c', '#6a4a3c'],
  (b, level) => {
    const at = (u: number): Place => [
      Math.sin(u * 4.4) * 0.8,
      u * 6,
      Math.sin(u * 2.6 + 1) * 0.3,
    ]
    trunk(b, level, [-0.08, 0.2, 0.42, 0.64, 0.92].map(at), 0.3, 0.09)
    const blobs: Blob[] = []
    for (let i = 0; i < 7; i++) {
      const u = 0.4 + 0.09 * i
      const [x, y, z] = at(u)
      const [cos, sin] = [Math.cos(i * 2.4), Math.sin(i * 2.4)]
      const out = i === 6 ? 0 : 1.5 * (1.15 - u)
      const r = 1.75 - u * 1.05
      blobs.push([x + cos * out, y, z + sin * out, r, r * 0.34, r * 0.88])
      if (level < 2 && out)
        trunk(
          b,
          level,
          [
            [x, y - 0.35, z],
            [x + cos * out * 0.6, y - 0.2, z + sin * out * 0.6],
            [x + cos * out * 1.1, y - 0.05, z + sin * out * 1.1],
          ],
          0.1,
          0.04,
        )
    }
    crown(
      b,
      level,
      level > 2 ? blobs.filter((_, i) => i % 2 === 0) : blobs,
      {
        long: 0.36,
        wide: 0.12,
        fan: 9,
        dense: 7,
        droop: -0.35,
        out: 0.9,
        sway: 0.04,
        core: 0.6,
      },
      13,
    )
  },
)

/** A dark flame 11 m tall and 1.4 m wide. */
const cypress = tree(
  'cypress',
  11.2,
  ['#1f5230', '#5b9a55', '#7a5136', '#7a5136'],
  (b, level) => {
    trunk(
      b,
      level,
      [
        [0, -0.6, 0],
        [0, 0.3, 0],
        [0, 1.2, 0],
      ],
      0.28,
      0.22,
    )
    crown(
      b,
      level,
      level > 2
        ? [[0, 5.6, 0, 1.3, 5.5, 1.3]]
        : [
            [0, 3.4, 0, 1.36, 3.1, 1.36],
            [0.05, 6.4, 0.05, 1.12, 3.2, 1.12],
            [0, 8.8, 0, 0.66, 2.3, 0.66],
          ],
      {
        long: 0.6,
        wide: 0.3,
        fan: 5,
        dense: 5.4,
        droop: -1.5,
        out: 0.3,
        sway: 0.04,
      },
      17,
    )
  },
)

// ---- Palms and bamboo -------------------------------------------------------

/** A feather: an arched rib with leaflets that hang on both sides. */
function feather(
  b: Bag,
  level: number,
  y: number,
  a: number,
  long: number,
  rise: number,
  droop: number,
  wide: number,
  dim: number,
) {
  const [cos, sin] = [Math.cos(a), Math.sin(a)]
  const at = (
    u: number,
    side: number,
    drop: number,
    mix: number,
    shade: number,
  ) => {
    const r = long * (u - 0.16 * u * u * droop)
    const h = y + long * (rise * u - droop * u * u)
    const s = Math.sign(side) * 0.4
    b.sway = 0.03 + u * 0.2
    b.slot = 1 + clamp(mix, 0, 0.98)
    return b.put(
      cos * r - sin * side,
      h - drop,
      sin * r + cos * side,
      cos * 0.35 - sin * s,
      0.85,
      sin * 0.35 + cos * s,
      0,
      WHITE,
      shade * dim,
    )
  }
  const swell = (u: number) =>
    wide * Math.sin(Math.PI * Math.min(0.97, u * 0.86 + 0.13)) ** 0.7
  if (level > 1) {
    // One folded leaf.
    const steps = level > 2 ? 3 : 5
    let old: number[] | null = null
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const w = swell(u) * 0.86
      const row = [
        at(u, -w, w * 0.55, 0.2 + u * 0.4, 0.84),
        at(u, 0, 0, 0.4 + u * 0.4, 1.05),
        at(u, w, w * 0.55, 0.2 + u * 0.4, 0.84),
      ]
      if (old) {
        b.both(old[0], old[1], row[1])
        b.both(old[0], row[1], row[0])
        b.both(old[1], old[2], row[2])
        b.both(old[1], row[2], row[1])
      }
      old = row
    }
    return
  }
  const many = level ? 9 : 17
  const step = 0.9 / many
  for (let i = 0; i < many; i++) {
    const u = 0.1 + (0.9 * i) / (many - 1)
    const w = swell(u)
    for (const s of [-1, 1]) {
      const own = hash(i * 7 + s + a * 3)
      const p = at(u - step * 0.62, s * 0.02, 0, 0.2, 0.72)
      const q = at(Math.min(1, u + step * 0.62), s * 0.02, 0, 0.32, 0.8)
      // Leaflets point forward and hang from their middle.
      const m = at(
        Math.min(1.02, u + step * 0.9),
        s * w * 0.6,
        w * 0.12,
        0.42 + own * 0.3,
        1,
      )
      const t = at(
        Math.min(1.06, u + step * 1.5),
        s * w,
        w * (0.5 + own * 0.3),
        0.6 + own * 0.38,
        1.1,
      )
      if (s > 0) {
        b.both(p, m, q)
        b.both(q, m, t)
      } else {
        b.both(p, q, m)
        b.both(q, t, m)
      }
    }
  }
  // The rib itself.
  let old: number[] | null = null
  for (let i = 0; i <= 5; i++) {
    const u = i / 5
    const w = 0.055 * wide * (1 - u * 0.7)
    const row = [at(u, -w, -0.015, 0.95, 0.95), at(u, w, -0.015, 0.95, 0.95)]
    if (old) {
      b.both(old[0], old[1], row[1])
      b.both(old[0], row[1], row[0])
    }
    old = row
  }
}

/** Dead leaves that hang below the crown of a palm at `tall`. */
function skirt(b: Bag, level: number, tall: number) {
  const n = [22, 12, 7][level]
  b.slot = 4
  b.sway = 0.03
  for (let i = 0; i < n; i++) {
    const a = i * 2.4
    const y = tall - 0.3 - 1.3 * hash(i * 3)
    const w = (0.25 + 0.15 * hash(i)) * (level > 1 ? 1.6 : 1)
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const at = (out: number, side: number, up: number, shade: number) =>
      b.put(
        c * out - s * side,
        up,
        s * out + c * side,
        c,
        0.25,
        s,
        0,
        WHITE,
        shade,
      )
    const p = at(0.2, 0.1, y, 0.6)
    const q = at(0.2, -0.1, y, 0.6)
    const m = at(0.5, w, y - 0.6, 0.95)
    const o = at(0.5, -w, y - 0.6, 0.8)
    const t = at(0.42, 0, y - 1.4, 1)
    b.both(p, m, q)
    b.both(q, m, o)
    b.both(o, m, t)
  }
}

/**
 * A palm 10 m tall. The trunk is ringed with the boots of old leaves. `fat` is
 * a date palm, stout and full. The other is slim with a skirt of dead leaves.
 */
const palmOf = (fat: boolean) =>
  tree(
    fat ? 'date palm' : 'palm',
    12.5,
    ['#2f6d2c', '#a3cf58', fat ? '#8a6a46' : '#a58a68', '#a98b54'],
    (b, level) => {
      const r = fat ? 0.42 : 0.24
      const tall = 10
      b.kind = KIND.bark
      b.slot = 3
      if (level < 2) {
        const rows: [number, number][] = [
          [r * 1.7, -0.6],
          [r * 1.35, 0.25],
        ]
        const rings = level ? 9 : fat ? 26 : 30
        const h = (tall - 0.3) / rings
        for (let i = 0; i < rings; i++) {
          const u = (i + 0.5) / rings
          const y = 0.3 + (tall - 0.3) * u
          const w = r * (1.18 - 0.42 * u) * (u > 0.93 && fat ? 1.25 : 1)
          rows.push([w * 1.07, y - h * 0.4], [w * 0.95, y + h * 0.42])
        }
        rows.push([r * 0.5, tall + 0.2])
        lathe(b, WHITE, 0, 0, 0, rows, 9)
      } else
        b.tube(
          WHITE,
          0,
          -0.6,
          0,
          r * 1.4,
          0,
          tall,
          0,
          r * 0.8,
          level > 2 ? 4 : 6,
          false,
        )
      b.kind = KIND.foliage
      if (!fat && level < 3) skirt(b, level, tall)
      const n = level > 2 ? 11 : fat ? 28 : 25
      const long = fat ? 4 : 3.3
      for (let i = 0; i < n; i++) {
        // Old leaves hang and young ones stand up in the middle.
        const v = i / n
        b.phase = hash(i)
        feather(
          b,
          level,
          tall + 0.35 - v * 0.25,
          i * 2.399963,
          long * (0.86 + 0.24 * hash(i * 3)) * (0.8 + 0.2 * Math.sin(v * 3)),
          1.05 - v * 1.05,
          0.62 + 0.18 * v,
          fat ? 0.62 : 0.66,
          1.04 - 0.24 * v,
        )
      }
      b.phase = 0
      if (fat && level < 2) {
        // Dates in bunches.
        b.kind = KIND.plain
        b.slot = 4
        b.sway = 0.03
        const each = level ? 3 : 9
        const { fine } = b
        b.fine = 0
        for (let i = 0; i < 4 * each; i++) {
          const a = Math.floor(i / each) * 1.7
          const out = 0.62 + 0.14 * hash(i)
          ball(
            b,
            WHITE,
            Math.cos(a) * out,
            tall - 0.35 - (i % each) * (level ? 0.2 : 0.075),
            Math.sin(a) * out,
            level ? 0.14 : 0.09,
            undefined,
            6,
            4,
          )
        }
        b.fine = fine
      }
      b.slot = 0
      b.sway = 0
      b.kind = KIND.plain
    },
    [26, 70, 170, Infinity],
  )

/** A clump of bamboo 8 m tall that bends in the wind. */
const bamboo = tree(
  'bamboo',
  9,
  ['#4f8a34', '#b6da70', '#9dbb52', '#7a9c40'],
  (b, level) => {
    const n = [9, 8, 6, 4][level]
    const blobs: Blob[] = []
    for (let i = 0; i < n; i++) {
      const r = 0.3 + hash(i) * 1.1
      const [x, z] = [Math.cos(i * 2.4) * r, Math.sin(i * 2.4) * r]
      const h = 8 * (0.7 + 0.32 * hash(i * 3 + 1))
      const at = (u: number): Place => [
        x * (1 + 1.1 * u * u),
        -0.4 + h * u,
        z * (1 + 1.1 * u * u),
      ]
      b.kind = KIND.gloss
      b.slot = i % 2 ? 3 : 4
      if (level < 2) {
        // Joints every half a metre.
        const steps = level ? 4 : 12
        for (let k = 0; k < steps; k++) {
          const [p, q] = [at(k / steps), at((k + 1) / steps)]
          const w = 0.085 * (1 - 0.6 * (k / steps))
          b.tube(WHITE, ...p, w, ...q, w * 0.95, 7, false)
          if (level) continue
          const [qx, qy, qz] = q
          b.tube(
            WHITE,
            qx,
            qy - 0.03,
            qz,
            w * 1.3,
            qx,
            qy + 0.03,
            qz,
            w * 1.2,
            7,
            false,
          )
        }
      } else b.tube(WHITE, ...at(0), 0.1, ...at(1), 0.05, 3, false)
      for (const u of level > 2 ? [0.7] : [0.58, 0.76, 0.94]) {
        const [px, py, pz] = at(u)
        const s = level > 2 ? 1.3 : 0.95 - 0.25 * Math.abs(u - 0.76)
        const [ox, oz] = [hash(i + u) - 0.5, hash(i * 2 + u) - 0.5]
        blobs.push([
          px + ox * 0.7,
          py,
          pz + oz * 0.7,
          s,
          level > 2 ? h * 0.34 : s * 0.72,
          s,
        ])
      }
    }
    b.slot = 0
    crown(
      b,
      level,
      blobs,
      {
        long: 0.5,
        wide: 0.17,
        fan: 6,
        dense: 3.4,
        droop: 0.95,
        out: 0.6,
        sway: 0.24,
        core: 0,
      },
      19,
    )
  },
)

// ---- Low plants -------------------------------------------------------------

/**
 * A bush that fills an egg of one metre each way. Its leaves have the right
 * size when it is stretched to about `s` metres.
 */
const bushOf = (key: string, s: number, dense: number) => {
  const blobs: Blob[] = [[0, 0, 0, 0.82, 0.82, 0.82]]
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.3
    const y = i % 2 ? 0.3 : -0.2
    blobs.push([Math.cos(a) * 0.45, y, Math.sin(a) * 0.45, 0.46, 0.46, 0.46])
  }
  // Larger ones are seen from farther off, but not by as much as they grow.
  const reach = [20, 48, 105].map((d) => d / Math.sqrt(s))
  return tree(
    key,
    1.1,
    ['#2f6b34', '#7dbb4c', '#6b4a36', '#ffffff'],
    (b, level) =>
      crown(
        b,
        level,
        level > 2 ? [[0, 0, 0, 0.94, 0.94, 0.94]] : blobs,
        {
          long: 0.44 / s ** 0.75,
          wide: 0.52,
          fan: 6,
          dense,
          droop: 0.15,
          sway: 0.05,
        },
        23,
      ),
    [...reach, Infinity],
  )
}
const BUSHES = [
  { upTo: 0.45, model: bushOf('small bush', 0.35, 7) },
  { upTo: 0.95, model: bushOf('bush', 0.7, 16) },
  { upTo: 1.9, model: bushOf('large bush', 1.4, 34) },
  { upTo: Infinity, model: bushOf('mound of leaves', 2.6, 62) },
]
/** The bush for something with this mean radius in metres. */
export const bushFor = (r: number) => BUSHES.find((c) => r <= c.upTo)!.model
// Lumps of leaves grow into bushes: see `Bag.lump`.
grow.bush = bushFor

/** A clipped hedge: 1.4 m of it along z, 1.05 m high and 0.9 m thick. */
const hedge = tree(
  'hedge',
  1.2,
  ['#3f8a3c', '#57a84a', '#6b4a36', '#ffffff'],
  (b, level) => {
    const [w, h, l] = [0.4, 1, 0.71]
    const sway = 0.02
    // The dark inside, with a rounded top.
    b.kind = KIND.leaf
    const cut = [
      [-w, 0, 0.42],
      [-w, h - 0.16, 0.8],
      [-w + 0.05, h - 0.05, 0.95],
      [-w + 0.16, h, 1.05],
      [w - 0.16, h, 1.05],
      [w - 0.05, h - 0.05, 0.95],
      [w, h - 0.16, 0.8],
      [w, 0, 0.42],
    ] as const
    const inner = level > 2 ? 1.08 : 0.94
    const rows = [-l, l].map((z) =>
      cut.map(([x, y, shade]) => {
        b.slot = level > 2 ? 1 + shade * 0.7 : 1
        return b.vert(
          x * inner,
          y * inner,
          z,
          WHITE,
          shade * (level > 2 ? 1 : 0.62),
        )
      }),
    )
    for (let k = 0; k + 1 < cut.length; k++)
      b.quad(rows[0][k], rows[0][k + 1], rows[1][k], rows[1][k + 1])
    for (const [row, turn] of [
      [rows[0], 1],
      [rows[1], 0],
    ] as const)
      for (let k = 1; k + 1 < cut.length; k++)
        if (turn) b.tri(row[0], row[k + 1], row[k])
        else b.tri(row[0], row[k], row[k + 1])
    b.kind = KIND.foliage
    b.sway = sway
    const n = [300, 130, 44, 0][level]
    const long = [0.15, 0.21, 0.36, 0][level]
    // Leaves lie on it like shingles, clipped at one height.
    for (let i = 0; i < n; i++) {
      const [p, q, r] = [hash(i * 1.31), hash(i * 2.17), hash(i * 3.71)]
      const round = i % 8
      const z = (((i * 0.618034) % 1) * 2 - 1) * l
      if (round < 3) {
        // The top.
        u0.set((p * 2 - 1) * 0.25, 1, (q - 0.5) * 0.3)
        p0.set((p * 2 - 1) * (w - 0.03), h - 0.05 * Math.abs(p * 2 - 1), z)
      } else {
        const side = round % 2 ? 1 : -1
        const y = 0.02 + q * (h - 0.08)
        u0.set(side, 0.25 + 0.6 * Math.max(0, y - 0.8), 0)
        p0.set(side * (w - 0.02), y, z)
      }
      u0.normalize()
      const a = r * Math.PI * 2
      d0.set(
        Math.cos(a) * (1 - Math.abs(u0.x)),
        0.35 + 0.5 * Math.sin(a),
        Math.sin(a * 1.3),
      )
      d0.addScaledVector(u0, 0.55 - d0.dot(u0)).normalize()
      p0.addScaledVector(d0, -long * 0.3)
      b.slot = 1.1 + 0.85 * clamp(p0.y * 0.75 + (p - 0.5) * 0.5, 0, 1)
      leaf(
        b,
        p0,
        d0,
        u0,
        u0,
        long * (0.8 + 0.4 * q),
        0.62,
        0.62 + 0.42 * clamp(p0.y, 0, 1) + (r - 0.5) * 0.16,
      )
    }
    b.slot = 0
    b.sway = 0
    b.kind = KIND.plain
  },
  [10, 26, 70, 220],
)

/** A fern one metre from its heart to its tips. */
const fern = tree(
  'fern',
  1.3,
  ['#2f7a35', '#8fd05e', '#6b4a36', '#ffffff'],
  (b, level) => {
    b.kind = KIND.foliage
    const n = [16, 11, 7][level]
    for (let i = 0; i < n; i++) {
      b.phase = hash(i)
      feather(
        b,
        level,
        0,
        i * 2.399963,
        1.05 * (0.8 + 0.3 * hash(i * 3)),
        1.2 - (0.8 * i) / n,
        0.85,
        0.2,
        1 - 0.25 * (i / n),
      )
    }
    b.phase = 0
    b.slot = 0
    b.sway = 0
    b.kind = KIND.plain
  },
  [9, 24, 60],
)

/** Blades that stand in a tuft, one metre tall. `head` gives them cattails. */
const bladesOf = (key: string, head: boolean, hues: readonly string[]) =>
  tree(
    key,
    1.1,
    hues,
    (b, level) => {
      b.kind = KIND.foliage
      const n = (head ? [26, 14, 8, 5] : [34, 18, 9, 5])[level]
      const w = 0.017 * [1, 1.5, 2.4, 3.2][level]
      for (let i = 0; i < n; i++) {
        const r = 0.02 + 0.13 * Math.sqrt(i / n)
        const tall = 0.62 + 0.38 * hash(i * 1.7)
        const lean = 0.12 + 0.34 * hash(i * 2.9)
        const [c, s] = [Math.cos(i * 2.4), Math.sin(i * 2.4)]
        b.phase = hash(i)
        const row = (u: number) => {
          const o = r + lean * tall * u * u
          const y = tall * (u - 0.12 * u * u)
          const k = w * (1 - u * u * 0.94)
          b.sway = 0.14 * u * u
          b.slot = 1.1 + 0.85 * u * (0.6 + 0.4 * hash(i))
          return [-1, 1].map((q) =>
            b.put(
              c * o - s * k * q,
              y,
              s * o + c * k * q,
              c * 0.5 - s * q * 0.4,
              0.75,
              s * 0.5 + c * q * 0.4,
              0,
              WHITE,
              0.55 + 0.55 * u,
            ),
          )
        }
        const steps = [4, 2, 1, 1][level]
        let old = row(0)
        for (let k = 1; k <= steps; k++) {
          const now = row(k / steps)
          b.both(old[0], old[1], now[1])
          b.both(old[0], now[1], now[0])
          old = now
        }
      }
      b.phase = 0
      for (let i = 0; head && level < 3 && i < 3; i++) {
        const a = i * 2.2 + 0.5
        const [x, z] = [Math.cos(a) * 0.07, Math.sin(a) * 0.07]
        const h = 0.86 + 0.14 * hash(i)
        b.kind = KIND.plain
        b.slot = 1.5
        b.sway = 0.08
        b.tube(WHITE, x, 0, z, 0.008, x * 1.6, h, z * 1.6, 0.006, 4, false)
        b.slot = 3
        b.sway = 0.13
        lathe(
          b,
          WHITE,
          x * 1.52,
          h * 0.8,
          z * 1.52,
          [
            [0.004, 0],
            [0.026, 0.02],
            [0.027, 0.13],
            [0.004, 0.155],
          ],
          6,
        )
      }
      b.slot = 0
      b.sway = 0
      b.kind = KIND.plain
    },
    [8, 22, 55, 140],
  )

/** Flowers in a patch 1.6 m across: hue 4 with an eye of hue 3. */
const flowers = tree(
  'flowers',
  1.1,
  ['#3f8a3c', '#8fce5c', '#ffd23f', '#ff6f91'],
  (b, level) => {
    const n = [15, 10, 7][level]
    for (let i = 0; i < n; i++) {
      const a = i * 2.399963
      const r = 0.78 * Math.sqrt((i + 0.4) / n)
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
      const h = 0.26 + 0.2 * hash(i * 3)
      b.phase = hash(i)
      b.sway = 0.03
      b.kind = KIND.foliage
      if (level < 2) {
        b.slot = 1.4
        b.tube(WHITE, x, -0.05, z, 0.012, x + 0.03, h, z, 0.009, 3, false)
        for (let k = 0; k < (level ? 2 : 4); k++) {
          const e = a + k * 1.7
          b.slot = 1.3 + 0.15 * k
          d0.set(Math.cos(e), 0.9, Math.sin(e)).normalize()
          u0.set(-Math.cos(e), 0.6, -Math.sin(e))
          leaf(b, p0.set(x, 0, z), d0, u0, UP, 0.22, 0.34, 0.9)
        }
      }
      b.kind = KIND.plain
      b.sway = 0.05
      b.slot = 4
      const petals = level > 1 ? 4 : 6
      const w = [0.085, 0.1, 0.16][level]
      const tilt = 0.3 * (hash(i * 5) - 0.5)
      for (let k = 0; k < petals; k++) {
        const e = (k / petals) * Math.PI * 2
        const at = (q: number, side: number, up: number, dim: number) =>
          b.put(
            x + 0.03 + Math.cos(e + side) * w * q,
            h + up + Math.cos(e) * q * w * tilt,
            z + Math.sin(e + side) * w * q,
            Math.cos(e) * 0.35,
            1,
            Math.sin(e) * 0.35,
            0,
            WHITE,
            dim,
          )
        const p = at(0.1, 0, 0, 0.72)
        const l = at(0.8, 0.42, 0.02, 0.96)
        const t = at(1.15, 0, 0.012, 1.06)
        const m = at(0.8, -0.42, 0.02, 0.96)
        b.both(p, l, t)
        b.both(p, t, m)
      }
      if (level > 1) continue
      b.slot = 3
      ball(b, WHITE, x + 0.03, h + 0.012, z, w * 0.3, w * 0.18, 6, 3)
    }
    b.slot = 0
    b.sway = 0
    b.phase = 0
  },
  [9, 26, 70],
)

/** Ribbons that sway under water, one metre tall. */
const weed = tree(
  'water weed',
  1.1,
  ['#2f8058', '#8fd06a', '#3f9c6a', '#6fbf5a'],
  (b, level) => {
    b.kind = KIND.foliage
    b.wet = 1
    const n = [7, 5, 4][level]
    const steps = [7, 4, 3][level]
    for (let i = 0; i < n; i++) {
      const [c, s] = [Math.cos(i * 2.4), Math.sin(i * 2.4)]
      const tall = 0.6 + 0.4 * hash(i * 3)
      b.phase = hash(i)
      let old: number[] | null = null
      for (let k = 0; k <= steps; k++) {
        const u = k / steps
        b.sway = 0.36 * u
        b.slot = 1.1 + 0.85 * u
        const swell = Math.sin(Math.PI * Math.min(0.98, u * 0.8 + 0.18))
        const w = 0.05 * swell * (1 + 0.25 * (k % 2))
        const bend = Math.sin(u * 5 + i) * 0.05
        const row = [-1, 1].map((q) =>
          b.put(
            c * 0.16 + bend - s * w * q,
            tall * u - 0.03,
            s * 0.16 + c * w * q,
            c,
            0.5,
            s,
            0,
            WHITE,
            0.6 + 0.5 * u,
          ),
        )
        if (old) {
          b.both(old[0], old[1], row[1])
          b.both(old[0], row[1], row[0])
        }
        old = row
      }
    }
    b.wet = 0
    b.slot = 0
    b.sway = 0
    b.phase = 0
    b.kind = KIND.plain
  },
  [14, 34, 80],
)

/** Everything that grows. Sizes are those at a stamp of size 1. */
export const PLANTS = {
  orange: citrus(false),
  blossom: citrus(true),
  olive,
  oak,
  lime,
  fruited,
  maple,
  cherry,
  birch,
  gum,
  fir,
  redwood,
  pine,
  cypress,
  palm: palmOf(false),
  date: palmOf(true),
  bamboo,
  hedge,
  fern,
  flowers,
  weed,
  reeds: bladesOf('reeds', true, ['#5f8f3a', '#b9d673', '#7a4526', '#7a4526']),
  grass: bladesOf('tuft of grass', false, [
    '#7f9c48',
    '#d6d98a',
    '#8aa552',
    '#8aa552',
  ]),
}
