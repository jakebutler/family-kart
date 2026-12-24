import type { Keys } from '../../../../gp/courses/kit'
import { keyed } from '../../../../gp/track'
import type { GpSample } from '../../../../gp/types'
import { pick } from '../../course'
import { type Land, reach } from '../../land'
import { clamp, ease, KIND, noise2 } from '../../mesh'
import type { Rung, Theme } from '../../theme'
import { covered, rockAt, shelves, type Zone } from './crag'

export const GRASS = ['#4a8539', '#578f3f', '#669843', '#769f4a']
export const FOREST = ['#2f6a38', '#38763c', '#295f34', '#437f42']
const MEADOW = ['#5f8440', '#6e8f45', '#7f994d', '#949f5c']
const DRY = ['#7f8456', '#8b8660', '#787a55']
const ALPINE = ['#7f9a5a', '#8ea566', '#70904f']
export const ROCK = ['#86827a', '#8f8a81', '#7f7c75', '#97918a']
/** From dark to light. Panels side by side are never far apart. */
export const CLIFF = ['#a08d7a', '#ad9984', '#baa58c']
const MOSSY = ['#7b806e', '#868978', '#919283']
export const MOSS = ['#5f8f3f', '#6f9f48', '#527f3a', '#7dab50']
const WET = ['#76736a', '#827e74', '#8a867b']
/** Low banks by the river are half meadow. */
const TURF = ['#769a46', '#86a74f', '#92a655']

const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
/** A tone that drifts through a list, from metre to metre along the road. */
function drift(tones: readonly string[], x: number, y: number) {
  const u = clamp(noise2(x, y) * 1.3 - 0.15, 0, 0.999) * (tones.length - 1)
  const k = Math.floor(u)
  return blend(tones[k], tones[k + 1], u - k)
}
function blend(a: string, b: string, u: number) {
  const [p, q] = [rgb(a), rgb(b)]
  return `#${p
    .map((c, i) =>
      Math.round(c + (q[i] - c) * u)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

/** Height of the ground just outside the road, where it leaves road level. */
export const LEFT: Keys = [
  [172, -1.7],
  [186, 4.6],
  [198, 6.4],
  [228, 8],
  [300, 7],
  [340, 5],
  [356, -1.6],
  [376, -2.6],
  [388, -6],
  [398, -6],
  [412, -2.4],
  [424, -4.4],
  [440, -8],
  [478, -7.6],
  [494, 0],
  [504, 7.4],
  [512, 8.6],
  [522, 9.8],
  [530, 17],
  [540, 22],
  [566, 27],
  [600, 34],
  [640, 36],
  [700, 38],
  [772, 38],
  [781, 36.2],
  [823, 36.2],
  [830, 34.6],
  [862, 26],
  [902, 16],
  [940, 7],
  [964, 2.6],
  [984, 0.6],
]
export const RIGHT: Keys = [
  [172, -1.7],
  [184, 5],
  [198, 6.6],
  [228, 6.4],
  [300, 8],
  [340, 7],
  [356, -1.6],
  [376, -2.6],
  [388, -6],
  [398, -6],
  [412, -2.4],
  [424, -4.4],
  [440, -8],
  [478, -7.4],
  [494, -1],
  [504, 7.2],
  [512, 8.4],
  [524, 9.2],
  [560, 11],
  [600, 18],
  [622, 22],
  [656, 27],
  [700, 26],
  [760, 21],
  [830, 15],
  [880, 12],
  [936, 6],
  [964, 2],
  [984, 0.6],
]

/** Still water under and beside the trestle. */
export const POND = { y: -5.1, x: 300, z: -74 }

/** Ground levelled for a purpose: metres of flat, then of slope around it. */
const PADS: [x: number, z: number, r: number, soft: number, y: number][] = [
  // Depot park, the ground behind Main Street and the houses above it.
  [-34, -14, 24, 26, 1.8],
  [-30, 40, 14, 22, 1.4],
  [20, -140, 20, 14, 2.4],
  [4, -176, 24, 16, 11],
  [58, -164, 18, 16, 9],
  [-34, -112, 16, 18, 4],
  [70, -20, 26, 26, 1.6],
  // Hills that the railway runs into.
  [-78, -66, 10, 22, 17],
  // The pond, and the knoll where Steve and Mary live.
  [300, -76, 22, 16, -9],
  [342, -57, 12, 15, 4.4],
  // Knolls with a tunnel for the log railway beside the trestle.
  [250, -28, 5, 9, 8.5],
  [310, -7, 6, 9, 14],
  // The lodge on the rim.
  [342, 146, 17, 12, 38],
  // Meadow with a camp, and the mill yard.
  [156, 44, 26, 26, 2.2],
  [92, 74, 26, 24, 2],
  // The valley farm.
  [-34, 96, 18, 26, 3],
  [44, 56, 24, 24, 0.6],
]

/** Round places where no wild tree may grow. */
export const OPEN: [x: number, z: number, r: number][] = [
  // The line and its park, Main Street, and the gardens above the town.
  [-26, -24, 22],
  [-24, 2, 14],
  [-46, -66, 12],
  [-30, -66, 10],
  [38, -58, 14],
  [34, -40, 20],
  [21, -101, 13],
  [-18, -104, 14],
  [-14, -124, 14],
  [4, -140, 16],
  [28, -144, 14],
  [50, -132, 14],
  [62, -118, 12],
  // Tents by the creek, Steve and Mary's, the look-out.
  [215, -60, 12],
  [217, -18, 9],
  [340, -58, 17],
  [322, -66, 12],
  [306, -76, 24],
  [350, -80, 7],
  // The log railway.
  [262, -37, 9],
  [278, -37, 11],
  [292, -33, 10],
  [304, -22, 9],
  [312, -12, 6],
  // The lodge, and the look-out across from it.
  [342, 146, 19],
  [322, 128, 5],
  [300, 88, 7],
  [310, 76, 6],
  [204, 76, 15],
  [166, 82, 9],
  [178, 85, 8],
  // The mill, its yard, and the farms.
  [90, 149, 20],
  [106, 146, 12],
  [122, 90, 12],
  [104, 88, 16],
  [86, 96, 14],
  [66, 90, 12],
  [137, 90, 8],
  [12, 131, 18],
  [36, 129, 16],
  [0, 112, 13],
  [-14, 94, 12],
  [-28, 90, 13],
  [-40, 76, 12],
  [26, 80, 14],
  [22, 64, 14],
  [36, 72, 12],
  // Inside the switchback, and the glider club.
  [378, 19, 13],
  [366, 38, 9],
]

/** Flat steps with steep rock between them. */
function terrace(h: number, size: number) {
  const k = Math.floor(h / size)
  const u = h / size - k
  return size * (k + 0.28 * u + 0.72 * ease(0.5, 0.78, u))
}

/** Height far from the road: a valley inside the loop, mountains outside. */
export function hills(x: number, z: number, out: number) {
  const roll =
    noise2(x / 58 + 7, z / 58 + 3) * 7 + noise2(x / 21, z / 21) * 2 - 1
  let h = roll
  if (out > 0) {
    h +=
      Math.min(74, out * 0.5) *
      (0.4 + noise2(x / 54 + 2, z / 54 + 5) * 0.75) *
      (0.75 + 0.4 * noise2(x / 23, z / 23 + 8))
    const banded = ease(0.3, 0.5, noise2(x / 74 + 3, z / 74 + 9))
    h += (terrace(h, 17) - h) * banded
  }
  for (const [px, pz, r, soft, y] of PADS) {
    const d = Math.hypot(x - px, z - pz)
    if (d < r + soft) h += (y - h) * (1 - ease(r, r + soft, d))
  }
  return h
}

/** 0 in a clearing, 1 in the deep woods. */
export function wooded(x: number, z: number) {
  return (
    noise2(x / 47 + 11, z / 47 + 2) * 0.62 +
    noise2(x / 17 + 4, z / 17 + 6) * 0.38
  )
}

/** Farm fields inside the last bends. */
const FIELDS: [
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  tones: readonly string[],
][] = [
  [-120, 58, -52, 84, ['#d9b84e', '#e4c65e']],
  [-120, 84, -52, 112, ['#7cb043', '#8abc4a']],
  [-120, 112, -40, 150, ['#c99a4a', '#d3a855']],
]

const walled = (s: number, y: number) =>
  (s >= 182 && s < 350 && y > 2.5) ||
  (s >= 528 && s < 650 && y > keyed(RIGHT, s) + 5) ||
  (s >= 650 && s < 900 && y > 5)

export const ground: Theme['ground'] = (x, z, near) => {
  const { d, steep, inside, seed, y, s } = near
  // The coarse ground pokes through the rock faces here and there. It wears
  // their colour there, so that nobody sees it.
  if (d < 15 && walled(s, y))
    return {
      color: drift(s < 360 ? MOSSY : CLIFF, s / 24, y / 9),
      kind: KIND.rock,
    }
  // Below the hills steep ground is dry turf over stone.
  if (steep)
    return inside
      ? { color: drift(DRY, x / 19, z / 19), kind: KIND.rock }
      : { color: pick(ROCK, seed), kind: KIND.rock }
  if (d < 15) return undefined
  for (const [x0, z0, x1, z1, tones] of FIELDS)
    if (x > x0 && x < x1 && z > z0 && z < z1)
      return { color: tones[Math.floor(z / 11) & 1], kind: KIND.leaf }
  if (y > 46) return { color: pick(ALPINE, seed), kind: KIND.leaf }
  const w = wooded(x, z)
  const tones = w > 0.52 ? FOREST : w < 0.4 || inside ? MEADOW : GRASS
  // Tones run into one another: grass is not a quilt.
  return {
    color: drift(tones, x / 23 + 5, z / 23 + 1),
    kind: KIND.leaf,
  }
}

export function zoneOf(p: GpSample, side: number): Zone | 'town' | null {
  const { s } = p
  if (side < 0 ? s >= 1156 || s < 169 : s >= 1156 || s < 109) return 'town'
  return rockAt(s, side)
}

/** Height of a pavement beside the road. */
export const kerbTop = (p: GpSample, side: number) =>
  p.y - p.ny * side * reach(p, side) + 0.16

/** Metres from the road's edge to the footpath beside it, or null. */
export function pathAt(s: number, side: number) {
  const here = (side > 0 && s > 350 && s < 412) || (s > 512 && s < 640)
  if (!here && !(s > 985 && s < 1150)) return null
  const v = side * 30
  if (noise2(s / 37 + v, 4.4) < 0.38) return null
  return 3 + 2.2 * noise2(s / 15 + v, 8.1)
}

/** Level ground by the road: tones that change slowly, and a trodden path. */
function lawn(p: GpSample, side: number, foot: number, land: Land): Rung[] {
  const spot = (o: number) => {
    const lat = side * (reach(p, side) + o)
    return [p.x - p.nx * lat, p.z - p.nz * lat] as const
  }
  const at = (o: number) => land.height(...spot(o))
  const wild = p.s > 350 && p.s < 1150
  const tone = (o: number) => {
    const [x, z] = spot(o)
    return drift(wild && o > 3 ? MEADOW : GRASS, x / 23 + 5, z / 23 + 1)
  }
  const far = at(7) + 0.12
  // From the road's edge the ground runs to where the land takes over.
  const y = (o: number) => {
    const u = Math.min(1, o / 7)
    return foot - 0.06 + (far - foot) * u * u * (3 - 2 * u)
  }
  const path = pathAt(p.s, side)
  const w = path ?? 4
  const wide = path ? 0.42 + 0.14 * noise2(p.s / 5, side * 3) : 0.4
  const row = (o: number, dip = 0): Rung => [o, y(o) - dip, tone(o), KIND.leaf]
  const tread: Rung = [
    w + wide,
    y(w + wide) - 0.07,
    path ? '#8d6f4b' : tone(w),
    path ? KIND.sand : KIND.leaf,
  ]
  return [
    [0, foot - 0.02, tone(0), KIND.leaf],
    row(1.2),
    row(w - wide - 0.25),
    row(w - wide, path ? 0.07 : 0),
    path ? tread : row(w + wide),
    row(w + wide + 0.25),
    [7, far, tone(7), KIND.leaf],
    [10, at(10) + 0.1, tone(10), KIND.leaf],
    [14, at(14) - 0.7, tone(14), KIND.leaf],
  ]
}

/** Where the rock ends, turf comes down to the road. */
function slope(p: GpSample, side: number, foot: number, land: Land) {
  const bank = land.bank(p, side)
  const climb = bank - foot
  if (Math.abs(climb) <= 1.4) return lawn(p, side, foot, land)
  const near = [-12, 0, 12].some((d) => rockAt(p.s + d, side))
  if (climb < 1.4 || climb > 12 || !near) return undefined
  const at = (o: number) => {
    const lat = side * (reach(p, side) + o)
    return land.height(p.x - p.nx * lat, p.z - p.nz * lat)
  }
  const seed = p.i * 4 + side
  const rim = 1.2 + climb * 0.85
  const rungs: Rung[] = [[0, foot - 0.2, pick(FOREST, seed), KIND.leaf]]
  for (const u of [0.12, 0.35, 0.62, 0.86, 1]) {
    // Steep in the middle, round at the top.
    const o = 0.7 + (rim - 0.7) * (u + 0.12 * Math.sin(u * 7 + p.s / 5))
    const y = foot + climb * Math.sin((u * Math.PI) / 2) ** 1.25
    rungs.push([o, y, pick(FOREST, seed + u * 31), KIND.leaf])
  }
  return [
    ...rungs,
    [rim + 5, Math.max(at(rim + 5) + 0.3, bank * 0.9), GRASS[0], KIND.leaf],
    [rim + 16, at(rim + 16) - 0.7, GRASS[1], KIND.leaf],
  ] satisfies Rung[]
}

/** Height of the turf `out` metres beside the road, or null where there is rock. */
export function turfAt(p: GpSample, side: number, out: number, land: Land) {
  if (covered(land.track, land, p.s, side)) return null
  const rungs = slope(p, side, p.y - p.ny * side * reach(p, side), land)
  if (!rungs) return null
  const i = Math.max(
    1,
    rungs.findIndex((r) => r[0] >= out),
  )
  const [a, b] = [rungs[i - 1], rungs[i]]
  return a[1] + ((b[1] - a[1]) * (out - a[0])) / (b[0] - a[0])
}

/** The ground beside the road, or undefined for the usual grass or rock. */
export const verge = (
  p: GpSample,
  side: number,
  foot: number,
  land: Land,
): Rung[] | null | undefined => {
  if (zoneOf(p, side) !== 'town')
    // `crag.ts` draws the rock.
    return covered(land.track, land, p.s, side)
      ? null
      : slope(p, side, foot, land)
  const lat = side * reach(p, side)
  const at = (out: number) =>
    land.height(
      p.x - p.nx * (lat + side * out),
      p.z - p.nz * (lat + side * out),
    )
  const lawn = pick(GRASS, p.i * 4 + side)
  const slab = (Math.floor(p.s / 4) + (side < 0 ? 0 : 1)) & 1
  return [
    [0, foot - 0.02, lawn, KIND.plain],
    [0.5, foot + 0.14, '#d8cdbb', KIND.plain],
    [2.6, foot + 0.16, slab ? '#b98a72' : '#c39680', KIND.brick],
    [6, foot + 0.16, slab ? '#b28069' : '#bb8c76', KIND.brick],
    [6.3, foot + 0.02, '#d8cdbb', KIND.plain],
    [9, at(9) + 0.14, lawn, KIND.leaf],
    [14, at(14) - 0.7, lawn, KIND.leaf],
  ]
}

/** Where something can stand on a rock face. */
export const ledges = (p: GpSample, side: number, land: Land) =>
  shelves(land.track, land, p, side)

export const inField = (x: number, z: number) =>
  FIELDS.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1)

export const isOpen = (x: number, z: number) =>
  OPEN.some(([ox, oz, r]) => Math.hypot(ox - x, oz - z) < r)
