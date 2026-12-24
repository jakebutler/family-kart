import type * as T from 'three'
import { partDetail } from '../geometry'
import { chain, type Clay, limb, mix, type Rib, type Triple } from './clay'
import { type Figure, onSkull } from './figure'
import { MAT } from './mats'
import { lit, steel } from './parts'
import type { Ride } from './rides'
import { Swing } from './swing'
import { bow } from './wear'

const wave = Math.sin
const TAU = Math.PI * 2
const RED = '#d8121f'
const DEEP = '#a80c18'

/** Velvet: dull in front, and pale where it turns away. */
const velvet = (c: Clay) => c.as(MAT.fur, 0.15, 0.007)
/** White plush, for trimmings. */
const plush = (c: Clay) => c.as(MAT.fur, 0.2, 0.05)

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

/** A hat of red velvet. Its long tip flops over and swings on three joints. */
function santa(f: Figure, base: T.Object3D) {
  limb(base, 0, 0, 0, (c) => {
    const p = plush(c)
    p.hoop('#ffffff', 0, 0.005, 0, 0.262, 0.062, undefined, TAU, 1.12)
    // Folds where it is tucked in.
    velvet(c).skin(
      (_u, a) => mix(DEEP, RED, 0.62 + 0.38 * wave(a * 5 + 1)),
      [
        [0, -0.02, 0, 0.264],
        [0, 0.1, 0, 0.25],
        [0.004, 0.2, 0.004, 0.214],
        [0.01, 0.29, 0.01, 0.172],
      ],
      { across: [1, 0, 0], steps: 8, sides: 26, open: true },
    )
  })
  const line: Triple[] = [
    [0, 0.25, 0],
    [0.05, 0.42, 0.05],
    [0.17, 0.46, 0.15],
    [0.29, 0.37, 0.24],
  ]
  const links = chain(
    base,
    [0, 0, 0],
    line,
    (c) => {
      velvet(c).skin(
        (u, a) => mix(DEEP, RED, 0.6 + 0.4 * wave(a * 3 + u * 9)),
        [
          [0.006, 0.26, 0.006, 0.186],
          [0.03, 0.37, 0.03, 0.142],
          [0.09, 0.45, 0.085, 0.108],
          [0.17, 0.465, 0.15, 0.08],
          [0.24, 0.42, 0.205, 0.06],
          [0.285, 0.36, 0.24, 0.045],
        ],
        { steps: 16, sides: 20 },
      )
      plush(c).ball('#ffffff', 0.305, 0.3, 0.26, 0.082)
    },
    0.5,
  )
  const [sway, hop] = [new Swing(0.05, 0.08), new Swing(0.06, 0.09)]
  f.moves.push((b) => {
    const late = sway.step(b.turn, b) - b.turn
    const up = hop.step(b.air * 0.7 + (b.bump ?? 0), b)
    links.forEach((g, i) => {
      const k = i ? 1 : 0.35
      g.rotation.x = k * (0.24 * b.pace - up * 0.32 + 0.05 * wave(b.t * 11 - i))
      g.rotation.z =
        k *
        (-late * 0.5 +
          0.05 * wave(b.t * 3 - i) +
          b.joy * 0.2 * wave(b.t * 14 - i * 0.8))
    })
  })
}

/** Antlers of felt on a band, with a bell at each foot. */
function antlers(c: Clay) {
  c.as(MAT.cloth, 0.2).skin(
    RED,
    Array.from({ length: 13 }, (_, i): Rib => {
      const a = -1.35 + (i / 12) * 2.7
      return [wave(a) * 0.49, Math.cos(a) * 0.46 - 0.44, 0, 0.05, 0.016]
    }),
    { steps: 18, sides: 8, across: [0, 0, 1] },
  )
  c.both((p) => {
    const felt = p.as(MAT.fur, 0.15, 0.012)
    const horn = (at: Rib[]) =>
      felt.skin((u) => mix('#7a4a28', '#d9ab72', u), at, {
        steps: 14,
        sides: 14,
      })
    horn([
      [0.17, -0.06, 0, 0.058],
      [0.2, 0.06, 0.01, 0.052],
      [0.3, 0.22, 0.03, 0.05],
      [0.42, 0.34, 0.04, 0.046],
      [0.47, 0.52, 0.02, 0.038],
      [0.44, 0.68, 0, 0.026],
      [0.42, 0.72, 0, 0],
    ])
    horn([
      [0.23, 0.12, 0.02, 0.044],
      [0.19, 0.28, 0.02, 0.04],
      [0.2, 0.42, 0.02, 0.028],
      [0.21, 0.46, 0.02, 0],
    ])
    horn([
      [0.4, 0.32, 0.04, 0.042],
      [0.54, 0.38, 0.05, 0.038],
      [0.64, 0.5, 0.05, 0.026],
      [0.66, 0.545, 0.05, 0],
    ])
    // A jingle bell with a slot, and a sprig beside it.
    const bell = p.at(0.23, -0.045, -0.055)
    steel(bell, 0.75).ball('#ffc22e', 0, 0, 0, 0.05)
    steel(bell, 0.5).hoop('#d9901a', 0, 0, 0, 0.05, 0.006)
    bell
      .as(MAT.rubber, 0)
      .ball('#3a2410', 0, -0.012, -0.042, 0.028, 0.009, 0.012)
    holly(p.at(0.29, -0.09, -0.05), 0.075)
  })
}

/** Two leaves with points and three berries. */
function holly(c: Clay, r: number) {
  for (const s of [-1, 1])
    c.as(MAT.skin, 0.75).skin(
      (u) => mix('#14602a', '#2c9a46', u),
      Array.from({ length: 8 }, (_, i): Rib => {
        const u = i / 7
        const w = Math.sin(Math.PI * u) * (i % 2 ? 0.44 : 0.3)
        return [
          s * r * (0.2 + u * 1.5),
          r * (0.25 * u + 0.1),
          -r * 0.14 * wave(u * 3),
          w * r,
          r * 0.05,
        ]
      }),
      { straight: true, sides: 8, across: [0, 1, 0], cup: 0.4 },
    )
  for (const [x, y] of [
    [-0.2, 0.05],
    [0.22, 0],
    [0, 0.3],
  ])
    c.as(MAT.skin, 0.95).ball('#e8152a', x * r, y * r, -0.16 * r, 0.21 * r)
}

const BULBS = ['#ff3b30', '#ffc52e', '#2fe070', '#38a0ff']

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
      lit(c, 0.3, 'dark').ball('#ff2020', 0, 0, 0, 0.1, 0.085, 0.075),
    )

  // A garland of fir round the kart, with two sets of lights that take turns.
  const [ry, rw, front, back] = ride.rail
  const n = 18
  const spot = (i: number) => {
    const a = ((i + 0.5) / n) * TAU
    const pow = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55
    const u = pow(Math.cos(a))
    return [
      pow(wave(a)) * rw,
      ry - 0.03 * (0.5 - 0.5 * Math.cos(i * Math.PI)),
      (front + back) / 2 + (u * (back - front)) / 2,
    ] as const
  }
  const level = partDetail()
  limb(tub, 0, 0, 0, (c) => {
    c.as(MAT.fur, 0.35, 0.036).skin(
      (u) => mix('#145c28', '#3a9c4c', 0.5 + 0.5 * wave(u * 190)),
      Array.from({ length: n + 1 }, (_, i): Rib => [...spot(i), 0.03, 0.03]),
      { steps: n * 3, sides: 8, across: [0, 1, 0], open: true },
    )
    // Tinsel is wound about it.
    if (level < 2)
      steel(c, 0.9).skin(
        '#ffd766',
        Array.from({ length: n * 6 + 1 }, (_, i): Rib => {
          const j = i / 6
          const [p, q] = [spot(Math.floor(j)), spot(Math.floor(j) + 1)]
          const k = j % 1
          const t = i * 1.05
          return [
            p[0] + (q[0] - p[0]) * k + 0.045 * wave(t) * Math.sign(p[0] || 1),
            p[1] + (q[1] - p[1]) * k + 0.045 * Math.cos(t),
            p[2] + (q[2] - p[2]) * k,
            0.008,
            0.004,
          ]
        }),
        { straight: true, sides: 4, open: true },
      )
    wreath(c.at(...(ride.wreath.slice(0, 3) as Triple), {}, ride.wreath[3]))
  })
  const sets = [0, 1].map((k) =>
    limb(tub, 0, 0, 0, (c) => {
      for (let i = k; i < n; i += 2) {
        const [a, b, e] = spot(i)
        const hue = BULBS[((i - k) / 2 + k * 2) % 4]
        const [ox, oz] = [a * 1.045, e * 1.025]
        steel(c, 0.4).lathe('#2c7a3c', ox, b - 0.012, oz, [
          [0.02, 0.03],
          [0.026, -0.012],
        ])
        // A drop of glass that is hot in the middle.
        lit(c, 0.3, 'always').lathe(
          [hue, mix(hue, '#ffffff', 0.35), hue, hue],
          ox,
          b - 0.02,
          oz,
          [
            [0.024, 0],
            [0.046, -0.034],
            [0.038, -0.076],
            [0, -0.115],
          ],
          undefined,
          14,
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

/** A wreath of fir, one unit wide on either side, that faces +z. */
function wreath(c: Clay) {
  c.as(MAT.fur, 0.35, 0.05).hoop('#2a8a3e', 0, 0, 0, 0.78, 0.24, {
    x: Math.PI / 2,
  })
  const n = partDetail() > 2 ? 0 : 16
  for (let i = 0; i < n; i++) {
    // Sprigs that stick out of it.
    const a = (i / n) * TAU
    const p = c.at(wave(a) * 0.78, Math.cos(a) * 0.78, 0.12, { z: -a - 0.9 })
    p.as(MAT.fur, 0.3, 0.03).skin(
      i % 2 ? '#2f8f3f' : '#1d6c31',
      [
        [0, 0, 0, 0.1, 0.05],
        [0, 0.22, 0.05, 0.12, 0.04],
        [0, 0.42, 0.02, 0, 0],
      ],
      { steps: 5, sides: 8 },
    )
  }
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * TAU
    const gold = i % 2 === 1
    steel(c, gold ? 0.8 : 0.9).ball(
      gold ? '#ffc53a' : '#e01a2c',
      wave(a) * 0.8,
      Math.cos(a) * 0.8,
      0.24,
      0.14,
    )
  }
  bow(c.at(0, -0.72, 0.3, { x: 0.1 }).as(MAT.cloth, 0.75), RED, 0.42)
}
