import type { GpSample } from '../../../../gp/types'
import { beam } from '../../course'
import { fan } from '../../kit'
import { reach } from '../../land'
import { type Bag, hash, ink } from '../../mesh'
import type { SignLook } from '../../signs'
import type { Stage } from '../../stage'
import { car, palm, stringLights } from '../../town'
import {
  bar,
  BUTTER,
  CHROME,
  CORAL,
  CREAM,
  CYAN,
  lookNeon,
  MAT,
  NAVY,
  off,
  PINK,
  some,
  spot,
  TURQ,
  WHITE,
  love,
} from './kit'
import {
  BAND,
  board,
  diner,
  dummy,
  globes,
  mug,
  neon,
  rack,
  roe,
  type Shop,
  shop,
  theatre,
} from './shops'

/** Metres from the middle of the road to the fronts of the shops. */
const FRONT = 15.4

type Entry = {
  s: number
  side: 1 | -1
  name: string
  look: SignLook
  shop: Shop
  roof?: (b: Bag, far: boolean) => void
}

const PASTEL = {
  mint: '#bfe8d9',
  peach: '#ffd3b8',
  rose: '#ffc2c7',
  lemon: '#ffe9ae',
  sky: '#bfe3f0',
  lilac: '#d9ccf0',
}

export const SHOPS: Entry[] = [
  {
    s: 8,
    side: -1,
    name: 'SUNSET SURF',
    look: lookNeon('#0f4f5c', '#ffd66b', '#48ecf5'),
    shop: {
      w: 12,
      h: 7,
      wall: PASTEL.sky,
      trim: CORAL,
      tile: '#1d8f9b',
      top: 'curve',
      awning: [CORAL, WHITE],
      neon: CYAN,
      goods: [CORAL, BUTTER, TURQ, '#ffffff'],
    },
  },
  {
    s: 23,
    side: -1,
    name: 'SUDS AND DUDS',
    look: lookNeon('#3a2560', '#48ecf5', '#ffffff'),
    shop: {
      w: 13,
      h: 8.6,
      wall: PASTEL.lilac,
      trim: WHITE,
      tile: '#7a5fc0',
      top: 'step',
      neon: '#b26bff',
      door: 0,
      goods: ['#ffffff', '#bfe3f0', '#ff9ec2'],
      flats: true,
    },
  },
  {
    s: 78,
    side: -1,
    name: 'POPPY FLOWERS',
    look: lookNeon('#7a2030', '#ffd66b', '#fff4dc'),
    shop: {
      w: 12,
      h: 7,
      wall: PASTEL.lemon,
      trim: '#ff7a63',
      tile: '#4f9a5c',
      top: 'gable',
      awning: ['#4fae6a', WHITE],
      neon: '#ff5f7a',
      goods: ['#ff5f6d', '#ff9ec2', '#ffb347', '#6fbf73'],
    },
  },
  {
    s: 6,
    side: 1,
    name: 'FOURTH ST COFFEE',
    look: lookNeon('#4a2a1e', '#ffd66b', '#ffe6b0'),
    shop: {
      w: 11,
      h: 6.6,
      wall: PASTEL.peach,
      trim: '#7a4630',
      tile: '#b0563c',
      top: 'flat',
      awning: ['#7a4630', CREAM],
      neon: '#ffb03a',
      goods: ['#7a4630', CREAM, '#c98d52'],
    },
    roof: (b, far) => {
      const from = b.pos.length
      mug(b, far)
      b.rework(from, (v) =>
        v.set(v.x * 1.25, 6.9 + v.y * 1.25, -4 + v.z * 1.25),
      )
    },
  },
  {
    s: 53,
    side: 1,
    name: 'LOOP RECORDS',
    look: lookNeon('#241f4a', '#ff4fa0', '#ffd66b'),
    shop: {
      w: 11,
      h: 7.4,
      wall: PASTEL.mint,
      trim: '#352b5c',
      tile: '#ff7a63',
      top: 'flat',
      neon: PINK,
      door: -1,
      goods: ['#ff4fa0', '#48ecf5', BUTTER, '#352b5c', '#ffffff'],
    },
  },
  {
    s: 66,
    side: 1,
    name: 'RETRO ROE',
    look: lookNeon('#1d2f55', '#ffd66b', '#ffffff'),
    shop: {
      w: 12,
      h: 6.4,
      wall: PASTEL.rose,
      trim: NAVY,
      tile: '#2b3d6b',
      top: 'flat',
      awning: [NAVY, BUTTER],
      neon: '#5b8cff',
      goods: ['#1d2136', BUTTER, '#8fa3b8'],
    },
    roof: (b, far) => {
      const from = b.pos.length
      roe(b, far)
      b.rework(from, (v) =>
        v.set(v.x * 1.15, 6.7 + v.y * 1.15, -3.6 + v.z * 1.15),
      )
    },
  },
]

export const DINER = { s: 21, side: 1 }
export const THEATRE = { s: 38, side: 1 }

/** A place on the pavement line, its front turned to the street. */
export const front = (stage: Stage, s: number, side: number, out = FRONT) => {
  const at = stage.site(s, side * out)
  return { ...at, y: at.p.y + 0.12 }
}

export function* row(stage: Stage) {
  for (const e of SHOPS) {
    const at = front(stage, e.s, e.side)
    stage.stand(at, (b, far) => {
      shop(b, far, e.shop)
      e.roof?.(b, far)
    })
    stage.letter(at, e.name, BAND, 0.28, e.shop.w * 0.84, 1.36, e.look)
    stage.land.cast(at.x, at.z, e.shop.w * 0.6, 3, 0.3)
    stage.lamp(at, e.shop.neon, 13, 1.7, 5)
    yield 'shops'
  }
  const eat = front(stage, DINER.s, 1)
  stage.stand(eat, diner)
  stage.letter(
    { ...eat },
    'THE FAT BUNNY',
    6.1,
    -0.2,
    8.4,
    1.9,
    lookNeon('#5c1230', '#48ecf5', '#ffd66b'),
    -2.2,
  )
  stage.lamp(eat, PINK, 14, 2, 4)
  yield 'diner'
  const art = front(stage, THEATRE.s, 1)
  stage.stand(art, theatre)
  stage.lamp(art, '#ffd27a', 12, 1.6, 4)
  stage.lamp(art, CYAN, 17, 1.4, 11)
  yield 'theatre'
  julia(stage)
  yield 'second chances'
  yield* street(stage)
  behind(stage)
}

const J0 = 38
const J1 = 66
const WALL = -16.8

/** Where Jojo sits in it. */
export const FITTING = { s: 45, lat: -12.1, up: 7.4 }

/** Julia's shop: the left lane runs straight through it. */
function julia(stage: Stage) {
  const { plot } = stage
  const at = (s: number) => between(stage, s)
  for (let s = J0; s < J1; s += 4) {
    const [p, q] = [at(s), at(s + 4)]
    plot.at(s).forEach((b, far) => {
      const wall = (
        lat: number,
        y0: number,
        y1: number,
        thick: number,
        color: string,
        kind: number = MAT.plain,
      ) => {
        b.kind = kind
        beam(b, p, q, lat, lat, y0, y1, thick, color)
        b.kind = MAT.plain
      }
      // Back wall in stripes, a floor above, and a roof garden's edge.
      wall(WALL, 0, 5.2, 0.5, (s / 4) % 2 ? '#ff9ec2' : '#ffb7cf', MAT.stucco)
      wall(WALL + 0.3, 0, 0.9, 0.14, '#fff4dc', MAT.tile)
      wall(-12.1, 5.2, 9.6, 9.6, '#ff8fb8', MAT.stucco)
      wall(-7.24, 5.1, 5.7, 0.36, '#fff4dc')
      wall(-7.24, 9.4, 10, 0.5, '#fff4dc')
      wall(-16.96, 9.4, 10, 0.5, '#fff4dc')
      // Ceiling lights.
      b.glow = 0.6
      wall(-14.4, 5.05, 5.18, 0.3, '#ffe9b8')
      wall(-10.6, 5.05, 5.18, 0.3, '#ffe9b8')
      b.glow = 0
      const [x, y, z] = off(p, -8.5)
      b.place(x, y, z, p.yaw)
      b.kind = MAT.gloss
      const tone = some(['#ff7a9f', '#2fc4bd', '#ffd66b'], s / 4)
      b.box(tone, 0, 2.6, 0, 1.1, 5.2, 0.6)
      b.box('#fff4dc', 0, 0.5, 0, 1.5, 1, 0.8)
      b.box('#fff4dc', 0, 4.8, 0, 1.6, 0.7, 0.8)
      if (!far) {
        b.box('#fff4dc', 0.56, 2.7, 0, 0.06, 2.6, 0.2)
        b.glow = 0.7
        b.box('#ff4fa0', 0.62, 4.8, 0, 0.1, 0.3, 0.5)
        b.glow = 0
      }
      b.kind = MAT.plain
      if (!far) {
        // Racks fill the space between the pillars.
        const from = b.pos.length
        rack(b, false, 3, s)
        b.rework(from, (v) => v.set(v.z, v.y, v.x - 2))
      } else
        b.box(
          some([CORAL, TURQ, BUTTER, '#8a6fd0'], s),
          0,
          1.3,
          -2,
          0.7,
          1.4,
          3,
        )
      b.home()
      const [wx, wy, wz] = off(p, WALL + 0.9)
      b.place(wx, wy, wz, p.yaw)
      const from = b.pos.length
      if ((s / 4) % 3 === 1 && !far) dummy(b, s)
      else rack(b, far === 1, 3.2, s + 9)
      b.rework(from, (v) => v.set(v.z, v.y + 0.02, v.x - 2))
      b.home()
    })
    if ((s - J0) % 8 === 0) {
      const [x, , z] = off(p, -12)
      stage.lamp({ x, y: p.y, z }, '#ffb8d8', 8, 1.1, 4.4)
    }
  }
  // Both ends: a wide mouth framed in neon.
  for (const [s, back] of [
    [J0, 0],
    [J1, 1],
  ] as const) {
    const p = at(s)
    const [x, y, z] = off(p, -12.1)
    plot.both(p.s + (back ? -1 : 0), (b) => {
      b.place(x, y, z, p.yaw + (back ? Math.PI : 0))
      b.kind = MAT.gloss
      for (const k of [-4.4, 4.4]) b.box('#fff4dc', k, 2.6, 0.1, 0.8, 5.2, 0.9)
      b.box('#fff4dc', 0, 5.3, 0.1, 9.6, 0.5, 0.9)
      b.kind = MAT.plain
      neon(
        b,
        PINK,
        [
          [-4, 0.3, 0.62],
          [-4, 5, 0.62],
          [4, 5, 0.62],
          [4, 0.3, 0.62],
        ],
        0.1,
      )
      b.home()
    })
  }
  const pink = lookNeon('#5c1546', '#ffd66b', '#ff9ed6')
  const sign = (s: number, text: string, up: number, w: number, h: number) => {
    const p = at(s)
    const [x, y, z] = off(p, -6.96)
    stage.signs.add(text, pink, x, y + up, z, p.yaw - Math.PI / 2, w, h, false)
  }
  sign(46, "JULIA'S", 7.7, 11, 3)
  sign(58, 'SECOND CHANCES', 7.7, 12, 3)
  const p = at(J0)
  const [x, y, z] = off(p, -12.1)
  const face = (
    text: string,
    look: SignLook,
    up: number,
    w: number,
    h: number,
  ) =>
    stage.signs.add(
      text,
      look,
      x - Math.sin(p.yaw) * 0.7,
      y + up,
      z + Math.cos(p.yaw) * 0.7,
      p.yaw,
      w,
      h,
      false,
    )
  face("JULIA'S SECOND CHANCES", pink, 8.4, 9.8, 2.5)
  face(
    'CLOTHES AND OTHERWISE',
    { back: '#fff4dc', edge: '#ff7a63', ink: '#5c1546' },
    6.4,
    8.8,
    1.3,
  )
  // Jojo tried on the shop. The roof tiles lie where his ears came through.
  const seat = off(at(FITTING.s), FITTING.lat)
  plot.at(J0).forEach((b, far) => {
    b.place(seat[0], seat[1] + 10, seat[2], p.yaw)
    for (let i = 0; i < (far ? 7 : 15); i++) {
      const a = (i / (far ? 7 : 15)) * Math.PI * 2
      const r = 4.5 + hash(i) * 0.3
      b.box(
        some(['#ff8fb8', '#fff4dc', '#e8749f'], i),
        Math.cos(a) * r,
        0.3 + hash(i * 3) * 0.4,
        Math.sin(a) * r,
        1.7,
        1.3,
        0.24,
        { y: -a + Math.PI / 2, x: 0.5 - hash(i * 7) * 0.9 },
      )
    }
    // The sign that hangs round his neck, on two cords.
    b.box('#fff4dc', 0, 1.5, 4.75, 6.6, 2.1, 0.2)
    b.home()
  })
  const card = at(FITTING.s)
  stage.signs.add(
    'IT FITS.',
    { back: '#fff4dc', edge: '#ff4f86', ink: '#5c1546' },
    seat[0] - Math.sin(card.yaw) * 4.95,
    seat[1] + 11.5,
    seat[2] + Math.cos(card.yaw) * 4.95,
    card.yaw,
    6.4,
    1.9,
    false,
  )
  stage.lamp({ x, y, z }, PINK, 13, 2, 6)
  const m = at(52)
  const [mx, my, mz] = off(m, -6)
  stage.lamp({ x: mx, y: my, z: mz }, '#ff7ac0', 14, 1.6, 7)
}

/** Palms, lamps, strings of bulbs, parked cars and people. */
function* street(stage: Stage) {
  const lamps: [number, number][] = [
    [-14, -1],
    [2, 1],
    [14, -1],
    [29.5, 1],
    [34, -1],
    [46.5, 1],
    [59.5, 1],
    [72, -1],
    [90, -1],
  ]
  for (const [s, side] of lamps) {
    const p = stage.sample(s)
    const at = front(stage, s, side, reach(p, side) + 1)
    stage.stand(at, (b, far) => globes(b, far), 1, 0)
    stage.lamp(at, '#ffc877', 13, 1, 4.8)
  }
  const palms: [number, number][] = [
    [-6, -1],
    [-4, 1],
    [15.6, -1],
    [13.4, 1],
    [31, -1],
    [72.5, 1],
    [70.5, -1],
    [86, -1],
  ]
  for (const [i, [s, side]] of palms.entries()) {
    const p = stage.sample(s)
    const at = front(stage, s, side, reach(p, side) + 2.4)
    stage.stand(at, (b, far) => palm(b, far, 10 + hash(i) * 4, i + 3, 1, false))
    stage.land.cast(at.x, at.z, 2.4, 6, 0.3)
  }
  yield 'palms'
  // Strings of bulbs from side to side, high over the street.
  for (const [i, s] of [12, 30, 70].entries()) {
    const p = stage.sample(s)
    const l = off(p, -(FRONT + 0.2), 8)
    const r = off(p, FRONT + 0.2, 8)
    const [near, far] = stage.plot.at(s)
    stringLights(near, l, r, {
      sag: 1.1,
      n: 22,
      colors: [['#ffd36b', '#ff6fae'], ['#ffd36b'], ['#48ecf5', '#ffd36b']][i],
      size: 0.26,
    })
    stringLights(far, l, r, { sag: 1.1, n: 6, colors: ['#ffd36b'], size: 0.34 })
    stage.lamp({ x: p.x, y: p.y, z: p.z }, '#ffcf87', 12, 0.7, 7)
    yield 'strings'
  }
  // People stop to look.
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1
    const s = 2 + ((i * 37) % 88) + hash(i) * 2
    if (side < 0 && s > 34 && s < 70) continue
    if (side > 0 && s > 74) continue
    const p = stage.sample(s)
    const at = front(stage, s, side, reach(p, side) + 1.6 + hash(i * 3) * 1.8)
    stage.stand(at, (b, far) => fan(b, 0, 0, 0, i * 7.7 + s, far))
  }
  yield 'people'
  // Boards outside the surf shop, clothes on the pavement, a bench.
  const surf = front(stage, 3, -1, FRONT - 0.8)
  stage.stand(surf, (b, far) => {
    for (let i = 0; i < 4; i++) {
      const from = b.pos.length
      board(
        b,
        far,
        [CORAL, BUTTER, TURQ, WHITE][i],
        [WHITE, CORAL, WHITE, CORAL][i],
      )
      b.rework(from, (v) =>
        v.set(v.x * 1.2 + i * 1.1 - 1, v.y * 1.2, v.z - v.y * 0.12),
      )
    }
  })
  for (const s of [32, 34.5]) {
    const at = front(stage, s, -1, FRONT + 2)
    stage.close(at, (b) => rack(b, false, 2.2, s))
  }
  // Cars parked behind the pavement at the ends of the row.
  const cars: [number, number, string][] = [
    [89, -14.5, TURQ],
    [94, -14.5, CORAL],
    [-16, 16, BUTTER],
  ]
  for (const [s, lat, c] of cars) {
    const at = front(stage, s, Math.sign(lat), Math.abs(lat))
    stage.stand(at, (b, far) => car(b, far, c, 'fifties'), 1.15)
  }
}

/** Taller houses, roof tanks and billboards behind the shops. */
function behind(stage: Stage) {
  const tall: [number, number, number, number, string][] = [
    [6, 31, 14, 13, PASTEL.lemon],
    [24, 32, 13, 17, PASTEL.mint],
    [60, 30, 15, 12, PASTEL.sky],
    [-2, -30, 14, 12, PASTEL.rose],
    [18, -31, 15, 16, PASTEL.peach],
    [70, -31, 12, 9, PASTEL.sky],
  ]
  for (const [i, [s, lat, w, h, c]] of tall.entries()) {
    const at = front(stage, s, Math.sign(lat), Math.abs(lat))
    stage.stand(at, (b, far) => {
      b.kind = MAT.stucco
      b.box(c, 0, h / 2, 0, w, h, 9)
      b.kind = MAT.plain
      b.box(WHITE, 0, h + 0.2, 0, w + 0.6, 0.6, 9.6)
      const floors = Math.floor((h - 1) / 3)
      const n = far ? 1 : Math.floor(w / 2.8)
      b.kind = MAT.glass
      for (let f = 1; f < floors; f++)
        for (let k = 0; k < n; k++) {
          b.phase = hash(i * 9 + f * 3 + k)
          const x = -w / 2 + ((k + 0.5) * w) / n
          b.box('#ffcf80', x, f * 3 + 2, 4.52, far ? w * 0.8 : 1.4, 1.6, 0.12)
          b.box('#ffcf80', x, f * 3 + 2, -4.52, far ? w * 0.8 : 1.4, 1.6, 0.12)
          if (k > 2 || far) continue
          for (const side of [-1, 1])
            b.box(
              '#ffcf80',
              side * (w / 2 + 0.02),
              f * 3 + 2,
              (k - 1) * 2.8,
              0.12,
              1.6,
              1.4,
            )
        }
      b.phase = 0
      b.kind = MAT.wood
      if (i % 2 && !far) {
        // A water tank on legs.
        for (const x of [-1.2, 1.2])
          for (const z of [-1.2, 1.2])
            bar(b, '#8a6a4c', [x + 2, h, z], [x + 2, h + 2.4, z], 0.12, 4)
        b.tube('#d8a067', 2, h + 2.4, 0, 1.8, 2, h + 5, 0, 1.8, 10)
        b.cone(CORAL, 2, h + 5, 0, 2, 1.3, 10)
      }
      b.kind = MAT.plain
    })
    stage.land.cast(at.x, at.z, w * 0.55, 5, 0.3)
  }
  // The election.
  const p = stage.sample(20)
  const [x, y, z] = off(p, -23)
  vote(stage, x, y + 12.6, z, p.yaw - 0.5, 20)
}

/** "Jojo for Mayor", on a steel frame. */
export function vote(
  stage: Stage,
  x: number,
  y: number,
  z: number,
  yaw: number,
  s: number,
) {
  stage.signs.picture('mayor', 2, mayor, x, y, z, yaw, 15, 7.5, {
    back: true,
  })
  stage.plot.both(s, (b) => {
    b.place(x, y, z, yaw)
    b.kind = MAT.metal
    for (const k of [-5, 0, 5])
      bar(b, '#7f8c99', [k, -9, -0.6], [k, 4, -0.3], 0.18, 4)
    b.kind = MAT.plain
    b.box(CHROME, 0, 3.95, 0, 15.6, 0.4, 0.4)
    b.box(CHROME, 0, -3.95, 0, 15.6, 0.4, 0.4)
    b.glow = 1
    for (const k of [-6, -2, 2, 6])
      b.box('#ffe2a0', k, 4.5, 1.2, 0.8, 0.24, 0.4)
    b.glow = 0
    b.home()
  })
  stage.lamp({ x, y, z }, '#ffe0a8', 10, 1.4, 3)
}

function mayor(c: CanvasRenderingContext2D, w: number, high: number) {
  // Drawn on a square. The board is twice as wide, and so is he.
  const h = w
  c.scale(1, high / h)
  c.fillStyle = '#2fb7b4'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#5fd0c6'
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    c.beginPath()
    c.moveTo(w * 0.27, h * 0.62)
    c.arc(w * 0.27, h * 0.62, w, a, a + 0.26)
    c.fill()
  }
  // The candidate.
  const dot = (
    color: string,
    x: number,
    y: number,
    rx: number,
    ry = rx,
    turn = 0,
  ) => {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, rx, ry, turn, 0, 7)
    c.fill()
  }
  const [x, y] = [w * 0.27, h * 0.56]
  for (const s of [-1, 1]) {
    dot('#d8a067', x + s * 46, y - 170, 27, 92, s * 0.25)
    dot('#ffb9a8', x + s * 46, y - 166, 15, 70, s * 0.25)
  }
  dot('#d8a067', x, y + 190, 190, 170)
  dot('#fff0d8', x, y + 220, 120, 130)
  dot('#d8a067', x, y, 128, 104)
  for (const s of [-1, 1]) dot('#d8a067', x + s * 68, y + 40, 74, 60)
  dot('#fff0d8', x, y + 44, 56, 42)
  dot('#e8788a', x, y + 16, 20, 13)
  for (const [color, r] of [
    ['#e8306e', 58],
    ['#4a0f2e', 40],
  ] as const)
    for (const s of [-1, 1]) love(c, color, x + s * 58, y - 22, r)
  // A sash, and the promise.
  c.save()
  c.translate(x, y + 170)
  c.rotate(-0.5)
  c.fillStyle = '#e2413a'
  c.fillRect(-190, -24, 380, 48)
  c.restore()
  const say = (text: string, ty: number, size: number, color: string) => {
    c.fillStyle = color
    c.textAlign = 'center'
    c.font = `900 ${size}px "Barlow Condensed", Impact, sans-serif`
    c.fillText(text, w * 0.74, ty, w * 0.47)
  }
  say('JOJO', h * 0.32, 170, '#ffffff')
  say('FOR MAYOR', h * 0.52, 84, '#ffe27a')
  c.fillStyle = '#e2413a'
  c.fillRect(w * 0.52, h * 0.64, w * 0.45, h * 0.24)
  say('MORE SNACKS', h * 0.81, 78, '#ffffff')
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

export { ink, spot }
