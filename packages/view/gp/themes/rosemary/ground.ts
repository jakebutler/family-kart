// The road's surfaces, the ground beside it and its fences.
import type { Keys } from '../../../../gp/courses/kit'
import { yAt } from '../../../../gp/courses/rosemary'
import type { GpSample } from '../../../../gp/types'
import { pick } from '../../course'
import { ease, hash, KIND, noise2 } from '../../mesh'
import { RAILS } from '../../rails'
import type { Look, Rung, Theme } from '../../theme'
import { LAID, R, roomAt } from './layout'
import {
  CHALK,
  CLAY,
  CONCRETE,
  CREAM,
  GOLD,
  LAWN,
  RED,
  ROYAL,
  SOIL,
  TURF,
} from './palette'

const odd = (n: number) => Math.floor(n) % 2 !== 0

/** Metres that the ground beside the road lies above it, left and right. */
const BESIDE: [s: number, left: number, right: number][] = [
  [240, 0.2, 0.2],
  [370, 0.2, 0.2],
  [384, -0.1, -0.1],
  [600, -0.1, -0.1],
  [640, -0.5, -0.5],
  [766, -0.4, -0.4],
  [780, 5, 5],
  [804, 9, 9],
  // The pipe lies free: whoever is in it sees nothing else.
  [812, -2, -2],
  [936, -2, -2],
  [942, 13, 12],
  [946, 13, 12],
  [958, 9, 8],
  [1000, 8, 9.5],
  [1040, 7, 6],
  [1064, 1.4, 1.2],
  [1100, 0.7, 0.9],
  [1200, 0.8, 0.8],
  [1216, 0, 0],
  [1330, 0, 0],
  [1356, -7, -7],
  [1364, -8, -8],
]

const keysOf = (k: 1 | 2): Keys => {
  const out: [number, number][] = []
  for (let i = 0; i + 1 < BESIDE.length; i++) {
    const [a, b] = [BESIDE[i], BESIDE[i + 1]]
    const n = Math.max(1, Math.round((b[0] - a[0]) / 8))
    for (let j = 0; j < n; j++) {
      const u = j / n
      const s = a[0] + (b[0] - a[0]) * u
      out.push([s, yAt(s) + a[k] + (b[k] - a[k]) * u])
    }
  }
  const end = BESIDE[BESIDE.length - 1]
  out.push([end[0], yAt(end[0]) + end[k]])
  return out
}

/** Heights of open ground at a few places, blended by distance. */
const ANCHORS = [
  // The golden hill over the house.
  [30, -20, 40],
  [28, -60, 36],
  [60, 10, 34],
  [0, 10, 30],
  // The park, and the valley of the creek.
  [120, 130, 13],
  [60, 180, 11],
  [120, 200, 13],
  [20, 150, 11],
  [-60, 150, 10],
  [-110, 110, 9],
  [-20, 200, 10],
  [262, 170, 14],
  [240, 20, 16],
  [190, 0, 20],
  [-215, 90, 12],
  [-190, 0, 14],
  [-110, -70, 16],
  [-40, -80, 24],
  [100, 300, 13],
  [-60, 300, 14],
] as const

/** Where the home run starts and which way it goes: see `valley.ts`. */
const HIT = { x: 139.4, z: 261.1, yaw: -1.4661 }
/**
 * Below the home run somebody levelled the hills, for a car park and streets:
 * how far along the flight a place lies, how far to the right, and how level.
 */
export function town(x: number, z: number): [number, number, number] {
  const [a, b] = [x - HIT.x, z - HIT.z]
  const d = a * Math.sin(HIT.yaw) - b * Math.cos(HIT.yaw)
  const lat = a * Math.cos(HIT.yaw) + b * Math.sin(HIT.yaw)
  const share =
    ease(24, 40, d) *
    (1 - ease(150, 166, d)) *
    ease(-76, -58, lat) *
    (1 - ease(136, 154, lat))
  return [d, lat, share]
}

export const land: Theme['land'] = {
  left: keysOf(1),
  right: keysOf(2),
  level(x, z) {
    const [d, , share] = town(x, z)
    return share > 0 ? [yAt(604 + d) - 0.5, share] : undefined
  },
  hills(x, z, out) {
    let sum = 0
    let weight = 0
    for (const [ax, az, h] of ANCHORS) {
      const w = 1 / ((x - ax) ** 2 + (z - az) ** 2 + 500)
      sum += h * w
      weight += w
    }
    const roll = noise2(x / 46 + 3, z / 46 + 9) * 5
    const high =
      sum / weight +
      roll * ease(0, 60, out) +
      Math.min(58, out * 0.4) * (0.6 + noise2(x / 60 + 1, z / 60) * 0.7)
    // Behind the chimney the hill makes way for the shaft.
    const back = Math.max(0, z - 68, 30 - z)
    const free = 1 - ease(13, 24, Math.hypot(x, back))
    const pit = Math.min(high, 8 - (66 - z) * 0.33)
    return high + (pit - high) * free
  },
}

const plain = (color: string): Look => ({
  worn: 0,
  kind: KIND.plain,
  paint: () => color,
  kerb: () => null,
  line: null,
  shoulder: () => color,
  shoulderKind: KIND.plain,
})

export function look(): (p: GpSample) => Look {
  // A play mat with a town printed on it: see playmat.ts.
  const mat: Look = {
    ...plain('#74c673'),
    kind: KIND.carpet,
    worn: 0.15,
    paint: (p, _u, lane) =>
      pick(
        ['#74c673', '#6bbd6c', '#7ecd7c', '#70c26f'],
        Math.floor(p.i / 3) * 1.7 + Math.floor(lane / 2) * 3,
      ),
    shoulder: (p) => (odd(p.i) ? '#e5382f' : '#fff3dc'),
    shoulderKind: KIND.carpet,
  }
  // Beyond it the road is only tape on floorboards.
  const boards: Look = {
    ...plain('#d9a468'),
    kind: KIND.wood,
    worn: 0.2,
    paint: (p, _u, lane) =>
      pick(
        ['#d9a468', '#d29a5c', '#e0ae74', '#cc9455'],
        lane * 3 + Math.floor((p.i + lane * 5) / 9),
      ),
    shoulder: () => '#c98f55',
    shoulderKind: KIND.wood,
  }
  const foam: Look = {
    ...plain('#4b5262'),
    kind: KIND.rubber,
    worn: 0.1,
    shoulder: () => '#c98f55',
    shoulderKind: KIND.wood,
  }
  // The hearth rug, which has known three generations of cars.
  const rug: Look = {
    ...plain('#b3202f'),
    kind: KIND.carpet,
    worn: 0.2,
    paint: (p, u, lane) => {
      const a = Math.abs(u)
      if (a > 0.86) return odd(p.i) ? '#1f6f45' : '#2a8455'
      if (a > 0.76) return '#fff0cf'
      const k = Math.abs(((p.i + 400) % 8) - 4) - Math.abs(lane)
      if (Math.abs(k % 4) === 0) return '#ffd98a'
      if (Math.abs(k % 4) === 2) return '#8f1524'
      return odd(p.i + lane) ? '#c22a3a' : '#b8212f'
    },
    shoulder: (p) => (odd(p.i) ? '#ffd98a' : '#fff0cf'),
    shoulderKind: KIND.carpet,
  }
  const hearth: Look = {
    ...plain('#9a8f86'),
    kind: KIND.tile,
    worn: 0.5,
    paint: (p, _u, lane) =>
      pick(['#a89c90', '#93877c', '#b5a99c', '#8b7f76'], p.i * 3 + lane * 7),
    shoulderKind: KIND.tile,
  }
  const box: Look = {
    ...plain('#c89a62'),
    kind: KIND.cardboard,
    worn: 0.3,
    paint: (p, _u, lane) =>
      pick(['#cb9e66', '#c4955c', '#d1a56d'], Math.floor(p.i / 5) + lane),
    shoulderKind: KIND.cardboard,
  }
  const drive: Look = {
    kind: KIND.road,
    paint: (p) => pick(CONCRETE, Math.floor(p.i / 4) * 2.3),
    kerb: () => '#e9e4d8',
    line: null,
    shoulder: (p, side) => pick(LAWN, p.i * 3 + side),
  }
  const garage: Look = {
    ...drive,
    worn: 0.7,
    shoulder: () => CONCRETE[0],
    shoulderKind: KIND.road,
  }
  const street: Look = {
    ...drive,
    paint: (p, u) =>
      Math.abs(u) < 0.42
        ? pick(['#5d6474', '#596070'], p.i * 1.7 + u)
        : pick(['#6b7282', '#666d7d'], p.i * 2.3 + u),
    kerb: () => '#e4dfd2',
    line: '#ffe08a',
  }
  const pitch: Look = {
    worn: 0.25,
    kind: KIND.lawn,
    paint: (p) => TURF[odd(p.s / 8) ? 1 : 0],
    kerb: () => null,
    line: null,
    shoulder: (p) => TURF[odd(p.s / 8) ? 1 : 0],
    shoulderKind: KIND.lawn,
  }
  const base: Look = {
    kind: KIND.sand,
    worn: 0.6,
    paint: (p, u) => pick(CLAY, p.i * 1.3 + Math.round(u * 4)),
    kerb: () => CHALK,
    line: null,
    shoulder: (p, side) => pick(side > 0 ? TURF : CLAY, p.i * 3 + side),
  }
  const wash: Look = {
    ...drive,
    worn: 0.6,
    kind: KIND.concrete,
    // Dark where the water runs, green beside it, dry at the sides.
    paint: (p, u) =>
      Math.abs(u) < 0.2 && p.s > 780
        ? pick(['#9a9f94', '#a2a69c'], p.i)
        : Math.abs(u) < 0.42 && p.s > 774
          ? pick(['#a3a58c', '#b0ae9c', '#999f84'], p.i * 1.3 + u)
          : pick(CONCRETE, Math.floor(p.i / 4) * 1.7),
    kerb: () => null,
    shoulder: () => '#b5b1a6',
    shoulderKind: KIND.concrete,
  }
  const stream: Look = {
    ...plain('#3f9fa8'),
    kind: KIND.wet,
    flow: true,
    // The bed of the creek: sand and gravel that shine through the water.
    paint: (p, u) =>
      pick(
        Math.abs(u) > 0.8
          ? ['#6d7350', '#5f6a48']
          : ['#a08a66', '#8d7c60', '#b0986f', '#7f7a62'],
        p.i * 0.7 + Math.round(u * 5) * 1.9,
      ),
    shoulder: (p) => pick(['#8a7a58', '#7f7050'], p.i),
    shoulderKind: KIND.dirt,
  }
  const path: Look = {
    kind: KIND.dirt,
    worn: 0.7,
    paint: (p, u) => pick(SOIL, Math.floor(p.i / 3) * 1.3 + Math.round(u * 2)),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(['#6f8f3c', '#7b9a45', '#648436'], p.i + side),
    shoulderKind: KIND.lawn,
  }
  const deck: Look = {
    ...drive,
    worn: 0.3,
    kind: KIND.tile,
    paint: (p, _u, lane) =>
      pick(
        ['#e2c39a', '#d9a988', '#ecd3ad', '#cf9a78'],
        p.i * 2.7 + lane * 5.3,
      ),
    kerb: () => null,
    shoulder: (p) => pick(['#e2c39a', '#d9a988'], p.i),
    shoulderKind: KIND.tile,
  }
  const pool: Look = {
    ...plain('#35c3e6'),
    kind: KIND.wet,
    flow: true,
    paint: (p, u) =>
      pick(['#33c0e4', '#48cdee', '#29b2da', '#5bd6f2'], p.i * 0.9 + u * 3),
    shoulder: () => '#d8f3fa',
    shoulderKind: KIND.tile,
  }
  // Snow out of a machine, on a drive that has never seen any.
  const snowy: Look = {
    kind: KIND.snow,
    worn: 0.1,
    paint: (p, _u, lane) =>
      pick(['#ffffff', '#f4f9ff', '#fbfdff'], p.i * 0.7 + lane * 2),
    kerb: (p) => (odd(Math.floor(p.s / 2)) ? RED : '#ffffff'),
    line: null,
    shoulder: () => '#f4f9ff',
    shoulderKind: KIND.snow,
  }
  // The ramp to the roof comes out of an oven.
  const ginger: Look = {
    kind: KIND.dirt,
    worn: 0,
    paint: (p, _u, lane) =>
      pick(
        ['#bd7a40', '#b5723a', '#c48247'],
        Math.floor(p.i / 2) * 2 + Math.floor(lane / 3),
      ),
    kerb: (p) => (odd(p.i) ? '#ff8fb8' : '#fffdf8'),
    line: null,
    shoulder: () => '#a9682f',
    shoulderKind: KIND.dirt,
  }
  const roof: Look = {
    ...plain('#c4623c'),
    kind: KIND.roof,
    worn: 0.2,
    paint: (p, u) =>
      pick(['#c9683f', '#bd5c37', '#d27348'], p.i * 1.3 + Math.round(u * 3)),
    shoulderKind: KIND.roof,
  }
  const soot: Look = {
    ...plain('#4a403c'),
    kind: KIND.brick,
    worn: 0.5,
    paint: (p, u) =>
      pick(['#5a4a44', '#4e413c', '#63514a'], p.i * 1.3 + Math.round(u * 3)),
    shoulderKind: KIND.brick,
  }
  return ({ s }) => {
    if (s < LAID.mat[0]) return rug
    if (s < LAID.mat[1]) return mat
    if (s < LAID.tape[1]) return boards
    if (s < R.room[1]) return foam
    if (s < R.garage[0] - 2) return box
    if (s < R.garage[1]) return garage
    if (s < 377) return street
    if (s < 494) return pitch
    if (s < R.shot[0] + 6) return base
    if (s < 806) return wash
    if (s < R.lawn[0]) return stream
    if (s < R.lawn[1]) return path
    if (s < R.board[1]) return deck
    if (s < R.pool[1]) return pool
    if (s < R.ramp[0]) return snowy
    if (s < R.roof[0]) return ginger
    if (s < R.chimney[0]) return roof
    if (s < R.chimney[1] - 2) return soot
    return s < 1426 ? hearth : rug
  }
}

/** Ground beside the road that is not simply a lawn. */
/**
 * The cut bank of the creek: mud, gravel, clay and roots in layers, as high as
 * houses, and turf that hangs over at the top.
 */
const LAYERS: [
  out: number,
  up: number,
  tones: readonly string[],
  kind: number,
][] = [
  [0.7, 0.07, ['#453726', '#4d3e2b'], KIND.wet],
  [1.4, 0.2, ['#8d7d66', '#9a8a72', '#7f705a'], KIND.dirt],
  [2, 0.36, ['#a9763f', '#b5824a', '#9c6a38'], KIND.dirt],
  [2.5, 0.5, ['#c39a66', '#b98f5c'], KIND.sand],
  [3.2, 0.68, ['#8c5a34', '#97643c', '#814f2c'], KIND.dirt],
  [3.6, 0.86, ['#5a412a', '#634830'], KIND.dirt],
  [3.5, 0.98, ['#3a2b1c', '#422f1f'], KIND.dirt],
]
export function earth(i: number, side: number, foot: number, bank: number) {
  const swell = (k: number) =>
    (noise2(i / 5 + k * 0.6, side * 3 + k * 0.3) - 0.5) * 2.2
  const rungs: Rung[] = [[0, foot - 0.2, '#453726', KIND.wet]]
  LAYERS.forEach(([out, up, tones, kind], k) => {
    const wave = (noise2(i / 7, k * 3 + side * 5) - 0.5) * 0.1
    rungs.push([
      Math.max(0.1, out + swell(k)),
      foot + (bank - foot) * (up + (k > 4 ? 0 : wave)),
      pick(tones, i + k * 3),
      kind,
    ])
  })
  const lip = 3.2 + swell(6)
  rungs.push([lip, bank + 0.55, '#5c8a30', KIND.lawn])
  rungs.push([lip + 1.6, bank + 0.7, '#66963a', KIND.lawn])
  rungs.push([11, bank + 1.2, '#5f8a34', KIND.lawn])
  rungs.push([18, bank + 0.6, '#547d2e', KIND.lawn])
  return rungs
}

/** How high the bank stands this far from the edge of the creek. */
export function earthAt(
  i: number,
  side: number,
  foot: number,
  bank: number,
  out: number,
) {
  const rungs = earth(i, side, foot, bank)
  for (let k = 0; k + 1 < rungs.length; k++) {
    const [a, b] = [rungs[k], rungs[k + 1]]
    if (out >= a[0] && out < b[0])
      return a[1] + ((b[1] - a[1]) * (out - a[0])) / (b[0] - a[0] || 1)
  }
  return out <= 0 ? foot : bank
}

export const verge: Theme['verge'] = (p, side, foot, land) => {
  const { s } = p
  if (roomAt(s) || s < R.garage[1] || s >= R.roof[0] - 2) return null
  const bank = land.bank(p, side)
  const lawn = pick(LAWN, p.i)
  if (s >= 377 && s < 496) {
    // The mower's stripes run on past the touchline.
    const turf = TURF[odd(s / 8) ? 1 : 0]
    return [
      [0, foot - 0.01, turf, KIND.lawn],
      [5, foot - 0.04, turf, KIND.lawn],
      [9, foot - 0.1, '#b9583c', KIND.rubber],
      [16, foot - 0.4, lawn, KIND.leaf],
    ]
  }
  if (s >= 496 && s < R.shot[0]) {
    const turf = TURF[odd(s / 5) ? 1 : 0]
    if (side > 0)
      return [
        [0, foot - 0.02, turf, KIND.lawn],
        [8, foot, turf, KIND.lawn],
        [14, foot, turf, KIND.lawn],
      ]
    return [
      [0, foot - 0.02, pick(CLAY, p.i), KIND.sand],
      [4, foot - 0.02, pick(CLAY, p.i + 1), KIND.sand],
      [8, foot - 0.1, lawn, KIND.leaf],
      [16, foot - 0.4, lawn, KIND.leaf],
    ]
  }
  if (s >= 772 && s < R.pipe[0]) {
    // The sloping sides of the wash.
    const tone = pick(CONCRETE, Math.floor(p.i / 4))
    const top = Math.max(foot, bank - 0.3)
    return [
      [0, foot - 0.1, tone, KIND.concrete],
      // Steep at its foot, so that no meadow looks through.
      [2.4, foot + (top - foot) * 0.72, tone, KIND.concrete],
      [6, top + 0.25, tone, KIND.concrete],
      [7.4, Math.max(foot, bank), '#d8d4c8', KIND.concrete],
      [13, bank + 0.2, lawn, KIND.leaf],
      [18, bank - 0.8, lawn, KIND.leaf],
    ]
  }
  if (s >= R.creek[0] && s < R.lawn[0] + 8) return earth(p.i, side, foot, bank)
  if (s >= R.lawn[0] && s < 1210) {
    const soil = pick(SOIL, p.i)
    return [
      [0, foot - 0.05, soil, KIND.dirt],
      [4, foot + 0.4, '#6d7f38', KIND.lawn],
      [11, bank + 0.6, '#5f8a34', KIND.lawn],
      [18, bank + 0.2, '#547d2e', KIND.lawn],
    ]
  }
  if (s >= 1206 && s < 1266) {
    const tile = pick(['#e2c39a', '#d9a988', '#ecd3ad'], p.i)
    return [
      [0, foot - 0.02, tile, KIND.tile],
      [7, foot - 0.04, tile, KIND.tile],
      [7.2, foot - 0.3, lawn, KIND.leaf],
      [16, bank - 0.5, lawn, KIND.leaf],
    ]
  }
  return undefined
}

const PICKET = RAILS.picket(CHALK)
const PADS = [ROYAL, ROYAL, CREAM, ROYAL, ROYAL, '#2fa05a'].map((c) =>
  RAILS.block(c, GOLD, 1.3),
)
const POOLSIDE = RAILS.tube('#dfe8ee')

export const rail: Theme['rail'] = ({ s }, _side, i) => {
  if (roomAt(s) || s < R.garage[1] || s >= R.roof[0]) return null
  if (s < 377) return PICKET
  if (s < 494) return RAILS.party(i)
  if (s < 600) return PADS[Math.floor(i / 2) % 6]
  if (s < R.lawn[1]) return null
  if (s < R.drive[0]) return s < R.board[1] ? POOLSIDE : null
  return s < R.ramp[0] ? PICKET : RAILS.trestle
}

/** Colours of open ground: a golden hill, a green park, a little jungle. */
export const ground: Theme['ground'] = (x, z, near) => {
  const { s, seed, d } = near
  if (s >= R.creek[0] - 6 && s < R.lawn[1])
    return {
      color: pick(['#5f8a34', '#547d2e', '#6b963c', '#4c7429'], seed),
      kind: KIND.lawn,
    }
  if (town(x, z)[2] > 0.7)
    return {
      color: pick(['#7fae52', '#86b556', '#79a84e', '#8cb95c'], seed),
      kind: KIND.leaf,
    }
  // Over the living room nothing grows: tufts would hang from its ceiling.
  const hill = x > -40 && x < 96 && z > -96 && z < 60
  if (hill || (near.y > 17 && d > 8))
    return {
      color: pick(['#c9a650', '#d4b25c', '#bf9a47', '#ceae5e'], seed),
      kind: hill ? KIND.lawn : KIND.leaf,
    }
  return undefined
}
