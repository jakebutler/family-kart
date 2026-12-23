import { type Bag, hash, ink } from '../../mesh'
import { ball, lathe, pipe, plate } from '../../shapes'
import {
  bar,
  BUTTER,
  CHROME,
  CORAL,
  CREAM,
  CYAN,
  letters,
  MAT,
  NAVY,
  PINK,
  RED,
  some,
  TURQ,
  WHITE,
} from './kit'
import { still } from './jojo'

type P3 = readonly [number, number, number]

/** A neon tube: burns at night, and has its colour by day. */
export function neon(b: Bag, color: string, path: readonly P3[], r = 0.07) {
  b.glow = 0.8
  pipe(b, color, path, r, 4)
  b.glow = 0
}

/** An arc in x and y. Angles in turns, 0 to the right. */
export const arc = (
  x: number,
  y: number,
  z: number,
  r: number,
  a0: number,
  a1: number,
  n: number,
  ry = r,
): P3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (a0 + ((a1 - a0) * i) / n) * Math.PI * 2
    return [x + Math.cos(a) * r, y + Math.sin(a) * ry, z] as const
  })

export type Shop = {
  w: number
  h: number
  d?: number
  wall: string
  trim: string
  /** Tiles below the window. */
  tile: string
  top: 'step' | 'curve' | 'flat' | 'fin' | 'gable'
  awning?: readonly [string, string]
  neon: string
  door?: -1 | 0 | 1
  goods: readonly string[]
  /** A second floor with windows. */
  flats?: boolean
}

/** Height of the band that carries the shop's name. */
export const BAND = 4.7

/** One shop of the street. Its front stands on z = 0 and looks along +z. */
/** Backs and side walls, which people see from the coaster and the sky. */
function behind(b: Bag, far: boolean, o: Shop, d: number) {
  const { w, h, trim, tile } = o
  const seed = w * 3.7 + h
  // A big round painting on each side.
  const rings = [tile, '#fff4dc', o.neon]
  for (const s of [-1, 1])
    for (let j = 0; j < (far ? 2 : 3); j++) {
      const r = Math.min(d * 0.4, h * 0.42) * (1 - j * 0.3)
      const x = s * (w / 2 + 0.01 + j * 0.02)
      b.tube(
        rings[j],
        x,
        h * 0.5,
        -d / 2,
        r,
        x + s * 0.05,
        h * 0.5,
        -d / 2,
        r,
        far ? 8 : 14,
      )
    }
  b.box(trim, 0, h - 0.7, -d - 0.05, w + 0.1, 0.7, 0.14)
  b.box(tile, 0, 0.5, -d - 0.05, w + 0.1, 1, 0.14)
  const n = Math.max(2, Math.floor(w / 3.4))
  b.kind = MAT.glass
  for (let y = 2.4; y < h - 1.6; y += 3)
    for (let i = 0; i < n; i++) {
      if (far && i % 2) continue
      b.phase = hash(seed + i * 5 + y)
      const x = -w / 2 + ((i + 0.5) * w) / n
      b.box('#ffd08a', x, y, -d - 0.06, 1.5, 1.5, 0.12)
    }
  b.phase = 0
  b.kind = MAT.plain
  if (far) return
  for (let y = 2.4; y < h - 1.6; y += 3)
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n
      b.box(i % 2 ? CREAM : trim, x, y - 0.95, -d - 0.2, 1.9, 0.24, 0.5)
    }
  // An air conditioner that drips, and boxes on the roof.
  b.box('#cfd6dc', w * 0.2, h + 0.7, -d * 0.7, 1.8, 1.4, 1.6)
  b.box('#8a94a0', w * 0.2, h + 1.42, -d * 0.7, 1.3, 0.1, 1.1)
  b.tube(
    '#b9c1c9',
    -w * 0.25,
    h,
    -d * 0.6,
    0.35,
    -w * 0.25,
    h + 1.8,
    -d * 0.6,
    0.35,
    7,
  )
  b.cone('#b9c1c9', -w * 0.25, h + 1.9, -d * 0.6, 0.6, 0.5, 7)
}

export function shop(b: Bag, far: boolean, o: Shop) {
  const { w, h, wall, trim } = o
  const d = o.d ?? 9
  b.kind = MAT.stucco
  b.box(wall, 0, h / 2, -d / 2, w, h, d)
  b.kind = MAT.plain
  // The band for the name, a little proud of the wall.
  b.box(trim, 0, BAND, 0.1, w + 0.2, 1.7, 0.3)
  crown(b, far, o)
  behind(b, far, o, d)
  if (far) {
    b.kind = MAT.glass
    b.box('#ffd98a', 0, 1.9, 0.06, w - 1.6, 2.4, 0.1)
    b.kind = MAT.plain
    if (o.awning)
      b.box(o.awning[0], 0, 3.5, 0.8, w - 0.4, 0.2, 1.7, { x: 0.35 })
    return
  }
  const door = (o.door ?? 1) * (w / 2 - 1.4)
  const x0 = o.door === -1 ? -w / 2 + 2.6 : -w / 2 + 0.6
  const x1 =
    o.door === 0 ? w / 2 - 0.6 : o.door === -1 ? w / 2 - 0.6 : w / 2 - 2.6
  // Tiles below, a wide window, and what is for sale in it.
  b.kind = MAT.tile
  b.box(o.tile, 0, 0.45, 0.06, w, 0.9, 0.16)
  b.kind = MAT.metal
  b.box(CHROME, (x0 + x1) / 2, 2.05, 0.05, x1 - x0 + 0.24, 2.44, 0.12)
  b.kind = MAT.glass
  const panes = Math.max(2, Math.round((x1 - x0) / 2.6))
  for (let i = 0; i < panes; i++) {
    const pw = (x1 - x0) / panes
    b.phase = 0.05
    b.box('#ffd68c', x0 + (i + 0.5) * pw, 2.05, 0.1, pw - 0.16, 2.2, 0.08)
  }
  b.phase = 0
  b.kind = MAT.plain
  const many = Math.floor((x1 - x0) / 0.9)
  for (let i = 0; i < many; i++) {
    const x = x0 + 0.5 + i * 0.9
    const tall = 0.4 + hash(i * 3.3 + w) * 0.9
    b.box(some(o.goods, i * 1.7 + w), x, 0.95 + tall / 2, 0.2, 0.55, tall, 0.12)
  }
  // The door, with a bright frame and a round window.
  b.box(trim, door, 1.35, 0.1, 1.5, 2.7, 0.2)
  b.kind = MAT.glass
  b.box('#ffd68c', door, 1.55, 0.18, 1, 1.7, 0.1)
  b.kind = MAT.plain
  b.box(CHROME, door + 0.4, 1.2, 0.28, 0.08, 0.5, 0.08)
  if (o.awning) {
    const n = Math.round(w / 0.95)
    for (let i = 0; i < n; i++) {
      const c = o.awning[i % 2]
      const x = -w / 2 + ((i + 0.5) * w) / n
      b.box(c, x, 3.52, 0.95, w / n, 0.1, 1.9, { x: 0.36 })
      b.box(c, x, 3.02, 1.82, w / n, 0.42, 0.06)
    }
  }
  if (o.flats) {
    b.kind = MAT.plain
    const n = Math.max(2, Math.floor(w / 3))
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n
      b.box(trim, x, 7.1, 0.06, 1.7, 1.9, 0.16)
      b.kind = MAT.glass
      b.phase = hash(i * 7 + w)
      b.box('#ffcf80', x, 7.1, 0.12, 1.3, 1.5, 0.14)
      b.phase = 0
      b.kind = MAT.plain
      b.box(o.tile, x, 6.05, 0.3, 1.9, 0.34, 0.5)
    }
  }
}

/** What finishes a front at the top, outlined in neon. */
function crown(b: Bag, far: boolean, o: Shop) {
  const { w, h } = o
  const z = 0.16
  let line: P3[] = []
  if (o.top === 'step') {
    const steps: [number, number][] = [
      [0.94, 0.7],
      [0.6, 1.5],
      [0.26, 2.3],
    ]
    for (const [k, up] of steps)
      b.box(o.wall, 0, h + up / 2, -0.4, w * k, up, 0.9)
    const right = steps.flatMap(([k, up], i): [number, number][] => [
      [(w * k) / 2, h + (i ? steps[i - 1][1] : 0)],
      [(w * k) / 2, h + up],
    ])
    line = [
      ...right.map(([x, y]) => [-x, y, z] as const),
      ...[...right].reverse().map(([x, y]) => [x, y, z] as const),
    ]
  } else if (o.top === 'curve') {
    const pts = arc(0, h, 0, w * 0.42, 0, 0.5, far ? 6 : 12, 2.6)
    plate(
      b,
      o.wall,
      pts.map(([x, y]) => [x, y] as const),
      -0.8,
      0.06,
    )
    line = pts.map(([x, y]) => [x, y, z] as const)
  } else if (o.top === 'fin') {
    b.box(o.trim, 0, h + 0.3, -0.3, w + 0.4, 0.6, 1.2)
    for (const k of [-1, 0, 1])
      b.box(o.trim, k * 0.9, h - 0.4, 0.4, 0.34, 6.4 - Math.abs(k) * 1.6, 1.1)
    line = [
      [-w / 2, h + 0.35, 0.36],
      [w / 2, h + 0.35, 0.36],
    ]
  } else if (o.top === 'gable') {
    plate(
      b,
      o.wall,
      [
        [-w / 2, h],
        [w / 2, h],
        [0, h + 2.4],
      ],
      -0.8,
      0.06,
    )
    line = [
      [-w / 2, h, z],
      [0, h + 2.4, z],
      [w / 2, h, z],
    ]
  } else {
    b.box(o.trim, 0, h + 0.25, -0.2, w + 0.4, 0.5, 1)
    line = [
      [-w / 2, h + 0.3, 0.34],
      [w / 2, h + 0.3, 0.34],
    ]
  }
  if (far)
    neon(
      b,
      o.neon,
      [line[0], line[line.length >> 1], line[line.length - 1]],
      0.09,
    )
  else {
    neon(b, o.neon, line)
    // A second line runs under the name.
    neon(b, o.neon, [
      [-w / 2, BAND - 0.95, 0.3],
      [w / 2, BAND - 0.95, 0.3],
    ])
  }
}

/** A coffee mug as tall as a storey. */
export function mug(b: Bag, far: boolean, color = CREAM) {
  const n = far ? 8 : 12
  b.kind = MAT.gloss
  lathe(
    b,
    (j) => (j === 1 ? CORAL : j === 3 ? '#5a3524' : color),
    0,
    0,
    0,
    [
      [1.35, 0],
      [1.5, 1.1],
      [1.52, 1.7],
      [1.55, 2.7],
      [0.02, 2.55],
    ],
    n,
  )
  pipe(b, color, arc(1.5, 1.5, 0, 0.8, -0.24, 0.24, 6), 0.2, far ? 4 : 6)
  b.kind = MAT.plain
}

/** The diner: chrome, round corners, a counter outside and one regular. */
export function diner(b: Bag, far: boolean) {
  const w = 14
  const n = far ? 5 : 10
  // One long shape with round ends, in bands.
  const outline = (r: number, half: number): [number, number][] => [
    ...Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = (i / n) * (Math.PI / 2)
      return [half - r + Math.cos(a) * r, -r + Math.sin(a) * r]
    }),
    ...Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = Math.PI / 2 + (i / n) * (Math.PI / 2)
      return [-half + r + Math.cos(a) * r, -r + Math.sin(a) * r]
    }),
    [-half, -8],
    [half, -8],
  ]
  const band = (
    color: string,
    y0: number,
    y1: number,
    out: number,
    kind: number,
  ) => {
    const from = b.pos.length
    b.kind = kind
    plate(b, color, outline(3 + out, w / 2 + out), y0, y1)
    b.rework(from, (v) => v.set(-v.x, v.z, v.y + out))
    b.kind = MAT.plain
  }
  band(TURQ, 0, 0.9, 0, MAT.tile)
  band('#ffd98a', 0.9, 3, -0.12, MAT.glass)
  band(CHROME, 3, 3.5, 0.25, MAT.metal)
  band(RED, 3.5, 3.9, 0.1, MAT.gloss)
  band(CHROME, 3.9, 4.4, 0.25, MAT.metal)
  band(WHITE, 4.4, 5, -0.6, MAT.gloss)
  const rim = (out: number, y: number): P3[] =>
    outline(3 + out, w / 2 + out)
      .slice(0, 2 * n + 2)
      .map(([x, z]) => [x, y, z + out] as const)
  neon(b, PINK, rim(0.36, 3.7), far ? 0.1 : 0.08)
  if (!far) neon(b, CYAN, rim(0.32, 4.15), 0.07)
  // The star on its roof.
  const from = b.pos.length
  const star = Array.from({ length: 10 }, (_, i): [number, number] => {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const r = i % 2 ? 1.1 : 2.5
    return [Math.cos(a) * r, 8.6 + Math.sin(a) * r]
  })
  b.glow = 0.25
  plate(b, BUTTER, star, -0.2, 0.2, CORAL)
  b.glow = 0
  b.box(CHROME, 0, 5.6, 0, 0.4, 2, 0.4)
  b.rework(from, (v) => v.set(v.x + 4.4, v.y, v.z - 1.6))
  if (far) return
  for (let i = -3; i <= 3; i++)
    b.box(CHROME, i * 1.7, 1.95, 0.02, 0.14, 2.2, 0.2)
  // The counter, its stools, and Jojo on the middle one.
  b.kind = MAT.gloss
  b.box(CORAL, 0, 0.55, 1.3, 8, 1.1, 0.7)
  b.box(WHITE, 0, 1.14, 1.35, 8.4, 0.12, 1)
  for (const x of [-3, -1.5, 1.5, 3]) stool(b, x, 2.5, RED)
  b.kind = MAT.plain
  stool(b, 0, 2.6, RED)
  // He sits the wrong way round, with a good deal of him over the edge.
  const j = b.pos.length
  still(b, false)
  b.rework(j, (v) => v.set(v.x * 0.62, 0.86 + v.y * 0.62, 2.7 + v.z * 0.62))
  // His lunch.
  for (const [x, c] of [
    [-1.1, '#ff8a2e'],
    [-0.6, '#7cc35a'],
    [0.1, '#ffd66b'],
    [0.7, '#ff8a2e'],
    [1.2, '#e2413a'],
  ] as const) {
    lathe(
      b,
      WHITE,
      x,
      1.2,
      1.35,
      [
        [0.12, 0],
        [0.24, 0.05],
      ],
      7,
    )
    ball(b, c, x, 1.36, 1.35, 0.17, 0.14, 6, 4)
  }
}

export function stool(b: Bag, x: number, z: number, color: string) {
  b.kind = MAT.metal
  b.tube(CHROME, x, 0, z, 0.3, x, 0.08, z, 0.3, 8)
  b.tube(CHROME, x, 0, z, 0.07, x, 0.75, z, 0.07, 5, false)
  b.kind = MAT.gloss
  b.tube(color, x, 0.74, z, 0.34, x, 0.9, z, 0.34, 9)
  b.kind = MAT.plain
}

/** The picture house: a tall tower, and a marquee that a rig fills in. */
export function theatre(b: Bag, far: boolean) {
  const w = 15
  b.kind = MAT.stucco
  b.box('#f9d7c4', 0, 5.6, -5.5, w, 11.2, 11)
  b.box('#ff9d86', 0, 11.6, -5.5, w + 0.4, 0.8, 11.3)
  b.kind = MAT.plain
  // Ribs that climb toward the tower.
  const ribs = far ? 3 : 7
  for (let i = 0; i < ribs; i++) {
    const k = i - (ribs - 1) / 2
    const x = (k * (w - 2)) / (ribs - 1)
    b.box(CREAM, x, 8.4, 0.14, 0.5, 6.6 + (3 - Math.abs(k)) * 0.5, 0.4)
  }
  // The blade, up which the letters run.
  b.box(TURQ, 0, 12.4, 0.9, 1, 9, 2.6)
  b.box(NAVY, 0, 12.4, 0.9, 1.06, 8.4, 2)
  ball(b, BUTTER, 0, 17.5, 0.9, 0.9, 0.9, far ? 6 : 9, far ? 4 : 6)
  neon(
    b,
    PINK,
    [
      [0, 8, 2.26],
      [0, 16.8, 2.26],
    ],
    0.1,
  )
  for (const x of [-0.56, 0.56])
    neon(
      b,
      CYAN,
      [
        [x, 8.1, 2.1],
        [x, 16.7, 2.1],
        [x, 16.7, -0.2],
      ],
      0.08,
    )
  // Its letters are read from both ends of the street.
  b.glow = 0.9
  for (const side of [-1, 1]) {
    const from = b.pos.length
    ;[...'ART'].forEach((c, i) => {
      if (far) b.box('#ffd66b', 0, 15 - i * 2.7, 0.58, 1.3, 1.9, 0.1)
      else letters(b, c, '#ffd66b', 0, 13.9 - i * 2.7, 0.6, 2.25, 0.16)
    })
    b.rework(from, (v) => v.set(side * v.z, v.y, 0.9 - side * v.x))
  }
  b.glow = 0
  // The marquee: a wedge over the pavement, bright below.
  const out: [number, number][] = [
    [-6.5, 0],
    [6.5, 0],
    [0.8, 5],
    [-0.8, 5],
  ]
  const from = b.pos.length
  plate(b, CREAM, out, -5.9, -3.9, WHITE)
  b.rework(from, (v) => v.set(v.x, -v.z, v.y))
  for (const [y, c] of [
    [3.86, PINK],
    [5.94, CYAN],
  ] as const)
    neon(
      b,
      c,
      [
        [-6.58, y, 0],
        [-0.82, y, 5.06],
        [0.82, y, 5.06],
        [6.58, y, 0],
      ],
      0.1,
    )
  if (!far)
    for (const [z, n] of [
      [0.8, 9],
      [2, 7],
      [3.2, 4],
      [4.3, 2],
    ]) {
      b.glow = 1
      for (let i = 0; i < n; i++)
        b.box('#ffe08a', (i - (n - 1) / 2) * 1.2, 3.84, z, 0.3, 0.12, 0.3)
      b.glow = 0
    }
  // Doors, the ticket booth, and posters in glowing frames.
  b.kind = MAT.gloss
  b.box('#8f2f45', 0, 1.5, 0.05, 6.4, 3, 0.2)
  if (far) return
  b.kind = MAT.glass
  for (const x of [-2.3, -1.1, 1.1, 2.3])
    b.box('#ffd68c', x, 1.5, 0.18, 0.95, 2.3, 0.1)
  b.kind = MAT.gloss
  lathe(
    b,
    (j) => [CORAL, '#ffe2a0', BUTTER][j],
    0,
    0,
    1.6,
    [
      [0.85, 0],
      [0.85, 1.1],
      [0.8, 2.3],
      [1.1, 2.6],
    ],
    8,
  )
  b.tube(BUTTER, 0, 2.6, 1.6, 1.1, 0, 3, 1.6, 0.3, 8)
  b.kind = MAT.plain
}

/** A record as big as a shop front, lying against its stand. */
export function record(b: Bag, far: boolean, r = 2.6) {
  const n = far ? 12 : 22
  const disc = (color: string, q: number, z: number) =>
    b.tube(color, 0, 0, 0, q, 0, 0, z, q, n)
  b.kind = MAT.gloss
  disc('#241f38', r, 0.24)
  disc('#3b3358', r * 0.84, 0.27)
  disc('#241f38', r * 0.8, 0.29)
  disc('#3b3358', r * 0.62, 0.3)
  disc('#241f38', r * 0.58, 0.32)
  disc(CORAL, r * 0.36, 0.34)
  disc(BUTTER, r * 0.08, 0.38)
  // A streak of light, so that it can be seen to turn.
  if (!far)
    for (const a of [0.4, 0.4 + Math.PI])
      b.box(
        '#8a7fc0',
        Math.cos(a) * r * 0.7,
        Math.sin(a) * r * 0.7,
        0.31,
        r * 0.42,
        0.05,
        0.04,
        { z: a },
      )
  b.box(CREAM, r * 0.2, 0, 0.35, r * 0.16, 0.12, 0.03)
  b.kind = MAT.plain
}

/** A tin of roe with a smiling sturgeon on top. */
export function roe(b: Bag, far: boolean) {
  const n = far ? 8 : 16
  b.kind = MAT.gloss
  lathe(
    b,
    (j) => [BUTTER, NAVY, BUTTER, '#1d2136'][j],
    0,
    0,
    0,
    [
      [2.3, 0],
      [2.4, 0.3],
      [2.4, 1.3],
      [2.3, 1.6],
      [0, 1.7],
    ],
    n,
  )
  if (!far)
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4
      const q = Math.sqrt(i / 18) * 1.9
      ball(
        b,
        some(['#2b2f4a', '#3d4468', '#22263c'], i),
        Math.cos(a) * q,
        1.75,
        Math.sin(a) * q,
        0.34,
        0.3,
        6,
        4,
      )
    }
  // The fish leaps out of it.
  const path: P3[] = [
    [-2.2, 2.2, 0],
    [-1.3, 3.5, 0],
    [0, 4.1, 0],
    [1.4, 3.7, 0],
    [2.3, 2.9, 0],
  ]
  pipe(
    b,
    '#8fa3b8',
    path,
    (u) => 0.18 + Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.62,
    far ? 5 : 8,
  )
  plate(
    b,
    '#6f8399',
    [
      [-2.1, 2.3],
      [-3.1, 2.4],
      [-2.9, 1.2],
    ],
    -0.08,
    0.08,
  )
  plate(
    b,
    '#6f8399',
    [
      [-0.4, 4.5],
      [0.5, 4.6],
      [-0.7, 5.3],
    ],
    -0.06,
    0.06,
  )
  for (const s of [-1, 1])
    ball(b, '#ffffff', 1.75, 3.65, s * 0.42, 0.18, 0.18, 6, 4)
  for (const s of [-1, 1])
    ball(b, '#1d2333', 1.84, 3.65, s * 0.54, 0.09, 0.09, 5, 3)
  // A top hat, since it is caviar.
  b.tube('#1d2333', 1.3, 4.35, 0, 0.62, 1.36, 4.42, 0, 0.62, 9)
  b.tube('#1d2333', 1.33, 4.4, 0, 0.4, 1.46, 5.1, 0, 0.42, 9)
  b.tube(CORAL, 1.34, 4.42, 0, 0.43, 1.37, 4.58, 0, 0.43, 9, false)
  b.kind = MAT.plain
}

/** A surfboard standing on its tail. */
export function board(b: Bag, far: boolean, color: string, stripe: string) {
  const n = far ? 6 : 12
  const shape = Array.from({ length: n * 2 }, (_, i): [number, number] => {
    const a = (i / (n * 2)) * Math.PI * 2
    return [
      Math.cos(a) * 0.42 * (1 + Math.sin(a) * -0.12),
      1.7 + Math.sin(a) * 1.7,
    ]
  })
  b.kind = MAT.gloss
  plate(b, color, shape, -0.06, 0.06, WHITE)
  if (!far) {
    b.box(stripe, 0, 1.7, 0.075, 0.09, 3, 0.02)
    b.box(stripe, 0, 2.3, 0.075, 0.66, 0.24, 0.02)
  }
  b.kind = MAT.plain
}

const CLOTHES = [
  '#ff7a63',
  '#2fc4bd',
  '#ffd66b',
  '#ff9ec2',
  '#8a6fd0',
  '#6fbf73',
  '#f6ead0',
  '#4f7fd0',
]

/** Clothes on hangers along x. */
export function rack(b: Bag, far: boolean, long: number, seed: number) {
  b.kind = MAT.metal
  for (const x of [-long / 2, long / 2])
    bar(b, CHROME, [x, 0, 0], [x, 1.9, 0], 0.05, 4)
  bar(b, CHROME, [-long / 2, 1.9, 0], [long / 2, 1.9, 0], 0.05, 4)
  b.kind = MAT.plain
  const n = far ? 3 : Math.floor(long / 0.34)
  for (let i = 0; i < n; i++) {
    const x = -long / 2 + ((i + 0.5) * long) / n
    const tall = 0.8 + hash(seed + i * 1.9) * 0.6
    const c = some(CLOTHES, seed * 3 + i)
    const thick = far ? long / n - 0.1 : 0.2
    b.sway = far ? 0 : 0.05
    b.phase = hash(i)
    b.box(c, x, 1.8 - tall / 2, 0, thick, tall, 0.62)
    if (!far && i % 3 === 0)
      b.box(some(CLOTHES, i + 40), x, 1.55, 0, thick + 0.02, 0.14, 0.64)
    b.sway = b.phase = 0
  }
}

/** A dressed shop dummy with a hat. */
export function dummy(b: Bag, seed: number) {
  const c = some(CLOTHES, seed)
  const skirt = hash(seed * 7) > 0.5
  b.tube('#c9b28f', 0, 0, 0, 0.3, 0, 0.06, 0, 0.3, 7)
  b.tube('#c9b28f', 0, 0, 0, 0.05, 0, 1, 0, 0.05, 4, false)
  if (skirt) b.tube(some(CLOTHES, seed + 3), 0, 0.5, 0, 0.5, 0, 1.1, 0, 0.22, 7)
  else b.box(some(CLOTHES, seed + 3), 0, 0.75, 0, 0.42, 0.7, 0.28)
  b.tube(c, 0, 1.05, 0, 0.22, 0, 1.65, 0, 0.3, 7)
  for (const s of [-1, 1])
    b.box(c, s * 0.36, 1.36, 0.08, 0.14, 0.6, 0.16, { z: s * 0.5 })
  ball(b, '#f1e2c8', 0, 1.92, 0, 0.18, 0.23, 7, 5)
  b.tube(some(CLOTHES, seed + 5), 0, 2.04, 0, 0.36, 0, 2.08, 0, 0.36, 8)
  b.tube(some(CLOTHES, seed + 5), 0, 2.08, 0, 0.2, 0, 2.28, 0, 0.17, 7)
}

/** A lamp post with two globes, from the days of the picture palaces. */
export function globes(b: Bag, far: boolean, color = '#1f7f86') {
  b.kind = MAT.metal
  b.tube(color, 0, -0.3, 0, 0.17, 0, 4.7, 0, 0.09, far ? 4 : 7, false)
  if (!far) {
    lathe(
      b,
      color,
      0,
      0,
      0,
      [
        [0.4, 0],
        [0.34, 0.4],
        [0.18, 0.6],
      ],
      8,
    )
    pipe(
      b,
      color,
      [
        [-0.9, 4.5, 0],
        [-0.6, 4.9, 0],
        [0, 4.5, 0],
        [0.6, 4.9, 0],
        [0.9, 4.5, 0],
      ],
      0.06,
      4,
    )
  }
  b.kind = MAT.plain
  b.glow = 1
  for (const x of [-0.9, 0.9])
    ball(b, '#ffd889', x, 4.85, 0, 0.34, 0.34, far ? 5 : 8, far ? 3 : 6)
  b.glow = 0
}

/** Skin over a row of outlines, each counterclockwise as seen from +z. */
export function loft(
  b: Bag,
  color: string | ((j: number, k: number) => string),
  rings: readonly (readonly P3[])[],
  closed = false,
) {
  for (let j = 0; j + 1 < rings.length; j++) {
    const n = rings[j].length
    for (let k = 0; k < (closed ? n : n - 1); k++) {
      const c = ink(typeof color === 'string' ? color : color(j, k))
      const m = (k + 1) % n
      const v = [
        rings[j][k],
        rings[j][m],
        rings[j + 1][k],
        rings[j + 1][m],
      ].map((p) => b.vert(p[0], p[1], p[2], c))
      b.tri(v[0], v[2], v[1])
      b.tri(v[1], v[2], v[3])
    }
  }
}
