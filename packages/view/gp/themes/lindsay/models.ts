// Buildings and furniture of the town. Each stands on y = 0 and faces +z.
import { type Bag, hash, ink, KIND } from '../../mesh'
import { fruit } from './fruit'
import { ball, hang, hoop, lathe, pipe, plate, roof } from '../../shapes'
import { CREAM, INK, LEAF, ORANGE, PEEL, pickOf, RED, WHITE } from './place'

/** A window: glass that is lit at night, in a painted frame. */
export function pane(
  b: Bag,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  frame = WHITE,
  seed = x * 3.7 + y,
  bars = true,
) {
  b.kind = KIND.plain
  b.box(frame, x, y, z, w + 0.32, h + 0.32, 0.14)
  b.kind = KIND.glass
  b.phase = hash(seed)
  b.box('#ffd98a', x, y, z + 0.05, w, h, 0.12)
  b.phase = 0
  b.kind = KIND.plain
  if (!bars) return
  b.box(frame, x, y, z + 0.12, 0.09, h, 0.06)
  b.box(frame, x, y + h * 0.12, z + 0.12, w, 0.09, 0.06)
}

/** A striped awning that slopes down toward the street. */
export function awning(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  w: number,
  color: string,
  other = CREAM,
  deep = 1.7,
) {
  const n = far ? 1 : Math.max(4, Math.round(w / 0.75))
  for (let i = 0; i < n; i++) {
    const c = ink(far || i % 2 ? color : other)
    const x0 = x - w / 2 + (w * i) / n
    const x1 = x0 + w / n
    const v = [
      b.vert(x0, y - 0.62, z + deep, c, 1),
      b.vert(x1, y - 0.62, z + deep, c, 1),
      b.vert(x0, y, z, c, 1.06),
      b.vert(x1, y, z, c, 1.06),
      b.vert(x0, y - 1, z + deep, c, 0.86),
      b.vert(x1, y - 1, z + deep, c, 0.86),
    ]
    b.quad(v[0], v[1], v[2], v[3])
    b.quad(v[4], v[5], v[0], v[1])
    // The underside, seen from the road.
    if (!far) b.idx.push(v[0], v[3], v[1], v[0], v[2], v[3])
  }
}

export type Shop = {
  w?: number
  h?: number
  d?: number
  wall?: string
  trim?: string
  awn?: string
  door?: string
  /** Brick, stucco or boards. */
  kind?: number
  /** A stepped top, a curved one or a plain cornice. */
  top?: 'step' | 'curve' | 'flat'
  seed?: number
}

/** A shop of the old main street, two storeys high behind its front. */
export function shop(b: Bag, far: boolean, o: Shop = {}) {
  const w = o.w ?? 12
  const h = o.h ?? 7.6
  const d = o.d ?? 10
  const wall = o.wall ?? '#b9583f'
  const trim = o.trim ?? CREAM
  const seed = o.seed ?? 1
  b.kind = o.kind ?? KIND.brick
  b.box(wall, 0, h / 2, -d / 2, w, h, d)
  const top = o.top ?? 'step'
  if (top === 'step') {
    b.box(wall, 0, h + 0.5, -0.3, w * 0.62, 1.2, 0.6)
    b.box(wall, 0, h + 1.4, -0.3, w * 0.3, 0.8, 0.6)
    b.kind = KIND.plain
    b.box(trim, 0, h + 1.12, -0.28, w * 0.64, 0.2, 0.76)
    b.box(trim, 0, h + 1.85, -0.28, w * 0.33, 0.2, 0.76)
  } else if (top === 'curve') {
    const arc = Array.from(
      { length: far ? 5 : 11 },
      (_, i, a = i / (far ? 4 : 10)) =>
        [
          Math.cos(Math.PI * (1 - a)) * w * 0.36,
          h - 0.1 + Math.sin(Math.PI * a) * 2,
        ] as const,
    )
    plate(b, wall, arc, -0.6, 0)
    b.kind = KIND.plain
    if (!far)
      pipe(
        b,
        trim,
        arc.map(([x, y]) => [x, y, -0.2] as const),
        0.14,
        5,
      )
  }
  b.kind = KIND.plain
  b.box(trim, 0, h - 0.05, 0.02, w + 0.3, 0.34, 0.5)
  for (const s of [-1, 1])
    b.box(trim, s * (w / 2 - 0.2), h / 2, 0, 0.42, h, 0.16)
  // Shop windows and the door.
  const door = o.door ?? '#2f7f6a'
  if (far) {
    b.kind = KIND.glass
    b.box('#ffd98a', 0, 1.6, 0.04, w * 0.8, 1.9, 0.1)
    b.box('#ffd98a', 0, h - 1.9, 0.04, w * 0.7, 1.3, 0.1)
    b.kind = KIND.plain
  } else {
    const side = w / 2 - 1.5
    b.box(door, 0, 1.6, 0.04, w - 0.9, 3.1, 0.12)
    for (const s of [-1, 1]) {
      const cx = s * (1.05 + side / 2)
      pane(b, cx, 1.75, 0.12, side - 0.5, 1.9, trim, seed + s, false)
      b.box(trim, cx, 1.75, 0.26, 0.1, 1.9, 0.06)
    }
    b.box(trim, 0, 1.35, 0.12, 1.5, 2.7, 0.1)
    b.kind = KIND.glass
    b.phase = hash(seed * 3)
    b.box('#ffd98a', 0, 1.75, 0.18, 0.95, 1.3, 0.1)
    b.phase = 0
    b.kind = KIND.plain
    b.box('#e8b64a', 0.5, 1.05, 0.22, 0.1, 0.1, 0.1)
    // Upstairs.
    const n = Math.max(2, Math.round(w / 3.4))
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * (w - 1.4)
      pane(b, x, h - 1.95, 0.02, 1.15, 1.55, trim, seed + i * 7)
      b.box(trim, x, h - 2.95, 0.1, 1.7, 0.14, 0.34)
      if (hash(seed + i * 5) < 0.6) {
        // Window boxes.
        b.kind = KIND.leaf
        b.box(LEAF, x, h - 2.72, 0.24, 1.4, 0.24, 0.26)
        b.kind = KIND.plain
        for (let k = 0; k < 4; k++)
          b.lump(
            pickOf([ORANGE, '#ff6f91', '#ffd23f', WHITE], seed + i + k),
            x - 0.52 + k * 0.35,
            h - 2.55,
            0.28,
            0.14,
            0.12,
            0.14,
            k,
          )
      }
    }
    for (let i = 0; i < Math.round(w / 0.6); i++)
      b.box(trim, -w / 2 + 0.3 + i * 0.6, h - 0.32, 0.16, 0.22, 0.24, 0.26)
  }
  awning(b, far, 0, 3.75, 0.1, w - 0.7, o.awn ?? RED)
  gables(b, far, w, h, d, trim, seed)
}

/** What the sides and the flat roof of a shop have: nobody sees a bare box. */
function gables(
  b: Bag,
  far: boolean,
  w: number,
  h: number,
  d: number,
  trim: string,
  seed: number,
) {
  for (const e of [-1, 1]) {
    const x = (e * w) / 2
    b.kind = KIND.concrete
    b.box('#b8a88c', x, 0.35, -d / 2, 0.24, 0.9, d + 0.1)
    b.kind = KIND.plain
    b.box(trim, x, h - 0.05, -d / 2, 0.34, 0.3, d + 0.2)
    // Tall windows, or a picture that was painted there long ago.
    const art = hash(seed * 1.7 + e) < 0.45
    if (art) {
      const [y, z] = [h * 0.52, -d * 0.52]
      const tone = pickOf(
        ['#2f7f8a', '#c8502f', '#2f6a4a', '#d9a02e'],
        seed + e,
      )
      b.kind = KIND.stucco
      b.box(tone, x, y, z, 0.1, h * 0.62, d * 0.72)
      b.box('#f6e6c2', x + e * 0.03, y - h * 0.24, z, 0.1, h * 0.09, d * 0.72)
      const r = h * 0.21
      const at = (a: number, q: number) =>
        [y + h * 0.05 + Math.sin(a) * q, z + Math.cos(a) * q] as const
      b.tube(
        ORANGE,
        x,
        y + h * 0.05,
        z,
        r,
        x + e * 0.12,
        y + h * 0.05,
        z,
        r,
        far ? 9 : 26,
      )
      b.tube(
        CREAM,
        x,
        y + h * 0.05,
        z,
        r * 0.88,
        x + e * 0.15,
        y + h * 0.05,
        z,
        r * 0.88,
        far ? 9 : 26,
      )
      if (!far)
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2
          const c = ink(i % 2 ? '#ffb347' : '#ffa62e')
          const v = [
            at(a, r * 0.14),
            at(a - 0.28, r * 0.78),
            at(a + 0.28, r * 0.78),
          ].map(([yy, zz]) => b.vert(x + e * 0.17, yy, zz, c))
          if (e > 0) b.tri(v[0], v[2], v[1])
          else b.tri(v[0], v[1], v[2])
        }
    } else
      for (let i = 0; i < 3; i++) {
        const z = -d * (0.22 + i * 0.28)
        for (const y of far ? [h - 2] : [2.2, h - 2]) {
          b.kind = KIND.plain
          b.box(trim, x, y, z, 0.16, 2, 1.36)
          b.kind = KIND.glass
          b.phase = hash(seed + i * 3 + y + e)
          b.box('#ffd98a', x + e * 0.05, y, z, 0.12, 1.7, 1.06)
          b.phase = 0
          b.kind = KIND.plain
          if (far) continue
          b.box(trim, x + e * 0.12, y, z, 0.06, 1.7, 0.08)
          b.box(trim, x + e * 0.12, y + 0.2, z, 0.06, 0.08, 1.06)
          b.box(trim, x + e * 0.14, y - 1.06, z, 0.3, 0.14, 1.6)
        }
      }
    if (far) continue
    b.kind = KIND.metal
    b.tube(
      '#8a9a92',
      x + e * 0.16,
      0.2,
      -0.5,
      0.1,
      x + e * 0.16,
      h - 0.2,
      -0.5,
      0.1,
      6,
    )
    b.kind = KIND.plain
  }
  // The roof: a rim, a skylight, a chimney and a fan.
  b.kind = KIND.brick
  b.box('#a8604a', -w * 0.28, h + 0.7, -d * 0.7, 1.1, 1.6, 0.9)
  b.kind = KIND.plain
  b.box(trim, 0, h + 0.2, -d, w + 0.2, 0.5, 0.4)
  if (far) return
  b.kind = KIND.concrete
  b.box('#6f6a68', 0, h + 0.05, -d / 2 - 0.2, w - 0.4, 0.1, d - 0.6)
  b.kind = KIND.metal
  b.box('#b9c4c6', w * 0.24, h + 0.55, -d * 0.55, 1.7, 0.9, 1.5)
  b.tube(
    '#dfe7ea',
    w * 0.24,
    h + 1,
    -d * 0.55,
    0.5,
    w * 0.24,
    h + 1.14,
    -d * 0.55,
    0.5,
    12,
  )
  b.kind = KIND.plain
}

/** The Blossom, a small picture palace with a tall upright sign. */
export function theatre(b: Bag, far: boolean) {
  const w = 14
  const h = 9.4
  b.kind = KIND.stucco
  b.box('#f5d9a8', 0, h / 2, -7, w, h, 14)
  b.kind = KIND.plain
  // Stepped fins in the colours of a sunrise.
  const fins = ['#f08a2a', '#ffc14d', '#e8574a']
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1])
      b.box(
        fins[i],
        s * (1.7 + i * 0.75),
        h / 2 + 1.7 - i * 0.55,
        0.25 - i * 0.06,
        0.6,
        h + 3.2 - i * 1.1 - 3.6,
        0.6,
      )
  // The upright sign.
  b.box('#1f7f86', 0, 9.4, 0.7, 1.9, 8.2, 0.7)
  b.box('#ffc14d', 0, 13.7, 0.7, 2.3, 0.5, 0.9)
  lathe(
    b,
    ORANGE,
    0,
    14.6,
    0.7,
    [
      [0.2, -0.7],
      [1.1, 0.1],
      [1.05, 0.7],
      [0, 1.3],
    ],
    far ? 6 : 10,
  )
  b.kind = KIND.leaf
  b.box(LEAF, 0.55, 16, 0.7, 1.1, 0.2, 0.5, { z: 0.5 })
  b.kind = KIND.plain
  b.glow = 1
  if (!far)
    for (let i = 0; i < 13; i++)
      for (const s of [-1, 1])
        ball(
          b,
          '#ffe08a',
          s * 1.02,
          5.7 + i * 0.62,
          1.05,
          0.11,
          undefined,
          5,
          3,
        )
  b.glow = 0
  // The marquee over the pavement.
  b.box(RED, 0, 4.3, 1.9, 10.4, 1.7, 3.6)
  b.box('#ffc14d', 0, 5.25, 1.9, 10.9, 0.24, 4)
  b.box('#ffc14d', 0, 3.42, 1.9, 10.9, 0.24, 4)
  b.glow = 1
  const n = far ? 0 : 18
  for (let i = 0; i < n; i++)
    ball(b, '#fff0b0', -5 + (i * 10) / (n - 1), 3.3, 3.8, 0.12, undefined, 5, 3)
  b.glow = 0
  // Doors, posters and the ticket booth.
  b.box('#7a2f2a', 0, 1.6, 0.05, 9, 3.2, 0.2)
  if (far) return
  for (const x of [-2.9, -1.7, 1.7, 2.9])
    pane(b, x, 1.5, 0.14, 0.75, 2.3, '#c98a3a', x, false)
  lathe(
    b,
    '#1f7f86',
    0,
    0,
    1,
    [
      [0.8, 0],
      [0.8, 1.1],
    ],
    8,
  )
  lathe(
    b,
    '#bfe7ea',
    0,
    1.1,
    1,
    [
      [0.76, 0],
      [0.76, 1],
    ],
    8,
  )
  lathe(
    b,
    '#ffc14d',
    0,
    2.1,
    1,
    [
      [1, 0],
      [0.2, 0.5],
      [0, 0.6],
    ],
    8,
  )
  for (const s of [-1, 1]) {
    b.box('#ffc14d', s * 5.7, 1.9, 0.1, 1.7, 2.5, 0.16)
    b.box(s < 0 ? '#2f6a8f' : '#5a9a4a', s * 5.7, 1.9, 0.16, 1.4, 2.2, 0.16)
    ball(b, ORANGE, s * 5.7, 2, 0.22, 0.45, undefined, 8, 5)
  }
}

/** Bill and Carolyn's house: white boards, blue shutters and a deep porch. */
export function home(b: Bag, far: boolean) {
  const wall = '#fff9ea'
  b.box(wall, 0, 2.2, -4.6, 13, 4.4, 8.4)
  // Clapboards.
  if (!far)
    for (let y = 1.1; y < 4.3; y += 0.4)
      b.box('#eee4cc', 0, y, -4.6, 13.06, 0.05, 8.46)
  const from = b.pos.length
  roof(b, '#7d8f9c', 4.4, 8.4, 13, 3.2, wall, 0.7)
  // The ridge runs along the street.
  b.rework(from, (v) => v.set(v.z, v.y, -v.x - 4.6))
  // A dormer with a heart-shaped window box of flowers.
  b.box(wall, 0, 6.1, -2.2, 3.2, 2.2, 2.6)
  const dormer = b.pos.length
  roof(b, '#7d8f9c', 7.2, 3.2, 2.6, 1.3, wall, 0.35)
  b.rework(dormer, (v) => v.set(v.x, v.y, v.z - 2.2))
  pane(b, 0, 6.3, -0.86, 1.3, 1.2, WHITE, 2)
  // The porch: floor, steps, posts and its own roof.
  b.kind = KIND.wood
  b.box('#a9b8bf', 0, 0.42, 1.5, 13, 0.84, 4)
  b.box('#c7d2d6', 0, 0.28, 4, 2.6, 0.56, 1.2)
  b.kind = KIND.plain
  b.box('#8c9daa', 0, 4.15, 1.6, 13.8, 0.26, 4.7, { x: 0.13 })
  const posts = [-6.2, -2.4, 2.4, 6.2]
  for (const x of posts) {
    b.box(WHITE, x, 2.4, 3.2, 0.26, 3.4, 0.26)
    if (!far) b.box('#c98a5a', x, 1.1, 3.2, 0.44, 0.7, 0.44)
  }
  if (far) {
    b.kind = KIND.glass
    b.box('#ffd98a', 0, 2.6, -0.36, 10, 1.5, 0.1)
    b.kind = KIND.plain
    return
  }
  for (const [x0, x1] of [
    [-6.2, -2.4],
    [2.4, 6.2],
  ]) {
    b.box(WHITE, (x0 + x1) / 2, 1.72, 3.2, 3.8, 0.1, 0.16)
    b.box(WHITE, (x0 + x1) / 2, 0.98, 3.2, 3.8, 0.1, 0.12)
    for (let i = 1; i < 10; i++)
      b.box(WHITE, x0 + ((x1 - x0) * i) / 10, 1.35, 3.2, 0.09, 0.74, 0.09)
  }
  for (const x of [-4.4, 4.4]) {
    pane(b, x, 2.45, -0.36, 1.6, 1.7, WHITE, x)
    for (const s of [-1, 1])
      b.box('#3f7fae', x + s * 1.35, 2.45, -0.34, 0.6, 2, 0.12)
  }
  // The front door, wide open, with light behind it.
  b.box(WHITE, 0, 2.1, -0.34, 1.9, 2.8, 0.14)
  b.kind = KIND.glass
  b.phase = 0.4
  b.box('#ffcf7a', 0, 2.05, -0.28, 1.35, 2.45, 0.12)
  b.phase = 0
  b.kind = KIND.plain
  b.box('#e8574a', -1.15, 2.05, 0.25, 0.12, 2.45, 1.2, { y: 0.35 })
  b.box('#c98a5a', 0, 0.87, 0.6, 1.5, 0.06, 0.9)
  // The chimney.
  b.kind = KIND.brick
  b.box('#b9583f', 4.6, 6.8, -5.4, 1.2, 4.6, 1.2)
  b.kind = KIND.plain
  b.box(CREAM, 4.6, 9.1, -5.4, 1.5, 0.3, 1.5)
  // Hanging baskets.
  for (const x of [-4.4, 4.4]) {
    b.tube(INK, x, 3.9, 3.2, 0.02, x, 3.3, 3.2, 0.02, 3)
    b.kind = KIND.leaf
    b.lump(LEAF, x, 3.05, 3.2, 0.42, 0.3, 0.42, x, 0)
    b.kind = KIND.plain
    for (let k = 0; k < 6; k++)
      b.lump(
        pickOf(['#ff6f91', '#ffd23f', WHITE, '#e8574a'], k + x),
        x + Math.cos(k * 1.05) * 0.38,
        3.1 + hash(k) * 0.2,
        3.2 + Math.sin(k * 1.05) * 0.38,
        0.13,
        0.12,
        0.13,
        k,
      )
  }
}

/** A round pavilion for the band. */
export function bandstand(b: Bag, far: boolean) {
  const n = 8
  const r = 5
  b.kind = KIND.wood
  lathe(
    b,
    '#e9dcc0',
    0,
    0,
    0,
    [
      [r + 0.3, 0],
      [r + 0.3, 1],
      [0, 1.02],
    ],
    n,
    Math.PI / 8,
  )
  b.kind = KIND.plain
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    b.tube(WHITE, x, 1, z, 0.13, x, 4.6, z, 0.13, far ? 3 : 6)
    if (far) continue
    const a1 = ((i + 1.5) / n) * Math.PI * 2
    const [x1, z1] = [Math.cos(a1) * r, Math.sin(a1) * r]
    // Open at the front, where the steps are.
    if (i !== 1)
      for (const y of [1.5, 2])
        b.tube(WHITE, x, y, z, 0.05, x1, y, z1, 0.05, 4, false)
    const arch = hang([x, 4.4, z], [x1, 4.4, z1], -0.35, 5)
    pipe(b, WHITE, arch, 0.08, 4)
  }
  lathe(
    b,
    (ring, k) => (ring ? (k % 2 ? CREAM : ORANGE) : WHITE),
    0,
    0,
    0,
    [
      [r + 0.8, 4.4],
      [r + 0.9, 4.75],
      [r * 0.62, 6.3],
      [r * 0.3, 7.1],
      [0.2, 7.3],
    ],
    far ? 8 : 16,
    Math.PI / 8,
  )
  lathe(
    b,
    '#c0774a',
    0,
    0,
    0,
    [
      [0.5, 4.5],
      [r + 0.75, 4.42],
    ],
    8,
    Math.PI / 8,
  )
  ball(b, ORANGE, 0, 7.9, 0, 0.75, undefined, far ? 6 : 10, far ? 4 : 6)
  b.kind = KIND.leaf
  b.box(LEAF, 0.35, 8.7, 0, 0.8, 0.12, 0.4, { z: 0.5 })
  b.kind = KIND.plain
}

/** A stand built from crates under a striped roof, buried in oranges. */
export function fruitStand(b: Bag, far: boolean) {
  b.kind = KIND.wood
  for (const x of [-4, 4])
    for (const [z, h] of [
      [-1.8, 4.2],
      [1.8, 3.5],
    ])
      b.box('#8a5a36', x, h / 2, z, 0.24, h, 0.24)
  b.box('#c98d52', 0, 1.5, -1.9, 8.2, 3, 0.16)
  b.kind = KIND.plain
  const n = far ? 1 : 10
  for (let i = 0; i < n; i++)
    b.box(
      i % 2 ? CREAM : ORANGE,
      n === 1 ? 0 : -4.23 + i * 0.94,
      3.95,
      0.1,
      9.4 / n,
      0.14,
      5.2,
      { x: 0.19 },
    )
  // Sloping bins, each with its own fruit.
  const fruit = [ORANGE, '#ffc531', '#8fbf3a', ORANGE, '#f2700f']
  for (let k = 0; k < 5; k++) {
    const x = -3.1 + k * 1.55
    b.kind = KIND.wood
    b.box('#d9a865', x, 0.62, 1.2, 1.46, 1.24, 1.5)
    b.kind = KIND.plain
    if (far) {
      b.box(fruit[k], x, 1.36, 1.1, 1.3, 0.3, 1.3, { x: 0.25 })
      continue
    }
    for (let i = 0; i < 16; i++) {
      const row = Math.floor(i / 4)
      ball(
        b,
        fruit[k],
        x - 0.5 + (i % 4) * 0.33 + (row % 2) * 0.06,
        1.3 + (3 - row) * 0.13,
        1.7 - row * 0.32,
        0.2,
        undefined,
        5,
        3,
      )
    }
  }
}

/** Oranges stacked in a pyramid as high as a door. */
export function pyramid(b: Bag, far: boolean, rows = 6, r = 0.36) {
  b.kind = KIND.wood
  b.box('#c98d52', 0, 0.2, 0, rows * r * 2 + 0.4, 0.4, rows * r * 2 + 0.4)
  b.kind = KIND.plain
  for (let y = 0; y < rows; y++) {
    const n = rows - y
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        // Only the outside of the pile can be seen.
        if (i && j && i < n - 1 && j < n - 1) continue
        ball(
          b,
          hash(i * 7 + j * 3 + y) > 0.4 ? ORANGE : PEEL,
          (i - (n - 1) / 2) * r * 2,
          0.4 + r + y * r * 1.42,
          (j - (n - 1) / 2) * r * 2,
          r,
          undefined,
          far ? 4 : 6,
          far ? 2 : 4,
        )
      }
  }
}

/** A slatted crate, heaped with oranges if `full`. */
export function crate(b: Bag, far: boolean, size = 1, full = true, seed = 1) {
  const w = 1.5 * size
  const h = 0.85 * size
  const d = 1.05 * size
  b.kind = KIND.wood
  if (far) b.box('#d9a865', 0, h / 2, 0, w, h, d)
  else {
    b.box('#a8743f', 0, h / 2, 0, w * 0.94, h * 0.96, d * 0.92)
    for (let i = 0; i < 2; i++) {
      const y = h * (0.26 + i * 0.5)
      for (const s of [-1, 1]) {
        b.box('#e2b676', 0, y, (s * d) / 2, w, h * 0.38, 0.05 * size)
        b.box('#d9a865', (s * w) / 2, y, 0, 0.05 * size, h * 0.38, d)
      }
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        b.box(
          '#c08a4c',
          (x * w) / 2,
          h / 2,
          (z * d) / 2,
          0.1 * size,
          h * 1.04,
          0.1 * size,
        )
  }
  b.kind = KIND.plain
  if (!full) return
  if (far) {
    b.box(ORANGE, 0, h * 1.1, 0, w * 0.8, h * 0.3, d * 0.8)
    return
  }
  const r = 0.2 * size
  for (let i = 0; i < 12; i++)
    fruit(
      b,
      ((i % 4) - 1.5) * r * 1.75,
      h + r * 0.2 + hash(seed * 3 + i) * r * 0.5,
      (Math.floor(i / 4) - 1) * r * 1.7,
      r,
      seed + i,
    )
}

/** The legs, tank ring and catwalk of the water tower. Its orange is alive. */
export const TOWER = { high: 17, ring: 4.4, r: 5.6 }
export function tower(b: Bag, far: boolean) {
  const { high, ring } = TOWER
  const steel = '#e9f2f4'
  const foot = ring + 2.6
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const [c, s] = [Math.cos(a), Math.sin(a)]
    b.tube(
      steel,
      c * foot,
      -1,
      s * foot,
      0.42,
      c * ring * 0.8,
      high,
      s * ring * 0.8,
      0.34,
      far ? 4 : 7,
      false,
    )
    b.box('#b9b2a6', c * foot, 0.2, s * foot, 1.6, 0.9, 1.6)
    // Braces and rods between this leg and the next.
    const a1 = a + Math.PI / 2
    const at = (u: number, k: number) => {
      const r = foot + (ring * 0.8 - foot) * u
      return [
        Math.cos(k ? a1 : a) * r,
        high * u,
        Math.sin(k ? a1 : a) * r,
      ] as const
    }
    for (const u of far ? [0.5] : [0.33, 0.66, 0.96])
      b.tube('#c9d6da', ...at(u, 0), 0.16, ...at(u, 1), 0.16, 4, false)
    if (!far)
      for (const u of [0, 0.33, 0.66]) {
        b.tube('#9fb3ba', ...at(u, 0), 0.06, ...at(u + 0.33, 1), 0.06, 3, false)
        b.tube('#9fb3ba', ...at(u, 1), 0.06, ...at(u + 0.33, 0), 0.06, 3, false)
      }
  }
  // The riser pipe, the cradle and a walk around it.
  b.tube('#2f86c9', 0, -0.5, 0, 0.7, 0, high, 0, 0.7, far ? 5 : 9, false)
  const n = far ? 10 : 20
  lathe(
    b,
    '#2f86c9',
    0,
    high - 1.4,
    0,
    [
      [0.7, 0],
      [ring * 0.85, 1.5],
      [ring, 2.2],
    ],
    n,
  )
  lathe(
    b,
    WHITE,
    0,
    high,
    0,
    [
      [ring * 0.8, 0],
      [ring + 1.6, 0],
      [ring + 1.6, 0.25],
      [ring * 0.7, 0.26],
    ],
    n,
  )
  if (far) return
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const a1 = ((i + 1) / n) * Math.PI * 2
    const r = ring + 1.5
    const p = [Math.cos(a) * r, high + 0.25, Math.sin(a) * r] as const
    const q = [Math.cos(a1) * r, high + 0.25, Math.sin(a1) * r] as const
    b.tube(RED, ...p, 0.05, p[0], p[1] + 1.1, p[2], 0.05, 3)
    for (const y of [0.55, 1.1])
      b.tube(
        RED,
        p[0],
        p[1] + y,
        p[2],
        0.05,
        q[0],
        q[1] + y,
        q[2],
        0.05,
        3,
        false,
      )
  }
  // A ladder up one leg.
  for (let i = 0; i < 22; i++) {
    const u = i / 22
    const r = foot + (ring * 0.8 - foot) * u
    b.box(
      '#9fb3ba',
      Math.SQRT1_2 * r + 0.3,
      high * u + 0.5,
      Math.SQRT1_2 * r + 0.55,
      0.8,
      0.07,
      0.07,
    )
  }
}

/** A flower bed with a small fence, for the garden club. */
export function garden(b: Bag, far: boolean, w = 9, d = 5, seed = 1) {
  b.kind = KIND.rock
  b.box('#7a5236', 0, 0.12, 0, w, 0.24, d)
  b.kind = KIND.plain
  const tones = ['#ff6f91', '#ffd23f', WHITE, '#b78cff', '#e8574a', ORANGE]
  const nx = far ? 4 : Math.round(w / 0.62)
  const nz = far ? 2 : Math.round(d / 0.8)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x =
        ((i + 0.5) / nx - 0.5) * (w - 0.5) + (hash(i + j * 9) - 0.5) * 0.2
      const z = ((j + 0.5) / nz - 0.5) * (d - 0.4)
      const c = tones[(j + Math.floor(seed)) % tones.length]
      if (far) {
        b.box(c, x, 0.5, z, w / 4.4, 0.4, d / 2.6)
        continue
      }
      const h = 0.45 + hash(i * 3 + j) * 0.25 + (j === 0 ? 0.3 : 0)
      b.kind = KIND.leaf
      b.sway = 0.05
      b.phase = hash(i + j)
      b.cone(LEAF, x, 0.2, z, 0.2, h * 0.9, 4, i)
      b.kind = KIND.plain
      ball(b, c, x, h + 0.24, z, 0.2, 0.15, 5, 2)
      b.sway = 0
    }
  if (far) return
  for (let i = 0; i <= Math.round(w / 0.5); i++)
    b.box(WHITE, -w / 2 + i * 0.5, 0.36, d / 2 + 0.2, 0.12, 0.72, 0.06)
  b.box(WHITE, 0, 0.45, d / 2 + 0.16, w, 0.09, 0.06)
}

/** The great orange tree of the town square. Its crown reaches over the road. */
export function greatTree(b: Bag, far: boolean) {
  b.kind = KIND.wood
  const n = far ? 6 : 10
  lathe(
    b,
    '#8a6244',
    0,
    0,
    0,
    [
      [3, -0.6],
      [2, 0.7],
      [1.55, 3],
      [1.6, 6],
    ],
    n,
  )
  const limbs = [
    [7.5, 12, 1.5],
    [-6, 12.5, 4],
    [1, 13, -7],
    [4, 13, 7],
    [-5, 13, -5],
  ] as const
  for (const [x, y, z] of far ? limbs.slice(0, 2) : limbs)
    pipe(
      b,
      '#7d583c',
      [
        [0, 4.6, 0],
        [x * 0.45, 8, z * 0.45],
        [x, y, z],
      ],
      (u) => 1.1 - u * 0.75,
      far ? 4 : 7,
    )
  b.kind = KIND.leaf
  const crown: [number, number, number, number][] = [
    [0, 17.5, 0, 8.4],
    [8, 14, 1.5, 6.4],
    [-7.5, 14.5, 3.5, 6.6],
    [1.5, 14, -8, 6.6],
    [3.5, 14, 8, 6.4],
    [-6, 14.5, -6.5, 6],
    [6.5, 18.5, -5, 5],
    [-4, 20, 4, 5.4],
  ]
  crown.forEach(([x, y, z, r], i) => {
    if (far && i > 4) return
    b.phase = i * 0.13
    b.sway = 0.05
    b.lump(
      i % 2 ? '#3f8a38' : '#357a34',
      x,
      y,
      z,
      r,
      r * 0.72,
      r,
      i * 3.3,
      far ? 0 : 1,
      '#64ad48',
    )
  })
  b.kind = KIND.plain
  // Oranges as big as a kart, near the outside of the crown.
  crown.forEach(([x, y, z, r], i) => {
    const many = far ? 3 : 11
    for (let k = 0; k < many; k++) {
      const a = i * 1.7 + k * 2.399
      const h = 0.35 - (1.25 * (k + 0.5)) / many
      const w = Math.sqrt(1 - h * h)
      const px = x + Math.cos(a) * w * r * 1.0
      const pz = z + Math.sin(a) * w * r * 1.0
      const py = y + h * r * 0.76
      if (
        crown.some(
          ([cx, cy, cz, cr], j) =>
            j !== i &&
            Math.hypot(px - cx, (py - cy) / 0.72, pz - cz) < cr * 0.9,
        )
      )
        continue
      b.phase = i * 0.13
      b.sway = 0.05
      ball(
        b,
        k % 3 ? ORANGE : PEEL,
        px,
        py - 0.4,
        pz,
        0.72,
        undefined,
        far ? 5 : 9,
        far ? 3 : 6,
      )
    }
  })
  b.sway = 0
}

/** A street clock with four faces. */
export function clock(b: Bag, far: boolean) {
  const iron = '#2f5a4c'
  lathe(
    b,
    iron,
    0,
    0,
    0,
    [
      [0.6, 0],
      [0.5, 0.5],
      [0.2, 0.8],
      [0.15, 3.8],
      [0.3, 4],
    ],
    far ? 5 : 9,
  )
  b.box(iron, 0, 4.8, 0, 1.6, 1.6, 1.6)
  b.cone(iron, 0, 5.6, 0, 1.3, 0.8, 4, Math.PI / 4, 0.9)
  b.glow = 0.5
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    b.box(
      '#fff4cf',
      Math.sin(a) * 0.82,
      4.8,
      Math.cos(a) * 0.82,
      i % 2 ? 0.06 : 1.25,
      1.25,
      i % 2 ? 1.25 : 0.06,
    )
  }
  b.glow = 0
  if (far) return
  for (const s of [1, -1]) {
    b.box(INK, 0.12, 4.98, s * 0.87, 0.09, 0.5, 0.04, { z: -0.6 })
    b.box(INK, 0.16, 4.72, s * 0.87, 0.08, 0.4, 0.04, { z: 1.2 })
  }
}

/** A wagon wheel, a barrel or a sack: things that lean on walls. */
export function barrel(b: Bag, far: boolean, x = 0, z = 0, color = '#a8743f') {
  b.kind = KIND.wood
  lathe(
    b,
    (j) => (j % 2 ? '#4a4f58' : color),
    x,
    0,
    z,
    [
      [0.42, 0],
      [0.5, 0.25],
      [0.52, 0.34],
      [0.52, 0.7],
      [0.5, 0.79],
      [0.42, 1.04],
      [0, 1.02],
    ],
    far ? 6 : 10,
  )
  b.kind = KIND.plain
}

export function wagonWheel(b: Bag, color = '#8a5a36') {
  hoop(b, color, 0, 0.9, 0, 0.9, 0.14, 0.12, 14)
  for (let i = 0; i < 4; i++)
    b.box(color, 0, 0.9, 0, 0.08, 1.7, 0.08, { x: (i * Math.PI) / 4 })
}

/** Half an orange, cut open to the front. */
export function slice(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const n = far ? 10 : 20
  const ring = (c: string, r0: number, r1: number, out: number) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2
      const a1 = ((i + 1) / n) * Math.PI * 2
      const at = (a: number, q: number) =>
        b.vert(x + Math.cos(a) * q, y + Math.sin(a) * q, z + out, ink(c))
      const v = [at(a0, r0), at(a1, r0), at(a0, r1), at(a1, r1)]
      if (r0 > 0) b.tri(v[0], v[2], v[1])
      b.tri(v[1], v[2], v[3])
    }
  }
  ring(PEEL, r * 0.9, r, 0)
  ring('#fff1cf', 0, r * 0.92, 0.03)
  const parts = far ? 6 : 9
  for (let i = 0; i < parts; i++) {
    const a0 = ((i + 0.08) / parts) * Math.PI * 2
    const a1 = ((i + 0.92) / parts) * Math.PI * 2
    const am = (a0 + a1) / 2
    const at = (a: number, q: number) =>
      b.vert(
        x + Math.cos(a) * q,
        y + Math.sin(a) * q,
        z + 0.07,
        ink(i % 2 ? '#ff9a2e' : '#ffab3d'),
      )
    const v = [
      at(am, r * 0.12),
      at(a0, r * 0.78),
      at(am, r * 0.84),
      at(a1, r * 0.78),
    ]
    b.tri(v[0], v[1], v[2])
    b.tri(v[0], v[2], v[3])
  }
}
