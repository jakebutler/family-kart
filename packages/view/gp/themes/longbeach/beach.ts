import { pick } from '../../course'
import { fan } from '../../kit'
import { type Bag, hash, ink, noise2 } from '../../mesh'
import { ball, lathe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { palm, stringLights, umbrella } from '../../town'
import {
  bar,
  BUTTER,
  CHROME,
  CORAL,
  CREAM,
  CYAN,
  lookNeon,
  MAT,
  off,
  PINK,
  RED,
  some,
  TURQ,
  WHITE,
} from './kit'
import { BEACH } from './ground'
import { still } from './jojo'
import { cart, sideOf } from './park'
import { board, globes, shop } from './shops'
import { between } from './wave'

/** A tower for lifeguards. `guard` puts the calmest one on duty. */
function tower(b: Bag, far: boolean, color: string, guard: boolean) {
  b.kind = MAT.wood
  for (const x of [-2, 2])
    for (const z of [-1.8, 1.8])
      bar(b, '#c79a68', [x * 1.25, -0.8, z * 1.25], [x, 3.4, z], 0.17, 4)
  if (!far) {
    bar(b, '#c79a68', [-2.3, 0.4, 2.1], [2.1, 3, 1.9], 0.09, 3)
    bar(b, '#c79a68', [2.3, 0.4, 2.1], [-2.1, 3, 1.9], 0.09, 3)
  }
  b.box('#d9b27c', 0, 3.4, 0.8, 5.4, 0.24, 6)
  // The ramp down.
  b.box('#d9b27c', 3.9, 1.6, 2, 0.2, 5.4, 1.4, { z: 0.9 })
  b.kind = MAT.plain
  b.box(color, 0, 5, -0.6, 4.4, 3, 3.2)
  b.box(WHITE, 0, 6.8, -0.1, 5.4, 0.34, 5)
  b.box(color, 0, 7.05, -0.1, 4.6, 0.2, 4.2)
  if (!far) {
    b.kind = MAT.glass
    b.box('#ffd98a', 0, 5.3, 1.05, 3.4, 1.3, 0.1)
    b.kind = MAT.plain
    for (const x of [-2.6, 2.6]) {
      b.box(WHITE, x, 4.4, 1, 0.1, 0.1, 5.4)
      for (const z of [-1, 1.4, 3.6]) b.box(WHITE, x, 4, z, 0.1, 1, 0.1)
    }
    // A lifebuoy.
    lathe(
      b,
      (_, k) => (k % 2 ? RED : WHITE),
      1.7,
      4.4,
      1.2,
      [
        [0.3, 0],
        [0.55, 0.05],
        [0.55, 0.2],
        [0.3, 0.25],
      ],
      8,
    )
  }
  b.sway = 0.35
  b.box(guard ? RED : BUTTER, 1.4, 8.6, -1, 1.5, 0.9, 0.06)
  b.sway = 0
  b.box(CHROME, 0.6, 8, -1, 0.09, 2.2, 0.09)
  if (!guard) return
  // Jojo has seen it all, from here.
  const from = b.pos.length
  still(b, far)
  if (!far) {
    // A whistle.
    ball(b, BUTTER, 0, 1.9, 1.42, 0.16, 0.13, 6, 4)
  }
  b.rework(from, (v) => v.set(v.x * 0.86, 3.5 + v.y * 0.86, 2.4 + v.z * 0.86))
}

/** A castle of sand for a king of rabbits. */
function castle(b: Bag, far: boolean) {
  const c = '#dcbf83'
  const n = far ? 7 : 11
  b.kind = MAT.sand
  lathe(
    b,
    '#cfae70',
    0,
    -0.6,
    0,
    [
      [9.4, 0],
      [8.4, 1.4],
      [0, 1.5],
    ],
    n + 3,
  )
  const keep = (x: number, z: number, r: number, h: number) => {
    lathe(
      b,
      c,
      x,
      0.6,
      z,
      [
        [r * 1.16, 0],
        [r, h],
        [r * 1.24, h + 0.12],
        [r * 1.24, h + 0.8],
        [r * 0.9, h + 0.8],
      ],
      n,
    )
    const teeth = far ? 0 : 7
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2
      b.box(
        c,
        x + Math.cos(a) * r * 1.08,
        h + 1.7,
        z + Math.sin(a) * r * 1.08,
        0.5,
        0.7,
        0.5,
        { y: -a },
      )
    }
    b.tube('#e8cf96', x, h + 0.8, z, r * 0.95, x, h + 1.2, z, r * 0.9, n)
  }
  keep(-5.2, 4.2, 1.5, 3.4)
  keep(5.2, 4.2, 1.5, 3.4)
  keep(-4.6, -4, 1.4, 5)
  keep(4.6, -4, 1.4, 5)
  keep(0, -0.6, 2.7, 6.6)
  b.kind = MAT.sand
  b.box(c, 0, 2, 4.3, 9, 3, 1.4)
  b.box('#8f7444', 0, 1.4, 5.05, 2, 2.4, 0.1)
  // Ears on the keep.
  for (const s of [-1, 1]) {
    const from = b.pos.length
    plate(
      b,
      c,
      [
        [-0.5, 0],
        [0.5, 0],
        [0.8, 1.6],
        [0.5, 3],
        [0, 3.6],
        [-0.5, 3],
        [-0.8, 1.6],
      ],
      -0.3,
      0.3,
    )
    b.rework(from, (v) =>
      v.set(s * 1.2 + v.x + s * v.y * 0.2, 8.2 + v.y, -0.6 + v.z),
    )
  }
  b.kind = MAT.plain
  if (far) return
  for (const [x, y, z, q] of [
    [-5.2, 5.4, 4.2, CORAL],
    [5.2, 5.4, 4.2, TURQ],
  ] as const) {
    b.box('#8a5f42', x, y + 0.9, z, 0.1, 2.4, 0.1)
    b.sway = 0.3
    b.box(q, x + 0.7, y + 1.7, z, 1.4, 0.8, 0.05)
    b.sway = 0
  }
  // Its builder's bucket and spade.
  lathe(
    b,
    (j) => (j ? WHITE : RED),
    8.8,
    0,
    6.4,
    [
      [1, 0],
      [1.35, 2],
      [1.45, 2.2],
    ],
    9,
  )
  b.box(TURQ, 6.6, 1.5, 7.6, 0.24, 3.4, 0.24, { z: 0.24 })
  b.box(TURQ, 7, 0.1, 7.6, 1.2, 1.2, 0.2, { z: 0.24 })
}

/** Somebody on a towel. */
export function sunbather(b: Bag, far: boolean, seed: number) {
  b.box(
    some([CORAL, TURQ, BUTTER, PINK, '#8a6fd0'], seed),
    0,
    0.05,
    0,
    1.1,
    0.08,
    2.2,
  )
  if (far) return
  b.box(WHITE, 0, 0.1, 0.5, 1.1, 0.02, 0.24)
  const skin = some(['#f3d2b0', '#c48a62', '#8d5a3c', '#e2b48a'], seed * 3)
  b.box(skin, 0, 0.22, 0.4, 0.4, 0.2, 0.9)
  b.box(
    some([RED, '#2f7fd0', BUTTER], seed * 5),
    0,
    0.23,
    -0.2,
    0.42,
    0.22,
    0.4,
  )
  b.box(skin, 0, 0.28, 1.04, 0.3, 0.28, 0.3)
  b.box('#1b1430', 0, 0.42, 1.06, 0.3, 0.05, 0.1)
}

/** A hut in stripes, for changing one's mind. */
function hut(b: Bag, far: boolean, color: string) {
  const n = far ? 1 : 6
  for (let i = 0; i < n; i++)
    b.box(
      n === 1 || i % 2 ? color : WHITE,
      n === 1 ? 0 : -1.5 + i * 0.6,
      1.7,
      0,
      3.6 / n,
      3.2,
      3,
    )
  plate(
    b,
    color,
    [
      [-2.2, 3.2],
      [2.2, 3.2],
      [0, 4.7],
    ],
    -1.8,
    1.8,
    WHITE,
  )
  if (far) return
  b.box(CREAM, 0, 1.2, 1.55, 1.2, 2.2, 0.1)
  b.box(BUTTER, 0.36, 1.2, 1.64, 0.14, 0.14, 0.1)
}

function net(stage: Stage) {
  const s = 1074
  const p = stage.sample(s)
  const [l, r] = [-17, 17]
  stage.plot.at(s).forEach((b, far) => {
    b.place(p.x, p.y, p.z, p.yaw)
    b.kind = MAT.gloss
    for (const x of [l, r]) {
      b.tube(CORAL, x, -0.8, 0, 0.5, x, 10.4, 0, 0.4, far ? 5 : 8)
      ball(b, BUTTER, x, 10.8, 0, 0.7, 0.7, far ? 5 : 8, 5)
    }
    b.kind = MAT.plain
    b.box(WHITE, 0, 9.9, 0, r - l, 0.42, 0.14)
    b.box(WHITE, 0, 6.7, 0, r - l, 0.2, 0.1)
    if (!far) {
      for (let x = l + 1; x < r; x += 1.3)
        b.box('#f4f1e6', x, 8.3, 0, 0.08, 3.1, 0.05)
      for (const y of [7.5, 8.3, 9.1])
        b.box('#f4f1e6', 0, y, 0, r - l, 0.08, 0.05)
    }
    b.glow = 1
    for (let x = l + 2; x < r; x += far ? 8 : 3)
      b.box(BUTTER, x, 10.3, 0, 0.3, 0.3, 0.3)
    b.glow = 0
    b.home()
  })
  for (const lat of [-15, 15])
    stage.lamp(stage.onRoad(s, lat), '#fff0c0', 20, 2.4, 10)
}

/** A stand built round one long board. */
function shack(b: Bag, far: boolean) {
  b.kind = MAT.wood
  b.box('#7fc9c0', 0, 1.8, -1.6, 9, 3.6, 4)
  b.box('#e9c98f', 0, 1, 0.7, 9.4, 0.3, 1.2)
  for (const x of [-4.4, 4.4]) b.box('#c79a68', x, 2, 1.6, 0.3, 4, 0.3)
  const n = far ? 3 : 12
  for (let i = 0; i < n; i++)
    b.box(
      i % 2 ? '#d8b56a' : '#c9a257',
      -4.9 + ((i + 0.5) * 9.8) / n,
      4.2,
      -0.4,
      9.8 / n + 0.06,
      0.4,
      6,
      { x: 0.16 },
    )
  b.kind = MAT.plain
  if (far) return
  for (let i = 0; i < 5; i++) {
    const from = b.pos.length
    board(b, false, some([CORAL, BUTTER, PINK, '#48c8e8', WHITE], i), WHITE)
    b.rework(from, (v) =>
      v.set(v.x * 1.2 + 5.8 + i * 0.95, v.y * 1.25, v.z - 0.4 - v.y * 0.1),
    )
  }
}

/**
 * Sand up to the first of the road. The ground itself keeps clear of any road,
 * so without this one would look down on the sea there.
 */
function apron(stage: Stage) {
  const { plot, land } = stage
  const road = stage.sample(1034).y - 0.06
  const list = [1006, 1012, 1018, 1023, 1028, 1031, 1034]
  const lats = [-27, -21, -15.6, -10, -5, 0, 5, 10, 15.6, 21, 27]
  plot.both(1030, (b) => {
    b.kind = MAT.sand
    const rows = list.map((s, j) => {
      const p = between(stage, s)
      const near = Math.max(0, (s - 1024) / 10) ** 2
      return lats.map((lat, i) => {
        const x = p.x - p.nx * lat
        const z = p.z - p.nz * lat
        const rim = !j || !i || i === lats.length - 1
        // It rises to the road, and its edges lie under the beach.
        const up = Math.abs(lat) < 16 ? near : 0
        const own =
          land.height(x, z) + (rim ? -0.5 : 0.06 + noise2(x / 5, z / 5) * 0.2)
        const y = own + (road - own) * up
        return b.vert(x, y, z, ink(pick(BEACH, i * 1.7 + j)))
      })
    })
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i + 1 < lats.length; i++)
        b.quad(rows[j][i], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1])
    b.kind = MAT.plain
  })
}

export function* beach(stage: Stage) {
  net(stage)
  yield 'net'
  const { signs, land } = stage
  for (const [i, [s, lat, c, guard]] of (
    [
      [1050, -21, TURQ, false],
      [1100, -21.4, CORAL, true],
    ] as const
  ).entries()) {
    const at = stage.site(s, lat)
    stage.stand(at, (b, far) => tower(b, far, c, guard), 1.2, 0.35)
    land.cast(at.x, at.z, 4, 3, 0.3)
    stage.letter(
      at,
      i ? 'JOJO ON DUTY' : 'TOWER 12',
      i ? 9.6 : 9.2,
      1.4,
      i ? 6.4 : 5,
      1.4,
      { back: '#fff4dc', edge: CORAL, ink: '#22304f' },
    )
    stage.lamp(at, '#ffcf8a', 14, 1.4, 6)
  }
  yield 'towers'
  apron(stage)
  const tub = stage.onRoad(1012, -6)
  stage.stand({ ...tub, y: land.height(tub.x, tub.z) - 0.2 }, pool)
  const keep = stage.site(1074, -29)
  stage.stand(keep, castle, 1.25)
  stage.lamp(keep, '#ffb36b', 20, 1.6, 7)
  yield 'castle'
  // Umbrellas and towels, thick near the road and thinner toward the sea.
  for (let i = 0; i < 64; i++) {
    const side = i % 3 ? -1 : 1
    const s = 1046 + ((i * 13.7) % 74)
    const lat = side * (19 + hash(i * 3) * (side < 0 ? 26 : 16))
    const at = stage.site(s, lat)
    if (at.y < 0.7 || land.nearest(at.x, at.z).d < 2.4) continue
    if (Math.hypot(at.x - keep.x, at.z - keep.z) < 14) continue
    if (
      side < 0 &&
      Math.min(Math.abs(s - 1050), Math.abs(s - 1100)) < 6 &&
      lat > -28
    )
      continue
    stage.stand(
      at,
      (b, far) => {
        if (i % 2)
          umbrella(
            b,
            far,
            some([CORAL, TURQ, BUTTER, PINK, RED], i * 3),
            WHITE,
            0,
            0,
            2.7,
          )
        const from = b.pos.length
        sunbather(b, far, i)
        b.rework(from, (v) => v.set(v.x + 0.9, v.y, v.z))
      },
      1.2,
      hash(i) * 6,
    )
  }
  for (let i = 0; i < 44; i++) {
    const side = i % 2 ? -1 : 1
    const s = 1042 + ((i * 7.3) % 76)
    const p = stage.sample(s)
    const lat =
      side * ((side < 0 ? p.leftW : p.rightW) + 2.4 + hash(i * 5) * 2.4)
    if (side > 0 && s > 1074) continue
    if (side < 0 && Math.min(Math.abs(s - 1050), Math.abs(s - 1100)) < 5)
      continue
    const at = stage.site(s, lat)
    stage.stand(at, (b, far) => fan(b, 0, 0, 0, i * 5.3, far))
  }
  yield 'sunbathers'
  // The promenade north of the sand.
  const line: [number, string, string, string][] = [
    [1056, 'CLAM AND JAM', '#ffd98a', CYAN],
    [1072, 'FISH TACOS 4 EVER', '#bfe8d9', PINK],
    [1088, 'WAVE REPAIR', '#ffc2c7', '#ffb03a'],
    [1104, 'TOWELS FOR TWO', '#bfe3f0', '#8dff7a'],
  ]
  for (const [i, [s, name, wall, tube]] of line.entries()) {
    const at0 = stage.site(s, 38)
    const at = { ...at0, y: Math.max(at0.y, 2.6) }
    stage.stand(at, (b, far) => {
      b.box('#cdbb98', 0, -1.4, -3, 15.8, 2.9, 14)
      shop(b, far, {
        w: 12.5,
        h: 7,
        wall,
        trim: some([CORAL, '#22304f', TURQ], i),
        tile: some([TURQ, BUTTER, CORAL], i),
        top: (['curve', 'step', 'gable', 'fin'] as const)[i],
        awning: [some([CORAL, TURQ, RED], i + 1), WHITE],
        neon: tube,
        door: 0,
        goods: [CORAL, BUTTER, TURQ, WHITE],
      })
    })
    stage.letter(
      at,
      name,
      4.7,
      0.3,
      10.6,
      1.4,
      lookNeon('#22304f', tube, '#ffe9b0'),
    )
    stage.lamp(at, tube, 15, 1.7, 5)
    const t = stage.site(s + 8, 32)
    stage.stand({ ...t, y: Math.max(t.y, 1.4) }, (b, far) =>
      palm(b, far, 10 + (i % 2) * 3, i + 51, 1.1),
    )
  }
  yield 'promenade'
  const surf = stage.site(1052, 24)
  stage.stand(surf, shack)
  stage.letter(surf, 'WAVES: YES', 5.3, 1.8, 7, 1.5, {
    back: '#fff4dc',
    edge: TURQ,
    ink: '#22304f',
  })
  const cone = stage.site(1064, 21)
  stage.stand(cone, (b, far) => cart(b, far, '#ff9ec2', '#fff3f6'), 1.3)
  // Lamps along the sand, and bulbs over the way in.
  for (const [s, side] of [
    [1044, 1],
    [1062, -1],
    [1088, -1],
    [1114, -1],
    [1112, 1],
  ] as const) {
    const p = stage.sample(s)
    const at = stage.site(s, side * ((side < 0 ? p.leftW : p.rightW) + 1.6))
    stage.stand(at, (b, far) => globes(b, far, '#c79a68'))
    stage.lamp(at, '#ffc877', 14, 1.1, 4.8)
  }
  const p = stage.sample(1118)
  const [near, far] = stage.plot.at(1118)
  // High enough for whoever still glides.
  const l = off(p, -17, 15)
  const r = off(p, 17, 15)
  stringLights(near, l, r, {
    sag: 1.2,
    n: 24,
    colors: [CYAN, BUTTER, PINK],
    size: 0.28,
  })
  stringLights(far, l, r, { sag: 1.2, n: 6, colors: [BUTTER], size: 0.4 })
  stage.plot.both(1118, (b) => {
    for (const [x, y, z] of [l, r])
      b.tube(CREAM, x, y - 16.5, z, 0.22, x, y + 0.4, z, 0.13, 5)
  })
  signs.add(
    'LOST: HUGE BALL',
    { back: '#fff4dc', edge: RED, ink: '#22304f' },
    ...sideOf(stage, 1062, -18, 3),
    9,
    1.7,
  )
  signs.add(
    'PIER FOR HIGH FLYERS',
    { back: '#22304f', edge: CYAN, ink: '#ffe9b0', lit: true },
    ...sideOf(stage, 1079, 10.2, 5.4),
    7,
    1.3,
  )
}

/** An inflatable pool on the sand, for a whale who came for the day. */
export function pool(b: Bag, far: boolean) {
  b.kind = MAT.plain
  const n = far ? 12 : 24
  for (const [j, y] of [0.7, 1.9].entries()) {
    const tube = far ? 4 : 7
    const at = (i: number): [number, number] => {
      const a = (i / tube) * Math.PI * 2
      return [9.4 + Math.cos(a) * 0.86, y + Math.sin(a) * 0.72]
    }
    lathe(
      b,
      (_, k) => ((k >> 1) % 2 ? WHITE : [CORAL, TURQ][(j + (k >> 2)) % 2]),
      0,
      0,
      0,
      // From the inside over the top and back again below.
      Array.from({ length: tube + 1 }, (_, i) => at(i % tube)),
      n,
    )
  }
  b.kind = MAT.gloss
  b.tube('#36cfe0', 0, 0, 0, 9, 0, 1.75, 0, 9, n)
  b.kind = MAT.plain
}
