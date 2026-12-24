import type { Bar, Section, Song } from '../score'
import { l, p } from './kit'

// A curtain that opens. While the camera flies over a course, the first words
// of its tune are said slowly and grandly, once, by the band that plays there.

const court = [
  p('strings', 0.24, 'x...............', { hold: 15.5 }),
  p('harp', 0.34, '1234567856785678', { hold: 5, pan: -0.35 }),
  p('timpani', 0.6, '0...............0.......0...0.00', { hold: 5 }),
  p('swell', 0.55, '................x...............'),
]
const arrival = [
  p('strings', 0.3, 'x...............', { hold: 15.5 }),
  p('horns', 0.4, 'x...............', { hold: 12, pan: -0.3 }),
  p('trombone', 0.5, '0...............', { shift: 12, hold: 10, pan: 0.3 }),
  p('timpani', 0.85, '0...............', { hold: 14 }),
  p('harp', 0.4, '12345678........', { hold: 7, pan: 0.35 }),
  p('glock', 0.3, '....5678........', { shift: 12, hold: 6, pan: 0.2 }),
]
/** The same parts for a song with twelve letters in the bar. */
const three = (s: typeof court) =>
  s.map((q) => ({
    ...q,
    line: q.line
      .match(/.{16}/g)!
      .map((bar) => bar.slice(0, 12))
      .join(''),
    hold: Math.min(q.hold ?? 2, 11.5),
  }))

/** The end of each: a bar that leans, and the bar where it lands. */
const ends: Record<string, [Bar, Bar]> = {
  falls: [
    ['F G', '8..98.9..c..'],
    ['Am', 'd...........'],
  ],
  lindsay: [
    ['F G', '8.9.a.b.9...7...'],
    ['C', '8...............'],
  ],
  francisco: [
    ['F G', '6..7..8...9..c..'],
    ['Am', 'd...............'],
  ],
  longbeach: [
    ['F E7', '8.8.8.9.7...7.G.'],
    ['Am', '6...............'],
  ],
  segundo: [
    ['F G', 'a...c...b...9...'],
    ['C', 'c...............'],
  ],
  rosemary: [
    ['F G', 'b...a.8.9...b...'],
    ['C', 'c...............'],
  ],
  park: [
    ['F G7', 'b.a.9.8.9...7...'],
    ['C', '8...............'],
  ],
  fort: [
    ['F E7', '8.9.8.6.7...G...'],
    ['Am', '6...............'],
  ],
  mantel: [
    ['F G7 G7', 'b.a.8.9...7.'],
    ['C', '8...........'],
  ],
}

/** Four or five seconds of a song, and then a long last chord. */
export function flourishOf(key: string, song: Song): Song {
  const { lead, double, bars } = song.sections[song.form[0]]
  // Kettles have a bottom, and some songs go lower.
  const low = song.key < 0 ? 12 : 0
  const fit = (s: typeof court) =>
    (song.width === 12 ? three(s) : s).map((q) =>
      q.voice === 'timpani' ? { ...q, shift: low } : q,
    )
  const [lean, land] = ends[key]
  const who = {
    lead: lead ?? l('horns', 0.9),
    double: double ?? l('strings', 0.3),
  }
  const sections: Record<string, Section> = {
    Y: { ...who, bars: [bars[0], lean], parts: fit(court) },
    Z: { ...who, bars: [land], parts: fit(arrival) },
  }
  return {
    name: song.name + ', from the air',
    bpm: Math.min(song.bpm, 118),
    width: song.width,
    ...(song.beats && { beats: song.beats }),
    key: song.key,
    swing: song.swing,
    gain: song.gain,
    form: 'YZ',
    once: true,
    sections,
  }
}
