import * as T from 'three'
import { box } from './geometry'
import { pose } from '../sim'

const cypress = new T.CylinderGeometry(0.12, 0.5, 0.47, 7, 1, true)
const snowTier = new T.CylinderGeometry(0.09, 0.477, 0.336, 7, 1, true)
const top = new T.ConeGeometry(0.446, 0.55, 7, 1, true)
const shade = new T.CircleGeometry(1, 9)
const palette = new Map<string, T.Material>()
function piece(
  g: T.Group,
  geo: T.BufferGeometry,
  color: string,
  x: number,
  y: number,
  z: number,
  size: number,
) {
  if (!palette.has(color))
    palette.set(color, new T.MeshLambertMaterial({ color }))
  const m = new T.Mesh(geo, palette.get(color))
  m.position.set(x, y, z)
  m.scale.setScalar(size)
  g.add(m)
  return m
}

export function pine(g: T.Group, x: number, z: number, h: number, j: number) {
  const stem = box(g, '#503958', x, 0.13 * h, z, 0.09 * h, 0.28 * h, 0.09 * h)
  stem.rotation.y = j
  const shadow = piece(
    g,
    shade,
    '#7eacd7',
    x + h * 0.064,
    0.001,
    z + h * 0.04,
    h * 0.287,
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.scale.x *= 1.38
  for (let layer = 0; layer < 3; layer++) {
    const size = h * (0.65 - layer * 0.119)
    const y = h * (0.296 + layer * 0.216)
    const tier = piece(
      g,
      cypress,
      ['#095375', '#007f82', '#03a28e'][layer],
      x,
      y,
      z,
      size,
    )
    tier.rotation.y = j
    const snow = piece(
      g,
      layer === 2 ? top : snowTier,
      '#e7fbff',
      x,
      y + size * (layer === 2 ? 0.178 : 0.098),
      z,
      size,
    )
    snow.rotation.y = j
    snow.rotation.z = 0.044 * Math.sin(j)
    snow.scale.y *= 1.11
  }
}
export function forest(g: T.Group) {
  for (let i = 0; i < 81; i++) {
    const p = pose((i * 320) / 81, -11.55 - 8 * Math.sin(i * 16) ** 2)
    pine(g, p.x, p.z, 3 + 5 * Math.cos(4 * i) ** 2, i)
  }
  for (let i = 0; i < 26; i++)
    pine(g, 11 * Math.sin(i * 2), i * 3.62 - 44, 3.6 + (i % 4), i)
}
