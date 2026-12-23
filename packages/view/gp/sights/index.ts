// Made by tools/gp-sight.mjs. Do not edit.
import type { CourseSight } from '../sight'

/**
 * What can be seen from where, by course. A course without a table, or one
 * that changed since, is drawn in full.
 */
export const SIGHTS: Record<string, () => Promise<CourseSight>> = {
  falls: async () => (await import('./falls')).falls,
  lindsay: async () => (await import('./lindsay')).lindsay,
  longbeach: async () => (await import('./longbeach')).longbeach,
  segundo: async () => (await import('./segundo')).segundo,
}
