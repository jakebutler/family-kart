import * as T from 'three'
import { ceilingAt, groundHeight, project, segmentIndex } from '../../gp/track'
import { gravityAt } from '../../gp/rides/gravity'
import type { GpKart, GpTrack, GpTune } from '../../gp/types'
import { poolAt, reach } from './land'
import { clamp } from './mesh'

/** Metres that a race camera sees: past the farthest hill, so none is cut. */
export const HORIZON = 720

export type ChaseState = {
  yaw: number
  x: number
  y: number
  z: number
  /** Smoothed climb angle of the kart. */
  slope: number
  fov: number
  dip: number
  shake: number
  glideBlend: number
  waterBlend: number
  /** In a ball; in flight out of a cannon; afloat with little gravity. */
  ballBlend: number
  shotBlend: number
  spaceBlend: number
  /** The lens follows the kart under the surface. */
  diving: boolean
  ready: boolean
}

export function blankChase(): ChaseState {
  return {
    yaw: 0,
    x: 0,
    y: 0,
    z: 0,
    slope: 0,
    fov: 60,
    dip: 0,
    shake: 0,
    glideBlend: 0,
    waterBlend: 0,
    ballBlend: 0,
    shotBlend: 0,
    spaceBlend: 0,
    diving: false,
    ready: false,
  }
}

function wrapPi(a: number) {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

/** Metres between the lens and the water, so that waves never cut it. */
const DRY = 0.45
const NEAR = 0.65

/** Is this point under water? */
export function underwater(track: GpTrack, s: number, y: number) {
  return y < 0 && !!poolAt(track, s)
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
  const u = Math.min(1, v / Math.max(8, k.stats.speed))
  // A rescue or a new race moves the kart too far to follow.
  const jump = Math.hypot(k.x - state.x, k.z - state.z) > 24
  if (!state.ready || jump) {
    state.yaw = k.yaw
    state.x = k.x
    state.y = k.y
    state.z = k.z
    state.slope = k.pitch
    state.ready = true
    state.diving = k.inWater && k.y < -1
  }
  const toward = (seconds: number) =>
    reduced ? 1 : 1 - Math.exp(-dt / Math.max(0.02, seconds))
  state.glideBlend +=
    ((k.mode === 'glide' ? 1 : 0) - state.glideBlend) *
    toward(tune.camGlideBlend * 0.6)
  // Two limits, so that a kart bobbing at the surface does not flip the view.
  if (!k.inWater || k.y > -0.75) state.diving = false
  else if (k.y < -1.25) state.diving = true
  state.waterBlend +=
    ((state.diving ? 1 : 0) - state.waterBlend) *
    toward(tune.camWaterBlend * 0.4)
  const glide = state.glideBlend
  const water = state.waterBlend
  const ride = k.ride === undefined ? undefined : track.rides?.[k.ride]
  const flown = k.rideU ?? 0
  const shotNow = ride?.kind === 'cannon' && flown > 0 && flown < 0.88
  state.ballBlend +=
    ((ride?.kind === 'ball' ? 1 : 0) - state.ballBlend) * toward(0.35)
  state.shotBlend +=
    ((shotNow ? 1 : 0) - state.shotBlend) * toward(shotNow ? 0.3 : 0.45)
  const afloat = k.mode === 'air' && gravityAt(track, k.wrapS) < 0.75
  state.spaceBlend += ((afloat ? 1 : 0) - state.spaceBlend) * toward(0.5)
  const { ballBlend: ball, shotBlend: shot, spaceBlend: space } = state

  const targetYaw = k.yaw
  state.yaw += wrapPi(targetYaw - state.yaw) * toward(tune.camYawLag)
  // Out of a cannon a kart runs away from the lens, but not far.
  const follow = Math.min(1, dt * (11 + Math.max(0, v - 40) * 0.22))
  state.x += (k.x - state.x) * follow
  state.y += (k.y - state.y) * follow
  state.z += (k.z - state.z) * follow
  const slope = k.mode === 'spin' || k.trickPending ? state.slope : k.pitch
  state.slope += (clamp(slope, -0.6, 0.5) - state.slope) * toward(0.22)
  if (k.groundedTicks === 1) state.dip = tune.camLandDip
  state.dip *= Math.max(0, 1 - dt * 8)
  if (!reduced && k.mode === 'spin' && (k.spinLeft ?? 0) > 34)
    state.shake = tune.camShakeSec
  state.shake = Math.max(0, state.shake - dt)
  const shake = reduced ? 0 : state.shake * 0.9

  const dist =
    tune.camDistBase +
    tune.camDistSpeed * u +
    glide * tune.camGlideDist +
    ball * 3.4 +
    shot * 2.2 +
    space * 2.4
  let height = tune.camHeight + glide * tune.camGlideHeight
  height += ball * 2.4 + shot * 1.1 + space * 0.7
  height += (tune.camWaterHeight - height) * water
  // Climbing and diving tilt the view, more so off the ground.
  const tilt = 0.5 + 0.35 * Math.max(glide, water, shot * 0.8)
  const rise = Math.sin(state.slope) * tilt
  const fx = Math.sin(state.yaw)
  const fz = -Math.cos(state.yaw)
  let cx = state.x - fx * dist
  let cy = state.y + height - state.dip - rise * dist
  let cz = state.z - fz * dist
  if (water > 0.04 && !reduced)
    cy += Math.sin(t * Math.PI * 2 * tune.camWaterHz) * 0.08 * water
  cx += Math.sin(t * 40) * shake
  cy += Math.cos(t * 36) * shake

  // Stay between the walls, out of the rocks, above the ground, and on the
  // kart's side of the water.
  if (k.mode !== 'rescue') {
    const index = segmentIndex(track, k.wrapS)
    const hit = project(track, cx, cy, cz, index, track.samples[index].level)
    const p = hit.sample
    let min = p.wallL === 'fall' ? -Infinity : NEAR - reach(p, -1)
    let max = p.wallR === 'fall' ? Infinity : reach(p, 1) - NEAR
    const side = -((k.x - p.x) * p.nx + (k.z - p.z) * p.nz)
    for (const b of track.blocks) {
      if (hit.s < b.s0 - 1.5 || hit.s > b.s1 + 1.5) continue
      if (b.top !== undefined && cy > b.top + 1) continue
      if (side < (b.lat0 + b.lat1) / 2) max = Math.min(max, b.lat0 - NEAR)
      else min = Math.max(min, b.lat1 + NEAR)
    }
    const shift = clamp(hit.lateral, min, max) - hit.lateral
    cx -= p.nx * shift
    cz -= p.nz * shift
    if (shift) project(track, cx, cy, cz, index, p.level, hit)
    const floor = groundHeight(track, hit, Math.max(cy, state.y + 0.4))
    cy = Math.max(cy, floor + NEAR)
    cy = Math.min(cy, ceilingAt(track, hit.s) + 3)
    if (poolAt(track, hit.s)) {
      if (state.diving) cy = Math.min(cy, -DRY)
      else cy = Math.max(cy, DRY)
    }
  }
  cam.position.set(cx, cy, cz)
  const look = tune.camLookAhead
  cam.lookAt(
    state.x + fx * look,
    state.y + 1.1 - water * 0.2 + rise * look * 1.15,
    state.z + fz * look,
  )
  if (!reduced) {
    // Lean with the kart: a little on the road, more in the air.
    const most = 0.025 + 0.085 * glide + 0.05 * water + 0.07 * shot
    const lean = clamp(
      k.yawRate * (0.01 + 0.055 * glide + 0.03 * water + 0.05 * shot),
      -most,
      most,
    )
    cam.rotateZ(-lean)
  }
  let fov = tune.camFovBase + tune.camFovSpeed * u
  if (k.boostTicks > 0) fov += tune.camFovBoost
  if (k.starTicks > 0) fov += tune.camFovStar
  fov += glide * tune.camGlideFov + water * 3.6
  // The lens opens as the gun goes off and closes on the way down.
  if (!reduced) fov += shot * (6 + 13 * Math.max(0, 1 - flown * 1.4))
  state.fov += (fov - state.fov) * Math.min(1, dt * 8)
  cam.fov = state.fov
  cam.aspect = aspect
  cam.near = 0.12
  cam.far = HORIZON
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
  state.ballBlend = 0
  state.shotBlend = 0
  state.spaceBlend = 0
  state.slope = k.pitch
  state.diving = false
  state.ready = true
  cam.position.set(
    k.x - fx * dist + rx * side,
    k.y + height,
    k.z - fz * dist + rz * side,
  )
  cam.lookAt(k.x + fx * look, k.y + 1.16, k.z + fz * look)
  cam.fov = 57
  cam.aspect = aspect
  cam.near = 0.12
  cam.far = HORIZON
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
  cam.near = 0.12
  cam.far = HORIZON
  cam.updateProjectionMatrix()
}
