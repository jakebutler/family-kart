import type { Room } from '../../../../battle'
import { PLANTS } from '../../../gp/foliage'
import { type Bag, hash, ink, KIND } from '../../../gp/mesh'
import { person } from '../../../gp/people'
import { ball, hang, lathe, pipe } from '../../../gp/shapes'
import { standOf } from '../fort/boxes'
import { card, type P2, upright, type V3 } from '../fort/card'
import { path, round, steps } from './ground'
import { garland } from './landmarks'
import {
  bunch,
  COPPER,
  CREAM,
  GOLD,
  GOLDEN,
  PINK,
  RED,
  SKY,
  stall,
  TEAL,
} from './pieces'

/** Everything round the park: the wall, the crowd, the fair and the hills. */

const FLAGS = [RED, GOLD, CREAM, SKY, '#58b84a', PINK]
const STONE = '#efe4cb'
const LEAVES = ['#235f2c', '#6fb848']

/** A low wall of brick with a stone cap, and flowers on top of it. */
export function wall(b: Bag, far: boolean, room: Room) {
  const line = steps(round(room, 0), far ? 3 : 0.7)
  // Outward from the floor: over the cap and down behind.
  const profile: [number, number, string, number][] = [
    [0, -0.3, '#c4745a', KIND.brick],
    [0, 0.72, '#c4745a', KIND.brick],
    [-0.08, 0.72, STONE, KIND.concrete],
    [-0.08, 0.9, STONE, KIND.concrete],
    [0.28, 0.92, STONE, KIND.concrete],
    [0.3, 0.78, '#5a3f2a', KIND.dirt],
    [0.95, 0.82, '#5a3f2a', KIND.dirt],
    [0.97, 0.92, STONE, KIND.concrete],
    [1.3, 0.9, STONE, KIND.concrete],
    [1.3, -0.4, '#c4745a', KIND.brick],
  ]
  for (let k = 0; k + 1 < profile.length; k++) {
    const [o1, y1, color, kind] = profile[k + 1]
    const [o0, y0] = profile[k]
    b.kind = kind
    const c = ink(color)
    let old: [number, number] | null = null
    for (const { x, z, dx, dz } of line) {
      // The line runs clockwise, so what is outside lies on its left.
      const put = (o: number, y: number) => b.vert(x + dz * o, y, z - dx * o, c)
      const now: [number, number] = [put(o0, y0), put(o1, y1)]
      if (old) b.quad(old[0], now[0], old[1], now[1])
      old = now
    }
  }
  if (far) return
  // Fir with small lamps along the inside, tied up with bows.
  const hooks = steps(round(room, 0.16), 3.6)
  hooks.forEach(({ x, z, dx, dz }, i) => {
    if (i + 1 === hooks.length) return
    const n = hooks[i + 1]
    garland(b, [x, 0.72, z], [n.x, 0.72, n.z], 0.24, i)
    b.kind = KIND.gloss
    for (const s of [-1, 1])
      ball(b, RED, x + dx * s * 0.16, 0.74, z + dz * s * 0.16, 0.13, 0.1)
    ball(b, GOLD, x, 0.74, z, 0.07)
  })
  line.forEach(({ x, z, dx, dz, at }, i) => {
    const [px, pz] = [x + dz * 0.62, z - dx * 0.62]
    const part = Math.floor(at / 9)
    if (part % 3 === 2) {
      // A low hedge, clipped: every other step is as long as one piece of it.
      if (i % 2 === 0)
        b.stamp(PLANTS.hedge, {
          x: px + dx * 0.35,
          y: 0.72,
          z: pz + dz * 0.35,
          turn: Math.atan2(dx, dz),
          size: [0.66, 0.62, 1.03],
          hues: [...LEAVES, '#6b4a36', '#ffffff'],
        })
    } else
      b.stamp(PLANTS.flowers, {
        x: px,
        y: 0.84,
        z: pz,
        turn: hash(i) * 6,
        size: [0.72, 0.85 + 0.35 * hash(i), 0.72],
        hues: [
          '#2c6a34',
          '#5fae48',
          part % 2 ? GOLD : '#fff6d8',
          [RED, PINK, '#8a55d0', '#ffffff', GOLD][part % 5],
        ],
      })
  })
}

/** Lamp posts round the wall with flags from one to the next, a third a turn. */
export function flags(b: Bag, far: boolean, room: Room, turn: number) {
  const line = steps(round(room, -1.55), 7.4)
  const top = 4.4
  const post: P2[] = [
    [0.24, 0],
    [0.2, 0.5],
    [0.09, 0.7],
    [0.07, top],
    [0.16, top + 0.1],
    [0.16, top + 0.2],
  ]
  line.forEach(({ x, z }, i) => {
    if (i % 3 !== turn || i + 1 === line.length) return
    b.place(x, 0, z, 0)
    b.kind = KIND.gloss
    lathe(b, '#23504a', 0, 0, 0, post, far ? 6 : 12)
    b.glow = 0.12
    ball(b, '#fff6dc', 0, top + 0.5, 0, 0.32)
    b.glow = 0
    ball(b, GOLD, 0, top + 0.86, 0, 0.08)
    b.home()
    if (far) return
    const n = line[i + 1]
    pennants(b, [x, top, z], [n.x, top, n.z], i)
  })
}

/** Small flags of cloth on a rope. They flutter one after the other. */
export function pennants(
  b: Bag,
  p: V3,
  q: V3,
  seed: number,
  { sag = 0.55, gap = 0.62, size = 0.62 } = {},
) {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
  const n = Math.max(2, Math.round(long / gap))
  const line = hang(p, q, sag, n)
  b.kind = KIND.fabric
  pipe(b, '#fbf3e0', line, 0.022, 4)
  for (let i = 0; i < n; i++) {
    const [s, t] = [line[i], line[i + 1]]
    const c = ink(FLAGS[(i + seed) % FLAGS.length])
    const put = (u: number, down: number, shade: number) => {
      b.sway = down ? 0.22 : 0
      return b.vert(
        s[0] + (t[0] - s[0]) * u,
        s[1] + (t[1] - s[1]) * u - down,
        s[2] + (t[2] - s[2]) * u,
        c,
        shade,
      )
    }
    b.phase = hash(seed * 3 + i)
    // Two sides, each with corners of its own.
    b.tri(put(0.12, 0, 1), put(0.5, size, 0.94), put(0.88, 0, 1))
    b.tri(put(0.88, 0, 0.9), put(0.5, size, 0.84), put(0.12, 0, 0.9))
  }
  b.sway = b.phase = 0
}

export type Stand = { x: number; z: number; yaw: number; wide: number }
/** Four terraces, one along each side, open at the corners. */
export function terraces(room: Room): Stand[] {
  const { x, z, hx, hz, corner: c } = room
  const out = 2.9
  const [w, l] = [2 * (hx - c) - 3, 2 * (hz - c) - 3]
  return [
    { x, z: z - hz - out, yaw: 0, wide: w },
    { x, z: z + hz + out, yaw: Math.PI, wide: w },
    { x: x + hx + out, z, yaw: Math.PI / 2, wide: l },
    { x: x - hx - out, z, yaw: -Math.PI / 2, wide: l },
  ]
}

const ROWS = 5
const STEP = 0.62
const DEEP = 1.15

/** Steps of stone with benches, and everybody who has come. */
export function terrace(b: Bag, far: boolean, s: Stand, seed: number) {
  const stand = standOf(b, s)
  stand()
  const { wide } = s
  const paints = [TEAL, RED, SKY, GOLD]
  for (let i = 0; i < ROWS; i++) {
    const [y, z] = [0.5 + i * STEP, -i * DEEP]
    b.kind = KIND.concrete
    const tone = i % 2 ? STONE : '#e6d8ba'
    b.box(tone, 0, y / 2 - 0.2, z - DEEP / 2, wide, y + 0.4, DEEP)
    b.kind = KIND.wood
    const planks = far ? 1 : Math.round(wide / 5)
    for (let k = 0; k < planks; k++) {
      const x = ((k + 0.5) / planks - 0.5) * wide
      const w = wide / planks - 0.12
      b.box(paints[(k + i) % 4], x, y + 0.42, z - DEEP * 0.68, w, 0.09, 0.42)
    }
    if (far) continue
    b.kind = KIND.concrete
    for (let x = -wide / 2 + 1; x < wide / 2; x += 2.5)
      b.box('#d9cbab', x, y + 0.2, z - DEEP * 0.68, 0.2, 0.4, 0.34)
    for (let x = -wide / 2 + 0.6, k = 0; x < wide / 2 - 0.4; x += 0.78, k++) {
      const q = seed * 91 + i * 57 + k
      if (hash(q * 1.31) > 0.62) continue
      const sits = hash(q * 2.7) > 0.45
      person(b, q, {
        x: x + (hash(q) - 0.5) * 0.24,
        y: y + (sits ? 0.47 : 0),
        z: z - DEEP * (sits ? 0.66 : 0.22),
        turn: (hash(q * 3) - 0.5) * 0.4,
        sits,
      })
    }
  }
  // A wall at the back, with a flag on every pole.
  const [y, z] = [0.5 + ROWS * STEP, -ROWS * DEEP]
  b.kind = KIND.gloss
  b.box(CREAM, 0, y / 2 + 0.5, z - 0.15, wide, y + 1.2, 0.3)
  if (far) return
  const n = Math.round(wide / 3)
  const flag: P2[] = [
    [0, 0],
    [1.5, 0.18],
    [1.15, 0.6],
    [1.5, 1.02],
    [0, 1.2],
  ]
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * wide
    b.kind = KIND.gloss
    b.tube('#f7efe0', x, y, z - 0.1, 0.05, x, y + 3, z - 0.1, 0.04, 8)
    ball(b, GOLD, x, y + 3.05, z - 0.1, 0.1)
    b.kind = KIND.fabric
    b.sway = 0.3
    b.phase = hash(i)
    card(b, FLAGS[i % 6], upright(x + 0.05, y + 1.75, z - 0.1), flag, {
      thick: 0.025,
      folded: true,
    })
    b.sway = b.phase = 0
  }
}

/** A round tent with a pointed roof. */
export function tent(b: Bag, far: boolean, r: number, h: number, c: string) {
  b.kind = KIND.fabric
  const n = 20
  const stripe = (_: number, k: number) => (k % 2 ? CREAM : c)
  const side: P2[] = [
    [r, -0.1],
    [r, h],
  ]
  const top: P2[] = [
    [r * 1.12, h - 0.1],
    [r * 0.62, h * 1.42],
    [r * 0.24, h * 1.9],
    [0.06, h * 2.35],
  ]
  lathe(b, stripe, 0, 0, 0, side, n)
  lathe(b, stripe, 0, 0, 0, top, n)
  b.kind = KIND.gloss
  b.tube('#f7efe0', 0, h * 2.3, 0, 0.07, 0, h * 2.35 + 1.8, 0, 0.05, 8)
  b.kind = KIND.fabric
  b.sway = 0.4
  card(
    b,
    GOLD,
    upright(0.05, h * 2.35 + 0.7, 0),
    [
      [0, 0],
      [1.8, 0.5],
      [0, 1],
    ],
    { thick: 0.03, folded: true },
  )
  b.sway = 0
  if (far) return
  b.kind = KIND.plain
  card(
    b,
    '#3a2130',
    upright(0, 0, r + 0.02),
    [
      [-0.9, 0],
      [0.9, 0],
      [0.7, h * 0.86],
      [-0.7, h * 0.86],
    ],
    { thick: 0.02, folded: true },
  )
  b.kind = KIND.fabric
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2
    const [x, z] = [Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1]
    ball(b, i % 2 ? c : CREAM, x, h - 0.14, z, 0.24, 0.3)
  }
}

export const CABINS = 14

/** Spokes, rims and lamps of the big wheel. It turns round z. */
export function wheel(b: Bag, far: boolean, r: number) {
  b.kind = KIND.gloss
  const rim = (q: number, z: number) =>
    Array.from({ length: 57 }, (_, i): V3 => {
      const a = (i / 56) * Math.PI * 2
      return [Math.cos(a) * q, Math.sin(a) * q, z]
    })
  for (const z of [-1, 1]) {
    pipe(b, CREAM, rim(r, z), 0.17, 6)
    pipe(b, TEAL, rim(r * 0.55, z), 0.11, 6)
  }
  for (let i = 0; i < CABINS; i++) {
    const a = (i / CABINS) * Math.PI * 2
    const [c, s] = [Math.cos(a) * r, Math.sin(a) * r]
    for (const z of [-1, 1])
      b.tube(i % 2 ? RED : CREAM, 0, 0, z * 0.7, 0.12, c, s, z, 0.1, 6)
    b.tube(CREAM, c, s, -1, 0.1, c, s, 1, 0.1, 6)
    if (far) continue
    b.glow = 0.4
    for (const z of [-1.1, 1.1])
      [0.62, 0.8, 1].forEach((q, k) =>
        ball(b, FLAGS[(i + k) % 6], c * q, s * q, z, 0.24, 0.24, 8, 5),
      )
    b.glow = 0
  }
  ball(b, GOLD, 0, 0, 1.1, 1.3)
}

/** One cabin. It hangs from nought. */
export function cabin(b: Bag, c: string) {
  b.kind = KIND.gloss
  const tub: P2[] = [
    [0.7, -3],
    [1.35, -2.6],
    [1.4, -1.9],
    [1.32, -1.8],
  ]
  const hat: P2[] = [
    [1.7, -0.7],
    [0.9, -0.25],
    [0.1, 0.1],
  ]
  lathe(b, (i) => (i > 1 ? CREAM : c), 0, 0, 0, tub, 20)
  lathe(b, (_, k) => (k % 2 ? c : CREAM), 0, 0, 0, hat, 16)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.78
    const [x, z] = [Math.cos(a) * 1.3, Math.sin(a) * 1.3]
    b.tube(CREAM, x, -1.9, z, 0.06, x, -0.6, z, 0.06, 6)
  }
}

/** The legs that carry the wheel, whose hub is at `y`. */
export function legs(b: Bag, y: number, r: number) {
  b.kind = KIND.gloss
  const c = '#2f7fae'
  for (const z of [-2.2, 2.2]) {
    for (const s of [-1, 1])
      b.tube(c, s * r * 0.5, 0, z * 1.5, 0.45, 0, y, z, 0.3, 10)
    const [w, h] = [r * 0.26, y * 0.48]
    b.tube(c, -w, h, z * 1.26, 0.2, w, h, z * 1.26, 0.2, 8)
  }
  b.tube(GOLD, 0, y, -2.5, 0.5, 0, y, 2.5, 0.5, 14)
  b.kind = KIND.wood
  b.box('#c99a62', 0, 0.5, 0, r * 1.3, 1.2, 9)
}

/** Half the outline of a balloon from its mouth to its crown: radius, height. */
const HULL: P2[] = [
  [0.75, 3.6],
  [1.5, 4.7],
  [2.7, 6.3],
  [3.9, 8],
  [4.75, 9.7],
  [5.1, 11.3],
  [4.95, 12.8],
  [4.2, 14.2],
  [2.9, 15.3],
  [1.4, 15.9],
  [0, 16.05],
]

/**
 * A balloon with a basket, 10 m wide and 16 tall, nought at its basket's
 * floor. Gores of cloth bulge between the seams.
 */
export function airship(
  b: Bag,
  far: boolean,
  tones: readonly string[],
  style: number,
) {
  const gores = 16
  const per = far ? 1 : 4
  const n = gores * per
  const k = far ? 1 : 3
  b.kind = KIND.fabric
  const rows: P2[] = []
  for (let i = 0; i + 1 < HULL.length; i++)
    for (let j = 0; j < k; j++) {
      // A curve through all the points.
      const [p, q, s, t] = [-1, 0, 1, 2].map(
        (d) => HULL[Math.max(0, Math.min(HULL.length - 1, i + d))],
      )
      const u = j / k
      const at = (e: 0 | 1) =>
        0.5 *
        (2 * q[e] +
          (s[e] - p[e]) * u +
          (2 * p[e] - 5 * q[e] + 4 * s[e] - t[e]) * u * u +
          (3 * q[e] - p[e] - 3 * s[e] + t[e]) * u * u * u)
      rows.push([at(0), at(1)])
    }
  rows.push(HULL.at(-1)!)
  const grid = rows.map(([r, y], j) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2
      const q = per === 1 ? 0 : Math.sin(((i % per) / per) * Math.PI)
      const w = r * (1 + 0.035 * q)
      return [Math.cos(a) * w, y, Math.sin(a) * w, 0.88 + 0.16 * q, j] as const
    }),
  )
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i < n; i++) {
      const gore = Math.floor(i / per)
      const row = Math.floor((j / (rows.length - 1)) * 9)
      const pick = [gore, gore + row, row, (gore >> 1) + +(row > 4)][style % 4]
      const c = ink(tones[pick % tones.length])
      const put = (p: readonly [number, number, number, number, number]) =>
        b.vert(p[0], p[1], p[2], c, p[3])
      const [p, q] = [grid[j], grid[j + 1]]
      b.quad(put(p[i + 1]), put(p[i]), put(q[i + 1]), put(q[i]))
    }
  // Basket, ropes and flame.
  b.kind = KIND.straw
  b.box('#b57f45', 0, 0.55, 0, 1.7, 1.1, 1.7)
  b.kind = KIND.wood
  b.box('#7a4a28', 0, 1.12, 0, 1.84, 0.14, 1.84)
  if (far) return
  b.kind = KIND.fabric
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      b.tube(
        '#efe3c8',
        x * 0.8,
        1.1,
        z * 0.8,
        0.025,
        x * 0.5,
        3.8,
        z * 0.5,
        0.025,
        5,
      )
  b.kind = KIND.steel
  b.tube('#c9ced6', 0, 2.2, 0, 0.16, 0, 2.6, 0, 0.2, 10)
  b.kind = KIND.plain
  b.glow = 0.9
  b.sway = 0.2
  const flame: P2[] = [
    [0.14, 0],
    [0.24, 0.4],
    [0, 1.4],
  ]
  lathe(b, '#ffb43a', 0, 2.6, 0, flame, 10)
  b.glow = b.sway = 0
  b.kind = KIND.gloss
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    ball(b, '#cdbb94', Math.cos(a) * 0.95, 0.75, Math.sin(a) * 0.95, 0.2, 0.28)
  }
}

/** A kite two metres high, nought in its middle. */
export function kite(b: Bag, tones: readonly string[]) {
  b.kind = KIND.fabric
  const mid: P2 = [0, 0.25]
  const [up, down]: P2[] = [
    [0, 1.1],
    [0, -1.35],
  ]
  const [left, right]: P2[] = [
    [-0.85, 0.25],
    [0.85, 0.25],
  ]
  const parts = [
    [up, left, mid],
    [up, mid, right],
    [left, down, mid],
    [mid, down, right],
  ]
  parts.forEach((line, i) =>
    card(b, tones[i], upright(0, 0, 0), line, { thick: 0.03, folded: true }),
  )
  b.kind = KIND.wood
  b.box('#e2c48f', 0, -0.12, -0.05, 0.05, 2.4, 0.04)
  b.box('#e2c48f', 0, 0.25, -0.05, 1.68, 0.05, 0.04)
}

/**
 * A point `out` metres outside the wall. `a` runs once round it from 0 to two
 * pi, at the same pace all the way, clockwise from the middle of its far side.
 */
function rim(room: Room, a: number, out: number): P2 {
  const c = room.corner
  const [w, l] = [2 * (room.hx - c), 2 * (room.hz - c)]
  const bend = (Math.PI / 2) * c
  const all = 2 * (w + l) + 4 * bend
  const u = a / (Math.PI * 2)
  let d = (u - Math.floor(u)) * all + w / 2
  for (let side = 0; ; side++) {
    // Each side is a straight part and the corner after it.
    const long = side % 2 ? l : w
    if (d > long + bend && side < 5) {
      d -= long + bend
      continue
    }
    const turn = (side * Math.PI) / 2
    const [hx, hz] = side % 2 ? [room.hz, room.hx] : [room.hx, room.hz]
    const e = Math.max(0, d - long) / c
    const x = -hx + c + Math.min(d, long) + Math.sin(e) * (c + 0.9 + out)
    const z = -hz + c - Math.cos(e) * (c + 0.9 + out)
    const [s, k] = [Math.sin(turn), Math.cos(turn)]
    return [room.x + x * k - z * s, room.z + x * s + z * k]
  }
}

/** Height of the hills, `out` metres from the wall. */
function rise(x: number, z: number, out: number) {
  if (out < 16) return -0.02
  const u = Math.min(1, (out - 16) / 130)
  const wave = 0.5 + 0.5 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.024 - 0.6)
  return -0.02 + u * u * (3 - 2 * u) * (7 + 17 * wave)
}

/** Lawns that rise to hills, and a path all round. */
export function land(b: Bag, far: boolean, room: Room) {
  b.home()
  b.kind = KIND.lawn
  const n = far ? 40 : 120
  const rows = far
    ? [-0.6, 8, 24, 60, 120, 210]
    : [-0.6, 4, 8, 14, 20, 28, 38, 50, 66, 86, 110, 140, 175, 215]
  let old: number[] = []
  for (const out of rows) {
    const now = Array.from({ length: n + 1 }, (_, i) => {
      const [x, z] = rim(room, (i / n) * Math.PI * 2, out)
      const c = ink(i % 2 ? '#6fb646' : '#69ae42')
      return b.vert(x, rise(x, z, out), z, c, 0.96 + 0.06 * hash(i % n))
    })
    if (old.length)
      for (let i = 0; i < n; i++) b.quad(old[i], old[i + 1], now[i], now[i + 1])
    old = now
  }
  const outer = { ...room, mounds: [] }
  path(b, far, outer, round(room, -13.5, room.corner + 6), 5, '#d9b98a')
}

/** Numbers up to 1 are a share of the room, larger ones metres past its wall. */
export const sideX = (v: number, room: Room) =>
  Math.abs(v) <= 1 ? v * room.hx : Math.sign(v) * (room.hx + Math.abs(v))
export const sideZ = (v: number, room: Room) =>
  Math.abs(v) <= 1 ? v * room.hz : Math.sign(v) * (room.hz + Math.abs(v))

const TENTS: [x: number, z: number, r: number, h: number, c: string][] = [
  [-0.5, -40, 7.5, 5.4, RED],
  [-46, 0.2, 6.5, 5, SKY],
  [44, -0.3, 6, 4.6, PINK],
  [0.2, 42, 7, 5.2, TEAL],
]
/** The big wheel behind the far terrace. */
export const WHEEL = { x: 0.55, z: -44, y: 21, r: 17 }

/** The great tree of the fair, beside the wheel. */
export const FIR = { x: -0.14, z: -23, tall: 25 }

/** Woods and single trees, but none in front of what people come to see. */
export function woods(b: Bag, room: Room) {
  const near = [
    { model: PLANTS.oak },
    { model: PLANTS.oak, hues: COPPER },
    { model: PLANTS.oak, hues: GOLDEN },
    { model: PLANTS.oak },
    { model: PLANTS.cherry },
    { model: PLANTS.fir },
  ]
  const clear = [
    ...TENTS.map(([x, z, r]) => [x, z, r + 8]),
    [WHEEL.x, WHEEL.z, WHEEL.r + 10],
    [FIR.x, FIR.z, 14],
  ]
  for (let i = 0; i < 190; i++) {
    const out = 19 + 95 * (i / 190) ** 0.8 + 4 * hash(i)
    const [x, z] = rim(room, i * 2.39996, out)
    if (
      clear.some(
        ([px, pz, r]) =>
          Math.hypot(x - sideX(px, room), z - sideZ(pz, room)) < r,
      )
    )
      continue
    const deep = out > 60
    const { model, hues } = near[Math.floor(hash(i * 3.1) * 6)]
    b.stamp(model, {
      hues,
      x,
      y: rise(x, z, out) - 0.1,
      z,
      turn: hash(i * 5) * 6,
      size: 0.95 + 0.6 * hash(i * 7) + (deep ? 0.4 : 0),
    })
  }
}

/** Tents, stalls and strollers between the terraces and the trees. */
export function fair(b: Bag, far: boolean, room: Room) {
  for (const [x, z, r, h, c] of TENTS) {
    const [px, pz] = [sideX(x, room), sideZ(z, room)]
    b.place(px, 0.3, pz, Math.atan2(px, -pz))
    tent(b, far, r, h, c)
  }
  // Corners have no terrace, so stalls and friends stand there.
  const c = room.corner
  let k = 3
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x = room.x + sx * (room.hx - c * 0.2 + 3)
      const z = room.z + sz * (room.hz - c * 0.2 + 3)
      const stand = standOf(b, {
        x,
        z,
        yaw: Math.atan2(x - room.x, -(z - room.z)),
      })
      stand(-1.5, -2.5)
      stall(b, far, { hx: 1.7, hz: 0.9 }, ++k)
      if (far) continue
      stand()
      for (let i = 0; i < 9; i++) {
        k++
        person(b, k * 13.7, {
          x: -4 + i * 0.95 + hash(k) * 0.3,
          z: 0.6 + hash(k * 3) * 0.9,
          turn: (hash(k * 7) - 0.5) * 0.6,
        })
      }
      bunch(b, 4.6, 1.2, 0.2, k, 11)
    }
  b.home()
}

/** Families on the path behind the terraces. */
export function families(b: Bag, room: Room) {
  steps(round(room, -13.5, room.corner + 6), 4.3).forEach((p, i) => {
    if (hash(i * 2.7) > 0.7) return
    const back = hash(i) > 0.5 ? Math.PI : 0
    b.place(p.x, 0.06, p.z, Math.atan2(p.dx, -p.dz) + back)
    person(b, i * 7.1, { x: hash(i * 3) * 2 - 1 })
    if (hash(i * 5) > 0.4)
      person(b, i * 5.3 + 2, { x: 0.3 + hash(i * 3) * 1.4, z: 0.3 })
  })
  b.home()
}
