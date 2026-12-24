import type { Song } from '../score'
import { l, on, p, sparkle, without } from './kit'

// Balloon Park: the band of a summer fair, with a tuba that cannot sit still.
const fair = [
  p('parade', 0.75, 'x.......x.......'),
  p('march', 0.55, '....x.oo....x.xx', { pan: 0.2 }),
  p('block', 0.5, '..x...x...x...x.', { pan: -0.4 }),
  p('tuba', 0.85, '0...f...0...f.w.', { hold: 2.2 }),
  p('banjo', 0.24, '..x...x...x...x.', { hold: 1.6 }),
  p('accordion', 0.13, '..x...x...x...x.', { hold: 1.3 }),
]
export const park: Song = {
  name: 'Bounce House Rag',
  bpm: 132,
  width: 16,
  key: 5,
  swing: 0.12,
  gain: 1.24,
  intro: 'I',
  form: 'ABAC',
  fill: [
    p('parade', 0.75, 'x...x...x...x...'),
    p('march', 0.65, 'x.x.xoxoxoxoxXxr', { pan: 0.2 }),
    p('cowbell', 0.5, '............x.x.', { pan: -0.4 }),
  ],
  sections: {
    I: {
      lead: l('trombone', 0.9, -12),
      double: l('clarinet', 0.7),
      parts: [
        p('march', 0.65, 'x...x...x.x.x...xoxoxoxoxxxxXxXr', { pan: 0.2 }),
        p('parade', 0.8, 'x...x...x.x.x...'),
      ],
      bars: [
        ['C', '5...6...5.F.5...'],
        ['G7', '9...7...5.6.7...'],
      ],
    },
    A: on(fair, {
      lead: l('clarinet', 0.9),
      double: l('calliope', 0.42, 12, 0.3),
      answer: l('trombone', 0.62, -12, -0.3),
      bars: [
        ['C', '5.3.5...8.5.8...'],
        ['C', 'a.8.a...c.......', '..........8.7.8.'],
        ['F', 'b.a.9.8.6...8...'],
        ['C', 'a...8...5.......', '..........5.F.5.'],
        ['C', '5.3.5...8.5.8...'],
        ['Am', 'a.8.a...c...a...'],
        ['D7 G7', '9.9.J.9.b.a.9.7.'],
        ['C', '8...a...8.......', '..........5.6.7.'],
      ],
    }),
    B: on(fair, {
      lead: l('trumpet', 0.85),
      harmony: l('horns', 0.5, 0, -0.3),
      answer: l('piccolo', 0.45, 12, 0.4),
      bars: [
        ['F', '6...8.6.4...6...'],
        ['F', '8...b.8.6.......', '........8.b.8.6.'],
        ['C', '5...8.5.3...5...'],
        ['C', '8...a.8.5.......', '........8.a.8.5.'],
        ['Dm', '9...b.9.6...9...'],
        ['G7', '7...9.7.5.......', '........7.9.7.5.'],
        ['C', 'a.9.8.7.8...5...'],
        ['G7', '9.......5.6.7...'],
      ],
    }),
    // Stop, bounce, go.
    C: {
      lead: l('xylophone', 0.9),
      double: l('piccolo', 0.4, 12, 0.3),
      answer: l('tuba', 0.8, -24),
      parts: [
        p('parade', 0.85, 'x.......x...x...'),
        p('clap', 0.6, '....x.......x...'),
        p('section', 0.24, 'x...........x...', { hold: 1.6 }),
        p('block', 0.6, 'x.o.x.o.x.o.x.xx', { pan: -0.4 }),
      ],
      bars: [
        ['C', '8.7.8.a.c.......', '........5.6.7...'],
        ['C', '8.7.8.a.c.......', '........8.7.6...'],
        ['F', 'd.c.b.a.b.......', '........6.7.6...'],
        ['G7', 'b.a.9.7.9.......', '........5.6.7...'],
        ['C', '8.7.8.a.c.......', '........5.6.7...'],
        ['A7', 'a.I.a.H.6.......', '........6.7.6...'],
        ['D7', '9.H.9.J.d.......', '........6.7.6...'],
        ['G7', 'c.d.b.a.9...7...'],
      ],
    },
  },
  layers: {
    lead: [
      p('glock', 0.26, '8...7...6...7...', { shift: 12, pan: 0.45, hold: 4 }),
    ],
    star: sparkle,
    // Only a few balloons are left.
    hot: [
      p('xylophone', 0.3, '5678765456787654', { hold: 1.3, pan: 0.45 }),
      p('shaker', 0.8, 'xoxoxoxoxoxoxoxo', { pan: -0.4 }),
    ],
    last: [
      p('clap', 0.6, '....x.......x...'),
      p('horns', 0.22, 'x.......x.......', { hold: 5 }),
      p('march', 0.4, 'xoxoxoxoxoxoxoxo', { pan: -0.25 }),
    ],
    noel: [p('sleigh', 0.5, 'x...x...x...x...', { pan: -0.4 })],
  },
  last: { bpm: 146, key: 7 },
}

// Jojo's Box Fort: on tiptoe, because she is asleep. And then she is not.
const tiptoe = [
  p('snap', 0.85, '....x.......x...', { pan: 0.2 }),
  p('brush', 0.8, 'x..ox..ox..ox.oo', { pan: -0.25 }),
  p('upright', 0.8, '0...f...0...t.w.', { hold: 2.4 }),
  p('vibes', 0.14, '......x.........', { hold: 7 }),
]
const chase = [
  p('kick', 0.85, 'x.....x.x...x...'),
  p('snare', 0.6, '....x..o....x.oo'),
  p('hat', 0.85, 'x.x.x.x.x.x.x.x.', { pan: 0.3 }),
  p('timpani', 0.6, '0.......0...f...', { shift: 12, hold: 6, pan: -0.15 }),
  p('bass', 0.85, '0.0.u.0.0.f.v.w.', { hold: 1.7 }),
  p('spiccato', 0.3, '1.1.3.1.4.1.3.1.', { hold: 1, pan: -0.35 }),
  p('trombone', 0.26, '0.....0.........', { shift: 12, hold: 1.6, pan: 0.35 }),
]
export const fort: Song = {
  name: 'Paws and Boxes',
  bpm: 108,
  width: 16,
  key: -2,
  swing: 0.24,
  gain: 1.05,
  intro: 'I',
  form: 'ABAC',
  // Not a place but a mood: this is what it sounds like when she wakes up.
  stretches: [{ words: /awake/, play: 'JK' }],
  sections: {
    I: {
      parts: [
        ...without(tiptoe, 'vibes'),
        p('bassoon', 0.8, 'n...m...L...l...k...M...n.......', {
          tune: true,
          shift: -12,
        }),
      ],
      bars: [
        ['Am', '................'],
        ['E7 Am', '................'],
      ],
    },
    A: on(tiptoe, {
      lead: l('pizz', 1.05),
      double: l('bassoon', 0.62, -12, -0.25),
      answer: l('clarinet', 0.5, 0, 0.35),
      bars: [
        ['Am', '6...8.7.6...3...'],
        ['Am', '6...8.9.I.9.8.6.'],
        ['Dm', '9...b.a.9...6...'],
        ['Am', '8.7.6.......3.G.', '......a.I.a.....'],
        ['Am', '6...8.7.6...a...'],
        ['F', 'b.a.9.8.6...8...'],
        ['Bm7b5 E7', '9...7...G...7...'],
        ['Am', '6...............', '........3.4.F.G.'],
      ],
    }),
    // One paw, then the other.
    B: on(tiptoe, {
      lead: l('pizz', 1.0),
      double: l('xylophone', 0.4, 12, 0.3),
      answer: l('bassoon', 0.65, -12, -0.3),
      parts: [p('block', 0.5, 'x.o...x.o.......', { pan: 0.45 })],
      bars: [
        ['Am', '6.6...6.6...8...', '....8.......6...'],
        ['G', '5.5...5.5...7...', '....7.......5...'],
        ['F', '4.4...4.4...6...', '....6.......4...'],
        ['E7', '3...G...7...9...'],
        ['Am', '8.8...8.8...a...', '....a.......8...'],
        ['D7', '9.9...J.J...9...', '....J.......6...'],
        ['F E7', '8.6.4.6.7.G.3...'],
        ['Am', '6...............', '....6.5.F.4.3...'],
      ],
    }),
    C: on(tiptoe, {
      lead: l('clarinet', 0.85),
      answer: l('vibes', 0.55, 0, 0.35),
      grace: true,
      parts: [p('strings', 0.12, 'x...............', { hold: 15.5 })],
      bars: [
        ['Dm', 'b.......a.9.....', '....6.9.........'],
        ['Am', 'a.......8.6.....', '....3.6.........'],
        ['E7', '9...7...9...G...'],
        ['Am', '6.......3.......', '..........6.8.a.'],
        ['Dm', 'b...a...9...b...'],
        ['Am', 'a...8...6...8...'],
        ['F', '6...8...b...a...'],
        ['E7', 'G...7...3.......', '........9.8.7.G.'],
      ],
    }),
    J: on(chase, {
      lead: l('spiccato', 1.0),
      double: l('trombone', 0.6, -12, -0.25),
      answer: l('xylophone', 0.55, 0, 0.35),
      bars: [
        ['Am', '6.6.8.6.9.6.I.9.'],
        ['Am', '8.6.5.6.6.......', '........6.8.a.d.'],
        ['Dm', '9.9.b.9.d.9.b.a.'],
        ['E7', '7.G.7.9.b.9.7.G.'],
      ],
    }),
    K: on(chase, {
      lead: l('section', 0.85),
      double: l('spiccato', 0.7, 0, 0.25),
      harmony: l('horns', 0.45, 0, -0.35),
      answer: l('xylophone', 0.5, 0, 0.35),
      bars: [
        ['Am', '6.6.8.6.9.6.I.9.'],
        ['F', '8.a.b.a.8.6.8...'],
        ['Bm7b5 E7', 'b.9.7.6.G.7.9.b.'],
        ['Am', 'a...8...6.......', '........a.8.6.3.'],
      ],
    }),
  },
  layers: {
    star: sparkle,
    last: [
      p('tick', 0.9, 'x...x...x...x...', { pan: 0.4 }),
      p('spiccato', 0.22, '1234123412341234', { hold: 1, pan: -0.4 }),
      p('kick', 0.7, 'x.......x.......'),
    ],
    lead: [p('celesta', 0.3, '8.......7.......', { pan: 0.45, hold: 6 })],
    noel: [p('sleigh', 0.4, 'x.......x.......', { pan: -0.4 })],
  },
  fill: [
    p('snap', 0.85, '....x.......x.x.', { pan: 0.2 }),
    p('timpani', 0.55, '........0.0.0000', { hold: 3, shift: 12 }),
    p('march', 0.4, '........ooooxxxr', { pan: -0.2 }),
  ],
  last: { bpm: 124, key: 0 },
}

// The Mantelpiece: a music box plays old carols that belong to everyone.
const waltz = [
  p('pizz', 0.7, '0...........', { hold: 5, shift: 12 }),
  p('harp', 0.24, '....x...x...', { hold: 5 }),
  p('triangle', 0.7, 'x...........', { pan: 0.5 }),
  p('sleigh', 0.42, '....x...x...', { pan: -0.4 }),
  p('strings', 0.15, 'x...........', { hold: 11.6 }),
]
const carol = {
  lead: l('musicbox', 1.05),
  double: l('celesta', 0.4, 12, 0.3),
}
export const mantel: Song = {
  name: 'Carols under Glass',
  bpm: 138,
  width: 12,
  beats: 3,
  key: 5,
  swing: 0,
  gain: 1.44,
  form: 'TWNG',
  sections: {
    // O Tannenbaum. Traditional, German.
    T: on(waltz, {
      ...carol,
      harmony: l('flute', 0.35, 0, -0.3),
      bars: [
        ['C', '8..88...9...'],
        ['C C Am', 'a..aa.....a.'],
        ['Dm7 Dm7 G7', '9.a.b...7...'],
        ['G7 C C', '9...8...5...'],
        ['C', '8..88...9...'],
        ['C C Am', 'a..aa.....a.'],
        ['Dm7 Dm7 G7', '9.a.b...7...'],
        ['G7 C C', '9...8.....c.'],
        ['C F F', 'c.a.d.....c.'],
        ['G7', 'c.b.b.....b.'],
        ['G7', 'b.9.c.....b.'],
        ['G7 C C', 'b.a.a...5...'],
        ['C', '8..88...9...'],
        ['C C Am', 'a..aa.....a.'],
        ['Dm7 Dm7 G7', '9.a.b...7...'],
        ['G7 C C', '9...8...5...'],
      ],
    }),
    // We Wish You a Merry Christmas. Traditional, English.
    W: on(waltz, {
      ...carol,
      harmony: l('clarinet', 0.4, 0, -0.3),
      parts: [p('tamb', 0.5, 'x...x...x...', { pan: 0.4 })],
      bars: [
        ['C', '8...8.9.8.7.'],
        ['F', '6...6...6...'],
        ['D7', '9...9.a.9.8.'],
        ['G', '7...5...5...'],
        ['E7', 'a...a.b.a.9.'],
        ['Am', '8...6...5.5.'],
        ['Dm Dm G7', '6...9...7...'],
        ['C', '8.......5...'],
        ['C', '8...8...8...'],
        ['G', '7.......7...'],
        ['Am G F', '8...7...6...'],
        ['G', '5.......9...'],
        ['C G Am', 'a...9...8...'],
        ['C', 'c...5...5.5.'],
        ['Dm Dm G7', '6...9...7...'],
        ['C', '8.......3.2.'],
      ],
    }),
    // The First Noel. Traditional, English.
    N: on(waltz, {
      lead: l('musicbox', 0.95, 12),
      double: l('ooh', 0.55),
      answer: l('glock', 0.3, 12, 0.4),
      bars: [
        ['C', '1.....2.3.4.'],
        ['C C G', '5.......6.7.', '....8.7.....'],
        ['Am Em F', '8...7...6...'],
        ['C C G', '5.......6.7.', '....3.5.....'],
        ['Am Em F', '8...7...6...'],
        ['C F G', '5...6...7...'],
        ['C C G7', '8...5...4...'],
        ['C', '3.......3.2.', '....5.8.....'],
        ['C', '1.....2.3.4.'],
        ['C', '5.......8.7.', '....3.5.....'],
        ['F', '6.......6...', '....8.b.....'],
        ['C', '5...........', '....8.a.c...'],
        ['Am Em F', '8...7...6...'],
        ['C F G', '5...6...7...'],
        ['C C G7', '8...5...4...'],
        ['C', '3.......6...'],
      ],
    }),
    // Greensleeves. Traditional, English.
    G: on(waltz, {
      ...carol,
      harmony: l('strings', 0.35, 0, -0.3),
      bars: [
        ['Am', '8.......9...'],
        ['Am', 'a.....b.a...'],
        ['G', '9.......7...'],
        ['G', '5.....6.7...'],
        ['Am', '8.......6...'],
        ['Am', '6.....G.6...'],
        ['E', '7.......G...'],
        ['E E Am', '3.......6...'],
        ['C', 'c...........'],
        ['C', 'c.....b.a...'],
        ['G', '9.......7...'],
        ['G', '5.....6.7...'],
        ['Am', '8.....7.6...'],
        ['E7', 'G.....F.G...'],
        ['Am', '6...........'],
        ['G7', '........5...', '5.7.9.b.....'],
      ],
    }),
  },
  layers: {
    lead: [p('flute', 0.26, '5...6...7...', { hold: 3.6, pan: 0.45 })],
    star: [
      p('arp', 0.42, '567876567876', { hold: 1.4, pan: -0.45 }),
      p('glock', 0.3, '8...7...8...', { shift: 12, pan: 0.5, hold: 4 }),
    ],
    hot: [
      p('brush', 0.8, 'x...x.o.x.o.', { pan: 0.25 }),
      p('spiccato', 0.22, '1.2.3.4.3.2.', { shift: 12, hold: 1.2, pan: 0.35 }),
    ],
    last: [
      p('timpani', 0.6, '0...........', { hold: 8 }),
      p('march', 0.45, '....x.oox.oo', { pan: 0.2 }),
      p('horns', 0.22, 'x...........', { hold: 10 }),
      p('tamb', 0.6, 'x...x...x...', { pan: -0.4 }),
    ],
  },
  last: { bpm: 164, key: 7 },
}
