import * as T from 'three'
import { partDetail } from '../geometry'
import { type Clay, limb, type Rib } from './clay'
import type { Move } from './figure'
import { MAT } from './mats'
import { blossom, leaf } from './wear'

/** A kart's bodywork and wheels. Its nose points to -z. */
export type Ride = {
  wheels: { x: number; front: number; rear: number; width: number }
  /** One wheel about its hub. The outside of it is at +x. */
  tire: (c: Clay, r: number, width: number) => void
  body: (c: Clay) => void
  /** What moves by itself: propellers, bells and flags. */
  parts?: (tub: T.Object3D, moves: Move[]) => void
  /** Where flames come out in a boost, and their colour. */
  jets: [x: number, y: number, z: number, hue: string]
  /** How far the driver sits to the side, and how far that tips the kart. */
  sag?: [aside: number, tip: number]
  /** Where a string of lights runs: its height, half width, front and back. */
  rail: [y: number, w: number, front: number, back: number]
  /** Where a wreath hangs, and its size. */
  wreath: [x: number, y: number, z: number, r: number]
  wheel?: string
}

const RUBBER = '#20253a'
const TREAD = '#343b57'
const chrome = '#dfe8f2'
const wave = Math.sin

/** Paint that shines by itself, for lamps and flames. */
export const glow = (c: string, k = 1.8) => new T.Color(c).multiplyScalar(k)

/** A round tyre with a wall, and grooves near the camera. */
function tyre(
  c: Clay,
  r: number,
  w: number,
  rim: number,
  wall: string = RUBBER,
  sides = 16,
) {
  const h = w / 2
  const e = Math.min(0.07, w * 0.2)
  c.lathe(
    [wall, RUBBER, RUBBER, RUBBER, wall],
    0,
    0,
    0,
    [
      [rim, -h],
      [r - e, -h],
      [r, -h + e],
      [r, h - e],
      [r - e, h],
      [rim, h],
    ],
    { z: -Math.PI / 2 },
    sides,
  )
  if (partDetail() > 2) return
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    c.at(0, Math.sin(a) * r, Math.cos(a) * r, { x: Math.PI / 2 - a }).tile(
      TREAD,
      0,
      0.011,
      0,
      w * 0.74,
      0.07,
    )
  }
}

/** A dish with spokes. */
function spokes(
  c: Clay,
  r: number,
  x: number,
  dish: string,
  spoke: string,
  n: number,
  hub: string,
  fat = 0.24,
) {
  c.disc(dish, x - 0.03, 0, 0, r, 0.05, 'x')
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    c.at(x + 0.01, 0, 0, { x: a }).soft(
      spoke,
      0,
      r * 0.5,
      0,
      0.05,
      r * 0.96,
      r * fat,
      0,
    )
  }
  c.disc(hub, x + 0.02, 0, 0, r * 0.3, 0.08, 'x', 0.02)
}

/** A long body: each rib is [y, z, half width, half height]. */
function hull(
  c: Clay,
  paint: Parameters<Clay['skin']>[0],
  ribs: [number, number, number, number][],
  square = 2.8,
  sides = 16,
  steps = 10,
) {
  c.crisp.skin(
    paint,
    ribs.map(([y, z, w, h]): Rib => [0, y, z, w, h]),
    { square, sides, steps },
  )
}

/** A racing stripe along the top of a hull. */
function stripe(
  c: Clay,
  tone: string,
  w: number,
  ribs: [number, number, number, number][],
  steps = 10,
) {
  c.skin(
    tone,
    ribs.map(([y, z, r, h]): Rib => [0, y + h, z, Math.min(w, r * 0.8), 0.016]),
    { steps, sides: 6 },
  )
}

const tailLamp = (c: Clay, x: number, y: number, z: number, r = 0.06) => {
  c.disc('#7a1420', x, y, z, r * 1.3, 0.05, 'z', 0.01)
  c.ball(glow('#ff3426', 1.5), x, y, z + 0.02, r, r, 0.035)
}

// Blaze: a comet with a long nose, side pods and a low wing.
const comet: Ride = {
  rail: [0.7, 0.49, -0.6, 0.82],
  wreath: [0, 0.66, 1.1, 0.13],
  wheels: { x: 0.72, front: 0.3, rear: 0.37, width: 0.38 },
  tire(c, r, w) {
    tyre(c, r, w, r * 0.62)
    spokes(c, r * 0.66, w / 2 - 0.02, '#5b1a22', '#ffc23a', 5, '#fff5e6')
  },
  jets: [0.2, 0.46, 1.1, '#ff7427'],
  body(c) {
    const red = '#ff4a36'
    const shell: [number, number, number, number][] = [
      [0.33, -1.28, 0.05, 0.04],
      [0.36, -1.16, 0.15, 0.09],
      [0.43, -0.85, 0.22, 0.14],
      [0.52, -0.45, 0.36, 0.2],
      [0.55, 0, 0.47, 0.25],
      [0.55, 0.5, 0.46, 0.25],
      [0.52, 0.86, 0.34, 0.2],
      [0.48, 1.04, 0.24, 0.14],
    ]
    hull(c, red, shell, 2.7, 18, 13)
    stripe(c, '#fff5e6', 0.1, shell, 13)
    c.soft('#1c2140', 0, 0.28, 0.0, 1.1, 0.12, 1.7, 0.04)
    // The seat.
    c.hoop('#1c2140', 0, 0.79, 0.1, 0.4, 0.045, undefined, Math.PI * 2, 1)
    c.soft('#fff5e6', 0, 0.3, -1.16, 1.5, 0.06, 0.3, 0.03)
    c.both((p) => {
      p.soft(red, 0.74, 0.36, -1.16, 0.06, 0.2, 0.36, 0.03)
      p.skin(
        [red, '#ff6b45', '#c42a2a'],
        [
          [0.55, 0.47, -0.36, 0.1, 0.1],
          [0.57, 0.48, -0.1, 0.17, 0.17],
          [0.56, 0.48, 0.28, 0.17, 0.17],
          [0.5, 0.45, 0.6, 0.06, 0.08],
        ],
        { square: 2.8, steps: 5, sides: 12 },
      )
      p.soft('#1c2140', 0.56, 0.5, -0.36, 0.2, 0.18, 0.06, 0.03)
      // The wing stands on two posts.
      p.soft('#1c2140', 0.36, 0.7, 0.92, 0.05, 0.28, 0.16, 0.02, { x: 0.3 })
      p.soft('#ffc23a', 0.88, 0.86, 0.98, 0.06, 0.26, 0.42, 0.03)
      p.disc('#59637d', 0.2, 0.46, 1.04, 0.12, 0.2, 'z', 0.02)
      p.disc('#1a1d2e', 0.2, 0.46, 1.13, 0.085, 0.04, 'z')
      tailLamp(p, 0.52, 0.6, 0.94)
      p.ball(glow('#fff2c0', 1.3), 0.12, 0.44, -1.06, 0.045, 0.035, 0.05)
    })
    c.soft(red, 0, 0.87, 0.98, 1.74, 0.07, 0.34, 0.03, { x: -0.14 })
    c.soft('#fff5e6', 0, 0.905, 1.13, 1.74, 0.05, 0.05, 0.02)
  },
}

// Skye: two jet engines and a dart of a nose.
const jet: Ride = {
  rail: [0.64, 0.46, -0.9, 0.5],
  wreath: [0, 0.76, 0.98, 0.13],
  wheels: { x: 0.69, front: 0.28, rear: 0.31, width: 0.33 },
  tire(c, r, w) {
    tyre(c, r, w, r * 0.6)
    spokes(c, r * 0.64, w / 2 - 0.02, '#1b4b9a', '#ffffff', 3, '#3ee6ff', 0.3)
  },
  jets: [0.53, 0.6, 1.06, '#00dcff'],
  body(c) {
    const blue = '#2f86ff'
    hull(
      c,
      (_u, _a, _x, y, z) =>
        z < -1.02 ? '#ffffff' : y < 0.42 ? '#1b4b9a' : blue,
      [
        [0.42, -1.32, 0, 0],
        [0.44, -1.16, 0.12, 0.07],
        [0.48, -0.8, 0.25, 0.13],
        [0.53, -0.35, 0.4, 0.19],
        [0.55, 0.1, 0.45, 0.22],
        [0.54, 0.6, 0.36, 0.2],
        [0.52, 0.98, 0.16, 0.1],
      ],
      2.3,
      16,
      12,
    )
    c.soft('#1c2140', 0, 0.28, 0, 1.0, 0.1, 1.6, 0.04)
    c.hoop('#ffffff', 0, 0.77, 0.1, 0.37, 0.04)
    // A little windscreen.
    c.at(0, 0.7, -0.52, { x: -0.55 }).dome(
      '#a9ecff',
      0,
      0,
      0,
      0.3,
      0.24,
      0.16,
      0,
    )
    c.both((p) => {
      p.lathe(
        ['#1a1d2e', '#ffffff', blue, blue, '#ffffff', '#59637d', '#1a1d2e'],
        0.53,
        0.6,
        0.45,
        [
          [0.13, -0.42],
          [0.19, -0.46],
          [0.235, -0.36],
          [0.255, 0],
          [0.235, 0.34],
          [0.21, 0.42],
          [0.17, 0.52],
          [0.13, 0.46],
        ],
        { x: Math.PI / 2 },
        18,
      )
      p.disc(glow('#3ee6ff', 1.3), 0.53, 0.6, 0.92, 0.13, 0.03, 'z')
      p.disc('#16305e', 0.53, 0.6, 0.06, 0.14, 0.03, 'z')
      // A swept fin on each engine.
      p.at(0.6, 0.78, 0.62, { z: -0.42 }).skin(
        [blue, '#ffffff'],
        [
          [0, 0, 0, 0.28, 0.05],
          [0, 0.2, 0.16, 0.2, 0.035],
          [0, 0.36, 0.3, 0.12, 0.02],
        ],
        { across: [0, 0, 1], steps: 3, sides: 8 },
      )
      p.at(0.4, 0.42, -0.9, { z: -1.4 }).skin(
        ['#ffffff', '#3ee6ff'],
        [
          [0, 0, 0, 0.2, 0.035],
          [0, 0.42, 0.16, 0.1, 0.02],
        ],
        { across: [0, 0, 1], sides: 8, steps: 2 },
      )
      p.ball(glow('#dff8ff', 1.2), 0.16, 0.53, -0.96, 0.05, 0.03, 0.08, {
        y: 0.3,
      })
    })
    tailLamp(c, 0, 0.56, 1.0, 0.07)
  },
}

// Bruno: a rally buggy with knobbly tyres and a spare on its back.
const rock: Ride = {
  rail: [0.8, 0.59, -1.04, 0.98],
  wreath: [0, 0.62, 1.24, 0.19],
  wheels: { x: 0.74, front: 0.38, rear: 0.42, width: 0.42 },
  tire(c, r, w) {
    tyre(c, r * 0.95, w, r * 0.52, RUBBER, 13)
    const n = [11, 9, 7, 5, 0][partDetail()]
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const q = c.at(0, Math.sin(a) * r * 0.95, Math.cos(a) * r * 0.95, {
        x: -a,
      })
      q.soft('#3a4160', w * 0.24, 0, 0, w * 0.44, 0.12, 0.09, 0)
      q.soft('#3a4160', -w * 0.24, 0.06, 0, w * 0.44, 0.12, 0.09, 0)
    }
    spokes(c, r * 0.56, w / 2 - 0.02, '#8a4413', '#ffb91c', 4, '#fff5e6', 0.34)
  },
  jets: [0.46, 0.34, 1.12, '#ffc824'],
  body(c) {
    const yellow = '#ffb91c'
    const steel = '#59637d'
    hull(
      c,
      (_u, _a, _x, y) => (y > 0.44 ? yellow : '#e2601c'),
      [
        [0.56, -1.12, 0.42, 0.16],
        [0.57, -0.9, 0.5, 0.22],
        [0.58, -0.45, 0.55, 0.26],
        [0.58, 0.2, 0.58, 0.27],
        [0.58, 0.8, 0.56, 0.26],
        [0.57, 0.98, 0.5, 0.22],
      ],
      5,
      16,
      7,
    )
    c.soft('#1c2140', 0, 0.3, 0, 1.0, 0.12, 1.8, 0.04)
    c.hoop('#1c2140', 0, 0.85, 0.1, 0.47, 0.05)
    c.soft('#e2601c', 0, 0.82, -0.72, 0.3, 0.05, 0.6, 0.02)
    c.soft('#1c2140', 0, 0.58, -1.13, 0.5, 0.17, 0.05, 0.02)
    for (const x of [-0.16, 0, 0.16])
      c.soft(chrome, x, 0.58, -1.15, 0.05, 0.15, 0.04, 0.01)
    // A bull bar with lamps on it.
    c.skin(
      steel,
      [
        [-0.62, 0.36, -1.06, 0.05],
        [-0.5, 0.36, -1.24, 0.05],
        [0.5, 0.36, -1.24, 0.05],
        [0.62, 0.36, -1.06, 0.05],
      ],
      { straight: true, across: [0, 1, 0], sides: 8 },
    )
    c.both((p) => {
      p.disc(steel, 0.38, 0.8, -1.0, 0.13, 0.12, 'z', 0.02)
      p.disc(glow('#fffbd0', 1.2), 0.38, 0.8, -1.065, 0.1, 0.03, 'z')
      // Mudguards.
      p.skin(
        [yellow, yellow],
        [
          [0.74, 0.72, -1.02, 0.2, 0.03],
          [0.74, 0.9, -0.82, 0.23, 0.035],
          [0.74, 0.92, -0.5, 0.23, 0.035],
          [0.72, 0.74, -0.26, 0.19, 0.03],
        ],
        { steps: 6, sides: 8, square: 3 },
      )
      p.skin(
        [yellow, yellow],
        [
          [0.74, 0.76, 0.2, 0.2, 0.03],
          [0.74, 0.98, 0.42, 0.24, 0.035],
          [0.74, 0.98, 0.8, 0.24, 0.035],
          [0.74, 0.8, 1.02, 0.2, 0.03],
        ],
        { steps: 6, sides: 8, square: 3 },
      )
      p.soft(steel, 0.62, 0.44, 0, 0.2, 0.08, 0.6, 0.03)
      p.disc(steel, 0.46, 0.34, 1.02, 0.09, 0.2, 'z', 0.02)
      p.disc('#1a1d2e', 0.46, 0.34, 1.12, 0.065, 0.02, 'z')
      tailLamp(p, 0.47, 0.68, 1.0)
    })
    // The spare.
    const spare = c.at(0, 0.62, 1.08, { y: -Math.PI / 2 })
    tyre(spare, 0.31, 0.2, 0.17, RUBBER, 13)
    spokes(spare, 0.18, 0.08, '#8a4413', '#ffb91c', 4, '#fff5e6', 0.34)
  },
}

// Moss: a great leaf with brass pipes.
const leafy: Ride = {
  rail: [0.68, 0.54, -0.7, 0.86],
  wreath: [0, 0.78, 1.0, 0.13],
  wheels: { x: 0.71, front: 0.31, rear: 0.38, width: 0.38 },
  tire(c, r, w) {
    tyre(c, r, w, r * 0.62)
    spokes(c, r * 0.66, w / 2 - 0.02, '#0b5f47', '#c8f542', 6, '#ffb01e', 0.2)
  },
  jets: [0.24, 0.56, 1.14, '#81f62b'],
  body(c) {
    const green = '#17b67a'
    const blade: [number, number, number, number][] = [
      [0.4, -1.36, 0, 0],
      [0.42, -1.2, 0.1, 0.05],
      [0.48, -0.9, 0.32, 0.14],
      [0.54, -0.45, 0.5, 0.2],
      [0.56, 0.05, 0.54, 0.24],
      [0.56, 0.5, 0.48, 0.24],
      [0.54, 0.9, 0.34, 0.2],
      [0.52, 1.02, 0.26, 0.15],
    ]
    hull(
      c,
      (_u, _a, _x, y) => (y < 0.42 ? '#0e7f5c' : green),
      blade,
      2.3,
      18,
      13,
    )
    stripe(c, '#c8f542', 0.045, blade, 13)
    c.soft('#1c2140', 0, 0.28, 0, 1.0, 0.1, 1.6, 0.04)
    c.hoop('#c8f542', 0, 0.79, 0.1, 0.41, 0.042)
    c.both((p) => {
      // Veins across the bonnet.
      for (const [z, x] of [
        [-0.98, 0.22],
        [-0.74, 0.34],
        [-0.5, 0.42],
      ])
        p.rod(
          '#c8f542',
          [0.02, 0.655 + (z + 0.98) * 0.14, z + 0.06],
          [x, 0.56 + (z + 0.98) * 0.18, z - 0.1],
          0.022,
          0.01,
          4,
        )
      // A smaller leaf over each wheel at the back.
      p.at(0.5, 0.66, 0.2, { y: 0.34, z: -0.16 }).skin(
        [green, '#3ee08f', '#c8f542'],
        [
          [0, 0, 0, 0.04, 0.02],
          [0.05, 0.13, 0.26, 0.23, 0.035],
          [0.08, 0.2, 0.55, 0.25, 0.035],
          [0.08, 0.2, 0.84, 0.12, 0.02],
          [0.06, 0.24, 1.0, 0],
        ],
        { steps: 7, sides: 8, cup: 0.2 },
      )
      p.disc(glow('#f4ffc0', 1.2), 0.26, 0.6, -0.96, 0.075, 0.05, 'z', 0.01)
      // Brass pipes.
      p.lathe(
        ['#c9791a', '#e89a2a', '#ffc95a', '#1a1d2e'],
        0.24,
        0.56,
        0.86,
        [
          [0.09, 0],
          [0.11, 0.18],
          [0.15, 0.3],
          [0.11, 0.31],
          [0.08, 0.2],
        ],
        { x: Math.PI / 2 - 0.12 },
        12,
      )
      p.skin(
        ['#e89a2a', '#e89a2a'],
        [
          [0.62, 0.42, -0.3, 0.05],
          [0.66, 0.42, 0, 0.05],
          [0.62, 0.42, 0.24, 0.05],
        ],
        { steps: 3, sides: 7 },
      )
      tailLamp(p, 0.42, 0.56, 0.92, 0.05)
    })
  },
}

// Otto: a hollow log on tennis balls. Best stick ever.
const log: Ride = {
  rail: [0.7, 0.5, -1.02, 1.0],
  wreath: [0, 0.54, 1.13, 0.2],
  wheels: { x: 0.68, front: 0.31, rear: 0.36, width: 0.4 },
  tire(c, r, w) {
    const ball = '#d8f03c'
    c.lathe(
      [ball, ball, ball, ball, ball],
      0,
      0,
      0,
      [
        [0, -w * 0.5],
        [r * 0.7, -w * 0.46],
        [r * 0.96, -w * 0.24],
        [r, 0],
        [r * 0.96, w * 0.24],
        [r * 0.7, w * 0.46],
        [0, w * 0.56],
      ],
      { z: -Math.PI / 2 },
      20,
    )
    // The white seam wanders round the ball.
    const n = [34, 30, 26, 16, 10][partDetail()]
    const ribs: Rib[] = []
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2
      const q = r * (0.72 + 0.27 * wave(a * 2))
      const lift = Math.sqrt(Math.max(0, 1 - (q / r) ** 2)) * w * 0.56
      ribs.push([lift + 0.004, wave(a) * q, Math.cos(a) * q, 0.022, 0.022])
    }
    c.skin('#ffffff', ribs, {
      steps: n,
      sides: 4,
      across: [0.9, 0.3, 0.3],
      open: true,
      straight: true,
    })
  },
  jets: [0, 0.52, 1.16, '#ffb03a'],
  wheel: '#8a5a33',
  body(c) {
    const bark = (_u: number, a: number) =>
      Math.sin(a * 9) > 0.1 ? '#7d5233' : '#63402a'
    hull(
      c,
      bark,
      [
        [0.52, -1.14, 0.4, 0.32],
        [0.52, -1.0, 0.44, 0.35],
        [0.53, -0.3, 0.47, 0.32],
        [0.53, 0.4, 0.48, 0.32],
        [0.54, 0.98, 0.46, 0.36],
        [0.54, 1.08, 0.44, 0.34],
      ],
      2.2,
      24,
      7,
    )
    c.soft('#4a3020', 0, 0.26, 0, 1.0, 0.1, 1.5, 0.04)
    // Rings at both ends.
    for (const [z, s] of [
      [1.085, 1],
      [-1.145, -1],
    ]) {
      const y = s > 0 ? 0.54 : 0.52
      c.at(0, y, z, {}, [1, 0.78, 1]).lathe(
        ['#e8c08a', '#c8935a', '#f0d0a0', '#c8935a', '#f6ddb4'],
        0,
        0,
        0,
        [
          [0.42, 0],
          [0.33, s * 0.014],
          [0.29, s * 0.016],
          [0.18, s * 0.02],
          [0.14, s * 0.022],
          [0, s * 0.03],
        ].map(([a, b]) => [a, s > 0 ? b : b]) as [number, number][],
        { x: Math.PI / 2 },
        20,
      )
    }
    c.hoop('#4a3020', 0, 0.84, 0.1, 0.4, 0.05)
    // Moss, a mushroom, and one green shoot.
    c.ball('#6fae45', 0.24, 0.8, -0.78, 0.2, 0.06, 0.24, { z: -0.35 })
    c.ball('#82c453', 0.34, 0.77, 0.76, 0.17, 0.06, 0.22, { z: -0.5 })
    c.ball('#6fae45', -0.36, 0.74, 0.62, 0.14, 0.05, 0.2, { z: 0.6 })
    c.rod('#fff3dc', [-0.27, 0.8, -0.74], [-0.29, 0.95, -0.75], 0.045, 0.04, 7)
    c.dome('#e8323a', -0.29, 0.93, -0.75, 0.13, 0.11, 0.13, 0, { z: 0.12 })
    c.ball('#ffffff', -0.32, 1.02, -0.82, 0.03, 0.02, 0.03)
    c.ball('#ffffff', -0.24, 1.0, -0.8, 0.024, 0.018, 0.024)
    c.rod('#63402a', [0.38, 0.66, -0.4], [0.62, 0.84, -0.5], 0.06, 0.04, 7)
    leaf(c, 0.62, 0.84, -0.5, 1.2, 0.17)
    leaf(c, 0.6, 0.84, -0.5, 2.6, 0.14)
    c.both((p) => {
      p.disc('#4a3020', 0.24, 0.62, -1.15, 0.09, 0.06, 'z', 0.01)
      p.disc(glow('#fff2c0', 1.2), 0.24, 0.62, -1.19, 0.066, 0.03, 'z')
      tailLamp(p, 0.33, 0.7, 1.06, 0.05)
    })
  },
}

// Clementine: a fruit crate, still half full, on slices of orange.
const crate: Ride = {
  rail: [0.9, 0.6, -1.05, 1.05],
  wreath: [0, 0.62, 1.08, 0.2],
  wheels: { x: 0.72, front: 0.33, rear: 0.38, width: 0.34 },
  tire(c, r, w) {
    const h = w / 2
    c.lathe(
      ['#ffd9a0', '#ff8a1c', '#ff8a1c', '#ff8a1c', '#fff4dc', '#fff4dc'],
      0,
      0,
      0,
      [
        [0, -h],
        [r * 0.92, -h],
        [r, -h + 0.04],
        [r, h - 0.04],
        [r * 0.92, h],
        [r * 0.84, h],
        [0, h - 0.005],
      ],
      { z: -Math.PI / 2 },
      20,
    )
    // Eight juicy wedges.
    const n = 8
    for (let i = 0; i < n; i++) {
      const p = c.at(h + 0.006, 0, 0, { x: (i / n) * Math.PI * 2 })
      p.at(0, 0, 0, { y: Math.PI / 2 }).plate(
        '#ff9f2e',
        0,
        0,
        0,
        [
          0,
          r * 0.1,
          r * 0.25,
          r * 0.66,
          r * 0.18,
          r * 0.76,
          -r * 0.18,
          r * 0.76,
          -r * 0.25,
          r * 0.66,
        ],
        0.03,
      )
    }
  },
  jets: [0.3, 0.36, 1.1, '#ffb03a'],
  wheel: '#8a5a33',
  body(c) {
    const pine = ['#e0b070', '#d3a061', '#e8bd80']
    c.soft('#7a5230', 0, 0.3, 0, 1.06, 0.12, 1.86, 0.03)
    for (const [i, y] of [0.44, 0.62, 0.8].entries()) {
      for (const z of [-1.0, 1.0])
        c.soft(pine[(i + +(z > 0)) % 3], 0, y, z, 1.12, 0.15, 0.06, 0.02)
      c.both((p) =>
        p.soft(pine[(i + 1) % 3], 0.54, y, 0, 0.06, 0.15, 1.96, 0.02),
      )
    }
    c.soft('#8a5a33', 0, 0.62, 0, 0.98, 0.3, 1.9, 0.02)
    c.both((p) => {
      for (const z of [-0.96, 0.96])
        p.soft('#b98549', 0.5, 0.62, z, 0.12, 0.56, 0.12, 0.02)
      p.ball(glow('#fff2c0', 1.2), 0.36, 0.66, -1.05, 0.08, 0.08, 0.05)
      p.disc('#59637d', 0.3, 0.36, 1.02, 0.08, 0.16, 'z', 0.015)
      tailLamp(p, 0.44, 0.47, 1.03, 0.045)
    })
    // The packing-house label.
    c.soft('#2f6fb8', 0, 0.63, 1.036, 0.62, 0.36, 0.02, 0.01)
    c.soft('#ffd76a', 0, 0.555, 1.045, 0.58, 0.17, 0.02, 0.01)
    c.ball('#ff8a1c', -0.02, 0.64, 1.05, 0.13, 0.13, 0.03)
    leaf(c, 0.02, 0.75, 1.05, 1.4, 0.1)
    c.soft('#2f6fb8', 0, 0.63, -1.036, 0.5, 0.3, 0.02, 0.01)
    c.ball('#ff8a1c', 0, 0.63, -1.05, 0.11, 0.11, 0.03)
    // Fruit fore and aft.
    const fruit: [number, number, number][] = [
      [-0.32, 0.86, -0.82],
      [-0.02, 0.9, -0.84],
      [0.3, 0.86, -0.8],
      [-0.16, 0.86, -0.6],
      [0.18, 0.87, -0.6],
      [-0.36, 0.86, 0.74],
      [-0.1, 0.84, 0.84],
      [0.17, 0.86, 0.78],
      [0.39, 0.84, 0.82],
      [0.38, 0.84, 0.56],
      [-0.4, 0.84, 0.5],
    ]
    for (const [i, [x, y, z]] of fruit.entries())
      c.ball(
        i % 3 ? '#ff9526' : '#ffa73f',
        x,
        y,
        z,
        0.15,
        0.145,
        0.15,
        undefined,
        0.72,
      )
    leaf(c, -0.02, 1.02, -0.84, 0.4, 0.13)
    leaf(c, 0.17, 0.99, 0.78, 2.2, 0.13)
    blossom(c, -0.32, 0.98, -0.9, 0.1)
    blossom(c, 0.42, 0.95, 0.9, 0.1)
  },
}

// Mochi: a cable car that rolls on festival drums.
const cable: Ride = {
  rail: [0.86, 0.57, -1.07, 1.07],
  wreath: [0, 0.45, 1.09, 0.17],
  wheels: { x: 0.7, front: 0.33, rear: 0.37, width: 0.38 },
  tire(c, r, w) {
    const h = w / 2
    c.lathe(
      [
        '#fff3d6',
        '#1c2140',
        '#c4263c',
        '#d93a4c',
        '#c4263c',
        '#1c2140',
        '#fff3d6',
      ],
      0,
      0,
      0,
      [
        [0, -h],
        [r * 0.86, -h],
        [r * 0.92, -h + 0.07],
        [r, -h * 0.3],
        [r, h * 0.3],
        [r * 0.92, h - 0.07],
        [r * 0.86, h],
        [0, h + 0.01],
      ],
      { z: -Math.PI / 2 },
      16,
    )
    const n = [12, 10, 9, 6, 0][partDetail()]
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      c.ball(
        '#ffcb2f',
        h - 0.035,
        wave(a) * r * 0.9,
        Math.cos(a) * r * 0.9,
        0.034,
        0.034,
        0.034,
        undefined,
        0.55,
      )
    }
    // Three commas chase each other round the drum.
    for (let i = 0; i < 3; i++) {
      const p = c.at(h + 0.012, 0, 0, { x: (i / 3) * Math.PI * 2 })
      p.ball(
        '#1c2140',
        0,
        r * 0.38,
        0,
        0.012,
        r * 0.2,
        r * 0.2,
        undefined,
        0.85,
      )
      p.skin(
        ['#1c2140', '#1c2140'],
        [
          [0, r * 0.42, r * 0.1, 0.012, r * 0.13],
          [0, r * 0.3, r * 0.42, 0.012, r * 0.08],
          [0, r * 0.05, r * 0.6, 0],
        ],
        { steps: 3, sides: 6 },
      )
    }
  },
  jets: [0.28, 0.32, 1.12, '#ff7ab0'],
  wheel: '#ffcb2f',
  body(c) {
    const maroon = '#a3233d'
    const cream = '#fff0cf'
    const brass = '#ffcb2f'
    c.soft('#1c2140', 0, 0.27, 0, 1.12, 0.12, 2.0, 0.04)
    c.soft(maroon, 0, 0.46, 0, 1.06, 0.3, 2.06, 0.06)
    c.soft(cream, 0, 0.67, 0, 1.0, 0.16, 2.0, 0.04)
    c.soft(maroon, 0, 0.8, 0, 1.08, 0.09, 2.08, 0.035)
    c.soft(brass, 0, 0.6, 0, 1.09, 0.03, 2.09, 0.01)
    c.both((p) => {
      // Windows down the side, and brass poles to hang from.
      for (const z of [-0.72, -0.36, 0.36, 0.72])
        p.soft('#8fdcf5', 0.5, 0.68, z, 0.03, 0.1, 0.26, 0.01)
      for (const z of [-0.96, 0.96]) {
        p.rod(brass, [0.47, 0.8, z], [0.47, 1.12, z], 0.028, 0.028, 7)
        p.ball(brass, 0.47, 1.14, z, 0.05)
      }
      p.soft('#7a5230', 0.62, 0.3, 0, 0.24, 0.05, 0.62, 0.02)
      p.soft('#8fdcf5', 0.27, 0.68, 1.01, 0.3, 0.1, 0.03, 0.01)
      p.soft('#8fdcf5', 0.27, 0.68, -1.01, 0.3, 0.1, 0.03, 0.01)
      tailLamp(p, 0.42, 0.45, 1.04, 0.06)
    })
    // Rails between the poles.
    for (const z of [-0.96, 0.96])
      c.rod(brass, [-0.47, 1.0, z], [0.47, 1.0, z], 0.022, 0.022, 6)
    c.disc(brass, 0, 0.5, -1.06, 0.15, 0.1, 'z', 0.02)
    c.disc(glow('#fffbd0', 1.2), 0, 0.5, -1.12, 0.115, 0.03, 'z')
    c.disc(cream, 0, 0.45, 1.045, 0.14, 0.03, 'z')
    c.at(0, 0.45, 1.065).ball('#a3233d', 0, -0.025, 0, 0.055, 0.045, 0.012)
    for (const [x, y] of [
      [-0.06, 0.03],
      [-0.02, 0.06],
      [0.02, 0.06],
      [0.06, 0.03],
    ])
      c.ball('#a3233d', x, 0.45 + y, 1.065, 0.02, 0.025, 0.012)
  },
  parts(tub, moves) {
    // The bell on the front rail.
    const bell = limb(tub, 0, 1.02, -0.96, (c) => {
      c.lathe(
        ['#ffb91c', '#ffcb2f', '#ffcb2f', '#ffe27a'],
        0,
        -0.2,
        0,
        [
          [0.13, 0],
          [0.115, 0.03],
          [0.08, 0.12],
          [0.05, 0.17],
          [0, 0.185],
        ],
        undefined,
        12,
      )
      c.ball('#7a5230', 0, -0.21, 0, 0.035)
    })
    moves.push(({ t, pace, joy, lag }) => {
      bell.rotation.z =
        (0.08 + 0.3 * pace + 0.6 * joy) * wave(t * 13) - lag * 0.3
    })
  },
}

// Jojo: a long pink convertible that has given up on one side.
const boat: Ride = {
  rail: [0.62, 0.69, -1.26, 0.9],
  wreath: [0, 0.6, 1.26, 0.17],
  wheels: { x: 0.74, front: 0.3, rear: 0.32, width: 0.3 },
  tire(c, r, w) {
    tyre(c, r, w, r * 0.8, '#fffaf2')
    c.disc('#fffaf2', w / 2 - 0.01, 0, 0, r * 0.84, 0.03, 'x')
    c.lathe(
      [chrome, '#ffffff', chrome],
      w / 2 - 0.01,
      0,
      0,
      [
        [r * 0.58, 0],
        [r * 0.5, 0.05],
        [r * 0.2, 0.06],
        [0, 0.1],
      ],
      { z: -Math.PI / 2 },
      14,
    )
    c.ball('#ff5fa2', w / 2 + 0.075, 0, 0, 0.02, r * 0.18, r * 0.18)
  },
  jets: [0.36, 0.3, 1.24, '#ff7ab0'],
  sag: [-0.12, 0.105],
  wheel: '#ffffff',
  body(c) {
    const pink = '#ff7fb4'
    const white = '#fff6f8'
    // The lower body, with a white flash along its side.
    hull(
      c,
      (_u, _a, x, y) =>
        Math.abs(x) > 0.5 && y > 0.44 && y < 0.56 ? white : pink,
      [
        [0.46, -1.3, 0.5, 0.13],
        [0.49, -1.18, 0.58, 0.19],
        [0.5, -0.6, 0.62, 0.2],
        [0.5, 0.2, 0.64, 0.2],
        [0.5, 0.9, 0.62, 0.2],
        [0.49, 1.2, 0.54, 0.17],
      ],
      4.4,
      20,
      8,
    )
    // A bonnet scoop, seats and a windscreen.
    hull(
      c,
      pink,
      [
        [0.64, -1.18, 0.2, 0.03],
        [0.68, -0.95, 0.28, 0.06],
        [0.7, -0.5, 0.32, 0.07],
      ],
      3,
      10,
      3,
    )
    c.soft(white, 0, 0.7, 0.62, 1.06, 0.12, 0.28, 0.05)
    c.at(0, 0.8, -0.62, { x: 0.45 }).soft(
      '#bff0ff',
      0,
      0.09,
      0,
      0.98,
      0.24,
      0.025,
      0.02,
    )
    c.at(0, 0.8, -0.62, { x: 0.45 }).soft(
      chrome,
      0,
      0.215,
      0,
      1.04,
      0.035,
      0.05,
      0.01,
    )
    // Chrome bumpers.
    for (const z of [-1.32, 1.24]) {
      c.soft(chrome, 0, 0.35, z, 1.22, 0.11, 0.12, 0.045)
      c.both((p) =>
        p.ball(
          '#ffffff',
          0.3,
          0.39,
          z + (z > 0 ? 0.05 : -0.05),
          0.07,
          0.07,
          0.08,
        ),
      )
    }
    c.soft('#b9c5d6', 0, 0.49, -1.31, 0.62, 0.11, 0.04, 0.02)
    for (const x of [-0.24, -0.12, 0, 0.12, 0.24])
      c.soft('#ffffff', x, 0.49, -1.335, 0.02, 0.1, 0.02, 0.005)
    c.soft('#ffe36b', 0, 0.5, 1.235, 0.3, 0.13, 0.03, 0.01)
    c.both((p) => {
      p.disc(chrome, 0.44, 0.52, -1.29, 0.1, 0.08, 'z', 0.02)
      p.disc(glow('#fffbd0', 1.2), 0.44, 0.52, -1.34, 0.075, 0.02, 'z')
      // The fins.
      p.skin(
        [pink, pink, '#ff9cc6'],
        [
          [0.56, 0.62, -0.1, 0.06, 0.05],
          [0.57, 0.66, 0.4, 0.07, 0.1],
          [0.59, 0.76, 0.86, 0.06, 0.18],
          [0.61, 0.86, 1.2, 0.045, 0.26],
          [0.62, 0.92, 1.34, 0.02, 0.16],
        ],
        { steps: 8, sides: 8 },
      )
      p.lathe(
        [chrome, '#ff3426', '#ff5a48'],
        0.6,
        0.74,
        1.2,
        [
          [0.085, 0],
          [0.075, 0.05],
          [0.05, 0.16],
          [0, 0.24],
        ],
        { x: Math.PI / 2 },
        10,
      )
    })
  },
}

// Gil: a small plane that mostly stays down.
const plane: Ride = {
  rail: [0.66, 0.46, -0.9, 0.7],
  wreath: [0, 0.9, 1.33, 0.13],
  wheels: { x: 0.68, front: 0.3, rear: 0.32, width: 0.3 },
  tire(c, r, w) {
    tyre(c, r, w, r * 0.62)
    c.lathe(
      ['#ff5a3c', '#ff5a3c', '#ffffff'],
      w / 2 - 0.03,
      0,
      0,
      [
        [r * 0.68, 0],
        [r * 0.5, 0.04],
        [r * 0.22, 0.05],
        [0, 0.08],
      ],
      { z: -Math.PI / 2 },
      14,
    )
    c.at(w / 2 + 0.01, 0, 0).soft(
      '#ffffff',
      0,
      0,
      0,
      0.03,
      r * 1.15,
      0.05,
      0.01,
    )
    c.at(w / 2 + 0.01, 0, 0).soft(
      '#ffffff',
      0,
      0,
      0,
      0.03,
      0.05,
      r * 1.15,
      0.01,
    )
  },
  jets: [0.34, 0.36, 0.86, '#8fe8ff'],
  body(c) {
    const sky = '#4fb8ee'
    const white = '#ffffff'
    hull(
      c,
      (_u, _a, _x, y, z) =>
        z < -0.98
          ? '#ffcc45'
          : y > 0.5 && y < 0.6
            ? white
            : y < 0.5
              ? '#2f86c4'
              : sky,
      [
        [0.56, -1.12, 0.3, 0.27],
        [0.56, -0.98, 0.37, 0.32],
        [0.56, -0.5, 0.42, 0.31],
        [0.55, 0.1, 0.44, 0.28],
        [0.56, 0.6, 0.32, 0.23],
        [0.62, 1.0, 0.15, 0.14],
        [0.68, 1.3, 0.06, 0.08],
      ],
      2.3,
      18,
      11,
    )
    c.hoop('#7b4a2b', 0, 0.8, 0.1, 0.4, 0.05)
    c.at(0, 0.8, -0.5, { x: -0.4 }).dome('#bff0ff', 0, 0, 0, 0.27, 0.2, 0.1, 0)
    c.both((p) => {
      // Stub wings in front with red tips.
      p.crisp.skin(
        (u) => (u > 0.72 ? '#ff5a3c' : white),
        [
          [0.3, 0.66, -0.46, 0.3, 0.06],
          [0.7, 0.72, -0.46, 0.28, 0.05],
          [1.02, 0.77, -0.44, 0.24, 0.04],
          [1.14, 0.79, -0.42, 0.1, 0.02],
        ],
        { across: [0, 0, 1], steps: 6, sides: 10 },
      )
      // The tailplane.
      p.crisp.skin(
        (u) => (u > 0.66 ? '#ff5a3c' : white),
        [
          [0, 0.7, 1.16, 0.2, 0.035],
          [0.36, 0.72, 1.2, 0.17, 0.03],
          [0.6, 0.74, 1.24, 0.09, 0.02],
        ],
        { across: [0, 0, 1], steps: 4, sides: 8 },
      )
      // Six cylinders in a ring.
      for (const a of [0.52, 1.57, 2.62])
        p.at(0, 0.56, -1.03, { z: -a }).soft(
          '#59637d',
          0,
          0.33,
          0,
          0.12,
          0.12,
          0.12,
          0.03,
        )
      p.skin(
        ['#59637d', '#1a1d2e'],
        [
          [0.36, 0.4, 0.1, 0.05],
          [0.36, 0.36, 0.5, 0.055],
          [0.34, 0.36, 0.86, 0.06],
        ],
        { steps: 3, sides: 7 },
      )
    })
    // The fin.
    c.crisp.skin(
      (u) => (u > 0.6 ? '#ff5a3c' : white),
      [
        [0, 0.72, 1.1, 0.2, 0.035],
        [0, 0.92, 1.2, 0.16, 0.03],
        [0, 1.08, 1.29, 0.08, 0.02],
      ],
      { across: [0, 0, 1], steps: 4, sides: 8 },
    )
    tailLamp(c, 0, 0.68, 1.33, 0.045)
  },
  parts(tub, moves) {
    const screw = limb(tub, 0, 0.56, -1.2, (c) => {
      c.lathe(
        ['#ff5a3c', '#ff5a3c', '#ff8a6a'],
        0,
        0,
        0,
        [
          [0.13, -0.08],
          [0.115, 0.03],
          [0.06, 0.13],
          [0, 0.17],
        ],
        { x: -Math.PI / 2 },
        12,
      )
      for (const k of [0, 1, 2]) {
        const p = c.at(0, 0, 0, { z: (k / 3) * Math.PI * 2 })
        p.at(0, 0, 0, { y: 0.35 }).crisp.skin(
          (u) => (u > 0.78 ? '#ffcc45' : '#6b4a2f'),
          [
            [0, 0.06, 0, 0.045, 0.025],
            [0, 0.24, 0, 0.085, 0.02],
            [0, 0.42, 0, 0.075, 0.016],
            [0, 0.5, 0, 0.03, 0.01],
          ],
          { steps: 5, sides: 6 },
        )
      }
    })
    moves.push(({ t, pace, boost, joy }) => {
      // Turns seen on a screen must not look like standing still.
      screw.rotation.z = t * (pace > 0.02 ? 22 : 5) + boost + joy
    })
  },
}

// Sage: the drinks cooler from the side line, on match balls.
const cooler: Ride = {
  rail: [0.74, 0.58, -1.02, 1.04],
  wreath: [0, 0.56, 1.04, 0.18],
  wheels: { x: 0.7, front: 0.32, rear: 0.36, width: 0.36 },
  tire(c, r, w) {
    c.lathe(
      '#ffffff',
      0,
      0,
      0,
      [
        [0, -w * 0.5],
        [r * 0.68, -w * 0.46],
        [r * 0.95, -w * 0.25],
        [r, 0],
        [r * 0.95, w * 0.25],
        [r * 0.68, w * 0.46],
        [0, w * 0.58],
      ],
      { z: -Math.PI / 2 },
      20,
    )
    c.at(w * 0.57, 0, 0, { z: -Math.PI / 2 }).lathe(
      '#20253a',
      0,
      0,
      0,
      [
        [r * 0.32, -0.02],
        [r * 0.31, 0.012],
        [0, 0.018],
      ],
      undefined,
      5,
    )
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      const p = c.at(0, 0, 0, { x: a })
      p.at(w * 0.27, r * 0.9, 0, { z: -0.85 }).lathe(
        '#20253a',
        0,
        0,
        0,
        [
          [r * 0.24, -0.02],
          [r * 0.23, 0.02],
          [0, 0.03],
        ],
        undefined,
        5,
      )
    }
  },
  jets: [0.3, 0.34, 1.08, '#b58bff'],
  wheel: '#ffffff',
  body(c) {
    const grape = '#7c3df0'
    const lid = '#f7f4ff'
    c.soft('#20253a', 0, 0.27, 0, 1.0, 0.1, 1.86, 0.03)
    c.soft(grape, 0, 0.54, 0, 1.04, 0.44, 1.96, 0.1)
    c.soft('#ffffff', 0, 0.53, 0, 1.06, 0.07, 1.98, 0.03)
    c.soft(lid, 0, 0.8, -0.72, 1.12, 0.12, 0.66, 0.05)
    // The rim round the seat.
    c.soft(lid, 0, 0.8, 0.94, 1.12, 0.1, 0.18, 0.04)
    c.both((p) => {
      p.soft(lid, 0.5, 0.8, 0.24, 0.14, 0.1, 1.4, 0.04)
      p.soft('#b58bff', 0.545, 0.68, 0.0, 0.05, 0.1, 0.4, 0.02)
      p.ball(glow('#fffbd0', 1.2), 0.34, 0.62, -0.98, 0.09, 0.06, 0.04)
      tailLamp(p, 0.4, 0.6, 0.98, 0.055)
      p.disc('#59637d', 0.3, 0.34, 1.0, 0.07, 0.14, 'z', 0.015)
      // Ice and bottles.
      p.soft('#d9f6ff', 0.32, 0.86, 0.72, 0.19, 0.17, 0.19, 0.03, {
        x: 0.4,
        y: 0.5,
        z: 0.2,
      })
      p.soft('#c4eeff', 0.13, 0.87, 0.8, 0.17, 0.16, 0.17, 0.03, {
        x: -0.3,
        y: 1,
        z: 0.4,
      })
    })
    for (const [x, hue, tip] of [
      [-0.33, '#ff5a3c', 0.24],
      [-0.13, '#42d67a', 0.05],
    ] as [number, string, number][]) {
      const b = c.at(x, 0.74, 0.7, { z: tip, x: 0.3 })
      b.lathe(
        [hue, hue, hue, '#ffffff', '#ffffff', '#20253a'],
        0,
        0,
        0,
        [
          [0.075, 0],
          [0.08, 0.02],
          [0.08, 0.2],
          [0.045, 0.25],
          [0.045, 0.29],
          [0.03, 0.34],
          [0, 0.35],
        ],
        undefined,
        10,
      )
    }
    c.soft('#ffd23c', 0, 0.88, -0.72, 0.3, 0.05, 0.12, 0.02)
    // A handle to pull it by.
    c.both((p) =>
      p.rod('#59637d', [0.2, 0.4, -0.96], [0.2, 0.52, -1.28], 0.028, 0.028, 6),
    )
    c.rod('#20253a', [-0.24, 0.52, -1.28], [0.24, 0.52, -1.28], 0.045, 0.045, 7)
    // A spout.
    c.soft('#ffffff', 0, 0.46, 1.0, 0.12, 0.1, 0.1, 0.02)
    c.soft('#ff5a3c', 0, 0.53, 1.02, 0.07, 0.04, 0.12, 0.01)
  },
  parts(tub, moves) {
    // A corner flag.
    const pole = limb(tub, 0.47, 0.84, 0.92, (c) =>
      c.rod('#ffd23c', [0, 0, 0], [0, 0.98, 0], 0.024, 0.018, 6),
    )
    const flag = limb(pole, 0, 0.82, 0, (c) =>
      c.skin(
        ['#ff5a3c', '#ff5a3c', '#ff7d4f'],
        [
          [0, 0, 0, 0.15, 0.012],
          [0.02, 0, 0.17, 0.1, 0.012],
          [0, 0, 0.38, 0],
        ],
        { across: [0, 1, 0], steps: 4, sides: 6 },
      ),
    )
    moves.push(({ t, pace, lag, turn, air }) => {
      pole.rotation.x = 0.1 + pace * 0.16 + 0.05 * wave(t * 9)
      pole.rotation.z = (turn - lag) * 0.5 - 0.08
      flag.rotation.y =
        0.35 * wave(t * (6 + 8 * pace)) +
        0.9 * (1 - Math.min(1, pace * 2 + air))
    })
  },
}

export const RIDES: Ride[] = [
  comet,
  jet,
  rock,
  leafy,
  log,
  crate,
  cable,
  boat,
  plane,
  cooler,
]

/** Half the width of a steering wheel. */
const HELM = 0.225
/**
 * A steering wheel on its column. What it returns turns about its own y axis,
 * which points at the driver; -z is its top.
 */
export function helm(tub: T.Object3D, aside: number, ring = '#20253a') {
  const tilt = 1.05
  const column = limb(tub, aside, 0.955, -0.44, (c) => {
    c.as(MAT.metal, 0.35).rod(
      '#77819a',
      [0, -0.02, -0.03],
      [0, -0.25, -0.24],
      0.032,
      0.036,
    )
    c.as(MAT.rubber, 0.2).ball('#1b1e29', 0, -0.13, -0.13, 0.065, 0.06, 0.065)
  })
  const mount = limb(column, 0, 0, 0)
  mount.rotation.x = tilt
  const wheel = limb(mount, 0, 0, 0, (c) => {
    const grip = c.as(MAT.leather, 0.35)
    grip.hoop(ring, 0, 0, 0, HELM, 0.032)
    // Where the hands go it is bound with thicker leather, stitched inside.
    for (const s of [1, -1])
      for (const k of [0, 1])
        grip.hoop(
          k ? '#c23a2e' : ring,
          0,
          0,
          0,
          HELM,
          k ? 0.0345 : 0.037,
          { y: s * 1.62 - 0.5 + (s < 0 ? 0 : 0) - (k ? 0.02 : 0) + Math.PI },
          k ? 0.05 : 1,
        )
    const metal = c.as(MAT.metal, 0.75)
    for (const a of [Math.PI, Math.PI / 2, -Math.PI / 2])
      metal
        .at(0, -0.012, 0, { y: a })
        .soft('#aeb8c8', 0, 0, -HELM * 0.52, 0.055, 0.016, HELM * 0.95, 0.006)
    c.as(MAT.rubber, 0.4).lathe('#1b1e29', 0, -0.025, 0, [
      [0.062, 0],
      [0.066, 0.02],
      [0.055, 0.04],
      [0, 0.046],
    ])
    c.as(MAT.paint, 0.9, 0, 0.5).lathe('#ffc93a', 0, 0.012, 0, [
      [0.034, 0],
      [0.032, 0.012],
      [0, 0.017],
    ])
  })
  wheel.userData.r = HELM
  return wheel
}

/** Flames from the exhausts. */
export function flames(c: Clay, [x, , , hue]: Ride['jets']) {
  const outer = glow(hue, 1.9)
  const core = glow('#ffffd8', 2)
  const one = (p: Clay) => {
    p.skin(
      outer,
      [
        [x, 0, -0.04, 0.1],
        [x, 0, 0.16, 0.155],
        [x, 0, 0.46, 0.09],
        [x, 0, 0.86, 0],
      ],
      { steps: 5, sides: 9 },
    )
    p.skin(
      core,
      [
        [x, 0, 0.0, 0.07],
        [x, 0, 0.3, 0.09],
        [x, 0, 1.0, 0],
      ],
      { steps: 3, sides: 6 },
    )
  }
  if (x) c.both(one)
  else one(c)
}
