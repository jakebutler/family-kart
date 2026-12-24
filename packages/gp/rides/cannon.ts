import {
  applyBoost,
  BOOST_STUNT,
  DT,
  HZ,
  pushEvent,
  startRescue,
  wrapPi,
} from '../physics'
import type { Input } from '../../contracts'
import type { Race } from '../../sim'
import { at, hitAt, type GpAtPose } from '../track'
import type { GpKart, GpState, GpTrack } from '../types'
import type { RideCtx, RideRule } from './index'
import type { RideOf } from './types'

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
  const all = Math.max(20, Math.round(c.seconds * HZ))
  if (flown === 0) fire(gp, k, c, ctx.i, tick)
  const t = Math.max(0, Math.min(1, (flown + 1) / all))
  const u = flightAt(c, t)
  const was = flightAt(c, Math.max(0, t - 1 / all))
  k.rideU = u

  let steer = ctx.steer
  if (ctx.help) {
    const next = c.rings?.find((r) => r[0] > u)
    if (next) steer += toLane(k, next[1]) * (1 - Math.abs(steer)) * 0.6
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
  const turn = wrapPi(yaw - k.yaw) * 0.2
  k.yaw = wrapPi(k.yaw + turn)
  k.yawRate += (turn / DT - k.yawRate) * 0.3
  k.pitch += (Math.atan2(k.vy, Math.max(4, flat)) - k.pitch) * 0.16
  k.roll += (-k.rideV * 0.035 - k.roll) * 0.14
  k.mode = 'air'
  k.airTicks++
  k.groundedTicks = 0
  // Nothing can hit it up there.
  k.invulnTicks = Math.max(k.invulnTicks, 2)
  k.skid = false
  hitAt(track, s, lat, hit)
  k.wrapS = hit.s
  k.projI = hit.i
  k.hitLevel = hit.level
  if (flown >= 0) rings(gp, k, c, was, u, tick)
  if (!Number.isFinite(k.x + k.y + k.z)) startRescue(gp, k, tick)
  return true
}

/** Where to hold the stick for a lane of the flight. */
function toLane(k: GpKart, lat: number) {
  const pull = (lat - (k.rideLat ?? 0)) * 0.5 - (k.rideV ?? 0) * 0.12
  return Math.max(-1, Math.min(1, pull))
}

/** Each ring on the way makes the boost after the landing longer. */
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
  for (let i = 0; i < list.length; i++) {
    const [u, lat, r = RING] = list[i]
    if (u <= was || u > now) continue
    if (Math.abs((k.rideLat ?? 0) - lat) > r) continue
    k.rideN = (k.rideN ?? 0) + 1
    k.rollTicks = 34
    k.rollDir = k.rideLat! > lat ? -1 : 1
    if (k.coins < 10) k.coins++
    pushEvent(gp, tick, 'ring', k.seat, k.rideN)
  }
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

/** Computer drivers fly through the rings, some of them more surely. */
function bot(_race: Race, { k, ride }: Ctx, input: Input, skill: string) {
  const u = k.rideU ?? 0
  const next = ride.rings?.find((r) => r[0] > u)
  const spread = skill === 'hard' ? 1 : skill === 'easy' ? 4 : 2.4
  const own = (((k.seat * 5 + k.lap * 3) % 7) / 3 - 1) * spread
  const want = (next ? next[1] : 0) + own
  input.steer = toLane(k, want)
  input.brake = false
}

export const CANNON: RideRule<'cannon'> = {
  board: ({ k }) => k.mode !== 'rescue',
  enter,
  step,
  exit,
  bot,
  meet,
}
