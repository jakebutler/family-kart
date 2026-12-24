import { CRATE_R } from '../../../../gp/crates'
import type { GpCrate } from '../../../../gp/types'
import { Bag } from '../../mesh'
import { hoop, lathe } from '../../shapes'
import { CREAM, CYAN, MAT, PINK, WHITE } from './kit'

/** What karts smash here: buckets of popcorn, and the targets on the table. */
export function crate(c: GpCrate): Bag | undefined {
  const { r = CRATE_R, tall = 2 * r } = c
  if (c.look === 'bucket') return popcorn(r, tall)
  if (c.look === 'target') return drop(r, tall, c.id)
  return undefined
}

function popcorn(r: number, tall: number) {
  const b = new Bag()
  b.kind = MAT.cardboard
  const top = tall * 0.78
  lathe(
    b,
    (_j, k) => (k % 4 < 2 ? '#e2304f' : CREAM),
    0,
    0,
    0,
    [
      [r * 0.7, 0],
      [r * 0.96, top],
    ],
    32,
  )
  b.kind = MAT.gloss
  hoop(b, WHITE, 0, top, 0, r * 0.96, 0.05, 0.05, 32)
  b.kind = MAT.foam
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4
    const u = Math.sqrt(i / 40)
    const y = top + (1 - u * u) * tall * 0.24
    const tone = ['#fff3c4', '#ffe79a', '#fffbe8'][i % 3]
    const k = r * 0.2
    b.lump(
      tone,
      Math.cos(a) * u * r * 0.84,
      y,
      Math.sin(a) * u * r * 0.84,
      k,
      k,
      k,
      i,
      1,
    )
  }
  b.kind = MAT.plain
  return b
}

/** A drop target: a slab of plastic with a bull's-eye on both sides. */
function drop(r: number, tall: number, seed: number) {
  const b = new Bag()
  const c = [PINK, CYAN, '#ffd23c', '#8cf05a', '#ff8a2a'][Math.abs(seed) % 5]
  b.kind = MAT.gloss
  b.bevel = 0.08
  b.box(c, 0, tall / 2, 0, r * 1.9, tall, r * 0.7)
  b.box('#20204a', 0, 0.1, 0, r * 2, 0.2, r * 1.2)
  const from = b.pos.length
  for (const s of [-1, 1])
    for (const [k, tone] of [WHITE, '#e2304f', WHITE, '#e2304f'].entries()) {
      const q = r * (0.72 - k * 0.19)
      const z = r * 0.35 + 0.012 * (k + 1)
      b.glow = k % 2 ? 0.35 : 0.2
      b.tube(tone, 0, 0, s * (z - 0.04), q, 0, 0, s * z, q, 30)
    }
  b.glow = 0
  b.rework(from, (v) => v.set(v.x, v.y + tall * 0.54, v.z))
  b.kind = MAT.plain
  return b
}
