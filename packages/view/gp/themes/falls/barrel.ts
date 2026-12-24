// Every eight seconds a beaver goes over the great falls in a barrel. He has
// goggles, a scarf, and no second thoughts.
import * as T from 'three'
import { blend, brows, egg, jaw, orbs, paw, twin } from '../../../cast/anatomy'
import { pelt, snout } from '../../../cast/breed'
import {
  chain,
  type Clay,
  limb,
  mix,
  mold,
  rise,
  split,
} from '../../../cast/clay'
import { ear } from '../../../cast/figure'
import { MAT } from '../../../cast/mats'
import { creature, enliven, frame, stir, wave } from './beast'

const FUR = '#7d4f30'
const DARK = '#50301d'
const PALE = '#cf9f6c'

type Diver = {
  f: ReturnType<typeof frame>
  arms: { s: number; bones: T.Group[] }[]
  scarf: T.Group[]
}

/** Staves with a belly, four hoops, and what somebody painted on the side. */
function cask(c: Clay) {
  const line: [number, number][] = [
    [0.74, -1.12],
    [0.8, -1.1],
    [0.97, -0.6],
    [1.04, 0],
    [0.99, 0.5],
    [0.86, 0.98],
    [0.8, 1],
    [0.78, 0.94],
    [0.86, 0.5],
    [0.8, 0.3],
    [0, 0.28],
  ]
  c.as(MAT.wood, 0.35).lathe('#b0713f', 0, 0, 0, line, undefined, 44)
  c.as(MAT.wood, 0.3).disc('#8f5a34', 0, -1.06, 0, 0.76, 0.06, 'y', 0.01, 30)
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2
    const at = (r: number, y: number): [number, number, number, number] => [
      Math.cos(a) * r,
      y,
      Math.sin(a) * r,
      0.012,
    ]
    c.as(MAT.wood, 0.1).skin(
      '#5d3a22',
      [
        at(0.8, -1.09),
        at(0.972, -0.6),
        at(1.042, 0),
        at(0.992, 0.5),
        at(0.862, 0.97),
      ],
      { steps: 10, sides: 4 },
    )
  }
  for (const [y, r] of [
    [-0.84, 0.91],
    [-0.42, 1.01],
    [0.36, 1.02],
    [0.76, 0.93],
  ])
    c.as(MAT.metal, 0.7).lathe(
      '#5f6a78',
      0,
      y,
      0,
      [
        [r - 0.03, -0.075],
        [r + 0.03, -0.07],
        [r + 0.03, 0.07],
        [r - 0.03, 0.075],
      ],
      undefined,
      40,
    )
  // A red heart with a plaster on it.
  const sign = c.at(0, -0.04, -1.05)
  const RED = '#e8402f'
  for (const s of [1, -1])
    sign
      .as(MAT.paint, 0.6)
      .ball(RED, s * 0.13, 0.08, 0.02, 0.19, 0.18, 0.04, { z: s * 0.6 })
  sign
    .as(MAT.paint, 0.6)
    .ball(RED, 0, -0.09, 0.02, 0.17, 0.2, 0.04, { z: Math.PI / 4 })
  sign
    .as(MAT.cloth, 0.2)
    .soft('#f2cfa0', 0.1, 0.06, -0.03, 0.3, 0.1, 0.03, 0.012, { z: 0.7 })
}

export const barrel = (far: boolean) =>
  creature(far, () => {
    const root = new T.Group()
    const spot = limb(root, 0, 0, 0)
    mold(spot, cask)
    const f = frame(limb(spot, 0, 0.72, 0), [0, 0, 0], [0.62, -0.06])
    mold(f.torso, (c) => {
      pelt(c, 0.05).sculpt(
        (_x, y, z) =>
          mix(
            mix(FUR, DARK, rise(0, 0.4, z) * 0.6),
            PALE,
            rise(-0.2, -0.42, z) * rise(0.6, 0.2, y) * 0.8,
          ),
        blend(
          0.16,
          egg(0, 0.05, 0, 0.55, 0.5, 0.5),
          egg(0, 0.4, 0, 0.42, 0.34, 0.38),
        ),
        [0, 0.2, 0],
        1,
      )
      c.as(MAT.knit, 0.2, 0, 0.3).hoop('#e8402f', 0, 0.6, -0.02, 0.33, 0.1)
      c.as(MAT.knit, 0.2, 0, 0.3).hoop('#fff3dc', 0, 0.68, -0.02, 0.31, 0.05)
    })
    mold(f.head, (c) => {
      pelt(c, 0.045).sculpt(
        (x, y, z) =>
          split(
            mix(FUR, DARK, rise(0.05, 0.4, z)),
            PALE,
            z < -0.14 ? (1 - Math.hypot(x / 0.25, (y - 0.1) / 0.17)) * 7 : -1,
          ),
        blend(
          0.1,
          egg(0, 0.26, 0, 0.39, 0.36, 0.36),
          twin(egg(0.15, 0.1, -0.24, 0.17, 0.14, 0.17)),
          egg(0, 0.18, -0.3, 0.13, 0.1, 0.14),
        ),
        [0, 0.22, 0],
        0.9,
        { fine: 1.4 },
      )
      snout(c, '#1d1518', 0, 0.24, -0.43, 0.075, 0.9)
      // The teeth that made this barrel.
      for (const s of [1, -1])
        c.as(MAT.skin, 0.85).soft(
          '#ffb347',
          s * 0.055,
          -0.03,
          -0.37,
          0.1,
          0.2,
          0.045,
          0.02,
        )
      // Goggles, pushed up on a leather cap.
      c.as(MAT.leather, 0.5).lathe(
        '#7a4a26',
        0,
        0.3,
        0.03,
        [
          [0.41, 0.02],
          [0.4, 0.14],
          [0.31, 0.29],
          [0.14, 0.37],
          [0, 0.385],
        ],
        { x: 0.12 },
        30,
      )
      c.as(MAT.leather, 0.5).hoop('#54301a', 0, 0.42, 0.02, 0.4, 0.035, {
        x: 0.1,
      })
      for (const s of [1, -1]) {
        const x = s * 0.16
        c.as(MAT.metal, 0.9).hoop('#d9b04a', x, 0.5, -0.33, 0.125, 0.03, {
          x: Math.PI / 2 - 0.5,
        })
        c.as(MAT.glass, 1).ball('#9fe6ff', x, 0.5, -0.33, 0.115, 0.11, 0.05, {
          x: -0.5,
        })
      }
    })
    jaw(
      f,
      [0, 0.02, -0.1],
      (c) => {
        pelt(c, 0.025).sculpt(
          PALE,
          blend(0.05, egg(0, -0.05, -0.17, 0.14, 0.075, 0.15)),
          [0, -0.05, -0.16],
          0.4,
        )
        c.as(MAT.skin, 0.6).ball('#7a2430', 0, 0, -0.18, 0.1, 0.03, 0.11)
      },
      0.55,
    )
    orbs(f, {
      at: [0.15, 0.3, -0.3],
      r: 0.08,
      size: [1, 1.15, 0.8],
      iris: '#5a3416',
      big: 0.85,
      out: 0.4,
      lid: FUR,
      rim: '#1a0f0a',
      rest: 0,
    })
    brows(f, [0.15, 0.415, -0.325], 0.07, 0.022, DARK)
    for (const s of [1, -1])
      ear(f, s, {
        at: [0.34, 0.44, 0.08],
        tall: 0.11,
        wide: 0.09,
        lean: [0.5, 0, 0],
        back: FUR,
        inner: '#c98a72',
        hair: PALE,
        round: 0.8,
        thick: 0.04,
        fur: 0.03,
      })
    const arms = [1, -1].map((s) => ({
      s,
      bones: chain(
        f.torso,
        [0.4 * s, 0.42, 0],
        [
          [0, 0, 0],
          [0.16 * s, -0.26, 0],
          [0.16 * s, -0.56, -0.04],
        ],
        (c) => {
          pelt(c, 0.04).skin(
            (u) => mix(FUR, DARK, u * 0.8),
            [
              [-0.06 * s, 0.05, 0, 0.12],
              [0.04 * s, 0, 0, 0.145],
              [0.16 * s, -0.26, 0, 0.12],
              [0.16 * s, -0.5, -0.03, 0.1],
              [0.16 * s, -0.6, -0.04, 0],
            ],
            { steps: 12, sides: 12 },
          )
          paw(c.at(0.16 * s, -0.6, -0.05, { x: -1.4 }), DARK, 0.12, {
            claw: '#efe3c8',
            fur: 0.02,
          })
        },
      ) as T.Group[],
    }))
    const scarf = chain(
      f.torso,
      [0.1, 0.6, 0.28],
      [
        [0, 0, 0],
        [0, 0.05, 0.4],
        [0, 0.05, 0.8],
      ],
      (c) =>
        c.as(MAT.knit, 0.2, 0, 0.3).skin(
          (u) => ((u * 7) % 2 < 1 ? '#e8402f' : '#fff3dc'),
          [
            [0, 0, -0.05, 0.12, 0.04],
            [0, 0.05, 0.4, 0.14, 0.03],
            [0, 0.05, 0.8, 0.16, 0.025],
            [0, 0.05, 1.15, 0.17, 0.02],
            [0, 0.05, 1.17, 0],
          ],
          { steps: 28, sides: 8 },
        ),
    ) as T.Group[]
    spot.userData.parts = { f, arms, scarf } satisfies Diver
    enliven(spot, f)
    return root
  })

/** `drop` runs from 0 at the lip to 1 at the water, `float` counts seconds. */
export function dare(o: T.Object3D, t: number, drop: number, float: number) {
  const { f, arms, scarf } = o.userData.parts as Diver
  const falls = drop > 0 && !float ? 1 : 0
  // He ducks when he lands, and comes up with both arms in the air.
  const dive = float ? Math.exp(-float * 2.4) : 0
  f.root.position.y = -0.75 * dive + 0.06 * falls * wave(t * 21)
  f.torso.rotation.set(0.12 * falls, 0, 0.08 * wave(t * 6))
  f.head.rotation.set(
    0.2 * falls - 0.1,
    0.35 * wave(t * 1.7) * (1 - falls),
    0.1 * wave(t * 5),
  )
  for (const { s, bones } of arms) {
    const up = falls || float ? 2.75 : 1.2
    const flap = 0.35 + 0.22 * wave(t * 11 + s)
    bones[0].rotation.set(up * (1 - dive), 0, s * flap)
    bones[1].rotation.set(0.25, 0, s * 0.35 * wave(t * 11 - 0.7 + s))
  }
  scarf.forEach((j, i) => {
    const lift = 0.9 * falls - 0.5 * (1 - falls)
    j.rotation.set(lift + 0.3 * wave(t * 13 - i), 0.3 * wave(t * 9 - i), 0)
  })
  stir(o, t, { joy: 1, gape: 0.35 + 0.6 * falls, squint: 0.8 * dive })
}
