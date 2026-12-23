import { carrot, still } from '../../packages/view/gp/themes/longbeach/jojo'
import { funnel, lifeboat } from '../../packages/view/gp/themes/longbeach/ship'
import type { Props } from '../gp-props'

export const PROPS: Props = {
  jojo: (b, far) => still(b, far),
  carrot: (b) => carrot(b, 0, 0, 0, 2),
  funnel: (b, far) => funnel(b, far),
  lifeboat: (b, far) => lifeboat(b, far),
}
