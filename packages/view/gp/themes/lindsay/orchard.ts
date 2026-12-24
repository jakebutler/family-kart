// Between the rows: what stands beside each trunk, wheel tracks with weeds
// between them, furrows with water, and what fell from the trees.
import { PLANTS } from '../../foliage'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hoop, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { folk } from './folk'
import { fruit, heap } from './fruit'
import { crate } from './models'
import {
  AISLE,
  CREAM,
  FIRST_TREE,
  POND,
  TRACTOR,
  INK,
  ORANGE,
  pickOf,
  RED,
  TIMBER,
  TREES,
  WHITE,
} from './place'
import { sampleAt } from '../../course'
import { across, blotch, roadSite, sweep } from './sweep'
import { FIRST, GREENS, GROWN, LITTER } from './trees'

const TAU = Math.PI * 2

/** Trees on both sides of this alley lean in, until their branches meet. */
const TUNNEL = 0.5 * AISLE
const inTunnel = (s: number, lat: number) =>
  s < 945
    ? Math.abs(Math.abs(lat) - TUNNEL) < 0.1
    : Math.abs(Math.abs(lat - ((s - 996) / 14 - 3) * 3.4 - 4.7) - 4.7) < 0.1

/** Which end of its island a smudge pot has: the rest is for other things. */
export const potEnd = (i: number) => (hash(i * 3.7) > 0.5 ? 1 : -1)

/** What grows at a place of `TREES`: its shape, how large, and where it looks. */
export function treeAt(i: number) {
  const { s, lat } = TREES[i]
  const lean = inTunnel(s, lat)
  const over = s < 945 ? lat > 0 : lat - ((s - 996) / 14 - 3) * 3.4 > 4.7
  const k = hash(i * 5.9)
  const shape = lean
    ? 'leaning'
    : k < 0.42
      ? 'old'
      : k < 0.68
        ? 'bloom'
        : 'round'
  return {
    shape,
    size: 0.96 + hash(i * 3.3) * 0.16,
    turn: lean
      ? (over ? Math.PI : 0) + (hash(i * 7.1) - 0.5) * 0.4
      : hash(i * 7.1) * TAU,
  } as const
}

export function* orchard(stage: Stage) {
  for (const [i, { s, lat }] of TREES.entries()) {
    const { shape, size, turn } = treeAt(i)
    across(
      stage,
      s,
      (b, far) => {
        b.stamp(GROWN[shape], {
          size: [size, size * (0.97 + hash(i * 2.3) * 0.1), size],
          turn,
          hues: GREENS[i % 3],
        })
        if (!far) island(b, i)
      },
      lat,
    )
    const at = roadSite(stage, s, lat)
    stage.land.cast(at.x, at.z, 3.6, 5, 0.3)
    if (i % 12 === 11) yield 'orchard'
  }
}

const bee = (b: Bag, x: number, y: number, z: number) => {
  b.kind = KIND.fabric
  ball(b, '#f2b51f', x, y, z, 0.05, 0.04, 6, 4)
  b.box(INK, x, y, z, 0.03, 0.09, 0.1)
  b.kind = KIND.plain
}

type Item = (b: Bag, z: number, i: number) => void
/** Things that stand at the free end of an island, all within half a metre. */
const ITEMS: readonly Item[] = [
  // Crates, one on the other, and a picking bag that leans on them.
  (b, z, i) => {
    const put = (y: number, turn: number, full: boolean) => {
      const from = b.pos.length
      const old = b.stamps.splice(0)
      crate(b, false, 0.72, full, i)
      b.rework(from, (v) => {
        const [c, s] = [Math.cos(turn), Math.sin(turn)]
        v.set(v.x * c + v.z * s, v.y + y, z + v.z * c - v.x * s)
      })
      b.stamps.unshift(...old)
    }
    put(0, 1.5, false)
    put(0.62, 1.7, true)
    bag(b, 0.3, z - 0.95, i)
  },
  // Two hives, white and blue, with those who live there.
  (b, z, i) => {
    for (const [k, y, c] of [
      [0, 0, '#f4efe0'],
      [1, 0, '#6fa9c9'],
    ] as const) {
      const at = z + (k - 0.5) * 0.95
      b.kind = KIND.wood
      b.box('#8a5a36', 0, 0.14, at, 0.7, 0.28, 0.7)
      for (let n = 0; n < 3 - k; n++) {
        b.box(c, 0, 0.44 + n * 0.32 + y, at, 0.62, 0.3, 0.62)
        b.box('#d9d2bf', 0, 0.44 + n * 0.32, at, 0.66, 0.05, 0.66)
        b.box(INK, 0, 0.36 + n * 0.32, at + 0.32, 0.34, 0.05, 0.02)
      }
      b.kind = KIND.metal
      b.box('#c9d0d2', 0, 0.62 + (2 - k) * 0.32, at, 0.74, 0.07, 0.74)
      b.kind = KIND.plain
    }
    for (let n = 0; n < 9; n++)
      bee(
        b,
        (hash(i + n) - 0.5) * 1.6,
        0.7 + hash(i + n * 3) * 1.3,
        z + (hash(i + n * 5) - 0.5) * 2.4,
      )
  },
  // A picker on a ladder. The bag at their side is almost full.
  (b, z, i) => {
    const e = Math.sign(z)
    b.kind = KIND.wood
    for (const x of [-0.3, 0.3])
      b.tube(
        '#e2b676',
        x * 1.4,
        0,
        z,
        0.06,
        x * 0.7,
        4.5,
        z - e * 1.5,
        0.045,
        6,
      )
    for (let k = 0; k < 9; k++) {
      const u = (k + 0.7) / 9.6
      b.tube(
        '#c98d52',
        -0.4 + u * 0.18,
        4.5 * u,
        z - e * 1.5 * u,
        0.03,
        0.4 - u * 0.18,
        4.5 * u,
        z - e * 1.5 * u,
        0.03,
        5,
      )
    }
    b.kind = KIND.plain
    folk(b, false, {
      y: 2.1,
      z: z - e * 0.45,
      seed: i * 1.3,
      turn: e > 0 ? 0 : Math.PI,
      hat: ['#e9cf8a', ORANGE, WHITE][i % 3],
      brim: 1,
      size: 1,
      pose: 'wave',
    })
    bag(b, 0.42, z + e * 0.6, i, 2.7)
  },
  // The standpipe of the ditch company: concrete, with an iron wheel.
  (b, z) => {
    b.kind = KIND.concrete
    b.tube('#d6d0c2', 0, -0.2, z, 0.44, 0, 1.75, z, 0.42, 16)
    b.tube('#c9c2b2', 0, 1.62, z, 0.5, 0, 1.8, z, 0.5, 16)
    b.kind = KIND.steel
    b.tube('#b8452f', 0, 1.8, z, 0.05, 0, 2.2, z, 0.05, 6)
    hoop(b, '#b8452f', 0, 2.2, z, 0.26, 0.04, 0.05, 16)
    for (const a of [0, Math.PI / 2])
      b.box('#b8452f', 0, 2.2, z, 0.5, 0.035, 0.035, { y: a })
    b.tube('#7d868c', 0, 0.4, z, 0.13, 0.62, 0.4, z, 0.13, 9)
    b.kind = KIND.gloss
    b.tube('#9fdbe6', 0.6, 0.4, z, 0.1, 0.82, 0.05, z, 0.16, 8)
    b.kind = KIND.plain
  },
  // A wheelbarrow that had enough for today.
  (b, z, i) => {
    b.kind = KIND.gloss
    const y = 0.62
    b.box('#2f7f5e', 0, y - 0.18, z, 0.62, 0.06, 0.95)
    for (const e of [-1, 1]) {
      b.box('#378f6b', e * 0.36, y, z, 0.05, 0.4, 1.1, { z: -e * 0.22 })
      b.box('#378f6b', 0, y, z + e * 0.54, 0.7, 0.4, 0.05, { x: e * 0.22 })
      b.kind = KIND.wood
      b.tube(
        '#c98d52',
        e * 0.24,
        0.36,
        z + 0.8,
        0.035,
        e * 0.32,
        0.72,
        z - 1.2,
        0.035,
        6,
      )
      b.tube(
        '#c98d52',
        e * 0.26,
        0.45,
        z - 0.3,
        0.03,
        e * 0.3,
        0,
        z - 0.4,
        0.03,
        5,
      )
      b.kind = KIND.gloss
    }
    b.kind = KIND.rubber
    b.tube(
      '#23262c',
      -0.05,
      0.24,
      z + 0.85,
      0.24,
      0.05,
      0.24,
      z + 0.85,
      0.24,
      14,
    )
    b.kind = KIND.plain
    heap(b, 0, z, 0.26, 0.42, 0.34, 0.13, i, y - 0.1)
  },
  // Someone who does nothing at all, on a blanket, in the shade.
  (b, z, i) => dog(b, z, i),
]

/** A canvas bag with a strap, full to the brim. */
function bag(b: Bag, x: number, z: number, i: number, y = 0) {
  b.kind = KIND.fabric
  b.tube('#cbb387', x, y, z, 0.2, x, y + 0.42, z, 0.25, 10)
  b.tube('#b39a6c', x, y + 0.36, z, 0.265, x, y + 0.44, z, 0.265, 10)
  pipe(
    b,
    '#8a6a42',
    [
      [x - 0.24, y + 0.4, z],
      [x - 0.12, y + 0.72, z + 0.05],
      [x + 0.12, y + 0.72, z + 0.05],
      [x + 0.24, y + 0.4, z],
    ],
    0.03,
    5,
  )
  b.kind = KIND.plain
  for (let k = 0; k < 5; k++)
    fruit(
      b,
      x + Math.cos(k * 1.26) * 0.12,
      y + 0.46 + (k === 4 ? 0.08 : 0),
      z + Math.sin(k * 1.26) * 0.12,
      0.1,
      i + k,
    )
}

/** An old farm dog asleep with its chin on its paws. */
function dog(b: Bag, z: number, i: number) {
  const coat = ['#c98a4a', '#6b4a36', '#e9dcc4'][i % 3]
  const pale = '#f6ead6'
  b.kind = KIND.fabric
  b.box('#c8412c', 0, 0.03, z, 1, 0.05, 1.7)
  for (const u of [-0.55, 0, 0.55])
    b.box(CREAM, 0, 0.035, z + u, 1.01, 0.05, 0.1)
  b.kind = KIND.carpet
  ball(b, coat, 0, 0.3, z + 0.28, 0.3, 0.25, 14, 9)
  ball(b, coat, 0.02, 0.29, z - 0.1, 0.27, 0.23, 14, 9)
  ball(b, pale, 0.02, 0.24, z - 0.24, 0.2, 0.18, 12, 8)
  // Head, muzzle, ears and nose.
  ball(b, coat, 0.03, 0.3, z - 0.5, 0.19, 0.17, 14, 9)
  ball(b, pale, 0.03, 0.22, z - 0.68, 0.11, 0.09, 12, 7)
  b.kind = KIND.gloss
  ball(b, INK, 0.03, 0.26, z - 0.78, 0.04, 0.035, 8, 6)
  b.kind = KIND.carpet
  for (const e of [-1, 1]) {
    b.tube(
      coat,
      0.03 + e * 0.15,
      0.42,
      z - 0.46,
      0.07,
      0.03 + e * 0.24,
      0.16,
      z - 0.5,
      0.05,
      7,
    )
    b.tube(
      pale,
      e * 0.13,
      0.08,
      z - 0.35,
      0.06,
      e * 0.14,
      0.08,
      z - 0.86,
      0.055,
      7,
    )
    b.tube(coat, e * 0.26, 0.1, z + 0.4, 0.09, e * 0.3, 0.08, z + 0.1, 0.06, 7)
    b.box(INK, 0.03 + e * 0.08, 0.35, z - 0.665, 0.08, 0.014, 0.02)
  }
  pipe(
    b,
    coat,
    [
      [0, 0.3, z + 0.54],
      [0.2, 0.12, z + 0.78],
      [0.42, 0.09, z + 0.66],
    ],
    0.045,
    6,
  )
  b.kind = KIND.gloss
  b.tube(
    '#2f86c9',
    -0.36,
    0.04,
    z - 1.05,
    0.17,
    -0.36,
    0.17,
    z - 1.05,
    0.14,
    12,
  )
  b.kind = KIND.plain
}

/** The strip round a trunk: 6 m long, and nobody can drive there. */
function island(b: Bag, i: number) {
  const e = -potEnd(i)
  // Wild flowers and tufts mark its edge.
  for (let k = 0; k < 10; k++) {
    const z = -2.9 + k * 0.64
    const x = (k % 2 ? 1 : -1) * (0.42 + hash(i + k * 3) * 0.3)
    b.stamp(k % 3 === i % 3 ? PLANTS.flowers : PLANTS.grass, {
      x,
      z: z + hash(i * 2 + k) * 0.3,
      size: k % 3 === i % 3 ? 0.62 : 0.5 + hash(k + i) * 0.35,
      turn: hash(k * 7 + i) * TAU,
    })
  }
  b.stamp(LITTER, { turn: i, size: 1.15 })
  for (const z of [-2.6, 2.6])
    b.stamp(LITTER, { x: hash(i + z) - 0.5, z, turn: i * 2 + z })
  const n = hash(i * 8.3)
  if (i % 9 === 4) ITEMS[2](b, e * 2, i)
  else if (i === 17 || i === 52) ITEMS[5](b, e * 1.9, i)
  else if (n < 0.36)
    b.stamp(GROWN.young, {
      z: e * 2.2,
      size: 0.95 + hash(i) * 0.3,
      turn: hash(i * 4) * TAU,
    })
  else if (n < 0.58) ITEMS[0](b, e * 1.7, i)
  else if (n < 0.72) ITEMS[1](b, e * 1.9, i)
  else if (n < 0.84) ITEMS[3](b, e * 1.9, i)
  else ITEMS[4](b, e * 1.9, i)
}

const RUT = ['#7b5231', '#72492a', '#855a37'] as const
const MEADOW = ['#7fae48', '#6fa03e', '#8ab550', '#769f42'] as const

type Along = (s: number) => number
/** Where grass grows between two rows, and how wheels went through it. */
export type Lane = {
  from: number
  to: number
  l: Along
  r: Along
  seed: number
  /** The middle between the wheels, and how much of their gauge fits. */
  mid: Along
  room: Along
}
export type Row = { from: number; to: number; at: Along; seed: number }

/** Every alley and every row of the field. */
export function plan(stage: Stage) {
  const edge = (s: number, side: number) => {
    const p = sampleAt(stage.track, s)
    return side < 0 ? -p.leftW + 0.4 : p.rightW - 0.4
  }
  const dry = (s: number) =>
    s > POND.s0 - 6 && s < POND.s1 + 6 ? POND.lat1 + 2 : -99
  const clip = (s: number, lat: number) =>
    Math.max(edge(s, -1), dry(s), Math.min(edge(s, 1), lat))
  const straight = (k: number) => () => (k + 0.5) * AISLE
  const slant = (k: number) => (s: number) =>
    k * 9.4 + ((s - 996) / 14 - 3) * 3.4
  const lanes: Lane[] = []
  const rows: Row[] = []
  for (const [a, z, many, at] of [
    [838, TRACTOR - 5, 4, straight],
    [TRACTOR + 5, 942, 4, straight],
    [987, 1086, 7, slant],
  ] as const)
    for (let k = -many; k <= many; k++) {
      const [row, next] = [at(k), at(k + 1)]
      // Each alley starts and ends where it likes.
      const from = a + hash(k * 3.1 + a) * 5
      const to = z + hash(k * 5.7 + z) * 5
      const l = (s: number) => clip(s, row(s) + 1.25)
      const r = (s: number) => clip(s, next(s) - 1.25)
      const seed = k * 9 + a
      const half = (from + to) / 2
      const room = (s: number) => Math.min(1, Math.max(0, r(s) - l(s)) / 4.4)
      const mid = (s: number) =>
        (l(s) + r(s)) / 2 + Math.sin(s * 0.13 + seed) * 0.35 * room(s)
      if (r(half) - l(half) > 0.8)
        lanes.push({ from, to, l, r, seed, mid, room })
      if (Math.abs(row(half)) < 25)
        rows.push({
          from: from - 1,
          to: to + 1,
          at: (s) => clip(s, row(s)),
          seed: Math.abs(k * 7),
        })
    }
  return { lanes, rows }
}

/** Ruts that carts cut into the yard, crossing one another. */
const CARTS = [
  [940, 992, -8.6, 2],
  [940, 992, 8.6, -7],
  [942, 990, 17, 14],
  [942, 990, -17, -15],
  [822, 852, 1, 0],
  [824, 852, 5, 8.6],
  [824, 852, -5, -8.6],
  [1082, 1128, 4, 1],
  [1082, 1124, -6, -3],
  [1082, 1124, 14, 5],
] as const

export type Rut = { from: number; to: number; at: Along; seed: number }
/** Each wheel that ever went across the open ground. */
export const RUTS: readonly Rut[] = CARTS.flatMap(([from, to, l0, l1], k) =>
  [-1, 1].map((e) => ({
    from,
    to,
    seed: k * 2 + e,
    at: (s: number) => {
      const u = (s - from) / (to - from)
      return (
        l0 +
        (l1 - l0) * u * u * (3 - 2 * u) +
        Math.sin(s * 0.21 + k) * 0.5 +
        e * 0.72
      )
    },
  })),
)

/** One alley: grass, a wheel track, weeds, a wheel track and grass again. */
export function alley(stage: Stage, { from, to, l, r, seed, mid, room }: Lane) {
  const wide = r((from + to) / 2) - l((from + to) / 2)
  // Nobody mows to a ruler: the ends are round, and grass grows in tongues.
  const cut = (s: number) => {
    const near = Math.min(1, (s - from) / 5, (to - s) / 5)
    return Math.sqrt(Math.max(0, 1 - (1 - near) ** 2))
  }
  const rag = (s: number, k: number) =>
    0.13 * Math.sin(s * 1.7 + seed + k * 2.3) +
    0.09 * Math.sin(s * 4.1 + seed * 3 + k) +
    0.1 * (hash(Math.round(s) + k * 31 + seed) - 0.5)
  const turf = (
    a: (s: number) => number,
    z: (s: number) => number,
    k: number,
    kind: number = KIND.leaf,
  ) =>
    sweep(
      stage,
      from,
      to,
      (s) => {
        const [p, q] = [a(s) + rag(s, k), z(s) + rag(s, k + 1)]
        const m = mid(s)
        const c = cut(s)
        return [0, 0.12, 0.5, 0.88, 1].map(
          (u) =>
            [
              m + (Math.max(p, Math.min(q, p + (q - p) * u)) - m) * c,
              u === 0 || u === 1 ? 0.02 : 0.075,
            ] as const,
        )
      },
      (s, i) => MEADOW[Math.floor(hash(Math.floor(s / 5) + i + k * 7) * 4)],
      { step: 2, long: 8, kind },
    )
  if (wide < 3) return turf(l, r, 0)
  turf(l, (s) => mid(s) - 1.15 * room(s), 0)
  turf(
    (s) => mid(s) - 0.42 * room(s),
    (s) => mid(s) + 0.42 * room(s),
    2,
  )
  turf((s) => mid(s) + 1.15 * room(s), r, 4)
  for (const e of [-1, 1]) {
    // Two wheels wide, worn deep where many have been.
    sweep(
      stage,
      from - 3,
      to + 3,
      (s) => {
        const m = mid(s) + e * 0.78 * room(s)
        const w =
          0.42 *
          room(s) *
          Math.max(0, Math.min(1, (s - from + 3) / 4, (to + 3 - s) / 4))
        return [-1, -0.45, 0.45, 1].map(
          (u, k) =>
            [m + u * w + rag(s, k + e) * 0.4, k % 3 ? 0.022 : 0.034] as const,
        )
      },
      (s, k) =>
        k === 1
          ? pickOf(['#6a4326', '#73492b', '#643d22'], s + e)
          : pickOf(RUT, s * 1.3 + k),
      { step: 1, long: 8, kind: KIND.dirt },
    )
    // Rain and sprinklers left water in them.
    for (let s = from + 6, n = 0; s < to - 5; s += 9 + hash(s) * 9, n++)
      if (hash(s * 3 + e + seed) > 0.45)
        blotch(
          stage,
          s,
          mid(s) + e * 0.78,
          0.9 + hash(s) * 1.2,
          s,
          (edge) => (edge ? '#6d563c' : '#5f7f8f'),
          { kind: KIND.gloss, wide: 0.24, up: 0.04, near: true },
        )
  }
  for (let s = from + 3; s < to; s += 5.5) {
    const at = roadSite(stage, s, mid(s) + (hash(s + seed) - 0.5) * 5, 0.05)
    stage.close(at, (b) => b.stamp(LITTER, { turn: s, size: 1.1 }))
  }
}

/** A bed of earth with a furrow on each side. In one of them runs water. */
export function bed(stage: Stage, { from, to, at: row, seed }: Row) {
  const EARTH = ['#a5713f', '#99673a', '#b07b47', '#935f35'] as const
  const end = (s: number) =>
    Math.sqrt(
      Math.max(0, Math.min(1, 0.05 + (s - from) / 4, 0.05 + (to - s) / 4)),
    )
  sweep(
    stage,
    from,
    to,
    (s) =>
      (
        [
          [-1.3, 0.02],
          [-1.12, 0.13],
          [-0.95, 0.03],
          [-0.72, 0.03],
          [-0.55, 0.15],
          [0.55, 0.15],
          [0.72, 0.03],
          [0.95, 0.03],
          [1.12, 0.13],
          [1.3, 0.02],
        ] as const
      ).map(
        ([o, up]) =>
          [
            row(s) + (o + 0.04 * Math.sin(s * 2.1 + o * 5 + seed)) * end(s),
            up,
          ] as const,
      ),
    (s, i) =>
      i === 2 || i === 6
        ? pickOf(['#6f4a2b', '#774f2e'], s + i)
        : pickOf(EARTH, Math.floor(s / 2) + i * 7 + seed),
    { step: 2, long: 8, kind: KIND.dirt },
  )
  const wet = seed % 2 ? -0.835 : 0.835
  sweep(
    stage,
    from + 2,
    to - 2,
    (s) => {
      const w = Math.max(
        0.015,
        0.1 +
          0.05 * Math.sin(s * 1.3 + seed) +
          0.05 * Math.sin(s * 0.47 + seed),
      )
      return [
        [row(s) + wet - w, 0.055],
        [row(s) + wet + w, 0.055],
      ]
    },
    (s) => pickOf(['#3f6a72', '#365d66', '#4a7880'], s),
    { step: 1, long: 8, kind: KIND.gloss },
  )
  // The pipe that brings it, black and never quite straight.
  sweep(
    stage,
    from + 1,
    to - 1,
    (s) => {
      const m = row(s) - wet * 0.72 + Math.sin(s * 0.7 + seed) * 0.05
      return [
        [m - 0.03, 0.14],
        [m, 0.2],
        [m + 0.03, 0.14],
      ]
    },
    () => '#54483f',
    { step: 2, near: true, kind: KIND.rubber },
  )
}

/** The yard: the first tree of the valley in the middle of it, and life. */
export function* farmyard(stage: Stage) {
  const { s, lat } = FIRST_TREE
  across(
    stage,
    s,
    (b, far) => {
      b.stamp(FIRST, { turn: 0.6, hues: GREENS[2] })
      // Roots, and a bench all the way round.
      b.kind = KIND.bark
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU + 0.3
        b.tube(
          '#8a6a4a',
          Math.cos(a) * 0.7,
          0.9,
          Math.sin(a) * 0.7,
          0.34,
          Math.cos(a) * 1.9,
          -0.1,
          Math.sin(a) * 2.3,
          0.12,
          far ? 4 : 7,
          false,
        )
      }
      if (far) return
      b.kind = KIND.wood
      for (let k = 0; k < 12; k++) {
        const a = ((k + 0.5) / 12) * TAU
        const [x, z] = [Math.cos(a) * 1.35, Math.sin(a) * 1.75]
        b.box(TIMBER[k % 4], x, 0.62, z, 0.62, 0.08, 0.86, { y: -a })
        b.box('#8a5a36', x, 0.3, z, 0.1, 0.6, 0.1)
      }
      b.kind = KIND.plain
      // Lanterns hang from her branches, high above everybody.
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * TAU + 0.5
        const [x, z] = [Math.cos(a) * 4.6, Math.sin(a) * 4.6]
        const y = 5.6 + (k % 3) * 0.4
        b.box(INK, x, y + 0.9, z, 0.02, 1.4, 0.02)
        b.glow = 0.5
        b.kind = KIND.fabric
        ball(
          b,
          [ORANGE, '#ffd45a', '#ff6a5a'][k % 3],
          x,
          y,
          z,
          0.3,
          0.26,
          12,
          8,
        )
        b.glow = 0
        b.kind = KIND.plain
        b.tube(INK, x, y + 0.24, z, 0.1, x, y + 0.3, z, 0.1, 8)
      }
    },
    lat,
  )
  stage.lamp(roadSite(stage, s, lat), '#ffb868', 15, 1.4, 5)
  const at = roadSite(stage, s, lat)
  stage.land.cast(at.x, at.z, 8, 8, 0.35)
  stage.letter(
    { ...roadSite(stage, s - 3.2, lat) },
    'THE FIRST TREE',
    2.5,
    0,
    3.4,
    0.7,
    { back: '#fff3dc', edge: '#d8632a', ink: '#d8632a', slim: true },
  )
  yield 'first tree'
  // Grass where carts seldom go, in islands with ragged shores.
  const spots = [
    [951, -12, 5],
    [955, 2, 4.4],
    [953, 19, 5.4],
    [966, 10, 4.6],
    [964, -10, 4],
    [976, -11, 5],
    [977, 8.5, 5.2],
    [985, -3, 4.2],
    [971, 21, 5],
    [972, -21, 5],
    [987, 19, 4.5],
    [988, -17, 4.6],
    [956, -6.5, 4],
    [969, -5.5, 3.4],
    [983, 6, 4.6],
    [990, -9, 4.6],
    [992, 1.5, 3.6],
    [961, 3, 3.2],
    [946, -3, 3.4],
    // Where the grove begins, and where it ends.
    [846, 0.6, 3.4],
    [838, -8, 5],
    [840, 12, 5.4],
    [846, -14, 5],
    [848, 20, 4],
    [832, 8, 3],
    [1092, 9, 5],
    [1095, -3, 5.4],
    [1104, 5, 5],
    [1101, -11, 4],
    [1113, -3, 3.6],
    [1112, 7, 3.4],
  ]
  for (const [i, [q, x, r]] of spots.entries()) {
    blotch(stage, q, x, r, i * 2.7, (_, k) => MEADOW[Math.floor(hash(k) * 4)], {
      kind: KIND.leaf,
      wide: 0.86,
      up: 0.035,
      step: 0.6,
    })
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7 + i
      const spot = roadSite(
        stage,
        q + Math.cos(a) * r * 0.8,
        x + Math.sin(a) * r * 0.6,
        0.04,
      )
      stage.close(spot, (b) => {
        b.stamp(k % 2 ? LITTER : PLANTS.flowers, {
          turn: a,
          size: k % 2 ? 1.2 : 0.8,
        })
      })
    }
    if (i % 5 === 4) yield 'yard'
  }
  for (const { from, to, at, seed } of RUTS)
    sweep(
      stage,
      from,
      to,
      (q) => {
        const m = at(q)
        const w =
          (0.2 + 0.05 * Math.sin(q * 1.9 + seed)) *
          Math.max(0, Math.min(1, (q - from) / 4, (to - q) / 4))
        return [
          [m - w * 1.5, 0.045],
          [m - w, 0.032],
          [m + w, 0.032],
          [m + w * 1.5, 0.045],
        ]
      },
      (q, n) =>
        n === 1
          ? pickOf(['#7a5231', '#805735', '#714a2b'], q)
          : pickOf(['#c1945c', '#b88a53'], q + n),
      { step: 1, long: 8, kind: KIND.dirt },
    )
  yield 'ruts'
  // What the First Tree lets fall lies all round her.
  for (let k = 0; k < 16; k++) {
    const a = k * 2.399963
    const r = 3 + 6.4 * Math.sqrt((k + 0.5) / 16)
    stage.close(
      roadSite(stage, s + Math.sin(a) * r, lat + Math.cos(a) * r, 0.04),
      (b) =>
        b.stamp(k % 4 === 3 ? PLANTS.flowers : LITTER, {
          turn: a,
          size: k % 4 === 3 ? 0.75 : 1.5,
        }),
    )
  }
  for (const [q, x, r] of [
    [947, 6, 1.7],
    [960, -3.5, 2.2],
    [969, 15.5, 2.4],
    [981, -8, 2],
    [990, 7, 1.8],
    [1089, 2.5, 1.9],
    [1107, -1, 1.6],
    [836, -1.6, 1.5],
  ])
    blotch(stage, q, x, r, q, (edge) => (edge ? '#7b5f41' : '#6f93a3'), {
      kind: KIND.gloss,
      wide: 0.7,
      up: 0.05,
    })
  // Straw that fell off a cart, all over the place.
  for (const [q, x, r] of [
    [949, -7, 2.2],
    [959, -14, 2.6],
    [963, 6, 2],
    [971, 11, 2.4],
    [981, 3.4, 1.9],
    [986, -13, 2.4],
    [1090, -9, 2],
    [1097, 2, 2.2],
  ])
    blotch(
      stage,
      q,
      x,
      r,
      q * 1.3,
      (_, k) => pickOf(['#d9b45c', '#cda64e', '#e3c06c'], k),
      { kind: KIND.straw, wide: 0.7, up: 0.042 },
    )
  // Lanterns on the lines light the yard at night.
  for (const [q, x] of [
    [951, -13],
    [951, 9],
    [987, -11],
    [987, 12],
  ])
    stage.lamp(roadSite(stage, q, x), '#ffbe74', 13, 1.3, 6)
  // Hens that own the place, along the fence.
  for (let i = 0; i < 9; i++) {
    const e = i % 2 ? 1 : -1
    const spot = roadSite(stage, 948 + i * 4.7, e * (23.4 + hash(i) * 1.4))
    stage.close(spot, (b) => hen(b, i), 1, hash(i * 3) * TAU)
  }
  // Lamps on a line from the barn to the garden club, over all of it.
  for (const [q, hang] of [
    [951, 9.2],
    [987, 9.2],
  ])
    across(stage, q, (b, far, p) => {
      const [l, r] = [-p.leftW - 1, p.rightW + 1]
      b.kind = KIND.wood
      for (const x of [l, r])
        b.tube('#8a5a36', x, -0.5, 0, 0.17, x, hang + 0.3, 0, 0.13, far ? 4 : 8)
      const n = far ? 8 : 22
      const at = (u: number) =>
        [l + (r - l) * u, hang - 2.2 * 4 * u * (1 - u), 0] as const
      b.kind = KIND.plain
      pipe(
        b,
        '#3a3440',
        Array.from({ length: n + 1 }, (_, k) => at(k / n)),
        0.025,
        3,
      )
      for (let k = 1; k < 22; k++) {
        const [x, y] = at(k / 22)
        if (k % 2) {
          b.glow = 0.5
          ball(
            b,
            k % 4 === 1 ? '#ffb54a' : '#fff0c0',
            x,
            y - 0.18,
            0,
            0.12,
            0.15,
            far ? 4 : 9,
            far ? 3 : 7,
          )
          b.glow = 0
        } else if (!far) {
          b.kind = KIND.fabric
          const c = [ORANGE, CREAM, '#5fae8a', RED][(k >> 1) % 4]
          b.box(c, x, y - 0.32, 0, 0.62, 0.55, 0.02, { z: 0.06 * (k % 3) })
          b.kind = KIND.plain
        }
      }
    })
}

function hen(b: Bag, i: number) {
  const c = ['#c8763a', '#f4ead8', '#6b4a3a'][i % 3]
  b.kind = KIND.carpet
  ball(b, c, 0, 0.34, 0, 0.2, 0.18, 12, 8)
  ball(b, c, 0, 0.4, -0.16, 0.12, 0.17, 10, 7)
  ball(b, c, 0, 0.58, 0.16, 0.1, 0.1, 10, 7)
  b.tube(c, 0, 0.36, 0.1, 0.13, 0, 0.56, 0.16, 0.08, 9)
  b.kind = KIND.gloss
  b.box(RED, 0, 0.7, 0.15, 0.03, 0.09, 0.14)
  b.tube('#f2a51f', 0, 0.57, 0.24, 0.035, 0, 0.55, 0.33, 0.005, 6)
  for (const e of [-1, 1]) {
    ball(b, INK, e * 0.08, 0.6, 0.2, 0.016, undefined, 6, 4)
    b.box('#f2a51f', e * 0.07, 0.1, 0, 0.025, 0.2, 0.025)
  }
  b.kind = KIND.plain
}
