import * as T from 'three'
import { type Bag, ink } from './mesh'

type P2 = readonly [number, number]
type P3 = readonly [number, number, number]

/** A shape turned on an upright axis. `profile` is [radius, height], going up. */
export function lathe(
  b: Bag,
  color: string | ((ring: number, side: number) => string),
  x: number,
  y: number,
  z: number,
  profile: readonly P2[],
  sides = 10,
  turn = 0,
) {
  const at = (r: number, h: number, k: number, c: string, shade: number) => {
    const a = turn + (k / sides) * Math.PI * 2
    return b.vert(
      x + Math.cos(a) * r,
      y + h,
      z + Math.sin(a) * r,
      ink(c),
      shade,
    )
  }
  const top = profile[profile.length - 1][1]
  const low = profile[0][1]
  const tall = top - low || 1
  for (let j = 0; j + 1 < profile.length; j++) {
    const [r0, h0] = profile[j]
    const [r1, h1] = profile[j + 1]
    const s0 = 0.82 + (0.18 * (h0 - low)) / tall
    const s1 = 0.82 + (0.18 * (h1 - low)) / tall
    for (let k = 0; k < sides; k++) {
      const c = typeof color === 'string' ? color : color(j, k)
      const q = [at(r0, h0, k, c, s0), at(r0, h0, k + 1, c, s0)]
      const p = [at(r1, h1, k, c, s1), at(r1, h1, k + 1, c, s1)]
      if (r1 > 1e-4) b.tri(q[0], p[0], p[1])
      if (r0 > 1e-4) b.tri(q[0], p[1], q[1])
    }
  }
}

/** A ball, egg or disc. */
export function ball(
  b: Bag,
  color: string | ((ring: number, side: number) => string),
  x: number,
  y: number,
  z: number,
  r: number,
  ry = r,
  sides = 10,
  rings = 6,
) {
  const profile = Array.from({ length: rings + 1 }, (_, i) => {
    const a = (i / rings - 0.5) * Math.PI
    return [Math.max(0, Math.cos(a) * r), Math.sin(a) * ry] as const
  })
  lathe(b, color, x, y, z, profile, sides)
}

/** A flat outline in x and y, given thickness from `z0` to `z1`. */
export function plate(
  b: Bag,
  color: string,
  outline: readonly P2[],
  z0: number,
  z1: number,
  edge = color,
) {
  const pts = outline.map(([x, y]) => new T.Vector2(x, y))
  const ccw = T.ShapeUtils.area(pts) > 0
  if (!ccw) pts.reverse()
  const faces = T.ShapeUtils.triangulateShape(pts, [])
  const c = ink(color)
  const e = ink(edge)
  for (const [z, front] of [
    [Math.max(z0, z1), true],
    [Math.min(z0, z1), false],
  ] as const) {
    const v = pts.map((p) => b.vert(p.x, p.y, z, c, front ? 1 : 0.9))
    for (const [i, j, k] of faces)
      if (front) b.tri(v[i], v[j], v[k])
      else b.tri(v[i], v[k], v[j])
  }
  const near = Math.max(z0, z1)
  const far = Math.min(z0, z1)
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]
    const v = [
      b.vert(p.x, p.y, near, e, 0.92),
      b.vert(q.x, q.y, near, e, 0.92),
      b.vert(q.x, q.y, far, e, 0.92),
      b.vert(p.x, p.y, far, e, 0.92),
    ]
    b.tri(v[0], v[3], v[2])
    b.tri(v[0], v[2], v[1])
  })
}

/** A pipe, cable or branch along a bent path. */
export function pipe(
  b: Bag,
  color: string,
  path: readonly P3[],
  r: number | ((u: number) => number),
  sides = 5,
) {
  const n = path.length - 1
  for (let i = 0; i < n; i++) {
    const [p, q] = [path[i], path[i + 1]]
    const r0 = typeof r === 'number' ? r : r(i / n)
    const r1 = typeof r === 'number' ? r : r((i + 1) / n)
    b.tube(color, ...p, r0, ...q, r1, sides, i === n - 1)
  }
}

/** Points along a cable that hangs between two ends. */
export function hang(p: P3, q: P3, sag: number, n: number): P3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n
    return [
      p[0] + (q[0] - p[0]) * u,
      p[1] + (q[1] - p[1]) * u - sag * 4 * u * (1 - u),
      p[2] + (q[2] - p[2]) * u,
    ] as const
  })
}

/** A wheel or hoop standing upright, its axle along x. */
export function hoop(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
  thick: number,
  wide: number,
  sides = 12,
) {
  const c = ink(color)
  const at = (k: number, out: number, dx: number) => {
    const a = (k / sides) * Math.PI * 2
    return b.vert(x + dx, y + Math.sin(a) * out, z + Math.cos(a) * out, c)
  }
  const h = wide / 2
  for (let k = 0; k < sides; k++) {
    const ring = (o0: number, x0: number, o1: number, x1: number) => {
      const v = [
        at(k, o0, x0),
        at(k + 1, o0, x0),
        at(k, o1, x1),
        at(k + 1, o1, x1),
      ]
      b.tri(v[0], v[1], v[3])
      b.tri(v[0], v[3], v[2])
    }
    ring(r, h, r, -h)
    ring(r - thick, h, r, h)
    ring(r, -h, r - thick, -h)
    ring(r - thick, -h, r - thick, h)
  }
}

/** A roof with two slopes and closed ends. The ridge runs along z. */
export function roof(
  b: Bag,
  color: string,
  y: number,
  w: number,
  d: number,
  rise: number,
  wall = color,
  over = 0.5,
) {
  const half = w / 2
  const drop = (rise / half) * over
  const thick = 0.28
  const [c, e] = [ink(color), ink(wall)]
  const z = d / 2 + over
  for (const s of [-1, 1]) {
    const eave = [s * (half + over), y - drop] as const
    const quad = (up: number, flip: boolean, shade: number) => {
      const v = [
        b.vert(eave[0], eave[1] + up, z, c, shade),
        b.vert(0, y + rise + up, z, c, shade),
        b.vert(eave[0], eave[1] + up, -z, c, shade),
        b.vert(0, y + rise + up, -z, c, shade),
      ]
      if (flip) b.quad(v[1], v[0], v[3], v[2])
      else b.quad(v[0], v[1], v[2], v[3])
    }
    quad(thick, s > 0, 1.04)
    quad(0, s < 0, 0.7)
    // The eave and the two verges.
    b.box(color, eave[0], eave[1] + thick / 2, 0, 0.12, thick + 0.12, z * 2)
    const len = Math.hypot(half + over, rise + drop)
    const a = Math.atan2(rise + drop, half + over)
    for (const end of [-z, z])
      b.box(
        color,
        eave[0] / 2,
        (eave[1] + y + rise) / 2 + thick / 2,
        end,
        len,
        thick + 0.08,
        0.14,
        { z: -s * a },
      )
  }
  for (const [end, s] of [
    [d / 2, 1],
    [-d / 2, -1],
  ]) {
    const v = [
      b.vert(-half * s, y, end, e, 0.95),
      b.vert(half * s, y, end, e, 0.95),
      b.vert(0, y + rise, end, e),
    ]
    b.tri(v[0], v[1], v[2])
  }
}
