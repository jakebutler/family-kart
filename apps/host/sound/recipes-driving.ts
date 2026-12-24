import {
  applause,
  bubbles,
  debris,
  glitter,
  note,
  people,
  scale,
  solo,
  splash,
  squeal,
  thump,
  whoosh,
  zap,
} from './craft'
import { line, semitones, type Tape, TAU } from './dsp'
import { struck } from './instruments'
import type { Recipe } from './recipes'

const { sin, exp, min } = Math
/** A chord for brass, from the bottom up. */
const stab = (t: Tape, notes: number[], at: number, len: number, amp = 0.4) => {
  notes.forEach((m, i) =>
    note(t, 'section', m, {
      at,
      len,
      amp,
      pan: (i / notes.length - 0.4) * 0.8,
    }),
  )
}

/** What the menus say, what the kart does, and what the items do. */
export const driving = {
  // Menus and the grid.
  select: {
    seconds: 0.16,
    loud: -10,
    bus: 'menu',
    tuned: true,
    make: (t) => {
      t.ring({ hz: 1318, modes: struck.marimba, amp: 0.6 })
      t.noise({ len: 0.012, hz: 3000, amp: 0.3, decay: 0.004 })
    },
  },
  join: {
    seconds: 0.8,
    loud: -5,
    bus: 'menu',
    tuned: true,
    stereo: true,
    gap: 0.04,
    make: (t) => {
      solo(t, 'marimba', 72, { amp: 0.8, len: 0.6 })
      solo(t, 'glock', 84, { at: 0.07, amp: 0.4, len: 0.7, pan: 0.3 })
      whoosh(t, { len: 0.22, from: 700, to: 3800, amp: 0.3 })
    },
  },
  ready: {
    seconds: 0.7,
    loud: -7,
    bus: 'menu',
    tuned: true,
    stereo: true,
    make: (t) => {
      solo(t, 'marimba', 79, { amp: 0.7, len: 0.5, pan: -0.2 })
      solo(t, 'marimba', 84, { at: 0.08, amp: 0.8, len: 0.6, pan: 0.2 })
    },
  },
  // One of the red lights. A drum in the belly and a call from the band.
  count: {
    seconds: 0.75,
    loud: -1,
    tuned: true,
    stereo: true,
    duck: 0.6,
    make: (t) => {
      solo(t, 'taiko', 0, { len: 0.7, amp: 0.8 })
      stab(t, [60, 67, 72], 0, 0.26, 0.42)
      solo(t, 'crash', 0, { len: 0.35, amp: 0.12 })
    },
  },
  go: {
    seconds: 1.9,
    loud: 2,
    tuned: true,
    stereo: true,
    duck: 0.4,
    make: (t) => {
      solo(t, 'taiko', 0, { len: 1.2, amp: 0.9 })
      solo(t, 'crash', 0, { len: 1.8, amp: 0.5 })
      stab(t, [60, 67, 72, 76, 79, 84], 0, 0.95, 0.34)
      whoosh(t, {
        at: 0.02,
        len: 1,
        from: 400,
        to: 3200,
        amp: 0.5,
        peak: 0.15,
        pan: [-0.6, 0.6],
      })
      glitter(t, { at: 0.06, len: 0.35, n: 9, from: 84, rise: 8, amp: 0.35 })
    },
  },
  lap: {
    seconds: 1.5,
    loud: -1,
    tuned: true,
    stereo: true,
    duck: 0.55,
    make: (t) => {
      // The bell at the line, twice, over a push of air.
      for (const [i, at] of [0, 0.17].entries()) {
        t.ring({
          at,
          hz: 1046.5 * (i ? 1.498 : 1),
          modes: struck.bell,
          amp: 0.45,
          pan: i ? 0.3 : -0.3,
        })
        solo(t, 'marimba', i ? 91 : 84, { at, amp: 0.5 })
      }
      whoosh(t, { len: 0.7, from: 500, to: 3600, amp: 0.45, pan: [-0.7, 0.7] })
    },
  },
  // Ta-ta-ta taa, ta, taaa: everybody wakes up.
  finalLap: {
    seconds: 2.5,
    loud: 2,
    tuned: true,
    stereo: true,
    duck: 0.12,
    gap: 2,
    make: (t) => {
      const tune: [number, number, number][] = [
        [67, 0, 0.11],
        [67, 0.125, 0.11],
        [67, 0.25, 0.11],
        [72, 0.375, 0.34],
        [70, 0.75, 0.16],
        [72, 0.94, 0.16],
        [76, 1.125, 0.9],
      ]
      for (const [m, at, len] of tune) {
        note(t, 'mariachi', m + 12, { at, len, amp: 0.42 })
        note(t, 'section', m, { at, len, amp: 0.3 })
        note(t, 'section', m - 5, { at, len, amp: 0.2 })
        solo(t, 'march', 0, { at, amp: 0.35, len: 0.2 })
      }
      for (const at of [0.375, 1.125])
        solo(t, 'taiko', 0, { at, amp: 0.7, len: 0.9 })
      solo(t, 'crash', 0, { at: 1.125, len: 1.3, amp: 0.4 })
      for (let i = 0; i < 16; i++)
        solo(t, 'march', 0, {
          at: 1.2 + i * 0.045,
          amp: 0.1 + 0.012 * i,
          len: 0.1,
        })
    },
  },
  finish: {
    seconds: 2.4,
    loud: 1,
    tuned: true,
    stereo: true,
    duck: 0.3,
    make: (t) => {
      for (const [m, at, len] of [
        [60, 0, 0.12],
        [64, 0.13, 0.12],
        [67, 0.26, 0.12],
        [72, 0.4, 1.1],
      ])
        stab(t, [m, m + 7, m + 12], at, len, 0.36)
      solo(t, 'crash', 0, { at: 0.4, len: 1.8, amp: 0.4 })
      solo(t, 'timpani', 48, { at: 0.4, amp: 0.7, len: 1.2 })
      glitter(t, { at: 0.42, len: 0.6, n: 14, from: 84, rise: 9, amp: 0.35 })
      applause(t, { at: 0.4, len: 2, n: 14, amp: 0.5 })
    },
  },
  // Lost a place, or an answer of no.
  wrongWay: {
    seconds: 0.55,
    loud: -5,
    tuned: true,
    make: (t) => {
      for (const at of [0, 0.24])
        t.tone({ at, len: 0.18, hz: 311, wave: 'square', amp: 0.3 }).tone({
          at,
          len: 0.18,
          hz: 233,
          wave: 'square',
          amp: 0.3,
        })
      t.filter('low', 2200)
    },
  },
  win: {
    gap: 4,
    seconds: 4.2,
    loud: 2,
    tuned: true,
    stereo: true,
    duck: 0.25,
    bus: 'voices',
    make: (t) => {
      const tune: [number, number, number][] = [
        [67, 0, 0.1],
        [67, 0.12, 0.1],
        [67, 0.24, 0.1],
        [72, 0.36, 0.42],
        [67, 0.84, 0.16],
        [72, 1.02, 0.16],
        [76, 1.2, 0.3],
        [74, 1.56, 0.14],
        [76, 1.74, 0.14],
        [79, 1.92, 1.5],
      ]
      for (const [m, at, len] of tune) {
        note(t, 'section', m, { at, len, amp: 0.34 })
        note(t, 'trumpet', m + 12, { at, len, amp: 0.24, pan: 0.2 })
        note(t, 'horns', m - 5, { at, len, amp: 0.3 })
      }
      stab(t, [60, 64, 67], 1.92, 1.5, 0.3)
      for (const at of [0.36, 1.2, 1.92])
        solo(t, 'timpani', 48, { at, amp: 0.6, len: 1 })
      solo(t, 'crash', 0, { at: 1.92, len: 2.2, amp: 0.4 })
      people(t, {
        at: 0.2,
        len: 3.9,
        n: 26,
        tune: line([0, 0.9], [0.5, 1.35], [3.9, 1]),
        say: 'aea',
        amp: 0.4,
        late: 0.8,
      })
      applause(t, { at: 0.2, len: 3.9, n: 22, amp: 0.5 })
    },
  },
  // Somebody else won. Well driven all the same.
  bravo: {
    gap: 4,
    seconds: 3.6,
    loud: 0,
    tuned: true,
    stereo: true,
    duck: 0.3,
    bus: 'voices',
    make: (t) => {
      const tune: [number, number, number][] = [
        [67, 0, 0.18],
        [69, 0.2, 0.18],
        [71, 0.4, 0.18],
        [72, 0.6, 0.5],
        [76, 1.2, 0.18],
        [74, 1.4, 0.36],
        [72, 1.8, 1.4],
      ]
      for (const [m, at, len] of tune) {
        note(t, 'clarinet', m, { at, len, amp: 0.42, pan: -0.15 })
        note(t, 'horns', m - 12, { at, len, amp: 0.26, pan: 0.2 })
        solo(t, 'glock', m + 12, { at, len: 0.8, amp: 0.16, pan: 0.3 })
      }
      for (const [notes, at] of [
        [[53, 60, 65, 69], 0.6],
        [[55, 62, 65, 71], 1.2],
        [[48, 60, 64, 67], 1.8],
      ] as [number[], number][])
        notes.forEach((m, i) =>
          note(t, 'ukulele', m + 12, {
            at: at + i * 0.018,
            len: 1.1,
            amp: 0.2,
            pan: 0.35 - i * 0.2,
          }),
        )
      applause(t, { at: 0.5, len: 3, n: 14, amp: 0.45 })
      people(t, {
        at: 0.55,
        len: 1.6,
        n: 12,
        tune: line([0, 0.95], [0.4, 1.2], [1.6, 0.9]),
        say: 'ea',
        amp: 0.22,
        late: 0.4,
      })
    },
  },

  // The road.
  hop: {
    seconds: 0.24,
    loud: -9,
    takes: 2,
    make: (t) => {
      t.tone({ hz: [190, 520], amp: 0.6, len: 0.13, decay: 0.07 })
      t.noise({ len: 0.05, hz: 900, amp: 0.5, decay: 0.014 })
    },
  },
  land: {
    seconds: 0.42,
    loud: -5,
    takes: 3,
    gap: 0.16,
    make: (t, i) => {
      thump(t, { hz: 66 + 7 * i, amp: 0.9, fall: 0.06 })
      squeal(t, { at: 0.02, len: 0.12, hz: [1050 + 90 * i, 760], amp: 0.3 })
      debris(t, {
        at: 0.01,
        len: 0.13,
        n: 6,
        hz: [500, 1700],
        amp: 0.4,
        kind: 'tin',
      })
      t.noise({ len: 0.09, hz: 480, amp: 0.7, decay: 0.03 })
    },
  },
  // Down from high up: springs, chassis, tyres, dust.
  landBig: {
    seconds: 0.95,
    loud: 0,
    takes: 2,
    stereo: true,
    duck: 0.75,
    make: (t, i) => {
      thump(t, { hz: 46 + 4 * i, amp: 1.2, fall: 0.13 })
      thump(t, { at: 0.11, hz: 74, amp: 0.5, fall: 0.07 })
      squeal(t, { at: 0.03, len: 0.26, hz: [1250, 700], amp: 0.35 })
      debris(t, {
        at: 0.01,
        len: 0.4,
        n: 14,
        hz: [420, 2100],
        amp: 0.5,
        kind: 'tin',
      })
      t.noise({ hz: [1100, 260], amp: 0.9, decay: 0.12, len: 0.7 })
      t.drive(1.6)
    },
  },
  // Two karts: rubber, plastic, and a little breath out of each.
  bump: {
    seconds: 0.36,
    loud: -3,
    takes: 4,
    stereo: true,
    gap: 0.14,
    make: (t, i) => {
      thump(t, { hz: 92 + 11 * i, amp: 0.8, fall: 0.05 })
      t.tone({
        hz: [260 + 30 * i, 150],
        amp: 0.5,
        decay: 0.045,
        len: 0.2,
        fm: [1.41, 1.4],
        pan: -0.2,
      })
      debris(t, { len: 0.1, n: 7, hz: [700, 2600], amp: 0.5, kind: 'wood' })
      squeal(t, {
        at: 0.03,
        len: 0.13,
        hz: [1400 - 120 * i, 900],
        amp: 0.22,
        pan: 0.3,
      })
    },
  },
  wall: {
    seconds: 0.62,
    loud: -1,
    takes: 3,
    stereo: true,
    gap: 0.12,
    make: (t, i) => {
      thump(t, { hz: 58 + 6 * i, amp: 1, fall: 0.08 })
      t.ring({ hz: 170 + 26 * i, modes: struck.plate, amp: 0.55, soft: 0.0008 })
      debris(t, { len: 0.28, n: 14, hz: [500, 3200], amp: 0.5, kind: 'tin' })
      t.noise({ hz: [2600, 500], len: 0.2, amp: 0.8, decay: 0.05 })
      t.drive(1.5)
    },
  },
  scrape: {
    seconds: 0.4,
    loud: -7,
    takes: 3,
    gap: 0.14,
    make: (t, i) => {
      t.noise({
        hz: [3300 + 300 * i, 2100],
        q: 3,
        amp: (s) => 0.7 * (0.55 + 0.45 * sin(TAU * 41 * s)) * exp(-s * 6),
        attack: 0.012,
      })
      t.noise({ hz: 900, q: 2, amp: 0.5, decay: 0.09, attack: 0.012 })
      t.ring({ hz: 640 + 50 * i, modes: struck.plate, amp: 0.16, soft: 0.001 })
    },
  },
  // Goes on while the tyres are locked.
  skid: {
    seconds: 1.5,
    loud: -8,
    loop: true,
    make: (t) => {
      squeal(t, { len: 1.5, hz: (s) => 960 + 60 * sin(TAU * 2 * s), amp: 0.8 })
      squeal(t, {
        len: 1.5,
        hz: (s) => 1370 + 70 * sin(TAU * 1.33 * s + 1),
        amp: 0.4,
      })
      t.noise({ hz: 2400, q: 0.8, amp: 0.45 })
      t.endless(0.35)
    },
  },
  // Too fast into a bend: the tyres give up all at once.
  slide: {
    seconds: 0.75,
    loud: -4,
    takes: 2,
    stereo: true,
    gap: 0.5,
    make: (t, i) => {
      squeal(t, { len: 0.6, hz: [1500 - 160 * i, 780], amp: 0.9, pan: -0.2 })
      squeal(t, { at: 0.05, len: 0.6, hz: [1130, 700], amp: 0.5, pan: 0.3 })
      t.noise({ hz: [2600, 900], amp: 0.6, decay: 0.2 })
    },
  },
  burnout: {
    seconds: 1.1,
    loud: -2,
    stereo: true,
    make: (t) => {
      squeal(t, {
        len: 0.95,
        hz: line([0, 700], [0.35, 1500], [0.95, 900]),
        amp: 0.8,
      })
      t.noise({ hz: [3800, 1200], amp: 0.8, attack: 0.1, decay: 0.4 })
      t.tone({
        hz: line([0, 60], [0.3, 160], [1, 70]),
        wave: 'saw',
        amp: 0.4,
        len: 1,
      })
      t.drive(1.4)
    },
  },
  boost: {
    seconds: 1.05,
    loud: -1,
    takes: 2,
    stereo: true,
    duck: 0.8,
    gap: 0.2,
    make: (t, i) => {
      thump(t, { hz: 58, amp: 0.8, fall: 0.1 })
      whoosh(t, {
        len: 1,
        from: 520 + 60 * i,
        to: 3300,
        amp: 1,
        peak: 0.12,
        pan: [-0.3, 0.3],
      })
      // A flame: slow noise that flutters.
      t.noise({
        hz: [260, 150],
        pass: 'low',
        q: 1,
        len: 0.9,
        attack: 0.02,
        amp: (s) => 0.9 * exp(-s * 4) * (0.7 + 0.3 * sin(TAU * 27 * s)),
      })
      t.tone({
        hz: (s) => 120 * (1 + 1.6 * (1 - exp(-s * 5))),
        wave: 'saw',
        fm: [0.5, 1.4],
        amp: 0.26,
        attack: 0.02,
        decay: 0.32,
      })
      t.drive(1.5)
    },
  },
  // The mushroom, a perfect start, the long kick out of a tube.
  boostBig: {
    seconds: 1.6,
    loud: 2,
    takes: 2,
    stereo: true,
    duck: 0.6,
    gap: 0.25,
    make: (t, i) => {
      thump(t, { hz: 44, amp: 1.2, fall: 0.17 })
      whoosh(t, {
        len: 1.5,
        from: 380,
        to: 4200 + 400 * i,
        amp: 1.1,
        peak: 0.1,
        pan: [-0.5, 0.5],
      })
      whoosh(t, {
        at: 0.05,
        len: 1.2,
        from: 900,
        to: 5600,
        amp: 0.5,
        peak: 0.2,
        pan: [0.6, -0.6],
      })
      t.noise({
        hz: [320, 130],
        pass: 'low',
        q: 1.2,
        len: 1.5,
        attack: 0.02,
        amp: (s) =>
          1.3 *
          exp(-s * 2.6) *
          (0.65 + 0.35 * sin(TAU * 31 * s + 2 * sin(TAU * 7 * s))),
      })
      t.tone({
        hz: (s) => 98 * (1 + 2.4 * (1 - exp(-s * 3.6))),
        wave: 'saw',
        fm: [0.5, 2],
        amp: 0.34,
        attack: 0.02,
        decay: 0.5,
      })
      t.drive(1.9)
    },
  },
  pad: {
    seconds: 0.9,
    loud: -1,
    takes: 2,
    stereo: true,
    duck: 0.85,
    gap: 0.2,
    make: (t, i) => {
      for (const [n, m] of [67, 72, 79].entries())
        t.tone({
          at: n * 0.035,
          hz: 440 * semitones(m - 69),
          wave: 'pulse',
          amp: 0.16,
          decay: 0.09,
          pan: n * 0.4 - 0.4,
        })
      thump(t, { hz: 70, amp: 0.7, fall: 0.08 })
      whoosh(t, {
        at: 0.02,
        len: 0.85,
        from: 700 + 80 * i,
        to: 4300,
        amp: 1,
        peak: 0.14,
        pan: [-0.4, 0.4],
      })
      t.noise({
        hz: [240, 150],
        pass: 'low',
        q: 1,
        len: 0.8,
        attack: 0.02,
        amp: 0.8,
        decay: 0.2,
      })
      t.drive(1.4)
    },
  },
  ring: {
    seconds: 1.2,
    loud: -3,
    tuned: true,
    stereo: true,
    gap: 0.12,
    make: (t) => {
      glitter(t, { len: 0.22, n: 7, from: 79, rise: 9, amp: 0.7 })
      t.ring({ hz: 1568, modes: struck.vibes, amp: 0.3 })
      whoosh(t, {
        len: 0.8,
        from: 800,
        to: 5200,
        amp: 0.7,
        peak: 0.16,
        pan: [-0.6, 0.6],
      })
    },
  },
  // A clean bend.
  corner: {
    seconds: 0.85,
    loud: -5,
    tuned: true,
    stereo: true,
    make: (t) => {
      whoosh(t, {
        len: 0.6,
        from: 500,
        to: 3000,
        amp: 0.7,
        peak: 0.2,
        pan: [-0.5, 0.5],
      })
      solo(t, 'marimba', 79, { amp: 0.6 })
      solo(t, 'marimba', 86, { at: 0.07, amp: 0.7, len: 0.6 })
    },
  },
  trick: {
    seconds: 0.7,
    loud: -6,
    stereo: true,
    takes: 2,
    make: (t, i) => {
      // Round and round: the air flutters as the kart turns.
      const turns = 9 + 3 * i
      t.noise({
        hz: [900, 3000],
        q: 1.6,
        len: 0.55,
        attack: 0.05,
        amp: (s) => 0.9 * (0.5 - 0.5 * Math.cos(TAU * turns * s)) * (1 - s),
        pan: (s) => sin(TAU * turns * 0.5 * s) * 0.8,
      })
      t.tone({
        hz: [420, 1050],
        amp: 0.2,
        len: 0.4,
        decay: 0.2,
        vibrato: [turns, 1.5],
      })
    },
  },
  trickLand: {
    seconds: 1.1,
    loud: -1,
    stereo: true,
    tuned: true,
    takes: 3,
    duck: 0.8,
    make: (t, i) => {
      thump(t, { hz: 62, amp: 1, fall: 0.1 })
      whoosh(t, {
        at: 0.02,
        len: 0.95,
        from: 600,
        to: 4200,
        amp: 1,
        peak: 0.12,
        pan: [-0.4, 0.4],
      })
      const from = [79, 76, 72][i]
      glitter(t, { at: 0.03, len: 0.28, n: 6, from, rise: 6, amp: 0.5 })
      t.noise({ hz: [260, 140], pass: 'low', len: 0.8, amp: 0.9, decay: 0.2 })
      t.drive(1.4)
    },
  },
  stunt: {
    seconds: 1.5,
    loud: -1,
    stereo: true,
    tuned: true,
    takes: 3,
    duck: 0.7,
    make: (t, take) => {
      const tune = [
        [67, 72, 76, 79, 84],
        [72, 76, 79, 76, 84],
        [79, 76, 72, 79, 84],
      ][take]
      for (const [i, m] of tune.entries()) {
        solo(t, 'marimba', m, { at: i * 0.055, amp: 0.6, pan: i * 0.3 - 0.6 })
        solo(t, 'glock', m + 12, {
          at: i * 0.055,
          amp: 0.3,
          pan: 0.6 - i * 0.3,
        })
      }
      stab(t, [72, 76, 79], 0.28, 0.4, 0.3)
      applause(t, { at: 0.2, len: 1.2, n: 10, amp: 0.5, swell: 0.15 })
      people(t, {
        at: 0.2,
        len: 1,
        n: 7,
        tune: [1.1, 1.5],
        say: 'ea',
        amp: 0.35,
      })
    },
  },
  slipCharge: {
    seconds: 0.7,
    loud: -11,
    make: (t) =>
      void t.noise({
        hz: [700, 2600],
        q: 2.4,
        amp: (s) => s * 1.2,
        release: 0.2,
      }),
  },
  slipFire: {
    seconds: 0.95,
    loud: -3,
    stereo: true,
    takes: 2,
    make: (t) => {
      whoosh(t, {
        len: 0.9,
        from: 600,
        to: 4600,
        amp: 1,
        peak: 0.18,
        pan: [0.5, -0.5],
      })
      t.tone({ hz: [200, 640], amp: 0.25, decay: 0.2, wave: 'soft', len: 0.5 })
    },
  },
  // A comic turn: the kart whistles as it goes round.
  spin: {
    seconds: 1.15,
    loud: -1,
    stereo: true,
    takes: 2,
    duck: 0.8,
    make: (t, i) => {
      t.tone({
        hz: (s) =>
          (880 - 60 * i) * exp(-s * 0.9) * (1 + 0.22 * sin(TAU * 5.4 * s)),
        wave: 'soft',
        amp: 0.42,
        len: 1,
        attack: 0.01,
        pan: (s) => 0.7 * sin(TAU * 2.7 * s),
      })
      squeal(t, {
        len: 0.8,
        hz: (s) => 1150 + 260 * sin(TAU * 5.4 * s),
        amp: 0.7,
      })
      thump(t, { hz: 80, amp: 0.7, fall: 0.06 })
      debris(t, {
        at: 0.05,
        len: 0.5,
        n: 8,
        hz: [700, 2400],
        amp: 0.3,
        kind: 'tin',
      })
    },
  },
  squash: {
    seconds: 0.85,
    loud: -1,
    stereo: true,
    duck: 0.8,
    make: (t) => {
      thump(t, { hz: 52, amp: 1, fall: 0.1 })
      t.noise({ hz: [900, 200], amp: 0.9, decay: 0.06, len: 0.3 })
      // And springs back like a ruler on a desk.
      t.tone({
        at: 0.12,
        hz: (s) => 110 + 160 * s,
        fm: [1, 3],
        amp: (s) => 0.5 * (0.5 + 0.5 * sin(TAU * (22 - 14 * s) * s)),
        len: 0.65,
        decay: 0.24,
      })
    },
  },
  rescue: {
    seconds: 1.5,
    loud: -4,
    stereo: true,
    tuned: true,
    make: (t) => {
      for (let i = 0; i < 16; i++)
        solo(t, 'harp', 60 + scale(i), {
          at: i * 0.045,
          amp: 0.4,
          len: 0.9,
          pan: i / 8 - 1,
        })
      whoosh(t, { len: 1.3, from: 400, to: 2600, amp: 0.45, peak: 0.6 })
    },
  },
  fall: {
    seconds: 1.15,
    loud: -5,
    make: (t) => {
      t.tone({
        hz: [1750, 320],
        wave: 'soft',
        amp: 0.5,
        len: 1.1,
        attack: 0.03,
        vibrato: [6.5, 0.4, 0.1],
      })
      t.noise({ hz: [2200, 600], amp: 0.2, len: 1.1 })
    },
  },

  // Things picked up and thrown.
  coin: {
    seconds: 0.55,
    loud: -8,
    tuned: true,
    takes: 2,
    gap: 0.03,
    make: (t, i) => {
      t.ring({ hz: 1318.5, modes: struck.glock, amp: 0.4, len: 0.12 })
      t.ring({ at: 0.055, hz: 1760, modes: struck.glock, amp: 0.65 })
      t.ring({ hz: 5200 + 300 * i, modes: struck.tin, amp: 0.12 })
    },
  },
  // Paper tears, the lid flies off, something shines.
  box: {
    seconds: 1,
    loud: -4,
    tuned: true,
    takes: 3,
    stereo: true,
    duck: 0.8,
    make: (t) => {
      thump(t, { hz: 120, amp: 0.6, fall: 0.04 })
      for (let i = 0; i < 26; i++)
        t.noise({
          at: t.roll() ** 1.5 * 0.24,
          len: 0.02,
          hz: t.roll.of(2200, 7000),
          q: 1.2,
          amp: 0.7 * t.roll(),
          decay: 0.006,
          pan: t.roll.side(),
        })
      glitter(t, { at: 0.05, len: 0.3, n: 10, from: 72, rise: 11, amp: 0.7 })
      whoosh(t, { len: 0.35, from: 900, to: 4200, amp: 0.4 })
    },
  },
  // The drum of prizes. Goes round until it stops.
  roulette: {
    seconds: 0.96,
    loud: -11,
    loop: true,
    tuned: true,
    make: (t) => {
      for (const [i, m] of [
        72, 79, 76, 84, 74, 81, 79, 86, 72, 81, 76, 88,
      ].entries())
        t.ring({
          at: i * 0.08,
          hz: 440 * semitones(m - 69),
          modes: struck.xylophone,
          amp: 0.6,
          len: 0.08,
        })
    },
  },
  rouletteStop: {
    seconds: 0.9,
    loud: -5,
    tuned: true,
    stereo: true,
    make: (t) => {
      for (const [i, m] of [79, 84, 88].entries())
        solo(t, 'glock', m, {
          at: i * 0.012,
          amp: 0.5,
          len: 0.8,
          pan: i * 0.4 - 0.4,
        })
      solo(t, 'marimba', 72, { amp: 0.5 })
    },
  },
  throw: {
    seconds: 0.45,
    loud: -6,
    takes: 2,
    make: (t, i) => {
      whoosh(t, { len: 0.28, from: 900 + 200 * i, to: 2400, amp: 1, peak: 0.3 })
      t.tone({ hz: [300, 720], amp: 0.4, len: 0.16, decay: 0.08 })
      t.tone({ at: 0.24, hz: [520, 180], amp: 0.5, len: 0.14, decay: 0.05 })
    },
  },
  // Out of a tube, then a whistle that goes away.
  launch: {
    seconds: 0.95,
    loud: -2,
    stereo: true,
    takes: 2,
    make: (t, i) => {
      t.tone({ hz: [240, 70], amp: 0.9, len: 0.2, decay: 0.05 })
      t.noise({ len: 0.16, hz: 700, amp: 0.8, decay: 0.03 })
      t.comb(1 / 190, 0.6, 0.4)
      t.tone({
        at: 0.04,
        hz: [1700 + 200 * i, 640],
        wave: 'soft',
        amp: 0.35,
        len: 0.8,
        decay: 0.3,
        pan: (s) => s * 0.8,
      })
      whoosh(t, {
        at: 0.02,
        len: 0.8,
        from: 2600,
        to: 700,
        amp: 0.8,
        peak: 0.1,
        pan: [0, 0.8],
      })
    },
  },
  jay: {
    seconds: 1.2,
    loud: -2,
    stereo: true,
    duck: 0.8,
    make: (t) => {
      for (const [at, len] of [
        [0, 0.24],
        [0.28, 0.2],
        [0.52, 0.34],
      ])
        t.voice({
          at,
          len,
          hz: line([0, 1500], [len * 0.4, 1950], [len, 1200]),
          say: 'ea',
          head: 1.7,
          amp: 0.7,
          rough: 0.7,
          breath: 0.7,
          attack: 0.012,
          release: 0.05,
        })
      for (let i = 0; i < 9; i++)
        t.noise({
          at: 0.1 + i * 0.085,
          len: 0.07,
          hz: 700,
          q: 0.8,
          amp: 0.6 * (1 - i / 11),
          attack: 0.02,
          decay: 0.03,
          pan: i / 9,
        })
    },
  },
  shield: {
    seconds: 1.2,
    loud: -4,
    tuned: true,
    stereo: true,
    make: (t) => {
      t.tone({ hz: [180, 620], amp: 0.6, len: 0.3, decay: 0.12 })
      for (const [i, m] of [60, 67, 72, 79].entries())
        solo(t, 'vibes', m, {
          at: 0.03 + i * 0.05,
          amp: 0.5,
          len: 1,
          pan: i * 0.3 - 0.45,
        })
      bubbles(t, { at: 0.02, len: 0.4, n: 8, hz: [600, 2000], amp: 0.2 })
    },
  },
  shieldPop: {
    seconds: 0.9,
    loud: -2,
    tuned: true,
    stereo: true,
    duck: 0.8,
    make: (t) => {
      t.noise({ len: 0.05, hz: 2600, amp: 1, decay: 0.009 })
      t.tone({ hz: [900, 180], amp: 0.6, len: 0.1, decay: 0.03 })
      debris(t, {
        at: 0.01,
        len: 0.4,
        n: 16,
        hz: [1800, 6500],
        amp: 0.4,
        kind: 'glass',
      })
      solo(t, 'vibes', 79, { at: 0.02, amp: 0.4, len: 0.8 })
    },
  },
  // A lorry's horn on a very small kart.
  horn: {
    seconds: 1.05,
    loud: 2,
    stereo: true,
    duck: 0.4,
    make: (t) => {
      for (const [i, hz] of [233, 294, 349, 466].entries())
        t.tone({
          hz: (s) => hz * (1 - 0.08 * exp(-s * 40)),
          wave: 'saw',
          fm: [1, 0.8],
          amp: 0.26,
          len: 0.85,
          attack: 0.02,
          release: 0.12,
          pan: i * 0.4 - 0.6,
        })
      t.body(
        [
          [620, 1.6, 0.7],
          [1500, 1.8, 0.8],
        ],
        0.7,
      )
      t.noise({ hz: 2300, amp: 0.2, len: 0.85, attack: 0.01, release: 0.1 })
      t.drive(2)
      t.room(0.3, 1.4)
    },
  },
  star: {
    seconds: 1.9,
    loud: 0,
    tuned: true,
    stereo: true,
    duck: 0.6,
    make: (t) => {
      glitter(t, { len: 0.75, n: 22, from: 72, rise: 16, amp: 0.8 })
      for (const m of [60, 64, 67, 72])
        note(t, 'super', m, { len: 1.3, amp: 0.22 })
      whoosh(t, {
        len: 1.4,
        from: 500,
        to: 5500,
        amp: 0.5,
        peak: 0.5,
        pan: [-0.8, 0.8],
      })
    },
  },
  starOff: {
    seconds: 0.8,
    loud: -8,
    tuned: true,
    stereo: true,
    make: (t) => {
      for (const [i, m] of [84, 79, 76, 72, 67].entries())
        solo(t, 'glock', m + 12, {
          at: i * 0.07,
          amp: 0.4,
          len: 0.5,
          pan: 0.6 - i * 0.3,
        })
    },
  },
  leap: {
    seconds: 1.3,
    loud: 0,
    stereo: true,
    duck: 0.75,
    make: (t) => {
      splash(t, { size: 1.1, amp: 0.8 })
      t.tone({
        at: 0.05,
        hz: line([0, 260], [0.3, 900], [0.9, 420]),
        wave: 'soft',
        amp: 0.4,
        len: 0.9,
        vibrato: [7, 0.7],
      })
      for (const at of [0.1, 0.24, 0.4])
        t.noise({ at, len: 0.05, hz: 1300, amp: 0.7, decay: 0.012 })
    },
  },
  explode: {
    seconds: 1.8,
    loud: 3,
    takes: 2,
    stereo: true,
    duck: 0.45,
    make: (t, i) => {
      t.noise({ len: 0.02, hz: 4000, amp: 1, decay: 0.004 })
      t.tone({
        hz: (s) => 38 + 95 * exp(-s * 15),
        amp: 1.2,
        decay: 0.32,
        len: 1.4,
      })
      t.noise({
        hz: [2600 - 300 * i, 140],
        pass: 'low',
        q: 0.8,
        amp: 1.5,
        decay: 0.24,
        attack: 0.002,
      })
      t.noise({
        at: 0.03,
        hz: [700, 220],
        amp: 0.9,
        decay: 0.4,
        attack: 0.04,
        pan: 0.3,
      })
      debris(t, {
        at: 0.12,
        len: 1.2,
        n: 26,
        hz: [500, 3800],
        amp: 0.4,
        kind: 'wood',
      })
      t.drive(2.2)
    },
  },
  // Hit by somebody's thing.
  struck: {
    seconds: 0.95,
    loud: 0,
    takes: 2,
    stereo: true,
    duck: 0.7,
    make: (t, i) => {
      t.ring({ hz: 330 + 40 * i, modes: struck.wood, amp: 1.1 })
      thump(t, { hz: 74, amp: 1, fall: 0.08 })
      t.noise({ len: 0.12, hz: 1500, amp: 0.9, decay: 0.022 })
      for (let n = 0; n < 5; n++)
        t.ring({
          at: 0.14 + n * 0.1,
          hz: [2093, 2637, 2349, 3136, 2637][n],
          modes: struck.glock,
          amp: 0.2,
          len: 0.3,
          pan: sin(n * 1.7) * 0.8,
        })
    },
  },
  snatch: {
    seconds: 0.75,
    loud: -3,
    stereo: true,
    tuned: true,
    make: (t) => {
      whoosh(t, { len: 0.35, from: 3200, to: 700, amp: 0.9, pan: [-0.5, 0.5] })
      for (let i = 0; i < 6; i++)
        t.ring({
          at: 0.08 + i * 0.07,
          hz: 1760 * semitones(-scale(i)),
          modes: struck.glock,
          amp: 0.4,
          len: 0.3,
          pan: i * 0.3 - 0.8,
        })
    },
  },
  cloakOn: {
    seconds: 0.9,
    loud: -8,
    stereo: true,
    make: (t) =>
      void t
        .noise({ hz: [3500, 600], q: 3, amp: 0.7, attack: 0.1, decay: 0.4 })
        .tone({ hz: [1200, 300], amp: 0.2, decay: 0.3, vibrato: [11, 0.6] }),
  },
  cloakOff: {
    seconds: 0.6,
    loud: -10,
    make: (t) =>
      void t.noise({
        hz: [600, 3500],
        q: 3,
        amp: 0.7,
        attack: 0.1,
        decay: 0.2,
      }),
  },

  // Water and air.
  splashIn: {
    seconds: 1.5,
    loud: 1,
    stereo: true,
    takes: 2,
    duck: 0.7,
    make: (t, i) => {
      splash(t, { size: 1.35 + 0.15 * i, amp: 1 })
      bubbles(t, { at: 0.25, len: 1, n: 24, hz: [180, 900], amp: 0.4 })
      t.drive(1.3)
    },
  },
  splashOut: {
    seconds: 1.2,
    loud: -1,
    stereo: true,
    make: (t) => {
      t.noise({ hz: [800, 4200], q: 0.6, amp: 1, attack: 0.06, decay: 0.25 })
      whoosh(t, { len: 0.7, from: 400, to: 2600, amp: 0.6 })
      // What drips off again.
      bubbles(t, { at: 0.25, len: 0.9, n: 18, hz: [900, 3200], amp: 0.25 })
    },
  },
  splashSmall: {
    seconds: 0.7,
    loud: -6,
    stereo: true,
    takes: 3,
    gap: 0.15,
    make: (t, i) => splash(t, { size: 0.55 + 0.08 * i }),
  },
  breach: {
    seconds: 1.5,
    loud: 0,
    stereo: true,
    make: (t) => {
      splash(t, { size: 1.2 })
      whoosh(t, { len: 1.1, from: 500, to: 3800, amp: 0.8, pan: [-0.6, 0.6] })
    },
  },
  current: {
    seconds: 1.2,
    loud: -5,
    stereo: true,
    gap: 0.5,
    make: (t) => {
      whoosh(t, { len: 1.1, from: 260, to: 1300, amp: 1, pan: [-0.7, 0.7] })
      bubbles(t, { len: 0.9, n: 26, hz: [300, 1500], amp: 0.35 })
    },
  },
  glideOpen: {
    seconds: 1,
    loud: -3,
    stereo: true,
    make: (t) => {
      // The wing snaps open.
      t.noise({ len: 0.09, hz: 1100, amp: 1, decay: 0.018 })
      thump(t, { at: 0.01, hz: 110, amp: 0.7, fall: 0.05 })
      for (let i = 0; i < 6; i++)
        t.noise({
          at: 0.07 + i * 0.05,
          len: 0.05,
          hz: 800,
          amp: 0.4 / (1 + i * 0.4),
          decay: 0.014,
        })
      whoosh(t, {
        at: 0.04,
        len: 0.9,
        from: 400,
        to: 2300,
        amp: 0.8,
        peak: 0.4,
        pan: [-0.5, 0.5],
      })
    },
  },
  glideClose: {
    seconds: 0.35,
    loud: -9,
    make: (t) => void t.noise({ hz: [1400, 500], amp: 0.9, decay: 0.05 }),
  },
  balloon: {
    seconds: 0.55,
    loud: 1,
    takes: 3,
    stereo: true,
    duck: 0.55,
    make: (t, i) => {
      t.noise({
        len: 0.03,
        hz: 3200,
        q: 0.6,
        amp: 1.5,
        decay: 0.005,
        attack: 0.0004,
      })
      t.tone({
        hz: [620 + 90 * i, 110],
        amp: 0.9,
        len: 0.09,
        decay: 0.022,
        attack: 0.0005,
      })
      // The rubber flaps away.
      for (let n = 0; n < 7; n++)
        t.tone({
          at: 0.05 + n * 0.028,
          hz: [700 + 60 * n, 380],
          wave: 'square',
          amp: 0.12,
          len: 0.02,
          pan: n * 0.2 - 0.5,
        })
      t.noise({ at: 0.03, hz: [1800, 700], len: 0.4, amp: 0.4, decay: 0.09 })
      t.room(0.3, 1.2)
    },
  },
  zapped: {
    seconds: 0.7,
    loud: -2,
    stereo: true,
    make: (t) => zap(t, { len: 0.55, from: 240, to: 700, amp: 1 }),
  },
} satisfies Record<string, Recipe>
