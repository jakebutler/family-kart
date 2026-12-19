import type { Race } from '../sim'
import type { Input } from '../contracts'
import type { GpTrack } from './types'

export function stepItems(
  _race: Race,
  _inputs: ReadonlyMap<number, Input>,
  _track: GpTrack,
) {}

export function useItem(_race: Race, _seat: number, _back = false) {}
