import { jojoSit } from '../../jojo'
import { reach } from '../../land'
import { hash, ink } from '../../mesh'
import { person } from '../../people'
import { shrub } from '../../plants'
import { lathe } from '../../shapes'
import type { Stage } from '../../stage'
import { car } from '../../town'
import { CORAL, CREAM, MAT, some, spot, TURQ } from './kit'
import { booth } from './pike'
import { pour } from './pour'
import { bench, globes } from './street'

/**
 * The park that the coaster runs round: a walk with stalls and hedges, beds of
 * flowers, somebody cut out of a bush, and a car park for all who came.
 */

type Way = readonly (readonly [x: number, n: number])[]

/** The walk, once round. */
const WALK: Way = [
  [15, 107],
  [30, 117],
  [47, 119],
  [64, 114],
  [82, 116],
  [101, 124],
  [106, 134],
  [96, 143],
  [78, 144],
  [60, 141],
  [42, 139],
  [25, 131],
  [15, 119],
]
/** A round place in its middle. */
const HUB = { x: 66, n: 128, r: 7.5 }
const LOT = { x0: 157, x1: 207, n0: 88, n1: 146 }

/** Is this place on the car park, or within so many metres of it? */
export const inLot = (x: number, n: number, m = 0) =>
  x > LOT.x0 - m && x < LOT.x1 + m && n > LOT.n0 - m && n < LOT.n1 + m

const smooth = (way: Way, closed: boolean, step: number): Way => {
  const at = (i: number) =>
    way[
      closed
        ? (i + way.length) % way.length
        : Math.max(0, Math.min(way.length - 1, i))
    ]
  const out: [number, number][] = []
  const many = closed ? way.length : way.length - 1
  for (let i = 0; i < many; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const long = Math.hypot(c[0] - b[0], c[1] - b[1])
    const n = Math.max(1, Math.round(long / step))
    for (let k = 0; k < n; k++) {
      const t = k / n
      const mix = (j: 0 | 1) =>
        0.5 *
        (2 * b[j] +
          (c[j] - a[j]) * t +
          (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
      out.push([mix(0), mix(1)])
    }
  }
  out.push(closed ? out[0] : [...way[way.length - 1]])
  return out
}

const PATH = smooth(WALK, true, 2.4)

/** No tree may stand on the walk, on the round place or on the car park. */
export const taken = (x: number, n: number) =>
  inLot(x, n, 4) ||
  Math.hypot(x - HUB.x, n - HUB.n) < HUB.r + 4 ||
  PATH.some(([a, b]) => Math.hypot(x - a, n - b) < 5)

/**
 * Height for something flat. The ground is drawn in large triangles, so between
 * two of its corners it can stand above what it should be.
 */
const flat = (stage: Stage, x: number, n: number) => {
  let y = stage.land.height(x, -n)
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4
    const d = k % 2 ? 9 : 5
    const h = stage.land.height(x + Math.cos(a) * d, -n - Math.sin(a) * d)
    y = Math.max(y, h)
  }
  return y
}

/** Room for something so high: it may not stand through the coaster. */
const room = (stage: Stage, x: number, n: number, high: number) => {
  const { p, d, side } = stage.land.nearest(x, -n)
  const low = p.y - Math.abs(p.ny) * reach(p, side)
  return d > 1.4 || low > stage.land.height(x, -n) + high + 1.2
}

/** A flat strip along a line on the ground. An empty colour leaves a gap. */
export function ribbon(
  stage: Stage,
  way: Way,
  wide: number,
  tones: readonly string[],
  kind: number,
  up: number,
) {
  const side = way.map(([x, n], i) => {
    const a = way[Math.max(0, i - 1)]
    const b = way[Math.min(way.length - 1, i + 1)]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [rx, rn] = [(b[1] - a[1]) / long, -(b[0] - a[0]) / long]
    return [-1, 1].map((k) => {
      const px = x + (rx * k * wide) / 2
      const pn = n + (rn * k * wide) / 2
      return [px, flat(stage, px, pn) + up, -pn] as const
    })
  })
  for (let i = 0; i + 1 < way.length; i++) {
    const c = tones[i % tones.length]
    if (!c) continue
    const [x, n] = way[i]
    const { s } = stage.land.nearest(x, -n).p
    for (const b of stage.plot.at(s)) {
      const v = (p: readonly [number, number, number]) =>
        b.vert(p[0], p[1], p[2], ink(c))
      b.kind = kind
      const [l0, r0] = side[i]
      const [l1, r1] = side[i + 1]
      b.quad(v(l0), v(r0), v(l1), v(r1))
      b.kind = MAT.plain
    }
  }
}

const FLOWERS: [string, string][] = [
  ['#b8345f', '#ff9ac0'],
  ['#c98a1f', '#ffe27a'],
  ['#6a4ab0', '#c8b0ff'],
  ['#c4452f', '#ffb09a'],
]

const OFFERS = [
  'POPCORN. JOJO SHARES NOTHING',
  'HOOK A DUCK',
  'LEMONADE',
  "DAD'S LAP TIMES: FICTION",
  'PET A CAT 5 CENTS',
  'HOLD MY CHURRO',
  'TIN CAN ALLEY',
  'LOST HATS',
]

export function* midway(stage: Stage) {
  // The walk: setts between kerbs.
  const closed = [...PATH, PATH[1]]
  ribbon(stage, closed, 6.4, ['#efe6d6', '#e6dccb'], MAT.concrete, 0.07)
  ribbon(stage, closed, 5.6, ['#d9a58a', '#cf9b80', '#e0ae94'], MAT.brick, 0.13)
  const spokes: Way[] = [
    [
      [64, 114],
      [66, 128],
      [62, 141],
    ],
    [
      [30, 117],
      [48, 126],
      [66, 128],
      [88, 129],
      [104, 128],
    ],
    // From the street, and to the car park.
    [
      [13, 88],
      [14, 98],
      [15, 107],
    ],
  ]
  for (const way of spokes) {
    const fine = smooth(way, false, 2.4)
    ribbon(stage, fine, 4, ['#efe6d6', '#e6dccb'], MAT.concrete, 0.05)
    ribbon(stage, fine, 3.4, ['#d9a58a', '#cf9b80', '#e0ae94'], MAT.brick, 0.1)
  }
  yield 'walk'

  // Hedges on both sides, with gaps, and flowers at their feet.
  for (let i = 0; i < PATH.length - 1; i++) {
    const [x, n] = PATH[i]
    const [a, b] = PATH[i + 1]
    const long = Math.hypot(a - x, b - n) || 1
    const [rx, rn] = [(b - n) / long, -(a - x) / long]
    for (const side of [-1, 1]) {
      if (Math.floor(i / 5 + (side > 0 ? 0.5 : 0)) % 3 === 2) continue
      for (const k of [0, 0.5]) {
        const lat = side * 4.4
        const [px, pn] = [
          x + (a - x) * k + rx * lat,
          n + (b - n) * k + rn * lat,
        ]
        if (Math.hypot(px - 47, pn - 106) < 8.5) continue
        if (!room(stage, px, pn, 2)) continue
        const at = spot(stage, px, pn)
        const seed = i * 4 + side + k * 2
        stage.close(at, (bag) => shrub(bag, 1.75, 1.15, seed))
        if (i % 2) continue
        const bed = spot(stage, px + rx * side, pn + rn * side)
        stage.close(bed, (bag) =>
          shrub(bag, 1, 0.5, seed + 9, FLOWERS[Math.floor(i / 8) % 4]),
        )
      }
    }
  }
  yield 'hedges'

  // In the middle somebody has cut a bush into the right shape.
  const hub = spot(stage, HUB.x, HUB.n, {
    face: 330,
    y: flat(stage, HUB.x, HUB.n) + 0.06,
  })
  stage.stand(hub, (b, far) => {
    b.kind = MAT.brick
    lathe(
      b,
      (j) => (j < 1 ? '#efe6d6' : '#d9a58a'),
      0,
      0,
      0,
      [
        [HUB.r, 0],
        [HUB.r, 0.14],
        [HUB.r - 0.5, 0.16],
        [0, 0.16],
      ],
      far ? 16 : 48,
    )
    b.kind = MAT.concrete
    lathe(
      b,
      CREAM,
      0,
      0,
      0,
      [
        [3.9, 0.1],
        [3.9, 0.8],
        [3.5, 0.9],
        [3.4, 0.7],
        [0, 0.8],
      ],
      far ? 12 : 40,
    )
    b.kind = MAT.plain
  })
  stage.plot.at(hub.s).forEach((b, far) =>
    pour(b, () => jojoSit(true), !!far, {
      x: hub.x,
      y: hub.y + 0.7,
      z: hub.z,
      turn: hub.yaw,
      size: 3,
      metal: '#5d9a3e',
      stuff: MAT.leaf,
    }),
  )
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2
    const at = spot(stage, HUB.x + Math.cos(a) * 3, HUB.n + Math.sin(a) * 3)
    stage.close({ ...at, y: at.y + 0.7 }, (b) =>
      shrub(b, 0.95, 0.6, i, FLOWERS[i % 4]),
    )
  }
  stage.land.cast(hub.x, hub.z, 5, 5, 0.35)
  stage.lamp(hub, '#ffd08a', 16, 1.4, 5)
  stage.letter(hub, 'PLEASE DO NOT WATER THE CAT', 4.4, 0.62, 0.5, 4, {
    back: '#1f7a44',
    edge: '#fff4dc',
    ink: '#fff4dc',
    slim: true,
  })
  yield 'topiary'

  // Stalls that look onto the walk, benches and lamps between them.
  for (const [i, k] of [3, 12, 24, 33, 42, 50, 60, 70, 78].entries()) {
    const j = k % (PATH.length - 1)
    const [x, n] = PATH[j]
    const [a, b] = PATH[j + 1]
    const long = Math.hypot(a - x, b - n) || 1
    // Away from the middle.
    const [ox, on] = [-(b - n) / long, (a - x) / long]
    const out = (ox * (x - HUB.x) + on * (n - HUB.n) > 0 ? 1 : -1) * 6.6
    const [px, pn] = [x + ox * out, n + on * out]
    if (Math.hypot(px - 47, pn - 106) < 11) continue
    const face = (Math.atan2(x - px, n - pn) * 180) / Math.PI
    const at = spot(stage, px, pn, { face })
    if (stage.land.nearest(px, -pn).d < 5) continue
    if (!room(stage, px, pn, 6)) continue
    stage.stand(at, (bag, far) => booth(bag, far, i + 20))
    stage.letter(at, OFFERS[i % OFFERS.length], 4.5, 1.4, 5.2, 0.98, {
      back: '#26304d',
      edge: '#ffd66b',
      ink: '#fff4dc',
      lit: true,
      slim: true,
    })
    stage.land.cast(at.x, at.z, 3, 3, 0.3)
    stage.close(at, (bag) => {
      for (let q = 0; q < 3; q++)
        person(bag, i * 7 + q * 3, {
          x: q * 0.9 - 0.8,
          z: 2.9 + q * 0.5,
          turn: Math.PI,
        })
    })
  }
  yield 'stalls'
  for (let i = 4; i < PATH.length - 1; i += 9) {
    const [x, n] = PATH[i]
    const [ox, on] = [x - HUB.x, n - HUB.n]
    const long = Math.hypot(ox, on)
    const at = (d: number) =>
      spot(stage, x - (ox / long) * d, n - (on / long) * d, {
        face: (Math.atan2(ox, on) * 180) / Math.PI,
      })
    stage.stand(at(2.4), globes)
    if (i % 2) stage.lamp(at(2.4), '#ffc877', 11, 0.9, 4.6)
    stage.close(at(3), (b) => {
      bench(b, some([CORAL, TURQ, '#c68b54'], i))
      if (i % 3) person(b, i * 11, { x: 0.3, y: 0.05, sits: true })
    })
  }
  yield 'benches'
  yield* lot(stage)
}

const PAINTS = [
  '#d8443c',
  '#2f7fd0',
  '#f2efe6',
  '#2fa79a',
  '#ffb53a',
  '#3a3f4f',
  '#ff8fb8',
  '#7bc96a',
]
const LOOKS = ['sedan', 'fifties', 'pickup'] as const

/** Everybody came by car. */
function* lot(stage: Stage) {
  const { x0, x1, n0, n1 } = LOT
  const mid = (x0 + x1) / 2
  const line = (x: number): Way =>
    Array.from({ length: 12 }, (_, i) => [x, n0 + ((n1 - n0) * i) / 11])
  for (let x = x0 + 5; x < x1; x += 10)
    ribbon(
      stage,
      line(x),
      10.06,
      ['#59616f', '#555d6b', '#5d6573'],
      MAT.road,
      0.3,
    )
  for (const x of [x0 - 0.4, x1 + 0.4])
    ribbon(stage, line(x), 1.2, ['#d9d2c6'], MAT.concrete, 0.42)
  yield 'car park'
  let k = 0
  for (const x of [x0 + 5, mid - 4.4, mid + 4.4, x1 - 5])
    for (let n = n0 + 4; n < n1 - 2; n += 3.4) {
      k++
      const y = flat(stage, x, n)
      const { s } = stage.land.nearest(x, -n).p
      const [near, far] = stage.plot.at(s)
      for (const b of [near, far])
        b.box('#f4efe2', x, y + 0.34, -(n - 1.7), 5.2, 0.03, 0.14)
      if (hash(k * 2.7) < 0.2) continue
      near.place(x, y + 0.34, -n, (x < mid ? 1 : -1) * (Math.PI / 2))
      car(near, false, some(PAINTS, k * 1.9), LOOKS[k % 3])
      near.home()
    }
  yield 'parked cars'
  const at = spot(stage, x0 - 3, (n0 + n1) / 2, { face: 270 })
  stage.stand(at, (b, far) => {
    b.kind = MAT.metal
    for (const x of [-3, 3])
      b.tube('#2b3145', x, 0, 0, 0.12, x, 5.4, 0, 0.12, far ? 5 : 12)
    b.kind = MAT.plain
  })
  stage.letter(at, 'PARK HERE. JOJO HAS THE SUNNY SPACES.', 8, 1.5, 4.8, 0.14, {
    back: '#2f6fe0',
    edge: '#ffffff',
    ink: '#ffffff',
    slim: true,
  })
  for (const [x, n] of [
    [mid, n0 + 14],
    [mid, n1 - 14],
  ]) {
    const post = spot(stage, x, n)
    stage.stand(post, globes)
    stage.lamp(post, '#ffc877', 20, 1.2, 5)
  }
  yield 'car park signs'
}
