import type { ArenaDef, ArenaKey } from '../types'
import { FORT } from './fort'
import { MANTEL } from './mantel'
import { PARK } from './park'

export const ARENAS: Record<ArenaKey, ArenaDef> = {
  park: PARK,
  fort: FORT,
  mantel: MANTEL,
}
