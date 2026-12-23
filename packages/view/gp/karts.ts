import * as T from 'three'
import { ROLL_TICKS } from '../../gp/physics'
import { KART_SCALE } from '../../gp/stats'
import type { GpKart } from '../../gp/types'
import { type PartDetail, withDetail } from '../geometry'
import { buildKart } from '../kart'
import { KART_SHOWN } from './kart-shown'
import { type Bag, ink } from './mesh'
import { joint, Rig } from './rig'
import type { RoadSurface } from './surface'

/** One station of a wing: how far out, how high, and its chord. */
type Rib = [x: number, y: number, lead: number, trail: number, thick: number]

/** A wing on either side, lofted from its root to its tip. */
function wings(b: Bag, top: string, under: string, ribs: Rib[]) {
  const over = ink(top)
  const below = ink(under)
  for (const side of [-1, 1]) {
    const rows = ribs.map(([x, y, lead, trail, thick]) => {
      const crest = lead + (trail - lead) * 0.35
      return {
        lead: [x * side, y, lead] as const,
        trail: [x * side, y, trail] as const,
        crest: [x * side, y + thick, crest] as const,
        keel: [x * side, y - thick * 0.4, crest] as const,
      }
    })
    const face = (
      a: readonly [number, number, number],
      c: readonly [number, number, number],
      d: readonly [number, number, number],
      e: readonly [number, number, number],
      tone: T.Color,
      shade: number,
      flip: boolean,
    ) => {
      const v = [a, c, d, e].map((o) => b.vert(o[0], o[1], o[2], tone, shade))
      if (flip) b.quad(v[1], v[0], v[3], v[2])
      else b.quad(v[0], v[1], v[2], v[3])
    }
    for (let k = 0; k + 1 < rows.length; k++) {
      const p = rows[k]
      const q = rows[k + 1]
      const left = side < 0
      face(p.trail, q.trail, p.crest, q.crest, over, 1, left)
      face(p.crest, q.crest, p.lead, q.lead, over, 1.15, left)
      face(p.keel, q.keel, p.trail, q.trail, below, 0.9, left)
      face(p.lead, q.lead, p.keel, q.keel, below, 0.8, left)
    }
  }
}

function glider(seat: number) {
  const g = joint(null, 0, 1.75, 0.15, (b) => {
    const strut = (color: string, x: number, y: number, z: number) => {
      for (const side of [-1, 1])
        b.tube(color, side * 0.42, -0.95, 0.1, 0.05, side * x, y, z, 0.05, 3)
    }
    if (seat === 0) {
      // A swept kite with a fox's white-tipped tail.
      wings(b, '#ff5940', '#ffb08a', [
        [0, 0.12, -1.15, 0.75, 0.13],
        [1.15, 0.26, -0.55, 0.85, 0.1],
        [2.05, 0.42, 0.1, 0.95, 0.05],
      ])
      wings(b, '#fff3e0', '#fff3e0', [
        [2.04, 0.42, 0.1, 0.96, 0.06],
        [2.5, 0.56, 0.62, 1.05, 0.02],
      ])
      b.tube('#ff7a4a', 0, 0.16, 0.6, 0.12, 0, 0.3, 1.35, 0.24, 5)
      b.tube('#fff3e0', 0, 0.3, 1.35, 0.24, 0, 0.42, 1.95, 0.02, 5)
      strut('#3a2a30', 0.7, 0.14, -0.1)
    } else if (seat === 1) {
      // Long, thin sailplane wings with upturned tips.
      wings(b, '#e6f7ff', '#8fd0f2', [
        [0, 0.1, -0.5, 0.45, 0.12],
        [1.5, 0.2, -0.38, 0.4, 0.09],
        [2.4, 0.32, -0.18, 0.36, 0.05],
      ])
      wings(b, '#2f8cff', '#2f8cff', [
        [2.38, 0.32, -0.2, 0.38, 0.06],
        [2.62, 0.82, 0.12, 0.5, 0.02],
      ])
      wings(b, '#2f8cff', '#8fd0f2', [
        [0, 0.24, 1.15, 1.6, 0.05],
        [0.75, 0.3, 1.3, 1.62, 0.02],
      ])
      b.tube('#cfe9f7', 0, 0.14, -0.55, 0.16, 0, 0.24, 1.5, 0.05, 5)
      strut('#2a4a70', 0.8, 0.1, 0)
    } else if (seat === 2) {
      // A barnstormer's double wing.
      for (const y of [0.52, -0.12])
        wings(b, '#ffc427', '#e89a1c', [
          [0, y, -0.62, 0.5, 0.1],
          [1.35, y + 0.05, -0.56, 0.46, 0.09],
          [1.85, y + 0.09, -0.34, 0.36, 0.04],
        ])
      for (const side of [-1, 1]) {
        b.box('#6a4030', side * 1.3, 0.24, -0.3, 0.08, 0.62, 0.08)
        b.box('#6a4030', side * 1.3, 0.24, 0.22, 0.08, 0.62, 0.08)
        b.box('#5b3527', side * 0.95, 0.63, -0.05, 0.2, 0.05, 0.92)
      }
      strut('#6a4030', 0.42, -0.12, 0)
    } else {
      // A dragon's wings: ribs between scoops of skin.
      wings(b, '#20dda4', '#8df0c8', [
        [0, 0.08, -0.75, 0.62, 0.1],
        [0.62, 0.34, -0.82, 0.24, 0.08],
        [1.2, 0.46, -0.7, 0.72, 0.07],
        [1.62, 0.42, -0.42, 0.3, 0.05],
        [2.25, 0.28, 0.02, 0.78, 0.02],
      ])
      for (const side of [-1, 1]) {
        b.tube(
          '#c4ff39',
          0,
          0.16,
          -0.76,
          0.07,
          side * 1.2,
          0.52,
          -0.72,
          0.06,
          4,
        )
        b.tube(
          '#c4ff39',
          side * 1.2,
          0.52,
          -0.72,
          0.06,
          side * 2.25,
          0.3,
          0.02,
          0.03,
          4,
        )
        b.cone('#c4ff39', side * 1.2, 0.52, -0.72, 0.08, 0.3, 4)
      }
      strut('#12805e', 0.6, 0.24, -0.1)
    }
  })
  g.visible = false
  return g
}

/** Three twisted blades behind the kart, in the racer's metal. */
function prop(seat: number) {
  const metal = ['#e8b04a', '#d8e8f0', '#c98d52', '#c4ff39'][seat]
  const g = joint(null, 0, 0.42, 1.18, (b) => {
    const c = ink(metal)
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2
      const spot = (r: number, w: number, z: number) =>
        b.vert(
          Math.cos(a) * r - Math.sin(a) * w,
          Math.sin(a) * r + Math.cos(a) * w,
          z,
          c,
          z > 0 ? 1.1 : 0.85,
        )
      const v = [
        spot(0.08, -0.07, 0.07),
        spot(0.08, 0.07, -0.07),
        spot(0.56, -0.17, 0.05),
        spot(0.56, 0.17, -0.05),
      ]
      b.quad(v[0], v[1], v[2], v[3])
      b.quad(v[1], v[0], v[3], v[2])
    }
    b.tube('#2a3350', 0, 0, -0.2, 0.13, 0, 0, 0.12, 0.13, 5)
    b.tube(metal, 0, 0, 0.12, 0.13, 0, 0, 0.3, 0, 5)
  })
  g.visible = false
  return g
}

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

function model(seat: number, detail: PartDetail): Model {
  return withDetail(detail, () => {
    const kart = buildKart(seat, true)
    const root = new T.Group()
    root.add(kart.kart)
    kart.kart.scale.setScalar(KART_SCALE[seat] ?? 1)
    const wing = glider(seat)
    const screw = prop(seat)
    const { eagle, flaps } = eagleCarry()
    kart.kart.add(wing, screw, eagle)
    return { root, kart, glider: wing, prop: screw, eagle, flaps }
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
export function buildGpKart(
  seat: number,
  phone: boolean,
  shown = KART_SHOWN[seat],
): KartView {
  const levels: PartDetail[] = phone ? [1, 1, 2] : [0, 1, 2]
  const models = levels.map((d) => model(seat, d))
  return {
    ...models[0],
    rig: new Rig(
      models[0].root,
      models.map((m) => m.root),
      levels.map((d) => shown?.[d]),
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
  view.glider.position.y = 1.75 + (1 - open) * 0.12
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
  else if ((k.pieTicks ?? 0) > 0) glow.set('#a03070')
  else if (k.boostTicks > 0) glow.setRGB(0.1, 0.05, 0.01)
  else glow.setHex(0)
  view.rig.pose()
}
