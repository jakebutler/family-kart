// More of mag roads and rails: a wall ride, half a pipe, a loop with things in
// it, cables beside a road that one may leave alone. For the lab only.
import { loop } from '../rides/shapes'
import type { GpRide } from '../rides/types'
import { hazards } from '../mobs'
import { buildPlan, coinRows, pad, PLAIN, type Plan } from './kit'

const LAP = 1560
const { coins, row } = coinRows()

/** The road rolls over by 78 degrees in a bend to the right. */
const WALL = { s0: 100, s1: 260 }
const HALF = { s0: 320, s1: 500 }
/** Beside the road, for those who jump on from a ramp. */
const SIDE = { s0: 880, s1: 1010 }

const rides: GpRide[] = [
  { kind: 'mag', ...WALL, guide: 1, look: 'wall' },
  { kind: 'mag', ...HALF, pipe: 9, open: 170, look: 'half' },
  {
    kind: 'rail',
    ...SIDE,
    board: 'air',
    leap: 5,
    lines: [
      {
        at: [
          [880, -7, 1.5],
          [920, -10.6, 2.2],
          [970, -10.6, 1.6],
          [1010, -6.6, 1.8],
        ],
      },
      {
        at: [
          [880, 7, 1.5],
          [920, 10.6, 2.2],
          [970, 10.6, 1.6],
          [1010, 6.6, 1.8],
        ],
      },
    ],
  },
]

row(6, 140, 8, (i) => (i % 2 ? 2 : -2))
row(6, 350, 7, (i) => 10 * Math.sin(i))
row(5, 900, 12, () => -10.6)

/** Narrow where the road stands on end, or the loop would cut into itself. */
const WIDTH: Plan['left'] = [
  [0, 8.5],
  [80, 8.5],
  [100, 6],
  [520, 6],
  [560, 8.5],
  [580, 8.5],
  [596, 6],
  [730, 6],
  [760, 8.5],
  [LAP, 8.5],
]

const plan: Plan = {
  key: 'lab3',
  name: 'Lab 3',
  lap: LAP,
  legs: [
    { len: 130 },
    { r: 70, deg: 90 },
    { len: 90, flex: true },
    { r: 90, deg: 40 },
    { r: 90, deg: -40 },
    { len: 90 },
    { shape: loop({ radius: 13, shift: 18.5 }) },
    { len: 40 },
    { r: 42, deg: 90 },
    { len: 220, flex: true },
    { r: 45, deg: 90 },
    { len: 380 },
    { r: 45, deg: 90 },
    { len: 20 },
  ],
  y: [
    [0, 12],
    [100, 12],
    [130, 19],
    [230, 19],
    [260, 12],
    [LAP, 12],
  ],
  soft: [[0, 9]],
  left: WIDTH,
  right: WIDTH,
  twist: [
    [100, 0],
    [140, 78],
    [220, 78],
    [260, 0],
  ],
  attr: () => PLAIN,
  fittings: {
    ramps: [
      { s: 862, length: 8, vy: 8, lat0: -8.6, lat1: -4.4 },
      { s: 862, length: 8, vy: 8, lat0: 4.4, lat1: 8.6 },
    ],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [pad(84, 0), pad(560, 0)],
    water: [],
    falls: [],
    boxes: [
      { id: 0, s: 60, lanes: [-4, -1.3, 1.3, 4] },
      { id: 1, s: 400, lanes: [-9, -3, 3, 9] },
      { id: 2, s: 650, lanes: [-3, 0, 3] },
    ],
    coins,
    checkpoints: [
      { s: 0, kind: 'arm' },
      { s: 390, kind: 'split' },
      { s: 780, kind: 'split' },
      { s: 1170, kind: 'split' },
      { s: 0, kind: 'lap' },
    ],
    hazards: hazards([
      { kind: 'patrol', look: 'cone', s: 660, wide: 6, every: 5 },
      { kind: 'patrol', look: 'cone', s: 450, wide: 16, every: 6 },
    ]),
    decks: [],
    blocks: [],
    currents: [],
    air: [],
    sections: [{ key: 'home', name: 'Home', s0: 0, s1: LAP }],
    rides,
  },
  tour: [{ s: 0, back: 20, side: 6, up: 8 }],
}
export const lab3Course = buildPlan(plan)
