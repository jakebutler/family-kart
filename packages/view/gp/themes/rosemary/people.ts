// Cheerful cartoon people. They stand on y = 0 and face +z, 1.8 m tall.
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe, plate } from '../../shapes'
import { GOLD, INK, ROYAL } from './palette'

export type Hair =
  'short' | 'long' | 'pony' | 'bun' | 'curls' | 'cap' | 'chef' | 'none'

export type Looks = {
  shirt: string
  /** Trousers, or the skirt of a dress. */
  legs?: string
  skin?: string
  hair?: string
  style?: Hair
  /** The colour of a cap, bow or band. */
  trim?: string
  dress?: boolean
  apron?: string
  /** Radians that the arms are raised: right, then left. 0 hangs down. */
  arms?: readonly [number, number]
  /** Arms are joints of their own, drawn elsewhere. */
  bare?: boolean
  beard?: boolean
}

export const SKINS = ['#f3cfae', '#e6b48c', '#c98f66', '#94623f', '#f7dcc4']
const HAIRS = ['#5a3a26', '#8a5a34', '#d9a94f', '#2c2430', '#b5532f']
export const FANS = [GOLD, ROYAL, '#fff8ec', GOLD, ROYAL, '#e5532d', '#6fc0ea']

/** One arm from the shoulder at the origin. `lift` 0 hangs, 3 points up. */
export function arm(
  b: Bag,
  far: boolean,
  sleeve: string,
  skin: string,
  side: number,
  lift: number,
) {
  const at = (r: number) =>
    [
      side * Math.sin(lift) * r + side * 0.03,
      -Math.cos(lift) * r,
      r * 0.12,
    ] as const
  const n = far ? 3 : 6
  b.tube(sleeve, 0, 0, 0, 0.1, ...at(0.26), 0.095, n)
  b.tube(skin, ...at(0.24), 0.07, ...at(0.52), 0.06, n)
  ball(b, skin, ...at(0.57), 0.095, undefined, far ? 4 : 7, far ? 2 : 4)
}

function hairdo(b: Bag, far: boolean, o: Looks, y: number) {
  const c = o.hair ?? HAIRS[0]
  const trim = o.trim ?? ROYAL
  const n = far ? 6 : 11
  const style = o.style ?? 'short'
  if (style === 'none') return
  if (style === 'cap' || style === 'chef') {
    lathe(
      b,
      c,
      0,
      y - 0.08,
      -0.03,
      [
        [0.33, 0],
        [0.35, 0.12],
      ],
      n,
    )
    if (style === 'cap') {
      lathe(
        b,
        trim,
        0,
        y + 0.05,
        -0.01,
        [
          [0.365, 0],
          [0.33, 0.17],
          [0.18, 0.29],
          [0, 0.33],
        ],
        n,
      )
      b.box(trim, 0, y + 0.07, 0.42, 0.44, 0.05, 0.36, { x: 0.16 })
    } else {
      lathe(
        b,
        '#ffffff',
        0,
        y + 0.08,
        0,
        [
          [0.33, 0],
          [0.33, 0.24],
          [0.45, 0.36],
          [0.42, 0.55],
          [0.2, 0.66],
          [0, 0.67],
        ],
        n,
      )
    }
    return
  }
  // A cap of hair that leaves the face free.
  lathe(
    b,
    c,
    0,
    y + 0.02,
    -0.045,
    [
      [0.355, 0],
      [0.36, 0.1],
      [0.28, 0.26],
      [0.12, 0.35],
      [0, 0.37],
    ],
    n,
  )
  b.box(c, 0, y - 0.06, -0.24, 0.56, 0.36, 0.22)
  if (far) return
  if (style === 'long') {
    b.box(c, 0, y - 0.3, -0.22, 0.6, 0.62, 0.2)
    for (const s of [-1, 1]) b.box(c, s * 0.31, y - 0.2, -0.04, 0.1, 0.5, 0.22)
  } else if (style === 'pony') {
    ball(b, trim, 0, y + 0.2, -0.36, 0.09, undefined, 7, 4)
    b.sway = 0.05
    lathe(
      b,
      c,
      0,
      y - 0.38,
      -0.46,
      [
        [0.02, 0],
        [0.14, 0.24],
        [0.13, 0.48],
        [0.05, 0.62],
      ],
      7,
    )
    b.sway = 0
  } else if (style === 'bun') {
    ball(b, c, 0, y + 0.38, -0.12, 0.17, undefined, 8, 5)
    lathe(
      b,
      trim,
      0,
      y + 0.24,
      -0.1,
      [
        [0.17, 0],
        [0.17, 0.05],
      ],
      8,
    )
  } else if (style === 'curls') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 1.5 + Math.PI * 0.75 - Math.PI * 0.5
      b.lump(
        c,
        Math.cos(a) * 0.3,
        y - 0.02 - (i % 2) * 0.13,
        -Math.abs(Math.sin(a)) * 0.24 - 0.04,
        0.15,
        0.15,
        0.15,
        i,
      )
    }
  }
}

/** Somebody. Draw several with different `Looks` in one bag. */
export function person(b: Bag, far: boolean, o: Looks, x = 0, y = 0, z = 0) {
  const from = b.pos.length
  const skin = o.skin ?? SKINS[0]
  const legs = o.legs ?? '#3b4a7a'
  const n = far ? 5 : 9
  for (const s of [-1, 1]) {
    b.tube(
      o.dress ? skin : legs,
      s * 0.13,
      0.06,
      0,
      0.1,
      s * 0.12,
      0.62,
      0,
      0.12,
      far ? 3 : 6,
    )
    if (!far) ball(b, '#ffffff', s * 0.14, 0.08, 0.07, 0.13, 0.09, 7, 4)
  }
  lathe(
    b,
    (j) => (o.dress ? (j < 1 ? legs : o.shirt) : j < 1 ? legs : o.shirt),
    0,
    0.5,
    0,
    o.dress
      ? [
          [0.42, 0],
          [0.25, 0.42],
          [0.27, 0.62],
          [0.12, 0.76],
        ]
      : [
          [0.24, 0],
          [0.28, 0.14],
          [0.3, 0.5],
          [0.24, 0.68],
          [0.1, 0.76],
        ],
    n,
  )
  if (o.apron && !far) {
    b.box(o.apron, 0, 0.78, 0.27, 0.42, 0.62, 0.06)
    b.box(o.apron, 0, 1.08, 0.26, 0.3, 0.2, 0.06)
  }
  if (!o.bare)
    for (const i of [0, 1]) {
      const s = i ? -1 : 1
      const start = b.pos.length
      arm(b, far, o.shirt, skin, s, (o.arms ?? [0.25, 0.25])[i])
      b.rework(start, (v) => v.set(v.x + s * 0.27, v.y + 1.12, v.z))
    }
  // A big head, a round face and a wide smile.
  const h = 1.56
  ball(b, skin, 0, h, 0, 0.34, 0.33, far ? 6 : 12, far ? 4 : 8)
  hairdo(b, far, o, h)
  if (!far) {
    for (const s of [-1, 1]) {
      ball(b, '#ffffff', s * 0.125, h + 0.03, 0.29, 0.075, 0.09, 8, 5)
      ball(b, INK, s * 0.12, h + 0.03, 0.345, 0.04, 0.055, 6, 4)
      ball(b, '#f0907f', s * 0.21, h - 0.09, 0.25, 0.05, 0.035, 6, 3)
    }
    ball(b, skin, 0, h - 0.04, 0.35, 0.05, undefined, 6, 4)
    plate(
      b,
      '#8f2f2a',
      [
        [-0.13, h - 0.1],
        [-0.06, h - 0.17],
        [0.06, h - 0.17],
        [0.13, h - 0.1],
        [0, h - 0.125],
      ],
      0.26,
      0.335,
    )
    if (o.beard)
      lathe(
        b,
        o.hair ?? HAIRS[0],
        0,
        h - 0.37,
        0.05,
        [
          [0.1, 0],
          [0.24, 0.1],
          [0.31, 0.24],
        ],
        11,
      )
  }
  if (x || y || z) b.rework(from, (v) => v.set(v.x + x, v.y + y, v.z + z))
}

/** The same person for the same seed, dressed for the home team. */
export const fanLooks = (seed: number): Looks => ({
  shirt: FANS[Math.floor(hash(seed) * FANS.length)],
  legs: ['#3b4a7a', '#56617f', '#caa777', '#2f3b57'][
    Math.floor(hash(seed * 3) * 4)
  ],
  skin: SKINS[Math.floor(hash(seed * 5) * SKINS.length)],
  hair: HAIRS[Math.floor(hash(seed * 7) * HAIRS.length)],
  style: (['short', 'long', 'cap', 'bun', 'cap', 'pony', 'curls'] as const)[
    Math.floor(hash(seed * 11) * 7)
  ],
  trim: hash(seed * 13) > 0.5 ? ROYAL : GOLD,
  arms: hash(seed * 17) > 0.4 ? [2.5, 2.6] : [0.4, 2.7],
})

/** Someone in the stands: from here a body, a head and two hands in the air. */
export function supporter(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  seed: number,
  size = 1,
) {
  const o = fanLooks(seed)
  const k = size * (hash(seed * 19) > 0.7 ? 0.78 : 1)
  b.phase = hash(seed * 23)
  if (far) {
    b.box(o.shirt, x, y + 0.55 * k, z, 0.62 * k, 0.85 * k, 0.42 * k)
    b.box(o.skin!, x, y + 1.2 * k, z, 0.46 * k, 0.44 * k, 0.42 * k)
    return
  }
  lathe(
    b,
    o.shirt,
    x,
    y,
    z,
    [
      [0.3 * k, 0],
      [0.33 * k, 0.55 * k],
      [0.12 * k, 0.86 * k],
    ],
    6,
  )
  ball(b, o.skin!, x, y + 1.12 * k, z, 0.31 * k, undefined, 7, 4)
  const hat = o.style === 'cap' || hash(seed * 29) > 0.6
  lathe(
    b,
    hat ? o.trim! : o.hair!,
    x,
    y + 1.16 * k,
    z - 0.03,
    [
      [0.33 * k, 0],
      [0.26 * k, 0.2 * k],
      [0, 0.31 * k],
    ],
    7,
  )
  if (hat) b.box(o.trim!, x, y + 1.19 * k, z + 0.36 * k, 0.4 * k, 0.05, 0.3 * k)
  const up = hash(seed * 31)
  if (up < 0.3) return
  for (const s of up > 0.6 ? [-1, 1] : [1])
    b.tube(
      o.skin!,
      x + s * 0.3 * k,
      y + 0.68 * k,
      z,
      0.08 * k,
      x + s * 0.48 * k,
      y + 1.42 * k,
      z + 0.1,
      0.09 * k,
      4,
    )
}

/** Those who live here. Signs say who is who. */
export const FAMILY = {
  jed: {
    shirt: '#c9402f',
    legs: '#3b4a7a',
    hair: '#6a4328',
    style: 'cap',
    trim: ROYAL,
    beard: true,
    apron: '#fff8ec',
  },
  theresa: {
    shirt: '#2fa08c',
    legs: '#2fa08c',
    hair: '#7a4a2a',
    style: 'long',
    dress: true,
  },
  emerson: {
    shirt: '#ffc531',
    legs: '#3b4a7a',
    hair: '#8a5a34',
    style: 'short',
  },
  eliza: {
    shirt: '#ff7fb0',
    legs: '#ff7fb0',
    hair: '#b87a3c',
    style: 'pony',
    trim: '#ffffff',
    dress: true,
  },
  everlyn: {
    shirt: '#8d6be0',
    legs: '#8d6be0',
    hair: '#d9a94f',
    style: 'bun',
    trim: '#ffc531',
    dress: true,
  },
} satisfies Record<string, Looks>
