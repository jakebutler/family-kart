// The inside of four cardboard boxes, after a rainy week and a new set of pens.
import { put, sampleAt } from '../../course'
import { type Bag, hash, KIND } from '../../mesh'
import { ball } from '../../shapes'
import type { Draw, Stage } from '../../stage'
import { chalk, prop, trail, trinket } from './draw'
import { CHALK, GOLD, INK, RED, ROYAL } from './palette'
import { star, words } from './room'

const { sin, cos, PI } = Math
type P = readonly [number, number]

const PENS = ['#1f6fe0', '#e5243a', '#1f9a56', '#8d5be0', '#ff6a1f', INK]

/** One line of a felt pen, a little unsteady. */
const line = (b: Bag, c: string, pts: readonly P[], w = 0.11) => {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[x, y], [u, v]] = [pts[i], pts[i + 1]]
    const long = Math.hypot(u - x, v - y)
    if (long < 1e-3) continue
    b.box(c, (x + u) / 2, (y + v) / 2, 0.02, long + w * 0.7, w, 0.03, {
      z: Math.atan2(v - y, u - x),
    })
  }
}
const loop = (x: number, y: number, rx: number, ry = rx, n = 16): P[] =>
  Array.from({ length: n + 1 }, (_, i): P => {
    const a = (i / n) * PI * 2
    const q = 1 + 0.05 * sin(i * 2.3 + x)
    return [x + cos(a) * rx * q, y + sin(a) * ry * q]
  })

type Doodle = (b: Bag) => void

const house: Doodle = (b) => {
  line(b, PENS[1], [
    [-1.3, 0],
    [-1.3, 1.7],
    [1.3, 1.7],
    [1.3, 0],
    [-1.3, 0],
  ])
  line(
    b,
    PENS[1],
    [
      [-1.6, 1.7],
      [0, 2.9],
      [1.6, 1.7],
    ],
    0.15,
  )
  line(b, PENS[0], [
    [-0.3, 0],
    [-0.3, 0.9],
    [0.3, 0.9],
    [0.3, 0],
  ])
  for (const x of [-0.85, 0.85]) line(b, PENS[4], loop(x, 1.1, 0.26, 0.26, 8))
  line(
    b,
    INK,
    Array.from({ length: 12 }, (_, i): P => [
      0.8 + 0.14 * i + 0.2 * cos(i),
      2.6 + i * 0.1 + 0.22 * sin(i),
    ]),
    0.08,
  )
}
const family: Doodle = (b) => {
  const list: [number, number, string, string][] = [
    [-3, 1.7, PENS[0], 'JED'],
    [-1.6, 1.55, PENS[1], 'MUM'],
    [-0.4, 1.2, PENS[2], 'EM'],
    [0.7, 1, PENS[3], 'EL'],
    [1.7, 0.8, PENS[4], 'EV'],
    [3, 0.6, INK, 'DOG'],
  ]
  for (const [x, h, c, name] of list) {
    if (name === 'DOG') {
      line(b, c, [
        [x - 0.7, 0],
        [x - 0.6, h],
        [x + 0.6, h],
        [x + 0.7, 0],
      ])
      line(b, c, loop(x + 0.8, h + 0.2, 0.34, 0.28, 10))
      line(b, c, [
        [x - 0.6, h],
        [x - 1, h + 0.6],
      ])
    } else {
      line(b, c, [
        [x - 0.3, 0],
        [x, h * 0.45],
        [x + 0.3, 0],
      ])
      line(b, c, [
        [x, h * 0.45],
        [x, h * 0.85],
      ])
      line(b, c, [
        [x - 0.5, h * 0.82],
        [x, h * 0.64],
        [x + 0.5, h * 0.86],
      ])
      line(b, c, loop(x, h + 0.16, 0.3, 0.3, 12))
      for (const e of [-0.1, 0.1])
        b.box(c, x + e, h + 0.22, 0.03, 0.07, 0.07, 0.04)
      line(
        b,
        c,
        [
          [x - 0.13, h + 0.08],
          [x, h],
          [x + 0.13, h + 0.08],
        ],
        0.06,
      )
    }
    words(b, name, x, -0.62, 0.02, 0.36, c, 0.04)
  }
}
const rocket: Doodle = (b) => {
  line(
    b,
    PENS[0],
    [
      [-0.6, 0],
      [-0.7, 1.6],
      [0, 3],
      [0.7, 1.6],
      [0.6, 0],
      [-0.6, 0],
    ],
    0.14,
  )
  line(b, PENS[1], [
    [-0.65, 0.8],
    [-1.4, -0.2],
    [-0.6, 0],
  ])
  line(b, PENS[1], [
    [0.65, 0.8],
    [1.4, -0.2],
    [0.6, 0],
  ])
  line(b, PENS[4], loop(0, 1.6, 0.32))
  line(
    b,
    GOLD,
    [
      [-0.45, -0.1],
      [-0.3, -1],
      [0, -0.4],
      [0.3, -1.2],
      [0.45, -0.1],
    ],
    0.16,
  )
  for (const [x, y] of [
    [-2, 2],
    [1.8, 2.7],
    [2.1, 0.8],
    [-1.8, 0.7],
  ])
    star(b, x, y, 0, 0.3, GOLD, 0.03)
}
const dino: Doodle = (b) => {
  line(
    b,
    PENS[2],
    [
      [-3, 0.5],
      [-2, 0.9],
      [-1.2, 1.7],
      [0, 2],
      [0.8, 1.9],
      [1.1, 3],
      [1.5, 3.7],
      [2.5, 3.6],
      [2.6, 3.1],
      [1.8, 2.9],
      [1.7, 1.4],
      [1.1, 0.9],
      [1.1, 0],
      [0.7, 0],
      [0.6, 0.7],
      [-0.6, 0.7],
      [-0.7, 0],
      [-1.1, 0],
      [-1.2, 0.8],
      [-3, 0.5],
    ],
    0.14,
  )
  for (let i = 0; i < 6; i++)
    line(b, PENS[4], [
      [-1.7 + i * 0.46, 1.35 + (i < 2 ? i * 0.35 : 0.6)],
      [-1.5 + i * 0.46, 2.3 + (i % 2) * 0.2],
      [-1.26 + i * 0.46, 1.6 + (i < 1 ? 0 : 0.4)],
    ])
  b.box(INK, 1.8, 3.42, 0.03, 0.14, 0.14, 0.04)
  words(b, 'RAAH', 4, 3.1, 0.02, 0.7, PENS[1], 0.04)
}
const fish: Doodle = (b) => {
  for (let k = 0; k < 3; k++) {
    const [x, y, c] = [k * 1.9 - 1.9, (k % 2) * 0.9, PENS[(k + 3) % 5]]
    line(b, c, loop(x, y, 0.75, 0.42, 14))
    line(b, c, [
      [x - 0.7, y],
      [x - 1.2, y + 0.4],
      [x - 1.2, y - 0.4],
      [x - 0.7, y],
    ])
    b.box(INK, x + 0.4, y + 0.1, 0.03, 0.1, 0.1, 0.04)
  }
}
const sums: Doodle = (b) => {
  words(b, '2+2=5', 0, 0.9, 0.02, 0.8, PENS[0], 0.04)
  words(b, 'NO ELIZA', 0, 0, 0.02, 0.5, PENS[1], 0.04)
}
const score: Doodle = (b) => {
  ;['EMERSON', 'ELIZA', 'EVERLYN', 'JED'].forEach((n, i) => {
    words(b, n, -1.4, 2.4 - i * 0.75, 0.02, 0.46, PENS[i], 0.04)
    for (let k = 0; k < [6, 5, 7, 1][i]; k++)
      line(
        b,
        INK,
        k % 5 === 4
          ? [
              [0.6 + (k - 4) * 0.2, 2.45 - i * 0.75],
              [0.6 + k * 0.2, 2.85 - i * 0.75],
            ]
          : [
              [0.6 + k * 0.2, 2.42 - i * 0.75],
              [0.62 + k * 0.2, 2.88 - i * 0.75],
            ],
        0.07,
      )
  })
}
/** Hands in poster paint, all the way up to where they reach. */
const hands: Doodle = (b) => {
  for (let k = 0; k < 7; k++) {
    const [x, y, c, q] = [
      k * 0.95 - 2.9,
      hash(k * 3) * 1.3,
      [RED, ROYAL, GOLD, '#2fae5e', '#ff7fb0'][k % 5],
      0.7 + hash(k) * 0.5,
    ]
    b.tube(c, x, y, 0, 0.3 * q, x, y, 0.04, 0.3 * q, 12)
    for (let j = 0; j < 5; j++) {
      const a = j === 4 ? 0.1 : 0.9 + j * 0.42
      b.box(
        c,
        x + cos(a) * 0.46 * q,
        y + sin(a) * 0.46 * q,
        0.02,
        0.4 * q,
        0.13 * q,
        0.04,
        { z: a },
      )
    }
  }
}
/** What the makers of the box have to say. */
const print: Doodle = (b) => {
  const ink = '#7a4a22'
  line(
    b,
    ink,
    [
      [-3.6, -0.4],
      [3.6, -0.4],
      [3.6, 3.2],
      [-3.6, 3.2],
      [-3.6, -0.4],
    ],
    0.14,
  )
  words(b, 'FRAGILE', 0.7, 1.9, 0.02, 0.9, ink, 0.04)
  words(b, 'THIS SIDE UP', 0.7, 1, 0.02, 0.44, ink, 0.04)
  for (const x of [-3, -2.3]) {
    line(
      b,
      ink,
      [
        [x, 0.9],
        [x, 2.7],
      ],
      0.18,
    )
    line(
      b,
      ink,
      [
        [x - 0.3, 2.3],
        [x, 2.8],
        [x + 0.3, 2.3],
      ],
      0.16,
    )
  }
  for (let i = 0; i < 26; i++)
    b.box(ink, -1.4 + i * 0.17, 0.3, 0.02, 0.04 + 0.08 * hash(i), 0.76, 0.03)
}

/** Round and glossy, five for good work. */
const sticker = (b: Bag, x: number, y: number, r: number, k: number) => {
  b.kind = KIND.gloss
  const c = [GOLD, '#ff7fb0', '#7fd0f4', '#8fe08a', '#ff9a4a'][k % 5]
  b.tube('#ffffff', x, y, 0, r * 1.14, x, y, 0.04, r * 1.14, 18)
  b.tube(c, x, y, 0, r, x, y, 0.07, r, 18)
  if (k % 3 === 1) star(b, x, y, 0.07, r * 0.66, '#ffffff', 0.03)
  else {
    for (const e of [-1, 1])
      b.tube(
        INK,
        x + e * r * 0.32,
        y + r * 0.22,
        0.06,
        r * 0.12,
        x + e * r * 0.32,
        y + r * 0.22,
        0.1,
        r * 0.12,
        8,
      )
    line(
      b,
      INK,
      Array.from({ length: 7 }, (_, i): P => {
        const a = PI + (i / 6) * PI
        return [x + cos(a) * r * 0.5, y + sin(a) * r * 0.42 - r * 0.04]
      }),
      r * 0.12,
    )
  }
  b.kind = KIND.fabric
}

const MURAL: [
  s: number,
  side: number,
  up: number,
  draw: Doodle,
  size: number,
][] = [
  [196.6, -1, 2.6, house, 1],
  [203.4, -1, 1.5, family, 1],
  [208, -1, 4.4, fish, 0.8],
  [212.2, -1, 1.1, dino, 1.05],
  [218.8, -1, 2.6, score, 1],
  [224, -1, 2.4, rocket, 1.05],
  [196.8, 1, 1.2, print, 0.9],
  [202.6, 1, 4.9, sums, 0.8],
  [207.6, 1, 1.3, rocket, 1.2],
  [212, 1, 1, hands, 1],
  [217.4, 1, 3.8, fish, 1],
  [222.8, 1, 1.4, family, 0.95],
]

/** The boxes are wider at the door of the room: metres from the middle. */
export const boxHalf = (stage: Stage, s: number) =>
  sampleAt(stage.track, s).leftW + 0.72

/** A place on the wall of a box, `off` metres before it, and how it faces. */
export function onBox(stage: Stage, s: number, side: number, off: number) {
  const spot = (at: number) => {
    const o = { x: 0, y: 0, z: 0 }
    put(sampleAt(stage.track, at), side * (boxHalf(stage, at) - off), 0, o)
    return o
  }
  const [a, z] = [spot(s - 1), spot(s + 1)]
  const plain = sampleAt(stage.track, s).yaw + (side * PI) / 2
  const along = Math.atan2(z.z - a.z, z.x - a.x)
  // Along the wall one way or the other, whichever looks into the box.
  const yaw = cos(along - plain) > 0 ? along : along + PI
  return { ...spot(s), yaw }
}

/** `high` is where the lid is. */
export function boxArt(stage: Stage, high: number) {
  const wall = (s: number, side: number, up: number, draw: Draw, scale = 1) => {
    const p = onBox(stage, s, side, 0.07)
    prop(stage, s, p.x, p.y + up, p.z, p.yaw, draw, scale)
  }
  for (const [s, side, up, draw, size] of MURAL)
    wall(
      s,
      side,
      up,
      (b, far) => {
        if (far) return
        b.kind = KIND.fabric
        draw(b)
        b.kind = KIND.plain
      },
      size,
    )
  // Grass along the foot of every wall, clouds under the lid, and stickers.
  for (const side of [-1, 1])
    for (let s = 194.5; s < 225; s += 3)
      wall(s, side, 0, (b, far) => {
        if (far) return
        b.kind = KIND.fabric
        line(
          b,
          '#2fa04a',
          Array.from({ length: 13 }, (_, i): P => [
            -1.5 + i * 0.25,
            i % 2 ? 0.28 : 0.75 + 0.25 * hash(i + s),
          ]),
          0.1,
        )
        const k = Math.round(s * 7 + side)
        if (k % 3 === 0)
          line(
            b,
            '#3f8fe8',
            [
              ...loop(-0.7, 7, 0.5, 0.36, 9),
              ...loop(0.1, 7.2, 0.6, 0.5, 9),
              ...loop(0.9, 7, 0.5, 0.36, 9),
            ],
            0.1,
          )
        if (k % 2)
          sticker(b, 1.1 * hash(k) - 0.5, 3.6 + 2.6 * hash(k * 3), 0.42, k)
        b.kind = KIND.plain
      })
  // Parcel tape over every seam, and over some that are none.
  for (const [s, side, up, long, turn] of [
    [195, -1, 6.6, 5, 0.06],
    [201, 1, 6.9, 6, -0.04],
    [209.5, -1, 3.8, 1.6, 1.5],
    [209.5, 1, 5.4, 4, 0.3],
    [214, -1, 6.8, 4.4, -0.1],
    [218, 1, 6.4, 5, 0.08],
    [221, -1, 5.4, 3, 0.5],
  ])
    wall(s, side, up, (b) => {
      b.kind = KIND.tape
      b.box('#e2c98c', 0, 0, 0.02, long, 0.8, 0.03, { z: turn })
      b.kind = KIND.plain
    })
  // The road is drawn on the floor with the thickest pen in the house.
  for (const side of [-1, 1])
    trail(
      stage,
      194,
      225,
      (s) => side * 5.2 + 0.24 * sin(s * 1.3 + side),
      0.34,
      PENS[0],
      { kind: KIND.fabric, far: true, step: 0.8 },
    )
  for (let s = 195.5, k = 0; s < 224; s += 3.4, k++)
    trail(stage, s, s + 1.7, () => 0.2 * sin(k * 2.1), 0.36, PENS[1], {
      kind: KIND.fabric,
      far: true,
      step: 0.8,
    })
  chalk(stage, 199, 0, (b) => {
    const from = b.pos.length
    words(b, 'GO GO GO', 0, 0, 0.5, 0.9, PENS[3], 0.1)
    b.rework(from, (v) => (v.y *= 1.8))
  })
  // The label it came with.
  chalk(
    stage,
    213.4,
    2.9,
    (b) => {
      b.box(CHALK, 0, 0, 0.2, 4, 2.7, 0.1)
      words(b, 'TO: ROSEMARY ROW', 0, 0.55, 0.5, 0.36, INK, 0.1)
      words(b, 'FROM: N. POLE', -0.2, 0, 0.5, 0.36, INK, 0.1)
      for (let i = 0; i < 18; i++)
        b.box(INK, -1.5 + i * 0.17, -0.8, 0.5, 0.05 + 0.07 * hash(i), 0.66, 0.1)
    },
    0.14,
  )
  // Somebody walked over it while the paint was wet. Four feet, no manners.
  for (let k = 0; k < 13; k++) {
    const s = 203 + k * 1.05
    const p = stage.onRoad(
      s,
      -2.8 + 1.4 * sin(k * 0.5) + (k % 2 ? 0.32 : -0.32),
    )
    trinket(stage, s, p.x, p.y + 0.035, p.z, p.yaw, (b) => {
      b.kind = KIND.fabric
      b.tube('#ff6a9a', 0, 0, 0.1, 0.24, 0, 0.012, 0.1, 0.24, 10)
      for (const x of [-0.24, 0, 0.24])
        b.tube(
          '#ff6a9a',
          x,
          0,
          -0.2 + Math.abs(x) * 0.3,
          0.1,
          x,
          0.012,
          -0.2 + Math.abs(x) * 0.3,
          0.1,
          8,
        )
    })
  }
  // Fairy lights, pushed through the lid with a pencil.
  const HUES = ['#ff5a4a', '#ffd23c', '#4fe08a', '#5ab4ff', '#ff8fd0']
  for (let s = 194.6, k = 0; s < 225; s += 1.5, k++)
    for (const side of [-1, 0, 1]) {
      const p = stage.onRoad(s, side * 4.6 + 0.8 * sin(k * 0.9 + side))
      prop(stage, s, p.x, p.y + high - 0.1, p.z, 0, (b, far) => {
        if (far && k % 2) return
        b.kind = KIND.bulb
        b.glow = 0.9
        b.phase = (k % 5) / 10
        ball(
          b,
          HUES[(k + side + 5) % 5],
          0,
          -0.24,
          0,
          0.17,
          0.24,
          far ? 5 : 10,
          far ? 3 : 7,
        )
        b.glow = b.phase = 0
      })
    }
  for (let s = 196, k = 0; s < 225; s += 5, k++) {
    const p = stage.onRoad(s, k % 2 ? 3 : -3)
    stage.lamps.add(p.x, p.y + 6.6, p.z, k % 2 ? '#ffc07a' : '#ffd8b0', 11, 1)
  }
}
