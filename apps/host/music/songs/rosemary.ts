import type { Song } from '../score'
import { l, on, p, sparkle } from './kit'

// Murrieta. The school band is out on the lawn.
const parade = [
  p('parade', 0.85, 'x.......x.......'),
  p('march', 0.62, 'x.oox.o.x.oox.xx', { pan: 0.2 }),
  p('hat', 0.8, '....x.......x...', { pan: -0.3 }),
  p('tuba', 0.75, '0...f...0...f.w.', { hold: 2.4 }),
  p('piano', 0.2, '..x...x...x...x.', { hold: 1.5 }),
  p('ukulele', 0.2, '..x.x.xo..x.x.xo', { hold: 1.8, pan: -0.45 }),
]
const cadence = [
  p('parade', 0.9, 'x..x..x.x...x...'),
  p('march', 0.75, 'xooxooxoxoxxooxo', { pan: 0.2 }),
  p('clap', 0.62, '....x.......x...'),
  p('tuba', 0.75, '0.....0.0.....w.', { hold: 2 }),
]
/** A full stadium: the crowd claps along. */
const stands = [
  p('kick', 0.9, 'x.....x.x.......'),
  p('stomp', 0.65, 'x.......x.......'),
  p('march', 0.6, 'x.oox.oox.oox.xx', { pan: 0.2 }),
  p('clap', 0.75, 'x...x...x.x.x...x.x.x.x...x.x...'),
  p('tuba', 0.75, '0.....0.f...0.w.', { hold: 2.6 }),
  p('organ', 0.22, 'x.....x.........', { hold: 5 }),
]

export const rosemary: Song = {
  name: 'Home Team',
  bpm: 126,
  width: 16,
  key: -2,
  swing: 0,
  gain: 1.06,
  intro: 'I',
  form: 'ABAC',
  stretches: [{ words: /match|soccer|diamond|home run/, play: 'MN' }],
  fill: [
    p('parade', 0.85, 'x...x...x...x.x.'),
    p('march', 0.7, 'xoxoxoxoxxxxXxXr', { pan: 0.2 }),
  ],
  sections: {
    I: {
      lead: l('trumpet', 0.85),
      harmony: l('section', 0.5, 0, -0.3),
      parts: [
        p('march', 0.75, 'x.oox.oox.ooxoxoxoxoxoxoxxxxXxXr', { pan: 0.2 }),
        p('parade', 0.85, 'x.......x.......'),
        p('tuba', 0.7, '0.......0.......', { hold: 5 }),
      ],
      bars: [
        ['C', '5.5.8...5.5.a...'],
        ['G7', '9.9.b...9.7.5...'],
      ],
    },
    A: on(parade, {
      lead: l('section', 0.92),
      double: l('glock', 0.4, 12, 0.35),
      answer: l('clarinet', 0.5, 0, 0.35),
      bars: [
        ['C', '5.555...8...a...'],
        ['C', 'c.....a.8...5...'],
        ['F', '6.666...8...b...'],
        ['C', 'a.....9.8.......', '..........5.8.a.'],
        ['F', 'b...b.a.9...8...'],
        ['C/E', 'a...a.9.8...5...'],
        ['D7', '6...9...J...9...'],
        ['G', 'c.......5.6.7...', '..b.9.7.........'],
      ],
    }),
    B: on(parade, {
      lead: l('piccolo', 0.7, 12, 0.15),
      double: l('clarinet', 0.65, 0, -0.2),
      bars: [
        ['Am', 'a...8.a.d...a...'],
        ['E7', '7...G.7.a...9...'],
        ['Am', '8...6.8.a...8...'],
        ['C7', '5...8...B...8...'],
        ['F', 'd...b.d.c...b...'],
        ['C/E', 'a...8.a.c...a...'],
        ['G7', '9...7.9.b...9...'],
        ['C', '8.......5.5.5...'],
      ],
    }),
    C: on(cadence, {
      lead: l('section', 0.95),
      harmony: l('horns', 0.5, 0, -0.35),
      answer: l('piccolo', 0.4, 12, 0.4),
      bars: [
        ['F', 'b...........b.b.', '....6.8.b.8.....'],
        ['G', '9...........9.9.', '....7.9.b.9.....'],
        ['Em', 'c...........c.c.', '....5.7.a.7.....'],
        ['Am', 'a.......8...a...'],
        ['F', 'b...........b.b.', '....6.8.b.8.....'],
        ['G', '9...........b.b.', '....7.9.b.9.....'],
        ['C', 'c...a...8...a...'],
        ['G7', '9.......5.6.7...'],
      ],
    }),
    // The Big Match, the Diamond, and Home Run!
    M: on(stands, {
      lead: l('organ', 0.8),
      double: l('section', 0.55, 0, 0.2),
      bars: [
        ['C', '5...8...a...8...'],
        ['F', 'b.b.b.a.9.8.....'],
        ['G', '9...7...5...7...'],
        ['C', 'a...c...a.......'],
      ],
    }),
    N: on(stands, {
      lead: l('section', 0.92),
      harmony: l('horns', 0.5, 0, -0.35),
      double: l('piccolo', 0.3, 12, 0.35),
      bars: [
        ['Am', 'c...a...8...a...'],
        ['F', 'b.b.b.a.9.8.6...'],
        ['G', '9.9.9.a.b...9...'],
        ['C', 'c.......8...8...'],
      ],
    }),
  },
  layers: {
    later: [p('tamb', 0.6, '..x...x...x...x.', { pan: 0.4 })],
    lead: [
      p('glock', 0.28, '5.6.7.6.5.6.7.6.', { shift: 12, hold: 3, pan: -0.45 }),
    ],
    star: sparkle,
    last: [
      p('clap', 0.6, '....x.......x...'),
      p('piccolo', 0.3, '8.7.6.7.8.7.6.7.', { hold: 1.7, pan: 0.45 }),
      p('horns', 0.2, 'x.......x.......', { hold: 6 }),
      p('kick', 0.7, 'x...x...x...x...'),
    ],
    noel: [p('sleigh', 0.5, 'x...x...x...x...', { pan: -0.4 })],
  },
  places: {
    // On the living room floor, among the toys.
    room: [
      p('toypiano', 0.45, '5.6.7.8.7.6.7.6.', { hold: 4, pan: 0.4 }),
      p('block', 0.5, 'x..x..x...x.x...', { pan: -0.4 }),
    ],
  },
  last: { bpm: 137, key: 0 },
}
