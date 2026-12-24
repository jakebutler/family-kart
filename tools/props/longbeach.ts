import type * as T from 'three'
import type { Bag } from '../../packages/view/gp/mesh'
import {
  bowling,
  CARS,
  carriage,
  disc,
  lowrider,
  mattress,
} from '../../packages/view/gp/themes/longbeach/cars'
import {
  dolphin,
  ghosts,
  jelly,
  seal,
  thief,
} from '../../packages/view/gp/themes/longbeach/beasts'
import { wreath } from '../../packages/view/gp/themes/longbeach/bulbs'
import { drop, popcorn } from '../../packages/view/gp/themes/longbeach/crates'
import { dummy, facade } from '../../packages/view/gp/themes/longbeach/front'
import { MAT } from '../../packages/view/gp/themes/longbeach/kit'
import { pour } from '../../packages/view/gp/themes/longbeach/pour'
import { funnel, lifeboat } from '../../packages/view/gp/themes/longbeach/ship'
import { house } from '../../packages/view/gp/themes/longbeach/street'
import {
  bumper,
  flipper,
  pinball,
  sling,
  target,
} from '../../packages/view/gp/themes/longbeach/toys'
import type { Props } from '../gp-props'

/** Models of clay, as they stand before anything moves them. */
const clay = (make: () => T.Object3D) => (b: Bag, far: boolean) =>
  pour(b, make, far)

/** Models of Long Beach, for `node tools/gp-props.mjs longbeach`. */
export const PROPS: Props = {
  lowrider: clay(() => lowrider(...CARS[0])),
  train: clay(() => carriage('#ee2f5b', true, 2, 0)),
  mattress: clay(mattress),
  bowling: clay(bowling),
  disc: clay(disc),
  seal: clay(seal),
  dolphin: clay(dolphin),
  jelly: clay(jelly),
  ghosts: clay(ghosts),
  gull: clay(thief),
  bumper: clay(bumper),
  sling: clay(sling),
  flipper: clay(flipper),
  pinball: clay(pinball),
  target: clay(target),
  wreath: (b) => wreath(b, 0, 1.6, 0, 1.1),
  popcorn: (b) => popcorn(b, 0.8, 1.7),
  bullseye: (b) => drop(b, 0.9, 1.7, 1),
  funnel,
  lifeboat,
  dummy: (b) => dummy(b, 3, 0, 0, 0, 1),
  house: (b, far) => house(b, far, 15, 18, '#b5573f', true, 1),
  shop: (b, far) =>
    facade(
      b,
      far,
      {
        w: 13,
        h: 10.4,
        wall: '#ffe2a0',
        kind: MAT.stucco,
        trim: '#352b5c',
        tile: '#ff7a63',
        top: 'step',
        awning: ['#352b5c', '#ffd66b'],
        neon: ['#ff4fa0', '#48ecf5'],
        name: 'LOOP RECORDS',
        goods: 'records',
        floors: 1,
      },
      1,
    ),
}
