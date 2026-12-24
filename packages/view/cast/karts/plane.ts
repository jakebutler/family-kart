import { partDetail } from '../../geometry'
import { limb, type Rib, split } from '../clay'
import { MAT } from '../mats'
import {
  bar,
  bolt,
  bucket,
  chrome,
  dash,
  hullOf,
  hullSticker,
  lamp,
  licence,
  lip,
  onHull,
  paint,
  pipe,
  rim,
  rubber,
  seam,
  shell,
  steel,
  sticker,
  tailLamp,
  tray,
  tyre,
} from '../parts'
import type { Ride } from './kind'

const SKY = '#35a5e6'
const NAVY = '#1d5f9c'
const WHITE = '#fbfdff'
const CORAL = '#ff5a3c'
const GOLD = '#ffc53a'
const TAN = '#7b4a2b'
const TAU = Math.PI * 2

const body = hullOf(
  [
    [0.56, -1.1, 0.29, 0.26],
    [0.56, -1.06, 0.35, 0.31],
    [0.56, -0.9, 0.385, 0.325],
    [0.56, -0.5, 0.42, 0.31],
    [0.55, 0.1, 0.44, 0.28],
    [0.56, 0.55, 0.34, 0.24],
    [0.6, 0.92, 0.19, 0.165],
    [0.655, 1.2, 0.1, 0.105],
    [0.68, 1.34, 0.045, 0.06],
  ],
  2.3,
)

/** Gil: a small plane that mostly stays down. */
export const plane: Ride = {
  rail: [0.66, 0.46, -0.9, 0.7],
  wreath: [0, 0.94, 1.33, 0.12],
  wheels: { x: 0.68, front: 0.3, rear: 0.32, width: 0.3 },
  springs: { tone: GOLD, top: 0.5 },
  tire(c, r, w) {
    tyre(c, r, w, r * 0.62)
    rim(c, {
      r: r * 0.62,
      h: w / 2,
      tone: CORAL,
      lip: '#ffd98a',
      spokes: 4,
      fat: 0.5,
      cap: WHITE,
    })
  },
  jets: [0.34, 0.35, 0.98, '#8fe8ff'],
  motor: {
    at: [0, 0.56, -1.08],
    draw(c) {
      // Seven cylinders in a ring, each with its fins and a rod.
      const n = partDetail() > 3 ? 0 : 7
      for (let i = 0; i < n; i++) {
        const p = c.at(0, 0, 0, { z: (i / n) * TAU })
        steel(p, 0.5).rod('#59617a', [0, 0.1, 0], [0, 0.33, 0], 0.056)
        const fins = [5, 4, 3, 2, 0][partDetail()]
        for (let k = 0; k < fins; k++)
          steel(p, 0.55).disc(
            '#aab3c4',
            0,
            0.2 + (k * 0.11) / Math.max(1, fins - 1),
            0,
            0.076,
            0.012,
            'y',
            0.004,
          )
        paint(p, 0).soft(CORAL, 0, 0.345, 0, 0.1, 0.03, 0.11, 0.012)
        chrome(p).rod(
          '#e8edf5',
          [0.045, 0.08, -0.07],
          [0.03, 0.34, -0.05],
          0.01,
        )
      }
      steel(c, 0.7).lathe(
        '#7f889f',
        0,
        0,
        0,
        [
          [0.15, 0.05],
          [0.16, -0.02],
          [0.12, -0.08],
          [0.05, -0.1],
          [0, -0.1],
        ],
        { x: Math.PI / 2 },
      )
    },
  },
  body(c) {
    const p = paint(c, 0.4)
    tray(c, 0.92, -0.9, 0.86)
    shell(
      p,
      (_u, _a, _x, y, z) => {
        if (z < -0.98) return split(SKY, GOLD, (-0.99 - z) * 40)
        const flash = 0.055 - Math.abs(y - 0.565 - 0.09 * Math.max(0, z))
        return y < 0.44
          ? split(NAVY, SKY, (y - 0.42) * 30)
          : split(SKY, WHITE, flash * 30)
      },
      body,
      28,
      20,
    )
    for (const z of [-0.86, -0.5, 0.52, 0.86])
      seam(c, body, z, -0.6, Math.PI + 0.6)
    // Rivets beside each seam.
    if (partDetail() < 2)
      for (const z of [-0.82, -0.54, 0.56, 0.82])
        for (let i = 0; i < 11; i++) {
          const [x, y] = onHull(body, (z + 1.1) / 2.44, -0.3 + i * 0.374, 0.002)
          steel(c, 0.8).ball('#dff1ff', x, y, z, 0.007)
        }
    lip(c, TAN, GOLD, [0.805, 0.08, 0.38, 0.36], 0.05)
    bucket(c, TAN, GOLD, [0.86, 0.06, 0.4, 0.37], 0.18)
    dash(c, 0.87, -0.54, TAN)
    // A small screen in a frame.
    const s = c.at(0, 0.8, -0.56, { x: -0.42 })
    s.as(MAT.glass, 1, 0, 0.15).dome('#c4f1ff', 0, 0, 0, 0.27, 0.22, 0.1, 0)
    steel(s.at(0, 0, 0, {}, [0.27, 1, 0.1]), 0.8).hoop(
      '#e8edf5',
      0,
      0,
      0,
      1,
      0.012,
    )
    hullSticker(c, body, 'no8', 0.7, 0.35, 0.17, 0.62)
    hullSticker(c, body, 'no8', 0.7, 0.35, 0.17, 0.62, -1)
    c.both((q, side) => {
      const r = paint(q, 0.4)
      // Stub wings with ribs under the cloth, struts and wires.
      const wing: Rib[] = [
        [0.3, 0.66, -0.46, 0.3, 0.055],
        [0.7, 0.72, -0.46, 0.285, 0.048],
        [1.02, 0.77, -0.44, 0.25, 0.038],
        [1.12, 0.785, -0.42, 0.17, 0.026],
        [1.15, 0.79, -0.41, 0.07, 0.012],
      ]
      r.skin(
        (u) => {
          const rib = Math.abs(((((u * 9) % 1) + 1) % 1) - 0.5)
          return u > 0.66
            ? split(WHITE, CORAL, (u - 0.7) * 30)
            : split(WHITE, '#dfe9f4', (rib - 0.44) * 20)
        },
        wing,
        { across: [0, 0, 1], steps: 22, sides: 18 },
      )
      // The aileron's hinge.
      q.as(MAT.rubber, 0).rod(
        NAVY,
        [0.66, 0.757, -0.29],
        [1.0, 0.8, -0.29],
        0.004,
      )
      sticker(
        c,
        'star',
        (u, v) => [
          side * 0.62 + u * 0.1,
          0.765 + side * u * 0.0145,
          -0.46 - v * 0.1,
        ],
        { grid: [3, 3] },
      )
      tailLamp(q, 1.13, 0.79, -0.36, 0.02)
      steel(q, 0.8).rod(
        '#c9d0dc',
        [0.42, 0.42, -0.4],
        [0.86, 0.7, -0.46],
        0.015,
      )
      steel(q, 0.8).rod(
        '#c9d0dc',
        [0.42, 0.42, -0.4],
        [0.62, 0.68, -0.6],
        0.012,
      )
      // The tailplane, with an elevator behind its hinge.
      r.skin(
        (u) => split(WHITE, CORAL, (u - 0.66) * 30),
        [
          [0, 0.7, 1.16, 0.19, 0.03],
          [0.36, 0.72, 1.19, 0.165, 0.024],
          [0.54, 0.735, 1.22, 0.11, 0.018],
          [0.6, 0.74, 1.24, 0.04, 0.01],
        ],
        { across: [0, 0, 1], steps: 10, sides: 14 },
      )
      q.as(MAT.rubber, 0).rod(
        NAVY,
        [0.06, 0.728, 1.26],
        [0.52, 0.752, 1.27],
        0.004,
      )
      pipe(
        q,
        [
          [0.3, 0.42, -0.9],
          [0.42, 0.34, -0.5],
          [0.4, 0.31, 0.3],
          [0.36, 0.33, 0.7],
          [0.34, 0.35, 0.86],
        ],
        0.045,
      )
      lamp(q, 0.52, 0.71, -0.76, 0.05)
      hullSticker(c, body, 'fish', 0.24, -0.16, 0.5, 0.36, side as 1 | -1)
    })
    // The fin, with a rudder.
    p.skin(
      (u) => split(WHITE, CORAL, (u - 0.6) * 30),
      [
        [0, 0.72, 1.1, 0.2, 0.03],
        [0, 0.9, 1.19, 0.165, 0.024],
        [0, 1.04, 1.27, 0.11, 0.018],
        [0, 1.1, 1.31, 0.04, 0.01],
      ],
      { across: [0, 0, 1], steps: 10, sides: 14 },
    )
    for (const s of [-1, 1])
      sticker(
        c,
        'star',
        (u, v) => [s * 0.027, 0.9 + v * 0.07, 1.18 - s * u * 0.07],
        { grid: [1, 1] },
      )
    c.as(MAT.rubber, 0).rod(NAVY, [0, 0.76, 1.24], [0, 1.06, 1.33], 0.004)
    tailLamp(c, 0, 0.68, 1.35, 0.042)
    c.both((q) => {
      steel(q, 0.7).rod('#7f889a', [0.32, 0.36, 0.72], [0.42, 0.44, 0.9], 0.018)
      tailLamp(q, 0.42, 0.45, 0.92, 0.05)
    })
    bar(
      c,
      '#c9d0dc',
      [
        [-0.4, 0.31, 0.8],
        [-0.36, 0.29, 0.94],
        [0.36, 0.29, 0.94],
        [0.4, 0.31, 0.8],
      ],
      0.024,
    )
    licence(c, 8, 0, 0.29, 0.975, 0.38)
    rubber(c).ball('#1a1d2e', 0, 0.5, 1.02, 0.06, 0.05, 0.03)
  },
  parts(tub, moves) {
    const screw = limb(tub, 0, 0.56, -1.22, (c) => {
      paint(c, 0.3).lathe(
        [CORAL, CORAL, CORAL, WHITE, WHITE],
        0,
        0,
        0,
        [
          [0.13, -0.08],
          [0.132, -0.04],
          [0.115, 0.04],
          [0.075, 0.12],
          [0, 0.19],
        ],
        { x: -Math.PI / 2 },
      )
      for (const k of [0, 1, 2]) {
        const p = c.at(0, 0, 0, { z: (k / 3) * TAU }).at(0, 0, 0, { y: 0.4 })
        p.as(MAT.wood, 0.85).skin(
          (u) => split('#8a5630', GOLD, (u - 0.82) * 30),
          [
            [0, 0.06, 0, 0.04, 0.03],
            [0, 0.18, 0, 0.066, 0.022],
            [0, 0.32, 0, 0.086, 0.016],
            [0, 0.46, 0, 0.07, 0.011],
            [0, 0.52, 0, 0.03, 0.006],
          ],
          { steps: 9, sides: 12 },
        )
        bolt(
          c,
          [Math.sin(k * 2.1 + 1) * 0.07, Math.cos(k * 2.1 + 1) * 0.07, -0.115],
          [0, 0, -1],
          0.012,
        )
      }
    })
    moves.push(({ t, pace, boost, joy }) => {
      // Turns seen on a screen must not look like standing still.
      screw.rotation.z = t * (pace > 0.02 ? 22 : 5) + boost + joy
    })
  },
}
