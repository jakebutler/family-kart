import { describe, expect, it } from 'vitest'
import {
  chords,
  type Hit,
  perform,
  pitches,
  type Song,
  songBars,
} from '../apps/host/band'
import { gpKeys } from '../apps/host/gp-courses'
import { between, gpSongs, victory } from '../apps/host/gp-songs'

const songs = [...Object.values(gpSongs), between, victory]

describe('course songs', () => {
  it('gives every course but Snoqualmie its own tune', () => {
    expect(Object.keys(gpSongs).sort()).toEqual(
      gpKeys.filter((k) => k !== 'falls').sort(),
    )
    expect(new Set(songs.map((s) => s.name)).size).toBe(songs.length)
  })
})

describe.each(songs.map((s) => [s.name, s] as [string, Song]))(
  '%s',
  (_, song) => {
    const sections = Object.values(song.sections)
    const parts = [
      ...sections.flatMap((s) => [...s.parts, ...(s.fill ?? [])]),
      ...(song.last?.parts ?? []),
    ]

    it('is written in whole bars', () => {
      for (const s of sections)
        for (const [chord, line] of s.bars) {
          expect(chords[chord]).toHaveLength(5)
          expect(line, line).toHaveLength(16)
          expect(line).toMatch(/^[mnoLMFGBHJK1-9abcd.]+$/)
        }
      for (const p of parts) {
        expect(p.line.length % 16, p.line).toBe(0)
        expect(p.line).toMatch(/^[xofu0-8.]+$/)
      }
      for (const name of song.form + (song.intro ?? ''))
        expect(song.sections[name]).toBeTruthy()
    })

    it('has a tune that agrees with its chords', () => {
      for (const s of sections)
        for (const [name, line] of s.bars)
          for (const i of [0, 8]) {
            const note = pitches[line[i]]
            if (!note) continue
            // A semitone above a chord note sounds like a mistake there.
            const clash = chords[name].some((c) => (note - c + 120) % 12 === 1)
            const own = chords[name].some((c) => (note - c + 120) % 12 === 0)
            expect(clash && !own, `${name} ${line} at ${i}`).toBe(false)
          }
    })

    it('never crowds the speakers, also on the last lap', () => {
      for (const last of [false, true])
        for (let step = 0; step < songBars(song) * 16; step++) {
          let voices = 0
          let loud = 0
          const play: Hit = (_v, at, volume, pitch = 0, duration = 1) => {
            expect(at).toBeGreaterThanOrEqual(0)
            expect(volume).toBeGreaterThan(0)
            expect(duration).toBeGreaterThan(0)
            if (pitch) {
              expect(pitch).toBeGreaterThan(30)
              expect(pitch).toBeLessThan(108)
            }
            voices++
            loud += volume
          }
          perform(song, step, 0, 0.1, last, play)
          expect(voices).toBeLessThan(28)
          expect(loud).toBeLessThan(2.6)
        }
    })
  },
)
