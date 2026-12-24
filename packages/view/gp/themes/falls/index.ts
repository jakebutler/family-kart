import { spanOf } from '../../../../gp/track'
import type { GpSample, GpTrack } from '../../../../gp/types'
import { pick } from '../../course'
import { KIND, noise2 } from '../../mesh'
import { RAILS } from '../../rails'
import type { Look, Theme } from '../../theme'
import { cast, fixtures } from './cast'
import { festive } from './festive'
import { fx } from './fx'
import { plant } from './flora'
import {
  CLIFF as CANYON,
  FOREST,
  GRASS,
  ground,
  hills,
  LEFT,
  RIGHT,
  ROCK,
  verge,
} from './ground'
import { isle } from './isle'
import { build, CLEARINGS } from './props'
import { sky } from './sky'
import { stack } from './stacks'
import { behind, churn, foam, front, wide } from './water'

const RED = '#e5382f'
const CREAM = '#fff3dc'
const SAND = ['#d8c088', '#cdb27a', '#e2cd98']

function look(track: GpTrack): (p: GpSample) => Look {
  const every = (p: GpSample, m: number) => Math.floor(p.s / m) % 2 === 0
  const stripes = (p: GpSample) => (every(p, 4) ? RED : CREAM)
  const asphalt: Look = {
    kind: KIND.road,
    paint: (p, u) =>
      Math.abs(u) < 0.42
        ? pick(['#565f70', '#525b6c'], p.i * 1.7 + u)
        : pick(['#626c7d', '#5d6778'], p.i * 2.3 + u),
    kerb: (p) => (Math.abs(p.bank) > 0.03 ? stripes(p) : CREAM),
    line: '#ffe9b0',
    shoulder: (p, side) =>
      (side < 0 ? p.leftShoulder : p.rightShoulder) > 2
        ? pick(['#a7d25a', '#98c64f'], p.i)
        : pick(GRASS, p.i * 3 + side),
  }
  const dirt: Look = {
    kind: KIND.rock,
    // Dry in the sun, and dark where it stays damp. Wheels draw the ruts.
    paint: (p) =>
      ['#a9764a', '#a27047', '#9a6942', '#92623d'][
        Math.floor(noise2(p.s / 26, 3.3) * 3.99)
      ],
    kerb: (p) => (Math.abs(p.bank) > 0.05 ? stripes(p) : null),
    line: null,
    shoulder: (p, side) =>
      (side < 0 ? p.leftShoulder : p.rightShoulder) > 2
        ? pick(['#c99a5b', '#bf8f50'], p.i)
        : pick(FOREST, p.i * 3 + side),
  }
  const planks: Look = {
    kind: KIND.wood,
    paint: (p) => ['#c98d52', '#b97c44', '#d49a5e'][p.i % 3],
    kerb: () => '#8f5a33',
    line: null,
    shoulder: () => '#8f5a33',
  }
  const leap: Look = {
    ...planks,
    // Arrows point at the lip: one cell of the road for each step sideways.
    paint: (p, u) =>
      (p.i + Math.round(Math.abs(u) * 2.5)) % 4 ? '#b97c44' : '#ffd24a',
    kerb: (p) => stripes(p),
    worn: 0.2,
  }
  const bed: Look = {
    kind: KIND.sand,
    paint: (p, u) => pick(SAND, p.i * 1.9 + Math.round(u * 6)),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(['#8d9a72', '#7d8a68'], p.i + side),
  }
  const cliff: Look = {
    ...bed,
    paint: (p, u) => pick(CANYON, p.i * 1.1 + Math.round(u * 5)),
    shoulder: (p, side) => pick(CANYON, p.i * 1.3 + side),
  }
  const yard: Look = {
    ...asphalt,
    kind: KIND.road,
    paint: (p, u) =>
      Math.abs(u) < 0.42
        ? pick(['#6b6a6c', '#656468'], p.i + u)
        : pick(['#7a7672', '#827d76'], p.i * 2.1 + u),
    shoulder: (p, side) => pick(['#d9b677', '#cfa967'], p.i * 3 + side),
  }
  const timber = spanOf(track, 'timber')
  const creek = spanOf(track, 'creek')
  const trestle = spanOf(track, 'trestle')
  const mill = spanOf(track, 'mill')
  const flights = spanOf(track, 'leap')
  const lip = track.glide[0].s
  const water = track.water[0]
  return (p) => {
    const s = p.s
    if (s >= timber.s0 && s < creek.s0) return dirt
    if (s >= creek.s0 && s < creek.s1) return s < 368 ? dirt : planks
    if (s >= trestle.s0 && s < trestle.s1) return planks
    if (s >= flights.s0 && s < lip) return leap
    if (s >= lip && s < water.s0 + 6) return cliff
    if (s >= water.s0 && s < water.s1) return bed
    if (s >= mill.s0 && s < mill.s1) return yard
    return asphalt
  }
}

export const falls: Theme = {
  key: 'falls',
  land: { left: LEFT, right: RIGHT, hills },
  tones: { grass: GRASS, woods: FOREST, rock: ROCK, cliff: CANYON },
  look,
  verge,
  ground,
  rail(p, _side, i, bend) {
    if (p.s >= 654 && p.s < 982) return null
    if (p.s >= 416 && p.s < 520) return RAILS.trestle
    if (bend) return RAILS.arrows(i)
    return p.s < 102 || p.s >= 1060 ? RAILS.party(i) : RAILS.wood
  },
  spans: [{ s0: 416, s1: 520, v0: 420, v1: 506, body: 'timber' }],
  clearings: CLEARINGS,
  block(stage, b) {
    if (b.look !== 'cedar') {
      stack(stage, b)
      return true
    }
    isle(stage, b)
    return true
  },
  plant,
  build,
  festive,
  fixtures,
  cast,
  water: { foam, wide, behind, front, churn },
  sky,
  fx,
}
