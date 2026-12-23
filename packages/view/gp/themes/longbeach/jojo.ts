import * as T from 'three'
import { type Bag, ink } from '../../mesh'
import { joint } from '../../rig'
import { ball, plate } from '../../shapes'
import { MAT } from './kit'

/** Fur, belly and ears. Change these three if the real one looks different. */
export const FUR = '#b98a5e'
export const BELLY = '#f6e6cd'
const EAR = '#f2a7a4'
const DARK = '#9c7049'
const NOSE = '#e8787a'

/**
 * Jojo, a very fat rabbit. He sits about 2.6 units wide and 3.4 high, looks
 * along +z and is seldom in a hurry.
 */
export function body(b: Bag, far: boolean) {
  const n = far ? 8 : 14
  const r = far ? 5 : 8
  // A pear that has settled.
  ball(b, FUR, 0, 1.02, -0.05, 1.66, 1.1, n, r)
  ball(b, FUR, 0, 1.72, 0, 1.24, 0.82, n, r)
  ball(b, BELLY, 0, 1.05, 0.42, 1.3, 0.96, n, r)
  if (far) return
  // Rolls at the waist.
  for (const s of [-1, 1]) {
    ball(b, FUR, s * 1.2, 0.62, 0.42, 0.66, 0.62, 9, 6)
    // Big flat feet, seen from below.
    const from = b.pos.length
    ball(b, BELLY, 0, 0, 0, 0.36, 0.52, 8, 6)
    for (const [x, y] of [
      [-0.16, 0.3],
      [0, 0.38],
      [0.16, 0.3],
    ])
      ball(b, NOSE, x, y, 0.28, 0.075, 0.075, 6, 4)
    ball(b, NOSE, 0, -0.1, 0.26, 0.17, 0.17, 7, 4)
    b.rework(from, (v) =>
      v.set(
        s * 0.98 + v.x * 1.05 + v.y * s * 0.22,
        0.46 + v.y * 1.05,
        1.62 + v.z * 0.6,
      ),
    )
  }
  // A tail like a powder puff.
  ball(b, BELLY, 0, 0.7, -1.66, 0.42, 0.42, 8, 5)
}

/** One tiny paw on a big belly. */
export function paw(b: Bag, far: boolean) {
  ball(b, FUR, 0, 0, 0, 0.24, 0.34, far ? 5 : 8, far ? 3 : 5)
  ball(b, BELLY, 0, -0.2, 0.08, 0.19, 0.17, far ? 5 : 8, far ? 3 : 5)
}

/** The head, its middle at 0. Ears and lids are apart. */
export function head(b: Bag, far: boolean) {
  const n = far ? 8 : 12
  ball(b, FUR, 0, 0.02, 0, 0.86, 0.72, n, far ? 5 : 7)
  // Cheeks that rest on the chest.
  for (const s of [-1, 1])
    ball(b, FUR, s * 0.5, -0.26, 0.22, 0.56, 0.44, far ? 6 : 10, far ? 4 : 6)
  ball(b, BELLY, 0, -0.17, 0.62, 0.42, 0.32, far ? 6 : 10, far ? 4 : 6)
  ball(b, BELLY, 0, -0.52, 0.2, 0.46, 0.24, far ? 6 : 10, far ? 4 : 6)
  ball(b, NOSE, 0, 0, 1.0, 0.15, 0.1, 6, 4)
  if (far) return
  b.box('#6a4632', 0, -0.14, 1.05, 0.03, 0.17, 0.03)
  for (const s of [-1, 1]) {
    b.box('#6a4632', s * 0.09, -0.25, 1.02, 0.2, 0.04, 0.03, { z: s * 0.5 })
    // Teeth.
    b.box('#ffffff', s * 0.055, -0.36, 0.96, 0.1, 0.16, 0.05)
    // Whiskers.
    for (const k of [-1, 0, 1])
      b.box('#fffaf0', s * 0.62, -0.14 + k * 0.08, 0.74, 0.52, 0.018, 0.018, {
        z: s * k * 0.16,
        y: s * 0.35,
      })
    // Rosy cheeks.
    ball(b, '#eca58c', s * 0.6, -0.2, 0.55, 0.16, 0.11, 7, 4)
  }
}

/** Calm, dark eyes with one glint each. */
export function eyes(b: Bag, far: boolean) {
  for (const s of [-1, 1]) {
    ball(
      b,
      '#2b1d1a',
      s * 0.39,
      0.12,
      0.58,
      0.17,
      0.2,
      far ? 5 : 9,
      far ? 3 : 6,
    )
    if (!far) ball(b, '#ffffff', s * 0.36, 0.18, 0.74, 0.045, 0.045, 5, 3)
  }
}

/** Heavy lids: at 0 they cover the upper half of the eye. */
export function lids(b: Bag, far: boolean) {
  for (const s of [-1, 1]) {
    ball(b, DARK, s * 0.41, 0.3, 0.6, 0.265, 0.17, far ? 5 : 9, far ? 3 : 5)
    if (!far)
      b.box('#5a3a2a', s * 0.41, 0.19, 0.83, 0.4, 0.04, 0.05, { z: -s * 0.2 })
  }
}

/** An ear 1.5 long, from its root upward. */
export function ear(b: Bag, far: boolean) {
  const shape = (w: number, y0: number, y1: number): [number, number][] => [
    [-w * 0.5, y0],
    [w * 0.5, y0],
    [w * 0.95, y0 + (y1 - y0) * 0.45],
    [w * 0.7, y0 + (y1 - y0) * 0.82],
    [0, y1],
    [-w * 0.7, y0 + (y1 - y0) * 0.82],
    [-w * 0.95, y0 + (y1 - y0) * 0.45],
  ]
  plate(b, FUR, shape(0.3, -0.1, 1.36), -0.1, 0.07)
  if (!far) plate(b, EAR, shape(0.19, 0.08, 1.18), 0.07, 0.11)
}

/** All of him as one still shape. */
export function still(b: Bag, far: boolean) {
  body(b, far)
  const shift = (from: number, x: number, y: number, z: number, lean = 0) =>
    b.rework(from, (v) => {
      const [c, s] = [Math.cos(lean), Math.sin(lean)]
      v.set(x + v.x * c - v.y * s, y + v.x * s + v.y * c, z + v.z)
    })
  let from = b.pos.length
  head(b, far)
  eyes(b, far)
  lids(b, far)
  shift(from, 0, 2.72, 0.36)
  for (const s of [-1, 1]) {
    from = b.pos.length
    ear(b, far)
    shift(from, s * 0.36, 3.22, 0.16, -s * 0.38)
    from = b.pos.length
    paw(b, far)
    shift(from, s * 0.5, 1.74, 1.34, s * 0.45)
  }
}

/** The same with joints: `body`, `head`, `lids`, `ear0`, `ear1`, `paw0`, `paw1`. */
export function jojo(
  parent: T.Object3D | null,
  far: boolean,
  dress?: (b: Bag, far: boolean) => void,
) {
  const root = joint(parent, 0, 0, 0)
  root.name = 'jojo'
  joint(root, 0, 0, 0, (b) => body(b, far)).name = 'body'
  const top = joint(root, 0, 2.72, 0.36, (b) => {
    head(b, far)
    eyes(b, far)
    dress?.(b, far)
  })
  top.name = 'head'
  joint(top, 0, 0, 0, (b) => lids(b, far)).name = 'lids'
  for (const s of [0, 1]) {
    const side = s ? 1 : -1
    const e = joint(top, side * 0.34, 0.5, -0.18, (b) => ear(b, far))
    e.name = `ear${s}`
    e.rotation.z = -side * 0.38
    const p = joint(root, side * 0.5, 1.74, 1.34, (b) => paw(b, far))
    p.name = `paw${s}`
    p.rotation.z = side * 0.45
  }
  return root
}

/** A Santa hat between the ears, at a slant that he has not noticed. */
export function hat(b: Bag, far: boolean) {
  const n = far ? 6 : 11
  const path: [number, number, number, number][] = [
    [0, 0.6, 0.06, 0.6],
    [0.06, 0.98, 0, 0.42],
    [0.3, 1.32, -0.08, 0.25],
    [0.72, 1.3, -0.1, 0.13],
  ]
  for (let i = 0; i + 1 < path.length; i++) {
    const [p, q] = [path[i], path[i + 1]]
    b.tube('#e0263a', p[0], p[1], p[2], p[3], q[0], q[1], q[2], q[3], n)
  }
  b.tube('#ffffff', 0, 0.5, 0.08, 0.68, 0, 0.72, 0.05, 0.66, n)
  ball(b, '#ffffff', 0.86, 1.22, -0.1, 0.2, 0.2, far ? 5 : 8, far ? 3 : 5)
}

/** Breathing, blinking, and once in a while the twitch of an ear. */
export function drowse(root: T.Object3D, t: number) {
  const of = (name: string) => root.getObjectByName(name)!
  const breath = Math.sin(t * 1.3)
  of('body').scale.set(
    1 + breath * 0.012,
    1 + breath * 0.022,
    1 + breath * 0.02,
  )
  const head = of('head')
  head.position.y = 2.72 + breath * 0.045
  head.rotation.x = 0.05 + Math.sin(t * 0.37) * 0.05
  head.rotation.y = Math.sin(t * 0.23) * 0.16
  const blink = t % 5.3
  const shut = blink < 0.7 ? Math.sin((blink / 0.7) * Math.PI) : 0
  const lids = of('lids')
  lids.position.y = -0.17 * shut
  const twitch = t % 7.1 < 0.5 ? Math.sin((t % 7.1) * 38) * 0.14 : 0
  of('ear0').rotation.z = 0.38 + twitch + breath * 0.02
  of('ear1').rotation.z = -0.38 - breath * 0.02
}

/** A carrot of length 1 along +y, its tip down. */
export function carrot(b: Bag, x = 0, y = 0, z = 0, k = 1) {
  b.tube('#ff8a2e', x, y, z, 0.04 * k, x, y + k, z, 0.17 * k, 7)
  for (const a of [0, 2.1, 4.2])
    b.box(
      '#5fae4a',
      x + Math.cos(a) * 0.07 * k,
      y + 1.18 * k,
      z + Math.sin(a) * 0.07 * k,
      0.07 * k,
      0.42 * k,
      0.07 * k,
      { z: -Math.cos(a) * 0.35, x: Math.sin(a) * 0.35 },
    )
}

export const cream = () => ink(BELLY)
export const fur = MAT.plain
