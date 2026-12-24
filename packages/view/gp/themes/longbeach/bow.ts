import { BAIL, BOW } from '../../../../gp/courses/longbeach'
import { reach } from '../../land'
import type { Bag } from '../../mesh'
import { person } from '../../people'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { Paint } from './floor'
import {
  bar,
  CORAL,
  CREAM,
  loop,
  MAT,
  NAVY,
  type P3,
  RED,
  TURQ,
  WHITE,
} from './kit'

/** The fore deck: a compass on the boards, a brass band and the way off. */

const BRASS = '#f0bd4c'
/** Where the arch of the farewell stands. */
const ARCH = BOW - 15

/** A rope that somebody has laid down properly. */
function coil(b: Bag, x: number, y: number, z: number, r: number) {
  b.kind = MAT.straw
  for (let k = 0; k < 4; k++)
    loop(b, '#e6cf9c', x, y + 0.08 + k * 0.13, z, r - k * 0.05, 0.075, 22)
  b.kind = MAT.plain
}

/** A chest for ropes, with a lid of teak and a coil on top. */
function locker(b: Bag, far: boolean) {
  b.kind = MAT.gloss
  b.box(WHITE, 0, 0.42, 0, 1, 0.84, 2.6)
  b.box(NAVY, 0, 0.1, 0, 1.04, 0.2, 2.64)
  b.kind = MAT.wood
  b.box('#a5693a', 0, 0.9, 0, 1.16, 0.12, 2.76)
  b.kind = MAT.plain
  if (far) return
  coil(b, 0, 0.94, 0.5, 0.42)
  b.kind = MAT.chrome
  for (const z of [-0.8, 0.8]) b.box(BRASS, -0.53, 0.74, z, 0.06, 0.2, 0.16)
  b.kind = MAT.plain
}

/** A pair of bollards with a hawser round them in eights. */
function bollards(b: Bag, far: boolean) {
  const n = far ? 8 : 24
  b.kind = MAT.gloss
  b.box(NAVY, 0, 0.06, 0, 0.9, 0.12, 2.3)
  for (const z of [-0.65, 0.65])
    lathe(
      b,
      (j) => (j > 2 ? CORAL : NAVY),
      0,
      0,
      z,
      [
        [0.3, 0.1],
        [0.26, 0.2],
        [0.26, 0.84],
        [0.38, 0.9],
        [0.38, 1.02],
        [0, 1.06],
      ],
      n,
    )
  b.kind = MAT.straw
  if (!far)
    for (let k = 0; k < 4; k++) {
      const y = 0.26 + k * 0.14
      const way: P3[] = Array.from({ length: 25 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2
        return [Math.sin(a * 2) * 0.36, y, Math.cos(a) * 1.02]
      })
      pipe(b, '#e6cf9c', way, 0.065, 8)
    }
  b.kind = MAT.plain
}

/** A cowl that catches the wind for the cabins below. */
function cowl(b: Bag, far: boolean) {
  const n = far ? 8 : 26
  b.kind = MAT.gloss
  lathe(
    b,
    WHITE,
    0,
    0,
    0,
    [
      [0.62, 0],
      [0.46, 0.16],
      [0.42, 1.5],
    ],
    n,
  )
  pipe(
    b,
    WHITE,
    [
      [0, 1.4, 0],
      [0, 2, 0.02],
      [0, 2.3, 0.26],
      [0, 2.36, 0.6],
    ],
    (u) => 0.42 + u * 0.32,
    far ? 7 : 20,
  )
  // Its red throat looks ahead.
  const from = b.pos.length
  lathe(
    b,
    (j) => (j < 2 ? WHITE : RED),
    0,
    0,
    0,
    [
      [0.7, 0],
      [0.84, 0.12],
      [0.76, 0.14],
      [0.5, -0.16],
      [0, -0.24],
    ],
    n,
  )
  b.rework(from, (v) => v.set(v.x, 2.36 - v.z, 0.6 + v.y))
  b.kind = MAT.plain
}

function tuba(b: Bag, x: number, z: number) {
  b.kind = MAT.chrome
  pipe(
    b,
    BRASS,
    [
      [x + 0.12, 1.5, z + 0.3],
      [x + 0.32, 1.2, z + 0.42],
      [x + 0.3, 0.9, z + 0.44],
      [x - 0.1, 0.84, z + 0.44],
      [x - 0.3, 1.1, z + 0.4],
      [x - 0.32, 1.7, z + 0.36],
      [x - 0.32, 2, z + 0.4],
    ],
    (u) => 0.05 + u * u * 0.13,
    14,
  )
  lathe(
    b,
    BRASS,
    x - 0.32,
    1.96,
    z + 0.4,
    [
      [0.17, 0],
      [0.24, 0.2],
      [0.5, 0.42],
      [0.46, 0.44],
      [0.16, 0.16],
      [0, 0.1],
    ],
    28,
  )
  b.kind = MAT.plain
}

function trumpet(b: Bag, x: number, z: number) {
  b.kind = MAT.chrome
  bar(b, BRASS, [x, 1.5, z + 0.18], [x, 1.56, z + 0.8], 0.028, 8)
  const from = b.pos.length
  lathe(
    b,
    BRASS,
    0,
    0,
    0,
    [
      [0.03, 0],
      [0.05, 0.14],
      [0.17, 0.3],
      [0.14, 0.3],
      [0, 0.12],
    ],
    20,
  )
  b.rework(from, (v) => v.set(x + v.x, 1.56 - v.z, z + 0.72 + v.y))
  b.kind = MAT.plain
}

function drum(b: Bag, x: number, z: number) {
  const from = b.pos.length
  b.kind = MAT.gloss
  lathe(
    b,
    (j) => (j === 1 || j === 5 ? CREAM : j === 3 ? CORAL : BRASS),
    0,
    0,
    0,
    [
      [0, 0.32],
      [0.62, 0.32],
      [0.68, 0.32],
      [0.66, 0.26],
      [0.66, -0.26],
      [0.68, -0.32],
      [0.62, -0.32],
      [0, -0.32],
    ].reverse() as [number, number][],
    32,
  )
  // It lies on its side, and shows its skin.
  b.rework(from, (v) => v.set(x + v.x, 1.06 - v.z, z + 0.62 + v.y))
  b.kind = MAT.plain
}

/** A balcony over the water for six who play while everybody leaves. */
function band(stage: Stage) {
  const p = stage.sample(BOW - 11)
  const lat = 14.6
  const at = {
    x: p.x - p.nx * lat,
    y: 13.66,
    z: p.z - p.nz * lat,
    // They look at the road.
    yaw: p.yaw + Math.PI / 2,
    s: p.s,
    p,
  }
  stage.stand(at, (b, far) => {
    b.kind = MAT.wood
    b.box('#c4925c', 0, -0.1, -0.2, 11, 0.24, 3.6)
    b.kind = MAT.gloss
    b.box(WHITE, 0, -0.42, -0.2, 11.2, 0.44, 3.8)
    b.box(CORAL, 0, -0.7, -0.2, 11.3, 0.14, 3.9)
    if (!far)
      for (const x of [-4, 0, 4])
        bar(b, WHITE, [x, -0.6, -1.8], [x, -3.6, 1.2], 0.16, 10)
    for (const y of [0.55, 1.05])
      bar(
        b,
        y > 1 ? '#8d5228' : WHITE,
        [-5.4, y, -1.9],
        [5.4, y, -1.9],
        0.06,
        8,
      )
    for (let i = 0; i <= 8; i++)
      bar(
        b,
        WHITE,
        [-5.4 + i * 1.35, 0, -1.9],
        [-5.4 + i * 1.35, 1.05, -1.9],
        0.04,
        6,
      )
    // An awning in stripes.
    b.kind = MAT.fabric
    for (let i = 0; i < 12; i++)
      b.box(
        i % 2 ? CREAM : TURQ,
        -5.04 + i * 0.917,
        3.35 - Math.abs(i - 5.5) * 0.02,
        -0.3,
        0.92,
        0.07,
        3.5,
        { x: 0.12 },
      )
    b.kind = MAT.gloss
    for (const x of [-5.3, 5.3])
      for (const z of [-1.8, 1.2])
        bar(b, WHITE, [x, 0, z], [x, 3.4, z], 0.07, 8)
    b.kind = MAT.plain
    const who = ['dad', 'lad', 'gran', 'beanie', 'curls', 'farmer']
    for (let i = 0; i < 6; i++) {
      const [x, z] = [-4.2 + i * 1.7, i % 2 ? -0.7 : 0]
      person(b, i * 3 + 40, {
        x,
        z,
        turn: 0,
        who: who[i],
        shirt: '#d8323f',
        pants: '#f4efe2',
      })
      if (far) continue
      if (i === 0 || i === 4) tuba(b, x, z)
      else if (i === 2) drum(b, x, z)
      else trumpet(b, x, z)
    }
  })
  stage.letter(at, 'THE JOJO TONES. ALL REQUESTS IGNORED', 3.75, 1.7, 9, 0.8, {
    back: '#20304f',
    edge: '#ffd66b',
    ink: '#fff4dc',
    slim: true,
    lit: true,
  })
}

export function* foredeck(stage: Stage) {
  // The compass, as wide as a room, between the second stack and the third.
  const rose = BOW - 34 - BAIL
  for (const [far, b] of stage.plot.at(BOW - 34).entries()) {
    const a = new Paint(stage, b, BAIL)
    a.kind = MAT.planks
    const n = far ? 20 : 56
    const [d, lat] = [rose, 0.4]
    a.layer = 1
    a.ring('#20304f', d, lat, 5.1, 5.6, 1, n)
    a.ring('#c99a3d', d, lat, 4.5, 4.8, 1, n)
    a.disc('#20304f', d, lat, 3.4, 3.4, n)
    a.layer = 2
    a.star('#c99a3d', d, lat, 4.4, 4, 0.3, 1, Math.PI / 4)
    a.layer = 3
    a.star('#f4e8cf', d, lat, 5.3, 4, 0.2)
    a.layer = 4
    a.disc('#d8432f', d, lat, 0.9, 0.9, far ? 10 : 28)
    a.disc('#f4e8cf', d, lat, 0.45, 0.45, far ? 8 : 20)
  }
  yield 'compass'
  // Where to go is written on the boards.
  for (const s of [ARCH - 4, ARCH + 5])
    for (const [far, b] of stage.plot.at(s).entries()) {
      const a = new Paint(stage, b, BAIL)
      a.kind = MAT.planks
      if (s < ARCH) {
        a.layer = 1
        a.text('#20304f', 'ALL ASHORE', s - BAIL - 1.6, -2, 2.9, 1.9, 0.42)
        continue
      }
      for (let k = 0; k < 3; k++) {
        const tip = ARCH + 6.4 + k * 3.6 - BAIL
        for (const side of [-1, 1])
          for (const [layer, color, thick, on] of [
            [1, '#20304f', 1.9, 0.18],
            [2, k % 2 ? '#f6ecd8' : '#e8523f', 1.5, 0],
          ] as const) {
            if (far && layer === 1) continue
            a.layer = layer
            const wide = 9.4
            // In short pieces, because the boards rise here.
            const N = 9
            for (let j = 0; j < N; j++) {
              const [u, v] = [(j / N) * wide, ((j + 1) / N) * wide]
              for (const [f, g] of [
                [on, (on - thick) / 2],
                [(on - thick) / 2, -thick - on],
              ])
                a.poly(color, [
                  [tip + f - u * 0.42, -2 + side * u],
                  [tip + f - v * 0.42, -2 + side * v],
                  [tip + g - v * 0.42, -2 + side * v],
                  [tip + g - u * 0.42, -2 + side * u],
                ])
            }
          }
      }
    }
  yield 'chevrons'
  // An arch of bulbs, and what one says when a ship is left.
  const p = stage.sample(ARCH)
  const [l, r] = [-(reach(p, -1) + 0.7), reach(p, 1) + 0.7]
  const mid = (l + r) / 2
  stage.plot.at(ARCH).forEach((b, far) => {
    b.place(p.x, p.y, p.z, p.yaw)
    b.kind = MAT.gloss
    const half = (r - l) / 2
    const rim: P3[] = Array.from({ length: 33 }, (_, i) => {
      const a = (i / 32) * Math.PI
      return [mid - Math.cos(a) * half, 6.4 + Math.sin(a) * 4.4, 0]
    })
    for (const x of [l, r]) {
      lathe(
        b,
        (j) => (j < 2 ? BRASS : WHITE),
        x,
        0,
        0,
        [
          [0.6, -0.2],
          [0.6, 0.3],
          [0.34, 0.5],
          [0.28, 6.5],
        ],
        far ? 8 : 22,
      )
      for (let k = 0; k < 4; k++)
        b.tube(
          CORAL,
          x,
          1.4 + k * 1.3,
          0,
          0.32,
          x,
          1.95 + k * 1.3,
          0,
          0.32,
          far ? 8 : 20,
          false,
        )
    }
    pipe(b, WHITE, rim, 0.24, far ? 6 : 14)
    pipe(
      b,
      CORAL,
      rim.map(([x, y]): P3 => [x, y - 0.75, 0]),
      0.12,
      far ? 5 : 10,
    )
    b.kind = MAT.plain
    b.glow = 1
    b.crisp = true
    for (let i = 0; i < 64; i++) {
      if (far && i % 3) continue
      const a = ((i + 0.5) / 64) * Math.PI
      const [x, y] = [mid - Math.cos(a) * half, 6.4 + Math.sin(a) * 4.4]
      for (const z of [-0.3, 0.3])
        ball(b, i % 2 ? '#ffe9a8' : '#ff9a7a', x, y, z, 0.14, 0.14, 10, 7)
    }
    b.crisp = false
    b.glow = 0
    b.home()
  })
  stage.signs.add(
    'BON VOYAGE. MIND THE WAVE',
    { back: '#20304f', edge: '#ffd66b', ink: '#fff4dc', lit: true },
    p.x - p.nx * mid,
    p.y + 8.5,
    p.z - p.nz * mid,
    p.yaw,
    13,
    1.7,
  )
  stage.lamp({ x: p.x, y: p.y, z: p.z }, '#ffd27a', 18, 1.3, 8)
  yield 'arch'
  band(stage)
  yield 'band'
  // Gear along both edges, out of everybody's way.
  for (const [i, s] of [BOW - 24, BOW - 4.4, BOW - 1.6].entries()) {
    const q = stage.sample(s)
    const at = {
      ...stage.onRoad(s, reach(q, 1) + 1.1),
      yaw: q.yaw,
    }
    stage.stand(at, [cowl, locker, bollards][i])
  }
  for (const [i, s] of [BOW - 12, BOW - 7, BOW - 2.5].entries()) {
    const q = stage.sample(s)
    const at = { ...stage.onRoad(s, -(reach(q, -1) + 0.9)), yaw: q.yaw }
    stage.stand(at, [locker, cowl, bollards][i])
  }
  yield 'gear'
}
