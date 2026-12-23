import { gpAllowed } from './gp-flag'

/** What the menus say about each Grand Prix course, in the order they show. */
export const gpCourses = {
  falls: {
    name: 'Snoqualmie Falls GP',
    place: 'Snoqualmie',
    tease: 'Shoot the rapids and fly off the falls',
    color: '#5fe0c0',
  },
  lindsay: {
    name: 'Citrus Crossing GP',
    place: 'Lindsay',
    tease: 'Dodge giant oranges before the big freeze',
    color: '#ffa531',
  },
  francisco: {
    name: 'Japantown GP',
    place: 'San Francisco',
    tease: 'Climb the pagoda, glide by the Golden Gate',
    color: '#ff8fc4',
  },
  longbeach: {
    name: 'Retro Row GP',
    place: 'Long Beach',
    tease: 'Ride the coaster, the ship and the big wave',
    color: '#ff6f91',
  },
  segundo: {
    name: 'Jetstream Junction GP',
    place: 'El Segundo',
    tease: 'Race through a jumbo jet and take off',
    color: '#6fc6ff',
  },
  rosemary: {
    name: 'Rosemary Row GP',
    place: 'Murrieta',
    tease: 'Beat a giant goalkeeper, hit a home run',
    color: '#a5e34f',
  },
} as const

export type GpKey = keyof typeof gpCourses
export const gpKeys = Object.keys(gpCourses) as GpKey[]

/** The same answer as `isGpCourse`, without loading the courses themselves. */
export const isGpKey = (key: string): key is GpKey =>
  Object.hasOwn(gpCourses, key)

/** Is this course raced as a Grand Prix? Never with the engine switched off. */
export const gpOn = (key: string): key is GpKey => isGpKey(key) && gpAllowed()

/**
 * Which course a saved or typed key means today. Evergreen Rally and Snoqualmie
 * Falls GP stand in for each other when the engine is switched on or off.
 */
export function gpRename(key: string, allowed = gpAllowed()) {
  if (allowed && key === 'snoqualmie') return 'falls'
  if (!allowed && key === 'falls') return 'snoqualmie'
  return key
}
