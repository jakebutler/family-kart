import * as T from 'three'
import { hash, ink } from './kinds'
import type { Bag } from './mesh'

/**
 * Things of which there are many: trees, bushes and people. A model is drawn
 * once for each level of detail and then stamped wherever it is wanted, turned,
 * stretched and in colours of its own. One that is close is rich, and one at
 * the horizon costs next to nothing. Between levels it fades from one to the
 * other, so that nothing pops.
 */

/** Limbs that move by themselves: see CLONE_PARS. */
export const LIMB = {
  none: 0,
  left: 1,
  right: 2,
  head: 3,
} as const

export type Model = {
  key: string
  /**
   * Draws it standing at 0, 0, 0. Level 0 is the finest. Colours that differ
   * from one to the next are drawn with `b.slot`.
   */
  draw(b: Bag, level: number): void
  /**
   * Metres up to which each level is shown, for a thing of its own size on a
   * large screen. The last is Infinity, or where it vanishes for good.
   */
  reach: readonly number[]
  /** What `b.slot` 1 to 4 stand for, if the stamp does not say. */
  hues: readonly string[]
  /** Metres that it covers from its foot in any direction. */
  size: number
  /** Grows in such numbers that far off nobody misses one of them. */
  wild?: boolean
}

export type Stamp = {
  x?: number
  y?: number
  z?: number
  /** Radians about the upright axis. */
  turn?: number
  /** Leans over to its side. */
  lean?: number
  /** Stretches it: one number, or one for each axis. */
  size?: number | readonly [number, number, number]
  hues?: readonly (string | T.Color | undefined)[]
  /** 0 to 1. Keeps neighbours out of step. By its place if not given. */
  phase?: number
}

/** One that was stamped: where in the world, and how. */
export type Spot = {
  model: Model
  /** Corners in the bag before it, for `rework`. */
  after: number
  at: T.Vector3
  turn: T.Quaternion
  size: T.Vector3
  hues: number[]
  phase: number
  /** Rooms that see it: see `Plot.seenFrom`. */
  rooms?: number
}

const e3 = new T.Euler()
const v3 = new T.Vector3()
const tone = new T.Color()

export function spotOf(
  model: Model,
  after: number,
  s: Stamp,
  frame: T.Matrix4 | null,
): Spot {
  const at = new T.Vector3(s.x ?? 0, s.y ?? 0, s.z ?? 0)
  const turn = new T.Quaternion().setFromEuler(
    e3.set(0, s.turn ?? 0, s.lean ?? 0, 'YXZ'),
  )
  const [a, b, c] =
    typeof s.size === 'object'
      ? s.size
      : [s.size ?? 1, s.size ?? 1, s.size ?? 1]
  const size = new T.Vector3(a, b, c)
  if (frame) {
    const q = new T.Quaternion()
    frame.decompose(v3, q, tmp)
    at.applyMatrix4(frame)
    turn.premultiply(q)
    size.multiply(tmp)
  }
  return {
    model,
    after,
    at,
    turn,
    size,
    hues: model.hues.map((c, i) => ink(s.hues?.[i] ?? c).getHex()),
    phase: s.phase ?? hash(at.x * 0.37 + at.z * 0.73),
  }
}
const tmp = new T.Vector3()
const ACROSS = new T.Vector3(1, 0, 0)

/** Levels drawn into bags, for bags that take the triangles themselves. */
const known = new WeakMap<Model, (Bag | undefined)[]>()

function levelOf(m: Model, level: number, blank: () => Bag) {
  let all = known.get(m)
  if (!all) known.set(m, (all = []))
  return (all[level] ??= sketch(blank(), m, level))
}

/** Draws one level of a model into an empty bag. */
export function sketch(b: Bag, m: Model, level: number) {
  b.fine = [1, 0.6, 0.35][level] ?? 0
  b.away = level ? m.reach[level - 1] : 0
  m.draw(b, level)
  return b
}

/**
 * Puts the triangles of a model into a bag, for models that move and for
 * everything else that is not part of a course.
 */
export function inline(
  b: Bag,
  spot: Spot,
  level: number,
  /** Makes an empty bag. */
  blank: () => Bag,
) {
  const { model, at, turn, size, hues } = spot
  const from = levelOf(model, Math.min(level, model.reach.length - 1), blank)
  const n = from.corners
  const base = b.corners
  const pos = from.pos.raw
  const col = from.col.raw
  const fx = from.fx.raw
  const nor = from.nor.raw
  const paint = hues.map((h) => new T.Color(h))
  const slots = new Float32Array(n)
  const limbs = new Uint8Array(n)
  const { raw: lane, length } = from.lane
  for (let i = 0; i < length; i += 3) {
    slots[lane[i]] = lane[i + 1]
    limbs[lane[i]] = lane[i + 2]
  }
  // Nothing moves their arms here, so some hold them up for good.
  const lifts = [0, 1].map((k) => {
    const mood = hash(spot.phase * 91 + k * 0.7)
    return mood < 0.3 ? -0.15 : -2.2 - mood * 0.7
  })
  const P = b.pos.room(n * 3)
  const C = b.col.room(n * 3)
  const F = b.fx.room(n * 4)
  const N = b.nor.room(n * 4)
  for (let i = 0; i < n; i++) {
    v3.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
    const arm = limbs[i] === LIMB.left || limbs[i] === LIMB.right
    const lift = lifts[limbs[i] === LIMB.left ? 0 : 1]
    if (arm) {
      v3.y -= 1.36
      v3.applyAxisAngle(ACROSS, lift)
      v3.y += 1.36
    }
    v3.multiply(size)
      .applyQuaternion(turn)
      .add(at)
      .toArray(b.pos.raw, P + i * 3)
    const slot = Math.floor(slots[i])
    if (slot) {
      tone.copy(paint[slot - 1] ?? paint[0])
      if (paint[slot]) tone.lerp(paint[slot], slots[i] - slot)
    } else tone.setRGB(1, 1, 1)
    b.col.raw[C + i * 3] = col[i * 3] * tone.r
    b.col.raw[C + i * 3 + 1] = col[i * 3 + 1] * tone.g
    b.col.raw[C + i * 3 + 2] = col[i * 3 + 2] * tone.b
    for (let c = 0; c < 4; c++) b.fx.raw[F + i * 4 + c] = fx[i * 4 + c]
    b.fx.raw[F + i * 4 + 1] = (fx[i * 4 + 1] + spot.phase) % 1
    v3.set(nor[i * 4], nor[i * 4 + 1], nor[i * 4 + 2])
    if (v3.lengthSq() > 0) {
      if (arm) v3.applyAxisAngle(ACROSS, lift)
      v3.divide(size).applyQuaternion(turn).normalize()
      for (let c = 0; c < 3; c++)
        b.nor.raw[N + i * 4 + c] = Math.round(v3.getComponent(c) * 32767)
      b.nor.raw[N + i * 4 + 3] = 0
    } else for (let c = 0; c < 4; c++) b.nor.raw[N + i * 4 + c] = nor[i * 4 + c]
  }
  const { raw: idx, length: count } = from.idx
  const I = b.idx.room(count)
  for (let i = 0; i < count; i++) b.idx.raw[I + i] = idx[i] + base
}
