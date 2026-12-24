import type { Block } from '../../../../battle'
import { type Bag, hash, ink, KIND, noise2 } from '../../../gp/mesh'
import { as, ball, cut, jit, lit, mix, skin, SNOW, tone, type V3 } from './kit'
import { close, topOf } from './stuff'

/**
 * What makes a floor of boards worth a look, from above and from below: joints
 * and nails, a star of a quilt in old paint, snow that has blown over it, straw,
 * and a painted sky between the joists.
 */

const PI = Math.PI
const TAU = PI * 2

/** Faces in one colour. Their corners run against the clock. */
const tri = (b: Bag, c: string, ...p: readonly [V3, V3, V3]) => {
  const [i, j, k] = p.map((q) => b.vert(...q, ink(c)))
  b.tri(i, j, k)
}
const quad = (b: Bag, c: string, ...p: readonly [V3, V3, V3, V3]) => {
  const [i, j, k, l] = p.map((q) => b.vert(...q, ink(c)))
  b.quad(i, j, l, k)
}

export type Paint = {
  /** Two halves of each point of the star, and what lies between them. */
  star: readonly [string, string, string]
  /** A line along both edges, so that one sees where the floor ends. */
  line: string
  /** Between the joists below, and the stars on it. */
  sky: string
  gold: string
  /** Colours of straw, if any blows about here. */
  straw?: readonly string[]
}

/** Boards that are nailed down in lengths, as no tree is 11 m wide. */
export function planks(
  b: Bag,
  blk: Block,
  n: number,
  long: number,
  hue: string,
  lean: { x: number },
  seed: number,
) {
  const { hx, hz } = blk
  const parts = Math.max(1, Math.round(hx / 1.9))
  for (let i = 0; i < n; i++) {
    const z = hz - ((i + 0.5) / n) * 2 * hz
    const y = topOf(blk, z) - 0.06
    let x = -hx + 0.01
    for (let k = 0; k < parts; k++) {
      const cut =
        k === parts - 1 ? 1 : (k + 0.5 + 0.7 * hash(i * 5 + k)) / parts
      const to = mix(-hx, hx, Math.min(1, cut)) - 0.01
      b.box(
        tone(hue, jit(seed + i * 3 + k * 17) * 0.17, 0.05 * hash(i + k + seed)),
        (x + to) / 2,
        y + jit(i * 7 + k) * 0.004,
        z,
        to - x - 0.012,
        0.12,
        (long / n) * 0.95,
        lean,
      )
      x = to
    }
  }
}

/** Points of a star with a light and a dark half, flat at `at`. */
function star(
  b: Bag,
  at: (x: number, z: number) => V3,
  x: number,
  z: number,
  r: number,
  n: number,
  [light, dark]: readonly string[],
  turn: number,
  up: boolean,
  waist = 0.42,
) {
  const p = (a: number, q: number) =>
    at(x + Math.sin(a + turn) * q, z - Math.cos(a + turn) * q)
  const mid = at(x, z)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const tip = p(a, r)
    const one = p(a - PI / n, r * waist)
    const two = p(a + PI / n, r * waist)
    if (up) {
      tri(b, light, mid, tip, one)
      tri(b, dark, mid, two, tip)
    } else {
      tri(b, light, mid, one, tip)
      tri(b, dark, mid, tip, two)
    }
  }
}

/** A flat ring of paint. */
function band(
  b: Bag,
  at: (x: number, z: number) => V3,
  [x, z]: readonly [number, number],
  r0: number,
  r1: number,
  hue: (k: number) => string,
  n: number,
) {
  for (let i = 0; i < n; i++) {
    const p = (k: number, r: number) =>
      at(x + Math.sin((k / n) * TAU) * r, z - Math.cos((k / n) * TAU) * r)
    if (r0) quad(b, hue(i), p(i, r0), p(i + 1, r0), p(i + 1, r1), p(i, r1))
    else tri(b, hue(i), p(i, r0), p(i + 1, r1), p(i, r1))
  }
}

/** Snow that the wind has left on boards: thin, and frayed all round. */
function patch(
  b: Bag,
  at: (x: number, z: number) => V3,
  x: number,
  z: number,
  rx: number,
  rz: number,
  seed: number,
  inside: (x: number, z: number) => [number, number],
) {
  skin(
    b,
    cut(b, 30, 12),
    cut(b, 5, 3),
    (u, v) => {
      const a = u * TAU
      const [s, c] = [Math.sin(a), Math.cos(a)]
      const fray =
        0.62 +
        0.5 * noise2(s * 1.6 + seed, c * 1.6 + seed) +
        0.2 * noise2(s * 6 + seed, c * 6)
      const f = (1 - v) * fray
      const [px, pz] = inside(x + s * rx * f, z + c * rz * f)
      const thick = 1 - (1 - v) ** 4
      const up = thick * (0.045 + 0.05 * noise2(px * 2, pz * 2 + seed))
      const p = at(px, pz)
      return [p[0], p[1] + up - 0.02, p[2]]
    },
    SNOW,
  )
}

/** A line in two colours by turns: beyond it one falls. */
export function edging(
  b: Bag,
  far: boolean,
  blk: Block,
  hues: readonly [string, string],
) {
  const { hx, hz } = blk
  const long = Math.hypot(2 * hz, (blk.y2 ?? blk.y1) - blk.y1)
  const at = (x: number, z: number): V3 => [x, topOf(blk, z) + 0.012, z]
  const m = far ? 1 : Math.max(2, Math.round(long / 1.1))
  as(b, KIND.wood, () => {
    for (const s of [-1, 1])
      for (let i = 0; i < m; i++) {
        const [z0, z1] = [mix(hz, -hz, i / m), mix(hz, -hz, (i + 1) / m)]
        const x = s * (hx - 0.43)
        quad(
          b,
          tone(hues[i % 2], jit(i + s) * 0.05),
          at(x - 0.11, z0),
          at(x + 0.11, z0),
          at(x + 0.11, z1),
          at(x - 0.11, z1),
        )
      }
  })
}

/** Dresses the upper side, and the lower one if anybody can look up at it. */
export function adorn(b: Bag, far: boolean, blk: Block, paint: Paint) {
  const { hx, hz } = blk
  const seed = blk.x * 1.7 + blk.z
  const long = Math.hypot(2 * hz, (blk.y2 ?? blk.y1) - blk.y1)
  const on =
    (up: number) =>
    (x: number, z: number): V3 => [x, topOf(blk, z) + up, z]
  const paintOn = on(0.012)
  const size = Math.min(hx, hz)
  edging(b, far, blk, [paint.line, paint.star[1]])
  // Old paint shows the grain of the boards it is on.
  as(b, KIND.wood, () => {
    const [light, dark, back] = paint.star
    const many = Math.max(1, Math.round(hz / (size * 1.5)))
    const r = Math.min(size * 0.62, 3.1)
    const n = far ? 24 : 48
    for (let i = 0; i < many; i++) {
      const at: [number, number] = [0, mix(hz, -hz, (i + 0.5) / many)]
      band(b, paintOn, at, 0, r * 0.98, () => back, n)
      band(
        b,
        on(0.016),
        at,
        r * 0.98,
        r * 1.09,
        (k) => (k % 4 ? dark : light),
        n,
      )
      star(b, on(0.018), ...at, r * 0.94, 8, [light, dark], 0, true)
      if (far) continue
      star(b, on(0.022), ...at, r * 0.52, 8, [back, light], PI / 8, true, 0.5)
      star(b, on(0.026), ...at, r * 0.26, 8, [dark, back], 0, true)
      // Small ones in the corners between.
      if (hx > 4)
        for (const s of [-1, 1])
          for (const k of [-1, 1])
            star(
              b,
              paintOn,
              s * (hx - 1.5),
              at[1] + k * (hz / many - 1.4),
              0.8,
              8,
              [dark, light],
              PI / 8,
              true,
            )
    }
  })
  // The wind blows from the left, so more of the snow lies there.
  const inside = (x: number, z: number): [number, number] => [
    Math.max(0.02 - hx, Math.min(hx - 0.02, x)),
    Math.max(0.02 - hz, Math.min(hz - 0.02, z)),
  ]
  as(b, KIND.snow, () => {
    b.crease = 85
    const n = Math.round((hx * hz) / 3.4) + 3
    for (let i = 0; i < n; i++) {
      const s = hash(i * 3 + seed) < 0.62 ? -1 : 1
      const x = s * (hx - 0.15 - hash(i * 5 + seed) ** 1.6 * hx * 0.62)
      const z = jit(i * 7 + seed) * (hz - 0.3)
      const r = 0.35 + 0.85 * hash(i * 11 + seed) ** 1.5
      patch(b, on(0.012), x, z, r, r * (1.1 + hash(i)), i + seed, inside)
    }
    b.crease = undefined
  })
  if (far) return
  close(b, () => {
    as(b, KIND.steel, () => {
      const rows = Math.max(3, Math.round(hx / 0.9))
      const boards = Math.round(long / 0.5)
      for (let i = 0; i < boards; i++)
        for (let k = 0; k <= rows; k++)
          for (const s of [-0.1, 0.1]) {
            const x =
              mix(0.16 - hx, hx - 0.16, k / rows) + jit(i + k * 3) * 0.02
            const z = hz - ((i + 0.5) / boards) * 2 * hz + s
            const p = on(0.008)
            const d = 0.017
            quad(
              b,
              '#6f6258',
              p(x - d, z),
              p(x, z + d),
              p(x + d, z),
              p(x, z - d),
            )
          }
    })
    const { straw } = paint
    if (straw)
      as(b, KIND.fabric, () => {
        for (let i = 0; i < hx * hz * 1.3; i++) {
          const x = jit(i * 3 + seed) * (hx - 0.4)
          const z = jit(i * 5 + seed + 2) * (hz - 0.4)
          // It gathers here and there.
          if (noise2(x * 0.7 + seed, z * 0.7) < 0.1) continue
          for (let k = 0; k < 4; k++) {
            const a = hash(i * 7 + k) * PI
            const l = 0.09 + 0.12 * hash(i + k * 9)
            const [c, s] = [Math.cos(a), Math.sin(a)]
            const [px, pz] = [x + jit(i + k) * 0.16, z + jit(i * 2 + k) * 0.16]
            const [up, w] = [on(0.02 + k * 0.006), 0.009]
            quad(
              b,
              tone(straw[(i + k) % straw.length], jit(i * 13 + k) * 0.1),
              up(px - c * l - s * w, pz - s * l + c * w),
              up(px + c * l - s * w, pz + s * l + c * w),
              up(px + c * l + s * w, pz + s * l - c * w),
              up(px - c * l + s * w, pz - s * l - c * w),
            )
          }
        }
      })
  })
  if (blk.y0 > 1.8) ceiling(b, blk, paint, seed)
}

/** Joists, and between them a night with gold stars and small lamps. */
function ceiling(b: Bag, blk: Block, paint: Paint, seed: number) {
  const { hx, hz } = blk
  const n = Math.max(2, Math.round((2 * hz) / 1.75))
  const gap = (2 * hz) / n
  const y = blk.y1 - 0.135
  const wide = hx - 0.3
  as(b, KIND.wood, () => {
    for (let i = 0; i < n; i++) {
      const [z0, z1] = [hz - i * gap - 0.09, hz - (i + 1) * gap + 0.09]
      const parts = Math.max(2, Math.round(wide / 0.7))
      for (let k = 0; k < parts; k++) {
        const [x0, x1] = [
          mix(-wide, wide, k / parts),
          mix(-wide, wide, (k + 1) / parts) - 0.012,
        ]
        quad(
          b,
          tone(paint.sky, jit(i * 3 + k + seed) * 0.1),
          [x0, y, z1],
          [x1, y, z1],
          [x1, y, z0],
          [x0, y, z0],
        )
      }
      b.box(
        tone('#8a5a34', jit(i + seed) * 0.12),
        0,
        y - 0.12,
        hz - i * gap,
        2 * wide,
        0.24,
        0.15,
      )
    }
    b.box('#7a4d2c', 0, y - 0.15, 0, 0.2, 0.3, 2 * hz - 0.2)
  })
  close(b, () => {
    as(b, KIND.gloss, () => {
      const low = (x: number, z: number): V3 => [x, y - 0.012, z]
      for (let i = 0; i < n; i++) {
        const z = hz - (i + 0.5) * gap
        const m = Math.round(wide * 1.5)
        for (let k = 0; k < m; k++) {
          const x = mix(-wide, wide, (k + 0.5 + jit(i * 9 + k) * 0.36) / m)
          if (Math.abs(x) < 0.3) continue
          const r = 0.09 + 0.14 * hash(i * 5 + k * 3 + seed) ** 2
          star(
            b,
            low,
            x,
            z + jit(i * 7 + k * 5) * (gap / 2 - 0.36),
            r,
            5,
            [paint.gold, tone(paint.gold, -0.14)],
            hash(i + k) * TAU,
            false,
          )
        }
      }
    })
    lit(b, 0.9, () => {
      for (const s of [-1, 1])
        for (let i = 0; i < n * 2; i++) {
          const z = hz - ((i + 0.5) / (n * 2)) * 2 * hz
          const x = s * wide * 0.56 + 0.12 * Math.sin(i * 1.9)
          b.phase = hash(i + s)
          ball(
            b,
            ['#ffd27a', '#ffb05a', '#fff0c4'][i % 3],
            x,
            y - 0.16 - 0.05 * (i % 2),
            z,
            0.055,
            0.07,
            6,
            4,
          )
        }
      b.phase = 0
    })
  })
}
