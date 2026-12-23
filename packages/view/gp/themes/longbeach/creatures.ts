import * as T from 'three'
import type { Bag } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe, pipe, plate } from '../../shapes'
import {
  bar,
  BUTTER,
  CHROME,
  CORAL,
  CREAM,
  letters,
  NAVY,
  RED,
  WHITE,
} from './kit'
import { board } from './shops'

// Everything here looks along -z, the way that hazards travel.

type P3 = readonly [number, number, number]

/** A smile: a bent bar on the front. */
const smile = (
  b: Bag,
  x: number,
  y: number,
  z: number,
  w: number,
  r = 0.07,
  bow = 0.24,
  color = '#5a2340',
) =>
  pipe(
    b,
    color,
    [-1, -0.5, 0, 0.5, 1].map((u): P3 => [
      x + u * w,
      y + u * u * w * bow * 2,
      z + Math.abs(u) * w * 0.24,
    ]),
    r,
    4,
  )

/** A seal with a sailor's hat and a mop. Joints: body, head, mop, fin0, fin1. */
export function seal(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const grey = '#7f8ea3'
  const n = far ? 6 : 11
  const body = joint(root, 0, 0, 0, (b) => {
    ball(b, grey, 0, 0.72, 0.2, 0.74, 0.76, n, far ? 3 : 6)
    ball(b, grey, 0, 1.3, -0.06, 0.58, 0.72, n, far ? 3 : 6)
    ball(b, '#d5dde6', 0, 0.94, -0.26, 0.56, 0.72, n, far ? 3 : 6)
    b.tube(grey, 0, 0.5, 0.7, 0.44, 0, 0.2, 1.7, 0.14, far ? 4 : 7)
    for (const s of [-1, 1])
      plate(
        b,
        '#66758b',
        [
          [s * 0.05, 0],
          [s * 0.6, 0.1],
          [s * 0.72, 0.5],
          [s * 0.2, 0.34],
        ],
        1.6,
        1.72,
      )
    // A blue scarf.
    b.tube('#2f7fd0', 0, 1.66, -0.06, 0.55, 0, 1.84, -0.08, 0.5, n)
    if (!far)
      plate(
        b,
        '#2f7fd0',
        [
          [-0.24, 1.72],
          [0.24, 1.72],
          [0, 1.24],
        ],
        -0.72,
        -0.62,
      )
  })
  body.name = 'body'
  const head = joint(body, 0, 2.1, -0.12, (b) => {
    ball(b, grey, 0, 0, 0, 0.55, 0.52, n, far ? 3 : 6)
    for (const s of [-1, 1])
      ball(
        b,
        '#d5dde6',
        s * 0.17,
        -0.16,
        -0.4,
        0.25,
        0.2,
        far ? 4 : 8,
        far ? 2 : 5,
      )
    ball(b, '#22283c', 0, -0.02, -0.6, 0.13, 0.1, far ? 4 : 6, far ? 2 : 4)
    for (const s of [-1, 1])
      ball(
        b,
        '#1b2338',
        s * 0.25,
        0.13,
        -0.42,
        0.11,
        0.13,
        far ? 4 : 6,
        far ? 2 : 4,
      )
    lathe(
      b,
      WHITE,
      0,
      0.42,
      0.02,
      [
        [0.44, 0],
        [0.5, 0.24],
        [0.36, 0.3],
        [0, 0.44],
      ],
      n,
    )
    if (far) return
    for (const s of [-1, 1])
      for (const k of [-1, 0, 1])
        b.box('#ffffff', s * 0.46, -0.16 + k * 0.08, -0.48, 0.5, 0.02, 0.02, {
          z: s * k * 0.2,
        })
  })
  head.name = 'head'
  for (const s of [-1, 1])
    joint(body, s * 0.6, 1.3, -0.2, (b) => {
      plate(
        b,
        '#66758b',
        [
          [0, 0.16],
          [s * 0.3, 0.05],
          [s * 0.72, -0.56],
          [s * 0.3, -0.5],
        ],
        -0.1,
        0.1,
      )
    }).name = s < 0 ? 'fin0' : 'fin1'
  const mop = joint(root, 0.5, 0.9, -0.8, (b) => {
    b.tube('#c79a68', 0, 1.3, 0.3, 0.05, 0, -0.7, -0.3, 0.05, 4)
    for (let i = 0; i < (far ? 3 : 9); i++) {
      const a = (i / (far ? 3 : 9)) * Math.PI * 2
      b.box(
        '#eaf6ff',
        Math.cos(a) * 0.2,
        -0.75,
        -0.3 + Math.sin(a) * 0.2,
        0.14,
        0.34,
        0.14,
        { z: Math.cos(a) * 0.6, x: -Math.sin(a) * 0.6 },
      )
    }
  })
  mop.name = 'mop'
  return root
}

/** A tentacle that ends in a white glove. The arm trails along +z. */
export function arm(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    const at = (u: number): P3 => [
      Math.sin(u * 5) * 0.8 * u,
      0.6 - u * 0.4 + Math.sin(u * 7) * 0.9 * u,
      0.8 + u * 14,
    ]
    const n = far ? 5 : 11
    const path = Array.from({ length: n + 1 }, (_, i) => at(i / n))
    pipe(b, '#9b5fd6', path, (u) => 0.4 + u * 0.75, far ? 5 : 8)
    if (!far)
      for (let i = 1; i < 10; i++) {
        const [x, y, z] = at(i / 11)
        const r = 0.4 + (i / 11) * 0.75
        ball(
          b,
          '#ffb3dc',
          x - r * 0.9,
          y - r * 0.24,
          z,
          r * 0.36,
          r * 0.36,
          6,
          4,
        )
      }
    b.tube(WHITE, 0, 0.6, 1.5, 0.56, 0, 0.6, 0.7, 0.66, far ? 6 : 10)
  })
  // The hand says it all: palm first.
  joint(root, 0, 0.6, 0, (b) => {
    b.box(WHITE, 0, 0.1, 0.1, 1.5, 1.6, 0.6)
    for (let i = 0; i < 4; i++)
      b.tube(
        WHITE,
        -0.58 + i * 0.39,
        0.8,
        0.1,
        0.22,
        -0.7 + i * 0.47,
        1.9 - Math.abs(i - 1.4) * 0.2,
        0,
        0.2,
        far ? 4 : 7,
      )
    b.tube(WHITE, 0.7, -0.2, 0.1, 0.24, 1.4, 0.5, 0, 0.21, far ? 4 : 7)
    b.box(RED, 0, 0.1, -0.22, 1, 1, 0.08)
    if (!far) b.box(WHITE, 0, 0.1, -0.28, 0.74, 0.2, 0.06)
  }).name = 'hand'
  return root
}

/** The octopus who runs the crossing. He looks along +z here. */
export function octopus(far: boolean) {
  const skin = '#a566dd'
  const n = far ? 8 : 16
  const root = joint(null, 0, 0, 0)
  const head = joint(root, 0, 0, 0, (b) => {
    ball(b, skin, 0, 1.2, 0, 4.2, 4, n, far ? 4 : 9)
    ball(b, skin, 0, -2.2, 0.2, 3.3, 2, n, far ? 3 : 6)
    if (!far) {
      for (const [x, y, z] of [
        [-2.8, 2.9, 1.9],
        [2.9, 2.2, 1.8],
        [2.2, 3.9, 1.6],
        [-1.9, 4.2, 1.6],
      ])
        ball(b, '#c08cf0', x, y, z, 0.5, 0.5, 6, 4)
      // A policeman's moustache.
      for (const s of [-1, 1])
        pipe(
          b,
          '#3b2560',
          [
            [0, -1.2, 4],
            [s * 1, -1.05, 4],
            [s * 1.9, -1.35, 3.5],
            [s * 2.6, -0.9, 2.9],
          ],
          (u) => 0.42 - u * 0.28,
          6,
        )
    }
    b.tube(BUTTER, 0, -1.9, 3.9, 0.3, 0.2, -2, 4.7, 0.2, 6)
    ball(b, BUTTER, 0, -1.9, 3.7, 0.5, 0.42, far ? 4 : 8, far ? 2 : 5)
    // The cap.
    lathe(
      b,
      (j) => [NAVY, '#1a2440', NAVY, NAVY][j],
      0,
      3.9,
      0.1,
      [
        [2.9, 0],
        [2.8, 0.9],
        [3.8, 1.7],
        [3.4, 2.2],
        [0, 2.7],
      ],
      n,
    )
    lathe(
      b,
      '#11182c',
      0,
      3.8,
      1.3,
      [
        [2.6, 0],
        [2.7, 0.14],
        [0, 0.2],
      ],
      n,
    )
    b.box(BUTTER, 0, 5.1, 3.2, 1.3, 1.1, 0.24, { x: -0.3 })
    if (!far) b.box(RED, 0, 5.15, 3.36, 0.5, 0.5, 0.2, { x: -0.3, z: 0.78 })
  })
  head.name = 'head'
  joint(head, 0, 0, 0, (b) => {
    b.glow = 1
    ball(b, '#3f8cff', 0, 7, 0.1, 0.6, 0.6, far ? 5 : 8, far ? 3 : 5)
    b.glow = 0
  }).name = 'lamp'
  // Eyes that follow the traffic.
  joint(head, 0, 0.6, 3.5, (b) => {
    for (const s of [-1, 1]) {
      ball(b, '#ffffff', s * 1.35, 0, 0, 1.1, 1.2, far ? 6 : n, far ? 3 : 7)
      ball(
        b,
        '#c08cf0',
        s * 1.35,
        0.9,
        -0.1,
        1.2,
        0.72,
        far ? 6 : n,
        far ? 3 : 5,
      )
    }
  })
  joint(head, 0, 0.5, 4.5, (b) => {
    for (const s of [-1, 1]) {
      b.box('#1b2338', s * 1.35, 0, 0, 0.9, 0.62, 0.3)
      if (!far) b.box('#ffffff', s * 1.35 + 0.2, 0.14, 0.16, 0.2, 0.18, 0.06)
    }
  }).name = 'look'
  for (let k = 0; k < 6; k++) {
    // Six arms rest and curl, two hold the signs.
    const side = k % 2 ? 1 : -1
    const row = k >> 1
    joint(root, side * (2 + row * 0.5), -2.6, 1.4 - row * 1.7, (b) => {
      const path = [0, 0.3, 0.6, 0.85, 1].map((u): P3 => [
        side * (u * 5.2 + Math.sin(u * 4) * 0.4),
        -1.8 * Math.sin(u * 2.4) + (u > 0.6 ? (u - 0.6) * 4 : 0),
        Math.sin(u * 3 + k) * 1.6,
      ])
      pipe(
        b,
        k % 4 < 2 ? skin : '#9557cc',
        path,
        (u) => 1 - u * 0.72,
        far ? 4 : 8,
      )
    }).name = `leg${k}`
  }
  for (const [name, side, text, color] of [
    ['stop', -1, 'STOP', RED],
    ['go', 1, 'GO', '#28a860'],
  ] as const) {
    const a = joint(root, side * 3.2, -1.4, 1.6, (b) => {
      pipe(
        b,
        skin,
        [
          [0, 0, 0],
          [side * 1.6, -0.6, 0.8],
          [side * 2.8, 0.8, 1.4],
          [side * 3.1, 2.6, 1.6],
        ],
        (u) => 0.86 - u * 0.46,
        far ? 4 : 8,
      )
      ball(b, WHITE, side * 3.1, 2.9, 1.6, 0.62, 0.6, far ? 5 : 8, far ? 3 : 5)
      b.tube(CREAM, side * 3.1, 2.4, 1.7, 0.12, side * 3.1, 5, 1.7, 0.12, 5)
      const from = b.pos.length
      const disc = Array.from({ length: 8 }, (_, i): [number, number] => {
        const t = ((i + 0.5) / 8) * Math.PI * 2
        return [Math.cos(t) * 1.7, Math.sin(t) * 1.7]
      })
      plate(b, color, disc, -0.12, 0.12, WHITE)
      if (!far) letters(b, text, WHITE, 0, -0.5, 0.16, 1, 0.08)
      b.rework(from, (v) => v.set(v.x + side * 3.1, v.y + 6.2, v.z + 1.7))
    })
    a.name = name
  }
  return root
}

/** Joints: bell, and four curtains of tentacles. */
export function jelly(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 7 : 14
  const bell = joint(root, 0, 0, 0, (b) => {
    b.glow = 0.5
    lathe(
      b,
      (j) => ['#ff6fc4', '#ff8ed2', '#ffa9de', '#ffc4ea'][j],
      0,
      0.3,
      0,
      [
        [1.7, 0],
        [1.8, 0.36],
        [1.4, 1.1],
        [0.8, 1.56],
        [0, 1.74],
      ],
      n,
    )
    lathe(
      b,
      '#d74a9c',
      0,
      0.3,
      0,
      [
        [0, 0.2],
        [1.68, 0],
      ],
      n,
    )
    b.glow = 0
    if (far) return
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05
      ball(
        b,
        '#fff0fa',
        Math.cos(a) * 1.05,
        1.62,
        Math.sin(a) * 1.05,
        0.2,
        0.12,
        6,
        4,
      )
    }
    for (const s of [-1, 1]) {
      ball(b, '#4a1a3c', s * 0.5, 0.96, -1.44, 0.17, 0.22, 7, 5)
      ball(b, '#ffffff', s * 0.46, 1.04, -1.6, 0.06, 0.06, 4, 3)
      ball(b, '#ff4f9a', s * 0.86, 0.74, -1.4, 0.16, 0.1, 6, 4)
    }
    smile(b, 0, 0.62, -1.62, 0.26, 0.05)
  })
  bell.name = 'bell'
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.6
    joint(root, Math.cos(a) * 0.9, 0.3, Math.sin(a) * 0.9, (b) => {
      b.glow = 0.4
      for (let i = 0; i < (far ? 1 : 3); i++) {
        const x = (i - 1) * 0.34
        pipe(
          b,
          i % 2 ? '#ffd1ef' : '#ff8ed2',
          [
            [x, 0, 0],
            [x + 0.14, -0.8, 0.1],
            [x - 0.1, -1.6, -0.1],
            [x + 0.1, -2.5 + i * 0.3, 0.1],
          ],
          (u) => 0.13 - u * 0.08,
          4,
        )
      }
      b.glow = 0
    }).name = `hair${k}`
  }
  return root
}

/** Joints: wing0, wing1, tail. */
export function ray(far: boolean) {
  const back = '#3f6fc4'
  const root = joint(null, 0, 0, 0, (b) => {
    const n = far ? 7 : 12
    const from = b.pos.length
    ball(b, back, 0, 0, 0, 1.35, 0.62, n, far ? 4 : 6)
    ball(b, '#eaf4ff', 0, -0.12, -0.1, 1.24, 0.56, n, far ? 4 : 6)
    b.rework(from, (v) => v.set(v.x, v.y, v.z * 1.5))
    for (const s of [-1, 1]) {
      b.tube(back, s * 0.72, 0, -1.6, 0.26, s * 0.9, -0.1, -2.6, 0.14, 5)
      if (far) continue
      ball(b, '#ffffff', s * 0.62, 0.42, -1.35, 0.27, 0.27, 7, 5)
      ball(b, '#1b2338', s * 0.68, 0.46, -1.52, 0.17, 0.18, 6, 4)
    }
    if (far) return
    for (let i = 0; i < 7; i++)
      ball(
        b,
        '#8fc0ff',
        Math.sin(i * 2.4) * 0.7,
        0.56,
        i * 0.36 - 0.8,
        0.13,
        0.08,
        5,
        3,
      )
  })
  for (const s of [-1, 1])
    joint(root, s * 0.9, 0, 0, (b) => {
      const top: P3[] = [
        [0, 0.28, -1.5],
        [s * 1.4, 0.16, -1.1],
        [s * 3.4, 0, 0.2],
        [s * 1.3, 0.1, 0.9],
        [0, 0.2, 1.5],
      ]
      const pts = top.map(([x, , z]): [number, number] => [x, z])
      const at = b.pos.length
      plate(b, back, pts, -0.14, 0)
      plate(b, '#eaf4ff', pts, 0, 0.1)
      b.rework(at, (v) => v.set(v.x, -v.z * (1 - Math.abs(v.x) / 4.4), v.y))
    }).name = s < 0 ? 'wing0' : 'wing1'
  joint(root, 0, 0, 1.7, (b) => {
    b.tube(back, 0, 0, 0, 0.17, 0, 0.1, 3.4, 0.03, 4)
  }).name = 'tail'
  return root
}

/** A pelican with somewhere to be, on a longboard. Joints: bird, wing0/1. */
export function pelican(far: boolean) {
  const root = joint(null, 0, 0, 0, (b) => {
    const from = b.pos.length
    board(b, far, CORAL, WHITE)
    b.rework(from, (v) =>
      v.set(
        v.x * 1.7,
        0.12 + v.z * 1.6 + Math.max(0, v.y - 2.6) * 0.4,
        1.9 - v.y * 1.24,
      ),
    )
  })
  const bird = joint(root, 0, 0.2, 0.2, (b) => {
    const n = far ? 6 : 10
    for (const s of [-1, 1])
      b.tube('#ff9a3c', s * 0.24, 0, 0, 0.08, s * 0.24, 0.6, 0, 0.08, 4)
    ball(b, '#a68b74', 0, 1.1, 0.1, 0.66, 0.66, n, far ? 4 : 6)
    b.tube('#8f7660', 0, 1.1, 0.6, 0.36, 0, 1, 1.5, 0.1, far ? 4 : 7)
    pipe(
      b,
      WHITE,
      [
        [0, 1.4, -0.3],
        [0, 1.9, -0.6],
        [0, 2.4, -0.5],
      ],
      (u) => 0.32 - u * 0.1,
      far ? 5 : 8,
    )
    ball(b, '#fff3cf', 0, 2.54, -0.5, 0.36, 0.34, n, far ? 4 : 6)
    // The bill, and lunch.
    b.tube('#ffb347', 0, 2.5, -0.7, 0.2, 0, 2.1, -2, 0.06, far ? 4 : 6)
    ball(b, '#ff8f5a', 0, 2.1, -1.15, 0.3, 0.36, far ? 5 : 8, 5)
    if (far) return
    b.box('#1b1430', 0, 2.62, -0.8, 0.72, 0.2, 0.14)
    b.box('#8fa3b8', 0.12, 2.28, -1.7, 0.1, 0.12, 0.6, { y: 0.4 })
  })
  bird.name = 'bird'
  for (const s of [-1, 1])
    joint(bird, s * 0.5, 1.4, 0.1, (b) => {
      plate(
        b,
        '#8f7660',
        [
          [0, 0.2],
          [s * 1, 0.34],
          [s * 1.7, 0],
          [s * 1, -0.34],
          [0, -0.3],
        ],
        -0.08,
        0.08,
      )
      if (!far)
        plate(
          b,
          '#4a3a32',
          [
            [s * 1, -0.34],
            [s * 1.7, 0],
            [s * 1.9, -0.4],
            [s * 1.2, -0.7],
          ],
          -0.06,
          0.06,
        )
    }).name = s < 0 ? 'wing0' : 'wing1'
  return root
}

/** Joints: wing0, wing1, loot. */
export function gull(far: boolean, k = 1) {
  const root = joint(null, 0, 0, 0)
  const body = joint(root, 0, 0, 0, (b) => {
    const from = b.pos.length
    ball(b, WHITE, 0, 0, 0, 0.36, 0.34, far ? 5 : 9, far ? 3 : 5)
    b.rework(from, (v) => v.set(v.x, v.y, v.z * 2.1))
    ball(b, WHITE, 0, 0.24, -0.72, 0.27, 0.27, far ? 5 : 8, far ? 3 : 5)
    b.tube('#ffb52e', 0, 0.2, -0.94, 0.09, 0, 0.12, -1.36, 0.03, 4)
    plate(
      b,
      '#dfe6ee',
      [
        [-0.3, 0],
        [0.3, 0],
        [0.44, 0.1],
        [-0.44, 0.1],
      ],
      0.7,
      1.2,
    )
    if (!far)
      for (const s of [-1, 1])
        ball(b, '#1b2338', s * 0.16, 0.32, -0.9, 0.06, 0.06, 5, 3)
  })
  body.scale.setScalar(k)
  for (const s of [-1, 1]) {
    const w = joint(body, s * 0.24, 0.1, 0, (b) => {
      const from = b.pos.length
      plate(
        b,
        '#c3ccd8',
        [
          [0, -0.34],
          [s * 1, -0.42],
          [s * 1.9, 0],
          [s * 1, 0.2],
          [0, 0.34],
        ],
        -0.04,
        0.04,
      )
      plate(
        b,
        '#3a4358',
        [
          [s * 1.5, -0.2],
          [s * 1.9, 0],
          [s * 1.5, 0.12],
        ],
        -0.05,
        0.05,
      )
      b.rework(from, (v) => v.set(v.x, -v.z, v.y))
    })
    w.name = s < 0 ? 'wing0' : 'wing1'
  }
  joint(body, 0, 0.02, -1.3, (b) => {
    plate(
      b,
      RED,
      [
        [-0.26, -0.5],
        [0.26, -0.5],
        [0.34, 0.1],
        [-0.34, 0.1],
      ],
      -0.14,
      0.14,
    )
    for (let i = 0; i < 4; i++)
      b.box(BUTTER, -0.2 + i * 0.13, 0.24, 0, 0.09, 0.4, 0.09, {
        z: (i - 1.5) * 0.14,
      })
  }).name = 'loot'
  return root
}

/** A crab who takes volleyball seriously. It looks along +z. Joints: body, claw0, claw1, look. */
export function crab(
  parent: T.Object3D,
  far: boolean,
  color: string,
  band: string,
) {
  const root = joint(parent, 0, 0, 0)
  const body = joint(root, 0, 0, 0, (b) => {
    const n = far ? 7 : 13
    const from = b.pos.length
    ball(b, color, 0, 1.3, 0, 1.5, 0.86, n, far ? 4 : 7)
    b.rework(from, (v) => v.set(v.x * 1.16, v.y, v.z * 0.86))
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const z = -0.8 + i * 0.7
        bar(b, color, [s * 1.4, 1.1, z * 0.7], [s * 2.4, 1.3, z * 1.2], 0.15, 4)
        bar(b, color, [s * 2.4, 1.3, z * 1.2], [s * 2.8, 0, z * 1.4], 0.11, 4)
      }
    if (!far) smile(b, 0, 1.06, 1.28, 0.5, 0.07, 0.3, '#5a1a1a')
    // A sweatband.
    b.tube(band, 0, 1.86, 0, 1.34, 0, 2.02, 0, 1.12, n)
  })
  body.name = 'body'
  const look = joint(body, 0, 2, 0.6, (b) => {
    for (const s of [-1, 1]) {
      b.tube(color, s * 0.4, -0.3, -0.1, 0.13, s * 0.46, 0.7, 0, 0.11, 5)
      ball(b, '#ffffff', s * 0.46, 0.9, 0, 0.36, 0.38, far ? 5 : 8, far ? 3 : 5)
      ball(
        b,
        '#1b2338',
        s * 0.44,
        0.96,
        0.24,
        0.2,
        0.22,
        far ? 4 : 7,
        far ? 3 : 4,
      )
    }
  })
  look.name = 'look'
  for (const s of [-1, 1])
    joint(body, s * 1.4, 1.5, 0.6, (b) => {
      b.tube(color, 0, 0, 0, 0.2, s * 0.9, 0.9, 0.4, 0.24, 5)
      for (const k of [-1, 1]) {
        const from = b.pos.length
        plate(
          b,
          color,
          [
            [0, 0],
            [k * 0.5, 0.36],
            [k * 0.44, 1.2],
            [k * 0.1, 1.5],
            [k * 0.12, 0.8],
          ],
          -0.26,
          0.26,
        )
        b.rework(from, (v) => v.set(s * 0.95 + v.x, 0.9 + v.y, 0.4 + v.z))
      }
    }).name = s < 0 ? 'claw0' : 'claw1'
  return root
}

/** A blue whale, small for her kind. She looks along +z. Joints: body, tail. */
export function whale(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const blue = '#3b78b8'
  const n = far ? 8 : 16
  const body = joint(root, 0, 0, 0, (b) => {
    const from = b.pos.length
    ball(b, blue, 0, 0, 0, 2.7, 2.2, n, far ? 5 : 9)
    ball(b, '#dcecf6', 0, -0.4, 0.3, 2.6, 2, n, far ? 5 : 9)
    b.rework(from, (v) => v.set(v.x, v.y, v.z * 1.9))
    lathe(
      b,
      '#2b5f98',
      0,
      1.9,
      1.6,
      [
        [0.9, 0],
        [0.7, 0.34],
        [0.3, 0.36],
      ],
      far ? 6 : 10,
    )
    for (const s of [-1, 1]) {
      ball(b, '#ffffff', s * 2.2, 0.5, 2.9, 0.42, 0.44, far ? 5 : 8, 5)
      ball(b, '#1b2338', s * 2.42, 0.52, 3.06, 0.26, 0.28, far ? 4 : 7, 4)
      const at = b.pos.length
      plate(
        b,
        '#2f689f',
        [
          [0, 0.9],
          [s * 2.6, -0.2],
          [s * 2.2, -0.9],
          [0, -0.7],
        ],
        -0.16,
        0.16,
      )
      b.rework(at, (v) =>
        v.set(v.x + s * 2, -v.z - 0.6 - Math.abs(v.x) * 0.2, v.y + 0.6),
      )
    }
    if (!far)
      pipe(
        b,
        '#1d4a78',
        Array.from({ length: 9 }, (_, i): P3 => {
          const a = ((i / 8) * 2 - 1) * 1.25
          return [
            Math.sin(a) * 2.66,
            -0.35 + Math.abs(a) * 0.5,
            Math.cos(a) * 4.9,
          ]
        }),
        0.11,
        4,
      )
  })
  body.name = 'body'
  joint(root, 0, 0.1, -4.2, (b) => {
    b.tube(blue, 0, 0, 0.6, 1.5, 0, 0.8, -3, 0.5, far ? 6 : 10)
    for (const s of [-1, 1]) {
      const at = b.pos.length
      plate(
        b,
        blue,
        [
          [0, 0.5],
          [s * 1.6, 1],
          [s * 2.8, 0.2],
          [s * 1.6, -0.4],
          [0, -0.3],
        ],
        -0.16,
        0.16,
      )
      b.rework(at, (v) =>
        v.set(v.x, 1.2 + Math.abs(v.x) * 0.36 + v.z, -3.4 - v.y),
      )
    }
  }).name = 'tail'
  return root
}

/** Fish in three rings that turn against each other. Joints: ring0-2. */
export function school(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let k = 0; k < 3; k++)
    joint(root, 0, k * 1.3 - 1.3, 0, (b) => {
      const n = far ? 5 : 11 - k
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + k
        const r = 3 + ((i * 7) % 3) * 0.6 - k * 0.3
        const c = [BUTTER, CORAL, '#7fe8ff'][k]
        const from = b.pos.length
        ball(b, c, 0, 0, 0, 0.17, 0.27, far ? 4 : 6, far ? 3 : 4)
        b.rework(from, (v) => v.set(v.x, v.y, v.z * 2.6))
        plate(
          b,
          c,
          [
            [-0.02, 0],
            [0.02, 0.28],
            [0.02, -0.28],
          ],
          0.3,
          0.7,
        )
        if (!far) {
          b.box(WHITE, 0, 0, -0.02, 0.36, 0.4, 0.09)
          for (const s of [-1, 1])
            b.box('#1b2338', s * 0.14, 0.06, -0.3, 0.05, 0.08, 0.08)
        }
        b.rework(from, (v) => {
          const [s, co] = [Math.sin(a), Math.cos(a)]
          v.set(
            co * r + v.x * co - v.z * s,
            v.y + ((i * 5) % 4) * 0.24,
            s * r + v.x * s + v.z * co,
          )
        })
      }
    }).name = `ring${k}`
  return root
}

/** A round little submarine. Its periscope has ears. Joints: screw, eye. */
export function sub(far: boolean) {
  const n = far ? 8 : 14
  const root = joint(null, 0, 0, 0, (b) => {
    const from = b.pos.length
    ball(
      b,
      (_, k) => (k % n < n / 2 ? BUTTER : '#ffc94a'),
      0,
      0,
      0,
      1.9,
      1.9,
      n,
      far ? 5 : 8,
    )
    b.rework(from, (v) => v.set(v.x, v.y, v.z * 2))
    b.tube(CORAL, 0, 1.4, 0.2, 1.05, 0, 3, 0.2, 0.9, n)
    b.tube(WHITE, 0, 2.9, 0.2, 1.1, 0, 3.14, 0.2, 1.1, n)
    for (const s of [-1, 1]) {
      for (const z of far ? [0] : [-1.9, -0.2, 1.5]) {
        b.tube(
          CORAL,
          s * 1.5,
          0.24,
          z,
          0.66,
          s * 1.95,
          0.24,
          z,
          0.66,
          far ? 6 : 10,
        )
        b.glow = 0.7
        b.tube(
          '#8ff4ff',
          s * 1.6,
          0.24,
          z,
          0.46,
          s * 2,
          0.24,
          z,
          0.46,
          far ? 6 : 10,
        )
        b.glow = 0
      }
      plate(
        b,
        CORAL,
        [
          [s * 0.4, 0.1],
          [s * 2.3, 0.4],
          [s * 2.3, -0.4],
          [s * 0.4, -0.1],
        ],
        2.4,
        3.4,
      )
    }
    // Two lamps for eyes, and a grin.
    b.glow = 1
    for (const s of [-1, 1])
      b.tube('#fff0a8', s * 0.8, 0.44, -3.1, 0.4, s * 0.8, 0.44, -3.5, 0.44, 8)
    b.glow = 0
    if (!far) smile(b, 0, -0.5, -3.66, 0.7, 0.1, 0.3, '#7a3b20')
  })
  joint(root, 0, 0, 3.8, (b) => {
    for (const a of [0, 2.1, 4.2])
      b.box(CHROME, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.1, 1.2, 0.5, 0.1, {
        z: a,
        x: 0.4,
      })
    b.tube(CORAL, 0, 0, -0.4, 0.4, 0, 0, 0.3, 0.2, 7)
  }).name = 'screw'
  joint(root, 0, 3.1, 0.2, (b) => {
    b.tube(CHROME, 0, 0, 0, 0.18, 0, 1.7, 0, 0.18, 6)
    b.box(CHROME, 0, 1.8, -0.3, 0.5, 0.5, 1)
    b.glow = 0.8
    b.box('#8ff4ff', 0, 1.8, -0.82, 0.36, 0.36, 0.08)
    b.glow = 0
    for (const s of [-1, 1]) {
      const at = b.pos.length
      plate(
        b,
        WHITE,
        [
          [-0.14, 0],
          [0.14, 0],
          [0.24, 0.6],
          [0, 1.2],
          [-0.24, 0.6],
        ],
        -0.06,
        0.06,
      )
      b.rework(at, (v) => v.set(s * 0.18 + v.x + s * v.y * 0.2, 2 + v.y, v.z))
    }
  }).name = 'eye'
  return root
}
