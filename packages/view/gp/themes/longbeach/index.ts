import type { Theme } from '../../theme'
import { ground, land, look, rail, spans, tones, verge } from './ground'
import { PLANK } from './ground'
import { sea } from './sea'
import { sky } from './sky'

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
  build: [
    (stage) => stage.over(0, 'RETRO ROW GP', 'check', 7.6, 14, 2.9, '#ff7a63'),
  ],
  cast: () => ({ actors: [], pose() {} }),
  water: { calm: true, front: sea },
  sky,
}
