import {
  blend,
  brows,
  dig,
  egg,
  feelers,
  jaw,
  orbs,
  paw,
  Swing,
  twin,
} from './anatomy'
import { type Animal, chin, mane, pelt, smile, snout, throat } from './breed'
import { limb, mix, mold, rise, split, type Tint } from './clay'
import { ear, figure } from './figure'
import { MAT } from './mats'
import { dressArms, trunk } from './wear'

const SNOW = '#fffaf3'
const DUSK = '#b9c4e2'
const PINK = '#ff92a6'
const wave = Math.sin

function coat(x: number, y: number, z: number): Tint {
  const h = y - 0.4
  const a = Math.abs(x)
  // Dusky from the brow over the crown, like a cap that slipped back.
  const cap = h - 0.17 + 0.1 * Math.cos(a * 9) - 0.42 * Math.max(0, z)
  const eye = Math.hypot((a - 0.17) / 0.15, (h - 0.05) / 0.15)
  const blush = 1 - Math.hypot((a - 0.27) / 0.09, (h + 0.09) / 0.055)
  return split(
    mix(SNOW, '#ffb9bf', z < 0 ? rise(0, 0.8, blush) * 0.7 : 0),
    mix(DUSK, '#93a3cf', rise(0.1, 0.4, z)),
    -cap * -14,
    undefined,
    1 - 0.7 * rise(1.25, 0.9, eye) * rise(0.1, -0.1, z),
  )
}

/** Skye: slim, with very tall ears, buck teeth and a puff of a tail. */
export const rabbit: Animal = (seat, wear) => {
  const f = figure(seat, {
    skull: { w: 0.43, h: 0.43, d: 0.42 },
    neck: [0.43, -0.05],
    chest: [0.33, 0.28],
    collar: 0.23,
  })
  trunk(f, wear, { paint: SNOW, fur: 0.03 })
  mold(f.head, (c) => {
    pelt(c, 0.03).sculpt(
      coat,
      dig(
        0.07,
        blend(
          0.12,
          egg(0, 0.42, 0.02, 0.42, 0.41, 0.4),
          twin(egg(0.2, 0.27, -0.12, 0.2, 0.17, 0.2)),
          egg(0, 0.33, -0.3, 0.15, 0.13, 0.15),
        ),
        twin(egg(0.18, 0.46, -0.47, 0.115, 0.125, 0.12)),
      ),
      [0, 0.38, 0],
      0.62,
      { fine: 1.45 },
    )
    pelt(c, 0.016).sculpt(
      SNOW,
      twin(egg(0.075, 0.275, -0.41, 0.105, 0.083, 0.085)),
      [0, 0.275, -0.4],
      0.24,
      { fine: 1.4 },
    )
    snout(c, PINK, 0, 0.352, -0.468, 0.05, 0.85)
    throat(c, 0.2, -0.33, 0.085, 0.12)
    smile(c, '#7a4a52', 0.27, -0.492, 0.045, 0.02, 0.006)
    // Two teeth that got there before the rest of her.
    c.both((p) =>
      p
        .as(MAT.skin, 0.9)
        .soft('#ffffff', 0.027, 0.185, -0.445, 0.05, 0.1, 0.022, 0.011, {
          x: -0.12,
          z: 0.03,
        }),
    )
    c.both((p) => {
      mane(p, SNOW, [
        {
          n: 5,
          long: 0.17,
          wide: 0.06,
          at: (u) => [0.3, 0.16 + u * 0.18, -0.02 + u * 0.03],
          way: (u) => [1, -0.7 + u * 0.6, 0.5],
        },
      ])
    })
    // A tuft that will not lie down.
    if (!wear.closed)
      mane(c, mix(DUSK, '#ffffff', 0.35), [
        {
          n: 5,
          long: 0.2,
          wide: 0.05,
          at: (u) => [(u - 0.5) * 0.12, 0.8, -0.13],
          way: (u) => [(u - 0.5) * 1.6, 0.8, -0.7],
        },
      ])
  })
  jaw(
    f,
    [0, 0.2, -0.16],
    (c) => {
      pelt(c, 0.012).sculpt(
        SNOW,
        chin(0.1, 0.27, 0.04),
        [0, -0.03, -0.12],
        0.26,
      )
    },
    0.45,
  )
  orbs(f, {
    at: [0.175, 0.46, -0.305],
    r: 0.128,
    size: [0.94, 1.14, 0.8],
    iris: '#3b82f0',
    big: 0.74,
    out: 0.36,
    tilt: 0.06,
    lid: '#eef0fa',
    rim: '#2a2f4a',
    lash: true,
    rest: 0.12,
  })
  brows(f, [0.17, 0.655, -0.335], 0.06, 0.016, '#7f8fc0', { tilt: 0.15 })
  feelers(f, [0.12, 0.29, -0.42], 0.34)
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.15, 0.75, 0.05],
      tall: 0.88,
      wide: 0.13,
      lean: s > 0 ? [0.13, 0.05, 0.12] : [0.28, 0.1, 0.12],
      back: (_x, u) => split(DUSK, SNOW, (0.16 - u) * 10),
      inner: '#ffa5b4',
      hair: SNOW,
      round: 0.75,
      loose: 1.2,
      fur: 0.022,
      thick: 0.05,
      flop: s > 0 ? undefined : [0.3, 1.6],
    })
  dressArms(
    f,
    wear,
    {
      paint: SNOW,
      mat: (c) => pelt(c, 0.024),
      hand: (c, r) => paw(c, SNOW, r, { pad: PINK, toes: 3 }),
      r: 0.098,
    },
    { thick: [0.105, 0.085, 0.066] },
  )
  const puff = limb(f.root, 0, 0.04, 0.33, (c) => {
    pelt(c, 0.09).ball('#ffffff', 0, 0, 0.05, 0.15, 0.14, 0.14)
  })
  const bob = new Swing(0.12, 0.12)
  f.moves.push((b) => {
    puff.rotation.y = 0.2 * wave(b.t * (3 + b.joy * 14))
    puff.position.y = 0.04 + bob.step((b.bump ?? 0) + b.air * 0.5, b) * 0.06
  })
  return f
}
