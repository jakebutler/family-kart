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
  type Keys,
  type Leg,
  pad,
  PLAIN,
  ring,
} from './kit'

const LAP = 1340

// Up the hills, round and round the pagoda, and home over the bay.
const LEGS: readonly Leg[] = [
  { len: 74, flex: true }, // Peace Plaza
  { r: 34, deg: 27 },
  { len: 88 }, // Buchanan Mall
  { r: 36, deg: -70 },
  { len: 110 }, // two crests
  { r: 32, deg: -123 }, // Dead Man's Curve
  { len: 114 }, // the third crest and the Crooked Lane
  // Wide enough to take flat out on every level, a little narrower each turn.
  { r: 34, deg: -180 },
  { r: 33.4, deg: -180 },
  { r: 32.8, deg: -180 },
  { r: 32.4, deg: -175 },
  { len: 22 }, // off the roof
  { len: 96 },
  { r: 98, deg: -27 },
  { r: 84, deg: -78 }, // Tea Garden Pond
  { len: 10 },
  { r: 46, deg: -8 },
  { len: 37, flex: true }, // Night Market
  { r: 25, deg: -86 },
  { len: 34 },
]

/** Stations that the scenery needs too. */
export const JAPANTOWN = {
  lap: LAP,
  roofs: [98, 182],
  /** Metres from the alley up to the shop roofs. */
  eaves: 4,
  crests: [246, 303, 406],
  lane: [452, 506],
  /** First and last station of the climb round the tower. */
  spiral: [518, 930],
  hall: [654, 716],
  lip: 952,
  bridge: 1062,
  water: [996, 1218],
  bowl: [1246, 1259],
} as const

const [CREST1, CREST2, CREST3] = JAPANTOWN.crests
const [FOOT, CROWN] = JAPANTOWN.spiral
const [HALL0, HALL1] = JAPANTOWN.hall
const { lip: LIP, eaves: EAVES } = JAPANTOWN
const [WATER0, WATER1] = JAPANTOWN.water
/** Where the flight has to end. */
const DOWN = 1130

const SECTIONS: GpSection[] = [
  { key: 'plaza', name: 'Peace Plaza', s0: 0, s1: 92 },
  { key: 'mall', name: 'Buchanan Mall', s0: 92, s1: 200 },
  { key: 'hills', name: 'The Hills', s0: 200, s1: 410 },
  { key: 'lane', name: 'Crooked Lane', s0: 410, s1: FOOT },
  { key: 'pagoda', name: 'Pagoda Climb', s0: FOOT, s1: 926 },
  { key: 'leap', name: 'Roof Leap', s0: 926, s1: 1100 },
  { key: 'pond', name: 'Tea Garden Pond', s0: 1100, s1: 1220 },
  { key: 'market', name: 'Night Market', s0: 1220, s1: LAP },
]

const ROAD_Y: Keys = [
  [0, 3],
  [76, 3],
  [104, 3.4],
  [186, 4],
  [216, 5],
  [CREST1, 12.4],
  [CREST1 + 4, 11.6],
  [260, 10],
  [274, 10],
  [CREST2, 18.2],
  [CREST2 + 4, 17.4],
  [317, 15.8],
  [336, 15.8],
  [376, 20],
  [CREST3, 27.6],
  [CREST3 + 4, 26.8],
  [448, 17],
  [494, 7],
  [FOOT, 6],
  [CROWN, 34],
  [LIP, 38],
  [LIP + 2, 37.6],
  [WATER0 - 2, -6],
  [1018, -8],
  [1092, -8],
  [1112, -9.5],
  [1160, -9.5],
  [1186, -8.6],
  [WATER1, 0.6],
  [1244, 3.6],
  [1274, 3],
  [LAP, 3],
]

const ROAD_SOFT: Keys = [
  [0, 8],
  [208, 8],
  [230, 4],
  [CREST1 - 2, 1],
  [CREST1 + 2, 1],
  [260, 5],
  [288, 4],
  [CREST2 - 2, 1],
  [CREST2 + 2, 1],
  [317, 5],
  [376, 5],
  [CREST3 - 2, 1],
  [CREST3 + 2, 1],
  [424, 6],
  [CROWN - 6, 6],
  [LIP - 3, 1],
  [LIP + 2, 1],
  [WATER0, 5],
  [1192, 6],
  [WATER1, 3],
  [1240, 8],
  [LAP, 8],
]

const LEFT_W: Keys = [
  [0, 10],
  [84, 10],
  [98, 9.6],
  [186, 9.6],
  [198, 9],
  [440, 9],
  [456, 12.5],
  [496, 12.5],
  [510, 7],
  [HALL0 - 12, 7],
  [HALL0 - 2, 10.5],
  [HALL1 + 2, 10.5],
  [HALL1 + 12, 7],
  [CROWN, 7],
  [942, 8],
  [LIP, 8],
  [974, 17],
  [1110, 17],
  [1166, 14],
  [1212, 9],
  [1230, 9],
  [1242, 11],
  [1264, 11],
  [1274, 9.5],
  [LAP, 10],
]

const RIGHT_W: Keys = [
  [0, 10],
  [84, 10],
  [98, 9],
  [440, 9],
  [456, 7.8],
  [496, 7.8],
  [510, 7],
  [CROWN, 7],
  [942, 8],
  [LIP, 8],
  [974, 17],
  [1110, 17],
  [1166, 14],
  [1212, 9],
  [1230, 9],
  [1242, 11],
  [1264, 11],
  [1274, 9.5],
  [LAP, 10],
]

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  if (s < 92) a.line = s > 70 ? 3 : 0
  else if (s < 200) a.line = 3
  else if (s < 410) {
    a.line = s < 224 ? -3.5 : 0
    for (const crest of JAPANTOWN.crests)
      if (s >= crest - 8 && s <= crest) a.zones |= GP_ZONE.ramp
    if (s >= 338 && s <= 392) {
      a.line = -4
      if (s >= 346 && s <= 384) {
        // Over the lawn on the inside of the curve.
        a.leftShoulder = 4.5
        a.zones |= GP_ZONE.shortcut
      }
    }
  } else if (s < FOOT) {
    a.line = 0
  } else if (s < LIP) {
    a.leftShoulder = a.rightShoulder = 0.6
    a.level = 1
    a.line = s < CROWN ? -2 : 0
    if (s >= LIP - 12) a.zones |= GP_ZONE.ramp | GP_ZONE.glide
  } else if (s < WATER0) {
    a.zones |= GP_ZONE.glide | GP_ZONE.fall
    a.wall = 'cliff'
  } else if (s < WATER1) {
    a.level = -1
    a.wall = 'cliff'
    a.surface = 'water'
    a.zones |= GP_ZONE.water
    if (s < DOWN) a.zones |= GP_ZONE.glide
    if (s >= 1194) a.zones |= GP_ZONE.ramp
  } else {
    if (s < 1222) a.zones |= GP_ZONE.ramp
    a.line = s > 1274 && s < 1306 ? -4 : 0
    if (s >= 1276 && s <= 1304) {
      // Behind the stalls.
      // It narrows little by little, so that its end pushes nobody.
      a.leftShoulder = Math.min(5, (1306 - s) / 2.4)
      a.zones |= GP_ZONE.shortcut
    }
  }
  return a
}

const [ROOF0, ROOF1] = JAPANTOWN.roofs

const DECKS: GpDeck[] = [
  {
    s0: ROOF0,
    s1: ROOF1,
    lat0: -10.4,
    lat1: -3.6,
    rail: true,
    rise: [
      [ROOF0, 0],
      [ROOF0 + 18, EAVES],
      [ROOF1, EAVES],
    ],
  },
]

const [LANE0, LANE1] = JAPANTOWN.lane
const [BOWL0, BOWL1] = JAPANTOWN.bowl

/**
 * A flower bed that grows out from one side in steps, so that its nose always
 * turns karts into the lane.
 */
function bed(s: number, from: number, to: number): GpBlock[] {
  return [0.4, 0.75, 1].map((share, i) => {
    const edge = from + (to - from) * share
    return {
      s0: s + i * 4,
      s1: s + 15.5,
      lat0: Math.min(from, edge),
      lat1: Math.max(from, edge),
      look: 'bed',
    }
  })
}

const BLOCKS: GpBlock[] = [
  // Flower beds make the lane crooked. The stairs beside it run straight.
  { s0: LANE0, s1: LANE1, lat0: 1.8, lat1: 3, look: 'stairwall' },
  ...bed(LANE0 + 4, -13.9, -6.4),
  ...bed(LANE0 + 28, 3, -5.4),
  // The hall inside the pagoda is shorter, the balcony is faster.
  { s0: HALL0, s1: HALL1, lat0: -4.6, lat1: -3.4, look: 'colonnade' },
  { s0: BOWL0, s1: BOWL1, lat0: -5.4, lat1: 5.4, look: 'bowl' },
  { s0: 1168, s1: 1176, lat0: -10, lat1: -6, top: 2, look: 'gate' },
  { s0: 1168, s1: 1176, lat0: 6, lat1: 10, top: 2, look: 'gate' },
]

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 62, lanes: [-6, -2, 2, 6] },
    { id: 1, s: 206, lanes: [-6, -2, 2, 6] },
    { id: 2, s: 346, lanes: [-6, -2, 2, 6] },
    { id: 3, s: 542, lanes: [-4.5, -1.5, 1.5, 4.5] },
    { id: 4, s: 730, lanes: [-4.5, -1.5, 1.5, 4.5] },
    { id: 5, s: 900, lanes: [-4.5, -1.5, 1.5, 4.5] },
    { id: 6, s: 1152, lanes: [-7, -2.4, 2.4, 7], y: -3 },
    { id: 7, s: 1230, lanes: [-6, -2, 2, 6] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  row(5, 18, 6, () => 0)
  row(4, 76, 6, () => 5)
  row(4, 114, 12, (i) => (i % 2 ? 1 : 5))
  row(5, 136, 9, () => -7)
  row(4, 256, 6, () => 0)
  row(5, 350, 5, () => -10)
  row(3, 490, 6, () => -9)
  row(7, 560, 11, (i) => (i % 2 ? 3 : -3))
  row(5, 660, 11, () => -7.5)
  row(8, 756, 14, (i) => (i % 2 ? 3 : -3))
  row(4, 1220, 5, () => 0)
  row(4, 1280, 6, () => -11)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: 332, kind: 'split' },
  { s: 660, kind: 'split' },
  { s: 1000, kind: 'split' },
  { s: 0, kind: 'lap' },
]

const HAZARDS = hazards([
  // Sushi rides out of one kitchen and into the other.
  ...[0, 3.4, 6.8].map((delay) => ({
    kind: 'cross' as const,
    look: 'sushi',
    s: 128,
    side: 1,
    speed: 5.4,
    len: 3.4,
    r: 1.2,
    tall: 1.2,
    every: 10.2,
    delay,
  })),
  ...[1, 5.5].map((delay) => ({
    kind: 'cross' as const,
    look: 'sushi',
    s: 152,
    side: -1,
    speed: 6,
    len: 3.4,
    r: 1.2,
    tall: 1.2,
    every: 9,
    delay,
    lap0: 2,
  })),
  { kind: 'drop', look: 'paw', s: 176, lanes: [2, 6], up: 9, every: 6, r: 2 },
  { kind: 'spring', look: 'awning', s: 132, lat: -7, up: EAVES, power: 11 },
  { kind: 'spring', look: 'awning', s: 156, lat: -7, up: EAVES, power: 11 },
  // Cable cars ring their bell and always win.
  {
    kind: 'cross',
    look: 'cablecar',
    s: 274,
    side: -1,
    speed: 7.5,
    len: 8,
    r: 1.4,
    tall: 3.6,
    every: 13,
  },
  {
    kind: 'cross',
    look: 'cablecar',
    s: 334,
    side: 1,
    speed: 7.5,
    len: 8,
    r: 1.4,
    tall: 3.6,
    every: 15,
    delay: 7,
  },
  // The great white rice cake.
  {
    kind: 'roll',
    look: 'mochi',
    s: 402,
    s1: 338,
    speed: 10,
    r: 2.1,
    bounce: 3.4,
    weave: 2,
    wide: 6,
    every: 17,
    lap0: 2,
  },
  { kind: 'swoop', look: 'pigeons', s: 34, every: 11, wide: 26 },
  {
    kind: 'zone',
    look: 'stairs',
    s: LANE0 + 2,
    s1: LANE1 - 2,
    lat: 5.4,
    wide: 4.8,
    pace: 0.84,
  },
  // Flies outside the rail and in over the road. Keep close for a tow.
  {
    kind: 'escort',
    look: 'dragon',
    fx: 'none',
    s: 530,
    s1: 910,
    speed: 25,
    len: 22,
    r: 1.6,
    draft: 5.5,
    every: 23,
    path: [
      [530, 1],
      [600, 3],
      [645, 6],
      [705, 6],
      [738, 3],
      [786, 3],
      [860, 3],
      [910, 8],
    ],
    // Outside the paper doors and the umbrellas, but under the red gates.
    sway: [
      [530, 12],
      [628, 11.5],
      [650, 3.4],
      [720, 4],
      [738, 5],
      [786, 5],
      [808, 12],
      [910, 13],
    ],
  },
  ...[
    [764, -3.8],
    [790, -1],
    [816, -3.8],
  ].map(([s, lat]) => ({
    kind: 'spring' as const,
    look: 'taiko',
    s,
    lat,
    power: 10,
    r: 2,
  })),
  {
    kind: 'roll',
    look: 'daruma',
    s: 712,
    s1: 656,
    lat: -7.5,
    speed: 7,
    r: 1.2,
    weave: 0.8,
    every: 14,
    lap0: 2,
  },
  { kind: 'swoop', look: 'gulls', s: 1004, y: 37, every: 9, wide: 34 },
  {
    kind: 'wind',
    look: 'gust',
    s: 1030,
    s1: 1080,
    across: 6,
    side: 0,
    run: 3,
    every: 10,
    tall: 60,
    lap0: 2,
  },
  ...[
    [1140, 0, -4],
    [1164, 4, -5.5],
    [1190, 8, -3],
  ].map(([s, delay, y]) => ({
    kind: 'swim' as const,
    look: 'koi',
    s,
    y,
    delay,
    len: 8,
    r: 1.5,
    tall: 3,
    wide: 30,
    run: 5,
    every: 11,
  })),
  // Fish cake that hops out of the ramen.
  {
    kind: 'drop',
    look: 'naruto',
    s: BOWL0 - 3,
    s1: BOWL0 - 14,
    lanes: [-8.2, 8.2],
    up: 7,
    r: 1.5,
    run: 3,
    every: 6.5,
  },
  { kind: 'spring', look: 'taiko', s: 1318, lat: 6, power: 8, r: 2 },
  {
    kind: 'patrol',
    look: 'mikoshi',
    s: 26,
    s1: 76,
    lat: -6,
    len: 4,
    r: 1.7,
    tall: 3.4,
    every: 16,
    lap0: 3,
  },
])

export const franciscoCourse = buildPlan({
  key: 'francisco',
  name: 'Japantown GP',
  lap: LAP,
  legs: LEGS,
  y: ROAD_Y,
  soft: ROAD_SOFT,
  left: LEFT_W,
  right: RIGHT_W,
  attr: attrAt,
  // The floors of the pagoda only lean a little, or they would look crooked.
  bank: (s, auto) => (s > FOOT - 8 && s < LIP ? auto * 0.6 : auto),
  fittings: {
    ramps: [
      { s: CREST1 - 8, length: 8, vy: 9.5 },
      { s: CREST2 - 8, length: 8, vy: 11 },
      { s: CREST3 - 8, length: 8, vy: 12.5 },
      { s: ROOF1 - 8, length: 8, vy: 5, lat0: -10.4, lat1: -3.6 },
    ],
    glide: [{ s: LIP, vy: 4 }],
    updrafts: [
      { s: 1052, lateral: 9, radius: 6, lift: 7 },
      { s: 1098, lateral: 6, radius: 6, lift: 7 },
    ],
    rings: [
      ring(978, 0, 39.5),
      // The high line goes between the towers, the low one into the fog.
      ring(1026, 4, 37),
      ring(1060, 5, 32),
      ring(1092, 0, 21),
      ring(1019, -5, 30.5),
      ring(1052, -7, 22),
      ring(1084, -5, 13.5),
      ring(1160, 3, -4),
    ],
    pads: [
      pad(88, 2.5),
      pad(120, -7),
      pad(226, 0),
      pad(380, -2),
      pad(478, -4),
      pad(497, -7),
      // The climb has the most, so that it never feels like a car park.
      pad(562, 0),
      pad(612, 0),
      pad(668, 2),
      pad(704, 1),
      pad(748, 1),
      pad(838, -2),
      pad(884, 0),
      pad(938, -2.4),
      pad(938, 2.4),
      pad(1312, 3),
    ],
    water: [{ s0: WATER0, s1: WATER1, yMin: -11, yMax: 0 }],
    falls: [{ s0: LIP, s1: WATER0, drop: 6 }],
    decks: DECKS,
    blocks: BLOCKS,
    currents: [{ s0: 1150, s1: 1184, lateral: 0, y: -5, radius: 3.4 }],
    air: [
      {
        s0: LIP - 8,
        s1: DOWN + 16,
        ceil: [
          [LIP - 8, 46],
          [1006, 45],
          [1050, 36],
          [1090, 22],
          [1114, 11],
          [DOWN, 6],
          [DOWN + 16, 5],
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
    { s: 26, back: 24, side: -14, up: 8 },
    { s: 150, back: 24, side: -4, up: 9 },
    { s: 300, back: 40, side: 20, up: 12 },
    { s: 470, back: 40, side: 13, up: 12 },
    { s: 700, back: 20, side: 34, up: 14 },
    { s: 980, back: 62, side: -20, up: 12 },
    { s: 1140, back: 14, side: 5, up: 4 },
    { s: 1240, back: 26, side: -8, up: 9 },
  ],
})
