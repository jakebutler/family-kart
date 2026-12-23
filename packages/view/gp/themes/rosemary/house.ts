// The shell of the house: walls, windows, roof, porch and garage. Shapes are
// given from the middle of the rug: x to the east, y above the floor, z to the
// south. The front door is at z = -62 and the patio doors are at z = 46.
import { type Bag, KIND } from '../../mesh'
import { ball, lathe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { FLOOR, face, prop, room } from './draw'
import { CHALK, CREAM, GLOW, GOLD, INK, RED, TERRACOTTA } from './palette'

export const HOUSE = { north: -62, south: 46, half: 20.6, wall: 13, ridge: 24 }
const { north: N, south: S, half: W, wall: H, ridge: TOP } = HOUSE

const STUCCO = '#f8e6c4'
const ROOMS = { kitchen: '#cfe3bd', living: '#ffe3ba', hall: '#c6e4f2' }
const wallTone = (z: number) =>
  z > 22 ? ROOMS.kitchen : z > -36 ? ROOMS.living : ROOMS.hall

/** Height of the roof over a place in the house. */
export const roofAt = (x: number) => H + (TOP - H) * (1 - Math.abs(x) / W)

type Hole = { z0: number; z1: number; y0: number; y1: number }
/** Windows on either long side. */
const PANES: Record<'west' | 'east', Hole[]> = {
  west: [
    { z0: 27, z1: 41, y0: 3, y1: 10 },
    { z0: -4, z1: 8, y0: 2, y1: 10 },
    { z0: -33, z1: -24, y0: 2, y1: 10 },
  ],
  east: [
    { z0: -23, z1: -5, y0: 1, y1: 11 },
    { z0: 8, z1: 18, y0: 3, y1: 10 },
    { z0: -56, z1: -48, y0: 4, y1: 10 },
  ],
}

function longWall(stage: Stage, side: number) {
  const holes = PANES[side < 0 ? 'west' : 'east']
  const x = side * (W - 0.35)
  const cuts = [N, -36, 22, S, ...holes.flatMap((h) => [h.z0, h.z1])].sort(
    (a, b) => a - b,
  )
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [z0, z1] = [cuts[i], cuts[i + 1]]
    if (z1 - z0 < 0.1) continue
    const mid = (z0 + z1) / 2
    const hole = holes.find((h) => mid > h.z0 && mid < h.z1)
    room(stage, mid, (b, far) => {
      const slab = (y0: number, y1: number) => {
        const [y, h, d] = [(y0 + y1) / 2, y1 - y0, z1 - z0]
        b.kind = KIND.stucco
        b.foot = 1
        b.box(STUCCO, x + side * 0.2, y, mid, 0.4, h, d)
        b.box(wallTone(mid), x - side * 0.15, y, mid, 0.3, h, d)
        b.foot = 0.8
        b.kind = KIND.plain
      }
      if (!hole) {
        slab(-3, H)
        // Panelling as high as a kart, like an oversized skirting board.
        b.box(CHALK, x - side * 0.42, 1.1, mid, 0.24, 2.2, z1 - z0)
        b.box(CHALK, x - side * 0.5, 2.3, mid, 0.4, 0.24, z1 - z0)
        return
      }
      slab(-3, hole.y0)
      slab(hole.y1, H)
      const wide = z1 - z0
      const tall = hole.y1 - hole.y0
      const y = (hole.y0 + hole.y1) / 2
      b.box(CHALK, x, hole.y0 + 0.1, mid, 1.5, 0.35, wide + 1)
      b.box(CHALK, x, hole.y1 - 0.1, mid, 1, 0.4, wide + 0.6)
      for (const z of [z0 + 0.2, z1 - 0.2])
        b.box(CHALK, x, y, z, 0.9, tall, 0.4)
      b.box(CHALK, x, y, mid, 0.24, 0.24, wide)
      if (far) return
      for (const u of [1 / 3, 2 / 3])
        b.box(CHALK, x, y, z0 + wide * u, 0.24, tall, 0.24)
      // Curtains, tied back.
      const cloth = z0 > 20 ? '#e8674a' : z0 > -36 ? '#c8452f' : '#3f7fc4'
      for (const [z, d] of [
        [z0 - 0.4, 1],
        [z1 + 0.4, -1],
      ])
        for (let k = 0; k < 4; k++)
          b.tube(
            cloth,
            x - side * 0.75,
            hole.y0 - 1,
            z + d * k * 0.2,
            0.28,
            x - side * 0.75,
            hole.y1 + 0.7,
            z + d * k * 0.42,
            0.26,
            5,
            false,
          )
      const rod = hole.y1 + 0.8
      b.tube(
        GOLD,
        x - side * 0.8,
        rod,
        z0 - 1.4,
        0.12,
        x - side * 0.8,
        rod,
        z1 + 1.4,
        0.12,
        5,
      )
    })
  }
}

const TILE = ['#c4552f', '#cf6238', '#b84c2a']
/** Stretches of roof that are open to the sky, so that the sun gets in. */
const SKYLIGHTS = [
  [28, 38],
  [2, 14],
  [-26, -14],
  [-54, -44],
]

function roofs(stage: Stage) {
  const eave = W + 2.4
  const lift = (x: number) => H + (TOP - H) * (1 - x / W)
  const cuts = [S + 2, ...SKYLIGHTS.flat(), N - 2].sort((a, b) => b - a)
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [z1, z0] = [cuts[i], cuts[i + 1]]
    const mid = (z0 + z1) / 2
    const open = SKYLIGHTS.some(([a, c]) => mid > a && mid < c)
    room(stage, mid, (b, far) => {
      const rows = far ? 4 : 8
      for (const side of [-1, 1])
        for (let r = 0; r < rows; r++) {
          const x0 = (eave * r) / rows
          const x1 = (eave * (r + 1)) / rows
          if (open && x0 >= eave * 0.24 && x1 <= eave * 0.76) continue
          const y0 = lift(x0)
          const y1 = lift(x1)
          // Each row of tiles steps over the next.
          const over = far ? 0.35 : 0.55
          const [p, q] = side > 0 ? [z1, z0] : [z0, z1]
          b.kind = KIND.tile
          face(
            b,
            TILE[(r + i) % 3],
            [side * x1, y1 + over, p],
            [side * x1, y1 + over, q],
            [side * x0, y0 + 0.35, p],
            [side * x0, y0 + 0.35, q],
          )
          b.kind = KIND.plain
          if (!far)
            face(
              b,
              '#93391f',
              [side * x1, y1, p],
              [side * x1, y1, q],
              [side * x1, y1 + over, p],
              [side * x1, y1 + over, q],
            )
          // The boards that you see from inside.
          b.kind = KIND.wood
          face(
            b,
            r % 2 ? '#f0d9b0' : '#e9cfa2',
            [side * x0, y0, p],
            [side * x0, y0, q],
            [side * x1, y1, p],
            [side * x1, y1, q],
            0.95,
          )
          b.kind = KIND.plain
        }
      if (open)
        for (const side of [-1, 1]) {
          const [x0, x1] = [eave * 0.25, eave * 0.75]
          for (const z of far ? [z0, z1] : [z0, mid, z1])
            b.tube(
              CHALK,
              side * x0,
              lift(x0) + 0.2,
              z,
              0.22,
              side * x1,
              lift(x1) + 0.2,
              z,
              0.22,
              4,
            )
          for (const x of far ? [x0, x1] : [x0, (x0 + x1) / 2, x1])
            b.tube(
              CHALK,
              side * x,
              lift(x) + 0.2,
              z0,
              0.22,
              side * x,
              lift(x) + 0.2,
              z1,
              0.22,
              4,
            )
        }
      b.box('#a8432a', 0, TOP + 0.6, mid, 1.3, 0.6, z1 - z0)
    })
  }
  // Timber trusses hold it up.
  for (const z of [S - 2, 20, 0, -12, -28, -56])
    room(stage, z, (b, far) => {
      const c = '#a8703f'
      b.kind = KIND.wood
      b.box(c, 0, H + 0.3, z, W * 2, 0.8, 0.7)
      b.box(c, 0, (H + TOP) / 2, z, 0.7, TOP - H, 0.7)
      if (!far)
        for (const s of [-1, 1])
          b.tube(
            c,
            0,
            H + 1.4,
            z,
            0.32,
            s * 10.5,
            roofAt(10.5) - 0.4,
            z,
            0.32,
            4,
          )
      b.kind = KIND.plain
    })
}

/** A wall from side to side with a doorway in it. */
function gate(
  b: Bag,
  z: number,
  thick: number,
  color: string,
  [w, h, arch]: readonly [wide: number, high: number, arch: number],
  foot: number,
) {
  const curve =
    arch > 0
      ? Array.from({ length: 9 }, (_, i) => {
          const a = Math.PI - (i / 8) * Math.PI
          return [Math.cos(a) * w, h + Math.sin(a) * arch] as const
        })
      : ([
          [-w, h],
          [w, h],
        ] as const)
  b.kind = KIND.stucco
  plate(
    b,
    color,
    [
      [-W, foot],
      [-w, foot],
      ...curve,
      [w, foot],
      [W, foot],
      [W, H],
      [0, TOP],
      [-W, H],
    ],
    z - thick / 2,
    z + thick / 2,
  )
  b.kind = KIND.plain
  // A frame round the opening, on both faces.
  const path = [[-w, foot] as const, ...curve, [w, foot] as const]
  for (let i = 0; i + 1 < path.length; i++) {
    const [p, q] = [path[i], path[i + 1]]
    b.box(
      CHALK,
      (p[0] + q[0]) / 2,
      (p[1] + q[1]) / 2,
      z,
      Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.6,
      0.7,
      thick + 0.7,
      { z: Math.atan2(q[1] - p[1], q[0] - p[0]) },
    )
  }
}

function ends(stage: Stage) {
  room(stage, N + 0.5, (b, far) => {
    gate(b, N, 0.9, STUCCO, [8.6, 8.2, 3], -4)
    // A round window under the ridge.
    const n = far ? 8 : 16
    const ring = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2
      return [Math.cos(a) * 2, 17 + Math.sin(a) * 2] as const
    })
    b.kind = KIND.glass
    b.phase = 0.4
    plate(b, GLOW, ring, N - 0.56, N + 0.56)
    b.phase = 0
    b.kind = KIND.plain
    for (const r of [0, Math.PI / 2])
      b.box(CHALK, 0, 17, N, 4.2, 0.3, 1.5, { z: r })
    // Double doors stand wide open.
    for (const s of [-1, 1]) {
      b.kind = KIND.gloss
      b.box('#2f8f83', s * 9.2, 4.6, N - 4.6, 0.5, 9.2, 8)
      if (!far) {
        for (const [y, h] of [
          [2.4, 3],
          [6.4, 4],
        ])
          b.box('#3fa89a', s * 8.9, y, N - 4.6, 0.3, h, 6)
        ball(b, GOLD, s * 8.7, 4.3, N - 7.7, 0.45, undefined, 8, 5)
      }
      b.kind = KIND.plain
    }
  })
  room(stage, S - 1, (b, far) => {
    gate(b, S, 0.9, STUCCO, [13, 10.4, 0], -1)
    // Glass doors, slid aside.
    for (const s of [-1, 1]) {
      const x = s * 16.4
      b.kind = KIND.glass
      b.phase = 0.4 + s * 0.1
      b.box(GLOW, x, 5, S + 0.7, 6.2, 9.4, 0.16)
      b.phase = 0
      b.kind = KIND.plain
      for (const k of [-3.1, 0, 3.1])
        b.box(CHALK, x + k, 5, S + 0.75, 0.4, 9.8, 0.3)
      for (const y of [0.3, 9.7]) b.box(CHALK, x, y, S + 0.75, 6.6, 0.4, 0.3)
      if (!far)
        b.tube(
          GOLD,
          x - s * 2.7,
          4,
          S + 1,
          0.12,
          x - s * 2.7,
          6,
          S + 1,
          0.12,
          5,
        )
    }
  })
  room(stage, 22, (b) => gate(b, 22, 0.8, ROOMS.living, [13.4, 7, 3.4], 0))
  room(stage, -36, (b) => gate(b, -36, 0.8, ROOMS.hall, [13.4, 7, 3.4], 0))
}

/** A roof with four slopes, its ridge along the longer side. */
export function hip(
  b: Bag,
  far: boolean,
  x: number,
  z: number,
  w: number,
  d: number,
  y: number,
  rise: number,
) {
  const turned = d > w
  const a = (turned ? d : w) / 2 + 1.4
  const c = (turned ? w : d) / 2 + 1.4
  const ridge = a - c
  const rows = far ? 1 : 4
  const from = b.pos.length
  b.kind = KIND.tile
  const at = (u: number, lift = 0) => ({
    a: a + (ridge - a) * u,
    c: c * (1 - u),
    y: y + rise * u + lift,
  })
  type Ring = ReturnType<typeof at>
  /** The four sides between two rings, the lower one first. */
  const band = (p: Ring, q: Ring, tone: string) => {
    const corners = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ]
    corners.forEach(([i, k], n) => {
      const [j, m] = corners[(n + 1) % 4]
      face(
        b,
        tone,
        [i * p.a, p.y, k * p.c],
        [j * p.a, p.y, m * p.c],
        [i * q.a, q.y, k * q.c],
        [j * q.a, q.y, m * q.c],
      )
    })
  }
  const lip = far ? 0 : 0.24
  for (let r = 0; r < rows; r++) {
    band(at(r / rows, lip), at((r + 1) / rows), TILE[r % 3])
    // The edge of the next row of tiles.
    if (lip) band(at(r / rows), at(r / rows, lip), '#93391f')
  }
  b.kind = KIND.plain
  b.box('#f3dcb4', 0, y - 0.1, 0, a * 2, 0.4, c * 2)
  b.rework(from, (v) =>
    turned ? v.set(x + v.z, v.y, z - v.x) : v.set(x + v.x, v.y, z + v.z),
  )
}

/** A window with lamplight behind it, on a wall that faces `dz`. */
export function glazing(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  dz: number,
  flowers = true,
) {
  b.box(CHALK, x, y, z, w + 0.8, h + 0.8, 0.4)
  b.kind = KIND.glass
  // Everybody is at home, and leaves every light on.
  b.box('#ffd98a', x, y, z + dz * 0.14, w, h, 0.3)
  b.kind = KIND.plain
  if (far) return
  b.box(CHALK, x, y, z + dz * 0.3, 0.24, h, 0.14)
  b.box(CHALK, x, y, z + dz * 0.3, w, 0.24, 0.14)
  if (!flowers) return
  b.box(TERRACOTTA, x, y - h / 2 - 0.7, z + dz * 0.7, w + 0.8, 0.7, 1)
  b.kind = KIND.leaf
  for (let i = 0; i < 5; i++)
    b.lump(
      ['#5aa843', '#6fb84f'][i % 2],
      x - w / 2 + (w * (i + 0.5)) / 5,
      y - h / 2 - 0.2,
      z + dz * 0.7,
      0.6,
      0.5,
      0.5,
      i + x,
      0,
      ['#ff6f91', GOLD, '#fff'][i % 3],
    )
  b.kind = KIND.plain
}

/** The rest of the house, seen from the street and from the back garden. */
function wings(stage: Stage) {
  const wall = (
    b: Bag,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    b.kind = KIND.stucco
    b.box(STUCCO, x, y, z, w, h, d)
    b.kind = KIND.plain
  }
  // The garage, to the right of the front door.
  prop(stage, 60, 0, FLOOR, 0, 0, (b, far) => {
    wall(b, 33.5, 3, -49, 25, 14, 22)
    hip(b, far, 33.5, -49, 25, 22, 10, 6)
    b.box(CHALK, 34, 2.6, -60.2, 18.4, 9.4, 0.4)
    const rows = far ? 1 : 4
    for (let r = 0; r < rows; r++) {
      const h = 8.4 / rows
      const y = -1.6 + h * (r + 0.5)
      b.box('#e8ddc6', 34, y, -60.45, 17.2, h - 0.16, 0.3)
      if (!far)
        for (let k = 0; k < 4; k++)
          b.box('#f6eedd', 27.7 + k * 4.2, y, -60.6, 3.4, h - 0.8, 0.16)
    }
    // A hoop over the door.
    b.box('#ffffff', 34, 14.4, -60.9, 4.4, 3, 0.3)
    b.box(RED, 34, 14, -61.1, 1.7, 1.3, 0.1)
    b.box('#ffffff', 34, 14, -61.16, 1.3, 0.9, 0.1)
    if (!far)
      lathe(
        b,
        '#ff7a22',
        34,
        13.1,
        -62.1,
        [
          [0.85, 0],
          [0.95, 0.12],
          [0.85, 0.2],
        ],
        10,
      )
  })
  // Bedrooms and the chimney, to the left.
  prop(stage, 30, 0, FLOOR, 0, 0, (b, far) => {
    wall(b, -32, 4, -20, 23, 24, 44)
    hip(b, far, -32, -20, 23, 44, 16, 7)
    for (const x of [-38, -28])
      for (const y of [3.4, 11]) {
        glazing(b, far, x, y, -42.1, 5, 4.4, -1)
        glazing(b, far, x, y, 2.1, 5, 4.4, 1)
      }
  })
  prop(stage, 14, 0, FLOOR, 0, 0, (b, far) => {
    b.kind = KIND.brick
    b.box('#b8573a', -22.4, 12, -14, 3.6, 34, 6)
    b.kind = KIND.plain
    b.box(CREAM, -22.4, 29.4, -14, 4.4, 1, 7)
    if (!far)
      for (const z of [-15.4, -12.6])
        lathe(
          b,
          TERRACOTTA,
          -22.4,
          29.8,
          z,
          [
            [0.8, 0],
            [0.7, 1.6],
            [0.9, 1.8],
          ],
          8,
        )
  })
  // The porch and its lanterns.
  room(stage, N + 1, (b, far) => {
    const z = N - 8.8
    const w = 13
    for (const s of [-1, 1]) {
      b.box(CHALK, s * 11.6, 3.6, z, 1.5, 15, 1.5)
      b.kind = KIND.brick
      b.box('#c4684a', s * 11.6, -0.6, z, 2.4, 6.4, 2.4)
      b.kind = KIND.plain
    }
    // Its gable looks at the street.
    b.kind = KIND.stucco
    plate(
      b,
      STUCCO,
      [
        [-w, 11],
        [w, 11],
        [0, 16],
      ],
      z - 0.3,
      z + 0.3,
    )
    b.kind = KIND.tile
    for (const s of [-1, 1])
      b.box(
        TILE[0],
        (s * (w + 0.6)) / 2,
        13.7,
        z + 3.2,
        Math.hypot(w + 1.4, 5.5),
        0.6,
        9.4,
        { z: -s * Math.atan2(5, w) },
      )
    b.kind = KIND.plain
    b.box(CHALK, 0, 10.9, z, w * 2 + 1, 0.8, 0.9)
    if (far) return
    for (const s of [-1, 1]) {
      b.box(INK, s * 7, 10, z, 0.12, 1.4, 0.12)
      b.glow = 1
      ball(b, '#ffb84a', s * 7, 8.8, z, 0.62, 0.8, 8, 6)
      b.glow = 0
      b.box(INK, s * 7, 9.6, z, 1.1, 0.2, 1.1)
    }
  })
  for (const s of [-1, 1])
    stage.lamps.add(s * 7, FLOOR + 8, N - 8.8, '#ffb566', 17, 1.5)
}

export function* house(stage: Stage): Generator<string, void> {
  longWall(stage, -1)
  longWall(stage, 1)
  roofs(stage)
  yield 'roofs'
  ends(stage)
  yield 'ends'
  wings(stage)
  yield 'wings'
  const { signs } = stage
  const over = (
    z: number,
    text: string,
    y: number,
    w: number,
    h: number,
    style: 'wood' | 'warn' = 'wood',
  ) => signs.add(text, style, 0, FLOOR + y, z, 0, w, h, false)
  // Over each doorway, on the side that drivers see.
  over(22.6, 'NO RUNNING IN THE HOUSE. DRIVING IS FINE.', 11.9, 15, 1.9)
  over(-35.4, 'SHOES OFF. WHEELS ON.', 11.9, 11, 1.8)
  over(N + 0.7, 'MIND THE STEP', 13, 8, 1.8, 'warn')
  // On the garage, for the neighbours.
  signs.add(
    'GO, EMERSON, ELIZA & EVERLYN!',
    'banner',
    34,
    FLOOR + 8.8,
    -61,
    Math.PI,
    17,
    2.6,
    false,
  )
  signs.add(
    'COME IN. WIPE YOUR WHEELS.',
    'wood',
    0,
    FLOOR + 12.7,
    N - 9.2,
    Math.PI,
    10,
    1.7,
    false,
  )
}
