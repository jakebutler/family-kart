// Grinding: karts run along cables. Nobody can fall off one. Steering hops to
// the next, and whatever is in the way costs a little speed.
import { gpSample, GpChannel } from '../hash'
import {
  applyBoost,
  BOOST_STUNT,
  BOOST_STAR,
  DT,
  HZ,
  pushEvent,
  spinTicksFor,
  startSpin,
  startTrick,
  takeRings,
  vmaxOf,
  wrapPi,
} from '../physics'
import { hitAt, onLap, sampleAt } from '../track'
import type { GpHit, GpKart, GpSample, GpState, GpTrack } from '../types'
import type { RideCtx, RideRule } from './index'
import type { GpLine, GpRail, GpSnag } from './types'

type Ctx = RideCtx<'rail'>

/** Seconds that a hop from one line to the next takes. */
const HOP = 0.35
/** Ticks before the next hop while the stick is held over. */
const REST = 6
/** How far over the stick must be for a hop. */
const ASK = 0.42
const HOP_HIGH = 1.15
const PACE = 1.06
const LEAN = 1.09
const LEAST = 11
/** What a thing in the way leaves of the speed, and a gap that is not hopped. */
const SNAG_KEEP = 0.7
const GAP_KEEP = 0.86
/** Ticks before a driver can be knocked over to another cable again. */
const KNOCK = 40
/** What a knock leaves of the speed where there is no other cable. */
const KNOCK_KEEP = 0.86
/** Added to the speed in a `clank` that ends a leap: harder than any other. */
const SLAM = 20

export type OnLine = {
  /** Is there any cable here? */
  on: boolean
  lat: number
  up: number
  /** Metres that it goes right and up for each metre along. */
  dlat: number
  dup: number
}

const blankLine = (): OnLine => ({ on: false, lat: 0, up: 0, dlat: 0, dup: 0 })

function slope(at: GpLine['at'], i: number, k: 1 | 2) {
  const a = at[Math.max(0, i - 1)]
  const b = at[Math.min(at.length - 1, i + 1)]
  return b[0] > a[0] ? (b[k] - a[k]) / (b[0] - a[0]) : 0
}

/** A line at a station, smooth through its points and held beyond its ends. */
export function lineAt(line: GpLine, s: number, out: OnLine = blankLine()) {
  const { at, gaps } = line
  const n = at.length
  out.on = s >= at[0][0] && s <= at[n - 1][0]
  if (gaps)
    for (let i = 0; i < gaps.length; i++)
      if (s > gaps[i][0] && s < gaps[i][1]) out.on = false
  let i = 0
  while (i < n - 2 && s > at[i + 1][0]) i++
  const a = at[i]
  const b = at[Math.min(n - 1, i + 1)]
  const w = b[0] - a[0]
  const u = w > 0 ? Math.max(0, Math.min(1, (s - a[0]) / w)) : 0
  const u2 = u * u
  const u3 = u2 * u
  const h0 = 2 * u3 - 3 * u2 + 1
  const h1 = u3 - 2 * u2 + u
  const h2 = -2 * u3 + 3 * u2
  const h3 = u3 - u2
  const d0 = 6 * u2 - 6 * u
  const d1 = 3 * u2 - 4 * u + 1
  const d3 = 3 * u2 - 2 * u
  for (const k of [1, 2] as const) {
    const m0 = slope(at, i, k) * w
    const m1 = slope(at, i + 1, k) * w
    const v = a[k] * h0 + m0 * h1 + b[k] * h2 + m1 * h3
    const d = w > 0 ? ((a[k] - b[k]) * d0 + m0 * d1 + m1 * d3) / w : 0
    if (k === 1) {
      out.lat = v
      out.dlat = d
    } else {
      out.up = v
      out.dup = d
    }
  }
  return out
}

const A = blankLine()
const B = blankLine()

const n0 = (v: number | undefined) => v ?? 0

/** The gap of a line that lies over a station, if any. */
function gapAt(line: GpLine, s: number) {
  for (const g of line.gaps ?? []) if (s > g[0] && s < g[1]) return g
  return null
}

/** Metres that a kart flies above its line in a gap, by the share of the gap. */
const overGap = (g: readonly [number, number], u: number) =>
  4 * u * (1 - u) * Math.min(2.4, 0.5 + (g[1] - g[0]) * 0.13)

/**
 * Metres above the road at which karts grind past a place, or null if no cable
 * runs there. Over a gap it is the height of the hop.
 */
export function cableAt(track: GpTrack, s: number, lateral: number) {
  let high: number | null = null
  let near = 1.6
  for (const r of track.rides ?? []) {
    if (r.kind !== 'rail' || s < r.s0 || s > r.s1) continue
    for (const line of r.lines) {
      const l = lineAt(line, s, B)
      const g = gapAt(line, s)
      if (!l.on && !g) continue
      const d = Math.abs(l.lat - lateral)
      if (d >= near) continue
      near = d
      high = l.up + (g ? overGap(g, (s - g[0]) / (g[1] - g[0])) : 0)
    }
  }
  return high
}

/** Is there cable without a break over this stretch of a line? */
function whole(line: GpLine, s0: number, s1: number) {
  const { at, gaps } = line
  if (s0 < at[0][0] || s1 > at[at.length - 1][0]) return false
  for (const g of gaps ?? []) if (g[0] < s1 && g[1] > s0) return false
  return true
}

/** Where the leap onto the cables comes down: the start, if there is none. */
const touchdown = (ride: GpRail) => ride.s0 + (ride.fly ?? 0)

/** The nearest line to a lateral at a station, or -1. */
function nearest(
  ride: GpRail,
  s: number,
  lat: number,
  up: number,
  lap: number,
) {
  let best = -1
  let near = Infinity
  // Whoever leaps onto the cables looks at where they come down.
  const at = ride.fly ? Math.max(s, touchdown(ride) + 1) : s
  for (let i = 0; i < ride.lines.length; i++) {
    const line = ride.lines[i]
    if (!onLap(line, lap) || !lineAt(line, at, B).on) continue
    const l = lineAt(line, s, B)
    const d = Math.abs(l.lat - lat) + Math.abs(l.up - up) * 0.4
    if (d >= near) continue
    near = d
    best = i
  }
  return best
}

/** The next line on one side at the station where a hop would land, or -1. */
export function nextLine(
  ride: GpRail,
  from: number,
  side: number,
  s: number,
  lap: number,
) {
  if (ride.fly) s = Math.max(s, touchdown(ride) + 1)
  const here = lineAt(ride.lines[from], s, A).lat
  let best = -1
  let near = Infinity
  for (let i = 0; i < ride.lines.length; i++) {
    if (i === from || !onLap(ride.lines[i], lap)) continue
    const l = lineAt(ride.lines[i], s, B)
    const d = (l.lat - here) * side
    if (!l.on || d < 0.6 || d >= near) continue
    near = d
    best = i
  }
  return best
}

/** Starts a hop from wherever the kart is now to another line. */
function hopTo(
  ctx: Pick<Ctx, 'k' | 'ride'>,
  line: number,
  s: number,
  lat: number,
  up: number,
) {
  const { k, ride } = ctx
  const to = lineAt(ride.lines[line], s, B)
  k.rideN = line
  k.rideU = 0
  k.rideLat = lat - to.lat
  k.rideV = up - to.up
  k.hopCool = Math.round(HOP * HZ) + REST
}

/** The first thing in the way on a line between two stations. */
function snagOn(
  ride: GpRail,
  line: number,
  s0: number,
  s1: number,
  lap: number,
) {
  let first: GpSnag | null = null
  for (const g of ride.snags ?? [])
    if (g.line === line && g.s >= s0 && g.s < s1 && onLap(g, lap))
      if (!first || g.s < first.s) first = g
  return first
}

/** Metres until something on this line asks for a hop, or Infinity. */
function trouble(
  ride: GpRail,
  line: number,
  s: number,
  reach: number,
  lap: number,
) {
  const l = ride.lines[line]
  if (!onLap(l, lap)) return 0
  const snag = snagOn(ride, line, s + 0.6, s + reach, lap)
  let d = snag ? snag.s - s : Infinity
  for (const g of l.gaps ?? [])
    if (g[0] > s && g[0] < s + reach) d = Math.min(d, g[0] - s)
  const end = l.at[l.at.length - 1][0]
  if (end < ride.s1 - 2 && end < s + reach)
    d = Math.min(d, Math.max(0, end - s))
  return d
}

/** The better neighbour to flee to, or -1. */
function refuge(
  ride: GpRail,
  from: number,
  s: number,
  reach: number,
  lap: number,
) {
  let best = -1
  let far = trouble(ride, from, s, reach, lap)
  for (const side of [-1, 1]) {
    const i = nextLine(ride, from, side, s + 7, lap)
    if (i < 0 || !whole(ride.lines[i], s, s + 7)) continue
    const d = trouble(ride, i, s, reach + 20, lap)
    if (d <= far + 4) continue
    far = d
    best = i
  }
  return best
}

function ride(ctx: Ctx): boolean {
  const { track, gp, k, ride, hit, tick, help, car } = ctx
  const spun = k.mode === 'spin' || k.mode === 'squash'
  const here = hit.sample
  const level = Math.hypot(here.tx, here.tz) || 1
  let v = Math.max(0, (k.vx * here.tx + k.vz * here.tz) / level)
  // Pace: the cable carries a kart along, faster downhill and leaning forward.
  const line = ride.lines[n0(k.rideN)]
  const lap = gp.leaderLap
  // The leap onto the cables: one arc for everybody, whatever their speed.
  const flying = hit.s < touchdown(ride)
  const lean = !spun && ctx.pitch > 0.4 ? LEAN : 1
  // Cables beside the road are no meadow.
  const lat0 = hit.lateral
  hit.lateral = 0
  let want = vmaxOf(k, gp, hit) * (ride.pace ?? PACE) * lean
  hit.lateral = lat0
  if (spun) want *= 0.45
  else if (ctx.brake && k.boostSrc !== BOOST_STAR) want *= 0.62
  const now = lineAt(line, hit.s, A)
  v += (want - v) * (v > want ? 0.9 : 1.5) * DT
  if (!flying) v -= (now.dup + hit.sample.ty) * gp.tune.gravity * 0.3 * DT
  v = Math.max(LEAST, v)

  // Hops: the driver's, or those that help makes for small children.
  k.hopCool = n0(k.hopCool)
  const s = hit.s
  const free = n0(k.rideU) >= 1 && !k.hopCool && !spun && k.rocket !== 1
  const land = s + v * HOP
  // Hops start from where the kart is: it may be over a gap.
  const up0 = k.y - (hit.sample.y - hit.lateral * hit.sample.ny)
  if (free && Math.abs(ctx.steer) > ASK) {
    const side = Math.sign(ctx.steer)
    const to = nextLine(ride, n0(k.rideN), side, land, lap)
    if (to >= 0) {
      hopTo(ctx, to, s, lat0, up0)
      pushEvent(gp, tick, 'swap', k.seat, side, to)
    }
  } else if (free) {
    const l = line.at[line.at.length - 1][0]
    // A cable that ends, or that this lap has taken away.
    const ends = !onLap(line, lap) || (l < ride.s1 - 2 && l - s < v * 0.5)
    const d =
      (help || ends) && !flying
        ? trouble(ride, n0(k.rideN), s, v * 0.8, lap)
        : Infinity
    const to = d < Infinity ? refuge(ride, n0(k.rideN), s, 30, lap) : -1
    if (to >= 0) {
      const side = lineAt(ride.lines[to], s, B).lat > now.lat ? 1 : -1
      hopTo(ctx, to, s, lat0, up0)
      pushEvent(gp, tick, 'swap', k.seat, side, to)
    }
  }

  const next = s + v * DT
  const on = ride.lines[n0(k.rideN)]
  // Things in the way: a knock and a little less speed.
  const snag = snagOn(ride, n0(k.rideN), s - 0.4, next + 0.8, lap)
  if (snag && n0(k.rideU) >= 0.75 && !k.invulnTicks && k.starTicks <= 0) {
    v = Math.max(LEAST, v * SNAG_KEEP)
    k.invulnTicks = 40
    k.shockTicks = 20
    pushEvent(gp, tick, 'crash', k.seat, v, -1)
  }
  const was = gapAt(on, s)
  const is = gapAt(on, next)
  if (is && !was && n0(k.rideU) >= 1) pushEvent(gp, tick, 'hop', k.seat, 4)
  if (was && !is && n0(k.rideU) >= 1) {
    v = Math.max(LEAST, v * GAP_KEEP)
    pushEvent(gp, tick, 'clank', k.seat, v, n0(k.rideN))
  }

  // Move: along by the speed, across and up by the line.
  const to = hitAt(track, next, 0, hit)
  const p = to.sample
  const l = lineAt(on, to.s, B)
  let lat = l.lat
  let up = l.up
  if (is) {
    const u = (next - is[0]) / (is[1] - is[0])
    const e = Math.min(1, n0(k.rideU))
    up += overGap(is, u) * e * e
  }
  const u0 = n0(k.rideU)
  if (u0 < 1) {
    const u = Math.min(1, u0 + DT / HOP)
    const e = u * u * (3 - 2 * u)
    lat += n0(k.rideLat) * (1 - e)
    // In the leap it is a slide across the sky, not another hop.
    up += n0(k.rideV) * (1 - e) + (flying ? 0 : 4 * u * (1 - u) * HOP_HIGH)
    k.rideU = u
    if (u >= 1) {
      k.rideLat = k.rideV = 0
      if (!flying) pushEvent(gp, tick, 'clank', k.seat, v, n0(k.rideN))
    }
  }
  if (flying && next >= touchdown(ride)) {
    k.trickPending = false
    pushEvent(gp, tick, 'clank', k.seat, v + SLAM, n0(k.rideN))
    if (!spun) {
      applyBoost(k, Math.round(0.75 * HZ), 1.2, BOOST_STUNT)
      pushEvent(gp, tick, 'trickLand', k.seat, k.trickKind)
    }
  }
  to.lateral = lat
  const side = -((k.x - p.x) * p.nx + (k.z - p.z) * p.nz)
  const x = p.x - p.nx * lat
  const y = p.y - p.ny * lat + up
  const z = p.z - p.nz * lat
  const drift = (lat - side) * HZ
  k.vy = Math.max(-20, Math.min(20, (y - k.y) * HZ))
  k.x = x
  k.y = y
  k.z = z
  // On a steep road too the whole speed is in these two, as everywhere else.
  const flat = Math.hypot(p.tx, p.tz) || 1
  k.vx = (p.tx / flat) * v
  k.vz = (p.tz / flat) * v
  k.projI = to.i
  k.wrapS = to.s
  k.hitLevel = to.level
  k.airTicks = flying ? k.airTicks + 1 : 0
  k.groundedTicks = 0
  if (!spun) {
    k.mode = flying ? 'air' : 'rail'
    const face = p.yaw + Math.atan(l.dlat) * 0.9
    k.yaw = wrapPi(k.yaw + wrapPi(face - k.yaw) * 0.3)
  }
  // The view leans a kart by its turning, so a hop turns it a little.
  k.yawRate += (Math.max(-3, Math.min(3, drift * 0.22)) - k.yawRate) * 0.2
  k.pitch += (Math.atan(l.dup + p.ty) - k.pitch) * 0.25
  k.roll *= 0.8
  k.surface = 'road'
  k.inWater = false
  k.skid = false
  k.wrongWayTicks = 0
  k.offWrong = k.wallPin = 0
  car.turn += (ctx.steer - car.turn) * 0.28
  takeRings(track, gp, k, to, tick)
  return true
}

const spot = {} as GpSample

/** Throws a kart over to the next cable on one side, if there is one. */
function shove(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  ride: GpRail,
  side: number,
  tick: number,
) {
  const s = k.wrapS
  const p = sampleAt(track, s, spot)
  const level = Math.hypot(p.tx, p.tz) || 1
  const v = Math.max(LEAST, (k.vx * p.tx + k.vz * p.tz) / level)
  const land = s + v * HOP
  const to = nextLine(ride, n0(k.rideN), side, land, gp.leaderLap)
  if (to < 0 || !whole(ride.lines[to], land - 1, land + 3)) return false
  const lat = -((k.x - p.x) * p.nx + (k.z - p.z) * p.nz)
  hopTo({ k, ride }, to, s, lat, k.y - (p.y - lat * p.ny))
  pushEvent(gp, tick, 'swap', k.seat, side, to)
  return true
}

/** Slides two karts on one cable apart along it, by 5 cm a tick each. */
function part(track: GpTrack, k: GpKart, o: GpKart) {
  const p = sampleAt(track, o.wrapS, spot)
  const by = 0.05 / (Math.hypot(p.tx, p.tz) || 1)
  k.x -= p.tx * by
  k.z -= p.tz * by
  o.x += p.tx * by
  o.z += p.tz * by
}

/** It was knocked over a moment ago and is left in peace. */
const rested = (k: GpKart, tick: number) =>
  k.kickedAt !== undefined && tick - k.kickedAt < KNOCK

const calm = (k: GpKart, tick: number) =>
  k.mode === 'rail' &&
  k.invulnTicks <= 0 &&
  k.starTicks <= 0 &&
  !rested(k, tick)

/** Two karts on the same cable: one of them has to go. Nobody falls. */
function meet(
  track: GpTrack,
  gp: GpState,
  a: GpKart,
  b: GpKart,
  tick: number,
): boolean {
  if (a.ride !== b.ride) return false
  const ride = track.rides![a.ride!] as GpRail
  for (const [k, o] of [
    [a, b],
    [b, a],
  ])
    if (k.starTicks > 0 && o.starTicks <= 0)
      startSpin(gp, o, spinTicksFor(gp), tick)
  if (a.rideN !== b.rideN) return true
  const [ua, ub] = [n0(a.rideU), n0(b.rideU)]
  if (ua < 1 || ub < 1) {
    // Whoever hops onto a taken cable knocks its owner on to the next.
    const [k, o] = ua < ub ? [a, b] : [b, a]
    if (!calm(o, tick)) return true
    const side = n0(k.rideLat) > 0 ? -1 : 1
    if (!shove(track, gp, o, ride, side, tick)) {
      o.vx *= KNOCK_KEEP
      o.vz *= KNOCK_KEEP
    }
    o.kickedBy = k.seat
    o.kickedAt = tick
    pushEvent(gp, tick, 'bump', k.seat, o.seat)
    return true
  }
  // One runs into the other from behind, or both came down in one place.
  const [k, o] = b.wrapS > a.wrapS ? [a, b] : [b, a]
  part(track, k, o)
  const speed = (q: GpKart) => Math.hypot(q.vx, q.vz)
  const held = speed(k) - speed(o) > 0.3 || o.wrapS - k.wrapS < 1
  if (!held || rested(k, tick) || rested(o, tick)) return true
  const knocked = calm(o, tick) ? o : calm(k, tick) ? k : null
  if (!knocked) return true
  const sides = k.seat % 2 ? [1, -1] : [-1, 1]
  if (!sides.some((side) => shove(track, gp, knocked, ride, side, tick)))
    return true
  knocked.kickedBy = knocked === o ? k.seat : o.seat
  knocked.kickedAt = tick
  pushEvent(gp, tick, 'bump', k.seat, o.seat)
  return true
}

export const RAIL: RideRule<'rail'> = {
  meet,
  board({ gp, k, ride, hit }) {
    if (k.mode === 'rescue' || k.mode === 'glide' || k.mode === 'swim')
      return false
    if (hit.s > ride.s1 - 14) return false
    const high = k.y - (hit.sample.y - hit.lateral * hit.sample.ny)
    const i = nearest(ride, hit.s + 1, hit.lateral, high, gp.leaderLap)
    if (i < 0) return false
    if (ride.board !== 'air') return true
    const l = lineAt(ride.lines[i], hit.s, B)
    return (
      k.mode === 'air' &&
      k.vy < 4 &&
      Math.abs(l.lat - hit.lateral) < 2.4 &&
      high > l.up - 1.4 &&
      high < l.up + 1.2
    )
  },
  enter(ctx) {
    const { k, ride, hit, gp, tick } = ctx
    const high = k.y - (hit.sample.y - hit.lateral * hit.sample.ny)
    const i = nearest(ride, hit.s + 1, hit.lateral, high, gp.leaderLap)
    hopTo(ctx, i, hit.s, hit.lateral, high)
    const flying = hit.s < touchdown(ride)
    // It is a short way down: no need for the whole of a hop.
    k.rideU = 0.45
    const u = 0.45
    const e = u * u * (3 - 2 * u)
    const arc = flying ? 0 : 4 * u * (1 - u) * HOP_HIGH
    k.rideLat = n0(k.rideLat) / (1 - e)
    k.rideV = (n0(k.rideV) - arc) / (1 - e)
    k.trickPending = false
    const spun = k.mode === 'spin' || k.mode === 'squash'
    if (!flying) {
      if (!spun) k.mode = 'rail'
      pushEvent(gp, tick, 'clank', k.seat, Math.hypot(k.vx, k.vz), i)
      return
    }
    k.airTicks = 0
    k.launched = 1
    if (spun) return
    k.mode = 'air'
    pushEvent(gp, tick, 'hop', k.seat, 9)
    startTrick(gp, k, tick)
  },
  step: ride,
  exit({ k, ride, gp, tick, hit }) {
    if (k.mode === 'rescue') return
    k.rideN = 0
    const spun = k.mode === 'spin' || k.mode === 'squash'
    if (!spun) k.mode = 'air'
    k.airTicks = 0
    k.groundedTicks = 0
    const leap = hit.s >= ride.s1 - 1 ? (ride.leap ?? 7) : 2
    k.vy = leap
    if (leap < 3 || spun) return
    // The far end throws everybody into the air, with a boost for style.
    k.launched = 1
    k.y += leap * DT
    pushEvent(gp, tick, 'hop', k.seat, leap)
    startTrick(gp, k, tick)
    applyBoost(k, Math.round(0.75 * HZ), 1.2, BOOST_STUNT)
  },
  aim(race, { track, k, ride, hit, gp }, skill) {
    if (ride.board === 'air')
      return aside(race.seed, track, k, ride, hit.lateral, skill)
    const from = { ...hit, s: ride.s0 }
    const i = pickLine(race.seed, track, gp, k, ride, from, skill, true)
    return lineAt(ride.lines[i], ride.s0 + 1, A).lat
  },
  bot(race, { track, k, ride, hit, gp }, input, skill) {
    input.steer = 0
    input.brake = false
    input.pitch = skill === 'easy' ? 0 : 1
    if (n0(k.rideU) < 1) return
    const at = n0(k.rideN)
    const early = hit.s < touchdown(ride) + 4
    const want = pickLine(race.seed, track, gp, k, ride, hit, skill, early)
    if (want === at) return
    const a = lineAt(ride.lines[at], hit.s + 7, A).lat
    const b = lineAt(ride.lines[want], hit.s + 7, B).lat
    if (nextLine(ride, at, Math.sign(b - a), hit.s + 8, gp.leaderLap) >= 0)
      input.steer = Math.sign(b - a)
  },
}

/**
 * Cables beside a road: some computer drivers take the ramp to them, some laps.
 * Returns where that ramp is.
 */
function aside(
  seed: number,
  track: GpTrack,
  k: GpKart,
  ride: GpRail,
  from: number,
  skill: string,
) {
  const keen = skill === 'easy' ? 0.25 : skill === 'hard' ? 0.55 : 0.4
  const taste = GpChannel.cpuRoute + 4700 + n0(k.lap) * 53 + (ride.s0 | 0)
  const u = gpSample(seed, k.seat, taste)
  if (u > keen) return null
  let side: number | null = null
  let near = Infinity
  for (const line of ride.lines) {
    const { lat, on } = lineAt(line, ride.s0 + 1, A)
    // Whoever is on the left takes the left one.
    const d = Math.abs(lat - from) + gpSample(seed, k.seat, taste + 7) * 5
    if (!on || d >= near) continue
    for (const r of track.ramps) {
      const gap = ride.s0 - r.s - r.length
      const over = lat > (r.lat0 ?? -99) - 1.6 && lat < (r.lat1 ?? 99) + 1.6
      if (gap < -4 || gap > 24 || !over) continue
      near = d
      const mid = r.lat0 === undefined ? lat : (r.lat0 + r.lat1!) / 2
      side = Math.abs(lat - mid) < 1 ? lat : mid
    }
  }
  return side
}

/** Weighs what lies on each line over the next metres. */
function pickLine(
  seed: number,
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  ride: GpRail,
  hit: GpHit,
  skill: string,
  /** It has not come down on them yet. */
  landing = false,
) {
  // From a leap a driver looks at the cables where it comes down.
  const s = ride.fly ? Math.max(hit.s, touchdown(ride)) : hit.s
  const lap = gp.leaderLap
  const reach = skill === 'easy' ? 26 : skill === 'hard' ? 48 : 38
  const mine = k.rideN ?? nearest(ride, s + 1, hit.lateral, 0, lap)
  let best = mine
  let most = -Infinity
  // Everybody sees the same coins. So that four drivers do not come down on one
  // cable, each has another in mind, and another one every lap.
  const live = ride.lines.filter((l) => onLap(l, lap) && lineAt(l, s + 1, A).on)
  const turn = Math.floor(
    gpSample(seed, 0, GpChannel.cpuRoute + 2900 + n0(k.lap)) * live.length,
  )
  const liked = landing ? live[(k.seat + turn) % live.length] : null
  for (let i = 0; i < ride.lines.length; i++) {
    const line = ride.lines[i]
    if (!onLap(line, lap)) continue
    if (i !== mine && !whole(line, s + 5, s + 10)) continue
    if (k.rideN === undefined && !lineAt(line, s + 1, A).on) continue
    let sum = i === mine ? 0.9 : 0
    if (line === liked) sum += 5
    // A steady liking for one line keeps four drivers from doing the same.
    const taste = GpChannel.cpuRoute + 3100 + i * 7 + Math.floor(s / 40) * 131
    sum += gpSample(seed, k.seat, taste) * 1.6
    const far = Math.abs(
      lineAt(line, s + 8, A).lat - lineAt(ride.lines[mine], s + 8, B).lat,
    )
    sum -= far * 0.12
    const d = trouble(ride, i, s + 1, reach, lap)
    if (d < Infinity) sum -= (skill === 'easy' ? 2 : 4) * (1.2 - d / reach)
    const near = (at: number, lat: number) => {
      const ds = at - s
      if (ds < 6 || ds > reach) return false
      return Math.abs(lineAt(line, at, A).lat - lat) < 1.4
    }
    for (let c = 0; c < track.coins.length; c++) {
      const coin = track.coins[c]
      if (near(coin.s, coin.lateral) && !gp.coins[c].cool) sum += 0.5
    }
    if (!k.item && !k.rouletteTicks)
      for (const row of track.boxes)
        for (const lane of row.lanes) if (near(row.s, lane)) sum += 1.4
    for (const r of track.rings)
      if (onLap(r, gp.leaderLap) && near(r.s, r.lateral)) sum += 2
    for (const o of gp.karts) {
      if (o === k || o.ride !== k.ride || o.rideN !== i) continue
      const ds = o.wrapS - s
      if (ds > 0 && ds < 9) sum -= 1.5
    }
    if (sum <= most) continue
    most = sum
    best = i
  }
  return best
}
