// Main Street, the houses round it, the taxiway bridge and the refinery.
import { SEGUNDO } from '../../../../gp/courses/segundo'
import { type Bag, hash, ink as inkOf, KIND } from '../../mesh'
import { fan, stand, windows } from '../../kit'
import { ball, lathe, pipe, plate, roof } from '../../shapes'
import type { SignStyle } from '../../signs'
import type { Site, Stage } from '../../stage'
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
import { across, anywhere, between, C, type Corner, loft } from './draw'
import { shed } from './airfield'
import { inland } from './ground'
import { parked, FLEET } from './planes'

/** Metres from the middle of the street to the shop fronts. */
const LINE = 16.2

type Shop = {
  s: number
  side: 1 | -1
  w: number
  h: number
  wall: string
  trim: string
  awning: [string, string]
  name: string
  style: SignStyle
  /** What stands on the roof. */
  top: (b: Bag, far: boolean, h: number) => void
}

const neon = (back: string, ink: string): SignStyle => ({
  back,
  edge: ink,
  ink,
  lit: true,
  slim: true,
})

/** One shop: a front with a stepped top, a striped awning and a lit window. */
function shop(b: Bag, far: boolean, o: Shop) {
  const { w, h, wall, trim, awning } = o
  b.box(wall, 0, h / 2, -4, w, h, 8)
  plate(
    b,
    wall,
    [
      [-w / 2, h - 0.2],
      [w / 2, h - 0.2],
      [w / 2, h + 0.7],
      [w * 0.3, h + 0.7],
      [w * 0.3, h + 1.7],
      [-w * 0.3, h + 1.7],
      [-w * 0.3, h + 0.7],
      [-w / 2, h + 0.7],
    ],
    0.16,
    -0.3,
    trim,
  )
  b.box(trim, 0, 0.35, 0.1, w, 0.7, 0.3)
  b.glow = 0.5
  b.box('#ffe9b8', -w * 0.12, 1.75, 0.06, w * 0.62, 1.9, 0.12)
  b.glow = 0
  b.box(trim, w * 0.34, 1.35, 0.1, 1.3, 2.7, 0.2)
  b.glow = 0.4
  b.box('#bfe8ee', w * 0.34, 1.7, 0.2, 0.9, 1.4, 0.06)
  b.glow = 0
  const n = far ? 4 : Math.round(w)
  for (let i = 0; i < n; i++)
    b.box(
      awning[i % 2],
      ((i + 0.5) / n - 0.5) * w * 0.94,
      3.15,
      1,
      (w * 0.94) / n,
      0.12,
      2,
      { x: 0.32 },
    )
  if (!far) {
    // Things in the window.
    for (let i = 0; i < 4; i++) {
      const x = -w * 0.12 + (i - 1.5) * w * 0.14
      b.box(awning[i % 2], x, 1.2, 0.16, 0.5, 0.6 + (i % 3) * 0.24, 0.12)
    }
    b.box('#ffffff', -w * 0.12, 1.75, 0.16, 0.1, 1.9, 0.06)
  }
  o.top(b, far, h + 1.7)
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
    far ? 7 : 12,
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
  const n = far ? 7 : 12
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
    b.tube(c, x, h - 0.4, -0.8, 0.12, x, h + 1.6, -0.8, 0.52, far ? 5 : 8)
    b.tube(c, x, h + 1.6, -0.8, 0.52, x, h + 3.8, -0.8, 0.06, far ? 5 : 8)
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
  const n = far ? 6 : 12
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
  const [n, m] = far ? [10, 5] : [18, 8]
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
    far ? 6 : 10,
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

const SHOPS: Shop[] = [
  {
    s: 17,
    side: -1,
    w: 13,
    h: 6.4,
    wall: '#f0d0a8',
    trim: '#b8431f',
    awning: ['#b8431f', '#ffe3a8'],
    name: 'MUSIC HALL: ORGAN TONIGHT',
    style: neon('#7c2333', '#ffd98a'),
    top: () => {},
  },
  {
    s: 31,
    side: -1,
    w: 10,
    h: 4.8,
    wall: '#7fd0c4',
    trim: '#0f5e63',
    awning: ['#ff8b3d', '#fff6e4'],
    name: 'JET FUEL COFFEE',
    style: neon('#123b40', '#ffc42e'),
    top: cup,
  },
  {
    s: 43,
    side: -1,
    w: 9.4,
    h: 5.4,
    wall: '#fff3dc',
    trim: '#2f7fd0',
    awning: ['#e5382f', '#ffffff'],
    name: 'CREW CUTS',
    style: { slim: true, back: '#1d3f8f', edge: '#ffd24a', ink: '#ffffff' },
    top: pole,
  },
  {
    s: 14,
    side: 1,
    w: 12,
    h: 4.6,
    wall: '#ffb3a0',
    trim: '#8f3f5c',
    awning: ['#ef7fb2', '#fff6e4'],
    name: 'HOLDING PATTERN DONUTS',
    style: neon('#5a1f45', '#ff9ecb'),
    top: donut,
  },
  {
    s: 28,
    side: 1,
    w: 11,
    h: 5.2,
    wall: '#9fdcf0',
    trim: '#1f5f8f',
    awning: ['#ffc42e', '#fff6e4'],
    name: 'WAX & WINGS SURF SHOP',
    style: { slim: true, back: '#ffc42e', edge: '#1f5f8f', ink: '#1f5f8f' },
    top: boards,
  },
  {
    s: 41,
    side: 1,
    w: 10,
    h: 5.8,
    wall: '#ffe08a',
    trim: '#d9551f',
    awning: ['#1fa7a0', '#fff6e4'],
    name: 'TINY PLANES, BIG PLANS',
    style: neon('#8f2f1f', '#fff0b0'),
    top: plane(4),
  },
  {
    s: 54,
    side: 1,
    w: 10.6,
    h: 4.8,
    wall: '#c4d9f0',
    trim: '#24508f',
    awning: ['#2f7fd0', '#ffffff'],
    name: 'AIR MAIL ONLY',
    style: { slim: true, back: '#1d3f8f', edge: '#ffd24a', ink: '#ffffff' },
    top: letterbox,
  },
  {
    s: 68,
    side: 1,
    w: 9.6,
    h: 5,
    wall: '#ffd9e6',
    trim: '#d8527f',
    awning: ['#ff8fb8', '#ffffff'],
    name: 'SOFT LANDINGS',
    style: neon('#7a2f55', '#ffe1ee'),
    top: cone,
  },
]

function shops(stage: Stage) {
  for (const o of SHOPS) {
    const at = stage.site(o.s, o.side * LINE, stage.sample(o.s).y + 0.02)
    stage.stand(at, (b, far) => shop(b, far, o))
    stage.letter(at, o.name, o.h - 0.55, 0.36, o.w * 0.92, 1.5, o.style)
    stage.land.cast(at.x + o.side * 4, at.z, o.w * 0.6, 5, 0.35)
    const look = o.style
    stage.lamp(
      stage.site(o.s, o.side * (LINE - 2), stage.sample(o.s).y),
      typeof look === 'object' && look.lit ? look.ink : '#ffd9a0',
      10,
      1.4,
      4.4,
    )
  }
  // The marquee of the music hall.
  const hall = stage.site(17, -LINE, stage.sample(17).y)
  stage.stand(hall, (b, far) => {
    b.box('#b8431f', 0, 3.5, 1.4, 11, 0.9, 2.8)
    b.box('#ffd98a', 0, 7, 0.5, 1.5, 7, 1)
    if (far) return
    b.glow = 1
    for (let i = 0; i < 16; i++)
      b.lump('#fff3b8', -5.2 + i * 0.69, 3.5, 2.9, 0.17, 0.17, 0.17, i)
    for (let i = 0; i < 8; i++)
      b.lump('#fff3b8', 0, 4.2 + i * 0.8, 1.1, 0.17, 0.17, 0.17, i)
    b.glow = 0
    // Pipes of the organ on the roof.
    for (let i = 0; i < 9; i++) {
      const h = 2 + Math.abs(i - 4) * -0.36 + 1.6
      b.tube(
        '#d9b04a',
        -3.6 + i * 0.9,
        7,
        -2,
        0.34,
        -3.6 + i * 0.9,
        7 + h,
        -2,
        0.34,
        7,
      )
    }
  })
}

/** Two people who are always glad to see somebody. */
export function host(b: Bag, x: number, z: number, who: 'steve' | 'mary') {
  const steve = who === 'steve'
  b.phase = steve ? 0.2 : 0.7
  b.cheer = 0.3
  b.box(steve ? '#5b6f8f' : '#2f8f8a', x, 0.5, z, 0.5, 1, 0.34)
  b.box(steve ? '#ff8b3d' : '#ffc42e', x, 1.4, z, 0.74, 0.86, 0.46)
  b.box('#f3d2b0', x, 2.06, z, 0.5, 0.52, 0.48)
  b.box(steve ? '#c9ccd2' : '#d9b06a', x, 2.38, z - 0.05, 0.58, 0.24, 0.58)
  if (!steve) b.box('#d9b06a', x, 2.05, z - 0.26, 0.6, 0.7, 0.14)
  else {
    b.box('#c9ccd2', x, 1.9, z + 0.24, 0.3, 0.1, 0.06)
    // A pilot's cap from a jumble sale.
    b.box('#24406b', x, 2.52, z, 0.66, 0.2, 0.66)
    b.box('#20262f', x, 2.44, z + 0.4, 0.5, 0.06, 0.26)
  }
  for (const s of [-1, 1])
    b.box('#1d2333', x + s * 0.12, 2.1, z + 0.25, 0.07, 0.1, 0.03)
  b.box('#f3d2b0', x + 0.56, 2.2, z, 0.18, 1, 0.18, { z: -0.45 })
  b.box('#f3d2b0', x - 0.5, 1.4, z, 0.18, 0.8, 0.18, { z: 0.2 })
  b.cheer = 0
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
  host(b, 1.9, 2.2, 'steve')
  host(b, 3.4, 2.1, 'mary')
  b.rework(up, (v) => v.setY(v.y + 0.6))
}

function layover(stage: Stage) {
  const at = stage.site(65, -LINE - 1.6, stage.sample(65).y)
  stage.stand(at, lounge)
  stage.land.cast(at.x, at.z, 11, 5, 0.4)
  stage.lamp(
    stage.site(65, -LINE + 2, stage.sample(65).y),
    '#ff8fc0',
    13,
    1.7,
    5,
  )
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

/** The small plane that has stood on its pole since the town was young. */
export function island(stage: Stage) {
  const [s0, s1] = [54, 72]
  const half = (s: number) =>
    2 *
    Math.sqrt(
      Math.max(0.02, Math.min(1, (s - s0) / 3) * Math.min(1, (s1 - s) / 3)),
    )
  loft(
    stage,
    s0,
    s1,
    2,
    (s) => {
      const w = half(s)
      return [
        [-w, 0],
        [-w + 0.1, 0.5],
        [-w * 0.8, 0.56],
        [0, 0.95],
        [w * 0.8, 0.56],
        [w - 0.1, 0.5],
        [w, 0],
      ] as Corner[]
    },
    (i, k) =>
      i === 0 || i === 5
        ? { color: k % 2 ? C.orange : C.cream }
        : i === 1 || i === 4
          ? { color: C.cream }
          : { color: k % 2 ? '#7fb04f' : '#8bba58', kind: KIND.leaf },
  )
  stage.stand(across(stage, 64.5, 0, 0.6), (b, far) => {
    b.tube('#dfe5ea', 0, 0, 0, 0.7, 0, 4.4, 0.4, 0.3, far ? 6 : 10)
    lathe(
      b,
      C.teal,
      0,
      0,
      0,
      [
        [1.4, 0],
        [1.2, 0.5],
        [0.8, 0.8],
      ],
      far ? 6 : 10,
    )
    // A stubby racer with a propeller, nose up toward the airport.
    const from = b.pos.length
    lathe(
      b,
      (j) => (j === 1 ? '#ffd24a' : '#e5382f'),
      0,
      0,
      0,
      [
        [0.02, -3.4],
        [0.5, -2.8],
        [0.95, 0],
        [1.1, 1.7],
        [0.9, 2.2],
        [0.3, 2.4],
      ],
      far ? 7 : 12,
    )
    b.rework(from, (v) => v.set(v.x, v.z * 1.06 + 5.6, -v.y))
    b.box('#ffd24a', 0, 5.5, -0.7, 9, 0.24, 1.7)
    b.box('#e5382f', 0, 5.7, 2.8, 3, 0.16, 0.9)
    b.box('#e5382f', 0, 6.4, 2.9, 0.18, 1.5, 0.9)
    b.lump('#9fe0ea', 0, 6.6, 0, 0.5, 0.5, 0.8, 1)
    b.box('#20262f', 0, 5.6, -2.5, 0.3, 2.8, 0.1, { z: 0.6 })
    const tail = b.pos.length
    void tail
    if (!far)
      for (let i = 0; i < 9; i++) {
        const z = -7 + i * 1.8
        b.lump(
          ['#ff6f91', '#ffd23f', '#ffffff', '#ff8a3d'][i % 4],
          i % 2 ? 0.9 : -0.9,
          0.3,
          z,
          0.4,
          0.34,
          0.4,
          i,
        )
      }
  })
  const at = across(stage, 56.4, 0, 2.2)
  stage.signs.add(
    'KEEP LEFT. OR RIGHT.',
    { slim: true, back: '#ffc42e', edge: '#262b34', ink: '#262b34' },
    at.x,
    at.y,
    at.z,
    at.yaw,
    3.6,
    1.1,
  )
}

/** A restaurant that landed here in 1961 and liked it. */
function saucer(b: Bag, far: boolean) {
  const n = far ? 10 : 20
  // Two great arches cross over it.
  for (const turn of [0.5, 0.5 + Math.PI / 2]) {
    const pts = Array.from({ length: far ? 9 : 17 }, (_, i, a = 0) => {
      a = Math.PI * (i / (far ? 8 : 16))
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
      far ? 4 : 6,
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
  const n = far ? 8 : 14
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
      5,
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
    const px = x + Math.cos(turn) * 7.4
    const pz = z + Math.sin(turn) * 7.4
    const tree = anywhere(stage, px, null, pz)
    if (hash(seed * 5) > 0.45)
      stage.stand(tree, (b, far) => palm(b, far, 7 + hash(seed) * 5, seed))
    else
      stage.stand(tree, (b, far) => broadleaf(b, far, 5 + hash(seed) * 2, seed))
    if (hash(seed * 7) > 0.4)
      stage.stand(
        {
          ...anywhere(
            stage,
            x - Math.sin(turn) * 8.4 + Math.cos(turn) * 3,
            null,
            z + Math.cos(turn) * 8.4 + Math.sin(turn) * 3,
          ),
          yaw: turn + Math.PI / 2,
        },
        (b, far) =>
          // Nobody can see a parked car from the next street.
          (far && stage.land.nearest(x, z).d > 40) ||
          car(
            b,
            far,
            ['#e5382f', '#2f7fd0', '#ffc42e', '#6fd0c4', '#fff3dc'][seed % 5],
            looks[seed % 5],
          ),
      )
  }
  const hangars = [
    ...[-1, 1].map((side) => {
      const h = across(stage, SEGUNDO.bridge, side * (TAXI.reach + 18))
      return [h.x, h.z, 34] as const
    }),
    [-57, -45, 36] as const,
  ]
  let seed = 1
  for (const [x0, x1, zs] of [
    [38, 160, [-84, -20, 14, 48]],
    [-104, -36, [2, 34]],
  ] as const)
    for (const z of zs) {
      for (let x = x0; x <= x1; x += 17) {
        seed++
        // The saucer needs its lawn, and the hangars theirs.
        if (Math.hypot(x - 66, z + 48) < 27) continue
        if (hangars.some(([hx, hz, r]) => Math.hypot(x - hx, z - hz) < r))
          continue
        if (stage.land.nearest(x, z).d < 16) continue
        lot(x, z, seed % 2 ? 0 : Math.PI, seed)
      }
      yield 'street of homes'
    }
}

/** Palms, lamps, benches and cars along the pavement. */
function* kerbside(stage: Stage) {
  for (const [s, lat, tall] of [
    [6, -13.6, 11],
    [6, 13.6, 10],
    [24, -13.6, 12],
    [22, 13.6, 11],
    [50, -13.6, 11],
    [48, 13.6, 13],
    [80, -14.6, 12],
    [82, 14.4, 11],
    [94, -15, 9],
    [96, 15.4, 9],
    [1290, 14, 11],
    [1272, -14, 12],
    [1256, 14.4, 10],
  ]) {
    const at = stage.site(s, lat)
    stage.stand(at, (b, far) =>
      palm(b, far, tall, Math.round(Math.abs(s + lat))),
    )
    stage.land.cast(at.x, at.z, 2.6, 8, 0.3)
  }
  yield 'palms'
  for (const [s, side] of [
    [12, 1],
    [36, -1],
    [36, 1],
    [60, 1],
    [76, 1],
    [90, -1],
    [1284, -1],
    [1264, 1],
    [1250, -1],
  ]) {
    const at = stage.site(s, side * 12, stage.sample(s).y)
    stage.stand(at, (b, far) => streetLamp(b, far, C.deep, 6, 1.6))
    stage.lamp(at, '#ffc27a', 17, 1.1, 5)
  }
  const looks: CarLook[] = ['fifties', 'beetle', 'pickup', 'van']
  for (const [s, lat, n] of [
    [80, 16, 0],
    [86.4, 16, 1],
    [92.8, 16, 0],
    [84, -17, 2],
    [91, -17, 3],
  ]) {
    const at = stage.site(s, lat, stage.sample(s).y)
    // Taxis wait by the terminal. All of them are off duty.
    stage.stand(
      at,
      (b, far) => {
        car(b, far, lat > 0 ? '#ffc42e' : '#6fd0c4', looks[n % 4])
        if (lat > 0) {
          b.glow = 0.8
          b.box('#fff6d8', 0, 1.9, 0, 0.9, 0.36, 0.4)
          b.glow = 0
        }
      },
      1.05,
      Math.PI / 2,
    )
  }
  stage.notice(
    98,
    14.4,
    'TAXIS: ALL OFF DUTY',
    5,
    1.2,
    { slim: true, back: '#ffc531', edge: '#1d2333', ink: '#1d2333' },
    3,
  )
  for (const [s, side] of [
    [38, -1],
    [35, 1],
    [61, 1],
  ])
    stage.stand(stage.site(s, side * 14.4, stage.sample(s).y), (b) => bench(b))
  for (const [s, side, c] of [
    [28, -1, '#ff8b3d'],
    [33.5, -1, '#1fa7a0'],
    [11, 1, '#ff8fb8'],
    [17, 1, '#ffc42e'],
  ] as const)
    stage.stand(stage.site(s, side * 14.6, stage.sample(s).y), (b, far) => {
      umbrella(b, far, c)
      b.box('#fffaf0', 0, 0.85, 0, 1.2, 0.1, 1.2)
      fan(b, 1, 0, 0.2, s * 3, far)
    })
  for (const [s, lat, many] of [
    [40, -13.2, 5],
    [22, -13, 6],
    [44, 13.2, 6],
    [56, 13, 4],
    [72, 13.4, 5],
    [76, -14, 5],
  ])
    crowd(stage, s, lat, many)
  // Flags across the street, high enough for a jumping kart.
  for (const s of [22, 46])
    stage.stand(across(stage, s, 0), (b) =>
      bunting(b, [-13.4, 8.4, 0], [13.4, 8.4, 0], {
        n: 22,
        size: 0.8,
        sag: 0.9,
      }),
    )
}

function grid(stage: Stage) {
  for (const [s, lat] of [
    [1286, -19.4],
    [1268, 19.6],
    [1286, 19.6],
  ]) {
    const at = stage.site(s, lat, stage.sample(s).y)
    const base = s * 1.7 + lat
    stage.stand(at, (b, far) => {
      stand(b, far)
      for (let row = 0; row < 4; row++)
        for (let k = 0; k < 8; k++) {
          if (far && (k + row) % 2) continue
          fan(
            b,
            (k - 3.5) * 1.5 + hash(base + k + row) * 0.4,
            0.5 + row * 0.5,
            -row * 0.95,
            base + row * 9 + k,
            far,
          )
        }
    })
    stage.land.cast(at.x, at.z, 7, 4, 0.4)
  }
  stage.over(0, 'JETSTREAM GP', 'check', 7.6, 14, 2.9, C.teal)
  stage.lamp(across(stage, 1296, 0), '#fff0cc', 18, 1.3, 8)
  stage.signs.add(
    'ARRIVALS ARE ALSO DEPARTURES',
    { slim: true, back: '#141a24', edge: C.orange, ink: '#ffb52e', lit: true },
    stage.sample(0).x,
    stage.sample(0).y + 10.2,
    stage.sample(0).z,
    0,
    11,
    1.5,
  )
}

// ---- The bridge -------------------------------------------------------------

/** The level taxiway over the last bend: its two ends and its height. */
export const TAXI = { reach: 58, y: 19.3, half: 12 }

function bridge(stage: Stage) {
  const { bridge: S } = SEGUNDO
  const p = between(stage, S)
  const up = TAXI.y - p.y
  const at = across(stage, S, 0, up)
  const { reach: far0, half } = TAXI
  const n = 12
  for (let i = 0; i < n; i++) {
    const x0 = -far0 - 6 + ((far0 * 2 + 12) * i) / n
    const w = (far0 * 2 + 12) / n
    const x = x0 + w / 2
    const site: Site = { ...across(stage, S, x, up), s: S + (x < -20 ? 14 : 0) }
    stage.stand(site, (b) => {
      b.box('#e9e4d6', 0, -0.9, 0, w, 1.6, half * 2)
      b.box('#5f6670', 0, 0, 0, w, 0.14, half * 2 - 0.6)
      b.box(C.yellow, 0, 0.09, 0, w * 0.6, 0.06, 0.5)
      for (const z of [-1, 1]) {
        b.box(C.orange, 0, -0.5, z * (half + 0.1), w, 1.1, 0.5)
        b.box(C.cream, 0, 0.7, z * (half - 0.2), w, 1, 0.3)
        b.glow = 1
        b.box('#4a8dff', 0, 1.36, z * (half - 0.2), 0.5, 0.4, 0.5)
        b.glow = 0
      }
    })
  }
  // Drivers see its belly, so that wears the stripes of the old airline.
  const belly = ['#ffc42e', '#ff8b3d', '#e5562f', '#1fa7a0', '#fff0d2']
  for (let i = 0; i < 20; i++) {
    const x = -19 + i * 2
    stage.stand(across(stage, S, x, up), (b) => {
      b.kind = KIND.room
      b.glow = 0.36
      b.box(belly[Math.floor(i / 2) % 5], 0, -1.78, 0, 2.02, 0.14, half * 2)
      b.kind = KIND.plain
      b.glow = 1
      if (i % 5 === 2)
        for (const z of [-7, 0, 7])
          b.box('#fff0c0', 0, -1.92, z, 1.1, 0.14, 1.1, { y: 0.8 })
      b.glow = 0
    })
  }
  for (const x of [-9, 0, 9])
    stage.lamp(across(stage, S, x), '#ffd9a0', 13, 1.3, 5)
  // Legs keep clear of the road.
  for (const x of [-46, -30, -14.6, 14.6, 30, 46])
    for (const z of [-8, 8]) {
      const q = across(stage, S - z, 0)
      void q
      const site = across(stage, S, x)
      const foot = {
        x: site.x - Math.sin(p.yaw) * -z,
        z: site.z + Math.cos(p.yaw) * -z,
      }
      if (stage.land.nearest(foot.x, foot.z).d < 1.6) continue
      const g = stage.land.height(foot.x, foot.z)
      const tall = TAXI.y - 1.6 - g + 0.6
      stage.stand(
        { ...anywhere(stage, foot.x, g - 0.6, foot.z, p.yaw) },
        (b, dim) => {
          b.tube('#dcd6c6', 0, 0, 0, 1, 0, tall, 0, 0.8, dim ? 5 : 9)
          b.box(C.orange, 0, tall - 0.5, 0, 2.6, 1, 2.6)
        },
      )
    }
  const face = {
    x: p.x - Math.sin(p.yaw) * (half + 0.5),
    z: p.z + Math.cos(p.yaw) * (half + 0.5),
    yaw: p.yaw,
  }
  stage.signs.add(
    'JETS HAVE RIGHT OF WAY. AND LEFT.',
    { slim: true, back: '#262b34', edge: '#ffc42e', ink: '#ffc42e', lit: true },
    face.x,
    TAXI.y - 0.6,
    face.z,
    face.yaw,
    16,
    1.9,
  )
  void at
  for (const side of [-1, 1]) {
    const end = across(stage, S, side * far0, up + 0.05)
    const g = stage.land.height(end.x, end.z)
    // The shed's mouth is on +z, toward the bridge.
    stage.stand(
      {
        ...end,
        yaw: p.yaw + (side * Math.PI) / 2,
        s: side < 0 ? 1264 : S - 30,
      },
      (b, dim) => shed(b, dim, Math.max(4, TAXI.y - g + 5)),
      0.86,
    )
  }
}

/** Tanks, towers and one friendly flame, lit like a fairground at night. */
function refinery(stage: Stage) {
  const site = anywhere(stage, 150, 11, 132)
  stage.stand({ ...site, s: 1180 }, (b, far) => {
    const n = far ? 6 : 10
    for (const [x, z, h, r, c] of [
      [-30, 0, 26, 1.8, '#dfe5ea'],
      [-24, 8, 34, 1.5, '#f7f3e8'],
      [-17, -4, 20, 2.4, '#c9d2d9'],
      [-8, 6, 30, 1.6, '#dfe5ea'],
      [4, 0, 40, 1.4, '#f7f3e8'],
      [12, 9, 24, 2, '#c9d2d9'],
    ] as const) {
      b.tube(c, x, 0, z, r, x, h, z, r * 0.8, n)
      for (let k = 1; k < 5; k++) {
        b.box(C.orange, x, (h * k) / 5, z, r * 2.6, 0.3, r * 2.6)
        b.glow = 1
        b.lump(
          '#ffe9a8',
          x - r * 1.2,
          (h * k) / 5 + 0.6,
          z - r,
          0.42,
          0.42,
          0.42,
          k,
        )
        b.lump(
          '#ffe9a8',
          x + r * 1.2,
          (h * k) / 5 + 0.6,
          z + r,
          0.42,
          0.42,
          0.42,
          k,
        )
        b.glow = 0
      }
    }
    for (const [x, z] of [
      [-46, 4],
      [-62, -2],
      [-54, 18],
      [28, 2],
      [44, 10],
    ]) {
      b.tube('#f7f3e8', x, 0, z, 7, x, 8, z, 7, far ? 8 : 14)
      b.tube(C.teal, x, 6.4, z, 7.1, x, 7.2, z, 7.1, far ? 8 : 14, false)
    }
    for (const y of [5, 9, 14])
      b.tube('#aeb9c4', -34, y, 2, 0.5, 14, y, 2, 0.5, 5)
    // Red and white: the tall one.
    for (let i = 0; i < 6; i++)
      b.tube(
        i % 2 ? '#ffffff' : '#e5382f',
        20,
        i * 9,
        -6,
        2 - i * 0.14,
        20,
        i * 9 + 9,
        -6,
        1.86 - i * 0.14,
        n,
      )
    b.glow = 1
    b.sway = 0.3
    b.cone('#ffb04a', 4, 40, 0, 1.2, 5, 6)
    b.sway = 0
    b.lump('#ff3b2f', 20, 54.6, -6, 0.8, 0.8, 0.8, 1)
    b.glow = 0
  })
}

export function* town(stage: Stage) {
  shops(stage)
  yield 'shops'
  layover(stage)
  yield 'layover'
  yield* kerbside(stage)
  yield 'kerbside'
  grid(stage)
  yield 'grid'
  yield* homes(stage)
  yield 'homes'
  bridge(stage)
  yield 'bridge'
  refinery(stage)
  yield 'refinery'
  const sauce = anywhere(stage, 66, null, -48)
  stage.stand(sauce, saucer)
  stage.lamp(sauce, '#ff9a5a', 34, 1.6, 9)
  stage.land.cast(sauce.x, sauce.z, 12, 12, 0.35)
  const tank = { ...anywhere(stage, -46, null, 14), s: 1282 }
  stage.stand(tank, waterTower)
  for (const [yaw, dx, dz] of [
    [0, 0, 6.6],
    [Math.PI / 4, -4.7, 4.7],
  ])
    stage.signs.add(
      'EL SEGUNDO',
      { back: C.cream, edge: C.cream, ink: C.deep, bare: true },
      tank.x + dx * 0.95,
      tank.y + 23.3,
      tank.z + dz * 0.95,
      yaw,
      8.6,
      2.4,
      false,
    )
}
