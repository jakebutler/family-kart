import {
  applyBoost,
  BOOST_STUNT,
  DT,
  HZ,
  popBubble,
  pushEvent,
  startRescue,
  wrapPi,
} from '../physics'
import type { Input } from '../../contracts'
import { gpSample, GpChannel } from '../hash'
import type { Race } from '../../sim'
import { at, hitAt, onLap, type GpAtPose } from '../track'
import type { GpKart, GpState, GpTrack } from '../types'
import type { RideCtx, RideRule } from './index'
import type { GpDebris, RideOf } from './types'

type Cannon = RideOf<'cannon'>
type Ctx = RideCtx<'cannon'>

const spot: GpAtPose = {
  x: 0,
  y: 0,
  z: 0,
  tx: 0,
  ty: 0,
  tz: -1,
  yaw: 0,
  pitch: 0,
  bank: 0,
  leftW: 8,
  rightW: 8,
  i: 0,
  level: 0,
}

/** Metres per second sideways at full stick. */
const AIM = 15
const RING = 3.4
/** Ticks that a ring wins, and that a knock costs. */
const SURGE = 7
const KNOCK = 18
/** Half the width of a kart, and how near a miss has to be to count. */
const HALF = 1
const NEAR = 0.8

/** How far along the flight a kart is after a share of its time. */
export function flightAt(c: Pick<Cannon, 'pace'>, t: number) {
  if (c.pace === 'rocket') {
    const u = t * t * (3 - 2 * t)
    return u * 0.7 + t * 0.3
  }
  if (c.pace === 'fall') {
    // Speed grows for three quarters of the time, then a parachute opens.
    const quick = Math.min(t, 0.75)
    const slow = Math.max(0, t - 0.75)
    const far =
      0.55 * quick + 0.65 * quick * quick + 1.525 * slow - 2.05 * slow * slow
    return far / 1.03125
  }
  // Hit hard, then slower against the air.
  return t * (1.34 - 0.34 * t)
}

/** Station and height of the flight at a share of its way. */
export function flightStation(c: Cannon, u: number) {
  return c.s0 + (c.s1 - c.s0) * u
}

export function flightHeight(track: GpTrack, c: Cannon, u: number, lat = 0) {
  const arc = 4 * (c.up ?? 20) * u * (1 - u)
  if (c.climb === 'road')
    return at(track, flightStation(c, u), lat, spot).y + arc
  const y0 = at(track, c.s0, lat, spot).y
  const y1 = at(track, c.s1, lat, spot).y
  return y0 + (y1 - y0) * climbAt(c.climb, u) + arc
}

/** Share of the height at a share of the way. */
function climbAt(climb: Cannon['climb'], u: number) {
  if (!climb || climb === 'line' || climb === 'road') return u
  if (climb === 'ease') return u * u * (3 - 2 * u)
  // A smooth curve through the points, level at both ends.
  const p = [[0, 0], ...climb.filter((q) => q[0] > 0 && q[0] < 1), [1, 1]]
  let i = 0
  while (i < p.length - 2 && u > p[i + 1][0]) i++
  const [a, b] = [p[i], p[i + 1]]
  const lean = (k: number) =>
    k <= 0 || k >= p.length - 1
      ? 0
      : (p[k + 1][1] - p[k - 1][1]) / (p[k + 1][0] - p[k - 1][0])
  const w = b[0] - a[0]
  const t = (u - a[0]) / w
  const t2 = t * t
  const t3 = t2 * t
  return (
    a[1] * (2 * t3 - 3 * t2 + 1) +
    lean(i) * w * (t3 - 2 * t2 + t) +
    b[1] * (3 * t2 - 2 * t3) +
    lean(i + 1) * w * (t3 - t2)
  )
}

/** World place on a flight, for scenery, rings and cameras. */
export function flightPlace(
  track: GpTrack,
  c: Cannon,
  u: number,
  lat: number,
  out: GpAtPose,
) {
  const y = flightHeight(track, c, u, lat)
  at(track, flightStation(c, u), lat, out)
  out.y = y
  return out
}

/** Metres either side of the middle that a flyer may choose. */
function room(track: GpTrack, c: Cannon, u: number) {
  if (c.spread !== undefined) return c.spread
  at(track, flightStation(c, u), 0, spot)
  return Math.max(1, Math.min(spot.leftW, spot.rightW) - 1.6)
}

/**
 * Whoever backs up over the end of a flight stays on the road at its top. To
 * get on there would take them all the way back to its start.
 */
function board({ track, k, ride: c, hit }: Ctx) {
  if (k.mode === 'rescue') return false
  if (hit.s < (c.s0 + c.s1) / 2) return true
  at(track, c.s1 + 0.05, hit.lateral, spot)
  k.x = spot.x
  k.y = Math.max(k.y, spot.y)
  k.z = spot.z
  const f = Math.hypot(spot.tx, spot.tz) || 1
  const tx = spot.tx / f
  const tz = spot.tz / f
  const back = Math.min(0, k.vx * tx + k.vz * tz)
  k.vx -= tx * back
  k.vz -= tz * back
  // Turned right round, it comes about again.
  const off = wrapPi(spot.yaw - k.yaw)
  if (Math.abs(off) > Math.PI / 2) k.yaw = wrapPi(k.yaw + off * 0.12)
  hitAt(track, c.s1 + 0.05, hit.lateral, hit)
  k.wrapS = hit.s
  k.projI = hit.i
  k.hitLevel = hit.level
  return false
}

function enter({ k, hit }: Ctx) {
  k.rideU = 0
  k.rideLat = hit.lateral
  k.rideV = 0
  k.rideN = 0
  k.trickPending = false
  k.pitchSmooth = 0
}

function fire(gp: GpState, k: GpKart, c: Cannon, i: number, tick: number) {
  pushEvent(gp, tick, 'launch', k.seat, (c.s1 - c.s0) / c.seconds, i)
}

function step(ctx: Ctx): boolean {
  const { track, gp, k, hit, tick, ride: c } = ctx
  const hold = Math.round((c.hold ?? 0) * HZ)
  const flown = (k.rideTicks ?? 1) - 1 - hold
  const all = ticksOf(c)
  if (flown === 0) fire(gp, k, c, ctx.i, tick)
  const before = k.rideT ?? 0
  if (flown >= 0) k.rideT = Math.min(all, before + 1 + surge(gp, k))
  const t = (k.rideT ?? 0) / all
  const u = flightAt(c, t)
  const was = flightAt(c, before / all)
  k.rideU = u

  let steer = ctx.steer
  if (ctx.help) {
    const lane = laneFor(track, gp, k, c, tick, 0)
    if (lane !== null) steer += toLane(k, lane) * (1 - Math.abs(steer)) * 0.6
  }
  k.rideV = (k.rideV ?? 0) + (steer * AIM - (k.rideV ?? 0)) * 0.11
  if (flown < 0) k.rideV = 0
  // Up to the lane that it left from at first, then wherever there is road.
  const wide = room(track, c, u)
  let lat = (k.rideLat ?? 0) + k.rideV * DT
  if (Math.abs(lat) > wide) {
    lat += (Math.sign(lat) * wide - lat) * 0.2
    k.rideV *= 0.8
  }
  k.rideLat = lat

  // The last step lands it just beyond the end.
  const s = flightStation(c, u) + (t >= 1 ? 0.5 : 0)
  const y = flightHeight(track, c, u, lat)
  at(track, s, lat, spot)
  const ox = k.x
  const oy = k.y
  const oz = k.z
  // The first ticks bring a kart from where it was onto its curve.
  const ease = flown < 0 ? 0.25 : Math.min(1, 0.3 + flown / 12)
  k.x += (spot.x - k.x) * ease
  k.y += (y - k.y) * ease
  k.z += (spot.z - k.z) * ease
  k.vx = (k.x - ox) / DT
  k.vy = (k.y - oy) / DT
  k.vz = (k.z - oz) / DT
  const flat = Math.hypot(k.vx, k.vz)
  const yaw = spot.yaw + Math.atan2(k.rideV, Math.max(20, flat)) * 0.8
  const spins = k.mode === 'spin'
  const turn = spins ? 0 : wrapPi(yaw - k.yaw) * 0.2
  k.yaw = wrapPi(k.yaw + turn)
  k.yawRate += (turn / DT - k.yawRate) * 0.3
  k.pitch += (Math.atan2(k.vy, Math.max(4, flat)) - k.pitch) * 0.16
  k.roll += (-k.rideV * 0.035 - k.roll) * 0.14
  if (!spins) k.mode = 'air'
  k.airTicks++
  k.groundedTicks = 0
  // Nothing can hit it up there.
  k.invulnTicks = Math.max(k.invulnTicks, 2)
  k.skid = false
  hitAt(track, s, lat, hit)
  k.wrapS = hit.s
  k.projI = hit.i
  k.hitLevel = hit.level
  if (flown >= 0) {
    rings(gp, k, c, was, u, tick)
    if (c.debris && gp.hazards !== false) meets(ctx, was, u)
  }
  if (!Number.isFinite(k.x + k.y + k.z)) startRescue(gp, k, tick)
  return true
}

/** Where to hold the stick for a lane of the flight. */
function toLane(k: GpKart, lat: number) {
  const pull = (lat - (k.rideLat ?? 0)) * 0.5 - (k.rideV ?? 0) * 0.12
  return Math.max(-1, Math.min(1, pull))
}

const ticksOf = (c: Cannon) => Math.max(20, Math.round(c.seconds * HZ))

/** What a kart wins or loses in this tick, a little at a time. */
function surge(gp: GpState, k: GpKart) {
  const owe = k.rideOwe ?? 0
  const some =
    Math.abs(owe) < 0.05 ? owe : Math.max(-0.7, Math.min(1.1, owe * 0.12))
  k.rideOwe = owe - some
  // Close behind another it is sucked along.
  for (const o of gp.karts) {
    if (o === k || o.ride !== k.ride) continue
    const gap = o.wrapS - k.wrapS
    if (gap > 1 && gap < 14 && Math.abs(o.rideLat! - k.rideLat!) < 1.6)
      return some + 0.12
  }
  return some
}

/** Each ring wins time, and makes the boost after the landing longer. */
function rings(
  gp: GpState,
  k: GpKart,
  c: Cannon,
  was: number,
  now: number,
  tick: number,
) {
  const list = c.rings
  if (!list) return
  let best = -1
  let most = 0
  for (let i = 0; i < list.length; i++) {
    const [u, lat, r = RING, worth = 1] = list[i]
    if (u <= was || u > now || worth <= most) continue
    if (Math.abs((k.rideLat ?? 0) - lat) > r) continue
    best = i
    most = worth
  }
  if (best < 0) return
  k.rideN = (k.rideN ?? 0) + most
  k.rollTicks = 34
  k.rollDir = k.rideLat! > list[best][1] ? -1 : 1
  k.coins = Math.min(10, k.coins + most)
  win(k, most)
  pushEvent(gp, tick, 'ring', k.seat, k.rideN, best)
}

function win(k: GpKart, worth: number) {
  k.rideOwe = (k.rideOwe ?? 0) + SURGE * worth
  applyBoost(k, 14 + worth * 6, 1.2, BOOST_STUNT)
}

const lateralOf = (d: GpDebris, tick: number) =>
  d.lat +
  (d.sway ?? 0) *
    Math.sin((2 * Math.PI * (tick / HZ - (d.delay ?? 0))) / (d.every ?? 3))

export type DebrisPose = GpAtPose & { lat: number; on: boolean }

/**
 * Where a thing in the way of a flight is, and whether it is there on this lap
 * (that of the leader). The same on every screen.
 */
export function debrisAt(
  track: GpTrack,
  ride: Cannon,
  i: number,
  tick: number,
  lap: number,
  out: DebrisPose,
) {
  const d = ride.debris![i]
  out.on = onLap(d, lap)
  out.lat = lateralOf(d, tick)
  flightPlace(track, ride, d.u, out.lat, out)
  out.y += 0.8
  return out
}

/** Flies into debris, or past it by a hair. */
function meets({ gp, k, ride: c, i, tick }: Ctx, was: number, now: number) {
  const list = c.debris!
  for (let n = 0; n < list.length; n++) {
    const d = list[n]
    if (d.u <= was || d.u > now || !onLap(d, gp.leaderLap || 1)) continue
    if (k.mode === 'spin') continue
    const off = (k.rideLat ?? 0) - lateralOf(d, tick)
    const free = Math.abs(off) - d.r - HALF
    if (free > NEAR) continue
    if (free > 0 || k.starTicks > 0) {
      k.rideN = (k.rideN ?? 0) + 1
      win(k, 1)
      pushEvent(gp, tick, 'debris', k.seat, i, -1 - n)
      continue
    }
    k.rideV = (off < 0 ? -1 : 1) * 13
    pushEvent(gp, tick, 'debris', k.seat, i, n)
    if (popBubble(gp, k, tick)) continue
    k.rideOwe = (k.rideOwe ?? 0) - KNOCK * (gp.klass === 'picnic' ? 0.6 : 1)
    k.rideN = Math.max(0, (k.rideN ?? 0) - 1)
    k.mode = 'spin'
    k.spinLeft = SPIN
  }
}
/** Ticks of one whole turn at the rate that a spin has. */
const SPIN = 42

/**
 * The lane to steer for: a ring that can still be reached, and round whatever
 * hangs before it. `greed` from 0 to 1 is how much a driver wants the ring that
 * is worth most; at 0 it is the nearest. Null if there is nothing.
 */
function laneFor(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  c: Cannon,
  tick: number,
  greed: number,
  careful = true,
) {
  const u = k.rideU ?? 0
  const all = ticksOf(c)
  const t = (k.rideT ?? 0) / all
  const pace = Math.max(1e-5, flightAt(c, Math.min(1, t + 1 / all)) - u)
  const lat = k.rideLat ?? 0
  let want: number | null = null
  let first = Infinity
  for (const r of c.rings ?? []) if (r[0] > u) first = Math.min(first, r[0])
  let best = -Infinity
  for (const [at, to, r = RING, worth = 1] of c.rings ?? []) {
    if (at < first || at > first + 0.012) continue
    const reach = (((at - u) / pace) * AIM * 0.75) / HZ + r * 0.8
    const far = Math.abs(to - lat)
    if (far > reach) continue
    const score = worth * greed * 10 - far * (1 - greed * 0.8)
    if (score <= best) continue
    best = score
    want = to
  }
  if (!careful || !c.debris || gp.hazards === false) return want
  const wide = room(track, c, u)
  for (const d of c.debris) {
    const ticks = (d.u - u) / pace
    if (ticks < 0 || ticks > 66 || !onLap(d, gp.leaderLap || 1)) continue
    const there = lateralOf(d, tick + ticks)
    const clear = d.r + HALF + NEAR + 0.5
    if (Math.abs((want ?? lat) - there) > clear) continue
    let side = lat < there ? -1 : 1
    if (Math.abs(there + side * clear) > wide) side = -side
    want = there + side * clear
  }
  return want
}

/** Down again: on the road, wheels first, and off with a boost. */
function exit({ track, gp, k, ride: c, hit, tick }: Ctx) {
  if (k.mode === 'rescue') return
  const lat = k.rideLat ?? 0
  const s = Math.max(c.s1, hit.s)
  at(track, s, lat, spot)
  hitAt(track, s, lat, hit)
  k.x = spot.x
  k.y = spot.y
  k.z = spot.z
  k.wrapS = hit.s
  k.projI = hit.i
  k.hitLevel = hit.level
  const go = k.stats.speed * 1.22
  const f = Math.hypot(spot.tx, spot.tz) || 1
  const side = (k.rideV ?? 0) * 0.3
  k.vx = (spot.tx / f) * go + Math.cos(spot.yaw) * side
  k.vz = (spot.tz / f) * go + Math.sin(spot.yaw) * side
  k.vy = spot.ty * go
  k.yaw = wrapPi(spot.yaw + Math.atan2(side, go))
  k.yawRate = 0
  k.mode = 'ground'
  k.groundedTicks = 1
  k.airTicks = 0
  k.launched = 0
  k.invulnTicks = Math.max(k.invulnTicks, 24)
  const more = Math.min(1.2, (k.rideN ?? 0) * 0.35)
  applyBoost(k, Math.round(((c.boost ?? 0.9) + more) * HZ), 1.26, BOOST_STUNT)
  pushEvent(gp, tick, 'land', k.seat, 2)
}

/** Two in the same flight shoulder each other aside, softly. */
function meet(
  _track: GpTrack,
  gp: GpState,
  a: GpKart,
  b: GpKart,
  tick: number,
) {
  const dl = (b.rideLat ?? 0) - (a.rideLat ?? 0)
  if (a.ride !== b.ride || Math.abs(dl) > 2.3) return true
  const way = dl < 0 || (dl === 0 && a.seat > b.seat) ? -1 : 1
  const closing = ((a.rideV ?? 0) - (b.rideV ?? 0)) * way
  if (closing > 1.5) pushEvent(gp, tick, 'bump', a.seat, b.seat)
  const push = 1.2 + Math.max(0, closing) * 0.8
  a.rideV = (a.rideV ?? 0) - way * push
  b.rideV = (b.rideV ?? 0) + way * push
  return true
}

const GREED: Record<string, number> = { easy: 0.3, normal: 0.6, hard: 0.85 }

/** Computer drivers fly for rings and round debris, some more surely. */
function bot(race: Race, ctx: Ctx, input: Input, skill: string) {
  const { track, gp, k, ride, tick } = ctx
  // Another mind on each lap and for each fifth of the flight.
  const part = Math.floor((k.rideU ?? 0) * 5)
  const luck = (n: number) =>
    gpSample(
      race.seed,
      k.seat,
      GpChannel.cpuRoute + 700 + part * 13 + n + Math.max(1, k.lap) * 977,
    )
  const greed = GREED[skill] ?? 0.6
  const careful = skill !== 'easy' || luck(1) < 0.55
  const lane = laneFor(
    track,
    gp,
    k,
    ride,
    tick,
    luck(0) < greed ? 1 : 0,
    careful,
  )
  const loose = skill === 'hard' ? 0.8 : skill === 'easy' ? 3.4 : 1.8
  input.steer = toLane(k, (lane ?? 0) + (luck(2) * 2 - 1) * loose)
  input.brake = false
}

export const CANNON: RideRule<'cannon'> = {
  board,
  enter,
  step,
  exit,
  bot,
  meet,
}
