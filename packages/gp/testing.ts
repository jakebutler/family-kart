import type { Input } from '../contracts'
import type { Race } from '../sim'
import { locate } from './rides/mag'
import { gpTrack } from './session'
import { at, clearLane } from './track'
import type { GpKart } from './types'

function wrapPi(a: number) {
  let x = a
  while (x > Math.PI) x -= Math.PI * 2
  while (x < -Math.PI) x += Math.PI * 2
  return x
}

function kartOf(race: Race, seat: number): GpKart | undefined {
  const gp = race.gp
  if (!gp) return undefined
  for (let i = 0; i < gp.karts.length; i++)
    if (gp.karts[i].seat === seat) return gp.karts[i]
  return undefined
}

export function gpScriptedDrive(race: Race, seat: number): Input {
  const track = gpTrack()
  const k = kartOf(race, seat)
  if (!track || !k) return { steer: 0, brake: false, gas: true }
  if (k.flat) {
    // On a mag road north is anywhere: keep to the middle of the road.
    const { lat, turn } = locate(track, k, k.wrapS)
    const steer = -(turn + Math.atan2(lat, 12)) * 1.85
    return {
      steer: Math.max(-1, Math.min(1, steer)),
      brake: false,
      gas: true,
      pitch: 0,
    }
  }
  const v = Math.hypot(k.vx, k.vz)
  const n = track.samples.length
  const i = Math.floor((k.wrapS / track.lapLength) * n) % n
  const bend = wrapPi(track.samples[(i + 9) % n].yaw - track.samples[i].yaw)
  let look = 7 + v * 0.36
  if (k.mode === 'glide' || k.mode === 'air') look = 14
  else if (Math.abs(bend) > 0.34) look = 6.5 + v * 0.2
  let s = k.wrapS + look
  if (s >= track.lapLength) s -= track.lapLength
  const lane = clearLane(track, s - 4, s + 14, 0, 1, k.y, 3)
  const target = at(track, s, lane)
  const dx = target.x - k.x
  const dz = target.z - k.z
  const want = Math.atan2(dx, -dz)
  const err = wrapPi(want - k.yaw)
  let steer = err * 1.85
  if (steer > 1) steer = 1
  if (steer < -1) steer = -1
  return {
    steer,
    brake: false,
    gas: true,
    pitch: 0,
  }
}

export function gpRest(): Input {
  return { steer: 0, brake: false, gas: false }
}
