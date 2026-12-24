import { LABS } from '../../../gp/courses/labs'
import { castRoles, type Role } from '../cast'
import { pick } from '../course'
import { KIND } from '../mesh'
import { bumperRole, flipperRole } from '../pinball'
import type { Look, Span, Theme } from '../theme'
import { plain } from './plain'

const BLUE = { body: '#2f7fd0', trim: '#fff3dc', light: '#ffd24a' }

/** A plain place for the trial courses, with plain models of what they try. */
export function lab(key: string): Theme {
  const base = plain(key)
  const { rides = [] } = LABS[key]
  const spans: Span[] = rides.flatMap((r) =>
    r.kind === 'cannon'
      ? [{ s0: r.s0 + 4, s1: r.s1 - 6, body: 'none' as const, open: true }]
      : [],
  )
  const trough = (s: number) =>
    rides.some((r) => r.kind === 'trough' && s > r.s0 && s < r.s1)
  return {
    ...base,
    spans,
    look: (track) => {
      const road = base.look(track)
      return (p): Look =>
        trough(p.s)
          ? {
              ...road(p),
              kind: KIND.wood,
              paint: (q, u) =>
                pick(['#b98352', '#c28c5a', '#ad784a'], q.i * 1.3 + u * 7),
              kerb: () => '#7d5233',
              line: null,
              shoulder: () => '#8f5f3a',
            }
          : road(p)
    },
    build(stage) {
      if (Array.isArray(base.build)) return
      ;(base.build as (s: typeof stage) => void)(stage)
      for (const r of rides) {
        if (r.kind !== 'cannon') continue
        stage.over(r.s0, 'CANNON', 'check', 7.2, 13, 2.7, '#e5382f')
      }
    },
    cast(stage, phone) {
      const roles: Record<string, Role> = {
        flipper: flipperRole(),
        longflipper: flipperRole(7),
        bumper: bumperRole(),
        post: bumperRole(0.9, BLUE),
      }
      return castRoles(stage.track, phone, roles)
    },
  }
}
