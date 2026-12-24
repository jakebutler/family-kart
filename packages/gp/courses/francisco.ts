import { crateRow, crates } from '../crates'
import { hazards, type GpHazardPlan } from '../mobs'
import type { GpLine, GpRail } from '../rides/types'
import {
  GP_ZONE,
  type GpBlock,
  type GpBoostRing,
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

const LAP = 1392

// Out of the plaza, over the hills, round and round the pagoda, across the bay
// on the cables of the bridge, and home through the fog.
const LEGS: readonly Leg[] = [
  { len: 62 }, // Peace Plaza
  { r: 74, deg: 16 },
  { len: 60, flex: true }, // Buchanan Mall
  { r: 74, deg: -22 },
  { len: 18 },
  { r: 25, deg: 80 }, // a street corner, sharp enough for the brakes
  { len: 250 }, // The Hills and the Crooked Lane
  { r: 34.5, deg: 106 }, // the pagoda: every floor a little narrower
  { len: 6 },
  { r: 34, deg: 180 },
  { len: 6 },
  { r: 33.5, deg: 206 },
  { len: 28 }, // the roof
  { len: 316 }, // through the air and along the cables of the bridge
  { len: 16 },
  { r: 50, deg: 78 }, // Fog Bridge
  { len: 72, flex: true },
  { r: 44, deg: 76 }, // Night Market
  { len: 56 },
]

/** Stations that the scenery needs too. */
export const JAPANTOWN = {
  lap: LAP,
  /** The road over the shops of the mall, and how high it is. */
  roofs: [84, 166],
  eaves: 4,
  crests: [264, 320, 378],
  /** The cable that runs over the hills. */
  wire: [268, 418],
  lane: [420, 470],
  /** First and last station of the climb round the tower. */
  spiral: [476, 777],
  /** The end of the roof, the two towers, and where the cables end. */
  lip: 805,
  towers: [835, 1048],
  cables: 1121,
  /** Metres of flight from the roof to the cables. */
  leap: 38,
  /** Heights of the bridge above the water. */
  deck: 22,
  saddle: 54,
  sag: 27,
  belt: [1306, 1358],
} as const

const [CREST1, CREST2, CREST3] = JAPANTOWN.crests
const [FOOT, CROWN] = JAPANTOWN.spiral
const [LANE0, LANE1] = JAPANTOWN.lane
const [ROOF0, ROOF1] = JAPANTOWN.roofs
const [WIRE0, WIRE1] = JAPANTOWN.wire
const [TOWER1, TOWER2] = JAPANTOWN.towers
const [BELT0, BELT1] = JAPANTOWN.belt
const { lip: LIP, eaves: EAVES, cables: DOWN, leap: LEAP } = JAPANTOWN
const { deck: DECK, saddle: SADDLE, sag: SAG } = JAPANTOWN

const SECTIONS: GpSection[] = [
  { key: 'plaza', name: 'Peace Plaza', s0: 0, s1: 72 },
  { key: 'mall', name: 'Buchanan Mall', s0: 72, s1: 190 },
  { key: 'hills', name: 'The Hills', s0: 190, s1: 412 },
  { key: 'lane', name: 'Crooked Lane', s0: 412, s1: FOOT },
  { key: 'pagoda', name: 'Pagoda Climb', s0: FOOT, s1: 780 },
  { key: 'leap', name: 'Roof Leap', s0: 780, s1: LIP + LEAP },
  { key: 'cables', name: 'The Golden Grind', s0: LIP + LEAP, s1: DOWN },
  { key: 'fog', name: 'Fog Bridge', s0: DOWN, s1: 1282 },
  { key: 'market', name: 'Night Market', s0: 1282, s1: LAP },
]

/** Metres before and behind the second tower over which the cables bend. */
const BOW = 14
/** How much steeper they fall behind it than they rose before. */
const KINK =
  (4 * (SADDLE - SAG)) / (TOWER2 - TOWER1) +
  (SADDLE - DECK + 3) / (DOWN - TOWER2)

/** Height of the main cables of the bridge above the water. */
export function cableHeight(s: number) {
  // Round over the second tower: karts dive there, and a sharp bend would hide
  // them from the lens that follows.
  const round = Math.max(0, BOW - Math.abs(s - TOWER2))
  const less = (KINK * round * round) / (4 * BOW)
  if (s > TOWER2) {
    const u = (s - TOWER2) / (DOWN - TOWER2)
    // From the second tower down to the deck, with a little slack.
    return SADDLE + (DECK + 2 - SADDLE) * u - 5 * u * (1 - u) - less
  }
  const u = (2 * (s - (TOWER1 + TOWER2) / 2)) / (TOWER2 - TOWER1)
  return SAG + (SADDLE - SAG) * u * u - less
}

/** Metres that the measured road of the bridge lies below its cables. */
const UNDER = 3

const spanY: Keys = Array.from({ length: 25 }, (_, i) => {
  const s = TOWER1 + ((DOWN - 8 - TOWER1) * i) / 24
  return [s, Math.max(DECK, cableHeight(s) - UNDER)] as [number, number]
})

const ROAD_Y: Keys = [
  [0, 4],
  [70, 4],
  [100, 4.4],
  [172, 5],
  [220, 6.2],
  [242, 7.4],
  [CREST1, 14.2],
  [CREST1 + 4, 13.4],
  [CREST1 + 20, 10.2],
  [CREST1 + 32, 10.4],
  [CREST2, 18.4],
  [CREST2 + 4, 17.6],
  [CREST2 + 22, 14.4],
  [CREST2 + 34, 15],
  [CREST3, 24],
  [CREST3 + 4, 23.2],
  [CREST3 + 26, 18.4],
  [LANE0, 17],
  [LANE1 - 6, 11],
  [FOOT, 10.6],
  [CROWN, 54],
  [LIP - 8, 56],
  [LIP, 57.4],
  [LIP + 3, 57],
  ...spanY,
  [DOWN - 6, DECK],
  [1152, DECK],
  [1204, 18.6],
  [1270, 9],
  [1300, 6],
  [1346, 4.6],
  [LAP, 4],
]

const ROAD_SOFT: Keys = [
  [0, 8],
  [222, 8],
  [246, 4],
  [CREST1 - 2, 1],
  [CREST1 + 2, 1],
  [CREST1 + 14, 5],
  [CREST2 - 12, 4],
  [CREST2 - 2, 1],
  [CREST2 + 2, 1],
  [CREST2 + 14, 5],
  [CREST3 - 12, 5],
  [CREST3 - 2, 1],
  [CREST3 + 2, 1],
  [CREST3 + 16, 6],
  [FOOT, 9],
  [CROWN - 6, 6],
  [LIP - 8, 2],
  [LIP - 1, 1],
  [LIP + 3, 1],
  [TOWER1, 6],
  [DOWN - 12, 5],
  [DOWN, 2],
  [DOWN + 14, 8],
  [LAP, 8],
]

const LEFT_W: Keys = [
  [0, 11],
  [62, 11],
  [ROOF0 - 2, 9.6],
  [ROOF1, 9.6],
  [182, 9],
  [228, 9.6],
  [244, 10.6],
  [LANE0 - 10, 10.6],
  [LANE0 + 2, 13],
  [LANE1 - 8, 13],
  [FOOT, 7],
  [CROWN, 7],
  [CROWN + 12, 8],
  [LIP, 8],
  [DOWN, 8.5],
  [DOWN + 20, 9.5],
  [1274, 9.5],
  [1288, 10],
  [LAP, 11],
]

const RIGHT_W: Keys = [
  [0, 11],
  [62, 11],
  [ROOF0 - 2, 8],
  [ROOF1, 8],
  [182, 9],
  [228, 9.6],
  [LANE0 - 10, 9.6],
  [LANE0 + 2, 8.6],
  [LANE1 - 8, 8.6],
  [FOOT, 7],
  [CROWN, 7],
  [CROWN + 12, 8],
  [LIP, 8],
  [DOWN, 8.5],
  [DOWN + 20, 9.5],
  [1274, 9.5],
  [1288, 10],
  [LAP, 11],
]

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  if (s < 72) a.line = 0
  else if (s < 190) {
    a.line = s < 178 ? 2.6 : 2
    a.leftShoulder = a.rightShoulder = 0.8
  } else if (s < LANE0) {
    a.line = s < 226 ? 3.5 : 1
    if (s > 192 && s < 222) {
      // Over the lawn on the inside of the bend.
      a.rightShoulder = 4
      a.zones |= GP_ZONE.shortcut
    }
    for (const crest of JAPANTOWN.crests)
      if (s >= crest - 8 && s <= crest) a.zones |= GP_ZONE.ramp
  } else if (s < FOOT) a.line = 0
  else if (s <= LIP) {
    a.leftShoulder = a.rightShoulder = 0.6
    a.level = 1
    a.line = s < CROWN ? 1.6 : 0
    if (s >= LIP - 8) a.zones |= GP_ZONE.ramp
  } else if (s < DOWN - 4) {
    a.zones |= GP_ZONE.fall
    a.wall = 'fall'
    a.leftShoulder = a.rightShoulder = 0
    a.level = 1
  } else if (s < 1280) {
    a.level = 1
    a.leftShoulder = a.rightShoulder = 0.8
    a.line = s < 1135 ? 0 : s < 1205 ? 2.4 : 2
  } else a.line = s > 1290 && s < 1338 ? 3 : 0
  return a
}

/** The roofs of the mall, and a breakdown truck whose bed is a ramp. */
const DECKS: GpDeck[] = [
  {
    s0: ROOF0,
    s1: ROOF1,
    lat0: -10,
    lat1: -3.6,
    rail: true,
    rise: [
      [ROOF0, 0],
      [ROOF0 + 17, EAVES],
      [ROOF1, EAVES],
    ],
  },
  {
    s0: CREST1 - 18,
    s1: CREST1,
    lat0: -10.4,
    lat1: -4.4,
    rail: true,
    rise: [
      [CREST1 - 18, 0],
      [CREST1, 1.6],
    ],
  },
]

/**
 * A flower bed that grows out from one side in steps, so that its nose always
 * turns karts into the lane.
 */
function bed(s: number, from: number, to: number): GpBlock[] {
  return [0.4, 0.75, 1].map((share, i) => {
    const edge = from + (to - from) * share
    return {
      s0: s + i * 3,
      s1: s + 13,
      lat0: Math.min(from, edge),
      lat1: Math.max(from, edge),
      look: 'bed',
    }
  })
}

const BLOCKS: GpBlock[] = [
  // Flower beds make the lane crooked. The stairs beside it run straight.
  { s0: LANE0, s1: LANE1, lat0: 2.6, lat1: 3.6, look: 'stairwall' },
  ...bed(LANE0 + 2, -14.4, -5.4),
  ...bed(LANE0 + 20, 3.6, -5.2),
  ...bed(LANE0 + 38, -14.4, -5.4),
  // The hangers of the bridge between those who go and those who come.
  { s0: 1212, s1: 1254, lat0: -0.5, lat1: 0.5, look: 'median' },
]

const PLAN = { lap: LAP, y: ROAD_Y, soft: ROAD_SOFT }
const roadY = (s: number) => heightAt(PLAN, s)

/** A cable whose height is given above the water. */
function strung(
  s0: number,
  s1: number,
  lat: (s: number) => number,
  high: (s: number) => number,
  more: Partial<GpLine> = {},
): GpLine {
  const n = Math.max(2, Math.round((s1 - s0) / 6))
  return {
    at: Array.from({ length: n + 1 }, (_, i) => {
      const s = s0 + ((s1 - s0) * i) / n
      return [s, lat(s), high(s) - roadY(s)] as const
    }),
    ...more,
  }
}

/** Slack between posts that stand at these stations and heights. */
function slack(posts: Keys, sag: number) {
  return (s: number) => {
    let i = 0
    while (i < posts.length - 2 && s > posts[i + 1][0]) i++
    const [a, ya] = posts[i]
    const [b, yb] = posts[i + 1]
    const u = (s - a) / (b - a)
    return ya + (yb - ya) * u - 4 * sag * u * (1 - u)
  }
}

/** The cable of the cable cars, over the street from crest to crest. */
const wireHigh = slack(
  [
    [WIRE0, 14.2 + 2.9],
    [CREST1 + 12, 14.2 + 2.9],
    [CREST2 + 10, 18.4 + 2.7],
    [CREST3 + 10, 24 + 3.4],
    [WIRE1, 17.4 + 3.4],
  ],
  1,
)

/** Where one of them turns towards the other side of the street. */
const SWING = 388
const swing = (s: number) => Math.max(0, (s - SWING) / (WIRE1 - SWING))

const WIRES: GpRail = {
  kind: 'rail',
  s0: WIRE0,
  s1: WIRE1,
  board: 'air',
  leap: 6,
  pace: 1.1,
  look: 'wires',
  lines: [
    strung(WIRE0, WIRE1, () => -8.2, wireHigh),
    // The inner one swings over the street at the end, to the stairs, in an
    // arch above the heads of those who come flying off the third crest.
    strung(
      WIRE0,
      WIRE1,
      (s) => {
        const u = swing(s)
        return -5 + 10.6 * u * u * (3 - 2 * u)
      },
      (s) => wireHigh(s) + 0.2 + 3.6 * Math.sin(Math.PI * swing(s)),
    ),
  ],
  snags: [
    { s: CREST2 - 14, line: 1, look: 'lamp' },
    { s: CREST2 + 24, line: 0, look: 'lamp' },
    { s: CREST3 - 2, line: 1, look: 'lamp' },
  ],
}

/** Off the roof, over the first tower and down onto its cables. */
const flight = slack(
  [
    [LIP, 57.8],
    [LIP + LEAP, cableHeight(LIP + LEAP)],
  ],
  -5.6,
)
const onto = (more: number) => (s: number) =>
  s < LIP + LEAP ? flight(s) + (more * (s - LIP)) / LEAP : cableHeight(s) + more

/** Four cables side by side, and one of gold above them on the last lap. */
export const CABLES = [-5.1, -1.7, 1.7, 5.1] as const

/** Metres after the landing where each cable is broken. */
const GAPS: [number, number][][] = [
  [[140, 150]],
  [[78, 87]],
  [[222, 230]],
  [[50, 60]],
]
const ON = LIP + LEAP

const GRIND: GpRail = {
  kind: 'rail',
  s0: LIP,
  s1: DOWN,
  fly: LEAP,
  leap: 5,
  look: 'bridge',
  lines: [
    ...CABLES.map((lat, i) =>
      strung(LIP, DOWN, () => lat, onto(i === 0 || i === 3 ? 0.5 : 0), {
        gaps: GAPS[i].map(([a, b]) => [ON + a, ON + b] as const),
      }),
    ),
    strung(ON + 8, TOWER2 - 14, () => 0, onto(2), { lap0: 3 }),
  ],
  // Never two within three seconds on one cable, and the first of all only when
  // everybody has landed: children meet these too. Something bound to a lap
  // would have to be drawn by the theme, so they are there on every lap.
  snags: [
    { s: ON + 70, line: 2, look: 'painter' },
    { s: ON + 102, line: 0, look: 'lamp' },
    { s: ON + 170, line: 1, look: 'painter' },
    { s: ON + 190, line: 3, look: 'lamp' },
    { s: ON + 236, line: 0, look: 'lamp' },
  ],
}

/**
 * Rings of light round a cable: the quick line, always just before something in
 * the way or just after a gap. Coins and boxes hang on the other cables.
 */
function halo(d: number, line: number, more: Partial<GpBoostRing> = {}) {
  const s = ON + d
  const gold = line === 4
  const up = gold ? 2 : line % 3 ? 0 : 0.5
  const lateral = gold ? 0 : CABLES[line]
  return { ...ring(s, lateral, cableHeight(s) + up + 0.6, 1.5), ...more }
}

const HALOS: GpBoostRing[] = [
  halo(48, 2),
  halo(63, 3),
  halo(104, 3),
  halo(154, 0),
  halo(186, 0),
  halo(214, 1),
  halo(92, 4, { lap0: 3 }),
  halo(180, 4, { lap0: 3 }),
]

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 50, lanes: [-6, -2, 2, 6] },
    { id: 1, s: 152, lanes: [-1.5, 2, 5.5] },
    { id: 2, s: 226, lanes: [-6, -2, 2, 6] },
    { id: 3, s: 410, lanes: [-5, -1.7, 1.7, 5] },
    { id: 4, s: 566, lanes: [-4.5, -1.5, 1.5, 4.5] },
    { id: 5, s: 714, lanes: [-4.5, -1.5, 1.5, 4.5] },
    // For whoever is behind when everybody flies.
    { id: 6, s: 784, lanes: [-5.4, -1.8, 1.8, 5.4] },
    { id: 7, s: ON + 128, lanes: [CABLES[1], CABLES[2]] },
    { id: 8, s: 1150, lanes: [-6, -2, 2, 6] },
    { id: 9, s: 1292, lanes: [-6, -2, 2, 6] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  row(5, 16, 6, () => 0)
  row(5, 92, 13, (i) => (i % 2 ? 0 : 5))
  row(5, 108, 11, () => -7)
  row(4, 196, 6, () => 10)
  row(4, 286, 6, () => 4)
  row(4, 343, 6, () => 2)
  row(4, 436, 9, () => 6)
  row(6, 502, 9, (i) => (i % 2 ? 3 : -1))
  row(6, 590, 9, (i) => (i % 2 ? 4 : 0))
  row(6, 728, 7, (i) => (i % 2 ? 4 : 0))
  row(5, ON + 18, 5, () => CABLES[0])
  row(5, ON + 94, 5, () => CABLES[1])
  row(5, ON + 178, 5, () => CABLES[2])
  row(4, 1160, 7, () => 5)
  row(5, 1214, 8, () => -5)
  row(6, BELT0 + 4, 8, () => -6)
  row(3, 1362, 7, () => 3)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: 408, kind: 'split' },
  { s: 740, kind: 'split' },
  { s: 1140, kind: 'split' },
  { s: 0, kind: 'lap' },
]

/**
 * The way of those who drive home across the bridge. Where the median ends, all
 * karts come back to the middle, and in the bend children slide along the outer
 * rail: the cars keep out of both.
 */
const HOMEWARD: [number, number][] = [
  [1128, -8],
  [1174, -8],
  [1200, -4],
  [1212, -2.2],
  [1244, -2.2],
  [1268, -7.8],
]

const HAZARDS: GpHazardPlan[] = [
  // Two great drums lie in the plaza. They throw whoever drives over them.
  ...[-7.6, 7.6].map((lat) => ({
    kind: 'spring' as const,
    look: 'taiko',
    s: 44,
    lat,
    power: 8,
    r: 2,
    cheer: 'Boom!',
  })),
  { kind: 'swoop', look: 'pigeons', s: 64, every: 11, wide: 26 },
  // Sushi rides out of one kitchen and into the other.
  ...[0, 4.8].map((delay) => ({
    kind: 'cross' as const,
    look: 'sushi',
    fx: 'kick' as const,
    power: 5,
    s: 106,
    side: 1,
    speed: 5,
    len: 3.4,
    r: 1.2,
    tall: 1.2,
    every: 9.6,
    delay,
  })),
  ...[1, 5.5].map((delay) => ({
    kind: 'cross' as const,
    look: 'sushi',
    fx: 'kick' as const,
    power: 5,
    s: 142,
    side: -1,
    speed: 5.6,
    len: 3.4,
    r: 1.2,
    tall: 1.2,
    every: 9,
    delay,
  })),
  { kind: 'spring', look: 'awning', s: 116, lat: -7, up: EAVES, power: 10 },
  { kind: 'spring', look: 'awning', s: 142, lat: -7, up: EAVES, power: 10 },
  {
    kind: 'drop',
    look: 'paw',
    s: 178,
    lanes: [-6, -2.5],
    up: 9,
    every: 6,
    r: 2,
    ouch: 'High five!',
  },
  // Cable cars climb the hills on the right and come down the middle.
  ...[0, 13].map((delay) => ({
    kind: 'escort' as const,
    look: 'cablecar',
    fx: 'bump' as const,
    s: 226,
    s1: 404,
    lat: 6.4,
    speed: 9.5,
    len: 8,
    r: 1.4,
    tall: 3.7,
    draft: 2.6,
    every: 26,
    delay,
    ouch: 'Ding ding!',
  })),
  {
    kind: 'escort',
    look: 'cablecar',
    fx: 'bump',
    s: 404,
    s1: 226,
    lat: -1.6,
    speed: 9.5,
    len: 8,
    r: 1.4,
    tall: 3.7,
    draft: 0,
    every: 26,
    delay: 6,
    ouch: 'Ding ding!',
  },
  // Robots with somebody's dinner use the crossings, as they should.
  ...[
    [291, 1, 0],
    [291, -1, 6.4],
    [347, -1, 3],
    [347, 1, 9.4],
  ].map(([s, side, delay]) => ({
    kind: 'cross' as const,
    look: 'robot',
    fx: 'kick' as const,
    power: 5,
    s,
    side,
    delay,
    speed: 3.6,
    len: 1.9,
    r: 0.95,
    tall: 1.7,
    every: 12.8,
    ouch: 'Delivery delayed!',
  })),
  // The great white rice cake got away.
  {
    kind: 'roll',
    look: 'mochi',
    s: 402,
    s1: 300,
    lat: -3,
    speed: 10,
    r: 2.1,
    bounce: 3.4,
    weave: 2,
    wide: 5,
    every: 16,
    ouch: 'Mochi Dick!',
  },
  {
    kind: 'zone',
    look: 'stairs',
    s: LANE0 + 2,
    s1: LANE1 - 2,
    lat: 5.4,
    wide: 4.8,
    pace: 0.88,
  },
  // First floor: drums. Drive over them, or round them.
  ...[
    [498, 3.8],
    [512, -1.6],
    [526, 3.6],
  ].map(([s, lat]) => ({
    kind: 'spring' as const,
    look: 'taiko',
    s,
    lat,
    power: 6.5,
    r: 2,
    cheer: 'Boom!',
  })),
  // Third floor: two very round cats who want the same ring turn about. They
  // keep to the inside: karts that go too fast for the bend drift past them.
  {
    kind: 'spinner',
    look: 'sumo',
    fx: 'kick',
    power: 9,
    s: 631,
    lat: 1.8,
    side: 1,
    len: 6.8,
    r: 1.6,
    up: 0,
    tall: 4.4,
    every: 6.5,
    ouch: 'Belly bump!',
  },
  // Fourth floor: lucky cats wave. Mind the waving.
  ...[
    [676, 3.6, 0],
    [690, 0.4, 1.4],
    [704, 3.6, 2.8],
  ].map(([s, lat, delay]) => ({
    kind: 'drop' as const,
    look: 'catpaw',
    s,
    lat,
    delay,
    up: 6,
    r: 1.5,
    run: 1.5,
    warn: 1.2,
    every: 4.2,
    ouch: 'High five!',
  })),
  // Fifth floor: the tea is stirred by machine.
  {
    kind: 'spinner',
    look: 'whisk',
    fx: 'kick',
    power: 6,
    s: 738,
    lat: 3.6,
    side: 1,
    len: 6.6,
    r: 0.45,
    tall: 1.3,
    every: 4.4,
    ouch: 'Well stirred!',
  },
  // One at a time, and more often when everybody knows the first. They stop short
  // of the whisk and keep to the outside, so that whoever was stirred has room.
  ...[{ delay: 0 }, { delay: 7, lap0: 2 }].map((more) => ({
    kind: 'roll' as const,
    look: 'daruma',
    s: 779,
    s1: 756,
    lat: -3.4,
    wide: 1.6,
    speed: 7,
    r: 1.2,
    weave: 0.5,
    warn: 2,
    every: 14,
    ...more,
  })),
  { kind: 'swoop', look: 'gulls', s: 925, up: 3.4, every: 8, wide: 34 },
  { kind: 'swoop', look: 'gulls', s: 1015, up: 3.4, every: 9, wide: 34 },
  // Last lap: somebody lit the fuses of the fireworks.
  ...[
    [0, 0],
    [3, 10],
    [1, 20],
  ].map(([i, delay]) => ({
    kind: 'escort' as const,
    look: 'fuse',
    fx: 'slow' as const,
    s: DOWN - 24,
    s1: ON + 14,
    lat: CABLES[i],
    up: UNDER + (i % 3 ? 0 : 0.5),
    speed: 12,
    warn: 3,
    len: 1.6,
    r: 0.7,
    tall: 1.5,
    draft: 0,
    every: 30,
    delay,
    lap0: 3,
    ouch: 'Hot feet!',
  })),
  // Those who come the other way have not seen any of this in the fog. The lane
  // right of the middle is always free, and beside the median the far left.
  ...[{ delay: 0 }, { delay: 12 }, { delay: 6, lap0: 3 }].map((more) => ({
    kind: 'escort' as const,
    look: 'car',
    fx: 'bump' as const,
    s: 1276,
    s1: 1128,
    sway: HOMEWARD,
    speed: 10,
    warn: 3,
    len: 4.6,
    r: 1.15,
    tall: 1.7,
    draft: 0,
    every: 24,
    ouch: 'Honk!',
    ...more,
  })),
  ...[0, 8].map((delay) => ({
    kind: 'escort' as const,
    look: 'bus',
    fx: 'bump' as const,
    s: 1128,
    s1: 1276,
    lat: 6.4,
    speed: 14,
    len: 7.5,
    r: 1.35,
    tall: 3.2,
    draft: 2.6,
    every: 16,
    delay,
    ouch: 'Exact change only!',
  })),
  {
    kind: 'wind',
    look: 'gust',
    s: 1146,
    s1: 1200,
    across: 5,
    side: 0,
    run: 2.6,
    every: 9,
    tall: 12,
  },
  // A belt of maki carries you past the grills.
  {
    kind: 'wind',
    look: 'belt',
    s: BELT0,
    s1: BELT1,
    lat: -6.6,
    wide: 5,
    along: 7,
    tall: 1.2,
  },
  // Fish cake that hops out of the ramen.
  {
    kind: 'drop',
    look: 'naruto',
    s: 1318,
    s1: 1304,
    lanes: [0, 4],
    up: 7,
    r: 1.5,
    run: 3,
    every: 6.5,
    lap0: 2,
  },
  { kind: 'spring', look: 'taiko', s: 1352, lat: 6.4, power: 8, r: 2 },
  // The dragon dances across, and does not look.
  {
    kind: 'cross',
    look: 'dragon',
    // It is made of paper: one goes through it, and loses some speed.
    fx: 'slow',
    s: 1372,
    side: 0,
    speed: 9,
    len: 14,
    r: 1.4,
    tall: 3,
    every: 13,
    ouch: 'Year of the kart!',
  },
  {
    kind: 'patrol',
    look: 'mikoshi',
    s: 1296,
    s1: 1346,
    lat: 7,
    len: 4,
    r: 1.7,
    tall: 3.4,
    every: 16,
    lap0: 3,
  },
]

/** Sliding doors of paper, four leaves each. Nobody waits for them to open. */
const DOORS = [486, 548, 572, 594, 661, 723].flatMap((s) =>
  crateRow(s, 0, 4, { r: 1.66, tall: 5.4, look: `door${s}` }),
)

/**
 * Whoever leads has to break through these. The hole is still there for those
 * who follow, so that a wall brings the field together again.
 */
const WALLS = [
  // Barrels of rice wine, stacked where the plaza ends, as at every shrine.
  // The road is wider on the left there.
  [76, -0.5, 10, 'barrel'],
  [78.4, -0.6, 9, 'barrel'],
  // Parcels that nobody was at home for.
  [183, 0, 9, 'parcel'],
  [185.4, 0, 10, 'parcel'],
  [306, -0.5, 10, 'parcel'],
  [308.4, -0.5, 11, 'parcel'],
  // Barrels again, before the market.
  [1262, 0, 10, 'barrel'],
  [1264.4, 0, 9, 'barrel'],
].flatMap(([s, lat, n, look]) =>
  crateRow(s as number, lat as number, n as number, {
    look: look as string,
    r: 0.86,
    tall: 1.8,
  }),
)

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
  bank: (s, auto) => (s > FOOT - 8 && s < LIP ? auto * 0.5 : auto),
  noRespawn: (s) => s > LIP - 6 && s < DOWN,
  fittings: {
    rides: [WIRES, GRIND],
    crates: crates([...DOORS, ...WALLS]),
    ramps: [
      { s: CREST1 - 8, length: 8, vy: 10.5, lat0: -4.4, lat1: 20 },
      // On the bed of the truck: this throws karts up to the cable. The audit
      // does not count it, because they are 1.6 m above the road.
      { s: CREST1 - 8, length: 8, vy: 9, lat0: -20, lat1: -4.4 },
      { s: CREST2 - 8, length: 8, vy: 12.5 },
      { s: CREST3 - 8, length: 8, vy: 13 },
      { s: ROOF1 - 8, length: 8, vy: 5, lat0: -10, lat1: -3.6 },
    ],
    glide: [],
    updrafts: [],
    rings: HALOS,
    pads: [
      pad(20, 0),
      pad(74, 2.5),
      pad(130, -7),
      pad(166, 3.4),
      // Everybody sees now that the truck is a way up.
      pad(238, -7.4),
      pad(346, 4),
      pad(422, 6),
      pad(492, 1),
      pad(556, 1),
      pad(612, 1.4),
      pad(645, 1),
      pad(682, -3.4),
      pad(716, 1.2),
      pad(760, 1.5),
      pad(790, -3.4, 2.6),
      pad(790, 3.4, 2.6),
      pad(1146, 1.8),
      pad(1206, -4),
      pad(1272, 0),
      pad(1330, 1.6),
      pad(1358, 0),
    ],
    water: [],
    falls: [{ s0: LIP, s1: DOWN - 4, drop: 24 }],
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
    { s: 26, back: 24, side: -14, up: 8 },
    { s: 130, back: 24, side: -4, up: 9 },
    { s: 300, back: 40, side: 20, up: 12 },
    { s: 452, back: 40, side: 13, up: 12 },
    { s: 700, back: 20, side: -34, up: 14 },
    { s: 910, back: 62, side: -26, up: 22 },
    { s: 1140, back: 34, side: 12, up: 9 },
    { s: 1320, back: 26, side: -8, up: 9 },
  ],
})
