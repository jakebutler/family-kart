import type { Race } from '../../packages/sim'
import type { Track } from '../../packages/view'
import { ARENA_KEYS, type ArenaKey } from '../../packages/battle/types'
import { battleApi } from './gp-host'
import type { Options } from './setup'

/** After this long without people, computer drivers finish it more quickly. */
const PATIENCE = 14000

/** What the host does around a battle: which arena, and its slow motion. */
export class BattleShow {
  /** The arena of a surprise, and the ones that it has shown already. */
  private lucky?: ArenaKey
  private shown: ArenaKey[] = []
  /** The moment before the last step, while time runs slowly. */
  private was?: Race

  /** The arena for these settings. A surprise stays until `next`. */
  arenaFor(wish: Options['arena']): ArenaKey {
    if (wish !== 'surprise') return wish
    if (!this.lucky) {
      let left = ARENA_KEYS.filter((k) => !this.shown.includes(k))
      if (!left.length) {
        // All have been played. Only not the same one twice in a row.
        const last = this.shown.at(-1)
        this.shown = []
        left = ARENA_KEYS.filter((k) => k !== last)
      }
      this.lucky = left[Math.floor(Math.random() * left.length)]
      this.shown.push(this.lucky)
    }
    return this.lucky
  }

  /** The next battle may be somewhere else. */
  next() {
    this.lucky = undefined
  }

  clear() {
    this.was = undefined
  }

  /** Called before each step of the game. */
  before(race: Race) {
    const slow = race.battle && race.gp?.flow === 'finish'
    this.was = slow ? battleApi()!.copyBattle(race) : undefined
  }

  /** How fast time runs. `since` is when the last person went out, or 0. */
  pace(race: Race, since: number, now: number) {
    if (!race.battle) return 1
    const slow = battleApi()!.battlePace(race)
    if (slow < 1) return slow
    return since && now - since > PATIENCE ? 2.4 : 1
  }

  /** Draws the race, and between two of its steps while time runs slowly. */
  draw(
    race: Race,
    track: Track,
    director: boolean,
    busy: boolean,
    part: number,
  ) {
    const view = director ? 'director' : undefined
    const api = battleApi()
    const { was } = this
    track.tempo = race.battle && api ? api.battlePace(race) : 1
    if (!was || !api || was.battle?.arena !== race.battle?.arena)
      return track.draw(race, view, busy)
    const moment = api.blendBattle(was, race, Math.max(0, Math.min(1, part)))
    const drawn = track.draw(moment, view, busy)
    race.focus = moment.focus
    return drawn
  }
}
