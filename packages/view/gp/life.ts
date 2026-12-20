import * as T from 'three'
import type { GpTrack } from '../../gp/types'
import { box, batch } from '../geometry'
import { groundY } from './course'
import {
  dummy,
  hash,
  poseAt,
  blankSample,
  merge,
  boxGeo,
  coneGeo,
  cylGeo,
} from './mesh'

const scratch = blankSample()

const SKIN = ['#f3d2b0', '#e2b48a', '#c48a62', '#8d5a3c', '#f6e0c8']
const HAIR = ['#2a1c14', '#4a3020', '#1a1a1a', '#c4a060', '#6a3a28', '#d8d0c4']
const SHIRTS = [
  '#c45a3a',
  '#3a6aaa',
  '#e8c040',
  '#3a8a48',
  '#d07090',
  '#f0f0e8',
  '#e87830',
  '#5a3a8a',
]
const PANTS = ['#2a3040', '#3a4a38', '#4a3028', '#2a3a58']

type FanPose = {
  x: number
  y: number
  z: number
  yaw: number
  scale: number
  skin: number
  wave: number
  hold: number
}

function fanBody(skin: string, hair: string, pants: string, hat: number) {
  const parts = [
    boxGeo(0.13, 0.4, 0.15, pants, -0.09, 0.22, 0),
    boxGeo(0.13, 0.4, 0.15, pants, 0.09, 0.22, 0),
    boxGeo(0.14, 0.07, 0.2, '#1a1a1a', -0.09, 0.04, 0.03),
    boxGeo(0.14, 0.07, 0.2, '#1a1a1a', 0.09, 0.04, 0.03),
    boxGeo(0.34, 0.4, 0.2, '#d8c8b0', 0, 0.64, 0),
    boxGeo(0.24, 0.24, 0.24, skin, 0, 1.02, 0),
    boxGeo(0.08, 0.06, 0.04, '#2a2018', -0.06, 1.04, 0.12),
    boxGeo(0.08, 0.06, 0.04, '#2a2018', 0.06, 1.04, 0.12),
  ]
  if (hat === 1) {
    parts.push(cylGeo(0.16, 0.16, 0.1, 6, hair, 0, 1.16, 0))
    parts.push(cylGeo(0.22, 0.22, 0.03, 6, hair, 0, 1.1, 0.02))
  } else if (hat === 2) {
    parts.push(boxGeo(0.26, 0.12, 0.26, hair, 0, 1.16, 0))
  } else {
    parts.push(boxGeo(0.26, 0.1, 0.26, hair, 0, 1.16, -0.01))
    parts.push(boxGeo(0.08, 0.12, 0.1, hair, 0.1, 1.08, -0.08))
  }
  return merge(parts)
}

function eagleMesh() {
  const g = new T.Group()
  box(g, '#3a2a20', 0, 0, 0, 0.35, 0.22, 0.8)
  box(g, '#f0e8d0', 0, 0.04, 0.42, 0.22, 0.16, 0.22)
  box(g, '#5a4030', 1.05, 0.04, 0, 1.7, 0.06, 0.42)
  box(g, '#5a4030', -1.05, 0.04, 0, 1.7, 0.06, 0.42)
  batch(g)
  return g
}

function droneMesh() {
  const g = new T.Group()
  box(g, '#3a4868', 0, 0, 0, 0.55, 0.16, 0.55)
  box(g, '#72ecff', 0, 0.12, 0, 0.18, 0.08, 0.18)
  for (const x of [-0.38, 0.38])
    for (const z of [-0.38, 0.38])
      box(g, '#1a1a1a', x, 0.08, z, 0.26, 0.04, 0.08)
  batch(g)
  return g
}

function grandstand() {
  const g = new T.Group()
  const wood = '#8a5a34'
  const wood2 = '#6a4030'
  const roof = '#3d6a48'
  for (let row = 0; row < 4; row++) {
    const y = 0.28 + row * 0.42
    const z = -row * 0.72
    box(g, row % 2 ? wood : wood2, 0, y, z, 11.4, 0.12, 0.68)
    box(g, wood2, 0, y - 0.18, z - 0.28, 11.4, 0.28, 0.1)
  }
  for (const x of [-5.4, -1.8, 1.8, 5.4]) {
    box(g, wood2, x, 1.55, -1.15, 0.16, 3.1, 0.16)
    box(g, wood2, x, 0.7, 0.55, 0.16, 1.4, 0.16)
  }
  const roofL = box(g, roof, 0, 3.28, -0.7, 12.2, 0.12, 3.4)
  roofL.rotation.x = 0.18
  box(g, '#2f5a38', 0, 3.52, -2.15, 12.3, 0.1, 0.18)
  box(g, '#c45a28', 0, 2.55, 0.72, 11.6, 0.08, 0.08)
  for (let i = 0; i < 8; i++)
    box(
      g,
      i % 2 ? '#e23b32' : '#f6f0e4',
      -4.9 + i * 1.4,
      2.72,
      0.72,
      1.2,
      0.28,
      0.04,
    )
  box(g, '#5a4030', 0, 0.08, -0.4, 12.0, 0.16, 3.6)
  batch(g)
  return g
}

function fenceRun() {
  const g = new T.Group()
  for (let i = 0; i < 9; i++) {
    box(g, '#6a4030', -5.6 + i * 1.4, 0.55, 0, 0.1, 1.1, 0.1)
  }
  box(g, '#c4a070', 0, 0.95, 0, 11.4, 0.08, 0.06)
  box(g, '#c4a070', 0, 0.55, 0, 11.4, 0.08, 0.06)
  batch(g)
  return g
}

function placeStand(
  track: GpTrack,
  s: number,
  lat: number,
  stand: T.Group,
  fence: T.Group,
) {
  poseAt(track, s, lat, scratch)
  const gy = groundY(track, scratch.x, scratch.z)
  const y = Math.max(gy, scratch.y - 1.15)
  stand.position.set(scratch.x, y, scratch.z)
  box(stand, '#5e3928', 0, -0.95, -0.4, 11.9, 2, 3.5)
  stand.rotation.y = -scratch.yaw - (Math.sign(lat) * Math.PI) / 2
  poseAt(track, s, lat + (lat > 0 ? -2.4 : 2.4), scratch)
  fence.position.set(scratch.x, groundY(track, scratch.x, scratch.z), scratch.z)
  fence.rotation.y = stand.rotation.y
}

function groundFan(
  track: GpTrack,
  s: number,
  lat: number,
  out: { x: number; y: number; z: number; yaw: number },
) {
  poseAt(track, s, lat, scratch)
  const gy = groundY(track, scratch.x, scratch.z)
  if (scratch.y - gy > 2.8) return false
  out.x = scratch.x
  out.y = gy + 0.02
  out.z = scratch.z
  out.yaw = scratch.yaw + (lat > 0 ? -1.35 : 1.35)
  return true
}

export function buildLife(track: GpTrack) {
  const root = new T.Group()
  const poses: FanPose[] = []
  const standL = grandstand()
  const standR = grandstand()
  const fenceL = fenceRun()
  const fenceR = fenceRun()
  placeStand(track, 10, -16.8, standL, fenceL)
  placeStand(track, 10, 16.8, standR, fenceR)
  root.add(standL, standR, fenceL, fenceR)

  const overlook = new T.Group()
  box(overlook, '#8a5a34', 0, 0.18, 0, 8.4, 0.16, 3.2)
  box(overlook, '#6a4030', 0, 0.55, -1.45, 8.4, 0.7, 0.1)
  for (const x of [-3.8, 0, 3.8])
    box(overlook, '#6a4030', x, 0.28, 1.3, 0.14, 0.56, 0.14)
  batch(overlook)
  poseAt(track, 612, -14.6, scratch)
  const oy = groundY(track, scratch.x, scratch.z)
  overlook.position.set(scratch.x, Math.max(oy, scratch.y - 0.4), scratch.z)
  overlook.rotation.y = -scratch.yaw + Math.PI / 2
  // Extend the deck piers to the hillside, even on the downhill edge.
  for (const x of [-3.8, 0, 3.8])
    for (const z of [-1.3, 1.3]) {
      const foot = overlook.localToWorld(new T.Vector3(x, 0, z))
      const h = Math.max(0.25, foot.y - groundY(track, foot.x, foot.z) + 0.55)
      box(overlook, '#65412c', x, 0.15 - h / 2, z, 0.32, h, 0.32)
    }
  root.add(overlook)

  let n = 0
  for (const side of [-1, 1] as const) {
    const stand = side < 0 ? standL : standR
    const yaw = -stand.rotation.y
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 7; k++) {
        const kid = hash(n * 3) > 0.72
        const seat = stand.localToWorld(
          new T.Vector3((k - 3) * 1.35, 0.34 + row * 0.42, -row * 0.72),
        )
        const p: FanPose = {
          x: seat.x,
          y: seat.y,
          z: seat.z,
          yaw,
          scale: kid ? 0.72 + hash(n) * 0.08 : 0.98 + hash(n * 2) * 0.14,
          skin: (hash(n * 5) * SKIN.length) | 0,
          wave: hash(n * 7),
          hold: hash(n * 11),
        }
        poses.push(p)
        n++
      }
  }

  const groundSpots = [
    { s: 22, lat: -14.2, n: 5 },
    { s: 22, lat: 14.4, n: 5 },
    { s: 1128, lat: -13.6, n: 5 },
    { s: 1128, lat: 13.8, n: 5 },
    { s: 168, lat: 14.8, n: 4 },
  ]
  const hold = { x: 0, y: 0, z: 0, yaw: 0 }
  for (const spot of groundSpots)
    for (let k = 0; k < spot.n; k++) {
      if (
        !groundFan(
          track,
          spot.s + (k - spot.n / 2) * 1.2,
          spot.lat + (hash(n * 3) - 0.5) * 0.8,
          hold,
        )
      )
        continue
      const kid = hash(n * 4) > 0.7
      poses.push({
        x: hold.x,
        y: hold.y,
        z: hold.z,
        yaw: hold.yaw,
        scale: kid ? 0.7 + hash(n) * 0.08 : 0.96 + hash(n * 2) * 0.14,
        skin: (hash(n * 5) * SKIN.length) | 0,
        wave: hash(n * 7),
        hold: hash(n * 11),
      })
      n++
    }

  for (let k = 0; k < 6; k++) {
    const spot = overlook.localToWorld(new T.Vector3((k - 2.5) * 1.15, 0.26, 0))
    poses.push({
      x: spot.x,
      y: spot.y,
      z: spot.z,
      yaw: -overlook.rotation.y,
      scale: hash(n) > 0.7 ? 0.74 : 1.02,
      skin: (hash(n * 5) * SKIN.length) | 0,
      wave: hash(n * 7),
      hold: hash(n * 11),
    })
    n++
  }

  const total = poses.length
  const bodies: T.InstancedMesh[] = []
  for (let v = 0; v < 5; v++) {
    const mesh = new T.InstancedMesh(
      fanBody(SKIN[v], HAIR[v], PANTS[v % PANTS.length], v % 3),
      new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
      total,
    )
    mesh.frustumCulled = false
    mesh.count = 0
    bodies.push(mesh)
    root.add(mesh)
  }
  const shirts = new T.InstancedMesh(
    new T.BoxGeometry(0.36, 0.4, 0.22),
    new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }),
    total,
  )
  shirts.frustumCulled = false
  const arms = new T.InstancedMesh(
    merge([
      boxGeo(0.09, 0.36, 0.09, '#f0d0b0', 0, -0.16, 0),
      boxGeo(0.1, 0.1, 0.1, '#f0d0b0', 0, -0.36, 0),
    ]),
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    total * 2,
  )
  arms.frustumCulled = false
  const flags = new T.InstancedMesh(
    merge([
      cylGeo(0.025, 0.025, 0.7, 5, '#d8c49a', 0, 0.2, 0),
      boxGeo(0.42, 0.26, 0.03, '#e23b32', 0.22, 0.42, 0),
    ]),
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    total,
  )
  flags.frustumCulled = false
  const foam = new T.InstancedMesh(
    merge([
      boxGeo(0.08, 0.28, 0.08, '#f0d0b0', 0, 0.1, 0),
      coneGeo(0.1, 0.28, 5, '#ffe14a', 0, 0.36, 0),
    ]),
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    total,
  )
  foam.frustumCulled = false
  root.add(shirts, arms, flags, foam)

  const counts = [0, 0, 0, 0, 0]
  const shirtCol = new T.Color()
  for (let i = 0; i < total; i++) {
    const p = poses[i]
    const v = p.skin
    dummy.position.set(p.x, p.y, p.z)
    dummy.rotation.set(0, -p.yaw, 0, 'YXZ')
    dummy.scale.setScalar(p.scale)
    dummy.updateMatrix()
    bodies[v].setMatrixAt(counts[v]++, dummy.matrix)
    dummy.position.set(p.x, p.y + 0.64 * p.scale, p.z)
    dummy.updateMatrix()
    shirts.setMatrixAt(i, dummy.matrix)
    shirtCol.set(SHIRTS[i % SHIRTS.length])
    shirts.setColorAt(i, shirtCol)
  }
  for (let v = 0; v < 5; v++) {
    bodies[v].count = counts[v]
    bodies[v].instanceMatrix.needsUpdate = true
  }
  shirts.instanceMatrix.needsUpdate = true
  if (shirts.instanceColor) shirts.instanceColor.needsUpdate = true

  const eagles = [eagleMesh(), eagleMesh()]
  root.add(eagles[0], eagles[1])
  const drone = droneMesh()
  root.add(drone)

  return {
    root,
    update(t: number) {
      for (let i = 0; i < total; i++) {
        const p = poses[i]
        const wave = Math.sin(t * 5.4 + i * 0.7) * (0.35 + p.wave * 0.7)
        const sc = p.scale
        dummy.scale.setScalar(sc)
        dummy.position.set(
          p.x + Math.cos(p.yaw) * 0.2 * sc,
          p.y + 0.82 * sc,
          p.z + Math.sin(p.yaw) * 0.2 * sc,
        )
        dummy.rotation.set(wave, -p.yaw, 0.55, 'YXZ')
        dummy.updateMatrix()
        arms.setMatrixAt(i * 2, dummy.matrix)
        dummy.position.set(
          p.x - Math.cos(p.yaw) * 0.2 * sc,
          p.y + 0.82 * sc,
          p.z - Math.sin(p.yaw) * 0.2 * sc,
        )
        dummy.rotation.set(-wave * 0.45, -p.yaw, -0.35, 'YXZ')
        dummy.updateMatrix()
        arms.setMatrixAt(i * 2 + 1, dummy.matrix)

        dummy.scale.setScalar(p.hold > 0.62 ? sc : 0)
        dummy.position.set(
          p.x + Math.cos(p.yaw) * 0.28 * sc,
          p.y + 0.7 * sc,
          p.z + Math.sin(p.yaw) * 0.28 * sc,
        )
        dummy.rotation.set(0.1, -p.yaw, wave * 0.2, 'YXZ')
        dummy.updateMatrix()
        flags.setMatrixAt(i, dummy.matrix)

        dummy.scale.setScalar(p.hold < 0.28 ? sc : 0)
        dummy.position.set(
          p.x - Math.cos(p.yaw) * 0.26 * sc,
          p.y + 1.05 * sc,
          p.z - Math.sin(p.yaw) * 0.26 * sc,
        )
        dummy.rotation.set(wave * 0.3, -p.yaw, 0, 'YXZ')
        dummy.updateMatrix()
        foam.setMatrixAt(i, dummy.matrix)
      }
      arms.instanceMatrix.needsUpdate = true
      flags.instanceMatrix.needsUpdate = true
      foam.instanceMatrix.needsUpdate = true
      for (let e = 0; e < 2; e++) {
        const a = t * (0.35 + e * 0.08) + e * 2.2
        const cx = e ? -8 : 18
        const cz = e ? 300 : 40
        eagles[e].position.set(
          cx + Math.cos(a) * (22 + e * 8),
          18 + e * 4 + Math.sin(a * 2) * 1.2,
          cz + Math.sin(a) * (18 + e * 6),
        )
        eagles[e].rotation.y = -a
        eagles[e].rotation.z = Math.sin(a * 3) * 0.15
      }
      poseAt(track, 12, 0, scratch)
      drone.position.set(
        scratch.x + Math.sin(t * 0.7) * 6,
        scratch.y + 7.4 + Math.sin(t * 2) * 0.3,
        scratch.z - 8 + Math.cos(t * 0.7) * 4,
      )
      drone.rotation.y = t * 0.8
    },
  }
}
