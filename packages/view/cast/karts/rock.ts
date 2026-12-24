import { type Clay, type Rib, split, type Triple } from '../clay'
import { MAT } from '../mats'
import {
  bar,
  bolt,
  bucket,
  chrome,
  dash,
  grille,
  hide,
  hullOf,
  hullSticker,
  lamp,
  licence,
  lip,
  louvres,
  paint,
  pipe,
  type Rim,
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

const YELLOW = '#ffae12'
const RUST = '#cf4b16'
const IRON = '#59637d'
const CARBON = '#1b1f2e'
const CREAM = '#fff5e6'

const tub = hullOf(
  [
    [0.56, -1.12, 0.4, 0.15],
    [0.57, -1.06, 0.44, 0.19],
    [0.575, -0.9, 0.5, 0.22],
    [0.58, -0.45, 0.54, 0.25],
    [0.58, 0.2, 0.57, 0.26],
    [0.58, 0.8, 0.55, 0.25],
    [0.575, 0.93, 0.51, 0.22],
    [0.57, 0.98, 0.47, 0.19],
  ],
  5,
)
const dish = (r: number, h: number): Rim => ({
  r,
  h,
  tone: YELLOW,
  lip: '#7d3411',
  spokes: 6,
  fat: 0.36,
  cap: CREAM,
})

/** A mudguard: a bent sheet with a rolled edge. */
function guard(p: Clay, way: Triple[], w: number) {
  paint(p, 0.5).skin(
    YELLOW,
    way.map((q): Rib => [...q, w, 0.03]),
    { steps: 9, sides: 16, square: 3.6 },
  )
  for (const s of [-1, 1])
    rubber(p).skin(
      CARBON,
      way.map(([x, y, z]): Rib => [x + s * w * 0.99, y - 0.008, z, 0.02]),
      { steps: 9, sides: 7 },
    )
}

/** Bruno: a rally buggy with knobbly tyres, a cage and a spare on its back. */
export const rock: Ride = {
  rail: [0.8, 0.59, -1.04, 0.98],
  wreath: [0, 0.6, 1.26, 0.19],
  wheels: { x: 0.74, front: 0.38, rear: 0.42, width: 0.42 },
  springs: { tone: '#3f7cff', top: 0.6 },
  tire(c, r, w) {
    tyre(c, r, w, r * 0.54, { tread: 'knob' })
    rim(c, dish(r * 0.54, w / 2))
  },
  jets: [0.46, 0.38, 1.18, '#ffc824'],
  body(c) {
    const p = paint(c, 0.4)
    tray(c, 0.96, -1.0, 1.0, 0.31)
    shell(
      p,
      (_u, _a, _x, y, z) =>
        split(RUST, YELLOW, (y - 0.47 - 0.05 * Math.max(0, -z)) * 34),
      tub,
      26,
      14,
    )
    for (const z of [-0.94, -0.5, 0.62]) seam(c, tub, z, -0.5, Math.PI + 0.5)
    lip(c, CARBON, YELLOW, [0.845, 0.08, 0.45, 0.42], 0.05)
    bucket(c, '#5b3a22', YELLOW, [0.9, 0.05, 0.47, 0.42], 0.2)
    dash(c, 0.9, -0.58, CARBON)
    // A scoop, a grille and a bull bar with a winch in it.
    p.soft(RUST, 0, 0.84, -0.78, 0.3, 0.07, 0.4, 0.03, { x: 0.04 })
    rubber(c).soft('#0b0d16', 0, 0.845, -0.985, 0.25, 0.045, 0.02, 0.01)
    grille(c, 0, 0.6, -1.15, 0.46, 0.17, 6)
    bar(
      c,
      '#7f889f',
      [
        [-0.62, 0.36, -1.02],
        [-0.52, 0.36, -1.24],
        [0.52, 0.36, -1.24],
        [0.62, 0.36, -1.02],
      ],
      0.045,
    )
    bar(
      c,
      '#7f889f',
      [
        [-0.36, 0.38, -1.23],
        [-0.33, 0.84, -1.2],
        [0.33, 0.84, -1.2],
        [0.36, 0.38, -1.23],
      ],
      0.036,
    )
    steel(c, 0.6).disc('#9aa3b6', 0, 0.42, -1.2, 0.07, 0.3, 'x', 0.01)
    c.as(MAT.straw, 0.2).disc('#d8b27a', 0, 0.42, -1.2, 0.09, 0.22, 'x', 0.02)
    steel(c, 0.8).hoop(
      '#ffd23c',
      0.06,
      0.32,
      -1.29,
      0.045,
      0.014,
      { x: Math.PI / 2, z: 0.4 },
      4.6,
    )
    c.both((q, s) => {
      lamp(q, 0.2, 0.86, -1.24, 0.085, { x: 0.1 })
      lamp(q, 0.36, 0.63, -1.13, 0.062)
      guard(
        q,
        [
          [0.74, 0.7, -1.06],
          [0.74, 0.88, -0.88],
          [0.74, 0.93, -0.62],
          [0.74, 0.86, -0.36],
          [0.72, 0.7, -0.22],
        ],
        0.23,
      )
      guard(
        q,
        [
          [0.74, 0.72, 0.18],
          [0.74, 0.93, 0.36],
          [0.74, 1.0, 0.63],
          [0.74, 0.93, 0.9],
          [0.74, 0.74, 1.06],
        ],
        0.24,
      )
      // Flaps that keep mud off whoever follows. They do not.
      rubber(q).soft(CARBON, 0.74, 0.5, 1.1, 0.4, 0.42, 0.022, 0.01, {
        x: 0.12,
      })
      sticker(
        c,
        'paw',
        (u, v) => [s * 0.74 + u * 0.1, 0.5 + v * 0.1, 1.12 + v * 0.012],
        { grid: [1, 1], tone: '#ffd9a0' },
      )
      // Steps along the sides.
      bar(
        q,
        '#7f889f',
        [
          [0.5, 0.4, -0.3],
          [0.66, 0.36, -0.2],
          [0.66, 0.36, 0.14],
          [0.5, 0.4, 0.22],
        ],
        0.03,
      )
      // The cage, with a brace on each side.
      const cage = steel(q, 0.75)
      cage.skin(
        IRON,
        [
          [0.5, 0.62, 0.62, 0.034],
          [0.49, 0.96, 0.66, 0.034],
          [0.4, 1.16, 0.68, 0.034],
          [0.2, 1.2, 0.68, 0.034],
          [0, 1.2, 0.68, 0.034],
        ],
        { steps: 12, across: [0, 0, 1] },
      )
      cage.rod(IRON, [0.44, 1.06, 0.68], [0.48, 0.74, 1.0], 0.026)
      hide(q).rod(CARBON, [0.4, 1.175, 0.68], [0.06, 1.215, 0.68], 0.05)
      for (const y of [0.7, 0.94]) bolt(q, [0.53, y, 0.64], [1, 0, 0.1], 0.016)
      lamp(q, 0.24, 1.29, 0.62, 0.066)
      steel(q, 0.7).rod(IRON, [0.24, 1.2, 0.68], [0.24, 1.27, 0.66], 0.016)
      louvres(q, 0.32, 0.832, -0.66, 0.14, 4, 0.05)
      pipe(
        q,
        [
          [0.3, 0.34, 0.6],
          [0.4, 0.33, 0.86],
          [0.46, 0.38, 1.1],
        ],
        0.062,
      )
      tailLamp(q, 0.42, 0.66, 0.985, 0.055, {}, [1, 1.3])
      hullSticker(c, tub, 'bone', 0.4, 0.2, 0.46, 0.34, s as 1 | -1)
    })
    // The spare, strapped on, looks back at whoever follows.
    const spare = c.at(0, 0.62, 1.06, { y: -Math.PI / 2 }, [0.8, 1, 1])
    tyre(spare, 0.32, 0.22, 0.175, { tread: 'knob' })
    rim(spare, dish(0.175, 0.11))
    for (const x of [-0.13, 0.13])
      hide(c).skin(
        '#5b3a22',
        [
          [x, 0.98, 0.9, 0.024, 0.008],
          [x, 0.955, 1.08, 0.024, 0.008],
          [x * 0.9, 0.86, 1.165, 0.024, 0.008],
          [x * 0.75, 0.76, 1.165, 0.024, 0.008],
        ],
        { steps: 10, sides: 6 },
      )
    chrome(c).soft('#dfe5ee', 0.12, 0.88, 1.17, 0.07, 0.05, 0.016, 0.006)
    // A can of fuel, and a shovel's handle along the left side.
    const can = p.at(-0.37, 0.93, 0.86, { z: 0.06 })
    can.soft('#3f7040', 0, 0, 0, 0.2, 0.26, 0.15, 0.035)
    can.soft('#2c5230', 0, 0, 0.074, 0.12, 0.16, 0.012, 0.005)
    can.hoop('#2c5230', 0, 0.13, 0, 0.05, 0.012, { x: Math.PI / 2 })
    steel(can, 0.7).disc('#c9d0dc', 0.06, 0.145, 0, 0.026, 0.05, 'y', 0.006)
    c.as(MAT.wood, 0.4).rod(
      '#c98f52',
      [-0.62, 0.8, -0.24],
      [-0.6, 0.82, 0.24],
      0.02,
    )
    licence(c, 2, 0, 0.255, 1.12, 0.4)
  },
}
