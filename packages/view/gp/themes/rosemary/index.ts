import { KIND } from '../../mesh'
import type { Theme } from '../../theme'
import { castRoles } from '../../cast'
import { ground, land, look, rail, verge } from './ground'
import { LAP, R, ROOMS } from './layout'
import { LAWN, MEADOW, MUD } from './palette'
import { room } from './room'
import { sky } from './sky'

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
  ground,
  rooms: ROOMS,
  spans: [
    { s0: 0, s1: R.garage[1], body: 'none', aloft: true },
    { s0: R.shot[0] + 4, s1: R.shot[1] - 6, body: 'none', open: true },
    { s0: R.ramp[0] + 4, s1: R.roof[0], body: 'timber' },
    { s0: R.roof[0], s1: LAP, body: 'none', aloft: true },
  ],
  clearings: [],
  plant() {},
  build: [room],
  cast: (stage, phone) => castRoles(stage.track, phone, {}),
  sky,
}
