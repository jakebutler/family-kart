import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { KIND } from '../../mesh'
import type { Theme } from '../../theme'
import {
  ground,
  land,
  look,
  rail,
  rooms,
  SLAB,
  spans,
  verge,
  LAWN,
} from './ground'
import { bay } from './bay'
import { beach } from './beach'
import { channel } from './channel'
import { cast } from './cast'
import { debris } from './debris'
import { festive } from './festive'
import { fx } from './fx'
import { jumbo } from './jumbo'
import { runway } from './launch'
import { mag, orbit } from './orbit'
import { plating, ribs } from './plating'
import { rim } from './rim'
import { sky } from './sky'
import { suburb } from './suburb'
import { terminal } from './terminal'
import { town } from './town'
import { water } from './water'

export const segundo: Theme = {
  key: 'segundo',
  land,
  tones: {
    grass: LAWN,
    woods: LAWN,
    rock: ['#d6b27a', '#c9a36b', '#dfbd87'],
    cliff: SLAB,
  },
  look,
  verge,
  rail,
  spans,
  rooms,
  ground,
  clearings: [],
  // Boards of five colours, or the planks of the boardwalk.
  deck: (d) =>
    d.s0 < S.beach
      ? {
          tones: ['#ff7a2f', '#ffc42e', '#1fa7a0', '#ff6fa0'],
          edge: '#fffaf0',
          kind: KIND.gloss,
          bare: true,
        }
      : { tones: ['#ffc42e', '#262b34'], edge: '#e5382f', bare: true },
  block: () => true,
  plant() {},
  build: [
    suburb,
    town,
    terminal,
    jumbo,
    runway,
    ...orbit,
    rim,
    plating,
    ribs,
    beach,
    bay,
    channel,
  ],
  festive,
  mag,
  toys: { debris },
  xray: [S.hall + 7, S.xray - 2],
  cast,
  fx,
  water,
  sky,
}
