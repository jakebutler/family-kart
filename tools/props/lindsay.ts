import type { Props } from '../gp-props'
import { folk } from '../../packages/view/gp/themes/lindsay/folk'
import * as m from '../../packages/view/gp/themes/lindsay/models'

/** Models of Lindsay, for `node tools/gp-props.mjs lindsay`. */
export const PROPS: Props = {
  folk(b, far) {
    for (let i = 0; i < 8; i++) {
      b.place((i % 4) * 1.4, 0, Math.floor(i / 4) * -1.6)
      folk(b, far, {
        seed: i + 1,
        skirt: i % 3 === 1,
        hat: i % 4 === 2 ? '#e9cf8a' : undefined,
        brim: i % 4 === 2 ? 0.5 : 0,
        sit: i === 7,
        cut: (['short', 'bob', 'bun'] as const)[i % 3],
      })
    }
    b.home()
  },
  shop: (b, far) => m.shop(b, far, {}),
  shop2: (b, far) =>
    m.shop(b, far, { top: 'curve', wall: '#f0dcb4', awn: '#3f8f6a', w: 11 }),
  theatre: m.theatre,
  home: m.home,
  bandstand: m.bandstand,
  fruitStand: m.fruitStand,
  pyramid: (b, far) => m.pyramid(b, far),
  crate: (b, far) => m.crate(b, far),
  tower: m.tower,
  garden: (b, far) => m.garden(b, far),
  greatTree: m.greatTree,
  clock: m.clock,
}
