// What the juicer has under its half: both the machine and the juice go by it.
import type { GpKart, GpTrack } from '../../../../gp/types'
import { inBall } from '../../../../gp/rides/ball'
import { JUICER, PACKER, RUN } from './place'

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
  bite: Bite
}

/** The two halves of the packer: where they are, and whom they close round. */
type Bite = {
  /** Seconds since they went for a kart. */
  since: number
  who: number
  /** Metres from the lips, and to the right of the middle of the road. */
  deep: number
  lat: number
  /** 0 shut, 1 as far apart as they go. */
  open: number
}
const HOME = 5.9
const presses = new WeakMap<GpTrack, Press>()

export function pressOf(track: GpTrack) {
  let p = presses.get(track)
  if (!p)
    presses.set(
      track,
      (p = {
        since: 99,
        near: 0,
        hungry: 0,
        was: [],
        count: 0,
        t: 0,
        bite: { since: 9, who: -1, deep: HOME, lat: 0, open: 1 },
      }),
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
  snap(track, p.bite, karts, dt)
  p.hungry += (hungry - p.hungry) * Math.min(1, dt * 4)
  p.near += (Math.max(0, near) - p.near) * Math.min(1, dt * 10)
  return out
}

/**
 * The halves go along with a kart, meet round it in the last metres of the
 * room, and are far apart again before the lens behind it comes through.
 */
function snap(track: GpTrack, b: Bite, karts: readonly GpKart[], dt: number) {
  const out = RUN.s0 - PACKER
  const REACH = 0.26
  b.since += dt
  if (b.since > REACH + 0.05)
    karts.forEach((k, i) => {
      const to = RUN.s0 - k.wrapS
      const v = Math.hypot(k.vx, k.vz)
      if (to < 0.5 || to > Math.min(9, v * REACH) || i === b.who) return
      b.since = 0
      b.who = i
    })
  const k = karts[b.who]
  const deep = k ? k.wrapS - PACKER : 0
  const held = b.since < 0.6 && k && deep > 0 && deep < out - 0.3
  if (held) {
    const c = track.samples[k.projI]
    const lat = -((k.x - c.x) * c.nx + (k.z - c.z) * c.nz)
    b.lat += (Math.max(-5, Math.min(5, lat)) - b.lat) * Math.min(1, dt * 30)
    // A little ahead of it, for by the next picture it has moved on.
    b.deep += (deep + 0.3 - b.deep) * Math.min(1, dt * 34)
    b.open = Math.max(0, b.open - dt * 7.5)
    return
  }
  b.open = Math.min(1, b.open + dt * (b.open < 0.6 ? 3.4 : 1.6))
  if (b.since < 0.7) return
  b.who = -1
  b.deep += (HOME - b.deep) * Math.min(1, dt * 4)
  b.lat -= b.lat * Math.min(1, dt * 4)
}

/** When the dinner bell was last rung. A new race starts its clock again. */
export const DINNER = { at: Infinity }
export const sinceDinner = (t: number) =>
  t < DINNER.at ? Infinity : t - DINNER.at
