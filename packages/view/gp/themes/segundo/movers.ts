// Everything on wheels, belts and springs that gets in the way.
import * as T from 'three'
import type { Bag } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe } from '../../shapes'
import { C, hull } from './draw'
import { passenger } from './jumbo'
import { luggage } from './terminal'

const TYRE = '#262b34'

function wheel(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
  w = 0.3,
) {
  const s = Math.sign(x) || 1
  b.tube(TYRE, x - w / 2, y, z, r, x + w / 2, y, z, r, far ? 7 : 12)
  if (!far)
    b.tube(
      '#dfe6ea',
      x + s * w * 0.4,
      y,
      z,
      r * 0.55,
      x + s * w * 0.6,
      y,
      z,
      r * 0.4,
      8,
    )
}

/** Whoever drives here has a hat and somewhere to be. */
function driver(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  top: string,
  hat: string,
) {
  b.box(top, x, y + 0.45, z, 0.72, 0.9, 0.5)
  b.box('#e2b48a', x, y + 1.2, z, 0.52, 0.56, 0.5)
  b.box(hat, x, y + 1.56, z, 0.62, 0.2, 0.62)
  b.box(hat, x, y + 1.48, z - 0.4, 0.5, 0.06, 0.3)
  if (far) return
  for (const s of [-1, 1]) {
    b.box('#1d2333', x + s * 0.13, y + 1.24, z - 0.26, 0.08, 0.12, 0.03)
    b.box(top, x + s * 0.44, y + 0.5, z - 0.3, 0.18, 0.2, 0.7)
  }
  b.box('#8f3f33', x, y + 1.06, z - 0.26, 0.2, 0.05, 0.03)
}

/** A tug and three wagons. Nobody has ever seen the end of the list. */
export function train(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, -4.3, (b) => {
    b.box(C.orange, 0, 0.95, 0.2, 1.9, 0.8, 2.6)
    b.box(C.orange, 0, 1.2, -0.9, 1.7, 0.6, 0.9)
    b.box('#ffffff', 0, 0.75, -1.4, 1.94, 0.34, 0.2)
    b.box(TYRE, 0, 0.52, -1.42, 2, 0.24, 0.3)
    b.box('#20262f', 0, 1.7, 0.86, 1.2, 0.9, 0.2)
    b.glow = 1
    for (const s of [-1, 1])
      b.box('#fff3b8', s * 0.6, 1.24, -1.38, 0.4, 0.26, 0.1)
    b.glow = 0
    for (const s of [-1, 1])
      b.box('#dfe6ea', s * 0.86, 2.1, 0.96, 0.1, 1.8, 0.1)
    b.box('#ffffff', 0, 3.06, 0.3, 2, 0.14, 1.9)
    driver(b, far, 0, 1.2, 0.36, C.teal, C.yellow)
    for (const s of [-1, 1]) {
      wheel(b, far, s * 0.86, 0.46, -0.7, 0.46)
      wheel(b, far, s * 0.86, 0.56, 0.9, 0.56)
    }
  }).name = 'tug'
  joint(root, 0, 3.2, -4, (b) => {
    b.glow = 1
    b.box('#ff9a1f', 0.12, 0.16, 0, 0.5, 0.32, 0.3)
    b.glow = 0
    b.box('#5b6675', -0.2, 0.16, 0, 0.3, 0.32, 0.3)
  }).name = 'lamp'
  for (let i = 0; i < 3; i++)
    joint(root, 0, 0, -1.4 + i * 2.7, (b) => {
      b.box('#aeb9c4', 0, 0.72, 0, 1.9, 0.2, 2.2)
      b.box('#5b6675', 0, 0.6, -1.3, 0.14, 0.12, 0.6)
      for (const s of [-1, 1]) {
        wheel(b, far, s * 0.8, 0.34, -0.7, 0.34, 0.24)
        wheel(b, far, s * 0.8, 0.34, 0.7, 0.34, 0.24)
        b.box('#dfe6ea', s * 0.9, 1.4, 1.04, 0.1, 1.4, 0.1)
      }
      b.box('#dfe6ea', 0, 2, 1.04, 1.9, 0.1, 0.1)
      const from = b.pos.length
      luggage(b, far, i * 5 + 1, 0.9)
      b.rework(from, (v) => v.set(v.x - 0.3, v.y + 0.8, v.z - 0.4))
      const two = b.pos.length
      luggage(b, far, i * 5 + 3, 0.9)
      b.rework(two, (v) => v.set(v.z + 0.4, v.y + 0.8, v.x * 0.9 + 0.4))
      const three = b.pos.length
      luggage(b, far, i * 5 + 4, 0.76)
      b.rework(three, (v) => v.set(v.x * 0.9 - 0.2, v.y + 2.1, v.z + 0.3))
    }).name = `cart${i}`
  return root
}

/** It says JET FUEL, but it smells of breakfast. */
export function coffeeTruck(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 8 : 16
  joint(root, 0, 0, 0, (b) => {
    b.box('#20262f', 0, 0.7, 0.2, 1.9, 0.3, 6.8)
    b.box(C.red, 0, 1.6, -2.7, 2.3, 1.8, 1.5)
    b.box(C.red, 0, 2.7, -2.5, 2.1, 0.7, 1.1)
    b.box('#9fe0ea', 0, 2.1, -3.44, 1.9, 0.8, 0.08)
    b.box('#ffffff', 0, 1.1, -3.5, 2.34, 0.4, 0.16)
    b.glow = 1
    for (const s of [-1, 1])
      b.box('#fff3b8', s * 0.8, 1.4, -3.5, 0.4, 0.3, 0.12)
    b.glow = 0
    hull(
      b,
      [
        [-1.8, 0.02, 0.02, 2],
        [-1.7, 1.05, 1.05, 2],
        [-1.1, 1.2, 1.2, 2],
        [0.3, 1.2, 1.2, 2],
        [1.6, 1.2, 1.2, 2],
        [2.9, 1.2, 1.2, 2],
        [3.4, 1.05, 1.05, 2],
        [3.5, 0.02, 0.02, 2],
      ],
      n,
      (j) => (j === 3 ? '#fff3dc' : '#6b3f26'),
    )
    for (const s of [-1, 1]) {
      wheel(b, far, s * 1, 0.55, -2.5, 0.55)
      wheel(b, far, s * 1, 0.55, 1.5, 0.55)
      wheel(b, far, s * 1, 0.55, 2.7, 0.55)
      // A cup on each side says what is in it.
      b.box('#fff3dc', s * 1.22, 2.05, 1.3, 0.1, 0.7, 0.8)
      b.box('#c8492f', s * 1.24, 2.05, 1.3, 0.1, 0.24, 0.82)
    }
  }).name = 'body'
  joint(root, 0, 3.2, 0.9, (b) => {
    lathe(
      b,
      (j) => (j < 3 ? '#fffaf0' : '#5b3320'),
      0,
      0,
      0,
      [
        [0.5, 0],
        [0.8, 0.2],
        [1.05, 1.3],
        [0.92, 1.3],
        [0.02, 1.16],
      ],
      n,
    )
    b.tube('#fffaf0', 0, 0.35, 0.9, 0.13, 0, 0.4, 1.5, 0.13, 6)
    b.tube('#fffaf0', 0, 0.4, 1.5, 0.13, 0, 1, 1.5, 0.13, 6)
    b.tube('#fffaf0', 0, 1, 1.5, 0.13, 0, 1.06, 0.96, 0.13, 6)
  }).name = 'cup'
  return root
}

/** Drinks, snacks and the most patient person on the airline. */
export function trolley(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.box('#c9d2d9', 0, 1, 0, 1.5, 1.6, 0.9)
    b.box(C.orange, 0, 1.55, 0, 1.54, 0.2, 0.94)
    b.box('#e8edf2', 0, 1.86, 0, 1.66, 0.12, 1.04)
    if (!far) {
      for (let i = 0; i < 3; i++) {
        b.box('#98a5b2', 0, 0.45 + i * 0.4, -0.46, 1.34, 0.32, 0.05)
        b.box('#5b6675', 0, 0.5 + i * 0.4, -0.5, 0.5, 0.06, 0.05)
      }
      const bottles = ['#ff8b3d', '#6fbf52', '#e5382f', '#ffc42e', '#7ad0ff']
      bottles.forEach((c, i) => {
        const x = -0.6 + i * 0.3
        const z = i % 2 ? 0.2 : -0.16
        b.tube(c, x, 1.9, z, 0.11, x, 2.3, z, 0.11, 6)
        b.tube(c, x, 2.3, z, 0.05, x, 2.5, z, 0.05, 5)
      })
      for (let i = 0; i < 4; i++)
        b.tube(
          '#ffffff',
          0.66,
          1.92 + i * 0.13,
          0.3,
          0.1,
          0.66,
          2.06 + i * 0.13,
          0.3,
          0.13,
          6,
        )
    }
    for (const x of [-0.6, 0.6])
      for (const z of [-0.34, 0.34]) wheel(b, true, x, 0.14, z, 0.14, 0.12)
  }).name = 'cart'
  joint(root, 0, 0, 1, (b) => {
    for (const s of [-1, 1])
      b.box('#e2b48a', s * 0.18, 0.36, 0, 0.18, 0.72, 0.2)
    b.box('#1fa7a0', 0, 1, 0, 0.72, 0.8, 0.44)
    b.box('#1fa7a0', 0, 1.7, 0, 0.66, 0.8, 0.42)
    b.box(C.orange, 0, 2.06, -0.1, 0.5, 0.18, 0.5)
    b.box(C.orange, 0.26, 1.86, -0.24, 0.16, 0.44, 0.1, { z: 0.3 })
    b.box('#e2b48a', 0, 2.46, 0, 0.52, 0.56, 0.48)
    b.box('#7a3b22', 0, 2.7, 0.08, 0.62, 0.32, 0.56)
    b.lump('#7a3b22', 0, 2.72, 0.42, 0.24, 0.24, 0.2, 2)
    b.box('#1fa7a0', 0.06, 2.92, -0.04, 0.5, 0.18, 0.44, { z: -0.16 })
    for (const s of [-1, 1]) {
      b.box('#1d2333', s * 0.13, 2.5, -0.25, 0.08, 0.13, 0.03)
      b.box('#1fa7a0', s * 0.42, 1.76, -0.3, 0.16, 0.18, 0.8, { x: 0.12 })
    }
    b.box('#c8462f', 0, 2.32, -0.25, 0.22, 0.05, 0.03)
  }).name = 'crew'
  return root
}

/** A suitcase that has made up its mind. It looks where it is going. */
export function runaway(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 1.7, 0, (b) => {
    b.box('#ff8b3d', 0, 0, 0, 2.5, 2.7, 1.3)
    if (!far)
      for (const x of [-0.8, 0, 0.8]) b.box('#ffa35c', x, 0, 0, 0.28, 2.76, 1.4)
    b.box('#20262f', 0, 1.5, 0, 1.2, 0.18, 0.24)
    for (const x of [-0.9, 0.9]) b.box('#20262f', x, -1.42, 0, 0.3, 0.3, 0.9)
    // Stickers from everywhere, and a sock that wants out.
    b.box('#fff3dc', -0.6, -0.6, 0.71, 0.9, 0.5, 0.06, { z: 0.2 })
    b.box(C.teal, 0.6, 0.5, 0.71, 0.7, 0.7, 0.06, { z: -0.3 })
    b.box('#e5382f', 0.5, -0.7, 0.71, 0.6, 0.4, 0.06, { z: 0.1 })
    b.box('#7a55c4', 1.4, 0.2, 0.1, 0.8, 0.3, 0.3, { z: -0.4 })
    for (const s of [-1, 1]) {
      ball(
        b,
        '#ffffff',
        s * 0.5,
        0.45,
        -0.7,
        0.42,
        0.42,
        far ? 6 : 10,
        far ? 4 : 6,
      )
      ball(b, '#14181f', s * 0.5, 0.5, -1, 0.2, 0.2, far ? 5 : 8, 4)
    }
    b.box('#5b2433', 0, -0.4, -0.68, 1.2, 0.2, 0.1)
  }).name = 'case'
  return root
}

/** A wheel from something very large. */
export function planeTyre(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 1.5, 0, (b) => {
    const from = b.pos.length
    lathe(
      b,
      (j, k) => {
        if (j < 2) return ['#c9d2d9', C.orange][j]
        if (j > 6) return [C.orange, '#c9d2d9'][j - 7]
        return j === 4 && k % 2 ? '#3a424f' : TYRE
      },
      0,
      -0.62,
      0,
      [
        [0.01, 0.12],
        [0.5, 0.1],
        [0.76, 0.16],
        [1.1, 0],
        [1.44, 0.24],
        [1.5, 0.62],
        [1.44, 1],
        [1.1, 1.24],
        [0.76, 1.08],
        [0.01, 1.12],
      ],
      far ? 9 : 18,
    )
    b.rework(from, (v) => v.set(-v.y, v.x, v.z))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      for (const s of [-1, 1])
        b.box(
          '#5b6675',
          s * 0.54,
          Math.cos(a) * 0.34,
          Math.sin(a) * 0.34,
          0.06,
          0.16,
          0.16,
        )
    }
  }).name = 'wheel'
  return root
}

/** Fizz, fresh from the trolley. */
export function sodaCan(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 1, 0, (b) => {
    const from = b.pos.length
    lathe(
      b,
      (j, k) => {
        if (j === 0 || j > 5) return '#dfe6ea'
        if (j === 3) return k % 4 < 2 ? '#ffffff' : '#ffc42e'
        return '#1fa7a0'
      },
      0,
      -1.4,
      0,
      [
        [0.01, 0.1],
        [0.76, 0],
        [1, 0.24],
        [1, 1],
        [1, 1.8],
        [1, 2.5],
        [0.78, 2.8],
        [0.01, 2.72],
      ],
      far ? 8 : 16,
    )
    b.rework(from, (v) => v.set(-v.y, v.x, v.z))
  }).name = 'can'
  return root
}

export function beachBall(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const cs = ['#e5382f', '#fffaf0', '#2f7fd0', '#fffaf0', '#ffc42e', '#fffaf0']
  const n = far ? 12 : 18
  joint(root, 0, 1.8, 0, (b) => {
    const m = far ? 6 : 10
    const from = b.pos.length
    lathe(
      b,
      (j, k) =>
        j === 0 || j === m - 1 ? '#fffaf0' : cs[Math.floor((k / n) * 6) % 6],
      0,
      0,
      0,
      Array.from({ length: m + 1 }, (_, j) => {
        const a = (j / m) * Math.PI
        return [Math.max(0.005, Math.sin(a) * 1.8), -Math.cos(a) * 1.8] as [
          number,
          number,
        ]
      }),
      n,
    )
    b.rework(from, (v) => v.set(-v.y, v.x, v.z))
  }).name = 'ball'
  return root
}

/** An inspector's stamp, on an arm that comes out of the ceiling. */
export function stamp(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 8 : 14
  joint(root, 0, 0, 0, (b) => {
    b.box('#c8462f', 0, 0.16, 0, 3, 0.32, 2.4)
    b.box('#7a4a2c', 0, 0.6, 0, 3.2, 0.6, 2.6)
    b.box('#8f5a36', 0, 1, 0, 2.6, 0.3, 2)
    lathe(
      b,
      (j) => ['#a5683e', '#b87848', '#c98a55', '#b87848'][j % 4],
      0,
      1.1,
      0,
      [
        [0.6, 0],
        [0.4, 0.7],
        [0.7, 1.4],
        [0.62, 2],
        [0.02, 2.3],
      ],
      n,
    )
    b.box('#ffc42e', 0, 0.62, -1.32, 1.8, 0.34, 0.06)
    // The hand that holds it: three steel fingers and a long arm.
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      b.box(
        '#aeb9c4',
        Math.cos(a) * 0.7,
        2.6,
        Math.sin(a) * 0.7,
        0.24,
        1.3,
        0.24,
        {
          y: -a,
          z: 0.24,
        },
      )
    }
    b.tube('#5b6675', 0, 3.1, 0, 0.8, 0, 3.7, 0, 0.8, n)
    b.tube('#ffc42e', 0, 3.7, 0, 0.34, 0, 14, 0, 0.34, far ? 6 : 10)
    b.tube('#dfe6ea', 0, 8, 0, 0.5, 0, 18, 0, 0.5, far ? 6 : 10)
    b.glow = 1
    b.box('#ff3b2f', 0, 3.4, -0.84, 0.4, 0.3, 0.1)
    b.glow = 0
  }).name = 'arm'
  return root
}

const FONT: Record<string, string> = {
  C: '011100100100011',
  F: '111100110100100',
  L: '100100100100111',
  U: '101101101101111',
  W: '101101111111101',
  J: '001001001101111',
  T: '111010010010010',
  A: '010101111101101',
  D: '110101101101110',
  E: '111100110100111',
  G: '111100101101111',
  H: '101101111101101',
  I: '111010010010111',
  M: '101111111101101',
  N: '110101101101101',
  O: '111101101101111',
  P: '111101111100100',
  R: '110101110101101',
  S: '111100111001111',
  V: '101101101101010',
  Y: '101101010010010',
  '&': '010100010101011',
}

/** Letters of little blocks, for things that move and cannot have a sign. */
export function blockText(
  b: Bag,
  text: string,
  color: string,
  size: number,
  z: number,
) {
  const wide = text.length * 4 - 1
  ;[...text].forEach((ch, n) => {
    const bits = FONT[ch]
    if (!bits) return
    for (let i = 0; i < 15; i++)
      if (bits[i] === '1')
        b.box(
          color,
          (n * 4 + (i % 3) - wide / 2 + 0.5) * size,
          (2 - Math.floor(i / 3)) * size,
          z,
          size,
          size,
          0.08,
        )
  })
}

/** A yellow biplane with a banner behind it. */
export function bannerPlane(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    hull(
      b,
      [
        [-2.6, 0.5, 0.5, 0],
        [-2.2, 0.8, 0.8, 0],
        [0, 0.8, 0.86, 0],
        [3.6, 0.2, 0.3, 0.2],
      ],
      far ? 6 : 10,
      (j) => (j === 0 ? '#5b6675' : C.yellow),
    )
    for (const y of [-0.5, 1.5]) b.box(C.red, 0, y, -1, 9.4, 0.16, 1.5)
    for (const x of [-3.4, 3.4]) b.box('#fffaf0', x, 0.5, -1, 0.12, 2, 0.12)
    b.box(C.red, 0, 0.3, 3.3, 3.4, 0.12, 0.9)
    b.box(C.red, 0, 0.9, 3.4, 0.14, 1.3, 0.9)
    driver(b, far, 0, 0.6, 0.5, '#8a5733', '#6e3b24')
    b.box(C.red, 0.3, 1.5, 1.1, 0.9, 0.16, 0.24, { y: 1.2 })
  }).name = 'body'
  joint(root, 0, 0, -2.8, (b) => {
    b.box('#7a5232', 0, 0, 0, 0.24, 3.2, 0.1)
    b.box('#7a5232', 0, 0, 0, 3.2, 0.24, 0.1)
  }).name = 'prop'
  // The banner flies side-on, so both sides of the course can read it.
  joint(root, 0, 0, 5, (b) => {
    const long = 27
    b.box('#fffaf0', 0, 0, 2 + long / 2, 0.1, 4.6, long)
    b.box(C.orange, 0, 2.2, 2 + long / 2, 0.14, 0.3, long)
    b.box(C.orange, 0, -2.2, 2 + long / 2, 0.14, 0.3, long)
    for (const s of [-1, 1]) {
      const from = b.pos.length
      blockText(b, 'GO MARY', '#d9551f', 0.72, 0)
      // Turned to face sideways, and the right way round on both sides.
      b.rework(from, (v) =>
        v.set(s * (0.12 + v.z), v.y - 0.1, 2 + long / 2 - s * v.x),
      )
    }
    b.tube('#5b6675', 0, 0, -1.4, 0.04, 0, 2.2, 2, 0.04, 3)
    b.tube('#5b6675', 0, 0, -1.4, 0.04, 0, -2.2, 2, 0.04, 3)
  }).name = 'banner'
  return root
}

/** The Christmas rocket: a sleigh would have been too slow. */
export function rocket(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 8 : 18
  joint(root, 0, 0, 0, (b) => {
    lathe(
      b,
      (j, k) => {
        if (j === 0) return '#20262f'
        if (j < 3) return '#e5382f'
        if (j === 4) return k % 2 ? '#e5382f' : '#fffaf0'
        if (j > 6) return '#e5382f'
        return '#fffaf0'
      },
      0,
      0,
      0,
      [
        [1.6, 1.4],
        [2.1, 2],
        [2.7, 5],
        [2.8, 11],
        [2.8, 16],
        [2.8, 18],
        [2.5, 24],
        [1.9, 29],
        [0.9, 33],
        [0.02, 35.5],
      ],
      n,
    )
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const q = (r: number, y: number, t: number) =>
        b.vert(c * r - s * t, y, s * r + c * t, new T.Color('#2fae5e'))
      for (const t of [-0.25, 0.25]) {
        const v = [q(2.4, 9, t), q(5.4, 2.6, t), q(5.4, -0.4, t), q(2, 2.2, t)]
        b.idx.push(v[0], v[1], v[2], v[0], v[2], v[3])
        b.idx.push(v[0], v[2], v[1], v[0], v[3], v[2])
      }
    }
    b.glow = 0.7
    ball(b, '#8fe9f0', 0, 21, -2.2, 1.1, 1.1, far ? 7 : 12, far ? 5 : 7)
    b.glow = 0
    lathe(
      b,
      C.yellow,
      0,
      35.2,
      0,
      [
        [0.5, 0],
        [0.9, 0.6],
        [0.5, 1.4],
        [0.01, 1.7],
      ],
      8,
    )
  }).name = 'body'
  // Three flames in one another, each a joint so that they can flicker. They
  // hang from the engine and are as tall as a house.
  const flames: [string, number, number][] = [
    ['#ff5a1a', 3, 21],
    ['#ff9a1e', 2.2, 15],
    ['#fff0a8', 1.4, 9],
  ]
  flames.forEach(([color, r, long], i) => {
    joint(root, 0, 1.7, 0, (b) => {
      b.glow = 1
      lathe(
        b,
        color,
        0,
        0,
        0,
        [
          [0.01, -long],
          [r * 0.42, -long * 0.72],
          [r * 0.92, -long * 0.36],
          [r, -long * 0.16],
          [r * 0.62, 0],
        ],
        far ? 6 : 10,
      )
      b.glow = 0
    }).name = `flame${i}`
  })
  return root
}

/** What goes round and round. One of them is a person. */
export function cases(far: boolean, count: number) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < count; i++)
    joint(root, 0, 0, 0, (b) => {
      if (i === 4) {
        // He sat down to rest at noon.
        b.box('#5b6675', 0, 0.24, 0.2, 0.7, 0.4, 1.3)
        const from = b.pos.length
        passenger(b, far, 0, 0, 0, 12)
        b.rework(from, (v) => v.set(v.x, v.y - 0.16, v.z))
      } else if (i === 8) {
        // A cat with a ticket.
        b.box('#7ad0c4', 0, 0.7, 0, 1.7, 1.3, 1.1)
        b.box('#20262f', 0, 0.74, 0.56, 1, 0.9, 0.06)
        b.box('#ffb04a', 0, 0.6, 0.6, 0.6, 0.5, 0.06)
        for (const s of [-1, 1]) {
          b.box('#ffb04a', s * 0.2, 0.92, 0.6, 0.18, 0.2, 0.06, { z: 0.7 })
          b.box('#14181f', s * 0.14, 0.7, 0.64, 0.08, 0.1, 0.04)
        }
        b.box('#20262f', 0, 1.5, 0, 0.6, 0.1, 0.14)
      } else if (i === 11) {
        // Somebody wrapped a present in advance.
        b.box('#e5382f', 0, 0.75, 0, 1.5, 1.5, 1.5)
        b.box('#fff3dc', 0, 0.76, 0, 1.54, 1.52, 0.3)
        b.box('#fff3dc', 0, 0.76, 0, 0.3, 1.52, 1.54)
        for (const s of [-1, 1])
          b.box('#fff3dc', s * 0.3, 1.7, 0, 0.6, 0.36, 0.2, { z: s * 0.5 })
      } else luggage(b, far, i * 5 + 2, 1.05)
    }).name = `c${i}`
  return root
}

/** Bright slats that show which way the rubber floor runs. */
export function slats(count: number) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < count; i++)
    joint(root, 0, 0, 0, (b) => {
      const c = new T.Color('#ffc42e')
      const y = 0.07
      // A chevron that points forward.
      for (const s of [-1, 1]) {
        const p = [
          [0, -1.6],
          [s * 3.4, 0.5],
          [s * 3.4, 1.6],
          [0, -0.5],
        ].map(([x, z]) => b.vert(x, y, z, c))
        if (s > 0) b.idx.push(p[0], p[2], p[1], p[0], p[3], p[2])
        else b.idx.push(p[0], p[1], p[2], p[0], p[2], p[3])
      }
    }).name = `s${i}`
  return root
}

/** A locker that hangs over the aisle, and a case that will not stay in it. */
export function locker(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.box('#fff3dc', 0, 1.7, 0, 5.2, 0.3, 2.6)
    b.box('#efe2c6', 0, 0.7, -1.2, 5.2, 1.9, 0.2)
    b.box('#efe2c6', 0, -0.2, 0, 5.2, 0.2, 2.6)
    for (const s of [-1, 1]) {
      b.box(C.teal, s * 2.6, 0.7, 0, 0.24, 2.1, 2.7)
      b.box('#5b6675', s * 2, 3.4, 0, 0.16, 3.4, 0.16)
    }
    if (far) return
    b.box('#4aa8e0', -1.6, 0.4, -0.2, 1, 1, 1)
    b.box('#ff6fa0', 1.7, 0.3, -0.3, 1.1, 0.8, 1)
  })
  joint(root, 0, 1.6, 1.32, (b) => {
    b.box(C.orange, 0, -0.9, 0, 5.1, 1.8, 0.16)
    b.box('#ffd24a', 0, -1.5, 0.1, 1.2, 0.2, 0.1)
  }).name = 'lid'
  joint(root, 0, 0.5, 0, (b) => {
    b.box('#e5382f', 0, 0.9, 0, 2.1, 1.7, 1)
    for (const x of [-0.6, 0.6]) b.box('#ffd24a', x, 0.9, 0, 0.26, 1.74, 1.04)
    b.box('#20262f', 0, 1.86, 0, 0.8, 0.24, 0.2)
    b.box('#fff3dc', 0, 0.8, 0.52, 0.5, 0.4, 0.05, { z: 0.3 })
  }).name = 'case'
  return root
}

/** Four of them, in step, each under a board. */
export function surfers(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < 4; i++) {
    const [suit, tone] = [
      ['#20304a', '#ffd24a'],
      ['#7c2f5b', '#38c2b0'],
      ['#1f5f6f', '#ff6fa0'],
      ['#20304a', '#ff8b3d'],
    ][i]
    joint(root, 0, 0, -3.6 + i * 2.4, (b) => {
      const z = 0
      for (const s of [-1, 1]) {
        b.box(suit, s * 0.2, 0.5, z, 0.26, 1, 0.3)
        b.box('#e9b98f', s * 0.42, 1.95, z, 0.18, 1, 0.2, { z: s * 0.2 })
      }
      b.box(suit, 0, 1.35, z, 0.76, 0.8, 0.44)
      b.box('#e9b98f', 0, 1.98, z, 0.5, 0.5, 0.48)
      b.box(i % 2 ? '#e2b04a' : '#3a2a20', 0, 2.24, z + 0.06, 0.56, 0.18, 0.56)
      // The board lies along the way they walk.
      hull(
        b,
        [
          [-2.5, 0.04, 0.04, 2.76],
          [-1.7, 0.5, 0.1, 2.64],
          [0.4, 0.62, 0.12, 2.56],
          [1.9, 0.3, 0.1, 2.58],
          [2.2, 0.04, 0.04, 2.6],
        ],
        far ? 5 : 9,
        (j) => (j === 1 ? '#fff8ec' : tone),
      )
    }).name = `s${i}`
  }
  return root
}
