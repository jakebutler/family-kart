import type { Keys } from '../../../../gp/courses/kit'
import { keyed } from '../../../../gp/track'
import type { GpSample } from '../../../../gp/types'
import { pick } from '../../course'
import { type Land, reach } from '../../land'
import { clamp, ease, hash, KIND, noise2 } from '../../mesh'
import type { Rung, Theme } from '../../theme'
import { FALLS } from './falls'

export const GRASS = ['#5aa244', '#66ae48', '#509a42', '#74b850']
export const FOREST = ['#2f6a38', '#38763c', '#295f34', '#437f42']
const MEADOW = ['#8fbf52', '#a2c85a', '#7fb44c', '#b3cc62']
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
  [790, 38],
  [822, 36],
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
  if (steep) return { color: pick(ROCK, seed), kind: KIND.rock }
  if (d < 15) return undefined
  for (const [x0, z0, x1, z1, tones] of FIELDS)
    if (x > x0 && x < x1 && z > z0 && z < z1)
      return { color: tones[Math.floor(z / 11) & 1], kind: KIND.leaf }
  if (y > 46) return { color: pick(ALPINE, seed), kind: KIND.leaf }
  const w = wooded(x, z)
  const tones = w > 0.52 ? FOREST : w < 0.4 || inside ? MEADOW : GRASS
  return { color: pick(tones, seed), kind: KIND.leaf }
}

/** Where a stretch of rock face sits, and how it looks. */
type Face = {
  /** Height of each ledge as a share of the wall, and its greatest width. */
  ledges: [up: number, wide: number][]
  /** Metres that ribs and coves reach back. */
  ribs: number
  /** Metres outward for each metre up. */
  lean: number
  tones: readonly string[]
  /** A shelf at the foot, for ferns and fallen logs. */
  shelf?: number
}

const TIMBER: Face = {
  ledges: [[0.62, 1.5]],
  ribs: 0.9,
  lean: 0.12,
  tones: MOSSY,
  shelf: 2,
}
const CLIMB: Face = {
  ledges: [
    [0.22, 1.5],
    [0.52, 1.8],
    [0.8, 1.6],
  ],
  ribs: 1.8,
  lean: 0.07,
  tones: CLIFF,
}
const GORGE: Face = {
  ledges: [
    [0.2, 1.6],
    [0.4, 2],
    [0.6, 1.8],
    [0.82, 1.5],
  ],
  ribs: 3.7,
  lean: 0.05,
  tones: CLIFF,
}

export type Zone = 'town' | 'timber' | 'climb' | 'gorge'
export function zoneOf(p: GpSample, side: number): Zone | null {
  const { s } = p
  if (side < 0 ? s >= 1156 || s < 169 : s >= 1156 || s < 109) return 'town'
  if (s >= 180 && s < 350) return 'timber'
  if (side < 0 && s >= 528 && s < 650) return 'climb'
  if (s >= 650 && s < 972) return 'gorge'
  return null
}

/** Height of a pavement beside the road. */
export const kerbTop = (p: GpSample, side: number) =>
  p.y - p.ny * side * reach(p, side) + 0.16

const near = (s: number) =>
  1 - ease(4, 16, Math.max(0, FALLS.s0 - s, s - FALLS.s1))

/** The rock face, step by step from the road's edge to the top. */
function face(
  p: GpSample,
  side: number,
  foot: number,
  land: Land,
  f: Face,
): Rung[] {
  const n = p.i * 4 + (side < 0 ? 0 : 2)
  const bank = land.bank(p, side)
  const lat = side * reach(p, side)
  const at = (out: number) =>
    land.height(
      p.x - p.nx * (lat + side * out),
      p.z - p.nz * (lat + side * out),
    )
  const grass = drift(FOREST.slice(0, 2), p.s / 14 + side * 9, 4.4)
  const wash = side < 0 ? near(p.s) : 0
  const v = side * 40
  const rib =
    (noise2(p.s / 8.5 + v, 1.5) * 0.7 + noise2(p.s / 3.7 + v, 7.5) * 0.3) *
    f.ribs *
    (1 - 0.6 * wash)
  const tone = (k: number) =>
    blend(
      drift(f.tones, p.s / 24 + v, k * 0.7 + 3.1),
      drift(WET, p.s / 24 + v, k * 0.7 + 3.1),
      wash,
    )
  const moss = (k: number) => drift(MOSS.slice(0, 2), p.s / 9 + v, k * 1.3)
  const out: Rung[] = [[0, foot - 0.2, tone(0), KIND.rock]]
  let o = 0.3
  let base = foot
  if (p.level < 0 && foot < -1) {
    // A wet line and a mossy ledge at the surface hide the seam.
    out.push([o + rib * 0.5, 0.35, '#a99c7e', KIND.rock])
    out.push([o + 0.7 + rib, 0.7, moss(0), KIND.leaf])
    o += 0.8
    base = 0.7
  }
  const hollow = bay(p.s, side)
  if (hollow > 0.4) {
    out.push([hollow, foot + 0.12, '#a87f56', KIND.rock])
    o = hollow + 0.2
    base = foot + 0.12
  } else if (f.shelf) {
    out.push([
      0.35 + hash(n) * 0.3,
      foot + 0.55 + hash(n + 1) * 0.35,
      tone(1),
      KIND.rock,
    ])
    out.push([f.shelf + hash(n + 2) * 0.5, foot + 0.95, moss(1), KIND.leaf])
    o = f.shelf + 0.4
    base = foot + 0.95
  }
  // Neighbours need the same number of steps. Otherwise a ledge meets a wall,
  // and a green flag of moss hangs there.
  const join = f === CLIMB && p.s > 640
  while (out.length < (f === CLIMB && !join ? 2 : 3))
    out.push([out[out.length - 1][0], base, tone(1), KIND.rock])
  const high = bank - base
  let last = base
  f.ledges.forEach(([up, wide], k) => {
    const y =
      base +
      high *
        clamp(up + (noise2(p.s / 15 + v, k * 9.1) - 0.5) * 0.16, 0.08, 0.92)
    o += (y - last) * f.lean + 0.15 + hash(n + k * 7) * 0.35
    // A low bank is grass with rocks in it, not a wall with stripes.
    const soft =
      f === GORGE &&
      high < 13.5 &&
      noise2(p.s / 11 + v, k * 3.3 + 20) > 0.36 + high * 0.012
    if (soft) o += (y - last) * 0.55
    out.push([
      o + rib,
      y,
      soft ? drift(TURF, p.s / 13 + v, k * 0.9) : tone(k + 2),
      soft ? KIND.leaf : KIND.rock,
    ])
    const shelf =
      wide *
      (1 - 0.8 * wash) *
      clamp(noise2(p.s / 10 + v, k * 5.7 + 2) * 2.4 - 0.5, 0.12, 1.3)
    o += shelf
    out.push([o + rib, y + 0.25, moss(k + 2), KIND.leaf])
    last = y
  })
  if (join) {
    const [x, y, moss, leaf] = out[out.length - 1]
    out.push([x, y, tone(6), KIND.rock], [x, y, moss, leaf])
  }
  o += (bank - last) * f.lean + 0.3 + hash(n + 3) * 0.4
  out.push([o + rib, bank, tone(9), KIND.rock])
  o += rib
  out.push([o + 1.6, bank + 0.35 + hash(n + 5) * 0.4, grass, KIND.leaf])
  out.push([o + 5, Math.max(at(o + 5) + 0.3, bank * 0.9), grass, KIND.leaf])
  out.push([o + 16, at(o + 16) - 0.7, grass, KIND.leaf])
  return out
}

/** Bays in a rock face, with level ground for something to stand on. */
export const BAYS = [
  { s: 540, side: -1, half: 6, deep: 5 },
  { s: 598, side: -1, half: 6, deep: 5 },
  { s: 214, side: 1, half: 7, deep: 4.5 },
] as const
const bay = (s: number, side: number) =>
  BAYS.reduce(
    (o, b) =>
      b.side === side
        ? Math.max(
            o,
            b.deep * (1 - ease(b.half - 3, b.half + 2, Math.abs(s - b.s))),
          )
        : o,
    0,
  )

const FACES = { timber: TIMBER, climb: CLIMB, gorge: GORGE }

/** The ground beside the road, or undefined for the usual grass or rock. */
export const verge = (
  p: GpSample,
  side: number,
  foot: number,
  land: Land,
): Rung[] | undefined => {
  const zone = zoneOf(p, side)
  if (!zone) return undefined
  if (zone !== 'town') {
    if (land.bank(p, side) - foot < 2.4) return undefined
    return face(p, side, foot, land, FACES[zone])
  }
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

/** Where something can stand on a rock face: on its `k`-th mossy ledge. */
export function ledges(p: GpSample, side: number, land: Land) {
  const foot = p.y - p.ny * side * reach(p, side)
  const rungs = verge(p, side, foot, land)
  if (!rungs) return []
  const spots: { x: number; y: number; z: number; wide: number }[] = []
  for (let k = 1; k + 3 < rungs.length; k++) {
    if (rungs[k][3] !== KIND.leaf) continue
    const [o0, y0] = rungs[k - 1]
    const [o1, y1] = rungs[k]
    const lat = side * (reach(p, side) + (o0 + o1) / 2)
    spots.push({
      x: p.x - p.nx * lat,
      y: (y0 + y1) / 2,
      z: p.z - p.nz * lat,
      wide: o1 - o0,
    })
  }
  return spots
}

export const inField = (x: number, z: number) =>
  FIELDS.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1)

export const isOpen = (x: number, z: number) =>
  OPEN.some(([ox, oz, r]) => Math.hypot(ox - x, oz - z) < r)
