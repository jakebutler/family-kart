import type { Song } from '../score'
import { l, on, p, sparkle } from './kit'

// Long Beach. The surf beat, a guitar picked as fast as a hand can, and the
// organ from the end of the pier.
const surf = [
  p('kick', 0.9, 'x.......x.x.....'),
  p('snare', 0.7, '....x.x.....x...'),
  p('ride', 0.8, 'x.o.x.o.x.o.x.o.', { pan: 0.35 }),
  p('bass', 0.85, '0.0.f.0.0.0.f.w.', { hold: 1.8 }),
  p('organ', 0.16, '..x...x...x...x.', { hold: 1.4 }),
  p('mute', 0.34, '0.0.0.0.0.0.0.0.', { shift: 12, pan: -0.5, hold: 1 }),
]
/** Inside the wave: tom-toms, and everything a size bigger. */
const giant = [
  p('kick', 0.95, 'x.....x.x.......'),
  p('tom', 0.7, '..m...k...m.k.q.', {
    shift: -7,
    tune: true,
    hold: 4,
    pan: -0.25,
  }),
  p('snare', 0.62, '....x.......x..o'),
  p('tamb', 0.7, 'x.o.x.o.x.o.x.o.', { pan: 0.4 }),
  p('bass', 0.85, '0..0..0.0..0..0.', { hold: 2.4 }),
  p('ooh', 0.16, 'x.......x.......', { hold: 7.7 }),
]

const galop = [
  p('kick', 0.9, 'x...x...x...x...'),
  p('snare', 0.6, '..x...x...x...x.'),
  p('tamb', 0.7, 'x.o.x.o.x.o.x.o.', { pan: 0.4 }),
  p('tuba', 0.8, '0...f...0...f.w.', { hold: 2 }),
  p('organ', 0.2, '..x...x...x...x.', { hold: 1.3 }),
  p('mute', 0.34, '0.0.f.0.0.0.f.0.', { shift: 12, pan: -0.5, hold: 1 }),
]
const boogie = [
  p('kick', 0.9, 'x...x...x...x...'),
  p('snare', 0.66, '....x.......x..o'),
  p('ride', 0.8, 'x..xx..xx..xx..x', { pan: 0.35 }),
  p('bass', 0.85, '0.t.f.v.u.v.f.t.', { hold: 1.8 }),
  p('piano', 0.24, 'x..x..x...x..x..', { hold: 1.6, shift: 12 }),
  p('cowbell', 0.45, 'x...x...x...x...', { pan: 0.45 }),
]
export const longbeach: Song = {
  name: 'Longboard Avenue',
  bpm: 154,
  width: 16,
  key: 0,
  swing: 0,
  gain: 0.76,
  intro: 'I',
  form: 'ABAC',
  stretches: [
    { words: /lift|click/, play: 'L' },
    { words: /drop|loop|corkscrew|cyclone|bowl|hops|lose your/, play: 'YZ' },
    { words: /big one|barrel|wave/, play: 'WX' },
    { words: /pike|pinball/, play: 'PQ' },
  ],
  fill: [
    p('kick', 0.85, 'x...x...x...x...'),
    p('snare', 0.6, 'xxoxxoxxxoxxXxXx'),
    p('tom', 0.6, '........o.o.k.q.', {
      shift: -7,
      tune: true,
      hold: 4,
      pan: -0.2,
    }),
  ],
  sections: {
    I: {
      parts: [
        p('twang', 0.85, 'dddcccbbbaaa9998887776665554443.', {
          tune: true,
          pan: -0.1,
        }),
        p('tom', 0.7, '................o.o.o.o.k.k.q.q.', {
          shift: -7,
          tune: true,
          hold: 4,
        }),
        p('snare', 0.55, '................oooooxoxxxxxXXXX'),
        p('crash', 0.6, 'x...............................'),
      ],
      bars: [
        ['Am', '................'],
        ['E7', '................'],
      ],
    },
    A: on(surf, {
      lead: l('twang', 1.05),
      answer: l('organ', 0.5, 0, 0.35),
      bars: [
        ['Am', '6.6.6.7.8...7.6.'],
        ['Am', 'a...8.7.6.......', '..........8.a.8.'],
        ['G', '5.5.5.6.7...6.5.'],
        ['G', '9...7.6.5.......', '..........7.9.7.'],
        ['F', '4.4.4.5.6...5.4.'],
        ['F', '8...6.5.4...6...'],
        ['E7', '3.3.3.4.G...4.3.'],
        ['E7', '7...G.4.3.......', '..........7.9.b.'],
      ],
    }),
    B: on(surf, {
      lead: l('organ', 0.85),
      double: l('twang', 0.5, -12, -0.3),
      harmony: l('organ', 0.4, 0, 0.3),
      parts: [p('clap', 0.5, '....x.x.....x...')],
      bars: [
        ['C', '8...8.9.a...9.8.'],
        ['C', 'c.......a.......'],
        ['F', 'd...d.c.b...8...'],
        ['F', 'b.......a...9...'],
        ['C', '8...8.9.a...9.8.'],
        ['Am', 'a...c...d...c...'],
        ['G', 'b...a...9...7...'],
        ['G7', '9.......5.6.7...'],
      ],
    }),
    C: on(surf, {
      lead: l('twang', 0.85),
      answer: l('mariachi', 0.55, 0, 0.35),
      bars: [
        ['Am', '6666777788887777', 'a...............'],
        ['Am', '8888aaaa88886666', '........c...a...'],
        ['F', '6666888866664444', '8...............'],
        ['F', '4444666688886666', '........b...a...'],
        ['Dm', '4444666699996666', '9...............'],
        ['Dm', '9999bbbb99996666', '........d...b...'],
        ['E7', '7777GGGG77773333', 'a...............'],
        ['E7', '3333GGGG7777aaaa'],
      ],
    }),
    // The Big One: trumpets over the guitar, in the scale of a sea monster.
    W: on(giant, {
      lead: l('mariachi', 0.95, 0, 0.1),
      harmony: l('trumpet', 0.45, 0, -0.35),
      answer: l('twang', 0.75, 0, -0.2),
      grace: true,
      bars: [
        ['E F', 'a.......b...a...', '3333GGGG66664444'],
        ['E E Am E', 'a...9...8...7...', '7777GGGG33333333'],
        ['Dm E', 'b.......a...9...', '44446666GGGG7777'],
        ['E', 'a...............', '3333GGGG7777aaaa'],
      ],
    }),
    X: on(giant, {
      lead: l('mariachi', 0.95, 0, 0.1),
      harmony: l('trumpet', 0.45, 0, -0.35),
      answer: l('twang', 0.75, 0, -0.2),
      grace: true,
      bars: [
        ['Am', 'c.......d...c...', '8888aaaa66668888'],
        ['F', 'b.......a...8...', '6666888844446666'],
        ['Dm', 'd.......b...9...', '9999bbbb66669999'],
        ['E', 'a...K...e.......', '7777GGGG3333GGGG'],
      ],
    }),
    // Click, clack, click, clack, all the way up.
    L: {
      lead: l('organ', 0.75),
      double: l('spiccato', 0.6, 12, 0.3),
      parts: [
        p('blockLow', 0.8, 'x...x...x...x...', { pan: -0.3 }),
        p('tick', 1, '..x...x...x...x.', { pan: 0.3 }),
        p('kick', 0.8, 'x.x.....x.x.....'),
        p('timpani', 0.6, '0.0.0.0.0.0.0000', { hold: 2 }),
        p('strings', 0.2, 'x...............', { hold: 15.5 }),
      ],
      fill: [
        p('swell', 0.8, 'x...............'),
        p('snare', 0.6, 'o.o.o.o.xoxoxxXX'),
      ],
      bars: [
        ['E', 'G.7.a.7.G.7.a.7.'],
        ['F', '6.8.b.8.6.8.b.8.'],
        ['F#', 'B.H.J.H.B.H.J.H.'],
        ['G', '7.9.c.9.7.9.c.9.'],
      ],
    },
    // And down. Hands in the air.
    Y: on(galop, {
      lead: l('calliope', 0.9),
      double: l('twang', 0.55, -12, -0.25),
      answer: l('trombone', 0.55, -12, 0.35),
      bars: [
        ['C', 'c.J.c.a.8.a.c...'],
        ['C', 'c.J.c.a.8...5...', '........5...3...'],
        ['G7', 'b.a.b.9.7.9.b...'],
        ['C', 'a.I.a.8.5...8...', '........8...5...'],
      ],
    }),
    Z: on(galop, {
      lead: l('calliope', 0.9),
      double: l('section', 0.5, 0, 0.2),
      harmony: l('clarinet', 0.45, 0, -0.35),
      answer: l('piccolo', 0.5, 12, 0.4),
      bars: [
        ['C7', 'a.c.a.8.5.8.a.c.'],
        ['F', 'd.K.d.b.8.b.d...'],
        ['D7 G7', 'J.a.9.J.b.9.7.9.'],
        ['C', '8...c...8.......', '..........5.6.7.'],
      ],
    }),
    // The Pike is a pinball machine, so its piano plays boogie.
    P: on(boogie, {
      lead: l('xylophone', 1.05),
      double: l('organ', 0.5, 0, 0.25),
      answer: l('glock', 0.5, 12, 0.4),
      bars: [
        ['C7', 'a.a.c.a.c...8...', '........c.a.c...'],
        ['F7', 'I.I.c.I.c...8...', '........c.I.c...'],
        ['G7', '9.9.b.9.b...7...', '........b.9.b...'],
        ['C7', '8...c...a.8.5...'],
      ],
    }),
    Q: on(boogie, {
      lead: l('organ', 0.8),
      double: l('twang', 0.5, -12, -0.25),
      answer: l('glock', 0.5, 12, 0.4),
      bars: [
        ['C7', 'c.R.c.a.8...a...'],
        ['F7', 'd.c.I.c.8...I...'],
        ['D7 G7', 'J.a.J.9.b.9.7.9.'],
        ['C7', '8...8.8.8.......', '........c.a.c.a.'],
      ],
    }),
  },
  layers: {
    later: [p('shaker', 0.8, 'xoxoxoxoxoxoxoxo', { pan: -0.4 })],
    lead: [
      p('calliope', 0.26, '5...6...7...6...', { hold: 3, pan: 0.45 }),
      p('cowbell', 0.4, 'x...x...x...x...', { pan: 0.45 }),
    ],
    star: sparkle,
    last: [
      p('clap', 0.6, '....x.......x...'),
      p('piano', 0.2, 'x.x.x.x.x.x.x.x.', { hold: 1.6, shift: 12 }),
      p('open', 0.45, '..x...x...x...x.', { pan: 0.3 }),
    ],
    noel: [p('sleigh', 0.5, 'x...x...x...x...', { pan: -0.4 })],
  },
  last: { bpm: 166, key: 2 },
}
