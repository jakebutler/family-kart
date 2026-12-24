import * as T from 'three'
import { partDetail } from '../geometry'
import {
  type Clay,
  type Dye,
  type Hue,
  limb,
  mix,
  type Rib,
  ribAt,
  rise,
  split,
  type Triple,
} from './clay'
import { MAT } from './mats'
import { bolt, chrome, label, line, paint, rubber, steel } from './parts'

/** How high a glider's middle is above the road: clear of tall ears. */
export const GLIDER_Y = 2.42
const TAU = Math.PI * 2
const wave = Math.sin

/** One station of a wing: how far out, how high, its edges and thickness. */
type Spar = [x: number, y: number, lead: number, trail: number, thick: number]
/** `out` runs to the tip, `back` from the leading edge to the trailing one. */
type Skin = (out: number, top: boolean, back: number) => Hue | Dye

const canvas = (c: Clay, gloss = 0.35) => c.as(MAT.cloth, gloss, 0, 0.7)
const ribsOf = (spars: readonly Spar[]) =>
  spars.map(([x, y, lead, trail, thick]): Rib => [
    x,
    y,
    (lead + trail) / 2,
    (trail - lead) / 2,
    thick,
  ])

/** A place on a wing: how far out, and how far back from 0 to 1. */
function onWing(spars: readonly Spar[], u: number, back: number, lift = 0) {
  const [x, y, z, w, d = 0] = ribAt(ribsOf(spars), u)
  const k = back * 2 - 1
  const h = Math.sqrt(Math.max(0, 1 - k * k)) * d
  return [x, y + Math.sign(lift) * h + lift, z + k * w] as Triple
}

type Cut = {
  steps?: number
  cup?: number
  /** Where battens lie under the cloth, from 0 at the root to 1. */
  battens?: readonly number[]
  batten?: string
  /** The tube along the leading edge. */
  tube?: string
  thick?: number
}

/** The right wing of cloth over a frame of tubes, from its root to its tip. */
function wing(c: Clay, tone: Skin, spars: readonly Spar[], o: Cut = {}) {
  const { battens = [], steps = 16, cup = 0 } = o
  c.skin(
    (u, a) => tone(u, wave(a) > -0.05, 0.5 - Math.cos(a) * 0.5),
    ribsOf(spars),
    { across: [0, 0, 1], steps, sides: 20, cup },
  )
  const level = partDetail()
  if (o.tube)
    steel(c, 0.6).skin(
      o.tube,
      Array.from({ length: 9 }, (_, i): Rib => {
        const u = (i / 8) * 0.985
        return [...onWing(spars, u, 0), (o.thick ?? 0.035) * (1 - u * 0.5)]
      }),
      { steps: 14, sides: 10 },
    )
  if (level > 2) return
  for (const u of battens)
    for (const side of level > 1 ? [-1] : [-1, 1])
      line(
        side < 0 && o.batten ? paint(c, 0.2) : rubber(c),
        (k) => onWing(spars, u, 0.02 + k * 0.94, side * 0.004),
        side < 0 ? 0.016 : 0.007,
        side < 0 ? (o.batten ?? '#3a2a30') : '#2a2030',
        8,
      )
}

/** Struts from the kart's sides to the wing, and wires that brace them. */
function struts(c: Clay, tone: string, x: number, y: number, z: number) {
  c.both((p) => {
    const foot: Triple = [0.42, 0.85 - GLIDER_Y, 0.1]
    const top: Triple = [x, y, z]
    steel(p, 0.6).rod(tone, foot, top, 0.036, 0.03, 12)
    const at = (k: number) => foot.map((v, i) => v + (top[i] - v) * k) as Triple
    rubber(p).rod('#1b1f2e', at(0.02), at(0.14), 0.044, 0.044, 12)
    chrome(p).rod('#dfe5ee', at(0.9), at(0.97), 0.044, 0.044, 12)
    bolt(p, at(0.94), [0, 0, 1], 0.05)
    if (partDetail() > 2) return
    for (const dz of [-0.45, 0.5])
      steel(p, 0.8).rod('#c9d0dc', at(0.1), [x * 1.7, y + 0.05, z + dz], 0.007)
  })
}

const DRAW: ((c: Clay) => void)[] = [
  // Blaze: a kite like a comet, with flames that lick back from its nose.
  (c) => {
    const spars: Spar[] = [
      [0, 0.12, -1.18, 0.84, 0.1],
      [0.6, 0.2, -0.86, 0.88, 0.09],
      [1.15, 0.28, -0.5, 0.94, 0.07],
      [2, 0.44, 0.12, 1.04, 0.045],
      [2.5, 0.55, 0.56, 1.1, 0.02],
      [2.64, 0.58, 0.8, 1.1, 0.006],
    ]
    c.both((p) =>
      wing(
        canvas(p),
        (u, top, back) => {
          const lick = 0.42 + 0.16 * wave(u * 16) + 0.07 * wave(u * 41 + 1)
          if (u > 0.76) return '#fff1da'
          if (!top) return split('#ff9a70', '#ffd0a6', (back - lick) * 9)
          return back < lick - 0.16
            ? split('#ffe27a', '#ffb02e', (back - lick + 0.3) * 12)
            : split('#ffb02e', '#e8321c', (back - lick) * 14)
        },
        spars,
        {
          steps: 34,
          battens: [0.2, 0.42, 0.62, 0.8],
          batten: '#7b2a1c',
          tube: '#ffd36a',
        },
      ),
    )
    paint(c, 0.5).skin(
      ['#d8262c', '#ffb02e', '#ffe27a'],
      [
        [0, 0.12, -1.3, 0, 0],
        [0, 0.12, -1.16, 0.08, 0.07],
        [0, 0.13, -0.8, 0.12, 0.11],
        [0, 0.15, 0.4, 0.09, 0.09],
        [0, 0.18, 0.9, 0.03, 0.03],
      ],
      { steps: 14, sides: 16 },
    )
    // The brush of a fox.
    c.as(MAT.fur, 0.3, 0.05).skin(
      (u) => split('#ff7a2e', '#fff5e6', (u - 0.64) * 12),
      [
        [0, 0.17, 0.72, 0.06],
        [0, 0.24, 1.0, 0.17],
        [0, 0.33, 1.42, 0.22],
        [0, 0.42, 1.82, 0.13],
        [0, 0.47, 2.08, 0],
      ],
      { steps: 14, sides: 18 },
    )
    struts(c, '#3a2a30', 0.8, 0.16, -0.1)
  },
  // Skye: a racing sailplane with upturned tips.
  (c) => {
    const spars: Spar[] = [
      [0, 0.1, -0.52, 0.45, 0.1],
      [1.5, 0.2, -0.38, 0.4, 0.07],
      [2.4, 0.32, -0.2, 0.36, 0.045],
      [2.66, 0.5, -0.06, 0.4, 0.03],
      [2.74, 0.88, 0.14, 0.5, 0.012],
    ]
    c.both((p) => {
      wing(
        paint(p, 0.5),
        (u, top, back) =>
          u > 0.74
            ? split('#fbfeff', '#1f74f2', (u - 0.76) * 40)
            : top
              ? split(
                  '#f4fbff',
                  '#1f74f2',
                  (0.07 - Math.abs(back - 0.34 - u * 0.2)) * 40,
                )
              : '#a9def8',
        spars,
        { steps: 26 },
      )
      // Flaps with hinges, and a lamp at the tip.
      for (const back of [0.78])
        line(
          rubber(p),
          (k) => onWing(spars, 0.12 + k * 0.5, back, 0.003),
          0.005,
        )
      for (const u of [0.12, 0.37, 0.62])
        line(rubber(p), (k) => onWing(spars, u, 0.78 + k * 0.2, 0.003), 0.005)
      p.as(MAT.glow, 0.4).ball('#ff5a4a', 2.745, 0.88, 0.3, 0.03, 0.03, 0.05)
      wing(
        paint(p, 0.5),
        (u) => split('#1f74f2', '#fbfeff', (u - 0.7) * 30),
        [
          [0, 0.26, 1.15, 1.6, 0.04],
          [0.72, 0.31, 1.27, 1.62, 0.026],
          [0.82, 0.32, 1.38, 1.6, 0.01],
        ],
        { steps: 10 },
      )
    })
    const p = paint(c, 0.5)
    p.skin(
      (_u, a) => split('#1f74f2', '#fbfeff', wave(a) * 9 + 1),
      [
        [0, 0.1, -1.04, 0, 0],
        [0, 0.1, -0.98, 0.09, 0.07],
        [0, 0.12, -0.6, 0.19, 0.16],
        [0, 0.14, 0.1, 0.16, 0.14],
        [0, 0.2, 0.9, 0.07, 0.07],
        [0, 0.25, 1.6, 0.045, 0.045],
        [0, 0.26, 1.7, 0, 0],
      ],
      { steps: 18, sides: 20 },
    )
    c.as(MAT.glass, 1, 0, 0.15).ball('#7fd0ec', 0, 0.21, -0.55, 0.12, 0.1, 0.3)
    p.skin(
      (u) => split('#fbfeff', '#1f74f2', (u - 0.5) * 20),
      [
        [0, 0.26, 1.4, 0.24, 0.028],
        [0, 0.66, 1.62, 0.17, 0.02],
        [0, 0.74, 1.68, 0.06, 0.008],
      ],
      { across: [0, 0, 1], steps: 8, sides: 14 },
    )
    struts(c, '#2a4a70', 0.8, 0.13, 0)
  },
  // Bruno: a barnstormer's double wing, held apart with struts and wire.
  (c) => {
    const at = (y: number): Spar[] => [
      [0, y, -0.62, 0.5, 0.075],
      [1.35, y + 0.05, -0.58, 0.47, 0.068],
      [1.85, y + 0.08, -0.46, 0.38, 0.045],
      [2.06, y + 0.1, -0.22, 0.2, 0.012],
    ]
    for (const y of [0.64, 0])
      c.both((p) => {
        wing(
          canvas(p, 0.4),
          (u, top) =>
            u > 0.46 && u < 0.64
              ? '#d9480f'
              : u > 0.43 && u < 0.67
                ? '#fff4d8'
                : top
                  ? '#ffbf1f'
                  : '#f0a51c',
          at(y),
          {
            steps: 24,
            battens: [0.12, 0.26, 0.4, 0.7, 0.84],
            batten: '#a5641f',
            tube: '#7b4a2b',
            thick: 0.03,
          },
        )
      })
    c.both((p) => {
      const wood = p.as(MAT.wood, 0.7)
      for (const x of [0.62, 1.42])
        for (const z of [-0.36, 0.26])
          wood.skin(
            '#8a5530',
            [
              [x, 0.05, z, 0.022, 0.045],
              [x, 0.36, z, 0.028, 0.06],
              [x, 0.68, z, 0.022, 0.045],
            ],
            { across: [1, 0, 0], sides: 10 },
          )
      // Wires that cross between them.
      for (const z of [-0.36, 0.26])
        for (const [a, b] of [
          [0.05, 0.68],
          [0.68, 0.05],
        ])
          steel(p, 0.8).rod('#d5dbe6', [0.62, a, z], [1.42, b, z], 0.007)
      // A star in a ring on each upper wing, seen from behind and above.
      paint(p, 0.3)
        .at(1.5, 0.775, -0.06, { z: 0.05 })
        .lathe(['#fff4d8', '#1f4f9c', '#1f4f9c'], 0, 0, 0, [
          [0.27, 0],
          [0.24, 0.006],
          [0, 0.008],
        ])
    })
    struts(c, '#6a4030', 0.42, -0.02, 0)
  },
  // Moss: the wings of a grown dragon, skin that sags between long fingers.
  (c) => {
    c.both((p) => {
      const hide = p.as(MAT.scale, 0.4)
      const wrist: Triple = [1.12, 0.52, -0.82]
      const ends: Triple[] = [
        [0.02, 0.1, 0.72],
        [0.72, 0.36, 0.86],
        [1.38, 0.44, 0.96],
        [2.02, 0.4, 0.8],
        [2.62, 0.26, 0.34],
      ]
      const root: Triple = [0.02, 0.14, -0.75]
      const from = (i: number): Triple => (i ? wrist : root)
      for (let i = 0; i + 1 < ends.length; i++) {
        const [a0, a1, b0, b1] = [from(i), ends[i], wrist, ends[i + 1]]
        // Each web hangs between two fingers, with a scoop out of its edge.
        p.as(MAT.skin, 0.4, 0, 0.8).skin(
          (u, a) =>
            mix(
              wave(a) > 0 ? '#19a878' : '#63d8a8',
              '#d8ff8a',
              rise(0.35, 1.05, u) * 0.85,
            ),
          Array.from({ length: 9 }, (_, k): Rib => {
            const u = 0.02 + (k / 8) * 0.98
            const mid = (q: Triple, r: Triple, o: number) =>
              q[o] + (r[o] - q[o]) * u
            const l = [0, 1, 2].map((o) => mid(a0, a1, o))
            const r = [0, 1, 2].map((o) => mid(b0, b1, o))
            const scoop = rise(0.55, 1, u) * 0.16
            return [
              (l[0] + r[0]) / 2,
              (l[1] + r[1]) / 2 + 0.1 * wave(u * Math.PI * 0.8),
              (l[2] + r[2]) / 2 - scoop,
              Math.hypot(r[0] - l[0], r[1] - l[1], r[2] - l[2]) / 2,
              0.014,
            ]
          }),
          {
            across: [
              b1[0] - a1[0] + 0.3,
              (b1[1] - a1[1]) * 0.5,
              (b1[2] - a1[2]) * 0.6,
            ],
            steps: 12,
            sides: 14,
            cup: 0.35,
          },
        )
      }
      const bone = (a: Triple, b: Triple, r0: number, r1: number, up = 0.07) =>
        hide.skin(
          (u) => mix('#0f7d58', '#c8f542', u * 0.8),
          [0, 0.3, 0.65, 1].map((u): Rib => [
            a[0] + (b[0] - a[0]) * u,
            a[1] + (b[1] - a[1]) * u + up * wave(u * Math.PI),
            a[2] + (b[2] - a[2]) * u,
            r0 + (r1 - r0) * u,
          ]),
          { steps: 10, sides: 14 },
        )
      bone(root, wrist, 0.1, 0.075, 0.04)
      ends.slice(1).forEach((e, i) => bone(wrist, e, 0.052 - i * 0.004, 0.012))
      hide.ball('#0f7d58', ...wrist, 0.095)
      p.as(MAT.skin, 0.8).skin(
        ['#c8b070', '#fff3c8'],
        [
          [1.12, 0.57, -0.86, 0.05],
          [1.13, 0.72, -0.98, 0.04],
          [1.15, 0.84, -1.02, 0.018],
          [1.17, 0.9, -1.0, 0],
        ],
        { steps: 8, sides: 12 },
      )
    })
    c.as(MAT.scale, 0.4).skin(
      '#0f7d58',
      [
        [0, 0.12, -0.9, 0.05, 0.05],
        [0, 0.14, -0.5, 0.12, 0.11],
        [0, 0.12, 0.3, 0.1, 0.09],
        [0, 0.1, 0.86, 0, 0],
      ],
      { steps: 10, sides: 14 },
    )
    struts(c, '#12805e', 0.5, 0.2, -0.3)
  },
  // Otto: the biggest flying disc in the park, chewed at one edge.
  (c) => {
    const p = c.at(0, 0, 0.1, { x: 0.05 })
    p.as(MAT.plain, 0.75).lathe(
      [
        '#a81824',
        '#d8262c',
        '#ff3b44',
        '#ff3b44',
        '#ff3b44',
        '#fff6ea',
        '#ff3b44',
        '#ff3b44',
        '#fff6ea',
        '#e8262f',
        '#e8262f',
      ],
      0,
      0,
      0,
      [
        [1.46, -0.14],
        [1.55, -0.12],
        [1.6, -0.02],
        [1.55, 0.1],
        [1.42, 0.18],
        [1.36, 0.2],
        [1.2, 0.22],
        [0.86, 0.25],
        [0.8, 0.255],
        [0.56, 0.27],
        [0, 0.29],
      ],
      undefined,
      44,
    )
    // Grooves that hold it in the air, and its hollow underside.
    for (const r of [1.28, 1.2, 1.12, 1.04, 0.96])
      p.as(MAT.plain, 0.6).hoop(
        '#d8262c',
        0,
        0.222 + (1.28 - r) * 0.08,
        0,
        r,
        0.012,
      )
    p.as(MAT.plain, 0.5).lathe(
      ['#ff8a86', '#ff9d98', '#a81824'],
      0,
      0,
      0,
      [
        [0, 0.14],
        [1.2, 0.12],
        [1.42, 0.04],
        [1.46, -0.14],
      ],
      undefined,
      44,
    )
    // A paw on top.
    const q = p.at(0, 0.292, 0).as(MAT.plain, 0.6)
    q.ball('#7b1420', 0, 0, 0.1, 0.2, 0.014, 0.16)
    for (const [x, z] of [
      [-0.24, -0.08],
      [-0.09, -0.2],
      [0.09, -0.2],
      [0.24, -0.08],
    ])
      q.ball('#7b1420', x, 0, z, 0.075, 0.013, 0.095)
    // Tooth marks.
    if (partDetail() < 3)
      for (let i = 0; i < 5; i++) {
        const a = 2.5 + i * 0.075
        p.as(MAT.rubber, 0).ball(
          '#6d0f18',
          wave(a) * 1.5,
          0.135,
          Math.cos(a) * 1.5,
          0.026,
          0.02,
          0.026,
        )
      }
    struts(c, '#8a5a33', 0.8, 0.1, 0.1)
  },
  // Clementine: half a slice of orange on either side, juicy and lit through.
  (c) => {
    const n = 5
    const R = 1.8
    const at = (k: number, r: number, up = 0): Triple => {
      const a = -0.2 + (k / n) * Math.PI
      return [
        0.12 + wave(a * 0.94) * r,
        0.1 + 0.18 * (r / R) + up,
        -0.05 - Math.cos(a * 0.94) * r * 0.62,
      ]
    }
    c.both((p) => {
      p.as(MAT.skin, 0.2, 0, 0.3).skin(
        '#fff1d2',
        [
          [0, 0.08, -0.05, 1.1, 0.03],
          [0.5, 0.13, -0.05, 1.08, 0.03],
          [1.0, 0.18, -0.05, 0.95, 0.03],
          [1.5, 0.24, -0.05, 0.7, 0.03],
          [1.78, 0.27, -0.05, 0.4, 0.03],
          [1.9, 0.28, -0.05, 0.1, 0.02],
        ],
        { across: [0, 0, 1], steps: 14, sides: 18 },
      )
      p.as(MAT.skin, 0.55, 0, 0.9).skin(
        ['#ff8a12', '#ff9a22', '#ff8a12'],
        Array.from({ length: 21 }, (_, i): Rib => {
          const [x, y, z] = at((i / 20) * n, R + 0.03)
          const thin = Math.min(1, 0.25 + Math.min(i, 20 - i) * 0.5)
          return [x, y, z, 0.085 * thin, 0.09 * thin]
        }),
        { steps: 26, sides: 14, across: [0, 1, 0] },
      )
      for (let k = 0; k < n; k++) {
        const [a, b, d] = [
          at(k + 0.07, R * 0.93),
          at(k + 0.93, R * 0.93),
          at(k + 0.5, R * 0.13),
        ]
        const rib = (u: number, thick: number): Rib => {
          const lo = [0, 1, 2].map((i) => d[i] + (a[i] - d[i]) * u)
          const hi = [0, 1, 2].map((i) => d[i] + (b[i] - d[i]) * u)
          return [
            (lo[0] + hi[0]) / 2,
            (lo[1] + hi[1]) / 2,
            (lo[2] + hi[2]) / 2,
            Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2,
            thick,
          ]
        }
        const across: Triple = [b[0] - a[0], 0, b[2] - a[2]]
        const mid = at(k + 0.5, R * 0.965)
        p.as(MAT.skin, 0.95, 0, 0.7).skin(
          (u) => mix(k % 2 ? '#ff9a1f' : '#ffa52e', '#ffc05a', u),
          [
            rib(0.02, 0.03),
            rib(0.3, 0.065),
            rib(0.65, 0.075),
            rib(0.9, 0.065),
            [mid[0], mid[1], mid[2], rib(1, 0)[3] * 0.62, 0.035],
          ],
          { across, steps: 10, sides: 14 },
        )
      }
    })
    struts(c, '#8a5a33', 0.7, 0.12, 0)
  },
  // Mochi: two folding fans of paper on bamboo.
  (c) => {
    c.both((p) => {
      const n = 9
      for (let i = 0; i < n; i++) {
        const a = -0.98 + (i / (n - 1)) * 1.96
        const q = p.at(0.1, 0.08, 0.1, { y: -a, z: 0.12 })
        q.as(MAT.cloth, 0.25, 0, 0).skin(
          (u) =>
            u > 0.9
              ? '#ffc62a'
              : u > 0.52 && u < 0.6
                ? '#fff4e2'
                : i % 2
                  ? '#c4263c'
                  : '#ec5475',
          [
            [0.62, 0, 0, 0.09, 0.012],
            [1.3, 0, 0, 0.18, 0.014],
            [2.0, 0.05, 0, 0.27, 0.014],
            [2.34, 0.08, 0, 0.31, 0.012],
          ],
          {
            across: [0, i % 2 ? 0.18 : -0.18, 1],
            steps: 22,
            sides: 8,
            open: true,
            square: 6,
          },
        )
        q.as(MAT.wood, 0.7).skin(
          ['#f0cf8a', '#d9a552'],
          [
            [0, -0.012, 0, 0.03, 0.014],
            [0.7, -0.02, 0, 0.036, 0.012],
            [2.3, 0.05, 0, 0.02, 0.01],
          ],
          { across: [0, 0, 1], steps: 6, sides: 8, square: 5 },
        )
        // Round flowers of white paper, one to each other fold.
        if (i % 3 === 1 && partDetail() < 3) {
          const f = q.at(1.75, 0.062, 0, { z: 0.06 }).as(MAT.cloth, 0.1)
          for (let k = 0; k < 5; k++) {
            const t = (k / 5) * TAU
            f.ball(
              '#fff8ec',
              wave(t) * 0.075,
              0,
              Math.cos(t) * 0.075,
              0.058,
              0.012,
              0.058,
            )
          }
          f.ball('#ffc62a', 0, 0.006, 0, 0.035, 0.014, 0.035)
        }
      }
      // The rivet, and a tassel that hangs from it.
      steel(p, 0.8).disc('#ffc62a', 0.1, 0.09, 0.1, 0.11, 0.12, 'y', 0.02)
      p.as(MAT.cloth, 0.3).rod(
        '#c4263c',
        [0.1, 0, 0.16],
        [0.1, -0.2, 0.3],
        0.01,
      )
      p.as(MAT.cloth, 0.3).skin(
        ['#c4263c', '#ec5475'],
        [
          [0.1, -0.18, 0.29, 0.03],
          [0.1, -0.26, 0.34, 0.045],
          [0.1, -0.46, 0.46, 0.05],
        ],
        { sides: 12 },
      )
    })
    struts(c, '#7a1d33', 0.5, 0.1, 0.1)
  },
  // Jojo: a pair of long boards, waxed and with their fins on.
  (c) => {
    c.both((p) => {
      const q = p.at(0.08, 0.08, 0, { z: 0.16 })
      const board: Rib[] = [
        [-0.06, 0, 0, 0, 0],
        [0, 0, 0, 0.24, 0.035],
        [0.5, 0, 0, 0.43, 0.055],
        [1.3, 0.02, 0, 0.45, 0.058],
        [2.0, 0.07, 0, 0.3, 0.045],
        [2.36, 0.13, 0, 0.12, 0.028],
        [2.46, 0.155, 0, 0, 0],
      ]
      paint(q, 0).skin(
        (u, a) => {
          const across = Math.abs(Math.cos(a))
          if (across > 0.965) return '#fffaf2'
          if (wave(a) < 0) return '#fffaf2'
          if (across < 0.022) return '#7b4a2b'
          const band = Math.abs(u - 0.5 - 0.09 * across * across)
          return band < 0.05
            ? '#ff5fa2'
            : band < 0.075
              ? '#fffaf2'
              : band < 0.105
                ? '#ffd23c'
                : mix('#2bbdb8', '#7fe6dc', u)
        },
        board,
        { across: [0, 0, 1], steps: 34, sides: 40 },
      )
      // A flower in paint, and three fins under the tail.
      const f = q.at(0.52, 0.058, 0).as(MAT.paint, 0.9)
      for (let k = 0; k < 5; k++) {
        const t = (k / 5) * TAU
        f.ball(
          '#ff5fa2',
          wave(t) * 0.11,
          0,
          Math.cos(t) * 0.11,
          0.085,
          0.01,
          0.085,
        )
      }
      f.ball('#ffd23c', 0, 0.004, 0, 0.06, 0.012, 0.06)
      for (const [x, z, k] of [
        [0.2, 0, 1],
        [0.36, 0.2, 0.7],
        [0.36, -0.2, 0.7],
      ])
        q.as(MAT.plain, 0.8).skin(
          '#ff5fa2',
          [
            [x, -0.04, z, 0.13 * k, 0.014],
            [x - 0.05, -0.17 * k, z, 0.085 * k, 0.011],
            [x - 0.13 * k, -0.29 * k, z, 0.012, 0.005],
          ],
          { across: [1, 0, 0], steps: 8, sides: 10 },
        )
      // Straps that hold it to the kart.
      canvas(q).skin(
        '#ff5fa2',
        [
          [0.8, -0.05, -0.48, 0.05, 0.012],
          [0.8, 0.07, -0.42, 0.05, 0.012],
          [0.8, 0.075, 0.42, 0.05, 0.012],
          [0.8, -0.05, 0.48, 0.05, 0.012],
        ],
        { across: [1, 0, 0], steps: 12, sides: 8 },
      )
      q.as(MAT.rubber, 0).rod(
        '#1b1f2e',
        [0.12, 0.05, 0.12],
        [-0.02, -0.3, 0.6],
        0.012,
      )
    })
    struts(c, '#ffffff', 0.6, 0.12, 0)
  },
  // Gil: the rest of the plane, with an engine on each side.
  (c) => {
    const spars: Spar[] = [
      [0, 0.1, -0.7, 0.55, 0.1],
      [1.6, 0.2, -0.6, 0.45, 0.08],
      [2.25, 0.25, -0.46, 0.34, 0.05],
      [2.5, 0.27, -0.2, 0.14, 0.012],
    ]
    c.both((p, side) => {
      wing(
        canvas(p, 0.5),
        (u, top, back) =>
          u > 0.8
            ? '#ff5a3c'
            : u > 0.77
              ? '#ffffff'
              : top
                ? split('#fbfdff', '#dbe9f6', (back - 0.76) * 60)
                : '#bfe4f8',
        spars,
        {
          steps: 26,
          battens: [0.14, 0.28, 0.42, 0.56, 0.7],
          batten: '#7f9ab4',
        },
      )
      line(rubber(p), (k) => onWing(spars, 0.45 + k * 0.42, 0.76, 0.003), 0.006)
      const e = p.at(1.15, 0.12, -0.74)
      paint(e, 0.3).lathe(
        ['#ffc53a', '#ffc53a', '#35a5e6', '#35a5e6', '#35a5e6'],
        0,
        0,
        0,
        [
          [0.13, -0.24],
          [0.2, -0.22],
          [0.215, -0.1],
          [0.2, 0.16],
          [0.12, 0.42],
          [0, 0.6],
        ],
        { x: Math.PI / 2 },
        26,
      )
      steel(e, 0.5).disc('#3a4152', 0, 0, -0.2, 0.17, 0.04, 'z')
      const n = partDetail() > 3 ? 0 : 7
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU
        steel(e, 0.6).rod(
          '#aab3c4',
          [wave(a) * 0.04, Math.cos(a) * 0.04, -0.23],
          [wave(a) * 0.15, Math.cos(a) * 0.15, -0.23],
          0.026,
        )
      }
      paint(e, 0.3).lathe(
        '#ff5a3c',
        0,
        0,
        -0.24,
        [
          [0.06, 0],
          [0.055, 0.05],
          [0, 0.11],
        ],
        { x: -Math.PI / 2 },
      )
      // Blades too quick to see but for a shimmer, and one that is still.
      for (const k of [0, 1, 2])
        e.at(0, 0, -0.27, { z: (k / 3) * TAU + 0.5 })
          .at(0, 0, 0, { y: 0.4 })
          .as(MAT.wood, 0.85)
          .skin(
            (u) => split('#8a5630', '#ffc53a', (u - 0.82) * 30),
            [
              [0, 0.04, 0, 0.03, 0.02],
              [0, 0.18, 0, 0.055, 0.014],
              [0, 0.32, 0, 0.045, 0.01],
              [0, 0.38, 0, 0.012, 0.004],
            ],
            { steps: 7, sides: 10 },
          )
      // Roundels.
      paint(p, 0.3)
        .at(1.66, 0.285, -0.12, { z: 0.06 })
        .lathe(
          ['#35a5e6', '#fbfdff', '#fbfdff', '#ff5a3c', '#ff5a3c'],
          0,
          0,
          0,
          [
            [0.29, 0],
            [0.27, 0.01],
            [0.19, 0.012],
            [0.185, 0.013],
            [0.1, 0.014],
            [0, 0.014],
          ],
          undefined,
          30,
        )
      p.as(MAT.glow, 0.4).ball(
        side > 0 ? '#38e06a' : '#ff3b30',
        2.49,
        0.275,
        -0.08,
        0.035,
        0.03,
        0.06,
      )
    })
    struts(c, '#59637d', 0.95, 0.14, 0)
  },
  // Sage: a striped canopy, puffed up with air, on a fan of strings.
  (c) => {
    const cells = 7
    c.both((p) => {
      for (let i = 0; i < cells; i++) {
        // Each cell is a plump tube of cloth from front to back.
        const at = (k: number): Triple => {
          const a = (k / cells) * 1.22
          return [
            2.05 * wave(a) * 1.06,
            0.8 - 1.55 * (1 - Math.cos(a)) * 0.95,
            0.05 + k * 0.012,
          ]
        }
        const [a, b] = [at(i), at(i + 1)]
        const long = 0.62 - 0.03 * i
        const wide = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 0.012
        const across: Triple = [b[0] - a[0], b[1] - a[1], 0]
        const [x, y, z] = [0, 1, 2].map((k) => (a[k] + b[k]) / 2)
        canvas(p, 0.45).skin(
          (u, t) => {
            const lip = u < 0.1
            const tone = i % 2 ? '#ffffff' : '#7a35f0'
            return lip
              ? '#2a1a50'
              : wave(t) < 0
                ? mix(tone, '#4a2a90', 0.3)
                : tone
          },
          [
            [x, y - 0.02, z - long * 1.02, wide * 0.94, 0.07],
            [x, y + 0.03, z - long * 0.96, wide, 0.115],
            [x, y + 0.07, z - long * 0.5, wide, 0.135],
            [x, y + 0.04, z + long * 0.3, wide, 0.09],
            [x, y - 0.03, z + long, wide * 0.97, 0.012],
          ],
          { across, steps: 12, sides: 16, square: 2.3 },
        )
        // Strings run from every other seam to the kart.
        if (i % 2 === 0 || partDetail() < 1)
          for (const k of [-0.75, 0.1, 0.8])
            c.as(MAT.cloth, 0.1).both((q) =>
              q.rod(
                '#20253a',
                [0.42, 0.85 - GLIDER_Y, 0.1],
                [b[0], b[1] - 0.05, z + long * k],
                0.007,
                0.007,
                5,
              ),
            )
      }
    })
    if (partDetail() < 3)
      label(
        c.at(0, 0.9, 0.3, { x: -1.35 }).as(MAT.cloth, 0.2),
        'no9',
        0,
        0,
        0.02,
        0.4,
        0.4,
      )
    c.both((p) => rubber(p).ball('#1b1f2e', 0.42, 0.85 - GLIDER_Y, 0.1, 0.05))
  },
]

export function glider(driver: number) {
  const g = limb(null, 0, GLIDER_Y, 0.15, DRAW[driver])
  g.visible = false
  return g
}

const METAL = [
  '#e8b04a',
  '#d8e8f0',
  '#c98d52',
  '#c8f542',
  '#c98d52',
  '#e8b04a',
  '#e8b04a',
  '#ff9cc6',
  '#d8e8f0',
  '#d8e8f0',
]

/** Three twisted blades behind the kart, for deep water. */
export function screw(driver: number) {
  const metal = METAL[driver]
  const g = limb(null, 0, 0.42, 1.24, (c) => {
    const p = steel(c, 0.85)
    for (let k = 0; k < 3; k++)
      p.at(0, 0, 0, { z: (k / 3) * TAU })
        .at(0, 0, 0, { y: 0.55 })
        .skin(
          metal,
          [
            [0, 0.05, 0, 0.06, 0.03],
            [0.02, 0.2, 0, 0.13, 0.026],
            [0.05, 0.38, 0, 0.19, 0.02],
            [0.05, 0.52, 0, 0.13, 0.012],
            [0.04, 0.59, 0, 0, 0],
          ],
          { steps: 9, sides: 14 },
        )
    p.lathe(
      [metal, metal, metal, '#2a3350', '#2a3350'],
      0,
      0,
      0.12,
      [
        [0, 0.22],
        [0.07, 0.16],
        [0.12, 0.02],
        [0.13, -0.1],
        [0.12, -0.28],
        [0, -0.3],
      ],
      { x: Math.PI / 2 },
      18,
    )
    // A ring round it keeps it from catching weeds.
    if (partDetail() < 3)
      p.hoop('#59637d', 0, 0, 0, 0.66, 0.035, { x: Math.PI / 2 }, TAU, 0.45)
  })
  g.visible = false
  return g
}
export type Glider = T.Group
