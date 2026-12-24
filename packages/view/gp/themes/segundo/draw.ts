import type { GpSample } from '../../../../gp/types'
import { type Bag, ease, hash2, ink, KIND } from '../../mesh'
import type { Site, Stage } from '../../stage'

/** The colours of the whole place: jet-age orange, teal, sky white, sand. */
export const C = {
  white: '#f7f4ec',
  cloud: '#e6ebee',
  steel: '#aeb9c4',
  slate: '#5b6675',
  ink: '#20262f',
  orange: '#ff7a2f',
  rust: '#d9551f',
  teal: '#1fa7a0',
  deep: '#0f5e63',
  yellow: '#ffc42e',
  red: '#e5382f',
  blue: '#2f7fd0',
  sand: '#ecd6a4',
  cream: '#fff3dc',
  wood: '#b97c44',
  glass: '#9fe0ea',
  lamp: '#ffe9a8',
} as const

/** What a cross-section needs to know of the line that it follows. */
/** Needles of fir, for Christmas. */
export const FIR = ['#1f6b41', '#2a7d4c', '#185a36']

export type Along = Pick<GpSample, 'x' | 'y' | 'z' | 'nx' | 'nz'>
/** A corner of a cross-section: metres right of the middle, then up. */
export type Corner = readonly [lat: number, up: number]
export type Skin = {
  color: string
  kind?: number
  glow?: number
  shade?: number
}

/**
 * Runs a cross-section along the road. Going left to right makes a floor that
 * shows from above; right to left, a ceiling that shows from below. `base` is
 * the height that the corners count from: the road's own unless given.
 */
export function loft(
  stage: Stage,
  s0: number,
  s1: number,
  step: number,
  shape: readonly Corner[] | ((s: number) => readonly Corner[]),
  paint: (i: number, k: number, s: number) => Skin | null,
  {
    base,
    far = true,
    near = true,
    along = (s: number) => between(stage, s),
  }: {
    base?: number
    far?: boolean
    near?: boolean
    /** Another line to follow than the road's own. */
    along?: (s: number) => Along
  } = {},
) {
  const run = (bag: 0 | 1, stride: number) => {
    let k = 0
    for (let s = s0; s < s1 - 0.01; s += stride, k++) {
      const e = Math.min(s1, s + stride)
      const p = along(s)
      const q = along(e)
      const a = typeof shape === 'function' ? shape(s) : shape
      const z = typeof shape === 'function' ? shape(e) : shape
      const b = stage.plot.at(s + 0.01)[bag]
      for (let i = 0; i + 1 < a.length; i++) {
        const skin = paint(i, k, s)
        if (!skin) continue
        b.kind = skin.kind ?? KIND.plain
        b.glow = skin.glow ?? 0
        const c = ink(skin.color)
        const at = (o: Along, [lat, up]: Corner) =>
          b.vert(
            o.x - o.nx * lat,
            (base ?? o.y) + up,
            o.z - o.nz * lat,
            c,
            skin.shade ?? 1,
          )
        b.quad(at(p, a[i]), at(p, a[i + 1]), at(q, z[i]), at(q, z[i + 1]))
      }
      b.kind = KIND.plain
      b.glow = 0
    }
  }
  if (near) run(0, step)
  if (far) run(1, step * 2)
}

/** The road at any station, between samples too. */
export function between(stage: Stage, s: number): GpSample {
  const { samples } = stage.track
  const n = samples.length
  const i = ((Math.floor(s / 2) % n) + n) % n
  const a = samples[i]
  const b = samples[(i + 1) % n]
  const u = s / 2 - Math.floor(s / 2)
  const out = { ...a, s }
  for (const k of ['x', 'y', 'z', 'tx', 'ty', 'tz', 'nx', 'ny', 'nz'] as const)
    out[k] = a[k] + (b[k] - a[k]) * u
  return out
}

/** A place anywhere, belonging to the road that passes nearest. */
export function anywhere(
  stage: Stage,
  x: number,
  y: number | null,
  z: number,
  yaw = 0,
): Site {
  const { p } = stage.land.nearest(x, z)
  return { x, y: y ?? stage.land.height(x, z), z, yaw, s: p.s, p }
}

/** A place on the road's frame, level, facing drivers: +z looks back at them. */
export function across(stage: Stage, s: number, lat: number, up = 0): Site {
  const p = between(stage, s)
  return {
    x: p.x - p.nx * lat,
    y: p.y + up,
    z: p.z - p.nz * lat,
    yaw: p.yaw,
    s,
    p,
  }
}

/** Level paving between two corners, in square slabs. */
export function pave(
  stage: Stage,
  [x0, z0, x1, z1]: readonly [number, number, number, number],
  y: number,
  size: number,
  paint: (x: number, z: number, i: number, j: number) => string | null,
  kind: number = KIND.road,
) {
  const nx = Math.max(1, Math.round((x1 - x0) / size))
  const nz = Math.max(1, Math.round((z1 - z0) / size))
  const dx = (x1 - x0) / nx
  const dz = (z1 - z0) / nz
  const { land } = stage
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * dx
      const z = z0 + j * dz
      const color = paint(x + dx / 2, z + dz / 2, i, j)
      if (!color) continue
      const { p } = land.nearest(x + dx / 2, z + dz / 2)
      const c = ink(color)
      stage.plot.both(p.s, (b) => {
        b.kind = kind
        const v = (px: number, pz: number) =>
          b.vert(px, y, pz, c, land.shadeAt(px, pz))
        b.quad(v(x, z + dz), v(x + dx, z + dz), v(x, z), v(x + dx, z))
        b.kind = KIND.plain
      })
    }
}

/** A painted line on level ground, in pieces that fall into their stretch. */
export function stripe(
  stage: Stage,
  color: string,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  wide: number,
  dash = 0,
  glow = 0,
) {
  const len = Math.hypot(x1 - x0, z1 - z0) || 1
  const ux = (x1 - x0) / len
  const uz = (z1 - z0) / len
  const run = dash || 12
  const c = ink(color)
  for (let d = 0; d < len; d += dash ? run * 2 : run) {
    const e = Math.min(len, d + run)
    const { p } = stage.land.nearest(x0 + ux * d, z0 + uz * d)
    stage.plot.both(p.s, (b) => {
      b.glow = glow
      const v = (a: number, o: number) =>
        b.vert(
          x0 + ux * a - uz * o * (wide / 2),
          y,
          z0 + uz * a + ux * o * (wide / 2),
          c,
        )
      b.quad(v(d, -1), v(d, 1), v(e, -1), v(e, 1))
      b.glow = 0
    })
  }
}

export type Ring = readonly [z: number, rx: number, ry: number, y: number]

/**
 * A long body made of rings, nose first: fuselages, engines, whales. Its nose
 * points to -z. `paint` gets the ring, the side and the angle: 0 is to the
 * right, a quarter turn is up.
 */
export function hull(
  b: Bag,
  rings: readonly Ring[],
  sides: number,
  /** No colour leaves a gap. */
  paint: (ring: number, angle: number, side: number) => string | null,
  x = 0,
  shade: (angle: number) => number = (a) => 0.86 + 0.14 * Math.sin(a),
) {
  for (let j = 0; j + 1 < rings.length; j++) {
    const [z0, ax, ay, ya] = rings[j]
    const [z1, bx, by, yb] = rings[j + 1]
    for (let k = 0; k < sides; k++) {
      const a0 = (k / sides) * Math.PI * 2
      const a1 = ((k + 1) / sides) * Math.PI * 2
      const color = paint(j, (a0 + a1) / 2, k)
      if (!color) continue
      const c = ink(color)
      const at = (a: number, rx: number, ry: number, y: number, z: number) =>
        b.vert(x + Math.cos(a) * rx, y + Math.sin(a) * ry, z, c, shade(a))
      const p0 = at(a0, ax, ay, ya, z0)
      const p1 = at(a1, ax, ay, ya, z0)
      const q0 = at(a0, bx, by, yb, z1)
      const q1 = at(a1, bx, by, yb, z1)
      if (ax > 1e-4 || ay > 1e-4) b.tri(p0, p1, q1)
      if (bx > 1e-4 || by > 1e-4) b.tri(p0, q1, q0)
    }
  }
}

type Rib = readonly [x: number, y: number, front: number, back: number]

/** A wing between two ribs, thick in the middle, with its own tip colour. */
export function wing(
  b: Bag,
  root: Rib,
  tip: Rib,
  thick: number,
  top: string,
  under: string,
  edge = top,
) {
  const point = (r: Rib, u: number, up: number, t: number, c: string) =>
    b.vert(
      r[0],
      r[1] + up * t * 0.5,
      r[2] + (r[3] - r[2]) * u,
      ink(c),
      up > 0 ? 1 : 0.8,
    )
  const thin = thick * 0.45
  // Leading edge, thickest line, trailing edge.
  const us = [0, 0.32, 1]
  const flip = tip[0] < root[0]
  const quad = (p: number, q: number, r: number, s: number) => {
    if (flip) b.idx.push(p, r, q, q, r, s)
    else b.idx.push(p, q, r, q, s, r)
  }
  for (const up of [1, -1])
    for (let i = 0; i < 2; i++) {
      const c = i === 0 && up > 0 ? edge : up > 0 ? top : under
      const h = (k: number) => (k === 1 ? 1 : 0)
      const v = [
        point(root, us[i], up * h(i), thick, c),
        point(root, us[i + 1], up * h(i + 1), thick, c),
        point(tip, us[i], up * h(i), thin, c),
        point(tip, us[i + 1], up * h(i + 1), thin, c),
      ]
      if (up > 0) quad(v[1], v[0], v[3], v[2])
      else quad(v[0], v[1], v[2], v[3])
    }
}

/** An upright fin: a side view of [z, y] corners, `wide` metres thick. */
export function fin(
  b: Bag,
  color: string,
  corners: readonly (readonly [z: number, y: number])[],
  wide: number,
  x = 0,
) {
  const c = ink(color)
  const n = corners.length
  let area = 0
  for (let i = 0; i < n; i++) {
    const [z0, y0] = corners[i]
    const [z1, y1] = corners[(i + 1) % n]
    area += z0 * y1 - z1 * y0
  }
  const list = area > 0 ? corners : [...corners].reverse()
  for (const side of [-1, 1]) {
    const v = list.map(([z, y]) => b.vert(x + (side * wide) / 2, y, z, c))
    for (let i = 1; i + 1 < n; i++)
      if (side < 0) b.tri(v[0], v[i], v[i + 1])
      else b.tri(v[0], v[i + 1], v[i])
  }
  for (let i = 0; i < n; i++) {
    const [z0, y0] = list[i]
    const [z1, y1] = list[(i + 1) % n]
    const v = [
      b.vert(x - wide / 2, y0, z0, c, 0.9),
      b.vert(x + wide / 2, y0, z0, c, 0.9),
      b.vert(x - wide / 2, y1, z1, c, 0.9),
      b.vert(x + wide / 2, y1, z1, c, 0.9),
    ]
    b.idx.push(v[0], v[1], v[3], v[0], v[3], v[2])
  }
}

const GRID = 11
const beds = new WeakMap<Stage, (x: number, z: number) => number>()

/**
 * Height of the ground as it is drawn. The course draws wild ground as
 * triangles 11 m wide, which can pass a metre from `land.height`. Paths and
 * other flat things lie on the triangles.
 */
export function bedOf(stage: Stage) {
  const old = beds.get(stage)
  if (old) return old
  const { land } = stage
  const [ox, oz] = [land.x0 - 150, land.z0 - 150]
  const seen = new Map<number, [number, number, number]>()
  const node = (i: number, j: number) => {
    const key = i * 4096 + j
    let n = seen.get(key)
    if (!n) {
      const x = ox + i * GRID + (hash2(i, j) - 0.5) * 3.4
      const z = oz + j * GRID + (hash2(j + 50, i) - 0.5) * 3.4
      const { d } = land.nearest(x, z, true)
      n = [x, land.height(x, z) - 2.4 * (1 - ease(1, 11, d)), z]
      seen.set(key, n)
    }
    return n
  }
  const at = (x: number, z: number) => {
    const ci = Math.floor((x - ox) / GRID)
    const cj = Math.floor((z - oz) / GRID)
    for (let ring = 0; ring < 2; ring++)
      for (let j = cj - ring; j <= cj + ring; j++)
        for (let i = ci - ring; i <= ci + ring; i++) {
          const a = node(i, j)
          const b = node(i + 1, j)
          const c = node(i, j + 1)
          const d = node(i + 1, j + 1)
          const two = (i + j) % 2 ? [a, c, b, b, c, d] : [a, c, d, a, d, b]
          for (const k of [0, 3]) {
            const [p, q, r] = two.slice(k, k + 3)
            const area =
              (q[0] - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (q[2] - p[2])
            const u =
              ((x - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (z - p[2])) / area
            const v =
              ((q[0] - p[0]) * (z - p[2]) - (x - p[0]) * (q[2] - p[2])) / area
            if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue
            return p[1] + (q[1] - p[1]) * u + (r[1] - p[1]) * v
          }
        }
    return land.height(x, z)
  }
  beds.set(stage, at)
  return at
}

/** A path, street or boardwalk that follows wild ground. */
export function trail(
  stage: Stage,
  points: readonly (readonly [number, number])[],
  wide: number,
  paint: (k: number, lane: number) => string,
  kind: number = KIND.road,
  lift = 0.12,
) {
  const bed = bedOf(stage)
  const lanes = Math.max(2, Math.round(wide / 2.4))
  let k = 0
  for (let i = 0; i + 1 < points.length; i++) {
    const [x0, z0] = points[i]
    const [x1, z1] = points[i + 1]
    const len = Math.hypot(x1 - x0, z1 - z0)
    const n = Math.max(1, Math.round(len / 3))
    const side = (j: number) => {
      // Neighbouring pieces meet at half the angle between them.
      const a = points[Math.max(0, j - 1)]
      const b = points[Math.min(points.length - 1, j + 1)]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
    }
    const [n0, n1] = [side(i), side(i + 1)]
    const row = (u: number) => {
      const x = x0 + (x1 - x0) * u
      const z = z0 + (z1 - z0) * u
      const nx = n0[0] + (n1[0] - n0[0]) * u
      const nz = n0[1] + (n1[1] - n0[1]) * u
      return Array.from({ length: lanes + 1 }, (_, l) => {
        const o = (l / lanes - 0.5) * wide
        const [px, pz] = [x + nx * o, z + nz * o]
        return [px, bed(px, pz) + lift, pz] as const
      })
    }
    for (let j = 0; j < n; j++, k++) {
      const a = row(j / n)
      const b = row((j + 1) / n)
      const { p } = stage.land.nearest(a[0][0], a[0][2])
      stage.plot.both(p.s, (bag) => {
        bag.kind = kind
        for (let l = 0; l < lanes; l++) {
          const c = ink(paint(k, l))
          const v = (q: readonly [number, number, number]) =>
            bag.vert(q[0], q[1], q[2], c)
          bag.quad(v(a[l]), v(a[l + 1]), v(b[l]), v(b[l + 1]))
        }
        bag.kind = KIND.plain
      })
    }
  }
}
