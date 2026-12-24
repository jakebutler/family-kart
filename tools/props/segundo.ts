import * as T from 'three'
import type { Bag } from '../../packages/view/gp/mesh'
import {
  FLEET,
  jet,
  parked,
} from '../../packages/view/gp/themes/segundo/planes'
import { tender } from '../../packages/view/gp/themes/segundo/rescue'
import { HOMES } from '../../packages/view/gp/themes/segundo/rim'
import * as things from '../../packages/view/gp/themes/segundo/things'
import type { Props } from '../gp-props'

/** A jointed model, stood still. */
const still =
  (make: (far: boolean) => T.Group, turn = 0) =>
  (b: Bag, far: boolean) => {
    const root = make(far)
    root.rotation.y = turn
    root.updateMatrixWorld(true)
    const v = new T.Vector3()
    const c = new T.Color()
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const g = o.geometry as T.BufferGeometry
      const [pos, col] = [g.getAttribute('position'), g.getAttribute('color')]
      const base = b.pos.length / 3
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)
        b.vert(v.x, v.y, v.z, c.fromBufferAttribute(col, i))
      }
      for (let i = 0; i < g.index!.count; i++)
        b.idx.push(base + g.index!.getX(i))
    })
  }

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
