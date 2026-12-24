import type * as T from 'three'
import type { GpCrate } from '../../../../gp/types'
import { Bag, hash, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import { car } from '../../town'
import { person } from './festival'
import { CREAM, DUSK, GOLD, INK, PAPER, RED } from './palette'

// Machines that share the road with the karts. They look along -z.

const BLACK = '#2a2030'

/** A delivery robot: a warm box on six wheels, with a flag and a screen face. */
export function robot(far: boolean) {
  const n = far ? 8 : 18
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    lathe(
      b,
      (j) => (j < 2 ? '#e8ebf2' : '#ffffff'),
      0,
      0.42,
      0,
      [
        [0.86, 0],
        [0.98, 0.14],
        [0.98, 0.72],
        [0.9, 0.86],
        [0, 0.92],
      ],
      n,
    )
    // The lid, and what it promises.
    b.box(RED, 0, 1.2, 0, 1.96, 0.12, 0.06)
    b.box('#ff8a2e', 0, 1.36, 0.2, 0.9, 0.05, 0.9)
    b.kind = KIND.glass
    b.box('#10162e', 0, 0.86, -0.86, 1.1, 0.46, 0.3)
    b.kind = KIND.plain
    b.tube(BLACK, 0.7, 1.2, 0.6, 0.03, 0.8, 2.5, 0.66, 0.02, 5)
  }).name = 'body'
  joint(root, 0, 0.88, -1.03, (b) => {
    b.glow = 1
    for (const s of [-1, 1])
      ball(b, '#7ff0ff', s * 0.26, 0.04, 0, 0.1, 0.13, 10, 6)
    b.box('#7ff0ff', 0, -0.11, 0, 0.2, 0.05, 0.05)
    b.glow = 0
  }).name = 'eyes'
  joint(root, 0.8, 2.5, 0.66, (b) => {
    b.kind = KIND.fabric
    b.box('#ff7a2e', 0.34, -0.18, 0, 0.66, 0.4, 0.03)
    b.box(PAPER, 0.34, -0.18, 0, 0.3, 0.2, 0.05)
    b.kind = KIND.plain
  }).name = 'flag'
  for (const [i, z] of [-0.62, 0, 0.62].entries())
    for (const s of [-1, 1])
      joint(root, s * 0.94, 0.3, z, (b) => {
        b.kind = KIND.rubber
        hoop(b, BLACK, 0, 0, 0, 0.3, 0.16, 0.2, far ? 8 : 16)
        b.kind = KIND.plain
      }).name = `wheel${i}${s < 0 ? 'l' : 'r'}`
  return root
}

/** Two bamboo whisks on one spindle: the tea is stirred by machine. */
export function whisk(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 8 : 16
  joint(root, 0, 0, 0, (b) => {
    // The hub is a tea caddy.
    b.kind = KIND.gloss
    lathe(
      b,
      (j) => (j === 1 ? GOLD : '#7a1f16'),
      0,
      -0.3,
      0,
      [
        [0.8, 0],
        [0.86, 0.5],
        [0.86, 0.62],
        [0.8, 1.5],
        [0, 1.66],
      ],
      n,
    )
    b.kind = KIND.wood
    for (const s of [-1, 1]) {
      b.tube('#d9b26a', s * 0.7, 0.42, 0, 0.17, s * 2.2, 0.42, 0, 0.2, n, false)
      b.tube(BLACK, s * 2.1, 0.42, 0, 0.23, s * 2.24, 0.42, 0, 0.23, n, false)
      const tines = far ? 7 : 20
      for (let i = 0; i < tines; i++) {
        const a = (i / tines) * Math.PI * 2
        const [y, z] = [Math.cos(a), Math.sin(a)]
        pipe(
          b,
          '#eccb84',
          [
            [s * 2.2, 0.42 + y * 0.18, z * 0.18],
            [s * 2.9, 0.42 + y * 0.42, z * 0.42],
            [s * 3.6, 0.42 + y * 0.44, z * 0.44],
            [s * 3.98, 0.42 + y * 0.26, z * 0.26],
          ],
          far ? 0.07 : 0.045,
          far ? 3 : 5,
        )
      }
    }
    b.kind = KIND.plain
  }).name = 'arms'
  return root
}

const PAINT = ['#ffcf3f', '#4fb0d8', '#f2f0ea', '#e2563f', '#6fbf8a']
/** A car that is late, with its lamps on. */
export const traffic =
  (n = 0) =>
  (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    joint(root, 0, 0, 0, (b) => {
      const from = b.pos.length
      car(
        b,
        far,
        PAINT[n % PAINT.length],
        (['sedan', 'beetle', 'van', 'fifties', 'pickup'] as const)[n % 5],
      )
      b.rework(from, (v) => v.set(-v.x * 1.18, v.y * 1.18, -v.z * 1.18))
      b.glow = 1
      for (const s of [-1, 1])
        ball(b, '#fff6d8', s * 0.72, 0.86, -2.42, 0.22, 0.22, far ? 6 : 12, 6)
      b.glow = 0.8
      for (const s of [-1, 1])
        b.box('#ff3a2a', s * 0.8, 0.9, 2.5, 0.3, 0.16, 0.1)
      b.glow = 0
    })
    return root
  }

/** An orange and cream city bus. It stops for nobody. */
export function bus(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 8 : 16
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    b.bevel = 0.18
    b.box('#ff8a2e', 0, 1.05, 0, 2.6, 1.3, 7.4)
    b.box(CREAM, 0, 2.95, 0, 2.56, 0.5, 7.3)
    b.box('#e2472d', 0, 1.72, 0, 2.64, 0.12, 7.44)
    b.bevel = 0
    b.kind = KIND.glass
    b.box('#ffe2a0', 0, 2.24, 0, 2.5, 0.96, 7.24)
    b.kind = KIND.plain
    for (let i = 0; i < 7; i++)
      for (const s of [-1, 1])
        b.box('#ff8a2e', s * 1.26, 2.24, -3.5 + i * 1.166, 0.08, 0.98, 0.16)
    // Passengers who have seen it all.
    if (!far)
      for (let i = 0; i < 5; i++)
        person(
          b,
          (i % 2 ? 1 : -1) * 0.6,
          1.1,
          -2.4 + i * 1.2,
          i * 7,
          undefined,
          0,
        )
    b.kind = KIND.rubber
    for (const z of [-2.3, 2.3])
      for (const s of [-1, 1])
        b.tube(BLACK, s * 1.02, 0.5, z, 0.5, s * 1.34, 0.5, z, 0.5, n)
    b.kind = KIND.plain
    b.glow = 1
    for (const s of [-1, 1]) {
      ball(b, '#fff6d8', s * 0.9, 0.95, -3.7, 0.24, 0.24, n, 6)
      b.box('#ff3a2a', s * 0.95, 1, 3.72, 0.4, 0.2, 0.08)
    }
    b.box('#ffcf4a', 0, 2.98, -3.68, 1.9, 0.34, 0.06)
    b.box('#ffcf4a', 0, 2.98, 3.68, 1.9, 0.34, 0.06)
    b.glow = 0
  })
  return root
}

/** A spark that eats its way along a cable. */
export function fuse(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 5 : 9
  joint(root, 0, 0.6, 0, (b) => {
    b.glow = 1
    b.shade = 2.4
    ball(b, '#fff6d0', 0, 0, 0, 0.42, 0.42, 12, 8)
    for (let i = 0; i < n * 3; i++) {
      const y = 1 - (2 * (i + 0.5)) / (n * 3)
      const w = Math.sqrt(1 - y * y)
      const a = i * 2.39996
      const r = 0.9 + hash(i) * 0.7
      const [x, z] = [Math.cos(a) * w, Math.sin(a) * w]
      b.tube(
        i % 2 ? '#ffcf4a' : '#ff7a2e',
        x * 0.3,
        y * 0.3,
        z * 0.3,
        0.1,
        x * r,
        y * r,
        z * r,
        0.01,
        4,
      )
    }
    b.shade = 1
    b.glow = 0
  }).name = 'star'
  return root
}

/** One leaf of a paper door: a wooden frame, paper, and part of a picture. */
export function shoji(c: GpCrate): Bag | undefined {
  if (!c.look?.startsWith('door')) return undefined
  const b = new Bag()
  const r = c.r ?? 1.6
  const h = c.tall ?? 5
  const wide = r * 2.04
  b.glow = 0.22
  b.box('#fff3d2', 0, h / 2, 0, wide - 0.1, h, 0.07)
  b.glow = 0.14
  const door = c.look.slice(4)
  if (door === '548') {
    // The rising sun, once on every leaf.
    const disc = (color: string, y: number, k: number, d: number) =>
      plate(
        b,
        color,
        Array.from({ length: 28 }, (_, i) => {
          const a = (i / 28) * Math.PI * 2
          return [Math.cos(a) * k, y + Math.sin(a) * k] as const
        }),
        -d,
        d,
      )
    disc('#ff5a3c', 3.3, 1.05, 0.05)
    for (const [y, k] of [
      [1.1, 0.5],
      [1.5, 0.36],
    ])
      for (const s of [-1, 1])
        b.box(GOLD, s * 0.5, y, 0, 1.3 * k * 2, 0.12, 0.12)
  } else if (door === '572') {
    // A cat looks over a wall.
    for (const s of [-1, 1]) {
      plate(
        b,
        '#2f2a3c',
        [
          [s * 0.9, 3.5],
          [s * 0.95, 4.3],
          [s * 0.3, 3.8],
        ],
        -0.05,
        0.05,
      )
      ball(b, '#ffd24a', s * 0.42, 3.05, 0, 0.26, 0.3, 14, 8)
    }
    plate(
      b,
      '#2f2a3c',
      Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2
        return [Math.cos(a) * 1.05, 2.9 + Math.sin(a) * 0.95] as const
      }),
      -0.045,
      0.045,
    )
    b.box('#e2472d', 0, 1.2, 0, wide - 0.2, 1.4, 0.1)
  } else {
    // Waves, and more waves.
    for (let row = 0; row < 3; row++)
      for (const [k, color] of [
        [0.8, '#26386a'],
        [0.56, '#fff3dc'],
        [0.34, '#3f8fc0'],
      ] as const)
        plate(
          b,
          color,
          Array.from({ length: 15 }, (_, i) => {
            const a = (i / 14) * Math.PI
            return [
              (row % 2 ? 0.8 : -0.8) * 0 + Math.cos(a) * k * 1.7,
              0.5 + row * 0.9 + Math.sin(a) * k,
            ] as const
          }),
          -0.05 - (0.8 - k) * 0.05 - (2 - row) * 0.02,
          0.05 + (0.8 - k) * 0.05 + (2 - row) * 0.02,
        )
  }
  b.glow = 0
  b.kind = KIND.wood
  for (const x of [-1, 1])
    b.box('#4a3226', x * (wide / 2 - 0.08), h / 2, 0, 0.16, h, 0.2)
  for (const y of [0.1, h - 0.1]) b.box('#4a3226', 0, y, 0, wide, 0.2, 0.2)
  for (const x of [-0.33, 0.33])
    b.box('#5b4336', x * wide * 0.5, h / 2, 0, 0.06, h, 0.13)
  for (let y = 1; y < h - 0.4; y += 1)
    b.box('#5b4336', 0, y, 0, wide - 0.2, 0.06, 0.13)
  b.kind = KIND.plain
  return b
}

/** Slats of the maki belt, with a roll of rice painted on some. */
export const BELT = 13
export function belt(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < BELT; i++)
    joint(root, 0, 0, 0, (b) => {
      b.kind = KIND.gloss
      b.box(i % 2 ? '#33304a' : '#3d3a58', 0, 0.03, 0, 4.9, 0.05, 3.7)
      b.kind = KIND.plain
      if (i % 2) {
        // An arrow of light.
        b.glow = 0.9
        for (const s of [-1, 1])
          b.box('#ffb52e', s * 0.62, 0.07, 0, 1.7, 0.04, 0.42, { y: s * -0.6 })
        b.glow = 0
        return
      }
      for (const x of [-1.3, 1.3]) {
        const n = far ? 8 : 22
        b.tube('#1f3a35', x, 0.05, 0, 0.98, x, 0.09, 0, 0.98, n)
        b.tube(PAPER, x, 0.09, 0, 0.84, x, 0.11, 0, 0.84, n)
        b.tube(
          ['#ff8a4f', '#ffd23f', '#6fbf5a'][(i / 2) % 3],
          x,
          0.11,
          0,
          0.36,
          x,
          0.13,
          0,
          0.36,
          n,
        )
      }
    }).name = `slat${i}`
  return root
}

/** Somebody who paints a bridge. He did not expect visitors. */
export function painter(b: Bag, far: boolean, n: number) {
  person(b, 0, 0, 0, n, '#f4f0e6', 1)
  b.kind = KIND.gloss
  b.tube('#e2542f', 0.6, 0, 0.2, 0.17, 0.6, 0.36, 0.2, 0.2, far ? 6 : 14)
  b.kind = KIND.plain
  b.box(DUSK, 0.6, 0.37, 0.2, 0.3, 0.02, 0.3)
  void INK
}

export type Maker = (far: boolean) => T.Group
