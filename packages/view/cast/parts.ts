import * as T from 'three'
import { partDetail } from '../geometry'
import { placeOf, type StickerName } from '../gp/decal-sheet'
import {
  type Clay,
  type Hue,
  limb,
  type Paint,
  type Rib,
  ribAt,
  type SkinPaint,
  split,
  type Triple,
} from './clay'
import type { Move } from './figure'
import { MAT } from './mats'

/** What karts are put together from: tyres, rims, springs, pipes and lamps. */

const TAU = Math.PI * 2
export const RUBBER = '#1c1f2a'
export const GAP = '#0b0d16'

// ------------------------------------------------------------------ materials

/** Lacquered bodywork. `flakes` from 0 to 1 make it sparkle. */
export const paint = (c: Clay, flakes = 0.5) => c.as(MAT.paint, 1, 0, flakes)
export const chrome = (c: Clay) => c.as(MAT.metal, 0.95)
export const steel = (c: Clay, gloss = 0.5) => c.as(MAT.metal, gloss)
export const rubber = (c: Clay) => c.as(MAT.rubber, 0.3)
export const hide = (c: Clay) => c.as(MAT.leather, 0.5)

/** Lamps: `on` is what switches them. */
export const lit = (c: Clay, bright: number, on: 'always' | 'brake' | 'dark') =>
  c.as(MAT.glow, bright, 0, on === 'always' ? 0 : on === 'brake' ? 0.5 : 1)

// ------------------------------------------------------------------ bodywork

/** A long body: each rib is [y, z, half width, half height]. */
export type Station = [y: number, z: number, w: number, h: number]
export type Hull = { ribs: Rib[]; square: number }

export const hullOf = (list: readonly Station[], square = 2.8): Hull => ({
  ribs: list.map(([y, z, w, h]): Rib => [0, y, z, w, h]),
  square,
})

export function shell(
  c: Clay,
  tone: SkinPaint,
  h: Hull,
  sides = 20,
  steps = 14,
) {
  c.skin(tone, h.ribs, { square: h.square, sides, steps })
}

/**
 * A place on a hull. `u` runs from its nose to its tail, and `a` round it: 0 is
 * the right and a quarter turn the top. `lift` is how far off the surface.
 */
export function onHull(h: Hull, u: number, a: number, lift = 0): Triple {
  const at = (v: number, b: number): Triple => {
    const r = ribAt(h.ribs, v)
    const pow = (n: number) =>
      Math.sign(n) * Math.pow(Math.abs(n), 2 / h.square)
    return [
      r[0] + pow(Math.cos(b)) * r[3],
      r[1] + pow(Math.sin(b)) * r[4],
      r[2],
    ]
  }
  const p = at(u, a)
  if (!lift) return p
  const e = 0.01
  const [q, r] = [at(Math.min(1, u + e), a), at(u, a + e * 3)]
  const [s, t] = [at(Math.max(0, u - e), a), at(u, a - e * 3)]
  const n = new T.Vector3(q[0] - s[0], q[1] - s[1], q[2] - s[2])
    .cross(new T.Vector3(r[0] - t[0], r[1] - t[1], r[2] - t[2]))
    .normalize()
  // Outward: away from the middle of the rib.
  const mid = ribAt(h.ribs, u)
  if (n.x * (p[0] - mid[0]) + n.y * (p[1] - mid[1]) < 0) n.negate()
  return [p[0] + n.x * lift, p[1] + n.y * lift, p[2] + n.z * lift]
}

/** The share of the way along a hull at which it reaches this z. */
export function alongTo(h: Hull, z: number) {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2
    if (ribAt(h.ribs, mid)[2] < z) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** A line across the bodywork: a gap between panels, a trim or a weld. */
export function line(
  c: Clay,
  at: (k: number) => Triple,
  r = 0.0055,
  tone: Hue = GAP,
  steps = 12,
) {
  if (partDetail() > 2) return
  const n = 8
  c.skin(
    tone,
    Array.from({ length: n + 1 }, (_, i): Rib => [...at(i / n), r]),
    { steps, sides: 4 },
  )
}

/** A gap round a hull at this z, from one angle to another. */
export function seam(c: Clay, h: Hull, z: number, from = 0, to = Math.PI) {
  const u = alongTo(h, z)
  line(c.as(MAT.rubber, 0), (k) => onHull(h, u, from + (to - from) * k))
}

/** A gap along a hull at this angle, from one z to another. */
export function split2(c: Clay, h: Hull, a: number, z0: number, z1: number) {
  const [u0, u1] = [alongTo(h, z0), alongTo(h, z1)]
  line(c.as(MAT.rubber, 0), (k) => onHull(h, u0 + (u1 - u0) * k, a))
}

/** Hexagonal bolts, each with a direction to point in. */
export function bolt(c: Clay, at: Triple, out: Triple, r = 0.016) {
  if (partDetail() > 1) return
  steel(c, 0.8)
    .toward(at, [at[0] + out[0], at[1] + out[1], at[2] + out[2]])
    .lathe(
      '#cfd6e2',
      0,
      -0.004,
      0,
      [
        [r * 1.35, 0],
        [r * 1.35, 0.005],
        [r, 0.005],
        [r * 0.92, 0.014],
        [0, 0.015],
      ],
      undefined,
      6,
    )
}

/**
 * A sticker that follows a surface. `at` gives its places: `u` from -1 on its
 * left to 1, and `v` from -1 at the bottom to 1.
 */
export function sticker(
  c: Clay,
  name: StickerName,
  at: (u: number, v: number) => Triple,
  opts: {
    grid?: [number, number]
    gloss?: number
    tone?: string
    /** Printed on black rubber, and not cut out. */
    ink?: boolean
  } = {},
) {
  const level = partDetail()
  if (level > 3) return
  const { gloss = 0.7, tone = '#ffffff' } = opts
  const [gx, gy] = opts.grid ?? [8, 8]
  const cut = [1, 0.8, 0.5, 0.34][level]
  const cols = Math.max(2, Math.round(gx * cut) + 1)
  const rows = Math.max(2, Math.round(gy * cut) + 1)
  const [x0, y0, x1, y1] = placeOf(name)
  const pos: number[] = []
  const nor: number[] = []
  const uv: number[] = []
  const [a, b, n] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const e = 0.02
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < cols; k++) {
      const u = (k / (cols - 1)) * 2 - 1
      const v = (r / (rows - 1)) * 2 - 1
      const p = at(u, v)
      const q = at(u + e, v)
      const s = at(u, v + e)
      a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2])
      b.set(s[0] - p[0], s[1] - p[1], s[2] - p[2])
      n.crossVectors(a, b).normalize()
      pos.push(p[0], p[1], p[2])
      nor.push(n.x, n.y, n.z)
      uv.push(x0 + ((u + 1) / 2) * (x1 - x0), y0 + ((v + 1) / 2) * (y1 - y0))
    }
  c.as(MAT.decal, gloss, 0, opts.ink ? 1 : 0).sheet(tone, cols, pos, nor, uv)
}

/** A sticker on a hull, `w` wide along it and `t` radians tall. */
export function hullSticker(
  c: Clay,
  h: Hull,
  name: StickerName,
  z: number,
  a: number,
  long: number,
  tall: number,
  side: 1 | -1 = 1,
) {
  sticker(c, name, (u, v) => {
    // Words run toward the nose on the left side and toward the tail on the
    // right, so that they can be read from outside.
    const at = alongTo(h, z - (u * long * side) / 2)
    const b = side > 0 ? a + (v * tall) / 2 : Math.PI - a - (v * tall) / 2
    return onHull(h, at, b, 0.004)
  })
}

/** A flat sticker in the pen's own plane, seen from +z. */
export const label = (
  c: Clay,
  name: StickerName,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) =>
  sticker(c, name, (u, v) => [x + (u * w) / 2, y + (v * h) / 2, z], {
    grid: [1, 1],
  })

/** A sticker on an egg, about a direction given by two angles. */
export function eggSticker(
  c: Clay,
  name: StickerName,
  [x, y, z]: Triple,
  [w, h, d]: Triple,
  yaw: number,
  up: number,
  size: number,
  tone?: string,
) {
  sticker(
    c,
    name,
    (u, v) => {
      // The sticker lies on a ball and is pushed out to the egg.
      const [a, b] = [u * size, v * size]
      const n = new T.Vector3(a, b, 1).normalize()
      n.applyAxisAngle(new T.Vector3(1, 0, 0), -up)
      n.applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
      return [x + n.x * w, y + n.y * h, z + n.z * d]
    },
    { tone },
  )
}

// --------------------------------------------------------------------- wheels

export type Tread = 'road' | 'knob' | 'chevron' | 'plain'

/**
 * A tyre with a rounded wall, a rim to sit on, blocks of tread and its maker's
 * name. Its axis is x and its outside at +x.
 */
export function tyre(
  c: Clay,
  r: number,
  w: number,
  rim: number,
  opts: { wall?: Hue; tread?: Tread; tone?: Hue; words?: boolean } = {},
) {
  const { wall, tread = 'road', tone = RUBBER, words = true } = opts
  const level = partDetail()
  const p = rubber(c)
  const h = w / 2
  const deep = tread === 'plain' || level > 3 ? 0 : Math.min(0.022, r * 0.06)
  const base = r - deep
  const e = Math.min(0.075, w * 0.24)
  const arc = (n: number, from: number, to: number, s: 1 | -1) =>
    Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = from + ((to - from) * i) / n
      return [base - e + Math.sin(a) * e, s * (h - e + Math.cos(a) * e)]
    })
  const n = [5, 4, 2, 1, 1][level]
  const line: [number, number][] = [
    [rim, -h * 0.82],
    [rim + (base - rim) * 0.3, -h * 0.98],
    ...arc(n, 0, Math.PI / 2, -1),
    ...arc(n, Math.PI / 2, 0, 1),
    [rim + (base - rim) * 0.3, h * 0.98],
    [rim, h * 0.82],
  ]
  p.lathe(tone, 0, 0, 0, line, { z: -Math.PI / 2 }, 24)
  if (wall)
    c.as(MAT.rubber, 0.6).lathe(
      wall,
      h * 0.985,
      0,
      0,
      [
        [rim + (base - rim) * 0.34, 0.001],
        [rim + (base - rim) * 0.42, 0.007],
        [rim + (base - rim) * 0.68, 0.007],
        [rim + (base - rim) * 0.76, -0.002],
      ],
      { z: -Math.PI / 2 },
      24,
    )
  else if (words && level < 2)
    for (const k of [0, 1])
      sticker(
        c,
        'tyre',
        (u, v) => {
          const a = k * Math.PI - u * 0.85
          const q = rim + (base - rim) * (0.52 + v * 0.26)
          return [h * 0.99 + 0.003, Math.cos(a) * q, Math.sin(a) * q]
        },
        { grid: [18, 1], gloss: 0.3, ink: true },
      )
  if (!deep) return
  blocks(p, base, w, deep, tread)
}

function blocks(p: Clay, r: number, w: number, deep: number, kind: Tread) {
  const level = partDetail()
  const tone = '#2a2e3c'
  const n =
    kind === 'knob' ? [18, 15, 11, 7, 0][level] : [30, 22, 13, 8, 0][level]
  const block = (
    a: number,
    x: number,
    wide: number,
    long: number,
    yaw = 0,
    lift = 1,
  ) =>
    p
      .at(0, Math.cos(a) * r, Math.sin(a) * r, { x: a })
      .stud(tone, x, -0.006, 0, wide, deep * lift + 0.008, long, yaw, 0.84)
  const gap = (TAU * r) / n
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    if (kind === 'knob') {
      const odd = i % 2 ? 1 : -1
      block(a, odd * w * 0.13, w * 0.24, gap * 0.62, 0, 1.6)
      block(a + gap / r / 2, -odd * w * 0.36, w * 0.2, gap * 0.66, 0, 1.6)
      block(a, odd * w * 0.42, w * 0.14, gap * 0.5, 0, 1.7)
    } else if (kind === 'chevron') {
      block(a, w * 0.19, w * 0.36, gap * 0.52, -0.42)
      block(a, -w * 0.19, w * 0.36, gap * 0.52, 0.42)
    } else {
      block(a, w * 0.29, w * 0.19, gap * 0.72, -0.16)
      block(a, -w * 0.29, w * 0.19, gap * 0.72, 0.16)
      if (level < 2) block(a + gap / r / 2, 0, w * 0.27, gap * 0.8)
    }
  }
}

export type Rim = {
  r: number
  /** Half the width of the tyre. */
  h: number
  tone: Hue
  lip?: Hue
  spokes: number
  /** How wide a spoke is, as a share of the rim. */
  fat?: number
  cap?: Hue
  /** Two thin spokes in place of one. */
  twin?: boolean
  metal?: boolean
}

/** A rim with a deep barrel, spokes that dish inward, nuts and a cap. */
export function rim(c: Clay, o: Rim) {
  const { r, h, tone, spokes, fat = 0.26 } = o
  const level = partDetail()
  const face = h * 0.8
  if (level > 3) {
    // From afar a disc of its colour will do.
    paint(c, 0).disc(tone, face, 0, 0, r, 0.03, 'x')
    return
  }
  const coat = o.metal ? steel(c, 0.85) : paint(c, 0.6)
  chrome(c).lathe(
    [o.lip ?? '#dfe5ee', o.lip ?? '#dfe5ee', '#8d95a6', '#5a6172'],
    face,
    0,
    0,
    [
      [r * 1.02, 0],
      [r * 0.99, 0.022],
      [r * 0.9, 0.012],
      [r * 0.86, -h * 0.5],
      [r * 0.84, -h * 1.2],
    ],
    { z: -Math.PI / 2 },
    24,
  )
  // Darkness behind the spokes, and a brake disc that glows a little warm.
  c.as(MAT.rubber, 0).disc('#0d0f18', -h * 0.35, 0, 0, r * 0.88, 0.02, 'x')
  if (level < 2)
    steel(c, 0.55).lathe(
      ['#9ba3b2', '#c3cad6', '#9ba3b2'],
      -h * 0.12,
      0,
      0,
      [
        [r * 0.36, 0],
        [r * 0.38, 0.018],
        [r * 0.72, 0.018],
        [r * 0.72, 0],
      ],
      { z: -Math.PI / 2 },
      20,
    )
  const n = level > 2 && spokes > 8 ? spokes / 2 : spokes
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const one = (b: number, k: number) =>
      coat.at(0, 0, 0, { x: b }).skin(
        tone,
        [
          [face - 0.035, r * 0.1, 0, r * fat * 0.62 * k, 0.026],
          [face - 0.045, r * 0.45, 0, r * fat * 0.5 * k, 0.022],
          [face - 0.03, r * 0.78, 0, r * fat * 0.62 * k, 0.02],
          [face - 0.002, r * 0.93, 0, r * fat * 0.95 * k, 0.018],
        ],
        {
          across: [0, 0, 1],
          steps: level > 1 ? 2 : 4,
          sides: level > 1 ? 4 : 7,
          square: 3,
        },
      )
    if (o.twin && level < 3) {
      one(a - 0.13, 0.5)
      one(a + 0.13, 0.5)
    } else one(a, 1)
  }
  if (level < 4)
    paint(c, 0.4).lathe(
      o.cap ?? '#f4f1e8',
      face - 0.03,
      0,
      0,
      [
        [r * 0.25, -0.01],
        [r * 0.24, 0.025],
        [r * 0.17, 0.042],
        [0, 0.05],
      ],
      { z: -Math.PI / 2 },
      14,
    )
  if (level < 2)
    for (let i = 0; i < 5; i++) {
      const a = ((i + 0.5) / 5) * TAU
      steel(c, 0.9).lathe(
        '#e6ebf2',
        face - 0.03,
        Math.cos(a) * r * 0.33,
        Math.sin(a) * r * 0.33,
        [
          [r * 0.06, -0.01],
          [r * 0.06, 0.022],
          [r * 0.045, 0.028],
          [0, 0.028],
        ],
        { z: -Math.PI / 2 },
        6,
      )
    }
}

/** The caliper that bites the brake disc. It does not turn with the wheel. */
export function caliper(c: Clay, r: number, tone: Hue = '#d8262c') {
  if (partDetail() > 1) return
  paint(c, 0).soft(
    tone,
    0.01,
    r * 0.42,
    r * 0.3,
    0.075,
    r * 0.34,
    r * 0.26,
    0.02,
    {
      x: 0.6,
    },
  )
}

// ----------------------------------------------------------------- running gear

/**
 * Wishbones from the tub to a hub, in the space of the wheels. `x` is where the
 * tyre's inner wall stands and `y` the axle's height.
 */
export function wishbone(c: Clay, x: number, y: number, z: number) {
  if (partDetail() > 2) return
  const s = steel(c, 0.6)
  const tone = '#7f889a'
  for (const k of [-1, 1]) {
    s.rod(tone, [x, y + 0.05, z], [x * 0.42, y + 0.1, z + k * 0.15], 0.017)
    s.rod(tone, [x, y - 0.06, z], [x * 0.42, y - 0.03, z + k * 0.17], 0.019)
  }
  s.ball('#4b5264', x, y + 0.05, z, 0.03)
  s.ball('#4b5264', x, y - 0.06, z, 0.032)
  rubber(c).soft('#262a38', x + 0.02, y, z, 0.05, 0.2, 0.1, 0.02)
}

/** A coil spring round a damper, from its foot at nought up to `tall`. */
export function coil(c: Clay, tall: number, r: number, tone: Hue) {
  const level = partDetail()
  if (level > 1) {
    if (level < 3) paint(c).rod(tone, [0, 0, 0], [0, tall, 0], r * 0.8)
    return
  }
  steel(c, 0.9).rod('#d5dbe6', [0, 0, 0], [0, tall, 0], r * 0.3)
  rubber(c).rod('#1b1e2a', [0, 0, 0], [0, tall * 0.42, 0], r * 0.56)
  const turns = 5
  const n = turns * 9
  paint(c, 0).skin(
    tone,
    Array.from({ length: n + 1 }, (_, i): Rib => {
      const a = (i / n) * turns * TAU
      return [
        Math.sin(a) * r,
        tall * (0.06 + (0.88 * i) / n),
        Math.cos(a) * r,
        r * 0.2,
      ]
    }),
    { straight: true, sides: 5, across: [0, 1, 0] },
  )
  for (const y of [0.03, 0.97])
    steel(c, 0.7).disc('#a9b2c2', 0, tall * y, 0, r * 1.25, 0.02, 'y', 0.004)
}

/** A small engine: fins, a cover with bolts, a belt, and a filter on top. */
export function engine(c: Clay, tone: Hue, wide = 0.4) {
  const level = partDetail()
  const s = steel(c, 0.45)
  s.soft('#6b7488', 0, 0, 0, wide, 0.2, 0.26, 0.03)
  if (level > 2) return
  c.both((p) => {
    // A leaning cylinder on each side, with cooling fins.
    const q = steel(p, 0.5).at(wide * 0.27, 0.1, 0, { z: -0.5 })
    const n = level < 2 ? 5 : 3
    q.rod('#59617a', [0, 0, 0], [0, 0.17, 0], 0.06)
    for (let i = 0; i < n; i++)
      q.disc(
        '#aab3c4',
        0,
        0.03 + (i * 0.115) / (n - 1),
        0,
        0.088,
        0.012,
        'y',
        0.004,
      )
    paint(p, 0.3)
      .at(wide * 0.27, 0.1, 0, { z: -0.5 })
      .soft(tone, 0, 0.19, 0, 0.15, 0.05, 0.17, 0.02)
    // Pulleys, and the belt between them.
    steel(p, 0.8).disc('#c3cad6', wide * 0.28, 0, 0.15, 0.05, 0.03, 'z', 0.008)
    bolt(p, [wide * 0.28, 0, 0.166], [0, 0, 1], 0.014)
  })
  steel(c, 0.8).disc('#c3cad6', 0, 0.02, 0.15, 0.068, 0.03, 'z', 0.008)
  bolt(c, [0, 0.02, 0.166], [0, 0, 1], 0.018)
  rubber(c).skin(
    '#15171f',
    [
      [-wide * 0.28, -0.052, 0.15, 0.008, 0.014],
      [wide * 0.28, -0.052, 0.15, 0.008, 0.014],
      [wide * 0.28 + 0.052, 0, 0.15, 0.008, 0.014],
      [wide * 0.28, 0.052, 0.15, 0.008, 0.014],
      [0, 0.092, 0.15, 0.008, 0.014],
      [-wide * 0.28, 0.052, 0.15, 0.008, 0.014],
      [-wide * 0.28 - 0.052, 0, 0.15, 0.008, 0.014],
      [-wide * 0.28, -0.052, 0.15, 0.008, 0.014],
    ],
    { steps: 24, sides: 4, across: [0, 0, 1] },
  )
}

/** An exhaust pipe through these places, blue from heat at its end. */
export function pipe(
  c: Clay,
  way: readonly Triple[],
  r: number,
  tone: Hue = '#cdd4df',
  mouth = 1.35,
) {
  const n = way.length
  const last = way[n - 1]
  const prev = way[n - 2]
  const d = new T.Vector3(
    last[0] - prev[0],
    last[1] - prev[1],
    last[2] - prev[2],
  ).normalize()
  steel(c, 0.8).skin(
    tone,
    way.map((p): Rib => [p[0], p[1], p[2], r]),
    { steps: n * 5 },
  )
  // The last stretch is hot, and flares into a lip with darkness inside.
  const tip = c
    .as(MAT.metal, 0.85, 0, 0.8)
    .toward(last, [last[0] + d.x, last[1] + d.y, last[2] + d.z])
  tip.lathe(tone, 0, -0.1, 0, [
    [r * 1.04, 0],
    [r * mouth * 0.96, 0.05],
    [r * mouth, 0.12],
    [r * mouth * 0.98, 0.135],
    [r * mouth * 0.88, 0.135],
    [r * mouth * 0.8, 0.09],
  ])
  c.as(MAT.rubber, 0)
    .toward(last, [last[0] + d.x, last[1] + d.y, last[2] + d.z])
    .disc('#08090f', 0, 0.012, 0, r * mouth * 0.84, 0.01, 'y')
}

/** A round head lamp that looks along -z: a chrome cup, a bulb, thick glass. */
export function lamp(
  c: Clay,
  x: number,
  y: number,
  z: number,
  r: number,
  turn?: { x?: number; y?: number; z?: number },
) {
  const p = c.at(x, y, z, turn)
  const level = partDetail()
  chrome(p).lathe(
    '#eef2f8',
    0,
    0,
    0,
    [
      [0, -r],
      [r * 0.7, -r * 0.86],
      [r * 1.02, -r * 0.35],
      [r * 1.12, 0],
      [r * 1.1, r * 0.12],
      [r * 0.95, r * 0.12],
      [r * 0.9, 0],
    ],
    { x: -Math.PI / 2 },
  )
  lit(p, 0.35, 'dark').ball(
    '#fff3cf',
    0,
    0,
    -0.002,
    r * 0.92,
    r * 0.92,
    r * 0.3,
  )
  if (level < 2) {
    // Ribs across the glass.
    for (const k of [-0.5, 0, 0.5])
      chrome(p).soft(
        '#ffffff',
        k * r,
        0,
        -r * 0.29,
        r * 0.05,
        r * 1.5 * Math.sqrt(1 - k * k),
        r * 0.05,
        0.002,
      )
  }
}

/** A brake lamp that looks back. */
export function tailLamp(
  c: Clay,
  x: number,
  y: number,
  z: number,
  r = 0.06,
  turn?: { x?: number; y?: number; z?: number },
  size: [number, number] = [1, 1],
) {
  const p = c.at(x, y, z, turn, [size[0], size[1], 1])
  chrome(p).lathe(
    '#dfe5ee',
    0,
    0,
    0,
    [
      [r * 1.25, -0.03],
      [r * 1.28, 0.004],
      [r * 1.12, 0.018],
      [r * 1.0, 0.004],
    ],
    { x: Math.PI / 2 },
  )
  lit(p, 0.2, 'brake').ball(
    '#ff2a1c',
    0,
    0,
    0.004,
    r * 1.04,
    r * 1.04,
    r * 0.42,
  )
}

/** A padded seat that wraps round the driver's hips. */
export function bucket(
  c: Clay,
  tone: Hue,
  trim: Hue,
  [y, z, w, d]: [number, number, number, number],
  tall = 0.2,
  aside = 0,
) {
  const n = 12
  const place = (k: number, dy: number, out: number): Triple => {
    const a = -0.35 + (k * (Math.PI + 0.7)) / 1
    return [
      aside + Math.cos(a) * (w + out),
      y + dy + 0.09 * Math.sin(Math.max(0, Math.min(Math.PI, a))),
      z + Math.sin(a) * (d + out),
    ]
  }
  hide(c).skin(
    tone,
    Array.from({ length: n + 1 }, (_, i): Rib => {
      const k = i / n
      const end = i % n === 0 ? 0.6 : 1
      return [...place(k, 0, 0), 0.062 * end, tall * 0.5 * end]
    }),
    { steps: 20, across: [0, 0, 1], square: 2.6, sides: 12 },
  )
  if (partDetail() > 2) return
  // Piping along the top, and rows of stitches.
  hide(c).skin(
    trim,
    Array.from({ length: n + 1 }, (_, i): Rib => [
      ...place(i / n, tall * 0.5 - 0.004, 0),
      0.016,
    ]),
    { steps: 20, sides: 6 },
  )
  if (partDetail() > 1) return
  for (const k of [0.2, 0.32, 0.44, 0.56, 0.68, 0.8])
    c.as(MAT.stitch, 0.3).skin(
      { a: tone, b: trim, m: -1 },
      [
        [...place(k, tall * 0.42, 0.055), 0.008],
        [...place(k, 0, 0.066), 0.008],
        [...place(k, -tall * 0.42, 0.055), 0.008],
      ],
      { steps: 6, sides: 4 },
    )
}

/** Rows of louvres to let hot air out. They face up. */
export function louvres(
  c: Clay,
  x: number,
  y: number,
  z: number,
  w: number,
  n: number,
  gap = 0.055,
  turn?: { x?: number; y?: number; z?: number },
) {
  if (partDetail() > 2) return
  const p = c.at(x, y, z, turn)
  for (let i = 0; i < n; i++) {
    p.as(MAT.rubber, 0).soft(
      GAP,
      0,
      0.002,
      i * gap,
      w,
      0.008,
      gap * 0.55,
      0.003,
    )
    p.soft(
      '#2a2f3f',
      0,
      0.012,
      i * gap - gap * 0.2,
      w * 1.02,
      0.008,
      gap * 0.5,
      0.003,
      { x: 0.35 },
    )
  }
}

/** A mesh of wire in a frame, for grilles. It looks along -z. */
export function grille(
  c: Clay,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bars = 7,
  frame: Hue = '#dfe5ee',
) {
  const p = c.at(x, y, z)
  p.as(MAT.rubber, 0).soft(GAP, 0, 0, 0.012, w, h, 0.02, 0.01)
  const n = partDetail() > 2 ? 3 : bars
  for (let i = 0; i < n; i++)
    chrome(p).soft(
      frame,
      ((i + 0.5) / n - 0.5) * w * 0.96,
      0,
      -0.004,
      w * 0.018 + 0.006,
      h * 0.92,
      0.016,
      0.004,
    )
  for (const s of [-1, 1]) {
    chrome(p).soft(frame, 0, (s * h) / 2, 0, w + 0.03, 0.022, 0.036, 0.008)
    chrome(p).soft(frame, (s * w) / 2, 0, 0, 0.022, h + 0.02, 0.036, 0.008)
  }
}

/** An aerial with a pennant that whips. */
export function aerial(
  tub: T.Object3D,
  moves: Move[],
  at: Triple,
  long: number,
  draw?: (c: Clay) => void,
) {
  const base = limb(tub, ...at, (c) =>
    steel(c, 0.8).rod(
      '#c9d0dc',
      [0, 0, 0],
      [0, long * 0.55, 0],
      0.008,
      0.006,
      5,
    ),
  )
  const top = limb(base, 0, long * 0.55, 0, (c) => {
    steel(c, 0.8).rod(
      '#c9d0dc',
      [0, 0, 0],
      [0, long * 0.45, 0],
      0.006,
      0.004,
      5,
    )
    draw?.(c.at(0, long * 0.45, 0))
  })
  moves.push(({ t, pace, turn, lag, bump = 0 }) => {
    base.rotation.x = pace * 0.22 + 0.05 * Math.sin(t * 23) * pace + bump * 0.2
    base.rotation.z = (turn - lag) * 0.35
    top.rotation.x = pace * 0.35 + 0.1 * Math.sin(t * 23 - 0.8) * pace
    top.rotation.z = (turn - lag) * 0.5
  })
  return top
}

/** A bar bent through these places, with a bracket where each end is fixed. */
export function bar(
  c: Clay,
  tone: Hue,
  way: readonly Triple[],
  r = 0.03,
  mat: (c: Clay) => Clay = (p) => steel(p, 0.8),
) {
  mat(c).skin(
    tone,
    way.map((p): Rib => [...p, r]),
    { steps: way.length * 4, across: [0, 0.3, 1] },
  )
  for (const p of [way[0], way[way.length - 1]])
    rubber(c).ball('#20253a', ...p, r * 1.5)
}

/** The floor: a tray with rails along its sides and fins below its tail. */
export function tray(
  c: Clay,
  w: number,
  front: number,
  back: number,
  y = 0.27,
) {
  const long = back - front
  const z = (front + back) / 2
  c.as(MAT.plain, 0.35).soft('#1a1d29', 0, y, z, w, 0.06, long, 0.02)
  c.both((p) => {
    steel(p, 0.6).rod(
      '#7f889a',
      [w / 2 - 0.02, y + 0.03, front + 0.05],
      [w / 2 - 0.02, y + 0.03, back - 0.05],
      0.026,
    )
    if (partDetail() < 3)
      for (const x of [0.1, 0.24])
        p.as(MAT.plain, 0.35).soft(
          '#262b3b',
          x,
          y - 0.03,
          back - 0.06,
          0.014,
          0.09,
          0.24,
          0.005,
        )
  })
}

/** The padded lip round the seat, with stitches over it. */
export function lip(
  c: Clay,
  tone: Hue,
  trim: Hue,
  [y, z, w, d]: [number, number, number, number],
  thick = 0.045,
) {
  const p = c.at(0, y, z, {}, [w, 1, d])
  hide(p).hoop(tone, 0, 0, 0, 1, thick)
  c.as(MAT.cloth, 0.05).disc('#12141f', 0, y - 0.01, z, Math.min(w, d), 0.01)
  if (partDetail() > 1) return
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU
    c.as(MAT.stitch, 0.3).rod(
      trim,
      [Math.sin(a) * w * 1.012, y + thick, z + Math.cos(a) * d * 1.012],
      [
        Math.sin(a + 0.05) * w * 1.08,
        y + thick * 0.55,
        z + Math.cos(a + 0.05) * d * 1.08,
      ],
      0.005,
      0.005,
      4,
    )
  }
}

/** A licence plate with two bolts, seen from behind. */
export function licence(
  c: Clay,
  who: number,
  x: number,
  y: number,
  z: number,
  w = 0.4,
  tip = 0,
) {
  const p = c.at(x, y, z, { x: tip })
  chrome(p).soft('#dfe5ee', 0, 0, 0, w + 0.03, w / 4 + 0.03, 0.02, 0.008)
  label(p, `plate${who}`, 0, 0, 0.0125, w, w / 4)
  for (const s of [-1, 1])
    bolt(p, [s * w * 0.46, w * 0.085, 0.012], [0, 0, 1], 0.007)
}

/** Dials on a small hood, tipped toward whoever sits behind them. */
export function dash(c: Clay, y: number, z: number, tone: Hue, x = 0) {
  if (partDetail() > 2) return
  const p = c.at(x, y, z, { x: -0.7 })
  hide(p).soft(tone, 0, 0, -0.02, 0.44, 0.17, 0.07, 0.03)
  for (const [at, r] of [
    [0, 0.075],
    [-0.145, 0.052],
    [0.145, 0.052],
  ]) {
    chrome(p).hoop('#e8edf5', at, 0, 0.018, r, 0.009, { x: Math.PI / 2 })
    label(p, 'dial', at, 0, 0.0185, r * 2, r * 2)
  }
}

/** A mirror on a stalk. */
export function mirror(c: Clay, from: Triple, to: Triple, tone: Hue) {
  if (partDetail() > 2) return
  steel(c, 0.8).rod('#c9d0dc', from, to, 0.012)
  const p = c.at(...to, { y: -0.25 })
  paint(p, 0.4).ball(tone, 0.02, 0.01, -0.012, 0.075, 0.05, 0.045)
  chrome(p).ball('#f4f8ff', 0.02, 0.01, 0.022, 0.062, 0.039, 0.016)
}

/** Stripes along the top of a hull, `half` wide on each side of its middle. */
export const striped =
  (base: Hue, tone: Hue, half: number, under?: Hue, below = 0): SkinPaint =>
  (_u, a, x, y) =>
    under && y < below + 0.03
      ? split(under, base, (y - below) * 30)
      : split(base, tone, Math.sin(a) > 0.1 ? (half - Math.abs(x)) * 26 : -1)

/** Two tones with a sharp line where this is nought. */
export const twoTone =
  (a: Hue, b: Hue, m: (x: number, y: number, z: number) => number): SkinPaint =>
  (_u, _a, x, y, z) =>
    split(a, b, m(x, y, z))

export type { Paint }
