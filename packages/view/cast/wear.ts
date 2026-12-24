import type * as T from 'three'
import { partDetail } from '../geometry'
import { type Clay, limb, mix, type Rib, rise, type Triple } from './clay'
import { dark, type Figure, onSkull, streamer } from './figure'
import { MAT } from './mats'

/** What an outfit changes on an animal. */
export type Wear = {
  arms: { sleeve: string; cuff?: string; hand?: string }
  /**
   * The colour of the body: `u` goes from the seat to the neck, `x` from side
   * to side and `z` from the front (-1) to the back (1).
   */
  shirt: (u: number, x: number, z: number) => string | T.Color
  dress?: (f: Figure) => void
}

const wave = Math.sin

/** Something worn on the head, drawn for a skull of the usual size. */
function hat(f: Figure, draw: (c: Clay) => void, loose = 0) {
  const g = limb(f.head, 0, 0, 0, (c) => draw(onSkull(c, f.skull)))
  if (loose)
    f.moves.push(({ t, air, pace, woe }) => {
      g.position.y = loose * (0.09 * air + 0.007 * pace * wave(t * 17))
      g.rotation.x = loose * (0.06 * pace + 0.14 * air - 0.2 * woe)
    })
  return g
}

/** An open racing helmet with a stripe, and goggles pushed up on it. */
export function helmet(
  f: Figure,
  shell: string,
  stripe: string,
  glass?: string,
) {
  f.crown = 0.43
  hat(f, (c) => {
    c.dome(shell, 0, 0.02, 0.01, 0.535, 0.49, 0.505, 0.12, { x: 0.3 })
    band(
      c.at(0, 0.02, 0.01, { x: 0.3 }),
      stripe,
      0.505,
      0.525,
      0.095,
      -1.45,
      1.45,
    )
    c.hoop(stripe, 0, 0.075, 0.03, 0.52, 0.026, { x: 0.3 }, Math.PI * 2, 1)
    if (glass) goggles(c, 0.29, -0.43, dark, glass, -0.45)
  })
}

/** A strip over the top of a hat, from front to back. */
function band(
  c: Clay,
  tone: string,
  h: number,
  d: number,
  w: number,
  from: number,
  to: number,
) {
  c.skin(
    tone,
    Array.from({ length: 9 }, (_, i) => {
      const a = from + ((to - from) * i) / 8
      return [0, Math.cos(a) * h, Math.sin(a) * d, w, 0.016]
    }),
    { steps: 9, sides: 6, straight: true },
  )
}

/** Two round lenses on a strap. */
function goggles(
  c: Clay,
  y: number,
  z: number,
  rim: string,
  glass: string,
  tip: number,
) {
  const g = c.at(0, y, z, { x: tip })
  g.both((p) => {
    p.disc(rim, 0.13, 0, 0.0, 0.125, 0.09, 'z', 0.02)
    p.disc(glass, 0.13, 0, -0.045, 0.095, 0.03, 'z')
    p.ball('#ffffff', 0.1, 0.035, -0.062, 0.03, 0.018, 0.008)
  })
  g.soft(rim, 0, 0, -0.01, 0.08, 0.05, 0.05, 0.02)
}

/** A leather flying cap with flaps, and brass goggles. */
export function flyer(f: Figure, leather = '#7b4a2b', wool = '#f3dfb8') {
  f.crown = 0.42
  hat(f, (c) => {
    c.dome(leather, 0, 0.01, 0.015, 0.53, 0.485, 0.5, -0.05, { x: 0.34 })
    c.hoop(wool, 0, -0.015, 0.03, 0.515, 0.036, { x: 0.34 })
    // Seams.
    band(
      c.at(0, 0.01, 0.015, { x: 0.34 }),
      '#5b3420',
      0.488,
      0.503,
      0.022,
      -1.45,
      1.5,
    )
    c.both((p) => {
      p.skin(
        [leather, leather, wool],
        [
          [0.5, 0.04, -0.04, 0.17, 0.05],
          [0.515, -0.14, -0.08, 0.15, 0.05],
          [0.475, -0.32, -0.12, 0.09, 0.05],
          [0.45, -0.38, -0.13, 0.04, 0.03],
        ],
        { across: [0, 0, 1], steps: 5, sides: 8 },
      )
      p.ball('#c98d2e', 0.565, -0.22, -0.1, 0.02, 0.035, 0.035)
    })
    goggles(c, 0.27, -0.42, '#c98d2e', '#9fe6ff', -0.4)
  })
}

/** A straw sun hat. The ears come up through the brim. */
export function straw(f: Figure, band: string, trim?: (c: Clay) => void) {
  f.crown = 0.62
  return hat(
    f,
    (c) => {
      const h = c.at(0, 0.25, 0.02, { x: 0.12 })
      h.lathe(
        ['#e7bd62', '#f5d57f', '#ecc66c', '#f5d57f', '#fbe39b'],
        0,
        0,
        0,
        [
          [0.76, -0.045],
          [0.78, -0.015],
          [0.55, 0.04],
          [0.39, 0.055],
          [0.35, 0.27],
          [0.25, 0.345],
          [0, 0.36],
        ],
        undefined,
        22,
      )
      h.lathe(
        band,
        0,
        0,
        0,
        [
          [0.402, 0.05],
          [0.385, 0.145],
        ],
        undefined,
        22,
      )
      h.lathe(
        '#d9a94f',
        0,
        0,
        0,
        [
          [0, -0.05],
          [0.76, -0.047],
        ],
        { x: Math.PI },
        22,
      )
      trim?.(h)
    },
    0.8,
  )
}

/** Orange blossom: five white petals, a gold heart and a few green leaves. */
export function blossom(c: Clay, x: number, y: number, z: number, r = 0.09) {
  const p = c.at(x, y, z)
  const out = Math.atan2(x, z)
  const q = p.at(0, 0, 0, { y: out, x: 0 }).at(0, 0, 0, { x: -0.35 })
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2
    q.ball(
      '#ffffff',
      Math.sin(a) * r * 0.72,
      Math.cos(a) * r * 0.72,
      0.01,
      r * 0.5,
      r * 0.5,
      r * 0.22,
      undefined,
      0.5,
    )
  }
  q.ball('#ffb91e', 0, 0, 0.03, r * 0.36, r * 0.36, r * 0.25, undefined, 0.6)
}
export function leaf(
  c: Clay,
  x: number,
  y: number,
  z: number,
  turn: number,
  r = 0.14,
) {
  c.at(x, y, z, { y: turn, x: -0.5 }).skin(
    ['#2f8f3a', '#63bf4b'],
    [
      [0, 0, 0, 0.01, 0.01],
      [0, 0, r * 0.5, r * 0.34, 0.014],
      [0, 0, r, r * 0.26, 0.012],
      [0, 0, r * 1.5, 0],
    ],
    { steps: 3, sides: 6 },
  )
}

/** A flat-brimmed ranger's hat with four dents. */
export function campaign(f: Figure) {
  f.crown = 0.66
  hat(
    f,
    (c) => {
      const h = c.at(0, 0.24, 0.02, { x: 0.1 })
      h.lathe(
        ['#8a6239', '#a87a48', '#9a6e40'],
        0,
        0,
        0,
        [
          [0, -0.025],
          [0.74, -0.025],
          [0.76, 0],
          [0.74, 0.022],
          [0.4, 0.03],
        ],
        undefined,
        22,
      )
      h.lathe(
        '#b1834f',
        0,
        0,
        0,
        [
          [0.395, 0.02],
          [0.37, 0.2],
          [0.24, 0.36],
          [0, 0.42],
        ],
        undefined,
        12,
      )
      h.lathe(
        '#4b2f1c',
        0,
        0,
        0,
        [
          [0.41, 0.025],
          [0.398, 0.1],
        ],
        undefined,
        18,
      )
      h.disc('#ffcf4a', 0, 0.075, -0.405, 0.05, 0.03, 'z', 0.01)
      h.disc('#ffcf4a', 0, 0.075, 0.405, 0.05, 0.03, 'z', 0.01)
    },
    0.5,
  )
}

/** A twisted festival headband, knotted at the back. */
export function hachimaki(f: Figure, a = '#ffffff', b = '#e23b3b') {
  hat(f, (c) => {
    const n = [12, 10, 8, 5, 1][partDetail()]
    for (let i = 0; i < n * 2; i++) {
      const arc = (Math.PI * 2) / (n * 2)
      c.at(0, 0.2, 0.0, { x: 0.18, y: i * arc }, [1.03, 1, 1]).hoop(
        i % 2 ? a : b,
        0,
        0,
        0,
        0.455,
        0.05,
        undefined,
        arc * 1.02,
      )
    }
    c.ball(b, 0, 0.13, 0.5, 0.09, 0.075, 0.07)
    c.both((p) =>
      p.skin(
        [a, a, b],
        [
          [0.03, 0.14, 0.5, 0.03, 0.02],
          [0.13, 0.2, 0.58, 0.06, 0.02],
          [0.24, 0.17, 0.62, 0.07, 0.014],
        ],
        { steps: 3, across: [0, 1, 0] },
      ),
    )
  })
}

/** A terry band round the head. */
export function sweatband(f: Figure, main: string, line: string, y = 0.17) {
  hat(f, (c) => {
    const r = Math.sqrt(1 - (y / 0.46) ** 2) * 0.49 + 0.012
    const band = (tone: string, dy: number, thick: number) =>
      c
        .at(0, y + dy, 0, { x: 0.16 }, [1.02, 1, 0.97])
        .hoop(tone, 0, 0, 0, r, thick, undefined, Math.PI * 2, 1.6)
    band(main, 0, 0.042)
    c.at(0, y, 0, { x: 0.16 }, [1.02, 1, 0.97]).hoop(
      line,
      0,
      0,
      0,
      r + 0.022,
      0.026,
      undefined,
      Math.PI * 2,
      0.7,
    )
  })
}

/** A knitted hat with a bobble. */
export function woolly(f: Figure, main: string, trim: string, bobble: string) {
  f.crown = 0.5
  hat(f, (c) => {
    c.dome(main, 0, 0.06, 0.01, 0.51, 0.5, 0.485, 0.08, { x: 0.24 })
    c.hoop(trim, 0, 0.11, 0.02, 0.485, 0.062, { x: 0.24 }, Math.PI * 2, 1.2)
    c.hoop(trim, 0, 0.32, 0.07, 0.42, 0.024, { x: 0.24 }, Math.PI * 2, 1.4)
    c.ball(bobble, 0, 0.6, 0.14, 0.14)
    c.ball(bobble, 0.07, 0.65, 0.18, 0.08)
    c.ball(bobble, -0.07, 0.62, 0.1, 0.09)
  })
}

/** A diving mask on the forehead, with its snorkel. */
export function snorkel(f: Figure, tone: string) {
  hat(f, (c) => {
    const m = c.at(0, 0.27, -0.435, { x: -0.5 })
    m.soft(tone, 0, 0, 0, 0.5, 0.24, 0.1, 0.06)
    m.soft('#a8f0ff', 0, 0, -0.035, 0.42, 0.17, 0.06, 0.05)
    c.at(0, 0.17, 0.01, { x: 0.2 }, [1.02, 1, 0.98]).hoop(
      dark,
      0,
      0,
      0,
      0.472,
      0.026,
      undefined,
      Math.PI * 2,
      1.5,
    )
    c.crisp.skin(
      (u) => (u > 0.8 ? '#ff7a59' : tone),
      [
        [0.46, -0.2, -0.34, 0.04],
        [0.53, -0.1, -0.12, 0.04],
        [0.545, 0.2, 0.0, 0.04],
        [0.53, 0.52, 0.06, 0.045],
        [0.52, 0.68, 0.1, 0.045],
      ],
      { steps: 8, sides: 7 },
    )
  })
}

/** A captain's cap. */
export function captain(f: Figure) {
  f.crown = 0.56
  hat(
    f,
    (c) => {
      const h = c.at(0, 0.25, 0.01, { x: 0.12 })
      h.lathe(
        ['#1d2b57', '#1d2b57', '#2b3f7a', '#31488a'],
        0,
        0,
        0,
        [
          [0.43, -0.03],
          [0.425, 0.1],
          [0.56, 0.21],
          [0.5, 0.29],
          [0, 0.33],
        ],
        undefined,
        20,
      )
      h.lathe(
        '#ffcc45',
        0,
        0,
        0,
        [
          [0.442, 0.0],
          [0.438, 0.06],
        ],
        undefined,
        20,
      )
      // The peak.
      h.skin(
        ['#12172e', '#2a3156'],
        [
          [0, 0.0, -0.3, 0.36, 0.02],
          [0, -0.03, -0.5, 0.34, 0.02],
          [0, -0.09, -0.62, 0.2, 0.015],
          [0, -0.11, -0.65, 0],
        ],
        { steps: 5, cup: -0.1 },
      )
      // Wings with a star between them.
      h.ball('#ffcc45', 0, 0.13, -0.475, 0.055, 0.055, 0.03)
      h.both((p) =>
        p.skin(
          ['#ffcc45', '#ffe08a'],
          [
            [0.04, 0.13, -0.475, 0.035, 0.015],
            [0.13, 0.15, -0.465, 0.04, 0.012],
            [0.22, 0.17, -0.43, 0],
          ],
          { steps: 3, across: [0, 1, 0], sides: 6 },
        ),
      )
    },
    0.5,
  )
}

/** A space helmet, its gold visor up. */
export function space(f: Figure) {
  f.crown = 0.5
  hat(f, (c) => {
    c.dome('#f4f7fb', 0, 0, 0.04, 0.6, 0.55, 0.57, -0.36, { x: 1 })
    // Its rim, round the face.
    c.at(0, 0, 0.04, { x: 1 }).hoop('#b9c5d6', 0, -0.198, 0, 0.555, 0.036)
    band(c.at(0, 0, 0.04), '#ff5a3c', 0.565, 0.585, 0.07, 0, 2.3)
    // The visor, pushed up over the brow.
    c.dome('#ffb52e', 0, 0.0, 0.03, 0.622, 0.578, 0.6, 0.8, { x: -0.3 })
    c.both((p) => p.disc('#31415f', 0.6, -0.02, 0.05, 0.12, 0.06, 'x', 0.02))
  })
}

/** Rings the neck. */
export function collar(
  f: Figure,
  tone: string,
  thick = 0.055,
  r = 1,
  drop = 0,
) {
  const [y, z] = f.chest.neck
  f.torso.add(
    limb(null, 0, 0, 0, (c) =>
      c
        .at(0, y - 0.02 - drop, z + 0.01, { x: 0.12 })
        .hoop(
          tone,
          0,
          0,
          0,
          f.chest.collar * r,
          thick,
          undefined,
          Math.PI * 2,
          1.2,
        ),
    ),
  )
}

/** A scarf whose ends stream behind. */
export function scarf(f: Figure, a: string, b: string) {
  const [y, z] = f.chest.neck
  const r = f.chest.collar
  collar(f, a, 0.075, 1.02)
  for (const s of [1, -1]) {
    const long = s > 0 ? 1 : 0.78
    streamer(
      f,
      f.torso,
      [s * 0.07, y, z + r],
      [
        (c) => {
          c.skin(
            [a, a],
            [
              [0, 0, -0.06, 0.06, 0.04],
              [0, 0.01, 0.1, 0.1, 0.028],
              [0, 0, 0.28 * long, 0.11, 0.022],
            ],
            { steps: 3, sides: 6 },
          )
        },
        (c) => {
          c.crisp.skin(
            (u) => (u > 0.45 && u < 0.72 ? b : a),
            [
              [0, 0, -0.02, 0.11, 0.022],
              [0, 0, 0.16 * long, 0.12, 0.02],
              [0, 0, 0.36 * long, 0.13, 0.018],
            ],
            { steps: 5, sides: 6, straight: true },
          )
          for (const x of [-0.08, 0, 0.08])
            c.rod(b, [x, 0, 0.35 * long], [x, 0, 0.44 * long], 0.022, 0.012, 4)
        },
      ],
      0.27 * long,
      { hang: 1.25, fly: s > 0 ? 0.02 : 0.2, side: s * 0.16 },
    )
  }
}

/** A cloth tied at the throat, its corner on the back. */
export function bandana(f: Figure, tone: string, dot: string) {
  const [y, z] = f.chest.neck
  const r = f.chest.collar
  collar(f, tone, 0.07, 1.05)
  // A knot and two short ends in front.
  f.torso.add(
    limb(null, 0, 0, 0, (c) => {
      c.ball(tone, 0, y - 0.06, z - r - 0.05, 0.06, 0.055, 0.05)
      c.both((p) =>
        p.skin(
          [tone, tone],
          [
            [0.02, y - 0.07, z - r - 0.05, 0.03, 0.02],
            [0.09, y - 0.14, z - r - 0.09, 0.05, 0.016],
            [0.13, y - 0.22, z - r - 0.08, 0],
          ],
          { steps: 3, sides: 6 },
        ),
      )
    }),
  )
  const flap = limb(f.torso, 0, y + 0.02, z + r * 0.8, (c) => {
    c.skin(
      tone,
      [
        [0, 0.03, -0.04, r * 1.02, 0.05],
        [0, -0.04, 0.09, r * 1.04, 0.045],
        [0, -0.18, 0.15, r * 0.62, 0.03],
        [0, -0.31, 0.17, r * 0.22, 0.022],
        [0, -0.37, 0.175, 0],
      ],
      { steps: 8, sides: 10, cup: -0.12 },
    )
    for (const [x, h] of [
      [-0.1, -0.06],
      [0.1, -0.06],
      [0, -0.13],
      [0, -0.24],
    ])
      c.ball(dot, x, h, 0.165 + (h > -0.1 ? -0.03 : 0.02), 0.03, 0.03, 0.014)
  })
  f.moves.push(({ t, pace, turn, lag, air }) => {
    const wind = Math.min(1, pace * 1.2)
    flap.rotation.x = -0.75 * wind - air * 0.4 + 0.12 * wind * wave(t * 13)
    flap.rotation.z = (turn - lag) * 0.5
  })
}

/** Flowers round the neck. */
export function lei(f: Figure, tones: string[], r = 1.12) {
  const [y, z] = f.chest.neck
  f.torso.add(
    limb(null, 0, 0, 0, (c) => {
      const n = 13
      const ring = c.at(0, y - 0.04, z, { x: 0.22 })
      ring.hoop('#3f9d4d', 0, 0, 0, f.chest.collar * r, 0.03)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        const q = f.chest.collar * r + 0.03
        ring.ball(
          tones[i % tones.length],
          Math.sin(a) * q,
          0.005,
          Math.cos(a) * q,
          0.075,
          0.06,
          0.075,
          { y: a },
          0.8,
        )
        ring.ball(
          '#ffe36b',
          Math.sin(a) * (q + 0.06),
          0.02,
          Math.cos(a) * (q + 0.06),
          0.026,
        )
      }
    }),
  )
}

/** Big heart shaped sunglasses: a thick round frame and domed glass. */
export function shades(
  f: Figure,
  x: number,
  y: number,
  z: number,
  frame: string,
  glass: string,
  r: number,
) {
  const heart = (a: number, k: number): [number, number] => [
    (k * Math.sin(a) ** 3) / 1.03,
    (k *
      (13 * Math.cos(a) -
        5 * Math.cos(2 * a) -
        2 * Math.cos(3 * a) -
        Math.cos(4 * a) +
        2.5)) /
      16.5,
  ]
  const out = 0.36
  hat(f, (c) => {
    const rim = c.as(MAT.paint, 1)
    for (const s of [1, -1]) {
      const at = (p: Clay) => p.at(x * s, y, z, { y: -s * out, x: 0.05 })
      const n = 40
      at(rim).skin(
        frame,
        Array.from({ length: n + 1 }, (_, i): Rib => {
          const [u, v] = heart((i / n) * Math.PI * 2, r)
          return [u, v, 0, r * 0.13, r * 0.17]
        }),
        { across: [0, 0, 1], steps: 60, sides: 9 },
      )
      // Glass in rings from the middle out, bowed like a bonbon.
      at(c.as(MAT.glass, 1)).loft(
        (_x, v) => mix(glass, frame, rise(0.2 * r, -1.1 * r, v) * 0.55),
        [0.02, 0.35, 0.65, 0.86, 1].map((k) =>
          Array.from({ length: 33 }, (_, i): Triple => {
            const [u, v] = heart((i / 32) * Math.PI * 2, r * k)
            return [u, v, -0.2 * r * Math.sqrt(1 - k * k * 0.92)]
          }),
        ),
        true,
      )
      // The arms run back over the ears.
      const side = [
        x * s + Math.cos(out) * r * 0.9 * s,
        y + 0.03,
        z + Math.sin(out) * r * 0.9,
      ] as const
      rim.skin(
        frame,
        [
          [side[0], side[1], side[2], 0.017, 0.03],
          [s * 0.47, y + 0.05, z * 0.5, 0.015, 0.026],
          [s * 0.5, y + 0.05, 0.02, 0.014, 0.022],
          [s * 0.47, y - 0.02, 0.16, 0.012, 0.016],
        ],
        { steps: 9, sides: 8, across: [1, 0, 0] },
      )
      c.as(MAT.metal, 1).ball(
        '#ffe9a8',
        side[0],
        side[1],
        side[2] - 0.02,
        0.014,
      )
    }
    rim.skin(
      frame,
      [
        [-x + r * 0.72, y + r * 0.3, z - 0.05, 0.016],
        [0, y + r * 0.42, z - 0.075, 0.018],
        [x - r * 0.72, y + r * 0.3, z - 0.05, 0.016],
      ],
      { steps: 8, across: [0, 1, 0] },
    )
  })
}

/** Digits made of bars, for the back of a shirt. */
export function numeral(c: Clay, tone: string, n: string, size: number) {
  const bars: Record<string, string> = {
    0: 'abcdef',
    1: 'bc',
    2: 'abged',
    3: 'abgcd',
    4: 'fgbc',
    5: 'afgcd',
    7: 'abc',
    8: 'abcdefg',
    9: 'gfabcd',
  }
  const [w, h, t] = [size * 0.5, size, size * 0.17]
  const at: Record<string, [number, number, number, number]> = {
    a: [0, h / 2 - t / 2, w, t],
    g: [0, 0, w, t],
    d: [0, -h / 2 + t / 2, w, t],
    b: [w / 2 - t / 2, h / 4, t, h / 2],
    c: [w / 2 - t / 2, -h / 4, t, h / 2],
    f: [-w / 2 + t / 2, h / 4, t, h / 2],
    e: [-w / 2 + t / 2, -h / 4, t, h / 2],
  }
  ;[...n].forEach((digit, i) => {
    const x = (i - (n.length - 1) / 2) * size * 0.68
    for (const bar of bars[digit]) {
      const [bx, by, bw, bh] = at[bar]
      c.soft(tone, x + bx, by, 0, bw, bh, 0.03, 0.008)
    }
  })
}

/** Puts something on the back, level with the shoulder blades. */
export function onBack(f: Figure, draw: (c: Clay) => void, y = 0.2) {
  const g = limb(f.torso, 0, y, f.chest.d * 0.98, draw)
  g.rotation.x = -0.14
  return g
}

/** A vest: open in front, squared at the back. */
export function vest(f: Figure, tone: string, trim: string, long = 0.5) {
  const { w, d } = f.chest
  limb(f.torso, 0, 0, 0, (c) => {
    c.skin(
      tone,
      [
        [0, 0.44 - long, 0.02, w * 1.12, d * 1.12],
        [0, 0.2, 0.02, w * 1.1, d * 1.1],
        [0, 0.38, -0.01, w * 0.92, d * 0.92],
        [0, 0.45, -0.03, w * 0.74, d * 0.72],
      ],
      { steps: 5, sides: 16, open: true, square: 2.3 },
    )
    c.hoop(
      trim,
      0,
      0.45 - long,
      0.02,
      w * 1.1,
      0.022,
      undefined,
      Math.PI * 2,
      1.4,
    )
  }).name = 'vest'
}

/** Crossed straps with brass clips, as on overalls. */
export function braces(f: Figure, tone: string, clip: string) {
  const { w, d } = f.chest
  limb(f.torso, 0, 0, 0, (c) => {
    c.both((p) => {
      p.skin(
        [tone, tone],
        [
          [-w * 0.42, 0.17, d * 1.0, 0.05, 0.02],
          [w * 0.0, 0.3, d * 0.96, 0.05, 0.02],
          [w * 0.38, 0.43, d * 0.62, 0.05, 0.02],
          [w * 0.52, 0.47, -0.04, 0.05, 0.02],
          [w * 0.46, 0.4, -d * 0.72, 0.05, 0.02],
          [w * 0.42, 0.26, -d * 1.0, 0.05, 0.02],
        ],
        { steps: 9, sides: 6 },
      )
      p.ball(clip, w * 0.42, 0.25, -d * 1.05, 0.04, 0.04, 0.025)
      p.ball(clip, w * 0.42, 0.17, d * 1.03, 0.035, 0.035, 0.02)
    })
  })
}

/** Short wide coat sleeves and a square hem, with a crest on the back. */
export function happi(f: Figure, tone: string, hem: string, crest: string) {
  const { w, d } = f.chest
  limb(f.torso, 0, 0, 0, (c) => {
    c.crisp.skin(
      (u) => (u < 0.2 ? hem : tone),
      [
        [0, -0.14, 0.03, w * 1.3, d * 1.32],
        [0, -0.04, 0.03, w * 1.24, d * 1.26],
        [0, 0.18, 0.02, w * 1.12, d * 1.14],
        [0, 0.36, -0.01, w * 0.95, d * 0.98],
        [0, 0.45, -0.03, w * 0.74, d * 0.76],
      ],
      { steps: 8, sides: 16, open: true, square: 2.4 },
    )
    // The black lapel runs round the neck and down the front.
    c.both((p) =>
      p.skin(
        ['#20243c', '#20243c'],
        [
          [0.0, 0.47, d * 0.72, 0.05, 0.022],
          [w * 0.5, 0.48, d * 0.2, 0.05, 0.022],
          [w * 0.46, 0.42, -d * 0.62, 0.05, 0.022],
          [w * 0.28, 0.2, -d * 1.16, 0.05, 0.022],
          [w * 0.24, -0.1, -d * 1.34, 0.05, 0.022],
        ],
        { steps: 8, sides: 6 },
      ),
    )
    const b = c.at(0, 0.2, d * 1.2, { x: -0.3 }, 1.1)
    b.disc('#ffffff', 0, 0, 0, 0.17, 0.03, 'z')
    // The crest: a paw.
    b.ball(crest, 0, -0.035, 0.018, 0.075, 0.06, 0.014)
    for (const [x, y] of [
      [-0.085, 0.035],
      [-0.03, 0.08],
      [0.03, 0.08],
      [0.085, 0.035],
    ])
      b.ball(crest, x, y, 0.018, 0.026, 0.032, 0.012)
  })
}

/** A box of air for a trip to space. */
export function lifePack(f: Figure) {
  onBack(f, (c) => {
    c.soft('#e9eef5', 0, 0.02, 0.09, 0.44, 0.42, 0.2, 0.05)
    c.soft('#31415f', 0, 0.1, 0.2, 0.3, 0.1, 0.03, 0.02)
    c.ball('#ff4b3a', -0.09, 0.1, 0.22, 0.028)
    c.ball('#5dff8f', 0, 0.1, 0.22, 0.028)
    c.ball('#ffd23c', 0.09, 0.1, 0.22, 0.028)
    c.both((p) => p.disc('#ff5a3c', 0.13, -0.1, 0.2, 0.06, 0.04, 'z', 0.01))
  })
}

/** A picker's basket of oranges, worn on the back. */
export function basket(f: Figure) {
  onBack(
    f,
    (c) => {
      c.lathe(
        ['#a8733a', '#c98f4c', '#a8733a', '#dba75f'],
        0,
        -0.12,
        0.17,
        [
          [0.13, -0.08],
          [0.17, 0.02],
          [0.19, 0.12],
          [0.21, 0.2],
          [0.215, 0.24],
        ],
        undefined,
        12,
      )
      for (const [x, y, z] of [
        [0, 0.18, 0.17],
        [0.11, 0.14, 0.23],
        [-0.12, 0.14, 0.2],
        [0.04, 0.14, 0.3],
        [0.06, 0.14, 0.07],
        [-0.07, 0.15, 0.29],
      ])
        c.ball('#ff9526', x, y, z, 0.095)
      leaf(c, 0, 0.26, 0.17, 0.6, 0.1)
      leaf(c, 0.1, 0.22, 0.25, 1.6, 0.09)
    },
    0.24,
  )
}
