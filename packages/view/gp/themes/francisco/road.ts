import { JAPANTOWN } from '../../../../gp/courses/francisco'
import type { GpDeck, GpSample } from '../../../../gp/types'
import { pick } from '../../course'
import { KIND } from '../../mesh'
import { RAILS } from '../../rails'
import type { Look, Rail, Rung, Span, Theme } from '../../theme'
import {
  BRASS,
  COPPER,
  CREAM,
  DEEP,
  GOLD,
  INK,
  ORANGE,
  PATINA,
  PAVE,
  PLUM,
  RED,
  STONE,
} from './palette'
import { hills, shore } from './coast'
import { STOREYS, storeyAt } from './storeys'

const { spiral, lane, lip, cables } = JAPANTOWN
const [FOOT, CROWN] = spiral
/** From the end of the roof to the end of the cables nobody drives. */
export const VOID = [lip, cables - 2] as const
/** Where the causeway comes ashore. */
const ASHORE = 1268

export const LAWN = ['#7fb85c', '#8cc466', '#74ad54']
export const MOSS = ['#4f8a52', '#5a965a', '#467d4b']
const ROCKS = ['#6f7a88', '#7b8694', '#65707e', '#87919e']

export const land: Theme['land'] = { left: [], right: [], hills }

const every = (p: GpSample, m: number) => Math.floor(p.s / m) % 2 === 0
const stripes = (p: GpSample) => (every(p, 4) ? RED : CREAM)
const bent = (p: GpSample) => Math.abs(p.bank) > 0.04

export function look(): (p: GpSample) => Look {
  const walk = (p: GpSample, side: number) => pick(PAVE, p.i * 3 + side)
  // Pale stones, with a ribbon of ink blue down either side.
  const plaza: Look = {
    kind: KIND.road,
    paint: (p, u, k) =>
      k === 0 || k === 4
        ? pick(['#4a5b8c', '#44547f'], p.i)
        : p.i % 6 === 0
          ? '#e8b7a4'
          : pick(['#cfc7bb', '#c6bdb0', '#d6cfc4'], p.i * 1.7 + u * 3),
    kerb: () => RED,
    line: null,
    shoulder: walk,
    shoulderKind: KIND.road,
  }
  // Warm brick, laid in bands like the real mall.
  const mall: Look = {
    ...plaza,
    paint: (p, u, k) =>
      p.i % 5 === 0
        ? '#e9d6b4'
        : k === 0 || k === 4
          ? pick(['#8e5a55', '#865350'], p.i)
          : pick(['#c0735a', '#b56a53', '#c97d62'], p.i * 2.3 + u * 3),
    kerb: () => INK,
  }
  const asphalt: Look = {
    kind: KIND.road,
    paint: (p, u) =>
      Math.abs(u) < 0.42
        ? pick(['#5a6070', '#555b6b'], p.i * 1.7 + u)
        : pick(['#666c7d', '#606677'], p.i * 2.3 + u),
    kerb: (p) => (bent(p) ? stripes(p) : CREAM),
    line: '#ffe9b0',
    shoulder: (p, side) =>
      (side < 0 ? p.leftShoulder : p.rightShoulder) > 2
        ? pick(['#a7d25a', '#98c64f'], p.i)
        : walk(p, side),
    shoulderKind: KIND.road,
  }
  const hills: Look = {
    ...asphalt,
    paint: (p, u, k) => {
      // The last metres before a crest shout: jump!
      const crest = JAPANTOWN.crests.find((c) => p.s >= c - 10 && p.s < c)
      if (crest && k > 0 && k < 4) return p.i % 2 ? '#ffc531' : '#33405c'
      return asphalt.paint(p, u, k)
    },
  }
  // Red brick between flower beds, and pale stairs on the right.
  const crooked: Look = {
    ...asphalt,
    shoulderKind: KIND.leaf,
    paint: (p, u, k) =>
      p.s >= lane[0] && p.s < lane[1] && k >= 3
        ? p.i % 2
          ? '#e6dcc9'
          : '#cbbfaa'
        : pick(['#b5553f', '#a84c39', '#c06049'], p.i * 2.1 + u * 4),
    kerb: () => CREAM,
    line: null,
    shoulder: (p, side) => pick(MOSS, p.i * 3 + side),
  }
  // Every storey of the tower has boards of its own. No daylight meets them.
  const boards = STOREYS.map((f): Look => ({
    kind: KIND.wood,
    glow: f.glow ?? 0.12,
    paint: (p, u, k) => {
      if (f.key === 'sumo' && k < 2)
        // Straw mats where the wrestlers live, with a dark hem.
        return p.i % 6 === 0
          ? '#3f5a44'
          : pick(['#b9c67c', '#c4d08a'], Math.floor(p.i / 6) + k)
      if (k === 0 || k === 4) return f.edge
      if (f.key === 'drums') {
        // Rings of sound, painted across the boards.
        const v = (p.s + u * u * 5) % 14
        if (v < 1.8) return '#fff0d0'
      }
      return pick(f.floor, p.i * 1.3)
    },
    kerb: () => GOLD,
    line: null,
    shoulder: () => BRASS,
    shoulderKind: KIND.plain,
  }))
  const roof: Look = {
    kind: KIND.plain,
    // The arrows on it are an inlay: they need fine edges.
    paint: (p) => (p.i % 2 ? COPPER[0] : COPPER[1]),
    kerb: (p) => (every(p, 4) ? GOLD : RED),
    line: null,
    shoulder: () => PATINA,
    shoulderKind: KIND.plain,
  }
  // The deck of the great bridge: wet concrete, a yellow line and red edges.
  const deckOf: Look = {
    kind: KIND.road,
    paint: (p, u, k) =>
      p.i % 8 === 0
        ? '#555d6d'
        : pick(['#79808d', '#737a87', '#808794'], p.i * 1.7 + k + u),
    kerb: () => ORANGE,
    line: '#ffd65a',
    shoulder: () => '#a9b0ba',
    shoulderKind: KIND.concrete,
  }
  const market: Look = {
    ...asphalt,
    paint: (p, u, k) =>
      (p.i + k) % 4 === 0
        ? '#6f6684'
        : pick(['#5f5875', '#584f6c', '#665e7d'], p.i * 2.7 + u * 3),
    kerb: (p) => (bent(p) ? stripes(p) : GOLD),
    line: null,
    shoulder: (p, side) =>
      (side < 0 ? p.leftShoulder : p.rightShoulder) > 2
        ? pick(['#c9a26a', '#bf965e'], p.i)
        : pick(PAVE, p.i * 3 + side),
    shoulderKind: KIND.road,
  }
  return ({ s }) => {
    if (s < 78) return plaza
    if (s < 186) return mall
    if (s < 412) return hills
    if (s < FOOT - 4) return crooked
    if (s < CROWN + 2) return boards[STOREYS.indexOf(storeyAt(s))]
    if (s < lip + 2) return roof
    if (s < ASHORE) return deckOf
    return market
  }
}

/** Red posts and rails with gold bands, as on a shrine bridge. */
export const shrineRail = (color = RED, low = DEEP): Rail => ({
  beams: [
    { y0: 1, y1: 1.2, thick: 0.22, color },
    { y0: 0.56, y1: 0.68, thick: 0.12, color },
    { y0: 0, y1: 0.2, thick: 0.34, color: low },
  ],
  post: { color, wide: 0.28, high: 1.5, y: 0.7 },
  far: [
    { y0: 0.9, y1: 1.2, thick: 0.2, color },
    { y0: 0, y1: 0.2, thick: 0.3, color: low },
  ],
})
const RAIL = {
  red: shrineRail(),
  plum: shrineRail(PLUM, INK),
  gold: shrineRail(GOLD, PATINA),
  street: RAILS.tube(INK, BRASS),
  hedge: RAILS.hedge('#4c8f4a', '#6aad56'),
}

export function rail(p: GpSample, side: number, i: number, bend: boolean) {
  const { s } = p
  // The arcade, the tower and the bridge bring walls of their own.
  if (s >= 78 && s < 172 && side < 0) return null
  if (s >= FOOT && s < ASHORE) return null
  if (s < 78) return RAIL.red
  if (s < 180) return RAIL.street
  if (s < 408) return bend ? RAILS.arrows(i) : RAIL.street
  if (s < FOOT) return RAIL.hedge
  if (bend) return RAILS.arrows(i)
  return RAIL.red
}

/** Slabs of a pavement on the hills: warm, and never as pale as paper. */
const SLABS = ['#8b8784', '#94908c', '#83807f', '#9a958f']

/** Pavements in town. Null where the scenery brings its own ground. */
export const verge: Theme['verge'] = (p, side, foot, ground) => {
  const { s } = p
  const paved = s < 408 || s > ASHORE
  if (!paved) return undefined
  const lat =
    side * (side < 0 ? p.leftW + p.leftShoulder : p.rightW + p.rightShoulder)
  const at = (out: number) => {
    const x = p.x - p.nx * (lat + side * out)
    const z = p.z - p.nz * (lat + side * out)
    return ground.height(x, z)
  }
  const up = s > 180 && s < 408
  const tone = pick(up ? SLABS : PAVE, p.i * 1.7 + side)
  const kind = up ? KIND.concrete : KIND.road
  const wide = s < 78 ? 13 : 5.5
  const out: Rung[] = [
    [0, foot - 0.02, tone, kind],
    [0.5, foot + 0.02, tone, kind],
    [0.55, foot + 0.2, '#8d90a0', KIND.plain],
    [wide, foot + 0.2, tone, kind],
    [wide + 0.1, foot + 0.05, '#8d90a0', KIND.plain],
    [wide + 7, at(wide + 7) - 0.6, tone, kind],
  ]
  return out
}

export const spans: Span[] = [
  { s0: FOOT, s1: VOID[0], body: 'none', aloft: true },
  { s0: VOID[0], s1: VOID[1], body: 'none', aloft: true, open: true },
  { s0: VOID[1], s1: ASHORE, body: 'none', aloft: true },
]

export const deck = (d: GpDeck) =>
  d.s0 > 200
    ? {
        // The bed of a tow truck, yellow as they are, polished by tyres.
        tones: ['#f2b52c', '#eeb026', '#f5bb38'],
        edge: '#e2472d',
        kind: KIND.metal,
        bare: true,
      }
    : {
        // The tiles of the shops below, with a gutter of gold.
        tones: ['#3f7f86', '#47898f', '#38767e'],
        edge: BRASS,
        kind: KIND.tile,
        bare: true,
      }

export const ground: Theme['ground'] = (x, z, near) => {
  const wet = shore(x, z)
  if (near.y < 1 || near.steep || wet > -8)
    return { color: pick(ROCKS, near.seed), kind: KIND.rock }
  const { s, d } = near
  // Moss and lawn round the tower, on the island and beside the lane.
  if (s > 408 && s < ASHORE)
    return { color: pick(d < 24 ? MOSS : LAWN, near.seed), kind: KIND.leaf }
  if (d < 17)
    return s > 180 && s < 409
      ? { color: pick(SLABS, near.seed), kind: KIND.concrete }
      : { color: pick(PAVE, near.seed), kind: KIND.road }
  return { color: pick(LAWN, near.seed), kind: KIND.leaf }
}
