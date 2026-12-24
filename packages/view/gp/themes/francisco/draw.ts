import type { GpSample } from '../../../../gp/types'
import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { type Bag, dimmed, hash, ink, KIND } from '../../mesh'
import { ball, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import { DEEP, DUSK, GOLD, LANTERN, PAPER } from './palette'

/**
 * One corner of a strip along the road: metres right of the middle, metres
 * above the road, then the colour, surface and glow up to the next corner.
 */
export type Rib = readonly [
  lat: number,
  lift: number,
  color: string,
  kind?: number,
  glow?: number,
]

/**
 * A long shape that follows the road from `p` to `q`. Going from left to right
 * it faces up, going down it faces right, and so on.
 */
export function strip(
  b: Bag,
  p: GpSample,
  q: GpSample,
  from: readonly Rib[],
  to: readonly Rib[] = from,
) {
  const at = (s: GpSample, [lat, lift]: Rib, c: string) =>
    b.vert(s.x - s.nx * lat, s.y - s.ny * lat + lift, s.z - s.nz * lat, ink(c))
  for (let k = 0; k + 1 < from.length; k++) {
    const [, , c, kind = KIND.plain, glow = 0] = from[k]
    b.kind = kind
    b.glow = glow
    b.quad(
      at(p, from[k], c),
      at(p, from[k + 1], c),
      at(q, to[k], c),
      at(q, to[k + 1], c),
    )
  }
  b.kind = KIND.plain
  b.glow = 0
}

/** A paper lantern that hangs from y, with a glow of its own. */
type Stroke = readonly (readonly [x: number, y: number, half: number])[]
/** Mountain, great and middle: three words that a child can brush. */
const WORDS: readonly (readonly Stroke[])[] = [
  [
    [
      [0, 0.95, 0.12],
      [0, -0.7, 0.1],
    ],
    [
      [-0.72, 0.3, 0.12],
      [-0.7, -0.72, 0.09],
      [0.7, -0.72, 0.09],
    ],
    [
      [0.72, 0.36, 0.12],
      [0.7, -0.8, 0.1],
    ],
  ],
  [
    [
      [-0.8, 0.3, 0.08],
      [0.8, 0.38, 0.12],
    ],
    [
      [0.02, 0.98, 0.12],
      [-0.06, 0.2, 0.11],
      [-0.36, -0.45, 0.09],
      [-0.84, -0.92, 0.03],
    ],
    [
      [0, 0.3, 0.06],
      [0.32, -0.4, 0.1],
      [0.86, -0.9, 0.14],
    ],
  ],
  [
    [
      [0, 1, 0.12],
      [0, -1, 0.07],
    ],
    [
      [-0.72, 0.5, 0.11],
      [-0.66, -0.3, 0.09],
    ],
    [
      [-0.74, 0.46, 0.08],
      [0.7, 0.5, 0.1],
      [0.62, -0.3, 0.09],
    ],
    [
      [-0.66, -0.22, 0.07],
      [0.62, -0.2, 0.09],
    ],
  ],
]

export function lantern(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
  color = LANTERN[0],
  tall = 1.25,
) {
  const h = r * tall
  if (far) {
    b.glow = 0.22
    b.box(color, x, y - h, z, r * 1.5, h * 1.8, r * 1.5)
    b.glow = 0
    return
  }
  // Paper on hoops of bamboo.
  const n = 9
  const shade = `#${dimmed(color, 0.72).getHexString()}`
  const wide = (u: number) =>
    r * Math.sqrt(Math.max(0.12, 1 - (2 * u - 1) ** 2 * 0.86))
  const from = b.pos.length / 3
  b.glow = 0.2
  lathe(
    b,
    (j) => (j % 2 ? shade : color),
    x,
    y - h * 2,
    z,
    Array.from({ length: n * 2 + 1 }, (_, i) => {
      const u = i / (n * 2)
      return [wide(u) * (i % 2 ? 1 : 0.95), u * h * 2] as const
    }),
    12,
  )
  // The flame stands in the middle: the ends of the paper stay dim.
  const [pos, fx] = [b.pos.raw, b.fx.raw]
  const top = b.pos.length / 3
  let [ground, tip] = [Infinity, -Infinity]
  for (let i = from; i < top; i++) {
    ground = Math.min(ground, pos[i * 3 + 1])
    tip = Math.max(tip, pos[i * 3 + 1])
  }
  for (let i = from; i < top; i++) {
    const u = (pos[i * 3 + 1] - ground) / (tip - ground || 1)
    fx[i * 4 + 3] = 0.5 + 0.03 + 0.09 * Math.max(0, 1 - (2 * u - 1) ** 2)
  }
  b.glow = 0
  // A word on it, brushed on three sides.
  const word = WORDS[Math.floor(hash(x * 1.7 + z * 2.3 + y) * WORDS.length)]
  const tone = ink(
    color === LANTERN[1] ? DEEP : color === LANTERN[0] ? PAPER : DUSK,
  )
  for (let side = 0; side < 3; side++) {
    const turn = side * 2.0944 + Math.PI / 2
    const spot = (sx: number, sy: number) => {
      const u = 0.5 + sy * 0.3
      const a = turn - sx * 0.62
      const q = wide(u) + 0.02
      const [nx, nz] = [Math.cos(a), Math.sin(a)]
      const [px, py, pz] = [x + nx * q, y - h * 2 + u * h * 2, z + nz * q]
      return b.put(px, py, pz, nx, 0, nz, 0, tone)
    }
    for (const line of word)
      for (let i = 0; i + 1 < line.length; i++) {
        const [[ax, ay, aw], [cx, cy, cw]] = [line[i], line[i + 1]]
        const l = Math.hypot(cx - ax, cy - ay) || 1
        const [px, py] = [-(cy - ay) / l, (cx - ax) / l]
        // In pieces, because the paper bulges.
        const pair = (u: number) => {
          const [mx, my] = [ax + (cx - ax) * u, ay + (cy - ay) * u]
          const w = aw + (cw - aw) * u
          return [
            spot(mx + px * w, my + py * w),
            spot(mx - px * w, my - py * w),
          ] as const
        }
        const many = Math.ceil(l / 0.4)
        let [p, q] = pair(0)
        for (let k = 1; k <= many; k++) {
          const [r, t] = pair(k / many)
          b.quad(p, q, r, t)
          ;[p, q] = [r, t]
        }
      }
  }
  b.box('#3a2430', x, y - 0.06, z, r * 0.9, 0.16, r * 0.9)
  b.box('#3a2430', x, y - h * 2 + 0.02, z, r * 0.8, 0.14, r * 0.8)
  b.box(GOLD, x, y - h * 2 - 0.3, z, 0.07, 0.5, 0.07)
}

/** Where the great tower stands: the middle of one whole turn of its road. */
export function tower(stage: Stage) {
  let x = 0
  let z = 0
  let n = 0
  for (let s = TURN0; s < TURN0 + TURN; s += 2, n++) {
    const p = stage.sample(s)
    x += p.x
    z += p.z
  }
  return { x: x / n, z: z / n }
}
/** Metres of road in one turn of the tower, and where a whole one begins. */
export const TURN = 224
const TURN0 = JAPANTOWN.spiral[0] + 72

/** One of a list, always the same for one number. */
export const one = <T>(list: readonly T[], n: number): T =>
  list[Math.floor(hash(n) * list.length) % list.length]

/** A ring of small shapes round an upright axis. */
export function round(
  n: number,
  draw: (sin: number, cos: number, k: number, turn: number) => void,
  from = 0,
) {
  for (let k = 0; k < n; k++) {
    const a = from + (k / n) * Math.PI * 2
    draw(Math.sin(a), Math.cos(a), k, a)
  }
}

/** A gold ball or bead with a point on top. */
export function finial(b: Bag, x: number, y: number, z: number, r: number) {
  lathe(
    b,
    GOLD,
    x,
    y,
    z,
    [
      [r * 0.5, 0],
      [r, r * 0.6],
      [r, r * 1.2],
      [r * 0.4, r * 1.9],
      [0, r * 3.2],
    ],
    8,
  )
}

/** A crane folded from one sheet of paper. It faces +z. */
export function origami(
  b: Bag,
  _far: boolean,
  size: number,
  color = PAPER,
  under = '#ff9fbe',
  part: 'all' | 'body' | 'left' | 'right' = 'all',
) {
  const tri = (c: string, ...p: (readonly [number, number, number])[]) => {
    for (const flip of [false, true]) {
      const v = p.map(([x, y, z]) =>
        b.vert(x * size, y * size, z * size, ink(flip ? under : c)),
      )
      if (flip) b.tri(v[0], v[2], v[1])
      else b.tri(v[0], v[1], v[2])
    }
  }
  for (const s of [-1, 1]) {
    if (part === 'all' || part === (s < 0 ? 'left' : 'right'))
      tri(
        color,
        [s * 0.1, 0.72, 0.34],
        [s * 1.7, 1.55, 0.05],
        [s * 0.1, 0.72, -0.4],
      )
    if (part === 'left' || part === 'right') continue
    // Body, neck, head and tail, one fold each.
    tri(color, [0, 0.9, 0.1], [s * 0.34, 0.5, 0], [0, 0.35, 0.62])
    tri(color, [0, 0.9, 0.1], [0, 0.35, -0.62], [s * 0.34, 0.5, 0])
    tri('#f0e6da', [s * 0.34, 0.5, 0], [0, 0.35, -0.62], [0, 0.35, 0.62])
    tri(color, [s * 0.1, 0.42, 0.5], [0, 1.6, 1.16], [0, 0.5, 0.9])
    tri(color, [0, 1.6, 1.16], [s * 0.08, 1.42, 1.02], [0, 1.2, 1.62])
    tri(color, [s * 0.1, 0.42, -0.5], [0, 0.55, -0.85], [0, 1.5, -1.5])
  }
}

export type P3 = readonly [number, number, number]
/**
 * A skin over rings of points. Each ring runs clockwise for somebody who looks
 * back from the last one.
 */
export function loft(
  b: Bag,
  color: (ring: number, k: number) => string,
  rings: P3[][],
) {
  for (let r = 0; r + 1 < rings.length; r++) {
    const n = rings[r].length
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n
      const c = ink(color(r, k))
      const at = (p: P3) => b.vert(p[0], p[1], p[2], c)
      b.quad(
        at(rings[r][m]),
        at(rings[r][k]),
        at(rings[r + 1][m]),
        at(rings[r + 1][k]),
      )
    }
  }
}
