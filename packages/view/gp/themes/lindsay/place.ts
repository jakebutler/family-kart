// Where things stand in Lindsay, and the colours they share.
import { hash } from '../../mesh'
import type { Site, Stage } from '../../stage'

export {
  AISLE,
  CANVAS,
  FORK,
  FORKLIFT,
  GAP,
  GROVE,
  GUARD,
  HALL,
  JUICER,
  PACKER,
  PLAZA,
  POND,
  RAILWAY,
  RUN,
  STAMPS,
  TRACTOR,
  TREES,
  FIRST_TREE,
} from '../../../../gp/courses/lindsay'

export const INK = '#2a2430'
export const ORANGE = '#ff8a1e'
export const PEEL = '#f2700f'
export const LEAF = '#4f9a3a'
export const WHITE = '#fffaf0'
export const CREAM = '#fff3dc'
export const RED = '#e5382f'
export const MINT = '#8fd3b6'
export const GREEN = '#2f7f5e'
export const YOLK = '#ffc531'
export const RUST = '#c8502f'
export const TIMBER = ['#d9a865', '#c99654', '#e2b676', '#bf8b4b'] as const
/** Old boards that have carried water for a century. */
export const STAVES = ['#b07a45', '#a56f3d', '#bd8650', '#996536'] as const

/** The shed of the packing house: from door to door, and how high. */
export const SHED = { s0: 166, s1: 354, half: 13.8, eave: 9.4, ridge: 13.6 }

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
