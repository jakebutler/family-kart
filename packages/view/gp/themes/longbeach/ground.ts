import { spanOf } from '../../../../gp/track'
import type { GpSample, GpTrack } from '../../../../gp/types'
import { BOW, LIP, SEA0, SEA1 } from '../../../../gp/courses/longbeach'
import type { Keys } from '../../../../gp/courses/kit'
import { pick } from '../../course'
import { type Land, reach } from '../../land'
import { ease, hash, noise2 } from '../../mesh'
import { RAILS } from '../../rails'
import type { Look, Rail, Rung, Span, Theme } from '../../theme'
import { BUTTER, CORAL, CREAM, MAT, TURQ, WHITE } from './kit'

export const LAWN = ['#7fb856', '#8cc25e', '#74ad50', '#98ca68']
export const BEACH = ['#e0c792', '#d8bd86', '#e6d09f', '#d1b47c']
export const PAVING = ['#d8cfc4', '#cfc5ba', '#e0d8cc']
export const BED = ['#f2dfae', '#e9d49f', '#f8e9c0', '#dfca94']
export const REEF = ['#6d7f86', '#7c6f86', '#5f7a80', '#86767a']
export const PLANK = ['#b0804f', '#a47445', '#bc8c5a']

/** The Cyclone Bowl: its middle, east and north of the start. */
export const BOWL = { x: -96, n: 61 }

/** Metres inside a box on the map; negative outside. */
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

/** Metres to the shore, positive on dry land. */
export function dry(x: number, n: number) {
  const wave = noise2(x / 26, n / 26) * 7 - 3.5
  return Math.max(
    box(x, n, -900, -140, -96, 900) + wave,
    box(x, n, -160, 14, -96, 214),
    box(x, n, -20, 36, -60, 77),
    // The beach runs out to a point where the flight comes down.
    box(x, n, -60, 141 - Math.abs(n + 72) * 0.7, -104, -40) + wave * 0.5,
    // The port, across the harbor.
    box(x, n, -900, 340, 296, 900),
  )
}

/** Is this shore a beach, and not a quay? */
const sandy = (x: number, n: number) => n < -14 && (n < -40 || x > 34)

export function wild(x: number, z: number) {
  const n = -z
  const d = dry(x, n)
  const bumps = noise2(x / 19 + 5, n / 19) * 0.7
  if (sandy(x, n)) {
    if (d < 0) return Math.max(-11, d * 0.16 - 0.25)
    return Math.min(3, d * 0.075) + bumps * Math.min(1, d / 20)
  }
  if (d < 5) return -10.5 + 13.6 * ease(-5, 5, d)
  const inland = Math.max(0, -150 - x)
  const flat = 3.1 + Math.min(9, inland * 0.05) + bumps * ease(120, 200, -x)
  // The ground dips under the bowl.
  const r = Math.hypot(x - BOWL.x, n - BOWL.n)
  return flat - 4.2 * (1 - ease(24, 47, r))
}

/** Height of the ground beside the road where it is not the road's own. */
const RIGHT: Keys = [
  [70, 3.5],
  [78, 2.6],
  [84, -7],
  [100, -9],
  [104, -9],
]

export const land: Theme['land'] = {
  left: [],
  right: RIGHT,
  hills: (x, z) => wild(x, z),
}

export const spans: Span[] = [
  { s0: 100, s1: 524, body: 'none', aloft: true },
  { s0: 570, s1: BOW, body: 'none', aloft: true },
  { s0: BOW, s1: 784, body: 'none', aloft: true, open: true },
  { s0: 897, s1: LIP + 0.5, body: 'none', aloft: true },
  { s0: LIP + 0.5, s1: 1033, body: 'none', aloft: true, open: true },
]

type V = (p: GpSample, u: number, lane: number) => string

export function look(track: GpTrack): (p: GpSample) => Look {
  const every = (p: GpSample, m: number) => Math.floor(p.s / m) % 2 === 0
  const candy = (p: GpSample) => (every(p, 4) ? CORAL : CREAM)
  const street: Look = {
    kind: MAT.wet,
    paint: (p, u) => {
      // A rainbow to cross on, as on Broadway.
      const lane = Math.min(4, Math.floor((u + 1) * 2.5))
      if (p.s >= 24 && p.s < 30)
        return ['#ff6b6b', '#ffa94d', '#ffe066', '#4fd1a5', '#5aa9f0'][lane]
      return Math.abs(u) < 0.62
        ? pick(['#53607a', '#4f5b74', '#586580'], p.i * 1.7 + u)
        : pick(['#5f6c86', '#5b6781'], p.i * 2.3 + u)
    },
    kerb: (p) => (every(p, 6) ? TURQ : CREAM),
    line: BUTTER,
    shoulder: (p) => pick(PAVING, p.i),
    shoulderKind: MAT.plain,
  }
  const planks: V = (p, u) => {
    const rail = Math.abs(Math.abs(u) - 0.46) < 0.17
    if (rail) return ['#86492a', '#7b4226'][p.i % 2]
    return ['#d2ac7a', '#c7a06e', '#dbb787'][p.i % 3]
  }
  const coaster: Look = {
    kind: MAT.wood,
    paint: planks,
    kerb: (p) => (every(p, 4) ? CORAL : WHITE),
    line: null,
    shoulder: () => WHITE,
  }
  // Jojo's tongue. Watch the groove.
  const tongue: Look = {
    kind: MAT.gloss,
    paint: (p, u) =>
      Math.abs(u) < 0.09
        ? '#c94f6c'
        : Math.abs(u) > 0.62
          ? '#e8718a'
          : ['#f58ba0', '#ef8198'][(p.i >> 1) % 2],
    kerb: () => '#ffffff',
    line: null,
    shoulder: () => '#e8718a',
    glow: 0.14,
  }
  const bowl: Look = {
    ...coaster,
    // A bowling alley: pale maple, a gutter, and arrows to aim by.
    paint: (p, u, lane) => {
      const v = p.s % 24
      if (v < 2 && Math.abs(u) < 0.3) return CORAL
      if (v >= 2 && v < 4 && lane === 2) return '#ffe0a3'
      return [
        ['#b17e4c', '#ba8854'],
        ['#c79a66', '#be905d'],
        ['#d3a874', '#ca9e6a'],
        ['#be905d', '#c79a66'],
        ['#a97648', '#b38052'],
      ][lane][p.i % 2]
    },
    kerb: (p) => (every(p, 6) ? TURQ : WHITE),
    shoulder: () => '#8c5a3a',
  }
  const hops: Look = {
    ...coaster,
    paint: (p, u) => {
      const v = (p.s + Math.abs(u) * 4) % 12
      if (v < 2.2) return '#ff8fb4'
      return ['#dcb47c', '#d0a66d'][p.i % 2]
    },
    kerb: (p) => (every(p, 4) ? '#ff9ec2' : WHITE),
  }
  const deck: Look = {
    kind: MAT.wood,
    paint: (p, u, lane) => {
      // The shuffleboard court.
      if (p.s >= 684 && p.s < 694)
        return (p.i + lane) % 2 ? '#3aa6a0' : '#2f938f'
      return pick(['#c08d57', '#b5824e', '#c99763'], lane * 3.7 + (p.i >> 2))
    },
    kerb: () => WHITE,
    line: null,
    shoulder: () => '#b9875a',
  }
  const sea: Look = {
    kind: MAT.sand,
    paint: (p, u) => pick(BED, p.i * 1.9 + Math.round(u * 6)),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(BED, p.i + side),
    shoulderKind: MAT.sand,
  }
  const wave: Look = {
    // Long bands and no patches: the foam that streams over it does the rest.
    kind: MAT.plain,
    worn: 0,
    flow: true,
    paint: (_p, u) =>
      ['#2cc4c9', '#35cdd0', '#3ed4d5'][
        Math.min(2, Math.floor(Math.abs(u) * 3))
      ],
    kerb: () => null,
    line: null,
    shoulder: () => '#c9fbf4',
    shoulderKind: MAT.plain,
    glow: 0.12,
  }
  const beach: Look = {
    kind: MAT.sand,
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.3) < 0.1
        ? pick(['#c3a26a', '#c9a973'], p.i)
        : pick(['#d6b67e', '#dcbe88', '#cfaf76'], p.i * 1.3 + u * 5),
    kerb: (p) => (every(p, 8) ? '#ffffff' : TURQ),
    line: null,
    shoulder: (p, side) => pick(BEACH, p.i * 3 + side),
    shoulderKind: MAT.sand,
  }
  const boardwalk: Look = {
    kind: MAT.wood,
    paint: (p) => PLANK[p.i % 3],
    kerb: candy,
    line: null,
    shoulder: () => '#a97f58',
  }
  const pinball: Look = {
    kind: MAT.gloss,
    // Lacquer: its blues melt into each other.
    flow: true,
    paint: (p, u, lane) => {
      const v = (p.s - 1128 + Math.abs(u) * 6) % 20
      if (v < 3 && lane !== 0 && lane !== 4) return '#4467d4'
      if (lane === 0 || lane === 4) return every(p, 4) ? '#5a3fa8' : '#4e3796'
      return ['#2f4fb0', '#2a479f'][Math.floor(p.s / 4) % 2]
    },
    kerb: (p) => (every(p, 4) ? CORAL : BUTTER),
    line: null,
    shoulder: () => '#e7ecf4',
    shoulderKind: MAT.metal,
  }
  const at = (key: string) => spanOf(track, key)
  const lift = at('lift')
  const hop = at('hops')
  const ship = at('ship')
  return (p) => {
    const s = p.s
    if (s < lift.s0) return street
    if (s >= 300 && s < 320) return tongue
    if (s < at('bowl').s0) return coaster
    if (s < hop.s0) return bowl
    if (s < ship.s0) return hops
    if (s < SEA0) return deck
    if (s < SEA1 - 6) return sea
    // No road is drawn from the lip to the sand. This keeps the sand off it.
    if (s < 1033) return wave
    if (s < 1118) return beach
    if (s < 1128) return boardwalk
    if (s < 1196) return pinball
    return street
  }
}

/** The ground beside the road, where it is not lawn. */
export function verge(
  p: GpSample,
  side: number,
  foot: number,
  ground: Land,
): Rung[] | null | undefined {
  const s = p.s
  const at = (out: number) => {
    const lat = side * (reach(p, side) + out)
    return ground.height(p.x - p.nx * lat, p.z - p.nz * lat)
  }
  const n = p.i * 4 + side
  if (s < 104 || s >= 1118) {
    const paving = (k: number) => pick(PAVING, n * 1.7 + k)
    if (side > 0 && s > 74 && s < 104)
      return [
        [0, foot, CREAM, MAT.plain],
        [0.3, foot + 0.14, CREAM, MAT.plain],
        [5, foot + 0.14, PLANK[p.i % 3], MAT.wood],
      ]
    return [
      [0, foot, CREAM, MAT.plain],
      [0.3, foot + 0.16, CREAM, MAT.plain],
      [4, foot + 0.16, paving(1), MAT.plain],
      [11, foot + 0.1, paving(2), MAT.plain],
      [16, at(16) - 0.5, paving(3), MAT.plain],
    ]
  }
  if (s >= SEA0 && s < SEA1) {
    // Open sea bed that rises to a low reef, then falls away into the blue.
    const lump = noise2(p.s / 7, side * 9) * 3.4
    const stone = pick(REEF, n)
    const top = Math.min(foot + 0.6 + lump, -0.8)
    return [
      [0, foot - 0.1, pick(BED, n), MAT.sand],
      [2.4, foot + 0.2, pick(BED, n + 1), MAT.sand],
      [4.6 + hash(n) * 1.4, top, stone, MAT.rock],
      [8 + hash(n + 5) * 2, top - 0.4, pick(REEF, n + 2), MAT.rock],
      [13, foot - 1.4, pick(BED, n + 3), MAT.sand],
      [22, Math.min(foot - 2.4, at(22)), pick(BED, n + 4), MAT.sand],
    ]
  }
  if (s >= 1033 && s < 1118)
    return [
      [0, foot, pick(BEACH, n), MAT.sand],
      [3, foot + 0.25, pick(BEACH, n + 1), MAT.sand],
      [8, at(8) + 0.12, pick(BEACH, n + 2), MAT.sand],
      [15, at(15) - 0.6, pick(BEACH, n + 3), MAT.sand],
    ]
  return undefined
}

const glossy = (color: string, cap: string): Rail => ({
  kind: MAT.gloss,
  beams: [
    { y0: 0.16, y1: 0.78, thick: 0.2, color },
    { y0: 0.78, y1: 0.92, thick: 0.34, color: cap },
  ],
  far: [{ y0: 0.16, y1: 0.92, thick: 0.24, color }],
})
const STREET = [
  glossy(TURQ, CREAM),
  glossy(CORAL, CREAM),
  glossy(BUTTER, WHITE),
]
/** The lattice hand rail of the coaster. */
const picket: Rail = {
  kind: MAT.wood,
  beams: [
    { y0: 1, y1: 1.16, thick: 0.22, color: CORAL },
    { y0: 0.42, y1: 0.54, thick: 0.1, color: WHITE },
  ],
  post: { color: WHITE, wide: 0.2, high: 1.3, y: 0.5 },
  far: [{ y0: 0.5, y1: 1.16, thick: 0.14, color: CORAL }],
}
/** Carrots, side by side. */
const carrots: Rail = {
  kind: MAT.wood,
  beams: [
    { y0: 0.86, y1: 1, thick: 0.18, color: '#6fbf5a' },
    { y0: 0.4, y1: 0.5, thick: 0.1, color: WHITE },
  ],
  post: { color: '#ff8a3c', wide: 0.42, high: 1.05, y: 0.5 },
  far: [{ y0: 0.4, y1: 1, thick: 0.16, color: '#ff8a3c' }],
}
const ship: Rail = {
  beams: [
    { y0: 1.02, y1: 1.16, thick: 0.2, color: '#a86a3c' },
    { y0: 0.7, y1: 0.76, thick: 0.06, color: WHITE },
    { y0: 0.38, y1: 0.44, thick: 0.06, color: WHITE },
  ],
  post: { color: WHITE, wide: 0.12, high: 1.2, y: 0.5 },
  far: [{ y0: 0.66, y1: 1.16, thick: 0.1, color: '#d9b48e' }],
}
/** The red rubber round a pinball table. */
const rubber: Rail = {
  kind: MAT.gloss,
  beams: [
    { y0: 0, y1: 0.5, thick: 0.34, color: '#eef2f7' },
    { y0: 0.5, y1: 0.92, thick: 0.5, color: '#ff3f6e' },
  ],
  far: [{ y0: 0.1, y1: 0.92, thick: 0.4, color: '#ff3f6e' }],
}
const posts: Rail = {
  kind: MAT.wood,
  beams: [{ y0: 0.55, y1: 0.68, thick: 0.12, color: '#f6ead0' }],
  post: { color: '#b98a5e', wide: 0.26, high: 1.2, y: 0.4 },
  far: [{ y0: 0.5, y1: 0.7, thick: 0.14, color: '#e6cfa4' }],
}

export function rail(p: GpSample, side: number, i: number, bend: boolean) {
  const s = p.s
  if (s < 98 || s >= 1196) {
    // Shoppers need a gap in front of the drive-through.
    if (side < 0 && s > 33 && s < 72) return null
    return STREET[Math.floor(i / 6) % 3]
  }
  if (s < 524) {
    // The high track has open edges.
    if (side < 0 && s >= 240 && s < 342) return null
    return bend ? RAILS.arrows(i) : picket
  }
  if (s < 630) return carrots
  if (s < BOW) return ship
  if (s < 1035) return null
  if (s < 1118) return posts
  return rubber
}

/** Colours of open ground. */
export const ground: Theme['ground'] = (x, z, near) => {
  const n = -z
  const { y, seed, steep } = near
  if (y < 0.5) return { color: pick(BED, seed), kind: MAT.sand }
  if (sandy(x, n) || (n < 16 && x < -16))
    return { color: pick(BEACH, seed), kind: MAT.sand }
  if (n > 280 || (x > 9 && n > 60))
    return { color: pick(['#b9b4ae', '#aca79f'], seed), kind: MAT.plain }
  if (x > -26 && x < 40 && n < 84)
    return { color: pick(PAVING, seed), kind: MAT.plain }
  if (Math.hypot(x - BOWL.x, n - BOWL.n) < 40)
    return { color: pick(BEACH, seed), kind: MAT.sand }
  if (steep) return { color: pick(REEF, seed), kind: MAT.rock }
  return { color: pick(LAWN, seed), kind: MAT.leaf }
}

export const tones: Theme['tones'] = {
  grass: LAWN,
  woods: LAWN,
  rock: REEF,
  cliff: REEF,
}
