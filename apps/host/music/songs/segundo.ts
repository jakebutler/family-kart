import type { Song } from '../score'
import { l, on, p, sparkle } from './kit'

// El Segundo. An airport at night: four on the floor and a sky of synths.
const jets = [
  p('kick', 0.95, 'x...x...x...x...'),
  p('clap', 0.62, '....x.......x...'),
  p('open', 0.75, '..x...x...x...x.', { pan: 0.3 }),
  p('shaker', 0.75, 'o.oo.ooo.ooo.ooo', { pan: -0.35 }),
  p('deep', 0.85, '..0.0.u...0.0.u.', { hold: 1.7 }),
  p('arp', 0.4, '5678567856785678', { pan: -0.4, hold: 1.6 }),
  p('super', 0.17, '..x..x....x..x..', { hold: 1.4 }),
]
const rush = [
  p('kick', 0.9, 'x...x...x.x.x.x.'),
  p('snare', 0.6, 'o.o.o.o.ooooxxxr'),
  p('swell', 0.6, 'x...............'),
]
/** Up there nothing has any weight. */
const orbit = [
  p('kick', 0.8, 'x.........x.....'),
  p('snap', 0.7, '........x.......', { pan: 0.2 }),
  p('deep', 0.85, '0.....0.0.......', { hold: 6 }),
  p('choir', 0.2, 'x...............', { hold: 15.8 }),
  p('pad', 0.18, 'x...............', { hold: 15.8, shift: 12 }),
  p('vibes', 0.4, '5..6..7..8..7.6.', { hold: 6, pan: 0.4 }),
  p('glock', 0.3, '......8.......7.', { hold: 9, pan: -0.5, shift: 12 }),
]

export const segundo: Song = {
  name: 'Flight Level Four',
  bpm: 136,
  width: 16,
  key: 2,
  swing: 0,
  gain: 0.89,
  intro: 'I',
  form: 'ABACD',
  stretches: [
    { words: /blast|launch|rocket/, play: 'L' },
    { words: /re-?entry/, play: 'R' },
    { words: /the ring|orbit|station|space|dunes/, play: 'ST' },
  ],
  fill: rush,
  sections: {
    I: {
      lead: l('lead', 0.6),
      parts: [
        p('arp', 0.45, '5678567856785678', { pan: -0.4, hold: 1.6 }),
        p('pad', 0.2, 'x...............', { hold: 15.5 }),
        p('kick', 0.85, 'x...x...x...x...'),
        p('swell', 0.6, '................x...............'),
        p('snare', 0.5, '................o.o.o.o.ooooxxxx'),
      ],
      bars: [
        ['F', '................'],
        ['G', '........7...9...'],
      ],
    },
    A: on(jets, {
      lead: l('lead', 0.9),
      double: l('super', 0.35, 0, 0.3),
      bars: [
        ['F', 'a.....9.8.....9.'],
        ['G', 'b.....a.9.....7.'],
        ['Am', 'c.....a.8.....9.'],
        ['Em', 'a...9...7.......'],
        ['F', 'a.....9.8.....a.'],
        ['G', 'c.....b.9.....b.'],
        ['C', 'c...a...8...a...'],
        ['G/B', '9.......7...5...'],
      ],
    }),
    B: on(jets, {
      lead: l('horns', 0.85),
      double: l('lead', 0.45, 12, 0.3),
      harmony: l('section', 0.42, 0, -0.35),
      bars: [
        ['Dm', '9...8.9.b...9...'],
        ['Em', 'a...9.a.c...a...'],
        ['F', 'b...a.b.d...b...'],
        ['G', 'c.......b.a.9.7.'],
        ['Dm', '9...8.9.b...9...'],
        ['Em', 'a...9.a.c...7...'],
        ['F', '8.......a.......'],
        ['G', '9.....a.b...9...'],
      ],
    }),
    // Above the clouds.
    C: {
      lead: l('flute', 0.85),
      answer: l('vibes', 0.5, 0, -0.35),
      parts: [
        p('pad', 0.2, 'x...............', { hold: 15.5 }),
        p('arp', 0.42, '5678765856787658', { pan: -0.4, hold: 2 }),
        p('deep', 0.8, '0...............', { hold: 12 }),
        p('snap', 0.8, '....x.......x...', { pan: 0.2 }),
        p('hat', 0.7, '..o...o...o...o.', { pan: 0.3 }),
      ],
      bars: [
        ['Am', '8.......7...8...'],
        ['FM7', 'a...........9...', '....6.8.a.......'],
        ['C', 'c...........a...', '....8.a.c.......'],
        ['G', '9...........b...', '....7.9.b.......'],
      ],
    },
    D: {
      lead: l('super', 0.62),
      fill: rush,
      parts: [
        p('pad', 0.2, 'x...............', { hold: 15.5 }),
        p('arp', 0.42, '5678567856785678', { pan: -0.4, hold: 1.6 }),
        p('deep', 0.75, '0.0.0.0.0.0.0.0.', { hold: 1.6 }),
        p(
          'snare',
          0.55,
          'o...o...o...o...o...o...o...o...o.o.o.o.o.o.o.o.ooooooooxxxxxxxx',
        ),
        p('kick', 0.85, 'x...x...x...x...'),
      ],
      bars: [
        ['Am', 'a.......8...a...'],
        ['F', 'd...........c...'],
        ['G', 'b...........9...'],
        ['G', 'c...b...a...9...'],
      ],
    },
    // The Ring: a theremin over chords that are a little too bright for Earth.
    S: on(orbit, {
      lead: l('theremin', 0.95),
      bars: [
        ['C', 'a.......J...c...'],
        ['D', 'J...........9...'],
        ['Bm', '9...J...d...J...'],
        ['Em', 'c.......7.......'],
      ],
    }),
    T: on(orbit, {
      lead: l('theremin', 0.95),
      double: l('strings', 0.4, -12, 0.2),
      fill: [p('swell', 0.6, 'x...............'), ...orbit.slice(0, 2)],
      bars: [
        ['C', 'g.......d...c...'],
        ['D', 'd.......J...d...'],
        ['Am7', 'c.......a...8...'],
        ['D7sus G', '9...............'],
      ],
    }),
    // Blast Off. Everything leans back.
    L: {
      lead: l('horns', 0.95),
      double: l('super', 0.4, 0, 0.3),
      harmony: l('section', 0.45, 0, -0.35),
      parts: [
        p(
          'kick',
          0.95,
          'x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.x.x.x.x.xxxxxxxx',
        ),
        p(
          'snare',
          0.55,
          '................o...o...o...o...o.o.o.o.o.o.o.o.xoxoxoxoxxxxXXXX',
        ),
        p('deep', 0.85, '0.0.0.0.0.0.0.0.', { hold: 1.7 }),
        p('arp', 0.45, '5678567856785678', { pan: -0.4, hold: 1.6 }),
        p('timpani', 0.6, '0.......0.....00', { hold: 6 }),
        p('choir', 0.18, 'x...............', { hold: 15.8 }),
      ],
      fill: [p('swell', 0.9, 'x...............')],
      bars: [
        ['FM7', 'a.......8...a...'],
        ['G', 'b.......9...b...'],
        ['Am', 'c.......a...c...'],
        ['G', 'd...c...b...9...'],
      ],
    },
    // Coming back in a ball of fire.
    R: {
      lead: l('super', 0.75),
      double: l('horns', 0.7, -12, 0.2),
      parts: [
        p('kick', 0.95, 'x...x...x...x...'),
        p('snare', 0.65, '....x.......x.oo'),
        p('taiko', 0.75, 'x..x..x.x..x..xx', { pan: -0.3 }),
        p('hat', 0.85, 'x.x.x.x.x.x.x.x.', { pan: 0.3 }),
        p('deep', 0.85, '0.0.0.u.0.0.0.w.', { hold: 1.7 }),
        p('power', 0.32, '0.....0.0...0...', {
          shift: 12,
          hold: 4,
          pan: -0.45,
        }),
        p('power', 0.28, 'f.....f.f...f...', { shift: 12, hold: 4, pan: 0.45 }),
        p('arp', 0.35, '8765876587658765', { hold: 1.4, pan: 0.4 }),
      ],
      bars: [
        ['Am', 'a.a.a.8.9...c...'],
        ['F', 'a.a.a.8.9...8...'],
        ['Dm', 'b.b.b.9.a...d...'],
        ['E7', 'a...9...7...G...'],
      ],
    },
  },
  layers: {
    later: [p('ride', 0.7, 'x...x...x...x...', { pan: 0.4 })],
    lead: [
      p('glock', 0.3, '8.....7.....6...', { hold: 4, pan: 0.5, shift: 12 }),
      p('tamb', 0.5, '....x.......x...', { pan: 0.35 }),
    ],
    star: sparkle,
    last: [
      p('hat', 0.75, 'xoxoxoxoxoxoxoxo', { pan: -0.3 }),
      p('section', 0.22, 'x.....x.........', { hold: 4 }),
      p('arp', 0.3, '8.7.6.5.8.7.6.5.', { pan: 0.45, hold: 2 }),
    ],
    noel: [p('sleigh', 0.5, 'x...x...x...x...', { pan: -0.4 })],
  },
  last: { bpm: 146, key: 4 },
}
