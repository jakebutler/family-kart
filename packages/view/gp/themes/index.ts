import type { Theme } from '../theme'

/**
 * What each course looks like, by the key of its track. Each is a download of
 * its own, so that a screen fetches only the course that it shows.
 */
const THEMES: Record<string, () => Promise<Theme>> = {
  falls: async () => (await import('./falls')).falls,
  lindsay: async () => (await import('./lindsay')).lindsay,
  francisco: async () => (await import('./francisco')).francisco,
  longbeach: async () => (await import('./longbeach')).longbeach,
  segundo: async () => (await import('./segundo')).segundo,
  rosemary: async () => (await import('./rosemary')).rosemary,
}

const here = new Map<string, Theme>()

/** Makes themes known without a download. For `all.ts`. */
export function keepThemes(themes: Record<string, Theme>) {
  for (const [key, theme] of Object.entries(themes)) here.set(key, theme)
}

export async function loadTheme(key: string) {
  const load = THEMES[key]
  if (load && !here.has(key)) here.set(key, await load())
  return themeOf(key)
}

/** The theme of a course that was loaded before. */
export function themeOf(key: string) {
  const theme = here.get(key)
  if (theme) return theme
  throw Error(
    THEMES[key]
      ? `Load the scenery for "${key}" first: loadTheme, or import gp/all.`
      : `No Grand Prix scenery for "${key}".`,
  )
}
