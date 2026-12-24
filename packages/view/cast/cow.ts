import { blend, brows, dig, egg, feelers, jaw, orbs, twin } from './anatomy'
import { type Animal, chin, mane, pelt, tailOf, throat, tongue } from './breed'
import {
  type Clay,
  mix,
  mold,
  rise,
  split,
  type Tint,
  type Triple,
} from './clay'
import { arc, ear, figure } from './figure'
import { MAT } from './mats'
import { dressArms, trunk } from './wear'

const HIDE = '#fffaf0'
const INK = '#26242e'
const PINK = '#ffb2ae'
const ROSE = '#e0808a'
const wave = Math.sin

/** Black patches, as of ink that ran. Below 0 is white. */
const patches = (x: number, y: number, z: number) => {
  const spots: [number, number, number, number][] = [
    [0.24, 0.56, -0.26, 0.25],
    [-0.4, 0.42, 0.1, 0.24],
    [0.1, 0.66, 0.32, 0.27],
    [0.44, 0.3, 0.2, 0.2],
    [-0.14, 0.22, 0.4, 0.19],
    [-0.2, 0.8, 0.0, 0.13],
  ]
  let best = -1
  for (const [a, b, c, r] of spots) {
    const bend =
      0.03 * wave(x * 17 + b * 20) +
      0.028 * wave(y * 21 + a * 30) +
      0.02 * wave(z * 19)
    best = Math.max(best, r + bend - Math.hypot(x - a, y - b, z - c))
  }
  return best
}

function coat(x: number, y: number, z: number): Tint {
  const a = Math.abs(x)
  const h = y - 0.4
  const eye = Math.hypot((a - 0.2) / 0.14, (h - 0.09) / 0.13)
  // A white blaze down the middle of the face.
  const blaze = z < -0.1 ? 0.055 + Math.max(0, -h) * 0.4 - a : -1
  const m = Math.min(patches(x, y, z), -blaze)
  return split(
    mix(HIDE, '#efe4da', rise(0, 0.4, z) * 0.6),
    INK,
    m * 26,
    undefined,
    1 - 0.6 * rise(1.3, 0.95, eye) * rise(0.1, -0.1, z),
  )
}

/** Clementine: ears out to the sides, small horns and a wide pink nose. */
export const cow: Animal = (seat, wear) => {
  const f = figure(seat, {
    skull: { w: 0.48, h: 0.44, d: 0.44 },
    chest: [0.42, 0.34],
    collar: 0.28,
  })
  trunk(f, wear, { paint: HIDE, fur: 0.02 })
  mold(f.head, (c) => {
    pelt(c, 0.014).sculpt(
      coat,
      dig(
        0.08,
        blend(
          0.12,
          egg(0, 0.43, 0.02, 0.45, 0.41, 0.42),
          twin(egg(0.22, 0.3, -0.06, 0.2, 0.18, 0.22)),
          egg(0, 0.32, -0.3, 0.24, 0.2, 0.2),
        ),
        twin(egg(0.2, 0.5, -0.51, 0.115, 0.12, 0.12)),
      ),
      [0, 0.38, 0],
      0.7,
      { fine: 1.6 },
    )
    // The muzzle: broad, pink, a little damp.
    c.as(MAT.skin, 0.45, 0, 0.5).sculpt(
      (x, y, z) =>
        mix(
          mix(PINK, '#ffd0c8', rise(0.2, 0.36, y)),
          ROSE,
          z < -0.5
            ? rise(
                0.06,
                0.02,
                Math.abs(Math.abs(x) - 0.12) + Math.abs(y - 0.31) * 0.7,
              ) * 0.5
            : 0,
        ),
      dig(
        0.025,
        blend(
          0.07,
          egg(0, 0.265, -0.39, 0.265, 0.125, 0.17),
          twin(egg(0.13, 0.305, -0.44, 0.115, 0.1, 0.125)),
        ),
        twin(egg(0.125, 0.32, -0.6, 0.036, 0.03, 0.08, { y: 0.45, z: 0.5 })),
      ),
      [0, 0.27, -0.36],
      0.36,
      { fine: 1.8 },
    )
    throat(c, 0.17, -0.38, 0.14, 0.14)
    arc(c.as(MAT.skin, 0.3), ROSE, 0, 0.18, -0.548, 0.13, 0.045, 0.009, 0.07)
    c.both((p) => {
      p.as(MAT.skin, 0.55, 0, 0.2).skin(
        (u) => mix('#b9925c', '#fff3d2', rise(0, 0.45, u)),
        [
          [0.2, 0.76, 0.05, 0.072],
          [0.27, 0.86, 0.05, 0.062],
          [0.31, 0.97, 0.03, 0.042],
          [0.29, 1.07, -0.01, 0.018],
          [0.28, 1.1, -0.02, 0],
        ],
        { steps: 12, sides: 12 },
      )
    })
    // A curl between the horns.
    mane(
      c,
      '#4a3a38',
      [
        {
          n: 7,
          long: 0.2,
          wide: 0.055,
          at: (u) => [(u - 0.5) * 0.2, 0.84, -0.06 - 0.05 * wave(u * Math.PI)],
          way: (u) => [(u - 0.5) * 1.8, 0.25, -1],
        },
      ],
      0.02,
    )
  })
  jaw(
    f,
    [0, 0.175, -0.18],
    (c) => {
      c.as(MAT.skin, 0.4, 0, 0.5).sculpt(
        PINK,
        chin(0.125, 0.27, 0.036),
        [0, -0.04, -0.17],
        0.36,
      )
      tongue(c.at(0, 0.012, 0), 0.07, 0.26)
    },
    0.4,
  )
  orbs(f, {
    at: [0.205, 0.5, -0.32],
    r: 0.122,
    size: [1, 1.12, 0.8],
    iris: '#6a4024',
    big: 0.82,
    out: 0.4,
    lid: '#f3e4d8',
    rim: '#241a20',
    lash: true,
    rest: 0.16,
  })
  brows(f, [0.2, 0.68, -0.33], 0.06, 0.016, '#6b5850', { tilt: 0.12 })
  feelers(f, [0.2, 0.24, -0.47], 0.12, '#fff3ec', 2)
  for (const s of [1, -1]) {
    const g = ear(f, s, {
      at: [0.4, 0.53, 0.05],
      tall: 0.44,
      wide: 0.14,
      lean: [1.62, 0.1, 0.3],
      back: s > 0 ? INK : (_x, u) => split(HIDE, INK, (u - 0.6) * 9),
      inner: PINK,
      hair: '#fff3e4',
      round: 0.55,
      loose: 0.8,
      fur: 0.016,
      thick: 0.045,
    })
    // Her tag. She is number one.
    if (s > 0)
      mold(g, (c) => {
        const p = c.as(MAT.paint, 0.8).at(0.01, 0.2, -0.055, { x: 0.1 })
        p.soft(
          '#ffcf2e',
          0,
          -0.03,
          0,
          0.13,
          0.16,
          0.014,
          0.007,
          undefined,
          [0.75, 1],
        )
        c.as(MAT.metal, 0.9)
          .at(0.01, 0.2, -0.055)
          .ball('#e8edf5', 0, 0.03, -0.01, 0.018, 0.018, 0.012)
      })
  }
  dressArms(
    f,
    wear,
    {
      paint: (u: number, a: number) =>
        split(HIDE, INK, (wave(u * 9 + 1) * wave(a + 1) - 0.35) * 3),
      mat: (c) => pelt(c, 0.014),
      hand: hoof,
      r: 0.108,
    },
    { thick: [0.13, 0.105, 0.085] },
  )
  const line: Triple[] = [
    [0, 0, 0],
    [0.16, 0.04, 0.2],
    [0.36, 0.2, 0.36],
    [0.5, 0.44, 0.42],
    [0.54, 0.7, 0.4],
    [0.6, 0.9, 0.36],
  ]
  tailOf(
    f,
    [0.06, 0.04, 0.26],
    line,
    (c, ribs) => {
      pelt(c, 0.014).skin(
        HIDE,
        ribs([0.055, 0.048, 0.04, 0.035, 0.034, 0.04]),
        {
          steps: 20,
          sides: 10,
        },
      )
      mane(
        c,
        INK,
        [0, 1].map((k) => ({
          n: 6,
          long: 0.3 - k * 0.06,
          wide: 0.05,
          at: (u: number): Triple => [
            0.585 + Math.sin(u * 5.2) * 0.02,
            0.84 + k * 0.06,
            0.37 + Math.cos(u * 5.2) * 0.02,
          ],
          way: (u: number): Triple => [
            0.25 + Math.sin(u * 5.2) * 0.45,
            0.8 + k * 0.2,
            Math.cos(u * 5.2) * 0.45,
          ],
        })),
        0.03,
      )
    },
    { wag: 0.22, speed: 2.2 },
  )
  return f
}

/** Two dark toes with a furry fetlock above them. */
function hoof(c: Clay, r: number) {
  c.as(MAT.skin, 0.55, 0, 0.25).sculpt(
    (_x, _y, z) => mix('#3a2f33', '#6a5650', rise(-r * 1.2, -r * 0.2, z)),
    dig(
      r * 0.08,
      blend(
        r * 0.1,
        twin(egg(r * 0.42, -r * 0.1, -r * 0.6, r * 0.52, r * 0.6, r * 0.78)),
      ),
      egg(0, 0, -r * 1.5, r * 0.07, r, r * 0.8),
    ),
    [0, -r * 0.05, -r * 0.4],
    r * 1.6,
    { fine: 1.6 },
  )
  pelt(c, 0.026).ball(HIDE, 0, 0, r * 0.16, r * 0.9, r * 0.78, r * 0.62)
}
