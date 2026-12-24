import type { ArenaKey } from '../../../battle'
import type { ArenaLook } from '../site'
import { FORT_LOOK } from './fort'
import { MANTEL_LOOK } from './mantel'
import { PARK_LOOK } from './park'

export const LOOKS: Record<ArenaKey, ArenaLook> = {
  park: PARK_LOOK,
  fort: FORT_LOOK,
  mantel: MANTEL_LOOK,
}
