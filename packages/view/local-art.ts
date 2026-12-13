import * as T from 'three'
import { pose } from '../sim'
import { japantown } from './japantown'
import type { RaceRoute, Point } from '../routes'
import { part, group, sides, disc } from './garage'
import { batch, box } from './geometry'

type Lots = {
  space(p: Point, r: number): number
  reserve(p: Point, r: number): void
}
type Section = (s: number) => T.Group
const crown = new T.IcosahedronGeometry(1)
const fruit = new T.OctahedronGeometry(1)
const orange = '#ff7400',
  cedar = '#82442b',
  ivory = '#fff6d3',
  navy = '#172949'

function tree(style: number) {
  const g = new T.Group()
  box(g, cedar, 0, 1.22, 0, 0.48, 2.6, 0.4)
  const h = 3 + style * 0.22
  part(g, '#3e9325', crown, 0, h, 0).scale.set(2.36, 1.73, 2.44)
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4
    part(
      g,
      i % 2 ? '#82c11c' : '#5cb72c',
      crown,
      Math.cos(a) * 1.25,
      h + 0.65,
      Math.sin(a) * 1.25,
    ).scale.set(1.32, 1.16, 1.46)
  }
  part(g, '#98c92e', crown, 0, h + 1.33, 0).scale.set(1.56, 1.1, 1.62)
  for (let i = 0; i < 15; i++) {
    const a = 2 * Math.PI * (i * 0.4 + style / 11 + i / 15)
    const r = 2.14 + (i % 3 !== 0 ? 0.21 : 0)
    part(
      g,
      i % 2 ? orange : '#ff9500',
      fruit,
      r * Math.cos(a),
      h + (i % 3) * 0.68 - 0.51,
      r * Math.sin(a),
    ).scale.setScalar(0.28)
  }
  part(g, '#599337', crown, 0, 0.009, 0).scale.set(2.6, 0.052, 2.48)
  batch(g)
  return g.children.find((x) => x instanceof T.Mesh) as T.Mesh
}
function stall(g: T.Group) {
  box(g, cedar, 0, 0.69, 0, 4.6, 1.2, 1.61)
  for (const i of sides) box(g, ivory, i * 2, 1.84, 0, 0.16, 3.7, 0.18)
  for (let i = -4; i <= 4; i++) {
    const c = i % 2 ? '#fe4b23' : ivory
    box(g, c, 0.59 * i, 3.49, 0, 0.59, 0.16, 3.7).rotation.x = 0.22
    box(g, c, 0.59 * i, 2.91, 1.77, 0.59, 0.43, 0.13)
    for (let j = 0; j < 3; j++)
      part(
        g,
        j % 2 ? '#ffac16' : orange,
        fruit,
        0.46 * i,
        1.44 + 0.2 * (j % 2),
        0.42 * (j - 1),
      ).scale.setScalar(0.29)
  }
  box(g, '#005c43', 0, 0.78, 0.88, 4.7, 0.97, 0.13)
  for (let i = -2; i <= 2; i++) disc(g, orange, i * 0.8, 0.79, 0.99, 0.33, 0.1)
  part(g, orange, crown, 0, 4.36, 0).scale.setScalar(1.13)
  part(g, '#157339', fruit, 0.49, 5.37, 0).scale.set(0.72, 0.23, 0.27)
}
function rail(section: Section, lots: Lots, s: number) {
  const p = pose(s)
  const g = group(section(s), p.x, 0, p.z)
  g.rotation.y = -p.yaw
  // Flush rail inserts across the asphalt. The train stays outside the road.
  for (let i = -40; i <= 40; i++)
    box(
      g,
      Math.abs(i) < 7 ? '#805547' : '#664039',
      i,
      0.036,
      0,
      0.45,
      0.025,
      2.41,
    )
  for (const side of sides) {
    box(g, navy, 0, 0.057, 0.8 * side, 82, 0.035, 0.22)
    box(g, '#a8c6d7', 0, 0.087, 0.8 * side, 82, 0.032, 0.154)
    const x = 10.8 * side
    box(g, navy, x, 2.3, 3, 0.21, 4.6, 0.21)
    for (const a of sides) {
      box(g, ivory, x, 4.4, 3, 0.31, 2.4, 0.15).rotation.z = 0.97 * a
      disc(g, navy, x + 0.42 * a, 3, 3, 0.45, 0.27)
      disc(g, '#ff2438', x + 0.42 * a, 3, 3.18, 0.31, 0.12)
      box(g, navy, x + 0.42 * a, 3.35, 3.18, 0.8, 0.14, 0.59)
    }
    for (let j = 0; j < 6; j++)
      box(g, j % 2 ? '#ed3843' : ivory, x, 1 + j * 0.27, 3.01, 0.25, 0.27, 0.28)
    for (let off = 10; off < 40; off += 5)
      lots.reserve(pose(s, off * side), 3.2)
  }
  const cab = group(g, -17.6, 0, 0)
  box(cab, navy, 1, 0.93, 0, 10, 0.8, 3.45)
  box(cab, '#e93f36', 1, 2.08, 0, 9, 1.63, 3.16)
  box(cab, '#feb42b', 1, 1.55, 0, 9.4, 0.37, 3.25)
  box(cab, '#e93f36', -1, 3.49, 0, 3.42, 2.21, 3.2)
  box(cab, '#122d4e', -1, 4.61, 0, 4.13, 0.36, 3.74)
  for (const side of sides) {
    for (const x of [-1.8, -0.2])
      box(cab, '#8edcfa', x, 3.62, side * 1.63, 1.28, 1.12, 0.12)
    for (const x of [-2.2, -0.5, 2.4, 4.1]) {
      disc(cab, navy, x, 0.8, 1.62 * side, 0.77, 0.44)
      disc(cab, '#fbbe33', x, 0.8, 1.8 * side, 0.39, 0.17)
    }
  }
  box(cab, navy, 4, 3.5, 0, 0.87, 1.72, 0.94)
  box(cab, navy, 4, 4.36, 0, 1.41, 0.45, 1.47)
  for (let j = 0; j < 4; j++)
    part(cab, '#fffae9', crown, 4 - j, 5.21 + j * 0.95, 0).scale.setScalar(
      0.51 + 0.36 * j,
    )
}
export function localArt(route: RaceRoute, section: Section, lots: Lots) {
  japantown(route, section, lots)
  const grove = route.landmarks.find((l) => l.name === 'Orange Groves')
  for (const l of route.landmarks)
    if (l.name === 'Rail Crossing') rail(section, lots, l.s)
  if (!grove) return () => {}
  const stop =
    route.landmarks.find((l) => l.name === 'Citrus Bend')?.s ?? grove.s + 300
  const end = Math.min(route.length - 1, stop + 50)
  for (const [s, x] of [
    [grove.s + 22, -11],
    [stop - 12, 11],
  ]) {
    if (s < 0 || s >= route.length) continue
    const p = pose(s, x)
    if (lots.space(p, 3) < 3) continue
    const cart = group(section(s), p.x, 0, p.z)
    cart.rotation.y = -p.yaw - Math.sign(x) * 1.04
    stall(cart)
    lots.reserve(p, 3)
  }
  const trees = Array.from({ length: 3 }, (_, i) => tree(i))
  const blocks = new Map<number, T.Matrix4[]>()
  for (let i = 0, s = grove.s + 1; s < end; i++, s += 7.15) {
    for (const side of sides)
      for (let j = 0; j < 4; j++) {
        const p = pose(s, (10.65 + 6.4 * j) * side)
        if (lots.space(p, 2.67) < 2.67) continue
        lots.reserve(p, 2.67)
        const key = 3 * Math.floor(s / 96) + ((i + 2 * j) % 3)
        const m = new T.Matrix4().makeRotationY(i * 0.72 + side * j)
        m.setPosition(p.x, 0, p.z)
        if (!blocks.has(key)) blocks.set(key, [])
        blocks.get(key)!.push(m)
      }
  }
  // Use hardware instancing after the static district meshes are merged.
  return (root: T.Group) => {
    for (const [key, matrices] of blocks) {
      const t = trees[key % 3]
      const mesh = new T.InstancedMesh(t.geometry, t.material, matrices.length)
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.computeBoundingSphere()
      root.add(mesh)
    }
  }
}
