// Garden giants full of air, as the whole street has them in December.
import { type Bag, KIND } from '../../mesh'
import { ball, lathe, pipe } from '../../shapes'
import { CREAM, GOLD, INK, RED } from './palette'

const { sin, cos } = Math

/** Something full of air, tied down with string. Its front is +z. */
export function snowman(b: Bag, far: boolean) {
  const n = far ? 12 : 34
  b.kind = KIND.rubber
  b.sway = 0.05
  ball(b, '#fbfdff', 0, 1.7, 0, 2, 1.8, n, n >> 1)
  ball(b, '#f4f8fd', 0, 4.4, 0, 1.55, 1.45, n, n >> 1)
  ball(b, '#fbfdff', 0, 6.7, 0, 1.2, 1.15, n, n >> 1)
  // A scarf, with ends that flap.
  lathe(
    b,
    RED,
    0,
    5.35,
    0,
    [
      [0.9, 0],
      [1.32, 0.16],
      [1.34, 0.42],
      [0.95, 0.6],
    ],
    n,
  )
  b.box(RED, 0.8, 4.6, 1.3, 0.6, 1.7, 0.22, { z: 0.16, x: -0.14 })
  b.tube('#ff8a2e', 0, 6.7, 1.05, 0.26, 0.1, 6.6, 2.4, 0.02, far ? 6 : 16)
  b.kind = KIND.gloss
  for (const s of [-1, 1]) ball(b, INK, s * 0.42, 7.05, 0.98, 0.16, 0.19, 12, 8)
  for (let k = 0; k < 6; k++) {
    const a = -0.9 + (k / 5) * 1.8
    ball(b, INK, sin(a) * 0.6, 6.42 - cos(a) * 0.18, 1.08, 0.08, 0.08, 8, 5)
  }
  for (const y of [3.7, 4.5]) ball(b, INK, 0, y, 1.5, 0.17, 0.17, 10, 6)
  b.kind = KIND.rubber
  for (const s of [-1, 1]) {
    b.tube(
      '#eaf1fa',
      s * 1.3,
      4.8,
      0,
      0.42,
      s * 2.7,
      5.9 + s * 0.4,
      0.3,
      0.34,
      far ? 7 : 16,
    )
    ball(b, '#3aa35c', s * 2.8, 6 + s * 0.4, 0.32, 0.5, 0.5, far ? 7 : 16, 9)
  }
  // The hat, which leaks.
  b.tube(INK, 0, 7.55, 0, 1.6, 0.04, 7.7, 0, 1.6, n)
  b.tube(INK, 0.04, 7.7, 0, 1.02, 0.3, 9.1, -0.1, 1.12, n)
  b.tube(RED, 0.05, 7.72, 0, 1.06, 0.1, 8.05, 0, 1.07, n, false)
  b.sway = 0
  b.kind = KIND.plain
  if (far) return
  for (const [x, z] of [
    [-3.4, 1.6],
    [3.4, 1.6],
    [0, -3.6],
  ])
    b.tube('#dfe5ea', x, 0, z, 0.03, x * 0.4, 4.4, z * 0.4, 0.03, 4)
}

export function penguin(b: Bag, far: boolean, scarf: string) {
  const n = far ? 12 : 32
  b.kind = KIND.rubber
  b.sway = 0.05
  ball(b, '#26304a', 0, 2.1, 0, 1.55, 2, n, n >> 1)
  ball(b, '#ffffff', 0, 1.95, 0.42, 1.24, 1.68, n, n >> 1)
  ball(b, '#26304a', 0, 4.4, 0, 1.12, 1.05, n, n >> 1)
  for (const s of [-1, 1]) {
    ball(b, '#ffffff', s * 0.38, 4.35, 0.6, 0.52, 0.6, n, n >> 1)
    ball(b, '#ff9a2e', s * 0.7, 0.2, 0.9, 0.62, 0.24, far ? 7 : 18, 8)
    b.tube(
      '#26304a',
      s * 1.3,
      3,
      0,
      0.42,
      s * 2.2,
      1.7,
      0.2,
      0.14,
      far ? 6 : 14,
    )
  }
  b.tube('#ff9a2e', 0, 4.2, 0.9, 0.3, 0, 4.08, 1.75, 0.04, far ? 6 : 14)
  b.kind = KIND.gloss
  for (const s of [-1, 1]) ball(b, INK, s * 0.36, 4.55, 1.1, 0.14, 0.17, 12, 8)
  b.kind = KIND.rubber
  lathe(
    b,
    scarf,
    0,
    3.35,
    0,
    [
      [0.8, 0],
      [1.24, 0.14],
      [1.24, 0.38],
      [0.86, 0.5],
    ],
    n,
  )
  // A hat for the season.
  b.tube(RED, 0, 5.1, 0, 0.95, 0.35, 6.1, -0.1, 0.42, n)
  b.tube(RED, 0.35, 6.1, -0.1, 0.42, 1, 6.2, -0.1, 0.12, n)
  lathe(
    b,
    '#ffffff',
    0,
    4.95,
    0,
    [
      [0.8, 0],
      [1.12, 0.12],
      [1.12, 0.34],
      [0.8, 0.44],
    ],
    n,
  )
  ball(b, '#ffffff', 1.12, 6.15, -0.1, 0.27, 0.27, 12, 8)
  b.sway = 0
  b.kind = KIND.plain
}

/** A tyrannosaur of rubber, with a hat that somebody made him wear. */
export function rex(b: Bag, far: boolean) {
  const n = far ? 12 : 30
  const [skin, belly] = ['#5cb85a', '#e8f0a8']
  b.kind = KIND.rubber
  b.sway = 0.05
  ball(b, skin, 0, 3.1, 0, 1.5, 1.9, n, n >> 1)
  ball(b, belly, 0, 2.9, 0.5, 1.16, 1.6, n, n >> 1)
  // The tail, down to a point.
  pipe(
    b,
    skin,
    [
      [0, 2.3, -0.8],
      [0, 1.4, -2.2],
      [0.3, 0.9, -3.4],
      [0.9, 1, -4.4],
    ],
    (u) => 1.1 * (1 - u) + 0.1,
    far ? 8 : 20,
  )
  for (const s of [-1, 1]) {
    ball(b, skin, s * 0.9, 1.5, 0.1, 0.8, 1.05, n, n >> 1)
    ball(b, skin, s * 0.95, 0.3, 0.6, 0.55, 0.32, n, n >> 1)
    // Arms that will never reach the presents.
    b.tube(
      skin,
      s * 1.1,
      3.6,
      0.8,
      0.24,
      s * 0.95,
      3.2,
      1.7,
      0.15,
      far ? 6 : 14,
    )
    for (let k = 0; k < (far ? 0 : 3); k++)
      b.cone(CREAM, s * (0.6 + k * 0.32), 0.12, 1.1, 0.12, 0.3, 8)
  }
  ball(b, skin, 0, 5.3, 0.5, 1.25, 1.1, n, n >> 1)
  ball(b, skin, 0, 5.1, 1.5, 0.95, 0.62, n, n >> 1)
  ball(b, belly, 0, 4.72, 1.4, 0.86, 0.36, n, n >> 1)
  b.kind = KIND.gloss
  if (!far)
    for (let k = 0; k < 9; k++) {
      const a = -1.1 + (k / 8) * 2.2
      b.cone('#ffffff', sin(a) * 0.86, 4.72, 1.5 + cos(a) * 0.72, 0.11, 0.26, 6)
    }
  for (const s of [-1, 1]) {
    ball(b, '#ffffff', s * 0.62, 5.9, 1.1, 0.34, undefined, n >> 1, 8)
    ball(b, INK, s * 0.66, 5.92, 1.36, 0.17, undefined, 12, 8)
  }
  b.kind = KIND.rubber
  // Plates down his back, and the hat.
  for (let k = 0; k < (far ? 3 : 7); k++)
    b.cone(
      GOLD,
      0,
      4.9 - k * 0.52,
      -0.5 - k * 0.36 - (k > 4 ? 0.3 : 0),
      0.3,
      0.62,
      far ? 5 : 10,
    )
  b.tube('#ffffff', 0, 6.2, 0.2, 0.86, 0, 6.48, 0.16, 0.82, n)
  b.tube(RED, 0, 6.45, 0.16, 0.74, 0.3, 7.5, -0.1, 0.3, n)
  b.tube(RED, 0.3, 7.5, -0.1, 0.3, 0.9, 7.4, -0.1, 0.1, n)
  ball(b, '#ffffff', 1, 7.36, -0.1, 0.24, undefined, 12, 8)
  b.sway = 0
  b.kind = KIND.plain
  if (far) return
  for (const [x, z] of [
    [-3, 1.6],
    [3, 1.6],
  ])
    b.tube('#dfe5ea', x, 0, z, 0.03, x * 0.3, 4.2, z * 0.3, 0.03, 4)
}
