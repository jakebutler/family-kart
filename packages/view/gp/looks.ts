import type { CourseSight } from './sight'
import { SIGHTS } from './sights'
import { loadTheme } from './themes'

/**
 * Fetches what one course looks like, before its `GpWorld` is built: its theme
 * and the list of what can be seen from where.
 */
export async function loadLook(key: string) {
  const [, sight] = await Promise.all([loadTheme(key), SIGHTS[key]?.()])
  if (sight) here.set(key, sight)
}

const here = new Map<string, CourseSight>()

/** Makes these lists known without a download. For `all.ts`. */
export function keepSights(sights: Record<string, CourseSight>) {
  for (const [key, sight] of Object.entries(sights)) here.set(key, sight)
}

/** A course without a list, or one that changed since, is drawn in full. */
export const sightOf = (key: string) => here.get(key)
