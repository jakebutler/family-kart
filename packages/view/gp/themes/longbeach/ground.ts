import {
  BAIL,
  BOW,
  DRAIN,
  LANES,
  LIFT,
  PIPE0,
  PIPE1,
  PLUNGER,
  RIDE,
  SHOP,
  TOP,
} from '../../../../gp/courses/longbeach'
import type { GpSample } from '../../../../gp/types'
import { pick } from '../../course'
import { type Land, reach } from '../../land'
import { ease, noise2 } from '../../mesh'
import type { Look, Rail, Rung, Span, Theme } from '../../theme'
import { BUTTER, CORAL, CREAM, MAT, TURQ, WHITE } from './kit'

export const LAWN = ['#6b9a48', '#749f4c', '#629144', '#7ba450']
/** Where the sprinkler does not reach, and where the trees keep it wet. */
const PARCHED = ['#94a052', '#a0a45a', '#8a9a4c', '#aaa862']
const LUSH = ['#558a40', '#5c9144', '#4f833d']
export const BEACH = ['#e3c890', '#dcbf86', '#e9d09c', '#d5b67b']
export const PAVING = ['#cdc3b6', '#c5bbae', '#d5ccc0']
export const BED = ['#d9c695', '#cfbb88', '#e0cfa2', '#c6b17e']
export const REEF = ['#6d7f86', '#7c6f86', '#5f7a80', '#86767a']
export const PLANK = ['#a77a4c', '#9b6f43', '#b28557']

/** Signed distance to the inside of a box: positive within. */
const box = (
  x: number,
  n: number,
  x0: number,
  x1: number,
  n0: number,
  n1: number,
) => {
  const dx = Math.max(x0 - x, x - x1)
  const dn = Math.max(n0 - n, n - n1)
  return -(dx > 0 && dn > 0 ? Math.hypot(dx, dn) : Math.max(dx, dn))
}

/** The town ends at a quay in the west, and at the beach in the south. */
export const QUAY = -56
/** The beach runs along the south, under the pier. */
export const SHORE = -92

const wavy = (x: number, n: number) => noise2(x / 26, n / 26) * 9 - 4.5

/** Metres to the shore, positive on dry land. */
export function dry(x: number, n: number) {
  return Math.max(
    box(x, n, QUAY, 1200, SHORE, 1200),
    sand(x, n),
    // The port lies behind the ship.
    box(x, n, -330, -84, 178, 330),
  )
}

/** The same for the beach alone. */
const sand = (x: number, n: number) =>
  Math.max(
    box(x, n, -322, 1200, -214, SHORE + 10) + wavy(x, n) * 0.7,
    // It reaches out to where the wave runs dry.
    30 - Math.hypot(x + 290, n + 92),
  )

const sandy = (x: number, n: number) => n < SHORE + 14

export function wild(x: number, z: number) {
  const n = -z
  const d = dry(x, n)
  const bumps = noise2(x / 19 + 5, n / 19) * 0.7
  if (sandy(x, n)) {
    if (d < 0) return Math.max(-11, d * 0.17 - 0.2)
    return Math.min(3, d * 0.085) + bumps * Math.min(1, d / 20)
  }
  if (d < 1.5) return -10.5 + 13.5 * ease(-1.5, 1.5, d)
  // Low hills behind the town.
  const inland = Math.max(0, x - 190, n - 340)
  return 3 + Math.min(26, inland * 0.12) + bumps * ease(150, 220, x)
}

export const land: Theme['land'] = {
  left: [],
  right: [],
  hills: (x, z) => wild(x, z),
}

export const spans: Span[] = [
  { s0: LIFT + 5, s1: TOP, body: 'none', aloft: true },
  { s0: TOP, s1: RIDE.fall, body: 'none', aloft: true },
  { s0: RIDE.bowl + 18, s1: BAIL, body: 'none', aloft: true },
  { s0: BAIL, s1: BOW, body: 'none', aloft: true },
  { s0: BOW, s1: PIPE0, body: 'none', aloft: true, open: true },
  { s0: PIPE0, s1: PIPE1 - 14, body: 'none', aloft: true },
  { s0: PLUNGER + 6, s1: DRAIN - 4, body: 'none', aloft: true },
]

const every = (p: GpSample, m: number) => Math.floor(p.s / m) % 2 === 0

export const look: Theme['look'] = () => {
  const street: Look = {
    kind: MAT.wet,
    paint: (p, u) => {
      // A rainbow to cross on, as on Broadway.
      const lane = Math.min(4, Math.floor((u + 1) * 2.5))
      if (p.s >= 20 && p.s < 26)
        return ['#f2605c', '#f79a45', '#f5d458', '#45bf95', '#4d93dd'][lane]
      return Math.abs(u) < 0.62
        ? pick(['#4b5567', '#475162', '#4f596c'], p.i * 1.7 + u)
        : pick(['#535e72', '#4f596d'], p.i * 2.3 + u)
    },
    kerb: (p) => (every(p, 6) ? '#d9d2c6' : '#c9c1b4'),
    line: BUTTER,
    shoulder: (p) => pick(PAVING, p.i),
    shoulderKind: MAT.concrete,
  }
  // The lift: the train's planks on the left, the painters' on the right.
  const lift: Look = {
    kind: MAT.wood,
    paint: (p, u) =>
      u < -0.05
        ? ['#a86b3f', '#9f6439', '#b07345'][p.i % 3]
        : ['#d9bd92', '#cfb186', '#e0c69d'][p.i % 3],
    kerb: () => null,
    line: null,
    shoulder: () => '#8c5a36',
    shoulderKind: MAT.wood,
    worn: 0.5,
  }
  const deck: Look = {
    kind: MAT.planks,
    paint: (p, _u, lane) =>
      pick(['#c4925c', '#ba8853', '#cd9d68'], lane * 3.7 + (p.i >> 2)),
    kerb: () => null,
    line: null,
    shoulder: () => '#a87a4c',
    // Leaves would grow grass.
    shoulderKind: MAT.planks,
    worn: 0.3,
  }
  const beach: Look = {
    kind: MAT.sand,
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.3) < 0.1
        ? pick(['#c3a26a', '#c9a973'], p.i)
        : pick(['#d6b67e', '#dcbe88', '#cfaf76'], p.i * 1.3 + u * 5),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(BEACH, p.i * 3 + side),
    shoulderKind: MAT.sand,
  }
  /** The shooter lane: chrome and lacquer. ribbon.ts paints its arrows. */
  const shooter: Look = {
    kind: MAT.gloss,
    paint: (p, u) => {
      if (Math.abs(u) > 0.62) return '#b32a50'
      return pick(['#dc3f66', '#d63a61', '#e2446a'], p.i * 1.3)
    },
    kerb: (p) => (every(p, 4) ? CREAM : '#39d0d8'),
    line: null,
    shoulder: () => '#c9d3dc',
    shoulderKind: MAT.steel,
    worn: 0,
  }
  /** Lacquer over a night sky: its blues melt into each other. */
  const table: Look = {
    kind: MAT.gloss,
    flow: true,
    worn: 0,
    paint: (p, u) => {
      const far = (p.s - LANES) / (DRAIN - LANES)
      const edge = Math.abs(u) > 0.62
      if (far < 0.34) return edge ? '#2b2f86' : '#3a45a8'
      if (far < 0.68) return edge ? '#2a5ea6' : '#2f7cc0'
      return edge ? '#7a2f8e' : '#a13d97'
    },
    kerb: () => null,
    line: null,
    shoulder: () => '#dfe6ee',
    shoulderKind: MAT.steel,
  }
  const home: Look = {
    ...street,
    kerb: (p) => (every(p, 6) ? '#d9d2c6' : '#c9c1b4'),
  }
  return (p) => {
    const { s } = p
    if (s < LIFT) return street
    if (s < RIDE.end) return lift
    if (s < BOW + 2) return deck
    if (s < PLUNGER - 4) return beach
    if (s < LANES - 4) return shooter
    if (s < DRAIN) return table
    return home
  }
}

/** The ground beside the road, where it is not lawn. */
export const verge: Theme['verge'] = (
  p: GpSample,
  side: number,
  foot: number,
  ground: Land,
): Rung[] | null | undefined => {
  const { s } = p
  const at = (out: number) => {
    const lat = side * (reach(p, side) + out)
    return ground.height(p.x - p.nx * lat, p.z - p.nz * lat)
  }
  const n = p.i * 4 + side
  if (s < LIFT + 6 || s >= DRAIN - 4) {
    const paving = (k: number) => pick(PAVING, n * 1.7 + k)
    // A drive-through needs a floor and no kerb.
    if (side < 0 && s > SHOP - 14 && s < SHOP + 40)
      return [
        [0, foot, paving(0), MAT.concrete],
        [9, foot + 0.05, paving(2), MAT.concrete],
        [14, at(14) - 0.5, paving(3), MAT.concrete],
      ]
    return [
      [0, foot, '#e6e0d6', MAT.concrete],
      [0.3, foot + 0.15, '#e6e0d6', MAT.concrete],
      [5, foot + 0.17, paving(1), MAT.concrete],
      [11, foot + 0.1, paving(2), MAT.concrete],
      [16, at(16) - 0.5, paving(3), MAT.concrete],
    ]
  }
  if (s >= PIPE1 - 14 && s < PLUNGER + 8)
    return [
      [0, foot, pick(BEACH, n), MAT.sand],
      [3, foot + 0.2, pick(BEACH, n + 1), MAT.sand],
      [8, at(8) + 0.12, pick(BEACH, n + 2), MAT.sand],
      [15, at(15) - 0.6, pick(BEACH, n + 3), MAT.sand],
    ]
  return undefined
}

const kerbstone: Rail = {
  kind: MAT.steel,
  beams: [
    { y0: 0.62, y1: 0.72, thick: 0.1, color: '#dfe7ee' },
    { y0: 0.34, y1: 0.42, thick: 0.08, color: '#dfe7ee' },
  ],
  post: { color: TURQ, wide: 0.16, high: 1, y: 0.4 },
  far: [{ y0: 0.34, y1: 0.72, thick: 0.1, color: '#cfe0e6' }],
}
/** The lattice hand rail of the coaster. */
const picket: Rail = {
  kind: MAT.wood,
  beams: [
    { y0: 1.02, y1: 1.14, thick: 0.2, color: CORAL },
    { y0: 0.66, y1: 0.74, thick: 0.08, color: WHITE },
    { y0: 0.34, y1: 0.42, thick: 0.08, color: WHITE },
  ],
  post: { color: WHITE, wide: 0.16, high: 1.3, y: 0.5 },
  far: [{ y0: 0.5, y1: 1.14, thick: 0.14, color: CORAL }],
}
const ship: Rail = {
  beams: [
    { y0: 1.04, y1: 1.15, thick: 0.18, color: '#8d5228' },
    { y0: 0.76, y1: 0.8, thick: 0.05, color: WHITE },
    { y0: 0.5, y1: 0.54, thick: 0.05, color: WHITE },
    { y0: 0.24, y1: 0.28, thick: 0.05, color: WHITE },
  ],
  post: { color: WHITE, wide: 0.1, high: 1.2, y: 0.5 },
  far: [{ y0: 0.66, y1: 1.15, thick: 0.1, color: '#d9b48e' }],
}
/** Chrome rails that hold a pinball on its way up. */
const chrome: Rail = {
  kind: MAT.chrome,
  beams: [
    { y0: 0.86, y1: 1.06, thick: 0.2, color: '#eef4fa' },
    { y0: 0.36, y1: 0.5, thick: 0.14, color: '#eef4fa' },
  ],
  post: { color: '#dfe7ef', wide: 0.16, high: 1.2, y: 0.4, out: 0.16 },
  far: [{ y0: 0.4, y1: 1.06, thick: 0.18, color: '#dfe7ef' }],
}
/** The red rubber round a pinball table. */
const rubber: Rail = {
  kind: MAT.rubber,
  beams: [
    { y0: 0, y1: 0.42, thick: 0.4, color: '#e9eef5' },
    { y0: 0.42, y1: 0.98, thick: 0.56, color: '#e8294f' },
  ],
  far: [{ y0: 0.1, y1: 0.98, thick: 0.5, color: '#e8294f' }],
}
const rope: Rail = {
  kind: MAT.wood,
  beams: [{ y0: 0.62, y1: 0.72, thick: 0.1, color: '#f0e2c4' }],
  post: { color: '#a5774c', wide: 0.26, high: 1.2, y: 0.4 },
  far: [{ y0: 0.5, y1: 0.72, thick: 0.14, color: '#e6cfa4' }],
}

export const rail: Theme['rail'] = (p, side) => {
  const { s } = p
  if (s < LIFT) return kerbstone
  if (s < RIDE.end) return picket
  if (s < BAIL + 22) return ship
  // The bow is open: that is the way off.
  if (s < BOW) return ship
  if (s < PIPE1) return null
  if (s < PLUNGER + 4) return rope
  if (s < LANES - 14) return chrome
  if (s < DRAIN) return rubber
  if (side < 0 && s > SHOP - 14 && s < SHOP + 40) return null
  return kerbstone
}

/** Colours of open ground. */
export const ground: Theme['ground'] = (x, z, near) => {
  const n = -z
  const { y, seed, steep } = near
  if (sandy(x, n))
    return { color: pick(y < 0.3 ? BED : BEACH, seed), kind: MAT.sand }
  if (y < 0.5) return { color: pick(BED, seed), kind: MAT.sand }
  if (x < QUAY + 3 || (n > 178 && x < -80))
    return { color: pick(['#b9b4ae', '#aca79f'], seed), kind: MAT.concrete }
  if (x < 62 && n < 90) return { color: pick(PAVING, seed), kind: MAT.concrete }
  if (steep) return { color: pick(REEF, seed), kind: MAT.rock }
  const wet = noise2(x / 24 + 3, n / 24) * 0.7 + noise2(x / 9, n / 9 + 7) * 0.3
  const lawn = wet > 0.6 ? PARCHED : wet < 0.36 ? LUSH : LAWN
  return { color: pick(lawn, seed), kind: MAT.lawn }
}

export const tones: Theme['tones'] = {
  grass: LAWN,
  woods: LAWN,
  rock: REEF,
  cliff: REEF,
}
