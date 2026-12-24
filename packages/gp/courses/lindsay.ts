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
/** Where the forklift goes to and fro, just inside the packing house. */
export const FORKLIFT = { s: 176, lat: -4.4, wide: 7.6 }
/** The guard between the express belt and the others. */
export const GUARD = { s0: 226, s1: 304 }
/** Its stamps, station and lateral: by turns right and left, so one can pass. */
export const STAMPS = [
  [248, 9.1],
  [270, 5.8],
  [292, 9.1],
] as const
/** Where the flume breaks off, over the county road, and goes on. */
export const GAP = { s0: 732, s1: 748 }
/** The Juicer squeezes from here on. */
export const JUICER = 786
/** The open grove. */
export const GROVE = { s0: 826, s1: 1112 }
/** Rows of canvas in the hay, and the cutting with the railway. */
export const CANVAS = [1186, 1212, 1238]
export const RAILWAY = { s0: 1246, s1: 1260 }
/** The pond that waters the grove, on the inside of its second bend. */
export const POND = { s0: 1010, s1: 1078, lat0: -26, lat1: -12 }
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
  [326, 51.6],
  [338, 53],
  [350, 53],
  [386, 42],
  [440, 36.6],
  [504, 31.6],
  [544, 29],
  [566, 27.6],
  [640, 20.6],
  [672, 18.6],
  [712, 17.8],
  [GAP.s0 + 1, 18.8],
  [GAP.s0 + 5, 15.4],
  [GAP.s1, 14.4],
  [757, 13],
  [784, 6.2],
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
    if (s > 200) a.line = -2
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

/** Two orchards with a lane for the tractor and a farmyard between them. */
function plantTrees(): Tree[] {
  const out: Tree[] = []
  // Straight rows. Every second one is moved on by half a step.
  for (let row = -3; row <= 2; row++)
    for (let i = 0; i < 7; i++) {
      const s = 850 + i * 14 + (row & 1 ? 7 : 0)
      if (Math.abs(s - TRACTOR) > 4.5 && s < 946)
        out.push({ s, lat: (row + 0.5) * AISLE })
    }
  // Beyond the yard the rows run across at a slant.
  for (let row = -6; row <= 6; row++)
    for (let i = 0; i < 7; i++) {
      const s = 996 + i * 14
      const lat = row * 9.4 + (i - 3) * 3.4
      const wet = s > POND.s0 - 9 && s < POND.s1 + 9 && lat < POND.lat1 + 2.5
      if (s < 1086 && Math.abs(lat) < 23.6 && !wet) out.push({ s, lat })
    }
  return out
}
/** Metres from one row of trees to the next. */
export const AISLE = 8.6
/** Where the first tractor crosses. */
export const TRACTOR = 902
export const TREES = plantTrees()
/** The oldest tree of the valley, in the middle of the farmyard. */
export const FIRST_TREE = { s: 976, lat: 0 }

const BLOCKS: GpBlock[] = [
  { ...GUARD, lat0: 2.9, lat1: 3.9, look: 'guard' },
  // The three chutes.
  { s0: FORK.s0, s1: FORK.s1, lat0: -4.9, lat1: -3.7, look: 'divider' },
  { s0: FORK.s0, s1: FORK.s1, lat0: 3.7, lat1: 4.9, look: 'divider' },
  { ...POND, look: 'pond' },
  { ...PLAZA, lat0: -3.4, lat1: 3.4, look: 'fountain' },
  {
    s0: FIRST_TREE.s - 3.4,
    s1: FIRST_TREE.s + 3.4,
    lat0: -1.5,
    lat1: 1.5,
    look: 'trunk',
  },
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
  const { coins, row, add } = coinRows()
  row(5, 16, 6, () => -5.5)
  row(5, 116, 6, (i) => 6 - i * 0.6)
  // On the slow belt, inside the bend.
  row(6, 228, 14, () => -7.4)
  // Up the wall of the first bank, and down again.
  row(7, 396, 7, (i) => [2, 4.4, 6.2, 7, 6.2, 4.4, 2][i])
  // A lead into each chute; the long one is lined with gold.
  row(3, 546, 5, (i) => -6 - i)
  row(3, 546, 5, (i) => 6 + i)
  row(6, 572, 11, (i) => -11 - (i % 2) * 1.4)
  row(3, 580, 14, () => 0)
  row(5, 652, 7, (i) => [-2, -5, -7, -6, -4][i])
  row(3, 752, 5, () => 0)
  // The grove: every line has something.
  row(5, 838, 8, (i) => [2, 4, 6, 8, AISLE][i])
  row(5, 838, 8, (i) => [-3, -7, -11, -15, -2 * AISLE][i])
  row(4, 886, 9, () => 0)
  row(4, 912, 9, () => -2 * AISLE)
  row(4, 912, 9, () => 2 * AISLE)
  for (const lat of [-7, 7, 16]) row(3, 1003, 14, (i) => lat + i * 3.4)
  row(4, 1052, 8, (i) => -5 + i * 3)
  row(5, 1088, 7, (i) => 12 - i * 2.4)
  // Over the hay, for those who bounce.
  for (const [s, y] of [
    [CANVAS[0], 5.4],
    [CANVAS[1], 9.4],
    [CANVAS[2], 13],
  ])
    for (const lat of [-6, 0, 6]) add(s + 10, lat, y + 5.4)
  row(4, 1304, 8, () => 8.5)
  row(4, 1304, 8, () => -8.5)
  return coins
}

const CRATES: Omit<GpCrate, 'id'>[] = [
  // A wall of them across the first bank.
  ...crateRow(450, 1, 6),
  ...crateRow(453, 1, 3),
  ...crateRow(490, -4, 3),
  // In the short chute.
  ...crateRow(592, 9.8, 2),
  ...crateRow(664, 2, 4),
  ...crateRow(667, 2, 2),
  ...crateRow(702, -4, 2),
  ...crateRow(706, 4, 2),
  // Stacked for the lorry, in the yard and by the hay.
  ...crateRow(956, 8, 4),
  ...crateRow(1118, -7, 2),
]

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: 360, kind: 'split' },
  { s: 700, kind: 'split' },
  { s: 1050, kind: 'split' },
  { s: 0, kind: 'lap' },
]

/** Pads that lie there on one lap only. */
const golden = (at: readonly (readonly [number, number])[], lap: number) =>
  at.map(([s, lat]) => ({
    ...pad(s, lat, 2.4),
    lap0: lap,
    lap1: lap < 3 ? lap : undefined,
  }))

const HAZARDS: GpHazardPlan[] = [
  // Sweet Brier Avenue: the band, and what falls out of the flume above.
  {
    kind: 'patrol',
    look: 'band',
    cheer: 'Encore!',
    ouch: 'Wrong note!',
    s: 58,
    s1: 92,
    lat: 7,
    len: 9,
    r: 1.1,
    every: 30,
    lap1: 2,
  },
  {
    kind: 'drop',
    look: 'baby',
    cheer: 'Fresh from the sky!',
    ouch: 'Fruit punch!',
    s: 36,
    s1: 8,
    lat: 0,
    wide: 12,
    r: 1,
    up: 7,
    run: 4.4,
    every: 8,
  },
  // The tower's orange rolls all the way down the avenue behind the leaders.
  {
    kind: 'escort',
    look: 'tower',
    cheer: 'Outran the orange!',
    ouch: 'Orange you sorry?',
    // In sight from the jump over the railway on.
    s: 1298,
    s1: LAP + 122,
    speed: 20,
    warn: 2.4,
    sway: [
      [1298, -6],
      [1306, -8.4],
      [1330, -8.4],
      [1348, -2],
      [LAP + 30, 3],
      [LAP + 80, -3],
      [LAP + 122, 2],
    ],
    r: 3,
    len: 6,
    tall: 6,
    draft: 3.6,
    power: 1.18,
    every: 17,
    lap0: 3,
  },
  // The packing house: three belts go round the hall.
  {
    kind: 'zone',
    look: 'express',
    s: 198,
    s1: 330,
    lat: 7.3,
    wide: 7,
    pace: 1.36,
  },
  {
    kind: 'zone',
    look: 'slow',
    s: 198,
    s1: 330,
    lat: -7.3,
    wide: 7,
    pace: 0.86,
  },
  ...STAMPS.map(([s, lat], i): GpHazardPlan => ({
    kind: 'drop',
    look: 'stamp',
    cheer: 'Grade A!',
    ouch: 'Second choice!',
    s,
    lat,
    r: 1.7,
    tall: 6,
    up: 7,
    run: 1.7,
    every: 5.1,
    delay: i * 1.3,
  })),
  {
    kind: 'spinner',
    look: 'brush',
    cheer: 'Squeaky clean!',
    ouch: 'Scrub-a-dub!',
    s: 290,
    lat: -6.3,
    len: 5,
    r: 0.6,
    every: 2.6,
  },
  {
    kind: 'patrol',
    look: 'forklift',
    cheer: 'Beep beep!',
    ouch: 'Mind the forks!',
    // It keeps to a painted lane. The inside of the bend is always free, and
    // an arrow on the floor shows the way there.
    s: FORKLIFT.s,
    lat: FORKLIFT.lat,
    wide: FORKLIFT.wide,
    r: 1.3,
    len: 3.4,
    every: 9,
  },
  {
    kind: 'roll',
    look: 'loose',
    cheer: 'Not my size!',
    ouch: 'Bowled over!',
    s: 272,
    s1: 204,
    lat: -2,
    wide: 9,
    r: 0.9,
    speed: 9,
    bounce: 0.6,
    weave: 1,
    every: 21,
  },
  // The Orange Run: tyres and crates to bounce off, and other oranges.
  ...[
    [516, -5],
    [526, 1.6],
    [538, -3.4],
  ].map(([s, lat]): GpHazardPlan => ({
    kind: 'bumper',
    look: 'tyre',
    cheer: 'Boing!',
    s,
    lat,
    r: 1.1,
    power: 7,
  })),
  ...[
    [580, 7.6],
    [606, 11.6],
  ].map(([s, lat]): GpHazardPlan => ({
    kind: 'bumper',
    look: 'post',
    cheer: 'Boing!',
    s,
    lat,
    r: 0.7,
    power: 6,
  })),
  ...[0, 1].map((i): GpHazardPlan => ({
    kind: 'roll',
    look: 'orange',
    fx: 'kick',
    power: 6,
    cheer: 'Boing!',
    s: 384,
    s1: 506,
    r: 1.9,
    tall: 3.8,
    speed: 17,
    weave: 3,
    lanes: [-3, 0, 3],
    every: 14,
    delay: i * 7,
  })),
  // The tank is not quite empty.
  {
    kind: 'zone',
    look: 'puddle',
    s: FORK.s0 + 4,
    s1: FORK.s1 - 4,
    lat: 0,
    wide: 7,
    pace: 0.78,
  },
  // Whoever takes the short cut through it meets those who live there.
  ...[
    [585, -2.3],
    [602, 2.4],
    [619, -2.2],
  ].map(([s, lat]): GpHazardPlan => ({
    kind: 'bumper',
    look: 'duck',
    cheer: 'Quack!',
    s,
    lat,
    r: 0.8,
    power: 6,
  })),
  // The grove.
  {
    kind: 'cross',
    look: 'tractor',
    cheer: 'Class dismissed!',
    ouch: "He's still learning!",
    s: TRACTOR,
    r: 1.3,
    len: 9,
    tall: 3,
    speed: 6.5,
    side: 0,
    every: 17,
  },
  {
    kind: 'cross',
    look: 'tractor',
    cheer: 'Class dismissed!',
    ouch: "He's still learning!",
    s: 1045,
    r: 1.3,
    len: 9,
    tall: 3,
    speed: 7.5,
    side: 0,
    every: 15,
    delay: 5,
    lap0: 2,
  },
  ...[
    [962, -15, 8, 13],
    [983, 13, 12, 17],
    [1088, -4, 8, 12],
  ].map(([s, lat, wide, every]): GpHazardPlan => ({
    kind: 'patrol',
    look: 'cow',
    cheer: 'Moo-ve over!',
    ouch: 'Beg your pardon!',
    s,
    lat,
    wide,
    r: 1.2,
    len: 2.6,
    every,
  })),
  {
    kind: 'wind',
    look: 'fan',
    ouch: 'Hair-raising!',
    s: 950,
    s1: 992,
    across: 5,
    side: 0,
    run: 3.4,
    every: 8,
    lap1: 2,
  },
  {
    kind: 'wind',
    look: 'fan',
    ouch: 'Hair-raising!',
    s: 944,
    s1: 1000,
    across: 8,
    side: 0,
    run: 3.6,
    every: 7,
    lap0: 3,
  },
  // The secret of the grove: a dinner bell at the far end of the yard.
  {
    kind: 'bumper',
    look: 'bell',
    cheer: 'Dinner bell!',
    s: 957,
    lat: 24.2,
    r: 0.8,
    power: 7,
  },
  // Which line is quickest changes with every lap.
  ...(
    [
      // The short way round is ploughed and wet, and frozen hard in the end.
      ['mud', 836, 884, -19.5, 13, 0.76, 1, 2],
      ['mud', 1030, 1048, -7, 6, 0.8, 1, 2],
      ['mud', 910, 934, AISLE, 6, 0.8, 2, 2],
      ['mud', 868, 890, 0, 6, 0.8, 1, 2],
      ['spray', 866, 890, AISLE, 7, 0.7, 2, 2],
      ['spray', 916, 938, -AISLE, 7, 0.7, 1, 2],
      ['spray', 1058, 1078, 10, 9, 0.7, 1, 2],
      ['ice', 872, 890, -AISLE, 6, 0.4, 3, 3],
      ['ice', 914, 930, -2 * AISLE, 6, 0.4, 3, 3],
      ['ice', 1020, 1036, 8, 8, 0.4, 3, 3],
      ['ice', 838, 880, -19, 12, 0.35, 3, 3],
      ['ice', 1050, 1070, 14, 9, 0.35, 3, 3],
    ] as const
  ).map(([look, s, s1, lat, wide, less, lap0, lap1]): GpHazardPlan => ({
    kind: 'zone',
    look,
    s,
    s1,
    lat,
    wide,
    [look === 'mud' ? 'pace' : 'grip']: less,
    lap0,
    lap1: lap1 < 3 ? lap1 : undefined,
  })),
  ...[
    [880, -13, 0],
    [926, 13, 1.7],
    [1017, 12, 3.2],
    [1059, -4, 0.9],
  ].map(([s, lat, delay]): GpHazardPlan => ({
    kind: 'drop',
    look: 'fruit',
    cheer: 'Ripe on time!',
    ouch: 'Windfall!',
    s,
    lat,
    wide: 5,
    r: 0.85,
    up: 5,
    bounce: 1.6,
    every: 5,
    delay,
  })),
  {
    kind: 'roll',
    look: 'olive',
    cheer: 'Olive that!',
    ouch: 'Olive oops!',
    s: 1112,
    s1: 1030,
    r: 1.7,
    speed: 9,
    bounce: 1.4,
    lanes: [-9, 2, 9],
    weave: 1.5,
    every: 15,
    lap0: 2,
  },
  // Hay Bounce.
  ...CANVAS.flatMap((s, i): GpHazardPlan[] =>
    [-6, 0, 6].map((lat) => ({
      kind: 'spring',
      look: 'canvas',
      cheer: ['Hay there!', 'Hay hay!', 'Hay-mazing!'][i],
      s,
      lat,
      r: 2.5,
      power: lat ? 14.5 : 17,
    })),
  ),
  // The plaza: rubber ducks on their way to the fountain.
  {
    kind: 'patrol',
    look: 'ducks',
    cheer: 'Duck dodged!',
    ouch: 'Quack!',
    s: 1344,
    wide: 13,
    r: 0.9,
    len: 6.4,
    every: 17,
    lap1: 2,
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
  flat: (s) => s > 140 && s < 1300,
  fittings: {
    rides: [
      { kind: 'ball', ...RUN, pace: 1.12, look: 'orange' },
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
      { s: GAP.s0 - 14, length: 13, vy: 8 },
      { s: RAILWAY.s0 - 8, length: 8, vy: 9 },
    ],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [
      pad(168, 5.6, 2.2),
      pad(572, -9.6, 3),
      pad(588, -10.6, 3),
      pad(604, -10.6, 3),
      pad(620, -10, 3),
      // The grove: a string of them shows the best way, another one each lap.
      ...golden(
        [
          [846, 4],
          [893, AISLE],
          [972, 7],
          [1026, 3.2],
          [1076, 5],
        ],
        1,
      ),
      ...golden(
        [
          [846, 9],
          [890, 2 * AISLE],
          [935, 2 * AISLE],
          [972, 14],
          [1026, 12.6],
          [1076, 14],
        ],
        2,
      ),
      ...golden(
        [
          [846, -3],
          [890, 0],
          [972, -5],
          [1026, -6.2],
          [1076, -3.4],
        ],
        3,
      ),
      pad(974, 21.6, 2.4),
      pad(1108, -3.5, 2.4),
      pad(1280, 0, 2.4),
    ],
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
