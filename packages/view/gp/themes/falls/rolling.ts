// What rolls in the valley: the logging train, runaway logs and the saw.
import * as T from 'three'
import { blend, egg, pill, twin } from '../../../cast/anatomy'
import { snout } from '../../../cast/breed'
import {
  type Clay,
  type Hue,
  limb,
  mix,
  mold,
  rise,
  split,
  thriftily,
  type Triple,
} from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import { partDetail } from '../../../geometry'
import { creature, lerp, shag, wave } from './beast'

const { PI } = Math
/** Lies along the road, or across it. */
const ALONG = { x: PI / 2 }
const ACROSS = { z: PI / 2 }

const BRASS = '#f0b83c'
const IRON = '#2b3040'
const GREEN = '#175c43'
const RED = '#c9302a'
const CREAM = '#fff0cf'

// ---- Logs --------------------------------------------------------------------

/** Bark in ridges, moss on one side, and rings that tell of a dry summer. */
function trunk(c: Clay, r: number, half: number, seed: number) {
  const bark = (_u: number, a: number, x: number): Hue => {
    const ridge = 0.5 + 0.5 * wave(a * 13 + 2.2 * wave(x * 1.7 + a * 2) + seed)
    const moss = rise(0.35, 0.95, wave(a + seed) + 0.35 * wave(x * 3 + a * 5))
    return mix(mix('#3d2618', '#8a5c3a', ridge), '#6f9a35', moss * 0.85)
  }
  const n = partDetail() < 2 ? 78 : 26
  const ring = (x: number, k: number): Triple[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * PI * 2
      const lump = 0.06 * wave(a * 13 + 2.2 * wave(x * 1.7 + a * 2) + seed)
      const q = r * k * (1 + lump + 0.05 * wave(a * 2 + x + seed))
      return [x, Math.cos(a) * q, Math.sin(a) * q]
    })
  const p = c.as(MAT.wood, 0.12)
  const m = partDetail() < 2 ? 18 : 6
  const xs = Array.from({ length: m + 1 }, (_, i) => lerp(-half, half, i / m))
  // A skin cannot be ridged, so rings are lofted, and painted by place.
  p.loft(
    (x: number, y: number, z: number) => bark(0, Math.atan2(z, y), x),
    xs.map((x, i) => ring(x, i % m ? 1 : 0.95)),
    true,
  )
  for (const s of [-1, 1]) {
    const q = c.at(s * half, 0, 0, { y: s * (PI / 2) })
    const wood = q.as(MAT.wood, 0.3)
    for (const [i, k] of [0.95, 0.78, 0.6, 0.43, 0.27, 0.12].entries())
      wood.disc(
        i % 2 ? '#c58a4c' : '#edc288',
        0,
        0,
        0.004 + i * 0.006,
        r * k,
        0.02,
        'z',
        0,
        26,
      )
    // It split while it dried.
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + seed
      wood.rod(
        '#6a4022',
        [0, 0, 0.045],
        [Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, 0.045],
        0.016,
        0.004,
        4,
      )
    }
  }
  // Stumps of branches, one of them with a twig that is still in leaf.
  for (const [i, [x, a]] of (
    [
      [0.55, 0.3],
      [-0.6, 2.6],
      [0.1, 4.3],
    ] as const
  ).entries()) {
    const out: Triple = [0.35 * (i % 2 ? -1 : 1), Math.cos(a), Math.sin(a)]
    const at = (k: number): Triple => [
      x * half + out[0] * k,
      out[1] * (r * 0.9 + k),
      out[2] * (r * 0.9 + k),
    ]
    p.rod('#5a3a24', at(-0.1), at(0.26), 0.15, 0.1, 9)
    p.rod('#edc288', at(0.255), at(0.275), 0.092, 0.085, 9)
  }
  // Shelf fungus and a ruff of moss.
  for (let i = 0; i < 5; i++) {
    const a = 1.9 + seed + i * 0.22
    const x = -half * 0.2 + (i % 3) * 0.16
    c.as(MAT.skin, 0.2).ball(
      '#f0a04a',
      x,
      Math.cos(a) * r,
      Math.sin(a) * r,
      0.13,
      0.05,
      0.13,
      { x: a },
    )
  }
  shag(
    c,
    (_x, y) => mix('#4f7d2a', '#8fb545', rise(-0.2, 0.3, y)),
    pill([-half * 0.8, 0, 0], [half * 0.8, 0, 0], r * 0.98),
    [0, 0, 0],
    half + r,
    {
      n: 420,
      long: 0.1,
      wide: 0.03,
      lift: 0.6,
      where: (x, y, z) =>
        wave(Math.atan2(z, y) + seed) + 0.35 * wave(x * 3) > 0.62 &&
        Math.abs(x) < half * 0.85
          ? 1
          : 0,
    },
  )
  // The company's mark, burnt into the end and painted round the middle.
  p.lathe(
    RED,
    0,
    0,
    0,
    [
      [r * 1.055, -0.16],
      [r * 1.065, 0],
      [r * 1.055, 0.16],
    ],
    ACROSS,
    30,
  )
}

export const rollers =
  (count: number, r: number, half: number) => (far: boolean) =>
    creature(far, () => {
      const root = new T.Group()
      for (let i = 0; i < count; i++)
        limb(limb(root, 0, 0, 0), 0, r, 0, (c) => trunk(c, r, half, i * 1.9))
      return root
    })

// ---- Train ---------------------------------------------------------------------

const RAIL = 0.95

/** A wheel in the plane of the rails, with spokes. */
function wheel(
  parent: T.Object3D,
  y: number,
  z: number,
  r: number,
  spokes: number,
) {
  return limb(parent, 0, y, z, (c) => {
    for (const s of [1, -1]) {
      const p = c.at(s * RAIL, 0, 0, { z: PI / 2 })
      p.as(MAT.metal, 0.7).lathe(
        '#c8ced8',
        0,
        0,
        0,
        [
          [r * 0.86, -0.07],
          [r, -0.07],
          [r, 0.07],
          [r * 0.86, 0.07],
        ],
        undefined,
        24,
      )
      p.as(MAT.metal, 0.5).lathe(
        IRON,
        0,
        0,
        0,
        [
          [r * 1.1, -s * 0.09 - 0.02],
          [r * 1.1, -s * 0.09 + 0.02],
        ],
        undefined,
        24,
      )
      const q = p.as(MAT.paint, 0.6)
      q.lathe(
        RED,
        0,
        0,
        0,
        [
          [r * 0.72, -0.05],
          [r * 0.88, -0.05],
          [r * 0.88, 0.05],
          [r * 0.72, 0.05],
        ],
        undefined,
        24,
      )
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * PI * 2
        q.rod(
          RED,
          [0, 0, 0],
          [Math.cos(a) * r * 0.8, 0, Math.sin(a) * r * 0.8],
          0.05,
          0.035,
          5,
        )
      }
      q.disc(BRASS, 0, 0, 0, r * 0.2, 0.2, 'y')
      if (spokes > 8)
        q.plate(
          RED,
          0,
          0.05,
          0,
          [
            -0.3 * r,
            0.62 * r,
            0.3 * r,
            0.62 * r,
            0.55 * r,
            0.8 * r,
            -0.55 * r,
            0.8 * r,
          ],
          0.05,
          { x: PI / 2 },
        )
    }
    c.as(MAT.metal, 0.4).rod(IRON, [-RAIL, 0, 0], [RAIL, 0, 0], 0.07, 0.07, 7)
  })
}

/** A round lamp with a glass, and a light behind it. */
function lantern(c: Clay, r: number) {
  c.as(MAT.metal, 0.85).lathe(
    BRASS,
    0,
    0,
    0,
    [
      [0, 0.3],
      [r * 0.75, 0.28],
      [r, 0.12],
      [r * 1.02, -0.2],
      [r * 1.14, -0.24],
      [r * 1.14, -0.3],
      [r * 0.95, -0.3],
    ],
    ALONG,
    20,
  )
  c.as(MAT.glow, 0.9).ball('#fff2c0', 0, 0, -0.2, r * 0.9, r * 0.9, 0.13)
}

function engine(root: T.Object3D) {
  const g = limb(root, 0, 0, 0)
  g.name = 'engine'
  mold(g, (c) => {
    const paint = c.as(MAT.paint, 0.8)
    const iron = c.as(MAT.metal, 0.35, 0, 0.2)
    const brass = c.as(MAT.metal, 0.9)
    // Frame, running boards, steps.
    iron.soft(IRON, 0, 0.92, 0, 1.5, 0.26, 7.4, 0.05)
    paint.soft(RED, 0, 1.06, 0.2, 2.3, 0.09, 6.4, 0.03)
    brass.soft(BRASS, 0, 1.0, 0.2, 2.34, 0.04, 6.44, 0.015)
    // Boiler, in green with bands of brass; the smokebox is bare iron.
    paint.lathe(
      GREEN,
      0,
      1.98,
      1.35,
      [
        [0.9, 0],
        [0.92, 0.05],
        [0.88, 3.1],
      ],
      { x: -PI / 2 },
      34,
    )
    iron.lathe(
      '#23262f',
      0,
      1.98,
      -1.7,
      [
        [0.9, 0],
        [0.9, 1.35],
        [0.82, 1.46],
        [0.8, 1.48],
        [0, 1.5],
      ],
      { x: -PI / 2 },
      34,
    )
    for (const z of [1.2, 0.2, -0.8, -1.68])
      brass.lathe(
        BRASS,
        0,
        1.98,
        z,
        [
          [0.88, -0.06],
          [0.93, -0.05],
          [0.93, 0.05],
          [0.88, 0.06],
        ],
        ALONG,
        34,
      )
    // Rivets round the smokebox door, its hinges and its wheel.
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI * 2
      iron.ball(
        '#4a505e',
        Math.cos(a) * 0.72,
        1.98 + Math.sin(a) * 0.72,
        -3.19,
        0.035,
        0.035,
        0.03,
      )
    }
    paint.disc(RED, 0, 1.98, -3.22, 0.56, 0.07, 'z', 0.03, 28)
    brass.hoop(BRASS, 0, 1.98, -3.25, 0.56, 0.03, ALONG)
    // Its number.
    brass.disc(BRASS, 0, 1.98, -3.27, 0.27, 0.05, 'z', 0.02, 24)
    const ink = c.as(MAT.paint, 0.5)
    ink.soft('#1b1e28', -0.085, 2.07, -3.3, 0.12, 0.035, 0.02, 0.008)
    for (const [x, y, w, h] of [
      [-0.04, 2.03, 0.035, 0.1],
      [-0.085, 1.98, 0.12, 0.035],
      [-0.13, 1.93, 0.035, 0.1],
      [-0.085, 1.88, 0.12, 0.035],
      [0.085, 2.07, 0.12, 0.035],
      [0.04, 2.03, 0.035, 0.1],
      [0.085, 1.98, 0.12, 0.035],
      [0.13, 1.93, 0.035, 0.1],
      [0.085, 1.88, 0.12, 0.035],
    ])
      ink.soft('#1b1e28', x, y, -3.3, w, h, 0.02, 0.008)
    // A wreath for the season, all year round.
    // The great balloon stack, with a cage against sparks.
    paint.lathe(
      ['#23262f'],
      0,
      2.72,
      -2.5,
      [
        [0.3, 0],
        [0.24, 0.12],
        [0.22, 0.7],
        [0.3, 0.86],
        [0.62, 1.5],
        [0.66, 1.66],
      ],
      undefined,
      26,
    )
    brass.lathe(
      BRASS,
      0,
      4.36,
      -2.5,
      [
        [0.66, 0],
        [0.71, 0.05],
        [0.69, 0.12],
        [0.5, 0.2],
      ],
      undefined,
      26,
    )
    for (let i = 0; i < 6; i++)
      iron.hoop('#4a505e', 0, 4.55 - i * 0.004, -2.5, 0.5 - i * 0.08, 0.012)
    // Sand and steam domes.
    for (const [z, k, tone] of [
      [-0.95, 0.36, RED],
      [0.55, 0.42, BRASS],
    ] as const)
      c.as(tone === RED ? MAT.paint : MAT.metal, 0.88).lathe(
        tone,
        0,
        2.72,
        z,
        [
          [k * 1.35, 0],
          [k, 0.14],
          [k * 0.98, 0.42],
          [k * 0.8, 0.62],
          [k * 0.4, 0.74],
          [k * 0.16, 0.78],
          [k * 0.14, 0.88],
          [0, 0.9],
        ],
        undefined,
        24,
      )
    // Whistle.
    brass.rod(BRASS, [0.2, 3.3, 1.12], [0.2, 3.56, 1.12], 0.03, 0.03, 7)
    brass.lathe(
      BRASS,
      0.2,
      3.56,
      1.12,
      [
        [0.07, 0],
        [0.075, 0.24],
        [0.02, 0.28],
        [0, 0.32],
      ],
      undefined,
      12,
    )
    // Hand rails, pipes and pumps.
    for (const s of [1, -1]) {
      brass.rod(
        BRASS,
        [s * 0.98, 2.42, 1.2],
        [s * 0.98, 2.42, -3],
        0.022,
        0.022,
        6,
      )
      for (const z of [1, -0.3, -1.6, -2.9])
        brass.rod(
          BRASS,
          [s * 0.84, 2.38, z],
          [s * 0.98, 2.42, z],
          0.026,
          0.026,
          6,
        )
      c.as(MAT.metal, 0.8).rod(
        '#c07040',
        [s * 0.92, 1.66, 1.2],
        [s * 0.92, 1.72, -2.4],
        0.045,
        0.045,
        7,
      )
      c.as(MAT.metal, 0.8).rod(
        '#c07040',
        [s * 0.92, 1.72, -2.4],
        [s * 0.7, 2.4, -2.6],
        0.045,
        0.045,
        7,
      )
      // Cylinders.
      iron.rod(
        '#23262f',
        [s * 1.02, 0.88, -3],
        [s * 1.02, 0.88, -2.1],
        0.3,
        0.3,
        20,
      )
      for (const z of [-3.02, -2.08])
        brass.rod(
          BRASS,
          [s * 1.02, 0.88, z - 0.03],
          [s * 1.02, 0.88, z + 0.03],
          0.32,
          0.32,
          20,
        )
      iron.soft('#23262f', s * 1.02, 1.24, -2.55, 0.34, 0.24, 0.8, 0.05)
    }
    // Cow-catcher: slats that meet in a bow.
    paint.soft(RED, 0, 0.98, -3.62, 2.2, 0.32, 0.24, 0.05)
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.2
      paint.rod(
        i % 2 ? CREAM : RED,
        [x, 0.9, -3.66],
        [x * 1.05, 0.16, -4.42 + Math.abs(x) * 0.5],
        0.05,
        0.05,
        6,
      )
    }
    paint.skin(
      RED,
      [
        [-1.12, 0.17, -3.86, 0.06],
        [0, 0.15, -4.5, 0.06],
        [1.12, 0.17, -3.86, 0.06],
      ],
      { straight: true, sides: 7, across: [0, 0, 1] },
    )
    // Cab, with a roof that has seen weather and windows on three sides.
    const cab = paint
    cab.soft(RED, 0, 1.75, 2.35, 2.36, 1.24, 2, 0.05)
    for (const s of [1, -1])
      for (const z of [1.42, 3.28])
        cab.soft(RED, s * 1.1, 2.86, z, 0.15, 1.1, 0.15, 0.03)
    cab.soft(RED, 0, 2.86, 1.42, 0.5, 1.1, 0.1, 0.03)
    for (const s of [1, -1]) {
      brass.soft(BRASS, s * 1.19, 2.38, 2.35, 0.04, 0.05, 1.96, 0.015)
      cab.soft('#a4231f', s * 1.19, 1.76, 2.35, 0.03, 0.9, 1.6, 0.02)
    }
    cab.skin(
      CREAM,
      [
        [0, 3.42, 1.0, 1.42, 0.1],
        [0, 3.46, 2.4, 1.46, 0.11],
        [0, 3.42, 3.86, 1.42, 0.1],
      ],
      { straight: true, square: 5, sides: 16 },
    )
    paint.soft('#7a1c1a', 0, 3.54, 2.4, 1.7, 0.16, 2.5, 0.07)
    // The fire shines through the cab.
    c.as(MAT.glow, 0.7).soft('#ff9a3c', 0, 1.9, 1.3, 1.1, 0.5, 0.06, 0.03)
    for (const [z, y] of [
      [3.4, 1.1],
      [-3.3, 1.02],
    ])
      iron.soft('#1b1e28', 0, y, z, 0.3, 0.2, 0.5, 0.05)
    // Christmas is never far away here.
    garland(
      c,
      [
        [-1.16, 1.02, -3.76],
        [-0.6, 0.86, -3.8],
        [0, 1.0, -3.8],
        [0.6, 0.86, -3.8],
        [1.16, 1.02, -3.76],
      ],
      12,
    )
  })
  limb(g, 0, 3.06, -3.0, (c) => {
    c.as(MAT.paint, 0.7).soft(IRON, 0, -0.32, 0.1, 0.5, 0.1, 0.5, 0.03)
    lantern(c, 0.32)
  })
  // Its bell swings in a yoke.
  limb(g, 0, 3.06, -1.7, (c) => {
    for (const s of [1, -1])
      c.as(MAT.metal, 0.85).rod(
        IRON,
        [s * 0.24, -0.3, 0],
        [s * 0.24, 0.26, 0],
        0.03,
        0.03,
        6,
      )
  })
  const bell = limb(g, 0, 3.3, -1.7, (c) =>
    c.as(MAT.metal, 0.95).lathe(
      BRASS,
      0,
      0,
      0,
      [
        [0.24, -0.32],
        [0.2, -0.22],
        [0.13, -0.06],
        [0.1, 0],
        [0, 0.03],
      ],
      undefined,
      18,
    ),
  )
  bell.name = 'bell'
  // Two big drivers with rods between them, and a truck in front.
  for (const [i, z] of [-0.35, 1.25].entries())
    wheel(g, 0.68, z, 0.68, 14).name = `drive${i}`
  for (const [i, z] of [-3, -2.1].entries())
    wheel(g, 0.4, z, 0.4, 8).name = `lead${i}`
  for (const s of [1, -1]) {
    const rod = limb(g, s * 1.13, 0.68, 0.45, (c) => {
      c.as(MAT.metal, 0.75).soft('#d6dbe4', 0, 0, 0, 0.07, 0.13, 1.9, 0.03)
      c.as(MAT.metal, 0.75).rod(
        '#d6dbe4',
        [0.02 * s, 0, -0.8],
        [-0.08 * s, 0.05, -2.5],
        0.05,
        0.05,
        7,
      )
      for (const z of [-0.8, 0.8])
        c.as(MAT.metal, 0.9).disc(BRASS, 0.02 * s, 0, z, 0.13, 0.12, 'x')
    })
    rod.name = s > 0 ? 'rodR' : 'rodL'
  }
  const driver = limb(g, -1.02, 2.72, 2.3, (c) =>
    rider(c.at(0, 0, 0, { y: 0.5 }), 0),
  )
  driver.name = 'driver'
  return g
}

/** Fir, ribbon and coloured lights along a line. */
function garland(c: Clay, line: readonly Triple[], bulbs: number) {
  const p = c.as(MAT.fur, 0.2, 0, 0.6)
  const at = (u: number): Triple => {
    const k = Math.min(line.length - 2, Math.floor(u * (line.length - 1)))
    const v = u * (line.length - 1) - k
    return line[k].map((q, i) => lerp(q, line[k + 1][i], v)) as Triple
  }
  const n = bulbs * 7
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at(i / n)
    const a = i * 2.4
    p.skin(
      i % 3 ? '#1f6b39' : '#3f9250',
      [
        [x, y, z, 0.03],
        [x + Math.cos(a) * 0.13 + 0.05, y + Math.sin(a) * 0.13, z - 0.04, 0],
      ],
      { steps: 2, sides: 4, straight: true },
    )
  }
  for (let i = 0; i < bulbs; i++) {
    const [x, y, z] = at((i + 0.5) / bulbs)
    c.as(MAT.glow, 0.6).ball(
      ['#ff4a3d', '#ffd24a', '#4ad0ff', '#7dff6a'][i % 4],
      x,
      y - 0.03,
      z - 0.1,
      0.055,
      0.07,
      0.055,
    )
  }
}

/** Passengers from the woods, each with a hat for the trip. */
const FOLK: {
  fur: string
  belly: string
  hat: string
  long: number
  ears: 'round' | 'tall' | 'mask'
}[] = [
  { fur: '#6f7482', belly: '#e9ebf0', hat: '#2f5fae', long: 0.2, ears: 'mask' },
  {
    fur: '#7a4a2c',
    belly: '#d9a672',
    hat: '#e8402f',
    long: 0.24,
    ears: 'round',
  },
  {
    fur: '#b08a5c',
    belly: '#f6e6c6',
    hat: '#ffc531',
    long: 0.16,
    ears: 'tall',
  },
  {
    fur: '#2d2a33',
    belly: '#d8b48a',
    hat: '#4fa85a',
    long: 0.26,
    ears: 'round',
  },
  {
    fur: '#d9793a',
    belly: '#fff2dc',
    hat: '#7a4fb5',
    long: 0.24,
    ears: 'tall',
  },
]
function rider(c: Clay, nth: number) {
  const { fur, belly, hat, long, ears } = FOLK[nth % FOLK.length]
  const p = c.as(MAT.fur, 0.3, 0.02)
  const mask = ears === 'mask'
  p.sculpt(
    (x, y, z) =>
      split(
        fur,
        mask && y > 0.36 ? '#23242c' : belly,
        z < -0.12
          ? Math.max(
              1 - Math.hypot(x / 0.17, (y - 0.3) / 0.13),
              mask ? 1 - Math.hypot(x / 0.28, (y - 0.43) / 0.08) : -1,
            ) * 6
          : (-0.05 - y) * -0 - 1,
      ),
    blend(
      0.12,
      egg(0, 0.42, 0, 0.28, 0.27, 0.27),
      egg(0, 0.32, -0.2 - long * 0.3, 0.12, 0.1, 0.13),
      egg(0, -0.12, 0.04, 0.3, 0.36, 0.26),
      twin(egg(0.12, 0.32, -0.16, 0.12, 0.11, 0.12)),
    ),
    [0, 0.2, 0],
    0.9,
  )
  snout(c, '#1d1a20', 0, 0.37, -0.32 - long * 0.3, 0.042, 0.8)
  for (const s of [1, -1]) {
    c.at(s * 0.12, 0.46, -0.225, { y: -s * 0.35 }).eye(
      '#2a1a12',
      '#ffffff',
      0.062,
      1,
    )
    const tall = ears === 'tall' ? 0.17 : 0.1
    p.ball(fur, s * 0.21, 0.66, 0.03, 0.09, tall, 0.05, { z: -s * 0.35 })
    p.ball(belly, s * 0.21, 0.655, 0.0, 0.055, tall * 0.7, 0.03, {
      z: -s * 0.35,
    })
  }
  // A grin, and a hat with a band.
  c.as(MAT.skin, 0.5).ball(
    '#6a1f28',
    0,
    0.255,
    -0.25 - long * 0.2,
    0.09,
    0.05,
    0.07,
  )
  const q = c
    .at(0, 0.64, 0.02, { x: 0.1, z: nth % 2 ? 0.14 : -0.12 })
    .as(MAT.cloth, 0.3)
  q.lathe(
    hat,
    0,
    0,
    0,
    [
      [0.3, -0.02],
      [0.3, 0.01],
      [0.2, 0.03],
      [0.19, 0.17],
      [0.12, 0.23],
      [0, 0.24],
    ],
    undefined,
    18,
  )
  q.lathe(
    CREAM,
    0,
    0,
    0,
    [
      [0.205, 0.035],
      [0.203, 0.09],
    ],
    undefined,
    18,
  )
}

/** An arm that waves out of a window. */
const waver = (parent: T.Object3D, at: Triple, nth: number) =>
  limb(parent, ...at, (c) => {
    const { fur } = FOLK[nth % FOLK.length]
    c.as(MAT.fur, 0.3, 0.02).skin(
      fur,
      [
        [0, 0, 0, 0.09],
        [0.03, 0.26, 0, 0.075],
        [0, 0.46, 0, 0.09],
        [0, 0.56, 0, 0.05],
        [0, 0.58, 0, 0],
      ],
      { steps: 7, sides: 9 },
    )
  })

const COACHES = [
  { tone: '#245a86', trim: BRASS },
  { tone: '#8f2f2a', trim: CREAM },
  { tone: '#2f6f4f', trim: BRASS },
  { tone: '#a8642a', trim: CREAM },
  { tone: RED, trim: BRASS },
]

function truck(car: T.Object3D, z: number) {
  mold(car, (c) => {
    const p = c.as(MAT.metal, 0.35)
    for (const s of [1, -1]) {
      p.soft(IRON, s * 1.1, 0.48, z, 0.1, 0.16, 1.7, 0.03)
      for (let i = -1; i < 2; i++)
        p.hoop('#5a6070', s * 1.1, 0.62, z + i * 0.13, 0.07, 0.022)
    }
  })
  for (const [i, d] of [-0.5, 0.5].entries())
    wheel(car, 0.36, z + d, 0.36, 6).name = `roll${z > 0 ? 2 + i : i}`
}

function coach(root: T.Object3D, nth: number) {
  const car = limb(root, 0, 0, 0)
  car.name = `car${nth}`
  const { tone, trim } = COACHES[nth]
  const last = nth === 4
  mold(car, (c) => {
    const p = c.as(MAT.paint, 0.75)
    const brass = c.as(MAT.metal, 0.85)
    c.as(MAT.metal, 0.35).soft(IRON, 0, 0.76, 0, 2, 0.2, 7.5, 0.05)
    for (const s of [1, -1])
      c.as(MAT.metal, 0.4)
        .rod(IRON, [s * 0.8, 0.7, -2], [s * 0.8, 0.42, 0], 0.03, 0.03, 5)
        .rod(IRON, [s * 0.8, 0.42, 0], [s * 0.8, 0.7, 2], 0.03, 0.03, 5)
    // Boards below the windows, a lamp-lit band of glass, and posts between.
    p.soft(tone, 0, 1.42, 0, 2.3, 1.1, 6.6, 0.06)
    p.soft(mix(tone, '#101418', 0.3), 0, 2.97, 0, 2.3, 0.28, 6.6, 0.05)
    c.as(MAT.glow, 0.42).soft('#ffdf9a', 0, 2.4, 0, 2.06, 0.86, 6.3, 0.02)
    for (const s of [1, -1]) {
      for (let i = 0; i < 6; i++)
        p.soft(tone, s * 1.1, 2.4, -3.18 + i * 1.272, 0.12, 0.92, 0.22, 0.03)
      brass.soft(trim, s * 1.155, 1.93, 0, 0.05, 0.06, 6.6, 0.02)
      brass.soft(trim, s * 1.155, 1.0, 0, 0.05, 0.05, 6.6, 0.02)
      // A panel under each window.
      for (let i = 0; i < 5; i++)
        p.soft(
          mix(tone, '#ffffff', 0.12),
          s * 1.155,
          1.46,
          -2.54 + i * 1.272,
          0.03,
          0.62,
          0.92,
          0.02,
        )
      // Curtains, tied back.
      for (let i = 0; i < 5; i++)
        for (const e of [-1, 1])
          c.as(MAT.cloth, 0.3).skin(
            CREAM,
            [
              [s * 1.06, 2.84, -2.54 + i * 1.272 + e * 0.36, 0.17, 0.03],
              [s * 1.06, 2.44, -2.54 + i * 1.272 + e * 0.46, 0.07, 0.03],
              [s * 1.06, 2.0, -2.54 + i * 1.272 + e * 0.44, 0.11, 0.03],
            ],
            { steps: 4, sides: 6, across: [0, 0, 1] },
          )
    }
    // Round roof with a clerestory, and platforms at the ends.
    const roof = c.as(MAT.paint, 0.35)
    roof.skin(
      '#4a2f28',
      [
        [0, 3.12, -3.75, 1.3, 0.22],
        [0, 3.14, 0, 1.32, 0.23],
        [0, 3.12, 3.75, 1.3, 0.22],
      ],
      { straight: true, square: 2.6, sides: 22 },
    )
    roof.skin(
      '#6a4236',
      [
        [0, 3.42, -3.3, 0.62, 0.2],
        [0, 3.42, 3.3, 0.62, 0.2],
      ],
      { straight: true, square: 3.4, sides: 14 },
    )
    for (const s of [1, -1])
      for (let i = 0; i < 6; i++)
        c.as(MAT.glow, 0.35).soft(
          '#ffdf9a',
          s * 0.6,
          3.42,
          -2.75 + i * 1.1,
          0.06,
          0.13,
          0.6,
          0.02,
        )
    for (const e of [1, -1]) {
      p.soft('#6a4a30', 0, 0.9, e * 3.6, 2.1, 0.08, 0.7, 0.02)
      for (let i = -4; i <= 4; i++)
        brass.rod(
          i % 4 ? IRON : trim,
          [i * 0.24, 0.92, e * 3.9],
          [i * 0.24, 1.6, e * 3.9],
          0.02,
          0.02,
          5,
        )
      brass.rod(trim, [-1, 1.62, e * 3.9], [1, 1.62, e * 3.9], 0.03, 0.03, 6)
    }
    // Lights along the eaves.
    for (const s of [1, -1])
      garland(
        c.at(s * 1.24, 3.1, 0, { y: -s * (PI / 2) }),
        Array.from({ length: 13 }, (_, i): Triple => [
          -3.4 + i * 0.567,
          i % 2 ? -0.12 : 0,
          0,
        ]),
        14,
      )
    if (last) {
      // A lookout on the roof, a drumhead and red lamps at the very end.
      p.soft(RED, 0, 3.78, 0.4, 1.5, 0.7, 1.9, 0.06)
      c.as(MAT.glow, 0.42).soft('#ffdf9a', 0, 3.86, 0.4, 1.54, 0.34, 1.5, 0.02)
      roof.soft('#4a2f28', 0, 4.18, 0.4, 1.8, 0.12, 2.2, 0.05)
      c.as(MAT.paint, 0.7).disc(
        '#1f4a7a',
        0,
        1.36,
        3.98,
        0.42,
        0.06,
        'z',
        0.02,
        26,
      )
      brass.hoop(trim, 0, 1.36, 4.01, 0.42, 0.03, ALONG)
      // A foot, and the name of the line is said.
      c.as(MAT.paint, 0.6).ball(CREAM, 0, 1.28, 4.02, 0.12, 0.17, 0.02)
      for (let i = 0; i < 4; i++)
        c.as(MAT.paint, 0.6).ball(
          CREAM,
          -0.1 + i * 0.066,
          1.52 - i * 0.016,
          4.02,
          0.034,
          0.044,
          0.02,
        )
      for (const s of [1, -1])
        c.as(MAT.glow, 0.8).ball('#ff3b30', s * 0.9, 1.95, 3.96, 0.1, 0.12, 0.1)
    }
  })
  truck(car, -2.5)
  truck(car, 2.5)
  // Passengers lean out and wave.
  const riders = limb(car, 0, 2.28, 0)
  riders.name = 'riders'
  for (let k = 0; k < 3; k++) {
    const side = (k + nth) % 2 ? 1 : -1
    const z = -2.54 + ((k * 2 + nth) % 5) * 1.272
    const who = nth + k * 2 + 1
    const one = limb(riders, side * 1.12, 0, z, (c) =>
      rider(c.at(0, 0, 0, { y: -side * 1.15 }), who),
    )
    one.name = `rider${k}`
    waver(one, [side * 0.12, 0.05, -0.3], who).name = 'arm'
  }
  return car
}

export const railway = (far: boolean) =>
  creature(far, () =>
    thriftily(0.72, () => {
      const root = new T.Group()
      engine(root)
      for (let i = 0; i < 5; i++) coach(root, i)
      return root
    }),
  )

/** Turns the wheels for so many metres, and lets everyone wave. */
export function chug(root: T.Object3D, far: number, t: number) {
  const g = root.children[0]
  for (const o of g.children) {
    const { name } = o
    if (name.startsWith('drive')) o.rotation.x = -far / 0.68
    else if (name.startsWith('lead')) o.rotation.x = -far / 0.4
    else if (name.startsWith('rod')) {
      // The two sides are a quarter turn apart.
      const a = -far / 0.68 + (name === 'rodR' ? 0 : PI / 2)
      o.position.y = 0.68 + Math.cos(a) * 0.32
      o.position.z = 0.45 + Math.sin(a) * 0.32
    } else if (name === 'bell') o.rotation.x = 0.75 * wave(t * 6)
    else if (name === 'driver') o.rotation.z = 0.1 * wave(t * 3) - 0.1
  }
  for (let i = 1; i < root.children.length; i++) {
    const car = root.children[i]
    if (!car.visible) continue
    for (const o of car.children) {
      if (o.name.startsWith('roll')) o.rotation.x = -far / 0.36
      if (o.name !== 'riders') continue
      o.children.forEach((one, k) => {
        const u = t * 5 + i * 1.7 + k * 2.1
        one.position.y = Math.max(0, wave(u)) * 0.12
        one.rotation.z = 0.08 * wave(u * 0.5)
        const arm = one.children.find((q) => q.name === 'arm')
        if (arm)
          arm.rotation.z =
            0.55 * wave(u * 2.2) - Math.sign(one.position.x) * 0.3
      })
    }
  }
}

// ---- Crossing ---------------------------------------------------------------------

/** How far a gate reaches over the road. */
const REACH = 11.6
export const barrier = (far: boolean) =>
  creature(far, () => {
    const root = new T.Group()
    for (let g = 0; g < 2; g++) {
      const post = limb(root, 0, 0, 0, (c) => {
        const p = c.as(MAT.paint, 0.5)
        const iron = c.as(MAT.metal, 0.4)
        iron.soft('#8b8f98', 0, 0.12, 0, 1, 0.5, 1, 0.08)
        iron.soft(IRON, 0, 0.7, 0, 0.62, 0.8, 0.56, 0.06)
        for (let i = 0; i < 7; i++)
          p.rod(
            i % 2 ? '#22252e' : '#ffffff',
            [0, 1.05 + i * 0.45, 0],
            [0, 1.5 + i * 0.45, 0],
            0.115,
            0.115,
            14,
          )
        c.as(MAT.metal, 0.9).lathe(
          BRASS,
          0,
          4.2,
          0,
          [
            [0.14, 0],
            [0.1, 0.06],
            [0.13, 0.16],
            [0.08, 0.27],
            [0, 0.3],
          ],
          undefined,
          14,
        )
        // The cross. Every letter is a letter.
        for (const s of [0.72, -0.72]) {
          p.soft('#ffffff', 0, 3.75, 0.02 + s * 0.05, 2.2, 0.34, 0.06, 0.02, {
            z: s,
          })
          p.soft('#22252e', 0, 3.75, 0.02 + s * 0.05, 2.26, 0.4, 0.04, 0.02, {
            z: s,
          })
        }
        iron.rod(IRON, [-0.62, 2.9, 0], [0.62, 2.9, 0], 0.06, 0.06, 8)
        for (const x of [-0.6, 0.6]) {
          for (const e of [1, -1]) {
            const q = c.at(x, 2.9, e * 0.1)
            q.as(MAT.paint, 0.3).disc(
              '#14161c',
              0,
              0,
              0,
              0.42,
              0.05,
              'z',
              0.01,
              24,
            )
            q.as(MAT.metal, 0.5).hoop(
              '#14161c',
              0,
              0.02,
              e * 0.1,
              0.27,
              0.05,
              ALONG,
            )
            q.as(MAT.paint, 0.9).ball(
              '#7a1c1a',
              0,
              0,
              e * 0.03,
              0.23,
              0.23,
              0.07,
            )
          }
        }
        // A bell on top of the box.
        c.as(MAT.metal, 0.9).lathe(
          BRASS,
          0,
          1.08,
          0.36,
          [
            [0.2, 0],
            [0.16, 0.08],
            [0, 0.12],
          ],
          { x: 0.3 },
          14,
        )
      })
      post.name = `post${g}`
      limb(post, 0, 1.25, 0.32, (pen) => {
        // The second one reaches the other way.
        const c = g ? pen.at(0, 0, 0, {}, [-1, 1, 1]) : pen
        const p = c.as(MAT.paint, 0.55)
        const n = 11
        for (let i = 0; i < n; i++) {
          const w = REACH / n
          const k = 1 - i * 0.035
          p.soft(
            i % 2 ? '#ffffff' : '#e5282a',
            (i + 0.5) * w,
            0,
            0,
            w,
            0.27 * k,
            0.09,
            0.014,
          )
        }
        c.as(MAT.metal, 0.4).soft(IRON, -0.7, -0.02, 0, 1.3, 0.5, 0.26, 0.05)
        for (const x of [4, 7.7, 11.4])
          c.as(MAT.glow, 0.7).ball('#ff4a3d', x, 0.2, 0, 0.09, 0.09, 0.09)
      }).name = 'arm'
      for (let k = 0; k < 2; k++)
        limb(post, k ? 0.6 : -0.6, 2.9, 0, (c) => {
          for (const e of [1, -1])
            c.as(MAT.glow, 1).ball('#ff3b30', 0, 0, e * 0.14, 0.24, 0.24, 0.08)
        }).name = `lamp${k}`
    }
    return root
  })

// ---- Mill --------------------------------------------------------------------------

/** The saw on its trolley: greasy, chipped, and far too fast. */
export const saw = (far: boolean) =>
  creature(
    far,
    () => {
      const root = new T.Group()
      mold(root, (c) => {
        const p = c.as(MAT.paint, 0.6, 0, 0.3)
        p.soft('#ffc02e', 0, 0.24, 0, 1.3, 0.3, 2.3, 0.07)
        for (let i = 0; i < 5; i++)
          for (const s of [1, -1])
            p.soft(
              '#1f232c',
              s * 0.655,
              0.24,
              -0.9 + i * 0.45,
              0.02,
              0.3,
              0.16,
              0.005,
              { x: 0.6 },
            )
        const iron = c.as(MAT.metal, 0.4)
        for (const s of [1, -1])
          for (const z of [-0.8, 0.8])
            iron.disc('#5a6070', s * 0.5, 0.12, z, 0.15, 0.1, 'x', 0.02)
        // Motor with fins, a belt, and a grinning face that somebody painted.
        iron.soft('#5f7487', 0.44, 0.62, 0, 0.5, 0.5, 0.95, 0.1)
        for (let i = 0; i < 7; i++)
          iron.soft(
            '#74899c',
            0.44,
            0.62,
            -0.36 + i * 0.12,
            0.56,
            0.56,
            0.04,
            0.02,
          )
        c.as(MAT.rubber, 0.2).hoop('#1b1d24', 0.24, 0.72, 0, 0.3, 0.05, ACROSS)
        for (const s of [1, -1])
          iron.soft('#8b939f', s * 0.14, 0.62, 0, 0.09, 0.62, 0.4, 0.03)
        for (const s of [1, -1])
          c.as(MAT.glow, 0.9).ball(
            '#ff8a2e',
            s * 0.5,
            0.5,
            -1.02,
            0.1,
            0.1,
            0.1,
          )
        // Sawdust, heaped where it falls.
        for (let i = 0; i < 9; i++)
          c.as(MAT.fur, 0.1, 0, 0.3).ball(
            '#e8bd7c',
            wave(i * 2.3) * 0.4,
            0.38,
            0.9 + wave(i * 4.1) * 0.3,
            0.17,
            0.09,
            0.17,
          )
      })
      limb(root, 0, 0.78, 0, (c) => {
        const steel = c.as(MAT.metal, 0.95)
        const n = 26
        const rim: number[] = []
        for (let i = 0; i < n; i++) {
          const a = (i / n) * PI * 2
          const b = a + (PI * 2) / n
          rim.push(Math.cos(a) * 1.18, Math.sin(a) * 1.18)
          // A hook with a gullet under it.
          rim.push(
            Math.cos(a + 0.05) * 1.43,
            Math.sin(a + 0.05) * 1.43,
            Math.cos(a + 0.11) * 1.4,
            Math.sin(a + 0.11) * 1.4,
          )
          rim.push(
            Math.cos(lerp(a, b, 0.75)) * 1.2,
            Math.sin(lerp(a, b, 0.75)) * 1.2,
          )
        }
        steel.plate('#dfe6ee', 0, 0, 0, rim, 0.06, { y: PI / 2 })
        for (const s of [1, -1]) {
          // Rings from the grinder, a stripe that shows its speed, and the hub.
          for (const r of [0.55, 0.8, 1.04])
            c.as(MAT.metal, 0.9, 0, 0.5).hoop(
              '#b9c4d0',
              s * 0.035,
              0,
              0,
              r,
              0.008,
              ACROSS,
            )
          c.as(MAT.paint, 0.7).disc(
            RED,
            s * 0.05,
            0,
            0,
            0.4,
            0.04,
            'x',
            0.01,
            26,
          )
          c.as(MAT.paint, 0.7).plate(
            CREAM,
            s * 0.075,
            0,
            0,
            [0, 0, 0.36, 0.09, 0.36, -0.09],
            0.01,
            { y: PI / 2 },
          )
          steel.disc('#8b939f', s * 0.09, 0, 0, 0.13, 0.08, 'x', 0.02)
        }
      }).name = 'blade'
      return root
    },
    1,
  )

/** The park's camera drone. It thinks that it is a bumblebee. */
export const drone = (far: boolean) =>
  creature(
    far,
    () => {
      const root = new T.Group()
      mold(root, (c) => {
        const p = c.as(MAT.paint, 0.85)
        p.sculpt(
          (_x, _y, z) => (wave(z * 11 + 1) > 0.2 ? '#22252e' : '#ffc02e'),
          blend(
            0.1,
            egg(0, 0, 0.12, 0.36, 0.27, 0.5),
            egg(0, 0.02, -0.34, 0.27, 0.24, 0.24),
          ),
          [0, 0, 0],
          0.8,
        )
        for (const s of [1, -1]) {
          c.at(s * 0.15, 0.13, -0.5, { x: 0.2, y: -s * 0.4 }).eye(
            '#1d1a22',
            '#ffffff',
            0.12,
            0.95,
          )
          c.as(MAT.metal, 0.6).rod(
            IRON,
            [s * 0.1, 0.24, -0.4],
            [s * 0.2, 0.52, -0.62],
            0.014,
            0.01,
            5,
          )
          c.as(MAT.glow, 1).ball(
            '#7df3ff',
            s * 0.2,
            0.54,
            -0.64,
            0.04,
            0.04,
            0.04,
          )
          for (const z of [-1, 1]) {
            c.as(MAT.metal, 0.4).rod(
              IRON,
              [s * 0.2, 0.08, z * 0.2],
              [s * 0.78, 0.16, z * 0.78],
              0.045,
              0.035,
              8,
            )
            c.as(MAT.metal, 0.6).disc(
              '#5a6070',
              s * 0.78,
              0.16,
              z * 0.78,
              0.085,
              0.14,
              'y',
              0.02,
            )
            c.as(MAT.rubber, 0.3).hoop(
              '#22252e',
              s * 0.78,
              0.2,
              z * 0.78,
              0.5,
              0.02,
            )
          }
          c.as(MAT.metal, 0.5).hoop(
            IRON,
            s * 0.28,
            -0.3,
            0,
            0.26,
            0.018,
            { z: PI / 2 },
            PI,
          )
        }
        c.as(MAT.metal, 0.6).ball(IRON, 0, -0.26, -0.3, 0.13, 0.13, 0.13)
        c.as(MAT.glass, 0.95, 0, 0.4).ball(
          '#2f4a7a',
          0,
          -0.28,
          -0.4,
          0.08,
          0.08,
          0.05,
        )
        c.as(MAT.paint, 0.5).skin(
          '#22252e',
          [
            [0, 0, 0.56, 0.05],
            [0, -0.02, 0.78, 0],
          ],
          { steps: 2, sides: 7 },
        )
      })
      for (let i = 0; i < 4; i++)
        limb(root, i & 1 ? 0.78 : -0.78, 0.25, i & 2 ? 0.78 : -0.78, (c) => {
          for (const s of [1, -1])
            c.as(MAT.plain, 0.6).skin(
              '#e6ecf2',
              [
                [0, 0, 0, 0.04, 0.012],
                [s * 0.2, 0.01, 0, 0.07, 0.012],
                [s * 0.46, 0.02, 0, 0.03, 0.008],
                [s * 0.47, 0.02, 0, 0],
              ],
              { steps: 4, sides: 6, across: [0, 0, 1] },
            )
        }).name = 'rotor'
      return root
    },
    1,
  )
