// Christmas on Rosemary Row, where it never snows. That stops nobody: the
// snowmen are made of whatever the neighbors had, and flamingos pull the
// sleigh.
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import {
  candyCane,
  greatTree,
  lights as strand,
  present,
  SNOW,
  snowman,
  wreath,
} from '../../festive'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { FLOOR, INFIELD, prop, room } from './draw'
import { HOUSE, roofAt } from './house'
import { GOLD, INK, PARTY, RED, ROYAL, WOOD } from './palette'
import { baseball, soccerBall } from './park'
import { TREE } from './indoors'

const R = ROSEMARY
const { sin, cos, PI } = Math
type Spot = readonly [number, number, number]

/** Everything here is oversized, so fewer and larger bulbs do. */
const lights = (
  b: Bag,
  from: Spot,
  to: Spot,
  far: boolean,
  sag = 0.5,
  gap = 1.1,
  size = 0.28,
) => strand(b, from, to, far, sag, gap * 1.6, size * 1.25)

/** A Santa hat, for anyone. */
function hat(b: Bag, x: number, y: number, z: number, r: number, far: boolean) {
  const n = far ? 6 : 10
  b.tube('#e0263a', x, y, z, r, x, y + r * 1.1, z, r * 0.62, n)
  b.tube(
    '#e0263a',
    x,
    y + r * 1.1,
    z,
    r * 0.62,
    x + r * 0.9,
    y + r * 1.7,
    z,
    r * 0.16,
    n,
  )
  b.tube(SNOW, x, y - r * 0.12, z, r * 1.16, x, y + r * 0.3, z, r * 1.14, n)
  ball(b, SNOW, x + r * 1.05, y + r * 1.62, z, r * 0.3, undefined, 7, 5)
}

/** A sleigh, and the birds of the front lawn in harness. Heads for -z. */
function sleigh(b: Bag, far: boolean) {
  const n = far ? 6 : 10
  b.phase = 0.3
  b.sway = 0.12
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? 1.5 : -1.5
    const z = -5 - Math.floor(i / 2) * 3.8
    const c = ['#ff8fb8', '#ff7aa8'][i % 2]
    ball(b, c, x, 1.4, z, 0.8, 0.62, n, 6)
    b.cone(c, x, 1.5, z + 0.9, 0.4, 0.7, 5)
    pipe(
      b,
      c,
      [
        [x, 1.6, z - 0.6],
        [x, 2.6, z - 1.2],
        [x, 3.2, z - 0.8],
        [x, 3.5, z - 1.3],
      ],
      0.17,
      far ? 4 : 6,
    )
    ball(b, c, x, 3.5, z - 1.3, 0.3, undefined, 7, 5)
    b.cone('#2c2430', x, 3.2, z - 1.62, 0.12, 0.3, 4)
    for (const s of [-1, 1]) {
      b.tube(
        '#ff9a6a',
        x + s * 0.2,
        1,
        z,
        0.07,
        x + s * 0.3,
        0,
        z + 0.5,
        0.06,
        4,
      )
      // Antlers, tied on with a ribbon.
      if (!far)
        pipe(
          b,
          WOOD,
          [
            [x + s * 0.12, 3.7, z - 1.2],
            [x + s * 0.5, 4.3, z - 1.1],
            [x + s * 0.4, 4.8, z - 1.2],
          ],
          0.06,
          4,
        )
    }
    b.glow = 1
    if (i > 3) ball(b, '#ff3a2a', x, 3.42, z - 1.68, 0.16, undefined, 6, 4)
    b.glow = 0
  }
  for (const s of [-1, 1]) {
    b.tube(GOLD, s * 1.5, 1.6, -13, 0.06, s * 1.2, 1.4, -1.6, 0.06, 4)
    pipe(
      b,
      GOLD,
      [
        [s * 1.3, 0.4, -2.6],
        [s * 1.3, -0.1, -1.8],
        [s * 1.3, -0.1, 2.6],
      ],
      0.13,
      5,
    )
  }
  // The sleigh itself, from the side.
  b.kind = KIND.gloss
  const from = b.pos.length
  plate(
    b,
    '#d32338',
    [
      [-2.2, 0.3],
      [2.2, 0.3],
      [2.8, 2.9],
      [1.7, 2.9],
      [1.1, 1.6],
      [-1.2, 1.4],
      [-2.2, 2.2],
      [-2.7, 1.9],
    ],
    -1.4,
    1.4,
    GOLD,
  )
  b.rework(from, (v) => v.set(-v.z, v.y, v.x))
  b.kind = KIND.plain
  // Santa brought sunglasses.
  ball(b, '#e0263a', 0, 2.5, 0.2, 1, 1.1, n, 6)
  ball(b, '#f3cfae', 0, 3.9, 0, 0.62, undefined, n, 6)
  lathe(
    b,
    SNOW,
    0,
    3.1,
    -0.12,
    [
      [0.3, 0],
      [0.72, 0.45],
      [0.6, 0.72],
    ],
    n,
  )
  b.box(INK, 0, 4, -0.56, 1, 0.24, 0.2)
  hat(b, 0, 4.3, 0, 0.62, far)
  // A sack of what everybody asked for.
  ball(b, '#8a5a34', 0, 2.8, 2.2, 1.2, 1.5, n, 6)
  for (let i = 0; i < 3; i++)
    present(b, PARTY[i], i - 1, 3.6, 2.2 + (i % 2) * 0.4, 0.8, i, far)
  b.sway = b.phase = 0
}

/** A paper bag with a candle in it. Whole streets of them glow at night. */
function lantern(b: Bag) {
  b.glow = 0.75
  b.box('#ffc879', 0, 0.55, 0, 0.8, 1.1, 0.6)
  b.glow = 0.25
  b.box('#f0d2a4', 0, 1.16, 0, 0.84, 0.16, 0.64)
  // A star, cut out with nail scissors.
  b.glow = 1
  for (const turn of [0, Math.PI / 4])
    b.box('#fff6d0', 0, 0.58, 0.3, 0.32, 0.32, 0.05, { z: turn })
  b.glow = 0
  b.box('#c9925a', 0, 0.06, 0, 0.86, 0.14, 0.66)
}

const SCARF = '#e0263a'
/** Three balls, coal eyes and a carrot. Faces +z. */
function faceOn(b: Bag, y: number, r: number) {
  for (const s of [-1, 1])
    ball(
      b,
      INK,
      s * r * 0.36,
      y + r * 0.24,
      r * 0.88,
      r * 0.13,
      undefined,
      6,
      4,
    )
  b.tube(
    '#ff8a2a',
    0,
    y,
    r * 0.92,
    r * 0.16,
    0,
    y - r * 0.05,
    r * 1.8,
    r * 0.02,
    6,
  )
  for (let i = -2; i <= 2; i++)
    ball(
      b,
      INK,
      i * r * 0.17,
      y - r * 0.42 + i * i * r * 0.035,
      r * 0.86,
      r * 0.06,
      undefined,
      5,
      3,
    )
}
const arms = (b: Bag, y: number, r: number) => {
  for (const s of [-1, 1]) {
    b.tube(
      WOOD,
      s * r * 0.8,
      y,
      0,
      r * 0.08,
      s * r * 2,
      y + r * 0.7,
      r * 0.1,
      r * 0.05,
      4,
    )
    b.tube(
      WOOD,
      s * r * 1.7,
      y + r * 0.52,
      0.08,
      r * 0.05,
      s * r * 1.9,
      y + r * 1.1,
      0,
      r * 0.03,
      4,
    )
  }
}
type Orb = (
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) => void
const ballman = (orb: Orb, brim: string) => (b: Bag, far: boolean) => {
  orb(b, far, 0, 1.4, 0, 1.6)
  orb(b, far, 0, 3.6, 0, 1.2)
  orb(b, far, 0, 5.3, 0, 0.9)
  b.tube(SCARF, 0, 4.4, 0, 0.92, 0, 4.7, 0, 0.86, far ? 7 : 12)
  b.box(SCARF, 0.5, 3.8, 1, 0.4, 1.4, 0.16, { z: 0.15 })
  faceOn(b, 5.3, 0.9)
  arms(b, 3.7, 1.1)
  lathe(
    b,
    brim,
    0,
    5.8,
    0,
    [
      [1, 0],
      [0.9, 0.1],
      [0.74, 0.5],
      [0, 0.72],
    ],
    far ? 7 : 12,
  )
  b.box(brim, 0, 5.86, 1.05, 1.2, 0.12, 0.8)
}

/** The one by the pool did not think this through. */
function melting(b: Bag, far: boolean) {
  const n = far ? 8 : 16
  b.wet = 0.6
  lathe(
    b,
    '#bfe8f6',
    0,
    0.02,
    0,
    [
      [3.4, 0],
      [2.6, 0.1],
      [0, 0.12],
    ],
    n,
  )
  b.wet = 0
  lathe(
    b,
    SNOW,
    0,
    0,
    0,
    [
      [2.3, 0],
      [1.9, 0.6],
      [1.5, 1.6],
      [1, 2],
      [0, 2.1],
    ],
    n,
  )
  ball(b, SNOW, 0.12, 2.7, 0, 0.95, 0.84, n, 7)
  b.box(INK, 0.12, 2.94, 0.78, 1.5, 0.12, 0.2)
  for (const s of [-1, 1]) b.box(INK, 0.12 + s * 0.4, 2.8, 0.84, 0.6, 0.4, 0.16)
  b.tube('#ff8a2a', 0.12, 2.56, 0.85, 0.15, 0.12, 2.2, 1.6, 0.03, 6)
  hat(b, 0.12, 3.4, 0, 0.62, far)
  // A tall cold drink in a stick of a hand.
  b.tube(WOOD, 1.2, 1.5, 0, 0.1, 2.6, 2.3, 0.4, 0.07, 4)
  b.tube('#ffb02e', 2.7, 2.1, 0.4, 0.26, 2.7, 2.9, 0.4, 0.36, n)
  b.tube(RED, 2.8, 2.8, 0.4, 0.05, 3, 3.6, 0.4, 0.05, 4)
}

function pile(b: Bag, far: boolean, n: number, seed: number, wide = 1) {
  for (let i = 0; i < (far ? Math.ceil(n / 2) : n); i++) {
    const w = (1.2 + hash(seed + i) * 1.4) * wide
    const a = i * 2.4 + seed
    const r = i ? (0.9 + i * 0.32) * wide : 0
    present(
      b,
      PARTY[(i + Math.floor(seed)) % 5],
      Math.cos(a) * r,
      0,
      Math.sin(a) * r,
      w,
      seed + i,
      far,
    )
  }
}

/** Two poles and a string of bulbs over the road. */
function across(
  stage: Stage,
  s: number,
  high: number,
  sag = 1.1,
  wreaths = true,
) {
  const p = stage.sample(s)
  const l = -(reach(p, -1) + 1.4)
  const r = reach(p, 1) + 1.4
  stage.stand(stage.onRoad(s), (b, far) => {
    for (const x of [l, r]) {
      for (let i = 0; i < (far ? 1 : 7); i++) {
        const k = far ? high + 0.6 : (high + 0.6) / 7
        b.tube(
          i % 2 ? '#ffffff' : '#e0263a',
          x,
          i * k - 0.6,
          0,
          0.2,
          x,
          (i + 1) * k - 0.6,
          0,
          0.2,
          far ? 4 : 6,
          false,
        )
      }
      ball(b, GOLD, x, high + 0.2, 0, 0.36, undefined, 7, 5)
      if (wreaths && !far) wreath(b, x, high - 1.4, 0.24, 0.6)
    }
    lights(b, [l, high, 0], [r, high, 0], far, sag, 1.1, 0.28)
  })
}

function home(stage: Stage) {
  const { north: N, south: S, half: W, ridge } = HOUSE
  const edge = W + 2.2
  // Along the gables, front and back, and along both long eaves.
  for (const [z, s] of [
    [N - 2.3, 60],
    [S + 2.3, 1214],
  ])
    prop(stage, s, 0, FLOOR, 0, 0, (b, far) => {
      for (const side of [-1, 1])
        lights(
          b,
          [side * edge, roofAt(edge) + 0.6, z],
          [0, ridge + 0.6, z],
          far,
          0,
          1.2,
          0.36,
        )
    })
  prop(stage, 60, 0, FLOOR, 0, PI, (b, far) => {
    // Seen from the street, so turned round: x runs to the west.
    wreath(b, 0, 17, 0.9 - N, 2.7, far)
    lights(b, [-47.4, 10.1, 61.6], [-19.6, 10.1, 61.6], far, 0.2, 1.2, 0.34)
    lights(b, [19.1, 16.1, 43.6], [44.9, 16.1, 43.6], far, 0.2, 1.2, 0.34)
    for (const s of [-1, 1]) wreath(b, s * 14.8, 7, 0.9 - N, 1.7, far)
  })
  room(stage, S, (b, far) => {
    lights(b, [-19, 11.4, S + 1.1], [19, 11.4, S + 1.1], far, 0.8, 1.2, 0.34)
    wreath(b, 0, 15.4, S + 0.7, 2.2, far)
  })
  // Garlands indoors, from beam to beam.
  for (const [z, q] of [
    [20, 0],
    [0, -12],
    [-28, -56],
  ])
    room(stage, z, (b, far) => {
      for (const s of [-1, 1])
        lights(
          b,
          [s * W * 0.94, 12, z],
          [s * W * 0.94, 12, q],
          far,
          1.3,
          1.3,
          0.34,
        )
      lights(b, [-W, 12.7, z], [W, 12.7, z], far, 1.8, 1.3, 0.34)
    })
  // The tree got even more presents. Somebody counts them twice an hour.
  room(stage, TREE.z, (b, far) => {
    for (let i = 0; i < (far ? 3 : 7); i++) {
      const a = 1.9 + i * 0.42
      present(
        b,
        PARTY[i % 5],
        TREE.x + Math.cos(a) * 6.4,
        0,
        TREE.z + Math.sin(a) * 6.4,
        1.5 + hash(i) * 0.9,
        i,
        far,
      )
    }
  })
  // Canes line the front steps.
  for (let i = 0; i < 6; i++)
    for (const side of [-1, 1]) {
      const s = 66 + i * 5
      stage.close(
        stage.onRoad(s, side * (reach(stage.sample(s), side) + 0.5)),
        (b) => candyCane(b, 3.4, i),
        1,
        side < 0 ? 0 : PI,
      )
    }
}

function row(stage: Stage) {
  // Eaves of the villas, whose front is at +z.
  const rows: [s: number, lat: number, scale: number][] = [
    [106, -30, 1.35],
    [129, -29, 1.35],
    [176, -27, 1.4],
    [226, -29, 1.4],
    [156, 39, 1.35],
    [184, 41, 1.35],
    [212, 41, 1.35],
    [240, 38, 1.35],
  ]
  rows.forEach(([s, lat, scale], i) =>
    stage.stand(
      stage.site(s, lat),
      (b, far) => {
        lights(b, [-11.3, 7.8, 5.5], [4.5, 7.8, 5.5], far, 0.1, 0.9, 0.24)
        lights(b, [1.1, 4.6, 7.5], [12.9, 4.6, 7.5], far, 0.1, 0.9, 0.24)
        if (!far) wreath(b, -3, 1.9, 6.05, 0.62)
        if (i % 3 === 1) hat(b, -3.4, 11, -1, 1.5, far)
      },
      scale,
    ),
  )
  // Higher than any trampoline throws a kart.
  const up = stage.onRoad(206, 1)
  prop(stage, 206, up.x, up.y + 17, up.z, up.yaw + 0.25, sleigh, 1.35)
  for (const [s, lat] of [
    [118, -20],
    [170, -21],
    [222, -21],
  ])
    stage.stand(stage.site(s, lat), (b, far) => pile(b, far, 6, s))
  stage.stand(stage.site(139, 19), (b, far) => snowman(b, far), 1.7, -0.3)
  // None on the inside of the bend, where the camera comes past.
  for (let s = 108; s < 242; s += 9)
    if (s < 120 || s > 140)
      stage.close(stage.onRoad(s, -10.9), (b) => candyCane(b, 2.8, s))
}

function sports(stage: Stage) {
  const goal = stage.onRoad(R.goal)
  prop(stage, R.goal, goal.x, goal.y, goal.z, goal.yaw, (b, far) => {
    for (const s of [-1, 1])
      lights(b, [s * 14.1, 0.6, 0.5], [s * 14.1, 9, 0.5], far, 0, 0.9, 0.34)
    lights(b, [-14, 9.4, 0.6], [14, 9.4, 0.6], far, 0.3, 1.1, 0.34)
  })
  const soccer: Orb = (b, far, x, y, z, r) => soccerBall(b, far, x, y, z, r)
  const base: Orb = (b, far, x, y, z, r) => baseball(b, far, x, y, z, r)
  stage.stand(stage.site(344, -18.4), ballman(soccer, '#8ce04a'), 1.15, 0.6)
  stage.stand(stage.site(336, 18.6), ballman(soccer, ROYAL), 1, -0.6)
  stage.stand(stage.site(534, -13), ballman(base, ROYAL), 1.1, 0.4)
  // Presents wait at the corner flags.
  for (const [s, lat] of [
    [262, -18],
    [262, 18],
  ])
    stage.stand(stage.site(s, lat), (b, far) => pile(b, far, 6, s + lat, 1.25))
  for (const s of [276, 300, 324]) {
    const p = stage.onRoad(s)
    prop(stage, s, p.x, p.y, p.z, p.yaw, (b, far) =>
      lights(b, [-24, 13, 0], [24, 13, 0], far, 3.4, 1.7, 0.5),
    )
  }
  // The great tree of the neighborhood stands behind the mound, and not in
  // front of the bat.
  prop(
    stage,
    500,
    282,
    stage.land.height(282, -184) - 0.4,
    -184,
    0,
    (b, far) => {
      greatTree(b, 25, far)
      pile(b, far, 8, 3, 1.4)
    },
  )
  stage.land.cast(282, -184, 7, 7, 0.4)
  // Bulbs between the light towers, all round the bases.
  for (const s of [432, 470, 494, 548, 566, 590]) across(stage, s, 9.6, 1)
  const post = stage.onRoad(R.bat, -17)
  prop(stage, R.bat, post.x, post.y, post.z, post.yaw, (b, far) =>
    wreath(b, 0, 4.6, 2.2, 1.4, far),
  )
}

function flight(stage: Stage) {
  // Wreaths over both ends of the drain, bulbs along the ribs.
  for (let s: number = R.drain[0] + 8; s < R.drain[1]; s += 13) {
    const p = stage.onRoad(s)
    prop(stage, s, p.x, p.y, p.z, p.yaw, (b, far) => {
      lights(b, [-12.2, 3, 0], [-6, 5.3, 0], far, 0, 1, 0.26)
      lights(b, [-6, 5.3, 0], [6, 5.3, 0], far, 0.2, 1, 0.26)
      lights(b, [6, 5.3, 0], [12.2, 3, 0], far, 0, 1, 0.26)
    })
  }
  // Trees of light in the meadow, for those who come by air.
  for (const [x, z, tall, s] of [
    [213, -72, 24, 750],
    [262, -88, 20, 734],
    [206, -36, 18, 790],
  ]) {
    const y = stage.land.height(x, z)
    prop(stage, s, x, y, z, 0, (b, far) => {
      // Nobody gets close to these, so light does most of the work.
      greatTree(b, tall, true)
      if (far) return
      b.glow = 1
      for (let i = 0; i < 46; i++) {
        const u = (i + 0.5) / 46
        const r = tall * 0.29 * (1 - u) ** 0.9 + 0.2
        const a = i * 1.9
        b.box(
          PARTY[i % 5],
          cos(a) * r,
          tall * (0.12 + u * 0.8),
          sin(a) * r,
          0.6,
          0.7,
          0.6,
        )
      }
      b.glow = 0
    })
    stage.land.cast(x, z, 6, 6, 0.4)
  }
  prop(stage, 770, 258, 24, -52, 0.35, sleigh, 1.7)
}

function water(stage: Stage) {
  // Paper lanterns light the path and both banks.
  for (let s = 832; s < 1020; s += 7)
    for (const lat of [
      -(reach(stage.sample(s), -1) + 2.6),
      reach(stage.sample(s), 1) + 2.4,
    ]) {
      const at = stage.site(s, lat)
      if (at.y > 0.3) stage.close(at, lantern, 1.25)
    }
  for (let s = 874; s < 1004; s += 26) {
    const p = stage.sample(s)
    const [l, r] = [-(reach(p, -1) + 3), reach(p, 1) + 3]
    const at = stage.onRoad(s)
    const top = 9.4 - at.y
    prop(stage, s, at.x, at.y, at.z, at.yaw, (b, far) => {
      for (const x of [l, r])
        b.tube(WOOD, x, top - 11, 0, 0.26, x, top + 0.2, 0, 0.18, far ? 4 : 6)
      lights(b, [l, top, 0], [r, top, 0], far, 1.4, 1.2, 0.32)
    })
  }
  const arch = stage.site(941, -15.4)
  stage.stand(arch, (b, far) => pile(b, far, 5, 9, 1.1))
}

function garden(stage: Stage) {
  for (const s of [1040, 1062, 1084, 1106]) across(stage, s, 8.6, 1.2)
  const cabbage: Orb = (b, far, x, y, z, r) => {
    b.kind = KIND.leaf
    b.lump('#a9d86a', x, y, z, r, r * 0.94, r, r, far ? 0 : 1, '#d9f0a0')
    b.kind = KIND.plain
  }
  stage.stand(stage.site(1072, -14.6), ballman(cabbage, '#c99a4a'), 1.1, 0.5)
  for (let s = 1030; s < 1110; s += 6)
    stage.close(stage.onRoad(s, 9.9), lantern, 1.1, PI)
  // Beside the pool: sunburn weather.
  stage.stand(stage.site(1166, 12.6), melting, 1.35, -0.5)
  stage.stand(stage.site(1176, 25), (b, far) => {
    greatTree(b, 18, far)
    pile(b, far, 7, 5, 1.1)
  })
  for (const s of [1140, 1160]) across(stage, s, 10.4, 1.2)
  stage.stand(stage.site(1206, -20), (b, far) => pile(b, far, 9, 2, 1.3))
}

export function* festive(stage: Stage): Generator<string, void> {
  home(stage)
  yield 'home'
  row(stage)
  yield 'row'
  sports(stage)
  yield 'sports'
  flight(stage)
  yield 'flight'
  water(stage)
  yield 'water'
  garden(stage)
}
