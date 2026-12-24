import type { Keys } from '../../../../gp/courses/kit'
import type { GpSample } from '../../../../gp/types'
import { pick } from '../../course'
import { KIND } from '../../mesh'
import { RAILS } from '../../rails'
import type { Look, Rail, Theme } from '../../theme'
import { cast } from './cast'
import { festive } from './festive'
import { fx } from './fx'
import { crate } from './boxes'
import { country, grove } from './grove'
import { packingHouse } from './hall'
import { hayBounce } from './hay'
import {
  CREAM,
  FORK,
  GAP,
  GROVE,
  ORANGE,
  PLAZA,
  RAILWAY,
  RED,
  RUN,
  SHED,
  STAVES,
  WHITE,
  YOLK,
} from './place'
import { onTable } from './play'
import { flume, isPoured } from './run'
import { sky } from './sky'
import { squeezer } from './squeezer'
import { street, walls } from './street'

/** Watered lawns in town and between the rows. */
const GRASS = ['#7fae48', '#8ab550', '#76a644', '#93bb58']
/** Dry grass on the hill, with a little green left. */
const GOLD = ['#d8b95c', '#cfae52', '#dfc268', '#c6a84e']
const ROCK = ['#c2a27a', '#b5946c', '#cbae88']
const TILTH = ['#a57a4a', '#986f42', '#b08552', '#8f683e']

/**
 * Height of the ground just outside the road, where it leaves road level. The
 * packing house climbs a hill, the well of its bend is cut into it, and the
 * rails run through a cutting south of the town.
 */
const SOUTH: Keys = [
  [786, 1.4],
  [800, 4],
  [826, 3.2],
  [860, 2.6],
  [900, 2.05],
  [1110, 2.25],
  [1140, 2.65],
  [1160, 3.6],
  [1180, 4.2],
  [1196, 4.6],
  [1228, 4.2],
  [1264, 4.2],
  [1278, 8.8],
  [1292, 10.05],
]
const LEFT: Keys = [
  [150, 12.7],
  [166, 14.6],
  [200, 19],
  [212, 18],
  [220, 17.5],
  [310, 17.5],
  [320, 30],
  [332, 43],
  [354, 47],
  ...SOUTH,
]
const RIGHT: Keys = [
  [150, 12.7],
  [166, 15],
  [200, 20.5],
  [240, 29],
  [280, 38],
  [320, 46],
  [354, 48],
  ...SOUTH,
]

/** A flat valley with a hill north of the town and slopes to the east. */
function hills(x: number, z: number, out: number) {
  const n = -z
  const dome = (e: number, m: number, w: number, d: number, h: number) =>
    h * Math.exp(-(((x - e) / w) ** 2) - ((n - m) / d) ** 2)
  return (
    1.8 +
    // The shelf that the town stands on.
    dome(8, -10, 60, 95, 8.4) +
    dome(80, 226, 92, 62, 34) +
    dome(210, 90, 100, 190, 24) +
    dome(250, 260, 130, 130, 40) +
    Math.min(44, Math.max(0, out - 50) * 0.2) * (x > 60 ? 1 : 0.16) +
    Math.sin(x / 27 + 1) * Math.sin(z / 31) * 0.7
  )
}

/** White boards of a farm in good repair. */
const RANCH: Rail = {
  kind: KIND.wood,
  beams: [
    { y0: 0.86, y1: 1.06, thick: 0.1, color: '#fffaf0' },
    { y0: 0.34, y1: 0.54, thick: 0.1, color: '#f4ecdc' },
  ],
  post: { color: '#fff6e6', wide: 0.2, high: 1.3, y: 0.45, out: 0.1 },
  far: [{ y0: 0.3, y1: 1.06, thick: 0.1, color: '#fbf4e6' }],
}
/** Yellow pipes that keep karts off the machines. */
const SAFETY = RAILS.tube('#ffc531', '#3a4152')
/** Tyres in a row, painted white and orange, where the grove ends. */
const TYRES = [WHITE, ORANGE].map((c): Rail => ({
  kind: KIND.rubber,
  beams: [
    { y0: 0, y1: 0.42, thick: 0.8, color: '#2a2f39' },
    { y0: 0.42, y1: 0.8, thick: 0.76, color: c },
    { y0: 0.8, y1: 1.05, thick: 0.7, color: '#2a2f39' },
  ],
  far: [{ y0: 0, y1: 1, thick: 0.76, color: c }],
}))

function look(): (p: GpSample) => Look {
  const every = (p: GpSample, m: number) => Math.floor(p.s / m) % 2 === 0
  const stripes = (p: GpSample) => (every(p, 4) ? ORANGE : CREAM)
  const street: Look = {
    kind: KIND.road,
    paint: (p, u) =>
      Math.abs(u) < 0.42
        ? pick(['#6d6f78', '#696b74'], p.i * 1.7 + u)
        : pick(['#777a83', '#72757e'], p.i * 2.3 + u),
    kerb: () => CREAM,
    line: '#ffd257',
    shoulder: (p, side) => pick(['#dccfb4', '#d5c7aa'], p.i * 3 + side),
    shoulderKind: KIND.concrete,
  }
  // Tiles of the square round the fountain.
  const square: Look = {
    ...street,
    kind: KIND.tile,
    paint: (p, u, lane) =>
      pick(
        (p.i + lane) % 2 ? ['#e2a878', '#dba070'] : ['#f0d9b4', '#ead0a8'],
        p.i * 1.3 + u,
      ),
    line: null,
    worn: 0.3,
  }
  // The hall: a floor of boards, and a belt on either side of it.
  const hall: Look = {
    kind: KIND.tile,
    glow: 0.14,
    worn: 0.3,
    paint: (p, u, lane) => {
      const belt = p.s > 196 && p.s < 332 && Math.abs(u) > 0.34
      // Checked like the floor of a dairy.
      if (!belt)
        return pick(
          (p.i + lane) % 2 ? ['#f3dcae', '#efd6a4'] : ['#e39a68', '#dc915f'],
          p.i * 1.3 + u * 3,
        )
      return u > 0
        ? pick(['#4a3f4c', '#443a47'], p.i)
        : pick(['#3b5468', '#364d60'], p.i)
    },
    kerb: (p) => (every(p, 2) ? YOLK : '#3a4152'),
    line: null,
    shoulder: () => '#8a7a62',
    shoulderKind: KIND.concrete,
  }
  // It is a tongue, and it runs all the way in.
  const tongue: Look = {
    ...hall,
    kind: KIND.fabric,
    glow: 0.2,
    worn: 0,
    paint: (p, u) =>
      Math.abs(u) < 0.3
        ? '#f0708a'
        : Math.abs(u) > 0.62
          ? pick(['#ff9fb0', '#ff97a9'], p.i)
          : pick(['#ff8a9f', '#ff839a'], p.i),
    kerb: () => '#ffb3bf',
  }
  const staves: Look = {
    kind: KIND.planks,
    worn: 0.4,
    paint: (p, u, lane) => {
      if (onTable(p.s))
        return pick(
          Math.abs(u) > 0.9
            ? ['#e5533d', '#ff6a4a']
            : (p.i + lane) % 2
              ? ['#1f4f73', '#23577d']
              : ['#245f86', '#28678f'],
          p.i,
        )
      const wet = Math.abs(u) < 0.32
      const c = STAVES[(lane * 2 + (p.i >> 2)) % 4]
      return wet ? pick(['#8f6238', '#87592f'], p.i) : c
    },
    kerb: () => null,
    line: null,
    shoulder: () => STAVES[1],
    shoulderKind: KIND.planks,
  }
  // Three chutes of concrete, each with a colour of its own.
  const poured: Look = {
    ...staves,
    kind: KIND.stucco,
    paint: (p, u, lane) => {
      const fork = p.s >= FORK.s0 - 6 && p.s < FORK.s1
      if (!fork)
        return pick(
          lane === 0 || lane === 4
            ? ['#8fd8cc', '#86d0c4']
            : ['#fff0d2', '#f9e8c6'],
          p.i + lane,
        )
      const c =
        lane < 2
          ? ['#ffd27a', '#ffc85f', '#ffdc93']
          : lane > 2
            ? ['#f2a08c', '#ec917c', '#f6b09e']
            : ['#8fd3d6', '#7fc8cd', '#a0dde0']
      return pick(c, p.i * 1.3 + lane)
    },
    shoulder: () => '#e5dac2',
    shoulderKind: KIND.stucco,
  }
  // Below the juicer everything is sticky, and nobody minds.
  const sticky: Look = {
    kind: KIND.gloss,
    glow: 0.18,
    worn: 0.2,
    paint: (p, u) =>
      pick(
        ['#ff9a1c', '#ff8e10', '#ffa634', '#ff860a'],
        p.i * 1.9 + Math.round(u * 3),
      ),
    kerb: (p) => (every(p, 2) ? WHITE : RED),
    line: null,
    shoulder: () => '#ffd9a0',
    shoulderKind: KIND.tile,
  }
  const dirt: Look = {
    kind: KIND.dirt,
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.4) < 0.16
        ? pick(['#bf8f58', '#b98a54'], p.i)
        : pick(['#d3a76c', '#cba067', '#d9ae74'], p.i * 1.3 + u * 5),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(GRASS, p.i * 3 + side),
  }
  const boards: Look = {
    kind: KIND.planks,
    worn: 0.6,
    paint: (p, u) =>
      Math.abs(u) > 0.8
        ? pick(['#e6c35c', '#dcb64e'], p.i + u)
        : ['#d9a865', '#c99654', '#e2b676', '#bf8b4b'][p.i % 4],
    kerb: (p) => stripes(p),
    line: null,
    shoulder: () => '#dcb64e',
    shoulderKind: KIND.straw,
  }
  return ({ s }) => {
    if (s >= SHED.s0 - 4 && s < 328) return hall
    if (s >= 328 && s < RUN.s0 + 6) return tongue
    if (s >= RUN.s0 && s < 772) return isPoured(s) ? poured : staves
    if (s >= 772 && s < 820) return sticky
    if (s >= 820 && s < 1172) return dirt
    if (s >= 1172 && s < 1278) return boards
    if (s >= PLAZA.s0 - 8 && s < PLAZA.s1 + 8) return square
    return street
  }
}

export const lindsay: Theme = {
  key: 'lindsay',
  land: { left: LEFT, right: RIGHT, hills },
  tones: { grass: GRASS, woods: GOLD, rock: ROCK, cliff: ROCK },
  look,
  verge(p, side, foot) {
    const s = p.s
    const pave = pick(['#d8c9a8', '#dccdae', '#d3c3a1'], p.i * 2.1 + side)
    const lawn = pick(GRASS, p.i + side)
    // The hall and the hay stand on walls of their own.
    if (s >= SHED.s0 - 2 && s < RUN.s0) return null
    if (s >= 1172 && s < 1278) return null
    if (s < 132 || s >= 1284)
      // Pavements and small front gardens.
      return [
        [0, foot + 0.02, '#e9dfc8', KIND.concrete],
        [0.4, foot + 0.18, '#e9dfc8', KIND.concrete],
        [4.4, foot + 0.16, pave, KIND.tile],
        [9, foot + 0.02, lawn, KIND.lawn],
        [16, foot - 0.7, lawn, KIND.lawn],
      ]
    return undefined
  },
  rail(p, side, i, bend) {
    const s = p.s
    if (s >= SHED.s0 && s < 336) return SAFETY
    if (s >= 336 && s < RUN.s1 + 8) return null
    if (s >= 1172 && s < 1276) return null
    if (s >= GROVE.s0 - 6 && s < GROVE.s1) return TYRES[(i >> 1) % 2]
    if (bend) return RAILS.arrows(i)
    if (s < 132 || s >= 1284) return RAILS.picket()
    return RANCH
  },
  spans: [
    { s0: SHED.s0, s1: RUN.s0, body: 'none' },
    { s0: RUN.s0, s1: GAP.s0 + 1, body: 'none', aloft: true },
    { s0: GAP.s0 + 1, s1: GAP.s1, body: 'none', aloft: true, open: true },
    { s0: GAP.s1, s1: 792, body: 'none', aloft: true },
    { s0: 1172, s1: RAILWAY.s0 + 1, body: 'none' },
    { s0: RAILWAY.s0 + 1, s1: RAILWAY.s1, body: 'none', open: true },
    { s0: RAILWAY.s1, s1: 1278, body: 'none' },
  ],
  ground(x, z, { d, y, steep, seed }) {
    const n = -z
    if (steep) return { color: pick(ROCK, seed), kind: KIND.rock }
    // Swept yards round the packing house and below the flume.
    if (x > -46 && x < 116 && n > 150 && n < 278)
      return { color: pick(['#d2b98c', '#c9b083'], seed), kind: KIND.dirt }
    if (Math.abs(x) < 40 && n > -76 && n < 152)
      return { color: pick(GRASS, seed), kind: KIND.lawn }
    if (y > 16) return { color: pick(GOLD, seed), kind: KIND.lawn }
    // Alleys of grass and bare earth between the rows, to the horizon.
    const row = (((x + 330) / 9.2) % 1) * 9.2
    if (Math.min(row, 9.2 - row) < 1.7 && d > 4)
      return { color: pick(TILTH, seed), kind: KIND.dirt }
    return { color: pick(GRASS, seed), kind: KIND.lawn }
  },
  clearings: [],
  block: () => true,
  plant: country,
  build: [walls, packingHouse, flume, squeezer, grove, hayBounce, street],
  festive,
  cast,
  sky,
  toys: { crate },
  fx,
}
