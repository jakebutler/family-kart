import type { Keys } from '../../../../gp/courses/kit'
import { spanOf } from '../../../../gp/track'
import type { GpSample, GpTrack } from '../../../../gp/types'
import { median, pick } from '../../course'
import { KIND } from '../../mesh'
import { MIST } from '../../motes'
import { RAILS } from '../../rails'
import { reach } from '../../land'
import type { Look, Theme } from '../../theme'
import { cast, fixtures } from './cast'
import { festive } from './festive'
import { plant } from './flora'
import { build, CLEARINGS } from './props'
import { sky } from './sky'
import { behind, FALLS, foam, front } from './water'

const RED = '#e5382f'
const CREAM = '#fff3dc'
const GRASS = ['#4f9a3c', '#5aa843', '#458c38', '#67b34a']
const FOREST = ['#2f7038', '#377d3d', '#2a6635', '#418a42']
const ROCK = ['#7f747b', '#8a7d80', '#746a73', '#938685']
const CANYON = ['#93705c', '#a07a62', '#876554', '#ad8769']
const SAND = ['#d8c088', '#cdb27a', '#e2cd98']

/** Height of the ground just outside the road, where it leaves road level. */
const LEFT: Keys = [
  [172, -1.7],
  [196, 5.5],
  [228, 7],
  [300, 6],
  [340, 4],
  [356, -1.6],
  [376, -2.6],
  [388, -6],
  [398, -6],
  [412, -1.4],
  [424, -2],
  [444, -7.4],
  [476, -6],
  [492, 1],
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
const RIGHT: Keys = [
  [172, -1.7],
  [196, 4],
  [228, 5],
  [300, 7],
  [340, 6],
  [356, -1.6],
  [376, -2.6],
  [388, -6],
  [398, -6],
  [412, -1.4],
  [424, -2],
  [444, -7.4],
  [476, -6],
  [492, 0],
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
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.32) < 0.14
        ? '#8a5836'
        : pick(['#b17a48', '#a87243', '#b9834f'], p.i * 1.3 + u * 5),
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
    paint: (p, u) => {
      // Arrows of light point at the lip.
      const v = (p.s + Math.abs(u) * 5) % 8
      return v < 2.6 && Math.abs(u) < 0.9 ? '#ffd24a' : planks.paint(p, u, 0)
    },
    kerb: (p) => stripes(p),
  }
  const bed: Look = {
    kind: KIND.rock,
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
  land: { left: LEFT, right: RIGHT },
  tones: { grass: GRASS, woods: FOREST, rock: ROCK, cliff: CANYON },
  look,
  rail(p, _side, i, bend) {
    if (p.s >= 654 && p.s < 982) return null
    if (p.s >= 416 && p.s < 520) return RAILS.trestle
    if (bend) return RAILS.arrows(i)
    return p.s < 102 || p.s >= 1060 ? RAILS.party(i) : RAILS.wood
  },
  spans: [{ s0: 416, s1: 520, v0: 420, v1: 506, body: 'timber' }],
  clearings: CLEARINGS,
  block(stage, b) {
    if (b.look !== 'cedar') return false
    median(stage, b, FOREST)
    return true
  },
  plant,
  build,
  festive,
  fixtures,
  cast,
  water: { foam, behind, front },
  sky,
  fx({ track, caps, motes, chance }) {
    const pool = track.samples[Math.round((FALLS.s0 + FALLS.s1) / 4)]
    return {
      ambient(karts, f) {
        // Spray hangs where the falls meet the pool.
        const close = karts.some((k) => k.wrapS > 640 && k.wrapS < 880)
        if (!close || !chance(caps.phone ? 5 : 13, f.dt)) return
        const p = track.samples[pool.i + Math.round((Math.random() - 0.5) * 18)]
        const lat = -reach(p, -1) + 1.4 + Math.random() * 3
        motes.add(
          MIST,
          p.x - p.nx * lat,
          0.6 + Math.random(),
          p.z - p.nz * lat,
          p.nx * -2.4,
          1.8,
          p.nz * -2.4,
        )
      },
    }
  },
}
