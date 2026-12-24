import * as T from 'three'
import {
  type Clay,
  limb,
  mix,
  type Rib,
  type SkinOpts,
  split,
  type Triple,
} from '../cast/clay'
import { MAT } from '../cast/mats'
import { chrome, paint } from '../cast/parts'
import { dice, honored } from '../cast/selves'
import { bow } from '../cast/wear'
import type { Mood } from '../kart'
import type { ShotName } from './shots'

/**
 * The end of a cup, in the room under the tree: three presents as steps, a gold
 * cup, and somebody beside them who came last. This file knows what stands
 * there and who does what when. `ShowWorld` draws it.
 */

export type Winner = { seat: number; place: number }

const wave = Math.sin
const TAU = Math.PI * 2
const GOLD = '#ffb81f'

/** Where each of the four stands: the winner first. `high` is a step's top. */
export const PLACES = [
  { x: 0, z: 9.4, high: 2.5, wide: 3.9 },
  { x: -4.15, z: 9.7, high: 1.6, wide: 3.6 },
  { x: 4.15, z: 9.7, high: 1.0, wide: 3.6 },
  { x: 7.9, z: 10.2, high: 0.16, wide: 0 },
] as const
/** Beside a table nobody may stand at the edge: it would hide the last one. */
const FRONT = { x: 2.1, z: 14.5, high: 0 } as const
const DEEP = 3.9

/** Paper, print, how it is printed (see `MAT.paper`) and the ribbon. */
const WRAPS = [
  ['#c8172c', '#ffd873', 0, '#ffc93c'],
  ['#1b5fae', '#f2f7ff', 0.66, '#f4f7ff'],
  ['#157a52', '#ffe2a0', 1, '#ff5a48'],
] as const

/** The figures 1, 2 and 3 as lines to bend a bar along. */
const FIGURES: readonly (readonly [number, number])[][] = [
  [
    [-0.24, 0.24],
    [-0.1, 0.34],
    [0.04, 0.48],
    [0.04, 0.1],
    [0.04, -0.48],
  ],
  [
    [-0.27, 0.22],
    [-0.16, 0.44],
    [0.08, 0.47],
    [0.26, 0.26],
    [0.16, 0.0],
    [-0.12, -0.24],
    [-0.27, -0.45],
    [0.0, -0.45],
    [0.3, -0.45],
  ],
  [
    [-0.25, 0.36],
    [-0.04, 0.49],
    [0.2, 0.36],
    [0.18, 0.12],
    [-0.04, 0.03],
    [0.22, -0.08],
    [0.26, -0.34],
    [0.0, -0.49],
    [-0.27, -0.34],
  ],
]

const satin = (c: Clay) => c.as(MAT.cloth, 0.95)

/** A big present that carries a kart. Its foot is at 0, its front faces +z. */
export const prizeStep = (spot: number) => () => {
  const root = new T.Group()
  const { high, wide } = PLACES[spot]
  const [main, print, how, ribbon] = WRAPS[spot]
  limb(root, 0, 0, 0, (c) => {
    const paper = split(main, print, -1)
    const lip = Math.min(0.5, high * 0.34)
    const body = c.as(MAT.paper, 0.7, 0, how)
    body.soft(
      paper,
      0,
      (high - lip) / 2,
      0,
      wide - 0.16,
      high - lip,
      DEEP,
      0.05,
    )
    body.soft(paper, 0, high - lip / 2, 0, wide, lip, DEEP + 0.16, 0.07)
    // Ribbon up both sides of the front and over the top, out of the way of
    // the figure.
    const band = satin(c)
    for (const s of [-1, 1]) {
      const x = s * wide * 0.33
      band.soft(
        ribbon,
        x,
        (high - lip) / 2,
        0,
        0.36,
        high - lip + 0.02,
        DEEP + 0.05,
        0.02,
      )
      band.soft(
        ribbon,
        x,
        high - lip / 2,
        0,
        0.36,
        lip + 0.05,
        DEEP + 0.21,
        0.03,
      )
      band.soft(
        (_x, y) => mix(ribbon, '#ffffff', y > 0 ? 0.35 : 0),
        x,
        high / 2,
        DEEP / 2 + 0.08,
        0.05,
        high,
        0.05,
        0.02,
      )
      const knot = c.at(
        x,
        high - lip / 2,
        DEEP / 2 + 0.15,
        {},
        1.05 - spot * 0.12,
      )
      bow(satin(knot), ribbon, 0.3)
    }
    // The figure: cream lacquer on a rim of gold, with light in it.
    const size = high * 0.74
    const n = c.at(0, high * 0.5, DEEP / 2 + 0.16, {}, size)
    const straight = spot === 0
    const line = FIGURES[spot]
    const bar = (z: number, deep: number, wide: number): Rib[] => [
      // Rounded off at both ends.
      [line[0][0], line[0][1], z, deep * 0.6, wide * 0.5],
      ...line.map(([x, y]): Rib => [x, y, z, deep, wide]),
      [line.at(-1)![0], line.at(-1)![1], z, deep * 0.6, wide * 0.5],
    ]
    const opts: SkinOpts = { across: [0, 0, 1], steps: 60, sides: 14, straight }
    chrome(n).skin(GOLD, bar(0, 0.07, 0.15), opts)
    paint(n, 0.2).skin('#fff3d4', bar(0.045, 0.055, 0.105), opts)
  })
  return root
}

/** The Family Cup: gold, two ears, a star, laurels and a foot of dark wood. */
export const trophy = () => {
  const root = new T.Group()
  limb(root, 0, 0, 0, (c) => {
    const gold = chrome(c)
    c.as(MAT.wood, 0.9).lathe(
      '#4a2413',
      0,
      0,
      0,
      [
        [0, 0],
        [0.4, 0],
        [0.4, 0.05],
        [0.36, 0.08],
        [0.34, 0.24],
        [0.29, 0.28],
        [0, 0.28],
      ],
      undefined,
      36,
    )
    gold.soft(GOLD, 0, 0.16, 0.345, 0.34, 0.1, 0.03, 0.012)
    gold.lathe(
      GOLD,
      0,
      0.28,
      0,
      [
        [0, 0],
        [0.24, 0],
        [0.24, 0.03],
        [0.12, 0.08],
        [0.065, 0.17],
        [0.09, 0.21],
        [0.065, 0.25],
        [0.1, 0.31],
        [0.27, 0.42],
        [0.37, 0.62],
        [0.4, 0.86],
        [0.43, 0.97],
        [0.46, 1.0],
        [0.445, 1.02],
        [0.41, 0.99],
        [0.36, 0.84],
        [0.32, 0.62],
        [0.2, 0.46],
        [0, 0.42],
      ],
      undefined,
      48,
    )
    // Flutes round the lower half of the bowl.
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU
      const at = (r: number, y: number): Triple => [
        Math.sin(a) * r,
        y,
        Math.cos(a) * r,
      ]
      gold.skin(
        GOLD,
        [
          [...at(0.13, 0.61), 0.012],
          [...at(0.285, 0.72), 0.03],
          [...at(0.365, 0.86), 0.034],
          [...at(0.375, 0.94), 0.0],
        ],
        { steps: 10, sides: 8 },
      )
    }
    c.both((p) => {
      chrome(p).skin(
        GOLD,
        [
          [0.385, 1.2, 0, 0.034],
          [0.56, 1.25, 0, 0.036],
          [0.68, 1.12, 0, 0.038],
          [0.62, 0.92, 0, 0.036],
          [0.46, 0.8, 0, 0.034],
          [0.36, 0.76, 0, 0.03],
        ],
        { steps: 24, sides: 12, across: [0, 0, 1] },
      )
      chrome(p).ball(GOLD, 0.7, 1.15, 0, 0.05)
      // A sprig of laurel on the front.
      for (let i = 0; i < 6; i++) {
        const a = 0.35 + i * 0.42
        const [x, y] = [Math.sin(a) * 0.2, 1.05 - Math.cos(a) * 0.2]
        chrome(p).ball(
          '#fff0b0',
          x,
          y,
          0.405 - x * x * 0.8,
          0.05,
          0.022,
          0.014,
          {
            z: a - 0.5,
          },
        )
      }
    })
    const star = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU
      const r = i % 2 ? 0.05 : 0.115
      return [Math.sin(a) * r, Math.cos(a) * r]
    }).flat()
    chrome(c).plate('#fff6cf', 0, 1.06, 0.4, star, 0.03)
  })
  return root
}

const ease = (u: number) => {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}
/** Falls from 1 to 0 and bounces twice. */
function drop(u: number) {
  if (u <= 0) return 1
  if (u >= 1) return 0
  if (u < 0.5) return 1 - 4 * u * u
  if (u < 0.8) return 0.16 * (1 - ((u - 0.65) / 0.15) ** 2)
  return 0.035 * (1 - ((u - 0.9) / 0.1) ** 2)
}

/** Seconds from the start until each place is shown, if nobody else says so. */
const REVEAL = [4.6, 2.9, 1.6, 0]
/** Seconds that a kart falls for before it lands. */
const FALL = 0.5
/** From the winner's landing until the cup comes down. */
const CUP = 1.1
const NEVER = 1e9

/** One prize-giving. All times are seconds since it began. */
export class Prize {
  t = 0
  /** When each spot is filled. */
  readonly shown: number[]
  /** Seat of each spot, in the order of the table. */
  readonly seats: readonly number[]
  private glad = [-9, -9, -9, -9]

  constructor(
    table: readonly Winner[],
    private readonly auto: boolean,
  ) {
    // Shared places leave a step empty, so go down the table in order.
    this.seats = table.slice(0, 4).map((w) => w.seat)
    this.shown = REVEAL.map((s, i) => (auto || i === 3 ? s : NEVER))
  }

  place(spot: number) {
    return spot === 3 && this.auto ? FRONT : PLACES[spot]
  }

  spotOf(seat: number) {
    return this.seats.indexOf(seat)
  }

  /** Lets somebody drop onto their step: 3, 2 or 1. */
  reveal(place: number) {
    const spot = place - 1
    if (this.shown[spot] > this.t) this.shown[spot] = this.t
  }

  cheer(seat: number) {
    const spot = this.spotOf(seat)
    if (spot >= 0) this.glad[spot] = this.t
  }

  since(spot: number) {
    return this.t - this.shown[spot]
  }

  /** Spots that somebody has just landed on. */
  landed(dt: number) {
    return [0, 1, 2].filter((i) => {
      const s = this.since(i) - FALL
      return s >= 0 && s < dt && i < this.seats.length
    })
  }

  /** How a step stands: it pops up, and gives when a kart falls on it. */
  step(spot: number) {
    const u = (this.t - 0.15 - (2 - spot) * 0.16) / 0.5
    if (u <= 0) return { wide: 0.001, tall: 0.001 }
    const pop = 1 - Math.exp(-u * 5) * Math.cos(u * 8)
    const hit = this.since(spot) - FALL
    const give = hit > 0 ? Math.exp(-hit * 6) * Math.cos(hit * 22) * 0.16 : 0
    const tall = Math.max(0.001, (u < 1.6 ? pop : 1) * (1 - give))
    return { wide: Math.min(1, ease(u * 2)) * (1 + give * 0.35), tall }
  }

  /** Height of a kart above the floor, and how far it has turned. */
  kart(spot: number) {
    const s = this.since(spot)
    if (spot === 3) {
      const hop = this.gladly(spot) ? Math.abs(wave(this.t * 6)) * 0.22 : 0
      return {
        y: this.place(3).high + hop,
        yaw: 0,
        there: true,
        air: hop > 0.05,
      }
    }
    const up = drop(s / 1) * 9
    const top = PLACES[spot].high * this.step(spot).tall
    // Winners hop on their springs for as long as anyone looks.
    const beat = Math.max(0, wave(this.t * 5.2 + spot * 1.7))
    const hop = s > 1.4 ? beat * beat * (0.3 - spot * 0.08) : 0
    return {
      y: top + up + hop,
      yaw: (1 - ease(s / 1.1)) * -Math.PI * 2,
      there: s > 0 && this.t > 0.6,
      air: up + hop > 0.06,
    }
  }

  private gladly(spot: number) {
    return this.t - this.glad[spot] < 1.8
  }

  /** What a driver does with face and hands. */
  mood(spot: number, look: number): Mood {
    const { t } = this
    const s = this.since(spot)
    const top = this.since(0)
    if (this.gladly(spot)) return { joy: 1 }
    // Everybody looks at whoever comes down.
    const newest = [0, 1, 2].filter((i) => {
      const u = this.since(i)
      return i !== spot && u > -0.5 && u < 1.9
    })[0]
    const toward =
      newest === undefined
        ? 0
        : Math.sign(PLACES[newest].x - this.place(spot).x) * 1.15
    // Seen from the lens left and right are the other way round for them.
    const watch = -toward
    if (spot === 3) {
      if (top < 0.6) {
        const cross = Math.floor(t / 1.3) % 3 === 2
        return newest !== undefined && !cross
          ? { look: watch, woe: 0.2 }
          : { cue: cross ? { thump: 1 } : { sulk: 1 }, woe: 0.35 }
      }
      // Then even the last one cannot help clapping.
      const n = Math.floor(t / 2.1)
      return dice(n, look) < 0.7
        ? { cue: { clap: 1 }, look: watch || 0.8, joy: 0.2 }
        : { cue: { wave: 1 }, joy: 0.3 }
    }
    if (s < 0.9) return { cue: { whee: 1 }, joy: 0.4 }
    if (toward && s > 1.4) return { cue: { clap: 1 }, look: watch, joy: 0.2 }
    return honored(look, spot, s)
  }

  /** Where the cup is, or null while it is not there. */
  cup() {
    const u = this.since(0) - FALL - CUP
    if (u < 0) return null
    const down = drop(u / 1.1)
    const { x, z, high } = PLACES[0]
    return {
      x: x + 1.34,
      y: high * this.step(0).tall + down * 7,
      z: z + 1.42,
      yaw: 0.35 + down * 6,
      size: 1.02,
      landed: u > 0.55,
    }
  }

  /** Which picture the lens wants. */
  shot(): ShotName {
    const top = this.since(0)
    if (this.t < 0.4) return 'steps'
    return top > FALL + 0.2 && top < FALL + CUP + 2.4 ? 'hero' : 'prize'
  }
}
