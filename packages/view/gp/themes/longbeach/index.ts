import { LANES, PIPE0, PIPE1, SHOP } from '../../../../gp/courses/longbeach'
import type { Theme } from '../../theme'
import { bay } from './bay'
import { block } from './blocks'
import { foredeck } from './bow'
import { cast } from './cast'
import { corner } from './corner'
import { crate } from './crates'
import { festive } from './festive'
import { fx } from './fx'
import { ground, land, look, PLANK, rail, spans, tones, verge } from './ground'
import { MAT } from './kit'
import { murals } from './mural'
import { pike } from './pike'
import { sea } from './sea'
import { shore } from './shore'
import { sky } from './sky'
import { coaster, cycloneLook } from './coaster'
import { ship } from './ship'
import { street } from './street'
import { inTheWave, wave } from './wave'

export const longbeach: Theme = {
  key: 'longbeach',
  land,
  tones,
  look,
  verge,
  rail,
  spans,
  ground,
  clearings: [],
  // Walls of water: out of its bright end one sees the beach and the table.
  rooms: [{ s0: PIPE0 + 24, s1: PIPE1 - 30, sees: [[PIPE0 - 30, SHOP]] }],
  block,
  // The ramp on the table is a cage of wire: see `wires` in pike.ts.
  deck: (d) =>
    d.s0 > LANES && d.lat0 < 0
      ? {
          tones: ['#bfe9f5', '#aee0f0'],
          edge: '#eaf1f8',
          kind: MAT.gloss,
          bare: true,
        }
      : d.s0 > LANES
        ? {
            tones: ['#7be04a', '#5fc93a', '#ffd23c'],
            edge: '#eaf1f8',
            kind: MAT.gloss,
            bare: true,
          }
        : { tones: PLANK, edge: '#fbf7ee' },
  plant() {},
  mag: (ride) => (ride.pipe ? true : cycloneLook()),
  build: [
    coaster,
    ship,
    foredeck,
    murals,
    inTheWave,
    pike,
    street,
    corner,
    bay,
    shore,
    (stage) => stage.over(0, 'RETRO ROW GP', 'check', 7.6, 14, 2.9, '#ff7a63'),
  ],
  festive,
  toys: { crate },
  cast,
  fx,
  water: {
    calm: true,
    front(sheet, stage) {
      sea(sheet, stage)
      wave(sheet, stage)
    },
  },
  sky,
}
