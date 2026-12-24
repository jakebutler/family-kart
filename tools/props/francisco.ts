import * as T from 'three'
import type { Bag } from '../../packages/view/gp/mesh'
import {
  freighter,
  junks,
  painters,
} from '../../packages/view/gp/themes/francisco/bay'
import * as beasts from '../../packages/view/gp/themes/francisco/beasts'
import {
  bow,
  bulb,
  swag,
  wreath,
} from '../../packages/view/gp/themes/francisco/fir'
import {
  bamboo,
  cherry,
  hydrangea,
  pine,
} from '../../packages/view/gp/themes/francisco/flora'
import { shop, victorian } from '../../packages/view/gp/themes/francisco/houses'
import {
  drum,
  person,
  platform,
  toro,
  torii,
} from '../../packages/view/gp/themes/francisco/festival'
import {
  bus,
  robot,
  shoji,
  traffic,
  whisk,
} from '../../packages/view/gp/themes/francisco/machines'
import {
  foghorn,
  peacePagoda,
  streamer,
} from '../../packages/view/gp/themes/francisco/sights'
import { yatai } from '../../packages/view/gp/themes/francisco/stalls'
import { cableCar } from '../../packages/view/gp/themes/francisco/tram'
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

/** What is made of clay has a turntable of its own: tools/cast-shoot.mjs. */
const crate = (look: string) => (b: Bag) => {
  const door = look.startsWith('door')
  const made = shoji({
    id: 0,
    s: 0,
    lateral: 0,
    look,
    r: door ? 1.66 : 0.86,
    tall: door ? 5.4 : 1.8,
  })!
  const n = b.corners
  const c = new T.Color()
  for (let i = 0; i < made.corners; i++)
    b.vert(
      made.pos.raw[i * 3],
      made.pos.raw[i * 3 + 1],
      made.pos.raw[i * 3 + 2],
      c.fromArray(made.col.raw, i * 3),
    )
  for (let i = 0; i < made.idx.length; i += 3)
    b.tri(n + made.idx.raw[i], n + made.idx.raw[i + 1], n + made.idx.raw[i + 2])
}

export const PROPS: Props = {
  cablecar: still(cableCar),
  robot: still(robot),
  whisk: still(whisk),
  bus: still(bus),
  car: still(traffic(3)),
  sedan: still(traffic(0)),
  beetle: still(traffic(1)),
  van: still(traffic(2)),
  pickup: still(traffic(4)),
  freighter: still(freighter),
  junk: still(junks(1)),
  painters: still(painters(2), (o) => {
    o.getObjectByName('painter1')!.position.x = 1.6
  }),
  guests: (b) => {
    for (let i = 0; i < 6; i++)
      person(b, (i % 3) * 1.1, 0, -(i > 2 ? 1.4 : 0), i, undefined, i % 2)
  },
  mikoshi: still(beasts.shrine),
  bounce: still(beasts.bounceDrum),
  awning: still(beasts.awning),
  drummer: still(beasts.drummers([{ x: 0, y: 0, z: 0, yaw: 0, k: 1 }])),
  crane: still(beasts.cranes(1)),
  torii: (b, far) => torii(b, far, 12, 15),
  drum: (b, far) => drum(b, far, 0, 2, 0, 1.4),
  platform: (b, far) => platform(b, far),
  yatai0: (b, far) => yatai(b, far, 0),
  yatai1: (b, far) => yatai(b, far, 1),
  yatai2: (b, far) => yatai(b, far, 2),
  yatai3: (b, far) => yatai(b, far, 3),
  yatai4: (b, far) => yatai(b, far, 4),
  yatai5: (b, far) => yatai(b, far, 5),
  peace: peacePagoda,
  horn: foghorn,
  carp: (b, far) => streamer(b, far, [0, 0, 0], 5, '#e2472d'),
  toro: (b, far) => toro(b, far),
  barrel: crate('barrel'),
  parcel: crate('parcel'),
  door1: crate('door486'),
  door4: crate('door661'),
  door5: crate('door723'),
  wreath: (b) => wreath(b, 0, 1.6, 0, 1),
  bow: (b, far) => bow(b, 0, 1.2, 0, 1, far ? 1 : 0),
  garland: (b) => {
    swag(b, [
      [-2, 2, 0],
      [-1, 1.5, 0],
      [0, 1.3, 0],
      [1, 1.5, 0],
      [2, 2, 0],
    ])
    bulb(b, [0, 0.5, 0], 0.4, '#ffc83a')
  },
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
