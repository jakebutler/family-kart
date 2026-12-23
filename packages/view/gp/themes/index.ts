import type { Theme } from '../theme'
import { falls } from './falls'
import { francisco } from './francisco'
import { lindsay } from './lindsay'
import { longbeach } from './longbeach'
import { rosemary } from './rosemary'
import { segundo } from './segundo'

/** What each course looks like, by the key of its track. */
export const THEMES: Record<string, Theme> = {
  falls,
  lindsay,
  francisco,
  longbeach,
  segundo,
  rosemary,
}

export function themeOf(key: string) {
  const theme = THEMES[key]
  if (!theme) throw Error(`No Grand Prix scenery for "${key}".`)
  return theme
}
