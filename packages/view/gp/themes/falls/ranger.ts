// Ranger Rosie guards the crossing. She is the bear that the signs warn about.
import * as T from 'three'
import type { GpHazardPose } from '../../../../gp/types'
import {
  blend,
  brows,
  egg,
  jaw,
  orbs,
  paw,
  pill,
  twin,
} from '../../../cast/anatomy'
import { pelt, snout, throat } from '../../../cast/breed'
import {
  chain,
  type Clay,
  limb,
  mix,
  mold,
  type Rib,
  rise,
  split,
} from '../../../cast/clay'
import { ear } from '../../../cast/figure'
import { MAT } from '../../../cast/mats'
import type { Frame } from '../../theme'
import { creature, enliven, frame, stir, Trail, wave } from './beast'

const FUR = '#5a3a26'
const DARK = '#3a2418'
const MUZZLE = '#c79a68'
const KHAKI = '#b9a06a'
const PINE = '#2f5a3a'
const HIDE = '#7a4a26'

type Parts = {
  f: ReturnType<typeof frame>
  arms: { s: number; bones: T.Group[] }[]
  legs: T.Group[]
  up: Trail
  look: Trail
}

function hat(c: Clay) {
  const p = c.at(0, 0.56, 0.03, { x: -0.1 }).as(MAT.cloth, 0.3, 0, 0.2)
  // A flat brim, a high crown with four dents, and a band with acorns.
  p.lathe(
    KHAKI,
    0,
    0,
    0,
    [
      [0.6, -0.01],
      [0.62, 0.01],
      [0.6, 0.03],
      [0.32, 0.035],
      [0.3, 0.05],
      [0.27, 0.3],
      [0.2, 0.4],
    ],
    undefined,
    34,
  )
  p.sculpt(
    KHAKI,
    blend(
      0.05,
      ...[0, 1, 2, 3].map((i) =>
        egg(
          Math.cos(i * 1.571 + 0.785) * 0.12,
          0.34,
          Math.sin(i * 1.571 + 0.785) * 0.12,
          0.13,
          0.13,
          0.13,
        ),
      ),
    ),
    [0, 0.34, 0],
    0.4,
  )
  p.as(MAT.leather, 0.5).lathe(
    HIDE,
    0,
    0,
    0,
    [
      [0.312, 0.045],
      [0.304, 0.11],
    ],
    undefined,
    28,
  )
  p.as(MAT.metal, 0.9).disc(
    '#f0b83c',
    0,
    0.16,
    -0.3,
    0.075,
    0.03,
    'z',
    0.01,
    18,
  )
}

export const ranger = (far: boolean) =>
  creature(far, () => {
    const root = new T.Group()
    root.scale.setScalar(1.18)
    const f = frame(root, [0, 0.62, 0], [0.98, -0.1])
    mold(f.torso, (c) => {
      const belly = blend(
        0.2,
        egg(0, 0.18, 0, 0.5, 0.44, 0.46),
        egg(0, 0.66, 0, 0.42, 0.4, 0.36),
      )
      // A shirt that is a size too small, buttoned nearly all the way.
      c.as(MAT.cloth, 0.25, 0, 0.35).sculpt(
        (_x, y, z) =>
          y < 0.02
            ? PINE
            : split(
                KHAKI,
                '#e0d09a',
                z < -0.2 && y > 0.8 ? (0.05 - Math.abs(_x)) * 9 : -1,
              ),
        belly,
        [0, 0.35, 0],
        1.1,
        { fine: 1.4 },
      )
      c.as(MAT.leather, 0.6).hoop(HIDE, 0, 0.03, 0, 0.485, 0.045)
      c.as(MAT.metal, 0.9).soft(
        '#f0b83c',
        0,
        0.03,
        -0.51,
        0.17,
        0.13,
        0.04,
        0.02,
      )
      for (const y of [0.24, 0.44, 0.64])
        c.as(MAT.paint, 0.8).ball(
          '#fff4d8',
          0,
          y,
          -0.455 + Math.abs(y - 0.3) * 0.16,
          0.028,
          0.028,
          0.016,
        )
      // Pockets, a badge and a whistle on a cord.
      for (const s of [1, -1]) {
        c.as(MAT.cloth, 0.3, 0, 0.3).soft(
          '#a98f58',
          s * 0.2,
          0.62,
          -0.345,
          0.17,
          0.17,
          0.03,
          0.02,
          { y: -s * 0.4 },
        )
        c.as(MAT.cloth, 0.3, 0, 0.3).soft(
          '#c9b27c',
          s * 0.2,
          0.69,
          -0.35,
          0.18,
          0.06,
          0.04,
          0.02,
          { y: -s * 0.4 },
        )
      }
      const star: number[] = []
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2
        star.push(
          Math.sin(a) * (i % 2 ? 0.04 : 0.085),
          Math.cos(a) * (i % 2 ? 0.04 : 0.085),
        )
      }
      c.as(MAT.metal, 0.95).plate('#ffcf4a', 0.21, 0.79, -0.345, star, 0.025, {
        x: -0.2,
        y: -0.4,
      })
      c.as(MAT.cloth, 0.3).skin(
        '#e8402f',
        [
          [-0.24, 0.92, -0.22, 0.012],
          [0, 0.6, -0.42, 0.012],
          [0.24, 0.92, -0.22, 0.012],
        ],
        { steps: 12, sides: 5 },
      )
      c.as(MAT.metal, 0.95).ball('#dfe6ee', 0, 0.58, -0.43, 0.05, 0.045, 0.045)
      // A neckerchief with a woggle.
      c.as(MAT.cloth, 0.4).hoop('#e8402f', 0, 0.95, -0.03, 0.27, 0.06)
      for (const s of [1, -1])
        c.as(MAT.cloth, 0.4).skin(
          '#e8402f',
          [
            [0, 0.87, -0.33, 0.05, 0.03],
            [s * 0.06, 0.76, -0.4, 0.07, 0.02],
            [s * 0.1, 0.66, -0.42, 0, 0],
          ],
          { steps: 5, sides: 7 },
        )
    })
    mold(f.root, (c) =>
      c
        .as(MAT.cloth, 0.2, 0, 0.45)
        .sculpt(
          PINE,
          blend(
            0.15,
            egg(0, 0, 0, 0.47, 0.3, 0.43),
            twin(egg(0.22, -0.16, 0, 0.23, 0.26, 0.25)),
          ),
          [0, -0.05, 0],
          0.9,
        ),
    )
    mold(f.head, (c) => {
      pelt(c, 0.045).sculpt(
        (x, y, z) =>
          split(
            mix(FUR, DARK, rise(0.1, 0.45, z)),
            MUZZLE,
            z < -0.16
              ? Math.max(
                  1 - Math.hypot(x / 0.2, (y - 0.12) / 0.17),
                  1 -
                    Math.hypot((Math.abs(x) - 0.155) / 0.12, (y - 0.33) / 0.13),
                ) * 7
              : -1,
          ),
        blend(
          0.12,
          egg(0, 0.26, 0, 0.38, 0.35, 0.35),
          twin(egg(0.2, 0.12, -0.12, 0.19, 0.17, 0.18)),
          egg(0, 0.13, -0.32, 0.17, 0.13, 0.2),
        ),
        [0, 0.24, 0],
        0.85,
        { fine: 1.4 },
      )
      snout(c, '#1d1518', 0, 0.21, -0.5, 0.062, 0.9)
      throat(c, 0.05, -0.3, 0.11, 0.12)
      hat(c)
    })
    jaw(
      f,
      [0, 0.04, -0.12],
      (c) => {
        pelt(c, 0.03).sculpt(
          MUZZLE,
          blend(0.05, egg(0, -0.03, -0.18, 0.12, 0.07, 0.17)),
          [0, -0.03, -0.18],
          0.4,
        )
        c.as(MAT.skin, 0.7).ball('#e8788a', 0, 0.02, -0.2, 0.07, 0.025, 0.12)
      },
      0.5,
    )
    orbs(f, {
      at: [0.15, 0.31, -0.28],
      r: 0.076,
      size: [1, 1.15, 0.8],
      iris: '#7a4a1e',
      big: 0.84,
      out: 0.34,
      lid: FUR,
      rim: '#1a0f0a',
      rest: 0.02,
      lash: true,
    })
    brows(f, [0.15, 0.42, -0.31], 0.075, 0.024, DARK)
    for (const s of [1, -1])
      ear(f, s, {
        at: [0.3, 0.44, 0.06],
        tall: 0.17,
        wide: 0.12,
        lean: [0.5, 0, 0],
        back: FUR,
        inner: '#c98a72',
        hair: MUZZLE,
        round: 0.7,
        thick: 0.05,
        fur: 0.035,
      })
    const arms = [1, -1].map((s) => ({
      s,
      bones: chain(
        f.torso,
        [0.4 * s, 0.8, 0],
        [
          [0, 0, 0],
          [0.12 * s, -0.32, 0],
          [0.1 * s, -0.62, -0.08],
        ],
        (c) => {
          const ribs: Rib[] = [
            [-0.08 * s, 0.05, 0, 0.13],
            [0.02 * s, 0, 0, 0.17],
            [0.12 * s, -0.3, 0, 0.15],
          ]
          c.as(MAT.cloth, 0.25, 0, 0.35).skin(
            KHAKI,
            [...ribs, [0.125 * s, -0.36, 0, 0.165], [0.12 * s, -0.37, 0, 0.12]],
            { steps: 9, sides: 14 },
          )
          pelt(c, 0.04).skin(
            mix(FUR, DARK, 0.3),
            [
              [0.12 * s, -0.3, 0, 0.12],
              [0.11 * s, -0.5, -0.04, 0.13],
              [0.1 * s, -0.62, -0.08, 0.1],
              [0.1 * s, -0.66, -0.09, 0],
            ],
            { steps: 6, sides: 12 },
          )
          paw(c.at(0.1 * s, -0.7, -0.09, { x: -1.4 }), DARK, 0.13, {
            claw: '#e8dcc4',
            fur: 0.03,
          })
          if (s < 0) return
          // The paddle in her right paw.
          const p = c.at(0.1, -0.74, -0.14)
          p.as(MAT.wood, 0.4).rod(
            '#c98d52',
            [0, 0.16, 0],
            [0, -0.62, 0],
            0.03,
            0.03,
            9,
          )
          const sign = p.at(0, -0.98, 0)
          sign.as(MAT.paint, 0.6).plate('#ffffff', 0, 0, 0, octagon(0.42), 0.04)
          for (const e of [1, -1]) {
            sign
              .as(MAT.paint, 0.6)
              .plate('#e02a28', 0, 0, e * 0.012, octagon(0.375), 0.04)
            // A paw, which means the same in every language.
            const m = sign.at(0, 0, e * 0.038, { z: Math.PI })
            m.as(MAT.paint, 0.6).ball('#ffffff', 0, -0.06, 0, 0.14, 0.11, 0.012)
            for (let i = 0; i < 4; i++)
              m.as(MAT.paint, 0.6).ball(
                '#ffffff',
                -0.15 + i * 0.1,
                0.09 + (i % 3 ? 0.05 : 0),
                0,
                0.044,
                0.062,
                0.012,
              )
          }
        },
      ) as T.Group[],
    }))
    const legs = [1, -1].map((s) =>
      limb(f.root, 0.22 * s, -0.16, 0, (c) => {
        c.as(MAT.cloth, 0.2, 0, 0.45).skin(
          PINE,
          [
            [0, 0.1, 0, 0.22],
            [0, -0.12, 0, 0.19],
            [0, -0.26, 0, 0.2],
            [0, -0.265, 0, 0.12],
          ],
          { steps: 6, sides: 14 },
        )
        c.as(MAT.leather, 0.55).sculpt(
          HIDE,
          blend(
            0.06,
            egg(0, -0.34, 0.02, 0.15, 0.14, 0.17),
            pill([0, -0.38, 0], [0, -0.39, -0.2], 0.12, 0.11),
          ),
          [0, -0.35, -0.05],
          0.5,
        )
        c.as(MAT.rubber, 0.2).soft(
          '#241c1a',
          0,
          -0.46,
          -0.08,
          0.25,
          0.05,
          0.46,
          0.024,
        )
      }),
    )
    root.userData.parts = {
      f,
      arms,
      legs,
      up: new Trail(),
      look: new Trail(),
    } satisfies Parts
    enliven(root, f)
    return root
  })

const octagon = (r: number) =>
  Array.from({ length: 8 }, (_, i) => {
    const a = (i + 0.5) * (Math.PI / 4)
    return [Math.cos(a) * r, Math.sin(a) * r]
  }).flat()

/** Paddle up and whistle blown while a train is due, and a wave otherwise. */
export function guard(o: T.Object3D, p: GpHazardPose, f: Frame) {
  const { f: fig, arms, legs, up, look } = o.userData.parts as Parts
  const { t, dt } = f
  const stop = up.to(+(p.cue || p.active), dt, 7)
  const calm = 1 - stop
  const blow = stop * +(t % 1.3 < 0.75)
  fig.root.position.y =
    0.62 + Math.abs(wave(t * 5)) * 0.045 * calm + blow * 0.02
  fig.torso.rotation.set(
    -0.06 * blow,
    0.12 * wave(t * 1.1) * calm,
    0.05 * wave(t * 2.5) * calm,
  )
  // She looks along the rails, and back at the drivers.
  fig.head.rotation.set(
    -0.05 * blow,
    look.to(stop * Math.sign(wave(t * 1.6)) * 0.75, dt, 6),
    0.06 * wave(t * 2.5) * calm,
  )
  for (const { s, bones } of arms) {
    if (s > 0) {
      bones[0].rotation.set(
        stop * 2.85 + calm * 0.25,
        0,
        stop * -0.15 + calm * 0.12,
      )
      bones[1].rotation.set(
        stop * 0.2 + calm * 0.5,
        0,
        stop * 0.12 * wave(t * 9),
      )
    } else {
      // The other paw waves everybody on, or holds the whistle.
      bones[0].rotation.set(
        calm * 2.7 + stop * 1.25,
        stop * 0.6,
        -calm * (0.45 + 0.1 * wave(t * 8)),
      )
      bones[1].rotation.set(
        calm * 0.3 + stop * 1.35,
        0,
        -calm * 0.6 * wave(t * 8 - 0.6),
      )
    }
  }
  legs.forEach((leg, i) => {
    leg.position.y = -0.16 - (fig.root.position.y - 0.62)
    leg.rotation.x = (i ? 1 : -1) * 0.05
  })
  stir(o, t, {
    joy: calm * 0.7,
    gape: calm * 0.45 + blow * 0.25,
    look: 0,
    squint: blow,
  })
}
