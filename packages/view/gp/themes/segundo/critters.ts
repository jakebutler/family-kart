// Everybody here who is not a person: a gull, sea lions, a whale, an octopus.
import * as T from 'three'
import type { Bag } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe } from '../../shapes'
import { C, hull, type Ring } from './draw'
import { luggage } from './terminal'

const EYE = '#14181f'

function eyes(b: Bag, x: number, y: number, z: number, r: number, look = 0) {
  for (const s of [-1, 1]) {
    ball(b, '#ffffff', s * x, y, z, r, r, 8, 5)
    ball(b, EYE, s * x + look, y, z - r * 0.62, r * 0.6, r * 0.6, 8, 5)
  }
}

/** A cap with a badge, for anybody who flies. */
export function cap(b: Bag, x: number, y: number, z: number, r: number) {
  lathe(
    b,
    (j) => ['#20262f', '#24406b', '#24406b'][j],
    x,
    y,
    z,
    [
      [r * 0.9, 0],
      [r * 0.92, r * 0.34],
      [r * 1.34, r * 0.8],
      [0.01, r * 0.98],
    ],
    10,
  )
  b.box('#20262f', x, y + r * 0.08, z - r * 1.1, r * 1.5, r * 0.1, r * 0.8, {
    x: 0.2,
  })
  b.box(C.yellow, x, y + r * 0.56, z - r * 1.12, r * 0.42, r * 0.34, r * 0.1)
}

/** Captain Gil. He has never lost a chip. */
export function gull(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 6 : 10
  const body = joint(root, 0, 0.6, 0, (b) => {
    hull(
      b,
      [
        [-1.7, 0.3, 0.3, 0.55],
        [-1.2, 0.5, 0.5, 0.5],
        [-0.5, 0.62, 0.6, 0.1],
        [0.6, 0.6, 0.5, 0],
        [1.5, 0.3, 0.2, 0.12],
        [2.2, 0.5, 0.05, 0.16],
      ],
      n,
      (j) => (j > 3 ? '#8f99a6' : '#ffffff'),
    )
    b.cone(C.orange, 0, 0.44, -2.05, 0.2, 0.01, 4)
    // The beak, slightly open: he is always saying something.
    b.box('#ffa62e', 0, 0.56, -2.05, 0.28, 0.16, 0.9, { x: 0.1 })
    b.box('#e5702e', 0, 0.36, -1.95, 0.22, 0.1, 0.7, { x: 0.24 })
    eyes(b, 0.28, 0.76, -1.6, 0.17)
    cap(b, 0, 0.94, -1.35, 0.42)
    for (const s of [-1, 1])
      b.box('#ffa62e', s * 0.24, -0.6, 0.7, 0.12, 0.1, 0.9)
  })
  body.name = 'body'
  for (const s of [-1, 1]) {
    const arm = joint(body, s * 0.45, 0.2, -0.2, (b) => {
      b.box('#eef2f6', s * 0.85, 0, 0.1, 1.8, 0.14, 1.1)
      b.box('#aab4c0', s * 0.85, 0.02, 0.56, 1.8, 0.12, 0.36)
    })
    arm.name = s < 0 ? 'armL' : 'armR'
    joint(arm, s * 1.7, 0, 0.1, (b) => {
      b.box('#eef2f6', s * 0.7, 0, 0.08, 1.5, 0.12, 0.86, { y: s * -0.22 })
      b.box('#20262f', s * 1.6, 0, 0.36, 0.7, 0.11, 0.5, { y: s * -0.4 })
    }).name = s < 0 ? 'tipL' : 'tipR'
  }
  return root
}

const COAT = ['#5a463b', '#6f594b', '#85705f']

/** A sea lion with goggles, for the sea. */
export function swimmer(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 6 : 12
  const rings: Ring[] = [
    [-2.6, 0.1, 0.1, 0],
    [-2.3, 0.4, 0.36, 0],
    [-1.6, 0.6, 0.58, 0.06],
    [-0.6, 0.95, 0.9, 0],
    [0.6, 0.9, 0.86, 0],
  ]
  const front = joint(root, 0, 1.1, 0, (b) => {
    hull(b, rings, n, (j, a) => (Math.sin(a) < -0.5 ? '#cdb9a2' : COAT[j % 3]))
    ball(b, EYE, 0, 0.12, -2.66, 0.16, 0.12, 8, 5)
    // Goggles on an orange strap.
    b.tube(C.orange, 0, 0.18, -1.74, 0.62, 0, 0.18, -1.6, 0.62, n)
    for (const s of [-1, 1]) {
      b.tube(
        C.yellow,
        s * 0.24,
        0.32,
        -2.06,
        0.26,
        s * 0.3,
        0.36,
        -2.3,
        0.24,
        8,
      )
      b.tube(
        '#8fe9f0',
        s * 0.3,
        0.36,
        -2.3,
        0.2,
        s * 0.31,
        0.37,
        -2.33,
        0.18,
        8,
      )
      if (!far)
        for (let k = 0; k < 3; k++)
          b.box('#fff3dc', s * 0.6, -0.06 - k * 0.1, -2.36, 0.7, 0.03, 0.03, {
            y: s * 0.4,
          })
    }
  })
  front.name = 'front'
  for (const s of [-1, 1])
    joint(front, s * 0.8, -0.3, -0.5, (b) =>
      b.box('#4a3b32', s * 0.8, 0, 0.3, 1.8, 0.16, 0.8, { y: s * -0.4 }),
    ).name = s < 0 ? 'finL' : 'finR'
  const rear = joint(front, 0, 0, 0.6, (b) =>
    hull(
      b,
      [
        [0, 0.9, 0.86, 0],
        [1.2, 0.56, 0.52, 0],
        [2.1, 0.24, 0.2, 0],
      ],
      n,
      (j, a) => (Math.sin(a) < -0.5 ? '#cdb9a2' : COAT[(j + 1) % 3]),
    ),
  )
  rear.name = 'rear'
  joint(rear, 0, 0, 2, (b) => {
    for (const s of [-1, 1])
      b.box('#4a3b32', s * 0.4, 0, 0.6, 0.5, 0.12, 1.4, { y: s * 0.36 })
  }).name = 'feet'
  return root
}

/** One on land, with a neck pillow and a case. He is early for his flight. */
export function traveller(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 6 : 12
  const body = joint(root, 0, 0, 0, (b) => {
    // Upright in front, a long tail behind.
    lathe(
      b,
      (j, k) =>
        Math.abs(k + 0.5 - n * 0.75) < 1.6 && j > 0 ? '#cdb9a2' : COAT[j % 3],
      0,
      0,
      0,
      [
        [1.1, 0],
        [1.2, 0.6],
        [0.95, 1.6],
        [0.66, 2.3],
        [0.62, 2.6],
        [0.64, 3.1],
        [0.36, 3.5],
        [0.01, 3.56],
      ],
      n,
    )
    hull(
      b,
      [
        [0.4, 1, 0.8, 0.66],
        [1.8, 0.56, 0.4, 0.36],
        [2.8, 0.16, 0.12, 0.14],
      ],
      n,
      (j) => COAT[(j + 1) % 3],
    )
    for (const s of [-1, 1])
      b.box('#4a3b32', s * 0.34, 0.12, 3.2, 0.44, 0.12, 1.1, { y: s * 0.4 })
    // Snout, nose, whiskers and a very calm look.
    hull(
      b,
      [
        [-1.2, 0.2, 0.18, 2.86],
        [-0.8, 0.4, 0.32, 2.86],
        [-0.3, 0.44, 0.4, 2.9],
      ],
      n,
      () => '#cdb9a2',
    )
    ball(b, EYE, 0, 2.98, -1.18, 0.17, 0.13, 8, 5)
    for (const s of [-1, 1]) {
      ball(b, EYE, s * 0.32, 3.12, -0.52, 0.11, 0.13, 8, 5)
      b.box(COAT[0], s * 0.32, 3.22, -0.54, 0.3, 0.09, 0.2)
      if (!far)
        for (let k = 0; k < 3; k++)
          b.box('#fff3dc', s * 0.6, 2.8 - k * 0.09, -0.96, 0.6, 0.03, 0.03, {
            y: s * 0.3,
          })
    }
    // The pillow goes round the neck and is open in front.
    for (let i = 0; i <= 7; i++) {
      const a = -Math.PI / 2 + 0.62 + (i / 7) * (Math.PI * 2 - 1.24)
      ball(
        b,
        i % 2 ? '#7a55c4' : '#8e6ad6',
        Math.cos(a) * 0.86,
        2.32,
        Math.sin(a) * 0.86,
        0.42,
        0.36,
        far ? 5 : 8,
        far ? 4 : 5,
      )
    }
  })
  body.name = 'body'
  for (const s of [-1, 1])
    joint(body, s * 0.95, 1.2, -0.2, (b) => {
      b.box('#4a3b32', s * 0.4, -0.6, 0, 0.3, 1.5, 0.8, { z: s * 0.42 })
    }).name = s < 0 ? 'finL' : 'finR'
  joint(root, 1.9, 0, 0.9, (b) => {
    luggage(b, far, 4 * 3 + 3, 1)
    b.box('#20262f', -0.4, 2, -0.6, 0.1, 0.1, 1.4, { y: 0.4 })
  }).name = 'case'
  return root
}

/** A grey whale who gives rides. Sixteen metres, and most of it is smile. */
export function whale(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 9 : 18
  const top = '#5f7f9c'
  const mid = '#7296b2'
  const belly = '#dbe8ee'
  const front = joint(root, 0, 0, 0, (b) => {
    hull(
      b,
      [
        [-8, 0.5, 0.3, 0.1],
        [-7.4, 1.7, 1.2, 0.1],
        [-5.6, 2.7, 2.2, 0.1],
        [-3, 3.2, 2.8, 0],
        [0, 3, 2.7, 0],
        [2.4, 2.3, 2.2, 0.1],
      ],
      n,
      (j, a) => {
        const s = Math.sin(a)
        if (s < -0.42) return belly
        if (s < -0.24 && j < 3) return '#2f4a63'
        return s > 0.5 ? top : mid
      },
    )
    // Grooves under the chin.
    if (!far)
      for (let i = -3; i <= 3; i++)
        b.box('#b9cdd8', i * 0.62, -2.5 + Math.abs(i) * 0.16, -4, 0.1, 0.3, 5)
    eyes(b, 2.5, 0.35, -5.3, 0.42)
    b.box('#2f4a63', 0, 2.7, -3.4, 0.7, 0.16, 0.4)
    // Barnacles, and a small airport on the back for gulls.
    if (!far)
      for (const [x, y, z] of [
        [1.2, 2.5, -2],
        [-1.6, 2.3, -1],
        [0.6, 2.7, 0.6],
        [-0.8, 2.5, 1.6],
        [2.2, 1.7, -3.4],
      ])
        b.lump('#eef4f2', x, y, z, 0.3, 0.2, 0.3, x)
    cap(b, 0, 2.2, -5.3, 1.3)
  })
  front.name = 'front'
  for (const s of [-1, 1])
    joint(front, s * 2.8, -1, -2.6, (b) =>
      b.box(top, s * 1.7, -0.2, 0.7, 3.8, 0.3, 1.5, { y: s * -0.5 }),
    ).name = s < 0 ? 'finL' : 'finR'
  const rear = joint(front, 0, 0.1, 2.2, (b) =>
    hull(
      b,
      [
        [0, 2.35, 2.2, 0],
        [2.4, 1.3, 1.3, 0.2],
        [4.6, 0.5, 0.6, 0.4],
      ],
      n,
      (_, a) => (Math.sin(a) < -0.42 ? belly : Math.sin(a) > 0.5 ? top : mid),
    ),
  )
  rear.name = 'rear'
  joint(rear, 0, 0.4, 4.4, (b) => {
    for (const s of [-1, 1]) {
      b.box(top, s * 1.2, 0, 0.6, 2.6, 0.24, 1.4, { y: s * -0.5 })
      b.box(top, s * 2.3, 0, 1.4, 1.2, 0.2, 0.9, { y: s * -0.9 })
    }
  }).name = 'fluke'
  return root
}

/** The conductor of the sunken seaplane still checks tickets. */
export function octopus(b: Bag, far: boolean) {
  const n = far ? 7 : 12
  lathe(
    b,
    (j) => ['#c8462f', '#e0603f', '#f0784f', '#f0784f', '#e0603f'][j],
    0,
    0.6,
    0,
    [
      [1, 0],
      [1.1, 0.8],
      [1.7, 2],
      [1.6, 3],
      [0.9, 3.8],
      [0.01, 4],
    ],
    n,
  )
  eyes(b, 0.62, 2, -1.24, 0.42, 0.06)
  cap(b, 0, 3.78, 0, 1.16)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    b.sway = 0.14
    b.phase = i / 8
    b.tube(
      '#e0603f',
      c * 0.7,
      0.9,
      s * 0.7,
      0.42,
      c * 1.9,
      0.2,
      s * 1.9,
      0.32,
      6,
    )
    b.tube(
      '#e0603f',
      c * 1.9,
      0.2,
      s * 1.9,
      0.32,
      c * 2.9,
      0.7,
      s * 2.9,
      0.16,
      6,
    )
    if (i % 2 === 0)
      b.box('#fff3dc', c * 3, 1.1, s * 3, 0.7, 0.44, 0.06, { y: a })
  }
  b.sway = 0
  b.phase = 0
}

/** Two wings on a bend, about a metre wide. The real ones are smaller. */
export function butterfly(parent: T.Object3D, i: number) {
  const g = joint(parent, 0, 0, 0)
  const blue = ['#3f7bff', '#5b9dff', '#2f5fe0'][i % 3]
  for (const s of [-1, 1])
    joint(g, 0, 0, 0, (b) => {
      const v = (x: number, z: number, c: string, k = 1) =>
        b.vert(s * x, 0, z, new T.Color(c), k)
      // After dark they shine, as nobody has ever seen a real one do.
      b.glow = 0.5
      const shape: [number, number, string][] = [
        [0.03, -0.1, '#20305f'],
        [0.62, -0.66, blue],
        [0.8, -0.2, blue],
        [0.5, 0.06, '#8fc0ff'],
        [0.6, 0.5, blue],
        [0.26, 0.66, '#ff9a3d'],
        [0.03, 0.2, '#20305f'],
      ]
      const p = shape.map(([x, z, c]) => v(x, z, c))
      for (let k = 1; k + 1 < p.length; k++) {
        b.idx.push(p[0], p[k], p[k + 1], p[0], p[k + 1], p[k])
      }
      b.glow = 0
    }).name = s < 0 ? 'l' : 'r'
  return g
}
