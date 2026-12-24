import * as T from 'three'
import { buildOf, driverOf } from '../../contracts/crew'
import { ROLL_TICKS } from '../../gp/physics'
import { BALL_R, BALL_SEAT } from '../../gp/rides/ball'
import { isTrough, riseOf } from '../../gp/rides/trough'
import { paceOf } from '../../gp/rides/mag'
import { KART_SCALE } from '../../gp/stats'
import type { GpKart, GpSample, GpTrack } from '../../gp/types'
import { type PartDetail, withDetail } from '../geometry'
import { buildKart, type Mood } from '../kart'
import { glider, GLIDER_Y, screw } from '../cast/gliders'
import { KART_SHOWN } from './kart-shown'
import { ink } from './mesh'
import { joint, Rig } from './rig'
import type { ShownJoints } from './shown'
import type { RoadSurface } from './surface'
import { ballHeart } from './toys'

/** The bald eagle that lifts a lost kart back to the road. */
function eagleCarry() {
  const g = joint(null, 0, 3.1, 0, (b) => {
    b.tube('#4a3426', 0, 0.02, 0.75, 0.16, 0, 0.06, 0.1, 0.38, 6)
    b.tube('#5a4030', 0, 0.06, 0.1, 0.38, 0, 0.2, -0.62, 0.24, 6)
    b.tube('#fff8ea', 0, 0.2, -0.6, 0.25, 0, 0.32, -1.02, 0.2, 6)
    b.tube('#ffb51f', 0, 0.3, -1, 0.12, 0, 0.18, -1.38, 0.02, 4)
    b.box('#1d2333', -0.17, 0.36, -0.94, 0.06, 0.09, 0.1)
    b.box('#1d2333', 0.17, 0.36, -0.94, 0.06, 0.09, 0.1)
    b.box('#fff8ea', 0, 0.02, 1.02, 0.62, 0.07, 0.62)
    for (const side of [-1, 1]) {
      b.tube('#ffb51f', side * 0.2, -0.2, 0, 0.07, side * 0.3, -0.6, 0, 0.05, 4)
      b.tube(
        '#f3e2b8',
        side * 0.3,
        -0.55,
        0,
        0.035,
        side * 0.55,
        -2.3,
        -0.35,
        0.035,
        3,
      )
      b.tube(
        '#f3e2b8',
        side * 0.3,
        -0.55,
        0,
        0.035,
        side * 0.55,
        -2.3,
        0.6,
        0.035,
        3,
      )
    }
  })
  const flaps = [-1, 1].map((side) =>
    joint(g, side * 0.25, 0.15, -0.1, (b) => {
      const inner: [number, number, number, number][] = [
        [0, 0, -0.4, 0.45],
        [1, 0.06, -0.52, 0.42],
        [1.9, 0.02, -0.3, 0.5],
        [2.5, -0.06, 0.1, 0.62],
      ]
      for (let k = 0; k < 3; k++) {
        const c = ink(k === 2 ? '#33231a' : '#5a4030')
        const [p, q] = [inner[k], inner[k + 1]]
        const v = [
          b.vert(side * p[0], p[1], p[3], c, 0.85),
          b.vert(side * q[0], q[1], q[3], c, 0.85),
          b.vert(side * p[0], p[1], p[2], c, 1.1),
          b.vert(side * q[0], q[1], q[2], c, 1.1),
        ]
        b.quad(v[0], v[1], v[2], v[3])
        b.quad(v[1], v[0], v[3], v[2])
      }
    }),
  )
  g.visible = false
  return { eagle: g, flaps }
}

type Model = {
  root: T.Group
  kart: ReturnType<typeof buildKart>
  glider: T.Group
  prop: T.Group
  eagle: T.Group
  flaps: T.Group[]
}

function model(look: number, detail: PartDetail, holiday: boolean): Model {
  return withDetail(detail, () => {
    const who = driverOf(look)
    const kart = buildKart(look, true, holiday)
    const root = new T.Group()
    root.add(kart.kart)
    kart.kart.scale.setScalar(KART_SCALE[buildOf(look)])
    const wing = glider(who)
    const blades = screw(who)
    const { eagle, flaps } = eagleCarry()
    kart.kart.add(wing, blades, eagle)
    return { root, kart, glider: wing, prop: blades, eagle, flaps }
  })
}

export type KartView = Model & {
  look: number
  mood: Mood
  /** How glad the driver is to have finished, up to 1. */
  cheer: number
  /** Fades from 1 after a hit, while the driver still sulks. */
  sore: number
  /** An angle to look at, for a glance at a rival. */
  glance: number
  rig: Rig
  travel: number
  lastX: number
  lastZ: number
  lastY: number
  lastTick: number
  lastV: number
  squash: number
  primed: boolean
  glide: number
  swim: number
}

/** Models of one kart: full, split-screen and distant. */
export function buildGpKart(
  look: number,
  phone: boolean,
  holiday = false,
  shown: ShownJoints | undefined = KART_SHOWN,
): KartView {
  const levels: PartDetail[] = phone ? [1, 1, 2] : [0, 1, 2]
  const models = levels.map((d) => model(look, d, holiday))
  return {
    ...models[0],
    look,
    mood: {},
    cheer: 0,
    sore: 0,
    glance: 0,
    rig: new Rig(
      models[0].root,
      models.map((m) => m.root),
      shown,
      true,
    ),
    travel: 0,
    lastX: 0,
    lastZ: 0,
    lastY: 0,
    lastTick: 0,
    lastV: 0,
    squash: 0,
    primed: false,
    glide: 0,
    swim: 0,
  }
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

const stand = new T.Euler()
const basis = new T.Quaternion()

export function poseKart(
  view: KartView,
  k: GpKart,
  tick: number,
  t: number,
  dt: number,
  surface: RoadSurface,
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
  if (k.mode === 'spin') yaw += (tick % 20) * 0.31
  if (k.trickKind && (k.trickPending || k.mode === 'air')) {
    // The stick picks the stunt: a spin to either side, or a backflip.
    const u = smooth(Math.min(1, k.airTicks / 26)) * Math.PI * 2
    if (k.trickKind === 1) yaw -= u
    else if (k.trickKind === 2) yaw += u
    else pitch += u
  }
  // Rolled up a wall or thrown: it leans as the engine says.
  if (k.mode === 'air' && !mag) roll = k.roll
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
  const lean = Math.max(-0.045, Math.min(0.045, yawRate * 0.019))
  const bob = Math.sin(t * 14) * Math.min(0.035, v * 0.0018)
  const hop = k.mode === 'air' || k.hopTicks > 0 ? 0.12 : 0
  if (k.groundedTicks === 1 || drop > 0.18 * ticks) view.squash = 1
  view.squash *= Math.pow(0.82, ticks)
  const squat = view.squash * 0.1
  body.rotation.z += (lean - body.rotation.z) * (1 - Math.exp(-ticks / 5))
  body.rotation.x = Math.max(-0.036, Math.min(0.036, accel * 0.002))
  body.position.y = bob + hop - squat
  body.scale.set(1 + squat * 0.35, 1 - squat, 1 + squat * 0.2)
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
  mood.woe = view.sore === 1 ? 1 : Math.min(1, view.sore * 1.4) * 0.75
  mood.look = view.glance
  mood.joy = hurt ? 0 : stunt || k.starTicks > 0 ? 1 : view.cheer
  mood.air = flying ? 0.8 : k.mode === 'air' ? 1 : 0
  const boost = k.boostTicks > 0 || k.starTicks > 0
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
