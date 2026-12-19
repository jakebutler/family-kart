import * as T from 'three'
import type { GpTrack } from '../../gp/types'
import type { GpCaps } from './quality'
import { groundY } from './course'
import { coneGeo, cylGeo, dummy, hash, lambert, merge, boxGeo } from './mesh'

function firGeo(variant: number) {
  const shades = [
    ['#134340', '#145740', '#10734b', '#19874c'],
    ['#0c4646', '#0e6156', '#0a7362', '#288660'],
    ['#2c5836', '#437236', '#548132', '#7b9c32'],
  ][variant]
  const parts = [cylGeo(0.22, 0.38, 3.4, 6, '#6a3a24', 0, 1.7, 0)]
  for (let i = 0; i < 4; i++)
    parts.push(
      coneGeo(
        2.5 - i * 0.38,
        3.4 - i * 0.2,
        7,
        shades[i],
        0,
        2.4 + i * 1.55,
        0,
      ),
    )
  return merge(parts)
}

function mapleGeo() {
  return merge([
    cylGeo(0.16, 0.28, 3.2, 6, '#6a4030', 0, 1.6, 0),
    coneGeo(2.4, 2.2, 6, '#c45a28', 0, 3.6, 0),
    coneGeo(1.8, 1.8, 6, '#e07830', 0, 4.6, 0),
    boxGeo(1.4, 0.8, 1.4, '#d4a030', 0.6, 3.4, 0.2),
  ])
}

function fernGeo() {
  return merge([
    coneGeo(0.18, 0.9, 5, '#3f8a38', 0, 0.45, 0),
    coneGeo(0.14, 0.7, 5, '#5aaa40', 0.22, 0.4, 0.1),
    coneGeo(0.14, 0.7, 5, '#2f6c30', -0.2, 0.38, -0.08),
  ])
}

function rockGeo() {
  const g = new T.DodecahedronGeometry(1)
  g.scale(1.3, 0.8, 1.1)
  const n = g.getAttribute('position').count
  const v = new Float32Array(n * 3)
  const c = new T.Color('#6a6468')
  const moss = new T.Color('#4f7a38')
  const p = g.getAttribute('position')
  for (let i = 0; i < n; i++) (p.getY(i) > 0.2 ? moss : c).toArray(v, i * 3)
  g.setAttribute('color', new T.BufferAttribute(v, 3))
  g.deleteAttribute('uv')
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
  return g
}

function impostorGeo() {
  return merge([
    cylGeo(0.18, 0.28, 2.6, 5, '#5a3420', 0, 1.3, 0),
    coneGeo(2.2, 5.4, 5, '#1a5a40', 0, 4.2, 0),
  ])
}

function nearRoad(track: GpTrack, x: number, z: number, pad: number) {
  const samples = track.samples
  for (let i = 0; i < samples.length; i += 2) {
    const s = samples[i]
    const dx = s.x - x
    const dz = s.z - z
    const lim = s.leftW + s.rightW + s.leftShoulder + s.rightShoulder + pad
    if (dx * dx + dz * dz < lim * lim) return true
  }
  return false
}

function scatter(
  track: GpTrack,
  count: number,
  geo: T.BufferGeometry,
  seed: number,
  scale0: number,
  scale1: number,
  far: boolean,
) {
  const mesh = new T.InstancedMesh(geo, lambert, count)
  mesh.frustumCulled = true
  let n = 0
  let tries = 0
  while (n < count && tries < count * 18) {
    tries++
    const x = -150 + hash(seed + tries * 1.7) * 280
    const z = -180 + hash(seed + tries * 2.3) * 520
    if (nearRoad(track, x, z, far ? 22 : 20)) continue
    if (!far && (x < -90 || x > 120 || z < -160 || z > 320)) continue
    if (x > -28 && x < 22 && z > 304 && z < 334) continue
    const y = groundY(track, x, z)
    dummy.position.set(x, y, z)
    dummy.rotation.set(0, hash(tries * 4.1) * Math.PI * 2, 0)
    const sc = scale0 + hash(tries * 5.5) * (scale1 - scale0)
    dummy.scale.setScalar(sc)
    dummy.updateMatrix()
    mesh.setMatrixAt(n++, dummy.matrix)
  }
  mesh.count = n
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
  return mesh
}

export function buildFlora(track: GpTrack, caps: GpCaps) {
  const root = new T.Group()
  root.add(scatter(track, caps.firs, firGeo(0), 11, 0.85, 1.35, false))
  root.add(scatter(track, (caps.firs / 3) | 0, firGeo(1), 29, 0.8, 1.25, false))
  root.add(scatter(track, (caps.firs / 4) | 0, firGeo(2), 47, 0.75, 1.2, false))
  root.add(scatter(track, caps.maples, mapleGeo(), 61, 0.8, 1.2, false))
  root.add(scatter(track, caps.ferns, fernGeo(), 83, 0.8, 1.4, false))
  root.add(scatter(track, caps.rocks, rockGeo(), 97, 0.7, 1.6, false))
  root.add(scatter(track, caps.impostor, impostorGeo(), 113, 1.1, 1.8, true))
  const si = new T.Group()
  const a = new T.Mesh(coneGeo(52, 68, 7, '#2e3e56', 0, 34, 0), lambert)
  const b = new T.Mesh(coneGeo(36, 50, 6, '#3a4c64', 42, 25, 10), lambert)
  const snowA = new T.Mesh(coneGeo(16, 18, 6, '#f2f7fa', 0, 60, 0), lambert)
  const snowB = new T.Mesh(coneGeo(11, 13, 6, '#e8f0f4', 42, 44, 10), lambert)
  si.add(a, b, snowA, snowB)
  si.position.set(-56, -22, 448)
  root.add(si)
  return root
}
