import type { Theme } from '../../theme'
import { block } from './blocks'
import { build, CLEARINGS } from './build'
import { cast } from './cast'
import { plant } from './flora'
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
  ground,
  deck,
  block,
  clearings: CLEARINGS,
  plant,
  build,
  cast,
  water,
  sky,
}
