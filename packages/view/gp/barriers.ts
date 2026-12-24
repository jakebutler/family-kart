import type * as T from 'three'
import type { GpSample } from '../../gp/types'
import { PLANTS } from './foliage'
import { put, reach } from './land'
import { type Bag, dimmed, FENCE, hash, ink, KIND } from './mesh'
import { ball } from './shapes'
import type { Rail } from './theme'

/**
 * Fences, boards and barriers as one sees them from a kart: rounded, bolted
 * together and marked by tyres. Each piece runs for four metres, along three
 * stations of the road.
 */

type V3 = { x: number; y: number; z: number }
/** Metres away from the road, metres up, and how light it is there. */
type Edge = readonly [out: number, y: number, shade?: number]

const RUBBER = '#26242b'
const NAVY = '#2a3350'
const CREAM = '#fff6e4'

/** Four metres along one side of the road. */
class Piece {
  private at: V3[]
  private out: V3[]
  readonly yaw: number
  /** Metres along the road at which it begins. */
  private from: number

  constructor(
    readonly b: Bag,
    stops: readonly GpSample[],
    readonly side: number,
    readonly i: number,
  ) {
    this.at = stops.map((s) =>
      put(s, side * (reach(s, side) + 0.25), 0, { x: 0, y: 0, z: 0 }),
    )
    this.out = stops.map((s) => ({
      x: -s.nx * side,
      y: -s.ny * side,
      z: -s.nz * side,
    }))
    this.from = stops[0].s
    const [a, , c] = this.at
    this.yaw = -Math.atan2(c.x - a.x, c.z - a.z)
  }

  /** `u` is 0 where the piece begins and 1 where it ends. */
  spot(u: number, out: number, y: number): V3 {
    const k = u < 0.5 ? 0 : 1
    const w = u * 2 - k
    const [a, b, m, n] = [
      this.at[k],
      this.at[k + 1],
      this.out[k],
      this.out[k + 1],
    ]
    const mix = (c: 'x' | 'y' | 'z') =>
      a[c] + (b[c] - a[c]) * w + (m[c] + (n[c] - m[c]) * w) * out
    return { x: mix('x'), y: mix('y') + y, z: mix('z') }
  }

  vert(u: number, out: number, y: number, c: T.Color, shade = 1) {
    const p = this.spot(u, out, y)
    const v = this.b.vert(p.x, p.y, p.z, c, shade)
    // Karts leave their marks on it: see `fence` in paint.ts.
    this.b.lane.push(v, y, FENCE - this.from - u * 4)
    return v
  }

  /** From the side of the road over the top to the back, or all the way round. */
  sweep(
    edges: readonly Edge[],
    color: string | T.Color | ((k: number) => string | T.Color),
    {
      us = [0, 0.5, 1],
      closed = false,
      caps = [false, false] as readonly boolean[],
    } = {},
  ) {
    const { b, side } = this
    const n = edges.length
    const tone = (k: number) =>
      ink(typeof color === 'function' ? color(k) : color)
    const count = closed ? n : n - 1
    for (let k = 0; k < count; k++) {
      const [p, q] = [edges[k], edges[(k + 1) % n]]
      const c = tone(k)
      const rows = us.map((u) => {
        const wear = 0.95 + 0.09 * hash(this.i * 3.1 + Math.round(u * 8) * 7.7)
        return [p, q].map(([o, y, shade = 1]) =>
          this.vert(u, o, y, c, shade * wear),
        )
      })
      for (let j = 0; j + 1 < rows.length; j++) {
        const [[a0, a1], [b0, b1]] = [rows[j], rows[j + 1]]
        if (side > 0) b.quad(a0, a1, b0, b1)
        else b.quad(a1, a0, b1, b0)
      }
    }
    for (const end of [0, 1]) {
      if (!caps[end]) continue
      const u = end ? us[us.length - 1] : us[0]
      const c = tone(Math.floor(n / 2))
      const ring = edges.map(([o, y]) => this.vert(u, o, y, c, 0.8))
      for (let k = 1; k + 1 < n; k++)
        if (end > 0 === side > 0) b.tri(ring[0], ring[k + 1], ring[k])
        else b.tri(ring[0], ring[k], ring[k + 1])
    }
  }

  /** A flat shape on the face towards the road, given in `u` and height. */
  flat(
    points: readonly (readonly [u: number, y: number])[],
    c: string | T.Color,
    face: (y: number) => number,
    shade = 1,
  ) {
    const { b, side } = this
    const tone = ink(c)
    const ring = points.map(([u, y]) => this.vert(u, face(y), y, tone, shade))
    // Which way round were they given?
    let area = 0
    points.forEach(([u, y], k) => {
      const [v, z] = points[(k + 1) % points.length]
      area += u * z - v * y
    })
    for (let k = 1; k + 1 < ring.length; k++)
      if (area > 0 === side > 0) b.tri(ring[0], ring[k + 1], ring[k])
      else b.tri(ring[0], ring[k], ring[k + 1])
  }

  /** Has a shape of the kit stand here, turned along the road. */
  stand(u: number, out: number, y: number, draw: (b: Bag) => void) {
    const p = this.spot(u, out, y)
    this.b.place(p.x, p.y, p.z, this.yaw)
    draw(this.b)
    this.b.home()
  }

  /** What karts have left on it. */
  scuffs(face: (y: number) => number, low: number, high: number, c: string) {
    const many = Math.floor(hash(this.i * 5.3 + this.side) * 3.4) - 1
    for (let k = 0; k < many; k++) {
      const seed = this.i * 11.3 + k * 17.1 + this.side
      const half = hash(seed) < 0.5 ? 0 : 0.5
      const u0 = half + 0.02 + hash(seed * 1.3) * 0.16
      const long = 0.12 + hash(seed * 1.7) * 0.16
      const y = low + (high - low) * hash(seed * 2.1)
      const climb = (hash(seed * 2.9) - 0.4) * 0.12
      // Rubber, thin enough for the paint to show through.
      const tone = ink(RUBBER).clone().lerp(ink(c), 0.3)
      for (const lane of [0, 0.045 + hash(seed * 3.7) * 0.03]) {
        const at = (w: number): readonly [number, number] => [
          u0 + long * w,
          y + lane + climb * w * w,
        ]
        const thick = 0.012 + 0.014 * hash(seed * 4.1 + lane)
        const top = [0.25, 0.5, 0.75].map((w): [number, number] => {
          const [u, h] = at(w)
          return [u, h + thick]
        })
        const under = [0.75, 0.5, 0.25].map((w): [number, number] => {
          const [u, h] = at(w)
          return [u, h - thick]
        })
        this.flat(
          [at(0), ...under.slice().reverse(), at(1), ...top.slice().reverse()],
          tone,
          face,
        )
      }
    }
  }
}

/** A bar with rounded edges. */
function rounded(
  y0: number,
  y1: number,
  thick: number,
  r = Math.min(0.045, thick * 0.32, (y1 - y0) * 0.32),
): Edge[] {
  const h = thick / 2
  const k = r * 0.3
  return [
    [-h + r, y0, 0.7],
    [-h + k, y0 + k, 0.74],
    [-h, y0 + r, 0.8],
    [-h, y1 - r, 1],
    [-h + k, y1 - k, 1.04],
    [-h + r, y1, 1.06],
    [h - r, y1, 1.06],
    [h - k, y1 - k, 1.02],
    [h, y1 - r, 0.98],
    [h, y0 + r, 0.8],
    [h - k, y0 + k, 0.74],
    [h - r, y0, 0.7],
  ]
}

const round = (o: number, y: number, r: number, n = 10): Edge[] =>
  Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2
    return [o - Math.cos(a) * r, y + Math.sin(a) * r, 0.9 + 0.14 * Math.sin(a)]
  })

type Draw = (p: Piece, r: Rail, ends: readonly boolean[]) => void

/** Concrete blocks, each lifted into its place by a crane. */
const jersey: Draw = (p, r) => {
  const { b, i } = p
  const [low, mid, top] = r.beams
  const high = (top ?? mid ?? low).y1
  const cap = (top ?? low).color
  const { color } = low
  const w = low.thick / 2
  const edges: Edge[] = [
    [-w + 0.015, 0, 0.55],
    [-w, 0.03, 0.62],
    [-w, 0.09, 0.8],
    [-w * 0.86, 0.13, 0.95],
    [-w * 0.52, high * 0.42, 0.98],
    [-w * 0.42, high * 0.62, 1],
    [-w * 0.4, high - 0.15, 1.02],
    [-w * 0.4, high - 0.05, 1.03],
    [-w * 0.32, high - 0.012, 1.05],
    [-w * 0.2, high, 1.06],
    [w * 0.2, high, 1.06],
    [w * 0.36, high - 0.02, 1.04],
    [w * 0.4, high - 0.15, 1],
    [w * 0.52, high * 0.42, 0.95],
    [w, 0.1, 0.8],
    [w, 0, 0.55],
  ]
  b.kind = KIND.concrete
  p.sweep(edges, (k) => (k >= 6 && k < 12 ? cap : color), {
    us: [0.004, 0.25, 0.5, 0.75, 0.996],
    caps: [true, true],
  })
  const face = (y: number) => {
    for (let k = 1; k < 9; k++) {
      const [q, s] = [edges[k], edges[k + 1]]
      if (y <= s[1])
        return q[0] + ((s[0] - q[0]) * (y - q[1])) / (s[1] - q[1] || 1) - 0.006
    }
    return -w * 0.4
  }
  b.kind = KIND.plain
  // Slots for the forks of a lift, and an eye that shines back.
  for (const u of [0.24, 0.76])
    p.flat(
      [
        [u - 0.07, 0.025],
        [u + 0.07, 0.025],
        [u + 0.06, 0.085],
        [u - 0.06, 0.085],
      ],
      '#3a3840',
      () => -w - 0.004,
    )
  if (i % 4 === 0)
    p.stand(0.5, -w * 0.42, high * 0.66, (q) => {
      q.box('#3a3f4c', 0, 0, 0, 0.035, 0.1, 0.16)
      q.kind = KIND.gloss
      for (const z of [-0.036, 0.036])
        q.box('#ffae2b', p.side * -0.02, 0, z, 0.02, 0.07, 0.055)
      q.kind = KIND.plain
    })
  b.kind = KIND.rubber
  p.scuffs(face, 0.16, high * 0.6, color)
}

/** What sponsors get for their money. */
const PRINTS: ((
  p: Piece,
  c: string,
  y0: number,
  y1: number,
  face: () => number,
) => void)[] = [
  // Slanting stripes.
  (p, c, y0, y1, face) => {
    for (const u of [0.04, 0.16, 0.28, 0.52, 0.64, 0.76])
      p.flat(
        [
          [u, y0],
          [u + 0.06, y0],
          [u + 0.16, y1],
          [u + 0.1, y1],
        ],
        c,
        face,
      )
  },
  // Balloons in a row.
  (p, c, y0, y1, face) => {
    const r = (y1 - y0) * 0.36
    for (const [k, u] of [0.1, 0.25, 0.4, 0.6, 0.75, 0.9].entries())
      p.flat(
        Array.from({ length: 14 }, (_, j) => {
          const a = (j / 14) * Math.PI * 2
          const s = k % 2 ? r : r * 0.62
          return [
            u + (Math.cos(a) * s) / 4,
            (y0 + y1) / 2 + Math.sin(a) * s,
          ] as const
        }),
        c,
        face,
      )
  },
  // Stars.
  (p, c, y0, y1, face) => {
    const r = (y1 - y0) * 0.42
    for (const u of [0.13, 0.36, 0.64, 0.87])
      for (let j = 0; j < 5; j++) {
        const at = (a: number, d: number) => {
          const t = (a / 5) * Math.PI * 2
          return [
            u + (Math.sin(t) * d) / 4,
            (y0 + y1) / 2 + Math.cos(t) * d,
          ] as const
        }
        p.flat(
          [at(j, r), at(j + 0.5, r * 0.45), at(j, 0), at(j - 0.5, r * 0.45)],
          c,
          face,
        )
      }
  },
  // A chequered band.
  (p, c, y0, y1, face) => {
    const h = (y1 - y0) / 3
    for (let k = 0; k < 24; k++)
      for (let j = k % 2; j < 3; j += 2)
        p.flat(
          [
            [k / 24, y0 + j * h],
            [(k + 1) / 24, y0 + j * h],
            [(k + 1) / 24, y0 + (j + 1) * h],
            [k / 24, y0 + (j + 1) * h],
          ],
          c,
          face,
        )
  },
  // A wave.
  (p, c, y0, y1, face) => {
    const n = 16
    const at = (k: number) =>
      y0 + (y1 - y0) * (0.5 + 0.3 * Math.sin((k / n) * Math.PI * 4))
    for (let k = 0; k < n; k++)
      p.flat(
        [
          [k / n, y0],
          [(k + 1) / n, y0],
          [(k + 1) / n, at(k + 1)],
          [k / n, at(k)],
        ],
        c,
        face,
      )
  },
]

/** A padded top edge, in lengths that are strapped on. */
function pad(p: Piece, y: number, r: number, c: string, strap: string) {
  p.b.kind = KIND.fabric
  p.sweep(round(0, y, r, 12), c, {
    us: [0.006, 0.02, 0.25, 0.5, 0.75, 0.98, 0.994],
    closed: true,
    caps: [true, true],
  })
  p.b.kind = KIND.plain
  for (const u of [0.18, 0.82])
    p.sweep(round(0, y, r + 0.006, 12), strap, {
      us: [u - 0.008, u + 0.008],
      closed: true,
    })
}

function feet(p: Piece, high: number, c: string) {
  for (const u of [0.06, 0.94])
    p.stand(u, 0.12, 0, (b) => {
      b.box(c, 0, high / 2, 0, 0.07, high, 0.09)
      b.box(c, p.side * 0.12, 0.03, 0, 0.42, 0.06, 0.1)
    })
}

const board: Draw = (p, r) => {
  const { b, i } = p
  const [low, top] = r.beams
  const h = low.thick / 2
  feet(p, top.y0, '#59606e')
  b.kind = KIND.gloss
  p.sweep(rounded(low.y0, low.y1 + 0.02, low.thick * 0.6), low.color, {
    us: [0.004, 0.25, 0.5, 0.75, 0.996],
    closed: true,
    caps: [true, true],
  })
  const face = () => -h * 0.6 - 0.005
  const pale = ink(low.color).getHSL({ h: 0, s: 0, l: 0 }).l > 0.72
  const print = pale ? '#e5382f' : CREAM
  PRINTS[Math.floor(hash(i * 2.9 + 4) * PRINTS.length)](
    p,
    print,
    low.y0 + 0.1,
    low.y1 - 0.08,
    face,
  )
  b.kind = KIND.rubber
  p.scuffs(() => face() - 0.003, low.y0 + 0.04, low.y0 + 0.3, low.color)
  pad(p, top.y1 - 0.02, 0.085, top.color, '#5b6273')
}

/** Points the way round a bend. */
const arrows: Draw = (p, r) => {
  const { b, i } = p
  const [low, top] = r.beams
  const flip = r.trim === low.color
  const [ground, sign] = flip ? [low.color, CREAM] : [low.color, r.trim!]
  feet(p, top.y1 - 0.06, '#59606e')
  b.kind = KIND.gloss
  p.sweep(rounded(low.y0, low.y1 + 0.02, 0.12), ground, {
    us: [0.004, 0.25, 0.5, 0.75, 0.996],
    closed: true,
    caps: [true, true],
  })
  const face = () => -0.066
  const [y0, y1] = [low.y0 + 0.1, low.y1 - 0.08]
  const ym = (y0 + y1) / 2
  const [wide, tip] = [0.085, 0.085]
  for (const u of [0.045, 0.27, 0.545, 0.77])
    for (const y of [y0, y1])
      p.flat(
        [
          [u, y],
          [u + wide, y],
          [u + wide + tip, ym],
          [u + tip, ym],
        ],
        sign,
        face,
      )
  b.kind = KIND.steel
  for (const y of [low.y0 + 0.03, low.y1 - 0.01])
    p.sweep(rounded(y, y + 0.05, 0.15), NAVY, { closed: true })
  b.kind = KIND.rubber
  if (i % 3) p.scuffs(() => -0.069, y0, ym, ground)
  pad(p, top.y1 - 0.01, 0.08, top.color, CREAM)
}

/** Pressed steel on posts, bolted through the valley of its wave. */
const guard: Draw = (p, r, ends) => {
  const { b, i } = p
  const [low] = r.beams
  const wave = [
    [-0.03, 0],
    [-0.075, 0.1],
    [-0.08, 0.2],
    [-0.02, 0.4],
    [-0.012, 0.5],
    [-0.02, 0.6],
    [-0.08, 0.8],
    [-0.075, 0.9],
    [-0.03, 1],
  ].map(([o, y]): [number, number] => [o, low.y0 + (low.y1 - low.y0) * y])
  b.kind = KIND.steel
  p.sweep(
    [
      ...wave.map(([o, y], k): Edge => [o, y, 0.9 + 0.1 * Math.cos(k * 1.57)]),
      ...wave
        .slice()
        .reverse()
        .map(([o, y]): Edge => [o + 0.02, y, 0.7]),
    ],
    low.color,
    { closed: true, caps: ends },
  )
  const { post } = r
  if (!post) return
  p.stand(0, post.out ?? 0.12, 0, (q) => {
    q.box(post.color, 0, 0.42, 0, 0.13, 0.95, 0.09)
    q.box('#6d5a44', p.side * -0.09, 0.59, 0, 0.09, 0.24, 0.12)
    q.kind = KIND.metal
    for (const y of [0.55, 0.63])
      q.tube(
        '#8d959d',
        p.side * -0.125,
        y,
        0,
        0.026,
        p.side * -0.16,
        y,
        0,
        0.018,
        6,
      )
  })
  if (i % 4) return
  p.stand(0.02, -0.03, 0.59, (q) => {
    q.kind = KIND.gloss
    q.box(p.side > 0 ? '#ff5a3c' : '#fff2cf', 0, 0, 0.06, 0.03, 0.09, 0.05)
  })
}

const pipes: Draw = (p, r, ends) => {
  const { b } = p
  b.kind = r.kind ?? KIND.gloss
  for (const { y0, y1, thick, color } of r.beams) {
    const y = (y0 + y1) / 2
    p.sweep(round(0, y, thick / 2, 10), color, { closed: true, caps: ends })
    // A sleeve where it runs through the post.
    p.sweep(round(0, y, thick * 0.72, 10), r.post?.color ?? color, {
      us: [0, 0.022],
      closed: true,
      caps: [false, true],
    })
    p.sweep(round(0, y, thick * 0.72, 10), r.post?.color ?? color, {
      us: [0.978, 1],
      closed: true,
      caps: [true, false],
    })
  }
  const { post } = r
  if (!post) return
  p.stand(0, 0, 0, (q) => {
    const top = post.y + post.high / 2
    const w = post.wide * 0.42
    q.tube(post.color, 0, -0.1, 0, w, 0, top, 0, w * 0.94, 10)
    ball(q, post.color, 0, top + w * 0.35, 0, w * 1.25)
    q.tube(post.color, 0, 0, 0, w * 2.1, 0, 0.03, 0, w * 2, 10)
    q.tube(post.color, 0, 0.03, 0, w * 1.5, 0, 0.09, 0, w * 1.05, 10)
  })
}

const picket: Draw = (p, r) => {
  const { b, i } = p
  const [low] = r.beams
  const c = ink(low.color)
  b.kind = r.kind ?? KIND.wood
  for (const y of [0.24, 0.66])
    p.sweep(
      rounded(y, y + 0.09, 0.05).map(([o, h, s]): Edge => [o + 0.05, h, s]),
      low.color,
      {
        closed: true,
      },
    )
  const n = 18
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n
    const seed = i * 20 + k
    const w = 0.063 / 4
    const lean = (hash(seed) - 0.5) * 0.006
    // Tops follow a gentle arch from post to post.
    const top =
      low.y1 -
      0.08 +
      0.13 * Math.sin(u * Math.PI) +
      (hash(seed * 1.7) - 0.5) * 0.02
    const tone = 0.93 + hash(seed * 2.3) * 0.1
    const ring = (o: number, dark: number) =>
      (
        [
          [u - w, low.y0, 0.72],
          [u + w, low.y0, 0.72],
          [u + w + lean, top - 0.07, 1],
          [u + lean, top, 1.05],
          [u - w + lean, top - 0.07, 1],
        ] as const
      ).map(([v, y, s]) => p.vert(v, o, y, c, s * tone * dark))
    const [front, back] = [ring(-0.022, 1), ring(0.018, 0.86)]
    const flip = p.side < 0
    const tri = (x: number, y: number, z: number) =>
      flip ? b.tri(x, y, z) : b.tri(x, z, y)
    for (let j = 1; j < 4; j++) {
      tri(front[0], front[j], front[j + 1])
      tri(back[0], back[j + 1], back[j])
    }
    for (let j = 1; j < 5; j++) {
      const m = (j + 1) % 5
      tri(front[j], back[j], back[m])
      tri(front[j], back[m], front[m])
    }
  }
  const { post } = r
  if (!post) return
  p.stand(0, 0.03, 0, (q) => {
    const top = post.y + post.high / 2
    q.box(post.color, 0, top / 2 - 0.1, 0, 0.14, top + 0.1, 0.14)
    q.box(post.color, 0, top - 0.04, 0, 0.19, 0.04, 0.19)
    ball(q, post.color, 0, top + 0.05, 0, 0.075)
  })
}

/** Boards nailed to posts, none of them quite level. */
const planks: Draw = (p, r) => {
  const { b, i, side } = p
  b.kind = r.kind ?? KIND.wood
  const { post } = r
  for (const [k, beam] of r.beams.entries()) {
    const seed = i * 3.3 + k * 7.1 + side
    const [a, z] = [0, 1].map((e) => (hash(seed + e * 1.9) - 0.5) * 0.035)
    const tone = dimmed(beam.color, 0.9 + hash(seed * 1.3) * 0.17)
    const edges = rounded(beam.y0, beam.y1, beam.thick * 0.7)
    // It sags a little between its nails, more so where it is old.
    const lift = (u: number) => a + (z - a) * u - 0.012 * Math.sin(u * Math.PI)
    const us = [-0.012, 0.25, 0.5, 0.75, 1.012]
    for (let j = 0; j + 1 < us.length; j++)
      sloped(
        p,
        edges,
        tone,
        us[j],
        us[j + 1],
        lift,
        j === 0,
        j + 2 === us.length,
      )
    b.kind = KIND.metal
    if (post)
      for (const y of [0.3, 0.7])
        p.stand(
          0.006,
          -beam.thick * 0.35,
          beam.y0 + (beam.y1 - beam.y0) * y + a,
          (q) => ball(q, '#5c5a5e', 0, 0, 0.03, 0.016),
        )
    b.kind = r.kind ?? KIND.wood
  }
  if (!post) return
  p.stand(0, post.out ?? 0.1, 0, (q) => {
    const top = post.y + post.high / 2 + (hash(i * 1.9) - 0.5) * 0.06
    const w = post.wide * 0.5
    if (post.wide < 0.2)
      q.box(post.color, 0, top / 2 - 0.15, 0, w * 2, top + 0.3, w * 2)
    else {
      q.tube(post.color, 0, -0.3, 0, w * 1.05, 0, top - 0.03, 0, w * 0.94, 9)
      q.tube(
        dimmed(post.color, 1.25),
        0,
        top - 0.03,
        0,
        w * 0.94,
        0,
        top,
        0,
        w * 0.78,
        9,
      )
    }
  })
}

function sloped(
  p: Piece,
  edges: readonly Edge[],
  c: T.Color,
  u0: number,
  u1: number,
  lift: (u: number) => number,
  first: boolean,
  last: boolean,
) {
  const { b, side } = p
  const n = edges.length
  const [a, z] = [u0, u1].map((u) => {
    const v = Math.max(0, Math.min(1, u))
    return edges.map(([o, y, s = 1]) => {
      // Ends stand a little proud of the post.
      const q = p.spot(v, o + (u === v ? 0 : -0.006), y + lift(v))
      return b.vert(q.x, q.y, q.z, c, s)
    })
  })
  for (let k = 0; k < n; k++) {
    const m = (k + 1) % n
    if (side > 0) b.quad(a[k], a[m], z[k], z[m])
    else b.quad(a[m], a[k], z[m], z[k])
  }
  for (const [ring, out] of [
    [first && a, side < 0],
    [last && z, side > 0],
  ] as const) {
    if (!ring) continue
    for (let k = 1; k + 1 < n; k++)
      if (out) b.tri(ring[0], ring[k + 1], ring[k])
      else b.tri(ring[0], ring[k], ring[k + 1])
  }
}

const hedge: Draw = (p, r) => {
  const [low, top] = r.beams
  const { b, i, side } = p
  b.kind = KIND.leaf
  p.sweep(
    rounded(low.y0, low.y1 * 0.9, low.thick * 0.72, 0.16),
    dimmed(low.color, 0.5),
    {
      closed: true,
    },
  )
  for (const u of [1 / 6, 0.5, 5 / 6]) {
    const q = p.spot(u, 0, -0.05)
    const seed = i * 3 + u * 6 + side * 50
    const high = (top?.y1 ?? low.y1) + (hash(seed) - 0.5) * 0.06
    b.stamp(PLANTS.hedge, {
      ...q,
      turn: p.yaw + (hash(seed * 1.9) > 0.5 ? Math.PI : 0),
      size: [low.thick / 0.9, high / 1.05, 1.02],
      hues: [
        dimmed(low.color, 0.95 + hash(seed * 2.7) * 0.15),
        top?.color ?? low.color,
      ],
      phase: hash(seed * 3.3),
    })
  }
}

/** Beams with rounded edges, and posts that stand along the road. */
const plain: Draw = (p, r, ends) => {
  const { b, i } = p
  b.kind = r.kind ?? KIND.plain
  for (const beam of r.beams)
    p.sweep(rounded(beam.y0, beam.y1, beam.thick), beam.color, {
      closed: true,
      caps: ends,
    })
  const { post } = r
  if (post)
    p.stand(0, post.out ?? 0, 0, (q) => {
      const { wide, high, y, color } = post
      q.box(color, 0, y, 0, wide, high, wide)
      q.box(color, 0, y + high / 2 + 0.02, 0, wide * 1.25, 0.05, wide * 1.25)
    })
  const [low] = r.beams
  if (low.y0 < 0.2 && low.y1 > 0.4) {
    b.kind = KIND.rubber
    if (i % 2)
      p.scuffs(() => -low.thick / 2 - 0.005, 0.2, low.y1 - 0.1, low.color)
  }
}

const STYLES: Record<NonNullable<Rail['style']>, Draw> = {
  jersey,
  board,
  arrows,
  guard,
  pipes,
  picket,
  planks,
  hedge,
}

/** One piece of a rail, as seen from close by. */
export function barrier(
  b: Bag,
  stops: readonly GpSample[],
  side: number,
  i: number,
  r: Rail,
  /** Does it end here, at the start and at the end? */
  ends: readonly boolean[],
) {
  const { kind, crease } = b
  const style = r.style
    ? STYLES[r.style]
    : r.kind === KIND.wood
      ? planks
      : plain
  style(new Piece(b, stops, side, i), r, ends)
  b.kind = kind
  b.crease = crease
}
