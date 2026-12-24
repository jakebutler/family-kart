import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const boxShape = new T.BoxGeometry(1, 1, 1)
const paint = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
})
const palette = new Map<string, T.MeshLambertMaterial>()

/**
 * How finely karts and drivers are modelled. 0 is for the driver right before
 * the lens and for the picker, 1 for the next one along, 2 for a kart further
 * up the road, 3 for a phone and 4 for a rival in the distance.
 */
export type PartDetail = 0 | 1 | 2 | 3 | 4
let detail: PartDetail = 0
export const partDetail = () => detail
export function withDetail<R>(level: PartDetail, build: () => R) {
  const before = detail
  detail = level
  try {
    return build()
  } finally {
    detail = before
  }
}
const SMALLEST = [0, 0, 0, 0.05, 0.155]

export function box(
  g: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  if (!palette.has(c))
    palette.set(c, new T.MeshLambertMaterial({ color: c, flatShading: true }))
  const m = new T.Mesh(boxShape, palette.get(c))
  m.scale.set(w, h, d)
  m.position.set(x, y, z)
  g.add(m)
  return m
}

// Bake local transforms and color into one indexed buffer per rigid assembly.
// Leave decals and transparent shadows as separate children.
export function batch(g: T.Group) {
  g.updateWorldMatrix(true, true)
  const toLocal = g.matrixWorld.clone().invert()
  const pieces: T.BufferGeometry[] = []
  const remove: T.Mesh[] = []
  g.traverse((m) => {
    if (
      !(m instanceof T.Mesh) ||
      m.material.map ||
      m.material.transparent ||
      m.material.isMeshBasicMaterial
    )
      return
    const geo = m.geometry
      .clone()
      .applyMatrix4(new T.Matrix4().multiplyMatrices(toLocal, m.matrixWorld))
    if (detail) {
      geo.computeBoundingSphere()
      if (geo.boundingSphere!.radius < SMALLEST[detail]) {
        remove.push(m)
        return
      }
    }
    const attr = geo.getAttribute('position')
    const v = new Float32Array(attr.count * 3)
    for (let i = 0; i < attr.count; i++) m.material.color.toArray(v, i * 3)
    geo.setAttribute('color', new T.BufferAttribute(v, 3))
    geo.deleteAttribute('uv')
    if (!geo.index)
      geo.setIndex(Array.from({ length: attr.count }, (_, i) => i))
    pieces.push(geo)
    remove.push(m)
  })
  if (!pieces.length) return
  for (const m of remove) m.removeFromParent()
  g.add(new T.Mesh(mergeGeometries(pieces), paint))
}
