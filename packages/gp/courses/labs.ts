import type { GpCourse } from '../types'
import { lab1Course } from './lab1'
import { lab2Course } from './lab2'
import { lab3Course } from './lab3'

/** Courses for trying things out. No menu lists them. */
export const LABS: Record<string, GpCourse> = {
  lab1: lab1Course,
  lab2: lab2Course,
  lab3: lab3Course,
}
