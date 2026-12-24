import { goalsOf, looseBalls } from '../loose'
import { type GpHazardPlan, hazards } from '../mobs'
import { keyed } from '../track'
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
} from './kit'

// Small and big. The karts are toys under the Christmas tree; a neighbour's
// machine makes them full size for the street and the park; the drain, the
// creek and the lawn are for toys again; and Santa's own way leads home.
const LAP = 1442

/** Places that the view asks for by name. */
export const ROSEMARY = {
  /** Karts are the size of toys here. */
  toys: [1386, 230],
  drain: [798, 1214],

  room: [1412, 193],
  tracks: 21,
  tree: [32, 120],
  /** The coffee table, with books up to it and a tray down from it. */
  table: [126, 149],
  books: [112, 126],
  tray: [149, 167],
  mugs: 146,
  petdoor: 193,
  duct: [193, 226],

  garage: [226, 240],
  row: [240, 377],
  crest: 312,
  hoop: 320,
  pitch: [379, 493],
  goals: 452,
  diamond: [496, 598],
  machine: 572,
  first: 516,
  second: 540,
  third: 564,
  plate: 598,
  shot: [600, 778],
  wash: [772, 808],
  pipe: [806, 940],
  creek: [940, 1056],
  /** The fallen branch over the creek. */
  branch: [958, 1030],
  lawn: [1056, 1214],
  /** The flower pot in the middle of the lawn. */
  pot: [1122, 1146],
  board: [1220, 1234],
  pool: [1234, 1262],
  drive: [1262, 1330],
  ramp: [1330, 1360],
  roof: [1360, 1374],
  chimney: [1374, 1414],
} as const

const R = ROSEMARY

const LEGS: readonly Leg[] = [
  { len: 32 }, // the hearth rug
  { r: 28, deg: 180 }, // round the Christmas tree
  { len: 38 }, // the coffee table
  { r: 22, deg: -90 }, // to the pet door
  { len: 32 }, // the dark behind it
  { len: 14 }, // the neighbour's garage
  { r: 44, deg: 50 }, // Rosemary Row
  { len: 8 },
  { r: 48, deg: -35 },
  { len: 6 },
  { r: 42, deg: 75 },
  { len: 120 }, // The Big Match
  { r: 38, deg: 96 }, // round the bases
  { len: 40 },
  { len: 180 }, // out of the park
  { len: 32 }, // the wash
  { r: 58, deg: 45 }, // The Drain
  { r: 50, deg: -34 },
  { r: 46, deg: 66 },
  { r: 42, deg: -30 }, // The Little Creek
  { len: 26, flex: true },
  { r: 42, deg: 77 },
  { len: 6 },
  { r: 46, deg: -20 },
  { r: 36, deg: 38 }, // Bug's Life
  { r: 46, deg: -40 },
  { len: 12, flex: true },
  { r: 34, deg: 162 },
  { len: 8 },
  { len: 14 }, // the diving board
  { len: 28 }, // the pool
  { r: 32, deg: -180 }, // the drive
  { len: 8 }, // the roof
  { len: 42 }, // the chimney
  { len: 24 }, // the hearth
]

const SECTIONS: GpSection[] = [
  { key: 'house', name: 'The Living Room', s0: 0, s1: R.petdoor },
  { key: 'row', name: 'Rosemary Row', s0: R.petdoor, s1: 378 },
  { key: 'soccer', name: 'The Big Match', s0: 378, s1: 494 },
  { key: 'diamond', name: 'The Diamond', s0: 494, s1: 600 },
  { key: 'homerun', name: 'Home Run!', s0: 600, s1: 800 },
  { key: 'drain', name: 'The Drain', s0: 800, s1: 940 },
  { key: 'creek', name: 'The Little Creek', s0: 940, s1: 1056 },
  { key: 'garden', name: 'A Bug’s Life', s0: 1056, s1: 1214 },
  { key: 'yard', name: 'Cannonball!', s0: 1214, s1: 1362 },
  { key: 'chimney', name: 'Santa’s Way In', s0: 1362, s1: LAP },
]

const FLOOR = 4

const ROAD_Y: Keys = [
  [0, FLOOR],
  [174, FLOOR],
  [193, 5],
  [226, 11.6],
  [240, 12],
  [270, 12],
  [312, 17.4],
  [314, 17.4],
  [344, 12.8],
  [380, 13],
  [604, 13],
  [778, 9],
  [802, 8.6],
  [942, 1.6],
  [966, 1.4],
  [969, 1.4],
  [972, 0.4],
  [1052, 0],
  [1070, 1.4],
  [1094, 5.2],
  [1106, 4.4],
  [1146, 5.4],
  [1172, 9.6],
  [1174, 9.6],
  [1190, 7.6],
  [1214, 10.6],
  [1226, 11.2],
  [1234, 12.2],
  [1243, 9],
  [1258, 8.6],
  [1266, 9.6],
  [1330, 11],
  [1358, 18],
  [1372, 18],
  [1416, FLOOR],
  [LAP, FLOOR],
]

/** Smoothing half-width in metres. Ramps and lips stay crisp. */
const ROAD_SOFT: Keys = [
  [0, 4],
  [168, 5],
  [188, 5],
  [244, 6],
  [298, 6],
  [310, 1.5],
  [318, 3],
  [348, 8],
  [590, 4],
  [604, 2],
  [772, 2],
  [790, 6],
  [942, 6],
  [962, 1.5],
  [976, 1.5],
  [992, 6],
  [1094, 7],
  [1164, 4],
  [1172, 1.5],
  [1180, 3],
  [1202, 5],
  [1224, 1.5],
  [1238, 1],
  [1254, 2],
  [1272, 4],
  [1322, 5],
  [1356, 4],
  [1372, 3],
  [1410, 6],
  [LAP, 4],
]

/** Metres from the middle to either edge. */
const WIDE: Keys = [
  [0, 11],
  [138, 11.5],
  // Children come out of the bend wide: it narrows behind the door, slowly.
  [174, 11.5],
  [192, 8.8],
  [211, 7.1],
  [222, 7.1],
  [228, 9],
  [248, 10.5],
  [362, 10.5],
  [382, 21],
  [486, 21],
  [502, 14],
  [570, 13],
  [590, 9.5],
  [604, 9],
  [778, 10],
  [796, 8.4],
  [806, 7.4],
  [940, 7.4],
  [952, 12],
  [972, 13],
  [1046, 13],
  [1064, 11],
  [1112, 11],
  [1122, 14],
  [1144, 14],
  [1156, 11.5],
  [1202, 11],
  [1258, 11],
  // Room to turn round again, all the way up to the chimney.
  [1290, 11],
  [1332, 10.8],
  [1352, 10.2],
  [1373, 7],
  [1408, 7],
  [1418, 10],
  [LAP, 11],
]

/** More room on the outside of the two bends that small drivers met first. */
const wider = (more: [number, number][]): Keys => {
  const by = (s: number) => keyed(more, s)
  const at = [...WIDE.map(([s]) => s), ...more.map(([s]) => s)]
  return [...new Set(at)]
    .sort((a, b) => a - b)
    .map((s) => [s, keyed(WIDE, s) + by(s)])
}
const LEFT = wider([
  [36, 0],
  [52, 2.2],
  [96, 2.2],
  [112, 0],
  [1098, 0],
  [1118, 2.4],
  [1148, 2.4],
  [1160, 0],
])
const RIGHT = wider([
  [1098, 0],
  [1118, 1.6],
  [1148, 1.6],
  [1160, 0],
])

/** Height of the road, for decks that leave it. */
export const yAt = (s: number) =>
  heightAt({ lap: LAP, y: ROAD_Y, soft: ROAD_SOFT }, s)

const within = (s: number, [a, b]: readonly number[]) => s >= a && s <= b

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  // Walls stand right at the edge indoors and in the tunnels.
  const tight = () => (a.leftShoulder = a.rightShoulder = 0.4)
  if (s < R.garage[1] || s >= R.roof[1]) {
    tight()
    if (s < 24) a.line = 1
    else if (s < 104) a.line = 5
    else if (s < 166) a.line = 5.6
    else if (s < R.petdoor) a.line = -3
  } else if (s < 378) {
    if (within(s, [305, 315])) a.zones |= GP_ZONE.ramp
    a.line = s < 278 ? 5 : s < 320 ? -3 : s < 368 ? 6 : 0
  } else if (s < 494) a.line = 0
  else if (s < 600) a.line = s < 566 ? 7 : 0
  else if (s < R.pipe[0]) {
    if (within(s, [R.shot[0] + 4, R.shot[1] - 6])) {
      a.zones |= GP_ZONE.fall
      a.wall = 'none'
    }
  } else if (s < R.creek[0]) tight()
  else if (s < R.lawn[0]) {
    a.wall = 'cliff'
    a.line = s < 948 ? -3 : s < 1036 ? 4 : 0
    if (within(s, [962, 970])) a.zones |= GP_ZONE.ramp
  } else if (s < R.lawn[1]) {
    a.wall = 'cliff'
    a.line = s < 1086 ? 4 : s < 1150 ? -9 : 3
    if (within(s, [1165, 1174])) a.zones |= GP_ZONE.ramp
  } else if (s < R.drive[0]) {
    if (s < R.board[1]) a.zones |= GP_ZONE.ramp
  } else if (s < R.ramp[0]) a.line = -5
  return a
}

const steps = (a: number, b: number, by: number) =>
  Array.from({ length: Math.floor((b - a) / by) + 1 }, (_, i) => a + i * by)

/** A deck at the height `top(s)` that starts and ends on the road. */
function deck(
  s0: number,
  s1: number,
  lat: [number, number],
  rail: boolean,
  top: (s: number) => number,
): GpDeck {
  return {
    s0,
    s1,
    lat0: lat[0],
    lat1: lat[1],
    rail,
    rise: steps(s0, s1, 2).map((s) => [s, Math.max(0, top(s) - yAt(s))]),
  }
}

const slope = (a: number, b: number, v: number) =>
  Math.min(1, Math.max(0, (v - a) / (b - a)))

const ease = (a: number, b: number, v: number) => {
  const t = slope(a, b, v)
  return t * t * (3 - 2 * t)
}

/** The top of the coffee table, over the floor. */
export const TABLE_TOP = 4.6

const DECKS: GpDeck[] = [
  // Up the books, over the coffee table and down the tray.
  deck(
    R.books[0],
    R.tray[1],
    [-11.8, -0.6],
    true,
    (s) =>
      FLOOR +
      TABLE_TOP *
        Math.min(slope(R.books[0], R.books[1], s), 1 - slope(150, 166, s)),
  ),
  // A fallen branch above the current.
  deck(R.branch[0], R.branch[1], [-13.2, -2.6], true, (s) =>
    s < 966
      ? yAt(s)
      : 1.4 + 4.2 * ease(966, 992, s) - 1.6 * ease(1010, 1030, s),
  ),
]

const BLOCKS: GpBlock[] = [
  // A flower pot that fell over: round it to the left or to the right.
  {
    s0: R.pot[0],
    s1: R.pot[1],
    lat0: -3.8,
    lat1: 0.4,
    top: 30,
    look: 'pot',
  },
]

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 50, lanes: [-7, -2.4, 2.4, 7] },
    { id: 9, s: 136, lanes: [2.6, 6, 9.4] },
    { id: 1, s: 206, lanes: [-4.6, 0, 4.6] },
    { id: 2, s: 352, lanes: [-6, -2, 2, 6] },
    { id: 3, s: 490, lanes: [-9, -3, 3, 9] },
    { id: 4, s: 790, lanes: [-6, -2, 2, 6] },
    { id: 5, s: 874, lanes: [-18, -12, -6, 0, 6, 12, 18] },
    { id: 6, s: 1042, lanes: [-7, -2.4, 2.4, 7] },
    { id: 7, s: 1154, lanes: [-6, -2, 2, 6] },
    { id: 8, s: 1292, lanes: [-6, -2, 2, 6] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  row(4, 62, 7, () => 4)
  row(4, 128, 6, () => 6.4)
  row(3, 124, 5, () => -6)
  row(4, 252, 6, () => 6)
  row(4, 330, 6, (i) => 2 + i * 1.6)
  row(4, 384, 6, (i) => (i % 2 ? 6 : -6))
  row(5, 504, 8, () => 8)
  row(5, 832, 8, (i) => (i - 2) * 9)
  row(6, 898, 5, (i) => (i - 2.5) * 6)
  row(5, 978, 9, () => 5)
  row(4, 1062, 6, (i) => 6 - i)
  row(4, 1120, 7, () => 8)
  row(3, 1240, 6, () => 7.4)
  row(3, 1240, 6, () => -7.4)
  row(5, 1302, 6, () => -5)
  // Out of the fireplace: coins to the left, or the quick way to the line.
  row(4, 1420, 5, () => -6)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: 370, kind: 'split' },
  { s: 784, kind: 'split' },
  { s: 1060, kind: 'split' },
  { s: 0, kind: 'lap' },
]

/** How far the cat reaches from under the sofa. */
export const PAW = 8.4

/** How far a reindeer kicks. */
export const KICK = 4.6

const ROOM_LIFE: GpHazardPlan[] = [
  // One slipper, in the middle of the high street of the play mat.
  {
    kind: 'bumper',
    look: 'slipper',
    ouch: 'Slippered!',
    s: 49,
    lat: -6.4,
    r: 2,
    power: 8,
    tall: 2.4,
  },
  // Under the sofa lives a cat who has waited for this all year.
  {
    kind: 'flipper',
    look: 'catpaw',
    ouch: 'Swatted!',
    cheer: 'Swatted!',
    s: 80,
    lat: -13,
    side: -1,
    len: PAW,
    r: 1,
    tall: 2.2,
    power: 30,
    every: 4.6,
  },
  {
    kind: 'cross',
    look: 'train',
    ouch: 'Choo-choosed!',
    s: R.tracks,
    len: 13,
    r: 1.6,
    tall: 4,
    speed: 9,
    every: 9.5,
    warn: 2,
    delay: 4,
  },
  {
    kind: 'spring',
    look: 'cushion',
    cheer: 'Sofa jump!',
    // On the inside of the bend: from outside one would fly into the wall.
    s: 72,
    lat: 3.8,
    r: 2.7,
    power: 9,
  },
  // The cat is up the tree again, so down come the ornaments.
  {
    kind: 'drop',
    look: 'ornament',
    ouch: 'Jingled!',
    s: 80,
    s1: 104,
    lanes: [6, -1, 3],
    r: 1.5,
    up: 14,
    bounce: 1.8,
    every: 6,
    lap0: 2,
  },
  // Under the table it is dark, and something wound up lives there.
  {
    kind: 'patrol',
    look: 'windup',
    ouch: 'Wound up!',
    s: 142,
    lat: 5.4,
    wide: 7,
    every: 4.4,
    r: 1.2,
    tall: 2.4,
  },
  // Good dog. Snores.
  {
    kind: 'wind',
    look: 'snore',
    ouch: 'Snored at!',
    s: 168,
    s1: 190,
    lat: 0,
    wide: 20,
    across: -5,
    run: 1.8,
    every: 4.2,
  },
]

const STREET_LIFE: GpHazardPlan[] = [
  {
    kind: 'patrol',
    look: 'tubeman',
    ouch: 'Flapped!',
    s: 276,
    lat: -5,
    wide: 7,
    every: 3.4,
    r: 1.1,
    tall: 6,
    fx: 'slow',
  },
  // Garbage day never waits for the race.
  {
    kind: 'escort',
    look: 'garbage',
    ouch: 'Trash talked!',
    s: 254,
    s1: 374,
    lat: -6,
    speed: 13,
    r: 1.7,
    len: 9,
    tall: 4.4,
    draft: 4,
    power: 1.18,
    every: 16,
    warn: 1.5,
  },
  {
    kind: 'wind',
    look: 'hose',
    ouch: 'Hosed!',
    s: 326,
    s1: 354,
    lat: 8,
    wide: 12,
    across: -6,
    run: 2.2,
    every: 5,
  },
  {
    kind: 'roll',
    look: 'bin',
    ouch: 'Binned!',
    s: 308,
    s1: 254,
    lanes: [5, 1, 7],
    speed: 9,
    r: 1.1,
    bounce: 0.8,
    every: 10,
    lap0: 2,
  },
]

const HOOP: GpHazardPlan = {
  kind: 'spring',
  look: 'hoop',
  cheer: 'Slam dunk!',
  s: R.hoop,
  lat: -2,
  r: 2.2,
  up: 1.1,
  tall: 1.6,
  power: 5,
}

const MATCH_LIFE: GpHazardPlan[] = [
  // The mascot thinks that everybody came for him.
  {
    kind: 'patrol',
    look: 'mascot',
    ouch: 'Hugged!',
    s: 430,
    wide: 22,
    every: 9,
    r: 1.2,
    tall: 3,
  },
]

const DIAMOND_LIFE: GpHazardPlan[] = [
  ...[0, 3.6].map((delay, i): GpHazardPlan => ({
    kind: 'roll',
    look: 'baseball',
    ouch: 'Steee-rike!',
    s: R.machine,
    s1: 502,
    lanes: i ? [-8, 3, -2] : [-5, 7, 0],
    speed: 16,
    r: 1.2,
    bounce: 1.4 + i,
    every: 7.2,
    warn: 1.2,
    delay,
    lap0: 1 + i,
  })),
  // Somebody always says that they have got it.
  {
    kind: 'drop',
    look: 'popfly',
    ouch: 'Fly ball!',
    s: 524,
    s1: 544,
    lanes: [-6, 4, -1],
    r: 1.4,
    up: 20,
    bounce: 1.6,
    every: 5,
    lap0: 2,
  },
  {
    kind: 'cross',
    look: 'slider',
    ouch: 'Safe!',
    s: 556,
    len: 4,
    r: 1,
    speed: 11,
    every: 7,
  },
  // Rain delay. The tarpaulin is as slippery as it looks.
  {
    kind: 'zone',
    look: 'tarp',
    s: 574,
    s1: 588,
    lat: 0,
    wide: 24,
    grip: 0.35,
    pace: 1.06,
  },
]

const DRAIN_LIFE: GpHazardPlan[] = [
  {
    kind: 'patrol',
    look: 'spider',
    ouch: 'Webbed!',
    s: 848,
    lat: 0,
    wide: 12,
    every: 5,
    r: 1.7,
    tall: 2.6,
    fx: 'slow',
  },
  {
    kind: 'patrol',
    look: 'rubberduck',
    ouch: 'Quack!',
    s: 890,
    lat: 0,
    wide: 16,
    every: 7,
    r: 2,
    tall: 3.6,
  },
]

const CREEK_LIFE: GpHazardPlan[] = [
  // The current swings from bank to bank and carries everybody along.
  ...[
    [944, 964, 2],
    [964, 984, 1.6],
    [984, 1004, -1.4],
    [1004, 1026, 1.8],
    [1026, 1048, -2],
  ].map(([s, s1, across]): GpHazardPlan => ({
    kind: 'wind',
    look: 'rapids',
    s,
    s1,
    lat: 0,
    wide: 28,
    across,
    along: 3.4,
    tall: 2,
  })),
  // Mother duck, her ducklings, and right of way.
  {
    kind: 'cross',
    look: 'ducks',
    ouch: 'Quacked!',
    s: 954,
    len: 10,
    r: 2,
    tall: 4,
    speed: 11,
    every: 9,
    side: 0,
  },
  ...[
    [984, 3],
    [998, 8.6],
    [1012, 3.4],
  ].map(([s, lat]): GpHazardPlan => ({
    kind: 'spring',
    look: 'lilypad',
    cheer: 'Boing!',
    s,
    lat,
    r: 2.3,
    power: 8,
  })),
  {
    kind: 'cross',
    look: 'tongue',
    ouch: 'Ribbit!',
    s: 1036,
    len: 7,
    r: 0.9,
    tall: 2,
    up: 0.4,
    side: 1,
    speed: 16,
    every: 10,
    warn: 4.2,
  },
  {
    kind: 'swoop',
    look: 'dragonfly',
    ouch: 'Buzzed!',
    s: 1020,
    lat: 0,
    wide: 40,
    r: 1.6,
    run: 2,
    every: 6,
    fx: 'slow',
    lap0: 2,
  },
]

const LAWN_LIFE: GpHazardPlan[] = [
  // One behind the other. The last one carries the grape.
  {
    kind: 'cross',
    look: 'ants',
    ouch: 'Excuse us!',
    s: 1082,
    len: 9,
    r: 0.9,
    tall: 1.6,
    speed: 7,
    every: 10,
  },
  {
    kind: 'patrol',
    look: 'snail',
    ouch: 'Slowed!',
    s: 1160,
    lat: 6,
    wide: 3,
    every: 24,
    r: 1.9,
    tall: 4,
  },
  ...[
    [1100, -6],
    [1156, -6],
  ].map(([s, lat]): GpHazardPlan => ({
    kind: 'spring',
    look: 'ladybird',
    cheer: 'Lady luck!',
    s,
    lat,
    r: 2.1,
    power: 8.5,
  })),
  // The sprinkler is a storm down here.
  {
    kind: 'drop',
    look: 'droplet',
    ouch: 'Splooshed!',
    s: 1186,
    s1: 1206,
    lanes: [-5, 4, 0, -8, 8],
    r: 1.7,
    up: 26,
    every: 4.3,
    warn: 1.9,
    run: 1.3,
    fx: 'slow',
  },
  {
    kind: 'wind',
    look: 'sprinkler',
    s: 1180,
    s1: 1210,
    lat: 0,
    wide: 24,
    across: 4.5,
    run: 2.4,
    every: 6.8,
  },
  {
    kind: 'wind',
    look: 'mower',
    ouch: 'Mown over!',
    s: 1142,
    s1: 1176,
    lat: 0,
    wide: 24,
    across: -6,
    run: 3,
    every: 7,
    lap0: 3,
  },
]

const YARD_LIFE: GpHazardPlan[] = [
  {
    kind: 'zone',
    look: 'pool',
    s: 1237,
    s1: 1258,
    lat: 0,
    wide: 22,
    pace: 0.72,
  },
  {
    kind: 'patrol',
    look: 'flamingo',
    ouch: 'Pinked!',
    s: 1248,
    wide: 13,
    every: 6,
    r: 1.4,
    tall: 1.2,
  },
  {
    kind: 'cross',
    look: 'roadrunner',
    ouch: 'Outrun!',
    s: 1282,
    len: 3,
    r: 0.9,
    speed: 13,
    every: 6,
  },
  // Parcels that fell off the sleigh slide over the snow. Nothing comes down the
  // ramp itself: children who are hit there turn round and drive off backwards.
  ...[-5, 4.5, 0].map((lat, i) => ({
    kind: 'roll' as const,
    look: `parcel${i}`,
    ouch: 'Delivered!',
    s: 1327,
    s1: 1284,
    lanes: [lat, -lat, i ? lat + 2 : lat - 2],
    speed: 8.5,
    r: 1.1,
    bounce: 0,
    every: 10.8,
    delay: i * 3.6,
  })),
  // Two of the eight are off duty behind the fence, and in no mood for anybody
  // who hugs it. The middle of the road is safe.
  ...[-1, 1].map((side) => ({
    kind: 'flipper' as const,
    look: 'reindeer',
    ouch: 'Reindeered!',
    cheer: 'Reindeered!',
    s: side < 0 ? 1294 : 1311,
    lat: side * 13.4,
    side,
    len: KICK,
    r: 0.8,
    tall: 2.4,
    power: 16,
    every: 3.6,
    delay: side < 0 ? 0 : 1.8,
  })),
  {
    kind: 'roll',
    look: 'beachball',
    ouch: 'Bonk!',
    s: 1327,
    s1: 1272,
    lat: 0,
    wide: 13,
    speed: 9,
    r: 1.9,
    bounce: 4,
    every: 14,
    lap0: 2,
  },
]

const HAZARDS: GpHazardPlan[] = [
  ...ROOM_LIFE,
  ...STREET_LIFE,
  HOOP,
  ...MATCH_LIFE,
  ...DIAMOND_LIFE,
  ...DRAIN_LIFE,
  ...CREEK_LIFE,
  ...LAWN_LIFE,
  ...YARD_LIFE,
]

/** The stream bed: edges that bring everybody back to the water. */
const BED: [number, number][] = [
  [946, 0],
  [960, 1.4],
  [1040, 1.4],
  [1054, 0],
]

const PEN = { s0: 384, s1: 490 }

export const rosemaryCourse = buildPlan({
  key: 'rosemary',
  name: 'Rosemary Row GP',
  lap: LAP,
  legs: LEGS,
  y: ROAD_Y,
  soft: ROAD_SOFT,
  left: LEFT,
  right: RIGHT,
  attr: attrAt,
  flat: (s) =>
    s < 240 ||
    within(s, [300, 320]) ||
    within(s, [372, 504]) ||
    within(s, [580, 1058]) ||
    within(s, [1116, 1150]) ||
    s > 1160,
  fittings: {
    rides: [
      {
        kind: 'cannon',
        s0: R.shot[0],
        s1: R.shot[1],
        seconds: 3.4,
        up: 30,
        hold: 0.45,
        pace: 'hit',
        style: 'tumble',
        look: 'bat',
        // A wide ring for everybody, and a small one for those who dare.
        rings: [
          [0.26, 0],
          [0.26, 6, 1.9, 3],
          [0.44, -4],
          [0.44, 2.4, 1.9, 3],
          [0.62, 3.4],
          [0.62, -3, 1.9, 3],
          [0.8, 0],
        ],
        debris: [
          {
            u: 0.35,
            lat: 1,
            r: 1.5,
            sway: 4.5,
            every: 3.4,
            look: 'pigeon',
            cheer: 'Shoo!',
            ouch: 'Feathered!',
          },
          {
            u: 0.53,
            lat: -4,
            r: 1.9,
            sway: 2,
            every: 5,
            lap0: 2,
            look: 'hotdog',
            cheer: 'Hold the mustard!',
            ouch: 'Hot dogged!',
          },
          {
            u: 0.71,
            lat: 3,
            r: 1.5,
            sway: 4,
            every: 3,
            delay: 1,
            look: 'homer',
            cheer: 'Close call!',
            ouch: 'Foul ball!',
          },
        ],
      },
      { kind: 'mag', s0: R.pipe[0], s1: R.pipe[1], pipe: 7.4, look: 'drain' },
      {
        kind: 'trough',
        s0: 946,
        s1: 1054,
        left: BED,
        right: BED,
        flat: 6,
      },
    ],
    small: [
      { s0: R.drain[0], s1: R.drain[1] },
      { s0: R.toys[0], s1: R.toys[1] },
    ],
    balls: looseBalls([
      { s: 404, lateral: 0, r: 2, ...PEN },
      { s: 408, lateral: -8, r: 1.6, ...PEN },
      { s: 408, lateral: 8, r: 1.6, ...PEN },
      { s: 414, lateral: -14, r: 1.3, ...PEN },
      { s: 414, lateral: 14, r: 1.3, ...PEN },
      { s: 418, lateral: 3, r: 1.3, lap0: 2, look: 'holiday', ...PEN },
      { s: 410, lateral: -3.6, r: 2.6, lap0: 3, look: 'gold', ...PEN },
    ]),
    goals: goalsOf([
      { s: R.goals, lateral: 0, wide: 10, tall: 5, keeper: 'keeper' },
      { s: R.goals + 6, lateral: -13, wide: 8, tall: 4.4, coins: 5 },
      { s: R.goals + 6, lateral: 13, wide: 7, tall: 4.4, boost: 2.4 },
    ]),
    ramps: [
      // Over the mugs on the coffee table.
      { s: 133, length: 6, vy: 8.5, lat0: -11.8, lat1: -0.6 },
      { s: 305, length: 8, vy: 8 },
      { s: 962, length: 7, vy: 4, lat0: -2.6, lat1: 13 },
      { s: 1165, length: 8, vy: 7.6 },
      // The diving board, and the two low ways beside it.
      { s: 1225, length: 9, vy: 11.5, lat0: -3.2, lat1: 3.2 },
      { s: 1225, length: 9, vy: 5.5, lat0: -11, lat1: -3.2 },
      { s: 1225, length: 9, vy: 5.5, lat0: 3.2, lat1: 11 },
      { s: 1365, length: 7, vy: 6.5 },
    ],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [
      pad(152, 6),
      pad(186, 0),
      pad(R.first, 8),
      pad(R.second, 8),
      pad(R.third, 7),
      pad(1106, -7),
      pad(1130, -9),
      pad(1220, 0),
      pad(1334, 0, 2.6),
      pad(1428, 6, 2.6),
    ],
    water: [],
    falls: [],
    decks: DECKS,
    blocks: BLOCKS,
    currents: [],
    air: [],
    sections: SECTIONS,
    boxes: boxes(),
    coins: coinList(),
    checkpoints: CHECKPOINTS,
    hazards: hazards(HAZARDS),
  },
  tour: [
    { s: 20, back: 16, side: 6, up: 6 },
    { s: 140, back: 26, side: 4, up: 12 },
    { s: 338, back: 30, side: -10, up: 12 },
    { s: 446, back: 40, side: 16, up: 14 },
    { s: 592, back: 30, side: 14, up: 10 },
    { s: 900, back: 20, side: 0, up: 4 },
    { s: 1004, back: 26, side: 6, up: 9 },
    { s: 1232, back: 30, side: 12, up: 10 },
    { s: 1366, back: 30, side: 12, up: 9 },
  ],
})
