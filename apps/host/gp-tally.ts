import { rank, type Race } from '../../packages/sim'
import {
  noDeeds,
  tourAwards,
  type Deeds,
  type TourAward,
} from '../../packages/sim/tour'

/** Counts what each driver gets up to in a Grand Prix, for the awards. */
export class Tally {
  readonly deeds: Deeds[] = [0, 1, 2, 3].map(noDeeds)
  private last = [1, 1, 1, 1]

  /** Call once after every step of the race. */
  update(race: Race) {
    const { gp } = race
    if (!gp || gp.flow === 'countdown') return
    for (const e of gp.events) {
      const own = this.deeds[e.seat]
      if (!own) continue
      if (e.kind === 'coin') own.coins++
      else if (e.kind === 'ring') own.rings++
      else if (e.kind === 'rescue') own.rescues++
      else if (e.kind === 'corner') own.corners++
      else if (e.kind === 'goal') own.goals++
      else if (e.kind === 'smash') own.crates++
      else if (e.kind === 'bumper' || e.kind === 'flipper') own.bumpers++
      else if (e.kind === 'pad' || e.kind === 'rocket') own.boosts++
      else if (e.kind === 'trickLand') own.boosts++
      else if (e.kind === 'horn') own.honks++
      else if (e.kind === 'bump') {
        own.bonks++
        // Both of them say ouch.
        if (e.a !== e.seat && this.deeds[e.a]) this.deeds[e.a].bonks++
      } else if (e.kind === 'wall' || e.kind === 'crash') own.bonks++
      else if (e.kind === 'struck') {
        own.knocks++
        if (e.a !== e.seat && this.deeds[e.a]) this.deeds[e.a].hits++
      }
    }
    for (const kart of race.karts) {
      if (kart.finish !== null || kart.retired) continue
      const own = this.deeds[kart.seat]
      const k = gp.karts.find((k) => k.seat === kart.seat)
      if (!k) continue
      if (k.mode === 'glide' || k.mode === 'air') own.air++
      if (k.mode === 'swim') own.swim++
      if (k.mode === 'rail') own.rails++
      if (k.small !== undefined) own.tiny++
      const place = rank(race, kart)
      if (place === 1) own.lead++
      // Everyone jostles on the first straight. Start counting after that.
      if (race.tick > 900) {
        this.last[kart.seat] = Math.max(this.last[kart.seat], place)
        own.climb = this.last[kart.seat] - place
      }
    }
  }

  awards(humans: readonly number[]): TourAward[] {
    return tourAwards([{ deeds: this.deeds, humans: [...humans] }])
  }
}
