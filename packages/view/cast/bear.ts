import { blend, brows, dig, egg, jaw, orbs, paw, twin } from './anatomy'
import {
  type Animal,
  chin,
  mane,
  pelt,
  smile,
  snout,
  throat,
  tongue,
} from './breed'
import { limb, mix, mold, rise, split, type Tint } from './clay'
import { ear, figure } from './figure'
import { dressArms, trunk } from './wear'

const BARK = '#8a4c25'
const DARK = '#5e2f14'
const HONEY = '#e9b67a'
const wave = Math.sin

function coat(x: number, y: number, z: number): Tint {
  const h = y - 0.4
  const a = Math.abs(x)
  const base = mix(
    BARK,
    DARK,
    rise(0.05, 0.45, h) * 0.45 + rise(0.1, 0.45, z) * 0.35,
  )
  // Honey round the muzzle, and a dab above each eye.
  const muzzle = 1 - Math.hypot(a / 0.27, (h + 0.14) / 0.185)
  const dab = 1 - Math.hypot((a - 0.17) / 0.07, (h - 0.24) / 0.04)
  const eye = Math.hypot((a - 0.19) / 0.14, (h - 0.06) / 0.13)
  return split(
    base,
    HONEY,
    z < -0.2 ? Math.max(muzzle * 6, dab * 2) : -1,
    undefined,
    1 - 0.6 * rise(1.3, 0.95, eye) * rise(0.1, -0.1, z),
  )
}

/** Bruno: a wall of a bear with round ears and a nose like a plum. */
export const bear: Animal = (seat, wear) => {
  const f = figure(seat, {
    skull: { w: 0.53, h: 0.46, d: 0.48 },
    chest: [0.46, 0.37],
    collar: 0.33,
  })
  trunk(f, wear, { paint: BARK, fur: 0.05 })
  mold(f.head, (c) => {
    pelt(c, 0.04).sculpt(
      coat,
      dig(
        0.08,
        blend(
          0.12,
          egg(0, 0.41, 0.03, 0.51, 0.43, 0.45),
          twin(egg(0.28, 0.25, -0.05, 0.27, 0.21, 0.25)),
          egg(0, 0.27, -0.4, 0.215, 0.155, 0.17),
        ),
        twin(egg(0.2, 0.48, -0.53, 0.115, 0.11, 0.12)),
      ),
      [0, 0.36, 0],
      0.75,
      { fine: 1.45 },
    )
    snout(c, '#1d1418', 0, 0.365, -0.565, 0.092, 0.85)
    throat(c, 0.165, -0.42, 0.12, 0.13)
    smile(c, '#2a1510', 0.235, -0.592, 0.062, 0.03, 0.011)
    c.both((p) =>
      mane(
        p,
        (_x, y) => split(DARK, BARK, (y - 0.3) * 9),
        [
          {
            n: 6,
            long: 0.22,
            wide: 0.085,
            at: (u) => [0.43, 0.08 + u * 0.28, 0.0 + u * 0.06],
            way: (u) => [1, -0.8 + u * 0.9, 0.6],
          },
        ],
        0.034,
      ),
    )
    // Rough hair on top.
    if (!wear.closed)
      mane(
        c,
        BARK,
        [
          {
            n: 5,
            long: 0.17,
            wide: 0.07,
            at: (u) => [(u - 0.5) * 0.2, 0.83, -0.08],
            way: (u) => [(u - 0.5) * 1.5, 1, -0.5],
          },
        ],
        0.034,
      )
  })
  jaw(
    f,
    [0, 0.165, -0.2],
    (c) => {
      pelt(c, 0.024).sculpt(
        HONEY,
        chin(0.15, 0.32, 0.05),
        [0, -0.04, -0.15],
        0.34,
      )
      tongue(c.at(0, 0.012, 0), 0.075, 0.3)
    },
    0.42,
  )
  orbs(f, {
    at: [0.195, 0.475, -0.36],
    r: 0.105,
    size: [1, 1.08, 0.8],
    iris: '#6a3614',
    big: 0.8,
    out: 0.36,
    lid: '#7a4220',
    rim: '#1e120c',
    rest: 0.12,
  })
  brows(f, [0.195, 0.64, -0.4], 0.085, 0.032, '#3d1d0c', { tilt: -0.08 })
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.37, 0.68, 0.05],
      tall: 0.3,
      wide: 0.18,
      lean: [0.5, 0, 0.12],
      back: DARK,
      inner: '#c98753',
      hair: HONEY,
      round: 1,
      thick: 0.075,
      loose: 0.15,
      fur: 0.034,
    })
  dressArms(
    f,
    wear,
    {
      paint: BARK,
      mat: (c) => pelt(c, 0.036),
      hand: (c, r) =>
        paw(c, DARK, r, { pad: '#3a2a2a', claw: '#efe0c4', fur: 0.024 }),
      r: 0.13,
    },
    { thick: [0.155, 0.125, 0.098] },
  )
  const stub = limb(f.root, 0, -0.04, 0.36, (c) =>
    pelt(c, 0.05).ball(DARK, 0, 0, 0, 0.12),
  )
  f.moves.push(({ t, joy }) => {
    stub.rotation.y = 0.3 * joy * wave(t * 16)
  })
  return f
}
