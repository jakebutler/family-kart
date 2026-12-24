import { describe, expect, it } from 'vitest'
import { ARENAS } from '../packages/battle/arenas'
import { flood, navOf, near, newFlood } from '../packages/battle/nav'
import { ARENA_KEYS } from '../packages/battle/types'
import { nearestRoom } from '../packages/battle/space'

describe.each(ARENA_KEYS)('ways through %s', (key) => {
  const def = ARENAS[key]
  const nav = navOf(def)
  it('leads from every start to every box, whatever the walls do', () => {
    for (let p = 0; p < def.patterns; p++) {
      const f = newFlood(nav)
      for (const s of def.spawns) {
        const a = near(nav, s.x, s.y, s.z, nearestRoom(def, s.x, s.z), p)
        expect(a).toBeGreaterThanOrEqual(0)
        flood(nav, f, a, p)
        for (const b of [...def.boxes, ...def.spawns]) {
          const g = near(nav, b.x, b.y, b.z, nearestRoom(def, b.x, b.z), p)
          expect(g, `${key} box ${b.x},${b.z}`).toBeGreaterThanOrEqual(0)
          expect(
            Math.hypot(nav.x[g] - b.x, nav.y[g] - b.y, nav.z[g] - b.z),
            `${key} box ${b.x},${b.z}`,
          ).toBeLessThan(2.2)
          expect(f.dist[g], `${key} ${p}: ${b.x},${b.z}`).toBeLessThan(400)
        }
        // Next to nothing is cut off.
        let lost = 0
        for (let i = 0; i < nav.n; i++)
          if (!(nav.shut[i] & (1 << p)) && f.dist[i] === Infinity) lost++
        expect(lost / nav.n).toBeLessThan(0.02)
      }
    }
  })
})
