import type { Theme } from '../theme'
import { falls } from './falls'

/** What each course looks like, by the key of its track. */
export const THEMES: Record<string, Theme> = { falls }

export function themeOf(key: string) {
  const theme = THEMES[key]
  if (!theme) throw Error(`No Grand Prix scenery for "${key}".`)
  return theme
}
