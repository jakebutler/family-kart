import { pushEvent } from '../physics'
import type { GpKart, GpState, GpTrack } from '../types'

/** Karts are the size of toys here. The world is built bigger, that is all. */
export type GpSmall = { s0: number; s1: number }

type Sized = Pick<GpTrack, 'small'>

/** Which toy-size stretch a station is in, or -1. */
export function smallIndex(track: Sized, s: number) {
  const list = track.small
  if (list)
    for (let i = 0; i < list.length; i++) {
      const { s0, s1 } = list[i]
      if (s0 < s1 ? s >= s0 && s < s1 : s >= s0 || s < s1) return i
    }
  return -1
}

/** Are karts the size of toys at this station? */
export const smallAt = (track: Sized, s: number) => smallIndex(track, s) >= 0

/** Zaps a kart that crosses an end of such a stretch. */
export function resize(track: GpTrack, gp: GpState, k: GpKart, tick: number) {
  if (k.mode === 'rescue') return
  const now = smallIndex(track, k.wrapS)
  const was = k.small ?? -1
  if (now === was) return
  k.small = now < 0 ? undefined : now
  pushEvent(gp, tick, now < 0 ? 'grow' : 'shrink', k.seat, Math.max(now, was))
}
