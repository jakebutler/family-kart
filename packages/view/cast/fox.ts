import {
  blend,
  brows,
  dig,
  egg,
  feelers,
  jaw,
  orbs,
  paw,
  pill,
  twin,
} from './anatomy'
import {
  type Animal,
  chin,
  mane,
  pelt,
  smile,
  snout,
  tailOf,
  throat,
  tongue,
} from './breed'
import { mix, mold, rise, split, type Tint, type Triple } from './clay'
import { ear, figure } from './figure'
import { dressArms, trunk } from './wear'

const RUST = '#ee6a1b'
const DEEP = '#c94d10'
const COAL = '#33202a'
const MILK = '#fff7ea'
const wave = Math.sin

/** Rust above and white below, with a white eyebrow and a dark tear line. */
function coat(x: number, y: number, z: number): Tint {
  const a = Math.abs(x)
  const h = y - 0.4
  const front = rise(0.2, -0.1, z)
  // The white climbs the cheeks beside the eye and runs along the muzzle.
  const cheek = 0.05 - h - 0.5 * Math.max(0, 0.27 - a) - 0.55 * Math.max(0, z)
  const muzzle = z < -0.42 ? 0.29 + 0.03 * wave(z * 9) - y + a * 0.35 : -1
  const brow = 0.05 - Math.hypot((a - 0.15) * 0.75, h - 0.235)
  const white = Math.max(
    z > -0.42 ? cheek * (0.3 + 0.7 * front) : -1,
    muzzle,
    z < -0.15 ? brow : -1,
  )
  const base = mix(
    RUST,
    DEEP,
    rise(0.1, 0.44, h) * 0.75 + rise(0.1, 0.4, z) * 0.3,
  )
  const eye = Math.hypot((a - 0.19) / 0.15, (h - 0.06) / 0.14)
  return split(
    base,
    MILK,
    white * 16,
    undefined,
    1 - 0.7 * rise(1.3, 0.95, eye) * front,
  )
}

/** Blaze: dark ears, cheek ruffs and a great brush of a tail. */
export const fox: Animal = (seat, wear) => {
  const f = figure(seat)
  trunk(f, wear, { paint: MILK, fur: 0.03 })
  mold(f.head, (c) => {
    pelt(c, 0.026).sculpt(
      coat,
      dig(
        0.08,
        blend(
          0.12,
          egg(0, 0.42, 0.02, 0.47, 0.41, 0.43),
          twin(egg(0.27, 0.28, -0.06, 0.24, 0.18, 0.24)),
          pill([0, 0.33, -0.26], [0, 0.295, -0.62], 0.17, 0.078),
        ),
        twin(egg(0.19, 0.47, -0.52, 0.12, 0.115, 0.13)),
      ),
      [0, 0.36, 0],
      0.85,
      { fine: 1.5 },
    )
    snout(c, '#17121c', 0, 0.335, -0.69, 0.066)
    throat(c, 0.235, -0.46, 0.085, 0.16)
    smile(c, '#3a1d18', 0.262, -0.668, 0.042, 0.05, 0.007)
    c.both((p) => {
      // Ruffs in two layers: white below and rust above.
      mane(p, MILK, [
        {
          n: 5,
          long: 0.27,
          wide: 0.075,
          at: (u) => [0.38, 0.12 + u * 0.18, -0.02 + u * 0.03],
          way: (u) => [1, -0.55 + u * 0.55, 0.45],
        },
      ])
      mane(p, RUST, [
        {
          n: 4,
          long: 0.25,
          wide: 0.08,
          at: (u) => [0.42, 0.28 + u * 0.16, 0.06 + u * 0.04],
          way: (u) => [1, -0.2 + u * 0.4, 0.75],
        },
      ])
    })
  })
  jaw(
    f,
    [0, 0.235, -0.2],
    (c) => {
      pelt(c, 0.012).sculpt(
        MILK,
        chin(0.085, 0.42, 0.035),
        [0, -0.03, -0.2],
        0.3,
      )
      tongue(c.at(0, 0.008, 0), 0.05, 0.4)
    },
    0.42,
  )
  orbs(f, {
    at: [0.19, 0.47, -0.345],
    r: 0.122,
    size: [1, 1.1, 0.8],
    iris: '#d98a1c',
    big: 0.72,
    slit: 0.25,
    out: 0.36,
    tilt: 0.16,
    lid: RUST,
    rim: '#24131a',
    rest: 0.1,
  })
  brows(f, [0.19, 0.645, -0.375], 0.075, 0.022, '#7a2c10', { tilt: 0.1 })
  feelers(f, [0.1, 0.27, -0.55], 0.3, '#2a1a22')
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.29, 0.68, 0.03],
      tall: 0.56,
      wide: 0.21,
      lean: [0.3, 0.02, 0.18],
      back: (_x, u) => split(RUST, COAL, (u - 0.52) * 9),
      inner: '#f7c4a4',
      hair: MILK,
      loose: 0.7,
      fur: 0.02,
      thick: 0.055,
    })
  dressArms(f, wear, {
    paint: (u: number) => split(RUST, COAL, (u - 0.45) * 7),
    mat: (c) => pelt(c, 0.024),
    hand: (c, r) => paw(c, COAL, r * 1.05, { pad: '#8d5a62', claw: '#f2e6d4' }),
  })
  // The brush sweeps out behind him and stands up at his side.
  const line: Triple[] = [
    [0, 0, 0],
    [0.12, 0.03, 0.2],
    [0.3, 0.12, 0.4],
    [0.45, 0.32, 0.52],
    [0.52, 0.58, 0.55],
    [0.5, 0.84, 0.5],
  ]
  tailOf(
    f,
    [0.05, 0.05, 0.24],
    line,
    (c, ribs) => {
      const tone = (u: number) =>
        split(
          mix(COAL, RUST, rise(0.0, 0.3, u)),
          MILK,
          (u - 0.76 + 0.03 * wave(u * 60)) * 12,
        )
      pelt(c, 0.085).skin(
        tone,
        [
          ...ribs([0.06, 0.08, 0.12, 0.17, 0.2, 0.205, 0.18, 0.12]),
          [0.47, 0.95, 0.45, 0.05],
          [0.455, 0.99, 0.43, 0],
        ],
        { steps: 24, sides: 18 },
      )
      // Locks that break its outline.
      mane(
        c,
        (_x, y) => split(RUST, MILK, (y - 0.8) * 12),
        [0, 1, 2].map((k) => ({
          n: 6,
          long: 0.24,
          wide: 0.075,
          at: (u: number): Triple => {
            const a = u * 5.24 + k
            const y = 0.42 + k * 0.17
            const r = 0.15 - k * 0.03
            return [0.5 + Math.sin(a) * r, y, 0.53 + Math.cos(a) * r - k * 0.02]
          },
          way: (u: number): Triple => {
            const a = u * 5.24 + k
            return [Math.sin(a) * 0.5, 1, Math.cos(a) * 0.5]
          },
        })),
        0.045,
      )
    },
    { wag: 0.1, speed: 3, loose: 1.2 },
  )
  return f
}
