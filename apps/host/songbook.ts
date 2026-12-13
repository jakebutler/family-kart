import type { Voice } from './soundbank'

// Original themes. The first MIDI note is the bass, the other voices are
// close piano voicings. Chord symbols are relative to concert C before the
// course's key change. The Major 7th and 9th are used as colour tones.
const voicings = {
  C: [36, 52, 55, 60, 62],
  E: [40, 52, 55, 60, 62], // C/E
  D: [38, 53, 57, 60, 64], // Dm9
  e: [40, 52, 55, 59, 62], // Em7
  F: [41, 53, 57, 60, 64],
  G: [31, 53, 55, 59, 62],
  A: [33, 52, 55, 60, 64], // Am7
  B: [35, 50, 55, 59, 62], // G/B
  S: [31, 53, 57, 60, 62], // G9sus
  f: [41, 53, 55, 57, 60],
}
type Chord = keyof typeof voicings
type Groove = 'disco' | 'breaks' | 'jig' | 'pop' | 'swing' | 'island' | 'step'
type Theme = {
  bpm: number
  key: number
  swing: number
  sound: Voice
  reply: Voice
  groove: Groove
  verse: RecordBar[]
  middle: RecordBar[]
}
type RecordBar = [Chord, string]
const scale: Record<string, number> = {
  m: 55,
  n: 57,
  o: 59,
  '1': 60,
  '2': 62,
  '3': 64,
  '4': 65,
  '5': 67,
  '6': 69,
  '7': 71,
  '8': 72,
  '9': 74,
  a: 76,
  b: 77,
  c: 79,
  d: 81,
}

// Each column is a sixteenth note, or an eighth note in a pair of 6/8
// measures. Periods sustain the previous pitch to its release envelope.
const snow: Theme = {
  bpm: 128,
  key: 2,
  swing: 0.05,
  sound: 'lead',
  reply: 'chime',
  groove: 'pop',
  verse: [
    ['C', '5..8..9.a...9.8.'],
    ['B', '..7..5..6.....5.'],
    ['A', '3..6..7.8...7.6.'],
    ['f', '..5...4...6.8...'],
    ['E', '5..8..9.a...8.5.'],
    ['D', '..6..4..9...8.6.'],
    ['F', '4...6.8...9.b...'],
    ['G', 'a..9..7.5.....7.'],
  ],
  middle: [
    ['A', 'a...8..5..8...9.'],
    ['e', '7..5..6.7.......'],
    ['F', '..6.8...a..8..6.'],
    ['S', 'b...a..9..6...5.'],
  ],
}
const beach: Theme = {
  // "Fourth at Sunset" · pocket disco and syncopated electric piano.
  bpm: 112,
  key: 5,
  swing: 0.2,
  sound: 'ep',
  reply: 'funk',
  groove: 'disco',
  verse: [
    ['F', '...6.8..a..9..8.'],
    ['e', '..7...5.3.....5.'],
    ['D', '..6..4..6..8..9.'],
    ['A', 'a.....8...5.3...'],
    ['F', '...6.8..a..9..8.'],
    ['e', '..7...5.7...9...'],
    ['D', '..8..6..4..6..8.'],
    ['G', '7..5..4.2.....3.'],
  ],
  middle: [
    ['A', '3..5.6..8...5...'],
    ['E', '..3.5..7..8...9.'],
    ['F', 'a..8..6...5..4..'],
    ['G', '...2.4..5.....7.'],
  ],
}
const mountain: Theme = {
  // "Cedar & Rain" · two bars of 6/8. A flute echoes a picked-string reel.
  bpm: 116,
  key: 0,
  swing: 0,
  sound: 'flute',
  reply: 'funk',
  groove: 'jig',
  verse: [
    ['A', '6..5863..56.'],
    ['C', '8..98.5..3..'],
    ['f', '4.56..8..698'],
    ['G', '7..5..2..35.'],
    ['A', '6..5863..56.'],
    ['E', '8..98.a.98..'],
    ['F', '6..48.6.54..'],
    ['S', '5..2.45..35.'],
  ],
  middle: [
    ['D', '9..86.4..68.'],
    ['A', 'a..9.86..35.'],
    ['F', '6.58..6.54..'],
    ['G', '2.45..7..5..'],
  ],
}
const airport: Theme = {
  // "Above the Clouds" · bright brass calls over fast gated synths.
  bpm: 134,
  key: 2,
  swing: 0,
  sound: 'horn',
  reply: 'lead',
  groove: 'step',
  verse: [
    ['F', '6...8..9..a...8.'],
    ['G', '7...5...9.....7.'],
    ['A', '8..5..6.a...9.8.'],
    ['E', '5.....3.....5...'],
    ['F', '6...8..9..a...8.'],
    ['G', '7...9...b.....9.'],
    ['C', 'a..8..5.8...9.a.'],
    ['B', '9.....7...5..3..'],
  ],
  middle: [
    ['D', '4..6..8...9...6.'],
    ['e', '5..7..9...a...7.'],
    ['F', '6..8..a...b...a.'],
    ['S', '9...8...5.......'],
  ],
}
const park: Theme = {
  bpm: 123,
  key: 4,
  swing: 0.078,
  sound: 'lead',
  reply: 'ep',
  groove: 'pop',
  verse: [
    ['C', '3..5..8.9..8..5.'],
    ['G', '..7..5..2.....5.'],
    ['D', '4..6..8...6.8.9.'],
    ['F', 'a..8..6...5...4.'],
    ['C', '3..5..8.9..8..5.'],
    ['B', '..7..5..9.....7.'],
    ['A', '8..6..3.6...8...'],
    ['S', '9...8..6..5...2.'],
  ],
  middle: [
    ['F', '6..8..a...8..6..'],
    ['C', '5..3..1...3..5..'],
    ['D', '4...6...8...9...'],
    ['G', '7..5..4.2.......'],
  ],
}
const orchard: Theme = {
  bpm: 119,
  key: 3,
  swing: 0.105,
  sound: 'marimba',
  reply: 'lead',
  groove: 'island',
  verse: [
    ['C', '..5.8..5..3..5.3'],
    ['F', '4..6..8...6.5...'],
    ['D', '..4.6..4..2..4.2'],
    ['G', '2..5..7...9.7...'],
    ['C', '..5.8..5..3..5.3'],
    ['A', '6..8..a...9.8...'],
    ['F', '..6.8..6..4..6.4'],
    ['S', '5..2..4...5..3..'],
  ],
  middle: [
    ['F', '..6.8..a..8..6..'],
    ['E', '..5.8..a..8..5..'],
    ['D', '..4.6..9..8..6..'],
    ['G', '..5.7..9..7..5..'],
  ],
}
const plaza: Theme = {
  bpm: 125,
  key: 0,
  swing: 0.12,
  sound: 'funk',
  reply: 'flute',
  groove: 'swing',
  verse: [
    ['A', '6..8..9.a...8...'],
    ['F', 'a..9..8...6..5..'],
    ['C', '3..5..8.5...3...'],
    ['G', '2.....5...3..2..'],
    ['A', '6..8..9.a...8...'],
    ['F', 'a..9..8...6..8..'],
    ['D', '9..6..4.6...8...'],
    ['S', '9...8..6..5..3..'],
  ],
  middle: [
    ['C', '8..5.3..8..9..a.'],
    ['G', '9..5.2..5...3...'],
    ['F', '6..8.9..a..9..8.'],
    ['S', '5.....6...5..3..'],
  ],
}
const battle: Theme = {
  bpm: 133,
  key: 1,
  swing: 0.07,
  sound: 'lead',
  reply: 'horn',
  groove: 'breaks',
  verse: [
    ['A', '6..3..6...8.6...'],
    ['F', '..4.6..8..a...8.'],
    ['C', '5..8..5...3.5...'],
    ['G', '..2.5..7..9...7.'],
    ['A', '6..3..6...8.6...'],
    ['D', '..4.6..8..9...6.'],
    ['F', '8..a..8...6.8...'],
    ['G', '7...5...4.2...3.'],
  ],
  middle: [
    ['D', '4..6..8.9...8.6.'],
    ['e', '5..7..9.a...9.7.'],
    ['F', '6..8..a.b...a.8.'],
    ['G', '9...7...5.......'],
  ],
}
const themes: Record<string, Theme> = {
  'Snow Circuit': snow,
  'Rosemary Run': park,
  'Citrus Crossing': orchard,
  'Japantown Dash': plaza,
  'Jetstream Junction': airport,
  'Evergreen Rally': mountain,
  'Retro Row': beach,
}
export function song(name: string, arena: boolean) {
  return arena ? battle : Object.hasOwn(themes, name) ? themes[name] : snow
}

export function measure(theme: Theme, bar: number) {
  // A • B • A' • C. The middle phrase gets an instrumental reply. The
  // final eight bars alternate picked strings and the original melody.
  const index = bar % 32
  const bridge = index >= 8 && index < 16
  const [key, line] = bridge ? theme.middle[bar % 4] : theme.verse[bar % 8]
  const chord = voicings[key]
  const alternate = bridge ? index < 12 : index >= 24 && index % 4 < 2
  const sound = alternate ? theme.reply : theme.sound
  return { chord, line, sound, bridge }
}

export function readNote(line: string, i: number) {
  const note = scale[line[i]]
  if (!note) return
  let length = 1
  while (line[i + length] === '.') length++
  return { note, length }
}
