import * as T from 'three'
import { type Bag, hash, ink, KIND } from '../../../gp/mesh'

/**
 * Cardboard. Everything in the box fort is folded, taped and cut from sheets
 * of it: flat pieces with a front, a back, holes with ragged rims, and along
 * every cut the waves between the two liners.
 */

export type P2 = readonly [number, number]
export type V3 = readonly [number, number, number]

export const TAPE = KIND.tape
export const FOIL = KIND.foil
export const BULB = KIND.bulb

/** Thickness of a sheet, and metres from one wave of its core to the next. */
export const THICK = 0.12
const WAVE = 0.22
const LINER = 0.024
/** Sides of one wave. */
const BENDS = 4

/** Where a flat piece lies: a corner, then its right and its up, each 1 long. */
export type Frame = { o: V3; u: V3; v: V3 }

const add = (p: V3, d: V3, k: number): V3 => [
  p[0] + d[0] * k,
  p[1] + d[1] * k,
  p[2] + d[2] * k,
]
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

/** A frame that stands upright at x, z and looks along `yaw` from there. */
export const upright = (x: number, y: number, z: number, turn = 0): Frame => ({
  o: [x, y, z],
  u: [Math.cos(turn), 0, -Math.sin(turn)],
  v: [0, 1, 0],
})

/** A frame that lies on its back, looking up. Its `v` runs towards -z. */
export const lying = (x: number, y: number, z: number, turn = 0): Frame => ({
  o: [x, y, z],
  u: [Math.cos(turn), 0, -Math.sin(turn)],
  v: [-Math.sin(turn), 0, -Math.cos(turn)],
})

export type CardOpts = {
  thick?: number
  holes?: readonly (readonly P2[])[]
  /** Which way the ribs run: up the piece or across it. */
  ribs?: 'u' | 'v'
  back?: string
  /** No waves along its rim: it is folded there, not cut. */
  folded?: boolean
  /** Paint on something else: one face, no back and no rim. */
  flat?: boolean
  /**
   * Sides of the outline whose waves are modelled, counted from its first
   * corner. Those of all others are only painted on. All of them if left out.
   */
  waves?: readonly number[]
}

const tone = new T.Color()

/** A flat piece of card. The outline runs anticlockwise in metres of u and v. */
export function card(
  b: Bag,
  color: string,
  { o, u, v }: Frame,
  outline: readonly P2[],
  opts: CardOpts = {},
) {
  const { thick = THICK, holes = [], ribs = 'v', back = color, folded } = opts
  const { waves, flat } = opts
  const n = unit(cross(u, v))
  const rim = outline.map(([x, y]) => new T.Vector2(x, y))
  if (T.ShapeUtils.area(rim) < 0) rim.reverse()
  const cuts = holes.map((h) => {
    const p = h.map(([x, y]) => new T.Vector2(x, y))
    // Holes run the other way round.
    if (T.ShapeUtils.area(p) > 0) p.reverse()
    return p
  })
  const kind = b.kind
  const faces = T.ShapeUtils.triangulateShape(rim, cuts)
  const all = [rim, ...cuts].flat()
  const along = ribs === 'v' ? v : u
  for (const s of flat ? [1] : [1, -1]) {
    const c = ink(s > 0 ? color : back)
    const g = b.grain(n[0] * s, n[1] * s, n[2] * s, ...along)
    const at = all.map((p) => {
      const q = add(add(add(o, u, p.x), v, p.y), n, s > 0 ? 0 : -thick)
      return b.put(...q, n[0] * s, n[1] * s, n[2] * s, g, c, s > 0 ? 1 : 0.86)
    })
    for (const [i, j, k] of faces)
      if (s > 0) b.both(at[i], at[j], at[k])
      else b.both(at[i], at[k], at[j])
  }
  for (const line of flat ? [] : [rim, ...cuts]) {
    let run = 0
    for (let i = 0; i < line.length; i++) {
      const p = line[i]
      const q = line[(i + 1) % line.length]
      const l = p.distanceTo(q)
      if (l < 1e-4) continue
      const du = (q.x - p.x) / l
      const dv = (q.y - p.y) / l
      const way = unit(add([u[0] * du, u[1] * du, u[2] * du], v, dv))
      const out = cross(way, n)
      const from = add(add(o, u, p.x), v, p.y)
      const deep = !waves || line !== rim || waves.includes(i)
      const how = folded ? 'folded' : deep ? 'waves' : 'paint'
      edge(b, color, from, way, out, n, l, thick, run, how)
      run += l
    }
  }
  b.kind = kind
}

/** One stretch of rim: two liners and the wave of the core between them. */
function edge(
  b: Bag,
  color: string,
  from: V3,
  way: V3,
  out: V3,
  n: V3,
  long: number,
  thick: number,
  run: number,
  how: 'folded' | 'waves' | 'paint',
) {
  const g = b.grain(...out, ...way)
  const spot = (a: number, deep: number, down: number, c: T.Color, k = 1) => {
    const p = add(add(add(from, way, a), n, -deep), out, -down)
    return b.put(...p, ...out, g, c, k)
  }
  type Face = (i: number, j: number, k: number) => void
  const strip = (d0: number, d1: number, down: number, c: T.Color, f: Face) => {
    const p = spot(0, d0, down, c)
    const q = spot(long, d0, down, c)
    const r = spot(long, d1, down, c)
    const s = spot(0, d1, down, c)
    f(p, s, r)
    f(p, r, q)
  }
  const pale = tone.set(color).lerp(ink('#f0cf9c'), 0.35).clone()
  if (how === 'folded' || !b.fine || thick < 0.07 || long < 0.02) {
    strip(0, thick, 0, how === 'folded' ? ink(color) : pale, b.both)
    return
  }
  const kind = b.kind
  if (how === 'paint') {
    b.kind = KIND.flute
    const at = b.corners
    strip(0, thick, 0, pale, b.both)
    // Shifts the painted boards, 12 cm each in the world, onto this one.
    const { raw } = b.pos
    const spots = [0, 3].map((i) => [0, 1, 2].map((k) => raw[(at + i) * 3 + k]))
    const [p, q] = spots
    const d = p.map((v, k) => v - q[k])
    const l = Math.hypot(...d) || 1
    const k = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / l / THICK
    for (let i = 0; i < 4; i++) b.fx.raw[(at + i) * 4 + 1] = Math.ceil(k) - k
    b.kind = kind
    return
  }
  strip(0, thick, 0, ink('#a97c4c'), b.rest)
  strip(0, LINER, 0, pale, b.near)
  strip(thick - LINER, thick, 0, pale, b.near)
  strip(LINER, thick - LINER, 0.05, ink('#4a3018'), b.near)
  b.kind = KIND.plain
  const many = Math.max(1, Math.round((long / WAVE) * BENDS))
  const mid = thick / 2
  const swing = mid - LINER
  const half = 0.013
  let old: number[] = []
  for (let i = 0; i <= many; i++) {
    const a = (long * i) / many
    const w = Math.sin(((run + a) / WAVE) * Math.PI * 2) * swing
    const now = [
      spot(a, mid + w - half, 0, pale),
      spot(a, mid + w + half, 0, pale),
    ]
    if (i) {
      b.near(old[0], old[1], now[1])
      b.near(old[0], now[1], now[0])
    }
    old = now
  }
  b.kind = kind
}

/** A rectangle from 0, 0. */
export const rect = (w: number, h: number, x = 0, y = 0): P2[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
]

/** An outline cut with a knife by a child: each side in uneven bites. */
export function ragged(
  line: readonly P2[],
  amp: number,
  seed: number,
  bite = 0.4,
) {
  const out: P2[] = []
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    const n = Math.max(1, Math.round(l / bite))
    const [nx, ny] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]
    for (let k = 0; k < n; k++) {
      const u =
        k / n + (k ? (hash(seed + i * 7 + k * 3.3) - 0.5) * (0.6 / n) : 0)
      const j = (hash(seed * 1.7 + i * 13 + k) - 0.5) * 2 * amp
      out.push([
        p[0] + (q[0] - p[0]) * u + nx * j,
        p[1] + (q[1] - p[1]) * u + ny * j,
      ])
    }
  })
  return out
}

/** Round, or a polygon, star or flower if `inner` is less than 1. */
export function ring(
  x: number,
  y: number,
  rx: number,
  ry = rx,
  n = 20,
  inner = 1,
  turn = Math.PI / 2,
): P2[] {
  return Array.from({ length: n }, (_, i) => {
    const a = turn + (i / n) * Math.PI * 2
    const k = i % 2 ? inner : 1
    return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k] as const
  })
}

export const heart = (x: number, y: number, r: number): P2[] =>
  Array.from({ length: 28 }, (_, i) => {
    const a = (-i / 28) * Math.PI * 2
    return [
      x + (r * 16 * Math.sin(a) ** 3) / 16,
      y +
        (r *
          (13 * Math.cos(a) -
            5 * Math.cos(2 * a) -
            2 * Math.cos(3 * a) -
            Math.cos(4 * a))) /
          16,
    ] as const
  })

/** An arch: straight up to `h - w / 2`, then round. */
export const arch = (x: number, y: number, w: number, h: number): P2[] => {
  const r = w / 2
  const top: P2[] = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI
    return [x + r + Math.cos(a) * r, y + h - r + Math.sin(a) * r] as const
  })
  return [[x, y], [x + w, y], ...top]
}

/**
 * A flap that hangs on a fold: from `o` along `u` for `wide` metres, `long`
 * metres in the direction that `lift` radians turn `out` toward `up`, and
 * then it curls a little further.
 */
export function flap(
  b: Bag,
  color: string,
  o: V3,
  u: V3,
  out: V3,
  up: V3,
  wide: number,
  long: number,
  lift: number,
  { curl = 0.12, slant = 0.06, rough = false } = {},
) {
  const parts = b.fine ? 3 : 1
  let at = o
  let inset = 0
  for (let i = 0; i < parts; i++) {
    const a = lift + curl * i
    const v = unit(
      add(
        [out[0] * Math.cos(a), out[1] * Math.cos(a), out[2] * Math.cos(a)],
        up,
        Math.sin(a),
      ),
    )
    const l = long / parts
    const next = inset + slant * l
    card(
      b,
      color,
      { o: at, u, v },
      [
        [inset, 0],
        [wide - inset, 0],
        [wide - next, l],
        [next, l],
      ],
      {
        ribs: 'v',
        waves: rough ? [] : i + 1 < parts ? [1, 3] : [1, 2, 3],
      },
    )
    inset = next
    at = add(at, v, l)
  }
}

/** Parcel tape in place of a line from p to q on a face that looks along n. */
export function tape(
  b: Bag,
  p: V3,
  q: V3,
  n: V3,
  wide: number,
  color = '#c08a4c',
  seed = 0,
  /** Torn off at a dispenser with teeth at the start and at the end. */
  torn: readonly [boolean, boolean] = [true, true],
) {
  const kind = b.kind
  const d: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
  const long = Math.hypot(...d)
  const v = unit(d)
  const u = cross(v, n)
  const teeth = Math.max(4, Math.round(wide / 0.09))
  const end = (y: number, out: number, tear: boolean): P2[] =>
    Array.from({ length: teeth + 1 }, (_, i) => [
      (i / teeth - 0.5) * wide,
      y + (tear && i % 2 ? out * 0.05 : 0) + (hash(seed + i) - 0.5) * 0.02,
    ])
  const line = [...end(0, -1, torn[0]), ...end(long, 1, torn[1]).reverse()]
  b.kind = TAPE
  const at = add(p, n, 0.012)
  const c = ink(color)
  const g = b.grain(...n, ...v)
  const pts = line.map(([x, y]) => new T.Vector2(x, y))
  if (T.ShapeUtils.area(pts) < 0) pts.reverse()
  const vs = pts.map((r) => {
    const s = add(add(at, u, r.x), v, r.y)
    return b.put(...s, ...n, g, c)
  })
  for (const [i, j, k] of T.ShapeUtils.triangulateShape(pts, []))
    b.both(vs[i], vs[j], vs[k])
  b.kind = kind
}
