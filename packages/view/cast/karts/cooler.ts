import { partDetail } from '../../geometry'
import { type Clay, limb, mix, type Rib, split, type Triple } from '../clay'
import { MAT } from '../mats'
import {
  bolt,
  bucket,
  chrome,
  lamp,
  licence,
  paint,
  pipe,
  rubber,
  steel,
  sticker,
  tailLamp,
  tray,
} from '../parts'
import type { Ride } from './kind'

const GRAPE = '#6a2be0'
const DEEP = '#4a1aa8'
const LID = '#f7f4ff'
const LILAC = '#b58bff'
const CORAL = '#ff5a3c'
const GOLD = '#ffd23c'
const INK = '#20253a'
const wave = Math.sin

/** Moulded plastic: smooth and a little soft. */
const cast = (c: Clay, gloss = 0.6) => c.as(MAT.plain, gloss)

const T5 = (1 + Math.sqrt(5)) / 2
const SPOTS: Triple[] = [-1, 1].flatMap((a) =>
  [-T5, T5].flatMap((b): Triple[] => [
    [0, a, b],
    [a, b, 0],
    [b, 0, a],
  ]),
)
const SIZE = Math.hypot(1, T5)

/**
 * A football: black patches with seams that run from each to the next. `h` is
 * half its width, for those that are wheels.
 */
export function football(c: Clay, r: number, h = r) {
  c.as(MAT.leather, 0.55).ball(
    (x, y, z) => {
      let most = 0
      const n = Math.hypot(x, y, z) || 1
      for (const [a, b, d] of SPOTS)
        most = Math.max(most, (a * x + b * y + d * z) / SIZE / n)
      return split('#fdfdfb', INK, (most - 0.931) * 26)
    },
    0,
    0,
    0,
    h,
    r,
    r,
    undefined,
    1.5,
  )
  if (partDetail() > 1) return
  const on = (p: Triple, k = 1.004): Triple => {
    const n = Math.hypot(...p)
    return [(p[0] / n) * h * k, (p[1] / n) * r * k, (p[2] / n) * r * k]
  }
  SPOTS.forEach((p, i) =>
    SPOTS.slice(i + 1).forEach((q) => {
      if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 2.1) return
      c.as(MAT.rubber, 0).skin(
        '#8f96a6',
        [0.3, 0.5, 0.7].map((k): Rib => [
          ...on([
            p[0] + (q[0] - p[0]) * k,
            p[1] + (q[1] - p[1]) * k,
            p[2] + (q[2] - p[2]) * k,
          ]),
          0.0045,
        ]),
        { steps: 3, sides: 4 },
      )
    }),
  )
}

/** A bottle for the side line, with a ribbed grip and a sport cap. */
function bottle(c: Clay, hue: string) {
  c.as(MAT.glass, 0.9, 0, 0.35).lathe(
    [hue, hue, hue, hue, hue, hue, hue, hue],
    0,
    0,
    0,
    [
      [0.07, 0],
      [0.08, 0.02],
      [0.08, 0.08],
      [0.07, 0.1],
      [0.07, 0.15],
      [0.08, 0.17],
      [0.076, 0.21],
      [0.045, 0.25],
    ],
  )
  cast(c).lathe('#ffffff', 0, 0.25, 0, [
    [0.05, 0],
    [0.05, 0.035],
    [0.034, 0.045],
    [0.026, 0.05],
  ])
  rubber(c).lathe(INK, 0, 0.29, 0, [
    [0.024, 0],
    [0.028, 0.03],
    [0.02, 0.05],
    [0, 0.054],
  ])
}

/** Sage: the drinks cooler from the side line, on match balls. */
export const cooler: Ride = {
  rail: [0.74, 0.58, -1.02, 1.04],
  wreath: [0, 0.56, 1.06, 0.18],
  wheels: { x: 0.7, front: 0.32, rear: 0.36, width: 0.36 },
  springs: { tone: CORAL, top: 0.48 },
  tire(c, r, w) {
    football(c, r, w * 0.56)
    steel(c, 0.85).disc('#c9d0dc', w * 0.56, 0, 0, r * 0.17, 0.05, 'x', 0.01)
    bolt(c, [w * 0.56 + 0.024, 0, 0], [1, 0, 0], 0.026)
  },
  jets: [0.3, 0.35, 1.22, '#b58bff'],
  wheel: '#ffffff',
  body(c) {
    const p = cast(c)
    tray(c, 1.0, -0.98, 1.0)
    p.soft(GRAPE, 0, 0.54, 0, 1.03, 0.45, 1.95, 0.1)
    p.soft('#ffffff', 0, 0.5, 0, 1.05, 0.055, 1.97, 0.02)
    // The front half of the lid stays shut, with a tray for cups on it.
    p.soft(LID, 0, 0.805, -0.73, 1.12, 0.12, 0.64, 0.045)
    p.soft('#e6defa', 0, 0.868, -0.73, 0.94, 0.014, 0.48, 0.006)
    p.soft(LID, 0, 0.8, 0.95, 1.12, 0.1, 0.18, 0.04)
    rubber(c).soft(INK, 0, 0.752, 0, 1.06, 0.02, 1.99, 0.008)
    c.both((q, s) => {
      const r = cast(q)
      r.soft(LID, 0.5, 0.8, 0.24, 0.13, 0.1, 1.4, 0.04)
      // Panels sunk into the sides, and handles that fold out of them.
      r.soft(DEEP, 0.512, 0.62, 0.0, 0.014, 0.14, 0.56, 0.005)
      steel(q, 0.85).skin(
        '#dfe5ee',
        [
          [0.53, 0.655, -0.2, 0.016],
          [0.575, 0.6, -0.18, 0.016],
          [0.585, 0.585, 0, 0.018],
          [0.575, 0.6, 0.18, 0.016],
          [0.53, 0.655, 0.2, 0.016],
        ],
        { steps: 14, sides: 8 },
      )
      for (const z of [-0.2, 0.2]) {
        r.soft(LILAC, 0.525, 0.655, z, 0.03, 0.07, 0.07, 0.01)
        bolt(q, [0.542, 0.655, z], [1, 0, 0], 0.012)
      }
      // Latches, front and back.
      for (const z of [-0.6, 0.72]) {
        r.soft(CORAL, 0.555, 0.735, z, 0.035, 0.13, 0.1, 0.012)
        r.soft('#d8402a', 0.572, 0.7, z, 0.018, 0.035, 0.08, 0.006)
      }
      sticker(
        c,
        'cake',
        (u, v) => [s * 0.519, 0.41 + v * 0.055, -0.0 - s * u * 0.22],
        { grid: [1, 1] },
      )
      lamp(q, 0.36, 0.62, -1.0, 0.07)
      tailLamp(q, 0.4, 0.62, 0.99, 0.055)
      pipe(
        q,
        [
          [0.2, 0.28, 0.84],
          [0.3, 0.27, 0.98],
          [0.3, 0.35, 1.12],
        ],
        0.048,
      )
      // A handle to pull it by, folded up in front.
      steel(q, 0.8).rod('#8d95a6', [0.2, 0.42, -0.98], [0.2, 0.52, -1.26], 0.02)
    })
    rubber(c).rod(INK, [-0.23, 0.52, -1.27], [0.23, 0.52, -1.27], 0.036)
    if (partDetail() < 2)
      for (let i = -4; i <= 4; i++)
        rubber(c).hoop(INK, i * 0.045, 0.52, -1.27, 0.037, 0.005, {
          z: Math.PI / 2,
        })
    bucket(c, '#ffffff', GRAPE, [0.86, 0.05, 0.41, 0.38], 0.18)
    // Ice, clear and wet, up to the brim, and bottles standing in it.
    rubber(c).soft('#cfeeff', 0, 0.76, 0.68, 0.84, 0.05, 0.36, 0.02)
    const cubes: [number, number, number, number][] = [
      [0.32, 0.86, 0.72, 0.17],
      [0.14, 0.87, 0.8, 0.15],
      [0.36, 0.84, 0.52, 0.14],
      [0.02, 0.85, 0.66, 0.15],
      [-0.23, 0.84, 0.8, 0.13],
      [-0.4, 0.84, 0.54, 0.14],
      [0.2, 0.84, 0.6, 0.13],
      [-0.06, 0.83, 0.83, 0.12],
      [0.24, 0.97, 0.75, 0.12],
    ]
    cubes.forEach(([x, y, z, w], i) =>
      c
        .as(MAT.glass, 1, 0, 0.35)
        .soft(
          mix('#c4eeff', '#ffffff', (i % 3) / 3),
          x,
          y,
          z,
          w,
          w,
          w,
          w * 0.16,
          { x: i * 1.3, y: i * 0.9, z: i * 0.7 },
        ),
    )
    bottle(c.at(-0.36, 0.78, 0.74, { z: 0.24, x: 0.25 }), '#ff5a3c')
    bottle(c.at(-0.15, 0.78, 0.7, { z: 0.05, x: 0.3 }), '#2fd06a')
    // Cups with stripes, one inside the other.
    for (const [x, z, k] of [
      [-0.3, -0.78, 3],
      [0.3, -0.72, 2],
    ])
      for (let i = 0; i < k; i++)
        cast(c, 0.4).lathe([CORAL, '#ffffff', CORAL], x, 0.87 + i * 0.035, z, [
          [0.052, 0],
          [0.06, 0.05],
          [0.068, 0.1],
          [0.074, 0.13],
        ])
    sticker(c, 'no9', (u, v) => [u * 0.13, 0.8765, -0.72 - v * 0.13], {
      grid: [1, 1],
    })
    // A tap at the back, always about to drip.
    p.soft('#ffffff', 0, 0.44, 1.0, 0.13, 0.12, 0.09, 0.025)
    p.rod('#ffffff', [0, 0.43, 1.03], [0, 0.35, 1.07], 0.026)
    p.soft(CORAL, 0, 0.525, 1.03, 0.075, 0.03, 0.11, 0.012, { x: -0.25 })
    sticker(c, 'paw', (u, v) => [u * 0.09, 0.66 + v * 0.09, 0.981], {
      grid: [1, 1],
      tone: LILAC,
    })
    chrome(c).ball('#bfe9ff', 0, 0.325, 1.075, 0.013, 0.02, 0.013)
    licence(c, 9, 0, 0.265, 1.12, 0.4)
  },
  parts(tub, moves) {
    // A corner flag, that whips at speed and droops at rest.
    const pole = limb(tub, 0.47, 0.84, 0.94, (c) => {
      cast(c).rod(GOLD, [0, 0, 0], [0, 0.98, 0], 0.02, 0.015)
      for (const y of [0.15, 0.35, 0.55])
        cast(c).rod('#ffffff', [0, y, 0], [0, y + 0.09, 0], 0.0205, 0.0195)
      cast(c).ball(GOLD, 0, 0.99, 0, 0.026)
      rubber(c).disc(INK, 0, 0.01, 0, 0.045, 0.03, 'y', 0.008)
    })
    const cloth = (from: number, to: number) => (c: Clay) =>
      c.as(MAT.cloth, 0.2, 0, 0.2).skin(
        CORAL,
        [
          [0, 0, 0, 0.14 * (1 - from), 0.006],
          [0.01, 0, 0.1, 0.14 * (1 - (from + to) / 2), 0.006],
          [0, 0, 0.2, 0.14 * (1 - to), 0.006],
        ],
        { across: [0, 1, 0], steps: 5, sides: 8 },
      )
    const flag = limb(pole, 0, 0.82, 0, cloth(0, 0.45))
    const tail = limb(flag, 0, 0, 0.19, cloth(0.43, 1))
    moves.push(({ t, pace, lag, turn, air, bump = 0 }) => {
      pole.rotation.x = 0.1 + pace * 0.16 + 0.05 * wave(t * 9) + bump * 0.2
      pole.rotation.z = (turn - lag) * 0.5 - 0.08
      const rest = 0.9 * (1 - Math.min(1, pace * 2 + air))
      flag.rotation.y = 0.3 * wave(t * (6 + 8 * pace)) + rest
      flag.rotation.x = rest * 0.8
      tail.rotation.y = 0.5 * wave(t * (6 + 8 * pace) - 1.4) + rest * 0.6
    })
  },
}
