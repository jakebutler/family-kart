// Everything on this course that gets in the way, each with a face or a story.
// Models stand on y = 0 and look towards -z, which is the way of the road.

import { PLANTS } from '../../foliage'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { figure } from '../../people'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe } from '../../shapes'
import { C, hull } from './draw'
import { luggage } from './luggage'
import { array, tank, truss } from './orbit'

const TAU = Math.PI * 2
const TYRE = '#262b34'
const EYE = '#14181f'

/** Large friendly eyes that look towards -z. */
export function eyes(
  b: Bag,
  x: number,
  y: number,
  z: number,
  r: number,
  lid = '',
  look = 0,
) {
  for (const s of [-1, 1]) {
    b.kind = KIND.gloss
    ball(b, '#ffffff', s * x, y, z, r, r * 1.08, 16, 10)
    ball(
      b,
      EYE,
      s * x + look,
      y - r * 0.05,
      z - r * 0.66,
      r * 0.52,
      r * 0.6,
      14,
      8,
    )
    b.glow = 0.7
    ball(
      b,
      '#ffffff',
      s * x + look + r * 0.18,
      y + r * 0.22,
      z - r * 1.1,
      r * 0.14,
      r * 0.14,
      8,
      5,
    )
    b.glow = 0
    b.kind = KIND.plain
    if (lid)
      b.box(lid, s * x, y + r * 0.92, z - r * 0.4, r * 2.1, r * 0.34, r * 1.5, {
        x: 0.3,
        z: s * -0.12,
      })
  }
}

export function smile(
  b: Bag,
  y: number,
  z: number,
  wide: number,
  thick = 0.05,
  color = '#5b2433',
) {
  pipe(
    b,
    color,
    [
      [-wide, y, z],
      [-wide * 0.5, y - wide * 0.3, z - 0.02],
      [0, y - wide * 0.4, z - 0.03],
      [wide * 0.5, y - wide * 0.3, z - 0.02],
      [wide, y, z],
    ],
    thick,
    6,
  )
}

/** A wheel with a rim and nuts, its axle along x. */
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
  const n = far ? 10 : 24
  b.kind = KIND.rubber
  b.tube(TYRE, x - w / 2, y, z, r, x + w / 2, y, z, r, n)
  b.kind = KIND.metal
  b.tube(
    '#dfe6ea',
    x + s * w * 0.4,
    y,
    z,
    r * 0.62,
    x + s * w * 0.56,
    y,
    z,
    r * 0.5,
    n,
  )
  if (!far) {
    b.tube(
      C.orange,
      x + s * w * 0.5,
      y,
      z,
      r * 0.24,
      x + s * w * 0.7,
      y,
      z,
      r * 0.18,
      12,
    )
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU
      b.tube(
        '#5b6675',
        x + s * w * 0.5,
        y + Math.cos(a) * r * 0.38,
        z + Math.sin(a) * r * 0.38,
        0.03,
        x + s * w * 0.62,
        y + Math.cos(a) * r * 0.38,
        z + Math.sin(a) * r * 0.38,
        0.03,
        6,
      )
    }
  }
  b.kind = KIND.plain
}

/** Otto, a small German shepherd with a job. Sits on y = 0. */
export function otto(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  size = 1,
) {
  // A lone corner, so that whoever was stamped just before stays in place.
  b.vert(x, y, z, ink(C.red))
  const from = b.pos.length
  const n = far ? 8 : 18
  b.kind = KIND.fabric
  const tan = '#c98a4b'
  const dark = '#3a2a22'
  hull(
    b,
    [
      [-0.24, 0.02, 0.02, 0.62],
      [-0.2, 0.17, 0.26, 0.6],
      [0.02, 0.26, 0.44, 0.5],
      [0.3, 0.26, 0.3, 0.34],
      [0.42, 0.02, 0.02, 0.3],
    ],
    n,
    (_, a) => (Math.sin(a) > 0.35 ? dark : tan),
  )
  for (const s of [-1, 1])
    b.tube(tan, s * 0.14, 0.5, -0.12, 0.08, s * 0.15, 0.02, -0.2, 0.06, 8)
  hull(
    b,
    [
      [-0.74, 0.02, 0.02, 0.98],
      [-0.7, 0.08, 0.07, 0.98],
      [-0.44, 0.11, 0.1, 1.02],
      [-0.34, 0.22, 0.2, 1.1],
      [-0.12, 0.25, 0.24, 1.12],
      [0.06, 0.02, 0.02, 1.08],
    ],
    n,
    (ring, a) => (ring < 2 ? dark : Math.sin(a) > 0.3 ? '#8a5a34' : tan),
  )
  for (const s of [-1, 1]) {
    b.cone(dark, s * 0.15, 1.3, -0.12, 0.1, 0.3, 8)
    ball(b, '#ffffff', s * 0.1, 1.16, -0.33, 0.055, 0.06, 10, 6)
    ball(b, EYE, s * 0.1, 1.155, -0.37, 0.035, 0.04, 8, 5)
  }
  ball(b, EYE, 0, 1, -0.74, 0.05, 0.04, 8, 5)
  b.kind = KIND.gloss
  // A tongue, as he is having a very good day.
  b.box('#ff7a8a', 0.05, 0.86, -0.6, 0.09, 0.14, 0.03, { x: 0.3 })
  // Ear defenders, and a bandana.
  hoop(b, C.yellow, 0, 1.18, -0.1, 0.28, 0.05, 0.07, 16)
  b.kind = KIND.fabric
  b.tube(C.red, 0, 0.8, -0.14, 0.26, 0, 0.92, -0.18, 0.22, n)
  b.kind = KIND.plain
  b.rework(from, (v) => v.set(x + v.x * size, y + v.y * size, z + v.z * size))
}

/** Otto's tug and two wagons of other people's holidays: nine metres. */
export function tug(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, -3, (b) => {
    b.kind = KIND.gloss
    b.box(C.orange, 0, 0.8, 0.1, 1.9, 0.7, 2.7)
    b.box(C.orange, 0, 1.12, -0.86, 1.7, 0.5, 0.9)
    b.box('#f7f4ec', 0, 0.64, 0.1, 1.94, 0.16, 2.74)
    b.kind = KIND.rubber
    b.box(TYRE, 0, 0.56, -1.36, 1.96, 0.34, 0.24)
    b.kind = KIND.plain
    for (const s of [-1, 1])
      for (const z of [-0.8, 0.95]) wheel(b, far, s * 0.92, 0.42, z, 0.42, 0.3)
    for (const s of [-1, 1]) {
      b.glow = 1
      ball(b, '#fff2c0', s * 0.6, 1.06, -1.32, 0.17, 0.17, 12, 8)
      b.glow = 0
    }
    smile(b, 0.92, -1.37, 0.34, 0.04)
    b.kind = KIND.steel
    // A roof on four posts, with the lamp that says: I will not stop.
    for (const sx of [-1, 1])
      for (const z of [-0.3, 1.2])
        b.tube('#aab4c1', sx * 0.8, 1.1, z, 0.05, sx * 0.8, 2.7, z, 0.05, 6)
    b.kind = KIND.gloss
    b.box(C.teal, 0, 2.78, 0.45, 1.9, 0.14, 1.9)
    b.kind = KIND.rubber
    b.tube(TYRE, 0, 1.9, -0.2, 0.3, 0, 1.94, -0.16, 0.3, 16)
    b.kind = KIND.plain
    otto(b, far, 0, 1.12, 0.62, 1.25)
  }).name = 'tug'
  joint(root, 0, 3 - 0.14, -2.5, (b) => {
    b.kind = KIND.gloss
    b.glow = 1
    b.tube('#ffa02e', 0, 0, 0, 0.17, 0, 0.26, 0, 0.13, 12)
    b.box('#fff3c8', 0.14, 0.13, 0, 0.06, 0.18, 0.12)
    b.glow = 0
  }).name = 'lamp'
  for (let i = 0; i < 2; i++)
    joint(root, 0, 0, 0.3 + i * 2.9, (b) => {
      b.kind = KIND.metal
      b.box('#8b96a5', 0, 0.7, 0, 1.9, 0.16, 2.3)
      b.tube('#5b6675', 0, 0.6, -1.1, 0.05, 0, 0.6, -1.7, 0.05, 6)
      for (const s of [-1, 1]) {
        b.tube(C.yellow, s * 0.9, 0.7, 1.1, 0.05, s * 0.9, 1.9, 1.1, 0.05, 6)
        b.tube(C.yellow, s * 0.9, 0.7, -1.1, 0.05, s * 0.9, 1.9, -1.1, 0.05, 6)
      }
      b.kind = KIND.plain
      for (const s of [-1, 1])
        for (const z of [-0.7, 0.7]) wheel(b, far, s * 0.9, 0.34, z, 0.34, 0.24)
      for (let k = 0; k < 5; k++) {
        const from = b.pos.length
        luggage(b, far, i * 5 + k * 3 + 1, 0.72)
        const a = (hash(k * 3.1 + i) - 0.5) * 0.7
        const [x, y, z] = [
          [-0.45, 0.78, -0.6],
          [0.45, 0.78, -0.5],
          [-0.4, 0.78, 0.5],
          [0.45, 0.78, 0.6],
          [0, 1.9, 0],
        ][k]
        b.rework(from, (v) => {
          const c = Math.cos(a)
          const n = Math.sin(a)
          v.set(x + v.x * c + v.z * n, y + v.y, z - v.x * n + v.z * c)
        })
      }
    }).name = `cart${i}`
  return root
}

/** Little pictures of the family's towns: a peak, an orange, a bridge, a cat, a hill. */
export function sticker(
  b: Bag,
  k: number,
  x: number,
  y: number,
  z: number,
  s: number,
  tilt: number,
  side = 1,
) {
  const from = b.pos.length
  const paper = ['#2f7fd0', '#6fbf52', '#ff8b3d', '#1fa7a0', '#ffd24a'][k % 5]
  b.kind = KIND.gloss
  b.box('#ffffff', 0, 0, 0, 1.1, 1.1, 0.03)
  b.box(paper, 0, 0, 0.02, 0.98, 0.98, 0.03)
  const cone = (c: string, px: number, py: number, w: number, h: number) => {
    b.box(c, px, py, 0.05, w, h, 0.02)
  }
  if (k % 5 === 0) {
    // The mountain with its waterfall.
    for (let i = 0; i < 4; i++)
      cone(
        i > 2 ? '#ffffff' : '#3c5a48',
        0,
        -0.32 + i * 0.18,
        0.86 - i * 0.22,
        0.18,
      )
    cone('#e6f8ff', 0.05, -0.2, 0.1, 0.44)
  } else if (k % 5 === 1) {
    ball(b, '#ff9a1e', 0, -0.04, 0.03, 0.3, 0.3, 16, 8)
    b.box('#2f7a3a', 0.1, 0.32, 0.06, 0.24, 0.1, 0.03, { z: 0.5 })
  } else if (k % 5 === 2) {
    // The bridge.
    for (const px of [-0.24, 0.24]) cone('#c43a26', px, 0.02, 0.08, 0.72)
    cone('#c43a26', 0, -0.14, 0.94, 0.07)
    for (let i = 0; i < 5; i++)
      cone(
        '#c43a26',
        -0.16 + i * 0.08,
        0.12 + Math.abs(i - 2) * 0.06,
        0.09,
        0.04,
      )
  } else if (k % 5 === 3) {
    // A cat with a wide waist, at the harbour.
    ball(b, '#4a382c', 0, -0.14, 0.02, 0.32, 0.26, 16, 8)
    ball(b, '#4a382c', 0, 0.2, 0.03, 0.2, 0.18, 14, 8)
    for (const s2 of [-1, 1])
      b.cone('#4a382c', s2 * 0.13, 0.34, 0.08, 0.07, 0.16, 6)
    ball(b, '#ffffff', 0, -0.18, 0.16, 0.18, 0.16, 12, 6)
  } else {
    // Hills and a hot sun.
    ball(b, '#ff7a2f', 0.12, 0.14, 0, 0.2, 0.2, 14, 6)
    ball(b, '#8a9a3e', -0.2, -0.44, 0, 0.4, 0.36, 14, 6)
    ball(b, '#6f8234', 0.26, -0.48, 0.02, 0.36, 0.3, 14, 6)
  }
  b.kind = KIND.plain
  const c = Math.cos(tilt)
  const n = Math.sin(tilt)
  b.rework(from, (v) => {
    const px = v.x * c - v.y * n
    const py = v.x * n + v.y * c
    v.set(side * (x + px * s) * 1, y + py * s, z + side * v.z * s)
  })
}

/** Turns what was just drawn about the upright axis. */
function turned(b: Bag, from: number, yaw: number, x = 0, y = 0, z = 0) {
  const c = Math.cos(yaw)
  const n = Math.sin(yaw)
  b.rework(from, (v) =>
    v.set(x + v.x * c + v.z * n, y + v.y, z - v.x * n + v.z * c),
  )
}

/** A trolley case that runs off by itself, on its own two wheels. */
export function runaway(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    b.box('#ff8b3d', 0, 1.62, 0, 2.2, 2.5, 1.1)
    if (!far)
      for (const x of [-0.8, -0.4, 0, 0.4, 0.8])
        b.box('#ffa35c', x, 1.62, 0, 0.16, 2.56, 1.18)
    b.kind = KIND.steel
    b.box('#5b6675', 0, 1.62, 0, 2.28, 0.1, 1.2)
    for (const s of [-1, 1]) {
      b.tube('#aab4c1', s * 0.5, 2.8, 0.3, 0.06, s * 0.5, 4, 0.5, 0.06, 8)
      wheel(b, far, s * 0.9, 0.34, 0.2, 0.34, 0.26)
    }
    b.kind = KIND.rubber
    b.tube(TYRE, -0.62, 4, 0.5, 0.11, 0.62, 4, 0.5, 0.11, 10)
    b.kind = KIND.plain
    eyes(b, 0.48, 2.16, -0.6, 0.38, '#d96a24')
    smile(b, 1.36, -0.64, 0.5, 0.06)
    // A sock wants out, and a tie flies behind.
    b.kind = KIND.fabric
    pipe(
      b,
      '#7a55c4',
      [
        [1.1, 1.7, 0],
        [1.5, 1.66, 0.1],
        [1.66, 1.3, 0.2],
        [1.9, 1.2, 0.22],
      ],
      0.14,
      8,
    )
    pipe(
      b,
      C.teal,
      [
        [-1.1, 2.3, 0.2],
        [-1.4, 2.4, 0.7],
        [-1.3, 2.3, 1.3],
        [-1.5, 2.44, 1.9],
      ],
      0.1,
      6,
    )
    b.kind = KIND.plain
    if (far) return
    sticker(b, 1, -0.5, 2.2, 0.62, 0.8, 0.2)
    sticker(b, 0, 0.5, 1.3, 0.62, 0.8, -0.25)
  }).name = 'case'
  return root
}

/** A steamer trunk that has seen every town of the family. It tumbles. */
export function trunk(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 1.4, 0, (b) => {
    b.kind = KIND.gloss
    b.box('#8a4a2c', 0, 0, 0, 2.7, 1.9, 1.9)
    b.kind = KIND.metal
    for (const x of [-1, 0, 1]) b.box('#e0b04a', x, 0, 0, 0.16, 1.98, 1.98)
    for (const y of [-0.96, 0.96])
      for (const z of [-0.96, 0.96]) b.box('#e0b04a', 0, y, z, 2.78, 0.14, 0.14)
    for (const s of [-1, 1])
      for (const y of [-0.9, 0.9])
        for (const z of [-0.9, 0.9])
          ball(b, '#f2cc78', s * 1.32, y, z, 0.18, 0.18, 10, 6)
    b.kind = KIND.fabric
    for (const s of [-1, 1]) b.box('#4a2a1c', s * 1.42, 0.1, 0, 0.1, 0.2, 0.8)
    b.kind = KIND.plain
    if (far) return
    // Stickers on all four sides that come round.
    sticker(b, 2, -0.5, 0, 0.99, 0.86, 0.12)
    sticker(b, 3, 0.52, 0.05, 0.99, 0.8, -0.2)
    const back = b.pos.length
    sticker(b, 0, -0.5, 0, 0.99, 0.86, -0.1)
    sticker(b, 4, 0.52, 0, 0.99, 0.8, 0.24)
    turned(b, back, Math.PI)
    for (const [k, side] of [
      [1, 1],
      [2, -1],
    ] as const) {
      const from = b.pos.length
      sticker(b, k, 0.5, 0.1, 0.99, 0.82, 0.2)
      sticker(b, k + 2, -0.5, -0.05, 0.99, 0.8, -0.15)
      b.rework(from, (v) => {
        const { y, z } = v
        v.y = side * z
        v.z = -side * y
      })
    }
  }).name = 'trunk'
  return root
}

/** A duffel bag that somebody upstairs lets go of. */
export function duffel(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 1.1, 0, (b) => {
    b.kind = KIND.fabric
    const n = far ? 10 : 24
    hull(
      b,
      [
        [-1.7, 0.1, 0.1, 0],
        [-1.6, 0.8, 0.8, 0],
        [-1.3, 1.02, 1.02, 0],
        [-0.5, 1.12, 1.06, 0],
        [0.5, 1.12, 1.06, 0],
        [1.3, 1.02, 1.02, 0],
        [1.6, 0.8, 0.8, 0],
        [1.7, 0.1, 0.1, 0],
      ],
      n,
      (ring) =>
        ring === 1 || ring === 5 ? C.teal : ring === 3 ? '#f7f4ec' : '#2f7fd0',
    )
    for (const z of [-0.6, 0.6]) hoop(b, '#20262f', 0, 0, z, 1.13, 0.1, 0.16, n)
    pipe(
      b,
      '#20262f',
      [
        [-0.5, 1, -0.6],
        [-0.4, 1.7, -0.3],
        [-0.4, 1.7, 0.3],
        [-0.5, 1, 0.6],
      ],
      0.09,
      8,
    )
    b.kind = KIND.steel
    b.box('#c9d1da', 0, 1.06, 0, 0.1, 0.06, 2.6)
    b.kind = KIND.plain
    // A rubber duck looks out where the zip gave up.
    b.kind = KIND.gloss
    ball(b, '#ffd23a', 0.3, 1.24, -0.9, 0.26, 0.22, 14, 8)
    ball(b, '#ffd23a', 0.3, 1.54, -1.02, 0.19, 0.19, 14, 8)
    b.cone('#ff7a2f', 0.3, 1.5, -1.24, 0.07, 0.1, 8)
    for (const s of [-1, 1])
      ball(b, EYE, 0.3 + s * 0.09, 1.6, -1.18, 0.03, 0.04, 8, 5)
    b.kind = KIND.plain
  }).name = 'case'
  return root
}

/** A trolley of drinks and somebody who means to serve them. */
export function trolley(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.metal
    b.box('#d3dbe2', 0, 1, 0, 1.7, 1.6, 1.1)
    b.kind = KIND.gloss
    b.box(C.orange, 0, 1.58, 0, 1.74, 0.2, 1.14)
    b.box('#f1f4f7', 0, 1.88, 0, 1.86, 0.1, 1.24)
    if (!far)
      for (const side of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const x = (i % 3) * 0.54 - 0.54
          const y = 0.6 + Math.floor(i / 3) * 0.6
          b.box(
            i % 2 ? '#aeb9c4' : '#bcc6cf',
            x,
            y,
            side * 0.56,
            0.48,
            0.5,
            0.05,
          )
          b.box('#5b6675', x, y + 0.12, side * 0.6, 0.2, 0.05, 0.06)
        }
    // It means well, and it never looks where it goes.
    eyes(b, 0.27, 1.2, -0.6, 0.23, C.orange)
    smile(b, 0.78, -0.63, 0.3, 0.045)
    b.kind = KIND.fabric
    for (const s of [-1, 1]) b.cone(C.red, s * 0.12, 0.5, -0.65, 0.12, 0.22, 10)
    b.kind = KIND.steel
    // The bar that it is pushed by.
    b.tube('#dfe5ec', -0.72, 1.2, 0.78, 0.045, 0.72, 1.2, 0.78, 0.045, 8)
    for (const s of [-1, 1])
      b.tube('#dfe5ec', s * 0.7, 1.2, 0.5, 0.04, s * 0.7, 1.2, 0.78, 0.045, 8)
    b.kind = KIND.gloss
    // Bottles, a tower of cups, a teapot and a pineapple.
    const bottles = [
      '#ff8b3d',
      '#6fbf52',
      '#e5382f',
      '#ffc42e',
      '#7ad0ff',
      '#7a55c4',
    ]
    b.kind = KIND.glass
    bottles.forEach((c, i) => {
      const x = -0.72 + i * 0.24
      const z = i % 2 ? 0.34 : 0.06
      lathe(
        b,
        (ring) => (ring > 3 ? '#fff3dc' : c),
        x,
        1.93,
        z,
        [
          [0.1, 0],
          [0.11, 0.05],
          [0.11, 0.34],
          [0.045, 0.46],
          [0.045, 0.56],
          [0, 0.57],
        ],
        far ? 6 : 12,
      )
    })
    b.kind = KIND.gloss
    for (let i = 0; i < (far ? 1 : 7); i++)
      b.tube(
        '#ffffff',
        0.7,
        1.93 + i * 0.1,
        -0.3,
        0.08,
        0.7,
        2.08 + i * 0.1,
        -0.3,
        0.11,
        12,
      )
    lathe(
      b,
      '#ef7fb2',
      -0.45,
      1.93,
      -0.32,
      [
        [0.14, 0],
        [0.24, 0.1],
        [0.24, 0.24],
        [0.12, 0.34],
        [0.05, 0.4],
        [0, 0.44],
      ],
      16,
    )
    pipe(
      b,
      '#ef7fb2',
      [
        [-0.24, 2.05, -0.32],
        [-0.08, 2.1, -0.32],
        [-0.02, 2.26, -0.32],
      ],
      0.04,
      6,
    )
    lathe(
      b,
      (r) => (r % 2 ? '#e0a02e' : '#c98a24'),
      0.2,
      1.93,
      -0.34,
      [
        [0.1, 0],
        [0.16, 0.1],
        [0.17, 0.22],
        [0.12, 0.34],
        [0, 0.38],
      ],
      12,
    )
    if (!far) b.stamp(PLANTS.grass, { x: 0.2, y: 2.28, z: -0.34, size: 0.4 })
    b.kind = KIND.plain
    for (const x of [-0.7, 0.7])
      for (const z of [-0.4, 0.4]) wheel(b, far, x, 0.16, z, 0.16, 0.12)
  }).name = 'cart'
  joint(root, 0, 0, 1.25, (b) => {
    // One hand on the bar at the back, one for the passengers.
    figure(b, {
      size: 1.18,
      turn: Math.PI,
      hands: [
        [0.3, 1.02, 0.36],
        [-0.3, 1.02, 0.36],
      ],
      cut: 'bun',
      legs: 'skirt',
      sleeves: 'long',
      shirt: 'uniform',
      trim: C.orange,
      scarf: true,
      top: C.teal,
      hair: '#7a3b22',
      pants: '#24406b',
      seed: 21,
    })
    // A small hat, worn at the regulation angle.
    b.kind = KIND.fabric
    lathe(
      b,
      C.teal,
      0.06,
      2.12,
      0,
      [
        [0.16, 0],
        [0.17, 0.1],
        [0, 0.13],
      ],
      14,
    )
    b.kind = KIND.plain
  }).name = 'crew'
  return root
}

/** The teddy in seat 12F. He is as large as he feels, and he has a cold. */
export function teddy(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 12 : 28
  const m = far ? 7 : 16
  const fur = '#c98a4b'
  const pale = '#eccb98'
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.fabric
    // A seat that was not made for him.
    b.box(C.teal, 0, 0.9, 0.5, 4.4, 0.9, 3)
    b.box(C.teal, 0, 3.2, 2, 4.4, 4.6, 0.8, { x: -0.12 })
    for (const s of [-1, 1]) b.box('#24406b', s * 2.3, 1.8, 0.4, 0.4, 0.5, 2.6)
    ball(b, fur, 0, 2.7, 0.3, 1.65, 1.75, n, m)
    ball(b, pale, 0, 2.7, -0.42, 1.12, 1.2, n, m)
    for (const s of [-1, 1]) {
      hull(
        b,
        [
          [-2.5, 0.1, 0.1, 1.5],
          [-2.35, 0.62, 0.66, 1.5],
          [-1.9, 0.72, 0.74, 1.5],
          [0, 0.6, 0.62, 1.7],
          [0.4, 0.2, 0.2, 1.8],
        ],
        n,
        (ring) => (ring === 0 ? pale : fur),
        s * 1.1,
      )
    }
    // The belt fits, just.
    b.tube('#20262f', 0, 2, 0.24, 1.68, 0, 2.24, 0.24, 1.72, n)
    b.kind = KIND.steel
    b.box('#dfe5ec', 0, 2.12, -1.44, 0.6, 0.4, 0.12)
    b.kind = KIND.plain
  }).name = 'body'
  const head = joint(root, 0, 4.5, 0.2, (b) => {
    b.kind = KIND.fabric
    ball(b, fur, 0, 0.9, 0, 1.4, 1.26, n, m)
    for (const s of [-1, 1]) {
      ball(b, fur, s * 1.06, 1.9, 0.1, 0.5, 0.5, n, m)
      ball(b, pale, s * 1.04, 1.9, -0.24, 0.32, 0.34, n, m)
    }
    ball(b, pale, 0, 0.56, -1, 0.72, 0.56, n, m)
    b.kind = KIND.gloss
    // The nose is red. It has been a long flight.
    ball(b, '#e5483f', 0, 0.86, -1.62, 0.3, 0.24, 16, 10)
    b.kind = KIND.plain
    eyes(b, 0.52, 1.2, -1.04, 0.25, fur)
    b.kind = KIND.fabric
    b.tube(C.red, 0, -0.42, 0, 1.06, 0, 0, 0, 1.12, n)
    b.box(C.red, 0.7, -0.7, -0.9, 0.5, 1.2, 0.2, { z: 0.2 })
    b.kind = KIND.plain
  })
  head.name = 'head'
  joint(head, 0, 0.36, -1.5, (b) => {
    b.kind = KIND.gloss
    ball(b, '#5b2433', 0, 0, 0, 0.2, 0.2, 14, 8)
    b.kind = KIND.plain
  }).name = 'mouth'
  for (const s of [-1, 1])
    joint(root, s * 1.5, 3.5, 0, (b) => {
      b.kind = KIND.fabric
      pipe(
        b,
        fur,
        [
          [0, 0, 0],
          [s * 0.7, -0.5, -0.5],
          [s * 0.5, -0.8, -1.3],
        ],
        (u) => 0.5 - 0.06 * u,
        far ? 8 : 16,
      )
      ball(b, pale, s * 0.5, -0.8, -1.4, 0.44, 0.44, 14, 10)
      if (s > 0) {
        // His handkerchief, with aeroplanes on it.
        b.box('#ffffff', 0.5, -0.4, -1.8, 1.3, 1.2, 0.06, { x: 0.3, z: 0.2 })
        for (let i = 0; i < 4; i++)
          b.box(
            C.blue,
            0.2 + (i % 2) * 0.6,
            -0.7 + (i >> 1) * 0.5,
            -1.86,
            0.3,
            0.08,
            0.05,
            { z: 0.6 },
          )
      }
      b.kind = KIND.plain
    }).name = s < 0 ? 'armL' : 'armR'
  return root
}

/** The case that nobody ever collects. It has gone further than all the rest. */
export function lost(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const body = joint(root, 0, 0, 0)
  body.name = 'body'
  joint(body, 0, 0.75, 0, (b) => {
    b.kind = KIND.rubber
    b.box('#e5382f', 0, 0, 0, 3.7, 1.3, 2.8)
    b.kind = KIND.gloss
    for (const x of [-1.2, 1.2]) b.box('#ffc42e', x, 0, 0, 0.3, 1.36, 2.86)
    b.kind = KIND.steel
    for (const x of [-1.2, 1.2])
      b.box('#dfe5ec', x, 0.1, -1.46, 0.42, 0.44, 0.1)
    b.kind = KIND.rubber
    pipe(
      b,
      '#20262f',
      [
        [-0.5, 0, 1.4],
        [-0.5, 0, 1.76],
        [0.5, 0, 1.76],
        [0.5, 0, 1.4],
      ],
      0.1,
      8,
    )
    b.kind = KIND.plain
    eyes(b, 0.44, 0.22, -1.42, 0.26, '#b92a22')
    smile(b, -0.16, -1.44, 0.4, 0.05, '#ffffff')
    // Baggage tags from every airport there is, and one from none.
    b.kind = KIND.cardboard
    for (let i = 0; i < 4; i++)
      b.box(
        ['#fff3dc', '#ffd24a', '#7ad0ff', '#ffffff'][i],
        0.66 + i * 0.2,
        -0.1 - i * 0.1,
        1.6 + i * 0.05,
        0.26,
        0.5,
        0.03,
        { z: i * 0.3 - 0.4 },
      )
    b.kind = KIND.plain
    if (far) return
    // From above one sees where it has been.
    const from = b.pos.length
    sticker(b, 3, -0.45, 0.4, 0, 0.9, 0.2)
    sticker(b, 2, 0.5, -0.4, 0, 0.9, -0.3)
    sticker(b, 0, 0.5, 0.66, 0, 0.7, 0.4)
    sticker(b, 4, -0.5, -0.7, 0, 0.7, -0.1)
    b.rework(from, (v) => {
      const { y, z } = v
      v.y = 0.66 + z
      v.z = -y
    })
  }).name = 'case'
  return root
}

/** Somebody in a space suit, who swims rather than walks. */
export function astronaut(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 10 : 22
  const m = far ? 6 : 14
  const suit = '#f2f4f7'
  // His lifeline. cast.ts leads it to a cleat on the rail.
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    b.tube(C.yellow, 0, 0, 0, 0.06, 0, 0, 1, 0.06, far ? 5 : 9)
    b.kind = KIND.plain
  }).name = 'line'
  const body = joint(root, 0, 1.5, 0, (b) => {
    b.kind = KIND.fabric
    ball(b, suit, 0, 0.1, 0, 0.62, 0.78, n, m)
    b.tube(C.orange, 0, -0.32, 0, 0.6, 0, -0.18, 0, 0.62, n)
    b.kind = KIND.gloss
    // The pack with its small jets.
    b.box('#dfe5ec', 0, 0.26, 0.62, 1.1, 1.3, 0.5)
    b.box(C.teal, 0, 0.6, 0.9, 0.8, 0.2, 0.06)
    for (const s of [-1, 1]) {
      b.tube(
        '#aab4c1',
        s * 0.42,
        -0.36,
        0.66,
        0.13,
        s * 0.42,
        -0.62,
        0.66,
        0.18,
        12,
      )
      b.box(C.yellow, s * 0.36, 0.9, 0.62, 0.2, 0.1, 0.3)
    }
    b.box('#c9d1da', 0, 0.22, -0.62, 0.6, 0.4, 0.16)
    b.glow = 0.9
    ;['#ff5a4a', '#ffd24a', '#4dff7a'].forEach((c, i) =>
      ball(b, c, -0.18 + i * 0.18, 0.3, -0.71, 0.05, 0.05, 8, 5),
    )
    b.glow = 0
    b.kind = KIND.plain
  })
  body.name = 'body'
  joint(body, 0, 1.18, -0.04, (b) => {
    b.kind = KIND.gloss
    ball(b, '#ffffff', 0, 0, 0.06, 0.62, 0.62, n, m)
    // A gold visor in which the whole Earth is reflected.
    b.kind = KIND.chrome
    b.glow = 0.12
    ball(b, '#ffb840', 0, 0.02, -0.16, 0.52, 0.46, n, m)
    b.glow = 0
    b.kind = KIND.gloss
    hoop(b, C.orange, 0, -0.5, 0.02, 0.5, 0.1, 0.12, n)
    b.box(C.red, 0, 0.62, 0.08, 0.14, 0.06, 0.9)
    b.kind = KIND.plain
  }).name = 'head'
  for (const s of [-1, 1]) {
    joint(body, s * 0.56, 0.5, 0, (b) => {
      b.kind = KIND.fabric
      pipe(
        b,
        suit,
        [
          [0, 0, 0],
          [s * 0.46, 0.06, -0.1],
          [s * 0.9, 0.2, -0.3],
        ],
        0.23,
        far ? 7 : 14,
      )
      b.tube(
        C.orange,
        s * 0.62,
        0.1,
        -0.16,
        0.25,
        s * 0.72,
        0.13,
        -0.2,
        0.25,
        14,
      )
      b.kind = KIND.gloss
      ball(b, C.orange, s * 1.02, 0.24, -0.36, 0.23, 0.22, 14, 8)
      b.kind = KIND.plain
    }).name = s < 0 ? 'armL' : 'armR'
    joint(body, s * 0.28, -0.6, 0, (b) => {
      b.kind = KIND.fabric
      pipe(
        b,
        suit,
        [
          [0, 0, 0],
          [s * 0.06, -0.4, -0.1],
          [s * 0.1, -0.86, 0.04],
        ],
        0.27,
        far ? 7 : 14,
      )
      b.kind = KIND.rubber
      ball(b, C.orange, s * 0.1, -0.98, -0.08, 0.32, 0.2, 14, 8)
      b.kind = KIND.plain
    }).name = s < 0 ? 'legL' : 'legR'
  }
  return root
}

/** A shooting star that shot. */
export function meteor(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 1.2, 0, (b) => {
    b.kind = KIND.rock
    b.lump('#6b5148', 0, 0, 0, 1.3, 1.16, 1.24, 5, far ? 1 : 2, '#4a3834')
    b.kind = KIND.plain
    b.glow = 1
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4
      const y = -0.7 + i * 0.22
      const r = Math.sqrt(Math.max(0, 1 - (y / 1.2) ** 2)) * 1.18
      b.lump(
        i % 2 ? '#ff7a2a' : '#ffc24a',
        Math.cos(a) * r,
        y,
        Math.sin(a) * r,
        0.3,
        0.2,
        0.3,
        i,
        0,
      )
    }
    b.glow = 0
    eyes(b, 0.4, 0.3, -1.06, 0.26, '#4a3834')
  }).name = 'rock'
  return root
}

/** A blanket of solar cells on a post, turning to look for the sun. */
export function panel(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.metal
    lathe(
      b,
      (r) => (r === 1 ? C.yellow : '#aab4c1'),
      0,
      -0.1,
      0,
      [
        [1.1, 0],
        [1.1, 0.2],
        [0.7, 0.36],
        [0.5, 0.4],
        [0.42, 1.4],
        [0, 1.44],
      ],
      far ? 12 : 24,
    )
    b.kind = KIND.plain
    b.glow = 1
    ball(b, '#ff5a3a', 0, 1.5, 0, 0.2, 0.2, 12, 8)
    b.glow = 0
  })
  joint(root, 0, 0.8, 0, (b) => {
    // Its long side lies across the hub, and its cells face up a little.
    for (const s of [-1, 1]) array(b, far, s * 0.5, s * 3.3, 0, 0, 1.9, 0.35)
    b.kind = KIND.rubber
    for (const s of [-1, 1])
      b.box(s > 0 ? C.orange : C.yellow, s * 3.34, 0, 0, 0.2, 0.5, 1.9, {
        x: -0.35,
      })
    b.kind = KIND.plain
  }).name = 'arm'
  return root
}

/** A salad that got away: a melon, oranges, bananas and a surprised carrot. */
export function fruit(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 10 : 24
  joint(root, 0, 1.3, 0, (b) => {
    b.kind = KIND.gloss
    lathe(
      b,
      (_, k) => (k % 4 < 2 ? '#2f7a3a' : '#7cc04a'),
      0,
      -1,
      0,
      Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * Math.PI
        return [Math.max(0.01, Math.sin(a) * 1.12), 1 - Math.cos(a)] as const
      }),
      far ? 12 : 32,
    )
    b.kind = KIND.plain
    eyes(b, 0.36, 0.2, -0.96, 0.27)
    smile(b, -0.18, -1.08, 0.3, 0.05)
  }).name = 'melon'
  const small = joint(root, 0, 1.3, 0)
  small.name = 'rest'
  const bits: [string, (b: Bag) => void][] = [
    [
      'orange',
      (b) => {
        b.kind = KIND.peel
        ball(b, '#ff9a1e', 0, 0, 0, 0.5, 0.48, n, 12)
        b.kind = KIND.foliage
        b.box('#2f7a3a', 0.12, 0.5, 0, 0.36, 0.04, 0.16, { z: 0.3 })
      },
    ],
    [
      'banana',
      (b) => {
        b.kind = KIND.gloss
        pipe(
          b,
          '#ffd23a',
          [
            [-0.6, 0.24, 0],
            [-0.36, -0.08, 0],
            [0, -0.2, 0],
            [0.36, -0.08, 0],
            [0.6, 0.24, 0],
          ],
          (u) => 0.06 + 0.15 * Math.sin(Math.PI * u),
          12,
        )
        ball(b, '#5a3b26', -0.62, 0.28, 0, 0.07, 0.07, 8, 5)
      },
    ],
    [
      'tomato',
      (b) => {
        b.kind = KIND.gloss
        ball(b, '#ee3a2a', 0, 0, 0, 0.42, 0.36, n, 12)
        b.kind = KIND.foliage
        for (let i = 0; i < 5; i++)
          b.box(
            '#2f7a3a',
            Math.cos(i * 1.26) * 0.14,
            0.35,
            Math.sin(i * 1.26) * 0.14,
            0.26,
            0.03,
            0.08,
            { y: -i * 1.26 },
          )
      },
    ],
    [
      'carrot',
      (b) => {
        b.kind = KIND.gloss
        b.tube('#ff7a2f', 0, -0.6, 0, 0.03, 0, 0.36, 0, 0.2, 14)
        b.kind = KIND.plain
        for (let i = 0; i < 4; i++)
          b.tube(
            '#4f9a3e',
            0,
            0.34,
            0,
            0.05,
            Math.cos(i * 1.6) * 0.22,
            0.86,
            Math.sin(i * 1.6) * 0.22,
            0.02,
            6,
          )
      },
    ],
    [
      'grape',
      (b) => {
        b.kind = KIND.gloss
        for (let i = 0; i < 12; i++)
          ball(
            b,
            i % 3 ? '#7a3fa0' : '#9a5cc0',
            (hash(i) - 0.5) * 0.5,
            0.3 - i * 0.055,
            (hash(i * 3) - 0.5) * 0.5,
            0.15,
            0.15,
            10,
            7,
          )
      },
    ],
    [
      'apple',
      (b) => {
        b.kind = KIND.gloss
        ball(b, '#d8362a', 0, 0, 0, 0.42, 0.4, n, 12)
        b.tube('#5a3b26', 0, 0.34, 0, 0.03, 0.05, 0.56, 0, 0.02, 6)
      },
    ],
  ]
  bits.forEach(([, draw], i) => {
    joint(small, 0, 0, 0, (b) => {
      draw(b)
      b.kind = KIND.plain
    }).name = `f${i}`
  })
  return root
}

/** A drop as it hangs where nothing pulls at it: round, and never quite. */
export function globule(
  b: Bag,
  color: string,
  r: number,
  seed: number,
  far: boolean,
) {
  const from = b.pos.length
  ball(b, color, 0, 0, 0, r, r * 0.94, far ? 12 : 40, far ? 8 : 26)
  b.rework(from, (v) => {
    const k =
      1 +
      0.07 * Math.sin((v.x / r) * 2.3 + seed) +
      0.06 * Math.sin((v.y / r) * 2.9 + seed * 2.1) +
      0.06 * Math.sin((v.z / r) * 2.6 + seed * 3.7)
    v.multiplyScalar(k)
  })
}

/** A ball of water with a goldfish in it who has never been happier. */
export function blob(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const body = joint(root, 0, 1.5, 0)
  body.name = 'body'
  joint(body, 0, 0, 0, (b) => {
    b.kind = KIND.glass
    globule(b, '#7fd2f4', 1.75, 3, far)
    b.kind = KIND.plain
    b.glow = 0.5
    ball(b, '#ffffff', -0.7, 0.9, -1.1, 0.24, 0.16, 12, 8)
    ball(b, '#ffffff', -0.36, 1.16, -1.06, 0.1, 0.08, 10, 6)
    b.glow = 0
    // Drops that come along.
    b.kind = KIND.glass
    for (let i = 0; i < 6; i++) {
      const a = i * 1.9
      ball(
        b,
        '#a8e0fa',
        Math.cos(a) * (2 + (i % 3) * 0.24),
        0.9 - i * 0.36,
        Math.sin(a) * 2,
        0.14 + (i % 3) * 0.07,
        0.14 + (i % 3) * 0.07,
        12,
        8,
      )
    }
    b.kind = KIND.plain
  }).name = 'water'
  joint(body, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    // He swims just under the skin, where one can see him.
    const n = far ? 8 : 18
    hull(
      b,
      [
        [-0.6, 0.05, 0.05, 0],
        [-0.5, 0.16, 0.2, 0],
        [-0.1, 0.26, 0.36, 0],
        [0.3, 0.14, 0.2, 0],
        [0.5, 0.05, 0.08, 0],
      ],
      n,
      (r) => (r === 1 ? '#ffb23a' : '#ff7a1e'),
      1.72,
    )
    b.box('#ff9a2e', 1.72, 0.1, 0.72, 0.06, 0.6, 0.4, { x: 0.3 })
    b.box('#ff9a2e', 1.72, 0.42, -0.1, 0.05, 0.3, 0.4)
    ball(b, '#ffffff', 1.94, 0.1, -0.34, 0.09, 0.1, 10, 6)
    ball(b, EYE, 2.01, 0.1, -0.36, 0.05, 0.06, 8, 5)
    b.kind = KIND.plain
  }).name = 'fish'
  return root
}

/** A robot who cleans windows, hums, and takes his break in sunlight. */
export function cleaner(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 12 : 28
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    lathe(
      b,
      (r) => (r < 2 ? '#39424f' : r === 3 ? C.teal : '#f7f4ec'),
      0,
      0.4,
      0,
      [
        [0.9, 0],
        [1.2, 0.1],
        [1.25, 0.3],
        [1.2, 0.44],
        [1.24, 0.7],
        [1.1, 1.24],
        [0.7, 1.56],
        [0, 1.66],
      ],
      n,
    )
    b.kind = KIND.gloss
    ball(b, '#16202e', 0, 1.24, -0.66, 0.78, 0.4, n, 10)
    b.kind = KIND.plain
    b.glow = 1
    for (const s of [-1, 1])
      ball(b, '#6ff2ff', s * 0.3, 1.32, -1.32, 0.13, 0.17, 12, 8)
    smile(b, 1.06, -1.36, 0.2, 0.035, '#6ff2ff')
    b.glow = 0
    b.kind = KIND.steel
    b.tube('#aab4c1', 0, 2, 0, 0.04, 0, 2.5, 0, 0.03, 6)
    b.kind = KIND.plain
    // His bucket, and a duster in a holster.
    b.kind = KIND.gloss
    b.tube(C.yellow, 0.2, 1.4, 1.1, 0.26, 0.2, 1.9, 1.16, 0.34, 16)
    b.kind = KIND.foam
    for (let i = 0; i < 7; i++)
      ball(
        b,
        '#ffffff',
        0.2 + (hash(i) - 0.5) * 0.44,
        1.96 + hash(i * 3) * 0.16,
        1.16 + (hash(i * 5) - 0.5) * 0.44,
        0.14,
        0.13,
        10,
        6,
      )
    b.kind = KIND.plain
  }).name = 'body'
  joint(root, 0, 2.56, 0, (b) => {
    b.glow = 1
    ball(b, C.orange, 0, 0, 0, 0.13, 0.13, 12, 8)
    b.glow = 0
  }).name = 'lamp'
  for (const s of [-1, 1])
    joint(root, s * 0.95, 0.2, -0.75, (b) => {
      // Round brushes that spin.
      b.kind = KIND.straw
      for (let i = 0; i < (far ? 8 : 26); i++) {
        const a = (i / (far ? 8 : 26)) * TAU
        b.tube(
          i % 2 ? C.orange : '#ffd24a',
          Math.cos(a) * 0.2,
          0.1,
          Math.sin(a) * 0.2,
          0.05,
          Math.cos(a) * 0.78,
          -0.12,
          Math.sin(a) * 0.78,
          0.09,
          5,
        )
      }
      b.kind = KIND.metal
      b.tube('#5b6675', 0, 0, 0, 0.28, 0, 0.36, 0, 0.2, 14)
      b.kind = KIND.plain
    }).name = s < 0 ? 'brushL' : 'brushR'
  return root
}

/** An aerial that sweeps round, with a small dish at either end. */
export function aerial(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.metal
    lathe(
      b,
      (r) => (r === 2 ? C.red : HAZE[r % 2]),
      0,
      -0.1,
      0,
      [
        [1.2, 0],
        [1.2, 0.16],
        [0.8, 0.3],
        [0.8, 0.44],
        [0.34, 0.6],
        [0.26, 2.4],
        [0, 2.5],
      ],
      far ? 12 : 24,
    )
    b.kind = KIND.plain
    b.glow = 1
    ball(b, '#ff4636', 0, 2.6, 0, 0.2, 0.2, 12, 8)
    b.glow = 0
  })
  joint(root, 0, 0.8, 0, (b) => {
    const from = b.pos.length
    truss(b, far, -3, 3, 0.5, 0.5, 0)
    turned(b, from, Math.PI / 2)
    // Striped, to be seen from afar, and with a face that looks around.
    b.kind = KIND.gloss
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++)
        b.box(
          i % 2 ? '#ffffff' : C.orange,
          s * (0.55 + i * 0.44),
          0,
          0,
          0.45,
          0.36,
          0.36,
        )
    ball(b, '#ffffff', 0, 1.05, 0, 0.56, 0.52, far ? 12 : 26, far ? 8 : 16)
    b.tube(C.orange, 0, 0.94, 0, 0.58, 0, 1.06, 0, 0.58, far ? 12 : 26)
    eyes(b, 0.22, 1.16, -0.44, 0.19)
    smile(b, 0.86, -0.54, 0.2, 0.035)
    for (const s of [-1, 1]) {
      const start = b.pos.length
      b.kind = KIND.gloss
      lathe(
        b,
        (r) => (r === 2 ? C.orange : '#ffffff'),
        0,
        0,
        0,
        [
          [0.09, 0],
          [0.56, 0.13],
          [0.9, 0.42],
          [0.84, 0.44],
          [0.5, 0.19],
          [0, 0.08],
        ],
        far ? 10 : 26,
      )
      b.kind = KIND.plain
      b.glow = 1
      ball(b, '#ffd24a', 0, 0.6, 0, 0.1, 0.1, 10, 6)
      b.glow = 0
      b.rework(start, (v) => {
        const { x, y } = v
        v.x = s * (2.9 + y)
        v.y = -s * x * s
      })
    }
  }).name = 'arm'
  return root
}

const HAZE = ['#c9d1da', '#eef1f5']

/** A module that has come loose, and does not know which way is home. */
export function adrift(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 2, 0, (b) => {
    const from = b.pos.length
    tank(b, far, { z0: -3.4, z1: 3.4, r: 1.9 })
    turned(b, from, Math.PI / 2)
    b.kind = KIND.plain
    eyes(b, 0.6, 0.5, -1.7, 0.42, HAZE[0])
    // A small worried mouth.
    b.kind = KIND.gloss
    ball(b, '#5b2433', 0, -0.44, -1.84, 0.2, 0.16, 12, 8)
    b.kind = KIND.plain
    for (const s of [-1, 1]) {
      b.glow = 1
      ball(b, '#ff4636', s * 2.4, 1.86, 0, 0.24, 0.24, 12, 8)
      b.glow = 0
      pipe(
        b,
        s < 0 ? C.orange : C.teal,
        [
          [s * 3.3, 0, 0],
          [s * 4, -0.3, 0.2],
          [s * 4.3, -1, 0],
          [s * 4.9, -1.2, 0.3],
        ],
        0.12,
        8,
      )
    }
  }).name = 'body'
  return root
}

/** Three surfers and a dog, in step, each under a board. */
export function surfers(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const boards = [
    ['#ffd24a', '#ff7a2f'],
    ['#38c2b0', '#fff8ec'],
    ['#ff6fa0', '#ffffff'],
  ]
  for (let i = 0; i < 3; i++)
    joint(root, 0, 0, -2.4 + i * 2, (b) => {
      figure(b, {
        size: 1.12,
        turn: Math.PI,
        hands: [
          [0.27, 1.8, 0.06],
          [-0.27, 1.8, 0.06],
        ],
        cut: (['short', 'bob', 'tail'] as const)[i],
        legs: 'shorts',
        shirt: 'plain',
        sleeves: 'long',
        top: ['#20304a', '#7c2f5b', '#1f5f6f'][i],
        pants: ['#ff7a2f', '#20304a', '#ffc42e'][i],
        seed: 31 + i * 7,
      })
      b.kind = KIND.gloss
      const n = far ? 8 : 18
      const [deck, line] = boards[i]
      hull(
        b,
        [
          [-1.5, 0.03, 0.03, 2.34],
          [-1.3, 0.22, 0.07, 2.26],
          [-0.7, 0.4, 0.09, 2.2],
          [0.4, 0.42, 0.09, 2.18],
          [1.1, 0.28, 0.08, 2.2],
          [1.36, 0.03, 0.03, 2.22],
        ],
        n,
        (ring, a) =>
          Math.abs(Math.cos(a)) < 0.16
            ? line
            : ring === 1 || ring === 4
              ? line
              : deck,
      )
      for (const x of [-0.12, 0, 0.12])
        b.box('#20262f', x, 2.04, 1.08, 0.03, 0.2, 0.18)
      b.kind = KIND.plain
    }).name = `s${i}`
  joint(root, 0, 0, 3.3, (b) => {
    otto(b, far, 0, 0, 0, 0.9)
    b.kind = KIND.gloss
    hull(
      b,
      [
        [-0.7, 0.03, 0.03, 1.36],
        [-0.4, 0.22, 0.06, 1.3],
        [0.4, 0.2, 0.06, 1.3],
        [0.7, 0.03, 0.03, 1.34],
      ],
      12,
      () => '#7ad0ff',
    )
    b.kind = KIND.plain
  }).name = 's3'
  return root
}

/** The volleyball of a match that nobody will admit to be losing. */
export function volley(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 1.6, 0, (b) => {
    const tones = ['#ffffff', '#ffc42e', '#2f7fd0']
    const n = far ? 14 : 36
    const m = far ? 8 : 18
    b.kind = KIND.rubber
    // Panels run three different ways, as on a real one.
    lathe(
      b,
      (j, k) => {
        const lon = Math.floor((k / n) * 6)
        const lat = Math.abs(j + 0.5 - m / 2) / (m / 2)
        return lat > 0.66 ? tones[0] : tones[lon % 3]
      },
      0,
      -1.6,
      0,
      Array.from({ length: m + 1 }, (_, j) => {
        const a = (j / m) * Math.PI
        return [
          Math.max(0.01, Math.sin(a) * 1.6),
          1.6 - Math.cos(a) * 1.6,
        ] as const
      }),
      n,
    )
    b.kind = KIND.plain
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU
      pipe(
        b,
        '#39424f',
        Array.from({ length: 9 }, (_, j) => {
          const e = -0.95 + (j / 8) * 1.9
          return [
            Math.cos(a) * Math.cos(e) * 1.605,
            Math.sin(e) * 1.605,
            Math.sin(a) * Math.cos(e) * 1.605,
          ] as const
        }),
        0.025,
        4,
      )
    }
  }).name = 'ball'
  return root
}

/** The edge of a wave that runs up the sand: glass below, froth on its lip. */
export function wave(long: number) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    joint(root, 0, 0, 0, (b) => {
      const n = far ? 12 : 46
      const lip = (u: number) =>
        Math.sin(u * 17) * 0.55 +
        Math.sin(u * 43 + 1) * 0.3 +
        Math.sin(u * 7 + 2) * 0.8
      const row = (i: number) => {
        const u = i / n
        const z = (u - 0.5) * long
        const x = lip(u) * Math.sin(Math.PI * u) + Math.abs(u - 0.5) ** 3 * 30
        return { x, z }
      }
      const tones = ['#c9efe8', '#8edad2', '#4fbcc0', '#2f9fb0']
      const outs = [0.5, 2.6, 5.4, 9, 13]
      const ups = [0.1, 0.16, 0.12, 0.05, -0.3]
      b.kind = KIND.wet
      for (let i = 0; i < n; i++) {
        const [p, q] = [row(i), row(i + 1)]
        for (let k = 0; k < 4; k++) {
          const c = ink(tones[k])
          const at = (e: { x: number; z: number }, j: number) =>
            b.vert(e.x + outs[j], ups[j], e.z, c)
          b.quad(at(q, k), at(q, k + 1), at(p, k), at(p, k + 1))
        }
      }
      b.kind = KIND.foam
      for (let i = 0; i <= n; i++) {
        const { x, z } = row(i)
        for (let k = 0; k < (far ? 1 : 3); k++) {
          const h = hash(i * 3.1 + k * 7.7)
          b.lump(
            k ? '#f4fdfb' : '#ffffff',
            x + k * 0.5 + h * 0.5,
            0.1,
            z + (h - 0.5) * 1.4,
            0.62 - k * 0.12,
            0.34 - k * 0.07 + h * 0.12,
            0.8,
            i + k * 50,
          )
        }
      }
      // Threads of froth behind the lip.
      if (!far)
        for (let i = 0; i < 60; i++) {
          const h = hash(i * 5.3)
          const e = row(Math.floor(hash(i * 9.1) * n))
          b.lump(
            '#eefaf8',
            e.x + 1.6 + h * 6,
            0.14,
            e.z,
            0.5 + h * 0.4,
            0.06,
            0.16,
            i,
          )
        }
      b.kind = KIND.plain
    }).name = 'water'
    return root
  }
}
