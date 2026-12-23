// Where things stand in Lindsay, and the colours they share.
import { hash, KIND } from '../../mesh'
import type { Site, Stage } from '../../stage'

export const INK = '#2a2430'
export const ORANGE = '#ff8a1e'
export const PEEL = '#f2700f'
export const LEAF = '#4f9a3a'
export const WHITE = '#fffaf0'
export const CREAM = '#fff3dc'
export const RED = '#e5382f'
export const TIMBER = ['#d9a865', '#c99654', '#e2b676', '#bf8b4b'] as const

/** Stations of the course that scenery hangs on. */
export const LIP = 541
export const FLUME = 668
export const SLIDE = 766
export const RAIL = 1184
/** The packing house. */
export const HALL = { s0: 168, s1: 270, half: 13.8, eave: 12.4, ridge: 18.4 }

/** Metres east and north of the start line, facing a compass direction. */
export function spot(stage: Stage, e: number, n: number, face = 180): Site {
  const { p } = stage.land.nearest(e, -n)
  return {
    x: e,
    y: stage.land.height(e, -n),
    z: -n,
    yaw: ((face - 180) * Math.PI) / 180,
    s: p.s,
    p,
  }
}

export const pickOf = <V>(list: readonly V[], n: number) =>
  list[Math.floor(hash(n) * list.length) % list.length]

/** Surfaces. Until the richer ones arrive they fall back to plain paint. */
export const K = {
  brick: KIND.plain,
  tile: KIND.plain,
  stucco: KIND.plain,
  metal: KIND.plain,
  gloss: KIND.plain,
  glass: KIND.plain,
  snow: KIND.plain,
  sand: KIND.rock,
  wet: KIND.road,
  ...KIND,
}
