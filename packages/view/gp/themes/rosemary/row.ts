// Rosemary Row: a cardboard tunnel, the neighbour's garage with its machine,
// and a street party that got out of hand.
import { person, type PersonOpts } from '../../people'
import { type Bag, hash, ink, KIND, noise2 } from '../../mesh'
import { ball, hang, lathe, pipe, plate } from '../../shapes'
import { PLANTS } from '../../foliage'
import { type Draw, Grove, type Stage } from '../../stage'
import { bunting, car, type CarLook } from '../../town'
import { sampleAt, put } from '../../course'
import { chalk, face, halo, patch, prop, sheet } from './draw'
import { R } from './layout'
import { lettering, star, words } from './room'
import { BULBS, crooked, glazing, hip } from './models'
import { penguin, rex, snowman } from './inflated'
import { CHALK, CREAM, GOLD, INK, PARTY, RED, ROYAL } from './palette'

const { sin, cos, PI, max } = Math
const BRASS = '#d9a441'
const COPPER = '#c8743c'

/** The three managers, and those who let them. */
export const KIN: Record<string, PersonOpts> = {
  jed: {
    who: 'dad',
    size: 1.05,
    skin: '#e8b893',
    hair: '#2f5fa8',
    shirt: '#3aa85c',
    pants: '#35507e',
  },
  theresa: {
    who: 'dress',
    size: 0.98,
    skin: '#f4d0b2',
    hair: '#7a4a2a',
    shirt: '#25b5b0',
    pants: '#fff0dc',
  },
  emerson: {
    who: 'runner',
    size: 0.76,
    skin: '#f4d0b2',
    hair: '#8a5a34',
    shirt: '#ffc531',
    pants: '#35507e',
  },
  eliza: {
    who: 'tail',
    size: 0.7,
    skin: '#f4d0b2',
    hair: '#b87a3c',
    shirt: '#ff7fb0',
    pants: '#5a8fd8',
  },
  everlyn: {
    who: 'curls',
    size: 0.62,
    skin: '#f4d0b2',
    hair: '#d9a94f',
    shirt: '#8d6be0',
    pants: '#f07a9a',
  },
}

type P = readonly [number, number, number]

/** A point `lat` metres across and `up` over the road. */
const spot = (stage: Stage, s: number, lat: number, up: number): P => {
  const o = { x: 0, y: 0, z: 0 }
  put(sampleAt(stage.track, s), lat, up, o)
  return [o.x, o.y, o.z]
}

// ---- The cardboard tunnel --------------------------------------------------------

/** Four boxes with the bottoms cut out. The artists were six, five and three. */
function tunnel(stage: Stage) {
  const [half, high] = [7.5, 8.2]
  const boxes = [
    [R.duct[0], 201, '#c8995f'],
    [201, 209.5, '#bd8b52'],
    [209.5, 218, '#cda26a'],
    [218, R.duct[1], '#c1905a'],
  ] as const
  boxes.forEach(([s0, s1, c], k) => {
    for (const b of stage.plot.at(s0 + 0.5)) {
      b.kind = KIND.cardboard
      const n = 3
      for (let i = 0; i < n; i++) {
        const [a, e] = [
          s0 + ((s1 - s0) * i) / n,
          s0 + ((s1 - s0) * (i + 1)) / n,
        ]
        const at = (s: number, l: number, u: number) => spot(stage, s, l, u)
        face(
          b,
          c,
          at(a, -half, high),
          at(a, -half, -0.4),
          at(e, -half, high),
          at(e, -half, -0.4),
          0.94,
        )
        face(
          b,
          c,
          at(a, half, -0.4),
          at(a, half, high),
          at(e, half, -0.4),
          at(e, half, high),
          0.94,
        )
        face(
          b,
          c,
          at(a, half, high),
          at(a, -half, high),
          at(e, half, high),
          at(e, -half, high),
          0.86,
        )
      }
      b.kind = KIND.plain
    }
    // Where two boxes meet, the flaps fold in and tape holds them.
    const p = stage.onRoad(s0 + 0.2)
    prop(stage, s0 + 0.5, p.x, p.y, p.z, p.yaw, (b, far) => {
      b.kind = KIND.cardboard
      for (const s of [-1, 1])
        b.box(c, s * (half - 0.3), high / 2, 0, 1.5, high + 0.6, 0.18, {
          y: s * 0.5,
        })
      b.box(c, 0, high - 0.4, 0, half * 2, 1.4, 0.18, { x: 0.4 })
      if (far) return
      b.kind = KIND.tape
      for (const s of [-1, 1])
        for (const y of [1.6, 5.2])
          b.box('#d9c08a', s * (half - 0.12), y, 0.4, 0.05, 0.9, 3)
      b.kind = KIND.flute
      b.box('#a97a45', 0, high - 1.1, 0.24, half * 2 - 2, 0.12, 0.2)
      b.kind = KIND.plain
    })
    void k
  })
  // The first box is taped to the wall, more or less.
  const mouth = stage.onRoad(R.duct[0] + 0.1)
  prop(stage, R.duct[0], mouth.x, mouth.y, mouth.z, mouth.yaw, (b, far) => {
    b.kind = KIND.cardboard
    for (const s of [-1, 1]) {
      b.box('#c8995f', s * (half + 2.7), 5.4, 0, 5.4, 12, 0.16)
      if (far) continue
      b.kind = KIND.tape
      b.box('#d9c08a', s * (half + 4.4), 4, 0.1, 2.4, 0.9, 0.04, { z: 0.1 * s })
      b.box('#d9c08a', s * (half + 4.4), 7.4, 0.1, 2.4, 0.9, 0.04)
      b.kind = KIND.cardboard
    }
    b.box('#bd8b52', 0, high + 1.7, 0, half * 2, 3.4, 0.16)
    b.kind = KIND.plain
  })
  // Holes in the shape of stars let the day in.
  const wall = (
    s: number,
    side: number,
    up: number,
    draw: (b: Bag, far: boolean) => void,
  ) => {
    const p = stage.onRoad(s, side * (half - 0.06))
    prop(stage, s, p.x, p.y + up, p.z, p.yaw + (side * PI) / 2, draw)
  }
  const holes: [number, number, number, number][] = [
    [197, -1, 5.6, 0.9],
    [199, 1, 4.4, 0.7],
    [204, 1, 6, 1.1],
    [206, -1, 5, 0.8],
    [212, -1, 6.2, 1],
    [214, 1, 4.6, 0.9],
    [221, 1, 5.8, 0.9],
    [222, -1, 4.6, 0.8],
  ]
  holes.forEach(([s, side, up, r], i) => {
    wall(s, side, up, (b) => {
      b.glow = 1
      if (i % 3 === 2) b.tube('#ffe9b0', 0, 0, -0.02, r, 0, 0, 0.04, r, 18)
      else star(b, 0, 0, 0, r, '#ffe9b0', 0.03)
      b.glow = 0
    })
    const l = stage.onRoad(s, side * 5)
    stage.lamps.add(l.x, l.y + up, l.z, '#ffdf9a', 9, 0.8)
  })
  // Drawn in poster paint, signed by the artists.
  const paint = (
    s: number,
    side: number,
    up: number,
    text: string,
    size: number,
    c: string,
  ) =>
    wall(s, side, up, (b, far) => {
      if (far) return
      b.kind = KIND.fabric
      lettering(b, text, 0, 0, 0.02, size, c, 0.05)
      b.kind = KIND.plain
    })
  paint(198.6, -1, 1.5, 'KARTS', 0.3, RED)
  paint(204.6, 1, 1.4, 'ELIZA', 0.32, '#e0559a')
  paint(209, -1, 1.6, 'THIS WAY', 0.2, ROYAL)
  paint(215, 1, 1.5, 'EMERSON', 0.24, '#2f8f5e')
  paint(221.6, -1, 1.5, 'GET BIG!', 0.22, '#8d5be0')
  for (const [s, side, k] of [
    [201.8, 1, 0],
    [212.4, -1, 1],
    [219, 1, 2],
  ] as const)
    wall(s, side, 2.4, (b, far) => (far ? undefined : scribble(b, k)))
}

/** A sun, a kart and a cat, as they are. */
function scribble(b: Bag, k: number) {
  b.kind = KIND.fabric
  if (k === 0) {
    b.tube(GOLD, 0, 0.6, 0, 0.8, 0, 0.6, 0.05, 0.8, 16)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2
      b.box(
        '#ff9a2e',
        cos(a) * 1.4,
        0.6 + sin(a) * 1.4,
        0.03,
        0.7,
        0.16,
        0.05,
        { z: a },
      )
    }
  } else if (k === 1) {
    b.box(RED, 0, 0, 0.03, 2.8, 0.7, 0.05)
    b.box(RED, -0.3, 0.6, 0.03, 1.2, 0.7, 0.05)
    for (const x of [-0.9, 0.9])
      b.tube(INK, x, -0.4, 0.02, 0.42, x, -0.4, 0.08, 0.42, 12)
    b.tube('#f4d0b2', -0.3, 1.3, 0.02, 0.4, -0.3, 1.3, 0.07, 0.4, 12)
  } else {
    b.tube('#ff8a2e', 0, 0.4, 0, 0.9, 0, 0.4, 0.05, 0.9, 14)
    for (const s of [-1, 1]) {
      plate(
        b,
        '#ff8a2e',
        [
          [s * 0.8, 0.8],
          [s * 0.85, 1.8],
          [s * 0.2, 1.2],
        ],
        0,
        0.05,
      )
      b.tube(INK, s * 0.34, 0.6, 0.03, 0.12, s * 0.34, 0.6, 0.08, 0.12, 8)
      for (const y of [0.1, 0.3]) b.box(INK, s * 1.1, y, 0.05, 0.9, 0.06, 0.05)
    }
  }
  b.kind = KIND.plain
}

// ---- The machine ------------------------------------------------------------------

/** Metres from the floor to the middle of the big ring, and its radius. */
export const RING = { s: 231, up: 3.4, r: 10.2 }

/** Copper round a tower, with a ball that spits sparks. */
function coil(b: Bag, far: boolean) {
  const n = far ? 8 : 18
  b.kind = KIND.steel
  b.tube('#4b5362', 0, 0, 0, 1.5, 0, 0.8, 0, 1.4, n)
  b.kind = KIND.gloss
  for (let i = 0; i < 4; i++)
    lathe(
      b,
      i % 2 ? '#e8edf0' : '#b9c6d2',
      0,
      0.8 + i * 0.5,
      0,
      [
        [0.6, 0],
        [1.1, 0.14],
        [1.1, 0.26],
        [0.6, 0.5],
      ],
      n,
    )
  b.kind = KIND.steel
  const rings = far ? 6 : 13
  for (let i = 0; i < rings; i++) {
    const y = 3 + (i / rings) * 4.6
    hoopFlat(b, COPPER, y, 0.78, 0.13, n)
  }
  b.tube('#7a4a2a', 0, 2.8, 0, 0.62, 0, 7.8, 0, 0.62, n)
  b.kind = KIND.chrome
  hoopFlat(b, '#e8edf0', 8.4, 1.3, 0.5, n)
  ball(b, '#e8edf0', 0, 8.7, 0, 0.9, 0.7, n, 8)
  b.kind = KIND.plain
}

/** A ring that lies level round the y axis. */
function hoopFlat(
  b: Bag,
  c: string,
  y: number,
  r: number,
  thick: number,
  n: number,
) {
  const path = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * PI * 2
    return [cos(a) * r, y, sin(a) * r] as const
  })
  pipe(b, c, path, thick, 5)
}

function dial(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
  at: number,
) {
  b.kind = KIND.steel
  b.tube(BRASS, x, y, z, r * 1.14, x, y, z + 0.12, r * 1.14, far ? 10 : 24)
  b.kind = KIND.plain
  b.tube('#fffdf5', x, y, z + 0.1, r, x, y, z + 0.16, r, far ? 10 : 24)
  if (!far)
    for (let i = 0; i <= 8; i++) {
      const a = PI * 1.2 - (i / 8) * PI * 1.4
      b.box(
        i > 5 ? RED : INK,
        x + cos(a) * r * 0.78,
        y + sin(a) * r * 0.78,
        z + 0.18,
        r * 0.2,
        r * 0.07,
        0.03,
        { z: a },
      )
    }
  b.box(
    RED,
    x + cos(at) * r * 0.32,
    y + sin(at) * r * 0.32,
    z + 0.22,
    r * 0.8,
    r * 0.09,
    0.04,
    { z: at },
  )
}

function garage(stage: Stage) {
  const [w, high] = [15.4, 15]
  const at = stage.onRoad(233)
  // Local x is to the right of whoever drives in; +z is where they come from.
  prop(stage, 232, at.x, at.y, at.z, at.yaw, (b, far) => {
    const [back, front] = [6.4, -7.6]
    const long = back - front
    b.kind = KIND.planks
    const c = '#8fb3b8'
    sheet(b, c, [-w, -0.4, front], [0, 0, long], [0, high + 0.4, 0], [1, 0, 0])
    sheet(b, c, [w, -0.4, front], [0, 0, long], [0, high + 0.4, 0], [-1, 0, 0])
    // The wall with the hole that nobody told the landlord about.
    for (const s of [-1, 1])
      sheet(
        b,
        c,
        [s < 0 ? -w : 7.4, -0.4, back],
        [w - 7.4, 0, 0],
        [0, high + 0.4, 0],
        [0, 0, -1],
      )
    sheet(b, c, [-7.4, 8, back], [14.8, 0, 0], [0, high - 8, 0], [0, 0, -1])
    b.kind = KIND.wood
    sheet(
      b,
      '#7d5a3a',
      [-w, high, front],
      [w * 2, 0, 0],
      [0, 0, long],
      [0, -1, 0],
    )
    for (let z = front + 1; z < back; z += 3)
      b.box('#6b4a2e', 0, high - 0.5, z, w * 2, 0.9, 0.5)
    for (const x of [-w + 0.2, w - 0.2])
      for (let z = front + 1; z < back; z += 4)
        b.box('#6b4a2e', x, high / 2, z, 0.5, high, 0.5)
    b.kind = KIND.concrete
    for (const s of [-1, 1])
      sheet(
        b,
        '#b9b5aa',
        [s < 0 ? -w : 8.4, -0.06, front],
        [w - 8.4, 0, 0],
        [0, 0, long],
        [0, 1, 0],
      )
    b.kind = KIND.plain
  })
  // The ring itself.
  const ring = stage.onRoad(RING.s)
  prop(stage, 232, ring.x, ring.y + RING.up, ring.z, ring.yaw, (b, far) => {
    const n = far ? 20 : 56
    b.kind = KIND.steel
    halo(b, '#5b6674', 0, 0, 0, RING.r, 1.1, 2.2, n)
    b.kind = KIND.gloss
    halo(b, '#ff8a2e', 0, 0, 1.2, RING.r, 0.7, 0.3, n)
    b.kind = KIND.steel
    // Copper wound round it, and lamps between the windings.
    const parts = 16
    for (let i = 0; i < parts; i++) {
      const a = (i / parts) * PI * 2
      if (sin(a) * RING.r < -RING.up - 0.6) continue
      const [x, y] = [cos(a) * RING.r, sin(a) * RING.r]
      if (!far)
        for (let k = -2; k <= 2; k++) {
          const e = a + k * 0.03
          b.box(COPPER, cos(e) * RING.r, sin(e) * RING.r, 0, 0.24, 1.7, 2.9, {
            z: e + PI / 2,
          })
        }
      const m = a + PI / parts
      b.kind = KIND.bulb
      b.glow = 1
      b.phase = 0.5 + ((i % 4) / 4) * 0.49
      ball(
        b,
        ['#7df3ff', '#ff6fd0'][i % 2],
        cos(m) * RING.r,
        sin(m) * RING.r,
        1.5,
        0.42,
        undefined,
        9,
        6,
      )
      b.glow = b.phase = 0
      b.kind = KIND.steel
      void x
      void y
    }
    b.kind = KIND.plain
    // A sign that explains it all.
    b.kind = KIND.steel
    b.box('#2a3040', 0, RING.r + 0.4, 1.7, 15, 2.6, 0.4)
    b.kind = KIND.plain
  })
  stage.signs.add(
    'THE EMBIGGENER',
    'neon',
    ring.x - 1.95,
    ring.y + RING.up + RING.r + 0.4,
    ring.z,
    ring.yaw,
    14.4,
    2.3,
    false,
  )
  // Lamps, coils and dials along the walls.
  for (const side of [-1, 1]) {
    const c = stage.onRoad(230.5, side * 13.2)
    prop(stage, 232, c.x, c.y, c.z, c.yaw, coil)
    const d = stage.onRoad(237, side * 15)
    prop(stage, 232, d.x, d.y, d.z, d.yaw + (side * PI) / 2, (b, far) => {
      // A bench with everything on it.
      b.kind = KIND.planks
      b.box('#a8703f', 0, 1.1, 1, 6, 0.24, 1.9)
      b.kind = KIND.steel
      for (const x of [-2.7, 2.7]) b.box('#5b6674', x, 0.5, 1, 0.16, 1.1, 1.6)
      b.kind = KIND.gloss
      b.box(side < 0 ? '#c23a33' : '#2f8f83', 0, 3.4, 0.4, 5.6, 3.6, 0.8)
      b.kind = KIND.plain
      dial(b, far, -1.4, 3.8, 0.8, 0.9, 2.2)
      dial(b, far, 1, 4.2, 0.8, 0.6, 0.6)
      if (far) return
      for (let i = 0; i < 6; i++) {
        b.glow = 0.8
        ball(b, PARTY[i % 5], -2.2 + i * 0.5, 2.3, 0.84, 0.13, undefined, 8, 5)
        b.glow = 0
      }
      b.box('#3a4252', 1.7, 2.6, 0.9, 0.3, 1.1, 0.2)
      ball(b, RED, 1.7, 3.2, 1.2, 0.22, undefined, 9, 6)
      for (let i = 0; i < 5; i++)
        b.tube(
          ['#8d5be0', '#ff7a3d', '#31b56b', '#3a9be8', GOLD][i],
          -2 + i * 0.7,
          1.22,
          1.2,
          0.2,
          -2 + i * 0.7,
          1.7 + hash(i) * 0.4,
          1.2,
          0.1,
          9,
        )
    })
  }
  const l = stage.onRoad(233)
  for (const lat of [-9, 9]) {
    const o = stage.onRoad(233, lat)
    stage.lamps.add(
      o.x,
      l.y + 10,
      o.z,
      lat < 0 ? '#7df3ff' : '#ff9ae0',
      20,
      1.4,
    )
  }
  house(stage)
}

/** The garage from the street: an inventor lives here. */
function house(stage: Stage) {
  const at = stage.onRoad(240.4)
  prop(stage, 242, at.x, at.y, at.z, at.yaw + PI, (b, far) => {
    // Local +z looks down the street now.
    const [w, open, high] = [16, 11.4, 15.4]
    const c = '#a9d0dc'
    b.kind = KIND.planks
    for (const s of [-1, 1])
      b.box(
        c,
        (s * (w + open)) / 2,
        high / 2 - 0.3,
        -0.3,
        w - open,
        high + 0.6,
        0.8,
      )
    b.box(c, 0, (high + 10.4) / 2, -0.3, open * 2, high - 10.4, 0.8)
    plate(
      b,
      c,
      [
        [-w, high],
        [w, high],
        [0, high + 7],
      ],
      -0.7,
      0.1,
    )
    b.kind = KIND.gloss
    // The door has rolled up under the roof.
    for (let i = 0; i < 4; i++)
      b.box(
        '#f4ead6',
        0,
        10.1 + i * 0.1,
        -2 - i * 2.4,
        open * 2 - 0.4,
        0.24,
        2.3,
      )
    for (const s of [-1, 1])
      b.box(CHALK, s * (open + 0.3), 5.2, 0.2, 0.7, 10.6, 0.5)
    b.box(CHALK, 0, 10.6, 0.2, open * 2 + 1.3, 0.8, 0.5)
    b.kind = KIND.roof
    for (const s of [-1, 1]) {
      const a = Math.atan2(7, w)
      b.box(
        '#5f7f9f',
        s * w * 0.5,
        high + 3.7,
        -8,
        Math.hypot(w, 7) + 1.6,
        0.5,
        18,
        { z: -s * a },
      )
    }
    b.kind = KIND.plain
    // Up there: a dish, a rod for lightning and a chimney with ideas.
    b.kind = KIND.steel
    b.tube('#c4ccd4', 6, high + 4, -4, 0.14, 6, high + 10, -4, 0.1, 6)
    lathe(
      b,
      '#eef2f5',
      -7,
      high + 5.6,
      -3,
      [
        [0.2, 0],
        [1.6, 0.5],
        [2.4, 1.4],
        [1.5, 0.6],
        [0, 0.2],
      ],
      far ? 8 : 20,
    )
    b.glow = 0.9
    ball(b, '#7df3ff', 6, high + 10.2, -4, 0.5, undefined, 9, 6)
    b.glow = 0
    b.kind = KIND.brick
    b.box('#b5553a', 10.6, high + 4.4, -7, 2.4, 7, 2.4)
    b.kind = KIND.plain
    crooked(b, far, -w, w, high + 0.1, 0.5, 3, 0.26)
    glazing(b, far, 0, high + 2.8, 0.1, 3, 2.4)
    for (const s of [-1, 1]) {
      b.glow = 1
      ball(b, '#ffd98a', s * (open + 1.5), 7.6, 0.7, 0.36, 0.46, 8, 6)
      b.glow = 0
    }
  })
  const q = stage.onRoad(240.4)
  stage.signs.add(
    'NO TRESPASSING (KARTS OK)',
    'warn',
    q.x + 0.62 * sin(q.yaw),
    q.y + 12.4,
    q.z - 0.62 * cos(q.yaw),
    q.yaw + PI,
    10,
    1.7,
    false,
  )
}

// ---- The street ----------------------------------------------------------------------

export type Paint = { wall: string; door: string; lit?: number; flip?: boolean }
const HOMES: Paint[] = [
  { wall: '#f4dcae', door: '#2f8f83', lit: 1 },
  { wall: '#b9cfa3', door: '#c4552f', flip: true, lit: 4 },
  { wall: '#f2b48c', door: '#2f5fa8', lit: 2 },
  { wall: '#f6ead2', door: '#c4552f', flip: true, lit: 6 },
  { wall: '#e79a78', door: '#2f8f83', lit: 5 },
  { wall: '#d9c6e0', door: '#5a3f86', flip: true, lit: 3 },
]

/** A Californian villa, 24 m wide, with an arch, a balcony and a garage. */
export function villa(b: Bag, far: boolean, { wall, door, lit, flip }: Paint) {
  const from = b.pos.length
  const [first, second] = [b.idx.length, b.mid.length]
  const trim = '#fff7e6'
  b.kind = KIND.stucco
  b.box(wall, -4, 3, -1, 14, 7.4, 10)
  b.box(wall, 8, 1.6, 0.4, 10, 4.6, 11)
  b.box(wall, -3, 3.2, 4.8, 5.4, 7.8, 2)
  b.box(trim, -4, 3.4, 4.06, 14.1, 0.24, 0.12)
  hip(b, far, -4, -1, 14, 10, 6.7, 2.7)
  hip(b, far, 8, 0.4, 10, 11, 3.9, 2)
  hip(b, far, -3, 3.6, 5.4, 4.6, 7.1, 1.3)
  // The way in, under an arch.
  const n = far ? 5 : 14
  const arch = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * PI
    return [-3 + cos(a) * 1.4, 2.1 + sin(a) * 1.1] as const
  })
  b.kind = KIND.plaster
  plate(
    b,
    trim,
    [
      [-1.2, -0.3],
      ...arch.map(([x, y]) => [-3 + (x + 3) * 1.28, y * 1.08] as const),
      [-4.8, -0.3],
    ],
    5.74,
    5.92,
  )
  plate(b, '#4a3632', [[-1.6, -0.3], ...arch, [-4.4, -0.3]], 5.8, 5.98)
  b.kind = KIND.wood
  b.box(door, -3, 1.05, 6, 1.6, 2.5, 0.12)
  b.kind = KIND.plain
  // Garage.
  b.kind = KIND.gloss
  b.box(trim, 8, 1.3, 5.96, 6.6, 3.2, 0.16)
  b.box('#efe4cd', 8, 1.2, 6.04, 6, 2.9, 0.16)
  if (!far) {
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++)
        b.box('#f8f0de', 5.75 + k * 1.5, 0.3 + r * 0.7, 6.13, 1.3, 0.54, 0.06)
  }
  b.kind = KIND.plain
  for (const [x, y, w, h] of [
    [-8.6, 4.8, 2.2, 1.8],
    [-8.6, 1.5, 2.4, 1.9],
    [1, 4.8, 2, 1.8],
    [1, 1.5, 2, 1.9],
  ])
    glazing(b, far, x, y, 4.04, w, h, y < 3)
  glazing(b, far, -3, 5.4, 5.84, 1.5, 1.7, false)
  if (!far) {
    // A little balcony of iron.
    b.box(trim, -3, 4.2, 6.4, 3, 0.18, 1.2)
    for (let i = 0; i < 9; i++)
      b.tube(
        INK,
        -4.4 + i * 0.35,
        4.3,
        6.9,
        0.03,
        -4.4 + i * 0.35,
        5.1,
        6.9,
        0.03,
        4,
        false,
      )
    b.box(INK, -3, 5.12, 6.9, 3, 0.07, 0.08)
    b.glow = 1
    for (const x of [-5, -1]) ball(b, '#ffb84a', x, 2.6, 6.1, 0.16, 0.24, 8, 5)
    b.glow = 0
    // Shutters.
    b.kind = KIND.planks
    for (const [x, y, w, h] of [
      [-8.6, 4.8, 2.2, 1.8],
      [1, 4.8, 2, 1.8],
    ])
      for (const s of [-1, 1])
        b.box(door, x + s * (w / 2 + 0.55), y, 4.1, 0.66, h + 0.3, 0.12)
    b.kind = KIND.plain
    wreathed(b, -3, 1.7, 6.14, 0.46)
  }
  if (lit) {
    crooked(b, far, -11.6, 3.6, 6.5, 5.1, lit)
    crooked(b, far, 2.6, 13.4, 3.7, 6.9, lit + 2)
  }
  if (!flip) return
  b.rework(from, (v) => v.set(-v.x, v.y, v.z))
  // In a mirror every face shows its back.
  for (const [list, k0] of [
    [b.idx, first],
    [b.mid, second],
  ] as const)
    for (let k = k0; k < list.length; k += 3) {
      const { raw } = list
      ;[raw[k + 1], raw[k + 2]] = [raw[k + 2], raw[k + 1]]
    }
}

/** A little wreath for a door. */
function wreathed(b: Bag, x: number, y: number, z: number, r: number) {
  b.kind = KIND.leaf
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2
    b.lump(
      '#2c8a4e',
      x + cos(a) * r,
      y + sin(a) * r,
      z,
      r * 0.42,
      r * 0.42,
      r * 0.3,
      i,
      1,
    )
  }
  b.kind = KIND.plain
  b.box(RED, x, y - r, z + 0.12, r * 0.9, r * 0.4, 0.08)
}

/** Rosemary, clipped as high as a kart, with violet flowers all over. */
export function rosemary(
  b: Bag,
  far: boolean,
  long: number,
  seed: number,
  high = 1.25,
) {
  const n = Math.max(1, Math.round(long / 1.36))
  const step = long / n
  for (let k = 0; k < n; k++)
    b.stamp(PLANTS.hedge, {
      x: (k + 0.5) * step - long / 2,
      turn: PI / 2 + (hash(seed + k * 1.9) > 0.5 ? PI : 0),
      size: [1.4, (high / 1.05) * (0.97 + hash(seed + k) * 0.08), step / 1.4],
      hues: ['#5f8a5c', hash(seed + k * 3) > 0.5 ? '#86a876' : '#7d9f78'],
      phase: hash(seed + k * 3.3),
    })
  if (!far) {
    // Sprigs that the shears missed, in flower.
    b.kind = KIND.leaf
    const m = Math.round(long * 9)
    for (let i = 0; i < m; i++) {
      const x = (hash(seed + i) - 0.5) * long
      const z = (hash(seed + i * 3) - 0.5) * 1.1
      const y = high - 0.04
      const tall = 0.16 + hash(i * 5) * 0.2
      const [dx, dz] = [hash(i * 7) - 0.5, hash(i * 9) - 0.5]
      b.sway = 0.03
      b.phase = hash(i)
      b.tube(
        '#8fae7f',
        x,
        y,
        z,
        0.022,
        x + dx * 0.16,
        y + tall,
        z + dz * 0.16,
        0.01,
        3,
      )
      for (let j = 0; j < 3; j++)
        ball(
          b,
          j % 2 ? '#a79cf0' : '#8478dc',
          x + dx * 0.05 * (j + 1) + (hash(i + j) - 0.5) * 0.07,
          y + tall * (0.45 + j * 0.26),
          z + dz * 0.05 * (j + 1) + (hash(i * 2 + j) - 0.5) * 0.07,
          0.045,
          undefined,
          5,
          4,
        )
    }
    b.sway = b.phase = 0
  }
  b.kind = KIND.plain
}

/** Lawn furniture of a neighbour who cannot say no. */
export function flamingo(b: Bag, far: boolean) {
  const n = far ? 6 : 14
  const c = '#ff7fb0'
  b.tube('#5b6674', -0.12, 0, 0, 0.03, -0.12, 1, 0, 0.03, 4)
  b.tube('#5b6674', 0.12, 0, 0, 0.03, 0.12, 1, 0, 0.03, 4)
  b.kind = KIND.gloss
  ball(b, c, 0, 1.25, 0, 0.36, 0.34, n, 8)
  b.cone(c, 0, 1.2, -0.3, 0.24, 0.7, 7)
  pipe(
    b,
    c,
    [
      [0, 1.35, 0.26],
      [0, 1.8, 0.5],
      [0, 2.2, 0.36],
      [0, 2.35, 0.55],
    ],
    0.075,
    far ? 4 : 8,
  )
  ball(b, c, 0, 2.34, 0.6, 0.13, undefined, 8, 6)
  b.tube(INK, 0, 2.32, 0.7, 0.07, 0, 2.2, 0.9, 0.02, 6)
  // Even here a hat is worn this week.
  b.cone(RED, 0, 2.42, 0.56, 0.13, 0.34, 8)
  b.kind = KIND.plain
}

/** An inflatable castle on the lawn. */
function castle(b: Bag, far: boolean) {
  const n = far ? 8 : 20
  b.kind = KIND.rubber
  b.bevel = 0.5
  b.box(ROYAL, 0, 0.6, 0, 11, 1.6, 10)
  b.box(RED, 0, 3.4, -4.4, 9, 4.4, 1.4)
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      b.box(i % 2 ? GOLD : '#ff9a3d', s * 4.8, 2.4, -3 + i * 2, 1.3, 2.6, 1.96)
  b.bevel = undefined
  b.kind = KIND.gloss
  for (const x of [-4.8, 4.8])
    for (const z of [-4.4, 4.4]) {
      const c = x * z > 0 ? GOLD : RED
      lathe(
        b,
        (j) => (j % 2 ? CREAM : c),
        x,
        0,
        z,
        [
          [1.3, 0],
          [1.5, 0.7],
          [1.36, 1.4],
          [1.5, 2.1],
          [1.36, 2.8],
          [1.5, 3.5],
          [1.36, 4.2],
          [1.5, 4.9],
          [1.3, 5.6],
        ],
        n,
      )
      lathe(
        b,
        c === GOLD ? RED : ROYAL,
        x,
        5.6,
        z,
        [
          [1.8, 0],
          [1, 1.4],
          [0, 3.2],
        ],
        n,
      )
    }
  b.kind = KIND.plain
  if (far) return
  for (const [x, z, k] of [
    [-2, 0, 11],
    [1.6, -1.4, 5],
    [0.4, 2, 8],
  ]) {
    b.cheer = 0.9
    person(b, k, { x, y: 1.4, z, size: 0.72, turn: k })
    b.cheer = 0
  }
}

/** The stand. Its three managers are never wrong. */
function lemonade(stage: Stage) {
  const at = stage.site(352, 18.6)
  stage.stand(
    at,
    (b, far) => {
      b.kind = KIND.planks
      for (let i = 0; i < 5; i++)
        b.box(
          i % 2 ? '#ffe04a' : '#fff8ec',
          -2.8 + i * 1.4,
          1,
          1.3,
          1.36,
          2,
          0.3,
        )
      b.box('#c98d52', 0, 2.06, 1, 7.4, 0.18, 1.6)
      b.kind = KIND.wood
      for (const x of [-3.5, 3.5])
        for (const z of [-1.4, 1.6]) b.box('#a8703f', x, 2.4, z, 0.24, 5, 0.24)
      b.kind = KIND.fabric
      const n = far ? 4 : 10
      for (let i = 0; i < n; i++) {
        const w = 7.8 / n
        b.box(
          i % 2 ? '#fff8ec' : '#ffd92e',
          -3.9 + w * (i + 0.5),
          5.2,
          0.2,
          w,
          0.16,
          4.4,
          { x: 0.16 },
        )
        b.tube(
          i % 2 ? '#fff8ec' : '#ffd92e',
          -3.9 + w * (i + 0.5),
          4.82,
          2.32,
          w / 2,
          -3.9 + w * (i + 0.5),
          4.82,
          2.42,
          w / 2,
          far ? 6 : 12,
        )
      }
      b.kind = KIND.gloss
      // A lemon on the roof, so that nobody misses it.
      b.kind = KIND.peel
      ball(b, '#ffd92e', 0, 6.9, 0, 1.9, 1.35, far ? 8 : 24, far ? 5 : 14)
      for (const s of [-1, 1]) b.cone('#ffd92e', s * 1.7, 6.6, 0, 0.5, 0.7, 8)
      b.kind = KIND.gloss
      b.box('#4f9a3c', -0.5, 8.3, 0, 1.4, 0.12, 0.6, { z: 0.5 })
      lathe(
        b,
        (j) => (j < 1 ? '#ffe04a' : '#d9f1f5'),
        -2.2,
        2.15,
        1.2,
        [
          [0.5, 0],
          [0.58, 0.8],
          [0.46, 1.2],
        ],
        far ? 7 : 16,
      )
      if (!far)
        for (let i = 0; i < 12; i++) {
          b.kind = KIND.peel
          ball(
            b,
            '#ffd92e',
            1 + (i % 4) * 0.42,
            2.34 + Math.floor(i / 8) * 0.3,
            1 + (i % 2) * 0.4,
            0.23,
            0.19,
            10,
            7,
          )
        }
      b.kind = KIND.plain
      ;(['emerson', 'eliza', 'everlyn'] as const).forEach((who, i) => {
        b.cheer = 0.3
        person(b, i + 3, {
          ...KIN[who],
          size: KIN[who].size! * 1.6,
          x: -2 + i * 2,
          y: 0.5 + i * 0.16,
          z: -0.3,
        })
        b.cheer = 0
      })
    },
    1.25,
  )
  stage.letter(at, 'LEMONADE 50¢', 1.3, 2.02, 7.6, 1.7, {
    back: '#ffd92e',
    edge: '#e5382f',
    ink: '#1d2b57',
  })
  stage.letter(at, 'EMERSON  ELIZA  EVERLYN', 5, 3.12, 8, 1, {
    back: '#fff8ec',
    edge: '#ffd92e',
    ink: '#c8262f',
    slim: true,
  })
}

/** The giant basketball stand. Its ring hangs over the road. */
function basketball(stage: Stage) {
  const at = stage.onRoad(R.hoop + 2.5, -2)
  prop(stage, R.hoop, at.x, at.y, at.z, at.yaw, (b, far) => {
    b.kind = KIND.steel
    // The pole stands on the lawn; its arm reaches over the kerb.
    pipe(
      b,
      '#2f68dc',
      [
        [-13, -0.6, -1],
        [-13, 8, -1],
        [-10, 11.6, -1],
        [-3, 11.4, -1],
        [0, 9.8, -0.9],
      ],
      0.42,
      far ? 6 : 14,
    )
    b.kind = KIND.rubber
    b.tube(GOLD, -13, 0, -1, 0.9, -13, 3, -1, 0.9, far ? 7 : 16)
    b.kind = KIND.gloss
    b.box('#ffffff', 0, 8.8, -0.6, 9, 6, 0.36)
    b.kind = KIND.plain
    const frame = (w: number, h: number, y: number, c: string, t: number) => {
      for (const s of [-1, 1]) {
        b.box(c, (s * (w - t)) / 2, y, -0.38, t, h, 0.08)
        b.box(c, 0, y + (s * (h - t)) / 2, -0.38, w, t, 0.08)
      }
    }
    frame(8.7, 5.7, 8.8, RED, 0.3)
    frame(3.4, 2.4, 8, RED, 0.24)
  })
  stage.letter(
    { ...at, s: R.hoop, yaw: at.yaw },
    'DUNK HERE',
    10.9,
    0.55,
    6,
    1.1,
    { back: '#ffffff', edge: '#ffffff', ink: '#e5382f', bare: true },
  )
}

/** Strings of lights from house to house, thick with bulbs. */
function overhead(stage: Stage) {
  for (let s = 258, k = 0; s <= 372; s += 12, k++) {
    const p = stage.onRoad(s, -13.4)
    const q = stage.onRoad(s + (k % 2 ? 5 : -2), 13.4)
    stage.plot.at(s).forEach((b, level) => {
      for (const o of [p, q]) {
        b.kind = KIND.steel
        b.tube(
          '#2f4a45',
          o.x,
          o.y - 1,
          o.z,
          0.17,
          o.x,
          o.y + 8.6,
          o.z,
          0.13,
          level ? 4 : 9,
        )
        b.kind = KIND.gloss
        b.glow = 0.9
        ball(
          b,
          '#fff0bd',
          o.x,
          o.y + 8.9,
          o.z,
          0.42,
          undefined,
          level ? 6 : 12,
          level ? 4 : 8,
        )
        b.glow = 0
      }
      if (k % 3 === 2) {
        b.kind = KIND.plain
        bunting(b, [p.x, p.y + 8.2, p.z], [q.x, q.y + 8.2, q.z], {
          sag: 1.5,
          n: level ? 10 : 22,
          size: 0.8,
        })
        return
      }
      const path = hang(
        [p.x, p.y + 8.4, p.z],
        [q.x, q.y + 8.4, q.z],
        1.5,
        level ? 12 : 26,
      )
      b.kind = KIND.plain
      if (!level) pipe(b, '#1c4a36', path, 0.03, 3)
      b.kind = KIND.bulb
      path.slice(1, -1).forEach(([x, y, z], i) => {
        b.glow = 1
        b.phase = hash(i + k) * 0.49
        ball(
          b,
          ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4'][i % 5],
          x,
          y - 0.24,
          z,
          level ? 0.3 : 0.2,
          level ? 0.36 : 0.27,
          6,
          4,
        )
      })
      b.glow = b.phase = 0
      b.kind = KIND.plain
    })
    if (k % 2 === 0)
      for (const o of [p, q])
        stage.lamps.add(o.x, o.y + 7, o.z, '#ffd890', 17, 1.1)
  }
}

/** Kerbs, drives and what children drew. */
function paving(stage: Stage) {
  const tones = ['#ffd6e6', '#fff3b8', '#c8f0ff', '#d2f5c4']
  let s = 262
  ;[1, 2, 1, 1, 2, 1, 2, 1].forEach((n, i) => {
    for (let k = 0; k < n; k++) {
      const lat = 6.6 + (n > 1 ? (k - 0.5) * 1.7 : 0)
      patch(stage, s, s + 1.5, lat - 0.75, lat + 0.75, tones[i % 4], {
        far: false,
      })
      patch(stage, s + 0.18, s + 1.32, lat - 0.56, lat + 0.56, '#6b7282', {
        far: false,
        lift: 0.04,
      })
    }
    s += 1.65
  })
  // Planks over the crest, for take-off.
  for (let i = 0; i < 5; i++)
    patch(
      stage,
      304.6 + i * 1.7,
      306 + i * 1.7,
      -9.6,
      9.6,
      i % 2 ? '#e0ae71' : '#d9a466',
      { kind: KIND.planks, lift: 0.05 + i * 0.01 },
    )
  for (const lat of [-6.4, 0, 6.4])
    for (let i = 0; i < 3; i++) {
      const at = 298 + i * 2.6
      for (const k of [-1, 1]) {
        const p = stage.onRoad(at, lat + k * 0.7)
        prop(stage, at, p.x, p.y + 0.05, p.z, p.yaw, (b) =>
          b.box(GOLD, 0, 0, 0, 1.9, 0.03, 0.55, { y: k * 0.7 }),
        )
      }
    }
  for (let i = 0; i < 9; i++)
    patch(stage, 358, 362, -8.9 + i * 2.1, -7.6 + i * 2.1, CHALK)
}

function gardens(stage: Stage) {
  const homes: [number, number, number][] = [
    [262, -33, 0],
    [292, -31, 1],
    [326, -31, 2],
    [360, -36, 3],
    [274, 34, 4],
    [312, 32, 5],
  ]
  for (const [s, lat, k] of homes) {
    const at = stage.site(s, lat)
    stage.stand(at, (b, far) => villa(b, far, HOMES[k]), 1.12)
    // A drive from the garage to the street.
    const flip = HOMES[k].flip ? -1 : 1
    const [b] = stage.plot.at(at.s)
    b.home()
    const c = Math.cos(at.yaw)
    const d = Math.sin(at.yaw)
    // It lies on the lawn, wherever that goes, to the back of the pavement.
    const strip = (x: number, half: number, color: string, kind: number) => {
      b.kind = kind
      let old: number[] | null = null
      for (let z = 6.4; z <= Math.abs(lat) - 12.6; z += 1.2) {
        const row = [-half, 0, half].map((o) => {
          const [u, w] = [(x + o) * 1.12, z * 1.12]
          const wx = at.x + u * c - w * d
          const wz = at.z + u * d + w * c
          return b.vert(wx, stage.land.height(wx, wz) + 0.09, wz, ink(color))
        })
        if (old)
          for (const i of [0, 1]) {
            b.tri(old[i], row[i], row[i + 1])
            b.tri(old[i], row[i + 1], old[i + 1])
          }
        old = row
      }
      b.kind = KIND.plain
    }
    strip(flip * 8, 3.2, '#d8d3c6', KIND.concrete)
    strip(flip * -3, 1, '#d9a988', KIND.tile)
  }
  const cars: [number, number, number, string, CarLook][] = [
    [283, -22.6, 0.3, '#ff7a3d', 'beetle'],
    [317, -21, -0.2, '#3f9ad0', 'van'],
    [346, -23, 0.2, '#e8534a', 'fifties'],
    [262, 23.5, 0.1, '#31b58f', 'pickup'],
  ]
  for (const [s, lat, turn, c, kind] of cars)
    stage.stand(stage.site(s, lat), (b, far) => car(b, far, c, kind), 1.5, turn)
  // Hedges of rosemary, wherever there is no drive.
  for (let s = 254; s < 376; s += 5.4)
    for (const side of [-1, 1]) {
      if (side > 0 && s > 342 && s < 362) continue
      if (side < 0 && s > 314 && s < 326) continue
      const at = stage.site(s, side * 14.8)
      stage.stand(at, (b, far) => rosemary(b, far, 5.2, s + side))
    }
  stage.stand(stage.site(296, 23), castle, 1.05, 0.4)
  for (const [s, lat, k] of [
    [270, -19, 0.4],
    [272, -20.6, 1],
    [274, -18.6, -0.4],
    [336, 21, 0.2],
    [338.6, 22, -0.7],
  ])
    stage.stand(stage.site(s, lat), flamingo, 1.7, k)
  // Everybody is out in the street, in slippers.
  for (let i = 0; i < 46; i++) {
    const s = 256 + hash(i * 3.3) * 116
    const side = i % 2 ? 1 : -1
    if (side > 0 && s > 338 && s < 366) continue
    const at = stage.site(s, side * (16.6 + hash(i * 7) * 3))
    stage.plot.at(at.s).forEach((b) => {
      b.cheer = 0.3
      b.phase = hash(i)
      person(b, i + 50, {
        x: at.x,
        y: at.y,
        z: at.z,
        turn: -at.yaw + (hash(i * 9) - 0.5) * 0.8,
        size: 1.5,
      })
      b.cheer = b.phase = 0
    })
  }
  // A man who grills on Christmas, and a snowman of sand.
  stage.stand(
    stage.site(302, -19),
    (b, far) => {
      const n = far ? 8 : 20
      b.kind = KIND.gloss
      b.tube(RED, -1.4, 1.5, 0, 0.8, 1.4, 1.5, 0, 0.8, n)
      b.kind = KIND.steel
      for (const x of [-1.1, 1.1])
        for (const z of [-0.4, 0.4])
          b.tube('#5b6674', x, 0, z, 0.06, x, 1.2, z, 0.06, 5)
      b.kind = KIND.plain
      b.cheer = 0.2
      person(b, 4, { ...KIN.jed, x: 2.4, z: -0.6, size: 1.1 })
      b.cheer = 0
    },
    1.6,
  )
  stage.stand(
    stage.site(332, -20.4),
    (b, far) => {
      b.kind = KIND.sand
      const n = far ? 8 : 20
      ball(b, '#e6d09a', 0, 0.8, 0, 1.1, 1, n, 10)
      ball(b, '#e6d09a', 0, 2.1, 0, 0.8, 0.74, n, 10)
      ball(b, '#e6d09a', 0, 3.1, 0, 0.58, 0.56, n, 10)
      b.kind = KIND.gloss
      b.box(INK, 0, 3.2, 0.5, 0.9, 0.24, 0.2)
      b.cone('#ff8a2e', 0, 3, 0.6, 0.1, 0.5, 7)
      b.kind = KIND.straw
      lathe(
        b,
        '#e0bd72',
        0,
        3.5,
        0,
        [
          [1.1, 0],
          [0.5, 0.1],
          [0.42, 0.6],
          [0, 0.7],
        ],
        n,
      )
      b.kind = KIND.plain
    },
    1.3,
  )
  stage.notice(258, -14.4, 'ROSEMARY ROW', 5.6, 1.3, 'street', 5)
  stage.notice(286, 14.4, 'SLOW: KIDS AND JED', 5, 1.9, 'warn', 4)
}

function trees(stage: Stage) {
  const g = new Grove(stage, [
    { s: 296, lat: 23, r: 10 },
    { s: 352, lat: 18.6, r: 8 },
  ])
  const list: [number, number, keyof typeof PLANTS, number][] = [
    [268, -25, 'palm', 1.2],
    [277, -42, 'cypress', 1.3],
    [279, -26, 'orange', 1.2],
    [308, -24, 'palm', 1.35],
    [309, -45, 'cypress', 1.5],
    [341, -26, 'orange', 1.3],
    [343, -46, 'gum', 1],
    [373, -24, 'oak', 1.1],
    [290, 40, 'cypress', 1.4],
    [262, 38, 'oak', 1.3],
    [326, 26, 'orange', 1.2],
    [334, 40, 'oak', 1.3],
    [368, 24, 'palm', 1.3],
    [255, -26, 'cypress', 1.3],
  ]
  for (const [s, lat, kind, size] of list) {
    const at = stage.site(s, lat)
    if (!g.free(at.x, at.z, 2)) continue
    stage.plot.both(at.s, (b) =>
      b.stamp(PLANTS[kind], { x: at.x, y: at.y - 0.1, z: at.z, size, turn: s }),
    )
  }
  // Blue agaves, poppies and tufts of dry grass by the hedges.
  for (let i = 0; i < 90; i++) {
    const s = 254 + hash(i * 2.7) * 122
    const at = stage.site(s, (i % 2 ? 1 : -1) * (15.8 + hash(i * 5) * 6))
    const [b] = stage.plot.at(at.s)
    b.stamp(i % 3 ? PLANTS.flowers : PLANTS.grass, {
      x: at.x,
      y: at.y,
      z: at.z,
      size: 1.3 + hash(i),
      turn: i,
    })
  }
}

/** What the hose is plugged into. It snakes over the lawn to its victims. */
function hoseReel(stage: Stage) {
  const pts: P[] = []
  for (let i = 0; i <= 26; i++) {
    const s = 322 + i * 0.8
    const at = stage.site(s, 17.4 + sin(i * 0.8) * 1.6)
    pts.push([at.x, at.y + 0.16, at.z])
  }
  const [near, far] = stage.plot.at(330)
  near.kind = KIND.rubber
  pipe(near, '#3fa84c', pts, 0.2, 8)
  near.kind = KIND.plain
  pipe(
    far,
    '#3fa84c',
    pts.filter((_, i) => i % 3 === 0),
    0.24,
    4,
  )
}

/** Flowers, letter boxes and whatever the children left on the lawn. */
function frontage(stage: Stage) {
  const beds = [
    ['#ff6fae', '#ffd23c', '#ffffff'],
    ['#ff8a3c', '#ffe27a', '#ff5a4d'],
    ['#b48cff', '#ffffff', '#ff9ad0'],
    ['#ff5a4d', '#ffffff', '#ffd23c'],
  ]
  const free = (s: number, side: number) =>
    !(side > 0 && s > 340 && s < 364) && !(side < 0 && s > 313 && s < 327)
  // Beds along the fence, a colour for every house.
  for (let s = 246; s < 374; s += 1.7)
    for (const side of [-1, 1]) {
      if (!free(s, side) || Math.floor(s / 7) % 4 === 3) continue
      const h = hash(s * 3.1 + side)
      const p = stage.sample(s)
      const w = side < 0 ? p.leftW : p.rightW
      const at = stage.site(s, side * (w + 2.5 + h * 0.9))
      const tones = beds[(Math.floor(s / 21) + (side > 0 ? 2 : 0)) % 4]
      stage.plot.both(at.s, (b) =>
        b.stamp(PLANTS.flowers, {
          x: at.x,
          y: at.y - 0.05,
          z: at.z,
          turn: h * 6.3,
          size: 1.25 + h * 0.5,
          hues: ['#4f8f3a', ...tones],
        }),
      )
    }
  const put = (
    s: number,
    lat: number,
    draw: (b: Bag, far: boolean) => void,
    scale = 1,
    turn = 0,
  ) => stage.stand(stage.site(s, lat), draw, scale, turn)
  // Letter boxes: one of them has eaten too much.
  const boxes: [number, number, string][] = [
    [258, -13.2, '#e8534a'],
    [288, -13, '#3f9ad0'],
    [304, 13.4, '#ffc531'],
    [336, -13.2, '#31b58f'],
    [368, -13.4, '#8d5be0'],
  ]
  boxes.forEach(([s, lat, c], i) =>
    put(
      s,
      lat,
      (b, far) => {
        const n = far ? 6 : 16
        b.kind = KIND.planks
        b.box('#fff6e6', 0, 0.6, 0, 0.16, 1.4, 0.16)
        b.kind = KIND.gloss
        b.box(c, 0, 1.42, 0, 0.5, 0.34, 0.9)
        b.tube(c, 0, 1.58, -0.45, 0.25, 0, 1.58, 0.45, 0.25, n)
        b.box(RED, 0.3, 1.8, 0.1, 0.05, 0.5, 0.2)
        if (far) return
        b.kind = KIND.plain
        for (let k = 0; k < 4 + i; k++)
          b.box(
            k % 2 ? '#ffffff' : '#ffe9c4',
            (hash(k + i) - 0.5) * 0.3,
            1.44 + k * 0.05,
            0.56 + hash(k) * 0.1,
            0.34,
            0.03,
            0.3,
            { y: hash(k * 3) - 0.5, x: 0.2 },
          )
      },
      1.5,
    ),
  )
  // Toys from last year, which are of no further interest today.
  const wheel = (
    b: Bag,
    x: number,
    y: number,
    z: number,
    r: number,
    far: boolean,
  ) => {
    b.kind = KIND.rubber
    b.tube(INK, x - 0.09, y, z, r, x + 0.09, y, z, r, far ? 8 : 22)
    b.kind = KIND.gloss
    b.tube(
      CREAM,
      x - 0.11,
      y,
      z,
      r * 0.6,
      x + 0.11,
      y,
      z,
      r * 0.6,
      far ? 6 : 16,
    )
  }
  const trike = (b: Bag, far: boolean) => {
    wheel(b, 0, 0.5, 0.8, 0.5, far)
    for (const s of [-1, 1]) wheel(b, s * 0.5, 0.3, -0.7, 0.3, far)
    b.kind = KIND.gloss
    b.tube(RED, 0, 0.8, 0.7, 0.09, 0, 0.45, -0.7, 0.09, far ? 5 : 12)
    b.tube(RED, 0, 0.5, 0.8, 0.07, 0, 1.4, 0.55, 0.07, far ? 5 : 12)
    b.tube(CREAM, -0.5, 1.42, 0.5, 0.06, 0.5, 1.42, 0.5, 0.06, far ? 5 : 10)
    b.box(ROYAL, 0, 0.86, -0.35, 0.5, 0.14, 0.6)
    if (far) return
    // Ribbons on the handles.
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++)
        b.box(BULBS[k], s * 0.56, 1.2, 0.5 + k * 0.05, 0.03, 0.4, 0.03, {
          z: s * (0.2 + k * 0.14),
        })
  }
  const wagon = (b: Bag, far: boolean) => {
    for (const s of [-1, 1])
      for (const z of [-0.6, 0.6]) wheel(b, s * 0.55, 0.26, z, 0.26, far)
    b.kind = KIND.gloss
    b.box(RED, 0, 0.62, 0, 1.1, 0.42, 1.9)
    b.tube(INK, 0, 0.5, 0.95, 0.04, 0, 1.2, 1.9, 0.04, 6)
    if (far) return
    for (let k = 0; k < 7; k++)
      ball(
        b,
        PARTY[k % PARTY.length],
        (hash(k) - 0.5) * 0.8,
        0.95 + hash(k * 3) * 0.2,
        (hash(k * 7) - 0.5) * 1.4,
        0.24,
        undefined,
        14,
        9,
      )
  }
  const goal = (b: Bag, far: boolean) => {
    b.kind = KIND.gloss
    const n = far ? 5 : 10
    for (const s of [-1, 1]) {
      b.tube(CREAM, s * 1.5, 0, 0, 0.07, s * 1.5, 1.9, 0, 0.07, n)
      b.tube(CREAM, s * 1.5, 1.9, 0, 0.05, s * 1.5, 0, -1.2, 0.05, n)
    }
    b.tube(CREAM, -1.5, 1.9, 0, 0.07, 1.5, 1.9, 0, 0.07, n)
    if (far) return
    for (let k = 0; k <= 10; k++) {
      const x = -1.5 + k * 0.3
      b.tube('#dfe8ee', x, 1.9, 0, 0.014, x, 0, -1.2, 0.014, 3)
    }
    for (let k = 1; k < 7; k++) {
      const u = k / 7
      b.tube(
        '#dfe8ee',
        -1.5,
        1.9 * (1 - u),
        -1.2 * u,
        0.014,
        1.5,
        1.9 * (1 - u),
        -1.2 * u,
        0.014,
        3,
      )
    }
    ball(b, '#ffffff', 0.7, 0.24, 0.5, 0.24, undefined, 18, 12)
  }
  const pinwheel = (c: string, d: string) => (b: Bag, far: boolean) => {
    b.kind = KIND.plain
    b.tube(CREAM, 0, 0, 0, 0.05, 0, 1.7, 0, 0.05, far ? 4 : 8)
    b.kind = KIND.foil
    for (let k = 0; k < 6; k++) {
      const [a, e] = [(k / 6) * PI * 2, ((k + 0.8) / 6) * PI * 2]
      const v = [
        b.vert(0, 1.7, 0.12, ink(k % 2 ? c : d)),
        b.vert(cos(a) * 0.62, 1.7 + sin(a) * 0.62, 0.1, ink(k % 2 ? c : d)),
        b.vert(cos(e) * 0.4, 1.7 + sin(e) * 0.4, 0.28, ink(k % 2 ? c : d)),
      ]
      b.sheet(v[0], v[1], v[2])
    }
    b.kind = KIND.gloss
    ball(b, GOLD, 0, 1.7, 0.2, 0.1, undefined, 8, 6)
  }
  const cane = (b: Bag, far: boolean) => {
    b.kind = KIND.gloss
    const n = far ? 8 : 22
    for (let k = 0; k < n; k++) {
      const at = (u: number): [number, number] => {
        const h = u * 3.4
        if (h < 2.4) return [0, h]
        const a = ((h - 2.4) / 1) * PI
        return [0.4 - cos(a) * 0.4, 2.4 + sin(a) * 0.4]
      }
      const [p, q] = [at(k / n), at((k + 1) / n)]
      b.tube(
        k % 2 ? RED : '#ffffff',
        p[0],
        p[1],
        0,
        0.14,
        q[0],
        q[1],
        0,
        0.14,
        far ? 6 : 14,
      )
    }
  }
  const gnome = (tone: string) => (b: Bag, far: boolean) => {
    const n = far ? 8 : 20
    b.kind = KIND.gloss
    ball(b, tone, 0, 0.42, 0, 0.36, 0.42, n, n >> 1)
    ball(b, '#ffd9b8', 0, 0.94, 0.04, 0.22, undefined, n, n >> 1)
    ball(b, '#ffffff', 0, 0.78, 0.16, 0.24, 0.26, n, n >> 1)
    b.cone(RED, 0, 1.0, 0, 0.27, 0.72, n)
    ball(b, '#ff9a8a', 0, 0.94, 0.28, 0.06, undefined, 8, 5)
  }
  put(250, -13.6, trike, 1.5, 0.5)
  put(266, -14, wagon, 1.4, -0.4)
  put(279, 13.6, goal, 1.5, 0.2)
  put(298, -13.4, wagon, 1.4, 0.8)
  put(330, 13.2, trike, 1.5, -0.7)
  put(344, -13.6, goal, 1.5, -0.2)
  for (const [s, lat, c, d] of [
    [246, 13, RED, CREAM],
    [262, -13.2, GOLD, ROYAL],
    [285, 13, '#ff7ac4', CREAM],
    [310, -13, '#31b58f', GOLD],
    [340, -13, RED, GOLD],
    [366, 13.2, ROYAL, CREAM],
  ] as const)
    put(s, lat, pinwheel(c, d), 1.5)
  for (const s of [253, 271, 291, 309, 333, 352, 371])
    for (const side of [-1, 1])
      if (free(s, side)) put(s, side * 12.7, cane, 1.25, side)
  ;[254, 275, 294, 307, 329, 347].forEach((s, i) => {
    for (let k = 0; k < 2; k++)
      if (free(s, i % 2 ? 1 : -1))
        put(
          s + k * 1.5,
          (i % 2 ? 1 : -1) * (13.6 + k * 0.7),
          gnome(PARTY[(i + k) % PARTY.length]),
          1.4,
          k - 0.5,
        )
  })
  // Things full of air, tied down with string.
  put(309, 21, rex, 1.35, 0.35)
  put(352, -21, snowman, 1.15, -0.3)
  put(290, 20.6, (b, far) => penguin(b, far, GOLD), 1.1, 0.3)
  put(292.6, 18.8, (b, far) => penguin(b, far, '#ff8fc0'), 0.62, 0.2)
}

/**
 * What a street collects in thirty years: seams of tar, covers that rattle,
 * grids by the kerb, leaves of the liquidambar, and children with chalk.
 */
function asphalt(stage: Stage) {
  const { track } = stage
  const [A, Z] = [236, 372]
  const TAR = '#3d4350'
  // Seams of tar, which the sun has drawn as wavy as handwriting.
  const seam = (s0: number, l0: number, s1: number, l1: number, k: number) => {
    const n = Math.max(6, Math.round(Math.hypot(s1 - s0, l1 - l0) * 1.4))
    chalk(stage, s0, 0, (b) => {
      b.kind = KIND.gloss
      let old: number[] | null = null
      for (let i = 0; i <= n; i++) {
        const u = i / n
        const wob = (noise2(i * 0.35, k * 5) - 0.5) * 2.2
        const along = Math.abs(s1 - s0) > Math.abs(l1 - l0)
        const x = l0 + (l1 - l0) * u + (along ? wob : 0)
        const y = (s1 - s0) * u + (along ? 0 : wob)
        const w = 0.05 + 0.06 * noise2(i * 0.8, k)
        const now = [-1, 1].map((e) =>
          b.vert(x + (along ? e * w : 0), y + (along ? 0 : e * w), 0, ink(TAR)),
        )
        if (old) {
          b.sheet(old[0], old[1], now[1])
          b.sheet(old[0], now[1], now[0])
        }
        old = now
      }
    })
  }
  for (let k = 0; k < 11; k++) {
    const s = A + 6 + k * 11.6
    const h = hash(k * 3.7)
    if (k % 2) seam(s, -9.5 + h * 3, s + 2 + h * 3, 9 - h * 5, k)
    else seam(s, -6 + h * 12, s + 15 + h * 6, -6 + h * 12 + 3 * (h - 0.5), k)
  }
  // Covers: one for the water and one for whoever lives below.
  for (const [s, lat, r] of [
    [252, -4.4, 1.15],
    [283, 3.6, 1.15],
    [311, -2.2, 0.8],
    [344, 4.8, 1.15],
  ]) {
    const p = sampleAt(track, s)
    const at = { x: 0, y: 0, z: 0 }
    put(p, lat, 0.02, at)
    prop(stage, s, at.x, at.y, at.z, p.yaw, (b, far) => {
      const n = far ? 12 : 30
      b.kind = KIND.steel
      lathe(
        b,
        '#4a4f5a',
        0,
        0,
        0,
        [
          [r * 1.14, 0],
          [r * 1.12, 0.045],
          [r * 1.02, 0.045],
          [r * 1.01, 0.02],
          [0, 0.02],
        ],
        n,
      )
      if (far) return
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < 4 + k * 5; i++) {
          const a = (i / (4 + k * 5)) * PI * 2
          const q = r * (0.16 + k * 0.23)
          b.box('#6a707d', cos(a) * q, 0.03, sin(a) * q, 0.16, 0.03, 0.09, {
            y: -a,
          })
        }
    })
  }
  // Grids by the kerb, where the water of the hose finds the drain.
  for (const s of [246, 276, 306, 338, 362])
    for (const side of [-1, 1]) {
      const p = sampleAt(track, s)
      const edge = side * ((side < 0 ? p.leftW : p.rightW) - 0.75)
      patch(stage, s, s + 2.2, edge - 0.5, edge + 0.5, '#2b2f38', {
        lift: 0.02,
        far: false,
      })
      for (let k = 0; k < 6; k++)
        patch(
          stage,
          s + 0.1 + k * 0.38,
          s + 0.26 + k * 0.38,
          edge - 0.5,
          edge + 0.5,
          '#7c828e',
          { lift: 0.05, far: false, kind: KIND.steel },
        )
    }
  // Leaves, red and gold: here autumn comes at Christmas.
  const LEAVES = ['#c9402a', '#e0772c', '#e8b13a', '#a8322e', '#d2592a']
  for (let i = 0; i < 260; i++) {
    const s = A + hash(i * 1.71) * (Z - A)
    const h = (k: number) => hash(i * 2.3 + k * 5.9)
    const p = sampleAt(track, s)
    const side = h(1) < 0.5 ? -1 : 1
    const lat = side * ((side < 0 ? p.leftW : p.rightW) - 0.2 - h(2) ** 2.4 * 9)
    chalk(
      stage,
      s,
      lat,
      (b) => {
        b.kind = KIND.leaf
        const c = ink(LEAVES[i % 5])
        const r = 0.24 + h(3) * 0.2
        const mid = b.vert(0, 0, 0.6, c)
        const rim = Array.from({ length: 10 }, (_, k) => {
          const a = (k / 10) * PI * 2 + PI / 2
          const q = r * (k % 2 ? 0.42 : 1)
          return b.vert(cos(a) * q, sin(a) * q, k % 2 ? 0.3 : 2 * h(k), c)
        })
        rim.forEach((v, k) => b.sheet(mid, v, rim[(k + 1) % 10]))
      },
      h(4) * 6.3,
    )
  }
  // The youngest department of the race control.
  const write = (
    s: number,
    lat: number,
    text: string,
    high: number,
    c: string,
    turn = 0,
  ) => chalk(stage, s, lat, (b) => words(b, text, 0, 0, 0, high, c, 0.05), turn)
  write(271, -4.2, 'KARTS', 1.9, '#ff9ccb', 0.05)
  write(268.4, -4.2, 'THIS WAY', 1.15, '#fff2a8', 0.05)
  write(325, 2.8, 'GO JED!', 1.7, '#9adcff', -0.06)
  write(321, 2.8, 'BRAKES ARE', 1.05, '#ffffff', -0.06)
  write(319.2, 2.8, 'FOR DADS', 1.05, '#ffffff', -0.06)
  // A race track for smaller cars, with two bends too many.
  chalk(stage, 296, 4.6, (b) => {
    for (const [r, c] of [
      [1, '#ffffff'],
      [0.62, '#ffb0d6'],
    ] as const) {
      let old: number[] | null = null
      for (let k = 0; k <= 60; k++) {
        const a = (k / 60) * PI * 2
        const q = r * (3 + 0.75 * sin(a * 3) + 0.4 * cos(a * 5))
        const now = [q - 0.08, q + 0.08].map((e) =>
          b.vert(cos(a) * e * 0.8, sin(a) * e * 1.25, 0, ink(c)),
        )
        if (old) {
          b.sheet(old[0], old[1], now[1])
          b.sheet(old[0], now[1], now[0])
        }
        old = now
      }
    }
  })
}

export function* row(stage: Stage): Generator<string, void> {
  tunnel(stage)
  yield 'tunnel'
  garage(stage)
  yield 'garage'
  gardens(stage)
  yield 'gardens'
  trees(stage)
  overhead(stage)
  paving(stage)
  yield 'street'
  asphalt(stage)
  yield 'asphalt'
  frontage(stage)
  yield 'front gardens'
  lemonade(stage)
  basketball(stage)
  hoseReel(stage)
  void max
}
export type { Draw }
