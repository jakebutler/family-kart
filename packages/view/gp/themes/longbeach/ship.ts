import { BAIL, BOW } from '../../../../gp/courses/longbeach'
import { type Bag, hash, hash2, ink } from '../../mesh'
import { fan } from '../../kit'
import { ball, hang, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { bunting, stringLights } from '../../town'
import {
  bar,
  BUTTER,
  CORAL,
  CREAM,
  MAT,
  NAVY,
  type P3,
  RED,
  some,
  TURQ,
  WHITE,
} from './kit'
import { Paint } from './floor'
import { tea } from './tea'

const HULL = '#2c3a64'
const BOOT = '#c93a34'
const FUNNEL = '#ff5238'
const BRASS = '#f0bd4c'
const TEAK = '#cda06e'
/** She lies with her bow to the west. The road runs straight along her: metres
 * from her stern are its station less this. */
const S = BAIL - 8
const EAST = 566 - S
const NORTH = 99
/** Metres right of the road to the middle of the hull, and its half width. */
const MID = -2.6
const HALF = 16.2
const STERN = 15
// She ends with the ramp: slow karts drop steeply.
const STEM = 122

const WEST = -Math.PI / 2
/** A place in the world: metres from her stern, and right of the road. */
const at = (x: number, lat: number) => ({ x: EAST - x, z: -NORTH - lat })

/** Draws in metres from her stern (`x`), right of the road and up. */
const aboard = (b: Bag, draw: () => void) => {
  b.place(EAST, 0, -NORTH, WEST)
  draw()
  b.home()
  b.kind = MAT.plain
}
const P = (x: number, lat: number, y: number): [number, number, number] => [
  lat,
  y,
  -x,
]

const along = (keys: readonly (readonly [number, number])[], x: number) => {
  for (let i = 0; i + 1 < keys.length; i++) {
    const [a, u] = keys[i]
    const [c, v] = keys[i + 1]
    if (x <= c) return u + ((v - u) * Math.max(0, x - a)) / (c - a)
  }
  return keys[keys.length - 1][1]
}
/** The widths below were drawn for a longer bow. */
const BODY = 110
const bow = (x: number) =>
  x < BODY ? x * (124 / BODY) : 124 + ((x - BODY) * 19) / (STEM - BODY)
/** Half width at the deck and at the water, as a share of the full one. */
const wide = (x: number) =>
  along(
    [
      [15, 0.5],
      [17, 0.7],
      [21, 0.88],
      [28, 0.98],
      [36, 1],
      [114, 1],
      [122, 0.95],
      [128, 0.86],
      [133, 0.7],
      [138, 0.43],
      [141, 0.2],
      [143, 0],
    ],
    bow(x),
  )
const slim = (x: number) =>
  along(
    [
      [15, 0],
      [18, 0.06],
      [24, 0.42],
      [34, 0.86],
      [44, 0.97],
      [104, 0.97],
      [116, 0.8],
      [126, 0.46],
      [133, 0.16],
      [137, 0],
      [143, 0],
    ],
    bow(x),
  )
/** Height of the deck edge: the nose sits below the ramp. */
const sheer = (x: number) => (x >= 114 ? 10.9 : 13.7)

/** Half width of the hull at a height, in metres. */
export function beamAt(x: number, y: number) {
  const u = Math.max(0, Math.min(1, (y + 1) / 11))
  const k = slim(x) + (wide(x) - slim(x)) * Math.pow(u, 0.8)
  return k * HALF
}
export const hullMid = MID

const XS = [
  15,
  17,
  21,
  28,
  36,
  48,
  60,
  72,
  84,
  94,
  102,
  108,
  111,
  114,
  115.5,
  117,
  118.4,
  119.6,
  120.6,
  121.4,
  STEM,
]

function hull(stage: Stage) {
  for (let i = 0; i + 1 < XS.length; i++) {
    const [x0, x1] = [XS[i], XS[i + 1]]
    const s = S + (x0 + x1) / 2
    stage.plot.at(s).forEach((b, far) =>
      aboard(b, () => {
        b.kind = MAT.gloss
        const levels = (x: number) => {
          const top = sheer(x)
          return far
            ? [-3, 1.3, 9.6, top]
            : [-3, 1.3, 1.7, 5.4, 9.2, 9.6, top - 0.35, top]
        }
        const tone = far
          ? [BOOT, HULL, WHITE]
          : [BOOT, WHITE, HULL, HULL, BUTTER, WHITE, TEAK]
        const [l0, l1] = [levels(x0), levels(x1)]
        // Her stern lies in the shade of the bridge, and would look like a hole.
        b.glow = x0 < 30 ? 0.09 : 0
        for (let j = 0; j + 1 < l0.length; j++)
          for (const side of [-1, 1]) {
            const c = ink(tone[j])
            const at = (x: number, y: number) =>
              b.vert(
                ...P(x, MID + side * beamAt(x, y), y),
                c,
                0.94 + 0.08 * hash2(i, j + side),
              )
            const v = [
              at(x0, l0[j]),
              at(x1, l1[j]),
              at(x0, l0[j + 1]),
              at(x1, l1[j + 1]),
            ]
            if (side > 0) b.quad(v[0], v[1], v[2], v[3])
            else b.quad(v[1], v[0], v[3], v[2])
          }
        b.glow = 0
        // The deck itself, from rail to rail.
        b.kind = MAT.wood
        const c = ink(some(['#d3a877', '#cba06f', '#dab183'], i))
        const deck = (x: number, side: number) =>
          b.vert(...P(x, MID + side * beamAt(x, 13), sheer(x) - 0.12), c)
        b.quad(deck(x0, -1), deck(x0, 1), deck(x1, -1), deck(x1, 1))
      }),
    )
  }
  // The flat of the stern.
  stage.plot.both(S + 16, (b) =>
    aboard(b, () => {
      b.kind = MAT.gloss
      const y = [-3, 1.3, 5.4, 9.6, 13.7]
      const tone = [BOOT, HULL, HULL, WHITE]
      b.glow = 0.09
      for (let j = 0; j < 4; j++) {
        const c = ink(tone[j])
        const at = (side: number, h: number) =>
          b.vert(...P(STERN, MID + side * beamAt(STERN, h), h), c, 0.96)
        b.quad(at(-1, y[j]), at(1, y[j]), at(-1, y[j + 1]), at(1, y[j + 1]))
      }
      b.glow = 0
      // Cabins with a view of the shops.
      for (const lat of [-3, -1, 1, 3])
        for (const [size, out, tint] of [
          [0.66, 0.03, '#d9b46a'],
          [0.48, 0.07, '#ffdc92'],
        ] as const) {
          b.kind = out > 0.05 ? MAT.glass : MAT.metal
          const v = [0, 1, 2, 3, 4, 5].map((k) => {
            const a = (k / 6) * Math.PI * 2
            const side = MID + lat + Math.cos(a) * size
            return b.vert(
              ...P(STERN - out, side, 4.6 + Math.sin(a) * size),
              ink(tint),
            )
          })
          for (let k = 1; k < 5; k++) b.tri(v[0], v[k], v[k + 1])
        }
      b.kind = MAT.glass
      for (const lat of [-5.4, -1.8, 1.8, 5.4])
        b.box('#ffdc92', MID + lat, 11.4, -STERN, 2.2, 1.8, 0.1)
    }),
  )
}

const PLATES = [1.7, 5.4, 9.2]
/** Half her width on the flat plates that she is drawn with, inside `beamAt`. */
function plateAt(x: number, y: number) {
  const span = (list: number[], v: number) => {
    let i = 0
    while (i + 2 < list.length && v > list[i + 1]) i++
    const [a, b] = [list[i], list[i + 1]]
    return [a, b, (v - a) / (b - a)]
  }
  const [x0, x1, u] = span(XS, x)
  const [y0, y1, v] = span(PLATES, y)
  const low = beamAt(x0, y0) * (1 - u) + beamAt(x1, y0) * u
  const high = beamAt(x0, y1) * (1 - u) + beamAt(x1, y1) * u
  return low + (high - low) * v
}

/** Rows of round windows. They light up at night. */
function portholes(stage: Stage) {
  const round = (b: Bag, x: number, y: number, side: number, r: number) => {
    for (const [q, out, tint, pane] of [
      [r * 1.35, 0.03, '#d9b46a', false],
      [r, 0.07, '#ffdc92', true],
    ] as const) {
      b.kind = pane ? MAT.glass : MAT.metal
      b.phase = pane ? hash(x * 3 + y) : 0
      const v = [0, 1, 2, 3, 4, 5].map((k) => {
        const a = (k / 6) * Math.PI * 2
        const [px, py] = [x + Math.cos(a) * q, y + Math.sin(a) * q]
        const lat = MID + side * (plateAt(px, py) + 0.04 + out)
        return b.vert(...P(px, lat, py), ink(tint))
      })
      for (let k = 1; k < 5; k++)
        if (side > 0) b.tri(v[0], v[k], v[k + 1])
        else b.tri(v[0], v[k + 1], v[k])
    }
    b.phase = 0
  }
  for (const side of [-1, 1])
    for (const y of [4.1, 7.2])
      for (let x = y > 6 ? 19 : 24; x < 118; x += 3.6) {
        if (y > 6 && x > 76 && x < 104) continue
        const [near] = stage.plot.at(S + x)
        aboard(near, () => round(near, x, y, side, 0.52))
      }
  // Tall windows of the saloons in the white strake.
  for (const side of [-1, 1])
    for (let x = 27; x < 112; x += 4) {
      const lat = MID + side * (beamAt(x, 11.4) + 0.02)
      stage.plot.at(S + x).forEach((b, far) => {
        if (far && Math.round(x) % 8 !== 3) return
        aboard(b, () => {
          b.kind = MAT.glass
          b.phase = hash(x + side)
          b.box('#ffdc92', lat, 11.4, -x, 0.1, 1.9, far ? 5 : 2.4)
          b.phase = 0
        })
      })
    }
}

/**
 * Draws something flat that faces +z on a wall at x, y, z which faces `turn`
 * quarter turns to the right of that: 1 is +x, 2 is -z, 3 is -x.
 */
function onWall(
  b: Bag,
  turn: number,
  x: number,
  y: number,
  z: number,
  draw: () => void,
) {
  const from = b.pos.length
  draw()
  const [c, s] = [
    Math.cos((turn * Math.PI) / 2),
    Math.sin((turn * Math.PI) / 2),
  ]
  b.rework(from, (v) =>
    v.set(x + v.x * c + v.z * s, y + v.y, z - v.x * s + v.z * c),
  )
}

/** A round window in a brass rim. */
function porthole(b: Bag, r: number) {
  b.kind = MAT.gloss
  b.tube(BRASS, 0, 0, -0.04, r * 1.34, 0, 0, 0.08, r * 1.24, 10)
  b.kind = MAT.glass
  b.phase = hash(b.pos.length)
  b.tube('#ffdc92', 0, 0, 0.02, r, 0, 0, 0.12, r, 10)
  b.phase = 0
  b.kind = MAT.gloss
}

/** A life ring in coral and white. */
function ring(b: Bag) {
  b.kind = MAT.plain
  for (let k = 0; k < 8; k++) {
    const at = (a: number) =>
      [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.1] as const
    const [p, q] = [at((k / 8) * Math.PI * 2), at(((k + 1) / 8) * Math.PI * 2)]
    bar(b, k % 2 ? CORAL : '#ffffff', p, q, 0.17, 5)
  }
  b.kind = MAT.gloss
}

/** A door of varnished wood with a brass handle. */
function hatch(b: Bag) {
  b.kind = MAT.wood
  b.box('#a5683a', 0, 1.2, 0.05, 1.3, 2.4, 0.14)
  b.kind = MAT.gloss
  b.box(BRASS, 0.44, 1.15, 0.16, 0.14, 0.3, 0.12)
  for (const x of [-0.72, 0.72]) b.box(WHITE, x, 1.25, 0.06, 0.16, 2.6, 0.2)
  b.box(WHITE, 0, 2.52, 0.06, 1.6, 0.18, 0.2)
}

export function funnel(b: Bag, far: boolean) {
  const n = far ? 8 : 14
  // A low plinth that karts drive round, and columns: the camera, which rides
  // behind them, must see over the one and between the others.
  b.kind = MAT.gloss
  b.box(WHITE, 0, 0.5, 0, 4, 1.1, 8)
  b.box(TEAK, 0, 1.1, 0, 4.24, 0.16, 8.24)
  for (const s of [-1, 1])
    for (let i = 0; i < 12; i++) {
      const c = i % 2 ? CREAM : CORAL
      const z = -3.67 + i * 0.667
      b.box(c, s * 2.02, 0.55, z, 0.08, 0.72, 0.667)
      if (i < 6) b.box(c, -1.67 + i * 0.667, 0.55, s * 4.02, 0.667, 0.72, 0.08)
    }
  for (const x of [-1.6, 1.6])
    for (const z of [-3.3, 3.3]) {
      b.tube(WHITE, x, 1.1, z, 0.1, x * 0.9, 5, z * 0.8, 0.1, far ? 4 : 6)
      if (!far) ball(b, BRASS, x, 1.26, z, 0.17, 0.17, 6, 4)
    }
  // A deck chair where it is warm.
  if (!far) {
    b.box(TURQ, 0, 1.6, 2.2, 1.1, 0.1, 1.7, { x: 0.5 })
    b.box(TEAK, 0, 1.4, 2.2, 1.2, 0.4, 0.12)
  }
  b.box(WHITE, 0, 5.05, 0, 4.4, 0.3, 6.2)
  b.box(TURQ, 0, 5.3, 0, 4.7, 0.24, 6.5)
  b.glow = 0.7
  if (!far)
    for (let i = 0; i < 8; i++)
      for (const s of [-1, 1])
        ball(b, '#ffe2a0', s * 2.2, 4.86, -2.8 + i * 0.8, 0.13, 0.13, 5, 3)
  b.glow = 0
  // Raked, oval and far too big.
  const from = b.pos.length
  lathe(
    b,
    (j) => (j >= 5 ? NAVY : FUNNEL),
    0,
    5.3,
    0,
    [
      [2.5, 0],
      [2.7, 0.9],
      [2.9, 4.8],
      [3, 8.6],
      [3.1, 11.8],
      [3.15, 12],
      [3.2, 15.2],
      [2.9, 15.4],
      [2.7, 14],
    ],
    n,
  )
  if (!far)
    for (const y of [7.3, 10.1, 12.9])
      lathe(
        b,
        '#c4321f',
        0,
        y,
        0,
        [
          [3.0, 0],
          [3.16, 0.1],
          [3.16, 0.3],
          [3.0, 0.4],
        ],
        n,
      )
  b.tube(NAVY, 0, 19.3, 0, 2.7, 0, 19.4, 0, 2.7, n)
  // A steam whistle in brass.
  b.tube('#e9b949', 0, 15.9, -3.2, 0.24, 0, 18.9, -3.5, 0.24, 6)
  b.tube('#e9b949', 0, 18.9, -3.5, 0.5, 0, 19.7, -3.6, 0.36, 6)
  b.rework(from, (v) => v.set(v.x, v.y, v.z * 1.2 + (v.y - 5.3) * 0.16))
}

export function lifeboat(b: Bag, far: boolean) {
  const rows: [number, number, number][] = [
    [-3.2, 0.1, 0.7],
    [-2.2, 0.95, 0.1],
    [0, 1.2, 0],
    [2.2, 0.95, 0.1],
    [3.2, 0.1, 0.7],
  ]
  b.kind = MAT.gloss
  const c = ink(WHITE)
  const cover = ink(CORAL)
  const v = rows.map(([z, w, k]) => [
    b.vert(0, k, z, c, 0.8),
    b.vert(-w * 0.8, k + 0.35, z, c, 0.86),
    b.vert(-w, 1.25, z, c),
    b.vert(w * 0.8, k + 0.35, z, c, 0.86),
    b.vert(w, 1.25, z, c),
    b.vert(-w, 1.26, z, cover),
    b.vert(0, 1.75, z, cover, 1.05),
    b.vert(w, 1.26, z, cover),
  ])
  for (let i = 0; i + 1 < v.length; i++) {
    const [q, p] = [v[i], v[i + 1]]
    b.quad(p[1], p[0], q[1], q[0])
    b.quad(p[2], p[1], q[2], q[1])
    b.quad(p[0], p[3], q[0], q[3])
    b.quad(p[3], p[4], q[3], q[4])
    b.quad(p[6], p[5], q[6], q[5])
    b.quad(p[7], p[6], q[7], q[6])
  }
  if (far) return
  for (const z of [-2.4, 2.4]) {
    pipe(
      b,
      '#e8dcc4',
      [
        [-1.9, -1.6, z],
        [-1.8, 1.6, z],
        [-1.1, 2.7, z],
        [0, 2.9, z],
      ],
      0.12,
      4,
    )
    bar(b, '#c9b894', [0, 2.9, z], [0, 1.6, z], 0.04, 3)
  }
}

export function deckChair(b: Bag, color: string) {
  b.kind = MAT.wood
  b.box('#b97c44', 0, 0.3, 0, 0.7, 0.06, 1.2)
  b.kind = MAT.plain
  b.box(color, 0, 0.42, 0.1, 0.62, 0.06, 1.1, { x: 0.1 })
  b.box(color, 0, 0.78, -0.62, 0.62, 0.06, 0.95, { x: -1.05 })
}

/** The aft house: a gate with a row of saloon windows on top. */
function gate(b: Bag, far: boolean) {
  const [l, r] = [-15.6, 10.4]
  const w = r - l
  const mid = (l + r) / 2
  b.kind = MAT.gloss
  for (const x of [l - 1.3, r + 1.3]) {
    b.box(WHITE, x, 3.2, 0, 2.6, 6.8, 6)
    b.box(TURQ, x, 0.5, 0, 2.7, 1, 6.1)
  }
  b.box(WHITE, mid, 8.2, 0, w + 5.2, 3.2, 6)
  b.box(CORAL, mid, 6.75, 0, w + 5.3, 0.3, 6.1)
  b.box(TEAK, mid, 9.95, 0, w + 6, 0.3, 7)
  b.kind = MAT.glass
  const n = far ? 4 : 11
  for (let i = 0; i < n; i++) {
    b.phase = hash(i * 3)
    const x = l + ((i + 0.5) * w) / n
    for (const z of far ? [3.02] : [3.02, -3.02])
      b.box('#ffdc92', x, 8.9, z, (w / n) * 0.7, 1.1, 0.08)
  }
  b.phase = 0
  // Bulbs run round the opening that everybody drives through.
  b.glow = 1
  for (let i = 0; i < (far ? 9 : 26); i++) {
    const x = l + ((i + 0.5) * w) / (far ? 9 : 26)
    b.box(i % 2 ? '#ffb43a' : '#ff5a7a', x, 6.75, 3.2, 0.26, 0.26, 0.26)
  }
  for (const x of [l, r])
    for (let i = 0; i < (far ? 3 : 8); i++)
      b.box(
        '#ffb43a',
        x,
        0.9 + (i * 5.6) / (far ? 3 : 8),
        3.1,
        0.26,
        0.26,
        0.26,
      )
  b.glow = 0
  b.kind = MAT.gloss
  if (far) return
  // Rails and vents on the roof.
  for (const z of [-3.2, 3.2])
    for (const y of [10.6, 11])
      bar(b, WHITE, [l - 2, y, z], [r + 2, y, z], 0.05, 3)
  for (const x of [l + 3, l + 8, r - 4]) {
    pipe(
      b,
      WHITE,
      [
        [x, 10, -1],
        [x, 11.8, -1],
        [x, 12.5, -0.4],
        [x, 12.6, 0.4],
      ],
      (u) => 0.4 + u * 0.35,
      7,
    )
    ball(b, RED, x, 12.6, 0.42, 0.62, 0.62, 7, 4)
  }
}

/** The way up to the sun deck: arrows on the planks and an arch of bulbs. */
function wayUp(stage: Stage) {
  const s0 = BAIL + 37
  const p = stage.sample(s0)
  stage.plot.at(s0).forEach((b, far) => {
    const a = new Paint(stage, b, BAIL)
    a.kind = MAT.road
    for (const [i, d] of [19, 24, 29, 34].entries()) {
      const lat = -5.6 - i * 2.1
      a.layer = 1
      a.arrow('#20304f', d - 0.25, lat, 3.7, 3.5)
      a.layer = 2
      a.arrow('#ffd23c', d, lat, 3, 2.9)
    }
    b.place(p.x, p.y, p.z, p.yaw)
    b.kind = MAT.gloss
    const rim: P3[] = []
    for (let k = 0; k <= 20; k++) {
      const u = (k / 20) * Math.PI
      rim.push([-12 - Math.cos(u) * 3.6, 3.4 + Math.sin(u) * 2.5, 0])
    }
    const post = (x: number): P3 => [x, -0.2, 0]
    pipe(b, '#e2413a', [post(-15.6), ...rim, post(-8.4)], 0.24, far ? 6 : 16)
    b.glow = 1
    b.crisp = true
    for (const [k, q] of rim.entries())
      if (k % (far ? 2 : 1) === 0)
        ball(b, '#ffe9a8', q[0], q[1], 0.32, 0.15, 0.15, 10, 7)
    b.crisp = false
    b.glow = 0
    b.kind = MAT.plain
    b.home()
  })
  stage.signs.add(
    'SUN DECK',
    { back: '#20304f', edge: '#ffd66b', ink: '#fff4dc', lit: true },
    p.x + p.nx * 12 - p.tx * 0.1,
    p.y + 4.9,
    p.z + p.nz * 12 - p.tz * 0.1,
    p.yaw,
    5.4,
    1.2,
  )
  stage.lamps.add(p.x + p.nx * 12, p.y + 5, p.z + p.nz * 12, '#ffd27a', 12, 1)
}

export function* ship(stage: Stage) {
  hull(stage)
  yield 'hull'
  portholes(stage)
  yield 'portholes'
  const { plot, signs } = stage
  // Funnels.
  for (const [i, s] of [52, 72, 92].map((d) => BAIL + d).entries())
    plot.at(s).forEach((b, far) => {
      const p = stage.sample(s)
      b.place(p.x, 13.7, -NORTH - 0.4, WEST, i === 1 ? 1.06 : 1)
      funnel(b, far === 1)
      b.home()
      b.kind = MAT.plain
    })
  plot.at(S + 30).forEach((b, far) => {
    b.place(at(30, 0).x, 13.7, -NORTH, WEST)
    gate(b, far === 1)
    b.home()
    b.kind = MAT.plain
  })
  signs.add(
    'QUEEN MARY',
    { back: '#26304d', edge: '#ffd66b', ink: '#fff4dc', lit: true },
    at(26.9, 0).x,
    13.7 + 7.7,
    at(0, -2.6).z,
    WEST,
    12.6,
    2.1,
    false,
  )
  // Her name on the stern, and on both sides of the bow.
  const name = { back: HULL, edge: HULL, ink: '#fff4dc', bare: true }
  signs.add(
    'QUEEN MARY',
    name,
    at(14.9, 0).x,
    8.2,
    at(0, MID).z,
    WEST,
    9,
    1.9,
    false,
  )
  signs.add(
    'LONG BEACH',
    name,
    at(14.9, 0).x,
    6.4,
    at(0, MID).z,
    WEST,
    6.6,
    1.4,
    false,
  )
  for (const side of [-1, 1])
    signs.add(
      'QUEEN MARY',
      name,
      at(90, 0).x,
      7.3,
      at(0, MID + side * (beamAt(90, 7.3) + 0.06)).z,
      side > 0 ? Math.PI : 0,
      19,
      3.3,
      false,
    )
  wayUp(stage)
  yield 'funnels'
  // Lifeboats hang along both sides.
  for (const side of [-1, 1])
    for (let k = 0; k < 5; k++) {
      const x = 46 + k * 12.5
      plot.at(S + x).forEach((b, far) => {
        b.place(
          at(x, 0).x,
          side < 0 ? 15.6 : 14.6,
          at(0, MID + side * (HALF + 1.1)).z,
          side > 0 ? Math.PI : 0,
        )
        // Its davits stand on the deck side.
        const from = b.pos.length
        lifeboat(b, far === 1)
        b.rework(from, (v) => v.set(-v.z, v.y, v.x))
        b.home()
        b.kind = MAT.plain
      })
    }
  yield 'boats'
  // Chairs, passengers and lamps along the promenade.
  for (let x = 38, i = 0; x < 106; x += 2.1, i++) {
    const s = S + x
    const [near, far] = plot.at(s)
    const lat = 11.9
    if (i % 7 < 4) {
      near.place(at(x, 0).x, 13.6, at(0, lat).z, 0.2)
      deckChair(near, [CORAL, TURQ, BUTTER, '#ff9ec2'][i % 4])
      near.home()
    } else
      for (const [b, l] of [
        [near, false],
        [far, true],
      ] as const) {
        b.place(at(x, 0).x, 13.6, at(0, lat - 0.4).z, 0)
        // They look at the road.
        fan(b, 0, 0, 0, i * 3.1, l)
        b.home()
      }
    near.kind = far.kind = MAT.plain
  }
  yield 'promenade'
  mast(stage)
  sunDeck(stage)
  yield 'sun deck'
  for (let x = 40; x < 112; x += 17) {
    stage.lamp({ ...at(x, 11), y: 14 }, '#ffcf80', 13, 1, 4)
    stage.lamp({ ...at(x + 8, -14), y: 14 }, '#ffcf80', 13, 1, 6)
  }
  gangway(stage)
  ramp(stage)
  yield* tea(stage)
}

/** Two masts with a rope of signal flags from stem to stern. */
function mast(stage: Stage) {
  const flags = ['#e5382f', BUTTER, '#2f7fd0', WHITE, TURQ]
  const tops: [number, number][] = [
    [33, 34],
    [108, 38],
  ]
  for (const [back, top] of tops)
    stage.plot.at(S + back).forEach((b, far) => {
      const { x } = at(back, 0)
      const z = at(0, -17.4).z
      b.kind = MAT.gloss
      b.tube(WHITE, x, 13, z, 0.42, x, top, z, 0.2, far ? 5 : 8)
      b.box(WHITE, x, top - 8, z, 0.3, 0.3, 7)
      b.box(CORAL, x, top - 5, z, 1.7, 1.1, 1.7)
      b.glow = 1
      ball(b, '#ffcf6a', x, top + 0.3, z, 0.4, 0.4, 6, 4)
      b.glow = 0
      b.kind = MAT.plain
    })
  const place = (
    x: number,
    y: number,
    lat: number,
  ): [number, number, number] => [at(x, 0).x, y, at(0, lat).z]
  const funnels = [57.6, 77.6, 97.6].map((x) => place(x, 32.6, 0.6))
  const line: [number, number, number][] = [
    place(33, 34, -17.4),
    ...funnels,
    place(108, 38, -17.4),
  ]
  for (let i = 0; i + 1 < line.length; i++) {
    const s = S + EAST - (line[i][0] + line[i + 1][0]) / 2
    const [near, far] = stage.plot.at(s)
    bunting(near, line[i], line[i + 1], {
      sag: 1.6,
      n: 14,
      colors: flags,
      size: 0.9,
    })
    pipe(far, CREAM, hang(line[i], line[i + 1], 1.6, 3), 0.1, 3)
    // At night she is drawn in bulbs from end to end.
    const up = (p: readonly number[]): [number, number, number] => [
      p[0],
      p[1] + 1.1,
      p[2],
    ]
    for (const [b, n, size] of [
      [near, 22, 0.24],
      [far, 9, 0.42],
    ] as const)
      stringLights(b, up(line[i]), up(line[i + 1]), {
        sag: 1.4,
        n,
        colors: ['#ffe3a0', '#fff1cf'],
        size,
      })
  }
}

/** The house below the sun deck: a wall of windows beside the promenade. */
function sunDeck(stage: Stage) {
  for (let x = 50; x < 115; x += 4) {
    const s = S + x
    stage.plot.at(s).forEach((b, far) =>
      aboard(b, () => {
        b.kind = MAT.gloss
        // Outer wall and the edge that carries the rail.
        b.box(WHITE, -15.6, 15.3, -x - 2, 0.3, 3.4, 4)
        b.box(CORAL, -9.1, 17, -x - 2, 0.24, 0.5, 4)
        if (far) return
        b.tube(WHITE, -9.1, 13.7, -x, 0.14, -9.1, 17, -x, 0.14, 6)
        b.box(TURQ, -15.44, 14, -x - 2, 0.06, 0.7, 4)
        const k = ((x - 50) / 4) % 4
        const z = -x - 2
        if (k === 1) onWall(b, 1, -15.45, 13.62, z, () => hatch(b))
        else
          for (const d of k === 3 ? [-1.3, 1.3] : [-1, 1])
            onWall(b, 1, -15.45, 15.6, z + d, () => porthole(b, 0.42))
        if (k === 3) onWall(b, 1, -15.45, 15.3, z, () => ring(b))
      }),
    )
  }
}

/** Ropes and a striped awning where the hops meet the ship. */
function gangway(stage: Stage) {
  for (let s = BAIL + 1; s < BAIL + 21; s += 5) {
    const p = stage.sample(s)
    const q = stage.sample(s + 5)
    // How far the next pair of posts stands above this one.
    const climb = q.y - p.y
    stage.plot.at(s).forEach((b, far) => {
      b.place(p.x, p.y, p.z, p.yaw)
      const l = p.leftW + 0.6
      const r = p.rightW + 0.6
      for (const x of [-l, r]) {
        b.box(WHITE, x, 2.4, 0, 0.24, 6, 0.24)
        if (far) continue
        b.box(BUTTER, x, 5.5, 0, 0.42, 0.24, 0.42)
        if (s < BAIL + 16)
          b.box(WHITE, x, 5.36 + climb / 2, -2.5, 0.16, 0.18, 5.04, {
            x: Math.atan2(climb, 5),
          })
      }
      const n = far ? 2 : 8
      const wide = (l + r) / n + 0.05
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n - 0.5
        const x = -l + ((i + 0.5) * (l + r)) / n
        // The outer edges rest on the posts.
        const y = 7 - 5.4 * u * u
        const z = -u * 0.6
        b.box(i % 2 ? CREAM : CORAL, x, y, -1.7, wide, 0.14, 3.4, { z })
        if (!far) b.box(WHITE, x, y - 0.17, 0, wide, 0.2, 0.2, { z })
      }
      b.home()
    })
  }
}

/** The ramp off the bow: white, with chevrons that point out to sea. */
function ramp(stage: Stage) {
  for (let s = BOW - 14; s < BOW; s += 2) {
    const [p, q] = [stage.sample(s), stage.sample(s + 2)]
    stage.plot.both(s, (b) => {
      b.kind = MAT.gloss
      for (const side of [-1, 1]) {
        const c = ink(Math.floor(s / 2) % 2 ? WHITE : CORAL)
        const lat = side * (side < 0 ? p.leftW + 0.5 : p.rightW + 0.5)
        const v = [p, q].flatMap((r) => [
          b.vert(r.x - r.nx * lat, 10.8, r.z - r.nz * lat, c, 0.8),
          b.vert(r.x - r.nx * lat, r.y, r.z - r.nz * lat, c),
        ])
        if (side < 0) b.quad(v[0], v[1], v[2], v[3])
        else b.quad(v[1], v[0], v[3], v[2])
      }
      b.kind = MAT.plain
    })
  }
  // The edge that everybody leaves by.
  const p = stage.sample(BOW)
  stage.plot.both(BOW - 1, (b) => {
    b.place(p.x, p.y, p.z, p.yaw)
    const w = p.leftW + p.rightW + 1
    const mid = (p.rightW - p.leftW) / 2
    b.kind = MAT.gloss
    b.box(WHITE, mid, -2.6, 0.2, w, 5.2, 0.4)
    b.box(RED, mid, -0.24, 0, w + 0.4, 0.5, 0.8)
    b.glow = 1
    for (let i = 0; i <= 20; i++)
      b.box(
        i % 2 ? '#ffb43a' : '#ff5a7a',
        mid - w / 2 + (i / 20) * w,
        -0.24,
        -0.46,
        0.26,
        0.26,
        0.2,
      )
    b.glow = 0
    b.home()
    b.kind = MAT.plain
  })
}
