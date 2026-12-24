import { type GpHazardPlan, hazards } from '../mobs'
import { ring } from '../rides/shapes'
import type { GpRail, GpRide } from '../rides/types'
import {
  GP_ZONE,
  type GpBlock,
  type GpBoxRow,
  type GpCheckpoint,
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
} from './kit'

/** The great wheel. Its road starts and ends on top of it. */
const WHEEL = ring({ radius: 28, shift: 20, ease: 0.15 })

const FLOOR = 12.6
/** Upper floor of the terminal, and the cabin of the jumbo. */
const CABIN = 19.5
const TARMAC = 13.4
const LIP = 25.6
const ORBIT = 330
const SAND = 3

/** The carousel: just wide enough that nobody has to brake for it. */
const REEL = 31.6

/** Metres on the map that each stretch takes. */
const RUN = {
  main: 26,
  bend: 21.55,
  xray: 37.6,
  carousel: 1.5 * Math.PI * REEL,
  jumbo: 128,
  runway: 134,
  ramp: 40,
  up: 200,
  dock: 42,
  gap: 66,
  dish: 89.27,
  solar: 44,
  lab: 64,
  hatch: 26,
  /** Straights that close the lap. Their true lengths come out of the plan. */
  down: 306,
  beach: 66,
  dunes: 62.8,
  home: 36,
}

// From the start line, facing north. Right turns are positive.
const LEGS: readonly Leg[] = [
  { len: RUN.main }, // Main Street
  { r: 95, deg: 13 },
  { r: 95, deg: -13 },
  { len: RUN.xray }, // through the X-ray machine
  { r: REEL, deg: 270 }, // the carousel, one floor up
  { len: RUN.jumbo }, // tail to nose
  { len: RUN.runway },
  { len: RUN.ramp },
  { r: 460, deg: -25 }, // up
  { len: RUN.dock },
  { len: RUN.gap }, // from one module to the next
  { r: 33, deg: -155 }, // round the dish
  { len: RUN.solar },
  { len: RUN.lab }, // greenhouse or laboratory
  { shape: WHEEL },
  { len: RUN.hatch },
  { len: RUN.down, flex: true },
  { len: RUN.beach },
  { r: 40, deg: -90 }, // up through the dunes
  { len: RUN.home, flex: true },
]

/** Stations at which each stretch ends, whole and even. */
const S = (() => {
  let s = 0
  const go = (flat: number, rise = 0) =>
    Math.round((s += Math.hypot(flat, rise)) / 2) * 2
  const hall = go(RUN.main + RUN.bend * 2)
  const xray = go(RUN.xray)
  const carousel = go(RUN.carousel, CABIN - FLOOR)
  const nose = go(RUN.jumbo, 1.6)
  const runway = go(RUN.runway)
  const lip = go(RUN.ramp, 13.4)
  const up = go(RUN.up, ORBIT - LIP)
  const dock = go(RUN.dock)
  const gap = go(RUN.gap)
  const dish = go(RUN.dish)
  const solar = go(RUN.solar)
  const lab = go(RUN.lab)
  const wheel = go(WHEEL.length)
  const hatch = go(RUN.hatch)
  const down = go(RUN.down, ORBIT - SAND + 26)
  const beach = go(RUN.beach)
  const dunes = go(RUN.dunes, 7)
  const lap = go(RUN.home)
  return {
    hall,
    xray,
    carousel,
    nose,
    runway,
    lip,
    up,
    dock,
    gap,
    dish,
    solar,
    lab,
    wheel,
    hatch,
    down,
    beach,
    dunes,
    lap,
  }
})()

const LAP = S.lap

/**
 * Where things are. The scenery reads these, so that walls, wings and signs
 * move with the road.
 */
export const SEGUNDO = {
  ...S,
  /** Radius of the road round the carousel. */
  reel: REEL,
  /** The jumbo, from its tail door to the lip of its nose. */
  cabin: [S.carousel + 36, S.nose - 18],
  /** What one leaps over between two modules. */
  leap: [S.dock, S.dock + 28],
  /** Way up and way down. */
  launch: [S.lip, S.up],
  fall: [S.hatch, S.down],
} as const

const [UP0, UP1] = SEGUNDO.launch
const [DOWN0, DOWN1] = SEGUNDO.fall
const [LEAP0, LEAP1] = SEGUNDO.leap

const SECTIONS: GpSection[] = [
  { key: 'main', name: 'Main Street', s0: 0, s1: S.hall },
  { key: 'bags', name: 'Baggage Claim', s0: S.hall, s1: S.carousel },
  { key: 'jumbo', name: 'Aisle Be Back', s0: S.carousel, s1: S.nose },
  { key: 'runway', name: 'Runway 25 Left', s0: S.nose, s1: UP0 },
  { key: 'launch', name: 'Blast Off', s0: UP0, s1: UP1 },
  { key: 'station', name: 'Station Mary', s0: UP1, s1: S.lab },
  { key: 'ring', name: 'The Ring', s0: S.lab, s1: S.wheel },
  { key: 'reentry', name: 'Re-entry', s0: S.wheel, s1: DOWN1 },
  { key: 'beach', name: 'Beach Fires', s0: DOWN1, s1: LAP },
]

/** The road at the top of the dunes. */
const HOME = 11

const between = (a: number, b: number, u: number) => a + (b - a) * u

/** Re-entry leaves level, falls like a stone and comes in level. */
const FALL: [u: number, high: number][] = [
  [0, 1],
  [0.08, 0.985],
  [0.2, 0.88],
  [0.78, 0.125],
  [0.9, 0.018],
  [1, 0],
]

const ROAD_Y: Keys = [
  [0, 13],
  [S.hall, FLOOR],
  [S.xray, FLOOR],
  [S.xray + 18, FLOOR + 0.4],
  [S.carousel - 12, CABIN],
  [S.nose - 20, CABIN],
  [S.nose - 2, 14],
  [S.nose + 10, TARMAC],
  [S.runway, TARMAC],
  [S.runway + 12, TARMAC + 1.4],
  [S.runway + 28, 19.6],
  [UP0 + 6, LIP + 1.4],
  [UP1 - 7, ORBIT],
  [LEAP0 - 8, ORBIT],
  [LEAP0, ORBIT + 1],
  [LEAP0 + 2, ORBIT],
  [LEAP1, ORBIT - 3],
  [S.gap, ORBIT - 3],
  [S.dish, ORBIT - 1],
  [S.lab, ORBIT],
  ...FALL.map(([u, v]): [number, number] => [
    between(DOWN0, DOWN1, u),
    between(SAND, ORBIT, v),
  ]),
  [S.down + 40, SAND - 0.4],
  [S.beach, SAND + 0.6],
  [S.dunes, HOME],
  [LAP, 13],
]

const ROAD_SOFT: Keys = [
  [0, 9],
  [S.carousel, 8],
  [S.nose - 26, 5],
  [S.nose, 5],
  [S.runway, 7],
  [S.runway + 30, 5],
  [UP0, 1],
  [UP1, 1],
  [LEAP0 - 14, 2],
  [LEAP0, 0.6],
  [LEAP1, 1],
  [LEAP1 + 14, 6],
  [S.lab - 6, 5],
  [DOWN0 - 4, 1],
  [DOWN0 + 6, 5],
  [DOWN0 + 40, 30],
  [DOWN1 - 60, 30],
  [DOWN1 - 8, 6],
  [DOWN1 + 30, 8],
  [LAP, 9],
]

const WIDTH: Keys = [
  [0, 9.5],
  [S.hall - 6, 9.5],
  [S.hall + 4, 7.5],
  [S.xray - 2, 7.5],
  [S.xray + 12, 11.5],
  [S.carousel - 12, 11.5],
  [S.carousel + 2, 9],
  [S.carousel + 34, 9],
  [S.carousel + 44, 10],
  [S.nose - 22, 10],
  [S.nose, 11],
  [S.nose + 16, 14],
  [S.runway - 4, 14],
  [S.runway + 26, 11],
  [UP0, 10],
  [UP1, 10],
  [LEAP0 - 8, 9],
  [LEAP1, 11],
  [S.gap, 11],
  [S.dish, 10],
  [S.solar - 4, 10],
  [S.solar + 10, 13],
  [S.lab - 16, 13],
  [S.lab - 2, 8],
  [S.wheel, 8],
  [DOWN0, 9],
  [DOWN1 - 40, 15],
  [S.beach - 6, 14],
  [S.beach + 24, 11],
  [S.dunes, 10],
  [LAP, 9.5],
]

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  if (s < S.hall) return a
  if (s < S.nose) {
    a.wall = 'cliff'
    a.leftShoulder = a.rightShoulder = 0.4
    if (s > S.carousel - 40) a.level = 1
  } else if (s < UP0 - 3) {
    if (s >= S.runway) a.leftShoulder = a.rightShoulder = 0.4
  } else if (s < UP1 - 9 || (s >= DOWN0 && s < DOWN1 - 9)) {
    a.wall = 'none'
    a.zones |= GP_ZONE.fall
  } else if (s < DOWN0) {
    a.level = 2
    a.leftShoulder = a.rightShoulder = 0.4
    if (s > LEAP0 && s < LEAP1) {
      a.zones |= GP_ZONE.fall
      a.wall = 'none'
    }
  } else if (s < S.beach) a.surface = 'dirt'
  return a
}

/** Two small ramps: surfboards on the beach, planks at the top of the dunes. */
const SURF = { s0: DOWN1 + 48, s1: DOWN1 + 56, lat0: -10.4, lat1: -4.6 }
const CREST = { s0: S.dunes - 8, s1: S.dunes, lat0: -3.6, lat1: 3.6 }

const RIDES: GpRide[] = [
  {
    kind: 'cannon',
    s0: UP0,
    s1: UP1,
    seconds: 4.8,
    up: 76,
    hold: 0.5,
    pace: 'rocket',
    style: 'nose',
    lens: 2.8,
    look: 'rocket',
    // A wide ring for everybody, and a small one for the brave.
    rings: [
      [0.26, 2.5],
      [0.26, -5, 1.8, 3],
      [0.46, -2.5],
      [0.46, 5.4, 1.8, 3],
      [0.65, 3],
      [0.65, -5, 1.8, 3],
      [0.85, -1],
      [0.85, 6, 1.7, 3],
    ],
    debris: [
      {
        u: 0.36,
        lat: 0,
        r: 1.5,
        sway: 3.5,
        every: 3.4,
        look: 'balloon',
        cheer: 'Mind the weather!',
        ouch: 'Cloudy with a chance of kart',
      },
      {
        u: 0.555,
        lat: 0,
        r: 1.8,
        sway: 4.5,
        every: 3.8,
        look: 'stage',
        cheer: 'Stage dodged!',
        ouch: 'That was stage one',
      },
      {
        u: 0.75,
        lat: -1,
        r: 1.4,
        sway: 3,
        every: 3,
        lap0: 2,
        look: 'toolbox',
        cheer: 'Missed the toolbox!',
        ouch: 'Found the spanner',
      },
      {
        u: 0.75,
        lat: 5,
        r: 1.3,
        lap0: 3,
        look: 'ice',
        cheer: 'Ice one!',
        ouch: 'Brrr!',
      },
    ],
  },
  {
    kind: 'gravity',
    s0: UP1 + 22,
    s1: DOWN0,
    g: 0.34,
    // On the last lap it comes and goes.
    flicker: { every: 7, run: 1.6, g: 0.1, warn: 1.4, lap0: 3 },
  },
  {
    kind: 'trough',
    s0: S.gap - 6,
    s1: S.dish + 6,
    left: 1,
    right: 5,
    flat: 2,
  },
  {
    kind: 'cannon',
    s0: DOWN0,
    s1: DOWN1,
    seconds: 4.6,
    up: 2,
    climb: 'road',
    hold: 0.3,
    pace: 'fall',
    style: 'nose',
    tilt: 25,
    lens: 3.4,
    shake: 0.05,
    look: 'capsule',
    rings: [
      [0.26, -3],
      [0.26, 5, 1.8, 3],
      [0.48, 3],
      [0.48, -5.4, 1.8, 3],
      [0.7, -2],
      [0.7, 5.4, 1.8, 3],
    ],
    debris: [
      {
        u: 0.37,
        lat: 0,
        r: 1.4,
        sway: 4,
        every: 3.2,
        look: 'tile',
        cheer: 'Hot stuff!',
        ouch: 'Too hot!',
      },
      {
        u: 0.59,
        lat: 0,
        r: 1.6,
        sway: 4,
        every: 3.6,
        lap0: 2,
        look: 'satellite',
        cheer: 'Signal lost!',
        ouch: 'You have one new message',
      },
      {
        u: 0.8,
        lat: 3,
        r: 1.3,
        lap0: 3,
        look: 'tile',
        cheer: 'Hot stuff!',
        ouch: 'Too hot!',
      },
    ],
  },
]

/** Two cables that tore loose, and lie across the dish on the last lap. */
export const CABLES: GpRail = {
  kind: 'rail',
  s0: S.gap - 46,
  s1: S.dish + 8,
  board: 'air',
  leap: 5,
  pace: 1.12,
  look: 'cable',
  lines: [
    {
      lap0: 3,
      at: [
        [S.gap - 46, -5, 4.6],
        [S.gap - 24, -5, 3.4],
        [S.gap, -6, 3.2],
        [S.gap + 26, -7.4, 3.8],
        [S.dish - 22, -7.4, 3.8],
        [S.dish - 2, -6, 3],
        [S.dish + 8, -4.4, 2.6],
      ],
    },
    {
      lap0: 3,
      at: [
        [S.gap - 46, 1.6, 4.4],
        [S.gap - 26, 0.6, 3.2],
        [S.gap, -1.6, 3.4],
        [S.gap + 26, -3.6, 4.2],
        [S.dish - 22, -3.6, 4.2],
        [S.dish - 2, -2, 3],
        [S.dish + 8, 0, 2.6],
      ],
      gaps: [[S.gap + 34, S.gap + 48]],
    },
  ],
}
RIDES.push(CABLES)

const BLOCKS: GpBlock[] = [
  // The back of the carousel, between its long belt and its short one.
  {
    s0: S.xray + 34,
    s1: S.carousel - 30,
    lat0: -1.3,
    lat1: 1.3,
    look: 'divider',
  },
  // Seats in the middle of the cabin, between its two aisles.
  {
    s0: SEGUNDO.cabin[0] + 10,
    s1: SEGUNDO.cabin[1] - 12,
    lat0: -1.9,
    lat1: 1.9,
    look: 'seats',
  },
  {
    s0: S.solar + 6,
    s1: S.lab - 10,
    lat0: -1.6,
    lat1: 1.6,
    look: 'modules',
  },
  { s0: DOWN1 + 58, s1: DOWN1 + 63, lat0: -2, lat1: 2, look: 'bonfire' },
]

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: S.hall - 14, lanes: [-6, -2, 2, 6] },
    { id: 1, s: S.carousel + 14, lanes: [-6, -2, 2, 6] },
    { id: 2, s: S.nose + 50, lanes: [-9, -3, 3, 9] },
    { id: 3, s: LEAP0 - 14, lanes: [-6, -2, 2, 6] },
    { id: 4, s: S.dish + 10, lanes: [-6, -2, 2, 6] },
    { id: 5, s: S.lab + 84, lanes: [-6, -2, 2, 6] },
    { id: 6, s: DOWN1 + 44, lanes: [-9, -3, 3, 9] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  // Main Street, and through the X-ray machine.
  row(4, 22, 5, () => 0)
  row(5, S.hall + 6, 5, () => 0)
  // The quick belt has coins, the short one is quick.
  row(4, S.xray + 26, 9, () => -7.8)
  row(7, S.xray + 40, 8, () => 7.6)
  // Past the trolleys, and between them for those who dare.
  row(5, SEGUNDO.cabin[0] + 14, 11, (i) => [-5, -4.4, -7.6, -4.4, -5.4][i])
  row(4, SEGUNDO.cabin[0] + 32, 6, () => 6)
  row(5, S.nose + 70, 7, () => 0)
  row(4, S.nose + 70, 7, () => 11)
  // Up over the gap, at the height of a good leap.
  row(
    5,
    LEAP0 + 5,
    5,
    () => 0,
    (i) => ORBIT + 4 + [0, 1, 1.4, 1, 0][i],
  )
  // High in the bowl.
  row(7, S.gap + 16, 8, () => 7.4)
  row(4, S.dish + 14, 8, (i) => (i < 2 ? 4 : -4))
  row(5, S.solar + 14, 9, (i) => (i % 2 ? -9 : -5))
  row(4, S.solar + 16, 10, (i) => (i % 2 ? 9 : 5))
  row(12, S.lab + 24, 7, (i) => Math.sin(i * 0.55) * 5)
  // Along both walkways.
  row(4, S.lab + 122, 7, () => -4.4)
  row(4, S.lab + 162, 7, () => 4.4)
  // Out of the wheel: coins on the left, a push on the right.
  row(5, S.wheel - 12, 7, () => -4.6)
  row(5, DOWN1 + 22, 6, () => 10)
  // From the middle over to the surfboards, up, and through the air.
  row(4, DOWN1 + 24, 7, (i) => [-3, -5, -6.8, -7.5][i])
  row(
    3,
    DOWN1 + 60,
    5,
    () => -7.5,
    (i) => SAND + [2.6, 3.6, 4][i],
  )
  // Up the boardwalk in the same way. Behind it there are coins on the right,
  // and a push on the left.
  row(5, S.beach + 22, 7, (i) => 4 - i)
  row(
    3,
    S.dunes + 4,
    5,
    () => 0,
    (i) => HOME + [2.4, 3, 2.8][i],
  )
  row(4, S.dunes + 12, 6, () => 6)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: S.runway, kind: 'split' },
  { s: S.solar, kind: 'split' },
  { s: DOWN1 + 24, kind: 'split' },
  { s: 0, kind: 'lap' },
]

/** Where the walkways of the wheel lie: the left one, and the right one. */
export const WALKWAYS = [
  [S.lab + 118, S.lab + 148],
  [S.lab + 156, S.lab + 190],
] as const

/** `n` of the same, one after another at even times. */
const several = (n: number, plan: GpHazardPlan) =>
  Array.from({ length: n }, (_, i): GpHazardPlan => {
    return { ...plan, delay: (plan.delay ?? 0) + (i * plan.every!) / n }
  })

/** What stands and moves where. The scenery reads its names from `look`. */
const HAZARDS: GpHazardPlan[] = [
  // Main Street: a tug with its trailers takes a short cut to the terminal.
  {
    kind: 'cross',
    look: 'tug',
    cheer: 'Express bag drop!',
    ouch: 'Mind the bags!',
    s: 46,
    every: 9,
    side: 0,
    len: 9,
    r: 1.2,
    speed: 7,
  },
  // The carousel. The outer belt is long and quick, the inner one short
  // and slow, and suitcases come the wrong way along it.
  {
    kind: 'zone',
    look: 'belt',
    s: S.xray + 10,
    s1: S.carousel - 14,
    lat: -7.9,
    wide: 7.4,
    pace: 1.22,
  },
  {
    kind: 'zone',
    look: 'belt',
    s: S.xray + 10,
    s1: S.carousel - 14,
    lat: 7.9,
    wide: 7.4,
    pace: 1.04,
  },
  ...several(2, {
    kind: 'roll',
    look: 'suitcase',
    cheer: 'Travelling light!',
    ouch: 'Lost luggage!',
    s: S.carousel - 14,
    s1: S.xray + 10,
    lanes: [6.6, 9.4],
    every: 25,
    speed: 7.6,
    r: 1.4,
  }),
  ...several(2, {
    kind: 'roll',
    look: 'trunk',
    cheer: 'First class!',
    ouch: 'Oversize item!',
    s: S.xray + 10,
    s1: S.carousel - 14,
    lanes: [-6.4, -9.2],
    every: 19,
    speed: 10,
    r: 1.4,
  }),
  // Somebody upstairs is in a hurry from lap 2 on.
  {
    kind: 'drop',
    look: 'duffel',
    cheer: 'Nothing to declare!',
    ouch: 'Handle with care!',
    s: S.xray + 62,
    lanes: [-7, 7],
    every: 5,
    r: 1.5,
    up: 9,
    run: 2.6,
    lap0: 2,
  },
  // The jumbo. Trolleys on the left, a teddy with a cold on the right.
  {
    kind: 'patrol',
    look: 'trolley',
    cheer: 'No thanks!',
    ouch: 'Chicken or pasta?',
    // Both keep to the windows, so that the side by the seats is always free.
    s: SEGUNDO.cabin[0] + 24,
    lat: -8.3,
    wide: 1.4,
    every: 5.6,
    len: 1.6,
    r: 0.8,
  },
  {
    kind: 'patrol',
    look: 'trolley',
    cheer: 'No thanks!',
    ouch: 'Chicken or pasta?',
    s: SEGUNDO.cabin[0] + 52,
    lat: -8.1,
    wide: 1.8,
    every: 5.6,
    delay: 2.8,
    len: 1.6,
    r: 0.8,
  },
  {
    kind: 'wind',
    look: 'sneeze',
    s: SEGUNDO.cabin[0] + 26,
    s1: SEGUNDO.cabin[0] + 54,
    lat: 6,
    wide: 9,
    every: 4.6,
    run: 1.1,
    warn: 1.8,
    along: 12,
  },
  // The runway: a jumbo takes off over everybody's heads.
  ...([-1, 1] as const).map((side): GpHazardPlan => ({
    kind: 'escort',
    look: side < 0 ? 'heavy' : 'gear',
    cheer: 'Hitched a lift!',
    ouch: 'Wheels up!',
    // It comes in low over the parked jumbo, touches down and goes again.
    s: S.nose - 126,
    s1: S.runway + 190,
    lat: side * 6.4,
    every: 18,
    warn: 1.6,
    speed: 36,
    r: 1.5,
    len: 5,
    tall: 3,
    draft: 5,
    power: 1.22,
    path: [
      [S.nose - 126, 34],
      [S.nose - 20, 9.5],
      [S.nose + 2, 9],
      [S.nose + 22, 0],
      [S.runway - 40, 0],
      [S.runway, 9],
      [S.runway + 190, 120],
    ],
  })),
  // Orbit. The lost suitcase is still going round.
  {
    kind: 'spring',
    look: 'lost',
    cheer: 'Found it!',
    s: S.gap - 26,
    lat: 0,
    every: 5,
    run: 5,
    warn: 0,
    r: 1.9,
    power: 9,
  },
  {
    kind: 'patrol',
    look: 'astronaut',
    cheer: 'One small step!',
    ouch: 'Sorry, spacewalk!',
    s: S.gap - 8,
    lat: 0,
    wide: 13,
    every: 6.5,
    r: 1.1,
    tall: 2.6,
    up: 0.2,
  },
  {
    kind: 'drop',
    look: 'meteor',
    cheer: 'Make a wish!',
    ouch: 'Meteor-right!',
    s: S.gap + 44,
    lanes: [-6, 0, 6],
    every: 5,
    r: 1.3,
    up: 22,
    run: 2,
    warn: 1.6,
    lap0: 2,
  },
  // Solar panels that follow the sun.
  {
    kind: 'spinner',
    look: 'panel',
    cheer: 'Solar powered!',
    ouch: 'Sun block!',
    s: S.dish + 24,
    lat: -7,
    every: 7,
    len: 5.4,
    r: 0.4,
    tall: 1.1,
    side: 1,
  },
  {
    kind: 'spinner',
    look: 'panel',
    cheer: 'Solar powered!',
    ouch: 'Sun block!',
    s: S.dish + 38,
    lat: 7,
    every: 7,
    len: 5.4,
    r: 0.4,
    tall: 1.1,
    side: -1,
    lap0: 2,
  },
  // Left the greenhouse with its floating fruit, right the laboratory.
  {
    kind: 'patrol',
    look: 'fruit',
    cheer: 'Five a day!',
    ouch: 'Fruit punch!',
    s: S.solar + 24,
    lat: -9.6,
    wide: 4.4,
    every: 4.6,
    r: 1.1,
    up: 0.3,
  },
  {
    kind: 'patrol',
    look: 'fruit',
    cheer: 'Five a day!',
    ouch: 'Fruit punch!',
    s: S.solar + 44,
    lat: -8,
    wide: 4,
    every: 4.6,
    delay: 2.3,
    r: 1.1,
    up: 0.3,
  },
  {
    kind: 'spring',
    look: 'blob',
    cheer: 'Splash!',
    s: S.solar + 20,
    lat: 5,
    r: 1.8,
    power: 6,
  },
  {
    kind: 'spring',
    look: 'blob',
    cheer: 'Jojo says purr!',
    // A bounce here goes up to where somebody is asleep.
    s: S.solar + 34,
    lat: 7.3,
    r: 1.8,
    power: 8,
  },
  // The great wheel. Robots clean its windows.
  {
    kind: 'patrol',
    look: 'cleaner',
    cheer: 'Squeaky clean!',
    ouch: 'Streaky!',
    // One side of the wheel is always free: here the right, where the coins are.
    s: S.lab + 56,
    lat: -3.2,
    wide: 6,
    every: 7.6,
    r: 1.2,
    tall: 1.8,
  },
  {
    kind: 'spinner',
    look: 'aerial',
    cheer: 'Loud and clear!',
    ouch: 'No signal!',
    s: S.lab + 106,
    lat: 4,
    every: 6,
    len: 5,
    r: 0.4,
    tall: 1.1,
  },
  {
    kind: 'patrol',
    look: 'cleaner',
    cheer: 'Squeaky clean!',
    ouch: 'Streaky!',
    s: S.lab + 152,
    lat: -3.2,
    wide: 6,
    every: 7.6,
    delay: 3.8,
    r: 1.2,
    tall: 1.8,
  },
  // Moving walkways, as in every terminal: first on the left, then on the right.
  ...([-1, 1] as const).map((side): GpHazardPlan => ({
    kind: 'zone',
    look: 'walkway',
    s: WALKWAYS[side < 0 ? 0 : 1][0],
    s1: WALKWAYS[side < 0 ? 0 : 1][1],
    lat: side * 4.4,
    wide: 5.4,
    pace: 1.18,
  })),
  // Lap 3: a module has come loose and drifts across the hatch.
  {
    kind: 'patrol',
    look: 'module',
    cheer: 'Tight squeeze!',
    ouch: 'Houston!',
    s: S.wheel + 8,
    lat: 0,
    wide: 8,
    every: 5,
    r: 1.9,
    tall: 3,
    lap0: 3,
  },
  // The beach. Wet sand is hard and quick, until the next wave comes in.
  {
    kind: 'zone',
    look: 'wet',
    s: DOWN1 + 4,
    s1: S.beach,
    lat: 10.4,
    wide: 7.6,
    pace: 1.12,
  },
  {
    kind: 'wind',
    look: 'wave',
    s: DOWN1 + 4,
    s1: S.beach,
    lat: 10,
    wide: 9,
    every: 6.4,
    run: 1.8,
    warn: 1.6,
    across: -5,
    along: -15,
  },
  // Surfers have the right of way.
  {
    kind: 'cross',
    look: 'surfers',
    cheer: 'Hang ten!',
    ouch: 'Wipe-out!',
    s: S.beach + 4,
    every: 12,
    side: -1,
    len: 6,
    r: 1.1,
    speed: 6,
  },
  ...several(2, {
    kind: 'roll',
    look: 'ball',
    cheer: 'Nice save!',
    ouch: 'Spiked!',
    s: S.dunes,
    s1: S.down + 46,
    // The middle of the road stays free.
    lanes: [-5.6, 5.6],
    every: 18,
    speed: 8,
    r: 1.6,
    bounce: 2.6,
  }),
]

export const segundoCourse = buildPlan({
  key: 'segundo',
  name: 'Jetstream Junction GP',
  lap: LAP,
  legs: LEGS,
  y: ROAD_Y,
  soft: ROAD_SOFT,
  left: WIDTH,
  right: WIDTH,
  attr: attrAt,
  flat: (s) => s > UP1 - 8 && s < DOWN0 + 8,
  fittings: {
    rides: RIDES,
    ramps: [
      { s: LEAP0 - 8, length: 8, vy: 8 },
      // Surfboards on the left of the beach, and a boardwalk up to the line:
      // both pay those who dare a stunt.
      { s: SURF.s0, length: 8, vy: 6.2, lat0: SURF.lat0, lat1: SURF.lat1 },
      { s: CREST.s0, length: 8, vy: 5.4, lat0: CREST.lat0, lat1: CREST.lat1 },
    ],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [
      pad(S.xray - 12, 0, 2.2),
      // A push for those who meet the suitcases on the short belt.
      pad(S.xray + 96, 7.6, 2.2),
      // One at the end of each aisle.
      pad(SEGUNDO.cabin[1] - 8, -5.6, 2.2),
      pad(SEGUNDO.cabin[1] - 8, 5.6, 2.2),
      pad(S.nose + 34, 0, 3),
      pad(S.nose + 74, 0, 3),
      pad(S.runway - 24, 0, 3),
      pad(S.gap + 24, 3, 2.4),
      pad(S.dish + 6, 0, 2.6),
      // The greenhouse is full of fruit, and quick for those who miss it.
      pad(S.solar + 12, -6.2, 2.2),
      pad(S.lab + 30, 0, 2.4),
      pad(S.lab + 68, 0, 2.4),
      pad(S.lab + 176, -4.4, 2.2),
      // On the last lap a module drifts right past it.
      pad(S.wheel + 4, 3.8, 2.4),
      // Three places to come down on the sand, and one that is best.
      pad(DOWN1 + 18, 0, 3),
      pad(S.beach + 22, 5, 2),
      // On top of the surfboards and of the boardwalk.
      pad(SURF.s1 - 3, -7.5, 2.4),
      pad(CREST.s1 - 3, 0, 2.6),
      pad(S.dunes + 16, -6, 2),
    ],
    water: [],
    falls: [],
    decks: [
      {
        ...SURF,
        rise: [
          [SURF.s0, 0],
          [SURF.s1, 1.3],
        ],
        rail: false,
      },
      {
        ...CREST,
        rise: [
          [CREST.s0, 0],
          [CREST.s1, 1],
        ],
        rail: false,
      },
    ],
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
    { s: 40, back: 34, side: -6, up: 8 },
    { s: S.xray + 60, back: 26, side: 4, up: 9 },
    { s: S.runway - 60, back: 40, side: -14, up: 9 },
    { s: S.gap - 20, back: 40, side: 20, up: 16 },
    { s: S.lab + 104, back: 26, side: -4, up: 14 },
    { s: DOWN1 + 30, back: 30, side: -14, up: 9 },
  ],
})
