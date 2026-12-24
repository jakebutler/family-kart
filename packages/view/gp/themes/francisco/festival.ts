import type * as T from 'three'
import { hash, type Bag, KIND } from '../../mesh'
import { figure } from '../../people'
import { joint } from '../../rig'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { lantern } from './draw'
import { noren } from './houses'
import {
  CEDAR,
  CREAM,
  DEEP,
  DUSK,
  GOLD,
  INK,
  LANTERN,
  PAPER,
  RED,
} from './palette'

/** A drum on its stand. The skin faces +z, a little upward. */
export function drum(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const from = b.pos.length
  const n = far ? 8 : 14
  b.kind = KIND.gloss
  lathe(
    b,
    (j) => (j === 1 ? '#8f2f22' : '#7a2519'),
    0,
    -r * 0.75,
    0,
    [
      [r * 0.86, 0],
      [r, r * 0.45],
      [r, r * 1.05],
      [r * 0.86, r * 1.5],
    ],
    n,
  )
  b.kind = KIND.plain
  lathe(
    b,
    (j) => (j === 0 ? GOLD : '#fbeed3'),
    0,
    r * 0.75,
    0,
    [
      [r * 0.92, 0],
      [r * 0.9, 0.05],
      [0, 0.06],
    ],
    n,
  )
  lathe(
    b,
    '#fbeed3',
    0,
    -r * 0.75,
    0,
    [
      [0, 0],
      [r * 0.86, 0.01],
    ],
    n,
  )
  if (!far)
    // The three commas that spin on every festival drum.
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      lathe(
        b,
        DUSK,
        Math.cos(a) * r * 0.34,
        r * 0.75 + 0.07,
        Math.sin(a) * r * 0.34,
        [
          [r * 0.24, 0],
          [0, 0.01],
        ],
        7,
      )
      b.box(
        DUSK,
        Math.cos(a + 0.55) * r * 0.55,
        r * 0.75 + 0.075,
        Math.sin(a + 0.55) * r * 0.55,
        r * 0.3,
        0.02,
        r * 0.13,
        { y: -a - 1.9 },
      )
    }
  const tilt = 1.25
  b.rework(from, (v) => {
    const [vy, vz] = [v.y, v.z]
    v.set(
      v.x + x,
      y + vy * Math.cos(tilt) - vz * Math.sin(tilt),
      z + vy * Math.sin(tilt) + vz * Math.cos(tilt),
    )
  })
  if (far) return
  b.kind = KIND.wood
  for (const s of [-1, 1]) {
    b.box('#5b3226', x + s * r * 0.8, y - r * 0.8, z, 0.24, r * 1.4, 0.3, {
      z: s * 0.2,
    })
    b.box('#5b3226', x + s * r * 0.95, y - r * 1.35, z, 0.3, 0.3, r * 1.7)
  }
  b.kind = KIND.plain
}

/** A stage under a tiled canopy with lanterns, 9 m wide. Drummers come later. */
export function platform(b: Bag, far: boolean, wide = 9) {
  b.kind = KIND.wood
  b.box(CEDAR[1], 0, 0.5, 0, wide, 1.4, 5)
  b.kind = KIND.plain
  // Red and white cloth round its foot.
  const n = far ? 1 : Math.round(wide)
  for (let i = 0; i < n; i++)
    b.box(
      i % 2 ? PAPER : RED,
      far ? 0 : -wide / 2 + 0.5 + i,
      0.55,
      2.53,
      far ? wide : 1,
      1.2,
      0.08,
    )
  b.box(GOLD, 0, 1.22, 2.55, wide + 0.1, 0.16, 0.14)
  for (const x of [-wide / 2 + 0.2, wide / 2 - 0.2])
    for (const z of [-2.2, 2.2]) b.box(RED, x, 3.6, z, 0.3, 5, 0.3)
  b.box(DEEP, 0, 6.2, 0, wide + 1.6, 0.4, 5.8)
  b.box(GOLD, 0, 6, 2.9, wide + 1.7, 0.3, 0.16)
  if (far) return
  for (let i = 0; i < 5; i++)
    lantern(
      b,
      far,
      -wide / 2 + 0.8 + (i * (wide - 1.6)) / 4,
      5.9,
      2.7,
      0.48,
      LANTERN[i % 2],
    )
}

export type Yatai = {
  cloth: string
  text: string
  goods: readonly string[]
}
export const STALLS: readonly Yatai[] = [
  { cloth: RED, text: 'たこ焼き', goods: ['#c98a4a', '#b8713a'] },
  { cloth: INK, text: 'ラーメン', goods: ['#ffe3a0', '#ff8a4a'] },
  { cloth: '#ff7fa6', text: 'もち', goods: ['#fffaf0', '#ffc4d8', '#b8dc9a'] },
  { cloth: '#2f7f5b', text: '抹茶', goods: ['#8fc46a', '#6fa84a'] },
  { cloth: '#ffb03a', text: '金魚', goods: ['#ff5b2a', '#ff8a3a'] },
  {
    cloth: '#7a55a4',
    text: 'かき氷',
    goods: ['#89cde9', '#ff9fbe', '#fff0c8'],
  },
]

/** A festival stall, 4.4 m wide, open to +z. */
export function yatai(b: Bag, far: boolean, n: number) {
  const { cloth, goods } = STALLS[n % STALLS.length]
  b.kind = KIND.wood
  b.box(CEDAR[0], 0, 0.7, 0.9, 4.2, 1.5, 0.9)
  b.box('#6b3d2a', 0, 1.6, -1.2, 4.2, 3.6, 0.16)
  for (const x of [-2.05, 2.05])
    for (const z of [-1.1, 1.3]) b.box('#6b3d2a', x, 1.7, z, 0.16, 3.6, 0.16)
  b.kind = KIND.plain
  // Striped cloth roof.
  const m = far ? 1 : 6
  for (let i = 0; i < m; i++)
    b.box(
      i % 2 ? PAPER : cloth,
      far ? 0 : -2 + i * 0.8,
      3.65,
      0.2,
      far ? 4.9 : 0.8,
      0.14,
      3.9,
      { x: 0.2 },
    )
  b.box(cloth, 0, 3.15, 2.12, 4.9, 0.75, 0.08)
  b.glow = 0.3
  b.box('#fff0c8', 0, 2.95, 0.6, 3.8, 0.14, 0.2)
  b.glow = 0
  if (far) return
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 2; k++)
      ball(
        b,
        goods[(i + k) % goods.length],
        -1.5 + i,
        1.62,
        0.7 + k * 0.45,
        0.24,
        0.2,
        6,
        3,
      )
  lantern(b, far, -2.5, 3.1, 1.9, 0.4, LANTERN[n % 2])
  lantern(b, far, 2.5, 3.1, 1.9, 0.4, LANTERN[(n + 1) % 2])
  // Somebody cooks.
  person(b, 0.4, 0, -0.3, n * 7 + 3, cloth)
}

const HAPPI = ['#26386a', '#e2472d', '#2f7f76', '#6d3b6b', '#f0a83a']
/**
 * Someone in a festival coat, 1.78 m tall, facing +z. With `arms` they cheer,
 * or carry something on their shoulders.
 */
export function person(
  b: Bag,
  x: number,
  y: number,
  z: number,
  seed: number,
  coat?: string,
  arms = 0,
  turn = 0,
) {
  const pick = <V>(list: readonly V[], k: number) =>
    list[Math.floor(hash(seed * k) * list.length) % list.length]
  figure(b, {
    x,
    y,
    z,
    turn,
    seed: seed + 1,
    cut: pick(['short', 'bun', 'bob', 'tail', 'long'] as const, 2.9),
    legs: pick(['long', 'shorts', 'skirt'] as const, 4.1),
    shirt: 'vest',
    sleeves: 'long',
    glasses: hash(seed * 9.1) > 0.8,
    belly: 0.96 + hash(seed * 6.7) * 0.3,
    top: coat ?? pick(HAPPI, 1.7),
    pose: arms ? 'cheer' : pick(['stand', 'hips', 'hold'] as const, 3.3),
  })
}

/**
 * Somebody whose arms move. They face -z, and their arms hang from joints
 * called `arm0` (-x) and `arm1`. `hold` draws what a hand holds, 0.5 below.
 */
export function puppet(
  parent: T.Object3D,
  far: boolean,
  o: Omit<Parameters<typeof figure>[1] & object, 'pose' | 'turn'> & {
    skin: string
    top: string
  },
  hold?: (b: Bag, side: number) => void,
) {
  const size = o.size ?? 1
  joint(parent, 0, 0, 0, (b) =>
    figure(b, { ...o, pose: 'none', turn: Math.PI }),
  ).name = 'body'
  for (const s of [-1, 1]) {
    const arm = joint(parent, s * 0.205 * size, 1.36 * size, 0, (b) => {
      b.kind = KIND.fabric
      pipe(
        b,
        o.top,
        [
          [-s * 0.03, 0.03, 0],
          [s * 0.02, -0.05, 0],
          [s * 0.035, -0.2, 0],
        ],
        (u) => 0.068 + u * 0.008,
        far ? 5 : 12,
      )
      b.kind = KIND.plain
      pipe(
        b,
        o.skin,
        [
          [s * 0.03, -0.16, 0],
          [s * 0.035, -0.3, 0],
          [s * 0.02, -0.47, -0.03],
        ],
        (u) => 0.046 - u * 0.012,
        far ? 5 : 10,
      )
      ball(b, o.skin, s * 0.02, -0.51, -0.04, 0.052, 0.058, 10, 7)
      hold?.(b, s)
    })
    arm.scale.setScalar(size)
    arm.name = `arm${s < 0 ? 0 : 1}`
  }
}

/** A stone lantern as in every garden, 2.4 m tall. */
export function toro(b: Bag, far: boolean, scale = 1) {
  const s = scale
  b.kind = KIND.rock
  const n = far ? 5 : 6
  lathe(
    b,
    '#9aa3ad',
    0,
    -0.3 * s,
    0,
    [
      [0.62 * s, 0],
      [0.56 * s, 0.5 * s],
      [0.2 * s, 0.62 * s],
      [0.18 * s, 1.35 * s],
      [0.5 * s, 1.55 * s],
      [0.5 * s, 1.68 * s],
    ],
    n,
  )
  lathe(
    b,
    '#87919d',
    0,
    1.95 * s,
    0,
    [
      [0.78 * s, 0],
      [0.74 * s, 0.12 * s],
      [0.16 * s, 0.55 * s],
      [0, 0.85 * s],
    ],
    n,
  )
  b.kind = KIND.plain
  b.glow = 0.6
  b.box('#ffb84a', 0, 1.66 * s, 0, 0.5 * s, 0.6 * s, 0.5 * s)
  b.glow = 0
}

/** Two posts and a swept double lintel. The road runs through along z. */
export function torii(
  b: Bag,
  far: boolean,
  half: number,
  high: number,
  color = RED,
  stone = false,
) {
  const top = stone ? '#8f99a5' : '#33304a'
  const thick = high * 0.062
  if (stone) b.kind = KIND.rock
  else b.kind = KIND.gloss
  for (const s of [-1, 1]) {
    b.tube(
      color,
      s * (half + high * 0.05),
      -1.2,
      0,
      thick * 1.12,
      s * half,
      high * 0.86,
      0,
      thick * 0.92,
      far ? 6 : 12,
      false,
    )
    b.box(top, s * (half + high * 0.05), 0.1, 0, thick * 3, 1.4, thick * 3)
  }
  // The straight beam, then the two that curve up at the ends.
  b.box(
    color,
    0,
    high * 0.7,
    0,
    half * 2 + high * 0.24,
    high * 0.06,
    thick * 1.3,
  )
  const n = far ? 4 : 10
  const wide = half + high * 0.24
  for (const [y, h, d, c] of [
    [high * 0.87, high * 0.055, thick * 1.8, color],
    [high * 0.935, high * 0.075, thick * 2.5, top],
  ] as const)
    for (let i = 0; i < n; i++) {
      const at = (u: number) =>
        [
          u * wide * (c === top ? 1.05 : 1),
          y + high * 0.075 * Math.abs(u) ** 2.6,
        ] as const
      const [x0, y0] = at(-1 + (2 * i) / n)
      const [x1, y1] = at(-1 + (2 * (i + 1)) / n)
      b.box(
        c,
        (x0 + x1) / 2,
        (y0 + y1) / 2,
        0,
        Math.hypot(x1 - x0, y1 - y0) + 0.05,
        h,
        d,
        { z: Math.atan2(y1 - y0, x1 - x0) },
      )
    }
  // The tablet in the middle.
  b.box(
    stone ? color : DUSK,
    0,
    high * 0.785,
    0,
    high * 0.12,
    high * 0.12,
    thick * 1.1,
  )
  b.kind = KIND.plain
}

/** Bright cat with a raised paw, `r` metres round the middle. It faces +z. */
export function mochiCat(b: Bag, far: boolean, r: number, paw = true) {
  const W = '#fffaf2'
  const n = far ? 8 : 16
  b.kind = KIND.gloss
  lathe(
    b,
    W,
    0,
    0,
    0,
    [
      [r * 0.86, 0],
      [r, r * 0.35],
      [r * 0.94, r * 1.1],
      [r * 0.6, r * 1.75],
      [r * 0.4, r * 1.9],
    ],
    n,
  )
  ball(b, W, 0, r * 2.35, 0, r * 0.88, r * 0.74, n, far ? 5 : 9)
  for (const s of [-1, 1]) {
    plate(
      b,
      W,
      [
        [s * r * 0.78, r * 2.62],
        [s * r * 0.66, r * 3.38],
        [s * r * 0.16, r * 3.02],
      ],
      r * 0.16,
      -r * 0.16,
    )
    plate(
      b,
      '#ff8fa8',
      [
        [s * r * 0.68, r * 2.76],
        [s * r * 0.61, r * 3.2],
        [s * r * 0.3, r * 2.98],
      ],
      r * 0.2,
      r * 0.1,
    )
    // Feet, and the paw that rests on its belly.
    ball(
      b,
      W,
      s * r * 0.5,
      r * 0.16,
      r * 0.78,
      r * 0.3,
      r * 0.2,
      far ? 6 : 10,
      5,
    )
  }
  ball(b, W, -r * 0.5, r * 1.02, r * 0.84, r * 0.22, r * 0.34, far ? 6 : 8, 5)
  if (paw) {
    b.tube(
      W,
      r * 0.72,
      r * 1.3,
      r * 0.3,
      r * 0.26,
      r * 0.98,
      r * 2.5,
      r * 0.4,
      r * 0.26,
      far ? 6 : 10,
    )
    ball(b, W, r * 1, r * 2.62, r * 0.46, r * 0.32, r * 0.32, far ? 6 : 10, 6)
  }
  b.kind = KIND.plain
  // Collar with a bell, and a gold coin.
  lathe(
    b,
    RED,
    0,
    r * 1.7,
    0,
    [
      [r * 0.64, 0],
      [r * 0.66, r * 0.12],
      [r * 0.5, r * 0.2],
    ],
    n,
  )
  b.kind = KIND.gloss
  ball(b, GOLD, 0, r * 1.62, r * 0.66, r * 0.16, r * 0.16, 8, 5)
  latheCoin(b, 0, r * 0.98, r * 0.98, r * 0.4, r * 0.58, far)
  b.kind = KIND.plain
  if (far) return
  // A happy face.
  const z = r * 0.84
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 3) * Math.PI
      b.box(
        '#2a2030',
        s * r * 0.36 + Math.cos(a) * r * 0.14,
        r * 2.42 + Math.sin(a) * r * 0.1,
        z - Math.abs(s * 0.36) * r * 0.06,
        r * 0.1,
        r * 0.06,
        r * 0.06,
        { z: a + Math.PI / 2 },
      )
    }
    b.box(
      '#ffb0b8',
      s * r * 0.56,
      r * 2.2,
      r * 0.68,
      r * 0.2,
      r * 0.1,
      r * 0.08,
      { y: s * 0.7 },
    )
    for (const k of [-1, 1])
      b.box(
        '#2a2030',
        s * r * 0.62,
        r * (2.28 + k * 0.05),
        r * 0.7,
        r * 0.34,
        r * 0.025,
        r * 0.025,
        { y: s * 0.5, z: s * k * 0.16 },
      )
  }
  b.box('#ff6f8f', 0, r * 2.28, r * 0.89, r * 0.12, r * 0.08, r * 0.06)
  for (const s of [-1, 1])
    b.box(
      '#2a2030',
      s * r * 0.07,
      r * 2.18,
      r * 0.87,
      r * 0.14,
      r * 0.03,
      r * 0.04,
      { z: s * 0.5 },
    )
}

function latheCoin(
  b: Bag,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  far: boolean,
) {
  const n = far ? 6 : 12
  const oval = (k: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2
      return [x + Math.cos(a) * w * k, y + Math.sin(a) * h * k] as const
    })
  plate(b, GOLD, oval(1), z - 0.02, z + w * 0.22)
  if (far) return
  plate(b, '#e0a02a', oval(0.8), z, z + w * 0.26)
  for (const d of [-0.3, 0, 0.3])
    b.box(GOLD, x, y + d * h, z + w * 0.28, w * 0.9, h * 0.08, 0.06)
}

/** Cats, lamps and noren need no more than a place. */
export function lit(
  stage: Stage,
  at: Site,
  color: string,
  radius = 12,
  power = 1,
  up = 3,
) {
  stage.lamp(at, color, radius, power, up)
}
export { noren, CREAM }
