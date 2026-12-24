import {
  applause,
  bubbles,
  debris,
  people,
  solo,
  splash,
  thump,
  whoosh,
} from './craft'
import { line, semitones, type Tape, TAU } from './dsp'
import { struck } from './instruments'
import type { Recipe } from './recipes'

const { sin, exp, max, abs } = Math

/** A small bird sings a phrase of its own. */
function bird(t: Tape, at: number, amp: number, pan: number) {
  const { roll } = t
  const hz = roll.of(2600, 5200)
  const n = 2 + Math.floor(roll() * 5)
  const step = roll.of(0.07, 0.15)
  const way = roll.of(0.75, 1.35)
  for (let i = 0; i < n; i++)
    t.tone({
      at: at + i * step,
      len: step * 0.75,
      hz: [hz * roll.of(0.95, 1.05), hz * way],
      amp: amp * roll.of(0.5, 1),
      attack: 0.01,
      release: 0.02,
      pan,
    })
}
function gullCry(t: Tape, at: number, hz: number, amp: number, pan: number) {
  t.voice({
    at,
    len: 0.34,
    hz: line([0, hz * 0.8], [0.1, hz * 1.15], [0.34, hz * 0.72]),
    say: 'iea',
    head: 1.6,
    amp,
    rough: 0.35,
    breath: 0.25,
    attack: 0.02,
    release: 0.08,
    pan,
  })
}
/** Slow air. `beat` seconds make one gust. */
function breeze(t: Tape, hz: number, amp: number, beat: number) {
  t.noise({
    hz: (s) => hz * (1 + 0.35 * sin((TAU * s) / beat)),
    q: 0.6,
    amp: (s) => amp * (0.65 + 0.35 * sin((TAU * s) / beat)),
    pan: -0.4,
  })
  t.noise({
    hz: (s) => hz * 1.7 * (1 + 0.3 * sin((TAU * s) / beat + 2)),
    q: 0.6,
    amp: (s) => amp * 0.6 * (0.6 + 0.4 * sin((TAU * s) / beat + 2)),
    pan: 0.4,
  })
}
function crickets(t: Tape, amp: number) {
  for (const [hz, rate, pan] of [
    [4350, 2.2, -0.7],
    [4780, 1.7, 0.6],
    [5230, 2.9, 0.1],
  ])
    t.tone({
      hz,
      amp: (s) =>
        amp * max(0, sin(TAU * rate * s)) * (0.5 + 0.5 * sin(TAU * 31 * s)),
      pan,
    })
}

const bed = (
  make: (t: Tape) => void,
  loud = -14,
  seconds = 9,
  rate = 22050,
): Recipe => ({
  seconds,
  loud,
  rate,
  loop: true,
  stereo: true,
  bus: 'ambience',
  make: (t) => {
    make(t)
    t.endless(1)
  },
})

/** Things on the course, and the air of each place. */
export const world = {
  trainHorn: {
    seconds: 2.1,
    loud: 0,
    stereo: true,
    gap: 20,
    duck: 0.7,
    make: (t) => {
      for (const [i, hz] of [311, 370, 415, 494, 622].entries())
        t.tone({
          at: 0.02 * i,
          len: 1.7,
          hz: (s) => hz * (1 - 0.05 * exp(-s * 18)),
          wave: 'saw',
          amp: 0.16,
          attack: 0.06,
          release: 0.2,
          pan: i * 0.3 - 0.6,
        })
      t.body([[700, 1.4, 0.6]], 0.7)
        .filter('low', 3600)
        .drive(1.5)
      t.room(0.35, 2.2, 0.6)
    },
  },
  trainPass: {
    seconds: 3.4,
    loud: -1,
    stereo: true,
    rate: 32000,
    gap: 2,
    make: (t) => {
      const swell = (s: number) => sin((Math.PI * s) / 3.4) ** 1.5
      t.noise({ hz: 130, pass: 'low', q: 1.3, amp: (s) => 1.4 * swell(s) })
      t.noise({
        hz: 650,
        q: 0.7,
        amp: (s) => 0.6 * swell(s),
        pan: (s) => s * 0.6 - 1,
      })
      for (let i = 0; i < 9; i++)
        for (const d of [0, 0.09]) {
          const at = 0.2 + i * 0.36 + d
          t.ring({
            at,
            hz: 190,
            modes: struck.plate,
            amp: 0.8 * swell(at),
            len: 0.3,
            pan: at * 0.6 - 1,
          })
          thump(t, { at, hz: 66, amp: 0.8 * swell(at), fall: 0.05 })
        }
    },
  },
  crossingBell: {
    seconds: 1.9,
    loud: -6,
    stereo: true,
    gap: 1.6,
    make: (t) => {
      for (let i = 0; i < 5; i++)
        t.ring({
          at: i * 0.34,
          hz: i % 2 ? 1240 : 1390,
          modes: struck.bell,
          amp: 0.5,
          len: 0.6,
          pan: i % 2 ? 0.3 : -0.3,
        })
    },
  },
  // Ding ding: hold on, please.
  cableBell: {
    seconds: 1.3,
    loud: -4,
    stereo: true,
    takes: 2,
    gap: 0.8,
    make: (t, i) => {
      for (const at of i ? [0, 0.14, 0.34, 0.48] : [0, 0.17])
        t.ring({ at, hz: 1865, modes: struck.bell, amp: 0.6, len: 0.8 }).ring({
          at,
          hz: 3100,
          modes: struck.tin,
          amp: 0.3,
        })
      t.room(0.2, 1.4)
    },
  },
  honk: {
    seconds: 0.62,
    loud: -3,
    takes: 3,
    gap: 0.5,
    make: (t, i) => {
      for (const at of i === 1 ? [0, 0.22] : [0])
        for (const hz of [349 + 30 * i, 440 + 38 * i])
          t.tone({
            at,
            len: i === 1 ? 0.15 : 0.45,
            hz,
            wave: 'saw',
            amp: 0.3,
            attack: 0.012,
            release: 0.04,
          })
      t.body([[900, 1.6, 0.8]], 0.5)
        .filter('low', 4200)
        .drive(1.6)
    },
  },
  shipHorn: {
    seconds: 3.4,
    loud: -1,
    stereo: true,
    rate: 32000,
    gap: 30,
    duck: 0.7,
    make: (t) => {
      for (const [hz, pan] of [
        [73.4, -0.3],
        [110, 0.3],
        [146.8, 0],
      ])
        t.tone({
          len: 2.6,
          hz,
          wave: 'saw',
          amp: 0.35,
          attack: 0.18,
          release: 0.5,
          pan,
        })
      t.body([[260, 1.4, 0.7]], 0.7)
        .filter('low', 1500)
        .drive(1.6)
      t.room(0.4, 2.6, 0.6)
    },
  },
  moo: {
    seconds: 1.9,
    loud: -3,
    takes: 2,
    bus: 'voices',
    gap: 1.5,
    make: (t, i) =>
      void t
        .voice({
          len: 1.6,
          hz: line([0, 92 + 8 * i], [0.4, 128], [1.1, 138], [1.6, 84]),
          say: 'muuo',
          when: [0, 0.22, 0.75, 1],
          head: 0.62,
          amp: 1,
          rough: 0.35,
          breath: 0.12,
          attack: 0.12,
          release: 0.3,
        })
        .drive(1.3),
  },
  bark: {
    seconds: 0.75,
    loud: -3,
    takes: 3,
    bus: 'voices',
    gap: 0.3,
    make: (t, i) => {
      for (const at of i === 2 ? [0] : [0, 0.27])
        t.voice({
          at,
          len: 0.17,
          hz: line([0, 330 + 40 * i], [0.05, 540], [0.17, 260]),
          say: 'uao',
          head: 1.3,
          amp: 1,
          rough: 0.8,
          breath: 0.6,
          attack: 0.008,
          release: 0.05,
        })
      t.drive(1.5)
    },
  },
  gull: {
    seconds: 1.7,
    loud: -7,
    takes: 3,
    stereo: true,
    bus: 'voices',
    gap: 1,
    make: (t, i) => {
      for (let n = 0; n < 3 + i; n++)
        gullCry(t, n * 0.3, 1150 + 90 * i - 40 * n, 0.8, 0.5 - n * 0.3)
    },
  },
  frog: {
    seconds: 0.8,
    loud: -7,
    takes: 3,
    bus: 'voices',
    gap: 0.3,
    make: (t, i) => {
      // Rib-bit: a comb of clicks through a throat.
      for (const [at, len, hz] of [
        [0, 0.16, 1],
        [0.24, 0.22, 1.25],
      ])
        t.tone({
          at,
          len,
          hz: (150 + 45 * i) * hz,
          wave: 'pulse',
          width: 0.08,
          amp: (s) => 0.6 * (0.4 + 0.6 * max(0, sin(TAU * 46 * s))),
          attack: 0.02,
          release: 0.04,
        })
      t.body(
        [
          [520 + 120 * i, 4, 1.2],
          [1500, 4, 0.7],
        ],
        0.15,
      )
    },
  },
  quack: {
    seconds: 0.85,
    loud: -4,
    takes: 3,
    bus: 'voices',
    gap: 0.4,
    make: (t, i) => {
      for (const at of [0, 0.23, 0.44].slice(0, 1 + i))
        t.voice({
          at,
          len: 0.18,
          hz: line([0, 290], [0.05, 330], [0.18, 215]),
          say: 'ea',
          head: 1.25,
          amp: 1,
          rough: 0.6,
          breath: 0.15,
          attack: 0.012,
          release: 0.04,
        })
      t.body([[1250, 4, 0.9]], 0.6).drive(2.2)
    },
  },
  elk: {
    seconds: 2.2,
    loud: -5,
    bus: 'voices',
    gap: 14,
    make: (t) => {
      t.tone({
        hz: line([0, 420], [0.5, 1050], [0.9, 1560], [1.5, 1480], [2, 620]),
        wave: 'soft',
        amp: 0.6,
        len: 2,
        attack: 0.15,
        release: 0.3,
        vibrato: [7, 0.2],
      })
      t.noise({ hz: 1500, q: 2, amp: 0.2, attack: 0.2, len: 2, release: 0.4 })
      t.room(0.4, 2.4, 0.6)
    },
  },
  eagle: {
    seconds: 1.4,
    loud: -6,
    bus: 'voices',
    gap: 2,
    make: (t) => {
      t.tone({
        hz: line([0, 2500], [0.12, 3300], [1.1, 2100]),
        wave: 'soft',
        fm: [0.5, 1.6],
        amp: 0.5,
        len: 1.1,
        attack: 0.03,
        release: 0.2,
      })
      t.noise({ hz: 3000, q: 2, amp: 0.3, len: 1, attack: 0.03, release: 0.2 })
      t.room(0.35, 2.2, 0.6)
    },
  },
  roar: {
    seconds: 2,
    loud: 1,
    stereo: true,
    bus: 'voices',
    gap: 1.5,
    duck: 0.65,
    make: (t) => {
      for (const pan of [-0.4, 0.4])
        t.voice({
          len: 1.7,
          hz: line([0, 75], [0.35, 125], [1.1, 105], [1.7, 60]),
          say: 'oaao',
          head: 0.7,
          amp: 0.8,
          rough: 0.95,
          breath: 0.6,
          attack: 0.08,
          release: 0.4,
          pan,
        })
      t.drive(2.4)
      t.room(0.3, 2, 0.6)
    },
  },
  /** A tree trunk, an orange as big as a car, a suitcase. */
  thud: {
    seconds: 0.8,
    loud: -2,
    takes: 3,
    stereo: true,
    gap: 0.12,
    make: (t, i) => {
      thump(t, { hz: 47 + 6 * i, amp: 1.3, fall: 0.11 })
      t.noise({ hz: 330, amp: 0.8, decay: 0.05, len: 0.3 })
      debris(t, { at: 0.02, len: 0.4, n: 8, hz: [200, 900], amp: 0.4 })
    },
  },
  stamp: {
    seconds: 0.95,
    loud: -1,
    takes: 2,
    stereo: true,
    gap: 0.25,
    make: (t, i) => {
      t.noise({ len: 0.22, hz: [2600, 1100], amp: 0.4, attack: 0.03 })
      thump(t, { at: 0.2, hz: 50 + 5 * i, amp: 1.2, fall: 0.09 })
      t.ring({ at: 0.2, hz: 235 + 20 * i, modes: struck.plate, amp: 0.7 })
      t.noise({
        at: 0.3,
        len: 0.55,
        hz: 4600,
        amp: 0.4,
        attack: 0.02,
        decay: 0.14,
      })
      t.drive(1.4)
    },
  },
  geyser: {
    seconds: 2,
    loud: -1,
    stereo: true,
    gap: 1,
    make: (t) => {
      t.noise({ hz: [900, 3800], q: 0.6, amp: 1.1, attack: 0.1, decay: 0.6 })
      t.noise({ hz: 160, pass: 'low', amp: 1, attack: 0.05, decay: 0.4 })
      bubbles(t, { len: 1.4, n: 26, hz: [300, 1800], amp: 0.3 })
    },
  },
  sprinkler: {
    seconds: 1.6,
    loud: -9,
    loop: true,
    stereo: true,
    make: (t) => {
      for (let i = 0; i < 12; i++)
        t.noise({
          at: i / 7.5,
          len: 0.1,
          hz: 3600,
          q: 0.9,
          amp: 0.8,
          attack: 0.012,
          decay: 0.03,
          pan: i / 6 - 1,
        })
      t.noise({ hz: 6400, q: 0.7, amp: 0.3 })
    },
  },
  gust: {
    seconds: 2.6,
    loud: -4,
    stereo: true,
    takes: 2,
    gap: 1,
    make: (t, i) => {
      whoosh(t, {
        len: 2.5,
        from: 330 + 80 * i,
        to: 900,
        amp: 1.2,
        peak: 0.45,
        pan: i ? [0.8, -0.8] : [-0.8, 0.8],
      })
      t.noise({
        hz: line([0, 700], [1.1, 1250], [2.5, 600]),
        q: 9,
        amp: (s) => 0.4 * sin((Math.PI * s) / 2.6) ** 2,
      })
    },
  },
  saw: {
    seconds: 1.6,
    loud: -6,
    loop: true,
    make: (t) => {
      t.tone({ hz: 218, wave: 'saw', amp: 0.2, fm: [2.5, 2] }).tone({
        hz: 1090,
        wave: 'saw',
        amp: 0.14,
        fm: [0.5, 1],
      })
      t.noise({
        hz: 4600,
        q: 0.9,
        amp: (s) => 0.6 * (0.7 + 0.3 * sin(TAU * 25 * s)),
      })
    },
  },
  // Thoomp. Ninety miles an hour.
  pitcher: {
    seconds: 0.7,
    loud: -3,
    takes: 2,
    gap: 0.3,
    make: (t, i) => {
      t.tone({ hz: [230 + 20 * i, 80], amp: 1.1, len: 0.14, decay: 0.045 })
      t.noise({ len: 0.18, hz: 900, amp: 0.7, decay: 0.035 })
      t.comb(1 / 160, 0.55, 0.4)
      whoosh(t, {
        at: 0.03,
        len: 0.5,
        from: 1900,
        to: 700,
        amp: 0.6,
        peak: 0.15,
      })
    },
  },
  siren: {
    seconds: 2.4,
    loud: -4,
    stereo: true,
    gap: 2,
    make: (t) => {
      t.tone({
        hz: (s) => 620 + 260 * (0.5 - 0.5 * Math.cos(TAU * 1.25 * s)),
        wave: 'saw',
        amp: 0.35,
        len: 2.2,
        attack: 0.06,
        release: 0.25,
      })
      t.body([[1100, 1.4, 0.6]], 0.6).filter('low', 3800)
      t.room(0.25, 1.6)
    },
  },
  jetPass: {
    seconds: 4.4,
    loud: 0,
    stereo: true,
    rate: 32000,
    gap: 3,
    duck: 0.7,
    make: (t) => {
      const near = (s: number) => 1 / (1 + ((s - 1.9) / 0.75) ** 2)
      const way = (s: number) => Math.atan((s - 1.9) * 2.4) / 1.5
      t.noise({
        hz: (s) => 850 - 480 * way(s),
        q: 0.6,
        amp: (s) => 1.4 * near(s),
        pan: way,
      })
      t.noise({
        hz: 150,
        pass: 'low',
        q: 1.2,
        amp: (s) => 1.3 * near(s - 0.25),
        pan: way,
      })
      t.tone({
        hz: (s) => 2350 * (1 - 0.13 * way(s)),
        wave: 'soft',
        amp: (s) => 0.16 * near(s + 0.3),
        pan: way,
        vibrato: [11, 0.1],
      })
      t.drive(1.3)
    },
  },
  // Whatever is big and goes by quickly.
  passBy: {
    seconds: 1,
    loud: -5,
    stereo: true,
    takes: 2,
    gap: 0.3,
    make: (t, i) =>
      whoosh(t, {
        len: 0.9,
        from: 1500,
        to: 420,
        amp: 1,
        peak: 0.4,
        pan: i ? [0.9, -0.9] : [-0.9, 0.9],
      }),
  },
  steam: {
    seconds: 1.3,
    loud: -6,
    takes: 2,
    gap: 0.3,
    make: (t, i) => {
      t.noise({ hz: 4800, q: 0.7, amp: 1, attack: 0.03, decay: 0.32 })
      if (i)
        for (const hz of [880, 1108, 1318])
          t.tone({
            hz: (s) => hz * (1 - 0.1 * exp(-s * 20)),
            wave: 'soft',
            amp: 0.2,
            len: 0.9,
            attack: 0.05,
            release: 0.3,
          })
    },
  },
  toot: {
    // A toy train with a big opinion of itself.
    seconds: 0.95,
    loud: -4,
    gap: 1,
    make: (t) => {
      for (const at of [0, 0.32])
        for (const hz of [932, 1175])
          t.tone({
            at,
            len: at ? 0.5 : 0.2,
            hz,
            wave: 'soft',
            amp: 0.4,
            attack: 0.02,
            release: 0.07,
          }).noise({
            at,
            len: at ? 0.5 : 0.2,
            hz: 2600,
            amp: 0.14,
            attack: 0.02,
            release: 0.07,
          })
    },
  },
  gong: {
    seconds: 3.4,
    loud: -2,
    stereo: true,
    gap: 3,
    tuned: true,
    make: (t) => solo(t, 'gong', 0, { len: 3.4 }),
  },
  drum: {
    seconds: 1.2,
    loud: -2,
    stereo: true,
    takes: 2,
    gap: 0.12,
    make: (t, i) => solo(t, 'taiko', 0, { len: 1.2, amp: 1 - 0.1 * i }),
  },
  koi: {
    seconds: 1.1,
    loud: -4,
    stereo: true,
    takes: 2,
    gap: 0.3,
    make: (t, i) => {
      t.noise({ len: 0.05, hz: 1100, amp: 0.8, decay: 0.014 })
      splash(t, { at: 0.02, size: 0.75 + 0.1 * i })
    },
  },
  // The machine takes a photo of everyone at the worst moment.
  shutter: {
    seconds: 0.5,
    loud: -7,
    stereo: true,
    gap: 0.4,
    make: (t) => {
      for (const at of [0, 0.07])
        t.ring({
          at,
          hz: at ? 2300 : 3100,
          modes: struck.wood,
          amp: 0.9,
        }).noise({ at, len: 0.03, hz: 5200, amp: 0.6, decay: 0.006 })
      t.tone({ at: 0.1, hz: [5200, 9000], amp: 0.06, len: 0.35 })
    },
  },
  firework: {
    seconds: 2.6,
    loud: -2,
    stereo: true,
    takes: 3,
    gap: 0.2,
    make: (t, i) => {
      t.tone({
        hz: [620, 1900 + 200 * i],
        amp: 0.12,
        len: 0.6,
        vibrato: [19, 0.4],
        release: 0.05,
      })
      t.tone({
        at: 0.62,
        hz: (s) => 50 + 110 * exp(-s * 18),
        amp: 1,
        decay: 0.16,
        len: 0.9,
      })
      t.noise({ at: 0.62, hz: [1800, 300], amp: 1, decay: 0.12, len: 0.9 })
      for (let n = 0; n < 60; n++)
        t.noise({
          at: 0.8 + 1.3 * t.roll() ** 1.3,
          len: 0.014,
          hz: t.roll.of(2500, 8500),
          q: 1.3,
          amp: 0.7 * t.roll(),
          decay: 0.003,
          pan: t.roll.side(),
        })
      t.room(0.3, 2.2, 0.55)
    },
  },
  // Coloured lights buzz, bells shake: December.
  sleighBells: {
    seconds: 1.4,
    loud: -8,
    stereo: true,
    tuned: true,
    takes: 2,
    gap: 0.2,
    make: (t, i) => {
      for (let n = 0; n < (i ? 9 : 4); n++)
        solo(t, 'sleigh', 0, {
          at: n * 0.125,
          amp: n % 2 ? 0.55 : 1,
          len: 0.45,
        })
    },
  },

  // What each surface says to a tyre. They go round for ever.
  onRoad: {
    seconds: 2.2,
    loud: -12,
    loop: true,
    stereo: true,
    rate: 32000,
    make: (t) => {
      t.noise({ hz: 210, q: 0.8, amp: 0.9 })
      t.noise({ hz: 860, q: 0.6, amp: 0.5, pan: -0.4 })
      t.noise({ hz: 1900, q: 0.6, amp: 0.25, pan: 0.4 })
      t.endless(0.4)
    },
  },
  onDirt: {
    seconds: 2.4,
    loud: -8,
    loop: true,
    stereo: true,
    make: (t) => {
      t.noise({
        hz: 260,
        q: 0.7,
        amp: (s) => 0.8 * (0.7 + 0.3 * sin(TAU * 11 * s)),
      })
      t.noise({ hz: 1400, q: 0.6, amp: 0.35 })
      for (let i = 0; i < 320; i++)
        t.noise({
          at: t.roll() * 2.35,
          len: 0.012,
          hz: t.roll.of(900, 5200),
          q: 1.6,
          amp: 1.2 * t.roll() ** 2,
          decay: 0.003,
          pan: t.roll.side(),
        })
      t.endless(0.3)
    },
  },
  onGrass: {
    seconds: 2.4,
    loud: -9,
    loop: true,
    stereo: true,
    rate: 32000,
    make: (t) => {
      t.noise({
        hz: 330,
        q: 0.7,
        amp: (s) => 0.7 * (0.75 + 0.25 * sin(TAU * 7.5 * s)),
      })
      t.noise({
        hz: 3300,
        q: 0.6,
        amp: (s) => 0.5 * (0.6 + 0.4 * abs(sin(TAU * 6 * s))),
        pan: 0.3,
      })
      t.noise({
        hz: 5200,
        q: 0.7,
        amp: (s) => 0.3 * (0.6 + 0.4 * abs(sin(TAU * 4.5 * s))),
        pan: -0.3,
      })
      t.endless(0.4)
    },
  },
  onIce: {
    seconds: 2.4,
    loud: -11,
    loop: true,
    stereo: true,
    make: (t) => {
      t.noise({ hz: 5400, q: 1.4, amp: 0.6 })
      t.noise({
        hz: 2100,
        q: 3,
        amp: (s) => 0.4 * (0.6 + 0.4 * sin(TAU * 3 * s)),
      })
      t.noise({ hz: 240, q: 0.8, amp: 0.5 })
      t.endless(0.4)
    },
  },
  onWater: {
    seconds: 2.4,
    loud: -7,
    loop: true,
    stereo: true,
    make: (t) => {
      t.noise({
        hz: 1500,
        q: 0.5,
        amp: (s) => 0.8 * (0.75 + 0.25 * sin(TAU * 5 * s)),
      })
      t.noise({ hz: 5200, q: 0.6, amp: 0.4 })
      bubbles(t, { len: 2.1, n: 50, hz: [500, 2400], amp: 0.2 })
      t.endless(0.4)
    },
  },
  // Planks: one knock for every board.
  onWood: {
    seconds: 1.5,
    loud: -8,
    loop: true,
    stereo: true,
    rate: 32000,
    make: (t) => {
      for (let i = 0; i < 18; i++) {
        const at = i / 12
        t.ring({
          at,
          hz: 128 + 26 * t.roll(),
          modes: struck.wood,
          amp: 1.1,
          len: 0.12,
          pan: i % 2 ? 0.35 : -0.35,
        })
        t.noise({ at, len: 0.03, hz: 520, amp: 0.6, decay: 0.009 })
      }
      t.noise({ hz: 190, q: 0.8, amp: 0.7 })
      t.noise({ hz: 1100, q: 0.6, amp: 0.2 })
    },
  },
  onMetal: {
    seconds: 1.6,
    loud: -9,
    loop: true,
    stereo: true,
    make: (t) => {
      t.noise({ hz: 420, q: 5, amp: 0.8 })
        .noise({ hz: 1180, q: 7, amp: 0.5 })
        .noise({ hz: 170, q: 0.8, amp: 0.8 })
      for (let i = 0; i < 16; i++)
        t.ring({
          at: i / 10,
          hz: 300 + 40 * t.roll(),
          modes: struck.plate,
          amp: 0.3,
          len: 0.12,
          pan: i % 2 ? 0.4 : -0.4,
        })
    },
  },
  onCarpet: {
    seconds: 2.4,
    loud: -13,
    loop: true,
    stereo: true,
    rate: 22050,
    make: (t) => {
      t.noise({ hz: 210, pass: 'low', amp: 0.9 }).noise({
        hz: 900,
        q: 0.6,
        amp: 0.25,
      })
      t.endless(0.4)
    },
  },
  wind: {
    seconds: 3.4,
    loud: -8,
    loop: true,
    stereo: true,
    rate: 32000,
    make: (t) => {
      t.noise({
        hz: (s) => 520 + 90 * sin((TAU * s) / 1.5),
        q: 0.8,
        amp: (s) => 1 * (0.8 + 0.2 * sin((TAU * s) / 0.75)),
        pan: -0.5,
      })
      t.noise({
        hz: (s) => 760 + 130 * sin((TAU * s) / 1 + 2),
        q: 0.8,
        amp: (s) => 0.8 * (0.8 + 0.2 * sin((TAU * s) / 0.6 + 1)),
        pan: 0.5,
      })
      t.noise({ hz: 2600, q: 0.6, amp: 0.2 })
      t.endless(0.4)
    },
  },
  // Under water nothing is loud and everything is near.
  under: {
    seconds: 5,
    loud: -9,
    loop: true,
    stereo: true,
    rate: 22050,
    make: (t) => {
      t.noise({
        hz: 170,
        pass: 'low',
        q: 1.4,
        amp: (s) => 1 * (0.7 + 0.3 * sin((TAU * s) / 2.3)),
      })
      t.noise({
        hz: (s) => 420 + 160 * sin((TAU * s) / 4.6),
        q: 2,
        amp: 0.4,
        pan: (s) => 0.6 * sin((TAU * s) / 4.6),
      })
      bubbles(t, { len: 4.4, n: 60, hz: [220, 1100], amp: 0.3 })
      t.endless(0.4)
    },
  },
  // A flame behind the kart, for as long as it burns.
  burn: {
    seconds: 1.8,
    loud: -8,
    loop: true,
    stereo: true,
    rate: 32000,
    make: (t) => {
      t.noise({
        hz: 190,
        pass: 'low',
        q: 1.3,
        amp: (s) =>
          1.3 * (0.7 + 0.3 * sin(TAU * 26 * s + 2 * sin(TAU * 5 * s))),
      })
      t.noise({
        hz: 1250,
        q: 0.7,
        amp: (s) => 0.7 * (0.75 + 0.25 * sin(TAU * 17 * s)),
      })
      t.noise({ hz: 3600, q: 0.7, amp: 0.3 })
      t.drive(1.4)
      t.endless(0.3)
    },
  },
  // A star on wheels.
  shine: {
    seconds: 1.92,
    loud: -8,
    loop: true,
    stereo: true,
    tuned: true,
    make: (t) => {
      for (let i = 0; i < 24; i++) {
        const m = 72 + [0, 4, 7, 12, 16, 12, 7, 4][i % 8] + (i % 16 < 8 ? 0 : 5)
        t.ring({
          at: i * 0.08,
          hz: 440 * semitones(m - 69),
          modes: struck.glock,
          amp: 0.4,
          len: 0.28,
          pan: sin(i) * 0.7,
        })
      }
      t.noise({
        hz: 7600,
        q: 1.4,
        amp: (s) => 0.3 * (0.6 + 0.4 * sin(TAU * 6.25 * s)),
      })
    },
  },

  // The air of each place.
  bedTown: bed((t) => {
    breeze(t, 420, 0.5, 4)
    for (let i = 0; i < 9; i++) bird(t, t.roll() * 8, 0.2, t.roll.side())
    // Somebody far away mows the lawn on Christmas Eve.
    t.tone({
      hz: 83,
      wave: 'saw',
      amp: (s) => 0.05 * (0.7 + 0.3 * sin((TAU * s) / 4)),
      pan: 0.8,
    })
  }),
  bedGrove: bed((t) => {
    breeze(t, 520, 0.6, 4)
    crickets(t, 0.05)
    for (let i = 0; i < 14; i++) bird(t, t.roll() * 8, 0.22, t.roll.side())
  }),
  bedFrost: bed((t) => {
    breeze(t, 760, 0.6, 2.67)
    t.noise({
      hz: 1900,
      q: 9,
      amp: (s) => 0.24 * (0.5 + 0.5 * sin((TAU * s) / 4)),
    })
    // A wind machine turns over the trees.
    t.noise({
      hz: 130,
      q: 1,
      amp: (s) => 0.9 * max(0, sin(TAU * 4.5 * s)) ** 2,
    })
  }),
  bedFactory: bed((t) => {
    t.noise({ hz: 160, q: 1.2, amp: 0.8 })
    t.noise({ hz: 700, q: 0.7, amp: 0.3 })
    t.tone({ hz: 50, wave: 'saw', amp: 0.1 }).tone({
      hz: 149.5,
      wave: 'saw',
      amp: 0.06,
    })
    for (let i = 0; i < 24; i++)
      t.ring({
        at: i * 0.375,
        hz: i % 4 ? 640 : 300,
        modes: struck.tin,
        amp: i % 4 ? 0.14 : 0.3,
        len: 0.2,
        pan: i % 2 ? 0.6 : -0.6,
      })
    t.room(0.4, 1.8)
  }, -12),
  bedForest: bed((t) => {
    // The falls are never far.
    t.noise({ hz: 220, pass: 'low', q: 0.8, amp: 0.8 })
    t.noise({ hz: 1100, q: 0.5, amp: 0.6 })
    for (let i = 0; i < 8; i++) bird(t, t.roll() * 8, 0.3, t.roll.side())
  }, -13),
  bedCity: bed((t) => {
    t.noise({ hz: 170, pass: 'low', amp: 0.8 })
    t.noise({
      hz: 640,
      q: 0.6,
      amp: (s) => 0.4 * (0.7 + 0.3 * sin((TAU * s) / 4)),
    })
    for (const [at, pan] of [
      [1.2, -0.7],
      [5.6, 0.7],
    ])
      t.ring({ at, hz: 1865, modes: struck.bell, amp: 0.05, pan }).ring({
        at: at + 0.2,
        hz: 1865,
        modes: struck.bell,
        amp: 0.05,
        pan,
      })
    for (let i = 0; i < 3; i++)
      t.tone({
        at: 0.8 + 2.6 * i,
        len: 0.4,
        hz: 392,
        wave: 'saw',
        amp: 0.02,
        attack: 0.05,
        release: 0.1,
        pan: t.roll.side(),
      })
  }),
  bedMarket: bed((t) => {
    people(t, {
      len: 8.5,
      n: 26,
      tune: (s) => 1 + 0.18 * sin(7 * s),
      say: 'aeoiaeuoaeiaoe',
      late: 3,
      amp: 0.7,
      rough: 0.2,
    })
    t.noise({ hz: 700, q: 0.6, amp: 0.4 })
    for (let i = 0; i < 9; i++)
      solo(t, 'shime', 0, { at: i, amp: 0.1, pan: 0.6 })
    for (let i = 0; i < 26; i++)
      t.noise({
        at: t.roll() * 8.5,
        len: 0.3,
        hz: 5600,
        amp: 0.2 * t.roll(),
        attack: 0.05,
        decay: 0.1,
        pan: -0.6,
      })
  }, -13),
  bedFog: bed((t) => {
    breeze(t, 380, 0.8, 4)
    t.tone({
      at: 1,
      len: 2.4,
      hz: 87,
      wave: 'saw',
      amp: 0.13,
      attack: 0.3,
      release: 0.7,
      pan: -0.5,
    })
    t.tone({
      at: 5.2,
      len: 1.8,
      hz: 65,
      wave: 'saw',
      amp: 0.13,
      attack: 0.3,
      release: 0.6,
      pan: 0.6,
    })
    t.filter('low', 1600)
    for (const at of [2.6, 7]) gullCry(t, at, 1200, 0.1, 0.5)
  }, -12),
  bedSea: bed((t) => {
    for (const [d, pan] of [
      [0, -0.4],
      [2, 0.4],
    ])
      t.noise({
        hz: (s) => 700 + 500 * sin((TAU * (s + d)) / 4),
        q: 0.5,
        amp: (s) => 0.8 * (0.5 + 0.5 * sin((TAU * (s + d)) / 4)) ** 1.6,
        pan,
      })
    for (let i = 0; i < 6; i++)
      gullCry(t, 0.4 + 1.3 * i, t.roll.of(1050, 1400), 0.12, t.roll.side())
  }, -13),
  bedPier: bed((t) => {
    t.noise({
      hz: 700,
      q: 0.5,
      amp: (s) => 0.5 * (0.6 + 0.4 * sin((TAU * s) / 4)),
    })
    people(t, {
      len: 8.5,
      n: 18,
      tune: (s) => 1 + 0.2 * sin(6 * s),
      say: 'eaoieaeoiae',
      late: 4,
      amp: 0.5,
      kids: 0.7,
    })
    for (let i = 0; i < 24; i++)
      t.tone({
        at: i * 0.375,
        len: 0.3,
        hz: 523.25 * semitones([0, 4, 7, 4, 5, 9, 12, 9][i % 8]),
        wave: 'soft',
        amp: 0.035,
        attack: 0.02,
        release: 0.05,
        pan: 0.7,
      })
  }, -13),
  bedAirport: bed((t) => {
    t.noise({ hz: 200, pass: 'low', amp: 0.8 })
    t.noise({
      hz: 1500,
      q: 0.6,
      amp: (s) => 0.5 * (0.6 + 0.4 * sin((TAU * s) / 8)),
    })
    t.tone({ hz: 1480, wave: 'soft', amp: 0.02, vibrato: [3, 0.1] })
  }, -13),
  bedCabin: bed(
    (t) => {
      t.noise({ hz: 230, pass: 'low', q: 1.2, amp: 1 })
      t.noise({ hz: 900, q: 0.6, amp: 0.4 })
      t.tone({ at: 1, hz: 659, amp: 0.1, decay: 0.4 }).tone({
        at: 1.35,
        hz: 523,
        amp: 0.1,
        decay: 0.5,
      })
    },
    -12,
    6,
  ),
  bedSpace: bed((t) => {
    for (const [hz, a, w] of [
      [55, 0.4, 0.125],
      [82.5, 0.24, 0.25],
      [110.6, 0.18, 0.125],
      [331, 0.05, 0.375],
    ])
      t.tone({
        hz,
        wave: 'soft',
        amp: (s) => a * (0.6 + 0.4 * sin(TAU * w * s)),
        pan: (s) => 0.6 * sin(TAU * w * s),
      })
    for (const at of [1.3, 5.1])
      t.tone({ at, len: 0.09, hz: 1980, amp: 0.05, pan: 0.6 }).tone({
        at: at + 0.35,
        len: 0.09,
        hz: 1980,
        amp: 0.02,
        pan: -0.6,
      })
    t.filter('low', 2400)
  }, -13),
  bedStadium: bed(
    (t) => {
      people(t, {
        len: 9,
        n: 44,
        tune: (s) => 1.05 + 0.12 * sin(1.4 * s),
        say: 'aoaeoaoae',
        late: 3,
        amp: 0.8,
        breath: 0.5,
      })
      t.noise({ hz: 650, q: 0.5, amp: 0.8 })
      applause(t, { at: 2, len: 5, n: 5, amp: 0.4, swell: 2 })
      t.room(0.35, 2.2, 0.6)
    },
    -11,
    10,
  ),
  bedPark: bed((t) => {
    breeze(t, 480, 0.4, 4)
    for (let i = 0; i < 7; i++) bird(t, t.roll() * 8, 0.2, t.roll.side())
    for (let i = 0; i < 8; i++)
      t.voice({
        at: t.roll() * 7.5,
        len: 0.4,
        hz: [t.roll.of(420, 600), t.roll.of(350, 620)],
        say: 'ea',
        head: 1.4,
        amp: 0.07,
        pan: t.roll.side(),
      })
    t.room(0.2, 1.5)
  }),
  bedHome: bed((t) => {
    // A clock, a fridge, and somebody who does the dishes next door.
    for (let i = 0; i < 9; i++)
      solo(t, 'tick', 0, { at: i, amp: 0.3, pan: -0.6 })
    for (let i = 0; i < 8; i++)
      solo(t, 'tick', 0, { at: i + 0.5, amp: 0.2, pan: -0.6 })
    t.tone({ hz: 100, amp: 0.1 }).tone({ hz: 200, amp: 0.04 })
    t.noise({ hz: 300, pass: 'low', amp: 0.4 })
    for (let i = 0; i < 6; i++)
      t.ring({
        at: t.roll() * 8,
        hz: t.roll.of(1400, 2600),
        modes: struck.glass,
        amp: 0.05,
        pan: 0.8,
      })
  }, -18),
  bedGarden: bed((t) => {
    // At the height of an ant every insect is an engine.
    crickets(t, 0.08)
    for (const [hz, at, pan] of [
      [178, 1, -1],
      [225, 4.2, 1],
      [205, 6.4, -1],
    ])
      t.tone({
        at,
        len: 1.9,
        hz: (s) => hz * (1.08 - 0.1 * s),
        wave: 'saw',
        amp: (s) => 0.2 * sin((Math.PI * s) / 1.9) ** 2,
        pan: (s) => pan * (1 - 1.1 * s),
      })
    breeze(t, 900, 0.4, 4)
  }, -13),
  bedDrain: bed((t) => {
    t.noise({ hz: 300, q: 2, amp: 0.5 })
    t.noise({ hz: 1400, q: 0.7, amp: 0.3 })
    bubbles(t, { len: 8, n: 60, hz: [700, 2600], amp: 0.3 })
    t.comb(0.021, 0.6, 0.4)
    t.room(0.5, 2)
  }, -12),
  bedCreek: bed((t) => {
    t.noise({ hz: 900, q: 0.5, amp: 0.5 })
    bubbles(t, { len: 8.6, n: 260, hz: [450, 2200], amp: 0.22 })
    for (let i = 0; i < 5; i++) bird(t, t.roll() * 8, 0.15, t.roll.side())
  }, -13),
  bedFire: bed((t) => {
    t.noise({
      hz: 150,
      pass: 'low',
      amp: (s) =>
        0.8 * (0.7 + 0.3 * sin(TAU * 1.5 * s + 2 * sin(TAU * 0.5 * s))),
    })
    for (let i = 0; i < 130; i++)
      t.noise({
        at: t.roll() * 8.9,
        len: 0.02,
        hz: t.roll.of(700, 5200),
        q: 1.3,
        amp: 1.1 * t.roll() ** 3,
        decay: 0.003,
        pan: t.roll.side(),
      })
    for (let i = 0; i < 9; i++)
      solo(t, 'tick', 0, { at: i, amp: 0.14, pan: 0.7 })
  }, -15),
  bedSnow: bed((t) => {
    breeze(t, 900, 0.4, 4)
    for (const [i, m] of [84, 91, 88, 96, 86].entries())
      t.ring({
        at: 0.6 + 1.6 * i,
        hz: 440 * semitones(m - 69),
        modes: struck.glass,
        amp: 0.05,
        pan: t.roll.side(),
      })
    t.room(0.3, 1.6, 0.2)
  }, -17),
} satisfies Record<string, Recipe>
