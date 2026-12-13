import * as T from 'three'
import { pose } from '../sim'
import { box } from './geometry'

// Bunting follows a sagging line beyond the retaining walls; keep the racing
// surface and the horizon visible from the inside and outside of each bend.
export function pennants(g: T.Group) {
  const colors = ['#ff3359', '#ffca32', '#22b298', '#ffffff']
  const verts: number[] = [],
    shades: number[] = []
  function triangle(a: T.Vector3, b: T.Vector3, c: T.Vector3, col: string) {
    verts.push(...a.toArray(), ...b.toArray(), ...c.toArray())
    const tint = new T.Color(col)
    for (let j = 0; j < 3; j++) shades.push(...tint.toArray())
  }
  for (const start of [-26, 0, 150, 176]) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const p = pose(start + i * 13, side * 7.34)
        box(g, '#395177', p.x, 2.075, p.z, 0.13, 4.15, 0.13)
        box(g, '#ffae21', p.x, 4.19, p.z, 0.24, 0.3, 0.24)
      }
      for (let j = 0; j < 2; j++) {
        const point = (u: number, dy = 0) => {
          const p = pose(start + (j + u) * 13, side * 7.34)
          return new T.Vector3(p.x, 4 - 0.78 * Math.sin(u * Math.PI) + dy, p.z)
        }
        for (let i = 0; i < 11; i++) {
          const u = i / 11,
            v = (i + 1) / 11
          triangle(point(u), point(v), point(v, 0.045), '#293956')
          triangle(point(u), point(u, 0.045), point(v, 0.045), '#293956')
          triangle(
            point(u + 0.009),
            point(v - 0.009),
            point((u + v) / 2, -0.86),
            colors[(i + j * 3) % 4],
          )
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  g.add(
    new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  )
}
