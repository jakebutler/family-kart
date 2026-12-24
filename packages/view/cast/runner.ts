import { blend, brows, dig, egg, orbs, pill, Swing, twin } from './anatomy'
import { type Animal, jawOf } from './beaks'
import { pelt, tailOf } from './breed'
import { type Clay, limb, mix, mold, rise, split, type Tint } from './clay'
import { figure } from './figure'
import { feather, quills } from './gull'
import { MAT } from './mats'
import { dressArms, trunk } from './wear'

const BROWN = '#5e4636'
const CREAM = '#f5e6c8'
const NIGHT = '#1f3850'
const TEAL = '#2c6f7a'
const wave = Math.sin

/** Cream below, brown above, and streaks where the two meet. */
function down(x: number, y: number, z: number): Tint {
  const a = Math.abs(x)
  const streak =
    wave(a * 58 + wave(y * 22) * 1.5) * wave(y * 34 + z * 30 + a * 14)
  const belly =
    z < 0.02 ? 0.36 - y + 0.4 * Math.max(0, -z - 0.1) : -0.1 - z * 0.6
  const eye = Math.hypot((a - 0.17) / 0.12, (y - 0.49) / 0.12)
  return split(
    mix(BROWN, '#4a362b', rise(0.5, 0.75, y)),
    CREAM,
    Math.max(belly * 9, streak * 2.2 - 0.7),
    undefined,
    1 - 0.6 * rise(1.3, 0.9, eye) * rise(0.1, -0.1, z),
  )
}

/** Sage: all crest, neck and tail. */
export const runner: Animal = (seat, wear) => {
  const f = figure(seat, {
    skull: { y: 0.42, w: 0.35, h: 0.35, d: 0.4 },
    hips: [0, 0.8, 0.1],
    neck: [0.6, -0.04],
    chest: [0.34, 0.31],
    collar: 0.22,
  })
  trunk(f, wear, { paint: down, fur: 0.026 }, 0.56)
  mold(f.head, (c) => {
    pelt(c, 0.022).sculpt(
      down,
      dig(
        0.06,
        blend(
          0.12,
          egg(0, 0.44, 0.02, 0.34, 0.33, 0.38),
          pill([0, -0.1, 0.02], [0, 0.2, 0.0], 0.23, 0.165),
          egg(0, 0.4, -0.26, 0.15, 0.12, 0.14),
        ),
        twin(egg(0.165, 0.5, -0.44, 0.1, 0.105, 0.115)),
      ),
      [0, 0.24, 0],
      0.85,
      { fine: 1.45, front: 1.05 },
    )
    c.as(MAT.skin, 0.6, 0, 0.1).sculpt(
      (_x, _y, z) => mix('#59606f', '#232733', rise(-0.4, -0.85, z)),
      dig(
        0.02,
        blend(
          0.05,
          pill([0, 0.42, -0.3], [0, 0.4, -0.7], 0.1, 0.045),
          pill([0, 0.4, -0.74], [0, 0.345, -0.88], 0.036, 0.016),
        ),
        egg(0, 0.27, -0.5, 0.3, 0.09, 0.4),
      ),
      [0, 0.41, -0.52],
      0.5,
      { fine: 1.7 },
    )
    // Bare skin behind the eye: blue, white, then orange.
    c.both((p) =>
      p
        .at(0.285, 0.5, -0.1, { y: -0.18, z: -0.1 })
        .as(MAT.skin, 0.5, 0, 0.6)
        .ball(
          (_x, _y, z) =>
            z < -0.25
              ? split('#2f93ff', '#f6fbff', (z + 0.4) * 9)
              : split('#f6fbff', '#ff7a14', (z + 0.05) * 9),
          0,
          0,
          0,
          0.045,
          0.075,
          0.17,
        ),
    )
  })
  jawOf(f, [0, 0.34, -0.26], (c) => {
    c.as(MAT.skin, 0.6, 0, 0.1).skin(
      (u) => mix('#6d7484', '#323744', u),
      [
        [0, 0, 0.06, 0.095, 0.045],
        [0, 0.0, -0.16, 0.064, 0.036],
        [0, 0.006, -0.38, 0.034, 0.024],
        [0, 0.01, -0.54, 0.01, 0.01],
        [0, 0.01, -0.56, 0, 0],
      ],
      { steps: 12, sides: 12 },
    )
  })
  orbs(f, {
    at: [0.172, 0.505, -0.275],
    r: 0.108,
    size: [1, 1.06, 0.8],
    iris: '#ffab1f',
    big: 0.7,
    out: 0.42,
    lid: '#7a5f4a',
    rim: '#14202e',
    lash: true,
    rest: 0.12,
    skin: (c) => c.as(MAT.skin, 0.25, 0, 0.5),
  })
  brows(f, [0.165, 0.66, -0.29], 0.07, 0.02, NIGHT, { tilt: -0.2 })
  dressArms(
    f,
    wear,
    {
      paint: (u: number, a: number) =>
        split(BROWN, CREAM, wave(u * 44) * wave(a * 3) * 2.4 - 0.6),
      mat: (c) => pelt(c, 0.02),
      hand: quills((u: number) => split(BROWN, CREAM, (u - 0.7) * 9), BROWN),
      r: 0.1,
    },
    { thick: [0.1, 0.08, 0.062] },
  )
  // A shaggy mop that no comb ever beat.
  const crests = [0, 1].map((k) =>
    limb(f.head, 0, 0.72, 0.02, (c) => {
      const all: [number, number, number, number][] = [
        [0, -0.19, 0.34, -0.15],
        [0.09, -0.12, 0.46, 0.05],
        [-0.1, -0.08, 0.44, 0.15],
        [0, 0.0, 0.58, 0.3],
        [0.15, 0.02, 0.42, 0.45],
        [-0.15, 0.04, 0.48, 0.5],
        [0.05, 0.1, 0.56, 0.7],
        [-0.07, 0.15, 0.5, 0.95],
        [0.12, 0.17, 0.4, 1.1],
        [-0.13, 0.2, 0.36, 1.25],
        [0.02, 0.24, 0.42, 1.4],
        [0.07, 0.29, 0.3, 1.75],
      ]
      all.forEach(([x, z, long, back], i) => {
        if (i % 2 !== k) return
        // Feathers lie along +z, so stand them up first.
        const g = c
          .at(x, -Math.abs(x) * 0.5 - 0.05, z, { x: back, z: -x * 3.2 })
          .at(0, 0, 0, { x: -Math.PI / 2 })
        feather(
          g,
          (u) =>
            split(
              mix('#3f2f26', NIGHT, rise(0.2, 0.7, u)),
              TEAL,
              (u - 0.86) * 9,
            ),
          long,
          0.075,
          0.06,
          0.5,
        )
      })
    }),
  )
  crests.forEach((g, k) => {
    const lag = new Swing(0.07 - k * 0.025, 0.1)
    const lift = new Swing(0.06, 0.1)
    f.moves.push((b) => {
      const { t, pace, joy, woe, turn } = b
      g.rotation.x =
        pace * (0.3 + 0.12 * k) +
        woe * 0.9 -
        joy * 0.25 -
        lift.step(b.air * 0.5 + (b.bump ?? 0) * 0.6, b) * 0.4 +
        0.05 * wave(t * 11 + k * 2) * pace
      g.rotation.z = (turn - lag.step(turn, b)) * 0.4 + 0.04 * wave(t * 5 + k)
    })
  })
  tailOf(
    f,
    [0.02, 0.08, 0.22],
    [
      [0, 0, 0],
      [0.08, 0.1, 0.2],
      [0.16, 0.32, 0.4],
      [0.22, 0.6, 0.58],
      [0.28, 0.9, 0.72],
    ],
    (c: Clay) => {
      pelt(c, 0.03).skin(
        [BROWN, NIGHT],
        [
          [0, 0, -0.06, 0.15, 0.12],
          [0.04, 0.05, 0.12, 0.13, 0.09],
          [0.1, 0.18, 0.28, 0.08, 0.05],
        ],
        { steps: 8 },
      )
      // Long plumes, each with a white tip, in two layers.
      for (let i = 0; i < 9; i++) {
        const u = i / 4 - 1
        const g = c
          .toward(
            [0.05, 0.07, 0.14],
            [0.25 + u * 0.36, 0.8 - u * u * 0.05, 0.68],
          )
          .at(0, 0, i % 2 ? 0.012 : 0, { x: -Math.PI / 2 })
        feather(
          g,
          (k) =>
            split(
              mix(NIGHT, TEAL, rise(0.1, 0.8, k)),
              '#ffffff',
              (k - 0.87) * 14,
            ),
          0.98 - 0.24 * u * u,
          0.08,
          0.05,
          0.62,
        )
      }
    },
    { wag: 0.08, speed: 3, loose: 0.9 },
  )
  return f
}
