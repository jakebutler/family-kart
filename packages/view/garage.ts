import * as T from 'three'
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
const ball = new T.SphereGeometry(1, 12, 8)
const dot = new T.SphereGeometry(1, 8, 5)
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
  const m = part(g, c, w > 0.29 ? ball : dot, x, y, z)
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
  return part(g, c, new RoundedBoxGeometry(w, h, d, 1, r), x, y, z)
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
  const m = part(g, c, new T.CylinderGeometry(r, r, len, n), x, y, z)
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
