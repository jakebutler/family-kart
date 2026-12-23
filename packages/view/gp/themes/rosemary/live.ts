// What the drivers do right now, for those who watch them. It is written by the
// effects once a frame and only ever read by scenery.
import type { GpKart } from '../../../../gp/types'

export const live = {
  karts: [] as GpKart[],
  /** Seconds since a kart last hit a home run, or scored in the goal. */
  homer: 99,
  goal: 99,
}

/** Metres raced, for sorting. */
export const raced = (k: GpKart) => k.lap * 1260 + k.wrapS

/** The kart that is nearest before a station, and how far it has to go. */
export function coming(
  s: number,
  reach: number,
  only?: (k: GpKart) => boolean,
) {
  let best = reach
  let hit: GpKart | undefined
  for (const k of live.karts) {
    const d = s - k.wrapS
    if (d > -reach && Math.abs(d) < Math.abs(best) && (!only || only(k))) {
      best = d
      hit = k
    }
  }
  return hit ? best : undefined
}
