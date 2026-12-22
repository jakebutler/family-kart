import * as T from 'three'
import { ROLL_TICKS } from '../../gp/physics'
import { KART_SCALE } from '../../gp/stats'
import type { GpKart } from '../../gp/types'
import { batch, box, type PartDetail, withDetail } from '../geometry'
import { buildKart } from '../kart'
import { Rig } from './rig'
import type { RoadSurface } from './surface'

const GLIDER = ['#ff5940', '#d7f4ff', '#ffc427', '#20dda4']

function glider(seat: number) {
  const g = new T.Group()
  const c = GLIDER[seat]
  if (seat === 0) {
    box(g, c, 0, 0, 0, 3.2, 0.08, 1.6)
    box(g, '#f6f0e4', 0, 0.05, 0.1, 0.28, 0.06, 1.5)
    box(g, c, 0, 0.02, -0.55, 1.4, 0.06, 0.7)
  } else if (seat === 1) {
    box(g, c, 0, 0, 0, 4.6, 0.06, 0.85)
    box(g, '#e8ffff', -1.7, 0.12, 0, 1.1, 0.05, 1.6)
    box(g, '#e8ffff', 1.7, 0.12, 0, 1.1, 0.05, 1.6)
  } else if (seat === 2) {
    box(g, c, 0, 0, 0, 3.4, 0.14, 1.7)
    box(g, '#6a4030', 0, 0.12, 0, 3.4, 0.08, 0.22)
    box(g, '#8a5a34', -1.3, -0.2, 0, 0.08, 0.5, 0.08)
    box(g, '#8a5a34', 1.3, -0.2, 0, 0.08, 0.5, 0.08)
  } else {
    box(g, c, 0, 0, 0, 4.0, 0.07, 1.35)
    box(g, '#c4ff39', -1.35, 0.1, 0.15, 1.15, 0.05, 0.95)
    box(g, '#c4ff39', 1.35, 0.1, 0.15, 1.15, 0.05, 0.95)
    box(g, '#1a8a58', 0, 0.08, -0.4, 0.5, 0.05, 0.7)
  }
  batch(g)
  g.visible = false
  g.position.set(0, 1.7, 0.2)
  return g
}

function prop(seat: number) {
  const g = new T.Group()
  const metal = seat === 0 ? '#c4a060' : seat === 1 ? '#d8e8f0' : '#9aa4b0'
  const blade = new T.Mesh(
    new T.BoxGeometry(seat === 1 ? 1.15 : 0.9, 0.06, 0.16),
    new T.MeshLambertMaterial({ color: metal, flatShading: true }),
  )
  g.add(blade)
  if (seat === 1 || seat === 3) {
    const twin = blade.clone()
    twin.position.x = seat === 1 ? 0.28 : -0.28
    g.add(twin)
  }
  if (seat === 2) {
    const cage = new T.Mesh(
      new T.TorusGeometry(0.52, 0.04, 5, 10),
      new T.MeshLambertMaterial({ color: '#6a4030', flatShading: true }),
    )
    cage.rotation.x = Math.PI / 2
    g.add(cage)
  }
  g.visible = false
  g.position.set(0, 0.4, 1.15)
  return g
}

function eagleCarry() {
  const g = new T.Group()
  box(g, '#3a2a20', 0, 0, 0, 0.5, 0.35, 1.1)
  box(g, '#f0e8d0', 0, 0.05, 0.6, 0.3, 0.24, 0.3)
  box(g, '#5a4030', 1.3, 0.08, 0, 2.1, 0.08, 0.55)
  box(g, '#5a4030', -1.3, 0.08, 0, 2.1, 0.08, 0.55)
  batch(g)
  g.visible = false
  g.position.set(0, 2.6, 0)
  return g
}

type Model = {
  root: T.Group
  kart: ReturnType<typeof buildKart>
  glider: T.Group
  prop: T.Group
  eagle: T.Group
}

function model(seat: number, detail: PartDetail): Model {
  return withDetail(detail, () => {
    const kart = buildKart(seat, true)
    const root = new T.Group()
    root.add(kart.kart)
    kart.kart.scale.setScalar(KART_SCALE[seat] ?? 1)
    const wing = glider(seat)
    const screw = prop(seat)
    const eagle = eagleCarry()
    kart.kart.add(wing, screw, eagle)
    return { root, kart, glider: wing, prop: screw, eagle }
  })
}

export type KartView = Model & {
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
export function buildGpKart(seat: number, phone: boolean): KartView {
  const levels: PartDetail[] = phone ? [1, 1, 2] : [0, 1, 2]
  const models = levels.map((d) => model(seat, d))
  return {
    ...models[0],
    rig: new Rig(
      models[0].root,
      models.map((m) => m.root),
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
const smooth = (u: number) => u * u * (3 - 2 * u)

export function poseKart(
  view: KartView,
  k: GpKart,
  tick: number,
  t: number,
  dt: number,
  surface: RoadSurface,
) {
  const { kart } = view
  const v = Math.hypot(k.vx, k.vz)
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
  const dx = k.x - view.lastX
  const dz = k.z - view.lastZ
  const dist = Math.hypot(dx, dz)
  const fx = Math.sin(k.yaw)
  const fz = -Math.cos(k.yaw)
  const ticks = Math.max(1, tick - view.lastTick)
  const shrink = k.shrinkTicks > 0 ? 0.55 : 1
  const scale = (KART_SCALE[k.seat] ?? 1) * shrink
  if (dist < 1.5 * ticks && k.mode !== 'rescue')
    view.travel += (dx * fx + dz * fz) / scale
  const yawRate = k.yawRate
  const accel = ((v - view.lastV) * 60) / ticks
  const drop = view.lastY - k.y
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
  if (k.mode === 'spin') yaw += (tick % 20) * 0.31
  if (k.driftOn) yaw += k.driftAngle
  if (k.trickKind && (k.trickPending || k.mode === 'air')) {
    // The stick picks the stunt: a spin to either side, or a backflip.
    const u = smooth(Math.min(1, k.airTicks / 26)) * Math.PI * 2
    if (k.trickKind === 1) yaw -= u
    else if (k.trickKind === 2) yaw += u
    else pitch += u
  }
  if (flying || swimming) {
    // Bank into every turn; the sim's pitch already points along the climb.
    roll += Math.max(-0.75, Math.min(0.75, -yawRate * (flying ? 0.5 : 0.32)))
    if (flying) pitch += Math.sin(t * 2.1 + k.seat) * 0.02
  }
  if (k.rollTicks) {
    const u = smooth(1 - k.rollTicks / ROLL_TICKS)
    roll -= u * Math.PI * 2 * (k.driftDir || Math.sign(yawRate) || 1)
  }
  // Keep the axle plane on the road. Suspension and driver movement are
  // local to the body so that neither steering nor braking buries a tire.
  if (k.mode !== 'rescue' && !flying) {
    const left = kart.spins[0].parent!.position
    const halfWidth = Math.abs(left.x) * scale
    const halfLength = Math.abs(left.z) * scale
    const sin = Math.sin(yaw)
    const cos = Math.cos(yaw)
    const wx = halfWidth * cos
    const wz = halfWidth * sin
    const lx = halfLength * sin
    const lz = -halfLength * cos
    let fl = surface.height(k.x - wx + lx, k.z - wz + lz, k.y)
    let fr = surface.height(k.x + wx + lx, k.z + wz + lz, k.y)
    let rl = surface.height(k.x - wx - lx, k.z - wz - lz, k.y)
    let rr = surface.height(k.x + wx - lx, k.z + wz - lz, k.y)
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
  if (grounded) {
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
  const lean = Math.max(
    -0.045,
    Math.min(0.045, yawRate * 0.019 + k.driftAngle * 0.05),
  )
  const bob = Math.sin(t * 14) * Math.min(0.035, v * 0.0018)
  const hop = k.mode === 'air' || k.hopTicks > 0 ? 0.12 : 0
  if (k.groundedTicks === 1 || drop > 0.18 * ticks) view.squash = 1
  view.squash *= Math.pow(0.82, ticks)
  const squat = view.squash * 0.1
  body.rotation.z += (lean - body.rotation.z) * (1 - Math.exp(-ticks / 5))
  body.rotation.x = Math.max(-0.036, Math.min(0.036, accel * 0.002))
  body.position.y = bob + hop - squat
  body.scale.set(1 + squat * 0.35, 1 - squat, 1 + squat * 0.2)
  let steer = Math.max(-1, Math.min(1, yawRate / 2.1))
  if (k.driftOn) steer = -(k.driftDir || 1) * 0.62 + steer * 0.28
  // Wheels fold flat for flight, like a hovercraft's.
  const fold = view.glide * 0.9
  for (const pivot of kart.pivots) pivot.rotation.y = -steer * 0.46
  for (let i = 0; i < kart.spins.length; i++) {
    const hub = kart.spins[i].parent!
    hub.rotation.z = fold * (hub.position.x > 0 ? 1 : -1)
    kart.spins[i].rotation.x = -view.travel / kart.radii[i]
  }
  view.root.scale.setScalar(shrink)
  kart.animate(tick, v, steer * 0.5, k.boostTicks > 0 || k.starTicks > 0)
  const open = smooth(Math.max(0, Math.min(1, view.glide)))
  view.glider.visible = open > 0.02
  view.glider.scale.set(
    0.14 + 0.86 * open,
    0.42 + 0.58 * open,
    0.18 + 0.82 * open,
  )
  view.glider.rotation.x = (1 - open) * 1.35 - k.pitch * 0.25
  view.glider.rotation.z = (1 - open) * 0.38
  view.glider.position.y = 1.7 + (1 - open) * 0.12
  const spin = smooth(Math.max(0, Math.min(1, view.swim)))
  view.prop.visible = spin > 0.02
  view.prop.rotation.z = t * (8 + v * 0.6)
  view.prop.scale.setScalar(Math.max(0.05, spin))
  view.eagle.visible = k.mode === 'rescue'
  if (view.eagle.visible) {
    view.eagle.position.y = 2.6 + Math.sin(t * 6) * 0.12
    view.eagle.rotation.z = Math.sin(t * 8) * 0.08
    view.root.position.y = k.y + 0.4
  }
  const glow = view.rig.material.emissive
  if (k.starTicks > 0) glow.setHSL((t * 2.4) % 1, 0.7, 0.2)
  else if ((k.pieTicks ?? 0) > 0) glow.set('#a03070')
  else if (k.boostTicks > 0) glow.setRGB(0.1, 0.05, 0.01)
  else glow.setHex(0)
  view.rig.pose()
}
