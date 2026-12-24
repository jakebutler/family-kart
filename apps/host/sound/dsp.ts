// The workshop where every sound is made: plain arithmetic on arrays, without
// the Web Audio API. It runs in a worker, in the page and in tests alike.

export const TAU = Math.PI * 2
/** Samples per second of most sounds. Dull or long ones use less. */
export const RATE = 44100

const { sin, cos, tan, exp, abs, min, max, PI, tanh } = Math

/** Random numbers that come out the same each time. */
export function dice(seed: number) {
  let s = (Math.imul(seed, 2654435761) ^ 0x5bd1e995) >>> 0
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return Object.assign(next, {
    /** Between -1 and 1. */
    side: () => next() * 2 - 1,
    /** Between two values. */
    of: (a: number, b: number) => a + (b - a) * next(),
  })
}
export type Dice = ReturnType<typeof dice>

/** A value that may move: fixed, sliding from one to another, or a curve. */
export type Moving = number | readonly [from: number, to: number] | Curve
export type Curve = (t: number) => number

/** Slides keep their proportion, as pitch does, so both ends are above 0. */
export function moving(v: Moving, length: number): Curve {
  if (typeof v === 'function') return v
  if (typeof v === 'number') return () => v
  const [a, b] = v
  const k = Math.log(b / a) / length
  return (t) => a * exp(k * min(t, length))
}

/** Straight lines through points in time. */
export function line(...points: [t: number, value: number][]): Curve {
  return (t) => {
    if (t <= points[0][0]) return points[0][1]
    for (let i = 1; i < points.length; i++) {
      const [t1, v1] = points[i]
      if (t > t1) continue
      const [t0, v0] = points[i - 1]
      return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0 || 1)
    }
    return points[points.length - 1][1]
  }
}

export const semitones = (n: number) => 2 ** (n / 12)
export const hzOf = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

type Envelope = {
  /** When it starts and how long it lasts, in seconds. */
  at?: number
  len?: number
  /** Loudness, as a number or a curve over the length. */
  amp?: number | Curve
  /** Seconds to rise. */
  attack?: number
  /** Seconds in which it falls to about a third. Left out, it stays. */
  decay?: number
  /** Seconds to fade at the end. */
  release?: number
  /** -1 left to 1 right. */
  pan?: number | Curve
}
export type Wave = 'sine' | 'triangle' | 'saw' | 'square' | 'pulse' | 'soft'

/** Takes the corners off a jump, so that bright waves do not fold over. */
function blep(p: number, step: number) {
  if (p < step) {
    const x = p / step
    return x + x - x * x - 1
  }
  if (p > 1 - step) {
    const x = (p - 1) / step
    return x * x + x + x + 1
  }
  return 0
}

function wave(kind: Wave, p: number, step: number, width: number) {
  switch (kind) {
    case 'sine':
      return sin(TAU * p)
    case 'triangle':
      return 1 - 4 * abs(((p + 0.25) % 1) - 0.5)
    case 'saw':
      return 2 * p - 1 - blep(p, step)
    case 'square':
    case 'pulse': {
      const w = kind === 'square' ? 0.5 : width
      return (
        (p < w ? 1 : -1) +
        blep(p, step) -
        blep((p + 1 - w) % 1, step) -
        2 * w +
        1
      )
    }
    // Three partials: warm, never harsh.
    case 'soft':
      return (
        0.8 * sin(TAU * p) + 0.26 * sin(2 * TAU * p) + 0.12 * sin(3 * TAU * p)
      )
  }
}

/** A filter that may move while it works. */
export class Filter {
  private a = 0
  private b = 0
  private g = 0
  private k = 1
  private h = 0
  low = 0
  band = 0
  high = 0
  private rate: number
  constructor(rate: number, hz: number, q = 0.7) {
    this.rate = rate
    this.set(hz, q)
  }
  set(hz: number, q = 0.7) {
    this.g = tan((PI * min(max(hz, 8), this.rate * 0.46)) / this.rate)
    this.k = 1 / q
    this.h = 1 / (1 + this.g * (this.g + this.k))
  }
  run(x: number) {
    this.high = (x - (this.g + this.k) * this.a - this.b) * this.h
    this.band = this.g * this.high + this.a
    this.a = this.g * this.high + this.band
    this.low = this.g * this.band + this.b
    this.b = this.g * this.band + this.low
    // Tiny values cost some processors a hundred times more.
    if (abs(this.a) < 1e-18) this.a = 0
    return this
  }
}

type Hump = readonly [hz: number, level: number, width: number]
/** Vowels as four humps in the spectrum: where, how loud and how wide. */
const VOWELS = {
  a: [
    [800, 1, 90],
    [1200, 0.6, 110],
    [2600, 0.25, 160],
    [3500, 0.12, 200],
  ],
  o: [
    [460, 1, 70],
    [820, 0.5, 80],
    [2550, 0.09, 140],
    [3300, 0.05, 180],
  ],
  u: [
    [330, 1, 60],
    [720, 0.3, 80],
    [2350, 0.05, 140],
    [3200, 0.03, 180],
  ],
  e: [
    [480, 1, 70],
    [1900, 0.4, 110],
    [2600, 0.26, 150],
    [3500, 0.13, 200],
  ],
  i: [
    [310, 1, 60],
    [2250, 0.35, 110],
    [2950, 0.28, 150],
    [3600, 0.14, 200],
  ],
  // A closed mouth: hums and the end of "goal".
  m: [
    [260, 1, 60],
    [1050, 0.08, 120],
    [2200, 0.05, 160],
    [3000, 0.02, 200],
  ],
  l: [
    [370, 1, 70],
    [1150, 0.16, 110],
    [2700, 0.12, 160],
    [3400, 0.05, 200],
  ],
} satisfies Record<string, Hump[]>
export type Vowel = keyof typeof VOWELS

/** Equal power on both sides. */
const panned = (p: number, side: 0 | 1) => {
  const a = ((1 + min(1, max(-1, p))) * PI) / 4
  return (side ? sin(a) : cos(a)) * Math.SQRT2
}

/** A sound in the making. Every method lays one more layer on it. */
export class Tape {
  left: Float32Array
  right: Float32Array
  roll: Dice
  readonly seconds: number
  readonly stereo: boolean
  readonly rate: number
  constructor(seconds: number, stereo = false, rate = RATE, seed = 1) {
    this.seconds = seconds
    this.stereo = stereo
    this.rate = rate
    const n = Math.ceil(seconds * rate)
    this.left = new Float32Array(n)
    this.right = stereo ? new Float32Array(n) : this.left
    this.roll = dice(seed)
  }
  get channels() {
    return this.stereo ? [this.left, this.right] : [this.left]
  }

  /** Runs `make` over the length of a layer and adds it with its envelope. */
  layer(e: Envelope, make: (t: number, i: number) => number) {
    const at = e.at ?? 0
    const start = Math.round(at * this.rate)
    const len = min(e.len ?? this.seconds - at, this.seconds - at)
    const n = min(Math.floor(len * this.rate), this.left.length - start)
    const attack = max(e.attack ?? 0.002, 1e-4)
    const release = max(e.release ?? min(0.012, len * 0.3), 1e-4)
    const amp = e.amp ?? 1
    const pan = e.pan ?? 0
    const fall = e.decay ? exp(-1 / (e.decay * this.rate)) : 1
    const { left, right, stereo, rate } = this
    let level = 1
    let gl = typeof pan === 'number' ? panned(pan, 0) : 1
    let gr = typeof pan === 'number' ? panned(pan, 1) : 1
    let swell = typeof amp === 'number' ? amp : 0
    for (let i = 0; i < n; i++) {
      const t = i / rate
      if ((i & 31) === 0) {
        if (typeof amp !== 'number') swell = amp(t)
        if (typeof pan !== 'number') {
          gl = panned(pan(t), 0)
          gr = panned(pan(t), 1)
        }
      }
      let g = swell * level
      if (t < attack) g *= t / attack
      if (len - t < release) g *= (len - t) / release
      level *= fall
      const y = make(t, i) * g
      if (stereo) {
        left[start + i] += y * gl
        right[start + i] += y * gr
      } else left[start + i] += y
    }
    return this
  }

  /** One note or slide. `fm` bends it with another wave: ratio, then depth. */
  tone(
    o: Envelope & {
      hz: Moving
      wave?: Wave
      width?: number
      fm?: [ratio: number, depth: number | Curve]
      vibrato?: [hz: number, semitones: number, after?: number]
      phase?: number
    },
  ) {
    const len = o.len ?? this.seconds - (o.at ?? 0)
    const hz = moving(o.hz, len)
    const kind = o.wave ?? 'sine'
    let p = o.phase ?? 0
    let m = 0
    let step = 0
    return this.layer(o, (t, i) => {
      if ((i & 7) === 0) {
        let f = hz(t)
        if (o.vibrato) {
          const [rate, depth, after = 0] = o.vibrato
          if (t > after)
            f *= semitones(
              depth * sin(TAU * rate * t) * min(1, (t - after) * 5),
            )
        }
        step = f / this.rate
      }
      p += step
      let x = p
      if (o.fm) {
        const [ratio, depth] = o.fm
        m += step * ratio
        x +=
          ((typeof depth === 'number' ? depth : depth(t)) * sin(TAU * m)) / TAU
      }
      return wave(kind, x - Math.floor(x), step, o.width ?? 0.25)
    })
  }

  /**
   * Rushing air, sand, steam, skin on skin: noise through a filter. Equally loud
   * wherever the filter stands, so that a sweep does not swell by itself.
   */
  noise(
    o: Envelope & {
      hz: Moving
      q?: number
      pass?: 'band' | 'low' | 'high'
      /** 0 white, 1 darker, for a soft sound. */
      dark?: number
    },
  ) {
    const { roll, rate } = this
    const len = o.len ?? this.seconds - (o.at ?? 0)
    const hz = moving(o.hz, len)
    const q = o.q ?? 0.8
    const f = new Filter(rate, hz(0), q)
    const pass = o.pass ?? 'band'
    const dark = o.dark ?? 0
    const top = rate / 2
    let soft = 0
    let even = 1
    return this.layer(o, (t, i) => {
      if ((i & 15) === 0) {
        const at = min(hz(t), rate * 0.46)
        f.set(at, q)
        const share =
          pass === 'band'
            ? 1.57 * at * q
            : pass === 'low'
              ? 1.1 * at * max(1, q)
              : max(top - at, 1000)
        even = 0.52 / Math.sqrt(min(1, share / top))
      }
      const white = roll() * 2 - 1
      soft += 0.06 * (white - soft)
      return f.run(white * (1 - dark) + soft * 5 * dark)[pass] * even
    })
  }

  /** Something struck that rings: each mode has a ratio, a level and a fall. */
  ring(
    o: Envelope & {
      hz: number
      modes: readonly (readonly [ratio: number, level: number, fall: number])[]
      /** Seconds of soft contact. Longer is a softer stick. */
      soft?: number
    },
  ) {
    const { hz, modes, soft = 0.0004, ...e } = o
    const base = e.amp ?? 1
    for (const [ratio, level, fall] of modes) {
      const f = hz * ratio
      if (f > this.rate * 0.45) continue
      // A long, soft contact hardly wakes the high modes.
      const wake = 1 / (1 + (f * soft * 4) ** 2)
      const w = (TAU * f) / this.rate
      const c = 2 * cos(w)
      let y1 = 0
      let y2 = -sin(w)
      this.layer(
        {
          ...e,
          decay: fall,
          len: min(e.len ?? 9, fall * 7),
          attack: e.attack ?? soft,
          amp:
            typeof base === 'number'
              ? base * level * wake
              : (t) => base(t) * level * wake,
        },
        () => {
          const y = c * y1 - y2
          y2 = y1
          y1 = y
          return y
        },
      )
    }
    return this
  }

  /** A string that is plucked or picked, with its own memory. */
  pluck(
    o: Envelope & {
      hz: number
      /** 0 dark to 1 bright. */
      bright?: number
      /** Seconds that the note rings. */
      ring?: number
      /** Where along the string, 0 to 0.5. */
      where?: number
      /** Buzz against the neck, as a shamisen has. */
      buzz?: number
      /** Semitones that it starts too sharp. */
      twang?: number
    },
  ) {
    const { hz, bright = 0.6, ring = 1.2, where = 0.2, buzz = 0 } = o
    const { rate, roll } = this
    const period = rate / hz
    const size = 1 << Math.ceil(Math.log2(period + 8))
    const loop = new Float32Array(size)
    const g = 10 ** (-3 / (hz * ring))
    const damp = 0.5 + 0.49 * bright
    // The averaging filter keeps the wave for a part of a sample as well.
    const w0 = (TAU * hz) / rate
    const held = Math.atan2((1 - damp) * sin(w0), 1 - (1 - damp) * cos(w0)) / w0
    const wait = period - held
    const width = Math.floor(period)
    let soft = 0
    const burst = new Float32Array(width)
    for (let i = 0; i < width; i++) {
      soft += (0.25 + 0.75 * bright) * (roll.side() - soft)
      burst[i] = soft
    }
    const gap = max(1, Math.round(period * where))
    let last = 0
    let dc = 0
    let old = 0
    return this.layer({ attack: 0.0005, ...o }, (t, i) => {
      const len = o.twang ? wait * semitones(-o.twang * exp(-t * 22)) : wait
      const r = i - len + size
      const j = Math.floor(r)
      const f = r - j
      // Third order between the samples: it keeps the string in tune and bright.
      const a = loop[(j - 1) & (size - 1)]
      const b = loop[j & (size - 1)]
      const c = loop[(j + 1) & (size - 1)]
      const d = loop[(j + 2) & (size - 1)]
      const y =
        b +
        0.5 *
          f *
          (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
      last += damp * (y - last)
      let fed = last * g
      if (buzz) {
        const over = abs(fed) - 0.12
        if (over > 0) fed -= Math.sign(fed) * over * buzz * (0.4 + 0.6 * roll())
      }
      const pick =
        (i < width ? burst[i] : 0) -
        (i >= gap && i < gap + width ? burst[i - gap] : 0)
      const x = fed + pick * 0.7
      loop[i & (size - 1)] = x
      // No standing pressure in the sound.
      dc = x - old + 0.995 * dc
      old = x
      return dc
    })
  }

  /** A throat: people, cats, cows, birds. */
  voice(
    o: Envelope & {
      hz: Moving
      /** Vowels in turn, spread over the length or at given shares of it. */
      say: string
      when?: number[]
      /** Smaller heads have higher vowels. 1 is a man, 1.25 a child. */
      head?: number
      breath?: number
      vibrato?: [hz: number, semitones: number]
      rough?: number
    },
  ) {
    const len = o.len ?? this.seconds - (o.at ?? 0)
    const hz = moving(o.hz, len)
    const { roll, rate } = this
    const head = o.head ?? 1
    const breath = o.breath ?? 0.08
    const vowels = [...o.say].map((c) => VOWELS[c as Vowel])
    const last = vowels.length - 1
    const when = o.when ?? vowels.map((_, i) => (last ? i / last : 0))
    const filters = [0, 1, 2, 3].map(() => new Filter(rate, 800, 8))
    const loud = [1, 1, 1, 1]
    let p = roll()
    let step = 0
    let tilt = 0
    let wander = 0
    let kick = 1
    return this.layer({ attack: 0.03, release: 0.06, ...o }, (t, i) => {
      if ((i & 31) === 0) {
        const u = t / len
        let j = 0
        while (j < last && u > when[j + 1]) j++
        const a = vowels[j]
        const b = vowels[min(last, j + 1)]
        const span = (when[min(last, j + 1)] ?? 1) - when[j]
        const f = span > 0 ? min(1, max(0, (u - when[j]) / span)) : 0
        for (let n = 0; n < 4; n++) {
          const place = (a[n][0] + (b[n][0] - a[n][0]) * f) * head
          const width = (a[n][2] + (b[n][2] - a[n][2]) * f) * head
          filters[n].set(place, place / width)
          loud[n] = ((a[n][1] + (b[n][1] - a[n][1]) * f) * width) / place
        }
        wander += 0.12 * (roll.side() - wander)
        let now = hz(t) * semitones(wander * 0.5)
        if (o.vibrato)
          now *= semitones(o.vibrato[1] * sin(TAU * o.vibrato[0] * t))
        step = now / rate
      }
      p += step
      if (p >= 1) {
        p -= 1
        kick = 1 - (o.rough ?? 0.05) * roll()
      }
      const buzz = (2 * p - 1 - blep(p, step)) * kick
      tilt += 0.35 * (buzz - tilt)
      const x = tilt + roll.side() * breath * (0.4 + 0.6 * p)
      let y = 0
      for (let n = 0; n < 4; n++) y += filters[n].run(x).band * loud[n]
      return y * 6
    })
  }

  /** Runs over all that is on the tape so far. */
  shape(f: (x: number, t: number, i: number) => number) {
    for (const c of this.channels)
      for (let i = 0; i < c.length; i++) c[i] = f(c[i], i / this.rate, i)
    return this
  }
  /** Warmth and grit from an amplifier that is asked too much. */
  drive(amount: number) {
    const g = 1 / tanh(amount)
    return this.shape((x) => tanh(x * amount) * g)
  }
  filter(pass: 'low' | 'high' | 'band', hz: Moving, q = 0.7) {
    const at = moving(hz, this.seconds)
    for (const c of this.channels) {
      const f = new Filter(this.rate, at(0), q)
      for (let i = 0; i < c.length; i++) {
        if ((i & 15) === 0 && typeof hz !== 'number')
          f.set(at(i / this.rate), q)
        c[i] = f.run(c[i])[pass]
      }
    }
    return this
  }
  /** Lifts or lowers the surroundings of one frequency. */
  tilt(hz: number, q: number, gain: number) {
    return this.body([[hz, q, gain - 1]])
  }
  /** A box, tube or body that answers at a few pitches of its own. */
  body(
    peaks: readonly (readonly [hz: number, q: number, level: number])[],
    dry = 1,
  ) {
    for (const c of this.channels) {
      const fs = peaks.map(([hz, q]) => new Filter(this.rate, hz, q))
      for (let i = 0; i < c.length; i++) {
        let y = c[i] * dry
        for (let n = 0; n < fs.length; n++)
          y += (fs[n].run(c[i]).band / peaks[n][1]) * peaks[n][2]
        c[i] = y
      }
    }
    return this
  }
  /** One reflection that repeats: pipes, robots, metal tubes. */
  comb(seconds: number, feedback: number, mix = 1, dull = 0.4) {
    const n = max(1, Math.round(seconds * this.rate))
    for (const c of this.channels) {
      const d = new Float32Array(n)
      let w = 0
      let low = 0
      for (let i = 0; i < c.length; i++) {
        low += (1 - dull) * (d[w] - low)
        const y = c[i] + low * feedback
        d[w] = y
        w = (w + 1) % n
        c[i] = c[i] * (1 - mix) + y * mix
      }
    }
    return this
  }
  /** A small room of its own, for sounds that are always in one. */
  room(mix: number, size = 1, dull = 0.5) {
    this.channels.forEach((c, side) => {
      const out = new Float32Array(c.length)
      for (const ms of [29.7, 37.1, 41.1, 43.7]) {
        const n = Math.round((ms + side * 0.9) * size * 0.001 * this.rate)
        const d = new Float32Array(n)
        const g = 10 ** ((-3 * n) / this.rate / (0.55 * size))
        let w = 0
        let low = 0
        for (let i = 0; i < c.length; i++) {
          const y = d[w]
          low += (1 - dull) * (y - low)
          d[w] = c[i] + low * g
          w = (w + 1) % n
          out[i] += y * 0.3
        }
      }
      for (const ms of [5, 1.7]) {
        const n = max(1, Math.round(ms * size * 0.001 * this.rate))
        const d = new Float32Array(n)
        let w = 0
        for (let i = 0; i < out.length; i++) {
          const y = d[w] - 0.6 * out[i]
          d[w] = out[i] + 0.6 * y
          w = (w + 1) % n
          out[i] = y
        }
      }
      for (let i = 0; i < c.length; i++) c[i] += out[i] * mix
    })
    return this
  }
  /** An empty tape for a part of this sound. */
  fresh(seconds: number, stereo = this.stereo, rate = this.rate) {
    return new Tape(seconds, stereo, rate, 1 + this.roll() * 1e6)
  }
  /** Copies another tape onto this one, faster or slower if asked. */
  add(other: Tape, at = 0, gain = 1, pan = 0, speed = 1) {
    const start = Math.round(at * this.rate)
    const step = (other.rate / this.rate) * speed
    const n = min(
      this.left.length - start,
      Math.floor(other.left.length / step) - 1,
    )
    const gl = this.stereo ? panned(pan, 0) * gain : gain
    const gr = panned(pan, 1) * gain
    for (let i = max(0, -start); i < n; i++) {
      const j = Math.floor(i * step)
      const f = i * step - j
      this.left[start + i] +=
        (other.left[j] * (1 - f) + other.left[j + 1] * f) * gl
      if (this.stereo)
        this.right[start + i] +=
          (other.right[j] * (1 - f) + other.right[j + 1] * f) * gr
    }
    return this
  }
  fade(inn: number, out: number) {
    const { seconds } = this
    return this.shape(
      (x, t) => x * min(1, t / (inn || 1e-5), (seconds - t) / (out || 1e-5)),
    )
  }
  /**
   * Makes a sound that can go round for ever: the last part is laid over the
   * beginning. The tape gets shorter by that part.
   */
  endless(overlap: number) {
    const n = Math.round(overlap * this.rate)
    const cut = (c: Float32Array) => {
      const len = c.length - n
      const out = c.slice(0, len)
      for (let i = 0; i < n; i++) {
        const u = (i / n) * (PI / 2)
        out[i] = c[i] * sin(u) + c[len + i] * cos(u)
      }
      return out
    }
    this.left = cut(this.left)
    this.right = this.stereo ? cut(this.right) : this.left
    return this
  }
}

/** A filter with fixed numbers, for `weigh`. */
function biquad(b: number[], a1: number, a2: number, x: Float32Array) {
  const out = new Float32Array(x.length)
  let x1 = 0
  let x2 = 0
  let y1 = 0
  let y2 = 0
  for (let i = 0; i < x.length; i++) {
    const v = x[i]
    let y = b[0] * v + b[1] * x1 + b[2] * x2 - a1 * y1 - a2 * y2
    if (abs(y) < 1e-18) y = 0
    x2 = x1
    x1 = v
    y2 = y1
    y1 = y
    out[i] = y
  }
  return out
}

/**
 * The K filter of the loudness standard ITU-R BS.1770: how an ear weighs the
 * spectrum. Works at any sample rate.
 */
export function weigh(x: Float32Array, rate: number) {
  let K = tan((PI * 1681.974450955533) / rate)
  let Q = 0.7071752369554196
  const Vh = 10 ** (3.999843853973347 / 20)
  const Vb = Vh ** 0.4996667741545416
  let a0 = 1 + K / Q + K * K
  const shelf = biquad(
    [
      (Vh + (Vb * K) / Q + K * K) / a0,
      (2 * (K * K - Vh)) / a0,
      (Vh - (Vb * K) / Q + K * K) / a0,
    ],
    (2 * (K * K - 1)) / a0,
    (1 - K / Q + K * K) / a0,
    x,
  )
  K = tan((PI * 38.13547087602444) / rate)
  Q = 0.5003270373238773
  a0 = 1 + K / Q + K * K
  return biquad(
    [1, -2, 1],
    (2 * (K * K - 1)) / a0,
    (1 - K / Q + K * K) / a0,
    shelf,
  )
}

const lufs = (power: number) => -0.691 + 10 * Math.log10(power + 1e-12)

/** Power in each window, all channels together. One channel fills two ears. */
function windows(
  channels: Float32Array[],
  rate: number,
  size: number,
  hop: number,
) {
  const n = channels[0].length
  const list = new Float64Array(max(1, Math.floor((n - size) / hop) + 2))
  for (const c of channels) {
    const w = weigh(c, rate)
    const sums = new Float64Array(n + 1)
    for (let i = 0; i < n; i++) sums[i + 1] = sums[i] + w[i] * w[i]
    for (let i = 0; i < list.length; i++)
      list[i] +=
        ((sums[min(n, i * hop + size)] - sums[min(n, i * hop)]) / size) *
        (channels.length === 1 ? 2 : 1)
  }
  return list
}

/**
 * The loudest moment of a sound in LUFS, over windows of 200 ms, which is about
 * how long an ear adds up. A whole tune needs `loudness` instead.
 */
export function moment(channels: Float32Array[], rate: number, window = 0.2) {
  const size = Math.round(window * rate)
  return lufs(max(...windows(channels, rate, size, Math.round(size / 4))))
}

/** Loudness of something long, as broadcasters measure it (gated LUFS). */
export function loudness(channels: Float32Array[], rate: number) {
  const list = windows(
    channels,
    rate,
    Math.round(0.4 * rate),
    Math.round(0.1 * rate),
  )
  const mean = (from: number) => {
    let sum = 0
    let n = 0
    for (const p of list)
      if (lufs(p) > from) {
        sum += p
        n++
      }
    return lufs(sum / (n || 1))
  }
  return mean(mean(-70) - 10)
}

const TAPS = 12
/** Three rows of numbers that find the points between two samples. */
const between = [1, 2, 3].map((quarter) =>
  Array.from({ length: TAPS * 2 }, (_, k) => {
    const x = k - TAPS + 1 - quarter / 4
    return (sin(PI * x) / (PI * x)) * (0.5 + 0.5 * cos((PI * x) / (TAPS + 0.5)))
  }),
)
/** Highest point between the samples too, in dBTP: what a speaker is asked. */
export function truePeak(channels: Float32Array[]) {
  let best = 0
  for (const c of channels) for (const x of c) if (abs(x) > best) best = abs(x)
  const near = best * 0.7
  for (const c of channels)
    for (let i = TAPS; i < c.length - TAPS - 1; i++) {
      if (abs(c[i]) < near && abs(c[i + 1]) < near) continue
      for (const h of between) {
        let y = 0
        for (let k = 0; k < h.length; k++) y += c[i + k - TAPS + 1] * h[k]
        if (abs(y) > best) best = abs(y)
      }
    }
  return 20 * Math.log10(best + 1e-12)
}

const KNEE = 0.6
const TOP = 0.92
/** Straight up to a knee, then ever flatter: never above `TOP`. */
export const rounded = (x: number) => {
  const a = abs(x)
  return a <= KNEE
    ? x
    : Math.sign(x) * (KNEE + (TOP - KNEE) * tanh((a - KNEE) / (TOP - KNEE)))
}

/** Brings a sound to a loudness, and rounds off what would then stick out. */
export function level(channels: Float32Array[], rate: number, target: number) {
  for (let pass = 0; pass < 3; pass++) {
    const gain = 10 ** ((target - moment(channels, rate)) / 20)
    if (!Number.isFinite(gain) || (pass && abs(gain - 1) < 0.02)) break
    // A click can be too short to get loud. Do not flatten it into a square.
    const g = pass ? min(gain, 1.5) : gain
    for (const c of channels)
      for (let i = 0; i < c.length; i++) c[i] = rounded(c[i] * g)
  }
}
