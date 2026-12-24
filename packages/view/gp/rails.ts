import { KIND } from './mesh'
import type { Rail } from './theme'

const RED = '#e5382f'
const CREAM = '#fff3dc'
const PARTY = ['#1f8bd6', '#ffc531', '#e5382f', '#2fae5e', '#fff3dc']

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

const board = (color: string): Rail => ({
  style: 'board',
  beams: [
    { y0: 0.12, y1: 0.8, thick: 0.18, color },
    { y0: 0.8, y1: 0.9, thick: 0.28, color: '#fff8e8' },
  ],
  far: [{ y0: 0.12, y1: 0.9, thick: 0.18, color }],
})
const boards = PARTY.map(board)
const arrows = [CREAM, RED].map((color): Rail => ({
  style: 'arrows',
  trim: RED,
  beams: [
    { y0: 0.1, y1: 1.05, thick: 0.22, color },
    { y0: 1.05, y1: 1.18, thick: 0.3, color: '#2a3350' },
  ],
  far: [{ y0: 0.1, y1: 1.05, thick: 0.22, color }],
}))

/** A smooth concrete barrier, or a painted wall. */
const block = (color: string, cap: string, high = 0.95): Rail => ({
  style: 'jersey',
  beams: [
    { y0: 0, y1: high * 0.4, thick: 0.62, color },
    { y0: high * 0.4, y1: high, thick: 0.34, color },
    { y0: high, y1: high + 0.1, thick: 0.4, color: cap },
  ],
  far: [{ y0: 0, y1: high + 0.1, thick: 0.4, color }],
})

/** Fences to choose from. Each piece is four metres long. */
export const RAILS = {
  /** Farm fence. */
  wood: {
    kind: KIND.wood,
    beams: [
      { y0: 0.62, y1: 0.82, thick: 0.12, color: '#caa06a' },
      { y0: 0.24, y1: 0.42, thick: 0.1, color: '#b48a58' },
    ],
    post: { color: '#7d5233', wide: 0.22, high: 1.1, y: 0.35, out: 0.12 },
    far: [{ y0: 0.3, y1: 0.82, thick: 0.1, color: '#b98f5c' }],
  } as Rail,
  /** Bridge rail with a post at every piece. */
  trestle: {
    kind: KIND.wood,
    beams: [
      { y0: 0.95, y1: 1.12, thick: 0.16, color: '#d9a05f' },
      { y0: 0.45, y1: 0.58, thick: 0.1, color: '#a8703f' },
    ],
    post: { color: '#8f5a33', wide: 0.2, high: 1.15, y: 0.55 },
    far: [{ y0: 0.5, y1: 1.12, thick: 0.12, color: '#c08a50' }],
  } as Rail,
  /** Red and white, for the outside of a corner. */
  arrows: (i: number) => arrows[(i >> 1) % 2],
  /** Bright boards beside a crowd. */
  party: (i: number) => boards[Math.floor(hash(i * 1.37) * 5) % 5],
  /** Galvanised crash barrier. */
  metal: {
    style: 'guard',
    beams: [
      { y0: 0.42, y1: 0.76, thick: 0.12, color: '#c4ccd4' },
      { y0: 0.54, y1: 0.64, thick: 0.18, color: '#8f9aa6' },
    ],
    post: { color: '#77828e', wide: 0.16, high: 0.95, y: 0.35, out: 0.12 },
    far: [{ y0: 0.42, y1: 0.76, thick: 0.12, color: '#b4bdc6' }],
  } as Rail,
  /** Painted tube rail of a ship, pier or promenade. */
  tube: (color: string, post = color): Rail => ({
    style: 'pipes',
    beams: [
      { y0: 1, y1: 1.1, thick: 0.1, color },
      { y0: 0.66, y1: 0.73, thick: 0.07, color },
      { y0: 0.33, y1: 0.4, thick: 0.07, color },
    ],
    post: { color: post, wide: 0.12, high: 1.2, y: 0.5 },
    far: [{ y0: 0.6, y1: 1.1, thick: 0.08, color }],
  }),
  picket: (color = '#fffaf0'): Rail => ({
    style: 'picket',
    kind: KIND.wood,
    beams: [
      { y0: 0.08, y1: 0.92, thick: 0.06, color },
      { y0: 0.7, y1: 0.8, thick: 0.14, color },
    ],
    post: { color, wide: 0.18, high: 1.3, y: 0.5 },
    far: [{ y0: 0.08, y1: 0.92, thick: 0.08, color }],
  }),
  hedge: (color = '#3f8a3c', top = '#57a84a'): Rail => ({
    style: 'hedge',
    kind: KIND.leaf,
    beams: [
      { y0: -0.1, y1: 0.95, thick: 0.9, color },
      { y0: 0.95, y1: 1.12, thick: 0.7, color: top },
    ],
    far: [{ y0: -0.1, y1: 1.1, thick: 0.8, color }],
  }),
  block,
}
