import { partDetail } from '../../geometry'
import { limb, type Rib, split, type Triple } from '../clay'
import { MAT } from '../mats'
import {
  bar,
  bolt,
  bucket,
  chrome,
  grille,
  hide,
  hullOf,
  hullSticker,
  label,
  lamp,
  licence,
  line,
  lit,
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
  tray,
  tyre,
} from '../parts'
import type { Ride } from './kind'

const PINK = '#ff6fa8'
const WHITE = '#fff8fa'
const CARBON = '#1b1f2e'
const wave = Math.sin

const tub = hullOf(
  [
    [0.46, -1.3, 0.46, 0.12],
    [0.47, -1.27, 0.53, 0.155],
    [0.49, -1.16, 0.585, 0.19],
    [0.5, -0.6, 0.62, 0.2],
    [0.5, 0.2, 0.64, 0.2],
    [0.5, 0.9, 0.62, 0.2],
    [0.49, 1.17, 0.565, 0.18],
    [0.48, 1.23, 0.51, 0.15],
  ],
  4.4,
)
/** The tail fin on the right: it rises and leans out. */
const FIN: Rib[] = [
  [0.55, 0.62, -0.15, 0.055, 0.05],
  [0.56, 0.66, 0.35, 0.066, 0.09],
  [0.58, 0.75, 0.8, 0.062, 0.17],
  [0.605, 0.85, 1.12, 0.05, 0.25],
  [0.62, 0.92, 1.33, 0.03, 0.2],
  [0.625, 0.97, 1.4, 0.012, 0.1],
]

/** Jojo: a long pink convertible that has given up on one side. */
export const boat: Ride = {
  rail: [0.62, 0.69, -1.26, 0.9],
  wreath: [0, 0.6, 1.27, 0.17],
  wheels: { x: 0.74, front: 0.3, rear: 0.32, width: 0.3 },
  springs: { tone: PINK, top: 0.5 },
  tire(c, r, w) {
    tyre(c, r, w, r * 0.6, { wall: '#fffaf2' })
    rim(c, {
      r: r * 0.6,
      h: w / 2,
      tone: '#e9eef6',
      spokes: 14,
      fat: 0.09,
      cap: PINK,
      metal: true,
    })
    // A dish of chrome in the middle of all those wires.
    chrome(c).lathe(
      '#f2f6fc',
      w * 0.38,
      0,
      0,
      [
        [r * 0.3, 0],
        [r * 0.28, 0.03],
        [r * 0.18, 0.05],
        [r * 0.15, 0.05],
      ],
      { z: -Math.PI / 2 },
    )
  },
  jets: [0.36, 0.31, 1.34, '#ff7ab0'],
  sag: [-0.12, 0.105],
  wheel: '#ffffff',
  body(c) {
    const p = paint(c, 0.8)
    const bright = chrome(c)
    tray(c, 1.16, -1.1, 1.12)
    shell(p, PINK, tub, 28, 16)
    seam(c, tub, -0.55, -0.35, Math.PI + 0.35)
    for (const a of [0.42, Math.PI - 0.42]) split2(c, tub, a, -1.12, -0.55)
    // The boot's lid.
    line(c.as(MAT.rubber, 0), (k): Triple => [-0.42 + k * 0.84, 0.703, 0.86])
    c.both((q) => {
      line(q.as(MAT.rubber, 0), (k): Triple => [0.42, 0.7, 0.86 + k * 0.33])
      const r = paint(q, 0.8)
      // A white flash along the side, edged in chrome.
      for (const [dy, tone, w, d] of [
        [0, WHITE, 0.052, 0.009],
        [0.06, '#eef2f8', 0.008, 0.014],
        [-0.06, '#eef2f8', 0.008, 0.014],
      ] as [number, string, number, number][])
        (dy ? chrome(q) : r).skin(
          tone,
          [-1.05, -0.5, 0.1, 0.7, 1.12].map((z, i): Rib => {
            const [x] = onHull(tub, (z + 1.3) / 2.53, 0)
            const thin = [0.35, 0.7, 1, 1.25, 1.4][i]
            return [x + 0.001, 0.52 + dy * thin, z, w * (dy ? 1 : thin), d]
          }),
          { steps: 12, sides: 8, across: [0, 1, 0] },
        )
      // Door, handle and hinge.
      for (const z of [-0.42, 0.36])
        line(
          q.as(MAT.rubber, 0),
          (k) => onHull(tub, (z + 1.3) / 2.53, -0.5 + k * 1.3, 0.001),
          0.005,
        )
      chrome(q).soft('#eef2f8', 0.652, 0.62, 0.24, 0.022, 0.024, 0.13, 0.008)
      // The fins, with a rocket for a lamp in each.
      r.skin((_u, a) => split(PINK, '#ff9cc4', (wave(a) - 0.9) * 9), FIN, {
        steps: 18,
        sides: 18,
      })
      chrome(q).skin(
        '#eef2f8',
        FIN.map(([x, y, z, , h = 0]): Rib => [x, y + h * 0.97, z, 0.013]),
        { steps: 14, sides: 6 },
      )
      const rocket = q.at(0.605, 0.76, 1.24)
      chrome(rocket).lathe(
        '#f2f6fc',
        0,
        0,
        0,
        [
          [0.05, -0.1],
          [0.078, -0.03],
          [0.088, 0.0],
          [0.09, 0.03],
          [0.074, 0.036],
        ],
        { x: Math.PI / 2 },
      )
      lit(rocket, 0.2, 'brake').lathe(
        ['#ff2a1c', '#ff3a26', '#ff6a4a', '#ff6a4a'],
        0,
        0,
        0.03,
        [
          [0.074, 0],
          [0.068, 0.05],
          [0.044, 0.14],
          [0, 0.21],
        ],
        { x: Math.PI / 2 },
      )
      // Two lamps on each side in front, under a brow.
      lamp(q, 0.4, 0.545, -1.35, 0.066)
      lamp(q, 0.25, 0.545, -1.36, 0.056)
      chrome(q).soft('#eef2f8', 0.33, 0.625, -1.33, 0.34, 0.022, 0.11, 0.01)
      mirror(q, [0.6, 0.68, -0.6], [0.7, 0.82, -0.6], PINK)
      pipe(
        q,
        [
          [0.3, 0.28, 0.9],
          [0.36, 0.27, 1.1],
          [0.36, 0.31, 1.24],
        ],
        0.045,
      )
      // Bumpers bend round the corners, and carry a bullet each.
      for (const [z, s] of [
        [-1.34, -1],
        [1.27, 1],
      ]) {
        chrome(q).skin(
          '#f2f6fc',
          [
            [0, 0.355, z, 0.056, 0.03],
            [0.4, 0.355, z, 0.056, 0.03],
            [0.6, 0.36, z - s * 0.06, 0.05, 0.028],
            [0.665, 0.37, z - s * 0.22, 0.03, 0.02],
          ],
          { steps: 14, sides: 12, across: [0, 1, 0], open: true },
        )
        chrome(q).ball('#f8fbff', 0.27, 0.385, z + s * 0.05, 0.07, 0.07, 0.085)
        rubber(q).disc(CARBON, 0.27, 0.385, z + s * 0.012, 0.074, 0.02, 'z')
      }
    })
    // A grille of small teeth, and an emblem on the bonnet.
    grille(c, 0, 0.47, -1.33, 0.36, 0.13, 9, '#eef2f8')
    p.skin(
      PINK,
      [
        [0, 0.66, -1.2, 0.16, 0.03],
        [0, 0.7, -0.98, 0.24, 0.05],
        [0, 0.72, -0.6, 0.28, 0.05],
      ],
      { steps: 8, sides: 18, square: 2.6 },
    )
    bright.skin(
      '#f2f6fc',
      [
        [0, 0.7, -1.24, 0.006],
        [0, 0.735, -1.16, 0.02],
        [0, 0.768, -0.98, 0.014],
        [0, 0.772, -0.84, 0.004],
      ],
      { steps: 10, sides: 8 },
    )
    hullSticker(c, tub, 'no7', -0.94, 0.02, 0.2, 0.62)
    hullSticker(c, tub, 'no7', -0.94, 0.02, 0.2, 0.62, -1)
    // The windscreen wraps round, in a frame of chrome.
    const screen = c.at(0, 0.7, -0.62, { x: 0.36 })
    const wrap = (h: number, w: number, d: number): Rib[] =>
      [-0.56, -0.5, -0.25, 0, 0.25, 0.5, 0.56].map((x): Rib => [
        x,
        h,
        Math.abs(x) ** 2.6 * 1.25,
        w,
        d,
      ])
    screen.as(MAT.glass, 1, 0, 0.1).skin('#c4f1ff', wrap(0.14, 0.13, 0.005), {
      steps: 14,
      sides: 6,
      across: [0, 1, 0],
      square: 6,
    })
    for (const h of [0.275, 0.005])
      chrome(screen).skin('#f2f6fc', wrap(h, 0.016, 0.014), {
        steps: 14,
        sides: 6,
        across: [0, 1, 0],
      })
    // One long bench of white leather, with pleats and pink piping.
    const bench = hide(c)
    bench.soft(WHITE, 0.02, 0.77, 0.58, 1.06, 0.3, 0.17, 0.07, { x: 0.12 })
    bench.soft(WHITE, 0.02, 0.92, 0.6, 1.07, 0.05, 0.19, 0.024, { x: 0.12 })
    if (partDetail() < 3)
      for (let i = -5; i <= 5; i++) {
        bench.soft(
          '#ffe1ec',
          0.02 + i * 0.095,
          0.76,
          0.672,
          0.076,
          0.24,
          0.02,
          0.009,
          { x: 0.12 },
        )
      }
    bench.rod(PINK, [-0.52, 0.945, 0.64], [0.55, 0.945, 0.64], 0.012)
    bucket(c, WHITE, PINK, [0.82, 0.05, 0.48, 0.42], 0.16, -0.12)
    // The hood lies folded behind it.
    const roof = c.as(MAT.cloth, 0.1, 0, 1)
    for (const [i, z] of [0.76, 0.81, 0.86].entries())
      roof.soft(
        i % 2 ? '#f7dbe6' : WHITE,
        0,
        0.735 - i * 0.012,
        z,
        1.0,
        0.06,
        0.07,
        0.026,
      )
    label(c.at(0, 0.62, 1.232), 'nap', 0, 0, 0, 0.36, 0.09)
    bright.soft('#eef2f8', 0, 0.68, 1.205, 0.3, 0.018, 0.03, 0.007)
    bolt(c, [0, 0.565, 1.236], [0, 0, 1], 0.016)
    licence(c, 7, 0, 0.475, 1.25, 0.34)
    bar(
      c,
      '#c9d0dc',
      [
        [-0.2, 0.3, 1.1],
        [-0.18, 0.28, 1.2],
        [0.18, 0.28, 1.2],
        [0.2, 0.3, 1.1],
      ],
      0.02,
    )
  },
  parts(tub, moves) {
    // Dice of plush swing from the mirror.
    const dice = [0, 1].map((k) =>
      limb(tub, 0.36 + k * 0.07, 0.95, -0.6, (c) => {
        steel(c, 0.3).rod('#fff8fa', [0, 0, 0], [0, -0.1 - k * 0.05, 0], 0.004)
        const d = c.at(0, -0.15 - k * 0.05, 0, { x: 0.5, y: k + 0.4, z: 0.3 })
        d.as(MAT.fur, 0.2, 0.01).soft(
          k ? '#fff8fa' : '#ff4f8b',
          0,
          0,
          0,
          0.085,
          0.085,
          0.085,
          0.02,
        )
        if (partDetail() < 2)
          for (const [x, y] of [
            [-0.018, -0.018],
            [0.018, 0.018],
            [0, 0],
          ])
            for (const s of [-1, 1])
              d.as(MAT.cloth, 0.1).ball(
                k ? '#ff4f8b' : '#fff8fa',
                x,
                y,
                s * 0.05,
                0.009,
                0.009,
                0.006,
              )
      }),
    )
    moves.push(({ t, pace, turn, lag, bump = 0 }) => {
      dice.forEach((g, k) => {
        g.rotation.z = (turn - lag) * 1.1 + 0.12 * wave(t * (5 + k)) * pace
        g.rotation.x = pace * 0.3 + bump * 0.5 + 0.08 * wave(t * (6 - k))
      })
    })
  },
}
