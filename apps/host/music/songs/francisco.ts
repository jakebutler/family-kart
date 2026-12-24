import type { Song } from '../score'
import { l, on, p, sparkle } from './kit'

// San Francisco. Koto over a funk bass, and a taiko that answers the kick.
// The tune stays on five notes, the way festival songs do.
const street = [
  p('kick', 0.8, 'x.....x...x.....'),
  p('snare', 0.62, '....x.......x..o'),
  p('taiko', 0.4, 'x..o..x.x..o....x..o..x.x.o.x.x.', { pan: -0.3 }),
  p('shime', 0.5, '..o.o.x...o.o.xx', { pan: 0.4 }),
  p('hat', 0.85, 'o.x.o.x.o.x.o.xo', { pan: 0.25 }),
  p('kane', 0.55, 'x...o.o.x...o.o.', { pan: 0.55 }),
  p('bass', 0.66, '0..0..u.0..f.uw.', { hold: 2 }),
  p('clav', 0.2, '..x...o...x..o..', { hold: 1.2 }),
]
const bridge = [
  p('kick', 0.82, 'x...x...x...x...'),
  p('snare', 0.66, '....x.......x...'),
  p('taiko', 0.42, 'x..x..x.x..x..xx', { pan: -0.3 }),
  p('ride', 0.95, 'x.o.x.o.x.o.x.o.', { pan: 0.35 }),
  p('bass', 0.66, '0.0.0.0.0.0.0.w.', { hold: 1.8 }),
  p('power', 0.3, '0.......0.....0.', { hold: 7, shift: 12, pan: -0.45 }),
  p('power', 0.26, 'f.......f.....f.', { hold: 7, shift: 12, pan: 0.45 }),
  p('spiccato', 0.3, '1234123412341234', { shift: 12, pan: 0.3 }),
  p('strings', 0.15, 'x...............', { hold: 15.5 }),
]

export const francisco: Song = {
  name: 'Lantern Street',
  bpm: 112,
  width: 16,
  key: 0,
  swing: 0.1,
  gain: 0.97,
  intro: 'I',
  form: 'ABAC',
  stretches: [
    { words: /pagoda/, play: 'P' },
    { words: /golden|grind|leap/, play: 'GH' },
  ],
  fill: [
    p('taiko', 0.52, 'x.x.x.xxx.x.xxXX', { pan: -0.15 }),
    p('shime', 0.55, 'o.o.o.o.xoxoxxxx', { pan: 0.4 }),
    p('kick', 0.85, 'x.......x...x...'),
  ],
  sections: {
    I: {
      lead: l('shaku', 0.95),
      grace: true,
      parts: [
        p('gong', 0.7, 'x...............................'),
        p('taiko', 0.8, 'x.......x...x.x.x..x..x.x.x.xxxx', { pan: -0.2 }),
        p('shime', 0.5, '................o.o.o.o.xoxoxxxx', { pan: 0.4 }),
        p('koto', 0.4, '1.2.3.4.5.......', { pan: 0.35, hold: 8 }),
      ],
      bars: [
        ['Am', 'a.......b.a.8...'],
        ['Em7', '7...8.7.6.5.3...'],
      ],
    },
    A: on(street, {
      lead: l('koto', 1.1),
      answer: l('shamisen', 0.62, 0, 0.4),
      bars: [
        ['Am', 'a..b..a...8.7.6.'],
        ['Am', '7..8..7...6.3...', '............6.8.'],
        ['F', '6..7..8...a..8..'],
        ['G', '7.......9..7..5.', '..5.7.9.........'],
        ['Am', 'a..b..a...8.7.6.'],
        ['Am', '8..a..d...c...a.'],
        ['Dm', 'b..a..9...8..6..'],
        ['Em', '7.......3.6.7.8.', '..7.8.7.........'],
      ],
    }),
    B: on(street, {
      lead: l('shaku', 0.85),
      double: l('koto', 0.8, 0, 0.15),
      harmony: l('horns', 0.42, 0, -0.35),
      parts: [p('strings', 0.15, 'x...............', { hold: 15.5 })],
      bars: [
        ['F', 'd.c.a.c.d.......'],
        ['G', 'c.a.9.a.c.......'],
        ['Am', 'a.9.8.9.a...8...'],
        ['Am', '6.......6.7.8.9.'],
        ['F', 'a...a.9.8...6...'],
        ['G', '9...9.8.7...5...'],
        ['Am', '6.7.8.9.a...c...'],
        ['E7', 'K...9...a...7...'],
      ],
    }),
    // The drums keep walking while a bamboo flute takes its time.
    C: {
      lead: l('shaku', 0.95),
      answer: l('koto', 0.55, 0, -0.35),
      grace: true,
      parts: [
        p('taiko', 0.52, 'x..x..x.x.o.x...', { pan: -0.25 }),
        p('shime', 0.5, 'o.oox.oxo.oox.xx', { pan: 0.4 }),
        p('kane', 0.5, 'x.....x.....x...', { pan: 0.55 }),
        p('bass', 0.8, '0.......0..u..w.', { hold: 5 }),
        p('koto', 0.36, '1.3.4.6...4.3...', { pan: -0.4, hold: 7 }),
        p('ooh', 0.13, 'x...............', { hold: 15.5 }),
      ],
      bars: [
        ['Am', 'a.....b.a.......', '..........6.8.a.'],
        ['Am', '8...7...6.......', '..........3.6.8.'],
        ['FM7', 'a.......c...a...'],
        ['F', '9...8...6.......', '..........4.6.8.'],
        ['Dm', '9.......a...9...'],
        ['Dm', '8...6...4...6...'],
        ['E7', '7.....8.7.......', '..........3.G.7.'],
        ['E7', 'G.......3...3.3.'],
      ],
    },
    // Golden Grind: along the cables, high above the bay.
    G: on(bridge, {
      lead: l('horns', 0.95),
      double: l('koto', 0.75, 0, 0.3),
      answer: l('shamisen', 0.55, 0, -0.4),
      bars: [
        ['Am', 'a...a.b.c...a...'],
        ['F', '8...8.9.a...8...'],
        ['C', 'c...c.d.c...a.9.'],
        ['G', '9.......5.7.9...', '..c.b.a.........'],
      ],
    }),
    H: on(bridge, {
      lead: l('horns', 0.95),
      double: l('trumpet', 0.45, 0, 0.3),
      harmony: l('section', 0.4, 0, -0.35),
      parts: [p('choir', 0.14, 'x...............', { hold: 15.5 })],
      bars: [
        ['Am', 'a...a.b.c...d...'],
        ['F', 'd...c.b.c...a...'],
        ['G', 'c...b...9...7...'],
        ['E7', '7.9.7.9.K.......'],
      ],
    }),
    // Up the pagoda, one roof after another.
    P: {
      lead: l('shamisen', 1.25),
      double: l('spiccato', 0.42, 12, 0.3),
      parts: [
        p('taiko', 0.52, 'x..x..x.x.x.x...x..x..x.x.xxx.xx', { pan: -0.2 }),
        p('shime', 0.55, 'x.oox.oox.oox.oo', { pan: 0.4 }),
        p('kane', 0.6, 'x...x...x...x...', { pan: 0.55 }),
        p('bass', 0.66, '0..0..0.0..0..w.', { hold: 2 }),
        p('strings', 0.17, 'x...............', { hold: 15.5 }),
      ],
      bars: [
        ['Am', '3.6.8.6.8.a.8.a.'],
        ['F', '4.6.8.6.8.b.8.b.'],
        ['G', '5.7.9.7.9.b.9.c.'],
        ['E7', 'G.7.9.7.9.a.K...'],
      ],
    },
  },
  layers: {
    later: [p('clap', 0.5, '....x.......x...')],
    lead: [
      p('shamisen', 0.3, '..5.6...7...6.5.', { hold: 1.8, pan: 0.5 }),
      p('triangle', 0.7, 'x.......x.......', { pan: -0.5 }),
    ],
    star: sparkle,
    last: [
      p('shime', 0.42, 'xoxoxoxoxoxoxoxo', { pan: -0.4 }),
      p('koto', 0.3, '6.7.8.7.6.7.8.7.', { pan: 0.45, hold: 4 }),
      p('open', 0.5, '..x...x...x...x.', { pan: 0.3 }),
    ],
    noel: [p('sleigh', 0.5, 'x...x...x...x...', { pan: -0.4 })],
  },
  last: { bpm: 122, key: 2 },
}
