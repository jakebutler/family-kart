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
        5,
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

function hillGeo() {
  return merge([
    coneGeo(3.4, 6.2, 5, '#1a4a34', 0, 3.1, 0),
    coneGeo(2.6, 4.8, 5, '#245838', 1.6, 2.4, 0.6),
    coneGeo(2.2, 4.2, 5, '#163e2c', -1.4, 2.1, -0.5),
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

function blocked(x: number, z: number) {
  if (x > -28 && x < 22 && z > 304 && z < 334) return true
  return false
}

function nearLandmark(track: GpTrack, x: number, z: number) {
  const spots = [
    [22, -24, 16],
    [28, 24, 16],
    [48, 16.4, 12],
    [168, 22, 20],
    [618, -22, 16],
    [970, 18, 14],
    [10, -16.8, 12],
    [10, 16.8, 12],
  ] as const
  for (const [s, lat, r] of spots) {
    const p = track.samples[Math.min(track.samples.length - 1, (s / 2) | 0)]
    const lx = p.x - p.nx * lat
    const lz = p.z - p.nz * lat
    const dx = lx - x
    const dz = lz - z
    if (dx * dx + dz * dz < r * r) return true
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
  while (n < count && tries < count * 22) {
    tries++
    const x = far
      ? -240 + hash(seed + tries * 1.7) * 460
      : -160 + hash(seed + tries * 1.7) * 320
    const z = far
      ? -220 + hash(seed + tries * 2.3) * 620
      : -180 + hash(seed + tries * 2.3) * 540
    if (nearRoad(track, x, z, far ? 26 : 16)) continue
    if (!far && (x < -110 || x > 140 || z < -170 || z > 340)) continue
    if (blocked(x, z) || nearLandmark(track, x, z)) continue
    const y = groundY(track, x, z)
    if (y < -4.8) continue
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

function alongTrack(
  track: GpTrack,
  count: number,
  geo: T.BufferGeometry,
  seed: number,
  lat0: number,
  lat1: number,
  scale0: number,
  scale1: number,
) {
  const mesh = new T.InstancedMesh(geo, lambert, count)
  mesh.frustumCulled = true
  const samples = track.samples
  let n = 0
  let i = 0
  while (n < count && i < count * 8) {
    i++
    const p = samples[(hash(seed + i * 1.9) * samples.length) | 0]
    if (p.s > 668 && p.s < 760) continue
    if (p.s >= 418 && p.s <= 434) continue
    if (p.s >= 800 && p.s <= 904) continue
    const side = hash(seed + i * 2.7) > 0.5 ? 1 : -1
    const w = side < 0 ? p.leftW : p.rightW
    const sh = side < 0 ? p.leftShoulder : p.rightShoulder
    const lat = side * (w + sh + lat0 + hash(seed + i * 3.3) * (lat1 - lat0))
    const x = p.x - p.nx * lat
    const z = p.z - p.nz * lat
    if (blocked(x, z) || nearLandmark(track, x, z)) continue
    const y = groundY(track, x, z)
    if (p.y - y > 6) continue
    dummy.position.set(x, y, z)
    dummy.rotation.set(0, hash(i * 4.4) * Math.PI * 2, 0)
    dummy.scale.setScalar(scale0 + hash(i * 5.1) * (scale1 - scale0))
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
  root.add(alongTrack(track, caps.treeLine, firGeo(0), 3, 7, 16, 0.9, 1.4))
  root.add(
    alongTrack(track, (caps.treeLine / 2) | 0, firGeo(1), 7, 10, 20, 0.85, 1.3),
  )
  root.add(scatter(track, caps.firs, firGeo(0), 11, 0.85, 1.4, false))
  root.add(scatter(track, (caps.firs / 2) | 0, firGeo(1), 29, 0.8, 1.3, false))
  root.add(
    scatter(track, (caps.firs / 3) | 0, firGeo(2), 47, 0.75, 1.25, false),
  )
  root.add(scatter(track, caps.maples, mapleGeo(), 61, 0.8, 1.25, false))
  root.add(scatter(track, caps.ferns, fernGeo(), 83, 0.8, 1.45, false))
  root.add(
    alongTrack(track, (caps.ferns / 2) | 0, fernGeo(), 91, 3.2, 8, 0.9, 1.5),
  )
  root.add(scatter(track, caps.rocks, rockGeo(), 97, 0.7, 1.5, false))
  root.add(scatter(track, caps.impostor, impostorGeo(), 113, 1.15, 1.9, true))
  root.add(scatter(track, caps.hillside, hillGeo(), 131, 1.2, 2.1, true))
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
