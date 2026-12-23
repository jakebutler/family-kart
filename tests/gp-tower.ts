import {
  buildPlan,
  coinRows,
  type Keys,
  PLAIN,
} from '../packages/gp/courses/kit'
import { hazards } from '../packages/gp/mobs'
import { GP_ZONE, type GpBlock } from '../packages/gp/types'

/**
 * A course that has everything awkward at once: a cabin with seats, a tower
 * that winds round two and a quarter times with 5.5 m between its floors, a
 * leap from its roof onto a road, and two pools at different heights.
 */
export const TOWER = {
  lap: 1130,
  cabin: [22, 82],
  spiral: [165, 448],
  /** Metres of road for one turn of the spiral, which is one floor. */
  turn: 125.7,
  rise: 5.5,
  roof: 472,
  landing: 502,
  pool: [672, 804],
  leap: 930,
  pond: [950, 1005],
} as const

const seats: GpBlock[] = []
for (const s of [30, 46, 62]) {
  seats.push({ s0: s, s1: s + 8, lat0: -8, lat1: -4.6, look: 'seat' })
  seats.push({ s0: s, s1: s + 8, lat0: -1.2, lat1: 1.2, look: 'seat' })
  seats.push({ s0: s, s1: s + 8, lat0: 4.6, lat1: 8, look: 'seat' })
}

// The way in passes under the first floor, so it dips and starts to climb early.
const FOOT = 150
const top = ((448 - FOOT) / TOWER.turn) * TOWER.rise - 2
const Y: Keys = [
  [0, 0],
  [105, 0],
  [135, -2],
  [FOOT, -2],
  [448, top],
  [TOWER.roof, top],
  [TOWER.roof + 2, top - 0.4],
  [TOWER.landing, 0.5],
  [653, 0.5],
  [670, 3.8],
  [692, -2.5],
  [775, -2.5],
  [804, 3.9],
  [843, 0.5],
  [898, 0.5],
  [TOWER.leap, 8],
  [TOWER.leap + 2, 7.6],
  [952, -4],
  [984, -4],
  [1008, 0.5],
  [TOWER.lap, 0],
]

const coins = coinRows()
coins.row(6, 190, 40, (i) => (i % 2 ? 2 : -2))
coins.row(4, 700, 8, () => 0)

export const towerCourse = buildPlan({
  key: 'tower',
  name: 'Test Tower',
  lap: TOWER.lap,
  legs: [
    { len: 100 },
    { len: 65, flex: true },
    { r: 20, deg: 810 },
    { len: 150 },
    { r: 35, deg: 90 },
    { len: 190 },
    { r: 35, deg: 90 },
    { len: 135, flex: true },
    { r: 35, deg: 90 },
    { len: 40 },
  ],
  y: Y,
  soft: [
    [0, 4],
    [460, 4],
    [TOWER.roof, 1],
    [510, 4],
    [920, 4],
    [TOWER.leap, 1],
    [940, 4],
    [TOWER.lap, 4],
  ],
  left: [
    [0, 8],
    [90, 8],
    [160, 6],
    [472, 6],
    [500, 9],
    [TOWER.lap, 8],
  ],
  right: [
    [0, 8],
    [90, 8],
    [160, 6],
    [472, 6],
    [500, 9],
    [TOWER.lap, 8],
  ],
  attr(s) {
    const a = { ...PLAIN }
    if (s > 160 && s < TOWER.roof) {
      a.leftShoulder = a.rightShoulder = 0.6
      a.level = 1
    }
    for (const [lip, end] of [
      [TOWER.roof, TOWER.landing],
      [TOWER.leap, 950],
    ])
      if (s >= lip && s < end) a.zones |= GP_ZONE.glide | GP_ZONE.fall
    for (const [s0, s1] of [TOWER.pool, TOWER.pond])
      if (s >= s0 && s < s1) {
        a.zones |= GP_ZONE.water
        a.surface = 'water'
        a.level = -1
      }
    return a
  },
  // Leaning floors would come closer together at their edges.
  flat: (s) => s > 140 && s < TOWER.roof,
  fittings: {
    ramps: [],
    glide: [
      { s: TOWER.roof, vy: 3.4 },
      { s: TOWER.leap, vy: 3 },
    ],
    updrafts: [],
    rings: [
      { s: 500, lateral: 2, y: 11, radius: 2.7 },
      { s: 540, lateral: -2, y: 8, radius: 2.7 },
      { s: 960, lateral: 0, y: 7, radius: 2.7 },
    ],
    pads: [{ s: 560, lateral: 0, halfW: 1.7, halfL: 2.3 }],
    water: [
      { s0: TOWER.pool[0], s1: TOWER.pool[1], yMin: -3, yMax: 3 },
      { s0: TOWER.pond[0], s1: TOWER.pond[1], yMin: -5, yMax: -1 },
    ],
    falls: [
      { s0: TOWER.roof, s1: TOWER.landing, drop: 6 },
      { s0: TOWER.leap, s1: 950, drop: 6 },
    ],
    boxes: [
      { id: 0, s: 110, lanes: [-5, -1.7, 1.7, 5] },
      { id: 1, s: 240, lanes: [-3, 0, 3] },
      { id: 2, s: 365, lanes: [-3, 0, 3] },
      { id: 3, s: 620, lanes: [-6, -2, 2, 6] },
      { id: 4, s: 870, lanes: [-5, -1.7, 1.7, 5] },
    ],
    coins: coins.coins,
    checkpoints: [
      { s: 0, kind: 'arm' },
      { s: 300, kind: 'split' },
      { s: 590, kind: 'split' },
      { s: 880, kind: 'split' },
      { s: 0, kind: 'lap' },
    ],
    hazards: hazards([
      // Tall enough to reach the floor above, if nobody checked.
      { kind: 'patrol', look: 'monk', s: 215, wide: 4, every: 5, tall: 9 },
      {
        kind: 'roll',
        look: 'barrel',
        s: 430,
        s1: 330,
        r: 1,
        tall: 8,
        every: 14,
        lanes: [-3, 3],
      },
      { kind: 'cross', look: 'cart', s: 590, every: 11 },
      { kind: 'spring', look: 'mat', s: 1050, lat: 4 },
    ]),
    decks: [],
    blocks: seats,
    currents: [],
    air: [
      { s0: TOWER.roof - 6, s1: 590, ceil: [[TOWER.roof, 20]] },
      { s0: TOWER.leap - 6, s1: 1000, ceil: [[TOWER.leap, 15]] },
    ],
    sections: [
      { key: 'cabin', name: 'Cabin', s0: 0, s1: 100 },
      { key: 'tower', name: 'Tower', s0: 100, s1: TOWER.roof },
      { key: 'flight', name: 'Flight', s0: TOWER.roof, s1: 653 },
      { key: 'pool', name: 'Pool', s0: 653, s1: 898 },
      { key: 'home', name: 'Home', s0: 898, s1: TOWER.lap },
    ],
  },
  tour: [],
})
