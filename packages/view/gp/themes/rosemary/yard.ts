// Cannonball! The back yard with its pool, the house, and the way in that is
// meant for one person a year.
import { Color } from 'three'
import { pick, put, sampleAt } from '../../course'
import { PLANTS } from '../../foliage'
import { type Bag, ease, hash, ink, KIND, noise2 } from '../../mesh'
import { figure, person } from '../../people'
import { ball, hang, lathe, pipe, plate } from '../../shapes'
import { Grove, type Stage } from '../../stage'
import { car, stringLights, umbrella } from '../../town'
import { FLOW, type Sheet } from '../../water'
import { chalk, face, halo, patch, prop, runner, trinket } from './draw'
import { R } from './layout'
import { crooked, glazing } from './models'
import {
  CHALK,
  CREAM,
  GOLD,
  INK,
  NAVY,
  RED,
  ROYAL,
  STEEL,
  TERRACOTTA,
} from './palette'
import { gift, words } from './room'
import { penguin, snowman } from './inflated'
import { flamingo, KIN, rosemary, villa } from './row'

const { sin, cos, PI, abs, min, max } = Math

/** The pool, which runs straight south: x is across, z along. */
export const POOL = {
  x: -64.1,
  z0: 44.4,
  z1: 71.2,
  half: 11.6,
  y: 9.1,
} as const

export function poolWater(sheet: Sheet) {
  const { x, z0, z1, half, y } = POOL
  const rows: number[][] = []
  for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 12) {
    const row: number[] = []
    for (let k = 0; k <= 10; k++) {
      const q = (k / 10) * 2 - 1
      const rim = max(0, abs(q) - 0.86) * 2.2 + max(0, (z - z1 + 2) / 6)
      row.push(
        sheet.vert(
          x - q * half,
          y + 0.04 * sin(z + k),
          z,
          z,
          q * half,
          FLOW.creek,
          0.05 + rim * 0.4,
        ),
      )
    }
    rows.push(row)
  }
  sheet.grid(rows)
  sheet.cut()
}

function pool(stage: Stage) {
  const { x, z0, z1, half, y } = POOL
  const s = 1246
  prop(stage, s, x, y, (z0 + z1) / 2, 0, (b, far) => {
    const long = z1 - z0
    // Coping stones, and a band of painted tiles above the water.
    for (const q of [-1, 1]) {
      const n = far ? 3 : 14
      for (let k = 0; k < n; k++) {
        const z = -long / 2 + ((k + 0.5) * long) / n
        b.kind = KIND.concrete
        b.box(
          pick(['#efe3cc', '#e6d8be', '#f4ead6'], k),
          q * (half + 0.55),
          0.5,
          z,
          1.4,
          0.34,
          long / n - 0.06,
        )
        b.kind = KIND.tile
        b.box(
          k % 2 ? ROYAL : '#46b4ff',
          q * (half + 0.02),
          0.08,
          z,
          0.14,
          0.6,
          long / n,
        )
      }
    }
    for (const [z, q] of [[-long / 2 - 0.5, -1]] as const) {
      b.kind = KIND.concrete
      b.box('#efe3cc', 0, 0.5, z, half * 2 + 2.4, 0.34, 1.2)
      b.kind = KIND.tile
      b.box(ROYAL, 0, -0.4, z - q * 0.55, half * 2, 1.6, 0.1)
    }
    if (far) return
    // Ladders, a net, and depth marks by somebody honest.
    b.kind = KIND.chrome
    for (const q of [-1, 1])
      for (const o of [-0.5, 0.5])
        pipe(
          b,
          '#e8eef2',
          [
            [q * (half - 0.3), -1.2, 6 + o],
            [q * (half - 0.3), 1.6, 6 + o],
            [q * (half + 0.5), 1.9, 6 + o],
            [q * (half + 1.1), 1.4, 6 + o],
            [q * (half + 1.1), 0.5, 6 + o],
          ],
          0.09,
          9,
        )
    b.kind = KIND.plain
    const mark = (text: string, z: number) => {
      for (const q of [-1, 1]) {
        const from = b.pos.length
        words(b, text, 0, -0.3, 0, 0.62, NAVY, 0.03)
        b.rework(from, (v) =>
          v.set(q * (half + 0.55) + q * v.y, 0.7 + v.z, z - q * v.x),
        )
      }
    }
    mark('WET', -9)
    mark('4 FT', 0)
    mark('0 FT', 11)
    // Floats that are not in anybody's way.
    b.kind = KIND.gloss
    const ringOf = (fx: number, fz: number, c: string, d: string) => {
      const n = 26
      const pts = Array.from({ length: n + 1 }, (_, k) => {
        const e = (k / n) * PI * 2
        return [fx + cos(e) * 1.05, 0.24, fz + sin(e) * 1.05] as const
      })
      for (let k = 0; k < n; k++)
        pipe(b, k % 6 < 3 ? c : d, [pts[k], pts[k + 1]], 0.42, 14)
    }
    ringOf(-9.6, 9.4, '#ff7ab0', '#fff3dc')
    ringOf(9.4, -2, '#ffc531', '#ffffff')
    b.kind = KIND.plain
  })
  // Lamps under the water make it glow in the evening.
  for (const q of [-1, 1])
    for (const z of [50, 62])
      stage.lamps.add(x + q * 9.6, y - 0.2, z, '#5fe0ff', 13, 1.5)
}

/** A swimming ring, lying flat, in two colours. */
function float(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
  colors: readonly [string, string],
) {
  const [n, m] = far ? [8, 4] : [20, 9]
  const t = r * 0.3
  b.kind = KIND.gloss
  let old: number[] | null = null
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * PI * 2
    const c = ink(colors[Math.floor((k / n) * 10) % 2])
    const now = Array.from({ length: m + 1 }, (_, j) => {
      const e = (j / m) * PI * 2
      const q = r + cos(e) * t
      return b.vert(x + cos(a) * q, y + sin(e) * t, z + sin(a) * q, c)
    })
    if (old)
      for (let j = 0; j < m; j++) b.quad(old[j], old[j + 1], now[j], now[j + 1])
    old = now
  }
  b.kind = KIND.plain
}

/** Everybody who is next, on both sides of the board, and what they brought. */
function queue(stage: Stage) {
  const TOYS = [
    ['#ff7ab0', '#fff3dc'],
    ['#ffc531', '#ffffff'],
    ['#46b4ff', '#fff3dc'],
    ['#4fd08a', '#ffffff'],
    ['#ff7a3d', '#ffe27a'],
  ] as const
  for (const side of [-1, 1])
    for (let k = 0; k < 4; k++) {
      const s = 1209 + k * 4.6
      const p = stage.onRoad(s, side * 14.6)
      // Its front looks at the road.
      prop(stage, s, p.x, p.y, p.z, p.yaw + (side * PI) / 2, (b, far) => {
        b.kind = KIND.tile
        b.box(k % 2 ? '#e2c39a' : '#d9a988', 0, -0.62, 0, 4.7, 1.2, 4.6)
        b.kind = KIND.plain
        for (let j = 0; j < 2; j++) {
          const seed = k * 7 + j * 3 + (side > 0 ? 40 : 3)
          const x = -1.2 + j * 2.4
          const small = 0.95 + hash(seed) * 0.4
          person(b, seed, { x, z: 0.9, size: small, who: j ? 'tail' : 'curls' })
          const c = TOYS[(k + j * 2 + (side > 0 ? 1 : 0)) % 5]
          if ((k + j) % 3 !== 2)
            float(b, far, x, 0.62 * small, 0.9, 0.5 * small, c)
        }
        if (far) return
        // Towels, flip-flops, and a ball that wants to go in as well.
        b.kind = KIND.fabric
        for (let i = 0; i < 5; i++)
          b.box(
            i % 2 ? '#ffffff' : TOYS[(k + 2) % 5][0],
            -1.5 + i * 0.34,
            0.03,
            -1,
            0.34,
            0.05,
            1.9,
          )
        b.kind = KIND.gloss
        for (const q of [0.9, 1.2])
          b.box(TOYS[k % 5][0], q, 0.05, 1.8, 0.16, 0.07, 0.36, { y: q * 0.4 })
        if (k === 1) {
          b.place(p.x, p.y, p.z, p.yaw + (side * PI) / 2 + 0.4, 2.1)
          flamingo(b, false)
        }
        if (k === 3) {
          b.kind = KIND.gloss
          for (let i = 0; i < 3; i++)
            float(b, false, 1.2, 0.2 + i * 0.42, -1.2, 0.74, TOYS[(i + k) % 5])
        }
      })
      if (k % 2 === 0) {
        const q = stage.onRoad(s + 2.2, side * 16.4)
        prop(stage, s, q.x, q.y, q.z, 0, (b, far) =>
          umbrella(
            b,
            far,
            TOYS[(k + (side > 0 ? 2 : 0)) % 5][0],
            '#fff8ec',
            0,
            0,
            3.4,
          ),
        )
      }
    }
}

/** The diving board: a plank with a spring, and a rail to hold on to. */
function board(stage: Stage) {
  runner(
    stage,
    1216,
    1235.4,
    -3.3,
    3.3,
    (s) => (Math.floor(s / 1.4) % 2 ? '#46b4ff' : '#7fd0ff'),
    { lift: 0.14, kind: KIND.gloss, step: 1.4, deep: 0.5, side: '#ffffff' },
  )
  for (const lat of [-3.3, 3.3])
    runner(stage, 1216, 1235.4, lat - 0.16, lat + 0.16, () => '#ffffff', {
      lift: 0.2,
      kind: KIND.gloss,
      deep: 0.5,
    })
  const p = stage.onRoad(1226)
  prop(stage, 1226, p.x, p.y, p.z, p.yaw, (b, far) => {
    b.kind = KIND.chrome
    for (const q of [-1, 1]) {
      const x = q * 3.9
      pipe(
        b,
        '#e8eef2',
        [
          [x, -1, 5],
          [x, 2.1, 4.6],
          [x, 2.5, 3.4],
          [x, 2.5, -1.4],
          [x, 2, -2.6],
          [x, -1, -3],
        ],
        0.13,
        far ? 5 : 12,
      )
      pipe(
        b,
        '#e8eef2',
        [
          [x, 1.3, 4.7],
          [x, 1.3, -2.8],
        ],
        0.08,
        far ? 4 : 9,
      )
    }
    b.kind = KIND.plain
  })
  queue(stage)
  // Two flags, and what the board has to say about safety.
  for (const lat of [-12.4, 12.4]) {
    const at = stage.onRoad(1222, lat)
    prop(stage, 1222, at.x, at.y, at.z, at.yaw, (b, far) => {
      b.kind = KIND.wood
      b.box('#8a5a34', 0, 1.6, 0, 0.3, 4.4, 0.3)
      b.box('#fff3dc', 0, 3.6, 0.2, 6.9, 2.5, 0.16)
      b.kind = KIND.plain
      if (far) return
      if (lat < 0) {
        words(b, 'NO RUNNING', 0, 3.9, 0.3, 0.52, RED, 0.04)
        words(b, 'KARTS OK', 0, 3, 0.3, 0.52, INK, 0.04)
      } else {
        words(b, 'LAST ONE IN', 0, 3.9, 0.3, 0.46, ROYAL, 0.04)
        words(b, 'IS A SPROUT', 0, 3, 0.3, 0.46, '#2f8a3e', 0.04)
      }
    })
  }
}

/** Four judges, of whom one has standards. */
function judges(stage: Stage) {
  const at = stage.onRoad(1265, -15.5)
  prop(
    stage,
    1264,
    at.x,
    at.y + 0.2,
    at.z,
    at.yaw + PI * 0.25 - PI / 2,
    (b, far) => {
      b.kind = KIND.planks
      b.box('#d3a062', 0, 0.9, 0.9, 12, 0.24, 1.4)
      b.kind = KIND.fabric
      b.box(ROYAL, 0, 0.36, 1.62, 12, 1.1, 0.08)
      b.kind = KIND.plain
      if (!far) words(b, 'CANNONBALL JUDGES', 0, 0.14, 1.7, 0.5, GOLD, 0.04)
      const cards: [string, string, string][] = [
        ['emerson', '10', '#ffc531'],
        ['eliza', '10', '#ff7fb0'],
        ['everlyn', '9000', '#8d6be0'],
        ['theresa', '4', '#25b5b0'],
      ]
      cards.forEach(([who, mark, tone], i) => {
        const x = -4.2 + i * 2.8
        const kin = KIN[who]
        figure(b, {
          x,
          z: -0.1,
          y: 0.2,
          size: 1.45,
          hands: [
            [0.3, 1.86, 0.24],
            [-0.3, 1.86, 0.24],
          ],
          top: tone,
          hair: kin.hair,
          skin: kin.skin,
          pants: kin.pants,
          hop: 0.4,
        })
        b.kind = KIND.cardboard
        b.box('#fffaf0', x, 3.42, 0.42, 2, 1.4, 0.08)
        b.kind = KIND.plain
        if (!far)
          words(
            b,
            mark,
            x,
            3.06,
            0.5,
            mark.length > 2 ? 0.5 : 0.76,
            mark === '4' ? RED : INK,
            0.03,
          )
      })
    },
  )
}

/** Where Jed is in charge, and where nobody else has to be. */
function patio(stage: Stage) {
  const lounge = (b: Bag, far: boolean, c: string) => {
    b.kind = KIND.steel
    for (const x of [-0.42, 0.42])
      b.tube('#dfe5ea', x, 0.34, -1, 0.05, x, 0.34, 1, 0.05, far ? 4 : 8)
    b.kind = KIND.fabric
    b.bevel = 0.08
    b.box(c, 0, 0.44, 0.35, 0.95, 0.16, 1.4)
    b.box(c, 0, 0.82, -0.72, 0.95, 0.16, 1.1, { x: 0.9 })
    b.bevel = undefined
    b.kind = KIND.plain
  }
  const spots: [number, number, string, number][] = [
    [50, 1, '#ff8a5c', 0],
    [54, 1, '#46b4ff', 0],
    [63, 1, '#ffc531', 0],
    [50, -1, '#7fd6a4', 0],
    [58, -1, '#ff7fb0', 0],
    [62, -1, '#8d6be0', 0],
  ]
  spots.forEach(([z, side, c], i) => {
    const x = POOL.x + side * 15.4
    prop(
      stage,
      1250,
      x,
      stage.land.height(x, z) + 0.05,
      z,
      side > 0 ? PI / 2 : -PI / 2,
      (b, far) => {
        lounge(b, far, c)
        if (i % 2 === 0) umbrella(b, far, c, '#fff8ec', 1.1, -0.4, 2.7)
        if (!far) person(b, i * 9 + 2, { y: 0.52, z: 0.1, sits: true })
      },
      1.35,
    )
  })
  // The grill, which has its own weather.
  const [gx, gz] = [-44, 49]
  prop(
    stage,
    1238,
    gx,
    stage.land.height(gx, gz),
    gz,
    PI / 2 + 0.5,
    (b, far) => {
      b.kind = KIND.brick
      b.box('#b5553a', 0, 0.7, 0, 5, 1.8, 1.5)
      b.kind = KIND.concrete
      b.box('#d8d3c6', 0, 1.66, 0, 5.4, 0.16, 1.8)
      b.kind = KIND.gloss
      lathe(
        b,
        RED,
        -1.1,
        1.74,
        0,
        [
          [0.5, 0],
          [0.86, 0.3],
          [0.9, 0.62],
          [0.84, 0.66],
          [0, 0.62],
        ],
        far ? 8 : 26,
      )
      b.kind = KIND.steel
      b.box('#c4ccd4', 1.3, 1.8, 0, 1.7, 0.1, 1.1)
      b.kind = KIND.plain
      if (!far) {
        b.kind = KIND.bulb
        b.glow = 0.7
        b.phase = 0.3
        lathe(
          b,
          '#ff7a2a',
          -1.1,
          2.36,
          0,
          [
            [0.74, 0],
            [0, 0.05],
          ],
          16,
        )
        b.glow = b.phase = 0
        b.kind = KIND.candy
        for (let k = 0; k < 4; k++)
          ball(
            b,
            '#7a3f22',
            -1.45 + (k % 2) * 0.66,
            2.48,
            -0.3 + Math.floor(k / 2) * 0.6,
            0.24,
            0.1,
            12,
            5,
          )
        b.kind = KIND.gloss
        for (let k = 0; k < 3; k++)
          pipe(
            b,
            '#c8482f',
            [
              [0.8 + k * 0.4, 1.95, -0.34],
              [0.84 + k * 0.4, 1.96, 0],
              [0.8 + k * 0.4, 1.95, 0.34],
            ],
            0.09,
            9,
          )
        figure(b, {
          x: 0.2,
          z: -1.5,
          size: 1.2,
          hat: 'chef',
          hair: '#ffffff',
          under: '#7a5a3c',
          apron: RED,
          top: '#3aa85c',
          pants: '#35507e',
          skin: '#e8b893',
          hands: [
            [0.3, 1.2, 0.4],
            [-0.36, 1.1, 0.42],
          ],
        })
      }
      b.kind = KIND.wood
      for (const x of [-2.9, 2.9]) b.box('#8a5a34', x, 2.2, -0.9, 0.2, 5, 0.2)
      b.box('#5d3c22', 0, 4.4, -0.9, 6.6, 1.5, 0.2)
      b.kind = KIND.plain
      if (far) return
      words(b, "JED'S GRILL", 0, 4.52, -0.76, 0.46, GOLD, 0.05)
      words(b, 'MEDIUM RARE OR', 0, 4.08, -0.76, 0.21, CREAM, 0.03)
      words(b, 'MEDIUM ACCIDENT', 0, 3.78, -0.76, 0.21, CREAM, 0.03)
    },
    1.35,
  )
  // Lights over the water, from palm to palm.
  for (const z of [47, 56, 66])
    stage.plot.at(1248).forEach((b, level) => {
      const far = level === 1
      const y = 9.4
      for (const x of [-79, -49]) {
        b.kind = KIND.steel
        b.tube('#2f4a45', x, y - 1, z, 0.16, x, y + 8, z, 0.12, far ? 4 : 9)
      }
      b.kind = KIND.plain
      stringLights(b, [-79, y + 7.8, z], [-49, y + 7.8, z], {
        sag: 1.8,
        n: far ? 12 : 24,
        size: far ? 0.3 : 0.22,
        colors: ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4'],
      })
    })
  stage.lamps.add(-64, 15, 47, '#ffd890', 22, 1.2)
  stage.lamps.add(-64, 15, 66, '#ffd890', 22, 1.2)
}

// ------------------------------------------------------------------- the house

const HOUSE = { z: 78, y: 10.4, eave: 17.4 }

/** A gable that faces south, with a room full of lamplight behind it. */
function wing(b: Bag, far: boolean, side: number) {
  const w = 18
  const { eave } = HOUSE
  const wall = eave - HOUSE.y + 1.4
  b.kind = KIND.stucco
  b.box('#f6e3bd', 0, wall / 2 - 1.4, -15, w, wall, 30)
  // The triangle under the roof.
  const top = 8.2
  const v = (x: number, y: number, z: number, c = '#f6e3bd', k = 1) =>
    b.vert(x, y, z, ink(c), k)
  const yE = wall - 1.4
  const g = [v(-w / 2, yE, 0), v(w / 2, yE, 0), v(0, yE + top - 0.6, 0)]
  b.tri(g[0], g[1], g[2])
  b.kind = KIND.roof
  // Barrel tiles in rows, each row lying on the one below it.
  const rows = far ? 2 : 11
  const cols = far ? 1 : 46
  const bend = far ? [0, 0] : [0, 0.17, 0.23, 0.17, 0]
  const [z0, z1] = [1.2, -31]
  const dz = (z1 - z0) / cols
  for (const s of [-1, 1])
    for (let r = 0; r < rows; r++) {
      const line = (u: number, z: number, up: number) =>
        [
          s * (w / 2 + 1.3) * (1 - u) + s * up * 0.5,
          yE - 1.1 + (top + 0.9) * u + up,
          z,
        ] as const
      const [u0, u1] = [r / rows, (r + 1) / rows]
      for (let k = 0; k < cols; k++) {
        const c = pick(
          ['#c4552f', '#cf6238', '#b84c2a', '#d4704a', '#a8452a', '#c95f3c'],
          Math.floor(hash(r * 31 + k * 7 + side) * 60),
        )
        for (let j = 0; j + 1 < bend.length; j++) {
          const at = (i: number) => z0 + dz * (k + i / (bend.length - 1))
          const [za, zb] = s > 0 ? [at(j), at(j + 1)] : [at(j + 1), at(j)]
          const [la, lb] =
            s > 0 ? [bend[j], bend[j + 1]] : [bend[j + 1], bend[j]]
          const lo = 0.2
          face(
            b,
            c,
            line(u0, za, lo + la),
            line(u0, zb, lo + lb),
            line(u1 + 0.004, za, la),
            line(u1 + 0.004, zb, lb),
          )
          // The end of the tile, which casts a dark line.
          face(
            b,
            '#7d3320',
            line(u0, za, -0.06),
            line(u0, zb, -0.06),
            line(u0, za, lo + la),
            line(u0, zb, lo + lb),
            0.7,
          )
        }
      }
    }
  b.kind = KIND.gloss
  // Barge boards with a row of lamps.
  for (const s of [-1, 1]) {
    b.tube(
      CHALK,
      s * (w / 2 + 1.3),
      yE - 1.2,
      1.2,
      0.3,
      0,
      yE + top - 0.3,
      1.2,
      0.3,
      far ? 4 : 8,
    )
    b.kind = KIND.bulb
    for (let k = 0; k < (far ? 7 : 15); k++) {
      const u = (k + 0.5) / (far ? 7 : 15)
      b.glow = 1
      b.phase = hash(k + side) * 0.49
      ball(
        b,
        ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4'][k % 5],
        s * (w / 2 + 1.3) * (1 - u),
        yE - 1.6 + (top + 0.9) * u,
        1.5,
        0.26,
        0.34,
        far ? 5 : 9,
        far ? 4 : 6,
      )
      b.glow = b.phase = 0
    }
    b.kind = KIND.gloss
  }
  // Windows: two below, a round one above.
  glazing(b, far, -4.4, 3.1, 0.1, 4.4, 3.4)
  glazing(b, far, 4.4, 3.1, 0.1, 4.4, 3.4)
  b.kind = KIND.gloss
  const n = far ? 8 : 26
  halo(b, CHALK, 0, yE + 2.6, 0.2, 1.7, 0.4, 0.3, n)
  b.kind = KIND.glass
  b.phase = 0.4
  const from = b.pos.length
  lathe(
    b,
    '#ffd98a',
    0,
    0,
    0,
    [
      [1.6, 0],
      [0, 0.05],
    ],
    n,
  )
  b.rework(from, (q) => q.set(q.x, yE + 2.6 - q.z, 0.12 + q.y))
  b.phase = 0
  crooked(b, far, -w / 2, w / 2, yE - 0.8, 0.5, side + 3, 0.2)
  b.kind = KIND.plain
}

/** The porch that carries the road, and the chimney that swallows it. */
function chimney(b: Bag, far: boolean) {
  // Local z is 0 at the mouth, and points back at the drivers.
  const [half, high] = [9.4, 21]
  const deep = 14
  b.kind = KIND.brick
  const c = '#b5553a'
  // The mouth: a pointed arch, wide enough for a sleigh.
  const arch = (e: number): [number, number] => [
    cos(e) * 7.5,
    5.6 + sin(e) * 6.2,
  ]
  const n = far ? 8 : 24
  const wall = (z: number, flip: boolean) => {
    const col = ink(c)
    for (let k = 0; k < n; k++) {
      const [a, e] = [(k / n) * PI, ((k + 1) / n) * PI]
      const [x0, y0] = arch(a)
      const [x1, y1] = arch(e)
      const q = [
        b.vert(x0, y0, z, col, 0.92),
        b.vert(x1, y1, z, col, 0.92),
        b.vert(x0, high, z, col),
        b.vert(x1, high, z, col),
      ]
      if (flip) b.quad(q[0], q[1], q[2], q[3])
      else b.quad(q[1], q[0], q[3], q[2])
    }
    for (const s of [-1, 1])
      b.box(
        c,
        (s * (half + 7.5)) / 2,
        high / 2 - 4,
        z - deep / 2,
        half - 7.5,
        high + 8,
        deep,
      )
  }
  wall(0, false)
  b.box(c, 0, high - 1, -deep / 2, half * 2, 2.4, deep)
  // Corbels under the crown.
  for (const [y, o] of [
    [high + 0.4, 0.5],
    [high + 1.2, 1],
    [high + 2, 0.6],
  ])
    b.box(
      y > high + 1 ? '#a84c33' : c,
      0,
      y,
      -deep / 2,
      half * 2 + o * 2,
      0.8,
      deep + o * 2,
    )
  b.kind = KIND.rock
  for (let k = 0; k <= 12; k++) {
    const e = (k / 12) * PI
    const [x, y] = [cos(e) * 8.2, 5.6 + sin(e) * 6.9]
    b.box(
      k === 6 ? '#fff3dc' : pick(['#e3d3b4', '#d8c6a4'], k),
      x,
      y,
      0.25,
      1.5,
      k === 6 ? 2.5 : 1.7,
      0.7,
      { z: e - PI / 2 },
    )
  }
  for (const s of [-1, 1])
    for (let k = 0; k < 5; k++)
      b.box(
        pick(['#e3d3b4', '#d8c6a4'], k),
        s * 8.2,
        0.5 + k * 1.1,
        0.25,
        k % 2 ? 1.7 : 1.3,
        1,
        0.7,
      )
  // Pots, of which one is occupied.
  b.kind = KIND.plaster
  for (const x of [-4.6, 4.6])
    lathe(
      b,
      TERRACOTTA,
      x,
      high + 2.4,
      -deep / 2,
      [
        [2, 0],
        [1.6, 0.6],
        [1.5, 3],
        [1.9, 3.3],
        [1.9, 3.9],
        [1.5, 3.9],
        [1.4, 1],
      ],
      far ? 8 : 26,
    )
  b.kind = KIND.fabric
  for (const s of [-1, 1]) {
    const x = 4.6 + s * 0.6
    const y = high + 5.4
    pipe(
      b,
      RED,
      [
        [x, y, -deep / 2],
        [x + s * 0.3, y + 2.2, -deep / 2 + 0.2],
        [x + s * 0.7, y + 3.6, -deep / 2 + 0.9 * s],
      ],
      0.52,
      far ? 6 : 14,
    )
    b.kind = KIND.carpet
    ball(
      b,
      '#ffffff',
      x + s * 0.7,
      y + 3.8,
      -deep / 2 + 0.9 * s,
      0.76,
      0.4,
      far ? 6 : 14,
      8,
    )
    b.kind = KIND.gloss
    ball(
      b,
      '#22252f',
      x + s * 0.75,
      y + 4.5,
      -deep / 2 + 0.9 * s,
      0.56,
      0.7,
      far ? 6 : 14,
      8,
    )
    ball(
      b,
      '#22252f',
      x + s * 0.75,
      y + 5,
      -deep / 2 + 0.9 * s + 0.6,
      0.44,
      0.4,
      far ? 6 : 14,
      8,
    )
    b.kind = KIND.fabric
  }
  // A board, a wreath and lights round the arch.
  b.kind = KIND.wood
  b.box('#5d3c22', 0, high - 4.4, 0.5, 15.6, 3.3, 0.34)
  b.kind = KIND.plain
  words(b, "SANTA'S WAY IN", 0, high - 4.4, 0.72, 0.88, '#fff3dc', 0.1)
  if (!far)
    words(b, 'KARTS: MIND THE SOOT', 0, high - 5.76, 0.72, 0.5, GOLD, 0.06)
  b.kind = KIND.bulb
  const m = far ? 12 : 34
  for (let k = 0; k <= m; k++) {
    const e = (k / m) * PI
    b.glow = 1
    b.phase = 0.5 + ((k % 6) / 6) * 0.49
    ball(
      b,
      k % 2 ? '#ff4438' : '#ffe9a8',
      cos(e) * 7.55,
      5.6 + sin(e) * 6.25,
      0.6,
      0.24,
      undefined,
      far ? 5 : 10,
      far ? 4 : 6,
    )
  }
  b.glow = b.phase = 0
  b.kind = KIND.plain
}

/** A red carpet up to the chimney, trimmed with white fur. */
function carpet(stage: Stage) {
  const [A, Z] = [1339, 1361]
  const p = { x: 0, y: 0, z: 0 }
  patch(stage, A, Z, -3.1, 3.1, '#c22a34', { kind: KIND.fabric, lift: 0.06 })
  for (const side of [-1, 1]) {
    const [a, c] = [side * 2.62, side * 2.86]
    const [l, r] = [Math.min(a, c), Math.max(a, c)]
    patch(stage, A, Z, l, r, GOLD, { lift: 0.08 })
  }
  // The fur: tufts, so that it is not a line.
  for (let s = A; s < Z; s += 0.62)
    for (const side of [-1, 1]) {
      put(sampleAt(stage.track, s), side * (3.12 + 0.08 * hash(s * 7)), 0.02, p)
      stage.plot.at(s).forEach((b, level) => {
        if (level && Math.round(s / 0.62) % 2) return
        b.home()
        b.kind = KIND.carpet
        b.lump(
          '#fbf6ec',
          p.x,
          p.y,
          p.z,
          0.36,
          0.14,
          0.44,
          s * 3 + side,
          level ? 0 : 1,
        )
        b.kind = KIND.plain
      })
    }
  // Stars, and what the elves have written on the mat.
  for (let k = 0; k < 4; k++)
    chalk(stage, 1345.4 + k * 4.2, k % 2 ? 1.4 : -1.4, (b) => {
      const c = ink(GOLD)
      const mid = b.vert(0, 0, 1.3, c)
      const rim = Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * PI * 2 + PI / 2
        const q = i % 2 ? 0.26 : 0.62
        return b.vert(cos(a) * q, sin(a) * q, 1.3, c)
      })
      rim.forEach((v, i) => b.sheet(mid, v, rim[(i + 1) % 10]))
    })
  chalk(stage, 1341.4, 0, (b) =>
    words(b, 'HO HO HO', 0, 0, 1.3, 0.62, '#fff3dc', 0.05),
  )
}

/** An empty sleigh, with a ticket under its bell. */
function sleigh(b: Bag, far: boolean) {
  const n = far ? 6 : 14
  b.kind = KIND.gloss
  const side: [number, number][] = [
    [-2.6, 0.7],
    [-2.9, 2.3],
    [-2.5, 2.7],
    [-1.8, 1.9],
    [-0.4, 1.5],
    [1.2, 1.6],
    [2.2, 2.3],
    [2.7, 2.2],
    [2.5, 1.2],
    [1.6, 0.7],
  ]
  for (const x of [-1.25, 1.13]) {
    const from = b.pos.length
    plate(b, RED, side, 0, 0.12, '#ffc531')
    b.rework(from, (v) => v.set(x + v.z, v.y, v.x))
  }
  b.box('#a5202c', 0, 0.78, -0.4, 2.4, 0.2, 4.2)
  b.box('#a5202c', 0, 1.7, -2.6, 2.4, 1.9, 0.2, { x: 0.12 })
  b.kind = KIND.fabric
  b.bevel = 0.16
  b.box('#7a1420', 0, 1.2, -1.6, 2.2, 0.6, 1.3)
  b.bevel = undefined
  b.kind = KIND.metal
  for (const x of [-1.05, 1.05]) {
    pipe(
      b,
      GOLD,
      [
        [x, 0.1, -3.2],
        [x, 0.05, 0],
        [x, 0.1, 2.6],
        [x, 0.7, 3.7],
        [x, 1.5, 3.8],
        [x, 1.8, 3.3],
      ],
      0.09,
      n,
    )
    for (const z of [-1.8, 1.2])
      b.tube(GOLD, x, 0.1, z, 0.07, x, 0.8, z, 0.07, 6)
  }
  b.kind = KIND.fabric
  // The sack, still half full.
  b.lump('#8a5a34', 0, 2, 0.1, 1.1, 1.3, 1.1, 5, 3)
  b.kind = KIND.plain
  if (far) return
  for (let k = 0; k < 4; k++) {
    const c = [ROYAL, '#2fae5e', GOLD, '#ff7ac4'][k]
    b.kind = KIND.foil
    b.box(
      c,
      -0.6 + k * 0.42,
      2.9 + (k % 2) * 0.4,
      0.2 + (k % 3) * 0.3,
      0.6,
      0.6,
      0.6,
      { y: k, z: k * 0.3 },
    )
  }
  b.kind = KIND.cardboard
  b.box('#fff27a', 0, 1.6, 2.86, 0.9, 0.6, 0.04)
  b.kind = KIND.plain
  words(b, 'NO PARKING', 0, 1.62, 2.9, 0.09, RED, 0.01)
}

/** A deer made of wire and lamps, as every front lawn has one. */
function wireDeer(b: Bag, far: boolean) {
  b.kind = KIND.bulb
  b.glow = 1
  b.phase = 0.2
  const c = '#fff2c4'
  const r = 0.055
  const line = (...p: [number, number, number][]) =>
    pipe(b, c, p, r, far ? 3 : 6)
  for (const s of [-1, 1]) {
    for (const z of [-0.85, 0.75])
      line(
        [s * 0.34, 0, z + 0.05],
        [s * 0.3, 0.75, z - 0.08],
        [s * 0.34, 1.5, z],
      )
    line(
      [s * 0.36, 1.5, -0.95],
      [s * 0.42, 1.9, -0.3],
      [s * 0.38, 1.85, 0.5],
      [s * 0.2, 2.3, 1],
      [s * 0.14, 2.9, 1.2],
    )
    line([s * 0.34, 1.4, -0.9], [s * 0.4, 1.25, 0], [s * 0.3, 1.4, 0.8])
    // Antlers.
    line([s * 0.12, 3.1, 1.1], [s * 0.4, 3.6, 0.9], [s * 0.5, 4.1, 1.05])
    line([s * 0.4, 3.6, 0.9], [s * 0.75, 3.8, 1.1])
  }
  line(
    [0, 2.05, -0.9],
    [0, 2.1, 0],
    [0, 2.2, 0.7],
    [0, 2.9, 1],
    [0, 3.2, 1.15],
    [0, 3.05, 1.6],
    [0, 2.85, 1.75],
    [0, 2.75, 1.3],
  )
  for (let k = 0; k < (far ? 2 : 5); k++) {
    const z = -0.8 + k * 0.38
    line(
      [-0.4, 1.4, z],
      [-0.3, 2, z],
      [0, 2.12, z],
      [0.3, 2, z],
      [0.4, 1.4, z],
      [0, 1.2, z],
      [-0.4, 1.4, z],
    )
  }
  ball(b, '#ff4438', 0, 2.92, 1.82, 0.13, undefined, far ? 6 : 12, 8)
  b.glow = b.phase = 0
  b.kind = KIND.plain
}

function house(stage: Stage) {
  const { y, z } = HOUSE
  for (const side of [-1, 1])
    prop(stage, 1364, side * 18.6, y, z - 1, 0, (b, far) => wing(b, far, side))
  prop(stage, 1366, 0, 17.6, 67, 0, chimney)
  // The porch under the road: posts, a door with a wreath, rocking chairs.
  prop(stage, 1364, 0, y, z - 1.6, 0, (b, far) => {
    b.kind = KIND.stucco
    b.box('#f6e3bd', 0, 3, -6, 19.4, 8.4, 0.6)
    b.kind = KIND.planks
    b.box('#d9b27c', 0, 6.7, -4, 19.6, 0.5, 15)
    b.kind = KIND.gloss
    for (const x of [-9, -5, 5, 9])
      b.tube(CHALK, x, 0, 2.6, 0.32, x, 6.6, 2.6, 0.28, far ? 6 : 14)
    b.box('#2f8f83', 0, 2.5, -5.6, 3.2, 5, 0.2)
    b.kind = KIND.leaf
    halo(b, '#2a8a4a', 0, 3.4, -5.3, 1, 0.36, 0.36, far ? 8 : 20)
    b.kind = KIND.plain
    if (far) return
    words(b, 'USE CHIMNEY', 0, 1.2, -5.42, 0.36, GOLD, 0.04)
    crooked(b, false, -9.4, 9.4, 6.3, 2.9, 8, 0.2)
  })
  // Tiles beside the road on the porch roof, with a rail of candy canes.
  for (const side of [-1, 1])
    for (let s = 1360; s < 1374; s += 3.4) {
      const p = stage.onRoad(s, side * 8.4)
      prop(stage, s, p.x, p.y, p.z, p.yaw, (b, far) => {
        b.kind = KIND.gloss
        const path = [
          [0, -0.4, 0],
          [0, 1.6, 0],
          [0, 2, 0],
          [side * -0.12, 2.36, 0],
          [side * -0.46, 2.5, 0],
          [side * -0.8, 2.36, 0],
          [side * -0.9, 2, 0],
        ] as [number, number, number][]
        if (far) pipe(b, '#ff8a84', path, 0.17, 5)
        else {
          const m = 24
          const at = (u: number): [number, number, number] => {
            const f = u * (path.length - 1)
            const i = min(path.length - 2, Math.floor(f))
            return [0, 1, 2].map(
              (j) => path[i][j] + (path[i + 1][j] - path[i][j]) * (f - i),
            ) as [number, number, number]
          }
          for (let k = 0; k < m; k++)
            pipe(
              b,
              k % 2 ? '#ffffff' : RED,
              [at(k / m), at((k + 1) / m)],
              0.18,
              10,
            )
        }
        b.kind = KIND.plain
      })
    }
  // The sleigh waits on the roof next door to the chimney.
  prop(stage, 1366, 18.6, 24.4, 71, 2.6, sleigh, 1.7)
  stage.lamps.add(0, 27, 76, '#ffd890', 26, 1.4)
}

/** The front lawn: deer, neighbours, a car with a tree on it. */
function front(stage: Stage) {
  const put = (
    s: number,
    x: number,
    z: number,
    yaw: number,
    draw: (b: Bag, far: boolean) => void,
    scale = 1,
  ) => prop(stage, s, x, stage.land.height(x, z) - 0.05, z, yaw, draw, scale)
  put(1320, -28, 83, 0.5, wireDeer, 1.9)
  put(1320, -22, 88, 0.1, wireDeer, 1.6)
  put(1300, -36, 80, 0.9, wireDeer, 1.4)
  put(
    1310,
    -30,
    118,
    PI + 0.2,
    (b, far) => {
      car(b, far, '#2f8f83', 'fifties')
      if (far) return
      // A tree on the roof, as tradition wants it.
      b.stamp(PLANTS.fir, { y: 1.62, z: -1.4, lean: PI / 2, size: 0.34 })
    },
    1.5,
  )
  put(1290, -58, 111, 2.1, (b, far) => car(b, far, '#e8534a', 'beetle'), 1.5)
  for (let i = 0; i < 9; i++) {
    const [x, z] = [-44 + i * 5 + hash(i) * 2, 120 + hash(i * 3) * 2]
    put(1300, x, z, PI + (hash(i) - 0.5), (b) =>
      person(b, i * 11 + 4, { size: 1.3, warm: true }),
    )
  }
  for (const [x, z, s] of [
    [-26, 92, 1.2],
    [-40, 88, 1.4],
    [-34, 95, 1],
    [14, 84, 1.3],
    [-14, 82.5, 1],
  ])
    put(1310, x, z, x, (b, far) => rosemary(b, far, 5, x), s)
  for (const [x, z] of [
    [-43.4, 89.6],
    [-41, 91.6],
  ])
    put(1290, x, z, 2, (b, far) => flamingo(b, far), 1.3)
  // Presents that did not fit under the tree.
  for (let i = 0; i < 6; i++)
    put(
      1340,
      9 + i * 2.1,
      88 - (i % 3) * 1.6,
      i,
      (b, far) => gift(b, far, 1.4 + (i % 2) * 0.5, 1.2, 1.4, i),
      1,
    )
}

// ------------------------------------------------------------- inside the chimney

/** From here to the hearth the bricks are as long as a kart. */
function shaft(stage: Stage) {
  const [S0, S1] = [1373, 1401]
  const zap = R.toys[0]
  const roofAt = (s: number) => 11.4 - 3.4 * ease(S0, S1, s)
  const tone = (k: number) =>
    pick(['#9a4632', '#8a3c2a', '#a85240', '#7e3626', '#93503c'], k)
  for (let s = S0; s < S1; s += 2) {
    const big = s >= zap - 1
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, s + 2)
    // A chimney keeps its walls upright: only the road slopes.
    stage.plot.at(min(s, 1399)).forEach((b, level) => {
      const half = 7.5
      const n = 10
      const ring = (o: typeof p, k: number) => {
        // Walls up to 5, then a flat arch.
        const roof = roofAt(o.s)
        const u = k / n
        const e = u * PI
        const x = u === 0 ? half : u === 1 ? -half : cos(e) * half
        const y = u === 0 || u === 1 ? roof - 5.4 : roof - 5.4 + sin(e) * 5.4
        return [o.x + x, o.y + y, o.z] as const
      }
      b.kind = big ? KIND.plaster : KIND.brick
      b.home()
      const mortar = big ? '#8d7566' : '#a85240'
      const dark = 1 - 0.35 * ease(S0, zap, s)
      // A hundred winters of soot hang under the arch.
      for (let k = 0; k < n; k++)
        face(
          b,
          mortar,
          ring(p, k + 1),
          ring(q, k + 1),
          ring(p, k),
          ring(q, k),
          dark * (big ? 0.62 : 0.9),
        )
      // A collar of brick behind the arch, or one looks past it into the sky.
      if (s === S0)
        for (let k = 0; k < n; k++) {
          const wide = (j: number) => {
            const [x, y, z] = ring(p, j)
            const mid = p.y + roofAt(p.s) - 5.4
            return [
              p.x + (x - p.x) * 1.3,
              mid + (y - mid) * 1.6,
              z - 0.02,
            ] as const
          }
          face(b, mortar, ring(p, k), ring(p, k + 1), wide(k), wide(k + 1), 0.8)
          face(b, mortar, ring(p, k + 1), ring(p, k), wide(k + 1), wide(k), 0.8)
        }
      for (const x of [-1, 1]) {
        const [a0, a1] = [
          [p.x + x * half, p.y - 1.5, p.z],
          [q.x + x * half, q.y - 1.5, q.z],
        ] as [number, number, number][]
        const [t0, t1] = [ring(p, x > 0 ? 0 : n), ring(q, x > 0 ? 0 : n)]
        if (x > 0) face(b, mortar, a1, a0, t1, t0, dark)
        else face(b, mortar, a0, a1, t0, t1, dark)
      }
      b.kind = KIND.plain
      if (!big || level) return
    })
  }
  // Bricks of the giant part, laid by hand, some of them badly.
  for (let row = 0; row < 11; row++)
    for (let i = 0; i < 9; i++)
      for (const x of [-1, 1]) {
        const s = zap + 0.6 + (i + (row % 2) * 0.5) * 1.72
        if (s > S1 - 0.6) continue
        const p = sampleAt(stage.track, s)
        const y = 3.2 + row * 1.16
        if (y < p.y - 0.8 || y > p.y + roofAt(s) - 4.6) continue
        const h = hash(row * 7.7 + i * 3.3 + x)
        stage.plot.at(min(s, 1399)).forEach((b, level) => {
          b.home()
          b.kind = KIND.concrete
          b.bevel = level ? 0 : 0.12
          b.box(
            tone(row * 5 + i * 3 + x),
            p.x + x * (7.42 - (h > 0.9 ? 0.3 : 0.05)),
            y,
            p.z,
            0.5,
            1.02,
            1.6,
            { y: (h - 0.5) * 0.05 },
          )
          b.bevel = undefined
          b.kind = KIND.plain
        })
      }
  // And the arch over them, course by course, each blacker toward the top.
  const count = 17
  for (let row = 0; row < 9; row++)
    for (let k = 0; k < count; k++) {
      const s = zap + 0.6 + (row + (k % 2) * 0.5) * 1.72
      if (s > S1 - 0.6) continue
      const p = sampleAt(stage.track, s)
      const e = ((k + 0.5) / count) * PI
      const h = hash(row * 5.3 + k * 2.9)
      const y = p.y + roofAt(s) - 5.4 + sin(e) * 5.36
      const soot = 0.32 + 0.5 * (1 - sin(e)) + 0.2 * h
      const c = new Color(tone(row * 3 + k * 7)).multiplyScalar(min(1, soot))
      stage.plot.at(min(s, 1399)).forEach((b, level) => {
        b.home()
        b.kind = KIND.concrete
        b.bevel = level ? 0 : 0.12
        b.box(
          c,
          p.x + cos(e) * (7.44 - (h > 0.88 ? 0.34 : 0.04)),
          y,
          p.z,
          0.5,
          1.1,
          1.6,
          { z: Math.atan2(sin(e) / 5.4, cos(e) / 7.5) },
        )
        b.bevel = undefined
        b.kind = KIND.plain
      })
    }
  // Soot in the corners, a web, and the rungs for the sweep.
  for (let k = 0; k < 9; k++) {
    const s = 1377 + k * 2.7
    const p = stage.onRoad(s, -7.1)
    trinket(stage, min(s, 1399), p.x, p.y, p.z, 0, (b) => {
      b.kind = KIND.steel
      pipe(
        b,
        '#4a4f57',
        [
          [0, 2.6, -0.7],
          [0.9, 2.6, -0.7],
          [0.9, 2.6, 0.7],
          [0, 2.6, 0.7],
        ],
        0.13,
        8,
      )
      b.kind = KIND.plain
    })
  }
  for (let k = 0; k < 8; k++)
    for (const side of [-1, 1]) {
      const s = 1375 + k * 3.2
      const p = stage.onRoad(s, side * 6.9)
      trinket(stage, min(s, 1399), p.x, p.y, p.z, 0, (b) => {
        b.kind = KIND.carpet
        b.lump(
          '#26211f',
          0,
          0.1,
          0,
          0.9,
          0.5 + hash(k + side) * 0.5,
          1.4,
          k + side,
          2,
        )
        b.kind = KIND.plain
      })
    }
  // From the roof one sees only that somebody left the fire on.
  const end = stage.onRoad(1398.5)
  prop(stage, 1284, end.x, end.y, end.z, 0, (b, far) => {
    const n = far ? 10 : 24
    const tones = ['#ffd98a', '#ff9a3c', '#c2481f', '#5a2014', '#2a1712']
    const radii = [0, 2.6, 4.6, 6.8, 9.6]
    b.glow = 0.9
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < n; i++) {
        const at = (j: number, r: number, c: string) => {
          const a = (j / n) * PI * 2
          return b.vert(cos(a) * r, 1.2 + sin(a) * r * 0.9, 0, ink(c))
        }
        const [a, c] = [tones[k], tones[k + 1]]
        const v = [
          at(i, radii[k], a),
          at(i + 1, radii[k], a),
          at(i, radii[k + 1], c),
          at(i + 1, radii[k + 1], c),
        ]
        b.tri(v[0], v[2], v[3])
        if (k) b.tri(v[0], v[3], v[1])
      }
    b.glow = 0
  })
  // Its light climbs the walls to meet whoever comes.
  for (const [s, up, r, k] of [
    [1396, 1.5, 16, 1.15],
    [1384, 2, 12, 0.6],
  ]) {
    const p = stage.onRoad(s)
    stage.lamps.add(p.x, p.y + up, p.z, '#ff8a34', r, k)
  }
  // Bells across the shaft: who drives through them rings Christmas in.
  for (const [s, up] of [
    [1380, 7.6],
    [1391, 6.6],
  ]) {
    const p = stage.onRoad(s)
    prop(stage, s, p.x, p.y + up, p.z, 0, (b, far) => {
      b.kind = KIND.plain
      const path = hang([-7.3, 1.6, 0], [7.3, 1.6, 0], 1.1, far ? 8 : 20)
      pipe(b, '#2a8a4a', path, 0.16, far ? 4 : 8)
      const n = far ? 5 : 9
      for (let k = 0; k < n; k++) {
        const q = path[Math.round(((k + 0.5) / n) * (path.length - 1))]
        b.kind = KIND.gloss
        b.sway = 0.05
        b.phase = k * 0.3
        lathe(
          b,
          GOLD,
          q[0],
          q[1] - 1.2,
          0,
          [
            [0.6, 0],
            [0.56, 0.1],
            [0.4, 0.34],
            [0.34, 0.75],
            [0.2, 0.98],
            [0, 1.02],
          ],
          far ? 7 : 20,
        )
        ball(b, '#a8741c', q[0], q[1] - 1.24, 0, 0.16, undefined, 9, 6)
        b.sway = b.phase = 0
      }
      b.kind = KIND.fabric
      for (const x of [-7, 7]) b.box(RED, x, 1.5, 0.2, 1, 1, 0.4, { z: 0.7 })
      b.kind = KIND.plain
    })
    stage.lamps.add(p.x, p.y + up - 1, p.z, '#ffc46a', 9, 0.8)
  }
}

// ------------------------------------------------------- what covers the little world

/** From the air there is only a neighbourhood where the drain and creek run. */
function lid(stage: Stage) {
  const { samples } = stage.track
  const hidden = (x: number, z: number) => {
    let best = Infinity
    let at = 0
    for (let i = 0; i < samples.length; i += 3) {
      const p = samples[i]
      const d = (p.x - x) ** 2 + (p.z - z) ** 2
      if (d < best) {
        best = d
        at = p.s
      }
    }
    return at > 799 && at < 1201
  }
  const [X0, X1, Z0, Z1] = [-250, -52, -70, 290]
  const step = 9
  const nx = Math.round((X1 - X0) / step)
  const nz = Math.round((Z1 - Z0) / step)
  const own: boolean[][] = []
  for (let j = 0; j <= nz; j++)
    own.push(
      Array.from({ length: nx + 1 }, (_, i) =>
        hidden(X0 + i * step, Z0 + j * step),
      ),
    )
  const height = (i: number, j: number) => {
    const [x, z] = [X0 + i * step, Z0 + j * step]
    const h = stage.land.height(x, z)
    if (!own[j]?.[i]) return h - 0.4
    let near = 9
    for (let b = -2; b <= 2; b++)
      for (let a = -2; a <= 2; a++)
        if (own[j + b]?.[i + a] === false) near = min(near, Math.hypot(a, b))
    const flat = 12.6 + noise2(x / 50, z / 50) * 3
    return max(h, h + (flat - h) * min(1, near / 2.4)) - 0.2
  }
  const tones = ['#7fae52', '#8cb457', '#74a44a', '#a5bf63']
  stage.plot.both(1284, (b) => {
    b.kind = KIND.leaf
    let old: number[] | null = null
    for (let j = 0; j <= nz; j++) {
      const now = Array.from({ length: nx + 1 }, (_, i) =>
        b.vert(
          X0 + i * step,
          height(i, j),
          Z0 + j * step,
          ink(pick(tones, i * 0.7 + j * 0.4 + hash(i + j * 31))),
          0.94 + 0.1 * hash(i * 7 + j),
        ),
      )
      if (old)
        for (let i = 0; i < nx; i++)
          if (own[j][i] || own[j - 1][i] || own[j][i + 1] || own[j - 1][i + 1])
            b.quad(now[i], now[i + 1], old[i], old[i + 1])
      old = now
    }
    b.kind = KIND.plain
  })
  // Houses, palms and a street that somebody else lives in.
  const walls = [
    '#f4dcae',
    '#b9cfa3',
    '#f2b48c',
    '#f6ead2',
    '#e79a78',
    '#d9c6e0',
  ]
  const homes: [number, number, number][] = [
    [-104, 196, 0.4],
    [-128, 176, 0.5],
    [-120, 218, 3.5],
    [-150, 200, 3.6],
    [-172, 176, 0.6],
    [-146, 120, 1.4],
    [-150, 88, 1.5],
    [-118, 100, -1.5],
    [-116, 66, -1.6],
    [-150, 52, 1.6],
    [-190, 110, 1.4],
    [-196, 70, 1.5],
  ]
  const y = (x: number, z: number) =>
    height(Math.round((x - X0) / step), Math.round((z - Z0) / step))
  homes.forEach(([x, z, yaw], i) =>
    stage.plot.both(1284, (b) => {
      b.place(x, y(x, z) - 0.2, z, yaw, 1.1)
      villa(b, true, { wall: walls[i % 6], door: TERRACOTTA, lit: i % 6 })
      b.home()
    }),
  )
  const grove = new Grove(stage, [])
  for (const [x, z] of homes) grove.take(x, z)
  for (let i = 0; i < 130; i++) {
    const [x, z] = [
      X0 + 8 + hash(i * 3.1) * (X1 - X0 - 20),
      Z0 + 8 + hash(i * 7.3) * (Z1 - Z0 - 16),
    ]
    if (
      !own[Math.round((z - Z0) / step)]?.[Math.round((x - X0) / step)] ||
      !grove.free(x, z, 6)
    )
      continue
    grove.take(x, z)
    const kind = [
      PLANTS.palm,
      PLANTS.oak,
      PLANTS.gum,
      PLANTS.olive,
      PLANTS.pine,
    ][i % 5]
    const tree = Array.isArray(kind) ? kind[i % kind.length] : kind
    stage.plot.both(1284, (b) =>
      b.stamp(tree, {
        x,
        y: y(x, z) - 0.4,
        z,
        turn: i,
        size: 0.9 + hash(i) * 0.4,
      }),
    )
  }
}

/** The drive: slabs of concrete, and an afternoon with a bucket of chalk. */
function drive(stage: Stage) {
  // Long letters, as on any road: one reads them flat and from afar.
  const write = (
    s: number,
    lat: number,
    text: string,
    size: number,
    color: string,
    turn = 0,
  ) =>
    chalk(
      stage,
      s,
      lat,
      (b) => {
        const from = b.pos.length
        words(b, text, 0, 0, 0, size, color, 0.05)
        b.rework(from, (v) => (v.y *= 2.3))
      },
      turn,
    )
  const [pink, blue, lemon, mint] = ['#f0408c', '#2f7be0', '#e8483a', '#1f9a56']
  write(1270, -4.2, 'EVERLYN', 1.05, pink, 0.06)
  write(1274.6, -4, 'WAS HERE', 0.8, '#7a5be0', 0.04)
  write(1280, 4.4, 'ELIZA TOO', 0.85, blue, -0.05)
  write(1290, -2.6, 'SANTA', 1.5, lemon, 0.03)
  write(1295, -2.6, 'THIS WAY', 1, '#7a5be0', 0.03)
  write(1308, 4.4, 'EMERSON', 1.05, mint, -0.08)
  write(1312.6, 4.6, 'NO. 1', 0.95, '#7a5be0', -0.05)
  // Arrows, hearts, a sun and a snowman.
  const stroke = (b: Bag, c: string, path: [number, number][], w = 0.2) => {
    for (let i = 0; i + 1 < path.length; i++) {
      const [[x, y], [q, r]] = [path[i], path[i + 1]]
      const long = Math.hypot(q - x, r - y) || 1
      const [dx, dy] = [((q - x) / long) * w, ((r - y) / long) * w]
      const v = [
        [x - dy - dx, y + dx - dy],
        [x + dy - dx, y - dx - dy],
        [q - dy + dx, r + dx + dy],
        [q + dy + dx, r - dx + dy],
      ].map(([a, e]) => b.vert(a, e, 0, ink(c)))
      b.sheet(v[0], v[1], v[3])
      b.sheet(v[0], v[3], v[2])
    }
  }
  const round = (x: number, y: number, r: number, n = 26) =>
    Array.from({ length: n + 1 }, (_, k): [number, number] => {
      const a = (k / n) * PI * 2
      return [x + cos(a) * r, y + sin(a) * r]
    })
  for (const [s, lat] of [
    [1297.6, -3.4],
    [1301.6, -3.6],
  ])
    chalk(stage, s, lat, (b) =>
      stroke(
        b,
        lemon,
        [
          [-1.6, 0],
          [0, 1.8],
          [1.6, 0],
        ],
        0.26,
      ),
    )
  chalk(stage, 1284.6, 5, (b) => {
    stroke(b, '#7a5be0', round(0, 0, 1.5))
    stroke(b, '#7a5be0', round(0, 2.5, 1.05))
    stroke(b, '#7a5be0', round(0, 4.2, 0.72))
    stroke(b, '#ff9a3c', [
      [0, 4.2],
      [0.9, 4.1],
    ])
    for (const x of [-0.26, 0.26]) stroke(b, INK, round(x, 4.4, 0.07, 6), 0.06)
    stroke(b, pink, [
      [-0.9, 3.4],
      [0.9, 3.4],
      [1.2, 2.6],
    ])
  })
  for (const [s, lat, c] of [
    [1268.4, 6.4, lemon],
    [1305, 7.4, lemon],
  ] as const)
    chalk(stage, s, lat, (b) => {
      stroke(b, c, round(0, 0, 1))
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * PI * 2
        stroke(
          b,
          '#ffb05a',
          [
            [cos(a) * 1.4, sin(a) * 1.4],
            [cos(a) * 2.1, sin(a) * 2.1],
          ],
          0.12,
        )
      }
    })
  for (const [s, lat, c, r] of [
    [1280.4, -6.6, pink, 1],
    [1315, -1.8, '#ff6b7a', 1.3],
    [1321, 5.8, pink, 0.9],
  ] as const)
    chalk(stage, s, lat, (b) =>
      stroke(
        b,
        c,
        Array.from({ length: 27 }, (_, k): [number, number] => {
          const a = (k / 26) * PI * 2
          return [
            r * sin(a) ** 3,
            r *
              (0.8 * cos(a) -
                0.32 * cos(2 * a) -
                0.12 * cos(3 * a) -
                0.05 * cos(4 * a)),
          ]
        }),
        0.15,
      ),
    )
}

/** The neighbours across the drive. One of them has given up. */
function neighbours(stage: Stage) {
  const round = (
    turn: number,
    r: number,
    yaw: number,
    draw: (b: Bag, far: boolean) => void,
    scale = 1,
  ) => {
    const a = turn * PI
    const [x, z] = [-32 + cos(a) * r, 74 + sin(a) * r]
    const s = 1262 + (1 - turn) * 100
    prop(
      stage,
      s,
      x,
      stage.land.height(x, z) - 0.08,
      z,
      Math.atan2(cos(a), -sin(a)) + yaw,
      draw,
      scale,
    )
  }
  round(
    0.66,
    66,
    -0.25,
    (b, far) => villa(b, far, { wall: '#d9c6a2', door: '#7a4a2c', lit: 0 }),
    1.2,
  )
  round(
    0.42,
    70,
    -0.1,
    (b, far) =>
      villa(b, far, { wall: '#c9d6c2', door: TERRACOTTA, lit: 3, flip: true }),
    1.2,
  )
  // Jed has nine thousand lights. The man across the road has five letters.
  round(0.6, 47.5, -0.5, (b, far) => {
    b.kind = KIND.wood
    for (const x of [-4.4, 4.4]) b.box('#7a5638', x, 1.6, -0.2, 0.3, 4, 0.3)
    b.kind = KIND.plain
    b.box('#20283c', 0, 3.6, -0.1, 10.4, 3.2, 0.24)
    b.kind = KIND.bulb
    b.glow = 1
    words(b, 'DITTO', 0, 3, 0.08, 1.9, GOLD, 0.16)
    if (!far)
      for (const [x, y] of [
        [-4.6, 4.5],
        [-4.6, 3.9],
        [-4.6, 3.3],
      ])
        ball(b, '#ff5a4d', x, y - 0.5, 0.12, 0.14, 0.14, 8, 5)
    b.tube('#ff5a4d', -0.6, 2.45, 0.1, 0.1, -4, 2.45, 0.1, 0.1, 6)
    for (const d of [-1, 1])
      b.tube('#ff5a4d', -4, 2.45, 0.1, 0.1, -3.4, 2.45 + d * 0.34, 0.1, 0.1, 6)
    b.glow = 0
    b.kind = KIND.plain
  })
  round(0.48, 48, -0.55, snowman, 1.05)
  round(0.79, 47, -0.5, (b, far) => penguin(b, far, GOLD), 1.2)
  round(0.76, 49.4, -0.5, (b, far) => penguin(b, far, '#3aa35c'), 0.86)
  round(0.82, 49.6, -0.4, (b, far) => penguin(b, far, '#ff8fc0'), 0.7)
}

export function* yard(stage: Stage): Generator<string, void> {
  pool(stage)
  board(stage)
  judges(stage)
  yield 'pool'
  patio(stage)
  yield 'patio'
  house(stage)
  yield 'house'
  front(stage)
  yield 'front lawn'
  drive(stage)
  neighbours(stage)
  carpet(stage)
  yield 'neighbours'
  shaft(stage)
  yield 'chimney'
  lid(stage)
  yield 'neighbourhood'
  void STEEL
}
