import { fan } from '../../kit'
import type { SignLook } from '../../signs'
import { type Bag, hash, ink } from '../../mesh'
import { ball, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import { palm, stall, stringLights, umbrella } from '../../town'
import { bentsOf, roomIn } from './coaster'
import { BOWL } from './ground'
import {
  BUTTER,
  CHROME,
  CORAL,
  CYAN,
  CREAM,
  lookNeon,
  MAT,
  NAVY,
  off,
  PINK,
  RED,
  some,
  spot,
  TURQ,
  WHITE,
} from './kit'
import { neon } from './shops'
import { bulb, lattice, trough } from './timber'

/** Where Jojo sits in person, metres east and north of the start. */
export const JOJO = { x: -34, n: 71, face: 20, size: 3.5 }
export const CAROUSEL = { x: -36, n: 40 }
export const SWING = { x: -60, n: 24 }

export function tent(
  b: Bag,
  far: boolean,
  r: number,
  colors: readonly [string, string],
  h = 2.6,
) {
  const n = far ? 8 : 16
  const tone = (_: number, k: number) => colors[far ? k % 2 : (k >> 1) % 2]
  lathe(
    b,
    tone,
    0,
    0,
    0,
    [
      [r, 0],
      [r, h],
    ],
    n,
  )
  lathe(
    b,
    tone,
    0,
    h,
    0,
    [
      [r * 1.12, -0.1],
      [r * 0.5, r * 0.42],
      [0.1, r * 0.95],
    ],
    n,
  )
  b.tube(CREAM, 0, h + r * 0.9, 0, 0.07, 0, h + r * 0.95 + 1.6, 0, 0.05, 4)
  b.sway = 0.3
  b.box(colors[0], 0.55, h + r * 0.95 + 1.25, 0, 1.1, 0.6, 0.05)
  b.sway = 0
  if (far) return
  b.box('#5a3a2a', 0, 1.1, r - 0.05, 1.5, 2.2, 0.3)
}

/** A cart of popcorn, floss or taffy. */
export function cart(b: Bag, far: boolean, color: string, goods: string) {
  b.kind = MAT.gloss
  b.box(color, 0, 1, 0, 2, 0.9, 1.1)
  b.kind = MAT.glass
  b.box('#ffe2a0', 0, 1.95, 0, 1.8, 1, 0.95)
  b.kind = MAT.plain
  ball(b, goods, 0, 1.75, 0, 0.75, 0.55, far ? 5 : 8, far ? 3 : 5)
  b.box(color, 0, 2.55, 0, 2.2, 0.2, 1.3)
  b.box(BUTTER, 0, 2.72, 0, 1.5, 0.18, 0.9)
  if (far) return
  for (const x of [-0.75, 0.75])
    for (const z of [-0.6, 0.6])
      b.tube('#39424f', x, 0.42, z - 0.05, 0.42, x, 0.42, z + 0.05, 0.42, 9)
}

/** One of the ten pins in the middle of the bowl. */
export function pin(b: Bag, far: boolean) {
  b.kind = MAT.gloss
  lathe(
    b,
    (j) => (j === 6 || j === 8 ? RED : WHITE),
    0,
    0,
    0,
    [
      [0.62, 0],
      [0.95, 0.9],
      [1.18, 2.3],
      [1.1, 3.4],
      [0.72, 4.7],
      [0.5, 5.5],
      [0.46, 5.75],
      [0.47, 5.95],
      [0.5, 6.15],
      [0.55, 6.35],
      [0.72, 7],
      [0.66, 7.5],
      [0.34, 7.9],
      [0, 8],
    ].map(([r, h]) => [r * 1.12, h] as const),
    far ? 7 : 12,
  )
  b.kind = MAT.plain
}

export function* park(stage: Stage) {
  const { plot, signs } = stage
  const free = roomIn(stage)
  // The Bunny Hops: hills of timber that end as a bridge over the street.
  yield* lattice(stage, bentsOf(stage, 570, 632, 5), {
    free,
    posts: 3,
    spread: 1.06,
  })
  yield 'hops'
  trough(stage, 568, 632, '#ff9ec2', '#d9b892')
  for (let s = 572; s < 632; s += 4) {
    const p = stage.sample(s)
    for (const side of [-1, 1]) {
      const [x, y, z] = off(
        p,
        side * ((side < 0 ? p.leftW : p.rightW) + 0.75),
        1.5,
      )
      plot.both(s, (b) => {
        b.glow = 1
        bulb(b, (s / 4) % 2 ? '#ff7ac0' : '#ffd36b', x, y, z, 0.2)
        b.glow = 0
      })
    }
  }
  yield 'hops track'
  gate(stage)
  words(stage)
  yield 'gate'
  lookout(stage)
  glow(stage)
  yield 'lookout'

  // Things to do between the street and the bowl.
  const tents: [number, number, number, [string, string]][] = [
    [-52, 48, 4.4, [CORAL, WHITE]],
    [-26, 24, 3.8, [TURQ, WHITE]],
    [-47, 8, 5, [BUTTER, WHITE]],
    [-28, 4, 3.4, ['#8a6fd0', WHITE]],
    [-74, 6, 4, [RED, CREAM]],
    [-134, 96, 4.4, [TURQ, CREAM]],
    [-146, 40, 5, [CORAL, CREAM]],
    [-38, 128, 4.6, [BUTTER, CORAL]],
  ]
  for (const [x, n, r, c] of tents) {
    const at = spot(stage, x, n, { face: x > -100 ? 60 : 90 })
    stage.stand(at, (b, far) => tent(b, far, r, c))
    stage.land.cast(at.x, at.z, r * 1.1, 2, 0.35)
    stage.lamp(at, c[0], r * 2.6, 0.9, 4)
  }
  yield 'tents'
  const carts: [number, number, string, string, number][] = [
    [-27, 34, RED, '#fff3c9', 90],
    [-24, 50, '#ff9ec2', '#ffd1e4', 90],
    [-45, 58, TURQ, '#ffe9b0', 40],
    [-46, 82, RED, '#fff3c9', 0],
    [-52, 36, BUTTER, '#ffd1e4', 180],
  ]
  for (const [x, n, c, g, face] of carts) {
    const at = spot(stage, x, n, { face })
    stage.stand(at, (b, far) => cart(b, far, c, g), 1.25)
    stage.lamp(at, '#ffd48a', 8, 0.9, 3)
  }
  for (const [i, [x, n]] of (
    [
      [-21, 12],
      [-21.5, 30],
      [-23, 62],
      [-39, 14],
      [-60, 44],
      [-62, 6],
    ] as const
  ).entries())
    stage.stand(spot(stage, x, n, { face: 70 + i * 30 }), (b, far) =>
      stall(
        b,
        far,
        some([CORAL, TURQ, RED, '#8a6fd0'], i),
        WHITE,
        some([BUTTER, '#ff9ec2'], i),
      ),
    )
  yield 'stalls'
  ride(stage)
  yield 'rides'
  crowds(stage)
  yield 'crowds'
  greens(stage)
  yield 'greens'
  bowl(stage)
  yield 'bowl'
  // Warnings nobody heeds.
  signs.add(
    'PLEASE DO NOT FEED JOJO',
    'wood',
    ...sideOf(stage, 560, 11.6, 3.3),
    9.6,
    1.7,
  )
  // He is lit from the front, as a landmark should be.
  const beam = (JOJO.face * Math.PI) / 180
  stage.lamp(
    spot(stage, JOJO.x + Math.sin(beam) * 10, JOJO.n + Math.cos(beam) * 10),
    '#ffd9a8',
    18,
    1.9,
    7,
  )
  signs.add('HE HAS EATEN', 'warn', ...sideOf(stage, 560, 11.6, 1.75), 5.6, 1.2)
  post(stage, 560, 11.6, 3)
}

/** Position and direction of a board that drivers at `s` read. */
export function sideOf(
  stage: Stage,
  s: number,
  lat: number,
  up: number,
): [number, number, number, number] {
  const p = stage.sample(s)
  const [x, , z] = off(p, lat)
  return [x, p.y + up, z, p.yaw]
}

export function post(stage: Stage, s: number, lat: number, half: number) {
  const p = stage.sample(s)
  const [x, , z] = off(p, lat)
  const foot = Math.min(p.y, stage.land.height(x, z)) - 0.4
  stage.plot.both(s, (b) => {
    b.place(x, 0, z, p.yaw)
    b.kind = MAT.wood
    for (const k of [-half, half])
      b.box(
        '#8a5a36',
        k,
        (foot + p.y + 2.4) / 2,
        -0.18,
        0.3,
        p.y + 2.4 - foot,
        0.24,
      )
    b.kind = MAT.plain
    b.home()
  })
}

/** Boards over the lift hill, one word at a time, and flags at the top. */
function words(stage: Stage) {
  const { plot, signs } = stage
  const over = (s: number, text: string, look: SignLook, w: number) => {
    const p = stage.sample(s)
    const [l, r] = [
      p.leftW + p.leftShoulder + 0.9,
      p.rightW + p.rightShoulder + 0.9,
    ]
    const mid = (r - l) / 2
    const [x, y, z] = off(p, mid, 7.1)
    signs.add(text, look, x, y, z, p.yaw, w, 2.3)
    plot.both(p.s, (b) => {
      b.place(p.x, p.y, p.z, p.yaw)
      b.kind = MAT.wood
      for (const k of [-l, r]) b.box(WHITE, k, 3.8, 0, 0.5, 9.4, 0.5)
      b.box(CORAL, mid, 8.6, 0, l + r + 1, 0.4, 0.7)
      b.box(CORAL, mid, 5.6, 0, l + r + 1, 0.3, 0.6)
      b.kind = MAT.plain
      b.glow = 1
      for (let k = 0; k <= 8; k++)
        bulb(
          b,
          k % 2 ? '#ffe08a' : '#ff7ac0',
          -l + (k * (l + r)) / 8,
          9.05,
          0,
          0.24,
        )
      b.glow = 0
      b.home()
    })
    stage.lamp({ x: p.x, y: p.y, z: p.z }, '#ffb45a', 11, 1.2, 6)
  }
  over(116, 'CLICK', lookNeon('#22304f', TURQ, '#ffe9b0'), 9)
  over(133, 'CLACK', lookNeon('#22304f', CORAL, '#ffe9b0'), 9)
  over(150, 'CLICK', lookNeon('#22304f', TURQ, '#ffe9b0'), 9)
  over(262, 'GULP', lookNeon('#b3263c', BUTTER, '#fff4dc'), 9)
  signs.add(
    'LOST AND FOUND: ONE LUNCH',
    { back: '#fff4dc', edge: RED, ink: '#22304f' },
    ...sideOf(stage, 344, 12.4, 3),
    9.4,
    1.7,
  )
  post(stage, 344, 12.4, 3)
  // Flags all round the top, streaming inland.
  for (let s = 164, i = 0; s < 252; s += 8, i++) {
    const p = stage.sample(s)
    const [x, y, z] = off(p, p.rightW + 1.1)
    // The camera needs a clear view.
    if (s > 218 && s < 244) continue
    plot.both(s, (b) => {
      b.box(WHITE, x, y + 2.6, z, 0.16, 6.4, 0.16)
      b.sway = 0.35
      b.box(
        [CORAL, TURQ, BUTTER, '#ff9ec2'][i % 4],
        x - 1.2,
        y + 5.2,
        z,
        2.4,
        1.1,
        0.06,
      )
      b.sway = 0
    })
  }
  // The end of the high track is a painted hoarding, not a blank wall.
  const e = stage.sample(340)
  const [hx, , hz] = off(e, -12)
  signs.picture(
    'thrills',
    2,
    thrills,
    hx + Math.sin(e.yaw) * 0.5,
    e.y + 3.4,
    hz - Math.cos(e.yaw) * 0.5,
    e.yaw + Math.PI,
    5.6,
    5.6,
  )
}

function thrills(c: CanvasRenderingContext2D, w: number, h: number) {
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 ? '#ff7a63' : '#fff4dc'
    c.beginPath()
    c.moveTo(w / 2, h / 2)
    c.arc(w / 2, h / 2, w, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6)
    c.fill()
  }
  c.fillStyle = '#22304f'
  c.beginPath()
  c.arc(w / 2, h / 2, h * 0.32, 0, 7)
  c.fill()
  c.fillStyle = '#ffd66b'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '900 74px "Barlow Condensed", Impact, sans-serif'
  c.fillText('AGAIN!', w / 2, h / 2, h * 0.56)
}

/** The way in to the coaster, below the bridge. */
function gate(stage: Stage) {
  const { plot, signs } = stage
  const z = -84.6
  signs.add(
    'CYCLONE RACER',
    lookNeon('#b3263c', '#ffd66b', '#fff4dc'),
    0,
    11.1,
    z,
    0,
    15,
    3.2,
  )
  // On the tower, as the braces of the bridge would cross it anywhere else.
  signs.picture(
    'round',
    2,
    round,
    -11.8,
    stage.sample(84).y + 3.7,
    z + 1.12,
    0,
    6,
    3,
    { back: true },
  )
  plot.both(84, (b) => {
    b.place(0, 0, z, 0)
    b.kind = MAT.gloss
    // Two towers with onion caps carry it.
    for (const x of [-11.8, 11.8]) {
      b.box(WHITE, x, 6.4, 0, 2, 13.2, 2)
      b.box(CORAL, x, 1.2, 0, 2.3, 2.4, 2.3)
      b.box(TURQ, x, 13.2, 0, 2.6, 0.5, 2.6)
      lathe(
        b,
        TURQ,
        x,
        13.4,
        0,
        [
          [0.9, 0],
          [1.4, 0.8],
          [1.1, 1.7],
          [0.3, 2.5],
          [0.06, 3.6],
        ],
        8,
      )
    }
    b.box(WHITE, 0, 12.95, 0, 22, 0.5, 0.7)
    b.box(WHITE, 0, 9.3, 0, 22, 0.4, 0.7)
    b.kind = MAT.plain
    neon(
      b,
      '#ffb03a',
      [
        [-7.7, 9.45, 0.3],
        [-7.7, 12.75, 0.3],
        [7.7, 12.75, 0.3],
        [7.7, 9.45, 0.3],
      ],
      0.09,
    )
    b.home()
  })
  const [near] = plot.at(84)
  for (let i = 0; i < 14; i++) {
    near.glow = 1
    bulb(
      near,
      i % 2 ? '#ffe08a' : '#ff7ac0',
      -10.4 + i * 1.6,
      13.5,
      z + 0.2,
      0.26,
    )
    near.glow = 0
  }
  for (const x of [-9, 0, 9])
    stage.lamp({ x, y: 4, z: z + 3 }, '#ffb45a', 14, 1.5, 7)
}

/** The parts of the carousel and the swings that stand still. */
function ride(stage: Stage) {
  const c = spot(stage, CAROUSEL.x, CAROUSEL.n)
  stage.stand(c, (b, far) => {
    const n = far ? 8 : 16
    lathe(
      b,
      (_, k) => (k % 2 ? CREAM : '#ff9ec2'),
      0,
      0,
      0,
      [
        [7, 0],
        [7, 0.5],
        [0, 0.55],
      ],
      n,
    )
    lathe(
      b,
      (_, k) => (k % 2 ? CORAL : WHITE),
      0,
      5.2,
      0,
      [
        [7.4, 0],
        [4, 1.4],
        [0.8, 3.4],
        [0, 4.6],
      ],
      n,
    )
    lathe(
      b,
      (_, k) => (k % 2 ? BUTTER : TURQ),
      0,
      4.6,
      0,
      [
        [7.4, 0],
        [7.5, 0.7],
      ],
      n,
    )
    b.tube(BUTTER, 0, 0, 0, 1.4, 0, 5.4, 0, 1.4, far ? 6 : 10, false)
    b.glow = 1
    for (let k = 0; k < (far ? 6 : 16); k++) {
      const a = (k / (far ? 6 : 16)) * Math.PI * 2
      bulb(b, '#ffd36b', Math.cos(a) * 7.55, 4.6, Math.sin(a) * 7.55, 0.2)
    }
    b.glow = 0
  })
  stage.lamp(c, '#ffcf80', 14, 1.6, 4)
  const w = spot(stage, SWING.x, SWING.n)
  stage.stand(w, (b, far) => {
    b.tube(TURQ, 0, 0, 0, 1, 0, 10, 0, 0.7, far ? 6 : 10)
    lathe(
      b,
      CORAL,
      0,
      0,
      0,
      [
        [5.4, 0],
        [5.4, 0.35],
        [0, 0.4],
      ],
      far ? 8 : 14,
    )
  })
  stage.lamp(w, '#ff9ed6', 14, 1.4, 6)
}

function crowds(stage: Stage) {
  for (let i = 0; i < 70; i++) {
    const x = -56 + hash(i * 1.3) * 34
    const n = 2 + hash(i * 2.7) * 56
    if (Math.hypot(x - CAROUSEL.x, n - CAROUSEL.n) < 9) continue
    if (Math.hypot(x - SWING.x, n - SWING.n) < 8) continue
    const at = spot(stage, x, n, { face: hash(i) * 360 })
    if (stage.land.nearest(at.x, at.z).d < 5) continue
    stage.stand(at, (b, far) => fan(b, 0, 0, 0, i * 3.7, far))
  }
  // Around Jojo they stand in a half circle and look up.
  for (let i = 0; i < 20; i++) {
    const a = ((i / 19) * 150 - 75 + JOJO.face) * (Math.PI / 180)
    const r = 9.4 + hash(i) * 1.4
    const x = JOJO.x + Math.sin(a) * r
    const n = JOJO.n + Math.cos(a) * r
    const at = spot(stage, x, n, { face: (a * 180) / Math.PI + 180 })
    if (stage.land.nearest(at.x, at.z).d < 1.2) continue
    stage.stand(at, (b, far) => fan(b, 0, 0, 0, i * 9.1 + 4, far))
  }
}

/** Palms round the park. */
function greens(stage: Stage) {
  const palms: [number, number][] = [
    [-20, 18],
    [-20, 44],
    [-52, 60],
    [-44, 26],
    [-66, 14],
    [-84, 8],
    [-110, 6],
    [-136, 20],
    [-144, 62],
    [-138, 82],
    [-120, 108],
    [-98, 108],
    [-80, 112],
    [-84, 132],
    [-86, 160],
    [-80, 186],
    [-60, 204],
    [-30, 206],
    [-4, 202],
    [-26, 140],
    [-34, 150],
    [-20, 116],
  ]
  for (const [i, [x, n]] of palms.entries()) {
    const at = spot(stage, x, n, { face: i * 70 })
    if (stage.land.nearest(at.x, at.z).d < 2.5) continue
    stage.stand(at, (b, far) => palm(b, far, 9 + hash(i * 3) * 6, i * 1.7, 1.1))
    stage.land.cast(at.x, at.z, 2.6, 6, 0.3)
  }
}

/** The middle of the bowl: a lane for giants. */
function bowl(stage: Stage) {
  const at = spot(stage, BOWL.x, BOWL.n, { s: 450 })
  stage.stand(at, (b, far) => {
    // A round of boards, with a painted star.
    lathe(
      b,
      (j, k) => (j ? some(['#f1cf97', '#ebc386', '#e6b877'], k) : CORAL),
      0,
      0.1,
      0,
      [
        [14, -1.4],
        [13.6, 0.3],
        [0, 0.34],
      ],
      far ? 12 : 24,
    )
    const c = ink('#e2413a')
    if (!far)
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2
        const v = [
          b.vert(0, 0.47, 0, c),
          b.vert(Math.cos(a - 0.6) * 4.4, 0.47, Math.sin(a - 0.6) * 4.4, c),
          b.vert(Math.cos(a) * 11.4, 0.47, Math.sin(a) * 11.4, c),
          b.vert(Math.cos(a + 0.6) * 4.4, 0.47, Math.sin(a + 0.6) * 4.4, c),
        ]
        b.tri(v[0], v[2], v[1])
        b.tri(v[0], v[3], v[2])
      }
  })
  stage.lamp(at, '#fff0c8', 26, 1.5, 9)
  rim(stage)
  // Umbrellas and onlookers round the rim.
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + 0.3
    const q = spot(
      stage,
      BOWL.x + Math.cos(a) * 16.4,
      BOWL.n + Math.sin(a) * 16.4,
      { s: 450, face: 90 - (a * 180) / Math.PI },
    )
    stage.stand(q, (b, far) => {
      umbrella(b, far, some([CORAL, TURQ, BUTTER], k))
      for (const x of [-0.8, 0.8]) fan(b, x, 0, 0.6, k * 5 + x, far)
    })
  }
}

/** Pools of coloured light on the coaster and on the hops, for the night. */
function glow(stage: Stage) {
  const tint = ['#ff9a5a', '#ff5fae', '#ffd27a', '#48dcf5']
  const pool = (s: number, i: number, r: number, power: number) => {
    const p = stage.sample(s)
    const [x, y, z] = off(p, i % 2 ? 4 : -4)
    stage.lamp({ x, y, z }, tint[i % 4], r, power, 5)
  }
  for (let s = 166, i = 0; s < 366; s += 21, i++) pool(s, i, 14, 1.1)
  for (let s = 526, i = 0; s < 616; s += 15, i++) pool(s, i, 12, 1.2)
  // Under the big drop, where the road is darkest: strings of bulbs.
  for (const [i, s] of [532, 541, 550].entries()) {
    const p = stage.sample(s)
    const [l, r] = [p.leftW + 2, p.rightW + 2]
    const [near, far] = stage.plot.at(s)
    const colors = [
      [PINK, BUTTER],
      [CYAN, WHITE],
      [PINK, CYAN],
    ][i]
    stringLights(near, off(p, -l, 5.4), off(p, r, 5.4), {
      sag: 0.9,
      n: 18,
      colors,
      size: 0.2,
    })
    stringLights(far, off(p, -l, 5.4), off(p, r, 5.4), {
      sag: 0.9,
      n: 6,
      colors,
      size: 0.3,
    })
  }
}

/** Balconies outside the top of the hill, and the camera that waits for you. */
function lookout(stage: Stage) {
  for (const [i, s] of [178, 196, 214].entries()) {
    const p = stage.sample(s)
    const [x, y, z] = off(p, p.rightW + p.rightShoulder + 3.4)
    const c = [CORAL, TURQ, BUTTER][i]
    stage.plot.at(s).forEach((b, far) => {
      b.place(x, y, z, p.yaw + Math.PI / 2)
      b.kind = MAT.wood
      b.box('#dfba7c', 0, 0.5, 0, 8, 0.4, 4)
      b.box(WHITE, 0, -1.4, -1, 0.7, 3.6, 0.7, { x: 0.5 })
      for (const k of [-3.4, 3.4]) {
        b.box(WHITE, k, -1, -1.2, 0.4, 3, 0.4)
        b.box(WHITE, k, 2.8, -1.7, 0.2, 4.4, 0.2)
        b.box(WHITE, k, 2.8, 1.5, 0.2, 4.4, 0.2)
      }
      b.kind = MAT.plain
      const n = far ? 1 : 8
      for (let k = 0; k < n; k++)
        b.box(
          n === 1 || k % 2 ? c : WHITE,
          n === 1 ? 0 : -3.5 + k,
          5.1,
          0,
          8 / n,
          0.16,
          4.6,
          { x: 0.12 },
        )
      for (let k = 0; k < 6; k++)
        fan(b, -2.8 + k * 1.1, 0.7, k % 2 ? 0.9 : -0.3, s + k * 4.3, !!far)
      b.home()
    })
    stage.lamp({ x, y, z }, '#ffcf8a', 12, 1.1, 5)
  }
  const p = stage.sample(238)
  const [x, y, z] = off(p, p.rightW + p.rightShoulder + 3)
  stage.plot.at(238).forEach((b, far) => {
    b.place(x, y, z, p.yaw + 0.5)
    for (const [k, w] of [
      [-1.5, 1],
      [1.5, 1],
      [0, -1.8],
    ])
      b.tube(NAVY, k, -2, w, 0.16, 0, 3, 0, 0.2, 5)
    b.kind = MAT.gloss
    b.box('#3a4460', 0, 4.2, 0, 3.8, 2.6, 1.8)
    b.box(CORAL, 0, 5.7, 0, 3.8, 0.4, 1.8)
    b.box('#3a4460', 0, 6.2, 0, 1.4, 0.7, 1.4)
    const n = far ? 8 : 14
    b.tube(CHROME, 0, 4.1, 0.8, 1.05, 0, 4.1, 2, 1.15, n)
    b.tube(NAVY, 0, 4.1, 1.6, 0.85, 0, 4.1, 2.06, 0.85, n)
    b.kind = MAT.glass
    b.tube('#8fd8ff', 0, 4.1, 1.6, 0.5, 0, 4.1, 2.12, 0.5, n)
    b.kind = MAT.plain
    b.glow = 0.9
    b.box('#fff6d8', -1.3, 5.1, 0.95, 0.9, 0.5, 0.1)
    b.glow = 0
    b.home()
  })
  stage.signs.add(
    'SAY CARROTS',
    { back: '#fff4dc', edge: '#ff8a3c', ink: '#22304f' },
    x,
    y + 8.1,
    z,
    p.yaw + 0.2,
    7.4,
    1.8,
  )
}

/** Seats, flags and a score board above the outer edge of the bowl. */
function rim(stage: Stage) {
  const { plot, signs, land } = stage
  for (let s = 372, i = 0; s < 512; s += 7, i++) {
    const p = stage.sample(s)
    const lat = -(p.leftW + p.leftShoulder + 2.2)
    const [x, y, z] = off(p, lat, 0)
    const low = land.height(x, z)
    const face = p.yaw - Math.PI / 2
    const c = [CORAL, TURQ, BUTTER, '#ff9ec2'][i % 4]
    plot.at(s).forEach((b, far) => {
      b.place(x, y, z, face)
      if (s > 392 && s < 500 && i % 4 !== 3) {
        // Three rows of benches on stilts.
        b.kind = MAT.wood
        for (let r = 0; r < 3; r++) {
          b.box(
            ['#e9c98f', '#dfba7c', '#d4ab6a'][r],
            0,
            0.9 + r * 0.7,
            -0.6 - r * 1.1,
            6.8,
            0.24,
            1.1,
          )
          b.box(WHITE, 0, 0.4 + r * 0.7, -0.1 - r * 1.1, 6.8, 0.8, 0.12)
        }
        for (const k of [-3, 3])
          b.box(WHITE, k, (low - y) / 2 + 0.6, -2.4, 0.4, y - low + 3, 0.4)
        b.kind = MAT.plain
        for (let k = 0; k < 12; k++) {
          const r = k % 3
          fan(
            b,
            -2.9 + ((k * 0.53) % 5.8),
            1.02 + r * 0.7,
            -0.7 - r * 1.1,
            s + k * 3.1,
            !!far,
          )
        }
        if (i % 4 === 1) {
          for (const k of [-3.2, 3.2]) b.box(WHITE, k, 3.4, -3.2, 0.2, 5.4, 0.2)
          const n = far ? 1 : 7
          for (let k = 0; k < n; k++)
            b.box(
              n === 1 || k % 2 ? c : WHITE,
              n === 1 ? 0 : -3 + k,
              6,
              -1.6,
              7 / n,
              0.16,
              4,
              { x: 0.16 },
            )
        }
      } else {
        // A pennant on a tall pole.
        b.box(WHITE, 0, 2.6 + (low - y) / 2, 0, 0.2, y - low + 6, 0.2)
        b.sway = 0.35
        b.box(c, 1.3, 5.2, 0, 2.6, 1.2, 0.06)
        b.box(WHITE, 1.3, 5.2, 0.02, 2.62, 0.3, 0.06)
        b.sway = 0
      }
      b.home()
    })
  }
  // The score of the house, seen from the way in.
  const p = stage.sample(424)
  const [x, y, z] = off(p, -(p.leftW + 8))
  const yaw = stage.sample(372).yaw + 0.25
  signs.picture('frames', 2, frames, x, y + 9, z, yaw, 17, 8.5, {
    back: true,
    lit: true,
  })
  plot.both(424, (b) => {
    b.place(x, y, z, yaw)
    b.kind = MAT.wood
    for (const k of [-6, 0, 6]) b.box(WHITE, k, 1, -0.7, 0.5, 14, 0.5)
    b.kind = MAT.plain
    neon(
      b,
      PINK,
      [
        [-8.9, 4.4, 0.1],
        [-8.9, 13.6, 0.1],
        [8.9, 13.6, 0.1],
        [8.9, 4.4, 0.1],
        [-8.9, 4.4, 0.1],
      ],
      0.14,
    )
    b.home()
  })
  stage.lamp({ x, y, z }, PINK, 18, 1.8, 5)
  for (const s of [386, 410, 446, 474, 500]) {
    const q = stage.sample(s)
    const [lx, ly, lz] = off(q, s % 4 ? 11 : -12)
    stage.lamp({ x: lx, y: ly, z: lz }, '#ffcf8a', 17, 1.2, 5)
  }
}

function frames(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#1f7f86'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffd66b'
  c.fillRect(0, 0, w, h * 0.24)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const say = (
    t: string,
    x: number,
    y: number,
    size: number,
    color: string,
    wide: number,
  ) => {
    c.fillStyle = color
    c.font = `900 ${size}px "Barlow Condensed", Impact, sans-serif`
    c.fillText(t, x, y, wide)
  }
  say('CYCLONE BOWL', w / 2, h * 0.13, 58, '#7a2030', w * 0.9)
  for (const [i, [who, score, tone]] of (
    [
      ['JULIA', '299', '#ffffff'],
      ['JOJO', 'ATE THE PINS', '#ffd1e4'],
      ['YOU', 'UP NEXT', '#ffe27a'],
    ] as const
  ).entries()) {
    const y = h * (0.37 + i * 0.235)
    c.fillStyle = i % 2 ? '#1a6f76' : '#25929a'
    c.fillRect(10, y - h * 0.105, w - 20, h * 0.21)
    say(who, w * 0.2, y, 56, tone, w * 0.32)
    say(score, w * 0.68, y, 56, tone, w * 0.56)
  }
}

function round(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#fff4dc'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#e2413a'
  c.lineWidth = 12
  c.strokeRect(8, 8, w - 16, h - 16)
  c.fillStyle = '#22304f'
  c.textAlign = 'left'
  c.font = '900 58px "Barlow Condensed", Impact, sans-serif'
  c.fillText('YOU MUST BE', 200, 78, 280)
  c.fillStyle = '#e2413a'
  c.font = '900 76px "Barlow Condensed", Impact, sans-serif'
  c.fillText('THIS ROUND', 200, 150, 280)
  c.fillStyle = '#22304f'
  c.font = '900 58px "Barlow Condensed", Impact, sans-serif'
  c.fillText('TO RIDE', 200, 212, 280)
  const dot = (
    color: string,
    x: number,
    y: number,
    rx: number,
    ry: number,
    t = 0,
  ) => {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, rx, ry, t, 0, 7)
    c.fill()
  }
  const F = '#d8a067'
  for (const s of [-1, 1]) dot(F, 104 + s * 20, 52, 11, 34, s * 0.3)
  dot(F, 104, 168, 78, 62)
  dot('#fff0d8', 104, 180, 52, 44)
  dot(F, 104, 96, 46, 38)
  for (const s of [-1, 1]) dot('#2b1d1a', 104 + s * 18, 92, 7, 6)
  dot('#e8788a', 104, 106, 7, 5)
}
