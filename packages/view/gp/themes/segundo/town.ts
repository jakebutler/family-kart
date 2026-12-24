// Main Street: small shops with large ideas, right under the flight path.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { PLANTS } from '../../foliage'
import { type Bag, hash, ink as inkOf, KIND } from '../../mesh'
import { stand, windows } from '../../kit'
import { person } from '../../people'
import { ball, hoop, lathe, pipe, plate, roof } from '../../shapes'
import type { Stage } from '../../stage'
import {
  bench,
  broadleaf,
  bungalow,
  bunting,
  car,
  type CarLook,
  crowd,
  palm,
  streetLamp,
  umbrella,
} from '../../town'
import { across, anywhere, C, loft } from './draw'
import { inland } from './ground'
import { FLEET, parked } from './planes'
import { otto } from './things'

/** Metres from the middle of the street to the shop fronts. */
const LINE = 16.4

type Style = {
  back: string
  edge: string
  ink: string
  lit?: boolean
  slim?: boolean
}
type Shop = {
  s: number
  side: 1 | -1
  w: number
  h: number
  /** Another floor above the shop. */
  tall?: boolean
  wall: string
  kind: number
  trim: string
  awning: [string, string]
  name: string
  style: Style
  goods: (b: Bag, i: number, x: number) => void
  /** What stands on the roof. */
  top: (b: Bag, far: boolean, h: number) => void
}

const neon = (back: string, ink: string): Style => ({
  back,
  edge: ink,
  ink,
  lit: true,
  slim: true,
})

/**
 * One shop: a window one can look into, a door set back from the street, an
 * awning with a scalloped edge, and a front that is taller than the house.
 */
function shop(b: Bag, far: boolean, o: Shop, n: number) {
  const { w, h, wall, trim, awning, kind } = o
  const deep = 8
  // The window reaches from x0 to x1, the door is on the right.
  const [x0, x1] = [-w / 2 + 0.7, w * 0.16]
  const door = w * 0.33
  const sill = 0.8
  const head = 3
  b.kind = kind
  if (far) b.box(wall, 0, h / 2, -deep / 2, w, h, deep)
  else {
    // Walls round the openings, so that both are real.
    b.box(wall, 0, h / 2, -deep + 0.2, w, h, 0.4)
    for (const s of [-1, 1])
      b.box(wall, (s * w) / 2 - s * 0.2, h / 2, -deep / 2, 0.4, h, deep)
    b.box(wall, 0, (head + h) / 2, -0.2, w, h - head, 0.4)
    b.box(wall, (x0 + x1) / 2, sill / 2, -0.2, x1 - x0, sill, 0.4)
    b.box(
      wall,
      (x1 + door - 0.75) / 2,
      head / 2,
      -0.2,
      door - 0.75 - x1,
      head,
      0.4,
    )
    b.box(
      wall,
      (door + 0.75 + w / 2) / 2,
      head / 2,
      -0.2,
      w / 2 - door - 0.75,
      head,
      0.4,
    )
    b.box(wall, -w / 2 + 0.35, head / 2, -0.2, 0.7, head, 0.4)
    b.box('#d8cbb4', 0, h, -deep / 2, w - 0.4, 0.2, deep)
    // Inside: a floor, a bright wall, shelves.
    b.kind = KIND.wood
    b.box('#b98a5a', 0, 0.1, -2, w - 0.8, 0.2, 4)
    b.kind = KIND.plaster
    b.glow = 0.55
    b.box('#ffe6b0', 0, 1.7, -3.6, w - 0.8, 3.4, 0.2)
    b.box('#fff3d0', 0, 3.1, -2, w - 0.8, 0.12, 3.2)
    b.glow = 0.12
    b.kind = KIND.wood
    b.box(trim, (x0 + x1) / 2, sill + 0.02, -1, x1 - x0, 0.12, 1.6)
    for (const y of [1.4, 2.2])
      b.box('#c98f56', (x0 + x1) / 2, y, -3.2, x1 - x0, 0.08, 0.5)
    b.kind = KIND.plain
    const many = Math.round((x1 - x0) / 0.9)
    for (let i = 0; i < many; i++) {
      const from = b.pos.length
      const x = x0 + ((i + 0.5) / many) * (x1 - x0)
      o.goods(b, i, x)
      b.rework(from, (v) => v.set(v.x, v.y + sill + 0.08, v.z - 0.9))
      for (const y of [1.45, 2.25])
        b.box(
          awning[(i + Math.round(y)) % 2],
          x,
          y + 0.2,
          -3.2,
          0.4,
          0.34 + hash(i + y) * 0.16,
          0.3,
        )
    }
    b.glow = 0
    // The glass is only its shine: bars and a streak.
    b.kind = KIND.gloss
    for (let i = 0; i <= 3; i++)
      b.box(
        trim,
        x0 + ((x1 - x0) * i) / 3,
        (sill + head) / 2,
        0,
        0.12,
        head - sill,
        0.16,
      )
    b.box(trim, (x0 + x1) / 2, head - 0.05, 0, x1 - x0 + 0.2, 0.18, 0.24)
    b.box(trim, (x0 + x1) / 2, sill, 0.1, x1 - x0 + 0.3, 0.16, 0.44)
    // The door, open a little.
    b.box(trim, door, 1.35, -0.75, 1.36, 2.7, 0.1, { y: 0.3 })
    b.glow = 0.5
    b.box('#ffeac0', door, 1.75, -0.68, 0.9, 1.5, 0.06, { y: 0.3 })
    b.glow = 0
    ball(b, '#ffd24a', door + 0.46, 1.25, -0.5, 0.09, 0.09, 10, 6)
    // A box of flowers below the window.
    b.kind = KIND.wood
    b.box('#8a6240', (x0 + x1) / 2, 0.42, 0.34, x1 - x0 - 0.4, 0.4, 0.44)
    b.kind = KIND.plain
    for (let i = 0; i < many; i++)
      b.stamp(PLANTS.flowers, {
        x: x0 + 0.5 + ((i + 0.5) / many) * (x1 - x0 - 1),
        y: 0.56,
        z: 0.36,
        size: 0.55,
        turn: i * 2 + n,
      })
  }
  // The stepped front, with a cornice.
  const top = h + 1.7
  b.kind = kind
  plate(
    b,
    wall,
    [
      [-w / 2, h - 0.2],
      [w / 2, h - 0.2],
      [w / 2, h + 0.7],
      [w * 0.3, h + 0.7],
      [w * 0.3, top],
      [-w * 0.3, top],
      [-w * 0.3, h + 0.7],
      [-w / 2, h + 0.7],
    ],
    0.16,
    -0.3,
  )
  b.kind = KIND.plaster
  b.box(trim, 0, top + 0.08, -0.05, w * 0.6 + 0.3, 0.2, 0.7)
  for (const s of [-1, 1])
    b.box(trim, s * w * 0.4, h + 0.78, -0.05, w * 0.2 + 0.2, 0.2, 0.7)
  b.box(trim, 0, 0.16, 0.05, w + 0.05, 0.32, 0.3)
  if (far) {
    b.kind = KIND.plain
    b.glow = 0.6
    b.box(
      '#ffe6b0',
      (x0 + x1) / 2,
      (sill + head) / 2,
      0.05,
      x1 - x0,
      head - sill,
      0.1,
    )
    b.glow = 0
  } else {
    const teeth = Math.round(w * 1.6)
    for (let i = 0; i < teeth; i++)
      b.box(
        trim,
        ((i + 0.5) / teeth - 0.5) * w * 0.98,
        h - 0.36,
        0.1,
        0.24,
        0.3,
        0.3,
      )
    b.box(trim, 0, h - 0.14, 0.12, w, 0.14, 0.44)
    // A pipe for rain, should there ever be any.
    b.kind = KIND.metal
    b.tube('#aab4c1', w / 2 - 0.3, 0, 0.16, 0.07, w / 2 - 0.3, h, 0.16, 0.07, 8)
  }
  if (o.tall) {
    for (const x of [-w * 0.28, 0, w * 0.28]) {
      b.kind = KIND.glass
      b.phase = hash(n * 7 + x)
      b.box('#ffd98a', x, h - 2, 0.02, 1.2, 1.7, 0.1)
      b.phase = 0
      b.kind = KIND.plaster
      b.box(trim, x, h - 2.95, 0.16, 1.6, 0.16, 0.4)
      if (far) continue
      b.box(trim, x, h - 1.05, 0.1, 1.5, 0.16, 0.3)
      for (const s of [-1, 1])
        b.box(trim, x + s * 0.92, h - 2, 0.08, 0.5, 1.7, 0.1)
    }
  }
  // Stripes of the awning, each with a round tongue.
  b.kind = KIND.fabric
  const stripes = far ? 5 : Math.round(w * 1.1)
  const wide = (w * 0.94) / stripes
  for (let i = 0; i < stripes; i++) {
    const x = ((i + 0.5) / stripes - 0.5) * w * 0.94
    b.box(awning[i % 2], x, 3.3, 0.95, wide, 0.07, 2, { x: 0.36 })
    if (far) continue
    b.box(awning[i % 2], x, 2.82, 1.88, wide, 0.24, 0.05)
    b.tube(awning[i % 2], x, 2.72, 1.86, wide / 2, x, 2.72, 1.91, wide / 2, 14)
  }
  b.kind = KIND.plain
  o.top(b, far, top)
}

const cup = (b: Bag, far: boolean, h: number) => {
  lathe(
    b,
    (j) => (j < 2 ? '#fffaf0' : '#6b3f26'),
    0,
    h,
    -1.4,
    [
      [1, 0],
      [1.5, 2.4],
      [1.6, 2.6],
      [0.02, 2.4],
    ],
    far ? 9 : 26,
  )
  b.box(C.orange, 0, h + 1.2, -1.4, 2.7, 0.7, 2.7, { y: 0.4 })
  if (!far)
    for (const x of [-0.5, 0.1, 0.6]) {
      b.sway = 0.2
      b.lump('#ffffff', x, h + 3.6 + x, -1.4, 0.3, 0.7, 0.3, 3)
      b.sway = 0
    }
}
const cone = (b: Bag, far: boolean, h: number) => {
  const n = far ? 9 : 26
  lathe(
    b,
    '#e0a860',
    0,
    h,
    -1.6,
    [
      [0.1, 0],
      [1.3, 3],
    ],
    n,
  )
  for (let i = 0; i < 4; i++)
    lathe(
      b,
      i % 2 ? '#ffd9e6' : '#fff6e8',
      Math.sin(i * 2) * 0.12,
      h + 3 + i * 0.72,
      -1.6,
      [
        [1.5 - i * 0.36, 0],
        [1.6 - i * 0.38, 0.36],
        [1.1 - i * 0.34, 0.76],
      ],
      n,
    )
  b.lump('#e5382f', 0, h + 6, -1.6, 0.34, 0.34, 0.34, 1)
}
const boards = (b: Bag, far: boolean, h: number) => {
  ;['#ff8b3d', '#1fa7a0', '#ffc42e'].forEach((c, i) => {
    const x = (i - 1) * 1.7
    b.tube(c, x, h - 0.4, -0.8, 0.12, x, h + 1.6, -0.8, 0.52, far ? 6 : 14)
    b.tube(c, x, h + 1.6, -0.8, 0.52, x, h + 3.8, -0.8, 0.06, far ? 6 : 14)
  })
}
const plane = (n: number) => (b: Bag, far: boolean, h: number) => {
  b.tube('#dfe5ea', 0, h - 0.6, -2, 0.14, 0, h + 1.2, -2, 0.14, 5)
  const from = b.pos.length
  parked(b, true, FLEET[n])
  b.rework(from, (v) => {
    const k = 0.14
    v.set(-v.z * k, h + 0.2 + v.y * k + v.z * -0.02, -2 + v.x * k)
  })
  void far
}
const pole = (b: Bag, far: boolean, h: number) => {
  const n = far ? 8 : 22
  for (let i = 0; i < 5; i++)
    b.tube(
      ['#e5382f', '#ffffff', '#2f7fd0'][i % 3],
      0,
      h - 0.4 + i * 0.7,
      -1,
      0.5,
      0,
      h + 0.3 + i * 0.7,
      -1,
      0.5,
      n,
    )
  ball(b, '#ffd24a', 0, h + 3.4, -1, 0.64, 0.64, n, 5)
}
const donut = (b: Bag, far: boolean, h: number) => {
  const [n, m] = far ? [12, 6] : [30, 14]
  for (let i = 0; i < n; i++)
    for (let k = 0; k < m; k++) {
      const at = (a: number, c: number) =>
        [
          Math.cos(a) * (1.6 + Math.cos(c) * 0.72),
          h + 1.9 + Math.sin(a) * (1.6 + Math.cos(c) * 0.72),
          -1.2 + Math.sin(c) * 0.72,
        ] as const
      const a0 = (i / n) * Math.PI * 2
      const a1 = ((i + 1) / n) * Math.PI * 2
      const c0 = (k / m) * Math.PI * 2
      const c1 = ((k + 1) / m) * Math.PI * 2
      const iced = Math.sin((c0 + c1) / 2) > 0.1
      const color = iced ? '#ff8fb8' : '#d99a55'
      const v = [at(a0, c0), at(a1, c0), at(a0, c1), at(a1, c1)].map((p) =>
        b.vert(...p, inkOf(color)),
      )
      b.tri(v[0], v[1], v[3])
      b.tri(v[0], v[3], v[2])
    }
}
const letterbox = (b: Bag, far: boolean, h: number) => {
  b.box('#2f7fd0', 0, h + 1, -1.4, 2.2, 2, 1.8)
  lathe(
    b,
    '#2f7fd0',
    0,
    h + 2,
    -1.4,
    [
      [1.2, 0],
      [1, 0.6],
      [0.02, 0.9],
    ],
    far ? 8 : 20,
  )
  b.box('#ffffff', 0, h + 1.4, -0.46, 1.4, 0.3, 0.1)
  for (const s of [-1, 1])
    plate(
      b,
      '#ffffff',
      [
        [s * 1.1, h + 1],
        [s * 3, h + 2.4],
        [s * 2.6, h + 1.3],
        [s * 1.1, h + 0.4],
      ],
      -1.2,
      -1.4,
    )
}

const loaves: Shop['goods'] = (b, i, x) => {
  const from = b.pos.length
  hoop(
    b,
    ['#ff8fb8', '#8a5a34', '#fff0c4', '#8fd8ff'][i % 4],
    0,
    0,
    0,
    0.2,
    0.12,
    0.2,
    16,
  )
  hoop(b, '#d99a55', 0, -0.05, 0, 0.2, 0.13, 0.16, 16)
  b.rework(from, (v) => v.set(x + v.x, 0.36 - v.z, v.y))
  b.box('#fffaf0', x, 0.06, 0, 0.7, 0.1, 0.5)
}
const cups: Shop['goods'] = (b, i, x) => {
  lathe(
    b,
    ['#e5382f', '#fffaf0', '#1fa7a0'][i % 3],
    x,
    0,
    0,
    [
      [0.16, 0],
      [0.22, 0.42],
      [0.24, 0.46],
      [0, 0.4],
    ],
    16,
  )
  hoop(b, '#fffaf0', x + 0.26, 0.24, 0, 0.12, 0.03, 0.04, 12)
}
const planes: Shop['goods'] = (b, i, x) => {
  const from = b.pos.length
  parked(b, true, FLEET[i % FLEET.length])
  b.rework(from, (v) => v.set(x + v.z * 0.018, 0.3 + v.y * 0.018, -v.x * 0.018))
}
const parcels: Shop['goods'] = (b, i, x) => {
  const t = 0.3 + hash(i) * 0.3
  b.kind = KIND.cardboard
  b.box('#c99a62', x, t / 2, 0, 0.6, t, 0.5)
  b.kind = KIND.plain
  b.box('#e5382f', x, t / 2, 0, 0.1, t + 0.02, 0.52)
}
const boardsIn: Shop['goods'] = (b, i, x) => {
  b.tube(
    ['#ff8b3d', '#1fa7a0', '#ffc42e', '#ff6fa0'][i % 4],
    x,
    0,
    0,
    0.12,
    x,
    0.8,
    -0.1,
    0.2,
    14,
  )
  b.tube(
    ['#ff8b3d', '#1fa7a0', '#ffc42e', '#ff6fa0'][i % 4],
    x,
    0.8,
    -0.1,
    0.2,
    x,
    1.7,
    -0.2,
    0.03,
    14,
  )
}

const SHOPS: Shop[] = [
  {
    s: 14,
    side: -1,
    w: 13,
    h: 6.8,
    tall: true,
    wall: '#f0d0a8',
    kind: KIND.stucco,
    trim: '#b8431f',
    awning: ['#b8431f', '#ffe3a8'],
    name: 'MUSIC HALL: ORGAN TONIGHT',
    style: neon('#7c2333', '#ffd98a'),
    goods: parcels,
    top: (b, far, h) => {
      // Pipes of the organ stand on the roof, as they fit nowhere else.
      b.kind = KIND.chrome
      for (let i = 0; i < 9; i++) {
        const tall = 3.2 - Math.abs(i - 4) * 0.4
        const x = -3.6 + i * 0.9
        b.tube(
          '#e0b04a',
          x,
          h - 1.4,
          -1.6,
          0.34,
          x,
          h + tall,
          -1.6,
          0.34,
          far ? 8 : 18,
        )
        b.cone('#e0b04a', x, h - 1.4, -1.6, 0.34, -0.5, far ? 8 : 18)
      }
      b.kind = KIND.plain
    },
  },
  {
    s: 28.4,
    side: -1,
    w: 11,
    h: 5,
    wall: '#7fd0c4',
    kind: KIND.plaster,
    trim: '#0f5e63',
    awning: ['#ff8b3d', '#fff6e4'],
    name: 'JET FUEL COFFEE',
    style: neon('#123b40', '#ffc42e'),
    goods: cups,
    top: cup,
  },
  {
    s: 41.4,
    side: -1,
    w: 10.4,
    h: 7,
    tall: true,
    wall: '#b9563c',
    kind: KIND.brick,
    trim: '#fff3dc',
    awning: ['#e5382f', '#ffffff'],
    name: 'CREW CUTS',
    style: { slim: true, back: '#1d3f8f', edge: '#ffd24a', ink: '#ffffff' },
    goods: cups,
    top: pole,
  },
  {
    s: 10,
    side: 1,
    w: 12,
    h: 4.8,
    wall: '#ffb3a0',
    kind: KIND.stucco,
    trim: '#8f3f5c',
    awning: ['#ef7fb2', '#fff6e4'],
    name: 'HOLDING PATTERN DONUTS',
    style: neon('#5a1f45', '#ff9ecb'),
    goods: loaves,
    top: donut,
  },
  {
    s: 23.4,
    side: 1,
    w: 11.4,
    h: 7,
    tall: true,
    wall: '#9fdcf0',
    kind: KIND.plaster,
    trim: '#1f5f8f',
    awning: ['#ffc42e', '#fff6e4'],
    name: 'WAX & WINGS SURF SHOP',
    style: { slim: true, back: '#ffc42e', edge: '#1f5f8f', ink: '#1f5f8f' },
    goods: boardsIn,
    top: boards,
  },
  {
    s: 36,
    side: 1,
    w: 10.4,
    h: 5.8,
    wall: '#ffe08a',
    kind: KIND.stucco,
    trim: '#d9551f',
    awning: ['#1fa7a0', '#fff6e4'],
    name: 'TINY PLANES, BIG PLANS',
    style: neon('#8f2f1f', '#fff0b0'),
    goods: planes,
    top: plane(4),
  },
  {
    s: S.dunes + 27,
    side: 1,
    w: 11,
    h: 5,
    wall: '#c4d9f0',
    kind: KIND.brick,
    trim: '#24508f',
    awning: ['#2f7fd0', '#ffffff'],
    name: 'AIR MAIL ONLY',
    style: { slim: true, back: '#1d3f8f', edge: '#ffd24a', ink: '#ffffff' },
    goods: parcels,
    top: letterbox,
  },
  {
    s: S.dunes + 25,
    side: -1,
    w: 11,
    h: 5.2,
    wall: '#ffd9e6',
    kind: KIND.plaster,
    trim: '#d8527f',
    awning: ['#ff8fb8', '#ffffff'],
    name: 'SOFT LANDINGS',
    style: neon('#7a2f55', '#ffe1ee'),
    goods: cups,
    top: cone,
  },
]

/** Where every shop front stands, for whoever hangs something on it. */
export const fronts = (stage: Stage) =>
  SHOPS.map((o) => ({
    at: stage.site(o.s, o.side * LINE, stage.sample(o.s).y + 0.02),
    w: o.w,
    h: o.h,
  }))

function* shops(stage: Stage) {
  for (const [n, o] of SHOPS.entries()) {
    const at = stage.site(o.s, o.side * LINE, stage.sample(o.s).y + 0.02)
    stage.stand(at, (b, far) => shop(b, far, o, n))
    stage.letter(at, o.name, o.h + 0.62, 0.36, o.w * 0.9, 1.5, o.style)
    stage.lamp(
      stage.site(o.s, o.side * (LINE - 2.4), at.y),
      o.style.lit ? o.style.ink : '#ffd9a0',
      11,
      1.5,
      3.4,
    )
    yield 'shop'
  }
}

/** Palms, lamps, benches, cars and those who live here. */
function* kerbside(stage: Stage) {
  for (const [s, lat, tall] of [
    [3, -13.8, 11],
    [2, 13.8, 10],
    [21.4, -13.8, 12],
    [16.6, 13.8, 11],
    [35, -13.8, 11],
    [29.8, 13.8, 13],
    [48, -13.8, 12],
    [43, 13.8, 11],
    [S.dunes + 8, 14, 11],
    [S.dunes + 10, -14, 12],
    [S.lap - 14, 14, 10],
    [S.lap - 12, -14, 11],
  ])
    stage.stand(stage.site(s, lat), (b, far) =>
      palm(b, far, tall, Math.round(Math.abs(s + lat)), 1, true),
    )
  yield 'palms'
  for (const [s, side] of [
    [8, -1],
    [18, 1],
    [30, -1],
    [40, 1],
    [52, -1],
    [S.dunes + 4, 1],
    [S.dunes + 18, -1],
  ]) {
    const at = stage.site(s, side * 12, stage.sample(s).y)
    stage.stand(at, (b, far) => streetLamp(b, far, C.deep, 6, 1.6))
    stage.lamp(at, '#ffc27a', 17, 1.1, 5)
  }
  const looks: CarLook[] = ['fifties', 'beetle', 'pickup', 'van']
  // Taxis wait by the terminal. All of them are off duty.
  for (const [s, lat, n] of [
    [52, 15.4, 0],
    [58, 15.4, 1],
    [57, -16, 2],
    [63.4, -16, 3],
  ])
    stage.stand(
      stage.site(s, lat, stage.sample(s).y),
      (b, far) => {
        car(b, far, lat > 0 ? '#ffc42e' : '#6fd0c4', looks[n])
        if (lat < 0) return
        b.glow = 0.8
        b.box('#fff6d8', 0, 1.9, 0, 0.9, 0.36, 0.4)
        b.glow = 0
      },
      1.05,
      Math.PI / 2,
    )
  stage.notice(
    49,
    14.4,
    'TAXIS: ALL OFF DUTY',
    5,
    1.2,
    { slim: true, back: '#ffc531', edge: '#1d2333', ink: '#1d2333' },
    3,
  )
  for (const [s, side] of [
    [22, -1],
    [44.6, 1],
  ])
    stage.stand(stage.site(s, side * 14.6, stage.sample(s).y), (b) => {
      bench(b)
      person(b, s, { x: -0.4, y: 0.56, sits: true })
    })
  for (const [s, side, c] of [
    [25.6, -1, '#ff8b3d'],
    [31, -1, '#1fa7a0'],
    [7.4, 1, '#ff8fb8'],
    [12.4, 1, '#ffc42e'],
  ] as const)
    stage.stand(stage.site(s, side * 14, stage.sample(s).y), (b, far) => {
      umbrella(b, far, c)
      b.kind = KIND.wood
      lathe(
        b,
        '#fffaf0',
        0,
        0.8,
        0,
        [
          [0.66, 0],
          [0.66, 0.08],
          [0, 0.08],
        ],
        far ? 8 : 20,
      )
      b.kind = KIND.plain
      person(b, s * 3, { x: 1, y: 0.5, sits: true, turn: -1.2 })
      person(b, s * 5, { x: -1, y: 0.5, sits: true, turn: 1.2 })
    })
  for (const [s, lat, many] of [
    [18, -13, 6],
    [36, -13, 6],
    [22, 13, 5],
    [36, 13.2, 6],
    [54, -13, 5],
    [S.dunes + 14, 13.4, 6],
    [S.dunes + 14, -13.4, 6],
  ])
    crowd(stage, s, lat, many)
  yield 'people'
  // Flags across the street, high enough for a jumping kart.
  for (const s of [12, 32, S.dunes + 16])
    stage.stand(across(stage, s, 0), (b) =>
      bunting(b, [-13.4, 8.8, 0], [13.4, 8.8, 0], { n: 26, size: 0.9, sag: 1 }),
    )
}

function grid(stage: Stage) {
  for (const [s, lat] of [
    // In the gaps between the shops.
    [1, -19.4],
    [S.lap - 26, 19.6],
  ]) {
    const at = stage.site(s, lat, stage.sample(s).y)
    const base = s * 1.7 + lat
    stage.stand(at, (b, far) => {
      stand(b, far)
      for (let row = 0; row < 4; row++)
        for (let k = 0; k < 8; k++) {
          if (hash(base + row * 9 + k) < 0.12) continue
          person(b, base + row * 9 + k, {
            x: (k - 3.5) * 1.5 + hash(base + k + row) * 0.4,
            y: 0.5 + row * 0.5,
            z: -row * 0.95,
          })
        }
      if (lat > 0) otto(b, far, 6.6, 0, 1.6, 0.9)
    })
  }
  stage.over(0, 'JETSTREAM GP', 'check', 7.6, 14, 2.9, C.teal)
  stage.lamp(across(stage, S.lap - 4, 0), '#fff0cc', 18, 1.3, 8)
  const top = stage.sample(0)
  stage.signs.add(
    'ARRIVALS ARE ALSO DEPARTURES',
    { slim: true, back: '#141a24', edge: C.orange, ink: '#ffb52e', lit: true },
    top.x,
    top.y + 11.4,
    top.z,
    0,
    11,
    1.4,
  )
}

/** What is painted on Main Street: crossings, and which way the planes go. */
function paintwork(stage: Stage) {
  const white = '#f4f1e6'
  const patch = (s0: number, s1: number, a: number, z: number, color = white) =>
    loft(
      stage,
      s0,
      s1,
      4,
      [
        [a, 0.03],
        [z, 0.03],
      ],
      () => ({ color }),
    )
  for (const s of [S.dunes + 9])
    for (let i = 0; i < 9; i++) {
      const a = -9.4 + i * 2.16
      patch(s, s + 3.4, a, a + 1.16, i % 2 ? '#ffd23a' : white)
    }
  // An airliner as wide as a lane, seen from above, on both lanes.
  const plane = [
    [0, 0.16],
    [0.5, 0.46],
    [3.6, 0.46],
    [3.7, 2.5],
    [4.5, 2.5],
    [5.9, 0.46],
    [7.6, 0.46],
    [7.7, 1.15],
    [8.2, 1.15],
    [8.8, 0.3],
    [9.2, 0.1],
  ]
  for (const [s0, lat] of [
    [38, -5.2],
    [44, 5.2],
    [S.lap - 15, -5.2],
    [S.lap - 20, 5.2],
  ])
    for (let i = 0; i + 1 < plane.length; i++) {
      const [d0, w0] = plane[plane.length - 1 - i]
      const [d1, w1] = plane[plane.length - 2 - i]
      loft(
        stage,
        s0 + 9.2 - d0,
        s0 + 9.2 - d1,
        4,
        (s) => {
          const w = s < s0 + 9.2 - (d0 + d1) / 2 ? w0 : w1
          return [
            [lat - w, 0.032],
            [lat + w, 0.032],
          ]
        },
        () => ({ color: white }),
      )
    }
}

/** Streets of bungalows with palms, cars and lawns, as far as the haze. */
function* homes(stage: Stage) {
  const walls = [
    '#f0dcb4',
    '#bfe0d8',
    '#ffd0b8',
    '#e8e3f4',
    '#ffe9a8',
    '#cfe3b8',
  ]
  const tiles = ['#a24b36', '#5f6f86', '#c8693f', '#7a5a4a']
  const looks: CarLook[] = ['fifties', 'van', 'beetle', 'pickup', 'sedan']
  const lot = (x: number, z: number, turn: number, seed: number) => {
    const at = { ...anywhere(stage, x, null, z), yaw: turn }
    if (at.y < 9 || inland(x, z) < 40) return
    stage.stand(at, (b, far) =>
      bungalow(b, far, {
        wall: walls[Math.floor(hash(seed) * 6)],
        roof: tiles[Math.floor(hash(seed * 3) * 4)],
        seed,
      }),
    )
    const tree = anywhere(
      stage,
      x + Math.cos(turn) * 7.4,
      null,
      z + Math.sin(turn) * 7.4,
    )
    if (hash(seed * 5) > 0.45)
      stage.stand(tree, (b, far) => palm(b, far, 7 + hash(seed) * 5, seed))
    else
      stage.stand(tree, (b, far) => broadleaf(b, far, 5 + hash(seed) * 2, seed))
    // A pool behind, for most, and somebody's flamingo in it.
    if (hash(seed * 11) > 0.35)
      stage.stand(
        {
          ...anywhere(
            stage,
            x + Math.sin(turn) * 9.4,
            null,
            z - Math.cos(turn) * 9.4,
          ),
          yaw: turn,
        },
        (b, far) => pool(b, far, seed),
      )
    if (hash(seed * 7) < 0.4) return
    const bay = anywhere(
      stage,
      x - Math.sin(turn) * 8.4 + Math.cos(turn) * 3,
      null,
      z + Math.cos(turn) * 8.4 + Math.sin(turn) * 3,
    )
    const paint = ['#e5382f', '#2f7fd0', '#ffc42e', '#6fd0c4', '#fff3dc'][
      seed % 5
    ]
    stage.stand({ ...bay, yaw: turn + Math.PI / 2 }, (b, far) =>
      car(b, far, paint, looks[seed % 5]),
    )
  }
  let seed = 1
  for (const [a, e, zs] of [
    [36, 130, [-26, 6, 36]],
    [-110, -36, [-26, 6, 36]],
  ] as const)
    for (const z of zs) {
      for (let x = a; x <= e; x += 17) {
        seed++
        // The saucer needs its lawn.
        if (Math.hypot(x - 78, z + 24) < 27) continue
        if (stage.land.nearest(x, z).d < 18) continue
        lot(x, z, z < 0 ? 0 : Math.PI, seed)
      }
      yield 'street of homes'
    }
  // The streets that they stand on, with a kerb and a dashed line.
  for (const [a, e, zs] of [
    [26, 146, [-10, 21]],
    [-122, -30, [-10, 21]],
  ] as const)
    for (const z of zs) {
      lane(stage, a, e, z)
      yield 'lane'
    }
}

/** A street of its own, laid over the lawns wherever nothing else is. */
function lane(stage: Stage, x0: number, x1: number, z: number) {
  const step = 4
  const open = (x: number) =>
    inland(x, z) > 42 &&
    stage.land.height(x, z) > 9 &&
    stage.land.nearest(x, z).d > 17 &&
    Math.hypot(x - 78, z + 24) > 25
  for (let x = x0, i = 0; x < x1; x += step, i++) {
    if (!open(x) || !open(x + step)) continue
    const at = anywhere(stage, x, null, z)
    stage.plot.both(at.s, (b) => {
      const strip = (
        color: string,
        kind: number,
        from: number,
        to: number,
        up: number,
        a = x,
        e = x + step,
      ) => {
        b.kind = kind
        const c = inkOf(color)
        const v = (px: number, pz: number) =>
          b.vert(px, stage.land.height(px, pz) + up, pz, c)
        b.quad(v(a, to), v(e, to), v(a, from), v(e, from))
      }
      strip('#d8d2c4', KIND.concrete, z - 4.4, z - 3, 0.2)
      strip(i % 2 ? '#626a75' : '#5d6470', KIND.road, z - 3, z, 0.16)
      strip(i % 2 ? '#5d6470' : '#626a75', KIND.road, z, z + 3, 0.16)
      strip('#d8d2c4', KIND.concrete, z + 3, z + 4.4, 0.2)
      if (i % 2)
        strip('#ffe08a', KIND.road, z - 0.1, z + 0.1, 0.2, x + 0.8, x + 3.2)
      b.kind = KIND.plain
    })
  }
}

/** Blue water in the shape of a bean, with whoever floats on it. */
function pool(b: Bag, far: boolean, seed: number) {
  const n = far ? 12 : 28
  const rim = (k: number, r: number) => {
    const a = (k / n) * Math.PI * 2
    const w = r * (1 - 0.26 * Math.exp(-((a - Math.PI / 2) ** 2) * 2.4))
    return [Math.cos(a) * w * 1.35, Math.sin(a) * w * 0.86] as const
  }
  for (const [r0, r1, up, color, kind] of [
    [0, 2.7, 0.2, '#36c3dd', KIND.gloss],
    [2.7, 3.3, 0.3, '#fffaf0', KIND.concrete],
    [3.3, 4.3, 0.22, '#e9c9a4', KIND.tile],
  ] as const) {
    b.kind = kind
    b.glow = r0 ? 0 : 0.25
    const c = inkOf(color)
    const v = (k: number, r: number) => {
      const [x, z] = rim(k, r)
      return b.vert(x, up, z, c)
    }
    for (let k = 0; k < n; k++)
      b.quad(v(k + 1, r0), v(k + 1, r1), v(k, r0), v(k, r1))
  }
  b.glow = 0
  if (far) return
  b.kind = KIND.gloss
  // A ring, a lounger, a board to jump from.
  const tone = ['#ff6fa0', '#ffc42e', '#ff7a2f', '#7a55c4'][seed % 4]
  const ring = Array.from({ length: 15 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2
    return [0.8 + Math.cos(a) * 0.5, 0.3, Math.sin(a) * 0.5 - 0.4] as const
  })
  pipe(b, tone, ring, 0.18, 8)
  pipe(
    b,
    tone,
    [
      [1.2, 0.35, -0.4],
      [1.5, 0.8, -0.4],
      [1.3, 1.1, -0.4],
      [1.55, 1.05, -0.4],
    ],
    0.09,
    6,
  )
  b.box('#fffaf0', -4.6, 0.62, 0, 2.6, 0.1, 0.7)
  b.box('#8b96a5', -5.6, 0.32, 0, 0.3, 0.6, 0.6)
  b.kind = KIND.fabric
  b.box(tone, 1.6, 0.52, 4.1, 0.8, 0.12, 1.9)
  b.box(tone, 1.6, 0.86, 5.1, 0.8, 0.12, 0.9, { x: 0.9 })
  b.kind = KIND.plain
}

/** A restaurant that landed here in 1961 and liked it. */
function saucer(b: Bag, far: boolean) {
  const n = far ? 14 : 40
  // Two great arches cross over it.
  for (const turn of [0.5, 0.5 + Math.PI / 2]) {
    const pts = Array.from({ length: far ? 12 : 30 }, (_, i, a = 0) => {
      a = Math.PI * (i / (far ? 11 : 29))
      const r = Math.cos(a) * 21
      return [
        Math.cos(turn) * r,
        Math.sin(a) ** 0.82 * 23 - 0.6,
        Math.sin(turn) * r,
      ] as const
    })
    pipe(
      b,
      '#fffaf0',
      pts,
      (u) => 1.7 - Math.sin(u * Math.PI) * 0.8,
      far ? 5 : 12,
    )
  }
  lathe(
    b,
    '#e9e4d6',
    0,
    -0.4,
    0,
    [
      [3.4, 0],
      [2.4, 3],
      [2.4, 11],
    ],
    n,
  )
  lathe(
    b,
    (j) => ['#dfe5ea', C.orange, '#fffaf0', '#fffaf0', '#dfe5ea'][j],
    0,
    10,
    0,
    [
      [2.4, 0],
      [9.6, 2],
      [10.6, 2.8],
      [10, 3.2],
    ],
    n,
  )
  b.glow = 0.6
  lathe(
    b,
    '#ffe0a0',
    0,
    13.2,
    0,
    [
      [9.4, 0],
      [8.4, 2.2],
    ],
    n,
  )
  b.glow = 0
  lathe(
    b,
    (j) => (j === 0 ? C.orange : '#fffaf0'),
    0,
    15.4,
    0,
    [
      [9.4, 0],
      [9.2, 0.7],
      [4, 1.8],
      [0.4, 2.2],
    ],
    n,
  )
  if (far) return
  b.glow = 1
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2
    b.lump(
      ['#ff6fa0', '#ffd24a', '#6fe0ff'][i % 3],
      Math.cos(a) * 10.7,
      12.8,
      Math.sin(a) * 10.7,
      0.26,
      0.26,
      0.26,
      i,
    )
  }
  b.glow = 0
}

function waterTower(b: Bag, far: boolean) {
  const n = far ? 12 : 34
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    b.tube(
      '#dfe5ea',
      Math.cos(a) * 5.4,
      -1,
      Math.sin(a) * 5.4,
      0.3,
      Math.cos(a) * 3.8,
      18,
      Math.sin(a) * 3.8,
      0.3,
      8,
    )
  }
  b.tube('#dfe5ea', 0, -1, 0, 0.7, 0, 18, 0, 0.7, far ? 5 : 8)
  lathe(
    b,
    (j) => [C.cream, C.cream, C.teal, C.cream, C.orange, C.orange][j],
    0,
    16.6,
    0,
    [
      [2, 0],
      [5.4, 2],
      [6.2, 4],
      [6.2, 5],
      [6.2, 8.6],
      [3.6, 11],
      [0.2, 12],
    ],
    n,
  )
  b.glow = 1
  b.lump('#ff4636', 0, 28.9, 0, 0.4, 0.4, 0.4, 1)
  b.glow = 0
}

/** Steve and Mary's place: a porch made from a wing, chairs and a telescope. */
function lounge(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#e8b06a', 0, 3, -4.6, 17, 6, 8)
  b.box('#c98d52', 0, 0.3, 1.2, 18, 0.6, 5)
  b.kind = KIND.plain
  const from = b.pos.length
  roof(b, '#c8492f', 6, 9.4, 17.4, 3, '#e8b06a', 0.9)
  b.rework(from, (v) => v.set(v.z, v.y, -v.x - 4.6))
  windows(b, -6, -2.4, 2.6, -0.6, 2, 1.9, 2)
  windows(b, 3.2, 6.6, 2.6, -0.6, 2, 1.9, 2)
  b.box('#1fa7a0', 0.4, 1.9, -0.55, 1.7, 3, 0.14)
  b.glow = 0.7
  b.box('#ffe9a8', 0.4, 2.7, -0.46, 1, 1, 0.06)
  b.glow = 0
  // The porch roof is a wing from somebody's old aeroplane.
  b.box('#f7f3e8', 0, 4.4, 1.6, 21, 0.4, 4.2, { z: 0.03 })
  b.box('#ff8b3d', -9.6, 4.14, 1.6, 2, 0.46, 4.3, { z: 0.03 })
  b.box('#ff8b3d', 9.6, 4.72, 1.6, 2, 0.46, 4.3, { z: 0.03 })
  for (const x of [-8, -3, 3, 8]) b.box('#fffaf0', x, 2.4, 3.3, 0.26, 3.8, 0.26)
  for (const x of [-5.6, 5.6]) {
    b.box('#fffaf0', x, 1.5, 3.4, 4.6, 0.14, 0.14)
    if (!far)
      for (let i = 0; i < 8; i++)
        b.box('#fffaf0', x - 2 + i * 0.58, 1.05, 3.4, 0.1, 0.9, 0.1)
  }
  // Sofa from first class.
  b.box('#7c2f3b', -5.8, 1, 0.6, 3, 0.6, 1.1)
  b.box('#7c2f3b', -5.8, 1.7, 0.16, 3, 1.1, 0.36)
  if (!far) {
    // Telescope on its tripod, pointing at whatever lands next.
    for (const [x, z] of [
      [-0.5, 0.4],
      [0.5, 0.4],
      [0, -0.5],
    ])
      b.tube('#20262f', 6.6 + x, 0.6, 1.4 + z, 0.05, 6.6, 1.9, 1.4, 0.05, 4)
    b.tube('#ffc42e', 6, 1.8, 1.1, 0.17, 7.8, 2.9, 2.2, 0.26, 8)
    b.tube('#8fd0dc', 7.8, 2.9, 2.2, 0.24, 7.82, 2.92, 2.22, 0.24, 8)
    for (let i = 0; i < 12; i++) {
      b.glow = 1
      b.lump(
        ['#ffd24a', '#ff6fa0', '#6fe0ff', '#9dff8a'][i % 4],
        -9.4 + i * 1.7,
        3.96 + i * 0.05,
        3.7,
        0.17,
        0.2,
        0.17,
        i,
      )
      b.glow = 0
    }
  }
  const up = b.pos.length
  person(b, 5, {
    x: 1.9,
    z: 2.2,
    who: 'dad',
    shirt: '#ff8b3d',
    hair: '#c9ccd2',
    size: 1,
  })
  person(b, 6, {
    x: 3.4,
    z: 2.1,
    who: 'dress',
    shirt: '#1fa7a0',
    hair: '#d9b06a',
    size: 0.96,
  })
  b.rework(up, (v) => v.setY(v.y + 0.6))
}

function layover(stage: Stage) {
  const at = stage.site(S.dunes + 6, -LINE - 3, stage.sample(S.dunes + 6).y)
  stage.stand(at, lounge)
  stage.lamp(stage.site(S.dunes + 6, -LINE, at.y), '#ff8fc0', 13, 1.7, 5)
  stage.letter(
    at,
    'LAYOVER LOUNGE',
    7.2,
    0.9,
    12,
    2.4,
    neon('#2a1746', '#ff9ecb'),
  )
  stage.letter(at, 'STEVE & MARY', 5.2, 3.9, 7, 1, {
    back: '#fff3dc',
    edge: '#d9551f',
    ink: '#d9551f',
  })
}

export function* town(stage: Stage) {
  yield* shops(stage)
  yield* kerbside(stage)
  grid(stage)
  paintwork(stage)
  yield 'grid'
  layover(stage)
  yield 'layover'
  yield* homes(stage)
  const sauce = anywhere(stage, 78, null, -24)
  stage.stand(sauce, saucer)
  stage.lamp(sauce, '#ff9a5a', 34, 1.6, 9)
  const mast = { ...anywhere(stage, -46, null, 20), s: S.lap - 4 }
  stage.stand(mast, waterTower)
  for (const [yaw, dx, dz] of [
    [0, 0, 6.6],
    [Math.PI / 4, -4.7, 4.7],
  ])
    stage.signs.add(
      'EL SEGUNDO',
      { back: C.cream, edge: C.cream, ink: C.deep, bare: true },
      mast.x + dx * 0.95,
      mast.y + 23.3,
      mast.z + dz * 0.95,
      yaw,
      8.6,
      2.4,
      false,
    )
  yield 'landmarks'
}
