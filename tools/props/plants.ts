// Everything that grows: `node tools/gp-props.mjs plants orange,fir`.
import { bushFor, PLANTS } from '../../packages/view/gp/foliage'
import type { Bag } from '../../packages/view/gp/mesh'

export const PROPS: Record<string, (b: Bag, far: boolean) => void> = {
  ...Object.fromEntries(
    Object.entries(PLANTS).map(([key, model]) => [
      key,
      (b: Bag) => b.stamp(model),
    ]),
  ),
  bushes: (b: Bag) => {
    let x = 0
    for (const r of [0.3, 0.7, 1.4, 2.6]) {
      x += r * 1.2
      b.stamp(bushFor(r), { x, y: r * 0.7, size: [r, r * 0.8, r] })
      x += r * 1.2
    }
  },
}
