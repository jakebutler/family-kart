import { applause, glitter, note, solo, thump, whoosh } from './craft'
import { line, semitones, type Tape, TAU } from './dsp'
import { struck } from './instruments'
import type { Recipe } from './recipes'

const { sin, exp } = Math

/** Paper that slides, bends or tears: many small cracks, one after another. */
function rustle(
  t: Tape,
  o: {
    at?: number
    len: number
    n: number
    hz: [from: number, to: number]
    amp?: number
    /** Where from and where to, left to right. */
    pan?: [number, number]
    /** 1 is even; more of them come early if it is higher. */
    rush?: number
  },
) {
  const { at = 0, len, n, hz, amp = 1, pan = [-0.5, 0.5], rush = 1 } = o
  for (let i = 0; i < n; i++) {
    const u = ((i + t.roll()) / n) ** rush
    t.noise({
      at: at + len * u,
      len: 0.03,
      hz: hz[0] * (hz[1] / hz[0]) ** u * t.roll.of(0.8, 1.25),
      q: 1.1,
      amp: amp * t.roll.of(0.3, 1.1),
      decay: 0.006,
      pan: pan[0] + (pan[1] - pan[0]) * u + 0.25 * t.roll.side(),
    })
  }
}
/** Knuckles on a toy box. */
const knock = (t: Tape, at: number, hz: number, amp: number, pan = 0) =>
  t
    .ring({ at, hz, modes: struck.wood, amp, pan, len: 0.3 })
    .noise({ at, len: 0.02, hz: hz * 2, amp: amp * 0.3, decay: 0.005, pan })
/** One bell of the tree. Notes as in MIDI. */
const bell = (t: Tape, at: number, midi: number, amp: number, pan = 0) =>
  t.ring({
    at,
    hz: 440 * semitones(midi - 69),
    modes: struck.glock,
    amp,
    pan,
  })

/** What a driver says on climbing out of the box. In the order of `drivers`. */
const greetings: ((t: Tape) => unknown)[] = [
  // A fox yips.
  (t) => {
    for (const [at, k] of [
      [0, 1],
      [0.2, 1.18],
    ])
      t.voice({
        at,
        len: 0.16,
        hz: [560 * k, 860 * k],
        say: 'ia',
        head: 1.35,
        rough: 0.2,
      })
  },
  // A rabbit cannot wait.
  (t) => {
    for (let i = 0; i < 4; i++)
      t.voice({
        at: i * 0.11,
        len: 0.09,
        hz: [820 + 70 * i, 1040 + 90 * i],
        say: 'i',
        head: 1.5,
        amp: 0.7,
      })
  },
  // A bear is pleased to be here.
  (t) =>
    t.voice({
      len: 0.7,
      hz: line([0, 96], [0.25, 150], [0.7, 88]),
      say: 'uoau',
      head: 0.8,
      rough: 0.45,
      attack: 0.06,
      release: 0.2,
    }),
  // A small dragon, and a puff of smoke.
  (t) => {
    t.voice({
      len: 0.4,
      hz: line([0, 240], [0.18, 390], [0.4, 260]),
      say: 'oa',
      head: 1.2,
      rough: 0.6,
    })
    t.noise({ at: 0.42, len: 0.3, hz: [900, 2600], amp: 0.5, decay: 0.08 })
  },
  // A puppy.
  (t) => {
    for (const at of [0, 0.21])
      t.voice({
        at,
        len: 0.13,
        hz: [470, 300],
        say: 'ao',
        head: 1.3,
        rough: 0.5,
        attack: 0.008,
      })
  },
  // A cow, politely.
  (t) =>
    t.voice({
      len: 0.8,
      hz: line([0, 150], [0.3, 205], [0.8, 140]),
      say: 'uuou',
      head: 0.85,
      rough: 0.2,
      attack: 0.1,
      release: 0.2,
    }),
  // A lucky cat, and her bell.
  (t) => {
    t.voice({
      len: 0.42,
      hz: line([0, 620], [0.14, 900], [0.42, 700]),
      say: 'ia',
      head: 1.45,
    })
    bell(t, 0.4, 96, 0.35, 0.2)
  },
  // Jojo had been asleep.
  (t) =>
    t.voice({
      len: 0.85,
      hz: line([0, 330], [0.3, 480], [0.85, 270]),
      say: 'miau',
      when: [0, 0.2, 0.55, 1],
      head: 1.15,
      rough: 0.25,
      attack: 0.08,
      release: 0.25,
      vibrato: [22, 0.5],
    }),
  // This is your captain.
  (t) => {
    for (let i = 0; i < 3; i++)
      t.voice({
        at: i * 0.19,
        len: 0.16,
        hz: [980 - 60 * i, 720 - 50 * i],
        say: 'ae',
        head: 1.3,
        rough: 0.35,
        amp: 1 - 0.2 * i,
      })
  },
  // A bird that runs: a trill that will not stop.
  (t) =>
    t.tone({
      len: 0.55,
      hz: (s) => 1500 + 500 * s + 190 * sin(TAU * 17 * s),
      wave: 'soft',
      amp: 0.5,
      attack: 0.03,
      release: 0.1,
    }),
]

/** The show round the races: paper, ribbon, wood and bells. */
export const show = {
  // The first touch: the family's tune begins on a music box.
  hello: {
    seconds: 2.2,
    loud: -7,
    bus: 'menu',
    stereo: true,
    gap: 3,
    make: (t) => {
      // In F, like the song that comes after it.
      for (const [i, m] of [72, 77, 81, 84].entries()) {
        const at = 0.004 + i * 0.15
        note(t, 'musicbox', m, { at, len: 1.2, amp: 0.6, pan: i * 0.2 - 0.3 })
        note(t, 'musicbox', m + 12, { at, len: 0.8, amp: 0.16, pan: 0.3 })
      }
      glitter(t, { at: 0.6, len: 0.4, n: 7, from: 89, rise: 5, amp: 0.16 })
      t.room(0.2, 1.7)
    },
  },
  // A sheet of wrapping paper goes over everything.
  wrapOver: {
    seconds: 0.62,
    loud: -7,
    bus: 'menu',
    stereo: true,
    takes: 2,
    gap: 0.2,
    make: (t) => {
      whoosh(t, {
        len: 0.45,
        from: 900,
        to: 2600,
        amp: 0.8,
        peak: 0.7,
        pan: [-0.7, 0.6],
      })
      rustle(t, { len: 0.42, n: 34, hz: [1700, 3600], amp: 0.7 })
      thump(t, { at: 0.42, hz: 95, amp: 0.3, fall: 0.04 })
    },
  },
  // The best sound of the year.
  wrapTear: {
    seconds: 0.95,
    loud: -4,
    bus: 'menu',
    stereo: true,
    takes: 3,
    gap: 0.2,
    make: (t, i) => {
      rustle(t, {
        len: 0.5,
        n: 90,
        hz: [1300 + 150 * i, 4300],
        amp: 1,
        pan: [-0.7, 0.7],
        rush: 0.8,
      })
      // The rip itself climbs as it runs out of paper.
      t.noise({
        len: 0.52,
        hz: [900, 3600],
        q: 1.4,
        amp: (s) => 0.55 * (0.6 + 0.4 * sin(TAU * 41 * s)),
        attack: 0.02,
        release: 0.05,
      })
      whoosh(t, { at: 0.42, len: 0.5, from: 2600, to: 700, amp: 0.5 })
      rustle(t, { at: 0.55, len: 0.35, n: 14, hz: [3000, 1500], amp: 0.4 })
    },
  },
  // A phone joins: ribbon, lid, spring, wheels on a wooden floor.
  unwrap: {
    seconds: 1.25,
    loud: -4,
    bus: 'menu',
    stereo: true,
    takes: 2,
    gap: 0.06,
    make: (t, i) => {
      whoosh(t, { len: 0.17, from: 1500, to: 4600, amp: 0.6, peak: 0.8, q: 2 })
      thump(t, { at: 0.18, hz: 130, amp: 0.6, fall: 0.03 })
      t.tone({ at: 0.18, len: 0.09, hz: [360, 760], amp: 0.5, decay: 0.04 })
      rustle(t, { at: 0.18, len: 0.2, n: 16, hz: [2000, 4200], amp: 0.6 })
      const hz = 185 * semitones(2 * i)
      for (const [k, amp] of [
        [1, 0.6],
        [2.02, 0.3],
        [3.05, 0.15],
      ])
        t.tone({
          at: 0.35,
          len: 0.55,
          hz: (s) =>
            hz * k * (1 + 0.9 * s + 0.14 * exp(-s * 4) * sin(TAU * 14 * s)),
          amp,
          decay: 0.19,
        })
      for (const [at, h, pan] of [
        [0.8, 330, -0.25],
        [0.822, 410, 0.25],
        [0.9, 360, 0],
      ])
        knock(t, at, h, at > 0.85 ? 0.35 : 0.8, pan)
      thump(t, { at: 0.8, hz: 92, amp: 0.55, fall: 0.05 })
      glitter(t, { at: 0.36, len: 0.35, n: 6, from: 84, rise: 6, amp: 0.25 })
    },
  },
  // It goes back in its box.
  rewrap: {
    seconds: 0.62,
    loud: -7,
    bus: 'menu',
    stereo: true,
    gap: 0.06,
    make: (t) => {
      whoosh(t, { len: 0.3, from: 2600, to: 700, amp: 0.5, peak: 0.4 })
      rustle(t, { len: 0.3, n: 20, hz: [3600, 1700], amp: 0.6 })
      thump(t, { at: 0.33, hz: 120, amp: 0.7, fall: 0.03 })
      knock(t, 0.33, 240, 0.7)
      t.tone({ at: 0.36, len: 0.14, hz: [520, 300], amp: 0.25, decay: 0.05 })
    },
  },
  driver: {
    seconds: 0.95,
    loud: -5,
    bus: 'menu',
    takes: greetings.length,
    gap: 0.15,
    make: (t, i) => {
      greetings[i % greetings.length](t)
      t.room(0.12, 0.8)
    },
  },
  move: {
    seconds: 0.09,
    loud: -15,
    bus: 'menu',
    takes: 3,
    gap: 0.03,
    make: (t, i) => void knock(t, 0, 900 + 60 * i, 0.6),
  },
  choose: {
    seconds: 0.5,
    loud: -8,
    bus: 'menu',
    tuned: true,
    stereo: true,
    make: (t) => {
      solo(t, 'marimba', 79, { amp: 0.7, len: 0.35, pan: -0.15 })
      bell(t, 0.05, 91, 0.3, 0.2)
    },
  },
  back: {
    seconds: 0.3,
    loud: -11,
    bus: 'menu',
    tuned: true,
    make: (t) => {
      solo(t, 'marimba', 76, { amp: 0.6, len: 0.16 })
      solo(t, 'marimba', 71, { at: 0.07, amp: 0.6, len: 0.22 })
    },
  },
  card: {
    seconds: 0.34,
    loud: -10,
    bus: 'menu',
    stereo: true,
    takes: 3,
    gap: 0.05,
    make: (t, i) => {
      whoosh(t, {
        len: 0.2,
        from: 1100 + 120 * i,
        to: 3000,
        amp: 0.7,
        peak: 0.6,
        pan: [-0.4, 0.4],
      })
      t.noise({ at: 0.19, len: 0.03, hz: 1900, q: 1.2, amp: 1, decay: 0.008 })
      knock(t, 0.195, 640, 0.35)
    },
  },
  // Round on a wooden plate, with a catch that clicks slower and slower.
  turntable: {
    seconds: 0.72,
    loud: -10,
    bus: 'menu',
    stereo: true,
    gap: 0.1,
    make: (t) => {
      for (let i = 0; i < 9; i++)
        knock(
          t,
          0.55 * (i / 9) ** 1.5,
          1100 - 40 * i,
          0.55,
          (i % 3) * 0.3 - 0.3,
        )
      t.noise({ len: 0.6, hz: [700, 300], q: 1.2, amp: 0.4, decay: 0.3 })
      bell(t, 0.57, 88, 0.2)
    },
  },
  // There is something new to try. Two friendly notes.
  hint: {
    seconds: 1,
    loud: -4,
    tuned: true,
    stereo: true,
    duck: 0.6,
    gap: 1,
    make: (t) => {
      solo(t, 'vibes', 79, { amp: 0.6, len: 0.4, pan: -0.2 })
      solo(t, 'vibes', 84, { at: 0.16, amp: 0.7, len: 0.8, pan: 0.2 })
      bell(t, 0.16, 96, 0.2, 0.3)
    },
  },
  // One point more. Play it higher as the number grows.
  tick: {
    seconds: 0.16,
    loud: -12,
    bus: 'menu',
    tuned: true,
    takes: 2,
    gap: 0.02,
    make: (t, i) => {
      t.ring({ hz: 1046.5, modes: struck.xylophone, amp: 0.6, len: 0.15 })
      knock(t, 0, 1500 + 90 * i, 0.2)
    },
  },
  rowSlide: {
    seconds: 0.45,
    loud: -9,
    bus: 'menu',
    stereo: true,
    takes: 2,
    gap: 0.06,
    make: (t, i) => {
      t.noise({
        len: 0.32,
        hz: i ? [600, 1500] : [1500, 700],
        q: 1.3,
        amp: 0.8,
      })
      knock(t, 0.33, 300, 0.7)
      thump(t, { at: 0.33, hz: 110, amp: 0.25, fall: 0.03 })
    },
  },
  // A gift tag turns over, and there is a joke on it.
  prize: {
    seconds: 1,
    loud: -4,
    bus: 'menu',
    tuned: true,
    stereo: true,
    takes: 4,
    gap: 0.2,
    make: (t, i) => {
      whoosh(t, { len: 0.14, from: 1400, to: 3400, amp: 0.5, peak: 0.7 })
      // Each one is a step higher, and the last one comes home.
      const m = [72, 74, 76, 79][i]
      solo(t, 'clarinet', m - 5, { at: 0.13, amp: 0.4, len: 0.12, pan: -0.2 })
      solo(t, 'marimba', m, { at: 0.13, amp: 0.6, len: 0.3 })
      solo(t, 'marimba', m + 5, { at: 0.25, amp: 0.7, len: 0.5, pan: 0.2 })
      bell(t, 0.25, m + 17, 0.25, 0.3)
    },
  },
  confetti: {
    seconds: 1.5,
    loud: 0,
    stereo: true,
    takes: 2,
    duck: 0.6,
    gap: 0.1,
    make: (t, i) => {
      thump(t, { at: 0.04, hz: 80 + 12 * i, amp: 1, fall: 0.06 })
      t.noise({ at: 0.04, len: 0.12, hz: 1500, amp: 1, decay: 0.03 })
      whoosh(t, {
        at: 0.06,
        len: 0.7,
        from: 2600,
        to: 5200,
        amp: 0.4,
        peak: 0.15,
        pan: [-0.2, 0.2],
      })
      rustle(t, {
        at: 0.25,
        len: 1.15,
        n: 50,
        hz: [5200, 3600],
        amp: 0.28,
        pan: [-0.8, 0.8],
      })
    },
  },
  // It is heavy, it is gold, and it is yours.
  trophy: {
    seconds: 2.4,
    loud: 0,
    stereo: true,
    tuned: true,
    duck: 0.4,
    gap: 1,
    make: (t) => {
      whoosh(t, { len: 0.44, from: 500, to: 2200, amp: 0.4, peak: 0.85 })
      thump(t, { at: 0.45, hz: 74, amp: 0.8, fall: 0.07 })
      knock(t, 0.45, 210, 0.6)
      for (const [m, amp, pan] of [
        [72, 0.5, 0],
        [79, 0.34, -0.3],
        [84, 0.3, 0.3],
        [88, 0.2, 0.1],
      ])
        t.ring({
          at: 0.455,
          hz: 440 * semitones(m - 69),
          modes: struck.vibes,
          amp,
          pan,
        })
      glitter(t, { at: 0.5, len: 0.9, n: 14, from: 84, rise: 8, amp: 0.3 })
    },
  },
  // A ghost of the friendly kind, who has practised this.
  boo: {
    seconds: 1.5,
    loud: -4,
    stereo: true,
    takes: 2,
    gap: 1,
    make: (t, i) => {
      const k = i ? 0.84 : 1
      for (const [far, pan] of [
        [1, -0.25],
        [0.996, 0.25],
      ])
        t.voice({
          len: 1.2,
          hz: line([0, 330 * k * far], [0.35, 620 * k * far], [1.2, 300 * k]),
          say: 'uuou',
          head: 1.15,
          breath: 0.35,
          amp: 0.5,
          vibrato: [6.5, 0.7],
          attack: 0.12,
          release: 0.35,
          pan,
        })
      t.room(0.4, 2)
    },
  },
  // The tape goes back.
  rewind: {
    seconds: 0.75,
    loud: -6,
    bus: 'menu',
    stereo: true,
    gap: 0.4,
    make: (t) => {
      for (const [ratio, pan] of [
        [1, -0.3],
        [1.26, 0.3],
      ])
        t.tone({
          len: 0.6,
          hz: (s) =>
            ratio *
            (700 + 2600 * s) *
            (1 + 0.12 * sin(TAU * (19 + 14 * s) * s)),
          wave: 'soft',
          amp: 0.32,
          pan,
          attack: 0.02,
          release: 0.04,
        })
      t.noise({ len: 0.6, hz: [1800, 4200], q: 2, amp: 0.3 })
      knock(t, 0.62, 420, 0.8)
    },
  },
  // Third. Second. And the winner is...
  reveal: {
    seconds: 2,
    loud: 1,
    stereo: true,
    tuned: true,
    duck: 0.5,
    gap: 0.4,
    make: (t) => {
      solo(t, 'taiko', 0, { len: 1.2, amp: 0.8 })
      solo(t, 'timpani', 48, { len: 1.4, amp: 0.7 })
      solo(t, 'crash', 0, { len: 1.8, amp: 0.45 })
      for (const [i, m] of [60, 64, 67, 72].entries())
        note(t, 'section', m, { len: 0.5, amp: 0.32, pan: (i - 1.5) * 0.35 })
    },
  },
  // Two sticks on one skin, for as long as it takes.
  suspense: {
    seconds: 2.2975,
    loud: -6,
    loop: true,
    stereo: true,
    bus: 'voices',
    make: (t) => {
      let n = 0
      for (let at = 0; at < 2.27; at += 0.0455) {
        const hard = 0.75 + 0.2 * t.roll()
        const pan = n++ % 2 ? 0.22 : -0.22
        t.noise({
          at,
          len: 0.05,
          hz: 2100,
          q: 0.7,
          amp: 0.5 * hard,
          decay: 0.017,
          pan,
        })
        t.tone({
          at,
          len: 0.07,
          hz: [215, 180],
          amp: 0.5 * hard,
          decay: 0.024,
          pan,
        })
      }
      t.tone({ hz: 65.4, amp: 0.12 })
      t.endless(0.25)
      t.room(0.14, 1.2)
    },
  },
  applause: {
    seconds: 5.4,
    loud: -6,
    loop: true,
    stereo: true,
    rate: 32000,
    bus: 'voices',
    make: (t) => {
      applause(t, { at: -0.4, len: 9, n: 44, amp: 0.8, swell: 0.4 })
      t.endless(0.6)
      t.room(0.16, 1.7)
    },
  },
} satisfies Record<string, Recipe>
