import { ROSEMARY } from '../../../../gp/courses/rosemary'
import { KIND } from '../../mesh'
import type { Theme } from '../../theme'
import { land, look, rail, verge } from './ground'
import { house } from './house'
import { indoors } from './indoors'
import { LAWN, MEADOW, MUD } from './palette'
import { park } from './park'
import { sky } from './sky'
import { hedge, street, TERRACE } from './street'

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
    return undefined
  },
  block(stage, b) {
    if (b.look !== 'hedge') return false
    hedge(stage, b)
    return true
  },
  plant() {},
  build(stage) {
    house(stage)
    indoors(stage)
    street(stage)
    park(stage)
  },
  cast: () => ({ actors: [], pose() {} }),
  sky,
}
