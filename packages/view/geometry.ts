import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const boxShape = new T.BoxGeometry(1, 1, 1)
const paint = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
})
const palette = new Map<string, T.MeshLambertMaterial>()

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
