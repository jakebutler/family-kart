import type { Input } from '../contracts'
import type { Race } from '../sim'
import { gpTrack } from './session'
import { at } from './track'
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
  if (!track || !k) return { steer: 0, brake: false, gas: true, drift: false }
  const v = Math.hypot(k.vx, k.vz)
  let look = 8 + v * 0.34
  if (k.mode === 'glide' || k.mode === 'air') look = 14
  if (k.wrapS > 118 && k.wrapS < 220) look = 7
  if (k.wrapS > 430 && k.wrapS < 510) look = 8
  let s = k.wrapS + look
  if (s >= track.lapLength) s -= track.lapLength
  const target = at(track, s, 0)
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
    drift: false,
    pitch: 0,
  }
}

export function gpRest(): Input {
  return { steer: 0, brake: false, gas: false, drift: false }
}
