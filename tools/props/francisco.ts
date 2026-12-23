import {
  bamboo,
  cherry,
  hydrangea,
  pine,
} from '../../packages/view/gp/themes/francisco/flora'
import { shop, victorian } from '../../packages/view/gp/themes/francisco/houses'
import {
  drum,
  mochiCat,
  platform,
  toro,
  torii,
  yatai,
} from '../../packages/view/gp/themes/francisco/festival'
import type { Props } from '../gp-props'

export const PROPS: Props = {
  torii: (b, far) => torii(b, far, 12, 15),
  cat: (b, far) => mochiCat(b, far, 3),
  drum: (b, far) => drum(b, far, 0, 2, 0, 1.4),
  platform: (b, far) => platform(b, far),
  yatai0: (b, far) => yatai(b, far, 0),
  yatai2: (b, far) => yatai(b, far, 2),
  toro: (b, far) => toro(b, far),
  gable: (b, far) => victorian(b, far, 1, { top: 0 }),
  cornice: (b, far) => victorian(b, far, 2, { top: 1 }),
  turret: (b, far) => victorian(b, far, 3, { top: 2 }),
  shop0: (b, far) => shop(b, far, 0),
  shop1: (b, far) => shop(b, far, 1),
  shop2: (b, far) => shop(b, far, 2),
  cherry: (b, far) => cherry(b, far, 8, 4),
  pine: (b, far) => pine(b, far, 7, 2),
  bamboo: (b, far) => bamboo(b, far, 9, 3),
  hydrangea: (b, far) => hydrangea(b, far, 1.2, 3),
}
