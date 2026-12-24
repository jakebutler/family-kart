import { partDetail } from '../../geometry'
import { type Clay, mix, rise } from '../clay'
import { MAT } from '../mats'
import {
  bar,
  bolt,
  bucket,
  engine,
  lamp,
  licence,
  pipe,
  rubber,
  steel,
  sticker,
  tailLamp,
  tray,
} from '../parts'
import { blossom, leaf } from '../wear'
import type { Ride } from './kind'

const PINE = ['#e2b373', '#d29c5a', '#eabf82', '#c98f4e']
const DARK = '#8a5a33'
const ORANGE = '#ff8a12'
const wave = Math.sin

const wood = (c: Clay, gloss = 0.22) => c.as(MAT.wood, gloss)
/** Peel: glossy, with pores. */
const peel = (c: Clay) => c.as(MAT.skin, 0.55, 0, 0.9)

/** An orange with a green button where it hung. `tip` turns it. */
function orange(c: Clay, x: number, y: number, z: number, r = 0.15, tip = 0) {
  const p = c.at(x, y, z, {
    x: 0.4 * wave(tip * 7),
    z: 0.5 * Math.cos(tip * 5),
  })
  peel(p).ball(
    (_x, v) =>
      mix(tip % 2 > 1 ? '#ff9a22' : ORANGE, '#ffb64a', rise(0.4, 1, v)),
    0,
    0,
    0,
    r,
    r * 0.95,
    r,
    undefined,
    0.8,
  )
  p.as(MAT.skin, 0.2).disc('#4f7d2c', 0, r * 0.945, 0, r * 0.1, 0.012, 'y')
}

/** Clementine: a fruit crate, still half full, on slices of orange. */
export const crate: Ride = {
  rail: [0.9, 0.6, -1.05, 1.05],
  wreath: [0, 0.62, 1.1, 0.2],
  wheels: { x: 0.72, front: 0.33, rear: 0.38, width: 0.34 },
  springs: { tone: '#4f9d3a', top: 0.5 },
  tire(c, r, w) {
    const h = w / 2
    const pith = '#fff1d2'
    // Peel all round, with a cut face at the outside.
    peel(c).lathe(
      [pith, ORANGE, ORANGE, ORANGE, ORANGE, ORANGE, pith],
      0,
      0,
      0,
      [
        [r * 0.7, -h * 0.98],
        [r * 0.92, -h],
        [r * 0.985, -h + 0.03],
        [r, -h * 0.4],
        [r, h * 0.4],
        [r * 0.985, h - 0.03],
        [r * 0.93, h],
      ],
      { z: -Math.PI / 2 },
      26,
    )
    c.as(MAT.skin, 0.35).lathe(
      [pith, '#ffe2ac', '#ffe2ac'],
      h - 0.004,
      0,
      0,
      [
        [r * 0.935, 0.002],
        [r * 0.85, 0],
        [0, -0.004],
      ],
      { z: -Math.PI / 2 },
      26,
    )
    // Ten juicy wedges, plump and wet.
    const n = 10
    for (let i = 0; i < n; i++) {
      const p = c.at(h - 0.004, 0, 0, { x: (i / n) * Math.PI * 2 })
      p.as(MAT.skin, 0.95, 0, 0.7).skin(
        (u) => mix('#ff9b1f', '#ffb03c', u),
        [
          [0, r * 0.09, 0, 0.004, 0.006],
          [0, r * 0.3, 0, r * 0.075, 0.018],
          [0, r * 0.6, 0, r * 0.165, 0.024],
          [0, r * 0.76, 0, r * 0.195, 0.02],
          [0, r * 0.825, 0, r * 0.12, 0.008],
        ],
        { across: [0, 0, 1], steps: 6, sides: 8 },
      )
    }
    steel(c, 0.8).disc('#c9d0dc', h + 0.012, 0, 0, r * 0.1, 0.05, 'x', 0.01)
    bolt(c, [h + 0.036, 0, 0], [1, 0, 0], 0.018)
  },
  jets: [0.3, 0.37, 1.2, '#ffb03a'],
  motor: {
    at: [0, 0.36, 0.98],
    draw: (c) => {
      if (partDetail() < 3) engine(c.at(0, 0, 0, {}, 0.72), '#4f9d3a', 0.5)
    },
  },
  wheel: '#8a5a33',
  body(c) {
    tray(c, 1.04, -0.98, 1.0)
    // Three slats on each side, none quite straight, with nails in them.
    for (const [i, y] of [0.44, 0.625, 0.81].entries()) {
      for (const s of [-1, 1]) {
        const tip = 0.01 * wave(i * 5 + s)
        wood(c).soft(
          PINE[(i + s + 1) % 4],
          0,
          y,
          s * 1.0,
          1.13,
          0.155,
          0.045,
          0.014,
          { z: tip },
        )
        wood(c).soft(
          PINE[(i * 2 + s + 1) % 4],
          s * 0.545,
          y,
          0,
          0.045,
          0.155,
          1.97,
          0.014,
          { x: tip },
        )
        for (const x of [-0.5, 0.5])
          for (const k of [-0.035, 0.035]) {
            bolt(c, [x, y + k, s * 1.024], [0, 0, s], 0.009)
            bolt(c, [s * 0.569, y + k, x * 1.9], [s, 0, 0], 0.009)
          }
      }
    }
    wood(c).soft(DARK, 0, 0.6, 0, 1.0, 0.3, 1.9, 0.02)
    c.both((p) => {
      for (const z of [-0.95, 0.95])
        wood(p).soft('#b98549', 0.49, 0.63, z, 0.09, 0.58, 0.09, 0.014)
      // Rope for handles, and scuffs from the packing house.
      p.as(MAT.straw, 0.1).skin(
        '#dcb984',
        [
          [0.56, 0.84, -0.2, 0.02],
          [0.62, 0.76, -0.17, 0.02],
          [0.64, 0.7, 0, 0.02],
          [0.62, 0.76, 0.17, 0.02],
          [0.56, 0.84, 0.2, 0.02],
        ],
        { steps: 16, sides: 8 },
      )
      for (const z of [-0.2, 0.2])
        p.as(MAT.straw, 0.1).ball('#dcb984', 0.578, 0.845, z, 0.034)
      lamp(p, 0.37, 0.66, -1.05, 0.085)
      tailLamp(p, 0.45, 0.46, 1.035, 0.05)
      pipe(
        p,
        [
          [0.16, 0.34, 0.9],
          [0.26, 0.31, 0.98],
          [0.3, 0.37, 1.1],
        ],
        0.048,
      )
    })
    bucket(c, '#4f9d3a', '#fff1d2', [0.9, 0.05, 0.42, 0.38], 0.2)
    // The packing house's label, front and back.
    for (const s of [-1, 1]) {
      const p = c.at(0, 0.65, s * 1.026, { y: s > 0 ? 0 : Math.PI })
      const card = p.as(MAT.cloth, 0.3)
      card.soft('#1f5fae', 0, 0, 0, 0.66, 0.4, 0.012, 0.005)
      card.soft('#ffd76a', 0, -0.115, 0.012, 0.64, 0.15, 0.012, 0.004)
      // Hills, a sun with rays, and the fruit in front of it all.
      card.ball('#3f8a3c', -0.15, -0.045, 0.004, 0.155, 0.07, 0.012)
      card.ball('#2f7434', 0.15, -0.045, 0.004, 0.155, 0.06, 0.013)
      for (let i = 0; i < 9; i++) {
        const a = -1.35 + i * 0.338
        card
          .at(0, 0.02, 0.007, { z: a })
          .soft('#ffe9a8', 0, 0.115, 0, 0.018, 0.09, 0.006, 0.002)
      }
      peel(p).ball(ORANGE, 0, 0.02, 0.01, 0.1, 0.1, 0.034)
      leaf(p, 0.03, 0.115, 0.02, 1.4, 0.09)
      sticker(p, 'hay', (u, v) => [u * 0.24, -0.115 + v * 0.055, 0.0195], {
        grid: [1, 1],
      })
    }
    // Fruit fore and aft, in two layers.
    const fruit: [number, number, number, number?][] = [
      [-0.34, 0.85, -0.84],
      [-0.04, 0.88, -0.85],
      [0.29, 0.85, -0.82],
      [-0.19, 0.86, -0.61],
      [0.13, 0.87, -0.62],
      [0.4, 0.84, -0.58, 0.13],
      [-0.42, 0.84, -0.58, 0.13],
      [-0.02, 1.05, -0.74, 0.135],
      [-0.39, 0.86, 0.79],
      [-0.12, 0.84, 0.86],
      [0.17, 0.86, 0.81],
      [0.42, 0.85, 0.83, 0.14],
      [0.41, 0.85, 0.55, 0.14],
      [-0.42, 0.84, 0.51, 0.14],
      [0.05, 1.02, 0.84, 0.13],
    ]
    fruit.forEach(([x, y, z, r], i) => orange(c, x, y, z, r, i * 0.7))
    leaf(c, -0.02, 1.17, -0.74, 0.4, 0.15)
    leaf(c, 0.02, 1.16, -0.75, 3.4, 0.12)
    leaf(c, 0.05, 1.14, 0.84, 2.2, 0.14)
    leaf(c, -0.36, 0.97, 0.8, 5.2, 0.13)
    blossom(c, -0.35, 0.99, -0.92, 0.1)
    blossom(c, 0.42, 0.98, 0.92, 0.1)
    blossom(c, -0.28, 0.97, 0.94, 0.075)
    bar(
      c,
      '#c9d0dc',
      [
        [-0.42, 0.3, 1.0],
        [-0.38, 0.28, 1.12],
        [0.38, 0.28, 1.12],
        [0.42, 0.3, 1.0],
      ],
      0.026,
    )
    licence(c, 5, 0, 0.27, 1.155, 0.38)
    rubber(c).soft('#1b1f2e', 0, 0.36, -1.03, 1.08, 0.08, 0.06, 0.03)
  },
}
