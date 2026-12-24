import type { GpCourse } from '../types'
import { lab2Course } from './lab2'

/**
 * Courses that show the new ways to move, for tools and tests. They are in no
 * menu.
 */
export const LABS: Record<string, GpCourse> = {
  lab2: lab2Course,
}
