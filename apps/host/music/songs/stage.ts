import type { Bar, Song } from '../score'
import { l, on, p, without } from './kit'

// Everything between the races. One tune belongs to the family: it is whistled
// in the menu, hummed over the points and played by everybody for the winner.

const family: Bar[] = [
  ['C', '5..8..a.9..8.6..'],
  ['Am7', '5...3.5.8.......', '..........5.6.8.'],
  ['C/E', '5..8..a.c..a.9..'],
  ['F G', 'a...9.8.9.......', '..........7.9.b.'],
  ['Am', 'c..a..8.6..8.9..'],
  ['F', '8..9..a.8..6....', '............6.8.'],
  ['Dm7 G7', '6..8..9.a..c.b.a'],
  ['G C', '9...7...8.......', '..........5.6.7.'],
]

const porch = [
  p('kick', 0.75, 'x.....x.x.......'),
  p('snap', 0.85, '....x.......x...', { pan: 0.2 }),
  p('shaker', 0.8, 'x.oxx.oxx.oxx.ox', { pan: -0.35 }),
  p('upright', 0.85, '0.....0.f.....w.', { hold: 3.5 }),
  p('ukulele', 0.3, 'x..xo.x.x..xo.xo', { hold: 1.7 }),
]
const sleighs = [
  p('sleigh', 0.55, 'x.o.x.o.x.o.x.o.', { pan: -0.4 }),
  p('celesta', 0.24, '8...7...6...7...', { pan: 0.45, hold: 5 }),
]
const hush = [
  p('harp', 0.34, '0.1.2.3.4.3.2.1.', { hold: 6, pan: -0.35 }),
  p('strings', 0.17, 'x...............', { hold: 15.5 }),
]
/** Nobody is here yet. The tree is lit, the fire is on, and a cat is asleep. */
export const title: Song = {
  name: 'Under the Tree',
  bpm: 84,
  width: 16,
  key: 5,
  swing: 0.06,
  gain: 1.1,
  form: 'ABCB',
  soft: true,
  sections: {
    A: {
      lead: l('musicbox', 0.95, 12),
      double: l('celesta', 0.35, 0, 0.25),
      parts: [p('musicbox', 0.32, '1...3...2...4...', { hold: 5, pan: -0.3 })],
      bars: family,
    },
    B: on(hush, {
      lead: l('flute', 0.62),
      harmony: l('clarinet', 0.42, 0, -0.35),
      answer: l('musicbox', 0.6, 12, 0.35),
      bars: family,
    }),
    C: on(hush, {
      lead: l('celesta', 0.8, 0),
      double: l('ooh', 0.4, 0, -0.2),
      parts: [p('upright', 0.6, '0.......f.......', { hold: 7 })],
      bars: [
        ['Am', 'a...8...6...8...'],
        ['F', '8.....6.4.......'],
        ['C', '5...8...a...9...'],
        ['G', '7.....9.5.......'],
        ['Am', 'a...8...6...8...'],
        ['F', 'b.....a.8.......'],
        ['Dm7', '9...8...6...9...'],
        ['G7', '9...b...9...7...'],
      ],
    }),
  },
  layers: {
    noel: [p('sleigh', 0.32, 'x.......x.o.....', { pan: -0.4 })],
  },
}

export const menu: Song = {
  name: 'Family Kart',
  bpm: 108,
  width: 16,
  key: 5,
  swing: 0.16,
  gain: 1.07,
  intro: 'I',
  form: 'ABAC',
  fill: [
    p('kick', 0.75, 'x.......x...x...'),
    p('snap', 0.85, '....x.......x.x.', { pan: 0.2 }),
    p('conga', 0.55, '........1.2.3.44', { pan: -0.3 }),
  ],
  sections: {
    I: on(porch, {
      bars: [
        ['C', '................'],
        ['F G', '................'],
      ],
    }),
    A: on(porch, {
      lead: l('whistle', 0.8, 12),
      double: l('nylon', 0.5, 0, 0.25),
      answer: l('marimba', 0.55, 0, 0.35),
      bars: family,
    }),
    B: on(porch, {
      lead: l('accordion', 0.75),
      harmony: l('clarinet', 0.42, 0, -0.35),
      answer: l('glock', 0.4, 12, 0.4),
      parts: [p('piano', 0.18, '..x...x...x...x.', { hold: 1.6 })],
      bars: [
        ['F', '6...8...b...a...'],
        ['C/E', '8...5.6.8.......', '........c.a.8...'],
        ['Dm7', '9...8.9.b...9...'],
        ['C', 'a...8...5.......', '........8.a.c...'],
        ['F', '6...8...b...a...'],
        ['Em Am', 'c...a...8...a...'],
        ['Dm7', '9..8..6.9..b.a.9'],
        ['G7', '9.......7.......', '....b.9.7.5.....'],
      ],
    }),
    C: on(without(porch, 'shaker'), {
      lead: l('ep', 0.85),
      answer: l('whistle', 0.45, 12, 0.35),
      parts: [
        p('strings', 0.14, 'x...............', { hold: 15.5 }),
        p('tamb', 0.6, '....x.......x...', { pan: -0.35 }),
      ],
      bars: [
        ['Am', 'a...8...6.8.9...'],
        ['F', '8.....6.4.......', '........6.8.b.a.'],
        ['C', '5...8...a.8.9...'],
        ['G', '7.....9.5.......', '........7.9.b.9.'],
        ['Am', 'a...8...6.8.9...'],
        ['F', 'b.....a.8.......', '........6.8.b...'],
        ['Dm7', '9..8..6.9..a.b..'],
        ['G7', '9...b...9...7...'],
      ],
    }),
  },
  layers: {
    noel: sleighs,
    // Somebody is choosing: a little more pep.
    hot: [
      p('conga', 0.42, '1..2..3.4..2.3.4', { pan: -0.3 }),
      p('mute', 0.26, '5.6.7.6.5.6.8.7.', { pan: 0.4, hold: 1.1 }),
    ],
  },
}

const easy = [
  p('kick', 0.75, 'x.....x.x.......'),
  p('rim', 0.7, '....x.......x...', { pan: 0.15 }),
  p('shaker', 0.8, 'x.o.x.o.x.o.x.o.', { pan: 0.35 }),
  p('bass', 0.85, '0.....0.f...u.w.', { hold: 3 }),
  p('ep', 0.24, 'x.....x.........', { hold: 5 }),
  p('mute', 0.3, '..5...6...7...6.', { pan: -0.45, hold: 1.2 }),
]
export const cup: Song = {
  name: 'Points and Places',
  bpm: 104,
  width: 16,
  key: 2,
  swing: 0.24,
  gain: 0.98,
  form: 'ABC',
  fill: [
    p('kick', 0.75, 'x.....x.x...x...'),
    p('rim', 0.7, '....x.......x.xx', { pan: 0.15 }),
    p('conga', 0.55, '........4.3.2.11', { pan: -0.3 }),
  ],
  sections: {
    A: on(easy, {
      lead: l('marimba', 1.0),
      answer: l('vibes', 0.5, 0, 0.35),
      bars: [
        ['C', '5..8..a...9.8...'],
        ['Am', '6..8..a...9.8...'],
        ['F', '6..8..b...a.9...'],
        ['G', '9.....7...5.....', '....7.9.b.......'],
        ['C', '5..8..a...c.a...'],
        ['Em', '7..9..c...a.7...'],
        ['FM7', 'a..9..8...6.8...'],
        ['G7', '9.....b...9.7...'],
      ],
    }),
    B: on(easy, {
      lead: l('ep', 0.95),
      double: l('glock', 0.3, 12, 0.35),
      harmony: l('flute', 0.4, 0, -0.3),
      bars: [
        ['FM7', 'a...9.8.a...c...'],
        ['G', 'b...a.9.b...9...'],
        ['G7', '7...9...b...9...'],
        ['Am', '8.......6...8...'],
        ['Dm', '9...8.6.9...b...'],
        ['G7', '9...7.5.7...9...'],
        ['C', '8.....5.3...5...'],
        ['G7', '7.......5...7...'],
      ],
    }),
    C: on(easy, {
      lead: l('vibes', 0.95),
      double: l('ooh', 0.4, 0, -0.2),
      answer: l('marimba', 0.5, 0, 0.35),
      bars: family,
    }),
  },
}

/** Between two races in December: Deck the Halls. Traditional, Welsh. */
export const deck: Song = {
  ...cup,
  name: 'Deck the Hallway',
  key: 5,
  form: 'DEC',
  layers: { noel: sleighs },
  sections: {
    ...cup.sections,
    D: on(easy, {
      lead: l('celesta', 1.25, 12),
      double: l('ep', 0.45),
      harmony: l('vibes', 0.4, 0, -0.3),
      bars: [
        ['C', 'c.....b.a...9...'],
        ['Am G C C', '8...9...a...8...'],
        ['G7', '9.a.b.9.a.....9.'],
        ['C', '8...7...8.......'],
        ['C', 'c.....b.a...9...'],
        ['Am G C C', '8...9...a...8...'],
        ['G7', '9.a.b.9.a.....9.'],
        ['C', '8...7...8.......'],
      ],
    }),
    E: on(easy, {
      lead: l('marimba', 1.0),
      double: l('ooh', 0.4, 0, 0.2),
      answer: l('glock', 0.35, 12, 0.4),
      bars: [
        ['G7', '9.....a.b...9...'],
        ['C', 'a.....b.c...9...'],
        ['C', 'a.J.c...d.e.g...'],
        ['G D7 G G', 'e...d...c.......', '........9.J.d...'],
        ['C', 'c.....b.a...9...'],
        ['Am G C C', '8...9...a...8...'],
        ['F', 'd.d.d.d.c.....b.'],
        ['G7 C', 'a...9...8.......', '........a.c.a...'],
      ],
    }),
  },
}

const party = [
  p('kick', 0.9, 'x...x...x...x...'),
  p('clap', 0.65, '....x.......x...'),
  p('march', 0.5, '..oo..oo..oo.xxx', { pan: 0.25 }),
  p('tamb', 0.7, 'x.o.x.o.x.o.x.o.', { pan: -0.35 }),
  p('bass', 0.85, '0..0..u.0..0..w.', { hold: 2.2 }),
  p('piano', 0.22, '..x...x...x...x.', { hold: 1.6 }),
  p('strings', 0.15, 'x...............', { hold: 15.5 }),
]
export const podium: Song = {
  name: 'Winners’ Circle',
  bpm: 122,
  width: 16,
  key: 3,
  swing: 0.04,
  gain: 0.92,
  intro: 'I',
  form: 'AB',
  fill: [
    p('kick', 0.9, 'x...x...x...x...'),
    p('snare', 0.6, 'o.o.o.o.xoxoxxxr'),
    p('tom', 0.6, '........o.m.k.q.', {
      shift: -7,
      tune: true,
      hold: 4,
      pan: -0.2,
    }),
  ],
  sections: {
    // Stand up, please.
    I: {
      lead: l('section', 1.0),
      double: l('trumpet', 0.6, 0, 0.3),
      harmony: l('horns', 0.7, 0, -0.35),
      fill: [
        p('march', 0.7, 'oooooooooxoxxxXr', { pan: 0.2 }),
        p('swell', 0.7, 'x...............'),
      ],
      parts: [
        p('timpani', 0.75, '0...0...0...0.0.0.......0.......', { hold: 7 }),
        p('trombone', 0.45, 'x.......x.......', { hold: 7 }),
        p('tuba', 0.7, '0.......0.......', { hold: 7 }),
        p('strings', 0.18, 'x...............', { hold: 15.5 }),
        p('crash', 0.6, 'x...............................'),
        p('march', 0.5, 'x.xxx...x.xxx...', { pan: 0.2 }),
      ],
      bars: [
        ['C', '5.558.....5.8...'],
        ['F', '8.88b.....a.b...'],
        ['Dm G7', '6..8..9.a..c.b.9'],
        ['C', 'c...............'],
      ],
    },
    A: on(party, {
      lead: l('section', 0.95),
      double: l('glock', 0.35, 12, 0.35),
      harmony: l('horns', 0.5, 0, -0.35),
      answer: l('piccolo', 0.45, 12, 0.4),
      bars: family,
    }),
    B: on(party, {
      lead: l('trumpet', 0.9),
      harmony: l('section', 0.5, 0, -0.3),
      answer: l('glock', 0.4, 12, 0.4),
      bars: [
        ['FM7', 'a...8...a...c...'],
        ['G', 'b...9...b...9...'],
        ['Em', 'c...a.9.7...5...'],
        ['Am', '8...9...a.......', '..........8.a.c.'],
        ['F', 'd...c...a...8...'],
        ['D7', '9...J...a...9...'],
        ['G', 'c...b...9...7...'],
        ['G7', '9.......b...a.9.', '....b.d.........'],
      ],
    }),
  },
  layers: { noel: [sleighs[0]] },
}
