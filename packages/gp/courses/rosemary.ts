import { type GpHazardPlan, hazards } from '../mobs'
import {
  GP_ZONE,
  type GpBlock,
  type GpBoxRow,
  type GpCheckpoint,
  type GpDeck,
  type GpSection,
} from '../types'
import {
  type Attr,
  buildPlan,
  coinRows,
  heightAt,
  type Keys,
  type Leg,
  pad,
  PLAIN,
  ring,
} from './kit'

// The karts are toys. They start on the rug beside the Christmas tree, race
// out of the front door and come home over the back fence.
const LAP = 1250

/** Places that the view asks for by name. */
export const ROSEMARY = {
  /** The front door, then the foot of its steps. */
  door: 62,
  steps: [62, 78],
  street: [142, 264],
  hedge: [160, 238],
  pitch: [272, 392],
  goal: 388,
  tunnel: [418, 436],
  first: 462,
  second: 520,
  third: 574,
  /** Home plate, and where the slide to the storm drain begins. */
  home: 632,
  bat: 652,
  deck: [612, 684],
  drain: [672, 742],
  shore: 812,
  water: [832, 1006],
  garden: [1018, 1112],
  fence: 1118,
  pool: [1124, 1168],
  /** The glass doors at the back of the house. */
  doors: 1206,
} as const

// Clockwise from the rug, facing north; then left round the bases.
const LEGS: readonly Leg[] = [
  { len: 92 }, // the hall, the steps and the driveway
  { r: 32, deg: 88 }, // onto Rosemary Row
  { len: 30 },
  { r: 80, deg: -30 },
  { len: 14 },
  { r: 80, deg: 32 },
  { len: 112, flex: true }, // Soccer Field
  { r: 36, deg: -90 }, // Dugout tunnel
  { len: 66 }, // first to second
  { r: 33, deg: -90 },
  { len: 10 }, // second to third
  { r: 33, deg: -90 },
  { len: 46 }, // third to home
  { len: 142 }, // Home Run
  { r: 64, deg: 74 }, // The Creek
  { len: 16 },
  { r: 56, deg: -56 },
  { len: 34, flex: true },
  { r: 62, deg: 44 },
  { len: 14 },
  { r: 44, deg: 76 }, // Vegetable Garden
  { r: 60, deg: 26 },
  { len: 62 }, // Back Fence and the pool
  { r: 60, deg: 26 },
  { len: 64 }, // the patio and the living room
]

const SECTIONS: GpSection[] = [
  { key: 'house', name: 'The Living Room', s0: 0, s1: 78 },
  { key: 'row', name: 'Rosemary Row', s0: 78, s1: 266 },
  { key: 'soccer', name: 'The Big Match', s0: 266, s1: 414 },
  { key: 'diamond', name: 'The Diamond', s0: 414, s1: 632 },
  { key: 'homerun', name: 'Home Run!', s0: 632, s1: 808 },
  { key: 'creek', name: 'The Little Creek', s0: 808, s1: 1014 },
  { key: 'garden', name: 'Veggie Patch', s0: 1014, s1: 1116 },
  { key: 'yard', name: 'Cannonball!', s0: 1116, s1: LAP },
]

const ROAD_Y: Keys = [
  [0, 8],
  [60, 8],
  [64, 8.4],
  [80, 4.6],
  [100, 4],
  [150, 4.2],
  [180, 6.4],
  [200, 5.4],
  [236, 9],
  [272, 13],
  [390, 13],
  [404, 13.6],
  [418, 12.2],
  [436, 12.6],
  [456, 15],
  [632, 15],
  [640, 14.6],
  [672, 6],
  [684, 5.2],
  [712, 4.8],
  [742, 5.2],
  [760, 7.4],
  [790, 2.4],
  [806, 0.9],
  [824, 0.8],
  [836, -1.4],
  [852, -5],
  [900, -5.8],
  [960, -5.2],
  [986, -4.6],
  [1008, 0.8],
  [1030, 2.4],
  [1070, 9],
  [1100, 11.4],
  [1118, 12.8],
  [1120, 12.4],
  [1130, 8.1],
  [1140, 7.9],
  [1170, 7.9],
  [1190, 8],
  [LAP, 8],
]

/** Smoothing half-width in metres. Ramps and lips stay crisp. */
const ROAD_SOFT: Keys = [
  [0, 4],
  [58, 2],
  [66, 1.5],
  [84, 6],
  [100, 9],
  [390, 9],
  [440, 8],
  [620, 4],
  [640, 5],
  [680, 6],
  [820, 6],
  [996, 6],
  [1010, 3],
  [1024, 8],
  [1104, 6],
  [1114, 1.5],
  [1134, 2],
  [1150, 4],
  [LAP, 4],
]

const LEFT_W: Keys = [
  [0, 11],
  [50, 11],
  [60, 8],
  [80, 8],
  [92, 9.5],
  [264, 9.5],
  [280, 14],
  [380, 14],
  [390, 9.5],
  [404, 9],
  [440, 9],
  [600, 9.5],
  [612, 12.4],
  [700, 12.4],
  [742, 12.4],
  [756, 15],
  [800, 15],
  [830, 14],
  [1000, 14],
  [1016, 9],
  [1112, 9],
  [1128, 11],
  [1170, 11],
  [1190, 11],
  [LAP, 11],
]

const RIGHT_W: Keys = [
  [0, 11],
  [50, 11],
  [60, 8],
  [80, 8],
  [92, 9.5],
  [146, 9.5],
  [160, 19.5],
  [240, 19.5],
  [258, 9.5],
  [264, 9.5],
  [280, 14],
  [380, 14],
  [390, 9.5],
  [404, 9],
  [440, 9],
  [600, 9.5],
  [612, 10.4],
  [672, 11],
  [742, 12.4],
  [756, 15],
  [800, 15],
  [830, 12],
  [1000, 12],
  [1016, 9],
  [1112, 9],
  [1128, 11],
  [1170, 11],
  [1190, 11],
  [LAP, 11],
]

/** Height of the slide and the drain under the flight. */
const yAt = (s: number) => heightAt({ lap: LAP, y: ROAD_Y, soft: ROAD_SOFT }, s)

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  const { deck, water, garden, pool } = ROSEMARY
  // Walls stand right at the edge indoors and in the tunnels.
  const tight = () => (a.leftShoulder = a.rightShoulder = 0.4)
  if (s < 78 || s >= 1200) {
    tight()
    if (s > 52 && s <= 66) a.zones |= GP_ZONE.ramp
  } else if (s < 266) {
    if (s >= 98 && s <= 132) {
      // Across the front lawn, inside the bend.
      a.rightShoulder = 5
      a.zones |= GP_ZONE.shortcut
    }
    a.line = s < 140 ? 3 : 0
  } else if (s < 414) a.line = s > 392 ? -3 : 0
  else if (s < 632) {
    if (s >= 418 && s <= 436) tight()
    a.line = s > 440 && s < 600 ? -3 : 0
    if (s >= 484 && s <= 512) {
      // Cut the corner at second base.
      a.leftShoulder = 4.5
      a.zones |= GP_ZONE.shortcut
    }
  } else if (s < 808) {
    if (s >= deck[1] - 20) a.zones |= GP_ZONE.glide
    if (s < 746) tight()
    a.line = s < 700 ? 4 : 0
  } else if (s < water[1]) {
    a.wall = 'cliff'
    if (s >= water[0]) {
      a.level = -1
      a.surface = 'water'
      a.zones |= GP_ZONE.water
      a.line = 3
    }
    if (s >= 984) a.zones |= GP_ZONE.ramp
  } else if (s < garden[1]) {
    a.line = 2
    if (s < 1012) a.zones |= GP_ZONE.ramp
  } else if (s < 1200) {
    if (s < pool[0] - 4) a.zones |= GP_ZONE.ramp
  }
  return a
}

const DECKS: GpDeck[] = [
  // The batter's box: flat while the road beside it slides away.
  {
    s0: ROSEMARY.deck[0],
    s1: ROSEMARY.deck[1],
    lat0: -12.8,
    lat1: -1.6,
    rail: true,
    rise: [612, 632, 636, 640, 644, 648, 652, 656, 662, 668, 674, 680, 684].map(
      (s) => [s, s < 636 ? 0 : 15 + Math.max(0, s - 656) * 0.12 - yAt(s)],
    ),
  },
  // The bike path beside the creek, with a hump in the middle.
  {
    s0: 814,
    s1: 1012,
    lat0: -14.8,
    lat1: -5.4,
    rail: false,
    rise: [
      [814, 0.02],
      ...[
        820, 826, 832, 838, 844, 850, 860, 870, 880, 890, 900, 910, 920, 930,
        940, 950, 960, 970, 980, 990, 1000, 1006,
      ].map((s): [number, number] => {
        const hump = s > 890 && s < 922 ? (s - 890) * 0.09 : 0
        return [s, 1.3 + hump - yAt(s)]
      }),
      [1012, 0],
    ],
  },
]

const BLOCKS: GpBlock[] = [
  // Rosemary hedges between the street and the front gardens.
  {
    s0: ROSEMARY.hedge[0],
    s1: ROSEMARY.hedge[1],
    lat0: 8.4,
    lat1: 10.6,
    look: 'hedge',
  },
  // The storm drain has two barrels.
  { s0: 700, s1: 742, lat0: -1, lat1: 1, top: 12, look: 'pier' },
  // Vines on the hill. Flyers pass over them.
  { s0: 764, s1: 800, lat0: -7, lat1: -4.6, top: 9, look: 'vine' },
  { s0: 760, s1: 796, lat0: 4.6, lat1: 7, top: 9, look: 'vine' },
]

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 92, lanes: [-6, -2, 2, 6] },
    { id: 1, s: 250, lanes: [-6, -2, 2, 6] },
    { id: 2, s: 398, lanes: [-5.4, -1.8, 1.8, 5.4] },
    { id: 3, s: 548, lanes: [-6, -2, 2, 6] },
    { id: 4, s: 716, lanes: [-7, 0, 7], y: 24 },
    { id: 5, s: 752, lanes: [-9, -3, 3, 9] },
    { id: 6, s: 912, lanes: [-1.6, 2, 5.6, 9.2], y: -3 },
    { id: 7, s: 1026, lanes: [-5.4, -1.8, 1.8, 5.4] },
    { id: 8, s: 1176, lanes: [-6, -2, 2, 6] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  row(4, 24, 6, () => 0)
  row(4, 108, 7, () => 7)
  row(4, 176, 16, () => 15)
  row(5, 290, 16, (i) => (i % 2 ? 4 : -4))
  row(4, 470, 7, () => -4)
  row(4, 580, 7, () => 3)
  row(5, 690, 9, () => 5.5)
  row(4, 768, 8, () => 0)
  row(
    6,
    860,
    8,
    (i) => 3 + Math.sin(i * 0.9) * 3,
    (i) => -3 - i * 0.2,
  )
  row(6, 840, 9, () => -10)
  row(5, 1040, 8, () => 3)
  row(4, 1214, 8, () => 0)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: 300, kind: 'split' },
  { s: 600, kind: 'split' },
  { s: 950, kind: 'split' },
  { s: 0, kind: 'lap' },
]

const HAZARDS: GpHazardPlan[] = [
  // The giant bat. It is always there, so nobody in its lane stays down.
  { kind: 'spring', look: 'bat', s: ROSEMARY.bat, lat: -7, r: 6, power: 27 },
]

export const rosemaryCourse = buildPlan({
  key: 'rosemary',
  name: 'Rosemary Row GP',
  lap: LAP,
  legs: LEGS,
  y: ROAD_Y,
  soft: ROAD_SOFT,
  left: LEFT_W,
  right: RIGHT_W,
  attr: attrAt,
  flat: (s) => s < 90 || (s > 266 && s < 396) || (s > 600 && s < 1012),
  fittings: {
    ramps: [
      { s: 56, length: 8, vy: 5 },
      { s: 1110, length: 8, vy: 8.4 },
      { s: 990, length: 16, vy: 5, lat0: -5.4, lat1: 14 },
    ],
    glide: [{ s: 666, vy: 9, lat0: -14, lat1: -1.4 }],
    updrafts: [{ s: 698, lateral: 0, radius: 30, lift: 12 }],
    rings: [
      ring(704, -3, 26.5),
      ring(738, 3, 24.5),
      ring(772, -2, 19.5),
      ring(806, 2, 13),
      ring(836, 0, 6),
    ],
    pads: [
      pad(396, -4, 2.4),
      pad(396, 4, 2.4),
      pad(676, 5, 3),
      pad(746, 6, 2.4),
      pad(746, -6, 2.4),
    ],
    water: [
      {
        s0: ROSEMARY.water[0],
        s1: ROSEMARY.water[1],
        yMin: -6.4,
        yMax: 0,
      },
    ],
    falls: [],
    decks: DECKS,
    blocks: BLOCKS,
    currents: [
      { s0: 850, s1: 890, lateral: 3, y: -3, radius: 3.2 },
      { s0: 906, s1: 946, lateral: 6, y: -3.4, radius: 3.2 },
    ],
    air: [
      {
        s0: 640,
        s1: 866,
        ceil: [
          [640, 33],
          [740, 33],
          [800, 24],
          [840, 12],
          [866, 7],
        ],
      },
    ],
    sections: SECTIONS,
    boxes: boxes(),
    coins: coinList(),
    checkpoints: CHECKPOINTS,
    hazards: hazards(HAZARDS),
  },
  tour: [
    { s: 4, back: 16, side: 6, up: 6 },
    { s: 200, back: 24, side: -14, up: 12 },
    { s: 340, back: 26, side: 16, up: 10 },
    { s: 560, back: 24, side: -18, up: 12 },
    { s: 700, back: 40, side: 14, up: 26 },
    { s: 900, back: 20, side: 4, up: 9 },
    { s: 1090, back: 26, side: 12, up: 9 },
    { s: 1200, back: 26, side: -6, up: 7 },
  ],
})
