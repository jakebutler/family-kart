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

const LAP = 1300

// Clockwise from the start line, facing north. Right turns are positive.
const LEGS: readonly Leg[] = [
  { len: 34 }, // Main Street
  { r: 100, deg: -16 },
  { r: 100, deg: 16 },
  { len: 62 }, // through the wall of the terminal
  { r: 46, deg: 90 }, // the carousel
  { len: 46 },
  { r: 34, deg: 180 }, // up the boarding ramp
  { len: 310 }, // the jumbo, the runway and the leap
  { r: 80, deg: -90 }, // over the dunes
  { len: 82, flex: true }, // splashdown
  { r: 58, deg: -90 },
  { len: 203, flex: true }, // the beach and the bluff
  { r: 42, deg: -90 }, // Taxiway Bend
  { len: 45 },
]

/**
 * Where things are. The scenery reads these, so that walls, wings and signs
 * move with the road.
 */
export const SEGUNDO = {
  lap: LAP,
  /** The baggage hall, from the hatch in the wall to the apron. */
  hall: [108, 262],
  carousel: [162, 224],
  /** The jumbo: tail door, foot of the stairs, end of the nose. */
  tail: 384,
  stairs: 400,
  nose: 490,
  /** Foot of the slide, where the runway starts. */
  runway: 506,
  lip: 646,
  /** End of the drop below the lip. */
  dunes: 688,
  water: [800, 1020],
  bluff: 1110,
  /** Middle of the taxiway that crosses above the road. */
  bridge: 1236,
} as const

const { lip: LIP } = SEGUNDO
const [WATER0, WATER1] = SEGUNDO.water

const SECTIONS: GpSection[] = [
  { key: 'main', name: 'Main Street', s0: 0, s1: 108 },
  { key: 'bags', name: 'Baggage Claim', s0: 108, s1: 262 },
  { key: 'gate', name: 'Gate 7', s0: 262, s1: 384 },
  { key: 'jumbo', name: 'Aisle Be Back', s0: 384, s1: 506 },
  { key: 'runway', name: 'Runway 25 Left', s0: 506, s1: LIP },
  { key: 'flight', name: 'Over the Dunes', s0: LIP, s1: WATER0 },
  { key: 'splash', name: 'Dockweiler Splash', s0: WATER0, s1: WATER1 },
  { key: 'beach', name: 'Beach Fires', s0: WATER1, s1: 1120 },
  { key: 'home', name: 'Final Approach', s0: 1120, s1: LAP },
]

const ROAD_Y: Keys = [
  [0, 13],
  [40, 14],
  [78, 13.4],
  [90, 13],
  [100, 12.4],
  [104, 11],
  [124, 6.8],
  [134, 6.6],
  [160, 6.6],
  // The belt climbs, then a chute drops onto the apron.
  [208, 10.8],
  [234, 11],
  [250, 7.6],
  [290, 7.6],
  [378, 24.6],
  [386, 25],
  [SEGUNDO.nose, 25],
  [SEGUNDO.runway, 20.2],
  [520, 20],
  [600, 20],
  [630, 23],
  [LIP, 27],
  [LIP + 4, 26.6],
  [SEGUNDO.dunes, 7],
  [712, 4.4],
  [736, 5.6],
  [764, 2.4],
  [786, 1],
  [WATER0, -1],
  [822, -7],
  [860, -8],
  [900, -6.6],
  [950, -7.8],
  [994, -6],
  [1022, 0.8],
  [1038, 1],
  [1056, 3.2],
  [1068, 1.2],
  [1106, 1.6],
  [1192, 11.6],
  [1216, 12.4],
  [1250, 12],
  [LAP, 13],
]

/** Smoothing half-width in metres. Ramps and lips stay crisp. */
const ROAD_SOFT: Keys = [
  [0, 9],
  [84, 8],
  [96, 2],
  [104, 3],
  [116, 6],
  [130, 9],
  [240, 8],
  [286, 8],
  [366, 6],
  [482, 3],
  [506, 4],
  [600, 8],
  [630, 6],
  [640, 1],
  [654, 1],
  [688, 4],
  [700, 7],
  [980, 7],
  [1010, 4],
  [1040, 5],
  [1052, 1.5],
  [1062, 1.5],
  [1072, 6],
  [LAP, 9],
]

const LEFT_W: Keys = [
  [0, 9.5],
  [40, 10],
  [54, 12],
  [76, 12],
  [92, 9.5],
  [150, 9.5],
  [166, 14.5],
  [220, 14.5],
  [236, 9.5],
  [370, 9.5],
  [386, 9],
  [502, 9],
  [520, 13],
  [LIP, 13],
  [664, 16],
  [790, 16],
  [830, 14],
  [1000, 13],
  [1024, 12],
  [1140, 12],
  [1156, 9],
  [LAP, 9.5],
]

const RIGHT_W: Keys = LEFT_W

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  const [hall0, hall1] = SEGUNDO.hall
  if (s < hall0) {
    if (s >= 90 && s < 100) a.zones |= GP_ZONE.ramp
  } else if (s < hall1) {
    a.wall = 'cliff'
    a.leftShoulder = a.rightShoulder = 0.6
  } else if (s < SEGUNDO.tail) {
    if (s > 300) {
      a.level = 1
      a.leftShoulder = a.rightShoulder = 0.6
      a.line = 3
    }
  } else if (s < SEGUNDO.nose) {
    a.level = 1
    a.wall = 'cliff'
    a.leftShoulder = a.rightShoulder = 0.4
    a.line = -4.4
  } else if (s < LIP) {
    a.level = 1
    if (s < SEGUNDO.runway) a.leftShoulder = a.rightShoulder = 0.4
    if (s >= 630) a.zones |= GP_ZONE.ramp | GP_ZONE.glide
  } else if (s < SEGUNDO.dunes) {
    a.zones |= GP_ZONE.glide | GP_ZONE.fall
  } else if (s < WATER0) {
    a.surface = 'dirt'
    a.wall = 'none'
    a.zones |= GP_ZONE.glide
  } else if (s < WATER1) {
    a.level = -1
    a.wall = 'none'
    a.surface = 'water'
    a.zones |= GP_ZONE.water
    if (s < 920) a.zones |= GP_ZONE.glide
    if (s >= 1000) a.zones |= GP_ZONE.ramp
    a.line = s > 900 ? -2 : 0
  } else if (s < SEGUNDO.bluff) {
    if (s < 1028) a.zones |= GP_ZONE.ramp
    if (s >= 1044 && s <= 1056) a.zones |= GP_ZONE.ramp
  } else if (s < 1188) a.line = 0
  else if (s < 1254) {
    a.line = -3.5
    // Ice plant inside the last bend: shorter, and slow without a boost.
    if (s >= 1196 && s <= 1244) {
      a.leftShoulder = 5
      a.zones |= GP_ZONE.shortcut
    }
  }
  return a
}

const yAt = (s: number) => heightAt({ lap: LAP, y: ROAD_Y, soft: ROAD_SOFT }, s)

const UPPER = 4.4

const DECKS: GpDeck[] = [
  // The stairs to the upper deck of the jumbo, with a leap out of the nose.
  {
    s0: SEGUNDO.stairs,
    s1: SEGUNDO.nose,
    lat0: 1.8,
    lat1: 9.2,
    rail: true,
    rise: [
      [SEGUNDO.stairs, 0],
      [SEGUNDO.stairs + 17, UPPER],
      [SEGUNDO.nose - 12, UPPER],
      [SEGUNDO.nose, UPPER + 1.2],
    ],
  },
  // Up the lifeguards' ramp and off the end.
  {
    s0: 1074,
    s1: 1116,
    lat0: 5.2,
    lat1: 11.6,
    rail: true,
    rise: [
      [1074, 0],
      [1090, 3.2],
      [1106, 3.2],
      [1116, 4],
    ],
  },
]

const BLOCKS: GpBlock[] = [
  { s0: 54, s1: 72, lat0: -2, lat1: 2, look: 'island' },
  { s0: 164, s1: 222, lat0: -4, lat1: 4, look: 'carousel' },
  // Galley and lavatories, between the aisle and the stairs.
  {
    s0: SEGUNDO.stairs - 4,
    s1: SEGUNDO.nose,
    lat0: 0.4,
    lat1: 1.8,
    look: 'galley',
  },
  { s0: 1080, s1: 1087, lat0: -7, lat1: -3, look: 'bonfire' },
  { s0: 1100, s1: 1107, lat0: -2, lat1: 2, look: 'bonfire' },
]

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 80, lanes: [-6, -2, 2, 6] },
    { id: 1, s: 264, lanes: [-6, -2, 2, 6] },
    { id: 2, s: 374, lanes: [-6, -2, 2, 6] },
    { id: 3, s: 548, lanes: [-9, -3, 3, 9] },
    { id: 4, s: 696, lanes: [-8, -2.6, 2.6, 8], y: 23.4 },
    { id: 5, s: 900, lanes: [-7, -2.4, 2.4, 7], y: -3.6 },
    { id: 6, s: 1040, lanes: [-7, -2.4, 2.4, 7] },
    { id: 7, s: 1184, lanes: [-6, -2, 2, 6] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  row(4, 24, 5, () => 0)
  row(4, 118, 7, (i) => (i % 2 ? 2 : -2))
  row(6, 172, 9, () => -10.5)
  row(5, 178, 9, () => 8)
  row(5, 300, 11, () => 5)
  row(5, 416, 14, (i) => (i % 2 ? -2.6 : -6.6))
  row(5, 424, 11, () => 5.5)
  row(5, 560, 9, () => -10)
  row(5, 580, 9, () => 10)
  row(
    5,
    664,
    12,
    () => -2,
    (i) => 29.5 - i * 1.4,
  )
  row(5, 700, 10, (i) => Math.sin(i) * 4)
  // Down into the seaplane, and out through its nose.
  row(
    8,
    842,
    8.5,
    (i) => Math.max(-6, 1 - i * 1.8),
    (i) => Math.max(-4, -2.6 - i * 0.4),
  )
  row(
    5,
    936,
    8,
    (i) => -5 + i,
    () => -4,
  )
  row(
    3,
    1061,
    5,
    () => 0,
    (i) => yAt(1056) + [1.2, 1.5, 0.9][i],
  )
  row(4, 1126, 7, (i) => (i % 2 ? 3 : -3))
  row(5, 1200, 9, () => -11)
  row(4, 1262, 7, () => 0)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: 330, kind: 'split' },
  { s: 620, kind: 'split' },
  { s: 1034, kind: 'split' },
  { s: 0, kind: 'lap' },
]

/**
 * The departures. Hazards run by the clock and cannot wait for a kart, so the
 * runway is as busy as a real one: a jet leaves on each side in turn, at the
 * speed of a kart. Whoever comes out of the nose, first or last, finds a wing
 * overhead and a tail ahead, all the way to the sea.
 */
export const JETS = 8
/** Seconds between one jet and the next. */
const GAP = 2
/** Metres from the middle of the runway to the middle of a jet. */
export const JET_LANE = 22

function jets(): GpHazardPlan[] {
  const s = 516
  const s1 = 810
  const ground = (at: number) => yAt(at)
  // Heights of the wheels, absolute, by station.
  const climb: Keys = [
    [s, 20],
    [610, 20],
    [640, 24],
    [690, 31],
    [760, 33],
    [s1, 44],
  ]
  const path: [number, number][] = []
  for (let at = s; at <= s1; at += 6) {
    let i = 0
    while (i < climb.length - 2 && at > climb[i + 1][0]) i++
    const [a, ya] = climb[i]
    const [b, yb] = climb[i + 1]
    path.push([at, ya + ((yb - ya) * (at - a)) / (b - a) - ground(at)])
  }
  return Array.from({ length: JETS }, (_, i) => {
    const side = i % 2 ? 1 : -1
    return {
      kind: 'escort',
      look: `jet${i}`,
      cheer: 'Cleared for take-off!',
      s,
      s1,
      every: JETS * GAP,
      delay: i * GAP,
      speed: 25,
      warn: 0.5,
      path,
      sway: [
        [s, side * 40],
        [s + 40, side * JET_LANE],
        [s1, side * JET_LANE],
      ],
      r: 4,
      len: 34,
      tall: 9,
      draft: 15,
    } satisfies GpHazardPlan
  })
}

const HAZARDS: GpHazardPlan[] = [
  ...jets(),
  // Main Street: Captain Gil looks for snacks.
  {
    kind: 'swoop',
    look: 'gull',
    cheer: 'Fries saved!',
    ouch: 'Snack tax!',
    s: 44,
    every: 9,
    side: 0,
    wide: 34,
  },
  // Baggage Claim.
  {
    kind: 'zone',
    look: 'belt',
    s: 160,
    s1: 226,
    lat: -9.4,
    wide: 10,
    pace: 1.25,
  },
  {
    kind: 'roll',
    look: 'suitcase',
    cheer: 'Travelling light!',
    ouch: 'Lost luggage!',
    s: 228,
    s1: 150,
    lanes: [-9, -11, -7],
    every: 17,
    speed: 7,
    r: 1.7,
    bounce: 1.4,
    weave: 1,
  },
  {
    kind: 'drop',
    look: 'stamp',
    cheer: 'No visa needed!',
    ouch: 'Approved!',
    s: 180,
    lat: 7,
    every: 4,
    r: 1.7,
    up: 5,
    run: 1.4,
  },
  {
    kind: 'drop',
    look: 'stamp',
    cheer: 'No visa needed!',
    ouch: 'Approved!',
    s: 200,
    lat: 10.6,
    every: 4,
    delay: 2,
    r: 1.7,
    up: 5,
    run: 1.4,
  },
  // The apron.
  {
    kind: 'cross',
    look: 'train',
    cheer: 'Express bag drop!',
    ouch: 'Mind the bags!',
    s: 276,
    every: 11,
    side: -1,
    len: 11,
    r: 1.3,
    speed: 7,
    lap1: 2,
  },
  // A spare tire gets away down the boarding ramp.
  {
    kind: 'roll',
    look: 'tire',
    cheer: 'Good as new!',
    ouch: 'So tired!',
    s: 374,
    s1: 296,
    wide: 12,
    every: 14,
    speed: 9,
    r: 1.5,
    bounce: 2.4,
  },
  {
    kind: 'cross',
    look: 'truck',
    cheer: 'Extra shot!',
    ouch: 'Decaf!',
    s: 278,
    every: 8,
    side: 1,
    len: 7,
    r: 1.6,
    speed: 8,
    lap0: 2,
  },
  // In the jumbo.
  {
    kind: 'patrol',
    look: 'trolley',
    cheer: 'No thanks!',
    ouch: 'Chicken or pasta?',
    s: 428,
    lat: -4.4,
    wide: 6,
    every: 4.4,
  },
  {
    kind: 'patrol',
    look: 'trolley',
    cheer: 'No thanks!',
    ouch: 'Chicken or pasta?',
    s: 458,
    lat: -4.4,
    wide: 6,
    every: 4.4,
    delay: 2.2,
  },
  {
    kind: 'roll',
    look: 'can',
    cheer: 'Refreshing!',
    ouch: 'Fizzed!',
    s: 486,
    s1: 404,
    lanes: [-6.6, -4.4, -2.2],
    every: 14,
    speed: 9,
    r: 1,
    lap0: 3,
  },
  // The lockers have opinions about how they were packed.
  {
    kind: 'drop',
    look: 'locker',
    cheer: 'Packed light!',
    ouch: 'Contents shifted!',
    s: 420,
    lat: -6.6,
    every: 5,
    r: 1,
    up: 6.4,
    run: 1.8,
  },
  {
    kind: 'drop',
    look: 'locker',
    cheer: 'Packed light!',
    ouch: 'Contents shifted!',
    s: 456,
    lat: -2.4,
    every: 5,
    delay: 2.5,
    r: 1,
    up: 6.4,
    run: 1.8,
  },
  // Engines blow down the start of the runway: a shove in the back.
  {
    kind: 'wind',
    look: 'blast',
    s: 514,
    s1: 546,
    every: 4,
    run: 2.2,
    warn: 1.2,
    along: 6,
  },
  // The bay.
  {
    kind: 'swim',
    look: 'lion',
    cheer: 'Nice dive!',
    ouch: 'Excuse me!',
    s: 870,
    y: -4.6,
    every: 6,
    wide: 20,
  },
  {
    kind: 'swim',
    look: 'lion',
    cheer: 'Nice dive!',
    ouch: 'Excuse me!',
    s: 904,
    y: -4,
    every: 6,
    delay: 3,
    wide: 20,
  },
  {
    kind: 'swim',
    look: 'whale',
    cheer: 'Whale hello!',
    s: 944,
    s1: 986,
    lat: 4,
    y: -5,
    tall: 5,
    r: 3,
    len: 16,
    fx: 'launch',
    power: 20,
    every: 9,
    run: 6,
    warn: 1,
  },
  // The beach. Surfers have the right of way; just ask them.
  {
    kind: 'cross',
    look: 'surfers',
    cheer: 'Hang ten!',
    ouch: 'Wipe-out!',
    s: 1036,
    every: 11,
    side: -1,
    len: 6,
    r: 1.1,
    speed: 6,
  },
  // A jet comes in very low, and pushes everybody up the boardwalk.
  {
    kind: 'wind',
    look: 'lowjet',
    s: 1114,
    s1: 1160,
    every: 8,
    run: 2.2,
    warn: 1.6,
    along: 5,
  },
  {
    kind: 'cross',
    look: 'pillow',
    cheer: 'Have a nice trip!',
    ouch: 'Oof. Soft!',
    s: 1140,
    every: 13,
    side: 0,
    len: 3,
    r: 1.2,
    speed: 4.5,
  },
  {
    kind: 'roll',
    look: 'ball',
    cheer: 'Nice save!',
    ouch: 'Spiked!',
    s: 1166,
    s1: 1084,
    wide: 12,
    every: 19,
    speed: 7,
    r: 1.8,
    bounce: 3,
  },
]

export const segundoCourse = buildPlan({
  key: 'segundo',
  name: 'Jetstream Junction GP',
  lap: LAP,
  legs: LEGS,
  y: ROAD_Y,
  soft: ROAD_SOFT,
  left: LEFT_W,
  right: RIGHT_W,
  attr: attrAt,
  flat: (s) => s > 100 && s < 156,
  fittings: {
    ramps: [
      {
        s: SEGUNDO.nose - 12,
        length: 12,
        vy: 4,
        lat0: 1.8,
        lat1: 9.2,
      },
      // Over the kerb and in through the baggage hatch.
      { s: 90, length: 10, vy: 5 },
      { s: 1044, length: 12, vy: 7 },
      { s: 1104, length: 12, vy: 5, lat0: 5.2, lat1: 11.6 },
    ],
    glide: [{ s: LIP, vy: 4.4 }],
    updrafts: [
      { s: 716, lateral: 9, radius: 6, lift: 7 },
      { s: 772, lateral: -8, radius: 6, lift: 7 },
    ],
    rings: [
      ring(676, -7, 29),
      ring(676, 7, 24),
      ring(716, 9, 26),
      ring(708, -5, 17),
      ring(752, -8, 24),
      ring(756, 5, 15),
      ring(796, 6, 19),
      ring(834, 0, 11),
      ring(866, 3, -3.6),
      ring(912, -3, -4),
      ring(952, -4, -4.4),
      ring(974, 4, 3.4),
      ring(996, -3, -3),
    ],
    pads: [
      pad(210, -8),
      pad(250, 0, 2.4),
      pad(444, -4.4),
      pad(512, -4.4, 2.4),
      pad(556, 7.5),
      pad(556, -7.5),
      pad(598, 4.4),
      pad(598, -4.4),
      pad(1030, 0, 2.4),
      pad(1128, 0),
      pad(1260, -3),
      pad(1260, 3),
    ],
    water: [{ s0: WATER0, s1: WATER1, yMin: -9, yMax: 0 }],
    falls: [{ s0: LIP, s1: SEGUNDO.dunes, drop: 6 }],
    decks: DECKS,
    blocks: BLOCKS,
    currents: [{ s0: 876, s1: 908, lateral: -6, y: -4, radius: 3.4 }],
    air: [
      {
        s0: LIP - 8,
        s1: 862,
        ceil: [
          [LIP - 8, 33],
          [700, 33],
          [780, 28],
          [826, 16],
          [862, 7],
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
    { s: 40, back: 34, side: -6, up: 8 },
    { s: 190, back: 26, side: 4, up: 5 },
    { s: 330, back: 40, side: 30, up: 16 },
    { s: 440, back: 26, side: -4, up: 4 },
    { s: 580, back: 40, side: -14, up: 9 },
    { s: 700, back: 60, side: 10, up: 30 },
    { s: 880, back: 14, side: 5, up: 5 },
    { s: 1060, back: 30, side: -14, up: 9 },
    { s: 1230, back: 30, side: 10, up: 9 },
  ],
})
