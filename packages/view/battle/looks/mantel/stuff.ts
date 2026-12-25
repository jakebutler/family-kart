import type { Block, Room, Spring } from '../../../../battle'
import { type Bag, hash, KIND, noise2 } from '../../../gp/mesh'
import type { Site } from '../../site'
import { at, groundAt } from '../../stock'
import { adorn, edging, type Paint, planks } from './decking'
import {
  as,
  ball,
  blend,
  cut,
  GOLD,
  icicles,
  jit,
  lathe,
  lit,
  mix,
  pipe,
  ring,
  skin,
  SNOW,
  tone,
  smooth,
  type V3,
} from './kit'

const PI = Math.PI

/** What all four villages are made of. Shapes stand where their block does. */

/** Details that are drawn only for a lens nearby. */
export function close(b: Bag, draw: () => void) {
  if (!b.fine) return
  const from = b.idx.length
  const mid = b.mid.length
  draw()
  b.mid.length = mid
  if (b.idx.length === from) return
  const { only } = b
  while (only.length && only.raw[only.length - 2] >= from) only.length -= 2
  if (only.length && only.raw[only.length - 1] > from)
    only.raw[only.length - 1] = from
  const k = only.room(2)
  only.raw[k] = from
  only.raw[k + 1] = b.idx.length
}

/** Draws many small round things with fewer sides. */
export function coarse(b: Bag, by: number, draw: () => void) {
  const { fine } = b
  b.fine = fine * by
  draw()
  b.fine = fine
}

/** What stands in for them farther off. */
export function instead(b: Bag, draw: () => void) {
  if (!b.fine) return
  const from = b.idx.length
  const only = b.only.length
  const { fine } = b
  b.fine = 0
  draw()
  b.fine = fine
  b.only.length = only
  const list = b.idx.all.slice(from)
  b.idx.length = from
  for (let i = 0; i < list.length; i += 3)
    b.mid.push(list[i], list[i + 1], list[i + 2])
}

/** Drawn with care for a lens nearby, and plainly for one farther off. */
export function twice(b: Bag, far: boolean, draw: () => void) {
  if (far || !b.fine) return draw()
  close(b, draw)
  instead(b, draw)
}

/** Height of a block's top at `z` in its own frame. */
export const topOf = (blk: Block, z: number) =>
  blk.y2 === undefined
    ? blk.y1
    : mix(blk.y1, blk.y2, (blk.hz - z) / (2 * blk.hz))
/** How a box has to be tilted to lie on a ramp. */
export const tiltOf = (blk: Block) =>
  blk.y2 === undefined ? 0 : Math.atan2(blk.y2 - blk.y1, 2 * blk.hz)
/** The underside: ground for whatever is solid. */
export const footOf = (blk: Block) => (blk.y0 > 0.2 ? blk.y0 : -0.4)

/** A point on the outline of a block with round corners, 0 to 1 all round. */
export function rimOf(blk: Block, u: number, soft = 0.5): [number, number] {
  const a = u * PI * 2
  if (blk.r) return [Math.sin(a) * blk.r, Math.cos(a) * blk.r]
  const { hx, hz } = blk
  const c = Math.min(hx, hz) * soft
  // Along the front from its middle, round the corner, and up the side.
  const [w, d, q] = [hx - c, hz - c, (PI / 2) * c]
  const all = 4 * (w + d + q)
  let s = (u % 1) * all
  const quarter = (s: number, w: number, d: number): [number, number] => {
    if (s < w) return [s, d + c]
    if (s < w + q) {
      const t = (s - w) / c
      return [w + Math.sin(t) * c, d + Math.cos(t) * c]
    }
    return [w + c, d - (s - w - q)]
  }
  const part = all / 4
  const k = Math.floor(s / part)
  s -= k * part
  // Every other quarter runs the other way.
  const [x, z] = quarter(k % 2 ? part - s : s, w, d)
  return [k > 1 ? -x : x, k === 1 || k === 2 ? -z : z]
}

export type CragLook = {
  /** A colour, or a cliff in beds this high. */
  side: number | string | ((u: number, v: number) => string)
  top?: string | ((x: number, z: number) => string)
  kind?: number
  topKind?: number
  /** Metres by which the sides are uneven. */
  rough?: number
  soft?: number
  /** Metres that the snow on top bulges over the edge. */
  over?: number
  seed?: number
}

/**
 * A cliff that somebody carved in beds, at a place of it in metres. Each bed
 * bulges, has faces of its own, and carries snow on its shoulder.
 */
export function strata([x, y, z]: V3, seed: number, high = 0.62) {
  /** Alike all the way round, so that a rock has no seam. */
  const at = (f: number, p: number) =>
    noise2(x * f + p * 1.7 + seed, z * f + p * 3.1)
  const q = y / high + 1.5 * at(0.22, 4) + 0.3 * at(1.3, 1)
  const k = Math.floor(q)
  const f = q - k
  const face = at(0.9, k * 4.3)
  const out =
    0.42 * (face - 0.5) +
    0.2 * smooth(0, 0.16, f) -
    0.24 * smooth(0.66, 1, f) +
    0.08 * at(3.1, y * 2.2)
  const thick = smooth(0.3, 0.5, at(0.5, k * 2.9 + 9))
  const snow = thick * smooth(0.66, 0.8, f)
  const rock = blend(
    CLIFF[(((k % 5) + 5) * 3 + Math.floor(face * 6)) % 5],
    '#343a55',
    0.65 * smooth(0.16, 0, f) + 0.25 * at(2.3, y * 0.4),
  )
  return { out, hue: blend(rock, k % 2 ? '#ffffff' : '#e6eefc', snow) }
}
const CLIFF = ['#727c9c', '#8b90a8', '#606a88', '#9c98a6', '#7f7790']

/** Rock, masonry or snow that fills its block, with a soft cap on top. */
export function crag(b: Bag, far: boolean, blk: Block, look: CragLook) {
  const {
    side,
    top = SNOW,
    kind = KIND.gloss,
    topKind = KIND.snow,
    rough = 0.22,
    soft = 0.5,
    over = 0.1,
    seed = blk.x * 1.7 + blk.z,
  } = look
  at(b, blk, 0)
  const wide = blk.r || (blk.hx + blk.hz) / 2
  const nu = far ? 24 : cut(b, Math.min(150, 40 + wide * 16), 24)
  const foot = footOf(blk)
  const high = Math.max(blk.y1, blk.y2 ?? 0) - foot
  const beds = typeof side === 'number' ? side : 0
  const nv = far
    ? 3
    : cut(b, beds ? (high / beds) * 7 : Math.min(26, 5 + high * 6), 4)
  as(b, kind, () =>
    skin(
      b,
      nu,
      nv,
      (u, v) => {
        const [x, z] = rimOf(blk, u, soft)
        const y = mix(foot, topOf(blk, z) - 0.14, v)
        const l = Math.hypot(x, z) || 1
        const [cx, cz] = [x / l, z / l]
        if (beds) {
          const out = far ? 0 : strata([x, y, z], seed, beds).out
          const o = out * (v > 0.98 ? 0.2 : 1) * Math.min(1, wide / 2)
          return [x + cx * o, y, z + cz * o]
        }
        const step = Math.sin(y * 2.4 + noise2(cx * 3 + seed, cz * 3) * 5)
        const out =
          rough *
          (noise2(cx * 5 + seed, y * 0.9 + cz * 5) * 1.5 - 0.95 + 0.25 * step) *
          (v > 0.98 ? 0.2 : 1)
        return [x + cx * out, y, z + cz * out]
      },
      typeof side === 'number'
        ? (u, v) => {
            const [x, z] = rimOf(blk, u, soft)
            const y = mix(foot, topOf(blk, z) - 0.14, v)
            return strata([x, y, z], seed, side).hue
          }
        : side,
    ),
  )
  // The cap: a lip that hangs over a little, then on to the middle.
  const rings = far ? 2 : cut(b, 5, 3)
  as(b, topKind, () =>
    skin(
      b,
      nu,
      rings + 2,
      (u, v) => {
        const k = v * (rings + 2)
        const [x, z] = rimOf(blk, u, soft)
        const l = Math.hypot(x, z) || 1
        const puff =
          over * (0.5 + 1.1 * noise2((x / l) * 6 + seed, (z / l) * 6 + 3))
        if (k < 0.5) {
          const o = 1 + (puff * 0.5) / l
          return [x * o, topOf(blk, z) - 0.24 - puff * 0.7, z * o]
        }
        if (k < 1.5) {
          const o = 1 + puff / l
          return [x * o, topOf(blk, z) - 0.06, z * o]
        }
        const f = 1 - (k - 2) / rings
        const e = Math.max(0, f * (1 - (k < 2.5 ? 0.16 / l : 0)))
        return [x * e, topOf(blk, z * e) + 0.012, z * e]
      },
      typeof top === 'string'
        ? top
        : (u, v) => {
            const [x, z] = rimOf(blk, u, soft)
            const f = Math.max(0, 1 - Math.max(0, v * (rings + 2) - 2) / rings)
            return top(x * f, z * f)
          },
    ),
  )
}

export type DeckLook = {
  board: string
  beam: string
  /** Metres along the deck that one board takes. */
  step?: number
  kind?: number
  /** Posts below it, metres apart. 0 for none. */
  legs?: number
  /** Closes the sides of a solid one with boards. */
  skirt?: string
  snow?: boolean
  /** Lights along both edges. */
  bulbs?: readonly string[]
  /** Stars, snow and straw on it, and a painted sky below. */
  paint?: Paint
  /** Only the line along both sides, in two colours by turns. */
  edge?: readonly [string, string]
}

/** Boards across two beams, level or as a ramp. Nothing sticks up on it. */
export function deck(b: Bag, far: boolean, blk: Block, look: DeckLook) {
  const {
    board,
    beam,
    step = 0.46,
    kind = KIND.wood,
    legs = 0,
    skirt,
    snow = true,
    bulbs,
    paint,
  } = look
  const { hx, hz } = blk
  const seed = blk.x + blk.z * 3.1
  at(b, blk, 0)
  const lean = { x: tiltOf(blk) }
  const long = Math.hypot(2 * hz, (blk.y2 ?? blk.y1) - blk.y1)
  const thick = blk.y0 > 0.2 ? Math.min(0.5, blk.y1 - blk.y0) : 0.4
  as(b, kind, () => {
    const boards = (n: number) => {
      for (let i = 0; i < n; i++) {
        const z = hz - ((i + 0.5) / n) * 2 * hz
        b.box(
          tone(board, jit(seed + i * 3) * 0.13, 0.04 * hash(i + seed)),
          n > 3 ? jit(seed + i) * 0.03 : 0,
          topOf(blk, z) - 0.06,
          z,
          2 * hx - 0.02,
          0.12,
          (long / n) * (n > 3 ? 0.95 : 1),
          lean,
        )
      }
    }
    if (far) boards(1)
    else {
      const n = Math.max(4, Math.round(long / step))
      close(b, () =>
        paint ? planks(b, blk, n, long, board, lean, seed) : boards(n),
      )
      instead(b, () => boards(3))
    }
    const mid = topOf(blk, 0)
    for (const s of [-1, 1]) {
      const x = s * (hx - 0.12)
      b.box(beam, x, mid - 0.12 - thick / 2, 0, 0.24, thick, long, lean)
      if (!far)
        b.box(
          tone(beam, 0.12),
          s * (hx + 0.02),
          mid - 0.08,
          0,
          0.08,
          0.2,
          long,
          lean,
        )
    }
    if (legs) {
      const m = Math.max(1, Math.round((2 * hz) / legs))
      for (let i = 0; i <= m; i++) {
        const z = mix(hz - 0.2, 0.2 - hz, i / m)
        const y = topOf(blk, z) - 0.3
        if (y < 0.5) continue
        for (const s of [-1, 1]) {
          const x = s * (hx - 0.2)
          b.tube(beam, x, -0.3, z, 0.14, x, y, z, 0.12, 7)
        }
        if (far || y < 1.2) continue
        const w = 2 * hx - 0.5
        b.box(beam, 0, y - 0.35, z, w, 0.16, 0.12)
        const a = Math.atan2(y - 0.7, w)
        for (const s of [-1, 1])
          b.box(
            tone(beam, 0.08),
            0,
            y / 2 - 0.1,
            z + s * 0.06,
            Math.hypot(w, y - 0.7),
            0.13,
            0.06,
            { z: s * a },
          )
      }
    }
    if (skirt && blk.y0 <= 0.2) sides(b, far, blk, skirt, seed)
  })
  if (paint) adorn(b, far, blk, paint)
  else if (look.edge) edging(b, far, blk, look.edge)
  if (snow && !far) {
    for (const s of [-1, 1]) curb(b, blk, s, long, seed)
    if (blk.y0 > 0.2)
      close(b, () => {
        const n = Math.round(long * 1.5)
        const y = blk.y1 - thick - 0.08
        for (const s of [-1, 1])
          icicles(b, -hz, hz, y, s * (hx - 0.02), n, 0.5, seed + s, 'z')
      })
  }
  if (bulbs) {
    const m = Math.round(long / (far ? 1.6 : 0.8))
    lit(b, 1, () => {
      for (const s of [-1, 1])
        for (let i = 0; i < m; i++) {
          const z = hz - ((i + 0.5) / m) * 2 * hz
          const c = bulbs[i % bulbs.length]
          ball(b, c, s * (hx + 0.09), topOf(blk, z) - 0.1, z, 0.075, 0.09, 6, 4)
        }
    })
  }
}

/** Upright boards that close the sides of something solid. */
function sides(b: Bag, far: boolean, blk: Block, hue: string, seed: number) {
  const { hx, hz } = blk
  const m = far ? 1 : Math.round((2 * hz) / 0.5)
  const d = (2 * hz) / m
  for (const s of [-1, 1])
    for (let i = 0; i < m; i++) {
      const z = hz - (i + 0.5) * d
      const y = topOf(blk, z) - 0.14
      if (y > 0.12)
        b.box(
          tone(hue, jit(i + seed) * 0.12),
          s * (hx - 0.06),
          y / 2 - 0.1,
          z,
          0.1,
          y + 0.2,
          d * 0.95,
        )
    }
  const y = topOf(blk, -hz) - 0.12
  const n = far ? 1 : Math.round((2 * hx) / 0.5)
  if (y > 0.3)
    for (let i = 0; i < n; i++)
      b.box(
        tone(hue, jit(i * 5 + seed) * 0.12),
        ((i + 0.5) / n - 0.5) * 2 * hx,
        y / 2 - 0.1,
        0.06 - hz,
        ((2 * hx) / n) * 0.95,
        y + 0.2,
        0.1,
      )
}

/** Snow that wheels have pushed to one edge of a deck. */
function curb(b: Bag, blk: Block, s: number, long: number, seed: number) {
  const { hx, hz } = blk
  as(b, KIND.snow, () =>
    skin(
      b,
      cut(b, 6 + long * 3, 6),
      cut(b, 5, 3),
      (u, v) => {
        const z = hz - u * 2 * hz
        const puff = 0.4 + 0.9 * noise2(u * long * 0.8 + seed, s * 5)
        const w = 0.13 + 0.12 * puff
        const end = v === 0 || v === 1 ? 0.1 : 0
        return [
          s * (hx - 0.05) - Math.cos(PI * v) * w,
          topOf(blk, z) + Math.sin(PI * v) * 0.13 * puff - 0.02 - end,
          z,
        ]
      },
      SNOW,
      { flip: true },
    ),
  )
}

/** A snowman with a hat, coal, a carrot and arms of twigs. Looks to +z. */
export function snowman(b: Bag, far: boolean, x: number, z: number, k = 1) {
  const blob = (h: number, r: number, n: number) =>
    ball(b, SNOW, x, h * k, z, r * k, r * 0.93 * k, far ? 7 : n, far ? 5 : 11)
  as(b, KIND.gloss, () => {
    blob(0.42, 0.55, 20)
    blob(1.08, 0.4, 18)
    blob(1.6, 0.29, 16)
  })
  if (far) return
  const dot = (u: number, h: number, w: number, r: number) =>
    ball(b, '#1c181c', x + u * k, h * k, z + w * k, r * k, r * k, 7, 5)
  as(b, KIND.gloss, () => {
    b.tube(
      '#f58220',
      x,
      1.6 * k,
      z + 0.26 * k,
      0.05 * k,
      x + 0.04 * k,
      1.57 * k,
      z + 0.58 * k,
      0.008,
      8,
    )
    for (const s of [-1, 1]) {
      dot(s * 0.1, 1.68, 0.255, 0.035)
      const twig = (r: number, ...line: [number, number, number][]) =>
        pipe(
          b,
          '#5a3b24',
          line.map(([u, h, w]) => [x + s * u * k, h * k, z + w * k] as const),
          r * k,
          5,
        )
      twig(0.025, [0.34, 1.15, 0], [0.7, 1.35, 0.1], [0.95, 1.6, 0.12])
      twig(0.018, [0.75, 1.4, 0.1], [0.95, 1.38, 0.2])
    }
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.5
      dot(Math.sin(a) * 0.13, 1.53 - 0.07 * Math.cos(a), 0.265, 0.02)
    }
    for (let i = 0; i < 3; i++) dot(0, 0.95 + i * 0.14, 0.385, 0.034)
    ring(b, '#c3202f', x, 1.37 * k, z, 0.23 * k, 0.07 * k, false, 18)
    b.tube(
      '#c3202f',
      x + 0.14 * k,
      1.36 * k,
      z + 0.2 * k,
      0.07 * k,
      x + 0.2 * k,
      0.95 * k,
      z + 0.38 * k,
      0.08 * k,
      8,
    )
    const hat = [
      [0.36, 0],
      [0.36, 0.04],
      [0.215, 0.05],
      [0.23, 0.4],
      [0, 0.41],
    ].map(([r, h]) => [r * k, h * k] as const)
    lathe(b, '#24202a', x, 1.82 * k, z, hat, 20)
    ring(b, '#c3202f', x, 1.9 * k, z, 0.222 * k, 0.035 * k, false, 18)
  })
}

/** A crate of oranges, `w` wide, standing on y. */
export function crate(
  b: Bag,
  far: boolean,
  [x, y, z]: readonly [number, number, number],
  [w, h, d]: readonly [number, number, number],
  yaw: number,
  seed: number,
  full = true,
) {
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)]
  const p = (u: number, v: number): [number, number] => [
    x + u * cos + v * sin,
    z + v * cos - u * sin,
  ]
  const turn = { y: yaw }
  as(b, KIND.wood, () => {
    if (far) return b.box('#d9a257', x, y + h / 2, z, w, h, d, turn)
    b.box('#8a5a2a', x, y + h * 0.42, z, w * 0.92, h * 0.8, d * 0.92, turn)
    const t = h / 3
    for (let i = 0; i < 3; i++) {
      const c = tone('#e0ab62', jit(seed + i) * 0.14)
      const q = y + t * (i + 0.5)
      for (const s of [-1, 1]) {
        const [ax, az] = p(0, (s * d) / 2)
        b.box(c, ax, q, az, w, t * 0.86, 0.05, turn)
        const [ex, ez] = p((s * w) / 2, 0)
        b.box(tone(c, -0.06), ex, q, ez, 0.05, t * 0.86, d, turn)
      }
    }
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        const [ax, az] = p((s * w) / 2, (e * d) / 2)
        b.box('#b77a38', ax, y + h / 2, az, 0.1, h + 0.02, 0.1, turn)
      }
  })
  if (!full || far) return
  const heap = () =>
    as(b, KIND.peel, () => {
      const r = Math.max(0.13, Math.min(0.22, Math.min(w, d) / 13))
      const nx = Math.max(1, Math.floor(w / (r * 2.05)))
      const nz = Math.max(1, Math.floor(d / (r * 2.05)))
      for (let i = 0; i < nx; i++)
        for (let k = 0; k < nz; k++) {
          const [ax, az] = p(
            ((i + 0.5) / nx - 0.5) * w * 0.9,
            ((k + 0.5) / nz - 0.5) * d * 0.9,
          )
          const c = blend('#ff8a1c', '#ffae3a', hash(seed + i * 5 + k))
          ball(b, c, ax, y + h + r * 0.24 * jit(i + k * 3), az, r, r, 9, 6)
        }
    })
  close(b, () => coarse(b, 0.32, heap))
  instead(b, () =>
    b.box('#ff9a28', x, y + h + 0.04, z, w * 0.9, 0.12, d * 0.9, turn),
  )
}

/** Which way a block has to turn so that its front, +z, looks inward. */
export function facing(blk: Block, room: Room) {
  let best = { yaw: blk.yaw, w: 2 * blk.hx, d: 2 * blk.hz }
  let most = -Infinity
  for (let k = 0; k < 4; k++) {
    const yaw = blk.yaw + (k * PI) / 2
    // +z of a frame turned by yaw is (-sin yaw, cos yaw).
    const to =
      -Math.sin(yaw) * (room.x - blk.x) + Math.cos(yaw) * (room.z - blk.z)
    if (to <= most) continue
    most = to
    best = {
      yaw,
      w: 2 * (k % 2 ? blk.hz : blk.hx),
      d: 2 * (k % 2 ? blk.hx : blk.hz),
    }
  }
  return best
}

/** A five-pointed star of glass, lit from within. */
export function star(
  b: Bag,
  y: number,
  r: number,
  color = '#ffd45a',
  x = 0,
  z = 0,
) {
  lit(b, 1, () => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2 + PI / 2
      const [u, h] = [x + Math.cos(a) * r, y + r + Math.sin(a) * r]
      b.tube(color, x, y + r, z, r * 0.34, u, h, z, 0.01, 5)
    }
  })
}

/** Two ruts that wheels have pressed into the snow, `wide` metres apart. */
export function ruts(
  site: Site,
  i: number,
  path: readonly [x: number, z: number][],
  color: (x: number, z: number) => string,
  wide = 1.5,
) {
  const room = site.def.rooms[i]
  // A smooth line through all of the points.
  const line: [number, number][] = []
  for (let k = 0; k + 1 < path.length; k++) {
    const p = [k - 1, k, k + 1, k + 2].map(
      (q) => path[Math.max(0, Math.min(path.length - 1, q))],
    )
    for (let j = 0; j < 36; j++) {
      const u = j / 36
      const at = (n: 0 | 1) =>
        0.5 *
        (2 * p[1][n] +
          (p[2][n] - p[0][n]) * u +
          (2 * p[0][n] - 5 * p[1][n] + 4 * p[2][n] - p[3][n]) * u * u +
          (3 * p[1][n] - p[0][n] - 3 * p[2][n] + p[3][n]) * u ** 3)
      line.push([at(0), at(1)])
    }
  }
  site.both(i, (b, far) => {
    if (far) return
    for (const s of [-1, 1])
      as(b, KIND.snow, () =>
        skin(
          b,
          line.length - 1,
          3,
          (u, v) => {
            const k = Math.round(u * (line.length - 1))
            const [x, z] = line[k]
            const [p, q] = [
              line[Math.max(0, k - 1)],
              line[Math.min(line.length - 1, k + 1)],
            ]
            const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
            const out = (s * wide) / 2 + (v - 0.5) * 0.36
            const px = room.x + x - ((q[1] - p[1]) / l) * out
            const pz = room.z + z + ((q[0] - p[0]) / l) * out
            return [px, groundAt(room, px, pz) + 0.014, pz]
          },
          // A tread that every wheel left again.
          (u, v) => {
            const k = Math.round(u * (line.length - 1))
            return tone(
              color(room.x + line[k][0], room.z + line[k][1]),
              (k + Math.floor(v * 3)) % 2 ? -0.05 : 0.02,
            )
          },
          { flip: true, cells: true },
        ),
      )
  })
}

/** What throws karts up: stones round a hot spring, or a net on a ring. */
export function drawSpring(b: Bag, far: boolean, p: Spring) {
  b.place(p.x, p.y, p.z)
  if (p.look === 'geyser') {
    const n = far ? 9 : 17
    as(b, KIND.gloss, () => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2
        const r = 0.2 + 0.12 * hash(i * 3)
        b.lump(
          ['#8f95a6', '#b9bfcc', '#767c90'][i % 3],
          Math.sin(a) * p.r * 1.02,
          0.05,
          Math.cos(a) * p.r * 1.02,
          r * 1.3,
          r * 0.62,
          r,
          i,
          far ? 0 : 1,
        )
      }
      // The ring that minerals left: white, gold and turquoise.
      for (const [r, y, c] of [
        [1, 0.05, '#e9e2cc'],
        [0.86, 0.045, '#ffc65c'],
        [0.74, 0.05, '#5fd3cf'],
        [0.56, 0.055, '#1f8fc4'],
        [0.3, 0.06, '#0d3f7a'],
      ] as const)
        lathe(
          b,
          c,
          0,
          0,
          0,
          [
            [p.r * r, y - 0.06],
            [p.r * r, y],
            [0, y],
          ],
          far ? 12 : 40,
        )
    })
    return
  }
  as(b, KIND.gloss, () => {
    ring(b, '#fffaf2', 0, 0.34, 0, p.r, 0.12, false, far ? 18 : 48)
    ring(b, GOLD, 0, 0.42, 0, p.r, 0.05, false, far ? 18 : 48)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2
      const [x, z] = [Math.sin(a) * p.r, Math.cos(a) * p.r]
      b.tube(
        i % 2 ? '#ff5fa8' : '#36c9c6',
        x,
        -0.05,
        z,
        0.1,
        x,
        0.36,
        z,
        0.08,
        8,
      )
    }
  })
  lit(b, 1, () => {
    const n = far ? 10 : 28
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2
      const c = i % 2 ? '#ffd24a' : '#ff5fa8'
      ball(
        b,
        c,
        Math.sin(a) * (p.r + 0.12),
        0.34,
        Math.cos(a) * (p.r + 0.12),
        0.07,
        0.07,
        7,
        5,
      )
    }
  })
}
