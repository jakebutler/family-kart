import { crateRow, crates } from '../crates'
import {
  GP_ZONE,
  type GpBlock,
  type GpBoxRow,
  type GpCheckpoint,
  type GpCrate,
  type GpSection,
} from '../types'
import { hazards, type GpHazardPlan } from '../mobs'
import {
  type Attr,
  buildPlan,
  coinRows,
  type Keys,
  type Leg,
  pad,
  PLAIN,
} from './kit'

/**
 * Lindsay: up through the packing house as an orange, down the flume inside
 * one, squeezed out into an open grove, and home over the hay.
 *
 * The town lies on a shelf above the valley. The packing house climbs the hill
 * north of it, the flume winds back down, crosses over the avenue and drops
 * into the grove to the west, and the lap comes home from the south.
 */

const LAP = 1366

/** The packing house: the belts begin and the last machine ends. */
export const HALL = { s0: 152, s1: 352 }
/** The Packer closes an orange round every kart. */
export const PACKER = 342
/** Karts are inside oranges from here to there. */
export const RUN = { s0: 348, s1: 786 }
/** Three chutes side by side. */
export const FORK = { s0: 566, s1: 632 }
/** Where the flume breaks off, over the county road, and goes on. */
export const GAP = { s0: 732, s1: 748 }
/** The Juicer squeezes from here on. */
export const JUICER = 786
/** The open grove. */
export const GROVE = { s0: 826, s1: 1112 }
/** Rows of canvas in the hay, and the cutting with the railway. */
export const CANVAS = [1186, 1212, 1238]
export const RAILWAY = { s0: 1246, s1: 1260 }
/** The fountain in the middle of the plaza. */
export const PLAZA = { s0: 1306, s1: 1330 }

// From the start line, facing north. Right is positive.
const LEGS: readonly Leg[] = [
  { len: 142 }, // Sweet Brier Avenue
  { r: 34, deg: 90 },
  { len: 26 }, // the packing house: up, round and up again
  { r: 32, deg: -180 },
  { len: 34 },
  { len: 26 }, // out of the Packer, and down
  { r: 44, deg: -150 }, // the first bank
  { len: 58 }, // over the avenue
  { r: 54, deg: 95 }, // the three chutes
  { r: 42, deg: 55 }, // the half-pipe
  { len: 150, flex: true }, // over the avenue again, and the county road
  { len: 24 }, // the Juicer
  { r: 74, deg: -90 }, // the grove
  { len: 104 },
  { r: 68, deg: -90 },
  { len: 34 },
  { r: 36, deg: -90 },
  { len: 208, flex: true }, // Hay Bounce, and home
]

const SECTIONS: GpSection[] = [
  { key: 'home', name: 'Sweet Brier Avenue', s0: 0, s1: 148 },
  { key: 'packing', name: 'The Packing House', s0: 148, s1: RUN.s0 },
  { key: 'run', name: 'The Orange Run', s0: RUN.s0, s1: 770 },
  { key: 'juicer', name: 'The Juicer', s0: 770, s1: 816 },
  { key: 'grove', name: 'Thousand Tree Grove', s0: 816, s1: 1124 },
  { key: 'hay', name: 'Hay Bounce', s0: 1124, s1: 1282 },
  { key: 'town', name: 'Home, Sweet Brier', s0: 1282, s1: LAP },
]

const ROAD_Y: Keys = [
  [0, 10],
  [104, 10.4],
  [140, 12],
  [166, 16],
  [326, 48.6],
  [338, 50],
  [350, 50],
  [386, 40],
  [440, 34.5],
  [504, 29.6],
  [544, 27],
  [566, 25.6],
  [636, 19.4],
  [672, 17],
  [712, 16.4],
  [GAP.s0, 17.4],
  [GAP.s0 + 2, 14.2],
  [GAP.s1, 13.4],
  [756, 12],
  [782, 6.4],
  [800, 4.6],
  [830, 3.4],
  [900, 2.4],
  [1110, 2.6],
  [1140, 3],
  [1176, 5],
  [1186, 5.4],
  [1204, 9],
  [1213, 9.4],
  [1230, 12.4],
  [1239, 13],
  [RAILWAY.s0, 13.8],
  [RAILWAY.s0 + 2, 11.6],
  [RAILWAY.s1, 11.8],
  [1286, 10.4],
  [LAP, 10],
]

/** Smoothing half-width in metres. Ramps and lips stay crisp. */
const SOFT: Keys = [
  [0, 9],
  [320, 8],
  [334, 4],
  [350, 3],
  [366, 8],
  [712, 7],
  [724, 3],
  [GAP.s0 - 2, 0.6],
  [GAP.s0 + 4, 0.6],
  [756, 5],
  [790, 7],
  [840, 9],
  [1130, 6],
  [1180, 3],
  [1240, 2.5],
  [RAILWAY.s0 - 2, 0.6],
  [RAILWAY.s0 + 4, 0.6],
  [1272, 5],
  [LAP, 9],
]

const WIDTH: Keys = [
  [0, 10],
  [130, 10],
  [150, 11],
  [316, 11],
  [340, 5.4],
  [356, 5.4],
  [374, 8],
  [390, 9],
  [500, 9],
  [520, 10.5],
  [548, 10.5],
  [562, 14.4],
  [636, 14.4],
  [656, 9.5],
  [716, 8],
  [770, 7.5],
  [780, 6],
  [792, 6],
  [812, 12],
  [850, 26],
  [1076, 26],
  [1128, 10],
  [1284, 10],
  [1302, 13.5],
  [1334, 13.5],
  [1352, 10],
  [LAP, 10],
]

const inside = (s: number, z: { s0: number; s1: number }) =>
  s >= z.s0 && s < z.s1

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  if (inside(s, { s0: 146, s1: RUN.s0 })) {
    a.leftShoulder = a.rightShoulder = 0.4
    a.wall = 'cliff'
    a.level = 1
  } else if (inside(s, { s0: RUN.s0, s1: 800 })) {
    a.leftShoulder = a.rightShoulder = 0
    a.wall = 'cliff'
    a.level = 1
    if (inside(s, GAP)) a.zones |= GP_ZONE.fall
    else if (s >= GAP.s0 - 12 && s < GAP.s0) a.zones |= GP_ZONE.ramp
  } else if (inside(s, { s0: 1168, s1: 1274 })) {
    a.leftShoulder = a.rightShoulder = 0.6
    a.level = 1
    if (inside(s, RAILWAY)) a.zones |= GP_ZONE.fall
  }
  return a
}

/** A trunk in the grove: a soft diamond that turns karts to one side. */
export type Tree = { s: number; lat: number }

/** Two orchards with a farmyard between them. */
function plantTrees(): Tree[] {
  const out: Tree[] = []
  // Straight rows. Every second one is moved on by half a step.
  for (let row = -3; row <= 2; row++)
    for (let s = 852 + (row & 1 ? 7 : 0); s < 946; s += 14)
      out.push({ s, lat: (row + 0.5) * 8.6 })
  // Beyond the yard the rows run across at a slant.
  for (let row = -6; row <= 6; row++)
    for (let i = 0; i < 7; i++) {
      const s = 996 + i * 14
      const lat = row * 9.4 + (i - 3) * 3.4
      if (s < 1086 && Math.abs(lat) < 23.6) out.push({ s, lat })
    }
  return out
}
export const TREES = plantTrees()

const BLOCKS: GpBlock[] = [
  // The three chutes.
  { s0: FORK.s0, s1: FORK.s1, lat0: -4.9, lat1: -3.7, look: 'divider' },
  { s0: FORK.s0, s1: FORK.s1, lat0: 3.7, lat1: 4.9, look: 'divider' },
  { ...PLAZA, lat0: -3.4, lat1: 3.4, look: 'fountain' },
  ...TREES.map(({ s, lat }) => ({
    s0: s - 3,
    s1: s + 3,
    lat0: lat - 0.55,
    lat1: lat + 0.55,
    look: 'trunk',
  })),
]

const BOXES: GpBoxRow[] = [
  { id: 0, s: 96, lanes: [-6, -2, 2, 6] },
  { id: 1, s: 312, lanes: [-6, -2, 2, 6] },
  { id: 2, s: 818, lanes: [-9, -4.5, 0, 4.5, 9] },
  { id: 3, s: 968, lanes: [-18, -11, -4, 4, 11, 18] },
  { id: 4, s: 1128, lanes: [-6, -2, 2, 6] },
  { id: 5, s: 1290, lanes: [-6, -2, 2, 6] },
]

function coinList() {
  const { coins, row } = coinRows()
  row(5, 18, 6, () => -5)
  row(6, 120, 6, () => 5)
  row(6, 196, 7, () => 8)
  return coins
}

const CRATES: Omit<GpCrate, 'id'>[] = [
  ...crateRow(470, 0, 5),
  ...crateRow(660, -2, 4),
  ...crateRow(664, 3, 4),
]

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: 360, kind: 'split' },
  { s: 700, kind: 'split' },
  { s: 1050, kind: 'split' },
  { s: 0, kind: 'lap' },
]

const HAZARDS: GpHazardPlan[] = [
  ...CANVAS.flatMap((s, i): GpHazardPlan[] =>
    [-6, 0, 6].map((lat) => ({
      kind: 'spring',
      look: 'canvas',
      s,
      lat,
      r: 2.4,
      power: [11, 11, 13][i],
    })),
  ),
]

export const lindsayCourse = buildPlan({
  key: 'lindsay',
  name: 'Lindsay Citrus Crossing Grand Prix',
  lap: LAP,
  legs: LEGS,
  y: ROAD_Y,
  soft: SOFT,
  left: WIDTH,
  right: WIDTH,
  attr: attrAt,
  flat: (s) => s > 140 && s < 1300,
  fittings: {
    rides: [
      { kind: 'ball', ...RUN, look: 'orange' },
      {
        kind: 'trough',
        s0: 362,
        s1: GAP.s0 - 14,
        // The outside of each bend is a wall to ride up.
        left: [
          [362, 3],
          [392, 3],
          [500, 3.4],
          [520, 3],
          [560, 5.6],
          [640, 6.4],
          [700, 5],
          [716, 3],
        ],
        right: [
          [362, 4],
          [392, 6.6],
          [500, 6],
          [520, 3],
          [560, 3.6],
          [640, 3.4],
          [716, 3],
        ],
      },
      { kind: 'trough', s0: GAP.s1 + 2, s1: 784, left: 4, right: 4, flat: 1 },
    ],
    crates: crates(CRATES),
    ramps: [
      { s: GAP.s0 - 12, length: 12, vy: 8 },
      { s: RAILWAY.s0 - 8, length: 8, vy: 8 },
    ],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [pad(166, -6, 2.4)],
    water: [],
    falls: [
      { s0: GAP.s0, s1: GAP.s1, drop: 6 },
      { s0: RAILWAY.s0, s1: RAILWAY.s1, drop: 6 },
    ],
    decks: [],
    blocks: BLOCKS,
    currents: [],
    air: [],
    sections: SECTIONS,
    boxes: BOXES,
    coins: coinList(),
    checkpoints: CHECKPOINTS,
    hazards: hazards(HAZARDS),
  },
  tour: [{ s: 26, back: 24, side: -5, up: 7 }],
})
