import { active, type Race } from '../../../packages/sim'
import { CHARGE_READY } from '../../../packages/sim/skill'
import type { Cue, SoundName } from './play'

/** What the first arena calls its contacts. */
const names = {
  shield: 'shieldPop',
  glance: 'scrape',
  wall: 'splashSmall',
  clash: 'struck',
  scrape: 'scrape',
  bump: 'bump',
} as const

/**
 * Knocks on the practice circuit and in the first arena. Those engines leave a
 * note for each knock lying about for a while, so every note is read once.
 */
export function contactNoise(race: Race) {
  let lastId = -1
  let lastTick = race.tick
  let first = true
  const flags = [0, 0, 0, 0]
  let home = false
  return (play: (name: SoundName, cue?: Cue) => void) => {
    if (race.arena) {
      for (const hit of race.arena.contacts) {
        if (hit.id <= lastId) continue
        lastId = hit.id
        if (first || hit.kind === 'pop' || race.tick - hit.tick > 12) continue
        const seat = hit.target ?? hit.owner
        play(names[hit.kind], {
          seat,
          strength: hit.kind === 'bump' ? 0.6 : 0.8,
        })
      }
    } else
      for (const k of race.karts) {
        const { bump, drift } = k
        // Both karts carry the same knock. One of them is enough.
        if (
          bump &&
          !first &&
          bump.tick >= lastTick &&
          race.tick - bump.tick < 12 &&
          bump.force > 0.14 &&
          bump.side <= 0
        )
          play('bump', { seat: k.seat, strength: bump.force, pan: bump.side })
        if (k.finish !== null && !race.cpu?.includes(k.seat) && !home) {
          home = true
          if (!first) play('finish', { seat: k.seat })
        }
        if (!drift || !active(k) || race.cpu?.includes(k.seat)) continue
        const live =
          (drift.charge >= CHARGE_READY ? 1 : 0) |
          (drift.grip ? 2 : 0) |
          (drift.slow ? 4 : 0) |
          (drift.shield ? 8 : 0)
        const fresh = live & ~flags[k.seat]
        flags[k.seat] = live
        if (first || !fresh) continue
        if (fresh & 8) play('shieldPop', { seat: k.seat })
        else if (fresh & 2) play('splashSmall', { seat: k.seat })
        else if (fresh & 4) play('slide', { seat: k.seat, strength: 0.4 })
        else play('corner', { seat: k.seat, strength: 0.5 })
      }
    lastTick = race.tick
    first = false
  }
}
