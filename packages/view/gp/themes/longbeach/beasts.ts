import { blend, egg, pill, twin } from '../../../cast/anatomy'
import { type Clay, limb, mix, type Rib, type Triple } from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import { type Bag, ink, KIND } from '../../mesh'

/** Those who swim, and those who only seem to. All look along -z. */

const TAU = Math.PI * 2
const wet = (c: Clay) => c.as(MAT.skin, 0.9)

/** Joints: body, tail0 to tail2, fluke, jaw. 3.4 m long, its middle at 0. */
export function dolphin() {
  const root = limb(null, 0, 0, 0)
  const body = limb(root, 0, 0, 0)
  body.name = 'body'
  const BACK = '#4f7f9f'
  const SIDE = '#8fb6c9'
  const MILK = '#f2f7f8'
  const shape = blend(
    0.22,
    egg(0, 0, -0.15, 0.4, 0.44, 0.95),
    egg(0, 0.02, -1, 0.3, 0.32, 0.4),
    pill([0, 0.02, 0.6], [0, 0.02, 1.2], 0.28, 0.12),
    egg(0, -0.08, -1.42, 0.115, 0.075, 0.3),
  )
  limb(body, 0, 0, 0, (c) => {
    wet(c).sculpt(
      (x, y, z) => {
        // Dark above, pale below, with a wave of grey along the side.
        const line = Math.sin(z * 2.6) * 0.05 + 0.02
        if (y > line + 0.12) return BACK
        if (y > line - 0.1)
          return mix(BACK, SIDE, Math.min(1, (line + 0.12 - y) / 0.2))
        return y > line - 0.18 ? mix(SIDE, MILK, (line - 0.1 - y) / 0.08) : MILK
      },
      shape,
      [0, 0, -0.2],
      2.4,
    )
    // The fin on its back, swept.
    wet(c).skin(
      BACK,
      [
        [0, 0.34, 0.1, 0.36, 0.06],
        [0, 0.52, 0.22, 0.26, 0.045],
        [0, 0.7, 0.4, 0.13, 0.026],
        [0, 0.78, 0.5, 0.03, 0.008],
      ],
      { across: [0, 0, 1] },
    )
    c.both((p) => {
      p.at(0.292, 0.07, -1.02, { y: -1.25 }).eye(
        '#1a1a24',
        '#24303c',
        0.05,
        0.8,
      )
      wet(p).ball('#ffffff', 0.318, 0.095, -1.045, 0.012)
      // It smiles, always.
      wet(p).skin(
        '#2d4c60',
        [
          [0.05, -0.085, -1.68, 0.008],
          [0.11, -0.095, -1.4, 0.01],
          [0.2, -0.075, -1.16, 0.01],
          [0.265, -0.01, -1.04, 0.004],
        ],
        { sides: 5 },
      )
    })
  })
  for (const s of [-1, 1]) {
    const fin = limb(body, s * 0.3, -0.2, -0.45, (c) =>
      wet(c).skin(
        BACK,
        [
          [0, 0, 0, 0.17, 0.05],
          [s * 0.26, -0.18, 0.16, 0.14, 0.035],
          [s * 0.46, -0.36, 0.36, 0.05, 0.015],
        ],
        { across: [0, 0, 1] },
      ),
    )
    fin.name = s < 0 ? 'fin0' : 'fin1'
  }
  limb(body, 0, 0.02, 1.16, (c) => {
    wet(c).skin(BACK, [
      [0, 0, -0.06, 0.125, 0.14],
      [0, 0, 0.16, 0.07, 0.09],
      [0, 0, 0.3, 0.06, 0.05],
    ])
    c.both((p) =>
      wet(p).skin(
        BACK,
        [
          [0.02, 0, 0.26, 0.16, 0.045],
          [0.28, 0, 0.42, 0.14, 0.03],
          [0.52, 0, 0.62, 0.04, 0.01],
        ],
        { across: [0, 0, 1] },
      ),
    )
  }).name = 'fluke'
  return root
}

/** Joints: body, head, mop, fin0 and fin1. A sailor who never made captain. */
export function seal() {
  const root = limb(null, 0, 0, 0)
  const body = limb(root, 0, 0, 0)
  body.name = 'body'
  const COAT = '#8391ad'
  const PALE = '#d5dcea'
  const shape = blend(
    0.3,
    egg(0, 0.46, 0.22, 0.52, 0.46, 0.78),
    pill([0, 0.6, -0.2], [0, 1.16, -0.34], 0.4, 0.27),
    egg(0, 0.2, 1.0, 0.26, 0.18, 0.46),
  )
  const coat = (x: number, y: number, z: number) => {
    // Spots, as if rain had dried on it.
    const spot =
      Math.sin(x * 13 + 2) * Math.sin(y * 11) * Math.sin(z * 12 + 1) > 0.42
    const belly = z < -0.2 && Math.abs(x) < 0.3
    return belly ? PALE : spot ? '#5f6b86' : COAT
  }
  limb(body, 0, 0, 0, (c) => {
    wet(c).sculpt(coat, shape, [0, 0.52, 0.1], 2.2)
    c.both((p) =>
      wet(p).skin(
        COAT,
        [
          [0.08, 0.13, 1.28, 0.13, 0.05],
          [0.24, 0.11, 1.52, 0.15, 0.035],
          [0.36, 0.1, 1.74, 0.07, 0.015],
        ],
        { across: [1, 0, 0] },
      ),
    )
    // A neckerchief.
    const cloth = c.as(MAT.cloth, 0.2)
    cloth.lathe(
      '#ee2f3f',
      0,
      0.96,
      -0.31,
      [
        [0.29, 0],
        [0.36, 0.05],
        [0.3, 0.12],
      ],
      { x: -0.24 },
    )
    cloth.skin(
      '#ee2f3f',
      [
        [0, 0.98, -0.62, 0.09, 0.05],
        [0, 0.8, -0.67, 0.14, 0.03],
        [0, 0.62, -0.66, 0.02, 0.012],
      ],
      {},
    )
  })
  const head = limb(body, 0, 1.28, -0.38, (c) => {
    wet(c).sculpt(
      () => COAT,
      blend(
        0.16,
        egg(0, 0.1, 0, 0.3, 0.29, 0.31),
        twin(egg(0.09, 0.02, -0.29, 0.125, 0.1, 0.13)),
      ),
      [0, 0.08, -0.04],
      0.9,
    )
    c.both((p) => {
      p.at(0.14, 0.17, -0.235, { y: -0.4 }).eye(
        '#1a1420',
        '#1f1822',
        0.066,
        0.9,
      )
      p.as(MAT.glow, 0.6).ball('#ffffff', 0.145, 0.2, -0.297, 0.014)
      for (let i = 0; i < 4; i++)
        p.as(MAT.plain).skin(
          '#e9edf4',
          [
            [0.15, 0.02 - i * 0.02, -0.38, 0.006],
            [0.34, 0.03 - i * 0.05, -0.42, 0.005],
            [0.46, 0 - i * 0.075, -0.36, 0.002],
          ],
          { sides: 4 },
        )
    })
    wet(c).ball('#16141f', 0, 0.09, -0.4, 0.06, 0.042, 0.04)
    c.as(MAT.cloth, 0.15).lathe(
      '#ffffff',
      0.03,
      0.36,
      0.0,
      [
        [0.17, 0],
        [0.23, 0.03],
        [0.25, 0.13],
        [0.21, 0.15],
        [0.14, 0.15],
        [0, 0.19],
      ],
      { z: -0.22 },
    )
  })
  head.name = 'head'
  for (const s of [-1, 1])
    limb(body, s * 0.36, 0.56, -0.22, (c) =>
      wet(c).skin(
        COAT,
        [
          [0, 0, 0, 0.16, 0.08],
          [s * 0.3, -0.14, -0.14, 0.14, 0.055],
          [s * 0.52, -0.22, -0.3, 0.12, 0.035],
          [s * 0.62, -0.24, -0.36, 0.04, 0.015],
        ],
        { across: [0, 1, 0] },
      ),
    ).name = s < 0 ? 'fin0' : 'fin1'
  limb(body, 0.62, 0.42, -0.56, (c) => {
    c.as(MAT.wood, 0.5).rod('#d9a45c', [0, 1.3, 0.1], [0, -0.34, -0.12], 0.035)
    const yarn = c.as(MAT.knit, 0.1)
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU
      const r = 0.24 + (i % 3) * 0.06
      yarn.skin(
        i % 3 ? '#f4f0e6' : '#cfe4ee',
        [
          [0, -0.28, -0.11, 0.05],
          [Math.cos(a) * r * 0.6, -0.33, -0.11 + Math.sin(a) * r * 0.6, 0.045],
          [Math.cos(a) * r, -0.395, -0.11 + Math.sin(a) * r, 0.03],
        ],
        { sides: 6 },
      )
    }
  }).name = 'mop'
  return root
}

/** Joints: bell and hair0 to hair5. As wide as a car, and springy. */
export function jelly() {
  const root = limb(null, 0, 0, 0)
  const bell = limb(root, 0, 0.9, 0, (c) => {
    const p = c.as(MAT.latex, 0.9)
    p.lathe('#ff6fb8', 0, 0, 0, [
      [1.3, -0.14],
      [1.7, -0.06],
      [1.82, 0],
    ])
    // Pale on top, with rays down to the rim.
    p.dome(
      (x, y, z) => {
        const ray = Math.cos(Math.atan2(z, x) * 16) * 0.12
        return mix('#ff7cc0', '#fff2fb', Math.min(1, Math.max(0, y + ray)))
      },
      0,
      0,
      0,
      1.82,
      1.04,
      1.82,
    )
    // Four rings of light inside, as moon jellies have.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.78
      c.as(MAT.glow, 0.9).hoop(
        '#fff2b8',
        Math.cos(a) * 0.62,
        0.83,
        Math.sin(a) * 0.62,
        0.26,
        0.06,
        { x: Math.sin(a) * 0.55, z: -Math.cos(a) * 0.55 },
      )
    }
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU
      p.ball(
        '#ff5aa8',
        Math.cos(a) * 1.72,
        -0.06,
        Math.sin(a) * 1.72,
        0.2,
        0.14,
        0.2,
      )
      c.as(MAT.glow, 1).ball(
        i % 2 ? '#7df3ff' : '#fff2b8',
        Math.cos(a) * 1.8,
        0.12,
        Math.sin(a) * 1.8,
        0.06,
      )
    }
  })
  bell.name = 'bell'
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU
    limb(root, Math.cos(a) * 1.1, 0.84, Math.sin(a) * 1.1, (c) => {
      const ribs: Rib[] = []
      for (let k = 0; k <= 7; k++)
        ribs.push([
          Math.cos(a) * k * 0.09 + Math.sin(k * 1.2 + i) * 0.09,
          -k * 0.12,
          Math.sin(a) * k * 0.09 + Math.cos(k * 1.1 + i) * 0.09,
          0.13 * (1 - k / 8.5),
        ])
      c.as(MAT.latex, 0.8).skin(['#ff8cc8', '#ffd0ec', '#ffffff'], ribs)
    }).name = `hair${i}`
  }
  return root
}

/**
 * Ghosts from the ballroom: a couple who dance, and never left the ship.
 * Joints: pair, g0, g1, hem0 and hem1.
 */
export function ghosts() {
  const root = limb(null, 0, 0, 0)
  const pair = limb(root, 0, 0, 0)
  pair.name = 'pair'
  for (const s of [-1, 1]) {
    const lady = s > 0
    const g = limb(pair, s * 0.62, 0.35, 0, (c) => {
      const p = c.as(MAT.glow, 0.42)
      // Blue where a body would be in shade.
      const pale = (x: number, y: number, z: number) =>
        mix(
          lady ? '#a4c6ea' : '#8fb2e2',
          '#3a56a4',
          Math.min(0.8, Math.max(0, 0.42 - y * 0.5 + z * 0.35 + x * 0.12)),
        )
      p.ball(pale, 0, 1.62, 0, 0.3, 0.33, 0.3)
      p.skin(pale, [
        [0, 1.42, 0, 0.16],
        [0, 1.2, 0, 0.32, 0.24],
        [0, 0.8, 0, 0.27, 0.22],
      ])
      // Arms round each other.
      p.skin(pale, [
        [-s * 0.2, 1.24, 0, 0.09],
        [-s * 0.56, 1.1, -0.2 * s, 0.08],
        [-s * 0.95, 1.22, -0.14 * s, 0.06],
      ])
      p.skin(pale, [
        [s * 0.22, 1.24, 0, 0.09],
        [s * 0.2, 1.4, -0.34, 0.08],
        [-s * 0.22, 1.66, -0.56, 0.055],
      ])
      const ink = c.as(MAT.plain, 0.2)
      for (const e of [-1, 1])
        ink.ball('#2b3b66', e * 0.1 - s * 0.05, 1.67, -0.275, 0.04, 0.065, 0.03)
      ink.ball('#2b3b66', -s * 0.05, 1.52, -0.28, 0.05, 0.045, 0.03)
      if (lady) {
        p.ball('#ffffff', 0, 1.86, 0.1, 0.27, 0.2, 0.25)
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU
          c.as(MAT.glow, 1).ball(
            '#ffffff',
            Math.cos(a) * 0.19,
            1.37 + Math.sin(a) * -0.05,
            Math.sin(a) * 0.19,
            0.034,
          )
        }
      } else {
        const hat = c.as(MAT.glow, 0.3)
        hat.lathe('#9db8e8', 0, 1.88, 0, [
          [0.42, 0],
          [0.42, 0.04],
          [0.24, 0.05],
          [0.26, 0.46],
          [0, 0.47],
        ])
        p.ball('#ffffff', 0.05, 1.54, -0.3, 0.13, 0.03, 0.03)
      }
    })
    g.name = lady ? 'g1' : 'g0'
    limb(g, 0, 0.84, 0, (c) => {
      // A skirt of waves that end in the air.
      const rings: Triple[][] = []
      const n = 48
      for (let k = 0; k <= 8; k++) {
        const u = k / 8
        const ring: Triple[] = []
        for (let i = 0; i <= n; i++) {
          const a = ((i % n) / n) * TAU
          const fold = 1 + Math.sin(a * 7 + s) * 0.14 * u
          const r = (0.24 + (lady ? 0.62 : 0.4) * u ** 1.3) * fold
          ring.push([
            Math.cos(a) * r,
            -u * 0.95 + Math.sin(a * 5 + 1) * 0.1 * u,
            Math.sin(a) * r,
          ])
        }
        rings.push(ring)
      }
      const p = c.as(MAT.glow, 0.36)
      p.loft(
        (x, y, z) =>
          mix(
            '#7fa4dc',
            '#2c4490',
            Math.min(
              1,
              Math.max(0, -y * 0.8 + 0.2 * Math.sin(Math.atan2(z, x) * 7 + s)),
            ),
          ),
        rings,
        true,
      )
      p.loft('#22356e', rings)
    }).name = lady ? 'hem1' : 'hem0'
  }
  return root
}

/** Joints: wing0, wing1, head and loot. A gull who likes fries. */
export function thief() {
  const root = limb(null, 0, 0, 0)
  const SNOW = '#fbfcfa'
  const GREY = '#a9b7c6'
  limb(root, 0, 0, 0, (c) => {
    const p = c.as(MAT.feather, 0.3)
    p.skin(
      (_u, _a, _x, y) => (y > 0.14 ? GREY : SNOW),
      [
        [0, 0.08, -0.62, 0.13],
        [0, 0.02, -0.4, 0.27, 0.26],
        [0, 0, 0.05, 0.33, 0.3],
        [0, 0.05, 0.5, 0.2, 0.17],
        [0, 0.1, 0.86, 0.09, 0.06],
      ],
    )
    p.skin(
      SNOW,
      [
        [0, 0.1, 0.72, 0.1, 0.03],
        [0, 0.12, 1.0, 0.25, 0.02],
        [0, 0.12, 1.22, 0.27, 0.012],
      ],
      { cup: 0.2 },
    )
    for (const s of [-1, 1])
      c.as(MAT.skin, 0.6).skin('#f59a2c', [
        [s * 0.12, -0.22, 0.25, 0.03],
        [s * 0.13, -0.4, 0.42, 0.026],
        [s * 0.14, -0.46, 0.58, 0.07, 0.014],
      ])
  })
  limb(root, 0, 0.16, -0.66, (c) => {
    c.as(MAT.feather, 0.3).ball(SNOW, 0, 0.1, -0.08, 0.2, 0.2, 0.23)
    const beak = c.as(MAT.skin, 0.8)
    beak.skin(
      ['#ffb52e', '#ffb52e', '#e8452e'],
      [
        [0, 0.08, -0.26, 0.085, 0.07],
        [0, 0.06, -0.44, 0.055, 0.05],
        [0, 0.0, -0.58, 0.02, 0.03],
      ],
    )
    c.both((p) => {
      p.at(0.13, 0.15, -0.2, { y: -0.85 }).eye('#f2d23c', '#ffffff', 0.05, 0.62)
      p.as(MAT.feather).skin('#59637a', [
        [0.06, 0.225, -0.27, 0.014],
        [0.17, 0.235, -0.17, 0.018],
      ])
    })
  }).name = 'head'
  for (const s of [-1, 1])
    limb(root, s * 0.22, 0.14, -0.1, (c) =>
      c.as(MAT.feather, 0.3).skin(
        (u) => (u > 0.86 ? '#232a38' : GREY),
        [
          [0, 0, 0, 0.36, 0.06],
          [s * 0.6, 0.12, -0.12, 0.33, 0.04],
          [s * 1.2, 0.06, 0.02, 0.25, 0.03],
          [s * 1.78, -0.1, 0.3, 0.13, 0.02],
          [s * 2.1, -0.18, 0.5, 0.02, 0.008],
        ],
        { across: [0, 0, 1], cup: 0.1 },
      ),
    ).name = s < 0 ? 'wing0' : 'wing1'
  limb(root, 0, 0.1, -1.24, (c) => {
    // A paper cone of fries.
    c.as(MAT.cloth, 0.1).lathe('#ee2f3f', 0, -0.36, 0, [
      [0.02, 0],
      [0.17, 0.34],
      [0.15, 0.34],
    ])
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      const r = 0.03 + (i % 3) * 0.04
      c.as(MAT.plain).soft(
        '#ffcf4a',
        Math.cos(a) * r,
        0.04 + (i % 4) * 0.03,
        Math.sin(a) * r,
        0.035,
        0.3,
        0.035,
        0.008,
        { x: Math.sin(a) * 0.2, z: -Math.cos(a) * 0.2 },
      )
    }
  }).name = 'loot'
  return root
}

/** A fish with wings, a metre long. It looks along -z. */
export function flyingFish(b: Bag, far: boolean, seed: number) {
  const [back, belly, wing] = [
    ['#2f6fe0', '#eef6ff', '#9fe8ff'],
    ['#12a9b8', '#fff6e2', '#ffe08a'],
    ['#ff7a3c', '#fff3e0', '#ffc6de'],
  ][seed % 3]
  const n = far ? 6 : 14
  b.kind = KIND.gloss
  const rows: [number, number][] = [
    [-0.55, 0.02],
    [-0.48, 0.09],
    [-0.3, 0.15],
    [-0.05, 0.16],
    [0.2, 0.11],
    [0.4, 0.05],
    [0.48, 0.03],
  ]
  const ring = rows.map(([z, r]) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2
      const y = Math.cos(a)
      return b.vert(
        Math.sin(a) * r * 0.72,
        y * r,
        z,
        ink(y > -0.1 ? back : belly),
      )
    }),
  )
  for (let j = 0; j + 1 < ring.length; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      b.quad(ring[j][i], ring[j][k], ring[j + 1][i], ring[j + 1][k])
    }
  b.glow = 0.25
  const fin = (color: string, pts: [number, number, number][]) => {
    const c = ink(color)
    for (const way of [pts, [...pts].reverse()]) {
      const v = way.map(([x, y, z]) => b.vert(x, y, z, c))
      for (let i = 1; i + 1 < v.length; i++) b.tri(v[0], v[i], v[i + 1])
    }
  }
  for (const s of [-1, 1])
    fin(wing, [
      [s * 0.09, 0.03, -0.24],
      [s * 0.5, 0.2, -0.2],
      [s * 0.68, 0.24, -0.02],
      [s * 0.5, 0.14, 0.1],
      [s * 0.09, 0.03, 0.04],
    ])
  fin(back, [
    [0, 0, 0.44],
    [0, 0.26, 0.74],
    [0, 0.02, 0.56],
    [0, -0.2, 0.7],
  ])
  b.glow = 0
  b.kind = KIND.plain
}
