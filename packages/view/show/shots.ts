import type { Shot } from './world'

/** Where the lens stands for each screen. x is negative on the left. */
export const SHOTS = {
  /** Nobody is here yet: the name of the game, the cat and four presents. */
  title: {
    from: [0.4, 5.2, 21.5],
    to: [0.4, 4.75, -2],
    fov: 36,
    focus: 23,
    soft: 0.7,
  },
  /** Everybody chooses: the lens comes down to the karts. */
  lobby: {
    from: [0, 3.7, 18.2],
    to: [0, 3.35, 0],
    fov: 38,
    focus: 14,
    soft: 0.8,
  },
  /** A blurred stage behind cards. */
  choose: {
    from: [0, 6.4, 24],
    to: [0, 5.2, 0],
    fov: 40,
    focus: 5,
    soft: 1.6,
  },
} as const satisfies Record<string, Shot>

export type ShotName = keyof typeof SHOTS
