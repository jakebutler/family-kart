// What people have built in the woods. The first cabin is Steve and Mary's.
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hang, hoop, lathe, plate, roof } from '../../shapes'
import { boat } from '../../town'
import {
  card,
  CREAM,
  door,
  folk,
  footing,
  GOLD,
  pane,
  RED,
  sub,
  tub,
  WARM,
} from './parts'
import { MOSS } from './ground'
import { giant } from './trees'

const LOG = ['#a86f42', '#96603a', '#b57c4c']

/** A wall of round logs along x, `n` high. */
function logs(
  b: Bag,
  far: boolean,
  x0: number,
  x1: number,
  y: number,
  z: number,
  n: number,
  r: number,
) {
  b.kind = KIND.wood
  if (far) {
    b.box(
      LOG[0],
      (x0 + x1) / 2,
      y + n * r * 0.9,
      z,
      x1 - x0,
      n * r * 1.8,
      r * 1.6,
    )
    return
  }
  for (let i = 0; i < n; i++) {
    const h = y + r * (1 + i * 1.76)
    b.tube(LOG[i % 3], x0 - 0.35, h, z, r, x1 + 0.35, h, z, r, 7)
    b.tube('#d9ab72', x0 - 0.36, h, z, r * 0.9, x0 - 0.38, h, z, r * 0.9, 7)
  }
}

/** Steve built this. Mary fixed it. A log cabin with a wide porch. */
export function cabin(b: Bag, far: boolean) {
  footing(b, 13.6, 13, 8, 0, 1.6)
  const n = 7
  const r = 0.28
  logs(b, far, -5.6, 5.6, 0.3, 3, n, r)
  logs(b, far, -5.6, 5.6, 0.3, -4, n, r)
  for (const s of [-1, 1])
    sub(b, s * 5.5, 0, -0.5, Math.PI / 2, () =>
      logs(b, far, -3.6, 3.6, 0.3, 0, n, r),
    )
  b.kind = KIND.wood
  b.box('#8a5a38', 0, 1.9, -0.5, 10.6, 3.6, 6.6)
  // The roof comes down over the porch.
  sub(b, 0, 0, 0.7, 0, () =>
    roof(b, '#4f7f5a', 3.9, 12, 9.6, 3.9, '#b57c4c', 0.7),
  )
  if (!far) {
    // Moss has moved in upstairs.
    b.kind = KIND.leaf
    for (let i = 0; i < 6; i++) {
      const x = -4.6 + (i % 3) * 1.5
      b.lump(
        MOSS[i % 4],
        x,
        4.45 + (6 + x) * 0.65,
        -2 + i * 1.4,
        0.9,
        0.2,
        0.7,
        i,
        0,
        MOSS[3],
      )
    }
  }
  // A cross gable carries the sign.
  sub(b, 0, 0, 4.9, 0, () =>
    roof(b, '#4f7f5a', 4, 8.6, 2.6, 2.7, '#c08a58', 0.5),
  )
  // Porch: boards, posts of whole trunks, a rail.
  b.kind = KIND.wood
  b.box('#c98d52', 0, 0.2, 5.4, 12.6, 0.3, 5)
  for (const x of [-6, -2.2, 2.2, 6])
    b.tube('#96603a', x, 0, 7.5, 0.24, x, 4.1, 7.5, 0.2, far ? 5 : 8, false)
  b.tube('#96603a', -6.3, 4.1, 7.5, 0.22, 6.3, 4.1, 7.5, 0.22, far ? 5 : 8)
  b.kind = KIND.plain
  door(b, RED, 0, 0.35, 3.3, far, 1.4, 2.5)
  pane(b, -3.4, 2, 3.3, 1.9, 1.5, 4, { frame: far ? '' : CREAM, bars: 2 })
  pane(b, 3.4, 2, 3.3, 1.9, 1.5, 11, { frame: far ? '' : CREAM, bars: 2 })
  for (const s of [-1, 1])
    sub(b, s * 5.85, 0, -0.5, (s * Math.PI) / 2, () =>
      pane(b, 0, 2, 0, 1.8, 1.4, 6, { frame: far ? '' : CREAM, bars: 2 }),
    )
  // River stones make the chimney.
  b.kind = KIND.rock
  b.box('#8d857b', -6.6, 3, -1, 1.9, 7, 2.2)
  b.box('#8d857b', -6.4, 7.4, -1, 1.4, 3, 1.5)
  b.box('#a59d90', -6.4, 9, -1, 1.8, 0.3, 1.9)
  b.kind = KIND.plain
  if (far) return
  b.kind = KIND.wood
  for (const s of [-1, 1]) {
    b.box('#d9a05f', s * 4.1, 1.35, 7.5, 3.6, 0.14, 0.2)
    b.box('#d9a05f', s * 4.1, 0.75, 7.5, 3.6, 0.1, 0.14)
    for (let i = 0; i < 6; i++)
      b.box('#b97c44', s * 2.5 + s * i * 0.64, 0.85, 7.5, 0.1, 1, 0.1)
  }
  b.box('#b08150', 0, 0.02, 8.5, 3.4, 0.3, 1.2)
  b.kind = KIND.plain
  for (const s of [-1, 1]) {
    tub(b, '#8a5232', s * 2.4, -0.1, 8.7, 0.5, 0.6, true, s + 3)
    b.kind = KIND.leaf
    for (let i = 0; i < 5; i++)
      b.lump(
        '#4f9a3c',
        s * 3.4 + (i - 2) * 0.42,
        1.05,
        3.62,
        0.3,
        0.26,
        0.24,
        i,
        0,
        ['#ff5d73', '#ffd23f', '#ff8fc2'][i % 3],
      )
    b.kind = KIND.plain
  }
  // Two rocking chairs, a pie on the rail, and the people who live here.
  for (const x of [-4.8, 4.6]) {
    b.kind = KIND.wood
    b.box('#c9402f', x, 0.75, 5.2, 0.8, 0.1, 0.8)
    b.box('#c9402f', x, 1.3, 4.85, 0.8, 1.1, 0.1, { x: -0.2 })
    for (const s of [-0.4, 0.4])
      b.box('#7d4a2a', x + s, 0.42, 5.1, 0.08, 0.12, 1.3)
    b.kind = KIND.plain
  }
  lathe(
    b,
    (j) => (j ? '#e0a552' : '#c4ccd4'),
    4,
    1.42,
    7.5,
    [
      [0.3, 0],
      [0.44, 0.16],
      [0, 0.3],
    ],
    10,
  )
}

/** Steve holds a hammer, Mary a pie. Both wave. `z` 1 is the edge of the porch. */
export function steve(b: Bag, far: boolean) {
  const skin = '#f0c8a4'
  const shirt = '#c9402f'
  if (!far)
    for (const s of [-1, 1]) {
      b.box('#3f5f8f', s * 0.17, 0.45, 0, 0.27, 0.92, 0.3)
      b.box('#5d3520', s * 0.17, 0.07, 0.06, 0.29, 0.16, 0.44)
    }
  b.box(shirt, 0, 1.28, 0, 0.74, 0.82, 0.42)
  if (!far) {
    // A checked shirt and braces.
    for (const y of [1.06, 1.3, 1.54])
      b.box('#8f2a20', 0, y, 0.005, 0.75, 0.05, 0.43)
    for (const s of [-1, 1])
      b.box('#24304a', s * 0.19, 1.28, 0.01, 0.07, 0.84, 0.43)
  }
  ball(b, skin, 0, 1.98, 0, 0.3, 0.32, far ? 6 : 10, 6)
  // Cap, grey beard, round glasses.
  lathe(
    b,
    '#2f7f4a',
    0,
    2.06,
    0,
    [
      [0.33, 0],
      [0.3, 0.16],
      [0, 0.27],
    ],
    far ? 6 : 10,
  )
  b.box('#2f7f4a', 0, 2.1, 0.34, 0.42, 0.05, 0.3)
  b.box('#c9c4bc', 0, 1.8, 0.2, 0.4, 0.24, 0.2)
  b.box(skin, -0.56, 1.95, 0.06, 0.16, 0.8, 0.17, { z: 0.35 })
  if (far) return
  for (const s of [-1, 1]) {
    b.box('#24304a', s * 0.12, 2, 0.28, 0.17, 0.13, 0.04)
    b.box('#dff2f7', s * 0.12, 2, 0.3, 0.12, 0.09, 0.03)
  }
  b.box(skin, 0, 1.94, 0.32, 0.1, 0.1, 0.1)
  b.box(shirt, 0.5, 1.2, 0.12, 0.2, 0.66, 0.22, { x: -0.7 })
  b.box(skin, 0.5, 1, 0.42, 0.15, 0.15, 0.18)
  b.box('#8a5232', 0.5, 1.2, 0.46, 0.07, 0.6, 0.07)
  b.box('#8f98a4', 0.5, 1.5, 0.46, 0.16, 0.16, 0.42)
}

export function mary(b: Bag, far: boolean) {
  const skin = '#f3d2b0'
  lathe(
    b,
    '#3f7fb5',
    0,
    0.1,
    0,
    [
      [0.52, 0],
      [0.4, 0.6],
      [0.3, 0.9],
    ],
    far ? 6 : 10,
  )
  b.box('#3f7fb5', 0, 1.24, 0, 0.6, 0.56, 0.38)
  b.box(CREAM, 0, 0.86, 0.28, 0.5, 0.8, 0.12)
  ball(b, skin, 0, 1.82, 0, 0.27, 0.29, far ? 6 : 10, 6)
  // Silver curls and a warm smile.
  for (let i = 0; i < (far ? 3 : 8); i++) {
    const a = Math.PI * (0.95 + (i / (far ? 2 : 7)) * 1.1)
    ball(
      b,
      '#d9d6d2',
      Math.cos(a) * 0.24,
      1.98 + (i % 2) * 0.06,
      Math.sin(a) * 0.2 - 0.02,
      0.15,
      0.15,
      6,
      4,
    )
  }
  ball(b, '#d9d6d2', 0, 2.1, -0.02, 0.22, 0.14, 7, 4)
  b.box(skin, 0.5, 1.8, 0.05, 0.13, 0.74, 0.14, { z: -0.35 })
  if (far) return
  for (const s of [-1, 1])
    b.box('#24304a', s * 0.1, 1.86, 0.25, 0.05, 0.07, 0.04)
  b.box('#d8606a', 0, 1.7, 0.25, 0.16, 0.05, 0.04)
  b.box(skin, -0.36, 1.2, 0.26, 0.13, 0.15, 0.5)
  lathe(
    b,
    (j) => (j ? '#e0a552' : '#c4ccd4'),
    -0.2,
    1.24,
    0.52,
    [
      [0.24, 0],
      [0.36, 0.12],
      [0, 0.24],
    ],
    9,
  )
}

/** A shed that leans. It is not meant to. */
export function crookedShed(b: Bag, far: boolean) {
  const from = b.pos.length
  b.kind = KIND.wood
  b.box('#b57c4c', 0, 1.7, 0, 4.2, 3.6, 3.6)
  if (!far)
    for (let i = 0; i < 5; i++)
      b.box(LOG[i % 3], -1.7 + i * 0.85, 1.7, 1.84, 0.7, 3.4, 0.08)
  b.box('#6d4630', 0.3, 1.3, 1.9, 1.3, 2.4, 0.1, { z: 0.06 })
  sub(b, 0, 0, 0, 0, () =>
    roof(b, '#8f3f33', 3.5, 4.2, 3.6, 1.6, '#b57c4c', 0.5),
  )
  b.kind = KIND.plain
  // Planks nailed over planks.
  if (!far)
    for (const [x, y, z] of [
      [-1.3, 2.4, 0.3],
      [1.6, 1.4, -0.5],
      [-1.2, 0.8, -0.2],
    ])
      b.box('#e8c58a', x, y, 1.95, 1.4, 0.24, 0.06, { z })
  b.rework(from, (v) => v.set(v.x + v.y * 0.16, v.y - v.x * 0.05, v.z))
  // And two props that hold it all up.
  b.kind = KIND.wood
  b.tube('#caa06a', 4.6, -0.6, 0.8, 0.12, 2.6, 2.6, 0.8, 0.12, 5)
  b.tube('#caa06a', 4.6, -0.6, -0.8, 0.12, 2.6, 2.6, -0.8, 0.12, 5)
  b.kind = KIND.plain
}

/** A kennel with a name over its door, a bowl and a great many sticks. */
export function kennel(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#c98d52', 0, 0.8, 0, 2, 1.6, 2.2)
  b.kind = KIND.plain
  roof(b, RED, 1.55, 2, 2.2, 1, '#c98d52', 0.3)
  plate(
    b,
    '#2a1c16',
    [
      [-0.5, 0.1],
      [0.5, 0.1],
      [0.5, 0.8],
      [0.32, 1.1],
      [0, 1.22],
      [-0.32, 1.1],
      [-0.5, 0.8],
    ],
    1.1,
    1.13,
  )
  if (far) return
  lathe(
    b,
    '#2f7fd0',
    1.6,
    0,
    1.4,
    [
      [0.4, 0],
      [0.3, 0.24],
      [0, 0.1],
    ],
    9,
  )
  b.kind = KIND.wood
  for (let i = 0; i < 9; i++) {
    const a = hash(i) * 3
    b.tube(
      '#8a6242',
      -1.9 - Math.cos(a),
      0.1 + (i % 3) * 0.14,
      1 + Math.sin(a) * 0.7,
      0.06,
      -1.9 + Math.cos(a),
      0.16 + (i % 3) * 0.14,
      1 - Math.sin(a) * 0.7,
      0.05,
      5,
    )
  }
  b.kind = KIND.plain
}

/** A landing on posts, with a boat, a canoe and someone who fishes. */
export function dock(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#c49a68', 0, 0.75, 0, 2.6, 0.2, 13)
  for (const z of [-6, -2, 2, 6])
    for (const x of [-1.2, 1.2])
      b.tube('#7d5233', x, -4, z, 0.14, x, z > 5 ? 1.7 : 0.9, z, 0.14, 5)
  b.kind = KIND.plain
  sub(b, 3, 0.1, 1.5, 0.12, () => boat(b, far, '#fffaf0', RED), 0.9)
  sub(b, -2.7, 0.15, 2, -0.1, () => canoe(b, far, '#2f7f6a'))
  folk(b, 0.6, 0.72, 5.6, 0.1, far, { top: GOLD, hat: '#8a7a4a' })
  if (far) return
  b.tube('#7d5233', 0.9, 1.7, 5.9, 0.04, 1.6, 4, 9.6, 0.02, 4)
  b.tube('#ffffff', 1.6, 4, 9.6, 0.012, 1.7, 0, 10.4, 0.012, 3)
  ball(b, RED, 1.7, 0.1, 10.4, 0.16, 0.16, 6, 4)
}

export function canoe(b: Bag, far: boolean, color: string) {
  const c = far ? 3 : 5
  const rows = Array.from({ length: c + 1 }, (_, i) => {
    const u = (i / c) * 2 - 1
    return [u * 2.4, 0.55 * (1 - u * u) + 0.03, 0.42 + u * u * 0.34] as const
  })
  for (let i = 0; i < c; i++) {
    const [z0, w0, h0] = rows[i]
    const [z1, w1, h1] = rows[i + 1]
    for (const s of [-1, 1]) {
      b.tube(color, s * w0, h0, z0, 0.07, s * w1, h1, z1, 0.07, 4, false)
      b.box(
        color,
        (s * (w0 + w1)) / 2.2,
        0.14,
        (z0 + z1) / 2,
        0.1,
        0.7,
        Math.abs(z1 - z0) + 0.12,
        { y: Math.atan2(s * (w1 - w0), z1 - z0), z: s * -0.35 },
      )
    }
  }
  b.box('#8a5232', 0, 0.3, -0.8, 0.9, 0.06, 0.3)
  b.box('#8a5232', 0, 0.3, 0.9, 0.9, 0.06, 0.3)
}

/** What beavers do all day. */
export function beaverDam(b: Bag, far: boolean, len: number) {
  b.kind = KIND.wood
  const n = far ? 8 : 34
  for (let i = 0; i < n; i++) {
    const x = (hash(i * 3.1) - 0.5) * len
    const a = hash(i * 1.7) * 3
    const l = 1.2 + hash(i) * 1.4
    const y = hash(i * 7) * 1.3
    b.tube(
      ['#8a6242', '#6d4a35', '#a4805c'][i % 3],
      x - Math.cos(a) * l,
      y,
      Math.sin(a) * l * 0.6,
      far ? 0.34 : 0.15,
      x + Math.cos(a) * l,
      y + 0.4,
      -Math.sin(a) * l * 0.6,
      far ? 0.3 : 0.1,
      5,
    )
  }
  b.kind = KIND.leaf
  b.lump('#6d5a40', 0, 0, 0, len * 0.5, 1.1, 1.4, 3)
  b.kind = KIND.plain
  if (far) return
  // The foreman, in a hard hat.
  sub(b, 1, 1.5, 0.3, 0.4, () => {
    b.lump('#7a4a2c', 0, 0.42, 0, 0.42, 0.52, 0.42, 1)
    ball(b, '#8a5836', 0, 1, 0.12, 0.3, 0.27, 8, 5)
    lathe(
      b,
      GOLD,
      0,
      1.12,
      0.1,
      [
        [0.34, 0],
        [0.26, 0.14],
        [0, 0.24],
      ],
      8,
    )
    b.box('#ffffff', 0, 0.88, 0.42, 0.16, 0.14, 0.04)
    b.box('#4a3226', 0, 0.12, -0.7, 0.5, 0.1, 0.9)
    for (const s of [-1, 1])
      b.box('#1d2333', s * 0.13, 1.03, 0.37, 0.06, 0.08, 0.04)
  })
}

/** A tent with a light inside. */
export function tent(b: Bag, far: boolean, color: string, seed = 1) {
  sub(b, 0, 0, 0, 0, () => roof(b, color, 0, 3.6, 4.2, 2.5, color, 0.06))
  b.glow = 0.4
  plate(
    b,
    WARM,
    [
      [-0.7, 0.05],
      [0.7, 0.05],
      [0, 1.9],
    ],
    2.12,
    2.14,
  )
  b.glow = 0
  if (far) return
  for (const s of [-1, 1])
    b.tube(CREAM, 0, 2.4, s * 2.1, 0.02, 0, 0, s * 4, 0.02, 3)
  b.box('#5d3520', 1.3, 0.14, 2.8, 0.34, 0.24, 0.5, { y: seed })
}

/** Logs, stones and flames, with marshmallows. */
export function campfire(b: Bag, far: boolean) {
  b.kind = KIND.rock
  for (let i = 0; i < (far ? 4 : 8); i++) {
    const a = (i / (far ? 4 : 8)) * Math.PI * 2
    b.lump(
      '#76716a',
      Math.cos(a) * 0.9,
      0.1,
      Math.sin(a) * 0.9,
      0.3,
      0.26,
      0.3,
      i,
    )
  }
  b.kind = KIND.wood
  for (let i = 0; i < 4; i++)
    b.tube(
      '#4a3226',
      Math.cos(i * 1.57) * 0.7,
      0.05,
      Math.sin(i * 1.57) * 0.7,
      0.13,
      0,
      0.8,
      0,
      0.09,
      5,
    )
  b.kind = KIND.leaf
  b.glow = 1
  b.sway = 0
  b.cone('#ff7a2a', 0, 0.1, 0, 0.56, 1.5, 6, 0, 0.9)
  b.cone('#ffd24a', 0.05, 0.1, 0.05, 0.34, 1.05, 5, 1, 0.9)
  b.glow = 0
  b.kind = KIND.plain
  if (far) return
  for (const a of [0.7, 2.4, 4.1]) {
    const [x, z] = [Math.cos(a) * 2.3, Math.sin(a) * 2.3]
    folk(b, x, -0.3, z, Math.atan2(-x, -z), false, {
      top: ['#7a55c4', '#36a657', '#ff8a3d'][Math.floor(a) % 3],
      hat: a > 4 ? RED : undefined,
      size: a > 2 && a < 3 ? 0.75 : 1,
    })
    b.tube(
      '#8a6242',
      x * 0.86,
      0.9,
      z * 0.86,
      0.03,
      x * 0.3,
      1.1,
      z * 0.3,
      0.02,
      4,
    )
    b.box('#ffffff', x * 0.3, 1.1, z * 0.3, 0.16, 0.16, 0.16)
  }
}

/** Where scientists look for Bigfoot, always in the wrong direction. */
export function research(b: Bag, far: boolean) {
  footing(b, 6.4, 5.4, 4)
  b.kind = KIND.wood
  b.box('#6f8f5a', 0, 1.5, 0, 6, 3, 5)
  b.kind = KIND.plain
  b.box('#4f5f78', 0, 3.2, 0, 7, 0.3, 6, { x: 0.08 })
  door(b, CREAM, 1.8, 0.1, 2.5, far)
  pane(b, -1.2, 1.7, 2.5, 2.4, 1.2, 3, { frame: far ? '' : CREAM })
  // A dish listens for footsteps.
  b.tube('#aab4be', -2, 3.3, -1, 0.1, -2, 4.6, -1, 0.1, 5)
  sub(b, -2, 5, -1, 0.6, () =>
    lathe(
      b,
      '#e8edf2',
      0,
      0,
      0,
      [
        [0.1, 0],
        [0.8, 0.3],
        [1.3, 0.9],
      ],
      far ? 7 : 12,
    ),
  )
  if (far) return
  for (const [x, z, t] of [
    [-2.4, 4, 2.6],
    [0.2, 4.6, 3.4],
  ]) {
    folk(b, x, 0, z, t, false, {
      top: '#ffffff',
      legs: '#5a6b52',
      hat: '#8a7a4a',
    })
    b.tube(
      '#33405c',
      x + Math.sin(t) * 0.7,
      1.7,
      z + Math.cos(t) * 0.7,
      0.1,
      x + Math.sin(t) * 1.4,
      1.8,
      z + Math.cos(t) * 1.4,
      0.15,
      7,
    )
    for (const a of [0, 2.1, 4.2])
      b.tube(
        '#33405c',
        x + Math.sin(t),
        1.65,
        z + Math.cos(t),
        0.04,
        x + Math.sin(t) + Math.cos(a) * 0.6,
        0,
        z + Math.cos(t) + Math.sin(a) * 0.6,
        0.04,
        4,
      )
  }
}

/** A dark cave with a doormat and a mailbox. Someone tall lives here. */
export function cave(b: Bag, far: boolean) {
  plate(
    b,
    '#14121a',
    [
      [-2.2, -0.4],
      [2.2, -0.4],
      [2.5, 1.6],
      [1.7, 3.6],
      [0.2, 4.4],
      [-1.4, 3.8],
      [-2.4, 1.8],
    ],
    0.2,
    0.3,
  )
  b.kind = KIND.rock
  for (const [x, y, w, h, s] of [
    [-3, 1, 1.4, 2.6, 1],
    [3, 1.2, 1.3, 2.8, 2],
    [-2, 4, 1.7, 1.2, 3],
    [1.8, 4.3, 1.8, 1.2, 4],
    [0, 5, 1.8, 1, 5],
  ])
    b.lump('#a38f7c', x, y, 0.1, w, h, 1.1, s, 0, '#b7a189')
  b.kind = KIND.plain
  // Two eyes in the dark.
  b.glow = 0.9
  for (const s of [-1, 1])
    b.box('#fff1a8', s * 0.36, 2.7, 0.34, 0.24, 0.2, 0.04)
  b.glow = 0
  if (far) return
  b.box('#8a5232', 0, 0.06, 1.6, 2, 0.08, 1)
  b.box('#7d5233', 3, 0.9, 2.2, 0.16, 1.8, 0.16)
  b.box('#e8edf2', 3, 1.9, 2.2, 0.6, 0.5, 1)
  b.box(RED, 3.36, 2.2, 2.3, 0.05, 0.4, 0.2)
  // His slippers. They are for left feet.
  for (const x of [-0.5, 0.2])
    b.lump('#e58a4a', x, 0.24, 1.7, 0.26, 0.18, 0.5, 2)
}

/** An old mine with a cart full of something that glitters. */
export function mine(b: Bag, far: boolean) {
  plate(
    b,
    '#14121a',
    [
      [-1.9, -0.4],
      [1.9, -0.4],
      [1.7, 3.3],
      [-1.7, 3.3],
    ],
    0,
    0.1,
  )
  b.kind = KIND.wood
  for (const s of [-1, 1])
    b.tube('#7d5233', s * 2.1, -0.6, 0.4, 0.3, s * 1.8, 3.6, 0.4, 0.26, 6)
  b.box('#95613a', 0, 3.6, 0.4, 5, 0.5, 0.6)
  b.kind = KIND.plain
  b.box('#8f98a4', -0.5, 0.05, 2, 0.1, 0.1, 4.4)
  b.box('#8f98a4', 0.5, 0.05, 2, 0.1, 0.1, 4.4)
  b.kind = KIND.metal
  b.box('#6b7480', 0, 0.9, 2.4, 1.4, 1, 1.9)
  b.kind = KIND.plain
  for (const x of [-0.6, 0.6])
    for (const z of [1.8, 3])
      b.tube('#2b3246', x - 0.06, 0.32, z, 0.3, x + 0.06, 0.32, z, 0.3, 7)
  b.glow = 0.35
  for (let i = 0; i < (far ? 2 : 6); i++)
    b.lump(
      GOLD,
      (i % 3) * 0.4 - 0.4,
      1.5,
      1.8 + Math.floor(i / 3) * 0.8 + 0.2,
      0.36,
      0.3,
      0.36,
      i,
    )
  b.glow = 0
  if (far) return
  b.glow = 1
  ball(b, '#ffd98a', 1.2, 3, 0.8, 0.18, 0.24, 6, 4)
  b.glow = 0
}

/** A room up in an old cedar, `y` metres high, reached by a rope bridge. */
export function treehouse(b: Bag, far: boolean, seed: number, y = 6.4) {
  giant(b, 38, 1.5, far, seed)
  b.kind = KIND.wood
  lathe(
    b,
    '#b97c44',
    0,
    y,
    0,
    [
      [1.4, -0.9],
      [3.7, -0.1],
      [3.7, 0.12],
      [0, 0.12],
    ],
    8,
  )
  lathe(
    b,
    LOG[1],
    0,
    y + 0.1,
    0,
    [
      [2.5, 0],
      [2.6, 2.6],
    ],
    8,
  )
  lathe(
    b,
    seed > 5 ? '#8f3f33' : '#3f8a62',
    0,
    y + 2.6,
    0,
    [
      [3.7, -0.2],
      [1.6, 1.9],
      [1.2, 3],
    ],
    8,
  )
  b.kind = KIND.plain
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 8
    sub(b, Math.sin(a) * 2.38, y + 1.5, Math.cos(a) * 2.38, a, () =>
      i
        ? pane(b, 0, 0, 0, 1, 1, seed + i, { frame: far ? '' : CREAM })
        : door(b, RED, 0, -1.4, 0, far, 1, 2.1),
    )
  }
  if (far) return
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const c = ((i + 1) / 8) * Math.PI * 2
    b.box(
      '#d9a05f',
      Math.sin(a) * 3.5,
      y + 0.6,
      Math.cos(a) * 3.5,
      0.12,
      1.1,
      0.12,
    )
    b.tube(
      '#d9a05f',
      Math.sin(a) * 3.5,
      y + 1.1,
      Math.cos(a) * 3.5,
      0.06,
      Math.sin(c) * 3.5,
      y + 1.1,
      Math.cos(c) * 3.5,
      0.06,
      4,
    )
  }
  // A ladder of rungs nailed to the trunk.
  for (let i = 0; i < 8; i++)
    b.box('#caa06a', 0, 0.8 + i * 0.75, 2 - i * 0.05, 1, 0.12, 0.14)
}

/** Planks and ropes between two points. */
export function ropeBridge(
  b: Bag,
  far: boolean,
  p: [number, number, number],
  q: [number, number, number],
  sag: number,
) {
  const n = far ? 8 : 22
  const path = hang(p, q, sag, n)
  const a = Math.atan2(q[0] - p[0], q[2] - p[2])
  const [cx, cz] = [Math.cos(a) * 0.8, -Math.sin(a) * 0.8]
  b.kind = KIND.wood
  path.forEach(([x, y, z], i) => {
    if (i === n) return
    const [x1, y1, z1] = path[i + 1]
    const len = Math.hypot(x1 - x, z1 - z)
    b.box(
      LOG[i % 3],
      (x + x1) / 2,
      (y + y1) / 2,
      (z + z1) / 2,
      1.7,
      0.12,
      len * (far ? 1 : 0.78),
      { y: a },
    )
    for (const s of [-1, 1]) {
      b.tube(
        '#d9c08a',
        x + cx * s,
        y + 1.1,
        z + cz * s,
        0.05,
        x1 + cx * s,
        y1 + 1.1,
        z1 + cz * s,
        0.05,
        3,
        false,
      )
      if (!far)
        b.tube(
          '#d9c08a',
          x + cx * s,
          y,
          z + cz * s,
          0.03,
          x + cx * s,
          y + 1.1,
          z + cz * s,
          0.03,
          3,
          false,
        )
    }
  })
  b.kind = KIND.plain
}

/** A round door and a lit window at the foot of a tree. Mind your head. */
export function burrow(b: Bag, color: string, far: boolean) {
  b.tube('#6d4a35', 0, 0.9, -0.3, 0.98, 0, 0.9, 0.06, 0.98, far ? 7 : 12)
  b.tube(color, 0, 0.9, 0, 0.8, 0, 0.9, 0.12, 0.8, far ? 7 : 12)
  b.glow = 0.8
  b.tube(WARM, 0, 1.15, 0.1, 0.24, 0, 1.15, 0.16, 0.24, 8)
  b.tube(WARM, 1.1, 2.3, -0.4, 0.3, 1.1, 2.3, 0, 0.3, 8)
  b.glow = 0
  ball(b, GOLD, 0.5, 0.8, 0.16, 0.07, 0.07, 5, 3)
}

/** A look-out hut on tall legs. */
export function lookout(b: Bag, far: boolean) {
  b.kind = KIND.wood
  for (const x of [-1.8, 1.8])
    for (const z of [-1.8, 1.8])
      b.tube('#7d5233', x * 1.4, -4, z * 1.4, 0.24, x, 10.6, z, 0.18, 5, false)
  if (!far)
    for (const y of [1, 4.2, 7.4])
      for (const s of [-1, 1]) {
        b.tube(
          '#95613a',
          -2.2,
          y,
          s * 2.1,
          0.09,
          2,
          y + 3,
          s * 2,
          0.09,
          4,
          false,
        )
        b.tube(
          '#95613a',
          s * 2.2,
          y,
          2.1,
          0.09,
          s * 2,
          y + 3,
          -2,
          0.09,
          4,
          false,
        )
      }
  b.box('#b5834f', 0, 10.6, 0, 6.2, 0.3, 6.2)
  b.box('#a24b36', 0, 11.4, 0, 4.2, 1.4, 4.2)
  b.kind = KIND.plain
  for (let i = 0; i < 4; i++)
    sub(b, 0, 0, 0, (i * Math.PI) / 2, () =>
      pane(b, 0, 12.7, 2, 3.6, 1.2, 4, { frame: far ? '' : CREAM }),
    )
  b.kind = KIND.wood
  b.cone('#3f6f52', 0, 13.5, 0, 4.2, 2, 4, Math.PI / 4, 0.8)
  b.kind = KIND.plain
  if (far) return
  for (let i = 0; i < 4; i++)
    sub(b, 0, 0, 0, (i * Math.PI) / 2, () => {
      b.box('#d9a05f', 0, 11.7, 3, 6.1, 0.1, 0.1)
      b.box('#d9a05f', 3, 11.2, 3, 0.12, 1.1, 0.12)
    })
}

/** Rings and a peg: a horseshoe pit, a picnic, and a gnome that watches. */
export function picnic(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#b97c44', 0, 0.8, 0, 2.6, 0.14, 1.2)
  for (const s of [-1, 1]) b.box('#a86f42', 0, 0.48, s * 1.1, 2.6, 0.1, 0.4)
  if (!far)
    for (const x of [-0.9, 0.9])
      for (const s of [-1, 1])
        b.box('#8a5232', x, 0.4, s * 0.55, 0.12, 1, 0.12, { x: s * 0.5 })
  b.kind = KIND.plain
  b.box(RED, 0, 0.88, 0, 1.4, 0.03, 1.22)
  if (far) return
  lathe(
    b,
    '#c4ccd4',
    0.3,
    0.9,
    0,
    [
      [0.3, 0],
      [0.36, 0.1],
      [0, 0.12],
    ],
    9,
  )
  ball(b, '#36a657', -0.7, 1.1, 0.1, 0.26, 0.22, 8, 5)
}

export function gnome(b: Bag, hat = RED) {
  lathe(
    b,
    '#2f5fae',
    0,
    0,
    0,
    [
      [0.26, 0],
      [0.24, 0.4],
      [0.12, 0.56],
    ],
    8,
  )
  ball(b, '#f3d2b0', 0, 0.66, 0.04, 0.16, 0.16, 7, 5)
  b.cone('#ffffff', 0, 0.62, 0.12, 0.17, -0.34, 6)
  b.cone(hat, 0, 0.74, 0, 0.21, 0.52, 8, 0, 0.8)
}

/** A cart's wheel by a pile of split wood. */
export function woodpile(b: Bag, far: boolean) {
  b.kind = KIND.wood
  if (far) b.box('#c9955c', 0, 0.8, 0, 4, 1.7, 1)
  else
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 9; i++) {
        b.tube(
          '#8a5a3a',
          -1.9 + i * 0.47 + (j % 2) * 0.2,
          0.24 + j * 0.42,
          -0.5,
          0.23,
          -1.9 + i * 0.47 + (j % 2) * 0.2,
          0.24 + j * 0.42,
          0.5,
          0.23,
          5,
        )
        b.tube(
          '#e2b77e',
          -1.9 + i * 0.47 + (j % 2) * 0.2,
          0.24 + j * 0.42,
          0.5,
          0.2,
          -1.9 + i * 0.47 + (j % 2) * 0.2,
          0.24 + j * 0.42,
          0.52,
          0.2,
          5,
        )
      }
  b.kind = KIND.plain
  if (!far) hoop(b, '#8a5232', 2.5, 0.8, 0.5, 0.8, 0.14, 0.14, 12)
}

/** A lamp on a bent branch, for paths through the woods. */
export function lantern(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.tube('#7d5233', 0, -1, 0, 0.17, 0.1, 3.6, 0, 0.11, far ? 4 : 6)
  b.tube('#7d5233', 0.1, 3.3, 0, 0.09, 0, 3.9, 1.1, 0.06, 4)
  b.kind = KIND.plain
  if (!far) {
    b.tube('#33405c', 0, 3.86, 1, 0.02, 0, 3.4, 1, 0.02, 3, false)
    lathe(
      b,
      '#33405c',
      0,
      3.3,
      1,
      [
        [0.24, 0],
        [0, 0.2],
      ],
      6,
    )
    b.box('#33405c', 0, 2.78, 1, 0.34, 0.06, 0.34)
  }
  b.glow = 1
  b.box('#ffd98a', 0, 3.05, 1, 0.26, 0.48, 0.26)
  b.glow = 0
}

/** A tall flag that snaps in the wind. */
export function feather(b: Bag, far: boolean, color: string) {
  b.tube('#e8edf2', 0, -1, 0, 0.07, 0, 5.6, 0, 0.04, far ? 3 : 5)
  b.sway = 0.12
  b.glow = 0.12
  plate(
    b,
    color,
    [
      [0.05, 1],
      [1.1, 1.3],
      [1.25, 4.4],
      [0.9, 5.2],
      [0.05, 5.6],
    ],
    -0.02,
    0.02,
  )
  b.glow = 0
  b.sway = 0
}

/** Shows glider pilots which way they will be blown. */
export function windsock(b: Bag, far: boolean) {
  b.tube('#e8edf2', 0, -2, 0, 0.12, 0, 7, 0, 0.08, 6)
  b.sway = 0.25
  for (let i = 0; i < 5; i++)
    b.tube(
      i % 2 ? CREAM : '#ff6a2b',
      0.1 + i * 0.8,
      6.7 - i * 0.12,
      0,
      0.62 - i * 0.08,
      0.9 + i * 0.8,
      6.58 - i * 0.12,
      0,
      0.54 - i * 0.08,
      far ? 5 : 9,
      false,
    )
  b.sway = 0
}

/** A shed where gliders are mended with tape. */
export function hangar(b: Bag, far: boolean) {
  footing(b, 9.4, 7.4, 5)
  b.kind = KIND.metal
  const n = far ? 5 : 9
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI
    b.box(
      i % 2 ? '#7fb0c9' : '#8fc0d8',
      Math.cos(a) * 4.3,
      0.2 + Math.sin(a) * 4,
      0,
      0.18,
      (Math.PI * 4.2) / n + 0.1,
      7,
      { z: a },
    )
  }
  b.kind = KIND.plain
  plate(
    b,
    '#efe2c4',
    Array.from(
      { length: n + 1 },
      (_, i) =>
        [
          Math.cos((i / n) * Math.PI) * 4.2,
          0.2 + Math.sin((i / n) * Math.PI) * 3.9,
        ] as const,
    ),
    3,
    3.1,
  )
  b.glow = 0.35
  card(b, WARM, 0, 1.6, 3.14, 4.4, 2.8)
  b.glow = 0
  // A wing pokes out. It did not fit.
  b.box(RED, 0.6, 1.3, 4.4, 6.4, 0.16, 1.3, { y: 0.7, z: 0.1 })
  if (far) return
  folk(b, -2.8, 0, 4.4, 0.4, false, { top: '#8a5232', hat: '#8a5232' })
  tub(b, '#2f7fd0', 3.4, 0, 4, 0.45, 1.1)
}

/** A bear cut out of one trunk, with a saw and a great deal of patience. */
export function carved(b: Bag, far: boolean, tall: number, seed: number) {
  const [skin, light] = [
    ['#a9703f', '#e0b27a'],
    ['#8c5a34', '#cf9f68'],
    ['#c08a52', '#efcb95'],
  ][seed % 3]
  sub(
    b,
    0,
    0,
    0,
    0,
    () => {
      b.kind = KIND.wood
      b.tube('#7a5138', 0, -1, 0, 0.62, 0, 0.42, 0, 0.56, far ? 6 : 10)
      const d = far ? 0 : 1
      b.lump(skin, 0, 1.06, 0, 0.5, 0.68, 0.44, seed, d)
      b.lump(skin, 0, 1.96, 0.04, 0.38, 0.36, 0.34, seed + 1, d)
      for (const e of [-1, 1]) {
        b.lump(skin, e * 0.28, 2.26, 0, 0.13, 0.14, 0.08, seed)
        if (!far) {
          b.lump(skin, e * 0.34, 0.6, 0.34, 0.2, 0.2, 0.3, seed + e)
          b.tube(skin, e * 0.42, 1.42, 0.1, 0.13, e * 0.2, 1.06, 0.44, 0.12, 6)
        }
      }
      if (far) return
      b.lump(light, 0, 1.06, 0.2, 0.34, 0.5, 0.3, seed + 4, 1)
      b.lump(light, 0, 1.86, 0.32, 0.2, 0.15, 0.17, seed + 2)
      b.kind = KIND.plain
      b.box('#1d2333', 0, 1.92, 0.5, 0.13, 0.09, 0.06)
      for (const e of [-1, 1])
        b.box('#1d2333', e * 0.15, 2.04, 0.36, 0.07, 0.09, 0.05)
    },
    tall / 2.4,
  )
  b.kind = KIND.plain
}

/** Where the bears come from. One of them is not for sale. */
export function carver(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#b08150', 0, -0.2, 0.4, 16, 0.4, 5.6)
  b.box('#7a4a2c', 0, -2.2, 0.4, 15.4, 3.8, 5)
  ;[
    [-6.4, 0.6, 2.6],
    [-3.9, -0.6, 4],
    [-0.8, -1, 5.6],
    [2.4, 0, 3.4],
    [4.4, 1.4, 1.9],
  ].forEach(([x, z, tall], i) =>
    sub(b, x, 0, z, (hash(i * 3) - 0.5) * 0.5, () => carved(b, far, tall, i)),
  )
  if (far) return
  // Chips fly everywhere. He has not noticed the customer behind him.
  b.kind = KIND.sand
  for (let i = 0; i < 5; i++)
    b.lump('#efcb95', 5.6 + (i % 3) * 0.9, 0, 2 + (i % 2), 0.7, 0.24, 0.6, i)
  b.kind = KIND.plain
  folk(b, 6.4, 0, 1.2, -1.4, false, { top: '#c9402f', hat: GOLD, size: 1.35 })
  b.box('#ff8a3d', 5.5, 1.3, 1.3, 0.5, 0.36, 0.3)
  b.box('#c4ccd4', 4.9, 1.3, 1.3, 0.9, 0.18, 0.06)
}
