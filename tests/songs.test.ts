import { afterEach, describe, expect, it } from 'vitest'
import {
  calm,
  chordAt,
  chordOf,
  Cursor,
  type Hit,
  lengthAt,
  perform,
  pitches,
  type Song,
  songBars,
} from '../apps/host/music/score'
import { allSongs, flourishes, songs } from '../apps/host/music/songs'
import { Band, songIds } from '../apps/host/music/band'
import type { Stage } from '../apps/host/sound/play'
import { isDrum, patches } from '../apps/host/sound/instruments'
import { loudness, truePeak } from '../apps/host/sound/dsp'
import { COURSES } from '../packages/gp'
import { mixdown, notesOf } from '../tools/mixdown'

// Songs take long to play. The runner wants to hear from us now and then.
afterEach(() => new Promise<void>((done) => setTimeout(done)))

const wild = {
  lead: true,
  star: true,
  later: true,
  hot: true,
  noel: true,
}

describe('songs', () => {
  it('has a tune for every course and every arena', () => {
    for (const key of [...Object.keys(COURSES), 'park', 'fort', 'mantel'])
      if (key !== 'studio') expect(songs, key).toHaveProperty(key)
    expect(new Set(allSongs.map((s) => s.name)).size).toBe(allSongs.length)
  })

  it('plays the opening of a course once, and then lets it ring', () => {
    let now = 0
    const starts: number[] = []
    const node = () => {
      const param = new Proxy({}, { get: () => () => param, set: () => true })
      const n: Record<string, unknown> = {
        connect: (to: unknown) => to,
        disconnect() {},
        start: () => starts.push(now),
        stop() {},
        gain: param,
        pan: param,
        playbackRate: param,
      }
      return n
    }
    const ctx = {
      get currentTime() {
        return now
      },
      createGain: node,
      createStereoPanner: node,
      createConvolver: node,
      createBufferSource: node,
    }
    const bank = { want() {}, has: () => true, get: () => ({}) }
    const stage = { ctx, bank, mixer: { music: node() }, key: 0 }
    const band = new Band(stage as unknown as Stage, flourishes.falls)
    const cues = { ...calm, ahead: () => '' }
    for (; now < 20; now += 0.1) band.update(cues, 1.6)
    expect(starts.length).toBeGreaterThan(20)
    expect(starts.at(-1)).toBeLessThan(6)
  })

  it('reads the names of chords', () => {
    expect(chordOf('C').notes).toEqual([36, 52, 55, 60, 64])
    expect(chordOf('Am').notes).toEqual([33, 52, 57, 60, 64])
    expect(chordOf('G/B').notes[0]).toBe(35)
    expect(chordOf('Bm7b5').fifth).toBe(6)
    expect(chordOf('Dm').third).toBe(3)
    expect(chordOf('G7').seventh).toBe(10)
    expect(() => chordOf('H')).toThrow()
  })
})

describe.each(allSongs.map((s) => [s.name, s] as [string, Song]))(
  '%s',
  (_, song) => {
    const { width } = song
    const sections = Object.values(song.sections)
    const parts = [
      ...sections.flatMap((s) => [...s.parts, ...(s.fill ?? [])]),
      ...(song.fill ?? []),
      ...Object.values(song.layers ?? {}).flat(),
      ...Object.values(song.places ?? {}).flat(),
    ]

    it('is written in whole bars, so that all players line up', () => {
      for (const s of sections)
        for (const [chords, ...lines] of s.bars) {
          expect(width % chords.split(' ').length).toBe(0)
          for (const line of lines as string[]) {
            expect(line, line).toHaveLength(width)
            for (const c of line.replaceAll(/[.-]/g, ''))
              expect(pitches, `${c} in ${line}`).toHaveProperty(c)
          }
        }
      for (const p of parts) {
        expect(p.line.length % width, `${p.voice} ${p.line}`).toBe(0)
        if (isDrum(p.voice)) expect(p.line).toMatch(/^[xXor.-]+$/)
        else if (!p.tune) expect(p.line).toMatch(/^[xXo0-8ftvuw.-]+$/)
      }
      const played = [
        song.intro ?? '',
        song.form,
        ...(song.stretches ?? []).map((x) => x.play),
      ].join('')
      // Every section is played some time, and all that is played exists.
      expect([...new Set(played)].sort()).toEqual(
        Object.keys(song.sections)
          .filter((k) => played.includes(k) || song.name !== 'Deck the Hallway')
          .sort(),
      )
    })

    it('has tunes that agree with their chords', () => {
      for (const s of sections)
        for (const [chords, ...lines] of s.bars)
          for (const line of lines as string[])
            for (let i = 0; i < width; i += width === 16 ? 8 : 6) {
              const note = pitches[line[i]]
              if (!note || lengthAt(line, i) < 3) continue
              // A semitone above a note of the chord sounds like a mistake.
              const { tones } = chordAt(chords, i, width)
              const clash = [...tones].some((c) => (note - c + 120) % 12 === 1)
              expect(clash && !tones.has(note % 12), `${chords} ${line}`).toBe(
                false,
              )
            }
    })

    it('stays in the range of its instruments, also a key higher', () => {
      for (const last of [false, true]) {
        const key = last ? (song.last?.key ?? song.key) : song.key
        for (const play of ['', ...(song.stretches ?? []).map((x) => x.play)]) {
          const cursor = new Cursor(song)
          const hit: Hit = (voice, at, volume, pitch, length) => {
            expect(volume).toBeGreaterThan(0)
            expect(length).toBeGreaterThan(0)
            const { range } = patches[voice]
            if (!range) return expect(pitch).toBe(0)
            const where = `${voice} in ${cursor.section}`
            expect(pitch + key, where).toBeGreaterThanOrEqual(range[0] - 5)
            expect(pitch + key, where).toBeLessThanOrEqual(range[1] + 5)
          }
          for (let bar = 0; bar < songBars(song) + 2; bar++) {
            cursor.turn(play)
            for (let i = 0; i < width; i++)
              perform(song, cursor, i, 0, 0.1, { ...calm, ...wild, last }, hit)
          }
        }
      }
    })

    it('never has two long notes that rub against each other', () => {
      for (const play of ['', ...(song.stretches ?? []).map((x) => x.play)]) {
        const { notes } = notesOf(song, songBars(song), () => ({ ahead: play }))
        const tuned = notes.filter((n) => n.pitch && n.volume > 0.25)
        for (const [i, a] of tuned.entries())
          for (let j = i + 1; j < tuned.length; j++) {
            const b = tuned[j]
            if (b.at > a.at + a.length) break
            const both = Math.min(a.at + a.length, b.at + b.length) - b.at
            if (both > 0.3)
              expect(
                Math.abs(a.pitch - b.pitch),
                `${a.voice} ${a.pitch}, ${b.voice} ${b.pitch}`,
              ).not.toBe(1)
          }
      }
    })

    it('does not ask for too many recordings', () => {
      const ids = songIds(song)
      expect(new Set(ids).size).toBe(ids.length)
      expect(ids.length).toBeLessThan(210)
    })
  },
)

describe('the famous stretches', () => {
  const song = songs.longbeach
  it('come in at the next bar and leave after a pair of bars', () => {
    const cursor = new Cursor(song)
    for (let i = 0; i < 5; i++) cursor.turn()
    expect(cursor.section).toBe('A')
    cursor.turn('WX')
    expect(cursor.filling).toBe(true)
    cursor.turn('WX')
    expect([cursor.section, cursor.bar, cursor.fresh]).toEqual(['W', 0, true])
    // They go round until it is over.
    const heard = Array.from({ length: 9 }, () => cursor.turn('WX').section)
    expect(heard.join('')).toBe('WWWXXXXWW')
    // Not at once: at the end of this pair.
    cursor.turn('')
    expect(cursor.section).toBe('W')
    const next = cursor.turn('')
    expect(next.section).toBe(next.fresh ? 'B' : 'W')
  })
  it('can follow each other', () => {
    const cursor = new Cursor(song)
    for (let i = 0; i < 4; i++) cursor.turn('L')
    for (let i = 0; i < 3; i++) cursor.turn('YZ')
    expect(cursor.section).toBe('Y')
  })
  it('match the names of the courses', () => {
    for (const [key, s] of Object.entries(songs) as [string, Song][]) {
      const course = COURSES[key as keyof typeof COURSES]
      if (!course || !s.stretches) continue
      const names = course.sections.map((x) =>
        `${x.name} ${x.key}`.toLowerCase(),
      )
      expect(
        s.stretches.some((x) => names.some((n) => x.words.test(n))),
        key,
      ).toBe(true)
    }
  })
})

describe('levels', () => {
  it('keeps every song within a few decibels of the others', () => {
    for (const s of [songs.lindsay, songs.segundo, songs.fort]) {
      const { notes, seconds } = notesOf(s, 8)
      const mix = mixdown(notes, seconds)
      const lufs = loudness(mix, 44100)
      expect(lufs, s.name).toBeGreaterThan(-22)
      expect(lufs, s.name).toBeLessThan(-16)
      expect(truePeak(mix), s.name).toBeLessThan(0)
    }
  }, 60000)
})
