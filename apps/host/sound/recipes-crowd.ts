import { applause, people, solo, thump } from './craft'
import { line, TAU } from './dsp'
import type { Recipe } from './recipes'

const { sin } = Math

/** People beside the road and on the stands. */
export const crowds = {
  cheer: {
    seconds: 3,
    loud: 0,
    stereo: true,
    rate: 32000,
    takes: 2,
    bus: 'voices',
    gap: 0.8,
    make: (t, i) => {
      people(t, {
        len: 2.8,
        n: 34,
        tune: line([0, 0.9], [0.35, 1.5 + 0.1 * i], [1.4, 1.35], [2.8, 0.95]),
        say: i ? 'eaa' : 'aea',
        late: 0.5,
        amp: 1,
      })
      applause(t, { at: 0.2, len: 2.7, n: 26, amp: 0.8 })
      t.room(0.2, 1.8, 0.6)
    },
  },
  // The ball is in the net, and the whole town shouts one word.
  goal: {
    seconds: 4.2,
    loud: 3,
    stereo: true,
    rate: 32000,
    bus: 'voices',
    duck: 0.35,
    gap: 2,
    make: (t) => {
      const shout = line([0, 0.95], [0.25, 1.3], [2.2, 1.2], [3.3, 0.9])
      people(t, {
        len: 3.4,
        n: 40,
        tune: shout,
        say: 'uoool',
        when: [0, 0.05, 0.4, 0.85, 1],
        late: 0.22,
        amp: 1.2,
        rough: 0.35,
        kids: 0.3,
      })
      // One man with a microphone, who will not stop.
      t.voice({
        at: 0.05,
        len: 3.6,
        hz: line([0, 190], [0.3, 285], [3, 262], [3.6, 150]),
        say: 'uoool',
        when: [0, 0.04, 0.5, 0.9, 1],
        amp: 0.55,
        vibrato: [6, 0.5],
        rough: 0.3,
        attack: 0.05,
      })
      applause(t, { at: 0.4, len: 3.6, n: 24, amp: 0.7 })
      for (const at of [0.1, 0.55, 1, 1.45])
        solo(t, 'taiko', 0, { at, amp: 0.4, len: 0.5, pan: -0.4 })
      t.room(0.25, 2, 0.6)
    },
  },
  ooh: {
    seconds: 1.7,
    loud: -3,
    stereo: true,
    rate: 32000,
    takes: 2,
    bus: 'voices',
    gap: 0.8,
    make: (t, i) => {
      people(t, {
        len: 1.5,
        n: 26,
        tune: line([0, 0.9], [0.4, 1.35 + 0.1 * i], [1.5, 0.85]),
        say: 'uou',
        late: 0.16,
        amp: 1,
        rough: 0.15,
      })
      t.room(0.2, 1.6, 0.6)
    },
  },
  aww: {
    seconds: 1.7,
    loud: -4,
    stereo: true,
    rate: 32000,
    bus: 'voices',
    gap: 0.8,
    make: (t) => {
      people(t, {
        len: 1.5,
        n: 24,
        tune: [1.3, 0.7],
        say: 'ao',
        late: 0.2,
        amp: 1,
        rough: 0.15,
      })
      t.room(0.2, 1.6, 0.6)
    },
  },
  laugh: {
    seconds: 1.5,
    loud: -5,
    stereo: true,
    rate: 32000,
    bus: 'voices',
    gap: 0.8,
    make: (t) => {
      for (let i = 0; i < 6; i++)
        people(t, {
          at: 0.02 + i * 0.17,
          len: 0.15,
          n: 7,
          tune: [1.5 - 0.09 * i, 1.2 - 0.09 * i],
          say: 'a',
          late: 0.05,
          amp: 1 - 0.1 * i,
          breath: 0.6,
        })
    },
  },
  // People who wait for something to happen.
  stands: {
    seconds: 6,
    loud: -13,
    loop: true,
    stereo: true,
    rate: 22050,
    bus: 'ambience',
    make: (t) => {
      const { roll } = t
      for (let i = 0; i < 46; i++) {
        const at = roll() * 5.2
        const kid = roll() < 0.4
        const hz = kid ? roll.of(260, 420) : roll.of(110, 220)
        t.voice({
          at,
          len: roll.of(0.3, 0.9),
          hz: [hz, hz * roll.of(0.8, 1.3)],
          say: ['ae', 'oa', 'ei', 'uo'][i % 4],
          head: kid ? 1.3 : 1.05,
          amp: roll.of(0.15, 0.5),
          breath: 0.3,
          attack: 0.1,
          release: 0.2,
          pan: roll.side(),
        })
      }
      t.noise({
        hz: 620,
        q: 0.6,
        amp: (s) => 0.6 * (0.8 + 0.2 * sin(TAU * 0.33 * s)),
      })
      t.noise({ hz: 1500, q: 0.7, amp: 0.25 })
      applause(t, { at: 1, len: 3, n: 4, amp: 0.4, swell: 1 })
      t.endless(0.7)
      t.room(0.2, 1.8, 0.6)
    },
  },
  // Clap, clap, clap-clap-clap.
  chant: {
    seconds: 3.4,
    loud: -5,
    stereo: true,
    rate: 32000,
    bus: 'voices',
    gap: 6,
    make: (t) => {
      for (const at of [0, 0.4, 0.8, 1, 1.2, 1.6, 1.8, 2, 2.2, 2.6]) {
        applause(t, { at, len: 0.05, n: 16, amp: 1, swell: 0.01 })
        for (let i = 0; i < 10; i++)
          t.noise({
            at: at + 0.03 * t.roll(),
            len: 0.04,
            hz: t.roll.of(900, 2100),
            q: 1.4,
            amp: 0.45,
            decay: 0.009,
            pan: t.roll.side(),
          })
        thump(t, { at, hz: 80, amp: 0.4, fall: 0.05 })
      }
      people(t, {
        at: 2.8,
        len: 0.55,
        n: 24,
        tune: [1.2, 1.35],
        say: 'ei',
        late: 0.04,
        amp: 1,
      })
      t.room(0.25, 1.8, 0.6)
    },
  },
} satisfies Record<string, Recipe>
