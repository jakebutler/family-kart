// The road's surfaces, the ground beside it and its fences.
import type { Keys } from '../../../../gp/courses/kit'
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import type { GpSample } from '../../../../gp/types'
import { pick } from '../../course'
import { hash, KIND } from '../../mesh'
import { RAILS } from '../../rails'
import type { Look, Rung, Theme } from '../../theme'
import {
  CHALK,
  CLAY,
  CONCRETE,
  CREAM,
  DIRT,
  DRAIN,
  FENCE,
  FURROW,
  GOLD,
  LAWN,
  MUD,
  PEBBLE,
  PLANKS,
  RED,
  ROYAL,
  SAND,
  STONES,
  TERRACOTTA,
  TURF,
} from './palette'

const R = ROSEMARY
export const indoorsAt = (s: number) => s < R.door || s >= R.patio
const odd = (n: number) => Math.floor(n) % 2 !== 0

/** Both sides rise and fall together, but for a few places. */
const SIDES: Keys = [
  [58, 5],
  [76, 4],
  [100, 3.6],
  [150, 4.2],
  [186, 7.2],
  [204, 6.9],
  [236, 11],
  [252, 11.7],
  [366, 11.7],
  [384, 13],
  [420, 15],
  [600, 15],
  [626, 15],
  [650, 12.5],
  [670, 12.2],
  [744, 11.8],
  [764, 9.8],
  [790, 4],
  [816, 1.5],
]
const HOME: Keys = [
  [1036, 3],
  [1076, 9.2],
  [1112, 11.8],
  [1126, 10.4],
  [1140, 7.6],
  [1216, 7.4],
]
export const land: Theme['land'] = {
  left: [...SIDES, [850, 1.8], [900, 2.6], [960, 2.4], [1012, 1.8], ...HOME],
  right: [...SIDES, [850, 1.3], [900, 1.5], [1012, 1.5], ...HOME],
  hills(x, z, out) {
    // Heights at a few anchors, blended by distance.
    let sum = 0
    let weight = 0
    for (const [ax, az, h] of ANCHORS) {
      const w = 1 / ((x - ax) ** 2 + (z - az) ** 2 + 500)
      sum += h * w
      weight += w
    }
    return sum / weight + Math.min(44, out * 0.34)
  },
}
const ANCHORS = [
  // The hill with the letters on it.
  [6, -236, 52],
  [0, 0, 6],
  [-60, 0, 9],
  [-30, -120, 5],
  [40, -190, 9],
  [110, -180, 13],
  [60, -80, 6],
  [120, -60, 15],
  [180, -90, 13],
  [237, -100, 12],
  [270, -110, 13],
  [235, -210, 15],
  [330, -200, 16],
  [230, -10, 5],
  [170, 60, 3],
  [120, 30, 5],
  [80, 90, 3],
  [120, 170, 5],
  [40, 185, 11],
  [40, 90, 8],
  [-20, 110, 9],
] as const

export function look(): (p: GpSample) => Look {
  const boards: Look = {
    // Polished once a week. The rest of the week looks like this.
    worn: 0.2,
    kind: KIND.wood,
    paint: (p, _u, lane) =>
      pick(PLANKS, Math.floor(p.i / 3 + lane * 1.7) * 3.1 + lane),
    kerb: () => null,
    line: null,
    shoulder: (p) => pick(PLANKS, p.i),
  }
  const tiles: Look = {
    ...boards,
    kind: KIND.tile,
    paint: (p, _u, lane) => (odd(p.i / 2 + lane) ? '#f7efdd' : '#a9c69a'),
    shoulder: (p) => (odd(p.i / 2) ? '#f7efdd' : '#a9c69a'),
    shoulderKind: KIND.tile,
  }
  const steps: Look = {
    worn: 0,
    kind: KIND.plain,
    paint: (p) => (p.i % 2 ? '#f0dcb8' : TERRACOTTA),
    kerb: () => null,
    line: null,
    shoulder: () => CREAM,
    shoulderKind: KIND.plain,
  }
  const drive: Look = {
    kind: KIND.road,
    paint: (p) => pick(CONCRETE, Math.floor(p.i / 4) * 2.3),
    kerb: () => '#e9e4d8',
    line: null,
    shoulder: (p, side) =>
      (side < 0 ? p.leftShoulder : p.rightShoulder) > 2
        ? pick(['#a3d65c', '#94c94f'], p.i)
        : pick(LAWN, p.i * 3 + side),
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
    worn: 0.35,
    kind: KIND.leaf,
    paint: (p) => TURF[odd(p.s / 8) ? 1 : 0],
    kerb: () => CHALK,
    line: null,
    shoulder: (p) => TURF[odd(p.s / 8) ? 1 : 0],
  }
  const tunnel: Look = {
    kind: KIND.plain,
    worn: 0,
    // Rubber mats, so that nobody slips in their cleats.
    paint: (p, u) =>
      Math.abs(u) < 0.3 ? (odd(p.s / 4) ? '#ffc531' : '#3a66c4') : '#3a66c4',
    kerb: () => GOLD,
    line: null,
    shoulder: () => '#47557a',
    shoulderKind: KIND.plain,
  }
  const base: Look = {
    kind: KIND.sand,
    paint: (p, u) => pick(CLAY, p.i * 1.3 + Math.round(u * 4)),
    kerb: () => CHALK,
    line: null,
    shoulder: (p, side) => pick(side < 0 ? LAWN : CLAY, p.i * 3 + side),
  }
  const slide: Look = {
    ...base,
    paint: (p, u) => pick(['#c96a38', '#c26434'], p.i + Math.round(u * 3)),
    shoulder: (p, side) => pick(CLAY, p.i * 3 + side),
    shoulderKind: KIND.sand,
  }
  const drain: Look = {
    worn: 0.4,
    kind: KIND.road,
    // A trickle runs down the middle.
    paint: (p, u) =>
      Math.abs(u) < 0.3 && p.s > R.drain[0] + 10
        ? pick(['#3fb4c6', '#4abccd'], p.i)
        : pick(DRAIN, p.i * 1.7 + u),
    kerb: () => null,
    line: null,
    shoulder: () => '#7a858f',
    shoulderKind: KIND.road,
  }
  const beach: Look = {
    worn: 0.6,
    kind: KIND.sand,
    // Raked in stripes, like the infield of a tidy club.
    paint: (p, u) =>
      odd(p.s / 6) ? '#ecca82' : pick(SAND, p.i * 1.7 + Math.round(u * 5)),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(MUD, p.i * 3 + side),
    shoulderKind: KIND.rock,
  }
  const bed: Look = {
    ...beach,
    worn: 0,
    // Sand where one swims, and soft colours beside it.
    paint: (p, u, lane) => {
      const wild = hash(p.i * 3.1 + lane * 7.7)
      return Math.abs(u + 0.2) < 0.34 && wild < 0.86
        ? pick(PEBBLE, p.i * 1.9 + Math.round(u * 6))
        : pick(STONES, wild * 97)
    },
  }
  const rows: Look = {
    kind: KIND.rock,
    paint: (p, u, lane) =>
      lane % 2 ? pick(FURROW, p.i + u) : pick(DIRT, p.i * 1.3 + u * 5),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(DIRT, p.i * 3 + side),
    shoulderKind: KIND.rock,
  }
  const over: Look = {
    kind: KIND.wood,
    paint: (p, u) =>
      p.s < 1122 && (p.s + Math.abs(u) * 4) % 6 < 2
        ? GOLD
        : pick(FENCE, p.i * 1.3),
    kerb: (p) => (odd(p.s / 4) ? RED : CREAM),
    line: null,
    shoulder: (p) => pick(FENCE, p.i),
  }
  const yard: Look = {
    ...drive,
    worn: 0.2,
    kind: KIND.leaf,
    paint: (p) => pick(LAWN, Math.floor(p.i / 3)),
    kerb: () => null,
  }
  const patio: Look = {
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
  return ({ s }) => {
    if (s < R.door - 2) return boards
    if (s < R.steps) return steps
    if (s < 104) return drive
    if (s < 246) return street
    if (s < 374) return pitch
    if (s >= R.tunnel[0] && s < R.tunnel[1]) return tunnel
    if (s < 604) return base
    if (s < R.drain[0]) return slide
    if (s < R.drain[1]) return drain
    if (s < 838) return beach
    if (s < R.water[1]) return bed
    if (s < 1024) return beach
    if (s < R.garden[1]) return rows
    if (s < 1138) return over
    if (s < 1168) return yard
    if (s < R.patio) return patio
    return s < 1238 ? tiles : boards
  }
}

/** Ground beside the road that is not simply a lawn. */
export const verge: Theme['verge'] = (p, side, foot, land) => {
  const { s } = p
  if (indoorsAt(s)) {
    // The floor runs on to the walls.
    const tile = s >= R.patio && s < 1238
    const color = !tile
      ? pick(PLANKS, p.i)
      : odd(p.i / 2)
        ? '#f7efdd'
        : '#a9c69a'
    const kind = tile ? KIND.tile : KIND.wood
    return [
      [0, foot, color, kind],
      [9, foot, color, kind],
    ]
  }
  const bank = land.bank(p, side)
  const lawn = pick(LAWN, p.i)
  if (s >= 246 && s < 374) {
    // The mower's stripes run on past the touchline.
    const turf = TURF[odd(s / 8) ? 1 : 0]
    return [
      [0, foot - 0.02, turf, KIND.leaf],
      [6, foot - 0.05, turf, KIND.leaf],
      [12, foot - 0.1, turf, KIND.leaf],
      [16, foot - 0.4, lawn, KIND.leaf],
    ]
  }
  if (s >= R.tunnel[0] && s < R.tunnel[1]) {
    // Painted walls as high as the ceiling, then the ground behind them.
    const wall = foot + 7
    return [
      [0, foot - 0.2, ROYAL, KIND.stucco],
      [0.1, foot + 1.2, '#2d5fc9', KIND.stucco],
      [0.15, wall, '#e4e9f2', KIND.stucco],
      [2, wall + 0.2, lawn, KIND.leaf],
      [7, Math.max(bank, wall - 1.5), lawn, KIND.leaf],
      [16, bank - 0.8, lawn, KIND.leaf],
    ]
  }
  if (s >= 376 && s < 446 && bank - foot > 0.5) {
    // Painted walls lead into the dugout and out of it.
    const top = bank + 0.4
    return [
      [0, foot - 0.2, ROYAL, KIND.stucco],
      [0.1, foot + 0.9, GOLD, KIND.stucco],
      [0.12, foot + 1.3, GOLD, KIND.stucco],
      [0.2, Math.max(top, foot + 1.4), ROYAL, KIND.stucco],
      [0.9, Math.max(top, foot + 1.4), CHALK, KIND.plain],
      [6, bank + 0.1, lawn, KIND.leaf],
      [16, bank - 0.8, lawn, KIND.leaf],
    ]
  }
  if (s >= 600 && s < R.drain[0]) {
    // Clay walls hold up the infield beside the slide.
    if (bank - foot < 1) return undefined
    const rung = (out: number, y: number, k: number): Rung => [
      out,
      y,
      pick(CLAY, p.i + k * 3),
      KIND.rock,
    ]
    return [
      rung(0, foot - 0.2, 0),
      rung(0.5, foot + (bank - foot) * 0.5, 1),
      rung(0.8, bank, 2),
      [1.4, bank + 0.2, CHALK, KIND.plain],
      [12, bank, lawn, KIND.leaf],
      [18, bank - 1, lawn, KIND.leaf],
    ]
  }
  if (s >= R.water[0] - 4 && s < R.water[1] + 4) {
    // A muddy shore instead of a cliff.
    const path = side > 0
    const brim = path ? 1 : 0.35
    const mud = (k: number) => pick(MUD, p.i + k * 3)
    return [
      [0, Math.min(foot - 0.2, brim), mud(0), KIND.rock],
      [0.5, Math.min(foot + 2.4, brim - 0.4), mud(1), KIND.rock],
      [0.8, brim - 0.3, mud(2), KIND.rock],
      [path ? 1.8 : 3.4, brim, pick(SAND, p.i), KIND.sand],
      [path ? 4 : 6, Math.max(bank, brim + 0.3), lawn, KIND.leaf],
      [12, bank + 0.6, lawn, KIND.leaf],
      [18, bank - 0.8, lawn, KIND.leaf],
    ]
  }
  return undefined
}

const PICKET = RAILS.picket(CHALK)
const PADS = [ROYAL, ROYAL, CREAM, ROYAL, ROYAL, '#2fa05a'].map((c) =>
  RAILS.block(c, GOLD, 1.3),
)
const HANDRAIL = RAILS.tube(CHALK)

export const rail: Theme['rail'] = ({ s }, side, i) => {
  if (indoorsAt(s) || s >= R.patio - 4) return null
  if (s < R.steps) return HANDRAIL
  if (s < 246) return PICKET
  if (s < 372) return RAILS.party(i)
  if (s >= R.tunnel[0] && s < R.tunnel[1]) return null
  if (s < 600) return PADS[Math.floor(i / 2) % 6]
  if (s < 764) return null
  if (s < R.water[0] - 4) return RAILS.wood
  if (s < R.water[1] + 6) return null
  if (s < R.garden[1]) return RAILS.wood
  return s < 1140 ? null : PICKET
}
