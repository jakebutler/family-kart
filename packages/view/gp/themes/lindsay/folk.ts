// The people of Lindsay: round heads, rosy cheeks and a smile for everyone.
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { INK } from './place'

const SKINS = ['#f3d0ae', '#e3b288', '#c48a5e', '#8f5c3e', '#f7dfc6']
const SHIRTS = [
  '#e5533d',
  '#2f86c9',
  '#ffc531',
  '#46a35b',
  '#f08a2a',
  '#fff6e4',
  '#e77fa6',
]
const HAIRS = ['#3a2a22', '#6b4226', '#d9a441', '#a8a29a', '#1f1c22', '#8c4a2a']

export type Folk = {
  seed?: number
  skin?: string
  shirt?: string
  pants?: string
  hair?: string
  /** A long style, a short one or a bun. */
  cut?: 'short' | 'bob' | 'bun'
  hat?: string
  /** Straw with a wide brim, or a cap. */
  brim?: number
  skirt?: boolean
  apron?: string
  /** 1 is grown up, 0.7 a child. */
  size?: number
  /** Where the hands are. */
  pose?: 'wave' | 'cheer' | 'hips' | 'stand' | 'hold' | 'none'
  sit?: boolean
  /** How high it hops, 0 to 1. */
  hop?: number
  glasses?: boolean
}

/** One person, 1.75 m tall, on y = 0 and facing +z. */
export function folk(b: Bag, far: boolean, o: Folk = {}) {
  const seed = o.seed ?? 1
  const k = o.size ?? (hash(seed * 3.1) > 0.74 ? 0.7 : 1)
  const skin = o.skin ?? SKINS[Math.floor(hash(seed * 5) * SKINS.length)]
  const shirt = o.shirt ?? SHIRTS[Math.floor(hash(seed) * SHIRTS.length)]
  const hair = o.hair ?? HAIRS[Math.floor(hash(seed * 7) * HAIRS.length)]
  const pants = o.pants ?? (hash(seed * 11) > 0.5 ? '#3d5a86' : '#5a4a44')
  const pose =
    o.pose ??
    (['wave', 'cheer', 'cheer', 'hips'] as const)[
      Math.floor(hash(seed * 13) * 4)
    ]
  b.phase = hash(seed * 17)
  b.cheer = o.hop ?? 0
  const hip = o.sit ? 0.12 : 0.72 * k
  const neck = hip + 0.62 * k
  if (far) {
    b.box(pants, 0, hip / 2, 0, 0.4 * k, hip, 0.26)
    b.box(shirt, 0, hip + 0.32 * k, 0, 0.52 * k, 0.66 * k, 0.34 * k)
    b.lump(skin, 0, neck + 0.26 * k, 0, 0.27 * k, 0.28 * k, 0.27 * k, seed)
    b.box(o.hat ?? hair, 0, neck + 0.5 * k, 0, 0.5 * k, 0.16 * k, 0.5 * k)
    b.cheer = 0
    return
  }
  // Legs and shoes.
  for (const s of [-1, 1]) {
    if (o.sit) {
      b.box(pants, s * 0.13 * k, hip, 0.24 * k, 0.17 * k, 0.17 * k, 0.5 * k)
      b.box(pants, s * 0.13 * k, hip - 0.24, 0.45 * k, 0.15 * k, 0.5, 0.15 * k)
      b.box('#4a3428', s * 0.13 * k, hip - 0.5, 0.5 * k, 0.17, 0.12, 0.3)
    } else {
      if (!o.skirt)
        b.tube(
          pants,
          s * 0.13 * k,
          0,
          0,
          0.085 * k,
          s * 0.11 * k,
          hip,
          0,
          0.11 * k,
          5,
          false,
        )
      else
        b.tube(skin, s * 0.1 * k, 0, 0, 0.06 * k, s * 0.1 * k, hip, 0, 0.07, 4)
      b.box('#4a3428', s * 0.13 * k, 0.05, 0.05, 0.17 * k, 0.1, 0.3 * k)
    }
  }
  // Body, a little pear-shaped.
  const wide = o.skirt ? 0.36 : 0.25
  lathe(
    b,
    (ring) => (ring === 0 && !o.skirt ? pants : shirt),
    0,
    0,
    0,
    [
      [(o.sit ? 0.24 : wide) * k, hip - (o.skirt ? 0.3 * k : 0.02)],
      [0.24 * k, hip + 0.12 * k],
      [0.25 * k, hip + 0.42 * k],
      [0.1 * k, neck],
    ],
    7,
  )
  if (o.apron)
    b.box(o.apron, 0, hip + 0.16 * k, 0.23 * k, 0.34 * k, 0.56 * k, 0.06)
  // Head and face.
  const hy = neck + 0.25 * k
  const r = 0.27 * k
  ball(b, skin, 0, hy, 0, r, r * 1.04, 8, 5)
  for (const s of [-1, 1]) {
    b.box(INK, s * 0.095 * k, hy + 0.04 * k, r * 0.93, 0.05 * k, 0.09 * k, 0.05)
    b.box(
      '#f08a78',
      s * 0.155 * k,
      hy - 0.05 * k,
      r * 0.84,
      0.075 * k,
      0.05 * k,
      0.05,
    )
    // The corners of the smile.
    b.box(
      '#a8322a',
      s * 0.062 * k,
      hy - 0.085 * k,
      r * 0.93,
      0.05 * k,
      0.03 * k,
      0.05,
      { z: s * 0.6 },
    )
    if (o.glasses)
      b.box(
        '#2a3350',
        s * 0.1 * k,
        hy + 0.095 * k,
        r * 0.98,
        0.13 * k,
        0.02 * k,
        0.05,
      )
  }
  b.box('#a8322a', 0, hy - 0.105 * k, r * 0.96, 0.09 * k, 0.045 * k, 0.05)
  b.box(skin, 0, hy, r * 1.02, 0.05 * k, 0.06 * k, 0.07)
  // Hair, then a hat.
  const cut = o.cut ?? (o.skirt ? 'bob' : 'short')
  const cap = (rr: number, low: number) =>
    lathe(
      b,
      hair,
      0,
      hy,
      -0.03 * k,
      [
        [rr * 0.98, low],
        [rr, 0.06 * k],
        [rr * 0.78, 0.21 * k],
        [0, 0.32 * k],
      ],
      9,
    )
  if (cut === 'short') cap(r * 1.06, 0.05 * k)
  else {
    cap(r * 1.1, 0.03 * k)
    b.lump(hair, 0, hy - 0.02, -0.1 * k, r * 1.05, r * 0.95, r * 0.75, seed)
    if (cut === 'bun')
      ball(b, hair, 0, hy + 0.28 * k, -0.14 * k, 0.13 * k, 0.12 * k, 6, 4)
  }
  if (o.hat) {
    const brim = o.brim ?? 0
    if (brim)
      lathe(
        b,
        o.hat,
        0,
        hy + 0.13 * k,
        0,
        [
          [brim * k, 0],
          [r * 1.0, 0.05],
          [r * 0.92, 0.2 * k],
          [0, 0.24 * k],
        ],
        10,
      )
    else {
      lathe(
        b,
        o.hat,
        0,
        hy + 0.08 * k,
        0,
        [
          [r * 1.1, 0],
          [r * 0.98, 0.14 * k],
          [0, 0.25 * k],
        ],
        8,
      )
      b.box(o.hat, 0, hy + 0.1 * k, r * 1.2, 0.3 * k, 0.04, 0.24 * k)
    }
  }
  if (pose !== 'none') arms(b, skin, shirt, k, hip, neck, pose)
  b.cheer = 0
}

function arms(
  b: Bag,
  skin: string,
  shirt: string,
  k: number,
  hip: number,
  neck: number,
  pose: NonNullable<Folk['pose']>,
) {
  const y = neck - 0.09 * k
  for (const s of [-1, 1]) {
    const up = pose === 'cheer' || (pose === 'wave' && s > 0)
    const elbow = up
      ? ([s * 0.42 * k, y + 0.12 * k, 0.04] as const)
      : pose === 'hold'
        ? ([s * 0.33 * k, y - 0.24 * k, 0.12 * k] as const)
        : ([s * 0.4 * k, y - 0.24 * k, -0.03] as const)
    const hand = up
      ? ([s * 0.47 * k, y + 0.46 * k, 0.06] as const)
      : pose === 'hold'
        ? ([s * 0.14 * k, y - 0.2 * k, 0.4 * k] as const)
        : pose === 'hips'
          ? ([s * 0.23 * k, hip + 0.08 * k, 0.06] as const)
          : ([s * 0.34 * k, hip - 0.04, 0.06] as const)
    pipe(b, shirt, [[s * 0.2 * k, y, 0], elbow], 0.07 * k, 4)
    pipe(b, skin, [elbow, hand], 0.052 * k, 4)
    ball(b, skin, ...hand, 0.08 * k, undefined, 5, 3)
  }
}

/** People in a loose line beside the road, all facing it. */
export function crowd(
  stage: Stage,
  s: number,
  lat: number,
  many: number,
  gap = 1.15,
  rows = 1,
) {
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < many; k++) {
      const seed = s * 1.7 + lat + k * 3.1 + r * 57
      if (hash(seed * 1.9) < 0.12) continue
      const at = stage.site(
        s + (k - (many - 1) / 2) * gap + hash(seed) * 0.5 + r * 0.6,
        lat + Math.sign(lat) * (r * 1.1 + hash(seed * 3) * 0.6),
      )
      stage.stand(
        at,
        (b, far) => {
          folk(b, far, {
            seed,
            hop: hash(seed * 7) < 0.6 ? 0.35 + hash(seed * 9) * 0.4 : 0,
            hat:
              hash(seed * 23) < 0.3
                ? ['#e9cf8a', '#ff8a1e', '#fff6e4', '#e5382f'][
                    Math.floor(hash(seed * 29) * 4)
                  ]
                : undefined,
            skirt: hash(seed * 31) < 0.35,
            cut: (['short', 'bob', 'short', 'bun'] as const)[
              Math.floor(hash(seed * 37) * 4)
            ],
          })
          b.kind = KIND.plain
        },
        1.12,
        (hash(seed * 41) - 0.5) * 0.6,
      )
    }
}
