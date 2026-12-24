import type * as T from 'three'
import type { Bag } from '../../packages/view/gp/mesh'
import * as a from '../../packages/view/gp/themes/lindsay/actors'
import { folk } from '../../packages/view/gp/themes/lindsay/folk'
import { heap } from '../../packages/view/gp/themes/lindsay/fruit'
import * as k from '../../packages/view/gp/themes/lindsay/machines'
import * as m from '../../packages/view/gp/themes/lindsay/models'
import { mallet } from '../../packages/view/gp/themes/lindsay/play'
import { brew } from '../../packages/view/gp/themes/lindsay/squeezer'
import { works } from '../../packages/view/gp/themes/lindsay/throat'
import {
  FIRST,
  GROWN,
  LITTER,
} from '../../packages/view/gp/themes/lindsay/trees'
import * as w from '../../packages/view/gp/themes/lindsay/works'
import type { Props } from '../gp-props'

/** Draws a jointed model as it stands once `pose` has moved it. */
const rig =
  (
    make: (far: boolean) => T.Object3D,
    pose?: (part: (name: string) => T.Object3D) => void,
  ) =>
  (b: Bag, far: boolean) => {
    const root = make(far)
    pose?.((name) => root.getObjectByName(name)!)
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
const role = (name: string) => rig(k.machineRoles[name].make)

/** Models of Lindsay, for `node tools/gp-props.mjs lindsay`. */
export const PROPS: Props = {
  packer: rig(k.packer, (p) => {
    p('left').position.x = -3.4
    p('right').position.x = 3.4
  }),
  reamer: rig(k.reamer, (p) => {
    p('half').position.y = 7.4
  }),
  stamp: role('stamp'),
  forklift: role('forklift'),
  canvas: role('canvas'),
  tyre: role('tyre'),
  bell: role('bell'),
  huggers: rig(k.huggers),
  mallet: rig(mallet),
  brew: rig(brew),
  post: role('post'),
  monster: rig(a.monster(1.9, true)),
  baby: rig(a.monster(1, false)),
  runaway: rig(a.runaway),
  olive: (b, far) => a.greenOlive(b, far),
  cow: rig(a.cow),
  tractor: rig(a.tractor),
  ducks: rig(a.ducks),
  band: rig(a.band),
  truck: (b, far) => w.truck(b, far),
  heap: (b, far) => heap(b, 0, 0, 1.6, 1.2, 1, far ? 0.5 : 0.3, 3),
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
  ...Object.fromEntries(
    Object.entries({ ...GROWN, firstTree: FIRST, litter: LITTER }).map(
      ([name, model]) => [name + 'Grown', (b: Bag) => b.stamp(model)],
    ),
  ),
  packerWorks: rig(works),
}
