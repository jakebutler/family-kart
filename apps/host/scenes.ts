// What the menus show and say about every place to drive. The photos are made
// with `npm run cards`. A place without one gets its drawing.
import type { ArenaKey } from '../../packages/battle/types'
import { arenas, arenaScene } from './arena-art'
import { scene } from './gp-art'
import { gpCourses, gpOn, plainName, type GpKey } from './gp-courses'
import type { Note } from './paper'
import { postcard } from './postcards'
import { titleOf } from './setup'

const photos = import.meta.glob<string>('./pictures/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
const photo = (name: string, drawing: () => string) => {
  const src = photos[`./pictures/${name}.webp`]
  return src ? `<img class="scene" src="${src}" alt="" />` : drawing()
}

export const coursePicture = (key: GpKey) => photo(key, () => scene(key))
export const arenaPicture = (key: ArenaKey) => photo(key, () => arenaScene(key))
const SNOW = 'Short and easy. Good for a first try'

/** One place, for the chosen card in the lobby and for the paper before a race. */
export function noteOf(key: string): Note {
  if (gpOn(key)) {
    const { place, tease } = gpCourses[key]
    return {
      place,
      title: plainName(key),
      trick: tease,
      picture: coursePicture(key),
    }
  }
  return {
    place: key === 'snow' ? 'Practice' : 'Family circuit',
    title: titleOf(key),
    trick: key === 'snow' ? SNOW : 'Three laps with everyone you love',
    picture: photo(key, () => postcard(key)),
  }
}

export function arenaNote(key: ArenaKey): Note {
  const { name, place, tease } = arenas[key]
  return { place, title: name, trick: tease, picture: arenaPicture(key) }
}

/** Three small pictures of places nobody has chosen yet. */
export const luckyPicture = () =>
  `<span class="lucky">${(Object.keys(arenas) as ArenaKey[])
    .map((k) => `<i>${arenaPicture(k)}</i>`)
    .join('')}<b>?</b></span>`

/** A strip of the courses of a cup. */
export const stripPicture = (route: readonly GpKey[]) =>
  `<span class="strip" style="--n:${route.length}">${route
    .map((k) => `<i>${coursePicture(k)}</i>`)
    .join('')}</span>`

/** Fetches the photos while nobody waits for them. */
export function warmPictures() {
  for (const src of Object.values(photos)) new Image().src = src
}

/** A card for each arena, and one for those who want to be surprised. */
export const arenaCards = (selected: ArenaKey | 'surprise') =>
  (Object.keys(arenas) as ArenaKey[])
    .map((key) => {
      const { name, place, tease, color } = arenas[key]
      return `<button class="choice grand arena" id="arena-${key}" data-arena="${key}" style="--tint:${color}" aria-pressed="${key === selected}">
 <div class="picture">${arenaPicture(key)}</div><em>${place}</em>
 <div class="title"><strong>${name}</strong><span>${tease}</span></div></button>`
    })
    .join('') +
  `<button class="choice grand arena" id="arena-surprise" data-arena="surprise" style="--tint:#ffbf2e" aria-pressed="${selected === 'surprise'}">
 <div class="picture">${luckyPicture()}</div><em>Another one each time</em>
 <div class="title"><strong>Surprise me</strong><span>Nobody knows where you go next</span></div></button>`
