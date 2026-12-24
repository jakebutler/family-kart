import type * as T from 'three'
import type { GpItemId } from '../../gp/types'
import {
  type Clay,
  limb,
  mix,
  type Rib,
  rise,
  split,
  type Triple,
} from '../cast/clay'
import { MAT } from '../cast/mats'
import { bolt, chrome, paint, rubber, steel, sticker } from '../cast/parts'
import { type PartDetail, partDetail, withDetail } from '../geometry'
import { solidOf } from './doll'

/** Everything that karts pick up, carry and throw. All of it faces -z. */

const wave = Math.sin
const TAU = Math.PI * 2
const GOLD = '#ffbf26'

/** An eye that looks ahead, with a lid. */
function peeper(c: Clay, x: number, y: number, z: number, r: number, lid = '') {
  const p = c.as(MAT.skin, 1)
  p.ball('#ffffff', x, y, z, r)
  p.ball('#1a2036', x, y + r * 0.06, z - r * 0.55, r * 0.56)
  p.ball('#ffffff', x + r * 0.22, y + r * 0.38, z - r * 0.98, r * 0.16)
  if (lid)
    paint(c, 0).dome(lid, x, y, z, r * 1.1, r * 1.1, r * 1.1, 0.25, {
      x: 0.5,
    })
}

const ITEMS: Record<GpItemId, (c: Clay) => void> = {
  // A little rocket with an eye on the kart ahead, and teeth.
  seeker(c) {
    const p = c.at(0, 0.14, 0)
    paint(p, 0.4).lathe(
      ['#ffffff', '#ffffff', '#e8202c', '#e8202c', '#e8202c', '#c01522'],
      0,
      0,
      0,
      [
        [0, 0.86],
        [0.09, 0.76],
        [0.19, 0.58],
        [0.28, 0.32],
        [0.31, 0.02],
        [0.29, -0.3],
        [0.22, -0.52],
        [0.19, -0.54],
      ],
      { x: -Math.PI / 2 },
      30,
    )
    for (const z of [0.12, -0.16])
      chrome(p).hoop('#e8edf5', 0, 0, z, z > 0 ? 0.308 : 0.312, 0.013, {
        x: Math.PI / 2,
      })
    steel(p, 0.5).lathe(
      ['#59617a', '#8791a8', '#3a4152'],
      0,
      0,
      0.52,
      [
        [0.15, 0],
        [0.2, 0.05],
        [0.23, 0.15],
        [0.2, 0.15],
        [0.1, 0.02],
      ],
      { x: Math.PI / 2 },
    )
    p.as(MAT.glow, 0.5).ball('#ffb02e', 0, 0, 0.6, 0.15, 0.15, 0.1)
    c.both((q) => {
      paint(q, 0.3).skin(
        (u) => split('#ffd23c', '#e8202c', (u - 0.7) * 20),
        [
          [0.24, 0.14, 0.24, 0.2, 0.035],
          [0.42, 0.13, 0.38, 0.16, 0.026],
          [0.55, 0.12, 0.5, 0.09, 0.016],
          [0.58, 0.12, 0.54, 0, 0],
        ],
        { across: [0, 0, 1], steps: 9, sides: 12 },
      )
      peeper(q, 0.13, 0.36, -0.3, 0.13, '#c01522')
    })
    paint(p, 0.3).skin(
      '#ffd23c',
      [
        [0, 0.24, 0.26, 0.17, 0.03],
        [0, 0.42, 0.42, 0.12, 0.02],
        [0, 0.52, 0.52, 0, 0],
      ],
      { across: [0, 0, 1], steps: 8, sides: 12 },
    )
    // A grin with a row of points.
    if (partDetail() < 3)
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.24
        p.as(MAT.skin, 0.9).skin(
          '#ffffff',
          [
            [wave(a) * 0.25, -Math.cos(a) * 0.1 - 0.02, -0.4, 0.035, 0.02],
            [wave(a) * 0.235, -Math.cos(a) * 0.17 - 0.03, -0.41, 0, 0],
          ],
          { steps: 3, sides: 6 },
        )
      }
  },
  // A toadstool that has seen things.
  mushroom(c) {
    c.as(MAT.skin, 0.35, 0, 0.3).lathe(
      ['#e9d5b4', '#fff3dc', '#fff3dc', '#fff3dc'],
      0,
      0,
      0,
      [
        [0, -0.36],
        [0.2, -0.35],
        [0.29, -0.26],
        [0.25, -0.08],
        [0.22, 0.12],
      ],
      undefined,
      26,
    )
    // Gills under the hat.
    c.as(MAT.skin, 0.2).lathe(
      ['#f3dfc0', '#e2c69c', '#f7e8cf'],
      0,
      0,
      0,
      [
        [0.2, 0.09],
        [0.36, 0.05],
        [0.5, 0.06],
        [0.54, 0.1],
      ],
      undefined,
      30,
    )
    if (partDetail() < 2)
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TAU
        c.at(0, 0, 0, { y: a })
          .as(MAT.skin, 0.2)
          .soft('#d9b98a', 0, 0.055, 0.37, 0.008, 0.03, 0.2, 0.003)
      }
    c.as(MAT.skin, 0.95).lathe(
      ['#c01522', '#e8202c', '#f2303a', '#ff5a4a', '#ff5a4a'],
      0,
      0,
      0,
      [
        [0.5, 0.06],
        [0.565, 0.1],
        [0.56, 0.2],
        [0.47, 0.38],
        [0.3, 0.52],
        [0, 0.6],
      ],
      undefined,
      36,
    )
    const spot = (a: number, up: number, r: number) => {
      const out = Math.cos(up)
      c.at(0, 0.12, 0, { y: a })
        .at(0, wave(up) * 0.455, out * 0.545, { x: -up * 0.96 })
        .as(MAT.skin, 0.5)
        .ball('#fff8ec', 0, 0, 0, r, r, 0.035)
    }
    for (let i = 0; i < 6; i++) spot((i / 6) * TAU + 0.5, 0.3, 0.1)
    for (let i = 0; i < 4; i++) spot((i / 4) * TAU, 0.92, 0.085)
    c.at(0, 0.59, 0)
      .as(MAT.skin, 0.5)
      .ball('#fff8ec', 0, 0, 0, 0.12, 0.03, 0.12)
    c.both((p) => {
      p.as(MAT.skin, 1).ball(
        '#1a2036',
        0.085,
        -0.09,
        -0.225,
        0.035,
        0.07,
        0.025,
      )
      p.as(MAT.skin, 1).ball(
        '#ffffff',
        0.093,
        -0.06,
        -0.247,
        0.012,
        0.018,
        0.01,
      )
      p.as(MAT.skin, 0.2).ball(
        '#ffb3a0',
        0.165,
        -0.15,
        -0.19,
        0.035,
        0.022,
        0.02,
      )
    })
  },
  // Soap: a great bubble with small ones on it. See `soap` in coat.ts.
  bubble(c) {
    const p = c.as(MAT.glass, 1)
    for (const [x, y, z, r] of [
      [0, 0.1, 0, 0.48],
      [0.4, -0.24, -0.1, 0.17],
      [0.53, -0.02, 0.16, 0.1],
      [-0.38, 0.48, 0.05, 0.12],
      [-0.12, 0.65, -0.1, 0.075],
      [0.26, -0.4, 0.12, 0.09],
    ])
      p.ball('#ffffff', x, y, z, r)
  },
  // A brass horn with a bulb to squeeze.
  horn(c) {
    const p = c.at(0, 0.12, 0)
    const brass = steel(p, 0.85)
    brass.lathe(
      ['#ffcf4a', '#ffc12e', '#ffc12e', '#ffd768', '#ffe9a0', '#c98a1c'],
      0,
      0,
      0,
      [
        [0.05, -0.3],
        [0.06, 0.05],
        [0.095, 0.24],
        [0.17, 0.42],
        [0.32, 0.56],
        [0.49, 0.62],
        [0.5, 0.6],
        [0.31, 0.53],
        [0.13, 0.34],
        [0, 0.2],
      ],
      { x: -Math.PI / 2 },
      34,
    )
    // The pipe makes one loop, as pipes of horns do.
    brass.skin(
      '#ffc12e',
      Array.from({ length: 15 }, (_, i): Rib => {
        const a = (i / 14) * TAU
        return [
          -0.05 + 0.1 * (i / 14),
          -0.2 + 0.2 * Math.cos(a),
          0.1 + 0.2 * wave(a),
          0.05,
        ]
      }),
      { steps: 28, sides: 12, open: true },
    )
    for (const z of [0.28, -0.02])
      brass.hoop('#ffe9a0', 0, 0, z, 0.062, 0.018, { x: Math.PI / 2 })
    rubber(p).lathe(
      ['#d3202f', '#e8323f', '#e8323f', '#d3202f', '#a01522'],
      0,
      0,
      0.3,
      [
        [0.06, 0],
        [0.1, 0.03],
        [0.22, 0.12],
        [0.27, 0.27],
        [0.22, 0.41],
        [0.1, 0.49],
        [0, 0.5],
      ],
      { x: Math.PI / 2 },
      28,
    )
  },
  // A plump star, awake.
  star(c) {
    const p = c.at(0, 0.14, 0)
    const reach = (a: number) => {
      const k = 0.5 + 0.5 * Math.cos(a * 5)
      return 0.36 + 0.34 * k ** 1.25
    }
    p.as(MAT.glow, 0.09).sculpt(
      (x, y, z) => {
        const r = Math.hypot(x, y)
        return mix(
          '#ff9a10',
          '#ffe352',
          rise(0.05, 0.62, r) * 0.45 + rise(-0.1, 0.26, Math.abs(z)) * 0.6,
        )
      },
      (x, y, z) => {
        const r = Math.hypot(x, y)
        const k = r / reach(Math.atan2(x, y))
        const deep = 0.27 - 0.15 * Math.min(1, r / 0.7)
        return (Math.hypot(k, z / deep) - 1) * 0.15
      },
      [0, 0, 0],
      0.8,
      { fine: 1.5, pole: [0, 0, 1] },
    )
    c.both((q) => {
      q.as(MAT.skin, 1).ball('#3a2408', 0.1, 0.2, -0.245, 0.045, 0.1, 0.035)
      q.as(MAT.skin, 1).ball(
        '#ffffff',
        0.108,
        0.245,
        -0.275,
        0.016,
        0.026,
        0.012,
      )
    })
  },
  // The one that got away.
  salmon(c) {
    const p = c.at(0, 0.12, 0)
    p.as(MAT.scale, 0.85).skin(
      (_u, a, _x, y) => {
        if (y < -0.08) return split('#fff0e2', '#ff9a62', (y + 0.12) * 20)
        return wave(a) > 0.86
          ? '#b03a1a'
          : mix('#ff9a62', '#f0602c', rise(0, 0.25, y))
      },
      [
        [0, 0.02, -0.68, 0, 0],
        [0, 0.02, -0.64, 0.06, 0.06],
        [0, 0.01, -0.5, 0.13, 0.17],
        [0, 0, -0.2, 0.19, 0.27],
        [0, 0, 0.1, 0.18, 0.26],
        [0, 0.02, 0.45, 0.08, 0.13],
        [0, 0.03, 0.64, 0.04, 0.09],
        [0, 0.03, 0.7, 0, 0],
      ],
      { steps: 22, sides: 24 },
    )
    const fin = p.as(MAT.feather, 0.4)
    for (const s of [-1, 1])
      fin.skin(
        ['#e8582a', '#ffb088'],
        [
          [0, 0.03, 0.6, 0.05, 0.02],
          [0, 0.03 + s * 0.12, 0.76, 0.1, 0.014],
          [0, 0.03 + s * 0.3, 0.92, 0.07, 0.008],
          [0, 0.03 + s * 0.36, 0.96, 0, 0],
        ],
        { across: [0, 1, 0], steps: 8, sides: 10 },
      )
    fin.skin(
      ['#e8582a', '#ffb088'],
      [
        [0, 0.2, 0.02, 0.17, 0.02],
        [0, 0.34, 0.1, 0.12, 0.012],
        [0, 0.42, 0.17, 0, 0],
      ],
      { across: [0, 0, 1], steps: 7, sides: 10 },
    )
    c.both((q) => {
      q.as(MAT.feather, 0.4).skin(
        ['#e8582a', '#ffb088'],
        [
          [0.15, 0.04, -0.24, 0.07, 0.016],
          [0.32, -0.04, -0.12, 0.09, 0.01],
          [0.42, -0.1, -0.02, 0, 0],
        ],
        { across: [0, 0, 1], steps: 7, sides: 10 },
      )
      peeper(q, 0.115, 0.2, -0.48, 0.055)
      q.as(MAT.rubber, 0.2).skin(
        '#8a2f14',
        [
          [0.16, 0.24, -0.32, 0.007],
          [0.2, 0.12, -0.27, 0.01],
          [0.165, 0.0, -0.32, 0.007],
        ],
        { steps: 8, sides: 5 },
      )
    })
    p.as(MAT.skin, 0.9).skin(
      '#8a2f14',
      [
        [-0.07, -0.05, -0.55, 0.008],
        [0, -0.03, -0.655, 0.014],
        [0.07, -0.05, -0.55, 0.008],
      ],
      { steps: 8, sides: 6 },
    )
  },
  // Steller's jay: loud, blue and sorry for nothing.
  jay(c) {
    const blue = '#2a62e0'
    const ink = '#161f4a'
    c.as(MAT.feather, 0.45).skin(
      (u, _a, _x, y, z) =>
        z < -0.2
          ? split(ink, blue, (z + 0.27) * 16)
          : mix(blue, '#6fa4ff', rise(0.1, -0.2, y) * 0.9 + u * 0),
      [
        [0, 0.12, -0.66, 0, 0],
        [0, 0.13, -0.62, 0.1, 0.1],
        [0, 0.15, -0.44, 0.2, 0.2],
        [0, 0.11, -0.24, 0.19, 0.19],
        [0, 0.03, 0.02, 0.25, 0.23],
        [0, 0.02, 0.34, 0.17, 0.14],
        [0, 0.03, 0.6, 0.06, 0.05],
        [0, 0.03, 0.66, 0, 0],
      ],
      { steps: 22, sides: 22 },
    )
    // A crest of three.
    for (const [lean, tall] of [
      [0.9, 0.34],
      [0.55, 0.42],
      [0.2, 0.3],
    ])
      c.as(MAT.feather, 0.45).skin(
        [ink, '#2a3f94'],
        [
          [0, 0.26, -0.44, 0.08, 0.05],
          [0, 0.26 + tall * 0.5, -0.44 + lean * tall * 0.4, 0.07, 0.035],
          [0, 0.26 + tall, -0.44 + lean * tall, 0, 0],
        ],
        { steps: 7, sides: 10 },
      )
    c.as(MAT.skin, 0.8).skin(
      ['#3a3f52', '#1c2030'],
      [
        [0, 0.12, -0.58, 0.075, 0.075],
        [0, 0.11, -0.72, 0.05, 0.05],
        [0, 0.08, -0.86, 0, 0],
      ],
      { steps: 7, sides: 14 },
    )
    c.both((q) => {
      peeper(q, 0.14, 0.2, -0.54, 0.05)
      const wing = q.at(0.16, 0.12, -0.12, { z: 0.24 }).as(MAT.feather, 0.5)
      wing.skin(
        blue,
        [
          [0, 0, 0.08, 0.17, 0.05],
          [0.4, 0.05, 0, 0.13, 0.035],
          [0.75, 0.04, 0.03, 0.05, 0.015],
        ],
        { across: [0, 0, 1], steps: 9, sides: 12 },
      )
      const n = [9, 8, 7, 5, 4][partDetail()]
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1)
        wing
          .at(0.1 + u * 0.66, 0.01 - u * 0.01, 0.08 - u * 0.06, {
            y: 0.05 + u * 1.25,
          })
          .skin(
            (v) =>
              v > 0.86
                ? '#ffffff'
                : Math.floor(v * 9) % 2
                  ? '#2a62e0'
                  : '#183a9c',
            [
              [0, 0, 0, 0.06, 0.012],
              [0, 0, 0.2 + u * 0.1, 0.075, 0.012],
              [0, 0, 0.36 + u * 0.14, 0, 0],
            ],
            { steps: 9, sides: 8, flat: true },
          )
      }
    })
    for (let i = -2; i <= 2; i++)
      c.at(0, 0.03, 0.55, { y: i * 0.2 })
        .as(MAT.feather, 0.5)
        .skin(
          (v) =>
            v > 0.9 ? '#ffffff' : Math.floor(v * 8) % 2 ? blue : '#183a9c',
          [
            [0, 0, 0, 0.05, 0.012],
            [0, -0.01 * Math.abs(i), 0.28, 0.075, 0.012],
            [0, -0.02 * Math.abs(i), 0.46, 0, 0],
          ],
          { steps: 9, sides: 8, flat: true },
        )
  },
  // A rubber ball with a white band and stars, that nobody can miss.
  bouncer(c) {
    const p = c.at(0, 0.16, 0, { z: 0.35, x: 0.2 })
    p.as(MAT.latex, 1).ball(
      (_x, y) => {
        const h = Math.abs(y)
        return h < 0.2
          ? split('#ffffff', '#1f74f2', (h - 0.14) * 24)
          : h < 0.32
            ? split('#1f74f2', '#ff3da8', (h - 0.27) * 24)
            : mix('#ff3da8', '#ff86cf', rise(0.4, 1, h))
      },
      0,
      0,
      0,
      0.44,
      0.44,
      0.44,
      undefined,
      1.6,
    )
    for (const s of [-1, 1])
      sticker(
        p,
        'star',
        (u, v) => {
          const [x, z] = [u * 0.2, v * 0.2 * s]
          return [x, s * Math.sqrt(0.446 ** 2 - x * x - z * z), z]
        },
        { grid: [4, 4] },
      )
    rubber(p).disc('#c02a80', 0.442, 0, 0, 0.03, 0.01, 'x')
  },
  // Four strips of peel, limp and slippery.
  peel(c) {
    const skin = c.as(MAT.skin, 0.6, 0, 0.25)
    const n = 4
    for (let i = 0; i < n; i++) {
      const p = c.at(0, 0, 0, { y: (i / n) * TAU + 0.4 + (i % 2) * 0.12 })
      const long = 0.62 + (i % 3) * 0.05
      p.as(MAT.skin, 0.55, 0, 0.25).skin(
        (u, a, x) => {
          if (wave(a) < -0.02) return mix('#fff3c4', '#f3dd9a', u)
          // Bruises.
          const spot = wave(x * 60 + i * 9) * wave(u * 34 + i * 4)
          return u > 0.95
            ? '#5a3d18'
            : split('#ffd92e', '#a9781c', (spot - 0.78) * 8)
        },
        [
          [0, 0.4, 0.015, 0.075, 0.045],
          [0, 0.38, 0.08, 0.1, 0.03],
          [0, 0.24, 0.24, 0.13, 0.022],
          [0, 0.07, long * 0.62, 0.115, 0.018],
          [0, 0.015, long * 0.86, 0.07, 0.016],
          [0, 0.03, long, 0.02, 0.01],
        ],
        { across: [1, 0, 0], steps: 16, sides: 14, cup: 0.35 },
      )
    }
    skin.skin(
      (u) => mix('#ffd92e', '#8a6a20', rise(0.4, 0.95, u)),
      [
        [0, 0.36, 0, 0.1, 0.1],
        [0, 0.45, 0, 0.075, 0.075],
        [0.01, 0.56, 0.02, 0.045, 0.045],
        [0.03, 0.66, 0.04, 0.04, 0.04],
        [0.034, 0.68, 0.045, 0.03, 0.03],
      ],
      { steps: 10, sides: 12, square: 2.6 },
    )
  },
}

/** A coin with a rim that is milled, and two peaks stamped on both faces. */
function coin(c: Clay) {
  const g = steel(c, 0.86)
  const level = partDetail()
  const face = 0.052
  for (const s of [1, -1]) {
    const p = g.at(0, 0, 0, { y: s > 0 ? 0 : Math.PI })
    p.lathe(
      ['#ffd45a', '#ffe48a', '#ffc63a', '#ffb524', '#ffb524'],
      0,
      0,
      0,
      [
        [0.42, 0],
        [0.42, 0.062],
        [0.405, 0.076],
        [0.36, 0.076],
        [0.335, face],
        [0, face],
      ],
      { x: Math.PI / 2 },
      level > 2 ? 16 : 40,
    )
    const peak = (x: number, y: number, w: number, h: number) =>
      p.skin(
        ['#ffe48a', '#fff3b8'],
        [
          [x, y, face, w, 0.012],
          [x, y + h * 0.6, face, w * 0.46, 0.024],
          [x, y + h, face, 0.008, 0.02],
        ],
        { across: [1, 0, 0], steps: 4, sides: 8, straight: true },
      )
    peak(-0.07, -0.16, 0.19, 0.33)
    peak(0.13, -0.16, 0.14, 0.23)
    if (level < 3) {
      p.soft('#fff3b8', 0.02, -0.18, face, 0.46, 0.024, 0.03, 0.01)
      p.ball('#fff3b8', 0.17, 0.16, face, 0.045, 0.045, 0.02)
    }
  }
  const n = [44, 32, 0, 0, 0][level]
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    g.at(wave(a) * 0.419, Math.cos(a) * 0.419, 0, { z: -a }).stud(
      '#ffd45a',
      0,
      0,
      0,
      0.026,
      0.014,
      0.1,
    )
  }
}

/** A bauble of glass takes the place of a coin at Christmas. */
function bauble(c: Clay) {
  steel(c, 0.95).ball(
    (_x, y) => {
      const h = Math.abs(y)
      if (h < 0.16) return '#fff3d0'
      if (h < 0.22) return '#d9921a'
      return h > 0.62 && h < 0.7 ? '#fff3d0' : GOLD
    },
    0,
    0,
    0,
    0.37,
    0.37,
    0.37,
    undefined,
    1.5,
  )
  // A band of red spangles.
  const n = [14, 12, 10, 0, 0][partDetail()]
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    c.as(MAT.skin, 1).ball(
      i % 2 ? '#e8202c' : '#1f9d57',
      wave(a) * 0.365,
      0,
      Math.cos(a) * 0.365,
      0.036,
      0.036,
      0.036,
    )
  }
  steel(c, 0.7).lathe(
    ['#c98a1c', '#ffd768', '#ffd768', '#ffe9a0'],
    0,
    0.33,
    0,
    [
      [0.1, 0],
      [0.1, 0.075],
      [0.085, 0.1],
      [0, 0.105],
    ],
  )
  steel(c, 0.8).hoop('#ffe9a0', 0, 0.48, 0, 0.05, 0.016, { x: Math.PI / 2 })
}

/**
 * A hoop to fly through: a rope of light with a rail of gold on each side. One
 * that is worth more has all the colours.
 */
function hoop(c: Clay, treat = false) {
  const level = partDetail()
  const n = 60
  const path = (r: number, z: number, thick: number) =>
    Array.from({ length: n + 1 }, (_, i): Rib => {
      const a = (i / n) * TAU
      return [wave(a) * r, Math.cos(a) * r, z, thick]
    })
  c.as(MAT.glow, 0.14).skin(
    (u, a) => {
      if (treat) return TREAT[Math.floor(u * 10 + a / TAU + 10) % 5]
      return wave(a + u * TAU * 10) > 0 ? '#ffb31a' : '#fff2c0'
    },
    path(1, 0, treat ? 0.09 : 0.062),
    { steps: [110, 90, 60, 44, 30][level], sides: 14, open: true },
  )
  for (const s of [-1, 1])
    steel(c, 0.9).skin('#ffc63a', path(1, s * (treat ? 0.12 : 0.085), 0.028), {
      steps: [80, 60, 44, 30, 24][level],
      sides: 8,
      open: true,
    })
  if (level > 2) return
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    steel(c.at(wave(a), Math.cos(a), 0, { z: -a }), 0.9).soft(
      '#ffe48a',
      0,
      0,
      0,
      0.07,
      0.15,
      0.24,
      0.025,
    )
  }
}

const TREAT = ['#ff4fa0', '#ffd23a', '#4fe08a', '#45b8ff', '#b070ff']

/** Paper, its print, how it is printed (`MAT.paper`) and the ribbon. */
const WRAPS: [paper: string, print: string, how: number, ribbon: string][] = [
  ['#c4101f', '#ffd76a', 0.66, '#ffcf3a'],
  ['#0f7d3e', '#ffe9a0', 1, '#e8202c'],
  ['#fff6ea', '#d8202e', 0.33, '#1f9d57'],
  ['#1f55d0', '#e8f2ff', 0, '#f4f7ff'],
]
const SIDE = 0.58

/** A present: paper with creases, ribbon round it both ways, bow and tag. */
function parcel(c: Clay, [main, print, how, ribbon]: (typeof WRAPS)[number]) {
  const level = partDetail()
  c.as(MAT.paper, 0.6, 0, how).soft(
    split(main, print, -1),
    0,
    0,
    0,
    SIDE * 2,
    SIDE * 2,
    SIDE * 2,
    0.05,
  )
  // Folds at two ends, held by tape.
  if (level < 3)
    for (const s of [-1, 1])
      for (const k of [-1, 1])
        c.as(MAT.paper, 0.6, 0, how).skin(
          split(main, print, -1),
          [
            [s * (SIDE + 0.003), k * SIDE * 0.93, 0, SIDE * 0.9, 0.012],
            [s * (SIDE + 0.012), k * SIDE * 0.06, 0, 0.05, 0.01],
          ],
          { across: [0, 0, 1], steps: 3, sides: 8, straight: true, square: 5 },
        )
  const silk = c.as(MAT.cloth, 0.9)
  const r = SIDE + 0.012
  const deep = mix(ribbon, '#000000', 0.18)
  for (const turn of [0, Math.PI / 2]) {
    const p = silk.at(0, 0, 0, { y: turn })
    for (const s of [-1, 1]) {
      p.soft(ribbon, 0, 0, s * r, 0.19, SIDE * 2 + 0.03, 0.022, 0.009)
      p.soft(ribbon, 0, s * r, 0, 0.19, 0.022, SIDE * 2 + 0.03, 0.009)
      if (level < 2)
        for (const e of [-1, 1]) {
          p.soft(
            deep,
            e * 0.085,
            0,
            s * r,
            0.012,
            SIDE * 2 + 0.035,
            0.026,
            0.004,
          )
          p.soft(
            deep,
            e * 0.085,
            s * r,
            0,
            0.012,
            0.026,
            SIDE * 2 + 0.035,
            0.004,
          )
        }
    }
  }
  // A bow of six loops.
  const top = silk.at(0, SIDE + 0.03, 0)
  const n = level > 2 ? 4 : 6
  for (let i = 0; i < n; i++) {
    const p = top.at(0, 0, 0, { y: (i / n) * TAU + 0.4 })
    const up = i % 2 ? 0.22 : 0.12
    p.skin(
      (u, a) =>
        mix(
          ribbon,
          wave(a) > 0 ? '#ffffff' : '#000000',
          wave(a) > 0 ? 0.12 : 0.22 * u + 0.05,
        ),
      [
        [0, 0.02, 0.02, 0.05, 0.03],
        [0, up + 0.05, 0.2, 0.1, 0.05],
        [0, up + 0.04, 0.36, 0.115, 0.06],
        [0, up - 0.06, 0.42, 0.1, 0.05],
        [0, 0.03, 0.26, 0.08, 0.025],
        [0, 0.015, 0.06, 0.05, 0.02],
      ],
      { across: [1, 0, 0], steps: 14, sides: 10 },
    )
  }
  top.ball(ribbon, 0, 0.1, 0, 0.1, 0.085, 0.1)
  for (const s of [-1, 1])
    top.at(0, 0, 0, { y: 0.8 * s }).skin(
      ribbon,
      [
        [s * 0.05, 0.03, 0, 0.05, 0.014],
        [s * 0.34, 0.05, 0.05, 0.085, 0.012],
        [s * 0.6, 0.0, 0.1, 0.09, 0.01],
        [s * 0.68, -0.12, 0.12, 0.085, 0.009],
      ],
      { across: [0, 0, 1], steps: 9, sides: 8 },
    )
  // Everybody asks the same thing, on every side.
  if (level < 4)
    for (let i = 0; i < 4; i++) {
      const p = c.at(0, 0, 0, { y: (i * Math.PI) / 2 }).at(0, 0, SIDE + 0.03)
      p.as(MAT.cloth, 0.3).lathe(
        ['#ffffff', '#ffffff', '#ffffff'],
        0,
        0,
        0,
        [
          [0.29, 0],
          [0.285, 0.016],
          [0, 0.018],
        ],
        { x: Math.PI / 2 },
        30,
      )
      p.as(MAT.cloth, 0.8).hoop(ribbon, 0, 0, 0.016, 0.27, 0.012, {
        x: Math.PI / 2,
      })
      sticker(p, 'ask', (u, v) => [u * 0.22, v * 0.22, 0.02], {
        grid: [1, 1],
        tone: main === '#fff6ea' ? print : main,
      })
    }
}

const shapes = new Map<string, T.BufferGeometry>()
/** The shape of something, at one level of detail. Made once. */
function shape(name: string, level: PartDetail, draw: (c: Clay) => void) {
  const key = `${name}${level}`
  let hit = shapes.get(key)
  if (!hit) {
    hit = withDetail(level, () => solidOf(limb(null, 0, 0, 0, draw)))
    shapes.set(key, hit)
  }
  return hit.clone()
}

/** One shape for near the lens and one for further away. */
export type Pair = [near: T.BufferGeometry, far: T.BufferGeometry]
const pair = (name: string, fine: boolean, draw: (c: Clay) => void): Pair => [
  shape(name, fine ? 1 : 3, draw),
  shape(name, fine ? 3 : 4, draw),
]

export const itemShape = (id: GpItemId, fine: boolean) =>
  pair(id, fine, ITEMS[id])
export const coinShape = (fine: boolean) => pair('coin', fine, coin)
export const baubleShape = (fine: boolean) => pair('bauble', fine, bauble)
export const hoopShape = (fine: boolean, treat = false) =>
  pair(treat ? 'treat' : 'hoop', fine, (c) => hoop(c, treat))
export const parcelShapes = (fine: boolean) =>
  WRAPS.map((w, i) => pair(`parcel${i}`, fine, (c) => parcel(c, w)))
/** Torn paper that still wants to be round, and a curl of ribbon. */
export const scrapShapes = (fine: boolean): [paper: Pair, curl: Pair][] =>
  WRAPS.map(([main, print, how, ribbon], i) => [
    pair(`torn${i}`, fine, (c) =>
      c.as(MAT.paper, 0.6, 0, how).loft(
        (_u, _a) => split(main, print, -1),
        Array.from({ length: 6 }, (_, k) =>
          Array.from({ length: 7 }, (_, j): Triple => {
            const a = (k / 5 - 0.5) * 1.9
            const torn = 0.035 * wave(k * 7.3 + j * 5.1 + i)
            const edge = j === 0 || j === 6 || k === 0 || k === 5 ? torn : 0
            return [
              (j / 6 - 0.5) * 0.52 + edge,
              0.24 * (1 - Math.cos(a)) + edge,
              0.24 * wave(a) + edge,
            ]
          }),
        ),
      ),
    ),
    pair(`curl${i}`, fine, (c) =>
      c.as(MAT.cloth, 0.9).skin(
        ribbon,
        Array.from({ length: 26 }, (_, k): Rib => {
          const a = (k / 25) * TAU * 2.4
          return [
            k * 0.02 - 0.25,
            0.09 * Math.cos(a),
            0.09 * wave(a),
            0.05,
            0.006,
          ]
        }),
        { across: [1, 0, 0], steps: 30, sides: 6, straight: true },
      ),
    ),
  ])
/** A splinter of the glass box. */
export const shardShape = (fine: boolean) =>
  pair('shard', fine, (c) =>
    c.as(MAT.glass, 1).crisp.lathe(
      '#ffffff',
      0,
      0,
      0,
      [
        [0, -0.05],
        [0.2, -0.035],
        [0.22, 0.03],
        [0, 0.05],
      ],
      { y: 0.4 },
      5,
    ),
  )
/** A crate of planks, nailed at its corners. */
export const crateShape = (fine: boolean, r: number, tall: number) =>
  pair(`crate${r}/${tall}`, fine, (c) => {
    const n = Math.max(3, Math.round(tall / 0.34))
    const each = (tall - 0.1) / n
    const pine = ['#d9a25c', '#c98f4a', '#e2b06c']
    c.as(MAT.wood, 0.1).soft(
      '#6b4322',
      0,
      tall / 2,
      0,
      r * 1.8,
      tall * 0.9,
      r * 1.8,
      0.02,
    )
    for (let k = 0; k < 4; k++) {
      const p = c.at(0, 0, 0, { y: (k * Math.PI) / 2 })
      const wood = p.as(MAT.wood, 0.25)
      for (let i = 0; i < n; i++)
        wood.soft(
          pine[(i + k) % 3],
          0,
          0.05 + each * (i + 0.5),
          r * 0.92,
          r * 1.86,
          each * 0.92,
          0.07,
          0.02,
          { z: 0.012 * wave(i * 7 + k * 3) },
        )
      wood.soft('#a86c34', r * 0.86, tall / 2, r * 0.86, 0.2, tall, 0.2, 0.03)
      wood.soft('#a86c34', 0, tall - 0.1, r * 0.95, r * 1.7, 0.17, 0.08, 0.02)
      wood.soft('#a86c34', 0, 0.11, r * 0.95, r * 1.7, 0.17, 0.08, 0.02)
      const long = Math.hypot(r * 1.6, tall * 0.72)
      wood.soft('#b87b3e', 0, tall / 2, r * 0.955, long, 0.15, 0.06, 0.02, {
        z: Math.atan2(tall * 0.72, r * 1.6) * (k % 2 ? 1 : -1),
      })
      if (partDetail() < 3)
        for (const x of [-0.74, 0.74])
          for (const y of [0.1, tall - 0.1])
            bolt(p, [r * x, y, r * 0.95 + 0.042], [0, 0, 1], 0.026)
    }
  })
/** The glass box. Its colours and its question mark are in the shader. */
export const boxShape = (fine: boolean) =>
  pair('box', fine, (c) =>
    c
      .as(MAT.glass, 1)
      .soft('#ffffff', 0, 0, 0, 1.25, 1.25, 1.25, fine ? 0.16 : 0.12),
  )
