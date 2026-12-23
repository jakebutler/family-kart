// The jumbo at Gate 7, big enough to race through: in at the tail, down the
// aisle or up the stairs, and out of the open nose.
import { SEGUNDO } from '../../../../gp/courses/segundo'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { lathe } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { blockText } from './movers'
import {
  across,
  type Along,
  between,
  C,
  type Corner,
  fin,
  hull,
  loft,
  type Ring,
  wing,
} from './draw'

const { tail: TAIL, stairs: STAIRS, nose: NOSE, runway: RUNWAY } = SEGUNDO
/** Height of the upper deck above the aisle. */
const UPPER = 4.4

/** The plane is straight although the road into it bends. */
export function hangarLine(stage: Stage) {
  const p = between(stage, 420)
  const line = (s: number): Along => ({
    x: p.x + p.tx * (s - 420),
    y: 25,
    z: p.z + p.tz * (s - 420),
    nx: p.nx,
    nz: p.nz,
  })
  /** A place inside: metres right of the middle, and above the floor. */
  const seat = (s: number, lat: number, up = 0): Site => {
    const o = line(s)
    return {
      x: o.x - o.nx * lat,
      y: o.y + up,
      z: o.z - o.nz * lat,
      yaw: p.yaw,
      s,
      p,
    }
  }
  return { line, seat }
}

const OUT: readonly Corner[] = [
  [0, -4.4],
  [-8, -4.2],
  [-12, -2.2],
  [-13.3, 0.4],
  [-13.5, 2.1],
  [-13.4, 4.4],
  [-12.8, 6.7],
  [-11.1, 9.3],
  [-8, 11.2],
  [-4, 12.1],
  [0, 12.4],
]
const IN: readonly Corner[] = [
  [-12.9, -0.1],
  [-13.1, 2.1],
  [-13, 4.4],
  [-12.3, 6.7],
  [-10.7, 9],
  [-7.8, 10.7],
  [-4, 11.6],
  [0, 11.9],
]
const mirror = (list: readonly Corner[]) => [
  ...list,
  ...list
    .slice(0, -1)
    .reverse()
    .map(([lat, up]) => [-lat, up] as const),
]

const RIND = mirror(OUT)
const LINING = [...mirror(IN)].reverse()

function* skin(stage: Stage) {
  const { line } = hangarLine(stage)
  const n = OUT.length - 1
  // Bands of the livery, from the keel up to the crown.
  const bands = [
    '#a9b4bd',
    '#b6c0c8',
    C.orange,
    C.orange,
    C.white,
    C.teal,
    C.white,
    C.white,
    C.white,
    C.white,
  ]
  const pane = (row: number, k: number) => row === 4 && k % 2 === 1
  loft(
    stage,
    TAIL + 2,
    NOSE,
    2,
    RIND,
    (i, k) => {
      const row = i < n ? i : n * 2 - 1 - i
      if (pane(row, k)) return null
      return { color: bands[row], shade: 0.8 + row * 0.022, kind: KIND.gloss }
    },
    { along: line, far: false },
  )
  loft(
    stage,
    TAIL + 2,
    NOSE,
    4,
    RIND,
    (i) => {
      const row = i < n ? i : n * 2 - 1 - i
      return { color: row === 4 ? '#4b6a86' : bands[row] }
    },
    { along: line, near: false },
  )
  const m = IN.length - 1
  const walls = [
    '#ff9a5c',
    '#ffd2a0',
    '#ffc163',
    '#ffeccd',
    '#fff3dc',
    '#fff3dc',
    '#fffaf0',
  ]
  loft(
    stage,
    TAIL,
    NOSE,
    2,
    LINING,
    (i, k) => {
      const row = i < m ? i : m * 2 - 1 - i
      if (row === 1 && k % 2 === 0) return null
      const rib = k % 8 === 7
      if (row === 6) return { color: '#fff3d0', glow: rib ? 0.2 : 0.75 }
      if (rib) return { color: '#ff9d5c', glow: 0.42, kind: KIND.room }
      return { color: walls[row], glow: 0.42, kind: KIND.room }
    },
    { along: line, far: false },
  )
  loft(
    stage,
    TAIL,
    NOSE,
    4,
    LINING,
    (i) => {
      const row = i < m ? i : m * 2 - 1 - i
      return {
        color: row === 1 ? '#bfe3ee' : walls[row],
        glow: row === 6 ? 0.75 : row === 1 ? 0.5 : 0.42,
        kind: row === 6 ? KIND.plain : KIND.room,
      }
    },
    { along: line, near: false },
  )
  // Frames between the windows, and the floor beside the aisle.
  for (const side of [-1, 1]) {
    const flip = (list: readonly Corner[]) =>
      side < 0 ? list : [...list].reverse().map(([a, b]) => [-a, b] as const)
    loft(
      stage,
      TAIL,
      NOSE,
      4,
      flip([
        [-13, 0.12],
        [-9.5, 0.12],
        [-9.38, -0.02],
      ]),
      (i, k) => ({
        color: (side < 0 ? i === 0 : i === 1)
          ? k % 2
            ? '#6b2a39'
            : '#752f3e'
          : C.yellow,
        glow: (side < 0 ? i === 1 : i === 0) ? 0.9 : 0,
      }),
      { along: line },
    )
    // Lockers for hand luggage.
    yield 'outer skin'
    loft(
      stage,
      TAIL + 6,
      NOSE - 6,
      4,
      flip([
        [-12.6, 5.2],
        [-10.4, 5.4],
        [-9.9, 6.2],
        [-10.4, 7.6],
        [-11.6, 8],
      ]).map(([a, b]) => [a, b] as const),
      (i, k) => {
        const row = side < 0 ? i : 3 - i
        return {
          color:
            row === 0
              ? '#fff3d0'
              : row === 2
                ? k % 3 === 0
                  ? '#f2e6cd'
                  : '#fbf5e8'
                : C.teal,
          glow: row === 0 ? 0.8 : 0.16,
        }
      },
      { along: line, far: false },
    )
  }
}

/** The tail hangs like the peak of a cap over the end of the ramp. */
function hood(stage: Stage) {
  const { line } = hangarLine(stage)
  const at = (s: number, inset: number): Corner[] => {
    const t = Math.min(1, Math.max(0, (TAIL + 4 - s) / 50))
    const w = (13.4 - inset) * Math.sqrt(Math.max(0.0004, 1 - t ** 1.7))
    const low = -2.2 + 13.6 * t ** 0.62
    const top = 12.4 - inset * 0.5 + t * 1.4
    const n = 12
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = Math.PI * (1 - i / n)
      const up = Math.max(low, low + (top - low) * Math.sin(a) ** 0.72)
      return [Math.cos(a) * w, up] as const
    })
  }
  loft(
    stage,
    TAIL - 46,
    TAIL + 4,
    5,
    (s) => at(s, 0),
    (i) => ({
      color: i < 1 || i > 10 ? C.orange : i < 2 || i > 9 ? C.teal : C.white,
    }),
    { along: line },
  )
  loft(
    stage,
    TAIL - 46,
    TAIL + 4,
    5,
    (s) => at(s, 0.5).reverse(),
    (_, k) => ({ color: k % 2 ? '#d9cdb6' : '#e6dbc6', glow: 0.12 }),
    { along: line },
  )
}

/** Fin, wings, engines and wheels. */
function limbs(stage: Stage) {
  const { seat } = hangarLine(stage)
  const z = (s: number) => TAIL - s
  stage.stand(seat(TAIL, 0), (b, far) => {
    fin(
      b,
      C.orange,
      [
        [z(414), 11.8],
        [z(396), 17],
        [z(366), 40],
        [z(346), 40],
        [z(346), 13.4],
      ],
      1.3,
    )
    fin(
      b,
      C.teal,
      [
        [z(368.6), 38],
        [z(366), 40],
        [z(346), 40],
        [z(346), 38],
      ],
      1.5,
    )
    // A sun in dark glasses on both sides.
    const [cz, cy] = [z(363), 27]
    const disc = (color: string, r: number, wide: number, dz = 0, dy = 0) =>
      fin(
        b,
        color,
        Array.from({ length: far ? 10 : 18 }, (_, i, a = 0) => {
          a = (i / (far ? 10 : 18)) * Math.PI * 2
          return [cz + dz + Math.cos(a) * r, cy + dy + Math.sin(a) * r] as const
        }),
        wide,
      )
    disc(C.yellow, 5.4, 1.6)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      const p = (r: number, w: number) =>
        [cz + Math.cos(a + w) * r, cy + Math.sin(a + w) * r] as const
      fin(b, '#ffdf6b', [p(6, -0.13), p(8, 0), p(6, 0.13)], 1.6)
    }
    for (const s of [-1, 1])
      fin(
        b,
        '#20262f',
        [
          [cz + s * 0.3, cy + 1.9],
          [cz + s * 3.9, cy + 1.9],
          [cz + s * 3.5, cy - 0.2],
          [cz + s * 1, cy - 0.2],
        ],
        1.8,
      )
    fin(
      b,
      '#20262f',
      [
        [cz - 4.6, cy + 2.2],
        [cz + 4.6, cy + 2.2],
        [cz + 4.6, cy + 1.7],
        [cz - 4.6, cy + 1.7],
      ],
      1.8,
    )
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (1.2 + (i / 6) * 0.6)
      const q = Math.PI * (1.2 + ((i + 1) / 6) * 0.6)
      const p = (r: number, o: number) =>
        [cz + Math.cos(o) * r, cy + 0.6 + Math.sin(o) * r] as const
      fin(b, '#20262f', [p(3.7, a), p(3.7, q), p(3.1, q), p(3.1, a)], 1.8)
    }
    for (const s of [-1, 1])
      wing(
        b,
        [s * 4, 13.4, z(384), z(352)],
        [s * 31, 17, z(362), z(346)],
        1.5,
        '#dfe5ea',
        '#c2ccd4',
        C.orange,
      )
  })
  for (const s of [-1, 1]) {
    stage.stand(seat(448, 0), (b, far) => {
      const q = (at: number) => 448 - at
      wing(
        b,
        [s * 11, -1.2, q(466), q(424)],
        [s * 55, 5.4, q(424), q(411)],
        3,
        '#e3e8ec',
        '#aeb9c4',
        '#cbd4db',
      )
      fin(
        b,
        C.orange,
        [
          [q(424), 5],
          [q(411), 5],
          [q(402), 14],
          [q(409), 14],
        ],
        0.6,
        s * 55,
      )
      for (const [lat, at, up] of [
        [29, 455, -1.9],
        [43, 440, 0.2],
      ]) {
        const rings: Ring[] = [
          [q(at) - 5, 2.3, 2.3, up],
          [q(at) - 4.2, 2.75, 2.75, up],
          [q(at) + 1.5, 2.7, 2.7, up],
          [q(at) + 5.4, 1.7, 1.7, up],
        ]
        hull(
          b,
          rings,
          far ? 8 : 16,
          (j) => (j === 0 ? '#eef2f5' : j === 1 ? C.orange : '#c9d2d9'),
          s * lat,
        )
        const x = s * lat
        b.tube('#141a24', x, up, q(at) - 4.3, 2.3, x, up, q(at) - 4.36, 2.3, 16)
        // Each fan has a swirl, as on the real thing.
        if (!far)
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2
            b.box(
              i % 3 ? '#59636f' : '#79858f',
              x + Math.cos(a) * 1.35,
              up + Math.sin(a) * 1.35,
              q(at) - 4.4,
              1.8,
              0.34,
              0.1,
              { z: a },
            )
          }
        b.cone('#e8edf0', 0, 0, 0, 0, 0, 3)
        lathe(
          b,
          '#eef2f5',
          x,
          up - 0.6,
          q(at) - 4.6,
          [
            [0.6, 0],
            [0.6, 1.2],
          ],
          6,
        )
        b.box('#dfe5ea', x, up + 3, q(at) + 1.4, 0.5, 2.2, 6)
        b.glow = 0.7
        b.tube(
          '#ff9a4a',
          x,
          up,
          q(at) + 5.38,
          1.3,
          x,
          up,
          q(at) + 5.42,
          1.3,
          10,
        )
        b.glow = 0
      }
      // Wheels as tall as a kart.
      for (const at of [436, 442, 448])
        b.tube(
          '#20262f',
          s * 5.6,
          -4.1,
          q(at),
          1.35,
          s * 7,
          -4.1,
          q(at),
          1.35,
          far ? 7 : 12,
        )
    })
  }
  // The upper deck behind the cockpit.
  stage.stand(seat(466, 0), (b, far) => {
    const q = (at: number) => 466 - at
    const rings: Ring[] = [
      [q(491.5), 5, 2.6, 11.4],
      [q(490), 6, 3.8, 11.6],
      [q(484), 7.4, 5, 11.6],
      [q(470), 7.8, 5.2, 11.4],
      [q(452), 7, 4.2, 11],
      [q(434), 3, 1.2, 11.2],
    ]
    hull(b, rings, far ? 10 : 20, (_, a) =>
      Math.sin(a) < -0.02 ? null : Math.sin(a) > 0.4 ? C.white : C.teal,
    )
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++)
        b.box('#35536f', s * 7.35, 13.6, q(480 - i * 3.4), 0.7, 1.1, 1.3)
      // The eyebrows of the cockpit.
      for (let i = 0; i < 3; i++)
        b.box(
          '#26364a',
          s * (1.2 + i * 1.9),
          14.2 - i * 0.24,
          q(490.6 - i * i * 0.5),
          1.6,
          1.5,
          0.8,
          { x: -0.5, y: -s * i * 0.28 },
        )
    }
  })
}

/** The nose, tipped up like the lid of a box. */
function visor(stage: Stage) {
  const { seat } = hangarLine(stage)
  const hinge = seat(NOSE + 0.5, 0, 12.2)
  stage.plot.at(NOSE + 1).forEach((b, level) => {
    b.place(hinge.x, hinge.y, hinge.z, hinge.yaw, 1, 1.24)
    const mid = -8
    const rings: Ring[] = [
      [-17, 0.4, 0.3, mid - 1.6],
      [-15.6, 4, 3.2, mid - 1.4],
      [-12, 8, 5.8, mid - 0.8],
      [-6.5, 11.6, 7.4, mid - 0.2],
      [0, 13.3, 8.2, mid],
    ]
    const n = level ? 12 : 24
    hull(b, rings, n, (_, a) => {
      const up = Math.sin(a)
      return up < -0.5 ? '#b6c0c8' : up < 0 ? C.orange : C.white
    })
    // Its ribbed inside, seen from the slide.
    for (let j = 0; j + 1 < rings.length; j++)
      for (let k = 0; k < n; k++) {
        const at = (r: Ring, i: number) => {
          const a = (i / n) * Math.PI * 2
          return b.vert(
            Math.cos(a) * r[1] * 0.96,
            r[3] + Math.sin(a) * r[2] * 0.96,
            r[0] + 0.2,
            ink((k + j) % 2 ? '#d9cdb6' : '#e8decb'),
          )
        }
        const v = [
          at(rings[j], k),
          at(rings[j], k + 1),
          at(rings[j + 1], k),
          at(rings[j + 1], k + 1),
        ]
        b.tri(v[0], v[3], v[1])
        b.tri(v[0], v[2], v[3])
      }
    b.home()
  })
  // The rim of the open hold, with lights all round it.
  stage.stand(seat(NOSE, 0), (b, far) => {
    const inner = IN.filter(([, up]) => up > 0)
    const ring = mirror([[-13.2, -0.1], ...inner])
    for (let i = 0; i + 1 < ring.length; i++) {
      const [ax, ay] = ring[i]
      const [bx, by] = ring[i + 1]
      const len = Math.hypot(bx - ax, by - ay)
      b.box(
        i % 2 ? C.yellow : '#262b34',
        (ax + bx) / 2,
        (ay + by) / 2,
        -0.3,
        len + 0.3,
        1,
        1,
        { z: Math.atan2(by - ay, bx - ax) },
      )
      if (far) continue
      b.glow = 1
      b.lump('#fff0b0', ax, ay, -1, 0.3, 0.3, 0.3, i)
      b.glow = 0
    }
  })
}

const SEATS = ['#ff8b3d', '#1fa7a0', '#ffc42e', '#d9551f']
const SKINS = ['#f3d2b0', '#e2b48a', '#c48a62', '#8d5a3c', '#f6e0c8']
const TOPS = ['#e5533d', '#2f7fd0', '#ffc531', '#36a657', '#ef7fb2', '#7a55c4']
const HAIR = ['#3a2a20', '#6b4a2c', '#d9b45c', '#8f8f96', '#20262f', '#a8512f']

/** Two seats and whoever sits there, looking back over the headrest. */
export function row(b: Bag, far: boolean, seed: number, wide = 2) {
  const c = SEATS[Math.floor(seed) % SEATS.length]
  for (let i = 0; i < wide; i++) {
    const x = (i - (wide - 1) / 2) * 1.5
    b.box(c, x, 0.95, 0.1, 1.24, 1.9, 0.34, { x: 0.12 })
    b.box('#fff3dc', x, 1.72, 0.3, 0.9, 0.44, 0.1, { x: 0.12 })
    if (!far) b.box(c, x, 0.55, -0.6, 1.24, 0.36, 1.2)
    const s = seed * 3.7 + i * 1.9
    if (hash(s) < 0.16) continue
    const skin = SKINS[Math.floor(hash(s * 5) * 5)]
    b.phase = hash(s * 7)
    b.cheer = 0.3 + hash(s * 9) * 0.5
    if (far) {
      b.box(skin, x, 2.25, -0.2, 0.6, 0.7, 0.5)
      b.cheer = 0
      continue
    }
    b.box(TOPS[Math.floor(hash(s * 11) * 6)], x, 1.7, -0.36, 0.8, 0.8, 0.46)
    b.box(skin, x, 2.34, -0.2, 0.56, 0.6, 0.52)
    b.box(HAIR[Math.floor(hash(s * 13) * 6)], x, 2.66, -0.28, 0.62, 0.22, 0.6)
    for (const e of [-0.13, 0.13])
      b.box('#1d2333', x + e, 2.4, 0.08, 0.08, 0.1, 0.03)
    if (hash(s * 17) > 0.4)
      for (const e of [-1, 1])
        b.box(skin, x + e * 0.5, 2.5, -0.3, 0.17, 0.9, 0.17, { z: -e * 0.35 })
    b.cheer = 0
  }
}

/** One wall unit of the galley, four metres long, seen from the aisle. */
function unit(b: Bag, far: boolean, n: number) {
  // Local x runs along the aisle, +z looks into it.
  const h = UPPER
  if (n === 0) {
    // Two lavatories, one engaged.
    b.box('#d9e6e4', 0, h / 2, 0, 4, h, 0.2)
    for (const s of [-1, 1]) {
      b.box(C.teal, s, 1.65, 0.12, 1.5, 3.1, 0.12)
      if (far) continue
      b.box('#eef2f5', s, 2.6, 0.2, 0.7, 0.44, 0.06)
      b.glow = 1
      b.box(s > 0 ? '#ff4636' : '#4dff7a', s + 0.45, 1.6, 0.2, 0.26, 0.2, 0.06)
      b.glow = 0
      b.lump('#ffd24a', s - 0.5, 1.5, 0.26, 0.09, 0.09, 0.09, 1)
    }
  } else if (n === 1) {
    // Ovens, and a coffee pot for every hour of the flight.
    b.box('#c4ced6', 0, h / 2, 0, 4, h, 0.2)
    b.box('#8d99a5', 0, 1.2, 0.3, 4, 0.16, 0.7)
    if (!far)
      for (let i = 0; i < 6; i++) {
        const x = -1.6 + (i % 3) * 1.6
        const y = i < 3 ? 2.2 : 3.3
        b.box('#7b8793', x, y, 0.12, 1.3, 0.9, 0.1)
        b.glow = 0.7
        b.box(i % 2 ? '#ffb163' : '#ffd98a', x, y + 0.04, 0.18, 0.9, 0.44, 0.06)
        b.glow = 0
      }
    for (let i = 0; i < (far ? 1 : 3); i++)
      lathe(
        b,
        (j) => (j === 2 ? '#20262f' : j === 1 ? '#c78a4c' : '#eef2f5'),
        -1.2 + i * 1.1,
        1.28,
        0.36,
        [
          [0.24, 0],
          [0.3, 0.24],
          [0.24, 0.5],
          [0.16, 0.62],
        ],
        8,
      )
  } else if (n === 2) {
    // A curtain that never quite closes.
    b.box('#efe5cf', 0, h / 2, -0.1, 4, h, 0.1)
    const folds = far ? 4 : 10
    for (let i = 0; i < folds; i++) {
      b.sway = 0.04
      b.phase = i * 0.2
      b.box(
        i % 2 ? '#ff8b3d' : '#e8702a',
        -1.8 + (3.6 * i) / (folds - 1),
        h / 2 - 0.1,
        i % 2 ? 0.06 : 0.14,
        4 / folds + 0.06,
        h - 0.4,
        0.14,
      )
    }
    b.sway = 0
  } else {
    // A counter with trays, bread rolls and one brave salad.
    b.box('#f3ead6', 0, h / 2, 0, 4, h, 0.2)
    b.box('#b8431f', 0, 0.6, 0.3, 4, 1.2, 0.6)
    b.box('#fff3dc', 0, 1.26, 0.32, 4, 0.12, 0.7)
    if (!far)
      for (let i = 0; i < 4; i++) {
        const x = -1.5 + i
        b.box('#8fb8d6', x, 1.36, 0.34, 0.8, 0.06, 0.5)
        b.lump(
          ['#e2b86a', '#6fbf52', '#e5533d', '#f3d2b0'][i],
          x - 0.14,
          1.5,
          0.36,
          0.2,
          0.14,
          0.16,
          i,
        )
        b.box('#ffffff', x + 0.24, 1.5, 0.3, 0.14, 0.22, 0.14)
      }
    b.box(C.teal, 0, 3.2, 0.12, 3.6, 0.9, 0.06)
  }
  // A lit band above, to steer by.
  b.glow = 0.8
  b.box('#ffd98a', 0, h - 0.12, 0.2, 4, 0.16, 0.12)
  b.glow = 0
}

function* galley(stage: Stage) {
  const { seat, line } = hangarLine(stage)
  const s0 = STAIRS - 4
  for (let i = 0; i * 4 < NOSE - s0 - 2; i++) {
    const s = s0 + 2 + i * 4
    const at = seat(s, 0.52)
    stage.stand({ ...at, yaw: at.yaw + Math.PI / 2 }, (b, far) =>
      unit(b, far, [2, 0, 1, 3, 1, 0, 3][i % 7]),
    )
  }
  yield 'galley units'
  // The back of the wall, its top and its two ends.
  loft(
    stage,
    s0,
    NOSE,
    4,
    [
      [0.42, UPPER],
      [0.42, UPPER + 0.9],
      [0.72, UPPER + 0.9],
      [0.72, UPPER],
      [1.78, UPPER],
    ],
    (i, k) => ({
      color:
        i === 1 ? C.yellow : i === 3 ? '#7c2f3b' : k % 2 ? C.teal : '#1b938d',
      glow: i === 1 ? 0.5 : 0.1,
    }),
    { along: line },
  )
  // The wall beside the stairs, seen until they reach the upper deck.
  loft(
    stage,
    s0,
    STAIRS + 18,
    4,
    [
      [1.8, UPPER],
      [1.8, 0],
    ].map(([a, b]) => [a, b] as const),
    (_i, k) => ({ color: k % 2 ? '#ff8b3d' : '#ffa04f', glow: 0.1 }),
    { along: (s) => ({ ...line(s) }) },
  )
  stage.stand(seat(s0, 1.1), (b, far) => {
    b.box(C.orange, 0, UPPER / 2 + 0.4, 0, 1.5, UPPER + 0.9, 0.5)
    if (far) return
    b.glow = 1
    for (let i = 0; i < 5; i++)
      b.box(
        i % 2 ? '#fff3b8' : C.yellow,
        0,
        0.6 + i * 0.95,
        0.28,
        1.1,
        0.4,
        0.1,
      )
    b.glow = 0
  })
}

/** Sofas, a bar and lava lamps: the lounge that people still talk about. */
function* lounge(stage: Stage) {
  const { seat, line } = hangarLine(stage)
  // Its floor runs on to the windows.
  loft(
    stage,
    STAIRS + 17,
    NOSE - 1,
    4,
    [
      [9.2, UPPER],
      [12.8, UPPER],
    ],
    (_i, k) => ({ color: k % 2 ? '#c85a2b' : '#d9722f' }),
    { along: line },
  )
  loft(
    stage,
    STAIRS + 14,
    NOSE - 1,
    4,
    [
      [12.8, UPPER - 0.4],
      [1.8, UPPER - 0.4],
    ],
    () => ({ color: '#d9cdb6', glow: 0.1 }),
    { along: line, far: false },
  )
  yield 'lounge floor'
  // The end of the deck above the slide.
  stage.stand(seat(NOSE - 1, 7.3, UPPER), (b) =>
    b.box(C.yellow, 0, -0.2, -0.4, 11, 0.5, 0.4),
  )
  for (let i = 0; i < 8; i++) {
    const s = STAIRS + 23 + i * 8.4
    const at = seat(s, 11.3, UPPER)
    stage.stand({ ...at, yaw: at.yaw + Math.PI / 2 }, (b, far) => {
      const tone = i % 2 ? '#1fa7a0' : '#ff8b3d'
      if (i % 4 === 2) {
        // The bar.
        b.box('#8a4a2a', 0, 0.7, 0.3, 5, 1.4, 0.9)
        b.box('#fff3dc', 0, 1.44, 0.3, 5.2, 0.14, 1.1)
        if (!far)
          for (let k = 0; k < 7; k++) {
            b.glow = 0.3
            b.tube(
              ['#4dbd74', '#e5533d', '#ffc42e', '#2f7fd0'][k % 4],
              -2 + k * 0.62,
              1.5,
              0.1,
              0.13,
              -2 + k * 0.62,
              2.1,
              0.1,
              0.07,
              6,
            )
            b.glow = 0
          }
        passenger(b, far, -1, 0, -0.4, i * 9)
        passenger(b, far, 1.2, 0, -0.4, i * 9 + 3)
        return
      }
      b.box(tone, 0, 0.45, -0.2, 5, 0.6, 1.3)
      b.box(tone, 0, 1.1, -0.9, 5, 1.2, 0.5)
      for (const x of [-2.6, 2.6]) b.box(tone, x, 0.75, -0.3, 0.5, 1, 1.5)
      for (const x of [-1.6, 0, 1.6])
        if (hash(i * 7 + x) > 0.25) passenger(b, far, x, 0.35, -0.2, i * 5 + x)
      if (far) return
      // A lava lamp on a little table.
      b.box('#8a4a2a', 3.7, 0.4, 0, 0.8, 0.1, 0.8)
      lathe(
        b,
        (j) => (j === 0 ? '#c9b06a' : i % 3 ? '#ff6fa0' : '#ff9a2e'),
        3.7,
        0.46,
        0,
        [
          [0.24, 0],
          [0.12, 0.24],
          [0.24, 0.5],
          [0.12, 1.2],
          [0.02, 1.3],
        ],
        7,
      )
    })
  }
}

/** Somebody who has been promised snacks. */
export function passenger(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  seed: number,
) {
  const skin = SKINS[Math.floor(hash(seed * 5) * 5)]
  b.phase = hash(seed * 7)
  b.cheer = 0.3 + hash(seed * 9) * 0.6
  b.box(TOPS[Math.floor(hash(seed * 11) * 6)], x, y + 0.95, z, 0.7, 0.9, 0.46)
  b.box(skin, x, y + 1.7, z, 0.5, 0.56, 0.48)
  if (!far) {
    b.box(
      HAIR[Math.floor(hash(seed * 13) * 6)],
      x,
      y + 2,
      z - 0.05,
      0.56,
      0.2,
      0.56,
    )
    for (const e of [-1, 1]) {
      b.box('#1d2333', x + e * 0.12, y + 1.74, z + 0.25, 0.07, 0.1, 0.03)
      b.box(skin, x + e * 0.46, y + 1.9, z, 0.16, 0.8, 0.16, { z: -e * 0.4 })
    }
  }
  b.cheer = 0
}

function* cabin(stage: Stage) {
  const { seat } = hangarLine(stage)
  for (let i = 0; i < 40; i++) {
    const s = TAIL + 6 + i * 2.55
    if (s > NOSE - 4) break
    stage.stand(seat(s, -11.2, 0.12), (b, far) => row(b, far, i + 1))
    // Below the lounge nobody would see them.
    if (s < STAIRS + 12)
      stage.stand(seat(s, 11.2, 0.12), (b, far) => row(b, far, i + 7))
    if (i % 8 === 7) yield 'rows of seats'
  }
  // Lit signs hang across the aisle, and one locker has come open.
  for (const [s, above, below] of [
    [TAIL + 24, 'PLEASE RETURN YOUR', 'TRAY TABLE & BANANA'],
    [TAIL + 56, 'NO RUNNING IN THE AISLE', 'DRIVING IS FINE'],
    [TAIL + 88, 'EXIT IS IN FRONT OF YOU', 'ALL OF IT'],
  ] as const) {
    const at = seat(s, -4.4, 7.6)
    ;[above, below].forEach((text, i) =>
      stage.signs.add(
        text,
        {
          slim: true,
          back: '#2b1f1a',
          edge: '#2b1f1a',
          ink: i ? '#ffffff' : '#ffc84a',
          bare: true,
          lit: true,
        },
        at.x,
        at.y - i * 1.36,
        at.z,
        at.yaw,
        8.4,
        1.36,
      ),
    )
    stage.stand(at, (b) => {
      b.box(C.orange, 0, 0.86, 0, 9, 0.3, 0.4)
      b.box(C.orange, 0, -2.2, 0, 9, 0.3, 0.4)
      for (const x of [-3.4, 3.4]) b.box(C.orange, x, 2.4, 0, 0.16, 3, 0.16)
    })
  }
  const up = seat(STAIRS + 6, 5.5, 9.2)
  stage.signs.add(
    'STAIRS TO THE LOUNGE',
    { slim: true, back: '#7c2f3b', edge: '#ffd24a', ink: '#ffffff', lit: true },
    up.x,
    up.y,
    up.z,
    up.yaw,
    7,
    1.4,
  )
}

/** The yellow slide at the nose, blown up for the day. */
function slide(stage: Stage) {
  for (const side of [-1, 1])
    for (let s = NOSE; s < RUNWAY - 1; s += 4) {
      const p = between(stage, s)
      const q = between(stage, Math.min(RUNWAY, s + 4))
      stage.plot.both(s, (b, far = b !== stage.plot.at(s)[0]) => {
        for (const [lat, up, r, c] of [
          [9.8, 0.5, 0.8, '#ff8a2e'],
          [10.6, -0.7, 0.9, '#ffc42e'],
          [10.2, -2.1, 1, '#ff8a2e'],
        ] as const)
          b.tube(
            c,
            p.x - p.nx * lat * side,
            p.y + up,
            p.z - p.nz * lat * side,
            r,
            q.x - q.nx * lat * side,
            q.y + up,
            q.z - q.nz * lat * side,
            r,
            far ? 6 : 10,
          )
      })
    }
  // Under the slide.
  loft(
    stage,
    NOSE - 2,
    RUNWAY,
    3.6,
    [
      [9.4, -0.12],
      [-9.4, -0.12],
    ],
    () => ({ color: '#e0a024' }),
    { far: false },
  )
}

/** Diamonds woven into the carpet, all the way down the aisle. */
function weave(stage: Stage) {
  for (let s = TAIL + 4, i = 0; s < NOSE - 3; s += 3, i++) {
    const b = stage.plot.at(s)[0]
    b.kind = KIND.room
    b.glow = 0.26
    const lats = s < STAIRS - 6 ? [-4.6, 0, 4.6] : [-4.6]
    for (const lat of lats)
      for (const [r, long, lift, color] of [
        [1.7, 1.36, 0.035, i % 2 ? '#ff9a3d' : '#ffc42e'],
        [0.8, 0.64, 0.055, i % 2 ? '#fff0cf' : '#1fa7a0'],
      ] as const) {
        const c = ink(color)
        const put = (ds: number, dl: number) => {
          const p = across(stage, s + ds, lat + dl, lift)
          return b.vert(p.x, p.y, p.z, c)
        }
        const [near, right, ahead, left] = [
          put(-long, 0),
          put(0, r),
          put(long, 0),
          put(0, -r),
        ]
        b.idx.push(near, right, ahead, near, ahead, left)
      }
    b.kind = KIND.plain
    b.glow = 0
  }
}

export function* jumbo(stage: Stage) {
  const { seat } = hangarLine(stage)
  weave(stage)
  yield 'weave'
  yield* skin(stage)
  yield 'skin'
  hood(stage)
  yield 'hood'
  limbs(stage)
  yield 'limbs'
  visor(stage)
  yield 'visor'
  yield* galley(stage)
  yield 'galley'
  yield* lounge(stage)
  yield 'lounge'
  yield* cabin(stage)
  yield 'cabin'
  slide(stage)
  yield 'slide'
  // Light from the ceiling, warm in the cabin and orange in the lounge.
  for (let s = TAIL + 4; s < NOSE; s += 12) {
    stage.lamp(seat(s, -4.4), '#ffd9a0', 11, 1, 6.4)
    stage.lamp(seat(s + 6, 6), '#ff9a4a', 10, 1.1, 8.4)
  }
  stage.lamp(seat(NOSE + 10, 0), '#ffc42e', 16, 1.4, 6)
  // Its name, painted over the curve of the roof on both sides.
  const ledge = OUT.slice(6, 9)
  for (const side of [-1, 1])
    stage.stand(seat(434, 0), (b, far) => {
      const from = b.pos.length
      b.glow = 0.2
      blockText(b, 'JETSTREAM', far ? C.orange : '#f2722b', 1.14, 0)
      b.glow = 0
      b.rework(from, (v) => {
        const { x, y, z } = v
        let t = y + 3.4
        let i = 0
        const len = (k: number) =>
          Math.hypot(
            ledge[k + 1][0] - ledge[k][0],
            ledge[k + 1][1] - ledge[k][1],
          )
        while (i < ledge.length - 2 && t > len(i)) t -= len(i++)
        const u = t / len(i)
        const lat = ledge[i][0] + (ledge[i + 1][0] - ledge[i][0]) * u
        const up = ledge[i][1] + (ledge[i + 1][1] - ledge[i][1]) * u
        const out = 0.1 + z * 1.6
        v.set(side * (-lat + out * 0.8), up + out * 0.6, -side * x)
      })
    })
}
