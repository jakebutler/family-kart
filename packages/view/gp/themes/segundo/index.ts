import type { Theme } from '../../theme'
import { ground, land, look, rail, SLAB, spans, verge, LAWN } from './ground'
import { cast } from './cast'
import { festive } from './festive'
import { fx } from './fx'
import { sky } from './sky'
import { water } from './water'
import { block, build, CLEARINGS, deck } from './places'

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
  ground,
  clearings: CLEARINGS,
  deck,
  block,
  plant() {},
  build,
  cast,
  water,
  sky,
  festive,
  fx,
}
