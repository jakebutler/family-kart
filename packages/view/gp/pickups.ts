import * as T from 'three'
import type { GpTrack } from '../../gp/types'
import { at } from '../../gp/track'
import type { GpAtPose } from '../../gp/track'
import { canvasTex, dummy, lambert } from './mesh'

const pose: GpAtPose = {
  x: 0,
  y: 0,
  z: 0,
  tx: 0,
  ty: 0,
  tz: -1,
  yaw: 0,
  pitch: 0,
  bank: 0,
  leftW: 8,
  rightW: 8,
  i: 0,
  level: 0,
}

function boxTex(fake: boolean) {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    if (fake) {
      g.addColorStop(0, '#6a4030')
      g.addColorStop(1, '#3a2418')
    } else {
      g.addColorStop(0, '#ff5a4a')
      g.addColorStop(0.25, '#ffd24a')
      g.addColorStop(0.5, '#4ad0ff')
      g.addColorStop(0.75, '#7dff6a')
      g.addColorStop(1, '#d070ff')
    }
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = fake ? '#c4a070' : '#fff8e0'
    ctx.font = 'bold 84px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('?', w / 2, 96)
  })
}

function padTex() {
  return canvasTex(
    128,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#ff9a14'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#ffd24a'
      ctx.fillRect(0, 0, 10, h)
      ctx.fillRect(w - 10, 0, 10, h)
      for (let i = 0; i < 4; i++) {
        const y = i * 64
        ctx.fillStyle = '#ffe56a'
        ctx.beginPath()
        ctx.moveTo(18, y + 50)
        ctx.lineTo(w / 2, y + 10)
        ctx.lineTo(w - 18, y + 50)
        ctx.lineTo(w - 34, y + 50)
        ctx.lineTo(w / 2, y + 26)
        ctx.lineTo(34, y + 50)
        ctx.closePath()
        ctx.fill()
      }
    },
    true,
  )
}

export function buildPickups(track: GpTrack) {
  const root = new T.Group()
  const nBox = 28
  const boxMesh = new T.InstancedMesh(
    new T.BoxGeometry(1.15, 1.15, 1.15),
    new T.MeshLambertMaterial({ map: boxTex(false), flatShading: true }),
    nBox,
  )
  boxMesh.frustumCulled = false
  root.add(boxMesh)

  const nCoin = track.coins.length
  const coinMesh = new T.InstancedMesh(
    new T.CylinderGeometry(0.38, 0.38, 0.1, 10),
    new T.MeshLambertMaterial({ color: '#f0c040', flatShading: true }),
    nCoin,
  )
  coinMesh.frustumCulled = false
  root.add(coinMesh)

  const pads = track.pads.length
  const padMap = padTex()
  const padMesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshLambertMaterial({
      map: padMap,
      color: '#ffffff',
      emissive: '#ff8a10',
      emissiveIntensity: 0.7,
      flatShading: true,
      side: T.DoubleSide,
    }),
    pads,
  )
  padMesh.frustumCulled = false
  root.add(padMesh)

  const rings = track.rings.length
  const ringMesh = new T.InstancedMesh(
    new T.TorusGeometry(1, 0.16, 6, 16),
    new T.MeshLambertMaterial({ color: '#ffe14a', flatShading: true }),
    rings,
  )
  ringMesh.frustumCulled = false
  root.add(ringMesh)

  return {
    root,
    hideNear(x: number, y: number, z: number, r = 4.2) {
      const m = new T.Matrix4()
      const p = new T.Vector3()
      const q = new T.Quaternion()
      const s = new T.Vector3()
      for (let i = 0; i < nBox; i++) {
        boxMesh.getMatrixAt(i, m)
        m.decompose(p, q, s)
        if (s.x > 0 && p.distanceTo(dummy.position.set(x, y, z)) < r) {
          dummy.scale.setScalar(0)
          dummy.rotation.set(0, 0, 0)
          dummy.updateMatrix()
          boxMesh.setMatrixAt(i, dummy.matrix)
        }
      }
      boxMesh.instanceMatrix.needsUpdate = true
    },
    update(t: number, boxes: { cool: number }[], coins: { cool: number }[]) {
      padMap.offset.y = (t * 0.85) % 1
      let bi = 0
      const rows = track.boxes
      const perPickup = boxes.length >= 28
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r]
        for (let lane = 0; lane < 4; lane++) {
          const cool = perPickup
            ? (boxes[r * 4 + lane]?.cool ?? 0)
            : (boxes[r]?.cool ?? 0)
          at(track, row.s, row.lanes[lane] ?? 0, pose)
          dummy.position.set(pose.x, pose.y + 1.15, pose.z)
          dummy.rotation.set(0.2, t * 1.6 + bi, 0.15)
          dummy.scale.setScalar(cool > 0 ? 0 : 1)
          dummy.updateMatrix()
          boxMesh.setMatrixAt(bi++, dummy.matrix)
        }
      }
      boxMesh.instanceMatrix.needsUpdate = true

      for (let i = 0; i < nCoin; i++) {
        const c = track.coins[i]
        const cool = coins[i]?.cool ?? 0
        at(track, c.s, c.lateral, pose)
        const air = c.s >= 414 && c.s <= 430
        dummy.position.set(pose.x, pose.y + (air ? 2.4 : 0.85), pose.z)
        dummy.rotation.set(Math.PI / 2, t * 3 + i, 0)
        dummy.scale.setScalar(cool > 0 ? 0 : 1)
        dummy.updateMatrix()
        coinMesh.setMatrixAt(i, dummy.matrix)
      }
      coinMesh.instanceMatrix.needsUpdate = true

      for (let i = 0; i < pads; i++) {
        const p = track.pads[i]
        at(track, p.s, p.lateral, pose)
        dummy.position.set(pose.x, pose.y + 0.13, pose.z)
        dummy.rotation.set(
          -Math.PI / 2 + pose.pitch,
          -pose.yaw,
          pose.bank,
          'YXZ',
        )
        dummy.scale.set(p.halfW * 2.2, p.halfL * 2.2, 1)
        dummy.updateMatrix()
        padMesh.setMatrixAt(i, dummy.matrix)
      }
      padMesh.instanceMatrix.needsUpdate = true

      for (let i = 0; i < rings; i++) {
        const r = track.rings[i]
        at(track, r.s, r.lateral, pose)
        dummy.position.set(pose.x, r.y, pose.z)
        dummy.rotation.set(0, -pose.yaw, t * 0.8, 'YXZ')
        dummy.scale.setScalar(r.radius)
        dummy.updateMatrix()
        ringMesh.setMatrixAt(i, dummy.matrix)
      }
      ringMesh.instanceMatrix.needsUpdate = true
    },
  }
}

void lambert
