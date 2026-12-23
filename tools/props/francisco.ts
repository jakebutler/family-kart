import * as T from 'three'
import type { Bag } from '../../packages/view/gp/mesh'
import * as beasts from '../../packages/view/gp/themes/francisco/beasts'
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

/** Stands a jointed model on the turntable, with one of its joints hidden. */
const still =
  (make: (far: boolean) => T.Group, pose?: (root: T.Group) => void) =>
  (b: Bag, far: boolean) => {
    const root = make(far)
    pose?.(root)
    // Models look along -z; the turntable shows +z first.
    root.rotation.y = Math.PI
    root.updateMatrixWorld(true)
    const v = new T.Vector3()
    const c = new T.Color()
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const g = o.geometry as T.BufferGeometry
      const { position, color } = g.attributes
      const index = g.index!
      const n = b.pos.length / 3
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld)
        c.fromBufferAttribute(color as T.BufferAttribute, i)
        b.vert(v.x, v.y, v.z, c)
      }
      for (let i = 0; i < index.count; i += 3)
        b.tri(n + index.getX(i), n + index.getX(i + 1), n + index.getX(i + 2))
    })
  }
const only = (keep: string, rest: string[]) => (root: T.Group) => {
  for (const name of rest)
    root.getObjectByName(name)!.scale.setScalar(name === keep ? 1 : 0)
}
const KINDS = ['kind0', 'kind1', 'kind2']

export const PROPS: Props = {
  sushi0: still(beasts.sushi, only('kind0', KINDS)),
  sushi1: still(beasts.sushi, only('kind1', KINDS)),
  cablecar: still(beasts.cableCar),
  mochi: still(beasts.riceCake, (o) => {
    o.getObjectByName('ball')!.position.y = 2
    o.getObjectByName('orange')!.position.y = 3.7
  }),
  daruma: still(beasts.daruma, (o) => {
    o.getObjectByName('ball')!.position.y = 1.2
  }),
  pigeons: still(beasts.pigeons),
  gulls: still(beasts.gulls),
  koi: still(beasts.koi),
  naruto: still(beasts.fishCake, (o) => {
    o.getObjectByName('disc')!.position.y = 1.5
    o.getObjectByName('disc')!.rotation.y = 1.2
  }),
  mikoshi: still(beasts.shrine),
  bounce: still(beasts.bounceDrum),
  awning: still(beasts.awning),
  dragon: still(beasts.dragon, (o) => {
    for (let i = 0; i < beasts.LINKS; i++) {
      const link = o.getObjectByName(`link${i}`)!
      link.position.set(Math.sin(i * 0.6) * 1.2, 1.4, i * beasts.LINK - 10)
      link.children[1].scale.setScalar(0)
    }
  }),
  drummer: still(beasts.drummers([{ x: 0, y: 0, z: 0, yaw: 0, k: 1 }])),
  crane: still(beasts.cranes(1)),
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
  hydrangea: (b, far) => hydrangea(b, far, 1.2, 3, true),
}
