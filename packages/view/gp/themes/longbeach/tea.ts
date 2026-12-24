import { BAIL } from '../../../../gp/courses/longbeach'
import type { Bag } from '../../mesh'
import { person } from '../../people'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { clone } from './clones'
import { Paint } from './floor'
import { BUTTER, CORAL, CREAM, MAT, PINK, some, TURQ, WHITE } from './kit'

/** Life on deck: tea at half past three, and shuffleboard until somebody wins. */

const GOLD = '#f0c25a'

/** A pot with a spout, a handle and a lid, one metre wide. */
function pot(b: Bag, c: string, x: number, y: number, z: number, k: number) {
  const from = b.pos.length
  b.kind = MAT.gloss
  lathe(
    b,
    (j) => (j === 3 ? GOLD : c),
    0,
    0,
    0,
    [
      [0.24, 0],
      [0.4, 0.1],
      [0.5, 0.34],
      [0.42, 0.6],
      [0.24, 0.72],
      [0.24, 0.76],
      [0.1, 0.84],
      [0, 0.85],
    ],
    24,
  )
  ball(b, GOLD, 0, 0.9, 0, 0.07, 0.07, 10, 7)
  pipe(
    b,
    c,
    [
      [0.42, 0.24, 0],
      [0.62, 0.32, 0],
      [0.7, 0.54, 0],
      [0.86, 0.66, 0],
    ],
    0.07,
    10,
  )
  pipe(
    b,
    c,
    [
      [-0.4, 0.56, 0],
      [-0.66, 0.6, 0],
      [-0.74, 0.38, 0],
      [-0.44, 0.2, 0],
    ],
    0.045,
    9,
  )
  b.kind = MAT.plain
  b.rework(from, (v) => v.set(x + v.x * k, y + v.y * k, z + v.z * k))
}

/** Sandwiches below, scones in the middle, and a cake that nobody may touch. */
function tiers(b: Bag, y: number, seed: number) {
  b.kind = MAT.gloss
  b.tube(GOLD, 0, y, 0, 0.015, 0, y + 0.62, 0, 0.015, 8)
  for (const [k, r] of [0.27, 0.21, 0.14].entries()) {
    const h = y + 0.05 + k * 0.22
    b.tube(WHITE, 0, h, 0, r, 0, h + 0.02, 0, r + 0.02, 22)
    for (let i = 0; i < 7 - k * 2; i++) {
      const a = (i / (7 - k * 2)) * Math.PI * 2 + seed
      const c = some(
        ['#ff9ec2', '#ffe3a0', '#c98a4a', '#8cd0a0', '#fff4dc'],
        i + seed,
      )
      ball(
        b,
        c,
        Math.cos(a) * r * 0.66,
        h + 0.06,
        Math.sin(a) * r * 0.66,
        0.05,
        0.045,
        9,
        6,
      )
    }
  }
  b.kind = MAT.plain
}

/** A round table with a cloth to the floor, and two who take their time. */
function table(b: Bag, far: boolean, i: number) {
  const n = far ? 8 : 30
  const cloth = [WHITE, '#ffe1ea', '#dff5f2'][i % 3]
  b.kind = MAT.fabric
  lathe(
    b,
    cloth,
    0,
    0,
    0,
    [
      [0.62, 0.06],
      [0.56, 0.4],
      [0.54, 0.7],
      [0.5, 0.74],
      [0, 0.74],
    ],
    n,
  )
  b.kind = MAT.plain
  if (far) return
  tiers(b, 0.74, i)
  pot(b, some([TURQ, CORAL, PINK, BUTTER], i), 0, 0.75, 0.32, 0.24)
  for (const s of [-1, 1]) {
    b.kind = MAT.gloss
    lathe(
      b,
      WHITE,
      s * 0.36,
      0.75,
      0.05,
      [
        [0.1, 0.01],
        [0.05, 0.02],
        [0.07, 0.08],
        [0.06, 0.08],
        [0, 0.05],
      ],
      14,
    )
    b.kind = MAT.wood
    b.tube('#b97c44', s * 0.95, 0.42, 0, 0.26, s * 0.95, 0.48, 0, 0.26, 16)
    for (const [x, z] of [
      [0.16, 0.16],
      [-0.16, 0.16],
      [0.16, -0.16],
      [-0.16, -0.16],
    ])
      b.tube(
        '#a56a38',
        s * 0.95 + x,
        0,
        z,
        0.022,
        s * 0.95 + x,
        0.42,
        z,
        0.022,
        7,
      )
    b.kind = MAT.plain
    person(b, i * 17 + s * 4, {
      x: s * 0.95,
      y: 0.48,
      turn: -s * (Math.PI / 2) + 0.3 * s,
      sits: true,
      who: i % 2 && s > 0 ? 'gran' : undefined,
    })
  }
}

/** Two triangles with numbers, and ten off for those who overdo it. */
function court(stage: Stage, s0: number, lat: number) {
  const long = 21
  stage.plot.at(s0 + long / 2).forEach((b, far) => {
    const a = new Paint(stage, b, s0)
    a.kind = MAT.planks
    const line = (u0: number, v0: number, u1: number, v1: number) =>
      a.line(
        CREAM,
        [
          [u0, lat + v0],
          [u1, lat + v1],
        ],
        0.11,
        false,
      )
    // Outside: the green of every ship's deck.
    a.poly('#3f8f7c', [
      [0, lat - 1.7],
      [long, lat - 1.7],
      [long, lat + 1.7],
      [0, lat + 1.7],
    ])
    a.layer = 1
    for (const v of [-1.6, 1.6]) line(0, v, long, v)
    for (const u of [0.1, long - 0.1]) line(u, -1.6, u, 1.6)
    for (const [end, way] of [
      [0.9, 1],
      [long - 0.9, -1],
    ]) {
      // Its tip points at the players.
      const at = (u: number) => end + way * u
      a.poly('#e8b04a', [
        [at(0), lat - 1.35],
        [at(0), lat + 1.35],
        [at(5.2), lat],
      ])
      a.layer = 2
      line(at(0), -1.35, at(0), 1.35)
      line(at(0), -1.35, at(5.2), 0)
      line(at(0), 1.35, at(5.2), 0)
      line(at(1.7), -0.9, at(1.7), 0.9)
      line(at(3.4), -0.45, at(3.4), 0.45)
      line(at(1.7), 0, at(0), 0)
      if (!far)
        for (const [text, u, v, size] of [
          ['10', 3.75, 0, 0.5],
          ['8', 2.2, 0, 0.75],
          ['7', 0.5, -0.6, 0.75],
          ['7', 0.5, 0.6, 0.75],
        ] as const)
          a.text(
            '#5a2f1e',
            text,
            Math.min(at(u), at(u + size)),
            lat + v,
            size,
            size * 0.62,
            0.1,
          )
      a.layer = 1
    }
    a.layer = 2
    if (!far) a.text(CREAM, 'NO CATS', long / 2 - 0.6, lat, 1.2, 0.8, 0.13)
  })
}

export function* tea(stage: Stage) {
  court(stage, BAIL + 24, 6.6)
  court(stage, BAIL + 56, 6.6)
  yield 'courts'
  for (const [i, d] of [36, 44, 60, 66, 79, 85].entries()) {
    const at = stage.onRoad(BAIL + d, 12.5)
    stage.stand({ ...at, y: 13.7, yaw: at.yaw + Math.PI / 2 }, (b) =>
      clone(b, `tea table ${i}`, 1, (bag, level) => table(bag, level > 2, i)),
    )
  }
  yield 'tables'
  // The pot that serves them all, on the roof over the stern.
  const roof = stage.onRoad(BAIL + 21, -2.6)
  stage.stand({ ...roof, y: 13.7 + 9.3, yaw: roof.yaw - Math.PI / 2 }, (b) => {
    pot(b, '#ff7a9f', 0, 0, 0, 4.4)
    b.kind = MAT.gloss
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      ball(
        b,
        WHITE,
        Math.cos(a) * 2.1,
        1.5,
        Math.sin(a) * 2.1,
        0.32,
        0.32,
        14,
        9,
      )
    }
    b.kind = MAT.plain
  })
  const paper = { back: '#fff4dc', edge: '#c9475a', ink: '#5c1546' }
  const p = stage.sample(BAIL + 53)
  stage.signs.add(
    'TEA 3.30. CAT NAPS ALL DAY',
    paper,
    p.x - p.nx * 13.2,
    15.7,
    p.z - p.nz * 13.2,
    p.yaw + Math.PI / 2,
    5,
    0.9,
    true,
  )
  const q = stage.sample(BAIL + 14)
  stage.signs.add(
    'PLEASE DO NOT DRIVE ON DECK',
    paper,
    q.x - q.nx * 11.6,
    15.4,
    q.z - q.nz * 11.6,
    q.yaw - 0.35,
    4.6,
    1.1,
    true,
  )
  yield 'tea'
}
