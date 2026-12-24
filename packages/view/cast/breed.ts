import type * as T from 'three'
import { partDetail } from '../geometry'
import {
  arms,
  type ArmSpec,
  blend,
  dig,
  egg,
  pill,
  twin,
  whip,
} from './anatomy'
import {
  chain,
  type Clay,
  type Field,
  type Hue,
  type Paint,
  type Rib,
  type SkinPaint,
  type Triple,
} from './clay'
import { arc, type Figure } from './figure'
import { MAT } from './mats'
import { type Wear } from './wear'

/** What several of the animals have: noses, mouths, manes and brushes. */

const wave = Math.sin

export const pelt = (c: Clay, fur = 0.028) => c.as(MAT.fur, 0.3, fur)

/** Builds one driver in the seat, dressed. */
export type Animal = (seat: T.Object3D, wear: Wear) => Figure

/** A wet nose with nostrils, `r` half as wide as it is. It looks along -z. */
export function snout(
  c: Clay,
  tone: Hue,
  x: number,
  y: number,
  z: number,
  r: number,
  tall = 1,
) {
  c.as(MAT.skin, 0.8, 0, 0.7)
    .at(x, y, z)
    .sculpt(
      tone,
      dig(
        r * 0.2,
        blend(
          r * 0.5,
          twin(
            egg(
              r * 0.44,
              r * 0.14 * tall,
              0,
              r * 0.58,
              r * 0.52 * tall,
              r * 0.56,
            ),
          ),
          egg(0, -r * 0.34 * tall, 0, r * 0.44, r * 0.5 * tall, r * 0.46),
        ),
        twin(
          egg(r * 0.46, -r * 0.02, -r * 0.6, r * 0.2, r * 0.17, r * 0.34, {
            z: 0.5,
          }),
        ),
      ),
      [0, 0, 0],
      r * 1.6,
      { fine: 1.6 },
    )
}

/** The line under a nose and the two curves of a smile. */
export function smile(
  c: Clay,
  tone: Hue,
  y: number,
  z: number,
  r: number,
  back = 0.02,
  thick = 0.008,
) {
  const p = c.as(MAT.skin, 0.3)
  p.skin(
    tone,
    [
      [0, y + r * 0.9, z, thick],
      [0, y, z + 0.004, thick],
    ],
    { steps: 3, sides: 4 },
  )
  p.both((q) =>
    arc(q, tone, r, y - r * 0.62, z + back * 0.4, r, r * 0.62, thick, back),
  )
}

/** The dark of a mouth, with a tongue on the jaw below. */
export const throat = (c: Clay, y: number, z: number, w: number, d: number) =>
  c.as(MAT.skin, 0.5).ball('#4a1420', 0, y, z, w, w * 0.6, d)

/** Pointed locks of fur in a ring: cheeks, ruffs, chests and the tips of tails. */
export function mane(
  c: Clay,
  tone: Paint,
  rows: readonly {
    at: (u: number) => Triple
    /** Which way each lock points. */
    way: (u: number) => Triple
    n: number
    long: number
    wide: number
  }[],
  fur = 0.02,
) {
  const p = pelt(c, fur)
  for (const { at, way, n, long, wide } of rows)
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0.5
      const [x, y, z] = at(u)
      const d = way(u)
      const len = Math.hypot(...d) || 1
      const l = long * (0.8 + 0.4 * Math.abs(wave(i * 5.3 + n)))
      const [a, b, e] = d.map((v) => (v / len) * l)
      const paint =
        typeof tone === 'function'
          ? (_u: number, _a: number, px: number, py: number, pz: number) =>
              tone(px, py, pz)
          : tone
      p.skin(
        paint as SkinPaint,
        [
          [x - a * 0.2, y - b * 0.2, z - e * 0.2, wide * 0.7, wide * 0.4],
          [x + a * 0.3, y + b * 0.3, z + e * 0.3, wide, wide * 0.55],
          [
            x + a * 0.7,
            y + b * 0.7 - l * 0.05,
            z + e * 0.7,
            wide * 0.55,
            wide * 0.34,
          ],
          [x + a, y + b - l * 0.14, z + e, 0, 0],
        ],
        { steps: 6, sides: 7, across: [-b, a, 0.001] },
      )
    }
}

/**
 * Rows of locks that lie down the back of a round head, each over the next.
 * `up` is where a row grows: 1.5 is the crown, 0 the widest place.
 */
export function scruff(
  c: Clay,
  [y, z, w, h, d]: [y: number, z: number, w: number, h: number, d: number],
  rows: readonly {
    up: number
    n: number
    spread: number
    long: number
    wide: number
    tone: Paint
  }[],
  fur = 0.02,
) {
  // From below, so that upper rows cover the roots of lower ones.
  const level = partDetail()
  const few = level > 2 ? 0.5 : level > 1 ? 0.75 : 1
  for (const row of rows) {
    const { up, spread, long, tone } = row
    const n = Math.round(row.n * few)
    const wide = row.wide / few
    const round = (u: number) => (u - 0.5) * spread
    const [flat, high] = [Math.cos(up), Math.sin(up)]
    mane(
      c,
      tone,
      [
        {
          n,
          long,
          wide,
          at: (u) => [
            wave(round(u)) * flat * w * 0.98,
            y + high * h * 0.98,
            z + Math.cos(round(u)) * flat * d * 0.98,
          ],
          way: (u) => [
            wave(round(u)) * (high + 0.3) * w + 0.07 * wave(u * 97 + up * 5),
            -(flat + 0.12) * h,
            Math.cos(round(u)) * (high + 0.3) * d,
          ],
        },
      ],
      fur,
    )
  }
}

/** A tail on joints along `line`, drawn with ribs along the same places. */
export function tailOf(
  f: Figure,
  at: Triple,
  line: readonly Triple[],
  draw: (c: Clay, ribs: (r: readonly number[]) => Rib[]) => void,
  move: Parameters<typeof whip>[2] = {},
) {
  const links = chain(f.root, at, line, (c) =>
    draw(c, (r) => {
      // So many widths, spread along the line and a little past its end.
      const n = r.length
      return r.map((w, i): Rib => {
        const u = (i / (n - 1)) * (line.length - 1)
        const k = Math.min(line.length - 2, Math.floor(u))
        const p = line[k].map((v, j) => v + (line[k + 1][j] - v) * (u - k))
        return [p[0], p[1], p[2], w]
      })
    }),
  )
  whip(f, links, move)
  return links
}

/** A soft lower jaw: its shape, to be opened by `jaw`. */
export const chin = (w: number, long: number, deep: number): Field =>
  blend(
    w * 0.5,
    egg(0, -deep * 0.7, -long * 0.72, w * 0.78, deep, long * 0.34),
    pill(
      [0, -deep * 0.7, -long * 0.62],
      [0, -deep * 0.9, long * 0.1],
      w * 0.62,
      w * 0.9,
    ),
  )

export const tongue = (c: Clay, w: number, long: number, y = 0) =>
  c.as(MAT.skin, 0.75, 0, 0.8).skin(
    '#f0788a',
    [
      [0, y, long * 0.2, w * 0.7, 0.016],
      [0, y + 0.006, -long * 0.4, w, 0.02],
      [0, y, -long * 0.85, w * 0.8, 0.018],
      [0, y - 0.006, -long, 0, 0],
    ],
    { steps: 8, sides: 12, cup: -0.2 },
  )

export type { ArmSpec }
export { arms }
