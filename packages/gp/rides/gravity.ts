import type { GpTrack } from '../types'

/** Share of the usual gravity at a station. */
export function gravityAt(track: GpTrack, s: number) {
  const { rides } = track
  if (!rides) return 1
  let g = 1
  for (let i = 0; i < rides.length; i++) {
    const r = rides[i]
    if (r.kind === 'gravity' && s >= r.s0 && s < r.s1) g *= r.g
  }
  return g
}
