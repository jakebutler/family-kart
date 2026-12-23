import type * as T from 'three'
import { type Clay, limb } from './clay'
import { type Figure, onSkull } from './figure'
import { glow, type Ride } from './rides'

const wave = Math.sin

/** How each driver wears it: antlers or a hat, how big, where, and tipped. */
const TOPS: [
  kind: 'hat' | 'antlers',
  size: number,
  x: number,
  z: number,
  tip: number,
  lift: number,
][] = [
  ['hat', 1.02, 0, 0, 0.1, 0],
  ['hat', 1.12, 0, 0.02, 0.12, 0.02],
  ['antlers', 1.15, 0, 0, 0, 0],
  ['hat', 1.02, 0, -0.04, 0.1, 0.03],
  ['antlers', 0.9, 0, -0.06, 0, 0],
  ['hat', 1.1, 0, 0, 0.1, 0],
  ['hat', 1, 0.1, -0.04, -0.28, 0],
  ['hat', 1.06, -0.03, -0.04, 0.12, 0],
  ['hat', 1.15, 0, 0, 0.12, 0],
  ['hat', 1.3, 0, 0, 0.14, 0.1],
]

/** A red hat whose bobble lags behind its wearer. */
function santa(f: Figure, base: T.Object3D) {
  limb(base, 0, 0, 0, (c) => {
    c.hoop('#ffffff', 0, 0, 0, 0.25, 0.075, undefined, Math.PI * 2, 1)
    c.lathe(
      '#e0202f',
      0,
      0,
      0,
      [
        [0.27, 0],
        [0.235, 0.14],
        [0.17, 0.27],
      ],
      undefined,
      14,
    )
  })
  const tip = limb(base, 0, 0.25, 0, (c) => {
    c.skin(
      ['#e0202f', '#e0202f', '#c81626'],
      [
        [0, -0.03, 0, 0.178],
        [0.05, 0.1, 0.05, 0.12],
        [0.15, 0.15, 0.13, 0.075],
        [0.26, 0.08, 0.2, 0.045],
      ],
      { steps: 6, sides: 9 },
    )
    c.ball('#ffffff', 0.29, 0.02, 0.22, 0.09)
  })
  f.moves.push(({ t, pace, turn, lag, joy, air }) => {
    tip.rotation.x = 0.3 * pace + 0.05 * wave(t * 11) * pace - air * 0.3
    tip.rotation.z =
      (turn - lag) * 0.7 + 0.05 * wave(t * 3) + joy * 0.25 * wave(t * 18)
  })
}

function antlers(c: Clay) {
  c.skin(
    '#c81626',
    Array.from({ length: 9 }, (_, i) => {
      const a = -1.25 + (i / 8) * 2.5
      return [
        Math.sin(a) * 0.49,
        Math.cos(a) * 0.46 - 0.44,
        0,
        0.045,
        0.022,
      ] as const
    }).map(([a, b, d, e, g]) => [a, b, d, e, g]),
    { steps: 9, sides: 6, across: [0, 0, 1] },
  )
  c.both((p) => {
    p.skin(
      ['#8a5a33', '#a87442', '#c99a63'],
      [
        [0.17, -0.04, 0, 0.05],
        [0.26, 0.18, 0.02, 0.045],
        [0.42, 0.32, 0.04, 0.04],
        [0.46, 0.56, 0.02, 0.03],
        [0.42, 0.68, 0, 0.006],
      ],
      { steps: 7, sides: 7 },
    )
    p.skin(
      ['#a87442', '#c99a63'],
      [
        [0.25, 0.16, 0.02, 0.04],
        [0.2, 0.34, 0.02, 0.032],
        [0.22, 0.46, 0.02, 0.006],
      ],
      { steps: 3, sides: 6 },
    )
    p.skin(
      ['#a87442', '#c99a63'],
      [
        [0.42, 0.34, 0.04, 0.038],
        [0.58, 0.4, 0.04, 0.03],
        [0.66, 0.52, 0.04, 0.006],
      ],
      { steps: 3, sides: 6 },
    )
    p.ball('#ffcb2f', 0.3, -0.08, -0.03, 0.055)
  })
}

const BULBS = ['#ff3b30', '#ffd23c', '#38e06a', '#3fa9ff']

/** Dresses a driver and a kart for the holidays. */
export function trimForHolidays(
  who: number,
  ride: Ride,
  f: Figure,
  tub: T.Object3D,
) {
  const [kind, size, x, z, tip, lift] = TOPS[who]
  const { y, z: sz, w, h, d } = f.skull
  const top = limb(f.head, 0, 0, 0)
  if (kind === 'hat') {
    // Hats sit on whatever the driver already wears.
    const base = limb(
      top,
      x,
      y + (f.crown * h) / 0.46 - 0.04 + lift,
      sz + z + 0.02,
    )
    base.rotation.set(0.08, 0, tip)
    base.scale.setScalar((size * (w + d)) / 0.97)
    santa(f, base)
  } else
    limb(top, 0, 0, z, (c) =>
      antlers(
        onSkull(c, f.skull).at(0, Math.max(0.46, f.crown + 0.03), 0, {}, [
          1,
          size,
          1,
        ]),
      ),
    )
  if (who === 4)
    // Every sleigh needs one.
    limb(f.head, 0, 0.35, -0.755, (c) =>
      c.ball(glow('#ff2a2a', 1.7), 0, 0, 0, 0.1, 0.085, 0.075),
    )

  // A string of lights round the kart, in two sets that take turns.
  const [ry, rw, front, back] = ride.rail
  const n = 18
  const spot = (i: number) => {
    const a = ((i + 0.5) / n) * Math.PI * 2
    const pow = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55
    const u = pow(Math.cos(a))
    return [
      pow(Math.sin(a)) * rw,
      ry + (i % 2 ? -0.035 : 0.02),
      (front + back) / 2 + (u * (back - front)) / 2,
    ] as const
  }
  limb(tub, 0, 0, 0, (c) => {
    c.skin(
      '#1f5b34',
      Array.from({ length: n + 1 }, (_, i) => {
        const [a, b, e] = spot(i)
        return [a, b, e, 0.018, 0.018]
      }),
      { steps: n, sides: 3, straight: true, across: [0, 1, 0], open: true },
    )
    const [wx, wy, wz, r] = ride.wreath
    const g = c.at(wx, wy, wz, { x: Math.PI / 2 }, r)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      g.ball(
        i % 2 ? '#2f8f3a' : '#23743a',
        Math.sin(a) * 0.8,
        0,
        Math.cos(a) * 0.8,
        0.36,
        0.26,
        0.36,
        undefined,
        0.62,
      )
      if (i % 3 === 1)
        g.ball(
          '#e0202f',
          Math.sin(a) * 0.8,
          0.26,
          Math.cos(a) * 0.8,
          0.13,
          0.13,
          0.13,
          undefined,
          0.5,
        )
    }
    c.both((p) => {
      p.at(wx, wy - r * 0.78, wz + r * 0.28, {}, r).skin(
        '#e0202f',
        [
          [0, 0, 0, 0.12, 0.08],
          [0.36, 0.2, 0, 0.26, 0.08],
          [0.62, 0.12, 0, 0.16, 0.08],
        ],
        { across: [0, 1, 0], steps: 3, sides: 6 },
      )
      p.at(wx, wy - r * 0.8, wz + r * 0.26, {}, r).skin(
        '#c81626',
        [
          [0.02, 0, 0, 0.1, 0.05],
          [0.24, -0.7, 0, 0.14, 0.05],
        ],
        { sides: 5 },
      )
    })
  })
  const sets = [0, 1].map((k) =>
    limb(tub, 0, 0, 0, (c) => {
      for (let i = k; i < n; i += 2) {
        const [a, b, e] = spot(i)
        c.ball(
          glow(BULBS[((i - k) / 2 + k * 2) % 4], 1.9),
          a * 1.03,
          b - 0.02,
          e * 1.01,
          0.066,
          0.078,
          0.066,
          undefined,
          0.5,
        )
      }
    }),
  )
  f.moves.push(({ t }) => {
    const on = wave(t * 5) > 0
    // Shrinking a joint in place keeps its bulbs on the string.
    sets[0].visible = on
    sets[1].visible = !on
  })
}
