import { course, HZ, LENGTH, type Race } from '../../packages/sim'
import { perform, type Song } from './band'
import type { GpKey } from './gp-courses'
import { gpKey, gpSession } from './gp-host'
import { between, gpSongs, victory } from './gp-songs'
import { song, measure, readNote } from './songbook'
import { backing, sample, type Voice } from './soundbank'

/** Music for the screens between races. */
export type Scene = 'cup' | 'podium'
const scenes: Record<Scene, Song> = { cup: between, podium: victory }

function createTrack(ctx: AudioContext, race: Race, scene?: Scene) {
  // The Grand Prix courses bring their own band.
  const band = scene
    ? scenes[scene]
    : race.gp
      ? gpSongs[gpKey() as GpKey]
      : undefined
  const theme = song(
    race.gp || gpSession() ? 'Evergreen Rally' : (course?.name ?? ''),
    !!race.arena,
  )
  const groove = band ? 'pop' : theme.groove
  const bpm = band?.bpm ?? theme.bpm
  const swing = band?.swing ?? theme.swing
  let key = band?.key ?? theme.key
  const jig = groove === 'jig'
  const width = jig ? 12 : 16
  const filter = ctx.createBiquadFilter()
  filter.frequency.value = 6600
  filter.Q.value = -3
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -12
  compressor.knee.value = 8
  compressor.ratio.value = 3
  compressor.attack.value = 0.006
  compressor.release.value = 0.12
  const master = ctx.createGain()
  master.gain.value = 0
  master.gain.setTargetAtTime(0.292, ctx.currentTime, 0.018)
  filter.connect(compressor).connect(master).connect(backing(ctx))
  // Dry drums and bass in the centre. Two short, non-feedback reflections
  // on the music groups keep the lead distinct, even folded down to mono.
  const lanes = [-0.49, 0, 0.49, 0.034].map((pan, i) => {
    const node = ctx.createStereoPanner()
    node.pan.value = pan
    node.connect(filter)
    if (i !== 1) {
      const echo = ctx.createDelay()
      echo.delayTime.value =
        i === 3 ? (jig ? 40 : 45) / bpm : i === 0 ? 0.041 : 0.059
      const echoPan = ctx.createStereoPanner()
      echoPan.pan.value = i === 3 ? -0.3 : -pan
      const wet = ctx.createGain()
      wet.gain.value = i === 3 ? 0.134 : 0.22
      node.connect(echo).connect(echoPan).connect(wet).connect(filter)
    }
    return node
  })
  const voices = new Set<AudioBufferSourceNode>()
  let stopRequested = false
  function play(
    name: Voice,
    at: number,
    volume: number,
    pitch = 0,
    duration = 1,
    lane = 1,
  ) {
    const instrument = sample(ctx, name)
    const voice = ctx.createBufferSource()
    voice.buffer = instrument.buffer
    if (pitch)
      voice.playbackRate.value = 2 ** ((pitch + key - instrument.root) / 12)
    const gate = ctx.createGain()
    gate.gain.value = volume
    gate.gain.setValueAtTime(volume, at + duration * 0.74)
    gate.gain.linearRampToValueAtTime(0, at + duration)
    voice.connect(gate).connect(lanes[lane])
    voices.add(voice)
    voice.onended = () => {
      voices.delete(voice)
      voice.disconnect()
      gate.disconnect()
      if (stopRequested && !voices.size) master.disconnect()
    }
    voice.start(at)
    voice.stop(at + duration)
  }

  let next = ctx.currentTime + 0.025
  let step = 0
  let lift = false
  let slice = (jig ? 20 : 15) / bpm
  function late() {
    if (race.gp) return (race.gp.leaderLap || 0) >= race.gp.laps
    if (!race.arena)
      return race.karts.some((k) => !k.retired && k.s >= LENGTH * 0.72)
    const lives = Object.values(race.arena.drivers).reduce(
      (sum, d) => sum + (d.withdrawn ? 0 : d.balloons),
      0,
    )
    return race.tick >= 95 * HZ || lives <= race.karts.length * 1.5
  }
  function arrange(at: number) {
    const bar = Math.floor(step / width)
    const i = step % width
    const { chord, line, sound, bridge } = measure(theme, bar)
    const phraseEnd = bar % 4 === 3
    const breakdown = bridge && bar % 8 < 4 && !lift
    const accent = i % (jig ? 3 : 4) === 0
    const clap = i % (width / 2) === width / 4
    const finalFill = phraseEnd && i >= width - 3
    const disco = groove === 'disco'
    const island = groove === 'island'
    const breaks = groove === 'breaks'
    const drive = groove === 'step'
    const kick = jig
      ? [0, 5, 6, 8]
      : disco || drive
        ? [0, 4, 8, 12]
        : breaks
          ? [0, 3, 7, 10, 14]
          : island
            ? [0, 6, 10]
            : [0, 6, 8, 11]
    if (kick.includes(i) && (!breakdown || i % (width / 2) === 0))
      play('kick', at, i === 0 ? 0.43 : 0.36)
    if (clap) {
      play(
        island || jig || breakdown ? 'rim' : 'snare',
        at + 0.008,
        jig ? 0.202 : 0.221,
      )
      if (!breakdown && !(island || jig))
        play('rim', at + 0.016, 0.079, 0, 0.08, 2)
    }
    if (jig ? i % 3 === 2 : i % 4 === 2)
      play(
        disco || drive ? 'hat' : 'shaker',
        at + 0.004,
        0.149,
        0,
        slice * 1.29,
        2,
      )
    if ((lift || disco || jig || island) && accent && !breakdown)
      play('shaker', at, 0.081, 0, 0.097, 0)
    if ((disco || island || lift) && i % 4 === 3 && !jig && !finalFill)
      play('shaker', at + 0.009, 0.074, 0, 0.072, 0)
    if (finalFill && !jig && bar % 8 === 7)
      play('tom', at, 0.161, [50, 46, 43][i - 13], 0.17, i % 2 ? 2 : 0)
    if (finalFill && jig && bar % 8 === 7)
      play('tom', at, 0.16, [50, 47, 43][i - 9], 0.19, i % 2 ? 0 : 2)
    if (bar % 8 === 0 && i === 0) play('hat', at, 0.18, 0, 0.35, 0)

    // Octave skips and syncopated anticipations. A full bar breathes
    // between fills as the second section strips back to the root and keys.
    const bass = jig
      ? [0, 3, 5, 6, 9, 11]
      : disco
        ? [0, 3, 6, 7, 10, 12, 14]
        : island
          ? [0, 6, 10, 13]
          : drive
            ? [0, 2, 6, 8, 10, 14]
            : [0, 3, 6, 8, 12, 14]
    const bassStep = bass.indexOf(i)
    if (breakdown ? i % (width / 2) === 0 : bassStep >= 0) {
      const delta = breakdown
        ? 0
        : jig
          ? i === 5 || i === 11
            ? 7
            : i === 9
              ? 12
              : 0
          : i === 3 || i === 10 || i === 14
            ? 12
            : i === 6
              ? 7
              : 0
      const length = breakdown ? 4 : (bass[bassStep + 1] ?? width) - i
      play(
        'bass',
        at + 0.006,
        accent ? 0.343 : 0.256,
        chord[0] + delta,
        slice * Math.min(4, length * 0.94),
      )
    }

    const rhythm = jig
      ? [0, 4, 6, 10]
      : disco
        ? [0, 5, 7, 10, 14]
        : island
          ? [3, 6, 11, 14]
          : drive
            ? [2, 6, 10, 14]
            : [0, 6, 10]
    if (breakdown ? i === 0 : rhythm.includes(i)) {
      const pluck = jig || island || (disco && !accent)
      for (let n = 1; n <= 4; n++) {
        const duration = breakdown ? 7 : pluck ? 1.48 : accent ? 4.92 : 2.22
        play(
          pluck ? 'funk' : 'ep',
          at + 0.004 * n,
          pluck ? 0.102 : 0.118,
          chord[n],
          duration * slice,
          n % 2 ? 2 : 0,
        )
      }
    }
    if (i === 0 && (drive || bridge || bar % 8 >= 4) && !finalFill) {
      play('pad', at, 0.117, chord[2], slice * width * 0.92, 0)
      play('pad', at + 0.027, 0.107, chord[3], slice * width * 0.92, 2)
    }
    const melody = readNote(line, i)
    if (melody) {
      const { note, length } = melody
      const sustain = slice * Math.min(jig ? 4.6 : 6.3, length + 0.21)
      const weight = sound === 'ep' || sound === 'funk' ? 1.23 : 1
      play(sound, at, weight * (accent ? 0.307 : 0.261), note, sustain, 3)
      if ((lift || bar % 32 >= 16) && accent && i % (width / 2) === 0)
        play('chime', at + 0.009, 0.082, note + 12, 0.46, 2)
      if ((lift || bar % 32 >= 16) && i === 0)
        play('horn', at + 0.012, 0.108, note - 12, 0.52, 0)
    }
    if (
      (drive || lift || bar % 8 === 7) &&
      i % (jig ? 3 : 4) === (jig ? 1 : 2)
    ) {
      const arpeggio = [1, 2, 4, 3][Math.floor(i / (width / 4))]
      play(
        jig ? 'funk' : drive ? 'marimba' : 'chime',
        at + 0.008,
        0.106,
        chord[arpeggio] + 12,
        0.36,
        i < width / 2 ? 0 : 2,
      )
    }
  }

  function update() {
    const now = ctx.currentTime
    // Skip lost subdivisions after a render stall. No burst of missed notes.
    if (next < now) {
      const skip = Math.ceil((now - next) / slice)
      step += skip
      next += skip * slice
    }
    // A course loads behind the cup screens, so those play further ahead.
    while (next < now + (scene ? 1.6 : 0.24)) {
      if (step % width === 0 && !scene && !lift && late()) {
        lift = true
        slice = (jig ? 20 : 15) / (band?.last?.bpm ?? bpm + (race.gp ? 9 : 7))
        if (band) {
          key = band.last?.key ?? key
          step = 0
        }
      }
      const at = next + (step % 2 ? slice * swing : 0)
      if (band) perform(band, step, at, slice, lift, play)
      else arrange(at)
      next += slice
      step++
    }
  }
  function stop() {
    if (stopRequested) return
    stopRequested = true
    tracks.delete(ctx)
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setTargetAtTime(0, now, 0.004)
    if (ctx.state !== 'running' || !voices.size) master.disconnect()
    for (const voice of voices) voice.stop(now + 0.024)
    window.removeEventListener('blur', stop)
    document.removeEventListener('visibilitychange', visibility)
  }
  function visibility() {
    if (document.hidden) stop()
  }
  window.addEventListener('blur', stop)
  document.addEventListener('visibilitychange', visibility)
  return { id: scene ?? race, update, stop }
}

const tracks = new WeakMap<AudioContext, ReturnType<typeof createTrack>>()
export function stopMusic(ctx: AudioContext) {
  tracks.get(ctx)?.stop()
}
export function music(
  ctx: AudioContext,
  r: Race,
  enabled: boolean,
  scene?: Scene,
) {
  let track = tracks.get(ctx)
  if (
    !enabled ||
    (r.done && !scene) ||
    ctx.state !== 'running' ||
    document.hidden
  ) {
    track?.stop()
    return
  }
  if (!track || track.id !== (scene ?? r)) {
    track?.stop()
    track = createTrack(ctx, r, scene)
    tracks.set(ctx, track)
  }
  track.update()
}
