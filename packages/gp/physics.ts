import type { Input } from '../contracts'
import type { Kart, Race } from '../sim'
import {
  hazardContact,
  hazardCueTicks,
  hazardHit,
  hazardPoseLap,
} from './hazards'
import { cornerGrip, mustBrake, nextCorner } from './corners'
import { isMob } from './mobs'
import { dropRide, rideMeet, stepRide } from './rides'
import { gravityAt } from './rides/gravity'
import {
  goRound,
  handBack,
  lend,
  magLid,
  magPull,
  roundOf,
  twice,
} from './rides/mag'
import { isTrough, slopeOf } from './rides/trough'
import { KART_SCALE } from './stats'
import { blow, flip, overZone, sameStretch, strike } from './strikes'
import {
  at,
  ceilingAt,
  clearLane,
  deckRise,
  groundHeight,
  onLap,
  otherFloor,
  project,
  type GpAtPose,
} from './track'
import type {
  GpEvent,
  GpEventKind,
  GpHazardPose,
  GpHit,
  GpKart,
  GpSample,
  GpState,
  GpTrack,
  GpTune,
  GpWall,
} from './types'
import { GP_ZONE } from './types'

export const HZ = 60
export const DT = 1 / 60
export const GRID_S = -4

export const BOOST_CORNER = 1
export const BOOST_TRICK = 2
export const BOOST_MUSHROOM = 3
export const BOOST_SLIP = 4
export const BOOST_ROCKET = 5
export const BOOST_PAD = 6
export const BOOST_STAR = 7
export const BOOST_BULLET = 8
export const BOOST_RING = 9
export const BOOST_CURRENT = 10
export const BOOST_STUNT = 11

const EVENT_POOL: GpEvent[] = []
const hits: GpHit[] = []
export const driveSteer = [0, 0, 0, 0]
export const driveBrake = [false, false, false, false]
export const driveGas = [false, false, false, false]
export const drivePitch = [0, 0, 0, 0]
export const driveUse = [false, false, false, false]
/** The driver, not steering help, is on the brake. */
export const ownBrake = [false, false, false, false]
/** A kart that waits for a train stands this far from the middle of it. */
const RAILS = 4
const driveHelp = [false, false, false, false]
const hazardSlow = [1, 1, 1, 1]
const hazardGrip = [1, 1, 1, 1]

function n0(v: number | undefined) {
  return v ?? 0
}

function blankSample(): GpSample {
  return {
    i: 0,
    s: 0,
    x: 0,
    y: 0,
    z: 0,
    tx: 0,
    ty: 0,
    tz: -1,
    nx: -1,
    ny: 0,
    nz: 0,
    yaw: 0,
    pitch: 0,
    bank: 0,
    leftW: 8,
    rightW: 8,
    leftShoulder: 1,
    rightShoulder: 1,
    surface: 'road',
    wallL: 'rail',
    wallR: 'rail',
    zones: 0,
    level: 0,
    line: 0,
  }
}

function blankHit(): GpHit {
  return {
    i: 0,
    s: 0,
    lateral: 0,
    y: 0,
    dist: 0,
    level: 0,
    sample: blankSample(),
  }
}

export function resetPhysicsScratch(n: number) {
  for (let i = 0; i < 4; i++) {
    driveSteer[i] = 0
    driveBrake[i] = false
    driveGas[i] = false
    ownBrake[i] = false
    drivePitch[i] = 0
    driveUse[i] = false
    driveHelp[i] = false
    hazardSlow[i] = hazardGrip[i] = 1
  }
  while (hits.length < n) {
    hits.push(blankHit())
  }
}

export function pushEvent(
  gp: GpState,
  tick: number,
  kind: GpEventKind,
  seat: number,
  a = 0,
  b = 0,
) {
  if (gp.events.length >= gp.eventCap) return
  const i = gp.events.length
  let e = EVENT_POOL[i]
  if (!e) {
    e = { tick: 0, kind: 'hop', seat: 0, a: 0, b: 0 }
    EVENT_POOL[i] = e
  }
  e.tick = tick
  e.kind = kind
  e.seat = seat
  e.a = a
  e.b = b
  gp.events.push(e)
  ;(gp.recent ??= []).push({ tick, kind, seat, a, b })
}

export function wrapPi(a: number) {
  let x = a
  while (x > Math.PI) x -= Math.PI * 2
  while (x < -Math.PI) x += Math.PI * 2
  return x
}

export function fwdX(yaw: number) {
  return Math.sin(yaw)
}
export function fwdZ(yaw: number) {
  return -Math.cos(yaw)
}
export function rightX(yaw: number) {
  return Math.cos(yaw)
}
export function rightZ(yaw: number) {
  return Math.sin(yaw)
}

export function speedXZ(k: GpKart) {
  return Math.hypot(k.vx, k.vz)
}

export function applyBoost(k: GpKart, ticks: number, mul: number, src: number) {
  if (ticks > k.boostTicks) k.boostTicks = ticks
  if (mul > k.boostMul) k.boostMul = mul
  k.boostSrc = src
}

export function cancelBoost(k: GpKart) {
  if (k.starTicks > 0 || k.mode === 'bullet') return
  k.boostTicks = 0
  k.boostMul = 1
  k.boostSrc = 0
}

export function kartRadius(k: GpKart, tune: GpTune) {
  return k.girth ?? tune.kartRadius
}

export function hintLevel(k: GpKart) {
  if (k.mode === 'glide') return 0
  if (k.inWater) return -1
  return k.hitLevel ?? 0
}

export function hitOf(seat: number) {
  return hits[seat] ?? (hits[seat] = blankHit())
}

export function projectKart(track: GpTrack, k: GpKart) {
  const hint = hintLevel(k)
  const hit = project(track, k.x, k.y, k.z, k.projI, hint, hitOf(k.seat))
  k.projI = hit.i
  k.wrapS = hit.s
  k.hitLevel = hit.level
  return hit
}

export function airGap(hit: GpHit) {
  const z = hit.sample.zones
  return (z & GP_ZONE.glide) !== 0 && (z & GP_ZONE.fall) !== 0
}

export function onRoadSurface(hit: GpHit) {
  const sm = hit.sample
  return hit.lateral >= -sm.leftW && hit.lateral <= sm.rightW
}

/** Does something solid stand at this edge? */
export function wallAt(hit: GpHit, side: -1 | 1) {
  const wall = wallOf(hit, side)
  if (wall === 'rail' || wall === 'cliff') return true
  const open = (hit.sample.zones & GP_ZONE.fall) !== 0 || airGap(hit)
  return wall !== 'fall' && !open
}

function wallOf(hit: GpHit, side: -1 | 1): GpWall {
  const w = side < 0 ? hit.sample.wallL : hit.sample.wallR
  if (w === 'none' && (hit.sample.zones & GP_ZONE.shortcut) === 0) return 'rail'
  return w
}

const safePose: GpAtPose = {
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

export function turnRateAt(k: GpKart, v: number, tune: GpTune) {
  const peak = k.stats.turnRate
  const floor = tune.turnRateFloor * (peak / tune.turnRatePeak)
  const vp = tune.turnRatePeakSpeed
  const vmax = Math.max(vp + 1, k.stats.speed)
  if (v <= vp) {
    const t = v / vp
    return peak * (0.7 + 0.3 * t)
  }
  const t = Math.min(1, (v - vp) / (vmax - vp))
  return peak + (floor - peak) * t
}

/** 1 for most, more for somebody far behind: see together.ts. */
export const tailOf = (k: GpKart) => 1 + (k.wind ?? 0)

export function vmaxOf(k: GpKart, gp: GpState, hit: GpHit) {
  const tune = gp.tune
  let vmax = k.stats.speed * tailOf(k) * (1 + k.coins * tune.coinVmaxEach)
  if (k.starTicks > 0) vmax *= tune.starVmax
  else if (k.mode === 'bullet') vmax *= tune.billMul
  else if (k.boostTicks > 0) vmax *= k.boostMul
  if (k.inWater) vmax *= tune.waterVmax
  const ignoreOff =
    k.starTicks > 0 || k.boostSrc === BOOST_MUSHROOM || k.boostSrc === BOOST_PAD
  if (!ignoreOff && !k.inWater) {
    const road = onRoadSurface(hit)
    const surf = road ? hit.sample.surface : 'grass'
    if (surf === 'grass' || (!road && surf !== 'water')) vmax *= k.stats.offroad
    else if (surf === 'dirt')
      vmax *=
        tune.offroadDirt * (k.stats.offroad / Math.max(0.2, tune.offroadGrass))
  }
  if (n0(k.wideTicks) > 0) vmax *= 0.42
  vmax *= hazardSlow[k.seat] ?? 1
  return vmax
}

function gripOf(k: GpKart, gp: GpState, hit: GpHit) {
  const tune = gp.tune
  let grip = k.stats.grip
  const road = onRoadSurface(hit)
  const surf = k.inWater ? 'water' : road ? hit.sample.surface : 'grass'
  if (surf === 'dirt') grip *= tune.gripDirt / tune.gripRoad
  else if (surf === 'grass') grip *= tune.gripGrass / tune.gripRoad
  else if (surf === 'ice') grip *= tune.gripIce / tune.gripRoad
  if (k.inWater) grip *= tune.waterGrip
  grip *= hazardGrip[k.seat] ?? 1
  return grip
}

export function spinTicksFor(gp: GpState) {
  if (gp.klass === 'picnic') return Math.round(gp.tune.spinPicnicSec * HZ)
  if (gp.klass === 'rally') return Math.round(gp.tune.spinRallySec * HZ)
  return Math.round(gp.tune.spinSec * HZ)
}

/** A bubble takes one hit. Returns true when it did. */
export function popBubble(gp: GpState, k: GpKart, tick: number) {
  if (n0(k.bubbleTicks) <= 0) return false
  k.bubbleTicks = 0
  k.invulnTicks = Math.max(k.invulnTicks, 50)
  pushEvent(gp, tick, 'pop', k.seat)
  return true
}

/**
 * How far a spinning kart turns in a tick. However long it takes, it is one
 * whole turn: everybody comes out of it facing the way that they went in.
 */
export const spinTurn = (k: GpKart) => (Math.PI * 2) / (k.spinOf || HZ)

export function startSpin(gp: GpState, k: GpKart, ticks: number, tick: number) {
  if (k.invulnTicks > 0 || k.starTicks > 0) return
  if (popBubble(gp, k, tick)) return
  k.mode = 'spin'
  k.spinLeft = k.spinOf = ticks
  k.trickPending = false
  const v = speedXZ(k)
  const fx = fwdX(k.yaw)
  const fz = fwdZ(k.yaw)
  k.vx = fx * v * 0.22
  k.vz = fz * v * 0.22
  k.invulnTicks = Math.round(1.4 * HZ)
  if (k.coins > 3) k.coins -= 3
  else k.coins = 0
  pushEvent(gp, tick, 'spin', k.seat, ticks)
}

/** Ticks in which nothing hits the same kart again. */
const SPARE = 150

/**
 * Is this the thing that hit a kart just now? Whoever is slow from one knock
 * must not be mown down again and again before they are out of its way.
 */
export function spared(k: GpKart, id: number) {
  return !!k.spareTicks && k.sparedBy === id
}

/**
 * Still held by the thing that hit it, two thirds of a second later: a kart
 * wedged between a trolley and the wall never gets out by itself. Let it pass.
 */
export function wedged(k: GpKart, id: number) {
  return spared(k, id) && k.spareTicks! < SPARE - 40 && speedXZ(k) < 8
}

export function spare(k: GpKart, id: number) {
  k.sparedBy = id
  k.spareTicks = SPARE
}

export function startShock(k: GpKart, tune: GpTune) {
  k.shockTicks = Math.round(0.4 * HZ)
  const v = speedXZ(k) * 0.85
  const fx = fwdX(k.yaw)
  const fz = fwdZ(k.yaw)
  k.vx = fx * v
  k.vz = fz * v
  void tune
}

export function startRescue(gp: GpState, k: GpKart, tick: number) {
  if (k.mode === 'rescue') return
  if (k.ride !== undefined) dropRide(k)
  k.mode = 'rescue'
  k.trickPending = false
  const fast = gp.rescueFast?.[k.seat] ? gp.tune.rescueFastMul : 1
  k.rescueTicks = Math.max(1, Math.round(gp.tune.rescueTicks * fast))
  k.rescueAge = 0
  k.rescueX = k.x
  k.rescueY = k.y
  k.rescueZ = k.z
  k.vx = k.vy = k.vz = 0
  pushEvent(gp, tick, 'fall', k.seat, k.wrapS)
  pushEvent(gp, tick, 'rescue', k.seat, k.lastSafeS)
}

export function tickRescue(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  raceKart: { resets: number },
) {
  void gp
  const age = n0(k.rescueAge)
  const u = age / Math.max(1, k.rescueTicks + age)
  const dest = at(track, k.lastSafeS, k.lastSafeX, safePose)
  // Lift clear, carry back to the road, then set down.
  const lift = Math.min(1, u / 0.28)
  const carry = Math.min(1, Math.max(0, (u - 0.22) / 0.55))
  const drop = Math.max(0, (u - 0.77) / 0.23)
  const ease = carry * carry * (3 - 2 * carry)
  const rx = n0(k.rescueX)
  const ry = n0(k.rescueY)
  const rz = n0(k.rescueZ)
  k.x = rx + (dest.x - rx) * ease
  k.z = rz + (dest.z - rz) * ease
  k.y = ry + (dest.y - ry) * ease + 6 * lift * (1 - drop)
  // The flat copy of a mag road points another way than the road itself.
  k.yaw = track.rides ? dest.yaw : k.lastSafeYaw
  k.vx = k.vy = k.vz = 0
  k.rescueAge = age + 1
  k.rescueTicks--
  if (k.rescueTicks > 0) return
  k.x = dest.x
  k.y = dest.y
  k.z = dest.z
  k.yawRate = 0
  k.pitchSmooth = 0
  k.projI = k.lastSafeI
  k.mode = 'ground'
  k.invulnTicks = 90
  k.groundedTicks = 1
  k.airTicks = 0
  k.rescueTicks = 0
  raceKart.resets++
  projectKart(track, k)
}

const helpPose: GpAtPose = { ...safePose }

/** Steering help by choice: hold the lane, but let a firm push win. */
function helpSteer(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  steer: number,
) {
  const v = speedXZ(k)
  const s = hit.s + 7 + v * 0.42
  const sm = hit.sample
  const reach = Math.max(1, Math.min(sm.leftW, sm.rightW) - 2.4)
  const lane = clearLane(
    track,
    s - 2,
    s + 14,
    Math.max(-reach, Math.min(reach, hit.lateral * 0.8)),
    hit.lateral,
    k.y,
    3,
  )
  at(track, s, lane, helpPose)
  const want = Math.atan2(helpPose.x - k.x, -(helpPose.z - k.z))
  const pull = Math.max(-1, Math.min(1, wrapPi(want - k.yaw) * 2.1))
  const free = 1 - 0.72 * Math.min(1, Math.abs(steer))
  return Math.max(-1, Math.min(1, steer + pull * free * gp.tune.helpSteer))
}

/**
 * Steering help on the Family level, where nobody asked for it: it keeps to the
 * way that the driver leans to, and pulls against a firm push only where that
 * would leave the road.
 */
function easeSteer(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  steer: number,
) {
  const v = speedXZ(k)
  const s = hit.s + 7 + v * 0.42
  const sm = hit.sample
  const left = Math.min(-1, 2.4 - sm.leftW)
  const right = Math.max(1, sm.rightW - 2.4)
  let lane = hit.lateral * 0.85 + steer * 4
  lane = Math.max(left, Math.min(right, lane))
  // Up on a raised lane, or on the way up, it stays there.
  for (let i = 0; i < track.decks.length; i++) {
    const d = track.decks[i]
    if (hit.s < d.s0 || s > d.s1) continue
    if (hit.lateral < d.lat0 || hit.lateral > d.lat1) continue
    const edge = Math.min(1.4, (d.lat1 - d.lat0) / 2)
    lane = Math.max(d.lat0 + edge, Math.min(d.lat1 - edge, lane))
  }
  const side = hit.lateral + steer * 3
  lane = clearLane(track, s - 2, s + 14, lane, side, k.y, 3)
  at(track, s, lane, helpPose)
  const want = Math.atan2(helpPose.x - k.x, -(helpPose.z - k.z))
  const pull = Math.max(-1, Math.min(1, wrapPi(want - k.yaw) * 2.1))
  const firm = Math.min(1, Math.abs(steer))
  let free = 1 - 0.72 * firm
  if (pull * steer < 0) {
    // A child holds the stick over until the kart faces the wall. Nobody who
    // only wants another lane turns that far away from the road.
    const off = wrapPi(k.yaw - sm.yaw) * Math.sign(steer)
    const lost = Math.max(0, Math.min(1, (off - 0.2) / 0.25))
    const drift = k.vx * rightX(sm.yaw) + k.vz * rightZ(sm.yaw)
    const soon = hit.lateral + drift * 0.6
    if (soon > left && soon < right)
      free *= Math.max(lost, Math.max(0, 1 - firm * 1.7))
  }
  return Math.max(-1, Math.min(1, steer + pull * free * gp.tune.helpSteer))
}

/**
 * How fast steering help lets a kart roll towards a level crossing, so that it
 * comes to rest in front of the rails and not on them. Whoever still gets over
 * before the train, or can no longer stop, just drives on.
 */
function forTrain(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  hazards: GpHazardPose[],
) {
  if (k.mode !== 'ground' || k.carry || k.starTicks > 60) return Infinity
  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i]
    if (h.kind !== 'train' || !(h.cue || h.active)) continue
    const gap = h.s! - hit.s
    if (gap <= 0 || gap >= 30 || k.y >= h.y + 2) continue
    const v = speedXZ(k)
    const room = gap - RAILS
    if (h.cue) {
      const def = track.hazards.find((d) => d.id === h.id)!
      const left = ((1 - h.warn) * hazardCueTicks(def, gp.klass)) / HZ
      if (left > (gap + RAILS) / Math.max(v, 12) + 0.6) continue
      if (v > 6 && room < (v * v) / 60) continue
    }
    return Math.sqrt(44 * Math.max(0, room))
  }
  return Infinity
}

export function fillDrive(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  input: Input | undefined,
  hit: GpHit,
  hazards: GpHazardPose[] | null,
) {
  const seat = k.seat
  const auto = !!gp.autoGas?.[seat]
  const help = !!gp.assists?.[seat]
  let steer = stickCurve(input?.steer ?? 0)
  let brake = !!input?.brake
  let gas = !!input?.gas
  if (auto) gas = !brake
  if (brake) gas = false
  ownBrake[seat] = brake
  let pitch = Math.max(-1, Math.min(1, input?.pitch ?? 0))
  const afloat = k.mode === 'glide' || k.mode === 'swim'
  if (afloat) {
    // Away from the ground the brake is the dive control.
    if (brake) pitch = Math.min(pitch, -1)
    gas = gas || auto || !!input?.gas || k.mode === 'glide'
    brake = false
  }
  if (help && k.ride === undefined) {
    const lend = gp.klass === 'picnic' ? easeSteer : helpSteer
    steer = lend(track, gp, k, hit, steer)
    const safe = hazards ? forTrain(track, gp, k, hit, hazards) : Infinity
    if (safe < Infinity) {
      const v = k.vx * fwdX(k.yaw) + k.vz * fwdZ(k.yaw)
      brake = v > safe && v > 0.6
      gas = gas && v < safe * 0.6
      if (safe < 1 && Math.abs(v) <= 0.6) k.vx = k.vz = 0
      // Nobody is lost who waits for a train.
      k.lostTicks = 0
    }
    // It also slows for bends that this level makes too tight to take flat.
    if (mustBrake(track, gp, k, 0.86)) {
      gas = false
      brake = true
    }
  }
  driveHelp[seat] = help
  driveSteer[seat] = steer
  driveBrake[seat] = brake
  driveGas[seat] = gas
  drivePitch[seat] = pitch
  driveUse[seat] = !!input?.use
}

/** How fast a kart that rolls backwards comes to rest by itself, in m/s². */
const ROLL_STOP = 9

function applyEngine(
  k: GpKart,
  gp: GpState,
  hit: GpHit,
  gas: boolean,
  brake: boolean,
  pull: number,
) {
  const tune = gp.tune
  const fx = fwdX(k.yaw)
  const fz = fwdZ(k.yaw)
  let vf = k.vx * fx + k.vz * fz
  const vmax = vmaxOf(k, gp, hit)
  const accelTime =
    k.stats.accel /
    (1 + k.coins * tune.coinAccelEach) /
    (k.inWater ? 1 / tune.waterAccel : 1)
  if (brake) {
    if (vf > 0.4) vf -= tune.brakeDecel * DT
    else vf -= tune.brakeDecel * 0.45 * DT
    if (vf < -tune.reverseMax) vf = -tune.reverseMax
  } else if (gas) {
    const remain = Math.max(0.04, 1 - Math.max(0, vf) / Math.max(1, vmax))
    const a0 = (vmax / Math.max(0.4, accelTime)) * 1.94
    let a = a0 * Math.pow(remain, tune.accelCurve)
    if (k.inWater) a *= tune.waterAccel
    if (vf < vmax) vf += a * DT
  }
  const grade = hit.sample.ty * (fx * hit.sample.tx + fz * hit.sample.tz)
  const was = vf
  vf += -0.35 * grade * tune.gravity * pull * DT
  if (!brake) {
    // A hill slows a kart down, but only the brake takes it backwards.
    if (was >= 0) vf = Math.max(0, vf)
    else if (!gas) vf = Math.min(0, Math.max(was, vf) + ROLL_STOP * DT)
  }
  if (!gas && !brake && vf > 0) vf *= 1 - tune.dragRoad
  else if (vf > 0) vf *= 1 - tune.dragRoad
  if (k.boostTicks <= 0 && vf > vmax)
    vf += (vmax - vf) * (n0(k.wideTicks) > 0 ? 2.6 : 0.9) * DT
  if (vf > vmax * 1.45) vf = vmax * 1.45
  const rx = rightX(k.yaw)
  const rz = rightZ(k.yaw)
  let vl = k.vx * rx + k.vz * rz
  k.vx = fx * vf + rx * vl
  k.vz = fz * vf + rz * vl
}

function shapeSteer(k: GpKart, raw: number, tune: GpTune) {
  const cur = k.steerSmooth ?? 0
  const releasing = raw === 0 || Math.abs(raw) + 0.02 < Math.abs(cur)
  const digital = Math.abs(raw) >= 0.97 || raw === 0
  let rate = releasing
    ? tune.steerRampOut
    : digital
      ? tune.steerRampIn
      : tune.steerRampAnalog
  // Catch a slide at once: opposite lock never waits for the ramp.
  if (raw * cur < 0) rate = Math.min(0.85, rate * tune.counterSteer)
  let next = cur + (raw - cur) * rate
  if (raw === 0 && Math.abs(next) < 0.012) next = 0
  k.steerSmooth = next
  const extra = Math.max(0, speedXZ(k) - tune.turnRatePeakSpeed)
  return next / (1 + tune.steerSpeedFalloff * extra * 0.07)
}

function applySteer(
  k: GpKart,
  gp: GpState,
  steer: number,
  grounded: boolean,
  hit: GpHit,
) {
  const tune = gp.tune
  const v = speedXZ(k)
  let rate = turnRateAt(k, v, tune)
  if (k.mode === 'glide')
    rate = 1.9 * tune.glideSteer * (0.7 + 0.3 * k.stats.glide)
  else if (k.mode === 'swim') rate = 1.75 * tune.swimTurn
  else if (!grounded) rate *= tune.airSteer
  if (grounded) {
    // Too fast into a tight bend, the front tires give up and it runs wide.
    rate = Math.min(rate, tightGrip(k, gp) / Math.max(6, v))
  }
  let target = steer * rate
  if (grounded && v > 6) {
    // A resting stick follows the road a little, so long bends need less work.
    const free = Math.max(0, 1 - Math.abs(steer) * 1.6)
    const face = wrapPi(hit.sample.yaw - k.yaw)
    if (free > 0 && Math.abs(face) < 0.7)
      target += (bendAt(hit) * v + face * 0.5) * free * tune.roadFollow
  }
  k.yawRate += (target - k.yawRate) * tune.yawEase
  k.yaw = wrapPi(k.yaw + k.yawRate * DT)
}

/** The limit on sideways grip here: only tight bends have one. */
function tightGrip(k: GpKart, gp: GpState) {
  const level = gp.cornering ?? 0
  if (!bendTrack || k.starTicks > 0) return Infinity
  const c = nextCorner(bendTrack, level, k.wrapS)
  return c && k.wrapS > c.s0 - 8 ? cornerGrip(level, gp.tune) : Infinity
}

/** Is the driver asking for more turn than the tires can give? */
function runsWide(k: GpKart, gp: GpState) {
  if (n0(k.wideTicks) > 0) return true
  const grip = tightGrip(k, gp)
  const v = speedXZ(k)
  const ask = Math.abs(k.steerSmooth ?? 0) * turnRateAt(k, v, gp.tune) * 0.7
  return ask * v > grip * 1.15
}

let bendTrack: GpTrack | null = null

/** Signed road curvature in radians per metre. */
function bendAt(hit: GpHit) {
  if (!bendTrack) return 0
  const n = bendTrack.samples.length
  const a = bendTrack.samples[hit.i]
  const b = bendTrack.samples[(hit.i + 2) % n]
  return wrapPi(b.yaw - a.yaw) / 4
}

function applyGrip(k: GpKart, gp: GpState, hit: GpHit) {
  const grip =
    k.mode === 'glide' ? 4.2 : k.mode === 'swim' ? 3.4 : gripOf(k, gp, hit)
  const fx = fwdX(k.yaw)
  const fz = fwdZ(k.yaw)
  const rx = rightX(k.yaw)
  const rz = rightZ(k.yaw)
  let vf = k.vx * fx + k.vz * fz
  let vl = k.vx * rx + k.vz * rz
  const decay = Math.max(0, 1 - grip * DT)
  vl *= decay
  k.vx = fx * vf + rx * vl
  k.vz = fz * vf + rz * vl
}

function moveAcross(k: GpKart, hit: GpHit, push: number) {
  const sm = hit.sample
  k.x -= sm.nx * push
  k.z -= sm.nz * push
  if (k.mode === 'ground') k.y -= sm.ny * push
  hit.lateral += push
}

/** Push a kart beside something solid and scrub the speed aimed into it. */
function slideOff(
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  to: number,
  tick: number,
) {
  const push = to - hit.lateral
  const sm = hit.sample
  moveAcross(k, hit, push)
  const side = Math.sign(push)
  const into = -(k.vx * -sm.nx + k.vz * -sm.nz) * side
  const keep = 1 - Math.min(0.05, Math.abs(push) * 0.09)
  k.vx *= keep
  k.vz *= keep
  if (into > 0) {
    k.vx += -sm.nx * side * into * 1.2
    k.vz += -sm.nz * side * into * 1.2
  }
  const err = wrapPi(sm.yaw - k.yaw)
  if (Math.abs(err) < 1.4) k.yaw = wrapPi(k.yaw + err * 0.12)
  if (into > 5) pushEvent(gp, tick, 'wall', k.seat, into)
  else if (into > 1.4) pushEvent(gp, tick, 'scrape', k.seat, into)
}

/** Share of the pull on a sloping side that the tires do not hold. */
const SLIP = 0.6

/** In a trough the sides pull a kart down and turn its nose downhill. */
function slideDown(k: GpKart, hit: GpHit, g: number) {
  const slope = slopeOf(hit.sample, hit.lateral)
  if (!slope) return
  const pull = (-g * SLIP * slope) / (1 + slope * slope)
  const rx = -hit.sample.nx
  const rz = -hit.sample.nz
  k.vx += rx * pull * DT
  k.vz += rz * pull * DT
  const face = Math.cos(k.yaw - hit.sample.yaw)
  k.yaw = wrapPi(k.yaw + ((pull * face) / Math.max(9, speedXZ(k))) * 0.55 * DT)
}

/** How far a kart leans because its road curves up beside it. */
function lie(k: GpKart, hit: GpHit) {
  const slope = slopeOf(hit.sample, hit.lateral)
  const turned = k.yaw - hit.sample.yaw
  k.pitch += Math.atan(slope * Math.sin(turned)) * 0.22
  return Math.atan(slope * Math.cos(turned))
}

/** Metres that the ground rises in a second below a kart. */
function climbOf(k: GpKart, hit: GpHit) {
  const sm = hit.sample
  const along = sm.ty * speedXZ(k)
  if (!isTrough(sm)) return along
  return along - slopeOf(sm, hit.lateral) * (k.vx * sm.nx + k.vz * sm.nz)
}

/**
 * Up over the lip of a half-pipe: a kart that comes at it fast takes off,
 * turns round in the air and comes back down the same wall.
 */
function leapLip(
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  side: -1 | 1,
  tick: number,
) {
  if (k.mode !== 'ground' || !isTrough(hit.sample)) return false
  const steep = Math.abs(slopeOf(hit.sample, hit.lateral))
  const sm = hit.sample
  const out = -(k.vx * sm.nx + k.vz * sm.nz) * side
  if (steep < 0.7 || out < 4) return false
  const along = k.vx * sm.tx + k.vz * sm.tz
  k.vy = Math.min(12, out * steep * 0.85 + 2)
  k.y += k.vy * DT
  k.mode = 'air'
  k.airTicks = 0
  k.groundedTicks = 0
  k.launched = LIP
  k.vx = sm.tx * along + sm.nx * side * 2.2
  k.vz = sm.tz * along + sm.nz * side * 2.2
  pushEvent(gp, tick, 'hop', k.seat, k.vy)
  startTrick(gp, k, tick)
  return true
}
/** Value of `launched` for a leap over the lip of a trough. */
const LIP = 4

const NOSE = 5

/** Road splitters, rock spires and the sides of raised lanes. */
function applySolids(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  r: number,
  tick: number,
) {
  const s = hit.s
  for (let i = 0; i < track.decks.length; i++) {
    const d = track.decks[i]
    if (s < d.s0 || s > d.s1) continue
    const lat = hit.lateral
    const right = d.lat0 + d.lat1 > 0
    const edge = right ? d.lat0 : d.lat1
    const over = right ? lat + r - edge : edge - (lat - r)
    if (over <= 0) continue
    const top =
      hit.sample.y -
      lat * hit.sample.ny +
      deckRise(track, s, (d.lat0 + d.lat1) / 2)
    if (k.y < top - 0.55)
      slideOff(gp, k, hit, right ? edge - r : edge + r, tick)
    else if (d.rail && lat > d.lat0 && lat < d.lat1) {
      const keep = Math.min(1, (d.lat1 - d.lat0) / 2)
      const lo = d.lat0 + keep
      const hi = d.lat1 - keep
      if (lat < lo) slideOff(gp, k, hit, lo, tick)
      else if (lat > hi) slideOff(gp, k, hit, hi, tick)
    }
  }
  for (let i = 0; i < track.blocks.length; i++) {
    const b = track.blocks[i]
    if (s < b.s0 || s > b.s1) continue
    if (b.top !== undefined && k.y > b.top) continue
    // Tapered ends steer a kart to one side instead of stopping it.
    const taper = Math.min(1, (s - b.s0) / NOSE, (b.s1 - s) / NOSE)
    const mid = (b.lat0 + b.lat1) / 2
    const half = ((b.lat1 - b.lat0) / 2) * taper + r * Math.min(1, taper * 2)
    const off = hit.lateral - mid
    if (Math.abs(off) >= half) continue
    slideOff(gp, k, hit, mid + (off < 0 ? -half : half), tick)
  }
}

/** With steering help, a wall costs only this part of the speed. */
const HELP_WALL = 0.35

export function applyWalls(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
  countPin = true,
) {
  const tune = gp.tune
  const sm = hit.sample
  let leftB = -(sm.leftW + sm.leftShoulder)
  let rightB = sm.rightW + sm.rightShoulder
  // Include the outside wheels when a kart yaws across the lane.
  // Test the narrower end of the current segment where the road tapers.
  const scale = KART_SCALE[k.build ?? k.seat] ?? 1
  const angle = k.yaw - sm.yaw
  const across = Math.abs(Math.sin(angle))
  const along = Math.abs(Math.cos(angle))
  const r = Math.max(
    kartRadius(k, tune),
    scale * (0.98 * along + 1.04 * across),
  )
  if (hit.lateral < leftB + 4 || hit.lateral > rightB - 4) {
    const n = track.samples.length
    for (let end = 0; end <= 1; end++) {
      const near = track.samples[(hit.i + end) % n]
      leftB = Math.max(leftB, -(near.leftW + near.leftShoulder))
      rightB = Math.min(rightB, near.rightW + near.rightShoulder)
    }
  }
  if (k.mode !== 'glide') applySolids(track, gp, k, hit, r, tick)
  // A closed pipe has no edges, only a far side.
  if (k.flat && goRound(track, k, hit)) {
    if (countPin) k.wallPin = 0
    return
  }
  let side: -1 | 0 | 1 = 0
  if (hit.lateral - r < leftB) side = -1
  else if (hit.lateral + r > rightB) side = 1
  if (!side) {
    if (countPin) k.wallPin = 0
    return
  }
  const wall = wallOf(hit, side)
  const fallZone =
    (sm.zones & GP_ZONE.fall) !== 0 || wall === 'fall' || airGap(hit)
  if (wall === 'fall' || (fallZone && wall !== 'rail' && wall !== 'cliff')) {
    return
  }
  const bound = side < 0 ? leftB + r : rightB - r
  const push = bound - hit.lateral
  moveAcross(k, hit, push)
  if (leapLip(gp, k, hit, side, tick)) return
  if (k.mode === 'ground' && isTrough(sm)) k.y = groundHeight(track, hit, k.y)
  const tx = sm.tx
  const tz = sm.tz
  const rx = -sm.nx
  const rz = -sm.nz
  let vAlong = k.vx * tx + k.vz * tz
  let vLat = k.vx * rx + k.vz * rz
  const closing = side < 0 ? -vLat : vLat
  const speed = speedXZ(k)
  // Along a wall a kart lines up with the way it is going. With steering help
  // that is always onward: lined up backwards, a child would never turn round.
  const helped = !!gp.assists?.[k.seat]
  if (closing > 0.2) {
    const impact = Math.min(1, closing / Math.max(6, speed))
    vLat =
      side < 0
        ? closing * tune.wallRestitution
        : -closing * tune.wallRestitution
    let loss = tune.wallSpeedLoss * impact
    if (closing < 4) loss *= 0.28
    loss *= 1 - 0.04 * (k.stats.mass - 1)
    if (gp.wallSoft?.[k.seat]) loss *= tune.wallSoftMul
    if (helped) loss *= HELP_WALL
    vAlong *= 1 - loss
    vAlong *= tune.wallSlideKeep + (1 - tune.wallSlideKeep) * (1 - impact)
    k.vx = tx * vAlong + rx * vLat
    k.vz = tz * vAlong + rz * vLat
    const want = helped || vAlong >= -0.4 ? sm.yaw : wrapPi(sm.yaw + Math.PI)
    k.yaw = wrapPi(
      k.yaw + wrapPi(want - k.yaw) * tune.wallAlign * (0.4 + 0.6 * impact),
    )
    if (closing > 6) {
      k.trickPending = false
    }
    if (closing > 4) pushEvent(gp, tick, 'wall', k.seat, closing)
    else if (closing > 1.15) pushEvent(gp, tick, 'scrape', k.seat, closing)
  } else if ((side < 0 && vLat < 0) || (side > 0 && vLat > 0)) {
    vLat = 0
    k.vx = tx * vAlong + rx * vLat
    k.vz = tz * vAlong + rz * vLat
  }
  if (speedXZ(k) < 2.4 && driveGas[k.seat] && k.mode !== 'spin') {
    const dir = helped || vAlong >= -0.2 ? 1 : -1
    const slide = Math.max(Math.abs(vAlong), 5.8)
    k.vx = tx * dir * slide
    k.vz = tz * dir * slide
    const want = dir > 0 ? sm.yaw : wrapPi(sm.yaw + Math.PI)
    k.yaw = wrapPi(k.yaw + wrapPi(want - k.yaw) * 0.35)
  }
  if (!countPin) return
  if (speedXZ(k) < 1) k.wallPin = n0(k.wallPin) + 1
  else k.wallPin = 0
}

/** Metres of a floating kart that sit below the surface. */
const DRAFT = 0.5

/** Water surface above this station, or -Infinity on dry land. */
export function waterLevel(track: GpTrack, s: number) {
  for (let i = 0; i < track.water.length; i++) {
    const w = track.water[i]
    if (s >= w.s0 && s <= w.s1) return w.yMax
  }
  return -Infinity
}

export function tryLaunch(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
) {
  for (let i = 0; i < track.glide.length; i++) {
    const g = track.glide[i]
    if (hit.s < g.s - 1 || hit.s > g.s + 16) continue
    if (hit.lateral < (g.lat0 ?? -99) || hit.lateral > (g.lat1 ?? 99)) continue
    k.vy = Math.max(k.vy, g.vy)
    k.mode = 'glide'
    k.airTicks = 0
    k.hopTicks = 0
    k.groundedTicks = 0
    k.launched = 2
    k.ringMask = 0
    k.airBest = 0
    k.pitchSmooth = 0
    pushEvent(gp, tick, 'glideOn', k.seat, k.vy)
    return
  }
  if (k.mode !== 'ground') return
  for (let i = 0; i < track.ramps.length; i++) {
    const ramp = track.ramps[i]
    const end = ramp.s + ramp.length
    if (hit.s < end - 2.4 || hit.s > end || k.inWater) continue
    if (hit.lateral < (ramp.lat0 ?? -99) || hit.lateral > (ramp.lat1 ?? 99))
      continue
    // Always kick clear of the slope, however steep it is.
    k.vy = Math.max(k.vy + 2.4, ramp.vy)
    k.y += k.vy * DT
    k.mode = 'air'
    k.airTicks = 0
    k.hopTicks = 0
    k.groundedTicks = 0
    k.launched = 1
    pushEvent(gp, tick, 'hop', k.seat, k.vy)
    startTrick(gp, k, tick)
  }
}

/** Rings float in the air and under the water. A chain of them pays more. */
export function takeRings(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
) {
  const reach = 1 + speedXZ(k) * DT
  for (let i = 0; i < track.rings.length; i++) {
    const ring = track.rings[i]
    if ((n0(k.ringMask) & (1 << i)) !== 0) continue
    if (!onLap(ring, gp.leaderLap)) continue
    const ds = hit.s - ring.s
    if (ds > reach || ds < -16) continue
    const dl = hit.lateral - ring.lateral
    const dy = k.y + 0.6 - ring.y
    const rad = ring.radius + 1.1
    const d2 = dl * dl + dy * dy
    if (ds < -reach) {
      // A ring that is nearly right draws the kart in. Help draws harder.
      const help = driveHelp[k.seat]
      if (d2 < (help ? 49 : 25)) {
        k.vy -= dy * (help ? 1.6 : 0.9) * DT
        moveAcross(k, hit, -dl * (help ? 0.7 : 0.45) * DT)
      }
      continue
    }
    if (d2 > rad * rad) continue
    k.ringMask = n0(k.ringMask) | (1 << i)
    k.airBest = n0(k.airBest) + 1
    // A victory roll, which also shakes off an eagle.
    k.rollTicks = ROLL_TICKS
    k.rollDir = dl > 0 ? -1 : 1
    applyBoost(
      k,
      Math.round(gp.tune.ringBoostSec * HZ),
      gp.tune.ringBoostMul,
      BOOST_RING,
    )
    surge(k, k.stats.speed * (1.14 + 0.045 * Math.min(4, k.airBest)))
    if (k.coins < 10) k.coins++
    pushEvent(gp, tick, 'ring', k.seat, k.airBest)
  }
}

/** Raise forward speed to at least `v` without turning the kart. */
function surge(k: GpKart, v: number) {
  const fx = fwdX(k.yaw)
  const fz = fwdZ(k.yaw)
  const now = k.vx * fx + k.vz * fz
  if (now >= v) return
  k.vx += fx * (v - now)
  k.vz += fz * (v - now)
}

/** A stunt off a ramp or out of the river. The stick picks which one. */
export function startTrick(gp: GpState, k: GpKart, tick: number) {
  const steer = driveSteer[k.seat]
  k.trickPending = true
  k.trickKind = steer < -0.3 ? 1 : steer > 0.3 ? 2 : 3
  pushEvent(gp, tick, 'trick', k.seat, k.trickKind)
}

export const ROLL_TICKS = 34

/** Soft side limits: a kart near the edge is turned back, never stopped. */
function holdCorridor(k: GpKart, hit: GpHit, edge: number) {
  const sm = hit.sample
  const lo = -sm.leftW
  const hi = sm.rightW
  const near = Math.min(hit.lateral - lo, hi - hit.lateral)
  const err = wrapPi(sm.yaw - k.yaw)
  if (Math.abs(err) > 1.05)
    k.yaw = wrapPi(k.yaw + (err - Math.sign(err) * 1.05) * 0.12)
  if (near >= edge) return
  const side = hit.lateral < (lo + hi) / 2 ? 1 : -1
  const out = -(k.vx * -sm.nx + k.vz * -sm.nz) * side
  const u = 1 - Math.max(0, near) / edge
  if (out > 0) {
    k.vx += -sm.nx * side * out * u * 0.3
    k.vz += -sm.nz * side * out * u * 0.3
  }
  if (err * side > 0) k.yaw = wrapPi(k.yaw + err * 0.09 * u)
  if (near < 0) moveAcross(k, hit, -near * side)
}

/**
 * Flight trades height for speed: dive to go fast, pull up to spend that speed
 * on a climb. A slow glider sinks but never stalls.
 */
function stepFlight(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
) {
  const tune = gp.tune
  const pitch = (k.pitchSmooth =
    n0(k.pitchSmooth) + (drivePitch[k.seat] - n0(k.pitchSmooth)) * 0.2)
  const cruise = k.stats.speed
  const quality = 0.5 + 0.5 * k.stats.glide
  const v = speedXZ(k)
  // Pulling up always lifts a little, and much more with speed to spend.
  const power = Math.max(0.3, Math.min(1.15, (v - 9) / (cruise * 0.92 - 9)))
  let want = (-2.1 * tune.glideSink) / quality
  if (driveHelp[k.seat]) want *= 0.8
  const pace = cruise * tailOf(k) * (k.boostTicks > 0 ? k.boostMul : 1)
  // Speed won in a dive bleeds off slowly, so it can be carried to the next ring.
  let next = v + (pace - v) * (v > pace ? 0.38 : 0.8) * DT
  if (pitch > 0) {
    want += pitch * power * 8.4 * tune.glideClimb * quality
    next -= pitch * power * 5 * DT
  } else {
    want += pitch * 9.5 * tune.glideDive
    next = Math.min(Math.max(v, cruise * 1.5), next - pitch * 12 * DT)
  }
  for (let i = 0; i < track.updrafts.length; i++) {
    const u = track.updrafts[i]
    const ds = hit.s - u.s
    const dl = hit.lateral - u.lateral
    const near = 1 - (ds * ds + dl * dl) / (u.radius * u.radius)
    if (near > 0) want += u.lift * Math.min(1, near * 2.2)
  }
  const ceil = ceilingAt(track, hit.s)
  if (k.y > ceil - 5) want = Math.min(want, (ceil - k.y) * 3)
  // Past the airspace there is only road: bring the kart down.
  if (ceil === Infinity) want = Math.min(want, -6)
  k.vy += (want - k.vy) * Math.min(1, 6 * tune.flyRate * DT)
  // A bump may throw a glider back. The wing pulls it forward again: keeping
  // its speed would carry it backwards all the way to the start of the flight.
  const fx = fwdX(k.yaw)
  const fz = fwdZ(k.yaw)
  const ahead = k.vx * fx + k.vz * fz
  if (ahead < 8) {
    const pull = Math.min(8 - ahead, 30 * DT)
    k.vx += fx * pull
    k.vz += fz * pull
  } else {
    const keep = next / v
    k.vx *= keep
    k.vz *= keep
  }
  holdCorridor(k, hit, 4.5 * tune.flyEdge)
  takeRings(track, gp, k, hit, tick)
  k.pitch += (pitch * 0.34 + k.vy * 0.018 - k.pitch) * 0.14
  k.roll += (-k.yawRate * 0.62 - k.roll) * 0.13
}

/** Free swimming between the bed and the surface. */
function stepSwim(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
) {
  const tune = gp.tune
  const pitch = (k.pitchSmooth =
    n0(k.pitchSmooth) + (drivePitch[k.seat] - n0(k.pitchSmooth)) * 0.18)
  let want = pitch > 0 ? pitch * tune.swimRise : pitch * tune.swimDive
  // Close to the bed a level kart settles back onto its wheels.
  const depth = k.y - groundHeight(track, hit, k.y)
  if (depth < 1.5 && Math.abs(pitch) < 0.2) want = -3
  k.vy += (want - k.vy) * Math.min(1, 5.2 * DT)
  holdCorridor(k, hit, 2.5)
  takeRings(track, gp, k, hit, tick)
  k.pitch += (k.vy * 0.055 - k.pitch) * 0.14
  k.roll += (-k.yawRate * 0.42 - k.roll) * 0.12
}

function rideCurrents(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
) {
  for (let i = 0; i < track.currents.length; i++) {
    const c = track.currents[i]
    if (hit.s < c.s0 || hit.s > c.s1) continue
    const dl = hit.lateral - c.lateral
    const dy = k.y + 0.6 - c.y
    if (dl * dl + dy * dy > c.radius * c.radius) continue
    const sm = hit.sample
    const flow = k.vx * sm.tx + k.vz * sm.tz
    const top = k.stats.speed * tune3(gp)
    if (flow < top) {
      const push = Math.min(top - flow, 26 * DT)
      k.vx += sm.tx * push
      k.vz += sm.tz * push
    }
    // Drawn gently toward the middle, so holding still keeps the ride.
    k.vy -= dy * 1.1 * DT
    if (k.boostSrc !== BOOST_CURRENT) pushEvent(gp, tick, 'current', k.seat, i)
    applyBoost(k, 6, 1.02, BOOST_CURRENT)
  }
}

function tune3(gp: GpState) {
  return gp.tune.currentPush
}

export function landKart(
  gp: GpState,
  k: GpKart,
  ground: number,
  slope: number,
  tick: number,
) {
  const glide = k.mode === 'glide'
  const drop = -k.vy
  k.y = ground
  if (glide) {
    pushEvent(gp, tick, 'glideOff', k.seat)
    // Flare before touchdown and roll away faster than a hard landing.
    if (drop < 3.4) {
      applyBoost(
        k,
        Math.round(gp.tune.trickBoostSec * HZ),
        gp.tune.trickBoostMul,
        BOOST_TRICK,
      )
      pushEvent(gp, tick, 'trickLand', k.seat, 4)
    } else {
      k.vx *= 0.94
      k.vz *= 0.94
    }
  }
  k.vy = slope * speedXZ(k)
  k.mode = 'ground'
  k.airTicks = 0
  k.hopTicks = 0
  k.groundedTicks = 1
  k.hopCool = 4
  k.launched = 0
  k.rollTicks = 0
  pushEvent(gp, tick, 'land', k.seat, glide ? 1 : 0)
}

function count(v: number | undefined) {
  return v && v > 0 ? v - 1 : 0
}

export function tickTimers(k: GpKart) {
  if (k.invulnTicks > 0) k.invulnTicks--
  if (k.shockTicks > 0) k.shockTicks--
  if (k.starTicks > 0) k.starTicks--
  k.hopCool = count(k.hopCool)
  k.rollTicks = count(k.rollTicks)
  k.wideTicks = count(k.wideTicks)
  if (k.stuntTicks) k.stuntTicks--
  k.bubbleTicks = count(k.bubbleTicks)
  if (k.spareTicks) k.spareTicks--
  if (k.boostTicks > 0 && --k.boostTicks <= 0) {
    k.boostMul = 1
    k.boostSrc = 0
  }
}

export function stepKartPhysics(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  tick: number,
  raceKart: { resets: number; turn: number },
) {
  const tune = gp.tune
  if (k.mode === 'rescue') {
    tickRescue(track, gp, k, raceKart)
    raceKart.turn = 0
    return
  }
  tickTimers(k)
  if (driveBrake[k.seat] && k.boostSrc !== BOOST_STAR && k.mode !== 'bullet')
    cancelBoost(k)

  // stepGp projected this kart when it read the controls.
  let hit = hitOf(k.seat)
  bendTrack = track
  if (k.mode === 'spin') {
    k.spinLeft = n0(k.spinLeft) - 1
    k.yaw = wrapPi(k.yaw + spinTurn(k))
    k.vx *= 0.96
    k.vz *= 0.96
    if (n0(k.spinLeft) <= 0) k.mode = k.inWater ? 'swim' : 'air'
  } else if (k.mode === 'squash') {
    k.squashLeft = n0(k.squashLeft) - 1
    k.vx *= 0.9
    k.vz *= 0.9
    if (n0(k.squashLeft) <= 0) k.mode = k.inWater ? 'swim' : 'air'
  }

  k.skid =
    k.mode === 'ground' &&
    !k.inWater &&
    speedXZ(k) > 9 &&
    (driveBrake[k.seat] || runsWide(k, gp))

  const free = k.mode !== 'spin' && k.mode !== 'squash'
  const controllable = free && k.rocket !== 1
  const rawSteer = controllable ? driveSteer[k.seat] : 0
  const gas = controllable && driveGas[k.seat]
  const brake = controllable && driveBrake[k.seat]
  if (track.rides) {
    const drive = {
      steer: rawSteer,
      gas,
      brake,
      pitch: drivePitch[k.seat],
      help: driveHelp[k.seat],
      car: raceKart,
    }
    if (stepRide(track, gp, k, hit, tick, drive)) return
  }
  const pull = track.rides ? gravityAt(track, hit.s, tick, gp.leaderLap) : 1
  const steer = shapeSteer(k, rawSteer, tune)
  raceKart.turn += (steer - raceKart.turn) * 0.28

  const grounded = k.mode === 'ground'
  if (free) applySteer(k, gp, steer, grounded, hit)
  if (grounded || k.mode === 'swim') applyEngine(k, gp, hit, gas, brake, pull)
  else if (k.mode === 'air' && gas && speedXZ(k) < vmaxOf(k, gp, hit)) {
    k.vx += fwdX(k.yaw) * 4 * DT
    k.vz += fwdZ(k.yaw) * 4 * DT
  }
  if (grounded || k.mode === 'glide' || k.mode === 'swim') applyGrip(k, gp, hit)
  if (isTrough(hit.sample)) {
    if (grounded) slideDown(k, hit, tune.gravity)
    else if (k.launched === LIP) {
      // Turn to land pointing down the wall and on along the road.
      const inward = hit.lateral < 0 ? 0.3 : -0.3
      k.yaw = wrapPi(k.yaw + wrapPi(hit.sample.yaw + inward - k.yaw) * 0.07)
    }
  }

  if (k.flat) magPull(track, gp, k, hit)

  k.x += k.vx * DT
  k.z += k.vz * DT
  hit = projectKart(track, k)
  if (k.flat) {
    goRound(track, k, hit)
    // Rings can hang over a mag road, whose jumps are flights of their own.
    if (k.mode === 'air' || k.mode === 'ground')
      takeRings(track, gp, k, hit, tick)
  }
  const surface = waterLevel(track, hit.s)
  const slope = hit.sample.ty

  if (k.mode === 'glide') {
    stepFlight(track, gp, k, hit, tick)
    applySolids(track, gp, k, hit, 1.6, tick)
    k.y += k.vy * DT
    k.airTicks++
    const gh = groundHeight(track, hit, k.y)
    if (k.y <= gh + 0.12) {
      // The cliff face is not a landing: skim down it into the gorge.
      if (k.airTicks < 24 || (hit.sample.zones & GP_ZONE.fall) !== 0) {
        k.y = gh + 0.12
        k.vy = Math.max(k.vy, slope * speedXZ(k))
      } else landKart(gp, k, gh, slope, tick)
    }
  } else if (k.mode === 'swim') {
    stepSwim(track, gp, k, hit, tick)
    rideCurrents(track, gp, k, hit, tick)
    k.y += k.vy * DT
    k.airTicks++
    const gh = groundHeight(track, hit, k.y)
    if (k.y > surface - DRAFT) {
      if (k.vy > 3.4 && speedXZ(k) > 8 && surface > -Infinity) {
        // Swim up fast to leap clear, and trick for a boost on the way down.
        k.vy = tune.breachVy
        k.mode = 'air'
        k.airTicks = 0
        k.launched = 3
        pushEvent(gp, tick, 'breach', k.seat, k.vy)
        startTrick(gp, k, tick)
      } else if (surface === -Infinity && k.y > gh + 1.2) {
        // Swam over the edge of a waterfall.
        k.mode = 'air'
        k.airTicks = 0
      } else {
        k.y = Math.max(gh, surface - DRAFT)
        if (k.vy > 0) k.vy = 0
      }
    }
    if (k.y <= gh) {
      k.y = gh
      k.vy = slope * speedXZ(k)
      k.mode = 'ground'
      k.groundedTicks = 1
      k.airTicks = 0
    }
  } else if (k.mode === 'air' || k.mode === 'spin' || k.mode === 'squash') {
    const wet = k.y < surface
    k.vy -= tune.gravity * pull * (wet ? tune.waterGravity * 0.4 : 1) * DT
    if (wet) k.vy *= 0.94
    if (pull < 1 && k.mode === 'air') hover(k, hit, steer, pull, tune)
    k.y += k.vy * DT
    if (k.flat) magLid(track, k, hit)
    k.airTicks++
    if (k.hopTicks > 0) k.hopTicks++
    if (k.mode === 'air') tryLaunch(track, gp, k, hit, tick)
    const gh = groundHeight(track, hit, k.y)
    if ((k.mode as string) !== 'glide' && k.y <= gh + 0.08) {
      if (k.y < gh - tune.fallDrop) startRescue(gp, k, tick)
      else if (k.mode === 'air') {
        if (!airGap(hit) && k.vy <= 0.6 + Math.max(0, slope * speedXZ(k))) {
          if (pull < 0.9 && k.airTicks > FLOAT) payFloat(gp, k, tick)
          landKart(gp, k, gh, slope, tick)
        }
      } else {
        k.y = gh
        k.vy = 0
      }
    } else if (k.mode === 'air' && k.y < surface - 0.2) k.mode = 'swim'
  } else {
    // Leave the ground where it drops away faster than the kart would fall.
    const gh = groundHeight(track, hit, k.y)
    const arc = k.y + k.vy * DT - tune.gravity * pull * DT * DT
    const drop = k.y - gh
    k.groundedTicks++
    k.airTicks = 0
    k.hopTicks = 0
    if (pull < 0.1 && k.groundedTicks > 20) {
      // Gravity just failed: everybody floats up.
      k.mode = 'air'
      k.vy = slope * speedXZ(k) + 1.7
      k.y += k.vy * DT
      k.groundedTicks = 0
    } else if (
      arc > gh + 0.03 &&
      (drop > 0.4 || (!k.inWater && speedXZ(k) > 9))
    ) {
      k.mode = 'air'
      k.y = Math.max(gh, k.y + k.vy * DT)
      k.groundedTicks = 0
    } else {
      k.y = gh
      k.vy = climbOf(k, hit)
    }
    tryLaunch(track, gp, k, hit, tick)
    if (k.mode === 'ground' && k.inWater) {
      rideCurrents(track, gp, k, hit, tick)
      if (drivePitch[k.seat] > 0.25 || k.y < gh) {
        k.mode = 'swim'
        k.vy = 2.6
        k.y += 0.05
      }
    }
  }

  settleWater(gp, k, surface, tick)
  if ((k.mode as string) !== 'rescue' && k.mode !== 'glide')
    applyWalls(track, gp, k, hit, tick)
  k.surface = k.inWater
    ? 'water'
    : onRoadSurface(hit)
      ? hit.sample.surface === 'water'
        ? 'road'
        : hit.sample.surface
      : 'grass'
  if (k.mode === 'ground') {
    k.pitchSmooth = 0
    k.pitch += (hit.sample.pitch - k.pitch) * 0.22
    let bank = hit.sample.bank
    if (isTrough(hit.sample)) bank -= lie(k, hit)
    k.roll += (bank + k.yawRate * 0.1 - k.roll) * 0.18
  } else if (k.mode === 'air') {
    k.pitch += (Math.max(-0.4, Math.min(0.3, k.vy * 0.03)) - k.pitch) * 0.08
    k.roll *= 0.95
  }

  const along = k.vx * hit.sample.tx + k.vz * hit.sample.tz
  if (along < -1.5) k.wrongWayTicks++
  else k.wrongWayTicks = 0
  if (k.wrongWayTicks === tune.wrongWayTicks)
    pushEvent(gp, tick, 'wrongWay', k.seat)
  const off = !onRoadSurface(hit) && !k.inWater
  k.offWrong = k.wrongWayTicks > 0 && off ? n0(k.offWrong) + 1 : 0
  if (k.offWrong >= 90 || n0(k.wallPin) >= 150) startRescue(gp, k, tick)

  if (
    (k.mode === 'ground' || k.mode === 'swim') &&
    onRoadSurface(hit) &&
    k.wrongWayTicks === 0 &&
    (hit.sample.zones & GP_ZONE.fall) === 0
  ) {
    k.lastSafeS = hit.s
    k.lastSafeX = hit.lateral
    k.lastSafeYaw = hit.sample.yaw
    k.lastSafeI = hit.i
  }

  if (!Number.isFinite(k.x + k.y + k.z + k.vx + k.vy + k.vz + k.yaw)) {
    k.x = k.y = k.z = 0
    startRescue(gp, k, tick)
  }
}

/** Ticks off the ground from which a leap with little gravity pays. */
const FLOAT = 45

/**
 * With little gravity a kart hangs in the air for long, so it can be steered
 * there: across with the stick, and up or down by leaning back or forward.
 */
function hover(
  k: GpKart,
  hit: GpHit,
  steer: number,
  pull: number,
  tune: GpTune,
) {
  const free = 1 - pull
  // There is time enough to turn right round by mistake.
  const err = wrapPi(hit.sample.yaw - k.yaw)
  if (Math.abs(err) > 0.8)
    k.yaw = wrapPi(k.yaw + (err - Math.sign(err) * 0.8) * 0.1)
  const push = steer * 15 * free * DT
  k.vx += fwdX(k.yaw + Math.PI / 2) * push
  k.vz += fwdZ(k.yaw + Math.PI / 2) * push
  // It comes round to where its nose points.
  const v = speedXZ(k)
  const turn = Math.min(1, 1.7 * free * DT)
  k.vx += (fwdX(k.yaw) * v - k.vx) * turn
  k.vz += (fwdZ(k.yaw) * v - k.vz) * turn
  const lean = drivePitch[k.seat]
  const weight = tune.gravity * pull * DT
  k.vy += lean > 0 ? lean * weight * 0.45 : lean * weight * 1.5
  // Nobody comes down hard from up there.
  const most = 26 * pull + 3
  if (k.vy < -most) k.vy += (-most - k.vy) * 0.12
}

/** The longer the leap, the longer the boost. */
function payFloat(gp: GpState, k: GpKart, tick: number) {
  const sec = k.airTicks / HZ
  const stunt = k.trickPending ? gp.tune.trickBoostSec : 0.25
  applyBoost(
    k,
    Math.round((stunt + Math.min(1.3, (sec - 0.6) * 0.5)) * HZ),
    gp.tune.trickBoostMul,
    BOOST_TRICK,
  )
  if (k.trickPending) pushEvent(gp, tick, 'trickLand', k.seat, k.trickKind)
  k.trickPending = false
  pushEvent(gp, tick, 'float', k.seat, Math.round(sec * 10))
}

/** Cross the surface: splash once, and start swimming when below it. */
function settleWater(gp: GpState, k: GpKart, surface: number, tick: number) {
  const wet = k.y < surface - 0.12
  if (wet === k.inWater) return
  k.inWater = wet
  pushEvent(gp, tick, wet ? 'waterIn' : 'waterOut', k.seat, Math.abs(k.vy))
  if (!wet) return
  if (k.trickPending) {
    applyBoost(
      k,
      Math.round(gp.tune.trickBoostSec * HZ),
      gp.tune.trickBoostMul,
      BOOST_TRICK,
    )
    k.trickPending = false
    pushEvent(gp, tick, 'trickLand', k.seat, k.trickKind)
  }
  if (k.mode === 'glide') {
    pushEvent(gp, tick, 'glideOff', k.seat)
    k.launched = 0
    k.vy = Math.max(-7, k.vy * 0.6)
    k.mode = 'swim'
  } else if (k.mode === 'air') {
    k.vy *= 0.45
    k.mode = 'swim'
  }
}

export function hopReady(k: GpKart) {
  return n0(k.hopCool) <= 0 && k.mode === 'ground'
}

export function beginHop(gp: GpState, k: GpKart, tick: number) {
  const tune = gp.tune
  const hop = tune.hopVy * (k.inWater ? tune.waterHop : 1)
  k.vy = Math.max(0, k.vy) * 0.5 + hop
  k.hopVy = hop
  k.mode = k.inWater ? 'swim' : 'air'
  k.hopTicks = 1
  k.airTicks = 0
  k.groundedTicks = 0
  k.y += hop * DT
  pushEvent(gp, tick, 'hop', k.seat, hop)
}

const BUMP_CLOSING = 1.5

export function resolveContacts(
  gp: GpState,
  tick: number,
  parked?: boolean[],
  track: GpTrack | null = null,
) {
  const karts = gp.karts
  for (let i = 0; i < karts.length; i++) {
    const a = karts[i]
    if (a.mode === 'rescue' || parked?.[a.seat]) continue
    for (let j = i + 1; j < karts.length; j++) {
      const b = karts[j]
      if (b.mode === 'rescue' || parked?.[b.seat]) continue
      if (a.flat || b.flat) {
        lend(a, b)
        touch(gp, a, b, tick, track)
        handBack()
      } else touch(gp, a, b, tick, track)
    }
  }
}

function touch(
  gp: GpState,
  a: GpKart,
  b: GpKart,
  tick: number,
  track: GpTrack | null,
) {
  const tune = gp.tune
  const dx = b.x - a.x
  const dy = b.y - a.y
  const dz = b.z - a.z
  if (dy > 1.7 || dy < -1.7) return
  const dist = Math.hypot(dx, dz) || 1e-6
  const ra = kartRadius(a, tune)
  const rb = kartRadius(b, tune)
  if (dist >= ra + rb) return
  if (rideMeet(track, gp, a, b, tick)) return
  const nx = dx / dist
  const nz = dz / dist
  const overlap = ra + rb - dist
  const ma = a.stats.mass
  const mb = b.stats.mass
  const inv = 1 / (ma + mb)
  a.x -= nx * overlap * (mb * inv)
  a.z -= nz * overlap * (mb * inv)
  b.x += nx * overlap * (ma * inv)
  b.z += nz * overlap * (ma * inv)
  const rvx = b.vx - a.vx
  const rvz = b.vz - a.vz
  const closing = rvx * nx + rvz * nz
  if (closing < 0) {
    const impulse = (-1.15 * closing) / (1 / ma + 1 / mb)
    a.vx -= (impulse / ma) * nx
    a.vz -= (impulse / ma) * nz
    b.vx += (impulse / mb) * nx
    b.vz += (impulse / mb) * nz
    // A resting contact has zero impact energy. Never charge a fixed loss every tick.
    const loss = Math.min(0.14, -closing * 0.018)
    // Dissipate energy without discarding the lateral collision impulse.
    const keepA = 1 - loss * mb * inv * 1.2
    const keepB = 1 - loss * ma * inv * 1.2
    a.vx *= keepA
    a.vz *= keepA
    b.vx *= keepB
    b.vz *= keepB
  }
  if (a.starTicks > 0 || a.mode === 'bullet')
    startSpin(gp, b, spinTicksFor(gp), tick)
  if (b.starTicks > 0 || b.mode === 'bullet')
    startSpin(gp, a, spinTicksFor(gp), tick)
  // Resting side-by-side overlap re-resolves every tick; only a real
  // impact may play the bump cue.
  if (closing < -BUMP_CLOSING) pushEvent(gp, tick, 'bump', a.seat, b.seat)
}

/** Is `k` close behind `o`, and heading the same way? */
function inWake(gp: GpState, k: GpKart, o: GpKart, fx: number, fz: number) {
  const dx = o.x - k.x
  const dz = o.z - k.z
  const dist = Math.hypot(dx, dz)
  if (dist < 4.5 || dist > 13) return false
  if (otherFloor(gp, k.wrapS, k.y, o.wrapS, o.y, dist)) return false
  const ahead = dx * fx + dz * fz
  if (ahead < 4.5) return false
  const lat = Math.abs(dx * rightX(k.yaw) + dz * rightZ(k.yaw))
  if (lat > 2.2) return false
  return Math.abs(wrapPi(o.yaw - k.yaw)) <= (18 * Math.PI) / 180
}

export function resolveSlipstream(gp: GpState, tick: number) {
  const tune = gp.tune
  const karts = gp.karts
  for (let i = 0; i < karts.length; i++) {
    const k = karts[i]
    if (k.mode === 'rescue' || k.lap <= 0) continue
    let inCone = false
    const fx = fwdX(k.yaw)
    const fz = fwdZ(k.yaw)
    for (let j = 0; j < karts.length; j++) {
      if (i === j) continue
      const o = karts[j]
      if (k.flat || o.flat) lend(k, o)
      inCone = inWake(gp, k, o, fx, fz)
      handBack()
      if (inCone) break
    }
    if (inCone) {
      k.slipTicks++
      if (k.slipTicks === tune.slipstreamTicks)
        pushEvent(gp, tick, 'slipCharge', k.seat)
      if (k.slipTicks >= tune.slipstreamTicks) k.slipHold = n0(k.slipHold) + 1
      if (n0(k.slipHold) >= 12 && k.boostSrc !== BOOST_SLIP) {
        applyBoost(
          k,
          Math.round(tune.slipBoostSec * HZ),
          tune.slipBoostMul,
          BOOST_SLIP,
        )
        pushEvent(gp, tick, 'slipFire', k.seat)
        k.slipHold = 0
        k.slipTicks = 0
      }
    } else {
      k.slipTicks = Math.max(0, k.slipTicks - 3)
      if (k.slipTicks < tune.slipstreamTicks) k.slipHold = 0
    }
  }
}

const SOLID_HAZARD: Record<string, boolean> = {
  train: true,
  log: true,
  elk: true,
  bigfoot: true,
  flume: true,
  saw: true,
}

/** Rising water and whirlpools move a kart before it drives. */
function stir(p: GpHazardPose, k: GpKart) {
  const dx = p.x - k.x
  const dz = p.z - k.z
  const d = Math.hypot(dx, dz)
  if (d > p.radius || d < 1e-3) return
  if (p.kind === 'geyser') {
    if (k.y > p.y + p.height || k.mode === 'ground') return
    k.vy = Math.max(k.vy, Math.min(9, k.vy + 0.9))
    return
  }
  // Skim the rim to be slung out faster; the middle spins you round.
  const pull = (1 - d / p.radius) * 15 * DT
  k.vx += ((dx - dz * 1.5) / d) * pull
  k.vz += ((dz + dx * 1.5) / d) * pull
}

/**
 * Poses the hazards and lets those that cover ground act on karts. A course
 * with mag roads asks once for each flat copy, `chart`, and the karts on it.
 */
export function poseHazards(
  track: GpTrack,
  gp: GpState,
  tick: number,
  chart = 0,
) {
  if (!chart) {
    hazardSlow.fill(1)
    hazardGrip.fill(1)
  }
  const on = gp.hazards !== false && gp.school !== true
  const poseBuf = hazardPoseLap(track, tick, on, gp.leaderLap || 1, gp.klass)
  if (!on) return poseBuf
  for (let h = 0; h < poseBuf.length; h++) {
    const p = poseBuf[h]
    if (!p.active) continue
    if (
      p.kind !== 'curtain' &&
      p.kind !== 'geyser' &&
      p.kind !== 'whirl' &&
      p.kind !== 'wind' &&
      p.kind !== 'zone'
    )
      continue
    for (let i = 0; i < gp.karts.length; i++) {
      const k = gp.karts[i]
      if (k.mode === 'rescue' || (k.flat?.c ?? 0) !== chart) continue
      if (p.kind === 'wind') blow(track, k, p)
      else if (p.kind === 'zone') {
        if (!overZone(track, k, p)) continue
        const def = track.hazards[h]
        hazardSlow[k.seat] *= def.pace ?? 1
        hazardGrip[k.seat] *= def.grip ?? 1
      } else if (!sameStretch(track, k, p)) continue
      else if (p.kind === 'curtain') {
        if (hazardHit(p, k.x, k.z, kartRadius(k, gp.tune)))
          hazardSlow[k.seat] = Math.min(hazardSlow[k.seat], 0.9)
      } else if (p.kind === 'geyser' || k.inWater) stir(p, k)
    }
  }
  return poseBuf
}

export function resolveHazards(
  track: GpTrack,
  poseBuf: GpHazardPose[],
  gp: GpState,
  tick: number,
  parked: boolean[],
  chart = 0,
) {
  if (gp.hazards === false || gp.school) return
  for (let i = 0; i < gp.karts.length; i++) {
    const k = gp.karts[i]
    if (k.mode === 'rescue' || parked?.[k.seat]) continue
    if ((k.flat?.c ?? 0) !== chart) continue
    twice(track, k, hitOf(k.seat), () => hazardsOn(track, poseBuf, gp, k, tick))
  }
}

function hazardsOn(
  track: GpTrack,
  poseBuf: GpHazardPose[],
  gp: GpState,
  k: GpKart,
  tick: number,
) {
  const tune = gp.tune
  const r = kartRadius(k, tune)
  for (let h = 0; h < poseBuf.length; h++) {
    const p = poseBuf[h]
    if (p.kind === 'flipper') {
      flip(track, gp, k, p, tick)
      continue
    }
    if (!p.active) continue
    if (isMob(p.kind)) {
      // A salmon swims past whatever stands in the way.
      if (!k.carry) strike(track, gp, k, p, tick)
      continue
    }
    if (p.kind === 'curtain' || p.kind === 'drone' || p.kind === 'geyser')
      continue
    if (k.y > p.y + p.height || k.y < p.y - 2.2) continue
    if (!sameStretch(track, k, p)) continue
    if (p.kind === 'stomp') {
      const d = Math.hypot(k.x - p.x, k.z - p.z)
      if (Math.abs(d - p.radius) > 1.2) continue
      if (k.mode !== 'ground') {
        clearHop(gp, k, tick)
        continue
      }
      if (k.invulnTicks > 0 || k.starTicks > 0) continue
      if (popBubble(gp, k, tick)) continue
      // Nobody can jump the wave, so it only rocks a kart outwards.
      k.vx += ((k.x - p.x) / Math.max(1, d)) * 2.4
      k.vz += ((k.z - p.z) / Math.max(1, d)) * 2.4
      k.yawRate *= 0.5
      pushEvent(gp, tick, 'bump', k.seat, k.seat)
      k.invulnTicks = Math.max(k.invulnTicks, 50)
      continue
    }
    if (p.kind === 'whirl') {
      const d = Math.hypot(k.x - p.x, k.z - p.z)
      if (d < 1.7 && k.inWater) startSpin(gp, k, 40, tick)
      continue
    }
    const contact = hazardContact(p, k.x, k.z, r)
    if (!contact.hit) continue
    if (p.hop && k.mode === 'air') {
      if (k.invulnTicks <= 0) clearHop(gp, k, tick)
      continue
    }
    if (p.kind === 'eagle') {
      if (k.mode === 'ground' || n0(k.rollTicks) > 0) continue
      if (k.invulnTicks > 0 || k.starTicks > 0) continue
      if (popBubble(gp, k, tick)) continue
      k.coins = Math.max(0, k.coins - 2)
      k.vy -= 4
      k.invulnTicks = Math.max(k.invulnTicks, 70)
      pushEvent(gp, tick, 'snatch', k.seat, k.coins, p.id)
      continue
    }
    if (SOLID_HAZARD[p.kind]) {
      k.x += contact.nx * (contact.overlap + 0.04)
      k.z += contact.nz * (contact.overlap + 0.04)
      const into = k.vx * contact.nx + k.vz * contact.nz
      if (into < 0) {
        k.vx -= contact.nx * into
        k.vz -= contact.nz * into
      }
    }
    if (k.invulnTicks > 0 || k.starTicks > 0 || spared(k, p.id)) continue
    spare(k, p.id)
    if (popBubble(gp, k, tick)) continue
    pushEvent(gp, tick, 'crash', k.seat, contact.overlap, p.id)
    if (p.kind === 'train' || p.kind === 'bigfoot' || p.kind === 'saw') {
      startSpin(gp, k, spinTicksFor(gp), tick)
      k.vx += contact.nx * tune.hazardKnock
      k.vz += contact.nz * tune.hazardKnock
    } else {
      startShock(k, tune)
      k.vx += contact.nx * tune.hazardKnock * 0.35
      k.vz += contact.nz * tune.hazardKnock * 0.35
      k.invulnTicks = Math.max(k.invulnTicks, 42)
    }
  }
}

/** Clearing a hazard in the air counts as a trick. */
function clearHop(gp: GpState, k: GpKart, tick: number) {
  if (k.trickPending) return
  k.trickPending = true
  k.trickKind = 3
  pushEvent(gp, tick, 'clear', k.seat)
}

export function applyPads(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  tick: number,
) {
  if (k.mode !== 'ground') return
  const hit = hitOf(k.seat)
  for (let i = 0; i < track.pads.length; i++) {
    const p = track.pads[i]
    if (!onLap(p, gp.leaderLap)) continue
    let ds = hit.s - p.s
    const lap = track.lapLength
    if (ds > lap * 0.5) ds -= lap
    if (ds < -lap * 0.5) ds += lap
    if (
      Math.abs(ds) <= p.halfL &&
      Math.abs(hit.lateral - p.lateral) <= p.halfW
    ) {
      const full = Math.round(gp.tune.padBoostSec * HZ)
      const fresh = k.boostSrc !== BOOST_PAD || k.boostTicks < full - 3
      applyBoost(k, full, gp.tune.padBoostMul, BOOST_PAD)
      if (fresh) pushEvent(gp, tick, 'pad', k.seat, i)
    }
  }
}

/**
 * The same steering, engine and tires where there is no road, for arenas.
 * `hit` describes level or sloping ground straight ahead: its tangent is the
 * way that the kart faces. Returns the shaped steering.
 */
export function driveOpen(
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  raw: number,
  gas: boolean,
  brake: boolean,
) {
  bendTrack = null
  const grounded = k.mode === 'ground'
  const steer = shapeSteer(k, raw, gp.tune)
  applySteer(k, gp, steer, grounded, hit)
  if (grounded) {
    applyEngine(k, gp, hit, gas, brake, 1)
    applyGrip(k, gp, hit)
  } else if (gas && speedXZ(k) < vmaxOf(k, gp, hit)) {
    k.vx += fwdX(k.yaw) * 4 * DT
    k.vz += fwdZ(k.yaw) * 4 * DT
  }
  return steer
}

/** Fine control near the centre of the stick, full lock at the edge. */
export function stickCurve(steer: number) {
  const x = Math.max(-1, Math.min(1, steer))
  return x * (0.72 + 0.28 * x * x)
}
