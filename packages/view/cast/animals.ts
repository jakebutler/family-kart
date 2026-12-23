import type * as T from 'three'
import { type Clay, limb, mix, type Rib, rise } from './clay'
import {
  arc,
  dark,
  ear,
  type EarShape,
  eyes,
  type Figure,
  figure,
  milk,
  onSkull,
  tail,
} from './figure'
import type { Wear } from './wear'

/** Builds one driver in the seat, dressed. */
export type Animal = (seat: T.Object3D, wear: Wear) => Figure

const wave = Math.sin

/** The usual body: a pear in a shirt and trousers. */
function trunk(f: Figure, wear: Wear, tall = 0.5) {
  const { w, d } = f.chest
  f.torso.add(
    limb(null, 0, 0, 0, (c) => {
      c.crisp.skin(
        (u, _a, x, _y, z) => wear.shirt(u, x / w, z / d),
        [
          [0, -0.12, 0, w * 0.86, d * 0.9],
          [0, 0.02, 0.01, w * 1.04, d * 1.06],
          [0, tall * 0.42, 0, w, d],
          [0, tall * 0.72, -0.02, w * 0.84, d * 0.84],
          [0, tall * 0.96, -0.05, w * 0.5, d * 0.56],
        ],
        { steps: 9, sides: 18 },
      )
    }).children[0],
  )
}

/** Three small rods for whiskers on each side. */
function whiskers(c: Clay, x: number, y: number, z: number, long = 0.26) {
  c.both((p) => {
    for (const k of [-1, 0, 1])
      p.rod(
        '#ffffff',
        [x, y + k * 0.035, z],
        [x + long, y + k * 0.09, z + 0.06],
        0.009,
        0.003,
        4,
      )
  })
}

/** A cat's mouth: two small curves that meet under the nose. */
const smile = (c: Clay, y: number, z: number, r = 0.055, tone = dark) =>
  c.both((p) => arc(p, tone, r, y - r * 0.8, z, r, r * 0.8, 0.012, 0.012))

/** A patch of another colour that hugs the skull. */
export function patch(
  c: Clay,
  f: { skull: Figure['skull'] },
  tone: string,
  size: number,
  turn: { x?: number; y?: number; z?: number },
) {
  const { y, z, w, h, d } = f.skull
  c.at(0, y, z, {}, [w * 1.02, h * 1.02, d * 1.02]).dome(
    tone,
    0,
    0,
    0,
    1,
    1,
    1,
    size,
    turn,
  )
}

function face(f: Figure, draw: (c: Clay) => void) {
  f.head.add(limb(null, 0, 0, 0, draw).children[0])
}

// Blaze: pointed ears with dark backs, cheek ruffs and a great brush of a tail.
export const fox: Animal = (seat, wear) => {
  const rust = '#f3701d'
  const coal = '#37202c'
  const f = figure(seat, { ...wear.arms, hand: wear.arms.hand ?? coal })
  trunk(f, wear)
  face(f, (c) => {
    c.ball(
      (x, y, z) =>
        y < -0.2 && z < 0.5 ? milk : mix('#ff8a2e', '#e4590f', 0.55 - y * 0.7),
      0,
      0.4,
      0,
      0.5,
      0.44,
      0.46,
    )
    c.both((p) => {
      p.skin(
        [rust, milk, milk],
        [
          [0.26, 0.36, -0.14, 0.2, 0.15],
          [0.47, 0.3, -0.08, 0.15, 0.1],
          [0.62, 0.25, 0.0, 0.07, 0.05],
          [0.7, 0.22, 0.05, 0],
        ],
        { across: [0, 1, 0], steps: 6 },
      )
      p.skin(
        [milk, milk],
        [
          [0.24, 0.2, -0.12, 0.13, 0.1],
          [0.42, 0.13, -0.06, 0.09, 0.06],
          [0.55, 0.08, 0.02, 0],
        ],
        { across: [0, 1, 0], steps: 4 },
      )
      p.ball(milk, 0.17, 0.66, -0.36, 0.07, 0.035, 0.04, { z: 0.3 })
    })
    c.skin(
      (u, _a, _x, y) => (y > 0.29 + u * 0.01 ? mix(rust, '#ff9a45', u) : milk),
      [
        [0, 0.33, -0.28, 0.27, 0.19],
        [0, 0.29, -0.46, 0.19, 0.135],
        [0, 0.27, -0.62, 0.12, 0.09],
        [0, 0.27, -0.7, 0.07, 0.055],
        [0, 0.28, -0.72, 0],
      ],
      { steps: 8 },
    )
    c.ball(dark, 0, 0.325, -0.69, 0.072, 0.055, 0.055)
    c.ball('#ffffff', 0.02, 0.35, -0.735, 0.018, 0.012, 0.01)
    smile(c, 0.225, -0.62, 0.05)
  })
  eyes(f, 0.19, 0.47, -0.41, 1.02, { iris: '#8a3d12' })
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.29, 0.66, 0.03],
      tall: 0.54,
      wide: 0.21,
      lean: [0.3, 0.02, 0.15],
      back: rust,
      tip: coal,
      inner: '#ffd9bd',
      loose: 0.7,
    })
  tail(
    f,
    [0.12, 0.02, 0.24],
    0.44,
    [
      (c) =>
        c.skin(
          [coal, rust, rust],
          [
            [0, 0, -0.05, 0.07],
            [0, 0, 0.14, 0.14],
            [0, 0, 0.34, 0.21],
            [0, 0, 0.5, 0.22],
          ],
          { steps: 5, sides: 12 },
        ),
      (c) =>
        c.skin(
          (u) => (u > 0.46 ? milk : rust),
          [
            [0, 0, -0.04, 0.215],
            [0, 0.01, 0.14, 0.235],
            [0, 0.04, 0.32, 0.19],
            [0, 0.09, 0.46, 0.1],
            [0, 0.13, 0.55, 0],
          ],
          { steps: 9, sides: 12 },
        ),
    ],
    { lift: 0.95, side: 0.85, wag: 0.14, speed: 3 },
  )
  return f
}

// Skye: slim, with very tall ears and a puff of a tail.
export const rabbit: Animal = (seat, wear) => {
  const fur = '#fdf9f4'
  const f = figure(seat, {
    ...wear.arms,
    hand: wear.arms.hand ?? fur,
    skull: { w: 0.43, h: 0.43, d: 0.42 },
    neck: [0.43, -0.05],
    chest: [0.33, 0.28],
    collar: 0.23,
  })
  trunk(f, wear)
  face(f, (c) => {
    c.ball(
      (_x, y) => mix('#dfe3f2', fur, y * 0.9 + 0.8),
      0,
      0.4,
      0,
      0.43,
      0.43,
      0.42,
    )
    c.both((p) => {
      p.ball(fur, 0.12, 0.27, -0.35, 0.16, 0.125, 0.12)
      p.ball('#ffc2c6', 0.29, 0.32, -0.3, 0.075, 0.045, 0.04, { y: -0.6 })
      p.rod('#5f6a8f', [0.12, 0.6, -0.36], [0.22, 0.62, -0.33], 0.014, 0.01, 4)
    })
    c.skin('#ff7d97', [
      [0, 0.35, -0.42, 0.05, 0.03],
      [0, 0.36, -0.475, 0.055, 0.035],
      [0, 0.35, -0.5, 0],
    ])
    c.soft('#ffffff', 0, 0.185, -0.44, 0.1, 0.09, 0.03, 0.015)
    c.rod('#c5cbe0', [0, 0.23, -0.457], [0, 0.145, -0.457], 0.006, 0.006, 4)
    smile(c, 0.245, -0.462, 0.05)
    whiskers(c, 0.22, 0.29, -0.4, 0.2)
  })
  eyes(f, 0.165, 0.45, -0.37, 1, { iris: '#2f6fd8', lash: true })
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.15, 0.74, 0.05],
      tall: 0.86,
      wide: 0.13,
      lean: s > 0 ? [0.13, 0.05, 0.1] : [0.3, 0.1, 0.1],
      back: (_x, u) => mix(fur, '#c9d6f5', u - 0.3),
      inner: '#ff9db0',
      round: 0.8,
      loose: 1.2,
      flop: s > 0 ? undefined : [0.3, 1.6],
    })
  const puff = limb(f.root, 0, 0, 0.33, (c) => {
    c.ball('#ffffff', 0, 0, 0.03, 0.15, 0.15, 0.14)
    c.ball('#eef1fb', 0.06, 0.07, 0.1, 0.09)
    c.ball('#ffffff', -0.07, 0.03, 0.1, 0.09)
  })
  f.moves.push(({ t, joy }) => {
    puff.rotation.y = 0.2 * wave(t * (3 + joy * 14))
  })
  return f
}

// Bruno: a wall of a bear with round ears.
export const bear: Animal = (seat, wear) => {
  const fur = '#8f4f27'
  const f = figure(seat, {
    ...wear.arms,
    hand: wear.arms.hand ?? '#7a4020',
    skull: { w: 0.53, h: 0.46, d: 0.48 },
    shoulder: [0.4, 0.26, -0.08],
    arm: 0.14,
    chest: [0.45, 0.36],
    collar: 0.33,
  })
  trunk(f, wear)
  face(f, (c) => {
    c.ball(
      (_x, y) => mix('#7b4120', '#a4622f', y * 0.6 + 0.5),
      0,
      0.4,
      0,
      0.53,
      0.46,
      0.48,
    )
    c.both((p) => {
      p.ball(fur, 0.27, 0.26, -0.2, 0.25, 0.2, 0.22)
      p.rod('#54290f', [0.12, 0.64, -0.41], [0.27, 0.62, -0.38], 0.032, 0.02, 5)
    })
    c.ball('#efbf82', 0, 0.27, -0.41, 0.245, 0.165, 0.16)
    c.ball(dark, 0, 0.35, -0.55, 0.095, 0.065, 0.055)
    c.ball('#ffffff', 0.025, 0.378, -0.6, 0.024, 0.014, 0.012)
    c.rod(dark, [0, 0.3, -0.565], [0, 0.225, -0.565], 0.011, 0.011, 4)
    smile(c, 0.23, -0.555, 0.055)
  })
  eyes(f, 0.2, 0.47, -0.42, 0.95, { iris: '#54290f' })
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.38, 0.66, 0.05],
      tall: 0.3,
      wide: 0.18,
      lean: [0.55, 0, 0.1],
      back: fur,
      inner: '#d9945a',
      round: 1,
      thick: 0.075,
      loose: 0.15,
    })
  const stub = limb(f.root, 0, 0, 0.4, (c) => c.ball('#7a4020', 0, 0, 0, 0.12))
  f.moves.push(({ t, joy }) => {
    stub.rotation.y = 0.3 * joy * wave(t * 16)
  })
  return f
}

// Moss: horns, a comb of spines, little wings and a tail with a spade on it.
export const dragon: Animal = (seat, wear) => {
  const skin = '#1fc07f'
  const deep = '#0e8a63'
  const lime = '#c8f542'
  const f = figure(seat, { ...wear.arms, hand: wear.arms.hand ?? skin })
  trunk(f, wear)
  face(f, (c) => {
    c.ball(
      (_x, y) => mix(deep, '#2fd993', y * 0.6 + 0.62),
      0,
      0.41,
      0,
      0.48,
      0.42,
      0.45,
    )
    // A broad snout over a paler jaw.
    c.ball('#e4f59a', 0, 0.23, -0.34, 0.285, 0.15, 0.27)
    c.ball(
      (_x, y) => mix(skin, '#45e6a5', y),
      0,
      0.345,
      -0.4,
      0.295,
      0.155,
      0.29,
    )
    arc(c, '#0b5f47', 0, 0.215, -0.635, 0.17, 0.075, 0.013, 0.1)
    c.both((p) => {
      p.ball('#45e6a5', 0.1, 0.45, -0.6, 0.062, 0.05, 0.06)
      p.ball('#0b5f47', 0.108, 0.46, -0.655, 0.024, 0.02, 0.014)
      p.ball('#ffb59a', 0.3, 0.34, -0.36, 0.06, 0.035, 0.04, { y: -0.8 })
      // One small tooth on each side.
      p.lathe(
        '#ffffff',
        0.125,
        0.17,
        -0.625,
        [
          [0, 0],
          [0.03, 0.075],
        ],
        undefined,
        6,
      )
      // Horns sweep back.
      p.skin(
        ['#d98a1e', '#ffcf4a', '#fff0b0'],
        [
          [0.19, 0.74, 0.02, 0.095],
          [0.27, 0.95, 0.08, 0.075],
          [0.3, 1.12, 0.21, 0.045],
          [0.29, 1.2, 0.36, 0],
        ],
        { steps: 6, sides: 8 },
      )
      // Fins for ears.
      for (const [k, long] of [
        [0.5, 0.3],
        [0.05, 0.36],
        [-0.42, 0.26],
      ])
        p.skin(
          [deep, lime],
          [
            [0.42, 0.42 + k * 0.12, 0.06, 0.085, 0.03],
            [0.42 + long * 0.62, 0.42 + k * 0.32, 0.12, 0.07, 0.02],
            [0.42 + long * Math.cos(k), 0.42 + k * 0.5, 0.17, 0],
          ],
          { across: [0, 1, 0], steps: 4, sides: 6 },
        )
    })
    // The comb runs from the brow down the back of the head.
    for (let i = 0; i < 6; i++) {
      const a = -0.5 + i * 0.47
      const r = 0.24 * (1 - Math.abs(i - 2) * 0.13)
      const [y, z] = [0.41 + Math.cos(a) * 0.4, Math.sin(a) * 0.43]
      c.skin(
        [lime, '#f0ff8a'],
        [
          [0, y, z, 0.1, 0.045],
          [
            0,
            y + Math.cos(a + 0.35) * r * 0.6,
            z + Math.sin(a + 0.35) * r * 0.6,
            0.06,
            0.03,
          ],
          [0, y + Math.cos(a + 0.7) * r, z + Math.sin(a + 0.7) * r, 0],
        ],
        { across: [0, -Math.sin(a), Math.cos(a)], steps: 3, sides: 6 },
      )
    }
  })
  eyes(f, 0.19, 0.53, -0.425, 1.12, { white: true, iris: '#ffb01e' })
  for (const s of [1, -1]) {
    const wing = limb(f.torso, s * 0.16, 0.24, 0.27, (pen) => {
      const p = s > 0 ? pen : pen.at(0, 0, 0, {}, [-1, 1, 1])
      p.plate(
        lime,
        0,
        0,
        0,
        [
          0, -0.06, 0.1, 0.3, 0.3, 0.42, 0.52, 0.36, 0.44, 0.22, 0.46, 0.04,
          0.32, 0.08, 0.22, -0.08, 0.1, -0.02,
        ],
        0.03,
      )
      for (const [x, y] of [
        [0.52, 0.36],
        [0.46, 0.04],
        [0.22, -0.08],
      ])
        p.rod(deep, [0.05, 0.12, 0.02], [x, y, 0.015], 0.03, 0.014, 5)
      p.rod(deep, [0, -0.02, 0], [0.12, 0.34, 0], 0.045, 0.03, 5)
      p.rod(deep, [0.12, 0.34, 0], [0.54, 0.38, 0.01], 0.032, 0.014, 5)
    })
    f.moves.push(({ t, pace, joy, air, woe }) => {
      const beat = Math.max(joy, air)
      wing.rotation.y = s * (-0.5 + 0.5 * pace) - s * beat * 0.5 * wave(t * 18)
      wing.rotation.z = s * (0.1 * wave(t * 3) - woe * 0.7 + beat * 0.2)
    })
  }
  tail(
    f,
    [-0.1, 0, 0.24],
    0.42,
    [
      (c) => {
        c.skin(
          [skin, skin],
          [
            [0, 0, -0.06, 0.17],
            [0, 0, 0.2, 0.14],
            [0, 0, 0.44, 0.1],
          ],
          { steps: 4 },
        )
        for (const z of [0.1, 0.28])
          c.skin(
            [lime, lime],
            [
              [0, 0.1, z, 0.07, 0.03],
              [0, 0.24, z + 0.06, 0],
            ],
            { across: [0, 0, 1], sides: 5 },
          )
      },
      (c) => {
        c.skin(
          [skin, skin],
          [
            [0, 0, -0.03, 0.105],
            [0, 0, 0.2, 0.065],
            [0, 0.02, 0.32, 0.045],
          ],
          { steps: 3 },
        )
        c.skin(
          [lime, '#e9ff8f'],
          [
            [0, 0.01, 0.26, 0.04, 0.03],
            [0, 0.03, 0.34, 0.17, 0.045],
            [0, 0.05, 0.44, 0.13, 0.04],
            [0, 0.09, 0.6, 0],
          ],
          { steps: 6 },
        )
      },
    ],
    { lift: 0.85, side: -0.8, wag: 0.16, speed: 2.4 },
  )
  return f
}

/**
 * Otto's colours and features, all in one place: he also stands beside the road
 * in his home town, and he must be the same dog there.
 */
export const OTTO = {
  tan: '#dd9c54',
  sable: '#3a2a26',
  cream: '#f6d4a0',
  paw: '#c98742',
  chin: '#8a6242',
  muzzle: ['#5a4034', '#33262a'],
  nose: '#17141f',
  iris: '#7a4313',
  tongue: ['#ff6d86', '#ff8ba0'],
  tailTip: '#241b1e',
  bandana: '#e8323a',
  skull: { w: 0.46, h: 0.42, d: 0.45 },
  /** On his right one ear stands up. The left one folds over halfway. */
  ears: [
    {
      at: [0.25, 0.68, 0.02],
      tall: 0.6,
      wide: 0.21,
      lean: [0.16, 0, 0.1],
      back: '#5b4030',
      tip: '#3a2a26',
      inner: '#f3b98f',
      round: 0.25,
      loose: 0.7,
    },
    {
      at: [0.25, 0.68, 0.02],
      tall: 0.62,
      wide: 0.22,
      lean: [0.34, 0, 0.1],
      back: '#5b4030',
      tip: '#3a2a26',
      inner: '#f3b98f',
      round: 0.35,
      loose: 1.3,
      flop: [1.0, 1.7],
    },
  ] as [EarShape, EarShape],
}

/** Puts Otto's face, ears and tongue on a figure whose skull is OTTO.skull. */
export function ottoHead(f: Figure) {
  face(f, (c) => {
    c.ball(
      (x, y, z) => {
        const saddle =
          rise(0.55, 0.2, Math.abs(x)) * rise(-0.5, 0.1, y + z * 0.5)
        return mix(OTTO.tan, OTTO.sable, saddle * 0.95)
      },
      0,
      0.4,
      0,
      0.46,
      0.42,
      0.45,
      undefined,
      1.3,
    )
    c.both((p) => {
      p.skin(
        [OTTO.tan, OTTO.cream],
        [
          [0.26, 0.3, -0.08, 0.17, 0.14],
          [0.42, 0.22, 0, 0.1, 0.08],
          [0.52, 0.15, 0.06, 0],
        ],
        { across: [0, 1, 0], steps: 4 },
      )
      p.ball(OTTO.cream, 0.15, 0.62, -0.36, 0.06, 0.04, 0.035, { z: 0.3 })
    })
    // A dark muzzle, as shepherds have.
    c.skin(
      (u, _a, _x, y) =>
        y < 0.2 ? OTTO.chin : mix(OTTO.muzzle[0], OTTO.muzzle[1], u * 1.6),
      [
        [0, 0.33, -0.26, 0.24, 0.19],
        [0, 0.28, -0.45, 0.165, 0.135],
        [0, 0.265, -0.62, 0.13, 0.11],
        [0, 0.27, -0.73, 0.08, 0.075],
        [0, 0.28, -0.76, 0],
      ],
      { steps: 8 },
    )
    c.ball(OTTO.nose, 0, 0.345, -0.725, 0.08, 0.06, 0.06)
    c.ball('#ffffff', 0.025, 0.375, -0.77, 0.02, 0.012, 0.012)
    smile(c, 0.2, -0.7, 0.055, OTTO.nose)
  })
  eyes(f, 0.18, 0.46, -0.39, 1.05, { iris: OTTO.iris })
  const tongue = limb(f.head, 0.07, 0.17, -0.6, (c) => {
    c.skin(
      [...OTTO.tongue],
      [
        [0, 0.02, 0.06, 0.06, 0.02],
        [0.02, -0.01, -0.06, 0.07, 0.022],
        [0.06, -0.09, -0.1, 0.07, 0.02],
        [0.09, -0.18, -0.08, 0.05, 0.016],
        [0.1, -0.21, -0.07, 0],
      ],
      { steps: 6, sides: 7 },
    )
  })
  f.moves.push(({ t, pace, lag, joy }) => {
    tongue.rotation.y =
      -0.3 - pace * 0.8 + lag * 0.3 + 0.15 * wave(t * 14) * pace
    tongue.rotation.x = 0.1 * wave(t * (8 + joy * 6)) - pace * 0.25
  })
  for (const s of [1, -1]) ear(f, s, OTTO.ears[s > 0 ? 0 : 1])
}

// Otto: a shepherd puppy whose ears have not agreed on a direction.
export const dog: Animal = (seat, wear) => {
  const f = figure(seat, {
    ...wear.arms,
    hand: wear.arms.hand ?? OTTO.paw,
    skull: OTTO.skull,
  })
  trunk(f, wear)
  ottoHead(f)
  tail(
    f,
    [0.16, 0.02, 0.22],
    0.36,
    [
      (c) =>
        c.skin(
          (_u, a) => (wave(a) > -0.2 ? OTTO.sable : OTTO.tan),
          [
            [0, 0, -0.05, 0.09],
            [0, 0, 0.14, 0.13],
            [0, 0, 0.4, 0.16],
          ],
          { steps: 4 },
        ),
      (c) =>
        c.skin(
          (u, a) =>
            u > 0.72 ? OTTO.tailTip : wave(a) > -0.2 ? OTTO.sable : OTTO.tan,
          [
            [0, 0, -0.04, 0.16],
            [0, 0.03, 0.14, 0.155],
            [0, 0.1, 0.3, 0.09],
            [0, 0.17, 0.4, 0],
          ],
          { steps: 6 },
        ),
    ],
    { lift: 0.85, side: 1.05, wag: 0.4, speed: 10 },
  )
  return f
}

// Clementine: ears out to the sides, small horns and a wide pink nose.
export const cow: Animal = (seat, wear) => {
  const hide = '#fffaf0'
  const ink = '#2c2b36'
  const f = figure(seat, {
    ...wear.arms,
    hand: wear.arms.hand ?? '#5a4a4a',
    skull: { w: 0.48, h: 0.44, d: 0.44 },
    arm: 0.125,
    chest: [0.42, 0.34],
    collar: 0.28,
  })
  trunk(f, wear)
  face(f, (c) => {
    c.ball(
      (_x, y) => mix('#e4dfe4', hide, y + 0.9),
      0,
      0.4,
      0,
      0.48,
      0.44,
      0.44,
    )
    patch(c, f, ink, 0.86, { x: -0.75, z: -0.85 })
    patch(c, f, ink, 0.9, { x: -0.2, z: -1.15 })
    patch(c, f, ink, 0.78, { x: 1.35, z: 0.75 })
    patch(c, f, ink, 0.88, { x: 1.75, z: 0.2 })
    patch(c, f, ink, 0.95, { x: 1.15, z: -0.75 })
    c.ball('#ffb7b4', 0, 0.23, -0.37, 0.3, 0.185, 0.2)
    c.ball('#ffc9c4', 0, 0.3, -0.42, 0.23, 0.12, 0.14)
    c.both((p) => {
      p.ball('#c9596a', 0.11, 0.29, -0.55, 0.036, 0.045, 0.025)
      p.ball('#ffd0cc', 0.31, 0.36, -0.33, 0.07, 0.045, 0.04, { y: -0.6 })
      p.skin(
        ['#e9d3a6', '#fff4d6'],
        [
          [0.2, 0.74, 0.06, 0.07],
          [0.28, 0.88, 0.06, 0.055],
          [0.27, 1.0, 0.05, 0],
        ],
        { steps: 4 },
      )
    })
    arc(c, '#c9596a', 0, 0.155, -0.545, 0.11, 0.045, 0.014, 0.05)
  })
  eyes(f, 0.2, 0.5, -0.375, 1.02, { lash: true, iris: '#5a3a24' })
  for (const s of [1, -1]) {
    const g = ear(f, s, {
      at: [0.4, 0.5, 0.05],
      tall: 0.44,
      wide: 0.14,
      lean: [1.62, 0.1, 0.3],
      back: s > 0 ? ink : hide,
      inner: '#ffb7b4',
      round: 0.55,
      loose: 0.8,
    })
    if (s > 0)
      g.add(
        limb(null, 0.02, 0.2, 0.06, (c) =>
          c.soft('#ffd23c', 0, 0, 0, 0.11, 0.13, 0.03, 0.02),
        ).children[0],
      )
  }
  tail(
    f,
    [0.12, -0.02, 0.28],
    0.4,
    [
      (c) => c.rod(hide, [0, 0, -0.05], [0, 0, 0.42], 0.045, 0.032, 6),
      (c) => {
        c.rod(hide, [0, 0, 0], [0, 0, 0.16], 0.032, 0.03, 6)
        c.skin(
          [ink, ink],
          [
            [0, 0, 0.12, 0.035],
            [0, 0, 0.24, 0.1],
            [0, 0, 0.36, 0.08],
            [0, 0, 0.5, 0],
          ],
          { steps: 5 },
        )
      },
    ],
    { lift: 0.75, side: 0.95, wag: 0.5, speed: 2.2 },
  )
  return f
}

// Mochi: the round cat in the shop window that never stops waving.
export const cat: Animal = (seat, wear) => {
  const fur = '#fffdf8'
  const ginger = '#f59a38'
  const coal = '#39343f'
  const f = figure(seat, {
    ...wear.arms,
    hand: wear.arms.hand ?? fur,
    skull: { w: 0.56, h: 0.46, d: 0.48 },
    arm: 0.13,
    chest: [0.42, 0.35],
    collar: 0.3,
  })
  trunk(f, wear)
  face(f, (c) => {
    c.ball((_x, y) => mix('#e6e2ee', fur, y + 0.9), 0, 0.4, 0, 0.56, 0.46, 0.48)
    patch(c, f, ginger, 0.8, { x: 0.25, z: -0.72 })
    patch(c, f, ginger, 0.9, { x: 0.8, z: -0.45 })
    patch(c, f, coal, 0.84, { x: 0.2, z: 0.78 })
    patch(c, f, coal, 0.93, { x: 0.75, z: 0.75 })
    c.both((p) => {
      // Content, closed eyes.
      arc(p, dark, 0.225, 0.47, -0.46, 0.1, -0.075, 0.021, 0.03)
      p.ball('#ffb3b8', 0.34, 0.31, -0.365, 0.08, 0.045, 0.04, { y: -0.6 })
      p.ball(fur, 0.075, 0.26, -0.45, 0.1, 0.075, 0.07)
    })
    c.ball('#ff7f8f', 0, 0.325, -0.5, 0.045, 0.032, 0.03)
    smile(c, 0.255, -0.52, 0.045)
    whiskers(c, 0.3, 0.3, -0.38, 0.24)
  })
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.34, 0.66, 0.02],
      tall: 0.36,
      wide: 0.2,
      lean: [0.36, 0, 0.12],
      back: s > 0 ? ginger : coal,
      inner: '#ff8d8d',
      round: 0.15,
      loose: 0.5,
    })
  // The left paw beckons luck all day long.
  const [, paw] = f.arms
  paw.clear()
  paw.add(
    limb(null, 0, 0, 0, (c) => {
      c.skin(
        wear.arms.sleeve,
        [
          [0, -0.04, 0, 0.12],
          [-0.03, 0.12, 0, 0.14],
          [-0.04, 0.24, 0, 0.17],
        ],
        { steps: 3 },
      )
      if (wear.arms.cuff) c.hoop(wear.arms.cuff, -0.04, 0.24, 0, 0.145, 0.035)
      c.skin(
        [fur, fur],
        [
          [-0.04, 0.2, 0, 0.1],
          [-0.05, 0.42, 0, 0.115],
          [-0.05, 0.55, -0.04, 0.14],
          [-0.05, 0.66, -0.1, 0.12],
          [-0.05, 0.7, -0.14, 0],
        ],
        { steps: 7 },
      )
      for (const k of [-1, 0, 1])
        c.ball(
          '#ff9aa2',
          -0.05 + k * 0.055,
          0.66 - Math.abs(k) * 0.02,
          -0.2,
          0.03,
        )
      c.ball('#ff9aa2', -0.05, 0.56, -0.17, 0.055, 0.045, 0.03)
    }).children[0],
  )
  f.moves.push(({ t, pace, joy, woe, turn }) => {
    paw.scale.setScalar(1)
    paw.rotation.set(
      0.12 -
        0.5 * rise(-0.2, 0.9, wave(t * (3.2 + joy * 9))) -
        woe * 1.6 -
        pace * 0.1,
      0,
      0.36 + turn * 0.12 + joy * 0.1,
    )
    f.arms[0].rotation.x += 0
  })
  tail(
    f,
    [0.12, 0, 0.28],
    0.32,
    [
      (c) =>
        c.skin(
          (u) => (u > 0.35 && u < 0.7 ? ginger : fur),
          [
            [0, 0, -0.05, 0.085],
            [0, 0, 0.36, 0.09],
          ],
          { steps: 5 },
        ),
      (c) =>
        c.skin(
          (u) => (u > 0.45 ? coal : fur),
          [
            [0, 0, -0.02, 0.09],
            [0, 0.05, 0.16, 0.095],
            [0, 0.16, 0.28, 0.09],
            [0, 0.27, 0.3, 0.04],
            [0, 0.3, 0.3, 0],
          ],
          { steps: 7 },
        ),
    ],
    { lift: 1.1, side: 0.8, wag: 0.3, speed: 2.6 },
  )
  return f
}

// Jojo: mostly rabbit, entirely comfortable.
export const loaf: Animal = (seat, wear) => {
  const fur = '#d8a067'
  const cream = '#fff0d8'
  const f = figure(seat, {
    ...wear.arms,
    hand: wear.arms.hand ?? cream,
    hips: [0, 0.62, 0.04],
    neck: [0.7, -0.12],
    skull: { y: 0.24, w: 0.45, h: 0.37, d: 0.41 },
    shoulder: [0.5, 0.42, -0.42],
    reach: 0.16,
    arm: 0.1,
    chest: [0.8, 0.66],
    collar: 0.4,
  })
  const tum = limb(f.torso, 0, 0, 0, (c) => {
    c.ball(
      (x, y, z) =>
        mix(
          fur,
          cream,
          rise(0.1, -0.35, z + y * 0.5) * rise(0.95, 0.6, Math.abs(x)),
        ),
      0,
      0.35,
      0.06,
      0.77,
      0.56,
      0.64,
      undefined,
      1.4,
    )
    // Two chins and a cushion on either side.
    c.ball(cream, 0, 0.64, -0.3, 0.36, 0.2, 0.26)
    c.both((p) => {
      p.ball(fur, 0.5, 0.08, 0.16, 0.36, 0.3, 0.42)
      p.ball(cream, 0.36, -0.02, -0.6, 0.17, 0.12, 0.2)
    })
  })
  f.moves.push(({ t, pace, turn, lag, joy, air }) => {
    // He arrives everywhere a moment after the kart does.
    const jelly =
      0.012 * wave(t * 5) +
      0.022 * pace * wave(t * 15) +
      joy * 0.05 * wave(t * 18)
    tum.scale.set(1 + jelly, 1 - jelly * 1.3 + air * 0.05, 1 + jelly)
    tum.rotation.z = (turn - lag) * -0.22
    tum.position.x = (turn - lag) * -0.08
  })
  face(f, (c) => {
    c.ball(
      (_x, y, z) => mix(cream, fur, rise(-0.5, 0.1, y + z * 0.8)),
      0,
      0.24,
      0,
      0.45,
      0.37,
      0.41,
    )
    c.both((p) => {
      p.ball(cream, 0.17, 0.12, -0.28, 0.21, 0.16, 0.17)
      p.ball('#ffb9a8', 0.33, 0.17, -0.27, 0.07, 0.04, 0.04, { y: -0.6 })
    })
    c.ball('#e8788a', 0, 0.21, -0.43, 0.05, 0.036, 0.035)
    c.soft('#ffffff', 0, 0.06, -0.425, 0.08, 0.06, 0.03, 0.012)
    smile(c, 0.125, -0.445, 0.05)
    whiskers(c, 0.24, 0.16, -0.4, 0.2)
  })
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.2, 0.5, 0.06],
      tall: 0.92,
      wide: 0.19,
      lean: s > 0 ? [0.62, 0.05, 0.1] : [0.74, 0.02, 0.1],
      back: (_x, u) => mix(fur, '#b87a45', u),
      inner: '#ffb9a8',
      round: 1,
      thick: 0.07,
      loose: 0.9,
      flop: s > 0 ? [0.1, 1.5] : [0.15, 1.9],
    })
  const puff = limb(f.root, 0, -0.02, 0.66, (c) => {
    c.ball('#ffffff', 0, 0, 0.06, 0.23, 0.22, 0.2)
    c.ball('#fff6e6', 0.1, 0.1, 0.14, 0.13)
    c.ball('#ffffff', -0.12, 0.05, 0.14, 0.13)
    c.ball('#fff6e6', 0.02, -0.1, 0.16, 0.13)
  })
  f.moves.push(({ t, joy, turn, lag }) => {
    puff.rotation.y = (turn - lag) * 0.4 + 0.25 * joy * wave(t * 20)
    puff.scale.setScalar(1 + 0.03 * wave(t * 3) + joy * 0.1)
  })
  return f
}

// Gil: folded grey wings with black tips, and a beak for hot chips.
export const gull: Animal = (seat, wear) => {
  const white = '#fdfdfb'
  const grey = '#93a3b8'
  const f = figure(seat, {
    ...wear.arms,
    hand: wear.arms.hand ?? '#b9c4d3',
    skull: { w: 0.42, h: 0.41, d: 0.42 },
    arm: 0.1,
    neck: [0.46, -0.05],
    chest: [0.4, 0.36],
    collar: 0.33,
  })
  trunk(f, wear, 0.56)
  face(f, (c) => {
    c.ball(
      (_x, y) => mix('#dfe6ee', white, y + 0.9),
      0,
      0.4,
      0,
      0.42,
      0.41,
      0.42,
    )
    c.skin(
      [white, white],
      [
        [0, -0.06, 0.02, 0.29, 0.26],
        [0, 0.1, 0.01, 0.33, 0.31],
        [0, 0.3, 0, 0.38, 0.38],
      ],
      { steps: 3, open: true },
    )
    // The beak: long, hooked, with a gull's red spot.
    c.skin(
      ['#ffa51f', '#ffbe2e', '#ff9414'],
      [
        [0, 0.36, -0.32, 0.15, 0.12],
        [0, 0.35, -0.5, 0.11, 0.1],
        [0, 0.33, -0.68, 0.075, 0.08],
        [0, 0.27, -0.8, 0.05, 0.055],
        [0, 0.2, -0.82, 0],
      ],
      { steps: 8 },
    )
    c.skin(
      ['#f08a10', '#f08a10'],
      [
        [0, 0.27, -0.32, 0.12, 0.07],
        [0, 0.245, -0.52, 0.085, 0.055],
        [0, 0.24, -0.68, 0.04, 0.03],
        [0, 0.24, -0.72, 0],
      ],
      { steps: 4 },
    )
    c.both((p) => p.ball('#e8392c', 0.06, 0.235, -0.62, 0.03, 0.03, 0.05))
  })
  eyes(f, 0.17, 0.45, -0.355, 0.9, { white: true, iris: '#e8b21e' })
  for (const s of [1, -1]) {
    // Half open, so that everyone sees them: grey, a white edge, black tips.
    const wing = limb(f.torso, s * 0.3, 0.3, 0.1, (pen) => {
      const p = s > 0 ? pen : pen.at(0, 0, 0, {}, [-1, 1, 1])
      p.crisp.skin(
        (u, a) => (u > 0.7 ? '#20253a' : Math.cos(a) > 0.55 ? white : grey),
        [
          [-0.06, 0, 0, 0.14, 0.08],
          [0.14, 0.05, 0, 0.23, 0.075],
          [0.4, 0.09, 0.03, 0.24, 0.055],
          [0.66, 0.06, 0.1, 0.18, 0.04],
          [0.86, 0.0, 0.2, 0.1, 0.025],
          [1.0, -0.06, 0.3, 0],
        ],
        { across: [0, 0, 1], steps: 10, sides: 10 },
      )
      // Loose feathers at the tip.
      for (const [x, z, r] of [
        [0.62, 0.2, 0.5],
        [0.72, 0.16, 0.25],
      ])
        p.at(x, 0.02, z, { y: -r }).skin(
          '#20253a',
          [
            [0, 0, 0, 0.05, 0.025],
            [0.02, -0.01, 0.14, 0.055, 0.02],
            [0.04, -0.03, 0.28, 0],
          ],
          { sides: 6, steps: 3 },
        )
      p.ball('#ffffff', 0.84, 0.035, 0.17, 0.045, 0.02, 0.035)
    })
    f.moves.push(({ t, pace, joy, woe, air, lag }) => {
      const flap = Math.max(joy, air * 0.7)
      wing.rotation.set(
        0.35 - flap * 0.3,
        -s * (0.75 - 0.2 * pace - flap * 0.7),
        s *
          (0.12 * pace +
            0.05 * wave(t * 2.6) -
            0.55 * woe +
            flap * (0.35 + 0.6 * wave(t * 15))) -
          lag * 0.2,
      )
    })
  }
  const fan = limb(f.root, 0, 0.02, 0.32, (c) => {
    for (const k of [-1, 0, 1])
      c.at(0, 0, 0, { y: k * 0.32 }).skin(
        [white, white],
        [
          [0, 0, -0.05, 0.08, 0.05],
          [0, 0.02, 0.2, 0.12, 0.03],
          [0, 0.03, 0.34, 0.08, 0.02],
          [0, 0.03, 0.38, 0],
        ],
        { steps: 4 },
      )
  })
  f.moves.push(({ t, joy }) => {
    fan.rotation.set(-0.3, 0.12 * wave(t * (3 + joy * 14)), 0)
  })
  return f
}

// Sage: all crest, neck and tail.
export const runner: Animal = (seat, wear) => {
  const brown = '#6a5140'
  const cream = '#f3e3c4'
  const night = '#263c52'
  const f = figure(seat, {
    ...wear.arms,
    hand: wear.arms.hand ?? '#7a5f4a',
    skull: { y: 0.42, w: 0.35, h: 0.35, d: 0.4 },
    hips: [0, 0.8, 0.1],
    neck: [0.6, -0.04],
    arm: 0.1,
    chest: [0.34, 0.31],
    collar: 0.22,
  })
  trunk(f, wear, 0.56)
  const streak = (x: number, y: number, z: number) =>
    wave(x * 17 + z * 5) * wave(y * 13 + z * 9) > 0.25 ? cream : brown
  face(f, (c) => {
    // A long neck, pale in front and streaked behind.
    c.skin(
      (_u, _a, x, y, z) => (z < -0.03 ? cream : streak(x * 2, y * 2, z * 2)),
      [
        [0, -0.16, 0.0, 0.25, 0.23],
        [0, 0.04, 0.01, 0.18, 0.18],
        [0, 0.26, 0, 0.2, 0.22],
      ],
      { steps: 6, sides: 14, open: true },
    )
    c.ball(
      (x, y, z) => (y < -0.25 && z < 0.4 ? cream : streak(x, y, z)),
      0,
      0.42,
      0,
      0.35,
      0.35,
      0.4,
      undefined,
      1.35,
    )
    // A long straight beak.
    c.skin(
      ['#4a4f5c', '#2b2f3c'],
      [
        [0, 0.41, -0.3, 0.13, 0.1],
        [0, 0.4, -0.52, 0.075, 0.065],
        [0, 0.38, -0.76, 0.045, 0.045],
        [0, 0.34, -0.9, 0],
      ],
      { steps: 6 },
    )
    c.skin(
      ['#6d7280', '#4a4f5c'],
      [
        [0, 0.33, -0.3, 0.1, 0.05],
        [0, 0.325, -0.55, 0.055, 0.035],
        [0, 0.32, -0.78, 0],
      ],
      { steps: 3 },
    )
    // The bright patch behind the eye.
    c.both((p) => {
      p.ball('#4aa8ff', 0.255, 0.49, -0.2, 0.05, 0.085, 0.12, { y: 0.15 })
      p.ball('#ff8a1e', 0.29, 0.48, -0.06, 0.045, 0.06, 0.09, { y: 0.15 })
    })
  })
  eyes(f, 0.185, 0.5, -0.31, 0.95, { white: true, iris: '#ffb52e' })
  const crest = limb(f.head, 0, 0.7, 0.02, (c) => {
    const quill = (x: number, z: number, long: number, back: number) =>
      c.at(x, -Math.abs(x) * 0.5, z, { x: back, z: -x * 3.4 }).skin(
        [brown, '#34566e', night],
        [
          [0, -0.1, 0, 0.08, 0.06],
          [0, long * 0.45, 0.0, 0.105, 0.04],
          [0, long, 0.05, 0],
        ],
        { steps: 4, sides: 7 },
      )
    // A shaggy mop that no comb ever beat.
    for (const [x, z, long, back] of [
      [0, -0.2, 0.36, -0.1],
      [0.1, -0.1, 0.5, 0.15],
      [-0.12, -0.06, 0.46, 0.25],
      [0, 0.02, 0.58, 0.35],
      [0.17, 0.08, 0.44, 0.55],
      [-0.17, 0.1, 0.5, 0.6],
      [0.05, 0.16, 0.54, 0.85],
      [-0.06, 0.24, 0.46, 1.15],
      [0.1, 0.27, 0.36, 1.4],
    ])
      quill(x, z, long, back)
  })
  f.moves.push(({ t, pace, joy, woe, turn, lag }) => {
    crest.rotation.x =
      pace * 0.35 + woe * 0.9 - joy * 0.25 + 0.05 * wave(t * 10) * pace
    crest.rotation.z = (turn - lag) * 0.35 + 0.04 * wave(t * 5)
  })
  const plume = (
    c: Clay,
    x: number,
    turn: number,
    long: number,
    tips: boolean,
  ) =>
    c.at(x, 0, 0, { y: turn }).skin(
      (u) => (tips && u > 0.72 ? '#ffffff' : mix(night, '#2f6a72', u)),
      [
        [0, 0, -0.04, 0.05, 0.03],
        [0, 0.01, long * 0.45, 0.085, 0.026],
        [0, 0.02, long * 0.9, 0.1, 0.02],
        [0, 0.03, long, 0.04, 0.01],
      ],
      { steps: 7, sides: 7 },
    )
  tail(
    f,
    [0.1, 0.06, 0.2],
    0.3,
    [
      (c) =>
        c.skin(
          [brown, night],
          [
            [0, 0, -0.06, 0.16, 0.12],
            [0, 0, 0.14, 0.13, 0.08],
            [0, 0, 0.34, 0.1, 0.05],
          ],
          { steps: 3 },
        ),
      (c) => {
        plume(c, 0, 0, 0.86, true)
        plume(c, 0.05, 0.2, 0.78, true)
        plume(c, -0.05, -0.2, 0.78, true)
        plume(c, 0.08, 0.42, 0.62, true)
        plume(c, -0.08, -0.42, 0.62, true)
      },
    ],
    { lift: 0.86, side: 0.72, wag: 0.12, speed: 3, loose: 0.8 },
  )
  return f
}

export const ANIMALS: Animal[] = [
  fox,
  rabbit,
  bear,
  dragon,
  dog,
  cow,
  cat,
  loaf,
  gull,
  runner,
]

export type { Rib }
export { onSkull }
