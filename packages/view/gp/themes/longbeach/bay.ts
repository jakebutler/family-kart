import { BAIL } from '../../../../gp/courses/longbeach'
import { type Bag, hash, ink } from '../../mesh'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { clone } from './clones'
import { boat, palm } from '../../town'
import {
  bar,
  BUTTER,
  CORAL,
  CYAN,
  MAT,
  NAVY,
  type P3,
  PINK,
  RED,
  some,
  spot,
  TURQ,
  WHITE,
} from './kit'
import { letterTube } from './pike'

/** The harbor: cranes, a ship full of boxes, islands in fancy dress, sails. */

const BOXES = [CORAL, TURQ, BUTTER, '#4f7fd0', '#ff9ec2', '#6fbf73', '#8a6fd0']

/** A container with ribs, along z. */
const crate = (
  b: Bag,
  _far: boolean,
  c: string,
  x: number,
  y: number,
  z: number,
) =>
  clone(
    b,
    `crate ${c}`,
    6,
    (bag, level) => freight(bag, level > 1, c, 0, 0, 0),
    {
      x,
      y,
      z,
    },
  )

function freight(
  b: Bag,
  far: boolean,
  c: string,
  x: number,
  y: number,
  z: number,
) {
  b.kind = MAT.metal
  b.box(c, x, y + 1.3, z, 2.44, 2.56, 6.06)
  if (far) return
  for (let i = -5; i <= 5; i++)
    for (const s of [-1, 1])
      b.box(c, x + s * 1.24, y + 1.3, z + i * 0.54, 0.08, 2.3, 0.2)
}

/** A crane like a tall bird. Its boom looks out over the water, along +z. */
function crane(b: Bag, far: boolean, color: string) {
  const n = far ? 4 : 10
  const rod = (p: P3, q: P3, r: number, c = color) => bar(b, c, p, q, r, n)
  b.kind = MAT.gloss
  for (const x of [-8, 8]) {
    for (const z of [-7, 7]) {
      rod([x, 1.4, z], [x * 0.86, 31, z * 0.9], 0.62)
      b.kind = MAT.rubber
      if (!far)
        for (const k of [-1, 1])
          b.tube(
            '#22283a',
            x - 0.4,
            0.7,
            z + k,
            0.7,
            x + 0.4,
            0.7,
            z + k,
            0.7,
            18,
          )
      b.kind = MAT.gloss
    }
    rod([x, 14, -7], [x, 14, 7], 0.5)
    rod([x, 1.8, -7], [x, 1.8, 7], 0.5)
    rod([x, 14, -7], [x * 0.88, 30, 6.4], 0.3)
    rod([x, 14, 7], [x * 0.88, 30, -6.4], 0.3)
  }
  for (const z of [-6.4, 6.4]) rod([-7.4, 30.6, z], [7.4, 30.6, z], 0.7)
  // Two beams with a lattice between, and the mast that holds them.
  for (const x of [-1.7, 1.7]) {
    rod([x, 32, -20], [x, 32, 46], 0.42)
    rod([x, 34.6, -20], [x, 34.6, 40], 0.24)
    rod([x, 34.6, 40], [x, 32, 46], 0.24)
    if (!far)
      for (let z = -20; z < 40; z += 4) {
        rod([x, 32, z], [x, 34.6, z + 2], 0.12)
        rod([x, 34.6, z + 2], [x, 32, z + 4], 0.12)
      }
    rod([x, 32, 6], [x * 0.4, 52, 0], 0.4)
    rod([x, 32, -6], [x * 0.4, 52, 0], 0.4)
    rod([x * 0.4, 52, 0], [x, 34.6, 34], 0.13, '#59637d')
    rod([x * 0.4, 52, 0], [x, 34.6, -18], 0.13, '#59637d')
  }
  b.box(WHITE, 0, 36.4, -12, 4.6, 4, 8)
  b.kind = MAT.glass
  b.box('#ffd98a', 0, 29.6, 19, 2.6, 2.4, 2.6)
  b.kind = MAT.steel
  for (const x of [-0.9, 0.9])
    for (const z of [-2, 2])
      rod([x, 31.6, 26 + z], [x, 17.6, 26 + z], 0.05, '#39424f')
  crate(b, far, BUTTER, 0, 14.8, 26)
  b.kind = MAT.plain
  b.glow = 1
  for (const [y, z] of [
    [52.6, 0],
    [33, 46],
    [33, 24],
    [35.4, -20],
  ])
    ball(b, '#ff5a48', 0, y, z, 0.42, 0.42, 8, 5)
  b.glow = 0
}

/** Boxes on a hull: ninety metres of ship that is in no hurry. Bow at -z. */
function freighter(b: Bag, far: boolean) {
  // Metres along, half width at the deck, at the water, and height of the rail.
  const rows = [
    [44, 5.6, 4, 7.5],
    [38, 7, 6, 7.5],
    [-22, 7, 6.6, 7.5],
    [-34, 5.6, 4, 8.6],
    [-42, 2.6, 1.2, 10],
    [-46, 0.2, 0.1, 11],
  ]
  const ring = ([z, w, k, top]: number[]): P3[] => [
    [-w, top, z],
    [-w * 0.99, 3, z],
    [-k, -1, z + (w < 1 ? 5 : 0)],
    [k, -1, z + (w < 1 ? 5 : 0)],
    [w * 0.99, 3, z],
    [w, top, z],
  ]
  const tone = [
    '#2f6fb0',
    '#c93a34',
    '#c93a34',
    '#c93a34',
    '#2f6fb0',
    '#8d99a5',
  ]
  b.kind = MAT.gloss
  for (let j = 0; j + 1 < rows.length; j++) {
    const [p, q] = [ring(rows[j]), ring(rows[j + 1])]
    for (let i = 0; i < 6; i++) {
      const k = (i + 1) % 6
      const c = ink(tone[i])
      const v = [p[k], p[i], q[k], q[i]].map((o) => b.vert(...o, c))
      b.quad(v[0], v[1], v[2], v[3])
    }
  }
  plate(
    b,
    '#2f6fb0',
    ring(rows[0]).map(([x, y]): [number, number] => [x, y]),
    43.8,
    44,
  )
  b.box(WHITE, 0, 13, 37, 11, 12, 6)
  b.box(WHITE, 0, 19.6, 36.4, 14, 1.4, 4)
  b.kind = MAT.glass
  b.box('#ffd98a', 0, 17.4, 36.9, 11.2, 1.5, 6.2)
  b.kind = MAT.gloss
  b.tube(CORAL, 0, 19, 40, 1.4, 0, 24, 41, 1.2, far ? 8 : 20)
  b.tube(NAVY, 0, 23, 40.8, 1.32, 0, 24.4, 41.1, 1.24, far ? 8 : 20)
  for (let i = 0; i < 9; i++) {
    const h = 2 + Math.floor(hash(i * 3) * 3.4)
    for (let k = 0; k < 5; k++)
      for (let j = 0; j < h - (k % 3 === 1 ? 1 : 0); j++) {
        if (far && (k + j) % 2) continue
        const c = some(BOXES, i * 7 + k * 3 + j * 1.7)
        crate(b, true, c, (k - 2) * 2.6, 7.6 + j * 2.62, 28 - i * 6.6)
      }
  }
  b.kind = MAT.plain
}

/** A lamp on a rock, in curved steps, like a cake from 1949. */
function lighthouse(b: Bag, far: boolean) {
  const n = far ? 10 : 40
  b.kind = MAT.rock
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4
    const r = 2 + Math.sqrt(i) * 2.6
    const c = some(['#8d8a86', '#a39e97', '#76777c'], i)
    b.lump(c, Math.cos(a) * r, 0.4, Math.sin(a) * r, 3, 2.4, 3, i, far ? 0 : 2)
  }
  b.kind = MAT.gloss
  lathe(
    b,
    (j) => [WHITE, WHITE, RED, RED, WHITE, WHITE, RED, RED, WHITE][j % 9],
    0,
    1.6,
    0,
    [
      [4.3, 0],
      [4.1, 3.6],
      [3.7, 3.9],
      [3.4, 7.6],
      [3, 7.9],
      [2.8, 11.6],
      [2.5, 11.9],
      [2.3, 15.4],
      [2.1, 15.6],
      [2, 17.4],
    ],
    n,
  )
  b.tube(NAVY, 0, 19, 0, 2.7, 0, 19.4, 0, 2.7, n)
  b.kind = MAT.chrome
  for (let i = 0; i < (far ? 6 : 18); i++) {
    const a = (i / (far ? 6 : 18)) * Math.PI * 2
    const [x, z] = [Math.cos(a) * 2.6, Math.sin(a) * 2.6]
    bar(b, '#dfe7ef', [x, 19.4, z], [x, 20.4, z], 0.04, 5)
  }
  if (!far) hoop(b, '#dfe7ef', 0, 20.4, 0, 2.6, 0.05, 0.05, 30)
  b.kind = MAT.gloss
  lathe(
    b,
    NAVY,
    0,
    22.4,
    0,
    [
      [2.2, 0],
      [1.5, 0.9],
      [0.5, 1.5],
      [0.12, 2.4],
      [0, 2.5],
    ],
    n,
  )
  b.glow = 1
  b.tube('#ffdf8a', 0, 19.5, 0, 1.4, 0, 22.4, 0, 1.4, n, false)
  b.glow = 0
  b.kind = MAT.plain
}

const DRESS = [
  ['#ff9d86', '#fff4dc', TURQ],
  ['#8fd8d2', '#ffffff', CORAL],
  ['#ffd98a', '#ffffff', PINK],
  ['#c9b6ee', '#ffffff', BUTTER],
]

/** East, north and radius of the islands. */
export const ISLES: readonly (readonly [number, number, number])[] = [
  [-124, 8, 26],
  [-372, 112, 24],
  [-392, -36, 28],
]

/**
 * The oil islands of the harbor: drilling towers dressed as holiday flats,
 * with palms and falls, so that nobody ashore has to look at a drill.
 */
function isle(stage: Stage, i: number) {
  const [x, n, r] = ISLES[i]
  const at = spot(stage, x, n, { y: 0, face: 180, s: i ? 820 : BAIL + 60 })
  stage.stand(at, (b, far) => {
    b.kind = MAT.sand
    lathe(
      b,
      '#ecd6a2',
      0,
      0,
      0,
      [
        [r + 5, -2.4],
        [r, 0.9],
        [r * 0.8, 1.6],
        [0, 2],
      ],
      far ? 14 : 40,
      i,
    )
    b.kind = MAT.rock
    const rocks = far ? 14 : 40
    for (let k = 0; k < rocks; k++) {
      const a = (k / rocks) * Math.PI * 2
      const q = r + hash(k * 3) * 2
      const c = some(['#a08a78', '#8d7868', '#b59c86'], k + i)
      const h = 1.1 + hash(k + i) * 1.3
      b.lump(c, Math.cos(a) * q, 0.4, Math.sin(a) * q, 1.9, h, 1.7, k + i, 1)
    }
    for (const [k, [tx, tz, w, h]] of (
      [
        [-9, 3, 8.4, 27],
        [9, 5, 7.6, 21],
        [0.4, -8, 7, 35],
      ] as const
    ).entries())
      tower(b, far, tx, tz, w, h, DRESS[(i + k) % 4], i * 9 + k)
    b.kind = MAT.plain
  })
  for (let k = 0; k < 13; k++) {
    const a = hash(k * 3 + i) * Math.PI * 2
    const q = r * (0.6 + hash(k + i * 5) * 0.3)
    const o = { y: 1.2, face: 0, s: at.s }
    const t = spot(stage, x + Math.cos(a) * q, n + Math.sin(a) * q, o)
    stage.stand(t, (b, far) =>
      palm(b, far, 8 + hash(k) * 5, k + i * 7, 1, k % 3 === 0),
    )
  }
}

/** A flat with round corners and balconies, and nobody home. */
function tower(
  b: Bag,
  far: boolean,
  x: number,
  z: number,
  w: number,
  h: number,
  [wall, rib, trim]: readonly string[],
  seed: number,
) {
  const n = far ? 3 : 8
  const r = 1.5
  const round: [number, number][] = []
  for (const [k, [cx, cz]] of (
    [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ] as const
  ).entries())
    for (let j = 0; j <= n; j++) {
      const a = ((k + j / n) * Math.PI) / 2
      round.push([
        cx * (w / 2 - r) + Math.cos(a) * r,
        cz * (w / 2 - r) + Math.sin(a) * r,
      ])
    }
  const slab = (c: string, y0: number, y1: number, grow: number) => {
    const from = b.pos.length
    const out = round.map(([u, v]): [number, number] => [u * grow, v * grow])
    plate(b, c, out, -y1, -y0, c)
    b.rework(from, (v) => v.set(x + v.x, -v.z, z + v.y))
  }
  b.kind = MAT.stucco
  slab(wall, 1, h, 1)
  b.kind = MAT.plain
  for (let y = 4, f = 0; y < h - 1; y += 3.2, f++) {
    slab(rib, y, y + 0.3, 1.1)
    if (far) continue
    b.kind = MAT.glass
    for (const [dx, dz, turn] of [
      [0, 1, 0],
      [1, 0, 1],
      [0, -1, 0],
      [-1, 0, 1],
    ])
      for (const k of [-1, 0, 1]) {
        b.phase = hash(seed + f * 5 + k + dx * 3 + dz)
        const [u, v] = [dx * (w / 2 + 0.02), dz * (w / 2 + 0.02)]
        b.box(
          '#ffcf80',
          x + u + (turn ? 0 : k * 1.9),
          y + 1.75,
          z + v + (turn ? k * 1.9 : 0),
          turn ? 0.1 : 1.4,
          1.7,
          turn ? 1.4 : 0.1,
        )
      }
    b.phase = 0
    b.kind = MAT.plain
  }
  slab(trim, h, h + 1, 1.12)
  slab(rib, h + 1, h + 2.4, 0.6)
  b.glow = 1
  slab(trim, 1.1, 1.5, 1.2)
  b.glow = 0
}

/** Glass in waves over a tank as big as a house. */
function aquarium(stage: Stage) {
  const at = spot(stage, -37, 150, { y: 3, face: 118, s: 130 })
  const w = 34
  const top = (u: number) => 9.5 + Math.sin(u * 5.2) * 1.8 + u * 1.5
  stage.stand(at, (b, far) => {
    const n = far ? 12 : 48
    const X = (i: number) => -w / 2 + (i * w) / n
    b.kind = MAT.stucco
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [i / n, (i + 1) / n]
      const y = (top(u0) + top(u1)) / 2
      const c = '#f4f0e6'
      b.kind = MAT.stucco
      b.box(c, (X(i) + X(i + 1)) / 2, y / 2, -8, w / n + 0.02, y, 13)
      b.kind = MAT.gloss
      // A roof that breaks like a wave, over the way in.
      const from = b.pos.length
      b.box(
        i % 6 < 3 ? '#1d8fae' : '#28a3bf',
        0,
        0,
        0,
        Math.hypot(w / n, top(u1) - top(u0)) + 0.05,
        0.5,
        19,
      )
      const lean = Math.atan2(top(u1) - top(u0), w / n)
      b.rework(from, (v) => {
        const [x, h] = [v.x, v.y]
        v.set(
          (X(i) + X(i + 1)) / 2 + x * Math.cos(lean) - h * Math.sin(lean),
          y + 0.3 + x * Math.sin(lean) + h * Math.cos(lean),
          v.z - 6,
        )
      })
    }
    // The big window, lit from inside, with those who live there.
    b.kind = MAT.plain
    b.glow = 0.55
    b.box('#0f7fb0', 0, 4.3, -1.3, 27, 6.6, 0.3)
    b.glow = 0.75
    if (!far)
      for (let i = 0; i < 7; i++)
        b.box('#35b6d8', -12 + i * 3.9, 4.6, -1.2, 0.9, 6, 0.24, { z: 0.24 })
    b.glow = 0.8
    const swims = far ? 6 : 20
    for (let i = 0; i < swims; i++) {
      const c = some(
        ['#ffd24a', '#ff7a3c', '#ff5f9c', '#ffffff', '#8cf0ff'],
        i * 3,
      )
      const [x, y] = [hash(i) * 24 - 12, 1.8 + hash(i * 7) * 5]
      const k = 0.35 + hash(i * 5) * 0.55
      const way = i % 2 ? 1 : -1
      const from = b.pos.length
      ball(b, c, 0, 0, 0, 0.7, 0.42, far ? 6 : 14, far ? 4 : 8)
      plate(
        b,
        c,
        [
          [0.5, 0],
          [1.25, 0.42],
          [1.05, 0],
          [1.25, -0.42],
        ],
        -0.05,
        0.05,
      )
      b.rework(from, (v) =>
        v.set(x + v.x * k * way, y + v.y * k, -0.95 + v.z * 0.2),
      )
    }
    // An octopus that has seen it all.
    const o = '#ff6f8f'
    ball(b, o, 5, 5.4, -0.8, 1.3, 1.5, far ? 8 : 22, far ? 5 : 14)
    for (let i = 0; i < 7; i++) {
      const x = 4.1 + i * 0.3
      const path: P3[] = Array.from({ length: 7 }, (_, j) => [
        x + (i - 3) * j * 0.14 + Math.sin(j * 1.2 + i) * 0.2,
        4.6 - j * 0.42,
        -0.75,
      ])
      pipe(b, o, path, 0.17, far ? 4 : 8)
    }
    b.glow = 0
    for (const x of [4.5, 5.5]) {
      ball(b, WHITE, x, 5.6, 0.3, 0.3, 0.34, 12, 8)
      ball(b, '#20182e', x, 5.52, 0.54, 0.13, 0.17, 10, 6)
    }
    b.kind = MAT.chrome
    for (let i = 0; i <= 6; i++)
      b.box('#e6edf5', -13.5 + i * 4.5, 4.3, -0.4, 0.2, 7, 0.3)
    b.box('#e6edf5', 0, 0.9, -0.4, 27.4, 0.3, 0.4)
    b.box('#e6edf5', 0, 7.8, -0.4, 27.4, 0.3, 0.4)
    b.kind = MAT.plain
    b.glow = 1
    const from = b.pos.length
    letterTube(b, 'AQUARIUM', CYAN, 2, 0.14, far ? 4 : 10, 0)
    b.rework(from, (v) => v.set(v.x, v.y + 9.3, v.z + 3.2))
    b.glow = 0
  })
  stage.signs.add(
    'STAFF FISH ONLY',
    { back: '#0f5f78', edge: BUTTER, ink: '#ffffff' },
    at.x + 14.6,
    4.6,
    at.z - 3,
    at.yaw + Math.PI,
    4.4,
    1,
    true,
  )
  stage.lamp(at, '#48c8ff', 24, 2, 5)
}

/** Sails on the bay, and small boats that nod at the quay. */
function sails(stage: Stage) {
  const list: [number, number, number, number, string?][] = [
    [-82, 52, 1.7, 200, '#fff8ec'],
    [-96, -42, 1.9, 120, '#ff7a63'],
    [-172, -40, 1.6, 60, '#fff8ec'],
    [-190, 44, 1.8, 170, '#ffd66b'],
    [-330, 20, 2.4, 300, '#fff8ec'],
    [-346, 76, 2, 40, '#2fc4bd'],
    [-350, -78, 2.2, 90, '#ff9ec2'],
    [-222, 40, 1.8, 260, '#fff8ec'],
    [-70, 26, 1.1, 90],
    [-70, 14, 1.1, 90],
    [-70, 2, 1.2, 90],
    [-70, -10, 1.1, 90],
    [-70, -22, 1.1, 90],
  ]
  for (const [i, [x, n, size, face, sail]] of list.entries()) {
    const at = spot(stage, x, n, { y: 0, face, s: x < -200 ? 830 : BAIL + 50 })
    const stripe = BOXES[i % BOXES.length]
    stage.stand(at, (b, far) => {
      const from = b.pos.length
      boat(b, far, '#fffaf0', stripe, sail)
      b.rework(from, (v) => v.multiplyScalar(size))
    })
  }
  // The pier they lie at.
  const jetty = spot(stage, -60, 2, { y: 0, face: 90, s: BAIL + 50 })
  stage.stand(jetty, (b, far) => {
    b.kind = MAT.wood
    for (let i = 0; i < 5; i++) {
      const x = 24 - i * 12 - 6
      b.box('#c79a63', x, 1.1, -8, 2, 0.24, 13)
      if (!far)
        for (const z of [-2, -8, -14])
          for (const s of [-1, 1])
            b.tube('#8a5f42', x + s, -3, z, 0.18, x + s, 2.1, z, 0.18, 9)
    }
    b.box('#c79a63', 0, 1.1, 0, 58, 0.24, 2.6)
    b.kind = MAT.plain
  })
}

/** Bells that float, to show ships the way round the wave. */
function buoys(stage: Stage) {
  for (const [i, [x, n]] of [
    [-150, 62],
    [-306, 70],
    [-318, 10],
    [-176, 70],
    [-216, 10],
  ].entries()) {
    const at = spot(stage, x, n, { y: 0, face: 0, s: 800 })
    const c = i % 2 ? '#e2413a' : '#2fae6a'
    stage.stand(at, (b, far) => {
      b.kind = MAT.gloss
      const prof: [number, number][] = [
        [1.1, -0.4],
        [1.5, 0.2],
        [1.4, 0.7],
        [0.6, 1],
        [0.36, 3],
        [0, 3.1],
      ]
      lathe(b, (j) => (j === 1 ? WHITE : c), 0, 0, 0, prof, far ? 8 : 26)
      b.glow = 1
      ball(b, i % 2 ? '#ff5a48' : '#4affa0', 0, 3.4, 0, 0.3, 0.3, 10, 7)
      b.glow = 0
      b.kind = MAT.plain
    })
  }
}

export function* bay(stage: Stage) {
  for (const [i, x] of [-300, -238, -176, -114].entries()) {
    const at = spot(stage, x, 190, { y: 3, face: 180, s: 790 })
    const c = [RED, '#2f7fd0', CORAL, '#2f7fd0'][i]
    stage.stand(at, (b, far) => crane(b, far, c))
    stage.lamp(at, '#ffcf8a', 26, 2, 14)
  }
  yield 'cranes'
  stage.stand(spot(stage, -232, 162, { y: 0, face: 90, s: 790 }), freighter)
  stage.stand(spot(stage, -352, 158, { y: 0, face: 0, s: 790 }), lighthouse)
  yield 'freighter'
  for (let i = 0; i < 22; i++) {
    const x = -318 + (i % 11) * 21
    const at = spot(stage, x, i < 11 ? 214 : 226, { y: 3, face: 180, s: 790 })
    stage.stand(at, (b, far) => {
      for (let k = 0; k < 4; k++)
        for (let j = 0; j < 1 + Math.floor(hash(i * 7 + k) * 4); j++)
          crate(
            b,
            far,
            some(BOXES, i * 5 + j + k * 3),
            k * 3.6 - 5.4,
            j * 2.62,
            0,
          )
      b.kind = MAT.plain
    })
  }
  yield 'boxes'
  for (let i = 0; i < ISLES.length; i++) {
    isle(stage, i)
    yield 'isle'
  }
  aquarium(stage)
  yield 'aquarium'
  sails(stage)
  buoys(stage)
  yield 'sails'
}
