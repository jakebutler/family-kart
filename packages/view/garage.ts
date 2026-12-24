import * as T from 'three'
import { partDetail } from './geometry'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const dark = '#122044',
  white = '#fff5e6',
  gold = '#ffb01e',
  ice = '#b3dcff'
export const hues = ['#b01330', '#143ebf', '#cb5917', '#026663']
export const sides = [-1, 1]
const paint = new Map<string, T.MeshLambertMaterial>()
export function part(
  g: T.Group,
  c: string,
  geo: T.BufferGeometry,
  x: number,
  y: number,
  z: number,
) {
  if (!paint.has(c)) paint.set(c, new T.MeshLambertMaterial({ color: c }))
  const m = new T.Mesh(geo, paint.get(c))
  m.position.set(x, y, z)
  g.add(m)
  return m
}
export function group(g: T.Group, x: number, y: number, z: number) {
  const child = new T.Group()
  child.position.set(x, y, z)
  g.add(child)
  return child
}
// Spheres at each part detail: large, then small.
const balls = [
  [new T.SphereGeometry(1, 12, 8), new T.SphereGeometry(1, 8, 5)],
  [new T.SphereGeometry(1, 9, 6), new T.SphereGeometry(1, 6, 4)],
  [new T.SphereGeometry(1, 6, 3), new T.OctahedronGeometry(1)],
]
/** A box with its edges and corners cut, in 44 triangles. */
function chamfer(w: number, h: number, d: number, r: number) {
  const c = Math.min(r, w / 2.2, h / 2.2, d / 2.2)
  const size = [w / 2, h / 2, d / 2]
  const pos: number[] = []
  const idx: number[] = []
  // Each corner has one vertex on each of its three faces.
  const at = (corner: number, axis: number) => corner * 3 + axis
  for (let corner = 0; corner < 8; corner++)
    for (let axis = 0; axis < 3; axis++)
      for (let k = 0; k < 3; k++)
        pos.push(
          (corner & (1 << k) ? 1 : -1) * (size[k] - (k === axis ? 0 : c)),
        )
  const face = (a: number, b: number, e: number, out: number[]) => {
    // Wind every triangle away from the middle.
    const p = (i: number, k: number) => pos[i * 3 + k]
    const u = [0, 1, 2].map((k) => p(b, k) - p(a, k))
    const v = [0, 1, 2].map((k) => p(e, k) - p(a, k))
    const n =
      (u[1] * v[2] - u[2] * v[1]) * out[0] +
      (u[2] * v[0] - u[0] * v[2]) * out[1] +
      (u[0] * v[1] - u[1] * v[0]) * out[2]
    if (n > 0) idx.push(a, b, e)
    else idx.push(a, e, b)
  }
  const sign = (corner: number, k: number) => (corner & (1 << k) ? 1 : -1)
  for (let axis = 0; axis < 3; axis++) {
    const j = (axis + 1) % 3
    const k = (axis + 2) % 3
    for (const side of [0, 1 << axis]) {
      const q = [0, 1 << j, (1 << j) | (1 << k), 1 << k].map((c) => c | side)
      const out = [0, 0, 0]
      out[axis] = side ? 1 : -1
      face(at(q[0], axis), at(q[1], axis), at(q[2], axis), out)
      face(at(q[0], axis), at(q[2], axis), at(q[3], axis), out)
    }
    // The four edges that run along this axis.
    for (const e of [0, 1 << j, 1 << k, (1 << j) | (1 << k)]) {
      const far = e | (1 << axis)
      const out = [0, 0, 0]
      out[j] = sign(e, j)
      out[k] = sign(e, k)
      face(at(e, j), at(far, j), at(far, k), out)
      face(at(e, j), at(far, k), at(e, k), out)
    }
  }
  for (let corner = 0; corner < 8; corner++)
    face(
      at(corner, 0),
      at(corner, 1),
      at(corner, 2),
      [0, 1, 2].map((k) => sign(corner, k)),
    )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(pos, 3))
  geo.normalizeNormals()
  geo.setIndex(idx)
  return geo
}
export function oval(
  g: T.Group,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) {
  const m = part(
    g,
    c,
    balls[Math.max(0, partDetail() - 2)][w > 0.29 ? 0 : 1],
    x,
    y,
    z,
  )
  m.scale.set(w, h, d)
  return m
}
export function soft(
  g: T.Group,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.06,
) {
  const level = Math.max(0, partDetail() - 2)
  const geo = !level
    ? new RoundedBoxGeometry(w, h, d, 1, r)
    : level === 1
      ? chamfer(w, h, d, r)
      : new T.BoxGeometry(w, h, d)
  return part(g, c, geo, x, y, z)
}
export function disc(
  g: T.Group,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  len: number,
  n = 12,
  axle = false,
) {
  const sides = [n, Math.max(6, Math.ceil(n * 0.62)), 6][
    Math.max(0, partDetail() - 2)
  ]
  const m = part(g, c, new T.CylinderGeometry(r, r, len, sides), x, y, z)
  if (axle) m.rotation.z = Math.PI / 2
  else m.rotation.x = Math.PI / 2
  return m
}
export function plate(
  g: T.Group,
  c: string,
  x: number,
  y: number,
  z: number,
  xy: number[],
  depth = 0.05,
) {
  const shape = new T.Shape()
  for (let i = 0; i < xy.length; i += 2)
    shape[i ? 'lineTo' : 'moveTo'](xy[i], xy[i + 1])
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  geo.translate(0, 0, -depth / 2)
  return part(g, c, geo, x, y, z)
}
