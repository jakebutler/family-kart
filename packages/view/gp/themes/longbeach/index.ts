import type { Theme } from '../../theme'
import { ground, land, look, rail, spans, tones, verge } from './ground'
import { PLANK } from './ground'
import { pike } from './pike'
import { sea } from './sea'
import { sky } from './sky'
import { coaster, cycloneLook } from './coaster'
import { ship } from './ship'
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
  deck: () => ({ tones: PLANK, edge: '#fbf7ee' }),
  plant() {},
  mag: (ride) => (ride.pipe ? true : cycloneLook()),
  build: [
    coaster,
    ship,
    inTheWave,
    pike,
    (stage) => stage.over(0, 'RETRO ROW GP', 'check', 7.6, 14, 2.9, '#ff7a63'),
  ],
  cast: () => ({ actors: [], pose() {} }),
  water: {
    calm: true,
    front(sheet, stage) {
      sea(sheet, stage)
      wave(sheet, stage)
    },
  },
  sky,
}
