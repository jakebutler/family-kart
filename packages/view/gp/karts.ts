import * as T from 'three'
import type { GpKart } from '../../gp/types'
import { buildKart } from '../kart'
import { box, batch } from '../geometry'
import { dummy } from './mesh'

const SCALE = [1.0, 0.9, 1.14, 0.98]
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
  wheels: T.Group
  glider: T.Group
  prop: T.Group
  eagle: T.Group
  fish: T.Mesh
  animate: ReturnType<typeof buildKart>['animate']
  spin: T.Mesh[]
}

export function buildGpKart(seat: number): KartView {
  const built = buildKart(seat)
  const root = new T.Group()
  root.add(built.kart)
  built.kart.scale.setScalar(SCALE[seat] ?? 1)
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
  const spin: T.Mesh[] = []
  const rim = ['#ffbc28', '#41f5ff', '#feb32a', '#b3ff29'][seat]
  const spots = [
    [-0.71, 0.32, -0.63],
    [0.71, 0.32, -0.63],
    [-0.71, 0.36, 0.63],
    [0.71, 0.36, 0.63],
  ]
  for (const [x, y, z] of spots) {
    const hub = new T.Mesh(
      new T.TorusGeometry(0.16, 0.035, 5, 8),
      new T.MeshLambertMaterial({ color: rim, flatShading: true }),
    )
    hub.rotation.y = Math.PI / 2
    hub.position.set(x, y, z)
    built.kart.add(hub)
    spin.push(hub)
  }
  return {
    root,
    body: built.body,
    wheels: built.wheels,
    glider: gld,
    prop: pr,
    eagle: eg,
    fish,
    animate: built.animate,
    spin,
  }
}

export function poseKart(
  view: KartView,
  k: GpKart,
  tick: number,
  t: number,
  glideOpen: number,
  propOpen: number,
) {
  const v = Math.hypot(k.vx, k.vz)
  view.root.position.set(k.x, k.y + 0.02, k.z)
  let yaw = k.yaw
  let pitch = k.pitch
  let roll = k.roll
  if (k.mode === 'spin') yaw += (tick % 20) * 0.31
  if (k.trickPending || k.mode === 'air') {
    if (k.trickKind)
      pitch += Math.sin(Math.min(1, k.airTicks / 18) * Math.PI) * 0.8
  }
  view.root.rotation.set(pitch, -yaw, roll, 'YXZ')
  const lean = Math.max(
    -0.18,
    Math.min(0.18, -k.yawRate * 0.12 + k.driftAngle * 0.35),
  )
  const bob = Math.sin(t * 14) * Math.min(0.04, v * 0.002)
  const hop = k.mode === 'air' || k.hopTicks > 0 ? 0.12 : 0
  view.body.rotation.z = lean
  view.body.position.y = bob + hop
  const shrink = k.shrinkTicks > 0 ? 0.55 : 1
  view.root.scale.setScalar(shrink)
  view.animate(tick, v, k.yawRate, k.boostTicks > 0 || k.starTicks > 0)
  const spinA = t * v * 1.8
  for (const hub of view.spin) hub.rotation.x = spinA
  view.glider.visible = k.mode === 'glide' || glideOpen > 0.05
  view.glider.scale.set(glideOpen, 1, glideOpen)
  view.glider.rotation.x = (1 - glideOpen) * 1.1
  view.prop.visible = k.inWater || propOpen > 0.05
  view.prop.rotation.z = t * 18
  view.prop.scale.setScalar(Math.max(0.05, propOpen))
  view.eagle.visible = k.mode === 'rescue'
  if (k.mode === 'rescue') {
    view.eagle.position.y = 2.6 + Math.sin(t * 6) * 0.12
    view.root.position.y = k.y + 1.4
  }
  const leap = (k.leapTicks ?? 0) > 0 || k.mode === 'leap'
  view.fish.visible = leap
  if (leap) view.fish.position.y = 0.35 + Math.sin(t * 10) * 0.08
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

void dummy
