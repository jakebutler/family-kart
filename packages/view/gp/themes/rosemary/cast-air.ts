// What else is in the air when somebody hits a home run.
import type { GpDebris } from '../../../../gp/rides/types'
import { blend, egg, pill } from '../../../cast/anatomy'
import {
  type Clay,
  cloth,
  eyes,
  fuzz,
  latex,
  limb,
  MAT,
  mix,
  model,
  paint,
  rise,
  sin,
} from './critter'
import { hardball } from './cast-park'

const leather = (c: Clay, gloss = 0.5) => c.as(MAT.leather, gloss)

/** He came for the popcorn and stayed for the game. Radius 1. */
const pigeon = model(1, (root) => {
  limb(root, 0, 0, 0, (c) => {
    fuzz(c, 0.03).sculpt(
      (x, y, z) =>
        z < -0.42 && y < 0.36
          ? mix('#3f9a86', '#8a4fae', 0.5 + 0.5 * sin(x * 9 + y * 14))
          : mix('#8fa0b4', '#e6ecf2', rise(0.1, -0.4, y)),
      blend(
        0.16,
        egg(0, -0.06, 0.08, 0.46, 0.42, 0.62, { x: 0.12 }),
        pill([0, 0.1, -0.4], [0, 0.34, -0.56], 0.24, 0.2),
        egg(0, 0.42, -0.62, 0.23, 0.22, 0.25),
      ),
      [0, 0.1, -0.1],
      1.3,
      { fine: 1.3 },
    )
    leather(c).skin('#f0a05a', [
      [0, 0.4, -0.82, 0.07, 0.06],
      [0, 0.37, -0.98, 0.045, 0.04],
      [0, 0.3, -1.06, 0],
    ])
    fuzz(c, 0.02).ball('#ffffff', 0, 0.47, -0.84, 0.05, 0.035, 0.05)
    // Wings, spread as wide as they go.
    for (const s of [1, -1])
      for (let k = 0; k < 6; k++)
        c.as(MAT.feather, 0.45).skin(
          k > 3 ? '#4a566a' : k % 2 ? '#7d8ea4' : '#9fb0c4',
          [
            [s * 0.34, 0.14, -0.16 + k * 0.1, 0.09, 0.03],
            [
              s * (0.86 - k * 0.03),
              0.34 - k * 0.02,
              -0.12 + k * 0.15,
              0.12,
              0.03,
            ],
            [s * (1.36 - k * 0.12), 0.38 - k * 0.03, 0.06 + k * 0.17, 0, 0],
          ],
          { flat: true, steps: 10 },
        )
    for (const k of [-2, -1, 0, 1, 2])
      c.as(MAT.feather, 0.45).skin(
        k % 2 ? '#4a566a' : '#8494aa',
        [
          [k * 0.05, -0.04, 0.56, 0.08, 0.02],
          [k * 0.13, -0.02, 0.92, 0.12, 0.02],
          [k * 0.17, 0.02, 1.14, 0, 0],
        ],
        { flat: true },
      )
    // A cap of the home team, and a tub of popcorn in both feet.
    cloth(c).dome('#ffc531', 0, 0.54, -0.62, 0.19, 0.14, 0.2)
    cloth(c).skin(
      '#2f68dc',
      [
        [0, 0.56, -0.78, 0.13, 0.02],
        [0, 0.53, -0.94, 0.1, 0.02],
      ],
      { flat: true },
    )
    paint(c).skin(
      (x, _y, z) =>
        Math.floor(Math.atan2(x, z + 0.1) * 2.6 + 20) % 2
          ? '#e5382f'
          : '#fff6ea',
      [
        [0, -0.98, -0.1, 0.17],
        [0, -0.76, -0.1, 0.21],
        [0, -0.54, -0.1, 0.25],
      ],
      { open: true, sides: 36 },
    )
    for (let k = 0; k < 16; k++)
      fuzz(c, 0.01).ball(
        k % 3 ? '#fff3c4' : '#ffe08a',
        0.17 * sin(k * 2.4),
        -0.54 + 0.05 * sin(k * 5),
        -0.1 + 0.17 * Math.cos(k * 2.4),
        0.065,
      )
    for (const s of [1, -1])
      leather(c).rod(
        '#f07a5a',
        [s * 0.12, -0.4, 0.05],
        [s * 0.2, -0.62, -0.06],
        0.035,
      )
  })
  eyes(root, {
    at: [0.13, 0.46, -0.78],
    r: 0.075,
    iris: '#ff8a2a',
    lid: '#8fa0b4',
    big: 0.5,
    out: 0.8,
  })
})

/** The prize of the raffle, on its way to Nevada. */
const hotdog = model(1, (root) => {
  limb(root, 0, 0, 0, (c) => {
    const bend = (x: number) => 0.14 * x * x
    for (const s of [1, -1])
      latex(c).skin(
        '#eeb567',
        [-1.12, -1.02, -0.6, 0, 0.6, 1.02, 1.12].map(
          (x, i) =>
            [
              x,
              -0.1 + bend(x),
              s * 0.24,
              i % 6 ? 0.26 : 0,
              i % 6 ? 0.3 : 0,
            ] as [number, number, number, number, number],
        ),
        { across: [0, 0, 1], steps: 30 },
      )
    latex(c).skin(
      '#d8452e',
      [-1.42, -1.34, -1, 0, 1, 1.34, 1.42].map(
        (x, i) =>
          [x, 0.12 + bend(x), 0, i % 6 ? 0.24 : 0, i % 6 ? 0.24 : 0] as [
            number,
            number,
            number,
            number,
            number,
          ],
      ),
      { across: [0, 0, 1], steps: 34 },
    )
    const wave = Array.from(
      { length: 23 },
      (_, k): [number, number, number, number] => {
        const x = -1.1 + k * 0.1
        return [x, 0.36 + bend(x), 0.13 * sin(k * 1.35), 0.05]
      },
    )
    latex(c).skin('#ffd23a', wave, { steps: 90 })
    // The string that was not tied to anything.
    cloth(c).skin(
      '#ffffff',
      [
        [0, -0.36, 0, 0.018],
        [0.1, -0.8, 0.1, 0.018],
        [-0.06, -1.3, 0, 0.018],
        [0.06, -1.8, 0.1, 0.018],
      ],
      { steps: 24 },
    )
  })
})

const ball = model(1, (root) => {
  limb(root, 0, 0, 0, (c) => hardball(c))
})

export function airborne(d: GpDebris) {
  const make =
    d.look === 'pigeon' ? pigeon : d.look === 'hotdog' ? hotdog : ball
  const o = make(false)
  o.scale.setScalar(d.r)
  o.updateMatrixWorld(true)
  return o
}
