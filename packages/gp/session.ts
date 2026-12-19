import type { GpTrack } from './types'

let current: GpTrack | null = null

export function setGpTrack(track: GpTrack | null) {
  current = track
}

export function gpTrack(): GpTrack | null {
  return current
}
