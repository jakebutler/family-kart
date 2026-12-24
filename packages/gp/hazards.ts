import { fillMob, isMob, MOB, mobCueTicks, readyMob } from './mobs'
import { at, corridor, type GpAtPose, type GpCorridor } from './track'
import type {
  GpClass,
  GpHazardDef,
  GpHazardFx,
  GpHazardPose,
  GpMobKind,
  GpTrack,
} from './types'

/** The hazards made for Snoqualmie. The rest are in mobs.ts. */
type LocalKind = Exclude<GpHazardDef['kind'], GpMobKind>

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
  key: string
  tick: number
}

type Cycle = {
  track: GpTrack
  tick: number
  lap: number
  picnic: boolean
  klass: GpClass | undefined
  train: GpHazardPose | null
}

const poseCache = new WeakMap<GpTrack, HazardCache>()

const EFFECT: { [K in LocalKind]: GpHazardEffect } = {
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
  saw: { spin: true, slow: 0, bump: true, stumble: 0 },
  whirl: { spin: true, slow: 0, bump: false, stumble: 0 },
  stomp: { spin: false, slow: 0.3, bump: false, stumble: 0.45 },
  geyser: { spin: false, slow: 0, bump: false, stumble: 0 },
}

const win = {
  cue: false,
  active: false,
  cueStart: 0,
  activeStart: 0,
  /** Progress through the active window and through the warning. */
  u: 0,
  warn: 0,
}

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

/** Metres above its base that each body still blocks. */
const HEIGHT: { [K in LocalKind]: number } = {
  train: 3.9,
  ranger: 1.9,
  log: 1.25,
  pinecone: 0.9,
  curtain: 6,
  elk: 2.3,
  eagle: 1.5,
  salmon: 1.1,
  bigfoot: 3.4,
  flume: 1.9,
  drone: 0.6,
  saw: 1.8,
  whirl: 9,
  stomp: 0.5,
  geyser: 9,
}

const FX: { [K in LocalKind]: GpHazardFx } = {
  train: 'spin',
  ranger: 'none',
  log: 'bump',
  pinecone: 'bump',
  curtain: 'slow',
  elk: 'bump',
  eagle: 'snatch',
  salmon: 'bump',
  bigfoot: 'spin',
  flume: 'bump',
  drone: 'none',
  saw: 'spin',
  whirl: 'spin',
  stomp: 'push',
  geyser: 'launch',
}

function blankPose(def: GpHazardDef): GpHazardPose {
  const pose: GpHazardPose = {
    id: def.id,
    kind: def.kind,
    s: def.s,
    lateral: 0,
    vLat: 0,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    active: false,
    cue: false,
    phase: 0,
    radius: 1,
    halfLength: 0,
    height: 0,
    hop: def.kind === 'log' || def.kind === 'pinecone',
    fx: 'none',
    power: 0,
    u: 0,
    warn: 0,
    turn: 0,
    vAlong: 0,
    ground: 0,
    draft: 0,
  }
  if (isMob(def.kind)) readyMob(def, pose)
  else {
    pose.look = def.look
    pose.fx = FX[def.kind]
    pose.height = HEIGHT[def.kind]
  }
  return pose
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
      half[i] = Math.max(-c.left, c.right)
    }
    cache = { poses, left, right, half, key: '', tick: -1 }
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
  pose.s = s
  pose.lateral = lateral
  pose.x = p.x
  pose.y = p.y + yOff
  pose.z = p.z
  pose.yaw = p.yaw
  return p
}

function parkLat(side: number, extra: number) {
  return side < 0 ? curLeft - extra : curRight + extra
}

function lapOf(leaderLap: number) {
  if (leaderLap < 1) return 1
  if (leaderLap > 3) return 3
  return leaderLap | 0
}

function cueScale(picnic: boolean, ticks: number) {
  return picnic ? Math.round(ticks * 1.5) : ticks
}

/** Every cycle ends with the active window; the warning comes just before. */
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
  win.u = win.active ? (phaseTick - win.activeStart) / activeTicks : 0
  win.warn = win.cue ? (phaseTick - win.cueStart) / cueTicks : 0
}

function flag(pose: GpHazardPose, live = true) {
  pose.cue = live && win.cue
  pose.active = live && win.active
}

function fillTrain(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  const period = def.periodTicks
  const phaseTick = wrapTick(c.tick, period)
  pose.phase = phaseTick / period
  const cars = c.picnic || c.lap < 2 ? def.a : c.lap < 3 ? def.b : 6
  pose.halfLength = Math.max((cars * def.c) / 2, curHalf + 1.2)
  pose.radius = 1.55
  const cueTicks = hazardCueTicks(def, c.klass)
  const activeTicks = 210 + (cars - 3) * 36
  windowOf(phaseTick, period, cueTicks, activeTicks)
  pose.warn = win.warn
  const park = parkLat(-1, pose.halfLength + 2.4)
  let lat = park
  pose.trainOffset = 0
  pose.gateClosure = 0
  if (win.cue) {
    pose.gateClosure = clamp01(1 - (win.activeStart - phaseTick) / 60)
    // The warning is non-solid. Keep the locomotive clear of the shoulder.
    lat = park + 2 * win.warn
  } else if (win.active) {
    // The lowered gates protect the entire crossing until the last car clears
    // it. Move the consist independently of that fixed, full-width collider.
    lat = 0
    pose.gateClosure = 1
    const u = (phaseTick - win.activeStart) / (activeTicks - 1)
    const far = curRight + pose.halfLength + 0.4
    pose.trainOffset = park + 2 + (far - park - 2) * u
  }
  const p = place(c.track, def.s, lat, pose)
  pose.yaw = p.yaw + Math.PI / 2
  flag(pose)
}

function fillRanger(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  pose.phase = wrapTick(c.tick, def.periodTicks) / def.periodTicks
  pose.radius = 0.7
  place(c.track, def.s, def.b, pose)
  const train = c.train
  pose.cue = !!train && train.cue
  pose.active = !!train && train.active
}

/** `a` order in the volley, `b` roll speed, `c` radius. */
function fillLog(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  const flume = def.kind === 'flume'
  const period = def.periodTicks
  const phaseTick = wrapTick(c.tick - (flume ? 0 : def.a * 46), period)
  pose.phase = phaseTick / period
  pose.radius = def.c
  pose.halfLength = flume ? 2 : 1.9
  const speed = c.picnic ? def.b * 0.75 : def.b
  const span = curRight - curLeft + 2 * def.c + 3
  const activeTicks = Math.max(90, Math.round((span / speed) * HAZARD_HZ))
  windowOf(phaseTick, period, hazardCueTicks(def, c.klass), activeTicks)
  // Neighbours roll in opposite directions, so a weaving line stays open.
  const from = !flume && def.a % 2 ? 1 : -1
  const park = parkLat(from, def.c + 0.8)
  const far = parkLat(-from, def.c + 0.8)
  place(c.track, def.s, park + (far - park) * win.u, pose)
  pose.vLat = win.active ? ((far - park) * HAZARD_HZ) / activeTicks : 0
  flag(pose, flume || def.a < (c.picnic ? 1 : c.lap < 2 ? 2 : 3))
}

/** `a` lateral, `b` phase offset, `c` metres it rolls on after landing. */
function fillPinecone(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  const period = def.periodTicks
  const phaseTick = wrapTick(c.tick - Math.round(def.b * period), period)
  pose.phase = phaseTick / period
  pose.radius = 0.62
  windowOf(phaseTick, period, hazardCueTicks(def, c.klass), 118)
  const drop = clamp01(win.u * 4.2)
  const roll = clamp01((win.u - 0.24) / 0.76)
  const fall = win.active ? 9 * (1 - drop * drop) : 9 - win.warn * 0.6
  const bounce = Math.abs(Math.sin(roll * 9)) * 0.7 * (1 - roll)
  place(
    c.track,
    def.s - def.c * (2 * roll - roll * roll),
    def.a,
    pose,
    fall + (roll > 0 ? bounce : 0),
  )
  flag(pose)
}

/** Mist: `a` first lap, `b` pulse seconds. A period of 1 is falling water. */
function fillCurtain(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  pose.radius = 1.6
  pose.halfLength = curHalf + 0.4
  const p = place(c.track, def.s, 0, pose)
  pose.yaw = p.yaw + Math.PI / 2
  if (def.periodTicks <= 1) {
    pose.phase = 0
    pose.cue = false
    pose.active = true
    return
  }
  const period = def.periodTicks
  const phaseTick = wrapTick(c.tick, period)
  pose.phase = phaseTick / period
  const cueTicks = hazardCueTicks(def, c.klass)
  const pulse = Math.round(def.b * HAZARD_HZ)
  windowOf(
    phaseTick,
    period,
    cueTicks,
    Math.min(period - cueTicks, Math.max(60, pulse - cueTicks)),
  )
  flag(pose, c.lap >= (c.picnic ? 3 : def.a))
}

/** `a` place in the herd, `b` seconds to cross, `c` warning seconds. */
function fillElk(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  const period = def.periodTicks
  const phaseTick = wrapTick(c.tick - def.a * 56, period)
  pose.phase = phaseTick / period
  pose.radius = 0.8
  pose.halfLength = 0.75
  const slow = c.picnic ? 1.25 : 1
  const activeTicks = Math.round(def.b * HAZARD_HZ * slow)
  windowOf(phaseTick, period, hazardCueTicks(def, c.klass), activeTicks)
  const park = parkLat(-1, 1.8)
  const far = parkLat(1, 1.8)
  const p = place(c.track, def.s, park + (far - park) * win.u, pose)
  pose.yaw = p.yaw + Math.PI / 2
  pose.vLat = win.active ? ((far - park) * HAZARD_HZ) / activeTicks : 0
  flag(pose, def.a < (c.picnic ? 2 : c.lap + 1))
}

/** `a` earliest second, `b` warning seconds, `c` height above sea level. */
function fillEagle(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  const period = def.periodTicks
  const phaseTick = wrapTick(c.tick, period)
  pose.phase = phaseTick / period
  pose.radius = 1.7
  windowOf(phaseTick, period, hazardCueTicks(def, c.klass), 84)
  // Circles high, then stoops down through the flight line and climbs out.
  const turn = pose.phase * Math.PI * 4
  const dive = win.active ? Math.sin(win.u * Math.PI) : 0
  const p = place(
    c.track,
    def.s + Math.cos(turn) * 9,
    Math.sin(turn) * 8 * (1 - 0.7 * dive),
    pose,
  )
  pose.y = def.c + 6 - win.warn * 1.4 - dive * 6
  pose.yaw = p.yaw + turn + Math.PI
  // Skip the first dive if its warning would have come too early.
  const cueAt = c.tick - phaseTick + win.cueStart
  flag(pose, !c.picnic && cueAt >= def.a * HAZARD_HZ)
}

/** `a` phase offset, `b` swimming height, `c` metres either side. */
function fillSalmon(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  const period = def.periodTicks
  const phaseTick = wrapTick(c.tick - Math.round(def.a * period), period)
  pose.phase = phaseTick / period
  pose.radius = c.picnic ? 0.7 : 0.95
  pose.halfLength = 1.3
  windowOf(phaseTick, period, hazardCueTicks(def, c.klass), 120)
  const swim = win.active ? win.u : 0
  const p = place(c.track, def.s - 5 * swim, -def.c + 2 * def.c * swim, pose)
  pose.vLat = win.active ? def.c : 0
  pose.y = def.b + Math.sin(swim * Math.PI * 3) * 0.6
  pose.yaw = p.yaw + Math.PI / 2
  flag(pose)
}

/** `a` seconds on the road, `b` warning seconds, `c` first lap. */
function fillBigfoot(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  const period = def.periodTicks
  const phaseTick = wrapTick(c.tick, period)
  pose.phase = phaseTick / period
  const cueTicks = hazardCueTicks(def, c.klass)
  const activeTicks = Math.round(def.a * HAZARD_HZ * (c.picnic ? 0.7 : 1))
  windowOf(phaseTick, period, cueTicks, activeTicks)
  const live = c.lap >= (c.picnic ? 3 : def.c)
  const park = parkLat(1, 1.8)
  if (def.kind === 'stomp') {
    // Rings race out from his feet once he has walked onto the road.
    const step = Math.round(activeTicks * 0.26)
    const t = phaseTick - win.activeStart - step
    win.active = t >= 0
    win.cue = !win.active && phaseTick >= win.cueStart
    pose.radius = win.active ? 1 + ((t % 50) / 50) * 11 : 1
    place(c.track, def.s, 3, pose)
    flag(pose, live)
    return
  }
  pose.radius = 1.15
  pose.halfLength = 0.4
  const u = win.u
  const step = u < 0.26 ? u / 0.26 : u > 0.8 ? (1 - u) / 0.2 : 1
  place(c.track, def.s, live ? park + (3 - park) * step : park, pose)
  flag(pose, live)
}

/** `a` phase offset, `b` lateral, `c` radius of the bubble column. */
function fillGeyser(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  const period = def.periodTicks
  const phaseTick = wrapTick(c.tick - Math.round(def.a * period), period)
  pose.phase = phaseTick / period
  pose.radius = def.c
  windowOf(phaseTick, period, hazardCueTicks(def, c.klass), 190)
  place(c.track, def.s, def.b, pose)
  flag(pose)
}

/** `a` lateral, `b` radius. Grows, holds, then fades. */
function fillWhirl(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  const period = def.periodTicks
  const phaseTick = wrapTick(c.tick, period)
  pose.phase = phaseTick / period
  windowOf(phaseTick, period, hazardCueTicks(def, c.klass), 360)
  const grow = Math.min(1, win.u * 6, (1 - win.u) * 6)
  pose.radius = def.b * (win.active ? 0.4 + 0.6 * grow : 0.4)
  place(c.track, def.s, def.a, pose)
  flag(pose, !c.picnic)
}

/** `a` metres either side of `c`, the slot's middle. `b` blade radius. */
function fillSaw(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  const period = c.picnic ? def.periodTicks * 2 : def.periodTicks
  const phaseTick = wrapTick(c.tick, period)
  pose.phase = phaseTick / period
  pose.radius = def.b
  const reach = def.a * (c.picnic ? 0.6 : 1)
  const turn = pose.phase * Math.PI * 2
  place(c.track, def.s, def.c + Math.sin(turn) * reach, pose)
  pose.vLat = (Math.cos(turn) * reach * Math.PI * 2 * HAZARD_HZ) / period
  pose.cue = false
  pose.active = true
}

function fillDrone(c: Cycle, def: GpHazardDef, pose: GpHazardPose) {
  pose.radius = 0.6
  place(c.track, def.s, 0, pose, def.a)
}

const FILL: {
  [K in LocalKind]: (c: Cycle, def: GpHazardDef, pose: GpHazardPose) => void
} = {
  train: fillTrain,
  ranger: fillRanger,
  log: fillLog,
  flume: fillLog,
  pinecone: fillPinecone,
  curtain: fillCurtain,
  elk: fillElk,
  eagle: fillEagle,
  salmon: fillSalmon,
  bigfoot: fillBigfoot,
  stomp: fillBigfoot,
  geyser: fillGeyser,
  whirl: fillWhirl,
  saw: fillSaw,
  drone: fillDrone,
}

const cycle: Cycle = {
  track: null as unknown as GpTrack,
  tick: 0,
  lap: 1,
  picnic: false,
  klass: undefined,
  train: null,
}

/**
 * Poses every hazard for one tick. The array is reused, and a second request
 * for the same tick returns it unchanged.
 */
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
  const key = `${lap}${hazardsOn ? 1 : 0}${klass ?? ''}`
  if (cache.tick === tick && cache.key === key) return poses
  cache.tick = tick
  cache.key = key
  cycle.track = track
  cycle.tick = tick
  cycle.lap = lap
  cycle.klass = klass
  cycle.picnic = klass === 'picnic'
  cycle.train = null
  const hazards = track.hazards
  for (let i = 0; i < hazards.length; i++) {
    const def = hazards[i]
    const pose = poses[i]
    curLeft = cache.left[i]
    curRight = cache.right[i]
    curHalf = cache.half[i]
    if (isMob(def.kind)) fillMob(cycle, def, pose)
    else FILL[def.kind](cycle, def, pose)
    if (def.kind === 'train') cycle.train = pose
    if (!hazardsOn) pose.active = pose.cue = false
    else if (tick < HAZARD_GRACE_TICKS && pose.active) {
      pose.active = false
      pose.cue = true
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

export function hazardEffect(kind: GpHazardDef['kind']): GpHazardEffect {
  if (!isMob(kind)) return EFFECT[kind]
  const { fx } = MOB[kind]
  return {
    spin: fx === 'spin',
    slow: fx === 'slow' ? 0.2 : 0,
    bump: fx === 'bump',
    stumble: 0,
  }
}

/** Shortest warning before a hazard turns solid. */
export function hazardCueTicks(def: GpHazardDef, klass?: GpClass): number {
  const picnic = klass === 'picnic'
  if (isMob(def.kind)) return mobCueTicks(def, picnic)
  switch (def.kind) {
    case 'train':
    case 'ranger':
      return cueScale(picnic, 240)
    case 'log':
      return cueScale(picnic, 72)
    case 'flume':
    case 'geyser':
      return cueScale(picnic, 60)
    case 'pinecone':
      return cueScale(picnic, 48)
    case 'curtain':
      return def.periodTicks <= 1 ? 0 : cueScale(picnic, 60)
    case 'elk':
      return cueScale(picnic, Math.round(def.c * HAZARD_HZ))
    case 'eagle':
    case 'bigfoot':
    case 'stomp':
      return cueScale(picnic, Math.round(def.b * HAZARD_HZ))
    case 'salmon':
      return cueScale(picnic, 30)
    case 'whirl':
      return cueScale(picnic, 90)
    case 'saw':
    case 'drone':
      return 0
  }
}
