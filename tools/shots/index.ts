import { falls } from './falls'
import { francisco } from './francisco'
import { lindsay } from './lindsay'
import { longbeach } from './longbeach'
import { rosemary } from './rosemary'
import { segundo } from './segundo'
import type { ShotList } from './shot'

/** Places worth looking at, for each course. */
export const SHOT_LISTS: Record<string, ShotList | undefined> = {
  falls,
  lindsay,
  francisco,
  longbeach,
  segundo,
  rosemary,
}
