import type { Block } from '../../../../battle'
import { type Bag, hash, KIND } from '../../../gp/mesh'
import { ball, hang, lathe, pipe } from '../../../gp/shapes'
import {
  arch,
  BULB,
  card,
  flap,
  heart,
  lying,
  type P2,
  ragged,
  rect,
  ring,
  tape,
  THICK,
  upright,
  type V3,
} from './card'
import type { Corner } from './corners'

/** Boxes of all sorts, and the walls, floors and ramps made of them. */

const KRAFT = ['#c4935a', '#b98650', '#cc9d66', '#b57f4a', '#c2905c']
export const kraft = (seed: number) =>
  KRAFT[Math.floor(hash(seed * 3.7 + 1) * KRAFT.length)]
const TAPES = ['#a8713a', '#b27c42', '#9c6632']
const INSIDE = '#8a5f36'

/**
 * Sets the pen down some metres right and behind the middle of a block, turned
 * and lifted. Without numbers it goes back to the middle.
 */
export type Stand = (
  dx?: number,
  dz?: number,
  turn?: number,
  y?: number,
) => void
export const standOf =
  (b: Bag, at: { x: number; z: number; yaw: number }): Stand =>
  (dx = 0, dz = 0, turn = 0, y = 0) => {
    const [c, s] = [Math.cos(at.yaw), Math.sin(at.yaw)]
    b.place(at.x + c * dx - s * dz, y, at.z + s * dx + c * dz, at.yaw + turn)
  }

export type CrateOpts = {
  seed?: number
  color?: string
  /** Closed with tape, or open with its flaps hanging out. */
  open?: boolean
  /** Width of the tape. 0 for none. */
  tape?: number
  tapeColor?: string
  /** A band painted round it. */
  band?: string
  /** Nobody comes close: the waves of its card are painted. */
  rough?: boolean
}

/** A box w by h by l metres that stands on the ground round 0, 0. */
export function crate(
  b: Bag,
  far: boolean,
  w: number,
  h: number,
  l: number,
  opts: CrateOpts = {},
) {
  const { seed = 0, open, rough } = opts
  const color = opts.color ?? kraft(seed)
  b.kind = KIND.cardboard
  if (open) {
    shell(b, far, w, h, l, color, seed, opts.rough)
    return
  }
  const [x, z] = [w / 2, l / 2]
  const top = far ? h : h - THICK
  b.box(color, 0, top / 2 - 0.1, 0, w, top + 0.2, l)
  if (far) return
  // Two flaps meet along the longer side.
  const alongZ = l >= w
  const gap = 0.035
  if (alongZ)
    for (const s of [-1, 1])
      card(b, color, lying(s < 0 ? -x : gap, h, z), rect(x - gap, l), {
        ribs: 'u',
        waves: rough ? [] : s < 0 ? [0, 2, 3] : [0, 1, 2],
      })
  else
    for (const s of [-1, 1])
      card(b, color, lying(-x, h, s > 0 ? z : -gap), rect(w, z - gap), {
        ribs: 'v',
        waves: rough ? [] : s > 0 ? [0, 1, 3] : [1, 2, 3],
      })
  const wide = opts.tape ?? Math.min(0.95, Math.min(w, l) * 0.34)
  if (wide > 0) {
    const tone = opts.tapeColor ?? TAPES[Math.floor(hash(seed + 5) * 3)]
    const down = Math.min(h * 0.4, 0.5 + hash(seed + 2) * 0.8)
    const e = 0.004
    if (alongZ) {
      tape(b, [0, h, -z - e], [0, h, z + e], [0, 1, 0], wide, tone, seed, [
        false,
        false,
      ])
      for (const s of [-1, 1])
        tape(
          b,
          [0, h + 0.01, s * z],
          [0, h - down, s * z],
          [0, 0, s],
          wide,
          tone,
          seed + s,
          [false, true],
        )
    } else {
      tape(b, [-x - e, h, 0], [x + e, h, 0], [0, 1, 0], wide, tone, seed, [
        false,
        false,
      ])
      for (const s of [-1, 1])
        tape(
          b,
          [s * x, h + 0.01, 0],
          [s * x, h - down, 0],
          [s, 0, 0],
          wide,
          tone,
          seed + s,
          [false, true],
        )
    }
  }
  if (opts.band) {
    b.kind = KIND.plain
    b.box(opts.band, 0, h * 0.5, 0, w + 0.02, h * 0.22, l + 0.02)
    b.kind = KIND.cardboard
  }
}

/** The four sides of an open box and its flaps. */
function shell(
  b: Bag,
  far: boolean,
  w: number,
  h: number,
  l: number,
  color: string,
  seed: number,
  rough?: boolean,
) {
  const [x, z] = [w / 2, l / 2]
  const sides: [V3, V3, V3, number, number][] = [
    [[-x, -0.1, z], [1, 0, 0], [0, 0, 1], w, 0],
    [[x, -0.1, -z], [-1, 0, 0], [0, 0, -1], w, 1],
    [[x, -0.1, z], [0, 0, -1], [1, 0, 0], l, 2],
    [[-x, -0.1, -z], [0, 0, 1], [-1, 0, 0], l, 3],
  ]
  b.kind = KIND.plain
  b.box('#4a3320', 0, 0.1, 0, w - 0.2, 0.2, l - 0.2)
  b.kind = KIND.cardboard
  for (const [o, u, out, wide, i] of sides) {
    card(b, color, { o, u, v: [0, 1, 0] }, rect(wide, h + 0.1), {
      back: INSIDE,
      folded: true,
    })
    if (far) continue
    const long = Math.min(0.75, Math.min(w, l) * 0.45)
    const lift = hash(seed + i * 3.1) * 1.5 - 1.2
    const from: V3 = [o[0], h, o[2]]
    const more = { curl: -0.12, rough }
    flap(b, color, from, u, out, [0, 1, 0], wide, long, lift, more)
  }
}

type Hole = (x: number, y: number, r: number, seed: number) => P2[]
const HOLES: Hole[] = [
  (x, y, r, s) =>
    ragged(rect(r * 1.9, r * 1.6, x - r * 0.95, y - r * 0.8), 0.06, s),
  (x, y, r, s) => ragged(ring(x, y, r, r, 18), 0.05, s),
  (x, y, r) => heart(x, y, r),
  (x, y, r) => ring(x, y, r * 1.15, r * 1.15, 10, 0.46),
  (x, y, r, s) => ragged(ring(x, y, r * 1.2, r * 1.2, 3), 0.04, s),
]

/** Two sheets of a big box with windows cut through both. */
function sheets(
  b: Bag,
  far: boolean,
  w: number,
  h: number,
  l: number,
  seed: number,
  holes: P2[][],
) {
  const color = kraft(seed)
  const [x, z] = [w / 2, l / 2]
  b.kind = KIND.cardboard
  const mirror = holes.map((p) => p.map(([u, v]) => [w - u, v] as const))
  const own = far ? [] : holes
  card(b, color, upright(-x, -0.1, z), rect(w, h + 0.1), {
    holes: own,
    back: INSIDE,
  })
  card(b, color, upright(x, -0.1, -z, Math.PI), rect(w, h + 0.1), {
    holes: far ? [] : mirror,
    back: INSIDE,
  })
  for (const s of [-1, 1])
    card(
      b,
      color,
      { o: [s * x, -0.1, s * z], u: [0, 0, -s], v: [0, 1, 0] },
      rect(l, h + 0.1),
      { back: INSIDE, folded: true },
    )
  if (far) return
  // Struts inside, and duct tape over the corners.
  for (let i = 1; i < 4; i++) {
    const u = -x + (w * i) / 4 + (hash(seed + i) - 0.5)
    if (holes.some((p) => p.some(([q]) => Math.abs(q - x - u) < 0.4))) continue
    card(
      b,
      INSIDE,
      { o: [u, 0, z - THICK], u: [0, 0, -1], v: [0, 1, 0] },
      rect(l - 2 * THICK, h - 0.5),
    )
  }
  for (const s of [-1, 1])
    if (hash(seed + s * 3) > 0.4)
      for (const f of [-1, 1])
        tape(
          b,
          [s * (x - 0.9), h - 0.7, f * z],
          [s * x, h - 0.45, f * z],
          [0, 0, f],
          0.5,
          '#8b9098',
          seed + s + f,
        )
}

/** Colours of children's paint: a band of prints, dots or waves on a face. */
function painted(
  b: Bag,
  w: number,
  h: number,
  z: number,
  corner: Corner,
  seed: number,
) {
  b.kind = KIND.plain
  const s = Math.sign(z)
  const style = Math.floor(hash(seed * 2.3) * 4)
  const put = (line: P2[], color: string) =>
    card(
      b,
      color,
      s > 0
        ? upright(-w / 2, 0, z + 0.012)
        : upright(w / 2, 0, z - 0.012, Math.PI),
      line,
      { thick: 0.02, folded: true },
    )
  if (style === 0) {
    // Hands dipped in paint.
    const n = Math.round(w / 1.5)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * w + (hash(seed + i) - 0.5) * 0.5
      const y = h * (0.42 + 0.3 * hash(seed + i * 3))
      hand(
        put,
        x,
        y,
        0.36 + 0.14 * hash(seed + i * 5),
        [corner.hue, corner.pale, corner.deep][i % 3],
        (hash(seed + i * 7) - 0.5) * 0.7,
      )
    }
  } else if (style === 1) {
    for (let i = 0; i * 1.1 < w - 1; i++)
      put(
        ring(
          0.7 + i * 1.1,
          h * (0.5 + 0.12 * Math.sin(i * 1.3)),
          0.3 + 0.1 * hash(seed + i),
          0.32,
          12,
        ),
        i % 2 ? corner.hue : corner.pale,
      )
  } else if (style === 2) {
    // A wave with a crest of drips.
    const top: P2[] = []
    for (let x = 0; x <= w; x += 0.35)
      top.push([
        x,
        h * 0.42 +
          0.22 * Math.sin(x * 1.7 + seed) +
          (hash(seed + x) - 0.5) * 0.05,
      ])
    put([[0, 0.02], [w, 0.02], ...top.reverse()], corner.hue)
  } else
    for (let i = 0; i * 1.7 < w - 1.2; i++)
      put(
        ring(
          0.95 + i * 1.7,
          h * 0.52,
          0.52,
          0.52,
          10,
          0.45,
          Math.PI / 2 + (hash(seed + i) - 0.5),
        ),
        i % 2 ? corner.pale : corner.hue,
      )
  b.kind = KIND.cardboard
}

function hand(
  put: (line: P2[], color: string) => void,
  x: number,
  y: number,
  r: number,
  color: string,
  turn: number,
) {
  const at = (a: number, d: number): P2 => [
    x + Math.cos(a) * d,
    y + Math.sin(a) * d,
  ]
  put(ring(x, y, r * 0.62, r * 0.6, 12), color)
  for (let i = 0; i < 5; i++) {
    const a = turn + Math.PI / 2 + (i - 2) * 0.42 + (i === 4 ? 0.25 : 0)
    const l = i === 4 || i === 0 ? 1.15 : 1.42
    const w = 0.11 * r * 1.5
    const [cx, cy] = at(a, r * 0.4)
    const [tx, ty] = at(a, r * l)
    const [nx, ny] = [-Math.sin(a) * w, Math.cos(a) * w]
    put(
      [
        [cx + nx, cy + ny],
        [cx - nx, cy - ny],
        [tx - nx, ty - ny],
        [tx + Math.cos(a) * w, ty + Math.sin(a) * w],
        [tx + nx, ty + ny],
      ],
      color,
    )
  }
}

const PEN = '#2b1b12'
const CRAYONS = ['#d8392c', '#2f74c9', '#3a9a4c', '#f0b21e', '#a14bbd', PEN]

/** What a printer, or a child with crayons, left on the plain side of a box. */
export function doodle(
  b: Bag,
  w: number,
  h: number,
  z: number,
  corner: Corner,
  seed: number,
  mid = 0,
) {
  const { kind } = b
  b.kind = KIND.plain
  const s = Math.sign(z)
  const frame =
    s > 0 ? upright(mid, 0, z + 0.01) : upright(mid, 0, z - 0.01, Math.PI)
  // A layer on top of that one.
  const nose =
    s > 0 ? upright(mid, 0, z + 0.02) : upright(mid, 0, z - 0.02, Math.PI)
  const put = (line: P2[], color: string, holes?: P2[][]) =>
    card(b, color, frame, line, { thick: 0.012, folded: true, holes })
  // A stroke of a fat pen, never quite straight.
  const stroke = (pts: P2[], color: string, r = 0.035) => {
    const sides = pts.map(([x, y], i): [P2, P2] => {
      const [p, q] = [
        pts[Math.max(0, i - 1)],
        pts[Math.min(pts.length - 1, i + 1)],
      ]
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      const k = (r * (0.8 + 0.5 * hash(seed + i * 3.7))) / l
      const [nx, ny] = [-(q[1] - p[1]) * k, (q[0] - p[0]) * k]
      return [
        [x + nx, y + ny],
        [x - nx, y - ny],
      ]
    })
    put([...sides.map((p) => p[0]), ...sides.map((p) => p[1]).reverse()], color)
  }
  const curve = (
    x: number,
    y: number,
    r: number,
    from: number,
    to: number,
    n = 14,
  ) =>
    Array.from({ length: n + 1 }, (_, i): P2 => {
      const a = from + ((to - from) * i) / n
      return [x + Math.cos(a) * r, y + Math.sin(a) * r]
    })
  const tone = (i: number) => CRAYONS[Math.floor(hash(seed + i) * 6)]
  const k = Math.min(1.35, w / 2.1, h / 2.1)
  const x = (hash(seed * 1.7) - 0.5) * Math.max(0, w - 2.2 * k)
  const y = h * (0.44 + 0.08 * hash(seed * 2.9))
  const at = (u: number, v: number): P2 => [x + u * k, y + v * k]
  const style = Math.floor(hash(seed * 4.3 + 1) * 8)
  if (style === 0) {
    // This way up.
    for (const u of [-0.42, 0.42])
      put(
        [
          [-0.1, -0.5],
          [0.1, -0.5],
          [0.1, 0.18],
          [0.3, 0.18],
          [0, 0.62],
          [-0.3, 0.18],
          [-0.1, 0.18],
        ].map(([p, q]) => at(u + p, q)),
        '#5d3417',
      )
    put(
      [
        [-0.85, -0.78],
        [0.85, -0.78],
        [0.85, -0.62],
        [-0.85, -0.62],
      ].map(([p, q]) => at(p, q)),
      '#5d3417',
    )
  } else if (style === 1) {
    // Holes to carry it by, dark inside.
    for (const u of w > 2.6 ? [-w / 4, w / 4] : [0]) {
      put(ring(u, h * 0.72, 0.5, 0.2, 20), '#7a4c26')
      card(b, '#1d110a', nose, ring(u, h * 0.72 - 0.02, 0.43, 0.14, 20), {
        thick: 0.01,
        folded: true,
      })
    }
    // Under them a car, in one go.
    stroke(
      [
        at(-0.75, -0.55),
        at(-0.72, -0.3),
        at(-0.4, -0.25),
        at(-0.2, 0.02),
        at(0.22, 0.02),
        at(0.42, -0.25),
        at(0.74, -0.3),
        at(0.76, -0.55),
        at(-0.72, -0.56),
      ],
      corner.hue,
      0.04,
    )
    for (const u of [-0.42, 0.42])
      put(ring(...at(u, -0.58), 0.17 * k, 0.17 * k, 16), PEN, [
        ring(...at(u, -0.58), 0.08 * k, 0.08 * k, 12),
      ])
  } else if (style === 2) {
    // The sun, with a face.
    put(ring(x, y, 0.46 * k, 0.46 * k, 22), '#f6c02c')
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2
      const r = i % 2 ? 0.82 : 0.95
      stroke(
        [
          at(Math.cos(a) * 0.57, Math.sin(a) * 0.57),
          at(Math.cos(a) * r, Math.sin(a) * r),
        ],
        '#ef8f1c',
        0.05,
      )
    }
    for (const u of [-0.16, 0.16])
      card(b, PEN, nose, ring(...at(u, 0.1), 0.05 * k, 0.08 * k, 12), {
        thick: 0.01,
        folded: true,
      })
    const smile = curve(x, y, 0.27 * k, -2.6, -0.54, 10)
    const inner = curve(x, y + 0.03, 0.22 * k, -2.5, -0.64, 10).reverse()
    card(b, PEN, nose, [...smile, ...inner], { thick: 0.01, folded: true })
  } else if (style === 3) {
    // Noughts and crosses. Nobody has won.
    for (const u of [-0.25, 0.25]) {
      stroke([at(u, -0.75), at(u + 0.03, 0), at(u - 0.02, 0.75)], PEN, 0.03)
      stroke([at(-0.75, u), at(0, u - 0.03), at(0.75, u + 0.02)], PEN, 0.03)
    }
    for (let i = 0; i < 9; i++) {
      const [u, v] = [((i % 3) - 1) * 0.5, (Math.floor(i / 3) - 1) * 0.5]
      const who = 'XOXOOXOXO'[(i + Math.floor(seed)) % 9]
      if (hash(seed + i * 7) > 0.8) continue
      if (who === 'O')
        put(ring(...at(u, v), 0.16 * k, 0.16 * k, 16), '#2f74c9', [
          ring(...at(u, v), 0.1 * k, 0.1 * k, 14),
        ])
      else
        for (const d of [-1, 1])
          stroke(
            [at(u - 0.14, v - d * 0.14), at(u + 0.14, v + d * 0.14)],
            '#d8392c',
          )
    }
  } else if (style === 4) {
    // A rainbow over two clouds.
    for (let i = 0; i < 5; i++)
      stroke(
        curve(x, y - 0.35 * k, (0.95 - i * 0.13) * k, 0, Math.PI, 18),
        ['#d8392c', '#ef8f1c', '#f6c02c', '#3a9a4c', '#2f74c9'][i],
        0.055 * k,
      )
    for (const u of [-0.7, 0.7])
      for (const [p, q, r] of [
        [-0.2, 0, 0.17],
        [0.04, 0.08, 0.23],
        [0.26, -0.01, 0.16],
      ])
        put(ring(...at(u + p, q - 0.42), r * k, r * k, 16), '#fbf6ea')
  } else if (style === 5) {
    // How tall everybody is, with a line for each birthday.
    const top = h * 0.86
    stroke(
      [
        [x, 0.08],
        [x + 0.02, h / 2],
        [x, top],
      ],
      PEN,
      0.03,
    )
    for (let i = 0; i < 9; i++) {
      const v = 0.3 + ((top - 0.4) * i) / 8
      const long = i % 3 ? 0.2 : 0.42
      stroke(
        [
          [x - 0.02, v],
          [x + long, v + 0.02],
        ],
        i % 3 ? PEN : tone(i),
        0.03,
      )
    }
    put(heart(x + 0.75, top - 0.3, 0.2), '#d8392c')
    put(ring(x + 0.72, h * 0.45, 0.24, 0.24, 10, 0.45), corner.hue)
  } else if (style === 6) {
    // A fish, for whoever sleeps in the middle.
    const body = curve(x - 0.1 * k, y, 0.55 * k, 0, Math.PI * 2, 24)
      .slice(0, -1)
      .map(([p, q]): P2 => [p, y + (q - y) * 0.55])
    put(body, corner.hue)
    put(
      [at(0.36, 0), at(0.85, 0.36), at(0.74, 0), at(0.85, -0.36)],
      corner.deep,
    )
    put(ring(...at(-0.4, 0.08), 0.08 * k, 0.08 * k, 12), '#fbf6ea')
    put(ring(...at(-0.41, 0.08), 0.04 * k, 0.04 * k, 10), PEN)
    for (const [u, v, r] of [
      [-0.85, 0.2, 0.09],
      [-0.95, 0.45, 0.12],
      [-0.8, 0.72, 0.07],
    ])
      put(ring(...at(u, v), r * k, r * k, 14), '#2f74c9', [
        ring(...at(u, v), r * 0.6 * k, r * 0.6 * k, 12),
      ])
  } else {
    // Stars, from the time when this box was a rocket.
    for (let i = 0; i < 6; i++) {
      const r = 0.13 + 0.17 * hash(seed + i * 11)
      put(
        ring(
          (hash(seed + i * 3) - 0.5) * (w - 0.7),
          h * (0.22 + 0.56 * hash(seed + i * 5)),
          r,
          r,
          10,
          0.45,
          Math.PI / 2 + hash(i) - 0.5,
        ),
        i % 2 ? '#fbf6ea' : tone(i),
      )
    }
  }
  b.kind = kind
}

/** Kinds of wall, from the box's own number. */
export type WallLook = 'row' | 'open' | 'sheets' | 'printed' | 'gift'
export function wallLook(seed: number): WallLook {
  const k = hash(seed * 5.1 + 2)
  return k < 0.3
    ? 'row'
    : k < 0.5
      ? 'open'
      : k < 0.74
        ? 'sheets'
        : k < 0.87
          ? 'printed'
          : 'gift'
}

/** A wall of the maze round 0, 0 with its long side on x. */
export function wall(
  b: Bag,
  far: boolean,
  stand: Stand,
  w: number,
  h: number,
  l: number,
  seed: number,
  corner: Corner,
) {
  const look = wallLook(seed)
  if (look === 'sheets') {
    const n = Math.max(1, Math.round(w / 3.4))
    const holes = Array.from({ length: n }, (_, i) => {
      const x = ((i + 0.5) / n) * w + (hash(seed + i) - 0.5) * 0.8
      return HOLES[Math.floor(hash(seed * 1.3 + i * 2.1) * HOLES.length)](
        x,
        1.55 + 0.35 * hash(seed + i * 9),
        0.5 + 0.18 * hash(seed + i * 4),
        seed + i,
      )
    })
    sheets(b, far, w, h, l, seed, holes)
  } else if (look === 'open') {
    crate(b, far, w, h, l, { seed, open: true })
    if (!far) {
      filling(b, w, h, l, seed)
      const n = Math.max(1, Math.round(w / 3.6))
      for (let i = 0; i < n; i++)
        for (const s of [-1, 1])
          doodle(
            b,
            w / n,
            h,
            (s * l) / 2,
            corner,
            seed + i * 3 + s,
            ((i + 0.5) / n - 0.5) * w,
          )
    }
  } else if (look === 'gift') gift(b, far, w, h, l, seed, corner)
  else if (look === 'printed') {
    crate(b, far, w, h, l, { seed, color: '#e6dcc8', tapeColor: '#c9bfa8' })
    if (!far)
      for (const s of [-1, 1]) painted(b, w, h, (s * l) / 2, corner, seed + s)
  } else {
    let x = -w / 2
    for (let i = 0; x < w / 2 - 0.05; i++) {
      let wide = 1.9 + 1.8 * hash(seed + i * 3.3)
      if (w / 2 - x - wide < 1.5) wide = w / 2 - x
      const tall = h - [0, 0.06, 0.2, 0.34][Math.floor(hash(seed + i * 7) * 4)]
      const deep = l - 0.12 * hash(seed + i)
      stand(x + wide / 2, 0)
      crate(b, far, wide - 0.03, tall, deep, {
        seed: seed + i,
        color:
          hash(seed + i * 11) > 0.82
            ? [corner.hue, '#efe6d2', corner.deep][i % 3]
            : undefined,
      })
      if (!far)
        for (const s of [-1, 1])
          if (wide > 1.4 && hash(seed * 1.9 + i * 5 + s) < 0.94)
            doodle(b, wide, tall, (s * deep) / 2, corner, seed + i * 3 + s)
      x += wide
    }
    stand()
  }
}

/** What is packed in an open box: paper, foam and somebody's toys. */
function filling(b: Bag, w: number, h: number, l: number, seed: number) {
  b.kind = KIND.plain
  const n = Math.round(w / 0.8)
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) / n) * w
    b.lump(
      hash(seed) > 0.5 ? '#efe9dc' : '#d8b98a',
      x,
      h - 0.85 - 0.2 * hash(seed + i),
      (hash(seed + i * 3) - 0.5) * 0.3,
      0.5,
      0.4,
      l * 0.3,
      seed + i,
      0,
    )
  }
}

/** A long present: paper with stripes or dots, ribbon and a bow. */
export function gift(
  b: Bag,
  far: boolean,
  w: number,
  h: number,
  l: number,
  seed: number,
  corner: Corner,
) {
  b.kind = KIND.gloss
  b.box(corner.hue, 0, h / 2 - 0.05, 0, w, h + 0.1, l)
  if (far) return
  const ribbon = corner.pale
  for (let x = -w / 2 + w / 6; x < w / 2; x += w / 3) {
    b.box(ribbon, x, h / 2, 0, 0.42, h + 0.03, l + 0.04)
    bow(b, ribbon, x, h, 0, 0.62)
  }
  b.kind = KIND.plain
  const n = Math.round(w * 1.6)
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n - 0.5
      const y = 0.35 + (h - 0.7) * hash(seed + i * 3.7 + s)
      if (Math.abs(((x * w + w / 2 + w / 6) % (w / 3)) - 0) < 0.4) continue
      card(
        b,
        i % 3 ? '#fff4dc' : corner.deep,
        s > 0
          ? upright(x * w, y, l / 2 + 0.014)
          : upright(x * w, y, -l / 2 - 0.014, Math.PI),
        i % 2 ? ring(0, 0, 0.17, 0.17, 10) : ring(0, 0, 0.26, 0.26, 10, 0.42),
        { thick: 0.02, folded: true },
      )
    }
}

/** Two loops and two tails of ribbon. */
export function bow(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const kind = b.kind
  b.kind = KIND.gloss
  for (const s of [-1, 1]) {
    const loop: V3[] = []
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI * 2
      loop.push([
        x + s * r * (0.62 - 0.62 * Math.cos(a)),
        y +
          r * 0.12 +
          r * 0.5 * Math.abs(Math.sin(a / 2)) +
          r * 0.34 * Math.sin(a) * 0.8,
        z,
      ])
    }
    for (let i = 0; i + 1 < loop.length; i++)
      band(b, color, loop[i], loop[i + 1], r * 0.42)
    band(
      b,
      color,
      [x, y + 0.1, z + s * 0.05],
      [x + s * r * 1.1, y + 0.03, z + s * r * 0.7],
      r * 0.34,
    )
  }
  ball(b, color, x, y + r * 0.22, z, r * 0.24)
  b.kind = kind
}

/** A strip of ribbon between two points, level across z. */
function band(b: Bag, color: string, p: V3, q: V3, wide: number) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
  if (l < 0.01) return
  b.box(
    color,
    (p[0] + q[0]) / 2,
    (p[1] + q[1]) / 2,
    (p[2] + q[2]) / 2,
    l * 1.06,
    0.035,
    wide,
    {
      y: -Math.atan2(q[2] - p[2], q[0] - p[0]),
      z: Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2])),
    },
  )
}

/** Rolls and tubes that stand where walls meet. */
export function post(
  b: Bag,
  far: boolean,
  blk: Block,
  seed: number,
  corner: Corner,
) {
  const { r, y1: h } = blk
  const kind = hash(seed * 7.7)
  const n = far ? 10 : 24
  if (kind < 0.55) {
    // A roll of wrapping paper.
    const tones =
      kind < 0.2
        ? [corner.hue, '#fff4dc']
        : kind < 0.4
          ? [corner.deep, corner.pale]
          : ['#fff4dc', corner.hue, corner.pale]
    const rows: P2[] = Array.from(
      { length: 13 },
      (_, i) => [r, (h * i) / 12 - 0.02] as const,
    )
    b.kind = KIND.gloss
    lathe(
      b,
      (i, k) => tones[(i + (kind < 0.2 ? k : 0)) % tones.length],
      0,
      0,
      0,
      [...rows, [r - 0.1, h]],
      kind < 0.2 ? 12 : n,
    )
    b.kind = KIND.cardboard
    lathe(
      b,
      '#b98650',
      0,
      0,
      0,
      [
        [r - 0.1, h],
        [0.42, h - 0.02],
        [0.4, h - 0.9],
        [0, h - 0.9],
      ],
      n,
    )
  } else {
    // The tube of a poster, wound from a strip.
    b.kind = KIND.cardboard
    lathe(
      b,
      kraft(seed),
      0,
      0,
      0,
      [
        [r, -0.1],
        [r, h - 0.04],
      ],
      n,
    )
    b.kind = KIND.gloss
    lathe(
      b,
      '#f4f1e8',
      0,
      0,
      0,
      [
        [r + 0.05, h - 0.34],
        [r + 0.05, h - 0.02],
        [r - 0.14, h],
        [r - 0.2, h - 0.12],
        [0, h - 0.12],
      ],
      n,
    )
    if (far) return
    b.kind = KIND.plain
    const seam: V3[] = Array.from({ length: 41 }, (_, i) => {
      const a = (i / 40) * Math.PI * 4
      return [Math.cos(a) * r, (i / 40) * (h - 0.4), Math.sin(a) * r]
    })
    pipe(b, '#8f6236', seam, 0.018, 3)
  }
}

/** Bulbs on a wire that hangs in arcs from hooks. Gives where they are lit. */
export function bulbs(
  b: Bag,
  far: boolean,
  from: V3,
  to: V3,
  tones: readonly string[],
  seed: number,
  { gap = 0.78, size = 1, hooks = 2.4, sag: deep = 0 } = {},
) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const arcs = Math.max(1, Math.round(long / hooks))
  const kind = b.kind
  const lerp = (u: number): V3 => [
    from[0] + (to[0] - from[0]) * u,
    from[1] + (to[1] - from[1]) * u,
    from[2] + (to[2] - from[2]) * u,
  ]
  const wire: V3[] = []
  const each = Math.max(1, Math.round(long / arcs / gap))
  let k = 0
  for (let i = 0; i < arcs; i++) {
    const p = lerp(i / arcs)
    const q = lerp((i + 1) / arcs)
    const sag = deep || 0.16 + 0.12 * hash(seed + i)
    const line = hang(p, q, sag, 6)
    wire.push(...(i ? line.slice(1) : line))
    const marks = hang(p, q, sag, each)
    for (let j = i ? 1 : 0; j < marks.length; j++) {
      const [x, y, z] = marks[j]
      const tone = tones[((k * 7 + seed) % tones.length) | 0]
      if (!far) {
        b.kind = KIND.rubber
        b.cone('#1d4a34', x, y - 0.14 * size, z, 0.085 * size, 0.2 * size, 5)
      }
      b.kind = BULB
      b.glow = 0.85
      b.phase = hash(seed * 1.9 + k) * 0.999
      lathe(
        b,
        tone,
        x,
        y - 0.13 * size,
        z,
        [
          [0, -0.34 * size],
          [0.055 * size, -0.27 * size],
          [0.105 * size, -0.12 * size],
          [0.085 * size, -0.02 * size],
          [0.06 * size, 0],
        ],
        far ? 5 : 8,
      )
      b.glow = 0
      b.phase = 0
      k++
    }
  }
  if (!far) {
    b.kind = KIND.rubber
    pipe(b, '#17382a', wire, 0.028, 4)
  }
  b.kind = kind
}

/** The floor above a tunnel: a thick lid with a painted rim. */
export function deck(b: Bag, far: boolean, blk: Block, seed: number) {
  const [w, l] = [2 * blk.hx, 2 * blk.hz]
  const thick = blk.y1 - blk.y0
  b.kind = KIND.cardboard
  const color = kraft(seed)
  if (far) {
    b.box(color, 0, (blk.y0 + blk.y1) / 2, 0, w, thick, l)
    return
  }
  // Three sheets glued on each other, so that it can bear a kart.
  const each = thick / 3
  for (let i = 0; i < 3; i++)
    card(
      b,
      i === 1 ? kraft(seed + 3) : color,
      lying(-w / 2, blk.y1 - i * each, l / 2),
      rect(w, l),
      { thick: each - 0.004, ribs: i % 2 ? 'u' : 'v' },
    )
  for (const s of [-1, 1])
    tape(
      b,
      [-w / 2, blk.y1, s * l * 0.26],
      [w / 2, blk.y1, s * l * 0.26],
      [0, 1, 0],
      0.8,
      '#b27c42',
      seed + s,
      [false, false],
    )
}

/** A ramp cut from one great sheet, with sides that show how it is held up. */
export function ramp(
  b: Bag,
  far: boolean,
  blk: Block,
  seed: number,
  corner: Corner,
) {
  const { hx, hz, y1, y2 = y1 } = blk
  const rise = y2 - y1
  const long = Math.hypot(2 * hz, rise)
  const up: V3 = [0, rise / long, (-2 * hz) / long]
  const color = kraft(seed)
  b.kind = KIND.cardboard
  // The lip lies a little lower than the floor, so that it never shows an edge.
  const top = { o: [-hx, y1, hz] as V3, u: [1, 0, 0] as V3, v: up }
  card(b, color, top, rect(2 * hx, long), { ribs: 'u' })
  const low = Math.min(y1, y2)
  for (const s of [-1, 1]) {
    // Triangles on both sides, with a window where there is room for one.
    const e: P2[] =
      s > 0
        ? [
            [0, -0.1],
            [2 * hz, -0.1],
            [2 * hz, y2 - THICK],
            [0, y1 - THICK + (y1 > low ? 0 : 0.02)],
          ]
        : [
            [0, -0.1],
            [2 * hz, -0.1],
            [2 * hz, y1 - THICK + 0.02],
            [0, y2 - THICK],
          ]
    const at = {
      o: [s * (hx - 0.06), 0, s > 0 ? hz : -hz] as V3,
      u: [0, 0, -s] as V3,
      v: [0, 1, 0] as V3,
    }
    const tall = Math.max(y1, y2)
    const u = s > 0 === y2 > y1 ? hz * 1.5 : hz * 0.5
    const holes =
      !far && tall > 2.6
        ? [ragged(arch(u - 0.6, 0.35, 1.2, 1.3), 0.05, seed + s)]
        : []
    card(b, kraft(seed + 2), at, e, { holes, back: INSIDE })
  }
  if (far) return
  // A road of masking tape: two edges and arrows that point up.
  const n: V3 = [0, (2 * hz) / long, rise / long]
  const on = (x: number, d: number): V3 => [x, y1 + up[1] * d, hz + up[2] * d]
  for (const s of [-1, 1])
    tape(
      b,
      on(s * (hx - 0.55), 0.1),
      on(s * (hx - 0.55), long - 0.1),
      n,
      0.34,
      corner.pale,
      seed + s,
    )
  const steps = Math.max(2, Math.floor(long / 2.1))
  for (let i = 0; i < steps; i++) {
    const d = ((i + 0.35) / steps) * long
    for (const s of [-1, 1])
      tape(
        b,
        on(s * 1.7, d),
        on(s * 0.0, d + 0.9),
        n,
        0.42,
        i % 2 ? corner.hue : corner.pale,
        seed + i * 3 + s,
      )
  }
}

/** Half a bump: a tray of eggs turned over, under a sheet of card. */
export function hump(
  b: Bag,
  far: boolean,
  blk: Block,
  seed: number,
  corner: Corner,
) {
  ramp(b, far, blk, seed, corner)
  if (far) return
  const { hx, hz, y1, y2 = y1 } = blk
  b.kind = KIND.plaster
  const n = Math.round(hz / 0.55)
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      const h = y1 + (y2 - y1) * u - 0.12
      if (h < 0.2) continue
      const cup: P2[] = [
        [0.5, 0],
        [0.42, h * 0.5],
        [0.24, h * 0.92],
        [0, h],
      ]
      lathe(b, '#8f9aa6', s * (hx + 0.02), 0, hz - u * 2 * hz, cup, 16)
    }
}

/** A solid part of the upper floor: large boxes pushed together. */
export function stack(
  b: Bag,
  far: boolean,
  stand: Stand,
  blk: Block,
  seed: number,
  corner: Corner,
) {
  const [w, l, h] = [2 * blk.hx, 2 * blk.hz, blk.y1]
  if (far) {
    crate(b, true, w, h, l, { seed })
    return
  }
  const cut = 0.38 + 0.24 * hash(seed)
  const parts: [number, number, number, number][] =
    hash(seed + 1) > 0.5
      ? [
          [-w / 2, -l / 2, w * cut, l],
          [-w / 2 + w * cut, -l / 2, w * (1 - cut), l * 0.5],
          [-w / 2 + w * cut, 0, w * (1 - cut), l * 0.5],
        ]
      : [
          [-w / 2, -l / 2, w, l * cut],
          [-w / 2, -l / 2 + l * cut, w * 0.5, l * (1 - cut)],
          [0, -l / 2 + l * cut, w * 0.5, l * (1 - cut)],
        ]
  parts.forEach(([x, z, pw, pl], i) => {
    stand(x + pw / 2, z + pl / 2)
    crate(b, false, pw - 0.02, h, pl - 0.02, {
      seed: seed + i * 2.7,
      color: i === 1 && hash(seed + 8) > 0.6 ? corner.deep : undefined,
    })
  })
  // Drawings all round it, one on each half of a side.
  for (const turn of [0, 1]) {
    stand(0, 0, (turn * Math.PI) / 2)
    const [wide, deep] = turn ? [l, w] : [w, l]
    for (const s of [-1, 1])
      for (const u of [-1, 1])
        doodle(
          b,
          wide * 0.42,
          h,
          s * (deep / 2 + 0.004),
          corner,
          seed * 1.3 + turn * 5 + s * 2 + u * 7,
          (u * wide) / 4,
        )
  }
  stand()
}

export { INSIDE }
