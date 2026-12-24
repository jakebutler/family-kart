/** Less gravity between two stations. It may overlap any ride. */
export type GpGravity = {
  kind: 'gravity'
  s0: number
  s1: number
  /** Share of normal gravity: 0.3 for orbit, 1 for the ground. */
  g: number
  /**
   * Now and then it fails: every so many seconds, for `run` seconds, `g` is all
   * that is left of it. Karts on the ground lift off. From lap `lap0` on.
   */
  flicker?: {
    every: number
    run: number
    /** 0 as it comes. */
    g?: number
    /** Seconds of warning. 1.5 as it comes. */
    warn?: number
    lap0?: number
  }
}

/** Metres over which gravity fades in and out. */
const EASE = 10
const HZ = 60

type Course = {
  rides?: readonly { kind: string; s0: number; s1: number }[]
}

/**
 * Share of normal gravity at a station, 1 on Earth. With the tick and the lap
 * of the leader it also knows when gravity fails.
 */
export function gravityAt(track: Course, s: number, tick?: number, lap = 1) {
  const rides = track.rides
  if (!rides) return 1
  for (let i = 0; i < rides.length; i++) {
    const r = rides[i]
    if (r.kind !== 'gravity' || s < r.s0 || s > r.s1) continue
    const ride = r as GpGravity
    const u = Math.min(1, (s - r.s0) / EASE, (r.s1 - s) / EASE)
    let g = ride.g
    if (ride.flicker && tick !== undefined && flickerOf(ride, tick, lap) === 1)
      g = ride.flicker.g ?? 0
    return 1 + (g - 1) * u
  }
  return 1
}

/**
 * Is this gravity failing? 0 is no, 1 is now, and between them the warning
 * counts up. The clock alone decides, so scenery may ask too.
 */
export function flickerOf(ride: GpGravity, tick: number, lap: number) {
  const f = ride.flicker
  if (!f || lap < (f.lap0 ?? 1)) return 0
  const every = Math.round(f.every * HZ)
  const run = Math.round(f.run * HZ)
  const warn = Math.round((f.warn ?? 1.5) * HZ)
  const left = every - run - (((tick % every) + every) % every)
  if (left <= 0) return 1
  return left < warn ? 1 - left / warn : 0
}
