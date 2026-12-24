// What all the animals of the falls have in common.
import * as T from 'three'
import type { Field } from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import type { Beat, Figure } from '../../../cast/figure'
import {
  thriftily,
  type Clay,
  type Hue,
  limb,
  type Rib,
  type Triple,
} from '../../../cast/clay'
import { type PartDetail, withDetail } from '../../../geometry'
import type { Actor } from '../../cast'
import { Doll, isClay } from '../../doll'
import { stir } from '../../jojo'
import { pen, withFine } from '../../mesh'
import { Rig } from '../../rig'
import type { Steps } from '../../steps'

export const wave = Math.sin
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
/** 0 before `a`, 1 after `b`, and smooth between. */
export function glide(a: number, b: number, v: number) {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
/** Shoots past its aim and settles, like a spring. For 0 to 1. */
export const over = (u: number, much = 1.7) => {
  const v = Math.max(0, Math.min(1, u)) - 1
  return 1 + (much + 1) * v * v * v + much * v * v
}

/** A body to hang a face on, without a seat. */
export function frame(
  parent: T.Object3D,
  hips: Triple,
  neck: [number, number],
): Figure {
  const root = limb(parent, ...hips)
  const torso = limb(root, 0, 0, 0)
  const head = limb(torso, 0, neck[0], neck[1])
  return {
    root,
    torso,
    head,
    arms: [limb(null, 0, 0, 0), limb(null, 0, 0, 0)],
    skull: { y: 0.26, z: 0, w: 0.46, h: 0.37, d: 0.41 },
    chest: { w: 0.8, d: 0.66, neck, collar: 0.42 },
    crown: 0.4,
    moves: [],
    late: [],
  }
}

/** Gives a model a face that moves: see `stir` in jojo.ts. */
export function enliven(o: T.Object3D, f: Figure) {
  const b: Beat = {
    t: 0,
    pace: 0,
    turn: 0,
    lag: 0,
    boost: 0,
    joy: 0,
    woe: 0,
    air: 0,
    look: 0,
    steps: 0,
    fresh: true,
  }
  o.userData.life = { f, b, last: -1 }
  stir(o, 0)
}
export { stir }

/**
 * Several levels of one model, with fur. A giant's `weave` is finer. Nobody
 * comes as near to a beast as to a driver, so it starts at the second level.
 */
export function creature(far: boolean, make: () => T.Group, weave = 1.4) {
  const root = withDetail(far ? 3 : 1, make)
  root.userData.doll = { weave, furry: 1, pelt: () => withDetail(2, make) }
  return root
}

type Make = (far: boolean) => T.Group
/** How round the version for afar is, as a share of the one near by. */
const AFAR = 0.34
/** Models that `raise` can put together one piece at a time. */
const pieces = new WeakMap<
  Make,
  { parts: Piece[]; share: number; weave: number }
>()
export type Piece = (root: T.Group) => void

/** A creature, or a crowd, that is built of pieces. */
export function crowd(parts: Piece[], share = 1, weave = 1.4): Make {
  const make = (far: boolean) =>
    creature(
      far,
      () => {
        const root = new T.Group()
        for (const part of parts) thriftily(share, () => part(root))
        return root
      },
      weave,
    )
  pieces.set(make, { parts, share, weave })
  return make
}

/** An actor with a pause after each piece of each of its versions. */
export function* raise(
  make: Make,
  phone: boolean,
  radius: number,
  name = 'actor',
): Steps<Actor> {
  const kit = pieces.get(make)
  const model = function* (far: boolean, level: PartDetail) {
    if (!kit) return make(far)
    const root = new T.Group()
    for (const part of kit.parts) {
      withDetail(level, () => thriftily(kit.share, () => part(root)))
      yield name
    }
    return root
  }
  const near = yield* model(phone, phone ? 3 : 1)
  if (kit) near.userData.doll = { weave: kit.weave, furry: 1 }
  yield name
  const models = [near]
  const own = near.userData.doll as { pelt?: T.Group | (() => T.Group) }
  if (!phone) {
    // The coat of fur grows on a version in between.
    if (kit) own.pelt = yield* model(false, 2)
    else if (own && typeof own.pelt === 'function') own.pelt = own.pelt()
    yield name
    models.push(
      kit ? yield* model(true, 3) : withFine(pen.fine * AFAR, () => make(true)),
    )
    yield name
  }
  const rig = isClay(near)
    ? yield* Doll.steps(near, models)
    : new Rig(near, models)
  return { rig, at: new T.Vector3(), radius, live: false }
}

/** Remembers a value and follows it, a little late. */
export class Trail {
  v = 0
  to(aim: number, dt: number, rate = 8) {
    this.v += (aim - this.v) * (1 - Math.exp(-dt * rate))
    return this.v
  }
}

type Tone = Hue | ((x: number, y: number, z: number) => Hue)
type Coat = {
  /** How many locks, how long, and half as wide as what. */
  n: number
  long: number
  wide: number
  /** Which way hair falls, and how far it stands off. */
  fall?: Triple
  lift?: number
  /** 0 to 1: how long hair is here. 0 leaves the place bare. */
  where?: (x: number, y: number, z: number) => number
}

/** One lock, without fur of its own, which would be drawn in layers: flat at its root, and hanging at its tip. */
function lock(
  p: Clay,
  tone: Tone,
  at: Triple,
  way: Triple,
  out: Triple,
  long: number,
  wide: number,
) {
  const [x, y, z] = at
  const size = Math.hypot(...way) || 1
  const [a, b, c] = way.map((v) => (v / size) * long)
  // Across the lock is square to its way and to the skin.
  const across: Triple = [
    b * out[2] - c * out[1],
    c * out[0] - a * out[2],
    a * out[1] - b * out[0],
  ]
  const paint =
    typeof tone === 'function'
      ? (_u: number, _a: number, px: number, py: number, pz: number) =>
          tone(px, py, pz)
      : tone
  p.skin(
    paint,
    [
      [
        x - a * 0.12 - out[0] * wide * 0.6,
        y - b * 0.12 - out[1] * wide * 0.6,
        z - c * 0.12 - out[2] * wide * 0.6,
        wide * 0.7,
        wide * 0.5,
      ],
      [x + a * 0.3, y + b * 0.3, z + c * 0.3, wide, wide * 0.6],
      [
        x + a * 0.68,
        y + b * 0.68 - long * 0.03,
        z + c * 0.68,
        wide * 0.62,
        wide * 0.4,
      ],
      [x + a, y + b - long * 0.1, z + c, 0, 0],
    ],
    // Hundreds of them: no more corners than these ribs.
    { straight: true, sides: 4, across },
  )
}

/** Shaggy hair on a shape, as evenly as seeds in a sunflower. */
export function shag(
  c: Clay,
  tone: Tone,
  form: Field,
  from: Triple,
  reach: number,
  coat: Coat,
) {
  const { n, long, wide, fall = [0, -1, 0], lift = 0.35, where } = coat
  const p = c.as(MAT.fur, 0.25, 0, 0.75)
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2
    const r = Math.sqrt(1 - y * y)
    const a = i * 2.39996
    const d: Triple = [Math.cos(a) * r, y, Math.sin(a) * r]
    let t = reach
    for (let k = 0; k < 24; k++)
      t -=
        form(from[0] + d[0] * t, from[1] + d[1] * t, from[2] + d[2] * t) * 0.9
    if (t < 0.02) continue
    const at: Triple = [
      from[0] + d[0] * t,
      from[1] + d[1] * t,
      from[2] + d[2] * t,
    ]
    const share = where?.(...at) ?? 1
    if (share < 0.1) continue
    const e = 0.02
    const out: Triple = [
      form(at[0] + e, at[1], at[2]) - form(at[0] - e, at[1], at[2]),
      form(at[0], at[1] + e, at[2]) - form(at[0], at[1] - e, at[2]),
      form(at[0], at[1], at[2] + e) - form(at[0], at[1], at[2] - e),
    ].map((v) => v / e / 2) as Triple
    // Along the skin, and a little off it.
    const down = fall[0] * out[0] + fall[1] * out[1] + fall[2] * out[2]
    const sway = 0.3 * wave(i * 7.7)
    const way: Triple = [
      fall[0] - out[0] * (down - lift) + sway * out[2],
      fall[1] - out[1] * (down - lift),
      fall[2] - out[2] * (down - lift) - sway * out[0],
    ]
    const size = share * (0.75 + 0.5 * Math.abs(wave(i * 5.3 + 1)))
    lock(p, tone, at, way, out, long * size, wide * (0.7 + 0.3 * size))
  }
}

/** Shaggy hair round an arm or a leg that was drawn with these ribs. */
export function sleeve(c: Clay, tone: Tone, ribs: readonly Rib[], coat: Coat) {
  const { n, long, wide, lift = 0.35, where } = coat
  const p = c.as(MAT.fur, 0.25, 0, 0.75)
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * (ribs.length - 1.001)
    const k = Math.floor(u)
    const [a, b] = [ribs[k], ribs[k + 1]]
    const v = u - k
    const mid = (o: 0 | 1 | 2) => lerp(a[o], b[o], v)
    const w = lerp(a[3], b[3], v)
    const d = lerp(a[4] ?? a[3], b[4] ?? b[3], v)
    const turn = i * 2.39996
    const out: Triple = [Math.cos(turn), 0, Math.sin(turn)]
    const at: Triple = [
      mid(0) + out[0] * w * 0.96,
      mid(1),
      mid(2) + out[2] * d * 0.96,
    ]
    const share = where?.(...at) ?? 1
    if (share < 0.1) continue
    const along: Triple = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const size = Math.hypot(...along) || 1
    const way = along.map((q, o) => q / size + out[o] * lift) as Triple
    const s = share * (0.75 + 0.5 * Math.abs(wave(i * 5.3 + 1)))
    lock(p, tone, at, way, out, long * s, wide * (0.7 + 0.3 * s))
  }
}
