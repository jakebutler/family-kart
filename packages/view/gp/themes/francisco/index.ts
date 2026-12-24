import type { Theme } from '../../theme'
import { block } from './blocks'
import { build, CLEARINGS, plant } from './build'
import { cables } from './bridge'
import { cast } from './cast'
import { festive } from './festive'
import { fx } from './fx'
import {
  deck,
  ground,
  land,
  look,
  MOSS,
  LAWN,
  rail,
  spans,
  verge,
} from './road'
import { shoji } from './machines'
import { STONE } from './palette'
import { sky } from './sky'
import { water } from './water'

export const francisco: Theme = {
  key: 'francisco',
  land,
  tones: {
    grass: LAWN,
    woods: MOSS,
    rock: STONE,
    cliff: ['#5f6b7c', '#6b7788', '#566273', '#76818f'],
  },
  look,
  verge,
  rail,
  spans,
  cables,
  ground,
  deck,
  block,
  clearings: CLEARINGS,
  plant,
  build,
  cast,
  fx,
  toys: { crate: shoji },
  festive,
  water,
  sky,
}
