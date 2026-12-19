import * as T from 'three'
import type { GpKart, GpTune } from '../../gp/types'

export type ChaseState = {
  yaw: number
  x: number
  y: number
  z: number
  fov: number
  dip: number
  shake: number
}

export function blankChase(): ChaseState {
  return { yaw: 0, x: 0, y: 0, z: 0, fov: 60, dip: 0, shake: 0 }
}

function wrapPi(a: number) {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

export function frameChase(
  cam: T.PerspectiveCamera,
  k: GpKart,
  tune: GpTune,
  state: ChaseState,
  dt: number,
  aspect: number,
  reduced: boolean,
  t: number,
) {
  const v = Math.hypot(k.vx, k.vz)
  const vmax = Math.max(8, k.stats.speed)
  const u = Math.min(1, v / vmax)
  const dist =
    tune.camDistBase +
    tune.camDistSpeed * u +
    (k.mode === 'glide' ? tune.camGlideDist : 0)
  const height = tune.camHeight + (k.mode === 'glide' ? tune.camGlideHeight : 0)
  const look = tune.camLookAhead
  const targetYaw = k.yaw + k.driftAngle * tune.camDriftLook
  const lag = reduced ? 1 : Math.min(1, dt / Math.max(0.04, tune.camYawLag))
  if (state.x === 0 && state.z === 0 && state.y === 0) {
    state.yaw = targetYaw
    state.x = k.x
    state.y = k.y
    state.z = k.z
  }
  state.yaw += wrapPi(targetYaw - state.yaw) * lag
  state.x += (k.x - state.x) * Math.min(1, dt * 10)
  state.y += (k.y - state.y) * Math.min(1, dt * 8)
  state.z += (k.z - state.z) * Math.min(1, dt * 10)
  if (k.groundedTicks === 1) state.dip = tune.camLandDip
  state.dip *= Math.max(0, 1 - dt * 8)
  if (!reduced && k.mode === 'spin') state.shake = tune.camShakeSec
  state.shake = Math.max(0, state.shake - dt)
  const shake = reduced ? 0 : state.shake * 0.04
  const fx = Math.sin(state.yaw)
  const fz = -Math.cos(state.yaw)
  let cx = state.x - fx * dist
  let cy = state.y + height - state.dip
  let cz = state.z - fz * dist
  if (k.inWater && !reduced) {
    cy += Math.sin(t * Math.PI * 2 * tune.camWaterHz) * 0.08
    cx += Math.sin(t * 3.1) * 0.04
  }
  cx += Math.sin(t * 40) * shake
  cy += Math.cos(t * 36) * shake
  cam.position.set(cx, cy, cz)
  cam.lookAt(state.x + fx * look, state.y + 1.1, state.z + fz * look)
  let fov = tune.camFovBase + tune.camFovSpeed * u
  if (k.boostTicks > 0) fov += tune.camFovBoost
  if (k.starTicks > 0) fov += tune.camFovStar
  if (k.inWater) fov += 3.6
  state.fov += (fov - state.fov) * Math.min(1, dt * 8)
  cam.fov = state.fov
  cam.aspect = aspect
  cam.near = 0.12
  cam.far = 280
  cam.updateProjectionMatrix()
}

export function frameFinish(
  cam: T.PerspectiveCamera,
  k: GpKart,
  t: number,
  aspect: number,
) {
  const a = t * 0.7
  cam.position.set(k.x + Math.sin(a) * 8, k.y + 3.4, k.z + Math.cos(a) * 8)
  cam.lookAt(k.x, k.y + 1, k.z)
  cam.fov = 55
  cam.aspect = aspect
  cam.updateProjectionMatrix()
}
