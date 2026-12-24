import * as T from 'three'
import {
  type Clay,
  type Hue,
  limb,
  mix,
  type Rib,
  rise,
  split,
  type Triple,
} from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import { withDetail } from '../../../geometry'
import type { Frame } from '../../theme'
import { strokes, width } from './letters'

/**
 * What the hazards of this course are made of: the clay of the drivers and
 * their karts, so a wooden train is lacquered like a kart and a dog has a coat
 * like the one at the wheel. Every model stands on y = 0 and looks along -z.
 */

export type Make = (far: boolean) => T.Group
export const { sin, cos, PI, max, min, hypot, abs, floor, round } = Math
export const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v))
export { limb, mix, rise, split, MAT }
export type { Clay, Hue, Rib, Triple }

/**
 * A model drawn at the size of a driver, about a metre or two, and then made
 * `size` times as large with its fur and its weave.
 */
export function model(
  size: number,
  build: (root: T.Group) => void,
  o: { furry?: boolean; weave?: number; fine?: 0 | 1 | 2 } = {},
): Make {
  const make = () => {
    const root = new T.Group()
    build(root)
    root.scale.setScalar(size)
    return root
  }
  return (far) => {
    const root = withDetail(far ? 3 : (o.fine ?? 1), make)
    root.userData.doll = {
      weave: o.weave ?? 1,
      furry: o.furry ? 1 : 0,
      pelt: () => withDetail(2, make),
    }
    return root
  }
}

export function named<O extends T.Object3D>(o: O, name: string) {
  o.name = name
  return o
}
export const get = (o: T.Object3D, name: string) => o.getObjectByName(name)!

export const wood = (c: Clay, gloss = 0.6) => c.as(MAT.wood, gloss)
export const paint = (c: Clay, flakes = 0) => c.as(MAT.paint, 0.9, 0, flakes)
export const brass = (c: Clay) => c.as(MAT.metal, 0.85)
export const cloth = (c: Clay, wear = 0) => c.as(MAT.cloth, 0.3, 0, wear)
export const knit = (c: Clay) => c.as(MAT.knit, 0.2)
export const rubber = (c: Clay) => c.as(MAT.rubber, 0.4)
export const wet = (c: Clay, gloss = 0.85) => c.as(MAT.skin, gloss, 0, 0.6)
export const glow = (c: Clay, power = 0.5) => c.as(MAT.glow, power)
export const latex = (c: Clay) => c.as(MAT.latex, 0.9)
export const fuzz = (c: Clay, fur = 0.03) => c.as(MAT.fur, 0.3, fur)

/** A wire or a rope through a list of places. */
export const wire = (
  c: Clay,
  tone: Hue,
  r: number,
  pts: readonly Triple[],
  steps = pts.length * 3,
  sides = 8,
) =>
  c.skin(
    tone,
    pts.map(([x, y, z]): Rib => [x, y, z, r]),
    { steps, sides },
  )

/** Words cut out of board, in the middle of x = 0, with their feet on y = 0. */
export function letters(
  c: Clay,
  tone: Hue | ((letter: number) => Hue),
  text: string,
  size: number,
  deep = size * 0.18,
) {
  const px = size / 5
  const left = (-width(text) * px) / 2
  strokes(text, (col, row, run, letter) => {
    c.soft(
      typeof tone === 'function' ? tone(letter) : tone,
      left + (col + run / 2) * px,
      (4.5 - row) * px,
      0,
      run * px * 1.02,
      px * 1.06,
      deep,
      px * 0.12,
    )
  })
}

export type Eyes = {
  /** The middle of the right eye. */
  at: Triple
  r: number
  iris?: Hue
  white?: Hue
  lid: Hue
  /** What the lids are made of. */
  skin?: (c: Clay) => Clay
  big?: number
  slit?: number
  /** Turned outward. */
  out?: number
  up?: number
  size?: Triple
  /** One eye in the middle. */
  one?: boolean
  name?: string
}

/** A pair of eyes with lids. `gaze` moves them. */
export function eyes(parent: T.Object3D, e: Eyes) {
  const { r, out = 0.25, up = 0, name = '' } = e
  const skin = e.skin ?? ((c: Clay) => c.as(MAT.fur, 0.3))
  for (const s of e.one ? [1] : [1, -1]) {
    const socket = limb(parent, e.at[0] * s, e.at[1], e.at[2])
    socket.rotation.set(up, e.one ? 0 : -s * out, 0)
    if (e.size) socket.scale.set(...e.size)
    named(
      limb(socket, 0, 0, 0, (c) =>
        c.eye(
          e.iris ?? '#5a3317',
          e.white ?? '#ffffff',
          r,
          e.big ?? 0.7,
          e.slit,
        ),
      ),
      `${name}eye${s}`,
    )
    for (const top of [1, -1])
      named(
        limb(socket, 0, 0, 0, (c) => {
          const p = skin(c).at(0, 0, 0, top > 0 ? {} : { z: PI })
          const k = r * 1.08
          p.dome(
            (_x, y) => split(e.lid, '#1c1418', (0.1 - y) * 5),
            0,
            0,
            0,
            k,
            k,
            k,
            0,
            undefined,
            true,
          )
        }),
        `${name}${top > 0 ? 'lid' : 'low'}${s}`,
      )
  }
}

/** Where a pair of eyes looks, and how far they are shut: 0 wide, 1 closed. */
export function gaze(
  o: T.Object3D,
  t: number,
  { shut = 0.12, x = 0, y = 0, name = '', blink = true } = {},
) {
  const beat = (t + o.id * 1.7) % 3.7
  const wink = blink ? max(0, 1 - abs(beat - 0.08) / 0.08) : 0
  const open = (1 - clamp(shut)) * (1 - wink)
  for (const s of [1, -1]) {
    const ball = o.getObjectByName(`${name}eye${s}`)
    if (!ball) continue
    ball.rotation.set(-y, -x, 0)
    get(o, `${name}lid${s}`).rotation.x = -0.3 + 1.32 * min(1.05, open)
    get(o, `${name}low${s}`).rotation.x = -0.34 - 0.62 * min(1, open * 2.4)
  }
}

/** Turns an angle toward another by the short way. */
export function toward(a: number, b: number, by: number) {
  const d = ((((b - a + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI
  return a + clamp(d, -by, by)
}

/** Which way something faces that crosses the road, for a model of -z. */
export const across = (v: number) => (v > 0 ? -PI / 2 : PI / 2)

/** Steady noise of the clock between -1 and 1. */
export const sway = (t: number, seed = 0) =>
  0.5 * sin(t * 1.3 + seed * 5.1) +
  0.3 * sin(t * 2.17 + seed * 2.3) +
  0.2 * sin(t * 3.7 + seed * 9.7)

/** Up fast, over a little, and back: for things that were hit. */
export const boing = (u: number) => sin(u * PI * 3) * u * u

export type Play = (o: T.Object3D, f: Frame) => void
