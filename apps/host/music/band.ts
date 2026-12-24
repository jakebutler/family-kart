import {
  isDrum,
  nearest,
  patches,
  takes,
  type Voice,
} from '../sound/instruments'
import type { Stage } from '../sound/play'
import type { Id } from '../sound/render'
import { places } from '../sound/spaces'
import {
  calm,
  Cursor,
  type Hit,
  type Mood,
  perform,
  type Song,
  sliceOf,
} from './score'

// Plays a song on the desk of an audio context, a moment ahead of the clock.

/** How much of the concert hall is heard behind a voice. */
const dry: Partial<Record<Voice, number>> = {
  kick: 0,
  thump: 0,
  bass: 0,
  upright: 0.02,
  deep: 0,
  tuba: 0.08,
  hat: 0.05,
  brush: 0.1,
  mute: 0.1,
  taiko: 0.22,
  choir: 0.5,
  ooh: 0.5,
  theremin: 0.5,
  musicbox: 0.45,
  horns: 0.4,
}
const wetness = (v: Voice) => dry[v] ?? (isDrum(v) ? 0.13 : 0.26)
/** Seconds that a note fades for after its end. */
const TAIL = 0.09
/** This many recordings and a song can begin. */
export const FIRST = 24

const asked = new WeakMap<Song, Id[]>()
/** Every recording that a song can need, in the order of its first notes. */
export function songIds(song: Song): Id[] {
  const had = asked.get(song)
  if (had) return had
  const ids = new Set<Id>()
  const read = (bars: number, mood: Partial<Mood>, ahead = '') => {
    const cursor = new Cursor(song)
    const key = mood.last ? (song.last?.key ?? song.key) : song.key
    const note: Hit = (voice, _at, _volume, pitch) =>
      ids.add(`note/${voice}/${nearest(voice, pitch && pitch + key)}`)
    for (let bar = 0; bar < bars; bar++) {
      cursor.turn(ahead)
      for (let i = 0; i < song.width; i++)
        perform(song, cursor, i, 0, 1, { ...calm, ...mood }, note)
    }
  }
  const all = Object.values(song.sections).reduce(
    (n, s) => n + s.bars.length,
    0,
  )
  const tunes = song.stretches?.map((x) => x.play) ?? []
  read(all + 4, {})
  for (const tune of tunes) read(20, {}, tune)
  for (const place of places) if (song.places?.[place]) read(4, { place })
  const wild = { lead: true, star: true, later: true, hot: true, noel: true }
  read(all + 4, { ...wild, last: true })
  for (const tune of tunes) read(20, { last: true }, tune)
  const list = [...ids]
  asked.set(song, list)
  return list
}

/** What the band is told at the start of each bar. */
export type Cues = Mood & {
  /** The tune of the stretch where the leader will be in so many seconds. */
  ahead: (seconds: number) => string
}

export class Band {
  readonly song: Song
  private stage: Stage
  private out: GainNode
  private hall: GainNode
  private echo: ConvolverNode | undefined
  private lanes = new Map<string, AudioNode>()
  private voices = new Set<AudioBufferSourceNode>()
  private cursor: Cursor
  private mood: Mood = calm
  private i = 0
  private next = 0
  private slice: number
  private key: number
  private last = false
  private playing = false
  private since: number
  private over = false
  /** Bars of a song that is played once and are still to come. */
  private left = Infinity

  constructor(stage: Stage, song: Song, wait = 0) {
    this.stage = stage
    this.song = song
    const { ctx } = stage
    this.cursor = new Cursor(song)
    this.slice = sliceOf(song)
    this.key = song.key
    this.since = ctx.currentTime + wait
    if (song.once)
      this.left = [...song.form].reduce(
        (n, name) => n + song.sections[name].bars.length,
        0,
      )
    this.out = ctx.createGain()
    this.out.connect(stage.mixer.music)
    this.hall = ctx.createGain()
    this.hall.gain.value = 1.5
    // The first bars before anything else, the rest when there is time.
    stage.bank.want(['clap/concert/0', ...songIds(song)])
    stage.bank.want(songIds(song).slice(0, FIRST), true)
  }

  /** Are the first bars there? After a while it starts with what there is. */
  private get ready() {
    const { stage, song } = this
    const waited = stage.ctx.currentTime - this.since
    const first = songIds(song).slice(0, FIRST)
    return (
      waited >= 0 && (waited > 6 || first.every((id) => stage.bank.has(id)))
    )
  }

  /** `reach` is how many seconds ahead to plan. */
  update(cues: Cues, reach = 0.24) {
    const { stage, song } = this
    const now = stage.ctx.currentTime
    if (this.over || this.left < 0) return
    if (!this.playing) {
      if (!this.ready) return
      this.playing = true
      this.out.gain.cancelScheduledValues(now)
      this.out.gain.setTargetAtTime(1, now, 0.01)
      this.next = now + 0.04
      this.i = 0
    }
    if (!this.echo) {
      const clap = stage.bank.has('clap/concert/0')
        ? stage.bank.get('clap/concert/0')
        : undefined
      if (clap) {
        this.echo = stage.ctx.createConvolver()
        this.echo.normalize = false
        this.echo.buffer = clap
        this.hall.connect(this.echo).connect(this.out)
      }
    }
    if (cues.last && !this.last && song.last) {
      // The jingle of the last lap has the stage. Then on, faster and higher.
      this.last = true
      this.hush(now, 0.05)
      this.slice = sliceOf(song, song.last.bpm)
      this.key = song.last.key
      this.cursor = new Cursor(song, false)
      this.next = now + 2.15
      this.i = 0
      this.out.gain.setValueAtTime(1, now + 2.1)
    }
    // Skip what a slow frame has swallowed. No burst of late notes.
    if (this.next < now) {
      const lost = Math.ceil((now - this.next) / this.slice)
      this.next += lost * this.slice
      for (let n = 0; n < lost; n++) this.step(cues)
    }
    while (this.next < now + reach) {
      if (this.i === 0) {
        if (this.left-- <= 0) return
        this.turn(cues)
      }
      const late = this.i % 2 ? this.slice * song.swing : 0
      perform(
        song,
        this.cursor,
        this.i,
        this.next + late,
        this.slice,
        this.mood,
        this.play,
      )
      this.next += this.slice
      this.i = (this.i + 1) % song.width
    }
    stage.key = ((this.key % 12) + 12) % 12
  }
  private step(cues: Cues) {
    if (this.i === 0) this.turn(cues)
    this.i = (this.i + 1) % this.song.width
  }
  private turn(cues: Cues) {
    this.mood = cues
    this.cursor.turn(cues.ahead(this.slice * this.song.width))
  }

  private lane(voice: Voice, pan: number) {
    const side = Math.round(pan * 8) / 8
    const wet = wetness(voice)
    const name = `${side}/${wet}`
    let lane = this.lanes.get(name)
    if (!lane) {
      const node = this.stage.ctx.createStereoPanner()
      node.pan.value = side
      node.connect(this.out)
      if (wet) {
        const send = this.stage.ctx.createGain()
        send.gain.value = wet
        node.connect(send).connect(this.hall)
      }
      this.lanes.set(name, (lane = node))
    }
    return lane
  }

  private play: Hit = (voice, at, volume, pitch, length, pan) => {
    const { ctx, bank } = this.stage
    const midi = pitch && pitch + this.key
    const take = nearest(voice, midi)
    const buffer = bank.get(`note/${voice}/${take}`)
    if (!buffer) return
    const start = Math.max(at, ctx.currentTime)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    if (midi)
      source.playbackRate.value = 2 ** ((midi - takes(voice)[take]) / 12)
    const gate = ctx.createGain()
    gate.gain.value = volume
    source.connect(gate).connect(this.lane(voice, pan))
    source.start(start)
    if (midi) {
      // What was struck rings on for a moment. What is blown or bowed ends.
      const end = start + length + (patches[voice].dies ? 0.12 : 0)
      const tail = patches[voice].dies ? 0.3 : TAIL
      gate.gain.setValueAtTime(volume, end)
      gate.gain.setTargetAtTime(0, end, tail / 3)
      source.stop(end + tail * 1.6)
    }
    this.voices.add(source)
    source.onended = () => {
      this.voices.delete(source)
      gate.disconnect()
      if (this.over && !this.voices.size) this.out.disconnect()
    }
  }

  private hush(now: number, tail: number) {
    this.out.gain.cancelScheduledValues(now)
    this.out.gain.setTargetAtTime(0, now, tail / 3)
    for (const v of this.voices) v.stop(now + tail)
  }
  /** Waits, and goes on with the next bar when it is updated again. */
  pause() {
    if (!this.playing) return
    this.playing = false
    this.hush(this.stage.ctx.currentTime, 0.06)
  }
  /** Fades out for good. */
  stop(tail = 0.06) {
    if (this.over) return
    this.over = true
    this.hush(this.stage.ctx.currentTime, tail)
    if (!this.voices.size) this.out.disconnect()
  }
}
