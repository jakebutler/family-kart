import { driverOf } from '../../contracts/crew'
import type { Mood } from '../kart'
import type { Cue } from './cues'

/** What each driver is like, told in gestures. */
export type Self = {
  /** When somebody hits them, or drives past. */
  hit: Cue
  passed: Cue | null
  /** When they pass somebody, and when their throw hits. */
  passes: Cue | null
  wins: Cue
  /** Thrown through the air. */
  flies: Cue
  /** Nobody near and nothing to do. */
  bored: Cue
  water: Cue | null
  /** How often anything of this comes over them, 0 to 1. */
  lively: number
}

/** In the order of the drivers. */
const SELVES: readonly Self[] = [
  // Blaze: every race is about honour.
  {
    hit: 'fist',
    passed: 'fist',
    passes: 'pump',
    wins: 'pump',
    flies: 'whee',
    bored: 'pump',
    water: 'nose',
    lively: 0.9,
  },
  // Hopper: friends with everybody.
  {
    hit: 'cover',
    passed: 'wave',
    passes: 'wave',
    wins: 'whee',
    flies: 'whee',
    bored: 'wave',
    water: 'nose',
    lively: 1,
  },
  // Bruno: strong, kind, and afraid of heights.
  {
    hit: 'thump',
    passed: 'wave',
    passes: 'wave',
    wins: 'pump',
    flies: 'cover',
    bored: 'yawn',
    water: null,
    lively: 0.6,
  },
  // Moss: small dragon, big temper.
  {
    hit: 'fist',
    passed: 'thump',
    passes: 'pump',
    wins: 'whee',
    flies: 'whee',
    bored: 'awe',
    water: 'nose',
    lively: 0.8,
  },
  // Otto: head out of the window.
  {
    hit: 'awe',
    passed: 'wave',
    passes: 'lean',
    wins: 'whee',
    flies: 'whee',
    bored: 'lean',
    water: null,
    lively: 1,
  },
  // Clementine: a lady with a hat.
  {
    hit: 'fist',
    passed: 'wave',
    passes: 'wave',
    wins: 'pump',
    flies: 'hat',
    bored: 'hat',
    water: 'hat',
    lively: 0.6,
  },
  // Mochi: luck comes to those who beckon.
  {
    hit: 'thump',
    passed: 'beckon',
    passes: 'beckon',
    wins: 'beckon',
    flies: 'whee',
    bored: 'beckon',
    water: 'nose',
    lively: 0.8,
  },
  // Jojo: not impressed.
  {
    hit: 'fist',
    passed: 'yawn',
    passes: 'yawn',
    wins: 'wave',
    flies: 'yawn',
    bored: 'yawn',
    water: 'sulk',
    lively: 0.7,
  },
  // Gil: a captain greets every ship.
  {
    hit: 'fist',
    passed: 'salute',
    passes: 'salute',
    wins: 'salute',
    flies: 'hat',
    bored: 'salute',
    water: null,
    lively: 0.8,
  },
  // Sage: gone before you see her.
  {
    hit: 'thump',
    passed: 'awe',
    passes: 'wave',
    wins: 'whee',
    flies: 'whee',
    bored: 'wave',
    water: 'nose',
    lively: 0.8,
  },
]

export const selfOf = (look: number) => SELVES[driverOf(look)] ?? SELVES[0]

/** The same for everyone who watches: chance from any two numbers. */
export const dice = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453
  return x - Math.floor(x)
}

/**
 * Showing off on a stand, `t` seconds after being chosen: first a hop for joy,
 * then a bow in their own way, and after that whatever crosses their mind.
 */
export function vain(look: number, t: number): Mood {
  const self = selfOf(look)
  if (t < 1) return { joy: 1 }
  if (t < 2.7) return { joy: 0.3, cue: { [self.wins]: 1 }, look: -0.3 }
  const long = 5.2
  const n = Math.floor(t / long)
  const u = t - n * long
  if (u < 2.6) return { look: 0.9 * Math.sin(n * 2.4) * Math.sin(u * 1.2) }
  if (u > 4.6) return {}
  const own = [self.passes, self.bored, self.flies, self.hit, self.wins]
  const cue = own[n % own.length] ?? 'wave'
  return { cue: { [cue]: 1 }, hand: dice(n, look) < 0.5 ? -1 : 1 }
}

/** On the steps of the podium: the winner's arms are hardly ever down. */
export function honored(look: number, spot: number, t: number): Mood {
  const self = selfOf(look)
  const n = Math.floor((t + spot * 0.7) / 1.8)
  const roll = dice(n, look + 3)
  const cue = roll < 0.4 ? self.wins : roll < 0.7 ? 'pump' : 'wave'
  // Second and third look up at the first, and are nearly as glad.
  const up = spot && roll > 0.8 ? (spot === 1 ? -1.1 : 1.1) : 0
  if (roll > 0.82 - spot * 0.1) return { joy: spot ? 0.4 : 1, look: up }
  const hand = dice(n, look) < 0.5 ? -1 : 1
  return { joy: 0.7 - spot * 0.2, cue: { [cue]: 1 }, hand, look: up }
}
