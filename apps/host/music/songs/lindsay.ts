import type { Song } from '../score'
import { l, on, p, sparkle, without } from './kit'

// Lindsay. A train beat, a banjo that never stops, and a fiddle.
const train = [
  p('kick', 0.8, 'x.......x.......'),
  p('brush', 0.85, 'oxXooxXooxXooxXx', { pan: 0.2 }),
  p('rim', 0.5, '....x.......x...', { pan: -0.15 }),
  p('upright', 0.85, '0.......f.....w.', { hold: 5 }),
  p('banjo', 0.36, '1342531425314253', { pan: -0.5, hold: 5 }),
  p('steel', 0.2, '....x.......x.o.', { hold: 2.2 }),
]
/** For the inside of an orange: a barrel that rolls on two legs. */
const barrel = [
  p('kick', 0.75, 'x.......x.......'),
  p('blockLow', 0.6, 'x...o...x...o...', { pan: 0.35 }),
  p('block', 0.55, '..x...x...x.x.x.', { pan: 0.35 }),
  p('brush', 0.8, '....x.......x.oo', { pan: -0.2 }),
  p('tuba', 0.75, '0.......f.....w.', { hold: 4 }),
  p('accordion', 0.17, '....x.......x...', { hold: 2 }),
  p('banjo', 0.24, '..x...x...x...x.', { hold: 1.5 }),
]

export const lindsay: Song = {
  name: 'Orange Crate Two-Step',
  bpm: 118,
  width: 16,
  key: 2,
  swing: 0.08,
  gain: 1.2,
  intro: 'I',
  form: 'ABDC',
  stretches: [{ words: /orange|flume|chute|roll/, play: 'RS' }],
  fill: [
    p('kick', 0.8, 'x.......x...x...'),
    p('march', 0.55, 'o.o.x.o.ooooxxxr', { pan: 0.15 }),
    p('tom', 0.6, '........o.m.k.q.', { shift: -7, tune: true, hold: 4 }),
  ],
  sections: {
    I: on(train, {
      lead: l('fiddle', 0.8, 0, 0.2),
      harmony: l('fiddle', 0.45, 0, -0.3),
      grace: true,
      bars: [
        ['C', '5.6.8.5.6.8.a.8.'],
        ['C G7', '9.8.6.5.7.....5.'],
      ],
    }),
    A: on(train, {
      lead: l('twang', 1.0),
      answer: l('fiddle', 0.55, 0, 0.35),
      bars: [
        ['C', '5.6.8...a...9.8.'],
        ['C', '6.5.3...5.......', '........8.a.c.a.'],
        ['F', '6.8.9...8.6.8...'],
        ['C', '5...3.2.1...3...', '........c.a.8...'],
        ['C', '5.6.8...a...9.8.'],
        ['D7', '6.8.9...J.a.9...'],
        ['G', '7...9...c...b.a.'],
        ['G7', '9.......7.6.5...', '..b.a.b.........'],
      ],
    }),
    B: on(train, {
      lead: l('fiddle', 0.92, 0, 0.1),
      harmony: l('fiddle', 0.5, 0, -0.35),
      answer: l('steel', 0.6, -12, -0.4),
      grace: true,
      parts: [p('tamb', 0.6, '....x.......x...', { pan: 0.4 })],
      bars: [
        ['F', '8...8.9.8.6.4...'],
        ['F', '6...6.8.6.4.6...', '............6.8.'],
        ['C', '5...5.6.5.3.1...'],
        ['C', '3...5...8.......', '..........c.a.8.'],
        ['D7', '9...9.a.9.8.6...'],
        ['D7', 'F...6...9.......', '..........9.J.d.'],
        ['G', '7.9.7.5.6.7.9.a.'],
        ['G7', 'b.a.9.7.5.......'],
      ],
    }),
    // The first tune again, now with everybody.
    D: on(train, {
      lead: l('twang', 0.95),
      double: l('fiddle', 0.4, 12, 0.35),
      harmony: l('accordion', 0.35, 0, -0.3),
      answer: l('whistle', 0.45, 0, 0.45),
      parts: [p('clap', 0.5, '....x.......x...')],
      bars: [
        ['C', '5.6.8...a...9.8.'],
        ['C', '6.5.3...5...5.6.', '....c.d.c.......'],
        ['F', '8.9.8.6.4...6...'],
        ['C', '5...3...5.......', '..........c.d.c.'],
        ['F', '6.8.9...8.6.8...'],
        ['C', 'a.9.8.5.3...5...'],
        ['G7', '7...9...b...7...'],
        ['C', '8.......5.6.7...', '..c.a.c.........'],
      ],
    }),
    // Afternoon in the orchard.
    C: on(without(train, 'banjo', 'rim'), {
      lead: l('flute', 0.85),
      answer: l('harp', 0.5, 0, -0.4),
      parts: [
        p('strings', 0.17, 'x...............', { hold: 15.5 }),
        p('nylon', 0.34, '1.2.3.4.3.2.4.3.', { pan: -0.4, hold: 5 }),
      ],
      bars: [
        ['Am', 'a.....9.8...6...', '........6.8.a.c.'],
        ['F', '8.....6.4...6...', '........4.6.8.b.'],
        ['C', '5...8...a...9...'],
        ['G', '9.......7...5...', '....m.o.2.5.....'],
        ['Am', 'a.....9.8...a...'],
        ['F', 'c...b.a.9...8...'],
        ['G', '9...7...9...b...'],
        ['G7', 'a...9...5...7...'],
      ],
    }),
    // The Orange Run: round and round through four sevenths.
    R: on(barrel, {
      lead: l('xylophone', 0.85, 0, -0.1),
      double: l('clarinet', 0.65, 0, 0.2),
      answer: l('trombone', 0.55, -12, 0.35),
      bars: [
        ['C', '5.F.5.a...9.8...', '........5...3...'],
        ['A7', '6.G.6.H...7.6...', '........6...5...'],
        ['D7', 'F.4.F.9...8.6...', '........F...6...'],
        ['G7', '7.B.7.b...9.7...', '........5.6.7...'],
      ],
    }),
    S: on(barrel, {
      lead: l('xylophone', 0.85, 0, -0.1),
      double: l('clarinet', 0.65, 0, 0.2),
      harmony: l('fiddle', 0.4, 0, -0.35),
      answer: l('trombone', 0.55, -12, 0.35),
      bars: [
        ['C', '8.7.8.c...a.8...'],
        ['A7', 'a.I.a.H...7.6...', '........6...3...'],
        ['D7 G7', '9.8.6.F.7.9.b.9.'],
        ['C G7', '8...5...7.6.5...', '....8.7.5.......'],
      ],
    }),
  },
  layers: {
    later: [p('shaker', 0.8, 'o.x.o.x.o.x.o.x.', { pan: -0.35 })],
    lead: [
      p('whistle', 0.3, '..7...8.......7.', { hold: 1.8, pan: 0.45 }),
      p('tamb', 0.5, 'o.x.o.x.o.x.o.x.', { pan: 0.4 }),
    ],
    star: sparkle,
    // The freeze: sleigh bells and a celesta.
    last: [
      p('sleigh', 0.85, 'x.o.x.o.x.o.x.o.', { pan: 0.35 }),
      p('celesta', 0.36, '8.7.6.7.8.7.6.5.', { hold: 4, pan: -0.45 }),
      p('strings', 0.13, 'x.......x.......', { hold: 7.5, shift: 12 }),
      p('clap', 0.55, '....x.......x...'),
    ],
    noel: [p('sleigh', 0.45, 'x...x...x...x...', { pan: -0.4 })],
  },
  places: {
    // The packing house works along.
    hall: [
      p('cowbell', 0.5, 'x..x..x.....x...', { pan: 0.45 }),
      p('stomp', 0.45, '....x.......x...'),
    ],
  },
  last: { bpm: 129, key: 4 },
}
