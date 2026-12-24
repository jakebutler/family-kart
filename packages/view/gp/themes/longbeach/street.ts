import { SHOP } from '../../../../gp/courses/longbeach'
import type { GpSample } from '../../../../gp/types'
import { beam } from '../../course'
import { reach } from '../../land'
import { type Bag, hash, ink } from '../../mesh'
import { person } from '../../people'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Site, Stage } from '../../stage'
import type { Stamp } from '../../stamps'
import { palm, stringLights } from '../../town'
import { tabby } from './art'
import { CARS, lowrider } from './cars'
import { clone } from './clones'
import { board, dummy, facade, type Front, panel, wall, window } from './front'
import {
  BUTTER,
  CORAL,
  CREAM,
  CYAN,
  MAT,
  NAVY,
  off,
  type P3,
  PINK,
  some,
  spot,
  TURQ,
  WHITE,
} from './kit'
import { letterTube } from './pike'
import { ROOF, SHOWS } from './places'
import { pour } from './pour'
import { widthOf } from './strokes'

/** Retro Row: 4th Street, where everything old is new again. */

const LAP = 1454
/** Metres east or west of the middle of the street to the fronts. */
const FRONT = 15.6
/** Height of the pavement. */
const KERB = 4.12

type Lot = Front & { n: number; side: 1 | -1 }

const LOTS: Lot[] = [
  // West, from the south.
  {
    n: -23,
    side: -1,
    w: 13,
    h: 10.4,
    wall: '#bfe3f0',
    trim: CORAL,
    tile: '#1d8f9b',
    top: 'curve',
    awning: [CORAL, WHITE],
    neon: [CYAN, '#ffd23c'],
    name: 'SUNSET SURF',
    art: [-1, 'surf'],
    goods: 'boards',
    floors: 1,
  },
  {
    n: -9,
    side: -1,
    w: 12.5,
    h: 13.4,
    wall: '#c65f45',
    kind: MAT.brick,
    trim: CREAM,
    tile: '#7a5fc0',
    top: 'flat',
    neon: ['#ffffff', '#b26bff'],
    name: 'SUDS & DUDS',
    goods: 'washers',
    floors: 2,
    door: -1,
  },
  {
    n: 5,
    side: -1,
    w: 13,
    h: 10.4,
    wall: '#ffe2a0',
    trim: '#352b5c',
    tile: '#ff7a63',
    top: 'step',
    awning: ['#352b5c', BUTTER],
    neon: [PINK, CYAN],
    name: 'LOOP RECORDS',
    goods: 'records',
    floors: 1,
  },
  {
    n: 19,
    side: -1,
    w: 12.5,
    h: 7.4,
    wall: '#bfe8d9',
    trim: '#ff5f7a',
    tile: '#4f9a5c',
    top: 'gable',
    awning: ['#4fae6a', WHITE],
    neon: ['#ff7a9c', '#8cf05a'],
    name: 'POPPY FLOWERS',
    goods: 'flowers',
  },
  {
    n: 33,
    side: -1,
    w: 13,
    h: 13.4,
    wall: '#ffd3b8',
    trim: '#1d8f9b',
    tile: '#e2413a',
    top: 'curve',
    neon: ['#ffd23c', PINK],
    name: 'EIGHT WHEELS',
    goods: 'skates',
    floors: 2,
    door: -1,
  },
  {
    n: 47,
    side: -1,
    w: 12.5,
    h: 10.4,
    wall: '#d9ccf0',
    trim: NAVY,
    tile: '#2b3d6b',
    top: 'step',
    awning: [PINK, CREAM],
    neon: [CYAN, PINK],
    name: 'LAVA LAMPS',
    goods: 'lamps',
    floors: 1,
  },
  {
    n: 60.5,
    side: -1,
    w: 12,
    h: 7.4,
    wall: '#b85c4c',
    kind: MAT.brick,
    trim: CREAM,
    tile: '#1d8f9b',
    top: 'flat',
    awning: ['#2f7fd6', WHITE],
    neon: ['#ffb53a', CYAN],
    name: 'OLD RADIOS',
    goods: 'radios',
  },
  // East.
  {
    n: -83,
    side: 1,
    w: 12.5,
    h: 10.4,
    wall: '#ffc2c7',
    trim: TURQ,
    tile: '#e2413a',
    top: 'step',
    awning: [TURQ, WHITE],
    neon: ['#ffd23c', PINK],
    name: 'HOLD YOUR HAT',
    art: [1, 'hats'],
    goods: 'hats',
    floors: 1,
  },
  {
    n: -69,
    side: 1,
    w: 12.5,
    h: 13.4,
    wall: '#e9b65a',
    trim: '#7a2f45',
    tile: '#7a2f45',
    top: 'flat',
    neon: [PINK, '#ffd23c'],
    name: 'SOLE MATES',
    goods: 'skates',
    floors: 2,
    door: -1,
  },
  {
    n: -55,
    side: 1,
    w: 12.5,
    h: 10.4,
    wall: '#bfe8d9',
    trim: '#8a4f2a',
    tile: '#b0563c',
    top: 'curve',
    awning: ['#8a4f2a', CREAM],
    neon: ['#ffd98a', CORAL],
    name: 'KNEAD FOR SPEED',
    goods: 'cakes',
    floors: 1,
  },
  {
    n: -41,
    side: 1,
    w: 12.5,
    h: 7.4,
    wall: '#a7d3ee',
    trim: '#ee2f5b',
    tile: '#ee2f5b',
    top: 'gable',
    awning: ['#ee2f5b', WHITE],
    neon: ['#ff7ac0', CYAN],
    name: 'BELL BOTTOMS',
    goods: 'clothes',
  },
  {
    n: 27,
    side: 1,
    w: 12.5,
    h: 10.4,
    wall: '#ffe2a0',
    trim: '#2f7fd6',
    tile: '#2f7fd6',
    top: 'step',
    awning: ['#2f7fd6', BUTTER],
    neon: [CYAN, '#ff8a2a'],
    name: 'GLOW GETTERS',
    goods: 'lamps',
    floors: 1,
  },
  {
    n: 41,
    side: 1,
    w: 12.5,
    h: 13.4,
    wall: '#c65f45',
    kind: MAT.brick,
    trim: '#fff4dc',
    tile: '#4f9a5c',
    top: 'flat',
    awning: ['#4fae6a', CREAM],
    neon: ['#8cf05a', '#ffd23c'],
    name: 'SECOND SPIN',
    goods: 'records',
    floors: 2,
    door: -1,
  },
  {
    n: 55,
    side: 1,
    w: 12.5,
    h: 7.4,
    wall: '#ffc9b0',
    trim: '#8a5fd6',
    tile: '#8a5fd6',
    top: 'curve',
    awning: ['#8a5fd6', WHITE],
    neon: ['#ffd23c', '#b26bff'],
    name: 'MOP TOPS',
    goods: 'hats',
  },
]

export const stationOf = (n: number) => (n < 0 ? LAP + n : n)
/** A lot on the line of the pavement, its front to the street. */
const lot = (stage: Stage, n: number, side: number, out = FRONT): Site =>
  spot(stage, side * out, n, {
    y: KERB,
    face: side < 0 ? 90 : 270,
    s: stationOf(n),
  })

export function* street(stage: Stage) {
  for (const [i, o] of LOTS.entries()) {
    const at = lot(stage, o.n, o.side)
    stage.stand(at, (b, far) => facade(b, far, o, i + 1))
    stage.land.cast(at.x, at.z, o.w * 0.6, 3, 0.3)
    stage.lamp(at, o.neon[0], 14, 1.5, 5)
    yield 'shops'
  }
  theatre(stage)
  yield 'theatre'
  diner(stage)
  yield 'diner'
  julia(stage)
  yield 'second chances'
  jokes(stage)
  yield* pavement(stage)
  yield* uptown(stage)
}

// ------------------------------------------------------------- the Art Theatre

const ART = { n: 7, w: 17 }
function theatre(stage: Stage) {
  const at = lot(stage, ART.n, 1)
  stage.stand(at, (b, far) => {
    const { w } = ART
    const half = w / 2
    b.kind = MAT.plaster
    wall(b, '#f7c9b4', -half, half, 12, [
      { x0: -3.4, x1: 3.4, y0: 0.05, y1: 3.3, deep: 2.6, side: '#8f2f45' },
    ])
    // Behind the lobby, so that its doors are not walled up.
    b.box('#f7c9b4', 0, 6, -8.4, w, 12, 11.4)
    for (const s of [-1, 1])
      b.box('#f7c9b4', s * (half - 0.2), 6, -1.6, 0.4, 12, 3)
    b.box('#f7c9b4', 0, 11.9, -1.6, w, 0.2, 3)
    b.kind = MAT.plain
    b.box('#ff9d86', 0, 12.3, -6.9, w + 0.6, 0.7, 14.6)
    b.box(CREAM, 0, 12.75, -6.9, w + 0.9, 0.24, 14.9)
    // Ribs with round fronts climb to the tower.
    for (let i = -5; i <= 5; i++) {
      if (!i || (far && i % 2)) continue
      const x = i * 1.45
      const top = 13.6 - Math.abs(i) * 0.36
      b.tube(CREAM, x, 6.4, 0.1, 0.34, x, top, 0.1, 0.34, far ? 6 : 16)
      ball(b, CREAM, x, top, 0.1, 0.34, 0.34, 12, 7)
    }
    // The tower: three slabs with round tops, one inside the other.
    for (const [wide, deep, y1, c] of [
      [2.6, 2.3, 18.2, TURQ],
      [1.9, 2.9, 19.4, '#148f96'],
      [1.2, 3.5, 20.4, NAVY],
    ] as const) {
      const z = deep / 2 - 0.5
      b.kind = MAT.gloss
      b.box(c, 0, (6 + y1) / 2, z, wide, y1 - 6, deep)
      b.tube(
        c,
        -wide / 2,
        y1,
        z,
        deep / 2,
        wide / 2,
        y1,
        z,
        deep / 2,
        far ? 8 : 24,
      )
    }
    b.kind = MAT.chrome
    ball(b, '#ffe08a', 0, 23, 1.2, 0.8, 0.8, far ? 8 : 20, far ? 5 : 14)
    b.tube('#e6edf5', 0, 21.8, 1.2, 0.12, 0, 22.4, 1.2, 0.12, 8)
    b.kind = MAT.plain
    // ART, down both sides of the blade.
    b.glow = 0.95
    for (const side of [-1, 1]) {
      const from = b.pos.length
      ;[...'ART'].forEach((c, i) => {
        const f = b.pos.length
        letterTube(b, c, '#ff5a7a', 2.5, 0.17, far ? 4 : 10, 0)
        b.rework(f, (v) => v.set(v.x, v.y + 17.6 - i * 3.3, v.z + 0.8))
      })
      b.rework(from, (v) => v.set(side * v.z, v.y, 1.35 - side * v.x))
    }
    for (const x of [-0.66, 0.66])
      pipe(
        b,
        CYAN,
        [
          [x, 6.6, 3.05],
          [x, 20.2, 3.05],
          [x, 21.6, 1.9],
          [x, 21.7, 1.1],
        ],
        0.07,
        far ? 4 : 8,
      )
    b.glow = 0
    marquee(b, far)
    lobby(b, far)
  })
  // What is on, for both ways of the street. The wedge has its sides 40 degrees
  // from the line of the street.
  const film = { back: '#fff8e4', edge: '#fff8e4', ink: '#20182e', lit: true }
  const lean = Math.atan2(5.2, 6.2)
  for (const side of [-1, 1]) {
    // Drivers from the south read the side that looks south.
    const yaw = Math.PI / 2 + side * lean
    const [x, z] = [at.x - 3.13, at.z - side * 4.1]
    const lines: [string, number, number][] =
      side < 0
        ? [
            ['THE BIG YAWN', 5.62, 0.78],
            ['JOJO WAKES UP. BRIEFLY.', 4.8, 0.62],
          ]
        : [
            ['NINE NAPS TO MIDNIGHT', 5.62, 0.78],
            ['PURR-FECT! FIVE STARS', 4.8, 0.62],
          ]
    for (const [text, up, h] of lines)
      stage.signs.add(text, film, x, KERB + up, z, yaw, 6, h, false)
  }
  stage.lamp(at, '#ffd27a', 13, 1.8, 4)
  stage.lamp(at, '#ff5a7a', 20, 1.5, 15)
}

/** A wedge over the pavement with lamps below and letters on both sides. */
function marquee(b: Bag, far: boolean) {
  const out: [number, number][] = [
    [-7.4, 0],
    [7.4, 0],
    [7.2, 0.5],
    [1, 5.7],
    [-1, 5.7],
    [-7.2, 0.5],
  ]
  const slab = (y0: number, y1: number, c: string, grow: number) => {
    const from = b.pos.length
    plate(
      b,
      c,
      out.map(([x, z]): [number, number] => [x * grow, z * grow]),
      -y1,
      -y0,
      c,
    )
    b.rework(from, (v) => v.set(v.x, -v.z, v.y))
  }
  b.kind = MAT.gloss
  slab(4.1, 4.36, '#ee2f5b', 1.02)
  b.kind = MAT.plain
  b.glow = 0.4
  slab(4.36, 6, '#fff3d0', 0.985)
  b.glow = 0
  b.kind = MAT.gloss
  slab(6, 6.3, '#ee2f5b', 1.02)
  b.kind = MAT.plain
  b.glow = 1
  for (const y of [4.23, 6.15])
    pipe(
      b,
      CYAN,
      [
        [-7.4, y, 0.55],
        [-1.03, y, 5.86],
        [1.03, y, 5.86],
        [7.4, y, 0.55],
      ],
      0.08,
      far ? 4 : 8,
    )
  if (!far)
    for (let i = 0; i < 9; i++)
      for (let k = 0; k < 13; k++) {
        const z = 0.4 + i * 0.6
        const x = -7 + k * 1.17
        if (Math.abs(x) > 6.9 * (1 - (z - 0.3) / 6.2)) continue
        const c = (i + k) % 2 ? '#ffe7a6' : '#fff6d8'
        ball(b, c, x, 4.06, z, 0.13, 0.1, 8, 5)
      }
  b.glow = 0
}

/** Doors of brass, a booth for tickets, and a queue. */
function lobby(b: Bag, far: boolean) {
  b.kind = MAT.room
  b.glow = 0.3
  panel(b, '#c9475a', -3.4, 0.05, 3.4, 3.3, -2.6)
  b.glow = 0
  if (far) return
  for (const x of [-2.6, -1.3, 1.3, 2.6]) {
    b.kind = MAT.chrome
    b.box('#f0c25a', x, 1.4, -2.5, 1.1, 2.6, 0.08)
    b.tube('#ffe08a', x + 0.3, 1.1, -2.36, 0.025, x + 0.3, 1.7, -2.36, 0.025, 6)
    b.kind = MAT.glass
    b.phase = 0.05
    b.box('#ffd68c', x, 1.5, -2.45, 0.86, 2.1, 0.06)
    b.phase = 0
  }
  b.kind = MAT.gloss
  lathe(
    b,
    (j) => ['#ee2f5b', CREAM, '#ee2f5b', BUTTER][j % 4],
    0,
    0,
    0.7,
    [
      [0.92, 0],
      [0.92, 0.5],
      [0.92, 0.62],
      [0.92, 1.1],
      [1, 1.16],
    ],
    26,
  )
  b.kind = MAT.chrome
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    const [x, z] = [Math.cos(a) * 0.86, 0.7 + Math.sin(a) * 0.86]
    b.tube('#f0c25a', x, 1.1, z, 0.04, x, 2.6, z, 0.04, 6)
  }
  b.kind = MAT.gloss
  lathe(
    b,
    (j) => ['#ee2f5b', BUTTER, '#ee2f5b'][j % 3],
    0,
    2.55,
    0.7,
    [
      [1.04, 0],
      [1.04, 0.2],
      [0.8, 0.44],
      [0, 0.72],
    ],
    26,
  )
  b.kind = MAT.plain
  person(b, 31, { x: 0, y: 0.3, z: 0.7, who: 'gran' })
  for (let i = 0; i < 6; i++)
    person(b, 60 + i * 3, {
      x: 1.7 + i * 0.75,
      z: 2.4 + (i % 2) * 0.3,
      turn: -Math.PI / 2 + 0.3 * (i % 3),
    })
}

// ------------------------------------------------------------------- the diner

/** Chrome, round corners, stools on the pavement, and a burger on the roof. */
function diner(stage: Stage) {
  const at = lot(stage, -16.5, 1, FRONT + 0.4)
  const w = 22
  stage.stand(at, (b, far) => {
    const n = far ? 5 : 14
    const corner = (from: number, x: number, r: number) =>
      Array.from({ length: n + 1 }, (_, i): [number, number] => {
        const a = from + (i / n) * (Math.PI / 2)
        return [x + Math.cos(a) * r, -r + Math.sin(a) * r]
      })
    const outline = (r: number, half: number): [number, number][] => [
      ...corner(0, half - r, r),
      ...corner(Math.PI / 2, -half + r, r),
      [-half, -9],
      [half, -9],
    ]
    const band = (
      c: string,
      y0: number,
      y1: number,
      out: number,
      kind: number,
    ) => {
      const from = b.pos.length
      b.kind = kind
      plate(b, c, outline(3.4 + out, w / 2 + out), y0, y1)
      b.rework(from, (v) => v.set(-v.x, v.z, v.y + out))
      b.kind = MAT.plain
    }
    band('#e2304f', 0, 0.3, 0.06, MAT.gloss)
    band('#dfe7ef', 0.3, 1.1, 0, MAT.steel)
    band('#e2304f', 1.1, 1.22, 0.06, MAT.gloss)
    band('#ffd98a', 1.22, 3.3, -0.16, MAT.glass)
    band('#e6edf5', 3.3, 3.62, 0.3, MAT.chrome)
    band('#e2304f', 3.62, 4.1, 0.16, MAT.gloss)
    band('#e6edf5', 4.1, 4.42, 0.3, MAT.chrome)
    band(WHITE, 4.42, 4.9, -0.7, MAT.gloss)
    const rim = (out: number, y: number): P3[] =>
      outline(3.4 + out, w / 2 + out)
        .slice(0, 2 * n + 2)
        .map(([x, z]) => [x, y, z + out] as const)
    b.glow = 0.95
    pipe(b, PINK, rim(0.36, 3.74), 0.07, far ? 4 : 8)
    pipe(b, CYAN, rim(0.36, 3.98), 0.07, far ? 4 : 8)
    b.glow = 0
    if (!far) {
      b.kind = MAT.chrome
      for (const [x, , z] of rim(-0.1, 0).filter((_, i) => i % 2 === 0))
        b.box('#e6edf5', x, 2.25, z, 0.14, 2.1, 0.14)
      for (let x = -7; x <= 7; x += 1.4)
        b.box('#e6edf5', x, 2.25, -0.1, 0.12, 2.1, 0.16)
      b.kind = MAT.plain
    }
    // Its name, in tubes on a rack of steel.
    b.kind = MAT.steel
    for (const x of [-6, -2, 2, 6])
      b.tube('#59637d', x, 4.8, -1.6, 0.09, x, 7.5, -1.7, 0.09, 8)
    b.kind = MAT.plain
    b.glow = 1
    const name = b.pos.length
    letterTube(b, 'THE FAT CAT', PINK, 2.1, 0.13, far ? 4 : 10, 0)
    letterTube(b, 'THE FAT CAT', '#ffe3f2', 2.1, 0.05, far ? 3 : 6, 0.12)
    b.rework(name, (v) => v.set(v.x, v.y + 6.5, v.z - 1.4))
    b.glow = 0
    if (far) return
    // Stools at a counter on the pavement, with people who eat.
    b.kind = MAT.gloss
    b.box('#e2304f', 0, 0.55, 2.1, 13, 1.1, 0.6)
    b.kind = MAT.chrome
    b.box('#e6edf5', 0, 1.14, 2.15, 13.4, 0.1, 0.95)
    for (let i = 0; i < 9; i++) {
      const x = -5.6 + i * 1.4
      b.kind = MAT.chrome
      b.tube('#dfe7ef', x, 0, 3.2, 0.3, x, 0.06, 3.2, 0.26, 16)
      b.tube('#dfe7ef', x, 0, 3.2, 0.06, x, 0.72, 3.2, 0.06, 8, false)
      b.kind = MAT.gloss
      const c = some(['#e2304f', TURQ], i)
      b.tube(c, x, 0.7, 3.2, 0.34, x, 0.86, 3.2, 0.34, 18)
      b.kind = MAT.plain
      if (i % 4 !== 2)
        person(b, 90 + i * 5, {
          x,
          y: 0.88,
          z: 3.2,
          turn: i % 3 ? Math.PI : 0.4,
          sits: true,
        })
      lunch(b, x, 1.19, 2.2, i)
    }
  })
  burger(stage, at)
  stage.lamp(at, PINK, 19, 2, 5)
  stage.lamp({ ...at, z: at.z - 8 }, CYAN, 14, 1.4, 4)
}

/** A plate, and what is on it. */
function lunch(b: Bag, x: number, y: number, z: number, i: number) {
  b.kind = MAT.gloss
  lathe(
    b,
    WHITE,
    x,
    y,
    z,
    [
      [0.12, 0],
      [0.24, 0.04],
      [0.22, 0.05],
      [0, 0.03],
    ],
    18,
  )
  if (i % 3 === 0)
    lathe(
      b,
      (j) => ['#e0a050', '#6fbf5a', '#7a3f22', '#e0a050', '#e0a050'][j % 5],
      x,
      y + 0.03,
      z,
      [
        [0.13, 0],
        [0.15, 0.05],
        [0.15, 0.07],
        [0.15, 0.12],
        [0.1, 0.2],
        [0, 0.22],
      ],
      16,
    )
  else if (i % 3 === 1) {
    b.kind = MAT.plain
    b.tube('#ff9ec2', x, y + 0.03, z, 0.07, x, y + 0.32, z, 0.11, 14)
    ball(b, WHITE, x, y + 0.36, z, 0.11, 0.08, 12, 7)
    ball(b, '#e2304f', x, y + 0.45, z, 0.04, 0.04, 8, 5)
  } else
    for (let k = 0; k < 7; k++)
      b.box(
        '#ffcf4a',
        x + (hash(k + i) - 0.5) * 0.2,
        y + 0.08 + k * 0.012,
        z + (hash(k * 3) - 0.5) * 0.16,
        0.03,
        0.03,
        0.2,
        { y: k },
      )
  b.kind = MAT.plain
}

/** The largest burger in California, on the south end of the roof. */
function burger(stage: Stage, at: Site) {
  const on = { ...at, x: at.x + 4.6, y: at.y + 4.9, z: at.z + 7.4 }
  stage.stand(on, (b, far) => {
    const n = far ? 12 : 40
    b.kind = MAT.gloss
    lathe(
      b,
      '#dd9a48',
      0,
      0,
      0,
      [
        [2, 0],
        [2.35, 0.2],
        [2.35, 0.7],
        [2, 0.85],
      ],
      n,
    )
    lathe(
      b,
      '#6b3820',
      0,
      0.85,
      0,
      [
        [2.3, 0],
        [2.5, 0.15],
        [2.5, 0.5],
        [2.3, 0.62],
      ],
      n,
    )
    b.kind = MAT.plain
    // Cheese hangs over in four corners; lettuce goes all round.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3
      b.box(
        '#ffc62e',
        Math.cos(a) * 1.9,
        1.42,
        Math.sin(a) * 1.9,
        1.7,
        0.1,
        1.7,
        { y: -a + Math.PI / 4 },
      )
    }
    const leaves = far ? 12 : 34
    for (let i = 0; i < leaves; i++) {
      const a = (i / leaves) * Math.PI * 2
      b.lump(
        '#6fbf4a',
        Math.cos(a) * 2.4,
        1.62 + Math.sin(i * 2.6) * 0.08,
        Math.sin(a) * 2.4,
        0.34,
        0.12,
        0.34,
        i,
        1,
      )
    }
    b.kind = MAT.gloss
    lathe(
      b,
      '#e2413a',
      0,
      1.7,
      0,
      [
        [2.1, 0],
        [2.3, 0.1],
        [2.3, 0.26],
        [2.1, 0.34],
      ],
      n,
    )
    lathe(
      b,
      '#e5a552',
      0,
      2,
      0,
      [
        [2.2, 0],
        [2.42, 0.2],
        [2.3, 0.75],
        [1.75, 1.3],
        [0.9, 1.6],
        [0, 1.68],
      ],
      n,
    )
    if (!far)
      for (let i = 0; i < 60; i++) {
        const a = i * 2.4
        const r = Math.sqrt(i / 60) * 2
        const up = 1.7 * Math.sqrt(Math.max(0, 1 - (r / 2.42) ** 2.4))
        const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
        ball(b, '#fff0c8', x, 2 + up, z, 0.09, 0.05, 7, 4)
      }
    b.kind = MAT.wood
    b.tube('#d9b27a', 0, 3.4, 0, 0.07, 0, 5.4, 0, 0.07, 8)
    // A flag, seen from both sides.
    b.kind = MAT.fabric
    const c = ink('#ee2f5b')
    const v = [
      b.vert(0, 5.3, 0, c),
      b.vert(1.5, 4.9, 0, c),
      b.vert(0, 4.5, 0, c),
    ]
    b.both(v[0], v[1], v[2])
    b.both(v[0], v[2], v[1])
    b.kind = MAT.plain
  })
}

// ------------------------------------------- Julia's shop, which one drives through

const J0 = SHOP - 2
const J1 = SHOP + 30
/** Its back wall, and the pillars between it and the street. */
const BACK = -16.9
const PILLARS = -8.7

function julia(stage: Stage) {
  const { plot } = stage
  const at = (s: number) => between(stage, s)
  const top = 5.4
  for (let s = J0; s < J1; s += 4) {
    const [p, q] = [at(s), at(s + 4)]
    const nth = (s - J0) / 4
    plot.at(s).forEach((b, far) => {
      const slab = (
        lat: number,
        y0: number,
        y1: number,
        thick: number,
        c: string,
        kind: number = MAT.plain,
      ) => {
        b.kind = kind
        beam(b, p, q, lat, lat, y0, y1, thick, c)
        b.kind = MAT.plain
      }
      slab(BACK, 0, top, 0.4, nth % 2 ? '#ff9ec2' : '#ffb7cf', MAT.stucco)
      slab(BACK + 0.24, 0, 0.9, 0.12, '#fff4dc', MAT.tile)
      // The floor above, a cornice and its neon.
      slab(-12.6, top, top + 4.4, 8.6, '#ff8fb8', MAT.stucco)
      slab(-8.2, top - 0.1, top + 0.4, 0.3, '#fff4dc')
      slab(-8.2, top + 4.1, top + 4.8, 0.6, '#fff4dc')
      slab(-17, top + 4.1, top + 4.8, 0.4, '#fff4dc')
      b.glow = 0.7
      slab(-15, top - 0.12, top - 0.02, 0.24, '#ffe9b8')
      slab(-10.4, top - 0.12, top - 0.02, 0.24, '#ffe9b8')
      b.glow = 1
      slab(-8.02, top + 0.5, top + 0.62, 0.1, PINK)
      slab(-7.86, top + 4.3, top + 4.42, 0.1, CYAN)
      b.glow = 0
      const [x, y, z] = off(p, PILLARS)
      b.place(x, y, z, p.yaw)
      // Round pillars like sticks of candy.
      b.kind = MAT.gloss
      const tone = ['#ff7a9f', '#2fc4bd', '#ffd66b'][nth % 3]
      b.tube(tone, 0, 0, 0, 0.4, 0, top, 0, 0.4, far ? 7 : 20, false)
      for (const [y0, y1, r] of [
        [0, 0.5, 0.58],
        [top - 0.7, top - 0.1, 0.66],
      ])
        b.tube('#fff4dc', 0, y0, 0, r, 0, y1, 0, r, far ? 7 : 20)
      b.kind = MAT.plain
      const rags = some([CORAL, TURQ, BUTTER, '#8a6fd0'], s)
      if (far) b.box(rags, 0, 1.3, -2, 0.6, 1.4, 3)
      else {
        rack(b, 3, s, { z: -2, turn: Math.PI / 2 })
      }
      const [wx, wy, wz] = off(p, BACK + 0.95)
      b.place(wx, wy, wz, p.yaw)
      if (far) b.box(rags, 0, 1.2, -2, 0.5, 1.4, 3)
      else if (nth % 2)
        // Dummies look at whoever drives by.
        for (const k of [-0.9, 0.9]) {
          const kind = Math.floor(hash(s + k * 3) * 6)
          clone(
            b,
            `shop dummy ${kind}`,
            1.2,
            (bag) => dummy(bag, kind * 5 + 2, 0, 0, 0, 1.15),
            { z: -2 + k, turn: Math.PI / 2 },
          )
        }
      else {
        rack(b, 3.2, s + 9, { z: -2, turn: Math.PI / 2 })
      }
      // Windows upstairs, over the street.
      const [ux, uy, uz] = off(p, -8.28)
      b.place(ux, uy + top + 2.4, uz, p.yaw + Math.PI / 2)
      if (!far && nth % 2 === 0 && nth) window(b, 2, 0, 1.5, 2, '#fff4dc', s)
      b.home()
    })
    if (nth % 2 === 0) {
      const [x, , z] = off(p, -12.6)
      stage.lamp({ x, y: p.y, z }, '#ffb8d8', 9, 1.2, 4.4)
    }
  }
  // A wide mouth in neon at either end.
  for (const [s, back] of [
    [J0, 0],
    [J1, 1],
  ] as const) {
    const p = at(s)
    const [x, y, z] = off(p, -12.8)
    plot.at(p.s + (back ? -1 : 0)).forEach((b, far) => {
      b.place(x, y, z, p.yaw + (back ? Math.PI : 0))
      b.kind = MAT.stucco
      b.box('#ff8fb8', 0, top + 2.2, -0.02, 8.7, 4.4, 0.3)
      b.kind = MAT.plain
      b.glow = 1
      for (const [k, c] of [PINK, '#ffd23c', CYAN].entries()) {
        const [w, h] = [3.95 - k * 0.24, 5.2 - k * 0.24]
        const r = 1.6
        const path: P3[] = [
          [-w, 0.2, 0.3],
          ...arcOf(-w + r, h - r, r, 180, 90),
          ...arcOf(w - r, h - r, r, 90, 0),
          [w, 0.2, 0.3],
        ]
        pipe(b, c, path, 0.07, far ? 4 : 8)
      }
      if (!back) {
        const high = 1.5
        const from = b.pos.length
        letterTube(b, "JULIA'S", '#ff4fa0', high, 0.12, far ? 4 : 10, 0)
        letterTube(b, "JULIA'S", '#ffe3f2', high, 0.045, far ? 3 : 6, 0.1)
        b.rework(from, (v) => v.set(v.x, v.y + top + 3, v.z + 0.4))
        const next = b.pos.length
        const small = 7.4 / widthOf('SECOND CHANCES')
        letterTube(b, 'SECOND CHANCES', '#ffd23c', small, 0.06, far ? 3 : 8, 0)
        b.rework(next, (v) => v.set(v.x, v.y + top + 1.35, v.z + 0.4))
      }
      b.glow = 0
      b.home()
    })
  }
  const p = at(SHOP + 20)
  const [sx, sy, sz] = off(p, -8.08)
  stage.signs.add(
    'DRIVE-THROUGH DRESSING ROOM',
    { back: '#fff4dc', edge: '#ff7a63', ink: '#5c1546' },
    sx,
    sy + top + 3.4,
    sz,
    p.yaw - Math.PI / 2,
    11,
    1,
    false,
  )
  const [mx, my, mz] = off(at(SHOP + 14), -6.4)
  stage.lamp({ x: mx, y: my, z: mz }, '#ff7ac0', 15, 1.6, 7)
  hatBox(stage)
}

const arcOf = (x: number, y: number, r: number, a0: number, a1: number): P3[] =>
  Array.from({ length: 9 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / 8) * Math.PI) / 180
    return [x + Math.cos(a) * r, y + Math.sin(a) * r, 0.3] as const
  })

/** The hat box on Julia's roof. Whoever sleeps in it belongs to the cast. */
function hatBox(stage: Stage) {
  const { x, y, n, size, face } = ROOF
  const r = size * 1.02
  const at = spot(stage, x, n, { y: y - 0.3, face, s: stationOf(n) })
  stage.stand(at, (b, far) => {
    b.kind = MAT.cardboard
    const from = b.pos.length
    const sides = far ? 14 : 48
    lathe(
      b,
      (_j, k) => (k % 2 ? '#fff4dc' : '#ff7ab0'),
      0,
      0,
      0,
      [
        [r, 0],
        [r, 2.1],
      ],
      sides,
    )
    b.kind = MAT.gloss
    lathe(
      b,
      '#ffd23c',
      0,
      1.9,
      0,
      [
        [r - 0.2, 0],
        [r + 0.14, 0],
        [r + 0.14, 0.24],
        [r - 0.2, 0.24],
      ],
      sides,
    )
    // It is longer than wide, and so is she.
    b.rework(from, (v) => v.set(v.x, v.y, v.z * 1.34))
    b.kind = MAT.plain
  })
  const yaw = ((face + 180) * Math.PI) / 180
  const out = r * 1.34 + 0.16
  stage.signs.add(
    'IT FITS.',
    { back: '#fff4dc', edge: '#ff4f86', ink: '#5c1546' },
    at.x - Math.sin(yaw) * out,
    y + 0.8,
    at.z + Math.cos(yaw) * out,
    yaw,
    4.4,
    1.3,
    false,
  )
}

/** Clothes on hangers along x. */
const rack = (b: Bag, long: number, seed: number, at: Stamp = {}) => {
  const kind = Math.floor(hash(seed * 1.7) * 6)
  clone(
    b,
    `rack ${long} ${kind}`,
    long * 0.7,
    (bag) => rail(bag, long, kind * 7),
    at,
  )
}

function rail(b: Bag, long: number, seed: number) {
  const steel = '#dfe7ef'
  b.kind = MAT.chrome
  for (const x of [-long / 2, long / 2]) {
    b.tube(steel, x, 0, 0, 0.035, x, 1.95, 0, 0.035, 8, false)
    b.tube(steel, x, 0.04, -0.3, 0.03, x, 0.04, 0.3, 0.03, 6)
  }
  b.tube(steel, -long / 2, 1.95, 0, 0.03, long / 2, 1.95, 0, 0.03, 8, false)
  const n = Math.floor(long / 0.24)
  const tones = [
    CORAL,
    TURQ,
    BUTTER,
    '#ff9ec2',
    '#8a6fd0',
    '#6fbf73',
    '#f6ead0',
    '#4f7fd0',
    '#2b2f4a',
  ]
  b.kind = MAT.fabric
  for (let i = 0; i < n; i++) {
    const x = -long / 2 + ((i + 0.5) * long) / n
    const tall = 0.75 + hash(seed + i * 1.9) * 0.65
    b.sway = 0.05
    b.phase = hash(i)
    // Shoulders, then cloth that falls straight.
    const from = b.pos.length
    plate(
      b,
      some(tones, seed * 3 + i),
      [
        [-0.13, 0],
        [-0.36, -0.16],
        [-0.3, -tall],
        [0.3, -tall],
        [0.36, -0.16],
        [0.13, 0],
      ],
      -0.05,
      0.05,
    )
    b.rework(from, (v) => v.set(x + v.z, 1.88 + v.y, v.x))
    if (i % 3 === 0)
      b.box(some(tones, i + 40), x, 1.88 - tall * 0.6, 0, 0.13, 0.12, 0.6)
    b.sway = b.phase = 0
  }
  b.kind = MAT.plain
}

// -------------------------------------------------------------- on the pavement

/** Lamps with three globes from the days of the picture palaces. */
export function globes(b: Bag, far: boolean) {
  const c = '#1f7f86'
  b.kind = MAT.metal
  lathe(
    b,
    c,
    0,
    0,
    0,
    [
      [0.42, 0],
      [0.36, 0.3],
      [0.22, 0.42],
      [0.16, 0.8],
      [0.11, 1.1],
      [0.08, 4.7],
    ],
    far ? 6 : 16,
  )
  if (!far)
    pipe(
      b,
      c,
      [
        [-0.9, 4.52, 0],
        [-0.78, 4.86, 0],
        [-0.4, 4.9, 0],
        [0, 4.5, 0],
        [0.4, 4.9, 0],
        [0.78, 4.86, 0],
        [0.9, 4.52, 0],
      ],
      0.05,
      8,
    )
  b.kind = MAT.plain
  b.glow = 1
  for (const x of [-0.9, 0, 0.9])
    ball(
      b,
      '#ffe3a0',
      x,
      x ? 4.22 : 5.05,
      0,
      0.32,
      0.32,
      far ? 6 : 16,
      far ? 4 : 10,
    )
  b.glow = 0
}

function* pavement(stage: Stage) {
  // Down both sides, but not where one drives into Julia's.
  for (let n = -92, i = 0; n < 74; n += 9.2, i++)
    for (const side of [-1, 1]) {
      const s = stationOf(n)
      if (side < 0 && n < -34) continue
      const p = stage.sample(s)
      const x = side * (reach(p, side) + 1.1)
      const at = spot(stage, x, n + side * 1.6, { y: KERB, face: 0, s })
      if ((i + (side > 0 ? 1 : 0)) % 2) {
        stage.stand(at, globes)
        stage.lamp(at, '#ffc877', 13, 1, 4.8)
      } else {
        const tall = 9.5 + hash(i) * 4
        stage.stand({ ...at, x: at.x + side * 0.7 }, (b, far) => {
          b.crisp = true
          palm(b, far, tall, i * 2 + side + 3, 1, true)
          b.crisp = false
        })
        stage.land.cast(at.x, at.z, 2.4, 6, 0.3)
      }
    }
  yield 'palms'
  for (const [i, n] of [-60, -34, 13, 24, 50, 68].entries()) {
    const s = stationOf(n)
    const p = stage.sample(s)
    const l = off(p, n < -34 ? -8 : -FRONT + 0.1, 8.6)
    const r = off(p, FRONT - 0.1, 8.6)
    const colors = [['#ffd36b', '#ff6fae'], ['#ffd36b'], ['#48ecf5', '#ffd36b']]
    const [near, far] = stage.plot.at(s)
    stringLights(near, l, r, {
      sag: 1.2,
      n: 26,
      colors: colors[i % 3],
      size: 0.2,
    })
    stringLights(far, l, r, { sag: 1.2, n: 7, colors: ['#ffd36b'], size: 0.3 })
    stage.lamp({ x: p.x, y: p.y, z: p.z }, '#ffcf87', 13, 0.7, 7)
  }
  yield 'strings'
  // Everybody is out today.
  for (let i = 0; i < 120; i++) {
    const side = i % 2 ? 1 : -1
    const n = -90 + ((i * 47.3) % 164)
    if (side < 0 && n < -36) continue
    const s = stationOf(n)
    const p = stage.sample(s)
    const x = side * (reach(p, side) + 1.9 + hash(i * 3) * 3)
    const face = (side < 0 ? 90 : 270) + (hash(i * 7) - 0.5) * 120
    const at = spot(stage, x, n, { y: KERB, face, s })
    stage.close(at, (b) => person(b, i * 7.7 + n))
  }
  yield 'people'
  // Boards outside the surf shop, racks of clothes, and benches.
  stage.close(lot(stage, -28.6, -1, FRONT - 0.7), (b) => {
    const tones = [CORAL, BUTTER, TURQ, WHITE]
    for (let i = 0; i < 4; i++)
      board(b, i * 0.95 - 1.5, 0, 0, 2.6, tones[i], tones[(i + 1) % 4])
  })
  for (const [n, side] of [
    [-38, 1],
    [-44.5, 1],
    [44, -1],
  ])
    stage.close(lot(stage, n, side, FRONT - 1.7), (b) => rack(b, 2.4, n))
  for (const [n, side] of [
    [-76, 1],
    [-62, 1],
    [-2, -1],
    [12, -1],
    [34, 1],
    [48, 1],
    [54, -1],
  ])
    stage.close(lot(stage, n, side, FRONT - 0.9), (b) => {
      bench(b, some([CORAL, TURQ, BUTTER], n))
      if (n % 4) person(b, n * 3.1, { x: 0.4, y: 0.5, z: 0.1, sits: true })
    })
  yield 'benches'
  // Lowriders stand on plinths of light, where the cast makes them dance.
  for (const [x, n] of SHOWS)
    stage.stand(
      spot(stage, x, n, { y: KERB, face: 0, s: stationOf(n) }),
      (b, far) => {
        b.kind = MAT.gloss
        b.box('#20204a', 0, 0.03, 0, 2.6, 0.12, 5.4)
        b.kind = MAT.plain
        b.glow = 1
        for (const s of [-1, 1]) {
          b.box(PINK, s * 1.36, 0.06, 0, 0.08, 0.1, 5.4)
          if (!far) b.box(CYAN, 0, 0.06, s * 2.74, 2.7, 0.1, 0.08)
        }
        b.glow = 0
      },
    )
  // More of them wait at the ends of the row.
  for (const [x, n, face, tone] of [
    [13.4, 66, 0, 0],
    [13.4, 71.6, 0, 1],
    [-13.4, 69, 180, 2],
    [14, -96, 330, 1],
  ]) {
    const at = spot(stage, x, n, { y: KERB, face, s: stationOf(n) })
    stage.stand(at, (b, far) =>
      clone(
        b,
        `lowrider ${tone}`,
        3,
        (bag, level) =>
          pour(bag, () => lowrider(...CARS[tone]), level > 0, {
            turn: Math.PI,
          }),
        {},
        [16, 60, 160, Infinity],
      ),
    )
    yield 'cars'
  }
}

export const bench = (b: Bag, c: string) =>
  clone(b, `bench ${c}`, 1.2, (bag) => seat(bag, c))

function seat(b: Bag, c: string) {
  b.kind = MAT.wood
  for (let i = 0; i < 4; i++)
    b.box(c, 0, 0.5, -0.16 + i * 0.15, 1.9, 0.05, 0.12)
  for (let i = 0; i < 3; i++)
    b.box(c, 0, 0.68 + i * 0.17, -0.3 - i * 0.03, 1.9, 0.13, 0.05)
  b.kind = MAT.metal
  for (const x of [-0.8, 0.8]) {
    pipe(
      b,
      '#2b3145',
      [
        [x, 0, 0.3],
        [x, 0.44, 0.34],
        [x, 0.46, -0.22],
        [x, 1.1, -0.42],
      ],
      0.035,
      8,
    )
    pipe(
      b,
      '#2b3145',
      [
        [x, 0, -0.36],
        [x, 0.46, -0.22],
      ],
      0.035,
      8,
    )
  }
  b.kind = MAT.plain
}

// ------------------------------------------------------------------------ jokes

function jokes(stage: Stage) {
  const wood = { back: '#7a4630', edge: '#ffd66b', ink: '#fff4dc' }
  const card = { back: '#fff4dc', edge: '#ee2f5b', ink: '#20182e' }
  // Boards that fold, on the pavement.
  const boards: [string, typeof wood, number, number, number][] = [
    ['LOST: ONE SOCK', card, -13.1, -14.6, 190],
    ['FOUND: ONE SOCK', card, -13.1, 0.6, 190],
    ['WE BUY OLD HATS', wood, 13, -88, 170],
    ['BOARDS. NEVER BORED.', wood, -12.9, -32, 195],
    ['HOT CROSS TURNS', wood, 12.9, -50, 170],
    ['BROKEN RECORDS FIXED FIXED', wood, 12.7, 47, 170],
  ]
  for (const [text, look, x, n, face] of boards) {
    const at = spot(stage, x, n, { y: KERB, face, s: stationOf(n) })
    stage.close(at, (b) => {
      b.kind = MAT.wood
      for (const s of [-0.95, 0.95])
        for (const z of [0.3, -0.5])
          b.tube(look.edge, s, 0, z, 0.05, s, 1.7, -0.05, 0.05, 6)
      b.kind = MAT.plain
    })
    const yaw = ((face + 180) * Math.PI) / 180
    stage.signs.add(text, look, x, KERB + 1.1, -n, yaw, 2, 0.9, true)
  }
  // The election, over the roofs.
  const yaw = (68 * Math.PI) / 180
  stage.signs.picture('mayor', 2, mayor, 25.4, KERB + 16.6, -31, yaw, 16, 8, {
    back: true,
    lit: true,
  })
}

function mayor(c: CanvasRenderingContext2D, w: number, h: number) {
  const wash = c.createLinearGradient(0, 0, 0, h)
  wash.addColorStop(0, '#1d9fb0')
  wash.addColorStop(1, '#7fe0cf')
  c.fillStyle = wash
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffffff33'
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    c.beginPath()
    c.moveTo(w * 0.25, h * 0.6)
    c.arc(w * 0.25, h * 0.6, w, a, a + 0.22)
    c.fill()
  }
  tabby(c, w * 0.25, h * 0.56, h * 0.4, {})
  const say = (text: string, y: number, size: number, tone: string) => {
    c.fillStyle = tone
    c.textAlign = 'center'
    c.font = `900 ${size}px "Barlow Condensed", Impact, sans-serif`
    c.fillText(text, w * 0.72, y, w * 0.5)
  }
  say('JOJO', h * 0.36, h * 0.36, '#ffffff')
  say('FOR MAYOR', h * 0.6, h * 0.2, '#fff27a')
  c.fillStyle = '#e2304f'
  c.fillRect(w * 0.48, h * 0.68, w * 0.48, h * 0.24)
  say('LONGER NAPS', h * 0.87, h * 0.19, '#ffffff')
}

// ------------------------------------------------------------ behind the street

/** East, north, width, height, bearing, colour, and whether it is of brick. */
const TALL: [number, number, number, number, number, string, boolean][] = [
  [33, -78, 15, 17, 270, '#f0c8a8', false],
  [35, -58, 14, 21, 270, '#b5573f', true],
  [34, -38, 15, 15, 270, '#bcd8c8', false],
  [38, 8, 16, 19, 270, '#c9675a', true],
  [35, 52, 15, 16, 270, '#cfe0ea', false],
  [-34, -30, 15, 15, 90, '#b5573f', true],
  [-35, -8, 15, 20, 90, '#f3d9a6', false],
  [-34, 14, 14, 16, 90, '#d6c6e6', false],
  [-35, 38, 15, 21, 90, '#c9675a', true],
  [-34, 60, 14, 14, 90, '#f0c8a8', false],
]

/** Taller houses that look over the roofs of the shops. */
function* uptown(stage: Stage) {
  for (const [i, [x, n, w, h, face, tone, brick]] of TALL.entries()) {
    const at = spot(stage, x, n, { face, s: stationOf(n) })
    stage.stand({ ...at, y: at.y - 0.4 }, (b, far) =>
      house(b, far, w, h, tone, brick, i),
    )
    stage.land.cast(at.x, at.z, w * 0.55, 5, 0.3)
    yield 'uptown'
  }
}

export function house(
  b: Bag,
  far: boolean,
  w: number,
  h: number,
  tone: string,
  brick: boolean,
  seed: number,
) {
  const d = 12
  const trim = brick ? CREAM : '#8d6a5a'
  const floors = Math.floor((h - 2) / 3.2)
  b.kind = brick ? MAT.brick : MAT.stucco
  b.box(tone, 0, h / 2, -d / 2, w, h, d)
  b.kind = MAT.plain
  b.box(trim, 0, h + 0.1, -d / 2, w + 0.9, 0.34, d + 0.9)
  b.box(trim, 0, h - 0.4, -d / 2, w + 0.5, 0.5, d + 0.5)
  // Its front, and both sides with plainer windows.
  for (const [turn, wide] of [
    [0, w],
    [1, d],
    [-1, d],
  ]) {
    const from = b.pos.length
    const many = Math.floor(wide / 2.7)
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < many; k++) {
        const x = -wide / 2 + ((k + 0.5) * wide) / many
        const y = 2.6 + f * 3.2
        if (!far && !turn) {
          const g = b.pos.length
          window(b, x, y, 1.3, 1.8, trim, seed * 31 + f * 7 + k)
          b.rework(g, (v) => v.set(v.x, v.y, v.z + 0.24))
          continue
        }
        b.kind = MAT.glass
        b.phase = hash(seed * 9 + f * 3 + k + turn)
        panel(b, '#ffcf80', x - 0.62, y - 0.9, x + 0.62, y + 0.9, 0.04)
        b.phase = 0
        b.kind = MAT.plain
        if (!far) b.box(trim, x, y - 1, 0.08, 1.6, 0.14, 0.24)
      }
    if (turn)
      b.rework(from, (v) =>
        v.set(turn * (w / 2 + v.z), v.y, -turn * v.x - d / 2),
      )
  }
  if (!far) escape(b, h, w)
  tank(b, far, seed % 2 ? 2.6 : -2.6, h, -5)
}

/** Stairs of iron down the front. */
function escape(b: Bag, h: number, w: number) {
  const c = '#3a3f55'
  const x = w * 0.3
  const rod = (p: P3, q: P3) => b.tube(c, ...p, 0.03, ...q, 0.03, 5, false)
  b.kind = MAT.metal
  for (let y = 4.2, i = 0; y < h - 2; y += 3.2, i++) {
    b.box(c, x, y, 0.75, 3.2, 0.07, 1.1)
    for (const s of [-1.6, 0, 1.6]) rod([x + s, y, 1.28], [x + s, y + 1, 1.28])
    rod([x - 1.6, y + 1, 1.28], [x + 1.6, y + 1, 1.28])
    const k = i % 2 ? 1.2 : -1.2
    if (y + 3.2 < h - 2)
      for (const z of [0.55, 1.05]) rod([x - k, y, z], [x + k, y + 3.2, z])
  }
  b.kind = MAT.plain
}

function tank(b: Bag, far: boolean, x: number, y: number, z: number) {
  const n = far ? 8 : 24
  b.kind = MAT.steel
  for (const s of [-1, 1])
    for (const k of [-1, 1])
      b.tube(
        '#7f8c99',
        x + s,
        y,
        z + k,
        0.09,
        x + s * 0.9,
        y + 2.4,
        z + k * 0.9,
        0.09,
        6,
        false,
      )
  b.kind = MAT.wood
  b.tube('#c08a58', x, y + 2.4, z, 1.6, x, y + 5, z, 1.5, n)
  b.kind = MAT.metal
  for (const h of [2.8, 3.7, 4.6])
    b.tube('#59637d', x, y + h, z, 1.62, x, y + h + 0.08, z, 1.62, n)
  b.cone(CORAL, x, y + 5, z, 1.75, 1.1, n)
  b.kind = MAT.plain
}

/** The road between two samples. */
export function between({ track }: Stage, s: number): GpSample {
  const n = track.samples.length
  const i = Math.floor(s / 2) % n
  const a = track.samples[i]
  const b = track.samples[(i + 1) % n]
  const u = s / 2 - Math.floor(s / 2)
  const out = { ...a }
  for (const k of ['x', 'y', 'z', 'nx', 'ny', 'nz', 'leftW', 'rightW'] as const)
    out[k] = a[k] + (b[k] - a[k]) * u
  return out
}
