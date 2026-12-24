import type { Race } from '../../../packages/sim'

let battles: typeof import('../../../packages/battle') | undefined

/**
 * The arena of a battle, or null. The battles are a chunk of their own that
 * races do not load, so this comes a moment late the first time.
 */
export function groundOf(race: Race) {
  if (!race.battle) return null
  if (!battles)
    void import('../../../packages/battle').then((m) => {
      battles = m
    })
  return battles?.arenaOf(race.battle.arena) ?? null
}

/** Is this room upside down just now, with everything afloat? */
export const afloat = (race: Race, room: number) =>
  !!race.battle && !!battles?.floating(race.battle, room)
