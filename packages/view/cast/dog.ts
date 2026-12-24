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
  Swing,
  twin,
} from './anatomy'
import {
  type Animal,
  chin,
  mane,
  pelt,
  scruff,
  smile,
  snout,
  tailOf,
  throat,
} from './breed'
import { limb, mix, mold, rise, split, type Tint, type Triple } from './clay'
import { ear, type Figure, figure } from './figure'
import { MAT } from './mats'
import { dressArms, trunk } from './wear'

const wave = Math.sin

/**
 * Otto's colours and features, all in one place: he also stands beside the road
 * in his home town, and he must be the same dog there.
 */
export const OTTO = {
  tan: '#d08c45',
  sable: '#33231f',
  cream: '#f2cf9a',
  paw: '#c98742',
  nose: '#17141f',
  iris: '#7a4313',
  bandana: '#e8323a',
  skull: { w: 0.46, h: 0.42, d: 0.45 },
}

/** Sable over the crown and along the muzzle, tan cheeks, cream below. */
function coat(x: number, y: number, z: number): Tint {
  const a = Math.abs(x)
  const h = y - 0.4
  const eye = Math.hypot((a - 0.18) / 0.14, (h - 0.06) / 0.13)
  const base = mix(
    OTTO.tan,
    OTTO.cream,
    Math.max(
      rise(-0.02, -0.2, h),
      rise(1.45, 1, eye) * 0.75 * rise(0, -0.2, z),
    ),
  )
  // A saddle that comes to a point between the brows, and a dark mask.
  const cap =
    h -
    0.2 +
    0.3 * Math.max(0, a - 0.05) -
    -0.45 * Math.max(0, z - 0.02) +
    0.03 * wave(a * 40)
  const mask =
    z < -0.36
      ? 0.075 + (z + 0.36) * -0.16 - Math.abs(a) * 0.9 + (y - 0.31) * 0.9
      : -1
  const line = z < -0.2 ? 0.035 - a + (h - 0.05) * 0.1 : -1
  return split(
    base,
    OTTO.sable,
    Math.max(cap * 12, mask * 16, z > -0.4 && h > 0 ? line * 14 : -1),
    undefined,
    1 - 0.7 * rise(1.3, 0.95, eye) * rise(0.1, -0.1, z),
  )
}

/** Puts Otto's face, ears and tongue on a figure whose skull is OTTO.skull. */
export function ottoHead(f: Figure) {
  mold(f.head, (c) => {
    pelt(c, 0.026).sculpt(
      coat,
      dig(
        0.08,
        blend(
          0.11,
          egg(0, 0.42, 0.02, 0.45, 0.4, 0.43),
          twin(egg(0.25, 0.27, -0.06, 0.21, 0.17, 0.23)),
          pill([0, 0.31, -0.28], [0, 0.285, -0.62], 0.17, 0.105),
        ),
        twin(egg(0.185, 0.47, -0.51, 0.115, 0.115, 0.125)),
      ),
      [0, 0.37, 0],
      0.85,
      { fine: 1.5 },
    )
    snout(c, OTTO.nose, 0, 0.345, -0.71, 0.08, 0.9)
    throat(c, 0.215, -0.45, 0.11, 0.18)
    smile(c, '#231613', 0.245, -0.7, 0.052, 0.05, 0.008)
    // Sable hair with a warmer edge, down to a tan nape, and a cowlick.
    scruff(
      c,
      [0.42, 0.02, 0.45, 0.4, 0.43],
      [
        [-0.42, 7, 2.3, 0.2, 0.085, '#e8b777', OTTO.tan],
        [-0.02, 8, 2.5, 0.21, 0.085, '#a86a35', '#5d3c2a'],
        [0.4, 7, 2.3, 0.21, 0.085, '#5d3c2a', OTTO.sable],
        [0.85, 5, 2.1, 0.2, 0.08, '#4a3027', OTTO.sable],
      ].map(([up, n, spread, long, wide, tip, root]) => ({
        up: up as number,
        n: n as number,
        spread: spread as number,
        long: long as number,
        wide: wide as number,
        tone: (_x: number, y: number) => {
          const top = 0.42 + 0.4 * Math.sin(up as number)
          return mix(root as string, tip as string, rise(0, -0.15, y - top))
        },
      })),
      0.022,
    )
    mane(c, (_x, y) => mix(OTTO.sable, '#6a4631', rise(0.82, 0.98, y)), [
      {
        n: 4,
        long: 0.2,
        wide: 0.05,
        at: (u) => [(u - 0.5) * 0.12, 0.81, 0.1 + 0.05 * wave(u * 3)],
        way: (u) => [(u - 0.35) * 1.4, 1, 0.5],
      },
    ])
    c.both((p) =>
      mane(p, (_x, y) => mix(OTTO.cream, OTTO.tan, rise(0.1, 0.34, y)), [
        {
          n: 6,
          long: 0.2,
          wide: 0.07,
          at: (u) => [0.36, 0.1 + u * 0.24, 0.0 + u * 0.05],
          way: (u) => [1, -0.75 + u * 0.75, 0.55],
        },
      ]),
    )
  })
  jaw(
    f,
    [0, 0.215, -0.2],
    (c) => {
      pelt(c, 0.014).sculpt(
        (_x, _y, z) => mix(OTTO.cream, '#8a6242', rise(-0.15, -0.35, z)),
        chin(0.115, 0.42, 0.038),
        [0, -0.03, -0.2],
        0.34,
      )
    },
    0.4,
  )
  // His tongue is always out, and always on the wrong side of the wind.
  const tip = limb(f.head, 0.05, 0.215, -0.56, (c) =>
    c.as(MAT.skin, 0.75, 0, 0.8).skin(
      (u, a) =>
        mix('#f0657e', '#ff97a8', u * 0.5 + 0.3 * Math.abs(Math.cos(a))),
      [
        [0, 0, 0.1, 0.05, 0.016],
        [0.01, 0.004, -0.06, 0.062, 0.02],
        [0.03, -0.05, -0.125, 0.066, 0.02],
        [0.05, -0.14, -0.135, 0.064, 0.019],
        [0.055, -0.21, -0.125, 0.042, 0.015],
        [0.056, -0.235, -0.12, 0, 0],
      ],
      { steps: 12, sides: 12, cup: -0.25 },
    ),
  )
  const flap = new Swing(0.1, 0.12)
  f.moves.push((b) => {
    const { t, pace, turn, joy } = b
    const late = flap.step(turn, b)
    tip.rotation.y =
      -0.3 - pace * 0.7 + (turn - late) * 0.9 + 0.15 * wave(t * 14) * pace
    tip.rotation.x =
      0.1 * wave(t * (8 + joy * 6)) + pace * 0.3 * (0.6 + 0.4 * wave(t * 17))
  })
  orbs(f, {
    at: [0.185, 0.47, -0.34],
    r: 0.118,
    size: [1, 1.08, 0.8],
    iris: OTTO.iris,
    big: 0.8,
    out: 0.36,
    tilt: 0.05,
    lid: '#c08a4c',
    rim: '#1e1412',
    rest: 0.06,
  })
  brows(f, [0.17, 0.645, -0.355], 0.06, 0.024, OTTO.cream, { tilt: 0.2 })
  feelers(f, [0.12, 0.27, -0.55], 0.22, '#3a2a26', 2)
  // On his right one ear stands up. The left one folds over halfway.
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.25, 0.7, 0.02],
      tall: 0.6,
      wide: 0.21,
      lean: s > 0 ? [0.16, 0, 0.12] : [0.34, 0, 0.12],
      back: (_x, u) => mix('#6a472f', OTTO.sable, rise(0.1, 0.7, u)),
      inner: '#e9a884',
      hair: OTTO.cream,
      round: 0.3,
      loose: s > 0 ? 0.7 : 1.3,
      fur: 0.02,
      flop: s > 0 ? undefined : [1.0, 1.7],
    })
}

/** Otto's back: sable above, tan at the sides and cream in front. */
export const ottoCoat = (x: number, y: number, z: number): Tint => {
  const a = Math.abs(x)
  return split(
    mix(OTTO.tan, OTTO.cream, rise(0.0, -0.22, z) * rise(0.32, 0.12, a)),
    OTTO.sable,
    (z + 0.07 + 0.05 * wave(y * 30) - 0.5 * Math.max(0, a - 0.24)) * 9,
  )
}

/** A thick plume, sable above. `line` is where it runs. */
export function ottoTail(
  c: Parameters<Parameters<typeof tailOf>[3]>[0],
  ribs: Parameters<Parameters<typeof tailOf>[3]>[1],
  line: readonly Triple[],
) {
  const [x, y, z] = line[line.length - 1]
  const [p, q, r] = line[line.length - 2]
  const k = 0.35
  pelt(c, 0.075).skin(
    (u, a) =>
      u > 0.84
        ? OTTO.sable
        : split(
            mix(OTTO.tan, OTTO.cream, 0.3),
            OTTO.sable,
            (wave(a) + 0.1) * 1.6,
          ),
    [
      ...ribs([0.08, 0.1, 0.13, 0.15, 0.155, 0.13, 0.09]),
      [x + (x - p) * k, y + (y - q) * k, z + (z - r) * k, 0.03],
      [x + (x - p) * k * 1.2, y + (y - q) * k * 1.2, z + (z - r) * k * 1.2, 0],
    ],
    { steps: 20, sides: 16 },
  )
}

/** Otto: a shepherd puppy whose ears have not agreed on a direction. */
export const dog: Animal = (seat, wear) => {
  const f = figure(seat, { skull: OTTO.skull })
  trunk(f, wear, { paint: ottoCoat, fur: 0.045 })
  ottoHead(f)
  dressArms(f, wear, {
    paint: (u: number) => mix(OTTO.tan, OTTO.paw, u),
    mat: (c) => pelt(c, 0.028),
    hand: (c, r) =>
      paw(c, OTTO.cream, r * 1.12, { pad: '#4a3a3c', claw: '#2c2422' }),
  })
  const line: Triple[] = [
    [0, 0, 0],
    [0.14, 0.02, 0.18],
    [0.32, 0.12, 0.34],
    [0.46, 0.32, 0.42],
    [0.52, 0.56, 0.4],
    [0.5, 0.76, 0.34],
  ]
  tailOf(f, [0.06, 0.05, 0.22], line, (c, ribs) => ottoTail(c, ribs, line), {
    wag: 0.3,
    speed: 10,
    glad: 12,
  })
  return f
}
