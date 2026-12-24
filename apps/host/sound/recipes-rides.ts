import {
  applause,
  bubble,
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

const { sin, cos, exp, floor, max, min } = Math

/** Wheels on steel track, with a joint every so often. */
const rail = (t: Tape, joints: number, hum: number, amp: number) => {
  t.noise({ hz: 170, pass: 'low', q: 1.3, amp: 1.1 * amp })
  t.noise({
    hz: hum,
    q: 5,
    amp: (s) => 0.4 * amp * (0.7 + 0.3 * sin(TAU * 3 * s)),
  })
  t.noise({ hz: hum * 2.7, q: 6, amp: 0.2 * amp })
  const n = Math.round(joints * t.seconds)
  for (let i = 0; i < n; i++)
    for (const [d, a] of [
      [0, 1],
      [0.055, 0.7],
    ]) {
      const at = (i * t.seconds) / n + d
      t.ring({
        at,
        hz: 150,
        modes: struck.plate,
        amp: 0.35 * a * amp,
        len: 0.2,
      })
      t.noise({ at, len: 0.03, hz: 420, amp: 0.7 * a * amp, decay: 0.01 })
    }
}

/** What the six special ways to drive sound like, and the battle arenas. */
export const rides = {
  // Roller coaster, loop and corkscrew.
  chain: {
    seconds: 2,
    loud: -7,
    loop: true,
    stereo: true,
    make: (t) => {
      // Click, clank: the dog falls behind every tooth on the way up.
      for (let i = 0; i < 12; i++) {
        const at = i / 6
        t.ring({
          at,
          hz: 410 + 26 * t.roll.side(),
          modes: struck.plate,
          amp: 0.5,
          len: 0.22,
          pan: i % 2 ? 0.25 : -0.25,
        })
        t.ring({
          at: at + 0.012,
          hz: 1250,
          modes: struck.tin,
          amp: 0.4,
          len: 0.12,
        })
        thump(t, { at, hz: 105, amp: 0.45, fall: 0.03 })
      }
      t.noise({ hz: 240, amp: 0.35 })
      t.room(0.2, 1.2)
    },
  },
  coaster: {
    seconds: 2.4,
    loud: -5,
    loop: true,
    stereo: true,
    rate: 32000,
    make: (t) => {
      rail(t, 5, 330, 1)
      t.noise({ hz: 900, q: 0.7, amp: 0.4, pan: 0.5 })
      t.endless(0.4)
    },
  },
  // Everybody on board, over the top. Each take another crew.
  screams: {
    seconds: 2.4,
    loud: -2,
    takes: 3,
    stereo: true,
    rate: 32000,
    bus: 'voices',
    gap: 1.2,
    make: (t, i) => {
      const { roll } = t
      for (let n = 0; n < 9; n++) {
        const hz = roll.of(470, 980)
        const at = roll() ** 1.5 * 0.5
        const len = roll.of(1.1, 1.8)
        t.voice({
          at,
          len,
          hz: line(
            [0, hz * 0.75],
            [0.16, hz * 1.12],
            [len * 0.55, hz],
            [len, hz * 0.62],
          ),
          say: n % 3 === 0 ? 'uu' : n % 3 === 1 ? 'ai' : 'aa',
          head: roll.of(1.15, 1.45),
          amp: 0.4 * roll.of(0.4, 1),
          rough: 0.4,
          breath: 0.35,
          vibrato: [roll.of(5, 8), 0.5],
          pan: roll.side(),
          attack: 0.05,
          release: 0.4,
        })
      }
      people(t, {
        at: 0.1,
        len: 1.9,
        n: 8,
        tune: line([0, 1.5], [0.3, 2.2], [1.9, 1.3]),
        say: i ? 'ai' : 'ea',
        amp: 0.4,
        kids: 0.8,
        late: 0.5,
      })
      t.room(0.25, 1.5)
    },
  },
  rideIn: {
    seconds: 1.3,
    loud: -2,
    stereo: true,
    duck: 0.8,
    make: (t) => {
      whoosh(t, {
        len: 1.2,
        from: 240,
        to: 1900,
        amp: 1,
        peak: 0.5,
        pan: [-0.7, 0.7],
      })
      thump(t, { hz: 68, amp: 0.8, fall: 0.1 })
      t.tone({
        hz: [90, 210],
        wave: 'saw',
        amp: 0.2,
        attack: 0.1,
        len: 1.1,
        release: 0.3,
      })
      t.filter('low', 5200)
    },
  },
  rideOut: {
    seconds: 1,
    loud: -3,
    stereo: true,
    make: (t) => {
      whoosh(t, {
        len: 0.95,
        from: 2400,
        to: 420,
        amp: 1,
        peak: 0.15,
        pan: [0.5, -0.5],
      })
      thump(t, { hz: 74, amp: 0.7, fall: 0.08 })
    },
  },
  // Air that turns over and over inside a loop.
  loopRush: {
    seconds: 2,
    loud: -6,
    loop: true,
    stereo: true,
    make: (t) => {
      t.noise({
        hz: (s) => 620 + 330 * sin(TAU * s),
        q: 1.4,
        amp: 0.9,
        pan: (s) => 0.8 * sin(TAU * s),
      })
      t.noise({
        hz: (s) => 1500 + 700 * cos(TAU * s),
        q: 1.1,
        amp: 0.4,
        pan: (s) => -0.8 * sin(TAU * s),
      })
      t.noise({ hz: 130, pass: 'low', amp: 0.8 })
      t.endless(0.3)
    },
  },

  // On the cables of the bridge.
  railOn: {
    seconds: 1.1,
    loud: -1,
    stereo: true,
    takes: 2,
    duck: 0.8,
    make: (t, i) => {
      t.ring({ hz: 268 + 22 * i, modes: struck.plate, amp: 0.7 })
      t.ring({ hz: 1720, modes: struck.tin, amp: 0.5 })
      thump(t, { hz: 82, amp: 0.8, fall: 0.06 })
      t.noise({
        hz: [5200, 3000],
        q: 1.2,
        amp: 0.9,
        decay: 0.14,
        attack: 0.005,
      })
      sparks(t, 0.02, 0.7, 26)
    },
  },
  // Steel on steel, with a voice of its own.
  grind: {
    seconds: 2.2,
    loud: -6,
    loop: true,
    stereo: true,
    make: (t) => {
      for (const [hz, q, a, pan] of [
        [640, 9, 0.5, -0.2],
        [1130, 11, 0.55, 0.25],
        [2140, 9, 0.5, -0.3],
        [3370, 6, 0.4, 0.3],
      ])
        t.noise({
          hz: (s) => hz * (1 + 0.02 * sin(TAU * 1.36 * s + hz)),
          q,
          amp: (s) => a * (0.72 + 0.28 * sin(TAU * (hz / 53) * s)),
          pan,
        })
      t.noise({ hz: 5600, q: 0.8, amp: 0.4 })
      t.noise({ hz: 190, pass: 'low', q: 1.4, amp: 0.7 })
      sparks(t, 0, 2.1, 34)
      t.endless(0.4)
    },
  },
  railHop: {
    seconds: 0.75,
    loud: -3,
    stereo: true,
    takes: 3,
    gap: 0.1,
    make: (t, i) => {
      whoosh(t, { len: 0.3, from: 800, to: 2600, amp: 0.8 })
      t.ring({ at: 0.2, hz: 330 + 45 * i, modes: struck.plate, amp: 0.7 })
      t.noise({ at: 0.2, hz: 4300, amp: 0.8, decay: 0.05, len: 0.3 })
      sparks(t, 0.21, 0.4, 14)
    },
  },
  sparks: {
    seconds: 0.7,
    loud: -9,
    stereo: true,
    takes: 3,
    gap: 0.1,
    make: (t) => {
      t.noise({ hz: 5400, q: 1.2, amp: 0.7, decay: 0.05 })
      sparks(t, 0, 0.55, 24)
    },
  },
  // The bridge itself hums when the wind plays on it.
  cableHum: {
    seconds: 3,
    loud: -14,
    loop: true,
    stereo: true,
    rate: 22050,
    bus: 'ambience',
    make: (t) => {
      for (const [k, a] of [
        [1, 0.5],
        [2, 0.35],
        [3.01, 0.22],
        [4.02, 0.12],
      ])
        t.tone({
          hz: 92 * k,
          amp: (s) => a * (0.6 + 0.4 * sin(TAU * 0.4 * s * k)),
          pan: k % 2 ? 0.4 : -0.4,
        })
      t.noise({ hz: 460, q: 4, amp: 0.5 })
      t.endless(0.5)
    },
  },

  // Inside a giant orange.
  packer: {
    seconds: 1.7,
    loud: 1,
    stereo: true,
    duck: 0.6,
    make: (t) => {
      // A press comes down, hisses, and shuts with a wet thump.
      t.noise({ hz: [3800, 1700], q: 1, len: 0.4, amp: 0.6, attack: 0.05 })
      t.tone({ hz: [70, 120], wave: 'saw', amp: 0.25, len: 0.4, attack: 0.05 })
      thump(t, { at: 0.4, hz: 47, amp: 1.3, fall: 0.17 })
      t.noise({
        at: 0.4,
        hz: [900, 260],
        q: 1.3,
        amp: 1.1,
        decay: 0.09,
        len: 0.6,
      })
      for (let i = 0; i < 9; i++)
        bubble(
          t,
          0.43 + 0.05 * i * t.roll.of(0.6, 1.2),
          t.roll.of(190, 620),
          0.5,
          t.roll.side() * 0.6,
        )
      // The latch.
      t.ring({ at: 0.86, hz: 720, modes: struck.tin, amp: 0.6 })
      t.ring({ at: 0.95, hz: 980, modes: struck.tin, amp: 0.7 })
      t.noise({
        at: 1,
        hz: 4600,
        amp: 0.35,
        len: 0.6,
        attack: 0.02,
        decay: 0.2,
      })
    },
  },
  // A hollow thing on a wooden flume.
  roll: {
    seconds: 2.4,
    loud: -6,
    loop: true,
    stereo: true,
    rate: 32000,
    make: (t) => {
      t.noise({
        hz: 150,
        q: 3,
        amp: (s) => 1.1 * (0.75 + 0.25 * sin(TAU * 2.5 * s)),
      })
      t.noise({
        hz: 330,
        q: 5,
        amp: (s) => 0.6 * (0.7 + 0.3 * sin(TAU * 5 * s + 1)),
      })
      t.noise({ hz: 760, q: 3, amp: 0.2 })
      for (let i = 0; i < 26; i++)
        t.ring({
          at: t.roll() * 2.3,
          hz: t.roll.of(150, 420),
          modes: struck.wood,
          amp: 0.55 * t.roll(),
          pan: t.roll.side() * 0.7,
        })
      t.body(
        [
          [190, 4, 0.8],
          [410, 5, 0.5],
        ],
        0.7,
      )
      t.endless(0.4)
    },
  },
  boing: {
    seconds: 0.9,
    loud: -2,
    stereo: true,
    takes: 3,
    gap: 0.12,
    make: (t, i) => {
      // Canvas gives way, then a spring sings and settles.
      const hz = 150 * semitones(i * 2)
      thump(t, { hz: 58, amp: 0.7, fall: 0.09 })
      t.noise({ len: 0.05, hz: 1200, amp: 0.35, decay: 0.012 })
      for (const [k, a, pan] of [
        [1, 0.8, -0.1],
        [2.02, 0.4, 0.2],
        [3.05, 0.2, -0.3],
        [5.1, 0.1, 0.3],
      ])
        t.tone({
          at: 0.03,
          len: 0.8,
          hz: (s) =>
            hz *
            k *
            (1 + 0.9 * exp(-s * 9) + 0.16 * exp(-s * 3.5) * sin(TAU * 13 * s)),
          amp: a * 0.8,
          decay: 0.24 / Math.sqrt(k),
          pan,
        })
    },
  },
  ballBump: {
    seconds: 0.65,
    loud: -2,
    stereo: true,
    takes: 4,
    gap: 0.09,
    make: (t, i) => {
      // Hollow, rubbery, and wet.
      t.tone({
        hz: (s) => (118 + 14 * i) * (1 + 0.7 * exp(-s * 30)),
        amp: 1,
        decay: 0.09,
        len: 0.5,
      })
      t.tone({
        hz: (s) => (265 + 26 * i) * (1 + 0.3 * exp(-s * 24)),
        amp: 0.5,
        decay: 0.05,
        len: 0.3,
      })
      t.noise({ len: 0.09, hz: 900, amp: 0.7, decay: 0.02 })
      bubble(t, 0.05, 420 + 60 * i, 0.4, 0.3)
      bubble(t, 0.1, 640 - 50 * i, 0.3, -0.3)
    },
  },
  crate: {
    seconds: 1,
    loud: 0,
    stereo: true,
    takes: 3,
    duck: 0.8,
    gap: 0.1,
    make: (t, i) => {
      thump(t, { hz: 78 + 9 * i, amp: 0.9, fall: 0.06 })
      for (let n = 0; n < 7; n++)
        t.noise({
          at: n * 0.011 * t.roll.of(0.6, 1.4),
          len: 0.05,
          hz: t.roll.of(900, 2600),
          q: 1.4,
          amp: 1.1,
          decay: 0.012,
          pan: t.roll.side(),
        })
      debris(t, {
        at: 0.02,
        len: 0.75,
        n: 34,
        hz: [260, 1700],
        amp: 0.8,
        kind: 'wood',
      })
      t.room(0.12, 0.8)
    },
  },
  // On the edge of the roof everybody holds their breath.
  drumRoll: {
    seconds: 2.3,
    loud: 0,
    stereo: true,
    gap: 4,
    make: (t) => {
      const beat = (at: number, hz: number, amp: number, pan: number) => {
        t.tone({
          at,
          len: 0.4,
          hz: (s) => hz * (1 + 0.6 * exp(-s * 26)),
          amp,
          decay: 0.09,
          pan,
        })
        t.noise({ at, len: 0.05, hz: 340, amp: 0.4 * amp, decay: 0.02, pan })
        t.noise({ at, len: 0.015, hz: 2300, amp: 0.4 * amp, decay: 0.004, pan })
      }
      let n = 0
      for (let at = 0.01; at < 1.02; at += 0.105 - 0.055 * at) {
        beat(at, 84, 0.22 + 0.5 * at, n % 2 ? 0.45 : -0.45)
        n++
      }
      beat(1.08, 58, 1.25, 0)
      beat(1.085, 87, 0.7, 0.2)
      t.drive(1.3).room(0.25, 1.4, 0.55)
    },
  },
  // Off the edge and up, with nothing below.
  vault: {
    seconds: 1.2,
    loud: -4,
    stereo: true,
    gap: 0.3,
    make: (t) => {
      whoosh(t, {
        len: 1.1,
        from: 260,
        to: 2900,
        amp: 1,
        peak: 0.3,
        pan: [-0.5, 0.5],
      })
      thump(t, { hz: 74, amp: 0.4, fall: 0.06 })
      t.noise({ len: 1, hz: [700, 4200], q: 2.2, amp: 0.3, attack: 0.2 })
    },
  },
  // Straight through a paper door.
  paper: {
    seconds: 0.9,
    loud: -1,
    stereo: true,
    takes: 3,
    gap: 0.1,
    make: (t, i) => {
      const { roll } = t
      thump(t, { hz: 120 + 10 * i, amp: 0.45, fall: 0.03 })
      // Paper tears in many small steps, and each is a little higher.
      for (let n = 0; n < 46; n++) {
        const u = n / 46
        t.noise({
          at: 0.36 * u ** 1.25 + 0.004 * roll(),
          len: 0.03,
          hz: 1700 + 3400 * u + 900 * roll.side(),
          q: 1.1,
          amp: (0.5 + 0.7 * roll()) * (1 - 0.55 * u),
          decay: 0.007,
          pan: roll.side() * 0.8,
        })
      }
      t.noise({ len: 0.4, hz: [1200, 3800], q: 0.8, amp: 0.45, decay: 0.12 })
      debris(t, {
        at: 0.03,
        len: 0.6,
        n: 12,
        hz: [700, 2400],
        amp: 0.5,
        kind: 'wood',
      })
    },
  },
  // Squeezed out in a fountain of juice, with a cork.
  juicer: {
    seconds: 2,
    loud: 2,
    stereo: true,
    duck: 0.55,
    make: (t) => {
      // The screw turns and squelches.
      t.noise({
        hz: (s) => 420 + 260 * sin(TAU * 7 * s),
        q: 2.6,
        len: 0.62,
        amp: 1,
        attack: 0.05,
      })
      t.tone({
        hz: [95, 260],
        wave: 'saw',
        fm: [0.5, 2],
        amp: 0.3,
        len: 0.62,
        attack: 0.05,
      })
      for (let i = 0; i < 12; i++)
        bubble(t, 0.05 * i, 230 + 34 * i, 0.55, t.roll.side() * 0.5)
      // Pop!
      t.tone({
        at: 0.62,
        hz: [210, 980],
        amp: 1.2,
        len: 0.1,
        decay: 0.05,
        attack: 0.001,
      })
      t.noise({ at: 0.62, len: 0.05, hz: 1500, amp: 1.2, decay: 0.012 })
      splash(t, { at: 0.64, size: 1.2, amp: 0.9 })
      whoosh(t, {
        at: 0.62,
        len: 1.2,
        from: 700,
        to: 3600,
        amp: 0.8,
        peak: 0.1,
        pan: [-0.4, 0.4],
      })
    },
  },

  // Ball games.
  batCrack: {
    seconds: 1.5,
    loud: 3,
    stereo: true,
    duck: 0.45,
    make: (t) => {
      // The swing, then ash on leather, then the empty stadium answers.
      whoosh(t, { len: 0.16, from: 500, to: 1900, amp: 0.7, peak: 0.85 })
      t.noise({
        at: 0.15,
        len: 0.02,
        hz: 3200,
        q: 0.6,
        amp: 2,
        decay: 0.003,
        attack: 0.0003,
      })
      t.ring({
        at: 0.15,
        hz: 520,
        modes: [
          [1, 1, 0.028],
          [2.24, 0.9, 0.02],
          [3.9, 0.7, 0.012],
          [6.3, 0.4, 0.007],
        ],
        amp: 1.6,
      })
      thump(t, { at: 0.15, hz: 130, amp: 0.8, fall: 0.03 })
      t.room(0.35, 2.2, 0.55)
      whoosh(t, {
        at: 0.18,
        len: 1.1,
        from: 2400,
        to: 600,
        amp: 0.7,
        peak: 0.1,
        pan: [0, 0.9],
      })
    },
  },
  kick: {
    seconds: 0.5,
    loud: 0,
    takes: 3,
    gap: 0.1,
    make: (t, i) => {
      t.tone({
        hz: (s) => (92 + 8 * i) * (1 + 1.2 * exp(-s * 45)),
        amp: 1.2,
        decay: 0.06,
        len: 0.4,
      })
      t.ring({ hz: 330 + 30 * i, modes: struck.skin, amp: 0.4, len: 0.1 })
      t.noise({ len: 0.04, hz: 1300, amp: 0.9, decay: 0.009 })
      t.tone({ at: 0.01, hz: 610, amp: 0.12, decay: 0.07 })
    },
  },
  // A loose ball on the grass.
  ballBounce: {
    seconds: 0.4,
    loud: -8,
    takes: 3,
    gap: 0.08,
    make: (t, i) => {
      t.tone({
        hz: (s) => (105 + 12 * i) * (1 + 0.5 * exp(-s * 40)),
        amp: 1,
        decay: 0.045,
        len: 0.3,
      })
      t.noise({ len: 0.05, hz: 700, amp: 0.5, decay: 0.012 })
      t.tone({ hz: 560, amp: 0.1, decay: 0.05 })
    },
  },
  refWhistle: {
    seconds: 0.85,
    loud: -4,
    takes: 2,
    gap: 0.6,
    bus: 'voices',
    make: (t, i) => {
      // The pea rattles round in it.
      for (const at of i ? [0, 0.22] : [0])
        t.tone({
          at,
          len: i ? (at ? 0.5 : 0.14) : 0.6,
          hz: (s) => 2380 + 130 * sin(TAU * 38 * s),
          amp: (s) => 0.5 * (0.7 + 0.3 * sin(TAU * 38 * s)),
          attack: 0.01,
          release: 0.04,
        })
      t.noise({ hz: 2500, q: 3, amp: 0.2, len: 0.7, release: 0.1 })
    },
  },
  net: {
    seconds: 0.6,
    loud: -5,
    stereo: true,
    make: (t) => {
      t.noise({ hz: [2600, 900], q: 0.8, amp: 1, attack: 0.012, decay: 0.09 })
      for (let i = 0; i < 12; i++)
        t.noise({
          at: 0.02 + 0.25 * t.roll(),
          len: 0.03,
          hz: t.roll.of(1200, 3800),
          amp: 0.5 * t.roll(),
          decay: 0.008,
          pan: t.roll.side(),
        })
      t.tone({ hz: 84, amp: 0.4, decay: 0.05 })
    },
  },
  goalPost: {
    seconds: 1,
    loud: -1,
    takes: 2,
    gap: 0.2,
    make: (t, i) => {
      t.ring({
        hz: 612 + 37 * i,
        modes: [
          [1, 1, 0.34],
          [2.76, 0.6, 0.18],
          [5.4, 0.35, 0.08],
          [8.9, 0.2, 0.04],
        ],
        amp: 0.8,
      })
      thump(t, { hz: 110, amp: 0.5, fall: 0.04 })
    },
  },
  save: {
    seconds: 0.5,
    loud: -1,
    takes: 2,
    make: (t, i) => {
      t.noise({ len: 0.08, hz: 950 + 120 * i, amp: 1.1, decay: 0.018 })
      thump(t, { hz: 105, amp: 0.9, fall: 0.045 })
      t.noise({ at: 0.05, hz: [1600, 700], amp: 0.3, decay: 0.07 })
    },
  },

  // Up, round and down again.
  launchCount: {
    // Three pips and a long one, as at mission control.
    seconds: 2.6,
    loud: -4,
    bus: 'voices',
    gap: 2,
    make: (t) => {
      for (const at of [0, 0.5, 1, 1.5])
        t.tone({
          at,
          len: at === 1.5 ? 0.9 : 0.12,
          hz: at === 1.5 ? 1175 : 880,
          amp: 0.45,
          attack: 0.004,
          release: 0.01,
        })
      radio(t, 0.05)
    },
  },
  rocket: {
    seconds: 4.2,
    loud: 4,
    stereo: true,
    rate: 32000,
    duck: 0.3,
    gap: 2,
    make: (t) => {
      const swell = line([0, 0], [0.12, 1], [1.4, 1.1], [4.2, 0.05])
      t.noise({ hz: [70, 45], pass: 'low', q: 1.6, amp: (s) => 1.8 * swell(s) })
      t.noise({ hz: [260, 130], q: 0.6, amp: (s) => 1.2 * swell(s), pan: -0.4 })
      t.noise({ hz: [900, 380], q: 0.6, amp: (s) => 0.8 * swell(s), pan: 0.4 })
      // The crackle of an engine that is too loud for the air.
      for (let i = 0; i < 230; i++) {
        const at = 0.1 + 3.4 * t.roll() ** 1.3
        t.noise({
          at,
          len: 0.025,
          hz: t.roll.of(500, 2600),
          q: 0.7,
          amp: 1.5 * t.roll() ** 2 * swell(at),
          decay: 0.006,
          pan: t.roll.side(),
        })
      }
      thump(t, { at: 0.08, hz: 34, amp: 1.5, fall: 0.4 })
      t.drive(1.8)
    },
  },
  cannon: {
    seconds: 1.5,
    loud: 2,
    stereo: true,
    duck: 0.6,
    make: (t) => {
      t.tone({
        hz: (s) => 41 + 120 * exp(-s * 20),
        amp: 1.3,
        decay: 0.22,
        len: 1,
      })
      t.noise({ hz: [1900, 200], pass: 'low', amp: 1.4, decay: 0.12 })
      whoosh(t, {
        at: 0.03,
        len: 1.4,
        from: 500,
        to: 2900,
        amp: 0.9,
        peak: 0.15,
        pan: [-0.3, 0.7],
      })
      t.drive(1.8)
    },
  },
  // In a helmet: in, and out.
  breath: {
    seconds: 3.6,
    loud: -12,
    loop: true,
    make: (t) => {
      t.noise({
        at: 0.1,
        len: 1.25,
        hz: line([0, 900], [1.2, 1500]),
        q: 1.7,
        amp: line([0, 0], [0.5, 0.8], [1.25, 0]),
        release: 0.1,
      })
      t.noise({
        at: 1.75,
        len: 1.5,
        hz: line([0, 760], [1.5, 420]),
        q: 1.6,
        amp: line([0, 0], [0.25, 1], [1.5, 0]),
        release: 0.1,
      })
      t.noise({ at: 1.68, len: 0.05, hz: 1900, amp: 0.4, decay: 0.012 })
      t.body(
        [
          [420, 3, 0.6],
          [1050, 3, 0.4],
        ],
        0.5,
      )
      t.comb(0.0046, 0.45, 0.4)
    },
  },
  radioBeep: {
    // The end of what somebody said from far below.
    seconds: 1,
    loud: -9,
    takes: 3,
    bus: 'voices',
    gap: 1,
    make: (t, i) => {
      const { roll } = t
      let at = 0.03
      for (let n = 0; n < 3 + i; n++) {
        const len = roll.of(0.07, 0.15)
        t.voice({
          at,
          len,
          hz: roll.of(120, 170),
          say:
            'aeiou'[Math.floor(roll() * 5)] + 'aeiou'[Math.floor(roll() * 5)],
          amp: 1,
          attack: 0.01,
          release: 0.02,
        })
        at += len + 0.02
      }
      t.drive(3).filter('high', 500, 0.9).filter('low', 2600, 0.9)
      t.tone({ at: at + 0.05, len: 0.13, hz: 2525, amp: 0.25, release: 0.005 })
      radio(t, 0.06)
    },
  },
  float: {
    seconds: 1.4,
    loud: -5,
    stereo: true,
    tuned: true,
    make: (t) => {
      for (const [i, m] of [72, 79, 86, 91].entries())
        solo(t, 'vibes', m, {
          at: i * 0.09,
          amp: 0.4,
          len: 1,
          pan: i * 0.4 - 0.6,
        })
      t.noise({ hz: [500, 1400], q: 2, amp: 0.25, attack: 0.3, decay: 0.5 })
    },
  },
  // The shield glows and the whole kart shakes.
  reentry: {
    seconds: 2.4,
    loud: -2,
    loop: true,
    stereo: true,
    rate: 32000,
    make: (t) => {
      t.noise({
        hz: 95,
        pass: 'low',
        q: 1.6,
        amp: (s) => 1.5 * (0.8 + 0.2 * sin(TAU * 12.5 * s)),
      })
      t.noise({
        hz: 480,
        q: 0.6,
        amp: (s) => 0.9 * (0.7 + 0.3 * sin(TAU * 7.5 * s)),
        pan: -0.4,
      })
      t.noise({
        hz: 1500,
        q: 0.6,
        amp: (s) => 0.5 * (0.7 + 0.3 * sin(TAU * 10 * s + 1)),
        pan: 0.4,
      })
      debris(t, { len: 2.3, n: 26, hz: [260, 1100], amp: 0.35, kind: 'tin' })
      t.drive(1.7)
      t.endless(0.4)
    },
  },
  boom: {
    seconds: 2.2,
    loud: 3,
    stereo: true,
    duck: 0.45,
    make: (t) => {
      t.tone({
        hz: (s) => 33 + 80 * exp(-s * 13),
        amp: 1.4,
        decay: 0.42,
        len: 2,
      })
      t.noise({ hz: [1500, 110], pass: 'low', amp: 1.5, decay: 0.26 })
      t.noise({
        at: 0.05,
        hz: [3800, 1100],
        q: 0.6,
        amp: 0.6,
        attack: 0.05,
        decay: 0.5,
        pan: 0.2,
      })
      debris(t, {
        at: 0.1,
        len: 1.3,
        n: 18,
        hz: [300, 1500],
        amp: 0.35,
        kind: 'tin',
      })
      t.drive(1.9)
    },
  },

  // The pier is a pinball machine.
  flipper: {
    seconds: 0.55,
    loud: -1,
    takes: 2,
    stereo: true,
    gap: 0.1,
    make: (t, i) => {
      // The coil, the bat, the rubber.
      t.noise({ len: 0.03, hz: 1900, amp: 1.2, decay: 0.006 })
      t.tone({ hz: [160 + 20 * i, 72], amp: 1.1, len: 0.14, decay: 0.035 })
      t.ring({ hz: 440, modes: struck.wood, amp: 0.8 })
      whoosh(t, {
        at: 0.02,
        len: 0.4,
        from: 700,
        to: 3400,
        amp: 0.7,
        peak: 0.2,
      })
      t.ring({ at: 0.09, hz: 300, modes: struck.wood, amp: 0.35 })
    },
  },
  bumper: {
    seconds: 0.9,
    loud: 0,
    takes: 4,
    stereo: true,
    tuned: true,
    gap: 0.07,
    duck: 0.85,
    make: (t, i) => {
      t.tone({ hz: [330, 95], amp: 1, len: 0.14, decay: 0.035 })
      t.noise({ len: 0.03, hz: 2100, amp: 0.8, decay: 0.006 })
      const m = [84, 88, 91, 96][i]
      for (const at of [0.01, 0.075])
        t.ring({
          at,
          hz: 440 * semitones(m - 69),
          modes: struck.bell,
          amp: 0.45,
          pan: at > 0.05 ? 0.4 : -0.4,
        })
    },
  },
  // The score runs up on its reels.
  bells: {
    seconds: 1.3,
    loud: -4,
    stereo: true,
    tuned: true,
    takes: 2,
    gap: 0.3,
    make: (t, i) => {
      for (let n = 0; n < 11; n++) {
        const m = 84 + [0, 4, 7, 12, 7, 4][(n + i) % 6]
        t.ring({
          at: n * 0.075,
          hz: 440 * semitones(m - 69),
          modes: struck.glock,
          amp: 0.4,
          len: 0.35,
          pan: n % 2 ? 0.5 : -0.5,
        })
        t.ring({ at: n * 0.075, hz: 2300, modes: struck.wood, amp: 0.25 })
      }
    },
  },
  multiball: {
    seconds: 2,
    loud: 0,
    stereo: true,
    tuned: true,
    duck: 0.5,
    gap: 2,
    make: (t) => {
      for (let n = 0; n < 20; n++)
        t.tone({
          at: n * 0.06,
          len: 0.055,
          hz: 523.25 * semitones(scale(n % 10)),
          wave: 'square',
          amp: 0.18,
          pan: sin(n),
        })
      for (let n = 0; n < 14; n++)
        t.ring({
          at: 0.6 + n * 0.08,
          hz: 1568 * (n % 2 ? 1.335 : 1),
          modes: struck.bell,
          amp: 0.3,
          len: 0.4,
          pan: n % 2 ? 0.5 : -0.5,
        })
      t.noise({ at: 1, hz: 300, amp: 0.4, attack: 0.3, len: 0.9 })
    },
  },

  // Small and big again.
  shrink: {
    seconds: 1.15,
    loud: 1,
    stereo: true,
    duck: 0.55,
    gap: 0.3,
    make: (t) => {
      zap(t, { len: 0.7, from: 300, to: 2400, amp: 1 })
      for (let i = 0; i < 9; i++)
        t.tone({
          at: i * 0.07,
          hz: 392 * semitones(scale(i) * 1.02),
          wave: 'soft',
          amp: 0.5 * (1 - i / 14),
          len: 0.09,
          decay: 0.05,
          pan: i % 2 ? 0.4 : -0.4,
        })
      t.tone({ at: 0.68, hz: [1700, 3100], amp: 0.35, len: 0.1, decay: 0.05 })
    },
  },
  grow: {
    seconds: 1.4,
    loud: 2,
    stereo: true,
    duck: 0.5,
    gap: 0.3,
    make: (t) => {
      zap(t, { len: 0.8, from: 1500, to: 90, amp: 1 })
      for (let i = 0; i < 9; i++)
        t.tone({
          at: i * 0.075,
          hz: 1175 * semitones(-scale(i) * 1.02),
          wave: 'soft',
          amp: 0.3 + 0.04 * i,
          len: 0.1,
          decay: 0.06,
          pan: i % 2 ? 0.4 : -0.4,
        })
      thump(t, { at: 0.72, hz: 44, amp: 1.4, fall: 0.17 })
      t.noise({ at: 0.72, hz: [900, 200], amp: 0.8, decay: 0.1, len: 0.5 })
    },
  },
  // Six feet the size of a bus stop.
  antStep: {
    seconds: 0.5,
    loud: -8,
    takes: 4,
    stereo: true,
    gap: 0.07,
    make: (t, i) => {
      thump(t, { hz: 62 + 7 * i, amp: 1, fall: 0.05 })
      t.noise({
        at: 0.012,
        hz: 2500,
        q: 0.8,
        amp: 0.4,
        attack: 0.02,
        decay: 0.05,
      })
      t.ring({ hz: 210 + 30 * i, modes: struck.wood, amp: 0.6 })
      t.ring({ at: 0.05, hz: 1500, modes: struck.wood, amp: 0.15 })
    },
  },

  // Bigfoot in a hurry: large, barefoot and in a very good mood.
  bigStep: {
    seconds: 0.5,
    loud: 1,
    takes: 4,
    gap: 0.06,
    steps: true,
    make: (t, i) => {
      thump(t, { hz: 58 + 5 * i, amp: 1, fall: 0.05 })
      // A bare sole slaps the road, and a little snow and gravel jumps.
      t.noise({ len: 0.09, hz: 520 + 60 * i, q: 0.9, amp: 0.7, decay: 0.022 })
      t.tone({ at: 0.01, len: 0.12, hz: [210, 120], amp: 0.3, decay: 0.04 })
      t.noise({ at: 0.05, len: 0.16, hz: 2300, amp: 0.16, decay: 0.04 })
    },
  },
  bigfoot: {
    seconds: 1.4,
    loud: 1,
    stereo: true,
    takes: 3,
    gap: 4,
    bus: 'voices',
    make: (t, i) => {
      // Hoo, hoo, hup! Up at the end, as when one meets a friend.
      const k = [1, 1.1, 0.94][i]
      for (const [at, len, from, to, say, amp] of [
        [0, 0.2, 150, 178, 'uo', 0.7],
        [0.26, 0.2, 162, 196, 'uo', 0.8],
        [0.54, 0.42, 190, 285, 'oa', 1],
      ] as const)
        t.voice({
          at,
          len,
          hz: line([0, from * k], [len * 0.6, to * k], [len, to * k * 0.86]),
          say,
          head: 0.86,
          rough: 0.18,
          breath: 0.2,
          amp,
          attack: 0.03,
          release: 0.1,
        })
      for (const at of [1.0, 1.12])
        t.voice({
          at,
          len: 0.09,
          hz: [210 * k, 165 * k],
          say: 'o',
          head: 0.9,
          breath: 0.45,
          amp: 0.4,
        })
      t.room(0.12, 1.2)
    },
  },
  // The town's tree under his arm, with everything still on it.
  treeBells: {
    seconds: 2.6,
    loud: -4,
    loop: true,
    stereo: true,
    make: (t) => {
      const { roll } = t
      // It swings with his steps, two in just over half a second.
      for (let at = 0; at < 2.5; at += 0.275)
        for (let n = 0; n < 5; n++)
          t.ring({
            at: at + 0.09 * roll(),
            hz: roll.of(2100, 4300),
            modes: struck.tin,
            amp: 0.7 * roll.of(0.3, 1),
            len: 0.25,
            pan: roll.side() * 0.6,
          })
      for (let i = 0; i < 9; i++)
        t.ring({
          at: 2.4 * ((i + roll()) / 9),
          hz: 440 * semitones(79 + scale(i % 5) - 69),
          modes: struck.glock,
          amp: 0.22,
          len: 0.5,
          pan: roll.side() * 0.5,
        })
      t.noise({
        hz: 3600,
        q: 0.7,
        amp: (s) => 0.035 * (0.5 + 0.5 * sin(TAU * 3.64 * s)),
      })
      t.endless(0.4)
    },
  },
  // Gas jets on both sides of the ramp. Whoomp.
  gasFlames: {
    seconds: 2.1,
    loud: -1,
    stereo: true,
    takes: 2,
    gap: 1,
    make: (t) => {
      for (const [at, pan] of [
        [0, -0.6],
        [0.13, 0.6],
      ]) {
        thump(t, { at, hz: 54, amp: 0.8, fall: 0.1, pan: pan * 0.5 })
        t.noise({
          at,
          len: 1.8,
          hz: line([0, 300], [0.12, 1100], [1.8, 420]),
          q: 0.6,
          amp: (s) => (1 - s / 1.8) * (0.8 + 0.2 * sin(TAU * 17 * s)),
          attack: 0.05,
          release: 0.4,
          pan,
        })
      }
      t.drive(1.3)
    },
  },
  // A ball of juice that floated there until just now.
  juicePop: {
    seconds: 0.55,
    loud: -4,
    stereo: true,
    takes: 3,
    gap: 0.08,
    make: (t, i) => {
      t.tone({ hz: [240 + 40 * i, 900], amp: 0.8, len: 0.09, decay: 0.04 })
      t.noise({ len: 0.2, hz: [1500, 3200], amp: 0.7, decay: 0.04 })
      bubbles(t, { at: 0.03, len: 0.35, n: 9, hz: [420, 1500], amp: 0.55 })
    },
  },
  // Someone in red crosses below the clouds, from left to right.
  sleigh: {
    seconds: 3.4,
    loud: 0,
    stereo: true,
    gap: 3,
    duck: 0.7,
    make: (t) => {
      const way = (s: number) => Math.min(1, s / 3)
      for (let n = 0; n < 21; n++) {
        const at = n * 0.145
        const near = sin(Math.PI * Math.min(1, 0.12 + 0.8 * way(at)))
        solo(t, 'sleigh', 0, {
          at,
          amp: (n % 2 ? 1.6 : 2.6) * near,
          len: 0.4,
          pan: way(at) * 1.6 - 0.8,
        })
      }
      // Ho, ho, ho.
      for (const n of [0, 1, 2])
        t.voice({
          at: 0.95 + n * 0.36,
          len: 0.27,
          hz: [146 - 9 * n, 118 - 8 * n],
          say: 'oo',
          head: 0.85,
          breath: 0.35,
          amp: 0.2,
          attack: 0.03,
          release: 0.09,
          pan: n * 0.25 - 0.25,
        })
      t.room(0.25, 2)
    },
  },
  // The barrel of the wave.
  barrel: {
    seconds: 4,
    loud: -4,
    loop: true,
    stereo: true,
    rate: 32000,
    make: (t) => {
      t.noise({
        hz: 130,
        pass: 'low',
        q: 1.5,
        amp: (s) => 1.3 * (0.8 + 0.2 * sin((TAU * s) / 1.8)),
      })
      t.noise({
        hz: (s) => 420 + 130 * sin((TAU * s) / 3.6),
        q: 1.6,
        amp: 0.9,
        pan: (s) => 0.7 * sin((TAU * s) / 3.6),
      })
      t.noise({
        hz: 2300,
        q: 0.5,
        amp: (s) => 0.5 * (0.65 + 0.35 * sin((TAU * s) / 1.2)),
        pan: (s) => -0.7 * sin((TAU * s) / 3.6),
      })
      bubbles(t, { len: 3.4, n: 44, hz: [260, 1300], amp: 0.2 })
      t.comb(0.011, 0.5, 0.35)
      t.endless(0.4)
    },
  },
  waveCrash: {
    seconds: 3,
    loud: 1,
    stereo: true,
    rate: 32000,
    duck: 0.6,
    gap: 1.5,
    make: (t) => {
      t.noise({
        hz: [180, 70],
        pass: 'low',
        q: 1.2,
        amp: 1.5,
        attack: 0.05,
        decay: 0.8,
      })
      t.noise({
        hz: [700, 2600],
        q: 0.5,
        amp: 1.1,
        attack: 0.1,
        decay: 0.7,
        pan: -0.3,
      })
      t.noise({
        hz: [4800, 2200],
        q: 0.5,
        amp: 0.7,
        attack: 0.3,
        decay: 0.9,
        pan: 0.3,
      })
      bubbles(t, { at: 0.4, len: 2, n: 34, hz: [300, 1900], amp: 0.2 })
    },
  },

  // Snow globes and what connects them.
  portal: {
    seconds: 1.6,
    loud: -2,
    stereo: true,
    takes: 2,
    duck: 0.6,
    gap: 0.12,
    make: (t, take) => {
      // In at one ear and out at the other, with the pitch turned inside out.
      t.tone({
        hz: line([0, 180], [0.45, 1250 - 250 * take], [0.55, 90], [1.3, 420]),
        wave: 'triangle',
        fm: [1.5, 2],
        amp: 0.4,
        len: 1.4,
        pan: (s) => (s < 0.5 ? -s * 1.8 : 0.9 - (s - 0.5)),
      })
      t.noise({
        hz: line([0, 300], [0.48, 3000], [0.58, 500], [1.4, 1400]),
        q: 2.2,
        amp: line([0, 0.1], [0.48, 1], [0.62, 0.9], [1.5, 0]),
        pan: (s) => (s < 0.5 ? -0.8 : 0.8),
      })
      t.tone({
        at: 0.5,
        hz: (s) => 45 + 70 * exp(-s * 14),
        amp: 0.9,
        decay: 0.16,
        len: 0.8,
      })
      glitter(t, {
        at: 0.52,
        len: 0.5,
        n: 10,
        from: 84,
        rise: -8,
        amp: 0.35,
        glass: true,
      })
    },
  },
  portalHum: {
    seconds: 4,
    loud: -14,
    loop: true,
    stereo: true,
    make: (t) => {
      for (const [k, a, w] of [
        [1, 0.5, 0.5],
        [1.5, 0.3, 0.75],
        [2, 0.3, 0.25],
        [3, 0.16, 1],
        [4.5, 0.08, 1.25],
      ])
        t.tone({
          hz: 110 * k,
          amp: (s) => a * (0.6 + 0.4 * sin(TAU * w * s)),
          pan: (s) => 0.7 * sin(TAU * w * 0.5 * s + k),
        })
      t.noise({ hz: (s) => 1300 + 700 * sin(TAU * 0.25 * s), q: 6, amp: 0.3 })
      t.endless(0.4)
    },
  },
  // Somebody picks up the globe. The music box in its foot runs away.
  shake: {
    seconds: 3,
    loud: 1,
    stereo: true,
    tuned: true,
    duck: 0.4,
    gap: 2,
    make: (t) => {
      for (let i = 0; i < 7; i++) {
        t.noise({
          at: i * 0.13,
          len: 0.2,
          hz: i % 2 ? 1900 : 1200,
          q: 0.8,
          amp: 0.7,
          attack: 0.05,
          decay: 0.05,
          pan: i % 2 ? 0.7 : -0.7,
        })
        t.tone({ at: i * 0.13, hz: [90, 60], amp: 0.6, len: 0.14, decay: 0.05 })
      }
      for (let i = 0; i < 34; i++) {
        const u = i / 34
        const m = 72 + scale(Math.round(i < 17 ? i : 34 - i))
        t.ring({
          at: 0.15 + 1.5 * u ** 0.8,
          hz: 440 * semitones(m - 69),
          modes: struck.glock,
          amp: 0.3,
          len: 1,
          pan: sin(u * 9) * 0.8,
        })
      }
      debris(t, {
        at: 0.1,
        len: 1,
        n: 12,
        hz: [1500, 4200],
        amp: 0.2,
        kind: 'glass',
      })
      t.room(0.3, 1.4, 0.3)
    },
  },
  floating: {
    seconds: 4,
    loud: -10,
    loop: true,
    stereo: true,
    tuned: true,
    make: (t) => {
      for (const [i, m] of [72, 76, 79, 84].entries())
        t.tone({
          hz: 440 * semitones(m - 69),
          amp: (s) => 0.2 * (0.5 + 0.5 * sin(TAU * (0.25 + 0.25 * i) * s + i)),
          pan: (s) => 0.8 * sin(TAU * 0.25 * s + i * 1.6),
        })
      t.noise({
        hz: 6200,
        q: 1.4,
        amp: (s) => 0.16 * (0.6 + 0.4 * sin(TAU * 0.5 * s)),
      })
      t.endless(0.4)
    },
  },

  // Jojo, enormous, in her box.
  purr: {
    seconds: 4.6,
    loud: -7,
    loop: true,
    rate: 22050,
    bus: 'voices',
    make: (t) => {
      // 25 beats a second, in and out, never a pause between.
      const inn = line(
        [0, 0.4],
        [0.25, 0.9],
        [1.8, 0.8],
        [2.1, 0.45],
        [2.35, 1],
        [4.1, 0.85],
        [4.6, 0.4],
      )
      const beat = (s: number) => {
        const p = (s * (s < 2.1 ? 26 : 23.5)) % 1
        return exp(-p * 4.2)
      }
      t.noise({ hz: 110, q: 1.2, amp: (s) => 1.7 * inn(s) * beat(s) })
      t.noise({ hz: 290, q: 1.6, amp: (s) => 0.8 * inn(s) * beat(s) })
      t.noise({ hz: 850, q: 1.2, amp: (s) => 0.24 * inn(s) * beat(s) })
      t.noise({ hz: 520, q: 0.8, amp: (s) => 0.12 * inn(s) })
      t.endless(0.3)
    },
  },
  snore: {
    seconds: 4.4,
    loud: -7,
    loop: true,
    rate: 22050,
    bus: 'voices',
    make: (t) => {
      const rattle = (hz: number) => (s: number) =>
        0.35 + 0.65 * max(0, sin(TAU * hz * s)) ** 3
      const slow = rattle(29)
      t.noise({
        at: 0.1,
        len: 1.5,
        hz: line([0, 260], [1.4, 420]),
        q: 2.4,
        amp: (s) => 1.3 * sin((Math.PI * s) / 1.5) * slow(s),
      })
      t.noise({
        at: 0.1,
        len: 1.5,
        hz: 1050,
        q: 2,
        amp: (s) => 0.25 * sin((Math.PI * s) / 1.5) * slow(s),
      })
      // Out again through the nose, with a small whistle.
      t.noise({
        at: 2,
        len: 1.7,
        hz: line([0, 600], [1.7, 300]),
        q: 1.4,
        amp: (s) => 0.4 * sin((Math.PI * s) / 1.7) ** 2,
      })
      t.tone({
        at: 2.2,
        len: 1.2,
        hz: line([0, 980], [0.5, 1120], [1.2, 760]),
        amp: (s) => 0.1 * sin((Math.PI * s) / 1.2),
      })
    },
  },
  // Half asleep: "mrrp?"
  mrrp: {
    seconds: 0.75,
    loud: 0,
    takes: 2,
    bus: 'voices',
    duck: 0.6,
    make: (t, i) => {
      t.voice({
        len: 0.5,
        hz: line([0, 330], [0.24, 410], [0.5, 660 + 60 * i]),
        say: 'uea',
        when: [0, 0.55, 1],
        head: 1.45,
        amp: (s) => 0.9 * (s < 0.3 ? 0.55 + 0.45 * sin(TAU * 27 * s) : 1),
        rough: 0.2,
        breath: 0.12,
        attack: 0.03,
        release: 0.1,
      })
      t.noise({
        len: 0.3,
        hz: 260,
        q: 1.5,
        amp: (s) => 0.5 * max(0, sin(TAU * 27 * s)),
      })
    },
  },
  meow: {
    seconds: 1.05,
    loud: -2,
    takes: 3,
    bus: 'voices',
    make: (t, i) =>
      void t.voice({
        len: 0.85,
        hz: line(
          [0, 520 + 40 * i],
          [0.2, 760 + 60 * i],
          [0.5, 700],
          [0.85, 430],
        ),
        say: 'miau',
        when: [0, 0.16, 0.5, 1],
        head: 1.4,
        amp: 0.9,
        rough: 0.12,
        breath: 0.1,
        attack: 0.05,
        release: 0.16,
        vibrato: [6, 0.15],
      }),
  },
  // Wide awake, and she wants everyone to know.
  yawn: {
    seconds: 2.8,
    loud: -2,
    stereo: true,
    bus: 'voices',
    gap: 3,
    make: (t) => {
      // A fat cat opens her mouth, and it goes on and on.
      const hz = line([0, 210], [0.5, 330], [1.3, 290], [2.4, 120])
      for (const [k, pan, amp] of [
        [1, -0.15, 1],
        [0.503, 0.2, 0.6],
      ])
        t.voice({
          len: 2.4,
          hz: (s) => hz(s) * k,
          say: 'eaaou',
          when: [0, 0.18, 0.55, 0.8, 1],
          head: 0.92 * k ** 0.2,
          amp,
          breath: 0.45,
          rough: 0.18,
          attack: 0.25,
          release: 0.5,
          pan,
        })
      t.noise({
        at: 0.1,
        len: 2.3,
        hz: line([0, 900], [0.8, 1900], [2.3, 500]),
        q: 1.4,
        amp: (s) => 0.4 * sin(min(1, s / 2.3) * Math.PI),
      })
      // Lips and a small tongue at the end of it.
      for (const at of [2.45, 2.6]) bubble(t, at, 700, 0.35, 0.1)
      t.room(0.15, 0.8, 0.6)
    },
  },
  announce: {
    seconds: 4.4,
    loud: -8,
    stereo: true,
    rate: 32000,
    bus: 'voices',
    gap: 8,
    takes: 2,
    make: (t, i) => {
      // Bing, bong, and somebody says something about gate 25.
      const { roll } = t
      for (const [n, m] of [
        [79, 76, 72],
        [72, 76, 79],
      ][i].entries())
        solo(t, 'vibes', m, { at: 0.02 + n * 0.32, amp: 0.7, len: 0.9 })
      const say = t.fresh(t.seconds, false)
      let at = 1.35
      for (let n = 0; n < 13; n++) {
        const len = roll.of(0.09, 0.19)
        const fall = n / 13
        say.voice({
          at,
          len,
          hz: roll.of(195, 235) * (1.08 - 0.22 * fall),
          say: 'aeiou'[floor(roll() * 5)] + 'aeiou'[floor(roll() * 5)],
          head: 1.16,
          amp: 0.9,
          attack: 0.015,
          release: 0.03,
        })
        if (roll() < 0.5)
          say.noise({ at, len: 0.05, hz: 4200, q: 1, amp: 0.3, decay: 0.02 })
        at += len + (n % 5 === 4 ? 0.16 : 0.025)
      }
      say.filter('high', 420, 0.8).filter('low', 3000, 0.8)
      t.add(say)
      t.room(0.45, 2.2, 0.5)
    },
  },
  sneeze: {
    seconds: 3.4,
    loud: 1,
    stereo: true,
    bus: 'voices',
    gap: 2,
    make: (t) => {
      // A teddy the size of a house. The blast comes 1.8 s after it begins.
      const ah = (at: number, hz: number, len: number, amp: number) => {
        t.voice({
          at,
          len,
          hz: (s) => hz * (1 + 0.35 * s),
          say: 'a',
          head: 0.72,
          amp,
          breath: 0.5,
          attack: 0.12,
          release: 0.1,
          pan: 0.15,
        })
        t.noise({
          at,
          len,
          hz: (s) => 700 + 1500 * s,
          q: 1.2,
          amp: (s) => 0.35 * amp * sin((Math.PI * s) / len),
        })
      }
      ah(0, 150, 0.5, 0.35)
      ah(0.75, 185, 0.75, 0.55)
      t.noise({ at: 1.76, len: 0.16, hz: 3800, q: 0.8, amp: 1.1, decay: 0.07 })
      t.voice({
        at: 1.83,
        len: 0.75,
        hz: (s) => 260 - 170 * s,
        say: 'u',
        head: 0.7,
        amp: 1,
        rough: 0.5,
        breath: 0.6,
        attack: 0.01,
        release: 0.4,
      })
      for (const pan of [-0.8, 0, 0.8])
        t.noise({
          at: 1.8,
          len: 1.4,
          hz: (s) => 2200 - 1100 * s + 300 * pan,
          q: 0.7,
          amp: (s) => 0.9 * exp(-s * 2.2),
          pan,
        })
      thump(t, { at: 1.8, hz: 60, amp: 0.8, fall: 0.2 })
      t.room(0.2, 1.2, 0.5)
    },
  },
  yowl: {
    seconds: 2,
    loud: 3,
    stereo: true,
    bus: 'voices',
    duck: 0.4,
    gap: 1,
    make: (t) => {
      const hz = line(
        [0, 300],
        [0.35, 620],
        [0.9, 690],
        [1.3, 540],
        [1.75, 300],
      )
      t.voice({
        len: 1.75,
        hz,
        say: 'oaeau',
        when: [0, 0.25, 0.5, 0.75, 1],
        head: 1.05,
        amp: 1,
        rough: 0.55,
        breath: 0.2,
        attack: 0.09,
        release: 0.25,
        vibrato: [7, 0.4],
      })
      t.voice({
        len: 1.75,
        hz: (s) => hz(s) * 0.5,
        say: 'oaeau',
        head: 0.8,
        amp: 0.6,
        rough: 0.7,
        breath: 0.3,
        attack: 0.09,
        release: 0.25,
        pan: 0.2,
      })
      t.drive(1.6)
      t.room(0.35, 1.5)
    },
  },
  swat: {
    seconds: 1,
    loud: 2,
    stereo: true,
    takes: 2,
    duck: 0.6,
    gap: 0.2,
    make: (t, i) => {
      whoosh(t, {
        len: 0.24,
        from: 260,
        to: 1300,
        amp: 1.1,
        peak: 0.8,
        pan: [-0.6, 0.2],
      })
      // A pillow with claws in it.
      thump(t, { at: 0.22, hz: 44 + 4 * i, amp: 1.4, fall: 0.13 })
      t.noise({ at: 0.22, hz: [1200, 300], amp: 1, decay: 0.05, len: 0.4 })
      for (let n = 0; n < 4; n++)
        t.ring({
          at: 0.24 + n * 0.018,
          hz: 2600 + 330 * n,
          modes: struck.wood,
          amp: 0.4,
        })
      cardboard(t, 0.25, 0.5, 0.7)
    },
  },
  pawStep: {
    seconds: 0.5,
    loud: -4,
    takes: 3,
    gap: 0.12,
    make: (t, i) => {
      thump(t, { hz: 48 + 5 * i, amp: 1.2, fall: 0.09 })
      t.noise({ hz: 420, amp: 0.6, decay: 0.04, len: 0.25 })
    },
  },
  cardboard: {
    seconds: 0.5,
    loud: -3,
    stereo: true,
    takes: 4,
    gap: 0.09,
    make: (t, i) => {
      t.ring({
        hz: 132 + 18 * i,
        modes: [
          [1, 1, 0.05],
          [1.6, 0.8, 0.045],
          [2.4, 0.6, 0.03],
          [3.7, 0.35, 0.02],
        ],
        amp: 1,
        soft: 0.0012,
      })
      cardboard(t, 0, 0.3, 1)
    },
  },
  // A wall of boxes slides over the carpet. The maze is another maze.
  wallSlide: {
    seconds: 2.2,
    loud: -4,
    loop: true,
    stereo: true,
    rate: 32000,
    make: (t) => {
      t.noise({
        hz: 330,
        q: 1,
        amp: (s) => 0.9 * (0.75 + 0.25 * sin(TAU * 9 * s)),
      })
      t.noise({
        hz: 1300,
        q: 0.8,
        amp: (s) => 0.4 * (0.6 + 0.4 * sin(TAU * 13 * s + 1)),
      })
      t.tone({
        hz: (s) => 148 + 14 * sin(TAU * 1.1 * s),
        wave: 'saw',
        fm: [0.5, 3],
        amp: 0.14,
      })
      cardboard(t, 0, 1.9, 0.5)
      t.endless(0.3)
    },
  },
  catFlap: {
    seconds: 0.75,
    loud: -4,
    takes: 2,
    gap: 0.15,
    make: (t, i) => {
      for (const [n, at] of [0, 0.13, 0.24, 0.33].entries()) {
        t.ring({
          at,
          hz: 520 + 60 * i,
          modes: struck.wood,
          amp: 0.9 / (1 + n),
          len: 0.1,
        })
        t.noise({ at, len: 0.03, hz: 1500, amp: 0.7 / (1 + n), decay: 0.008 })
      }
      t.tone({ hz: [900, 640], amp: 0.1, len: 0.3, vibrato: [9, 1] })
    },
  },
  crinkle: {
    seconds: 1.8,
    loud: -8,
    loop: true,
    stereo: true,
    make: (t) => {
      cardboard(t, 0, 1.6, 0.35)
      for (let i = 0; i < 80; i++)
        t.noise({
          at: t.roll() * 1.7,
          len: 0.014,
          hz: t.roll.of(3000, 8500),
          q: 1.5,
          amp: 0.8 * t.roll() ** 2,
          decay: 0.003,
          pan: t.roll.side(),
        })
      t.noise({ hz: 4800, q: 0.8, amp: 0.12 })
      t.endless(0.2)
    },
  },
  /** One balloon left, or none. */
  lastBalloon: {
    seconds: 1.1,
    loud: -1,
    tuned: true,
    stereo: true,
    duck: 0.6,
    make: (t) => {
      for (const at of [0, 0.16, 0.32])
        note(t, 'trumpet', 79, { at, len: 0.1, amp: 0.35 })
      note(t, 'trumpet', 80, { at: 0.48, len: 0.45, amp: 0.4 })
      solo(t, 'timpani', 43, { at: 0.48, amp: 0.6, len: 0.6 })
    },
  },
  knockedOut: {
    seconds: 1.9,
    loud: 0,
    tuned: true,
    stereo: true,
    duck: 0.45,
    make: (t) => {
      // Four notes down on a trombone. Everybody knows them.
      for (const [i, m] of [58, 57, 56].entries())
        note(t, 'trombone', m + 2, { at: i * 0.27, len: 0.22, amp: 0.5 })
      t.tone({
        at: 0.81,
        len: 0.9,
        hz: (s) => 440 * semitones(57 - 69 - 1.2 * s),
        wave: 'saw',
        amp: 0.3,
        attack: 0.03,
        release: 0.2,
        vibrato: [6, 0.6],
      })
      t.filter('low', 2600)
      people(t, {
        at: 0.75,
        len: 1.1,
        n: 7,
        tune: [1.2, 0.75],
        say: 'oo',
        amp: 0.35,
      })
      applause(t, { at: 1, len: 0.8, n: 3, amp: 0.2 })
    },
  },
} satisfies Record<string, Recipe>

function sparks(t: Tape, at: number, len: number, n: number) {
  for (let i = 0; i < n; i++) {
    const u = t.roll()
    t.tone({
      at: at + u * len,
      len: 0.05,
      hz: [t.roll.of(4200, 9500), 3000],
      amp: 0.22 * t.roll() * (1 - 0.6 * u),
      decay: 0.012,
      pan: t.roll.side(),
    })
  }
}
function radio(t: Tape, amp: number) {
  t.noise({ hz: 1900, q: 1.2, amp, attack: 0.02, release: 0.02 })
}
/** Corrugated board: creaks, scuffs and small dull knocks. */
function cardboard(t: Tape, at: number, len: number, amp: number) {
  t.noise({
    at,
    len: Math.min(len, 0.25),
    hz: 700,
    q: 0.8,
    amp: 0.7 * amp,
    decay: 0.04,
  })
  for (let i = 0; i < 22 * len + 4; i++) {
    const s = t.roll() ** 1.3 * len
    t.noise({
      at: at + s,
      len: 0.03,
      hz: t.roll.of(500, 2400),
      q: 1.8,
      amp: amp * 0.7 * t.roll(),
      decay: 0.007,
      pan: t.roll.side() * 0.7,
    })
  }
}
