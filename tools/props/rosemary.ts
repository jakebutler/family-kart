import * as T from 'three'
import type { Bag } from '../../packages/view/gp/mesh'
import * as K from '../../packages/view/gp/themes/rosemary/kids'
import * as M from '../../packages/view/gp/themes/rosemary/mascots'
import * as L from '../../packages/view/gp/themes/rosemary/onlookers'
import {
  lily,
  reeds,
  troll,
} from '../../packages/view/gp/themes/rosemary/creek'
import { cypress } from '../../packages/view/gp/themes/rosemary/flora'
import { FAMILY, person } from '../../packages/view/gp/themes/rosemary/people'
import {
  bucket,
  mitt,
  sandcastle,
  truck,
} from '../../packages/view/gp/themes/rosemary/sandbox'
import {
  bush,
  HOMES,
  villa,
} from '../../packages/view/gp/themes/rosemary/street'
import {
  pumpkin,
  rubberDuck,
} from '../../packages/view/gp/themes/rosemary/yard'
import type { Props } from '../gp-props'

/** Shows a jointed model at rest. */
const still = (make: (far: boolean) => T.Group) => (b: Bag, far: boolean) => {
  const o = make(far)
  o.updateMatrixWorld(true)
  const v = new T.Vector3()
  o.traverse((m) => {
    if (!(m instanceof T.Mesh)) return
    const p = m.geometry.getAttribute('position')
    const c = m.geometry.getAttribute('color')
    const from = b.pos.length / 3
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)
      b.vert(v.x, v.y, v.z, new T.Color(c.getX(i), c.getY(i), c.getZ(i)))
    }
    for (let i = 0; i < m.geometry.index.count; i += 3)
      b.tri(
        from + m.geometry.index.getX(i),
        from + m.geometry.index.getX(i + 1),
        from + m.geometry.index.getX(i + 2),
      )
  })
}

const cast = Object.fromEntries(
  (
    [
      'ornament',
      'train',
      'vacuum',
      'sofa',
      'sprinkler',
      'dog',
      'binRun',
      'trampoline',
      'keeper',
      'pitch',
      'sauces',
      'bigBat',
      'stray',
      'bats',
      'gull',
      'ducks',
      'turtle',
      'crawdad',
      'frog',
      'plank',
      'scarecrow',
      'gourd',
      'sage',
      'beachball',
      'slider',
    ] as const
  ).map((k) => [k, still(M[k])]),
) as Props
const others = {
  emerson: still(K.emerson),
  eliza: still(K.eliza),
  everlyn: still(K.everlyn),
  squirrel: still(L.squirrel),
  band: still(L.band),
  shoal: still(L.shoal),
  koi: still(L.koi),
  mower: still(L.mower),
}

export const PROPS: Props = {
  bucket,
  mitt,
  sandcastle,
  troll,
  truck,
  ...cast,
  ...others,
  villa: (b, far) => villa(b, far, HOMES[0]),
  bush: (b, far) => bush(b, far, 3),
  cypress: (b, far) => cypress(b, far, 12, 3),
  reeds: (b, far) => reeds(b, far, 9, 4),
  lily: (b, far) => lily(b, far, 2, 5),
  pumpkin: (b, far) => pumpkin(b, far, 2),
  duck: (b, far) => rubberDuck(b, far),
  family: (b, far) =>
    Object.values(FAMILY).forEach((o, i) => person(b, far, o, (i - 2) * 1.3)),
}
