import type { Keys } from '../../../../gp/courses/kit'
import type { GpSample } from '../../../../gp/types'
import { pick } from '../../course'
import { reach } from '../../land'
import { hash, KIND } from '../../mesh'
import { puff } from '../../motes'
import { MOTE, type MoteSpec } from '../../particles'
import { RAILS } from '../../rails'
import type { Look, Rail, Theme } from '../../theme'
import { cast } from './cast'
import { festive } from './festive'
import { plant } from './flora'
import { CREAM, FLUME, LIP, ORANGE, RAIL, RED, SLIDE, TIMBER } from './place'
import { bales } from './hill'
import { fieldAt, hills, keptFree, litHeaters } from './plan'
import { build } from './props'
import { sky } from './sky'
import { front } from './water'
import { row } from './works'

/** Watered lawns in town and along the canal. */
const GRASS = ['#7fae48', '#8ab550', '#76a644', '#93bb58']
/** Dry grass everywhere else, with a little green left at the roadside. */
const GOLD = ['#dcb65c', '#d2a950', '#e4c26c', '#cda048']
const VERGE = ['#c9b355', '#b9b050', '#d3b85a', '#a9ab4c']
const ROCK = ['#c2a27a', '#b5946c', '#cbae88']
const TILTH = ['#a57a4a', '#986f42', '#b08552', '#8f683e']

/** Height of the ground just outside the road, where it leaves road level. */
const land = (near: number): Keys => [
  [264, 1.85],
  [286, 3.2],
  [308, 5.4 + near],
  [330, 7.2 + near],
  [356, 9.2 + near],
  [380, 11.9 + near],
  [402, 14.6 + near],
  [428, 17.6 + near],
  [470, 22.4 + near],
  [500, 24.6],
  [LIP - 1, 25.2],
  // Below the crate the hill falls away, and karts fly over it.
  [LIP + 3, 19.4],
  [560, 14.6],
  [580, 9.6],
  [600, 5],
  [620, 3.2],
  [640, 2.4],
  [FLUME, 1.6],
  [SLIDE, 1],
  [922, 1],
  [942, 1.05],
  [1040, 1.25],
  [1166, 1.05],
  [RAIL - 4, 0.5],
  [RAIL + 8, 0.4],
  [RAIL + 14, 0.65],
]

/** White boards of a farm in good repair. */
const RANCH: Rail = {
  kind: KIND.wood,
  beams: [
    { y0: 0.86, y1: 1.06, thick: 0.1, color: '#fffaf0' },
    { y0: 0.34, y1: 0.54, thick: 0.1, color: '#f4ecdc' },
  ],
  post: { color: '#fff6e6', wide: 0.2, high: 1.3, y: 0.45, out: 0.1 },
  far: [{ y0: 0.3, y1: 1.06, thick: 0.1, color: '#fbf4e6' }],
}
/** Yellow pipes that keep karts off the machines. */
const SAFETY = RAILS.tube('#ffc531', '#3a4152')
const BARRIER = [RED, CREAM].map((c) => RAILS.block(c, ORANGE, 0.85))

function look(): (p: GpSample) => Look {
  const every = (p: GpSample, m: number) => Math.floor(p.s / m) % 2 === 0
  const stripes = (p: GpSample) => (every(p, 4) ? ORANGE : CREAM)
  const street: Look = {
    kind: KIND.road,
    paint: (p, u) =>
      Math.abs(u) < 0.42
        ? pick(['#6a6e78', '#666a74'], p.i * 1.7 + u)
        : pick(['#757a84', '#70757f'], p.i * 2.3 + u),
    kerb: (p) => (Math.abs(p.bank) > 0.03 ? stripes(p) : CREAM),
    line: '#ffd257',
    shoulder: (p, side) => pick(['#dccfb4', '#d5c7aa'], p.i * 3 + side),
    shoulderKind: KIND.plain,
  }
  const floor: Look = {
    kind: KIND.plain,
    paint: (p, u, lane) =>
      pick(
        lane % 2 ? ['#ead9b6', '#e4d2ad'] : ['#f2e3c4', '#ecdcba'],
        p.i * 1.3 + u,
      ),
    kerb: () => null,
    line: null,
    shoulder: () => '#ffd24a',
    shoulderKind: KIND.plain,
  }
  const dirt: Look = {
    kind: KIND.rock,
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.4) < 0.16
        ? pick(['#bf8f58', '#b98a54'], p.i)
        : pick(['#d3a76c', '#cba067', '#d9ae74'], p.i * 1.3 + u * 5),
    kerb: (p) => (Math.abs(p.bank) > 0.05 ? stripes(p) : null),
    line: null,
    shoulder: (p, side) =>
      (side < 0 ? p.leftShoulder : p.rightShoulder) > 2
        ? pick(['#e2bd7c', '#d9b371'], p.i)
        : pick(VERGE, p.i * 3 + side),
  }
  const crate: Look = {
    kind: KIND.wood,
    // Swept clean on the frosty night, so that its arrows can be read.
    glow: 0.05,
    paint: (p, u) => {
      // Arrows run up to the lip.
      const v = (p.s + Math.abs(u) * 6) % 9
      return p.s > LIP - 30 && v < 2.8 && Math.abs(u) < 0.95
        ? ORANGE
        : TIMBER[p.i % 4]
    },
    kerb: (p) => (every(p, 4) ? RED : CREAM),
    line: null,
    shoulder: () => '#a8703f',
  }
  const ramp: Look = {
    ...crate,
    paint: (p, u) => (Math.abs(u) > 0.8 ? ORANGE : TIMBER[p.i % 4]),
  }
  const channel: Look = {
    kind: KIND.wood,
    paint: (p) => ['#a9713f', '#9a6638', '#b57d49'][p.i % 3],
    kerb: () => null,
    line: null,
    shoulder: () => '#8f5f36',
  }
  const bed: Look = {
    kind: KIND.rock,
    paint: (p, u) =>
      pick(['#a9c9bb', '#9fc0b3', '#b3d0c0'], p.i * 0.5 + Math.round(u * 2)),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(['#93b8aa', '#8bb0a3'], p.i + side),
  }
  const grove: Look = {
    ...dirt,
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.5) < 0.2
        ? pick(['#a97e4e', '#a4794a'], p.i)
        : pick(['#bd9360', '#b58b59', '#c39a68'], p.i * 1.3 + u * 5),
  }
  const olive: Look = {
    ...street,
    paint: (p, u) =>
      Math.abs(u) < 0.42
        ? pick(['#74736f', '#6f6e6a'], p.i * 1.7 + u)
        : pick(['#807e78', '#7b7973'], p.i * 2.3 + u),
    kerb: (p) => (every(p, 4) ? '#7f9a2e' : CREAM),
    shoulder: (p, side) => pick(VERGE, p.i * 3 + side),
    shoulderKind: KIND.leaf,
  }
  return (p) => {
    const s = p.s
    if (s >= 160 && s < 272) return floor
    if (s >= 272 && s < 510) return dirt
    if (s >= 510 && s < LIP + 2) return crate
    if (s >= FLUME && s < SLIDE + 8) return channel
    if (s >= SLIDE && s < 922) return bed
    if (s >= 922 && s < 1040) return grove
    if (s >= 1166 && s < RAIL) return ramp
    if (s >= 1040 && s < 1200) return olive
    return street
  }
}

const PETAL: MoteSpec = {
  kind: MOTE.petal,
  color: '#fff4f0',
  size: 0.06,
  life: 5,
  fall: 0.55,
  drag: 0.9,
}
const DUST_LIGHT = {
  ...puff('#ffdf9e', 1.7, 3.2, 0.13),
  grow: 1.4,
  fall: -0.1,
  drag: 0.8,
}
const BREATH = { ...puff('#eaf4ff', 0.13, 0.7, 0.3), grow: 0.7, fall: -0.4 }
const SMUDGE = {
  ...puff('#8a7f96', 0.7, 3, 0.26),
  grow: 1.8,
  fall: -1.1,
  drag: 0.7,
}
const DROPS: MoteSpec = {
  kind: MOTE.puff,
  color: '#e8fbff',
  size: 0.16,
  life: 1,
  grow: 0.3,
  fall: 9,
  drag: 0.4,
  alpha: 0.9,
}
const GUST: MoteSpec = {
  kind: MOTE.spark,
  color: '#e6f4ff',
  size: 0.1,
  life: 0.7,
  fall: 0,
  drag: 0,
  alpha: 0.7,
}
const EARTH = {
  ...puff('#d9a765', 1.1, 1.1, 0.34),
  grow: 1.6,
  fall: 0.4,
  drag: 1.6,
}
const CLOD: MoteSpec = {
  kind: MOTE.clod,
  color: '#8a5a30',
  size: 0.16,
  life: 0.9,
  fall: 13,
  drag: 0.3,
}
const JUICE: MoteSpec = {
  kind: MOTE.puff,
  color: '#ffa62e',
  size: 0.26,
  life: 0.8,
  grow: 0.3,
  fall: 14,
  drag: 0.4,
  alpha: 0.95,
}

export const lindsay: Theme = {
  key: 'lindsay',
  land: { left: land(0.2), right: land(-0.2), hills },
  tones: { grass: VERGE, woods: GOLD, rock: ROCK, cliff: ROCK },
  look,
  verge(p, side, foot, land) {
    const s = p.s
    const lat = side * reach(p, side)
    const at = (out: number) =>
      land.height(
        p.x - p.nx * (lat + side * out),
        p.z - p.nz * (lat + side * out),
      )
    const pave = pick(['#d8c9a8', '#dccdae', '#d3c3a1'], p.i * 2.1 + side)
    const lawn = pick(GRASS, p.i + side)
    if (s < 112 || s >= 1212)
      // Pavements and small front gardens.
      return [
        [0, foot + 0.02, '#e9dfc8', KIND.plain],
        [0.4, foot + 0.18, '#e9dfc8', KIND.plain],
        [4.4, foot + 0.16, pave, KIND.plain],
        [9, foot + 0.02, lawn, KIND.leaf],
        [15, at(15) - 0.6, lawn, KIND.leaf],
      ]
    if (s >= 158 && s < 274)
      return [
        [0, foot, '#b9b3a8', KIND.plain],
        [2.7, foot, '#c9b48a', KIND.plain],
        [9, foot - 0.12, '#cdb287', KIND.rock],
        [16, at(16) - 0.7, '#cdb287', KIND.rock],
      ]
    if (s >= SLIDE && s < 940) {
      // A lined canal, with a road for its keeper along the top.
      const top = Math.max(1.1, foot + 0.1)
      const sunk = foot < 0.2
      return [
        [0, foot - 0.1, '#9fcabd', KIND.stucco],
        [0.5, sunk ? foot * 0.1 + 0.18 : foot, '#dfe2d0', KIND.stucco],
        [0.9, top, '#f0e8d6', KIND.stucco],
        [2, top + 0.05, '#e6dfcd', KIND.plain],
        [6.4, top - 0.05, '#cfb585', KIND.rock],
        [11, Math.max(at(11), 0.7), lawn, KIND.leaf],
        [18, at(18) - 0.7, lawn, KIND.leaf],
      ]
    }
    return undefined
  },
  rail(p, side, i, bend) {
    const s = p.s
    if (s >= 158 && s < 274)
      return s < 168 || s > 270
        ? BARRIER[(i >> 1) % 2]
        : side < 0
          ? SAFETY
          : null
    if (s >= 500 && s < 936) return null
    if (s >= 1164 && s < RAIL + 8) return null
    if (bend) return RAILS.arrows(i)
    if (s < 112 || s >= 1212) return RAILS.picket()
    return RANCH
  },
  spans: [
    // Karts only ever fly here: the ground is the orchard far below.
    { s0: LIP + 1, s1: FLUME, body: 'none', open: true },
    { s0: FLUME, s1: SLIDE + 2, v1: SLIDE, body: 'none', aloft: true },
    { s0: RAIL, s1: RAIL + 8, body: 'none', open: true },
  ],
  ground(x, z, { d, y, steep, seed }) {
    const [e, n] = [x, -z]
    if (steep) return { color: pick(ROCK, seed), kind: KIND.rock }
    // Swept yards round the packing house.
    if (e > 24 && e < 164 && n > 122 && n < 164)
      return { color: pick(['#cdb287', '#c7ab7f'], seed), kind: KIND.rock }
    if (e > -34 && e < 40 && n > -66 && n < 122)
      return { color: pick(GRASS, seed), kind: KIND.leaf }
    // Bare tilled earth between the rows, golden grass on open ground.
    if (fieldAt(e, n, 3) && !keptFree(e, n))
      return { color: pick(TILTH, seed), kind: KIND.sand }
    // The banks of the canal are the only green ones out here.
    if (d < 14 && e < -40 && y < 3 && n > -90)
      return { color: pick(GRASS, seed), kind: KIND.leaf }
    return { color: pick(GOLD, seed), kind: KIND.leaf }
  },
  clearings: [],
  deck: () => ({
    tones: ['#e3b46e', '#dcab64', '#e9bd7a'],
    edge: '#3f8f6a',
    kind: KIND.wood,
  }),
  block(stage, b) {
    // The siphon and the pier are drawn with the canal.
    if (b.look === 'row') row(stage, b)
    if (b.look === 'hay') bales(stage, (b.s0 + b.s1) / 2, (b.lat0 + b.lat1) / 2)
    return true
  },
  plant,
  build,
  festive,
  cast,
  water: {
    front,
    fog: { color: '#2aa7a8', near: 4, far: 74 },
    wide: () => 0.7,
    // Streaks where the slide pours in, and a line below the gates.
    foam: (s, edge) =>
      Math.max(0, 1 - Math.abs(s - 774) / 12) *
        (0.28 + 0.24 * Math.sin(edge * 1.3)) +
      (s > 868 && s < 880 ? 0.4 : 0),
  },
  sky,
  fx({ track, caps, motes, chance }) {
    const rate = caps.phone ? 0.4 : 1
    const some = () => Math.random() - 0.5
    return {
      hazard(p, f) {
        if (p.look === 'spray') {
          for (let i = 0; i < 2; i++)
            if (p.active && chance(38 * rate, f.dt)) {
              const a = f.t * 2.2 + i * Math.PI
              const v = 3 + Math.random() * 7
              motes.add(
                DROPS,
                p.x + Math.cos(a) * 1.5,
                p.y + 1.5,
                p.z + Math.sin(a) * 1.5,
                Math.cos(a) * v,
                4.5,
                Math.sin(a) * v,
              )
            }
          return true
        }
        if (p.look === 'fan') {
          // Wind that can be seen: streaks across the road.
          const n = track.samples.length
          const i = Math.round((p.s + some() * p.halfLength * 2) / 2)
          const q = track.samples[((i % n) + n) % n]
          const way = Math.sign(p.vLat) || 1
          const many = p.active ? 60 : p.cue ? 14 : 0
          if (many && chance(many * rate, f.dt)) {
            const lat = way * -(4 + Math.random() * 9)
            motes.add(
              GUST,
              q.x - q.nx * lat,
              q.y + 0.4 + Math.random() * 2.4,
              q.z - q.nz * lat,
              -q.nx * way * 17,
              0,
              -q.nz * way * 17,
              1.4,
            )
          }
          return true
        }
        if (p.look === 'orange' && p.active) {
          // It thunders down: earth flies wherever it lands.
          const low = p.y - p.ground < 0.5
          if (chance((low ? 70 : 8) * rate, f.dt)) {
            const a = Math.random() * 6.3
            const r = p.radius * 0.8
            const [x, z] = [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r]
            motes.add(
              EARTH,
              x,
              p.ground + 0.3,
              z,
              Math.cos(a) * 3,
              1.6,
              Math.sin(a) * 3,
            )
          }
          if (low && chance(22 * rate, f.dt))
            motes.burst(CLOD, 2, p.x, p.ground + 0.4, p.z, 5, 5)
          return false
        }
        if (p.look === 'bigolive' || p.look === 'ducks') return false
        if (p.look === 'juicer') {
          if (p.active && p.u > 0.27 && p.u < 0.42)
            motes.burst(JUICE, 3, p.x, p.y + 0.5, p.z, 6, 4)
          return true
        }
        return ['ice', 'fast', 'slow', 'gate'].includes(p.look ?? '')
      },
      ambient(karts, f) {
        for (const k of karts) {
          const x = k.x + k.vx * 0.9 + some() * 26
          const z = k.z + k.vz * 0.9 + some() * 26
          const dry = k.y > -0.4
          if (f.lap === 1 && dry && chance(9 * rate, f.dt))
            motes.add(
              PETAL,
              x,
              k.y + 2 + Math.random() * 5,
              z,
              1.4 + some(),
              -0.3,
              0.8 + some(),
            )
          if (f.lap === 2 && dry && chance(5 * rate, f.dt))
            motes.add(
              DUST_LIGHT,
              x,
              k.y + 0.6 + Math.random() * 3,
              z,
              1.2,
              0.1,
              0.5,
            )
          if (f.lap < 3) continue
          if (
            dry &&
            Math.sin(f.t * 3.4 + k.seat) > 0.55 &&
            chance(16 * rate, f.dt)
          )
            motes.add(
              BREATH,
              k.x + Math.sin(k.yaw) * 0.5,
              k.y + 1.15,
              k.z - Math.cos(k.yaw) * 0.5,
              k.vx * 0.75,
              0.5,
              k.vz * 0.75,
            )
          // Smoke of the heaters lies over the rows.
          if (chance(5 * rate, f.dt)) {
            const h = litHeaters(track)
              .flat()
              .find(
                ([hx, , hz]) =>
                  Math.hypot(hx - x, hz - z) < 14 && Math.random() < 0.5,
              )
            if (h) motes.add(SMUDGE, h[0], h[1] + 0.9, h[2], 0.6, 0.5, 0.3)
          }
        }
      },
    }
  },
}
