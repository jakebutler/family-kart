import type * as T from 'three'
import { blend, dig, egg, pill, twin } from '../../../cast/anatomy'
import { chain } from '../../../cast/clay'
import type { Role } from '../../cast'
import {
  abs,
  across,
  boing,
  brass,
  type Clay,
  clamp,
  cloth,
  cos,
  eyes,
  fuzz,
  gaze,
  get,
  glow,
  limb,
  MAT,
  max,
  min,
  mix,
  model,
  named,
  paint,
  PI,
  rise,
  rubber,
  sin,
  split,
  toward,
  type Triple,
  wet,
  wire,
} from './critter'

/** Whatever lives in the drain, on the creek and in the grass, at its size. */

const shell = (c: Clay) => c.as(MAT.paint, 1, 0, 0.3)
const leather = (c: Clay, gloss = 0.7) => c.as(MAT.leather, gloss)

// ---------------------------------------------------------------- the spider

const spider = model(
  1.7,
  (root) => {
    const body = named(limb(root, 0, 0.75, 0), 'body')
    limb(body, 0, 0, 0, (c) => {
      fuzz(c, 0.05).ball(
        (x, y, z) =>
          split(
            '#3a2a4a',
            '#b69be0',
            (0.13 -
              abs(abs(x) - 0.35 + 0.35 * abs(((z * 3) % 1) - 0.5)) +
              (y > 0.1 ? 0 : -1)) *
              9,
          ),
        0,
        0.28,
        0.78,
        0.72,
        0.62,
        0.82,
      )
      fuzz(c, 0.04).ball('#3a2a4a', 0, 0, -0.12, 0.5, 0.42, 0.5)
      // A bow tie, for company.
      cloth(c).ball('#e0243a', 0, -0.28, -0.52, 0.06)
      for (const s of [-1, 1])
        cloth(c).skin(
          '#e0243a',
          [
            [0, -0.28, -0.52, 0.03],
            [s * 0.14, -0.27, -0.52, 0.09, 0.03],
            [s * 0.22, -0.27, -0.51, 0.1, 0.03],
            [s * 0.24, -0.27, -0.51, 0, 0],
          ],
          { across: [0, 1, 0], steps: 8 },
        )
      for (const s of [-1, 1])
        paint(c).skin('#fffaf0', [
          [s * 0.09, -0.16, -0.58, 0.04],
          [s * 0.1, -0.27, -0.61, 0.028],
          [s * 0.09, -0.33, -0.6, 0],
        ])
    })
    eyes(body, {
      at: [0.15, 0.13, -0.5],
      r: 0.17,
      iris: '#2a1a3a',
      lid: '#4c3a60',
      big: 0.5,
      out: 0.12,
    })
    eyes(body, {
      at: [0.36, 0.26, -0.36],
      r: 0.09,
      iris: '#2a1a3a',
      lid: '#4c3a60',
      big: 0.6,
      out: 0.5,
      name: 'b',
    })
    for (let k = 0; k < 4; k++)
      for (const s of [1, -1]) {
        const a = 0.75 - k * 0.52
        const leg = named(
          limb(body, s * 0.36, 0.02, -0.12 - a * 0.28),
          `leg${k}${s}`,
        )
        leg.rotation.order = 'YXZ'
        leg.userData.a = a
        limb(leg, 0, 0, 0, (c) => {
          fuzz(c, 0.03).skin(
            (u) => (Math.floor(u * 7) % 2 ? '#b69be0' : '#3a2a4a'),
            [
              [0, 0, 0, 0.08],
              [s * 0.42, 0.42, 0, 0.075],
              [s * 0.78, 0.46, 0, 0.07],
              [s * 1.05, 0.0, 0, 0.055],
              [s * 1.24, -0.62, 0, 0.045],
              [s * 1.28, -0.75, 0, 0],
            ],
            { steps: 26, sides: 12, across: [0, 0, 1] },
          )
          // Eight little boots.
          paint(c).ball('#ffc02e', s * 1.28, -0.7, -0.03, 0.09, 0.07, 0.12)
        })
      }
    limb(root, 0, 1.3, 0.8, (c) =>
      wire(cloth(c), '#f2f6fb', 0.012, [
        [0, 0, 0],
        [0, 4, 0],
        [0, 9, 0],
      ]),
    )
  },
  { furry: true },
)

// -------------------------------------------------------- the lost rubber duck

const duckBody = blend(
  0.16,
  egg(0, 0.42, 0.1, 0.62, 0.42, 0.72),
  egg(0, 0.62, 0.74, 0.2, 0.16, 0.26, { x: 0.7 }),
  egg(0, 0.98, -0.34, 0.42, 0.4, 0.41),
)
const rubberduck = model(2, (root) => {
  const all = named(limb(root, 0, 0, 0), 'all')
  limb(all, 0, 0, 0, (c) => {
    paint(c).sculpt('#ffc91f', duckBody, [0, 0.62, -0.05], 1.6, { fine: 1.7 })
    c.both((p) =>
      paint(p).sculpt(
        '#ffb914',
        blend(
          0.08,
          egg(0.56, 0.5, 0.16, 0.13, 0.22, 0.4, { x: 0.25 }),
          egg(0.58, 0.62, 0.52, 0.09, 0.1, 0.18),
        ),
        [0.56, 0.52, 0.2],
        0.8,
        {},
      ),
    )
    paint(c).skin(
      '#ff6a1f',
      [
        [0, 0.93, -0.66, 0.2, 0.1],
        [0, 0.94, -0.84, 0.23, 0.065],
        [0, 0.97, -0.98, 0.17, 0.04],
        [0, 0.98, -1.03, 0, 0],
      ],
      { steps: 10, sides: 18 },
    )
    paint(c).skin(
      '#e8541a',
      [
        [0, 0.86, -0.66, 0.16, 0.05],
        [0, 0.84, -0.82, 0.18, 0.035],
        [0, 0.84, -0.92, 0, 0],
      ],
      { steps: 8, sides: 16 },
    )
    // A captain's hat, since someone has to steer.
    cloth(c).dome('#ffffff', 0, 1.3, -0.3, 0.34, 0.2, 0.32, 0)
    cloth(c).lathe(['#1d3f9a', '#1d3f9a'], 0, 1.22, -0.3, [
      [0.3, 0],
      [0.31, 0.13],
    ])
    paint(c).skin(
      '#20242e',
      [
        [0, 1.24, -0.56, 0.24, 0.02],
        [0, 1.22, -0.72, 0.2, 0.02],
        [0, 1.21, -0.77, 0, 0],
      ],
      { sides: 14, cup: -0.3 },
    )
    brass(c).ball('#ffd24a', 0, 1.33, -0.6, 0.06, 0.06, 0.03)
  })
  eyes(all, {
    at: [0.2, 1.08, -0.63],
    r: 0.11,
    iris: '#17141f',
    lid: '#ffb914',
    skin: paint,
    big: 0.7,
    out: 0.3,
  })
})

// ----------------------------------------------------- Mother duck and company

function mallard(o: T.Object3D, mum: boolean) {
  const down = mum ? '#9a6d42' : '#ffd84a'
  const dark = mum ? '#5d3f26' : '#c98a24'
  const body = blend(
    0.18,
    egg(0, 0.2, 0.05, 0.42, 0.34, 0.66),
    egg(0, 0.36, 0.62, 0.18, 0.12, 0.28, { x: 0.45 }),
    pill([0, 0.3, -0.42], [0, 0.72, -0.52], 0.2, mum ? 0.15 : 0.2),
  )
  limb(o, 0, 0, 0, (c) => {
    fuzz(c, mum ? 0.02 : 0.05).sculpt(
      (x, y, z) =>
        mix(
          mix(down, mum ? '#e6cda4' : '#fff0a0', rise(0.25, 0, y)),
          dark,
          rise(0.3, 0.6, y) *
            rise(-0.3, 0.1, z) *
            (0.5 + 0.5 * sin(x * 24) * sin(z * 21)),
        ),
      body,
      [0, 0.28, 0],
      1.2,
      { fine: 1.3 },
    )
  })
  for (const s of [1, -1])
    named(
      limb(o, s * 0.36, 0.38, -0.12, (c) => {
        const row = (n: number, long: number, y: number, tone: string) => {
          for (let k = 0; k < n; k++)
            c.as(MAT.feather, 0.4).skin(
              tone,
              [
                [s * 0.03, y - k * 0.055, 0.02 + k * 0.03, 0.03, 0.01],
                [s * 0.07, y - 0.03 - k * 0.055, long * 0.5, 0.075, 0.014],
                [s * 0.02, y + 0.02 - k * 0.05, long, 0, 0],
              ],
              { across: [0, 1, 0], flat: true, steps: 8 },
            )
        }
        if (mum) {
          row(5, 0.75, 0.1, '#7a5433')
          row(3, 0.46, 0.12, '#3b62c4')
        }
        fuzz(c, mum ? 0.015 : 0.05).ball(
          mum ? '#8a6038' : '#ffcf33',
          0.01 * s,
          0.02,
          0.1,
          0.09,
          0.17,
          0.28,
        )
      }),
      `wing${s}`,
    )
  const head = named(limb(o, 0, 0.78, -0.54), 'head')
  limb(head, 0, 0, 0, (c) => {
    const r = mum ? 0.24 : 0.29
    fuzz(c, mum ? 0.02 : 0.05).ball(
      (x, y, z) =>
        split(
          down,
          dark,
          mum
            ? y > 0.42 - 0.1 * abs(x)
              ? 1
              : (0.1 - abs(y - 0.12)) * 9 * (z < 0.2 ? 1 : 0)
            : -1,
        ),
      0,
      0.08,
      0,
      r,
      r * 0.98,
      r * 1.06,
    )
    leather(c, 0.8).skin(
      '#f08a24',
      [
        [0, 0.05, -r * 0.8, 0.12, 0.075],
        [0, 0.02, -r * 1.35, 0.115, 0.045],
        [0, 0.0, -r * 1.8, 0.12, 0.03],
        [0, 0.0, -r * 1.96, 0, 0],
      ],
      { steps: 10, sides: 16 },
    )
    if (mum) {
      // Pearls and a headscarf: she has errands.
      for (let k = 0; k < 12; k++)
        paint(c).ball(
          '#fff6ea',
          sin((k / 12) * PI * 2) * 0.19,
          -0.17,
          0.02 + cos((k / 12) * PI * 2) * 0.19,
          0.034,
        )
      cloth(c).dome('#e0243a', 0, 0.12, 0.03, 0.27, 0.23, 0.28, 0.1, {
        x: 0.35,
      })
      for (let k = 0; k < 7; k++)
        cloth(c).ball(
          '#ffffff',
          sin(k * 2.4) * 0.16,
          0.3 - (k % 3) * 0.03,
          0.05 + cos(k * 2.4) * 0.16,
          0.03,
          0.02,
          0.03,
        )
    } else
      for (const x of [-0.05, 0, 0.05])
        fuzz(c, 0.05).skin('#ffd84a', [
          [x, 0.32, 0.02, 0.03],
          [x * 2, 0.44, 0.06, 0.02],
          [x * 3, 0.5, 0.12, 0],
        ])
  })
  eyes(head, {
    at: [mum ? 0.13 : 0.15, 0.14, mum ? -0.17 : -0.2],
    r: mum ? 0.062 : 0.085,
    iris: '#1a1418',
    lid: down,
    big: 0.8,
    out: 0.5,
  })
}

/** She leads, and four follow. Nought to ten metres of right of way. */
const ducks = model(
  2.3,
  (root) => {
    ;[-1.4, 0.0, 0.72, 1.4, 2.06].forEach((z, k) => {
      const d = named(limb(root, 0, 0, z), `d${k}`)
      const o = limb(d, 0, 0, 0)
      if (k) o.scale.setScalar(0.5)
      else o.scale.setScalar(1.15)
      mallard(o, !k)
    })
  },
  { furry: true },
)

// ------------------------------------------------------------- a pad to bounce

const lilypad = model(1, (root) => {
  const leaf = named(limb(root, 0, 0.12, 0), 'leaf')
  limb(leaf, 0, 0, 0, (c) => {
    const N = 40
    const at: number[] = []
    const nor: number[] = []
    const uv: number[] = []
    const paintAt = (r: number, a: number) => {
      const vein =
        abs((((a / (PI * 2)) * 11 + 0.5) % 1) - 0.5) < 0.05 + 0.03 * (1 - r)
      return vein ? '#b6e06a' : mix('#3fa34d', '#7fcf52', r)
    }
    void paintAt
    const rings = [0, 0.2, 0.45, 0.7, 0.88, 0.97, 1, 1.0]
    for (let k = 0; k <= N; k++) {
      const a = 0.24 + (k / N) * (PI * 2 - 0.48)
      rings.forEach((r, i) => {
        const R0 = r * 2.55
        const lift =
          i === rings.length - 1
            ? -0.02
            : r > 0.9
              ? (r - 0.88) * 3.4
              : 0.05 * sin(a * 11) * r
        at.push(sin(a) * R0, lift + 0.03, cos(a) * R0)
        nor.push(0, 1, 0)
        uv.push(r, k / N)
      })
    }
    const M = rings.length
    leather(c, 0.85).sheet('#58b84d', M, at, nor, uv)
    for (let k = 0; k <= 10; k++) {
      const a = 0.24 + (k / 10) * (PI * 2 - 0.48)
      wire(
        leather(c, 0.8),
        '#c3ea78',
        0.03,
        [
          [0, 0.07, 0],
          [sin(a) * 1.2, 0.09, cos(a) * 1.2],
          [sin(a) * 2.3, 0.1 + 0.04 * sin(a * 11), cos(a) * 2.3],
        ],
        8,
        6,
      )
    }
    const rim: Triple[] = []
    for (let k = 0; k <= N; k++) {
      const a = 0.24 + (k / N) * (PI * 2 - 0.48)
      rim.push([sin(a) * 2.54, 0.42, cos(a) * 2.54])
    }
    wire(leather(c, 0.8), '#8fd15a', 0.06, rim, 60, 8)
    // Rings that say: here.
    for (const r of [0.7, 1.35])
      leather(c, 0.9).hoop(
        '#fff27a',
        0,
        0.1,
        0,
        r,
        0.045,
        undefined,
        PI * 2,
        0.5,
      )
    for (let k = 0; k < 6; k++)
      c.as(MAT.glass, 1).ball(
        '#dff4ff',
        sin(k * 2.1) * (0.9 + (k % 3) * 0.45),
        0.13,
        cos(k * 2.1) * (0.9 + (k % 3) * 0.45),
        0.1 + (k % 2) * 0.05,
        0.06,
      )
  })
  const lily = named(limb(leaf, 1.55, 0.2, 1.25), 'lily')
  limb(lily, 0, 0, 0, (c) => {
    for (let ring = 0; ring < 3; ring++)
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * PI * 2 + ring * 0.35
        const out = [0.62, 0.46, 0.3][ring]
        const up = [0.22, 0.42, 0.55][ring]
        leather(c, 0.6).skin(
          (u) => mix('#ff6fb1', '#fff2f8', 1 - u * 0.75),
          [
            [0, 0, 0, 0.05, 0.02],
            [sin(a) * out * 0.6, up * 0.35, cos(a) * out * 0.6, 0.15, 0.03],
            [sin(a) * out, up, cos(a) * out, 0, 0],
          ],
          { steps: 7, across: [cos(a), 0, -sin(a)], cup: 0.5 },
        )
      }
    fuzz(c, 0.03).ball('#ffc531', 0, 0.16, 0, 0.13, 0.12, 0.13)
  })
})

// ----------------------------------------------------------------- the tongue

/** The frog sits on the bank. His tongue is the hazard. */
const frog = model(3.2, (root) => {
  const all = named(limb(root, 0, 0, 0), 'frog')
  limb(all, 0, 0, 0, (c) => {
    wet(c, 0.8).sculpt(
      (x, y, z) =>
        split(
          mix(
            '#4fb04a',
            '#2f8a3e',
            0.5 + 0.5 * sin(x * 13 + 1) * sin(z * 11) * sin(y * 9 + 2),
          ),
          '#e8f0a8',
          (0.34 - y - 0.3 * max(0, z)) * 8 * (z < 0.35 ? 1 : 0) - 0.1,
        ),
      blend(
        0.16,
        egg(0, 0.5, 0.18, 0.56, 0.46, 0.62, { x: -0.35 }),
        egg(0, 0.78, -0.3, 0.52, 0.3, 0.42),
        twin(egg(0.27, 1.02, -0.24, 0.17, 0.17, 0.17)),
        twin(egg(0.52, 0.28, 0.42, 0.24, 0.26, 0.42)),
      ),
      [0, 0.62, 0.02],
      1.4,
      { fine: 1.6 },
    )
    c.both((p) => {
      const s = wet(p, 0.8)
      s.skin(
        '#4fb04a',
        [
          [0.38, 0.52, -0.3, 0.13],
          [0.52, 0.3, -0.42, 0.1],
          [0.5, 0.08, -0.52, 0.09],
          [0.52, 0.05, -0.62, 0],
        ],
        { steps: 12 },
      )
      for (const k of [-1, 0, 1]) {
        s.skin(
          '#7fcf52',
          [
            [0.5, 0.05, -0.52, 0.04],
            [0.5 + k * 0.13, 0.035, -0.74, 0.035],
            [0.5 + k * 0.16, 0.035, -0.82, 0.055, 0.03],
            [0.5 + k * 0.17, 0.035, -0.88, 0],
          ],
          { steps: 8 },
        )
        s.skin(
          '#7fcf52',
          [
            [0.7, 0.05, 0.18, 0.06],
            [0.78 + k * 0.13, 0.035, -0.12, 0.04],
            [0.8 + k * 0.17, 0.035, -0.24, 0.06, 0.03],
            [0.8 + k * 0.18, 0.035, -0.3, 0],
          ],
          { steps: 8 },
        )
      }
      s.ball('#2f8a3e', 0.06, 0.93, -0.68, 0.022, 0.016, 0.02)
    })
    // The widest smile on the creek.
    const lip: Triple[] = []
    for (let k = 0; k <= 12; k++) {
      const a = (k / 12 - 0.5) * 2.5
      lip.push([
        sin(a) * 0.5,
        0.74 + 0.07 * (abs(k / 12 - 0.5) * 2) ** 2,
        -0.3 - cos(a) * 0.42,
      ])
    }
    wire(wet(c, 0.4), '#1f5a2a', 0.016, lip, 24, 6)
  })
  const sac = named(limb(all, 0, 0.56, -0.5), 'sac')
  limb(sac, 0, 0, 0, (c) =>
    c.as(MAT.latex, 0.9).ball('#f2f0b0', 0, 0, 0, 0.3, 0.22, 0.24),
  )
  const jaw = named(limb(all, 0, 0.74, -0.66), 'mouth')
  limb(jaw, 0, 0, 0, (c) =>
    wet(c, 0.6).ball('#5a1420', 0, 0, 0, 0.2, 0.13, 0.1),
  )
  eyes(all, {
    at: [0.28, 1.06, -0.3],
    r: 0.15,
    iris: '#e8a51f',
    white: '#e8a51f',
    lid: '#3f9a42',
    skin: (c) => wet(c, 0.8),
    big: 0.5,
    slit: 0.4,
    out: 0.45,
  })
  // A crown: he is still waiting.
  limb(all, 0, 1.06, -0.02, (c) => {
    brass(c).lathe('#ffc93c', 0, 0, 0, [
      [0.17, 0],
      [0.18, 0.09],
    ])
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * PI * 2
      brass(c).rod(
        '#ffc93c',
        [sin(a) * 0.17, 0.07, cos(a) * 0.17],
        [sin(a) * 0.21, 0.2, cos(a) * 0.21],
        0.035,
        0.008,
      )
      paint(c).ball(
        k % 2 ? '#e0243a' : '#2f7bff',
        sin(a) * 0.215,
        0.22,
        cos(a) * 0.215,
        0.028,
      )
    }
  })
  const tongue = named(limb(root, 0, 0.74, -0.6), 'tongue')
  limb(tongue, 0, 0, 0, (c) => {
    wet(c, 1).skin(
      '#ff6f8d',
      [
        [0, 0, 0, 0.1, 0.06],
        [0, 0, -0.5, 0.085, 0.05],
        [0, 0, -1, 0.09, 0.05],
      ],
      { steps: 10, sides: 16, open: true },
    )
  })
  const tip = named(limb(root, 0, 0.7, -1.6), 'tip')
  limb(tip, 0, 0, 0, (c) => {
    wet(c, 1).ball('#ff6f8d', 0, 0, 0.05, 0.27, 0.2, 0.32)
    wet(c, 1).ball('#ff93aa', 0, 0.1, -0.06, 0.17, 0.1, 0.18)
  })
})

// ------------------------------------------------------------- the dragonfly

const dragonfly = model(1.9, (root) => {
  const all = named(limb(root, 0, 0.8, 0), 'all')
  limb(all, 0, 0, 0, (c) => {
    shell(c).ball('#1fb0b8', 0, 0, -0.25, 0.26, 0.26, 0.36)
    shell(c).ball('#148a9a', 0, 0.02, -0.68, 0.18)
    shell(c).skin(
      (u) => (Math.floor(u * 9) % 2 ? '#1f6fd0' : '#2fd0c0'),
      [
        [0, 0, 0, 0.17],
        [0, 0.02, 0.5, 0.11],
        [0, 0.06, 1.1, 0.085],
        [0, 0.1, 1.65, 0.1],
        [0, 0.12, 1.85, 0],
      ],
      { steps: 30, sides: 16 },
    )
    // Goggles and a flying scarf.
    for (const s of [-1, 1]) {
      brass(c).hoop('#d9a441', s * 0.16, 0.06, -0.8, 0.17, 0.035, {
        x: PI / 2,
        z: 0,
      })
      c.as(MAT.glass, 1).ball('#ff7a3a', s * 0.17, 0.06, -0.74, 0.19, 0.2, 0.17)
      for (let k = 0; k < 3; k++)
        shell(c).skin('#143a4a', [
          [s * 0.1, -0.2, -0.45 + k * 0.17, 0.025],
          [s * 0.28, -0.32, -0.42 + k * 0.18, 0.02],
          [s * 0.24, -0.52, -0.38 + k * 0.18, 0.015],
        ])
    }
    cloth(c).hoop('#e0243a', 0, 0, -0.54, 0.17, 0.05, { x: PI / 2 })
    wire(shell(c), '#143a4a', 0.012, [
      [-0.09, -0.08, -0.85],
      [0, -0.12, -0.87],
      [0.09, -0.08, -0.85],
    ])
  })
  const scarf = chain(
    all,
    [0.05, 0.12, -0.5],
    [
      [0, 0, 0],
      [0, 0.03, 0.4],
      [0, 0.03, 0.8],
      [0, 0.02, 1.15],
    ],
    (c) =>
      cloth(c).skin(
        '#e0243a',
        [
          [0, 0, 0, 0.08, 0.02],
          [0, 0.03, 0.4, 0.12, 0.018],
          [0, 0.03, 0.8, 0.13, 0.018],
          [0, 0.02, 1.15, 0.14, 0.015],
        ],
        { steps: 14 },
      ),
  )
  scarf.forEach((j, i) => named(j, `s${i}`))
  for (const k of [0, 1])
    for (const s of [1, -1])
      named(
        limb(all, s * 0.14, 0.2, -0.38 + k * 0.28, (c) => {
          c.as(MAT.glass, 1, 0, 0.3).skin(
            '#d4f4ff',
            [
              [0, 0, 0, 0.05, 0.012],
              [s * 0.5, 0.04, k * 0.1 - 0.06, 0.16, 0.012],
              [s * 1.15, 0.06, k * 0.22 - 0.14, 0.2, 0.012],
              [s * 1.5, 0.05, k * 0.3 - 0.18, 0, 0],
            ],
            { steps: 14, across: [0, 0, 1] },
          )
          for (const v of [-1, 0, 1])
            wire(
              shell(c),
              '#2f8fa8',
              0.012,
              [
                [0, 0.02, 0],
                [s * 0.6, 0.06, k * 0.1 - 0.06 + v * 0.08],
                [s * 1.35, 0.07, k * 0.26 - 0.16 + v * 0.07],
              ],
              6,
              4,
            )
          shell(c).ball(
            '#e0243a',
            s * 1.3,
            0.07,
            k * 0.24 - 0.24,
            0.07,
            0.015,
            0.04,
          )
        }),
        `wing${k}${s}`,
      )
})

// ------------------------------------------------------------------- the ants

const LOADS: ((c: Clay) => void)[] = [
  // The first has a flag, or how would they know?
  (c) => {
    cloth(c).rod('#8a5a34', [0, 0, 0], [0, 1.25, 0.05], 0.025)
    cloth(c).soft('#ffffff', 0.32, 1.05, 0.05, 0.6, 0.38, 0.03, 0.01)
    for (let k = 0; k < 6; k++)
      cloth(c).soft(
        '#e0243a',
        0.1 + (k % 3) * 0.2,
        k < 3 ? 1.145 : 0.955,
        0.03,
        0.1,
        0.19,
        0.035,
        0.005,
      )
  },
  (c) => {
    c.as(MAT.straw, 0.3).soft('#e9b45f', 0, 0.36, 0, 0.72, 0.42, 0.62, 0.12)
    c.as(MAT.leather, 0.2).soft(
      '#fbe7b8',
      0,
      0.36,
      -0.03,
      0.62,
      0.32,
      0.62,
      0.08,
    )
  },
  (c) => {
    // A sandwich, minus one bite.
    c.as(MAT.leather, 0.2).soft('#f3d9a0', 0, 0.22, 0, 0.95, 0.12, 0.8, 0.04)
    leather(c).soft('#5fbf46', 0, 0.31, 0, 1.05, 0.05, 0.88, 0.02)
    leather(c).soft('#ff8a8a', 0, 0.37, 0, 0.94, 0.07, 0.8, 0.02)
    leather(c).soft('#ffd24a', 0, 0.43, 0, 1.0, 0.04, 0.84, 0.015, { y: 0.1 })
    c.as(MAT.leather, 0.2).soft('#f3d9a0', 0, 0.52, 0, 0.95, 0.12, 0.8, 0.04)
    paint(c).ball('#3f8f3a', 0, 0.66, 0, 0.12, 0.09, 0.12)
    cloth(c).rod('#c98f55', [0, 0.55, 0], [0, 0.92, 0], 0.014)
  },
  (c) => {
    // The last one carries the grape.
    c.as(MAT.latex, 1).ball('#7a35b0', 0, 0.52, 0, 0.5, 0.54, 0.5)
    c.as(MAT.fur, 0.3, 0).rod('#6b4a26', [0, 1.02, 0], [0.05, 1.2, 0], 0.035)
  },
]

const ants = model(1.05, (root) => {
  LOADS.forEach((load, k) => {
    const a = named(limb(root, 0, 0, -3.2 + k * 2.15), `ant${k}`)
    const body = named(limb(a, 0, 0.62, 0), `body${k}`)
    const TONE = '#8f2f22'
    limb(body, 0, 0, 0, (c) => {
      shell(c).ball(TONE, 0, 0.06, 0.72, 0.33, 0.29, 0.46, { x: -0.2 })
      for (const z of [0.6, 0.78, 0.94])
        shell(c).hoop(
          '#6b2018',
          0,
          0.06,
          z,
          0.31 - abs(z - 0.72) * 0.3,
          0.015,
          { x: PI / 2 },
        )
      shell(c).ball(TONE, 0, 0, 0.12, 0.2, 0.19, 0.28)
      shell(c).ball(TONE, 0, 0.1, -0.42, 0.29, 0.27, 0.27)
      for (const s of [-1, 1]) {
        shell(c).skin(
          '#3a1510',
          [
            [s * 0.1, 0.3, -0.55, 0.025],
            [s * 0.2, 0.56, -0.68, 0.022],
            [s * 0.26, 0.6, -0.95, 0.018],
            [s * 0.27, 0.58, -1.0, 0.035],
          ],
          { steps: 10 },
        )
        shell(c).skin('#3a1510', [
          [s * 0.11, -0.04, -0.62, 0.04],
          [s * 0.13, -0.08, -0.76, 0.03],
          [s * 0.03, -0.09, -0.83, 0],
        ])
        // It holds its load up with its front legs.
        shell(c).skin(
          '#5a1c14',
          [
            [s * 0.15, 0.06, 0.0, 0.035],
            [s * 0.34, 0.28, 0.02, 0.03],
            [s * 0.28, 0.6, 0.06, 0.025],
          ],
          { steps: 8 },
        )
      }
      paint(c).ball('#ffd24a', 0, 0.36, -0.42, 0.2, 0.12, 0.2)
    })
    eyes(body, {
      at: [0.13, 0.16, -0.62],
      r: 0.095,
      iris: '#1a1012',
      lid: TONE,
      skin: shell,
      big: 0.6,
      out: 0.35,
      name: `e${k}`,
    })
    named(limb(body, 0, 0.42, 0.12, load), `load${k}`)
    for (let i = 0; i < 2; i++)
      for (const s of [1, -1]) {
        const leg = named(
          limb(body, s * 0.14, -0.04, 0.12 + i * 0.2),
          `l${k}${i}${s}`,
        )
        limb(leg, 0, 0, 0, (c) =>
          shell(c).skin(
            '#5a1c14',
            [
              [0, 0, 0, 0.04],
              [s * 0.36, 0.16, i * 0.16 - 0.06, 0.035],
              [s * 0.56, -0.3, i * 0.3 - 0.1, 0.028],
              [s * 0.66, -0.58, i * 0.36 - 0.14, 0.03],
            ],
            { steps: 12, across: [0, 0, 1] },
          ),
        )
      }
  })
})

// ------------------------------------------------------------------ the snail

const snail = model(2.1, (root) => {
  const all = named(limb(root, 0, 0, 0), 'all')
  limb(all, 0, 0, 0, (c) => {
    wet(c, 0.95).skin(
      (u, a) =>
        mix('#d9b48a', '#a97a52', 0.4 + 0.4 * sin(a * 7 + u * 30) * 0.6),
      [
        [0, 0.05, 1.5, 0],
        [0, 0.08, 1.2, 0.2, 0.08],
        [0, 0.16, 0.6, 0.38, 0.17],
        [0, 0.2, 0, 0.42, 0.22],
        [0, 0.26, -0.6, 0.38, 0.26],
        [0, 0.55, -0.95, 0.27, 0.3],
        [0, 0.78, -1.14, 0.22, 0.2],
        [0, 0.82, -1.34, 0],
      ],
      { steps: 34, sides: 24 },
    )
    wire(wet(c, 0.4), '#6b4330', 0.012, [
      [-0.11, 0.7, -1.3],
      [0, 0.66, -1.34],
      [0.11, 0.7, -1.3],
    ])
    // A racing number, bless him.
    for (const s of [-1, 1]) {
      paint(c).disc('#ffffff', s * 0.545, 0.95, 0.22, 0.24, 0.05, 'x', 0.02)
      paint(c).soft('#e0243a', s * 0.58, 0.95, 0.22, 0.03, 0.3, 0.07, 0.01)
    }
    // A shell in one long roll.
    const roll: [number, number, number, number, number][] = []
    for (let k = 0; k <= 40; k++) {
      const u = k / 40
      const a = u * PI * 2 * 2.4 + 0.4
      const r = 0.72 * (1 - u) ** 0.9
      roll.push([
        0,
        0.98 + sin(a) * r * 0.98,
        0.22 + cos(a) * r,
        0.46 * (1 - u * 0.62),
        0.34 * (1 - u) + 0.05,
      ])
    }
    shell(c).skin(
      (u, a) =>
        mix(
          mix('#ff9a3d', '#e2542a', u),
          '#fff0c4',
          0.75 * max(0, sin(a * 2 + u * 60)) ** 3,
        ),
      roll,
      { steps: 90, sides: 20, across: [1, 0, 0] },
    )
  })
  for (const s of [1, -1]) {
    const stalk = named(limb(all, s * 0.12, 0.92, -1.16), `stalk${s}`)
    limb(stalk, 0, 0, 0, (c) =>
      wet(c, 0.9).skin(
        '#c99f74',
        [
          [0, -0.05, 0, 0.055],
          [s * 0.06, 0.25, -0.04, 0.045],
          [s * 0.12, 0.52, -0.08, 0.05],
        ],
        { steps: 8 },
      ),
    )
    const ball = limb(stalk, s * 0.12, 0.6, -0.08)
    eyes(ball, {
      at: [0, 0, 0],
      r: 0.13,
      iris: '#3a2413',
      lid: '#b78a60',
      skin: (c) => wet(c, 0.9),
      big: 0.6,
      one: true,
      name: s > 0 ? 'r' : 'l',
    })
  }
})

// --------------------------------------------------------------- the ladybird

const ladybird = model(1, (root) => {
  const all = named(limb(root, 0, 0.35, 0), 'all')
  limb(all, 0, 0, 0, (c) => {
    shell(c).ball('#1c1a20', 0, 0.12, 0.1, 1.9, 0.5, 2.0)
    shell(c).ball('#1c1a20', 0, 0.35, -1.85, 0.85, 0.62, 0.62)
    for (const s of [-1, 1]) {
      paint(c).ball('#ffffff', s * 0.62, 0.62, -1.75, 0.26, 0.22, 0.26)
      shell(c).skin(
        '#1c1a20',
        [
          [s * 0.3, 0.75, -2.1, 0.05],
          [s * 0.5, 1.2, -2.4, 0.045],
          [s * 0.7, 1.25, -2.65, 0.1],
        ],
        { steps: 8 },
      )
      for (let k = 0; k < 3; k++)
        shell(c).skin(
          '#1c1a20',
          [
            [s * 1.5, 0.1, -0.9 + k * 0.95, 0.13],
            [s * 2.15, 0.12, -1.0 + k * 1.05, 0.12],
            [s * 2.45, -0.32, -1.05 + k * 1.1, 0.09],
          ],
          { steps: 8 },
        )
    }
  })
  eyes(all, {
    at: [0.34, 0.6, -2.18],
    r: 0.24,
    iris: '#1c1a20',
    lid: '#2a2730',
    skin: shell,
    big: 0.55,
    out: 0.2,
  })
  for (const s of [1, -1]) {
    const wing = named(limb(all, 0, 0.55, -1.3), `wing${s}`)
    limb(wing, 0, -0.55, 1.3, (c) => {
      const DOTS = [
        [0.85, -0.75],
        [1.15, 0.35],
        [0.7, 1.15],
        [0.42, 0.2],
      ]
      shell(c).sculpt(
        (x, _y, z) => {
          let d = -1
          for (const [a, b] of DOTS)
            d = max(d, 0.3 - Math.hypot(abs(x) - a, z - b))
          return split('#e8262e', '#1c1a20', max(d * 8, (0.045 - abs(x)) * 20))
        },
        (x, y, z) => {
          const e = egg(0, 0.18, 0.15, 2.05, 1.12, 2.1)(x, y, z)
          return max(e, -s * x + 0.015, 0.1 - y)
        },
        [s * 0.9, 0.5, 0.1],
        2.6,
        { fine: 1.6, pole: [0, 1, 0] },
      )
    })
  }
})

// ------------------------------------------------------- water, by the bucket

const droplet = model(1.7, (root) => {
  const all = named(limb(root, 0, 0.9, 0), 'all')
  limb(all, 0, 0, 0, (c) => {
    c.as(MAT.glass, 1, 0, 0.75).skin(
      (u) => mix('#5fb8ff', '#d8f2ff', u),
      [
        [0, -0.9, 0, 0],
        [0, -0.84, 0, 0.42],
        [0, -0.5, 0, 0.8],
        [0, 0, 0, 0.88],
        [0, 0.5, 0, 0.6],
        [0, 1.0, 0, 0.24],
        [0, 1.5, 0, 0],
      ],
      { steps: 26, sides: 30 },
    )
    paint(c).ball('#ffffff', -0.36, 0.24, -0.66, 0.15, 0.24, 0.08, {
      z: 0.3,
      y: 0.5,
    })
    paint(c).ball('#ffffff', -0.5, -0.14, -0.66, 0.07, 0.08, 0.05)
  })
})

// -------------------------------------------------------- pink and full of air

const flamingo = model(1.55, (root) => {
  const all = named(limb(root, 0, 0, 0), 'all')
  limb(all, 0, 0, 0, (c) => {
    const p = c.as(MAT.latex, 1)
    p.hoop('#ff6fae', 0, 0.3, 0, 0.92, 0.36)
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * PI * 2
      wire(
        p,
        '#ff96c4',
        0.02,
        [
          [sin(a) * 0.6, 0.45, cos(a) * 0.6],
          [sin(a) * 0.92, 0.67, cos(a) * 0.92],
          [sin(a) * 1.24, 0.45, cos(a) * 1.24],
        ],
        6,
        5,
      )
    }
    p.skin(
      '#ff6fae',
      [
        [0, 0.5, -0.86, 0.3],
        [0, 0.95, -1.12, 0.24],
        [0, 1.5, -1.05, 0.19],
        [0, 1.95, -0.86, 0.18],
        [0, 2.2, -1.02, 0.2],
        [0, 2.15, -1.3, 0.22],
        [0, 2.0, -1.5, 0.12],
      ],
      { steps: 34, sides: 22 },
    )
    p.skin(
      (u) => (u > 0.45 ? '#20242e' : '#fff3e6'),
      [
        [0, 2.06, -1.42, 0.15],
        [0, 1.92, -1.62, 0.11],
        [0, 1.7, -1.68, 0.06],
        [0, 1.62, -1.66, 0],
      ],
      { steps: 14 },
    )
    for (const s of [-1, 1]) {
      p.ball('#ff8fc0', s * 1.18, 0.7, 0.2, 0.2, 0.34, 0.55, { x: -0.35 })
      paint(c).ball('#20242e', s * 0.17, 2.24, -1.24, 0.07)
      // Sunglasses.
      paint(c).disc('#ffffff', s * 0.2, 2.24, -1.24, 0.17, 0.05, 'x', 0.02, 24)
      c.as(MAT.glass, 1).disc(
        '#20242e',
        s * 0.225,
        2.24,
        -1.24,
        0.13,
        0.04,
        'x',
        0.01,
        24,
      )
    }
    paint(c).lathe('#ffd24a', 0.5, 0.62, 0.6, [
      [0.08, 0],
      [0.08, 0.08],
      [0.05, 0.1],
      [0, 0.1],
    ])
  })
})

// ------------------------------------------------------------- the roadrunner

const roadrunner = model(1.5, (root) => {
  const all = named(limb(root, 0, 0.62, 0), 'all')
  limb(all, 0, 0, 0, (c) => {
    fuzz(c, 0.02).sculpt(
      (x, y, z) =>
        mix(
          mix('#7a5a3e', '#f2e6d0', rise(0.05, -0.22, y)),
          '#2f2620',
          0.55 * (0.5 + 0.5 * sin(x * 30 + z * 9) * sin(z * 26)),
        ),
      blend(
        0.12,
        egg(0, 0, 0.1, 0.25, 0.24, 0.48, { x: 0.2 }),
        pill([0, 0.12, -0.28], [0, 0.42, -0.52], 0.15, 0.11),
        egg(0, 0.52, -0.62, 0.15, 0.14, 0.19),
      ),
      [0, 0.12, -0.1],
      1.1,
      { fine: 1.3 },
    )
    leather(c).skin('#3a3a42', [
      [0, 0.52, -0.76, 0.05, 0.045],
      [0, 0.52, -1.0, 0.03, 0.03],
      [0, 0.48, -1.13, 0],
    ])
    for (let k = 0; k < 6; k++)
      c.as(MAT.feather, 0.4).skin(
        k % 2 ? '#2f5f8f' : '#3a2c22',
        [
          [0, 0.6, -0.56 + k * 0.035, 0.03, 0.01],
          [0, 0.76 - k * 0.012, -0.44 + k * 0.07, 0.05, 0.012],
          [0, 0.84 - k * 0.04, -0.3 + k * 0.09, 0, 0],
        ],
        { across: [1, 0, 0], flat: true },
      )
    for (const k of [-2, -1, 0, 1, 2])
      c.as(MAT.feather, 0.5).skin(
        k % 2 ? '#2a4a68' : '#4a3a2c',
        [
          [k * 0.03, 0.04, 0.5, 0.05, 0.012],
          [k * 0.09, 0.16, 0.95, 0.08, 0.014],
          [k * 0.14, 0.36, 1.42, 0, 0],
        ],
        { flat: true, steps: 10 },
      )
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++)
        c.as(MAT.feather, 0.4).skin(
          k % 2 ? '#5a4433' : '#3a2c22',
          [
            [s * 0.23, 0.12 - k * 0.06, -0.15, 0.03, 0.012],
            [s * 0.29, 0.06 - k * 0.06, 0.15, 0.07, 0.014],
            [s * 0.24, 0.04 - k * 0.05, 0.5, 0, 0],
          ],
          { across: [0, 1, 0], flat: true },
        )
    // Santa sent him ahead.
    cloth(c).skin(
      '#e0243a',
      [
        [0, 0.62, -0.62, 0.13],
        [0, 0.8, -0.56, 0.09],
        [0.05, 0.92, -0.42, 0.045],
        [0.09, 0.86, -0.32, 0.03],
      ],
      { steps: 12 },
    )
    fuzz(c, 0.03).hoop('#ffffff', 0, 0.62, -0.62, 0.125, 0.035)
    fuzz(c, 0.03).ball('#ffffff', 0.1, 0.84, -0.28, 0.055)
  })
  eyes(all, {
    at: [0.1, 0.55, -0.7],
    r: 0.06,
    iris: '#e0561f',
    lid: '#7a5a3e',
    big: 0.5,
    out: 0.7,
  })
  for (const s of [1, -1]) {
    const leg = named(limb(all, s * 0.11, -0.16, 0.08), `leg${s}`)
    limb(leg, 0, 0, 0, (c) => {
      const p = leather(c, 0.4)
      p.skin(
        '#d9a06a',
        [
          [0, 0.04, 0, 0.05],
          [0, -0.18, 0.1, 0.03],
          [0, -0.42, -0.02, 0.026],
        ],
        { steps: 8 },
      )
      for (const k of [-1, 0, 1])
        p.rod(
          '#d9a06a',
          [0, -0.42, -0.02],
          [k * 0.08, -0.45, -0.2],
          0.022,
          0.012,
        )
      p.rod('#d9a06a', [0, -0.42, -0.02], [0, -0.45, 0.12], 0.02, 0.012)
    })
  }
})

// ------------------------------------------------------------- the beach ball

const beachball = model(1.9, (root) => {
  named(limb(root, 0, 1, 0), 'ball')
  limb(get(root, 'ball'), 0, 0, 0, (c) => {
    const TONES = [
      '#ff3b3b',
      '#ffffff',
      '#ffc531',
      '#ffffff',
      '#2f8bff',
      '#ffffff',
    ]
    c.as(MAT.latex, 1).crisp.ball(
      (x, y, z) => {
        if (abs(y) > 0.955) return '#ffffff'
        return TONES[Math.floor(((Math.atan2(x, z) / (PI * 2) + 1) % 1) * 6)]
      },
      0,
      0,
      0,
      0.99,
      0.99,
      0.99,
      undefined,
      1.6,
    )
    for (let k = 0; k < 6; k++)
      c.as(MAT.latex, 0.6).hoop(
        '#ffffff',
        0,
        0,
        0,
        0.985,
        0.012,
        { x: PI / 2, z: 0, y: 0 },
        PI * 2,
      )
    paint(c).lathe('#ffffff', 0, 0.97, 0, [
      [0.07, 0],
      [0.07, 0.05],
      [0, 0.06],
    ])
  })
})

export const WILD: Record<string, Role> = {
  spider: {
    make: spider,
    radius: 4,
    always: true,
    reach: 130,
    play(o, p, f, m) {
      const go = clamp(abs(p.vLat) / 3)
      o.rotateY(PI + (p.vLat > 0 ? 0.5 : -0.5) * go)
      const step = m.far * 2.6
      get(o, 'body').position.y =
        0.75 + 0.04 * sin(step * 2) + 0.05 * sin(f.t * 2)
      for (let k = 0; k < 4; k++)
        for (const s of [1, -1]) {
          const g = get(o, `leg${k}${s}`)
          const w = step * 2 + k * PI * 0.9 + (s > 0 ? 0 : PI)
          g.rotation.y =
            s * (g.userData.a as number) + 0.24 * sin(w) * (0.2 + go)
          g.rotation.z = s * 0.3 * max(0, cos(w)) * (0.1 + go)
        }
      gaze(o, f.t, { shut: 0, x: 0.3 * sin(f.t * 1.7) })
      gaze(o, f.t + 1, { shut: 0, name: 'b' })
    },
  },
  rubberduck: {
    make: rubberduck,
    radius: 3,
    always: true,
    reach: 140,
    play(o, p, f) {
      o.rotateY(PI + 0.5 * sin(f.t * 0.9))
      const all = get(o, 'all')
      all.rotation.set(
        0.1 * sin(f.t * 2.1),
        0,
        0.16 * sin(f.t * 1.6) + clamp(p.vLat * 0.03, -0.2, 0.2),
      )
      all.position.y = 0.06 * sin(f.t * 2.4) - 0.05
      gaze(o, f.t, { shut: 0.05 })
    },
  },
  ducks: {
    make: ducks,
    radius: 8,
    always: true,
    reach: 180,
    play(o, p, f, m) {
      m.a = toward(m.a || across(p.vLat || 1), across(p.vLat || 1), f.dt * 3)
      o.rotation.y = -p.yaw + m.a
      for (let k = 0; k < 5; k++) {
        const d = get(o, `d${k}`)
        const w = f.t * (k ? 7 : 2.4) - k * 1.1
        d.position.y = -0.08 + (k ? 0.03 : 0.05) * sin(w) + (k ? 0.03 : 0)
        d.rotation.set(
          0.05 * sin(w + 1),
          0.12 * sin(f.t * 1.3 - k * 0.8),
          0.07 * sin(w * 0.7),
        )
        d.position.x = 0.12 * sin(f.t * 1.3 - k * 0.8)
        const head = get(d, 'head')
        head.rotation.set(
          0.12 * sin(w),
          k ? 0.5 * sin(f.t * 1.9 + k) : 0.25 * sin(f.t * 0.9),
          0,
        )
        for (const s of [1, -1])
          get(d, `wing${s}`).rotation.z =
            s * (k === 4 ? 0.5 + 0.5 * sin(f.t * 22) : 0.04)
        gaze(d, f.t + k, { shut: 0.06 })
      }
    },
  },
  lilypad: {
    make: lilypad,
    radius: 3.4,
    always: true,
    reach: 130,
    play(o, p, f, m) {
      if ((f.struck?.(p.id) ?? 0) > 0.96) m.b = f.t
      const u = clamp(1 - (f.t - m.b) / 1.2)
      const y = m.b ? boing(u) : 0
      const leaf = get(o, 'leaf')
      o.rotation.y = -p.yaw + p.id * 1.7
      leaf.position.y = 0.12 + 0.05 * sin(f.t * 2 + p.id) + 0.55 * y
      leaf.rotation.set(
        0.05 * sin(f.t * 1.4 + p.id) + 0.1 * y,
        0,
        0.05 * cos(f.t * 1.1 + p.id),
      )
      get(o, 'lily').scale.setScalar(1 + 0.4 * abs(y))
    },
  },
  tongue: {
    make: frog,
    radius: 22,
    always: true,
    reach: 190,
    play(o, p, f, m) {
      // He sits on the right bank. The tongue goes out to where the hazard is.
      const bank = 16.5
      const reach = p.active ? max(0, bank - p.lateral) : 0
      const x = p.x + cos(p.yaw) * (bank - p.lateral)
      const z = p.z + sin(p.yaw) * (bank - p.lateral)
      o.position.set(x, p.ground + 0.9, z)
      m.a += ((p.cue ? 1 : 0) - m.a) * min(1, f.dt * 6)
      o.rotation.y = -p.yaw + PI / 2 - 0.5 * (1 - m.a) * (p.active ? 0 : 1)
      const out = max(0.02, reach / 3.2 - 0.6)
      const tongue = get(o, 'tongue')
      const tip = get(o, 'tip')
      tongue.visible = tip.visible = p.active && reach > 1.5
      const droop = -0.36
      tongue.rotation.x = Math.atan2(droop, out)
      tongue.scale.set(1, 1, Math.hypot(out, droop))
      tip.position.set(0, 0.74 + droop, -0.6 - out)
      tip.rotation.set(0, 0, 0.2 * sin(f.t * 40))
      get(o, 'mouth').scale.set(1, p.active ? 1.5 : p.cue ? 0.8 : 0.1, 1)
      const croak = p.active || p.cue ? 0 : max(0, sin(f.t * 3)) ** 3
      get(o, 'sac').scale.setScalar(0.8 + 0.75 * croak + 0.3 * m.a)
      get(o, 'frog').scale.set(
        1,
        1 - 0.12 * m.a + (p.active ? 0.05 : 0),
        1 + 0.06 * m.a,
      )
      gaze(o, f.t, {
        shut: p.active ? 0.6 : p.cue ? 0 : 0.2,
        blink: !p.cue,
        x: 0.3 * sin(f.t * 0.7) * (1 - m.a),
      })
    },
  },
  dragonfly: {
    make: dragonfly,
    radius: 4,
    reach: 170,
    play(o, p, f) {
      o.rotation.y = -p.yaw + across(p.vLat)
      const all = get(o, 'all')
      all.position.y = 0.8 + 0.2 * sin(f.t * 5)
      all.rotation.set(-0.12, 0, 0.25 * sin(f.t * 3))
      for (const k of [0, 1])
        for (const s of [1, -1])
          get(o, `wing${k}${s}`).rotation.set(
            0,
            s * (k ? 0.22 : -0.12),
            s * 0.55 * sin(f.t * 70 + k * 2),
          )
      for (let i = 0; i < 3; i++)
        get(o, `s${i}`).rotation.set(
          0.3 * sin(f.t * 16 - i),
          0.35 * sin(f.t * 13 - i * 1.2),
          0,
        )
    },
  },
  ants: {
    make: ants,
    radius: 6,
    always: true,
    reach: 130,
    play(o, p, f, m) {
      m.a = toward(m.a || across(p.vLat || 1), across(p.vLat || 1), f.dt * 3)
      o.rotation.y = -p.yaw + m.a
      for (let k = 0; k < 4; k++) {
        const w = m.far * 5 + k * 1.3 + f.t * 2
        const b = get(o, `body${k}`)
        b.position.y = 0.62 + 0.05 * abs(sin(w))
        b.rotation.z = 0.05 * sin(w)
        const load = get(o, `load${k}`)
        load.rotation.set(
          0.07 * sin(w + 1),
          0.05 * sin(w * 0.5),
          0.09 * sin(w * 0.7),
        )
        load.position.y = 0.42 + 0.05 * abs(sin(w + 0.6))
        for (let i = 0; i < 2; i++)
          for (const s of [1, -1])
            get(o, `l${k}${i}${s}`).rotation.set(
              0.5 * sin(w * 2 + i * PI + (s > 0 ? 0 : PI)),
              0,
              0,
            )
        gaze(o, f.t + k, { shut: 0.05, name: `e${k}` })
      }
    },
  },
  snail: {
    make: snail,
    radius: 5,
    always: true,
    reach: 150,
    play(o, p, f) {
      o.rotation.y = -p.yaw + PI - 0.7 * (p.lateral > 0 ? 1 : -1)
      const all = get(o, 'all')
      const w = sin(f.t * 1.6)
      all.scale.set(1 - 0.02 * w, 1, 1 + 0.05 * w)
      for (const s of [1, -1]) {
        get(o, `stalk${s}`).rotation.set(
          0.25 * sin(f.t * 1.2 + s),
          0,
          0.2 * sin(f.t * 0.9 + s * 2),
        )
        gaze(o, f.t + s * 0.1, { name: s > 0 ? 'r' : 'l', shut: 0.32 })
      }
    },
  },
  ladybird: {
    make: ladybird,
    radius: 3.4,
    always: true,
    reach: 130,
    play(o, p, f, m) {
      if ((f.struck?.(p.id) ?? 0) > 0.96) m.b = f.t
      const u = clamp(1 - (f.t - m.b) / 1.3)
      const y = m.b ? boing(u) : 0
      o.rotation.y = -p.yaw + PI + 0.4 * sin(f.t * 0.7 + p.id)
      const all = get(o, 'all')
      all.position.y = 0.3 + 0.35 * y
      all.scale.set(1 - 0.1 * y, 1 + 0.4 * y, 1 - 0.1 * y)
      const open = u > 0 && m.b ? u : max(0, sin(f.t * 0.8 + p.id) - 0.9) * 2
      for (const s of [1, -1])
        get(o, `wing${s}`).rotation.set(0, s * open * 0.5, s * open * 0.5)
      gaze(o, f.t, { shut: u > 0.5 ? 0.9 : 0.05 })
    },
  },
  droplet: {
    make: droplet,
    radius: 4,
    reach: 150,
    play(o, p, f) {
      const all = get(o, 'all')
      const w = 0.09 * sin(f.t * 22)
      all.scale.set(1 + w, 1 - w, 1 + w)
      void p
    },
  },
  flamingo: {
    make: flamingo,
    radius: 4,
    always: true,
    reach: 170,
    play(o, p, f) {
      o.rotation.y = -p.yaw + PI + 0.7 * sin(f.t * 0.7)
      const all = get(o, 'all')
      all.position.y = 0.1 * sin(f.t * 2.2)
      all.rotation.set(0.08 * sin(f.t * 1.9), 0, 0.1 * sin(f.t * 1.5))
    },
  },
  roadrunner: {
    make: roadrunner,
    radius: 2.4,
    reach: 150,
    play(o, p, f, m) {
      o.rotation.y = -p.yaw + across(p.vLat)
      const w = m.far * 3
      const all = get(o, 'all')
      all.position.y = 0.62 + 0.05 * abs(sin(w))
      all.rotation.x = p.active ? -0.25 : 0.1 * sin(f.t * 8)
      for (const s of [1, -1])
        get(o, `leg${s}`).rotation.x = 1.0 * sin(w + (s > 0 ? 0 : PI))
      gaze(o, f.t, { shut: 0.02 })
    },
  },
  beachball: {
    make: beachball,
    radius: 2.6,
    lens: 4,
    reach: 180,
    play(o, _p, f, m) {
      get(o, 'ball').rotation.set(m.far / 1.9, 0, 0.35 + 0.1 * sin(f.t))
    },
  },
}

export { dig, glow, rubber }
