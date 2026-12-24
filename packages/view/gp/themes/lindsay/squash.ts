// What the juicer has under its half: both the machine and the juice go by it.
import type { GpKart, GpTrack } from '../../../../gp/types'
import { inBall } from '../../../../gp/rides/ball'
import { JUICER, PACKER } from './place'

type Press = {
  /** Seconds since the last kart was squeezed out. */
  since: number
  /** 0..1: how near the next one is. */
  near: number
  /** 0..1: how near somebody is to the lips of the packer. */
  hungry: number
  was: boolean[]
  /** Karts squeezed in this race, and in which second that was last seen. */
  count: number
  t: number
}
const presses = new WeakMap<GpTrack, Press>()

export function pressOf(track: GpTrack) {
  let p = presses.get(track)
  if (!p)
    presses.set(
      track,
      (p = { since: 99, near: 0, hungry: 0, was: [], count: 0, t: 0 }),
    )
  return p
}

/** Watches who comes and goes. Returns those who popped out just now. */
export function watch(
  track: GpTrack,
  karts: readonly GpKart[],
  dt: number,
  t: number,
) {
  const p = pressOf(track)
  // A new race starts with a clean glass.
  if (t < p.t - 1) p.count = 0
  p.t = t
  p.since += dt
  let near = 0
  let hungry = 0
  const out: GpKart[] = []
  karts.forEach((k, i) => {
    const now = inBall(track, k)
    if (p.was[i] && !now && Math.abs(k.wrapS - JUICER) < 14) {
      p.since = 0
      p.count++
      out.push(k)
    }
    p.was[i] = now
    const to = PACKER - k.wrapS
    if (to > -4) hungry = Math.max(hungry, 1 - to / 60)
    if (now) near = Math.max(near, 1 - Math.abs(k.wrapS - JUICER + 9) / 22)
  })
  p.hungry += (hungry - p.hungry) * Math.min(1, dt * 4)
  p.near += (Math.max(0, near) - p.near) * Math.min(1, dt * 10)
  return out
}

/** When the dinner bell was last rung. A new race starts its clock again. */
export const DINNER = { at: Infinity }
export const sinceDinner = (t: number) =>
  t < DINNER.at ? Infinity : t - DINNER.at
