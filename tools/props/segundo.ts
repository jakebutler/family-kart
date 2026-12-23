import * as T from 'three'
import type { Bag } from '../../packages/view/gp/mesh'
import { fire, guardTower } from '../../packages/view/gp/themes/segundo/coast'
import * as critters from '../../packages/view/gp/themes/segundo/critters'
import * as movers from '../../packages/view/gp/themes/segundo/movers'
import { FLEET, parked } from '../../packages/view/gp/themes/segundo/planes'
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
  gull: still(critters.gull),
  swimmer: still(critters.swimmer),
  traveller: still(critters.traveller),
  whale: still(critters.whale),
  octopus: critters.octopus,
  train: still(movers.train),
  truck: still(movers.coffeeTruck),
  trolley: still(movers.trolley),
  suitcase: still(movers.runaway),
  tire: still(movers.planeTyre),
  can: still(movers.sodaCan),
  ball: still(movers.beachBall),
  stamp: still(movers.stamp),
  biplane: still(movers.bannerPlane, Math.PI / 2),
  rocket: still(movers.rocket),
  tower: guardTower,
  fire: (b, far) => fire(b, far, 2, 4.4),
  ...Object.fromEntries(
    FLEET.map((l, i) => [
      `jet${i}`,
      (b: Bag, far: boolean) => parked(b, far, l),
    ]),
  ),
}
