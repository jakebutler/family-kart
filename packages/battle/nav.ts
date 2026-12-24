import {
  floorAt,
  groundAt,
  nearestRoom,
  placeSliders,
  rimGap,
  spaceOf,
  stand,
  STEP,
  touching,
  within,
  type Space,
} from './space'
import type { ArenaDef } from './types'

/** Metres between places that a driver can think of. */
const GRID = 1.5
/** Room to both sides of a kart. */
const CLEAR = 1.15
/** Heights within one step that a kart simply drives over. */
const CLIMB = 1.05

/**
 * Every place that a kart can be, and the ways between them. It is worked out
 * from the arena itself, with one copy for each pattern of the sliding walls.
 */
export type Nav = {
  n: number
  x: Float32Array
  y: Float32Array
  z: Float32Array
  room: Uint8Array
  /** Bit for each pattern in which something stands here. */
  shut: Uint8Array
  /** 0 is in the open, 1 is close to a wall. */
  tight: Float32Array
  /** Ways from place i: to[from[i]] up to to[from[i + 1]]. */
  from: Int32Array
  to: Int32Array
  cost: Float32Array
  /** Portal that this way leads through, or -1. */
  via: Int16Array
  /** Places by cell, to look up where somebody is. */
  cells: Map<number, number[]>
}

const navs = new WeakMap<ArenaDef, Nav>()

const cellOf = (x: number, z: number) =>
  (Math.round(x / GRID) + 2000) * 5000 + Math.round(z / GRID) + 2000

export function navOf(def: ArenaDef): Nav {
  let nav = navs.get(def)
  if (!nav) navs.set(def, (nav = build(def)))
  return nav
}

/** Where every wall that slides is in one pattern. */
export function slidesIn(def: ArenaDef, pattern: number) {
  const out: Record<number, number> = {}
  def.blocks.forEach((b, i) => {
    if (b.slide) out[i] = b.slide.on.includes(pattern) ? 1 : 0
  })
  return out
}

function build(def: ArenaDef): Nav {
  // Nothing else may move the walls of the arena that is being played in.
  const s: Space = {
    ...spaceOf(def),
    blocks: def.blocks.map((b) => ({ ...b })),
  }
  const at: number[][] = []
  const cells = new Map<number, number[]>()
  // Sliders are left out at first, then each pattern shuts what they cover.
  const sliders = new Set(s.sliders)
  const still: Space = {
    ...s,
    inRoom: s.inRoom.map((list) => list.filter((i) => !sliders.has(i))),
  }
  def.rooms.forEach((room, ri) => {
    const reach = room.r || Math.max(room.hx, room.hz)
    const i0 = Math.ceil((room.x - reach) / GRID)
    const i1 = Math.floor((room.x + reach) / GRID)
    const j0 = Math.ceil((room.z - reach) / GRID)
    const j1 = Math.floor((room.z + reach) / GRID)
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const x = i * GRID
        const z = j * GRID
        if (rimGap(room, x, z) < CLEAR) continue
        const heights = [groundAt(room, x, z)]
        for (const n of still.inRoom[ri]) {
          const b = still.blocks[n]
          if (b.drive && within(b, x, z)) {
            floorAt(still, ri, x, z, Math.max(b.y1, b.y2 ?? 0) + 0.1)
            if (stand.on === n)
              heights.push(
                floorAt(still, ri, x, z, Math.max(b.y1, b.y2 ?? 0) + 0.1),
              )
          }
        }
        for (const y of heights) {
          const top = floorAt(still, ri, x, z, y)
          if (Math.abs(top - y) > 0.02) continue
          if (stand.on >= 0 && !still.blocks[stand.on].drive) continue
          if (touching(still, ri, x, z, y, CLEAR)) continue
          const tight = touching(still, ri, x, z, y, 2.4) ? 1 : 0
          const key = cellOf(x, z)
          const id = at.length
          at.push([x, y, z, ri, tight])
          cells.set(key, [...(cells.get(key) ?? []), id])
        }
      }
  })
  const n = at.length
  const nav: Nav = {
    n,
    x: Float32Array.from(at, (p) => p[0]),
    y: Float32Array.from(at, (p) => p[1]),
    z: Float32Array.from(at, (p) => p[2]),
    room: Uint8Array.from(at, (p) => p[3]),
    tight: Float32Array.from(at, (p) => p[4]),
    shut: new Uint8Array(n),
    from: new Int32Array(n + 1),
    to: new Int32Array(0),
    cost: new Float32Array(0),
    via: new Int16Array(0),
    cells,
  }
  for (let p = 0; p < def.patterns; p++) {
    placeSliders(s, slidesIn(def, p))
    const only: Space = {
      ...s,
      inRoom: s.inRoom.map((l) => l.filter((i) => sliders.has(i))),
    }
    for (let i = 0; i < n; i++) {
      const [x, y, z, room] = at[i]
      // The rim has been looked at already.
      if (only.inRoom[room].length && touching(only, room, x, z, y, CLEAR))
        nav.shut[i] |= 1 << p
    }
  }

  const ways: [to: number, cost: number, via: number][][] = at.map(() => [])
  for (let i = 0; i < n; i++) {
    const [x, y, z, ri, tight] = at[i]
    for (let a = -1; a <= 1; a++)
      for (let c = -1; c <= 1; c++) {
        if (!a && !c) continue
        const list = cells.get(cellOf(x + a * GRID, z + c * GRID))
        const d = Math.hypot(a, c) * GRID
        let level = false
        for (const j of list ?? []) {
          const dy = at[j][1] - y
          if (Math.abs(dy) > CLIMB) continue
          level = true
          const slow = 1 + 0.55 * (tight + at[j][4]) * 0.5 + Math.max(0, dy)
          ways[i].push([j, d * slow, -1])
        }
        // Over an edge, down to whatever lies below.
        if (level || (a && c)) continue
        for (let k = 2; k <= 4; k++) {
          const gx = x + a * GRID * k
          const gz = z + c * GRID * k
          const below = (cells.get(cellOf(gx, gz)) ?? []).filter(
            (j) => at[j][1] < y - CLIMB && at[j][3] === ri,
          )
          if (!below.length) continue
          const j = below.reduce((p, q) => (at[q][1] > at[p][1] ? q : p))
          // The way out must be clear at the height that it leaves.
          if (touching(still, ri, x + a * GRID, z + c * GRID, y, 0.9)) break
          const over = Math.max(-1e9, floorAt(still, ri, gx, gz, y + STEP))
          if (over > y + 0.1) break
          ways[i].push([j, k * GRID * 1.15 + 1, -1])
          break
        }
      }
  }
  // Through portals. Whoever drives at one comes out before the other.
  def.portals.forEach((p, i) => {
    const q = def.portals[p.to]
    const reach = (r: typeof p, d: number) => {
      const x = r.x + Math.sin(r.yaw) * d
      const z = r.z - Math.cos(r.yaw) * d
      return near(nav, x, r.y, z, r.room)
    }
    const a = [1, 2, 3].map((d) => reach(p, d)).find((k) => k >= 0) ?? -1
    const b = [2, 3, 4].map((d) => reach(q, d)).find((k) => k >= 0) ?? -1
    if (a >= 0 && b >= 0) ways[a].push([b, 5, i])
  })
  def.springs.forEach((p) => {
    if (!p.to) return
    const a = near(nav, p.x, p.y, p.z, nearestRoom(def, p.x, p.z))
    const b = near(nav, p.to[0], p.y, p.to[1], nearestRoom(def, ...p.to))
    if (a >= 0 && b >= 0) ways[a].push([b, 10, -1])
  })
  const total = ways.reduce((sum, w) => sum + w.length, 0)
  nav.to = new Int32Array(total)
  nav.cost = new Float32Array(total)
  nav.via = new Int16Array(total)
  let e = 0
  ways.forEach((list, i) => {
    nav.from[i] = e
    for (const [j, c, via] of list) {
      nav.to[e] = j
      nav.cost[e] = c
      nav.via[e++] = via
    }
  })
  nav.from[n] = e
  return nav
}

/** The place nearest to a point, on its own level, or -1. */
export function near(
  nav: Nav,
  x: number,
  y: number,
  z: number,
  room: number,
  pattern = -1,
) {
  let best = -1
  let gap = Infinity
  for (let ring = 0; ring <= 3 && best < 0; ring++)
    for (let a = -ring; a <= ring; a++)
      for (let c = -ring; c <= ring; c++) {
        if (Math.max(Math.abs(a), Math.abs(c)) !== ring) continue
        const list = nav.cells.get(cellOf(x + a * GRID, z + c * GRID))
        if (!list) continue
        for (const i of list) {
          if (nav.room[i] !== room) continue
          if (pattern >= 0 && nav.shut[i] & (1 << pattern)) continue
          const dy = y - nav.y[i]
          // Prefer what is below: that is where one comes down.
          const d =
            Math.hypot(nav.x[i] - x, nav.z[i] - z) +
            (dy > -0.6 ? dy * 0.8 : -dy * 4)
          if (d < gap) {
            gap = d
            best = i
          }
        }
      }
  return best
}

/** Shortest ways from one place to everywhere. */
export type Flood = {
  dist: Float32Array
  prev: Int32Array
  /** Portal that the last step to a place leads through, or -1. */
  via: Int16Array
  start: number
}

export function newFlood(nav: Nav): Flood {
  return {
    dist: new Float32Array(nav.n),
    prev: new Int32Array(nav.n),
    via: new Int16Array(nav.n),
    start: -1,
  }
}

let heapAt = new Int32Array(1024)
let heapKey = new Float32Array(1024)
let size = 0

function push(i: number, key: number) {
  if (size === heapAt.length) {
    const a = new Int32Array(size * 2)
    const k = new Float32Array(size * 2)
    a.set(heapAt)
    k.set(heapKey)
    heapAt = a
    heapKey = k
  }
  let c = size++
  while (c > 0) {
    const p = (c - 1) >> 1
    if (heapKey[p] <= key) break
    heapAt[c] = heapAt[p]
    heapKey[c] = heapKey[p]
    c = p
  }
  heapAt[c] = i
  heapKey[c] = key
}

function pop() {
  const top = heapAt[0]
  const i = heapAt[--size]
  const key = heapKey[size]
  let p = 0
  for (;;) {
    let c = 2 * p + 1
    if (c >= size) break
    if (c + 1 < size && heapKey[c + 1] < heapKey[c]) c++
    if (heapKey[c] >= key) break
    heapAt[p] = heapAt[c]
    heapKey[p] = heapKey[c]
    p = c
  }
  heapAt[p] = i
  heapKey[p] = key
  return top
}

/** `extra` adds to the cost of places that are better kept away from. */
export function flood(
  nav: Nav,
  f: Flood,
  start: number,
  pattern: number,
  extra?: Float32Array,
  closed?: (portal: number) => boolean,
) {
  const { dist, prev, via } = f
  dist.fill(Infinity)
  prev.fill(-1)
  via.fill(-1)
  f.start = start
  if (start < 0) return f
  const bit = 1 << pattern
  size = 0
  dist[start] = 0
  push(start, 0)
  while (size) {
    const key = heapKey[0]
    const i = pop()
    if (key > dist[i]) continue
    for (let e = nav.from[i]; e < nav.from[i + 1]; e++) {
      const j = nav.to[e]
      if (nav.shut[j] & bit && !(nav.shut[i] & bit)) continue
      if (nav.via[e] >= 0 && closed?.(nav.via[e])) continue
      const d = key + nav.cost[e] + (extra ? extra[j] : 0)
      if (d >= dist[j]) continue
      dist[j] = Math.fround(d)
      prev[j] = i
      via[j] = nav.via[e]
      push(j, dist[j])
    }
  }
  return f
}

/** The way to `goal` as a list of places, nearest first. */
export function pathTo(f: Flood, goal: number, out: number[]) {
  out.length = 0
  for (let i = goal; i >= 0 && i !== f.start && out.length < 900; i = f.prev[i])
    out.push(i)
  out.reverse()
  return out
}
