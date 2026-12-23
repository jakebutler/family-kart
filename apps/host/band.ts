import type { Voice } from './soundbank'

/** The bass note first, then four voices around middle C. All written in C. */
export const chords = {
  C: [36, 52, 55, 60, 64],
  C7: [36, 52, 58, 60, 64],
  'C/E': [40, 55, 60, 64, 67],
  Dm: [38, 53, 57, 60, 65],
  D7: [38, 54, 57, 60, 66],
  Em: [40, 52, 55, 59, 64],
  E7: [40, 56, 59, 62, 64],
  F: [41, 53, 57, 60, 64],
  F6: [41, 53, 57, 60, 62],
  G: [43, 55, 59, 62, 67],
  G7: [43, 53, 59, 62, 67],
  Gs: [43, 55, 60, 62, 67],
  'G/B': [35, 55, 59, 62, 67],
  Am: [33, 52, 57, 60, 64],
  A7: [33, 55, 57, 61, 64],
  Bb: [34, 53, 58, 62, 65],
}
export type Chord = keyof typeof chords

/** Melody letters. Capitals are the black keys. */
export const pitches: Record<string, number> = {
  m: 55,
  M: 56,
  n: 57,
  L: 58,
  o: 59,
  '1': 60,
  '2': 62,
  '3': 64,
  '4': 65,
  F: 66,
  '5': 67,
  G: 68,
  '6': 69,
  B: 70,
  '7': 71,
  '8': 72,
  H: 73,
  '9': 74,
  a: 76,
  b: 77,
  J: 78,
  c: 79,
  K: 80,
  d: 81,
}

/**
 * One player of the band. Every letter of the line is a sixteenth note, and a
 * line that is shorter than the section repeats.
 *
 * On a drum, x is loud and o is soft. On other instruments x and o play the
 * whole chord, 0 is the bass note, 1 to 4 are the voices of the chord, 5 to 8
 * the same an octave up, f is a fifth over the bass and u an octave over it.
 */
export type Part = {
  voice: Voice
  line: string
  level: number
  /** 0 left, 1 centre, 2 right, 3 where the lead plays. */
  lane?: number
  /** How long a note rings, in sixteenths. */
  hold?: number
  shift?: number
}
export type Section = {
  /** A chord and a bar of melody each. */
  bars: [Chord, string][]
  lead: Voice
  /** Plays along with the lead. */
  double?: { voice: Voice; shift: number; level: number }
  level?: number
  parts: Part[]
  /** Takes over from the drums in the last bar. */
  fill?: Part[]
}
export type Song = {
  name: string
  bpm: number
  /** Semitones above C. */
  key: number
  /** How late every second sixteenth is, as a share of its length. */
  swing: number
  gain?: number
  /** Sections in order, for example 'AABC'. */
  form: string
  /** Played once, before the form. */
  intro?: string
  sections: Record<string, Section>
  /** What happens on the last lap. */
  last?: {
    bpm: number
    key: number
    lead?: Voice
    double?: Section['double']
    parts: Part[]
  }
}
export type Hit = (
  voice: Voice,
  at: number,
  volume: number,
  pitch?: number,
  duration?: number,
  lane?: number,
) => void

const drums = new Set<Voice>([
  'kick',
  'snare',
  'rim',
  'shaker',
  'hat',
  'sleigh',
  'taiko',
  'shime',
  'march',
  'crash',
  'clap',
])

/** Finds the section and the bar in it. The intro only plays once. */
function locate(song: Song, bar: number) {
  for (const name of song.intro ?? '') {
    const section = song.sections[name]
    if (bar < section.bars.length) return { section, bar }
    bar -= section.bars.length
  }
  const all = [...song.form].map((name) => song.sections[name])
  bar %= all.reduce((n, s) => n + s.bars.length, 0)
  for (const section of all) {
    if (bar < section.bars.length) return { section, bar }
    bar -= section.bars.length
  }
  return { section: all[0], bar: 0 }
}

/** Plays everything that starts on this sixteenth note. */
export function perform(
  song: Song,
  step: number,
  at: number,
  slice: number,
  last: boolean,
  play: Hit,
) {
  const i = step % 16
  const { section, bar } = locate(song, Math.floor(step / 16))
  const [name, line] = section.bars[bar]
  const chord = chords[name]
  const gain = song.gain ?? 1
  const extra = last ? song.last : undefined
  const filling = !!section.fill && bar === section.bars.length - 1
  const parts = [
    ...section.parts.filter((p) => !filling || !drums.has(p.voice)),
    ...(filling ? section.fill! : []),
    ...(extra?.parts ?? []),
  ]
  for (const p of parts) {
    const c = p.line[(bar * 16 + i) % p.line.length]
    if (c === '.' || c === undefined) continue
    const volume = gain * p.level * (c === 'o' ? 0.55 : 1)
    const lane = p.lane ?? 1
    if (drums.has(p.voice)) {
      play(p.voice, at, volume, 0, 1.8, lane)
      continue
    }
    const long = slice * (p.hold ?? 2)
    const shift = p.shift ?? 0
    if (c === 'x' || c === 'o') {
      // A real hand never hits four strings at the same moment.
      for (let n = 1; n < 5; n++)
        play(
          p.voice,
          at + 0.006 * (n - 1),
          volume,
          chord[n] + shift,
          long,
          p.lane ?? (n % 2 ? 2 : 0),
        )
      continue
    }
    const note =
      c === 'f'
        ? chord[0] + 7
        : c === 'u'
          ? chord[0] + 12
          : Number(c) < 5
            ? chord[Number(c)]
            : chord[Number(c) - 4] + 12
    play(p.voice, at, volume, note + shift, long, lane)
  }
  if (extra && step === 0) play('crash', at, gain * 0.16, 0, 1.7, 1)
  const note = pitches[line[i]]
  if (!note) return
  let length = 1
  while (line[i + length] === '.') length++
  const long = slice * Math.min(9, length + 0.2)
  const volume = gain * (section.level ?? 0.28) * (i % 4 === 0 ? 1 : 0.86)
  play(extra?.lead ?? section.lead, at, volume, note, long, 3)
  for (const d of [section.double, extra?.double])
    if (d) play(d.voice, at + 0.008, gain * d.level, note + d.shift, long, 2)
}

export const songBars = (song: Song) =>
  [...(song.intro ?? ''), ...song.form].reduce(
    (n, name) => n + song.sections[name].bars.length,
    0,
  )
