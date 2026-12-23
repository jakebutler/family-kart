import type { Theme } from '../../theme'
import { cast } from './cast'
import { beach } from './beach'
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
import { wave } from './wave'
import { strand, town } from './west'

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
      ? { tones: ['#ffe2ea', '#ffd1dc'], edge: '#ff7a63', bare: true }
      : { tones: PLANK, edge: '#fbf7ee' },
  block: () => true,
  plant() {},
  build(stage) {
    row(stage)
    coaster(stage)
    park(stage)
    pike(stage)
    ship(stage)
    wave(stage)
    harbor(stage)
    beach(stage)
    town(stage)
    strand(stage)
    stage.over(0, 'RETRO ROW GP', 'check', 7.6, 14, 2.9, '#ff7a63')
  },
  festive,
  cast,
  water: {
    wide,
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
