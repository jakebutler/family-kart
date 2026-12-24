import type { Shot } from './world'

/**
 * Where the lens stands for each screen. x is negative on the left, where the
 * tag with the code hangs, so the lens leaves that side free.
 */
export const SHOTS = {
  /** Nobody is here yet: the name of the game, the cat and four presents. */
  title: {
    from: [0, 4.8, 23.5],
    to: [0, 4.45, 0],
    fov: 38,
    focus: 24,
    soft: 0.4,
    slide: 0.115,
  },
  /** Everybody chooses: the lens comes down to the karts. */
  lobby: {
    from: [0, 4.3, 22],
    to: [0, 2.15, 0],
    fov: 41,
    focus: 17.5,
    soft: 0.55,
    slide: 0.115,
  },
  /** A blurred stage behind cards. */
  choose: {
    from: [0, 6.4, 24],
    to: [0, 5.2, 0],
    fov: 40,
    focus: 5,
    soft: 1.6,
    slide: 0,
  },
} as const satisfies Record<string, Shot>

export type ShotName = keyof typeof SHOTS
