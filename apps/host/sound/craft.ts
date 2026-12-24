import { type Moving, moving, semitones, type Tape, TAU } from './dsp'
import { band, type Note, struck, type Voice } from './instruments'

// Gestures that many sounds share.

const { sin, exp, min, max, abs } = Math

/** Something heavy meets something else. */
export function thump(
  t: Tape,
  o: { at?: number; hz?: number; amp?: number; fall?: number; pan?: number },
) {
  const { at = 0, hz = 60, amp = 1, fall = 0.12, pan } = o
  t.tone({
    at,
    pan,
    hz: (s) => hz * (1 + 1.7 * exp(-s * 34)),
    len: fall * 6,
    amp,
    decay: fall,
  })
  t.noise({
    at,
    pan,
    len: 0.05,
    hz: hz * 9,
    amp: amp * 0.55,
    decay: 0.012,
  })
}

/** Air that rushes past. Loudest in the middle. */
export function whoosh(
  t: Tape,
  o: {
    at?: number
    len: number
    from: number
    to: number
    amp?: number
    pan?: number | [from: number, to: number]
    /** Where the peak is, 0 to 1. */
    peak?: number
    q?: number
  },
) {
  const { at, len, from, to, amp = 1, peak = 0.35, q = 1.1 } = o
  const { pan } = o
  const move = Array.isArray(pan)
    ? (s: number) => pan[0] + ((pan[1] - pan[0]) * s) / len
    : pan
  const swell = (s: number) => {
    const u = s / len
    return amp * (u < peak ? (u / peak) ** 1.6 : ((1 - u) / (1 - peak)) ** 1.7)
  }
  t.noise({ at, len, hz: [from, to], q, amp: swell, pan: move })
  t.noise({
    at,
    len,
    hz: [from * 2.6, to * 2.6],
    q: 0.7,
    amp: (s) => 0.35 * swell(s),
    pan: move,
  })
}

/** Little bells, thrown like glitter. All on a major pentatonic scale. */
export function glitter(
  t: Tape,
  o: {
    at?: number
    len: number
    n: number
    /** MIDI note where they start and how many steps they climb. */
    from: number
    rise: number
    amp?: number
    /** Lower is a softer instrument. */
    glass?: boolean
  },
) {
  const { at = 0, len, n, from, rise, amp = 1 } = o
  for (let i = 0; i < n; i++) {
    const u = i / n
    const step = Math.round(rise * u + t.roll.side() * 0.8)
    t.ring({
      at: at + len * (u + 0.4 * (t.roll() / n)),
      hz: 440 * semitones(from + scale(step) - 69),
      modes: o.glass ? struck.glass : struck.glock,
      amp: amp * 0.4 * (0.6 + 0.4 * t.roll()),
      len: 0.7,
      pan: t.roll.side() * 0.8,
    })
  }
}
/** Steps of a major pentatonic scale, as semitones over its first note. */
export const scale = (step: number) =>
  12 * Math.floor(step / 5) + [0, 2, 4, 7, 9][((step % 5) + 5) % 5]

/** Bits that fly off and rattle down. */
export function debris(
  t: Tape,
  o: {
    at?: number
    len: number
    n: number
    hz: [low: number, high: number]
    amp?: number
    kind?: keyof typeof struck
  },
) {
  const { at = 0, len, n, hz, amp = 1, kind = 'wood' } = o
  for (let i = 0; i < n; i++) {
    const u = t.roll() ** 1.8
    t.ring({
      at: at + u * len,
      hz: hz[0] * (hz[1] / hz[0]) ** t.roll(),
      modes: struck[kind],
      amp: amp * (1 - 0.8 * u) * (0.25 + 0.75 * t.roll()),
      len: 0.3,
      pan: t.roll.side() * 0.9,
    })
  }
}

/** A bubble of air under water sings a note that climbs. */
export function bubble(t: Tape, at: number, hz: number, amp = 1, pan = 0) {
  const len = min(0.16, 40 / hz + 0.03)
  t.tone({
    at,
    len,
    pan,
    hz: (s) => hz * (1 + (0.9 * s) / len),
    amp,
    decay: len * 0.38,
    attack: 0.003,
  })
}
export function bubbles(
  t: Tape,
  o: {
    at?: number
    len: number
    n: number
    hz: [number, number]
    amp?: number
  },
) {
  for (let i = 0; i < o.n; i++)
    bubble(
      t,
      (o.at ?? 0) + t.roll() ** 1.4 * o.len,
      o.hz[0] * (o.hz[1] / o.hz[0]) ** t.roll(),
      (o.amp ?? 1) * (0.3 + 0.7 * t.roll()),
      t.roll.side() * 0.8,
    )
}

/** Something drops into water. Size 1 is a kart. */
export function splash(
  t: Tape,
  o: { at?: number; size: number; amp?: number; pan?: number },
) {
  const { at = 0, size, amp = 1, pan } = o
  thump(t, { at, hz: 70 / size, amp: 0.7 * amp, fall: 0.09 * size, pan })
  t.noise({
    at,
    pan,
    len: 0.7 * size,
    hz: [1300, 3400],
    q: 0.5,
    amp: 0.9 * amp,
    attack: 0.006,
    decay: 0.13 * size,
  })
  t.noise({
    at: at + 0.05 * size,
    len: 0.9 * size,
    hz: 5200,
    q: 0.7,
    amp: 0.45 * amp,
    attack: 0.08 * size,
    decay: 0.2 * size,
    pan,
  })
  bubbles(t, {
    at: at + 0.06,
    len: 0.55 * size,
    n: Math.round(16 * size),
    hz: [420 / size, 2100],
    amp: 0.32 * amp,
  })
}

/** A squeal of rubber: the tyre sticks and slips many hundred times a second. */
export function squeal(
  t: Tape,
  o: { at?: number; len: number; hz: Moving; amp?: number; pan?: number },
) {
  const { at, len, amp = 1, pan } = o
  const hz = moving(o.hz, len)
  let wander = 0
  let p = 0
  let k = 0
  t.layer(
    { at, len, amp: amp * 0.5, pan, attack: 0.03, release: 0.08 },
    (s, i) => {
      if ((i & 63) === 0) wander += 0.16 * (t.roll.side() - wander)
      const f = hz(s) * (1 + 0.09 * wander)
      p += f / t.rate
      k += (f * 1.31) / t.rate
      const slip = 0.55 + 0.45 * abs(sin(TAU * 23 * s + 3 * wander))
      return (
        slip *
        (sin(TAU * p + 0.9 * sin(TAU * p)) +
          0.45 * sin(TAU * k + 1.2 * sin(TAU * 2 * p)) +
          0.35 * t.roll.side())
      )
    },
  )
}

/** Electricity that jumps. */
export function zap(
  t: Tape,
  o: { at?: number; len: number; from: number; to: number; amp?: number },
) {
  const { at = 0, len, from, to, amp = 1 } = o
  t.tone({
    at,
    len,
    hz: [from, to],
    wave: 'saw',
    fm: [0.503, (s) => 5 * (1 - s / len) + 1],
    amp: 0.35 * amp,
    pan: -0.3,
    release: 0.06,
  })
  t.tone({
    at,
    len,
    hz: [from * 1.498, to * 1.498],
    wave: 'square',
    fm: [2.01, 2.5],
    amp: 0.16 * amp,
    pan: 0.3,
    release: 0.06,
  })
  for (let s = 0; s < len; s += 0.018 + 0.03 * t.roll())
    t.noise({
      at: at + s,
      len: 0.012,
      hz: t.roll.of(2500, 7500),
      q: 1.5,
      amp: 0.6 * amp * t.roll(),
      decay: 0.004,
      pan: t.roll.side(),
    })
}

/** Many throats at once. Nobody starts together or sings the same note. */
export function people(
  t: Tape,
  o: {
    at?: number
    len: number
    n: number
    /** Pitch over the length, as a factor on each person's own voice. */
    tune: Moving
    say: string
    when?: number[]
    amp?: number
    /** Share of children. */
    kids?: number
    /** Seconds over which people join in. */
    late?: number
    rough?: number
    breath?: number
  },
) {
  const { at = 0, len, n, late = 0.15, kids = 0.4 } = o
  const { roll } = t
  const tune = moving(o.tune, len)
  for (let i = 0; i < n; i++) {
    const kid = roll() < kids
    const own = kid
      ? roll.of(290, 470)
      : roll() < 0.5
        ? roll.of(120, 190)
        : roll.of(210, 310)
    const start = roll() ** 2 * late
    const far = roll()
    t.voice({
      at: at + start,
      len: (len - start) * roll.of(0.75, 1),
      hz: (s) => own * tune(s),
      say: o.say,
      when: o.when,
      head: kid ? roll.of(1.2, 1.4) : roll.of(0.95, 1.18),
      amp: ((o.amp ?? 1) * (1 - 0.7 * far)) / Math.sqrt(n / 3),
      breath: o.breath ?? 0.25,
      rough: o.rough ?? 0.25,
      vibrato: [roll.of(4, 6.5), 0.25],
      attack: roll.of(0.04, 0.12),
      release: roll.of(0.15, 0.35),
      pan: roll.side(),
    })
  }
}

/** Hands, for as long as they like it. */
export function applause(
  t: Tape,
  o: { at?: number; len: number; n: number; amp?: number; swell?: number },
) {
  const { at = 0, len, n, amp = 1, swell = 0.3 } = o
  for (let i = 0; i < n; i++) {
    const beat = t.roll.of(0.13, 0.2)
    const hz = t.roll.of(900, 2300)
    const far = t.roll.of(0.15, 1)
    const pan = t.roll.side()
    for (
      let s = t.roll() * swell + beat * t.roll();
      s < len;
      s += beat * t.roll.of(0.9, 1.1)
    )
      t.noise({
        at: at + s,
        len: 0.03,
        hz: hz * t.roll.of(0.9, 1.1),
        q: 1.6,
        amp:
          (amp * far * min(1, s / swell) * min(1, (len - s) / (len * 0.4))) /
          Math.sqrt(n / 6),
        decay: 0.007,
        pan,
      })
  }
}

const joins = new Set<Voice>(
  // prettier-ignore
  ['section', 'trumpet', 'mariachi', 'horns', 'trombone', 'clarinet', 'super'],
)
/** A player from the band joins in. */
export function note(
  t: Tape,
  voice: Voice,
  midi: number,
  o: Partial<Note> = {},
) {
  // Only who blows, bows or sings can come in later on somebody else's tape.
  if (o.at && !joins.has(voice)) return void solo(t, voice, midi, o)
  band[voice].play(t, { len: 0.4, ...o, hz: 440 * semitones(midi - 69) })
}
/**
 * One take of an instrument, played on a tape of its own. Instruments that shape
 * the whole tape need this, so that they leave the rest of a sound alone.
 */
export function solo(
  t: Tape,
  voice: Voice,
  midi: number,
  o: { at?: number; len?: number; amp?: number; pan?: number } = {},
) {
  const { at = 0, len = 0.4, amp = 1, pan = 0 } = o
  const patch = band[voice] as {
    seconds: number
    stereo?: boolean
    rate?: number
    play: (t: Tape, n: Note) => void
  }
  const own = t.fresh(
    min(patch.seconds, max(len, 0.05)),
    patch.stereo,
    patch.rate,
  )
  patch.play(own, {
    hz: midi ? 440 * semitones(midi - 69) : 0,
    len: own.seconds,
  })
  own.fade(0, min(0.05, len * 0.3))
  t.add(own, at, amp, pan)
}
