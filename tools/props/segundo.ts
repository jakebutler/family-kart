import type * as T from 'three'
import { actor } from '../../packages/view/gp/cast'
import { type Bag, withFine } from '../../packages/view/gp/mesh'
import {
  FLEET,
  jet,
  parked,
} from '../../packages/view/gp/themes/segundo/planes'
import { tender } from '../../packages/view/gp/themes/segundo/rescue'
import { flamingo, whale } from '../../packages/view/gp/themes/segundo/bay'
import { freighter, liner } from '../../packages/view/gp/themes/segundo/channel'
import { HOMES } from '../../packages/view/gp/themes/segundo/rim'
import * as things from '../../packages/view/gp/themes/segundo/things'
import type { Props } from '../gp-props'

/** A jointed model, stood still. */
const still = (make: (far: boolean) => T.Group) => (_b: Bag, far: boolean) =>
  withFine(1, () => actor(make, far, 5).rig)

export const PROPS: Props = {
  tug: still(things.tug),
  suitcase: still(things.runaway),
  trunk: still(things.trunk),
  duffel: still(things.duffel),
  trolley: still(things.trolley),
  teddy: still(things.teddy),
  lost: still(things.lost),
  astronaut: still(things.astronaut),
  meteor: still(things.meteor),
  panel: still(things.panel),
  fruit: still(things.fruit),
  blob: still(things.blob),
  cleaner: still(things.cleaner),
  aerial: still(things.aerial),
  module: still(things.adrift),
  surfers: still(things.surfers),
  ball: still(things.volley),
  tender,
  whale: still(whale),
  flamingo,
  liner,
  freighter,
  heavy: still(jet(FLEET[1])),
  ...Object.fromEntries(
    Object.entries(HOMES).map(([k, home]) => [
      k,
      (b: Bag, far: boolean) => home(b, far, 2),
    ]),
  ),
  ...Object.fromEntries(
    FLEET.map((l, i) => [
      `jet${i}`,
      (b: Bag, far: boolean) => parked(b, far, l),
    ]),
  ),
}
