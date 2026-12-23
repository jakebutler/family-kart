// Made by tools/gp-sight.mjs. Do not edit.
import type { CourseSight } from '../sight'

import { falls } from './falls'

/**
 * What can be seen from where, by course. A course without a table, or one
 * that changed since, is drawn in full.
 */
export const SIGHTS: Record<string, CourseSight | undefined> = {
  falls,
}
