import type { ArenaDef } from '../../../../battle'

/**
 * Each quarter of the fort has a colour, a rug and a giant thing of cardboard
 * that stands above the walls, so that people know where they are.
 */
export type Corner = {
  key: 'castle' | 'rocket' | 'lighthouse' | 'dinosaur'
  /** Which way it lies from the middle. */
  sx: number
  sz: number
  /** Its paint, a lighter one and a darker one. */
  hue: string
  pale: string
  deep: string
  /** Bulbs on its strings, and the light that they throw. */
  bulbs: readonly string[]
  lamp: string
}

export const CORNERS: readonly Corner[] = [
  {
    key: 'castle',
    sx: -1,
    sz: -1,
    hue: '#d8392c',
    pale: '#ff9a80',
    deep: '#8f1f1a',
    bulbs: ['#ff4a34', '#ffd9a0', '#ff7a5a'],
    lamp: '#ff9468',
  },
  {
    key: 'rocket',
    sx: 1,
    sz: -1,
    hue: '#2f6fd6',
    pale: '#9cc8ff',
    deep: '#1b3b86',
    bulbs: ['#4aa8ff', '#e6f2ff', '#7fd0ff'],
    lamp: '#86b8ff',
  },
  {
    key: 'lighthouse',
    sx: 1,
    sz: 1,
    hue: '#f0a01e',
    pale: '#ffdf8a',
    deep: '#a8620c',
    bulbs: ['#ffb52e', '#fff0c0', '#ff8f2a'],
    lamp: '#ffc266',
  },
  {
    key: 'dinosaur',
    sx: -1,
    sz: 1,
    hue: '#3fa050',
    pale: '#a8e08a',
    deep: '#1f6132',
    bulbs: ['#4fe07a', '#f2ffd8', '#b8f060'],
    lamp: '#a4e88c',
  },
]

/** Light of the middle, where she sleeps. */
export const MIDDLE_LAMP = '#ffb27c'

export const cornerAt = (x: number, z: number) =>
  CORNERS.find((c) => c.sx === (x < 0 ? -1 : 1) && c.sz === (z < 0 ? -1 : 1))!

/** 0 in the middle, 1 well inside a corner. */
export function depthOf(def: ArenaDef, x: number, z: number) {
  const [r] = def.rooms
  const u = Math.abs(x) / r.hx
  const v = Math.abs(z) / r.hz
  return Math.min(1, Math.max(0, Math.hypot(u, v) * 1.25 - 0.28))
}
