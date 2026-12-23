// The sandbox that home runs come down in, with everything that was left in it.
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { chalkWords } from './clay'
import { CHALK, GOLD, INK, PARTY, RED, ROYAL, SAND, WOOD } from './palette'
import { baseball, soccerBall } from './park'

const { sin, cos, PI } = Math
const WET = '#cda85f'
const DRY = '#e9cf92'

/** Towers from a bucket, a wall with teeth, and a flag for whoever built it. */
export function sandcastle(b: Bag, far: boolean) {
  const n = far ? 7 : 14
  b.kind = KIND.sand
  const tower = (x: number, z: number, r: number, h: number) => {
    lathe(
      b,
      (j) => (j % 2 ? DRY : WET),
      x,
      0,
      z,
      [
        [r * 1.35, -0.8],
        [r * 1.1, h * 0.5],
        [r, h * 0.86],
        [r * 1.2, h * 0.88],
        [r * 1.15, h],
        [0, h],
      ],
      n,
    )
    if (!far)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2
        b.box(
          DRY,
          x + cos(a) * r * 0.95,
          h + 0.25,
          z + sin(a) * r * 0.95,
          r * 0.42,
          0.6,
          r * 0.42,
          { y: -a },
        )
      }
  }
  const corners = [
    [-4.4, -3],
    [4.4, -3],
    [-4.4, 3],
    [4.4, 3],
  ] as const
  for (const [x, z] of corners) tower(x, z, 1.2, 4.2)
  tower(0, -0.6, 1.9, 7)
  for (const z of [-3, 3]) b.box(WET, 0, 1.2, z, 8.4, 3, 0.9)
  for (const x of [-4.4, 4.4]) b.box(WET, x, 1.2, 0, 0.9, 3, 5.6)
  b.kind = KIND.plain
  b.box(INK, 0, 1.3, 3.48, 1.7, 2.4, 0.1)
  for (const [i, [x, z]] of corners.entries()) {
    b.tube(WOOD, x, 4, z, 0.08, x, 6.4, z, 0.06, 4)
    b.sway = 0.06
    b.box(PARTY[i], x + 0.7, 5.9, z, 1.4, 0.9, 0.06)
    b.sway = 0
  }
  b.tube(WOOD, 0, 6.8, -0.6, 0.1, 0, 10, -0.6, 0.07, 5)
  b.sway = 0.06
  b.box(GOLD, 1.1, 9.3, -0.6, 2.2, 1.3, 0.07)
  b.sway = 0
  // Shells along the wall.
  if (!far)
    for (let i = 0; i < 7; i++)
      ball(
        b,
        ['#ffb6c8', '#fff3dc', '#ffd9a0'][i % 3],
        -3 + i,
        1.9 + sin(i) * 0.3,
        3.5,
        0.24,
        undefined,
        6,
        4,
      )
}

/** A bucket and a spade, as high as a house. */
export function bucket(b: Bag, far: boolean) {
  const n = far ? 8 : 18
  b.kind = KIND.gloss
  lathe(
    b,
    (j) => (j === 1 ? GOLD : ROYAL),
    0,
    0,
    0,
    [
      [1.7, -0.6],
      [2.1, 2.2],
      [2.2, 2.9],
      [2.5, 4.6],
      [2.75, 4.7],
      [2.7, 5],
      [2.3, 4.9],
      [2.1, 3.9],
      [0, 3.9],
    ],
    n,
  )
  for (let i = 0; i < (far ? 5 : 10); i++) {
    const m = far ? 5 : 10
    const [a, c] = [(i / m) * PI, ((i + 1) / m) * PI]
    b.tube(
      CHALK,
      cos(a) * 2.6,
      4.8 + sin(a) * 2.4,
      sin(a) * 1.4,
      0.12,
      cos(c) * 2.6,
      4.8 + sin(c) * 2.4,
      sin(c) * 1.4,
      0.12,
      far ? 3 : 6,
    )
  }
  // The spade stands where it was dropped.
  b.tube(RED, 4.6, 1.6, 0, 0.26, 5.6, 7, 0.4, 0.26, far ? 4 : 8)
  b.tube(RED, 4.5, 7, 0.5, 0.28, 6.8, 7, 0.3, 0.28, far ? 4 : 8)
  b.box(RED, 4.4, 0.6, -0.1, 2, 2.8, 0.3, { z: -0.18 })
  b.kind = KIND.sand
  b.lump(SAND[0], 4.3, -0.2, 0, 2.6, 1, 2.2, 3, 0, DRY)
  b.lump(SAND[1], 0.2, 3.9, 0, 1.6, 1.1, 1.6, 5, 0, DRY)
  b.kind = KIND.plain
}

/** A toy dump truck. The load is sand and one more kart's hat. */
export function truck(b: Bag, far: boolean) {
  const n = far ? 7 : 14
  b.kind = KIND.gloss
  b.box(INK, 0, 1.3, 0, 3, 0.5, 8.4)
  b.box(GOLD, 0, 2.9, 2.9, 3.4, 2.9, 2.3)
  b.box(GOLD, 0, 1.9, 4.4, 3.2, 1.1, 1.1)
  b.kind = KIND.glass
  b.box('#bfe6ff', 0, 3.5, 4.1, 2.7, 1.2, 0.12)
  b.kind = KIND.gloss
  // The skip, tipped a little.
  b.box(RED, 0, 2.3, -1.3, 3.8, 0.3, 5.4, { x: 0.16 })
  for (const s of [-1, 1])
    b.box(RED, s * 1.8, 3.1, -1.3, 0.24, 1.8, 5.4, { x: 0.16 })
  b.box(RED, 0, 3.6, 1.4, 3.8, 2, 0.26, { x: 0.16 })
  for (const s of [-1, 1])
    for (const z of [3, -0.8, -3])
      for (const [r, w, c] of [
        [1.15, 0.9, INK],
        [0.6, 1, GOLD],
      ] as const)
        b.tube(c, s * 1.3, 1.05, z, r, s * (1.3 + w), 1.05, z, r, n)
  b.kind = KIND.sand
  b.lump(SAND[0], 0, 3.3, -1.4, 1.7, 1.5, 2.4, 9, 0, DRY)
  b.kind = KIND.plain
  b.glow = 1
  for (const s of [-1, 1]) b.box('#fff0bd', s * 1.1, 1.95, 4.98, 0.6, 0.45, 0.1)
  b.glow = 0
}

/** The mitt that was meant to stop the ball. */
export function mitt(b: Bag, far: boolean) {
  const n = far ? 6 : 10
  const [LEATHER, DARK] = ['#a8622f', '#7d4520']
  b.kind = KIND.plain
  b.lump(LEATHER, 0, 2.6, -0.4, 3.3, 3.1, 1.3, 4, 0, '#bf7a42')
  for (let i = 0; i < 4; i++) {
    const x = -2.3 + i * 1.5
    const lean = (i - 1.5) * 0.5
    b.tube(
      i % 2 ? LEATHER : '#b56e38',
      x,
      3.6,
      0,
      0.92,
      x + lean,
      7.6 - Math.abs(i - 1.3) * 0.5,
      0.9,
      0.66,
      n,
    )
  }
  b.tube(LEATHER, 2.8, 1.8, 0.2, 1, 4.6, 4.7, 1.2, 0.7, n)
  // The web between thumb and finger, and the ball it did catch.
  if (!far)
    for (let i = 0; i < 4; i++)
      b.tube(
        DARK,
        2.6,
        4 + i * 0.8,
        0.6,
        0.13,
        4.5 - i * 0.2,
        3.8 + i * 0.4,
        1,
        0.13,
        5,
      )
  b.glow = 0.25
  baseball(b, far, 0, 3.6, 1.7, 1.5)
  b.glow = 0
}

/** An arrow of planks that says where to come down. */
function arrow(b: Bag, far: boolean) {
  b.tube(WOOD, 0, 6, -0.3, 0.3, 0, -1, -0.3, 0.34, far ? 4 : 7)
  b.glow = 0.3
  plate(
    b,
    GOLD,
    [
      [0, 2.4],
      [2.6, 5],
      [1.1, 5],
      [1.1, 8.4],
      [-1.1, 8.4],
      [-1.1, 5],
      [-2.6, 5],
    ],
    0,
    0.3,
  )
  b.glow = 0
}

export function sandbox(stage: Stage) {
  chalkWords(stage, 'NICE HIT!', 777, 0, 0.42)
  const put = (
    s: number,
    lat: number,
    draw: (b: Bag, far: boolean) => void,
    size: number,
    turn = 0,
  ) => stage.stand(stage.site(s, lat), draw, size, turn)
  put(764, -22, sandcastle, 1.25, 0.35)
  put(806, 23.5, sandcastle, 1.05, -0.4)
  put(779, 21, bucket, 1.15, -0.5)
  put(786, -20, truck, 1.15, 1.2)
  put(816, -18.5, mitt, 1.1, 0.5)
  for (const s of [798, 826])
    for (const lat of [-14.4, 16.6])
      put(s, lat, arrow, 0.8, 0.5 * Math.sign(-lat))
  // Lost balls. They shine in the dark, or nobody would find them.
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1
    const at = stage.site(752 + i * 5.2, side * (14.8 + hash(i * 7) * 3.4))
    const r = 0.8 + hash(i) * 0.8
    stage.stand(at, (b, far) => {
      b.glow = 0.24
      if (i % 3 === 0) soccerBall(b, far, 0, r * 0.7, 0, r)
      else if (i % 3 === 1) baseball(b, far, 0, r * 0.7, 0, r)
      else
        ball(
          b,
          ['#d6ee3a', '#ff7fb0', '#4fd0ff'][i % 3],
          0,
          r * 0.7,
          0,
          r,
          undefined,
          far ? 6 : 12,
          far ? 4 : 8,
        )
      b.glow = 0
    })
  }
  // Warm light over the landing place.
  for (const s of [764, 786, 808, 828])
    for (const lat of [-13, 14])
      stage.lamp(stage.onRoad(s, lat), '#ffcf8a', 20, 1.5, 7)
}
