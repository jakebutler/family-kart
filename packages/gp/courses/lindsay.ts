import {
  GP_ZONE,
  type GpBlock,
  type GpBoxRow,
  type GpCheckpoint,
  type GpDeck,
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
  ring,
} from './kit'

const LAP = 1288

// A figure of eight from the start line, facing north. Right is positive.
const LEGS: readonly Leg[] = [
  { len: 106 }, // Sweet Brier Avenue
  { r: 37, deg: 90 },
  { len: 100 }, // Packing House
  { r: 46, deg: -52 }, // Orange Hill
  { r: 40, deg: 142 },
  { r: 50, deg: -30 },
  { r: 31, deg: 120 },
  { len: 40 }, // the fruit crate
  { len: 208, flex: true }, // Blossom Leap
  { r: 66, deg: -90 }, // Friant-Kern Canal
  { len: 42 },
  { r: 70, deg: -32 },
  { len: 104 }, // Wind Machine Grove
  { r: 38, deg: -184 }, // Olive Bend
  { len: 56 }, // over the railway
  { r: 60, deg: 36 },
  { len: 20, flex: true },
]

/** Where the glide begins: the lip of the giant fruit crate. */
const LIP = 541
/** The flume that carries water, and low flyers, over Sweet Brier Avenue. */
const FLUME = 668
const WATER0 = 766
const WATER1 = 920
/** The lip of the ramp that jumps over the railway. */
const RAIL = 1184

const SECTIONS: GpSection[] = [
  { key: 'home', name: 'Sweet Brier Avenue', s0: 0, s1: 142 },
  { key: 'packing', name: 'Packing House', s0: 142, s1: 274 },
  { key: 'hill', name: 'Orange Hill', s0: 274, s1: 500 },
  { key: 'leap', name: 'Blossom Leap', s0: 500, s1: 740 },
  { key: 'canal', name: 'Friant-Kern Canal', s0: 740, s1: 928 },
  { key: 'grove', name: 'Wind Machine Grove', s0: 928, s1: 1040 },
  { key: 'olive', name: 'Olive Bend', s0: 1040, s1: LAP },
]

const ROAD_Y: Keys = [
  [0, 1],
  [60, 0.6],
  [110, 1.2],
  [160, 2],
  [266, 2.2],
  [308, 5.6],
  [356, 9.4],
  [402, 14.8],
  [428, 17.8],
  [470, 22.6],
  [500, 25],
  [LIP - 18, 26],
  [LIP, 28.4],
  [LIP + 4, 27.6],
  [604, 11],
  [FLUME, 9.4],
  [732, 8.6],
  [742, 7.6],
  [790, -7],
  [810, -7.6],
  [880, -7],
  [900, -5],
  [926, 0.9],
  [942, 1.4],
  [1040, 1.6],
  [1168, 1.4],
  [RAIL + 2, 4.5],
  [RAIL + 8, 1],
  [LAP, 1],
]

/** Smoothing half-width in metres. Ramps and lips stay crisp. */
const SOFT: Keys = [
  [0, 9],
  [LIP - 28, 8],
  [LIP - 20, 4],
  [LIP - 5, 1],
  [LIP + 8, 1],
  [LIP + 30, 6],
  [728, 6],
  [742, 3],
  [772, 3],
  [784, 6],
  [900, 6],
  [912, 3],
  [934, 6],
  [1160, 7],
  [1170, 3],
  [RAIL - 6, 0.6],
  [RAIL + 6, 0.6],
  [RAIL + 16, 5],
  [LAP, 9],
]

const WIDTH: Keys = [
  [0, 10],
  [128, 10],
  [142, 11],
  [262, 11],
  [282, 9.5],
  [LIP, 9.5],
  [556, 14],
  [646, 14],
  [664, 10],
  [748, 10],
  [784, 13],
  [894, 13],
  [918, 9.5],
  [932, 11.5],
  [1034, 11.5],
  [1048, 10],
  [LAP, 10],
]

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  if (s < 142) a.line = s > 104 ? 3 : 0
  else if (s < 274) {
    a.leftShoulder = a.rightShoulder = 0.4
    a.wall = 'cliff'
    a.line = s < 172 ? 0 : -3
  } else if (s < 500) {
    a.line = s < 312 ? -2.5 : s < 412 ? 3.5 : s < 442 ? -2 : 3
    // Between the rows, straight through the inside of the bend.
    if (s >= 326 && s <= 380) {
      a.rightShoulder = 5
      a.zones |= GP_ZONE.shortcut
    }
  } else if (s < LIP) {
    a.level = 1
    if (s >= LIP - 18) a.zones |= GP_ZONE.ramp | GP_ZONE.glide
  } else if (s < WATER0) {
    a.zones |= GP_ZONE.glide
    a.leftShoulder = a.rightShoulder = 0.4
    if (s < FLUME) {
      a.wall = 'cliff'
      a.zones |= GP_ZONE.fall
    } else a.level = 1
  } else if (s < WATER1) {
    a.level = -1
    a.wall = 'cliff'
    a.surface = 'water'
    a.zones |= GP_ZONE.water
    if (s < 770) a.zones |= GP_ZONE.glide
    if (s >= 900) a.zones |= GP_ZONE.ramp
    a.line = 0
  } else if (s > 1040) {
    a.line = s < 1156 ? -3.5 : 0
    if (s > 1170 && s <= RAIL) a.zones |= GP_ZONE.ramp
    if (s > RAIL && s < RAIL + 8) a.zones |= GP_ZONE.fall
  }
  return a
}

const DECKS: GpDeck[] = [
  // Up among the sorting tables and out through the hatch in the end wall.
  {
    s0: 172,
    s1: 266,
    lat0: 3.4,
    lat1: 11.4,
    rail: true,
    rise: [
      [172, 0],
      [198, 5.2],
      [254, 5.2],
      [266, 5.8],
    ],
  },
]

const BLOCKS: GpBlock[] = [
  // The siphon runs along the outside of the canal, past the gates.
  { s0: 840, s1: 888, lat0: 3, lat1: 4.6, look: 'siphon' },
  { s0: 862, s1: 868, lat0: -5.6, lat1: -4.4, look: 'pier' },
  // Rows of trees.
  { s0: 952, s1: 978, lat0: -1.3, lat1: 1.3, look: 'row' },
  { s0: 1002, s1: 1030, lat0: -5, lat1: -2.4, look: 'row' },
  // Bales of hay at the edges of the hill road.
  { s0: 304, s1: 309, lat0: -9.5, lat1: -8.2, look: 'hay' },
  { s0: 396, s1: 401, lat0: -9.5, lat1: -8.2, look: 'hay' },
  { s0: 430, s1: 435, lat0: 8.2, lat1: 9.5, look: 'hay' },
  { s0: 462, s1: 467, lat0: -9.5, lat1: -8.2, look: 'hay' },
]

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 92, lanes: [-6, -2, 2, 6] },
    { id: 1, s: 292, lanes: [-6, -2, 2, 6] },
    { id: 2, s: 416, lanes: [-6, -2, 2, 6] },
    { id: 3, s: 690, lanes: [-6, -2, 2, 6], y: 12.8 },
    { id: 4, s: 822, lanes: [-6, -1, 4, 9], y: -2 },
    { id: 5, s: 934, lanes: [-9, -3, 3, 9] },
    { id: 6, s: 1090, lanes: [-6, -2, 2, 6] },
    { id: 7, s: 1226, lanes: [-6, -2, 2, 6] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  row(5, 18, 6, () => -5)
  row(4, 108, 6, () => 6)
  // On the fast belt, under the juicers.
  row(4, 184, 9, () => -8)
  row(4, 200, 9, () => 7.4)
  row(5, 334, 9, () => 11.6)
  row(4, 432, 8, (i) => (i % 2 ? 3 : -3))
  // High behind the plane, then low over the treetops and down the slide.
  row(
    5,
    552,
    7,
    () => 0,
    (i) => 30.4 - i * 0.4,
  )
  row(
    5,
    576,
    6,
    (i) => -6 + i * 0.6,
    (i) => 24.6 - i * 1.7,
  )
  row(
    4,
    624,
    8,
    (i) => (i % 2 ? 2 : -2),
    () => 13,
  )
  row(4, 706, 7, () => -5)
  row(
    6,
    846,
    7,
    () => 8.8,
    () => -4.6,
  )
  row(
    4,
    872,
    6,
    () => -9,
    () => -1.4,
  )
  row(4, 954, 7, () => -6)
  row(4, 1004, 7, () => -8.4)
  row(5, 1110, 7, () => -6)
  row(
    3,
    1192,
    4,
    () => 0,
    (i) => [6.4, 6, 4.8][i],
  )
  row(4, 1244, 6, (i) => i * 2 - 3)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: 300, kind: 'split' },
  { s: 630, kind: 'split' },
  { s: 950, kind: 'split' },
  { s: 0, kind: 'lap' },
]

const HAZARDS: GpHazardPlan[] = [
  // Sweet Brier Avenue: the band, and on the last lap the water tower.
  {
    kind: 'patrol',
    look: 'band',
    cheer: 'Encore!',
    ouch: 'Wrong note!',
    s: 24,
    s1: 58,
    lat: 7,
    len: 9,
    r: 1.1,
    every: 30,
    lap1: 2,
  },
  {
    kind: 'patrol',
    look: 'tower',
    cheer: 'Outran the orange!',
    ouch: 'Orange you sorry?',
    s: 6,
    s1: 126,
    r: 3.4,
    tall: 7,
    every: 16,
    draft: 3.5,
    power: 1.18,
    lap0: 3,
  },
  // Packing House: a fast belt under the juicers and a slow one beside it.
  {
    kind: 'zone',
    look: 'fast',
    s: 172,
    s1: 256,
    lat: -8,
    wide: 4.6,
    pace: 1.2,
  },
  { kind: 'zone', look: 'slow', s: 172, s1: 256, lat: 0.9, wide: 4, pace: 0.8 },
  {
    kind: 'drop',
    look: 'juicer',
    cheer: 'No pulp today!',
    ouch: 'Freshly squeezed!',
    s: 190,
    lat: -8,
    r: 1.7,
    up: 8,
    run: 2,
    every: 6,
  },
  {
    kind: 'drop',
    look: 'juicer',
    cheer: 'No pulp today!',
    ouch: 'Freshly squeezed!',
    s: 212,
    lat: -8,
    r: 1.7,
    up: 8,
    run: 2,
    every: 6,
    delay: 2,
  },
  {
    kind: 'drop',
    look: 'juicer',
    cheer: 'No pulp today!',
    ouch: 'Freshly squeezed!',
    s: 234,
    lat: -8,
    r: 1.7,
    up: 8,
    run: 2,
    every: 6,
    delay: 4,
  },
  {
    kind: 'spinner',
    look: 'brush',
    cheer: 'Squeaky clean!',
    ouch: 'Scrub-a-dub!',
    s: 222,
    lat: -2.8,
    len: 4.6,
    r: 0.6,
    every: 3,
  },
  {
    kind: 'roll',
    look: 'loose',
    cheer: 'Hopped it!',
    ouch: 'Fruit punch!',
    s: 250,
    s1: 200,
    lat: 7.4,
    r: 0.9,
    speed: 8,
    weave: 1.8,
    every: 13,
  },
  // Orange Hill: the truck at the top has lost its load.
  {
    kind: 'roll',
    look: 'orange',
    cheer: 'Vitamin C ya!',
    ouch: 'Citrus smack!',
    s: 488,
    s1: 306,
    r: 3,
    tall: 6,
    speed: 13,
    bounce: 1.7,
    lanes: [-4.5, 0, 4],
    weave: 1.2,
    every: 20,
  },
  {
    kind: 'roll',
    look: 'orange',
    cheer: 'Vitamin C ya!',
    ouch: 'Citrus smack!',
    s: 488,
    s1: 306,
    r: 3,
    tall: 6,
    speed: 13,
    bounce: 1.7,
    lanes: [4, -3, 2],
    weave: 1.2,
    every: 20,
    delay: 6.7,
  },
  {
    kind: 'roll',
    look: 'orange',
    cheer: 'Vitamin C ya!',
    ouch: 'Citrus smack!',
    s: 488,
    s1: 306,
    r: 3,
    tall: 6,
    speed: 13,
    bounce: 1.7,
    lanes: [-1, 4.5, -4],
    weave: 1.2,
    every: 20,
    delay: 13.4,
    lap1: 1,
  },
  // Its children try to keep up.
  {
    kind: 'roll',
    look: 'baby',
    cheer: 'Too cute to hit!',
    ouch: 'Baby orange!',
    s: 488,
    s1: 306,
    r: 1.05,
    speed: 13,
    bounce: 1.3,
    lanes: [1, 5.5, -2],
    weave: 2.4,
    every: 20,
    delay: 1.1,
  },
  {
    kind: 'roll',
    look: 'baby',
    cheer: 'Too cute to hit!',
    ouch: 'Baby orange!',
    s: 488,
    s1: 306,
    r: 1.05,
    speed: 13,
    bounce: 1,
    lanes: [-2, 2, -4],
    weave: 2.4,
    every: 20,
    delay: 7.9,
  },
  {
    kind: 'roll',
    look: 'tire',
    cheer: 'Tire-less!',
    ouch: 'Flat out!',
    s: 488,
    s1: 306,
    r: 1.3,
    speed: 16,
    bounce: 1.6,
    lanes: [-5, 0, 5],
    weave: 3,
    every: 20,
    delay: 13.4,
    lap0: 2,
    lap1: 2,
  },
  {
    kind: 'roll',
    look: 'olive',
    cheer: 'Olive that!',
    ouch: 'Olive oops!',
    s: 488,
    s1: 306,
    r: 2.4,
    speed: 11,
    bounce: 2.2,
    lanes: [-4, 4],
    weave: 1,
    every: 25,
    delay: 13.4,
    lap0: 3,
  },
  {
    kind: 'patrol',
    look: 'cow',
    cheer: 'Moo-ve over!',
    ouch: 'Beg your pardon!',
    s: 424,
    wide: 9,
    r: 1.2,
    len: 2.6,
    every: 11,
  },
  // Blossom Leap.
  {
    kind: 'escort',
    look: 'plane',
    cheer: 'Wing buddy!',
    s: 548,
    s1: 752,
    speed: 23,
    y: 27,
    sway: [
      [548, 0],
      [620, 4],
      [690, -3],
      [752, 0],
    ],
    r: 1.6,
    len: 7,
    fx: 'none',
    draft: 6,
    every: 14,
  },
  // A balloon with no idea where it is going.
  {
    kind: 'swim',
    look: 'drifter',
    cheer: 'Threaded it!',
    ouch: 'Boing!',
    // Soft: it bounces a glider aside. A solid one would stop it in the air.
    fx: 'push',
    power: 9,
    s: 628,
    y: 20,
    wide: 26,
    r: 3,
    tall: 9,
    run: 8,
    every: 14,
  },
  {
    kind: 'swoop',
    look: 'jay',
    cheer: 'Kept your lunch!',
    ouch: 'Jay walked!',
    s: 604,
    y: 17,
    lat: 2,
    every: 7,
    delay: 3.5,
  },
  {
    kind: 'swoop',
    look: 'jay',
    cheer: 'Kept your lunch!',
    ouch: 'Jay walked!',
    s: 676,
    y: 15,
    lat: 0,
    every: 7,
  },
  // Friant-Kern Canal: two gates take turns. There is room to dive under.
  {
    kind: 'swim',
    look: 'gate',
    cheer: 'Slipped through!',
    ouch: 'Gate crasher!',
    s: 865,
    lat: -0.7,
    wide: 0,
    len: 7.2,
    r: 0.5,
    y: -2.6,
    tall: 9,
    run: 2.6,
    every: 6.4,
    warn: 1.4,
  },
  {
    kind: 'swim',
    look: 'gate',
    cheer: 'Slipped through!',
    ouch: 'Gate crasher!',
    s: 865,
    lat: -9.3,
    wide: 0,
    len: 7.2,
    r: 0.5,
    y: -2.6,
    tall: 9,
    run: 2.6,
    every: 6.4,
    warn: 1.4,
    delay: 3.2,
  },
  {
    kind: 'swim',
    look: 'turtle',
    cheer: 'Slow and dizzy!',
    ouch: 'Turtle bump!',
    s: 900,
    s1: 796,
    lat: -7,
    y: -1.2,
    r: 1.3,
    run: 13,
    every: 19,
  },
  {
    kind: 'swim',
    look: 'carp',
    cheer: 'Fishy business!',
    ouch: 'Holy carp!',
    s: 882,
    y: -4,
    wide: 22,
    run: 3.4,
    every: 6,
  },
  // Wind Machine Grove.
  {
    kind: 'zone',
    look: 'spray',
    s: 972,
    s1: 992,
    lat: -7.6,
    wide: 8,
    grip: 0.7,
    lap1: 2,
  },
  {
    kind: 'wind',
    look: 'fan',
    ouch: 'Hair-raising!',
    s: 980,
    s1: 1000,
    across: 7,
    side: 0,
    run: 2.6,
    every: 5.5,
    lap0: 3,
  },
  {
    kind: 'wind',
    look: 'fan',
    ouch: 'Hair-raising!',
    s: 1032,
    s1: 1056,
    across: 7,
    side: 0,
    run: 2.6,
    every: 5.5,
    delay: 2.5,
    lap0: 3,
  },
  {
    kind: 'zone',
    look: 'ice',
    s: 958,
    s1: 972,
    lat: -8,
    wide: 5,
    grip: 0.4,
    lap0: 3,
  },
  {
    kind: 'zone',
    look: 'ice',
    s: 1006,
    s1: 1020,
    lat: 7,
    wide: 6,
    grip: 0.4,
    lap0: 3,
  },
  {
    kind: 'zone',
    look: 'ice',
    s: 1116,
    s1: 1132,
    lat: 4,
    wide: 6,
    grip: 0.4,
    lap0: 3,
  },
  // Olive Bend: sprinklers, and two machines that shake the olives down.
  {
    kind: 'zone',
    look: 'spray',
    s: 1070,
    s1: 1090,
    lat: 4.8,
    wide: 8,
    grip: 0.78,
    lap1: 2,
  },
  {
    kind: 'drop',
    look: 'bigolive',
    cheer: 'Extra virgin line!',
    ouch: 'Olive on the head!',
    s: 1113,
    s1: 1088,
    lat: -3.4,
    r: 1.3,
    up: 11,
    every: 9,
  },
  {
    kind: 'drop',
    look: 'bigolive',
    cheer: 'Extra virgin line!',
    ouch: 'Olive on the head!',
    s: 1111,
    s1: 1086,
    lat: 2.6,
    r: 1.3,
    up: 11,
    every: 9,
    delay: 4.5,
  },
  // Rubber ducks on their way from the canal to the fountain.
  {
    kind: 'patrol',
    look: 'ducks',
    cheer: 'Duck dodged!',
    ouch: 'Quack!',
    s: 1237,
    wide: 13,
    r: 0.9,
    len: 6.4,
    every: 17,
  },
  // Olive Bend: "Student driver".
  {
    kind: 'escort',
    look: 'tractor',
    cheer: 'Class dismissed!',
    ouch: "He's still learning!",
    s: 1054,
    s1: 1160,
    speed: 6,
    sway: [
      [1054, 5],
      [1080, 2],
      [1106, 5.5],
      [1132, 2],
      [1160, 6],
    ],
    r: 1.3,
    len: 8,
    tall: 3,
    draft: 2.4,
    every: 25,
  },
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
  flat: (s) => (s > 150 && s < 274) || (s > 1160 && s < 1220),
  fittings: {
    ramps: [
      { s: 252, length: 14, vy: 4.4, lat0: 3.4, lat1: 11.4 },
      { s: 904, length: 18, vy: 4.6 },
      { s: RAIL - 14, length: 14, vy: 6.4 },
    ],
    glide: [{ s: LIP, vy: 3.4 }],
    // Warm air off the orchard lifts a low flyer back to the high rings.
    updrafts: [{ s: 594, lateral: -8, radius: 6, lift: 7 }],
    rings: [
      // High, behind the plane.
      ring(572, 0, 31.4),
      ring(606, 3, 29.6),
      ring(640, 3, 27.6),
      ring(676, -2, 25.6),
      ring(712, -2, 23.6),
      ring(740, -2, 15),
      // Low: a dive between the treetops.
      ring(570, -3, 25),
      ring(600, -3, 17.6),
      ring(630, 2, 13.4),
      // Under water: up past the gates or down through the siphon.
      ring(836, -2, -1.6),
      ring(878, -3, -1.8),
      ring(842, 8.8, -4.4),
      ring(866, 8.8, -5),
      ring(904, 0, -2.2),
    ],
    pads: [
      pad(166, -3.4, 2.2),
      pad(296, 0),
      pad(372, 11.4),
      pad(510, 1, 2.8),
      pad(716, 0, 2.4),
      pad(1046, -3.5, 2.4),
      pad(1162, 0, 2.4),
      pad(1256, 0),
    ],
    water: [{ s0: WATER0, s1: WATER1, yMin: -8.4, yMax: 0 }],
    falls: [
      { s0: LIP, s1: FLUME, drop: 6 },
      { s0: RAIL, s1: RAIL + 8, drop: 6 },
    ],
    decks: DECKS,
    blocks: BLOCKS,
    currents: [
      { s0: 842, s1: 892, lateral: 8.8, y: -4.6, radius: 3.4 },
      // The water rushes on behind the gates.
      { s0: 866, s1: 904, lateral: -3, y: -2.6, radius: 3.4 },
    ],
    air: [
      {
        s0: LIP - 8,
        s1: 770,
        ceil: [
          [LIP - 8, 36],
          [690, 33],
          [732, 21],
          [754, 10],
          [770, 4],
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
    { s: 26, back: 24, side: -5, up: 7 },
    { s: 116, back: 26, side: 13, up: 9 },
    { s: 214, back: 30, side: 5, up: 7 },
    { s: 356, back: 22, side: 16, up: 10 },
    { s: 496, back: 26, side: 10, up: 9 },
    { s: 600, back: 40, side: -16, up: 26 },
    { s: 712, back: 30, side: 20, up: 16 },
    { s: 846, back: 24, side: -8, up: 13 },
    { s: 984, back: 30, side: 10, up: 9 },
    { s: 1090, back: 26, side: -20, up: 12 },
    { s: 1190, back: 24, side: -14, up: 9 },
  ],
})
