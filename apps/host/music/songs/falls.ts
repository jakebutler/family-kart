import type { Song } from '../score'
import { l, on, p, without } from './kit'

// Snoqualmie. A reel in twelve-eight: a whistle, a fiddle and a harp in the
// rain. Over the falls it opens up, and everybody flies.
const reel = [
  p('kick', 0.75, 'x.....x..x..'),
  p('conga', 0.4, '..12.1..12.1', { pan: -0.3 }),
  p('rim', 0.55, '...x.....x..', { pan: 0.15 }),
  p('shaker', 0.8, 'x.ox.ox.ox.o', { pan: 0.35 }),
  p('upright', 0.85, '0..f..0..f.w', { hold: 2.6 }),
  p('steel', 0.24, 'x..x.ox..x.o', { hold: 1.8 }),
  p('harp', 0.34, '1.23.41.23.4', { hold: 5, pan: -0.45 }),
]
/** Wide wings. */
const soar = [
  p('kick', 0.85, 'x.....x.....'),
  p('taiko', 0.6, 'x........x.x', { pan: -0.2 }),
  p('snare', 0.55, '......x.....'),
  p('ride', 0.75, 'x..x..x..x..', { pan: 0.35 }),
  p('bass', 0.85, '0.....0..f.w', { hold: 5 }),
  p('harp', 0.42, '123456787654', { hold: 4, pan: -0.4 }),
  p('ooh', 0.17, 'x...........', { hold: 11.7 }),
  p('steel', 0.2, 'x.ox.ox.ox.o', { hold: 1.8 }),
]

const river = [
  p('thump', 0.7, 'x.....x.....'),
  p('conga', 0.5, '1..2.13..2.1', { pan: -0.3 }),
  p('shaker', 0.7, 'x.ox.ox.ox.o', { pan: 0.35 }),
  p('bass', 0.85, '0.....f..0.w', { hold: 3 }),
  p('harp', 0.45, '123432345432', { hold: 5, pan: -0.4 }),
  p('marimba', 0.4, '1..3..2..4..', { hold: 3, pan: 0.4 }),
  p('ooh', 0.2, 'x...........', { hold: 11.7 }),
]
export const falls: Song = {
  name: 'Cedar & Rain',
  bpm: 116,
  width: 12,
  key: 0,
  swing: 0,
  gain: 1.1,
  intro: 'I',
  form: 'ABAC',
  stretches: [
    { words: /leap|glide/, play: 'FG' },
    { words: /gorge|river|dive/, play: 'UV' },
  ],
  fill: [
    p('taiko', 0.65, 'x..x..x.xxxx', { pan: -0.15 }),
    p('snare', 0.5, '...o..oooxxr'),
    p('kick', 0.8, 'x.....x.....'),
  ],
  sections: {
    I: {
      lead: l('whistle', 0.85, 12),
      grace: true,
      parts: [
        p('harp', 0.45, '123456787654', { hold: 6, pan: -0.35 }),
        p('strings', 0.16, 'x...........', { hold: 11.7 }),
        p('shaker', 0.8, 'x.ox.ox.ox.o', { pan: 0.35 }),
        p('taiko', 0.6, '...............x..x.xxxx'),
      ],
      bars: [
        ['Am', '6..5..3.....'],
        ['G', '5..6..7..5..'],
      ],
    },
    A: on(reel, {
      lead: l('flute', 0.95),
      answer: l('fiddle', 0.5, 0, 0.35),
      grace: true,
      bars: [
        ['Am', '6..5863..56.'],
        ['C', '8..98.5..3..', '......8..a..'],
        ['F6', '4.56..8..698'],
        ['G', '7..5..2..35.', '......9..7..'],
        ['Am', '6..5863..56.'],
        ['C/E', '8..98.a.98..'],
        ['F', '6..48.6.54..'],
        ['G7sus', '5..2.45..35.', '......8.98..'],
      ],
    }),
    B: on(reel, {
      lead: l('fiddle', 0.92),
      harmony: l('accordion', 0.42, 0, -0.35),
      grace: true,
      bars: [
        ['Dm', '9..86.4..68.'],
        ['Am', 'a..9.86..35.'],
        ['F', '6.58..6.54..'],
        ['G', '2.45..7..5..'],
        ['Dm', '9..86.9..b..'],
        ['Am', 'a..9.8a..c..'],
        ['F', 'd.ca..8.98..'],
        ['G', '7.89..b.a97.'],
      ],
    }),
    // Under the trees, where it only drips.
    C: on(without(reel, 'kick', 'rim', 'steel'), {
      lead: l('whistle', 0.7, 12),
      answer: l('marimba', 0.5, 0, 0.4),
      parts: [p('strings', 0.17, 'x...........', { hold: 11.7 })],
      bars: [
        ['F', '6.....5..4..', '...8.6...4.6'],
        ['C', '5..3..1.....', '......3.5.8.'],
        ['G', '2..4..5..7..'],
        ['Am', '6........56.', '..8.a.8.6...'],
        ['F', '8.....6..5..', '...8.6...4.6'],
        ['C', '5..6..8.....', '......3.5.8.'],
        ['Dm', '9..8..6..4..'],
        ['G', '5........35.', '..7.9.7.5...'],
      ],
    }),
    F: on(soar, {
      lead: l('horns', 0.95),
      double: l('strings', 0.6, 12, 0.2),
      answer: l('whistle', 0.4, 12, 0.4),
      bars: [
        ['FM7', '8.....a..c..'],
        ['G', 'b..a..9.....', '......7.897.'],
        ['Am', '8.....a..d..'],
        ['Em', 'c..a..7.....', '......5.675.'],
      ],
    }),
    G: on(soar, {
      lead: l('horns', 0.95),
      double: l('strings', 0.6, 12, 0.2),
      harmony: l('choir', 0.45, 0, -0.3),
      bars: [
        ['FM7', '8.....a..c..'],
        ['G', 'd..c..b..9..'],
        ['C', 'c.....a.....'],
        ['Gsus G', '9...........'],
      ],
    }),
    // In the river, where every sound is round.
    U: on(river, {
      lead: l('shaku', 0.95),
      double: l('vibes', 0.5, 0, 0.3),
      bars: [
        ['Am7', 'a..8..6..8..'],
        ['FM7', 'a.....8.....'],
        ['C', 'c..a..8..a..'],
        ['G', '9.....7.....'],
      ],
    }),
    V: on(river, {
      lead: l('horns', 0.8),
      double: l('vibes', 0.5, 0, 0.3),
      bars: [
        ['Am7', 'a..c..d..c..'],
        ['FM7', 'a.....8..6..'],
        ['Dm7', '9..8..6..8..'],
        ['G7sus G', '9.....7.....'],
      ],
    }),
  },
  layers: {
    later: [p('tamb', 0.6, '...x.....x..', { pan: 0.4 })],
    lead: [
      p('whistle', 0.28, '5.6.7.8.7.6.', { shift: 12, hold: 1.7, pan: 0.45 }),
    ],
    star: [
      p('arp', 0.42, '567876567876', { hold: 1.4, pan: -0.45 }),
      p('glock', 0.34, '8..7..8..7..', { shift: 12, pan: 0.5, hold: 4 }),
      p('clap', 0.5, '...x.....x..'),
    ],
    last: [
      p('clap', 0.55, '...x.....x..'),
      p('banjo', 0.28, '134231342313', { hold: 4, pan: 0.45 }),
      p('strings', 0.14, 'x.....x.....', { hold: 5.6, shift: 12 }),
      p('taiko', 0.5, 'x.....x..x..', { pan: -0.2 }),
    ],
    noel: [p('sleigh', 0.5, 'x..x..x..x..', { pan: -0.4 })],
  },
  last: { bpm: 127, key: 2 },
}
