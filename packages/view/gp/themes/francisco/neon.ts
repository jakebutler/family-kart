import { reach } from '../../land'
import type { Bag } from '../../mesh'
import { pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { BRASS, DUSK } from './palette'

type P2 = readonly [x: number, y: number]
/** One bent glass tube: its colour, its path, and whether it closes. */
type Tube = readonly [color: string, path: readonly P2[], closed?: boolean]

const PINK = '#ff4fa8'
const BLUE = '#36ccff'
const AMBER = '#ffb52e'
const RUBY = '#ff4a36'
const LIME = '#7dff6a'
const MILK = '#fff1d8'

const bow = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
  n = 12,
): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]
  })
const wave = (x: number, y: number, h: number): P2[] =>
  Array.from({ length: 9 }, (_, i) => [
    x + Math.sin((i / 8) * Math.PI * 2) * 0.22,
    y + (i / 8) * h,
  ])
const TAU = Math.PI * 2

/** Signs of glass and light, each about 4 m wide round the middle. */
export const NEONS = {
  bowl: [
    [RUBY, [...bow(0, 0, 1.8, 1.7, Math.PI, TAU), [-1.8, 0]]],
    [AMBER, bow(0, 0.02, 1.62, 0.34, 0, TAU, 16)],
    [MILK, wave(-0.8, 0.6, 1.3)],
    [MILK, wave(0, 0.7, 1.5)],
    [MILK, wave(0.8, 0.6, 1.3)],
    [
      BLUE,
      [
        [0.5, 0.3],
        [2.1, 2.1],
      ],
    ],
    [
      BLUE,
      [
        [0.8, 0.2],
        [2.4, 1.8],
      ],
    ],
    [
      RUBY,
      [
        [-0.7, -1.85],
        [0.7, -1.85],
      ],
    ],
  ],
  cat: [
    [
      MILK,
      [
        [-1.35, 1.7],
        [-0.72, 1.18],
        [0.12, 1.18],
        [0.75, 1.7],
        [0.82, 0.5],
        ...bow(-0.3, 0.3, 1.1, 0.86, 0, -Math.PI, 12),
        [-1.42, 0.5],
        [-1.35, 1.7],
      ],
    ],
    [PINK, bow(-0.72, 0.42, 0.24, 0.2, 0.2, Math.PI - 0.2, 6)],
    [PINK, bow(0.12, 0.42, 0.24, 0.2, 0.2, Math.PI - 0.2, 6)],
    [RUBY, bow(-0.3, 0.12, 0.12, 0.09, 0, TAU, 6)],
    // The paw it waves with, twice.
    [
      AMBER,
      [
        [0.7, -0.6],
        [1.5, 0],
        [1.55, 1],
      ],
    ],
    [AMBER, bow(1.55, 1.36, 0.36, 0.4, 0, TAU, 10)],
    [MILK, bow(-0.3, -1.25, 1.15, 0.72, 0.5, -Math.PI - 0.5, 14)],
    [AMBER, bow(-0.3, -1.1, 0.3, 0.42, 0, TAU, 10)],
  ],
  fish: [
    [
      AMBER,
      [
        ...bow(-0.2, -0.9, 1.7, 1.7, 0.35, Math.PI - 0.3, 12),
        ...bow(-0.2, -0.55, 1.75, 0.6, Math.PI, TAU - 0.4, 10),
        [2, 0.4],
        [1.5, -0.3],
        [2.2, -1.1],
      ],
    ],
    [RUBY, bow(-1, 0, 0.14, 0.14, 0, TAU, 6)],
    [RUBY, bow(-0.6, -0.4, 0.5, 0.7, -0.9, 0.9, 6)],
    [RUBY, bow(0.1, -0.4, 0.5, 0.7, -0.9, 0.9, 6)],
    [BLUE, bow(-1.3, -1.7, 0.5, 0.3, Math.PI, 0, 6)],
    [BLUE, bow(-0.3, -1.7, 0.5, 0.3, Math.PI, 0, 6)],
    [BLUE, bow(0.7, -1.7, 0.5, 0.3, Math.PI, 0, 6)],
  ],
  blossom: [
    ...Array.from({ length: 5 }, (_, i): Tube => {
      const a = Math.PI / 2 + (i / 5) * TAU
      const at = (r: number, d: number): P2 => [
        Math.cos(a + d) * r,
        Math.sin(a + d) * r,
      ]
      return [
        PINK,
        [
          at(0.4, 0),
          at(1.1, 0.46),
          at(1.7, 0.36),
          at(1.9, 0.14),
          at(1.62, 0),
          at(1.9, -0.14),
          at(1.7, -0.36),
          at(1.1, -0.46),
          at(0.4, 0),
        ],
      ]
    }),
    [AMBER, bow(0, 0, 0.3, 0.3, 0, TAU, 8)],
  ],
  cup: [
    [
      LIME,
      [
        [-1.2, 0.5],
        [-1, -1.3],
        [0.7, -1.3],
        [0.9, 0.5],
        [-1.2, 0.5],
      ],
    ],
    [LIME, bow(0.95, -0.35, 0.65, 0.55, 1.3, -1.5, 8)],
    [MILK, wave(-0.6, 0.8, 1.1)],
    [MILK, wave(0.3, 0.8, 1.1)],
    [
      PINK,
      [
        [-1.6, -1.7],
        [1.3, -1.7],
      ],
    ],
  ],
} satisfies Record<string, readonly Tube[]>
export type Neon = keyof typeof NEONS

function glass(b: Bag, far: boolean, look: Neon) {
  if (!far) {
    // A dark board behind, so that the tubes read by day as well.
    b.box('#1d1c3c', 0.1, 0, -0.16, 4.9, 4.7, 0.14)
    for (const s of [-1, 1]) {
      b.box(BRASS, 0.1, s * 2.4, -0.14, 5.1, 0.14, 0.22)
      b.box(BRASS, 0.1 + s * 2.5, 0, -0.14, 0.14, 4.9, 0.22)
    }
  } else b.box('#1d1c3c', 0.1, 0, -0.16, 5, 4.8, 0.2)
  b.glow = 0.62
  for (const [color, path] of NEONS[look] as readonly Tube[]) {
    const every = far ? 3 : 1
    const few = path.filter((_, i) => i % every === 0 || i === path.length - 1)
    pipe(
      b,
      color,
      few.map(([x, y]) => [x, y, 0.04] as const),
      far ? 0.14 : 0.085,
      far ? 3 : 4,
    )
  }
  b.glow = 0
}

const LIGHT: Record<Neon, string> = {
  bowl: '#ff7a4a',
  cat: '#ffd9a0',
  fish: '#ffa64a',
  blossom: '#ff6ab4',
  cup: '#8dff7a',
}

/** Hangs signs over the pavement, square to whoever drives by. */
export function neons(stage: Stage) {
  for (const [s, side, look, up] of [
    [94, 1, 'blossom', 6.6],
    [112, 1, 'bowl', 6.8],
    [129, 1, 'cat', 6.6],
    [146, 1, 'cup', 6.8],
    [168, 1, 'fish', 6.4],
    [240, -1, 'cup', 7],
    [276, 1, 'blossom', 7.4],
    [312, -1, 'cat', 7.4],
    [338, 1, 'bowl', 7.2],
    [1290, -1, 'fish', 6.8],
    [1316, -1, 'blossom', 6.8],
    [1346, 1, 'cat', 7],
  ] as const) {
    const p = stage.sample(s)
    const lat = side * (reach(p, side) + 1.7)
    const at = { ...stage.onRoad(s, lat), y: p.y + up }
    stage.stand(at, (b, far) => {
      glass(b, far, look)
      // It hangs from a mast that stands behind it.
      const x = side * 2.9
      b.tube(DUSK, x, -up - 0.4, -0.2, 0.2, x, 3, -0.2, 0.14, far ? 4 : 7)
      if (far) return
      b.box(DUSK, x / 2, 2.62, -0.2, 6, 0.14, 0.14)
    })
    stage.lamp(at, LIGHT[look], 12, 1.1, 0)
  }
}
