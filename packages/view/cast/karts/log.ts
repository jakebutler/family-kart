import { partDetail } from '../../geometry'
import { pelt } from '../breed'
import { type Clay, mix, type Rib, rise, split } from '../clay'
import { MAT } from '../mats'
import {
  bolt,
  bucket,
  hullOf,
  lamp,
  lip,
  onHull,
  pipe,
  shell,
  steel,
  sticker,
  tailLamp,
  tray,
} from '../parts'
import { leaf } from '../wear'
import type { Ride } from './kind'

const BARK = '#6f452a'
const DARK = '#3e2616'
const PITH = '#f0cf98'
const wave = Math.sin

const trunk = hullOf(
  [
    [0.52, -1.16, 0.41, 0.33],
    [0.52, -1.06, 0.445, 0.355],
    [0.53, -0.7, 0.45, 0.335],
    [0.53, -0.3, 0.465, 0.325],
    [0.53, 0.4, 0.475, 0.325],
    [0.54, 0.86, 0.455, 0.345],
    [0.54, 1.02, 0.47, 0.365],
    [0.54, 1.09, 0.45, 0.35],
  ],
  2.2,
)
const along = (z: number) => (z + 1.16) / 2.25

/** Rings of a sawn log, one for each year, with a crack to the middle. */
function rings(c: Clay) {
  const n = 9
  const line: [number, number][] = []
  const tones: string[] = []
  for (let i = 0; i <= n; i++) {
    const r = 0.425 * (1 - i / n) ** 0.86
    line.push([r, 0.004 + i * 0.0032 + (i % 2) * 0.0035])
    tones.push(i % 2 ? PITH : ['#b98652', '#cf9d64', '#c08c55'][i % 3])
  }
  c.as(MAT.wood, 0.3)
    .at(0, 0, 0, {}, [1, 0.785, 1])
    .lathe(tones, 0, 0, 0, line, { x: Math.PI / 2 }, 30)
  c.as(MAT.wood, 0).skin(
    '#7b4e2a',
    [
      [0.02, 0.01, 0.034, 0.004],
      [0.14, 0.09, 0.028, 0.01],
      [0.2, 0.17, 0.02, 0.008],
      [0.31, 0.23, 0.012, 0.02],
    ],
    { steps: 8, sides: 5 },
  )
}

/** A toadstool with white spots. */
function toadstool(c: Clay, k: number, hue = '#e02a2c') {
  c.as(MAT.skin, 0.3, 0, 0.3).skin(
    '#fff3dc',
    [
      [0, -0.03, 0, 0.05 * k],
      [0, 0.06 * k, 0, 0.036 * k],
      [0.005, 0.14 * k, 0, 0.034 * k],
    ],
    { steps: 5 },
  )
  c.as(MAT.skin, 0.3).hoop('#fff3dc', 0, 0.09 * k, 0, 0.042 * k, 0.012 * k)
  c.as(MAT.skin, 0.85, 0, 0.2).dome(
    hue,
    0,
    0.12 * k,
    0,
    0.13 * k,
    0.11 * k,
    0.13 * k,
    -0.12,
  )
  for (const [a, b] of [
    [0.2, 0.55],
    [1.5, 0.9],
    [2.9, 0.6],
    [4.1, 0.95],
    [5.2, 0.6],
    [0, 0.02],
  ])
    c.as(MAT.skin, 0.4).ball(
      '#fffaf0',
      wave(a) * wave(b) * 0.128 * k,
      (0.12 + Math.cos(b) * 0.108) * k,
      Math.cos(a) * wave(b) * 0.128 * k,
      0.022 * k,
      0.012 * k,
      0.022 * k,
      { x: Math.cos(a) * b, z: -wave(a) * b },
    )
}

/** A tennis ball: green fuzz, and one white seam that wanders round it. */
function tennis(c: Clay, r: number, w: number) {
  const h = w * 0.55
  pelt(c, 0.02).ball('#c9e61e', 0, 0, 0, h, r, r)
  const n = [72, 48, 32, 18, 10][partDetail()]
  c.as(MAT.cloth, 0.1).skin(
    '#fbfff0',
    Array.from({ length: n + 1 }, (_, i): Rib => {
      const t = (i / n) * Math.PI * 2
      const k = 1.012
      return [
        0.866 * wave(t * 2) * h * k,
        (0.75 * Math.cos(t) + 0.25 * Math.cos(t * 3)) * r * k,
        (0.75 * wave(t) - 0.25 * wave(t * 3)) * r * k,
        0.02,
        0.02,
      ]
    }),
    { straight: true, sides: 6, open: true },
  )
}

/** Otto: a hollow log on tennis balls. Best stick ever. */
export const log: Ride = {
  rail: [0.7, 0.5, -1.02, 1.0],
  wreath: [0, 0.54, 1.14, 0.2],
  wheels: { x: 0.68, front: 0.31, rear: 0.36, width: 0.4 },
  springs: { tone: '#e8323a', top: 0.52 },
  tire(c, r, w) {
    tennis(c, r - 0.012, w)
    steel(c, 0.8).disc('#c9d0dc', w * 0.54, 0, 0, r * 0.2, 0.05, 'x', 0.012)
    bolt(c, [w * 0.54 + 0.024, 0, 0], [1, 0, 0], 0.028)
  },
  jets: [0.2, 0.4, 1.2, '#ffb03a'],
  wheel: '#8a5a33',
  body(c) {
    const bark = c.as(MAT.wood, 0.12, 0, 1)
    tray(c, 0.9, -0.92, 0.98)
    // Bark in thick plates, with deep cracks between them.
    const plates = (a: number, z: number) =>
      wave(a * 9 + wave(z * 3) * 1.4) * 0.62 +
      wave(z * 11 + wave(a * 5) * 2) * 0.38
    shell(
      bark,
      (_u, a, _x, _y, z) => {
        const k = plates(a, z)
        return split(
          mix(BARK, '#94633c', rise(-0.2, 0.9, k)),
          DARK,
          -(k + 0.42) * 5,
        )
      },
      trunk,
      34,
      22,
    )
    // Ridges that stand proud of it.
    c.both((p) => {
      for (const [a, z0, z1, r] of [
        [0.2, -1.0, -0.2, 0.026],
        [0.42, -0.6, 0.5, 0.022],
        [0.05, 0.1, 0.98, 0.028],
        [0.72, -1.05, -0.5, 0.02],
        [0.62, 0.45, 1.0, 0.024],
        [-0.3, -0.8, 0.6, 0.024],
      ])
        p.as(MAT.wood, 0.12, 0, 1).skin(
          BARK,
          [0, 0.2, 0.5, 0.8, 1].map((k): Rib => {
            const z = z0 + (z1 - z0) * k
            const [x, y] = onHull(trunk, along(z), a, -0.004)
            return [x, y, z, r * (0.4 + 1.6 * wave(k * Math.PI)), 0.016]
          }),
          { steps: 7, sides: 8 },
        )
    })
    rings(c.at(0, 0.54, 1.092))
    rings(c.at(0, 0.52, -1.162, { y: Math.PI }))
    lip(c, '#5a3a24', '#f2cf9a', [0.84, 0.08, 0.41, 0.39], 0.05)
    bucket(c, '#b4482c', '#f2cf9a', [0.88, 0.05, 0.42, 0.39], 0.18)
    // Moss, soft and thick.
    for (const [x, y, z, w, d, tip] of [
      [0.25, 0.79, -0.8, 0.2, 0.24, -0.4],
      [0.33, 0.77, 0.76, 0.17, 0.22, -0.55],
      [-0.36, 0.74, 0.66, 0.15, 0.22, 0.65],
      [-0.12, 0.85, -0.98, 0.16, 0.12, 0.1],
      [0.1, 0.87, 0.94, 0.13, 0.12, -0.1],
    ])
      pelt(c, 0.045).ball(
        (u, _v, v) =>
          mix('#4c8a2c', '#8fcf4c', 0.5 + 0.5 * wave(u * 5 + v * 7)),
        x,
        y,
        z,
        w,
        0.05,
        d,
        { z: tip },
      )
    toadstool(c.at(-0.27, 0.8, -0.76, { z: 0.16 }), 1)
    toadstool(c.at(-0.13, 0.84, -0.66, { z: -0.1 }), 0.62)
    toadstool(c.at(0.36, 0.76, 0.9, { z: -0.35, x: 0.2 }), 0.8, '#ff8a1e')
    // A branch with leaves, and a hollow where one broke off.
    bark.skin(
      BARK,
      [
        [0.36, 0.64, -0.38, 0.075],
        [0.48, 0.76, -0.44, 0.052],
        [0.62, 0.86, -0.52, 0.036],
        [0.68, 0.96, -0.54, 0.014],
      ],
      { steps: 8 },
    )
    leaf(c, 0.66, 0.93, -0.53, 1.2, 0.17)
    leaf(c, 0.64, 0.88, -0.52, 2.6, 0.14)
    leaf(c, 0.68, 0.95, -0.54, 5.4, 0.12)
    const knot = c.at(-0.462, 0.56, -0.05, { z: Math.PI / 2 })
    knot.as(MAT.wood, 0.1).hoop('#84552f', 0, 0, 0, 0.085, 0.024)
    knot.as(MAT.rubber, 0).disc('#1c1009', 0, 0.008, 0, 0.075, 0.01, 'y')
    c.both((p) => {
      lamp(p, 0.24, 0.6, -1.2, 0.082)
      tailLamp(p, 0.3, 0.66, 1.115, 0.052)
      pipe(
        p,
        [
          [0.16, 0.28, 0.7],
          [0.2, 0.3, 0.96],
          [0.2, 0.4, 1.1],
        ],
        0.052,
      )
      // Iron bands hold it together.
      for (const z of [-0.98, 0.92]) {
        steel(p, 0.45).skin(
          '#5d6474',
          Array.from({ length: 9 }, (_, i): Rib => [
            ...onHull(trunk, along(z), -0.7 + i * 0.284, 0.006),
            0.03,
            0.008,
          ]),
          { steps: 14, sides: 6, across: [0, 0, 1] },
        )
        bolt(p, onHull(trunk, along(z), 0.2, 0.014), [1, 0.1, 0], 0.018)
      }
    })
    // His plate is a bone.
    const b = c.at(0, 0.43, 1.12)
    const ivory = b.as(MAT.skin, 0.6, 0, 0.1)
    ivory.soft('#f6ecd6', 0, 0, 0, 0.42, 0.115, 0.05, 0.024)
    for (const x of [-0.22, 0.22])
      for (const y of [-0.045, 0.045])
        ivory.ball('#f6ecd6', x, y, 0, 0.055, 0.055, 0.034)
    sticker(b, 'plate4', (u, v) => [u * 0.19, v * 0.0475, 0.0265], {
      grid: [1, 1],
    })
  },
}
