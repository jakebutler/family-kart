import { type Moving, semitones, type Tape, TAU } from './dsp'

// The players of the band. Each lays one note on a tape. They are recorded at
// a few pitches, and the song moves the nearest recording to the note it needs.

const { sin, exp, min, max } = Math
export type Note = {
  hz: number
  at?: number
  /** How long the player holds it. */
  len: number
  amp?: number
  pan?: number
}
export type Player = (t: Tape, n: Note) => void

type Modes = readonly (readonly [ratio: number, level: number, fall: number])[]
/** What things sound like when struck: pitches over the first, levels, falls. */
export const struck = {
  marimba: [
    [1, 1, 0.34],
    [3.93, 0.28, 0.09],
    [9.2, 0.1, 0.03],
  ],
  xylophone: [
    [1, 1, 0.16],
    [3, 0.5, 0.08],
    [6.1, 0.22, 0.04],
    [9.6, 0.1, 0.02],
  ],
  glock: [
    [1, 1, 0.75],
    [2.76, 0.4, 0.3],
    [5.4, 0.2, 0.12],
    [8.93, 0.08, 0.05],
  ],
  vibes: [
    [1, 1, 1.4],
    [3.98, 0.3, 0.35],
    [9.7, 0.08, 0.08],
  ],
  bell: [
    [0.5, 0.3, 1.3],
    [1, 1, 1],
    [1.19, 0.42, 0.75],
    [1.5, 0.25, 0.6],
    [2, 0.6, 0.5],
    [2.74, 0.3, 0.3],
    [3.76, 0.2, 0.18],
    [5.1, 0.12, 0.1],
  ],
  // A sheet, a rail, a bin lid.
  plate: [
    [1, 1, 0.3],
    [1.47, 0.8, 0.26],
    [2.09, 0.7, 0.2],
    [2.56, 0.6, 0.17],
    [3.39, 0.5, 0.13],
    [4.08, 0.45, 0.11],
    [5.21, 0.35, 0.08],
    [6.6, 0.3, 0.06],
  ],
  wood: [
    [1, 1, 0.05],
    [2.57, 0.6, 0.03],
    [4.6, 0.35, 0.018],
    [6.9, 0.2, 0.012],
  ],
  skin: [
    [1, 1, 0.24],
    [1.59, 0.55, 0.13],
    [2.14, 0.35, 0.09],
    [2.65, 0.25, 0.06],
  ],
  glass: [
    [1, 1, 0.5],
    [2.32, 0.6, 0.3],
    [4.25, 0.4, 0.16],
    [6.63, 0.25, 0.09],
  ],
  tin: [
    [1, 1, 0.12],
    [1.71, 0.9, 0.1],
    [2.93, 0.7, 0.07],
    [4.17, 0.5, 0.05],
    [5.9, 0.4, 0.03],
  ],
} satisfies Record<string, Modes>

/** Several of the same, none quite in tune, spread from left to right. */
function choir(
  n: number,
  spread: number,
  o: Note,
  one: (hz: number, pan: number, amp: number, i: number) => void,
) {
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 0 : (i / (n - 1)) * 2 - 1
    one(
      o.hz * semitones(x * spread),
      (o.pan ?? 0) + x * 0.55,
      (o.amp ?? 1) / Math.sqrt(n),
      i,
    )
  }
}

/** Lips on brass: dull while soft, brighter as the air comes. */
function brass(
  t: Tape,
  n: Note,
  o: {
    bright: number
    attack: number
    vibrato?: [number, number, number]
    many?: number
    blip?: number
    growl?: number
  },
) {
  choir(o.many ?? 1, 0.07, n, (hz, pan, amp, i) => {
    const partials = min(16, Math.floor((t.rate * 0.42) / hz))
    const phase = new Float64Array(partials + 1).map(() => t.roll())
    let p = 0
    const late = i * 0.004
    t.layer(
      {
        at: (n.at ?? 0) + late,
        len: n.len,
        amp,
        pan,
        attack: o.attack,
        release: 0.07,
      },
      (s, k) => {
        const open = min(1, s / (o.attack * 1.6)) * (0.8 + 0.2 * exp(-s * 5))
        let f = hz * semitones(-(o.blip ?? 0.5) * exp(-s / (o.attack * 0.6)))
        if (o.vibrato) {
          const [rate, depth, after] = o.vibrato
          f *= semitones(
            depth * sin(TAU * rate * s + i) * min(1, max(0, (s - after) * 4)),
          )
        }
        p += f / t.rate
        let y = 0
        const edge = o.bright * (0.35 + 0.65 * open)
        for (let h = 1; h <= partials; h++) {
          const level = exp(-(h - 1) / (edge * 4)) * (h === 1 ? 0.7 : 1)
          if (level < 0.004) break
          y += sin(TAU * (h * p + phase[h] * 0.12)) * level
        }
        if (o.growl) y *= 1 + o.growl * sin(TAU * 31 * s)
        if (k < 900) y += t.roll.side() * 0.12 * exp(-k / 260)
        return y * 0.3
      },
    )
  })
}

/** Horsehair on strings, one player or a whole section. */
function bowed(
  t: Tape,
  n: Note,
  o: { many: number; attack: number; vibrato: number; bright: number },
) {
  choir(o.many, o.many > 1 ? 0.1 : 0, n, (hz, pan, amp, i) => {
    const rate = 5.1 + 0.9 * t.roll()
    const turn = t.roll() * TAU
    let p = t.roll()
    let q = t.roll()
    let soft = 0
    t.layer(
      {
        at: (n.at ?? 0) + (i ? 0.012 * t.roll() : 0),
        len: n.len,
        amp,
        pan,
        attack: o.attack * (0.8 + 0.4 * t.roll()),
        release: 0.09,
      },
      (s) => {
        const wave = o.vibrato * sin(TAU * rate * s + turn) * min(1, s * 4)
        const f = (hz * semitones(wave)) / t.rate
        p += f
        q += f * 1.003
        p -= Math.floor(p)
        q -= Math.floor(q)
        const scratch = t.roll.side() * (0.06 + 0.3 * exp(-s * 30))
        soft += (0.1 + 0.5 * o.bright) * (p + q - 1 + scratch * 0.5 - soft)
        return soft
      },
    )
  })
}

/** Air over an edge. */
function blown(
  t: Tape,
  n: Note,
  o: {
    breath: number
    second: number
    third: number
    attack?: number
    vibrato?: number
    scoop?: number
    odd?: boolean
  },
) {
  const { hz, len, at = 0, amp = 1, pan } = n
  let p = 0
  const attack = o.attack ?? 0.035
  t.layer({ at, len, amp, pan, attack, release: 0.06 }, (s) => {
    const f =
      hz *
      semitones(
        -(o.scoop ?? 0) * exp(-s * 26) +
          (o.vibrato ?? 0.12) *
            sin(TAU * 5.2 * s) *
            min(1, max(0, s - 0.12) * 4),
      )
    p += f / t.rate
    const swell = 1 + 0.06 * sin(TAU * 5.2 * s + 1)
    const x = TAU * p
    return o.odd
      ? swell *
          0.55 *
          (sin(x) +
            o.third * sin(3 * x) +
            o.third * 0.55 * sin(5 * x) +
            o.third * 0.3 * sin(7 * x) +
            o.second * sin(2 * x) +
            o.second * sin(4 * x))
      : swell *
          0.6 *
          (sin(x) + o.second * sin(2 * x + 0.4) + o.third * sin(3 * x + 1))
  })
  if (o.breath)
    t.noise({
      at,
      len,
      amp: amp * o.breath,
      pan,
      hz: hz * 2,
      q: 1.6,
      attack: 0.008,
      release: 0.05,
    }).noise({
      at,
      len: 0.07,
      amp: amp * o.breath * 1.6,
      pan,
      hz: min(hz * 4, 7000),
      q: 1,
      decay: 0.03,
    })
}

const box = (t: Tape, peaks: Parameters<Tape['body']>[0]) => t.body(peaks, 0.75)
const hit =
  (modes: Modes, soft: number, level = 0.6): Player =>
  (t, n) =>
    void t.ring({
      hz: n.hz,
      modes,
      soft,
      at: n.at,
      len: n.len,
      pan: n.pan,
      amp: (n.amp ?? 1) * level,
    })

/** One recording session: who plays, at which pitches and for how long. */
type Patch = {
  /** Lowest and highest note, as MIDI numbers. One number is not pitched. */
  range: [low: number, high: number] | 0
  seconds: number
  play: Player
  stereo?: boolean
  rate?: number
  /** Loudness next to the others. 0 is a normal voice. */
  loud?: number
  /** Dies away by itself, so a song need not stop it. */
  dies?: boolean
  /** Runs over the finished tape. */
  after?: (t: Tape) => void
}

export const band = {
  // Struck.
  marimba: {
    range: [48, 88],
    seconds: 1.4,
    dies: true,
    play: (t, n) => {
      hit(struck.marimba, 0.0006)(t, n)
      t.noise({ at: n.at, len: 0.02, amp: 0.12, hz: 1800, decay: 0.006 })
    },
  },
  xylophone: {
    range: [60, 100],
    seconds: 0.8,
    dies: true,
    loud: -1,
    play: (t, n) => {
      hit(struck.xylophone, 0.0002)(t, n)
      t.noise({ at: n.at, len: 0.015, amp: 0.2, hz: 3600, decay: 0.004 })
    },
  },
  glock: {
    range: [72, 108],
    seconds: 1.8,
    dies: true,
    loud: -3,
    play: hit(struck.glock, 0.0001),
  },
  vibes: {
    range: [52, 88],
    seconds: 2.6,
    dies: true,
    stereo: true,
    play: (t, n) => {
      for (const pan of [-0.5, 0.5])
        t.ring({
          hz: n.hz * (1 + pan * 0.0012),
          modes: struck.vibes,
          soft: 0.0009,
          pan,
          amp: (s) => 0.4 * (1 + 0.35 * sin(TAU * 5.4 * s + pan * 3)),
        })
    },
  },
  celesta: {
    range: [60, 100],
    seconds: 1.5,
    dies: true,
    loud: -2,
    play: (t, n) => {
      t.ring({
        hz: n.hz,
        modes: [
          [1, 1, 0.5],
          [2, 0.16, 0.3],
          [4.02, 0.22, 0.12],
        ],
        soft: 0.0003,
        amp: 0.6,
      })
      t.noise({ len: 0.012, amp: 0.05, hz: 2600, decay: 0.004 })
    },
  },
  // A comb of steel teeth on a small wooden box.
  musicbox: {
    range: [60, 100],
    seconds: 1.9,
    dies: true,
    loud: -2,
    play: (t, n) => {
      t.ring({
        hz: n.hz,
        modes: [
          [1, 1, 0.55],
          [1.002, 0.4, 0.7],
          [2.01, 0.12, 0.22],
          [6.27, 0.2, 0.06],
          [11.2, 0.06, 0.02],
        ],
        soft: 0.00005,
        amp: 0.5,
      })
      t.noise({ len: 0.008, amp: 0.16, hz: 5200, decay: 0.002 })
      box(t, [
        [620, 3, 0.4],
        [1450, 4, 0.25],
      ])
    },
  },
  toypiano: {
    range: [60, 96],
    seconds: 1.2,
    dies: true,
    loud: -1,
    play: (t, n) => {
      t.ring({
        hz: n.hz,
        modes: [
          [1, 1, 0.3],
          [2.76, 0.65, 0.16],
          [5.42, 0.3, 0.08],
          [8.9, 0.14, 0.04],
        ],
        amp: 0.5,
      })
      t.noise({ len: 0.02, amp: 0.3, hz: 1100, decay: 0.006 })
    },
  },
  piano: {
    range: [36, 92],
    seconds: 2.2,
    dies: true,
    stereo: true,
    play: (t, n) => {
      const fall = min(2.2, 260 / n.hz + 0.35)
      for (const [d, pan] of [
        [-0.0008, -0.35],
        [0, 0],
        [0.0009, 0.35],
      ])
        for (let h = 1; h < 12; h++) {
          const f = n.hz * h * Math.sqrt(1 + 0.00035 * h * h) * (1 + d)
          if (f > 9000) break
          t.tone({
            hz: f,
            amp: (0.2 / h ** 1.1) * (h % 7 ? 1 : 0.2),
            pan,
            decay: fall / (1 + h * 0.28),
            phase: t.roll(),
          })
        }
      t.noise({ len: 0.03, amp: 0.1, hz: 900, decay: 0.01 })
    },
  },
  ep: {
    range: [40, 88],
    seconds: 2,
    dies: true,
    stereo: true,
    play: (t, n) => {
      for (const pan of [-0.6, 0.6])
        t.tone({
          hz: n.hz * (1 + pan * 0.0015),
          fm: [1, (s) => 1.3 * exp(-s * 5) + 0.25],
          decay: 0.9,
          pan,
          amp: (s) => 0.4 * (1 + pan * 0.4 * sin(TAU * 4.6 * s)),
        }).tone({
          hz: n.hz,
          fm: [14, (s) => 0.7 * exp(-s * 26)],
          decay: 0.35,
          amp: 0.13,
          pan,
        })
    },
  },
  clav: {
    range: [40, 84],
    seconds: 0.8,
    dies: true,
    play: (t, n) => {
      t.pluck({ hz: n.hz, bright: 0.95, ring: 0.9, where: 0.11, amp: 0.9 })
      box(t, [
        [900, 1.6, 0.8],
        [2300, 2, 0.7],
      ])
      t.drive(1.6)
    },
  },
  organ: {
    range: [40, 90],
    seconds: 2.4,
    stereo: true,
    play: (t, n) => {
      // Two spinning horns: the sound comes and goes and bends a little.
      for (const side of [-1, 1])
        for (const [h, a] of [
          [0.5, 0.5],
          [1, 1],
          [1.498, 0.45],
          [2, 0.7],
          [3, 0.35],
          [4, 0.3],
          [6, 0.12],
        ])
          if (n.hz * h < 7000)
            t.tone({
              ...n,
              hz: (s) => n.hz * h * (1 + side * 0.0022 * sin(TAU * 6.6 * s)),
              amp: (s) =>
                0.13 * a * (1 + 0.3 * side * sin(TAU * 6.6 * s + h * 0.4)),
              attack: 0.006,
              release: 0.03,
              pan: side * 0.6,
              phase: t.roll(),
            })
      t.noise({ len: 0.012, amp: 0.08, hz: 3000, decay: 0.004 })
      t.drive(1.3)
    },
  },
  // The steam organ of a merry-go-round.
  calliope: {
    range: [55, 96],
    seconds: 2,
    stereo: true,
    loud: -1,
    play: (t, n) => {
      for (const pan of [-0.5, 0.5])
        blown(
          t,
          { ...n, pan, hz: n.hz * (1 + pan * 0.004), amp: 0.7 },
          {
            breath: 0.16,
            second: 0.3,
            third: 0.2,
            attack: 0.02,
            vibrato: 0.18,
            scoop: 0.7,
          },
        )
    },
  },
  accordion: {
    range: [45, 90],
    seconds: 2.2,
    stereo: true,
    play: (t, n) => {
      for (const [d, pan] of [
        [-0.11, -0.5],
        [0, 0],
        [0.13, 0.5],
      ])
        t.tone({
          ...n,
          hz: n.hz * semitones(d),
          wave: 'pulse',
          width: 0.17,
          amp: 0.2,
          pan,
          attack: 0.035,
          release: 0.06,
          phase: t.roll(),
        }).tone({
          ...n,
          hz: n.hz * semitones(d) * 2,
          wave: 'saw',
          amp: 0.06,
          pan,
          attack: 0.04,
          release: 0.06,
        })
      t.body(
        [
          [480, 1.4, 0.5],
          [1500, 1.6, 0.6],
          [2900, 2, 0.3],
        ],
        0.6,
      )
      t.filter('low', 6500)
    },
  },
  // Plucked.
  banjo: {
    range: [50, 86],
    seconds: 1.1,
    dies: true,
    play: (t, n) => {
      t.pluck({ hz: n.hz, bright: 0.93, ring: 0.75, where: 0.08, amp: 1 })
      t.body(
        [
          [380, 2.4, 0.7],
          [820, 3, 0.8],
          [2600, 1.6, 0.9],
        ],
        0.6,
      )
      t.noise({ len: 0.014, amp: 0.25, hz: 2900, decay: 0.004 })
    },
  },
  nylon: {
    range: [40, 84],
    seconds: 1.8,
    dies: true,
    play: (t, n) => {
      t.pluck({ hz: n.hz, bright: 0.45, ring: 1.6, where: 0.24, amp: 1 })
      t.body(
        [
          [110, 2, 0.5],
          [230, 2.4, 0.6],
          [440, 3, 0.3],
        ],
        0.8,
      )
    },
  },
  steel: {
    range: [40, 84],
    seconds: 1.8,
    dies: true,
    play: (t, n) => {
      t.pluck({ hz: n.hz, bright: 0.86, ring: 1.7, where: 0.14, amp: 0.8 })
      t.pluck({
        hz: n.hz * 1.0015,
        bright: 0.8,
        ring: 1.2,
        where: 0.3,
        amp: 0.4,
      })
      t.body(
        [
          [120, 2, 0.4],
          [260, 2, 0.4],
          [3300, 1.2, 0.4],
        ],
        0.75,
      )
    },
  },
  ukulele: {
    range: [55, 88],
    seconds: 0.9,
    dies: true,
    play: (t, n) => {
      t.pluck({ hz: n.hz, bright: 0.6, ring: 0.6, where: 0.2, amp: 1 })
      t.body(
        [
          [310, 3, 0.9],
          [640, 3, 0.6],
          [1500, 2, 0.3],
        ],
        0.7,
      )
    },
  },
  // Through a wet spring and a trembling amplifier.
  twang: {
    range: [40, 86],
    seconds: 1.9,
    dies: true,
    stereo: true,
    play: (t, n) => {
      t.pluck({
        hz: n.hz,
        bright: 0.9,
        ring: 1.9,
        where: 0.13,
        amp: 0.95,
        twang: 0.12,
      })
      t.tilt(2400, 1.2, 2.2).drive(1.9)
      t.shape((x, s) => x * (0.86 + 0.14 * sin(TAU * 7.2 * s)))
      t.room(0.45, 0.8, 0.25)
    },
  },
  // Short, damped and quick: for machine-gun picking.
  mute: {
    range: [38, 80],
    seconds: 0.4,
    dies: true,
    play: (t, n) => {
      t.pluck({ hz: n.hz, bright: 0.72, ring: 0.28, where: 0.16, amp: 1 })
      t.drive(1.8)
      t.noise({ len: 0.012, amp: 0.2, hz: 1700, decay: 0.004 })
    },
  },
  power: {
    range: [36, 72],
    seconds: 2,
    stereo: true,
    play: (t, n) => {
      for (const pan of [-0.7, 0.7]) {
        t.pluck({
          hz: n.hz * (1 + pan * 0.002),
          bright: 0.8,
          ring: 3,
          where: 0.2,
          amp: 0.6,
          pan,
        })
        t.pluck({
          hz: n.hz * 1.498 * (1 - pan * 0.002),
          bright: 0.8,
          ring: 3,
          where: 0.2,
          amp: 0.45,
          pan,
        })
      }
      t.drive(9).filter('low', 4200, 0.8).filter('high', 90)
    },
  },
  koto: {
    range: [50, 90],
    seconds: 2,
    dies: true,
    play: (t, n) => {
      t.pluck({
        hz: n.hz,
        bright: 0.82,
        ring: 1.7,
        where: 0.06,
        amp: 1,
        twang: 0.55,
      })
      t.body(
        [
          [270, 2, 0.35],
          [700, 2.6, 0.5],
          [2100, 2, 0.4],
        ],
        0.7,
      )
      t.noise({ len: 0.01, amp: 0.3, hz: 4200, decay: 0.003 })
    },
  },
  shamisen: {
    range: [48, 84],
    seconds: 1,
    dies: true,
    play: (t, n) => {
      t.pluck({
        hz: n.hz,
        bright: 0.94,
        ring: 0.8,
        where: 0.05,
        amp: 1.2,
        buzz: 0.8,
        twang: 0.35,
      })
      t.body(
        [
          [420, 2.6, 0.7],
          [950, 2.6, 0.7],
          [2700, 1.6, 0.6],
        ],
        0.6,
      )
      // The plectrum strikes the skin as well.
      t.ring({ hz: 310, modes: struck.skin, amp: 0.35, len: 0.12 })
      t.noise({ len: 0.012, amp: 0.4, hz: 3200, decay: 0.003 })
    },
  },
  pizz: {
    range: [40, 88],
    seconds: 0.8,
    dies: true,
    stereo: true,
    play: (t, n) => {
      choir(4, 0.05, { ...n, amp: 1 }, (hz, pan, amp, i) => {
        t.pluck({
          hz,
          bright: 0.42,
          ring: 0.42,
          where: 0.27,
          amp: amp * 1.5,
          pan,
          at: i * 0.004,
        })
      })
      t.body(
        [
          [290, 2, 0.6],
          [480, 2.4, 0.4],
        ],
        0.8,
      )
      t.room(0.16, 1.1)
    },
  },
  harp: {
    range: [40, 96],
    seconds: 2.2,
    dies: true,
    play: (t, n) => {
      t.pluck({ hz: n.hz, bright: 0.52, ring: 2.4, where: 0.38, amp: 1 })
      t.body(
        [
          [200, 2, 0.3],
          [400, 2, 0.3],
        ],
        0.9,
      )
    },
  },
  bass: {
    range: [26, 57],
    seconds: 1.4,
    dies: true,
    rate: 32000,
    loud: 1,
    play: (t, n) => {
      t.pluck({ hz: n.hz, bright: 0.5, ring: 2.2, where: 0.2, amp: 0.9 })
      t.tone({ hz: n.hz, amp: 0.5, decay: 0.7 })
      t.tilt(850, 1.2, 1.9).drive(1.5)
      t.noise({ len: 0.012, amp: 0.1, hz: 1500, decay: 0.004 })
    },
  },
  upright: {
    range: [26, 57],
    seconds: 1.3,
    dies: true,
    rate: 32000,
    loud: 1,
    play: (t, n) => {
      t.pluck({
        hz: n.hz,
        bright: 0.22,
        ring: 1,
        where: 0.3,
        amp: 1.2,
        twang: 0.2,
      })
      t.tone({ hz: n.hz, amp: 0.55, decay: 0.35 })
      t.body(
        [
          [95, 2, 0.5],
          [210, 2.4, 0.5],
          [620, 2, 0.4],
        ],
        0.8,
      )
      t.noise({ len: 0.03, amp: 0.08, hz: 700, decay: 0.01 })
    },
  },
  // Blown.
  flute: {
    range: [60, 98],
    seconds: 2,
    play: (t, n) =>
      blown(t, n, { breath: 0.16, second: 0.22, third: 0.07, vibrato: 0.14 }),
  },
  piccolo: {
    range: [72, 108],
    seconds: 1.3,
    loud: -2,
    play: (t, n) =>
      blown(t, n, {
        breath: 0.1,
        second: 0.12,
        third: 0.03,
        attack: 0.02,
        vibrato: 0.1,
      }),
  },
  whistle: {
    range: [67, 100],
    seconds: 1.8,
    loud: -2,
    play: (t, n) =>
      blown(t, n, {
        breath: 0.12,
        second: 0.02,
        third: 0,
        attack: 0.03,
        vibrato: 0.28,
        scoop: 1.1,
      }),
  },
  shaku: {
    range: [55, 90],
    seconds: 2.4,
    play: (t, n) =>
      blown(t, n, {
        breath: 0.42,
        second: 0.32,
        third: 0.12,
        attack: 0.07,
        vibrato: 0.32,
        scoop: 1.6,
      }),
  },
  clarinet: {
    range: [50, 90],
    seconds: 1.8,
    play: (t, n) =>
      blown(t, n, {
        breath: 0.04,
        second: 0.04,
        third: 0.42,
        attack: 0.03,
        vibrato: 0.05,
        odd: true,
      }),
  },
  bassoon: {
    range: [34, 68],
    seconds: 1.4,
    rate: 32000,
    play: (t, n) => {
      t.tone({
        ...n,
        wave: 'pulse',
        width: 0.12,
        amp: 0.4,
        attack: 0.022,
        release: 0.05,
        vibrato: [5, 0.08, 0.2],
      })
      t.body(
        [
          [460, 3, 1.2],
          [1150, 3, 0.6],
        ],
        0.35,
      )
      t.filter('low', 2600)
    },
  },
  // Brass.
  trumpet: {
    range: [54, 88],
    seconds: 2,
    play: (t, n) =>
      brass(t, n, { bright: 1.25, attack: 0.022, vibrato: [5.6, 0.16, 0.22] }),
  },
  // Two trumpets with a wide shake, from south of the border.
  mariachi: {
    range: [54, 88],
    seconds: 2,
    stereo: true,
    play: (t, n) =>
      brass(t, n, {
        bright: 1.5,
        attack: 0.018,
        vibrato: [6.2, 0.32, 0.12],
        many: 2,
        blip: 0.8,
      }),
  },
  section: {
    range: [48, 86],
    seconds: 2,
    stereo: true,
    play: (t, n) =>
      brass(t, n, {
        bright: 1.15,
        attack: 0.026,
        vibrato: [5.2, 0.1, 0.3],
        many: 4,
      }),
  },
  horns: {
    range: [42, 80],
    seconds: 2.4,
    stereo: true,
    play: (t, n) =>
      brass(t, n, {
        bright: 0.55,
        attack: 0.05,
        vibrato: [4.9, 0.07, 0.4],
        many: 3,
      }),
  },
  trombone: {
    range: [38, 74],
    seconds: 1.8,
    play: (t, n) =>
      brass(t, n, {
        bright: 1,
        attack: 0.03,
        vibrato: [5, 0.14, 0.3],
        blip: 1.4,
      }),
  },
  tuba: {
    range: [26, 58],
    seconds: 1.2,
    rate: 32000,
    loud: 1,
    play: (t, n) => brass(t, n, { bright: 0.5, attack: 0.028, blip: 1 }),
  },
  // Bowed.
  fiddle: {
    range: [54, 92],
    seconds: 2,
    play: (t, n) => {
      bowed(t, n, { many: 1, attack: 0.03, vibrato: 0.2, bright: 0.9 })
      t.body(
        [
          [290, 3, 0.7],
          [470, 3, 0.6],
          [1100, 2, 0.4],
          [2700, 1.5, 0.9],
        ],
        0.5,
      )
      t.filter('high', 180)
    },
  },
  strings: {
    range: [40, 92],
    seconds: 2.8,
    stereo: true,
    play: (t, n) => {
      bowed(t, n, { many: 6, attack: 0.12, vibrato: 0.14, bright: 0.42 })
      t.body(
        [
          [300, 1.4, 0.4],
          [2500, 1.4, 0.3],
        ],
        0.8,
      )
      t.filter('low', 6200)
    },
  },
  spiccato: {
    range: [40, 90],
    seconds: 0.5,
    stereo: true,
    dies: true,
    play: (t, n) => {
      bowed(
        t,
        { ...n, len: 0.3 },
        { many: 4, attack: 0.012, vibrato: 0, bright: 0.6 },
      )
      t.shape((x, s) => x * exp(-s * 9))
      t.room(0.2, 1.1)
    },
  },
  // Electric.
  lead: {
    range: [52, 92],
    seconds: 1.8,
    stereo: true,
    play: (t, n) => {
      for (const pan of [-0.4, 0.4])
        t.tone({
          ...n,
          hz: n.hz * (1 + pan * 0.006),
          wave: 'pulse',
          width: 0.36,
          amp: 0.3,
          pan,
          attack: 0.008,
          vibrato: [5.6, 0.15, 0.2],
          phase: t.roll(),
        })
      t.filter('low', (s) => 2200 + 4200 * exp(-s * 7), 1.2)
    },
  },
  super: {
    range: [48, 92],
    seconds: 2.2,
    stereo: true,
    play: (t, n) => {
      choir(7, 0.14, n, (hz, pan, amp) =>
        t.tone({
          ...n,
          hz,
          pan,
          amp: amp * 0.55,
          wave: 'saw',
          attack: 0.01,
          release: 0.05,
          phase: t.roll(),
        }),
      )
      t.filter('low', (s) => 3000 + 5000 * exp(-s * 5), 0.9)
      t.filter('high', 160)
    },
  },
  arp: {
    range: [52, 96],
    seconds: 0.7,
    dies: true,
    stereo: true,
    play: (t, n) => {
      for (const pan of [-0.5, 0.5])
        t.tone({
          hz: n.hz * (1 + pan * 0.005),
          wave: 'saw',
          amp: 0.4,
          pan,
          decay: 0.16,
          phase: t.roll(),
        })
      t.filter('low', (s) => 700 + 5200 * exp(-s * 16), 2)
    },
  },
  deep: {
    range: [26, 57],
    seconds: 1,
    dies: true,
    rate: 32000,
    loud: 1,
    play: (t, n) => {
      t.tone({ hz: n.hz, wave: 'saw', amp: 0.4, decay: 0.5 })
      t.tone({ hz: n.hz * 1.004, wave: 'square', amp: 0.25, decay: 0.5 })
      t.filter('low', (s) => 260 + 2100 * exp(-s * 13), 2.4)
      t.tone({ hz: n.hz, amp: 0.5, decay: 0.5 }).drive(1.4)
    },
  },
  pad: {
    range: [40, 88],
    seconds: 3.4,
    stereo: true,
    play: (t, n) => {
      choir(5, 0.12, n, (hz, pan, amp) =>
        t.tone({
          ...n,
          hz,
          pan,
          amp: amp * 0.5,
          wave: 'saw',
          attack: 0.3,
          release: 0.3,
          phase: t.roll(),
        }),
      )
      t.filter('low', (s) => 900 + 700 * sin(s * 1.6), 0.8)
    },
  },
  theremin: {
    range: [55, 92],
    seconds: 2.6,
    loud: -1,
    play: (t, n) => {
      t.tone({
        ...n,
        wave: 'soft',
        amp: 0.6,
        attack: 0.09,
        release: 0.14,
        vibrato: [6.1, 0.42, 0.1],
      }).tone({
        ...n,
        hz: n.hz * 2,
        amp: 0.07,
        attack: 0.1,
        release: 0.14,
        vibrato: [6.1, 0.42, 0.1],
      })
    },
  },
  choir: {
    range: [48, 84],
    seconds: 3,
    stereo: true,
    play: (t, n) =>
      choir(7, 0.1, n, (hz, pan, amp, i) =>
        t.voice({
          ...n,
          hz,
          pan,
          amp: amp * 1.1,
          say: 'a',
          head: 1 + 0.06 * (i % 4),
          breath: 0.16,
          attack: 0.14,
          release: 0.2,
          vibrato: [4.8 + 0.2 * i, 0.16],
        }),
      ),
  },
  ooh: {
    range: [48, 84],
    seconds: 3,
    stereo: true,
    play: (t, n) =>
      choir(6, 0.09, n, (hz, pan, amp, i) =>
        t.voice({
          ...n,
          hz,
          pan,
          amp: amp * 1.1,
          say: 'u',
          head: 1.04 + 0.06 * (i % 4),
          breath: 0.2,
          attack: 0.12,
          release: 0.2,
          vibrato: [4.8 + 0.2 * i, 0.14],
        }),
      ),
  },
  timpani: {
    range: [38, 60],
    seconds: 1.6,
    dies: true,
    rate: 32000,
    play: (t, n) =>
      void t
        .ring({
          hz: n.hz,
          modes: [
            [1, 1, 0.55],
            [1.5, 0.6, 0.4],
            [1.99, 0.35, 0.3],
            [2.44, 0.2, 0.2],
            [0.65, 0.3, 0.1],
          ],
          soft: 0.0012,
          amp: 0.8,
        })
        .noise({ len: 0.05, amp: 0.2, hz: 260, decay: 0.02 }),
  },
  tom: {
    range: [40, 62],
    seconds: 0.7,
    dies: true,
    play: (t, n) =>
      void t
        .tone({
          hz: (s) => n.hz * (1 + 0.5 * exp(-s * 30)),
          amp: 0.9,
          decay: 0.17,
        })
        .tone({ hz: n.hz * 1.6, amp: 0.25, decay: 0.07 })
        .noise({ len: 0.06, amp: 0.4, hz: 1400, decay: 0.014 }),
  },
  conga: {
    range: [48, 72],
    seconds: 0.5,
    dies: true,
    play: (t, n) =>
      void t
        .tone({
          hz: (s) => n.hz * (1 + 0.12 * exp(-s * 40)),
          amp: 0.9,
          decay: 0.11,
        })
        .tone({ hz: n.hz * 2.3, amp: 0.3, decay: 0.035 })
        .noise({ len: 0.03, amp: 0.4, hz: 2300, decay: 0.006 }),
  },

  // Drums.
  kick: {
    range: 0,
    seconds: 0.5,
    dies: true,
    loud: 2,
    play: (t) =>
      void t
        .tone({ hz: (s) => 48 + 95 * exp(-s * 38), amp: 1, decay: 0.14 })
        .tone({ hz: (s) => 96 + 190 * exp(-s * 38), amp: 0.3, decay: 0.05 })
        .noise({ len: 0.03, amp: 0.5, hz: 3200, q: 0.7, decay: 0.005 })
        .drive(1.5),
  },
  // Round and soft, for dance music.
  thump: {
    range: 0,
    seconds: 0.45,
    dies: true,
    loud: 2,
    play: (t) =>
      void t
        .tone({ hz: (s) => 51 + 170 * exp(-s * 50), amp: 1, decay: 0.16 })
        .noise({ len: 0.01, amp: 0.4, hz: 5000, decay: 0.002 })
        .drive(2.2),
  },
  snare: {
    range: 0,
    seconds: 0.45,
    dies: true,
    stereo: true,
    play: (t) =>
      void t
        .tone({ hz: (s) => 186 + 90 * exp(-s * 60), amp: 0.7, decay: 0.06 })
        .tone({ hz: 331, amp: 0.35, decay: 0.04 })
        .noise({ hz: 2100, pass: 'high', amp: 0.85, decay: 0.075 })
        .noise({ hz: 5200, q: 0.8, amp: 0.7, len: 0.04, decay: 0.012 })
        .drive(1.4)
        .room(0.16, 0.7),
  },
  brush: {
    range: 0,
    seconds: 0.35,
    dies: true,
    loud: -3,
    play: (t) =>
      void t
        .noise({ hz: 3600, q: 0.6, amp: 0.7, attack: 0.02, decay: 0.07 })
        .tone({ hz: 190, amp: 0.2, decay: 0.04 }),
  },
  rim: {
    range: 0,
    seconds: 0.14,
    dies: true,
    loud: -2,
    play: (t) =>
      void t
        .ring({
          hz: 820,
          modes: [
            [1, 1, 0.018],
            [2.1, 0.8, 0.013],
            [4.3, 0.4, 0.008],
          ],
          amp: 0.8,
        })
        .noise({ len: 0.01, amp: 0.5, hz: 3800, decay: 0.003 }),
  },
  clap: {
    range: 0,
    seconds: 0.4,
    dies: true,
    stereo: true,
    loud: -1,
    play: (t) => {
      for (const [i, at] of [0, 0.011, 0.021, 0.03].entries())
        t.noise({
          at,
          len: i < 3 ? 0.012 : 0.3,
          hz: 1500 + 180 * i,
          q: 1.3,
          amp: 0.9,
          decay: i < 3 ? 0.005 : 0.055,
          pan: [-0.5, 0.4, -0.2, 0.1][i],
        })
      t.room(0.2, 0.8)
    },
  },
  snap: {
    range: 0,
    seconds: 0.3,
    dies: true,
    stereo: true,
    loud: -3,
    play: (t) =>
      void t
        .ring({
          hz: 1650,
          modes: [
            [1, 1, 0.02],
            [1.8, 0.7, 0.014],
            [3.1, 0.3, 0.007],
          ],
          amp: 0.8,
        })
        .noise({ len: 0.03, amp: 0.5, hz: 2600, decay: 0.008 })
        .room(0.35, 0.8),
  },
  hat: {
    range: 0,
    seconds: 0.12,
    dies: true,
    loud: -6,
    play: (t) => metal(t, 0.018, 0.02),
  },
  open: {
    range: 0,
    seconds: 0.6,
    dies: true,
    loud: -5,
    play: (t) => metal(t, 0.14, 0.16),
  },
  ride: {
    range: 0,
    seconds: 1.4,
    dies: true,
    loud: -6,
    stereo: true,
    play: (t) => {
      metal(t, 0.35, 0.18)
      t.ring({
        hz: 2180,
        modes: [
          [1, 1, 0.3],
          [1.53, 0.6, 0.24],
          [2.41, 0.5, 0.16],
        ],
        amp: 0.3,
      })
    },
  },
  crash: {
    range: 0,
    seconds: 2.4,
    dies: true,
    stereo: true,
    loud: -2,
    play: (t) => {
      t.noise({ hz: 5200, pass: 'high', amp: 0.7, decay: 0.42, attack: 0.004 })
      t.noise({ hz: 2600, q: 0.6, amp: 0.5, decay: 0.22, attack: 0.003 })
      for (let i = 0; i < 26; i++)
        t.tone({
          hz: 1500 * 6.5 ** t.roll(),
          amp: 0.045,
          decay: 0.2 + 0.5 * t.roll(),
          pan: t.roll.side(),
          phase: t.roll(),
        })
    },
  },
  // A cymbal that swells into the next bar.
  swell: {
    range: 0,
    seconds: 1.9,
    stereo: true,
    loud: -4,
    dies: true,
    play: (t) =>
      void t
        .noise({
          hz: 4200,
          pass: 'high',
          amp: (s) => (s / 1.9) ** 2.5,
          pan: -0.4,
          release: 0.05,
        })
        .noise({
          hz: 2300,
          q: 0.7,
          amp: (s) => 0.8 * (s / 1.9) ** 2,
          pan: 0.4,
          release: 0.05,
        }),
  },
  shaker: {
    range: 0,
    seconds: 0.16,
    dies: true,
    loud: -6,
    play: (t) =>
      void t.noise({ hz: 6200, q: 1.1, amp: 0.8, attack: 0.018, decay: 0.03 }),
  },
  tamb: {
    range: 0,
    seconds: 0.3,
    dies: true,
    loud: -5,
    play: (t) => {
      for (let i = 0; i < 9; i++)
        t.ring({
          at: t.roll() * 0.022,
          hz: t.roll.of(4600, 9800),
          modes: [
            [1, 1, 0.045],
            [1.31, 0.6, 0.03],
          ],
          amp: 0.2,
        })
      t.noise({ hz: 7800, q: 1.4, amp: 0.4, decay: 0.03 })
    },
  },
  cowbell: {
    range: 0,
    seconds: 0.35,
    dies: true,
    loud: -4,
    play: (t) =>
      void t
        .ring({
          hz: 562,
          modes: [
            [1, 1, 0.07],
            [1.5, 0.9, 0.06],
            [2.7, 0.4, 0.03],
            [4.1, 0.25, 0.02],
          ],
          amp: 0.8,
        })
        .drive(1.5),
  },
  block: {
    range: 0,
    seconds: 0.14,
    dies: true,
    loud: -3,
    play: (t) => void t.ring({ hz: 980, modes: struck.wood, amp: 0.9 }),
  },
  blockLow: {
    range: 0,
    seconds: 0.16,
    dies: true,
    loud: -3,
    play: (t) => void t.ring({ hz: 690, modes: struck.wood, amp: 0.9 }),
  },
  castanet: {
    range: 0,
    seconds: 0.12,
    dies: true,
    loud: -4,
    play: (t) => {
      for (const at of [0, 0.014])
        t.ring({ at, hz: 2350, modes: struck.wood, amp: 0.7 })
    },
  },
  triangle: {
    range: 0,
    seconds: 1.2,
    dies: true,
    loud: -7,
    play: (t) =>
      void t.ring({
        hz: 4180,
        modes: [
          [1, 1, 0.4],
          [1.47, 0.6, 0.35],
          [2.06, 0.5, 0.25],
        ],
        amp: 0.5,
      }),
  },
  guiro: {
    range: 0,
    seconds: 0.32,
    dies: true,
    loud: -5,
    play: (t) => {
      for (let i = 0; i < 17; i++)
        t.ring({
          at: 0.012 * i + 0.002 * t.roll(),
          hz: 2300 + 40 * i,
          modes: struck.wood,
          amp: 0.3 + 0.025 * i,
        })
    },
  },
  sleigh: {
    range: 0,
    seconds: 0.45,
    dies: true,
    stereo: true,
    loud: -5,
    play: (t) => {
      for (let i = 0; i < 16; i++)
        t.ring({
          at: t.roll() * 0.05,
          hz: t.roll.of(3900, 7600),
          modes: [
            [1, 1, 0.09],
            [1.53, 0.4, 0.05],
          ],
          amp: 0.12,
          pan: t.roll.side(),
        })
      t.noise({ hz: 8200, q: 1.5, amp: 0.2, decay: 0.03 })
    },
  },
  taiko: {
    range: 0,
    seconds: 1.3,
    dies: true,
    loud: 2,
    stereo: true,
    play: (t) =>
      void t
        .tone({ hz: (s) => 57 + 34 * exp(-s * 26), amp: 1, decay: 0.26 })
        .ring({ hz: 92, modes: struck.skin, amp: 0.5 })
        .noise({ len: 0.14, amp: 0.4, hz: 320, decay: 0.03 })
        .noise({ len: 0.02, amp: 0.5, hz: 2400, decay: 0.005 })
        .drive(1.3)
        .room(0.22, 1.3, 0.6),
  },
  shime: {
    range: 0,
    seconds: 0.25,
    dies: true,
    loud: -3,
    play: (t) =>
      void t
        .tone({ hz: (s) => 500 + 140 * exp(-s * 80), amp: 0.8, decay: 0.04 })
        .ring({ hz: 890, modes: struck.skin, amp: 0.3, len: 0.1 })
        .noise({ len: 0.03, amp: 0.5, hz: 3300, decay: 0.006 }),
  },
  // The little brass gong of a festival.
  kane: {
    range: 0,
    seconds: 0.5,
    dies: true,
    loud: -6,
    play: (t) =>
      void t.ring({
        hz: 2050,
        modes: [
          [1, 1, 0.12],
          [1.52, 0.7, 0.09],
          [2.61, 0.5, 0.06],
          [3.9, 0.3, 0.03],
        ],
        amp: 0.6,
      }),
  },
  gong: {
    range: 0,
    seconds: 3.4,
    dies: true,
    stereo: true,
    loud: 0,
    play: (t) => {
      for (let i = 0; i < 18; i++) {
        const u = t.roll()
        t.tone({
          hz: 92 * (1 + 7 * u * u) * (1 + 0.01 * t.roll()),
          amp: 0.13 / (1 + 2 * u),
          attack: 0.005 + 0.25 * u,
          decay: 1.1 - 0.6 * u,
          pan: t.roll.side() * 0.8,
          phase: t.roll(),
        })
      }
      t.tone({ hz: 92, amp: 0.35, decay: 1.2 })
    },
  },
  march: {
    range: 0,
    seconds: 0.26,
    dies: true,
    loud: -2,
    play: (t) =>
      void t
        .tone({ hz: 335, amp: 0.4, decay: 0.022 })
        .noise({ hz: 3400, pass: 'high', amp: 0.9, decay: 0.045 }),
  },
  // The big drum that somebody has to carry.
  parade: {
    range: 0,
    seconds: 0.9,
    dies: true,
    loud: 2,
    play: (t) =>
      void t
        .tone({ hz: (s) => 62 + 26 * exp(-s * 30), amp: 1, decay: 0.2 })
        .ring({ hz: 78, modes: struck.skin, amp: 0.4 })
        .noise({ len: 0.05, amp: 0.3, hz: 600, decay: 0.012 }),
  },
  stomp: {
    range: 0,
    seconds: 0.4,
    dies: true,
    loud: 1,
    stereo: true,
    play: (t) => {
      for (let i = 0; i < 4; i++)
        t.tone({
          at: 0.012 * t.roll(),
          hz: [110, 50],
          len: 0.2,
          amp: 0.5,
          decay: 0.05,
          pan: t.roll.side(),
        }).noise({
          at: 0.012 * t.roll(),
          len: 0.08,
          hz: 420,
          amp: 0.4,
          decay: 0.02,
          pan: t.roll.side(),
        })
      t.room(0.25, 1)
    },
  },
  tick: {
    range: 0,
    seconds: 0.1,
    dies: true,
    loud: -6,
    play: (t) =>
      void t
        .ring({ hz: 2700, modes: struck.wood, amp: 0.6 })
        .ring({ hz: 1240, modes: struck.wood, amp: 0.3 }),
  },
} satisfies Record<string, Patch>

/** Six cheap oscillators that never agree: the sound of thin bronze. */
function metal(t: Tape, short: number, noise: number) {
  for (const hz of [2050, 3069, 3690, 5227, 8000, 5400])
    t.tone({ hz: hz * 1.2, wave: 'square', amp: 0.16, decay: short })
  t.filter('high', 6800, 0.8)
  t.noise({ hz: 7600, pass: 'high', amp: 0.6, decay: noise, attack: 0.0008 })
}

export type Voice = keyof typeof band
export const patches: Record<Voice, Patch> = band
export const voices = Object.keys(band) as Voice[]
export const isDrum = (v: Voice) => patches[v].range === 0

/** Steps between recordings. A small shift keeps the size of the instrument. */
const STEP = 5
/** The pitches at which an instrument is recorded. */
export function takes(voice: Voice): number[] {
  const { range } = patches[voice]
  if (!range) return [0]
  const list = []
  for (let m = range[0] + 2; m < range[1] + 2; m += STEP) list.push(m)
  return list
}
/** Which recording is nearest to a note. */
export function nearest(voice: Voice, midi: number) {
  const { range } = patches[voice]
  if (!range) return 0
  const n = takes(voice).length
  return min(n - 1, max(0, Math.round((midi - range[0] - 2) / STEP)))
}
export type { Moving }
