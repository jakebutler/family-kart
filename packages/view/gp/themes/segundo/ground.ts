// The lie of the land: a town and an airfield on a bluff, dunes below it, and
// the ocean all round to the west and the south. The station hangs far above.
import * as T from 'three'
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import type { Keys } from '../../../../gp/courses/kit'
import type { GpSample, GpTrack } from '../../../../gp/types'
import { pick } from '../../course'
import type { Land } from '../../land'
import { reach } from '../../land'
import { clamp, ease, KIND, noise2 } from '../../mesh'
import { RAILS } from '../../rails'
import type { Look, Rail, Rung, Theme } from '../../theme'
import { C } from './draw'

/** Height of the airfield, and of the paving round the terminal. */
export const FIELD = 13.3
const TOWN = 12.7

export const SAND = ['#ecd9ab', '#e6d09c', '#f0dfb6', '#e2ca94']
const SCRUB = ['#a9b56a', '#98a85c', '#b7bd78', '#8d9f58']
const DRY = ['#b9b56c', '#adab62', '#c2bb77', '#a3a65c']
export const LAWN = ['#7fb04f', '#72a548', '#8bba58', '#6b9c44']
export const SLAB = ['#b9bdbd', '#b3b8b9', '#bfc3c2']
export const BED = ['#8fb7a4', '#86ae9c', '#98bfa9']
const BLUFF = ['#d6b27a', '#c9a36b', '#dfbd87']

/** The waterline. Land lies to the left of its course. */
const COAST: readonly (readonly [number, number])[] = [
  [-480, -1400],
  [-352, -460],
  [-330, -260],
  [-316, -140],
  [-306, -74],
  [-292, -40],
  [-272, -4],
  [-250, 34],
  [-226, 72],
  [-206, 100],
  [-180, 112],
  [-110, 114],
  [-40, 117],
  [24, 130],
  [76, 200],
  [116, 430],
  [300, 1400],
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

/** Is this on the airfield? 1 in the middle, 0 off it. */
export const onField = (x: number, z: number) =>
  ease(-296, -280, x) * (1 - ease(140, 154, x)) * (1 - ease(-34, -20, z))

function hills(x: number, z: number, out: number) {
  const l = inland(x, z)
  if (l < 0) return Math.max(-9.4, l * 0.32) + noise2(x / 14, z / 14) * 0.7
  const roll = noise2(x / 34 + 3, z / 34) * 5 + noise2(x / 12, z / 12) * 1.3
  let h = l * 0.05 + ease(14, 60, l) * (1.6 + roll)
  h += (TOWN - h) * ease(-130, -58, x) * ease(16, 46, l)
  h += (FIELD - 1.6 - h) * onField(x, z)
  // Low hills beyond the fence keep the edge of the world out of sight.
  const rise = Math.max(0, out - 60) * 0.16 * (1 - onField(x, z))
  return h + (l > 40 ? Math.min(26, rise) * (0.5 + noise2(x / 50, z / 50)) : 0)
}

/** Ground just outside the road where it is not level with it. */
const SHARED: Keys = [
  [S.hall - 2, 12.3],
  // Wild ground stays below the paving that is laid over it.
  [S.hall + 2, FIELD - 2.6],
  [S.nose + 2, FIELD - 2.6],
  [S.lip, FIELD - 2.6],
  [S.lip + 10, -6],
  [S.lip + 24, -8],
  [S.down - 40, -8],
]
const LEFT: Keys = [
  ...SHARED,
  [S.down - 16, 1.4],
  [S.down, 3],
  [S.down + 34, 5.6],
  [S.beach, 5],
  [S.beach + 34, 9.4],
  [S.dunes, 11.4],
  [S.lap, 12.3],
]
const RIGHT: Keys = [
  ...SHARED,
  [S.down - 16, 0.4],
  [S.down, 1.8],
  [S.down + 34, 1.6],
  [S.beach, 2],
  [S.beach + 34, 3.4],
  [S.dunes, 8.6],
  [S.lap, 12.3],
]

export const land: Theme['land'] = { left: LEFT, right: RIGHT, hills }

export const ground: NonNullable<Theme['ground']> = (x, z, near) => {
  const own = soil(x, z, near)
  // What lies far below the station belongs to the town. A corner of the same
  // triangle may be nearer to the station, so the others say where they are.
  const { s } = near
  const above = s > CLOUDS.up - 40 && s < CLOUDS.down + 40
  return { ...own, s: !above ? s : s < S.lab ? S.runway - 20 : S.down + 20 }
}

/**
 * How much grows on open ground: 0 on bare sand, 1 on a lawn. Both this and its
 * colours change so slowly that no edge of a triangle ever shows.
 */
function growth(x: number, z: number) {
  const l = inland(x, z) + (noise2(x / 26 + 9, z / 26) - 0.5) * 16
  const wild =
    ease(0.36, 0.7, noise2(x / 21 + 5, z / 21)) * ease(34, 62, l) * 0.62
  const field = ease(0.2, 0.6, onField(x, z)) * ease(30, 54, l) * 0.8
  const town = ease(-122, -84, x) * ease(34, 56, l)
  return Math.max(wild, field, town)
}

const [BARE, DUNE, STRAW, SCRUBBY, LUSH, DEEP, DAMP, FLOOR, KELP] = [
  '#ecd9ab',
  '#e0c890',
  '#c6bd80',
  '#8f9c55',
  '#7fae4c',
  '#5d8f40',
  '#c9ae7d',
  '#8fb7a4',
  '#2f6a63',
].map((o) => new T.Color(o))

/** The colour of a corner of open ground. */
export function tone(x: number, z: number, lawn: boolean) {
  const l = inland(x, z)
  const slow = noise2(x / 30 + 3, z / 30)
  const c = BARE.clone().lerp(DUNE, noise2(x / 15, z / 15))
  c.lerp(DAMP, 1 - ease(5, 19, l)).lerp(FLOOR, 1 - ease(-5, 3, l))
  // Kelp and rocks make the bed of the bay dark in places.
  if (l < 0)
    return c.lerp(
      KELP,
      ease(-4, -16, l) * ease(0.42, 0.72, noise2(x / 19 + 7, z / 19)) * 0.85,
    )
  const g = growth(x, z)
  const green = LUSH.clone()
    .lerp(DEEP, ease(0.45, 0.9, slow))
    .lerp(SCRUBBY, 1 - ease(-122, -84, x) * ease(0.1, 0.4, slow))
  c.lerp(STRAW, ease(0.05, 0.4, g)).lerp(green, ease(0.3, 0.75, g))
  // Grass is drawn darker than its paint. Where there is only a little of it on
  // the sand it gets the same by hand.
  return lawn ? c : c.multiplyScalar(1 - 0.34 * ease(0.3, 0.62, g))
}
const onSand = (x: number, z: number) => tone(x, z, false)
const onLawn = (x: number, z: number) => tone(x, z, true)

/** What a stretch of open ground is made of. */
export const cover = (x: number, z: number) =>
  growth(x, z) > 0.62
    ? { color: LAWN[0], kind: KIND.lawn, tone: onLawn }
    : { color: SAND[0], kind: KIND.sand, tone: onSand }

type Near = Parameters<NonNullable<Theme['ground']>>[2]
const soil = (x: number, z: number, near: Near) => {
  const { seed } = near
  if (onField(x, z) > 0.4 && x > -106 && z > -232 && inland(x, z) > 9)
    // Concrete round the terminal, dry grass between the runways.
    return { color: pick(SLAB, seed), kind: KIND.concrete }
  if (near.steep && near.y > -0.4)
    return { color: pick(BLUFF, seed), kind: KIND.rock }
  return cover(x, z)
}

export const BLACK = '#262b34'
const every = (p: GpSample, m: number) => Math.floor(p.s / m) % 2 === 0
const chevrons = (p: GpSample, u: number) =>
  (p.s + Math.abs(u) * 5) % 8 < 3.6 ? C.yellow : BLACK

const HULL = ['#8f9cb1', '#8391a7', '#9aa7ba', '#7b899f']

export function look(_track: GpTrack): (p: GpSample) => Look {
  const street: Look = {
    kind: KIND.road,
    paint: (p, u) => {
      // A zebra crossing in the middle of town.
      if (p.s >= 24 && p.s < 28) return '#f2eee2'
      return Math.abs(u) < 0.42
        ? pick(['#5d6470', '#59606c'], p.i * 1.7 + u)
        : pick(['#69707b', '#646b77'], p.i * 2.3 + u)
    },
    kerb: (p) => (every(p, 4) && Math.abs(p.bank) > 0.03 ? C.orange : C.cream),
    line: '#ffe08a',
    shoulder: (p) => (p.i % 2 ? '#d6cdbb' : '#cfc5b2'),
    shoulderKind: KIND.concrete,
  }
  const hall: Look = {
    glow: 0.05,
    worn: 0.15,
    // Polished every night, so that it mirrors the lamps.
    kind: KIND.tile,
    paint: (p, _u, k) =>
      (Math.floor(p.i / 2) + k) % 2 ? '#f3e7d2' : '#a9d4cf',
    kerb: () => null,
    line: null,
    shoulder: () => C.teal,
    shoulderKind: KIND.plain,
  }
  const scan: Look = {
    ...hall,
    glow: 0,
    worn: 0.5,
    kind: KIND.rubber,
    // A belt of slats, with arrows that say where bags are to go.
    paint: (p, u, k) =>
      k === 0 || k === 4
        ? every(p, 2)
          ? '#7d8a99'
          : '#5b6675'
        : (p.s + Math.abs(u) * 6) % 8 < 2
          ? '#1fb4dc'
          : every(p, 2)
            ? '#1f252e'
            : '#3a4350',
    shoulder: (p) => (every(p, 4) ? C.yellow : BLACK),
  }
  const claim: Look = {
    ...hall,
    // Two belts with a walkway of tiles between them.
    kind: KIND.tile,
    paint: (p, u, k) => {
      const lat = Math.abs(u * p.leftW)
      if (lat > 4.1) return '#2b313b'
      if (lat > 3.2) return '#c9d0d6'
      return (Math.floor(p.i / 2) + k) % 2 ? '#f3e7d2' : '#efbf8d'
    },
    shoulder: () => C.steel,
  }
  const gate: Look = {
    ...hall,
    glow: 0.04,
    worn: 0.2,
    kind: KIND.carpet,
    paint: (p, u) =>
      Math.abs(u) > 0.82
        ? C.teal
        : (p.s + Math.abs(u) * 7) % 12 < 2.6
          ? C.yellow
          : pick(['#23486b', '#274d72'], p.i),
    shoulder: () => C.steel,
  }
  const carpet: Look = {
    kind: KIND.carpet,
    worn: 0.2,
    glow: 0.06,
    // The carpet that every airline had in 1974.
    paint: (p, u) => {
      const v = Math.abs(((p.s + Math.abs(u) * 9) % 8) - 4)
      return v < 0.9
        ? '#ff9a3d'
        : v < 1.9
          ? '#c4502f'
          : v < 3
            ? '#8d3040'
            : '#6b2638'
    },
    kerb: () => null,
    line: null,
    shoulder: () => '#5b2433',
    shoulderKind: KIND.plain,
  }
  const slide: Look = {
    ...carpet,
    glow: 0,
    kind: KIND.gloss,
    paint: (p, u) =>
      Math.abs(u) > 0.62 ? '#ff9a2e' : p.i % 2 ? '#ffd23f' : '#ffc42e',
    shoulder: () => '#ff7a2f',
  }
  const tarmac: Look = {
    kind: KIND.road,
    worn: 1,
    paint: (p, u) =>
      Math.abs(u) < 0.42
        ? pick(['#454c57', '#414853', '#484f5a'], p.i * 1.1 + u)
        : pick(['#4f5661', '#4b525d'], p.i * 1.9 + u),
    kerb: () => '#f4f1e6',
    line: null,
    shoulder: (p) => (every(p, 4) ? '#565d68' : '#505762'),
    shoulderKind: KIND.road,
  }
  const jump: Look = {
    ...tarmac,
    kind: KIND.steel,
    worn: 0.5,
    paint: (p, u) =>
      Math.abs(u) > 0.7
        ? every(p, 4)
          ? C.red
          : C.white
        : chevrons(p, u) === BLACK
          ? pick(['#5b6470', '#545d69'], p.i)
          : C.yellow,
    kerb: (p) => (every(p, 4) ? C.red : C.white),
    shoulder: () => '#3c434e',
    shoulderKind: KIND.steel,
  }
  const hull: Look = {
    kind: KIND.metal,
    worn: 0,
    paint: (p, u) =>
      Math.abs(u) > 0.84
        ? every(p, 4)
          ? C.orange
          : '#f7f4ec'
        : Math.abs(u) < 0.08
          ? every(p, 4)
            ? '#7fd6ff'
            : '#5c6a82'
          : pick(HULL, Math.floor(p.i / 2) * 1.7 + Math.round(u * 3)),
    kerb: () => null,
    line: null,
    shoulder: () => '#8b96a5',
    shoulderKind: KIND.metal,
  }
  const lip: Look = { ...hull, paint: chevrons }
  const dish: Look = {
    ...hull,
    kind: KIND.gloss,
    worn: 0.2,
    // Petals like those of a beach ball, dark ribs between them, a gold rim.
    paint: (p, _u, k) =>
      p.i % 4 === 0
        ? '#3d568c'
        : k === 4
          ? '#ffbe3c'
          : (Math.floor(p.i / 4) + (k === 3 ? 1 : 0)) % 2
            ? '#eef2f8'
            : k === 0
              ? '#5fc6d6'
              : '#a9bfe0',
  }
  const solar: Look = {
    ...hull,
    kind: KIND.gloss,
    worn: 0.1,
    glow: 0.05,
    paint: (p, u, k) =>
      p.i % 4 === 0 || Math.abs(u) > 0.9
        ? '#d9dfe6'
        : (Math.floor(p.i / 2) + k) % 2
          ? '#1c3f8f'
          : '#234ba6',
  }
  const lab: Look = {
    ...hull,
    kind: KIND.tile,
    glow: 0.04,
    paint: (p, u, k) =>
      u < 0
        ? pick(['#9ccf7a', '#8cc46c', '#a9d888'], Math.floor(p.i / 2) + k * 1.3)
        : (Math.floor(p.i / 2) + k) % 2
          ? '#a9c6dc'
          : '#8fb2cf',
  }
  const sand: Look = {
    kind: KIND.sand,
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.42) < 0.1
        ? '#cfae74'
        : pick(['#e3ca90', '#dcc186', '#e7d19c'], p.i * 1.3 + u * 5),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(SAND, p.i * 3 + side),
    shoulderKind: KIND.sand,
  }
  // A boardwalk climbs the dunes: planks, with a wave painted down each side.
  const strand: Look = {
    kind: KIND.planks,
    worn: 0.6,
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.5 - 0.08 * Math.sin(p.s / 3)) < 0.1
        ? pick(['#2fb0a8', '#38bdb4'], p.i * 1.7)
        : Math.abs(u) > 0.7
          ? pick(['#f0d9ae', '#e8cfa0'], p.i * 2.3)
          : pick(['#c98f56', '#bd8450', '#d39b62', '#c4884f'], p.i * 1.7),
    kerb: (p) => (every(p, 4) ? C.orange : C.cream),
    line: null,
    shoulder: (p) => pick(['#b57c49', '#c08853'], p.i * 1.7),
    shoulderKind: KIND.planks,
  }
  return (p) => {
    const s = p.s
    if (s < S.hall) return street
    if (s < S.hall + 6) return hall
    if (s < S.xray + 2) return scan
    if (s < S.carousel - 12) return claim
    if (s < S.cabin[0]) return gate
    if (s < S.cabin[1]) return carpet
    if (s < S.nose - 1) return slide
    if (s < S.runway) return tarmac
    if (s < S.launch[1] - 20) return jump
    if (s < S.leap[0] - 8) return hull
    if (s < S.leap[0]) return lip
    if (s < S.gap - 4) return hull
    if (s < S.dish + 4) return dish
    if (s < S.solar) return solar
    if (s < S.lab - 6) return lab
    if (s < S.hatch) return hull
    if (s < S.beach + 6) return sand
    if (s < S.dunes + 6) return strand
    return street
  }
}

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
  if (s >= S.hall && s < S.nose - 3) return null
  if (s >= S.nose - 3 && s < S.lip) {
    const dark = pick(['#535a64', '#4f565f'], p.i * 3 + side)
    const drop = foot - FIELD
    // The launch ramp stands on striped sides.
    const tape = p.i % 4 < 2 ? C.yellow : BLACK
    return [
      [0, foot - 0.02, drop > 0.8 ? tape : dark, KIND.plain],
      [drop > 0.8 ? 0.06 : 1, FIELD + 0.04, dark, KIND.road],
      [17, FIELD + 0.02, dark, KIND.road],
      [17.6, FIELD + 0.02, C.white, KIND.plain],
      [24, FIELD - 0.04, pick(DRY, p.i * 3), KIND.lawn],
      [36, at(36) - 0.6, pick(DRY, p.i * 5), KIND.lawn],
    ]
  }
  if (s >= S.lip && s < S.down - 36) return null
  if (s < S.hall || s >= S.dunes + 8) {
    // Pavement, then a lawn.
    const walk = p.i % 4 < 2 ? '#d9d1c0' : '#d1c8b6'
    return [
      [0, foot - 0.02, walk, KIND.concrete],
      [4.4, foot + 0.06, walk, KIND.concrete],
      [5, foot - 0.12, pick(LAWN, p.i * 3 + side), KIND.lawn],
      [9, at(9) + 0.1, pick(LAWN, p.i * 5 + side), KIND.lawn],
      [16, at(16) - 0.7, pick(LAWN, p.i * 7 + side), KIND.lawn],
    ]
  }
  const bank = land.bank(p, side)
  const climb = bank - foot
  const tone = (k: number) => pick(SAND, p.i * 1.7 + side * 3 + k * 5.3)
  const kind = KIND.sand
  const lawn = s > S.beach + 16
  const green = (k: number) =>
    lawn ? pick(SCRUB, p.i * 1.3 + side * 5 + k * 3.7) : tone(k)
  const leaf = lawn ? KIND.lawn : kind
  if (Math.abs(climb) > 1) {
    const run = 1.2 + Math.abs(climb) * (climb > 0 ? 1.9 : 1.6)
    return [
      [0, foot - 0.02, tone(0), kind],
      [1, foot + climb * 0.06, tone(1), kind],
      [run * 0.55, foot + climb * 0.56, tone(2), kind],
      [run, foot + climb * 0.96, green(1), leaf],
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
/** Handrails of the station: yellow, as for spacewalkers everywhere. */
const HANDRAIL: Rail = {
  kind: KIND.gloss,
  beams: [
    { y0: 0, y1: 0.34, thick: 0.34, color: '#c3ccd9' },
    { y0: 0.86, y1: 0.98, thick: 0.12, color: C.yellow },
  ],
  post: { color: '#aab4c1', wide: 0.12, high: 0.9, y: 0.5 },
  far: [
    { y0: 0, y1: 0.34, thick: 0.34, color: '#c3ccd9' },
    { y0: 0.84, y1: 1, thick: 0.14, color: C.yellow },
  ],
}

export function rail(
  p: GpSample,
  _side: number,
  i: number,
  bend: boolean,
): Rail | null {
  const s = p.s
  if (s >= S.hall && s < S.carousel - 12) return null
  if (s < S.cabin[0] && s >= S.carousel - 12) return GLASS
  if (s >= S.cabin[0] && s < S.nose) return null
  if (s >= S.nose && s < S.lip) return LAMPS
  if (s >= S.solar && s < S.lab) return null
  if (s >= S.lip && s < S.hatch) return HANDRAIL
  if (s < S.beach + 4 && s > S.hatch) return ROPE
  if (bend && s > S.beach) return RAILS.arrows(i)
  if (s >= S.lap - 30 || s < 10) return RAILS.party(i)
  return PLANTERS[(i >> 2) % 2]
}

const none = { body: 'none', aloft: true } as const

export const spans: Theme['spans'] = [
  // Up the carousel, across the hall and through the jumbo.
  { s0: S.xray + 4, s1: S.nose - 3, ...none },
  { s0: S.launch[0] + 2, s1: S.launch[1] - 8, open: true, ...none },
  { s0: S.launch[1] - 8, s1: S.leap[0], ...none },
  { s0: S.leap[0], s1: S.leap[1], open: true, ...none },
  { s0: S.leap[1], s1: S.lab, ...none },
  { s0: S.wheel, s1: S.fall[0] + 2, ...none },
  { s0: S.fall[0] + 2, s1: S.fall[1] - 8, open: true, ...none },
]

/**
 * The stations nearest to the lens as it passes the deck of cloud on the way up
 * and down, and where the sky above it is black enough for the station to come
 * out of it. The road below a flight lags behind it, so these run ahead.
 */
export const CLOUDS = {
  up: S.launch[0] + (S.launch[1] - S.launch[0]) * 0.42,
  clear: S.launch[0] + (S.launch[1] - S.launch[0]) * 0.527,
  down: S.fall[0] + (S.fall[1] - S.fall[0]) * 0.462,
} as const

const TOWN_SEEN = [
  [0, CLOUDS.up - 24],
  [CLOUDS.down + 24, S.lap],
] as const

/** Nobody sees the town from the station, nor the station from the town. */
export const rooms: Theme['rooms'] = [
  {
    s0: CLOUDS.clear,
    s1: CLOUDS.down,
    sees: [[CLOUDS.up + 24, CLOUDS.down - 24]],
  },
  { s0: CLOUDS.up, s1: CLOUDS.clear, sees: [] },
  { s0: CLOUDS.down, s1: S.lap, sees: TOWN_SEEN },
  { s0: 0, s1: CLOUDS.up, sees: TOWN_SEEN },
]
