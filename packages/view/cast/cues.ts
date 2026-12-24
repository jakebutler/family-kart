/**
 * Small things that drivers do with their hands while they race. Each runs from
 * 0 to 1, and hands go back to the wheel when it is over.
 */
export const CUES = [
  /** Shakes a fist at somebody. */
  'fist',
  'wave',
  /** Yes! */
  'pump',
  /** Beckons like a lucky cat. */
  'beckon',
  'salute',
  /** Holds on to a hat. */
  'hat',
  /** Holds its nose. */
  'nose',
  'yawn',
  // From here on with both hands.
  /** Hides under them. */
  'cover',
  /** Beats the wheel. */
  'thump',
  /** Lets go of everything where nothing weighs anything. */
  'float',
  /** Hands up, as on a roller coaster. */
  'whee',
  /** Applauds. */
  'clap',
  // And these without any.
  /** Leans out into the wind, as dogs do. */
  'lean',
  /** Hangs its head, and shakes it. */
  'sulk',
  /** Looks up at something huge. */
  'awe',
] as const
export type Cue = (typeof CUES)[number]
export type Cues = Record<Cue, number>
export const noCues = () => Object.fromEntries(CUES.map((c) => [c, 0])) as Cues
/** Those for which one hand is enough. */
export const ONE_HANDED = CUES.slice(0, CUES.indexOf('cover'))
