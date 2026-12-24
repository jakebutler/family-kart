import { partDetail } from '../../geometry'
import { type Rib, split } from '../clay'
import { MAT } from '../mats'
import {
  bar,
  bolt,
  bucket,
  chrome,
  dash,
  GAP,
  hullOf,
  hullSticker,
  lamp,
  licence,
  lip,
  lit,
  onHull,
  paint,
  rim,
  rubber,
  seam,
  shell,
  split2,
  steel,
  sticker,
  tailLamp,
  tray,
  tyre,
} from '../parts'
import type { Ride } from './kind'

const BLUE = '#1f6df0'
const NAVY = '#123a86'
const CYAN = '#3ee6ff'
const WHITE = '#fbfdff'
const CARBON = '#1b1f2e'

const dart = hullOf(
  [
    [0.42, -1.36, 0, 0],
    [0.425, -1.32, 0.03, 0.02],
    [0.44, -1.16, 0.11, 0.07],
    [0.48, -0.8, 0.24, 0.13],
    [0.53, -0.35, 0.39, 0.19],
    [0.55, 0.1, 0.43, 0.22],
    [0.54, 0.6, 0.34, 0.2],
    [0.53, 0.94, 0.2, 0.13],
    [0.53, 1.02, 0.13, 0.09],
  ],
  2.3,
)
/** Where the middle of the right engine is. */
const [X, Y] = [0.53, 0.6]
const TURN = { x: Math.PI / 2 }

/** Skye: two jet engines and a dart of a nose. */
export const jet: Ride = {
  rail: [0.64, 0.46, -0.9, 0.5],
  wreath: [0, 0.72, 1.02, 0.13],
  wheels: { x: 0.69, front: 0.28, rear: 0.31, width: 0.33 },
  springs: { tone: CYAN, top: 0.54 },
  tire(c, r, w) {
    tyre(c, r, w, r * 0.62, { tread: 'chevron' })
    rim(c, {
      r: r * 0.62,
      h: w / 2,
      tone: WHITE,
      lip: '#bfeaff',
      spokes: 3,
      fat: 0.55,
      cap: CYAN,
    })
  },
  jets: [X, Y, 1.08, '#00dcff'],
  body(c) {
    const p = paint(c, 0.6)
    tray(c, 0.92, -0.85, 0.95)
    shell(
      p,
      (_u, a, x, y, z) => {
        if (z < -1.0) return split(BLUE, WHITE, (-1.05 - z) * 30)
        if (y < 0.46) return split(NAVY, BLUE, (y - 0.43) * 30)
        // Two lines that meet at the nose.
        const v = Math.abs(Math.abs(x) - (z + 1.15) * 0.19 - 0.02)
        const top = Math.sin(a) > 0.1 && z < 0.7
        return split(BLUE, WHITE, top ? (0.018 - v) * 60 : -1)
      },
      dart,
      26,
      22,
    )
    for (const z of [-1.0, -0.6, 0.62]) seam(c, dart, z, -0.1, Math.PI + 0.1)
    for (const a of [0.5, Math.PI - 0.5]) split2(c, dart, a, -0.6, 0.62)
    lip(c, WHITE, CYAN, [0.775, 0.08, 0.36, 0.34], 0.04)
    bucket(c, NAVY, CYAN, [0.84, 0.07, 0.37, 0.36], 0.2)
    dash(c, 0.84, -0.54, CARBON)
    // The windscreen, in a frame.
    const s = c.at(0, 0.7, -0.6, { x: -0.62 })
    s.as(MAT.glass, 1, 0, 0.2).dome('#a9ecff', 0, 0, 0, 0.31, 0.27, 0.13, 0)
    chrome(s.at(0, 0, 0, {}, [0.31, 1, 0.13])).hoop(
      '#e8edf5',
      0,
      0,
      0,
      1,
      0.014,
    )
    hullSticker(c, dart, 'no1', -0.78, Math.PI / 2, 0.24, 1.1)
    // Rivets in rows, as on a plane.
    if (partDetail() < 2)
      for (const z of [-0.94, -0.55, 0.68])
        for (let i = 0; i < 9; i++) {
          const u = (z + 1.36) / 2.38
          const [x, y] = onHull(dart, u, 0.2 + (i / 8) * 2.74, 0.002)
          steel(c, 0.8).ball('#cfe0ff', x, y, z, 0.007)
        }
    c.both((q, side) => {
      const r = paint(q, 0.6)
      // The cowl, with a bright lip in front.
      r.lathe(
        [BLUE, BLUE, BLUE, WHITE, WHITE, BLUE],
        X,
        Y,
        0.45,
        [
          [0.215, -0.42],
          [0.236, -0.36],
          [0.256, -0.1],
          [0.256, 0.06],
          [0.252, 0.14],
          [0.236, 0.32],
          [0.222, 0.4],
        ],
        TURN,
        30,
      )
      chrome(q).lathe(
        '#eaf2ff',
        X,
        Y,
        0.45,
        [
          [0.17, -0.38],
          [0.182, -0.455],
          [0.2, -0.468],
          [0.216, -0.45],
          [0.218, -0.41],
        ],
        TURN,
        30,
      )
      // A fan, a cone, and the dark behind.
      q.as(MAT.rubber, 0).disc('#0b1020', X, Y, 0.12, 0.19, 0.02, 'z')
      if (partDetail() < 3)
        for (let i = 0; i < 12; i++)
          steel(q, 0.7)
            .at(X, Y, 0.07, { z: (i / 12) * Math.PI * 2 })
            .at(0, 0, 0, { y: 0.6 })
            .skin(
              '#aebccf',
              [
                [0, 0.04, 0, 0.018, 0.004],
                [0, 0.11, 0, 0.034, 0.004],
                [0, 0.18, 0, 0.044, 0.003],
              ],
              { steps: 3, sides: 6 },
            )
      paint(q, 0).lathe(
        [WHITE, CYAN, WHITE],
        X,
        Y,
        0.08,
        [
          [0.06, 0.02],
          [0.045, -0.05],
          [0.022, -0.09],
          [0, -0.1],
        ],
        TURN,
      )
      // Petals of the nozzle, blue from heat, round a ring that glows.
      const n = [16, 14, 10, 8, 6][partDetail()]
      for (let i = 0; i < n; i++)
        q.as(MAT.metal, 0.75, 0, 0.9)
          .at(X, Y, 0.84, { z: (i / n) * Math.PI * 2 })
          .skin(
            '#8f9bb0',
            [
              [0, 0.226, 0, (0.226 * 3.3) / n, 0.008],
              [0, 0.215, 0.1, (0.215 * 3.3) / n, 0.008],
              [0, 0.176, 0.22, (0.176 * 3.0) / n, 0.007],
            ],
            { steps: 4, sides: 6, across: [1, 0, 0], square: 4 },
          )
      q.as(MAT.rubber, 0).disc('#0b1020', X, Y, 0.9, 0.2, 0.02, 'z')
      lit(q, 0.32, 'always').hoop(CYAN, X, Y, 0.93, 0.13, 0.016, TURN)
      lit(q, 0.5, 'always').ball('#dffbff', X, Y, 0.92, 0.055, 0.055, 0.05)
      // It hangs on a pylon.
      r.skin(
        NAVY,
        [
          [0.26, 0.55, 0.4, 0.24, 0.05],
          [0.4, 0.58, 0.42, 0.2, 0.04],
        ],
        { across: [0, 0, 1], steps: 3, sides: 12 },
      )
      for (const a of [0.6, 1.57, 2.5]) {
        const [ca, sa] = [Math.cos(a), Math.sin(a)]
        bolt(q, [X + ca * 0.254, Y + sa * 0.254, 0.53], [ca, sa, 0], 0.011)
      }
      sticker(c, 'wing', (u, v) => {
        const a = 0.35 + v * 0.26
        return [
          side * (X + Math.cos(a) * 0.258),
          Y + Math.sin(a) * 0.258,
          0.42 - side * u * 0.2,
        ]
      })
      // A swept fin on each engine, and a small wing in front.
      r.at(0.6, 0.82, 0.62, { z: -0.42 }).skin(
        (u) => split(BLUE, WHITE, (0.09 - Math.abs(u - 0.55)) * 26),
        [
          [0, -0.02, 0, 0.27, 0.036],
          [0, 0.18, 0.16, 0.2, 0.026],
          [0, 0.36, 0.32, 0.12, 0.016],
          [0, 0.4, 0.36, 0.06, 0.008],
        ],
        { across: [0, 0, 1], steps: 8, sides: 14 },
      )
      tailLamp(q, 0.768, 1.16, 1.0, 0.026)
      r.at(0.22, 0.44, -0.86, { z: -1.45 }).skin(
        (u) => split(WHITE, CYAN, (u - 0.72) * 24),
        [
          [0, 0, 0, 0.19, 0.026],
          [0, 0.4, 0.14, 0.11, 0.016],
          [0, 0.54, 0.2, 0.05, 0.008],
        ] as Rib[],
        { across: [0, 0, 1], sides: 12, steps: 7 },
      )
      lamp(q, 0.13, 0.5, -1.0, 0.045, { x: 0.25, y: -0.16 })
    })
    // A dark mouth under the tail, with a lamp in it.
    rubber(c).ball(GAP, 0, 0.53, 1.02, 0.12, 0.085, 0.02)
    tailLamp(c, 0, 0.53, 1.035, 0.07, {}, [1.2, 0.8])
    bar(
      c,
      '#c9d0dc',
      [
        [-0.34, 0.33, 0.9],
        [-0.3, 0.33, 1.06],
        [0.3, 0.33, 1.06],
        [0.34, 0.33, 0.9],
      ],
      0.024,
    )
    licence(c, 1, 0, 0.335, 1.095, 0.36)
  },
}
