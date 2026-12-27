import * as T from 'three'
import { buildOf, driverOf } from '../../contracts/crew'
import { ROLL_TICKS } from '../../gp/physics'
import { BALL_R, BALL_SEAT } from '../../gp/rides/ball'
import { isTrough, riseOf } from '../../gp/rides/trough'
import { gravityAt } from '../../gp/rides/gravity'
import { paceOf } from '../../gp/rides/mag'
import { smallAt } from '../../gp/rides/small'
import { HZ } from '../../sim'
import { KART_SCALE } from '../../gp/stats'
import type { GpKart, GpSample, GpTrack } from '../../gp/types'
import { type PartDetail, withDetail } from '../geometry'
import { kartSteps, type KartModel, type Mood } from '../kart'
import { strip } from '../cast/bones'
import { eagle as eagleCarry } from '../cast/eagle'
import { loose, thriftily } from '../cast/clay'
import { glider, GLIDER_Y, screw } from '../cast/gliders'
import type { Part } from './acting'
import { Doll } from './doll'
import { lit } from './light'
import { PERCH } from './pickups'
import type { GpQuality } from './quality'
import { rush, type Steps } from './steps'
import type { RoadSurface } from './surface'
import { ballHeart } from './toys'

type Model = {
  root: T.Group
  kart: KartModel
  glider: T.Group
  prop: T.Group
  eagle: T.Group
  flaps: T.Group[]
}

/** The share of the picker's corners that a race pays for, at each level. */
const SHARE: Record<GpQuality, readonly number[]> = {
  high: [0.6, 0.52, 0.64, 0.8, 0.75],
  medium: [1, 1, 0.6, 0.7, 0.7],
  low: [1, 1, 1, 0.4, 0.7],
}

/** Each step of this is drawn at one level of detail. */
function* model(
  look: number,
  detail: PartDetail,
  holiday: boolean,
  quality: GpQuality,
): Steps<Model> {
  const steps = make(look, holiday)
  for (;;) {
    const r = withDetail(detail, () =>
      thriftily(SHARE[quality][detail], () => steps.next()),
    )
    if (r.done) return r.value
    yield r.value
  }
}

function* make(look: number, holiday: boolean): Steps<Model> {
  const who = driverOf(look)
  const kart = yield* kartSteps(look, holiday, true)
  const root = new T.Group()
  root.add(kart.kart)
  kart.kart.scale.setScalar(KART_SCALE[buildOf(look)])
  yield 'ride'
  const wing = glider(who)
  const blades = screw(who)
  const { eagle, flaps } = eagleCarry()
  kart.kart.add(loose(wing), blades, loose(eagle))
  return { root, kart, glider: wing, prop: blades, eagle, flaps }
}

export type KartView = Model & {
  look: number
  mood: Mood
  /** What its driver is up to. */
  part: Part | null
  /** Fades from 1 after a hit, while the driver still sulks. */
  sore: number
  rig: Doll
  /** How fine each model of the rig is. */
  levels: readonly PartDetail[]
  travel: number
  lastX: number
  lastZ: number
  lastY: number
  lastTick: number
  lastV: number
  /** Which way it faced when it was last in control. */
  spunFrom: number
  squash: number
  /** Fades from 1 or -1 after a zap to another size. */
  pop: number
  /** How high it sits on the back of a salmon, 0 to 1. */
  perch: number
  toy: boolean
  primed: boolean
  glide: number
  swim: number
  /** Dust and mud from the road, and water, from 0 to 1. */
  mud: number
  wet: number
  /** Fades after a spin. */
  woozy: number
  /** How far the brakes are on. */
  braking: number
  /** 1 when the head lamps burn. */
  lampsOn: number
}

/** The models that each quality is built with, finest first. */
const LEVELS: Record<GpQuality, readonly PartDetail[]> = {
  high: [0, 1, 2, 4],
  medium: [2, 3, 4],
  low: [3, 4],
}

/** Models of one kart, from the finest to the one for the far distance. */
export function buildGpKart(
  look: number,
  quality: GpQuality,
  holiday = false,
  ghost = false,
): KartView {
  return rush(gpKartSteps(look, quality, holiday, ghost))
}

export function* gpKartSteps(
  look: number,
  quality: GpQuality,
  holiday = false,
  ghost = false,
  /** It will drive through an X-ray tunnel. */
  xray = false,
): Steps<KartView> {
  const levels = ghost ? LEVELS[quality].slice(-2, -1) : LEVELS[quality]
  const models: Model[] = []
  for (const d of levels) {
    models.push(yield* model(look, d, holiday, quality))
    yield 'kart'
  }
  const fine = quality === 'high' && !ghost
  const caster = fine ? yield* model(look, 3, holiday, 'low') : undefined
  let bones: Model | undefined
  if (xray) {
    bones = yield* model(look, 2, holiday, 'high')
    const { kart, root } = bones
    withDetail(quality === 'low' ? 3 : 2, () => strip(kart, root, look))
    yield 'bones'
  }
  const rig = yield* Doll.steps(
    models[0].root,
    models.map((m) => m.root),
    {
      caster: caster?.root,
      bones: bones?.root,
      furry: fine ? 3 : 0,
      ghost,
    },
  )
  return {
    ...models[0],
    look,
    levels,
    mood: {},
    part: null,
    sore: 0,
    rig,
    travel: 0,
    lastX: 0,
    lastZ: 0,
    lastY: 0,
    lastTick: 0,
    lastV: 0,
    spunFrom: 0,
    squash: 0,
    pop: 0,
    perch: 0,
    toy: false,
    primed: false,
    glide: 0,
    swim: 0,
    mud: 0,
    wet: 0,
    woozy: 0,
    braking: 0,
    lampsOn: 0,
  }
}

/** Shows the model that is as fine as `want`, or the next one that there is. */
export function showKart(
  view: KartView,
  want: PartDetail,
  casts: boolean,
  small = false,
) {
  const at = view.levels.findIndex((l) => l >= want)
  const level = at < 0 ? view.levels.length - 1 : at
  // Alone, one that is this plain is too far off to show any fur.
  const fur = small ? 4 : [13, 7, 0, 0][level]
  view.rig.show(level, casts, fur)
}

const wheelCenter = new T.Vector3()
const hang = new T.Vector3()

function flumeAt(track: GpTrack, k: GpKart) {
  const n = track.samples.length
  const p = track.samples[Math.floor((k.wrapS / track.lapLength) * n) % n]
  return isTrough(p) ? p : undefined
}

/** Height of the curved road at a place near this station. */
function flumeFloor(p: GpSample, x: number, z: number) {
  const dx = x - p.x
  const dz = z - p.z
  const lat = -(dx * p.nx + dz * p.nz)
  const along = dx * p.tx + dz * p.tz
  return p.y - lat * p.ny + riseOf(p, lat) + along * p.ty
}
const smooth = (u: number) => u * u * (3 - 2 * u)

/** Mud, water, lamps and wind on the coat of one kart. */
function weather(
  view: KartView,
  k: GpKart,
  v: number,
  accel: number,
  rough: boolean,
  ticks: number,
  t: number,
) {
  const coat = view.rig.look
  const s = ticks / HZ
  const wet = k.inWater || k.surface === 'water'
  if (wet) view.mud = Math.max(0, view.mud - s * 0.7)
  else if (rough) view.mud = Math.min(1, view.mud + s * v * 0.0065)
  else view.mud = Math.max(0, view.mud - s * 0.012)
  view.wet += ((wet ? 1 : 0) - view.wet) * (1 - Math.exp(-s * (wet ? 6 : 0.22)))
  const slows = !!k.skid || (accel < -5 && v > 0.8 && k.mode === 'ground')
  view.braking += ((slows ? 1 : 0) - view.braking) * (1 - Math.exp(-ticks / 4))
  view.lampsOn = smooth(
    T.MathUtils.clamp((lit.uNight.value - 0.15) / 0.4, 0, 1),
  )
  coat.uMud.value = view.mud
  coat.uWet.value = view.wet
  coat.uBrakes.value = view.braking
  coat.uBeams.value = view.lampsOn
  // Fur lies down in the wind of the ride, and ripples.
  const by = Math.min(1.1, Math.abs(v) * 0.045)
  const gust = by * (1 + 0.3 * Math.sin(t * 17) + 0.2 * Math.sin(t * 29 + 1))
  coat.uWind.value.set(
    -Math.sin(k.yaw) * gust,
    0.12 * by * Math.sin(t * 23) - Math.max(-0.5, Math.min(0.5, k.vy * 0.05)),
    Math.cos(k.yaw) * gust,
  )
}

const stand = new T.Euler()
const basis = new T.Quaternion()

export function poseKart(
  view: KartView,
  k: GpKart,
  tick: number,
  t: number,
  dt: number,
  surface: Pick<RoadSurface, 'height'>,
  track?: GpTrack,
) {
  const { kart } = view
  const ride = k.ride === undefined ? undefined : track?.rides?.[k.ride]
  const v = paceOf(k)
  if (!view.primed || tick < view.lastTick) {
    view.lastX = k.x
    view.lastZ = k.z
    view.lastY = k.y
    view.lastTick = tick
    view.lastV = v
    view.spunFrom = k.yaw
    view.toy = !!track && smallAt(track, k.wrapS)
    view.pop = 0
    view.mud = view.wet = view.woozy = view.braking = 0
    view.primed = true
  }
  const flying = k.mode === 'glide'
  const swimming = k.mode === 'swim'
  view.glide += ((flying ? 1 : 0) - view.glide) * Math.min(1, dt / 0.14)
  view.swim += ((k.inWater ? 1 : 0) - view.swim) * Math.min(1, dt / 0.12)
  const mag = !!k.flat && k.mode !== 'rescue'
  const dx = k.x - view.lastX
  const dz = k.z - view.lastZ
  const dist = Math.hypot(dx, dz, mag ? k.y - view.lastY : 0)
  const fx = Math.sin(k.yaw)
  const fz = -Math.cos(k.yaw)
  const ticks = Math.max(1, tick - view.lastTick)
  const scale = kart.kart.scale.x
  if (dist < 1.5 * ticks && k.mode !== 'rescue')
    view.travel += (mag ? dist : dx * fx + dz * fz) / scale
  const yawRate = k.yawRate
  const accel = ((v - view.lastV) * 60) / ticks
  const drop = mag ? 0 : view.lastY - k.y
  view.lastX = k.x
  view.lastZ = k.z
  view.lastY = k.y
  view.lastTick = tick
  view.lastV = v
  view.root.position.set(k.x, k.y + 0.02, k.z)
  let yaw = k.yaw
  let pitch = k.pitch
  let roll = 0
  let grounded = false
  if (mag) {
    // The road says how it lies. Everything else turns within that.
    stand.set(k.pitch, -k.yaw, k.roll, 'YXZ')
    yaw = pitch = 0
  }
  // Three turns for the eye while the kart makes one, so both end together.
  if (k.mode === 'spin') yaw += (k.yaw - view.spunFrom) * 2
  else view.spunFrom = k.yaw
  if (k.trickKind && (k.trickPending || k.mode === 'air')) {
    // The stick picks the stunt: a spin to either side, or a backflip.
    // Slowly where there is little gravity and much time.
    const long = track ? 26 / gravityAt(track, k.wrapS) : 26
    const u = smooth(Math.min(1, k.airTicks / long)) * Math.PI * 2
    if (k.trickKind === 1) yaw -= u
    else if (k.trickKind === 2) yaw += u
    else pitch += u
  }
  // Rolled up a wall or thrown: it leans as the engine says.
  if (k.mode === 'air' && !mag) roll = k.roll
  if (ride?.kind === 'cannon') {
    const u = k.rideU ?? 0
    const free = Math.sin(Math.PI * Math.min(1, Math.max(0, u)))
    pitch += ((ride.tilt ?? 0) * Math.PI * Math.min(1, free * 3)) / 180
    if (ride.style === 'sit') pitch *= 0.35
    const by = (ride.shake ?? 0) * Math.min(1, free * 3)
    if (by) {
      view.root.position.x += Math.sin(t * 71) * by
      view.root.position.y += Math.sin(t * 83 + 1) * by
      roll += Math.sin(t * 59) * by * 0.6
    }
  }
  if (ride?.kind === 'cannon' && (ride.style ?? 'tumble') === 'tumble') {
    // Head over heels, and on its wheels again in time to land.
    const u = Math.min(1, (k.rideU ?? 0) * 1.12)
    pitch = pitch * (1 - u) + u * u * k.pitch
    pitch -= smooth(u) * Math.PI * 2 * Math.max(1, Math.round(ride.seconds / 2))
  }
  if (flying || swimming) {
    // Bank into every turn; the sim's pitch already points along the climb.
    roll += Math.max(-0.75, Math.min(0.75, -yawRate * (flying ? 0.5 : 0.32)))
    if (flying) pitch += Math.sin(t * 2.1 + k.seat) * 0.02
  }
  if (k.rollTicks) {
    const u = smooth(1 - k.rollTicks / ROLL_TICKS)
    roll -= u * Math.PI * 2 * (k.rollDir || 1)
  }
  // Keep the axle plane on the road. Suspension and driver movement are
  // local to the body so that neither steering nor braking buries a tire.
  if (k.mode !== 'rescue' && !flying && !mag && ride?.kind !== 'cannon') {
    const left = kart.spins[0].parent!.position
    const halfWidth = Math.abs(left.x) * scale
    const halfLength = Math.abs(left.z) * scale
    const sin = Math.sin(yaw)
    const cos = Math.cos(yaw)
    const wx = halfWidth * cos
    const wz = halfWidth * sin
    const lx = halfLength * sin
    const lz = -halfLength * cos
    // The walls of a flume are too steep to look their triangles up.
    const flume = track && flumeAt(track, k)
    const floor = (x: number, z: number) =>
      flume ? flumeFloor(flume, x, z) : surface.height(x, z, k.y)
    let fl = floor(k.x - wx + lx, k.z - wz + lz)
    let fr = floor(k.x + wx + lx, k.z + wz + lz)
    let rl = floor(k.x - wx - lx, k.z - wz - lz)
    let rr = floor(k.x + wx - lx, k.z + wz - lz)
    // At an abrupt change in road width one tire may overhang the mesh.
    // Continue the plane of the three remaining contacts in that case.
    if (!Number.isFinite(fl)) fl = fr + rl - rr
    else if (!Number.isFinite(fr)) fr = fl + rr - rl
    else if (!Number.isFinite(rl)) rl = fl + rr - fr
    else if (!Number.isFinite(rr)) rr = fr + rl - fl
    const mean = (fl + fr + rl + rr) / 4
    if (Number.isFinite(mean) && k.y <= mean + 0.18) {
      grounded = true
      pitch = Math.atan2(fl + fr - rl - rr, 4 * halfLength)
      roll = Math.atan2(fr + rr - fl - rl, 4 * halfWidth)
      const twist = Math.abs(fl + rr - fr - rl) / 4
      view.root.position.y = Math.max(k.y, mean + twist + 0.025 * scale)
    }
  }
  if (k.mode === 'rail') {
    // It balances, and leans into a hop.
    const u = Math.min(1, k.rideU ?? 1)
    roll = 0.03 * Math.sin(t * 7 + k.seat)
    if (u < 1) roll += Math.sign(k.rideLat ?? 0) * 0.42 * Math.sin(u * Math.PI)
  }
  view.root.rotation.set(pitch, -yaw, roll, 'YXZ')
  if (mag) {
    view.root.quaternion.premultiply(basis.setFromEuler(stand))
    wheelCenter.set(0, 0.03, 0).applyQuaternion(basis)
    view.root.position.set(k.x, k.y, k.z).add(wheelCenter)
  }
  if (track && ride?.kind === 'ball' && k.mode !== 'rescue') {
    // It sits upright in the lower half of its ball, which turns round it.
    view.root.rotation.set(k.pitch * 0.6, -yaw, k.roll, 'YXZ')
    ballHeart(track, k, view.root.position)
    hang.set(0, BALL_SEAT - BALL_R, 0).applyEuler(view.root.rotation)
    view.root.position.add(hang)
  } else if (grounded && !(track && flumeAt(track, k))) {
    // Pitch and bank shift each wheel's centre slightly. Check the actual
    // rotated positions as well, especially on the lip of a curb.
    for (let i = 0; i < kart.spins.length; i++) {
      wheelCenter
        .copy(kart.spins[i].parent!.position)
        .multiplyScalar(scale)
        .applyQuaternion(view.root.quaternion)
      const floor = surface.height(
        k.x + wheelCenter.x,
        k.z + wheelCenter.z,
        k.y,
      )
      view.root.position.y = Math.max(
        view.root.position.y,
        floor + kart.radii[i] * scale - wheelCenter.y + 0.01,
      )
    }
  }
  const { body } = kart
  const rides = k.carry && k.ride === undefined ? 1 : 0
  view.perch += (rides - view.perch) * (1 - Math.exp(-ticks / 7))
  if (view.perch > 0.01) view.root.translateY(view.perch * PERCH)
  const lean = Math.max(-0.045, Math.min(0.045, yawRate * 0.019))
  const bob = Math.sin(t * 14) * Math.min(0.035, v * 0.0018)
  const hop = k.mode === 'air' || k.hopTicks > 0 ? 0.12 : 0
  const toy = !!track && smallAt(track, k.wrapS)
  if (toy !== view.toy) view.pop = toy ? 1 : -1
  view.toy = toy
  view.pop *= Math.pow(0.93, ticks)
  // It wobbles into its new size.
  const wobble = view.pop * Math.cos((1 - Math.abs(view.pop)) * 11)
  view.root.scale.setScalar(1 + wobble * (wobble > 0 ? 0.7 : 0.45))
  if (k.groundedTicks === 1 || drop > 0.18 * ticks) view.squash = 1
  view.squash *= Math.pow(0.82, ticks)
  const squat = view.squash * 0.1
  body.rotation.z += (lean - body.rotation.z) * (1 - Math.exp(-ticks / 5))
  body.rotation.x = Math.max(-0.036, Math.min(0.036, accel * 0.002))
  body.position.y = bob + hop - squat
  body.scale.set(1 + squat * 0.35, 1 - squat, 1 + squat * 0.2)
  kart.settle()
  const steer = Math.max(-1, Math.min(1, yawRate / 2.1))
  // Wheels fold flat for flight, like a hovercraft's.
  const fold = view.glide * 0.9
  for (const pivot of kart.pivots) pivot.rotation.y = -steer * 0.46
  for (let i = 0; i < kart.spins.length; i++) {
    const hub = kart.spins[i].parent!
    hub.rotation.z = fold * (hub.position.x > 0 ? 1 : -1)
    kart.spins[i].rotation.x = -view.travel / kart.radii[i]
  }
  const stunt = k.trickPending || (k.trickKind > 0 && k.mode === 'air')
  const hurt = k.mode === 'spin' || k.mode === 'squash' || k.shockTicks > 0
  const mood = view.mood
  if (hurt || k.mode === 'rescue') view.sore = 1
  else view.sore = stunt ? 0 : Math.max(0, view.sore - ticks / 110)
  const { part } = view
  mood.woe = Math.max(
    view.sore === 1 ? 1 : Math.min(1, view.sore * 1.4) * 0.75,
    part?.woe ?? 0,
  )
  mood.look = part?.look ?? 0
  mood.joy = hurt ? 0 : stunt || k.starTicks > 0 ? 1 : (part?.joy ?? 0)
  mood.cue = hurt || stunt || k.mode === 'rescue' ? undefined : part?.cue
  mood.hand = part?.hand
  const boost = k.boostTicks > 0 || k.starTicks > 0
  // Upside down in a loop, the wind and the world pull the other way.
  const over = Math.max(
    0,
    Math.min(1, 0.5 - view.root.matrixWorld.elements[5] / scale / 1.2),
  )
  mood.air = flying ? 0.8 : k.mode === 'air' ? 1 : over * 0.8
  view.woozy =
    k.mode === 'spin' ? 1 : Math.max(0, view.woozy - ticks / (HZ * 1.9))
  mood.dizzy = k.mode === 'spin' ? 0 : smooth(Math.min(1, view.woozy * 1.6))
  mood.push = Math.max(-1, Math.min(1, accel / 16 + (boost ? 0.5 : 0)))
  mood.bump = view.squash
  const falls = k.mode === 'air' && k.vy < -2 && !mag
  const drops = falls ? k.y - surface.height(k.x, k.z, k.y) : NaN
  mood.brace = drops < -k.vy * 0.32 ? 1 : 0
  mood.squint = boost ? 0.75 : mood.brace ? 1 : v > 15 ? 0.3 : 0
  mood.gape = hurt
    ? 0.4
    : Math.max(
        over,
        ride?.kind === 'cannon' ? 1 : 0,
        k.mode === 'air' ? 0.6 : 0,
      )
  const rough = grounded && (k.surface === 'dirt' || k.surface === 'grass')
  mood.rattle =
    k.mode === 'spin' ? 1 : Math.max(over, rough ? Math.min(0.6, v / 24) : 0)
  weather(view, k, v, accel, rough, ticks, t)
  kart.animate(tick, v, steer * 0.5, boost, mood)
  const open = smooth(Math.max(0, Math.min(1, view.glide)))
  view.glider.visible = open > 0.02
  view.glider.scale.set(
    0.14 + 0.86 * open,
    0.42 + 0.58 * open,
    0.18 + 0.82 * open,
  )
  view.glider.rotation.x = (1 - open) * 1.35 - k.pitch * 0.25
  view.glider.rotation.z = (1 - open) * 0.38
  view.glider.position.y = GLIDER_Y + (1 - open) * 0.12
  const spin = smooth(Math.max(0, Math.min(1, view.swim)))
  view.prop.visible = spin > 0.02
  view.prop.rotation.z = t * (8 + v * 0.6)
  view.prop.scale.setScalar(Math.max(0.05, spin))
  view.eagle.visible = k.mode === 'rescue'
  if (view.eagle.visible) {
    view.eagle.position.y = 3.1 + Math.sin(t * 7 + 1.2) * 0.12
    view.flaps[0].rotation.z = -Math.sin(t * 7) * 0.55 - 0.15
    view.flaps[1].rotation.z = Math.sin(t * 7) * 0.55 + 0.15
    view.root.position.y = k.y + 0.4
  }
  const glow = view.rig.material.emissive
  if (k.starTicks > 0) glow.setHSL((t * 2.4) % 1, 0.7, 0.2)
  else if (k.boostTicks > 0) glow.setRGB(0.1, 0.05, 0.01)
  else glow.setHex(0)
  view.rig.pose()
}
