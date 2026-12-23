import { JAPANTOWN } from '../../../../gp/courses/francisco'
import type { Keys } from '../../../../gp/courses/kit'
import type { GpDeck, GpSample } from '../../../../gp/types'
import { pick } from '../../course'
import { clamp, ease, KIND, noise2 } from '../../mesh'
import { RAILS } from '../../rails'
import type { Look, Rail, Rung, Span, Theme } from '../../theme'
import {
  BRASS,
  CEDAR,
  COPPER,
  CREAM,
  DEEP,
  GOLD,
  INK,
  PATINA,
  PAVE,
  PLUM,
  RED,
  STONE,
} from './palette'
import { STOREYS, storeyAt } from './storeys'

const { spiral, lane, hall, lip } = JAPANTOWN
const [FOOT, CROWN] = spiral
/** The steep drop below the roof, where nobody drives. */
export const VOID = [lip + 2, 994] as const

export const LAWN = ['#7fb85c', '#8cc466', '#74ad54']
export const MOSS = ['#4f8a52', '#5a965a', '#467d4b']
const BED = ['#d8c79a', '#cdbb8c', '#e2d3a8']
const ROCKS = ['#6f7a88', '#7b8694', '#65707e', '#87919e']

/** The shore: open bay, then the banks of the tea garden. */
const BANKS: Keys = [
  [994, -9],
  [1098, -9],
  [1112, -4],
  [1122, 1.7],
  [1206, 1.9],
  [1218, 1.2],
  [1224, 1.2],
]
export const land: Theme['land'] = {
  left: [
    [994, -9],
    [1080, -9],
    [1100, -3],
    [1112, 1.8],
    [1206, 1.9],
    [1218, 1.2],
    [1224, 1.2],
  ],
  right: BANKS,
  hills(x, z, out) {
    const roll = noise2(x / 34 + 3, z / 34 + 9) * 2.6
    // Steep hills in the north, lower ones to the east.
    const north =
      33 * Math.exp(-(((x + 78) / 78) ** 2 + ((z + 300) / 52) ** 2)) +
      15 * Math.exp(-(((x - 10) / 60) ** 2 + ((z + 300) / 60) ** 2))
    const east = ease(20, 150, x) * 24
    const south = ease(70, 190, z) * 14 * ease(-150, -60, x)
    const town = 3 + roll + north + east + south + Math.min(12, out * 0.05)
    // Metres from the shore, more than 0 out in the bay.
    const wet = shore(x, z)
    if (wet < -14) return town
    return town + (-10 - town) * ease(-14, 10, wet)
  },
}

/** How far out in the bay a place lies: less than 0 on land. */
export function shore(x: number, z: number) {
  const line: Keys = [
    [-420, -190],
    [-230, -168],
    [-170, -136],
    [-124, -120],
    [-108, -106],
    [-24, -108],
    [6, -128],
    [30, -172],
    [70, -190],
    [160, -210],
  ]
  let k = 0
  while (k < line.length - 2 && z > line[k + 1][0]) k++
  const [z0, x0] = line[k]
  const [z1, x1] = line[k + 1]
  const u = clamp((z - z0) / (z1 - z0), 0, 1)
  return x0 + (x1 - x0) * u - x
}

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
  // Lawn on both sides of the great curve.
  const curve: Look = {
    ...hills,
    shoulder: (p, side) => pick(LAWN, p.i * 3 + side),
    shoulderKind: KIND.leaf,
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
  // The end of the lane lies in the shade of the tower.
  const under: Look = { ...crooked, glow: 0.12 }
  // Every storey of the tower has boards of its own. No daylight meets them.
  const boards = STOREYS.map((f): Look => ({
    kind: f.key === 'sky' ? KIND.plain : KIND.wood,
    glow: f.glow ?? 0.12,
    paint: (p, u, k) => {
      if (p.s >= hall[0] - 4 && p.s <= hall[1] + 4 && k < 2)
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
    paint: (p, u, k) => {
      // Arrows of gold point at the lip.
      const v = (p.s + Math.abs(u) * 6) % 8
      if (v < 2.7 && k > 0 && k < 4) return GOLD
      return p.i % 2 ? COPPER[0] : COPPER[1]
    },
    kerb: (p) => (every(p, 4) ? GOLD : RED),
    line: null,
    shoulder: () => PATINA,
    shoulderKind: KIND.plain,
  }
  const pond: Look = {
    kind: KIND.rock,
    paint: (p, u) => pick(BED, p.i * 1.9 + Math.round(u * 6)),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(ROCKS, p.i + side),
  }
  const bridge: Look = {
    kind: KIND.wood,
    paint: (p) => pick(CEDAR, p.i * 1.3),
    kerb: () => RED,
    line: null,
    shoulder: () => DEEP,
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
    if (s < 96) return plaza
    if (s < 200) return mall
    if (s < 414) return s >= 340 ? curve : hills
    if (s < 464) return crooked
    if (s < FOOT) return under
    if (s < CROWN + 2) return boards[STOREYS.indexOf(storeyAt(s))]
    if (s < lip + 2) return roof
    if (s < 1212) return pond
    if (s < 1236) return bridge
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
  bamboo: {
    kind: KIND.wood,
    beams: [
      { y0: 0.1, y1: 1, thick: 0.1, color: '#b9b25a' },
      { y0: 0.74, y1: 0.86, thick: 0.2, color: '#8f8a3c' },
      { y0: 0.22, y1: 0.32, thick: 0.2, color: '#8f8a3c' },
    ],
    post: { color: '#a9a24c', wide: 0.2, high: 1.3, y: 0.55 },
    far: [{ y0: 0.1, y1: 1, thick: 0.12, color: '#b0a950' }],
  } as Rail,
}

export function rail(p: GpSample, side: number, i: number, bend: boolean) {
  const { s } = p
  // The arcade and the wall of the tower stand here instead.
  if (s >= 96 && s < 186 && side < 0) return null
  if (s >= FOOT && s < CROWN - 2 && side < 0) return null
  if (s < 96) return RAIL.red
  if (s < 200) return RAIL.street
  if (s < 414) return bend ? RAILS.arrows(i) : RAIL.street
  if (s < 508) return RAIL.hedge
  if (s < hall[1] + 14) return RAIL.red
  if (s < CROWN) return RAIL.plum
  if (s < lip) return RAIL.gold
  if (s < 1210) return null
  if (s < 1236) return RAIL.red
  if (bend) return RAILS.arrows(i)
  return s < 1300 ? RAIL.bamboo : RAIL.red
}

/** Pavements in town. Null where the scenery brings its own ground. */
export const verge: Theme['verge'] = (p, side, foot, ground) => {
  const { s } = p
  const paved = s < 340 || s > 1236
  if (!paved) return undefined
  const lat =
    side * (side < 0 ? p.leftW + p.leftShoulder : p.rightW + p.rightShoulder)
  const at = (out: number) => {
    const x = p.x - p.nx * (lat + side * out)
    const z = p.z - p.nz * (lat + side * out)
    return ground.height(x, z)
  }
  const tone = pick(PAVE, p.i * 1.7 + side)
  const wide = s < 96 ? 13 : 5.5
  const out: Rung[] = [
    [0, foot - 0.02, tone, KIND.road],
    [0.5, foot + 0.02, tone, KIND.road],
    [0.55, foot + 0.2, '#8d90a0', KIND.plain],
    [wide, foot + 0.2, tone, KIND.road],
    [wide + 0.1, foot + 0.05, '#8d90a0', KIND.plain],
    [wide + 7, at(wide + 7) - 0.6, tone, KIND.road],
  ]
  return out
}

export const spans: Span[] = [
  { s0: FOOT, s1: VOID[0], body: 'none', aloft: true },
  { s0: VOID[0], s1: VOID[1], body: 'none', aloft: true, open: true },
]

export const deck = (_d: GpDeck) => ({
  // The tiles of the shops below, with a gutter of gold.
  tones: ['#3f7f86', '#47898f', '#38767e'],
  edge: BRASS,
  kind: KIND.tile,
  bare: true,
})

export const ground: Theme['ground'] = (x, z, near) => {
  if (near.y < 0.3) return { color: pick(BED, near.seed), kind: KIND.rock }
  if (near.steep) return { color: pick(STONE, near.seed), kind: KIND.rock }
  const wet = shore(x, z)
  if (wet > -16) return { color: pick(ROCKS, near.seed), kind: KIND.rock }
  const { s, d } = near
  const garden = (s > 1090 && s < 1236) || (s > 410 && s < 520)
  if (garden)
    return { color: pick(d < 24 ? MOSS : LAWN, near.seed), kind: KIND.leaf }
  if (d < 17) return { color: pick(PAVE, near.seed), kind: KIND.road }
  return { color: pick(LAWN, near.seed), kind: KIND.leaf }
}
