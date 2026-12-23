import { put, sampleAt } from '../../course'
import { type Bag, ink, KIND } from '../../mesh'
import type { Draw, Stage } from '../../stage'

/** Height of the living-room floor, of the pitch and of the infield. */
export const FLOOR = 8
export const PITCH = 12
export const INFIELD = 15.4

const a = { x: 0, y: 0, z: 0 }

/** The stretch of scenery that holds a place in the house or the yard. */
export const stationAt = (z: number) => (z <= 0 ? -z : 1260 - z)

/** Draws in the house's own frame: x to the east, y above the floor. */
export function room(stage: Stage, z: number, draw: Draw) {
  prop(stage, stationAt(z), 0, FLOOR, 0, 0, draw)
}

/** Stands something at a point of the world. Its front is local +z. */
export function prop(
  stage: Stage,
  s: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  draw: Draw,
  scale = 1,
) {
  stage.plot.at(s).forEach((b, level) => {
    b.place(x, y, z, yaw, scale)
    draw(b, level === 1)
    b.home()
    b.kind = KIND.plain
    b.glow = b.sway = b.cheer = b.wet = 0
  })
}

/** The same, but only seen from near by. */
export function trinket(
  stage: Stage,
  s: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  draw: (b: Bag) => void,
  scale = 1,
) {
  const [b] = stage.plot.at(s)
  b.place(x, y, z, yaw, scale)
  draw(b)
  b.home()
  b.kind = KIND.plain
  b.glow = b.sway = b.cheer = b.wet = 0
}

/** A painted patch that follows the road, a hair above it. */
export function patch(
  stage: Stage,
  s0: number,
  s1: number,
  lat0: number,
  lat1: number,
  color: string,
  {
    lift = 0.03,
    kind = KIND.plain as number,
    step = 2,
    far = true,
    /** Shines a little of its own, for places with their own weather. */
    glow = 0,
  } = {},
) {
  const c = ink(color)
  const n = Math.max(1, Math.ceil((s1 - s0) / step))
  for (let i = 0; i < n; i++) {
    const p = sampleAt(stage.track, s0 + ((s1 - s0) * i) / n)
    const q = sampleAt(stage.track, s0 + ((s1 - s0) * (i + 1)) / n)
    const bags = stage.plot.at(p.s)
    for (const b of far ? bags : bags.slice(0, 1)) {
      b.kind = kind
      b.glow = glow
      const v = [
        [p, lat0],
        [p, lat1],
        [q, lat0],
        [q, lat1],
      ].map(([s, lat]) => {
        put(s as typeof p, lat as number, lift, a)
        return b.vert(a.x, a.y, a.z, c)
      })
      b.quad(v[0], v[1], v[2], v[3])
      b.kind = KIND.plain
      b.glow = 0
    }
  }
}

/** A painted line that wanders over the road: `lat` says where it runs. */
export function trail(
  stage: Stage,
  s0: number,
  s1: number,
  lat: (s: number) => number,
  wide: number,
  color: string,
  {
    lift = 0.035,
    kind = KIND.plain as number,
    step = 1.5,
    far = false,
    glow = 0,
  } = {},
) {
  const c = ink(color)
  const n = Math.max(1, Math.ceil((s1 - s0) / step))
  for (let i = 0; i < n; i++) {
    const [u, v] = [i, i + 1].map((k) => s0 + ((s1 - s0) * k) / n)
    const [p, q] = [u, v].map((s) => sampleAt(stage.track, s))
    const bags = stage.plot.at(p.s)
    for (const b of far ? bags : bags.slice(0, 1)) {
      b.kind = kind
      b.glow = glow
      const corner = (o: typeof p, l: number) => {
        put(o, l, lift, a)
        return b.vert(a.x, a.y, a.z, c)
      }
      const h = wide / 2
      b.quad(
        corner(p, lat(u) - h),
        corner(p, lat(u) + h),
        corner(q, lat(v) - h),
        corner(q, lat(v) + h),
      )
      b.kind = KIND.plain
      b.glow = 0
    }
  }
}

/** A flat ribbon along a path in the world, for chalk and tracks. */
export function ribbon(
  b: Bag,
  color: string,
  path: readonly (readonly [x: number, y: number, z: number])[],
  wide: number,
) {
  const c = ink(color)
  let old: [number, number] | null = null
  path.forEach(([x, y, z], i) => {
    const p = path[Math.max(0, i - 1)]
    const q = path[Math.min(path.length - 1, i + 1)]
    const len = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1
    const nx = (-(q[2] - p[2]) / len) * (wide / 2)
    const nz = ((q[0] - p[0]) / len) * (wide / 2)
    // Left, then right of the way it runs.
    const v: [number, number] = [
      b.vert(x - nx, y, z - nz, c),
      b.vert(x + nx, y, z + nz, c),
    ]
    if (old) b.quad(old[0], old[1], v[0], v[1])
    old = v
  })
}

/** Points on a circle, for `ribbon`. Angles in degrees. */
export const arc = (
  x: number,
  y: number,
  z: number,
  r: number,
  from: number,
  to: number,
  n: number,
) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [x + Math.cos(t) * r, y, z + Math.sin(t) * r] as const
  })

/**
 * A face with four corners: near left, near right, far left, far right, as seen
 * from the side that shows.
 */
export function face(
  b: Bag,
  color: string,
  p: readonly [number, number, number],
  q: readonly [number, number, number],
  r: readonly [number, number, number],
  t: readonly [number, number, number],
  shade = 1,
) {
  const c = ink(color)
  const v = [p, q, r, t].map((o) => b.vert(o[0], o[1], o[2], c, shade))
  b.quad(v[0], v[1], v[2], v[3])
}
