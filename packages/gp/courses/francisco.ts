import { crates } from '../crates'
import { hazards, type GpHazardPlan } from '../mobs'
import type { GpLine, GpRail } from '../rides/types'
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

/** Height of the main cables of the bridge above the water. */
export function cableHeight(s: number) {
  if (s > TOWER2) {
    const u = (s - TOWER2) / (DOWN - TOWER2)
    // From the second tower down to the deck, with a little slack.
    return SADDLE + (DECK + 2 - SADDLE) * u - 5 * u * (1 - u)
  }
  const u = (2 * (s - (TOWER1 + TOWER2) / 2)) / (TOWER2 - TOWER1)
  return SAG + (SADDLE - SAG) * u * u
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
    strung(
      WIRE0,
      WIRE1,
      () => -5,
      (s) => wireHigh(s) + 0.2,
    ),
  ],
  snags: [
    { s: CREST2 - 14, line: 1, look: 'lamp' },
    { s: CREST2 + 30, line: 0, look: 'lamp' },
    { s: CREST3 + 18, line: 1, look: 'lamp' },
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
  snags: [
    { s: ON + 44, line: 1, look: 'lamp' },
    { s: ON + 70, line: 2, look: 'painter' },
    { s: ON + 102, line: 0, look: 'lamp' },
    { s: ON + 118, line: 3, look: 'lamp' },
    { s: ON + 152, line: 2, look: 'lamp' },
    { s: ON + 170, line: 1, look: 'painter' },
    { s: ON + 190, line: 3, look: 'lamp' },
    { s: ON + 236, line: 0, look: 'lamp' },
  ],
}

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 50, lanes: [-6, -2, 2, 6] },
    { id: 1, s: 206, lanes: [-6, -2, 2, 6] },
    { id: 2, s: 410, lanes: [-5, -1.7, 1.7, 5] },
    { id: 3, s: 566, lanes: [-4.5, -1.5, 1.5, 4.5] },
    { id: 4, s: 714, lanes: [-4.5, -1.5, 1.5, 4.5] },
    { id: 5, s: ON + 128, lanes: [...CABLES] },
    { id: 6, s: 1150, lanes: [-6, -2, 2, 6] },
    { id: 7, s: 1292, lanes: [-6, -2, 2, 6] },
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

const HAZARDS: GpHazardPlan[] = []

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
    crates: crates([]),
    ramps: [
      { s: CREST1 - 8, length: 8, vy: 10.5, lat0: -4.4, lat1: 20 },
      { s: CREST1 - 8, length: 8, vy: 9, lat0: -20, lat1: -4.4 },
      { s: CREST2 - 8, length: 8, vy: 12.5 },
      { s: CREST3 - 8, length: 8, vy: 13 },
      { s: ROOF1 - 8, length: 8, vy: 5, lat0: -10, lat1: -3.6 },
    ],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [
      pad(74, 2.5),
      pad(130, -7),
      pad(236, 2),
      pad(346, 4),
      pad(422, 6),
      pad(492, 1),
      pad(556, 1),
      pad(622, 1),
      pad(686, 1),
      pad(748, 1),
      pad(790, -3.4, 2.6),
      pad(790, 3.4, 2.6),
      pad(1206, -4),
      pad(1272, 0),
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
