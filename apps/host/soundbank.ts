// Original miniature instrument bank. Render once per context and share between
// the transport and one-shots. No network or clock shared with the simulation.
type Patch = [
  pitch: number,
  duration: number,
  attack: number,
  decay: number,
  wave: (phase: number, t: number, white: number, soft: number) => number,
]
const { sin, exp, PI } = Math
const tau = 2 * PI
/** A plucked string. High partials are quieter and die sooner. */
function string(
  p: number,
  t: number,
  dull: number,
  damp: number,
  partials = 7,
) {
  let y = 0
  for (let k = 1; k <= partials; k++)
    y += (sin(k * p) * exp(-damp * (k - 1) * t)) / k ** dull
  return y
}
/** A saw wave made of a few partials, so that it never folds over. */
function saw(p: number, partials = 7) {
  let y = 0
  for (let k = 1; k <= partials; k++) y += sin(k * p) / k
  return y
}
const bank = {
  // A felted electric piano, a short picked string, and a split-coil bass.
  ep: [
    60,
    1.45,
    0.006,
    2.5,
    (p, t) =>
      0.62 * sin(p + 0.86 * exp(-12 * t) * sin(2.001 * p)) +
      0.22 * sin(p * 0.996) +
      0.13 * sin(2 * p) * exp(-6 * t),
  ],
  funk: [
    62,
    0.6,
    0.003,
    7,
    (p, t, n) =>
      0.54 * sin(p) +
      0.26 * sin(p * 2.002) +
      (0.2 * sin(3.007 * p) + 0.09 * sin(5 * p) + 0.16 * n * exp(-190 * t)) *
        exp(-10 * t),
  ],
  bass: [
    40,
    0.95,
    0.003,
    2.8,
    (p, t) =>
      0.58 * sin(p + 0.58 * (1 - exp(-58 * t))) +
      0.3 * sin(2 * p) +
      0.2 * sin(p * 3.001) * exp(-7 * t) +
      0.16 * sin(p * 5) * exp(-25 * t),
  ],
  // Mellow brass and wide detuned fifth-free pad.
  horn: [
    69,
    1.3,
    0.031,
    1.9,
    (p, t) =>
      0.43 * sin(p) +
      0.35 * sin(p * 1.005) +
      0.21 * sin(2 * p) +
      0.13 * sin(p * 2.992) * exp(-3 * t) +
      0.08 * sin(4 * p) * exp(-5 * t),
  ],
  pad: [
    59,
    2.15,
    0.155,
    1.14,
    (p, t) =>
      0.3 * sin(0.996 * p) +
      0.26 * sin(1.004 * p) +
      0.25 * sin(p) +
      0.094 * sin(2.002 * p + 0.21 * sin(20 * t)) +
      0.08 * sin(3 * p),
  ],
  // Gentle vibrato is delayed until after the attack.
  flute: [
    69,
    1.2,
    0.03,
    1.67,
    (p, t, _, n) => {
      const x = p + 0.078 * sin(30.4 * t) * Math.min(1, t * 4)
      return (
        0.73 * sin(x) +
        0.13 * sin(2 * x) +
        0.068 * sin(3 * x) +
        0.15 * n * exp(-8 * t)
      )
    },
  ],
  chime: [
    74,
    1.28,
    0.004,
    4.2,
    (p, t) =>
      0.61 * sin(p) +
      0.21 * sin(p * 2.009) +
      0.14 * sin(p * 3.094) * exp(-4 * t),
  ],
  marimba: [
    67,
    0.93,
    0.004,
    5.34,
    (p, t) =>
      0.74 * sin(p) +
      0.19 * sin(4.012 * p) * exp(-23 * t) +
      0.12 * sin(2 * p) * exp(-8 * t),
  ],
  lead: [
    67,
    1.15,
    0.009,
    2.9,
    (p, t) =>
      0.52 * sin(p + 0.25 * sin(2 * p) * exp(-7 * t)) +
      0.25 * sin(0.997 * p) +
      0.15 * sin(2.01 * p) +
      0.1 * sin(3 * p) * exp(-3 * t),
  ],
  kick: [
    0,
    0.45,
    0.0018,
    12.1,
    (_, t, n) => {
      const p = tau * (53 * t + 2.6 * (1 - exp(-43 * t)))
      return (
        0.77 * sin(p) +
        0.25 * sin(2 * p) * exp(-16 * t) +
        0.2 * n * exp(-250 * t)
      )
    },
  ],
  snare: [
    0,
    0.34,
    0.0012,
    17,
    (_, t, n, s) =>
      0.35 * sin(tau * (177 * t + 0.38 * (1 - exp(-58 * t)))) * exp(-9 * t) +
      0.59 * (n - 0.65 * s) * (0.79 + 0.21 * sin(660 * t)) +
      0.39 * s,
  ],
  rim: [
    0,
    0.13,
    0.0009,
    42,
    (_, t, n) =>
      0.34 * sin(tau * 820 * t) + 0.34 * sin(tau * 1390 * t) + 0.28 * n,
  ],
  shaker: [
    0,
    0.18,
    0.004,
    30,
    (_, t, n, s) => 0.64 * (n - s) * (0.72 + 0.28 * sin(390 * t)),
  ],
  hat: [
    0,
    0.45,
    0.0015,
    13,
    (_, t, n, s) =>
      0.48 * (n - s) + 0.13 * sin(tau * 4912 * t) + 0.08 * sin(tau * 3719 * t),
  ],
  tom: [
    43,
    0.46,
    0.003,
    9,
    (p, t, n) =>
      0.8 * sin(p + 0.95 * (1 - exp(-60 * t))) + 0.22 * n * exp(-35 * t),
  ],
  // The bands of the Grand Prix courses. Orange country: banjo and fiddle.
  banjo: [
    64,
    0.55,
    0.0015,
    8,
    (p, t, n) => 0.34 * string(p, t, 0.55, 2.6) + 0.3 * n * exp(-240 * t),
  ],
  fiddle: [
    69,
    1.3,
    0.05,
    0.7,
    (p, t, _, s) => {
      const x = p + 0.13 * sin(35 * t) * Math.min(1, t * 5)
      return 0.4 * saw(x, 8) + 0.16 * sin(2 * x) + 0.05 * s
    },
  ],
  sleigh: [
    0,
    0.22,
    0.004,
    19,
    (_, t, n) =>
      (0.55 + 0.45 * n) *
      (0.4 * sin(tau * 5230 * t) +
        0.34 * sin(tau * 6170 * t) +
        0.3 * sin(tau * 7410 * t) +
        0.2 * sin(tau * 8930 * t)),
  ],
  // Japantown: a koto whose string starts a little sharp, two drums.
  koto: [
    67,
    1.5,
    0.0015,
    3.1,
    (p, t, n) =>
      0.62 * string(p + 0.8 * (1 - exp(-24 * t)), t, 0.85, 1.9, 8) +
      0.2 * n * exp(-180 * t),
  ],
  taiko: [
    0,
    0.95,
    0.002,
    5.2,
    (_, t, n, s) => {
      const p = tau * (58 * t + 1.7 * (1 - exp(-24 * t)))
      return (
        0.78 * sin(p) +
        0.26 * sin(1.59 * p) * exp(-9 * t) +
        0.5 * s * exp(-60 * t) +
        0.16 * n * exp(-150 * t)
      )
    },
  ],
  shime: [
    0,
    0.2,
    0.001,
    24,
    (_, t, n) =>
      0.55 * sin(tau * (468 * t + 0.5 * (1 - exp(-70 * t)))) +
      0.24 * sin(tau * 911 * t) +
      0.4 * n * exp(-80 * t),
  ],
  // Long Beach: a guitar through a trembling amplifier, a pier organ.
  twang: [
    64,
    1.3,
    0.002,
    2.3,
    (p, t, n) =>
      Math.tanh(1.5 * string(p, t, 0.8, 1.1, 8)) *
        (0.58 + 0.16 * sin(tau * 7.4 * t)) +
      0.16 * n * exp(-200 * t),
  ],
  organ: [
    67,
    1.4,
    0.007,
    0.25,
    (p, t) => {
      const x = p + 0.07 * sin(tau * 6.4 * t)
      return (
        0.36 * sin(x) +
        0.27 * sin(2 * x) +
        0.17 * sin(3 * x) +
        0.15 * sin(4 * x) +
        0.07 * sin(6 * x)
      )
    },
  ],
  // El Segundo: a wide lead, a short pulse and a bass that shuts its filter.
  jet: [
    67,
    1.4,
    0.012,
    0.75,
    (p, t) =>
      0.36 * saw(p, 7) +
      0.29 * saw(p * 0.9945, 6) +
      0.29 * saw(p * 1.0056, 6) +
      0.16 * sin(0.5 * p) * exp(-3 * t),
  ],
  pulse: [
    67,
    0.4,
    0.002,
    9,
    (p, t) =>
      0.7 * sin(p) +
      (0.4 * sin(3 * p) + 0.17 * sin(5 * p) + 0.1 * sin(7 * p)) * exp(-9 * t),
  ],
  deep: [
    40,
    0.8,
    0.003,
    2.4,
    (p, t) => 0.32 * string(p, t, 0.8, 4.4, 9) + 0.42 * sin(p),
  ],
  // Murrieta: a marching band.
  brass: [
    65,
    1.3,
    0.018,
    1,
    (p, t) => {
      const open = 0.35 + 0.65 * (1 - exp(-34 * t))
      let y = 0
      for (let k = 1; k <= 8; k++)
        y +=
          (sin(k * p) + 0.6 * sin(k * p * 1.0035)) *
          exp(-0.32 * (k - 1)) *
          open ** (k - 1)
      return 0.32 * y
    },
  ],
  bell: [
    84,
    1.3,
    0.001,
    4.4,
    (p, t) =>
      0.62 * sin(p) +
      0.24 * sin(2.757 * p) * exp(-7 * t) +
      0.12 * sin(5.404 * p) * exp(-16 * t),
  ],
  march: [
    0,
    0.2,
    0.0008,
    23,
    (_, t, n, s) =>
      0.24 * sin(tau * 331 * t) * exp(-26 * t) + 0.68 * (n - 0.5 * s),
  ],
  crash: [
    0,
    1.7,
    0.002,
    2.7,
    (_, t, n, s) =>
      0.52 * (n - s) +
      0.08 * sin(tau * 3127 * t) +
      0.07 * sin(tau * 4411 * t) +
      0.06 * sin(tau * 5903 * t),
  ],
  clap: [
    0,
    0.3,
    0.001,
    16,
    (_, t, n, s) =>
      (n - 0.7 * s) *
      (t < 0.028 ? 0.25 + 0.75 * exp(-170 * (t % 0.0095)) : exp(-14 * t)),
  ],
  // The chassis clunk has a rubbery pitch drop, a snappy first contact
  // and a short, slightly inharmonic second resonance.
  rubber: [
    48,
    0.28,
    0.001,
    14,
    (p, t, n, s) => {
      const body = p + 2.6 * (1 - exp(-88 * t))
      return (
        0.59 * sin(body) +
        0.21 * sin(2.41 * body) * exp(-19 * t) +
        0.28 * s +
        0.52 * n * exp(-173 * t)
      )
    },
  ],
  // Friction rises and falls as a tyre briefly loses traction. Keep it
  // below the register of the bright pickup chimes.
  chirp: [
    77,
    0.21,
    0.009,
    10,
    (p, t, n, s) => {
      const squeak =
        p * (1.2 - t * 1.44) + 0.72 * sin(198 * t) + 0.16 * sin(439 * t)
      return (
        0.32 * sin(squeak) + 0.16 * sin(squeak * 1.036) + 0.19 * n + 0.28 * s
      )
    },
  ],
  drop: [
    64,
    0.22,
    0.002,
    15,
    (p, t, n) => {
      const bend = p * (0.8 + 4.61 * t)
      return (
        0.73 * sin(bend) +
        0.16 * sin(2 * bend) * exp(-29 * t) +
        0.2 * n * exp(-112 * t)
      )
    },
  ],
  ping: [
    76,
    0.69,
    0.002,
    6.8,
    (p, t, n) => {
      return (
        0.51 * sin(p) +
        0.18 * sin(p * 1.012) +
        0.19 * sin(2.53 * p) * exp(-14 * t) +
        0.13 * sin(3.51 * p) * exp(-21 * t) +
        0.16 * n * exp(-89 * t)
      )
    },
  ],
  // Far stands. Filter white noise through two crowd formants, adding
  // individually timed clap transients in front of the swell.
  stands: [0, 1.62, 0.18, 0.6, (_p, _t, _n, s) => s],
  // Soft vinyl air for filtered sweeps and skids.
  air: [0, 1.9, 0.003, 0.32, (_p, _t, n, s) => 0.16 * n + 0.84 * s],
} satisfies Record<string, Patch>

export type Voice = keyof typeof bank
type Sample = { buffer: AudioBuffer; root: number }
const cache = new WeakMap<BaseAudioContext, Map<Voice, Sample>>()
export function sample(ctx: BaseAudioContext, name: Voice) {
  let samples = cache.get(ctx)
  if (!samples) cache.set(ctx, (samples = new Map()))
  const existing = samples.get(name)
  if (existing) return existing
  const [root, duration, attack, decay, wave] = bank[name] as Patch
  const rate = 24000
  const buffer = ctx.createBuffer(1, Math.ceil(rate * duration), rate)
  const out = buffer.getChannelData(0)
  const omega = tau * 440 * 2 ** ((root - 69) / 12)
  let state = 91,
    soft = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const white = state / 2147483648 - 1
    soft += 0.3 * (white - soft)
    out[i] =
      wave(omega * t, t, white, soft) *
      Math.min(1, t / attack, (duration - t) / 0.03) *
      exp(-t * decay)
  }
  if (name === 'stands') {
    let low = 0,
      mid = 0,
      high = 0,
      tone = 0,
      clap = 0
    for (let i = 0; i < out.length; i++) {
      const t = i / rate
      const x = out[i]
      // Two damped resonators at approximately 570 and 1,300 Hz.
      const a = 1.95 * low - 0.973 * mid + x * 0.012
      const b = 1.815 * high - 0.925 * tone + x * 0.032
      mid = low
      low = a
      tone = high
      high = b
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      clap = state < 11e6 ? 0.91 : clap * 0.995
      out[i] = (a + b + clap * x) * Math.min(1, (duration - t) / 0.36)
    }
  }
  const result = { buffer, root }
  samples.set(name, result)
  return result
}

const primed = new WeakSet<BaseAudioContext>()
export function warmAudio(ctx: AudioContext) {
  if (primed.has(ctx)) return
  primed.add(ctx)
  const keys = Object.keys(bank) as Voice[]
  // Yield between patches so the gesture that opens the garage stays snappy.
  function prepare() {
    if (ctx.state === 'closed') return
    sample(ctx, keys.pop()!)
    if (keys.length) window.setTimeout(prepare, 10)
  }
  window.setTimeout(prepare, 0)
}

// SFX and music have separate master buses. Duck the backing track just
// enough for a pickup, without fighting other players' simultaneous cues.
const ducks = new WeakMap<BaseAudioContext, GainNode>()
export function backing(ctx: BaseAudioContext) {
  let gain = ducks.get(ctx)
  if (!gain) {
    gain = ctx.createGain()
    gain.connect(ctx.destination)
    ducks.set(ctx, gain)
  }
  return gain
}
export function duck(ctx: BaseAudioContext) {
  const gain = ducks.get(ctx)?.gain
  if (!gain) return
  const now = ctx.currentTime
  gain.cancelScheduledValues(now)
  gain.setTargetAtTime(0.7, now, 0.018)
  gain.setTargetAtTime(1, now + 0.09, 0.094)
}
