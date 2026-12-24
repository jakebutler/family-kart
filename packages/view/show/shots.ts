import type { Shot } from './world'

/**
 * Where the lens stands for each screen. x is negative on the left, where the
 * tag with the code hangs, so the lens leaves that side free.
 */
export const SHOTS = {
  /** Nobody is here yet: the name of the game, the cat and four presents. */
  title: {
    // High enough to read both words over the bows.
    from: [0, 6.3, 23.4],
    to: [0, 4, 0],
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
  /**
   * The end of a cup: three empty steps, from the rug. Turned further to the
   * side, the lens would look past the end of the wall.
   */
  steps: {
    from: [-1.6, 1.5, 20.6],
    to: [0.5, 2, 9],
    fov: 40,
    focus: 11.5,
    soft: 0.8,
  },
  /** Everybody on a step. The lower third is only floor, for the prizes. */
  prize: {
    from: [1.4, 4.4, 24.6],
    to: [1.4, 1.7, 9],
    fov: 38,
    focus: 14.5,
    soft: 0.6,
  },
  /** The winner and the cup. */
  hero: {
    from: [2.9, 3.7, 17.4],
    to: [0.35, 3.35, 9.4],
    fov: 33,
    focus: 8,
    soft: 1.1,
  },
} as const satisfies Record<string, Shot>

export type ShotName = keyof typeof SHOTS
