import type { Bag } from '../../mesh'
import type { Model, Stamp } from '../../stamps'

/**
 * Things of which there are many: windows, benches, what is for sale. Each is
 * drawn once at every level of detail, and the graphics card puts it wherever
 * it stands.
 */
const known = new Map<string, Model>()

/**
 * Stands a clone there. `draw` makes it at 0, 0, 0, at level 0 as fine as can
 * be. Two things with the same `key` look the same.
 */
export function clone(
  b: Bag,
  key: string,
  size: number,
  draw: (b: Bag, level: number) => void,
  at: Stamp = {},
  reach: readonly number[] = [12, 34, 95, Infinity],
) {
  let model = known.get(key)
  if (!model) {
    model = {
      key: `long beach ${key}`,
      size,
      hues: ['#ffffff'],
      reach,
      draw(bag, level) {
        bag.crisp = level > 0
        draw(bag, level)
        bag.crisp = false
      },
    }
    known.set(key, model)
  }
  b.stamp(model, at)
}
