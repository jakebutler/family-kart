// The road round the bases: raked clay, chalk, bags, a cage and the home team.
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import { patch, prop, trail } from './draw'
import { strokes, width } from './letters'
import { CHALK, GOLD, INK, NAVY, RED, ROYAL } from './palette'
import { baseball } from './park'
import { fanLooks, person } from './people'

const R = ROSEMARY
const { sin, cos, PI } = Math
const PALE = '#e09a66'
const DARK = '#b25f33'

/** Words in chalk that a driver reads as they come. */
export function chalkWords(
  stage: Stage,
  text: string,
  s: number,
  lat: number,
  size: number,
  color = CHALK,
  long = 3,
) {
  const w = width(text) * size
  // The far edge of the letters is their top.
  strokes(text, (col, row, run) => {
    const near = s + (4 - row) * size * long
    patch(
      stage,
      near,
      near + size * long * 0.96,
      lat - w / 2 + col * size,
      lat - w / 2 + (col + run) * size,
      color,
      { lift: 0.05, far: false },
    )
  })
}

function rakes(stage: Stage) {
  const [a, z] = [424, 604]
  // The mat swings from side to side and leaves a braid.
  for (const k of [0, 1, 2]) {
    const lat = (s: number) => 5.4 * sin(s / 9 + (k * PI * 2) / 3)
    for (const [d, c] of [
      [-0.9, PALE],
      [-0.3, DARK],
      [0.3, PALE],
    ] as const)
      trail(stage, a, z, (s) => lat(s) + d, 0.42, c, { step: 2 })
  }
}

/** Bags as large as beds are painted where they belong. */
function bags(stage: Stage) {
  for (const [s, name] of [
    [R.first, '1'],
    [R.second, '2'],
    [R.third, '3'],
  ] as const) {
    patch(stage, s - 5, s + 5, -3.4, 3.4, ROYAL, { lift: 0.045 })
    patch(stage, s - 4.4, s + 4.4, -2.9, 2.9, CHALK, { lift: 0.06 })
    strokes(name, (col, row, run) => {
      const near = s - 3.7 + (4 - row) * 1.48
      patch(
        stage,
        near,
        near + 1.46,
        col * 0.8 - 2,
        (col + run) * 0.8 - 2,
        RED,
        {
          lift: 0.075,
          far: false,
        },
      )
    })
    // Chalk lanes lead in and out.
    for (const lat of [-6.4, 6.4])
      patch(stage, s - 17, s - 7, lat - 0.16, lat + 0.16, CHALK, { lift: 0.05 })
  }
  chalkWords(stage, 'RUN!', 452.5, 0, 0.6)
  chalkWords(stage, 'SAFE!', 552, 0, 0.56)
  chalkWords(stage, 'GO!', 585, 5.2, 0.6, GOLD)
}

/** The batting cage. Nets hang between hoops, over the road. */
function cage(stage: Stage) {
  const [a, z] = [464, 488]
  for (let s = a; s <= z; s += 6) {
    const p = stage.sample(s)
    const [l, r] = [-(reach(p, -1) + 0.9), reach(p, 1) + 0.9]
    const q = stage.sample(s + 6)
    const at = stage.onRoad(s)
    const next = stage.onRoad(s + 6)
    prop(stage, s, at.x, at.y, at.z, at.yaw, (b, far) => {
      const n = far ? 4 : 8
      b.kind = KIND.gloss
      const c = ((s - a) / 6) % 2 ? GOLD : ROYAL
      for (const x of [l, r]) {
        b.tube(c, x, -0.6, 0, 0.26, x, 8.4, 0, 0.22, n)
        // Padding, for those who drive like their father.
        b.tube(RED, x, 0, 0, 0.6, x, 2.6, 0, 0.6, n)
        b.tube(CHALK, x, 1.1, 0, 0.62, x, 1.5, 0, 0.62, n, false)
      }
      b.tube(c, l, 8.4, 0, 0.22, 0, 9.6, 0, 0.22, n)
      b.tube(c, 0, 9.6, 0, 0.22, r, 8.4, 0, 0.22, n)
      b.kind = KIND.plain
    })
    if (s === z) break
    // The net, in the frame of the world.
    const [near] = stage.plot.at(s)
    const point = (o: typeof at, u: number, w: [number, number]) => {
      // From the left foot over the top to the right foot.
      const up =
        u < 0.3
          ? 2.6 + (u / 0.3) * 5.8
          : u > 0.7
            ? 2.6 + ((1 - u) / 0.3) * 5.8
            : 8.4 + 1.2 * (1 - Math.abs(u - 0.5) / 0.2)
      const lat =
        u < 0.3
          ? w[0]
          : u > 0.7
            ? w[1]
            : w[0] + ((w[1] - w[0]) * (u - 0.3)) / 0.4
      return [o.x + cos(o.yaw) * lat, o.y + up, o.z + sin(o.yaw) * lat] as const
    }
    const here: [number, number] = [l, r]
    const there: [number, number] = [-(reach(q, -1) + 0.9), reach(q, 1) + 0.9]
    for (let i = 0; i <= 18; i++) {
      const u = i / 18
      near.tube(
        '#f2f6fa',
        ...point(at, u, here),
        0.045,
        ...point(next, u, there),
        0.045,
        3,
        false,
      )
    }
    for (const f of [0.25, 0.5, 0.75]) {
      const m = stage.onRoad(s + 6 * f)
      const w: [number, number] = [
        l + (there[0] - l) * f,
        r + (there[1] - r) * f,
      ]
      for (let i = 0; i < 18; i++)
        near.tube(
          '#f2f6fa',
          ...point(m, i / 18, w),
          0.045,
          ...point(m, (i + 1) / 18, w),
          0.045,
          3,
          false,
        )
    }
  }
}

/** Twice as large as life, with a glove to match. */
function fielder(b: Bag, far: boolean, k: number) {
  b.cheer = 0.25
  b.phase = hash(k)
  person(b, far, {
    ...fanLooks(k),
    shirt: k % 2 ? ROYAL : GOLD,
    trim: k % 2 ? GOLD : ROYAL,
    legs: CHALK,
    style: 'cap',
    arms: k % 3 ? [2.6, 0.6] : [1.4, 2.7],
  })
  // The glove.
  ball(
    b,
    '#8a4f26',
    k % 3 ? 0.62 : -0.62,
    k % 3 ? 1.72 : 1.8,
    0.14,
    0.24,
    0.27,
    far ? 5 : 9,
    5,
  )
  b.cheer = b.phase = 0
}

function team(stage: Stage) {
  for (const [s, lat, k] of [
    [434, -13.6, 1],
    [456, -13, 2],
    [470, -15, 3],
    [494, -17.6, 4],
    [536, -14, 5],
    [552, -13, 6],
    [588, -12.6, 7],
  ])
    stage.stand(stage.site(s, lat), (b, far) => fielder(b, far, k), 2.1)
  // Buckets of balls, bats in a rack, and somebody's lunch.
  for (const [s, lat] of [
    [440, -12.6],
    [530, -12.8],
    [580, -12.4],
  ])
    stage.stand(stage.site(s, lat), (b, far) => {
      const n = far ? 6 : 12
      b.kind = KIND.gloss
      lathe(
        b,
        (j) => (j === 1 ? CHALK : RED),
        0,
        0,
        0,
        [
          [1, 0],
          [1.1, 0.7],
          [1.2, 1.1],
          [1.3, 1.8],
        ],
        n,
      )
      for (let i = 0; i < (far ? 3 : 8); i++)
        baseball(
          b,
          true,
          cos(i * 2.4) * 0.3 * Math.sqrt(i),
          1.9 + (i < 3 ? 0.5 : 0),
          sin(i * 2.4) * 0.3 * Math.sqrt(i),
          0.44,
        )
      b.kind = KIND.plain
    })
  for (const [s, lat] of [
    [448, 13.2],
    [566, 13.2],
  ])
    stage.stand(stage.site(s, lat), (b, far) => {
      b.box(NAVY, 0, 1.1, 0, 7, 0.3, 0.5)
      b.box(NAVY, 0, 2.6, 0, 7, 0.3, 0.5)
      for (const x of [-3.4, 3.4]) b.box(NAVY, x, 1.4, 0, 0.3, 2.9, 0.5)
      for (let i = 0; i < 7; i++)
        lathe(
          b,
          (j) => (j < 1 ? INK : ['#d9a25c', RED, '#c98d4a', ROYAL][i % 4]),
          -2.7 + i * 0.9,
          0.3,
          0.42,
          [
            [0.2, 0],
            [0.13, 0.2],
            [0.15, 1.4],
            [0.34, 3],
            [0.36, 3.9],
            [0, 4.2],
          ],
          far ? 5 : 8,
        )
    })
}

export function* clay(stage: Stage): Generator<string, void> {
  rakes(stage)
  yield 'rakes'
  bags(stage)
  yield 'bags'
  cage(stage)
  yield 'cage'
  team(stage)
}
