import * as T from 'three'
import { groundHeight, project, sampleAt, segmentIndex } from '../../gp/track'
import type { GpHit, GpKart, GpTrack } from '../../gp/types'
import type { Stage, Star } from './director'
import { reach } from './land'

/** Metres between two looks along a line of sight. */
const STEP = 1.4
/** Metres ahead of a kart where a lens waits for it. */
const AHEAD = 34

/**
 * Those whom a lens can follow from any side. In a loop, under water and on a
 * ride only the usual camera knows where up and out is.
 */
export const roams = (k: GpKart) =>
  !k.flat &&
  k.ride === undefined &&
  k.mode !== 'rescue' &&
  k.mode !== 'rail' &&
  !(k.inWater && k.y < -1)

/** What a director has to know about a race course. */
export function courseStage(
  track: GpTrack,
  karts: () => readonly GpKart[],
): Stage {
  const hit: GpHit = {
    i: 0,
    s: 0,
    lateral: 0,
    y: 0,
    dist: 0,
    level: 0,
    sample: { ...track.samples[0] },
  }
  const edge = { ...track.samples[0] }
  const spot = new T.Vector3()
  /** Where on the course a line begins: at the kart that it is about. */
  const from = (x: number, z: number) => {
    let best = 0
    let gap = Infinity
    for (const k of karts()) {
      const d = (k.x - x) ** 2 + (k.z - z) ** 2
      if (d >= gap) continue
      gap = d
      best = k.wrapS
    }
    return segmentIndex(track, best)
  }
  /** Is this place inside of the walls, and above the road? */
  const free = (x: number, y: number, z: number, i: number) => {
    const p = track.samples[i]
    project(track, x, y, z, i, p.level, hit)
    const { sample, lateral, s } = hit
    if (sample.wallL !== 'fall' && lateral < 0.3 - reach(sample, -1))
      return false
    if (sample.wallR !== 'fall' && lateral > reach(sample, 1) - 0.3)
      return false
    for (const b of track.blocks)
      if (
        s > b.s0 - 0.5 &&
        s < b.s1 + 0.5 &&
        lateral > b.lat0 - 0.3 &&
        lateral < b.lat1 + 0.3 &&
        (b.top === undefined || y < b.top + 0.4)
      )
        return false
    return y > groundHeight(track, hit, y) + 0.1
  }
  return {
    sees(_, ax, ay, az, bx, by, bz) {
      const far = Math.hypot(bx - ax, by - ay, bz - az)
      const n = Math.min(16, Math.ceil(far / STEP))
      const i = from(ax, az)
      for (let j = 1; j <= n; j++) {
        const t = j / n
        const [x, y, z] = [
          ax + (bx - ax) * t,
          ay + (by - ay) * t,
          az + (bz - az) * t,
        ]
        // Well above the walls everything is open.
        if (y > ay + 6) break
        if (!free(x, y, z, i)) return (j - 1) / n
      }
      return 1
    },
    ground(_, x, y, z) {
      const i = from(x, z)
      project(track, x, y, z, i, track.samples[i].level, hit)
      return groundHeight(track, hit, y)
    },
    high: 15,
    /** By the road a little further on. */
    ahead(o: Star) {
      const k = karts().find((one) => one.seat === o.seat)
      if (!k || k.mode !== 'ground') return null
      const v = Math.hypot(o.vx, o.vz)
      if (v < 6) return null
      const p = sampleAt(track, k.wrapS + AHEAD + v * 0.7, edge)
      return spot.set(p.x, p.y, p.z)
    },
  }
}
