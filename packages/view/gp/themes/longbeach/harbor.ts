import { SEA0, SEA1 } from '../../../../gp/courses/longbeach'
import { reach } from '../../land'
import { type Bag, hash, ink } from '../../mesh'
import { pick } from '../../course'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import type { SignLook } from '../../signs'
import type { Stage } from '../../stage'
import { boat, palm } from '../../town'
import { FLOW, type Sheet } from '../../water'
import {
  bar,
  BUTTER,
  CHROME,
  CORAL,
  CREAM,
  MAT,
  NAVY,
  off,
  PINK,
  RED,
  some,
  spot,
  TURQ,
  WHITE,
} from './kit'
import { loft } from './shops'
import { bulb } from './timber'
import { BED } from './ground'
import { between } from './wave'

type P3 = [number, number, number]

const TIMBER = '#8a5f42'
const board: SignLook = { back: '#0f5f78', edge: '#ffe27a', ink: '#ffffff' }

/** A sign that stands on the bed, for swimmers. */
function below(
  stage: Stage,
  s: number,
  lat: number,
  y: number,
  text: string,
  w: number,
  h: number,
  look: SignLook = board,
) {
  const p = stage.sample(s)
  const [x, , z] = off(p, lat)
  stage.signs.add(text, look, x, y, z, p.yaw, w, h)
  stage.plot.both(s, (b) => {
    b.place(x, 0, z, p.yaw)
    b.wet = 1
    for (const k of [-w * 0.32, w * 0.32])
      b.box(TIMBER, k, (y + p.y) / 2 - 0.6, -0.2, 0.34, y - p.y + 1.6, 0.3)
    b.wet = 0
    b.home()
  })
}

/** A small galleon that will not be making port. */
export function wreck(b: Bag, far: boolean) {
  b.wet = 1
  b.kind = MAT.wood
  // [z, half width at the rail, rail height, keel height]
  const rows: [number, number, number, number][] = [
    [11, 2.3, 7.8, 1.6],
    [8.4, 2.8, 7.1, 0.5],
    [4, 3, 5.2, 0],
    [-1, 3, 4.6, 0],
    [-6, 2.6, 5, 0.1],
    [-9.4, 1.5, 5.9, 0.8],
    [-11.6, 0.12, 6.9, 3],
  ]
  const tones = ['#a8744c', '#7d5438', '#93654a', '#b98a5e']
  const ring = ([z, w, top, low]: (typeof rows)[number], out = 0): P3[] => {
    const side = [
      [0.12, 0],
      [0.72, 0.24],
      [1, 0.6],
      [0.93, 1],
    ].map(([k, u]) => [(w + out) * k, low + (top - low) * u])
    return [
      ...side.map(([x, y]): P3 => [x, y, z]),
      ...[...side].reverse().map(([x, y]): P3 => [-x, y, z]),
    ]
  }
  loft(
    b,
    (j, k) => (k === 3 ? '#6b4630' : tones[(j + Math.min(k, 6 - k)) % 4]),
    rows.map((r) => ring(r)),
  )
  // Its stern: a wall with lit windows, which meets the swimmer first.
  const back = ring(rows[0])
  const wall = back.map(([x, y]): [number, number] => [x, y])
  plate(b, '#93654a', wall, 10.6, 11.1, BUTTER)
  b.kind = MAT.gloss
  for (const y of [4, 6.4]) b.box(BUTTER, 0, y, 11.2, 4.7, 0.24, 0.3)
  if (!far)
    for (const x of [-1.5, 0, 1.5]) {
      b.box(BUTTER, x, 5.2, 11.1, 1.1, 1.5, 0.24)
      b.glow = 0.6
      b.box('#7dffe6', x, 5.2, 11.2, 0.8, 1.2, 0.2)
      b.glow = 0
    }
  b.kind = MAT.wood
  // Rail, ribs that show, and a mast that still reaches the air.
  for (const s of [-1, 1])
    for (let j = 0; j + 1 < rows.length; j++) {
      const [p, q] = [rows[j], rows[j + 1]]
      bar(
        b,
        CORAL,
        [s * p[1] * 0.95, p[2] + 0.1, p[0]],
        [s * q[1] * 0.95, q[2] + 0.1, q[0]],
        0.16,
        4,
      )
    }
  bar(b, '#c79a68', [0, 4, 1.4], [1.5, 15.6, 3.2], 0.34, far ? 4 : 7)
  b.wet = 0
  lathe(
    b,
    '#93654a',
    1.36,
    13.6,
    2.96,
    [
      [0.7, 0],
      [1.05, 1.1],
    ],
    far ? 6 : 9,
  )
  bar(b, '#c79a68', [-3.4, 11.4, 2.2], [5.6, 12.4, 3], 0.2, 4)
  b.kind = MAT.plain
  b.sway = 0.25
  b.box('#2b2a3f', 2.7, 15.1, 3.2, 2.2, 1.3, 0.05)
  b.sway = 0
  if (far) return
  b.wet = 1
  // Treasure: mostly carrots.
  b.box('#7d5438', 3.9, 0.7, 8.6, 1.8, 1, 1.2, { y: 0.4 })
  b.box(BUTTER, 3.9, 1.24, 8.6, 1.86, 0.14, 1.26, { y: 0.4 })
  for (let i = 0; i < 6; i++)
    b.box(
      '#ff8a2e',
      3.4 + i * 0.2,
      1.6 + (i % 2) * 0.12,
      8.6 + (i % 3) * 0.2,
      0.2,
      0.9,
      0.2,
      { z: (i - 3) * 0.24, x: 0.3 },
    )
  b.wet = 0
}

/** The bronze propeller of a much bigger ship. Its hub is a tunnel. */
export function screw(b: Bag, far: boolean) {
  b.wet = 1
  b.kind = MAT.metal
  const n = far ? 12 : 22
  const from = b.pos.length
  hoop(b, '#d9a441', 0, 0, 0, 5, 0.75, 3.4, n)
  hoop(b, '#b9822f', -1.4, 0, 0, 5.35, 1.1, 0.7, n)
  hoop(b, '#f0c465', 1.4, 0, 0, 5.35, 1.1, 0.7, n)
  // hoop() turns on x; the road runs along z.
  b.rework(from, (v) => v.set(-v.z, v.y, v.x))
  const blade = (turn: number, k: number) => {
    const at = b.pos.length
    plate(
      b,
      '#e0ab48',
      [
        [-1.3, 4.7],
        [-2.7 * k, 7.6],
        [-1.9 * k, 9.9],
        [0.6 * k, 10.6],
        [2.5 * k, 8.8],
        [2 * k, 6.4],
        [1.2, 4.7],
      ],
      -0.2,
      0.2,
      '#b9822f',
    )
    b.rework(at, (v) => {
      // Pitch of the blade, then its place round the hub.
      const twist = 0.55
      const [x, z] = [
        v.x * Math.cos(twist) - v.z * Math.sin(twist),
        v.x * Math.sin(twist) + v.z * Math.cos(twist),
      ]
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      v.set(x * c - v.y * s, x * s + v.y * c, z)
    })
  }
  blade(0.12, 1)
  blade(1.36, 1)
  blade(-1.24, 0.72)
  b.kind = MAT.plain
  if (!far) {
    // Lamps that mark the way through.
    b.glow = 0.9
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      ball(
        b,
        '#3ff0ff',
        Math.cos(a) * 4.8,
        Math.sin(a) * 4.8,
        1.9,
        0.2,
        0.2,
        5,
        4,
      )
    }
    b.glow = 0
  }
  b.wet = 0
}

/** Links as long as a kart, from `p` to `q`. */
function chain(b: Bag, far: boolean, p: P3, q: P3, sag: number) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
  const n = Math.round(len / (far ? 3.4 : 1.5))
  b.kind = MAT.metal
  for (let i = 0; i < n; i++) {
    const at = (u: number): P3 => [
      p[0] + (q[0] - p[0]) * u,
      p[1] + (q[1] - p[1]) * u - 4 * sag * u * (1 - u),
      p[2] + (q[2] - p[2]) * u,
    ]
    const a = at((i - 0.12) / n)
    const c = at((i + 1.12) / n)
    if (far) {
      bar(b, '#55606e', a, c, 0.28, 4)
      continue
    }
    // Two sides of a link; every second one is turned on its edge.
    const flat = i % 2
    const run = Math.atan2(c[0] - a[0], c[2] - a[2])
    const [ox, oy, oz] = flat
      ? [Math.cos(run) * 0.36, 0, -Math.sin(run) * 0.36]
      : [0, 0.36, 0]
    for (const s of [-1, 1])
      bar(
        b,
        flat ? '#66717f' : '#55606e',
        [a[0] + ox * s, a[1] + oy * s, a[2] + oz * s],
        [c[0] + ox * s, c[1] + oy * s, c[2] + oz * s],
        0.15,
        4,
      )
  }
  b.kind = MAT.plain
}

function anchor(b: Bag, far: boolean) {
  b.wet = 1
  b.kind = MAT.metal
  b.box('#3d4a63', 0, 3, 0, 0.7, 6.4, 0.7)
  b.box('#3d4a63', 0, 5.4, 0, 3.4, 0.5, 0.5)
  pipe(
    b,
    '#3d4a63',
    [
      [-3, 1.9, 0],
      [-2.2, 0.5, 0],
      [0, -0.1, 0],
      [2.2, 0.5, 0],
      [3, 1.9, 0],
    ],
    0.42,
    far ? 4 : 6,
  )
  for (const s of [-1, 1])
    plate(
      b,
      '#4d5b76',
      [
        [s * 2.1, 1.6],
        [s * 3.8, 1.5],
        [s * 3.3, 3.1],
      ],
      -0.4,
      0.4,
    )
  b.kind = MAT.plain
  b.wet = 0
}

/** Kelp, coral and stars along both sides of the channel. */
/**
 * Sea bed up to the first of the road. The ground itself keeps clear of any
 * road, and water over a hole looks like a white slab.
 */
function shelf(stage: Stage) {
  const list = [764, 768, 772, 776, 780, 783, 786]
  const lats = [-26, -20, -14.5, -9, -4, 1, 6, 10.5, 14.5, 20, 26]
  const top = stage.sample(786).y - 0.1
  stage.plot.both(778, (b) => {
    b.kind = MAT.sand
    b.wet = 1
    const rows = list.map((s, j) => {
      const p = between(stage, s)
      return lats.map((lat, i) => {
        // It rises to the road. Its edges lie under the ground.
        const wide = Math.abs(lat) > 15
        const up = wide ? 0 : (j / (list.length - 1)) ** 1.6
        const bump = up && up < 1 ? hash(i * 7 + j) * 0.9 : 0
        const y = -11.9 + (top + 11.9) * up + bump
        return b.vert(
          p.x - p.nx * lat,
          y,
          p.z - p.nz * lat,
          ink(pick(BED, i * 1.7 + j)),
        )
      })
    })
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i + 1 < lats.length; i++)
        b.quad(rows[j][i], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1])
    b.wet = 0
    b.kind = MAT.plain
  })
}

function garden(stage: Stage) {
  const hues = [CORAL, PINK, '#ff9ec2', '#ffb347', '#8a6fd0', TURQ]
  for (let s = SEA0 + 14; s < SEA1 - 14; s += 3)
    for (const side of [-1, 1]) {
      const seed = s * 1.7 + side * 31
      const p = stage.sample(s)
      const out = 2.6 + hash(seed) * 6
      const lat = side * (reach(p, side) + out)
      const at = stage.site(s, lat, p.y + (out > 4 ? 1 : 0.3))
      const pick = hash(seed * 3)
      stage.stand(at, (b, far) => {
        b.wet = 1
        if (pick < 0.4) {
          // Kelp reaches for the light.
          const tall = Math.min(-p.y - 1.2, 3.4 + hash(seed * 5) * 4)
          for (let k = 0; k < (far ? 2 : 4); k++) {
            const [x, z] = [hash(seed + k) * 2 - 1, hash(seed + k * 3) * 2 - 1]
            const c = some(
              ['#6f9a3a', '#8fb04a', '#4f8a4a', '#b3a13f'],
              seed + k,
            )
            const t = tall * (0.7 + hash(seed + k * 7) * 0.3)
            b.phase = hash(k + seed)
            for (let j = 0; j < 3; j++) {
              b.sway = (0.2 + j * 0.3) * 0.8
              b.box(
                c,
                x + Math.sin(j * 1.9 + k) * 0.16,
                (t * (j + 0.5)) / 3,
                z,
                0.5 - j * 0.1,
                t / 3 + 0.1,
                0.09,
                { y: k * 1.3 + j * 0.5 },
              )
            }
          }
          b.sway = b.phase = 0
        } else if (pick < 0.72) {
          // Branches of coral.
          const c = some(hues, seed * 2)
          const n = far ? 3 : 6
          for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2 + seed
            const h = 1.2 + hash(seed + k) * 1.7
            const [x, z] = [Math.cos(a) * 0.8, Math.sin(a) * 0.8]
            b.tube(c, x * 0.3, 0, z * 0.3, 0.3, x, h, z, 0.17, far ? 4 : 6)
            if (!far) ball(b, c, x, h, z, 0.26, 0.26, 6, 4)
          }
        } else {
          b.lump(some(hues, seed * 4), 0, 0.6, 0, 1.2, 1, 1.1, seed, 0)
          if (!far)
            b.lump(
              some(hues, seed * 6),
              1,
              0.4,
              0.7,
              0.7,
              0.7,
              0.7,
              seed + 2,
              0,
            )
        }
        b.wet = 0
      })
    }
  // Glowing lamps of the deep, so that the way shows at night.
  for (let s = SEA0 + 20, i = 0; s < SEA1 - 10; s += 13, i++) {
    const side = i % 2 ? 1 : -1
    const p = stage.sample(s)
    const at = stage.site(s, side * (reach(p, side) + 1.4), p.y)
    stage.stand(at, (b, far) => {
      b.wet = 1
      b.tube('#5f6f7f', 0, 0, 0, 0.16, 0, 1.4, 0, 0.12, 5)
      b.wet = 0
      b.glow = 0.9
      ball(
        b,
        i % 4 < 2 ? '#35e6ff' : '#ff62c0',
        0,
        1.8,
        0,
        0.5,
        0.5,
        far ? 5 : 8,
        far ? 3 : 5,
      )
      b.glow = 0
    })
    stage.lamp(at, i % 4 < 2 ? '#35d6ff' : '#ff62c0', 13, 1.7, 2.4)
  }
}

/** Floats, buoys and a lifebuoy: the channel as it shows from above. */
function floats(stage: Stage) {
  for (let s = SEA0 + 8, i = 0; s < SEA1 - 8; s += 3, i++)
    for (const side of [-1, 1]) {
      const p = stage.sample(s)
      const [x, , z] = off(p, side * (reach(p, side) + 0.7))
      const c = [CORAL, WHITE, BUTTER, WHITE][i % 4]
      stage.plot.both(s, (b) => bulb(b, c, x, 0.05, z, 0.42))
    }
  for (let s = SEA0 + 22, i = 0; s < SEA1 - 16; s += 26, i++)
    for (const side of [-1, 1]) {
      const p = stage.sample(s)
      const at = stage.site(s, side * (reach(p, side) + 2.6), 0)
      const c = side > 0 ? RED : '#2f9e63'
      stage.stand(at, (b, far) => {
        b.sway = 0.02
        b.kind = MAT.gloss
        lathe(
          b,
          (j) => [c, WHITE, c][j % 3],
          0,
          0,
          0,
          [
            [1.1, -0.7],
            [1.2, 0.4],
            [0.7, 1.5],
            [0.34, 2.8],
          ],
          far ? 6 : 9,
        )
        b.kind = MAT.plain
        b.glow = 1
        ball(b, side > 0 ? '#ff4a3a' : '#4affa0', 0, 3.1, 0, 0.36, 0.36, 6, 4)
        b.glow = b.sway = 0
      })
      stage.lamp(at, side > 0 ? '#ff5a48' : '#4affa0', 11, 1.4, 3)
    }
}

/** A rock with a lamp, off the bow. */
function lighthouse(b: Bag, far: boolean) {
  const n = far ? 8 : 12
  b.kind = MAT.rock
  for (let i = 0; i < 9; i++)
    b.lump(
      some(['#8d8a86', '#a39e97', '#76777c'], i),
      Math.cos(i * 0.7) * (4 + (i % 3) * 3),
      0.6,
      Math.sin(i * 0.7) * (4 + (i % 3) * 3),
      4,
      3 + (i % 3),
      4,
      i,
      0,
    )
  b.kind = MAT.gloss
  // Curved steps, like a wedding cake from 1949.
  lathe(
    b,
    (j) => (j % 2 ? RED : WHITE),
    0,
    2,
    0,
    [
      [4.4, 0],
      [4.2, 3.6],
      [3.5, 3.8],
      [3.2, 8],
      [2.7, 8.2],
      [2.4, 13],
      [2, 13.2],
      [1.8, 17],
    ],
    n,
  )
  b.tube(NAVY, 0, 19, 0, 2.5, 0, 19.5, 0, 2.5, n)
  lathe(
    b,
    NAVY,
    0,
    22.4,
    0,
    [
      [2.3, 0],
      [1.4, 1.1],
      [0, 2],
    ],
    n,
  )
  b.glow = 1
  b.tube('#ffdf8a', 0, 19.5, 0, 1.5, 0, 22.4, 0, 1.5, n, false)
  b.glow = 0
  b.kind = MAT.plain
}

/** Boxes stacked on a hull: 72 m of ship that is in no hurry. */
function freighter(b: Bag, far: boolean) {
  b.kind = MAT.gloss
  const ring = (z: number, w: number, top: number): P3[] => [
    [w * 0.7, -2, z],
    [w, 5, z],
    [w, top, z],
    [-w, top, z],
    [-w, 5, z],
    [-w * 0.7, -2, z],
  ]
  loft(
    b,
    (j, k) =>
      k === 2 ? '#7f8c99' : k === 0 || k === 4 ? '#c93a34' : '#2f6fb0',
    [
      ring(36, 6, 8),
      ring(30, 7, 8),
      ring(-26, 7, 8),
      ring(-34, 4, 10),
      ring(-40, 0.1, 11.4),
    ],
  )
  plate(
    b,
    '#2f6fb0',
    ring(36, 6, 8).map(([x, y]) => [x, y]),
    35.8,
    36,
  )
  b.box(WHITE, 0, 14, 28, 12, 12, 7)
  b.kind = MAT.glass
  b.box('#ffd98a', 0, 18.4, 28, 12.3, 1.4, 7.3)
  b.kind = MAT.metal
  const hues = [CORAL, TURQ, BUTTER, '#4f7fd0', '#ff9ec2', '#6fbf73', '#e6e1d6']
  for (let i = 0; i < 8; i++)
    for (let k = 0; k < (far ? 1 : 2); k++) {
      const h = 2 + Math.floor(hash(i * 3 + k) * 3)
      for (let j = 0; j < h; j++)
        b.box(
          some(hues, i * 7 + k * 3 + j),
          far ? 0 : k ? 3.2 : -3.2,
          9.4 + j * 2.7,
          19 - i * 6.2,
          far ? 12 : 5.8,
          2.6,
          5.9,
        )
    }
  b.kind = MAT.plain
  // Smoke stack with a carrot on it.
  b.box(CORAL, 0, 21.6, 29.6, 3, 4, 3)
}

/** Cranes like tall birds, with boxes at their feet. */
export function crane(b: Bag, far: boolean, color: string) {
  b.kind = MAT.metal
  const r = 0.75
  for (const x of [-9, 9])
    for (const z of [-7, 7]) b.box(color, x, 15, z, r * 2, 30, r * 2)
  for (const x of [-9, 9]) b.box(color, x, 14, 0, 1.2, 1.4, 14)
  for (const z of [-7, 7]) b.box(color, 0, 29, z, 20, 1.8, 1.4)
  // The boom looks out over the water, along +z.
  b.box(color, 0, 31, 12, 3, 2, 62)
  b.box(color, 0, 40, -2, 1.6, 18, 1.6)
  bar(b, color, [0, 48, -2], [0, 32, 40], 0.4, 4)
  bar(b, color, [0, 48, -2], [0, 32, -17], 0.4, 4)
  b.box(WHITE, 0, 28.4, 8, 3.4, 3.2, 4)
  if (!far) {
    for (const x of [-9, 9]) {
      bar(b, color, [x, 14, -7], [x, 29, 7], 0.34, 4)
      bar(b, color, [x, 14, 7], [x, 29, -7], 0.34, 4)
    }
    bar(b, '#39424f', [-1, 30, 26], [-1, 17, 26], 0.09, 3)
    bar(b, '#39424f', [1, 30, 26], [1, 17, 26], 0.09, 3)
    b.box(BUTTER, 0, 15.8, 26, 2.8, 2.6, 6)
  }
  b.kind = MAT.plain
  b.glow = 1
  for (const [y, z] of [
    [49.4, -2],
    [32.8, 42],
    [32.8, 20],
    [32.8, -18],
  ])
    b.box('#ff5a48', 0, y, z, 0.9, 0.9, 0.9)
  b.glow = 0
}

function port(stage: Stage) {
  const hues = [CORAL, TURQ, BUTTER, '#4f7fd0', '#ff9ec2', '#6fbf73', '#8a6fd0']
  for (const [i, x] of [-64, -8, 52, 112, 172].entries()) {
    const at = spot(stage, x, 304, { y: 3, face: 180, s: 230 })
    stage.stand(at, (b, far) =>
      crane(b, far, [RED, '#2f7fd0', CORAL, '#2f7fd0', RED][i]),
    )
    stage.lamp(at, '#ffcf8a', 26, 2, 14)
  }
  for (let i = 0; i < 26; i++) {
    const x = -90 + i * 11.6 + hash(i) * 3
    const at = spot(stage, x, 322 + (i % 3) * 9, { y: 3, face: 90, s: 230 })
    const h = 1 + Math.floor(hash(i * 7) * 4)
    stage.stand(at, (b) => {
      b.kind = MAT.metal
      for (let j = 0; j < h; j++)
        b.box(some(hues, i * 5 + j), 0, 2 + j * 3.8, 0, 4, 3.6, 10)
      b.kind = MAT.plain
    })
  }
}

export const ISLES: readonly [x: number, n: number, r: number, seed: number][] =
  [
    [118, -196, 25, 1],
    [30, -178, 22, 2],
    [-62, -168, 24, 3],
    [262, -116, 21, 4],
  ]
/** How far north of an island's middle its fall comes down, and its height. */
const CLIFF = { out: 0.42, high: 11 }

/** An oil island in its best clothes: painted towers, palms, a waterfall. */
function isle(stage: Stage, [x, n, r, seed]: (typeof ISLES)[number]) {
  const s = x > 200 ? 940 : 1010
  const at = spot(stage, x, n, { y: 0, face: 0, s })
  stage.stand(at, (b, far) => {
    const sides = far ? 10 : 18
    b.kind = MAT.sand
    lathe(
      b,
      '#ecd6a2',
      0,
      0,
      0,
      [
        [r + 4, -3],
        [r, 0.7],
        [0, 2],
      ],
      sides,
      seed,
    )
    b.kind = MAT.rock
    for (let i = 0; i < (far ? 9 : 20); i++) {
      const a = (i / (far ? 9 : 20)) * Math.PI * 2
      b.lump(
        some(['#a08a78', '#8d7868', '#b59c86'], i + seed),
        Math.cos(a) * r,
        0.5,
        Math.sin(a) * r,
        3,
        1.8 + hash(i + seed) * 1.6,
        2.6,
        i + seed,
        0,
        '#c9b299',
      )
    }
    // The cliff that the fall comes down.
    const c = CLIFF
    for (const [dx, w, h] of [
      [0, 7, 1],
      [-6, 5, 0.78],
      [6, 5, 0.7],
    ])
      b.lump(
        '#8d7868',
        dx,
        2,
        -r * c.out + 6,
        w,
        c.high * h,
        5.4,
        seed + dx,
        1,
        '#7fb05a',
      )
    b.kind = MAT.stucco
    // Towers with nothing behind the windows.
    const paint = [
      ['#ff9d86', '#fff4dc', TURQ],
      ['#8fd8d2', '#ffffff', CORAL],
      ['#ffd98a', '#ffffff', PINK],
      ['#c9b6ee', '#ffffff', BUTTER],
    ]
    for (const [k, [tx, tz, w, h]] of (
      [
        [-9, 5, 8, 27],
        [8, 7, 7, 20],
        [0.6, 10, 6, 34],
      ] as const
    ).entries()) {
      const [wall, rib, trim] = paint[(seed + k) % 4]
      b.box(wall, tx, h / 2 + 1, tz, w, h, 5)
      b.box(trim, tx, h + 1.5, tz, w + 1, 1, 6)
      const ribs = far ? 2 : 4
      for (let i = 0; i <= ribs; i++)
        b.box(
          rib,
          tx - w / 2 + (i * w) / ribs,
          h / 2 + 1,
          tz - 2.7,
          0.5,
          h,
          0.6,
        )
      if (far) continue
      // A pattern of coloured shells between the ribs.
      for (let y = 4; y < h - 1; y += 3.4)
        for (let i = 0; i < ribs; i++)
          if (hash(y * 3 + i + k * 9 + seed) > 0.42)
            b.box(
              some([trim, rib, BUTTER], y + i),
              tx - w / 2 + ((i + 0.5) * w) / ribs,
              y,
              tz - 2.6,
              w / ribs - 0.7,
              2.2,
              0.3,
            )
      // Lamps at the foot, coloured like sherbet at night.
      b.glow = 1
      b.box(trim, tx, 2.4, tz - 5, w * 0.8, 0.5, 0.5)
      b.glow = 0
    }
    b.kind = MAT.plain
  })
  for (let i = 0; i < 9; i++) {
    const a = hash(i * 3 + seed) * Math.PI * 2
    const q = r * (0.55 + hash(i + seed * 5) * 0.32)
    const t = spot(stage, x + Math.cos(a) * q, n + Math.sin(a) * q, {
      y: 1.4,
      s,
    })
    stage.stand(t, (b, far) => palm(b, far, 9 + hash(i) * 7, i + seed * 4, 1.2))
  }
  for (const [k, c] of [PINK, '#48ecf5', '#ffb347'].entries())
    stage.lamp({ x: x - 9 + k * 9, y: 2, z: -n - r * 0.5 }, c, 22, 2.4, 8)
}

/** Falls and spray of the islands, in the water's own mesh. */
export function falls(sheet: Sheet) {
  for (const [x, n, r] of ISLES) {
    const z = -n - r * CLIFF.out
    const top = CLIFF.high * 0.86
    sheet.drop(x + 3, z + 1.6, x - 3, z + 1.6, top, 1.6, 2.2, 1, FLOW.fall)
    sheet.cut()
  }
}

/** Boats, a lighthouse and one very slow ship. */
function bay(stage: Stage) {
  const light = spot(stage, 246, 118, { y: 0, face: 240, s: 760 })
  stage.stand(light, lighthouse, 1.25)
  stage.lamp(light, '#ffdf9a', 34, 2.6, 22)
  const slow = spot(stage, 332, 26, { y: 0, face: 180, s: 800 })
  stage.stand(slow, freighter, 1.2, Math.PI)
  stage.lamp(slow, '#ffc27a', 30, 2, 16)
  stage.signs.add(
    'SLOW BOAT SHIPPING',
    { back: '#2f6fb0', edge: '#2f6fb0', ink: '#ffffff' },
    332 - 7.2 * 1.2 - 0.25,
    8,
    -26,
    Math.PI / 2,
    46,
    4.6,
    false,
  )
  const sails: [number, number, string, string | undefined, number][] = [
    [232, 74, CORAL, '#ffffff', 1.8],
    [276, 44, TURQ, '#ffe27a', 2],
    [246, -36, RED, '#ffffff', 1.7],
    [150, -128, TURQ, '#ff9ec2', 1.9],
    [84, -122, CORAL, '#ffffff', 1.6],
    [-6, -128, BUTTER, '#7fe0dc', 2],
    [-96, -122, RED, '#ffe27a', 1.8],
    [168, 128, CORAL, '#ffffff', 1.8],
    [74, 138, TURQ, '#ffd1dc', 1.6],
    [30, 164, RED, '#ffffff', 1.7],
    [120, 188, BUTTER, '#ffffff', 1.9],
    [92, 30, TURQ, undefined, 1.8],
    [62, 44, CORAL, undefined, 1.8],
  ]
  for (const [i, [x, n, hull, sail, k]] of sails.entries()) {
    const s = x > 220 ? 800 : n < -100 ? 1040 : n > 100 ? 700 : 600
    const at = spot(stage, x, n, { y: 0, face: i * 67, s })
    stage.stand(at, (b, far) => boat(b, far, WHITE, hull, sail), k)
  }
}

export function* harbor(stage: Stage) {
  const hulk = stage.onRoad(829)
  stage.stand(hulk, wreck)
  stage.signs.add(
    'THE UNSINKABLE TWO',
    { back: '#6b4630', edge: BUTTER, ink: '#ffe9b0' },
    hulk.x - Math.sin(hulk.yaw) * 11.4,
    hulk.y + 7,
    hulk.z + Math.cos(hulk.yaw) * 11.4,
    hulk.yaw,
    4.8,
    1.1,
    false,
  )
  stage.lamp(hulk, '#5fffe0', 13, 1.6, 5)
  yield 'wreck'
  const p = stage.sample(806)
  const [x, , z] = off(p, -8)
  stage.stand({ ...stage.site(806, -8, -5), x, z, yaw: p.yaw }, screw)
  stage.lamp({ x, y: -5, z }, '#3fe6ff', 15, 1.8, 2)
  // From the ship's bow down to an anchor in the sand.
  const foot = stage.site(790, 11.6, stage.sample(790).y)
  stage.stand(foot, anchor, 1.1, 0.5)
  stage.plot.at(764).forEach((b, far) => {
    chain(b, !!far, [129, 8.4, -86], [foot.x, foot.y + 6.6, foot.z], 1.6)
  })
  below(stage, 788, -15.4, -3.4, 'NO SWIMMING', 7.6, 1.7, {
    back: '#fff4dc',
    edge: RED,
    ink: RED,
  })
  below(stage, 799, 15.6, -4.6, 'OCTOPUS CROSSING', 8, 1.7, {
    back: '#ffcf3a',
    edge: '#22304f',
    ink: '#22304f',
  })
  below(stage, 846, 15.2, -4, 'SCHOOL ZONE', 7, 1.7, {
    back: '#ffcf3a',
    edge: '#22304f',
    ink: '#22304f',
  })
  below(stage, 818, 5.2, -6.6, 'WET PAINT', 4, 1.2, {
    back: '#fff4dc',
    edge: TURQ,
    ink: '#22304f',
  })
  below(stage, 872, -15, -3, 'DEEP END', 5.6, 1.6)
  shelf(stage)
  yield 'signs below'
  garden(stage)
  yield 'garden'
  floats(stage)
  yield 'floats'
  port(stage)
  yield 'port'
  bay(stage)
  yield 'bay'
  for (const i of ISLES) {
    isle(stage, i)
    yield 'oil islands'
  }
  stage.signs.add(
    'NOTHING TO SEE HERE',
    { back: '#fff4dc', edge: CORAL, ink: '#22304f' },
    30,
    6.4,
    178 - 25,
    Math.PI,
    18,
    3.6,
  )
}

export { CHROME, CREAM }
