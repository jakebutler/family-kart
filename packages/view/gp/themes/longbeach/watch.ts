import type { GpKart, GpTrack } from '../../../../gp/types'

/** The karts on a course, for a cast that keeps company with them. */
export const karts = new WeakMap<GpTrack, readonly GpKart[]>()

/** Where Jojo surfs, so that somebody can hold a lamp for her. */
export const surfing = new WeakMap<
  GpTrack,
  { x: number; y: number; z: number; on: boolean }
>()

/** Places where something has just gone through the wall of the wave. */
export const splashes: { x: number; y: number; z: number; big: number }[] = []
