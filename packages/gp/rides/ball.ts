import {
  airGap,
  applyBoost,
  BOOST_STUNT,
  DT,
  HZ,
  kartRadius,
  projectKart,
  pushEvent,
  speedXZ,
  startRescue,
  startTrick,
  tailOf,
  tryLaunch,
  wallAt,
  wrapPi,
} from '../physics'
import { gpSample, GpChannel } from '../hash'
import { hazardPoseLap } from '../hazards'
import { groundHeight, segmentIndex } from '../track'
import type { Input } from '../../contracts'
import type { Race } from '../../sim'
import {
  GP_ZONE,
  type GpHit,
  type GpKart,
  type GpState,
  type GpTrack,
} from '../types'
import { gravityAt } from './gravity'
import type { RideCtx, RideRule } from './index'
import type { RideOf } from './types'
import { isTrough, slopeOf } from './trough'

/** Radius of the ball around a kart. */
export const BALL_R = 1.9
/** The kart hangs in its ball with its wheels this far above the ground. */
export const BALL_SEAT = 0.55
/** Ticks that a dent takes to spring back. */
export const DENT = 14

/** A ball rolls, so a part of the pull goes into turning it. */
const ROLL = 0.82
/** Metres per second squared at full stick, on the ground and in the air. */
const LEAN = 17
const LEAN_AIR = 9
/** It rolls by itself up to this share of the kart's speed on the road. */
const PACE = 0.96
const DRIVE = 9
const DRAG = 0.17
/** Share of its sideways speed that is lost in a second. Little: it swings. */
const SWING = 0.62
const WALL = 0.74
const HOP = 0.36
const LEAST = 7

type Ball = RideOf<'ball'>
type Ctx = RideCtx<'ball'>

/** Is this kart in a ball? */
export function inBall(track: GpTrack, k: GpKart) {
  return k.ride !== undefined && track.rides?.[k.ride]?.kind === 'ball'
}

/** What the ball does along the road and to its right. */
const v = { fx: 0, fz: -1, rx: 1, rz: 0, f: 0, r: 0, up: 0, across: 0 }

function read(k: GpKart, hit: GpHit) {
  const sm = hit.sample
  const f = Math.hypot(sm.tx, sm.tz) || 1
  const r = Math.hypot(sm.nx, sm.nz) || 1
  v.fx = sm.tx / f
  v.fz = sm.tz / f
  v.rx = -sm.nx / r
  v.rz = -sm.nz / r
  v.f = k.vx * v.fx + k.vz * v.fz
  v.r = k.vx * v.rx + k.vz * v.rz
  v.up = sm.ty / f
  v.across = (-sm.ny + slopeOf(sm, hit.lateral)) / r
}

function write(k: GpKart) {
  k.vx = v.fx * v.f + v.rx * v.r
  k.vz = v.fz * v.f + v.rz * v.r
}

const dent = (k: GpKart, hard: number) => {
  if (hard > 2.5) k.rideN = DENT
}

/** Metres per second that a ball rolls on the flat. */
export function ballPace(gp: GpState, k: GpKart, ride: Ball) {
  let pace = k.stats.speed * tailOf(k) * PACE * (ride.pace ?? 1)
  pace *= 1 + k.coins * gp.tune.coinVmaxEach
  if (k.starTicks > 0) pace *= gp.tune.starVmax
  else if (k.boostTicks > 0) pace *= k.boostMul
  return pace
}

/**
 * Rolling, not driving: the slope pulls, the stick leans, and what it has
 * sideways it keeps.
 */
function step(ctx: Ctx): boolean {
  const { track, gp, k, tick, ride, brake } = ctx
  let { hit } = ctx
  const tune = gp.tune
  const air = k.mode !== 'ground'
  // Whatever would spin a kart only shakes a ball.
  if (k.mode === 'spin' || k.mode === 'squash') k.mode = 'air'
  k.skid = false
  if (k.rideN) k.rideN--
  read(k, hit)
  const g = tune.gravity * gravityAt(track, hit.s, tick, gp.leaderLap)
  let steer = ctx.steer
  if (ctx.help) {
    // A hand on the ball for small children: whoever steers has the say.
    const lane = laneFor(track, gp, k, hit, tick)
    steer += ballSteer(track, k, hit, lane, 0.6) * (1 - Math.abs(steer) * 0.8)
    steer = Math.max(-1, Math.min(1, steer))
    read(k, hit)
  }
  const smooth = (k.steerSmooth =
    (k.steerSmooth ?? 0) + (steer - (k.steerSmooth ?? 0)) * 0.24)
  const pace = ballPace(gp, k, ride) * (brake ? 0.5 : 1)
  // The stick leans across the way that the driver looks.
  const turned = wrapPi(k.yaw - hit.sample.yaw)
  const lean = smooth * (air ? LEAN_AIR : LEAN) * Math.cos(turned)
  v.r += lean * DT
  if (!air) {
    const pull = (g * ROLL) / (1 + v.up * v.up + v.across * v.across)
    v.f -= pull * v.up * DT
    v.r -= pull * v.across * DT
    const sway = brake ? SWING * 2.5 : SWING
    v.r *= 1 - sway * DT
    const eager = k.boostTicks > 0 ? 2.4 : 1
    if (v.f < pace) v.f += DRIVE * eager * (1 - v.f / pace) * DT
    else v.f -= DRAG * (brake ? 4 : 1) * (v.f - pace) * DT
  }
  // Nobody stands still, and nobody rolls back up the hill.
  if (v.f < LEAST) v.f = Math.min(LEAST, v.f + 26 * DT)
  write(k)

  k.x += k.vx * DT
  k.z += k.vz * DT
  hit = projectKart(track, k)
  read(k, hit)
  /** Metres that the ground rises in a second under this ball. */
  const climb = v.up * v.f + v.across * v.r
  const ground = groundHeight(track, hit, k.y)
  if (air) {
    k.vy -= g * DT
    k.y += k.vy * DT
    k.airTicks++
    tryLaunch(track, gp, k, hit, tick)
    if (k.y <= ground + 0.04) {
      const fell = climb - k.vy
      if (k.y < ground - tune.fallDrop) startRescue(gp, k, tick)
      else if (!airGap(hit)) {
        k.y = ground
        dent(k, fell)
        if (fell > 6.5) {
          k.vy = climb + fell * HOP
          k.y += k.vy * DT
          pushEvent(gp, tick, 'bounce', k.seat, fell, 3)
        } else {
          k.vy = climb
          k.mode = 'ground'
          k.airTicks = k.launched = k.rollTicks = 0
          k.groundedTicks = 1
          if (fell > 3) pushEvent(gp, tick, 'bounce', k.seat, fell, 3)
        }
      }
    }
  } else {
    const arc = k.y + k.vy * DT - g * DT * DT
    k.groundedTicks++
    k.airTicks = 0
    if (arc > ground + 0.03) {
      k.mode = 'air'
      k.y = Math.max(ground, k.y + k.vy * DT)
      k.groundedTicks = 0
    } else {
      k.y = ground
      k.vy = climb
      tryLaunch(track, gp, k, hit, tick)
    }
  }
  if ((k.mode as string) !== 'rescue') ballWalls(track, gp, k, hit, tick)

  // It looks where it goes, but never quite sideways.
  const go = Math.atan2(k.vx, -k.vz)
  const off = wrapPi(go - hit.sample.yaw)
  const want = hit.sample.yaw + Math.max(-0.9, Math.min(0.9, off)) * 0.62
  const turn = wrapPi(want - k.yaw) * 0.11
  k.yaw = wrapPi(k.yaw + turn)
  k.yawRate += (turn / DT - k.yawRate) * 0.3
  k.pitch += (Math.atan(v.up) * 0.7 - k.pitch) * 0.12
  // The kart leans with the driver and swings out a little in bends.
  const tilt = Math.max(-0.42, Math.min(0.42, v.across * 0.3 - smooth * 0.16))
  k.roll += (tilt - k.roll) * 0.1
  k.surface = 'road'
  k.wallPin = 0
  if (k.mode === 'ground' && !(hit.sample.zones & GP_ZONE.fall)) {
    k.lastSafeS = hit.s
    k.lastSafeX = hit.lateral
    k.lastSafeYaw = hit.sample.yaw
    k.lastSafeI = hit.i
  }
  return true
}

/** Sides, splitters and posts all throw a ball back with a good part of it. */
export function ballWalls(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
) {
  read(k, hit)
  solids(track, gp, k, hit, tick)
  const sm = hit.sample
  const cut = isTrough(sm)
  let lo = -(sm.leftW + sm.leftShoulder)
  let hi = sm.rightW + sm.rightShoulder
  const n = track.samples.length
  for (let end = 0; end <= 1; end++) {
    const near = track.samples[(hit.i + end) % n]
    lo = Math.max(lo, -(near.leftW + near.leftShoulder))
    hi = Math.min(hi, near.rightW + near.rightShoulder)
  }
  // On a wall that leans in, the ball touches with its foot, not its side.
  const steep = Math.abs(v.across)
  const r = cut ? BALL_R / (1 + steep * 1.6) : BALL_R
  const side = hit.lateral - r < lo ? -1 : hit.lateral + r > hi ? 1 : 0
  if (!side) return
  if (!wallAt(hit, side)) return
  const push = (side < 0 ? lo + r : hi - r) - hit.lateral
  k.x -= sm.nx * push
  k.z -= sm.nz * push
  hit.lateral += push
  const out = v.r * side
  if (out <= 0) {
    if (k.mode === 'ground') k.y = groundHeight(track, hit, k.y)
    return
  }
  if (cut && steep > 0.7 && k.mode === 'ground' && out > 4.6) {
    // Over the lip of the half-pipe: up, turn round, and back down the wall.
    k.vy = Math.min(12.5, out * steep * 0.86 + 1.5)
    k.y += k.vy * DT
    k.mode = 'air'
    k.airTicks = 0
    k.groundedTicks = 0
    k.launched = 1
    v.r = -side * Math.min(3.4, 1.4 + out * 0.14)
    write(k)
    pushEvent(gp, tick, 'hop', k.seat, k.vy)
    startTrick(gp, k, tick)
    return
  }
  v.r = -side * Math.max(out > 1.5 ? 3 : 0, out * WALL)
  v.f *= 1 - Math.min(0.05, out * 0.004)
  write(k)
  if (k.mode === 'ground') k.y = groundHeight(track, hit, k.y)
  if (out > 2) {
    dent(k, out)
    pushEvent(gp, tick, 'bounce', k.seat, out, 0)
  }
}

const NOSE = 5
/** Ends that a road splitter turns to a ball are wedges: they never stop it. */
function solids(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
) {
  const s = hit.s
  for (let i = 0; i < track.blocks.length; i++) {
    const b = track.blocks[i]
    if (s < b.s0 - 1 || s > b.s1) continue
    if (b.top !== undefined && k.y > b.top) continue
    const taper = Math.max(0, Math.min(1, (s - b.s0 + 1) / NOSE))
    const mid = (b.lat0 + b.lat1) / 2
    const half =
      ((b.lat1 - b.lat0) / 2) * taper + BALL_R * Math.min(1, taper * 1.6)
    const off = hit.lateral - mid
    if (Math.abs(off) >= half) continue
    const side = off < 0 ? -1 : 1
    const push = Math.min(0.5, half - Math.abs(off)) * side
    k.x -= hit.sample.nx * push
    k.z -= hit.sample.nz * push
    hit.lateral += push
    const into = -v.r * side
    if (into < 0) continue
    v.r = side * Math.max(3.5, into * WALL)
    write(k)
    dent(k, into)
    if (into > 1.5) pushEvent(gp, tick, 'bounce', k.seat, into, 2)
  }
}

/** Ball against ball, or against a kart: livelier than any real orange. */
function meet(
  _track: GpTrack,
  gp: GpState,
  a: GpKart,
  b: GpKart,
  tick: number,
) {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const dist = Math.hypot(dx, dz) || 1e-6
  const nx = dx / dist
  const nz = dz / dist
  const ma = a.stats.mass
  const mb = b.stats.mass
  const deep = kartRadius(a, gp.tune) + kartRadius(b, gp.tune) - dist
  // They part over a few ticks, so that nobody jumps to the side.
  const push = Math.min(0.5, deep) / (ma + mb)
  a.x -= nx * push * mb
  a.z -= nz * push * mb
  b.x += nx * push * ma
  b.z += nz * push * ma
  const closing = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz
  if (closing >= 0) return true
  const jolt = (-1.86 * closing + 2.6) / (1 / ma + 1 / mb)
  const pair = [a, b]
  const was = pair.map(speedXZ)
  a.vx -= (jolt / ma) * nx
  a.vz -= (jolt / ma) * nz
  b.vx += (jolt / mb) * nx
  b.vz += (jolt / mb) * nz
  pair.forEach((k, i) => {
    // Nobody is knocked out of the race by it: most of the pace stays.
    const now = speedXZ(k)
    const least = was[i] * 0.82
    if (now < least && now > 0.1) {
      k.vx *= least / now
      k.vz *= least / now
    }
    if (k.ride !== undefined) dent(k, -closing)
    if (closing < -1.2) pushEvent(gp, tick, 'bounce', k.seat, -closing, 1)
  })
  return true
}

function exit({ gp, k, tick, ride, hit }: Ctx) {
  if (k.mode === 'rescue') return
  read(k, hit)
  v.f = Math.max(v.f, k.stats.speed * 1.12)
  v.r *= 0.3
  write(k)
  k.rideN = 0
  k.yaw = wrapPi(k.yaw + wrapPi(hit.sample.yaw - k.yaw) * 0.6)
  applyBoost(k, Math.round((ride.boost ?? 1.3) * HZ), 1.3, BOOST_STUNT)
  pushEvent(gp, tick, 'squeeze', k.seat, speedXZ(k))
}

function enter({ k }: Ctx) {
  k.rideN = DENT
  k.girth = BALL_R
  k.wideTicks = 0
}

/** Where to hold the stick for a lane: a ball needs a hand against its swing. */
export function ballSteer(
  track: GpTrack,
  k: GpKart,
  hit: GpHit,
  lane: number,
  keen = 1,
  /** Metres until it must be there. */
  within = Infinity,
) {
  read(k, hit)
  const n = track.samples.length
  const far = track.samples[(hit.i + 6) % n]
  const bend = wrapPi(far.yaw - hit.sample.yaw) / 12
  // What the bend throws outward, less what the bank gives back.
  const need = v.f * v.f * bend + 26 * ROLL * v.across * 0.8
  const hurry = Math.max(0.83, (1.4 * v.f) / Math.max(5, within))
  const pull = ((lane - hit.lateral) * hurry - v.r) * 2.3 * keen
  const hold = hurry > 0.83 ? 1 : 0.75
  return Math.max(-1, Math.min(1, (need * hold + pull) / LEAN))
}

/** A computer driver holds its lane, and later or less firmly if it is easy. */
function bot(race: Race, ctx: Ctx, input: Input, skill: string) {
  const { track, gp, k, hit, tick } = ctx
  const lane = laneFor(track, gp, k, hit, tick, skill, race.seed)
  const far = chutes.n > 1 && chutes.s0 > hit.s ? chutes.s0 - hit.s : Infinity
  input.steer = ballSteer(track, k, hit, lane, KEEN[skill] ?? 1, far)
  input.brake = false
  input.gas = true
}
const KEEN: Record<string, number> = { easy: 0.55, normal: 0.85, hard: 1.05 }

/** Blocks this long split the road into chutes. */
const LONG = 16
/** Metres before a split at which a computer driver has made up its mind. */
const EARLY = 60

/** The free ways between long blocks, from left to right, and where they are. */
const chutes = { s0: 0, n: 0, lo: [0], hi: [0] }

/** Finds the split that a ball is in or comes to. */
function findChutes(track: GpTrack, s: number) {
  chutes.n = 0
  let first = Infinity
  for (const b of track.blocks)
    if (b.s1 - b.s0 >= LONG && b.s1 > s && b.s0 < s + EARLY)
      first = Math.min(first, b.s0)
  if (first === Infinity) return false
  chutes.s0 = first
  const walls = track.blocks
    .filter((b) => b.s1 - b.s0 >= LONG && b.s1 > s && b.s0 < first + LONG)
    .sort((a, b) => a.lat0 - b.lat0)
  const sm = track.samples[segmentIndex(track, Math.max(s, first))]
  let from = -sm.leftW
  for (let i = 0; i <= walls.length; i++) {
    const to = i < walls.length ? walls[i].lat0 : sm.rightW
    if (to - from > BALL_R * 2.2) {
      chutes.lo[chutes.n] = from
      chutes.hi[chutes.n++] = to
    }
    if (i < walls.length) from = Math.max(from, walls[i].lat1)
  }
  return chutes.n > 1
}

/**
 * Where a ball had better roll: down a chute, past posts, and to pads, crates
 * and coins. A computer driver has a seed and picks a chute by it, another one
 * on each lap. With steering help, it is the chute that the stick leads to.
 */
export function laneFor(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
  skill = 'normal',
  seed?: number,
) {
  const sm = hit.sample
  const lap = Math.max(1, k.lap) * 977
  const luck = (n: number) =>
    gpSample(seed ?? 0, k.seat, GpChannel.cpuRoute + n * 31 + lap)
  const own = luck(500 + Math.floor(hit.s / 45)) * 2 - 1
  let lo = -sm.leftW
  let hi = sm.rightW
  const side = hit.lateral + v.r * 0.4
  if (findChutes(track, hit.s)) {
    const { lo: from, hi: to, n, s0 } = chutes
    let pick = 0
    if (seed !== undefined && s0 - hit.s > 5)
      pick = Math.floor(luck(Math.round(s0)) * n)
    else
      for (let i = 1, best = Infinity; i <= n; i++) {
        const off = Math.abs((from[i - 1] + to[i - 1]) / 2 - side)
        if (off < best) {
          best = off
          pick = i - 1
        }
      }
    lo = from[pick]
    hi = to[pick]
  }
  const mid = Math.max(lo, Math.min(hi, sm.line))
  const free = Math.max(0, (hi - lo) / 2 - BALL_R - 0.4)
  const inside = (lat: number) =>
    Math.max((lo + hi) / 2 - free, Math.min((lo + hi) / 2 + free, lat))
  let lane = inside(mid + own * free * (skill === 'hard' ? 0.35 : 0.6))
  /** Goes round something, on the side that it is on if that is open. */
  const pass = (lat0: number, lat1: number) => {
    const left = lat0 - BALL_R - 0.5
    const right = lat1 + BALL_R + 0.5
    const go = side < (lat0 + lat1) / 2 ? left : right
    if (inside(go) !== go) return go === left ? right : left
    return go
  }
  let near = 34
  for (const b of track.blocks) {
    const ds = b.s0 - hit.s
    if (b.s1 - b.s0 >= LONG || ds < b.s0 - b.s1 || ds > near) continue
    if (b.lat1 < lo || b.lat0 > hi) continue
    lane = pass(b.lat0, b.lat1)
    near = Math.max(ds, 0)
  }
  if (gp.hazards !== false) {
    const lapNow = gp.leaderLap || 1
    const poses = hazardPoseLap(track, tick, true, lapNow, gp.klass)
    for (const p of poses) {
      const ds = p.s - hit.s
      if (p.kind !== 'bumper' || !p.active || ds < 0) continue
      if (ds > Math.min(near, skill === 'easy' ? 14 : 25)) continue
      if (p.lateral < lo || p.lateral > hi) continue
      if (Math.abs(lane - p.lateral) < p.radius + BALL_R + 0.4)
        lane = pass(p.lateral - p.radius, p.lateral + p.radius)
      near = ds
    }
  }
  if (near < 34) return lane
  let best = 6
  const want = (s: number, lat: number, worth: number) => {
    const ds = s - hit.s
    if (ds < 6 || ds > 30 || lat < lo || lat > hi) return
    const cost = Math.abs(lat - hit.lateral) + ds * 0.08 - worth
    if (cost >= best) return
    best = cost
    lane = inside(lat)
  }
  for (const pad of track.pads) want(pad.s, pad.lateral, 2)
  for (let i = 0; i < track.coins.length; i++)
    if (gp.coins[i].cool <= 0) want(track.coins[i].s, track.coins[i].lateral, 0)
  return lane
}

export const BALL: RideRule<'ball'> = {
  board: ({ k }) => k.mode !== 'rescue' && k.mode !== 'bullet',
  enter,
  step,
  exit,
  bot,
  meet,
}
