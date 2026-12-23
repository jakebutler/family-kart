import * as T from 'three'
import { type Clay, type Hue, limb, type Rib } from './clay'

/** How high a glider's middle is above the road: clear of tall ears. */
export const GLIDER_Y = 2.42

/** One station of a wing: how far out, how high, its edges and thickness. */
type Spar = [x: number, y: number, lead: number, trail: number, thick: number]
type Skin = (out: number, top: boolean, chord: number) => Hue

/** The right wing, from its root to its tip. */
function wing(c: Clay, paint: Skin, spars: Spar[], steps = 6, cup = 0) {
  c.crisp.skin(
    (u, a) => paint(u, Math.sin(a) < 0.1, Math.cos(a)),
    spars.map(([x, y, lead, trail, thick]): Rib => [
      x,
      y,
      (lead + trail) / 2,
      (trail - lead) / 2,
      thick,
    ]),
    { across: [0, 0, 1], steps, sides: 10, cup },
  )
}

/** Struts from the kart's sides to the wing. */
function struts(c: Clay, tone: string, x: number, y: number, z: number) {
  c.both((p) =>
    p.rod(tone, [0.42, 0.85 - GLIDER_Y, 0.1], [x, y, z], 0.035, 0.035, 5),
  )
}

const DRAW: ((c: Clay) => void)[] = [
  // Blaze: a swept kite with a white-tipped tail.
  (c) => {
    c.both((p) =>
      wing(
        p,
        (u, top) => (u > 0.74 ? '#fff5e6' : top ? '#ff5940' : '#ffb08a'),
        [
          [0, 0.1, -1.1, 0.8, 0.1],
          [1.15, 0.26, -0.5, 0.92, 0.07],
          [2, 0.42, 0.12, 1.02, 0.045],
          [2.6, 0.56, 0.66, 1.1, 0.01],
        ],
      ),
    )
    c.crisp.skin(
      (u) => (u > 0.6 ? '#fff5e6' : '#ff5940'),
      [
        [0, 0.14, 0.5, 0.1],
        [0, 0.24, 1.0, 0.2],
        [0, 0.34, 1.5, 0.22],
        [0, 0.44, 2.05, 0],
      ],
      { steps: 7 },
    )
    struts(c, '#3a2a30', 0.8, 0.14, -0.1)
  },
  // Skye: a sailplane with upturned tips.
  (c) => {
    c.both((p) => {
      wing(
        p,
        (u, top) => (u > 0.72 ? '#2f86ff' : top ? '#f4fbff' : '#9fdaf6'),
        [
          [0, 0.1, -0.5, 0.45, 0.1],
          [1.5, 0.2, -0.38, 0.4, 0.07],
          [2.45, 0.34, -0.18, 0.36, 0.045],
          [2.72, 0.86, 0.12, 0.5, 0.015],
        ],
        8,
      )
      wing(
        p,
        () => '#2f86ff',
        [
          [0, 0.24, 1.15, 1.6, 0.04],
          [0.78, 0.3, 1.3, 1.62, 0.02],
        ],
        2,
      )
    })
    c.rod('#cfe9f7', [0, 0.12, -0.6], [0, 0.24, 1.5], 0.14, 0.05, 8)
    struts(c, '#2a4a70', 0.8, 0.12, 0)
  },
  // Bruno: a barnstormer's double wing.
  (c) => {
    for (const y of [0.62, 0])
      c.both((p) =>
        wing(
          p,
          (u, top) =>
            u > 0.45 && u < 0.62 ? '#e2601c' : top ? '#ffc427' : '#e89a1c',
          [
            [0, y, -0.62, 0.5, 0.08],
            [1.35, y + 0.05, -0.56, 0.46, 0.07],
            [1.95, y + 0.09, -0.3, 0.32, 0.02],
          ],
          7,
        ),
      )
    c.both((p) => {
      for (const z of [-0.3, 0.22])
        p.rod('#6a4030', [1.3, 0.02, z], [1.3, 0.64, z], 0.04, 0.04, 6)
    })
    struts(c, '#6a4030', 0.42, 0, 0)
  },
  // Moss: a great dragon's wings, ribs between scoops of skin.
  (c) => {
    c.both((p) => {
      wing(
        p,
        (_u, top) => (top ? '#20c98d' : '#8df0c8'),
        [
          [0, 0.08, -0.75, 0.62, 0.07],
          [0.6, 0.34, -0.82, 0.22, 0.05],
          [1.15, 0.46, -0.72, 0.74, 0.045],
          [1.62, 0.42, -0.42, 0.26, 0.04],
          [2.3, 0.28, 0.02, 0.84, 0.01],
        ],
        9,
      )
      p.rod('#c8f542', [0, 0.16, -0.76], [1.2, 0.52, -0.72], 0.07, 0.06, 6)
      p.rod('#c8f542', [1.2, 0.52, -0.72], [2.32, 0.3, 0.02], 0.06, 0.02, 6)
      p.rod('#c8f542', [1.2, 0.5, -0.7], [1.15, 0.49, 0.74], 0.04, 0.015, 5)
      p.lathe(
        '#fff0b0',
        1.2,
        0.52,
        -0.72,
        [
          [0.07, 0],
          [0, 0.32],
        ],
        { x: -0.4 },
        7,
      )
    })
    struts(c, '#12805e', 0.6, 0.24, -0.1)
  },
  // Otto: the biggest flying disc in the park.
  (c) => {
    c.lathe(
      [
        '#c2202e',
        '#ff4a4f',
        '#ff4a4f',
        '#ffffff',
        '#e8323a',
        '#ffffff',
        '#e8323a',
      ],
      0,
      0,
      0.1,
      [
        [1.2, 0.06],
        [1.5, -0.12],
        [1.56, 0],
        [1.44, 0.16],
        [1.05, 0.22],
        [0.62, 0.25],
        [0.4, 0.26],
        [0, 0.27],
      ],
      { x: 0.05 },
      26,
    )
    c.lathe(
      '#ffb3b0',
      0,
      0,
      0.1,
      [
        [0, 0.1],
        [1.3, 0.02],
      ],
      { x: Math.PI + 0.05 },
      26,
    )
    struts(c, '#8a5a33', 0.8, 0.05, 0.1)
  },
  // Clementine: half a slice of orange on either side.
  (c) => {
    const slice = (p: Clay) => {
      const n = 5
      const R = 1.75
      const at = (k: number, r: number): [number, number, number] => {
        const a = -0.2 + (k / n) * Math.PI
        return [
          0.12 + Math.sin(a * 0.94) * r,
          0.1 + 0.16 * (r / R),
          -0.05 - Math.cos(a * 0.94) * r * 0.62,
        ]
      }
      p.skin(
        '#ff8a1c',
        Array.from({ length: 13 }, (_, i): Rib => {
          const [x, y, z] = at((i / 12) * n, R)
          return [x, y, z, 0.08, 0.08]
        }),
        { steps: 14, sides: 6, across: [0, 1, 0] },
      )
      for (let k = 0; k < n; k++) {
        const [a, b, d] = [
          at(k + 0.08, R * 0.92),
          at(k + 0.92, R * 0.92),
          at(k + 0.5, R * 0.14),
        ]
        const mid = at(k + 0.5, R * 0.97)
        const rib = (u: number): Rib => {
          const lo = [0, 1, 2].map((i) => d[i] + (a[i] - d[i]) * u)
          const hi = [0, 1, 2].map((i) => d[i] + (b[i] - d[i]) * u)
          return [
            (lo[0] + hi[0]) / 2,
            (lo[1] + hi[1]) / 2,
            (lo[2] + hi[2]) / 2,
            Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2,
            0.05,
          ]
        }
        const across: [number, number, number] = [b[0] - a[0], 0, b[2] - a[2]]
        p.skin(
          k % 2 ? '#ffa63a' : '#ffb452',
          [
            rib(0.02),
            rib(0.5),
            rib(0.88),
            [mid[0], mid[1], mid[2], rib(1)[3] * 0.6, 0.03],
          ],
          { across, steps: 4, sides: 8 },
        )
      }
    }
    c.both((p) => {
      p.skin(
        '#fff4dc',
        [
          [0, 0.08, -0.05, 1.1, 0.03],
          [0.9, 0.16, -0.05, 0.98, 0.03],
          [1.6, 0.24, -0.05, 0.6, 0.03],
          [1.84, 0.26, -0.05, 0.1, 0.02],
        ],
        { across: [0, 0, 1], steps: 7, sides: 8 },
      )
      slice(p)
    })
    struts(c, '#8a5a33', 0.7, 0.1, 0)
  },
  // Mochi: two folding fans.
  (c) => {
    c.both((p) => {
      const n = 7
      for (let i = 0; i < n; i++) {
        const a = -0.95 + (i / (n - 1)) * 1.9
        const q = p.at(0.1, 0.06, 0.1, { y: -a, z: 0.12 })
        q.crisp.skin(
          (u) =>
            u < 0.34
              ? '#ffcb2f'
              : u > 0.62 && u < 0.76
                ? '#ffffff'
                : i % 2
                  ? '#e23b63'
                  : '#f2587c',
          [
            [0, 0, 0, 0.03, 0.02],
            [0.72, 0, 0, 0.13, 0.03],
            [1.3, 0, 0, 0.24, 0.035],
            [2.1, 0, 0, 0.38, 0.03],
          ],
          {
            across: [0, i % 2 ? 0.16 : -0.16, 1],
            steps: 8,
            sides: 6,
            straight: true,
          },
        )
      }
      p.ball('#ffcb2f', 0.12, 0.08, 0.1, 0.12)
    })
    struts(c, '#7a1d33', 0.5, 0.1, 0.1)
  },
  // Jojo: a pair of long boards.
  (c) => {
    c.both((p) => {
      const q = p.at(0.08, 0.06, 0, { z: 0.16 })
      q.crisp.skin(
        (u, a) =>
          Math.sin(a) > 0.2
            ? '#ffffff'
            : u > 0.42 && u < 0.5
              ? '#ff5fa2'
              : u > 0.54 && u < 0.6
                ? '#ffd23c'
                : '#35c9c4',
        [
          [0, 0, 0, 0.34, 0.05],
          [0.5, 0, 0, 0.46, 0.06],
          [1.3, 0.02, 0, 0.44, 0.06],
          [2.0, 0.07, 0, 0.26, 0.045],
          [2.45, 0.15, 0, 0, 0],
        ],
        { across: [0, 0, 1], steps: 11, sides: 10 },
      )
      q.skin(
        ['#ff5fa2', '#ff5fa2'],
        [
          [0.42, 0.04, 0.2, 0.1, 0.02],
          [0.4, 0.3, 0.36, 0.04, 0.015],
        ],
        { across: [0, 0, 1], sides: 6 },
      )
    })
    struts(c, '#ffffff', 0.6, 0.12, 0)
  },
  // Gil: the rest of the plane.
  (c) => {
    c.both((p) => {
      wing(
        p,
        (u, top) => (u > 0.8 ? '#ff5a3c' : top ? '#ffffff' : '#bfe4f8'),
        [
          [0, 0.1, -0.7, 0.55, 0.1],
          [1.6, 0.2, -0.6, 0.45, 0.08],
          [2.2, 0.25, -0.44, 0.34, 0.05],
          [2.45, 0.27, -0.2, 0.16, 0.01],
        ],
        9,
      )
      p.lathe(
        ['#4fb8ee', '#4fb8ee', '#59637d'],
        1.15,
        0.1,
        -0.76,
        [
          [0, 0.4],
          [0.13, 0.3],
          [0.16, 0],
          [0, -0.05],
        ],
        { x: Math.PI / 2 },
        10,
      )
      p.soft('#ffcc45', 1.15, 0.1, -0.83, 0.62, 0.07, 0.03, 0.02, { z: 0.5 })
      p.disc('#4fb8ee', 1.6, 0.31, -0.08, 0.26, 0.02, 'y')
      p.ball('#ffcc45', 1.6, 0.32, -0.08, 0.12, 0.02, 0.12)
    })
    struts(c, '#59637d', 0.95, 0.14, 0)
  },
  // Sage: a striped canopy on strings.
  (c) => {
    c.both((p) => {
      wing(
        p,
        (u, top) =>
          Math.floor(u * 7) % 2 ? '#ffffff' : top ? '#8b4dff' : '#b58bff',
        [
          [0, 0.72, -0.5, 0.6, 0.1],
          [0.75, 0.66, -0.48, 0.58, 0.1],
          [1.45, 0.45, -0.4, 0.5, 0.08],
          [2, 0.1, -0.24, 0.36, 0.05],
          [2.25, -0.14, -0.06, 0.18, 0.02],
        ],
        14,
      )
      for (const [x, y, z] of [
        [0.75, 0.62, -0.4],
        [0.75, 0.62, 0.45],
        [1.5, 0.42, 0],
        [2.05, 0.05, 0.05],
      ])
        p.rod(
          '#20253a',
          [0.42, 0.85 - GLIDER_Y, 0.1],
          [x, y, z],
          0.014,
          0.014,
          4,
        )
    })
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
  '#d8e8f0',
  '#d8e8f0',
  '#d8e8f0',
]

/** Three twisted blades behind the kart, for deep water. */
export function screw(driver: number) {
  const metal = METAL[driver]
  const g = limb(null, 0, 0.42, 1.24, (c) => {
    for (let k = 0; k < 3; k++) {
      const p = c
        .at(0, 0, 0, { z: (k / 3) * Math.PI * 2 })
        .at(0, 0, 0, { y: 0.55 })
      p.skin(
        metal,
        [
          [0, 0.05, 0, 0.06, 0.03],
          [0, 0.3, 0, 0.17, 0.025],
          [0, 0.5, 0, 0.14, 0.02],
          [0, 0.58, 0, 0, 0],
        ],
        { steps: 4, sides: 6 },
      )
    }
    c.lathe(
      [metal, metal, '#2a3350'],
      0,
      0,
      0.12,
      [
        [0, 0.2],
        [0.12, 0.02],
        [0.13, -0.3],
        [0, -0.3],
      ],
      { x: Math.PI / 2 },
      9,
    )
  })
  g.visible = false
  return g
}
export type Glider = T.Group
