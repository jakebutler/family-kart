import type * as T from 'three'
import { blend, dig, egg, pill, twin } from '../../../cast/anatomy'
import { snout } from '../../../cast/breed'
import {
  type Clay,
  cloth,
  cos,
  eyes,
  fuzz,
  type Hue,
  letters,
  limb,
  MAT,
  max,
  mix,
  named,
  paint,
  PI,
  rise,
  rubber,
  sin,
  split,
  wet,
  wire,
  brass,
} from './critter'

/**
 * The two teams of the park. The Rosemary Row Gophers play at home; the
 * Temecula Avocados came by bus and have been ripe since Tuesday.
 */

export const TEAM = {
  gophers: {
    shirt: '#f2b01e',
    trim: '#1d3f9a',
    fur: '#8a5a34',
    belly: '#e9c79a',
  },
  avocados: {
    skin: '#3f6b2b',
    flesh: '#e4ec9d',
    pit: '#7a4420',
    trim: '#e5372f',
  },
}

export type Kit = {
  shirt?: Hue
  trim?: Hue
  number?: string
  cap?: boolean
  /** No clothes at all, as in the wild. */
  wild?: boolean
}

/** A gopher, 1.75 tall. His joints: body, head, jaw, arm1, arm-1, leg1, leg-1. */
export function gopher(root: T.Object3D, kit: Kit = {}) {
  const G = TEAM.gophers
  const { shirt = G.shirt, trim = G.trim, number = '1' } = kit
  const FUR = G.fur
  const body = named(limb(root, 0, 0.36, 0), 'body')
  const pear = blend(
    0.16,
    egg(0, 0.2, 0, 0.44, 0.36, 0.38),
    egg(0, 0.52, 0.02, 0.33, 0.34, 0.29),
  )
  limb(body, 0, 0, 0, (c) => {
    fuzz(c, 0.04).sculpt(
      (x, _y, z) => split(FUR, G.belly, z < 0 ? (0.27 - Math.abs(x)) * 14 : -1),
      pear,
      [0, 0.32, 0],
      0.95,
      { fine: 1.2 },
    )
    if (kit.wild) return
    // The shirt is the same pear, a finger wider, and open below.
    cloth(c, 0.1).sculpt(
      (x, y, z) => {
        const stripe = Math.min(
          0.028 - Math.abs(Math.abs(x) - 0.27),
          y - 0.2,
          z < 0 ? 1 : 1,
        )
        return split(shirt, trim, Math.max(stripe * 40, (0.215 - y) * 30))
      },
      (x, y, z) => pear(x, y, z) - 0.035,
      [0, 0.4, 0],
      1,
      { fine: 1.2, pole: [0, 1, 0], open: [() => 0.36, () => 2.0] },
    )
    for (const s of [-1, 1])
      letters(
        cloth(c, 0).at(0, 0.36, s * (s < 0 ? 0.375 : 0.372), {
          y: s < 0 ? PI : 0,
          x: s * 0.24,
        }),
        trim,
        number,
        0.24,
        0.03,
      )
    cloth(c).hoop(trim, 0, 0.8, 0.02, 0.2, 0.035)
  })
  const tail = named(limb(body, 0, 0.08, 0.36), 'tail')
  limb(tail, 0, 0, 0, (c) =>
    fuzz(c, 0.05).skin(
      FUR,
      [
        [0, 0, -0.06, 0.07],
        [0, 0.03, 0.12, 0.09],
        [0, 0.12, 0.25, 0.07],
        [0, 0.18, 0.3, 0],
      ],
      { steps: 8 },
    ),
  )
  const head = named(limb(body, 0, 0.78, -0.02), 'head')
  limb(head, 0, 0, 0, (c) => {
    fuzz(c, 0.035).sculpt(
      (x, y, z) => {
        const a = Math.abs(x)
        const muzzle = 1 - Math.hypot(a / 0.27, (y - 0.17) / 0.17)
        const ring = 1 - Math.hypot((a - 0.14) / 0.13, (y - 0.41) / 0.13)
        return split(FUR, G.belly, z < -0.1 ? max(muzzle, ring) * 7 : -1)
      },
      blend(
        0.1,
        egg(0, 0.32, 0, 0.36, 0.34, 0.33),
        twin(egg(0.21, 0.16, -0.12, 0.2, 0.17, 0.2)),
        egg(0, 0.22, -0.27, 0.18, 0.12, 0.13),
      ),
      [0, 0.28, 0],
      0.8,
      { fine: 1.4 },
    )
    snout(c, '#2a1a1a', 0, 0.3, -0.41, 0.06, 0.9)
    wet(c, 0.5).ball('#4a1420', 0, 0.09, -0.3, 0.13, 0.08, 0.09)
    // The teeth that made him captain.
    for (const s of [-1, 1])
      paint(c).soft('#fffdf2', s * 0.047, 0.07, -0.395, 0.085, 0.17, 0.04, 0.02)
    c.both((p) => {
      fuzz(p, 0.02).ball(FUR, 0.29, 0.57, 0.02, 0.1, 0.1, 0.05)
      wet(p, 0.2).ball('#d98d80', 0.29, 0.57, -0.02, 0.06, 0.06, 0.025)
      for (const k of [-1, 0, 1])
        wire(c.as(MAT.skin, 0.2), '#fff4dd', 0.005, [
          [0.12, 0.22 + k * 0.03, -0.38],
          [0.3, 0.24 + k * 0.07, -0.42],
          [0.45, 0.2 + k * 0.11, -0.36],
        ])
    })
    if (!kit.cap) return
    cloth(c).dome(trim, 0, 0.46, 0.03, 0.36, 0.26, 0.35, 0.05)
    cloth(c).ball(shirt, 0, 0.72, 0.03, 0.04)
    cloth(c).skin(
      trim,
      [
        [0, 0.47, -0.26, 0.27, 0.02],
        [0, 0.5, -0.42, 0.27, 0.02],
        [0, 0.48, -0.56, 0.2, 0.018],
        [0, 0.47, -0.6, 0, 0],
      ],
      { steps: 8, sides: 16, cup: -0.35 },
    )
    letters(
      cloth(c).at(0, 0.53, -0.315, { y: PI, x: 0.35 }),
      shirt,
      'G',
      0.13,
      0.03,
    )
  })
  eyes(head, {
    at: [0.135, 0.42, -0.27],
    r: 0.095,
    iris: '#3a2413',
    lid: FUR,
    big: 0.62,
    out: 0.12,
  })
  for (const s of [1, -1]) {
    const arm = named(limb(body, s * 0.33, 0.62, 0), `arm${s}`)
    limb(arm, 0, 0, 0, (c) => {
      fuzz(c, 0.035).skin(
        FUR,
        [
          [-s * 0.05, 0.03, 0, 0.12],
          [s * 0.06, -0.1, 0, 0.115],
          [s * 0.12, -0.34, -0.03, 0.095],
          [s * 0.13, -0.5, -0.06, 0.1],
          [s * 0.13, -0.58, -0.07, 0],
        ],
        { steps: 10 },
      )
      if (!kit.wild) {
        cloth(c, 0.1).skin(
          shirt,
          [
            [-s * 0.07, 0.06, 0, 0.13],
            [s * 0.06, -0.09, 0, 0.145],
            [s * 0.1, -0.22, -0.01, 0.145],
          ],
          { steps: 6, open: true },
        )
        cloth(c).hoop(trim, s * 0.1, -0.22, -0.01, 0.142, 0.018, { z: s * 0.2 })
      }
      for (const k of [-1, 0, 1])
        wet(c, 0.6).skin('#f1dcc0', [
          [s * 0.13 + k * 0.045, -0.55, -0.1, 0.022],
          [s * 0.13 + k * 0.05, -0.62, -0.13, 0.016],
          [s * 0.13 + k * 0.05, -0.65, -0.17, 0],
        ])
    })
    const leg = named(limb(body, s * 0.2, 0.08, 0), `leg${s}`)
    limb(leg, 0, 0, 0, (c) => {
      fuzz(c, 0.035).skin(
        FUR,
        [
          [0, 0.1, 0, 0.17],
          [0, -0.15, 0, 0.15],
          [0, -0.36, 0, 0.12],
        ],
        { steps: 6 },
      )
      if (kit.wild)
        fuzz(c, 0.02).ball(G.belly, 0, -0.38, -0.09, 0.13, 0.07, 0.2)
      else {
        paint(c).soft('#ffffff', 0, -0.38, -0.08, 0.25, 0.13, 0.42, 0.06)
        paint(c).soft(trim, 0, -0.33, -0.05, 0.255, 0.04, 0.3, 0.02)
        cloth(c).hoop('#ffffff', 0, -0.24, 0, 0.14, 0.035)
      }
    })
  }
  return body
}

/** Half an avocado in boots, 1.8 tall. Joints as the gopher's. */
export function avocado(
  root: T.Object3D,
  o: { gloves?: Hue; mitts?: number; cap?: boolean } = {},
) {
  const A = TEAM.avocados
  const { gloves = '#ffffff', mitts = 1 } = o
  const body = named(limb(root, 0, 0.42, 0), 'body')
  const pear = blend(
    0.3,
    egg(0, 0.36, 0, 0.5, 0.44, 0.32),
    egg(0, 0.88, 0, 0.3, 0.4, 0.23),
  )
  limb(body, 0, 0, 0, (c) => {
    c.as(MAT.leather, 0.7).sculpt(
      (x, y, z) => {
        // A pale face in a thin dark skin, darker green just under it.
        const rim = -z - 0.12 - 0.02 * sin(y * 11 + x * 9)
        const deep = rise(0.02, 0.2, rim)
        return split(
          mix(A.skin, '#2d5020', 0.5 + 0.5 * sin(x * 31) * sin(y * 27)),
          mix('#a9cf5a', A.flesh, deep),
          rim * 40,
        )
      },
      (x, y, z) => {
        const d = pear(x, y, z)
        const cut = -z - 0.2
        const h = Math.max(0.06 - Math.abs(d - cut), 0) / 0.06
        return Math.max(d, cut) + h * h * 0.015
      },
      [0, 0.55, 0.02],
      1.2,
      { fine: 1.5 },
    )
    paint(c).ball(A.pit, 0, 0.3, -0.16, 0.24, 0.26, 0.2)
    c.as(MAT.paint, 1).ball('#a9683a', -0.07, 0.4, -0.31, 0.05, 0.07, 0.02)
  })
  const head = named(limb(body, 0, 0.82, 0), 'head')
  limb(head, 0, 0, 0, (c) => {
    wet(c, 0.4).sculpt(
      '#4a1420',
      dig(
        0.01,
        egg(0, -0.07, -0.2, 0.11, 0.085, 0.04),
        egg(0, 0.06, -0.2, 0.2, 0.07, 0.2),
      ),
      [0, -0.1, -0.2],
      0.2,
      {},
    )
    wet(c, 0.8).ball('#f27a90', 0, -0.13, -0.225, 0.06, 0.025, 0.02)
    c.both((p) =>
      wire(p.as(MAT.fur, 0.3, 0), A.skin, 0.02, [
        [0.05, 0.3, -0.21],
        [0.12, 0.34, -0.2],
        [0.19, 0.31, -0.18],
      ]),
    )
    if (o.cap) {
      cloth(c).dome(A.trim, 0, 0.32, 0.0, 0.27, 0.2, 0.25, 0)
      cloth(c).skin(
        A.trim,
        [
          [0, 0.33, 0.2, 0.2, 0.02],
          [0, 0.33, 0.36, 0.19, 0.018],
          [0, 0.31, 0.45, 0, 0],
        ],
        { steps: 6, sides: 14, cup: -0.3 },
      )
    } else {
      // A leaf for a hairdo.
      brass(c).rod('#6b4a26', [0, 0.4, 0], [0.02, 0.56, 0.02], 0.03, 0.022)
      c.as(MAT.leather, 0.8).skin(
        '#6fc13d',
        [
          [0.02, 0.5, 0.02, 0.0, 0.0],
          [0.12, 0.6, 0.03, 0.09, 0.012],
          [0.26, 0.64, 0.04, 0.1, 0.012],
          [0.42, 0.58, 0.05, 0, 0],
        ],
        { steps: 10, across: [0, 0, 1], cup: 0.5 },
      )
    }
  })
  eyes(head, {
    at: [0.105, 0.14, -0.17],
    r: 0.105,
    iris: '#23351a',
    lid: '#86b445',
    skin: (c) => c.as(MAT.leather, 0.7),
    big: 0.56,
    out: 0.06,
  })
  for (const s of [1, -1]) {
    const arm = named(limb(body, s * 0.34, 0.66, 0), `arm${s}`)
    limb(arm, 0, 0, 0, (c) => {
      rubber(c).skin(
        '#2b3a24',
        [
          [-s * 0.08, 0.02, 0, 0.06],
          [s * 0.1, -0.12, 0, 0.055],
          [s * 0.18, -0.34, 0, 0.055],
          [s * 0.18, -0.5, -0.02, 0.055],
        ],
        { steps: 12 },
      )
      const g = c.as(MAT.leather, 0.5).at(s * 0.18, -0.55, -0.02, {}, mitts)
      g.hoop(A.trim, 0, 0.03, 0, 0.07, 0.03)
      g.ball(gloves, 0, -0.08, 0, 0.12, 0.13, 0.075)
      for (let k = 0; k < 4; k++) {
        const a = (k - 1.5) * 0.26
        g.skin(gloves, [
          [sin(a) * 0.08, -0.14, 0, 0.042],
          [sin(a) * 0.17, -0.12 - cos(a) * 0.12, -0.01, 0.045],
          [sin(a) * 0.2, -0.13 - cos(a) * 0.17, -0.02, 0],
        ])
      }
      g.skin(gloves, [
        [-s * 0.08, -0.05, -0.02, 0.045],
        [-s * 0.17, -0.1, -0.03, 0.045],
        [-s * 0.2, -0.14, -0.03, 0],
      ])
    })
    const leg = named(limb(body, s * 0.19, 0.02, 0), `leg${s}`)
    limb(leg, 0, 0, 0, (c) => {
      rubber(c).rod('#2b3a24', [0, 0.1, 0], [0, -0.3, 0], 0.065)
      cloth(c, 0.4).skin(
        (u) => (Math.floor(u * 4) % 2 ? '#ffffff' : A.trim),
        [
          [0, -0.12, 0, 0.085],
          [0, -0.34, 0, 0.09],
        ],
        { steps: 8, straight: true, sides: 14 },
      )
      paint(c).soft('#20242e', 0, -0.36, -0.07, 0.2, 0.12, 0.38, 0.055)
      for (const z of [-0.2, -0.06, 0.07])
        for (const x of [-0.05, 0.05])
          rubber(c).rod('#f4f4f4', [x, -0.41, z], [x, -0.45, z], 0.018)
    })
  }
  return body
}

export { pill }
export type { Clay }
