import {
  blend,
  dig,
  egg,
  feelers,
  jaw,
  orbs,
  paw,
  Swing,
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
import {
  chain,
  limb,
  mix,
  mold,
  type Rib,
  rise,
  split,
  type Tint,
  type Triple,
} from './clay'
import { ear, figure } from './figure'
import { MAT } from './mats'
import { dressArms, trunk } from './wear'

const SNOW = '#fffdf7'
const GINGER = '#f0902f'
const SOOT = '#38323c'
const wave = Math.sin

/** White, with a ginger patch at one ear and a black one at the other. */
function coat(x: number, y: number, z: number): Tint {
  const h = y - 0.4
  const bend = 0.03 * wave(x * 16 + 1) + 0.03 * wave(z * 14 + y * 9)
  const right = 0.33 + bend - Math.hypot(x - 0.33, (y - 0.78) * 0.9, z + 0.02)
  const left = 0.3 + bend - Math.hypot(x + 0.34, (y - 0.76) * 0.9, z - 0.04)
  const nape = 0.2 + bend - Math.hypot(x - 0.1, y - 0.42, z - 0.5)
  const blush = 1 - Math.hypot((Math.abs(x) - 0.35) / 0.1, (h + 0.12) / 0.06)
  return split(
    mix(SNOW, '#ffb0b4', z < -0.1 ? rise(0, 0.8, blush) * 0.85 : 0),
    x > 0 && right > -0.1 ? GINGER : nape > left ? GINGER : SOOT,
    Math.max(right, left, nape) * 22,
  )
}

/** Mochi: the round cat in the shop window that never stops waving. */
export const mochi: Animal = (seat, wear) => {
  const f = figure(seat, {
    skull: { w: 0.56, h: 0.46, d: 0.48 },
    chest: [0.42, 0.35],
    collar: 0.3,
  })
  trunk(f, wear, { paint: SNOW, fur: 0.03 })
  mold(f.head, (c) => {
    pelt(c, 0.024).sculpt(
      coat,
      dig(
        0.09,
        blend(
          0.13,
          egg(0, 0.42, 0.02, 0.52, 0.42, 0.45),
          twin(egg(0.3, 0.28, -0.05, 0.27, 0.2, 0.27)),
          egg(0, 0.29, -0.3, 0.2, 0.12, 0.17),
        ),
        twin(egg(0.23, 0.47, -0.55, 0.13, 0.1, 0.12)),
      ),
      [0, 0.36, 0],
      0.7,
      { fine: 1.5 },
    )
    pelt(c, 0.012).sculpt(
      SNOW,
      twin(egg(0.072, 0.262, -0.44, 0.092, 0.072, 0.075)),
      [0, 0.262, -0.43],
      0.22,
      { fine: 1.4 },
    )
    snout(c, '#ff7d8e', 0, 0.335, -0.5, 0.04, 0.8)
    throat(c, 0.19, -0.37, 0.09, 0.11)
    smile(c, '#5a3a40', 0.262, -0.515, 0.042, 0.02, 0.007)
    c.both((p) =>
      mane(p, SNOW, [
        {
          n: 4,
          long: 0.15,
          wide: 0.06,
          at: (u) => [0.46, 0.17 + u * 0.16, 0.02 + u * 0.04],
          way: (u) => [1, -0.5 + u * 0.5, 0.55],
        },
      ]),
    )
  })
  jaw(
    f,
    [0, 0.195, -0.18],
    (c) => {
      pelt(c, 0.012).sculpt(
        SNOW,
        chin(0.1, 0.27, 0.04),
        [0, -0.03, -0.12],
        0.27,
      )
      tongue(c.at(0, 0.01, 0), 0.055, 0.25)
    },
    0.5,
  )
  // Content, she keeps her eyes shut. A fright opens them wide.
  const pair = orbs(f, {
    at: [0.225, 0.465, -0.365],
    r: 0.115,
    iris: '#58b9e8',
    big: 0.78,
    slit: 0.5,
    out: 0.4,
    lid: SNOW,
    rim: '#2a2028',
    rest: 0,
  })
  const shut = [1, -1].map((s) =>
    limb(f.head, s * 0.225, 0.45, -0.43, (c) => {
      const n = 12
      c.as(MAT.skin, 0.35).skin(
        '#2a2028',
        Array.from({ length: n + 1 }, (_, i): Rib => {
          const u = (i / n) * 2 - 1
          return [
            s * u * 0.105,
            0.07 * (1 - u * u) - 0.02,
            0.02 * u * u + (u > 0 ? 0.062 * u * u : 0),
            0.019 * (1 - 0.55 * Math.abs(u) ** 3),
          ]
        }),
        { steps: 14, sides: 8, across: [0, 1, 0] },
      )
      // Two lashes at the outer corner.
      for (const k of [0, 1])
        c.as(MAT.skin, 0.35).skin(
          '#2a2028',
          [
            [s * (0.085 + k * 0.018), 0.014 - k * 0.02, 0.045, 0.012],
            [s * (0.14 + k * 0.012), 0.034 - k * 0.032, 0.09, 0.002],
          ],
          { steps: 3, sides: 6 },
        )
    }),
  )
  f.moves.push((b) => {
    const open = b.woe > 0.25 || (b.dizzy ?? 0) > 0.1
    for (const o of pair) o.socket.visible = open
    for (const g of shut) {
      g.visible = !open
      g.scale.y = 1 + 0.35 * b.joy
    }
  })
  feelers(f, [0.16, 0.27, -0.44], 0.4, '#fff8f0')
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.34, 0.69, 0.02],
      tall: 0.36,
      wide: 0.2,
      lean: [0.36, 0, 0.18],
      back: s > 0 ? GINGER : SOOT,
      inner: '#ff9a9c',
      hair: '#fff3ea',
      round: 0.12,
      loose: 0.5,
      fur: 0.018,
      thick: 0.05,
    })
  dressArms(
    f,
    wear,
    {
      paint: SNOW,
      mat: (c) => pelt(c, 0.024),
      hand: (c, r) => paw(c, SNOW, r, { pad: '#ff9aa2' }),
      r: 0.115,
    },
    { thick: [0.13, 0.105, 0.085], sides: [1], hold: 0.35 },
  )
  // The left paw beckons luck all day long.
  const { w } = f.chest
  const { sleeve, fabric, cuff } = wear.arms
  const arm: Triple[] = [
    [0, 0, 0],
    [-0.14, 0.2, -0.02],
    [-0.17, 0.5, -0.05],
    [-0.17, 0.66, -0.08],
  ]
  const links = chain(
    f.torso,
    [-w * 0.86, 0.33, -0.06],
    arm,
    (c) => {
      pelt(c, 0.024).skin(
        SNOW,
        [
          [0.06, -0.04, 0, 0.08],
          [0, 0, 0, 0.125],
          [-0.09, 0.12, -0.01, 0.12],
          [-0.15, 0.28, -0.025, 0.108],
          [-0.17, 0.48, -0.05, 0.1],
          [-0.17, 0.6, -0.07, 0.1],
        ],
        { steps: 14 },
      )
      if (sleeve) {
        const p = (fabric ?? ((q) => q.as(MAT.cloth, 0.15)))(c)
        p.skin(
          sleeve,
          [
            [0.05, -0.05, 0, 0.1],
            [0, 0, 0, 0.145],
            [-0.09, 0.12, -0.01, 0.15],
            [-0.15, 0.27, -0.025, 0.17],
          ],
          { steps: 12, open: true },
        )
        p.toward([-0.15, 0.27, -0.025], [-0.17, 0.5, -0.05]).hoop(
          cuff ?? sleeve,
          0,
          0,
          0,
          0.165,
          0.024,
        )
      }
      // The paw itself bends forward, pads to the front, and is far too big.
      const g = c.at(-0.17, 0.66, -0.07, { x: 1.35 })
      paw(g, SNOW, 0.155, { pad: '#ff9aa2', fur: 0.024 })
    },
    0.35,
  )
  const wobble = new Swing(0.09, 0.1)
  f.moves.push((b) => {
    const { t, joy, woe, turn, pace } = b
    // Down fast and up slowly, as the ones in shop windows do.
    const u = (t * (0.95 + 0)) % 1
    const dip = u < 0.3 ? rise(0, 0.3, u) : 1 - rise(0.3, 0.95, u)
    const more = 0.5 + 0.5 * wave(t * 13)
    const fold = dip * (1 - joy) + more * joy
    const sway = wobble.step(turn, b) - turn
    links[0].rotation.set(
      -0.1 * fold - pace * 0.05,
      0,
      0.12 * turn - woe * 0.2 + sway * 0.25,
    )
    links[1].rotation.set(
      -0.25 * fold - woe * 1.3,
      0,
      sway * 0.3 + joy * 0.2 * wave(t * 13),
    )
    links[2].rotation.set(-1.15 * fold - woe * 0.4, 0, sway * 0.2)
  })
  const line: Triple[] = [
    [0, 0, 0],
    [0.16, 0.02, 0.2],
    [0.36, 0.16, 0.34],
    [0.47, 0.4, 0.38],
    [0.47, 0.64, 0.34],
    [0.38, 0.8, 0.3],
    [0.27, 0.78, 0.28],
  ]
  tailOf(
    f,
    [0.05, 0.04, 0.26],
    line,
    (c, ribs) => {
      pelt(c, 0.032).skin(
        (u) =>
          u > 0.72
            ? split(SNOW, SOOT, (u - 0.82) * 14)
            : split(SNOW, GINGER, (0.09 - Math.abs(u - 0.5)) * 18),
        [
          ...ribs([0.08, 0.085, 0.088, 0.09, 0.09, 0.092, 0.085]),
          [0.22, 0.755, 0.27, 0.05],
          [0.205, 0.745, 0.268, 0],
        ],
        { steps: 26, sides: 14 },
      )
    },
    { wag: 0.12, speed: 2.6 },
  )
  return f
}
