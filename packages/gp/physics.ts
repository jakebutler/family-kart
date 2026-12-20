import type { Input } from '../contracts'
import { hazardContact, hazardHit, hazardPoseLap } from './hazards'
import { KART_SCALE } from './stats'
import { corridor, groundHeight, project } from './track'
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

export const BOOST_MT = 1
export const BOOST_TRICK = 2
export const BOOST_MUSHROOM = 3
export const BOOST_SLIP = 4
export const BOOST_ROCKET = 5
export const BOOST_PAD = 6
export const BOOST_STAR = 7
export const BOOST_BULLET = 8
export const BOOST_RING = 9

const HAZARD_R: Record<GpHazardPose['kind'], number> = {
  train: 1.55,
  log: 1.1,
  elk: 1.4,
  bigfoot: 1.2,
  salmon: 0.7,
  curtain: 1.6,
  pinecone: 0.45,
  eagle: 1.1,
  ranger: 0.7,
  flume: 1.1,
  drone: 0.6,
}

const EVENT_POOL: GpEvent[] = []
const hits: GpHit[] = []
const nextHits: GpHit[] = []
export const driveSteer = [0, 0, 0, 0]
export const driveBrake = [false, false, false, false]
export const driveGas = [false, false, false, false]
export const driveDrift = [false, false, false, false]
export const drivePitch = [0, 0, 0, 0]
export const driveUse = [false, false, false, false]
export const driveLook = [false, false, false, false]
const hazardSlow = [1, 1, 1, 1]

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
    driveDrift[i] = false
    drivePitch[i] = 0
    driveUse[i] = false
    driveLook[i] = false
    hazardSlow[i] = 1
  }
  while (hits.length < n) {
    hits.push(blankHit())
    nextHits.push(blankHit())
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
  const shrink = k.shrinkTicks > 0 ? tune.shrinkScale : 1
  return tune.kartRadius * shrink
}

export function hintLevel(k: GpKart) {
  if (k.mode === 'glide') return 1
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

function wallOf(hit: GpHit, side: -1 | 1): GpWall {
  const w = side < 0 ? hit.sample.wallL : hit.sample.wallR
  if (w === 'none' && (hit.sample.zones & GP_ZONE.shortcut) === 0) return 'rail'
  return w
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

export function vmaxOf(k: GpKart, gp: GpState, hit: GpHit) {
  const tune = gp.tune
  let vmax = k.stats.speed * (1 + k.coins * tune.coinVmaxEach)
  if (k.starTicks > 0) vmax *= tune.starVmax
  else if (k.mode === 'bullet') vmax *= tune.billMul
  else if (k.boostTicks > 0) vmax *= k.boostMul
  if (k.inWater) vmax *= tune.waterVmax
  const ignoreOff =
    k.starTicks > 0 ||
    k.boostSrc === BOOST_MUSHROOM ||
    k.boostSrc === BOOST_PAD ||
    k.boostSrc === BOOST_MT
  if (!ignoreOff && !k.inWater) {
    const road = onRoadSurface(hit)
    const surf = road ? hit.sample.surface : 'grass'
    if (surf === 'grass' || (!road && surf !== 'water')) vmax *= k.stats.offroad
    else if (surf === 'dirt')
      vmax *=
        tune.offroadDirt * (k.stats.offroad / Math.max(0.2, tune.offroadGrass))
  }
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
  if (k.driftOn) {
    grip = k.driftType === 'in' ? tune.gripDriftIn : tune.gripDriftOut
    grip *= k.stats.grip / tune.gripRoad
  }
  return grip
}

export function spinTicksFor(gp: GpState) {
  if (gp.klass === 'picnic') return Math.round(gp.tune.spinPicnicSec * HZ)
  if (gp.klass === 'rally') return Math.round(gp.tune.spinRallySec * HZ)
  return Math.round(gp.tune.spinSec * HZ)
}

export function startSpin(gp: GpState, k: GpKart, ticks: number, tick: number) {
  if (k.invulnTicks > 0 || k.starTicks > 0) return
  k.mode = 'spin'
  k.spinLeft = ticks
  k.driftOn = false
  k.driftCharge = 0
  k.driftTier = 0
  k.snapTicks = 0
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

export function startSquash(gp: GpState, k: GpKart, tick: number) {
  if (k.invulnTicks > 0 || k.starTicks > 0) return
  k.mode = 'squash'
  k.squashLeft = Math.round(0.9 * HZ)
  k.driftOn = false
  k.invulnTicks = Math.round(1.4 * HZ)
  pushEvent(gp, tick, 'squash', k.seat)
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
  k.mode = 'rescue'
  k.driftOn = false
  k.driftCharge = 0
  k.driftTier = 0
  k.snapTicks = 0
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

function finishRescue(track: GpTrack, k: GpKart, raceResets: { n: number }) {
  const hit = project(track, k.x, k.y, k.z, k.lastSafeI, 0, hitOf(k.seat))
  const s = k.lastSafeS
  const lat = k.lastSafeX
  const pHint = hit
  void pHint
  const sm = hit.sample
  const rx = -sm.nx
  const rz = -sm.nz
  // Place from last projection of lastSafe station via current hit after snap.
  k.wrapS = s
  k.projI = k.lastSafeI
  const placed = projectKart(track, k)
  k.x = placed.sample.x - lat * placed.sample.nx
  k.y = placed.sample.y - lat * placed.sample.ny
  k.z = placed.sample.z - lat * placed.sample.nz
  k.yaw = k.lastSafeYaw
  k.vx = k.vy = k.vz = 0
  k.yawRate = 0
  k.mode = 'ground'
  k.rescueTicks = 0
  k.invulnTicks = 90
  k.groundedTicks = 1
  k.airTicks = 0
  k.driftOn = false
  raceResets.n++
  void rx
  void rz
}

function placeAtSafe(track: GpTrack, k: GpKart) {
  k.projI = k.lastSafeI
  k.wrapS = k.lastSafeS
  const hit = project(track, k.x, k.y, k.z, k.lastSafeI, 0, hitOf(k.seat))
  void hit
  // Re-project after teleporting near last safe using sample reconstruction.
  const h2 = projectKart(track, k)
  const lat = k.lastSafeX
  k.x = h2.sample.x - lat * h2.sample.nx
  k.y = h2.sample.y - lat * h2.sample.ny + 0.02
  k.z = h2.sample.z - lat * h2.sample.nz
  k.yaw = k.lastSafeYaw
}

export function tickRescue(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  raceKart: { resets: number },
) {
  const total = Math.max(1, k.rescueTicks + n0(k.rescueAge))
  const age = n0(k.rescueAge)
  const whistle = 8
  const lift = 36
  const carry = 72
  const drop = 30
  const scale = total / (whistle + lift + carry + drop)
  const tW = whistle * scale
  const tL = tW + lift * scale
  const tC = tL + carry * scale
  const destHit = hitOf(k.seat)
  k.projI = k.lastSafeI
  const lat = k.lastSafeX
  // Destination pose from last safe projection hint.
  project(track, k.x, k.y + 20, k.z, k.lastSafeI, 0, destHit)
  const dx = destHit.sample.x - lat * destHit.sample.nx
  const dy = destHit.sample.y - lat * destHit.sample.ny
  const dz = destHit.sample.z - lat * destHit.sample.nz
  const rx = n0(k.rescueX)
  const ry = n0(k.rescueY)
  const rz = n0(k.rescueZ)
  if (age < tW) {
    k.x = rx
    k.y = ry
    k.z = rz
  } else if (age < tL) {
    const u = (age - tW) / Math.max(1, tL - tW)
    k.x = rx
    k.y = ry + 8 * u
    k.z = rz
  } else if (age < tC) {
    const u = (age - tL) / Math.max(1, tC - tL)
    k.x = rx + (dx - rx) * u
    k.y = ry + 8 + (dy + 6 - ry - 8) * u
    k.z = rz + (dz - rz) * u
  } else {
    const u = (age - tC) / Math.max(1, total - tC)
    k.x = dx
    k.y = dy + 6 * (1 - u)
    k.z = dz
  }
  k.yaw = k.lastSafeYaw
  k.vx = k.vy = k.vz = 0
  k.rescueAge = age + 1
  k.rescueTicks--
  if (k.rescueTicks <= 0) {
    placeAtSafe(track, k)
    k.mode = 'ground'
    k.invulnTicks = 90
    k.groundedTicks = 1
    k.airTicks = 0
    k.rescueTicks = 0
    raceKart.resets++
    projectKart(track, k)
  }
}

function applySmartSteer(gp: GpState, k: GpKart, hit: GpHit, steer: number) {
  if (!gp.assists?.[k.seat]) return steer
  const tune = gp.tune
  const maxYaw = gp.klass === 'picnic' ? 0.35 : tune.smartSteerYaw
  const sm = hit.sample
  const leftB = -(sm.leftW + sm.leftShoulder)
  const rightB = sm.rightW + sm.rightShoulder
  const distL = hit.lateral - leftB
  const distR = rightB - hit.lateral
  const nearWall = distL < 1.4 || distR < 1.4
  const fallL = wallOf(hit, -1) === 'fall' && distL < 1.4
  const fallR = wallOf(hit, 1) === 'fall' && distR < 1.4
  if (!nearWall && !fallL && !fallR) return steer
  const want = wrapPi(sm.yaw - k.yaw)
  const cap = Math.min(
    0.3,
    maxYaw / Math.max(0.4, turnRateAt(k, speedXZ(k), tune)),
  )
  let add = want * 0.55
  if (add > cap) add = cap
  if (add < -cap) add = -cap
  // Nudge away from the lip rather than through the corner.
  if (distL < 1.4) add = Math.max(add, 0.08)
  if (distR < 1.4) add = Math.min(add, -0.08)
  let out = steer + add
  if (out > 1) out = 1
  if (out < -1) out = -1
  return out
}

export function fillDrive(
  gp: GpState,
  k: GpKart,
  input: Input | undefined,
  hit: GpHit,
  hazards: GpHazardPose[] | null,
) {
  const seat = k.seat
  const auto = !!gp.autoGas?.[seat]
  let steer = input?.steer ?? 0
  if (steer > 1) steer = 1
  if (steer < -1) steer = -1
  const brake = !!input?.brake
  let gas = input?.gas
  if (gas === undefined) gas = false
  if (auto) gas = !brake
  if (brake) gas = false
  if (k.mode === 'glide' && input?.gas) gas = true
  let drift = !!input?.drift
  if (gp.driftAssist?.[seat] && k.driftOn && !input?.drift) {
    // Player release always wins; assist only holds while the pad still reports drift.
  }
  if (gp.driftAssist?.[seat] && k.driftOn && input?.drift) drift = true
  let pitch = input?.pitch ?? 0
  if (k.mode === 'glide') {
    if (pitch > 0.4) pitch = 1
    else if (brake || pitch < -0.4) pitch = -1
    else pitch = 0
  }
  steer = applySmartSteer(gp, k, hit, steer)
  if (hazards && gp.assists?.[seat]) {
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i]
      if (h.kind !== 'train' || !h.cue) continue
      const dx = k.x - h.x
      const dz = k.z - h.z
      if (dx * dx + dz * dz < 18 * 18) gas = false
    }
  }
  driveSteer[seat] = steer
  driveBrake[seat] = brake
  driveGas[seat] = !!gas
  driveDrift[seat] = drift
  drivePitch[seat] = pitch
  driveUse[seat] = !!input?.use
  driveLook[seat] = !!input?.look
}

function applyEngine(
  k: GpKart,
  gp: GpState,
  hit: GpHit,
  gas: boolean,
  brake: boolean,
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
    if (gp.klass === 'dash' && k.driftOn && vf > 0)
      vf -= tune.dashBrakeScrub * DT
  } else if (gas) {
    const remain = Math.max(0.04, 1 - Math.max(0, vf) / Math.max(1, vmax))
    const a0 = (vmax / Math.max(0.4, accelTime)) * 1.94
    let a = a0 * Math.pow(remain, tune.accelCurve)
    if (k.inWater) a *= tune.waterAccel
    if (vf < vmax) vf += a * DT
  }
  const grade = hit.sample.ty * (fx * hit.sample.tx + fz * hit.sample.tz)
  vf += -0.35 * grade * tune.gravity * DT
  if (!gas && !brake && vf > 0) vf *= 1 - tune.dragRoad
  else if (vf > 0) vf *= 1 - tune.dragRoad
  if (k.boostTicks <= 0 && vf > vmax) vf += (vmax - vf) * 0.09 * DT * 8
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
  const rate = releasing
    ? tune.steerRampOut
    : digital
      ? tune.steerRampIn
      : tune.steerRampAnalog
  let next = cur + (raw - cur) * rate
  if (raw === 0 && Math.abs(next) < 0.012) next = 0
  k.steerSmooth = next
  const v = speedXZ(k)
  const extra = Math.max(0, v - tune.turnRatePeakSpeed)
  const fall = 1 / (1 + tune.steerSpeedFalloff * extra * 0.07)
  return next * fall
}

function applySteer(k: GpKart, gp: GpState, steer: number, grounded: boolean) {
  const tune = gp.tune
  const v = speedXZ(k)
  let rate = turnRateAt(k, v, tune)
  if (!grounded) rate *= k.mode === 'glide' ? tune.glideSteer : tune.airSteer
  if (k.mode === 'glide') rate *= 0.92 + 0.16 * (k.stats.glide - 0.88)
  if (gp.klass === 'dash' && k.driftOn && driveBrake[k.seat])
    rate *= 1 + tune.dashBrakeRadius
  let target = steer * rate
  if (k.driftOn && grounded) {
    const dir = k.driftDir || 1
    const into = steer * dir
    const inside = k.driftType === 'in'
    if (k.snapTicks > 0) target = dir * tune.snapYaw + steer * rate * 0.35
    else if (inside) {
      const hold = into > 0.2 ? 1 : into < -0.2 ? 0.55 : 0.82
      target = dir * (0.78 + 0.28 * Math.max(0, into)) * rate * hold
    } else {
      const hold = into > 0.2 ? 1 : into < -0.2 ? 0.38 : 0.7
      target = dir * (0.62 + 0.38 * Math.max(0, into)) * rate * hold
    }
  }
  k.yawRate += (target - k.yawRate) * tune.yawEase
  k.yaw = wrapPi(k.yaw + k.yawRate * DT)
}

function applyGrip(k: GpKart, gp: GpState, hit: GpHit) {
  const grip = gripOf(k, gp, hit)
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

const wallSection = {
  left: 0,
  right: 0,
  leftShoulder: 0,
  rightShoulder: 0,
  wallL: 'rail' as GpWall,
  wallR: 'rail' as GpWall,
}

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
  // Include the outside wheels when a kart yaws or drifts across the lane.
  // Test the narrower end of each axle span at the bridge and culvert tapers.
  const scale =
    (KART_SCALE[k.seat] ?? 1) * (k.shrinkTicks > 0 ? tune.shrinkScale : 1)
  const angle = k.yaw + (k.driftOn ? k.driftAngle : 0) - sm.yaw
  const across = Math.abs(Math.sin(angle))
  const along = Math.abs(Math.cos(angle))
  const r = Math.max(
    kartRadius(k, tune),
    scale * (0.98 * along + 1.04 * across),
  )
  if (hit.lateral < leftB + 4 || hit.lateral > rightB - 4) {
    const span = scale * (0.7 * along + 0.74 * across)
    for (let end = -1; end <= 1; end += 2) {
      const section = corridor(track, hit.s + span * end, wallSection)
      if (section.wallL === 'rail' || section.wallL === 'cliff')
        leftB = Math.max(leftB, section.left)
      if (section.wallR === 'rail' || section.wallR === 'cliff')
        rightB = Math.min(rightB, section.right)
    }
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
  k.x += -sm.nx * push
  k.z += -sm.nz * push
  k.y += -sm.ny * push
  const tx = sm.tx
  const tz = sm.tz
  const rx = -sm.nx
  const rz = -sm.nz
  let vAlong = k.vx * tx + k.vz * tz
  let vLat = k.vx * rx + k.vz * rz
  const closing = side < 0 ? -vLat : vLat
  const speed = speedXZ(k)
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
    vAlong *= 1 - loss
    vAlong *= tune.wallSlideKeep + (1 - tune.wallSlideKeep) * (1 - impact)
    k.vx = tx * vAlong + rx * vLat
    k.vz = tz * vAlong + rz * vLat
    const want = vAlong >= -0.4 ? sm.yaw : wrapPi(sm.yaw + Math.PI)
    k.yaw = wrapPi(
      k.yaw + wrapPi(want - k.yaw) * tune.wallAlign * (0.4 + 0.6 * impact),
    )
    if (closing > 6) {
      k.driftOn = false
      k.driftCharge = 0
      k.driftTier = 0
      k.snapTicks = 0
    }
    if (closing > 4) pushEvent(gp, tick, 'wall', k.seat, closing)
    else if (closing > 1.15) pushEvent(gp, tick, 'scrape', k.seat, closing)
  } else if ((side < 0 && vLat < 0) || (side > 0 && vLat > 0)) {
    vLat = 0
    k.vx = tx * vAlong + rx * vLat
    k.vz = tz * vAlong + rz * vLat
  }
  if (speedXZ(k) < 2.4 && driveGas[k.seat] && k.mode !== 'spin') {
    const dir = vAlong >= -0.2 ? 1 : -1
    const slide = Math.max(Math.abs(vAlong), 5.8)
    k.vx = tx * dir * slide
    k.vz = tz * dir * slide
    const want = dir > 0 ? sm.yaw : wrapPi(sm.yaw + Math.PI)
    k.yaw = wrapPi(k.yaw + wrapPi(want - k.yaw) * 0.35)
  }
  hit.lateral = bound
  if (!countPin) return
  if (speedXZ(k) < 1) k.wallPin = n0(k.wallPin) + 1
  else k.wallPin = 0
}

function inWaterVolume(track: GpTrack, k: GpKart, hit: GpHit, tune: GpTune) {
  const surface = tune.waterSurface
  for (let i = 0; i < track.water.length; i++) {
    const w = track.water[i]
    if (hit.s >= w.s0 && hit.s <= w.s1 && k.y >= w.yMin && k.y <= w.yMax)
      return true
  }
  if (
    (hit.sample.zones & GP_ZONE.water) !== 0 &&
    hit.sample.surface === 'water'
  )
    return k.y < hit.y + 2.4
  // Stay wet through the mill-pond climb until the kart actually clears the surface.
  if (hit.s >= 788 && hit.s <= 932 && k.y <= surface + 0.04 && k.y >= -5.4)
    return true
  return false
}

function fallDrop(track: GpTrack, hit: GpHit, tune: GpTune) {
  for (let i = 0; i < track.falls.length; i++) {
    const f = track.falls[i]
    if (hit.s >= f.s0 && hit.s <= f.s1) return f.drop
  }
  if ((hit.sample.zones & GP_ZONE.fall) !== 0) return tune.fallDrop
  return 0
}

function tryLaunch(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
) {
  const tune = gp.tune
  for (let i = 0; i < track.ramps.length; i++) {
    const ramp = track.ramps[i]
    if (hit.s >= ramp.s && hit.s <= ramp.s + ramp.length) {
      const lip = hit.s >= ramp.s + ramp.length - 2.4
      if (lip && k.mode === 'ground') {
        k.vy = Math.max(k.vy, ramp.vy || tune.rampVy)
        k.mode = 'air'
        k.airTicks = 0
        k.hopTicks = 0
        k.groundedTicks = 0
        k.trickWindow = tune.trickWindow
        k.launched = 1
        pushEvent(gp, tick, 'hop', k.seat, k.vy)
      }
    }
  }
  for (let i = 0; i < track.glide.length; i++) {
    const g = track.glide[i]
    if (
      hit.s >= g.s - 2 &&
      hit.s <= g.s + 16 &&
      k.mode !== 'glide' &&
      k.mode !== 'rescue'
    ) {
      k.vy = Math.max(k.vy, tune.glidePopVy)
      k.mode = 'glide'
      k.airTicks = 0
      k.hopTicks = 0
      k.groundedTicks = 0
      k.trickWindow = tune.trickWindow
      k.launched = 2
      pushEvent(gp, tick, 'glideOn', k.seat, k.vy)
    }
  }
}

function applyGlide(track: GpTrack, gp: GpState, k: GpKart, hit: GpHit) {
  const tune = gp.tune
  const pitch = drivePitch[k.seat]
  const quality = Math.max(0.7, k.stats.glide)
  const v = speedXZ(k)
  const fx = fwdX(k.yaw)
  const fz = fwdZ(k.yaw)
  if (pitch > 0.4) {
    k.vx = fx * v * (1 - 0.12 * DT * 8)
    k.vz = fz * v * (1 - 0.12 * DT * 8)
  } else if (pitch < -0.4) {
    const nv = v + Math.max(0, k.stats.speed * 1.28 - v) * 1.6 * DT
    k.vx = fx * nv
    k.vz = fz * nv
  }
  for (let i = 0; i < track.rings.length; i++) {
    const ring = track.rings[i]
    const ds = hit.s - ring.s
    const dl = hit.lateral - ring.lateral
    const dy = k.y - ring.y
    const rad = ring.radius
    if (
      ds * ds + dl * dl + dy * dy <= rad * rad &&
      (n0(k.ringMask) & (1 << i)) === 0
    ) {
      k.ringMask = n0(k.ringMask) | (1 << i)
      applyBoost(
        k,
        Math.round(tune.ringBoostSec * HZ),
        tune.ringBoostMul,
        BOOST_RING,
      )
    }
  }
  const ribbon = hit.y
  let hover = tune.glideHover / quality
  if (pitch > 0.4) hover += 1.05 * tune.glideClimb
  else if (pitch < -0.4) hover -= 0.72 * tune.glideDive
  // Ease down onto the far bank instead of snapping the last metre in a tick.
  const touchdown = Math.min(1, Math.max(0, (hit.s - 748) / 15))
  hover *= 1 - touchdown
  const target = ribbon + hover
  const slopeVy = hit.sample.ty * Math.max(8, v)
  const popTicks = Math.max(6, Math.round(tune.glidePopTicks))
  if (k.airTicks < popTicks) {
    k.vy -= tune.glideGravity * 0.7 * DT
  } else {
    let wantVy = slopeVy - 0.28 * tune.glideSink
    if (pitch > 0.4) wantVy += 1.15 * tune.glideClimb * (1 - touchdown)
    else if (pitch < -0.4) wantVy -= 1.55 * tune.glideDive * (1 - touchdown)
    wantVy += (target - k.y) * tune.glideFollow
    for (let i = 0; i < track.updrafts.length; i++) {
      const u = track.updrafts[i]
      const ds = hit.s - u.s
      const dl = hit.lateral - u.lateral
      if (ds * ds + dl * dl <= u.radius * u.radius)
        wantVy += (u.lift || tune.updraftLift) * 0.18
    }
    if (pitch <= 0.4 && k.y > ribbon + 0.45) wantVy = Math.min(wantVy, slopeVy)
    if (pitch <= 0.4 && wantVy > 0.08) wantVy = 0.08
    if (k.y < ribbon - 0.15) wantVy = Math.max(wantVy, 0.8)
    k.vy += (wantVy - k.vy) * Math.min(1, 9 * DT)
  }
  if (k.vy > 3.6) k.vy = 3.6
  if (k.vy < -8.2) k.vy = -8.2
  k.pitch +=
    ((pitch > 0.4 ? 0.16 : pitch < -0.4 ? -0.2 : -0.04) - k.pitch) * 0.18
  k.roll += (-k.yawRate * 0.28 - k.roll) * 0.16
}

function landKart(
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
  glide: boolean,
) {
  const gh = hit.y
  k.y = gh
  if (glide) {
    const v = speedXZ(k) * 0.92
    const fx = fwdX(k.yaw)
    const fz = fwdZ(k.yaw)
    k.vx = fx * v
    k.vz = fz * v
    pushEvent(gp, tick, 'glideOff', k.seat)
  }
  k.vy = hit.sample.ty * speedXZ(k)
  k.mode = 'ground'
  k.airTicks = 0
  k.hopTicks = 0
  k.groundedTicks = 1
  k.hopCool = gp.tune.hopCooldown
  k.launched = 0
  pushEvent(gp, tick, 'land', k.seat, glide ? 1 : 0)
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
  if (k.invulnTicks > 0) k.invulnTicks--
  if (k.shockTicks > 0) k.shockTicks--
  if (k.starTicks > 0) k.starTicks--
  if (k.shrinkTicks > 0) k.shrinkTicks--
  if (k.boostTicks > 0) {
    k.boostTicks--
    if (k.boostTicks <= 0) {
      k.boostTicks = 0
      k.boostMul = 1
      k.boostSrc = 0
    }
  }
  if (driveBrake[k.seat] && k.boostSrc !== BOOST_STAR && k.mode !== 'bullet')
    cancelBoost(k)
  if (n0(k.hopCool) > 0) k.hopCool = n0(k.hopCool) - 1

  let hit = projectKart(track, k)
  const waterNow = inWaterVolume(track, k, hit, tune)
  if (waterNow !== k.inWater) {
    pushEvent(gp, tick, waterNow ? 'waterIn' : 'waterOut', k.seat)
    k.inWater = waterNow
    if (
      !waterNow &&
      k.mode === 'ground' &&
      k.y > tune.waterSurface - 0.55 &&
      k.vy > -0.4
    ) {
      k.vy = Math.max(k.vy, tune.waterExitVy)
      k.mode = 'air'
      k.airTicks = 0
      k.groundedTicks = 0
      k.hopTicks = 0
    }
  }
  k.surface = k.inWater
    ? 'water'
    : onRoadSurface(hit)
      ? hit.sample.surface
      : 'grass'

  if (k.mode === 'spin') {
    k.spinLeft = n0(k.spinLeft) - 1
    k.yaw = wrapPi(k.yaw + 9 * DT)
    k.vx *= 0.96
    k.vz *= 0.96
    if (n0(k.spinLeft) <= 0) k.mode = k.groundedTicks > 0 ? 'ground' : 'air'
  } else if (k.mode === 'squash') {
    k.squashLeft = n0(k.squashLeft) - 1
    k.vx *= 0.9
    k.vz *= 0.9
    if (n0(k.squashLeft) <= 0) k.mode = 'ground'
  }

  const controllable =
    k.mode !== 'spin' && k.mode !== 'squash' && k.rocket !== 1
  const rawSteer = controllable ? driveSteer[k.seat] : 0
  const gas = controllable ? driveGas[k.seat] : false
  const brake = controllable ? driveBrake[k.seat] : false
  const steer = shapeSteer(k, rawSteer, tune)
  raceKart.turn += (steer - raceKart.turn) * 0.28

  const grounded = k.mode === 'ground'
  if (k.mode !== 'spin' && k.mode !== 'squash')
    applySteer(k, gp, k.driftOn ? rawSteer : steer, grounded)
  if (grounded || k.mode === 'glide')
    applyEngine(k, gp, hit, gas, grounded && brake)
  else if (k.mode === 'air') {
    const v = speedXZ(k)
    if (gas && v < vmaxOf(k, gp, hit)) {
      const fx = fwdX(k.yaw)
      const fz = fwdZ(k.yaw)
      k.vx += fx * 4 * DT
      k.vz += fz * 4 * DT
    }
  }
  if (grounded) applyGrip(k, gp, hit)
  else if (k.mode === 'glide') applyGrip(k, gp, hit)

  k.x += k.vx * DT
  k.z += k.vz * DT

  hit = projectKart(track, k)
  const gh = groundHeight(track, hit)
  const gap = airGap(hit)
  const drop = fallDrop(track, hit, tune)

  if (k.mode === 'glide') {
    applyGlide(track, gp, k, hit)
    k.y += k.vy * DT
    k.airTicks++
    tryLaunch(track, gp, k, hit, tick)
    const landing =
      hit.s >= 760 &&
      hit.s <= 804 &&
      (hit.sample.zones & GP_ZONE.fall) === 0 &&
      k.y <= gh + 0.14 &&
      k.y >= gh - 1.8
    if (landing) landKart(gp, k, hit, tick, true)
    else if (k.y < gh - (drop || tune.fallDrop) || hit.s > 812 || k.y < -4)
      startRescue(gp, k, tick)
  } else if (k.mode === 'air' || k.mode === 'spin') {
    const g = k.inWater ? tune.gravity * tune.waterGravity : tune.gravity
    k.vy -= g * DT
    k.y += k.vy * DT
    k.airTicks++
    if (k.hopTicks > 0) k.hopTicks++
    hit = projectKart(track, k)
    tryLaunch(track, gp, k, hit, tick)
    if ((k.mode as string) === 'glide') {
      applyGlide(track, gp, k, hit)
    } else {
      const gh2 = groundHeight(track, hit)
      const near = k.y <= gh2 + 0.08 && k.y >= gh2 - 0.45 && k.vy <= 0.6
      if (!airGap(hit) && near) {
        landKart(gp, k, hit, tick, false)
      } else if (k.y < gh2 - tune.fallDrop) startRescue(gp, k, tick)
    }
  } else {
    k.y = gh
    k.vy = hit.sample.ty * speedXZ(k)
    k.groundedTicks++
    k.airTicks = 0
    k.hopTicks = 0
    tryLaunch(track, gp, k, hit, tick)
    if (k.mode === 'ground') {
      const nx = k.x + k.vx * DT
      const nz = k.z + k.vz * DT
      const nh = project(
        track,
        nx,
        k.y,
        nz,
        k.projI,
        hit.level,
        nextHits[k.seat] ?? (nextHits[k.seat] = blankHit()),
      )
      const ghN = groundHeight(track, nh)
      const rise = ghN - gh
      if (!airGap(nh) && k.vy > 0.8 && rise < k.vy * DT - 0.04) {
        k.mode = 'air'
        k.groundedTicks = 0
        k.trickWindow = tune.trickWindow
      }
    }
    if (gap && k.mode === 'ground') {
      tryLaunch(track, gp, k, hit, tick)
      if ((k.mode as string) !== 'glide') {
        k.mode = 'air'
        k.groundedTicks = 0
      }
    }
  }

  hit = projectKart(track, k)
  if (k.mode !== 'glide' && (k.mode as string) !== 'rescue')
    applyWalls(track, gp, k, hit, tick)
  hit = projectKart(track, k)
  if (k.mode === 'ground') {
    k.pitch += (hit.sample.pitch - k.pitch) * 0.22
    if (!k.driftOn) {
      const wantRoll = hit.sample.bank + k.yawRate * 0.1
      k.roll += (wantRoll - k.roll) * 0.18
    }
  }

  const gh3 = groundHeight(track, hit)
  if (
    (k.mode as string) !== 'rescue' &&
    k.mode !== 'glide' &&
    k.y < gh3 - tune.fallDrop
  )
    startRescue(gp, k, tick)

  const off = !onRoadSurface(hit) && !k.inWater
  const along = k.vx * hit.sample.tx + k.vz * hit.sample.tz
  if (along < -1.5) k.wrongWayTicks++
  else k.wrongWayTicks = 0
  if (k.wrongWayTicks === tune.wrongWayTicks)
    pushEvent(gp, tick, 'wrongWay', k.seat)
  if (k.wrongWayTicks > 0 && off) k.offWrong = n0(k.offWrong) + 1
  else k.offWrong = 0
  if (n0(k.offWrong) >= 90 || n0(k.wallPin) >= 150) startRescue(gp, k, tick)

  if (
    k.mode === 'ground' &&
    onRoadSurface(hit) &&
    k.wrongWayTicks === 0 &&
    !gap
  ) {
    k.lastSafeS = hit.s
    k.lastSafeX = hit.lateral
    k.lastSafeYaw = hit.sample.yaw
    k.lastSafeI = hit.i
  }

  if (k.trickWindow > 0) k.trickWindow--
  if (!Number.isFinite(k.x + k.y + k.z + k.vx + k.vy + k.vz + k.yaw)) {
    startRescue(gp, k, tick)
  }
}

export function hopReady(k: GpKart) {
  return n0(k.hopCool) <= 0 && k.mode === 'ground'
}

export function beginHop(gp: GpState, k: GpKart, tick: number) {
  const tune = gp.tune
  const hop = tune.hopVy * (k.inWater ? tune.waterHop : 1)
  k.vy = hop
  k.hopVy = hop
  k.mode = 'air'
  k.hopTicks = 1
  k.airTicks = 0
  k.groundedTicks = 0
  k.y += hop * DT
  pushEvent(gp, tick, 'hop', k.seat, hop)
}

const BUMP_CLOSING = 1.5

export function resolveContacts(gp: GpState, tick: number, parked?: boolean[]) {
  const tune = gp.tune
  const karts = gp.karts
  for (let i = 0; i < karts.length; i++) {
    const a = karts[i]
    if (a.mode === 'rescue' || parked?.[a.seat]) continue
    for (let j = i + 1; j < karts.length; j++) {
      const b = karts[j]
      if (b.mode === 'rescue' || parked?.[b.seat]) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dz = b.z - a.z
      if (dy > 1.7 || dy < -1.7) continue
      const dist = Math.hypot(dx, dz) || 1e-6
      const ra = kartRadius(a, tune)
      const rb = kartRadius(b, tune)
      if (dist >= ra + rb) continue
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
      if (a.shrinkTicks > 0 && b.shrinkTicks <= 0) startSquash(gp, a, tick)
      if (b.shrinkTicks > 0 && a.shrinkTicks <= 0) startSquash(gp, b, tick)
      // Resting side-by-side overlap re-resolves every tick; only a real
      // impact may play the bump cue.
      if (closing < -BUMP_CLOSING) pushEvent(gp, tick, 'bump', a.seat, b.seat)
    }
  }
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
      const dx = o.x - k.x
      const dz = o.z - k.z
      const dist = Math.hypot(dx, dz)
      if (dist < 4.5 || dist > 13) continue
      const ahead = dx * fx + dz * fz
      if (ahead < 4.5) continue
      const lat = Math.abs(dx * rightX(k.yaw) + dz * rightZ(k.yaw))
      if (lat > 2.2) continue
      const dyaw = Math.abs(wrapPi(o.yaw - k.yaw))
      if (dyaw > (18 * Math.PI) / 180) continue
      inCone = true
      break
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
}

export function poseHazards(track: GpTrack, gp: GpState, tick: number) {
  hazardSlow[0] = hazardSlow[1] = hazardSlow[2] = hazardSlow[3] = 1
  const on = gp.hazards !== false && gp.school !== true
  const poseBuf = hazardPoseLap(track, tick, on, gp.leaderLap || 1, gp.klass)
  if (!on) return poseBuf
  for (let i = 0; i < gp.karts.length; i++) {
    const k = gp.karts[i]
    if (k.mode === 'rescue') continue
    const r = kartRadius(k, gp.tune)
    for (let h = 0; h < poseBuf.length; h++) {
      const p = poseBuf[h]
      if (p.kind === 'curtain' && p.active && hazardHit(p, k.x, k.z, r))
        hazardSlow[k.seat] = Math.min(hazardSlow[k.seat], 0.9)
    }
  }
  return poseBuf
}

export function resolveHazards(
  poseBuf: GpHazardPose[],
  gp: GpState,
  tick: number,
  parked: boolean[],
) {
  if (gp.hazards === false || gp.school) return
  const tune = gp.tune
  for (let i = 0; i < gp.karts.length; i++) {
    const k = gp.karts[i]
    if (k.mode === 'rescue' || parked?.[k.seat]) continue
    const r = kartRadius(k, tune)
    for (let h = 0; h < poseBuf.length; h++) {
      const p = poseBuf[h]
      if (!p.active) continue
      if (p.kind === 'curtain' || p.kind === 'drone' || p.kind === 'eagle')
        continue
      if (!p.radius) p.radius = HAZARD_R[p.kind]
      const contact = hazardContact(p, k.x, k.z, r)
      if (!contact.hit) continue
      const solid = !!SOLID_HAZARD[p.kind]
      if (solid) {
        k.x += contact.nx * (contact.overlap + 0.04)
        k.z += contact.nz * (contact.overlap + 0.04)
        const into = k.vx * contact.nx + k.vz * contact.nz
        if (into < 0) {
          k.vx -= contact.nx * into
          k.vz -= contact.nz * into
        }
      }
      if (k.invulnTicks > 0 || k.starTicks > 0) continue
      pushEvent(gp, tick, 'crash', k.seat, contact.overlap)
      if (p.kind === 'train' || p.kind === 'bigfoot') {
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
    let ds = hit.s - p.s
    const lap = track.lapLength
    if (ds > lap * 0.5) ds -= lap
    if (ds < -lap * 0.5) ds += lap
    if (
      Math.abs(ds) <= p.halfL &&
      Math.abs(hit.lateral - p.lateral) <= p.halfW
    ) {
      applyBoost(
        k,
        Math.round(gp.tune.padBoostSec * HZ),
        gp.tune.padBoostMul,
        BOOST_PAD,
      )
      pushEvent(gp, tick, 'pad', k.seat, i)
    }
  }
}
