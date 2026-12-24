import type { Theme } from '../../theme'
import {
  ground,
  land,
  look,
  rail,
  rooms,
  SLAB,
  spans,
  verge,
  LAWN,
} from './ground'
import { debris } from './debris'
import { mag, orbit } from './orbit'
import { sky } from './sky'
import { water } from './water'

export const segundo: Theme = {
  key: 'segundo',
  land,
  tones: {
    grass: LAWN,
    woods: LAWN,
    rock: ['#d6b27a', '#c9a36b', '#dfbd87'],
    cliff: SLAB,
  },
  look,
  verge,
  rail,
  spans,
  rooms,
  ground,
  clearings: [],
  block: () => true,
  plant() {},
  build: [...orbit],
  mag,
  toys: { debris },
  cast: () => ({ actors: [], pose() {} }),
  water,
  sky,
}
