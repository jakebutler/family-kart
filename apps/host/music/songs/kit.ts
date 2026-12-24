import type { Voice } from '../../sound/instruments'
import type { Lead, Part, Section } from '../score'

/** One player: who, how loud, what, and anything else about it. */
export const p = (
  voice: Voice,
  level: number,
  line: string,
  more?: Partial<Part>,
): Part => ({ voice, level, line, ...more })
/** Who sings, how loud, how many semitones up, and from which side. */
export const l = (voice: Voice, level: number, shift = 0, pan = 0): Lead => ({
  voice,
  level,
  shift,
  pan,
})
/** A section on top of a rhythm group that several of them share. */
export const on = (
  band: readonly Part[],
  s: Omit<Section, 'parts'> & { parts?: readonly Part[] },
): Section => ({ ...s, parts: [...band, ...(s.parts ?? [])] })
/** The same players without some of them. */
export const without = (band: readonly Part[], ...out: Voice[]) =>
  band.filter((q) => !out.includes(q.voice))

/** What everybody with a star hears on top of the song. */
export const sparkle: readonly Part[] = [
  p('arp', 0.42, '5678876556788765', { hold: 1.4, pan: -0.45 }),
  p('glock', 0.34, '8...7...8...7...', { shift: 12, pan: 0.5, hold: 4 }),
  p('clap', 0.5, '....x.......x...'),
  p('open', 0.5, '..x...x...x...x.', { pan: 0.3 }),
]
