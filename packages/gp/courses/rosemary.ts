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
const LAP = 1260

/** Places that the view asks for by name. */
export const ROSEMARY = {
  /** The glass doors at the back of the house, and the front door. */
  patio: 1214,
  door: 62,
  /** Foot of the front steps. */
  steps: 80,
  lawn: [98, 132],
  street: [104, 244],
  hedge: [168, 230],
  gardens: [160, 236],
  pitch: [252, 366],
  goal: 362,
  tunnel: [396, 418],
  first: 446,
  machine: 506,
  second: 520,
  third: 574,
  /** The batter's box beside the slide. */
  box: [596, 644],
  bat: 632,
  drain: [650, 744],
  pier: [700, 722],
  crest: 768,
  shore: 826,
  water: [840, 1014],
  path: [826, 1022],
  bridge: [930, 952],
  garden: [1026, 1112],
  fence: 1124,
  pool: [1142, 1164],
} as const

// Clockwise from the rug, facing north; then left round the bases.
const LEGS: readonly Leg[] = [
  { len: 92 }, // the hall, the steps and the driveway
  { r: 32, deg: 88 }, // onto Rosemary Row
  { len: 28 },
  { r: 80, deg: -30 },
  { len: 14 },
  { r: 80, deg: 32 },
  { len: 126, flex: true }, // Soccer Field
  { r: 36, deg: -90 }, // Dugout tunnel
  { len: 66 }, // first to second
  { r: 33, deg: -90 },
  { len: 10 }, // second to third
  { r: 33, deg: -90 },
  { len: 48 }, // third to home
  { len: 130 }, // Home Run
  { r: 90, deg: 74 }, // The Creek
  { len: 6 },
  { r: 56, deg: -56 },
  { len: 34, flex: true },
  { r: 62, deg: 44 },
  { len: 14 },
  { r: 44, deg: 76 }, // Vegetable Garden
  { r: 60, deg: 26 },
  { len: 62 }, // Back Fence and the pool
  { r: 60, deg: 16 },
  { len: 70 }, // the patio and the living room
]

const SECTIONS: GpSection[] = [
  { key: 'house', name: 'The Living Room', s0: 0, s1: 80 },
  { key: 'row', name: 'Rosemary Row', s0: 80, s1: 246 },
  { key: 'soccer', name: 'The Big Match', s0: 246, s1: 388 },
  { key: 'diamond', name: 'The Diamond', s0: 388, s1: 622 },
  { key: 'homerun', name: 'Home Run!', s0: 622, s1: 822 },
  { key: 'creek', name: 'The Little Creek', s0: 822, s1: 1024 },
  { key: 'garden', name: 'Veggie Patch', s0: 1024, s1: 1120 },
  { key: 'yard', name: 'Cannonball!', s0: 1120, s1: LAP },
]

const ROAD_Y: Keys = [
  [0, 8],
  [58, 8],
  [62, 8.3],
  [80, 4.6],
  [100, 4],
  [146, 4.4],
  [184, 7.2],
  [204, 6.8],
  [236, 11.4],
  [246, 12.4],
  [256, 12],
  [366, 12],
  [380, 12.4],
  [396, 11],
  [418, 11.4],
  [444, 15.4],
  [606, 15.4],
  [616, 15.2],
  [648, 6],
  [664, 5.2],
  [736, 4.6],
  [746, 5.4],
  [766, 8.6],
  [772, 8.6],
  [800, 2.2],
  [820, 0.9],
  [836, 0.7],
  [846, -1.4],
  [862, -5],
  [900, -5.8],
  [970, -5.2],
  [990, -4.6],
  [1014, 0.8],
  [1036, 2.6],
  [1076, 9],
  [1108, 11.8],
  [1122, 13],
  [1126, 12.6],
  [1138, 8.2],
  [1146, 8],
  [LAP, 8],
]

/** Smoothing half-width in metres. Ramps and lips stay crisp. */
const ROAD_SOFT: Keys = [
  [0, 4],
  [56, 1.5],
  [64, 2],
  [84, 6],
  [100, 9],
  [230, 6],
  [240, 2],
  [252, 2],
  [270, 8],
  [430, 8],
  [600, 5],
  [640, 5],
  [680, 6],
  [820, 6],
  [1000, 5],
  [1014, 3],
  [1030, 8],
  [1106, 6],
  [1120, 1.5],
  [1140, 2],
  [1156, 4],
  [LAP, 4],
]

const HOUSE = 11
const LEFT_W: Keys = [
  [0, HOUSE],
  [50, HOUSE],
  [60, 8],
  [80, 8],
  [92, 9.5],
  [240, 9.5],
  [256, 14],
  [352, 14],
  [364, 9.5],
  [390, 8.6],
  [424, 8.6],
  [440, 9],
  [588, 9.5],
  [600, 13],
  [744, 12.6],
  [760, 14],
  [830, 12],
  [1008, 12],
  [1026, 9],
  [1120, 9],
  [1136, 11],
  [LAP, HOUSE],
]

const RIGHT_W: Keys = [
  [0, HOUSE],
  [50, HOUSE],
  [60, 8],
  [80, 8],
  [92, 9.5],
  [142, 9.5],
  [156, 19.5],
  [170, 19.5],
  // Room to land: the street bends away under the first trampoline.
  [182, 21.4],
  [196, 21.4],
  [210, 19.5],
  [232, 19.5],
  [242, 9.5],
  [256, 14],
  [352, 14],
  [364, 9.5],
  [390, 8.6],
  [424, 8.6],
  [440, 9],
  [588, 9.5],
  [606, 10],
  [744, 12.6],
  [760, 14],
  [830, 15],
  [1008, 15],
  [1026, 9],
  [1120, 9],
  [1136, 11],
  [LAP, HOUSE],
]

/** Height of the road, for decks that leave it. */
const yAt = (s: number) => heightAt({ lap: LAP, y: ROAD_Y, soft: ROAD_SOFT }, s)

const within = (s: number, [a, b]: readonly number[]) => s >= a && s <= b

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  const R = ROSEMARY
  // Walls stand right at the edge indoors and in the tunnels.
  const tight = () => (a.leftShoulder = a.rightShoulder = 0.4)
  if (s < R.steps || s >= R.patio - 4) {
    tight()
    if (s > 52 && s <= 66) a.zones |= GP_ZONE.ramp
  } else if (s < 246) {
    if (within(s, R.lawn)) {
      // Across the front lawn, inside the bend.
      a.rightShoulder = 5
      a.zones |= GP_ZONE.shortcut
    }
    a.line = s < 140 ? 3 : 0
    if (s > 238) a.zones |= GP_ZONE.ramp
  } else if (s < 388) a.line = s > 366 ? -3 : s > 318 ? 5 : 0
  else if (s < 622) {
    if (within(s, R.tunnel)) tight()
    a.line = s > 430 && s < 596 ? -3 : 0
    if (s >= 494 && s <= 520) {
      // Cut the corner at second base.
      a.leftShoulder = 4.5
      a.zones |= GP_ZONE.shortcut
    }
  } else if (s < R.shore) {
    if (within(s, [R.drain[0] - 6, R.drain[1]])) tight()
    if (s >= 648) a.zones |= GP_ZONE.glide
    if (within(s, [758, 772])) a.zones |= GP_ZONE.ramp
    a.line = s < 700 ? 4 : 0
  } else if (s < R.water[1]) {
    a.wall = 'cliff'
    if (s < 850) a.zones |= GP_ZONE.glide
    if (s >= R.water[0]) {
      a.level = -1
      a.surface = 'water'
      a.zones |= GP_ZONE.water
      a.line = -3
    }
    if (s >= 992) a.zones |= GP_ZONE.ramp
  } else if (s < R.garden[1]) {
    a.line = 5
    if (s < 1022) a.zones |= GP_ZONE.ramp
  } else if (s < R.patio) {
    if (s < R.fence) a.zones |= GP_ZONE.ramp
  }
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
    rise: steps(s0, s1, 4).map((s) => [s, Math.max(0, top(s) - yAt(s))]),
  }
}

const DECKS: GpDeck[] = [
  // A terrace of front gardens beside the street.
  deck(
    ROSEMARY.gardens[0],
    ROSEMARY.gardens[1],
    [10.6, 20.4],
    false,
    (s) =>
      Math.min(0.35, (s - ROSEMARY.gardens[0]) * 0.05, (236 - s) * 0.05) +
      yAt(s),
  ),
  // The batter's box: level while the road beside it slides away.
  deck(ROSEMARY.box[0], ROSEMARY.box[1], [-13.4, -1.8], true, (s) =>
    s < 608 ? 0 : 15.4,
  ),
  // The bike path beside the creek.
  deck(ROSEMARY.path[0], ROSEMARY.path[1], [5.6, 15.4], false, (s) =>
    s < 834 ? yAt(s) + (s - 826) * 0.05 : s > 1010 ? 1 : 1.2,
  ),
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
  {
    s0: ROSEMARY.pier[0],
    s1: ROSEMARY.pier[1],
    lat0: -1,
    lat1: 1,
    top: 11,
    look: 'pier',
  },
  // The old bridge over the creek stands on one leg.
  {
    s0: ROSEMARY.bridge[0],
    s1: ROSEMARY.bridge[1],
    lat0: -4.4,
    lat1: -2.4,
    top: 1,
    look: 'arch',
  },
]

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 90, lanes: [-6, -2, 2, 6] },
    { id: 1, s: 240, lanes: [-6, -2, 2, 6] },
    { id: 2, s: 384, lanes: [-5.4, -1.8, 1.8, 5.4] },
    { id: 3, s: 548, lanes: [-6, -2, 2, 6] },
    { id: 4, s: 730, lanes: [-4, 0, 4], y: 21 },
    { id: 5, s: 748, lanes: [-9, -3, 3, 9] },
    { id: 6, s: 908, lanes: [2, -1.6, -5.2, -8.8], y: -3 },
    { id: 7, s: 908, lanes: [7.4, 10.4, 13.4], y: 1.2 },
    { id: 8, s: 1030, lanes: [-5.4, -1.8, 1.8, 5.4] },
    { id: 9, s: 1184, lanes: [-6, -2, 2, 6] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  row(4, 30, 6, () => 0)
  row(4, 106, 7, () => 7)
  row(5, 262, 14, (i) => (i % 2 ? 4 : -4))
  row(4, 454, 7, () => -4)
  row(4, 580, 6, () => -6)
  row(4, 654, 9, () => 5.5)
  row(4, 778, 8, () => 0)
  row(
    6,
    866,
    8,
    (i) => -3 + Math.sin(i * 0.9) * 3,
    (i) => -3 - i * 0.2,
  )
  row(
    7,
    962,
    4.4,
    () => -4.6,
    () => -2.6,
  )
  row(6, 850, 9, () => 10.4)
  row(5, 1048, 8, () => 4)
  row(4, 1196, 7, () => 0)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: 300, kind: 'split' },
  { s: 600, kind: 'split' },
  { s: 960, kind: 'split' },
  { s: 0, kind: 'lap' },
]

/** Height above the creek bed of something that stands on the bike path. */
const onPath = (s: number) => 1.2 - yAt(s)

const HOUSE_LIFE: GpHazardPlan[] = [
  // The cat is up the tree again, so down come the ornaments.
  {
    kind: 'drop',
    look: 'ornament',
    ouch: 'Jingled!',
    s: 10,
    s1: 40,
    lanes: [5, -1, 2],
    r: 1.1,
    up: 9,
    bounce: 1.4,
    every: 6,
    lap0: 2,
  },
  {
    kind: 'cross',
    look: 'train',
    ouch: 'Choo-choosed!',
    s: 32,
    len: 9,
    speed: 8,
    every: 9,
    lap0: 2,
  },
  {
    kind: 'patrol',
    look: 'vacuum',
    ouch: 'Vacuumed!',
    s: 47,
    wide: 9,
    every: 6,
    r: 1.3,
    tall: 0.8,
    fx: 'launch',
    power: 6,
  },
  {
    kind: 'spring',
    look: 'sofa',
    cheer: 'Sofa jump!',
    s: 1232,
    lat: -8,
    r: 2.7,
    power: 9,
  },
]

const STREET_LIFE: GpHazardPlan[] = [
  // Saturday morning is for watering the lawn.
  {
    kind: 'wind',
    look: 'sprinkler',
    ouch: 'Sprinkled!',
    s: 100,
    s1: 134,
    lat: 12,
    wide: 10,
    across: -5,
    run: 2,
    every: 4.4,
    lap1: 1,
  },
  {
    kind: 'patrol',
    look: 'dog',
    ouch: 'Good boy!',
    s: 184,
    lat: -1,
    wide: 11,
    every: 5,
    r: 1,
  },
  // Garbage day, on a hill.
  {
    kind: 'roll',
    look: 'bin',
    ouch: 'Trash talked!',
    s: 236,
    s1: 176,
    lanes: [-6, -2, 3],
    speed: 10,
    r: 1.1,
    bounce: 0.8,
    every: 9.4,
    warn: 1.2,
    lap0: 2,
  },
  // Trampolines in the front gardens.
  ...[176, 195, 214].map((s): GpHazardPlan => ({
    kind: 'spring',
    look: 'trampoline',
    cheer: 'Boing!',
    s,
    lat: 15,
    r: 2.3,
    power: 9,
  })),
]

const FIELD_LIFE: GpHazardPlan[] = [
  // Dribble round the cones.
  ...[-5, 1, 7, -5, 1].map((lat, i): GpHazardPlan => ({
    kind: 'patrol',
    look: 'cone',
    ouch: 'Coned!',
    s: 268 + i * 12,
    lat,
    wide: 0,
    // They tip over instead of standing in the way.
    fx: 'slow',
    r: 1.2,
    tall: 3,
  })),
  ...[0, 7, 3.5].map((delay, i): GpHazardPlan => ({
    kind: 'roll',
    look: 'soccer',
    ouch: 'Header!',
    s: 350,
    s1: 258,
    lanes: [
      [-8, 0, 7],
      [6, -4, 9],
      [0, 8, -9],
    ][i],
    weave: i === 1 ? 4 : 0,
    speed: 10,
    r: [2.4, 2, 2.8][i],
    bounce: [5, 0, 6][i],
    every: 14,
    delay,
    lap0: i === 2 ? 2 : 1,
  })),
  {
    kind: 'patrol',
    look: 'keeper',
    ouch: 'Saved!',
    s: 353,
    wide: 8,
    every: 4,
    r: 1.7,
    tall: 6,
  },
]

const DIAMOND_LIFE: GpHazardPlan[] = [
  ...[0, 4.2].map((delay, i): GpHazardPlan => ({
    kind: 'roll',
    look: 'baseball',
    ouch: 'Steee-rike!',
    s: ROSEMARY.machine - 4,
    s1: 430,
    lanes: i ? [5, -5, 0] : [-5, 0, 5],
    speed: 14,
    r: 1.2,
    bounce: 1.3 + i,
    every: 8.4,
    warn: 1.2,
    delay,
    lap0: 1 + i,
  })),
  // Ketchup leads. Mustard says it was a false start.
  {
    kind: 'escort',
    look: 'sauces',
    ouch: 'Relished!',
    s: 526,
    s1: 600,
    // Along the outside, clear of the way that most take.
    lat: 6.6,
    speed: 14,
    r: 0.9,
    len: 5,
    tall: 2.4,
    draft: 3,
    power: 1.14,
    every: 9,
    warn: 1.2,
  },
  // Somebody always says that they have got it.
  {
    kind: 'drop',
    look: 'popfly',
    ouch: 'Fly ball!',
    s: 528,
    s1: 542,
    lanes: [-4, 3, -1],
    r: 1.2,
    up: 18,
    bounce: 1.6,
    every: 5,
  },
  {
    kind: 'cross',
    look: 'slider',
    ouch: 'Safe!',
    s: 567,
    len: 4,
    r: 0.9,
    speed: 11,
    every: 7,
    lap0: 2,
  },
  // The giant bat. It is always there, so nobody in its lane stays down.
  {
    kind: 'spring',
    look: 'bat',
    cheer: 'Home run!',
    s: ROSEMARY.bat,
    lat: -7.6,
    r: 6.6,
    power: 24,
  },
]

const HOMERUN_LIFE: GpHazardPlan[] = [
  // Every ball that this neighborhood ever lost is down the drain.
  ...[0, 5.5].map((delay, i): GpHazardPlan => ({
    kind: 'roll',
    look: 'lostball',
    ouch: 'Tennis, anyone?',
    s: 654,
    s1: 742,
    lanes: i ? [6, -6] : [-6, 6],
    speed: 13,
    r: 1.5,
    bounce: 2,
    every: 11,
    delay,
  })),
  {
    kind: 'swoop',
    look: 'bats',
    ouch: 'Bat attack!',
    s: 690,
    lat: 5,
    wide: 22,
    every: 6,
    lap0: 2,
  },
  {
    kind: 'swoop',
    look: 'gull',
    ouch: 'Mine!',
    s: 742,
    y: 20.6,
    lat: 2,
    wide: 34,
    r: 1.6,
    run: 2.2,
    every: 5,
  },
]

const CREEK_LIFE: GpHazardPlan[] = [
  // Mother duck, five ducklings and right of way.
  {
    kind: 'swim',
    look: 'ducks',
    ouch: 'Quacked!',
    s: 884,
    y: -0.3,
    lat: -3.4,
    wide: 22,
    len: 7,
    r: 1,
    run: 5,
    every: 7,
  },
  {
    kind: 'swim',
    look: 'turtle',
    ouch: 'Turtled!',
    s: 918,
    y: -3.4,
    lat: -3.4,
    wide: 18,
    len: 3,
    r: 1.4,
    run: 5,
    every: 8,
    delay: 3,
  },
  {
    kind: 'patrol',
    look: 'crawdad',
    ouch: 'Pinched!',
    s: 972,
    lat: -3.6,
    wide: 9,
    every: 5,
    r: 1.6,
    tall: 2.6,
  },
  {
    kind: 'patrol',
    look: 'frog',
    ouch: 'Ribbit!',
    s: 940,
    lat: 10.4,
    wide: 6,
    every: 4,
    r: 1.2,
    tall: 1.8,
    up: onPath(940),
  },
  {
    kind: 'spring',
    look: 'plank',
    cheer: 'Sproing!',
    s: 980,
    lat: 10.4,
    r: 2.6,
    power: 9,
    up: onPath(980),
  },
]

const HOME_LIFE: GpHazardPlan[] = [
  {
    kind: 'spinner',
    look: 'scarecrow',
    ouch: 'Hay there!',
    s: 1056,
    len: 5,
    every: 3.6,
    up: 1,
  },
  {
    kind: 'roll',
    look: 'pumpkin',
    ouch: 'Squashed!',
    s: 1106,
    s1: 1034,
    lanes: [-5, 5, 0],
    speed: 10,
    r: 1.5,
    bounce: 1,
    every: 11.6,
    lap0: 2,
  },
  {
    kind: 'cross',
    look: 'roadrunner',
    ouch: 'Outrun!',
    s: 1086,
    len: 2.6,
    r: 0.9,
    speed: 13,
    every: 5.4,
  },
  {
    kind: 'zone',
    look: 'pool',
    s: ROSEMARY.pool[0],
    s1: ROSEMARY.pool[1],
    lat: -1.5,
    wide: 12,
    pace: 0.86,
  },
  {
    kind: 'roll',
    look: 'beachball',
    ouch: 'Bonk!',
    s: 1196,
    s1: 1136,
    lat: 0,
    wide: 14,
    speed: 8,
    r: 1.9,
    bounce: 4,
    every: 12,
  },
]

const HAZARDS: GpHazardPlan[] = [
  ...HOUSE_LIFE,
  ...STREET_LIFE,
  ...FIELD_LIFE,
  ...DIAMOND_LIFE,
  ...HOMERUN_LIFE,
  ...CREEK_LIFE,
  ...HOME_LIFE,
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
  flat: (s) => s < 90 || (s > 150 && s < 366) || (s > 592 && s < 1034),
  fittings: {
    ramps: [
      { s: 54, length: 8, vy: 5 },
      { s: 239, length: 7, vy: 6.4 },
      { s: 758, length: 9, vy: 7.6 },
      { s: 1000, length: 14, vy: 5, lat0: -14, lat1: 5.6 },
      { s: 1116, length: 8, vy: 8.4 },
    ],
    glide: [{ s: 647, vy: 9, lat0: -14, lat1: -1.4 }],
    updrafts: [],
    rings: [
      ring(676, -5, 25),
      ring(708, 0, 24),
      ring(744, 4, 20.5),
      ring(780, 0, 16),
      ring(812, -6, 9.6),
      ring(838, -5, 4.4),
    ],
    pads: [
      pad(364, 0, 3),
      pad(660, 5, 3),
      pad(690, 5, 3),
      pad(716, 5, 3),
      pad(746, 0, 4),
    ],
    water: [
      { s0: ROSEMARY.water[0], s1: ROSEMARY.water[1], yMin: -6.6, yMax: 0 },
    ],
    falls: [],
    decks: DECKS,
    blocks: BLOCKS,
    currents: [
      { s0: 862, s1: 896, lateral: -3, y: -3, radius: 3.2 },
      { s0: 926, s1: 956, lateral: -8, y: -3.2, radius: 3.2 },
      { s0: 926, s1: 956, lateral: 1.6, y: -3.2, radius: 3.2 },
      // The last one leads past the treasure.
      { s0: 964, s1: 992, lateral: -4.6, y: -2.6, radius: 3.4 },
    ],
    air: [
      {
        s0: 628,
        s1: 872,
        ceil: [
          [628, 30],
          [740, 30],
          [800, 18],
          [830, 8],
          [850, 4],
          [872, 3],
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
