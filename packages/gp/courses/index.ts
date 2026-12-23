import type { GpCourse } from '../types'
import { fallsCourse } from './falls'
import { franciscoCourse } from './francisco'
import { lindsayCourse } from './lindsay'
import { longbeachCourse } from './longbeach'
import { rosemaryCourse } from './rosemary'
import { segundoCourse } from './segundo'

/** Every Grand Prix course, by the key that the lobby and the phones use. */
export const COURSES: Record<string, GpCourse> = {
  falls: fallsCourse,
  lindsay: lindsayCourse,
  francisco: franciscoCourse,
  longbeach: longbeachCourse,
  segundo: segundoCourse,
  rosemary: rosemaryCourse,
}

export const isGpCourse = (key: string) => Object.hasOwn(COURSES, key)
