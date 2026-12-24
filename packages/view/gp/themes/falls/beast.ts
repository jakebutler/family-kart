// What all the animals of the falls have in common.
import * as T from 'three'
import type { Beat, Figure } from '../../../cast/figure'
import { limb, type Triple } from '../../../cast/clay'
import { withDetail } from '../../../geometry'
import { stir } from '../../jojo'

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

/** Several levels of one model, with fur. A giant's `weave` is finer. */
export function creature(far: boolean, make: () => T.Group, weave = 1.4) {
  const root = withDetail(far ? 3 : 0, make)
  root.userData.doll = { weave, furry: 1, pelt: () => withDetail(1, make) }
  return root
}

/** Remembers a value and follows it, a little late. */
export class Trail {
  v = 0
  to(aim: number, dt: number, rate = 8) {
    this.v += (aim - this.v) * (1 - Math.exp(-dt * rate))
    return this.v
  }
}
