import * as T from 'three'
import { project, segmentIndex } from '../../gp/track'
import type { GpKart, GpTune, GpTrack } from '../../gp/types'

export type ChaseState = {
  yaw: number
  x: number
  y: number
  z: number
  fov: number
  dip: number
  shake: number
  glideBlend: number
  waterBlend: number
}

export function blankChase(): ChaseState {
  return {
    yaw: 0,
    x: 0,
    y: 0,
    z: 0,
    fov: 60,
    dip: 0,
    shake: 0,
    glideBlend: 0,
    waterBlend: 0,
  }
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
  track: GpTrack,
) {
  const v = Math.hypot(k.vx, k.vz)
  const vmax = Math.max(8, k.stats.speed)
  const u = Math.min(1, v / vmax)
  const glideWant = k.mode === 'glide' ? 1 : 0
  const waterWant = k.inWater ? 1 : 0
  const glideRate = reduced
    ? 1
    : Math.min(1, dt / Math.max(0.16, tune.camGlideBlend))
  const waterRate = reduced
    ? 1
    : Math.min(1, dt / Math.max(0.25, tune.camWaterBlend))
  state.glideBlend += (glideWant - state.glideBlend) * glideRate
  state.waterBlend += (waterWant - state.waterBlend) * waterRate
  const dist =
    tune.camDistBase +
    tune.camDistSpeed * u +
    state.glideBlend * tune.camGlideDist
  let height = tune.camHeight + state.glideBlend * tune.camGlideHeight
  height += (tune.camWaterHeight - height) * state.waterBlend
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
  if (state.waterBlend > 0.04 && !reduced) {
    cy += Math.sin(t * Math.PI * 2 * tune.camWaterHz) * 0.08 * state.waterBlend
    cx += Math.sin(t * 3.1) * 0.04 * state.waterBlend
  }
  const surface = tune.waterSurface
  const nearPool = k.wrapS >= 776 && k.wrapS <= 942
  if (nearPool || state.waterBlend > 0.02) {
    if (state.waterBlend >= 0.52 || (k.inWater && k.y < surface - 0.28)) {
      const underY = surface - 0.26
      if (cy > underY) {
        const pull = Math.min(1, Math.max(state.waterBlend, 0.55))
        cy += (underY - cy) * pull
      }
    } else if (cy < surface + 0.3 && cy > surface - 0.42) {
      cy = surface + 0.3
    }
  }
  cx += Math.sin(t * 40) * shake
  cy += Math.cos(t * 36) * shake
  // The camera trails through the outside of a bend before the kart does.
  // Keep its near plane inside the same solid corridor, including underwater.
  if (k.mode !== 'glide' && k.mode !== 'rescue') {
    const index = segmentIndex(track, k.wrapS)
    const hit = project(track, cx, cy, cz, index, track.samples[index].level)
    const p = hit.sample
    const min =
      p.wallL === 'fall' ? -Infinity : -p.leftW - p.leftShoulder + 0.65
    const max =
      p.wallR === 'fall' ? Infinity : p.rightW + p.rightShoulder - 0.65
    const shift = Math.max(min, Math.min(max, hit.lateral)) - hit.lateral
    cx -= p.nx * shift
    cz -= p.nz * shift
    cy = Math.max(cy, hit.y - p.ny * shift + 0.65)
  }
  cam.position.set(cx, cy, cz)
  cam.lookAt(
    state.x + fx * look,
    state.y + 1.1 - state.waterBlend * 0.32,
    state.z + fz * look,
  )
  if (!reduced && state.glideBlend < 0.45 && state.waterBlend < 0.45) {
    const lean = Math.max(-0.025, Math.min(0.025, k.yawRate * 0.01))
    cam.rotateZ(-lean)
  }
  let fov = tune.camFovBase + tune.camFovSpeed * u
  if (k.boostTicks > 0) fov += tune.camFovBoost
  if (k.starTicks > 0) fov += tune.camFovStar
  fov += state.glideBlend * tune.camGlideFov
  fov += state.waterBlend * 3.6
  state.fov += (fov - state.fov) * Math.min(1, dt * 8)
  cam.fov = state.fov
  cam.aspect = aspect
  cam.near = 0.12
  cam.far = 280
  cam.updateProjectionMatrix()
}

export function frameGrid(
  cam: T.PerspectiveCamera,
  k: GpKart,
  state: ChaseState,
  aspect: number,
) {
  const fx = Math.sin(k.yaw)
  const fz = -Math.cos(k.yaw)
  const rx = Math.cos(k.yaw)
  const rz = Math.sin(k.yaw)
  // Front row sits 4.0 m back, rear row 8.2 m. Race chase at 5.35 m puts
  // the lens ~1.15 m behind the kart on the same side. Sit behind our own
  // kart, raise enough for the arch, and let pane cull hide anyone parked
  // behind us on the stagger.
  const dist = 8.05
  const side = k.x >= 0 ? 0.38 : -0.38
  const height = 3.18
  const look = 6.45
  state.yaw = k.yaw
  state.x = k.x
  state.y = k.y
  state.z = k.z
  state.fov = 57
  state.dip = 0
  state.shake = 0
  state.glideBlend = 0
  state.waterBlend = 0
  cam.position.set(
    k.x - fx * dist + rx * side,
    k.y + height,
    k.z - fz * dist + rz * side,
  )
  cam.lookAt(k.x + fx * look, k.y + 1.16, k.z + fz * look)
  cam.fov = 57
  cam.aspect = aspect
  cam.near = 0.12
  cam.far = 280
  cam.updateProjectionMatrix()
}

export function kartOccludesCam(
  camX: number,
  camY: number,
  camZ: number,
  selfX: number,
  selfY: number,
  selfZ: number,
  otherX: number,
  otherY: number,
  otherZ: number,
) {
  const ox = otherX - camX
  const oy = otherY + 0.75 - camY
  const oz = otherZ - camZ
  const dist = Math.hypot(ox, oy, oz)
  // Origin within ~2.8 m, or the kart body (~1.2 m) reaching that sphere.
  if (dist < 2.8) return true
  const fx = selfX - camX
  const fy = selfY + 0.75 - camY
  const fz = selfZ - camZ
  const follow = Math.hypot(fx, fy, fz)
  const invO = 1 / Math.max(dist, 1e-4)
  const invF = 1 / Math.max(follow, 1e-4)
  const dot = (ox * fx + oy * fy + oz * fz) * invO * invF
  // Beside or behind the lens: a 3–4 m rival still fills a quarter of the pane.
  if (dist < 4.15 && dot < 0.7) return true
  // Between camera and the followed kart, nearer the lens than the driver.
  if (dist >= follow - 1.85 || dist > 6.6) return false
  return dot > 0.93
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
