import type { Theme } from '../../theme'
import { beach } from './beach'
import { cast } from './cast'
import { coaster } from './coaster'
import { festive } from './festive'
import { fx } from './fx'
import { falls, harbor } from './harbor'
import { PLANK, ground, land, look, rail, spans, tones, verge } from './ground'
import { foam, front, wide } from './sea'
import { park } from './park'
import { pike } from './pike'
import { row } from './row'
import { ship } from './ship'
import { sky } from './sky'
import { structure } from './structure'
import { wave } from './wave'
import { strand, town } from './west'
import { yawn } from './yawn'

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
  deck: (d) =>
    d.s0 < 400
      ? { tones: ['#ff9fbd', '#ff8bb0'], edge: '#fff4dc', bare: true }
      : { tones: PLANK, edge: '#fbf7ee' },
  block: () => true,
  plant() {},
  build: [
    row,
    coaster,
    structure,
    yawn,
    park,
    pike,
    ship,
    wave,
    harbor,
    beach,
    town,
    strand,
    (stage) => stage.over(0, 'RETRO ROW GP', 'check', 7.6, 14, 2.9, '#ff7a63'),
  ],
  festive,
  cast,
  water: {
    wide,
    calm: true,
    foam: (s) => foam(s),
    front(sheet, stage) {
      front(sheet, stage)
      falls(sheet)
    },
    fog: { color: '#1590a8', near: 6, far: 78 },
  },
  sky,
  fx,
}
