/** Less gravity between two stations. It may overlap any ride. */
export type GpGravity = {
  kind: 'gravity'
  s0: number
  s1: number
  /** Share of normal gravity: 0.3 for orbit, 1 for the ground. */
  g: number
}

/** Metres over which gravity fades in and out. */
const EASE = 10

/** Share of normal gravity at a station. 1 on Earth. */
export function gravityAt(
  track: { rides?: readonly { kind: string; s0: number; s1: number }[] },
  s: number,
) {
  const rides = track.rides
  if (!rides) return 1
  for (let i = 0; i < rides.length; i++) {
    const r = rides[i]
    if (r.kind !== 'gravity' || s < r.s0 || s > r.s1) continue
    const u = Math.min(1, (s - r.s0) / EASE, (r.s1 - s) / EASE)
    return 1 + ((r as GpGravity).g - 1) * u
  }
  return 1
}
