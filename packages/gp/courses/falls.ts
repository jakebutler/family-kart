import {
  GP_ZONE,
  type GpBlock,
  type GpBoxRow,
  type GpCheckpoint,
  type GpDeck,
  type GpHazardDef,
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

const LAP = 1200

// Clockwise from the start line, facing north. Right turns are positive.
const LEGS: readonly Leg[] = [
  { len: 102 }, // Railroad Avenue
  { r: 21, deg: 162 }, // Depot Hairpin
  { len: 10 },
  { r: 31, deg: -89 }, // into the timber
  { len: 8 },
  { r: 51, deg: 89 }, // Cedar Split
  { r: 30, deg: -93 }, // Fern Gully
  { len: 62, flex: true }, // Creek Log Jump
  { r: 62, deg: 83 }, // Timber Trestle
  { len: 14, flex: true },
  { r: 24, deg: -90 }, // Switchback, left
  { len: 4 },
  { r: 21, deg: 157 }, // Switchback, right
  { len: 42 }, // Glider Leap
  { len: 42 },
  { r: 142, deg: 40 }, // Falls Gorge
  { len: 14 },
  { r: 43, deg: 73 }, // Plunge Pool
  { r: 44, deg: -91 },
  { len: 26 }, // Mill Landing
  { r: 32, deg: 71 },
  { r: 32, deg: -52 }, // Mill Yard
  { len: 7 },
  { r: 40, deg: 100 }, // Valley Sweeper
  { len: 70 },
]

const SECTIONS: GpSection[] = [
  { key: 'depot', name: 'Railroad Avenue', s0: 0, s1: 102 },
  { key: 'hairpin', name: 'Depot Hairpin', s0: 102, s1: 172 },
  { key: 'timber', name: 'Timber Run', s0: 172, s1: 354 },
  { key: 'creek', name: 'Creek Log Jump', s0: 354, s1: 416 },
  { key: 'trestle', name: 'Timber Trestle', s0: 416, s1: 520 },
  { key: 'climb', name: 'Switchback', s0: 520, s1: 622 },
  { key: 'leap', name: 'Glider Leap', s0: 622, s1: 700 },
  { key: 'gorge', name: 'Falls Gorge', s0: 700, s1: 958 },
  { key: 'mill', name: 'Mill Run', s0: 958, s1: 1060 },
  { key: 'home', name: 'Valley Run', s0: 1060, s1: LAP },
]

/** Glide launch lip. The road drops away here. */
const LIP = 656
const WATER0 = 694
const WATER1 = 976

const ROAD_Y: Keys = [
  [0, 0.6],
  [58, 0.9],
  [98, 2.2],
  [134, 1],
  [170, -1.4],
  [204, -2.6],
  [230, -2.2],
  [262, 1.2],
  [292, 0.6],
  [312, -1.6],
  [352, -2.8],
  [370, -2.8],
  [386, -0.6],
  [400, -1.6],
  [418, 0.2],
  [508, 8.4],
  [522, 9.8],
  [560, 15.2],
  [576, 17],
  [622, 23.6],
  [640, 25.4],
  [LIP, 27.2],
  [LIP + 4, 27],
  [700, -7],
  [716, -8.2],
  [780, -7],
  [830, -8.6],
  [880, -7.4],
  [936, -7],
  [952, -6],
  [984, 0.9],
  [1000, 1.4],
  [1048, 1.8],
  [1062, 3.2],
  [1096, 1],
  [1140, -0.4],
  [LAP, 0.6],
]

/** Smoothing half-width in metres. Ramps and lips stay crisp. */
const ROAD_SOFT: Keys = [
  [0, 9],
  [362, 9],
  [368, 1.5],
  [402, 1.5],
  [412, 8],
  [644, 8],
  [652, 1],
  [664, 1],
  [700, 4],
  [712, 8],
  [944, 8],
  [960, 3],
  [984, 3],
  [996, 8],
  [LAP, 9],
]

const LEFT_W: Keys = [
  [0, 10],
  [166, 10],
  [176, 8.5],
  [228, 8.5],
  [240, 10.5],
  [298, 10.5],
  [310, 8.5],
  [360, 8.5],
  [372, 8],
  [412, 7.5],
  [424, 6.2],
  [508, 6.2],
  [518, 9],
  [LIP, 9],
  [672, 17],
  [796, 17],
  [830, 14],
  [930, 13],
  [958, 8],
  [1064, 8],
  [1080, 10],
  [LAP, 10],
]

const RIGHT_W: Keys = [
  [0, 10],
  [20, 10],
  [32, 14.6],
  [96, 14.6],
  [108, 10],
  [166, 10],
  [176, 8.5],
  [228, 8.5],
  [240, 10.5],
  [298, 10.5],
  [310, 8.5],
  [360, 8.5],
  [372, 8],
  [412, 7.5],
  [424, 6.2],
  [508, 6.2],
  [518, 9],
  [LIP, 9],
  [672, 17],
  [796, 17],
  [830, 14],
  [1006, 13.4],
  [1022, 8],
  [1064, 8],
  [1080, 10],
  [LAP, 10],
]

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  if (s < 102) a.line = s > 40 && s < 96 ? -2.5 : 0
  else if (s < 172) {
    // A grass cut inside the hairpin pays off with a boost.
    if (s >= 116 && s <= 150) {
      a.rightShoulder = 5
      a.zones |= GP_ZONE.shortcut
    }
    a.line = 3.5
  } else if (s < 354) {
    a.wall = 'cliff'
    a.line = s < 224 ? -3 : s > 304 ? -3 : 0
    if (s >= 320 && s <= 346) {
      a.leftShoulder = 4.5
      a.zones |= GP_ZONE.shortcut
    }
  } else if (s < 416) {
    if (s >= 370 && s <= 386) a.zones |= GP_ZONE.ramp
    if (s > 386 && s < 400) a.zones |= GP_ZONE.fall
  } else if (s < 520) {
    a.leftShoulder = a.rightShoulder = 0.5
    a.level = 1
  } else if (s < 622) {
    a.wall = 'cliff'
    if (s >= 582 && s <= 612) {
      a.rightShoulder = 4.5
      a.zones |= GP_ZONE.shortcut
    }
    a.line = s < 562 ? -3 : 3
  } else if (s < LIP) {
    a.level = 1
    if (s >= 640) a.zones |= GP_ZONE.ramp | GP_ZONE.glide
  } else if (s < WATER0) {
    a.level = 0
    a.wall = 'cliff'
    a.zones |= GP_ZONE.glide | GP_ZONE.fall
  } else if (s < WATER1) {
    a.level = -1
    a.wall = 'cliff'
    a.surface = 'water'
    a.zones |= GP_ZONE.water
    if (s < 960) a.zones |= GP_ZONE.glide
    if (s >= 948) a.zones |= GP_ZONE.ramp
    a.line = s > 940 ? -2.5 : 0
  } else if (s < 1060) {
    a.zones |= s < 990 ? GP_ZONE.ramp : 0
    a.line = s < 1014 ? -2.5 : -3.4
  }
  return a
}

const yAt = (s: number) => heightAt({ lap: LAP, y: ROAD_Y, soft: ROAD_SOFT }, s)

const DECKS: GpDeck[] = [
  // Over the railway: always open, slower than a clear crossing.
  {
    s0: 30,
    s1: 100,
    lat0: 9,
    lat1: 14.6,
    rail: true,
    rise: [
      [30, 0],
      [52, 5],
      [80, 5],
      [100, 0],
    ],
  },
  // Boardwalk round the outside of the great cedars, with a jump off the end.
  {
    s0: 242,
    s1: 298,
    lat0: -10.6,
    lat1: -1.4,
    rail: false,
    rise: [
      [242, 0],
      [262, 2.6],
      [288, 2.6],
      [298, 3.4],
    ],
  },
  // Landing stage for karts that stayed in the air.
  {
    s0: 926,
    s1: 1008,
    lat0: 4.4,
    lat1: 13.6,
    rail: false,
    rise: [
      926, 932, 938, 944, 950, 956, 962, 968, 974, 980, 986, 996, 1008,
    ].map((s) => [s, 2.7 - yAt(s)]),
  },
]

const BLOCKS: GpBlock[] = [
  { s0: 240, s1: 300, lat0: -1.8, lat1: 1.8, look: 'cedar' },
  { s0: 744, s1: 757, lat0: -8, lat1: -2.5, top: 15, look: 'rock' },
  { s0: 788, s1: 800, lat0: 3, lat1: 9, top: 9, look: 'rock' },
  { s0: 838, s1: 848, lat0: -3.5, lat1: 2, top: -1.8, look: 'rock' },
  { s0: 894, s1: 904, lat0: -9, lat1: -4, top: 4, look: 'rock' },
]

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 90, lanes: [-7, -3.5, 0, 3.5] },
    { id: 1, s: 216, lanes: [-6, -2, 2, 6] },
    { id: 2, s: 356, lanes: [-5.4, -1.8, 1.8, 5.4] },
    { id: 3, s: 466, lanes: [-4.6, -1.6, 1.6, 4.6] },
    { id: 4, s: 560, lanes: [-6, -2, 2, 6] },
    { id: 5, s: 772, lanes: [-9, -3, 3, 9], y: 16.5 },
    { id: 6, s: 868, lanes: [-7, -2.4, 2.4, 7], y: -4 },
    { id: 7, s: 1034, lanes: [-5.4, -1.8, 1.8, 5.4] },
    { id: 8, s: 1132, lanes: [-6, -2, 2, 6] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  row(4, 22, 5, () => -2.5)
  row(3, 56, 7, () => 11.8)
  // Round the depot: the short way inside, or out wide for a boost.
  row(5, 120, 7, () => 7)
  row(5, 112, 7, () => -6.4)
  row(4, 256, 9, () => -6)
  row(4, 256, 9, () => 5.8)
  row(
    3,
    388,
    5,
    () => 0,
    (i) => [1.7, 2.3, 1.7][i],
  )
  row(4, 430, 20, (i) => (i % 2 ? 3 : -3))
  // Up the climb: by the bears, then Bigfoot's own doorstep or the inside.
  row(4, 528, 6, () => 5.4)
  row(4, 528, 6, () => -5.4)
  row(4, 578, 8, () => 5)
  row(4, 580, 6, () => -6)
  // High line through the gorge, then low line below the surface.
  row(
    5,
    706,
    12,
    (i) => 1 + i * 0.8,
    (i) => 27.5 - i * 0.9,
  )
  row(
    6,
    800,
    7,
    (i) => Math.sin(i * 0.9) * 3 - 3,
    (i) => -3 - i * 0.35,
  )
  row(
    5,
    880,
    7,
    (i) => 2 - i * 0.8,
    () => -4.6,
  )
  row(4, 942, 9, () => 9)
  row(4, 984, 8, () => -4)
  row(5, 1072, 6, (i) => 5 - i * 0.4)
  row(4, 1152, 7, () => 0)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: 300, kind: 'split' },
  { s: 620, kind: 'split' },
  { s: 930, kind: 'split' },
  { s: 0, kind: 'lap' },
]

/** Out of the barn, home with everybody else, and over the depot's roof. */
const RUNNER: Omit<GpHazardDef, 'id'> = {
  kind: 'escort',
  look: 'runner',
  cheer: 'Ran with Bigfoot!',
  ouch: 'Big foot. Small kart.',
  s: 1084,
  s1: LAP + 38,
  periodTicks: 1170,
  a: 0,
  b: 0,
  c: 0,
  speed: 20,
  warn: 2,
  r: 1.3,
  len: 3,
  tall: 4.4,
  draft: 5,
  sway: [
    [1084, -15.8],
    [1090, -11.8],
    [1097, -6],
    [1108, -3.4],
    [1132, -2.8],
    [1162, -4],
    [1190, -5.6],
    [LAP + 6, -9.4],
    [LAP + 16, -18],
    [LAP + 28, -31],
    [LAP + 38, -42],
  ],
  path: [
    [1084, 0],
    [1088, 0],
    [1092, 2.4],
    [1096, 0],
    [LAP + 3, 0],
    [LAP + 13, 9],
    [LAP + 22, 13],
    [LAP + 38, 2],
  ],
}

// `a`, `b` and `c` are read per kind in hazards.ts.
const HAZARDS: Omit<GpHazardDef, 'id'>[] = [
  { kind: 'train', s: 66, periodTicks: 2400, a: 3, b: 4, c: 8 },
  { kind: 'ranger', s: 61, periodTicks: 2400, a: 12, b: -13.4, c: 0 },
  { kind: 'pinecone', s: 184, periodTicks: 420, a: -4, b: 0, c: 10 },
  { kind: 'pinecone', s: 206, periodTicks: 420, a: 3.4, b: 0.3, c: 10 },
  { kind: 'pinecone', s: 226, periodTicks: 420, a: -0.6, b: 0.62, c: 10 },
  { kind: 'curtain', s: 232, periodTicks: 150, a: 2, b: 2.5, c: 1 },
  { kind: 'log', s: 316, periodTicks: 480, a: 0, b: 9, c: 0.75 },
  { kind: 'log', s: 326, periodTicks: 480, a: 1, b: 9, c: 0.75 },
  { kind: 'log', s: 336, periodTicks: 480, a: 2, b: 9, c: 0.75 },
  { kind: 'elk', s: 514, periodTicks: 900, a: 0, b: 4.2, c: 3 },
  { kind: 'elk', s: 516, periodTicks: 900, a: 1, b: 4.2, c: 3 },
  { kind: 'elk', s: 513, periodTicks: 900, a: 2, b: 4.2, c: 3 },
  { kind: 'elk', s: 517, periodTicks: 900, a: 3, b: 4.2, c: 3 },
  { kind: 'curtain', s: 552, periodTicks: 150, a: 2, b: 2.5, c: 1 },
  { kind: 'bigfoot', s: 596, periodTicks: 600, a: 2.4, b: 1.6, c: 2 },
  { kind: 'stomp', s: 596, periodTicks: 600, a: 2.4, b: 1.6, c: 2 },
  { kind: 'eagle', s: 764, periodTicks: 540, a: 8, b: 1.4, c: 19 },
  { kind: 'geyser', s: 812, periodTicks: 420, a: 0, b: 5, c: 3 },
  { kind: 'geyser', s: 858, periodTicks: 420, a: 0.35, b: -6, c: 3 },
  { kind: 'geyser', s: 912, periodTicks: 420, a: 0.7, b: 1, c: 3 },
  { kind: 'salmon', s: 826, periodTicks: 300, a: 0, b: -2.5, c: 8 },
  { kind: 'salmon', s: 880, periodTicks: 300, a: 0.5, b: -4.8, c: 8 },
  { kind: 'whirl', s: 890, periodTicks: 720, a: 6.5, b: 5.5, c: 0 },
  { kind: 'flume', s: 1020, periodTicks: 540, a: 0, b: 8, c: 1.1 },
  { kind: 'curtain', s: 1028, periodTicks: 1, a: 1, b: 0, c: 0 },
  // It guards the inside. Eight metres on the left are always free.
  { kind: 'saw', s: 1048, periodTicks: 600, a: 2.2, b: 1.4, c: 3.8 },
  { kind: 'drone', s: 0, periodTicks: 1, a: 8, b: 0, c: 0 },
  { ...RUNNER },
  // Hardly home before he is off again, so that more karts meet him.
  { ...RUNNER, delay: 9.75 },
]

export const fallsCourse = buildPlan({
  key: 'falls',
  name: 'Snoqualmie Falls Grand Prix',
  lap: LAP,
  legs: LEGS,
  y: ROAD_Y,
  soft: ROAD_SOFT,
  left: LEFT_W,
  right: RIGHT_W,
  attr: attrAt,
  flat: (s) => s > 976 && s < 1016,
  fittings: {
    ramps: [
      { s: 370, length: 16, vy: 7.6 },
      { s: 284, length: 14, vy: 3.8, lat0: -10.6, lat1: -1.4 },
      { s: 966, length: 18, vy: 5.2, lat0: -9, lat1: 4.4 },
      { s: 994, length: 14, vy: 4.4, lat0: 4.4, lat1: 13.6 },
    ],
    glide: [{ s: LIP, vy: 3.4 }],
    updrafts: [
      { s: 728, lateral: 6, radius: 6, lift: 7 },
      { s: 790, lateral: -7, radius: 6, lift: 7 },
      { s: 848, lateral: 5, radius: 6, lift: 7 },
    ],
    rings: [
      ring(690, 0, 25.5),
      ring(726, 5.5, 27),
      ring(786, -6, 23.5),
      ring(842, 4.5, 18),
      ring(890, 7, 11.5),
      ring(720, -5, 16),
      ring(760, 1.5, 7.5),
      ring(822, -4, -3.6),
      ring(872, 0.5, -5.6),
      ring(924, -3, -3.4),
    ],
    pads: [
      pad(154, -6),
      pad(276, -6, 2.4),
      pad(276, 5.6),
      pad(632, -4),
      pad(632, 4),
      pad(962, 9, 2.4),
      pad(1112, -4),
      pad(1112, 4),
    ],
    water: [{ s0: WATER0, s1: WATER1, yMin: -9.6, yMax: 0 }],
    falls: [
      { s0: 386, s1: 400, drop: 6 },
      { s0: LIP, s1: WATER0, drop: 6 },
    ],
    decks: DECKS,
    blocks: BLOCKS,
    currents: [
      { s0: 796, s1: 836, lateral: -4, y: -4, radius: 3.4 },
      { s0: 850, s1: 884, lateral: 1, y: -5.4, radius: 3.4 },
      { s0: 906, s1: 944, lateral: -3, y: -3.6, radius: 3.4 },
    ],
    air: [
      {
        s0: LIP - 8,
        s1: 1000,
        ceil: [
          [LIP - 8, 33],
          [740, 33],
          [860, 27],
          [940, 15],
          [1000, 11],
        ],
      },
    ],
    sections: SECTIONS,
    boxes: boxes(),
    coins: coinList(),
    checkpoints: CHECKPOINTS,
    hazards: HAZARDS.map((h, id) => ({ id, ...h })),
  },
  tour: [
    { s: 26, back: 20, side: -14, up: 8 },
    { s: 140, back: 10, side: 20, up: 12 },
    { s: 268, back: 24, side: -4, up: 9 },
    { s: 392, back: 20, side: 13, up: 6 },
    { s: 470, back: 18, side: 30, up: 10 },
    { s: 600, back: 24, side: 16, up: 12 },
    { s: 740, back: 62, side: -20, up: 40 },
    { s: 860, back: 14, side: 5, up: 4 },
    { s: 1000, back: 26, side: -14, up: 10 },
    { s: 1150, back: 26, side: -8, up: 9 },
  ],
})
