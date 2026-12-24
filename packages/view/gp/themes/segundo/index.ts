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
import { cast } from './cast'
import { debris } from './debris'
import { fx } from './fx'
import { jumbo } from './jumbo'
import { runway } from './launch'
import { mag, orbit } from './orbit'
import { sky } from './sky'
import { terminal } from './terminal'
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
  build: [terminal, jumbo, runway, ...orbit],
  mag,
  toys: { debris },
  cast,
  fx,
  water,
  sky,
}
