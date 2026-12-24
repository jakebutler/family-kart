import * as T from 'three'
import {
  flood,
  navOf,
  near,
  newFlood,
  pathTo,
  type Flood,
} from '../../battle/nav'
import { floorAt, sight, type Space } from '../../battle/space'
import type { Race } from '../../sim'
import type { Stage } from '../gp/director'
import { rimSight } from './lens'

/** What a director has to know about an arena. */
export function stageOf(space: Space, race: () => Race | null): Stage {
  const { def } = space
  const nav = navOf(def)
  const spot = new T.Vector3()
  const path: number[] = []
  let f: Flood | undefined
  return {
    sees(room, ax, ay, az, bx, by, bz) {
      return Math.min(
        sight(space, room, ax, ay, az, bx, by, bz, 0.22, false),
        rimSight(def, room, ax, az, bx, bz),
      )
    },
    ground: (room, x, y, z) => floorAt(space, room, x, z, y),
    high: def.key === 'mantel' ? 11 : 15,
    /** Half way between two who can reach each other, best at a corner. */
    ahead(o, others) {
      const pattern = race()?.battle?.pattern ?? 0
      const at = (s: typeof o) =>
        near(nav, s.x + s.vx * 0.5, s.y, s.z + s.vz * 0.5, s.room, pattern)
      const lead = at(o)
      if (lead < 0) return null
      f ??= newFlood(nav)
      flood(nav, f, lead, pattern)
      let goal = -1
      let least = 34
      for (const s of others) {
        if (s === o || s.room !== o.room) continue
        const i = at(s)
        if (i >= 0 && f.dist[i] < least && f.dist[i] > 5) {
          least = f.dist[i]
          goal = i
        }
      }
      if (goal < 0) return null
      pathTo(f, goal, path)
      let best = -1
      let bend = 0
      const n = path.length
      for (let i = Math.floor(n * 0.3); i < n * 0.75; i++) {
        const [a, b] = [path[Math.max(0, i - 4)], path[Math.min(n - 1, i + 4)]]
        const m = path[i]
        const p = Math.atan2(nav.x[m] - nav.x[a], nav.z[m] - nav.z[a])
        const q = Math.atan2(nav.x[b] - nav.x[m], nav.z[b] - nav.z[m])
        const turn = Math.abs(Math.atan2(Math.sin(q - p), Math.cos(q - p)))
        if (turn >= bend) {
          bend = turn
          best = m
        }
      }
      if (best < 0) return null
      return spot.set(nav.x[best], nav.y[best], nav.z[best])
    },
  }
}
