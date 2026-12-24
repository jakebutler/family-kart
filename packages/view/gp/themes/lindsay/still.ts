// Meshes whose shader does all the moving: water, light and fire.
import * as T from 'three'
import type { Actor } from '../../cast'

/** Adds light to the picture and leaves alone what the ground mirrors. */
export const SHINE = {
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
  blendSrcAlpha: T.ZeroFactor,
  blendDstAlpha: T.OneFactor,
  side: T.DoubleSide,
  forceSinglePass: true,
} as const

/** Lets such a mesh play the part of an actor's `Rig`. */
export function still(
  mesh: T.Mesh,
  at: { x: number; y: number; z: number },
  radius: number,
): Actor {
  mesh.renderOrder = 2
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  const root = new T.Group()
  root.position.set(at.x, at.y, at.z)
  const rig = {
    root,
    meshes: [mesh],
    addTo: (o: T.Object3D) => void o.add(mesh),
    pose() {},
    show: (level: number) => void (mesh.visible = level >= 0),
  }
  return {
    rig: rig as unknown as Actor['rig'],
    at: root.position.clone(),
    radius,
    live: true,
  }
}
