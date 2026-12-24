import type { GpSample, GpTrack } from '../../gp'
import { blankFrame, frameOf, sampleAt } from '../../gp/track'
import { HZ, type Race } from '../../sim'

/** Metres past the line where the last of four stops, and between two. */
const LAST = 12
const GAP = 6

const a = {} as GpSample
const b = {} as GpSample
const from = blankFrame()
const to = blankFrame()

const fade = (ticks: number | undefined, since: number) =>
  Math.max(0, (ticks ?? 0) - since)

/**
 * The race as it is shown. In the rules a kart stands still on the line from
 * the moment it is home, and whoever comes next would stand inside it. Here it
 * rolls on, each to a place of its own, the winner furthest.
 */
export function rollOut(race: Race, track: GpTrack): Race {
  const { gp } = race
  if (!gp || race.battle) return race
  const home = race.karts.filter((k) => k.finish !== null)
  if (!home.length) return race
  const karts = gp.karts.map((k) => {
    const own = home.find((o) => o.seat === k.seat)
    if (!own) return k
    const ahead = home.filter(
      (o) =>
        o.finish! < own.finish! ||
        (o.finish === own.finish && o.seat < own.seat),
    ).length
    const far = LAST + GAP * (race.karts.length - 1 - ahead)
    const crossed = gp.tune.countdownTicks + (own.finish! * HZ) / 1000
    const since = Math.max(0, race.tick - 1 - crossed)
    const speed = Math.hypot(k.vx, k.vz)
    // It leaves the line as fast as it came, and brakes evenly.
    const whole = Math.min(3.2, Math.max(1.2, (2 * far) / Math.max(1, speed)))
    const left = 1 - Math.min(1, since / HZ / whole)
    const on = far * (1 - left * left)
    const lap = track.lapLength
    const s = ((k.wrapS % lap) + lap) % lap
    frameOf(sampleAt(track, s, a), 0, 0, from)
    frameOf(sampleAt(track, (s + on) % lap, b), 0, 0, to)
    const [dx, dy, dz] = [k.x - from.x, k.y - from.y, k.z - from.z]
    const side = dx * from.rx + dy * from.ry + dz * from.rz
    // Whoever came home in the air comes down.
    const up = (dx * from.ux + dy * from.uy + dz * from.uz) * left
    const over = dx * from.fx + dy * from.fy + dz * from.fz
    const yaw = Math.atan2(to.fx, -to.fz)
    const askew = Math.atan2(Math.sin(k.yaw - yaw), Math.cos(k.yaw - yaw))
    return {
      ...k,
      x: to.x + to.rx * side + to.ux * up + to.fx * over,
      y: to.y + to.ry * side + to.uy * up + to.fy * over,
      z: to.z + to.rz * side + to.uz * up + to.fz * over,
      yaw: yaw + askew * left,
      yawRate: k.yawRate * left,
      roll: k.roll * left,
      vx: k.vx * left,
      vy: k.vy * left,
      vz: k.vz * left,
      wrapS: k.wrapS + on,
      // What burned on the line does not burn for ever.
      boostTicks: fade(k.boostTicks, since),
      starTicks: fade(k.starTicks, since),
      shockTicks: fade(k.shockTicks, since),
      mode: left < 0.6 && k.mode !== 'rescue' ? 'ground' : k.mode,
    }
  })
  return { ...race, gp: { ...gp, karts } }
}
