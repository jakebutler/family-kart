import type * as T from 'three'
import type { Bag } from '../../packages/view/gp/mesh'
import {
  arm,
  crab,
  gull,
  jelly,
  octopus,
  pelican,
  ray,
  school,
  seal,
  sub,
  whale,
} from '../../packages/view/gp/themes/longbeach/creatures'
import {
  crane,
  screw,
  wreck,
} from '../../packages/view/gp/themes/longbeach/harbor'
import { carrot, still } from '../../packages/view/gp/themes/longbeach/jojo'
import {
  balloon,
  bigFan,
  bowling,
  bumper,
  disc,
  lowrider,
  mattress,
  pinball,
  volleyball,
} from '../../packages/view/gp/themes/longbeach/machines'
import { pin } from '../../packages/view/gp/themes/longbeach/park'
import { funnel, lifeboat } from '../../packages/view/gp/themes/longbeach/ship'
import {
  fitting,
  floater,
  surfers,
} from '../../packages/view/gp/themes/longbeach/stars'
import { yawner } from '../../packages/view/gp/themes/longbeach/yawn'
import {
  diner,
  mug,
  record,
  roe,
  theatre,
} from '../../packages/view/gp/themes/longbeach/shops'
import type { Props } from '../gp-props'

/** Draws a jointed model as it stands before anything moves it. */
const rig = (make: (far: boolean) => T.Object3D) => (b: Bag, far: boolean) => {
  const root = make(far)
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    const { geometry } = o as T.Mesh
    if (!geometry) return
    const p = geometry.getAttribute('position')
    const c = geometry.getAttribute('color')
    const base = b.pos.length / 3
    const v = o.position.clone()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
      const tone = { r: c.getX(i), g: c.getY(i), b: c.getZ(i) } as T.Color
      b.vert(v.x, v.y, v.z, tone)
    }
    const { array } = geometry.index!
    for (let i = 0; i < array.length; i += 3)
      b.tri(base + array[i], base + array[i + 1], base + array[i + 2])
  })
}

export const PROPS: Props = {
  jojo: (b, far) => still(b, far),
  drowsy: (b, far) => still(b, far, false),
  fitting: rig(fitting),
  floater: rig(floater),
  surfers: rig(surfers),
  yawner: rig(yawner),
  carrot: (b) => carrot(b, 0, 0, 0, 2),
  funnel,
  lifeboat,
  diner,
  theatre,
  mug: (b, far) => mug(b, far),
  record: (b, far) => record(b, far),
  roe,
  pin,
  wreck,
  screw,
  crane: (b, far) => crane(b, far, '#e2413a'),
  seal: rig(seal),
  arm: rig(arm),
  octopus: rig(octopus),
  jelly: rig(jelly),
  ray: rig(ray),
  pelican: rig(pelican),
  gull: rig((far) => gull(far)),
  crab: rig((far) => crab(null!, far, '#ff5a45', '#fff4dc')),
  whale: rig(whale),
  school: rig(school),
  sub: rig(sub),
  lowrider: rig(lowrider),
  mattress: rig(mattress),
  balloon: rig(balloon),
  bowling: rig(bowling),
  disc: rig(disc),
  volleyball: rig(volleyball),
  pinball: rig(pinball),
  bumper: rig((far) => bumper(far)),
  fan: rig(bigFan),
}
