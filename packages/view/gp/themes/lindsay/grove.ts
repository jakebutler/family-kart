// Thousand Tree Grove: a field without a road. White trunks in rows, bright
// grass between them, bare earth below them, and orange trees to the horizon.
import { sampleAt } from '../../course'
import { PLANTS } from '../../foliage'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import { car } from '../../town'
import { crowd, folk } from './folk'
import { heap } from './fruit'
import {
  AISLE,
  INK,
  ORANGE,
  pickOf,
  POND,
  TIMBER,
  TRACTOR,
  TREES,
  WHITE,
} from './place'
import { across, roadSite, sweep } from './sweep'
import { duck, machine, olive, pump } from './works'

/** Grass in the alleys: three greens that take turns. */
const MOWN = ['#8cc152', '#7fb548', '#99cc5c', '#86bb4d'] as const
const EARTH = ['#a5713f', '#99673a', '#b07b47', '#935f35'] as const
const YARD = ['#d9b57a', '#d0ab70', '#e1bf86'] as const

/** Where each row of trees runs at a station, or none. */
export function rowsAt(s: number): number[] {
  if (s > 842 && s < 948) {
    if (Math.abs(s - TRACTOR) < 4.6) return []
    return [-3, -2, -1, 0, 1, 2].map((k) => (k + 0.5) * AISLE)
  }
  if (s > 988 && s < 1090) {
    const i = (s - 996) / 14
    return [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].flatMap((k) => {
      const lat = k * 9.4 + (i - 3) * 3.4
      const wet = s > POND.s0 - 9 && s < POND.s1 + 9 && lat < POND.lat1 + 2.5
      return Math.abs(lat) < 24.5 && !wet ? [lat] : []
    })
  }
  return []
}

/** Wind machines, with their blades far above the crowns: station and lat. */
export const MACHINES: readonly (readonly [number, number])[] = [
  [866, -31],
  [946, 31],
  [992, -31],
  [1040, 32],
  [1100, 24],
]
export const PUMP = { s: 1044, lat: -20 }

/** The field itself, painted finer than any road. */
function* field(stage: Stage) {
  const from = 836
  const to = 1122
  const cols = 27
  for (let a = from; a < to; a += 40) {
    sweep(
      stage,
      a,
      Math.min(to, a + 40),
      (_, p) =>
        Array.from({ length: cols + 1 }, (_, k) => {
          const u = (k / cols) * 2 - 1
          return [u < 0 ? -u * -p.leftW : u * p.rightW, 0.03] as const
        }),
      (s, k) => {
        const p = sampleAt(stage.track, s)
        const u = ((k + 0.5) / cols) * 2 - 1
        const lat = u < 0 ? -u * -p.leftW : u * p.rightW
        const seed = Math.floor(s / 2) * 3.1 + k * 7.7
        const rows = rowsAt(s + 1)
        if (!rows.length) {
          const edge = s < 850 || s > 1090
          return pickOf(edge && Math.abs(u) > 0.5 ? MOWN : YARD, seed)
        }
        const near = Math.min(...rows.map((r) => Math.abs(r - lat)))
        if (near < 1.75) return pickOf(EARTH, seed)
        // Two mown stripes in each alley show the way.
        const which = rows.filter((r) => r < lat).length
        return MOWN[(which + (hash(seed) > 0.8 ? 2 : 0)) % 4]
      },
      { step: 2, long: 4, kind: KIND.dirt },
    )
    yield 'field'
  }
}

/** A trunk painted white, as growers do, under a crown that clears a kart. */
function orchard(stage: Stage) {
  TREES.forEach(({ s, lat }, i) => {
    across(
      stage,
      s,
      (b, far) => {
        b.kind = KIND.plain
        b.tube(
          '#fffdf4',
          0,
          -0.2,
          0,
          0.42,
          0.04,
          2.5,
          0,
          0.27,
          far ? 5 : 10,
          false,
        )
        b.kind = KIND.bark
        b.tube('#7a5a3e', 0.04, 2.2, 0, 0.28, 0.1, 3.4, 0.1, 0.2, 6, false)
        b.kind = KIND.plain
        const size = 1.02 + hash(i * 3.3) * 0.16
        b.stamp(i % 3 ? PLANTS.orange : PLANTS.blossom, {
          x: 0,
          y: 1.35,
          z: 0,
          size: [size * 1.06, size * 0.96, size * 1.06],
          turn: hash(i * 7.1) * 6.3,
        })
        if (far) return
        // What has fallen lies round the foot.
        heap(b, 0, 0, 1.3, 1.3, 0.1, 0.16, i, -0.04)
      },
      lat,
    )
    const at = roadSite(stage, s, lat)
    stage.land.cast(at.x, at.z, 2.6, 3.4, 0.45)
  })
}

/** Places of the smudge pots: in the rows, between the trunks. */
export function pots(): { s: number; lat: number }[] {
  const out: { s: number; lat: number }[] = []
  for (let s = 850; s < 1090; s += 7)
    for (const lat of rowsAt(s)) {
      if (
        TREES.some((t) => Math.abs(t.s - s) < 2.4 && Math.abs(t.lat - lat) < 2)
      )
        continue
      if (hash(s * 3 + lat) < 0.12) continue
      out.push({ s, lat })
    }
  return out
}

function pot(b: Bag, far: boolean) {
  b.kind = KIND.steel
  lathe(
    b,
    '#7b4a38',
    0,
    0,
    0,
    [
      [0.5, 0],
      [0.52, 0.42],
      [0.17, 0.56],
      [0.26, 1.3],
    ],
    far ? 5 : 10,
  )
  b.kind = KIND.plain
}

/** The pond on the inside of the second bend, with its mill and its ducks. */
function pond(stage: Stage) {
  const { s0, s1, lat0, lat1 } = POND
  const mid = (s0 + s1) / 2
  const edge = (s: number) => {
    const u = (s - mid) / (s1 - mid)
    return lat1 - 1 - 3 * u ** 4
  }
  sweep(
    stage,
    s0,
    s1,
    (s) => [
      [lat0 - 1, 0.5],
      [(lat0 + lat1) / 2, 0.5],
      [edge(s), 0.5],
    ],
    (s, k) => pickOf(['#4cb3bd', '#5bc0c6', '#43a7b3', '#68cad0'], s + k * 3),
    { step: 2, long: 4, kind: KIND.gloss },
  )
  // A rim of round stones that is easy to see.
  sweep(
    stage,
    s0,
    s1,
    (s) => [
      [edge(s), 0.4],
      [edge(s) + 0.1, 1],
      [edge(s) + 1, 1],
      [edge(s) + 1.1, -0.1],
    ],
    (s, k) =>
      k === 1 ? pickOf(['#f2ead8', '#e8dfcb', '#faf3e4'], s) : '#cfc4ad',
    { step: 2, long: 4, kind: KIND.concrete },
  )
  for (const s of [s0, s1])
    across(stage, s, (b) => {
      b.kind = KIND.concrete
      b.box('#e8dfcb', (lat0 + lat1) / 2 - 1.5, 0.4, 0, lat1 - lat0 - 2, 1.2, 1)
      b.kind = KIND.plain
    })
  for (const [s, lat, k, cool] of [
    [1024, -17, 0.9, 0],
    [1029, -18.6, 0.5, 0],
    [1033, -17.4, 0.5, 0],
    [1062, -19, 1.3, 1],
  ])
    stage.stand(
      { ...roadSite(stage, s, lat, 0.5), yaw: s },
      (b, far) => duck(b, far, !!cool),
      k,
    )
  // Cattails along the water.
  for (let s = s0 + 4; s < s1 - 3; s += 3.4) {
    const at = roadSite(stage, s, edge(s) - 1.4, 0.3)
    stage.close(at, (b) => {
      b.stamp(PLANTS.reeds, { size: 1.5 + hash(s) * 0.8 })
    })
  }
  const mill = roadSite(stage, PUMP.s, PUMP.lat, 0.3)
  stage.stand(mill, pump, 0.9)
  stage.letter(
    roadSite(stage, s0 - 0.6, -19),
    'DUCK POND: 12 LAPS A DAY',
    2.6,
    0,
    8,
    1.3,
    { back: '#8a5733', edge: '#f0d2a0', ink: '#fff0cf', slim: true },
  )
}

/** Barn, house and silo in the yard between the two orchards. */
function* yard(stage: Stage) {
  const barn = stage.site(968, 40)
  stage.stand(
    barn,
    (b, far) => {
      b.kind = KIND.planks
      b.box('#c8412c', 0, 3.6, 0, 15, 8.2, 12)
      b.kind = KIND.roof
      for (const s of [-1, 1]) {
        b.box('#5b6672', s * 6.2, 9.2, 0, 5, 0.4, 13.4, { z: -s * 0.95 })
        b.box('#66727e', s * 2.6, 11.9, 0, 6, 0.4, 13.4, { z: -s * 0.38 })
      }
      b.kind = KIND.planks
      for (const z of [-5.8, 5.8]) b.box('#c8412c', 0, 9.2, z, 8.6, 4.6, 0.4)
      b.kind = KIND.plain
      if (far) return
      b.box(WHITE, 0, 3, 6.06, 6.4, 6.4, 0.16)
      b.kind = KIND.planks
      b.box('#a83422', 0, 3, 6.12, 5.8, 5.8, 0.16)
      b.kind = KIND.plain
      for (const r of [0.78, -0.78])
        b.box(WHITE, 0, 3, 6.26, 7.6, 0.34, 0.1, { z: r })
      for (const s of [-1, 1]) {
        b.box(WHITE, s * 7.4, 3.6, 6.02, 0.4, 8.4, 0.3)
        b.box(WHITE, s * 5.4, 4.4, 6.05, 1.7, 1.7, 0.2)
        b.kind = KIND.glass
        b.box('#ffd98a', s * 5.4, 4.4, 6.12, 1.3, 1.3, 0.2)
        b.kind = KIND.plain
      }
      b.box(INK, 0, 9.1, 6.02, 2, 2, 0.2)
    },
    1.25,
  )
  stage.letter(barn, 'NO DAIRY HERE. ASK THE COW', 10.2, 7.7, 11, 1.5, {
    back: '#fff3dc',
    edge: '#c8412c',
    ink: '#c8412c',
    lit: true,
    slim: true,
  })
  stage.lamp(barn, '#ffb868', 24, 1.7, 7)
  stage.stand(stage.site(984, 40), (b, far) => {
    b.kind = KIND.metal
    b.tube('#d9dfe2', 0, -1, 0, 3.4, 0, 15, 0, 3.4, far ? 8 : 20)
    b.kind = KIND.gloss
    ball(b, ORANGE, 0, 15, 0, 3.5, 2.6, far ? 8 : 20, 8)
    b.kind = KIND.plain
  })
  yield 'barn'
  const club = stage.site(960, -33)
  stage.stand(club, (b, far) => {
    for (const s of [-1, 1]) b.box('#c98d52', s * 4.4, 2.4, 0, 0.3, 5.6, 0.3)
    if (far) return
    for (let i = 0; i < 24; i++)
      b.stamp(PLANTS.flowers, {
        x: (hash(i) - 0.5) * 12,
        z: 1 + hash(i * 3) * 4,
        size: 1.1 + hash(i * 5) * 0.7,
        hues: [
          undefined,
          undefined,
          undefined,
          ['#ff6f9c', '#ffd23f', '#ffffff', '#c07af0', '#ff8a3d'][i % 5],
        ],
      })
  })
  stage.letter(club, "CAROLYN'S GARDEN CLUB", 4.3, 0.2, 9.4, 1.6, {
    back: '#1f6f73',
    edge: '#ffd98a',
    ink: '#fffaf0',
    lit: true,
  })
  stage.letter(club, 'WEEDS BY APPOINTMENT', 2.8, 0.2, 7.4, 1, {
    back: '#8a5733',
    edge: '#f0d2a0',
    ink: '#fff0cf',
    slim: true,
  })
  stage.stand(
    stage.site(974, -33),
    (b, far) => car(b, far, '#2aa7a8', 'pickup'),
    1.3,
    0.5,
  )
  yield 'club'
  // Bins of fruit, bigger than a kart, along both edges of the yard.
  for (const [s, lat, n] of [
    [950, 29, 2],
    [978, 29.5, 3],
    [944, -29, 2],
    [986, -29.5, 3],
    [1092, 28, 2],
    [838, 20, 2],
    [834, -20, 3],
  ])
    for (let i = 0; i < n; i++)
      stage.stand(
        stage.site(s + i * 3.4, lat + (i % 2)),
        (b, far) => {
          b.kind = KIND.wood
          b.box(TIMBER[i % 4], 0, 0.9, 0, 2.8, 1.8, 2.2)
          b.kind = KIND.plain
          for (const y of [0.4, 1.4])
            b.box('#8a5a36', 0, y, 0, 2.92, 0.16, 2.32)
          if (!far) heap(b, 0, 0, 1.15, 0.9, 0.6, 0.27, s + i, 1.7)
          else b.box(ORANGE, 0, 1.9, 0, 2.4, 0.6, 1.8)
        },
        1,
        hash(s + i) * 0.4,
      )
  yield 'bins'
}

/** The largest olive in the world, seen from the whole second orchard. */
function wonder(stage: Stage) {
  const at = stage.site(1062, 48)
  stage.stand(at, olive, 1.4)
  stage.letter(at, "WORLD'S LARGEST OLIVE", 6.4, 7, 13, 2.1, {
    back: '#6b7f2a',
    edge: '#ffe9a8',
    ink: '#fffaf0',
    lit: true,
  })
  stage.letter(at, '(WE CHECKED)', 4.2, 7, 7, 1.3, {
    back: '#8a5733',
    edge: '#f0d2a0',
    ink: '#fff0cf',
  })
  stage.lamp(at, '#c8ff7a', 26, 1.8, 10)
}

/** Pickers on ladders, and people who came to see the karts dodge. */
function pickers(stage: Stage) {
  TREES.forEach(({ s, lat }, i) => {
    if (i % 9 !== 4) return
    across(
      stage,
      s,
      (b, far) => {
        b.kind = KIND.wood
        for (const x of [-0.3, 0.3])
          b.tube('#e2b676', x * 1.5, 0, 0.2, 0.07, x * 0.6, 4.4, -0.2, 0.05, 4)
        if (!far)
          for (let k = 0; k < 8; k++)
            b.box(
              '#c98d52',
              0,
              0.5 + k * 0.5,
              0.16 - k * 0.045,
              0.8 - k * 0.06,
              0.06,
              0.07,
            )
        b.kind = KIND.plain
        const from = b.pos.length
        folk(b, far, {
          seed: i,
          hat: ['#e9cf8a', ORANGE, WHITE][i % 3],
          brim: 1,
          pose: 'wave',
        })
        b.rework(from, (v) => v.set(v.x, v.y + 2.6, v.z + 0.35))
      },
      lat,
    )
  })
  crowd(stage, 846, 27.6, 7)
  crowd(stage, 920, 27.8, 9)
  crowd(stage, 930, -27.8, 9)
  crowd(stage, 1000, 27.8, 8)
  crowd(stage, 1096, -21, 5)
}

function entry(stage: Stage) {
  const s = 822
  stage.letter(roadSite(stage, s), 'THOUSAND TREE GROVE', 8.8, 0.4, 19, 2.6, {
    back: '#2f7f5e',
    edge: '#ffd98a',
    ink: '#fffaf0',
    lit: true,
  })
  stage.letter(roadSite(stage, s), 'PICK A ROW. ANY ROW', 6.7, 0.4, 11, 1.4, {
    back: '#fff3dc',
    edge: '#d8632a',
    ink: '#d8632a',
    lit: true,
    slim: true,
  })
  across(stage, s, (b, far, p) => {
    b.kind = KIND.wood
    for (const e of [-1, 1]) {
      const x = e * ((e < 0 ? p.leftW : p.rightW) + 1.4)
      b.tube('#8a5a36', x, -1, 0, 0.6, x, 11, 0, 0.5, far ? 5 : 10)
      if (!far) {
        b.stamp(PLANTS.orange, { x: x + e * 2.6, z: 1, size: 1.4 })
        b.stamp(PLANTS.blossom, { x: x + e * 5.6, z: -2, size: 1.3 })
      }
    }
    const w = p.leftW + p.rightW + 4
    b.box('#8a5a36', 0, 10.5, 0, w, 0.7, 0.7)
    b.box('#a9713f', 0, 7.7, 0, w, 0.4, 0.5)
    b.kind = KIND.plain
  })
  stage.notice(
    1088,
    24,
    'OLIVE YOU MORE',
    8,
    1.9,
    { back: '#6b7f2a', edge: '#ffe9a8', ink: '#fffaf0' },
    4,
  )
  stage.notice(894, -28.4, 'STUDENT DRIVER XING', 7.6, 1.6, 'warn', 3.4)
  stage.notice(954, 27.6, 'COWS THINK THEY ARE FAST', 8.4, 1.6, 'warn', 3.4)
  stage.notice(1112, -15, 'HAY AHEAD. HEY!', 7, 1.6, 'warn', 3.4)
}

/** Open country: rows of orange trees, and more rows behind them. */
export function* country(stage: Stage) {
  const { land, caps } = stage
  const kept = (x: number, z: number) =>
    // Street and shops, the hall, the foot of the run, road, rails and yard.
    (Math.abs(x) < 38 && z > -160 && z < 190) ||
    (x > -46 && x < 112 && z > -276 && z < -128) ||
    (x > -56 && x < 62 && z > -190 && z < 8) ||
    (x > -54 && x < -30 && z < 110) ||
    (z > 98 && z < 126 && x > -104) ||
    (x > -104 && x < -40 && z > -62 && z < 6)
  let n = 0
  const plant = (x: number, z: number, i: number, wide: number) => {
    const seed = x * 1.7 + z * 3.1
    const hit = land.nearest(x, z)
    if (hit.d < 5.5 || kept(x, z)) return false
    const y = land.height(x, z)
    if (y > 60) return false
    const model =
      i % 17 === 16
        ? PLANTS.olive
        : hash(seed) < 0.3
          ? PLANTS.blossom
          : PLANTS.orange
    const size = wide * (0.94 + hash(seed * 3) * 0.2)
    for (const bag of stage.plot.at(hit.p.s))
      bag.stamp(model, { x, y: y - 0.1, z, size, turn: hash(seed) * 6.3 })
    if (hit.d < 40) land.cast(x, z, 2.4 * size, 3, 0.4)
    return true
  }
  // Rows run north to south, like the alleys of the first orchard.
  for (let x = -330, i = 0; x < 250; x += 9.2, i++) {
    for (let z = -330; z < 420; z += 6.6) {
      const hit = Math.hypot(
        Math.max(0, -150 - x, x - 60),
        Math.max(0, -250 - z, z - 230),
      )
      // They thin out toward the horizon, where the haze is.
      if (hit > 70 && (Math.round(z / 6.6) + i) % 2) continue
      if (hit > 130 && i % 2) continue
      if (
        hash(x * 3 + z) >
        (hit < 70 ? 0.97 : 0.9) * Math.max(0.55, caps.trees)
      )
        continue
      if (plant(x, z, i, 1.05)) n++
      if (n % 70 === 69) yield 'orchards'
    }
  }
}

export function* grove(stage: Stage) {
  yield* field(stage)
  orchard(stage)
  yield 'orchard'
  for (const { s, lat } of pots()) {
    across(stage, s, pot, lat)
    stage.lamp(roadSite(stage, s, lat), '#ff8a2e', 8.5, 1.5, 1.6)
  }
  yield 'pots'
  pond(stage)
  yield* yard(stage)
  wonder(stage)
  pickers(stage)
  yield 'pickers'
  entry(stage)
  for (const [s, lat] of MACHINES) stage.stand(stage.site(s, lat), machine)
}
