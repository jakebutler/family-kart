// What karts wear for a flight: two boosters on the way up, which drop off
// half way, a heat shield on the way down, and a parachute at its end.
import * as T from 'three'
import type { GpKart } from '../../../../gp/types'
import { type Actor, actor, part } from '../../cast'
import { ease, KIND } from '../../mesh'
import { joint } from '../../rig'
import { hoop, lathe } from '../../shapes'
import { C } from './draw'

const TAU = Math.PI * 2
const HUES = ['#ff8b3d', '#1fa7a0', '#ffc42e', '#e5382f', '#2f7fd0', '#ff6fa0']

/** Along z, tail at +z, as a kart drives towards -z. */
function boosters(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 10 : 26
  for (const s of [-1, 1])
    joint(root, 0, 0, 0, (b) => {
      const from = b.pos.length
      b.kind = KIND.gloss
      lathe(
        b,
        (j) => (j === 2 ? C.teal : j > 3 ? C.orange : '#f7f4ec'),
        0,
        -1.5,
        0,
        [
          [0.26, 0],
          [0.32, 0.12],
          [0.32, 0.6],
          [0.32, 0.9],
          [0.32, 2.2],
          [0.24, 2.7],
          [0.1, 3.05],
          [0, 3.12],
        ],
        n,
      )
      b.kind = KIND.steel
      lathe(
        b,
        (j) => (j > 1 ? '#20262f' : '#aab4c1'),
        0,
        -1.95,
        0,
        [
          [0.34, 0],
          [0.2, 0.36],
          [0.16, 0.5],
          [0, 0.5],
        ],
        n,
      )
      if (!far)
        for (const y of [-0.9, 0.5])
          hoop(b, '#8b96a5', 0, y, 0, 0.34, 0.05, 0.16, n)
      b.box('#5b6675', -s * 0.42, 0, 0, 0.34, 0.8, 0.16)
      b.rework(from, (v) => v.set(v.x + s * 1.42, v.z + 0.62, -v.y))
      b.kind = KIND.plain
    }).name = s < 0 ? 'left' : 'right'
  return root
}

/** A round shield that glows, and a canopy that opens above. */
function landing(tone: string) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    const n = far ? 12 : 30
    joint(root, 0, 0.45, -1.7, (b) => {
      const from = b.pos.length
      b.kind = KIND.rock
      lathe(
        b,
        (j) => (j < 2 ? '#3a2c28' : '#5b3a2a'),
        0,
        0,
        0,
        [
          [1.45, 0],
          [1.5, 0.1],
          [1.3, 0.24],
          [0.8, 0.42],
          [0, 0.5],
        ],
        n,
      )
      b.kind = KIND.plain
      b.glow = 1
      lathe(
        b,
        (j) => ['#ff4a1e', '#ff8a2e', '#ffe0a0'][j],
        0,
        0.02,
        0,
        [
          [1.36, 0.24],
          [1.1, 0.36],
          [0.6, 0.49],
          [0, 0.53],
        ],
        n,
      )
      b.glow = 0
      b.rework(from, (v) => v.set(v.x, v.z, -v.y))
    }).name = 'shield'
    joint(root, 0, 0, 0, (b) => {
      const gores = 12
      const sides = far ? 12 : 48
      const paint = (_: number, k: number) =>
        Math.floor((k * gores) / sides) % 2 ? tone : '#fffaf0'
      b.kind = KIND.fabric
      const skin: [number, number][] = [
        [3, 0],
        [3.05, 0.5],
        [2.7, 1.2],
        [1.9, 1.85],
        [0.9, 2.2],
        [0.3, 2.28],
      ]
      lathe(b, paint, 0, 5.4, 0, skin, sides)
      lathe(
        b,
        paint,
        0,
        5.36,
        0,
        [...skin].reverse().map(([r, y]) => [r * 0.985, y] as [number, number]),
        sides,
      )
      b.kind = KIND.plain
      for (let i = 0; i < (far ? 6 : gores); i++) {
        const a = (i / (far ? 6 : gores)) * TAU
        b.tube(
          '#e9e4d6',
          0,
          0,
          0,
          0.025,
          Math.cos(a) * 3,
          5.42,
          Math.sin(a) * 3,
          0.018,
          4,
        )
      }
    }).name = 'chute'
    return root
  }
}

type Set = { up: Actor; down: Actor }
let sets: Set[] = []

export function gear(phone: boolean) {
  sets = Array.from({ length: phone ? 4 : 10 }, (_, i) => ({
    up: actor(boosters, phone, 6),
    down: actor(landing(HUES[i % 6]), phone, 9),
  }))
  return sets.flatMap(({ up, down }) => {
    up.reach = down.reach = 190
    // Whoever flies right behind may not fill the lens with it.
    up.lens = up.radius + 6
    down.lens = down.radius + 6
    up.rig.shine.value = 0.5
    return [up, down]
  })
}

const f = new T.Vector3()
const r = new T.Vector3()
const u = new T.Vector3()
const m = new T.Matrix4()

/** Turns a model so that its -z points the way that a kart flies. */
function along(o: T.Object3D, k: GpKart) {
  f.set(k.vx, k.vy, k.vz)
  if (f.lengthSq() < 1) f.set(Math.sin(k.yaw), 0, -Math.cos(k.yaw))
  f.normalize()
  r.set(Math.cos(k.yaw), 0, Math.sin(k.yaw))
  u.crossVectors(r, f).normalize()
  if (u.lengthSq() < 0.5) u.set(0, 1, 0)
  r.crossVectors(f, u)
  m.makeBasis(r, u, f.negate())
  o.quaternion.setFromRotationMatrix(m)
  o.position.set(k.x, k.y, k.z)
}

/** Half way up, as in the fire of fx.ts. */
export const SPLIT = 0.52

/** Call it after the karts have moved, once a frame. */
export function wear(
  karts: readonly GpKart[],
  launch: number,
  landing: number,
  t: number,
) {
  karts.forEach((k, i) => {
    const set = sets[i]
    if (!set) return
    const at = k.rideU ?? 0
    if (k.ride === launch && at < SPLIT + 0.2) {
      const { up } = set
      const o = up.rig.root
      along(o, k)
      const off = Math.max(0, at - SPLIT) / 0.2
      for (const [s, name] of [
        [-1, 'left'],
        [1, 'right'],
      ] as const) {
        const b = part(o, name)
        // They swing out and fall behind.
        b.position.set(s * off * 9, -off * 5, off * off * 46)
        b.rotation.set(off * 4 * s, s * -off * 1.6, off * 3)
      }
      up.at.set(k.x, k.y, k.z)
      up.live = true
      up.rig.pose()
    }
    const down = k.ride === landing
    if (!down || at < 0.02) return
    const { down: a } = set
    const o = a.rig.root
    along(o, k)
    const shield = part(o, 'shield')
    const hot = ease(0.03, 0.1, at) * (1 - ease(0.66, 0.74, at))
    shield.visible = hot > 0.02
    shield.scale.setScalar(Math.max(0.02, hot))
    const chute = part(o, 'chute')
    const open = ease(0.7, 0.8, at)
    chute.visible = open > 0.01
    // It pulls up and a little back, whatever way the kart points.
    chute.quaternion.copy(o.quaternion).invert()
    f.set(-k.vx, -k.vy, -k.vz).normalize()
    u.set(0, 1, 0).addScaledVector(f, 0.3).normalize()
    r.set(0, 1, 0)
    chute.quaternion.multiply(q.setFromUnitVectors(r, u))
    const flap = 1 + Math.sin(t * 9 + i) * 0.04
    chute.scale.set(open * flap, 0.3 + 0.7 * open, open * flap)
    chute.position.set(0, 1, 0)
    a.at.set(k.x, k.y + 4, k.z)
    a.live = true
    a.rig.pose()
  })
}
const q = new T.Quaternion()
