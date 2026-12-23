import type { GpCourse } from '../types'
import { fallsCourse } from './falls'

/** Every Grand Prix course, by the key that the lobby and the phones use. */
export const COURSES: Record<string, GpCourse> = {
  falls: fallsCourse,
}

export const isGpCourse = (key: string) => Object.hasOwn(COURSES, key)
