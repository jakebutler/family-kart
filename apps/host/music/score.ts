import { isDrum, type Voice } from '../sound/instruments'
import type { Place } from '../sound/spaces'

// How the songs are written down, and how a line of letters becomes notes.
// Nothing in here knows about time or loudspeakers, so tests can read along.

const letters: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}
const kinds: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  M7: [0, 4, 7, 11],
  '6': [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  '9': [0, 4, 10, 2],
  m9: [0, 3, 10, 2],
  add9: [0, 2, 4, 7],
  sus: [0, 5, 7],
  '7sus': [0, 5, 7, 10],
  dim: [0, 3, 6],
  dim7: [0, 3, 6, 9],
  m7b5: [0, 3, 6, 10],
  aug: [0, 4, 8],
  '5': [0, 7],
}

/** The bass note first, then four voices around middle C. */
export type Chord = {
  notes: readonly [number, number, number, number, number]
  /** Its fifth, third and seventh above the bass, for bass lines. */
  fifth: number
  third: number
  seventh: number
  /** Which of the twelve notes belong to it. */
  tones: ReadonlySet<number>
}
const known = new Map<string, Chord>()
export function chordOf(name: string): Chord {
  const had = known.get(name)
  if (had) return had
  const m = /^([A-G])([b#]?)([^/]*)(?:\/([A-G])([b#]?))?$/.exec(name)
  const kind = m && kinds[m[3]]
  if (!m || !kind) throw new Error(`There is no chord ${name}`)
  const at = (letter: string, sign = '') =>
    (letters[letter] + (sign === '#' ? 1 : sign === 'b' ? 11 : 0)) % 12
  const root = at(m[1], m[2])
  const low = m[4] ? at(m[4], m[5]) : root
  const tones = kind.map((k) => (root + k) % 12)
  // The bass has the root already, so a rich chord leaves it out above.
  const upper = tones.length > 3 ? tones.slice(1) : tones
  const notes = [low < 9 ? 36 + low : 24 + low]
  // A seventh so close to its root needs room below it.
  for (let n = kind.includes(11) ? 57 : 52; notes.length < 5; n++)
    if (upper.includes(n % 12)) notes.push(n)
  const up = (n: number) => (root + n - low + 24) % 12
  const chord: Chord = {
    notes: notes as unknown as Chord['notes'],
    fifth: up(kind.includes(6) ? 6 : kind.includes(8) ? 8 : 7),
    third: up(kind.includes(3) ? 3 : kind.includes(5) ? 5 : 4),
    seventh: up(kind.includes(11) ? 11 : kind.includes(9) ? 9 : 10),
    tones: new Set([...tones, low]),
  }
  known.set(name, chord)
  return chord
}

/** Letters of a tune, from the C below middle C up to the E two above it. */
// prettier-ignore
export const pitches: Record<string, number> = {
  q: 48, Q: 49, j: 50, k: 52, l: 53, L: 54, m: 55, M: 56, n: 57, N: 58, o: 59,
  '1': 60, C: 61, '2': 62, E: 63, '3': 64, '4': 65, F: 66, '5': 67, G: 68,
  '6': 69, B: 70, '7': 71, '8': 72, H: 73, '9': 74, I: 75, a: 76, b: 77, J: 78,
  c: 79, K: 80, d: 81, R: 82, e: 83, g: 84, h: 86, i: 88,
}

/**
 * One player of the band. Every letter is a sixteenth note, or an eighth in a
 * song of 12 to the bar, and a line that is shorter than the section repeats.
 *
 * On a drum, X is an accent, x is normal, o is soft and r is a quick double.
 * On other instruments
 * - x and o play the whole chord, X as well but harder;
 * - 0 is the bass note, 1 to 4 are the voices of the chord, 5 to 8 the same an
 *   octave up, f, t and v the fifth, third and seventh over the bass, u an
 *   octave over it and w a step from the next bar's bass, to lead into it;
 * - with `tune` the letters are the pitches of a melody.
 */
export type Part = {
  voice: Voice
  line: string
  level: number
  /** -1 left to 1 right. Chords spread out if there is none. */
  pan?: number
  /** How long a note rings, in letters. */
  hold?: number
  /** Semitones up or down. */
  shift?: number
  tune?: boolean
  /** Seconds between the strings of a strum. */
  strum?: number
}
/** Chords of a bar, evenly spread, then its tune, then a second tune. */
export type Bar = readonly [chords: string, tune: string, second?: string]
export type Lead = { voice: Voice; level: number; shift?: number; pan?: number }
export type Section = {
  bars: readonly Bar[]
  lead?: Lead
  /** The same tune once more, in another octave or on another instrument. */
  double?: Lead
  /** A second voice under the tune, in thirds or in the notes of the chord. */
  harmony?: Lead
  /** Who plays the second tune. */
  answer?: Lead
  /** Long notes get a short one before them, as on a fiddle or a trumpet. */
  grace?: boolean
  parts: readonly Part[]
  /** Takes over from the drums in the last bar. */
  fill?: readonly Part[]
}

/** What happens in the race, as far as the band cares. */
export type Mood = {
  /** The last lap has begun, or the last part of a battle. */
  last: boolean
  /** Somebody at this television is in front. */
  lead: boolean
  star: boolean
  /** From the second lap on. */
  later: boolean
  /** Things are getting serious: few balloons are left, or the cat is awake. */
  hot: boolean
  /** It is December. */
  noel: boolean
  place?: Place
}
export type Layer = Exclude<keyof Mood, 'place'>
export const calm: Mood = {
  last: false,
  lead: false,
  star: false,
  later: false,
  hot: false,
  noel: false,
}

export type Song = {
  name: string
  bpm: number
  /** Letters in a bar: 16 for four beats, 12 for three, or for four of three. */
  width: 16 | 12
  /** A bar of 12 with 3 beats is a waltz. Without it, it is a jig. */
  beats?: 3
  /** Semitones above C. */
  key: number
  /** How late every second letter is, as a share of its length. */
  swing: number
  /** Brings every song to the same loudness. */
  gain: number
  /** Sections in order, for example 'AABC'. */
  form: string
  /** Played once, before the form. */
  intro?: string
  /** The form is played once, and that is all. */
  once?: true
  /** New sections come without a cymbal. */
  soft?: true
  /**
   * Stretches of the course with a tune of their own, known by words in their
   * names. The sections in `play` go round for as long as the stretch lasts.
   */
  stretches?: readonly { words: RegExp; play: string }[]
  sections: Record<string, Section>
  fill?: readonly Part[]
  /** Who joins in, and when. */
  layers?: Partial<Record<Layer, readonly Part[]>>
  /** Who joins in where. */
  places?: Partial<Record<Place, readonly Part[]>>
  last?: { bpm: number; key: number }
}

/** Plays one note. Pitch 0 is a drum. Times and lengths are in seconds. */
export type Hit = (
  voice: Voice,
  at: number,
  volume: number,
  pitch: number,
  length: number,
  pan: number,
) => void

const start = (song: Song, name: string) => song.sections[name].bars[0][0]

/** Where in the song we are, and where to next. */
export class Cursor {
  section: string
  bar = -1
  /** The last bar before something new. */
  filling = false
  /** The first bar of something new. */
  fresh = true
  private song: Song
  /** The tune of the stretch that we are on, or nothing. */
  private loop = ''
  private next = 0
  private jump: string | undefined
  private since = 0
  constructor(song: Song, intro = true) {
    this.song = song
    if (intro && song.intro) this.section = song.intro
    else this.section = this.onward()
  }
  get now() {
    return this.song.sections[this.section]
  }
  private onward() {
    const { form } = this.song
    return form[this.next++ % form.length]
  }
  /**
   * Goes on by one bar. `ahead` is the tune of the stretch that the leader will
   * be on when that bar is over, so that a fill can lead up to it.
   */
  turn(ahead = '') {
    const had = this.section
    this.bar++
    this.since++
    this.fresh = this.bar === 0
    if (this.jump !== undefined) {
      this.loop = this.jump
      this.jump = undefined
      this.section = this.loop ? this.loop[0] : this.onward()
      this.bar = 0
      this.since = 0
      this.fresh = true
    } else if (this.bar >= this.now.bars.length) {
      const { loop } = this
      this.section = loop
        ? loop[(loop.indexOf(had) + 1) % loop.length]
        : this.onward()
      this.bar = 0
      this.fresh = this.section !== had
    }
    // In at the next bar, and out again at the end of a pair of bars.
    if (ahead !== this.loop)
      if (!this.loop || (this.since > 0 && this.bar % 2)) this.jump = ahead
    this.filling =
      this.jump !== undefined || this.bar === this.now.bars.length - 1
    return this
  }
  /** The chords of the next bar, for basses that walk there. */
  get coming(): string {
    const { song, loop, jump } = this
    const { bars } = this.now
    const form = song.form[this.next % song.form.length]
    if (jump !== undefined) return start(song, jump ? jump[0] : form)
    if (this.bar + 1 < bars.length) return bars[this.bar + 1][0]
    return loop ? bars[0][0] : start(song, form)
  }
}

/** Voices that can only play one note at a time, whatever the line says. */
const alone = new Set<Voice>([
  'bass',
  'upright',
  'deep',
  'tuba',
  'bassoon',
  'trombone',
  'timpani',
])

/** The chord at a letter of a bar. Two names share the bar, and so on. */
export function chordAt(chords: string, i: number, width: number) {
  const names = chords.split(' ')
  return chordOf(names[Math.floor((i * names.length) / width)])
}
/** How long the note at `i` of a line lasts, in letters. */
export function lengthAt(line: string, i: number) {
  let n = 1
  while (line[i + n] === '.') n++
  return n
}

/** Always the same small number for the same place, from -1 to 1. */
const wobble = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return (x - Math.floor(x)) * 2 - 1
}
const major = [0, 2, 4, 5, 7, 9, 11]
/** A third below in the scale, or a note of the chord if that would clash. */
export function under(note: number, chord: Chord) {
  const tones = [...chord.tones]
  const free = (n: number) =>
    !tones.some((c) => Math.abs(((n - c + 150) % 12) - 6) === 5)
  if (!chord.tones.has(note % 12))
    for (const d of [3, 4])
      if (major.includes((note - d) % 12) && free(note - d)) return note - d
  for (let d = 3; d < 10; d++)
    if (chord.tones.has((note - d) % 12)) return note - d
  return note - 12
}

const strummed = new Set<Voice>([
  'steel',
  'nylon',
  'ukulele',
  'banjo',
  'harp',
  'twang',
  'koto',
])
/** One step from the note that comes, on the side that we come from. */
const toward = (next: number, from: number) =>
  next > from ? next - 1 : next + 2

/** Plays everything that starts on letter `i` of the cursor's bar. */
export function perform(
  song: Song,
  cursor: Cursor,
  i: number,
  at: number,
  slice: number,
  mood: Mood,
  play: Hit,
) {
  const { now: section, bar, filling, fresh } = cursor
  const { width, gain } = song
  const [chords, tune, second] = section.bars[bar]
  const chord = chordAt(chords, i, width)
  const spot = bar * width + i
  const wide = (pan: number) => Math.min(0.9, Math.max(-0.9, pan * 1.5))
  const strong = i % (width === 12 && !song.beats ? 3 : 4) === 0

  let row = 0
  // Letters until the chord changes. Nothing may ring on into the next one.
  const share = width / chords.split(' ').length
  const left = share - (i % share)
  const one = (p: Part) => {
    row++
    const { line } = p
    let c = line[spot % line.length]
    // What is held over a change of chord starts again with the new one.
    if (c === '.' && i && left === share && !p.tune)
      for (let back = 1; back <= i && back < (p.hold ?? 2); back++) {
        c = line[(spot - back) % line.length]
        if (c !== '.') break
      }
    if (c === '.' || c === '-') return
    const size = c === 'X' ? 1.3 : c === 'o' ? 0.52 : 1
    const by = wobble(spot * 7 + row * 131)
    const volume = gain * p.level * size * (1 + 0.07 * by)
    const when = at + (p.voice === 'kick' ? 0 : 0.0035 * (1 + by))
    const pan = wide(p.pan ?? 0)
    if (isDrum(p.voice)) {
      play(p.voice, when, volume * (c === 'r' ? 0.62 : 1), 0, 9, pan)
      if (c === 'r') play(p.voice, when + slice / 2, volume * 0.7, 0, 9, pan)
      return
    }
    let hold = Math.min(p.hold ?? 2, left + 0.3)
    if (alone.has(p.voice))
      hold = Math.min(hold, lengthAt(line, spot % line.length) || 1)
    const long = slice * hold
    const shift = p.shift ?? 0
    if (p.tune) {
      const n = Math.min(p.hold ?? 99, lengthAt(line, spot % line.length))
      play(p.voice, when, volume, pitches[c] + shift, slice * n * 0.97, pan)
      return
    }
    if (c === 'x' || c === 'o' || c === 'X') {
      // A real hand never hits four strings at the same moment.
      const strum = strummed.has(p.voice)
      const gap = p.strum ?? (strum ? 0.011 : 0.004)
      for (let n = 1; n < 5; n++)
        play(
          p.voice,
          when + gap * (strum && !strong ? 4 - n : n - 1),
          volume,
          chord.notes[n] + shift,
          long,
          p.pan === undefined ? (n - 2.5) * 0.36 : pan,
        )
      return
    }
    const low = chord.notes[0]
    let note = low
    if (c === 'f') note += chord.fifth
    else if (c === 't') note += chord.third
    else if (c === 'v') note += chord.seventh
    else if (c === 'u') note += 12
    else if (c === 'w')
      note = toward(chordAt(cursor.coming, 0, width).notes[0], low)
    else if (Number(c) < 5) note = chord.notes[Number(c)]
    else note = chord.notes[Number(c) - 4] + 12
    play(p.voice, when, volume, note + shift, long, pan)
  }

  const fill = filling ? (section.fill ?? song.fill) : undefined
  for (const p of section.parts) if (!fill || !isDrum(p.voice)) one(p)
  if (fill) for (const p of fill) one(p)
  for (const [name, parts] of Object.entries(song.layers ?? {}))
    if (mood[name as Layer]) for (const p of parts) one(p)
  if (mood.place) for (const p of song.places?.[mood.place] ?? []) one(p)
  if (fresh && i === 0 && !song.beats && !song.soft)
    play('crash', at, gain * 0.6, 0, 9, 0.15)

  const sing = (line: string | undefined, leads: (Lead | undefined)[]) => {
    const note = line && pitches[line[i]]
    if (!note) return
    const n = lengthAt(line, i)
    for (const [k, l] of leads.entries()) {
      if (!l) continue
      const by = wobble(spot * 3 + k * 17)
      const own = k === 2 ? under(note, chord) : note
      const pitch = own + (l.shift ?? 0)
      const pan = wide(l.pan ?? 0)
      const when = at + 0.004 * k + 0.003 * (1 + by)
      const volume = gain * l.level * (strong ? 1 : 0.88) * (1 + 0.05 * by)
      if (section.grace && k === 0 && n > 2 && (strong || by > 0.4)) {
        const step = major.includes((note + 10) % 12) ? 2 : 1
        const short = slice * 0.42
        play(l.voice, when - short, volume * 0.6, pitch - step, short, pan)
      }
      const long = slice * (n - (n > 1 ? 0.12 : 0.04))
      play(l.voice, when, volume, pitch, long, pan)
    }
  }
  sing(tune, [section.lead, section.double, section.harmony])
  sing(second, [section.answer])
}

/** Bars of a song from its first note to where it begins again. */
export const songBars = (song: Song) =>
  [...(song.intro ?? ''), ...song.form].reduce(
    (n, name) => n + song.sections[name].bars.length,
    0,
  )
/** Seconds that one letter takes. */
export const sliceOf = (song: Song, bpm = song.bpm) =>
  song.width === 16 || song.beats ? 15 / bpm : 20 / bpm
