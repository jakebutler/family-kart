import * as T from 'three'
import type { GpKart, GpProjectile } from '../../gp/types'
import type { GpCaps } from './quality'
import { dummy, hash } from './mesh'
import { sparkColor } from './karts'

export function buildFx(caps: GpCaps) {
  const root = new T.Group()
  const sparks = new T.InstancedMesh(
    new T.SphereGeometry(0.08, 5, 4),
    new T.MeshBasicMaterial({ color: '#ffffff', vertexColors: false }),
    caps.sparks,
  )
  sparks.frustumCulled = false
  sparks.instanceColor = new T.InstancedBufferAttribute(
    new Float32Array(caps.sparks * 3),
    3,
  )
  root.add(sparks)

  const skids = new T.InstancedMesh(
    new T.PlaneGeometry(0.28, 0.7),
    new T.MeshBasicMaterial({
      color: '#1a1a22',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
    caps.skids,
  )
  skids.frustumCulled = false
  root.add(skids)

  const flames = new T.InstancedMesh(
    new T.ConeGeometry(0.16, 0.7, 5),
    new T.MeshBasicMaterial({ color: '#ff9a2a' }),
    16,
  )
  flames.frustumCulled = false
  root.add(flames)

  const wind = new T.InstancedMesh(
    new T.PlaneGeometry(0.08, 1.6),
    new T.MeshBasicMaterial({
      color: '#e8f8ff',
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    24,
  )
  wind.frustumCulled = false
  root.add(wind)

  const rain = new T.InstancedMesh(
    new T.BoxGeometry(0.03, 0.7, 0.03),
    new T.MeshBasicMaterial({
      color: '#c8d8e0',
      transparent: true,
      opacity: 0.45,
    }),
    caps.rain,
  )
  rain.frustumCulled = false
  root.add(rain)

  const projN = 40
  const shells = new T.InstancedMesh(
    new T.SphereGeometry(0.38, 8, 6),
    new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }),
    projN,
  )
  shells.frustumCulled = false
  shells.instanceColor = new T.InstancedBufferAttribute(
    new Float32Array(projN * 3),
    3,
  )
  root.add(shells)

  const rainPos = new Float32Array(caps.rain * 3)
  for (let i = 0; i < caps.rain; i++) {
    rainPos[i * 3] = (hash(i * 1.7) - 0.5) * 40
    rainPos[i * 3 + 1] = hash(i * 2.3) * 16
    rainPos[i * 3 + 2] = (hash(i * 3.1) - 0.5) * 40
  }

  let skidN = 0
  const skidLife = new Float32Array(caps.skids)
  const color = new T.Color()

  return {
    root,
    update(
      karts: GpKart[],
      projectiles: GpProjectile[],
      t: number,
      lap: number,
      camX: number,
      camY: number,
      camZ: number,
    ) {
      let si = 0
      let fi = 0
      let wi = 0
      for (let k = 0; k < karts.length; k++) {
        const kart = karts[k]
        const v = Math.hypot(kart.vx, kart.vz)
        if (kart.driftOn && kart.driftTier > 0 && si < caps.sparks - 2) {
          color.set(sparkColor(kart.driftTier))
          for (const side of [-1, 1]) {
            dummy.position.set(
              kart.x -
                Math.sin(kart.yaw) * 0.9 +
                Math.cos(kart.yaw) * side * 0.55,
              kart.y + 0.18,
              kart.z +
                Math.cos(kart.yaw) * 0.9 +
                Math.sin(kart.yaw) * side * 0.55,
            )
            dummy.scale.setScalar(0.8 + kart.driftTier * 0.25)
            dummy.rotation.set(0, 0, 0)
            dummy.updateMatrix()
            sparks.setMatrixAt(si, dummy.matrix)
            sparks.setColorAt(si, color)
            si++
          }
        }
        if (kart.driftOn && v > 8 && skidN < caps.skids) {
          dummy.position.set(kart.x, kart.y + 0.04, kart.z)
          dummy.rotation.set(-Math.PI / 2, kart.yaw, 0)
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          skids.setMatrixAt(skidN, dummy.matrix)
          skidLife[skidN] = 1
          skidN = (skidN + 1) % caps.skids
        }
        if ((kart.boostTicks > 0 || kart.starTicks > 0) && fi < 16) {
          dummy.position.set(
            kart.x - Math.sin(kart.yaw) * 1.3,
            kart.y + 0.45,
            kart.z + Math.cos(kart.yaw) * 1.3,
          )
          dummy.rotation.set(Math.PI / 2, kart.yaw, 0)
          dummy.scale.setScalar(0.8 + 0.3 * Math.sin(t * 24))
          dummy.updateMatrix()
          flames.setMatrixAt(fi++, dummy.matrix)
        }
        if (kart.slipTicks > 20 && wi < 24) {
          dummy.position.set(
            kart.x + Math.cos(kart.yaw) * 0.8,
            kart.y + 0.8,
            kart.z + Math.sin(kart.yaw) * 0.8,
          )
          dummy.rotation.set(0, kart.yaw, 0)
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          wind.setMatrixAt(wi++, dummy.matrix)
        }
      }
      dummy.scale.setScalar(0)
      dummy.updateMatrix()
      for (let i = si; i < caps.sparks; i++) sparks.setMatrixAt(i, dummy.matrix)
      for (let i = fi; i < 16; i++) flames.setMatrixAt(i, dummy.matrix)
      for (let i = wi; i < 24; i++) wind.setMatrixAt(i, dummy.matrix)
      sparks.instanceMatrix.needsUpdate = true
      if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true
      flames.instanceMatrix.needsUpdate = true
      wind.instanceMatrix.needsUpdate = true
      skids.instanceMatrix.needsUpdate = true

      let pi = 0
      for (let i = 0; i < projectiles.length && pi < projN; i++) {
        const p = projectiles[i]
        if (!p.live) continue
        dummy.position.set(p.x, p.y + 0.4, p.z)
        dummy.rotation.set(0, p.yaw, t * 6)
        dummy.scale.setScalar(
          p.kind === 'jay' ? 1.3 : p.kind === 'pie' ? 1.15 : 1,
        )
        dummy.updateMatrix()
        shells.setMatrixAt(pi, dummy.matrix)
        if (p.kind === 'bouncer') color.set('#3dcc4a')
        else if (p.kind === 'seeker') color.set('#e23b32')
        else if (p.kind === 'jay') color.set('#3a6ad8')
        else if (p.kind === 'peel') color.set('#f0d24a')
        else if (p.kind === 'fake') color.set('#6a4030')
        else if (p.kind === 'pie') color.set('#e050a0')
        else if (p.kind === 'horn') color.set('#f0d060')
        else if (p.kind === 'logRoll') color.set('#8a4e2c')
        else color.set('#d0d8e0')
        shells.setColorAt(pi, color)
        pi++
      }
      dummy.scale.setScalar(0)
      dummy.updateMatrix()
      for (let i = pi; i < projN; i++) shells.setMatrixAt(i, dummy.matrix)
      shells.instanceMatrix.needsUpdate = true
      if (shells.instanceColor) shells.instanceColor.needsUpdate = true

      const raining = lap >= 2
      rain.visible = raining
      if (raining) {
        for (let i = 0; i < caps.rain; i++) {
          const y = (((rainPos[i * 3 + 1] - t * 14) % 16) + 16) % 16
          dummy.position.set(
            camX + rainPos[i * 3],
            camY + y,
            camZ + rainPos[i * 3 + 2],
          )
          dummy.rotation.set(0.2, 0, 0)
          dummy.scale.setScalar(1)
          dummy.updateMatrix()
          rain.setMatrixAt(i, dummy.matrix)
        }
        rain.instanceMatrix.needsUpdate = true
      }
    },
  }
}
