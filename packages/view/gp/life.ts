import * as T from 'three'
import type { GpTrack } from '../../gp/types'
import { dummy, hash, poseAt, blankSample, merge, boxGeo } from './mesh'
import { box, batch } from '../geometry'

const scratch = blankSample()

function personGeo() {
  return merge([
    boxGeo(0.32, 0.7, 0.22, '#d8d0c4', 0, 0.55, 0),
    boxGeo(0.22, 0.22, 0.22, '#f0d8a0', 0, 1.02, 0),
    boxGeo(0.28, 0.24, 0.2, '#2a2a32', 0, 0.12, 0),
  ])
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

type Spot = { s: number; lat: number; n: number }

export function buildLife(track: GpTrack) {
  const root = new T.Group()
  const spots: Spot[] = [
    { s: 2, lat: -12.4, n: 10 },
    { s: 6, lat: 12.6, n: 10 },
    { s: 18, lat: -13.2, n: 6 },
    { s: 1128, lat: 12.8, n: 6 },
    { s: 628, lat: 16.5, n: 8 },
    { s: 642, lat: -15.2, n: 6 },
  ]
  let total = 0
  for (const s of spots) total += s.n
  const bodies = new T.InstancedMesh(
    personGeo(),
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    total,
  )
  bodies.frustumCulled = false
  const arms = new T.InstancedMesh(
    new T.BoxGeometry(0.1, 0.42, 0.1),
    new T.MeshLambertMaterial({ color: '#f0d8a0', flatShading: true }),
    total,
  )
  arms.frustumCulled = false
  const shirts = [
    '#c45a3a',
    '#3a6aaa',
    '#e8c040',
    '#3a8a48',
    '#d07090',
    '#f0f0e8',
  ]
  const shirtCol = new T.Color()
  const poses: { x: number; y: number; z: number; yaw: number }[] = []
  let i = 0
  for (const spot of spots) {
    for (let k = 0; k < spot.n; k++) {
      const lat = spot.lat + (hash(i * 3) - 0.5) * 1.6
      poseAt(track, spot.s + (k - spot.n / 2) * 1.15, lat, scratch)
      poses.push({
        x: scratch.x,
        y: scratch.y,
        z: scratch.z,
        yaw: scratch.yaw + (spot.lat > 0 ? -1.2 : 1.2),
      })
      dummy.position.set(scratch.x, scratch.y, scratch.z)
      dummy.rotation.set(0, -poses[i].yaw, 0, 'YXZ')
      dummy.scale.setScalar(1.28 + hash(i) * 0.18)
      dummy.updateMatrix()
      bodies.setMatrixAt(i, dummy.matrix)
      shirtCol.set(shirts[i % shirts.length])
      bodies.setColorAt(i, shirtCol)
      i++
    }
  }
  bodies.instanceMatrix.needsUpdate = true
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true
  root.add(bodies, arms)

  const eagles = [eagleMesh(), eagleMesh()]
  root.add(eagles[0], eagles[1])
  const drone = droneMesh()
  root.add(drone)

  return {
    root,
    update(t: number) {
      for (let n = 0; n < poses.length; n++) {
        const p = poses[n]
        const wave = Math.sin(t * 6 + n) * 0.7
        dummy.position.set(
          p.x + Math.cos(p.yaw) * 0.22,
          p.y + 0.95,
          p.z + Math.sin(p.yaw) * 0.22,
        )
        dummy.rotation.set(wave, -p.yaw, 0.4, 'YXZ')
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        arms.setMatrixAt(n, dummy.matrix)
      }
      arms.instanceMatrix.needsUpdate = true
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
