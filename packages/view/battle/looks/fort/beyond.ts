import { type Bag, hash, ink, KIND } from '../../../gp/mesh'
import { ball, hang, lathe, pipe } from '../../../gp/shapes'
import type { Signs } from '../../../gp/signs'
import { crate, gift, type Stand, standOf } from './boxes'
import {
  BULB,
  card,
  FOIL,
  lying,
  type P2,
  rect,
  ring,
  upright,
  type V3,
} from './card'
import { CORNERS } from './corners'
import { stick } from './paper'

/**
 * The living room round the fort, on Christmas Eve. A kart is as long as a
 * hand, so everything here is as large as a house. `X` and `Z` are its walls.
 */
export type Room = { X: number; Z: number; high: number }
export const roomOf = (hx: number, hz: number): Room => ({
  X: hx + 40,
  Z: hz + 38,
  high: 58,
})

type Side = 'north' | 'south' | 'east' | 'west'
const TURN: Record<Side, number> = {
  north: 0,
  east: Math.PI / 2,
  south: Math.PI,
  west: -Math.PI / 2,
}
/** A place at a wall, `along` metres to the right of its middle. */
export function spotAt({ X, Z }: Room, side: Side, along: number, out = 0) {
  const [x, z] = {
    north: [along, -Z + out],
    south: [-along, Z - out],
    east: [X - out, along],
    west: [-X + out, -along],
  }[side]
  return { x, z, yaw: TURN[side] }
}
export const against = (
  b: Bag,
  r: Room,
  side: Side,
  along: number,
  out?: number,
) => standOf(b, spotAt(r, side, along, out))

const PAPER = '#35564c'
const PANEL = '#ece2cf'
export const WINDOW = { w: 34, h: 32, y: 14 }

/** Walls with paper and panels, and the ceiling. */
export function shell(b: Bag, far: boolean, r: Room) {
  const { w: ww, h: wh, y: wy } = WINDOW
  for (const side of ['north', 'east', 'south', 'west'] as Side[]) {
    against(b, r, side, 0)()
    const wide = side === 'north' || side === 'south' ? r.X : r.Z
    const west = side === 'west'
    b.kind = KIND.plaster
    card(b, PAPER, upright(-wide, 12, 0), rect(2 * wide, r.high - 12), {
      thick: 0.4,
      folded: true,
      holes: west ? [rect(ww, wh, wide - ww / 2, wy - 12)] : [],
    })
    if (!far) {
      // Stripes, and a small golden star between them.
      b.kind = KIND.plain
      for (let x = -wide + 3; x < wide; x += 6) {
        const cut = west && Math.abs(x) < ww / 2 + 3
        const runs = cut
          ? [
              [12, wy - 2],
              [wy + wh + 2, r.high],
            ]
          : [[12, r.high]]
        for (const [y0, y1] of runs) {
          b.box('#3f6659', x, (y0 + y1) / 2, 0.03, 1.5, y1 - y0, 0.06)
          for (let y = y0 + 3; y < y1 - 2; y += 6)
            card(
              b,
              '#c9a75a',
              upright(x + 3, y + ((x / 6) % 2 ? 3 : 0), 0.05),
              ring(0, 0, 0.62, 0.62, 8, 0.4),
              { thick: 0.03, folded: true },
            )
        }
      }
    }
    // Panels of painted wood.
    b.kind = KIND.gloss
    b.box(PANEL, 0, 5.6, 0.1, 2 * wide, 12, 0.5)
    b.box(PANEL, 0, 11.9, 0.5, 2 * wide, 0.9, 1.3)
    b.box(PANEL, 0, 1.2, 0.5, 2 * wide, 2.8, 1)
    if (!far)
      for (let x = -wide + 6; x < wide - 4; x += 10)
        for (const [dx, dy, w, h] of [
          [0, 3.7, 7.4, 0.4],
          [0, 10.3, 7.4, 0.4],
          [-3.6, 7, 0.4, 6.6],
          [3.6, 7, 0.4, 6.6],
        ])
          b.box(PANEL, x + dx, dy, 0.42, w, h, 0.3)
    b.box(PANEL, 0, r.high - 1.2, 0.8, 2 * wide, 2.4, 2)
  }
  b.home()
  // The ceiling shows only from below, so that a map can be drawn from above.
  b.kind = KIND.plaster
  const c = ink('#d8cdb8')
  const [p, q] = [-1, 1].map((s) =>
    [-1, 1].map((k) => b.vert(s * r.X, r.high, k * r.Z, c)),
  )
  b.quad(p[0], q[0], p[1], q[1])
  b.kind = KIND.wood
  // Beams, open at the top as well: maps are taken from up there.
  const wood = ink('#6b4526')
  for (let x = -r.X + 14; x < r.X; x += 24) {
    const [y0, y1] = [r.high - 2.9, r.high + 0.5]
    const row = (dx: number, y: number) =>
      [-1, 1].map((k) => b.vert(x + dx, y, k * r.Z, wood))
    const side = (dx: number, y: number, ex: number, ey: number) => {
      const [p, q] = [row(dx, y), row(ex, ey)]
      b.quad(p[0], q[0], p[1], q[1])
    }
    side(-1.5, y0, 1.5, y0)
    side(-1.5, y1, -1.5, y0)
    side(1.5, y0, 1.5, y1)
  }
}

const BOARDS = [
  '#9a6236',
  '#8d5830',
  '#a46b3c',
  '#96603a',
  '#875229',
  '#a87043',
]

/** Floorboards along x. Each is as wide as a hand is long. */
export function boards(
  b: Bag,
  far: boolean,
  [x0, x1]: P2,
  [z0, z1]: P2,
  skip?: (x: number, z: number) => boolean,
) {
  const wide = 1.9
  b.kind = KIND.plain
  b.box('#2a180d', (x0 + x1) / 2, -0.62, (z0 + z1) / 2, x1 - x0, 1, z1 - z0)
  b.kind = KIND.wood
  for (let row = 0; z0 + row * wide < z1 - 0.1; row++) {
    const z = z0 + row * wide
    let x = x0 - 12 * hash(row * 1.7)
    for (let i = 0; x < x1; i++) {
      const l = 11 + 9 * hash(row * 3.1 + i)
      const from = Math.max(x, x0)
      const to = Math.min(x + l, x1)
      x += l
      if (to - from < 0.3 || skip?.((from + to) / 2, z + wide / 2)) continue
      const gap = far ? 0 : 0.05
      b.shade = 0.93 + 0.14 * hash(row + i * 9)
      card(
        b,
        BOARDS[Math.floor(hash(row * 7.7 + i * 3) * BOARDS.length)],
        lying(from + gap / 2, 0, z + wide - gap / 2),
        rect(to - from - gap, wide - gap),
        { thick: 0.1, ribs: 'u', folded: true },
      )
    }
  }
  b.shade = 1
}

const WOOL = ['#c8352e', '#2f7a4a', '#e9e2d2', '#2f5fae', '#d98a2a', '#8a4fa8']

export const FIRE = { along: 0, w: 21, h: 14.5, deep: 8 }

/** A fire of three logs in a chimney of brick, and all that stands on it. */
export function fireplace(b: Bag, far: boolean, r: Room) {
  against(b, r, 'north', FIRE.along)()
  const { w, h, deep } = FIRE
  b.kind = KIND.brick
  const brick = '#8f4a35'
  for (const k of [-1, 1])
    b.box(brick, k * (w / 2 + 3.4), h / 2 + 1, deep / 2, 6.8, h + 2, deep)
  // The front above the fire, with a flat arch.
  const bow: P2[] = Array.from({ length: 13 }, (_, i) => {
    const u = 1 - i / 6
    return [(u * w) / 2, h - 3.4 + 2.2 * Math.sqrt(1 - u * u * 0.96)] as const
  })
  card(
    b,
    brick,
    upright(0, 0, deep),
    [
      [-w / 2 - 0.1, h - 3.4],
      ...bow.slice().reverse(),
      [w / 2 + 0.1, h - 3.4],
      [w / 2 + 0.1, h + 2],
      [-w / 2 - 0.1, h + 2],
    ],
    { thick: 2, folded: true },
  )
  const top = r.high - h - 5
  b.box('#6d3628', 0, h + 5 + top / 2, 2.6, 24, top, 5.2)
  b.kind = KIND.plain
  b.box('#120b08', 0, h / 2, 0.5, w, h + 6, 0.6)
  b.box('#1b100b', 0, 0.2, 5, w, 1, 9)
  b.kind = KIND.rock
  b.box('#5b5650', 0, 0.35, deep + 2.6, w + 16, 1.3, 6)
  b.kind = KIND.wood
  b.box('#6a3f20', 0, h + 5, deep + 0.6, w + 19, 1.5, 5.4)
  b.box('#5b3419', 0, h + 3.6, deep + 0.2, w + 16, 1.4, 3.6)
  for (const [x, y, z, a, k] of [
    [-1, 1.7, 5, 0.12, 1],
    [1.6, 1.8, 3.4, -0.2, 0.9],
    [0.2, 3.3, 4.2, 0.5, 0.8],
  ]) {
    b.kind = KIND.bark
    const [dx, dy, dz] = [5.6 * k, a * 2, a * 2]
    b.tube(
      '#4a2e1c',
      x - dx,
      y - dy,
      z - dz,
      1.15,
      x + dx,
      y + dy,
      z + dz,
      1,
      12,
    )
  }
  b.kind = KIND.plain
  b.glow = 0.9
  for (let i = 0; i < (far ? 8 : 26); i++)
    b.lump(
      '#ff5a14',
      (hash(i) - 0.5) * 11,
      0.9 + hash(i * 3) * 0.6,
      3 + hash(i * 5) * 4,
      0.7,
      0.45,
      0.6,
      i,
      0,
    )
  // Tongues of fire that sway.
  b.sway = 1
  for (let i = 0; i < (far ? 7 : 19); i++) {
    const x = (hash(i * 1.7) - 0.5) * 10.5
    const tall = (9.5 - Math.abs(x) * 0.95) * (0.65 + 0.5 * hash(i * 2.9))
    b.phase = hash(i * 6.3)
    b.glow = 0.75 + 0.25 * hash(i)
    lathe(
      b,
      ['#ff7a18', '#ffa52a', '#ffd45a', '#ff5c12'][i % 4],
      x,
      1.4,
      3 + hash(i * 4.1) * 3.4,
      [
        [0.2, 0],
        [0.95, tall * 0.18],
        [0.75, tall * 0.42],
        [0.34, tall * 0.72],
        [0, tall],
      ],
      9,
    )
  }
  b.sway = b.glow = b.phase = 0
  if (far) return
  b.kind = KIND.steel
  const iron = '#2b2a2c'
  for (let i = -4; i < 5; i++)
    b.tube(
      iron,
      i * 1.5,
      0.9,
      7.6,
      0.16,
      i * 1.5,
      4 + 0.6 * Math.cos(i * 0.5),
      7.6,
      0.16,
      6,
    )
  b.tube(iron, -6.6, 3.2, 7.6, 0.18, 6.6, 3.2, 7.6, 0.18, 6)
  WOOL.forEach((c, i) => stocking(b, c, -10.5 + i * 4.2, h + 4.1, deep + 3))
  // A garland with lights in it, and candles.
  b.kind = KIND.hedge
  const green = Array.from({ length: 24 }, (_, i): V3 => [
    -19.4 + i * 1.69,
    h + 6 + 0.35 * Math.sin(i * 1.9),
    deep + 2.5,
  ])
  pipe(b, '#1f5a35', green, 0.75, 9)
  b.kind = BULB
  b.glow = 0.9
  for (let i = 0; i < 26; i++) {
    b.phase = hash(i)
    ball(
      b,
      ['#ffcf7a', '#ff6a4a', '#ffe9b8'][i % 3],
      -19 + i * 1.52,
      h + 6.3 + 0.35 * Math.sin(i * 1.7),
      deep + 3.2,
      0.26,
    )
  }
  b.glow = b.phase = 0
  for (const [x, t] of [
    [-15.5, 5.4],
    [-13.4, 3.8],
    [15, 4.6],
  ]) {
    b.kind = KIND.gloss
    const stem: P2[] = [
      [1.2, 0],
      [1.1, 0.3],
      [0.5, 0.5],
      [0.5, 0.9],
      [0.85, 1.1],
    ]
    lathe(b, '#c9a04a', x, h + 5.75, deep, stem, 16)
    b.kind = KIND.plain
    const wax: P2[] = [
      [0.62, 0],
      [0.62, t - 0.2],
      [0.4, t],
    ]
    lathe(b, '#f4ead2', x, h + 6.8, deep, wax, 14)
    b.glow = 1
    b.sway = 0.2
    const flame: P2[] = [
      [0.05, 0],
      [0.26, 0.4],
      [0.16, 0.9],
      [0, 1.4],
    ]
    lathe(b, '#ffd98a', x, h + 6.8 + t, deep, flame, 8)
    b.glow = b.sway = 0
  }
}

function stocking(b: Bag, c: string, x: number, y: number, z: number) {
  b.kind = KIND.fabric
  const leg: P2[] = [
    [0.95, 0],
    [1, -3.9],
    [2.1, -4.4],
    [2.3, -5.3],
    [1.7, -6],
    [0, -6],
    [-0.75, -5.4],
    [-0.95, -4.4],
    [-0.95, 0],
  ]
  card(b, c, upright(x, y, z), leg, { thick: 0.7, folded: true })
  const pale = c === '#e9e2d2' ? '#c8352e' : '#f8f2e4'
  b.box(pale, x, y - 0.3, z - 0.3, 2.3, 1.5, 1)
  const toe: P2[] = [
    [1.05, -5.96],
    [1.7, -5.96],
    [2.26, -5.3],
    [2.08, -4.44],
    [1.3, -4.1],
  ]
  card(b, pale, upright(x, y, z + 0.03), toe, { thick: 0.1, folded: true })
  for (let k = 0; k < 2; k++)
    b.box(pale, x, y - 1.9 - k * 1.2, z + 0.03, 1.9, 0.34, 0.06)
}

/** A fir from floor to ceiling, with every branch in its place. */
export function tree(b: Bag, far: boolean, stand: Stand, tall: number) {
  stand()
  const wide = tall * 0.3
  b.kind = KIND.bark
  b.tube(
    '#5a3a24',
    0,
    -0.2,
    0,
    tall * 0.028,
    0,
    tall * 0.9,
    0,
    tall * 0.006,
    12,
  )
  // A skirt on the floor, red with a pale rim.
  b.kind = KIND.fabric
  lathe(
    b,
    (i) => (i > 0 ? '#a82a24' : '#f1e6d0'),
    0,
    0,
    0,
    [
      [wide * 1.02, 0],
      [wide * 0.94, 0.35],
      [wide * 0.5, 0.7],
      [tall * 0.03, 1.4],
    ],
    30,
  )
  const tiers = far ? 9 : 22
  const rim = (u: number) => wide * (1 - u) ** 0.88 + 0.3
  b.kind = KIND.foliage
  b.sway = 0.05
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    const n = Math.max(6, Math.round((far ? 9 : 25) * (1 - u * 0.72)))
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5 * (i % 2) + 0.3 * hash(i * 9 + k)) / n) * Math.PI * 2
      const long = rim(u) * (0.9 + 0.2 * hash(i + k * 5))
      bough(b, far, a, tall * (0.1 + 0.86 * u), long, i * 40 + k, tall)
    }
  }
  b.sway = 0
  // Lights wind round it, baubles hang from the tips.
  const at = (u: number, a: number, out: number): V3 => {
    const r = rim(u) * out
    const y = tall * (0.1 + 0.86 * u) - r * 0.16
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }
  const many = far ? 60 : 230
  const tones = [
    '#ffd890',
    '#ff5a48',
    '#5ab8ff',
    '#7cf09a',
    '#ffd890',
    '#ff9ad0',
  ]
  b.kind = BULB
  b.glow = 0.95
  for (let i = 0; i < many; i++) {
    const u = (i + 0.5) / many
    const [x, y, z] = at(u, Math.sqrt(u) * 62, 0.98)
    b.phase = 0.5 + 0.49 * hash(i * 1.9)
    const k = tall * (far ? 0.012 : 0.0075)
    ball(b, tones[i % 6], x, y, z, k, k, 8, 5)
  }
  b.glow = b.phase = 0
  if (far) return
  const glass = ['#d0302a', '#e0b24a', '#3868b8', '#e9e4da', '#2f8a56']
  for (let i = 0; i < 66; i++) {
    const [x, y, z] = at(hash(i * 2.3) ** 1.2 * 0.9, i * 2.4, 1)
    const k = tall * (0.016 + 0.009 * hash(i))
    b.kind = i % 4 ? KIND.gloss : FOIL
    ball(b, glass[i % 5], x, y - k * 1.1, z, k)
    b.kind = KIND.steel
    b.tube(
      '#d9b45a',
      x,
      y - k * 0.2,
      z,
      k * 0.22,
      x,
      y + k * 0.15,
      z,
      k * 0.2,
      8,
    )
  }
  // A garland of foil and the star.
  b.kind = FOIL
  const chain = Array.from({ length: 120 }, (_, i): V3 => {
    const u = (i / 120) * 0.94
    const [x, y, z] = at(u, Math.sqrt(u) * 33 + 2, 0.95)
    return [x, y - 0.35 * Math.abs(Math.sin(i * 0.8)), z]
  })
  pipe(b, '#e8c25a', chain, 0.22, 6)
  b.kind = KIND.gloss
  b.glow = 1
  const k = tall * 0.055
  card(b, '#ffd95a', upright(0, tall * 1.03, 0.3), ring(0, 0, k, k, 10, 0.44), {
    thick: 0.6,
  })
  b.glow = 0
}

/** One branch: a stem that droops, with twigs of needles on both sides. */
function bough(
  b: Bag,
  far: boolean,
  a: number,
  y: number,
  long: number,
  seed: number,
  tall: number,
) {
  const [cx, cz] = [Math.cos(a), Math.sin(a)]
  const drop = long * (0.2 + 0.1 * hash(seed))
  const tone = ['#1f5a36', '#26693f', '#2f7a48', '#1b4f30'][seed % 4]
  const at = (u: number, side: number): V3 => {
    const r = long * u
    return [
      cx * r - cz * side,
      y - drop * u * u + 0.02 * tall * u,
      cz * r + cx * side,
    ]
  }
  b.phase = hash(seed)
  b.shade = 0.95 + 0.1 * hash(seed * 3)
  const n = far ? 2 : 7
  for (let i = 0; i < n; i++) {
    const u = 0.28 + (0.72 * i) / n
    const reach = long * (1.15 - 0.6 * u) * (far ? 0.42 : 0.25)
    for (const s of [-1, 1])
      needle(
        b,
        tone,
        at(u, 0),
        at(Math.min(1.06, u + 0.2), s * reach),
        long * (far ? 0.12 : 0.045),
      )
  }
  needle(b, tone, at(0.2, 0), at(1.08, 0), long * (far ? 0.14 : 0.06))
  b.shade = 1
}

/** A flat bunch of needles from p to q, highest along its rib. */
function needle(b: Bag, color: string, p: V3, q: V3, wide: number) {
  const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1
  const [sx, sz] = [(-(q[2] - p[2]) / l) * wide, ((q[0] - p[0]) / l) * wide]
  const [mx, my, mz] = [0, 1, 2].map((i) => (p[i] + q[i]) / 2)
  const c = ink(color)
  const a = b.vert(...p, c, 0.7)
  const m = b.vert(mx, my + wide * 0.4, mz, c, 1.05)
  const e = b.vert(...q, c, 1.25)
  const u = b.vert(mx + sx, my - wide * 0.5, mz + sz, c, 0.9)
  const v = b.vert(mx - sx, my - wide * 0.5, mz - sz, c, 0.9)
  b.tri(a, u, m)
  b.tri(u, e, m)
  b.tri(a, m, v)
  b.tri(m, e, v)
}

/** The frame of the window, snow on its bars, and curtains. */
export function pane(b: Bag, far: boolean, r: Room) {
  const { w, h, y } = WINDOW
  against(b, r, 'west', 0)()
  b.kind = KIND.gloss
  const white = '#efe7d8'
  for (const k of [-1, 1]) {
    b.box(white, k * (w / 2 + 0.9), y + h / 2, 0.6, 2.4, h + 3, 2)
    b.box(white, 0, y + h / 2 + k * (h / 2 + 0.7), 0.6, w + 4, 2.2, 2)
  }
  b.box(white, 0, y - 1.2, 2.2, w + 7, 1, 5.4)
  for (const x of [-w / 6, w / 6]) b.box(white, x, y + h / 2, -0.2, 0.8, h, 0.8)
  for (const k of [0.33, 0.66]) b.box(white, 0, y + h * k, -0.2, w, 0.8, 0.8)
  if (far) return
  b.kind = KIND.snow
  for (const k of [0, 0.33, 0.66])
    for (let i = 0; i < 9; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / 9
      const deep = 0.5 + 0.7 * hash(i + k * 9)
      b.lump('#e8f0ff', x, y + h * k + 0.5, -0.7, w / 14, deep, 0.7, i, 1)
    }
  b.kind = KIND.fabric
  const hem: P2[] = [
    [0.95, 0],
    [0.75, 14],
    [0.62, 22],
    [0.7, r.high - 11],
  ]
  for (const k of [-1, 1])
    for (let i = 0; i < 9; i++)
      lathe(
        b,
        i % 2 ? '#8c2b2a' : '#9c3230',
        k * (w / 2 + 0.4 + i * 0.95),
        0.6,
        2.4 + 0.5 * (i % 2),
        hem,
        10,
      )
  b.kind = KIND.wood
  const rod = r.high - 9.6
  b.tube('#5b3419', -w / 2 - 12, rod, 2.6, 0.5, w / 2 + 12, rod, 2.6, 0.5, 12)
  for (const k of [-1, 1]) ball(b, '#5b3419', k * (w / 2 + 12.3), rod, 2.6, 1.1)
}

/** A sofa so large that karts look like crumbs in it. */
export function sofa(b: Bag, far: boolean, stand: Stand) {
  stand()
  const c = '#8a5a3c'
  const [w, d] = [44, 17]
  b.kind = KIND.fabric
  b.bevel = 1.1
  b.box(c, 0, 5.2, d / 2, w, 6.4, d)
  b.box(c, 0, 12, 2.6, w - 3, 13, 5.4)
  for (const k of [-1, 1])
    b.box(c, k * (w / 2 - 0.2), 7.6, d / 2, 5.4, 11, d + 0.6)
  for (let i = -1; i < 2; i++) {
    b.box('#96653f', i * 13, 9.6, d / 2 + 2.2, 12.7, 3.4, d - 4.4)
    b.box('#96653f', i * 13, 15.4, 5.9, 12.5, 9.4, 3.4, { x: -0.16 })
  }
  b.bevel = undefined
  b.kind = KIND.wood
  for (const k of [-1, 1])
    for (const z of [2, d - 1.6])
      lathe(
        b,
        '#4b2c16',
        k * (w / 2 - 1),
        0,
        z,
        [
          [0.7, 0],
          [1, 1.8],
          [0.9, 2.3],
        ],
        14,
      )
  if (far) return
  // Cushions that lean, and a blanket of knitted squares over one arm.
  const pads: [number, number, number, string, number][] = [
    [-15, 13.6, 8.8, '#c8352e', 0.35],
    [-9.5, 13, 9.6, '#e8d9b8', -0.2],
    [14.5, 13.6, 8.8, '#2f6a58', -0.3],
  ]
  for (const [x, y, z, tone, a] of pads) {
    b.kind = KIND.fabric
    b.lump(tone, x, y, z, 3.8, 3.8, 1.7, x, 2)
    b.kind = KIND.plain
    const [k, s] = [Math.cos(a), Math.sin(a)]
    card(
      b,
      '#fff3d8',
      { o: [x, y, z + 1.78], u: [k, s, 0], v: [-s, k, 0] },
      ring(0, 0, 1.5, 1.5, 12, 0.5),
      { thick: 0.05, folded: true },
    )
  }
  b.kind = KIND.carpet
  const tones = ['#c8352e', '#e8d9b8', '#2f6a58', '#d98a2a', '#3a62a0']
  const x = w / 2 + 2.65
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 6; j++) {
      const z = 3.4 + i * 2.3
      const tone = tones[(i * 2 + j * 3) % 5]
      if (j < 3) b.box(tone, x, 11.4 - j * 2.4, z, 0.35, 2.35, 2.25)
      else b.box(tone, x - 1.1 - (j - 3) * 1.9, 13.3, z, 1.85, 0.35, 2.25)
    }
}

/** A lamp on a stand, with a shade that glows. */
export function floorLamp(b: Bag, far: boolean, stand: Stand) {
  stand()
  b.kind = KIND.steel
  const foot: P2[] = [
    [3.6, 0],
    [3.5, 0.5],
    [0.9, 1.1],
    [0.35, 2],
    [0.3, 27],
  ]
  lathe(b, '#b08a42', 0, 0, 0, foot, far ? 10 : 20)
  b.kind = KIND.fabric
  b.glow = 0.5
  const shade: P2[] = [
    [5.6, 0],
    [3.5, 8.2],
  ]
  lathe(b, '#ffd9a0', 0, 25.4, 0, shade, far ? 12 : 30)
  b.kind = KIND.plain
  b.glow = 1
  ball(b, '#fff0c8', 0, 28, 0, 1.6)
  b.glow = 0
}

const SPINES = [
  '#8c2b2a',
  '#2f5a86',
  '#3f6e4a',
  '#c89a3e',
  '#6b4a7c',
  '#d9cdb4',
  '#b8562e',
  '#27404f',
]

/** Shelves with the books and treasures of a whole family. */
export function shelves(
  b: Bag,
  far: boolean,
  stand: Stand,
  w: number,
  h: number,
) {
  stand()
  const wood = '#6b4022'
  const d = 6.4
  const rows = 5
  const level = (i: number) => 1.6 + ((h - 2.4) * i) / rows
  b.kind = KIND.wood
  for (const k of [-1, 1]) b.box(wood, (k * w) / 2, h / 2, d / 2, 1.1, h, d)
  b.box('#4d2d17', 0, h / 2, 0.3, w, h, 0.5)
  for (let i = 0; i <= rows; i++) b.box(wood, 0, level(i), d / 2, w, 0.9, d)
  b.box(wood, 0, h + 0.4, d / 2 + 0.3, w + 2.4, 1.4, d + 1.4)
  const room = (h - 2.4) / rows - 1
  for (let i = 0; i < rows; i++) {
    const y = level(i) + 0.45
    let x = -w / 2 + 1
    for (let k = 0; x < w / 2 - 3.8; k++) {
      const q = hash(i * 41 + k * 3.3)
      const tone = SPINES[Math.floor(hash(i * 13 + k * 7) * 8)]
      if (q > 0.86 && !far) {
        // Somebody left something else between them.
        b.kind = KIND.gloss
        if (k % 2) ball(b, tone, x + 1.6, y + 1.5, d * 0.6, 1.5)
        else {
          const jar: P2[] = [
            [0.9, 0],
            [1.4, 1.2],
            [1.1, 2.6],
            [0.6, 3],
            [0.8, 3.6],
          ]
          lathe(b, '#c9b8a0', x + 1.6, y, d * 0.6, jar, 16)
          b.kind = KIND.hedge
          b.lump('#3f7a44', x + 1.6, y + 4.4, d * 0.6, 1.5, 1.4, 1.5, k, 1)
        }
        x += 3.6
        continue
      }
      const wide = far ? 3 : 0.7 + 1.1 * hash(i * 17 + k)
      const tall = room * (0.68 + 0.26 * hash(i * 7 + k * 5))
      const lean = !far && q > 0.78 ? 0.16 : 0
      const mid = x + wide / 2
      b.kind = KIND.fabric
      b.box(
        tone,
        mid + lean * tall * 0.5,
        y + tall / 2,
        d * 0.52,
        wide - 0.06,
        tall,
        d * 0.72,
        { z: -lean },
      )
      if (!far && k % 2) {
        b.kind = KIND.gloss
        for (const u of [0.2, 0.78])
          b.box(
            '#d8b45c',
            mid + lean * tall * u,
            y + tall * u,
            d * 0.885,
            wide - 0.05,
            0.16,
            0.04,
          )
      }
      x += wide + lean * tall
    }
  }
}

/** The clock that waits for midnight. Its hands and pendulum are movers. */
export const CLOCK = { along: -26, y: 34, r: 4.6 }

export function clockCase(b: Bag, far: boolean, stand: Stand) {
  stand()
  b.kind = KIND.wood
  const c = '#5a3218'
  const { y, r } = CLOCK
  b.box(c, 0, 3, 3.6, 13, 6, 7.2)
  for (const k of [-1, 1]) b.box(c, k * 4.4, 16, 3, 1.6, 22, 5.6)
  b.box('#2a160b', 0, 16, 0.6, 8, 22, 0.8)
  b.box(c, 0, y, 3, 12.6, 12, 6.4)
  for (const k of [-1, 1]) b.box(c, 0, y + k * 6.6, 3.3, 14, 1.4, 7.4)
  card(
    b,
    c,
    upright(-6.8, y + 7.2, 6),
    [
      [0, 0],
      [13.6, 0],
      [12.4, 2.6],
      [9, 3.4],
      [6.8, 5.6],
      [4.6, 3.4],
      [1.2, 2.6],
    ],
    { thick: 5, folded: true },
  )
  b.kind = KIND.plain
  b.glow = 0.22
  card(b, '#f6eccf', upright(0, y, 6.26), ring(0, 0, r, r, 40), {
    thick: 0.1,
    folded: true,
  })
  b.glow = 0
  if (far) return
  b.kind = KIND.gloss
  const rim = Array.from({ length: 41 }, (_, i): V3 => {
    const a = (i / 40) * Math.PI * 2
    return [Math.cos(a) * r, y + Math.sin(a) * r, 6.3]
  })
  pipe(b, '#c9a04a', rim, 0.3, 8)
  b.kind = KIND.plain
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const [k, s] = [Math.cos(a), Math.sin(a)]
    const m = r * 0.8
    const l = i % 3 ? 0.6 : 1.1
    card(
      b,
      '#2a160b',
      { o: [s * m, y + k * m, 6.3], u: [k, -s, 0], v: [s, k, 0] },
      rect(0.26, l, -0.13, -l / 2),
      { thick: 0.04, folded: true },
    )
  }
}

/** Presents and parcels that lie about outside the fort. */
export function heap(
  b: Bag,
  far: boolean,
  at: { x: number; z: number; yaw: number },
  seed: number,
  n = 5,
) {
  const stand = standOf(b, at)
  for (let i = 0; i < n; i++) {
    const a = hash(seed + i * 2.3) * Math.PI * 2
    const d = i ? 5 + 4 * hash(seed + i) : 0
    stand(Math.cos(a) * d, Math.sin(a) * d, hash(seed + i * 4) * 2)
    const w = 4 + 4 * hash(seed + i * 7)
    const h = 3 + 5 * hash(seed + i * 9)
    const k = seed + i
    if (k % 3) gift(b, far, w, h, w * 0.8, k, CORNERS[k % 4])
    else crate(b, far, w + 1, h, w, { seed: k })
  }
  b.home()
}

/** Cookies and milk for somebody who comes later. */
export function supper(b: Bag, far: boolean, stand: Stand) {
  stand()
  b.kind = KIND.wood
  b.bevel = 0.5
  b.box('#7a4a28', 0, 11, 0, 22, 1.4, 15)
  b.bevel = undefined
  for (const x of [-9, 9])
    for (const z of [-5.6, 5.6])
      b.tube('#5b3419', x, -0.1, z, 0.7, x * 0.95, 10.6, z * 0.95, 1, 12)
  if (far) return
  b.kind = KIND.tile
  const plate: P2[] = [
    [2.2, 0],
    [4.6, 0.5],
    [5, 0.9],
    [4.5, 0.8],
    [0, 0.4],
  ]
  lathe(b, '#e9f0f2', -3, 11.7, 0, plate, 32)
  b.kind = KIND.plaster
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const [x, z] = [-3 + Math.cos(a) * 2.3, Math.sin(a) * 2.3]
    const y = 12.7 + (i % 2) * 0.3
    ball(b, '#c98a48', x, y, z, 1.7, 0.42, 20, 7)
    for (let k = 0; k < 7; k++) {
      const [dx, dz] = [hash(i * 9 + k) - 0.5, hash(i * 5 + k) - 0.5]
      ball(b, '#3a2012', x + dx * 2.1, y + 0.35, z + dz * 2.1, 0.2, 0.14, 8, 4)
    }
  }
  b.kind = KIND.gloss
  const milk: P2[] = [
    [1.7, 0],
    [2, 0.3],
    [2.1, 5.4],
    [1.9, 5.3],
    [0, 5],
  ]
  const glass: P2[] = [
    [2.14, 5.3],
    [2.24, 6.8],
    [2.12, 6.8],
    [2.05, 5.3],
  ]
  lathe(b, '#f7f6f0', 6, 11.7, 1, milk, 24)
  lathe(b, '#cfe3ea', 6, 11.7, 1, glass, 24)
}

/** The print of a child's bedsheet: moons and stars between two borders. */
function sheet(u: number, v: number) {
  const edge = Math.min(u, v, 1 - u, 1 - v)
  if (edge > 0.03 && edge < 0.055) return '#f7f0dc'
  if (edge < 0.03) return '#4f7fc4'
  // One in the middle of every field, every second row shifted.
  const [x, y] = [u * 7, v * 7]
  const row = Math.floor(y)
  const p = (((x + (row % 2) / 2) % 1) - 0.5) * 2
  const q = ((y % 1) - 0.5) * 2
  const field = Math.floor(x + (row % 2) / 2) + row * 2
  const r = Math.hypot(p, q)
  if (field % 3 === 0) {
    const moon = r < 0.62 && Math.hypot(p - 0.3, q + 0.12) > 0.5
    return moon ? '#ffd95a' : '#86aede'
  }
  const a = Math.atan2(q, p) + field
  const star = 0.36 + 0.24 * Math.cos(a * 5)
  if (r < star) return field % 3 === 1 ? '#fff6dc' : '#ffc46a'
  return '#86aede'
}

/** A bedsheet on strings: the roof above the cat's room. */
export function canopy(
  b: Bag,
  far: boolean,
  half: number,
  y: number,
  top: number,
  ceiling: number,
) {
  b.home()
  b.kind = KIND.fabric
  const n = far ? 10 : 64
  const at = (i: number, j: number): V3 => {
    const [u, v] = [(i / n) * 2 - 1, (j / n) * 2 - 1]
    const [au, av] = [Math.abs(u), Math.abs(v)]
    const d = Math.max(au, av)
    // It hangs from its corners and from a string in the middle.
    const corner = (au * av) ** 1.6
    const hem = 0.22 * Math.sin((au > av ? v : u) * 11) * d ** 5
    const h =
      y +
      (top - y) * Math.exp(-3.2 * Math.hypot(u, v)) +
      (corner - 1) * 2.1 * d ** 2 +
      hem
    const pull = 1 - 0.13 * d ** 3 * (1 - corner)
    return [u * half * pull, h, v * half * pull]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const c = ink(sheet(i / n, j / n))
      for (const under of [0, 1]) {
        const put = (k: number, m: number) => {
          const [x, h, z] = at(k, m)
          return b.vert(x, h - under * 0.06, z, c)
        }
        const [p, q] = under ? [i + 1, i] : [i, i + 1]
        b.quad(put(p, j + 1), put(q, j + 1), put(p, j), put(q, j))
      }
    }
  if (far) return
  // Strings from every corner, held by pegs, lead up into the dark.
  for (const [i, j] of [
    [0, 0],
    [n, 0],
    [n, n],
    [0, n],
  ]) {
    const [x, h, z] = at(i, j)
    b.kind = KIND.wood
    b.box('#e3c48c', x * 0.99, h + 0.3, z * 0.99, 0.3, 1.5, 0.4, { z: 0.3 })
    b.kind = KIND.fabric
    pipe(
      b,
      '#efe6d2',
      [
        [x, h + 0.6, z],
        [x * 2.1, ceiling, z * 2.1],
      ],
      0.09,
      5,
    )
  }
  pipe(
    b,
    '#efe6d2',
    [
      [0, top - 0.3, 0],
      [0, ceiling, 0],
    ],
    0.09,
    5,
  )
}

/** Strings of lights from wall to wall under the ceiling. */
export function swags(b: Bag, far: boolean, r: Room) {
  b.home()
  const tones = ['#ffd890', '#ff6a50', '#7ac8ff', '#9af0a8']
  const bulb: P2[] = [
    [0, -0.5],
    [0.42, 0],
    [0.4, 0.5],
    [0.18, 1.1],
  ]
  for (let k = 0; k < 4; k++) {
    const z = -r.Z + 24 + (k * (2 * r.Z - 48)) / 3
    const line = hang(
      [-r.X + 2, r.high - 5, z],
      [r.X - 2, r.high - 5, z + (k % 2 ? 18 : -18)],
      13,
      far ? 14 : 44,
    )
    if (!far) {
      b.kind = KIND.rubber
      pipe(b, '#1c3a2c', line, 0.12, 5)
    }
    b.kind = BULB
    b.glow = 0.95
    line.forEach(([x, y, w], i) => {
      b.phase = hash(i + k * 50) * 0.5
      lathe(b, tones[(i + k) % 4], x, y - 1.25, w, bulb, far ? 6 : 10)
    })
    b.glow = b.phase = 0
  }
}

const HUNG: [Side, number, number, string, number][] = [
  ['north', 0, 34, 'queen', 6],
  ['south', 10, 34, 'family', 5],
  ['east', 40, 30, 'sleigh', 4.4],
  ['east', -42, 31, 'racer', 4],
]

/** The children's best works, in golden frames. */
export function pictures(b: Bag, far: boolean, signs: Signs, r: Room) {
  for (const [side, along, y, key, k] of HUNG) {
    const out = side === 'north' ? 5.4 : 0.4
    const at = spotAt(r, side, along, out)
    standOf(b, at)()
    const half = 1.3 * k + 0.5
    b.kind = KIND.gloss
    b.box('#f6eedd', 0, y, 0, half * 2, half * 2, 0.4)
    b.kind = KIND.steel
    for (const q of [-1, 1]) {
      const d = q * (half + 0.4)
      b.box('#c9a04a', d, y, 0.2, 1.1, half * 2 + 1.9, 1.1)
      b.box('#c9a04a', 0, y + d, 0.2, half * 2 + 1.9, 1.1, 1.1)
    }
    b.home()
    if (far) continue
    const [s, c] = [Math.sin(at.yaw), Math.cos(at.yaw)]
    stick(signs, key, at.x - s * 0.26, y, at.z + c * 0.26, at.yaw, k)
  }
}
