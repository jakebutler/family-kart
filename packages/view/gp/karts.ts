import * as T from 'three'
import { KART_SCALE } from '../../gp/stats'
import type { GpKart } from '../../gp/types'
import { buildKart } from '../kart'
import { box, batch } from '../geometry'
import type { RoadSurface } from './surface'

const SPARK = ['#4aa8ff', '#ff9a2a', '#c060ff']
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

export type KartView = {
  root: T.Group
  body: T.Group
  pivots: T.Group[]
  glider: T.Group
  prop: T.Group
  eagle: T.Group
  fish: T.Mesh
  animate: ReturnType<typeof buildKart>['animate']
  spins: T.Group[]
  radii: number[]
  travel: number
  lastX: number
  lastZ: number
  lastY: number
  lastTick: number
  lastV: number
  squash: number
  primed: boolean
}

export function buildGpKart(seat: number): KartView {
  const built = buildKart(seat, true)
  const root = new T.Group()
  root.add(built.kart)
  built.kart.scale.setScalar(KART_SCALE[seat] ?? 1)
  const gld = glider(seat)
  const pr = prop(seat)
  const eg = eagleCarry()
  const fish = new T.Mesh(
    new T.ConeGeometry(0.18, 0.7, 5),
    new T.MeshLambertMaterial({ color: '#e8eef4', flatShading: true }),
  )
  fish.rotation.x = Math.PI / 2
  fish.position.set(0, 0.35, 0.2)
  fish.visible = false
  built.kart.add(gld, pr, eg, fish)
  return {
    root,
    body: built.body,
    pivots: built.pivots,
    glider: gld,
    prop: pr,
    eagle: eg,
    fish,
    animate: built.animate,
    spins: built.spins,
    radii: built.radii,
    travel: 0,
    lastX: 0,
    lastZ: 0,
    lastY: 0,
    lastTick: 0,
    lastV: 0,
    squash: 0,
    primed: false,
  }
}

const wheelCenter = new T.Vector3()

export function poseKart(
  view: KartView,
  k: GpKart,
  tick: number,
  t: number,
  glideOpen: number,
  propOpen: number,
  surface: RoadSurface,
) {
  const v = Math.hypot(k.vx, k.vz)
  if (!view.primed || tick < view.lastTick) {
    view.lastX = k.x
    view.lastZ = k.z
    view.lastY = k.y
    view.lastTick = tick
    view.lastV = v
    view.primed = true
  }
  const dx = k.x - view.lastX
  const dz = k.z - view.lastZ
  const dist = Math.hypot(dx, dz)
  const fx = Math.sin(k.yaw)
  const fz = -Math.cos(k.yaw)
  const ticks = Math.max(1, tick - view.lastTick)
  const scale = (KART_SCALE[k.seat] ?? 1) * (k.shrinkTicks > 0 ? 0.55 : 1)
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
  if (k.trickPending || k.mode === 'air') {
    if (k.trickKind)
      pitch += Math.sin(Math.min(1, k.airTicks / 18) * Math.PI) * 0.8
  }
  // Keep the axle plane on the road. Suspension and driver movement are
  // local to the body so that neither steering nor braking buries a tire.
  if (k.mode !== 'rescue' && k.mode !== 'glide') {
    const left = view.spins[0].parent!.position
    const halfWidth = Math.abs(left.x) * scale
    const halfLength = Math.abs(left.z) * scale
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    const wx = halfWidth * cos,
      wz = halfWidth * sin
    const lx = halfLength * sin,
      lz = -halfLength * cos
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
    for (let i = 0; i < view.spins.length; i++) {
      wheelCenter
        .copy(view.spins[i].parent!.position)
        .multiplyScalar(scale)
        .applyQuaternion(view.root.quaternion)
      const floor = surface.height(
        k.x + wheelCenter.x,
        k.z + wheelCenter.z,
        k.y,
      )
      view.root.position.y = Math.max(
        view.root.position.y,
        floor + view.radii[i] * scale - wheelCenter.y + 0.01,
      )
    }
  }
  const lean = Math.max(
    -0.045,
    Math.min(0.045, yawRate * 0.019 + k.driftAngle * 0.05),
  )
  const bob = Math.sin(t * 14) * Math.min(0.035, v * 0.0018)
  const hop = k.mode === 'air' || k.hopTicks > 0 ? 0.12 : 0
  if (k.groundedTicks === 1 || drop > 0.18) view.squash = 1
  view.squash *= 0.82
  const squat = view.squash * 0.1
  view.body.rotation.z +=
    (lean - view.body.rotation.z) * (1 - Math.exp(-ticks / 5))
  view.body.rotation.x = Math.max(-0.036, Math.min(0.036, accel * 0.002))
  view.body.position.y = bob + hop - squat
  view.body.scale.set(1 + squat * 0.35, 1 - squat, 1 + squat * 0.2)
  let steerVis = Math.max(-1, Math.min(1, yawRate / 2.1))
  if (k.driftOn) steerVis = -(k.driftDir || 1) * 0.62 + steerVis * 0.28
  for (const pivot of view.pivots) pivot.rotation.y = -steerVis * 0.46
  for (let i = 0; i < view.spins.length; i++)
    view.spins[i].rotation.x = -view.travel / view.radii[i]
  const shrink = k.shrinkTicks > 0 ? 0.55 : 1
  view.root.scale.setScalar(shrink)
  view.animate(tick, v, steerVis * 0.5, k.boostTicks > 0 || k.starTicks > 0)
  const unfold = glideOpen * glideOpen * (3 - 2 * glideOpen)
  view.glider.visible = k.mode === 'glide' || glideOpen > 0.04
  view.glider.scale.set(
    0.14 + 0.86 * unfold,
    0.42 + 0.58 * unfold,
    0.18 + 0.82 * unfold,
  )
  view.glider.rotation.x = (1 - unfold) * 1.35
  view.glider.rotation.z = (1 - unfold) * 0.38
  view.glider.position.y = 1.7 + (1 - unfold) * 0.12
  view.prop.visible = k.inWater || propOpen > 0.04
  view.prop.rotation.z = t * 18
  view.prop.rotation.x = (1 - propOpen) * 1.15
  view.prop.scale.setScalar(
    Math.max(0.05, propOpen * propOpen * (3 - 2 * propOpen)),
  )
  view.eagle.visible = k.mode === 'rescue'
  if (k.mode === 'rescue') {
    view.eagle.position.y = 2.6 + Math.sin(t * 6) * 0.12
    view.eagle.rotation.z = Math.sin(t * 8) * 0.08
    view.root.position.y = k.y + 1.4
  }
  const leap = (k.leapTicks ?? 0) > 0 || k.mode === 'leap'
  view.fish.visible = leap
  if (leap) {
    view.fish.position.y = 0.35 + Math.sin(t * 10) * 0.08
    view.fish.rotation.z = Math.sin(t * 12) * 0.18
  }
  if (k.starTicks > 0) {
    const hue = (t * 2.4) % 1
    view.body.traverse((m) => {
      if (m instanceof T.Mesh && m.material instanceof T.MeshLambertMaterial)
        m.material.emissive.setHSL(hue, 0.7, 0.18)
    })
  } else if ((k.pieTicks ?? 0) > 0) {
    view.body.traverse((m) => {
      if (m instanceof T.Mesh && m.material instanceof T.MeshLambertMaterial)
        m.material.emissive.set('#a03070')
    })
  } else {
    view.body.traverse((m) => {
      if (m instanceof T.Mesh && m.material instanceof T.MeshLambertMaterial)
        m.material.emissive.setHex(0)
    })
  }
}

export function sparkColor(tier: number) {
  return SPARK[Math.max(0, Math.min(2, tier - 1))]
}
