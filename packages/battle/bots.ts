import type { Input } from '../contracts'
import { gpSample } from '../gp/hash'
import { BOOST_MUSHROOM, fwdX, fwdZ, HZ, speedXZ, wrapPi } from '../gp/physics'
import type { GpKart, GpProjectile } from '../gp/types'
import type { Race } from '../sim'
import { DARK_WARN } from './drive'
import { PAW_HIT, PAW_WARN, standing } from './engine'
import { HELD, HORN, SHELL } from './items'
import {
  flood,
  navOf,
  near,
  newFlood,
  pathTo,
  type Flood,
  type Nav,
} from './nav'
import { arenaOf } from './session'
import { rimGap, sight, spaceOf, type Space } from './space'
import type { BattleState } from './types'

export type BattleSkill = 'easy' | 'normal' | 'hard'

/** How good they are. Nobody cheats: all differ only in these. */
const SKILL = {
  easy: {
    pace: 0.78,
    think: 36,
    wait: 130,
    aim: 0.28,
    spare: 13,
    eager: 0.55,
    /** How often it sees a shell or a ram coming, and from how far. */
    dodge: 0,
    see: 0,
    /** How often it keeps a shell behind the kart as a shield. */
    shield: 0,
    /** What it costs to pass close to others with empty hands. */
    shy: 0,
    /** What it costs to come where the one that it hunts would see it. */
    sneak: 0,
    /** How often it uses an item with nobody there to hit. */
    waste: 0.6,
    /** How often it lets a person get away. */
    kind: 0.75,
    /** Does it cut others off, and how much it likes company at a box. */
    cuts: false,
    company: 1,
  },
  normal: {
    pace: 0.88,
    think: 30,
    wait: 80,
    aim: 0.18,
    spare: 9,
    eager: 0.68,
    dodge: 0.2,
    see: 9,
    shield: 0.15,
    shy: 0,
    sneak: 0,
    waste: 0.25,
    kind: 0.4,
    cuts: false,
    company: 1,
  },
  hard: {
    pace: 1,
    think: 11,
    wait: 10,
    aim: 0.05,
    spare: 0,
    eager: 1.25,
    dodge: 0.9,
    see: 14,
    shield: 1,
    shy: 1.5,
    sneak: 2.5,
    waste: 0,
    kind: 0,
    cuts: true,
    company: 0.3,
  },
}

/** Metres a second for each metre of the circle that a kart drives round. */
const TURN = 1.9
/** Slow enough for the tightest corner. */
const LOW = 8
/** How far ahead it aims, in metres and in seconds. */
const REACH = 3.5
const REACH_V = 0.4
/** What it costs to turn round, for each place behind the kart. */
const BACK = 8
/** What a goal gains by being the one that it is after already. */
const STEADY = 7
/** What it is worth to go to somebody who is alone in another globe. */
const VISIT = 34

type Brain = {
  flood: Flood
  extra: Float32Array
  path: number[]
  /** Seat that it is after, or -1. */
  foe: number
  /** Place that it is on its way to, or -1. */
  goal: number
  /** Next time to think again. */
  next: number
  /** When it got what it holds now, and what that was. */
  since: number
  held: string | null
  trips: number
  swat: number
  /** Where it was a while ago, to notice that it gets nowhere. */
  x: number
  z: number
  check: number
  /** Reverses until then. */
  back: number
  roam: number
  use: boolean
}

const brains = new WeakMap<BattleState, Brain[]>()

function brainOf(st: BattleState, seat: number, nav: Nav) {
  let list = brains.get(st)
  if (!list) brains.set(st, (list = []))
  return (list[seat] ??= {
    flood: newFlood(nav),
    extra: new Float32Array(nav.n),
    path: [],
    foe: -1,
    goal: -1,
    next: 0,
    since: 0,
    held: null,
    trips: 0,
    swat: -1,
    x: 0,
    z: 0,
    check: 0,
    back: 0,
    roam: 0,
    use: false,
  })
}

/** Is another computer driver after somebody already? */
const hunted = (st: BattleState, seat: number, but: number) =>
  !!brains
    .get(st)
    ?.some((b, i) => i !== but && b?.foe === seat && st.drivers[i].balloons > 0)

/** Everywhere that a clever driver keeps away from, and by how much. */
function dangers(
  s: Space,
  race: Race,
  me: GpKart,
  nav: Nav,
  out: Float32Array,
  shy: number,
) {
  const st = race.battle!
  const gp = race.gp!
  out.fill(0)
  const mark = (
    x: number,
    z: number,
    room: number,
    r: number,
    cost: number,
  ) => {
    for (let i = 0; i < nav.n; i++) {
      const dx = nav.x[i] - x
      const dz = nav.z[i] - z
      if (nav.room[i] === room && dx * dx + dz * dz < r * r) out[i] += cost
    }
  }
  for (const p of gp.projectiles)
    if (p.live && p.kind === 'peel') mark(p.x, p.z, p.i ?? 0, 2.6, 9)
  for (const o of gp.karts)
    if (o !== me && o.starTicks > 30 && standing(race, o.seat))
      mark(o.x, o.z, st.drivers[o.seat].room, 9, 12)
  // With empty hands it gives the others a wide berth.
  if (shy && !me.item && me.starTicks <= 0)
    for (const o of gp.karts)
      if (o !== me && standing(race, o.seat))
        mark(
          o.x + o.vx * 0.5,
          o.z + o.vz * 0.5,
          st.drivers[o.seat].room,
          8.5,
          shy,
        )
  const { cat } = st
  if (cat.swat >= 0 && cat.t < PAW_WARN + PAW_HIT) {
    const w = s.def.swats[cat.swat]
    mark(w.x, w.z, 0, w.r + 1.4, 14)
  }
  if (st.sudden < 0) return
  const { sudden } = s.def
  for (let i = 0; i < nav.n; i++)
    if (
      sudden.kind === 'close'
        ? Math.hypot(nav.x[i] - sudden.x, nav.z[i] - sudden.z) > st.ring - 3
        : st.dark[nav.room[i]] > 0
    )
      out[i] += 14
}

const inDanger = (s: Space, st: BattleState, nav: Nav, i: number) => {
  if (st.sudden < 0) return false
  const { sudden } = s.def
  return sudden.kind === 'close'
    ? Math.hypot(nav.x[i] - sudden.x, nav.z[i] - sudden.z) > st.ring - 3
    : st.dark[nav.room[i]] > 0
}

/**
 * Where to cut somebody off: a place on the road ahead of it that this driver
 * reaches at about the same time, from round a corner if there is one. -1 if
 * it is better simply followed.
 */
function ambush(
  s: Space,
  nav: Nav,
  dist: ArrayLike<number>,
  o: GpKart,
  room: number,
) {
  const v = speedXZ(o)
  if (v < 5) return -1
  const [fx, fz] = [o.vx / v, o.vz / v]
  const y = o.y + 0.9
  let best = -1
  let least = 7
  for (let i = 0; i < nav.n; i++) {
    if (nav.room[i] !== room || Math.abs(nav.y[i] - o.y) > 1.6) continue
    const [dx, dz] = [nav.x[i] - o.x, nav.z[i] - o.z]
    const d = Math.hypot(dx, dz)
    if (d < 5 || d > 20 || dx * fx + dz * fz < 0.6 * d) continue
    const cost = Math.abs(dist[i] - d) + d * 0.15
    if (cost >= least) continue
    if (sight(s, room, o.x, y, o.z, nav.x[i], y, nav.z[i], 0.4, false) < 1)
      continue
    least = cost
    best = i
  }
  return best
}

function plan(
  s: Space,
  race: Race,
  k: GpKart,
  b: Brain,
  skill: BattleSkill,
  nav: Nav,
) {
  const st = race.battle!
  const gp = race.gp!
  const me = st.drivers[k.seat]
  const tick = race.tick
  const { spare, eager, shy, kind, sneak, cuts, company } = SKILL[skill]
  const rnd = (n: number) => gpSample(race.seed, k.seat, tick * 13 + n)
  const start = near(nav, k.x, k.y, k.z, me.room, st.pattern)
  dangers(s, race, k, nav, b.extra, shy)
  // Hunts round the corners rather than down the open, to turn up all at once.
  const prey = gp.karts.find((o) => o.seat === b.foe)
  if (sneak && k.item && prey && standing(race, prey.seat)) {
    const { room } = st.drivers[prey.seat]
    const y = prey.y + 0.9
    for (let i = 0; i < nav.n; i++) {
      if (nav.room[i] !== room) continue
      const [x, z] = [nav.x[i], nav.z[i]]
      const far = Math.hypot(x - prey.x, z - prey.z)
      if (far < 8 || far > 24) continue
      if (sight(s, room, prey.x, y, prey.z, x, nav.y[i] + 0.9, z, 0, true) >= 1)
        b.extra[i] += sneak
    }
  }
  // To turn round costs time and speed: rather go on and round a corner.
  const [hx, hz] = [fwdX(k.yaw), fwdZ(k.yaw)]
  for (let i = 0; i < nav.n; i++) {
    const [dx, dz] = [nav.x[i] - k.x, nav.z[i] - k.z]
    const d = Math.hypot(dx, dz)
    if (d > 1 && d < 7 && dx * hx + dz * hz < -0.25 * d) b.extra[i] += BACK
  }
  flood(nav, b.flood, start, st.pattern, b.extra, (i) => {
    const to = s.def.portals[s.def.portals[i].to].room
    return st.dark[to] >= DARK_WARN - 90
  })
  const { dist } = b.flood
  let goal = -1
  let best = -1e9
  const offer = (i: number, value: number, foe = -1) => {
    if (i < 0 || dist[i] === Infinity) return
    // Rather finish what it has begun than change its mind all the time.
    const same =
      b.goal >= 0 &&
      nav.room[b.goal] === nav.room[i] &&
      Math.hypot(nav.x[b.goal] - nav.x[i], nav.z[b.goal] - nav.z[i]) < 6
    const v = value - (inDanger(s, st, nav, i) ? 80 : 0) + (same ? STEADY : 0)
    if (v <= best) return
    best = v
    goal = i
    b.foe = foe
  }
  const armed = !!k.item && k.rouletteTicks <= 0
  const hot = k.starTicks > 40 || k.boostSrc === BOOST_MUSHROOM
  // Nobody should drive about alone in a globe while the others have fun.
  const inside = (room: number) =>
    gp.karts.filter(
      (o) => standing(race, o.seat) && st.drivers[o.seat].room === room,
    )
  const calls = (room: number) => {
    if (room === me.room || inside(me.room).length < 2) return 0
    const there = inside(room)
    return there.length === 1 && !race.cpu?.includes(there[0].seat) ? VISIT : 0
  }
  const visit = s.def.rooms.map((_, room) => calls(room))
  if (!k.item)
    s.def.boxes.forEach((p, i) => {
      const n = near(nav, p.x, p.y, p.z, roomOf(s, p.x, p.z), st.pattern)
      if (n < 0 || gp.boxes[i].cool > dist[n] * 5) return
      // Rather one near somebody else: that is where something happens.
      let lively = 0
      for (const o of gp.karts)
        if (o !== k && standing(race, o.seat)) {
          const far = Math.hypot(o.x - p.x, o.z - p.z)
          if (far > 5) lively = Math.max(lively, 13 - far * 0.45)
        }
      offer(n, 44 - dist[n] + lively * company + visit[nav.room[n]])
    })
  // Everybody is after the spare balloon.
  if (st.spare.at >= 0) {
    const p = s.def.boxes[st.spare.at]
    const n = near(nav, p.x, p.y, p.z, roomOf(s, p.x, p.z), st.pattern)
    offer(n, (skill === 'easy' ? 44 : 66) - dist[n] * 0.7)
  }
  for (const o of gp.karts) {
    if (o === k || !standing(race, o.seat)) continue
    const d = st.drivers[o.seat]
    const n = near(
      nav,
      o.x + o.vx * 0.5,
      o.y,
      o.z + o.vz * 0.5,
      d.room,
      st.pattern,
    )
    if (n < 0) continue
    // Give whoever has just been hit a break, and spread the trouble.
    const last = st.hits.reduce(
      (t, h) => (h.seat === o.seat ? h.tick : t),
      -9999,
    )
    const human = !race.cpu?.includes(o.seat)
    if (human && tick - last < spare * HZ) continue
    const soft = human ? kind * 24 : 0
    let value = (hot ? 74 : armed ? 46 * eager : 8 - shy * 4) - dist[n] * 0.8
    value += (3 - Math.min(3, d.balloons)) * 3
    if (me.lastFoe === o.seat) value += 5 * eager
    if (o.invulnTicks > 40) value -= 14
    value -= soft
    value += visit[d.room]
    if (o.starTicks > 40) value -= 90
    if (b.foe === o.seat) value += 6
    // Two at once are too many for one person, but for the best.
    if (human && skill !== 'hard' && hunted(st, o.seat, k.seat)) value -= 30
    const cut =
      cuts && dist[n] > 9 && (armed || hot)
        ? ambush(s, nav, dist, o, d.room)
        : -1
    offer(cut < 0 ? n : cut, value, o.seat)
    // With the last balloon and nothing in hand, make off.
    const scary =
      o.starTicks > 40 ||
      (skill !== 'easy' && !k.item && !!o.item && me.balloons === 1)
    if (scary && dist[n] < 26 && !hot) {
      let far = -1
      let most = -1e9
      for (let t = 0; t < 14; t++) {
        const i = Math.floor(rnd(40 + t) * nav.n)
        if (dist[i] === Infinity || dist[i] > 60) continue
        const gap =
          Math.hypot(nav.x[i] - o.x, nav.z[i] - o.z) +
          (nav.room[i] === d.room ? 0 : 45)
        if (gap - dist[i] * 0.4 > most) {
          most = gap - dist[i] * 0.4
          far = i
        }
      }
      offer(far, o.starTicks > 40 ? 60 : me.balloons === 1 ? 38 : 22)
    }
  }
  if (best < 12) {
    // Nothing better to do: go and see what is round some corner.
    if (
      b.roam < 0 ||
      dist[b.roam] < 5 ||
      dist[b.roam] === Infinity ||
      rnd(3) < 0.1
    ) {
      b.roam = Math.floor(rnd(5) * nav.n)
      // One of a few corners: the one with somebody near it.
      let least = Infinity
      for (let t = 0; t < 8; t++) {
        const i = Math.floor(rnd(60 + t) * nav.n)
        for (const o of gp.karts) {
          if (o === k || !standing(race, o.seat)) continue
          if (st.drivers[o.seat].room !== nav.room[i]) continue
          const far = Math.hypot(nav.x[i] - o.x, nav.z[i] - o.z)
          if (dist[i] === Infinity || far >= least) continue
          least = far
          b.roam = i
        }
      }
    }
    offer(b.roam, 12)
  }
  b.goal = goal
  pathTo(b.flood, goal, b.path)
}

const roomOf = (s: Space, x: number, z: number) => {
  const { rooms } = s.def
  if (rooms.length === 1) return 0
  let best = 0
  for (let i = 1; i < rooms.length; i++)
    if (
      Math.hypot(rooms[i].x - x, rooms[i].z - z) <
      Math.hypot(rooms[best].x - x, rooms[best].z - z)
    )
      best = i
  return best
}

const aim = { x: 0, z: 0 }

/** The furthest point of the way ahead that it can simply drive to. */
function lookAhead(s: Space, race: Race, k: GpKart, b: Brain, nav: Nav) {
  const st = race.battle!
  const room = st.drivers[k.seat].room
  const { path } = b
  // Drop what lies behind.
  let from = 0
  let gap = Infinity
  for (let i = 0; i < Math.min(8, path.length); i++) {
    if (nav.room[path[i]] !== room) break
    const d =
      Math.hypot(nav.x[path[i]] - k.x, nav.z[path[i]] - k.z) +
      Math.abs(nav.y[path[i]] - k.y) * 2
    if (d < gap) {
      gap = d
      from = i
    }
  }
  if (from > 0) path.splice(0, from)
  if (!path.length) return false
  aim.x = nav.x[path[0]]
  aim.z = nav.z[path[0]]
  const reach = REACH + REACH_V * speedXZ(k)
  for (let i = 0; i < Math.min(12, path.length); i++) {
    const j = path[i]
    const via = b.flood.via[j]
    if (via >= 0) {
      // Right through the middle of the portal, and beyond.
      const p = s.def.portals[via]
      const off = (k.x - p.x) * Math.sin(p.yaw) - (k.z - p.z) * Math.cos(p.yaw)
      const deep = off > 5 ? -0.5 : 3
      aim.x = p.x - Math.sin(p.yaw) * deep
      aim.z = p.z + Math.cos(p.yaw) * deep
      return true
    }
    if (nav.room[j] !== room) break
    if (i > 1 && nav.y[j] < k.y - 1.2) {
      aim.x = nav.x[j]
      aim.z = nav.z[j]
      break
    }
    const y = Math.max(k.y, nav.y[j]) + 0.62
    const far = Math.hypot(nav.x[j] - k.x, nav.z[j] - k.z)
    // Not too far, or it cuts the corner and has to turn all at once.
    if (i > 1 && far > reach) break
    if (
      i > 1 &&
      sight(s, room, k.x, y, k.z, nav.x[j], y, nav.z[j], 1.15, false) < 1
    )
      break
    aim.x = nav.x[j]
    aim.z = nav.z[j]
  }
  return true
}

/**
 * Which way to swerve, -1 left or 1 right, if a shell or a kart at full tilt
 * is about to hit this one. 0 if all is well, or if it has not noticed.
 */
function swerve(s: Space, race: Race, k: GpKart, skill: BattleSkill) {
  const { dodge, see } = SKILL[skill]
  if (!dodge || k.starTicks > 20 || k.invulnTicks > 40) return 0
  const { room } = race.battle!.drivers[k.seat]
  let side = 0
  let soon = 0.9
  const check = (
    x: number,
    z: number,
    vx: number,
    vz: number,
    key: number,
    wide: number,
  ) => {
    const [dx, dz] = [k.x - x, k.z - z]
    const far = Math.hypot(dx, dz)
    if (far > see || far < 0.5) return
    const [rx, rz] = [vx - k.vx, vz - k.vz]
    const speed = Math.hypot(rx, rz)
    const t = (dx * rx + dz * rz) / (speed * speed || 1)
    if (speed < 4 || t <= 0 || t > soon) return
    // By how much it would miss, and on which side of the kart.
    const [mx, mz] = [x + rx * t - k.x, z + rz * t - k.z]
    if (Math.hypot(mx, mz) > wide) return
    if (gpSample(race.seed, k.seat, key) > dodge) return
    const right = mx * Math.cos(k.yaw) + mz * Math.sin(k.yaw)
    const free = (way: number) => {
      const tx = k.x + Math.cos(k.yaw) * way * 3.6 + fwdX(k.yaw) * 2
      const tz = k.z + Math.sin(k.yaw) * way * 3.6 + fwdZ(k.yaw) * 2
      if (rimGap(s.def.rooms[room], tx, tz) < 0.8) return 0
      const y = k.y + 0.7
      return sight(s, room, k.x, y, k.z, tx, y, tz, 0.5, false)
    }
    let way = right > 0 ? -1 : 1
    if (free(way) < 0.9 && free(-way) >= 0.9) way = -way
    soon = t
    side = way
  }
  for (const p of race.gp!.projectiles) {
    if (!p.live || p.bounce === HELD || p.i !== room) continue
    if (p.owner === k.seat && p.age < 40) continue
    check(p.x, p.z, p.vx, p.vz, p.id + 900, 1.9)
  }
  for (const o of race.gp!.karts) {
    if (o === k || !standing(race, o.seat)) continue
    if (race.battle!.drivers[o.seat].room !== room) continue
    if (o.starTicks <= 0 && o.boostSrc !== BOOST_MUSHROOM) continue
    if (Math.abs(o.y - k.y) > 1.5) continue
    check(o.x, o.z, o.vx, o.vz, Math.floor(race.tick / 50) + o.seat * 77, 2.3)
  }
  return side
}

/** A shell on its way to this kart, and how far off it is. */
function incoming(race: Race, k: GpKart) {
  let gap = Infinity
  for (const p of race.gp!.projectiles as GpProjectile[]) {
    if (!p.live || p.kind === 'peel' || p.bounce === HELD) continue
    if (p.owner === k.seat && p.age < 40) continue
    if (p.i !== race.battle!.drivers[k.seat].room) continue
    const dx = k.x - p.x
    const dz = k.z - p.z
    const d = Math.hypot(dx, dz)
    if (d > 16 || (p.vx * dx + p.vz * dz) / (d || 1) < 8) continue
    gap = Math.min(gap, d)
  }
  return gap
}

/** Should it use what it holds now? 0 no, 1 yes, 2 yes, behind it. */
function decide(
  s: Space,
  race: Race,
  k: GpKart,
  b: Brain,
  skill: BattleSkill,
): 0 | 1 | 2 {
  const st = race.battle!
  const tick = race.tick
  const { wait, aim: slack, spare, waste, kind } = SKILL[skill]
  const { item } = k
  if (!item || k.rouletteTicks > 0) return 0
  if (b.held !== item) {
    b.held = item
    b.since = tick
  }
  const ready = tick - b.since
  const shell = incoming(race, k)
  if (skill !== 'easy' && shell < 9)
    if (item === 'horn' || item === 'bubble') return 1
  // It takes a slow driver a while to see that somebody is near enough.
  const quick = skill === 'easy' ? 0.02 : skill === 'normal' ? 0.12 : 1
  if (ready < wait * (0.6 + 0.8 * gpSample(race.seed, k.seat, b.since)))
    return 0
  const me = st.drivers[k.seat]
  // Whoever is not so good at it lets some of them go for nothing.
  if (gpSample(race.seed, k.seat, b.since + 3) < waste && ready > wait + 40)
    return 1
  // A steady error for each item: sometimes off, never twice the same.
  const off = (gpSample(race.seed, k.seat, b.since + 5) - 0.5) * 2 * slack
  const open = () => {
    const [x, z] = [k.x + fwdX(k.yaw) * 14, k.z + fwdZ(k.yaw) * 14]
    const y = k.y + 0.7
    return (
      rimGap(s.def.rooms[me.room], x, z) > 0.5 &&
      sight(s, me.room, k.x, y, k.z, x, y, z, 0.5, false) >= 1
    )
  }
  let answer: 0 | 1 | 2 = 0
  for (const o of race.gp!.karts) {
    const d = st.drivers[o.seat]
    if (o === k || !standing(race, o.seat) || o.starTicks > 0) continue
    const human = !race.cpu?.includes(o.seat)
    const last = st.hits.reduce(
      (t, h) => (h.seat === o.seat ? h.tick : t),
      -9999,
    )
    if (human && tick - last < spare * HZ) continue
    if (human && gpSample(race.seed, k.seat, b.since + 21) < kind) continue
    const dx = o.x - k.x
    const dz = o.z - k.z
    const far = Math.hypot(dx, dz)
    if (d.room !== me.room || Math.abs(o.y - k.y) > 1.5) {
      if (item === 'seeker' && ready > 200 && b.foe === o.seat) answer = 1
      continue
    }
    const seen =
      far < 34 &&
      sight(s, me.room, k.x, k.y + 0.8, k.z, o.x, o.y + 0.8, o.z, 0, true) >= 1
    if (item === 'horn') {
      if (seen && far < HORN - 1 && o.invulnTicks < 10)
        if (gpSample(race.seed, k.seat, tick + 7) < quick) return 1
      continue
    }
    if (item === 'star') {
      if (far < 22) return 1
      continue
    }
    if (!seen || o.invulnTicks > 45) {
      if (item === 'seeker' && ready > 130 && far < 30) answer = 1
      continue
    }
    // Aim at where it will be.
    const t = far / SHELL
    const want = Math.atan2(dx + o.vx * t, -(dz + o.vz * t))
    const err = Math.abs(wrapPi(want - k.yaw + off))
    if (item === 'peel') {
      const behind = Math.abs(wrapPi(want - k.yaw)) > 2.5
      if (behind && far < 15) return 1
    } else if (item === 'mushroom') {
      if (far > 3 && far < 12 && err < 0.2 + 0.6 / far) return 1
    } else if (item === 'seeker') {
      if (far < 30 && err < 1) return 1
    } else if (item === 'bouncer') {
      if (err < slack + 1.2 / far) {
        // Not where it would come straight back.
        if (far < 7 || skill === 'easy' || open()) return 1
      }
      if (Math.abs(wrapPi(want - k.yaw + Math.PI + off)) < 0.12 && far < 14)
        return 2
    }
  }
  if (answer) return answer
  if (item === 'bubble') return me.balloons === 1 || ready > 200 ? 1 : 0
  if (item === 'peel') return ready > 420 ? 1 : 0
  if (item === 'star') return ready > 500 ? 1 : 0
  // A bank shot round the corner that somebody is behind.
  if (item === 'bouncer' && skill !== 'easy' && b.foe >= 0)
    return ready > 260 && tick % 40 === 0 && open() ? 1 : 0
  return 0
}

/** Drives a kart that nobody holds a phone for. */
export function battleBot(race: Race, seat: number, skill: BattleSkill): Input {
  const st = race.battle
  const gp = race.gp
  const k = gp?.karts.find((o) => o.seat === seat)
  if (!st || !gp || !k || !standing(race, seat))
    return { steer: 0, brake: false }
  if (gp.flow === 'countdown') {
    // Off the line at the right moment, more or less.
    const at = { easy: 95, normal: 66, hard: 62 }[skill]
    const late = Math.round(gpSample(race.seed, seat, 3) * 14)
    return { steer: 0, brake: false, gas: gp.countdownTick >= at + late }
  }
  const s = spaceOf(arenaOf(st.arena))
  const nav = navOf(s.def)
  const b = brainOf(st, seat, nav)
  const me = st.drivers[seat]
  const tick = race.tick
  const { pace, think } = SKILL[skill]
  const news =
    b.trips !== me.trips || (b.swat !== st.cat.swat && skill !== 'easy')
  if (tick >= b.next || news || !b.path.length) {
    b.trips = me.trips
    b.swat = st.cat.swat
    b.next = tick + think + ((tick + seat * 5) % 4)
    plan(s, race, k, b, skill, nav)
  }
  if (tick >= b.check) {
    // Going nowhere: back out, and think of something else.
    if (Math.hypot(k.x - b.x, k.z - b.z) < 2 && b.check > 0) {
      b.roam = -1
      b.next = 0
      if (k.mode === 'ground') b.back = tick + 38
    }
    b.x = k.x
    b.z = k.z
    b.check = tick + 90
  }

  const v = speedXZ(k)
  const some = lookAhead(s, race, k, b, nav)
  let tx = some ? aim.x : k.x + fwdX(k.yaw) * 5
  let tz = some ? aim.z : k.z + fwdZ(k.yaw) * 5
  const foe = b.foe >= 0 ? gp.karts.find((o) => o.seat === b.foe) : undefined
  if (foe && standing(race, foe.seat)) {
    const d = st.drivers[foe.seat]
    const far = Math.hypot(foe.x - k.x, foe.z - k.z)
    if (
      d.room === me.room &&
      far < 20 &&
      Math.abs(foe.y - k.y) < 1.2 &&
      sight(
        s,
        me.room,
        k.x,
        k.y + 0.7,
        k.z,
        foe.x,
        foe.y + 0.7,
        foe.z,
        0.8,
        false,
      ) >= 1
    ) {
      const t = Math.min(0.7, far / 22)
      tx = foe.x + foe.vx * t
      tz = foe.z + foe.vz * t
    }
  }
  const want = Math.atan2(tx - k.x, -(tz - k.z))
  // Those who are less good wander a little.
  const sway =
    (1 - pace) * 0.55 * Math.sin(tick * 0.045 + seat * 2.1 + race.seed)
  const jink = swerve(s, race, k, skill)
  const err = jink ? jink * 0.9 : wrapPi(want - k.yaw + sway)
  const steer = Math.max(-1, Math.min(1, err * 2.3))
  const bend = Math.abs(err)
  const close = Math.hypot(tx - k.x, tz - k.z)
  const top = k.stats.speed * pace
  // The circle that leads there, and how fast a kart gets round it.
  const round = close / (2 * Math.sin(Math.min(Math.PI / 2, bend)) + 0.01)
  const slow = bend > 1.3 && v > Math.max(LOW, TURN * round)
  if (tick < b.back)
    return {
      // Any more, and it would swing round on the spot.
      steer: -steer * 0.3,
      brake: true,
      gas: false,
      use: false,
      autoGas: false,
    }
  const use = decide(s, race, k, b, skill)
  // The button has to come up before it can be pressed again.
  const press = use > 0 && !b.use
  b.use = press
  const { shield } = SKILL[skill]
  const keeps =
    !use &&
    shield > 0 &&
    k.rouletteTicks <= 0 &&
    (k.item === 'peel' || k.item === 'bouncer' || k.item === 'seeker') &&
    gpSample(race.seed, seat, b.since + 11) < shield
  return {
    steer,
    itemHold: keeps,
    brake: slow || (use === 2 && press),
    gas: !slow && (v < top || k.boostTicks > 0),
    use: press,
    autoGas: false,
  }
}
