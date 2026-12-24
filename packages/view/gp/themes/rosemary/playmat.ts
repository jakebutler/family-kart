// What a child has laid out on the floor of the living room: a printed play
// mat with a town on it, roads of coloured tape, foam tiles, and things that
// should have been put away last night.
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball } from '../../shapes'
import type { Stage } from '../../stage'
import { sampleAt } from '../../course'
import { chalk, prop, trail } from './draw'
import { LAID } from './layout'
import { CHALK, CREAM, GOLD, INK, RED, ROYAL } from './palette'
import { inRoom, words } from './room'

const { sin, cos, PI, min } = Math

const [M0, M1] = LAID.mat

const LANE = '#8f9bb0'
const EDGE = '#fff6df'
const PRINT = KIND.carpet

type P = readonly [number, number]

/** A flat shape with its corners the way a clock does not go. */
const poly = (b: Bag, c: string, z: number, pts: readonly P[], shade = 1) => {
  const v = pts.map(([x, y]) => b.vert(x, y, z, ink(c), shade))
  for (let i = 2; i < v.length; i++) b.sheet(v[0], v[i - 1], v[i])
}
const rect = (
  b: Bag,
  c: string,
  x: number,
  y: number,
  w: number,
  h: number,
  z = 0,
  shade = 1,
) =>
  poly(
    b,
    c,
    z,
    [
      [x - w / 2, y - h / 2],
      [x + w / 2, y - h / 2],
      [x + w / 2, y + h / 2],
      [x - w / 2, y + h / 2],
    ],
    shade,
  )
const disc = (
  b: Bag,
  c: string,
  x: number,
  y: number,
  rx: number,
  ry = rx,
  z = 0,
  n = 14,
) =>
  poly(
    b,
    c,
    z,
    Array.from({ length: n }, (_, i): P => {
      const a = (i / n) * PI * 2
      return [x + cos(a) * rx, y + sin(a) * ry]
    }),
  )

/** Where the printed high street runs. */
const street = (s: number) => 2.4 * sin((s - 44) / 10.5)
const HALF = 3.9
/** Side streets, and which of them is a zebra. */
const SIDE = [52.5, 76, 100]

/** A roof seen from the moon, with a garden round it. */
function home(
  b: Bag,
  w: number,
  h: number,
  c: string,
  dark: string,
  k: number,
) {
  const [x, y] = [w / 2, h / 2]
  rect(b, k % 2 ? '#a7dd8a' : '#97d47e', 0, 0, w + 1.5, h + 1.5, 0.1)
  // Its fence.
  for (const s of [-1, 1]) {
    rect(b, CHALK, s * (x + 0.7), 0, 0.12, h + 1.5, 0.2)
    rect(b, CHALK, 0, s * (y + 0.7), w + 1.5, 0.12, 0.2)
  }
  rect(b, '#3f7a4a', 0.16, -0.16, w, h, 0.25)
  const r = min(x, y) * 0.92
  const wide = w > h
  const [e, g]: P[] = wide
    ? [
        [-x + r, 0],
        [x - r, 0],
      ]
    : [
        [0, -y + r],
        [0, y - r],
      ]
  const [p, q, t, u]: P[] = [
    [-x, -y],
    [x, -y],
    [x, y],
    [-x, y],
  ]
  if (wide) {
    poly(b, dark, 0.5, [p, q, g, e])
    poly(b, c, 0.5, [q, t, g])
    poly(b, c, 0.5, [t, u, e, g], 1.12)
    poly(b, dark, 0.5, [u, p, e], 1.08)
  } else {
    poly(b, dark, 0.5, [p, q, e])
    poly(b, c, 0.5, [q, t, g, e], 1.12)
    poly(b, c, 0.5, [t, u, g])
    poly(b, dark, 0.5, [u, p, e, g], 1.08)
  }
  // A chimney, and smoke in one line of felt pen.
  rect(b, '#fff3dc', x * 0.4, y * 0.35, 0.5, 0.5, 0.75)
  rect(b, INK, x * 0.4, y * 0.35, 0.26, 0.26, 1)
}

const tree = (b: Bag, x: number, y: number, r: number, k = 0) => {
  disc(b, '#2f7d46', x + 0.1, y - 0.1, r, r, 0.3, 11)
  disc(
    b,
    k % 3 === 2 ? '#ffb84d' : '#46a65a',
    x,
    y,
    r * 0.92,
    r * 0.92,
    0.5,
    11,
  )
  disc(
    b,
    k % 3 === 2 ? '#ffd27a' : '#74c879',
    x - r * 0.2,
    y + r * 0.22,
    r * 0.45,
    r * 0.45,
    0.75,
    9,
  )
}

const auto = (b: Bag, x: number, y: number, c: string, z = 0.4) => {
  rect(b, INK, x, y, 1.12, 1.95, z)
  rect(b, c, x, y, 0.98, 2.05, z + 0.25)
  rect(b, '#d8f1ff', x, y + 0.32, 0.8, 0.42, z + 0.5)
  rect(b, '#d8f1ff', x, y - 0.55, 0.8, 0.3, z + 0.5)
}

const pond = (b: Bag) => {
  disc(b, '#fff0c4', 0, 0, 3.5, 4.9, 0.1, 22)
  disc(b, '#4fb4e6', 0, 0, 3.1, 4.5, 0.3, 22)
  disc(b, '#86d2f4', -0.5, 0.9, 1.9, 2.4, 0.5, 18)
  for (const [x, y] of [
    [-0.9, -1.4],
    [0.8, 0.4],
    [-0.4, 2.2],
  ]) {
    disc(b, GOLD, x, y, 0.62, 0.44, 0.7, 12)
    disc(b, GOLD, x + 0.5, y + 0.34, 0.3, 0.3, 0.9, 10)
    rect(b, '#ff7a2f', x + 0.86, y + 0.34, 0.24, 0.16, 1)
    rect(b, INK, x + 0.56, y + 0.42, 0.1, 0.1, 1.1)
  }
  for (let i = 0; i < 9; i++)
    tree(b, cos(i * 0.7) * 4.1, sin(i * 0.7) * 5.6, 0.6 + 0.2 * hash(i), i)
}

const field = (b: Bag) => {
  for (let i = 0; i < 6; i++)
    rect(b, i % 2 ? '#3fae62' : '#52c074', 0, -5 + i * 2, 5.4, 2, 0.1)
  for (const s of [-1, 1]) {
    rect(b, CHALK, s * 2.6, 0, 0.14, 11.6, 0.4)
    rect(b, CHALK, 0, s * 5.75, 5.3, 0.14, 0.4)
    rect(b, CHALK, 0, s * 4.4, 2.8, 0.12, 0.4)
    for (const x of [-1.4, 1.4]) rect(b, CHALK, x, s * 5.1, 0.12, 1.4, 0.4)
  }
  rect(b, CHALK, 0, 0, 5.3, 0.14, 0.4)
  disc(b, CHALK, 0, 0, 1.2, 1.2, 0.4, 18)
  disc(b, '#48b76b', 0, 0, 1.05, 1.05, 0.6, 18)
}

const airport = (b: Bag) => {
  rect(b, '#b9c2cf', 0, 0, 6.4, 7, 0.1)
  disc(b, GOLD, 0, 0, 2.7, 2.7, 0.3, 24)
  disc(b, '#5f6b80', 0, 0, 2.45, 2.45, 0.5, 24)
  for (const s of [-1, 1]) rect(b, CHALK, s * 0.8, 0, 0.44, 2.6, 0.8)
  rect(b, CHALK, 0, 0, 1.4, 0.44, 0.8)
}

const school = (b: Bag) => {
  rect(b, '#ffe2a0', 0, 0, 6.2, 8.4, 0.1)
  rect(b, '#b7482f', 0.2, 1.7, 5, 3.4, 0.3)
  rect(b, '#e2694a', 0, 1.9, 5, 3.4, 0.5)
  disc(b, CHALK, 0, 2, 1, 1, 0.8, 16)
  rect(b, INK, 0, 2.3, 0.13, 0.7, 1)
  rect(b, INK, 0.24, 2, 0.5, 0.13, 1)
  // Hopscotch, for those who are early.
  for (let i = 0; i < 5; i++)
    for (const x of i % 2 ? [-0.62, 0.62] : [0]) {
      rect(b, CHALK, x, -3.6 + i * 0.95, 0.9, 0.82, 0.3)
      rect(
        b,
        ['#ff8fb0', '#7fd0f4', '#ffd45c'][i % 3],
        x,
        -3.6 + i * 0.95,
        0.72,
        0.64,
        0.5,
      )
    }
}

const circuit = (b: Bag) => {
  disc(b, RED, 0, 0, 3, 6.2, 0.1, 30)
  disc(b, CHALK, 0, 0, 2.86, 6.05, 0.25, 30)
  disc(b, '#5f6b80', 0, 0, 2.7, 5.9, 0.4, 30)
  disc(b, CHALK, 0, 0, 1.36, 4.4, 0.55, 26)
  disc(b, '#7ccb70', 0, 0, 1.22, 4.25, 0.7, 26)
  for (let i = 0; i < 10; i++)
    rect(
      b,
      i % 2 ? INK : CHALK,
      1.42 + (i % 5) * 0.26,
      i < 5 ? 0.13 : -0.13,
      0.26,
      0.26,
      0.8,
    )
  auto(b, -2, 1.8, '#ff8a3d', 0.7)
  auto(b, 2, -2.4, '#35b779', 0.7)
  tree(b, 0, 1.8, 0.8, 1)
  tree(b, 0.1, -1.4, 0.65, 2)
}

/** Letters on a road are long, so that one reads them at speed. */
function painted(b: Bag, text: string, high: number) {
  const from = b.pos.length
  words(b, text, 0, -high / 2, 0.7, high, CHALK, 0.1)
  b.rework(from, (v) => (v.y *= 2.6))
}

const ROOFS: [string, string][] = [
  ['#ff8a3d', '#e2702a'],
  ['#4f8df0', '#3a73d6'],
  ['#f0567a', '#d63f63'],
  ['#ffc93f', '#e8ae22'],
  ['#9a6fe8', '#8257d2'],
  ['#35b0a0', '#259585'],
]

/** The town on the mat. */
function* town(stage: Stage): Generator<string, void> {
  const lat = (s: number, d: number) => street(s) + d
  // A hem in two colours, sewn by a machine.
  for (const [a, e] of [
    [M0, M0 + 0.9],
    [M1 - 0.9, M1],
  ])
    trail(stage, a, e, () => -1, 27, RED, {
      kind: PRINT,
      far: true,
      step: 1,
      lift: 0.034,
    })
  // The high street, with a white edge on either side.
  trail(stage, M0 + 1, M1 - 1, street, HALF * 2 + 0.7, EDGE, {
    kind: PRINT,
    far: true,
    step: 2,
    lift: 0.032,
  })
  trail(stage, M0 + 1, M1 - 1, street, HALF * 2, LANE, {
    kind: PRINT,
    far: true,
    step: 2,
    lift: 0.042,
  })
  yield 'high street'
  for (const s of SIDE.slice(0, 2))
    for (const side of [-1, 1]) {
      const from = lat(s, side * (HALF - 0.1))
      const to = side < 0 ? -13.2 : 11
      const [m, w] = [(from + to) / 2, Math.abs(to - from)]
      for (const [h, c, up] of [
        [5.2, EDGE, 0.033],
        [4.5, LANE, 0.043],
      ] as const)
        trail(stage, s - h / 2, s + h / 2, () => m, w, c, {
          kind: PRINT,
          far: true,
          step: 1.5,
          lift: up,
        })
      chalk(stage, s, m, (b) => {
        b.kind = PRINT
        for (let i = 0; i < 3; i++)
          rect(b, CHALK, (i - 1) * 2.4, 0, 1.3, 0.2, 0.5)
        // Give way: teeth of a shark.
        for (let i = 0; i < 4; i++)
          poly(b, CHALK, 0.6, [
            [-side * (w / 2 - 0.5), -1.7 + i * 0.95],
            [-side * (w / 2 - 0.5), -1 + i * 0.95],
            [-side * (w / 2 - 1.2), -1.35 + i * 0.95],
          ])
      })
    }
  // Dashes down the middle, and arrows for those who are new in town.
  for (let s = M0 + 4, k = 0; s < M1 - 3; s += 4, k++) {
    if (Math.abs(s - 100) < 4) continue
    trail(stage, s, s + 2.1, street, 0.32, CHALK, {
      kind: PRINT,
      far: true,
      lift: 0.052,
    })
    if (k % 5 === 4)
      chalk(stage, s + 1, lat(s, k % 2 ? 2 : -2), (b) => {
        b.kind = PRINT
        rect(b, CHALK, 0, -0.7, 0.36, 1.7, 0.7)
        poly(b, CHALK, 0.7, [
          [-0.8, 0.1],
          [0.8, 0.1],
          [0, 1.5],
        ])
      })
  }
  yield 'side streets'
  const put = (s: number, l: number, draw: (b: Bag) => void, turn = 0) =>
    chalk(
      stage,
      s,
      l,
      (b) => {
        b.kind = PRINT
        draw(b)
      },
      turn,
    )
  put(43.2, -9, pond)
  put(43.4, 7.6, school)
  yield 'school'
  // Houses: every one with a garden, and nobody at home.
  ;(
    [
      [57.6, -11, 3.6, 2.8],
      [58, -6.2, 3, 3.4],
      [63.4, -10.6, 3.2, 4],
      [69.8, -11.2, 3.4, 3],
      [70.2, -6.2, 3.4, 3.8],
      [81, 7.4, 4.4, 3],
      [86.4, 7.8, 3.4, 3.6],
      [92, 7.2, 4, 3.2],
      [106.6, -9.4, 4, 3.4],
      [106.4, 7.2, 4, 3.4],
    ] as const
  ).forEach(([s, l, w, h], i) =>
    put(s, l, (b) => {
      home(b, w, h, ...ROOFS[i % 6], i)
      tree(b, w / 2 + 0.1, h / 2 + 0.3, 0.55, i)
      if (i % 2) auto(b, -w / 2 - 0.1, -h / 2 + 0.6, ROOFS[(i + 3) % 6][0], 1)
    }),
  )
  yield 'houses'
  put(64.4, 7.6, field)
  put(86.4, -9.4, circuit)
  put(94, -9.2, (b) => {
    for (let i = 0; i < 9; i++)
      tree(
        b,
        (hash(i) - 0.5) * 6.4,
        (hash(i + 9) - 0.5) * 2.4,
        0.6 + hash(i * 2) * 0.4,
        i,
      )
  })
  put(64.4, -5.8, (b) => {
    for (let i = 0; i < 4; i++) tree(b, (i % 2) * 1.2, i * 0.9 - 1.6, 0.6, i)
  })
  yield 'park'
  // Names in the road, and cars that never move.
  put(47.2, lat(47.2, 0), (b) =>
    painted(b, 'SLOW', 1.75),
  )
  put(83, lat(83, 0), (b) =>
    painted(b, 'TOYTOWN', 0.95),
  )
  ;(
    [
      [55.6, 2, RED],
      [61, -2, '#35b779'],
      [67.6, 2, GOLD],
      [91, -2, '#ff7fb0'],
      [94, 2, ROYAL],
    ] as const
  ).forEach(([s, d, c]) => put(s, lat(s, d), (b) => auto(b, 0, 0, c, 0.6)))
  put(M1 - 4.6, lat(106, 0), airport)
}

const TAPES = ['#ff7ac4', '#3fc1f0', '#ffd23f', '#6fd36a']

/** Under and beside the table the road is only tape, but in four colours. */
function tape(stage: Stage) {
  const [a, z] = LAID.tape
  for (const side of [-1, 1])
    for (let s = a + 1, k = side > 0 ? 0 : 2; s < z - 2; k++) {
      // Torn off at every length, and never quite in line.
      const long = 5 + hash(k * 3.1) * 6
      const e = min(z - 1, s + long)
      const [u, v] = [hash(k) - 0.5, hash(k + 5) - 0.5]
      const at = (q: number) =>
        side * 10.2 + (u + ((v - u) * (q - s)) / long) * 0.7
      trail(stage, s, e, at, 0.95, TAPES[k % 4], {
        kind: KIND.tape,
        far: true,
        lift: 0.036,
      })
      chalk(stage, (s + e) / 2, at((s + e) / 2), (b) => {
        b.kind = KIND.tape
        for (let i = 0; i < long - 1; i++)
          rect(b, CHALK, 0, (i + 0.5) * 0.95 - long / 2, 0.34, 0.34, 0.5)
      })
      s = e - 0.25
    }
  for (let s = a + 5; s < z - 3; s += 5.2)
    trail(stage, s, s + 2.6, () => 0.2 * sin(s), 0.6, CHALK, {
      kind: KIND.tape,
      far: true,
      lift: 0.036,
    })
}

const FOAM = ['#ff6b5e', '#ffc93f', '#4fc07a', '#4fa8f0', '#b07af0', '#ff8fc4']

/** Foam tiles that lock into one another, with a letter in each. */
function foam(stage: Stage) {
  const abc = 'MERRYXMASTOYSABCDEFGHIJKLNPQUVWZ'
  const T = 3.7
  let k = 0
  for (let j = 0; j < 7; j++)
    for (let i = -3; i <= 3; i++) {
      const s = LAID.foam[0] + 1.6 + j * T
      const p = sampleAt(stage.track, s)
      const lat = i * T
      if (lat < -p.leftW - 1.2 || lat > p.rightW + 1.2) continue
      const c = FOAM[(((i * 2 + j * 3) % 6) + 6) % 6]
      const n = k++
      chalk(stage, s, lat, (b) => {
        b.kind = KIND.rubber
        const h = T / 2 - 0.03
        rect(b, c, 0, 0, h * 2, h * 2, 0)
        // Knobs reach over into two of its neighbours.
        for (const e of [-0.9, 0.9]) {
          disc(b, c, e, h + 0.16, 0.42, 0.42, 0.6, 10)
          disc(b, c, h + 0.16, e, 0.42, 0.42, 0.6, 10)
        }
        // The letter sits in a round hole of another colour.
        disc(b, CHALK, 0, 0, 1.2, 1.2, 0.3, 18)
        words(
          b,
          abc[n % abc.length],
          0,
          -0.85,
          0.5,
          1.7,
          FOAM[(n * 5 + 1) % 6],
          0.1,
        )
      })
    }
}

/** A sock on the floor. There are never two of the same. */
function sock(b: Bag, far: boolean, c: string, stripe: string) {
  b.kind = KIND.fabric
  const q = far ? 6 : 14
  const path: [number, number, number, number][] = [
    [0, 0.85, 3, 1.05],
    [0.05, 0.8, 1.8, 0.98],
    [0, 0.8, 0.6, 0.98],
    [0.1, 0.86, -0.5, 1.12],
    [0.8, 0.8, -1.3, 1.08],
    [1.9, 0.72, -1.7, 0.92],
    [2.8, 0.6, -1.8, 0.68],
  ]
  for (let i = 0; i + 1 < path.length; i++) {
    const [x, y, z, r] = path[i]
    const [u, v, w, t] = path[i + 1]
    b.tube(
      i === 0 || i === 5 ? stripe : i % 2 ? c : stripe,
      x,
      y,
      z,
      r,
      u,
      v,
      w,
      t,
      q,
      i === 0 || i === 5,
    )
  }
  ball(b, stripe, 2.8, 0.6, -1.8, 0.68, 0.58, q, far ? 4 : 8)
  ball(b, c, 0.3, 0.8, -0.8, 1.12, 0.95, q, far ? 4 : 8)
  // A hole, from which a toe would look.
  if (!far) {
    b.tube(INK, 0, 0.85, 3.02, 0.8, 0, 0.85, 3.04, 0.8, q)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2
      b.box(CREAM, cos(a) * 1.02, 0.85 + sin(a) * 0.98, 2.7, 0.14, 0.14, 0.5)
    }
  }
  b.kind = KIND.plain
}

/** A glass marble with a flame inside, too large to swallow. */
export function marble(b: Bag, far: boolean, r: number, c: string, d: string) {
  b.kind = KIND.gloss
  ball(
    b,
    (row, side) =>
      (side + row * 2) % 10 < 4 ? c : (side + row * 2) % 10 < 5 ? CHALK : d,
    0,
    r,
    0,
    r,
    r,
    far ? 10 : 30,
    far ? 7 : 18,
  )
  b.kind = KIND.plain
}

/** Where the marbles run, from the top of the tower down to its tray. */
export const RUN: [number, number, number][] = [
  [-5, 15.2, 0],
  [4.6, 13.6, 0],
  [5.6, 12.6, 1.4],
  [4.6, 12.2, 2.4],
  [-4.4, 10.6, 2.4],
  [-5.6, 9.6, 1.2],
  [-4.6, 9.2, 0],
  [4.6, 7.6, 0],
  [5.6, 6.6, 1.4],
  [4.6, 6.2, 2.4],
  [-4.4, 4.6, 2.4],
  [-5.6, 3.6, 1.2],
  [-4.6, 3.2, 0],
  [2.6, 2, 0],
  [6.4, 1.2, 2.6],
  [3.4, 0.9, 5],
]
/** The tower stands in the corner, where its builder reads the manual. */
export const TOWER = { x: 49.5, z: -81.6, yaw: 0.12 }

function marbleRun(b: Bag, far: boolean) {
  const HUES = ['#e5382f', '#ffc531', '#2fae5e', '#2f68dc']
  // Posts out of turned wood, with a ball on each.
  b.kind = KIND.wood
  for (const [x, z, h, k] of [
    [-6.8, -0.9, 16.6, 0],
    [6.8, -0.9, 15, 1],
    [-6.8, 3.4, 12, 2],
    [6.8, 3.4, 13.4, 3],
  ] as const) {
    b.tube('#e0b070', x, 0, z, 0.42, x, h, z, 0.42, far ? 6 : 12)
    for (let y = 2.4; y < h - 1; y += 3.1)
      b.tube(HUES[k], x, y, z, 0.6, x, y + 0.5, z, 0.6, far ? 6 : 12)
    ball(
      b,
      HUES[(k + 1) % 4],
      x,
      h + 0.5,
      z,
      0.75,
      0.75,
      far ? 6 : 14,
      far ? 4 : 9,
    )
  }
  for (const z of [-0.9, 3.4]) b.box('#c98f55', 0, 0.35, z, 15.4, 0.7, 1)
  // Chutes: a floor and two walls that follow the run.
  for (let i = 0; i + 1 < RUN.length; i++) {
    const [p, q] = [RUN[i], RUN[i + 1]]
    const [dx, dy, dz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
    const flat = Math.hypot(dx, dz)
    const long = flat > 6
    const c = long ? HUES[i % 4] : '#e0b070'
    const yaw = Math.atan2(dx, dz)
    const [mx, my, mz] = [
      (p[0] + q[0]) / 2,
      (p[1] + q[1]) / 2,
      (p[2] + q[2]) / 2,
    ]
    const len = Math.hypot(flat, dy) + 0.3
    const turn = { y: yaw, x: Math.atan2(-dy, flat) }
    b.kind = long ? KIND.gloss : KIND.wood
    b.box(c, mx, my - 0.72, mz, 1.7, 0.2, len, turn)
    for (const s of [-1, 1])
      b.box(
        c,
        mx + s * 0.85 * cos(yaw),
        my - 0.35,
        mz - s * 0.85 * sin(yaw),
        0.18,
        0.95,
        len,
        turn,
      )
  }
  b.kind = KIND.wood
  // The tray they end up in.
  b.box('#c98f55', 3, 0.15, 6.2, 7, 0.3, 5)
  for (const s of [-1, 1]) {
    b.box('#b97c44', 3 + s * 3.5, 0.5, 6.2, 0.3, 1, 5)
    b.box('#b97c44', 3, 0.5, 6.2 + s * 2.5, 7.3, 1, 0.3)
  }
  // A star on top, and the parts that were left over.
  b.kind = KIND.gloss
  b.box(GOLD, 0, 16.4, 0, 3.4, 0.5, 0.5, { z: 0.12 })
  if (far) return
  for (let i = 0; i < 5; i++)
    b.tube(
      HUES[i % 4],
      -8.5 + i * 1.5,
      0.4,
      5.6 + (i % 2),
      0.4,
      -8 + i * 1.5,
      0.4,
      7.6 - (i % 2),
      0.4,
      10,
    )
}

/** Crayons, socks, marbles and a jigsaw nobody finished. */
export function* toybox(stage: Stage): Generator<string, void> {
  yield* town(stage)
  tape(stage)
  yield 'tape'
  foam(stage)
  yield 'foam'
  inRoom(stage, TOWER.x, TOWER.z, TOWER.yaw, marbleRun)
  yield 'marble run'
  const beside = (
    s: number,
    out: number,
    turn: number,
    draw: (b: Bag, far: boolean) => void,
    scale = 1,
  ) => {
    const p = stage.sample(s)
    const lat = out > 0 ? p.rightW + out : -p.leftW + out
    const q = stage.onRoad(s, lat)
    prop(stage, s, q.x, q.y, q.z, q.yaw + turn, draw, scale)
  }
  beside(47, -3.8, 0.7, (b, far) => sock(b, far, RED, CREAM))
  beside(94, -4, 2.2, (b, far) => sock(b, far, '#2f7fd8', '#ffd45c'), 1.1)
  beside(108, 3.6, -0.6, (b, far) => sock(b, far, '#2f9f5b', CREAM), 0.9)
  beside(175, -3.4, 1.4, (b, far) => sock(b, far, '#ff7ac4', '#8d5be0'), 0.8)
  const HUES: [string, string][] = [
    ['#2f9fe8', '#c8ecff'],
    ['#e5382f', '#ffe0c0'],
    ['#2fae5e', '#d8ffcf'],
    ['#8d5be0', '#ffd45c'],
  ]
  ;(
    [
      [39, -2, 1],
      [41.4, -3.4, 0.7],
      [66, 2.6, 0.9],
      [68, 3.6, 1.2],
      [104, -3, 1.1],
      [105.8, -2, 0.7],
      [113, 2.6, 0.9],
    ] as const
  ).forEach(([s, out, r], i) =>
    beside(s, out, i * 1.3, (b, far) => marble(b, far, r, ...HUES[i % 4])),
  )
  yield 'socks'
}
