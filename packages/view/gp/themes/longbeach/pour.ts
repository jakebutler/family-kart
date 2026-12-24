import * as T from 'three'
import { MAT } from '../../../cast/mats'
import { withDetail } from '../../../geometry'
import { type Bag, KIND } from '../../mesh'

/** What each stuff of clay is in the scenery. */
const LIKE: Partial<Record<number, number>> = {
  [MAT.paint]: KIND.gloss,
  [MAT.metal]: KIND.chrome,
  [MAT.rubber]: KIND.rubber,
  [MAT.cloth]: KIND.fabric,
  [MAT.knit]: KIND.carpet,
  [MAT.leather]: KIND.gloss,
  [MAT.wood]: KIND.wood,
  [MAT.straw]: KIND.straw,
  [MAT.latex]: KIND.gloss,
  [MAT.skin]: KIND.gloss,
  [MAT.glass]: KIND.gloss,
}

const m = new T.Matrix4()
const v = new T.Vector3()
const c = new T.Color()
const m3 = new T.Matrix3()

/**
 * Pours a clay model, as it stands, into the scenery: parked cars, dummies in a
 * window. `size` and `at` place it within the bag's own frame.
 */
export function pour(
  bag: Bag,
  make: () => T.Object3D,
  far: boolean,
  {
    x = 0,
    y = 0,
    z = 0,
    turn = 0,
    size = 1,
    pose,
    metal,
    stuff = KIND.chrome,
  }: {
    x?: number
    y?: number
    z?: number
    turn?: number
    size?: number
    pose?: (o: T.Object3D) => void
    /** Cast in one piece: a statue. Its markings are only hinted at. */
    metal?: string
    /** What the statue is made of, if not of metal. */
    stuff?: number
  } = {},
) {
  const o = withDetail(far ? 4 : 2, make)
  pose?.(o)
  o.updateMatrixWorld(true)
  const place = new T.Matrix4()
    .makeRotationY(turn)
    .scale(new T.Vector3(size, size, size))
    .setPosition(x, y, z)
  const old = [bag.kind, bag.glow]
  o.traverse((node) => {
    if (!(node instanceof T.Mesh)) return
    const g = node.geometry as T.BufferGeometry
    const surf = g.getAttribute('surf')
    if (!surf) return
    m.multiplyMatrices(place, node.matrixWorld)
    m3.getNormalMatrix(m)
    const at = g.getAttribute('position')
    const nor = g.getAttribute('normal')
    const a = g.getAttribute('color')
    const base = bag.pos.length / 3
    const n = new T.Vector3()
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i).applyMatrix4(m)
      n.fromBufferAttribute(nor, i).applyMatrix3(m3).normalize()
      c.setRGB(a.getX(i), a.getY(i), a.getZ(i))
      const made = surf.getX(i)
      bag.kind = LIKE[made] ?? KIND.plain
      bag.glow = made === MAT.glow ? 0.9 : 0
      if (made === MAT.eye) c.set('#1a1210')
      if (metal) {
        const light = 0.62 + 0.5 * (c.r * 0.3 + c.g * 0.6 + c.b * 0.1)
        c.set(metal).multiplyScalar(light)
        bag.kind = stuff
        bag.glow = 0
      }
      bag.put(v.x, v.y, v.z, n.x, n.y, n.z, 0, c)
    }
    const idx = g.index!
    for (let i = 0; i < idx.count; i += 3)
      bag.both(
        base + idx.getX(i),
        base + idx.getX(i + 1),
        base + idx.getX(i + 2),
      )
    g.dispose()
  })
  ;[bag.kind, bag.glow] = old
}
