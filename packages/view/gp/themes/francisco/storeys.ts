import { type Bag, hash, KIND } from '../../mesh'
import { reach } from '../../land'
import { ball, hang, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { lantern } from './draw'
import { drum, torii } from './festival'
import { noren } from './houses'
import {
  BRASS,
  CREAM,
  DEEP,
  DUSK,
  GOLD,
  INK,
  PAPER,
  PATINA,
  RED,
} from './palette'

/** One world of the climb. Each has its own wood, paper, light and event. */
export type Storey = {
  key: 'drums' | 'doors' | 'sumo' | 'cats' | 'tea' | 'sky'
  /** Last station. */
  s1: number
  floor: readonly string[]
  /** Light of the floor, where it gets less than the others. */
  glow?: number
  edge: string
  /** Wall above the niches, its band and the wood. */
  wall: string
  band: string
  crest: string
  wood: string
  /** Back wall and floor of the niches. */
  back: string
  /** Colour of every other panel of the back wall, if it differs. */
  panel?: string
  mat: string
  rafters: readonly [string, string]
  lanterns: readonly string[]
  /** Colour of the light at night. */
  light: string
}

export const STOREYS: readonly Storey[] = [
  {
    key: 'drums',
    s1: 578,
    floor: ['#e39a5c', '#d98f52', '#eca66a'],
    edge: '#c2532f',
    wall: CREAM,
    band: RED,
    crest: GOLD,
    wood: '#7a3325',
    back: '#d9482f',
    panel: '#e8c06a',
    mat: '#c98d52',
    rafters: [DEEP, '#c4553b'],
    lanterns: ['#ff5b3a', '#fff0c8'],
    light: '#ff8a4a',
  },
  {
    key: 'doors',
    s1: 650,
    floor: ['#f0cd98', '#e8c38c', '#f6d8a8'],
    edge: '#3f8f86',
    wall: PAPER,
    band: '#2f7f7a',
    crest: PAPER,
    wood: '#3a2a24',
    back: '#23406e',
    mat: '#d9c078',
    rafters: ['#c98d52', '#d9a066'],
    lanterns: ['#ffe9a8', '#ffc95a'],
    light: '#ffd27a',
  },
  {
    key: 'sumo',
    s1: 722,
    floor: ['#ecc28a', '#e3b67c', '#f3cd98'],
    glow: 0.17,
    edge: '#6d3b8b',
    wall: '#f3e6cf',
    band: '#5f3a94',
    crest: PAPER,
    wood: '#4a2f52',
    back: '#f0c65a',
    mat: '#b98a58',
    rafters: ['#8a4a86', '#9d5a98'],
    lanterns: ['#fff6e2', '#c58cff'],
    light: '#e0a8ff',
  },
  {
    key: 'cats',
    s1: 794,
    floor: ['#e0573b', '#d44d33', '#ea654a'],
    edge: '#f0b83a',
    wall: '#d63f28',
    band: '#f0b83a',
    crest: RED,
    wood: '#7a1f16',
    back: '#b92f1f',
    panel: '#c93a26',
    mat: '#e8b84a',
    rafters: [DEEP, '#c4553b'],
    lanterns: ['#ffcf4a', '#fff0c8'],
    light: '#ffb52e',
  },
  {
    key: 'tea',
    s1: 858,
    floor: ['#b9c67c', '#aebc70', '#c4d08a'],
    edge: '#33533c',
    wall: '#f4ecd0',
    band: '#3f7a55',
    crest: '#dff0a8',
    wood: '#5b3a26',
    back: '#e9dfb4',
    panel: '#dbe3a6',
    mat: '#a9b86a',
    rafters: [DEEP, '#c4553b'],
    lanterns: ['#c8f08a', '#fff6d0'],
    light: '#c4ff8a',
  },
  {
    key: 'sky',
    s1: 99999,
    floor: ['#74a2f2', '#6896ea', '#82aef8'],
    glow: 0.16,
    edge: '#ff8fb4',
    wall: '#2f4f9a',
    band: '#ff8fb4',
    crest: PAPER,
    wood: '#1f3270',
    back: '#5f97e6',
    panel: '#79aef0',
    mat: '#4a6cb6',
    rafters: [DEEP, '#c4553b'],
    lanterns: ['#ff9fc8', '#8fe4ff'],
    light: '#ff9ad8',
  },
]
export const storeyAt = (s: number) => STOREYS.find((f) => s < f.s1)!

/** Stations where paper doors open across the road. */
export const DOORS = [594, 610, 626] as const
/** Stations of the red gates before the cats. */
export const GATES = [738, 747, 756, 765, 774, 783] as const
/** How far each pair stands open, 0 to 1. The effects know where the karts are. */
export const opened = DOORS.map(() => 0)
/** Height of the niches in the wall, and how deep they are. */
export const NICHE = { high: 5.4, deep: 3.4 }
/** The ring of the wrestling hall. */
export const RING = { s: 684, half: 14, deep: 9.4, lat: -16.2 }
/** Middle of the shelves in the shrine of cats: metres from the niche floor. */
export const SHELVES = [0.8, 2.3, 3.75] as const

/** Is the wall open here to the wrestling hall? */
export const atRing = (s: number) => Math.abs(s - RING.s) < RING.half

const cloud = (
  b: Bag,
  x: number,
  y: number,
  z: number,
  k: number,
  c = GOLD,
) => {
  for (const [dx, dy, w] of [
    [0, 0, 2.2],
    [-0.5, 0.3, 1.2],
    [0.55, 0.3, 1],
  ])
    b.box(c, x + dx * k, y + dy * k, z, w * k, 0.26 * k, 0.05)
}

/** A cat no bigger than a kart's wheel. Its raised paw belongs to the cast. */
export function tinyCat(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
  coat = '#fffaf2',
) {
  if (far) {
    b.box(coat, x, y + r, z, r * 1.6, r * 2.4, r * 1.4)
    return
  }
  ball(b, coat, x, y + r * 0.8, z, r * 0.86, r * 0.86, 7, 4)
  ball(b, coat, x, y + r * 1.9, z, r * 0.74, r * 0.62, 7, 4)
  for (const s of [-1, 1]) {
    b.cone('#ff9fb4', x + s * r * 0.42, y + r * 2.25, z, r * 0.26, r * 0.5, 4)
    b.box(
      '#2a2030',
      x + s * r * 0.28,
      y + r * 1.98,
      z + r * 0.7,
      r * 0.2,
      r * 0.09,
      0.05,
    )
  }
  b.box('#ff6f8f', x, y + r * 1.8, z + r * 0.76, r * 0.14, r * 0.1, 0.05)
  b.box(RED, x, y + r * 1.36, z + r * 0.1, r * 1.1, r * 0.2, r * 1.1)
  b.box(GOLD, x, y + r * 0.85, z + r * 0.82, r * 0.4, r * 0.62, 0.08)
}

/** Gives what was drawn since `from` a little light of its own. */
function brighten(b: Bag, from: number, glow: number) {
  for (let i = from + 3; i < b.fx.length; i += 4)
    if (b.fx.raw[i] <= 0.5) b.fx.raw[i] = 0.5 + glow / 2
}

/** What fills one bay of the wall, 6 m wide. +z is the road, z < 0 the niche. */
export function furnish(b: Bag, far: boolean, n: number, f: Storey) {
  const from = b.fx.length
  fill(b, far, n, f)
  brighten(b, from, 0.15)
}

function fill(b: Bag, far: boolean, n: number, f: Storey) {
  const { deep, high } = NICHE
  const w = 6.1
  // Every niche has a sill and a lintel in the wood of its storey.
  b.box(f.wood, 0.1, 0.12, -0.12, w, 0.24, 0.3)
  b.box(f.wood, 0.1, high - 0.1, -0.1, w, 0.36, 0.4)
  if (f.key === 'drums') {
    // Red and white cloth below the lintel.
    const k = far ? 2 : 8
    for (let i = 0; i < k; i++)
      b.box(
        i % 2 ? PAPER : RED,
        -2.9 + ((i + 0.5) * w) / k,
        high - 0.75,
        -0.2,
        w / k,
        1,
        0.08,
      )
    if (n % 2 === 0) drum(b, far, 0, 2.5, -2.1, 1.65)
    else {
      for (const [x, y] of [
        [-1.7, 1.3],
        [0.2, 1.3],
        [2.1, 1.3],
      ])
        drum(b, far, x, y, -1.9, 0.85)
      lantern(b, far, -0.8, 4.1, -1.2, 0.5, '#ffb03a')
      lantern(b, far, 1.4, 4.1, -1.2, 0.5, '#ff5b3a')
    }
  } else if (f.key === 'doors') {
    // A night garden behind the paper doors. The doors belong to the cast.
    b.glow = 0.45
    ball(
      b,
      '#ffe9a0',
      n % 2 ? 1.3 : -1.1,
      3.6,
      -deep + 0.05,
      1.05,
      1.05,
      far ? 6 : 14,
      far ? 3 : 7,
    )
    b.glow = 0
    if (n % 3 === 0)
      for (let i = 0; i < 5; i++)
        b.tube(
          '#5fae6a',
          -2.4 + i * 1.1,
          0,
          -2.6 + hash(i) * 1.4,
          0.13,
          -2.2 + i * 1.1,
          5.2,
          -2.6 + hash(i) * 1.4,
          0.1,
          5,
        )
    else if (n % 3 === 1) {
      b.tube('#6b3d2a', 0.4, 0, -2, 0.3, -0.4, 2.6, -2, 0.18, 6)
      for (const [x, y, r] of [
        [-1.2, 2.8, 1],
        [0.6, 3.3, 1.1],
        [0.1, 2.3, 0.7],
      ])
        b.lump('#ff9dbd', x, y, -2, r, r * 0.55, r * 0.7, n + x, 0, '#ffc2d6')
    } else {
      b.lump('#7f93b4', 0.4, 0.2, -2.2, 2, 1.2, 1, n, 0)
      for (const s of [-1, 1]) {
        // Two cranes dance in the snow.
        const x = s * 1.1
        b.tube('#2a2030', x, 0, -1.6, 0.05, x, 1.3, -1.6, 0.05, 4)
        b.box(PAPER, x, 1.6, -1.6, 0.9, 0.5, 0.4, { z: s * 0.2 })
        b.tube(
          PAPER,
          x + s * 0.3,
          1.8,
          -1.6,
          0.12,
          x + s * 0.1,
          2.9,
          -1.6,
          0.07,
          5,
        )
        b.box('#e02d22', x + s * 0.1, 3, -1.6, 0.24, 0.14, 0.2)
        b.box('#2a2030', x - s * 0.6, 1.5, -1.6, 0.5, 0.3, 0.42, { z: s * 0.4 })
      }
    }
  } else if (f.key === 'cats') {
    if (n % 4 === 2) {
      // One fat cat on a heap of gold.
      tinyCat(b, far, 0.1, 1.2, -1.7, 1.55)
      b.kind = KIND.gloss
      b.glow = 0.1
      b.lump(GOLD, 0.1, 0.2, -1.6, 2.9, 1.3, 1.4, n, far ? 0 : 1)
      b.glow = 0
      b.kind = KIND.plain
      return
    }
    for (const [row, y] of SHELVES.entries()) {
      b.box(GOLD, 0.1, y - 0.1, -1.8, w - 0.3, 0.16, 2)
      const count = far ? 2 : 4
      for (let i = 0; i < count; i++)
        tinyCat(
          b,
          far,
          0.1 + (i - (count - 1) / 2) * (5.6 / count),
          y,
          -1.6,
          0.56,
          ['#fffaf2', '#fffaf2', '#ffd76a', '#ffc2d2', '#4a4458'][
            Math.floor(hash(n * 7 + row * 3 + i) * 5)
          ],
        )
    }
  } else if (f.key === 'tea') {
    noren(b, 0.1, high - 0.3, -0.25, 5.4, '#3f7a55', 5, 1.1)
    if (n % 3 === 0) {
      // An iron kettle over glowing coals.
      b.box('#5b3a26', 0, 0.4, -1.8, 4, 0.8, 2.6)
      b.glow = 0.7
      b.box('#ff7a2e', 0, 0.82, -1.8, 2, 0.1, 1.5)
      b.glow = 0
      b.kind = KIND.gloss
      lathe(
        b,
        '#39404f',
        0,
        1,
        -1.8,
        [
          [0.9, 0],
          [1.45, 0.6],
          [1.35, 1.2],
          [0.5, 1.6],
          [0.2, 1.7],
          [0.2, 1.95],
          [0, 2],
        ],
        far ? 6 : 12,
      )
      b.kind = KIND.plain
      b.tube('#39404f', 1.2, 1.9, -1.8, 0.26, 2.1, 2.5, -1.8, 0.14, 5)
      b.tube('#5b3a26', 0, 3.1, -1.8, 0.08, 0, high, -1.8, 0.08, 4)
    } else if (n % 3 === 1) {
      // A bowl of whipped green tea as big as a bath.
      b.box('#5b3a26', 0, 0.5, -1.7, 4.6, 0.3, 2.6)
      for (const x of [-2, 2]) b.box('#5b3a26', x, 0.2, -1.7, 0.4, 0.5, 2.4)
      b.kind = KIND.gloss
      lathe(
        b,
        (j) => (j < 3 ? '#8a4a34' : '#a5d05a'),
        -0.6,
        0.65,
        -1.7,
        [
          [0.7, 0],
          [1.35, 0.5],
          [1.5, 1.3],
          [1.36, 1.3],
          [1.3, 1.1],
          [0, 1.14],
        ],
        far ? 6 : 13,
      )
      b.kind = KIND.wood
      b.tube('#e8cf8a', 1.7, 0.7, -1.5, 0.42, 1.7, 1.5, -1.5, 0.24, 8)
      b.tube('#e8cf8a', 1.7, 1.5, -1.5, 0.24, 1.7, 2.3, -1.5, 0.22, 8)
      b.kind = KIND.plain
    } else {
      // A little pine in a pot, before a round window.
      b.glow = 0.3
      ball(b, '#fff0c0', 0.1, 3, -deep + 0.1, 1.7, 1.7, far ? 6 : 14, 6)
      b.glow = 0
      b.box(PATINA, 0, 0.5, -1.7, 2.4, 0.8, 1.4)
      b.tube('#6b3d2a', 0, 0.9, -1.7, 0.24, 0.5, 2.3, -1.7, 0.13, 6)
      for (const [x, y, r] of [
        [1.1, 2.6, 1],
        [-0.6, 2, 0.8],
        [0.3, 3.2, 0.7],
      ])
        b.lump('#3f8a4f', x, y, -1.7, r, r * 0.4, r * 0.8, n + y, 0, '#62ad5e')
    }
  } else if (f.key === 'sky') {
    // A painted sky, and a row of paper windmills before it.
    b.glow = 0.3
    if (n % 2)
      ball(
        b,
        '#ffd24a',
        1.2,
        3.4,
        -deep + 0.05,
        1.3,
        1.3,
        far ? 6 : 14,
        far ? 3 : 6,
      )
    b.glow = 0.14
    for (const [x, y, k] of [
      [-1.6, 1.3, 1.1],
      [1.5, 2.2, 1.3],
      [-1, 4.2, 1.1],
    ])
      cloud(b, x, y, -deep + 0.2, k, n % 2 ? PAPER : '#ffd0e2')
    b.glow = 0
    for (const [i, x] of [-2.1, -0.7, 0.8, 2.2].entries()) {
      const y = 2.1 + (i % 2) * 0.9
      b.box(PAPER, x, y / 2, -1.1, 0.09, y, 0.09)
      for (let k = 0; k < (far ? 2 : 4); k++) {
        const a = (k * Math.PI) / 2 + i * 0.5
        const c = ['#ff4f7a', '#ffcf4a', '#36b5e8', '#7dcf5a'][(i + k) % 4]
        const [cos, sin] = [Math.cos(a), Math.sin(a)]
        plate(
          b,
          c,
          [
            [x, y],
            [x + cos * 0.95, y + sin * 0.95],
            [x + cos * 0.62 - sin * 0.6, y + sin * 0.62 + cos * 0.6],
          ],
          -0.96,
          -0.9,
        )
      }
      ball(b, GOLD, x, y, -0.86, 0.14, 0.14, 6, 4)
    }
  } else {
    // Gold folding screens, and rice bales for the winner.
    for (let i = 0; i < 4; i++) {
      b.glow = 0.1
      b.box('#f0c65a', -2 + i * 1.35, 2.2, -2.2, 1.36, 3.4, 0.1, {
        y: i % 2 ? 0.5 : -0.5,
      })
      b.glow = 0
    }
    if (n % 2) {
      b.kind = KIND.wood
      for (const [x, y] of [
        [-1.5, 0.7],
        [0, 0.7],
        [1.5, 0.7],
        [-0.75, 1.85],
        [0.75, 1.85],
        [0, 3],
      ])
        b.tube('#e6cf8a', x, y, -2, 0.7, x, y, -0.5, 0.7, far ? 5 : 9)
      b.kind = KIND.plain
    } else if (!far) {
      b.box(PAPER, -0.5, 2.4, -1.75, 1.7, 0.42, 0.06, { z: 0.35 })
      b.box(PAPER, 0.55, 3.1, -1.75, 1.2, 0.3, 0.06, { z: 0.9 })
      b.box(INK, -1.4, 2.1, -1.75, 0.6, 0.3, 0.06, { z: 0.2 })
      b.box(RED, 0.95, 3.65, -1.73, 0.3, 0.2, 0.06)
    }
  }
}

/** The wrestling ring under its hanging roof, in a hall deep in the tower. */
function ring(b: Bag, far: boolean) {
  b.kind = KIND.sand
  b.box('#d9b27a', 0, 0.45, 0, 9.4, 0.9, 7.6)
  b.kind = KIND.wood
  const n = far ? 10 : 22
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2
    b.box(
      '#f0dca0',
      Math.cos(a) * 3.3,
      0.96,
      Math.sin(a) * 3.3,
      1.05 * (22 / n),
      0.24,
      0.34,
      {
        y: -a + Math.PI / 2,
      },
    )
  }
  b.kind = KIND.plain
  // Its roof hangs from the ceiling, a coloured tassel at each corner.
  lathe(
    b,
    (j) => (j === 0 ? GOLD : '#5f3a94'),
    0,
    7,
    0,
    [
      [6, 0],
      [6, 0.4],
      [3.6, 1.1],
      [0.5, 2.6],
    ],
    4,
    Math.PI / 4,
  )
  b.box(GOLD, 0, 9.6, 0, 5, 0.3, 0.5)
  for (const [x, z, c] of [
    [-1, -1, '#5fc56a'],
    [1, -1, '#ff5b3a'],
    [1, 1, '#ffffff'],
    [-1, 1, '#33304a'],
  ] as const) {
    b.tube(c, x * 4, 7, z * 4, 0.24, x * 4, 5.5, z * 4, 0.34, 6)
    b.cone(c, x * 4, 4.9, z * 4, 0.42, 0.8, 6)
  }
  // Cats on cushions watch every move.
  if (far) return
  for (let i = 0; i < 9; i++) {
    const x = -5.6 + i * 1.4
    b.box(i % 2 ? '#e2472d' : '#5f3a94', x, 0.24, -5, 1.1, 0.3, 1)
    b.cheer = 0.12
    b.phase = hash(i)
    tinyCat(b, false, x, 0.4, -5, 0.5, i % 3 ? '#fffaf2' : '#ffb76a')
    b.cheer = 0
    b.phase = 0
  }
}

/** A paper umbrella seen from below, open side down. */
function umbrella(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  c: string,
) {
  const n = far ? 6 : 12
  const tone = (_j: number, k: number) => (k % 2 ? c : PAPER)
  lathe(
    b,
    tone,
    x,
    y,
    z,
    [
      [1.6, 0],
      [1.1, 0.4],
      [0, 0.9],
    ],
    n,
  )
  // The inside, which is what the karts below look at.
  b.glow = 0.12
  lathe(
    b,
    tone,
    x,
    y,
    z,
    [
      [0, 0.84],
      [1.1, 0.34],
      [1.6, -0.02],
    ],
    n,
  )
  b.glow = 0
  if (!far) b.tube('#5b3a26', x, y - 1.1, z, 0.06, x, y + 1, z, 0.05, 4)
}

/** Names of the storeys, on boards that hang where each one begins. */
export const NAMES: readonly (readonly [
  s: number,
  text: string,
  back: string,
  ink: string,
])[] = [
  [530, '太鼓 DRUM FLOOR', RED, PAPER],
  [580, '襖 PAPER DOORS', '#2f7f7a', PAPER],
  [655, '相撲 SUMO HALL', '#5f3a94', PAPER],
  [729, '招き猫 LUCKY CATS', '#f0b83a', '#7a1f16'],
  [800, 'お茶 TEA TIME', '#3f7a55', '#fff6d0'],
  [864, '空 SKY DECK', '#2f4f9a', '#ffd0e2'],
]

/** Everything that spans the road or stands beside one storey only. */
export function events(stage: Stage) {
  for (const [s, text, back, tint] of NAMES) {
    const at = stage.onRoad(s, 0.6)
    const y = s < 727 ? 8 : 8.4
    stage.signs.add(
      text,
      { back, edge: tint, ink: tint, lit: true },
      at.x,
      at.y + y,
      at.z,
      at.yaw,
      9,
      1.9,
    )
    stage.stand(at, (b, far) => {
      b.box(back, 0, y, -0.12, 9.5, 2.2, 0.16)
      if (far) return
      for (const x of [-4.2, 4.2]) b.box(DUSK, x, y + 2.9, -0.1, 0.1, 3.8, 0.1)
      if (s >= 727) b.box(BRASS, 0, y + 1.3, -0.1, 16.4, 0.3, 0.3)
    })
  }

  // The frames of the great paper doors.
  for (const s of DOORS) {
    const at = stage.onRoad(s)
    stage.stand(at, (b, far) => {
      const wood = '#3a2a24'
      for (const x of [-7.55, 7.7, 11.6]) b.box(wood, x, 3.6, 0, 0.42, 8.4, 0.9)
      for (const y of [6.75, 8.4]) b.box(wood, 0.2, y, 0, 23, 0.36, 0.9)
      // A carved band of waves over the doors.
      b.glow = 0.14
      b.box('#ffe3a0', 0, 7.6, 0, 15, 1.4, 0.16)
      b.glow = 0
      for (let i = 0; i < (far ? 5 : 15); i++)
        ball(
          b,
          i % 2 ? '#2f7f7a' : '#4fae9b',
          -7 + (i * 14) / (far ? 4 : 14),
          7.05,
          0.1,
          0.52,
          0.42,
          far ? 5 : 8,
          4,
        )
    })
  }

  // The wrestling hall.
  const p = stage.sample(RING.s)
  const hall = stage.onRoad(RING.s, RING.lat)
  // Its front looks at the road, which runs to the right of it.
  const site = { ...hall, y: p.y, yaw: stage.site(RING.s, RING.lat).yaw }
  stage.stand(site, (b, far) => {
    const from = b.fx.length
    ring(b, far)
    brighten(b, from, 0.22)
  })
  stage.lamp(site, '#fff0d8', 15, 1.8, 6)

  // A tunnel of red gates in front of the cats.
  for (const s of GATES)
    stage.stand(stage.onRoad(s, 0.6), (b, far) => torii(b, far, 8.1, 9.6))

  // Paper umbrellas hang above the tea room.
  for (const [i, s] of [804, 812, 820, 828, 836, 844, 852].entries()) {
    const o = stage.onRoad(s)
    stage.stand(o, (b, far) => {
      const wire = hang([-7.5, 10, 0], [8.6, 9.4, 0], 0.9, far ? 2 : 8)
      pipe(b, DUSK, wire, far ? 0.06 : 0.04, 3)
      b.tube('#5b3a26', 8.7, 0, 0, 0.2, 8.7, 9.6, 0, 0.14, far ? 3 : 6)
      for (const [k, x] of [-4.6, 0, 4.6].entries()) {
        b.sway = 0.12
        b.phase = hash(i + k * 3)
        umbrella(
          b,
          far,
          x,
          7.9 - (k === 1 ? 0.5 : 0),
          0,
          ['#ff7a9c', '#5fb8d0', '#ffb03a', '#7fbf5a', '#e2472d'][
            (i + k * 2) % 5
          ],
        )
        b.sway = 0
        b.phase = 0
      }
    })
  }

  // Carp streamers fly outside the rail of the sky deck.
  const carp = ['#e2472d', '#3f6fd0', '#ff8fb4', '#ffb03a', '#4fae9b']
  for (const [i, s] of [866, 878, 890, 902, 914].entries()) {
    const q = stage.sample(s)
    stage.stand(stage.onRoad(s, reach(q, 1) + 5.4), (b, far) => {
      b.tube(PAPER, 0, -3, 0, 0.16, 0, 9.6, 0, 0.1, far ? 4 : 6)
      b.glow = 0.3
      ball(b, GOLD, 0, 9.9, 0, 0.42, 0.42, 7, 5)
      b.glow = 0
      for (let k = 0; k < 3; k++)
        streamer(b, far, 8.2 - k * 1.9, 1 - k * 0.16, carp[(i + k) % 5])
    })
  }
}

/** A carp of cloth in the wind, its mouth on a pole at x = 0. */
export function streamer(
  b: Bag,
  far: boolean,
  y: number,
  k: number,
  c: string,
) {
  const n = far ? 5 : 9
  const path = [0, 1, 2, 3, 4].map(
    (i) => [(0.2 + i * 1.2) * k, y - i * 0.13, i * 0.3] as const,
  )
  for (let i = 0; i < 4; i++) {
    const [p, q] = [path[i], path[i + 1]]
    b.sway = 0.12 + i * 0.2
    b.tube(
      i === 0 ? PAPER : c,
      ...p,
      (0.72 - i * 0.1) * k,
      ...q,
      (0.62 - i * 0.1) * k,
      n,
      false,
    )
  }
  b.sway = 0.9
  for (const s of [-1, 1])
    b.box(
      c,
      path[4][0] + 0.5 * k,
      path[4][1] + s * 0.35 * k,
      path[4][2] + 0.1,
      1.2 * k,
      0.4 * k,
      0.1,
      { z: s * 0.4 },
    )
  b.sway = 0.14
  for (const s of [-1, 1]) {
    ball(
      b,
      PAPER,
      0.7 * k,
      y + 0.16 * k,
      0.15 + s * 0.62 * k,
      0.22 * k,
      0.22 * k,
      6,
      4,
    )
    ball(
      b,
      DUSK,
      0.68 * k,
      y + 0.16 * k,
      0.15 + s * 0.78 * k,
      0.12 * k,
      0.12 * k,
      5,
      3,
    )
  }
  b.sway = 0
}
