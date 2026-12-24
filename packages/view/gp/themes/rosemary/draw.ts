import { put, sampleAt } from '../../course'
import { type Bag, ink, KIND } from '../../mesh'
import { hoop } from '../../shapes'
import { deckRise } from '../../../../gp/track'
import type { Draw, Stage } from '../../stage'

const a = { x: 0, y: 0, z: 0 }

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

/** An upright ring that looks at you: its axle runs along z. */
export function halo(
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
  const from = b.pos.length
  hoop(b, color, 0, 0, 0, r, thick, wide, sides)
  b.rework(from, (v) => v.set(x - v.z, y + v.y, z + v.x))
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

type V = readonly [number, number, number]

/** A flat sheet from `p` along `u` and `v`. Only the side toward `n` shows. */
export function sheet(
  b: Bag,
  color: string,
  p: V,
  u: V,
  v: V,
  n: V,
  shade = 1,
) {
  const cx = u[1] * v[2] - u[2] * v[1]
  const cy = u[2] * v[0] - u[0] * v[2]
  const cz = u[0] * v[1] - u[1] * v[0]
  const turn = cx * n[0] + cy * n[1] + cz * n[2] < 0
  const q: V = turn ? [p[0] + u[0], p[1] + u[1], p[2] + u[2]] : p
  const w: V = turn ? [-u[0], -u[1], -u[2]] : u
  const c = ink(color)
  const at = (i: number, j: number) =>
    b.vert(
      q[0] + w[0] * i + v[0] * j,
      q[1] + w[1] * i + v[1] * j,
      q[2] + w[2] * i + v[2] * j,
      c,
      shade,
    )
  b.quad(at(0, 0), at(1, 0), at(0, 1), at(1, 1))
}

/** A strip that lies on a raised lane, with sides that reach down `deep`. */
export function runner(
  stage: Stage,
  s0: number,
  s1: number,
  lat0: number,
  lat1: number,
  paint: (s: number) => string,
  {
    lift = 0.06,
    kind = KIND.plain as number,
    step = 2,
    deep = 0,
    side = '',
  } = {},
) {
  const n = Math.max(1, Math.round((s1 - s0) / step))
  const mid = (lat0 + lat1) / 2
  const at = (s: number, lat: number, down = 0) => {
    const p = sampleAt(stage.track, s)
    put(p, lat, lift - down + deckRise(stage.track, s, mid), a)
    return [a.x, a.y, a.z] as const
  }
  for (let i = 0; i < n; i++) {
    const [u, v] = [i, i + 1].map((k) => s0 + ((s1 - s0) * k) / n)
    for (const b of stage.plot.at(u)) {
      b.kind = kind
      const c = ink(paint(u))
      const quad = (list: V[], hue = c, shade = 1) => {
        const w = list.map((o) => b.vert(o[0], o[1], o[2], hue, shade))
        b.quad(w[0], w[1], w[2], w[3])
      }
      quad([at(u, lat0), at(u, lat1), at(v, lat0), at(v, lat1)])
      if (deep) {
        const e = ink(side || paint(u))
        quad(
          [at(u, lat1), at(u, lat1, deep), at(v, lat1), at(v, lat1, deep)],
          e,
          0.8,
        )
        quad(
          [at(u, lat0, deep), at(u, lat0), at(v, lat0, deep), at(v, lat0)],
          e,
          0.8,
        )
      }
      b.kind = KIND.plain
    }
  }
}

/** Draws on the road: +x to the right of whoever comes, +y the way they go. */
export function chalk(
  stage: Stage,
  s: number,
  lat: number,
  draw: (b: Bag) => void,
  turn = 0,
) {
  const [b] = stage.plot.at(s)
  const o = { x: 0, y: 0, z: 0 }
  const [c, d] = [Math.cos(turn), Math.sin(turn)]
  b.home()
  b.kind = KIND.plain
  const from = b.pos.length
  draw(b)
  b.rework(from, (v) => {
    const [x, y] = [v.x * c - v.y * d, v.x * d + v.y * c]
    put(sampleAt(stage.track, s + y), lat + x, 0.03 + v.z * 0.06, o)
    v.set(o.x, o.y, o.z)
  })
  b.kind = KIND.plain
}
