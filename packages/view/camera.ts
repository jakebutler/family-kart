import type * as T from 'three'
import { HZ, LENGTH, active, pose, type Kart, type Race } from '../sim'
import { names } from '../contracts'

const shots = ['Chase', 'Overhead', 'Flyby'] as const
const shotSeconds = 4.6

// Use simulation time so pausing, replaying and changing frame rate don't
// move the broadcast camera independently of the drivers.
export function direct(r: Race) {
  const shot = r.tick / (HZ * shotSeconds)
  const cut = Math.floor(shot)
  const field = r.karts.filter(active)
  const subjects = field.length ? field : r.karts
  const driver = subjects[cut % subjects.length]
  const angle = shots[cut % shots.length]
  return {
    driver,
    angle,
    phase: shot - cut,
    opening: Math.max(0, 1 - shot * 2.25) ** 2,
    caption: names[driver.seat] + ' · ' + angle,
  }
}

export function frameCamera(
  cam: T.PerspectiveCamera,
  k: Kart,
  shot?: ReturnType<typeof direct>,
) {
  if (shot?.angle === 'Overhead') {
    const at = pose(k.s - 6.5, k.x * 0.4 + 1.5)
    const to = pose(k.s + 2, k.x * 0.46)
    cam.position.set(at.x, 14 + 4 * shot.phase, at.z)
    cam.lookAt(to.x, 0.5, to.z)
  } else if (shot?.angle === 'Flyby') {
    // Sweep alongside, then reveal the front of the pack. Build camera
    // motion from the local tangent to keep it smooth through chicanes.
    const at = pose(k.s)
    const t = 0.5 - 0.5 * Math.cos(Math.PI * shot.phase)
    const forward = -9 + 17 * t
    const side = 8.3
    const to = pose(k.s, k.x * 0.87)
    const cos = Math.cos(at.yaw),
      sin = Math.sin(at.yaw)
    cam.position.set(
      at.x + forward * sin + side * cos,
      10.4 - 3.1 * Math.sin(Math.PI * t),
      at.z - forward * cos + side * sin,
    )
    cam.lookAt(to.x, 0.9, to.z)
  } else {
    // Bias toward the center to keep the camera clear of trackside signs.
    // The broadcast opens wide on all drivers and glides behind the subject.
    const wide = shot?.opening ?? 0
    const at = pose(k.s, k.x * (0.76 - 0.64 * wide)),
      to = pose(k.s + 5.4, k.x * (0.86 - 0.74 * wide))
    const distance = 5.55 + (0.265 * k.v) / 17 + wide * 1.42
    cam.position.set(
      at.x - distance * Math.sin(at.yaw),
      3.55 + 0.41 * wide,
      at.z + distance * Math.cos(at.yaw),
    )
    cam.lookAt(to.x, 0.96, to.z)
  }
}

// The replay selects the eventual winner throughout an overtake. Keep the
// camera inside the width of the road so the arch and lamp posts cannot clip it.
export type FinishCue = { seat: number; side: number; progress: number }
export function finishShot(r: Race, cue?: FinishCue) {
  const driver =
    r.karts.find((k) => k.seat === cue?.seat) ??
    r.karts.reduce((best, k) =>
      (k.finish ?? Infinity) < (best.finish ?? Infinity) ||
      (best.finish === null && k.s > best.s)
        ? k
        : best,
    )
  const progress = cue?.progress ?? Math.max(0, 1 - (LENGTH - driver.s) / 55)
  const side = cue?.side ?? (driver.x > 0 ? -1 : 1)
  return { driver, progress, side }
}
export function frameFinish(
  cam: T.PerspectiveCamera,
  shot: ReturnType<typeof finishShot>,
) {
  const { driver: k, progress, side } = shot
  if (progress < 0.43) {
    // Open high on the chase. Ease down to shoulder level before cutting
    // across the line to the driver's face for the last few lengths.
    const p = 0.5 - 0.5 * Math.cos((Math.PI * progress) / 0.43)
    const anchor = pose(k.s - 7.4 + p * 2.3, k.x * 0.36 + side * 2.45 * (1 - p))
    const aim = pose(k.s + 2.3 - p, k.x * 0.82)
    cam.position.set(anchor.x, 4.6 - 2.7 * p, anchor.z)
    cam.lookAt(aim.x, 1.05, aim.z)
    cam.fov = 55 - 9 * p
  } else {
    const phase = (progress - 0.43) / 0.57
    const pan = 0.5 - 0.5 * Math.cos(Math.PI * phase)
    const ahead = 6.8 - 2.55 * pan
    const anchor = pose(k.s + ahead, k.x * 0.44 + side * (0.8 + 2.32 * pan))
    const aim = pose(k.s, k.x * 0.93)
    cam.position.set(anchor.x, 1.35 + 1.18 * pan, anchor.z)
    cam.lookAt(aim.x, 0.9, aim.z)
    cam.fov = 42 + 4 * pan
  }
}
