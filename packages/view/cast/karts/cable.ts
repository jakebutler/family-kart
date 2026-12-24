import { partDetail } from '../../geometry'
import { type Clay, limb, split } from '../clay'
import { MAT } from '../mats'
import {
  bolt,
  bucket,
  hide,
  lamp,
  licence,
  lit,
  paint,
  pipe,
  sticker,
  steel,
  tailLamp,
  tray,
} from '../parts'
import type { Ride } from './kind'

const MAROON = '#9c1a34'
const CREAM = '#fff0cf'
const BRASS = '#ffb824'
const NAVY = '#1c2140'
const wave = Math.sin
const TAU = Math.PI * 2

/** A window in a brass frame, seen from +z. */
function pane(c: Clay, w: number, h: number) {
  steel(c, 0.85).soft('#d99a1e', 0, 0, 0, w + 0.035, h + 0.035, 0.018, 0.007)
  c.as(MAT.glass, 1, 0, 0.1).soft('#7fd0ec', 0, 0, 0.005, w, h, 0.016, 0.006)
}

/** Mochi: a cable car that rolls on festival drums. */
export const cable: Ride = {
  rail: [0.86, 0.57, -1.07, 1.07],
  wreath: [0, 0.45, 1.11, 0.17],
  wheels: { x: 0.7, front: 0.33, rear: 0.37, width: 0.38 },
  springs: { tone: BRASS, top: 0.46 },
  tire(c, r, w) {
    const h = w / 2
    // A barrel of lacquered wood between two skins, laced with rope.
    paint(c, 0.2).lathe(
      ['#7a1527', '#c4263c', '#d63148', '#d63148', '#c4263c', '#7a1527'],
      0,
      0,
      0,
      [
        [r * 0.9, -h * 0.7],
        [r * 0.97, -h * 0.45],
        [r, -h * 0.14],
        [r, h * 0.14],
        [r * 0.97, h * 0.45],
        [r * 0.9, h * 0.7],
      ],
      { z: -Math.PI / 2 },
      28,
    )
    hide(c).lathe(
      ['#f1dcae', '#f8ead0', '#f8ead0', '#fff6e2'],
      h * 0.7,
      0,
      0,
      [
        [r * 0.915, 0],
        [r * 0.915, 0.035],
        [r * 0.86, 0.058],
        [0, 0.05],
      ],
      { z: -Math.PI / 2 },
      28,
    )
    hide(c).lathe(
      '#f1dcae',
      -h * 0.7,
      0,
      0,
      [
        [0, -0.05],
        [r * 0.86, -0.058],
        [r * 0.915, -0.035],
        [r * 0.915, 0],
      ],
      { z: -Math.PI / 2 },
      24,
    )
    const n = [20, 16, 11, 7, 0][partDetail()]
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      for (const s of [-1, 1])
        steel(c, 0.9).ball(
          BRASS,
          s * (h * 0.7 + 0.018),
          wave(a) * r * 0.925,
          Math.cos(a) * r * 0.925,
          0.02,
          0.02,
          0.02,
          undefined,
          0.6,
        )
    }
    // Rubber shoes, so that it grips.
    const m = [22, 18, 12, 8, 0][partDetail()]
    for (let i = 0; i < m; i++) {
      const a = (i / m) * TAU
      c.as(MAT.rubber, 0.3)
        .at(0, wave(a) * (r - 0.012), Math.cos(a) * (r - 0.012), {
          x: Math.PI / 2 - a,
        })
        .stud('#2a2030', 0, 0, 0, w * 0.5, 0.022, 0.05, i % 2 ? 0.2 : -0.2)
    }
    // Three commas chase each other round the skin.
    const x = h * 0.7 + 0.052
    for (let i = 0; i < 3; i++) {
      const p = c.at(x, 0, 0, { x: (i / 3) * TAU }).as(MAT.skin, 0.4)
      p.ball(NAVY, 0, r * 0.36, 0, 0.007, r * 0.185, r * 0.185)
      p.skin(
        NAVY,
        [
          [0, r * 0.4, r * 0.06, 0.007, r * 0.14],
          [0, r * 0.38, r * 0.3, 0.007, r * 0.11],
          [0, r * 0.2, r * 0.52, 0.006, r * 0.06],
          [0, r * 0.02, r * 0.62, 0.004, 0],
        ],
        { steps: 8, sides: 8, across: [1, 0, 0] },
      )
    }
  },
  jets: [0.28, 0.36, 1.22, '#ff7ab0'],
  wheel: BRASS,
  body(c) {
    const p = paint(c, 0.35)
    const brass = steel(c, 0.7)
    tray(c, 1.06, -1.0, 1.04)
    p.soft(MAROON, 0, 0.45, 0, 1.06, 0.28, 2.06, 0.06)
    p.soft(CREAM, 0, 0.67, 0, 1.0, 0.18, 2.0, 0.04)
    p.soft(MAROON, 0, 0.8, 0, 1.1, 0.075, 2.1, 0.032)
    brass.soft(BRASS, 0, 0.592, 0, 1.085, 0.022, 2.085, 0.008)
    brass.soft(BRASS, 0, 0.352, 0, 1.075, 0.018, 2.075, 0.007)
    // Panels, framed in gold leaf.
    c.both((q) => {
      for (const z of [-0.68, 0, 0.68]) {
        const at = q.at(0.532, 0.47, z, { y: Math.PI / 2 })
        steel(at, 0.8).soft('#e0a528', 0, 0, 0, 0.56, 0.15, 0.006, 0.003)
        paint(at, 0.35).soft('#b3213f', 0, 0, 0.002, 0.53, 0.12, 0.008, 0.003)
      }
      for (const z of [-0.75, -0.4, 0.4, 0.75])
        pane(q.at(0.502, 0.685, z, { y: Math.PI / 2 }), 0.25, 0.105)
      pane(q.at(0.27, 0.685, 1.002), 0.33, 0.105)
      pane(q.at(0.27, 0.685, -1.002, { y: Math.PI }), 0.33, 0.105)
      // Brass poles to hang from, worn bright in the middle.
      for (const z of [-0.98, 0.98]) {
        const b = steel(q, 0.72)
        b.rod(BRASS, [0.48, 0.8, z], [0.48, 1.12, z], 0.026)
        b.ball(BRASS, 0.48, 1.145, z, 0.048)
        b.lathe('#e0a528', 0.48, 0.835, z, [
          [0.055, 0],
          [0.052, 0.014],
          [0.034, 0.03],
        ])
      }
      // Running boards, with ribs of rubber.
      q.as(MAT.wood, 0.3).soft('#8a5a33', 0.6, 0.31, 0, 0.2, 0.045, 0.6, 0.014)
      for (const z of [-0.2, -0.1, 0, 0.1, 0.2])
        q.as(MAT.rubber, 0.2).stud(NAVY, 0.6, 0.33, z, 0.17, 0.014, 0.045)
      tailLamp(q, 0.42, 0.455, 1.045, 0.055)
      lamp(q, 0.4, 0.46, -1.06, 0.055)
      pipe(
        q,
        [
          [0.2, 0.28, 0.84],
          [0.28, 0.27, 0.98],
          [0.28, 0.36, 1.12],
        ],
        0.046,
        '#eaa12c',
        1.5,
      )
      // Lanterns of paper on the front poles.
      const hang = q.at(0.48, 0.99, -1.06)
      lit(hang, 0.02, 'dark').ball(
        (_x, y) => split('#ff5a44', '#ffd9a0', (Math.abs(y) - 0.86) * 9),
        0,
        0,
        0,
        0.062,
        0.075,
        0.062,
      )
      for (const y of [-0.072, 0.072])
        hang.as(MAT.wood, 0.4).disc(NAVY, 0, y, 0, 0.03, 0.014, 'y', 0.004)
    })
    for (const z of [-0.98, 0.98])
      brass.rod(BRASS, [-0.48, 1.03, z], [0.48, 1.03, z], 0.02)
    // One big lamp in front, in a ring of brass, under the line's number.
    lamp(c, 0, 0.5, -1.09, 0.13)
    brass.hoop(BRASS, 0, 0.5, -1.075, 0.16, 0.018, { x: Math.PI / 2 })
    sticker(c, 'no6', (u, v) => [-u * 0.09, 0.685 + v * 0.09, -1.014], {
      grid: [1, 1],
    })
    bucket(c, MAROON, BRASS, [0.9, 0.05, 0.43, 0.39], 0.2)
    // A paw in brass on a cream plate, and the name on a board.
    p.lathe(
      CREAM,
      0,
      0.465,
      1.03,
      [
        [0.145, 0],
        [0.14, 0.018],
        [0.12, 0.022],
        [0, 0.022],
      ],
      { x: Math.PI / 2 },
    )
    brass.hoop(BRASS, 0, 0.465, 1.043, 0.143, 0.011, { x: Math.PI / 2 })
    p.ball(MAROON, 0, 0.44, 1.052, 0.056, 0.046, 0.014)
    for (const [x, y] of [
      [-0.07, 0.495],
      [-0.025, 0.528],
      [0.025, 0.528],
      [0.07, 0.495],
    ])
      p.ball(MAROON, x, y, 1.052, 0.02, 0.026, 0.012)
    for (const a of [0.8, 2.35, 3.93, 5.5])
      bolt(
        c,
        [wave(a) * 0.126, 0.465 + Math.cos(a) * 0.126, 1.052],
        [0, 0, 1],
        0.007,
      )
    licence(c, 6, 0, 0.29, 1.1, 0.38)
  },
  parts(tub, moves) {
    // The bell on the front rail.
    const bell = limb(tub, 0, 1.03, -0.98, (c) => {
      steel(c, 0.72).lathe(
        [BRASS, BRASS, '#ffdc6a', '#ffdc6a', BRASS, BRASS],
        0,
        -0.21,
        0,
        [
          [0.112, 0.016],
          [0.135, 0],
          [0.122, 0.03],
          [0.086, 0.11],
          [0.066, 0.165],
          [0, 0.19],
        ],
      )
      steel(c, 0.5).ball('#6b4a2a', 0, -0.205, 0, 0.034)
      steel(c, 0.9).hoop(BRASS, 0, -0.005, 0, 0.032, 0.01, { x: Math.PI / 2 })
      // A red cord to ring it by.
      c.as(MAT.cloth, 0.1).rod(
        '#e23b63',
        [0, -0.21, 0],
        [0, -0.31, 0.02],
        0.009,
      )
      c.as(MAT.cloth, 0.1).ball('#e23b63', 0, -0.33, 0.024, 0.022, 0.03, 0.022)
    })
    moves.push(({ t, pace, joy, lag, bump = 0 }) => {
      bell.rotation.z =
        (0.08 + 0.3 * pace + 0.6 * joy) * wave(t * 13) - lag * 0.3
      bell.rotation.x = pace * 0.2 + bump * 0.3
    })
  },
}
