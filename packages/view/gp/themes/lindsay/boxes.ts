// Field boxes in the flume and the yard: full of oranges, until a kart comes.
import { CRATE_R } from '../../../../gp/crates'
import type { GpCrate } from '../../../../gp/types'
import { Bag, hash, KIND } from '../../mesh'
import { ball } from '../../shapes'
import { CREAM, GREEN, ORANGE, PEEL, RED, WHITE } from './place'

export function crate(c: GpCrate) {
  const b = new Bag()
  const r = c.r ?? CRATE_R
  const tall = (c.tall ?? 1.7) * 0.86
  b.kind = KIND.wood
  b.box('#6d4424', 0, tall * 0.46, 0, r * 1.7, tall * 0.88, r * 1.7)
  const wood = ['#dba565', '#cf9550', '#e2b174']
  for (let y = 0; y < 3; y++)
    for (const e of [-1, 1]) {
      const up = tall * (0.17 + y * 0.33)
      b.box(wood[y], 0, up, e * r * 0.92, r * 1.94, tall * 0.26, 0.09)
      b.box(wood[(y + 1) % 3], e * r * 0.92, up, 0, 0.09, tall * 0.26, r * 1.8)
    }
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      b.box(
        '#a8703a',
        x * r * 0.9,
        tall / 2,
        z * r * 0.9,
        0.2,
        tall * 1.03,
        0.2,
      )
  // A paper label on the two ends that drivers see.
  b.kind = KIND.gloss
  for (const e of [-1, 1]) {
    const z = e * r * 0.98
    b.box(GREEN, 0, tall * 0.5, z, r * 1.24, tall * 0.66, 0.05)
    b.box(CREAM, 0, tall * 0.5, z + e * 0.02, r * 1.12, tall * 0.56, 0.05)
    b.box(RED, 0, tall * 0.29, z + e * 0.04, r * 1.12, tall * 0.13, 0.05)
    b.tube(
      ORANGE,
      0,
      tall * 0.56,
      z,
      r * 0.3,
      0,
      tall * 0.56,
      z + e * 0.09,
      r * 0.28,
      14,
    )
    b.box(
      '#4f9a3a',
      r * 0.2,
      tall * 0.73,
      z + e * 0.06,
      r * 0.26,
      r * 0.1,
      0.04,
      { z: 0.5 },
    )
    b.box(WHITE, -r * 0.1, tall * 0.62, z + e * 0.1, r * 0.1, r * 0.06, 0.03)
  }
  b.kind = KIND.peel
  for (let i = 0; i < 9; i++)
    ball(
      b,
      hash(i * 3.3) > 0.5 ? ORANGE : PEEL,
      ((i % 3) - 1) * r * 0.54,
      tall * 0.95 + hash(i) * 0.12,
      (Math.floor(i / 3) - 1) * r * 0.54,
      r * 0.31,
      undefined,
      9,
      6,
    )
  b.kind = KIND.plain
  return b
}
