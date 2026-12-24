import { KIND } from '../../packages/view/gp/mesh'
import type { Props } from '../gp-props'

/** A colour that suits each surface. */
export const KIND_PAINTS: Record<keyof typeof KIND, string> = {
  road: '#5b5f70',
  leaf: '#4fae3c',
  rock: '#8d7a63',
  wood: '#b07a45',
  plain: '#e8523f',
  snow: '#f2f7ff',
  wet: '#4a4e5e',
  brick: '#b4563c',
  tile: '#2f9fb0',
  metal: '#b9c2cc',
  glass: '#ffd98a',
  sand: '#e7cf96',
  foam: '#5fb8c8',
  stucco: '#f0dcc0',
  gloss: '#e23b3b',
  room: '#e8dcc8',
  concrete: '#b9b4a8',
  bark: '#7a5a40',
  planks: '#b07a45',
  roof: '#b8603c',
  hedge: '#4f8a2c',
  fabric: '#c9493a',
  cardboard: '#c39a68',
  rubber: '#26262a',
  peel: '#f58a1c',
  carpet: '#7a4f9a',
  candy: '#f58ab8',
  dirt: '#a8763f',
  plaster: '#e9dcc4',
  chrome: '#dfe4ea',
  lawn: '#5f9a35',
  foliage: '#5fa83a',
  straw: '#d9b75c',
  steel: '#b8bec4',
  flute: '#c39a68',
  foil: '#d8b04a',
  tape: '#a87a44',
  bulb: '#ffcf6a',
}

/** Every surface, as a slab, a wall and a lump. */
export const PROPS: Props = Object.fromEntries(
  (Object.keys(KIND) as (keyof typeof KIND)[]).map((name, i) => [
    name,
    (b) => {
      const paint = KIND_PAINTS[name]
      b.kind = KIND[name]
      b.phase = 0.3
      b.box(paint, 0, 0.1, 0, 7, 0.2, 6)
      b.box(paint, -1, 1.7, -0.8, 2.6, 3, 2.4, { y: 0.4 })
      b.lump(paint, 1.9, 1.1, 1.2, 1, 1, 1, i, 1)
    },
  ]),
)
