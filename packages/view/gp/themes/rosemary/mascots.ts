// Everybody who gets in the way. Fronts look along -z, the way they travel.
import * as T from 'three'
import { type Bag, hash } from '../../mesh'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import {
  CHALK,
  CREAM,
  GOLD,
  INK,
  NAVY,
  PARTY,
  RED,
  ROYAL,
  WOOD,
} from './palette'
import { baseball, soccerBall } from './park'
import { fanLooks, person } from './people'

type Make = (far: boolean) => T.Group
const root = () => joint(null, 0, 0, 0)
const named = (o: T.Group, name: string) => {
  o.name = name
  return o
}
const HALF = Math.PI / 2

/** Round eyes on a front at -z. */
function eyes(
  b: Bag,
  far: boolean,
  y: number,
  z: number,
  apart: number,
  r: number,
  x = 0,
) {
  for (const s of [-1, 1]) {
    ball(
      b,
      '#ffffff',
      x + s * apart,
      y,
      z,
      r,
      r * 1.15,
      far ? 5 : 9,
      far ? 3 : 6,
    )
    ball(
      b,
      INK,
      x + s * apart * 0.94,
      y,
      z - r * 0.72,
      r * 0.5,
      r * 0.62,
      far ? 4 : 7,
      far ? 3 : 5,
    )
  }
}
function smile(
  b: Bag,
  y: number,
  z: number,
  w: number,
  thick = 0.12,
  color = '#8f2f2a',
) {
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (1.15 + i * 0.175)
    b.box(
      color,
      Math.cos(a) * w,
      y + Math.sin(a) * w * 0.6,
      z,
      w * 0.5,
      thick,
      thick,
      { z: a + HALF },
    )
  }
}

// ---- The house --------------------------------------------------------

export const ornament: Make = (far) => {
  const o = root()
  named(
    joint(o, 0, 1.1, 0, (b) => {
      const n = far ? 8 : 16
      ball(
        b,
        (j) => (j === Math.floor(n / 4) ? GOLD : RED),
        0,
        0,
        0,
        1.1,
        undefined,
        n,
        n / 2,
      )
      b.tube(GOLD, 0, 1, 0, 0.32, 0, 1.36, 0, 0.32, 8)
      hoop(b, GOLD, 0, 1.6, 0, 0.26, 0.08, 0.1, far ? 6 : 10)
      if (!far)
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2
          ball(
            b,
            CREAM,
            Math.cos(a) * 1.02,
            i % 2 ? 0.42 : -0.42,
            Math.sin(a) * 1.02,
            0.14,
            undefined,
            6,
            4,
          )
        }
    }),
    'roll',
  )
  return o
}

/** The train that circles the rug, with two passengers. */
export const train: Make = (far) => {
  const o = root()
  const n = far ? 6 : 12
  const wheels = (b: Bag, zs: number[]) => {
    for (const z of zs)
      for (const s of [-1, 1])
        b.tube(INK, s * 0.8, 0.42, z, 0.42, s * 1.02, 0.42, z, 0.42, n)
  }
  joint(o, 0, 0, -3.1, (b) => {
    b.box(ROYAL, 0, 0.8, 0.1, 1.6, 0.5, 3)
    b.tube(RED, 0, 1.6, 0.4, 0.72, 0, 1.6, -1.4, 0.72, n)
    b.tube(GOLD, 0, 1.6, -1.3, 0.8, 0, 1.6, -1.42, 0.8, n)
    b.tube(RED, 0, 1.6, -1.42, 0.66, 0, 1.6, -1.5, 0.62, n)
    b.box(ROYAL, 0, 1.9, 1, 1.7, 2, 1.2)
    b.box(GOLD, 0, 3, 1, 2, 0.2, 1.6)
    b.box('#bfe8f4', 0, 2.3, 1, 1.76, 0.6, 0.7)
    b.tube(INK, 0, 2.2, -0.9, 0.22, 0, 3, -0.9, 0.4, n)
    b.glow = 1
    b.tube('#fff0a8', 0, 1.9, -1.45, 0.24, 0, 1.9, -1.6, 0.24, 8)
    b.glow = 0
    if (!far) smile(b, 1.45, -1.58, 0.4, 0.09, INK)
    for (let i = -1; i <= 1; i++)
      b.box(GOLD, i * 0.5, 0.5, -1.7, 0.16, 0.6, 0.5, { x: -0.6 })
    wheels(b, [-0.9, 0, 0.95])
  })
  ;['#2fae5e', '#ffc531'].forEach((c, i) =>
    joint(o, 0, 0, 0.3 + i * 2.9, (b) => {
      b.box(c, 0, 1, 0, 1.7, 0.9, 2.5)
      b.box(CREAM, 0, 1.5, 0, 1.86, 0.14, 2.66)
      wheels(b, [-0.8, 0.8])
      if (i) {
        // A bear who bought a ticket.
        ball(b, '#c98a4a', 0, 1.9, 0, 0.62, 0.7, n, 6)
        ball(b, '#c98a4a', 0, 2.85, -0.05, 0.52, undefined, n, 6)
        for (const s of [-1, 1])
          ball(b, '#c98a4a', s * 0.42, 3.25, 0, 0.2, undefined, 6, 4)
        ball(b, '#e8c08a', 0, 2.72, -0.44, 0.22, 0.18, 7, 4)
        eyes(b, far, 2.98, -0.44, 0.2, 0.1)
      } else
        for (let k = 0; k < (far ? 2 : 5); k++) {
          const w = 0.5 + hash(k) * 0.3
          b.box(
            PARTY[k],
            (hash(k * 3) - 0.5) * 0.9,
            1.7 + (k % 2) * 0.5,
            -0.9 + k * 0.45,
            w,
            w,
            w,
            { y: k },
          )
        }
    }),
  )
  return o
}

/** A robot vacuum with a mind of its own. */
export const vacuum: Make = (far) => {
  const o = root()
  const n = far ? 9 : 20
  joint(o, 0, 0, 0, (b) => {
    lathe(
      b,
      (j) => (j < 1 ? INK : j < 2 ? '#e9eef4' : j < 3 ? '#cfd9e4' : '#e9eef4'),
      0,
      0.08,
      0,
      [
        [1.5, 0],
        [1.6, 0.3],
        [1.55, 0.62],
        [1.2, 0.74],
        [0, 0.8],
      ],
      n,
    )
    b.glow = 1
    b.box('#3fe0c0', 0, 0.86, 0.5, 0.7, 0.06, 0.2)
    b.glow = 0
    eyes(b, far, 1.05, -0.75, 0.42, 0.36)
    // Whose sock is that?
    if (!far)
      pipe(
        b,
        '#ff7fb0',
        [
          [0.7, 0.2, 1.3],
          [0.9, 0.3, 1.9],
          [0.5, 0.14, 2.3],
        ],
        0.24,
        6,
      )
  })
  named(
    joint(o, 0, 0.12, 0, (b) => {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2
        b.box(GOLD, Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5, 0.9, 0.05, 0.12, {
          y: -a,
        })
      }
    }),
    'brush',
  )
  return o
}

/** The seat of the sofa, and an arrow that says what it does. */
export const sofa: Make = (far) => {
  const o = root()
  named(
    joint(o, 0, 0, 0, (b) => {
      lathe(
        b,
        (j) => (j % 2 ? '#2fa08c' : '#3fb8a2'),
        0,
        0,
        0,
        [
          [2.6, 0],
          [2.9, 0.4],
          [2.8, 0.85],
          [1.6, 1.1],
          [0, 1.16],
        ],
        4,
        Math.PI / 4,
      )
      if (!far)
        for (const [x, z] of [
          [0, 0],
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ])
          ball(b, GOLD, x * 1.1, 1.1, z * 1.1, 0.15, undefined, 6, 3)
    }),
    'mat',
  )
  named(joint(o, 0, 0, 0, arrow), 'arrow')
  return o
}
/** Floats above anything that throws a kart into the air. */
function arrow(b: Bag) {
  b.glow = 1
  for (const y of [0, 0.8])
    plate(
      b,
      GOLD,
      [
        [-1, 3 + y],
        [0, 3.8 + y],
        [1, 3 + y],
        [1, 3.4 + y],
        [0, 4.2 + y],
        [-1, 3.4 + y],
      ].slice(0, 6) as [number, number][],
      -0.12,
      0.12,
    )
  b.glow = 0
}

// ---- The street -------------------------------------------------------

export const sprinkler: Make = (far) => {
  const o = root()
  joint(o, 0, 0, 0, (b) => {
    lathe(
      b,
      ROYAL,
      0,
      0,
      0,
      [
        [0.9, 0],
        [0.8, 0.3],
        [0.26, 0.5],
        [0.26, 1.3],
      ],
      far ? 6 : 12,
    )
    pipe(
      b,
      '#3fae5a',
      [
        [0.6, 0.2, 0],
        [2, 0.12, 0.8],
        [3.4, 0.12, -0.4],
        [5, 0.12, 0.6],
      ],
      0.16,
      5,
    )
  })
  named(
    joint(o, 0, 1.3, 0, (b) => {
      b.tube(GOLD, -1.3, 0, 0, 0.16, 1.3, 0, 0, 0.16, 7)
      for (const s of [-1, 1])
        b.tube(RED, s * 1.3, 0, 0, 0.26, s * 1.3, 0.2, s * 0.5, 0.18, 7)
      ball(b, GOLD, 0, 0.1, 0, 0.34, undefined, 8, 5)
    }),
    'head',
  )
  return o
}

/** The dog down the road owns a skateboard now. */
export const dog: Make = (far) => {
  const o = root()
  const n = far ? 6 : 11
  const [fur, white] = ['#e59a4a', '#fff6e4']
  joint(o, 0, 0, 0, (b) => {
    const from = b.pos.length
    b.box(RED, 0, 0.55, 0, 1.1, 0.16, 3.6)
    b.box(RED, 0, 0.72, -1.95, 1.1, 0.16, 0.7, { x: 0.5 })
    b.box(RED, 0, 0.72, 1.95, 1.1, 0.16, 0.7, { x: -0.5 })
    for (const z of [-1.2, 1.2])
      for (const s of [-1, 1])
        b.tube(GOLD, s * 0.34, 0.26, z, 0.26, s * 0.62, 0.26, z, 0.26, n)
    void from
  })
  const body = named(
    joint(o, 0, 0.62, 0, (b) => {
      // A long body on short legs.
      b.tube(fur, 0, 1.15, 1, 0.62, 0, 1.25, -0.8, 0.68, n)
      ball(b, fur, 0, 1.15, 1, 0.62, undefined, n, 6)
      ball(b, white, 0, 1.15, -0.9, 0.68, undefined, n, 6)
      for (const z of [-0.8, 0.95])
        for (const s of [-1, 1]) {
          b.tube(fur, s * 0.36, 0.9, z, 0.24, s * 0.4, 0.14, z, 0.2, 6)
          ball(b, white, s * 0.4, 0.14, z - 0.08, 0.24, 0.15, 7, 4)
        }
    }),
    'body',
  )
  const head = named(
    joint(body, 0, 2, -1.25, (b) => {
      ball(b, fur, 0, 0.2, 0, 0.72, 0.66, n, 7)
      ball(b, white, 0, 0.02, -0.52, 0.42, 0.34, n, 5)
      ball(b, INK, 0, 0.18, -0.9, 0.16, 0.12, 7, 4)
      // Shades. Always shades.
      b.box(INK, 0, 0.4, -0.6, 1.16, 0.12, 0.2)
      for (const s of [-1, 1]) b.box(INK, s * 0.32, 0.3, -0.66, 0.5, 0.34, 0.16)
      b.box('#ff6a8a', 0, -0.26, -0.72, 0.24, 0.08, 0.44, { x: -0.4 })
      // A cap in the team's colours.
      lathe(
        b,
        ROYAL,
        0,
        0.62,
        0.05,
        [
          [0.6, 0],
          [0.44, 0.3],
          [0, 0.42],
        ],
        n,
      )
      b.box(ROYAL, 0, 0.66, 0.72, 0.7, 0.08, 0.6)
    }),
    'head',
  )
  for (const s of [-1, 1])
    named(
      joint(head, s * 0.56, 0.5, 0.1, (b) => {
        b.box(fur, s * 0.12, 0.2, 0, 0.24, 0.84, 0.5, { z: -s * 0.4 })
      }),
      s < 0 ? 'earL' : 'earR',
    )
  named(
    joint(body, 0, 1.5, 1.5, (b) =>
      pipe(
        b,
        fur,
        [
          [0, 0, 0],
          [0, 0.5, 0.35],
          [0, 1, 0.3],
        ],
        (u) => 0.18 - u * 0.1,
        5,
      ),
    ),
    'tail',
  )
  return o
}

/** Garbage day on a hill. A raccoon keeps its balance on top. */
export const binRun: Make = (far) => {
  const o = root()
  named(
    joint(o, 0, 1.1, 0, (b) => {
      // The bin lies on its side, so that it can roll.
      const from = b.pos.length
      lathe(
        b,
        (j) => (j % 2 ? '#8fa0ae' : '#c3ced6'),
        0,
        -1.4,
        0,
        [
          [0.95, 0],
          [1, 0.45],
          [0.94, 0.55],
          [1.02, 1.3],
          [0.96, 1.4],
          [1.05, 2.2],
          [1.1, 2.7],
          [0.9, 2.72],
          [0, 2.4],
        ],
        far ? 8 : 16,
      )
      b.tube('#2f9a5a', 0, 0.2, 0, 1.06, 0, 0.55, 0, 1.08, far ? 8 : 16, false)
      b.rework(from, (v) => v.set(v.y, v.z, v.x))
      if (!far)
        for (let i = 0; i < 4; i++)
          b.box(
            ['#ffe14a', '#e8342a', CREAM, '#ff8a3d'][i],
            1.4 + i * 0.12,
            Math.cos(i * 1.7) * 0.5,
            Math.sin(i * 1.7) * 0.5,
            0.5,
            0.16,
            0.3,
            { y: i },
          )
    }),
    'roll',
  )
  const r = named(
    joint(o, 0, 2.35, 0, (b) => {
      const n = far ? 6 : 10
      const [fur, dark] = ['#8b94a4', '#3a4152']
      ball(b, fur, 0, 0.62, 0, 0.46, 0.58, n, 6)
      ball(b, fur, 0, 1.45, -0.05, 0.5, 0.42, n, 6)
      b.box(dark, 0, 1.5, -0.4, 0.86, 0.24, 0.24)
      eyes(b, far, 1.53, -0.5, 0.2, 0.12)
      ball(b, CREAM, 0, 1.3, -0.44, 0.2, 0.15, 7, 4)
      ball(b, INK, 0, 1.36, -0.62, 0.08, undefined, 5, 3)
      for (const s of [-1, 1]) {
        b.cone(dark, s * 0.34, 1.76, 0, 0.18, 0.32, 5)
        // Arms out, like on a rope.
        b.tube(fur, s * 0.38, 0.9, 0, 0.13, s * 1, 1.2, 0, 0.1, 5)
      }
      for (let i = 0; i < 4; i++)
        b.tube(
          i % 2 ? dark : fur,
          0,
          0.4 + i * 0.12,
          0.4 + i * 0.32,
          0.2,
          0,
          0.52 + i * 0.14,
          0.72 + i * 0.32,
          0.2,
          6,
        )
    }),
    'raccoon',
  )
  for (const s of [-1, 1])
    named(
      joint(r, s * 0.2, 0.2, 0, (b) =>
        b.tube('#3a4152', 0, 0, 0, 0.13, 0, -0.36, -0.06, 0.15, 5),
      ),
      s < 0 ? 'legL' : 'legR',
    )
  return o
}

export const trampoline: Make = (far) => {
  const o = root()
  const n = far ? 10 : 24
  joint(o, 0, 0, 0, (b) => {
    for (let i = 0; i < n; i++) {
      const [a, c] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
      b.tube(
        i % 2 ? ROYAL : GOLD,
        Math.cos(a) * 2.7,
        0.85,
        Math.sin(a) * 2.7,
        0.24,
        Math.cos(c) * 2.7,
        0.85,
        Math.sin(c) * 2.7,
        0.24,
        far ? 4 : 6,
        false,
      )
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      b.tube(
        '#d5dce2',
        Math.cos(a) * 2.7,
        -0.3,
        Math.sin(a) * 2.7,
        0.1,
        Math.cos(a) * 2.7,
        0.8,
        Math.sin(a) * 2.7,
        0.1,
        4,
        false,
      )
    }
  })
  named(
    joint(o, 0, 0.84, 0, (b) => {
      lathe(
        b,
        (_, k) => (Math.floor(k / 2) % 2 ? '#2f3b66' : '#3a4a80'),
        0,
        0,
        0,
        [
          [2.5, 0],
          [1.2, -0.05],
          [0, -0.08],
        ],
        n,
      )
      lathe(
        b,
        '#ff5a7a',
        0,
        0.02,
        0,
        [
          [0.9, 0],
          [0, 0.02],
        ],
        n,
      )
    }),
    'mat',
  )
  named(joint(o, 0, -0.6, 0, arrow), 'arrow')
  return o
}

// ---- The park ---------------------------------------------------------

export const football =
  (r: number): Make =>
  (far) => {
    const o = root()
    named(
      joint(o, 0, r, 0, (b) => soccerBall(b, far, 0, 0, 0, r)),
      'roll',
    )
    return o
  }

/** Six metres of goalkeeper. He has not had lunch. */
export const keeper: Make = (far) => {
  const o = root()
  const lean = named(joint(o, 0, 0, 0), 'lean')
  const n = far ? 6 : 12
  const [shirt, skin] = ['#8ce04a', '#e6b48c']
  for (const s of [-1, 1])
    named(
      joint(lean, s * 0.7, 2.4, 0, (b) => {
        b.tube(INK, 0, 0, 0, 0.6, s * 0.1, -0.9, 0, 0.62, n)
        b.tube(skin, s * 0.1, -0.8, 0, 0.36, s * 0.16, -1.3, 0, 0.34, n)
        b.tube(CHALK, s * 0.16, -1.2, 0, 0.42, s * 0.2, -2, 0, 0.42, n)
        ball(b, RED, s * 0.2, -2.1, -0.3, 0.52, 0.34, n, 5)
      }),
      s < 0 ? 'legL' : 'legR',
    )
  joint(lean, 0, 2.2, 0, (b) => {
    lathe(
      b,
      (j) => (j < 1 ? INK : shirt),
      0,
      0,
      0,
      [
        [1.1, 0],
        [1.3, 0.4],
        [1.5, 1.6],
        [1.2, 2.3],
        [0.5, 2.6],
      ],
      n,
    )
    // His number, on the side that drivers see.
    if (!far) {
      b.box(INK, 0, 1.5, -1.42, 0.24, 1, 0.12)
      b.box(INK, -0.16, 1.86, -1.42, 0.3, 0.2, 0.12, { z: 0.6 })
    }
    ball(b, skin, 0, 3.5, 0, 1.02, 1, n, 8)
    eyes(b, far, 3.72, -0.82, 0.34, 0.22)
    for (const s of [-1, 1])
      b.box('#4a2f22', s * 0.36, 4.06, -0.9, 0.5, 0.16, 0.2, { z: -s * 0.3 })
    // A moustache worth every point.
    for (const s of [-1, 1])
      b.tube('#4a2f22', 0, 3.3, -1, 0.24, s * 0.8, 3.42, -0.85, 0.06, 6)
    ball(b, '#e89a80', 0, 3.52, -1.04, 0.2, undefined, 8, 5)
    lathe(
      b,
      '#4a2f22',
      0,
      3.86,
      0.1,
      [
        [1.04, 0],
        [0.8, 0.6],
        [0, 0.82],
      ],
      n,
    )
    lathe(
      b,
      RED,
      0,
      4.02,
      0.06,
      [
        [1.07, 0],
        [1.05, 0.22],
      ],
      n,
    )
  })
  for (const s of [-1, 1])
    named(
      joint(lean, s * 1.3, 4.3, 0, (b) => {
        b.tube(shirt, 0, 0, 0, 0.42, s * 1.1, 0.7, 0, 0.36, n)
        b.tube(skin, s * 1, 0.64, 0, 0.26, s * 1.7, 1.1, 0, 0.24, n)
        // Gloves like doors.
        ball(b, '#ff8a2e', s * 2.1, 1.5, -0.1, 0.78, 0.84, n, 6)
        if (!far)
          for (let i = 0; i < 4; i++)
            b.tube(
              '#ff8a2e',
              s * (1.7 + i * 0.3),
              2,
              -0.1,
              0.18,
              s * (1.65 + i * 0.42),
              2.7 - Math.abs(i - 1.5) * 0.2,
              -0.1,
              0.17,
              6,
            )
      }),
      s < 0 ? 'armL' : 'armR',
    )
  return o
}

/** A pitch with an attitude. */
export const pitch: Make = (far) => {
  const o = root()
  named(
    joint(o, 0, 1.2, 0, (b) => baseball(b, far, 0, 0, 0, 1.2)),
    'roll',
  )
  joint(o, 0, 1.2, 0, (b) => {
    // Angry eyebrows stay in front, whatever the ball does.
    for (const s of [-1, 1])
      b.box(INK, s * 0.42, 0.62, -1.16, 0.62, 0.16, 0.14, { z: s * 0.45 })
    eyes(b, far, 0.24, -1.12, 0.38, 0.24)
  })
  return o
}

/** Ketchup, mustard and relish: the race between the innings. */
export const sauces: Make = (far) => {
  const o = root()
  const n = far ? 7 : 14
  ;[
    ['#e5382f', '#ffffff', -2.4, 0],
    ['#ffc21f', '#7a4a16', 2.2, 0],
    ['#5fae3a', '#ffffff', 0, 2.9],
  ].forEach((spec, i) => {
    const [c, trim, z, x] = spec as [string, string, number, number]
    const one = named(joint(o, x * 0.3 - (i === 1 ? 0.7 : 0), 0, z), `run${i}`)
    joint(one, 0, 0.95, 0, (b) => {
      lathe(
        b,
        c,
        0,
        0,
        0,
        [
          [0.95, 0],
          [1.1, 0.3],
          [1.1, 1.9],
          [0.8, 2.3],
          [0.5, 2.5],
        ],
        n,
      )
      lathe(
        b,
        trim,
        0,
        2.5,
        0,
        [
          [0.56, 0],
          [0.5, 0.3],
          [0.14, 0.95],
          [0.1, 1.1],
        ],
        n,
      )
      // A label with a number, and a face over it.
      lathe(
        b,
        trim,
        0,
        0.35,
        0,
        [
          [1.13, 0],
          [1.13, 0.7],
        ],
        n,
      )
      eyes(b, far, 1.7, -0.98, 0.36, 0.26)
      if (!far) smile(b, 1.35, -1.1, 0.32, 0.1, INK)
      for (const s of [-1, 1]) {
        b.tube(c, s * 1, 1.4, 0, 0.16, s * 1.5, 0.9, -0.3, 0.14, 5)
        ball(b, '#ffffff', s * 1.55, 0.95, -0.5, 0.28, undefined, 7, 4)
      }
    })
    for (const s of [-1, 1])
      named(
        joint(one, s * 0.45, 1, 0, (b) => {
          b.tube(INK, 0, 0, 0, 0.16, 0, -0.75, 0, 0.14, 5)
          ball(b, '#ffffff', 0, -0.82, -0.16, 0.3, 0.2, 8, 4)
        }),
        s < 0 ? 'legL' : 'legR',
      )
  })
  return o
}

/** Fifteen metres of ash wood. Its joint turns on the post. */
export const bigBat: Make = (far) => {
  const o = root()
  const swing = named(joint(o, 0, 0, 0), 'swing')
  joint(swing, 0, 0, 0, (b) => {
    const n = far ? 7 : 16
    const from = b.pos.length
    lathe(
      b,
      (j) => (j < 3 ? '#2f68dc' : j === 6 ? GOLD : '#d9a25c'),
      0,
      -1.4,
      0,
      [
        [0.9, 0],
        [0.95, 0.5],
        [0.55, 0.9],
        [0.55, 4],
        [0.75, 7],
        [1.35, 11],
        [1.5, 11.5],
        [1.6, 14.6],
        [1.3, 16],
        [0, 16.3],
      ],
      n,
    )
    // Lie it down: the handle at the post, the thick end over the plate.
    b.rework(from, (v) => v.set(v.y, v.x, v.z))
    b.tube(ROYAL, 0, -1.9, 0, 1.5, 0, 1.5, 0, 1.3, n)
    if (far) return
    // It enjoys its work.
    eyes(b, false, 0.7, -1.3, 0.55, 0.4, 12.4)
  })
  return o
}

/** Tennis, but this ball has had enough. */
export const stray: Make = (far) => {
  const o = root()
  const n = far ? 9 : 18
  named(
    joint(o, 0, 1.5, 0, (b) => {
      ball(b, '#d6ee3a', 0, 0, 0, 1.5, undefined, n, n / 2)
      for (const s of [-1, 1])
        b.tube(
          '#ffffff',
          s * 0.75 - 0.06,
          0,
          0,
          1.33,
          s * 0.75 + 0.06,
          0,
          0,
          1.33,
          n,
          false,
        )
    }),
    'roll',
  )
  return o
}

/** Baseball bats. The other kind. */
export const bats: Make = (far) => {
  const o = root()
  for (let i = 0; i < 3; i++) {
    const one = named(
      joint(o, (i - 1) * 2.6, (i % 2) * 0.9, i * 1.5 - 1.5),
      `bat${i}`,
    )
    joint(one, 0, 0, 0, (b) => {
      const n = far ? 5 : 10
      const from = b.pos.length
      lathe(
        b,
        (j) => (j < 2 ? INK : '#c98d4a'),
        0,
        -1.6,
        0,
        [
          [0.2, 0],
          [0.12, 0.2],
          [0.14, 1.2],
          [0.36, 2.4],
          [0.4, 3],
          [0, 3.3],
        ],
        n,
      )
      b.rework(from, (v) => v.set(v.x, v.z, -v.y))
      eyes(b, far, 0.24, -1.4, 0.18, 0.16)
      if (!far)
        for (const s of [-1, 1])
          b.cone('#ffffff', s * 0.12, -0.42, -1.55, 0.06, 0.2, 4)
    })
    for (const s of [-1, 1])
      named(
        joint(one, s * 0.3, 0.1, -0.4, (b) => {
          const wing = [
            [0, 0],
            [s * 0.9, 0.5],
            [s * 2.3, 0.2],
            [s * 1.7, -0.35],
            [s * 1.1, -0.15],
            [s * 0.6, -0.5],
          ] as [number, number][]
          const from = b.pos.length
          plate(b, '#4a3a66', s > 0 ? [...wing].reverse() : wing, -0.05, 0.05)
          b.rework(from, (v) => v.set(v.x, v.z, -v.y))
        }),
        s < 0 ? 'wingL' : 'wingR',
      )
  }
  return o
}

/** A gull with a hot dog. It is not his hot dog. */
export const gull: Make = (far) => {
  const o = root()
  const n = far ? 6 : 11
  joint(o, 0, 0, 0, (b) => {
    b.tube('#ffffff', 0, 0, 1.2, 0.3, 0, 0.1, -0.6, 0.72, n)
    ball(b, '#ffffff', 0, 0.1, -0.6, 0.72, undefined, n, 6)
    ball(b, '#ffffff', 0, 0.7, -1.3, 0.56, undefined, n, 6)
    b.cone('#ffffff', 0, -0.1, 1.5, 0.4, 0.5, 5)
    eyes(b, far, 0.86, -1.7, 0.24, 0.16)
    b.tube('#ffa82e', 0, 0.62, -1.7, 0.2, 0, 0.5, -2.4, 0.08, 6)
    // Lunch.
    b.tube('#e2a85a', -0.9, 0.36, -2.36, 0.24, 0.9, 0.36, -2.36, 0.24, 7)
    b.tube('#c4452a', -1.05, 0.5, -2.36, 0.17, 1.05, 0.5, -2.36, 0.17, 7)
  })
  for (const s of [-1, 1])
    named(
      joint(o, s * 0.5, 0.3, -0.3, (b) => {
        const wing = [
          [0, 0.6],
          [s * 1.8, 0.7],
          [s * 3.6, -0.3],
          [s * 1.7, -0.6],
          [0, -0.7],
        ] as [number, number][]
        const from = b.pos.length
        plate(b, '#dfe7ee', s > 0 ? [...wing].reverse() : wing, -0.07, 0.07)
        b.rework(from, (v) => v.set(v.x, v.z, -v.y))
        b.box('#4a5266', s * 3.1, 0, 0.1, 0.9, 0.16, 0.5, { y: s * 0.3 })
      }),
      s < 0 ? 'wingL' : 'wingR',
    )
  return o
}

// ---- The creek --------------------------------------------------------

function duck(b: Bag, far: boolean, size: number, body: string, head: string) {
  const n = far ? 6 : 11
  const k = size
  ball(b, body, 0, 0.34 * k, 0.1 * k, 0.62 * k, 0.46 * k, n, 6)
  b.cone(body, 0, 0.5 * k, 0.72 * k, 0.24 * k, 0.4 * k, 5)
  ball(b, head, 0, 1.06 * k, -0.42 * k, 0.36 * k, undefined, n, 6)
  b.tube(head, 0, 0.5 * k, -0.3 * k, 0.3 * k, 0, 1 * k, -0.42 * k, 0.24 * k, n)
  b.box('#ff9a2e', 0, 1 * k, -0.84 * k, 0.34 * k, 0.1 * k, 0.36 * k)
  eyes(b, far, 1.16 * k, -0.68 * k, 0.17 * k, 0.09 * k)
}

/** Mother leads in a yellow vest, and holds up the sign. */
export const ducks: Make = (far) => {
  const o = root()
  const mum = named(
    joint(o, 0, 0, -2.4, (b) => {
      duck(b, far, 1.7, '#c9a06c', '#2f8f5a')
      for (const z of [0.6, 0])
        b.tube(
          '#e8ff3a',
          0,
          0.56,
          z,
          z ? 1.04 : 1.12,
          0,
          0.58,
          z - 0.45,
          z ? 1.12 : 1.02,
          far ? 7 : 12,
          false,
        )
      b.tube(WOOD, 1.2, 0.4, -0.4, 0.07, 1.2, 3.1, -0.4, 0.07, 5)
      b.tube(RED, 1.2, 3.5, -0.34, 0.95, 1.2, 3.5, -0.5, 0.95, 8)
      b.tube('#ffffff', 1.2, 3.5, -0.5, 0.78, 1.2, 3.5, -0.53, 0.78, 8)
      b.tube(RED, 1.2, 3.5, -0.53, 0.66, 1.2, 3.5, -0.56, 0.66, 8)
      b.box('#ffffff', 1.2, 3.5, -0.58, 0.9, 0.24, 0.05)
    }),
    'mum',
  )
  void mum
  for (let i = 0; i < 5; i++)
    named(
      joint(o, Math.sin(i * 2) * 0.3, 0, -0.6 + i * 1.1, (b) =>
        duck(b, far, i === 4 ? 0.62 : 0.8, '#ffdc3a', '#ffdc3a'),
      ),
      `d${i}`,
    )
  return o
}

/** A turtle that takes the underpass. */
export const turtle: Make = (far) => {
  const o = root()
  const n = far ? 8 : 14
  joint(o, 0, 0, 0, (b) => {
    lathe(
      b,
      (j, k) => ((j + k) % 2 ? '#4f9a4a' : '#7cc25a'),
      0,
      0,
      0.2,
      [
        [1.5, 0],
        [1.4, 0.5],
        [0.9, 1],
        [0, 1.2],
      ],
      n,
    )
    lathe(
      b,
      '#f0dca0',
      0,
      -0.35,
      0.2,
      [
        [0, 0],
        [1.2, 0.1],
        [1.5, 0.35],
      ],
      n,
    )
    ball(b, '#a8d86a', 0, 0.3, -1.8, 0.56, 0.5, n, 6)
    eyes(b, far, 0.5, -2.2, 0.26, 0.16)
    // Goggles and a snorkel.
    b.box('#ff5a7a', 0, 0.5, -2.1, 1.1, 0.16, 0.3)
    pipe(
      b,
      '#ff8a2e',
      [
        [0.5, 0.2, -2.2],
        [0.8, 0.3, -2],
        [0.75, 1.9, -1.7],
      ],
      0.1,
      6,
    )
  })
  for (const [i, x, z] of [
    [0, -1.2, -0.9],
    [1, 1.2, -0.9],
    [2, -1.1, 1.3],
    [3, 1.1, 1.3],
  ])
    named(
      joint(o, x, 0, z, (b) =>
        b.box('#a8d86a', Math.sign(x) * 0.6, 0, 0, 1.3, 0.2, 0.7, {
          y: Math.sign(x) * 0.4,
        }),
      ),
      `fin${i}`,
    )
  return o
}

export const crawdad: Make = (far) => {
  const o = root()
  const n = far ? 6 : 11
  const [c, dark] = ['#e8432e', '#c4301f']
  joint(o, 0, 0, 0, (b) => {
    for (let i = 0; i < 5; i++)
      ball(
        b,
        i % 2 ? dark : c,
        0,
        0.8,
        0.2 + i * 0.7,
        0.86 - i * 0.12,
        0.6 - i * 0.07,
        n,
        5,
      )
    for (const s of [-1, 0, 1])
      b.box(c, s * 0.5, 0.7, 3.4, 0.5, 0.14, 0.8, { y: s * 0.5 })
    b.tube(c, 0, 0.9, 0.2, 0.86, 0, 1, -1.2, 0.6, n)
    for (const s of [-1, 1]) {
      b.tube(dark, s * 0.32, 1.3, -1, 0.08, s * 0.4, 1.9, -1.2, 0.08, 4)
      ball(b, '#ffffff', s * 0.4, 2, -1.24, 0.24, undefined, 8, 5)
      ball(b, INK, s * 0.4, 2, -1.43, 0.12, undefined, 6, 4)
      if (!far)
        pipe(
          b,
          dark,
          [
            [s * 0.2, 1, -1.6],
            [s * 1, 1.8, -2.4],
            [s * 2.2, 1.5, -2.6],
          ],
          0.05,
          4,
        )
      for (let i = 0; i < 3; i++)
        b.tube(
          dark,
          s * 0.6,
          0.8,
          -0.4 + i * 0.7,
          0.1,
          s * 1.7,
          0,
          -0.5 + i * 0.9,
          0.05,
          4,
        )
    }
    // A very small sheriff's star.
    b.tube(GOLD, 0.3, 1.5, -1.24, 0.2, 0.3, 1.5, -1.32, 0.2, 5)
  })
  for (const s of [-1, 1]) {
    const arm = named(
      joint(o, s * 0.8, 1, -0.9, (b) =>
        b.tube(c, 0, 0, 0, 0.2, s * 0.9, 0.5, -1, 0.24, 6),
      ),
      s < 0 ? 'armL' : 'armR',
    )
    joint(arm, s * 0.95, 0.6, -1.1, (b) => {
      ball(b, c, 0, 0.2, -0.4, 0.62, 0.5, n, 6)
      b.tube(c, s * 0.26, 0.24, -0.7, 0.34, s * 0.1, 0.3, -1.7, 0.05, 6)
    })
    named(
      joint(arm, s * 0.8, 0.7, -1.6, (b) =>
        b.tube(dark, 0, 0.1, 0, 0.26, -s * 0.06, 0.14, -1, 0.05, 6),
      ),
      'claw',
    )
  }
  return o
}

/** A frog who was a prince, and preferred this. */
export const frog: Make = (far) => {
  const o = root()
  const n = far ? 7 : 12
  const [c, belly] = ['#5fbf3a', '#e4f2a0']
  joint(o, 0, 0, 0, (b) => {
    ball(b, c, 0, 0.9, 0.1, 1.1, 0.85, n, 7)
    ball(b, belly, 0, 0.75, -0.35, 0.86, 0.66, n, 6)
    for (const s of [-1, 1]) {
      ball(b, c, s * 0.55, 1.7, -0.4, 0.4, undefined, n, 5)
      ball(b, '#ffffff', s * 0.56, 1.78, -0.64, 0.27, undefined, 8, 5)
      ball(b, INK, s * 0.55, 1.78, -0.85, 0.13, 0.17, 6, 4)
    }
    b.box('#3f7a28', 0, 1.02, -1.02, 1.3, 0.09, 0.2)
    lathe(
      b,
      (_, k) => (k % 2 ? GOLD : '#ffdf6a'),
      0,
      1.75,
      0.05,
      [
        [0.42, 0],
        [0.5, 0.5],
      ],
      8,
    )
    for (let i = 0; i < 5; i++)
      b.cone(
        GOLD,
        Math.cos(i * 1.257) * 0.42,
        2.2,
        0.05 + Math.sin(i * 1.257) * 0.42,
        0.15,
        0.32,
        4,
      )
  })
  for (const s of [-1, 1])
    named(
      joint(o, s * 0.9, 0.6, 0.5, (b) => {
        ball(b, c, s * 0.2, 0, 0, 0.5, 0.42, n, 5)
        b.tube(c, s * 0.3, -0.2, 0.3, 0.2, s * 0.5, -0.45, -0.7, 0.14, 5)
        b.box(c, s * 0.52, -0.5, -0.9, 0.7, 0.12, 0.6)
      }),
      s < 0 ? 'legL' : 'legR',
    )
  return o
}

export const plank: Make = (far) => {
  const o = root()
  named(
    joint(o, 0, 0, 0, (b) => {
      b.box('#3fb4e0', 0, 0.5, 0, 4.4, 0.2, 5)
      for (const z of [-1.6, 0, 1.6]) b.box(CREAM, 0, 0.62, z, 4.2, 0.05, 0.5)
    }),
    'mat',
  )
  joint(o, 0, 0, 0, (b) => {
    // Four springs, squeezed under it.
    for (const s of [-1, 1])
      for (const z of [-1.4, 1.4])
        for (let i = 0; i < 3; i++)
          b.tube(
            i % 2 ? '#8f9aa6' : '#d5dce2',
            s * 1.5,
            i * 0.14,
            z,
            0.42,
            s * 1.5,
            i * 0.14 + 0.1,
            z,
            0.42,
            far ? 5 : 9,
            false,
          )
  })
  named(joint(o, 0, -0.6, 0, arrow), 'arrow')
  return o
}

// ---- The garden -------------------------------------------------------

export const scarecrow: Make = (far) => {
  const o = root()
  const n = far ? 6 : 11
  joint(o, 0, -1, 0, (b) => {
    b.tube(WOOD, 0, -0.4, 0, 0.2, 0, 2.6, 0, 0.18, 6)
    // Patched overalls.
    lathe(
      b,
      (j) => (j < 2 ? '#3f62a8' : '#d9482f'),
      0,
      1.2,
      0,
      [
        [0.6, 0],
        [0.7, 0.8],
        [0.72, 1.2],
        [0.5, 2],
        [0.2, 2.2],
      ],
      n,
    )
    b.box(GOLD, 0.3, 1.8, -0.62, 0.36, 0.36, 0.1)
    // Both arms out: they sweep the road.
    b.tube(WOOD, -2.5, 2.9, 0, 0.13, 2.5, 2.9, 0, 0.13, 5)
    b.tube('#d9482f', -1.9, 2.9, 0, 0.36, 1.9, 2.9, 0, 0.36, n)
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        b.tube(
          '#f0cf6a',
          s * 1.9,
          2.9,
          0,
          0.1,
          s * 2.6,
          2.9 + (i - 2) * 0.24,
          (i % 2) * 0.24 - 0.12,
          0.03,
          3,
        )
    ball(b, '#f0d9a0', 0, 4, 0, 0.66, 0.62, n, 7)
    eyes(b, far, 4.1, -0.56, 0.24, 0.15)
    b.cone('#ff8a2e', 0, 3.86, -0.7, 0.14, 0.3, 5)
    if (!far) smile(b, 3.8, -0.62, 0.26, 0.08, INK)
    lathe(
      b,
      '#c99a4a',
      0,
      4.36,
      0,
      [
        [1.3, 0],
        [0.7, 0.14],
        [0.62, 0.7],
        [0.3, 1.1],
        [0, 1.16],
      ],
      n,
    )
    lathe(
      b,
      RED,
      0,
      4.5,
      0,
      [
        [0.72, 0],
        [0.69, 0.24],
      ],
      n,
    )
    // A crow who is not impressed.
    ball(b, INK, 2, 3.5, 0, 0.3, 0.34, 7, 5)
    ball(b, INK, 2, 3.92, -0.1, 0.22, undefined, 7, 4)
    b.cone('#ffb02e', 2, 3.86, -0.4, 0.08, 0.2, 4)
  })
  return o
}

export const gourd: Make = (far) => {
  const o = root()
  const n = far ? 8 : 20
  named(
    joint(o, 0, 1.5, 0, (b) => {
      lathe(
        b,
        (_, k) => (k % 2 ? '#f58220' : '#e06c14'),
        0,
        -1.35,
        0,
        [
          [0.6, 0],
          [1.5, 0.5],
          [1.72, 1.3],
          [1.45, 2.2],
          [0.5, 2.6],
        ],
        n,
      )
      b.tube('#5f8a3a', 0, 1.2, 0, 0.26, 0.24, 1.9, 0, 0.16, 6)
      // The face goes round and round. It feels fine.
      b.glow = 0.6
      for (const s of [-1, 1])
        plate(
          b,
          '#ffe04a',
          [
            [s * 0.55 - 0.3, 0.2],
            [s * 0.55 + 0.3, 0.2],
            [s * 0.55, 0.75],
          ],
          -1.78,
          -1.4,
        )
      plate(
        b,
        '#ffe04a',
        [
          [-0.8, -0.2],
          [0.8, -0.2],
          [0.4, -0.65],
          [-0.4, -0.65],
        ],
        -1.78,
        -1.4,
      )
      b.glow = 0
    }),
    'roll',
  )
  return o
}

/** Sage, the roadrunner, is never late. */
export const sage: Make = (far) => {
  const o = root()
  const n = far ? 6 : 11
  const [c, light] = ['#7a9a6a', '#dfe8c8']
  const body = named(
    joint(o, 0, 1.2, 0, (b) => {
      b.tube(c, 0, 0.5, 0.7, 0.4, 0, 0.7, -0.5, 0.56, n)
      ball(b, light, 0, 0.62, -0.5, 0.57, undefined, n, 6)
      // The tail balances the rest.
      for (let i = -1; i <= 1; i++)
        b.box(i ? '#5f8052' : '#8fb07e', i * 0.16, 0.9, 1.7, 0.24, 0.1, 2, {
          x: 0.45,
          y: i * 0.14,
        })
      b.tube(c, 0, 0.8, -0.6, 0.3, 0, 1.7, -1.1, 0.22, n)
      ball(b, c, 0, 1.85, -1.2, 0.38, undefined, n, 6)
      eyes(b, far, 1.96, -1.42, 0.2, 0.16)
      b.tube('#4a5266', 0, 1.82, -1.5, 0.13, 0, 1.76, -2.3, 0.04, 5)
      for (let i = 0; i < 3; i++)
        b.box('#4a6a44', 0, 2.24 + i * 0.05, -1.1 + i * 0.22, 0.09, 0.6, 0.2, {
          x: 0.5 + i * 0.25,
        })
      // A scarf in gold.
      b.tube(GOLD, 0, 1.24, -0.85, 0.34, 0, 1.42, -0.95, 0.32, n)
      b.box(GOLD, 0.2, 1.35, 0.1, 0.24, 0.08, 1.4, { x: 0.12 })
    }),
    'body',
  )
  void body
  for (const s of [-1, 1])
    named(
      joint(o, s * 0.24, 1.6, 0.1, (b) => {
        b.tube('#ffb02e', 0, 0, 0, 0.1, 0, -0.8, 0.2, 0.07, 5)
        b.tube('#ffb02e', 0, -0.8, 0.2, 0.07, 0, -1.55, -0.1, 0.07, 5)
        b.box('#ffb02e', 0, -1.55, -0.34, 0.34, 0.08, 0.6)
      }),
      s < 0 ? 'legL' : 'legR',
    )
  return o
}

export const beachball: Make = (far) => {
  const o = root()
  const n = far ? 8 : 18
  named(
    joint(o, 0, 1.9, 0, (b) => {
      ball(
        b,
        (_, k) =>
          [RED, CHALK, ROYAL, CHALK, GOLD, CHALK][Math.floor((k / n) * 6) % 6],
        0,
        0,
        0,
        1.9,
        undefined,
        n,
        far ? 5 : 10,
      )
      for (const s of [-1, 1])
        b.tube(CHALK, 0, s * 1.8, 0, 0.36, 0, s * 1.93, 0, 0.3, 8)
    }),
    'roll',
  )
  return o
}

// ---- Those who only watch ---------------------------------------------

/** The umpire stands on second base. Its word is final. */
export const squirrel: Make = (far) => {
  const o = root()
  const n = far ? 6 : 11
  const [fur, light] = ['#b5673a', '#f0d2a8']
  joint(o, 0, 0, 0, (b) => {
    ball(b, fur, 0, 1.3, 0, 0.95, 1.2, n, 7)
    ball(b, NAVY, 0, 1.45, -0.2, 0.92, 0.9, n, 6)
    for (const s of [-1, 1]) b.box(INK, s * 0.4, 0.18, -0.4, 0.5, 0.36, 1)
    pipe(
      b,
      fur,
      [
        [0, 0.5, 0.8],
        [0, 1.2, 1.9],
        [0, 2.8, 2],
        [0, 3.6, 1.2],
      ],
      (u) => 0.45 + Math.sin(u * 3) * 0.42,
      far ? 5 : 9,
    )
  })
  const head = named(
    joint(o, 0, 2.7, -0.1, (b) => {
      ball(b, fur, 0, 0.1, 0, 0.78, 0.7, n, 7)
      ball(b, light, 0, -0.12, -0.56, 0.36, 0.28, n, 5)
      ball(b, INK, 0, 0.02, -0.9, 0.11, undefined, 6, 4)
      eyes(b, far, 0.26, -0.62, 0.28, 0.17)
      for (const s of [-1, 1]) b.cone(fur, s * 0.46, 0.6, 0.1, 0.22, 0.5, 5)
      b.box('#ffffff', 0, -0.4, -0.82, 0.24, 0.24, 0.06)
      // A mask that is a size too big, pushed up.
      lathe(
        b,
        INK,
        0,
        0.56,
        -0.05,
        [
          [0.74, 0],
          [0.5, 0.36],
          [0, 0.46],
        ],
        n,
      )
      b.box(INK, 0, 0.6, -0.84, 0.8, 0.08, 0.6)
    }),
    'head',
  )
  void head
  for (const s of [-1, 1])
    named(
      joint(o, s * 0.8, 1.9, -0.1, (b) => {
        b.tube(NAVY, 0, 0, 0, 0.26, s * 0.8, 0, 0, 0.2, n)
        ball(b, fur, s * 1.05, 0, 0, 0.26, undefined, 7, 5)
      }),
      s < 0 ? 'armL' : 'armR',
    )
  return o
}

/** One row of the crowd's wave: `n` columns, each a joint of its own. */
export const waver =
  (columns: number, seed: number): Make =>
  (far) => {
    const o = root()
    for (let i = 0; i < columns; i++)
      named(
        joint(o, 0, 0, 0, (b) => {
          for (let r = 0; r < 3; r++) {
            const from = b.pos.length
            const k = seed + i * 7 + r * 31
            if (far) {
              const c = fanLooks(k)
              b.box(c.shirt, 0, 0.6, 0, 0.7, 1, 0.5)
              b.box(c.skin!, 0, 1.45, 0, 0.5, 0.5, 0.5)
            } else {
              const looks = { ...fanLooks(k), arms: [2.8, 2.8] as const }
              crowdMan(b, looks, k)
            }
            b.rework(from, (v) =>
              v.set(v.x * 1.5, v.y * 1.5 + r * 1.3, v.z * 1.5 - r * 2),
            )
          }
        }),
        `c${i}`,
      )
    return o
  }

function crowdMan(b: Bag, o: ReturnType<typeof fanLooks>, k: number) {
  lathe(
    b,
    o.shirt,
    0,
    0,
    0,
    [
      [0.3, 0],
      [0.34, 0.6],
      [0.14, 0.95],
    ],
    6,
  )
  ball(b, o.skin!, 0, 1.25, 0, 0.32, undefined, 8, 5)
  lathe(
    b,
    hash(k) > 0.4 ? o.trim! : o.hair!,
    0,
    1.3,
    -0.03,
    [
      [0.34, 0],
      [0.27, 0.2],
      [0, 0.32],
    ],
    7,
  )
  for (const s of [-1, 1]) {
    b.tube(o.skin!, s * 0.3, 0.8, 0, 0.08, s * 0.5, 1.75, 0, 0.09, 4)
    b.box(s > 0 ? GOLD : ROYAL, s * 0.52, 1.9, 0, 0.3, 0.3, 0.3)
  }
}

/** Eight players, four tunes. */
export const band: Make = (far) => {
  const o = root()
  for (let i = 0; i < 8; i++) {
    const one = named(
      joint(o, ((i % 4) - 1.5) * 3.4, 0, Math.floor(i / 4) * 3.6),
      `m${i}`,
    )
    joint(one, 0, 0, 0, (b) => {
      const from = b.pos.length
      person(b, far, {
        ...fanLooks(i + 40),
        shirt: i % 2 ? ROYAL : GOLD,
        legs: '#ffffff',
        style: 'none',
        arms: [1.2, 1.2],
      })
      lathe(
        b,
        i % 2 ? GOLD : ROYAL,
        0,
        1.76,
        0,
        [
          [0.34, 0],
          [0.36, 0.5],
          [0, 0.52],
        ],
        far ? 5 : 9,
      )
      b.cone('#ffffff', 0, 2.26, 0, 0.1, 0.5, 5)
      if (i % 4 === 0) {
        // The big drum.
        b.tube(RED, 0, 0.95, 0.35, 0.62, 0, 0.95, 0.85, 0.62, far ? 7 : 14)
        b.tube(CREAM, 0, 0.95, 0.86, 0.56, 0, 0.95, 0.9, 0.56, far ? 7 : 14)
      } else if (i % 4 === 3) {
        // The sousaphone, too large for its owner.
        hoop(b, '#ffd24a', 0, 1.3, 0, 0.72, 0.16, 0.2, far ? 7 : 14)
        b.tube('#ffd24a', 0, 1.9, -0.2, 0.14, 0, 2.7, -0.1, 0.2, 7)
        b.tube(
          '#ffd24a',
          0,
          2.7,
          -0.1,
          0.2,
          0,
          2.95,
          0.3,
          0.72,
          far ? 7 : 12,
          false,
        )
      } else {
        b.tube('#ffd24a', 0, 1.36, 0.36, 0.05, 0, 1.4, 1, 0.06, 5)
        b.tube('#ffd24a', 0, 1.4, 1, 0.06, 0, 1.42, 1.24, 0.26, 8, false)
      }
      b.rework(from, (v) => v.set(-v.x * 1.7, v.y * 1.7, -v.z * 1.7))
    })
  }
  return o
}

/** Four bars that change places as the drivers do. */
export const ranks =
  (colors: readonly string[]): Make =>
  () => {
    const o = root()
    colors.forEach((c, i) =>
      named(
        joint(o, 0, 0, 0, (b) => {
          b.glow = 0.8
          b.box(c, 4.6, 0, 0, 8.4, 1.9, 0.3)
          b.glow = 0.2
          // A kart, seen from the side.
          b.box('#ffffff', 10.6, -0.3, 0.1, 2.6, 0.6, 0.3)
          b.box('#ffffff', 10.2, 0.4, 0.1, 0.9, 0.9, 0.3)
          for (const x of [9.8, 11.4]) b.box(INK, x, -0.7, 0.3, 0.7, 0.7, 0.2)
          // Marks for those who see no colours.
          for (let k = 0; k <= i; k++)
            b.box('#ffffff', 1.4 + k * 0.9, 0, 0.16, 0.44, 1, 0.2)
          b.glow = 0
        }),
        `r${i}`,
      ),
    )
    return o
  }

/** Hot-air balloons with nothing on their minds. */
export const balloons =
  (draw: (b: Bag, far: boolean, n: number) => void): Make =>
  (far) => {
    const o = root()
    for (let i = 0; i < 4; i++)
      named(
        joint(o, 0, 0, 0, (b) => draw(b, far, i)),
        `b${i}`,
      )
    return o
  }

/** Goldfish that somebody set free. They did well. */
export const shoal: Make = (far) => {
  const o = root()
  for (let i = 0; i < 9; i++)
    named(
      joint(o, 0, 0, 0, (b) => {
        const c = ['#ff8a1e', '#ffb42e', '#ff6a3a'][i % 3]
        ball(b, c, 0, 0, 0, 0.34, 0.42, far ? 5 : 8, far ? 3 : 6)
        b.tube(c, 0, 0, 0.1, 0.36, 0, 0, 0.8, 0.06, far ? 4 : 7)
        // A veil of a tail, upright, and a fin on top.
        const from = b.pos.length
        plate(
          b,
          '#ffd48a',
          [
            [0.6, 0],
            [1.4, 0.55],
            [1.2, 0],
            [1.4, -0.55],
          ],
          -0.03,
          0.03,
        )
        plate(
          b,
          '#ffd48a',
          [
            [-0.2, 0.36],
            [0.4, 0.7],
            [0.5, 0.2],
          ],
          -0.03,
          0.03,
        )
        b.rework(from, (v) => v.set(-v.z, v.y, v.x))
        if (!far) eyes(b, false, 0.1, -0.24, 0.2, 0.1)
      }),
      `f${i}`,
    )
  return o
}
