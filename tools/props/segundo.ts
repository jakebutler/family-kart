import {
  FLEET,
  parked,
} from '../../packages/view/gp/themes/segundo/planes'
import type { Props } from '../gp-props'

export const PROPS: Props = {
  ...Object.fromEntries(
    FLEET.map((l, i) => [`jet${i}`, (b, far) => parked(b, far, l)]),
  ),
} as Props
