// The farms and flower fields between the mill and the line.
import type { Steps } from '../../steps'
import { fan, stand } from '../../kit'
import { reach } from '../../land'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, lathe, plate } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { bunting, hayBale, stringLights } from '../../town'
import {
  card,
  CREAM,
  door,
  folk,
  footing,
  GOLD,
  hip,
  lampPost,
  pane,
  panes,
  RED,
  shopSign,
  spot,
  sub,
  WARN_LONG,
  WOOD_LONG,
} from './parts'
import { outOfBarn } from './den'
import { from } from './woodland'

const BARN = '#c8432f'
const BEAM = '#8a5a38'

/** The windmill among the tulips. Its sails turn by themselves. */
export const SAILS = { x: -27, z: 92, y: 2.4, high: 15.4, yaw: -1.05, out: 4.1 }
/** Sheep jump over a fence here, round and round. */
export const PEN = { x: 26, z: 80, y: 1, r: 5.4, yaw: 0.5 }
/** Cows with something to say, each with the way it looks. */
export const COWS: [x: number, z: number, yaw: number][] = [
  [30, 127, 0.4],
  [36, 129.5, -0.5],
  [43, 128, 2.6],
  [5, 116, 0.2],
  [-3, 109, -0.6],
]

function barn(b: Bag, far: boolean) {
  footing(b, 13, 19, 4)
  b.kind = KIND.wood
  b.box(BARN, 0, 3.4, 0, 12, 7, 18)
  const side: [number, number][] = [
    [-6.6, 6.7],
    [-4.4, 10],
    [0, 12],
    [4.4, 10],
    [6.6, 6.7],
  ]
  for (const e of [-1, 1]) plate(b, BARN, side, e * 8.6, e * 9)
  for (let i = 0; i < 4; i++) {
    const [[x0, y0], [x1, y1]] = [side[i], side[i + 1]]
    const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2]
    const len = Math.hypot(x1 - x0, y1 - y0)
    const tilt = { z: Math.atan2(y1 - y0, x1 - x0) }
    b.box('#4f6274', mx, my + 0.12, 0, len + 0.3, 0.3, 19.6, tilt)
    if (!far) b.box(CREAM, mx, my + 0.1, 9.8, len + 0.2, 0.5, 0.2, tilt)
  }
  // Wide open doors, with straw and light inside.
  card(b, '#2a1a18', 0, 2.6, 9.05, 5.6, 5)
  b.glow = 0.5
  card(b, '#ffb85a', 0, 2.2, 9.08, 4.6, 4)
  b.glow = 0
  for (const e of [-1, 1]) {
    b.box(CREAM, e * 2.9, 2.6, 9.1, 0.3, 5.4, 0.2)
    sub(b, e * 4.7, 0.2, 9.5, e * 0.25, () => {
      b.kind = KIND.wood
      b.box('#a5321f', 0, 2.5, 0, 3, 4.9, 0.18)
      if (far) return
      for (const t of [-1, 1])
        b.box(CREAM, 0, 2.5, 0.12, 5.4, 0.3, 0.06, { z: t * 1.02 })
      for (const y of [0.2, 4.8]) b.box(CREAM, 0, y, 0.12, 3, 0.3, 0.06)
    })
  }
  b.box(CREAM, 0, 5.3, 9.1, 6.2, 0.3, 0.2)
  b.kind = KIND.plain
  pane(b, 0, 9.3, 9.02, 1.6, 1.5, 4, { frame: far ? '' : CREAM, bars: 2 })
  // Silo, with bands.
  b.kind = KIND.metal
  b.tube('#cfd6dd', 9.6, -3, -4, 2.7, 9.6, 13, -4, 2.7, far ? 8 : 14, false)
  lathe(
    b,
    '#8f9bab',
    9.6,
    13,
    -4,
    [
      [2.8, 0],
      [2.4, 1],
      [1.4, 1.8],
      [0, 2.1],
    ],
    far ? 8 : 14,
  )
  b.kind = KIND.plain
  if (far) return
  for (let i = 0; i < 5; i++) {
    const y = 1 + i * 2.6
    b.tube('#8f9bab', 9.6, y, -4, 2.76, 9.6, y + 0.16, -4, 2.76, 14, false)
  }
  for (let i = 0; i < 5; i++)
    hayBale(b, false, -7.6 + (i % 2) * 1.3, 0, 4 - i * 1.6)
  // A rooster made of brass watches the weather.
  b.tube('#3a4660', 0, 12, 7, 0.06, 0, 14.4, 7, 0.05, 4)
  plate(
    b,
    GOLD,
    [
      [-1, 14.2],
      [0.5, 14],
      [1, 15.2],
      [0.6, 15.6],
      [0.2, 14.9],
      [-0.6, 15.4],
      [-1.3, 15.6],
    ],
    6.95,
    7.05,
  )
}

function farmhouse(b: Bag, far: boolean) {
  footing(b, 13, 11, 4)
  b.kind = KIND.wood
  b.box('#fbf3df', 0, 3.6, 0, 12, 7, 9)
  b.kind = KIND.plain
  hip(b, '#7d4a52', 7.2, 12, 9, 4.4, { over: 0.8 })
  b.box('#8d857b', 4, 10.6, -1, 1.2, 4, 1.2)
  b.kind = KIND.wood
  b.box('#c98d52', 0, 0.3, 6, 12.4, 0.3, 3.4)
  b.box('#7d4a52', 0, 3.7, 6.1, 13, 0.24, 3.9, { x: 0.12 })
  for (const x of [-6, -2, 2, 6]) b.box(CREAM, x, 1.9, 7.5, 0.26, 3.4, 0.26)
  b.kind = KIND.plain
  door(b, '#2f7f6a', 0, 0.45, 4.5, far, 1.4, 2.5)
  panes(b, -4, 4, 2, 2.1, 4.52, 1.7, 1.7, 5, far)
  panes(b, -4, 4, 3, 5.6, 4.52, 1.5, 1.7, 2, far)
  if (far) return
  for (const x of [-4, 4])
    for (const e of [-1, 1])
      b.box('#2f7f6a', x + e * 1.25, 5.6, 4.56, 0.5, 1.9, 0.1)
  b.kind = KIND.leaf
  for (let i = 0; i < 9; i++) {
    const x = -5.6 + i * 1.4
    if (Math.abs(x) < 1.2) continue
    const bloom = ['#ff8fc2', '#fff3dc', '#b57bff'][i % 3]
    b.lump('#4f9a3c', x, 0.2, 8.4, 0.8, 0.7, 0.6, i, 0, bloom)
  }
  b.kind = KIND.plain
}

function windmill(b: Bag, far: boolean) {
  const n = far ? 6 : 8
  const top = SAILS.high
  footing(b, 9, 9, 4)
  b.kind = KIND.brick
  b.tube('#a5553c', 0, 0, 0, 4.4, 0, 4, 0, 4, n, false)
  b.kind = KIND.wood
  b.tube(CREAM, 0, 4, 0, 3.9, 0, top - 1.6, 0, 2.5, n, false)
  // The gallery around it.
  b.tube('#c98d52', 0, 3.9, 0, 5.4, 0, 4.15, 0, 5.4, n)
  b.tube('#2f7f6a', 0, top - 1.8, 0, 2.8, 0, top - 1.4, 0, 2.8, n)
  lathe(
    b,
    '#3f6f78',
    0,
    top - 1.4,
    0,
    [
      [2.9, 0],
      [2.6, 1.6],
      [1.4, 3],
      [0, 3.4],
    ],
    n,
  )
  b.kind = KIND.plain
  b.tube('#54606f', 0, top, 1, 0.34, 0, top, SAILS.out - 0.2, 0.28, 6)
  door(b, RED, 0, 0.1, 4.05, far, 1.5, 2.6)
  pane(b, 0, 6.4, 3.42, 1.1, 1.3, 3, { frame: far ? '' : CREAM })
  pane(b, 0, 9.6, 2.96, 1, 1.2, 8, { frame: far ? '' : CREAM })
  if (far) return
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    b.box('#c98d52', Math.cos(a) * 5.2, 4.7, Math.sin(a) * 5.2, 0.12, 1.1, 0.12)
  }
  b.tube('#d9a05f', 0, 5.2, 0, 5.28, 0, 5.32, 0, 5.28, 16, false)
}

/** He once came second. */
function scarecrow(b: Bag, far: boolean) {
  b.box(BEAM, 0, 1.6, 0, 0.2, 3.4, 0.2)
  b.box(BEAM, 0, 2.5, 0, 3.2, 0.18, 0.18)
  b.sway = 0.04
  b.box('#e5382f', 0, 2.2, 0, 1, 1.2, 0.5)
  for (const e of [-1, 1]) {
    b.box('#e5382f', e * 0.95, 2.5, 0, 1, 0.42, 0.42)
    if (!far) b.box('#e8c45a', e * 1.6, 2.5, 0, 0.44, 0.22, 0.22)
  }
  b.box('#fff3dc', 0, 2.2, 0.27, 0.5, 0.6, 0.04)
  b.box('#33405c', 0, 1.3, 0, 0.9, 0.8, 0.42)
  ball(b, '#e8c98a', 0, 3.3, 0, 0.5, 0.52, far ? 6 : 9, 5)
  ball(b, GOLD, 0, 3.46, -0.06, 0.58, 0.5, far ? 6 : 9, 5)
  b.sway = 0
  if (far) return
  b.box('#1d2333', 0, 3.36, 0.42, 0.9, 0.3, 0.2)
  b.box('#8fd6ea', 0, 3.36, 0.53, 0.74, 0.2, 0.02)
  b.box('#1d2333', 0, 3.02, 0.44, 0.4, 0.06, 0.06)
}

function pumpkin(b: Bag, r: number, seed: number, far = false) {
  b.kind = KIND.gloss
  lathe(
    b,
    (_j, k) => (k % 2 ? '#f08a24' : '#dd7416'),
    0,
    0,
    0,
    [
      [r * 0.4, 0],
      [r * 0.96, r * 0.36],
      [r, r * 0.76],
      [r * 0.7, r * 1.24],
      [r * 0.16, r * 1.3],
    ],
    far ? 6 : 10,
    seed,
  )
  b.kind = KIND.plain
  b.tube('#5f7a3a', 0, r * 1.26, 0, r * 0.13, r * 0.12, r * 1.6, 0, r * 0.08, 4)
}

function tractor(b: Bag, far: boolean) {
  const n = far ? 7 : 12
  b.kind = KIND.gloss
  b.box('#3f9a4c', 0, 1.6, 1.1, 1.2, 1.1, 2.8)
  b.box('#3f9a4c', 0, 1.3, -0.9, 1.7, 0.7, 1.6)
  b.box(GOLD, 0, 1.6, 2.54, 1, 0.8, 0.1)
  b.kind = KIND.plain
  b.tube('#3a3440', 0.4, 2.1, 1.6, 0.1, 0.4, 3.4, 1.6, 0.1, 5)
  for (const e of [-1, 1]) {
    b.tube('#23283a', e * 0.95, 1.15, -0.9, 1.15, e * 1.5, 1.15, -0.9, 1.15, n)
    b.tube('#23283a', e * 0.7, 0.6, 1.9, 0.6, e * 1.05, 0.6, 1.9, 0.6, n)
    b.tube(GOLD, e * 1.5, 1.15, -0.9, 0.55, e * 1.54, 1.15, -0.9, 0.55, n)
    b.tube(GOLD, e * 1.05, 0.6, 1.9, 0.28, e * 1.08, 0.6, 1.9, 0.28, n)
  }
  const farmer = { top: '#5f86c4', hat: '#e8c45a', size: 1.15 }
  folk(b, 0, 1.3, -0.8, 0, far, farmer)
}

/** A fence with two rails between two points of the map. */
function fence(stage: Stage, x0: number, z0: number, x1: number, z1: number) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 3))
  const at = (u: number) => {
    const x = x0 + (x1 - x0) * u
    const z = z0 + (z1 - z0) * u
    return [x, stage.land.height(x, z), z] as const
  }
  for (let i = 0; i < n; i++) {
    const [[x, y, z], [u, v, w]] = [at(i / n), at((i + 1) / n)]
    stage.plot.both(stage.land.nearest(x, z).p.s, (b) => {
      b.box(CREAM, x, y + 0.6, z, 0.2, 1.7, 0.2)
      for (const e of [0.6, 1.2])
        b.tube(CREAM, x, y + e, z, 0.09, u, v + e, w, 0.09, 3, false)
    })
  }
}

const ROWS = ['#ff4f68', '#ffd23f', '#ff8fc2', '#fff3dc', '#b06bf0', '#ff7a3d']

/** One tulip on its stem, for the rows that drivers can touch. */
function tulip(
  b: Bag,
  x: number,
  y: number,
  z: number,
  color: string,
  seed: number,
) {
  const h = 0.62 + hash(seed) * 0.22
  const [g, c] = [ink('#4f9a3c'), ink(color)]
  b.kind = KIND.leaf
  b.phase = hash(seed * 3)
  b.sway = 0
  const foot = b.vert(x, y - 0.1, z, g, 0.7)
  b.sway = 0.09
  const tip = [0, 1, 2, 3].map((k) => {
    const a = k * 1.571 + seed
    return b.vert(
      x + Math.cos(a) * 0.2,
      y + h + 0.3,
      z + Math.sin(a) * 0.2,
      c,
      1.12,
    )
  })
  const cup = b.vert(x, y + h, z, c, 0.72)
  for (let k = 0; k < 4; k++) {
    const m = (k + 1) % 4
    b.idx.push(cup, tip[k], tip[m], cup, tip[m], tip[k])
  }
  // Two long leaves.
  for (const a of [seed, seed + 1.7]) {
    const [cos, sin] = [Math.cos(a), Math.sin(a)]
    const l = b.vert(x + cos * 0.3, y + h * 0.85, z + sin * 0.3, g, 1.1)
    const m = b.vert(x - sin * 0.09, y + 0.1, z + cos * 0.09, g, 0.9)
    b.idx.push(foot, l, m, foot, m, l)
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** Tulips in long rows, from close behind the fence to the foot of the hill. */
function tulips(
  stage: Stage,
  s0: number,
  s1: number,
  side: number,
  rows: number,
  first: number,
) {
  const lat = (s: number, r: number) =>
    side * (reach(stage.sample(s), side) + first + r * 1.55)
  for (let r = 0; r < rows; r++) {
    const tone = ROWS[(r >> 1) % ROWS.length]
    for (let s = s0; s < s1; s += 4) {
      const p = stage.site(s, lat(s, r))
      const q = stage.site(s + 4, lat(s + 4, r))
      stage.plot.at(p.s).forEach((b, level) => {
        if (level === 0 && r < 2) {
          for (let k = 0; k < 9; k++) {
            const u = (k + 0.5) / 9
            const seed = s * 3 + r * 7 + k * 1.3
            tulip(
              b,
              p.x + (q.x - p.x) * u + (hash(seed) - 0.5) * 0.5,
              p.y + (q.y - p.y) * u,
              p.z + (q.z - p.z) * u + (hash(seed + 5) - 0.5) * 0.5,
              tone,
              seed,
            )
          }
          return
        }
        if (level === 1 && r % 2) return
        const w = level ? 1.1 : 0.52
        b.kind = KIND.leaf
        b.sway = 0.03
        b.phase = hash(r + s)
        const row = (c: string, up: number, r0: number, n: number) =>
          b.tube(c, p.x, p.y + up, p.z, r0, q.x, q.y + up, q.z, r0, n, false)
        row('#4f8f3a', 0.12, w + 0.1, 4)
        row(tone, 0.46, w, 5)
        b.sway = 0
        b.kind = KIND.plain
      })
    }
  }
}

/** Cables between the posts of the last straight, and over the road. */
function garlands(stage: Stage) {
  const posts: Site[][] = []
  for (let s = 1112; s <= 1178; s += 11)
    posts.push(
      [-1, 1].map((side) => {
        const at = stage.onRoad(s, side * (reach(stage.sample(s), side) + 1))
        stage.stand(at, (b, far) => {
          const cap = side < 0 ? RED : '#2f7fd0'
          b.kind = KIND.wood
          b.tube(BEAM, 0, -1.6, 0, 0.2, 0, 8.2, 0, 0.14, far ? 4 : 6)
          b.kind = KIND.plain
          b.tube(cap, 0, 8.2, 0, 0.28, 0, 8.7, 0, 0.1, 5)
        })
        return at
      }),
    )
  const top = (at: Site) => [at.x, at.y + 8.1, at.z] as const
  for (let i = 0; i + 1 < posts.length; i++) {
    const [b] = stage.plot.at(posts[i][0].s)
    for (const k of [0, 1])
      bunting(b, top(posts[i][k]), top(posts[i + 1][k]), {
        sag: 1.2,
        n: 11,
        size: 0.8,
      })
    // Bulbs cross the road in a zigzag, high above every kart.
    stringLights(b, top(posts[i][i % 2]), top(posts[i + 1][1 - (i % 2)]), {
      sag: 0.9,
      n: 16,
      colors: ['#ffd98a', '#ff9a8a', '#8fd0ff', '#a8f0a0'],
      size: 0.22,
    })
  }
}

export function* valley(stage: Stage): Steps<void> {
  const { land } = stage
  const letter = stage.letter.bind(stage)
  const wood = shopSign('#6d4329', '#ffeccb', '#caa06a')

  // ---- The dairy, on the outside of the bend after the mill
  const farm = spot(stage, 12, 131, -2.62)
  stage.stand(farm, barn, 1.05)
  land.cast(farm.x, farm.z, 9, 8, 0.4)
  letter(farm, 'MOO-TEL', 7.2, 9.7, 5.6, 1.5, shopSign('#7a2418'))
  stage.lamp(from(farm, 0, 0, 12), '#ffb85a', 17, 1.4, 3)
  letter(farm, 'ROOM 3: B. FOOT', 5.75, 9.7, 5.2, 0.74, WOOD_LONG)
  for (const [x0, z0, x1, z1] of [
    [54, 123, 24, 122],
    [24, 122, 6, 112],
    [6, 112, -7, 101],
    [54, 123, 56, 136],
  ])
    fence(stage, x0, z0, x1, z1)
  stage.notice(1062, -11.6, 'COWS HAVE RIGHT OF WAY', 7, 1.12, WARN_LONG, 3)
  for (const [x, z, n] of [
    [50, 127, 3],
    [22, 126, 2],
  ])
    stage.stand(spot(stage, x, z, 0.4), (b, far) => {
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n - j; i++)
          hayBale(b, far, (i - (n - j) / 2) * 1.7, j * 1.15, 0)
    })
  outOfBarn(stage)
  yield 'dairy'

  stage.notice(1101, -12.6, 'IF HE RUNS, KEEP UP', 7, 1.12, WARN_LONG, 3)

  // ---- Windmill and farmhouse, straight ahead through the long bend
  const tower = spot(stage, SAILS.x, SAILS.z, SAILS.yaw, SAILS.y)
  stage.stand(tower, windmill)
  land.cast(tower.x, tower.z, 5, 5, 0.4)
  stage.lamp(from(tower, 0, 0, 7), '#ffcf8a', 16, 1.2, 4)
  const house = spot(stage, -40, 76, -1.35)
  stage.stand(house, farmhouse)
  stage.lamp(from(house, 0, 0, 9), '#ffcf8a', 15, 1.2, 3)
  yield 'windmill'

  // ---- Inside the bend: sheep, pumpkins, a tractor and a retired racer
  stage.stand(spot(stage, PEN.x, PEN.z, PEN.yaw), (b) => {
    b.kind = KIND.wood
    for (const e of [-1, 1])
      b.box(CREAM, PEN.r + e * 1.5, 0.6, 0, 0.24, 1.6, 0.24)
    for (const y of [0.5, 1.05]) b.box(CREAM, PEN.r, y, 0, 3.2, 0.2, 0.14)
    b.kind = KIND.plain
  })
  stage.notice(1092, 14.4, 'COUNTING SHEEP: 4,216', 7, 1.12, WOOD_LONG, 3)
  for (let i = 0; i < 16; i++) {
    const x = 17 + (i % 4) * 2.3 + hash(i) * 0.9
    const z = 58 + (i >> 2) * 2.6 + hash(i + 9)
    stage.stand(spot(stage, x, z), (b, far) =>
      pumpkin(b, 0.55 + hash(i * 3) * 0.4, i, far),
    )
  }
  const prize = spot(stage, 16, 72.5, -1.2)
  stage.stand(prize, (b, far) => pumpkin(b, 2.5, 1, far))
  letter(prize, 'FUTURE PIE', 4.9, 0, 3.8, 1, wood)
  const straw = spot(stage, 21, 66, -1.3)
  stage.stand(straw, scarecrow, 1.25)
  letter(straw, 'RACED ONCE. WON.', 5.6, 0, 6, 0.96, WOOD_LONG)
  stage.stand(spot(stage, 34, 66, -0.7), tractor, 1.2)
  for (let i = 0; i < 4; i++)
    stage.stand(spot(stage, 36 + i * 4, 88 - i * 4, 0.6 + i), (b, far) =>
      hayBale(b, far),
    )
  yield 'sheep'

  // ---- Flowers up to the fence, both sides of the last straight
  tulips(stage, 1116, 1174, 1, 10, 2.4)
  yield 'flowers'
  tulips(stage, 1122, 1174, -1, 8, 2.4)
  stage.notice(1118, 12.8, 'NO SNIFFING AT SPEED', 7, 1.12, WOOD_LONG, 3.2)
  yield 'flowers'
  garlands(stage)
  for (const s of [1118, 1140, 1162])
    for (const side of [-1, 1])
      stage.lamp(
        stage.onRoad(s, side * 11),
        side < 0 ? '#ffb27a' : '#ffd98a',
        17,
        1.2,
        6,
      )
  yield 'flowers'

  // ---- Everybody came
  for (const [s, side, many] of [
    [1068, -1, 6],
    [1104, 1, 7],
    [1124, -1, 9],
    [1132, 1, 8],
    [1146, -1, 8],
    [1152, 1, 9],
    [1164, -1, 6],
    [1166, 1, 6],
  ])
    for (let k = 0; k < many; k++) {
      const t = s + k * 1.25
      const out = 1.35 + hash(k + s) * 0.5
      const q = stage.onRoad(t, side * (reach(stage.sample(t), side) + out))
      const yaw = q.yaw + (side < 0 ? -Math.PI / 2 : Math.PI / 2)
      stage.stand({ ...q, yaw, y: q.y - 0.1 }, (b, far) =>
        fan(b, (hash(k * 3 + s) - 0.5) * 0.6, 0, 0, s + k * 3, far),
      )
    }
  yield 'crowds'
  // Grandstands on both sides of the grid.
  for (const [s, lat] of [
    [1184, -18.5],
    [1184, 18.5],
    [6, 18.5],
  ]) {
    const at = stage.site(s, lat)
    const base = s * 1.7 + lat
    stage.stand(at, (b, far) => {
      stand(b, far)
      for (let row = 0; row < 4; row++)
        for (let k = 0; k < 8; k++) {
          if (far && (k + row) % 2) continue
          fan(
            b,
            (k - 3.5) * 1.5 + hash(base + k + row) * 0.4,
            0.5 + row * 0.5,
            -row * 0.95,
            base + row * 9 + k,
            far,
          )
        }
    })
    land.cast(at.x, at.z, 7, 4, 0.4)
    yield 'grandstand'
  }
  for (const [s, side] of [
    [1080, 1],
    [1096, -1],
  ])
    lampPost(stage, s, side * (reach(stage.sample(s), side) + 0.9))
  yield 'crowds'
}
