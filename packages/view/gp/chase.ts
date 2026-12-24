import * as T from 'three'
import { gravityAt } from '../../gp/rides/gravity'
import { smallAt } from '../../gp/rides/small'
import { chartsOf, locate, paceOf, place } from '../../gp/rides/mag'
import {
  blankFrame,
  ceilingAt,
  groundHeight,
  project,
  sampleAt,
  segmentIndex,
} from '../../gp/track'
import type { GpKart, GpSample, GpTrack, GpTune } from '../../gp/types'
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
  /** Metres that a flight lifts the lens, to look down from it. */
  lens: number
  spaceBlend: number
  /** Among things that are far too big. */
  toyBlend: number
  /** It is on its way through the air to the next cable. */
  hopping: boolean
  /** Where the road curls up in front, as in a loop. */
  loopBlend: number
  /** The lens follows the kart under the surface. */
  diving: boolean
  ready: boolean
  /** On a mag road all places above are along, across and above it. */
  mag: boolean
  /** What is left of the step from one way of looking to another, 1 to 0. */
  blend: number
  from: T.Vector3
  turn: T.Quaternion
  up: T.Vector3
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
    lens: 0,
    spaceBlend: 0,
    toyBlend: 0,
    loopBlend: 0,
    hopping: false,
    diving: false,
    ready: false,
    mag: false,
    blend: 0,
    from: new T.Vector3(),
    turn: new T.Quaternion(),
    up: new T.Vector3(0, 1, 0),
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

const spotA = { s: 0, lat: 0, up: 0, turn: 0, nose: 0 }
const spotB = { s: 0, lat: 0, up: 0, turn: 0, nose: 0 }
const frameA = blankFrame()
const frameB = blankFrame()
const lensUp = new T.Vector3()
const SKY = new T.Vector3(0, 1, 0)
const facing = new T.Quaternion()

/** How the road bends up under a kart, over a few metres. */
function curl(track: GpTrack, s: number) {
  const charts = chartsOf(track)
  if (!charts) return 0
  const { up } = charts
  const i = segmentIndex(track, s)
  let sum = 0
  for (let k = -3; k <= 3; k++) sum += up[(i + k + up.length) % up.length]
  return sum / 7
}

/**
 * On a mag road the camera works on the road laid out straight: x is to the
 * right, y above the road and -z the way along it. This gives the kart there.
 */
function unbent(k: GpKart, track: GpTrack, state: ChaseState): GpKart {
  const p = locate(track, k, k.wrapS, spotA)
  const round = sampleAt(track, p.s, edge)
  if (round.pipe && !round.leftShoulder && state.mag) {
    // Over the top of a pipe the kart comes out on the other side.
    const all = round.leftW + round.rightW
    while (p.lat - state.x > all / 2) state.x += all
    while (state.x - p.lat > all / 2) state.x -= all
  }
  return { ...k, x: p.lat, y: p.up, z: -p.s, yaw: p.turn, pitch: p.nose }
}
const edge = {} as GpSample

/** Takes what the camera remembers over to the other way of looking. */
function crossOver(state: ChaseState, track: GpTrack, s: number, mag: boolean) {
  if (mag) {
    const p = locate(track, { ...state, pitch: state.slope }, s, spotB)
    state.x = p.lat
    state.y = p.up
    state.z = -p.s
    state.yaw = p.turn
    state.slope = p.nose
  } else {
    const f = place(track, -state.z, state.x, state.y, frameA)
    const x = f.fx * Math.cos(state.yaw) + f.rx * Math.sin(state.yaw)
    const z = f.fz * Math.cos(state.yaw) + f.rz * Math.sin(state.yaw)
    state.x = f.x
    state.y = f.y
    state.z = f.z
    state.yaw = Math.atan2(x, -z)
  }
  state.mag = mag
}

export function frameChase(
  cam: T.PerspectiveCamera,
  kart: GpKart,
  tune: GpTune,
  state: ChaseState,
  dt: number,
  aspect: number,
  reduced: boolean,
  t: number,
  track: GpTrack,
) {
  const calm = reduced || tune.calmCamera > 0.5
  const mag = !!kart.flat && kart.mode !== 'rescue'
  if (state.ready && mag !== state.mag) {
    crossOver(state, track, kart.wrapS, mag)
    state.blend = 1
    state.from.copy(cam.position)
    state.turn.copy(cam.quaternion)
  } else if (!state.ready) state.mag = mag
  const k = mag ? unbent(kart, track, state) : kart
  const v = paceOf(kart)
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
  // The lens stands far off during a cannon shot. Even without motion effects
  // it has to come back in steps, or the picture jumps by metres at the end.
  const ease = (seconds: number) => 1 - Math.exp(-dt / seconds)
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
    ((shotNow ? 1 : 0) - state.shotBlend) * ease(shotNow ? 0.3 : 0.45)
  const lift =
    shotNow && ride.lens ? ride.lens * clamp((flown - 0.34) * 5, 0, 1) : 0
  state.lens += (lift - state.lens) * ease(0.5)
  const afloat = k.mode === 'air' && gravityAt(track, k.wrapS) < 0.75
  state.spaceBlend += ((afloat ? 1 : 0) - state.spaceBlend) * toward(0.5)
  const tiny = smallAt(track, kart.wrapS) ? 1 : 0
  state.toyBlend += (tiny - state.toyBlend) * toward(0.3)
  // A loop fills the picture with road and with whoever is ahead: step back.
  const bend = mag ? curl(track, k.wrapS) : 0
  const loops = clamp((bend - 0.012) * 22, 0, 1)
  state.loopBlend += (loops - state.loopBlend) * toward(0.35)
  const { ballBlend: ball, shotBlend: shot, spaceBlend: space } = state
  const loop = state.loopBlend
  const toy = state.toyBlend

  // A kart spins in front of a quiet lens. It comes out facing as it went in.
  if (k.mode !== 'spin')
    state.yaw += wrapPi(k.yaw - state.yaw) * toward(tune.camYawLag)
  // Out of a cannon a kart runs away from the lens, but not far.
  const steep = shotNow && ride.lens !== undefined
  const hold = steep ? 0.42 : 0.22
  const fast = steep ? Math.hypot(v, k.vy) : v
  const follow = Math.min(1, dt * (11 + Math.max(0, fast - 40) * hold))
  state.x += (k.x - state.x) * follow
  state.y += (k.y - state.y) * follow
  state.z += (k.z - state.z) * follow
  const slope = k.mode === 'spin' || k.trickPending ? state.slope : k.pitch
  // This one eases for everybody: a landing would throw the view over at once.
  state.slope +=
    (clamp(slope, -0.6, 0.5) - state.slope) * (1 - Math.exp(-dt / 0.22))
  if (k.groundedTicks === 1 && !reduced) state.dip = tune.camLandDip
  // A cable gives a little when a kart comes down on it.
  const hopping = k.mode === 'rail' && (k.rideU ?? 1) < 1
  if (state.hopping && k.mode === 'rail' && !hopping && !reduced)
    state.dip = tune.camLandDip * 0.6
  state.hopping = hopping
  state.dip *= Math.max(0, 1 - dt * 8)
  if (!reduced && k.mode === 'spin' && (k.spinLeft ?? 0) > 34)
    state.shake = tune.camShakeSec
  state.shake = Math.max(0, state.shake - dt)
  const shake = reduced ? 0 : state.shake * 0.9

  const wide = mag && calm ? 1.45 : 1
  const dist =
    (tune.camDistBase + tune.camDistSpeed * u) * wide +
    glide * tune.camGlideDist +
    ball * 3.4 +
    loop * 1.7 +
    shot * 2.2 +
    space * 2.4
  let height = tune.camHeight + glide * tune.camGlideHeight
  height += loop * 1.1
  height += ball * 2.4 + shot * 1.1 + state.lens + space * 0.7 - toy * 0.55
  height += (tune.camWaterHeight - height) * water
  if (mag && calm) height *= 1.3
  // Where the road falls away in front, a higher lens sees more of it.
  const crest = clamp(-bend * 150, 0, 4.2)
  height += crest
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
  if (mag) {
    const p = sampleAt(track, -cz, edge)
    const open = !p.pipe || !!p.leftShoulder
    if (open) cx = clamp(cx, NEAR - reach(p, -1), reach(p, 1) - NEAR)
    const lid = p.pipe && p.pipe > 0 ? p.pipe * 0.9 : Infinity
    cy = clamp(cy, NEAR, lid)
  } else if (k.mode !== 'rescue') {
    const index = segmentIndex(track, k.wrapS)
    const hit = project(track, cx, cy, cz, index, track.samples[index].level)
    const p = hit.sample
    let min = p.wallL === 'fall' ? -Infinity : NEAR - reach(p, -1)
    let max = p.wallR === 'fall' ? Infinity : reach(p, 1) - NEAR
    const side = -((k.x - p.x) * p.nx + (k.z - p.z) * p.nz)
    for (const b of track.blocks) {
      if (hit.s < b.s0 - 1.5 || hit.s > b.s1 + 1.5) continue
      // A trunk only flits past the lens. Going round it would jerk the view.
      if (b.lat1 - b.lat0 < 1.6) continue
      if (b.top !== undefined && cy > b.top + 1) continue
      if (side < (b.lat0 + b.lat1) / 2) max = Math.min(max, b.lat0 - NEAR)
      else min = Math.max(min, b.lat1 + NEAR)
    }
    const shift = clamp(hit.lateral, min, max) - hit.lateral
    cx -= p.nx * shift
    cz -= p.nz * shift
    if (shift) project(track, cx, cy, cz, index, p.level, hit)
    // On a steep flight the road that is not there would lift the lens.
    if (!steep) {
      const floor = groundHeight(track, hit, Math.max(cy, state.y + 0.4))
      cy = Math.max(cy, floor + NEAR)
    }
    cy = Math.min(cy, ceilingAt(track, hit.s) + 3)
    if (poolAt(track, hit.s)) {
      if (state.diving) cy = Math.min(cy, -DRY)
      else cy = Math.max(cy, DRY)
    }
  }
  const look = tune.camLookAhead
  let lx = state.x + fx * look
  let ly = state.y + 1.1 - water * 0.2 + rise * look * 1.15 + toy * 0.25
  let lz = state.z + fz * look
  cam.up.copy(SKY)
  if (mag) {
    // The road rises in front of a kart in a loop: look down to it, so that the
    // kart stays where the eye expects it.
    ly -= curl(track, -k.z) * look * (look + dist) * 0.3
    if (calm) {
      // Half the way round a pipe is enough to see it all.
      const p = sampleAt(track, -k.z, edge)
      if (p.pipe) cx -= state.x * 0.35
    }
    const a = place(track, -cz, cx, cy, frameA)
    const b = place(track, -lz, lx, ly, frameB)
    cx = a.x
    cy = a.y
    cz = a.z
    lx = b.x
    ly = b.y
    lz = b.z
    lensUp.set(a.ux + b.ux, a.uy + b.uy, a.uz + b.uz).normalize()
    if (state.blend === 1) state.up.copy(SKY)
    state.up.lerp(lensUp, calm ? 1 - Math.exp(-dt * 5) : 1 - Math.exp(-dt * 16))
    cam.up.copy(state.up).normalize()
  }
  cam.position.set(cx, cy, cz)
  cam.lookAt(lx, ly, lz)
  cam.up.copy(SKY)
  if (state.blend > 0) {
    // Slide from one way of looking into the other.
    state.blend = Math.max(0, state.blend - dt / 0.4)
    const b = state.blend * state.blend * (3 - 2 * state.blend)
    facing.copy(cam.quaternion)
    if (state.blend + dt / 0.4 >= 1) {
      state.from.sub(cam.position)
      state.turn.premultiply(facing.clone().invert())
    }
    cam.position.addScaledVector(state.from, b)
    cam.quaternion
      .copy(facing)
      .multiply(new T.Quaternion().slerp(state.turn, b))
  }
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
  if (!reduced) fov += toy * 7
  if (!reduced) fov += shot * (6 + 13 * Math.max(0, 1 - flown * 1.4))
  // The walls rush by a little faster.
  if ((mag || k.mode === 'rail') && !calm) fov += 5
  // Faster than one can drive on the flat: down the far side of a loop.
  if (mag && !calm) fov += clamp((v / k.stats.speed - 0.95) * 32, 0, 8)
  // Head down there is a whole world below: show more of it.
  if (mag && !calm) fov = Math.min(93, fov + 6 * clamp(-state.up.y * 2, 0, 1))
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
  state.lens = 0
  state.spaceBlend = 0
  state.toyBlend = 0
  state.loopBlend = 0
  state.slope = k.pitch
  state.diving = false
  state.ready = true
  state.mag = false
  state.blend = 0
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

const corner = new T.Vector3()

/** The share of the picture that a kart hides, from 0 to 1. */
export function coverOf(cam: T.PerspectiveCamera, body: T.Object3D) {
  const { elements } = cam.projectionMatrix
  const ex = elements[0]
  const ey = elements[5]
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (let i = 0; i < 8; i++) {
    // Wheels and all, and up to the ears.
    corner.set(i & 1 ? 0.95 : -0.95, i & 2 ? 1.95 : 0, i & 4 ? 1.15 : -1.15)
    corner.multiply(body.scale).applyQuaternion(body.quaternion)
    corner.add(body.position).applyMatrix4(cam.matrixWorldInverse)
    const near = Math.max(0.3, -corner.z)
    const x = Math.max(-1, Math.min(1, (corner.x * ex) / near))
    const y = Math.max(-1, Math.min(1, (corner.y * ey) / near))
    x0 = Math.min(x0, x)
    x1 = Math.max(x1, x)
    y0 = Math.min(y0, y)
    y1 = Math.max(y1, y)
  }
  // A kart does not fill its box.
  return ((x1 - x0) * (y1 - y0) * 0.65) / 4
}

/**
 * Is a rival drawn? One that hides more than a tenth of the picture is not. It
 * has to get a good deal smaller to come back, so that it never flickers.
 */
export const shownAt = (cover: number, was: boolean) =>
  cover < (was ? 0.105 : 0.08)

/** Seconds that a rival takes to leave the picture, or to come back. */
const LEAVES = 0.2

/** How much of it is there after so many seconds: never half for long. */
export const leaving = (left: number, stays: boolean, dt: number) =>
  T.MathUtils.clamp(left + (stays ? dt : -dt) / LEAVES, 0, 1)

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
  /** The way that is up there: a loop turns it round. */
  up: { x: number; y: number; z: number } = SKY,
) {
  const [ux, uy, uz] = [up.x * 0.75, up.y * 0.75, up.z * 0.75]
  const ox = otherX + ux - camX
  const oy = otherY + uy - camY
  const oz = otherZ + uz - camZ
  const dist = Math.hypot(ox, oy, oz)
  // Origin within ~2.8 m, or the kart body (~1.2 m) reaching that sphere.
  if (dist < 2.8) return true
  const fx = selfX + ux - camX
  const fy = selfY + uy - camY
  const fz = selfZ + uz - camZ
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
