import { ROSEMARY } from '../../../../gp/courses/rosemary'
import { KIND } from '../../mesh'
import type { Theme } from '../../theme'
import { cast } from './cast'
import { clay } from './clay'
import { creek, leg } from './creek'
import { drain, pier } from './drain'
import { plant } from './flora'
import { festive } from './festive'
import { fx } from './fx'
import { land, look, rail, verge } from './ground'
import { house } from './house'
import { indoors } from './indoors'
import { kids } from './kids'
import { CHALK, LAWN, MEADOW, MUD } from './palette'
import { fixtures, park } from './park'
import { porches } from './porches'
import { sandbox } from './sandbox'
import { sky } from './sky'
import { hedge, street, TERRACE } from './street'
import { poolWater, yard } from './yard'

export const rosemary: Theme = {
  key: 'rosemary',
  land,
  tones: {
    grass: LAWN,
    woods: MEADOW,
    rock: ['#b98f66', '#c49b70', '#ad8459'],
    cliff: MUD,
  },
  look,
  verge,
  rail,
  spans: [
    {
      s0: ROSEMARY.drain[0],
      s1: ROSEMARY.drain[1],
      body: 'none',
      aloft: true,
    },
  ],
  clearings: [],
  deck(d) {
    if (d.s0 === ROSEMARY.gardens[0])
      return { ...TERRACE, kind: KIND.leaf, bare: true }
    if (d.s0 === ROSEMARY.path[0])
      return { tones: ['#dba568', '#d19a5c', '#e3b176'], edge: '#8a5a36' }
    return {
      tones: ['#d98b55', '#cf7f4a'],
      edge: CHALK,
      kind: KIND.sand,
      bare: true,
    }
  },
  block(stage, b) {
    if (b.look === 'hedge') hedge(stage, b)
    else if (b.look === 'pier') pier(stage, b)
    else if (b.look === 'arch') leg(stage, b)
    else return false
    return true
  },
  plant,
  build(stage) {
    house(stage)
    indoors(stage)
    street(stage)
    porches(stage)
    park(stage)
    clay(stage)
    sandbox(stage)
    drain(stage)
    creek(stage)
    yard(stage)
    kids(stage)
  },
  cast,
  fx,
  festive,
  fixtures,
  water: {
    wide: (s, side) => (side < 0 && s > 836 && s < 1018 ? 4 : 0.6),
    foam: (s, edge) => (edge < 2 ? 0.25 : 0),
    front: poolWater,
    fog: { color: '#2ba7b4', near: 14, far: 95 },
  },
  sky,
}
