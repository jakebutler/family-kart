import { type Bag, KIND } from '../../../gp/mesh'
import { figure, type Figure } from '../../../gp/people'
import { as, ball, bow, GOLD, lit, pipe, ring, skin, type V3 } from './kit'
import { close, coarse, crate } from './stuff'

/**
 * Figures of the towns, each with something to do. All of them stand in a flat
 * scene, x along the rim and +z towards the middle of the globe.
 */

const PI = Math.PI

/** One of them, and what they hold, in metres of a grown-up who faces +z. */
function one(
  b: Bag,
  far: boolean,
  o: Figure,
  held?: (b: Bag, far: boolean) => void,
) {
  figure(b, { sleeves: 'long', ...o })
  if (!held) return
  b.place(o.x ?? 0, o.y ?? 0, o.z ?? 0, -(o.turn ?? 0), o.size ?? 1)
  held(b, far)
  b.home()
}

const book = (b: Bag) =>
  as(b, KIND.gloss, () => {
    for (const s of [-1, 1]) {
      b.box('#8f2230', s * 0.1, 1.13, 0.36, 0.2, 0.02, 0.26, {
        x: 0.9,
        z: s * 0.2,
      })
      b.box('#fff8e6', s * 0.095, 1.145, 0.352, 0.18, 0.02, 0.23, {
        x: 0.9,
        z: s * 0.2,
      })
    }
  })

/** A white beard in curls, and a moustache: only one man has that. */
function whiskers(b: Bag, far: boolean) {
  if (far) return ball(b, '#ffffff', 0, 1.46, 0.08, 0.13, 0.12, 8, 5)
  for (const [n, y, z, wide, r] of [
    [7, 1.5, 0.085, 0.125, 0.045],
    [6, 1.45, 0.1, 0.105, 0.048],
    [5, 1.395, 0.105, 0.08, 0.046],
    [3, 1.345, 0.105, 0.045, 0.04],
  ])
    for (let k = 0; k < n; k++) {
      const u = (k / (n - 1)) * 2 - 1
      ball(b, '#ffffff', u * wide, y, z - 0.055 * u * u, r, r, 9, 6)
    }
  for (const s of [-1, 1])
    for (let k = 0; k < 3; k++)
      ball(
        b,
        '#ffffff',
        s * (0.022 + k * 0.027),
        1.545 - k * k * 0.004,
        0.142 - k * 0.012,
        0.024 - k * 0.004,
        0.018,
        8,
        5,
      )
}

/** Carol singers round a lantern on a pole. */
export function carols(b: Bag, far: boolean) {
  const hands: Figure['hands'] = [
    [0.15, 1.12, 0.32],
    [-0.15, 1.12, 0.32],
  ]
  const warm = { hands, scarf: true, belly: 1.1 } as const
  one(
    b,
    far,
    {
      ...warm,
      x: -1.25,
      z: -0.15,
      turn: 0.5,
      hat: 'beanie',
      seed: 3,
      top: '#2e6f56',
      hair: '#e8e2d2',
    },
    book,
  )
  one(
    b,
    far,
    {
      ...warm,
      x: -0.45,
      z: -0.35,
      turn: 0.15,
      cut: 'long',
      legs: 'skirt',
      seed: 8,
      top: '#b3202c',
      pants: '#6b1a28',
    },
    book,
  )
  one(
    b,
    far,
    {
      ...warm,
      x: 0.4,
      z: -0.35,
      turn: -0.15,
      hat: 'cap',
      beard: true,
      seed: 14,
      top: '#35507e',
      hair: '#5a3a2a',
    },
    book,
  )
  one(
    b,
    far,
    {
      ...warm,
      x: 1.1,
      z: -0.1,
      turn: -0.5,
      size: 0.68,
      hat: 'beanie',
      seed: 21,
      top: '#e0a02e',
      hair: '#d3202c',
    },
    book,
  )
  as(b, KIND.gloss, () => {
    b.tube('#4a2f1c', 1.75, 0, -0.2, 0.035, 1.75, 2.35, -0.2, 0.03, 8)
    b.tube('#4a2f1c', 1.75, 2.3, -0.2, 0.025, 1.45, 2.3, -0.1, 0.02, 6)
    b.box('#2a2024', 1.45, 2.2, -0.1, 0.24, 0.05, 0.24)
    b.box('#2a2024', 1.45, 1.86, -0.1, 0.24, 0.05, 0.24)
  })
  lit(b, 1, () => b.box('#ffc860', 1.45, 2.03, -0.1, 0.17, 0.28, 0.17))
}

/** A child who pulls a sled with far too many presents on it. */
export function sled(b: Bag, far: boolean) {
  one(b, far, {
    x: 1.3,
    z: 0,
    turn: PI / 2,
    size: 0.7,
    hat: 'beanie',
    scarf: true,
    belly: 1.15,
    seed: 5,
    top: '#2f86d0',
    hair: '#f4efe6',
    hands: [
      [0.16, 1, -0.2],
      [-0.16, 1.02, -0.16],
    ],
  })
  as(b, KIND.wood, () => {
    for (const z of [-0.26, 0.26]) {
      pipe(
        b,
        '#b3202c',
        [
          [-1, 0.05, z],
          [0.1, 0.05, z],
          [0.34, 0.14, z],
          [0.4, 0.34, z],
          [0.28, 0.42, z],
        ],
        0.032,
        8,
      )
      for (const x of [-0.8, -0.1])
        b.tube('#8a5a34', x, 0.05, z, 0.025, x, 0.28, z, 0.025, 6)
    }
    for (let i = 0; i < 4; i++)
      b.box('#c98f56', -0.42, 0.29, -0.24 + i * 0.16, 1.2, 0.04, 0.13)
    if (!far) b.tube('#efe3c8', 0.36, 0.36, 0, 0.012, 1.16, 0.7, 0, 0.012, 5)
  })
  const boxes: readonly [V3, V3, string, string, number][] = [
    [[-0.7, 0.52, 0], [0.5, 0.42, 0.46], '#1f7a4a', '#ffe08a', 0.1],
    [[-0.18, 0.47, 0.03], [0.44, 0.32, 0.42], '#c3202f', '#fffaf0', -0.12],
    [[-0.52, 0.86, 0], [0.42, 0.26, 0.36], '#5b3fa0', '#ffd46a', 0.4],
    [[-0.5, 1.08, 0.02], [0.24, 0.18, 0.22], '#f0a92e', '#c3202f', -0.2],
  ]
  as(b, KIND.gloss, () => {
    for (const [[x, y, z], [w, h, d], c, r, turn] of boxes) {
      b.box(c, x, y, z, w, h, d, { y: turn })
      if (far) continue
      b.box(r, x, y, z, w * 0.18, h + 0.012, d + 0.012, { y: turn })
      b.box(r, x, y, z, w + 0.012, h + 0.012, d * 0.18, { y: turn })
      bow(b, r, x, y + h / 2 + 0.04, z, 0.08, false)
    }
  })
}

/** Santa with his board under his arm, and a friend who came to look. */
export function surfer(b: Bag, far: boolean) {
  const red = '#d11f2b'
  one(
    b,
    far,
    {
      x: 0,
      z: -0.2,
      turn: -0.1,
      size: 1.08,
      hat: 'beanie',
      belly: 1.42,
      seed: 2,
      top: red,
      hair: red,
      pants: red,
      under: '#ffffff',
      gloves: '#2a2430',
      trim: '#fffaf0',
      hands: [
        [0.5, 1.02, 0.12],
        [-0.46, 1.72, 0.2],
      ],
    },
    (b, far) => {
      as(b, KIND.gloss, () =>
        skin(
          b,
          far ? 8 : 24,
          far ? 8 : 26,
          (u, v) => {
            const a = u * PI * 2
            const y = v * 2.5
            const w = 0.3 * Math.sin(PI * Math.min(1, 0.06 + v * 0.95)) ** 0.55
            return [0.78 + Math.cos(a) * w, 0.03 + y, 0.12 + Math.sin(a) * 0.05]
          },
          (u, v) => {
            const x = Math.cos(u * PI * 2)
            if (Math.abs(x) < 0.12) return '#fffaf0'
            return v > 0.32 && v < 0.62
              ? ['#ff7a59', '#ffd24a', '#36c9c6'][Math.floor((v - 0.32) * 10)]
              : '#f3fbfa'
          },
        ),
      )
      as(b, KIND.snow, () => {
        ball(b, '#ffffff', 0, 1.98, -0.02, 0.075)
        whiskers(b, far)
      })
    },
  )
  one(b, far, {
    x: -1.4,
    z: -0.1,
    turn: 0.7,
    size: 0.72,
    cut: 'curls',
    legs: 'shorts',
    sleeves: 'short',
    seed: 6,
    top: '#ffd24a',
    pants: '#ff7a59',
    pose: 'wave',
  })
  one(b, far, {
    x: -2.1,
    z: -0.15,
    turn: 0.5,
    hat: 'straw',
    cut: 'long',
    legs: 'skirt',
    seed: 12,
    top: '#36c9c6',
    pants: '#ffffff',
    pose: 'hips',
  })
}

/** Pickers with a basket, a ladder and the last crate of the day. */
export function pickers(b: Bag, far: boolean) {
  one(
    b,
    far,
    {
      x: -0.7,
      z: -0.1,
      turn: 0.25,
      hat: 'straw',
      beard: true,
      seed: 5,
      top: '#c2542e',
      pants: '#35507e',
      hands: [
        [0.24, 1.02, 0.4],
        [-0.24, 1.02, 0.4],
      ],
    },
    (b, far) => crate(b, far, [0, 0.86, 0.48], [0.62, 0.32, 0.4], 0, 3),
  )
  one(
    b,
    far,
    {
      x: 0.6,
      z: -0.05,
      turn: -0.35,
      cut: 'bob',
      apron: '#fff4e0',
      legs: 'skirt',
      seed: 11,
      top: '#3a8f5c',
      pants: '#d9722a',
      hands: [
        [0.34, 1.75, 0.22],
        [-0.3, 0.86, 0.1],
      ],
    },
    (b, far) => {
      as(b, KIND.peel, () => ball(b, '#ff8f1f', 0.36, 1.86, 0.24, 0.085))
      if (far) return
      as(b, KIND.wood, () => {
        skin(
          b,
          16,
          5,
          (u, v) => {
            const a = u * PI * 2
            const r = 0.17 + 0.06 * v
            return [
              -0.32 + Math.cos(a) * r,
              0.42 + v * 0.26,
              0.12 - Math.sin(a) * r,
            ]
          },
          (u, v) =>
            (Math.floor(u * 16) + Math.floor(v * 5)) % 2
              ? '#a8743c'
              : '#c9955a',
          { cells: true },
        )
        ring(b, '#8a5a2c', -0.32, 0.86, 0.12, 0.2, 0.014, true, 18)
      })
      close(b, () =>
        coarse(b, 0.4, () =>
          as(b, KIND.peel, () => {
            for (let i = 0; i < 7; i++)
              ball(
                b,
                i % 2 ? '#ff8f1f' : '#ffab36',
                -0.32 + 0.12 * Math.cos(i * 0.9),
                0.68 + (i === 6 ? 0.05 : 0),
                0.12 + 0.12 * Math.sin(i * 0.9),
                0.08,
              )
          }),
        ),
      )
    },
  )
  crate(b, far, [1.6, 0, 0], [0.9, 0.5, 0.7], 0.2, 3)
  crate(b, far, [1.66, 0.5, 0], [0.9, 0.5, 0.7], -0.1, 8)
}

/** A fiddler with an open case, and two who have stopped to listen. */
export function fiddler(b: Bag, far: boolean) {
  one(
    b,
    far,
    {
      x: 0,
      z: -0.25,
      turn: 0.1,
      hat: 'cap',
      scarf: true,
      beard: true,
      seed: 9,
      top: '#3b3f63',
      hair: '#3b2a4a',
      pants: '#2d3448',
      hands: [
        [0.44, 1.42, 0.3],
        [-0.12, 1.34, 0.34],
      ],
    },
    (b, far) => {
      if (far) return
      as(b, KIND.gloss, () => {
        b.lump('#a4501f', 0.14, 1.46, 0.2, 0.13, 0.035, 0.1, 1, 2)
        b.lump('#a4501f', 0.26, 1.46, 0.24, 0.1, 0.03, 0.08, 2, 2)
        b.tube('#2a1a12', 0.3, 1.47, 0.26, 0.016, 0.52, 1.47, 0.35, 0.013, 6)
        b.tube('#d9b27a', -0.16, 1.33, 0.4, 0.008, 0.34, 1.6, 0.16, 0.008, 5)
      })
    },
  )
  as(b, KIND.gloss, () => {
    b.box('#3a2430', 0.9, 0.06, 0.1, 0.8, 0.1, 0.32, { y: 0.3 })
    b.box('#a3242b', 0.9, 0.12, 0.1, 0.72, 0.02, 0.25, { y: 0.3 })
    if (!far)
      for (let i = 0; i < 7; i++)
        ball(
          b,
          GOLD,
          0.66 + i * 0.08,
          0.14,
          0.06 + (i % 3) * 0.05,
          0.03,
          0.012,
          7,
          3,
        )
  })
  one(b, far, {
    x: -1.5,
    z: -0.05,
    turn: 0.95,
    cut: 'bun',
    scarf: true,
    legs: 'skirt',
    seed: 17,
    top: '#7a3fa0',
    pants: '#3a2a5a',
    pose: 'hold',
  })
  one(b, far, {
    x: -2.15,
    z: -0.1,
    turn: 0.8,
    hat: 'beanie',
    scarf: true,
    seed: 24,
    top: '#c8302c',
    hair: '#ffc531',
  })
}
