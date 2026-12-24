import type { GpTrack } from '../../gp/types'

/**
 * The road sample nearest to a lens. `s` is where its kart is: where a course
 * crosses itself, only the road within 60 m of there counts.
 */
export function nearestSample(
  track: GpTrack,
  x: number,
  y: number,
  z: number,
  s?: number,
) {
  const { samples } = track
  const n = samples.length
  let best = Infinity
  let hit = 0
  const look = (i: number) => {
    const p = samples[i]
    // A lens may fly high above its own road, so height counts for less.
    const d = (p.x - x) ** 2 + (p.z - z) ** 2 + ((p.y - y) * 0.6) ** 2
    if (d < best) {
      best = d
      hit = i
    }
  }
  if (s === undefined) for (let i = 0; i < n; i += 3) look(i)
  else for (let k = -30; k <= 30; k++) look((Math.round(s / 2) + k + n) % n)
  return hit
}
