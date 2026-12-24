import { type GpHazardPlan, hazards } from '../mobs'
import { ring } from '../rides/shapes'
import type { GpRide } from '../rides/types'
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
const WHEEL = ring({ radius: 32, shift: 20, ease: 0.15 })

const FLOOR = 12.6
/** Upper floor of the terminal, and the cabin of the jumbo. */
const CABIN = 19.5
const TARMAC = 13.4
const LIP = 25.6
const ORBIT = 330
const SAND = 3

/** Metres on the map that each stretch takes. */
const RUN = {
  main: 26,
  bend: 21.55,
  xray: 32,
  carousel: 122.52,
  jumbo: 112,
  runway: 134,
  ramp: 40,
  up: 200,
  dock: 34,
  gap: 66,
  dish: 81.16,
  solar: 44,
  lab: 72,
  hatch: 26,
  /** Straights that close the lap. Their true lengths come out of the plan. */
  down: 275,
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
  { r: 26, deg: 270 }, // the carousel, one floor up
  { len: RUN.jumbo }, // tail to nose
  { len: RUN.runway },
  { len: RUN.ramp },
  { r: 460, deg: -25 }, // up
  { len: RUN.dock },
  { len: RUN.gap }, // from one module to the next
  { r: 30, deg: -155 }, // round the dish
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
  /** The jumbo, from its tail door to the lip of its nose. */
  cabin: [S.carousel + 14, S.nose - 18],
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
  [UP0, LIP],
  [UP1, ORBIT],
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
  [S.dunes, 11],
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
  [S.carousel + 12, 9],
  [S.carousel + 22, 10],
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
  } else if (s < UP0) {
    if (s >= S.runway) a.leftShoulder = a.rightShoulder = 0.4
  } else if (s < UP1 || (s >= DOWN0 && s < DOWN1)) {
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
    look: 'rocket',
    rings: [
      [0.3, 0],
      [0.52, -4],
      [0.72, 4],
      [0.88, 0],
    ],
  },
  { kind: 'gravity', s0: UP1, s1: DOWN0, g: 0.34 },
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
    shake: 0.05,
    look: 'capsule',
    rings: [
      [0.35, -4],
      [0.6, 4],
    ],
  },
]

const BLOCKS: GpBlock[] = [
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
]

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: S.hall - 14, lanes: [-6, -2, 2, 6] },
    { id: 1, s: S.carousel + 8, lanes: [-6, -2, 2, 6] },
    { id: 2, s: S.nose + 50, lanes: [-9, -3, 3, 9] },
    { id: 3, s: LEAP0 - 14, lanes: [-6, -2, 2, 6] },
    { id: 4, s: S.dish + 10, lanes: [-6, -2, 2, 6] },
    { id: 5, s: S.lab + 116, lanes: [-6, -2, 2, 6] },
    { id: 6, s: DOWN1 + 44, lanes: [-9, -3, 3, 9] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  row(4, 24, 5, () => 0)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: S.runway, kind: 'split' },
  { s: S.solar, kind: 'split' },
  { s: DOWN1 + 24, kind: 'split' },
  { s: 0, kind: 'lap' },
]

const HAZARDS: GpHazardPlan[] = []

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
    ramps: [{ s: LEAP0 - 8, length: 8, vy: 8 }],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [pad(S.runway - 26, 0, 2.6)],
    water: [],
    falls: [],
    decks: [],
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
    { s: S.lab + 116, back: 26, side: -4, up: 14 },
    { s: DOWN1 + 30, back: 30, side: -14, up: 9 },
  ],
})
