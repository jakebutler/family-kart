import { course } from '../../packages/sim'
import { song } from './songbook'
import { duck, sample, type Voice } from './soundbank'

export type Cue =
  | 'select'
  | 'ready'
  | 'join'
  | 'win'
  | 'count'
  | 'go'
  | 'pop'
  | 'pickup'
  | 'boost'
  | 'Dash'
  | 'Catch-up'
  | 'Swap'
  | 'Bubble'
  | 'Ribbon'
  | 'Shield'
  | 'splash'
  | 'bump'
  | 'gravel'
  | 'waterfall'
  | 'charge'
  | 'finish'
  | 'jet'
  | 'shuttle'
  | 'rail'
  | 'body'
  | 'scrape'
  | 'deflect'
  | 'absorb'
  | 'dissolve'
  | 'clash'
  | 'pass'
  | 'corner'
  | 'stunt'
  | 'skid'
  | 'ring'
  | 'honk'
  | 'launch'

type Emitter = ReturnType<typeof effects>
const buses = new WeakMap<AudioContext, Emitter>()
function effects(ctx: AudioContext) {
  const main = ctx.createGain()
  main.gain.value = 0.88
  const low = ctx.createBiquadFilter()
  low.frequency.value = 6500
  low.Q.value = -3
  low.connect(main).connect(ctx.destination)
  const voices = new Set<AudioBufferSourceNode>()
  const recent = new Map<Cue, number>()

  // Variation stays local to the mixer. Playing another sound never
  // consumes a draw from the race's seeded simulation.
  let take = 0
  function trigger(
    name: Cue,
    seat: number,
    arena: boolean,
    force: number,
    offset: number,
  ) {
    const now = ctx.currentTime
    // Four karts often pass a gift row together. Only one pickup chime per
    // group, or four identical waves could add coherently and clip.
    if (
      voices.size >= 24 ||
      now - (recent.get(name) ?? -10) <
        (name === 'jet'
          ? 4
          : name === 'join'
            ? 0.04
            : name === 'charge'
              ? 0.55
              : 0.19)
    )
      return
    recent.set(name, now)
    const side = ([-0.42, 0.42, -0.24, 0.24][seat] ?? 0) + offset * 0.18
    const color = [-0.81, 0.34, 1.28, -1.53, 0.73, -0.18][take++ % 6]
    const strength = Math.min(1, Math.max(0.12, force))
    const key = song(course?.name ?? '', arena).key
    const t = now + 0.006
    function note(
      instrument: Voice,
      pitch: number,
      level: number,
      delay: number,
      length: number,
      pan = side,
      slide = 0,
    ) {
      const src = ctx.createBufferSource()
      const patch = sample(ctx, instrument)
      const start = t + delay
      src.buffer = patch.buffer
      const rate = pitch ? 2 ** ((pitch + key - patch.root) / 12) : 1
      src.playbackRate.setValueAtTime(rate, start)
      if (slide)
        src.playbackRate.exponentialRampToValueAtTime(
          rate * 2 ** (slide / 12),
          start + length * 0.75,
        )
      const gain = ctx.createGain()
      gain.gain.value = level
      gain.gain.setValueAtTime(level, start + length * 0.64)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
      const pos = ctx.createStereoPanner()
      pos.pan.value = pan
      src.connect(gain).connect(pos).connect(low)
      play(src, start, length)
    }
    function play(src: AudioBufferSourceNode, start: number, length: number) {
      src.onended = () => {
        voices.delete(src)
        src.disconnect()
      }
      voices.add(src)
      src.start(start)
      src.stop(start + length)
    }
    // A stereo air pass with a resonant moving band. The moving source
    // spends most of its energy in the midrange on small television speakers.
    function sweep(
      from: number,
      to: number,
      length: number,
      level: number,
      attack = 0.09,
      pan = side,
    ) {
      const src = ctx.createBufferSource()
      src.buffer = sample(ctx, 'air').buffer
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.Q.value = 0.86
      bp.frequency.setValueAtTime(from, t)
      bp.frequency.exponentialRampToValueAtTime(to, t + length)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.linearRampToValueAtTime(level, t + attack)
      gain.gain.linearRampToValueAtTime(0.0001, t + length)
      const pos = ctx.createStereoPanner()
      pos.pan.setValueAtTime(pan, t)
      pos.pan.linearRampToValueAtTime(-pan, t + length)
      src.connect(bp).connect(gain).connect(pos).connect(low)
      play(src, t, length)
    }
    function ripple(
      pitches: number[],
      voice: Voice,
      level: number,
      interval: number,
      duration = 0.4,
    ) {
      pitches.forEach((m, i) => note(voice, m, level, interval * i, duration))
    }
    switch (name) {
      case 'select':
        note('funk', 64, 0.12, 0, 0.125)
        break
      case 'join': {
        const pitch = [60, 64, 67, 72][seat] ?? 60
        note('marimba', pitch, 0.21, 0, 0.35)
        note('chime', pitch + 12, 0.095, 0.068, 0.44)
        break
      }
      case 'ready':
        ripple([67, 72], 'marimba', 0.2, 0.075)
        break
      case 'count':
        note('rim', 0, 0.11, 0, 0.08)
        note('lead', 67, 0.19, 0, 0.156)
        break
      case 'go':
        note('kick', 0, 0.22, 0, 0.4)
        ripple([60, 67, 72, 76], 'horn', 0.107, 0.046, 0.4)
        sweep(440, 2400, 0.45, 0.18)
        break
      case 'pickup':
        duck(ctx)
        ripple([67, 72, 76], 'chime', 0.142, 0.05, 0.36)
        break
      case 'charge':
        note('marimba', 76, 0.106, 0, 0.21)
        break
      case 'Catch-up':
      case 'Dash':
      case 'boost':
        duck(ctx)
        sweep(330, 2600, 0.52, 0.24)
        note('lead', 48, 0.108, 0, 0.28, side, 14)
        if (name !== 'boost')
          ripple(
            name === 'Dash' ? [67, 72] : [67, 72, 76],
            'lead',
            0.09,
            0.065,
            0.29,
          )
        break
      case 'Swap':
        ripple([76, 72, 67, 72], 'funk', 0.15, 0.055)
        break
      case 'Bubble':
        note('drop', 54 + color, 0.188, 0, 0.21, side, 9)
        note('marimba', 75, 0.091, 0.101, 0.2)
        sweep(330, 1460, 0.147, 0.158, 0.029)
        break
      case 'Ribbon':
        sweep(2300, 450, 0.36, 0.23)
        ripple([72, 67, 64], 'marimba', 0.12, 0.06, 0.24)
        break
      case 'Shield':
        ripple([60, 67, 72, 79], 'ep', 0.164, 0.052, 0.53)
        break
      case 'body':
        // A soft side tap should not sound like a full-speed collision.
        note(
          'rubber',
          53 + color - strength * 7,
          0.085 + 0.192 * strength,
          0,
          0.236,
        )
        note(
          'chirp',
          74 + color,
          0.045 + 0.109 * strength,
          0.023,
          0.082 + 0.102 * strength,
        )
        if (strength > 0.6)
          note('rubber', 54 + color, 0.093 * strength, 0.055, 0.16, -side)
        break
      case 'scrape':
        note('rubber', 55 + color, 0.13 * strength, 0, 0.132)
        note('chirp', 79 + color, 0.182 * strength, 0.011, 0.2)
        sweep(1560, 480, 0.23, 0.16 * strength, 0.032)
        break
      case 'absorb':
        // A spent shield rings out at the fifth and resolves upward,
        // distinct from deploying one or taking balloon damage.
        note('rubber', 52 + color, 0.158 * strength, 0, 0.134)
        note('ping', 67, 0.197 * strength, 0.011, 0.54)
        note('ping', 79, 0.095 * strength, 0.067, 0.4, -side)
        sweep(440, 1900, 0.28, 0.144 * strength, 0.067)
        break
      case 'deflect':
        note('ping', 72 + color, 0.113 * strength, 0, 0.227, side, -5)
        note('drop', 60 + color, 0.083 * strength, 0.022, 0.174)
        break
      case 'dissolve':
        note('drop', 60 + color, 0.15 * strength, 0, 0.174)
        note('drop', 70 + color, 0.097 * strength, 0.062, 0.153, -side)
        sweep(1420, 390, 0.14, 0.098 * strength, 0.016)
        break
      case 'pass':
        sweep(2020, 388, 0.28, 0.19, 0.045, offset * 0.74)
        note('lead', 71 + color, 0.061, 0, 0.2, side, -9)
        break
      case 'clash':
        note('rubber', 58 + color, 0.174 * strength, 0, 0.161)
        note('drop', 66 + color, 0.167 * strength, 0.018, 0.183, -0.6)
        note('drop', 73 + color, 0.165 * strength, 0.048, 0.14, 0.6)
        note('chime', 79, 0.074 * strength, 0.085, 0.248)
        break
      case 'pop':
        duck(ctx)
        note('rubber', 56 + color, 0.272, 0, 0.205, side, -15)
        note('snare', 0, 0.145, 0, 0.061)
        note('lead', 73 + color, 0.116, 0.031, 0.21, side, -22)
        note('drop', 62 + color, 0.116, 0.106, 0.132, -side)
        break
      case 'bump':
        note('tom', 44, 0.18, 0, 0.25)
        sweep(1040, 250, 0.26, 0.18, 0.014)
        break
      case 'gravel':
        sweep(1600, 350, 0.55, 0.18)
        break
      case 'splash':
        sweep(600, 3600, 0.57, 0.18, 0.067)
        note('marimba', 60, 0.092, 0.02, 0.08, side, 14)
        note('marimba', 69, 0.078, 0.07, 0.1, side, 10)
        break
      case 'rail':
        ripple([64, 67, 64, 67], 'chime', 0.092, 0.23)
        break
      case 'jet':
        sweep(460, 138, 1.89, 0.4, 0.83, seat ? 0.88 : -0.88)
        note('pad', 47, 0.083, 0.32, 1.52, side, -6)
        break
      case 'shuttle':
        note('horn', 60, 0.115, 0.03, 0.16)
        note('horn', 64, 0.09, 0.19, 0.15)
        break
      case 'waterfall':
        sweep(760, 2120, 1.86, 0.156, 0.84)
        break
      case 'finish':
        ripple([72, 76, 79], 'ep', 0.14, 0.065, 0.45)
        break
      case 'corner':
        sweep(420, 2100, 0.36, 0.17)
        ripple([67, 74], 'marimba', 0.15, 0.06, 0.26)
        break
      case 'stunt':
        sweep(500, 3200, 0.42, 0.2)
        ripple([67, 72, 76, 79, 84], 'marimba', 0.15, 0.045, 0.3)
        note('chime', 88, 0.1, 0.24, 0.5, side)
        break
      case 'skid':
        note('chirp', 70 + color, 0.17, 0, 0.3, side, -4)
        note('chirp', 66 + color, 0.13, 0.09, 0.34, side, -6)
        sweep(1900, 620, 0.42, 0.17, 0.03)
        break
      case 'ring':
        ripple([72, 79, 84], 'chime', 0.12, 0.04, 0.42)
        break
      case 'honk':
        duck(ctx)
        for (const m of [55, 59, 62]) note('horn', m, 0.15, 0, 0.42)
        sweep(260, 1500, 0.4, 0.26, 0.02)
        break
      case 'launch':
        sweep(500, 3000, 0.3, 0.24, 0.02)
        note('drop', 58 + color, 0.17, 0, 0.2, side, 12)
        note('rubber', 50, 0.13, 0, 0.12)
        break
      case 'win':
        note('stands', 0, 0.12, 0, 1.62, -0.51)
        note('stands', 0, 0.108, 0.032, 1.6, 0.51, -1.1)
        ripple([60, 64, 67, 72], 'horn', 0.17, 0.092, 0.6)
        ripple([36, 43, 48], 'bass', 0.2, 0.184, 0.42)
        for (const m of [55, 60, 64, 69]) note('ep', m, 0.103, 0.552, 0.91)
        note('kick', 0, 0.23, 0.552, 0.32)
        note('hat', 0, 0.093, 0.552, 0.3)
        ripple([72, 76, 79, 84], 'chime', 0.111, 0.111, 0.75)
        break
    }
  }

  function stop() {
    if (!buses.delete(ctx)) return
    main.disconnect()
    for (const src of voices) src.stop()
    voices.clear()
    window.removeEventListener('blur', stop)
    document.removeEventListener('visibilitychange', visibility)
  }
  function visibility() {
    if (document.hidden) stop()
  }
  window.addEventListener('blur', stop)
  document.addEventListener('visibilitychange', visibility)
  return { trigger, stop }
}

export function cue(
  ctx: AudioContext,
  name: Cue,
  seat = -1,
  arena = false,
  force = 1,
  offset = 0,
) {
  if (document.hidden || ctx.state === 'closed') return
  let bus = buses.get(ctx)
  if (!bus) buses.set(ctx, (bus = effects(ctx)))
  bus.trigger(
    name,
    seat,
    arena ||
      name === 'Bubble' ||
      name === 'Shield' ||
      name === 'Ribbon' ||
      name === 'pop',
    force,
    offset,
  )
}
export function stopEffects(ctx: AudioContext) {
  buses.get(ctx)?.stop()
}
