import * as T from 'three'
import { type Bag, ink } from '../../mesh'
import { joint } from '../../rig'
import { ball, plate } from '../../shapes'

/** Fur, belly, ears and glasses: the same as those of Jojo the driver. */
export const FUR = '#d8a067'
export const BELLY = '#fff0d8'
export const EAR = '#ffb9a8'
export const DARK = '#b87a45'
const NOSE = '#e8788a'
export const FRAME = '#e8306e'
export const LENS = '#4a0f2e'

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
  ball(b, BELLY, 0, -0.14, 0.5, 0.56, 0.42, far ? 7 : 11, far ? 4 : 6)
  for (const s of far ? [] : [-1, 1])
    ball(b, BELLY, s * 0.24, -0.16, 0.72, 0.27, 0.21, 9, 6)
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
    ball(b, EAR, s * 0.66, -0.12, 0.56, 0.17, 0.11, 7, 4)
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

/** A heart that faces +z, `r` wide on either side of its middle. */
export function heart(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
  thick: number,
  n = 14,
  tilt = 0,
) {
  const c = ink(color)
  const [cs, sn] = [Math.cos(tilt), Math.sin(tilt)]
  const rim = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const u = (16 * Math.sin(a) ** 3) / 16
    const v =
      (13 * Math.cos(a) -
        5 * Math.cos(2 * a) -
        2 * Math.cos(3 * a) -
        Math.cos(4 * a)) /
        16 +
      0.1
    return [x + (u * cs - v * sn) * r, y + (u * sn + v * cs) * r] as const
  })
  const mid = b.vert(x, y, z + thick, c, 1.12)
  const top = rim.map(([u, v]) => b.vert(u, v, z + thick * 0.8, c))
  const low = rim.map(([u, v]) => b.vert(u, v, z, c, 0.8))
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n
    // The outline runs clockwise when seen from the front.
    b.tri(mid, top[k], top[i])
    b.quad(top[i], top[k], low[i], low[k])
  }
}

/** Heart shades, on the eyes of a head whose middle is at 0. */
export function shades(b: Bag, far: boolean, up = 0.14, out = 0.68) {
  for (const s of [-1, 1]) {
    heart(b, FRAME, s * 0.37, up, out, 0.36, 0.14, far ? 8 : 14, s * 0.12)
    heart(b, LENS, s * 0.37, up, out + 0.08, 0.26, 0.1, far ? 8 : 14, s * 0.12)
    if (far) continue
    b.box('#ffd1e2', s * 0.37 - 0.1, up + 0.13, out + 0.17, 0.12, 0.05, 0.03, {
      z: 0.6,
    })
    // Their arms, back to the ears.
    b.tube(FRAME, s * 0.7, up, out + 0.02, 0.035, s * 0.84, up, 0, 0.035, 4)
  }
  b.box(FRAME, 0, up + 0.06, out + 0.08, 0.16, 0.06, 0.06)
}

/**
 * A lop ear, 1.75 long, from its root upward. It bends forward by `fold`, as
 * soft things do: not at one place, but over a third of its length.
 */
export function ear(b: Bag, far: boolean, fold = 0.9) {
  const n = far ? 5 : 11
  const sides = far ? 5 : 10
  const fur = [ink(FUR), ink(DARK)]
  const pink = ink(EAR)
  let [y, z] = [-0.1, 0]
  let last: number[] | null = null
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const bend = Math.max(0, Math.min(1, (u - 0.38) / 0.36))
    const a = fold * bend * bend * (3 - 2 * bend)
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const wide =
      0.02 + 0.4 * Math.sin(Math.PI * (0.1 + 0.88 * u ** 0.85)) ** 0.75
    const thick = 0.1 * (1 - u * 0.5)
    const row = Array.from({ length: sides }, (_, k) => {
      const t = ((k + 0.5) / sides) * Math.PI * 2
      const x = Math.cos(t) * wide
      // The front is hollow and pink, with a rim of fur.
      const inside = Math.sin(t) > 0.2 && Math.abs(Math.cos(t)) < 0.86
      const d = Math.sin(t) * (inside ? 0.02 : thick)
      return b.vert(
        x,
        y - d * s,
        z + d * c,
        inside && u > 0.06 && u < 0.97 ? pink : fur[u > 0.6 ? 1 : 0],
        0.9 + 0.1 * Math.sin(t),
      )
    })
    if (last)
      for (let k = 0; k < sides; k++) {
        const m = (k + 1) % sides
        b.quad(row[k], row[m], last[k], last[m])
      }
    last = row
    y += (c * 1.75) / n
    z += (s * 1.75) / n
  }
}

/** How far his ears hang over: one always more than the other. */
export const FOLD = [0.75, 2.1] as const

/** All of him as one still shape. */
export function still(b: Bag, far: boolean, cool = true) {
  body(b, far)
  const shift = (from: number, x: number, y: number, z: number, lean = 0) =>
    b.rework(from, (v) => {
      const [c, s] = [Math.cos(lean), Math.sin(lean)]
      v.set(x + v.x * c - v.y * s, y + v.x * s + v.y * c, z + v.z)
    })
  let from = b.pos.length
  head(b, far)
  if (cool) shades(b, far)
  else {
    eyes(b, far)
    lids(b, far)
  }
  shift(from, 0, 2.72, 0.36)
  for (const s of [-1, 1]) {
    from = b.pos.length
    ear(b, far, FOLD[s > 0 ? 1 : 0])
    shift(from, s * 0.36, 3.2, 0.16, -s * 0.52)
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
    const e = joint(top, side * 0.34, 0.48, -0.18, (b) => ear(b, far, FOLD[s]))
    e.name = `ear${s}`
    e.rotation.z = -side * 0.52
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
  of('ear0').rotation.z = 0.52 + twitch + breath * 0.02
  of('ear1').rotation.z = -0.52 - breath * 0.02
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
