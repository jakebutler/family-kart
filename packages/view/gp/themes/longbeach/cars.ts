import type * as T from 'three'
import {
  type Clay,
  type Hue,
  limb,
  mix,
  type Rib,
  type Triple,
} from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import {
  alongTo,
  hullOf,
  line,
  onHull,
  rim,
  seam,
  shell,
  tyre,
} from '../../../cast/parts'
import { headOf, type Look } from './folk'

/** Everything on wheels, rails and springs. Noses point to -z. */

const TAU = Math.PI * 2
const lacquer = (c: Clay, flakes = 0.6) => c.as(MAT.paint, 1, 0, flakes)
const chrome = (c: Clay) => c.as(MAT.metal, 0.96)
const glass = (c: Clay, lamp = 0) => c.as(MAT.glass, 1, 0, lamp)
const lamp = (c: Clay, k = 1) => c.as(MAT.glow, k)

/** Colours of the lowriders: the one that crosses, and two that show off. */
export const CARS = [
  ['#b3128f', '#fff4e2'],
  ['#0f8f9c', '#fff4e2'],
  ['#e8541f', '#ffe9c4'],
] as const

/**
 * A lowrider, 4.7 m long, candy paint and wire wheels. Joints: tub, which its
 * springs throw about, and wheel0 to wheel3.
 */
export function lowrider(tone: string = CARS[0][0], roof: string = CARS[0][1]) {
  const root = limb(null, 0, 0, 0)
  const WHEELS: [number, number][] = [
    [-0.86, -1.42],
    [0.86, -1.42],
    [-0.86, 1.36],
    [0.86, 1.36],
  ]
  const R = 0.35
  WHEELS.forEach(([x, z], i) => {
    const w = limb(root, x, R, z)
    w.name = `wheel${i}`
    limb(w, 0, 0, 0, (pen) => {
      const c = x < 0 ? pen.at(0, 0, 0, { y: Math.PI }) : pen
      tyre(c, R, 0.2, R * 0.64, {
        wall: '#ffffff',
        tread: 'road',
        words: false,
      })
      rim(c, {
        r: R * 0.64,
        h: 0.1,
        tone: '#ffd66b',
        lip: '#fff3c9',
        spokes: 18,
        fat: 0.07,
        twin: true,
        metal: true,
        cap: '#ffd66b',
      })
    })
  })
  const tub = limb(root, 0, 0.02, 0, (c) => {
    const body = hullOf(
      [
        [0.56, -2.4, 0.72, 0.1],
        [0.57, -2.32, 0.88, 0.19],
        [0.58, -1.9, 0.94, 0.24],
        [0.58, -0.8, 0.96, 0.255],
        [0.58, 0.4, 0.97, 0.255],
        [0.6, 1.3, 0.97, 0.265],
        [0.61, 2.1, 0.92, 0.24],
        [0.6, 2.34, 0.86, 0.19],
        [0.58, 2.42, 0.7, 0.1],
      ],
      5.5,
    )
    const dark = mix(tone, '#1a0624', 0.55)
    shell(
      lacquer(c, 1),
      (_u, _a, _x, y) => (y < 0.42 ? dark : tone),
      body,
      44,
      30,
    )
    // Flames of a second colour from the nose, laid over the sides.
    c.both((p) => {
      for (const [y, long, w] of [
        [0.72, 1.7, 0.05],
        [0.62, 2.2, 0.05],
        [0.52, 1.5, 0.04],
      ])
        lacquer(p, 0.8).skin(
          ['#ffd23c', '#ff8a2a', '#ff4f6a'],
          Array.from({ length: 9 }, (_, i): Rib => {
            const u = i / 8
            const z = -2.18 + long * u
            const [x] = onHull(body, alongTo(body, z), 0.1)
            return [
              x + 0.004,
              y + Math.sin(u * 7 + y * 9) * 0.03,
              z,
              w * Math.min(1, u * 5) * (1 - u) + 0.004,
              0.012,
            ]
          }),
          { across: [0, 1, 0], sides: 8 },
        )
      // A spear of chrome from lamp to lamp, and one along the sill.
      for (const [a, r] of [
        [0.34, 0.017],
        [-0.72, 0.022],
      ])
        line(
          chrome(p),
          (k) => onHull(body, 0.05 + k * 0.9, a, 0.008),
          r,
          '#f0f5fa',
          30,
        )
      seam(p, body, -0.55, -0.6, 0.9)
      seam(p, body, 0.62, -0.6, 0.9)
      chrome(p).soft('#f0f5fa', 0.985, 0.7, 0.42, 0.03, 0.025, 0.16, 0.01)
      // Arches.
      for (const z of [-1.42, 1.36]) {
        p.as(MAT.rubber, 0).disc('#0d0a14', 0.72, 0.4, z, 0.42, 0.3, 'x', 0.02)
        chrome(p).hoop(
          '#f0f5fa',
          0.972,
          0.4,
          z,
          0.41,
          0.018,
          { z: Math.PI / 2 },
          Math.PI,
        )
      }
      // Twin lamps in front, three red ones behind.
      for (const x of [0.52, 0.75]) {
        chrome(p).lathe(
          '#f0f5fa',
          x,
          0.6,
          -2.36,
          [
            [0.115, 0],
            [0.125, 0.04],
            [0.1, 0.06],
          ],
          { x: -Math.PI / 2 },
        )
        lamp(p, 0.9).ball('#fff3cf', x, 0.6, -2.4, 0.09, 0.09, 0.04)
      }
      for (const x of [0.36, 0.55, 0.74]) {
        chrome(p).disc('#f0f5fa', x, 0.64, 2.4, 0.09, 0.05, 'z', 0.02)
        lamp(p, 0.9).ball('#ff2a2a', x, 0.64, 2.425, 0.065, 0.065, 0.035)
      }
      // A mirror.
      chrome(p).rod('#f0f5fa', [0.9, 0.82, -0.62], [1.02, 0.9, -0.62], 0.014)
      chrome(p).ball('#f0f5fa', 1.05, 0.92, -0.62, 0.05, 0.06, 0.04)
    })
    // Grille and bumpers.
    for (let i = 0; i < 5; i++)
      chrome(c).rod(
        '#e6edf5',
        [-0.42, 0.5 + i * 0.045, -2.41],
        [0.42, 0.5 + i * 0.045, -2.41],
        0.012,
      )
    for (const [z, s] of [
      [-2.48, -1],
      [2.5, 1],
    ])
      chrome(c).skin(
        '#f4f8fc',
        [
          [-0.98, 0.42, z - s * 0.34, 0.05, 0.03],
          [-0.86, 0.42, z - s * 0.06, 0.075, 0.035],
          [0, 0.42, z, 0.085, 0.04],
          [0.86, 0.42, z - s * 0.06, 0.075, 0.035],
          [0.98, 0.42, z - s * 0.34, 0.05, 0.03],
        ],
        { across: [0, 1, 0], square: 3 },
      )
    // The house: dark glass under a roof of cream.
    const house = hullOf(
      [
        [0.82, -0.86, 0.72, 0.03],
        [0.98, -0.5, 0.72, 0.2],
        [1.05, -0.16, 0.7, 0.26],
        [1.05, 0.7, 0.7, 0.26],
        [0.96, 1.18, 0.7, 0.18],
        [0.83, 1.62, 0.7, 0.03],
      ],
      4.5,
    )
    shell(glass(c), '#1d2a3a', house, 36, 22)
    lacquer(c, 0.2).skin(
      roof,
      [
        [0, 1.18, -0.44, 0.56, 0.02],
        [0, 1.275, -0.2, 0.655, 0.05],
        [0, 1.3, 0.3, 0.67, 0.055],
        [0, 1.275, 0.78, 0.655, 0.05],
        [0, 1.13, 1.2, 0.6, 0.022],
      ],
      { square: 3.4, sides: 30, steps: 16 },
    )
    c.both((p) => {
      chrome(p).rod('#f0f5fa', [0.71, 0.82, -0.8], [0.63, 1.24, -0.34], 0.022)
      // The roof comes down behind the doors.
      for (const k of [0, 0.5, 1])
        line(
          lacquer(p, 0.2),
          (u) =>
            onHull(
              house,
              alongTo(house, 1.02 + k * 0.2 - u * (0.3 + k * 0.12)),
              0.02 + u * 0.62,
              0.004,
            ),
          0.066,
          roof,
          12,
        )
    })
    // Light under its sills.
    lamp(c, 1).soft('#ff4fd0', 0, 0.3, 0, 1.6, 0.03, 3.6, 0.01)
  })
  tub.name = 'tub'
  return root
}

const RIDERS: Look[] = [
  {
    skin: '#f0c9a4',
    hair: '#6b3f22',
    cut: 'tail',
    top: '#ff6f8f',
    pants: '#3a4a7a',
    shoes: '#fff',
    mouth: 'scream',
  },
  {
    skin: '#8d5a3c',
    hair: '#22161a',
    cut: 'curls',
    top: '#ffd23c',
    pants: '#3a4a7a',
    shoes: '#fff',
    mouth: 'scream',
  },
  {
    skin: '#d9a47c',
    hair: '#2a1d1a',
    cut: 'short',
    top: '#39c0c8',
    pants: '#3a4a7a',
    shoes: '#fff',
    mouth: 'oh',
  },
  {
    skin: '#f3d2b0',
    hair: '#d9d4cc',
    cut: 'bob',
    top: '#8a5fd6',
    pants: '#3a4a7a',
    shoes: '#fff',
    mouth: 'smile',
  },
]

/** Somebody who sits with both arms in the air. */
function rider(c: Clay, at: Triple, who: number, wave: number) {
  const o = RIDERS[who % RIDERS.length]
  const p = c.at(...at, { z: wave * 0.08 })
  const cloth = p.as(MAT.cloth, 0.15, 0, 0.2)
  cloth.skin(o.top, [
    [0, 0, 0, 0.17, 0.12],
    [0, 0.2, 0, 0.17, 0.12],
    [0, 0.38, 0, 0.17, 0.1],
    [0, 0.47, 0, 0.06, 0.06],
  ])
  headOf(p.at(0, 0.5, 0, { x: -0.12 }), o)
  p.both((q, s) => {
    const up = 0.12 * s * wave
    q.as(MAT.cloth, 0.15).skin(o.top, [
      [0.16, 0.4, 0, 0.055],
      [0.25, 0.56, -0.03, 0.05],
    ])
    q.as(MAT.plain, 0.42).skin(o.skin, [
      [0.24, 0.54, -0.03, 0.04],
      [0.3, 0.72 + up, -0.06, 0.036],
      [0.27, 0.95 + up, -0.05, 0.026],
      [0.27, 1.02 + up, -0.05, 0.036],
      [0.27, 1.1 + up, -0.05, 0.012],
    ])
  })
}

/**
 * A car of the old coaster, 3 m long, its wheels at 0. Joint: crew. `lead` has
 * a nose with a lamp.
 */
export function carriage(tone: Hue, lead: boolean, crew: boolean, nth = 0) {
  const GOLD = '#ffd66b'
  const root = limb(null, 0, 0, 0, (c) => {
    const p = lacquer(c, 0.3)
    p.skin(
      tone,
      [
        [0, 0.52, -1.44, lead ? 0.3 : 0.62, 0.18],
        [0, 0.56, -1.3, lead ? 0.54 : 0.72, 0.28],
        [0, 0.58, -0.9, 0.76, 0.32],
        [0, 0.58, 0.9, 0.76, 0.32],
        [0, 0.58, 1.3, 0.72, 0.3],
        [0, 0.56, 1.42, 0.6, 0.2],
      ],
      { square: 5, sides: 36, steps: 18 },
    )
    // The well that people sit in.
    c.as(MAT.leather, 0.4).soft('#2a1a20', 0, 0.87, 0.06, 1.28, 0.08, 2.3, 0.06)
    for (const z of [-0.02, 1.14]) {
      c.as(MAT.leather, 0.6).soft(
        '#7a2436',
        0,
        1.02,
        z,
        1.3,
        0.62,
        0.17,
        0.07,
        {
          x: -0.14,
        },
      )
      for (const x of [-0.4, 0, 0.4])
        c.as(MAT.leather, 0.6).ball('#5a1626', x, 1.08, z - 0.09, 0.03)
    }
    for (const z of [-0.66, 0.5]) {
      const bar: Rib[] = [
        [-0.66, 0.84, z + 0.2, 0.026],
        [-0.62, 1.1, z, 0.026],
        [0, 1.12, z - 0.02, 0.03],
        [0.62, 1.1, z, 0.026],
        [0.66, 0.84, z + 0.2, 0.026],
      ]
      chrome(c).skin('#eef4fa', bar, { sides: 10 })
      c.as(MAT.rubber, 0.3).skin('#20253a', [
        [-0.4, 1.115, z - 0.012, 0.045],
        [0.4, 1.115, z - 0.012, 0.045],
      ])
    }
    c.both((q) => {
      // A stripe with scallops, and studs.
      lacquer(q, 0).skin(
        '#fff4dc',
        Array.from({ length: 13 }, (_, i): Rib => {
          const u = i / 12
          return [
            0.766,
            0.6 + Math.sin(u * TAU * 1.5) * 0.05,
            -1.2 + u * 2.4,
            0.06,
            0.012,
          ]
        }),
        { across: [0, 1, 0], sides: 8 },
      )
      for (let i = 0; i < 7; i++)
        chrome(q).ball(GOLD, 0.77, 0.78, -1.05 + i * 0.35, 0.028)
      for (const z of [-0.92, 0.92]) {
        chrome(q).disc('#aeb9c6', 0.62, 0.16, z, 0.19, 0.12, 'x', 0.02)
        chrome(q).disc('#8593a1', 0.7, 0.16, z, 0.1, 0.06, 'x', 0.02)
      }
      q.as(MAT.metal, 0.5).soft('#3a4358', 0.6, 0.27, 0, 0.09, 0.12, 2.5, 0.03)
    })
    if (lead) {
      chrome(c).lathe(
        '#eef4fa',
        0,
        0.66,
        -1.44,
        [
          [0.2, 0],
          [0.21, 0.05],
          [0.17, 0.09],
        ],
        { x: -Math.PI / 2 },
      )
      lamp(c, 1).ball('#fff0c2', 0, 0.66, -1.5, 0.16, 0.16, 0.06)
      chrome(c).skin(GOLD, [
        [0, 0.94, -1.1, 0.05, 0.03],
        [0, 0.98, -1.36, 0.03, 0.05],
        [0, 0.86, -1.52, 0.015],
      ])
    }
    c.as(MAT.metal, 0.5).rod('#3a4358', [0, 0.3, 1.4], [0, 0.3, 1.72], 0.05)
  })
  if (crew) {
    const wave = limb(root, 0, 0.78, 0, (c) => {
      ;[
        [-0.32, 0, -0.26],
        [0.32, 0, -0.24],
        [-0.32, 0, 0.9],
        [0.32, 0, 0.92],
      ].forEach((at, i) =>
        rider(c, at as unknown as Triple, i + nth * 3, i % 2 ? 1 : -1),
      )
    })
    wave.name = 'crew'
  }
  return root
}

/** An old bed that a shop put out: joints coils and top. */
export function mattress() {
  const root = limb(null, 0, 0, 0, (c) => {
    c.as(MAT.wood, 0.6).soft('#8a5a34', 0, 0.12, 0, 3.4, 0.16, 3, 0.05)
    for (const x of [-1.6, 1.6])
      for (const z of [-1.4, 1.4])
        c.as(MAT.wood, 0.6).lathe('#6e4426', x, 0, z, [
          [0.07, 0],
          [0.13, 0.12],
          [0.09, 0.2],
          [0.13, 0.34],
        ])
  })
  limb(root, 0, 0.2, 0, (c) => {
    for (const x of [-1.15, -0.38, 0.38, 1.15])
      for (const z of [-1, -0.33, 0.33, 1])
        chrome(c).skin(
          '#e2eaf2',
          Array.from({ length: 49 }, (_, i): Rib => {
            const a = (i / 48) * TAU * 4
            const r = 0.18 + Math.abs(i / 48 - 0.5) * 0.14
            return [x + Math.cos(a) * r, i / 48, z + Math.sin(a) * r, 0.032]
          }),
          { sides: 6, steps: 48 },
        )
  }).name = 'coils'
  limb(root, 0, 0.75, 0, (c) => {
    const p = c.as(MAT.cloth, 0.2, 0, 0.3)
    p.soft('#ffb0c4', 0, 0.2, 0, 3.4, 0.34, 3, 0.14)
    // Quilting: a pillow for each square, and a button where four meet.
    const [w, d] = [3.3 / 6, 2.9 / 5]
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 5; k++)
        p.ball(
          i % 2 ? '#fff4ea' : '#ff8fae',
          (i - 2.5) * w,
          0.29,
          (k - 2) * d,
          w * 0.72,
          0.15,
          d * 0.72,
        )
    for (let i = 1; i < 6; i++)
      for (let k = 1; k < 5; k++)
        c.as(MAT.plain, 0.8).ball(
          '#e2304f',
          (i - 3) * w,
          0.37,
          (k - 2.5) * d,
          0.05,
          0.035,
          0.05,
        )
    p.skin('#e2304f', [
      [-1.7, 0.2, -1.52, 0.03],
      [1.7, 0.2, -1.52, 0.03],
    ])
  }).name = 'top'
  return root
}

/** Joint: ball. Marbled, with three holes for a hand as big as a door. */
export function bowling() {
  const root = limb(null, 0, 0, 0)
  limb(root, 0, 1.7, 0, (c) => {
    lacquer(c, 0.3).ball(
      (x, y, z) => {
        const swirl =
          Math.sin(x * 5 + Math.sin(y * 6 + z * 3) * 1.7) *
          Math.cos(z * 4.4 - Math.sin(x * 5) * 1.3)
        const vein = Math.max(0, 1 - Math.abs(swirl) / 0.2) ** 1.6 * 0.85
        const base = mix('#1d1470', '#c4288a', 0.5 + swirl * 0.5)
        return mix(base, '#ffe9f6', vein)
      },
      0,
      0,
      0,
      1.7,
      1.7,
      1.7,
      undefined,
      2.2,
    )
    for (const [x, z] of [
      [-0.3, 0.2],
      [0.3, 0.2],
      [0, -0.36],
    ]) {
      const n = Math.sqrt(1.7 ** 2 - x * x - z * z)
      c.as(MAT.rubber, 0).ball('#07060f', x, n, z, 0.19, 0.05, 0.19)
      lacquer(c).hoop('#ffd23c', x, n + 0.01, z, 0.2, 0.025, {
        x: z / 1.7,
        z: -x / 1.7,
      })
    }
  }).name = 'ball'
  return root
}

/** Joint: disc. For shuffleboard, as wide as a kart. */
export function disc(nth = 0) {
  const tone = nth % 2 ? '#20253a' : '#e2304f'
  const root = limb(null, 0, 0, 0)
  limb(root, 0, 0, 0, (c) => {
    lacquer(c, 0).lathe([tone, tone, tone, '#fff4dc', tone, tone], 0, 0, 0, [
      [0.92, 0.02],
      [1, 0.08],
      [1, 0.3],
      [0.94, 0.38],
      [0.72, 0.38],
      [0.66, 0.31],
      [0, 0.31],
    ])
    lacquer(c, 0).lathe('#fff4dc', 0, 0.3, 0, [
      [0.4, 0],
      [0.4, 0.05],
      [0.26, 0.05],
      [0.26, 0],
    ])
  }).name = 'disc'
  return root
}

export type Prop = (far: boolean) => T.Object3D
