// Every fence from the side of the road: `node tools/gp-props.mjs rails board`.
import type { GpSample } from '../../packages/gp/types'
import { barrier } from '../../packages/view/gp/barriers'
import type { Bag } from '../../packages/view/gp/mesh'
import { RAILS } from '../../packages/view/gp/rails'
import type { Rail } from '../../packages/view/gp/theme'

/** Four pieces along x, with the road before them. */
function run(b: Bag, rail: (i: number) => Rail) {
  const at = (k: number) =>
    ({
      x: k * 2 - 8,
      y: 0,
      z: 0,
      nx: 0,
      ny: 0,
      nz: -1,
      leftW: 0,
      rightW: 0,
      leftShoulder: 0,
      rightShoulder: 0,
    }) as GpSample
  for (let k = 0; k < 4; k++)
    barrier(
      b,
      [at(k * 2), at(k * 2 + 1), at(k * 2 + 2)],
      -1,
      k * 2,
      rail(k * 2),
      [k === 0, k === 3],
    )
}

const always = (r: Rail) => () => r
export const PROPS: Record<string, (b: Bag, far: boolean) => void> =
  Object.fromEntries(
    Object.entries({
      block: (i: number) =>
        RAILS.block(i % 4 ? '#fff3dc' : '#e5382f', '#f58a2a', 0.85),
      party: (i: number) => RAILS.party(i + 4),
      arrows: RAILS.arrows,
      metal: always(RAILS.metal),
      tube: always(RAILS.tube('#ffc531', '#3a4152')),
      picket: always(RAILS.picket()),
      wood: always(RAILS.wood),
      trestle: always(RAILS.trestle),
      hedge: always(RAILS.hedge()),
      shrine: always({
        beams: [
          { y0: 1, y1: 1.2, thick: 0.22, color: '#d8432f' },
          { y0: 0.56, y1: 0.68, thick: 0.12, color: '#d8432f' },
          { y0: 0, y1: 0.2, thick: 0.34, color: '#8a2a24' },
        ],
        post: { color: '#d8432f', wide: 0.28, high: 1.5, y: 0.7 },
        far: [],
      }),
    }).map(([key, rail]) => [key, (b: Bag) => run(b, rail)]),
  )
