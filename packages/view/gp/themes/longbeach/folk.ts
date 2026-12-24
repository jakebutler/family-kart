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

/** People of clay who move: a skater, a painter, surfers and passengers. */

export type Hair = 'curls' | 'bob' | 'tail' | 'short' | 'none'
export type Hat = 'cap' | 'straw' | 'sailor' | 'band' | 'none'

export type Look = {
  skin: Hue
  hair: Hue
  cut: Hair
  hat?: Hat
  hatTone?: Hue
  top: Hue
  /** Colour of a stripe across the chest. */
  stripe?: Hue
  sleeves?: 'none' | 'short' | 'long'
  pants: Hue
  legs?: 'shorts' | 'long' | 'suit' | 'bell'
  shoes: Hue
  skates?: boolean
  /** A big smile, or a wide open mouth. */
  mouth?: 'smile' | 'scream' | 'oh'
  beard?: boolean
}

const cloth = (c: Clay) => c.as(MAT.cloth, 0.15, 0, 0.2)
const flesh = (c: Clay) => c.as(MAT.plain, 0.42)

/** The head of somebody, on its neck at 0. It looks along -z. */
export function headOf(c: Clay, o: Look) {
  const { skin } = o
  const p = flesh(c)
  const rosy = mix(skin, '#ff6f5e', 0.34)
  p.rod(skin, [0, -0.06, 0.01], [0, 0.08, 0], 0.062, 0.06)
  p.ball(
    (x, y, z) =>
      z < -0.4 && Math.abs(Math.abs(x) - 0.55) < 0.22 && y < -0.05 && y > -0.42
        ? rosy
        : skin,
    0,
    0.2,
    0,
    0.165,
    0.185,
    0.17,
  )
  p.ball(skin, 0, 0.12, -0.03, 0.125, 0.1, 0.125)
  p.ball(mix(skin, '#ff7a5e', 0.2), 0, 0.178, -0.172, 0.03, 0.026, 0.034)
  c.both((q) => {
    flesh(q).ball(skin, 0.163, 0.19, 0.005, 0.022, 0.042, 0.032)
    q.at(0.062, 0.215, -0.135, { y: -0.22 }).eye(
      '#4a3020',
      '#ffffff',
      0.036,
      0.72,
    )
    const up = o.mouth === 'scream' ? 0.035 : 0.012
    q.as(MAT.fur, 0.2, 0.004).skin(
      o.hair,
      [
        [0.03, 0.262 + up, -0.156, 0.008],
        [0.066, 0.275 + up, -0.15, 0.011],
        [0.102, 0.258 + up, -0.13, 0.006],
      ],
      { sides: 5 },
    )
  })
  if (o.mouth === 'scream' || o.mouth === 'oh') {
    const big = o.mouth === 'scream' ? 1 : 0.6
    p.ball('#7a1f2a', 0, 0.098, -0.142, 0.052 * big, 0.052 * big, 0.024)
    p.ball('#ee7f90', 0, 0.074, -0.15, 0.034 * big, 0.022 * big, 0.02)
    p.soft('#ffffff', 0, 0.135, -0.157, 0.062 * big, 0.014, 0.014, 0.004)
  } else {
    p.skin(
      '#a33a3a',
      [
        [-0.055, 0.128, -0.143, 0.004],
        [0, 0.104, -0.16, 0.013],
        [0.055, 0.128, -0.143, 0.004],
      ],
      { sides: 6 },
    )
    p.soft('#ffffff', 0, 0.115, -0.158, 0.06, 0.012, 0.012, 0.004)
  }
  if (o.beard)
    c.as(MAT.fur, 0.2, 0.012).ball(o.hair, 0, 0.09, -0.06, 0.135, 0.085, 0.115)
  hairOf(c, o)
}

function hairOf(
  c: Clay,
  { hair, cut, hat = 'none', hatTone = '#ee2f5b' }: Look,
) {
  const fur = c.as(MAT.fur, 0.25, 0.014, 0.8)
  if (cut === 'curls') {
    const puff = c.as(MAT.fur, 0.2, 0.03, 0.1)
    puff.ball(hair, 0, 0.31, 0.055, 0.235, 0.2, 0.2)
    puff.ball(hair, 0, 0.2, 0.1, 0.225, 0.18, 0.16)
  } else if (cut !== 'none') {
    fur.dome(
      hair,
      0,
      0.21,
      0.014,
      0.182,
      0.19,
      0.182,
      -0.08,
      {
        x: 0.34,
      },
      true,
    )
    if (cut === 'bob')
      fur.skin(
        hair,
        [
          [0, 0.27, 0.05, 0.17, 0.12],
          [0, 0.16, 0.06, 0.19, 0.12],
          [0, 0.04, 0.05, 0.165, 0.09],
        ],
        { square: 2.4 },
      )
    if (cut === 'tail')
      fur.skin(hair, [
        [0, 0.33, 0.14, 0.03],
        [0, 0.35, 0.22, 0.066],
        [0, 0.24, 0.31, 0.074],
        [0, 0.08, 0.33, 0.045],
        [0, -0.02, 0.3, 0.008],
      ])
  }
  const felt = cloth(c)
  const wide = cut === 'curls' ? 0.232 : 0.187
  if (hat === 'cap') {
    felt.dome(hatTone, 0, 0.24, 0.01, 0.192, 0.17, 0.195, 0, { x: 0.12 }, true)
    felt.skin(
      hatTone,
      [
        [0, 0.262, -0.14, 0.13, 0.012],
        [0, 0.25, -0.24, 0.115, 0.012],
        [0, 0.235, -0.29, 0.05, 0.008],
      ],
      { sides: 14 },
    )
  } else if (hat === 'straw') {
    const s = c.as(MAT.straw, 0.3)
    s.lathe('#e8c67e', 0, 0.27, 0, [
      [0.36, 0],
      [0.36, 0.015],
      [0.19, 0.03],
      [0.17, 0.13],
      [0.1, 0.17],
      [0, 0.17],
    ])
    felt.lathe(hatTone, 0, 0.3, 0, [
      [0.193, 0],
      [0.188, 0.045],
    ])
  } else if (hat === 'sailor') {
    felt.lathe(
      ['#ffffff', '#ffffff'],
      0,
      0.3,
      0.01,
      [
        [0.15, 0],
        [0.19, 0.02],
        [0.205, 0.08],
        [0.18, 0.09],
        [0.13, 0.1],
        [0, 0.12],
      ],
      { x: 0.12 },
    )
  } else if (hat === 'band')
    felt.lathe(
      hatTone,
      0,
      0.268,
      0.002,
      [
        [wide - 0.009, 0],
        [wide, 0.004],
        [wide - 0.004, 0.04],
        [wide - 0.015, 0.045],
      ],
      { x: 0.06 },
    )
}

/** The body from the hips up, hips at 0. */
function trunk(c: Clay, o: Look) {
  const p = cloth(c)
  const { top, stripe } = o
  p.skin(
    (_u, _a, _x, y) =>
      y < 0.05 ? o.pants : stripe && y > 0.26 && y < 0.34 ? stripe : top,
    [
      [0, -0.07, 0.005, 0.12, 0.1],
      [0, 0.0, 0.005, 0.158, 0.118],
      [0, 0.1, 0, 0.142, 0.106],
      [0, 0.24, -0.006, 0.156, 0.112],
      [0, 0.36, 0, 0.184, 0.11],
      [0, 0.43, 0.005, 0.145, 0.084],
      [0, 0.475, 0.005, 0.062, 0.058],
    ],
    { square: 2.3 },
  )
  c.as(MAT.leather, 0.5).lathe('#5a3a24', 0, 0.035, 0.004, [
    [0.15, 0],
    [0.158, 0.012],
    [0.15, 0.03],
  ])
}

/** A hand with fingers half closed, at 0, its fingers down. */
function hand(c: Clay, skin: Hue, s: number) {
  const p = flesh(c)
  p.ball(skin, 0, -0.045, 0, 0.034, 0.048, 0.044)
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.02
    p.skin(
      skin,
      [
        [0, -0.075, z, 0.0125],
        [-s * 0.006, -0.112, z * 1.1, 0.012],
        [-s * 0.02, -0.134 + Math.abs(i - 1.4) * 0.006, z * 1.1, 0.0085],
      ],
      { sides: 6 },
    )
  }
  p.skin(
    skin,
    [
      [0, -0.03, -0.034, 0.014],
      [-s * 0.008, -0.07, -0.058, 0.0125],
      [-s * 0.014, -0.094, -0.058, 0.009],
    ],
    { sides: 6 },
  )
}

export type Body = {
  root: T.Object3D
  hips: T.Object3D
  chest: T.Object3D
  head: T.Object3D
  /** Upper arm, lower arm. 0 is the left, 1 the right. */
  arms: [T.Object3D, T.Object3D][]
  legs: [T.Object3D, T.Object3D][]
}

/**
 * Somebody 1.7 m tall who stands on 0 and looks along -z. Joints: hips, chest,
 * head, arm0, fore0, leg0, shin0 and the same with 1 for the right side.
 */
export function folk(
  parent: T.Object3D | null,
  at: Triple,
  o: Look,
  extra?: (part: 'hand' | 'chest' | 'head', c: Clay, side: number) => void,
): Body {
  const lift = o.skates ? 0.1 : 0
  const root = limb(parent, ...at)
  const hips = limb(root, 0, 0.82 + lift, 0)
  hips.name = 'hips'
  const chest = limb(hips, 0, 0.02, 0, (c) => {
    trunk(c, o)
    extra?.('chest', c, 0)
  })
  chest.name = 'chest'
  const head = limb(chest, 0, 0.5, 0, (c) => {
    headOf(c, o)
    extra?.('head', c, 0)
  })
  head.name = 'head'
  const { skin, top, sleeves = 'short' } = o
  const arms: Body['arms'] = []
  const legs: Body['legs'] = []
  ;[-1, 1].forEach((s, i) => {
    const arm = limb(chest, s * 0.178, 0.405, 0, (c) => {
      if (sleeves !== 'none')
        cloth(c).skin(
          top,
          sleeves === 'long'
            ? [
                [-s * 0.03, 0.055, 0, 0.02],
                [-s * 0.012, 0.03, 0, 0.052],
                [0, -0.02, 0, 0.06],
                [0, -0.1, 0, 0.054],
                [0, -0.27, 0, 0.046],
              ]
            : [
                [-s * 0.03, 0.055, 0, 0.02],
                [-s * 0.012, 0.03, 0, 0.054],
                [0, -0.02, 0, 0.062],
                [0, -0.07, 0, 0.06],
                [0, -0.15, 0, 0.062],
              ],
        )
      flesh(c).skin(skin, [
        [0, 0.01, 0, 0.05],
        [0, -0.12, 0, 0.044],
        [0, -0.27, 0, 0.038],
      ])
    })
    arm.name = `arm${i}`
    const fore = limb(arm, 0, -0.27, 0, (c) => {
      const long = sleeves === 'long'
      ;(long ? cloth(c) : flesh(c)).skin(long ? top : skin, [
        [0, 0.02, 0, long ? 0.046 : 0.038],
        [0, -0.09, 0, long ? 0.044 : 0.04],
        [0, -0.23, 0, long ? 0.04 : 0.027],
      ])
      hand(c.at(0, -0.23, 0), skin, s)
      extra?.('hand', c.at(0, -0.29, 0), s)
    })
    fore.name = `fore${i}`
    arms.push([arm, fore])
    const kind = o.legs ?? 'long'
    const leg = limb(hips, s * 0.082, -0.02, 0, (c) => {
      const all = kind !== 'shorts'
      cloth(c).skin(
        o.pants,
        all
          ? [
              [0, 0.04, 0, 0.084, 0.098],
              [0, -0.16, 0, 0.07, 0.076],
              [0, -0.39, 0, 0.054, 0.058],
            ]
          : [
              [0, 0.04, 0, 0.086, 0.1],
              [0, -0.1, 0, 0.09, 0.096],
              [0, -0.21, 0, 0.09, 0.092],
            ],
      )
      if (!all)
        flesh(c).skin(skin, [
          [0, -0.1, 0, 0.066],
          [0, -0.26, 0, 0.056],
          [0, -0.4, 0, 0.046],
        ])
    })
    leg.name = `leg${i}`
    const shin = limb(leg, 0, -0.39, 0, (c) => {
      const ribs: Rib[] =
        kind === 'bell'
          ? [
              [0, 0.02, 0, 0.054],
              [0, -0.14, 0, 0.056],
              [0, -0.33, 0.01, 0.098, 0.12],
            ]
          : kind === 'shorts'
            ? [
                [0, 0.02, 0, 0.046],
                [0, -0.1, 0.012, 0.05],
                [0, -0.32, 0, 0.032],
              ]
            : [
                [0, 0.02, 0, 0.054],
                [0, -0.14, 0.006, 0.052],
                [0, -0.33, 0, 0.044],
              ]
      ;(kind === 'shorts' ? flesh(c) : cloth(c)).skin(
        kind === 'shorts' ? skin : o.pants,
        ribs,
      )
      shoe(c.at(0, -0.4, 0), o)
    })
    shin.name = `shin${i}`
    legs.push([leg, shin])
  })
  return { root, hips, chest, head, arms, legs }
}

/** Its sole lies at -0.01, or on wheels at -0.11. */
function shoe(c: Clay, { shoes, skates }: Look) {
  const hide = c.as(MAT.leather, 0.7)
  if (skates) {
    hide.skin(
      shoes,
      [
        [0, 0.17, 0.02, 0.05, 0.055],
        [0, 0.09, 0.02, 0.048, 0.056],
      ],
      { square: 2.4 },
    )
    c.as(MAT.cloth, 0.2).lathe('#ffffff', 0, 0.16, 0.02, [
      [0.052, 0],
      [0.062, 0.012],
      [0.052, 0.026],
    ])
  }
  hide.skin(
    shoes,
    [
      [0, 0.045, 0.075, 0.04, 0.046],
      [0, 0.048, 0.02, 0.05, 0.05],
      [0, 0.034, -0.08, 0.052, 0.036],
      [0, 0.026, -0.15, 0.036, 0.022],
    ],
    { square: 2.5 },
  )
  c.as(MAT.rubber, 0.3).skin(
    '#ffffff',
    [
      [0, 0, 0.085, 0.042, 0.011],
      [0, 0, 0, 0.053, 0.011],
      [0, 0, -0.1, 0.056, 0.011],
      [0, 0, -0.16, 0.036, 0.011],
    ],
    { square: 3 },
  )
  if (!skates) return
  c.as(MAT.metal, 0.9).soft('#dfe7ef', 0, -0.026, -0.03, 0.07, 0.03, 0.21, 0.01)
  for (const x of [-0.046, 0.046])
    for (const z of [0.05, -0.11])
      c.as(MAT.rubber, 0.7).disc(
        '#ffd23c',
        x,
        -0.072,
        z,
        0.038,
        0.034,
        'x',
        0.01,
      )
}
