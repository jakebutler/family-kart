// The little creek. To a toy kart it is the Amazon.
import { finds } from './finds'
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import { type GpBlock } from '../../../../gp/types'
import { reach } from '../../land'
import { type Bag, hash, ink as paint, KIND } from '../../mesh'
import { weed } from '../../plants'
import { ball, hang, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { broadleaf } from '../../town'
import { prop } from './draw'
import { tag } from './tags'
import { CHALK, GOLD, INK, RED, ROYAL, TERRACOTTA } from './palette'

const R = ROSEMARY
const GREENS = ['#4f9a3c', '#6cb44c', '#3f8a3c', '#86c455']

/** Reeds and cattails, taller than a house. */
export function reeds(b: Bag, far: boolean, tall: number, seed: number) {
  const n = far ? 3 : 7
  b.phase = hash(seed)
  for (let i = 0; i < n; i++) {
    const a = seed + i * 2.4
    const r = 0.5 + hash(seed + i) * 1.5
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const h = tall * (0.7 + hash(seed * 3 + i) * 0.4)
    const lean = (hash(seed + i * 7) - 0.5) * h * 0.25
    b.kind = KIND.leaf
    if (i % 3 === 0) {
      // A cattail: stem, brown head and spike.
      b.sway = 0.16
      b.tube(
        '#7ba04a',
        x,
        h * 0.55,
        z,
        0.15,
        x + lean,
        h,
        z,
        0.1,
        far ? 3 : 5,
        false,
      )
      b.sway = 0.05
      b.tube(
        '#6b9440',
        x,
        -0.6,
        z,
        0.18,
        x,
        h * 0.55,
        z,
        0.15,
        far ? 3 : 5,
        false,
      )
      b.sway = 0.18
      b.kind = KIND.plain
      const c = '#7a4526'
      if (far)
        b.tube(
          c,
          x + lean * 0.8,
          h * 0.86,
          z,
          0.42,
          x + lean,
          h * 1.06,
          z,
          0.42,
          5,
        )
      else
        lathe(
          b,
          c,
          x + lean,
          h * 0.92,
          z,
          [
            [0.12, 0],
            [0.44, 0.3],
            [0.44, h * 0.18],
            [0.12, h * 0.21],
            [0.05, h * 0.3],
          ],
          8,
        )
    } else {
      // A blade that bends over at the tip.
      const w = 0.34 + hash(seed + i * 3) * 0.24
      const c = GREENS[(i + Math.floor(seed)) % 4]
      const out = 0.6 + hash(seed * 5 + i) * 2.4
      const [ux, uz] = [Math.cos(a), Math.sin(a)]
      const path = [0, 0.4, 0.75, 1].map((u) => {
        const o = out * u * u
        return [
          x + ux * o,
          h * (u - 0.16 * u * u * u) - 0.6,
          z + uz * o,
          u,
        ] as const
      })
      const [px, pz] = [-uz, ux]
      let old: number[] | null = null
      path.forEach(([X, Y, Z, u]) => {
        b.sway = 0.18 * u
        const k = w * (1 - u * u) + 0.02
        const v = [
          b.vert(X - px * k, Y, Z - pz * k, paint(c), 0.78 + u * 0.4),
          b.vert(X + px * k, Y, Z + pz * k, paint(c), 0.78 + u * 0.4),
        ]
        if (old) {
          b.idx.push(old[0], old[1], v[1], old[0], v[1], v[0])
          b.idx.push(old[0], v[1], old[1], old[0], v[0], v[1])
        }
        old = v
      })
    }
  }
  b.sway = 0
  b.phase = 0
  b.kind = KIND.plain
}

/** A leaf to land on. Some have a flower. */
export function lily(b: Bag, far: boolean, r: number, seed: number) {
  const n = far ? 7 : 14
  const notch = hash(seed) * 6
  const outline = Array.from({ length: n }, (_, i) => {
    const a = notch + 0.24 + (i / (n - 1)) * (Math.PI * 2 - 0.48)
    return [Math.cos(a) * r, Math.sin(a) * r] as const
  })
  const c = paint(GREENS[Math.floor(hash(seed * 3) * 2) + 1])
  b.sway = 0.02
  const hub = b.vert(0, 0.06, 0, c, 1.12)
  const v = outline.map(([x, z]) => b.vert(x, 0.16, z, c))
  for (let i = 1; i < n; i++) b.tri(hub, v[i], v[i - 1])
  b.sway = 0
  if (hash(seed * 7) < 0.45) flowerOn(b, far, r * 0.34, seed)
}

function flowerOn(b: Bag, far: boolean, r: number, seed: number) {
  const c = hash(seed * 9) < 0.5 ? '#ff8fc0' : '#fff3f8'
  for (let ring = 0; ring < (far ? 1 : 2); ring++)
    for (let i = 0; i < (far ? 5 : 8); i++) {
      const a = (i / (far ? 5 : 8)) * Math.PI * 2 + ring * 0.4
      b.tube(
        c,
        0,
        0.1,
        0,
        0.1,
        Math.cos(a) * r * (1.1 - ring * 0.4),
        r * (0.5 + ring * 0.5),
        Math.sin(a) * r * (1.1 - ring * 0.4),
        r * 0.24,
        4,
      )
    }
  ball(b, GOLD, 0, 0.1 + r * 0.4, 0, r * 0.34, undefined, 7, 4)
}

/** Smooth stones from the mountains. */
export function stones(b: Bag, far: boolean, size: number, seed: number) {
  b.kind = KIND.rock
  for (let i = 0; i < (far ? 1 : 3); i++) {
    const a = seed + i * 2.2
    const k = size * (i ? 0.55 : 1)
    b.lump(
      ['#b9ad95', '#a89c86', '#c9bea6'][i],
      Math.cos(a) * (i ? size : 0),
      k * 0.3,
      Math.sin(a) * (i ? size : 0),
      k,
      k * 0.62,
      k * 0.85,
      seed + i,
      far ? 0 : 1,
      '#8fae6a',
    )
  }
  b.kind = KIND.plain
}

/** A leg of the bridge, with a nose that parts the water. */
export function leg(stage: Stage, o: GpBlock) {
  const lat = (o.lat0 + o.lat1) / 2
  for (let s = o.s0; s < o.s1; s += 4) {
    const p = stage.onRoad(s + 2, lat)
    stage.plot.at(p.s).forEach((b) => {
      b.kind = KIND.brick
      b.place(p.x, p.y, p.z, p.yaw)
      b.box(s % 8 ? '#d08a5c' : '#c67f52', 0, 3.4, 0, 1.8, 7, 4.1)
      b.kind = KIND.plain
      b.box('#f0dcb8', 0, 0.3, 0, 2.1, 1, 4.1)
      b.box('#f0dcb8', 0, 6.9, 0, 2.1, 0.4, 4.1)
      b.home()
    })
  }
  // Its nose is painted, so that nobody swims into it.
  const p = stage.onRoad(o.s0, lat)
  prop(stage, o.s0, p.x, p.y, p.z, p.yaw, (b, far) => {
    b.kind = KIND.gloss
    for (let i = 0; i < 7; i++)
      b.tube(
        i % 2 ? CHALK : RED,
        0,
        i,
        0,
        1.08,
        0,
        i + 1,
        0,
        1.08,
        far ? 7 : 14,
      )
    b.kind = KIND.plain
    b.glow = 0.5
    for (const m of [-1, 1])
      plate(
        b,
        GOLD,
        [
          [m * 0.3, 2.4],
          [m * 1.6, 3.1],
          [m * 0.3, 3.8],
        ],
        1.05,
        1.25,
      )
    b.glow = 0
  })
}

/** He keeps the bridge. Not now, though. */
export function troll(b: Bag, far: boolean) {
  const n = far ? 7 : 14
  const [SKIN, DARK, JEANS] = ['#8fc46a', '#6fa552', '#3f66b8']
  // Belly, braces and a check shirt.
  lathe(
    b,
    (j) => (j < 2 ? JEANS : j % 2 ? '#e8573f' : '#f7e4c8'),
    0,
    0,
    -0.6,
    [
      [1.7, -0.2],
      [2.1, 0.7],
      [2.05, 1.3],
      [1.95, 1.8],
      [1.7, 2.4],
      [1.2, 2.9],
      [0.6, 3.1],
    ],
    n,
  )
  // Legs over the edge, trousers rolled up, feet on the pier.
  for (const s of [-1, 1]) {
    b.tube(JEANS, s * 0.8, 0.3, -0.2, 0.7, s * 0.9, 0.3, 1.8, 0.62, n)
    b.tube(JEANS, s * 0.9, 0.5, 1.8, 0.62, s * 0.9, -2.6, 2, 0.6, n)
    b.tube(CHALK, s * 0.9, -2.5, 2, 0.68, s * 0.9, -3, 2, 0.68, n)
    b.sway = 0.05
    b.tube(SKIN, s * 0.9, -2.8, 2, 0.42, s * 0.9, -5.2, 2.1, 0.44, n)
    ball(b, SKIN, s * 0.95, -5.5, 2.7, 0.62, 0.42, n, 6)
    ball(b, SKIN, s * 0.95, -5.5, 3.3, 0.6, 0.36, n, 6)
    if (!far)
      for (let i = 0; i < 3; i++)
        ball(b, DARK, s * 0.95 - 0.36 + i * 0.36, -5.4, 3.8, 0.22, 0.2, 6, 4)
    b.sway = 0
  }
  // A head with more nose than plans.
  ball(b, SKIN, 0, 4, -0.3, 1.35, 1.2, n, far ? 5 : 9)
  ball(b, DARK, 0, 3.8, 1.15, 0.5, 0.62, n, 6)
  for (const s of [-1, 1]) {
    b.cone(SKIN, s * 1.5, 3.9, -0.3, 0.3, 1, 6)
    ball(b, '#ffffff', s * 0.5, 4.4, 0.86, 0.34, undefined, 8, 6)
    ball(b, INK, s * 0.44, 4.4, 1.16, 0.15, undefined, 6, 4)
    b.box(DARK, s * 0.52, 4.86, 0.92, 0.8, 0.18, 0.3, { z: s * -0.2 })
  }
  b.box('#5a2a2a', 0, 3.16, 0.95, 1.1, 0.2, 0.2)
  b.box('#ffffff', 0.3, 3.32, 1.02, 0.22, 0.26, 0.14)
  for (let i = 0; i < 5; i++)
    b.lump('#e0793a', -0.8 + i * 0.4, 5.15, -0.5, 0.5, 0.45, 0.6, i)
  // One hand for the sandwich, one for the driver.
  b.tube(SKIN, 1.5, 2.3, -0.4, 0.42, 1.6, 1.7, 1.6, 0.36, n)
  ball(b, SKIN, 1.5, 1.8, 1.9, 0.5, undefined, 8, 6)
  for (const [y, c, w] of [
    [2.1, '#e8b56a', 1.5],
    [2.35, '#6cc24a', 1.7],
    [2.5, '#ffd23f', 1.6],
    [2.68, '#e5382f', 1.4],
    [2.95, '#e8b56a', 1.5],
  ] as const)
    b.box(c, 1.5, y, 2.1, w, 0.24, 1.1)
  b.sway = 0.12
  b.tube(SKIN, -1.5, 2.3, -0.4, 0.42, -2.7, 4, 0.3, 0.34, n)
  ball(b, SKIN, -2.8, 4.4, 0.4, 0.55, undefined, 8, 6)
  if (!far)
    for (let i = 0; i < 4; i++)
      b.tube(
        SKIN,
        -2.8,
        4.5,
        0.4,
        0.15,
        -3.3 + i * 0.34,
        5.3 - Math.abs(i - 1.5) * 0.12,
        0.4,
        0.12,
        5,
      )
  b.sway = 0
}

/** A stone bridge from the days before cars. */
function bridge(stage: Stage) {
  const s = (R.bridge[0] + R.bridge[1]) / 2 + 1
  const p = stage.onRoad(s)
  const [l, r] = [reach(p.p, -1) + 3, reach(p.p, 1) + 5]
  const deck = 8.8
  const foot = p.y
  prop(stage, s, p.x, 0, p.z, p.yaw, (b, far) => {
    // Two arches: over the channel on the left, over the path on the right.
    const spans: [number, number][] = [
      [-l, -4.4],
      [-2.4, 5.2],
      [5.6, 15.8],
      [16.2, r],
    ]
    const n = far ? 5 : 10
    b.kind = KIND.brick
    for (const [a, c] of spans) {
      const mid = (a + c) / 2
      const half = (c - a) / 2
      const spring = c > 16 || a > 16 ? 5 : a > 5 ? 5 : 3.2
      const rise = deck - 1.2 - spring
      for (let i = 0; i < n; i++) {
        const at = (k: number) => {
          const t = Math.PI * (1 - k / n)
          return [
            mid + Math.cos(t) * half,
            spring + Math.sin(t) * rise,
          ] as const
        }
        const [u, v] = [at(i), at(i + 1)]
        plate(
          b,
          i % 2 ? '#c98d63' : '#bf8359',
          [
            [u[0], u[1]],
            [v[0], v[1]],
            [v[0], deck],
            [u[0], deck],
          ],
          -5,
          5,
        )
      }
    }
    // Piers.
    for (const [a, c, y] of [
      [-l - 2, -l, 0.4],
      [-4.4, -2.4, foot],
      [5.1, 5.7, foot],
      [15.7, 16.3, -1],
      [r, r + 2, 0.4],
    ])
      b.box('#b87a52', (a + c) / 2, (deck + y) / 2, 0, c - a, deck - y, 10)
    b.kind = KIND.plain
    b.box('#e4d3b4', (r - l) / 2, deck + 0.2, 0, l + r + 8, 0.5, 11)
    for (const z of [-5, 5]) {
      b.box('#c98d63', (r - l) / 2, deck + 1, z, l + r + 8, 1.4, 0.7)
      b.box('#e4d3b4', (r - l) / 2, deck + 1.8, z, l + r + 8, 0.3, 1)
    }
    if (far) return
    // Pots of flowers along the parapet.
    for (let i = 0; i < 6; i++) {
      const x = -l + 3 + i * ((l + r - 6) / 5)
      b.box(TERRACOTTA, x, deck + 2.3, 5, 1.6, 0.8, 0.9)
      for (let k = 0; k < 4; k++)
        ball(
          b,
          ['#ff5a7a', '#ffd23f', '#ffffff'][(i + k) % 3],
          x - 0.6 + k * 0.4,
          deck + 2.95,
          5.05,
          0.34,
          undefined,
          6,
          4,
        )
    }
  })
  stage.signs.add(
    'TROLL ON LUNCH BREAK',
    'wood',
    p.x + Math.sin(p.yaw) * -5.5,
    deck + 0.4,
    p.z + Math.cos(p.yaw) * 5.5,
    p.yaw,
    12,
    2,
    false,
  )
  const seat = stage.onRoad(s, -3.4)
  prop(
    stage,
    s,
    seat.x - Math.sin(p.yaw) * 5.2,
    deck + 1.7,
    seat.z + Math.cos(p.yaw) * 5.2,
    p.yaw,
    troll,
    1.25,
  )
  stage.lamps.add(
    seat.x - Math.sin(p.yaw) * 10,
    deck + 3,
    seat.z + Math.cos(p.yaw) * 10,
    '#ffd9a0',
    14,
    1.6,
  )
  for (const lat of [-9, 1.4, 10.6]) {
    const q = stage.onRoad(s, lat)
    stage.lamps.add(q.x, 5.6, q.z, '#ffb566', 12, 1.2)
  }
  const q = stage.onRoad(s - 3, 10.6)
  prop(stage, s, q.x, 6.6, q.z, q.yaw, (b) => {
    b.glow = 1
    b.box('#ffb84a', 0, 0, 2.4, 0.7, 1, 0.7)
    b.glow = 0
    b.box(INK, 0, 0.65, 2.4, 1, 0.3, 1)
  })
}

/** What grows on the banks, floats on the water and lies on the bed. */
function* banks(stage: Stage): Generator<string, void> {
  const { land } = stage
  const place = (
    s: number,
    lat: number,
    y: number | undefined,
    draw: (b: Bag, far: boolean) => void,
    turn = 0,
  ) => {
    const at = stage.site(s, lat, y)
    stage.stand(at, draw, 1, turn)
    return at
  }
  for (let s = 830, i = 0; s < 1030; s += 3.4, i++) {
    if (i % 15 === 14) yield 'reeds'
    const p = stage.sample(s)
    const l = reach(p, -1)
    const r = reach(p, 1)
    const wet = s > 842 && s < 1008
    const crossing = s > R.bridge[0] - 6 && s < R.bridge[1] + 8
    if (hash(i * 3.3) < 0.86 && !crossing) {
      const tall = 7 + hash(i * 1.7) * 7
      place(s, -l - 1.4 - hash(i) * 3, wet ? 0 : undefined, (b, far) =>
        reeds(b, far, tall, i * 1.9),
      )
    }
    if (hash(i * 5.1) < 0.7 && !crossing) {
      const tall = 5 + hash(i * 2.7) * 6
      place(s, r + 2.6 + hash(i * 7) * 4, undefined, (b, far) =>
        reeds(b, far, tall, i * 2.3 + 5),
      )
    }
    if (i % 4 === 1) {
      const side = i % 8 === 1 ? -1 : 1
      const size = 1.6 + hash(i * 9) * 1.8
      place(
        s,
        side < 0 ? -l - 0.6 : r + 2,
        wet && side < 0 ? 0 : undefined,
        (b, far) => stones(b, far, size, i),
      )
    }
    if (!wet) continue
    // Lily pads near the bank and beside the path.
    if (i % 2 === 0 && !crossing) {
      const lat = i % 4 ? -l + 1.4 + hash(i * 11) * 2.4 : 3 + hash(i * 13) * 1.6
      const size = 1.2 + hash(i * 3) * 1.4
      place(s, lat, 0.05, (b, far) => lily(b, far, size, i * 1.3))
    }
    // Water weeds, stones and shells on the bed.
    if (s < 856) continue
    for (const side of [-1, 1]) {
      const lat =
        side < 0 ? -l + 0.6 + hash(i * 17) * 1.6 : 4.6 + hash(i * 19) * 8
      const at = stage.onRoad(s, lat)
      const [near] = stage.plot.at(s)
      near.place(at.x, at.y, at.z, hash(i) * 6)
      near.phase = hash(i * 5)
      near.wet = 1
      if (hash(i * 23 + side) < 0.7) weed(near, 1.8 + hash(i * 29) * 2.4, i)
      else stones(near, true, 0.9 + hash(i) * 0.6, i)
      near.wet = 0
      near.home()
      near.kind = KIND.plain
    }
  }
  yield 'reeds'
  // Sycamores lean over the water and close the roof.
  for (let s = 836, i = 0; s < 1030; s += 13, i++)
    for (const side of [-1, 1]) {
      if (s > R.bridge[0] - 8 && s < R.bridge[1] + 8) continue
      const p = stage.sample(s)
      const lat = side * (reach(p, side) + 7.5 + hash(i * 3 + side) * 4)
      const at = stage.site(s + (side > 0 ? 6 : 0), lat)
      const tall = 15 + hash(i * 5 + side) * 7
      land.cast(at.x, at.z, 6, 9, 0.4)
      stage.stand(at, (b, far) => {
        const from = b.pos.length
        broadleaf(
          b,
          far,
          tall,
          i * 3 + side,
          i % 3 ? ['#3f8a3c', '#86c455'] : ['#5a9a3a', '#b4cc4e'],
        )
        // The crown hangs out over the creek.
        b.rework(from, (v) => {
          v.z += (Math.max(0, v.y) / tall) ** 1.5 * 6
        })
      })
    }
}

export function* creek(stage: Stage): Generator<string, void> {
  bridge(stage)
  yield 'bridge'
  yield* banks(stage)
  yield 'banks'
  yield* finds(stage)
  yield 'finds'
  // A tire swing.
  const p = stage.site(872, 21)
  const q = stage.site(872, 5)
  stage.plot.at(872).forEach((b, k) => {
    b.kind = KIND.wood
    pipe(
      b,
      '#7a5136',
      [
        [p.x, p.y - 1, p.z],
        [p.x, 9, p.z],
        [(p.x + q.x) / 2, 11.4, (p.z + q.z) / 2],
        [q.x, 11.6, q.z],
      ],
      (u) => 0.8 - u * 0.45,
      k ? 4 : 7,
    )
    b.kind = KIND.plain
    b.sway = 0.04
    b.tube('#e4d3b4', q.x, 11.5, q.z, 0.09, q.x, 5.4, q.z, 0.09, 4)
    b.place(q.x, 4.2, q.z, p.yaw)
    for (let i = 0; i < (k ? 6 : 12); i++) {
      const m = k ? 6 : 12
      const [a, c] = [(i / m) * Math.PI * 2, ((i + 1) / m) * Math.PI * 2]
      b.tube(
        INK,
        0,
        Math.cos(a) * 1.1,
        Math.sin(a) * 1.1,
        0.42,
        0,
        Math.cos(c) * 1.1,
        Math.sin(c) * 1.1,
        0.42,
        k ? 4 : 7,
        false,
      )
    }
    b.home()
    b.sway = 0
    if (k) return
    b.kind = KIND.leaf
    for (let i = 0; i < 5; i++)
      b.lump(
        GREENS[i % 4],
        p.x + (hash(i) - 0.5) * 7,
        11 + hash(i * 3) * 3,
        p.z + (hash(i * 7) - 0.5) * 7,
        3,
        2.2,
        3,
        i,
      )
    b.kind = KIND.plain
  })
  stage.notice(
    838,
    -15.4,
    'THE LITTLE CREEK. (IT WAS LITTLE.)',
    9,
    1.9,
    'wood',
    4.4,
  )
  stage.notice(866, 18.4, 'DUCK CROSSING. DUCK!', 6.4, 1.8, 'warn', 4)
  stage.notice(926, 18.6, 'FROG PARKING ONLY', 6, 1.7, 'street', 4)
  tag(
    stage,
    stage.onRoad(862, -10.8),
    'KOI WITH RIGHT OF WAY',
    5.6,
    0.3,
    4.4,
    2.4,
  )
  stage.stand(stage.onRoad(862, -10.8), (b) => {
    b.kind = KIND.wood
    for (const x of [-1.9, 1.9]) b.box('#7a5136', x, 3.2, 0, 0.26, 7.2, 0.26)
    b.kind = KIND.plain
  })
  stage.notice(
    1004,
    19,
    'BIKES, KARTS AND DUCKS KEEP RIGHT',
    7.6,
    1.8,
    'street',
    4,
  )
  tag(stage, stage.onRoad(838, 10.5), 'PATH', 6.6, 0, 6, 2.6, 0, true)
  tag(stage, stage.onRoad(838, -3.4), 'SPLASH!', 6.6, 0, 7, 2.6, 0, true)
  stage.plot.at(838).forEach((b, k) => {
    const [a, c] = [stage.site(838, -13.4), stage.site(838, 17)]
    b.kind = KIND.wood
    for (const o of [a, c])
      b.tube('#8a5a36', o.x, o.y - 1, o.z, 0.5, o.x, 9.4, o.z, 0.4, k ? 4 : 7)
    pipe(
      b,
      '#8a5a36',
      hang([a.x, 9, a.z], [c.x, 9, c.z], 0.3, 4),
      0.36,
      k ? 4 : 6,
    )
    b.kind = KIND.plain
  })
  for (let s = 850; s < 1020; s += 24) {
    const o = stage.onRoad(s, s % 48 ? 16.4 : -13)
    stage.lamps.add(o.x, 4.4, o.z, s % 48 ? '#ffc27a' : '#7fe0c0', 16, 1.2)
  }
}
