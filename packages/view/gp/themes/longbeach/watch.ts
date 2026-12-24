import type { GpKart, GpTrack } from '../../../../gp/types'

/** The karts on a course, for a cast that keeps company with them. */
export const karts = new WeakMap<GpTrack, readonly GpKart[]>()
