import type { Part, Section, Song } from './band'
import type { GpKey } from './gp-courses'

/** Sharing a rhythm section keeps every tune short and easy to change. */
const make = (
  parts: Part[],
  s: Omit<Section, 'parts'> & { parts?: Part[] },
): Section => ({ ...s, parts: [...parts, ...(s.parts ?? [])] })

// Lindsay. "Orange Crate Two-Step": a train beat, a banjo that never stops and
// a fiddle. The freeze on the last lap brings sleigh bells and a celesta.
const train: Part[] = [
  { voice: 'kick', line: 'x.......x.......', level: 0.36 },
  { voice: 'rim', line: 'ooooxoooooooxoxo', level: 0.075, lane: 2 },
  { voice: 'snare', line: '....x.......x...', level: 0.12 },
  { voice: 'shaker', line: 'o.x.o.x.o.x.o.x.', level: 0.1, lane: 0 },
  { voice: 'bass', line: '0.......f.......', level: 0.36, hold: 5 },
  { voice: 'banjo', line: '1324132413241324', level: 0.115, lane: 0, hold: 3 },
  { voice: 'funk', line: '....x.......x...', level: 0.075, hold: 1.4 },
]
const trainFill: Part[] = [
  { voice: 'kick', line: 'x.......x.......', level: 0.36 },
  { voice: 'snare', line: 'o.o.x.o.ooooxxxx', level: 0.12 },
]
const country: Song = {
  name: 'Orange Crate Two-Step',
  bpm: 118,
  key: 2,
  swing: 0.08,
  gain: 1.22,
  form: 'ABDC',
  sections: {
    A: make(train, {
      lead: 'twang',
      level: 0.27,
      fill: trainFill,
      bars: [
        ['C', '5.6.8...a...9.8.'],
        ['C', '6.5.3...5.......'],
        ['F', '6.8.9...8.6.8...'],
        ['C', '5...3.2.1...3...'],
        ['C', '5.6.8...a...9.8.'],
        ['D7', '6.8.9...J.a.9...'],
        ['G', '7...9...c...b.a.'],
        ['G7', '9.......7.6.5...'],
      ],
    }),
    B: make(train, {
      lead: 'fiddle',
      level: 0.24,
      fill: trainFill,
      bars: [
        ['F', '8...8.9.8.6.4...'],
        ['F', '6...6.8.6.4.6...'],
        ['C', '5...5.6.5.3.1...'],
        ['C', '3...5...8.......'],
        ['D7', '9...9.a.9.8.6...'],
        ['D7', 'F...6...9.......'],
        ['G', '7.9.7.5.6.7.9.a.'],
        ['G7', 'b.a.9.7.5.......'],
      ],
    }),
    // The first tune again, now with the fiddle in thirds above it.
    D: make(train, {
      lead: 'twang',
      double: { voice: 'fiddle', shift: 12, level: 0.1 },
      fill: trainFill,
      bars: [
        ['C', '5.6.8...a...9.8.'],
        ['C', '6.5.3...5...5.6.'],
        ['F', '8.9.8.6.4...6...'],
        ['C', '5...3...5.......'],
        ['F', '6.8.9...8.6.8...'],
        ['C', 'a.9.8.5.3...5...'],
        ['G7', '7...9...b...7...'],
        ['C', '8.......5.6.7...'],
      ],
    }),
    C: make(train.slice(0, 6), {
      lead: 'flute',
      level: 0.27,
      fill: trainFill,
      parts: [
        { voice: 'pad', line: 'x...............', level: 0.05, hold: 15 },
      ],
      bars: [
        ['Am', 'a.....9.8...6...'],
        ['F', '8.....6.4...6...'],
        ['C', '5...8...a...9...'],
        ['G', '9.......7...5...'],
        ['Am', 'a.....9.8...a...'],
        ['F', 'c...b.a.9...8...'],
        ['G', '9...7...9...b...'],
        ['G7', 'a...9...5...7...'],
      ],
    }),
  },
  last: {
    bpm: 129,
    key: 4,
    lead: 'chime',
    double: { voice: 'bell', shift: 12, level: 0.085 },
    parts: [
      { voice: 'sleigh', line: 'x.o.x.o.x.o.x.o.', level: 0.15, lane: 2 },
      { voice: 'pad', line: 'x...............', level: 0.062, hold: 15 },
      {
        voice: 'bell',
        line: '8...7...6...7...',
        level: 0.045,
        lane: 0,
        hold: 7,
      },
    ],
  },
}

// Japantown. "Lantern Street": koto over a funk bass, with a taiko answering
// the kick drum. The tune stays on five notes, the way festival songs do.
const street: Part[] = [
  { voice: 'kick', line: 'x.....x...x.....', level: 0.4 },
  { voice: 'snare', line: '....x.......x..o', level: 0.2 },
  {
    voice: 'taiko',
    line: 'x..o..x.x..o....x..o..x.x.o.x.x.',
    level: 0.27,
    lane: 0,
  },
  { voice: 'shime', line: '..o.o.x...o.o.xx', level: 0.12, lane: 2 },
  { voice: 'hat', line: 'o.x.o.x.o.x.o.x.', level: 0.1, lane: 2 },
  { voice: 'bass', line: '0..0..u.0..f.u0.', level: 0.31, hold: 2.2 },
  { voice: 'funk', line: '..x...o...x..o..', level: 0.07, hold: 1.2 },
]
const streetFill: Part[] = [
  { voice: 'taiko', line: 'x.x.x.xxx.x.xxxx', level: 0.3 },
  { voice: 'shime', line: 'o.o.o.o.xoxoxxxx', level: 0.14, lane: 2 },
]
const lantern: Song = {
  name: 'Lantern Street',
  bpm: 112,
  key: 0,
  swing: 0.1,
  form: 'ABAC',
  sections: {
    A: make(street, {
      lead: 'koto',
      level: 0.4,
      fill: streetFill,
      bars: [
        ['Am', 'a..b..a...8.7.6.'],
        ['Am', '7..8..7...6.3...'],
        ['F', '6..7..8...a..8..'],
        ['G', '7.......9..7..5.'],
        ['Am', 'a..b..a...8.7.6.'],
        ['Am', '8..a..d...c...a.'],
        ['Dm', 'b..a..9...8..6..'],
        ['Em', '7.......3.6.7.8.'],
      ],
    }),
    B: make(street, {
      lead: 'koto',
      double: { voice: 'horn', shift: -12, level: 0.13 },
      level: 0.4,
      fill: streetFill,
      parts: [
        { voice: 'pad', line: 'x...............', level: 0.05, hold: 15 },
      ],
      bars: [
        ['F', 'd.c.a.c.d.......'],
        ['G', 'c.a.9.a.c.......'],
        ['Am', 'a.9.8.9.a...8...'],
        ['Am', '6.......6.7.8.9.'],
        ['F', 'a...a.9.8...6...'],
        ['G', '9...9.8.7...5...'],
        ['Am', '6.7.8.9.a...c...'],
        ['E7', 'K...b...a...7...'],
      ],
    }),
    // The drums keep walking while a bamboo flute takes its time.
    C: {
      lead: 'flute',
      level: 0.3,
      parts: [
        { voice: 'taiko', line: 'x..x..x.x.o.x...', level: 0.33, lane: 0 },
        { voice: 'shime', line: 'o.oox.oxo.oox.xx', level: 0.13, lane: 2 },
        { voice: 'bass', line: '0.......0..u..0.', level: 0.3, hold: 4 },
        {
          voice: 'koto',
          line: '1.3.4.6...4.3...',
          level: 0.12,
          lane: 0,
          hold: 6,
        },
      ],
      fill: streetFill,
      bars: [
        ['Am', 'a.....b.a.......'],
        ['Am', '8...7...6.......'],
        ['F', 'a.......c...a...'],
        ['F', '9...8...6.......'],
        ['Dm', '9.......a...9...'],
        ['Dm', '8...6...4...6...'],
        ['E7', '7.....8.7.......'],
        ['E7', 'G.......3...3.3.'],
      ],
    },
  },
  last: {
    bpm: 122,
    key: 2,
    double: { voice: 'flute', shift: 0, level: 0.13 },
    parts: [
      { voice: 'shime', line: 'xoxoxoxoxoxoxoxo', level: 0.07, lane: 0 },
      { voice: 'clap', line: '....x.......x...', level: 0.13 },
      {
        voice: 'koto',
        line: '6.7.8.7.6.7.8.7.',
        level: 0.07,
        lane: 2,
        hold: 3,
      },
    ],
  },
}

// Long Beach. "Longboard Avenue": the surf beat, a guitar picked as fast as a
// hand can, and the organ from the end of the pier.
const surfBeat: Part[] = [
  { voice: 'kick', line: 'x.......x.x.....', level: 0.4 },
  { voice: 'snare', line: '....x.x.....x...', level: 0.19 },
  { voice: 'hat', line: 'x.o.x.o.x.o.x.o.', level: 0.1, lane: 2 },
  { voice: 'bass', line: '0.0.f.0.0.0.f.u.', level: 0.29, hold: 1.8 },
  { voice: 'organ', line: '..x...x...x...x.', level: 0.036, hold: 1.5 },
]
const surfFill: Part[] = [
  { voice: 'kick', line: 'x...x...x...x...', level: 0.36 },
  { voice: 'snare', line: 'xxoxxoxxxoxxxxxx', level: 0.13 },
]
const surf: Song = {
  name: 'Longboard Avenue',
  bpm: 154,
  key: 0,
  swing: 0,
  form: 'ABAC',
  sections: {
    A: make(surfBeat, {
      lead: 'twang',
      level: 0.33,
      fill: surfFill,
      bars: [
        ['Am', '6.6.6.7.8...7.6.'],
        ['Am', 'a...8.7.6.......'],
        ['G', '5.5.5.6.7...6.5.'],
        ['G', '9...7.6.5.......'],
        ['F', '4.4.4.5.6...5.4.'],
        ['F', '8...6.5.4...6...'],
        ['E7', '3.3.3.4.G...4.3.'],
        ['E7', '7...G.4.3.......'],
      ],
    }),
    B: make(surfBeat, {
      lead: 'organ',
      double: { voice: 'twang', shift: -12, level: 0.14 },
      level: 0.27,
      fill: surfFill,
      parts: [{ voice: 'clap', line: '....x.x.....x...', level: 0.09 }],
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
    C: make(surfBeat, {
      lead: 'twang',
      level: 0.27,
      fill: surfFill,
      bars: [
        ['Am', '6666777788887777'],
        ['Am', '8888aaaa88886666'],
        ['F', '6666888866664444'],
        ['F', '4444666688886666'],
        ['Dm', '4444666699996666'],
        ['Dm', '9999bbbb99996666'],
        ['E7', '7777GGGG77773333'],
        ['E7', '3333GGGG7777aaaa'],
      ],
    }),
  },
  last: {
    bpm: 166,
    key: 2,
    double: { voice: 'twang', shift: 12, level: 0.1 },
    parts: [
      { voice: 'clap', line: '....x.......x...', level: 0.13 },
      { voice: 'shaker', line: 'xoxoxoxoxoxoxoxo', level: 0.09, lane: 0 },
      {
        voice: 'organ',
        line: '5...6...7...8...',
        level: 0.07,
        lane: 2,
        hold: 4,
      },
    ],
  },
}

// El Segundo. "Flight Level Four": a wide synthesizer over a pumping bass, and
// a break that climbs until the drums come back.
const jetBeat: Part[] = [
  { voice: 'kick', line: 'x...x...x...x...', level: 0.42 },
  { voice: 'clap', line: '....x.......x...', level: 0.15 },
  { voice: 'hat', line: '..x...x...x...x.', level: 0.15, lane: 2 },
  { voice: 'shaker', line: 'o.oo.ooo.ooo.ooo', level: 0.08, lane: 0 },
  { voice: 'deep', line: '..0.0.u...0.0.u.', level: 0.36, hold: 1.7 },
  { voice: 'pulse', line: '5678567856785678', level: 0.07, lane: 0, hold: 1.6 },
  { voice: 'jet', line: '..x..x....x..x..', level: 0.021, hold: 1.5 },
]
const jetFill: Part[] = [
  { voice: 'kick', line: 'x...x...x.x.x.x.', level: 0.4 },
  { voice: 'snare', line: 'o.o.o.o.ooooxxxx', level: 0.15 },
]
const flight: Song = {
  name: 'Flight Level Four',
  bpm: 136,
  key: 2,
  swing: 0,
  gain: 1.06,
  form: 'ABACD',
  sections: {
    A: make(jetBeat, {
      lead: 'jet',
      level: 0.29,
      fill: jetFill,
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
    B: make(jetBeat, {
      lead: 'pulse',
      double: { voice: 'jet', shift: -12, level: 0.1 },
      level: 0.5,
      fill: jetFill,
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
    C: {
      lead: 'flute',
      level: 0.29,
      parts: [
        { voice: 'pad', line: 'x...............', level: 0.085, hold: 15.5 },
        {
          voice: 'pulse',
          line: '5678765856787658',
          level: 0.09,
          lane: 0,
          hold: 2,
        },
        { voice: 'deep', line: '0...............', level: 0.32, hold: 12 },
        { voice: 'hat', line: '....x.......x...', level: 0.1, lane: 2 },
      ],
      bars: [
        ['Am', '8.......7...8...'],
        ['F', 'a...........9...'],
        ['C', 'c...........a...'],
        ['G', '9...........b...'],
      ],
    },
    D: {
      lead: 'jet',
      level: 0.2,
      parts: [
        { voice: 'pad', line: 'x...............', level: 0.085, hold: 15.5 },
        {
          voice: 'pulse',
          line: '5678567856785678',
          level: 0.1,
          lane: 0,
          hold: 1.6,
        },
        { voice: 'deep', line: '0.0.0.0.0.0.0.0.', level: 0.26, hold: 1.6 },
        {
          voice: 'snare',
          line: 'o...o...o...o...o...o...o...o...o.o.o.o.o.o.o.o.ooooooooxxxxxxxx',
          level: 0.13,
        },
        { voice: 'kick', line: 'x...x...x...x...', level: 0.34 },
      ],
      bars: [
        ['Am', 'a.......8...a...'],
        ['F', 'd...........c...'],
        ['G', 'b...........9...'],
        ['G', 'c...b...a...9...'],
      ],
    },
  },
  last: {
    bpm: 146,
    key: 4,
    double: { voice: 'bell', shift: 12, level: 0.05 },
    parts: [
      { voice: 'hat', line: 'xoxoxoxoxoxoxoxo', level: 0.055, lane: 0 },
      { voice: 'horn', line: 'x.....x.........', level: 0.04, hold: 4 },
      {
        voice: 'pulse',
        line: '8.7.6.5.8.7.6.5.',
        level: 0.06,
        lane: 2,
        hold: 2,
      },
    ],
  },
}

// Murrieta. "Home Team": trumpets, a drum line and a bass drum that somebody
// has to carry. On the last lap the whole school joins in.
const parade: Part[] = [
  { voice: 'taiko', line: 'x.......x.......', level: 0.33 },
  { voice: 'march', line: 'x.oox.o.x.oox.xx', level: 0.13, lane: 2 },
  { voice: 'hat', line: '....x.......x...', level: 0.11, lane: 0 },
  { voice: 'brass', line: '0...f...0...f...', level: 0.1, lane: 0, hold: 2.4 },
  { voice: 'bass', line: '0...f...0...f...', level: 0.27, hold: 3 },
  { voice: 'horn', line: '..x...x...x...x.', level: 0.05, hold: 1.5 },
]
const paradeFill: Part[] = [
  { voice: 'taiko', line: 'x...x...x...x.x.', level: 0.33 },
  { voice: 'march', line: 'xoxoxoxoxxxxxxxx', level: 0.14, lane: 2 },
]
const cadence: Part[] = [
  { voice: 'taiko', line: 'x..x..x.x...x...', level: 0.36 },
  { voice: 'march', line: 'xooxooxoxoxxooxo', level: 0.17, lane: 2 },
  { voice: 'clap', line: '....x.......x...', level: 0.17 },
  { voice: 'brass', line: '0.....0.0.......', level: 0.12, lane: 0, hold: 2 },
]
const team: Song = {
  name: 'Home Team',
  bpm: 126,
  key: -2,
  swing: 0,
  gain: 1.12,
  form: 'ABAC',
  sections: {
    A: make(parade, {
      lead: 'brass',
      double: { voice: 'bell', shift: 12, level: 0.045 },
      level: 0.32,
      fill: paradeFill,
      bars: [
        ['C', '5.555...8...a...'],
        ['C', 'c.....a.8...5...'],
        ['F', '6.666...8...b...'],
        ['C', 'a.....9.8.......'],
        ['F', 'b...b.a.9...8...'],
        ['C/E', 'a...a.9.8...5...'],
        ['D7', '6...9...J...9...'],
        ['G', 'c.......5.6.7...'],
      ],
    }),
    B: make(parade, {
      lead: 'flute',
      double: { voice: 'bell', shift: 0, level: 0.11 },
      level: 0.27,
      fill: paradeFill,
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
    C: make(cadence, {
      lead: 'brass',
      level: 0.32,
      fill: paradeFill,
      bars: [
        ['F', 'b...........b.b.'],
        ['G', '9...........9.9.'],
        ['Em', 'c...........c.c.'],
        ['Am', 'a.......8...a...'],
        ['F', 'b...........b.b.'],
        ['G', '9...........b.b.'],
        ['C', 'c...a...8...a...'],
        ['G7', '9.......5.6.7...'],
      ],
    }),
  },
  last: {
    bpm: 137,
    key: 0,
    double: { voice: 'flute', shift: 12, level: 0.1 },
    parts: [
      { voice: 'crash', line: 'x...............', level: 0.1, lane: 0 },
      { voice: 'clap', line: '....x.......x...', level: 0.13 },
      {
        voice: 'bell',
        line: '8.7.6.7.8.7.6.7.',
        level: 0.04,
        lane: 0,
        hold: 3,
      },
      { voice: 'horn', line: 'x.......x.......', level: 0.045, hold: 6 },
    ],
  },
}

// Between the races of a cup: an easy shuffle to count points to.
const easy: Part[] = [
  { voice: 'kick', line: 'x.....x.x.......', level: 0.33 },
  { voice: 'rim', line: '....x.......x...', level: 0.15 },
  { voice: 'shaker', line: 'x.o.x.o.x.o.x.o.', level: 0.1, lane: 2 },
  { voice: 'bass', line: '0.....0.f...u...', level: 0.31, hold: 3 },
  { voice: 'ep', line: 'x.....x.........', level: 0.085, hold: 5 },
]
export const between: Song = {
  name: 'Points and Places',
  bpm: 104,
  key: 2,
  swing: 0.24,
  gain: 0.92,
  form: 'AB',
  sections: {
    A: make(easy, {
      lead: 'marimba',
      level: 0.4,
      bars: [
        ['C', '5..8..a...9.8...'],
        ['Am', '6..8..a...9.8...'],
        ['F', '6..8..b...a.9...'],
        ['G', '9.....7...5.....'],
        ['C', '5..8..a...c.a...'],
        ['Em', '7..9..b...a.7...'],
        ['F', 'a..9..8...6.8...'],
        ['G7', '9.....b...9.7...'],
      ],
    }),
    B: make(easy, {
      lead: 'ep',
      double: { voice: 'chime', shift: 12, level: 0.05 },
      level: 0.33,
      bars: [
        ['F', 'a...9.8.a...c...'],
        ['G', 'b...a.9.b...9...'],
        ['G7', '7...9...b...9...'],
        ['Am', '8.......6...8...'],
        ['Dm', '9...8.6.9...b...'],
        ['G7', '9...7.5.7...9...'],
        ['C', '8.....5.3...5...'],
        ['G7', '7.......5...7...'],
      ],
    }),
  },
}

// The ceremony. A fanfare, a drum roll while the cup comes down, then a tune
// to dance to.
const party: Part[] = [
  { voice: 'kick', line: 'x...x...x...x...', level: 0.38 },
  { voice: 'clap', line: '....x.......x...', level: 0.18 },
  { voice: 'march', line: '..oo..oo..oo.xxx', level: 0.09, lane: 2 },
  { voice: 'shaker', line: 'x.o.x.o.x.o.x.o.', level: 0.1, lane: 0 },
  { voice: 'bass', line: '0..0..u.0..0..f.', level: 0.31, hold: 2.4 },
  { voice: 'ep', line: '..x...x...x...x.', level: 0.075, hold: 1.6 },
  { voice: 'pad', line: 'x...............', level: 0.05, hold: 15 },
]
export const victory: Song = {
  name: 'Winners’ Circle',
  bpm: 122,
  key: 3,
  swing: 0.04,
  gain: 1.18,
  intro: 'I',
  form: 'AB',
  sections: {
    I: {
      lead: 'brass',
      double: { voice: 'brass', shift: -12, level: 0.13 },
      level: 0.33,
      parts: [
        {
          voice: 'taiko',
          line: 'x...x...x...x.x.x.......x.......',
          level: 0.4,
        },
        { voice: 'horn', line: 'x...............', level: 0.085, hold: 12 },
        {
          voice: 'march',
          line: '................................................xxxxxxxxxxxxxxxx',
          level: 0.13,
          lane: 2,
        },
        {
          voice: 'crash',
          line: 'x...............................',
          level: 0.16,
        },
      ],
      bars: [
        ['C', '5.555...8...5...'],
        ['F', '8.888...b...8...'],
        ['G', '9.999...c...b...'],
        ['G7', 'c...............'],
      ],
    },
    A: make(party, {
      lead: 'brass',
      double: { voice: 'bell', shift: 12, level: 0.05 },
      level: 0.32,
      bars: [
        ['C', 'c...a.c...a.8...'],
        ['G/B', '9...b.9...7.5...'],
        ['Am', '8...a.8...6.8...'],
        ['F', '9...8.6...8.....'],
        ['C/E', 'c...a.c...a.8...'],
        ['F', 'd...b.d...b.8...'],
        ['G', '9...7.9...b.a.9.'],
        ['C', '8.......5.6.7...'],
      ],
    }),
    B: make(party, {
      lead: 'lead',
      double: { voice: 'horn', shift: -12, level: 0.13 },
      level: 0.36,
      bars: [
        ['F', 'a...8...a...c...'],
        ['G', 'b...9...b...9...'],
        ['Em', 'c...a.9.7...5...'],
        ['Am', '8...9...a.......'],
        ['F', 'd...c...a...8...'],
        ['D7', '9...J...a...9...'],
        ['G', 'c...b...9...7...'],
        ['G7', '9.......b...a.9.'],
      ],
    }),
  },
}

/** Snoqualmie keeps "Cedar & Rain" from the songbook. */
export const gpSongs: Partial<Record<GpKey, Song>> = {
  lindsay: country,
  francisco: lantern,
  longbeach: surf,
  segundo: flight,
  rosemary: team,
}
