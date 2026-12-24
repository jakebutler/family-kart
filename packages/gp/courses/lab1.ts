// A place to try mag roads and rails. It is in no menu: open it in the lab.
import { corkscrew, loop, ring } from '../rides/shapes'
import type { GpRide } from '../rides/types'
import { buildPlan, coinRows, pad, PLAIN, type Plan } from './kit'

const LAP = 1900

const { coins, row } = coinRows()

/** Four cables: gaps, a crossing, and things in the way. */
const RAIL = { s0: 1536, s1: 1756 }
const PIPE = { s0: 640, s1: 860 }

const rides: GpRide[] = [
  { kind: 'mag', ...PIPE, pipe: 7.5, look: 'pipe' },
  {
    kind: 'rail',
    ...RAIL,
    lines: [
      {
        at: [
          [1536, -4.5, 0.4],
          [1566, -5, 2],
          [1636, -5, 5],
          [1686, -4, 2.5],
          [1756, -4.5, 3],
        ],
        gaps: [[1648, 1658]],
      },
      {
        at: [
          [1536, -1.5, 0.4],
          [1566, -1.6, 2],
          [1636, -1.6, 3],
          [1676, 1.6, 4.5],
          [1756, 1.5, 3],
        ],
      },
      {
        at: [
          [1536, 1.5, 0.4],
          [1566, 1.6, 2],
          [1636, 1.6, 1.2],
          [1676, -1.6, 2.2],
          [1756, -1.5, 3],
        ],
        gaps: [[1596, 1604]],
      },
      {
        at: [
          [1536, 4.5, 0.4],
          [1566, 5, 2],
          [1626, 5, 6],
          [1696, 5, 1.5],
          [1756, 4.5, 3],
        ],
      },
    ],
    snags: [
      { s: 1616, line: 1 },
      { s: 1666, line: 3 },
      { s: 1716, line: 0 },
    ],
  },
]

row(6, 40, 6, () => 0)
row(8, 660, 5, (i) => i * 3.2)
row(8, 760, 5, (i) => -i * 3.2)
for (const [line, s] of [
  [0, 1576],
  [3, 1636],
  [1, 1726],
] as const)
  row(5, s, 6, () => [-5, 1.6, -1.6, 5][line])

// Wide where it is ordinary road, narrow on the magnetic ones.
const WIDTH: Plan['left'] = [
  [0, 8.5],
  [112, 8.5],
  [130, 6],
  [262, 6],
  [280, 8.5],
  [470, 8.5],
  [488, 6],
  [622, 6],
  [640, 6],
  [866, 6],
  [884, 8.5],
  [1084, 8.5],
  [1102, 6],
  [1424, 6],
  [1442, 8.5],
  [LAP - 1, 8.5],
]

const plan: Plan = {
  key: 'lab1',
  name: 'Lab 1',
  lap: LAP,
  legs: [
    { len: 130 },
    { shape: loop({ radius: 12, shift: 19 }) },
    { len: 60, flex: true },
    { r: 42, deg: 90 },
    { len: 50 },
    { shape: corkscrew({ length: 110, turns: 1, radius: 7 }) },
    { len: 30, flex: true },
    { r: 45, deg: 90 },
    { len: 60 },
    { r: 70, deg: 55 },
    { r: 70, deg: -55 },
    { len: 40 },
    { shape: ring({ radius: 42, shift: 17 }) },
    { len: 40 },
    { r: 42, deg: 90 },
    { len: 260 },
    { r: 45, deg: 90 },
    { len: 20 },
  ],
  y: [
    [0, 100],
    [LAP, 100],
  ],
  soft: [[0, 9]],
  left: WIDTH,
  right: WIDTH,
  attr: () => PLAIN,
  fittings: {
    ramps: [],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [pad(100, 0), pad(700, 14), pad(780, -16)],
    water: [],
    falls: [],
    boxes: [
      { id: 0, s: 90, lanes: [-4, -1.3, 1.3, 4] },
      { id: 1, s: 740, lanes: [-20, -12, -4, 4, 12, 20] },
    ],
    coins,
    checkpoints: [
      { s: 0, kind: 'arm' },
      { s: 475, kind: 'split' },
      { s: 950, kind: 'split' },
      { s: 1425, kind: 'split' },
      { s: 0, kind: 'lap' },
    ],
    hazards: [],
    decks: [],
    blocks: [],
    currents: [],
    air: [],
    sections: [{ key: 'home', name: 'Home', s0: 0, s1: LAP }],
    rides,
  },
  tour: [{ s: 0, back: 20, side: 6, up: 8 }],
}
export const lab1Course = buildPlan(plan)
