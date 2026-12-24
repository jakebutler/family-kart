import {
  calm,
  Cursor,
  type Mood,
  perform,
  type Song,
  sliceOf,
} from '../apps/host/music/score'
import {
  isDrum,
  nearest,
  patches,
  takes,
  type Voice,
} from '../apps/host/sound/instruments'
import { type Recording, render } from '../apps/host/sound/render'

/** One note of a song, as the band would play it. */
export type Played = {
  voice: Voice
  at: number
  volume: number
  pitch: number
  length: number
  pan: number
}

/** Writes down every note of a number of bars. */
export function notesOf(
  song: Song,
  bars: number,
  mood: (bar: number) => Partial<Mood> & { ahead?: string } = () => ({}),
) {
  const list: Played[] = []
  const cursor = new Cursor(song)
  let at = 0
  for (let bar = 0; bar < bars; bar++) {
    const now = { ...calm, ...mood(bar) }
    cursor.turn(now.ahead)
    const slice = sliceOf(song, now.last ? song.last?.bpm : song.bpm)
    const key = now.last ? (song.last?.key ?? song.key) : song.key
    for (let i = 0; i < song.width; i++) {
      const late = i % 2 ? slice * song.swing : 0
      perform(
        song,
        cursor,
        i,
        at + late,
        slice,
        now,
        (voice, when, volume, pitch, length, pan) =>
          list.push({
            voice,
            at: when,
            volume,
            pitch: pitch && pitch + key,
            length,
            pan,
          }),
      )
      at += slice
    }
  }
  return { notes: list, seconds: at }
}

const shelf = new Map<string, Recording>()
/** Mixes notes the way a browser would, but without echo or compressor. */
export function mixdown(
  notes: readonly Played[],
  seconds: number,
  rate = 44100,
) {
  const n = Math.ceil((seconds + 1.5) * rate)
  const out = [new Float32Array(n), new Float32Array(n)]
  for (const { voice, at, volume, pitch, length, pan } of notes) {
    const take = nearest(voice, pitch)
    const id = `note/${voice}/${take}` as const
    let tape = shelf.get(id)
    if (!tape) shelf.set(id, (tape = render(id, rate)))
    const step =
      (isDrum(voice) ? 1 : 2 ** ((pitch - takes(voice)[take]) / 12)) *
      (tape.rate / rate)
    const [a, b = a] = tape.channels
    const mono = tape.channels.length === 1
    const u = mono ? (pan + 1) / 2 : pan <= 0 ? pan + 1 : pan
    const gl = Math.cos((u * Math.PI) / 2)
    const gr = Math.sin((u * Math.PI) / 2)
    const from = Math.max(0, Math.round(at * rate))
    const gate = patches[voice].dies ? 9 : length
    const fade = patches[voice].dies ? 1 : 0.09
    const long = patches[voice].dies ? Math.max(length, 0.05) + 0.35 : 0
    for (let i = 0, x = 0; x < a.length - 1 && from + i < n; i++, x += step) {
      const t = i / rate
      let g = volume
      if (long) {
        if (t > long) break
        if (t > long - 0.3) g *= (long - t) / 0.3
      } else if (t > gate) {
        g *= Math.exp(-(t - gate) / (fade / 3))
        if (t > gate + fade * 2) break
      }
      const k = x | 0
      const f = x - k
      const l = (a[k] + (a[k + 1] - a[k]) * f) * g
      const r = (b[k] + (b[k + 1] - b[k]) * f) * g
      if (mono) {
        out[0][from + i] += l * gl
        out[1][from + i] += r * gr
      } else if (pan <= 0) {
        out[0][from + i] += l + r * gl
        out[1][from + i] += r * gr
      } else {
        out[0][from + i] += l * gl
        out[1][from + i] += r + l * gr
      }
    }
  }
  return out
}
