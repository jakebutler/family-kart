// Bigfoot: hide and seek champion of the Cascades, four and a half metres tall.
import * as T from 'three'
import type { GpHazardPose } from '../../../../gp/types'
import {
  blend,
  brows,
  dig,
  egg,
  jaw,
  orbs,
  pill,
  twin,
} from '../../../cast/anatomy'
import { mane, pelt, throat } from '../../../cast/breed'
import {
  chain,
  type Clay,
  flesh,
  type Hue,
  limb,
  mix,
  mold,
  type Rib,
  rise,
  split,
  type Triple,
} from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import type { Frame } from '../../theme'
import {
  crowd,
  enliven,
  frame,
  glide,
  lerp,
  type Piece,
  shag,
  sleeve,
  stir,
  Trail,
  wave,
} from './beast'

const FUR = '#7d4b2a'
const DARK = '#4b2b1a'
const SUN = '#b47743'
const SKIN = '#b98560'
const SOLE = '#6d4a38'
const HIP = 1.72

/** Tangled and patchy, darker below and behind, bleached on the shoulders. */
function hide(x: number, y: number, z: number, h: number): Hue {
  const knots = wave(x * 7 + y * 3) * wave(y * 5 - z * 6 + 1) * 0.5
  const c = mix(
    mix(DARK, FUR, rise(0.6, 2.2, h + knots * 0.7)),
    SUN,
    rise(2.7, 3.7, h + knots) * 0.75,
  )
  return mix(c, DARK, rise(0.1, 0.7, z) * 0.35)
}

const form = blend(
  0.45,
  egg(0, 0.12, 0.06, 0.74, 0.55, 0.6),
  egg(0, 0.82, -0.06, 0.86, 0.86, 0.72),
  twin(egg(0.66, 1.5, 0.02, 0.56, 0.48, 0.5)),
  egg(0, 1.62, 0.26, 0.7, 0.5, 0.46),
)

function torso(f: { root: T.Object3D; torso: T.Object3D }) {
  flesh(
    [f.root, f.torso],
    (_x, y) => {
      const u = rise(0.1, 0.8, y)
      return [
        [0, 1 - u],
        [1, u],
      ]
    },
    (c) => {
      pelt(c, 0.12).sculpt(
        (x, y, z) => {
          // A paler front, as gorillas have it.
          const front = 1 - Math.hypot(x / 0.55, (y - 0.85) / 0.75)
          return z < -0.2
            ? split(
                hide(x, y, z, y + HIP),
                '#a8794f',
                front * 2.4 + wave(y * 17) * 0.2,
                undefined,
                1,
              )
            : hide(x, y, z, y + HIP)
        },
        form,
        [0, 0.85, 0],
        2.1,
        { fine: 0.85, pole: [0, 1, 0], front: 1 },
      )
      shag(
        c,
        (x, y, z) => hide(x, y, z, y + HIP + 0.1),
        form,
        [0, 0.8, 0],
        2.1,
        {
          n: 210,
          long: 0.5,
          wide: 0.075,
          lift: 0.26,
          // Long at the shoulders and the hem, short on his chest and belly.
          where: (x, y, z) => {
            // His head sits here.
            if (z < 0.2 && y > 1.5 && Math.abs(x) < 0.42) return 0
            if (y > 1.55) return 0.8
            const chest =
              z < -0.3 ? 1 - Math.hypot(x / 0.62, (y - 0.85) / 0.8) : -1
            return chest > 0
              ? 0
              : 0.62 +
                  0.5 * rise(0.5, -0.35, y) +
                  0.35 * rise(0.45, 0.9, Math.abs(x)) * rise(0.9, 1.4, y)
          },
        },
      )
    },
  )
}

/** A big soft hand. It hangs down from the wrist, with its palm to the back. */
function hand(c: Clay, s: number) {
  const p = c.as(MAT.skin, 0.25, 0, 0.3)
  p.sculpt(
    (_x, y, z) =>
      mix(SKIN, SOLE, rise(-0.02, 0.12, z) * 0.6 + rise(-0.3, -0.7, y) * 0.3),
    blend(
      0.1,
      egg(0, -0.2, 0, 0.24, 0.28, 0.15),
      ...[-1, 0, 1].map((k) =>
        pill([k * 0.13, -0.36, -0.01], [k * 0.17, -0.66, 0.09], 0.092, 0.075),
      ),
      pill([-0.18 * s, -0.12, -0.05], [-0.33 * s, -0.36, -0.1], 0.095, 0.08),
    ),
    [0, -0.26, 0],
    0.75,
    { fine: 1.02 },
  )
  for (const k of [-1, 0, 1])
    c.as(MAT.skin, 0.7).ball(
      '#4a352b',
      k * 0.17,
      -0.66,
      0.02,
      0.05,
      0.055,
      0.03,
    )
}

const ankle = blend(
  0.09,
  egg(0, 0.02, 0.2, 0.25, 0.22, 0.3),
  egg(0, 0, -0.32, 0.33, 0.19, 0.42),
)

/** The foot that he is known for. */
function foot(c: Clay, s: number) {
  c.as(MAT.skin, 0.25, 0, 0.3).sculpt(
    (_x, y, z) =>
      mix(SKIN, SOLE, rise(0.1, -0.1, y) * 0.8 + rise(0.2, 0.4, z) * 0.2),
    blend(
      0.09,
      egg(0, 0.02, 0.2, 0.25, 0.22, 0.3),
      egg(0, 0.0, -0.32, 0.33, 0.19, 0.42),
      ...[0, 1, 2, 3, 4].map((k) =>
        egg(
          s * (-0.27 + k * 0.135),
          -0.03 - k * 0.006,
          -0.79 + k * k * 0.018,
          0.105 - k * 0.012,
          0.12 - k * 0.012,
          0.15 - k * 0.014,
        ),
      ),
    ),
    [0, 0, -0.25],
    1.2,
    { fine: 1.02 },
  )
  for (let k = 0; k < 5; k++)
    c.as(MAT.skin, 0.75).ball(
      '#4a352b',
      s * (-0.27 + k * 0.135),
      0.035 - k * 0.004,
      -0.89 + k * k * 0.018,
      0.06 - k * 0.006,
      0.03,
      0.05,
    )
  shag(c, FUR, ankle, [0, 0.12, 0.05], 0.6, {
    n: 46,
    long: 0.3,
    wide: 0.045,
    fall: [0, -0.5, -1],
    lift: 0.2,
    where: (_x, y, z) => (y > 0.06 && z > -0.36 ? 1 : 0),
  })
}

/** How bare his face is: above 0 round the eyes, the nose and the mouth. */
const bare = (x: number, y: number, z: number) =>
  Math.min(1 - Math.hypot(x / 0.37, (y - 0.36) / 0.36), (-0.2 - z) * 4)
const skull = dig(
  0.1,
  blend(
    0.16,
    egg(0, 0.45, 0.02, 0.56, 0.58, 0.54),
    // The crest that no other ape has.
    egg(0, 0.9, 0.12, 0.3, 0.36, 0.36),
    twin(egg(0.26, 0.28, -0.24, 0.25, 0.26, 0.27)),
    egg(0, 0.18, -0.42, 0.32, 0.23, 0.22),
    pill([-0.3, 0.62, -0.42], [0.3, 0.62, -0.42], 0.1),
  ),
  twin(egg(0.2, 0.5, -0.6, 0.12, 0.11, 0.14)),
)

function face(f: ReturnType<typeof frame>) {
  mold(f.head, (c) => {
    pelt(c, 0.09).sculpt(
      (x, y, z) => {
        const b = bare(x, y, z)
        const nap = 1 - 0.95 * rise(-0.18, 0.12, b)
        return split(hide(x, y, z, y + 3.4), SKIN, b * 7, undefined, nap)
      },
      skull,
      [0, 0.42, 0],
      1.5,
      { fine: 1.02 },
    )
    // A broad flat nose.
    c.at(0, 0.3, -0.61)
      .as(MAT.skin, 0.5, 0, 0.5)
      .sculpt(
        '#6d4334',
        dig(
          0.03,
          blend(
            0.06,
            egg(0, 0.02, 0, 0.1, 0.09, 0.09),
            twin(egg(0.1, -0.03, 0.02, 0.075, 0.062, 0.075)),
          ),
          twin(egg(0.08, -0.07, -0.08, 0.04, 0.03, 0.05)),
        ),
        [0, 0, 0.02],
        0.34,
        { fine: 1.02 },
      )
    throat(c, 0.03, -0.44, 0.24, 0.2)
    // Upper teeth, with a gap.
    for (const x of [-0.13, -0.055, 0.055, 0.13])
      c.as(MAT.skin, 0.9).soft(
        '#fff4dc',
        x,
        0.06,
        -0.575 + Math.abs(x) * 0.18,
        0.066,
        0.075,
        0.04,
        0.016,
      )
    const tone = (x: number, y: number, z: number) => hide(x, y, z, y + 3.4)
    // Whiskers down his cheeks, and hair that he slept on.
    shag(c, tone, skull, [0, 0.42, 0], 1.4, {
      n: 150,
      long: 0.36,
      wide: 0.05,
      lift: 0.4,
      where: (x, y, z) =>
        bare(x, y, z) > -0.3 || y > 0.72 || y < -0.05 || z > 0.4 ? 0 : 1,
    })
    shag(c, tone, skull, [0, 0.42, 0], 1.4, {
      n: 150,
      long: 0.34,
      wide: 0.045,
      fall: [0.15, 0.35, 1],
      lift: 0.5,
      where: (x, y, z) => (y > 0.68 && bare(x, y, z) < -0.35 ? 1 : 0),
    })
  })
  const chin = jaw(
    f,
    [0, 0.06, -0.12],
    (c) => {
      c.as(MAT.fur, 0.3, 0.06).sculpt(
        (x, y, z) =>
          split(
            FUR,
            SKIN,
            Math.min((-0.22 - z) * 9, (y + 0.17) * 9),
            undefined,
            z < -0.24 && y > -0.15 ? 0.1 : 1,
          ),
        blend(
          0.1,
          egg(0, -0.1, -0.24, 0.3, 0.15, 0.25),
          egg(0, -0.05, 0.02, 0.36, 0.16, 0.2),
        ),
        [0, -0.08, -0.14],
        0.7,
        { fine: 0.82 },
      )
      for (const x of [-0.16, -0.055, 0.055, 0.16])
        c.as(MAT.skin, 0.9).soft(
          '#fff4dc',
          x,
          0.035,
          -0.4 + Math.abs(x) * 0.2,
          0.07,
          0.07,
          0.04,
          0.016,
        )
      c.as(MAT.skin, 0.75).ball('#d9707c', 0, 0.0, -0.2, 0.16, 0.05, 0.2)
      // A beard to be proud of.
      const beard = (_x: number, y: number) =>
        mix(SUN, FUR, rise(-0.2, -0.6, y))
      mane(
        c,
        beard,
        [0, 1].map((k) => ({
          n: 10 - k,
          long: 0.42 + k * 0.16,
          wide: 0.062,
          at: (u: number): Triple => [
            (u - 0.5) * (0.56 - k * 0.1),
            -0.14 - k * 0.05,
            -0.36 + k * 0.08 + Math.abs(u - 0.5) * 0.44,
          ],
          way: (u: number): Triple => [(u - 0.5) * 0.7, -1, -0.5 + k * 0.25],
        })),
        0.05,
      )
    },
    0.55,
  )
  orbs(f, {
    at: [0.205, 0.47, -0.46],
    r: 0.115,
    size: [1, 1.1, 0.8],
    iris: '#5fa845',
    big: 0.72,
    out: 0.24,
    lid: '#8f6247',
    rim: '#2a1812',
    skin: (c) => c.as(MAT.skin, 0.25),
    rest: 0.1,
  })
  brows(f, [0.215, 0.66, -0.55], 0.15, 0.055, DARK, {
    tilt: -0.1,
    mat: (c) => c.as(MAT.fur, 0.2, 0.05),
  })
  for (const s of [1, -1])
    mold(limb(f.head, 0.52 * s, 0.42, 0.04), (c) => {
      c.as(MAT.skin, 0.3).ball(SKIN, 0.03 * s, 0, 0, 0.06, 0.13, 0.09)
      c.as(MAT.skin, 0.3).ball(
        '#8a5a42',
        0.06 * s,
        0,
        -0.02,
        0.035,
        0.08,
        0.055,
      )
    })
  return chin
}

/** A nest on his head, and somebody who would rather have stayed in bed. */
function lodger(f: ReturnType<typeof frame>) {
  const nest = limb(f.head, 0.05, 1.27, 0.06, (c) => {
    const p = c.as(MAT.straw, 0.2)
    for (let i = 0; i < 4; i++)
      p.hoop(
        ['#a5814c', '#8a6a3c', '#b8935c', '#94733f'][i],
        0,
        i * 0.045,
        0,
        0.2 + i * 0.022,
        0.045,
        { x: (i % 2) * 0.14 - 0.07, z: i * 0.05 },
      )
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      p.rod(
        '#c9a468',
        [Math.cos(a) * 0.2, 0.08, Math.sin(a) * 0.2],
        [Math.cos(a + 1) * 0.36, 0.12 + (i % 3) * 0.05, Math.sin(a + 1) * 0.36],
        0.011,
        0.006,
        4,
      )
    }
  })
  const bird = limb(nest, 0, 0.14, 0, (c) => {
    c.as(MAT.fur, 0.3, 0.012).sculpt(
      (_x, y, z) =>
        split(
          '#3f8fd8',
          y < 0.05 ? '#f08a4a' : '#3f8fd8',
          z < -0.02 ? (0.09 - y) * 20 : -1,
        ),
      blend(
        0.05,
        egg(0, 0.04, 0.02, 0.12, 0.12, 0.15),
        egg(0, 0.19, -0.05, 0.1, 0.1, 0.1),
      ),
      [0, 0.1, 0],
      0.4,
    )
    c.as(MAT.skin, 0.5).skin(
      '#ffb52e',
      [
        [0, 0.19, -0.13, 0.03, 0.025],
        [0, 0.175, -0.21, 0, 0],
      ],
      { steps: 3, sides: 6 },
    )
    for (const s of [1, -1])
      c.at(s * 0.055, 0.215, -0.115, { y: -s * 0.4 }).eye(
        '#1d1a22',
        '#ffffff',
        0.026,
        0.9,
      )
  })
  bird.name = 'bird'
}

/** Two branches, which nobody can see through. */
function hiding(c: Clay, s: number) {
  c.as(MAT.wood, 0.2).skin(
    '#6d4a30',
    [
      [0, -0.5, 0.05, 0.05],
      [0.05 * s, 0.4, -0.05, 0.045],
      [-0.05 * s, 1.5, -0.1, 0.025],
    ],
    { steps: 6, sides: 8 },
  )
  const p = c.as(MAT.feather, 0.2)
  for (let i = 0; i < 26; i++) {
    const u = i / 26
    const a = i * 2.4
    const y = 0.2 + u * 1.45
    const r = 0.3 + 0.24 * Math.sin(u * 3)
    const at: Triple = [Math.cos(a) * 0.08, y, Math.sin(a) * 0.08]
    p.skin(
      (v) => mix(i % 3 ? '#3f7a34' : '#5f9a3f', '#8fc257', v),
      [
        [...at, 0.02, 0.008],
        [
          at[0] + Math.cos(a) * r * 0.5,
          y + 0.06,
          at[2] + Math.sin(a) * r * 0.5,
          0.12,
          0.01,
        ],
        [at[0] + Math.cos(a) * r, y + 0.02, at[2] + Math.sin(a) * r, 0, 0],
      ],
      {
        steps: 4,
        sides: 6,
        flat: true,
        across: [-Math.sin(a), 0.3, Math.cos(a)],
      },
    )
  }
}

type Limb = [T.Group, T.Group]
type Parts = {
  f: ReturnType<typeof frame>
  arms: { s: number; bones: Limb; hand: T.Group; twig: T.Group }[]
  legs: { s: number; bones: Limb; foot: T.Group }[]
  medal: T.Group
  bird: T.Object3D
}

type Kit = Pick<Parts, 'f' | 'arms' | 'legs'>
const kitOf = (root: T.Object3D) => root.userData.kit as Kit

/** He is built bone by bone, with a pause after each. */
const BODY: Piece[] = [
  (root) => {
    const f = frame(root, [0, HIP, 0], [1.86, -0.34])
    root.userData.kit = { f, arms: [], legs: [] } satisfies Kit
    torso(f)
  },
  (root) => face(kitOf(root).f),
  (root) => lodger(kitOf(root).f),
  ...[1, -1].flatMap((s): Piece[] => [
    (root) => {
      const { f, arms } = kitOf(root)
      const line: Triple[] = [
        [0, 0, 0],
        [0.3 * s, -1.02, 0.06],
        [0.24 * s, -1.98, -0.16],
      ]
      const bones = chain(f.torso, [0.98 * s, 1.52, 0], line, (c) => {
        const ribs: Rib[] = [
          [-0.2 * s, 0.14, 0, 0.3],
          [0, 0.02, 0, 0.42],
          [0.16 * s, -0.5, 0.04, 0.36],
          [0.3 * s, -1.02, 0.06, 0.28],
          [0.29 * s, -1.4, -0.03, 0.31],
          [0.24 * s, -1.98, -0.16, 0.2],
          [0.24 * s, -2.06, -0.17, 0],
        ]
        pelt(c, 0.1).skin((_u, _a, x, y, z) => hide(x, y, z, y + 3.3), ribs, {
          steps: 13,
          sides: 14,
        })
        sleeve(c, (x, y, z) => hide(x, y, z, y + 3.1), ribs.slice(1, 6), {
          n: 120,
          long: 0.42,
          wide: 0.062,
          lift: 0.3,
          // Longest behind and outside, as an orangutan's is.
          where: (x, _y, z) => 0.6 + 0.5 * rise(-0.1, 0.3, z + x * s * 0.5),
        })
      }) as Limb
      const palm = limb(bones[1], -0.06 * s, -0.96, -0.22, (c) => hand(c, s))
      const twig = limb(palm, 0, -0.42, 0, (c) =>
        hiding(c.at(0, 0, 0, {}, 1.35), s),
      )
      twig.name = s > 0 ? 'twigR' : 'twigL'
      arms.push({ s, bones, hand: palm, twig })
    },
    (root) => {
      const { f, legs } = kitOf(root)
      const bones = chain(
        f.root,
        [0.42 * s, 0, 0],
        [
          [0, 0, 0],
          [0.05 * s, -0.78, -0.1],
          [0.02 * s, -1.5, 0.06],
        ],
        (c) => {
          const ribs: Rib[] = [
            [0, 0.24, 0.04, 0.3],
            [0, 0, 0, 0.46],
            [0.04 * s, -0.45, -0.05, 0.4],
            [0.05 * s, -0.8, -0.1, 0.32],
            [0.04 * s, -1.1, 0, 0.33],
            [0.02 * s, -1.46, 0.06, 0.25],
            [0.02 * s, -1.52, 0.06, 0],
          ]
          const tone = (x: number, y: number, z: number) =>
            hide(x, y, z, y + 1.4)
          pelt(c, 0.1).skin((_u, _a, x, y, z) => tone(x, y, z), ribs, {
            steps: 12,
            sides: 14,
          })
          sleeve(c, tone, ribs.slice(1, 6), {
            n: 90,
            long: 0.36,
            wide: 0.062,
            lift: 0.24,
          })
        },
      ) as Limb
      const sole = limb(bones[1], -0.03 * s, -0.72, 0.14, (c) => foot(c, s))
      legs.push({ s, bones, foot: sole })
    },
  ]),
  (root) => {
    const { f, arms, legs } = kitOf(root)
    const medal = limb(f.torso, 0, 1.46, -0.6, (c) => {
      // The ribbon goes round his neck. The medal is real gold.
      for (const s of [1, -1])
        c.as(MAT.cloth, 0.5).skin(
          '#d8342c',
          [
            [0.42 * s, 0.4, 0.28, 0.05, 0.012],
            [0.24 * s, 0.1, -0.06, 0.05, 0.012],
            [0.02 * s, -0.42, -0.16, 0.045, 0.012],
          ],
          { steps: 7, sides: 6 },
        )
      const p = c.at(0, -0.6, -0.17, { x: 0.16 })
      p.as(MAT.metal, 0.9).disc('#ffc83a', 0, 0, 0, 0.23, 0.06, 'z')
      p.as(MAT.metal, 0.85).hoop('#e09a1e', 0, 0, -0.03, 0.2, 0.024, {
        x: Math.PI / 2,
      })
      // A footprint, of course.
      p.as(MAT.metal, 0.6).ball('#a86a12', 0, -0.03, -0.035, 0.06, 0.09, 0.016)
      for (let i = 0; i < 4; i++)
        p.as(MAT.metal, 0.6).ball(
          '#a86a12',
          -0.05 + i * 0.034,
          0.09 - i * 0.008,
          -0.035,
          0.016,
          0.022,
          0.012,
        )
    })
    const bird = root.getObjectByName('bird')!
    root.userData.parts = { f, arms, legs, medal, bird } satisfies Parts
    enliven(root, f)
  },
]

export const bigfoot = crowd(BODY, 1, 2.2)

// ---- The run home ----------------------------------------------------------------

const NEEDLE = ['#1f5a3a', '#2b7048', '#3a8452']
const BULBS = ['#ffd24a', '#ff5a4d', '#6fd0ff', '#ffffff', '#8fe37a']

/** The town's Christmas tree, along the z axis: butt in front, tip behind. */
function fir(c: Clay) {
  const [z0, z1] = [-1.2, 5.6]
  c.as(MAT.wood, 0.3).rod('#6d4329', [0, 0, z0], [0, 0, 1], 0.17, 0.15)
  c.as(MAT.wood, 0.3).disc('#e2b680', 0, 0, z0 - 0.01, 0.168, 0.02, 'z')
  c.as(MAT.wood, 0.3).disc('#b98350', 0, 0, z0 - 0.025, 0.08, 0.02, 'z')
  // Tiers of boughs that the run bends back.
  const tiers = 8
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    const from = 0.15 + u * (z1 - 0.5)
    const r = 1.02 * (1 - u) ** 0.85 + 0.14
    const ribs: Rib[] = [
      // Hollow below, as boughs are.
      [0, 0, from + 0.3, r * 0.2],
      [0, 0, from - 0.02, r * 0.92],
      [0, 0, from + 0.12, r],
      [0, 0, from + 0.75, r * 0.52],
      [0, 0, from + 1.25, r * 0.16],
    ]
    c.as(MAT.cloth, 0.5).skin(NEEDLE[i % 3], ribs, {
      straight: true,
      sides: 16,
      across: [1, 0, 0],
    })
    const many = Math.round(20 - 8 * u)
    for (let k = 0; k < many; k++) {
      const a = (k / many) * Math.PI * 2 + i
      const long = 0.42 + 0.22 * Math.abs(wave(k * 5.1 + i))
      const [x, y] = [Math.cos(a), Math.sin(a)]
      c.as(MAT.cloth, 0.5).skin(
        NEEDLE[(k + i) % 3],
        [
          [x * r * 0.62, y * r * 0.62, from + 0.5, 0.2 * r + 0.04, 0.05],
          [x * r * 0.98, y * r * 0.98, from + 0.12, 0.16 * r + 0.04, 0.04],
          [x * (r + long * 0.5), y * (r + long * 0.5), from - 0.02, 0.05, 0.02],
          [x * (r + long * 0.8), y * (r + long * 0.8), from + 0.12, 0, 0],
        ],
        { straight: true, sides: 4, across: [-y, x, 0] },
      )
    }
  }
}

/** Lights and a star, which nobody took off before he left with it. */
function trimmings(c: Clay) {
  for (let i = 0; i < 34; i++) {
    const u = (i + 0.5) / 34
    const r = 1.1 * (1 - u) ** 0.85 + 0.18
    const a = i * 1.35
    c.as(MAT.glow, 0.85).ball(
      BULBS[i % 5],
      Math.cos(a) * r,
      Math.sin(a) * r,
      0.25 + u * 5.1,
      0.1,
    )
  }
  const p = c.at(0, 0, 6.1, { x: Math.PI / 2 }, 1.25)
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2
    p.as(MAT.glow, 0.9).skin(
      '#ffd24a',
      [
        [0, 0, 0, 0.2, 0.12],
        [Math.sin(a) * 0.26, 0, Math.cos(a) * 0.26, 0.11, 0.07],
        [Math.sin(a) * 0.52, 0, Math.cos(a) * 0.52, 0, 0],
      ],
      { straight: true, sides: 4, across: [Math.cos(a), 0, -Math.sin(a)] },
    )
  }
}

/** The same fellow, late, with a tree on his shoulder. */
export const runner = crowd(
  [
    ...BODY,
    (root) => {
      const { f } = kitOf(root)
      const load = limb(f.torso, 1.08, 2.14, 0, fir)
      root.userData.load = load
      limb(load, 0, 0, 0, trimmings)
    },
  ],
  0.9,
  2.2,
)

/** Metres of road for a left and a right step together. */
const BOUND = 11

/**
 * Runs for it, `far` metres into his run. `warn` is 0 to 1 while he gets ready,
 * and `air` is how high he leaps.
 */
export function sprint(
  o: T.Object3D,
  f: Frame,
  m: { far: number; warn: number; air: number; hurt: number },
) {
  const { f: fig, arms, legs, medal, bird } = o.userData.parts as Parts
  const load = o.userData.load as T.Object3D
  const trails = (o.userData.trails ??= {
    go: new Trail(),
    jump: new Trail(),
    look: new Trail(),
    tail: new Trail(),
  }) as Record<'go' | 'jump' | 'look' | 'tail', Trail>
  const { t, dt } = f
  const go = trails.go.to(m.warn < 1 && m.far <= 0 ? 0 : 1, dt, 10)
  const jump = trails.jump.to(+(m.air > 0.4), dt, 12)
  const run = go * (1 - jump)
  const a = (m.far / BOUND) * Math.PI * 2
  // Now and then he looks back over his shoulder, as in the famous film.
  const back = trails.look.to(
    +(go > 0.5 && (m.far % 58) / 58 > 0.42 && (m.far % 58) / 58 < 0.78),
    dt,
    7,
  )
  const pant = (1 - go) * Math.abs(wave(t * 9)) * 0.08
  legs.forEach(({ s, bones, foot }, i) => {
    const b = a + (s > 0 ? 0 : Math.PI)
    const thigh =
      run * (0.3 + 0.98 * wave(b)) +
      jump * (s > 0 ? 1.15 : -0.55) +
      (1 - go) * 0.45
    const knee =
      -run * (0.3 + 1.35 * Math.max(0, wave(b + 2))) -
      jump * (s > 0 ? 1.2 : 0.8) -
      (1 - go) * 0.85
    bones[0].rotation.set(thigh, 0, s * 0.05)
    bones[1].rotation.set(knee, 0, 0)
    foot.rotation.x =
      -(thigh + knee) * (0.75 - 0.5 * jump) - run * 0.35 * wave(b + 2.4)
    void i
  })
  arms.forEach(({ s, bones, hand, twig }) => {
    twig.visible = false
    if (s > 0) {
      // This one holds the tree.
      bones[0].rotation.set(1.18, 0, 0.12)
      bones[1].rotation.set(1.55, 0, 0)
      hand.rotation.set(0.5, 0, 0)
      return
    }
    const b = a + (s > 0 ? Math.PI : 0)
    bones[0].rotation.set(
      run * (0.1 - 1.05 * wave(b + Math.PI)) + jump * 2.6 + (1 - go) * 0.3,
      0,
      s * (0.12 + jump * 0.5 + m.hurt * 0.8),
    )
    bones[1].rotation.set(run * 1.35 + jump * 0.3 + (1 - go) * 0.7, 0, 0)
    hand.rotation.set(-0.2, 0, 0)
  })
  const hop = Math.abs(wave(a + 0.9)) * 0.42 * run
  fig.root.position.y = HIP - 0.12 * run + hop - (1 - go) * 0.22 + pant
  const lean = 0.3 * run + 0.1 * jump + (1 - go) * 0.2
  fig.torso.rotation.set(
    -lean,
    0.2 * wave(a) * run - back * 0.5,
    0.06 * wave(a) * run,
  )
  fig.head.rotation.set(
    lean * 0.9,
    -0.2 * wave(a) * run - back * 1.05,
    m.hurt * 0.3 * wave(t * 16),
  )
  // The tree stays level, more or less, and its tip whips after each step.
  const whip = trails.tail.to(hop - 0.2 - m.air * 0.05, dt, 9)
  load.rotation.set(
    // Up and to the side, so that his friends behind him see where he goes.
    lean - 0.2 - whip * 0.32,
    back * 0.5 + 0.3 + 0.05 * wave(a),
    0.3 * wave(a * 0.5) * run,
  )
  load.position.y = 2.12 + hop * 0.08
  medal.rotation.z = 0.5 * wave(a) * run
  medal.rotation.x = hop
  bird.position.y = 0.14 + hop * 0.35
  bird.rotation.y = wave(t * 1.3) * 0.8
  stir(o, t, {
    gape: 0.35 + 0.35 * jump + m.hurt * 0.4,
    joy: 0.75,
    woe: m.hurt,
    look: 0,
  })
}

type Mind = {
  still: Trail
  hide: Trail
  peek: Trail
  last: number
  side: number
  hurt: number
  swing: Trail
  sway: Trail
}

const upright = new T.Quaternion()
const tilted = new T.Quaternion()
const lean3 = new T.Euler()

/**
 * Moves him. `ring` is how far the ring from his last stamp has run, 0 to 1,
 * or -1 if he does not stamp.
 */
export function stalk(
  o: T.Object3D,
  p: GpHazardPose,
  f: Frame,
  m: { far: number },
  ring: number,
) {
  const { f: fig, arms, legs, medal, bird } = o.userData.parts as Parts
  const mind = (o.userData.mind ??= {
    still: new Trail(),
    hide: new Trail(),
    peek: new Trail(),
    swing: new Trail(),
    sway: new Trail(),
    last: 0,
    side: 0,
    hurt: 0,
  }) as Mind
  const { t, dt } = f
  const still = mind.still.to(
    +(p.active && Math.abs(p.lateral - 3) < 0.01),
    dt,
    9,
  )
  const hidden = mind.hide.to(+(!p.cue && !p.active), dt, 6)
  const warn = p.cue ? 1 : 0
  const hurt = (mind.hurt = Math.max(
    f.struck?.(p.id) ?? 0,
    mind.hurt - dt / 1.2,
  ))
  // ---- Walking: long, loose steps, bent knees and swinging arms.
  const gait = m.far * 1.35
  const walk = (1 - still) * +p.active
  const rot = {
    legs: [0, 0],
    knees: [0, 0],
    feet: [0, 0],
    arms: [0, 0],
    elbows: [0.25, 0.25],
    out: [0, 0],
  }
  let up = 0
  let lean = 0.1 * walk
  let roll = 0
  let twist = 0
  legs.forEach(({ s }, i) => {
    const a = gait + (s > 0 ? 0 : Math.PI)
    rot.legs[i] += wave(a) * 0.62 * walk + 0.12 * walk
    rot.knees[i] -= (0.35 + 0.75 * Math.max(0, wave(a + 1.9))) * walk
    rot.feet[i] += (0.2 + 0.3 * wave(a + 2.6)) * walk
    rot.arms[i] -= wave(a - 0.25) * 0.66 * walk
    rot.elbows[i] += (0.2 + 0.25 * wave(a + 2.4)) * walk
  })
  up += (Math.abs(wave(gait)) * 0.12 - 0.1) * walk
  twist += wave(gait) * 0.16 * walk
  roll += wave(gait) * 0.05 * walk
  // ---- Stamping: he draws himself up, lifts one foot, and lets it fall.
  if (ring >= 0 && still > 0.02) {
    const lift = glide(0.3, 0.86, ring) * (1 - glide(0.93, 1, ring))
    const land = ring < 0.3 ? Math.exp(-ring * 14) : 0
    if (ring < mind.last - 0.5) mind.side = 1 - mind.side
    mind.last = ring
    const { side } = mind
    rot.legs[side] += lift * 1.25 * still
    rot.knees[side] -= lift * 1.35 * still
    rot.legs[1 - side] -= land * 0.1 * still
    for (let i = 0; i < 2; i++) {
      rot.knees[i] -= land * 0.55 * still
      rot.legs[i] += land * 0.3 * still
      rot.arms[i] += (lerp(1.5, 2.75, lift) - land * 1.1) * still
      rot.elbows[i] += (0.55 - lift * 0.35 + land * 0.3) * still
      rot.out[i] += (0.45 + 0.2 * lift) * still
    }
    up += (lift * 0.1 - land * 0.36) * still
    lean += (-0.16 * lift + 0.3 * land) * still
    roll += (side ? 1 : -1) * 0.13 * lift * still
    bird.position.y =
      0.14 + Math.max(0, wave(Math.min(1, ring * 2.2) * Math.PI)) * 0.34 * still
    stir(o, t, { gape: 0.25 + 0.75 * lift, joy: 0.2, squint: land, look: 0 })
  } else {
    bird.position.y = 0.14 + Math.abs(wave(t * 3)) * 0.02 - hidden * 0.05
    // The look over his shoulder that made him famous.
    stir(o, t, {
      gape: warn * 0.35 + hurt * 0.9,
      joy: (1 - hidden) * 0.35,
      woe: hurt,
      look: walk * 0.9,
    })
  }
  bird.rotation.y = wave(t * 1.3) * 0.8
  // ---- Hidden behind two twigs, which he shakes now and then.
  const rustle = hidden * Math.max(0, wave(t * 0.9)) * wave(t * 17) * 0.05
  const peek = mind.peek.to(
    Math.max(warn, hidden * +(wave(t * 0.7) > 0.55)),
    dt,
    7,
  )
  const wind = warn * (0.5 + 0.5 * wave(t * 9))
  arms.forEach(({ s, bones, hand, twig }, i) => {
    twig.visible = hidden > 0.35
    const open = peek * 0.5
    bones[0].rotation.set(
      rot.arms[i] + hidden * 0.95 + warn * 1.1 + rustle,
      0,
      s * (rot.out[i] + 0.06 + warn * 0.3 + hurt * 0.9 + hidden * (open - 0.1)),
    )
    bones[1].rotation.set(
      rot.elbows[i] + hidden * 1.5 + warn * (0.8 + 0.25 * wind),
      -s * hidden * 0.5,
      0,
    )
    hand.rotation.set(
      -0.15 - hidden * 0.6 + 0.2 * wave(t * 2 + i),
      0,
      s * (warn * 0.4 * wave(t * 11)),
    )
  })
  legs.forEach(({ s, bones, foot }, i) => {
    const crouch = hidden * 0.55 + warn * (0.25 + 0.1 * wind)
    bones[0].rotation.set(rot.legs[i] + crouch, 0, s * (0.06 + 0.12 * still))
    bones[1].rotation.set(
      rot.knees[i] - crouch * 1.9,
      0,
      -s * (0.06 + 0.12 * still),
    )
    foot.rotation.x =
      rot.feet[i] - rot.legs[i] - rot.knees[i] * 1 + crouch * 0.9
  })
  fig.root.position.y = HIP + up - hidden * 0.2 - warn * 0.07
  fig.torso.rotation.set(
    -lean - hidden * 0.12 - warn * 0.12,
    twist,
    roll + mind.sway.to(hidden * peek * 0.16, dt, 5),
  )
  // He watches the karts. Walking, he turns his head to the camera.
  fig.head.rotation.set(
    0.1 + lean * 0.8 + hidden * 0.06 - wave(gait * 2) * 0.04 * walk,
    -twist + (o.userData.look ?? 0) * (walk + hidden * 0.4 + warn * 0.6),
    -roll * 0.6 + hidden * peek * 0.2 + hurt * 0.3 * wave(t * 16),
  )
  medal.rotation.z =
    mind.swing.to(-roll * 2 - twist, dt, 5) + 0.05 * wave(t * 3)
  medal.rotation.x = Math.max(0, up) * 1.4
  // The twigs stay upright, however he holds them.
  if (hidden > 0.35) {
    o.updateWorldMatrix(true, false)
    o.getWorldQuaternion(upright)
    for (const { s, hand, twig } of arms) {
      hand.updateWorldMatrix(true, false)
      tilted.setFromEuler(
        lean3.set(0.1, 0, s * (0.05 - peek * 0.35) + rustle * 3),
      )
      hand.getWorldQuaternion(twig.quaternion).invert()
      twig.quaternion.multiply(upright).multiply(tilted)
    }
  }
}
