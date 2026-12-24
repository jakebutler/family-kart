import { type Rib, split } from '../clay'
import { MAT } from '../mats'
import {
  bar,
  bolt,
  bucket,
  chrome,
  dash,
  engine,
  GAP,
  hullOf,
  hullSticker,
  lamp,
  licence,
  lip,
  louvres,
  mirror,
  onHull,
  paint,
  pipe,
  rim,
  rubber,
  seam,
  shell,
  split2,
  steel,
  sticker,
  striped,
  tailLamp,
  tray,
  tyre,
} from '../parts'
import type { Ride } from './kind'

const RED = '#e3211a'
const MAROON = '#8d1210'
const CREAM = '#fff4e2'
const GOLD = '#ffb524'
const CARBON = '#1b1f2e'

const nose = hullOf(
  [
    [0.33, -1.3, 0.04, 0.03],
    [0.35, -1.24, 0.11, 0.065],
    [0.38, -1.08, 0.17, 0.1],
    [0.45, -0.8, 0.23, 0.15],
    [0.52, -0.45, 0.36, 0.2],
    [0.55, 0, 0.45, 0.24],
    [0.55, 0.45, 0.43, 0.24],
    [0.54, 0.66, 0.36, 0.22],
    [0.54, 0.74, 0.3, 0.19],
  ],
  2.7,
)
/** A side pod, on the right. */
const POD: Rib[] = [
  [0.54, 0.47, -0.4, 0.1, 0.12],
  [0.57, 0.48, -0.2, 0.165, 0.165],
  [0.57, 0.48, 0.2, 0.17, 0.17],
  [0.5, 0.45, 0.56, 0.12, 0.12],
  [0.44, 0.43, 0.68, 0.05, 0.07],
]

/** Blaze: a comet with a long nose, side pods, an open engine and two wings. */
export const comet: Ride = {
  rail: [0.7, 0.49, -0.6, 0.72],
  wreath: [0, 0.62, 1.2, 0.12],
  wheels: { x: 0.72, front: 0.3, rear: 0.37, width: 0.38 },
  springs: { tone: GOLD, top: 0.56 },
  tire(c, r, w) {
    tyre(c, r, w, r * 0.64)
    rim(c, {
      r: r * 0.64,
      h: w / 2,
      tone: GOLD,
      lip: '#ffd98a',
      spokes: 5,
      twin: true,
      cap: RED,
    })
  },
  jets: [0.2, 0.47, 1.16, '#ff7427'],
  motor: {
    at: [0, 0.52, 0.88],
    draw(c) {
      engine(c, RED, 0.42)
      // Trumpets that breathe in, in a row.
      for (const x of [-0.12, 0, 0.12])
        chrome(c).lathe('#f2f5fa', x, 0.1, -0.02, [
          [0.03, 0],
          [0.03, 0.06],
          [0.052, 0.1],
          [0.046, 0.102],
          [0.024, 0.06],
        ])
    },
  },
  body(c) {
    const p = paint(c, 0.75)
    tray(c, 0.98, -0.95, 1.02)
    shell(p, striped(RED, CREAM, 0.1, MAROON, 0.36), nose, 26, 20)
    seam(c, nose, -0.98, -0.2, Math.PI + 0.2)
    seam(c, nose, -0.52, -0.2, Math.PI + 0.2)
    for (const a of [0.55, Math.PI - 0.55]) split2(c, nose, a, -0.52, 0.7)
    // Behind the seat the cover ends, and the engine stands in the open.
    rubber(c).soft(CARBON, 0, 0.55, 0.735, 0.56, 0.34, 0.03, 0.05)
    lip(c, CARBON, GOLD, [0.795, 0.08, 0.38, 0.36])
    bucket(c, CARBON, GOLD, [0.86, 0.07, 0.4, 0.38], 0.2)
    dash(c, 0.86, -0.56, CARBON)
    // The front wing: two blades between two plates.
    const flap = (z: number, y: number, w: number, tip: number, tone: string) =>
      p.at(0, y, z, { x: tip }).skin(
        (u) => split(tone, CREAM, (Math.abs(u - 0.5) - 0.4) * 30),
        [-0.8, -0.4, 0, 0.4, 0.8].map((x): Rib => [
          x,
          Math.abs(x) * 0.03,
          Math.abs(x) * 0.07,
          w,
          0.014,
        ]),
        { across: [0, 0, 1], steps: 10, sides: 10, square: 2.4 },
      )
    flap(-1.24, 0.25, 0.12, -0.06, RED)
    flap(-1.1, 0.32, 0.075, -0.3, GOLD)
    for (const x of [-0.12, 0.12])
      c.as(MAT.plain, 0.4).soft(CARBON, x, 0.3, -1.16, 0.016, 0.12, 0.2, 0.006)
    hullSticker(c, nose, 'no0', -0.76, Math.PI / 2, 0.3, 1.3)
    c.both((q, s) => {
      const r = paint(q, 0.75)
      r.at(0.8, 0.31, -1.14).soft(RED, 0, 0, 0, 0.022, 0.19, 0.36, 0.01)
      sticker(c, 'flag', (u, v) => [
        s * 0.813,
        0.31 + v * 0.055,
        -1.14 - s * u * 0.13,
      ])
      // Side pods, open in front, with a dark mouth and a mesh.
      r.skin((_u, _a, _x, y) => split(MAROON, RED, (y - 0.38) * 30), POD, {
        square: 3,
        sides: 20,
        steps: 12,
      })
      q.as(MAT.rubber, 0).soft(GAP, 0.545, 0.48, -0.395, 0.17, 0.19, 0.02, 0.04)
      for (const y of [-0.05, 0, 0.05])
        steel(q, 0.7).soft(
          '#8d95a6',
          0.545,
          0.48 + y,
          -0.405,
          0.16,
          0.012,
          0.03,
          0.004,
        )
      louvres(q, 0.57, 0.647, 0.0, 0.16, 4, 0.055, { x: 0.04 })
      const side = {
        ribs: POD.map(([a, b, d, e, g]): Rib => [a * s, b, d, e, g]),
        square: 3,
      }
      hullSticker(c, side, 'chomp', 0.02, 0.1, 0.5, 0.75, s as 1 | -1)
      // Posts, plates and lamps of the wing behind.
      steel(q, 0.7).skin(
        CARBON,
        [
          [0.3, 0.5, 0.9, 0.05, 0.014],
          [0.32, 0.7, 0.98, 0.055, 0.014],
          [0.34, 0.88, 1.1, 0.06, 0.014],
        ],
        { across: [0, 0, 1], sides: 8, steps: 6 },
      )
      r.at(0.88, 0.9, 1.1).skin(
        (u) => split(GOLD, RED, (u - 0.62) * 20),
        [
          [0, -0.16, 0.0, 0.13, 0.013],
          [0, -0.02, 0.0, 0.2, 0.014],
          [0, 0.15, 0.04, 0.2, 0.013],
        ],
        { across: [0, 0, 1], sides: 14, steps: 6, square: 5 },
      )
      for (const [y, z] of [
        [0.84, 0.98],
        [0.84, 1.22],
        [0.99, 1.02],
        [0.99, 1.24],
      ])
        bolt(q, [0.892, y, z], [1, 0, 0], 0.012)
      pipe(
        q,
        [
          [0.16, 0.5, 0.78],
          [0.3, 0.42, 0.86],
          [0.24, 0.42, 1.0],
          [0.2, 0.47, 1.08],
        ],
        0.056,
      )
      tailLamp(q, 0.44, 0.52, 1.02, 0.056)
      steel(q, 0.6).rod('#7f889a', [0.3, 0.44, 0.9], [0.44, 0.52, 1.0], 0.02)
      lamp(q, 0.15, 0.45, -1.1, 0.052, { x: 0.12, y: -0.1 })
      mirror(q, [0.36, 0.74, -0.34], [0.52, 0.88, -0.36], RED)
    })
    // Two blades of the wing, and a lip that holds the air.
    const blade = (y: number, z: number, w: number, tip: number, h: number) =>
      p.at(0, y, z, { x: tip }).skin(
        (u) => split(RED, CREAM, (Math.abs(u - 0.5) - 0.36) * 30),
        [-0.88, 0, 0.88].map((x): Rib => [x, 0, 0, w, h]),
        { across: [0, 0, 1], steps: 8, sides: 14 },
      )
    blade(0.9, 1.06, 0.16, -0.14, 0.022)
    blade(1.0, 1.24, 0.085, -0.5, 0.015)
    rubber(c).soft(CARBON, 0, 1.045, 1.305, 1.74, 0.03, 0.012, 0.005)
    sticker(c, 'turbo', (u, v) => [
      u * 0.34,
      0.93 + v * 0.0115 * -1,
      1.06 - v * 0.085,
    ])
    bar(
      c,
      '#c9d0dc',
      [
        [-0.4, 0.34, 1.0],
        [-0.36, 0.34, 1.14],
        [0.36, 0.34, 1.14],
        [0.4, 0.34, 1.0],
      ],
      0.026,
    )
    licence(c, 0, 0, 0.345, 1.175, 0.36)
    // Pins that hold the bonnet.
    for (const a of [0.9, Math.PI - 0.9]) {
      const at = onHull(nose, 0.42, a, 0.004)
      bolt(c, at, [Math.cos(a) * 0.5, 1, 0], 0.014)
    }
  },
}
