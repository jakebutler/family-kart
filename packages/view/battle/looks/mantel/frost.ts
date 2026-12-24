import type { Model } from '../../../gp/clones'
import { PLANTS } from '../../../gp/foliage'
import { type Bag, hash, noise2 } from '../../../gp/mesh'
import { smooth } from './kit'

/** Trees out of the common stock, on a cold night. */

/** `amount` 0 to 1 of a crown between heights `low` and `high` turns white. */
function frosted(model: Model, low: number, high: number, amount: number) {
  const draw = (b: Bag, level: number) => {
    const from = b.corners
    model.draw(b, level)
    const { raw: pos } = b.pos
    const { raw: col } = b.col
    const { raw: lane, length } = b.lane
    const slot = new Map<number, number>()
    for (let i = 0; i < length; i += 3) slot.set(lane[i], i)
    for (let i = from; i < b.corners; i++) {
      const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]
      const up = smooth(low, high, y)
      if (up <= 0) continue
      // It lies in drifts, thicker at the top, and every leaf has its share.
      const drift = noise2(x * 1.9 + y * 0.8, z * 1.9 - y * 0.6)
      const white =
        smooth(
          0.86 - amount * up,
          1.02 - amount * up * 0.8,
          drift * 0.8 + 0.2,
        ) *
        (0.72 + 0.28 * hash(Math.floor(i / 4)))
      if (white <= 0.02) continue
      const lane0 = slot.get(i)
      // Only what has the colour of leaves: not the fruit, nor the wood.
      if (lane0 === undefined || lane[lane0 + 1] >= 2) continue
      if (white > 0.35) {
        lane[lane0 + 1] = 0
        const g = Math.min(1.15, 0.55 + 0.6 * col[i * 3 + 1])
        col[i * 3] = g * (0.42 + 0.5 * white)
        col[i * 3 + 1] = g * (0.55 + 0.41 * white)
        col[i * 3 + 2] = g * (0.58 + 0.44 * white)
      }
    }
  }
  return { ...model, key: `${model.key} in frost`, draw }
}

export const COLD = {
  orange: frosted(PLANTS.orange, 2.2, 4.2, 0.62),
  fir: frosted(PLANTS.fir, 0.5, 9, 0.6),
  palm: frosted(PLANTS.palm, 5, 9, 0.4),
}
