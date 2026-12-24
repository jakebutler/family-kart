import { type Bag, dimmed, hash, KIND } from '../../mesh'
import { figure } from '../../people'
import { ball, lathe, pipe, plate } from '../../shapes'
import { lantern, loft, type P3 } from './draw'
import { CEDAR, CREAM, GOLD, INK, LANTERN, PAPER, RED } from './palette'

// The stalls of the night market. Whatever they sell sits on their roofs,
// larger than the cook.

type Topper = (b: Bag, far: boolean) => void
type Stall = {
  cloth: string
  text: string
  /** What is on the counter. */
  goods: (b: Bag, x: number, i: number) => void
  top: Topper
}
const BLACK = '#2a2030'

/** Eyes and a smile on something that ought to have none. Faces +z. */
function face(b: Bag, x: number, y: number, z: number, k: number) {
  b.kind = KIND.gloss
  for (const s of [-1, 1]) {
    ball(b, BLACK, x + s * 0.3 * k, y, z, 0.1 * k, 0.14 * k, 12, 8)
    ball(
      b,
      PAPER,
      x + s * 0.27 * k,
      y + 0.05 * k,
      z + 0.08 * k,
      0.04 * k,
      0.045 * k,
      8,
      5,
    )
    b.kind = KIND.plain
    ball(
      b,
      '#ff8fa8',
      x + s * 0.52 * k,
      y - 0.16 * k,
      z - 0.04 * k,
      0.1 * k,
      0.06 * k,
      10,
      6,
    )
    b.kind = KIND.gloss
  }
  pipe(
    b,
    BLACK,
    [-1, -0.5, 0, 0.5, 1].map((u): P3 => [
      x + u * 0.12 * k,
      y - 0.2 * k + u * u * 0.07 * k,
      z + 0.05 * k,
    ]),
    0.025 * k,
    5,
  )
  b.kind = KIND.plain
}

const octopus: Topper = (b, far) => {
  const RED2 = '#ef5a4a'
  b.kind = KIND.gloss
  lathe(
    b,
    RED2,
    0,
    0.55,
    0,
    [
      [0.8, 0],
      [0.86, 0.3],
      [1.12, 1],
      [1.08, 1.6],
      [0.7, 2.05],
      [0, 2.2],
    ],
    far ? 9 : 26,
  )
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2
    const [sin, cos] = [Math.sin(a), Math.cos(a)]
    pipe(
      b,
      i % 2 ? RED2 : '#e44c3d',
      [
        [sin * 0.5, 0.8, cos * 0.5],
        [sin * 1.15, 0.5, cos * 1.15],
        [sin * 1.7, 0.1, cos * 1.6],
        [sin * 2.1, 0.3, cos * 1.9],
        [sin * 2.05 + cos * 0.3, 0.75, cos * 1.85 - sin * 0.3],
      ],
      (u) => 0.32 - u * 0.24,
      far ? 4 : 10,
    )
  }
  face(b, 0, 1.35, 1, 1.5)
  // A band round its head. It works here.
  b.kind = KIND.fabric
  b.tube(PAPER, 0, 1.95, 0, 1.08, 0, 2.2, 0, 1, far ? 9 : 26)
  b.kind = KIND.plain
}

const bowl: Topper = (b, far) => {
  const n = far ? 10 : 32
  b.kind = KIND.gloss
  lathe(
    b,
    (j) => (j === 3 ? GOLD : j > 4 ? '#e8a24a' : j === 0 ? INK : RED),
    0,
    0,
    0,
    [
      [0.8, 0],
      [0.86, 0.3],
      [1.5, 0.8],
      [1.9, 1.5],
      [1.94, 1.66],
      [1.78, 1.64],
      [1.7, 1.42],
      [0, 1.46],
    ],
    n,
  )
  // Noodles, an egg, a slice of fish cake and seaweed.
  for (let i = 0; i < (far ? 3 : 12); i++) {
    const a = i * 2.4
    pipe(
      b,
      i % 2 ? '#ffe39a' : '#f7d27c',
      Array.from({ length: 9 }, (_, k): P3 => {
        const t = a + k * 0.7
        const r = 0.5 + hash(i) * 0.7
        return [
          Math.sin(t) * r - 0.2,
          1.52 + Math.sin(k * 2 + i) * 0.1,
          Math.cos(t) * r,
        ]
      }),
      0.07,
      6,
    )
  }
  ball(b, PAPER, 0.85, 1.6, 0.6, 0.42, 0.3, far ? 7 : 16, 9)
  ball(b, '#ffa62e', 0.85, 1.78, 0.62, 0.24, 0.16, far ? 6 : 14, 7)
  b.box('#1f3a35', -1.1, 2, -0.5, 1, 1.2, 0.08, { x: -0.3, y: 0.4 })
  const from = b.pos.length
  b.tube('#fffaf4', 0, -0.08, 0, 0.5, 0, 0.08, 0, 0.5, n)
  pipe(
    b,
    '#ff5a90',
    Array.from({ length: 14 }, (_, i): P3 => {
      const a = i * 0.75
      return [Math.cos(a) * i * 0.027, 0.09, Math.sin(a) * i * 0.027]
    }),
    0.05,
    5,
  )
  b.rework(from, (v) =>
    v.set(v.x - 0.4, 1.95 + v.z * 0.9, 0.7 - v.y + v.z * -0.4),
  )
  // Chopsticks lift some of it, all night.
  b.kind = KIND.wood
  for (const s of [-1, 1])
    b.tube(
      '#7a2f22',
      0.2 + s * 0.1,
      1.5,
      -0.2,
      0.05,
      1.5 + s * 0.2,
      4,
      -0.7,
      0.09,
      8,
    )
  b.kind = KIND.plain
}

const cakes: Topper = (b, far) => {
  const n = far ? 8 : 24
  b.kind = KIND.gloss
  for (const [x, y, z, r, c] of [
    [-0.95, 0.72, 0.1, 0.95, '#ffc4d8'],
    [0.95, 0.72, 0.1, 0.95, '#fffaf0'],
    [0, 2.05, 0, 0.9, '#c4e6a4'],
  ] as const)
    ball(b, c, x, y, z, r, r * 0.8, n, far ? 5 : 14)
  face(b, -0.95, 0.85, 0.98, 1.1)
  face(b, 0.95, 0.85, 0.98, 1.1)
  face(b, 0, 2.15, 0.86, 1.1)
}

const teaCup: Topper = (b, far) => {
  const n = far ? 9 : 30
  b.kind = KIND.gloss
  lathe(
    b,
    (j) => (j > 4 ? '#7fbf4a' : j > 2 ? '#e8dcc0' : '#4a6a54'),
    0,
    0,
    0,
    [
      [0.9, 0],
      [1.3, 0.3],
      [1.55, 1.1],
      [1.6, 1.9],
      [1.62, 2],
      [1.5, 1.98],
      [1.42, 1.7],
      [0, 1.74],
    ],
    n,
  )
  face(b, 0, 1.05, 1.52, 1.6)
  // The whisk leans in it.
  b.kind = KIND.wood
  b.tube('#d9b26a', 0.6, 2.4, -0.2, 0.2, 1.3, 3.8, -0.4, 0.2, 12)
  for (let i = 0; i < (far ? 4 : 14); i++) {
    const a = (i / 14) * Math.PI * 2
    b.tube(
      '#eccb84',
      0.6 + Math.cos(a) * 0.18,
      2.4,
      -0.2 + Math.sin(a) * 0.18,
      0.03,
      0.2 + Math.cos(a) * 0.42,
      1.7,
      -0.1 + Math.sin(a) * 0.42,
      0.02,
      4,
    )
  }
  b.kind = KIND.plain
}

const goldfish: Topper = (b, far) => {
  const n = far ? 8 : 24
  b.kind = KIND.gloss
  // A fish as round as an orange, that looks at everybody.
  ball(b, '#ff7a2a', 0, 1.3, 0.2, 1.3, 1.15, n, far ? 5 : 14)
  ball(b, '#fff0dc', 0, 0.92, 0.45, 1.05, 0.8, n, far ? 5 : 12)
  for (const s of [-1, 1]) {
    ball(b, PAPER, s * 0.78, 1.7, 1, 0.42, 0.42, n, 10)
    ball(b, BLACK, s * 0.88, 1.74, 1.32, 0.2, 0.22, 14, 9)
    pipe(
      b,
      '#ffb347',
      [
        [s * 1.1, 1, 0.3],
        [s * 1.8, 0.8, 0],
        [s * 2.2, 1.1, -0.3],
      ],
      (u) => 0.34 - u * 0.2,
      far ? 4 : 9,
    )
  }
  for (const [x, y] of [
    [-1, 2.6],
    [0, 2.9],
    [1, 2.6],
  ])
    pipe(
      b,
      '#ffb347',
      [
        [0, 1.5, -0.8],
        [x * 0.6, (1.5 + y) / 2, -1.5],
        [x * 1.3, y, -2],
      ],
      (u) => 0.2 + u * 0.32,
      far ? 4 : 9,
    )
  ball(b, '#c93a1a', 0, 1.2, 1.5, 0.24, 0.18, 14, 8)
  b.kind = KIND.plain
}

const ice: Topper = (b, far) => {
  const n = far ? 9 : 26
  b.kind = KIND.glass
  lathe(
    b,
    '#bfe8f4',
    0,
    0,
    0,
    [
      [0.8, 0],
      [0.24, 0.3],
      [0.3, 0.6],
      [1.4, 1.2],
      [1.5, 1.5],
    ],
    n,
  )
  b.kind = KIND.snow
  for (const [y, r, c] of [
    [1.6, 1.36, '#5fc4f0'],
    [2.2, 1.1, '#ff8fc0'],
    [2.8, 0.76, '#ffe07a'],
    [3.25, 0.4, '#ffffff'],
  ] as const)
    ball(b, c, 0, y, 0, r, r * 0.68, n, far ? 5 : 12)
  b.kind = KIND.gloss
  ball(b, '#e8283a', 0, 3.7, 0, 0.26, 0.26, 14, 9)
  face(b, 0, 2, 1.28, 1.2)
}

/** Rows of round things on sticks. */
const skewers =
  (colors: readonly string[]) => (b: Bag, x: number, i: number) => {
    b.kind = KIND.wood
    b.tube('#d9b26a', x, 1.5, 1.35, 0.025, x + 0.05, 1.86, 0.62, 0.025, 5)
    b.kind = KIND.gloss
    for (let k = 0; k < 3; k++)
      ball(
        b,
        colors[(k + i) % colors.length],
        x + 0.01 * k,
        1.58 + k * 0.1,
        1.18 - k * 0.2,
        0.13,
        0.13,
        12,
        8,
      )
  }
const bowls = (soup: string) => (b: Bag, x: number, i: number) => {
  b.kind = KIND.gloss
  lathe(
    b,
    (j) => (j > 1 ? soup : i % 2 ? RED : INK),
    x,
    1.5,
    1,
    [
      [0.12, 0],
      [0.24, 0.14],
      [0.27, 0.22],
      [0.23, 0.19],
      [0, 0.2],
    ],
    16,
  )
}

export const STALLS: readonly Stall[] = [
  {
    cloth: RED,
    text: 'たこ焼き',
    goods: skewers(['#c98a4a', '#b8713a']),
    top: octopus,
  },
  { cloth: INK, text: 'ラーメン', goods: bowls('#f0a84a'), top: bowl },
  {
    cloth: '#ff7fa6',
    text: 'もち',
    goods: skewers(['#fffaf0', '#ffc4d8', '#b8dc9a']),
    top: cakes,
  },
  { cloth: '#2f7f5b', text: '抹茶', goods: bowls('#7fbf4a'), top: teaCup },
  {
    cloth: '#ffb03a',
    text: '金魚',
    goods: skewers(['#ff5b2a', '#ff8a3a']),
    top: goldfish,
  },
  { cloth: '#7a55a4', text: 'かき氷', goods: bowls('#ff9fbe'), top: ice },
]

/** A festival stall, 4.4 m wide, open to +z. */
export function yatai(b: Bag, far: boolean, n: number) {
  const { cloth, goods, top } = STALLS[n % STALLS.length]
  // Counter, back wall and posts.
  b.kind = KIND.planks
  for (let i = 0; i < (far ? 1 : 5); i++)
    b.box(
      dimmed(CEDAR[0], 0.9 + hash(i + n) * 0.2),
      0,
      far ? 0.7 : 0.14 + i * 0.29,
      1.3,
      4.2,
      far ? 1.4 : 0.27,
      0.08,
    )
  b.box('#8a5232', 0, 1.7, -1.2, 4.2, 3.6, 0.1)
  b.kind = KIND.wood
  b.box('#e0a868', 0, 1.46, 1.05, 4.4, 0.1, 0.86)
  for (const x of [-2.05, 2.05])
    for (const z of [-1.1, 1.3])
      b.tube('#6b3d2a', x, 0, z, 0.09, x, 3.6, z, 0.08, far ? 4 : 8)
  // A cloth that sags between its poles, striped, with a scalloped hem.
  b.kind = KIND.fabric
  const m = far ? 2 : 7
  const rows = far ? 1 : 5
  for (let i = 0; i < m; i++) {
    const [x0, x1] = [-2.5 + (5 * i) / m, -2.5 + (5 * (i + 1)) / m]
    const line = (v: number): P3[] => {
      const z = -1.6 + v * 4
      const y = 4.35 - 1.1 * v ** 1.3 - Math.sin(v * Math.PI) * 0.14
      return [
        [x0, y, z],
        [x1, y, z],
        [x1, y - 0.06, z],
        [x0, y - 0.06, z],
      ]
    }
    const c = i % 2 ? PAPER : cloth
    loft(
      b,
      (_r, k) => (k === 2 ? '#c9b8a0' : c),
      Array.from({ length: rows + 1 }, (_, k) => line(k / rows)),
    )
    b.sway = 0.12
    plate(
      b,
      c,
      far
        ? [
            [x0, 3.25],
            [x0, 2.85],
            [x1, 2.85],
            [x1, 3.25],
          ]
        : [
            [x0, 3.25],
            [x0, 2.96],
            ...Array.from({ length: 5 }, (_, k) => {
              const a = ((k + 1) / 6) * Math.PI
              return [
                (x0 + x1) / 2 - (Math.cos(a) * (x1 - x0)) / 2,
                2.96 - Math.sin(a) * 0.24,
              ] as const
            }),
            [x1, 2.96],
            [x1, 3.25],
          ],
      2.36,
      2.41,
    )
    b.sway = 0
  }
  b.kind = KIND.plain
  const from = b.pos.length
  top(b, far)
  b.rework(from, (v) => v.set(v.x * 0.92, v.y * 0.92 + 3.86, v.z * 0.92 + 0.1))
  // A lamp under the cloth, and coals that glow.
  b.glow = 1
  b.box('#fff0c8', 0, 3.24, 0.7, 3.6, 0.08, 0.12)
  b.glow = 0
  if (far) return
  b.kind = KIND.metal
  b.box('#4a4e5c', -0.95, 1.55, 0.95, 1.9, 0.16, 0.6)
  b.kind = KIND.plain
  b.glow = 0.9
  for (let i = 0; i < 9; i++)
    ball(
      b,
      i % 3 ? '#ff6a1e' : '#ffb02e',
      -1.75 + i * 0.2,
      1.63,
      0.85 + (i % 2) * 0.2,
      0.1,
      0.05,
      8,
      5,
    )
  b.glow = 0
  for (let i = 0; i < 7; i++) goods(b, -1.72 + i * 0.27 + (i > 3 ? 0.9 : 0), i)
  // Plates, sauce and chopsticks.
  b.kind = KIND.gloss
  for (let i = 0; i < 4; i++)
    b.tube(
      CREAM,
      1.75,
      1.52 + i * 0.05,
      1,
      0.2,
      1.75,
      1.55 + i * 0.05,
      1,
      0.22,
      16,
    )
  b.kind = KIND.plain
  for (const s of [-1, 1])
    lantern(b, far, s * 2.55, 3.2, 1.9, 0.4, LANTERN[(n + (s > 0 ? 1 : 0)) % 2])
  // Somebody cooks, with a band round the head.
  figure(b, {
    x: 0.5,
    // On a crate, or nobody would see who cooks.
    y: 0.5,
    z: 0.15,
    seed: n * 7 + 3,
    cut: n % 2 ? 'short' : 'bun',
    top: cloth,
    apron: PAPER,
    sleeves: 'short',
    legs: 'long',
    beard: n % 4 === 1,
    belly: 1 + (n % 3) * 0.18,
    hands: [
      [0.28, 1.12, 0.42],
      [-0.26, 1.26, 0.44],
    ],
  })
  b.kind = KIND.fabric
  b.tube(PAPER, 0.5, 2.18, 0.15, 0.15, 0.5, 2.24, 0.15, 0.148, 18)
  b.kind = KIND.plain
}
