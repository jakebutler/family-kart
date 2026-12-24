import type { Tape } from './dsp'
import { crowds } from './recipes-crowd'
import { driving } from './recipes-driving'
import { rides } from './recipes-rides'
import { show } from './recipes-show'
import { world } from './recipes-world'

/** How to make one sound. */
export type Recipe = {
  seconds: number
  /** Loudness next to the others, in dB. A full boost is 0, a menu click -9. */
  loud: number
  /** Goes on for as long as somebody asks for it. */
  loop?: boolean
  stereo?: boolean
  rate?: number
  /** How many different ones there are, so that it never sounds like a machine. */
  takes?: number
  /** Written in C. It is played in the key of the music. */
  tuned?: boolean
  /** Which part of the mix it belongs to. */
  bus?: 'effects' | 'voices' | 'ambience' | 'menu'
  /** Lowers the music for a moment: how much of it is left. */
  duck?: number
  /** Seconds before the same sound may start again. */
  gap?: number
  /** Footsteps: the tenth in a row counts as much as the first. */
  steps?: boolean
  make: (t: Tape, take: number) => void
}

const all = {
  ...driving,
  ...rides,
  ...crowds,
  ...world,
  ...show,
} satisfies Record<string, Recipe>

/** Every sound of the game. */
export type SoundName = keyof typeof all
export const recipes: Record<SoundName, Recipe> = all
export const soundNames = Object.keys(all) as SoundName[]
