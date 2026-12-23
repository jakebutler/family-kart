// Made by tools/gp-sight.mjs. Do not edit.
import type { CourseSight } from '../sight'

import { falls } from './falls'
import { lindsay } from './lindsay'
import { longbeach } from './longbeach'
import { segundo } from './segundo'

/** The same without a download. For `gp/all.ts`. */
export const ALL_SIGHTS: Record<string, CourseSight> = {
  falls,
  lindsay,
  longbeach,
  segundo,
}
