import {
  at,
  corridor,
  keyed,
  onLap,
  type GpAtPose,
  type GpCorridor,
} from './track'
import type {
  GpHazardDef,
  GpHazardFields,
  GpHazardFx,
  GpHazardPose,
  GpMobKind,
  GpTrack,
} from './types'

const HZ = 60
const TURN = Math.PI * 2

type Mob = {
  fx: GpHazardFx
  power: number
  warn: number
  run: number
  speed: number
  r: number
  len: number
  tall: number
  up: number
  wide: number
  draft: number
}

const PLAIN: Mob = {
  fx: 'bump',
  power: 0,
  warn: 0,
  run: 3,
  speed: 5,
  r: 1,
  len: 0,
  tall: 2,
  up: 0,
  wide: 0,
  draft: 0,
}

/** What each kind does unless the course says otherwise. */
export const MOB: { [K in GpMobKind]: Mob } = {
  /** Crosses the road from `side`, `len` long, at `speed` or within `run`. */
  cross: { ...PLAIN, warn: 2, r: 1.1, len: 2.2, tall: 2.6 },
  /** Rolls along the road from `s` to `s1` with `bounce` and `weave`. */
  roll: { ...PLAIN, warn: 1.5, speed: 11 },
  /** To and fro: across the road by `wide`, or along it when it has `s1`. */
  patrol: { ...PLAIN, r: 0.8, wide: 6 },
  /** Carries karts by `across` and `along` between `s` and `s1`. */
  wind: { ...PLAIN, fx: 'none', warn: 1.2, run: 2.5, tall: 14 },
  /** A bar `len` long. One period is one turn. */
  spinner: { ...PLAIN, r: 0.4, len: 6, tall: 1, up: 0.3 },
  /** Falls from `up` onto its marker, then rests, or rolls on to `s1`. */
  drop: { ...PLAIN, warn: 1.3, run: 2.4, r: 0.9, up: 16 },
  /** Throws up karts that drive over it. */
  spring: { ...PLAIN, fx: 'launch', power: 10, r: 1.8, tall: 0.8 },
  /** Something huge that travels from `s` to `s1` and tows karts near it. */
  escort: {
    ...PLAIN,
    power: 1.18,
    warn: 1.5,
    speed: 20,
    r: 2,
    len: 10,
    tall: 4,
    draft: 4,
  },
  /** Dives across the road, or along it when it has `s1`. */
  swoop: {
    ...PLAIN,
    fx: 'snatch',
    warn: 1.2,
    run: 1.6,
    r: 1.4,
    tall: 1.6,
    up: 0.4,
    wide: 30,
  },
  /** Swims across by `wide`, or along when it has `s1`, at height `y`. */
  swim: {
    ...PLAIN,
    warn: 0.5,
    r: 0.9,
    len: 2.6,
    tall: 1.6,
    up: 1.5,
    wide: 16,
  },
  /** A patch between `s` and `s1` that changes `grip` and `pace`. */
  zone: { ...PLAIN, fx: 'none', tall: 1, wide: 5 },
  /**
   * A pinball flipper that turns about `s` and `lat` and is `len` long. It
   * draws back, then throws karts on down the road and across it. `side` is
   * where it is fixed: -1 at the left edge, 1 at the right. Without `every` it
   * waits drawn back, and strikes as soon as somebody touches it.
   */
  flipper: {
    ...PLAIN,
    fx: 'flip',
    power: 32,
    warn: 0.6,
    run: 0.42,
    r: 0.45,
    len: 5.5,
    tall: 1.5,
  },
  /** Something round and springy that kicks karts away. It may patrol. */
  bumper: { ...PLAIN, fx: 'kick', power: 9, r: 1.3, tall: 1.8, wide: 0 },
}

export function isMob(kind: GpHazardDef['kind']): kind is GpMobKind {
  return Object.hasOwn(MOB, kind)
}

/** A hazard as a course writes it. */
export type GpHazardPlan = GpHazardFields & {
  kind: GpMobKind
  s: number
  /** Seconds from one appearance to the next. Left out, it is always there. */
  every?: number
}

/** Numbers a course's hazards and turns seconds into ticks. */
export function hazards(plans: readonly GpHazardPlan[]): GpHazardDef[] {
  return plans.map(({ every, ...plan }, id) => ({
    id,
    periodTicks: every ? Math.round(every * HZ) : 1,
    a: 0,
    b: 0,
    c: 0,
    ...plan,
  }))
}

export type MobCycle = {
  track: GpTrack
  tick: number
  lap: number
  picnic: boolean
}

/** Where a hazard is in its cycle. */
const now = { cycle: 0, active: false, cue: false, u: 0, warn: 0 }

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

const edge: GpCorridor = {
  left: 0,
  right: 0,
  leftShoulder: 0,
  rightShoulder: 0,
  wallL: 'rail',
  wallR: 'rail',
}

export function mobCueTicks(def: GpHazardDef, picnic: boolean) {
  const warn = def.warn ?? MOB[def.kind as GpMobKind].warn
  return Math.round(warn * HZ * (picnic ? 1.5 : 1))
}

/** Gentler classes also meet slower hazards. */
export function mobSpeed(def: GpHazardDef, picnic: boolean) {
  const speed = def.speed ?? MOB[def.kind as GpMobKind].speed
  return Math.max(0.5, speed * (picnic ? 0.8 : 1))
}

function clock(c: MobCycle, def: GpHazardDef, run: number) {
  const period = def.periodTicks
  if (period <= 1) {
    now.cycle = 0
    now.active = true
    now.cue = false
    now.u = 0.5
    now.warn = 0
    return
  }
  const t = c.tick - Math.round((def.delay ?? 0) * HZ)
  const phase = ((t % period) + period) % period
  now.cycle = Math.floor(t / period)
  // Every cycle ends with the live part. The warning comes just before it.
  const start = period - run
  const cue = mobCueTicks(def, c.picnic)
  now.active = phase >= start
  now.cue = !now.active && phase >= start - cue
  now.u = now.active ? (phase - start) / run : 0
  now.warn = now.cue ? 1 - (start - phase) / cue : 0
}

/** The same number between 0 and 1 for a hazard's cycle on every screen. */
function draw(def: GpHazardDef, salt: number) {
  let h = Math.imul(def.id + 1, 374761393) ^ Math.imul(now.cycle, 668265263)
  h = Math.imul(h ^ (h >>> 13) ^ Math.imul(salt, 1274126177), 1597334677)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function laneOf(def: GpHazardDef) {
  const lanes = def.lanes
  if (lanes?.length) return lanes[Math.floor(draw(def, 1) * lanes.length)]
  return (def.lat ?? 0) + (draw(def, 1) - 0.5) * (def.wide ?? 0)
}

function sideOf(def: GpHazardDef, usual: number) {
  const side = def.side ?? usual
  return side === 0 ? (now.cycle & 1 ? 1 : -1) : side < 0 ? -1 : 1
}

function put(
  track: GpTrack,
  s: number,
  lateral: number,
  up: number,
  pose: GpHazardPose,
) {
  const lap = track.lapLength
  const p = at(track, s, lateral, spot)
  pose.s = ((s % lap) + lap) % lap
  pose.lateral = lateral
  pose.x = p.x
  pose.z = p.z
  pose.ground = p.y
  pose.y = p.y + up
  pose.yaw = p.yaw
}

type Fill = (c: MobCycle, def: GpHazardDef, pose: GpHazardPose) => void

function cross(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  const len = def.len ?? MOB.cross.len
  corridor(c.track, def.s, edge)
  const lo = edge.left - len / 2 - 0.6
  const hi = edge.right + len / 2 + 0.6
  const run = def.run
    ? def.run * HZ * (c.picnic ? 1.25 : 1)
    : ((hi - lo) / mobSpeed(def, c.picnic)) * HZ
  const ticks = Math.max(30, Math.round(run))
  clock(c, def, ticks)
  const way = -sideOf(def, -1)
  const from = way > 0 ? lo : hi
  put(c.track, def.s, from + way * (hi - lo) * now.u, def.up ?? 0, pose)
  pose.halfLength = Math.max(0, len / 2 - pose.radius)
  pose.yaw += (way * Math.PI) / 2
  pose.vLat = now.active ? (way * (hi - lo) * HZ) / ticks : 0
  pose.turn = ((hi - lo) * now.u) / 0.4
}

/** Metres of road for one swing of a weaving ball. */
const SWING = 36
const BALL_FALL = 14

function roll(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  const speed = mobSpeed(def, c.picnic)
  const far = (def.s1 ?? def.s - 40) - def.s
  const way = far < 0 ? -1 : 1
  clock(c, def, Math.max(30, Math.round((Math.abs(far) / speed) * HZ)))
  const d = Math.abs(far) * now.u
  const weave = def.weave ?? 0
  const swing = (d / SWING) * TURN + draw(def, 2) * TURN
  const s = def.s + way * d
  corridor(c.track, s, edge)
  const lo = edge.left + pose.radius + 0.2
  const hi = edge.right - pose.radius - 0.2
  const lane = laneOf(def) + weave * Math.sin(swing)
  const lat = lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, lane))
  let up = def.up ?? 0
  const bounce = def.bounce ?? 0
  if (bounce > 0) {
    const stride = speed * 2 * Math.sqrt((2 * bounce) / BALL_FALL)
    const t = (d / stride) % 1
    up += 4 * bounce * t * (1 - t)
  }
  put(c.track, s, lat, up, pose)
  if (way < 0) pose.yaw += Math.PI
  pose.vAlong = now.active ? way * speed : 0
  pose.vLat =
    now.active && lat === lane
      ? ((weave * Math.cos(swing) * TURN) / SWING) * speed
      : 0
  pose.turn = d / pose.radius
}

/** Share of a steady to-and-fro, or of a full turn. */
function phaseOf(c: MobCycle, def: GpHazardDef, ease: number) {
  now.active = true
  now.cue = false
  now.cycle = 0
  now.u = now.warn = 0
  if (def.periodTicks <= 1) return 0
  const period = def.periodTicks * (c.picnic ? ease : 1)
  const t = c.tick - (def.delay ?? 0) * HZ
  now.u = (((t % period) + period) % period) / period
  return now.u
}

function patrol(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  const turn = phaseOf(c, def, 1.4) * TURN
  const pace =
    def.periodTicks > 1
      ? (Math.cos(turn) * TURN * HZ) / (def.periodTicks * (c.picnic ? 1.4 : 1))
      : 0
  const up = def.up ?? 0
  const lat = def.lat ?? 0
  pose.halfLength = Math.max(0, (def.len ?? 0) / 2 - pose.radius)
  if (def.s1 !== undefined) {
    const half = (def.s1 - def.s) / 2
    put(c.track, def.s + half + half * Math.sin(turn), lat, up, pose)
    pose.vAlong = half * pace
    if (pose.vAlong < 0) pose.yaw += Math.PI
    return
  }
  const half = (def.wide ?? MOB.patrol.wide) / 2
  put(c.track, def.s, lat + half * Math.sin(turn), up, pose)
  pose.vLat = half * pace
  // A goalkeeper faces the drivers.
  pose.yaw += Math.PI
}

function stretch(def: GpHazardDef, pose: GpHazardPose) {
  const far = (def.s1 ?? def.s + 10) - def.s
  pose.halfLength = Math.abs(far) / 2
  return def.s + far / 2
}

function wind(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  clock(c, def, Math.round((def.run ?? MOB.wind.run) * HZ))
  const mid = stretch(def, pose)
  put(c.track, mid, def.lat ?? 0, def.up ?? 0, pose)
  pose.radius = def.wide
    ? def.wide / 2
    : Math.max(spot.leftW, spot.rightW) + 6 + Math.abs(def.lat ?? 0)
  const blow = now.active
    ? def.periodTicks <= 1
      ? 1
      : Math.min(1, now.u * 5, (1 - now.u) * 5)
    : 0
  const flip = def.side === 0 ? sideOf(def, 0) : 1
  const across = (def.across ?? 0) * flip * (c.picnic ? 0.7 : 1)
  const along = def.along ?? 0
  pose.power = blow
  pose.vLat = across * blow
  pose.vAlong = along * blow
  // Points the way that it blows, also during the warning.
  pose.yaw += Math.atan2(across, along)
}

function spinner(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  const turn = phaseOf(c, def, 1.5) * TURN * sideOf(def, 1)
  put(c.track, def.s, def.lat ?? 0, def.up ?? MOB.spinner.up, pose)
  pose.halfLength = Math.max(0, (def.len ?? MOB.spinner.len) / 2 - pose.radius)
  pose.yaw += turn
  pose.turn = turn
}

const FALL = 34

function drop(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  const run = Math.max(FALL + 10, Math.round((def.run ?? MOB.drop.run) * HZ))
  clock(c, def, run)
  const high = def.up ?? MOB.drop.up
  const t = now.u * run
  const f = Math.min(1, t / FALL)
  const g = Math.max(0, (t - FALL) / (run - FALL))
  const on = ((def.s1 ?? def.s) - def.s) * (2 * g - g * g)
  const hop = (def.bounce ?? 0) * Math.abs(Math.sin(g * 9)) * (1 - g)
  put(c.track, def.s + on, laneOf(def), high * (1 - f * f) + hop, pose)
  pose.turn = Math.abs(on) / pose.radius
  pose.vAlong =
    g > 0 && now.active
      ? (((def.s1 ?? def.s) - def.s) * (2 - 2 * g) * HZ) / (run - FALL)
      : 0
}

function spring(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  clock(c, def, Math.round((def.run ?? MOB.spring.run) * HZ))
  put(c.track, def.s, def.lat ?? 0, def.up ?? 0, pose)
}

function escort(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  const speed = mobSpeed(def, c.picnic)
  const far = (def.s1 ?? def.s + 200) - def.s
  const way = far < 0 ? -1 : 1
  clock(c, def, Math.max(30, Math.round((Math.abs(far) / speed) * HZ)))
  const s = def.s + far * now.u
  const lat = def.sway ? keyed(def.sway, s) : (def.lat ?? 0)
  put(c.track, s, lat, def.path ? keyed(def.path, s) : (def.up ?? 0), pose)
  if (def.y !== undefined) pose.y = def.y
  if (way < 0) pose.yaw += Math.PI
  pose.halfLength = Math.max(0, (def.len ?? MOB.escort.len) / 2 - pose.radius)
  pose.vAlong = now.active ? way * speed : 0
  pose.turn = Math.abs(far) * now.u
}

/** Metres that a diver starts and ends above its lowest point. */
const CLIMB = 9

function swoop(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  const run = Math.round((def.run ?? MOB.swoop.run) * HZ)
  clock(c, def, run)
  const w = now.active ? 2 * now.u - 1 : -1
  const way = -sideOf(def, 0)
  const wide = def.wide ?? MOB.swoop.wide
  const far = def.s1 === undefined ? 0 : (def.s1 - def.s) / 2
  const lat = (def.lat ?? 0) + (far ? 0 : (way * w * wide) / 2)
  const lift = CLIMB * w * w + (now.cue ? Math.sin(now.warn * 9) * 0.5 : 0)
  put(c.track, def.s + far + far * w, lat, 0, pose)
  pose.y = (def.y ?? pose.ground + (def.up ?? MOB.swoop.up)) + lift
  if (far) {
    if (far < 0) pose.yaw += Math.PI
    pose.vAlong = now.active ? (2 * far * HZ) / run : 0
  } else {
    pose.yaw += (way * Math.PI) / 2
    pose.vLat = now.active ? (way * wide * HZ) / run : 0
  }
}

function swim(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  const run = Math.round((def.run ?? MOB.swim.run) * HZ * (c.picnic ? 1.25 : 1))
  clock(c, def, run)
  const way = -sideOf(def, 0)
  const wide = def.wide ?? MOB.swim.wide
  const w = now.active ? now.u - 0.5 : -0.5
  const far = def.s1 === undefined ? 0 : def.s1 - def.s
  const lat = (def.lat ?? 0) + (far ? 0 : way * wide * w)
  put(c.track, def.s + far * now.u, lat, 0, pose)
  pose.y =
    (def.y ?? pose.ground + (def.up ?? MOB.swim.up)) +
    Math.sin(now.u * Math.PI * 3) * 0.5
  pose.halfLength = Math.max(0, (def.len ?? MOB.swim.len) / 2 - pose.radius)
  if (far) {
    if (far < 0) pose.yaw += Math.PI
    pose.vAlong = now.active ? (far * HZ) / run : 0
  } else {
    pose.yaw += (way * Math.PI) / 2
    pose.vLat = now.active ? (way * wide * HZ) / run : 0
  }
}

function zone(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  clock(c, def, Math.round((def.run ?? MOB.zone.run) * HZ))
  put(c.track, stretch(def, pose), def.lat ?? 0, 0, pose)
  const grown = def.periodTicks <= 1 ? 1 : Math.min(1, now.u * 8)
  pose.radius = ((def.wide ?? MOB.zone.wide) / 2) * Math.max(0.2, grown)
}

/** Angles from straight across: drawn back, and lying along the road. */
const BACK = -0.5
const DONE = 1.12
/** Radians that a flipper turns in a stroke. */
export const STROKE_TURN = DONE - BACK
/** Share of its live time that the stroke itself takes. */
const STROKE = 0.45

function flipper(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  const run = Math.max(12, Math.round((def.run ?? MOB.flipper.run) * HZ))
  clock(c, def, run)
  const side = def.side === undefined || def.side < 0 ? -1 : 1
  const ease = (u: number) => u * u * (3 - 2 * u)
  const waits = def.periodTicks <= 1
  const turn = waits
    ? BACK
    : now.active
      ? DONE + (BACK - DONE) * (1 - Math.min(1, now.u / STROKE)) ** 1.4
      : DONE + (BACK - DONE) * ease(now.warn)
  const len = def.len ?? MOB.flipper.len
  put(c.track, def.s, def.lat ?? 0, def.up ?? 0, pose)
  // From its pin to its tip, turning from across the road to along it.
  const yaw = pose.yaw + side * -1 * (Math.PI / 2 - turn)
  pose.x += (Math.sin(yaw) * len) / 2
  pose.z -= (Math.cos(yaw) * len) / 2
  pose.s += (Math.sin(turn) * len) / 2
  pose.lateral -= (side * Math.cos(turn) * len) / 2
  pose.yaw = yaw
  pose.halfLength = Math.max(0, len / 2 - pose.radius)
  pose.turn = turn
  pose.side = side
  pose.waits = waits
  pose.power = def.power ?? MOB.flipper.power
}

function bumper(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  const wide = def.wide ?? 0
  const turn = wide ? phaseOf(c, def, 1.4) * TURN : 0
  if (!wide) clock(c, def, Math.round((def.run ?? 4) * HZ))
  put(
    c.track,
    def.s,
    (def.lat ?? 0) + (wide / 2) * Math.sin(turn),
    def.up ?? 0,
    pose,
  )
  if (wide && def.periodTicks > 1)
    pose.vLat = ((wide / 2) * Math.cos(turn) * TURN * HZ) / def.periodTicks
  pose.halfLength = 0
}

const FILL: { [K in GpMobKind]: Fill } = {
  cross,
  roll,
  patrol,
  wind,
  spinner,
  drop,
  spring,
  escort,
  swoop,
  swim,
  zone,
  flipper,
  bumper,
}

/** Sets what stays the same from tick to tick. */
export function readyMob(def: GpHazardDef, pose: GpHazardPose) {
  const usual = MOB[def.kind as GpMobKind]
  pose.look = def.look
  pose.fx = def.fx ?? usual.fx
  pose.power = def.power ?? usual.power
  pose.draft = def.draft ?? usual.draft
  pose.radius = def.r ?? usual.r
  const ball = def.kind === 'roll' || def.kind === 'drop'
  pose.height = def.tall ?? (ball ? pose.radius * 2 : usual.tall)
}

export function fillMob(c: MobCycle, def: GpHazardDef, pose: GpHazardPose) {
  FILL[def.kind as GpMobKind](c, def, pose)
  const live = onLap(def, c.lap)
  pose.active = live && now.active
  pose.cue = live && now.cue
  pose.u = now.u
  pose.warn = now.warn
  pose.phase = now.active ? 1 : now.warn
}
