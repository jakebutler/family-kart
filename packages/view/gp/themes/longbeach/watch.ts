import type { GpTrack } from '../../../../gp/types'

/**
 * What the actors know of the race. The effects see the karts and write it
 * down here; nothing in the simulation reads it.
 */
export type Watch = {
  /** Station of whoever comes to the top of the big drop next, or 0. */
  climb: number
  /** Station of whoever rides the wave, and when he was last seen there. */
  surf: number
  seen: number
}
const all = new WeakMap<GpTrack, Watch>()

export function watchOf(track: GpTrack): Watch {
  let w = all.get(track)
  if (!w) all.set(track, (w = { climb: 0, surf: 0, seen: -99 }))
  return w
}
