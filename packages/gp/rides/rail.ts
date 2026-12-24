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
  startTrick,
  takeRings,
  vmaxOf,
  wrapPi,
} from '../physics'
import { hitAt, onLap } from '../track'
import type { GpHit, GpKart, GpState, GpTrack } from '../types'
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

/** Is there cable without a break over this stretch of a line? */
function whole(line: GpLine, s0: number, s1: number) {
  const { at, gaps } = line
  if (s0 < at[0][0] || s1 > at[at.length - 1][0]) return false
  for (const g of gaps ?? []) if (g[0] < s1 && g[1] > s0) return false
  return true
}

/** The nearest line to a lateral at a station, or -1. */
function nearest(ride: GpRail, s: number, lat: number, up: number) {
  let best = -1
  let near = Infinity
  for (let i = 0; i < ride.lines.length; i++) {
    const l = lineAt(ride.lines[i], s, B)
    if (!l.on) continue
    const d = Math.abs(l.lat - lat) + Math.abs(l.up - up) * 0.4
    if (d >= near) continue
    near = d
    best = i
  }
  return best
}

/** The next line on one side at the station where a hop would land, or -1. */
export function nextLine(ride: GpRail, from: number, side: number, s: number) {
  const here = lineAt(ride.lines[from], s, A).lat
  let best = -1
  let near = Infinity
  for (let i = 0; i < ride.lines.length; i++) {
    if (i === from) continue
    const l = lineAt(ride.lines[i], s, B)
    const d = (l.lat - here) * side
    if (!l.on || d < 0.6 || d >= near) continue
    near = d
    best = i
  }
  return best
}

/** Starts a hop from wherever the kart is now to another line. */
function hopTo(ctx: Ctx, line: number, s: number, lat: number, up: number) {
  const { k, ride } = ctx
  const to = lineAt(ride.lines[line], s, B)
  k.rideN = line
  k.rideU = 0
  k.rideLat = lat - to.lat
  k.rideV = up - to.up
  k.hopCool = Math.round(HOP * HZ) + REST
}

/** The first thing in the way on a line between two stations. */
function snagOn(ride: GpRail, line: number, s0: number, s1: number) {
  let first: GpSnag | null = null
  for (const g of ride.snags ?? [])
    if (g.line === line && g.s >= s0 && g.s < s1 && (!first || g.s < first.s))
      first = g
  return first
}

/** Metres until something on this line asks for a hop, or Infinity. */
function trouble(ride: GpRail, line: number, s: number, reach: number) {
  const l = ride.lines[line]
  const snag = snagOn(ride, line, s + 0.6, s + reach)
  let d = snag ? snag.s - s : Infinity
  for (const g of l.gaps ?? [])
    if (g[0] > s && g[0] < s + reach) d = Math.min(d, g[0] - s)
  const end = l.at[l.at.length - 1][0]
  if (end < ride.s1 - 2 && end < s + reach)
    d = Math.min(d, Math.max(0, end - s))
  return d
}

/** The better neighbour to flee to, or -1. */
function refuge(ride: GpRail, from: number, s: number, reach: number) {
  let best = -1
  let far = trouble(ride, from, s, reach)
  for (const side of [-1, 1]) {
    const i = nextLine(ride, from, side, s + 7)
    if (i < 0 || !whole(ride.lines[i], s, s + 7)) continue
    const d = trouble(ride, i, s, reach + 20)
    if (d <= far + 4) continue
    far = d
    best = i
  }
  return best
}

function ride(ctx: Ctx): boolean {
  const { track, gp, k, ride, hit, tick, help, car } = ctx
  const spun = k.mode === 'spin' || k.mode === 'squash'
  let v = Math.max(0, k.vx * hit.sample.tx + k.vz * hit.sample.tz)
  // Pace: the cable carries a kart along, faster downhill and leaning forward.
  const line = ride.lines[n0(k.rideN)]
  const lean = !spun && ctx.pitch > 0.4 ? LEAN : 1
  let want = vmaxOf(k, gp, hit) * (ride.pace ?? PACE) * lean
  if (spun) want *= 0.45
  else if (ctx.brake && k.boostSrc !== BOOST_STAR) want *= 0.62
  const now = lineAt(line, hit.s, A)
  v += (want - v) * (v > want ? 0.9 : 1.5) * DT
  v -= (now.dup + hit.sample.ty) * gp.tune.gravity * 0.3 * DT
  v = Math.max(LEAST, v)

  // Hops: the driver's, or those that help makes for small children.
  k.hopCool = n0(k.hopCool)
  const s = hit.s
  const free = n0(k.rideU) >= 1 && !k.hopCool && !spun && k.rocket !== 1
  const land = s + v * HOP
  // Hops start from where the kart is: it may be over a gap.
  const lat0 = hit.lateral
  const up0 = k.y - (hit.sample.y - hit.lateral * hit.sample.ny)
  if (free && Math.abs(ctx.steer) > ASK) {
    const side = Math.sign(ctx.steer)
    const to = nextLine(ride, n0(k.rideN), side, land)
    if (to >= 0) {
      hopTo(ctx, to, s, lat0, up0)
      pushEvent(gp, tick, 'swap', k.seat, side, to)
    }
  } else if (free) {
    const l = line.at[line.at.length - 1][0]
    const ends = l < ride.s1 - 2 && l - s < v * 0.5
    const d = help || ends ? trouble(ride, n0(k.rideN), s, v * 0.8) : Infinity
    const to = d < Infinity ? refuge(ride, n0(k.rideN), s, 30) : -1
    if (to >= 0) {
      const side = lineAt(ride.lines[to], s, B).lat > now.lat ? 1 : -1
      hopTo(ctx, to, s, lat0, up0)
      pushEvent(gp, tick, 'swap', k.seat, side, to)
    }
  }

  const next = s + v * DT
  const on = ride.lines[n0(k.rideN)]
  // Things in the way: a knock and a little less speed.
  const snag = snagOn(ride, n0(k.rideN), s - 0.4, next + 0.8)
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
    up += 4 * u * (1 - u) * Math.min(2.4, 0.5 + (is[1] - is[0]) * 0.13) * e * e
  }
  const u0 = n0(k.rideU)
  if (u0 < 1) {
    const u = Math.min(1, u0 + DT / HOP)
    const e = u * u * (3 - 2 * u)
    lat += n0(k.rideLat) * (1 - e)
    up += n0(k.rideV) * (1 - e) + 4 * u * (1 - u) * HOP_HIGH
    k.rideU = u
    if (u >= 1) {
      k.rideLat = k.rideV = 0
      pushEvent(gp, tick, 'clank', k.seat, v, n0(k.rideN))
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
  k.vx = p.tx * v
  k.vz = p.tz * v
  k.projI = to.i
  k.wrapS = to.s
  k.hitLevel = to.level
  k.airTicks = 0
  k.groundedTicks = 0
  if (!spun) {
    k.mode = 'rail'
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

export const RAIL: RideRule<'rail'> = {
  board({ k, ride, hit }) {
    if (k.mode === 'rescue' || k.mode === 'glide' || k.mode === 'swim')
      return false
    if (hit.s > ride.s1 - 14) return false
    const high = k.y - (hit.sample.y - hit.lateral * hit.sample.ny)
    const i = nearest(ride, hit.s + 1, hit.lateral, high)
    if (i < 0) return false
    if (ride.board !== 'air') return true
    const l = lineAt(ride.lines[i], hit.s, B)
    return (
      k.mode === 'air' &&
      k.vy < 2 &&
      Math.abs(l.lat - hit.lateral) < 1.9 &&
      high > l.up - 0.9 &&
      high < l.up + 0.9
    )
  },
  enter(ctx) {
    const { k, ride, hit, gp, tick } = ctx
    const high = k.y - (hit.sample.y - hit.lateral * hit.sample.ny)
    const i = nearest(ride, hit.s + 1, hit.lateral, high)
    hopTo(ctx, i, hit.s, hit.lateral, high)
    // It is a short way down: no need for the whole of a hop.
    k.rideU = 0.45
    const u = 0.45
    const e = u * u * (3 - 2 * u)
    const arc = 4 * u * (1 - u) * HOP_HIGH
    k.rideLat = n0(k.rideLat) / (1 - e)
    k.rideV = (n0(k.rideV) - arc) / (1 - e)
    k.trickPending = false
    if (k.mode !== 'spin' && k.mode !== 'squash') k.mode = 'rail'
    pushEvent(gp, tick, 'clank', k.seat, Math.hypot(k.vx, k.vz), i)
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
    if (ride.board === 'air') return null
    const from = { ...hit, s: ride.s0 }
    const i = pickLine(race.seed, track, gp, k, ride, from, skill)
    return lineAt(ride.lines[i], ride.s0 + 1, A).lat
  },
  bot(race, { track, k, ride, hit, gp }, input, skill) {
    input.steer = 0
    input.brake = false
    input.pitch = skill === 'easy' ? 0 : 1
    if (n0(k.rideU) < 1) return
    const at = n0(k.rideN)
    const want = pickLine(race.seed, track, gp, k, ride, hit, skill)
    if (want === at) return
    const a = lineAt(ride.lines[at], hit.s + 7, A).lat
    const b = lineAt(ride.lines[want], hit.s + 7, B).lat
    if (nextLine(ride, at, Math.sign(b - a), hit.s + 8) >= 0)
      input.steer = Math.sign(b - a)
  },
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
) {
  const s = hit.s
  const reach = skill === 'easy' ? 26 : skill === 'hard' ? 48 : 38
  const mine = k.rideN ?? nearest(ride, s + 1, hit.lateral, 0)
  let best = mine
  let most = -Infinity
  for (let i = 0; i < ride.lines.length; i++) {
    const line = ride.lines[i]
    if (i !== mine && !whole(line, s + 5, s + 10)) continue
    if (k.rideN === undefined && !lineAt(line, s + 1, A).on) continue
    let sum = i === mine ? 0.9 : 0
    // A steady liking for one line keeps four drivers from doing the same.
    const taste = GpChannel.cpuRoute + 3100 + i * 7 + Math.floor(s / 40) * 131
    sum += gpSample(seed, k.seat, taste) * 1.6
    const far = Math.abs(
      lineAt(line, s + 8, A).lat - lineAt(ride.lines[mine], s + 8, B).lat,
    )
    sum -= far * 0.12
    const d = trouble(ride, i, s + 1, reach)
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
