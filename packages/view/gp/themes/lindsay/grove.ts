// Thousand Tree Grove: a field without a road. White trunks in rows, bright
// grass between them, bare earth below them, and orange trees to the horizon.
import { sampleAt } from '../../course'
import type { Model } from '../../clones'
import { PLANTS } from '../../foliage'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import { car } from '../../town'
import { crowd, folk } from './folk'
import { fruit, heap } from './fruit'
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
const MOWN = ['#73a544', '#6b9c3e', '#82b04e', '#7aa948'] as const
const EARTH = ['#a5713f', '#99673a', '#b07b47', '#935f35'] as const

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

/**
 * The field itself. Every alley is a lane of its own: mown in two tones that
 * run with the trees, between dark beds, so that it shows from far away.
 */
function* field(stage: Stage) {
  const w = (s: number, side: number) => {
    const p = sampleAt(stage.track, s)
    return side < 0 ? -p.leftW + 0.4 : p.rightW - 0.4
  }
  const dry = (s: number) =>
    s > POND.s0 - 6 && s < POND.s1 + 6 ? POND.lat1 + 2 : -99
  const clip = (s: number, lat: number) =>
    Math.max(w(s, -1), dry(s), Math.min(w(s, 1), lat))
  const slant = (k: number) => (s: number) =>
    k * 9.4 + ((s - 996) / 14 - 3) * 3.4
  const parts: {
    a: number
    z: number
    rows: number[]
    at: (k: number) => (s: number) => number
  }[] = [
    {
      a: 838,
      z: TRACTOR - 5,
      rows: [-4, -3, -2, -1, 0, 1, 2, 3],
      at: (k) => () => (k + 0.5) * AISLE,
    },
    {
      a: TRACTOR + 5,
      z: 942,
      rows: [-4, -3, -2, -1, 0, 1, 2, 3],
      at: (k) => () => (k + 0.5) * AISLE,
    },
    {
      a: 987,
      z: 1086,
      rows: [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7],
      at: slant,
    },
  ]
  const BED = 1.05
  for (const { a, z, rows, at } of parts) {
    for (const k of rows) {
      if (k % 5 === 4) yield 'field'
      const row = at(k)
      const next = at(k + 1)
      // Nobody mows to a ruler: each alley starts and ends where it likes.
      const from = a + hash(k * 3.1 + a) * 5
      const to = z + hash(k * 5.7 + z) * 5
      sweep(
        stage,
        from,
        to,
        (s) => {
          const [l, r] = [row(s) + BED, next(s) - BED]
          // Round at both ends, as a mower turns.
          const near = Math.min(1, (s - from) / 5, (to - s) / 5)
          const k = Math.sqrt(Math.max(0, 1 - (1 - near) ** 2))
          return [0, 0.26, 0.5, 0.74, 1].map((u) => {
            const v = 0.5 + (u - 0.5) * k
            return [clip(s, l + (r - l) * v), 0.035] as const
          })
        },
        (s, i) =>
          MOWN[
            (i < 2 ? 0 : 2) +
              (hash(Math.floor(s / 6) + k * 9 + i) > 0.6 ? 1 : 0)
          ],
        { step: 2, long: 6, kind: KIND.lawn },
      )
      sweep(
        stage,
        from - 1,
        to + 1,
        (s) =>
          [
            [-BED - 0.1, 0.03],
            [-0.5, 0.1],
            [0.5, 0.1],
            [BED + 0.1, 0.03],
          ].map(([o, up]) => {
            const k = Math.min(
              1,
              0.05 + (s - from + 1) / 4,
              0.05 + (to + 1 - s) / 4,
            )
            return [
              clip(s, row(s) + o * Math.sqrt(Math.max(0, k))),
              up,
            ] as const
          }),
        (s, i) => pickOf(EARTH, Math.floor(s / 3) + i * 7 + k * 13),
        { step: 2, long: 6, kind: KIND.dirt },
      )
    }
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
          2.7,
          0,
          0.27,
          far ? 5 : 10,
          false,
        )
        // Three limbs carry a crown that is high enough for karts and lenses.
        b.kind = KIND.bark
        const spin = hash(i * 5.3) * 6.3
        ball(b, '#8a6a4a', 0.04, 2.62, 0, 0.4, 0.3, far ? 5 : 10, far ? 3 : 6)
        for (let k = 0; k < (far ? 1 : 4); k++) {
          const a = spin + k * 1.57
          b.tube(
            '#8a6a4a',
            0.03,
            2.5,
            0,
            0.2,
            Math.cos(a) * 1.25,
            4.4,
            Math.sin(a) * 1.25,
            0.1,
            far ? 4 : 6,
            false,
          )
        }
        b.kind = KIND.plain
        const size = 1.24 + hash(i * 3.3) * 0.2
        b.stamp(i % 3 ? PLANTS.orange : PLANTS.blossom, {
          x: 0,
          y: 3.3,
          z: 0,
          size: [size, size * 0.72, size],
          turn: hash(i * 7.1) * 6.3,
        })
        if (far) return
        // What has fallen lies round the foot.
        for (let k = 0; k < 11; k++) {
          const a = hash(i * 3 + k * 7.1) * 6.3
          const r = 0.6 + hash(i + k * 3.3) * 1.5
          const [x, z] = [Math.cos(a) * r, Math.sin(a) * r * 1.4]
          fruit(b, x, 0.17, z, 0.15 + hash(k + i) * 0.04, i + k)
        }
      },
      lat,
    )
    const at = roadSite(stage, s, lat)
    stage.land.cast(at.x, at.z, 2.6, 3.4, 0.45)
  })
}

/** Smudge pots stand close to the trunks, where nobody can drive. */
export function pots(): { s: number; lat: number }[] {
  return TREES.map(({ s, lat }, i) => ({
    s: s + (hash(i * 3.7) > 0.5 ? 2.3 : -2.3),
    lat: lat + (hash(i * 9.1) - 0.5) * 0.4,
  }))
}

/** An old orchard heater: a bowl of oil below a chimney with holes in it. */
const POT: Model = {
  key: 'lindsay smudge pot',
  hues: ['#ffffff'],
  reach: [16, 45, Infinity],
  size: 1.7,
  draw(b, level) {
    const n = [14, 8, 5][level]
    b.kind = KIND.steel
    lathe(
      b,
      (r) =>
        ['#b8502f', '#c65a35', '#a04526', '#7a727e', '#857d88'][r] ?? '#6f6874',
      0,
      0,
      0,
      level
        ? [
            [0.5, 0],
            [0.5, 0.4],
            [0.18, 0.56],
            [0.22, 1.6],
          ]
        : [
            [0.46, 0],
            [0.55, 0.08],
            [0.55, 0.36],
            [0.46, 0.44],
            [0.2, 0.52],
            [0.17, 0.66],
            [0.26, 0.76],
            [0.26, 1.2],
            [0.18, 1.3],
            [0.2, 1.62],
          ],
      n,
    )
    if (!level) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        b.box(
          '#1d1a22',
          Math.cos(a) * 0.255,
          0.98,
          Math.sin(a) * 0.255,
          0.03,
          0.26,
          0.09,
          { y: -a },
        )
      }
      b.tube('#c9b89a', 0.46, 0.4, 0, 0.1, 0.46, 0.5, 0, 0.1, 8)
    }
    b.kind = KIND.plain
  },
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
        folk(b, far, {
          y: 2.6,
          z: 0.35,
          seed: i,
          hat: ['#e9cf8a', ORANGE, WHITE][i % 3],
          brim: 1,
          pose: 'wave',
        })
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

/**
 * What the Juicer leaves on the road: a pool, tracks that dry up, and drops.
 * Behind them arrows of chalk fan out, one for each alley.
 */
function trail(stage: Stage) {
  const JUICE = ['#f79a1f', '#ffae3a', '#f08a17', '#ffbd55']
  // The pool, with an edge like a splash.
  const pool = (s: number, lat: number, r: number, seed: number) =>
    sweep(
      stage,
      s - r,
      s + r,
      (q) => {
        const u = (q - s) / r
        const w =
          r *
          Math.sqrt(Math.max(0, 1 - u * u)) *
          (0.72 + 0.5 * hash(Math.floor((q - s) * 2.2) + seed))
        return [-1, -0.8, 0.1, 0.84, 1].map(
          (v) => [lat + v * w, 0.03 + seed * 0.0008] as const,
        )
      },
      (q, k) =>
        k === 0 || k === 3 ? '#e8851f' : pickOf(JUICE, q * 1.7 + k * 5 + seed),
      { step: 0.6, long: 2, kind: KIND.gloss },
    )
  pool(793, 0.6, 5.2, 1)
  pool(800, -3.4, 2.6, 2)
  pool(803.5, 3.8, 2.1, 3)
  pool(808, -0.8, 1.5, 4)
  for (let i = 0; i < 16; i++)
    pool(
      797 + hash(i * 3.1) * 22,
      (hash(i * 7.7) - 0.5) * 15,
      0.28 + hash(i * 5.3) * 0.5,
      5 + i,
    )
  // Three karts drove through it, each on its way to another alley.
  for (const [from, to, end] of [
    [-1.8, -13, 830],
    [0.4, 2.2, 834],
    [2.4, 12, 827],
  ])
    for (const wheel of [-0.62, 0.62])
      sweep(
        stage,
        794,
        end,
        (s) => {
          const u = (s - 794) / (end - 794)
          const mid = from + (to - from) * u * u * (1.6 - 0.6 * u) + wheel
          const w = 0.17 * (1 - 0.55 * u)
          return [
            [mid - w, 0.028],
            [mid + w, 0.028],
          ]
        },
        // It dries: gaps come more and more often.
        (s) =>
          hash(s * 2.3 + wheel) < ((s - 794) / (end - 794)) ** 2 * 0.95
            ? null
            : pickOf(['#d97a22', '#e58a2c', '#cc6f1d'], s),
        { step: 0.9, long: 4, kind: KIND.gloss },
      )
  for (let k = -3; k <= 3; k++)
    for (let i = 0; i < 3; i++) {
      const s = 823 + i * 4.6
      const mid = k * AISLE * (0.72 + i * 0.13)
      const lean = k * AISLE * 0.028
      sweep(
        stage,
        s,
        s + 1.5,
        (q) => {
          const u = (q - s) / 1.5
          const w = 1.5 * (1 - u)
          return [
            [mid - w - 0.55 + lean * u, 0.03],
            [mid - w + 0.02 + lean * u, 0.03],
            [mid + w - 0.02 + lean * u, 0.03],
            [mid + w + 0.55 + lean * u, 0.03],
          ]
        },
        (q, n) => (n === 1 ? null : pickOf(['#fff6e2', '#f6ead0'], q * 3 + n)),
        { step: 0.5, long: 0.75 },
      )
    }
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
    stage.close(roadSite(stage, s, lat), (b) => b.stamp(POT, { turn: s }))
    stage.lamp(roadSite(stage, s, lat), '#ff8a2e', 8.5, 1.5, 1.6)
  }
  yield 'pots'
  pond(stage)
  yield 'pond'
  yield* yard(stage)
  wonder(stage)
  yield 'olive'
  pickers(stage)
  yield 'pickers'
  entry(stage)
  trail(stage)
  yield 'trail'
  for (const [s, lat] of MACHINES) stage.stand(stage.site(s, lat), machine)
}
