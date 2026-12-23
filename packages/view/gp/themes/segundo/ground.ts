// The lie of the land: an airfield on a bluff, dunes below it, then the bay.
import { SEGUNDO } from '../../../../gp/courses/segundo'
import type { Keys } from '../../../../gp/courses/kit'
import type { GpSample, GpTrack } from '../../../../gp/types'
import { pick } from '../../course'
import type { Land } from '../../land'
import { reach } from '../../land'
import { clamp, ease, KIND, noise2 } from '../../mesh'
import { RAILS } from '../../rails'
import type { Look, Rail, Rung, Theme } from '../../theme'
import { C } from './draw'

/** Height of the airfield and of the terminal's roof. */
export const FIELD = 19.6
/** Height of the apron below Gate 7. */
export const APRON = 7.25
const TOWN = 12.7

export const SAND = ['#ecd9ab', '#e6d09c', '#f0dfb6', '#e2ca94']
const WETSAND = ['#cdb282', '#c4a878', '#d2b98c']
const SCRUB = ['#a9b56a', '#98a85c', '#b7bd78', '#8d9f58']
export const LAWN = ['#7fb04f', '#72a548', '#8bba58', '#6b9c44']
const DRY = ['#b9b56c', '#adab62', '#c2bb77', '#a3a65c']
export const SLAB = ['#b9bdbd', '#b3b8b9', '#bfc3c2']
const BED = ['#e6d6a4', '#dccc9a', '#eee0b4', '#d2c594']
const BLUFF = ['#d6b27a', '#c9a36b', '#dfbd87']

/** The waterline. Land lies to the left of its course. */
const COAST: readonly (readonly [number, number])[] = [
  [-350, -420],
  [-326, -210],
  [-314, -116],
  [-303, -74],
  [-274, -48],
  [-254, -10],
  [-240, 30],
  [-224, 66],
  [-213, 86],
  [-206, 108],
  [-180, 119],
  [-120, 121],
  [-60, 124],
  [20, 138],
  [70, 200],
  [110, 420],
]

/** Metres inland from the waterline; negative at sea. */
export function inland(x: number, z: number) {
  let best = Infinity
  let sign = 1
  for (let i = 0; i + 1 < COAST.length; i++) {
    const [ax, az] = COAST[i]
    const [bx, bz] = COAST[i + 1]
    const dx = bx - ax
    const dz = bz - az
    const u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1)
    const ex = x - ax - dx * u
    const ez = z - az - dz * u
    const d = Math.hypot(ex, ez)
    if (d >= best) continue
    best = d
    sign = dx * ez - dz * ex < 0 ? 1 : -1
  }
  return best * sign
}

/** The coast at one z, west of the runway. */
export function shoreAt(z: number) {
  for (let i = 0; i < 8; i++) {
    const [ax, az] = COAST[i]
    const [bx, bz] = COAST[i + 1]
    if (z >= az && z <= bz) return ax + ((bx - ax) * (z - az)) / (bz - az)
  }
  return z < COAST[0][1] ? COAST[0][0] : -213
}

/** Is this on the airfield? 1 in the middle, 0 off it. */
export const onField = (x: number, z: number) =>
  ease(-204, -190, x) * (1 - ease(66, 80, x)) * (1 - ease(-119, -107, z))

/** Is this on the low apron east of the terminal? */
export const onApron = (x: number, z: number) =>
  ease(68, 82, x) * (1 - ease(-119, -104, z))

function hills(x: number, z: number, out: number) {
  const l = inland(x, z)
  if (l < 0) return Math.max(-9.4, l * 0.32) + noise2(x / 14, z / 14) * 0.7
  const roll = noise2(x / 34 + 3, z / 34) * 5 + noise2(x / 12, z / 12) * 1.3
  let h = l * 0.05 + ease(14, 60, l) * (1.6 + roll)
  h += (TOWN - h) * ease(-130, -58, x) * ease(10, 40, l)
  h += (FIELD - 1.6 - h) * onField(x, z)
  h += (APRON - 1.6 - h) * onApron(x, z)
  // Low hills beyond the fence keep the edge of the world out of sight.
  const rise = Math.max(0, out - 46) * 0.16
  return h + (l > 40 ? Math.min(26, rise) * (0.5 + noise2(x / 50, z / 50)) : 0)
}

const { hall, runway, lip, dunes } = SEGUNDO

/** Ground just outside the road where it is not level with it. */
const SHARED: Keys = [
  [104, 12.4],
  [108.5, 13],
  // Wild ground stays below the paving that is laid over it.
  [110, FIELD - 2.6],
  [262, FIELD - 2.6],
  [264, APRON - 2.6],
  [300, APRON - 2.6],
  [384, APRON - 2.6],
  [386, FIELD - 2.4],
  [lip, FIELD - 2.4],
  [lip + 3, FIELD - 2.6],
]
const LEFT: Keys = [
  ...SHARED,
  [664, 12],
  [dunes, 8],
  [712, 7.6],
  [736, 9],
  [764, 7],
  [786, 4.6],
  [800, 1.2],
  [812, -3],
  [830, -6.4],
  [900, -6.8],
  [960, -7],
  [990, -5.4],
  [1006, -2.4],
  [1022, 1.1],
  [1066, 1.5],
  [1110, 3],
  [1150, 8.4],
  [1192, 12.6],
  [1216, 12.5],
  [1232, 12],
]
const RIGHT: Keys = [
  ...SHARED,
  [664, 11],
  [dunes, 6.6],
  [712, 4.6],
  [736, 4.4],
  [764, 1.6],
  [782, 0.2],
  [796, -2.4],
  [814, -6.6],
  [840, -8.8],
  [900, -7.8],
  [960, -8.6],
  [990, -6.4],
  [1006, -3.4],
  [1022, 0.4],
  [1066, 0.8],
  [1110, 1.2],
  [1150, 3.2],
  [1192, 8.6],
  [1216, 11],
  [1232, 12],
]

export const land: Theme['land'] = { left: LEFT, right: RIGHT, hills }

export const ground: NonNullable<Theme['ground']> = (x, z, near) => {
  const { seed, y } = near
  const l = inland(x, z)
  if (y < -0.4) return { color: pick(BED, seed), kind: KIND.sand }
  if (l < 9) return { color: pick(WETSAND, seed), kind: KIND.sand }
  if (onApron(x, z) > 0.5 && x < 230 && z > -290)
    return { color: pick(SLAB, seed), kind: KIND.road }
  if (onField(x, z) > 0.4) {
    // Concrete round the terminal, dry grass between the runways.
    if (x > -58 && z > -236) return { color: pick(SLAB, seed), kind: KIND.road }
    if (near.steep) return { color: pick(BLUFF, seed), kind: KIND.rock }
    return { color: pick(DRY, seed), kind: KIND.leaf }
  }
  if (near.steep) return { color: pick(BLUFF, seed), kind: KIND.rock }
  if (x > -96 && l > 44) return { color: pick(LAWN, seed), kind: KIND.leaf }
  if (l < 44 && noise2(x / 9, z / 9) < 0.78)
    return { color: pick(SAND, seed), kind: KIND.sand }
  return noise2(x / 13 + 5, z / 13) > 0.52
    ? { color: pick(SCRUB, seed), kind: KIND.leaf }
    : { color: pick(SAND, seed), kind: KIND.sand }
}

const BLACK = '#262b34'
const hazardTape = (p: GpSample, u: number) =>
  (p.s + Math.abs(u) * 5) % 8 < 3.6 ? C.yellow : BLACK

export function look(_track: GpTrack): (p: GpSample) => Look {
  const every = (p: GpSample, m: number) => Math.floor(p.s / m) % 2 === 0
  const street: Look = {
    kind: KIND.road,
    paint: (p, u) => {
      // A zebra crossing in the middle of town.
      if (p.s >= 30 && p.s < 34) return '#f2eee2'
      return Math.abs(u) < 0.42
        ? pick(['#5d6470', '#59606c'], p.i * 1.7 + u)
        : pick(['#69707b', '#646b77'], p.i * 2.3 + u)
    },
    kerb: (p) => (every(p, 4) && Math.abs(p.bank) > 0.03 ? C.orange : C.cream),
    line: '#ffe08a',
    shoulder: (p) => (p.i % 2 ? '#d6cdbb' : '#cfc5b2'),
    shoulderKind: KIND.plain,
  }
  const hatch: Look = {
    ...street,
    paint: hazardTape,
    kerb: () => C.orange,
    line: null,
  }
  const tiles: Look = {
    glow: 0.3,
    worn: 0.2,
    // Polished every night, so that it mirrors the lamps.
    kind: KIND.room,
    paint: (p, _u, k) =>
      (Math.floor(p.i / 2) + k) % 2 ? '#fff0d6' : '#a9dcd6',
    kerb: () => null,
    line: null,
    shoulder: () => C.teal,
    shoulderKind: KIND.plain,
  }
  const claim: Look = {
    ...tiles,
    glow: 0.26,
    // Moving rubber on the left of the carousel, tiles on the right.
    paint: (p, u, k) => {
      if (u > -0.2) return tiles.paint(p, u, k)
      return (p.s + Math.abs(u + 0.62) * 9) % 8 < 1.6 ? C.yellow : '#39404b'
    },
  }
  const chute: Look = {
    ...tiles,
    glow: 0.26,
    paint: (p) => (p.i % 2 ? '#aeb9c4' : '#98a5b2'),
    shoulder: (p) => (every(p, 4) ? C.yellow : BLACK),
  }
  const apron: Look = {
    kind: KIND.road,
    paint: (p, u) =>
      Math.abs(u) < 0.2 && p.s > 264
        ? C.yellow
        : pick(['#a9aeb0', '#a3a9ac', '#afb4b5'], p.i * 1.3 + u * 4),
    kerb: () => null,
    line: null,
    shoulder: (p) => (every(p, 4) ? C.yellow : BLACK),
    shoulderKind: KIND.plain,
  }
  const ramp: Look = {
    kind: KIND.plain,
    paint: (p, u) => {
      const v = (p.s + Math.abs(u) * 6) % 16
      if (v < 3) return C.yellow
      return p.i % 2 ? '#1c8f8b' : '#1a8682'
    },
    kerb: () => C.cream,
    line: null,
    shoulder: () => C.orange,
    shoulderKind: KIND.plain,
  }
  const carpet: Look = {
    kind: KIND.room,
    worn: 0.2,
    glow: 0.26,
    // The carpet that every airline had in 1974. Its diamonds are in jumbo.ts.
    paint: (_p, u) =>
      Math.abs(u) > 0.8 ? '#ff9a3d' : Math.abs(u) > 0.3 ? '#a83f33' : '#7c2f3b',
    kerb: () => null,
    line: null,
    shoulder: () => '#5b2433',
    shoulderKind: KIND.plain,
  }
  const slide: Look = {
    ...carpet,
    paint: (p, _u, k) =>
      k === 0 || k === 4 ? '#ff9a2e' : p.i % 2 ? '#ffd23f' : '#ffc42e',
    shoulder: () => '#ff7a2f',
  }
  const tarmac: Look = {
    kind: KIND.road,
    paint: (p, u) =>
      Math.abs(u) < 0.42
        ? pick(['#454c57', '#414853', '#484f5a'], p.i * 1.1 + u)
        : pick(['#4f5661', '#4b525d'], p.i * 1.9 + u),
    kerb: () => '#f4f1e6',
    line: null,
    shoulder: (p) => (every(p, 4) ? C.yellow : BLACK),
    shoulderKind: KIND.plain,
  }
  const jump: Look = {
    ...tarmac,
    paint: hazardTape,
    kerb: (p) => (every(p, 4) ? C.red : C.white),
  }
  const sand: Look = {
    kind: KIND.sand,
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.4) < 0.12
        ? '#d2b67e'
        : pick(SAND, p.i * 1.3 + u * 5),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(SAND, p.i * 3 + side),
    shoulderKind: KIND.sand,
  }
  const bed: Look = {
    ...sand,
    worn: 0,
    paint: (p, u) => pick(BED, p.i * 1.9 + Math.round(u * 6)),
    shoulder: (p, side) => pick(BED, p.i + side),
  }
  const beach: Look = {
    ...sand,
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.42) < 0.1
        ? '#c9a96f'
        : pick(['#dcc186', '#d6ba7e', '#e0c78f'], p.i * 1.3 + u * 5),
  }
  const leap: Look = {
    ...beach,
    kind: KIND.plain,
    worn: 0.3,
    paint: hazardTape,
  }
  // A boardwalk climbs the bluff: planks, with a wave painted down each side.
  const strand: Look = {
    kind: KIND.wood,
    worn: 0.6,
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.46) < 0.1
        ? pick(['#2fb0a8', '#38bdb4'], p.i * 1.7)
        : Math.abs(u) > 0.7
          ? pick(['#f0d9ae', '#e8cfa0'], p.i * 2.3)
          : pick(['#c98f56', '#bd8450', '#d39b62', '#c4884f'], p.i * 1.7),
    kerb: (p) => (every(p, 4) ? C.orange : C.cream),
    line: null,
    shoulder: (p) => pick(['#b57c49', '#c08853'], p.i * 1.7),
    shoulderKind: KIND.wood,
  }
  return (p) => {
    const s = p.s
    if (s < 90) return street
    if (s < 100) return hatch
    if (s < SEGUNDO.carousel[0] - 2) return tiles
    if (s < 232) return claim
    if (s < 252) return chute
    if (s < 300) return apron
    if (s < SEGUNDO.tail) return ramp
    if (s < SEGUNDO.nose) return carpet
    if (s < runway) return slide
    if (s < 630) return tarmac
    if (s < lip + 4) return jump
    if (s < SEGUNDO.water[0] + 4) return sand
    if (s < SEGUNDO.water[1]) return bed
    if (s >= 1044 && s < 1057) return leap
    if (s < SEGUNDO.bluff + 2) return beach
    if (s < 1200) return strand
    return street
  }
}

const wallTone = (p: GpSample) => (p.i % 4 < 2 ? '#e9e4d6' : '#e1dccd')

/** The sides of the road, from its edge outward. */
export function verge(
  p: GpSample,
  side: number,
  foot: number,
  land: Land,
): Rung[] | null | undefined {
  const s = p.s
  const lat = side * reach(p, side)
  const at = (out: number) =>
    land.height(
      p.x - p.nx * (lat + side * out),
      p.z - p.nz * (lat + side * out),
    )
  if (s >= hall[0] + 1 && s < hall[1]) {
    // Walls of the hall, up to the airfield on its roof.
    return [
      [0, foot - 0.3, C.teal, KIND.plain],
      [0.02, foot + 0.9, C.teal, KIND.plain],
      [0.04, foot + 1.25, C.orange, KIND.plain],
      [0.06, FIELD - 0.4, wallTone(p), KIND.plain],
    ]
  }
  if (s < 104 || s >= 1246) {
    // Pavement, then a lawn.
    const walk = p.i % 4 < 2 ? '#d9d1c0' : '#d1c8b6'
    return [
      [0, foot - 0.02, walk, KIND.plain],
      [4.4, foot + 0.06, walk, KIND.plain],
      [5, foot - 0.12, pick(LAWN, p.i * 3 + side), KIND.leaf],
      [9, at(9) + 0.1, pick(LAWN, p.i * 5 + side), KIND.leaf],
      [16, at(16) - 0.7, pick(LAWN, p.i * 7 + side), KIND.leaf],
    ]
  }
  if (s < 300) {
    const tone = pick(SLAB, p.i * 3 + side)
    return [
      [0, foot - 0.02, tone, KIND.road],
      [4, APRON - 0.1, tone, KIND.road],
    ]
  }
  if (s >= runway && s < lip) {
    const dark = pick(['#535a64', '#4f565f'], p.i * 3 + side)
    const drop = foot - FIELD
    // The ski jump stands on striped sides.
    const tape = p.i % 4 < 2 ? C.yellow : BLACK
    return [
      [0, foot - 0.02, drop > 0.8 ? tape : dark, KIND.plain],
      [drop > 0.8 ? 0.06 : 1, FIELD + 0.14, dark, KIND.road],
      [17, FIELD + 0.12, dark, KIND.road],
      [17.6, FIELD + 0.1, C.white, KIND.plain],
      [24, FIELD + 0.02, pick(DRY, p.i * 3), KIND.leaf],
      [34, at(34) - 0.6, pick(DRY, p.i * 5), KIND.leaf],
    ]
  }
  if (s < lip) return null
  // Sand everywhere from the lip to the bluff, and rock where it is steep.
  const bank = land.bank(p, side)
  const climb = bank - foot
  const wet = foot < -0.6
  const tones = wet ? BED : SAND
  const tone = (k: number) => pick(tones, p.i * 1.7 + side * 3 + k * 5.3)
  const kind = KIND.sand
  const lawn = s > 1116
  const green = (k: number) =>
    lawn ? pick(SCRUB, p.i * 1.3 + side * 5 + k * 3.7) : tone(k)
  const leaf = lawn ? KIND.leaf : kind
  if (Math.abs(climb) > 1) {
    const run = 1.2 + Math.abs(climb) * (climb > 0 ? 1.7 : 1.4)
    const steep = Math.abs(climb) > 4 && !wet
    const face = steep ? pick(BLUFF, p.i * 1.9 + side) : tone(2)
    return [
      [0, foot - 0.02, tone(0), kind],
      [1, foot + climb * 0.06, tone(1), kind],
      [run * 0.55, foot + climb * 0.56, face, steep ? KIND.rock : kind],
      [run, foot + climb * 0.96, face, steep ? KIND.rock : leaf],
      [run + 5, at(run + 5) + 0.14, green(3), leaf],
      [run + 12, at(run + 12) - 0.7, green(4), leaf],
    ]
  }
  return [
    [0, foot - 0.02, tone(0), kind],
    [2, foot + climb * 0.4 - 0.02, tone(1), kind],
    [7, at(7) + 0.12, green(2), leaf],
    [14, at(14) - 0.7, green(3), leaf],
  ]
}

const JERSEY = [RAILS.block(C.yellow, BLACK), RAILS.block(BLACK, C.yellow)]
const GLASS: Rail = {
  beams: [
    { y0: 0.1, y1: 0.95, thick: 0.08, color: '#8fd6dc' },
    { y0: 0.95, y1: 1.12, thick: 0.26, color: C.cream },
  ],
  far: [{ y0: 0.1, y1: 1.12, thick: 0.14, color: '#a7dfe2' }],
  post: { color: C.orange, wide: 0.2, high: 1.3, y: 0.5, out: 0.16 },
}
const LAMPS: Rail = {
  beams: [{ y0: 0, y1: 0.42, thick: 0.5, color: '#f4f1e6' }],
  far: [{ y0: 0, y1: 0.42, thick: 0.4, color: '#f4f1e6' }],
}
const ROPE: Rail = {
  kind: KIND.wood,
  beams: [
    { y0: 0.72, y1: 0.8, thick: 0.08, color: '#e7d3a4' },
    { y0: 0.36, y1: 0.44, thick: 0.08, color: '#e7d3a4' },
  ],
  post: { color: '#a5794c', wide: 0.24, high: 1.4, y: 0.4 },
  far: [{ y0: 0.36, y1: 0.8, thick: 0.08, color: '#d9c08e' }],
}
const PLANTERS = [
  RAILS.block('#f3eee0', C.teal, 0.8),
  RAILS.block('#f3eee0', C.orange, 0.8),
]
const FINE = RAILS.tube('#fffaf0', '#dfe5e8')

export function rail(
  p: GpSample,
  _side: number,
  i: number,
  bend: boolean,
): Rail | null {
  const s = p.s
  if (s >= 104 && s < 262) return null
  if (s >= SEGUNDO.tail && s < runway) return null
  if (s >= lip - 2 && s < SEGUNDO.water[1] + 4) return null
  if (s >= 262 && s < 300) return JERSEY[(i >> 1) % 2]
  if (s >= 300 && s < SEGUNDO.tail) return GLASS
  if (s >= runway && s < lip) return LAMPS
  if (s < 1122 && s > 1000) return ROPE
  if (bend && s > 1190) return RAILS.arrows(i)
  if (s > 1120 && s < 1246) return FINE
  if (s >= 1270 || s < 10) return RAILS.party(i)
  return PLANTERS[(i >> 2) % 2]
}

export const spans: Theme['spans'] = [
  // The boarding ramp, from the apron round to the tail of the jumbo.
  {
    s0: 300,
    s1: SEGUNDO.tail,
    v0: 300,
    v1: SEGUNDO.tail,
    body: 'none',
    aloft: true,
  },
  // The aisle and the slide out of the nose.
  { s0: SEGUNDO.tail, s1: runway, body: 'none', aloft: true },
]
