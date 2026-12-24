import type { GpCourse } from '../types'
import { lab1Course } from './lab1'

/** Courses for trying things out. No menu lists them. */
export const LABS: Record<string, GpCourse> = {
  lab1: lab1Course,
}
