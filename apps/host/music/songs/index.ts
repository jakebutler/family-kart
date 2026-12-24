import type { Song } from '../score'
import { fort, mantel, park } from './battles'
import { falls } from './falls'
import { francisco } from './francisco'
import { lindsay } from './lindsay'
import { longbeach } from './longbeach'
import { rosemary } from './rosemary'
import { segundo } from './segundo'
import { cup, deck, menu, podium } from './stage'

/** The tune of every course and arena, by its key. */
export const songs = {
  falls,
  lindsay,
  francisco,
  longbeach,
  segundo,
  rosemary,
  park,
  fort,
  mantel,
} satisfies Record<string, Song>
/** The tunes of the screens between races. */
export const scenes = { menu, cup, deck, podium } satisfies Record<string, Song>
export const allSongs: Song[] = [
  ...Object.values(songs),
  ...Object.values(scenes),
]
