import * as T from 'three'
import type { Bag } from '../../mesh'
import { hash } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe, pipe, plate } from '../../shapes'
import { lantern, origami } from './draw'
import { person } from './festival'
import { CREAM, DEEP, DUSK, GOLD, INK, PAPER, PATINA, RED } from './palette'

// Models that move. They look along -z, and +x is their right.

const BLACK = '#2a2030'

/** Round eyes and a smile on a flat side. `side` is the way along x. */
function face(
  b: Bag,
  side: number,
  x: number,
  y: number,
  z: number,
  k = 1,
  lips = BLACK,
) {
  for (const s of [-1, 1]) {
    b.box(BLACK, side * x, y, z + s * 0.42 * k, 0.08, 0.34 * k, 0.24 * k)
    b.box(
      PAPER,
      side * (x + 0.03),
      y + 0.09 * k,
      z + s * 0.4 * k,
      0.06,
      0.11 * k,
      0.1 * k,
    )
    b.box('#ff8fa8', side * x, y - 0.24 * k, z + s * 0.7 * k, 0.07, 0.14, 0.26)
    b.box(lips, side * x, y - 0.24 * k, z + s * 0.12 * k, 0.07, 0.08, 0.2 * k, {
      x: s * -0.5,
    })
  }
}

/** Salmon, egg and tuna. Each piece is as big as a sofa. */
export function sushi(far: boolean) {
  const root = joint(null, 0, 0, 0, (b) => {
    // Its plate has wheels: this is a very fast kitchen.
    b.box('#5b3226', 0, 0.2, 0, 2.3, 0.16, 3.5)
    for (const z of [-1.3, 1.3]) b.box('#5b3226', 0, 0.08, z, 2, 0.16, 0.3)
    b.box(GOLD, 0, 0.29, 0, 2.34, 0.05, 3.54)
  })
  const tops = [
    ['#ff8a4f', '#ffd0a8', '#ff7a3c'],
    ['#ffd23f', '#ffe27a', '#f6bd1c'],
    ['#e8455a', '#ff8d98', '#d6334a'],
  ]
  tops.forEach(([main, stripe, edge], i) => {
    const one = joint(root, 0, 0.3, 0)
    one.name = `kind${i}`
    joint(one, 0, 0, 0, (b) => {
      const n = far ? 6 : 10
      // Rice, then the fish that hangs over it.
      b.tube(PAPER, 0, 0.5, 0, 0.72, 0, 0.5, 1.35, 0.72, n)
      b.tube(PAPER, 0, 0.5, 0, 0.72, 0, 0.5, -1.35, 0.72, n)
      if (!far)
        for (let k = 0; k < 12; k++)
          b.box(
            '#ffffff',
            (hash(k + i) - 0.5) * 1.3,
            0.3 + hash(k * 3) * 0.5,
            -1.5 + hash(k * 7) * 3,
            0.16,
            0.1,
            0.26,
            { y: k },
          )
      b.box(main, 0, 1.18, 0, 1.7, 0.42, 3.2)
      for (const s of [-1, 1])
        b.box(edge, s * 0.82, 0.92, 0, 0.36, 0.5, 3.1, { z: s * -0.35 })
      if (i === 1) {
        b.box('#1f3a35', 0, 0.82, 0, 2.06, 1.3, 0.62)
      } else
        for (let k = 0; k < (far ? 2 : 5); k++)
          b.box(stripe, 0, 1.4, -1.2 + k * (far ? 2 : 0.6), 1.6, 0.05, 0.16, {
            y: 0.35,
          })
      if (!far)
        for (const s of [-1, 1])
          if (i === 1) face(b, s, 1.05, 0.72, 0, 1.35, '#ff8fa8')
          else face(b, s, 1.04, 0.72, 0)
    })
  })
  return root
}

/** The great cat's arm: a paw, and a sleeve that reaches to the shoulder. */
export function paw(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 8 : 14
  joint(root, 0, 0, 0, (b) => {
    ball(b, '#fffaf2', 0, 1.7, 0, 2, 1.7, n, far ? 5 : 8)
    ball(b, '#ff8fa8', 0, 0.32, 0.1, 1, 0.42, n, 4)
    for (const [x, z] of [
      [-1.1, -0.9],
      [-0.4, -1.5],
      [0.4, -1.5],
      [1.1, -0.9],
    ]) {
      ball(b, '#fffaf2', x, 1.1, z, 0.72, 0.8, far ? 5 : 9, 5)
      ball(b, '#ff8fa8', x * 1.05, 0.44, z * 1.05, 0.36, 0.28, far ? 5 : 8, 4)
    }
  }).name = 'pad'
  joint(root, 0, 1.8, 0, (b) => {
    b.tube('#fffaf2', 0, 0, 0, 1.45, 0, 0, 1, 1.15, n, false)
  }).name = 'arm'
  joint(root, 0, 1.8, 0, (b) => {
    lathe(
      b,
      (j) => (j === 1 ? GOLD : RED),
      0,
      -0.45,
      0,
      [
        [1.5, 0],
        [1.62, 0.3],
        [1.62, 0.6],
        [1.5, 0.9],
      ],
      n,
    )
  }).name = 'cuff'
  return root
}

/** A cable car with people on the running boards. */
export function cableCar(far: boolean) {
  const root = joint(null, 0, 0, 0, (b) => {
    const n = far ? 6 : 10
    b.box(DUSK, 0, 0.5, 0, 2.2, 0.5, 7.4)
    b.box('#8a1f2c', 0, 0.86, 0, 2.7, 0.3, 8)
    for (const z of [-2.6, -1.6, 1.6, 2.6])
      for (const x of [-1, 1])
        b.tube(BLACK, x - 0.1, 0.42, z, 0.42, x + 0.1, 0.42, z, 0.42, n)
    // The closed half behind, the open half in front.
    b.box('#a5263a', 0, 1.42, 1.9, 2.5, 0.9, 4)
    b.box(CREAM, 0, 1.92, 1.9, 2.56, 0.14, 4.04)
    b.box(INK, 0, 1.42, 1.9, 2.54, 0.36, 4.02)
    b.box(GOLD, 0, 1.62, 1.9, 2.56, 0.05, 4.04)
    b.box(GOLD, 0, 1.22, 1.9, 2.56, 0.05, 4.04)
    for (const x of [-1.2, 1.2]) {
      b.box('#b97c44', x * 0.5, 1.4, -1.9, 0.9, 0.16, 3.4)
      b.box('#b97c44', x * 0.18, 1.84, -1.9, 0.12, 0.8, 3.4)
      for (const z of far ? [-3.7, 3.7] : [-3.7, -2.4, -1.1, 0, 1.3, 2.6, 3.8])
        b.box(z < 0 ? GOLD : '#a5263a', x, 2.3, z, 0.12, 2.4, 0.14)
    }
    b.glow = 0.55
    b.box('#ffe2a0', 0, 2.5, 1.9, 2.34, 1, 3.8)
    b.glow = 0
    b.box('#a5263a', 0, 1.6, -3.9, 2.4, 1.2, 0.14)
    // A roof with a raised clerestory.
    b.box('#8a1f2c', 0, 3.5, 0, 3, 0.18, 8.4)
    b.box(CREAM, 0, 3.38, 0, 2.9, 0.12, 8.3)
    b.box('#a5263a', 0, 3.72, 0.4, 1.5, 0.34, 6)
    b.glow = 0.5
    for (const x of [-0.77, 0.77])
      b.box('#ffe2a0', x, 3.72, 0.4, 0.04, 0.2, 5.6)
    b.glow = 0
    b.box('#8a1f2c', 0, 3.94, 0.4, 1.7, 0.12, 6.3)
    b.glow = 1
    b.tube('#fff3c0', 0, 1.7, -3.95, 0.36, 0, 1.7, -4.16, 0.36, n)
    b.glow = 0
    if (far) return
    b.tube(GOLD, 0, 1.7, -3.9, 0.46, 0, 1.7, -4.06, 0.46, 12)
    // The gripman and his lever.
    person(b, 0, 1, -1.2, 3, INK)
    b.tube(BLACK, 0.3, 1, -1.9, 0.06, 0.3, 2.3, -1.6, 0.06, 5)
  })
  joint(root, 0, 4, -2.9, (b) => {
    b.cone(GOLD, 0, 0, 0, 0.36, 0.5, 9, 0, 0.85)
    b.box(BLACK, 0, -0.02, 0, 0.1, 0.2, 0.1)
  }).name = 'bell'
  for (const s of [-1, 1])
    joint(root, s * 1.35, 0.95, -1.6, (b) => {
      for (let i = 0; i < (far ? 1 : 3); i++)
        person(b, 0, 0, i * 1.4 - 1.2, i * 3 + s, undefined, 1)
    }).name = s < 0 ? 'left' : 'right'
  return root
}

/** The great white rice cake, with an orange that never falls off. */
export function riceCake(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 9 : 16
  joint(root, 0, 0, 0, (b) => {
    ball(b, '#fffaf2', 0, 0, 0, 2.15, 1.95, n, far ? 6 : 10)
    // The same face on both sides, so that somebody always sees it coming.
    for (const s of [-1, 1]) {
      for (const x of [-1, 1]) {
        ball(b, BLACK, x * 0.62, 0.35, s * 1.92, 0.24, 0.32, 7, 4)
        b.box(PAPER, x * 0.56, 0.47, s * 2.13, 0.14, 0.14, 0.06)
        ball(b, '#ff9fb0', x * 1.12, -0.16, s * 1.7, 0.3, 0.2, 7, 4)
      }
      for (const x of [-1, 1])
        b.box(BLACK, x * 0.15, -0.1, s * 2.12, 0.34, 0.09, 0.1, {
          z: x * 0.45,
        })
    }
  }).name = 'ball'
  joint(root, 0, 0, 0, (b) => {
    ball(b, '#ff9a2e', 0, 0.6, 0, 0.85, 0.7, far ? 7 : 12, far ? 4 : 7)
    b.box('#4c8a3a', 0, 1.36, 0, 0.14, 0.24, 0.14)
    plate(
      b,
      '#5fae52',
      [
        [0, 1.36],
        [0.5, 1.62],
        [1.1, 1.5],
        [0.5, 1.3],
      ],
      -0.05,
      0.05,
    )
  }).name = 'orange'
  return root
}

/** A round doll with one eye painted: it still has a wish to grant. */
export function daruma(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 8 : 14
  joint(root, 0, 0, 0, (b) => {
    ball(b, RED, 0, 0, 0, 1.2, 1.2, n, far ? 6 : 9)
    ball(b, '#ffe2c4', 0, 0.28, -0.52, 0.82, 0.62, n, 5)
    for (const s of [-1, 1]) {
      ball(b, PAPER, s * 0.32, 0.36, -1.22, 0.22, 0.22, 8, 5)
      if (s > 0) ball(b, BLACK, s * 0.32, 0.36, -1.38, 0.12, 0.12, 6, 4)
      b.box(BLACK, s * 0.36, 0.7, -1.14, 0.46, 0.14, 0.2, { z: -s * 0.35 })
      b.box(GOLD, s * 0.66, -0.52, -0.84, 0.3, 0.5, 0.14, {
        y: -s * 0.6,
        z: s * 0.3,
      })
    }
    b.box(BLACK, 0, 0.02, -1.3, 0.4, 0.09, 0.1)
    b.box(GOLD, 0, -0.55, -1.06, 0.22, 0.6, 0.16)
  }).name = 'ball'
  return root
}

/** Birds in a gang. Each has two wings that beat. */
function flock(
  far: boolean,
  spots: readonly (readonly [number, number, number])[],
  body: (b: Bag, i: number) => void,
  wing: (b: Bag, s: number) => void,
) {
  const root = joint(null, 0, 0, 0)
  spots.forEach(([x, y, z], i) => {
    const one = joint(root, x, y, z, (b) => body(b, i))
    for (const s of [-1, 1])
      joint(one, s * 0.3, 0.18, 0, (b) => wing(b, s)).name =
        s < 0 ? 'wingL' : 'wingR'
  })
  void far
  return root
}

const GANG = [
  [0, 0, -1.6],
  [-1.7, 0.5, 0],
  [1.7, 0.3, 0.2],
  [-0.8, -0.3, 1.8],
  [1.3, 0.8, 2.2],
] as const

/** Grumpy pigeons. The one in front stole a sushi. */
export const pigeons = (far: boolean) =>
  flock(
    far,
    GANG,
    (b, i) => {
      const n = far ? 5 : 8
      pipe(
        b,
        '#8d97ad',
        [
          [0, 0, 0.75],
          [0, 0.02, 0.2],
          [0, 0.1, -0.4],
          [0, 0.34, -0.72],
        ],
        (u) => 0.16 + Math.sin(u * 2.6) * 0.3,
        n,
      )
      b.box('#59637d', 0, 0, 1.05, 0.6, 0.08, 0.6)
      ball(b, '#4f8f86', 0, 0.52, -0.82, 0.3, 0.3, n, 5)
      b.cone('#ffb52e', 0, 0.46, -1.02, 0.12, 0.05, 4)
      b.box('#ffb52e', 0, 0.48, -1.16, 0.13, 0.11, 0.26)
      if (far) return
      for (const s of [-1, 1]) {
        b.box(PAPER, s * 0.2, 0.62, -1.02, 0.15, 0.17, 0.12)
        b.box(BLACK, s * 0.19, 0.6, -1.08, 0.08, 0.1, 0.06)
        b.box(BLACK, s * 0.19, 0.74, -1.04, 0.26, 0.07, 0.14, { z: s * 0.45 })
      }
      if (i === 0) {
        b.box(PAPER, 0, 0.42, -1.44, 0.7, 0.24, 0.36)
        b.box('#ff8a4f', 0, 0.58, -1.44, 0.8, 0.14, 0.4)
      }
      if (i === 2) b.box(RED, 0, 0.7, -0.82, 0.62, 0.12, 0.56)
    },
    (b, s) => {
      b.box('#8d97ad', s * 0.62, 0, -0.05, 1.24, 0.09, 0.72)
      b.box('#59637d', s * 0.8, 0.01, 0.34, 1.4, 0.07, 0.36, { y: -s * 0.14 })
    },
  )

/** Gulls that think that the bridge is theirs. */
export const gulls = (far: boolean) =>
  flock(
    far,
    GANG.map(([x, y, z]) => [x * 1.7, y * 1.6, z * 1.5] as const),
    (b) => {
      const n = far ? 5 : 8
      pipe(
        b,
        PAPER,
        [
          [0, 0, 1],
          [0, 0, 0.2],
          [0, 0.08, -0.6],
          [0, 0.2, -1],
        ],
        (u) => 0.12 + Math.sin(u * 2.7) * 0.3,
        n,
      )
      b.box('#ff9a2e', 0, 0.16, -1.3, 0.12, 0.12, 0.4)
      if (!far)
        for (const s of [-1, 1])
          b.box(BLACK, s * 0.16, 0.3, -1.02, 0.06, 0.09, 0.09)
    },
    (b, s) => {
      b.box('#b9c4d4', s * 0.9, 0, 0, 1.8, 0.09, 0.62, { y: s * 0.1 })
      b.box(BLACK, s * 1.95, 0, 0.14, 0.5, 0.08, 0.4, { y: s * 0.35 })
    },
  )

/** A carp as big as a bus. */
export function koi(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 7 : 14
  const patch = '#ff7a2e'
  joint(root, 0, 0, 0, (b) => {
    pipe(
      b,
      '#fff6ea',
      [
        [0, -0.05, -4.1],
        [0, 0, -3.6],
        [0, 0.05, -2.4],
        [0, 0.05, -1],
        [0, 0, 0.4],
        [0, 0, 1.4],
      ],
      (u) => [0.02, 0.9, 1.4, 1.5, 1.25, 0.9][Math.round(u * 5)],
      n,
    )
    ball(b, patch, 0, 0.62, -2.5, 1.08, 0.86, n, 5)
    ball(b, patch, 0.35, 0.55, -0.2, 1.05, 0.96, n, 5)
    ball(b, '#33304a', -0.75, 0.55, -1.1, 0.5, 0.66, 7, 4)
    // The fin along its back.
    const from = b.pos.length
    plate(
      b,
      patch,
      [
        [-1.4, 1.3],
        [-0.8, 2.3],
        [0.9, 1.75],
        [1.5, 1],
      ],
      -0.06,
      0.06,
    )
    b.rework(from, (v) => v.set(-v.z, v.y, v.x))
    for (const s of [-1, 1]) {
      ball(b, PAPER, s * 0.86, 0.5, -3.05, 0.34, 0.36, 8, 5)
      ball(b, BLACK, s * 1.02, 0.52, -3.16, 0.24, 0.26, 8, 5)
      b.box(PAPER, s * 1.22, 0.62, -3.24, 0.05, 0.12, 0.12)
      if (far) continue
      b.tube('#ffb27a', s * 0.3, -0.3, -4, 0.06, s * 0.8, -0.6, -4.5, 0.03, 4)
    }
    b.box('#ff9fb0', 0, -0.2, -3.95, 0.6, 0.2, 0.3)
  })
  for (const s of [-1, 1])
    joint(root, s * 1.2, -0.5, -1.9, (b) =>
      b.box('#ffd0a0', s * 0.75, 0, 0.3, 1.6, 0.1, 1, { y: -s * 0.5 }),
    ).name = s < 0 ? 'finL' : 'finR'
  const mid = joint(root, 0, 0, 1.4, (b) => {
    pipe(
      b,
      '#fff6ea',
      [
        [0, 0, -0.1],
        [0, 0, 1],
        [0, 0, 2],
      ],
      (u) => 0.92 - u * 0.52,
      n,
    )
    ball(b, patch, 0, 0.3, 0.9, 0.68, 0.6, n, 4)
  })
  mid.name = 'mid'
  joint(mid, 0, 0, 1.9, (b) => {
    for (const s of [-1, 1])
      b.box(s > 0 ? patch : '#ffb27a', 0, s * 0.62, 0.85, 0.12, 1.5, 1.7, {
        x: -s * 0.55,
      })
  }).name = 'tail'
  return root
}

/** A slice of fish cake with a pink swirl, on its way to somebody's soup. */
export function fishCake(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 12 : 28
    const from = b.pos.length
    plate(
      b,
      '#fffaf2',
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        const r = 1.5 + (i % 2 ? -0.09 : 0.1)
        return [Math.cos(a) * r, Math.sin(a) * r] as const
      }),
      -0.5,
      0.5,
      '#ffd9e2',
    )
    for (const s of [-1, 1])
      pipe(
        b,
        '#ff5f92',
        Array.from({ length: far ? 9 : 20 }, (_, i) => {
          const u = i / (far ? 8 : 19)
          const a = u * 10.5
          return [
            Math.cos(a) * (0.12 + u * 0.95),
            Math.sin(a) * (0.12 + u * 0.95),
            s * 0.5,
          ] as const
        }),
        0.13,
        4,
      )
    b.rework(from, (v) => v.set(v.z, v.y, -v.x))
  }).name = 'disc'
  return root
}

/** A golden shrine on the shoulders of eight friends. */
export function shrine(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    for (const x of [-0.8, 0.8]) {
      b.box('#5b3226', x, 1.62, 0, 0.24, 0.26, 5.4)
      for (const z of [-2.7, 2.7]) b.box(GOLD, x, 1.62, z, 0.3, 0.32, 0.3)
    }
    b.box(BLACK, 0, 1.86, 0, 2, 0.26, 2)
    b.box(GOLD, 0, 2.02, 0, 2.1, 0.08, 2.1)
    for (const x of [-0.72, 0.72])
      for (const z of [-0.72, 0.72]) {
        b.box(RED, x, 2.6, z, 0.16, 1.1, 0.16)
        if (!far) lantern(b, true, x * 1.8, 2.9, z * 1.8, 0.22)
      }
    b.glow = 0.7
    b.box('#ffd56a', 0, 2.58, 0, 1.1, 0.96, 1.1)
    b.glow = 0
    // The roof curls up at its corners.
    lathe(
      b,
      (j) => (j === 0 ? GOLD : BLACK),
      0,
      3.1,
      0,
      [
        [1.9, 0.14],
        [1.86, 0.3],
        [1.1, 0.5],
        [0.5, 0.95],
        [0.24, 1.3],
      ],
      4,
      Math.PI / 4,
    )
    ball(b, GOLD, 0, 4.5, 0, 0.26, 0.26, 7, 5)
    // The phoenix on top.
    b.box(GOLD, 0, 4.98, 0, 0.26, 0.4, 0.6)
    b.box(GOLD, 0, 5.3, -0.34, 0.16, 0.36, 0.16)
    for (const s of [-1, 1])
      b.box(GOLD, s * 0.5, 5.2, 0.05, 0.9, 0.08, 0.5, { z: s * 0.6 })
    b.box(GOLD, 0, 5.3, 0.5, 0.36, 0.08, 0.9, { x: 0.8 })
  }).name = 'house'
  for (const s of [-1, 1])
    joint(root, s * 1.15, 0, 0, (b) => {
      for (const z of far ? [-1.9, 1.9] : [-2.2, -1.1, 1.1, 2.2])
        person(b, 0, 0, z, z + s * 3, z > 0 ? RED : INK, s * z > 0 ? 1 : 0)
    }).name = s < 0 ? 'left' : 'right'
  return root
}

/** A drum that lies on its back: drive onto it and fly. */
export function bounceDrum(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 10 : 18
  joint(root, 0, 0, 0, (b) => {
    lathe(
      b,
      (j) => (j === 1 ? GOLD : '#a33322'),
      0,
      0,
      0,
      [
        [1.9, 0],
        [2.15, 0.18],
        [2.15, 0.3],
        [2, 0.44],
      ],
      n,
    )
    lathe(
      b,
      '#fff0d0',
      0,
      0.44,
      0,
      [
        [2, 0],
        [0, 0.05],
      ],
      n,
    )
    b.glow = 0.5
    // Arrows on the skin say which way it throws you.
    for (const z of [-0.6, 0.5])
      for (const s of [-1, 1])
        b.box('#ff5a2e', s * 0.42, 0.5, z, 1.15, 0.06, 0.36, { y: s * 0.65 })
    b.glow = 0
    if (!far)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        b.box(
          GOLD,
          Math.cos(a) * 2.12,
          0.3,
          Math.sin(a) * 2.12,
          0.16,
          0.16,
          0.16,
        )
      }
  }).name = 'drum'
  return root
}

/** A striped awning that lies across the roofs and throws karts on. */
export function awning(far: boolean) {
  const root = joint(null, 0, 0, 0, (b) => {
    for (const x of [-3.2, 3.2])
      for (const z of [-1.9, 1.9]) b.box(GOLD, x, 0.2, z, 0.24, 0.8, 0.24)
  })
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 4 : 8
    for (let i = 0; i < n; i++) {
      const x = -3.2 + ((i + 0.5) * 6.4) / n
      b.box(i % 2 ? PAPER : RED, x, 0.36, 0, 6.4 / n, 0.16, 3.6)
      if (!far)
        b.tube(
          i % 2 ? PAPER : RED,
          x - 3.2 / n,
          0.34,
          1.84,
          0.34,
          x + 3.2 / n,
          0.34,
          1.84,
          0.34,
          6,
        )
    }
  }).name = 'cloth'
  return root
}

export const LINKS = 14
/** Metres from one piece of the dragon to the next. */
export const LINK = 1.62

/** A paper dragon. Every piece comes twice: by day, and lit from within. */
export function dragon(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 6 : 10
  for (let i = 0; i < LINKS; i++) {
    const link = joint(root, 0, 0, 0)
    link.name = `link${i}`
    for (const lit of [false, true]) {
      const glow = lit ? (i ? 0.42 : 0.36) : 0
      joint(link, 0, 0, 0, (b) => {
        const paint = (c: string, g = glow) => {
          b.glow = g
          // A rig gives no light of its own, so its paper is brighter.
          b.shade = 1 + g * 3.6
          return c
        }
        if (i === 0) {
          // The head: jaws, horns, mane and great round eyes.
          b.box(paint(RED), 0, 0.5, -0.5, 1.9, 1.1, 2)
          b.box(paint(RED), 0, 0.55, -1.9, 1.5, 0.66, 1.3)
          b.box(paint(GOLD), 0, 0.26, -1.9, 1.56, 0.14, 1.36)
          b.box(paint(DEEP), 0, -0.36, -1.5, 1.36, 0.3, 1.7, { x: 0.28 })
          b.box(paint('#ff8fa8'), 0, -0.14, -1.7, 0.8, 0.12, 1.5, { x: 0.2 })
          for (const s of [-1, 1]) {
            ball(
              b,
              paint(PAPER, lit ? 0.9 : 0),
              s * 0.72,
              1.14,
              -1.05,
              0.46,
              0.46,
              n,
              5,
            )
            ball(b, paint(BLACK, 0), s * 0.76, 1.2, -1.4, 0.2, 0.22, 6, 4)
            b.box(paint(GOLD), s * 0.72, 1.62, -1.1, 0.9, 0.18, 0.4, {
              z: s * 0.3,
            })
            ball(b, paint(GOLD), s * 0.42, 0.96, -2.4, 0.28, 0.24, 6, 4)
            b.tube(
              paint(GOLD),
              s * 0.5,
              1.2,
              -0.2,
              0.2,
              s * 0.9,
              2.4,
              0.7,
              0.05,
              5,
            )
            b.tube(
              paint(GOLD),
              s * 0.7,
              1.8,
              0.2,
              0.12,
              s * 1.3,
              2.2,
              0.1,
              0.04,
              4,
            )
            // Whiskers.
            if (!far)
              pipe(
                b,
                paint(GOLD),
                [
                  [s * 0.7, 0.5, -2.4],
                  [s * 1.6, 0.9, -2.5],
                  [s * 2, 0.3, -1.6],
                  [s * 2.5, 0.6, -0.8],
                ],
                (u) => 0.1 - u * 0.07,
                4,
              )
            for (const z of far ? [-1.9] : [-2.4, -1.9, -1.4])
              b.box(paint(PAPER), s * 0.66, 0.06, z, 0.16, 0.34, 0.2)
          }
          for (let k = 0; k < (far ? 5 : 9); k++) {
            const a = -0.4 + (k / (far ? 4 : 8)) * 3.94
            b.box(
              paint(k % 2 ? '#ffb03a' : PATINA),
              Math.cos(a) * 1.15,
              0.5 + Math.sin(a) * 1.15,
              0.5,
              0.24,
              1,
              0.9,
              { z: a - Math.PI / 2 },
            )
          }
          return
        }
        const u = i / (LINKS - 1)
        const r = 1.05 - Math.max(0, u - 0.45) * 1.1
        // Hoops of split bamboo covered with paper.
        const c = [RED, '#ff7a2e', '#ffb03a'][i % 3]
        b.tube(
          paint(c),
          0,
          0.3,
          -LINK * 0.55,
          r,
          0,
          0.3,
          LINK * 0.55,
          r * 0.97,
          n,
          i === LINKS - 1,
        )
        b.tube(
          paint(GOLD),
          0,
          0.3,
          -LINK * 0.5,
          r * 1.08,
          0,
          0.3,
          -LINK * 0.34,
          r * 1.08,
          n,
          false,
        )
        b.box(paint(CREAM), 0, 0.3 - r * 0.92, 0, r * 0.9, 0.2, LINK * 0.94)
        b.box(paint(PATINA), 0, 0.42 + r, 0.1, 0.14, 0.66, 0.9, { x: 0.5 })
        if (i % 4 === 2)
          for (const s of [-1, 1]) {
            b.tube(
              paint(GOLD),
              s * r * 0.8,
              -0.2,
              0,
              0.2,
              s * (r + 0.6),
              -0.9,
              -0.5,
              0.14,
              5,
            )
            b.box(paint(GOLD), s * (r + 0.62), -1, -0.66, 0.4, 0.14, 0.6)
          }
        if (i === LINKS - 1)
          for (let k = 0; k < 4; k++)
            b.box(
              paint(k % 2 ? GOLD : PATINA),
              0,
              0.3 + (k - 1.5) * 0.3,
              1.5,
              0.12,
              0.3,
              1.6,
              {
                x: (k - 1.5) * -0.35,
              },
            )
      }).name = lit ? 'lit' : 'day'
    }
  }
  return root
}

/** Drummers with their backs to the crowd, as at a real festival. */
export function drummers(
  spots: readonly { x: number; y: number; z: number; yaw: number; k: number }[],
) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    spots.forEach((p, i) => {
      const coat = [INK, RED, PATINA][i % 3]
      const one = joint(root, p.x, p.y, p.z, (b) => {
        for (const s of [-1, 1]) {
          b.box(PAPER, s * 0.32, 0.42, 0, 0.3, 0.86, 0.34, { z: s * 0.2 })
          b.box(BLACK, s * 0.42, 0.06, -0.06, 0.3, 0.14, 0.44)
        }
        b.box(coat, 0, 1.2, 0, 0.84, 0.92, 0.46)
        b.box(DUSK, 0, 0.92, 0, 0.88, 0.14, 0.5)
        // The crest on the back of the coat.
        b.tube(PAPER, 0, 1.3, 0.22, 0.27, 0, 1.3, 0.25, 0.27, far ? 5 : 10)
        b.box(RED, 0, 1.3, 0.255, 0.24, 0.24, 0.02)
        b.box(
          ['#f2c79c', '#c98f63', '#e2b48a'][i % 3],
          0,
          1.88,
          0,
          0.42,
          0.42,
          0.42,
        )
        b.box(BLACK, 0, 2.1, 0.02, 0.46, 0.18, 0.46)
        b.box(PAPER, 0, 1.98, 0, 0.47, 0.11, 0.47)
        if (!far) b.box(PAPER, 0.1, 1.86, 0.26, 0.12, 0.24, 0.06, { z: 0.4 })
      })
      one.rotation.y = -p.yaw
      one.scale.setScalar(p.k)
      for (const s of [-1, 1])
        joint(one, s * 0.5, 1.56, 0, (b) => {
          b.box(coat, 0, -0.18, 0, 0.24, 0.42, 0.26)
          b.box('#e2b48a', 0, -0.5, 0, 0.17, 0.42, 0.18)
          b.box('#f0d9b0', 0, -0.78, -0.4, 0.1, 0.1, 1)
        }).name = `arm${s < 0 ? 0 : 1}`
    })
    return root
  }
}

/** Paper cranes that circle the spire. */
export function cranes(count: number) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    for (let i = 0; i < count; i++) {
      const tone = [PAPER, '#ff9fbe', GOLD, '#89cde9'][i % 4]
      const one = joint(root, 0, 0, 0)
      const turned = joint(one, 0, 0, 0)
      turned.rotation.y = Math.PI
      joint(turned, 0, 0, 0, (b) => origami(b, far, 2, tone, '#ffd9e6', 'body'))
      for (const s of [-1, 1])
        joint(turned, 0, 1.3, 0, (b) => {
          b.place(0, -1.3, 0)
          origami(b, far, 2, tone, '#ffd9e6', s < 0 ? 'left' : 'right')
        }).name = s < 0 ? 'wingL' : 'wingR'
    }
    return root
  }
}

/** Lanterns that float up into the last night. */
export function skyLanterns(count: number) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    for (let i = 0; i < count; i++)
      joint(root, 0, 0, 0, (b) => {
        // Bright enough to shine by themselves in the dark.
        b.shade = 3.4
        b.glow = 0.5
        lathe(
          b,
          ['#ffb03a', '#ff8a3a', '#ffd27a'][i % 3],
          0,
          0,
          0,
          [
            [0.62, 0],
            [0.95, 0.9],
            [0.9, 1.7],
            [0, 2.05],
          ],
          far ? 5 : 8,
        )
        b.glow = 1
        b.box('#fff3c0', 0, 0.02, 0, 0.5, 0.12, 0.5)
        b.glow = 0
        b.shade = 1
      })
    return root
  }
}

/** Turns the wings of a flock. */
export function beat(root: T.Object3D, t: number, rate: number, wide: number) {
  root.children.forEach((one, i) => {
    const w = Math.sin(t * rate + i * 1.3) * wide + 0.15
    const l = one.getObjectByName('wingL')
    const r = one.getObjectByName('wingR')
    if (l) l.rotation.z = -w
    if (r) r.rotation.z = w
  })
}

/** Height and width of one leaf of the great paper doors. */
const LEAF = { w: 3.86, h: 6.5 }

/**
 * Three pairs of paper doors across the road. Closed, each makes a picture:
 * the rising sun, a cat that wakes, a wave. Leaves are named `d0l0` and so on,
 * from left to right.
 */
export function paperDoors(
  sites: readonly { x: number; y: number; z: number; yaw: number }[],
) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    sites.forEach((site, d) => {
      const frame = joint(root, site.x, site.y, site.z)
      frame.rotation.y = -site.yaw
      for (let i = 0; i < 4; i++) {
        const mid = (i - 1.5) * LEAF.w
        // The outer leaves run on a track of their own.
        const z = i === 0 || i === 3 ? 0.14 : -0.14
        joint(frame, mid, LEAF.h / 2 + 0.06, z, (b) => {
          b.glow = 0.2
          b.box('#fff3d2', 0, 0, 0, LEAF.w - 0.1, LEAF.h, 0.08)
          b.glow = 0.16
          // Parts of the picture that fall on this leaf, seen from both sides.
          const disc = (
            c: string,
            x: number,
            y: number,
            r: number,
            lift = 0,
            ry = r,
          ) => {
            const n = far ? 12 : 26
            const pts: [number, number][] = []
            for (let k = 0; k < n; k++) {
              const a = (k / n) * Math.PI * 2
              pts.push([
                Math.max(-1.86, Math.min(1.86, x + Math.cos(a) * r - mid)),
                Math.max(-3.1, Math.min(3.1, y + Math.sin(a) * ry)),
              ])
            }
            const wide = pts.map((q) => q[0])
            if (Math.max(...wide) - Math.min(...wide) < 0.05) return
            plate(b, c, pts, -0.06 - lift, 0.06 + lift)
          }
          if (d === 0) {
            disc('#ff5a3c', 0, 0.3, 2.3)
            for (const [x, y, r] of [
              [-5.4, -2.2, 1.5],
              [-3, -2.9, 1.7],
              [3.2, -2.7, 1.7],
              [5.9, -2, 1.5],
              [-6, 2.2, 0.8],
              [5, 2.3, 0.9],
            ])
              disc(GOLD, x, y, r, 0.01, r * 0.62)
          } else if (d === 1) {
            // Mochi sleeps right across the doors.
            disc('#ffc2d2', 0, 0, 9)
            disc('#fffaf2', 0, -1.2, 5, 0.01, 3.6)
            for (const s of [-1, 1]) {
              disc('#ffffff', s * 3.3, 2, 1.1, 0.012, 1.4)
              disc('#ff8fa8', s * 1.9 * 2, -1.5, 0.8, 0.02, 0.5)
              disc('#2a2030', s * 1.93, -0.3, 0.95, 0.02, 0.22)
              for (const y of [-1, -1.6])
                disc('#2a2030', s * 4.6, y - 0.1, 0.9, 0.024, 0.07)
            }
            disc('#ff6f8f', 0, -1.15, 0.4, 0.024, 0.28)
            disc(RED, 0, -3.2, 3.4, 0.02, 0.5)
          } else {
            for (let k = 0; k < 7; k++) {
              const x = -7.2 + k * 2.4
              const y = -2.6 + Math.sin(k * 1.3 + 0.6) * 0.5
              disc('#2f6fb0', x, y, 2, 0, 1.8)
              disc('#fffaf2', x, y + 0.1, 1.5, 0.01, 1.35)
              disc('#4fa3d8', x, y - 0.1, 1.05, 0.016, 0.95)
            }
            disc('#ff9dbd', 3.6, 1.6, 1.1)
            disc(INK, 0, 1.3, 0.01)
          }
          b.glow = 0
          for (const x of [-1, 1])
            b.box('#3a2a24', x * (LEAF.w / 2 - 0.09), 0, 0, 0.18, LEAF.h, 0.24)
          for (const y of [-1, 1])
            b.box('#3a2a24', 0, y * (LEAF.h / 2 - 0.1), 0, LEAF.w, 0.2, 0.24)
          if (!far)
            for (const x of [-0.62, 0.62])
              b.box('#5b4336', x, 0, 0, 0.07, LEAF.h, 0.2)
          // A brass pull, where hands would go.
          const pull = i % 2 ? -1 : 1
          b.tube(GOLD, pull * 1.5, 0, -0.16, 0.2, pull * 1.5, 0, 0.16, 0.2, 8)
        }).name = `d${d}l${i}`
      }
    })
    return root
  }
}
/** How far leaf `i` has moved to the right at `open`, 0 to 1. */
export const slide = (i: number, open: number) =>
  [-7.7, -11.5, 11.5, 7.7][i] * 0.5 * open * (i === 0 || i === 3 ? 1 : 1.34)

/** Two round cats in belts, each out to push the other from the ring. */
export function wrestlers(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 9 : 16
  for (const [i, coat, belt] of [
    [0, '#fffaf2', '#5f3a94'],
    [1, '#ffb76a', RED],
  ] as const) {
    const one = joint(root, i ? 2.2 : -2.2, 0, 0)
    one.name = `cat${i}`
    const body = joint(one, 0, 0, 0, (b) => {
      ball(b, coat, 0, 1.75, 0, 1.7, 1.55, n, far ? 6 : 10)
      ball(b, coat, 0, 3.55, 0.1, 1.15, 0.98, n, far ? 6 : 9)
      // The belt, with its fringe.
      b.tube(belt, 0, 1.02, 0, 1.55, 0, 1.5, 0, 1.76, n, false)
      b.box(belt, 0, 0.72, 1.35, 0.8, 1.1, 0.3)
      for (const s of [-1, 1]) {
        b.cone(coat, s * 0.62, 4.25, 0, 0.36, 0.72, 4, 0.78, 1)
        b.box('#ff9fb4', s * 0.6, 4.46, 0.2, 0.2, 0.3, 0.1)
        // Eyes shut tight with effort, brows down.
        b.box('#2a2030', s * 0.42, 3.66, 1.08, 0.36, 0.09, 0.1, { z: s * 0.5 })
        b.box('#2a2030', s * 0.42, 3.92, 1.02, 0.42, 0.1, 0.1, { z: s * 0.35 })
        ball(b, '#ff9fb4', s * 0.74, 3.28, 0.82, 0.22, 0.15, 6, 4)
      }
      b.box('#ff6f8f', 0, 3.42, 1.2, 0.2, 0.14, 0.1)
      b.box('#2a2030', 0, 3.1, 1.12, 0.36, 0.16, 0.08)
      // A topknot.
      ball(b, '#2a2030', 0, 4.52, 0, 0.4, 0.2, 8, 4)
      ball(b, '#2a2030', 0, 4.72, 0.1, 0.17, 0.2, 6, 4)
    })
    body.name = 'body'
    for (const s of [-1, 1]) {
      joint(one, s * 0.8, 0, 0, (b) => {
        ball(b, coat, 0, 0.55, 0.15, 0.68, 0.62, far ? 6 : 10, 5)
        ball(b, '#ff9fb4', 0, 0.2, 0.62, 0.3, 0.16, 6, 4)
      }).name = `foot${s < 0 ? 0 : 1}`
      joint(one, s * 1.35, 2.45, 0.4, (b) => {
        b.tube(coat, 0, 0, 0.3, 0.42, 0, 0, -0.3, 0.4, 8)
        b.tube(coat, 0, 0, -0.2, 0.44, 0, 0, 1.3, 0.46, far ? 5 : 9)
        ball(b, coat, 0, 0, 1.4, 0.5, 0.5, 8, 5)
      }).name = `hand${s < 0 ? 0 : 1}`
    }
  }
  return root
}

/** Paper kites with bold faces, each with a tail that ripples. */
export function kites(count: number) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    for (let i = 0; i < count; i++) {
      const back = ['#ffffff', '#ffcf4a', '#58c0e8', '#ff8fb4', '#ffffff'][
        i % 5
      ]
      const mark = [RED, '#5f3a94', '#ffffff', '#ffffff', INK][i % 5]
      const one = joint(root, 0, 0, 0, (b) => {
        const six = (k: number): [number, number][] => [
          [0, 1.9 * k],
          [1.35 * k, 1 * k],
          [1.35 * k, -1 * k],
          [0, -1.9 * k],
          [-1.35 * k, -1 * k],
          [-1.35 * k, 1 * k],
        ]
        b.glow = 0.22
        plate(b, mark, six(1.08), -0.03, 0.03)
        plate(b, back, six(1), -0.05, 0.05)
        const disc = (c: string, x: number, y: number, r: number) =>
          plate(
            b,
            c,
            Array.from({ length: far ? 8 : 14 }, (_, k) => {
              const a = (k / (far ? 8 : 14)) * Math.PI * 2
              return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const
            }),
            -0.08,
            0.08,
          )
        if (i % 5 === 0) disc(mark, 0, 0, 0.82)
        else if (i % 5 === 1) {
          // A face that means business.
          for (const s of [-1, 1]) {
            disc('#ffffff', s * 0.56, 0.36, 0.36)
            b.box('#2a2030', s * 0.5, 0.34, 0, 0.26, 0.26, 0.2)
            b.box('#2a2030', s * 0.58, 0.82, 0, 0.8, 0.2, 0.2, { z: s * 0.4 })
          }
          b.box(RED, 0, -0.55, 0, 1.2, 0.42, 0.2)
          b.box('#ffffff', 0, -0.5, 0, 0.96, 0.14, 0.24)
        } else if (i % 5 === 2) {
          // Mount Fuji under a white cap.
          b.box(INK, 0, -0.45, 0, 1.9, 0.5, 0.18)
          b.box(INK, 0, 0, 0, 1.2, 0.5, 0.18)
          b.box('#ffffff', 0, 0.42, 0, 0.62, 0.4, 0.2)
        } else
          for (const y of [-0.9, 0, 0.9]) b.box(mark, 0, y, 0, 2, 0.34, 0.18)
        b.glow = 0
      })
      one.name = `kite${i}`
      let on = one
      for (let k = 0; k < 3; k++) {
        on = joint(on, 0, k ? -1.5 : -1.8, 0, (b) => {
          b.glow = 0.2
          for (const s of [-1, 1])
            b.box(k % 2 ? back : mark, s * 0.36, -0.75, 0, 0.26, 1.5, 0.05)
          b.glow = 0
        })
        on.name = `tail${k}`
      }
    }
    return root
  }
}
