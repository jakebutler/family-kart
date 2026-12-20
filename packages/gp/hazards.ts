import { at, corridor, type GpAtPose, type GpCorridor } from './track'
import type { GpClass, GpHazardDef, GpHazardPose, GpTrack } from './types'

export type GpHazardEffect = {
  spin: boolean
  slow: number
  bump: boolean
  stumble: number
}

export const HAZARD_GRACE_TICKS = 480
export const HAZARD_HZ = 60

type HazardCache = {
  poses: GpHazardPose[]
  left: Float64Array
  right: Float64Array
  half: Float64Array
}

const poseCache = new WeakMap<GpTrack, HazardCache>()

const EFFECT: { [K in GpHazardDef['kind']]: GpHazardEffect } = {
  train: { spin: true, slow: 0, bump: false, stumble: 0 },
  ranger: { spin: false, slow: 0.12, bump: true, stumble: 0 },
  log: { spin: false, slow: 0.2, bump: true, stumble: 0.45 },
  pinecone: { spin: false, slow: 0.08, bump: true, stumble: 0.25 },
  curtain: { spin: false, slow: 0, bump: false, stumble: 0 },
  elk: { spin: false, slow: 0, bump: true, stumble: 0.7 },
  eagle: { spin: false, slow: 0, bump: false, stumble: 0 },
  salmon: { spin: false, slow: 0, bump: true, stumble: 0.35 },
  bigfoot: { spin: true, slow: 0, bump: false, stumble: 0 },
  flume: { spin: false, slow: 0.2, bump: true, stumble: 0.45 },
  drone: { spin: false, slow: 0, bump: false, stumble: 0 },
}

const WATERFALL_SLOW: GpHazardEffect = {
  spin: false,
  slow: 0.1,
  bump: false,
  stumble: 0,
}

const win = { cue: false, active: false, cueStart: 0, activeStart: 0 }

const atScratch: GpAtPose = {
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

const corridorScratch: GpCorridor = {
  left: 0,
  right: 0,
  leftShoulder: 0,
  rightShoulder: 0,
  wallL: 'rail',
  wallR: 'rail',
}

let curLeft = 0
let curRight = 0
let curHalf = 0

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

function wrapTick(tick: number, period: number) {
  const p = period > 0 ? period : 1
  return ((tick % p) + p) % p
}

function blankPose(def: GpHazardDef): GpHazardPose {
  return {
    id: def.id,
    kind: def.kind,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    active: false,
    cue: false,
    phase: 0,
    radius: 1,
    halfLength: 0,
  }
}

function cacheFor(track: GpTrack) {
  let cache = poseCache.get(track)
  const n = track.hazards.length
  if (!cache || cache.poses.length !== n) {
    const poses = new Array<GpHazardPose>(n)
    const left = new Float64Array(n)
    const right = new Float64Array(n)
    const half = new Float64Array(n)
    for (let i = 0; i < n; i++) {
      poses[i] = blankPose(track.hazards[i])
      const c = corridor(track, track.hazards[i].s, corridorScratch)
      left[i] = c.left
      right[i] = c.right
      const hl = -c.left
      half[i] = hl > c.right ? hl : c.right
    }
    cache = { poses, left, right, half }
    poseCache.set(track, cache)
  }
  return cache
}

function place(
  track: GpTrack,
  s: number,
  lateral: number,
  pose: GpHazardPose,
  yOff = 0,
) {
  const p = at(track, s, lateral, atScratch)
  pose.x = p.x
  pose.y = p.y + yOff
  pose.z = p.z
  pose.yaw = p.yaw
  return p
}

function parkLat(side: number, extra: number) {
  return side < 0 ? curLeft - extra : curRight + extra
}

function picnicOf(klass: GpClass | undefined) {
  return klass === 'picnic'
}

function lapOf(leaderLap: number) {
  if (leaderLap < 1) return 1
  if (leaderLap > 3) return 3
  return leaderLap | 0
}

function cueScale(picnic: boolean, ticks: number) {
  return picnic ? Math.round(ticks * 1.5) : ticks
}

function windowOf(
  phaseTick: number,
  period: number,
  cueTicks: number,
  activeTicks: number,
) {
  win.activeStart = period - activeTicks
  win.cueStart = win.activeStart - cueTicks
  win.cue = phaseTick >= win.cueStart && phaseTick < win.activeStart
  win.active = phaseTick >= win.activeStart
}

function restFlags(pose: GpHazardPose, hazardsOn: boolean, tick: number) {
  if (!hazardsOn) {
    pose.active = false
    pose.cue = false
    return
  }
  if (tick < HAZARD_GRACE_TICKS) {
    if (pose.active) pose.cue = true
    pose.active = false
  }
}

function trainCars(def: GpHazardDef, lap: number, picnic: boolean) {
  if (picnic) return def.a
  if (lap >= 3) return 6
  if (lap >= 2) return def.b
  return def.a
}

function fillTrain(
  track: GpTrack,
  def: GpHazardDef,
  tick: number,
  lap: number,
  picnic: boolean,
  hazardsOn: boolean,
  pose: GpHazardPose,
) {
  const period = def.periodTicks
  const phaseTick = wrapTick(tick, period)
  pose.phase = phaseTick / period
  const cars = trainCars(def, lap, picnic)
  const carLen = def.c > 0 ? def.c : 8
  pose.halfLength = Math.max((cars * carLen) / 2, curHalf + 1.2)
  pose.radius = 1.55
  const cueTicks = picnic ? 360 : 240
  const activeTicks = 210 + (cars - 3) * 36
  windowOf(phaseTick, period, cueTicks, activeTicks)
  const park = parkLat(-1, pose.halfLength + 2.4)
  let lat = park
  pose.trainOffset = 0
  pose.gateClosure = 0
  if (win.cue) {
    const u = clamp01((phaseTick - win.cueStart) / cueTicks)
    pose.gateClosure = clamp01(1 - (win.activeStart - phaseTick) / 60)
    // The warning is non-solid. Keep the locomotive clear of the shoulder.
    lat = park + 2 * u
  } else if (win.active) {
    // The lowered gates protect the entire crossing until the last car clears it.
    // Move the consist independently of that fixed, full-width collider.
    lat = 0
    pose.gateClosure = 1
    const u = (phaseTick - win.activeStart) / (activeTicks - 1)
    pose.trainOffset = (park + 2) * (1 - 2 * u)
  }
  const p = place(track, def.s, lat, pose)
  pose.yaw = p.yaw + Math.PI / 2
  pose.cue = win.cue
  pose.active = win.active
  restFlags(pose, hazardsOn, tick)
}

function fillRanger(
  track: GpTrack,
  def: GpHazardDef,
  tick: number,
  hazardsOn: boolean,
  pose: GpHazardPose,
  train: GpHazardPose | undefined,
) {
  const period = def.periodTicks
  pose.phase = wrapTick(tick, period) / period
  pose.radius = 0.7
  pose.halfLength = 0
  const lat = def.b !== 0 ? def.b : parkLat(-1, 0.4)
  place(track, def.s, lat, pose)
  pose.cue = !!train && train.cue
  pose.active = !!train && train.active
  restFlags(pose, hazardsOn, tick)
}

function fillLogLike(
  track: GpTrack,
  def: GpHazardDef,
  tick: number,
  lap: number,
  picnic: boolean,
  hazardsOn: boolean,
  pose: GpHazardPose,
  flume: boolean,
) {
  const period = def.periodTicks
  const phaseTick = wrapTick(tick, period)
  pose.phase = phaseTick / period
  const radius = flume ? 1.1 : def.c > 0 ? def.c : 1.1
  pose.radius = radius
  pose.halfLength = 1.7
  const speed = picnic ? 7 : flume ? 8 : def.b > 0 ? def.b : 9
  const cueTicks = cueScale(picnic, flume ? 60 : 72)
  const span = curHalf * 2 + 4
  const activeTicks = Math.max(90, Math.round((span / speed) * HAZARD_HZ))
  windowOf(phaseTick, period, cueTicks, activeTicks)
  const park = parkLat(-1, radius + 0.8)
  const far = parkLat(1, radius + 0.8)
  let lat = park
  if (win.active) {
    const u = clamp01((phaseTick - win.activeStart) / activeTicks)
    lat = park + (far - park) * u
  }
  const count = picnic ? 1 : lap >= 3 && !flume ? 3 : def.a > 0 ? def.a : 1
  const stagger = count > 1 ? ((count - 1) * 0.35) / Math.max(span, 1) : 0
  if (win.active && stagger > 0) lat -= (far - park) * stagger * 0.15
  place(track, def.s, lat, pose)
  pose.cue = win.cue
  pose.active = win.active
  restFlags(pose, hazardsOn, tick)
}

function fillPinecone(
  track: GpTrack,
  def: GpHazardDef,
  tick: number,
  picnic: boolean,
  hazardsOn: boolean,
  pose: GpHazardPose,
) {
  const period = def.periodTicks
  const phaseTick = wrapTick(tick, period)
  pose.phase = phaseTick / period
  pose.radius = 0.42
  pose.halfLength = 0
  const cueTicks = cueScale(picnic, 36)
  const activeTicks = 28
  windowOf(phaseTick, period, cueTicks, activeTicks)
  const s0 = def.s
  const s1 = def.c > s0 ? def.c : s0 + 110
  const u = phaseTick / period
  const s =
    s0 + (s1 - s0) * (0.15 + 0.7 * (0.5 - 0.5 * Math.cos(u * Math.PI * 2)))
  const lat = Math.sin(u * Math.PI * 2 + def.id) * 2.4
  let yOff = 6.5
  if (win.cue) yOff = 6.5 - 2.2 * clamp01((phaseTick - win.cueStart) / cueTicks)
  if (win.active) {
    const drop = clamp01((phaseTick - win.activeStart) / activeTicks)
    yOff = 4.3 * (1 - drop)
  }
  place(track, s, lat, pose, yOff)
  pose.cue = win.cue
  pose.active = win.active
  restFlags(pose, hazardsOn, tick)
}

function fillCurtain(
  track: GpTrack,
  def: GpHazardDef,
  tick: number,
  lap: number,
  picnic: boolean,
  hazardsOn: boolean,
  pose: GpHazardPose,
) {
  const waterfall = def.periodTicks <= 1 || def.s >= 780
  pose.radius = 1.6
  pose.halfLength = curHalf + 0.4
  if (waterfall) {
    pose.phase = 0
    const p = place(track, def.s, 0, pose)
    pose.yaw = p.yaw + Math.PI / 2
    pose.cue = false
    pose.active = true
    restFlags(pose, hazardsOn, tick)
    return
  }
  const period = def.periodTicks
  const phaseTick = wrapTick(tick, period)
  pose.phase = phaseTick / period
  const startLap = picnic ? 3 : def.a > 0 ? def.a : 2
  const cueTicks = cueScale(picnic, 60)
  const pulse = Math.round((def.b > 0 ? def.b : 2.5) * HAZARD_HZ)
  const activeTicks = Math.min(
    period - cueTicks,
    Math.max(60, pulse - cueTicks),
  )
  windowOf(phaseTick, period, cueTicks, activeTicks)
  const p = place(track, def.s, 0, pose)
  pose.yaw = p.yaw + Math.PI / 2
  const live = lap >= startLap
  pose.cue = live && win.cue
  pose.active = live && win.active
  restFlags(pose, hazardsOn, tick)
}

function fillElk(
  track: GpTrack,
  def: GpHazardDef,
  tick: number,
  lap: number,
  picnic: boolean,
  hazardsOn: boolean,
  pose: GpHazardPose,
) {
  const period = def.periodTicks
  const phaseTick = wrapTick(tick, period)
  pose.phase = phaseTick / period
  const count = picnic ? 2 : lap >= 3 ? 4 : def.a > 0 ? def.a : 3
  pose.radius = 1.15 + count * 0.42
  pose.halfLength = 0.8
  const cueTicks = picnic
    ? 300
    : Math.round((def.c > 0 ? def.c : 3.5) * HAZARD_HZ)
  const activeTicks = Math.round((def.b > 0 ? def.b : 4.5) * HAZARD_HZ)
  windowOf(phaseTick, period, cueTicks, activeTicks)
  const park = parkLat(-1, 1.6)
  const far = parkLat(1, 1.6)
  let lat = park
  if (win.active) {
    const u = clamp01((phaseTick - win.activeStart) / activeTicks)
    lat = park + (far - park) * u
  }
  place(track, def.s, lat, pose)
  pose.cue = win.cue
  pose.active = win.active
  restFlags(pose, hazardsOn, tick)
}

function fillEagle(
  track: GpTrack,
  def: GpHazardDef,
  tick: number,
  picnic: boolean,
  hazardsOn: boolean,
  pose: GpHazardPose,
) {
  const period = def.periodTicks
  const phaseTick = wrapTick(tick, period)
  pose.phase = phaseTick / period
  pose.radius = 1.1
  pose.halfLength = 0
  const orbit = (tick / period) * Math.PI * 2
  const lat = Math.sin(orbit) * 7.5
  const s = def.s + Math.cos(orbit) * 10
  const height = 8 + Math.sin(orbit * 2) * 1.2
  const cueTicks = cueScale(
    picnic,
    Math.round((def.b > 0 ? def.b : 1.4) * HAZARD_HZ),
  )
  const activeTicks = 42
  windowOf(phaseTick, period, cueTicks, activeTicks)
  const earliest = Math.round((def.a > 0 ? def.a : 8) * HAZARD_HZ)
  let yOff = height
  let stoopLat = lat
  if (!picnic && tick >= earliest && win.cue) {
    yOff = height - 1.4 * clamp01((phaseTick - win.cueStart) / cueTicks)
  }
  if (!picnic && tick >= earliest && win.active) {
    const u = clamp01((phaseTick - win.activeStart) / activeTicks)
    yOff = 6.6 - 5.4 * Math.sin(u * Math.PI)
    stoopLat = lat * (1 - u)
  }
  place(track, s, stoopLat, pose, yOff)
  pose.cue = !picnic && tick >= earliest && win.cue
  pose.active = !picnic && tick >= earliest && win.active
  restFlags(pose, hazardsOn, tick)
}

function fillSalmon(
  track: GpTrack,
  def: GpHazardDef,
  tick: number,
  picnic: boolean,
  hazardsOn: boolean,
  pose: GpHazardPose,
) {
  const period = picnic ? Math.round(def.periodTicks * 1.25) : def.periodTicks
  const phaseTick = wrapTick(tick, period)
  pose.phase = phaseTick / period
  const count = picnic ? 4 : def.a > 0 ? def.a : 6
  pose.radius = 0.55 + count * 0.06
  pose.halfLength = 0.7
  const cueTicks = cueScale(picnic, 24)
  const activeTicks = picnic ? 36 : 30
  windowOf(phaseTick, period, cueTicks, activeTicks)
  const s0 = def.b > 0 ? def.b : def.s
  const s1 = def.c > s0 ? def.c : s0 + 80
  const u = phaseTick / period
  const s = s0 + (s1 - s0) * (0.5 - 0.5 * Math.cos(u * Math.PI * 2))
  const lat = Math.sin(u * Math.PI * 4 + def.id) * 2.2
  let yOff = 0.15
  if (win.cue)
    yOff = 0.15 + 0.25 * clamp01((phaseTick - win.cueStart) / cueTicks)
  if (win.active) {
    const leap = clamp01((phaseTick - win.activeStart) / activeTicks)
    yOff = 0.4 + 1.35 * Math.sin(leap * Math.PI)
  }
  place(track, s, lat, pose, yOff)
  pose.cue = win.cue
  pose.active = win.active
  restFlags(pose, hazardsOn, tick)
}

function fillBigfoot(
  track: GpTrack,
  def: GpHazardDef,
  tick: number,
  lap: number,
  picnic: boolean,
  hazardsOn: boolean,
  pose: GpHazardPose,
) {
  const period = def.periodTicks
  const phaseTick = wrapTick(tick, period)
  pose.phase = phaseTick / period
  pose.radius = 1.15
  pose.halfLength = 0.4
  const cueTicks = picnic
    ? 180
    : Math.round((def.b > 0 ? def.b : 2) * HAZARD_HZ)
  const stepSec = picnic ? 1.6 : def.a > 0 ? def.a : 2.4
  const activeTicks = Math.round(stepSec * HAZARD_HZ)
  windowOf(phaseTick, period, cueTicks, activeTicks)
  const park = parkLat(1, 1.8)
  const needLap = def.c > 0 ? def.c : 3
  let lat = park
  if (lap >= needLap && win.active) {
    const u = clamp01((phaseTick - win.activeStart) / activeTicks)
    const step = u < 0.28 ? u / 0.28 : u > 0.72 ? (1 - u) / 0.28 : 1
    lat = park + (1.2 - park) * step
  }
  place(track, def.s, lat, pose)
  pose.cue = win.cue
  pose.active = lap >= needLap && win.active
  restFlags(pose, hazardsOn, tick)
}

function fillDrone(
  track: GpTrack,
  def: GpHazardDef,
  hazardsOn: boolean,
  pose: GpHazardPose,
) {
  pose.phase = 0
  pose.radius = 0.6
  pose.halfLength = 0
  place(track, def.s, 0, pose, def.a > 0 ? def.a : 8)
  pose.cue = false
  pose.active = false
  if (!hazardsOn) {
    pose.cue = false
    pose.active = false
  }
}

function fillOne(
  track: GpTrack,
  def: GpHazardDef,
  tick: number,
  lap: number,
  picnic: boolean,
  hazardsOn: boolean,
  pose: GpHazardPose,
  poses: GpHazardPose[],
  index: number,
) {
  pose.id = def.id
  pose.kind = def.kind
  switch (def.kind) {
    case 'train':
      fillTrain(track, def, tick, lap, picnic, hazardsOn, pose)
      break
    case 'ranger': {
      let train: GpHazardPose | undefined
      for (let i = 0; i < poses.length; i++)
        if (poses[i].kind === 'train' && i !== index) train = poses[i]
      fillRanger(track, def, tick, hazardsOn, pose, train)
      break
    }
    case 'log':
      fillLogLike(track, def, tick, lap, picnic, hazardsOn, pose, false)
      break
    case 'flume':
      fillLogLike(track, def, tick, lap, picnic, hazardsOn, pose, true)
      break
    case 'pinecone':
      fillPinecone(track, def, tick, picnic, hazardsOn, pose)
      break
    case 'curtain':
      fillCurtain(track, def, tick, lap, picnic, hazardsOn, pose)
      break
    case 'elk':
      fillElk(track, def, tick, lap, picnic, hazardsOn, pose)
      break
    case 'eagle':
      fillEagle(track, def, tick, picnic, hazardsOn, pose)
      break
    case 'salmon':
      fillSalmon(track, def, tick, picnic, hazardsOn, pose)
      break
    case 'bigfoot':
      fillBigfoot(track, def, tick, lap, picnic, hazardsOn, pose)
      break
    case 'drone':
      fillDrone(track, def, hazardsOn, pose)
      break
  }
}

export function hazardPoseLap(
  track: GpTrack,
  tick: number,
  hazardsOn: boolean,
  leaderLap: number,
  klass?: GpClass,
): GpHazardPose[] {
  const cache = cacheFor(track)
  const poses = cache.poses
  const lap = lapOf(leaderLap)
  const picnic = picnicOf(klass)
  const hazards = track.hazards
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < hazards.length; i++) {
      const train = hazards[i].kind === 'train'
      if (pass === 0 ? !train : train) continue
      curLeft = cache.left[i]
      curRight = cache.right[i]
      curHalf = cache.half[i]
      fillOne(
        track,
        hazards[i],
        tick,
        lap,
        picnic,
        hazardsOn,
        poses[i],
        poses,
        i,
      )
    }
  }
  return poses
}

export function hazardPose(
  track: GpTrack,
  tick: number,
  hazardsOn: boolean,
): GpHazardPose[] {
  return hazardPoseLap(track, tick, hazardsOn, 1)
}

export type GpHazardContact = {
  hit: boolean
  nx: number
  nz: number
  overlap: number
}

const contactScratch: GpHazardContact = {
  hit: false,
  nx: 0,
  nz: 1,
  overlap: 0,
}

export function hazardHit(
  pose: GpHazardPose,
  x: number,
  z: number,
  radius: number,
): boolean {
  if (!pose.active) return false
  const dx = x - pose.x
  const dz = z - pose.z
  const r = pose.radius + radius
  const half = pose.halfLength
  if (half <= 0) return dx * dx + dz * dz <= r * r
  const fx = Math.sin(pose.yaw)
  const fz = -Math.cos(pose.yaw)
  let along = dx * fx + dz * fz
  if (along > half) along = half
  else if (along < -half) along = -half
  const cx = pose.x + fx * along
  const cz = pose.z + fz * along
  const ex = x - cx
  const ez = z - cz
  return ex * ex + ez * ez <= r * r
}

export function hazardContact(
  pose: GpHazardPose,
  x: number,
  z: number,
  radius: number,
  out: GpHazardContact = contactScratch,
): GpHazardContact {
  out.hit = false
  out.nx = 0
  out.nz = 1
  out.overlap = 0
  if (!pose.active) return out
  const dx = x - pose.x
  const dz = z - pose.z
  const r = pose.radius + radius
  const half = pose.halfLength
  let cx = pose.x
  let cz = pose.z
  if (half > 0) {
    const fx = Math.sin(pose.yaw)
    const fz = -Math.cos(pose.yaw)
    let along = dx * fx + dz * fz
    if (along > half) along = half
    else if (along < -half) along = -half
    cx = pose.x + fx * along
    cz = pose.z + fz * along
  }
  let ex = x - cx
  let ez = z - cz
  let dist = Math.hypot(ex, ez)
  if (dist > r) return out
  if (dist < 1e-5) {
    const fx = Math.sin(pose.yaw)
    const fz = -Math.cos(pose.yaw)
    ex = -fz
    ez = fx
    dist = 1
  }
  out.hit = true
  out.nx = ex / dist
  out.nz = ez / dist
  out.overlap = r - Math.hypot(x - cx, z - cz)
  if (out.overlap < 0.02) out.overlap = 0.02
  return out
}

export function hazardEffect(kind: GpHazardDef['kind'], s = 0): GpHazardEffect {
  if (kind === 'curtain' && s >= 780) return WATERFALL_SLOW
  return EFFECT[kind]
}

export function hazardCueTicks(def: GpHazardDef, klass?: GpClass): number {
  const picnic = picnicOf(klass)
  switch (def.kind) {
    case 'train':
      return picnic ? 360 : 240
    case 'ranger':
      return picnic ? 360 : 240
    case 'log':
      return cueScale(picnic, 72)
    case 'flume':
      return cueScale(picnic, 60)
    case 'pinecone':
      return cueScale(picnic, 36)
    case 'curtain':
      return def.periodTicks <= 1 || def.s >= 780 ? 0 : cueScale(picnic, 60)
    case 'elk':
      return picnic ? 300 : Math.round((def.c > 0 ? def.c : 3.5) * HAZARD_HZ)
    case 'eagle':
      return cueScale(picnic, Math.round((def.b > 0 ? def.b : 1.4) * HAZARD_HZ))
    case 'salmon':
      return cueScale(picnic, 24)
    case 'bigfoot':
      return picnic ? 180 : Math.round((def.b > 0 ? def.b : 2) * HAZARD_HZ)
    case 'drone':
      return 0
  }
}
