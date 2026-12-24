// What the juicer has under its half: both the machine and the juice go by it.
import type { GpKart, GpTrack } from '../../../../gp/types'
import { inBall } from '../../../../gp/rides/ball'
import { JUICER } from './place'

type Press = {
  /** Seconds since the last kart was squeezed out. */
  since: number
  /** 0..1: how near the next one is. */
  near: number
  was: boolean[]
}
const presses = new WeakMap<GpTrack, Press>()

export function pressOf(track: GpTrack) {
  let p = presses.get(track)
  if (!p) presses.set(track, (p = { since: 99, near: 0, was: [] }))
  return p
}

/** Watches who comes and goes. Returns those who popped out just now. */
export function watch(track: GpTrack, karts: readonly GpKart[], dt: number) {
  const p = pressOf(track)
  p.since += dt
  let near = 0
  const out: GpKart[] = []
  karts.forEach((k, i) => {
    const now = inBall(track, k)
    if (p.was[i] && !now && Math.abs(k.wrapS - JUICER) < 14) {
      p.since = 0
      out.push(k)
    }
    p.was[i] = now
    if (now) near = Math.max(near, 1 - Math.abs(k.wrapS - JUICER + 9) / 22)
  })
  p.near += (Math.max(0, near) - p.near) * Math.min(1, dt * 10)
  return out
}
