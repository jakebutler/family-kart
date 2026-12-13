import type { Input } from '../contracts'
import { rivalSample, type Skill } from './skill'
import { HZ, type Race, type Kart } from './index'
import { grantState } from './gifts'

type Point = { x: number; z: number }
type Pose = Point & { yaw: number }
export const ARENA = {
  halfX: 36,
  halfZ: 24,
  corner: 8,
  kartRadius: 1,
  padRadius: 1.9,
  bubbleRadius: 0.65,
  ribbonRadius: 2,
} as const
export const OBSTACLES = [
  { x: -13, z: 0, r: 3.2 },
  { x: 13, z: 0, r: 3.2 },
]
export const SPAWNS: Pose[] = [
  [-28, -16],
  [28, 16],
  [-28, 16],
  [28, -16],
].map(([x, z]) => ({ x, z, yaw: Math.atan2(-x, z) }))
export const PADS: Point[] = [
  { x: -18, z: -10.3 },
  { x: 18, z: 10.3 },
  { x: -18, z: 10.3 },
  { x: 18, z: -10.3 },
  { x: 0, z: -12 },
  { x: 0, z: 12 },
]
const cycle = ['Bubble', 'Ribbon', 'Shield'] as const
export type ArenaItem = (typeof cycle)[number]
export type ArenaDriver = Pose & {
  balloons: number
  shield: number
  shieldId: number | null
  protection: number
  aim: number | null
  held: ArenaItem | null
  withdrawn: boolean
  grants: number
  outAt: number | null
}
export type ArenaEffect = Pose & {
  id: number
  owner: number
  kind: 'Bubble' | 'Ribbon'
  age: number
}
export type ArenaContact = Pose & {
  id: number
  tick: number
  owner: number
  target: number | null
  kind: 'bump' | 'scrape' | 'wall' | 'clash' | 'glance' | 'shield' | 'pop'
  item?: ArenaEffect['kind']
}
export type Arena = {
  contacts: ArenaContact[]
  drivers: Record<number, ArenaDriver>
  effects: ArenaEffect[]
  pads: number[]
  draws: number[]
  winners: number[]
  nextId: number
}
const MAX_TICKS = 120 * HZ
const idle: Input = { steer: 0, brake: false }
const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v))
const d2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2
const angle = (p: Point, q: Point) => Math.atan2(q.x - p.x, p.z - q.z)
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))
const forward = (p: Pose, metres: number) => ({
  x: p.x + Math.sin(p.yaw) * metres,
  z: p.z - Math.cos(p.yaw) * metres,
})

export function initArena(r: Race): Race & { arena: Arena } {
  const a: Arena = {
    drivers: {},
    contacts: [],
    effects: [],
    pads: PADS.map(() => 0),
    draws: PADS.map(() => 0),
    winners: [],
    nextId: 1,
  }
  r.tick = 0
  r.deadline = 120000
  r.done = false
  delete r.spent
  delete r.hazards
  for (const k of r.karts) {
    delete k.drift
    Object.assign(k, {
      s: 0,
      x: 0,
      v: 0,
      turn: 0,
      next: -1,
      edgeTicks: 0,
      resets: 0,
      finish: null,
      retired: false,
      gift: grantState(),
    })
    a.drivers[k.seat] = {
      ...SPAWNS[k.seat],
      balloons: 3,
      shield: 0,
      shieldId: null,
      protection: 0,
      aim: null,
      held: null,
      withdrawn: false,
      grants: 0,
      outAt: null,
    }
  }
  return Object.assign(r, { arena: a })
}

export function arenaWinners(r: Race): number[] {
  return r.arena?.winners.slice() ?? []
}
export function arenaOrder(r: Race): Kart[] {
  const a = r.arena
  if (!a) return r.karts.slice()
  return r.karts.slice().sort((ka, kb) => {
    const x = a.drivers[ka.seat],
      y = a.drivers[kb.seat]
    return (
      Number(x.withdrawn) - Number(y.withdrawn) ||
      y.balloons - x.balloons ||
      (y.outAt ?? Infinity) - (x.outAt ?? Infinity) ||
      ka.seat - kb.seat
    )
  })
}
function eliminate(r: Race, k: Kart, withdrawn: boolean) {
  const a = r.arena!,
    d = a.drivers[k.seat]
  d.outAt = r.tick
  d.withdrawn = withdrawn
  k.v = k.turn = d.shield = d.protection = 0
  d.held = d.aim = d.shieldId = null
  k.retired = true
  a.effects = a.effects.filter((e) => e.owner !== k.seat)
}
// A host may retire several seats in one pause. Resolve the survivors together
// in the next active step, so retiring the last two produces no phantom winner.
export function retireArena(r: Race, seat: number) {
  const k = r.karts.find((k) => k.seat === seat)
  if (
    !r.arena ||
    r.done ||
    !k ||
    !r.arena.drivers[seat].balloons ||
    r.arena.drivers[seat].withdrawn
  )
    return
  eliminate(r, k, true)
}

function finish(r: Race, alive: Kart[], lost: Kart[] = []) {
  if (alive.length > 1 && r.tick < MAX_TICKS) return false
  const a = r.arena!
  const best = Math.max(...alive.map((k) => a.drivers[k.seat].balloons))
  a.winners = (
    alive.length
      ? alive.filter((k) => a.drivers[k.seat].balloons === best)
      : lost
  )
    .map((k) => k.seat)
    .sort((x, y) => x - y)
  r.done = true
  return true
}

// Fraction of the first entry into a disc, including tangencies. Infinity
// means no contact. Relative displacement handles two moving bodies as well.
function entry(p: Point, q: Point, c: Point, radius: number, end: Point = c) {
  const x = p.x - c.x,
    z = p.z - c.z
  const gap = x * x + z * z - radius * radius
  if (gap <= 0) return 0
  const u = q.x - end.x - x,
    v = q.z - end.z - z
  const dot = x * u + z * v
  if (dot >= 0) return Infinity
  const speed = u * u + v * v,
    det = dot * dot - speed * gap
  // Rationalize the smaller root to avoid cancellation on shallow contact.
  // Tiny negative discriminants can be roundoff at a tangent.
  if (det < -1e-12 * dot * dot) return Infinity
  const t = gap / (-dot + Math.sqrt(Math.max(0, det)))
  return t <= 1 + 1e-12 ? Math.min(t, 1) : Infinity
}
function bounds(p: Point, r: number, project = false) {
  const x = clamp(p.x, ARENA.halfX - ARENA.corner),
    z = clamp(p.z, ARENA.halfZ - ARENA.corner)
  const dx = p.x - x,
    dz = p.z - z,
    margin = ARENA.corner - r
  if (dx * dx + dz * dz <= margin * margin) return true
  if (project) {
    const f = margin / Math.hypot(dx, dz)
    p.x = x + dx * f
    p.z = z + dz * f
  }
  return false
}
function wallTime(p: Point, q: Point, r: number) {
  let t = Infinity
  for (const c of OBSTACLES) t = Math.min(t, entry(p, q, c, c.r + r))
  // The rounded rectangle is convex, so an inside-to-inside segment is safe.
  if (!bounds(p, r)) return 0
  if (!bounds(q, r)) {
    let lo = 0,
      hi = 1
    for (let i = 0; i < 34; i++) {
      const mid = (lo + hi) / 2
      if (bounds({ x: p.x + mid * (q.x - p.x), z: p.z + mid * (q.z - p.z) }, r))
        lo = mid
      else hi = mid
    }
    t = Math.min(t, hi)
  }
  return t
}
function visible(p: Point, q: Point, r: number = ARENA.bubbleRadius) {
  return wallTime(p, q, r) === Infinity
}

function move(k: Kart, d: ArenaDriver, input: Input) {
  k.turn += (clamp(input.steer, 1) - k.turn) * 0.26
  d.yaw = wrap(d.yaw + (k.turn * (k.v < 3 ? 3.45 : 2.8)) / HZ)
  k.v = Math.max(0, Math.min(11, k.v + (input.brake ? -23 : 8.5) / HZ))
  const p = forward(d, k.v / HZ)
  const rawX = p.x,
    rawZ = p.z
  let blocked = !bounds(p, ARENA.kartRadius, true)
  for (const c of OBSTACLES) {
    const radius = c.r + ARENA.kartRadius
    const t = entry(d, p, c, radius)
    if (t === Infinity) continue
    // Project the untravelled inward component out along the contact normal.
    // Sliding along the tangent keeps a shallow brush from trapping the kart.
    const x = d.x + (p.x - d.x) * t - c.x,
      z = d.z + (p.z - d.z) * t - c.z
    const dot = (p.x - c.x) * x + (p.z - c.z) * z
    if (dot > radius * radius) continue
    const f = (radius * radius - dot) / (x * x + z * z || 1)
    p.x += x * f
    p.z += z * f
    blocked = true
  }
  const stuck = blocked && d2(p, d) < ((k.v / HZ) * 0.32) ** 2
  const normalSpeed = blocked ? HZ * Math.hypot(rawX - p.x, rawZ - p.z) : 0
  k.v = Math.max(0, k.v - 0.18 * normalSpeed)
  k.edgeTicks = stuck && !input.brake ? k.edgeTicks + 1 : 0
  d.x = p.x
  d.z = p.z
  return normalSpeed
}
function impact(
  a: Arena,
  tick: number,
  event: Omit<ArenaContact, 'id' | 'tick'>,
) {
  // Keep brief contacts visible between network snapshots. Sustained rubbing
  // is one sound and spark, even when both karts keep applying the throttle.
  if (
    (event.kind === 'bump' || event.kind === 'scrape') &&
    a.contacts.some(
      (c) =>
        c.kind === event.kind &&
        c.owner === event.owner &&
        c.target === event.target &&
        tick - c.tick < 18,
    )
  )
    return
  if (a.contacts.length === 8) a.contacts.shift()
  a.contacts.push({ ...event, id: a.nextId++, tick })
}
function constrain(d: ArenaDriver) {
  bounds(d, ARENA.kartRadius, true)
  for (const c of OBSTACLES) {
    const x = d.x - c.x,
      z = d.z - c.z
    const r = c.r + ARENA.kartRadius
    if (x * x + z * z >= r * r) continue
    const distance = Math.hypot(x, z)
    d.x = c.x + (distance ? x / distance : 1) * r
    d.z = c.z + (distance ? z / distance : 0) * r
  }
}

// At most 0.37 m of closing travel per tick vs 2 m of combined radius.
// Reproject equal-mass pairs against the fence after each correction. A
// second pass is needed when a driver cannot yield space at a wall.
function bumpers(a: Arena, tick: number, alive: Kart[]) {
  const diameter = 2 * ARENA.kartRadius
  for (let iter = 0; iter < 9; iter++) {
    let unresolved = false
    for (let i = 0; i < alive.length; i++)
      for (let j = i + 1; j < alive.length; j++) {
        const ka = alive[i],
          kb = alive[j],
          p = a.drivers[ka.seat],
          q = a.drivers[kb.seat]
        const dx = q.x - p.x,
          dz = q.z - p.z
        if (dx * dx + dz * dz >= diameter * diameter) continue
        const dist = Math.hypot(dx, dz)
        const nx = dist ? dx / dist : Math.cos(p.yaw),
          nz = dist ? dz / dist : Math.sin(p.yaw)
        const depth = diameter - dist
        if (depth > 0.001) unresolved = true
        const approachA = Math.sin(p.yaw) * nx - Math.cos(p.yaw) * nz
        const approachB = Math.cos(q.yaw) * nz - Math.sin(q.yaw) * nx
        const closing = ka.v * approachA + kb.v * approachB
        let nudge = 0
        if (!iter && closing > 1.8) {
          // Lose some normal speed, never steering or all forward momentum.
          // No penalty for the front driver when rear-ended.
          if (approachA > 0)
            ka.v -= Math.min(0.27 * ka.v, 0.15 * closing * approachA)
          if (approachB > 0)
            kb.v -= Math.min(0.27 * kb.v, 0.15 * closing * approachB)
          // Break the exact face-to-face deadlock with a gentle shoulder slide.
          if (approachA > 0.48 && approachB > 0.48) {
            const side = Math.cos(p.yaw) * nx + Math.sin(p.yaw) * nz
            nudge =
              Math.min(0.07, closing * 0.026) *
              (Math.abs(side) < 0.02 ? 1 : Math.sign(side))
          }
          if (closing > 2.5)
            impact(a, tick, {
              owner: ka.seat,
              target: kb.seat,
              kind: 'bump',
              x: (p.x + q.x) / 2,
              z: (p.z + q.z) / 2,
              yaw: Math.atan2(nx, -nz),
            })
        }
        const x = nx * depth * 0.5 - nz * nudge,
          z = nz * depth * 0.5 + nx * nudge
        p.x -= x
        p.z -= z
        q.x += x
        q.z += z
        constrain(p)
        constrain(q)
      }
    if (!unresolved) return
  }
}

function recover(a: Arena, k: Kart, alive: Kart[]) {
  const d = a.drivers[k.seat]
  let farthest = -1,
    best = SPAWNS[0]
  for (const spawn of SPAWNS) {
    let nearest = Infinity
    for (const other of alive)
      if (k !== other)
        nearest = Math.min(nearest, d2(spawn, a.drivers[other.seat]))
    if (nearest > farthest) {
      best = spawn
      farthest = nearest
    }
  }
  Object.assign(d, best)
  d.protection = 120
  k.resets++
  k.v = k.turn = k.edgeTicks = 0
}
const CONE = Math.PI / 6
const SPEED = 16
function aim(a: Arena, k: Kart, alive: Kart[]) {
  const d = a.drivers[k.seat]
  let nearest = Infinity,
    target: number | null = null
  for (const other of alive) {
    if (other === k) continue
    const q = a.drivers[other.seat],
      distance = Math.sqrt(d2(d, q))
    if (distance > 15 || q.protection > (distance * HZ) / SPEED) continue
    if (distance > 0 && Math.abs(wrap(angle(d, q) - d.yaw)) > CONE) continue
    // Prefer the displayed target when two rivals trade places by inches.
    const score = distance - (other.seat === d.aim ? 0.35 : 0)
    if (score >= nearest || !visible(d, q)) continue
    target = other.seat
    nearest = score
  }
  return target
}

// Slightly lead a visible crossing driver, using observed displacement.
// Limit the correction to 12 degrees within the regular aim cone and
// never bend around a post. Once released the bubble travels straight.
export function bearing(p: Pose, q: Point, vx: number, vz: number) {
  const range = Math.sqrt(d2(p, q))
  const seconds = Math.min(0.4, (range / SPEED) * 0.72)
  const current = angle(p, q)
  const future = angle(p, { x: q.x + vx * seconds, z: q.z + vz * seconds })
  const correction = clamp(wrap(future - current), Math.PI / 15)
  const yaw = p.yaw + clamp(wrap(current + correction - p.yaw), CONE)
  return visible(p, forward({ ...p, yaw }, range)) ? wrap(yaw) : current
}
function use(a: Arena, k: Kart, before: Record<number, Point>) {
  const d = a.drivers[k.seat],
    kind = d.held
  if (!kind) return
  d.held = null
  if (kind === 'Shield') {
    d.shield = 240
    d.shieldId = a.nextId++
    return
  }
  let x = d.x,
    z = d.z,
    yaw = d.yaw
  if (kind === 'Ribbon') {
    a.effects = a.effects.filter((e) => e.owner !== k.seat || e.kind !== kind)
    const p = forward(d, -1.6)
    if (visible(d, p, 0)) {
      x = p.x
      z = p.z
    }
  } else if (d.aim !== null) {
    const aim = a.drivers[d.aim],
      was = before[d.aim]
    yaw = bearing(d, aim, (aim.x - was.x) * HZ, (aim.z - was.z) * HZ)
  }
  a.effects.push({ id: a.nextId++, owner: k.seat, kind, x, z, yaw, age: 0 })
}

function pickups(
  r: Race,
  alive: Kart[],
  before: Record<number, Point>,
  reset: Set<number>,
) {
  const a = r.arena!
  for (let i = 0; i < PADS.length; i++) {
    if (a.pads[i] > 0 && --a.pads[i]) continue
    const pad = PADS[i]
    let winner: ArenaDriver | undefined,
      best = Infinity
    for (const k of alive) {
      const d = a.drivers[k.seat],
        p = before[k.seat]
      if (reset.has(k.seat) || d.held || d2(p, pad) <= ARENA.padRadius ** 2)
        continue
      const t = entry(p, d, pad, ARENA.padRadius)
      if (t < best) {
        best = t
        winner = d
      }
    }
    if (!winner) continue
    a.pads[i] = 300
    const turn = ((r.seed >>> 0) + i + a.draws[i]++) % cycle.length
    winner.held = winner.grants++ === 0 ? 'Bubble' : cycle[turn]
  }
}
const interpolate = (p: Point, q: Point, t: number) => ({
  x: p.x + (q.x - p.x) * t,
  z: p.z + (q.z - p.z) * t,
})
type Flight = { effect: ArenaEffect; end: Point }
type Collision = { t: number; flight: Flight; other?: Flight; seat?: number }

function contacts(
  a: Arena,
  alive: Kart[],
  before: Record<number, Point>,
  tick: number,
) {
  const hits = new Set<number>()
  if (!a.effects.length) return hits
  const flights: Flight[] = a.effects.map((effect) => ({
    effect,
    end: effect.kind === 'Bubble' ? forward(effect, SPEED / HZ) : effect,
  }))
  // Effect order may differ after serialization. Keep exact ties stable.
  flights.sort((a, b) => a.effect.id - b.effect.id)
  const timeline: Collision[] = []
  for (const [i, flight] of flights.entries()) {
    const { effect: e, end } = flight
    const bubble = e.kind === 'Bubble'
    if (!bubble && e.age < 30) continue
    const wall = bubble ? wallTime(e, end, ARENA.bubbleRadius) : Infinity
    if (wall !== Infinity) timeline.push({ t: wall, flight })
    let earliest = wall,
      target: number | undefined
    for (const k of alive) {
      if (k.seat === e.owner) continue
      const old = before[k.seat],
        now = a.drivers[k.seat]
      const touch = entry(
        e,
        end,
        old,
        bubble ? ARENA.kartRadius + ARENA.bubbleRadius : ARENA.ribbonRadius,
        now,
      )
      if (touch >= earliest) continue
      // Test visibility at actual contact, not at the end of the tick.
      if (!visible(interpolate(e, end, touch), interpolate(old, now, touch), 0))
        continue
      target = k.seat
      earliest = touch
    }
    if (target !== undefined)
      timeline.push({ t: earliest, flight, seat: target })
    if (!bubble) continue
    for (let j = i + 1; j < flights.length; j++) {
      const other = flights[j],
        b = other.effect
      if (b.kind !== 'Bubble' || e.owner === b.owner) continue
      const t = entry(e, end, b, 2 * ARENA.bubbleRadius, other.end)
      if (t !== Infinity) timeline.push({ t, flight, other })
    }
  }
  // Resolve the first event on each path. A bubble that already popped
  // cannot cancel another bubble later in the same tick. On an exact tie
  // the scenery takes precedence, then a bubble clash, then a driver.
  const priority = (c: Collision) =>
    c.seat !== undefined ? 2 : c.other ? 1 : 0
  timeline.sort(
    (a, b) =>
      a.t - b.t ||
      priority(a) - priority(b) ||
      a.flight.effect.id - b.flight.effect.id,
  )
  const spent = new Set<number>()
  for (const { flight, other, t, seat } of timeline) {
    const { effect: e, end } = flight
    if (spent.has(e.id) || (other && spent.has(other.effect.id))) continue
    spent.add(e.id)
    let at = interpolate(e, end, t)
    let kind: ArenaContact['kind'] = 'wall',
      target: number | null = null
    if (other) {
      spent.add(other.effect.id)
      at = interpolate(at, interpolate(other.effect, other.end, t), 0.5)
      kind = 'clash'
      target = other.effect.owner
    } else if (seat !== undefined) {
      target = seat
      const d = a.drivers[seat]
      kind =
        hits.has(seat) || d.protection ? 'glance' : d.shield ? 'shield' : 'pop'
      hits.add(seat)
    }
    impact(a, tick, {
      ...at,
      kind,
      owner: e.owner,
      target,
      item: e.kind,
      yaw: e.yaw,
    })
  }
  a.effects = flights.flatMap(({ effect: e, end }) => {
    if (spent.has(e.id)) return []
    e.x = end.x
    e.z = end.z
    return ++e.age < (e.kind === 'Bubble' ? 90 : 300) ? [e] : []
  })
  return hits
}
export function stepArena(r: Race, inputs: ReadonlyMap<number, Input>) {
  if (r.done || !r.arena) return
  const a = r.arena
  a.contacts ??= []
  while (a.contacts.length && r.tick + 1 - a.contacts[0].tick >= 24)
    a.contacts.shift()
  for (const k of r.karts)
    if (k.retired && a.drivers[k.seat].outAt === null) retireArena(r, k.seat)
  const alive = r.karts
    .filter((k) => !k.retired)
    .sort((x, y) => x.seat - y.seat)
  if (finish(r, alive)) return
  const before: Record<number, Point> = {},
    reset = new Set<number>()
  for (const k of alive) {
    const d = a.drivers[k.seat]
    before[k.seat] = { x: d.x, z: d.z }
    if (move(k, d, inputs.get(k.seat) ?? idle) > 2.5)
      impact(a, r.tick + 1, {
        kind: 'scrape',
        owner: k.seat,
        target: null,
        x: d.x,
        z: d.z,
        yaw: d.yaw,
      })
  }
  for (const k of alive)
    if (k.edgeTicks >= 180) {
      recover(a, k, alive)
      const d = a.drivers[k.seat]
      before[k.seat] = { x: d.x, z: d.z }
      reset.add(k.seat)
    }
  pickups(r, alive, before, reset)
  bumpers(a, r.tick + 1, alive)
  const hits = contacts(a, alive, before, r.tick + 1)
  const lost: Kart[] = []
  for (const k of alive) {
    const d = a.drivers[k.seat]
    if (hits.has(k.seat) && !d.protection) {
      if (d.shield) {
        d.shield = 0
        d.shieldId = null
      } else d.balloons = Math.max(0, d.balloons - 1)
      d.protection = 120
      if (!d.balloons) lost.push(k)
    } else {
      if (d.shield && !--d.shield) d.shieldId = null
      if (d.protection && !reset.has(k.seat)) d.protection--
    }
  }
  for (const k of lost) eliminate(r, k, false)
  r.tick++
  const survivors = lost.length ? alive.filter((k) => !k.retired) : alive
  if (finish(r, survivors, lost)) return
  for (const k of survivors) {
    const d = a.drivers[k.seat],
      input = inputs.get(k.seat)
    d.aim = d.held === 'Bubble' ? aim(a, k, survivors) : null
    if (input?.use && !input.brake) {
      use(a, k, before)
      d.aim = null
    }
  }
}

// Offline layout data, shared by all matches. Diagonal edges need the same
// clearance as moves along the grid axes to prevent corner cutting.
type Node = Point & { edges: number[] }
let grid: Node[] | undefined
function navigation() {
  if (grid) return grid
  const nodes: Node[] = [],
    ids = new Map<number, number>()
  for (let x = -34; x <= 34; x += 2)
    for (let z = -22; z <= 22; z += 2) {
      const p = { x, z, edges: [] as number[] }
      if (!visible(p, p, 1.25)) continue
      const key = x * 100 + z
      for (const off of [-202, -200, -198, -2]) {
        const j = ids.get(key + off)
        if (j === undefined || !visible(nodes[j], p, ARENA.kartRadius + 0.15))
          continue
        p.edges.push(j)
        nodes[j].edges.push(nodes.length)
      }
      ids.set(key, nodes.length)
      nodes.push(p)
    }
  return (grid = nodes)
}
function closestNode(nodes: Node[], p: Point) {
  let best = Infinity,
    found = -1
  for (let i = 0; i < nodes.length; i++) {
    const sq = d2(p, nodes[i])
    if (sq < best) {
      best = sq
      found = i
    }
  }
  return found
}
// A* with Euclidean lower bound. Return only the farthest visible waypoint
// along the path, so a moving goal can be replanned without following stale nodes.
function waypoint(p: Point, q: Point): Point {
  const nodes = navigation()
  const start = closestNode(nodes, p),
    end = closestNode(nodes, q)
  const cost = new Float64Array(nodes.length).fill(Infinity)
  const parent = new Int16Array(nodes.length).fill(-1)
  const lower = new Float64Array(nodes.length)
  const open = [start],
    pending = new Set(open)
  cost[start] = 0
  while (open.length) {
    let top = 0
    for (let i = 1; i < open.length; i++)
      if (lower[open[i]] < lower[open[top]]) top = i
    const cur = open[top]
    open[top] = open[open.length - 1]
    open.pop()
    pending.delete(cur)
    if (cur === end) {
      for (let i = end; i !== start; i = parent[i])
        if (visible(p, nodes[i], 1.08)) return nodes[i]
      return nodes[start]
    }
    for (const j of nodes[cur].edges) {
      const alt = cost[cur] + Math.sqrt(d2(nodes[cur], nodes[j]))
      if (alt >= cost[j]) continue
      cost[j] = alt
      parent[j] = cur
      lower[j] = alt + Math.sqrt(d2(nodes[j], nodes[end]))
      if (!pending.has(j)) {
        pending.add(j)
        open.push(j)
      }
    }
  }
  return nodes[start]
}
type Plan = {
  goal: number
  phase: number
  point: Point
  wait: number
  armed: number
  previous: ArenaItem | null
}
// Match-local controller memory only. No navigation state enters authoritative
// snapshots. Replays consume the emitted inputs exactly as human inputs.
const plans = new WeakMap<Arena, Map<number, Plan>>()
function target(
  r: Race,
  k: Kart,
  d: ArenaDriver,
  plan: Plan,
  difficulty: Skill,
) {
  const expert = difficulty === 'hard'
  const novice = difficulty === 'easy'
  const a = r.arena!
  let score = Infinity,
    id = -1,
    goal: Point | null = null
  function choose(c: number, p: Point, w: number) {
    const weight = w * (plan.goal === c ? 0.72 : 1)
    if (weight < score) {
      score = weight
      id = c
      goal = p
    }
  }
  if (!d.held) {
    for (let i = 0; i < PADS.length; i++) {
      const p = PADS[i],
        dist = Math.sqrt(d2(p, d))
      if (dist < ARENA.padRadius + 0.1) continue
      const arrival = dist / (novice ? 8 : expert ? 11 : 10)
      const wait = Math.max(0, a.pads[i] / HZ - arrival)
      // Yield a contested pad to a nearer kart already pointing at it.
      const contested =
        !novice &&
        r.karts.some((other) => {
          if (other === k || other.retired) return false
          const rival = a.drivers[other.seat]
          return (
            !rival.held &&
            d2(rival, p) < (dist - 1) ** 2 &&
            Math.abs(wrap(angle(rival, p) - rival.yaw)) < 0.58
          )
        })
      const trap =
        !novice &&
        !d.shield &&
        !d.protection &&
        a.effects.some(
          (e) =>
            e.kind === 'Ribbon' &&
            e.owner !== k.seat &&
            d2(e, p) < 9 &&
            e.age + arrival * HZ < 300,
        )

      // Prefer a ready pickup and a clear lane. Spread out equal choices.
      choose(
        i,
        p,
        dist +
          wait * 18 +
          (contested ? 12 : 0) +
          (trap ? 16 : 0) +
          (visible(d, p, 1) ? 0 : 7) +
          ((i + k.seat + (r.seed >>> 0)) % 3),
      )
    }
  }
  if (d.held || !goal) {
    for (const other of r.karts) {
      if (other.retired || k === other) continue
      const p = a.drivers[other.seat],
        dist = Math.sqrt(d2(p, d))
      const clear = visible(d, p)
      // Cut across the next lane to intercept a moving rival. Limit the
      // prediction to a visible target and abandon it at a wall.
      const lead =
        clear && !novice && d.held === 'Bubble'
          ? forward(p, Math.min(dist * (expert ? 0.39 : 0.22), other.v * 0.65))
          : p
      // Give a recovering driver some breathing room. Prefer a rival with
      // intact balloons over ganging up on the one trailing the pack.
      const priority = novice
        ? 0
        : (3 - p.balloons) * 4 + (p.shield > 45 ? 12 : 0)
      choose(
        PADS.length + other.seat,
        visible(p, lead, ARENA.kartRadius) ? lead : p,
        dist + (clear ? 0 : 18) + (p.protection > 30 ? 18 : 0) + priority,
      )
    }
  }
  let dest: Point = goal ?? { x: 0, z: 0 }
  if (d.protection > 45 && d.held) {
    // Take a lane away from the nearest rival while recovering.
    const q = dest
    dest = PADS.reduce((a, b) =>
      d2(a, q) - 0.5 * d2(a, d) > d2(b, q) - 0.5 * d2(b, d) ? a : b,
    )
  }
  plan.goal = id
  return dest
}
export function arenaBot(r: Race, k: Kart, difficulty: Skill): Input {
  const a = r.arena
  if (!a || r.done || k.retired) return { steer: 0, brake: true }
  const d = a.drivers[k.seat]
  let controllers = plans.get(a)
  if (!controllers) {
    controllers = new Map()
    plans.set(a, controllers)
  }
  let plan = controllers.get(k.seat)
  if (!plan) {
    plan = {
      goal: -1,
      phase: 2 * Math.PI * rivalSample(r.seed, k.seat, 550),
      point: d,
      wait: 0,
      armed: r.tick,
      previous: null,
    }
    controllers.set(k.seat, plan)
  }
  if (d.held !== plan.previous) {
    plan.previous = d.held
    plan.armed = r.tick
    plan.wait = 0
  }
  const easy = difficulty === 'easy',
    hard = difficulty === 'hard'
  const interval = easy ? 12 : hard ? 4 : 8
  // Each seat owns a distinct search phase. Even four blocked drivers cannot
  // trigger more than one A* search per tick, including mixed difficulty rooms.
  const search = (r.tick + (r.seed >>> 4)) % 4 === k.seat
  const stale =
    plan.goal < PADS.length
      ? a.pads[plan.goal] > 0
      : (a.drivers[plan.goal - PADS.length]?.outAt ?? null) !== null
  if (search && (r.tick >= plan.wait || stale || !visible(d, plan.point, 1))) {
    const dest = target(r, k, d, plan, difficulty)
    plan.point = visible(d, dest, 1.08)
      ? { x: dest.x, z: dest.z }
      : waypoint(d, dest)
    plan.wait = r.tick + interval
  } else if (plan.point === d) plan.point = PADS[k.seat]
  let look = plan.point
  // Forecast the intersection of observed paths. A bubble travelling away
  // from the driver shouldn't trigger evasive steering or waste a shield.
  let threatened = false
  if (!d.protection && !d.shield) {
    for (const e of a.effects) {
      if (e.owner === k.seat || d2(d, e) > 225) continue
      const bubble = e.kind === 'Bubble'
      const seconds = bubble ? Math.min(0.58, (90 - e.age) / HZ) : 0.73
      const ahead = forward(d, Math.max(k.v, 5) * seconds)
      const end = bubble ? forward(e, SPEED * seconds) : e
      const t = entry(d, ahead, e, bubble ? 1.92 : 2.45, end)
      if (!Number.isFinite(t) || !visible(d, e, 0)) continue
      if (
        !bubble &&
        (e.age + t * seconds * HZ > 300 || e.age + t * seconds * HZ < 30)
      )
        continue
      threatened = true
      if (easy || d.held === 'Shield' || (bubble && (!hard || e.age < 10)))
        break
      const at = bubble ? forward(e, t * seconds * SPEED) : e
      const side = wrap(angle(d, at) - d.yaw) > 0 ? -1 : 1
      for (const sign of [side, -side]) {
        const step = forward({ ...d, yaw: d.yaw + sign * 0.96 }, 5)
        if (visible(d, step, 1.08)) {
          look = step
          break
        }
      }
      break
    }
  }
  const wobble =
    Math.sin(r.tick * 0.038 + plan.phase) * (easy ? 0.24 : hard ? 0.026 : 0.09)
  const error = wrap(angle(d, look) - d.yaw + wobble)
  const steer = clamp(error * (hard ? 2.6 : easy ? 1.65 : 2.1), 1)
  const brake =
    Math.abs(error) > (easy ? 1.35 : 0.97) || k.v > (hard ? 11 : easy ? 8 : 10)
  const heldTicks = r.tick - plan.armed
  const ready = heldTicks >= (easy ? 24 : hard ? 4 : 12)
  let use = false
  if (ready) {
    if (d.held === 'Shield') {
      // Keep the four seconds of protection for incoming traffic, or
      // activate it before the next pickup to free a slot.
      const nearPad = PADS.some((p, i) => !a.pads[i] && d2(d, p) < 25)
      const watched = r.karts.some(
        (o) => !o.retired && o !== k && a.drivers[o.seat].aim === k.seat,
      )
      use =
        d.shield < 60 &&
        (!d.protection || nearPad) &&
        (threatened || watched || nearPad || heldTicks > 100 || easy)
    } else if (d.held === 'Ribbon') {
      const drop = forward(d, -1.6)
      const chase = r.karts.some((o) => {
        if (o.retired || o === k) return false
        const rival = a.drivers[o.seat]
        if (d2(rival, drop) > 144 || rival.protection > 40) return false
        if (easy) return true
        // A ribbon needs half a second to arm. Drop it in the pursuit
        // lane instead of on top of a kart that has already passed.
        const t = entry(
          forward(rival, o.v * 0.46),
          forward(rival, o.v * 1.34),
          drop,
          3.2,
        )
        return t !== Infinity && visible(drop, rival, 0)
      })
      const nearPad = PADS.some((p, i) => a.pads[i] < 150 && d2(drop, p) < 9)
      use = heldTicks > 150 || chase || nearPad
    } else if (d.held === 'Bubble' && d.aim !== null) {
      const rival = a.drivers[d.aim]
      const dist = Math.sqrt(d2(d, rival))
      const targetKart = r.karts.find((o) => o.seat === d.aim)!
      // Use the same limited lead as a human. A sharp crossing can
      // still outrun the bubble, so hold it for a clearer angle.
      const aimed = {
        ...d,
        yaw: bearing(
          d,
          rival,
          targetKart.v * Math.sin(rival.yaw),
          -targetKart.v * Math.cos(rival.yaw),
        ),
      }
      const t = entry(
        d,
        forward(aimed, 24),
        rival,
        ARENA.kartRadius + ARENA.bubbleRadius,
        forward(rival, targetKart.v * 1.5),
      )
      const favorable = Number.isFinite(t) && t * 90 >= rival.protection
      const patient = heldTicks < (hard ? 128 : 80)
      use =
        dist <= (easy ? 13 : hard ? 11 : 10) &&
        rival.protection <= (dist * HZ) / SPEED &&
        (easy || favorable || dist <= 3.25 || !patient)
    }
  }
  return { steer, brake: !use && brake, use }
}
