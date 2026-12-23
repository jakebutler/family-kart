import { hazards } from '../mobs'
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

const LAP = 1215

// A figure of eight: left over the coaster, back across the street, then
// right round the harbor. North is ahead at the start, the sea south and east.
const LEGS: readonly Leg[] = [
  { len: 12 }, // Retro Row
  { r: 55, deg: 20 },
  { r: 46, deg: -40 },
  { r: 55, deg: 20 },
  { len: 14 },
  { len: 62 }, // Lift hill
  { r: 32, deg: -180 }, // round the top
  { len: 96, flex: true }, // Drop and camelback
  { r: 32, deg: 278 }, // Bowl, under the camelback again
  { len: 8 },
  { r: 45, deg: -30 }, // among the beams
  { r: 45, deg: 22 },
  { len: 50 }, // over Retro Row
  { len: 132 }, // Queen Mary
  { len: 24 }, // off the bow
  { r: 41, deg: 108 }, // Harbor
  { r: 41, deg: -38 },
  { r: 60, deg: 90 }, // The Big One
  { r: 150, deg: 20 }, // Flight
  { len: 90, flex: true },
  { r: 34, deg: 90 }, // Boardwalk
  { len: 38 }, // Pinball street
]

/** Top of the coaster, where the road falls away. */
export const CREST = 266
/** Off the bow of the ship. */
export const BOW = 744.5
export const SEA0 = 770
export const SEA1 = 906
/** Where the wave spits karts out. */
export const LIP = 983.5
/** Sand to land on, below the flight. */
export const SAND = 1040

const SECTIONS: GpSection[] = [
  { key: 'row', name: 'Retro Row', s0: 0, s1: 98 },
  { key: 'lift', name: 'Click Clack Hill', s0: 98, s1: CREST },
  { key: 'drop', name: 'Lose Your Lunch', s0: CREST, s1: 366 },
  { key: 'bowl', name: 'Cyclone Bowl', s0: 366, s1: 524 },
  { key: 'hops', name: 'Bunny Hops', s0: 524, s1: 632 },
  { key: 'ship', name: 'The Queen Mary', s0: 632, s1: BOW },
  { key: 'harbor', name: 'Octopus Crossing', s0: BOW, s1: 896 },
  { key: 'wave', name: 'The Big One', s0: 896, s1: LIP },
  { key: 'sand', name: 'Sand and Oil Islands', s0: LIP, s1: 1118 },
  { key: 'pike', name: 'Pinball on the Pike', s0: 1118, s1: LAP },
]

const ROAD_Y: Keys = [
  [0, 4.2],
  [46, 3.4],
  [88, 4],
  [103, 4.4],
  [167, 25],
  [178, 26],
  [244, 24.8],
  [257, 25],
  [CREST, 26.8],
  [300, 8.4],
  [306, 7],
  [311, 7.2],
  [329, 13],
  [340, 13.4],
  [366, 9],
  [430, 6.2],
  [516, 2.8],
  [566, 2.8],
  [585, 7.4],
  [592, 7.4],
  [607, 12],
  [626, 12.6],
  [644, 14],
  [734, 14],
  [BOW, 16.2],
  [780, -8],
  [802, -9.4],
  [850, -8.8],
  [872, -7.6],
  [SEA1, 0.4],
  [940, 8.4],
  [964, 11],
  [LIP, 15.4],
  [LIP + 4, 15.2],
  [1036, 1.8],
  [1080, 1.4],
  [1112, 3],
  [1180, 3],
  [LAP, 4.2],
]

/** Smoothing half-width in metres. Ramps and lips stay crisp. */
const ROAD_SOFT: Keys = [
  [0, 9],
  [88, 8],
  [103, 5],
  [160, 5],
  [178, 8],
  [250, 6],
  [258, 1.5],
  [271, 1.5],
  [283, 4],
  [329, 4],
  [366, 8],
  [530, 8],
  [560, 5],
  [574, 2],
  [616, 3],
  [644, 5],
  [730, 2],
  [750, 1.5],
  [772, 6],
  [900, 8],
  [960, 6],
  [980, 1.5],
  [990, 1.5],
  [1024, 4],
  [1060, 8],
  [LAP, 9],
]

const LEFT_W: Keys = [
  [0, 9.5],
  [26, 9.5],
  [36, 14.6],
  [70, 14.6],
  [80, 9],
  [100, 7.5],
  [164, 7.5],
  [176, 8.5],
  [224, 8.5],
  [236, 14.8],
  [362, 14.8],
  [386, 11],
  [504, 11],
  [528, 8],
  [608, 8],
  [626, 15.2],
  [BOW, 15.2],
  [760, 14],
  [880, 14],
  [906, 9.5],
  [LIP, 9.5],
  [1000, 15],
  [1112, 15],
  [1136, 11],
  [LAP - 24, 11],
  [LAP, 9.5],
]

const RIGHT_W: Keys = [
  [0, 9.5],
  [80, 9],
  [100, 7.5],
  [164, 7.5],
  [176, 8.5],
  [362, 8.5],
  [386, 10],
  [504, 10],
  [528, 8],
  [620, 8],
  [636, 10],
  [BOW, 10],
  [760, 14],
  [880, 14],
  [906, 9.5],
  [LIP, 9.5],
  [1000, 15],
  [1112, 15],
  [1136, 11],
  [LAP - 24, 11],
  [LAP, 9.5],
]

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  if (s < 98) a.line = s > 26 && s < 68 ? -3 : 0
  else if (s < CREST) {
    a.level = 1
    a.leftShoulder = a.rightShoulder = 0.5
    a.line = s > 162 && s < 250 ? -3.5 : 0
    if (s >= 257) a.zones |= GP_ZONE.ramp
  } else if (s < 632) {
    a.level = s < 524 || s > 574 ? 1 : 0
    a.leftShoulder = a.rightShoulder = 0.5
    if (s < 304) a.zones |= GP_ZONE.fall
    if (s >= 320 && s < 330) a.zones |= GP_ZONE.ramp
    if (s >= 576 && s < 585) a.zones |= GP_ZONE.ramp
    if (s >= 598 && s < 607) a.zones |= GP_ZONE.ramp
    a.line = s > 376 && s < 512 ? 3 : 0
  } else if (s < BOW) {
    a.level = 1
    a.leftShoulder = a.rightShoulder = 0.5
    if (s >= 734) a.zones |= GP_ZONE.ramp
  } else if (s < SEA0) {
    a.wall = 'cliff'
    a.zones |= GP_ZONE.fall
  } else if (s < SEA1) {
    a.level = -1
    a.wall = 'cliff'
    a.surface = 'water'
    a.zones |= GP_ZONE.water
    if (s < 784) a.zones |= GP_ZONE.fall
  } else if (s < LIP) {
    a.level = 1
    a.wall = 'cliff'
    a.leftShoulder = a.rightShoulder = 0.5
    if (s >= 968) a.zones |= GP_ZONE.ramp | GP_ZONE.glide
  } else if (s < SAND) {
    a.wall = 'cliff'
    a.zones |= GP_ZONE.glide | GP_ZONE.fall
  } else if (s < 1118) {
    a.surface = s < 1100 ? 'dirt' : 'road'
    a.line = -3
  } else if (s < 1182) a.line = 3
  return a
}

const yAt = (s: number) => heightAt({ lap: LAP, y: ROAD_Y, soft: ROAD_SOFT }, s)

/** A raised lane given by its own heights above the sea. */
const above = (keys: Keys): [number, number][] =>
  keys.map(([s, y]) => [s, y - yAt(s)])

const HIGH: Keys = [
  [244, yAt(244)],
  [257, yAt(257)],
  [CREST, 26.6],
  [273, 25.2],
  [281, 22.6],
  [288, 21.4],
  [295, 22.2],
  [303, 24.4],
  [310, 24.6],
  [319, 21.8],
  [327, 20.2],
  [337, 21.8],
]

/** A pier over the beach for those who stayed in the air. */
const PIER: Keys = [
  [1078, 8],
  [1096, 8],
  [1112, 6],
  [1130, yAt(1130)],
]

const DECKS: GpDeck[] = [
  // The high track: no dive, but no rails either.
  { s0: 244, s1: 337, lat0: -14.8, lat1: -9.2, rail: false, rise: above(HIGH) },
  // Up to the sun deck of the ship.
  {
    s0: 652,
    s1: 744,
    lat0: -15.2,
    lat1: -9.2,
    rail: true,
    rise: [
      [652, 0],
      [655, 0.2],
      [666, 3.4],
      [744, 3.4],
    ],
  },
  { s0: 1078, s1: 1130, lat0: 6.5, lat1: 14, rail: false, rise: above(PIER) },
]

const BLOCKS: GpBlock[] = [
  // Racks between the street and Julia's shop, which you may drive through.
  { s0: 38, s1: 66, lat0: -9.4, lat1: -7.6, look: 'shop' },
  { s0: 674, s1: 682, lat0: -1.4, lat1: 2.6, look: 'funnel' },
  { s0: 696, s1: 704, lat0: -1.4, lat1: 2.6, look: 'funnel' },
  { s0: 718, s1: 726, lat0: -1.4, lat1: 2.6, look: 'funnel' },
  { s0: 818, s1: 840, lat0: -3, lat1: 3, top: -1.6, look: 'wreck' },
]

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 84, lanes: [-6, -2, 2, 6] },
    { id: 1, s: 214, lanes: [-5.4, -1.8, 1.8, 5.4] },
    { id: 2, s: 376, lanes: [-6, -2, 2, 6] },
    { id: 3, s: 552, lanes: [-5.4, -1.8, 1.8, 5.4] },
    { id: 4, s: 654, lanes: [-6.4, -3.2, 4.4, 7.6] },
    { id: 5, s: 800, lanes: [-7, -2.4, 2.4, 7], y: -4 },
    { id: 6, s: 930, lanes: [-5.4, -1.8, 1.8, 5.4] },
    { id: 7, s: 1094, lanes: [-7, -2.4, 2.4, 7] },
    { id: 8, s: 1186, lanes: [-6, -2, 2, 6] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  row(4, 41, 7, () => -12)
  row(4, 44, 7, (i) => 5 - i)
  row(3, 128, 12, () => 0)
  row(5, 178, 12, () => -5)
  row(4, 277, 10, () => -12)
  row(3, 345, 7, () => 0)
  // The high side of the bowl, then low across its floor.
  row(6, 394, 12, () => -7.5)
  row(4, 484, 9, (i) => 5 - i)
  row(3, 614, 7, () => 0)
  row(4, 672, 12, () => -12.2)
  row(4, 670, 14, () => 7)
  row(
    5,
    782,
    8,
    (i) => 4 + i,
    (i) => -1.5 - i * 0.9,
  )
  row(
    4,
    824,
    9,
    () => -8,
    () => -5,
  )
  row(5, 914, 9, (i) => -5 + i)
  row(
    5,
    1006,
    13,
    (i) => -4 + i * 2.6,
    (i) => 19 - i * 1.6,
  )
  row(4, 1046, 9, (i) => -7 + i)
  row(3, 1086, 9, () => 9)
  row(5, 1140, 8, () => 6)
  row(3, 1194, 6, () => 0)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: 345, kind: 'split' },
  { s: 660, kind: 'split' },
  { s: 950, kind: 'split' },
  { s: 0, kind: 'lap' },
]

const HAZARDS = hazards([
  // Retro Row: a lowrider that hops over the crossing, one that hops you, and
  // a parade balloon of a very calm rabbit.
  {
    kind: 'cross',
    look: 'lowrider',
    s: 27,
    every: 10,
    side: 0,
    len: 4.6,
    r: 1.2,
    speed: 6,
    tall: 1.4,
    ouch: 'Mind the paint!',
  },
  {
    kind: 'spring',
    look: 'hopper',
    s: 74,
    lat: 5.6,
    r: 1.9,
    power: 9,
    cheer: 'Boing!',
  },
  {
    kind: 'swoop',
    look: 'jojo',
    s: 86,
    s1: 40,
    lat: 2,
    every: 16,
    warn: 3,
    run: 7,
    r: 3,
    tall: 5,
    up: 0.6,
    fx: 'push',
    power: 4,
    lap0: 2,
    ouch: 'Jojo hug!',
  },
  // Cyclone Bowl really does have a bowling ball.
  {
    kind: 'roll',
    look: 'bowling',
    s: 382,
    s1: 522,
    every: 20,
    speed: 13,
    r: 1.7,
    lat: 0,
    wide: 8,
    weave: 3,
    ouch: 'Strike!',
  },
  // On deck: shuffleboard, and a seal who mops.
  {
    kind: 'patrol',
    look: 'disc',
    s: 687,
    lat: 0.6,
    wide: 13,
    every: 4.6,
    r: 1,
    tall: 0.6,
    ouch: 'Ten off!',
  },
  {
    kind: 'patrol',
    look: 'disc',
    s: 691,
    lat: 0.6,
    wide: 13,
    every: 4.6,
    delay: 2.3,
    r: 1,
    tall: 0.6,
    ouch: 'Ten off!',
  },
  {
    kind: 'patrol',
    look: 'seal',
    s: 711,
    lat: 0,
    wide: 13,
    every: 8,
    r: 0.9,
    fx: 'slow',
    ouch: 'Wet deck!',
  },
  {
    kind: 'wind',
    look: 'steam',
    s: 724,
    s1: 738,
    every: 9,
    run: 2,
    across: 5,
    side: 0,
    lap0: 2,
  },
  // Harbor: an octopus with a traffic job, jellyfish like trampolines, a ray
  // that lets you ride along.
  {
    kind: 'swim',
    look: 'arm',
    s: 806,
    lat: 9,
    wide: 12,
    side: 1,
    y: -4.6,
    every: 6,
    run: 3,
    r: 1.2,
    len: 2.4,
    tall: 2.4,
    ouch: 'Stop means stop!',
  },
  {
    kind: 'patrol',
    look: 'jelly',
    s: 850,
    lat: -6,
    wide: 5,
    every: 7,
    y: -3,
    r: 1.6,
    tall: 1.8,
    fx: 'launch',
    power: 9,
    cheer: 'Jelly jump!',
  },
  {
    kind: 'patrol',
    look: 'jelly',
    s: 862,
    lat: 5,
    wide: 6,
    every: 8,
    delay: 2,
    y: -3,
    r: 1.6,
    tall: 1.8,
    fx: 'launch',
    power: 9,
    cheer: 'Jelly jump!',
  },
  {
    kind: 'escort',
    look: 'ray',
    s: 784,
    s1: 892,
    every: 9,
    y: -6,
    lat: -7,
    r: 1.6,
    len: 4,
    tall: 1,
    draft: 4,
    speed: 21,
    fx: 'none',
    cheer: 'Ray ride!',
  },
  // A pelican surfs the wave beside you.
  {
    kind: 'escort',
    look: 'pelican',
    s: 900,
    s1: 980,
    every: 7,
    lat: 6,
    r: 1,
    len: 3,
    tall: 2,
    draft: 3,
    speed: 22,
    fx: 'none',
    cheer: 'Surf buddy!',
  },
  // The wave of the last lap is bigger and faster.
  {
    kind: 'zone',
    look: 'rush',
    s: 906,
    s1: 966,
    wide: 19,
    pace: 1.14,
    lap0: 3,
  },
  {
    kind: 'roll',
    look: 'volleyball',
    s: 1104,
    s1: 1046,
    every: 11,
    speed: 9,
    r: 2.3,
    bounce: 6,
    wide: 12,
    lat: -2,
    ouch: 'Out!',
    cheer: 'Nice set!',
  },
  {
    kind: 'swoop',
    look: 'gull',
    s: 1066,
    every: 8,
    lat: 0,
    lap1: 2,
    ouch: 'Snack thief!',
  },
  // A pinball table of a street.
  ...[
    [1138, -5.5],
    [1150, -7],
    [1158, 7],
  ].map(([s, lat], i) => ({
    kind: 'patrol' as const,
    look: 'bumper',
    s,
    lat,
    wide: 0,
    delay: i,
    r: 1.4,
    tall: 1.6,
    ouch: '100 points!',
  })),
  {
    kind: 'roll',
    look: 'pinball',
    s: 1190,
    s1: 1122,
    every: 11,
    speed: 12,
    r: 1.8,
    wide: 12,
    lap0: 3,
    ouch: 'Tilt!',
  },
])

export const longbeachCourse = buildPlan({
  key: 'longbeach',
  name: 'Retro Row GP',
  lap: LAP,
  legs: LEGS,
  y: ROAD_Y,
  soft: ROAD_SOFT,
  left: LEFT_W,
  right: RIGHT_W,
  attr: attrAt,
  flat: (s) =>
    (s > 238 && s < 356) || (s > 512 && s < 790) || (s > SAND && s < 1110),
  // A bowl to ride like a wall, and a wave that leans the way it curls.
  bank: (s, auto) => (s > 357 && s < 512 ? auto * 2.4 : auto),
  fittings: {
    ramps: [
      { s: 257, length: CREST - 257, vy: 5, lat0: -9.2, lat1: 8.5 },
      { s: 320, length: 10, vy: 8, lat0: -9.2, lat1: 8.5 },
      { s: 328, length: 9, vy: 5.5, lat0: -14.8, lat1: -9.2 },
      { s: 576, length: 9, vy: 6 },
      { s: 598, length: 9, vy: 6 },
      { s: 734, length: BOW - 734, vy: 5 },
    ],
    glide: [{ s: LIP, vy: 5 }],
    updrafts: [
      { s: 1012, lateral: -6, radius: 5, lift: 7 },
      { s: 1052, lateral: 7, radius: 5, lift: 7 },
    ],
    rings: [
      ring(1003, -2, 19),
      ring(1034, 1, 18.4),
      ring(1062, 5, 14),
      ring(1010, 3, 11.4),
      ring(1036, -3, 6.8),
      { ...ring(766, 0, 14), lap0: 3 },
    ],
    pads: [
      pad(124, 0, 2.4),
      pad(150, 0, 2.4),
      pad(236, -5),
      pad(290, -12, 2.2),
      pad(363, 0, 2.6),
      pad(420, -5, 2.4),
      pad(462, -5, 2.4),
      pad(530, 1, 2.2),
      pad(54, -12, 1.9),
      pad(704, -12.2, 2.2),
      pad(706, 6.4, 2),
      { ...pad(729, -12.2, 2.2), lap0: 3 },
      { ...pad(730, -5), lap0: 3 },
      { ...pad(730, 6), lap0: 3 },
      pad(922, -3),
      pad(922, 4),
      pad(1104, 10, 2.4),
      pad(1172, 1),
    ],
    water: [{ s0: SEA0, s1: SEA1, yMin: -11, yMax: 0 }],
    falls: [
      { s0: CREST, s1: 304, drop: 8 },
      { s0: BOW, s1: SEA0, drop: 6 },
      { s0: LIP, s1: SAND, drop: 6 },
    ],
    decks: DECKS,
    blocks: BLOCKS,
    currents: [
      { s0: 806, s1: 846, lateral: -8, y: -5, radius: 4 },
      { s0: 866, s1: 894, lateral: 0, y: -4, radius: 4 },
    ],
    air: [
      {
        s0: LIP - 8,
        s1: 1134,
        ceil: [
          [LIP - 8, 27],
          [1070, 27],
          [1134, 12],
        ],
      },
    ],
    sections: SECTIONS,
    boxes: boxes(),
    coins: coinList(),
    checkpoints: CHECKPOINTS,
    hazards: HAZARDS,
  },
  tour: [
    { s: 26, back: 20, side: -14, up: 8 },
    { s: 170, back: 30, side: 30, up: 12 },
    { s: 420, back: 14, side: 40, up: 14 },
    { s: 640, back: 50, side: 40, up: 18 },
    { s: 830, back: 14, side: 5, up: 4 },
    { s: 960, back: 26, side: -34, up: 14 },
    { s: 1100, back: 50, side: 20, up: 20 },
    { s: 1200, back: 26, side: 20, up: 16 },
  ],
})
