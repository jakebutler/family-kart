import type { Song } from '../score'
import { flourishOf } from './flourish'
import { fort, mantel, park } from './battles'
import { falls } from './falls'
import { francisco } from './francisco'
import { lindsay } from './lindsay'
import { longbeach } from './longbeach'
import { rosemary } from './rosemary'
import { segundo } from './segundo'
import { cup, deck, menu, podium, title } from './stage'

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
export const scenes = { title, menu, cup, deck, podium } satisfies Record<
  string,
  Song
>
/** The opening of each course, while the camera flies over it. */
export const flourishes: Record<string, Song> = Object.fromEntries(
  Object.entries(songs).map(([key, song]) => [key, flourishOf(key, song)]),
)
export const allSongs: Song[] = [
  ...Object.values(songs),
  ...Object.values(flourishes),
  ...Object.values(scenes),
]
