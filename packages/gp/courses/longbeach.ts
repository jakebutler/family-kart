import { crateRow, crates } from '../crates'
import { hazards } from '../mobs'
import {
  GP_ZONE,
  type GpBlock,
  type GpBoxRow,
  type GpCheckpoint,
  type GpDeck,
  type GpSection,
} from '../types'
import { cyclone } from './cyclone'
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

const LAP = 1454

/** Heights of the top of the lift hill, the foot of the loop and the end. */
const PEAK = 30
const HIGH = 14.5

const COASTER = cyclone(
  {
    top: 36,
    tilt: 26,
    brink: 3,
    over: 15,
    fall: 18,
    out: 17,
    steep: 52,
    flat: 2,
    loop: 10,
    shift: 21,
    gap: 4,
    bowl: 114,
    lean: 48,
    wide: 10,
    climb: 12,
    run: 48,
    screw: 100,
    radius: 6,
    end: 4,
    guide: 0.5,
  },
  PEAK - HIGH,
)

// North is ahead at the start and the sea is south and west. Right over the
// coaster and back across the street on its head, then left round the harbor.
const LEGS: readonly Leg[] = [
  { len: 10 }, // Retro Row
  { r: 58, deg: 16 },
  { r: 52, deg: -32 },
  { r: 58, deg: 16 },
  { len: 10 },
  { len: 74 }, // Lift hill
  { shape: COASTER.shape },
  { len: 18 }, // Gangway
  { len: 94 }, // Queen Mary
  { len: 22 }, // off the bow
  { len: 14 }, // The Big One
  { r: 80, deg: -104 },
  { r: 90, deg: 24 },
  { len: 44 },
  { len: 14 }, // Sand
  { r: 40, deg: -100 }, // Round the top of the table
  { len: 208, flex: true }, // The Pike
  { r: 40, deg: -90 },
  { len: 100, flex: true }, // Home along Retro Row
]

/** Where the lift hill begins. */
export const LIFT = 81
/** Where the coaster takes over: from here to the end the road holds on. */
export const TOP = LIFT + 74
/** Stations of its parts. */
export const RIDE = Object.fromEntries(
  Object.entries(COASTER.at).map(([k, d]) => [k, Math.round(TOP + d)]),
) as typeof COASTER.at
export const BAIL = Math.round(TOP + COASTER.shape.length)
/** Off the bow of the ship. */
export const BOW = BAIL + 112
/** The barrel of the wave, from the flat road at one end to that at the other. */
export const PIPE0 = BOW + 21
export const PIPE1 = PIPE0 + 248
export const BARREL = 9
/** The plunger, the lanes at the top of the table, and its end. */
export const PLUNGER = PIPE1 + 12
export const LANES = PLUNGER + 70
export const DRAIN = 1288
/** Julia's shop, with its doors open. */
export const SHOP = 1370

const SECTIONS: GpSection[] = [
  { key: 'row', name: 'Retro Row', s0: 0, s1: LIFT },
  { key: 'lift', name: 'Click Clack Hill', s0: LIFT, s1: RIDE.brink },
  { key: 'jojo', name: "Jojo's Yawn", s0: RIDE.brink, s1: RIDE.flat },
  { key: 'loop', name: 'Loop the Lunch', s0: RIDE.flat, s1: RIDE.gap },
  { key: 'bowl', name: 'Cyclone Bowl', s0: RIDE.gap, s1: RIDE.run },
  { key: 'screw', name: 'The Hairdo Ruiner', s0: RIDE.run, s1: BAIL },
  { key: 'ship', name: 'The Queen Mary', s0: BAIL, s1: BOW },
  { key: 'wave', name: 'The Big One', s0: BOW, s1: PIPE1 },
  { key: 'pike', name: 'The Pike Pinball', s0: PIPE1, s1: DRAIN },
  { key: 'home', name: 'Neon Lane', s0: DRAIN, s1: LAP },
]

const ROAD_Y: Keys = [
  [0, 4],
  [50, 3.4],
  [LIFT - 5, 3.6],
  [LIFT + 6, 5.4],
  [LIFT + 66, 28.4],
  [TOP - 2, PEAK],
  [TOP, PEAK],
  [BAIL, HIGH],
  [BAIL + 6, HIGH],
  [BAIL + 20, 13.7],
  [BOW - 15, 13.7],
  [BOW, 16.4],
  [BOW + 11, 3],
  [BOW + 40, 2.6],
  [PIPE0 + 94, 4.4],
  [PIPE0 + 174, 3.4],
  [PIPE1 - 14, 2],
  [PIPE1 + 6, 2],
  [PLUNGER + 6, 3.6],
  [LANES - 10, 14.4],
  [LANES, 15],
  [DRAIN - 12, 5],
  [DRAIN + 8, 4],
  [LAP, 4],
]

/** Smoothing half-width in metres. Ramps and lips stay crisp. */
const ROAD_SOFT: Keys = [
  [0, 9],
  [LIFT - 8, 8],
  [LIFT + 8, 6],
  [LIFT + 60, 5],
  [TOP - 8, 2],
  [TOP, 0.5],
  [BAIL + 2, 0.5],
  [BAIL + 10, 4],
  [BOW - 27, 4],
  [BOW - 11, 1.5],
  [BOW + 23, 1.5],
  [BOW + 37, 8],
  [PIPE1 - 4, 6],
  [LANES, 8],
  [LAP, 9],
]

const BOTH_W: Keys = [
  [0, 9.5],
  [LIFT - 11, 9.5],
  [LIFT + 4, 8.6],
  [LIFT + 66, 8.6],
  [TOP + 4, 7.4],
  [RIDE.brink - 8, 7.4],
  [RIDE.over + 4, 6],
  [RIDE.gap, 6],
  [RIDE.bowl + 24, 10],
  [RIDE.run - 14, 10],
  [RIDE.run + 14, 6.2],
  [BAIL, 6.5],
]
/** From the wave to the end of the table. */
const REST_W: Keys = [
  [BOW + 19, 8],
  [BOW + 45, 7.5],
  [PIPE1 - 24, 7.5],
  [PIPE1 + 4, 8.5],
  [PLUNGER + 10, 9],
  [LANES - 24, 10],
  [LANES + 4, 13],
  [DRAIN - 24, 13],
  [DRAIN, 10.5],
]

const LEFT_W: Keys = [
  ...BOTH_W,
  [BAIL + 20, 11],
  [BAIL + 30, 15],
  [BOW, 15],
  ...REST_W,
  [SHOP - 26, 10],
  [SHOP - 6, 15],
  [SHOP + 33, 15],
  [SHOP + 62, 9.5],
  [LAP, 9.5],
]

const RIGHT_W: Keys = [
  ...BOTH_W,
  [BAIL + 22, 11],
  [BOW, 11],
  ...REST_W.filter(([s]) => s < LANES - 24),
  // Room outside for those who line up for the lanes in the bend.
  [LANES - 42, 10],
  [LANES - 26, 14.6],
  [LANES - 2, 14.6],
  [LANES + 14, 13],
  ...REST_W.filter(([s]) => s > LANES + 4),
  // Room on the outside of the bend for those who find it late.
  [DRAIN + 22, 13.5],
  [DRAIN + 62, 13.5],
  [SHOP - 6, 9.5],
  [LAP, 9.5],
]

function attrAt(s: number): Attr {
  const a: Attr = { ...PLAIN }
  if (s < LIFT || s >= DRAIN) {
    if (s > SHOP - 44 && s < SHOP + 4) a.line = -4
    else if (s > SHOP && s < SHOP + 50) a.line = 6
    return a
  }
  // The road holds what it had at its last pin, so zones begin a little early.
  if (s < BOW - 3) {
    a.level = 1
    a.leftShoulder = a.rightShoulder = s > TOP && s < BAIL ? 0.3 : 0.5
    if (s > RIDE.bowl && s < RIDE.run) a.line = 2
    if (s >= BOW - 12) a.zones |= GP_ZONE.ramp
    return a
  }
  if (s < PIPE0 - 6) {
    a.level = 1
    a.wall = 'none'
    a.leftShoulder = a.rightShoulder = 0.5
    a.zones |= GP_ZONE.fall
    return a
  }
  if (s < PIPE1) {
    a.level = 1
    a.leftShoulder = a.rightShoulder = 0.3
    return a
  }
  // On the pier the table has rails, and sand only where the wave runs out.
  if (s < PLUNGER - 4) a.surface = 'dirt'
  else a.leftShoulder = a.rightShoulder = 0.6
  return a
}

const yAt = (s: number) => heightAt({ lap: LAP, y: ROAD_Y, soft: ROAD_SOFT }, s)

/** A raised lane given by its own heights above the sea. */
const above = (keys: Keys): [number, number][] =>
  keys.map(([s, y]) => [s, y - yAt(s)])

/** The wire ramp over the bumpers of the table. */
const WIRE = LANES + 34
export const RAMP: Keys = [
  [WIRE, yAt(WIRE)],
  [WIRE + 4, yAt(WIRE + 4) + 0.2],
  [WIRE + 24, 19],
  [WIRE + 50, 18.4],
  [WIRE + 66, 16.6],
  [WIRE + 74, 16.4],
]

/** Where the way up to the sun deck begins. */
const SUN = BAIL + 36

const DECKS: GpDeck[] = [
  {
    s0: SUN,
    s1: BOW - 3,
    lat0: -15,
    lat1: -9,
    rail: true,
    rise: [
      [SUN, 0],
      [SUN + 3, 0.2],
      [SUN + 14, 3.4],
      [BOW - 3, 3.4],
    ],
  },
  // The orbit: a banked lane along the right wall of the table. It begins so far
  // behind the lanes that nobody lines up for it in the bend before them.
  {
    s0: WIRE + 9,
    s1: WIRE + 64,
    lat0: 8.6,
    lat1: 13,
    rail: true,
    rise: [
      [WIRE + 9, 0],
      [WIRE + 12, 0.2],
      [WIRE + 20, 1.6],
      [WIRE + 52, 1.6],
      [WIRE + 64, 0],
    ],
  },
  // The ramp of wire comes last: a computer driver who likes both lanes takes
  // the last one, and this one is the harder to reach.
  {
    s0: WIRE,
    s1: WIRE + 74,
    lat0: -13,
    lat1: -8,
    rail: true,
    rise: above(RAMP),
  },
]

const BLOCKS: GpBlock[] = [
  // Left with the train on its chain, or right up the painters' planks.
  { s0: LIFT + 8, s1: LIFT + 64, lat0: -0.5, lat1: 0.5, look: 'chain' },
  ...[48, 68, 88].map((d) => ({
    s0: BAIL + d,
    s1: BAIL + d + 8,
    lat0: -1.6,
    lat1: 2.4,
    look: 'funnel',
  })),
  // P, I, K and E.
  ...[-6.4, 0, 6.4].map((lat) => ({
    s0: LANES,
    s1: LANES + 13,
    lat0: lat - 0.35,
    lat1: lat + 0.35,
    look: 'lane',
  })),
  // Racks between the street and Julia's shop, which you may drive through.
  { s0: SHOP, s1: SHOP + 28, lat0: -9.6, lat1: -7.8, look: 'shop' },
  // The last choice before the line: money on the left, speed on the right.
  { s0: SHOP + 48, s1: SHOP + 67, lat0: -0.7, lat1: 0.7, look: 'island' },
]

/** Bumpers, slingshots and flippers stand at these stations. */
export const BUMP = LANES + 46
/** Metres past the first bumper, and to the right. */
export const POPS: readonly (readonly [d: number, lat: number])[] = [
  [0, 0],
  [13, -3.9],
  [13, 3.9],
  [27, 0],
  [40, -3.9],
  [40, 3.9],
]
export const FLIP1 = LANES + 126
export const FLIP2 = DRAIN - 38

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 68, lanes: [-6, -2, 2, 6] },
    { id: 1, s: TOP + 14, lanes: [-5, -1.7, 1.7, 5] },
    { id: 2, s: RIDE.run + 6, lanes: [-5, -1.7, 1.7, 5] },
    { id: 9, s: RIDE.screw + 52, lanes: [-4.5, -1.5, 1.5, 4.5] },
    // Below, for those who leave the sun deck to others.
    { id: 3, s: BAIL + 76, lanes: [-5.6, 4.6, 7.6] },
    { id: 4, s: PIPE0 + 64, lanes: [-20, -13, -6.5, 0, 6.5, 13, 20] },
    { id: 5, s: LANES - 30, lanes: [-6, -2, 2, 6] },
    { id: 6, s: FLIP1 + 18, lanes: [-8, -4, 0, 4, 8] },
    { id: 7, s: DRAIN + 50, lanes: [-6, -2, 2, 6] },
    { id: 8, s: SHOP + 20, lanes: [-13.4, -11] },
  ]
}

function coinList() {
  const { coins, row } = coinRows()
  row(4, 24, 7, (i) => 4 - i * 2.6)
  // The planks have the money, the chain has the speed.
  row(5, LIFT + 18, 9, () => 4.6)
  row(3, RIDE.over + 12, 5, () => 0)
  row(6, RIDE.loop + 12, 12, () => 0)
  // High on the wall of the bowl, or low across its floor.
  row(6, RIDE.bowl + 28, 11, () => -7)
  row(4, RIDE.bowl + 50, 9, () => 6)
  // Round the screw on one side or the other, and across for the boxes.
  row(7, RIDE.screw + 8, 6, () => -4.2)
  row(7, RIDE.screw + 8, 6, () => 4.2)
  row(6, RIDE.screw + 62, 6, (i) => 4.2 - i * 1.6)
  // The money leads up to the sun deck. Below there is less of it.
  row(3.6, BAIL + 11, 7, (i) => -1.4 - i * 1.7)
  row(4, SUN + 4, 16, () => -12)
  row(4, SUN + 28, 6, () => 6.8)
  // Three strings that wind round the barrel, one after the other.
  row(11, PIPE0 + 26, 5, (i) => 3 + i * 2.3)
  row(11, PIPE0 + 102, 5, (i) => -3 - i * 2.3)
  row(7, PIPE0 + 176, 5, (i) => 14 - i * 2.3)
  row(4, PLUNGER + 18, 7, (i) => 5 - i)
  for (const lat of [-3.2, 3.2, 9.6]) row(2, LANES + 3, 5, () => lat)
  // The lane at the edge is far round, so it has more, and leads to the ramp.
  row(6, LANES - 8, 3.5, () => -9.8)
  row(10, WIRE + 8, 5, () => -11.4)
  row(10, WIRE + 8, 5, () => -9.4)
  row(4, BUMP + 6, 11, () => 11)
  row(4, FLIP1 + 34, 6, () => 0)
  row(6, DRAIN + 8, 8, () => -5)
  row(9, SHOP - 14, 4.5, (i) => Math.max(-12.3, -8 - i * 1.3))
  row(3.5, SHOP + 42, 9, () => -5.2)
  return coins
}

const CHECKPOINTS: GpCheckpoint[] = [
  { s: 0, kind: 'arm' },
  { s: RIDE.bowl, kind: 'split' },
  { s: BOW - 15, kind: 'split' },
  { s: LANES - 14, kind: 'split' },
  { s: 0, kind: 'lap' },
]

const HAZARDS = hazards([
  // Retro Row: a lowrider that hops over the crossing, and one that hops you.
  {
    kind: 'cross',
    look: 'lowrider',
    s: 34,
    every: 11,
    side: 0,
    len: 4.6,
    r: 1.2,
    speed: 6,
    tall: 1.4,
    ouch: 'Mind the paint!',
  },
  {
    kind: 'spring',
    look: 'hopper',
    s: 56,
    lat: 5.8,
    r: 1.9,
    power: 9,
    cheer: 'Boing!',
  },
  // A car that nobody coupled comes back down the lift.
  {
    kind: 'roll',
    look: 'coaster',
    s: LIFT + 64,
    s1: LIFT + 4,
    lat: -4.8,
    wide: 0,
    every: 14,
    speed: 9,
    r: 1.3,
    ouch: 'Rollback!',
  },
  {
    kind: 'patrol',
    look: 'painter',
    s: LIFT + 50,
    lat: 5,
    wide: 5,
    every: 5,
    r: 0.8,
    fx: 'slow',
    ouch: 'Wet paint!',
  },
  // Cyclone Bowl really does have a bowling ball.
  {
    kind: 'roll',
    look: 'bowling',
    s: RIDE.bowl + 22,
    s1: RIDE.run - 10,
    every: 14,
    speed: 13,
    r: 1.7,
    lat: 0,
    wide: 8,
    weave: 3,
    ouch: 'Strike!',
  },
  // On deck: shuffleboard, and on the last lap the ghosts have the court.
  ...[0, 1, 2].map((i) => ({
    kind: 'patrol' as const,
    look: 'disc',
    s: BAIL + 58.6 + i * 3.4,
    lat: 0.6,
    wide: 15,
    every: 5,
    delay: i * 1.7,
    r: 1,
    tall: 0.7,
    lap1: 2,
    ouch: 'Ten off!',
  })),
  ...[0, 1].map((i) => ({
    kind: 'patrol' as const,
    look: 'ghosts',
    s: BAIL + 60 + i * 6,
    lat: 0.6,
    wide: 15,
    every: 7,
    delay: i * 3,
    r: 1.4,
    fx: 'slow' as const,
    lap0: 3,
    ouch: 'Boo!',
  })),
  // In the barrel: dolphins over your head, jellyfish to bounce off, and Jojo.
  ...[0, 1].map((i) => ({
    kind: 'roll' as const,
    look: 'dolphin',
    s: PIPE0 + 64,
    s1: PIPE0 + 194,
    every: 15,
    delay: i * 7,
    speed: 16,
    r: 1.1,
    wide: 26,
    weave: 5,
    bounce: 4.4,
    lat: i * 9,
    cheer: 'Splash!',
    ouch: 'Dolphin kiss!',
  })),
  {
    kind: 'spring',
    look: 'jelly',
    s: PIPE0 + 88,
    lat: -7,
    r: 1.8,
    power: 9,
    cheer: 'Jelly jump!',
  },
  {
    kind: 'spring',
    look: 'jelly',
    s: PIPE0 + 148,
    lat: 9,
    r: 1.8,
    power: 9,
    cheer: 'Jelly jump!',
  },
  {
    kind: 'zone',
    look: 'rush',
    s: PIPE0 + 24,
    s1: PIPE0 + 224,
    wide: 60,
    pace: 1.07,
    lap1: 2,
  },
  {
    kind: 'zone',
    look: 'rush',
    s: PIPE0 + 24,
    s1: PIPE0 + 224,
    wide: 60,
    pace: 1.15,
    lap0: 3,
  },
  // The table, and the seal who polishes it.
  {
    kind: 'patrol',
    look: 'seal',
    s: PLUNGER + 26,
    lat: 0,
    wide: 13,
    every: 8,
    r: 0.9,
    fx: 'slow',
    ouch: 'Fresh polish!',
  },
  ...POPS.map(([d, lat], i) => ({
    kind: 'bumper' as const,
    look: 'bumper',
    s: BUMP + d,
    lat,
    r: 2,
    tall: 2.9,
    power: 8,
    ouch: ['100 points!', '500 points!', 'Ding ding!', '1000 points!'][i % 4],
  })),
  ...[-1, 1].map((side) => ({
    kind: 'bumper' as const,
    look: 'sling',
    s: FLIP1 - 8,
    lat: side * 9.6,
    side,
    r: 2,
    tall: 1.6,
    power: 9,
    ouch: 'Sproing!',
  })),
  ...[-1, 1].map((side) => ({
    kind: 'flipper' as const,
    look: 'flipper',
    s: FLIP1,
    lat: side * 12.4,
    side,
    // They wait for somebody to touch them.
    len: 6.4,
    power: 31,
    cheer: 'Flip!',
    ouch: 'Flip!',
  })),
  {
    kind: 'patrol',
    look: 'target',
    s: FLIP1 + 25,
    lat: 0,
    wide: 16,
    every: 5.5,
    r: 1.3,
    fx: 'kick',
    power: 7,
    ouch: "Bull's-eye!",
  },
  ...[-1, 1].map((side) => ({
    kind: 'flipper' as const,
    look: 'longflipper',
    s: FLIP2,
    lat: side * 12.4,
    side,
    every: 2.4,
    delay: side > 0 ? 1.2 : 0,
    len: 8,
    power: 32,
    cheer: 'Jackpot!',
    ouch: 'Jackpot!',
  })),
  ...[0, 1, 2].map((i) => ({
    kind: 'roll' as const,
    look: 'pinball',
    s: LANES + 24,
    s1: DRAIN - 18,
    every: 18,
    delay: i * 6,
    speed: 14,
    r: 2.4,
    lat: [-3, 4, 0][i],
    wide: 8,
    weave: 4,
    lap0: 3,
    ouch: 'Multiball!',
  })),
  // Home: a skater, and a gull who likes fries.
  {
    kind: 'patrol',
    look: 'skater',
    s: DRAIN + 78,
    lat: 3.6,
    wide: 8,
    every: 6,
    r: 0.8,
    fx: 'push',
    power: 3,
    ouch: 'Twirl!',
  },
  {
    kind: 'swoop',
    look: 'gull',
    s: LAP - 24,
    every: 9,
    lat: -5.2,
    lap1: 2,
    ouch: 'Snack thief!',
  },
])

export const longbeachCourse = buildPlan({
  key: 'longbeach',
  name: 'Retro Row GP',
  lap: LAP,
  legs: LEGS,
  y: ROAD_Y,
  soft: ROAD_SOFT,
  left: LEFT_W,
  right: RIGHT_W,
  attr: attrAt,
  flat: (s) => (s > LIFT && s < PIPE1 + 4) || (s > LANES - 6 && s < DRAIN - 6),
  bank: (s, auto) => (s > PLUNGER && s < LANES ? auto * 1.5 : auto),
  fittings: {
    rides: [{ kind: 'mag', s0: PIPE0, s1: PIPE1, pipe: BARREL, look: 'wave' }],
    crates: crates([
      ...crateRow(LIFT + 30, 4.8, 3, { look: 'bucket' }),
      ...crateRow(BUMP + 54, 0, 5, { look: 'target' }),
    ]),
    ramps: [
      { s: LIFT + 36, length: 8, vy: 6, lat0: 0.5, lat1: 9 },
      { s: BOW - 10, length: 10, vy: 6 },
      { s: WIRE + 68, length: 6, vy: 6, lat0: -13, lat1: -8 },
    ],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [
      pad(LIFT - 6, 0, 2.6),
      pad(LIFT + 20, -4.8, 2.4),
      pad(LIFT + 42, -4.8, 2.4),
      pad(LIFT + 58, 4.8, 2.4),
      pad(RIDE.brink + 1, 0, 3),
      pad(RIDE.loop - 3, 0, 3),
      pad(RIDE.gap + 2, 0, 3),
      pad(RIDE.bowl + 40, -7, 2.4),
      pad(RIDE.bowl + 78, -7, 2.4),
      pad(RIDE.screw - 6, 0, 3),
      pad(BAIL + 4, 0, 3),
      pad(BAIL + 36, 5.6, 2.4),
      pad(BAIL + 66, 7, 2.4),
      pad(RIDE.screw + 84, -4, 2.4),
      { ...pad(BOW - 16, -12, 2.2), lap0: 3 },
      { ...pad(BOW - 14, -5), lap0: 3 },
      { ...pad(BOW - 14, 7), lap0: 3 },
      pad(PIPE0 + 46, 11, 2.4),
      pad(PIPE0 + 78, 0, 2.4),
      pad(PIPE0 + 134, -15, 2.4),
      pad(PIPE0 + 168, 12, 2.4),
      pad(PIPE0 + 210, 0, 3),
      // Up by the lip, for whoever drove round with the coins.
      pad(PIPE0 + 80, 25.4, 2.4),
      pad(PIPE0 + 156, -25.4, 2.4),
      pad(PLUNGER, -4, 2.2),
      pad(PLUNGER, 0, 2.2),
      pad(PLUNGER, 4, 2.2),
      pad(LANES + 16, -9.8, 2),
      pad(WIRE + 28, -10.5, 2),
      pad(WIRE + 58, -10.5, 2.4),
      pad(BUMP + 34, 11, 2),
      pad(DRAIN + 72, -3, 2.6),
      pad(SHOP + 10, -12.4, 2),
      pad(SHOP + 58, 5.2, 2.4),
    ],
    water: [],
    falls: [{ s0: BOW, s1: PIPE0 - 2, drop: 8 }],
    decks: DECKS,
    blocks: BLOCKS,
    currents: [],
    air: [],
    sections: SECTIONS,
    boxes: boxes(),
    coins: coinList(),
    checkpoints: CHECKPOINTS,
    hazards: HAZARDS,
  },
  tour: [
    { s: 26, back: 24, side: -14, up: 8 },
    { s: RIDE.fall, back: 40, side: 34, up: 12 },
    { s: RIDE.loop + 50, back: 40, side: -50, up: 10 },
    { s: RIDE.screw + 50, back: 10, side: 60, up: 4 },
    { s: BAIL + 60, back: 60, side: 46, up: 16 },
    { s: PIPE0 + 204, back: -70, side: 30, up: 8 },
    { s: LANES + 60, back: 90, side: 10, up: 34 },
    { s: SHOP + 30, back: 36, side: 14, up: 10 },
  ],
})
