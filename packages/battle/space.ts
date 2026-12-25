import type { ArenaDef, Block, Mound, Room, Shape } from './types'

/** Whoever is less than this below an edge drives up on it. */
export const STEP = 0.55
/** Room that a kart with its driver needs. */
export const TALL = 1.35

/** An arena with its sliding walls where they are now. */
export type Space = {
  def: ArenaDef
  blocks: Block[]
  /** Blocks and flaps by room. */
  inRoom: number[][]
  flapsIn: number[][]
  sliders: number[]
}

const spaces = new WeakMap<ArenaDef, Space>()

export function spaceOf(def: ArenaDef): Space {
  let s = spaces.get(def)
  if (s) return s
  const blocks = def.blocks.map((b) => ({ ...b }))
  const near = (room: Room, x: number, z: number) =>
    def.rooms.indexOf(room) === nearestRoom(def, x, z)
  s = {
    def,
    blocks,
    inRoom: def.rooms.map((room) =>
      blocks.flatMap((b, i) => (near(room, b.x, b.z) ? [i] : [])),
    ),
    flapsIn: def.rooms.map((room) =>
      def.flaps.flatMap((f, i) => (near(room, f.x, f.z) ? [i] : [])),
    ),
    sliders: def.blocks.flatMap((b, i) => (b.slide ? [i] : [])),
  }
  spaces.set(def, s)
  return s
}

/** Puts the sliding walls where the state says that they are. */
export function placeSliders(s: Space, out: Record<number, number>) {
  for (const i of s.sliders) {
    const from = s.def.blocks[i]
    const u = out[i] ?? 0
    s.blocks[i].x = from.x + from.slide!.dx * u
    s.blocks[i].z = from.z + from.slide!.dz * u
  }
}

export function rimGap(room: Room, x: number, z: number) {
  const dx = x - room.x
  const dz = z - room.z
  if (room.r) return room.r - Math.hypot(dx, dz)
  const c = room.corner
  const ax = Math.abs(dx) - (room.hx - c)
  const az = Math.abs(dz) - (room.hz - c)
  if (ax > 0 && az > 0) return c - Math.hypot(ax, az)
  return c - Math.max(ax, az)
}

export function nearestRoom(def: ArenaDef, x: number, z: number) {
  let best = 0
  let gap = -Infinity
  for (let i = 0; i < def.rooms.length; i++) {
    const g = rimGap(def.rooms[i], x, z)
    if (g > gap) {
      gap = g
      best = i
    }
  }
  return best
}

function moundAt(m: Mound, x: number, z: number) {
  const dx = x - m.x
  const dz = z - m.z
  const c = Math.cos(m.yaw ?? 0)
  const s = Math.sin(m.yaw ?? 0)
  const q = Math.hypot((dx * c + dz * s) / m.rx, (dz * c - dx * s) / m.rz)
  if (q >= 1) return 0
  const f = m.flat ?? 0
  const u = q <= f ? 0 : (q - f) / (1 - f)
  return m.h * 0.5 * (1 + Math.cos(Math.PI * u))
}

/** Height of the bare ground. */
export function groundAt(room: Room, x: number, z: number) {
  let y = room.y
  for (let i = 0; i < room.mounds.length; i++)
    y += moundAt(room.mounds[i], x, z)
  return y
}

/** Where (x, z) lies in the shape's own frame: right of it and ahead of it. */
export function localX(b: Shape, x: number, z: number) {
  return (x - b.x) * Math.cos(b.yaw) + (z - b.z) * Math.sin(b.yaw)
}
export function localZ(b: Shape, x: number, z: number) {
  return (x - b.x) * Math.sin(b.yaw) - (z - b.z) * Math.cos(b.yaw)
}

export function within(b: Shape, x: number, z: number, more = 0) {
  if (b.r) return Math.hypot(x - b.x, z - b.z) <= b.r + more
  return (
    Math.abs(localX(b, x, z)) <= b.hx + more &&
    Math.abs(localZ(b, x, z)) <= b.hz + more
  )
}

/** Height of the top at a point, or at the nearest one that it has. */
export function topAt(b: Block, x: number, z: number) {
  if (b.y2 === undefined) return b.y1
  const u = Math.max(0, Math.min(1, (localZ(b, x, z) + b.hz) / (2 * b.hz)))
  return b.y1 + (b.y2 - b.y1) * u
}

/** Rise for each metre straight ahead for one who faces `yaw`. */
export function slopeOf(b: Block, yaw: number) {
  if (b.y2 === undefined) return 0
  return ((b.y2 - b.y1) / (2 * b.hz)) * Math.cos(yaw - b.yaw)
}

/** What `floorAt` found: the block that carries, or -1 for the ground. */
export const stand = { on: -1 }

/** The highest thing to stand on for one whose wheels are at `y`. */
export function floorAt(
  s: Space,
  room: number,
  x: number,
  z: number,
  y: number,
) {
  let best = groundAt(s.def.rooms[room], x, z)
  stand.on = -1
  const list = s.inRoom[room]
  for (let n = 0; n < list.length; n++) {
    const b = s.blocks[list[n]]
    if (b.y1 <= best && (b.y2 ?? 0) <= best) continue
    if (!within(b, x, z)) continue
    const top = topAt(b, x, z)
    if (top > best && top <= y + STEP) {
      best = top
      stand.on = list[n]
    }
  }
  return best
}

/** The lowest ceiling above one whose wheels are at `y`. */
export function roofAt(
  s: Space,
  room: number,
  x: number,
  z: number,
  y: number,
) {
  const r = s.def.rooms[room]
  let best = r.y + r.ceil
  const list = s.inRoom[room]
  for (let n = 0; n < list.length; n++) {
    const b = s.blocks[list[n]]
    if (b.y0 <= y + STEP || b.y0 >= best) continue
    if (within(b, x, z)) best = b.y0
  }
  return best
}

/** The deepest touch: which way is out, how far, and what it is (-1: rim). */
export const touch = { nx: 0, nz: 0, depth: 0, on: -1 }

function outOf(b: Shape, x: number, z: number, r: number) {
  if (b.r) {
    const dx = x - b.x
    const dz = z - b.z
    const d = Math.hypot(dx, dz)
    const depth = b.r + r - d
    if (depth <= touch.depth) return false
    touch.depth = depth
    touch.nx = d > 1e-6 ? dx / d : 1
    touch.nz = d > 1e-6 ? dz / d : 0
    return true
  }
  const c = Math.cos(b.yaw)
  const s = Math.sin(b.yaw)
  const dx = x - b.x
  const dz = z - b.z
  const lx = dx * c + dz * s
  const lz = dx * s - dz * c
  const ox = Math.abs(lx) - b.hx
  const oz = Math.abs(lz) - b.hz
  if (ox >= r || oz >= r) return false
  let nx = 0
  let nz = 0
  let depth = 0
  if (ox > 0 && oz > 0) {
    const d = Math.hypot(ox, oz)
    depth = r - d
    if (depth <= touch.depth) return false
    nx = (Math.sign(lx) * ox) / d
    nz = (Math.sign(lz) * oz) / d
  } else if (ox > oz) {
    depth = r - ox
    nx = lx < 0 ? -1 : 1
  } else {
    depth = r - oz
    nz = lz < 0 ? -1 : 1
  }
  if (depth <= touch.depth) return false
  touch.depth = depth
  touch.nx = nx * c + nz * s
  touch.nz = nx * s - nz * c
  return true
}

/**
 * Does a round body of radius `r` at height `y` touch anything solid? The
 * deepest touch is left in `touch`.
 */
export function touching(
  s: Space,
  room: number,
  x: number,
  z: number,
  y: number,
  r: number,
  tall = TALL,
  step = STEP,
) {
  touch.depth = 1e-4
  touch.on = -2
  const list = s.inRoom[room]
  for (let n = 0; n < list.length; n++) {
    const b = s.blocks[list[n]]
    if (b.y0 >= y + tall) continue
    if (b.y1 <= y + step && (b.y2 ?? b.y1) <= y + step) continue
    // A quick look before the exact one.
    const reach = (b.r || b.hx + b.hz) + r
    const dx = x - b.x
    const dz = z - b.z
    if (dx > reach || dx < -reach || dz > reach || dz < -reach) continue
    if (b.y2 !== undefined && nearTop(b, x, z) <= y + step) continue
    if (outOf(b, x, z, r)) touch.on = list[n]
  }
  const rm = s.def.rooms[room]
  const depth = r - rimGap(rm, x, z)
  if (depth > touch.depth) {
    touch.depth = depth
    touch.on = -1
    const dx = x - rm.x
    const dz = z - rm.z
    if (rm.r) {
      const d = Math.hypot(dx, dz) || 1
      touch.nx = -dx / d
      touch.nz = -dz / d
    } else {
      const ax = Math.abs(dx) - (rm.hx - rm.corner)
      const az = Math.abs(dz) - (rm.hz - rm.corner)
      if (ax > 0 && az > 0) {
        const d = Math.hypot(ax, az) || 1
        touch.nx = (-Math.sign(dx) * ax) / d
        touch.nz = (-Math.sign(dz) * az) / d
      } else {
        touch.nx = ax > az ? -Math.sign(dx) : 0
        touch.nz = ax > az ? 0 : -Math.sign(dz)
      }
    }
  }
  return touch.on !== -2
}

/** Height of a ramp where a body beside it would touch it. */
function nearTop(b: Block, x: number, z: number) {
  return topAt(b, x, z)
}

/**
 * How far one gets on a straight line before something solid: 0 to 1, where 1
 * is all the way. `wide` keeps that far away from walls. Doors stop a view.
 */
export function sight(
  s: Space,
  room: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  wide = 0,
  doors = true,
) {
  let best = 1
  const list = s.inRoom[room]
  const [x0, x1] = ax < bx ? [ax, bx] : [bx, ax]
  const [z0, z1] = az < bz ? [az, bz] : [bz, az]
  for (let n = 0; n < list.length; n++) {
    const b = s.blocks[list[n]]
    // A quick look before the exact one.
    const reach = (b.r || b.hx + b.hz) + wide
    if (b.x + reach < x0 || b.x - reach > x1) continue
    if (b.z + reach < z0 || b.z - reach > z1) continue
    if (b.clear && doors) continue
    const top = Math.max(b.y1, b.y2 ?? b.y1)
    if (Math.min(ay, by) > top && ay > top && by > top) continue
    if (Math.max(ay, by) < b.y0) continue
    const t = cross(b, ax, ay, az, bx, by, bz, wide)
    if (t < best) best = t
  }
  if (doors) {
    const flaps = s.flapsIn[room]
    for (let n = 0; n < flaps.length; n++) {
      const f = s.def.flaps[flaps[n]]
      const nx = Math.sin(f.yaw)
      const nz = -Math.cos(f.yaw)
      const da = (ax - f.x) * nx + (az - f.z) * nz
      const db = (bx - f.x) * nx + (bz - f.z) * nz
      if (da * db >= 0) continue
      const t = da / (da - db)
      if (t >= best) continue
      const px = ax + (bx - ax) * t - f.x
      const pz = az + (bz - az) * t - f.z
      const py = ay + (by - ay) * t - f.y
      if (Math.abs(px * nz * -1 + pz * nx) <= f.w / 2 && py >= 0 && py <= f.h)
        best = t
    }
  }
  const rm = s.def.rooms[room]
  if (rm.mounds.length)
    for (let i = 1; i < 6; i++) {
      const t = i / 6
      if (t >= best) break
      const g = groundAt(rm, ax + (bx - ax) * t, az + (bz - az) * t)
      if (g > ay + (by - ay) * t) best = t
    }
  return best
}

/** Where a line enters a block, 0 to 1, or 2 if it does not. */
function cross(
  b: Block,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  wide: number,
) {
  let t0 = 0
  let t1 = 1
  const top = Math.max(b.y1, b.y2 ?? b.y1)
  const dy = by - ay
  if (Math.abs(dy) < 1e-9) {
    if (ay < b.y0 || ay > top) return 2
  } else {
    const u = (b.y0 - ay) / dy
    const v = (top - ay) / dy
    t0 = Math.max(t0, Math.min(u, v))
    t1 = Math.min(t1, Math.max(u, v))
    if (t0 >= t1) return 2
  }
  if (b.r) {
    const r = b.r + wide
    const ox = ax - b.x
    const oz = az - b.z
    const dx = bx - ax
    const dz = bz - az
    const a = dx * dx + dz * dz
    const h = ox * dx + oz * dz
    const c = ox * ox + oz * oz - r * r
    if (a < 1e-9) return c < 0 ? t0 : 2
    const q = h * h - a * c
    if (q <= 0) return 2
    const w = Math.sqrt(q)
    t0 = Math.max(t0, (-h - w) / a)
    t1 = Math.min(t1, (-h + w) / a)
    return t0 < t1 ? t0 : 2
  }
  const lx = localX(b, ax, az)
  const lz = localZ(b, ax, az)
  const mx = localX(b, bx, bz) - lx
  const mz = localZ(b, bx, bz) - lz
  for (let i = 0; i < 2; i++) {
    const o = i ? lz : lx
    const d = i ? mz : mx
    const h = (i ? b.hz : b.hx) + wide
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(o) > h) return 2
      continue
    }
    const u = (-h - o) / d
    const v = (h - o) / d
    t0 = Math.max(t0, Math.min(u, v))
    t1 = Math.min(t1, Math.max(u, v))
    if (t0 >= t1) return 2
  }
  if (b.y2 !== undefined) {
    // Both the ramp and the line are straight, so only the ends matter.
    const over = (t: number) =>
      ay + dy * t - topAt(b, ax + (bx - ax) * t, az + (bz - az) * t)
    const u = over(t0)
    const v = over(t1)
    if (u >= 0 && v >= 0) return 2
    if (u > 0) return t0 + ((t1 - t0) * u) / (u - v)
  }
  return t0
}

/** Metres from one step to the next on a way ahead. */
const PACE = 1.5

/**
 * How far a kart can drive straight on from here, 0 to 1 of `far` metres. It
 * goes up ramps and over hills, which a straight line would run into.
 */
export function wayFree(
  s: Space,
  room: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  far: number,
  wide = 0.9,
) {
  const dx = Math.sin(yaw)
  const dz = -Math.cos(yaw)
  let h = y
  for (let d = PACE; d < far + PACE; d += PACE) {
    const at = Math.min(d, far)
    const [px, pz] = [x + dx * at, z + dz * at]
    if (touching(s, room, px, pz, h, wide)) return (at - PACE) / far
    h = floorAt(s, room, px, pz, h)
  }
  return 1
}
