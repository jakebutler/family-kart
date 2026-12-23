// What lies on the bed of the creek: everything that this street ever lost.
import { hash, KIND } from '../../mesh'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Draw, Stage } from '../../stage'
import { patch, trail } from './draw'
import { CHALK, CREAM, GOLD, INK, NAVY, RED, ROYAL, WOOD } from './palette'

const CANDY = ['#ff4f7b', '#ffc531', '#37c6d6', '#8d6be0', '#5fd06a', '#ff8a2e']

/** A brick with knobs, from a set that nobody will name. */
const brick = (
  b: Parameters<Draw>[0],
  far: boolean,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
) => {
  b.box(c, x, y + 0.5, z, w, 0.98, d)
  if (far) return
  for (let i = 0; i < w; i++)
    for (let k = 0; k < d; k++)
      b.tube(
        c,
        x - w / 2 + 0.5 + i,
        y + 0.98,
        z - d / 2 + 0.5 + k,
        0.28,
        x - w / 2 + 0.5 + i,
        y + 1.2,
        z - d / 2 + 0.5 + k,
        0.28,
        6,
      )
}

/** A watchtower of bricks, for the fish. */
const tower: Draw = (b, far) => {
  b.kind = KIND.gloss
  for (let y = 0; y < 5; y++) {
    const turn = y % 2
    for (const s of [-1, 1])
      brick(
        b,
        far || y < 4,
        CANDY[(y * 2 + (s > 0 ? 1 : 0)) % 6],
        turn ? s : 0,
        y,
        turn ? 0 : s,
        turn ? 2 : 4,
        turn ? 4 : 2,
      )
  }
  for (const x of [-1.5, 1.5])
    for (const z of [-1.5, 1.5]) brick(b, far, CANDY[4], x, 5, z, 1, 1)
  b.kind = KIND.plain
  b.box(INK, 0, 2.4, 2.02, 1, 1.6, 0.1)
}

const marble =
  (k: number): Draw =>
  (b, far) => {
    const n = far ? 6 : 12
    b.kind = KIND.gloss
    b.glow = 0.18
    ball(
      b,
      (_, i) => (Math.floor((i / n) * 4) % 2 ? '#f4fbff' : CANDY[k % 6]),
      0,
      1,
      0,
      1,
      undefined,
      n,
      far ? 4 : 8,
    )
    b.glow = 0
  }

/** A sneaker as big as a boat, and somebody lives in it. */
const sneaker: Draw = (b, far) => {
  const n = far ? 6 : 11
  b.kind = KIND.gloss
  const from = b.pos.length
  // From the side: x is along the foot.
  plate(
    b,
    '#ffffff',
    [
      [-3, 0],
      [2.6, 0],
      [3.4, 0.5],
      [3.3, 0.9],
      [-3.1, 0.9],
    ],
    -1.3,
    1.3,
  )
  plate(
    b,
    '#ff4f5e',
    [
      [-3, 0.9],
      [3.1, 0.9],
      [2.9, 1.7],
      [1.4, 2.3],
      [0.2, 3.1],
      [-0.6, 4],
      [-2.8, 4.2],
      [-3.1, 2.4],
    ],
    -1.15,
    1.15,
    '#ff4f5e',
  )
  plate(
    b,
    '#ffffff',
    [
      [1.9, 0.9],
      [3.12, 0.9],
      [2.9, 1.72],
      [2, 2.06],
    ],
    -1.2,
    1.2,
  )
  b.kind = KIND.plain
  ball(b, '#2b1f2c', -1.7, 4.12, 0, 0.95, 0.16, n, 4)
  // A star on the ankle, and laces that never held.
  for (const s of [-1, 1])
    b.tube(CHALK, -1.7, 2.6, s * 1.14, 0.7, -1.7, 2.6, s * 1.24, 0.7, n)
  for (let i = 0; i < 4; i++)
    b.box(CHALK, 0.1 + i * 0.42, 3.05 - i * 0.27, 0, 0.2, 0.14, 1.5, {
      z: -0.6,
    })
  if (!far)
    pipe(
      b,
      CHALK,
      [
        [-0.2, 3.3, 0.6],
        [0.6, 3.9, 1.6],
        [0.2, 2, 2.1],
        [1.2, 0.2, 2.6],
        [2.4, 0.2, 2],
      ],
      0.1,
      5,
    )
  // The tenant.
  ball(b, '#ffa52e', -1.8, 4.5, 0, 0.62, 0.7, n, 6)
  for (const s of [-1, 1]) {
    ball(b, '#ffffff', -1.4, 4.72, s * 0.34, 0.2, 0.24, 7, 5)
    ball(b, INK, -1.24, 4.72, s * 0.35, 0.1, 0.13, 6, 4)
  }
  b.rework(from, (v) => v.set(v.z, v.y, v.x))
}

const chest: Draw = (b, far) => {
  const n = far ? 6 : 12
  b.kind = KIND.wood
  b.box('#9a5a2c', 0, 1, 0, 4.6, 2, 2.8)
  b.box('#8a4f26', 0, 2.9, -1.5, 4.6, 0.4, 2.6, { x: 1.15 })
  b.kind = KIND.metal
  for (const x of [-1.9, 0, 1.9]) {
    b.box(GOLD, x, 1, 0, 0.36, 2.06, 2.92)
    b.box(GOLD, x, 2.96, -1.52, 0.36, 0.5, 2.7, { x: 1.15 })
  }
  // Coins. All of them are chocolate, but do not tell.
  b.glow = 0.55
  ball(b, '#ffd23c', 0, 2, 0, 2, 0.75, n, 5)
  for (let i = 0; i < (far ? 5 : 16); i++) {
    const a = i * 2.4
    const r = 1 + (i % 5) * 0.62
    const y = r > 2 ? 0.14 : 2.5 - r * 0.2
    b.tube(
      '#ffc021',
      Math.cos(a) * r * 1.3,
      y,
      Math.sin(a) * r + (r > 2 ? 1.4 : 0),
      0.42,
      Math.cos(a) * r * 1.3 + 0.05,
      y + 0.16,
      Math.sin(a) * r + (r > 2 ? 1.4 : 0),
      0.42,
      far ? 5 : 9,
    )
  }
  b.glow = 0.8
  for (const [x, c] of [
    [-1.1, '#ff4f7b'],
    [0.8, '#37c6d6'],
    [1.5, '#5fd06a'],
  ] as const)
    ball(b, c, x, 2.75, 0.5, 0.36, 0.42, 5, 3)
  b.glow = 0
}

/** Second place, some year. */
const trophy: Draw = (b, far) => {
  const n = far ? 8 : 16
  b.kind = KIND.gloss
  b.box(NAVY, 0, 0.5, 0, 2.6, 1, 2.6)
  b.box(CHALK, 0, 0.5, 1.33, 1.8, 0.6, 0.06)
  b.kind = KIND.metal
  b.glow = 0.25
  lathe(
    b,
    '#ffc531',
    0,
    1,
    0,
    [
      [0.95, 0],
      [0.9, 0.3],
      [0.28, 0.7],
      [0.28, 1.4],
      [1.1, 2.1],
      [1.4, 3.4],
      [1.24, 3.4],
      [0.9, 2.4],
      [0, 2.2],
    ],
    n,
  )
  for (const s of [-1, 1])
    pipe(
      b,
      '#ffc531',
      [
        [s * 1.2, 4, 0],
        [s * 1.9, 4, 0],
        [s * 1.95, 3.3, 0],
        [s * 1.1, 2.9, 0],
      ],
      0.14,
      far ? 4 : 6,
    )
  b.glow = 0
}

/** The garden gnome went looking for the keys. */
const diver: Draw = (b, far) => {
  const n = far ? 6 : 12
  lathe(
    b,
    (j) => (j < 1 ? INK : ROYAL),
    0,
    0,
    0,
    [
      [0.9, 0],
      [0.95, 0.3],
      [1, 1.2],
      [0.6, 2],
    ],
    n,
  )
  lathe(
    b,
    '#ffffff',
    0,
    1.2,
    0.24,
    [
      [0.1, 0],
      [0.7, 0.5],
      [0.62, 0.9],
    ],
    n,
  )
  b.kind = KIND.metal
  ball(b, '#e09a3a', 0, 2.7, 0, 1, undefined, n, 8)
  b.tube('#c47f28', 0, 2.7, 0.8, 0.62, 0, 2.7, 1.02, 0.62, n)
  b.kind = KIND.gloss
  b.tube('#bfeff6', 0, 2.7, 0.9, 0.5, 0, 2.7, 1.05, 0.5, n)
  b.kind = KIND.plain
  b.box(INK, -0.18, 2.8, 1.08, 0.13, 0.2, 0.04)
  b.box(INK, 0.18, 2.8, 1.08, 0.13, 0.2, 0.04)
  // Of course he kept the hat on.
  b.cone(RED, 0, 3.55, 0, 0.7, 1.5, far ? 5 : 9)
  b.sway = 0.1
  pipe(
    b,
    '#ffc531',
    [
      [-0.6, 3.3, -0.5],
      [-1.6, 5, -0.8],
      [-2, 7.6, -1],
    ],
    0.1,
    5,
  )
  b.sway = 0
  b.tube(WOOD, 1.2, 0, 0.5, 0.08, 1.4, 2.6, 0.6, 0.08, 4)
}

/** Grandfather catfish reads the paper. It is quite wet. */
const catfish: Draw = (b, far) => {
  const n = far ? 7 : 14
  const c = '#7d86c9'
  b.sway = 0.05
  b.phase = 0.4
  ball(b, c, 0, 1.5, 0, 1.7, 1.35, n, 8)
  b.tube(c, 0, 1.5, -0.2, 1.5, 0, 1.3, -4.4, 0.4, n)
  ball(b, '#dfe4ff', 0, 1.05, 0.5, 1.4, 0.9, n, 6)
  const from = b.pos.length
  plate(
    b,
    '#5a63a8',
    [
      [-4.2, 1.3],
      [-6, 2.9],
      [-5.6, 1.3],
      [-6, -0.1],
    ],
    -0.08,
    0.08,
  )
  plate(
    b,
    '#5a63a8',
    [
      [-0.6, 2.6],
      [-1.4, 4],
      [-2.4, 2.2],
    ],
    -0.08,
    0.08,
  )
  b.rework(from, (v) => v.set(v.z, v.y, v.x))
  // A moustache runs in the family.
  for (const s of [-1, 1]) {
    pipe(
      b,
      '#3d4585',
      [
        [s * 0.3, 1.2, 1.6],
        [s * 1.7, 1.5, 2.1],
        [s * 2.8, 0.7, 2],
      ],
      (u) => 0.16 - u * 0.12,
      5,
    )
    pipe(
      b,
      '#3d4585',
      [
        [s * 0.2, 0.9, 1.6],
        [s * 0.9, 0.3, 1.9],
        [s * 1.1, -0.3, 1.8],
      ],
      (u) => 0.12 - u * 0.08,
      4,
    )
    // Reading glasses.
    b.tube(GOLD, s * 0.62, 2.2, 1.38, 0.56, s * 0.62, 2.2, 1.5, 0.56, n)
    b.tube('#ffffff', s * 0.62, 2.2, 1.46, 0.46, s * 0.62, 2.2, 1.55, 0.46, n)
    ball(b, INK, s * 0.56, 2.06, 1.6, 0.2, 0.22, 7, 5)
    b.box(c, s * 1.9, 0.9, 0, 1.4, 0.16, 0.9, { z: s * 0.3 })
  }
  b.box(GOLD, 0, 2.3, 1.5, 0.3, 0.1, 0.08)
  // THE DAILY WORM, sports section.
  for (const s of [-1, 1]) {
    b.box('#f7f2e2', s * 1.05, 1, 3, 2.1, 2.2, 0.06, { y: s * 0.3 })
    if (far) continue
    b.box('#4a4f63', s * 1.05, 1.8, 2.94, 1.5, 0.22, 0.05, { y: s * 0.3 })
    for (let i = 0; i < 4; i++)
      b.box('#a9adb8', s * 1.05, 1.3 - i * 0.3, 2.94, 1.5, 0.1, 0.05, {
        y: s * 0.3,
      })
  }
  b.sway = b.phase = 0
}

/** A toy boat. From below you see a keel, from the path a flag. */
const boat =
  (k: number): Draw =>
  (b, far) => {
    const c = [RED, '#37c6d6', '#ffc531', '#8d6be0'][k % 4]
    b.kind = KIND.gloss
    b.sway = 0.08
    b.phase = k * 0.3
    const from = b.pos.length
    plate(
      b,
      c,
      [
        [-2.4, 0.9],
        [-2, -0.5],
        [1.4, -0.6],
        [3, 0.9],
      ],
      -1,
      1,
      CHALK,
    )
    plate(
      b,
      CREAM,
      [
        [-1.6, 0.9],
        [-1.6, 1.9],
        [0.4, 1.9],
        [0.7, 0.9],
      ],
      -0.7,
      0.7,
    )
    plate(
      b,
      WOOD,
      [
        [-1.2, -0.5],
        [-0.6, -1.4],
        [0.6, -1.4],
        [1, -0.5],
      ],
      -0.1,
      0.1,
    )
    b.tube(NAVY, -0.6, 1.9, 0, 0.36, -0.7, 3, 0, 0.36, far ? 5 : 9)
    b.tube(GOLD, -0.65, 2.5, 0, 0.4, -0.67, 2.7, 0, 0.4, far ? 5 : 9)
    if (!far) {
      for (const x of [-1, -0.1])
        for (const s of [-1, 1])
          b.tube('#bfeff6', x, 1.4, s * 0.68, 0.24, x, 1.4, s * 0.76, 0.24, 7)
      // A propeller, wound up with a rubber band.
      for (let i = 0; i < 3; i++)
        b.box(
          GOLD,
          -2.5,
          -0.3 + Math.cos(i * 2.1) * 0.4,
          Math.sin(i * 2.1) * 0.4,
          0.1,
          0.7,
          0.24,
          { x: i * 2.1 },
        )
    }
    b.rework(from, (v) => v.set(v.z, v.y, -v.x))
    b.sway = b.phase = 0
  }

/** Water flowers in colours that a creek has no business having. */
const bouquet =
  (k: number): Draw =>
  (b, far) => {
    const n = far ? 3 : 6
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + k
      const r = 0.35 + i * 0.22
      const tall = 1.3 + hash(k * 3 + i) * 2.3
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
      const lean = 0.5 + hash(i + k) * 0.5
      b.sway = 0.35
      b.phase = hash(i * 7 + k)
      pipe(
        b,
        '#4fb870',
        [
          [x, 0, z],
          [x * 1.3, tall * 0.5, z * 1.3],
          [x * (1.3 + lean), tall, z * (1.3 + lean)],
        ],
        0.1,
        4,
      )
      const c = CANDY[(k + (i % 2)) % 6]
      const m = far ? 5 : 7
      b.glow = 0.25
      lathe(
        b,
        (_, j) => (j % 2 ? c : '#fff0f6'),
        x * (1.3 + lean),
        tall - 0.1,
        z * (1.3 + lean),
        [
          [0.12, 0],
          [0.62, 0.44],
          [0.5, 0.52],
          [0, 0.3],
        ],
        m,
      )
      b.glow = 0
    }
    b.sway = b.phase = 0
  }

const tricycle: Draw = (b, far) => {
  const n = far ? 6 : 12
  b.kind = KIND.gloss
  for (const [x, z, r] of [
    [0, -1.5, 1],
    [-0.9, 1.2, 0.7],
    [0.9, 1.2, 0.7],
  ]) {
    b.tube(INK, x - 0.14, r, z, r, x + 0.14, r, z, r, n)
    b.tube(GOLD, x - 0.17, r, z, r * 0.6, x + 0.17, r, z, r * 0.6, n)
  }
  b.tube(RED, 0, 1, -1.5, 0.12, 0, 2.7, -1, 0.12, 5)
  b.tube(RED, 0, 1.9, -1.1, 0.14, 0, 0.9, 1.2, 0.14, 5)
  b.tube(CHALK, -0.9, 2.7, -1, 0.1, 0.9, 2.7, -1, 0.1, 5)
  b.box(ROYAL, 0, 1.9, 0.6, 0.8, 0.2, 1)
  b.tube(RED, 0, 1.2, 0.9, 0.12, 0, 1.9, 0.6, 0.12, 5)
}

/** A message in a bottle. It says: please send crackers. */
const bottle: Draw = (b, far) => {
  b.kind = KIND.gloss
  const from = b.pos.length
  lathe(
    b,
    '#4fc48a',
    0,
    0,
    0,
    [
      [0.7, 0],
      [0.75, 2],
      [0.3, 2.7],
      [0.3, 3.4],
    ],
    far ? 6 : 12,
  )
  b.tube('#c99a60', 0, 3.3, 0, 0.26, 0, 3.7, 0, 0.26, 7)
  b.rework(from, (v) => v.set(v.y - 1.6, 0.7 + v.x, v.z))
}

/** A fish of coloured stones on the bed, as long as three karts. */
function stoneFish(stage: Stage, s: number, lat: number, k: number) {
  const n = 9
  const c = CANDY[k % 6]
  const at = { lift: 0.05, far: false, glow: 0.12, step: 1.1 }
  for (let i = 0; i < n; i++) {
    const half = 1.7 * Math.sin(((i + 0.6) / n) * Math.PI) ** 0.7
    const from = s + i
    patch(
      stage,
      from,
      from + 0.94,
      lat - half,
      lat + half,
      i % 2 ? c : '#fff6e2',
      at,
    )
  }
  for (const [o, half] of [
    [0.3, 0.7],
    [1.2, 1.3],
    [2.1, 1.8],
  ])
    patch(stage, s - o - 0.9, s - o, lat - half, lat + half, c, at)
  patch(stage, s + 6.8, s + 7.6, lat - 0.9, lat - 0.3, INK, {
    ...at,
    lift: 0.07,
  })
}

/** Somebody laid out pebbles by colour. It must have taken all summer. */
function mosaic(stage: Stage) {
  for (const [k, c] of ['#ff8f7a', '#ffd24a', '#5fe0c4', '#b79cf0'].entries())
    trail(
      stage,
      844,
      1008,
      (s) => -3.4 + 4.6 * Math.sin(s / 8.5 + (k * Math.PI) / 2),
      0.95,
      c,
      { lift: 0.035 + k * 0.004, glow: 0.12, step: 2 },
    )
  for (const [k, s] of [866, 890, 914, 956, 980].entries())
    stoneFish(stage, s, k % 2 ? 4.6 : -9, k)
}

/** Things that somebody will be missing. */
export function* finds(stage: Stage): Generator<string, void> {
  const put = (
    s: number,
    lat: number,
    draw: Draw,
    turn = 0,
    scale = 1,
    y?: number,
  ) => {
    const at = stage.onRoad(s, lat)
    stage.plot.at(at.s).forEach((b, level) => {
      b.place(at.x, y ?? at.y, at.z, at.yaw + turn, scale)
      b.wet = y === undefined ? 1 : 0
      draw(b, level === 1)
      b.wet = 0
      b.home()
      b.kind = KIND.plain
    })
    return at
  }
  put(868, -9.8, bottle, 0.5, 1.2)
  put(872, 7.4, tower, 0.3, 0.72)
  put(884, -9.4, sneaker, 0.6, 1.15)
  put(899, 8, tricycle, 0.7, 1.3)
  put(912, -10.2, diver, 0.5, 1.15)
  put(920, 8, catfish, -0.7, 1.05)
  put(957, -10, tower, -0.2, 0.8)
  put(970, 6.8, trophy, 0.2, 1.05)
  const gold = put(984, -9.2, chest, 0.6, 1.25)
  stage.lamp({ ...gold, y: gold.y + 3 }, '#ffcf5a', 12, 1.6, 0)
  for (const [i, s] of [866, 906, 938, 976].entries())
    put(s, [-8.4, 4.2, -9.6, 4.6][i], boat(i), 0.4 - i * 0.25, 0.95, -0.1)
  yield 'finds'
  mosaic(stage)
  yield 'mosaic'
  // Marbles and flowers fill the edges of the way.
  for (let s = 860, i = 0; s < 1006; s += 4.6, i++) {
    const side = i % 2 ? 1 : -1
    const wide = side < 0 ? 8.2 + hash(i * 3) * 2.6 : 5.6 + hash(i * 5) * 3.4
    if (hash(i * 7.7) < 0.42)
      put(s, side * wide, marble(i), i, 0.65 + hash(i * 11) * 0.6)
    else put(s, side * wide, bouquet(i), i, 1.15)
    if (hash(i * 13.3) < 0.6)
      put(
        s + 2,
        -side * (side > 0 ? 9.2 + hash(i) * 2 : 6 + hash(i) * 4),
        bouquet(i + 3),
        i,
        1,
      )
  }
}
