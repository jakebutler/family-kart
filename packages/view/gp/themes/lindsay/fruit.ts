// Oranges by the thousand: one model, stamped in heaps, chutes and crates.
import { type Bag, hash, KIND } from '../../mesh'
import type { Model } from '../../clones'
import { ball } from '../../shapes'
import { ORANGE, PEEL } from './place'

/** An orange with a radius of one metre, on its middle. */
export const FRUIT: Model = {
  key: 'lindsay fruit',
  hues: [ORANGE, PEEL, '#6b7f35', '#4f9a3a'],
  reach: [15, 34, Infinity],
  size: 1,
  draw(b, level) {
    b.kind = KIND.peel
    b.slot = 1
    b.glow = 0.06
    ball(b, '#ffffff', 0, 0, 0, 1, 0.96, [14, 8, 5][level], [9, 5, 3][level])
    b.glow = 0
    b.kind = KIND.plain
    if (level > 1) return
    b.slot = 3
    b.tube('#ffffff', 0, 0.9, 0, 0.13, 0, 1.08, 0, 0.08, 5)
  },
}

const TONES = [ORANGE, '#ff9b34', '#fb7d14', '#ffa53c']

/** One of them, `r` metres in radius. */
export function fruit(
  b: Bag,
  x: number,
  y: number,
  z: number,
  r: number,
  seed: number,
) {
  b.stamp(FRUIT, {
    x,
    y,
    z,
    size: r,
    turn: hash(seed) * 6,
    lean: hash(seed * 3) * 1.2 - 0.6,
    hues: [TONES[Math.floor(hash(seed * 5) * TONES.length)]],
  })
}

/** A heap of them on y = 0, round or long. */
export function heap(
  b: Bag,
  x: number,
  z: number,
  wide: number,
  deep: number,
  tall: number,
  r: number,
  seed: number,
  y = 0,
) {
  const step = r * 1.75
  for (let h = 0; h < tall; h += step * 0.8) {
    const k = Math.sqrt(Math.max(0, 1 - h / (tall + r)))
    const [w, d] = [wide * k, deep * k]
    for (let i = -w; i <= w + 0.01; i += step)
      for (let j = -d; j <= d + 0.01; j += step) {
        const out = Math.hypot(i / (w + 0.01), j / (d + 0.01))
        // Only the skin of the heap shows.
        if (out > 1.02 || out < k - (step * 1.6) / Math.max(wide, deep))
          continue
        seed += 1.7
        fruit(
          b,
          x + i + (hash(seed) - 0.5) * r * 0.5,
          y + h + r * 0.8,
          z + j + (hash(seed * 2) - 0.5) * r * 0.5,
          r * (0.92 + hash(seed * 3) * 0.16),
          seed,
        )
      }
  }
}

/**
 * Draws what hangs or drives a little less round: hundreds of oranges that no
 * one sees from near would weigh more than all else in the picture.
 */
export function coarser(b: Bag, draw: () => void, most = 0.5) {
  const { fine } = b
  b.fine = Math.min(fine, most)
  draw()
  b.fine = fine
}
