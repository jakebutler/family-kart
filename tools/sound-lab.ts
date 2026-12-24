// Records the game without a loudspeaker, so that its sound can be measured.
// Started by sound-lab.mjs, in a browser that nobody sees.
import * as gp from '../packages/gp'
import {
  arenaOf,
  battleBot,
  floating,
  initBattle,
  stepBattle,
} from '../packages/battle'
import type { ArenaKey } from '../packages/battle/types'
import { createRace, type Race } from '../packages/sim'
import { gpNoise } from '../apps/host/gp-sounds'
import { Band, songIds } from '../apps/host/music/band'
import { calm, type Mood, type Song } from '../apps/host/music/score'
import { flourishes, scenes, songs } from '../apps/host/music/songs'
import { music, notesFor } from '../apps/host/music'
import { loadGp } from '../apps/host/gp-host'
import { loudness, moment, truePeak } from '../apps/host/sound/dsp'
import { Drive, raceIds } from '../apps/host/sound/drive'
import { type SoundName, soundIds, stageOf } from '../apps/host/sound/play'

const RATE = 48000

type Scene = {
  course?: string
  /** A battle instead of a race. */
  arena?: ArenaKey
  humans?: number
  seconds: number
  /** Seconds of the race that go by before the recording. */
  skip?: number
  /** Lists the sounds that were played. */
  log?: boolean
  /** Leaves parts out: 'music', 'effects', 'motor'. */
  without?: string[]
  /** A song on its own, with what happens in it. */
  song?: string
  /** The opening of that course instead. */
  intro?: boolean
  mood?: Partial<Mood>
  /** Seconds between which a stretch goes by, and its tune. */
  stretch?: [from: number, to: number, play: string]
  /** One sound on its own, or several with their times. */
  sounds?: [name: SoundName, at: number, hold?: number][]
}

const pack = (channels: Float32Array[]) => {
  const n = channels[0].length
  const all = new Float32Array(n * channels.length)
  channels.forEach((c, i) => all.set(c, i * n))
  const bytes = new Uint8Array(all.buffer)
  let text = ''
  for (let i = 0; i < bytes.length; i += 32768)
    text += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(text)
}

/** Calls back `rate` times a second while the recording runs. */
function clock(
  ctx: OfflineAudioContext,
  rate: number,
  tick: (t: number) => void,
) {
  for (let i = 1; i < (ctx.length / ctx.sampleRate) * rate; i++) {
    const t = i / rate
    void ctx.suspend(t).then(() => {
      tick(t)
      void ctx.resume()
    })
  }
}

async function record(o: Scene) {
  const ctx = new OfflineAudioContext(2, Math.ceil(o.seconds * RATE), RATE)
  const stage = stageOf(ctx as unknown as AudioContext, false)
  const cut = o.without ?? []
  const heard: string[] = []
  let cost = 0
  let calls = 0
  if (o.sounds) {
    await stage.bank.ready(soundIds(o.sounds.map(([name]) => name)))
    clock(ctx, 60, (t) => {
      for (const [name, at, hold] of o.sounds!)
        if (hold ? t >= at && t < at + hold : t >= at && t - 1 / 60 < at)
          stage.play(name, { strength: 1 })
      stage.sweep()
    })
  } else if (o.song) {
    const { song: name, intro } = o
    const song = intro
      ? flourishes[name]
      : ({ ...songs, ...scenes }[name] as Song)
    await stage.bank.ready(['clap/concert/0', ...songIds(song)])
    const band = new Band(stage, song)
    clock(ctx, 30, (t) => {
      const t0 = performance.now()
      const [from, to, play] = o.stretch ?? [0, 0, '']
      band.update({
        ...calm,
        ...o.mood,
        ahead: (s) => (t + s >= from && t + s < to ? play : ''),
      })
      cost += performance.now() - t0
      calls++
    })
  } else {
    const { arena, course = 'falls' } = o
    await loadGp()
    const ground = arena ? arenaOf(arena) : null
    const track = arena ? null : gp.compileTrack(gp.COURSES[course])
    gp.setGpTrack(track)
    const race: Race = createRace([0, 1, 2, 3], 7)
    race.cpu = [0, 1, 2, 3].slice(o.humans ?? 1)
    race.looks = [0, 10, 20, 30]
    const no = [false, false, false, false]
    const start = { klass: 'gp', assists: no, autoGas: no } as const
    if (track)
      gp.initGp(race, track, {
        ...start,
        laps: 3,
        hazards: true,
        tune: gp.defaultTune(),
        liveTune: false,
      })
    else initBattle(race, { ...start, arena: arena!, level: 'hard' })
    const drives = (seat: number) =>
      track ? gp.gpBot(race, seat, 'hard') : battleBot(race, seat, 'normal')
    const step = () =>
      (track ? gp.stepGp : stepBattle)(
        race,
        new Map(race.karts.map((k) => [k.seat, drives(k.seat)])),
      )
    for (let i = 0; i < (o.skip ?? 0) * 60; i++) step()
    await stage.bank.ready([
      'clap/concert/0',
      ...notesFor(race),
      ...raceIds(race, track),
    ])
    const drive = new Drive(stage, race, {
      track: () => track,
      ground: () => ground,
      floats: (room) => floating(race.battle!, room),
      pace: gp.paceOf,
      poses: () =>
        track
          ? gp.hazardPoseLap(track, race.tick, true, race.gp!.leaderLap, 'gp')
          : [],
    })
    for (const strip of [...stage.mixer.strips, stage.mixer.nobody]) {
      if (cut.includes('motor')) strip.motor.gain.value = 0
      if (cut.includes('effects')) strip.effects.disconnect()
    }
    clock(ctx, 60, () => {
      step()
      const t0 = performance.now()
      if (!cut.includes('effects'))
        gpNoise(
          race,
          track,
          (name, cue) => {
            heard.push(`${(race.tick / 60).toFixed(1)} ${name}`)
            stage.play(name, cue)
          },
          ground,
        )
      drive.update()
      if (!cut.includes('music'))
        music(ctx as unknown as AudioContext, race, true)
      cost += performance.now() - t0
      calls++
    })
  }
  // The stops along the way have to be known before it begins.
  await new Promise((done) => setTimeout(done, 400))
  const out = await ctx.startRendering()
  const channels = [out.getChannelData(0), out.getChannelData(1)]
  return {
    rate: RATE,
    lufs: loudness(channels, RATE),
    loudest: moment(channels, RATE),
    peak: truePeak(channels),
    cost: cost / (calls || 1),
    made: stage.bank.size,
    heard: o.log ? heard.join(', ') : undefined,
    data: pack(channels),
  }
}
Object.assign(window, { record })
