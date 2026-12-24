// The sports park: a stadium round the big match, the diamond, and what a home
// run flies over on its way to the drain.
import { colors } from '../../../../contracts'
import { PLANTS } from '../../foliage'
import { put, sampleAt } from '../../course'
import { type Bag, ease, hash, ink, KIND } from '../../mesh'
import type { Model } from '../../clones'
import { person } from '../../people'
import { ball, hang, lathe, pipe } from '../../shapes'
import { Grove, type Stage } from '../../stage'
import { bunting, car, type CarLook, stall } from '../../town'
import { ballpark } from './ballpark'
import { face, halo, patch, prop, sheet } from './draw'
import { R } from './layout'
import { baseball, crooked } from './models'
import {
  CHALK,
  CREAM,
  GOLD,
  INK,
  NAVY,
  PARTY,
  RED,
  ROYAL,
  STEEL,
  TURF,
} from './palette'
import { words, star } from './room'
import { built, valley } from './valley'
import { KIN } from './row'

const { sin, cos, PI, max, min } = Math

// ----------------------------------------------------------------- the stands

/** A shell seat of the size of a grown-up. Its front is +z. */
const SEAT: Model = {
  key: 'rosemary-seat',
  size: 0.8,
  hues: ['#ffc531', '#c4ccd4'],
  reach: [10, 34, 90, Infinity],
  draw(b, level) {
    b.kind = KIND.gloss
    b.slot = 1
    if (level > 1) {
      b.box('#ffffff', 0, 0.44, 0, 0.5, 0.07, 0.46)
      if (level < 3) b.box('#ffffff', 0, 0.76, -0.22, 0.5, 0.5, 0.06)
      b.slot = 0
      return
    }
    b.bevel = 0.05
    b.box('#ffffff', 0, 0.42, 0.02, 0.52, 0.1, 0.48)
    b.box('#ffffff', 0, 0.76, -0.24, 0.52, 0.56, 0.08, { x: -0.12 })
    b.bevel = 0
    b.slot = 2
    b.kind = KIND.steel
    b.box('#ffffff', 0, 0.2, -0.1, 0.1, 0.42, 0.2)
    b.slot = 0
    b.kind = KIND.plain
  },
}

/** What the boards round the pitch have to say. */
const BOARDS: [string, string, string][] = [
  ['EAT YOUR SPROUTS', '#2fae5e', CREAM],
  ['GO GOPHERS!', ROYAL, GOLD],
  ['JED IS ASLEEP', '#fffaf0', RED],
  ['HONK HONK', GOLD, INK],
  ['LOST: ONE SOCK', '#8d5be0', CREAM],
  ['MORE PIE', RED, CREAM],
  ['WAS IT IN? YES', '#1f8bd6', CREAM],
  ['RIPE AT LAST', '#4c8a34', '#e4ec9d'],
  ['BUY A BIGGER VAN', '#ff7a3d', CREAM],
  ['ASK THERESA', '#25b5b0', CREAM],
  ['NAPS: 9 TO 5', '#22336e', GOLD],
]

const ROWS = 9
const BAY = 10.9

/** One bay of a stand. It looks along +z, and climbs away behind. */
function bay(b: Bag, far: boolean, k: number, home: boolean) {
  const seats = home ? [GOLD, ROYAL] : ['#4c8a34', '#e4ec9d']
  // Boards at the edge of the pitch.
  const [text, back, tone] =
    BOARDS[((k % BOARDS.length) + BOARDS.length) % BOARDS.length]
  b.kind = KIND.gloss
  b.box(back, 0, 0.62, 0.35, BAY - 0.1, 1.24, 0.24)
  b.kind = KIND.steel
  b.box('#dfe5ea', 0, 1.27, 0.35, BAY, 0.08, 0.32)
  b.kind = KIND.plain
  const size = min(0.78, ((BAY - 1) / (text.length * 6 - 1)) * 5)
  words(b, text, 0, 0.62 - size / 2, 0.5, size, tone, 0.06)
  // Steps of concrete.
  b.kind = KIND.concrete
  b.box('#b9b5aa', 0, 0.75, -0.4, BAY, 2.5, 0.3)
  for (let r = 0; r < ROWS; r++) {
    const y = 1.3 + r * 0.86
    const z = -1.3 - r * 1.5
    b.box(r % 2 ? '#c9c6bd' : '#bfbcb4', 0, y - 1.4, z, BAY, 2.8, 1.5)
  }
  b.kind = KIND.plain
  const n = 13
  for (let r = 0; r < ROWS; r++) {
    const y = 1.3 + r * 0.86
    const z = -1.35 - r * 1.5
    for (let i = 0; i < n; i++) {
      // The steps run up the middle of every other bay.
      if (k % 2 === 0 && Math.abs(i - 6) < 1) continue
      const x = (i - (n - 1) / 2) * 0.82
      const seed = k * 131 + r * 17 + i * 3.1 + (home ? 0 : 900)
      // The seats spell a stripe.
      b.stamp(SEAT, { x, y, z, hues: [seats[(i + r + k) % 5 < 2 ? 1 : 0]] })
      if (hash(seed) > 0.62) continue
      const up = hash(seed * 1.7) > 0.72
      const fan = hash(seed * 2.3)
      person(b, seed, {
        x: x + (hash(seed * 4.1) - 0.5) * 0.12,
        y: up ? y : y + 0.47,
        z: up ? z + 0.35 : z + 0.05,
        sits: !up,
        warm: hash(seed * 7.7) > 0.6,
        shirt: fan < 0.5 ? seats[fan < 0.26 ? 0 : 1] : undefined,
      })
    }
  }
  if (k % 2 === 0) {
    b.kind = KIND.gloss
    for (let r = 0; r < ROWS; r++)
      b.box('#ffd24a', 0, 1.32 + r * 0.86, -0.62 - r * 1.5, 1.6, 0.05, 0.12)
  }
  // The roof hangs from masts behind the last row.
  const back2 = -ROWS * 1.5 - 1.2
  b.kind = KIND.steel
  const mast = 15.4
  for (const x of [-BAY / 2, BAY / 2]) {
    b.tube(CHALK, x, 0, back2, 0.28, x, mast + 2.6, back2, 0.2, far ? 5 : 12)
    b.tube(
      CHALK,
      x,
      mast - 2.2,
      back2,
      0.13,
      x,
      mast + 0.4,
      0.4,
      0.1,
      far ? 3 : 8,
    )
    b.tube(
      CHALK,
      x,
      mast + 2.4,
      back2,
      0.07,
      x,
      mast + 0.5,
      -3,
      0.07,
      far ? 3 : 6,
    )
    if (!far)
      for (let i = 1; i < 6; i++) {
        const u = i / 6
        const z = back2 + (0.4 - back2) * u
        b.tube(
          CHALK,
          x,
          mast - 2.2 + 2.6 * u,
          z,
          0.05,
          x,
          mast + 0.9 - u * 0.3,
          z + 1.2,
          0.05,
          5,
        )
      }
  }
  b.kind = KIND.metal
  const lip = [mast + 0.55, 1.2] as const
  for (let i = 0; i < 4; i++) {
    const x0 = -BAY / 2 + (i * BAY) / 4
    const tone = (i + k * 4) % 2 ? CHALK : home ? ROYAL : '#4c8a34'
    const x1 = x0 + BAY / 4
    const high = mast + 1.7
    face(
      b,
      tone,
      [x0, lip[0], lip[1]],
      [x1, lip[0], lip[1]],
      [x0, high, back2 - 1.2],
      [x1, high, back2 - 1.2],
    )
    face(
      b,
      tone,
      [x1, lip[0] - 0.08, lip[1]],
      [x0, lip[0] - 0.08, lip[1]],
      [x1, high - 0.08, back2 - 1.2],
      [x0, high - 0.08, back2 - 1.2],
      0.82,
    )
  }
  b.box(home ? GOLD : '#e4ec9d', 0, lip[0] - 0.1, lip[1], BAY, 0.5, 0.16)
  crooked(b, far, -BAY / 2, BAY / 2, lip[0] - 0.5, lip[1] + 0.05, k, 0.16)
  b.kind = KIND.plain
  b.glow = 0
}

/** Four masts with a wall of lamps each. */
export function floodlight(b: Bag, far: boolean) {
  b.kind = KIND.steel
  const H = 34
  for (const [x, z] of [
    [-1.3, -1],
    [1.3, -1],
    [0, 1.3],
  ])
    b.tube(STEEL, x, -2, z, 0.3, x * 0.5, H, z * 0.5, 0.18, far ? 4 : 10)
  if (!far)
    for (let k = 0; k < 11; k++) {
      const [u, v] = [k / 11, (k + 1) / 11]
      const at = (x: number, z: number, t: number) =>
        [x * (1 - t * 0.5), H * t, z * (1 - t * 0.5)] as const
      for (const [p, q] of [
        [
          [-1.3, -1],
          [1.3, -1],
        ],
        [
          [1.3, -1],
          [0, 1.3],
        ],
        [
          [0, 1.3],
          [-1.3, -1],
        ],
      ]) {
        const [x0, y0, z0] = at(p[0], p[1], u)
        const [x1, y1, z1] = at(q[0], q[1], v)
        b.tube(STEEL, x0, y0, z0, 0.07, x1, y1, z1, 0.07, 4)
      }
    }
  b.box('#39414f', 0, H + 2.4, 0, 11, 6.6, 0.5, { x: 0.32 })
  b.kind = KIND.bulb
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      const x = -4.4 + i * 1.76
      const v = -2.4 + j * 1.6
      b.phase = hash(i * 3 + j) * 0.4
      b.glow = 1
      const [y, z] = [H + 2.4 + v * cos(0.32), v * sin(0.32) + 0.4]
      if (far) b.box('#fff6da', x, y, z, 1.4, 1.2, 0.2, { x: 0.32 })
      else {
        ball(b, '#fff6da', x, y, z + 0.05, 0.62, 0.62, 12, 6)
        b.glow = 0
        b.kind = KIND.steel
        halo(b, '#dfe5ea', x, y, z + 0.1, 0.68, 0.1, 0.4, 14)
        b.kind = KIND.bulb
      }
    }
  b.glow = 0
  b.kind = KIND.plain
}

/** The way in, under a football the size of a house. */
function gate(stage: Stage) {
  const p = stage.onRoad(379)
  prop(stage, 379, p.x, p.y, p.z, p.yaw, (b, far) => {
    b.kind = KIND.gloss
    for (const s of [-1, 1]) {
      lathe(
        b,
        (_r, k) => (k % 4 < 2 ? ROYAL : GOLD),
        s * 15.2,
        -1,
        0,
        [
          [1.5, 0],
          [1.5, 1.4],
          [1.05, 1.8],
          [0.95, 11],
          [1.4, 11.4],
          [1.4, 12.2],
          [0, 12.6],
        ],
        far ? 8 : 24,
      )
      ball(
        b,
        GOLD,
        s * 15.2,
        12.6,
        0,
        0.9,
        undefined,
        far ? 6 : 16,
        far ? 4 : 10,
      )
    }
    const arch = Array.from({ length: 13 }, (_, k) => {
      const u = k / 12
      return [-15 + u * 30, 9.4 + sin(u * PI) * 3.4, 0] as const
    })
    b.kind = KIND.steel
    pipe(b, CHALK, arch, 0.34, far ? 5 : 12)
    pipe(
      b,
      CHALK,
      arch.map(([x, y]) => [x, y - 1.9, 0] as const),
      0.34,
      far ? 5 : 12,
    )
    b.kind = KIND.plain
    // Letters stand on the lower pipe.
    ;[...'THEBIGMATCH'].forEach((c, i) => {
      const gap = i > 2 ? 0.9 : 0
      const gap2 = i > 5 ? 0.9 : 0
      const x = -11.6 + i * 2.14 + gap + gap2
      const u = (x + 15) / 30
      b.kind = KIND.bulb
      b.glow = 1
      b.phase = 0.2
      words(
        b,
        c,
        x,
        8.1 + sin(u * PI) * 3.4,
        0.3,
        1.5,
        i % 2 ? '#fff0a8' : '#ffffff',
        0.3,
      )
      b.glow = 0
    })
    b.kind = KIND.plain
  })
}

/** A wooden team bench with a roof, and those who wait for their turn. */
function dugout(b: Bag, far: boolean, home: boolean) {
  b.kind = KIND.gloss
  b.box(home ? ROYAL : '#4c8a34', 0, 1.3, -1.2, 9, 2.8, 0.2)
  for (const x of [-4.5, 4.5])
    b.box(home ? GOLD : '#e4ec9d', x, 1.3, -0.1, 0.24, 2.8, 2.4)
  b.box(home ? GOLD : '#e4ec9d', 0, 2.8, 0, 9.4, 0.2, 2.9, { x: 0.08 })
  b.kind = KIND.planks
  b.box('#b97c44', 0, 0.62, -0.6, 8.4, 0.16, 0.8)
  b.kind = KIND.plain
  if (far) return
  for (let i = 0; i < 7; i++)
    person(b, i * 7.3 + (home ? 0 : 50), {
      x: -3.6 + i * 1.2,
      y: 0.72,
      z: -0.6,
      sits: true,
      size: 1.1,
      shirt: home ? GOLD : '#4c8a34',
      who: i % 2 ? 'runner' : 'tail',
    })
}

function* stadium(stage: Stage) {
  const bays = 9
  for (let k = 0; k < bays; k++) {
    const s = 390 + (k + 0.5) * BAY
    for (const side of [-1, 1]) {
      const at = stage.onRoad(s, side * 22.8)
      const yaw = at.yaw + (side < 0 ? -PI / 2 : PI / 2)
      prop(stage, s, at.x, at.y, at.z, yaw, (b, far) =>
        bay(b, far, k * 2 + (side > 0 ? 1 : 4), side < 0),
      )
      yield 'stand'
    }
  }
  gate(stage)
  for (const [s, lat] of [
    [386, -46],
    [386, 46],
    [492, -47],
    [474, 47],
  ]) {
    const at = stage.onRoad(s, lat)
    // Every wall of lamps looks at the middle of the pitch.
    const mid = stage.onRoad(436)
    const yaw = Math.atan2(-(mid.x - at.x), mid.z - at.z)
    prop(stage, s, at.x, at.y + 3, at.z, yaw, floodlight)
  }
  // Corner flags, and benches for those who are not on.
  for (const s of [389, 489])
    for (const side of [-1, 1]) {
      const at = stage.onRoad(s, side * 20.4)
      prop(stage, s, at.x, at.y, at.z, at.yaw, (b) => {
        b.kind = KIND.gloss
        b.tube(CHALK, 0, 0, 0, 0.07, 0, 2.6, 0, 0.05, 8)
        ball(b, GOLD, 0, 2.66, 0, 0.09, undefined, 10, 7)
        flag(b, side < 0 ? GOLD : '#4c8a34', 0.05, 2.55, 1.3, 0.86)
        b.kind = KIND.plain
      })
    }
  // Paint on the grass, a hair above it.
  const line = { lift: 0.035, kind: KIND.plain }
  const W = 20.2
  patch(stage, 389, 389.5, -W, W, CHALK, line)
  patch(stage, 437, 437.5, -W, W, CHALK, line)
  patch(stage, 489, 489.5, -W, W, CHALK, line)
  patch(stage, 389, 489, -W - 0.4, -W, CHALK, line)
  patch(stage, 389, 489, W, W + 0.4, CHALK, line)
  patch(stage, 470, 470.45, -11, 11, CHALK, line)
  for (const x of [-11, 11])
    patch(stage, 470, 489, x - 0.2, x + 0.2, CHALK, line)
}

/** A flag that a breeze has got hold of. Its pole stands at `x`. */
export function flag(
  b: Bag,
  color: string,
  x: number,
  top: number,
  long: number,
  high: number,
) {
  const [m, n] = [14, 5]
  const c = ink(color)
  b.kind = KIND.fabric
  const rows = Array.from({ length: n + 1 }, (_, j) =>
    Array.from({ length: m + 1 }, (_, i) => {
      const [u, v] = [i / m, j / n]
      const wave = sin(u * 7.5 + v * 1.2) * 0.13 * long * u ** 0.7
      b.sway = 0.09 * u
      b.phase = 0.2 + u * 0.3
      return b.vert(
        x + u * long * 0.94,
        top - v * high - u * u * 0.16 * high,
        wave,
        c,
        0.9 + 0.14 * cos(u * 7.5 + v * 1.2),
      )
    }),
  )
  for (let j = 0; j < n; j++)
    for (let i = 0; i < m; i++) {
      const [p, q, r, t] = [
        rows[j][i],
        rows[j][i + 1],
        rows[j + 1][i],
        rows[j + 1][i + 1],
      ]
      b.sheet(p, q, t)
      b.sheet(p, t, r)
    }
  b.sway = b.phase = 0
}

/** The middle circle, with the team's G in it. */
function circle(stage: Stage) {
  const at = stage.onRoad(437.2)
  prop(stage, 437, at.x, at.y + 0.045, at.z, at.yaw, (b, far) => {
    const n = far ? 48 : 180
    const c = ink(CHALK)
    let old: number[] | null = null
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * PI * 2
      const now = [7.7, 8.1].map((r) => b.vert(sin(a) * r, 0, cos(a) * r, c))
      if (old) {
        b.tri(old[0], old[1], now[1])
        b.tri(old[0], now[1], now[0])
      }
      old = now
    }
  })
}

// ---------------------------------------------------------------- the diamond

/** Grass of the outfield, mown in stripes, and the chalk between the bases. */
function mown(stage: Stage) {
  const { track } = stage
  const wide = (s: number) => {
    const p = sampleAt(track, s)
    return p.leftW + 0.2
  }
  const edge = (s: number) =>
    -8.4 + 3 * ease(500, 520, s) - 4 * ease(548, 568, s)
  const [A, Z] = [498, 566]
  for (let s = A; s < Z; s += 2) {
    const [p, q] = [sampleAt(track, s), sampleAt(track, s + 2)]
    const tone = TURF[Math.floor((s - A) / 6) % 2]
    const o = { x: 0, y: 0, z: 0 }
    for (const b of stage.plot.at(s)) {
      const at = (r: typeof p, lat: number) => {
        put(r, lat, 0.03, o)
        return b.vert(o.x, o.y, o.z, ink(tone))
      }
      const [e, f] = [edge(s), edge(s + 2)]
      if (-wide(s) > e || -wide(s + 2) > f) continue
      b.kind = KIND.lawn
      b.quad(at(p, -wide(s)), at(p, e), at(q, -wide(s + 2)), at(q, f))
      b.kind = KIND.plain
    }
  }
  for (let s = 500; s < 588; s += 2) patch(stage, s, s + 2, 5.9, 6.15, CHALK)
  // Slides, stops and one long argument, all still to be read in the dirt.
  for (let k = 0; k < 11; k++) {
    const s = 504 + hash(k * 3.1) * 66
    const lat = -3 + hash(k * 5.7) * 8
    const long = 2.4 + hash(k * 7.9) * 5
    for (const d of [0, 0.7])
      patch(stage, s, s + long, lat + d, lat + d + 0.24, '#b7643f', {
        kind: KIND.sand,
        far: false,
        lift: 0.02,
      })
  }
}

/** Something white at the edge of each base, a lamp on it, and a coach. */
function base(stage: Stage, s: number, n: number) {
  const at = stage.onRoad(s, 11.6)
  prop(stage, s, at.x, at.y, at.z, at.yaw, (b, far) => {
    b.kind = KIND.fabric
    b.bevel = 0.22
    b.box('#fffaf0', 0, 0.42, 0, 3.4, 0.84, 3.4, { y: PI / 4 })
    b.bevel = 0
    b.kind = KIND.bulb
    b.glow = 1
    for (let k = 0; k < (far ? 4 : 16); k++) {
      const a = (k / (far ? 4 : 16)) * PI * 2 + PI / 4
      const r = 2.4 / (Math.abs(cos(a - 0)) + Math.abs(sin(a - 0)))
      b.phase = 0.5 + ((k % 4) / 4) * 0.48
      ball(
        b,
        k % 2 ? '#ffd24a' : '#ff5a4d',
        cos(a) * r,
        0.86,
        sin(a) * r,
        0.17,
        undefined,
        far ? 4 : 8,
        far ? 3 : 5,
      )
    }
    b.glow = 0
    b.kind = KIND.steel
    b.tube('#dfe5ea', 1.9, 0, -1.9, 0.14, 1.9, 5, -1.9, 0.1, far ? 4 : 10)
    b.kind = KIND.gloss
    const y = 6.2
    lathe(
      b,
      RED,
      1.9,
      y - 1.4,
      -1.9,
      [
        [0, 0],
        [0.9, 0.3],
        [1.4, 1.4],
        [0.9, 2.5],
        [0, 2.8],
      ],
      far ? 6 : 20,
    )
    words(b, String(n), 1.9, y - 0.8, -0.5, 1.6, '#ffffff', 0.12)
    words(b, String(n), -1.9 + 3.8, y - 0.8, -0.5, 1.6, '#ffffff', 0.12)
    b.kind = KIND.plain
    if (!far)
      person(b, n * 17.3, {
        x: -1.6,
        z: -2.6,
        size: 1.15,
        who: 'dad',
        shirt: GOLD,
        hair: ROYAL,
        turn: 0.4,
      })
  })
}

/** The outfield wall, with holes for those who have no ticket. */
function outfield(stage: Stage) {
  const jokes = [
    'HIT IT HERE',
    'WIN A HAM',
    'GOPHERS 25',
    'PIE',
    'OH DEER',
    'NO REFUNDS',
    'HI THERESA',
  ]
  let k = 0
  for (let s = 503; s < 590; s += 8.2, k++) {
    const [p, q] = [stage.onRoad(s, -17.2), stage.onRoad(s + 8.2, -17.2)]
    const x = (p.x + q.x) / 2
    const z = (p.z + q.z) / 2
    const long = Math.hypot(q.x - p.x, q.z - p.z) + 0.1
    const yaw = Math.atan2(q.z - p.z, q.x - p.x)
    const word = jokes[k % jokes.length]
    const tone = ['#1d5c46', '#1d5c46', ROYAL, '#1d5c46', RED][k % 5]
    const i = k
    prop(stage, s + 4, x, p.y - 0.3, z, yaw, (b, far) => {
      b.kind = KIND.planks
      b.box(tone, 0, 2, 0, long, 4.2, 0.4)
      b.kind = KIND.gloss
      b.box(GOLD, 0, 4.2, 0, long, 0.34, 0.6)
      b.kind = KIND.plain
      const size = min(1.7, ((long - 1) / (word.length * 6 - 1)) * 5)
      words(b, word, 0, 2.3 - size / 2, 0.24, size, CREAM, 0.08)
      if (!far)
        // Faces over the top, and an ice cream.
        for (let j = 0; j < 7; j++) {
          const seed = i * 13 + j * 3.7
          if (hash(seed) > 0.7) continue
          person(b, seed, {
            x: -long / 2 + 0.7 + j * 1.16,
            y: 2.9 + hash(seed * 3) * 0.3,
            z: -0.7,
            size: 1.1,
          })
        }
    })
  }
}

/** The infield: grass stripes, the mound, and a very small dog who has the ball. */
function infield(stage: Stage) {
  const mid = stage.site(546, 38, stage.onRoad(546).y)
  prop(stage, 546, mid.x, mid.y, mid.z, mid.p.yaw, (b, far) => {
    b.kind = KIND.dirt
    lathe(
      b,
      '#c8703f',
      0,
      -0.4,
      0,
      [
        [6.6, 0],
        [5, 0.55],
        [2, 0.95],
        [0, 1],
      ],
      far ? 12 : 36,
    )
    b.kind = KIND.gloss
    b.box('#ffffff', 0, 0.66, 0, 2, 0.1, 0.4)
    b.kind = KIND.plain
    person(b, 77, {
      y: 0.55,
      size: 1.5,
      who: 'runner',
      shirt: '#4c8a34',
      hair: RED,
      turn: 2,
    })
    if (far) return
    // The catcher's box of balls that did not make it.
    b.kind = KIND.steel
    lathe(
      b,
      '#c4ccd4',
      3.4,
      0.2,
      1,
      [
        [0.8, 0],
        [1, 1.2],
      ],
      14,
    )
    for (let k = 0; k < 7; k++)
      baseball(
        b,
        false,
        3.4 + sin(k * 2.2) * 0.42,
        1.3 + (k % 2) * 0.2,
        1 + cos(k * 2.2) * 0.42,
        0.34,
      )
  })
  // Umpires hold their hands up for lack of a better idea.
  for (const [s, lat, seed] of [
    [528, 21, 5],
    [552, 22, 11],
    [576, 20, 23],
  ] as const) {
    const at = stage.site(s, lat)
    stage.stand(at, (b) =>
      person(b, seed, {
        size: 1.5,
        who: 'dad',
        shirt: '#39414f',
        hair: '#1d2333',
        pants: '#8a93a3',
      }),
    )
  }
}

/** A tarpaulin, half rolled out, with the ground crew under it. */
function tarp(stage: Stage) {
  const [s0, s1] = [574, 588]
  const n = 7
  const steps = Array.from(
    { length: n + 1 },
    (_, i) => s0 + ((s1 - s0) * i) / n,
  )
  stage.plot.at(581).forEach((b, level) => {
    b.home()
    b.kind = KIND.wet
    const cols = level ? 6 : 26
    let old: number[] | null = null
    for (const s of steps) {
      const p = stage.onRoad(s)
      const now: number[] = []
      for (let k = 0; k <= cols; k++) {
        const u = k / cols
        const lat = -10.4 + u * 20.8
        const q = stage.onRoad(s, lat)
        const crease = 0.05 + 0.05 * hash(k * 3.1 + s) + 0.04 * sin(k * 1.9 + s)
        const c = ink(
          (Math.floor(u * 8) + 1) % 4 === 0
            ? '#ffffff'
            : k % 3
              ? '#2f7fd8'
              : '#2a74ca',
        )
        now.push(
          b.vert(q.x, p.y + crease, q.z, c, 0.94 + 0.06 * sin(k * 2.4 + s)),
        )
      }
      if (old)
        for (let k = 0; k < cols; k++) {
          b.tri(old[k], old[k + 1], now[k + 1])
          b.tri(old[k], now[k + 1], now[k])
        }
      old = now
    }
    b.kind = KIND.plain
  })
  for (const side of [-1, 1]) {
    const at = stage.onRoad(581, side * 11.6)
    prop(
      stage,
      581,
      at.x,
      at.y,
      at.z,
      at.yaw + (side < 0 ? -PI / 2 : PI / 2),
      (b, far) => {
        b.kind = KIND.fabric
        b.tube('#2a74ca', -8, 0.9, 0, 0.95, 8, 0.9, 0, 0.95, far ? 7 : 20)
        b.kind = KIND.gloss
        for (const x of [-8.1, 8.1])
          b.tube(GOLD, x - 0.2, 0.9, 0, 0.4, x + 0.2, 0.9, 0, 0.4, 12)
        b.kind = KIND.plain
        if (far) return
        for (let k = 0; k < 5; k++)
          person(b, k * 5.7 + side, {
            x: -5 + k * 2.5,
            z: -1.7,
            size: 1.15,
            who: 'dad',
            shirt: '#2f9a5a',
            hair: GOLD,
          })
      },
    )
  }
}

/** Posts of the pitching machine's bridge, and of the boards over the road. */
function gantries(stage: Stage) {
  const bridge = (
    s: number,
    out: number,
    high: number,
    tone: string,
    deep = 0.9,
  ) => {
    const p = stage.onRoad(s)
    prop(stage, s, p.x, p.y, p.z, p.yaw, (b, far) => {
      b.kind = KIND.steel
      for (const x of [-out, out]) {
        for (const z of [-deep, deep])
          b.tube(tone, x, -1, z, 0.34, x, high, z, 0.26, far ? 5 : 12)
        b.kind = KIND.rubber
        b.box(GOLD, x, 1, 0, 1.6, 2.4, deep * 2 + 1)
        b.box(INK, x, 1.1, 0, 1.64, 0.5, deep * 2 + 1.04)
        b.kind = KIND.steel
      }
      for (const z of [-deep, deep])
        for (const y of [high - 0.9, high])
          b.tube(tone, -out, y, z, 0.17, out, y, z, 0.17, far ? 4 : 10)
      if (!far) {
        const n = Math.round(out)
        for (let k = 0; k < n; k++) {
          const x = -out + (k / n) * out * 2
          const w = (out * 2) / n
          for (const z of [-deep, deep])
            b.tube(
              tone,
              x,
              high - (k % 2 ? 0 : 0.9),
              z,
              0.08,
              x + w,
              high - (k % 2 ? 0.9 : 0),
              z,
              0.08,
              5,
            )
        }
      }
      b.kind = KIND.plain
    })
  }
  bridge(R.machine + 3, 15.6, 8.4, '#2f7bff')
  bridge(496.5, 15, 8.6, CHALK, 0.5)
}

/** A net behind home plate, open where the ball goes out. */
function backstop(stage: Stage) {
  for (const side of [-1, 1]) {
    const at = stage.onRoad(597, side * 22)
    prop(
      stage,
      597,
      at.x,
      at.y,
      at.z,
      at.yaw + (side < 0 ? -PI / 2 : PI / 2),
      (b, far) => {
        // Stands on either side of the plate, everybody on their feet.
        b.kind = KIND.planks
        for (let r = 0; r < 6; r++) {
          b.box(
            r % 2 ? '#c98f52' : '#d9a466',
            0,
            0.4 + r * 0.8,
            -1.2 - r * 1.4,
            26,
            0.2,
            1.3,
          )
          b.kind = KIND.steel
          b.box(STEEL, 0, 0.1 + r * 0.8, -1.8 - r * 1.4, 26, 0.5, 0.12)
          b.kind = KIND.planks
        }
        b.kind = KIND.plain
        for (let r = 0; r < 6; r++)
          for (let i = 0; i < 22; i++) {
            const seed = r * 41 + i * 2.7 + side * 7
            if (hash(seed) > 0.7) continue
            person(b, seed, {
              x: -12.4 + i * 1.18,
              y: 0.5 + r * 0.8,
              z: -1.2 - r * 1.4,
              warm: hash(seed * 5) > 0.6,
              shirt: hash(seed * 9) > 0.5 ? GOLD : undefined,
            })
          }
        if (!far) bunting(b, [-13, 5.6, -0.4], [13, 5.6, -0.4])
        b.kind = KIND.steel
        for (const x of [-13, -6.5, 0, 6.5, 13])
          b.tube(STEEL, x, -1, -0.4, 0.14, x, 5.8, -0.4, 0.1, 8)
        b.kind = KIND.plain
      },
    )
  }
  // Home plate, and lines of chalk that lead to it.
  const p = stage.onRoad(R.plate)
  prop(stage, R.plate, p.x, p.y + 0.05, p.z, p.yaw, (b) => {
    b.kind = KIND.gloss
    b.box('#ffffff', 0, 0.02, 1.4, 3.6, 0.1, 2.4)
    const c = ink('#ffffff')
    const v = [
      b.vert(-1.8, 0.07, 0.2, c),
      b.vert(1.8, 0.07, 0.2, c),
      b.vert(0, 0.07, -1.7, c),
    ]
    b.tri(v[0], v[1], v[2])
    b.kind = KIND.plain
  })
  for (const x of [-4.4, 4.4]) {
    patch(stage, R.plate - 6, R.plate + 3, x - 0.18, x + 0.18, CHALK, {
      lift: 0.04,
    })
    patch(
      stage,
      R.plate - 6,
      R.plate + 3,
      x * 1.9 - 0.18,
      x * 1.9 + 0.18,
      CHALK,
      { lift: 0.04 },
    )
  }
}

// ------------------------------------------------------ under the home run

/** The far stand, which ducks, and the board that says it out loud. */
function bleachers(stage: Stage) {
  const p = stage.onRoad(604)
  // The road is in the air here: the ground is told where to stand.
  const along = (d: number, lat = 0) => ({
    x: p.x + sin(p.yaw) * d + cos(p.yaw) * lat,
    z: p.z - cos(p.yaw) * d + sin(p.yaw) * lat,
  })
  const at = along(16)
  for (const k of [-2, -1, 0, 1, 2]) {
    const q = along(16, k * 10.9)
    void at
    prop(stage, 618, q.x, p.y - 0.4, q.z, p.yaw, (b, far) => {
      b.kind = KIND.concrete
      for (let r = 0; r < 7; r++)
        b.box(
          r % 2 ? '#c9c6bd' : '#bfbcb4',
          0,
          0.4 + r * 0.78,
          -r * 1.5,
          10.9,
          1.6,
          1.5,
        )
      b.kind = KIND.gloss
      b.box(ROYAL, 0, 0.9, 0.9, 10.9, 1.4, 0.24)
      b.kind = KIND.plain
      words(
        b,
        ['DUCK!', 'HERE', 'IT', 'COMES', 'AGAIN'][k + 2],
        0,
        0.42,
        1.06,
        0.92,
        GOLD,
        0.08,
      )
      for (let r = 0; r < 7; r++)
        for (let i = 0; i < 12; i++) {
          const seed = k * 97 + r * 19 + i * 3.3
          if (hash(seed) > 0.74) continue
          person(b, seed, {
            x: -5 + i * 0.9,
            y: 1.2 + r * 0.78,
            z: -r * 1.5,
            shirt: hash(seed * 3) > 0.5 ? GOLD : undefined,
          })
        }
      void far
    })
  }
  const legs = along(46, -26)
  prop(stage, 646, legs.x, p.y - 2, legs.z, p.yaw, (b, far) => {
    b.kind = KIND.steel
    for (const x of [-11, 0, 11]) {
      b.tube(STEEL, x, -4, 0, 0.6, x, 14, 0, 0.5, far ? 5 : 12)
      b.tube(STEEL, x, -4, -7, 0.4, x, 14, -0.6, 0.3, far ? 4 : 8)
    }
    b.kind = KIND.plain
  })
}

const PAINTS = [
  '#e8534a',
  '#3f9ad0',
  '#ffc531',
  '#31b58f',
  '#f4efe6',
  '#8d5be0',
  '#ff7a3d',
  '#5a6478',
]

/** Everybody parked under the flight path, although there was a sign. */
function carpark(stage: Stage) {
  const p = stage.onRoad(604)
  const spot = (d: number, lat: number) => {
    const x = p.x + sin(p.yaw) * d + cos(p.yaw) * lat
    const z = p.z - cos(p.yaw) * d + sin(p.yaw) * lat
    return { x, z, y: stage.land.height(x, z) }
  }
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 11; i++) {
      const seed = row * 31 + i * 7
      const d = 56 + row * 11
      const lat = -33 + i * 6.4
      if (hash(seed) > 0.86) continue
      const q = spot(d, lat)
      prop(
        stage,
        604 + d,
        q.x,
        q.y + 0.05,
        q.z,
        p.yaw + (row % 2 ? 0 : PI) + (hash(seed * 3) - 0.5) * 0.08,
        (b, far) => {
          b.kind = KIND.gloss
          car(
            b,
            far,
            PAINTS[Math.floor(hash(seed * 5) * PAINTS.length)],
            (['sedan', 'van', 'pickup', 'beetle', 'fifties'] as CarLook[])[
              Math.floor(hash(seed * 11) * 5)
            ],
          )
          // One of them has a ball for a roof light.
          if (row === 2 && i === 5) {
            baseball(b, far, 0, 1.5, 0.2, 0.75)
            if (!far) {
              b.kind = KIND.bulb
              b.phase = 0.7
              for (const x of [-0.6, 0.6])
                ball(b, '#ff9a1f', x, 0.75, 2.05, 0.16, undefined, 8, 5)
            }
          }
          if (row === 1 && i === 4 && !far) {
            // The tailgate: a grill, and somebody who said it would be fine.
            person(b, 3, { ...KIN.theresa, x: 2.2, z: 1.4, turn: 1 })
            person(b, 9, { ...KIN.emerson, x: 2.9, z: 0.2, turn: 0.6 })
          }
          b.kind = KIND.plain
        },
        1.45,
      )
    }
  // The sign that nobody read, and a stall that sells hard hats.
  const q = spot(50, 14)
  prop(stage, 654, q.x, q.y, q.z, p.yaw, (b, far) => {
    b.kind = KIND.planks
    for (const x of [-4.4, 4.4]) b.box('#7d5233', x, 2.4, 0, 0.5, 5, 0.5)
    b.box('#fff3dc', 0, 4.4, 0, 10.4, 3.4, 0.3)
    b.kind = KIND.plain
    words(b, 'PARK HERE', 0, 4.7, 0.2, 0.95, RED, 0.08)
    words(b, 'AT YOUR OWN RISK', 0, 3.3, 0.2, 0.62, INK, 0.06)
    void far
  })
  const h = spot(52, -10)
  prop(stage, 656, h.x, h.y, h.z, p.yaw, (b, far) => stall(b, far, RED), 1.5)
}

/** Trees round the park, and hills of dry grass behind them. */
function trees(stage: Stage) {
  const grove = new Grove(stage, [])
  const kinds = [PLANTS.gum, PLANTS.oak, PLANTS.palm, PLANTS.pine, PLANTS.olive]
  const taken = built(stage)
  for (let s = 386; s < 796; s += 5)
    for (const side of [-1, 1]) {
      if (s > 494 && s < 600 && side > 0) continue
      const seed = s * 3.1 + side
      const out =
        s < 500
          ? 47 + hash(seed) * 26
          : s < 600
            ? 30 + hash(seed) * 34
            : 36 + hash(seed) * 44
      const at = stage.site(s, side * out)
      if (s > 604 && taken(at.x, at.z)) continue
      if (!grove.free(at.x, at.z, 7)) continue
      grove.take(at.x, at.z)
      const list = kinds[Math.floor(hash(seed * 7) * kinds.length)]
      const tree = Array.isArray(list)
        ? list[Math.floor(hash(seed * 9) * list.length)]
        : list
      stage.plot.both(at.s, (b) =>
        b.stamp(tree, {
          x: at.x,
          y: at.y - 0.2,
          z: at.z,
          turn: seed,
          size: 0.9 + hash(seed * 5) * 0.5,
        }),
      )
    }
}

export function* park(stage: Stage): Generator<string, void> {
  yield* stadium(stage)
  circle(stage)
  mown(stage)
  yield 'stadium'
  ;[R.first, R.second, R.third].forEach((s, i) => base(stage, s, i + 1))
  outfield(stage)
  yield 'outfield'
  // A night game: the walls of lamps leave no corner of the field dark.
  for (let s = 388; s < 604; s += 22)
    for (const side of [-1, 1]) {
      const at = stage.onRoad(s, side * 13)
      stage.lamps.add(at.x, at.y + 30, at.z, '#fff1d6', 34, 1.35)
      const row = stage.onRoad(s, side * 34)
      stage.lamps.add(row.x, row.y + 26, row.z, '#ffe2b0', 26, 0.8)
    }
  infield(stage)
  yield 'infield'
  yield* ballpark(stage)
  tarp(stage)
  gantries(stage)
  yield 'diamond'
  backstop(stage)
  yield 'plate'
  bleachers(stage)
  yield 'bleachers'
  carpark(stage)
  yield* valley(stage)
  trees(stage)
  yield 'park trees'
  void [colors, NAVY, PARTY, star, sheet, hang, max]
}
