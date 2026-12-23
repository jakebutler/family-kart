// Main Street: shops with something giant on every roof, and who lives above.
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hoop, lathe, pipe, plate, roof } from '../../shapes'
import { bench, umbrella } from '../../town'
import {
  awning,
  basket,
  card,
  CREAM,
  door,
  folk,
  footing,
  GOLD,
  hip,
  pane,
  panes,
  RED,
  sub,
  tub,
  WARM,
} from './parts'
import { clock } from './station'

export type Shop = {
  sign: string
  back: string
  wall: string
  kind?: number
  trim: string
  awn: [string, string]
  h: number
  w?: number
  /** The shape of the front above the roof. */
  top: 'flat' | 'false' | 'step' | 'gable' | 'round'
  door: string
  /** What stands on the roof, and what stands on the pavement. */
  giant: (b: Bag, far: boolean) => void
  wares?: (b: Bag) => void
}

const DEEP = 7

export function shop(b: Bag, far: boolean, o: Shop, seed: number) {
  const { h, w = 9, wall, trim, kind = KIND.brick } = o
  const front = DEEP / 2
  footing(b, w + 0.1, DEEP + 0.1, 3)
  b.kind = kind
  b.box(wall, 0, h / 2, 0, w, h, DEEP)
  if (o.top === 'false') b.box(wall, 0, h + 0.7, front - 0.3, w, 1.6, 0.6)
  if (o.top === 'step') {
    b.box(wall, 0, h + 0.6, front - 0.3, w * 0.72, 1.4, 0.6)
    b.box(wall, 0, h + 1.5, front - 0.3, w * 0.4, 1, 0.6)
  }
  b.kind = KIND.plain
  if (o.top === 'round')
    plate(
      b,
      wall,
      Array.from(
        { length: far ? 6 : 13 },
        (_, i, n = far ? 5 : 12) =>
          [
            Math.cos((i / n) * Math.PI) * w * 0.34,
            h + 0.3 + Math.sin((i / n) * Math.PI) * 1.5,
          ] as const,
      ),
      front - 0.5,
      front - 0.05,
      trim,
    )
  if (o.top === 'gable') roof(b, trim, h, w, DEEP, 2.6, wall, 0.6)
  else {
    b.box(trim, 0, h + 0.1, 0, w + 0.5, 0.36, DEEP + 0.6)
    if (o.top === 'false') b.box(trim, 0, h + 1.6, front - 0.3, w + 0.5, 0.3, 1)
    if (o.top === 'step') {
      b.box(trim, 0, h + 1.34, front - 0.3, w * 0.72 + 0.4, 0.2, 0.9)
      b.box(trim, 0, h + 2.1, front - 0.3, w * 0.4 + 0.4, 0.24, 0.9)
    }
    if (!far)
      for (let i = 0; i < 6; i++)
        b.box(
          trim,
          -w / 2 + 0.6 + (i * (w - 1.2)) / 5,
          h - 0.24,
          front + 0.14,
          0.24,
          0.42,
          0.34,
        )
  }
  // Shop windows on both sides of the door.
  const wide = w / 2 - 1.5
  for (const s of [-1, 1]) {
    const x = s * (1 + wide / 2 + 0.2)
    if (!far) b.box(trim, x, 0.42, front + 0.06, wide + 0.3, 0.7, 0.16)
    pane(b, x, 1.78, front, wide, 1.9, seed + s, {
      frame: far ? '' : trim,
      bars: 1,
    })
  }
  door(b, o.door, 0, 0.1, front, far, 1.3, 2.5, trim)
  awning(b, ...o.awn, 0, 3.6, front + 0.05, w - 0.5, 1.7, far)
  if (h >= 7)
    panes(
      b,
      -w / 2 + 1.5,
      w / 2 - 1.5,
      3,
      h - 1.5,
      front,
      1.1,
      1.5,
      seed + 9,
      far,
      trim,
    )
  if (!far) {
    for (const s of [-1, 1])
      basket(b, s * (w / 2 - 0.3), 2.4, front + 1.3, seed + s)
    o.wares?.(b)
  }
  sub(
    b,
    0,
    h + (o.top === 'gable' ? 2.7 : 0.3),
    0.6,
    0,
    () => o.giant(b, far),
    1.15,
  )
}

// ---- Giants for the roofs -------------------------------------------------

const giants = {
  pie(b: Bag, far: boolean) {
    const n = far ? 8 : 16
    lathe(
      b,
      (j) => ['#c4ccd4', '#e0a552', '#f0c072', '#c9762f'][j],
      0,
      0.2,
      0,
      [
        [1.5, 0],
        [2.3, 0.9],
        [2.5, 1.2],
        [2.1, 1.5],
        [0, 1.9],
      ],
      n,
    )
    if (far) return
    for (let i = 0; i < 5; i++) {
      b.box(
        '#f0c072',
        -1.4 + i * 0.7,
        1.78,
        0,
        0.3,
        0.16,
        3.9 - Math.abs(i - 2) * 0.7,
      )
      b.box(
        '#f0c072',
        0,
        1.84,
        -1.4 + i * 0.7,
        3.9 - Math.abs(i - 2) * 0.7,
        0.16,
        0.3,
      )
    }
    for (let i = 0; i < 9; i++)
      ball(
        b,
        '#8f1f3a',
        Math.cos(i * 2.4) * (0.4 + i * 0.15),
        1.8,
        Math.sin(i * 2.4) * (0.4 + i * 0.15),
        0.2,
        0.2,
        6,
        4,
      )
  },
  wrench(b: Bag, far: boolean) {
    b.kind = KIND.metal
    sub(b, 0, 2, 0, 0, () => {
      const from = b.pos.length
      b.box('#c4ccd4', 0, 0, 0, 0.8, 4.6, 0.5)
      for (const [x, y, z] of [
        [-0.62, 2.8, 0.45],
        [0.62, 2.8, -0.45],
        [-0.36, 2.2, 0],
        [0.36, 2.2, 0],
      ])
        b.box('#c4ccd4', x, y, 0, 0.62, 1.3, 0.56, { z })
      sub(b, 0, -2.7, 0, Math.PI / 2, () =>
        hoop(b, '#c4ccd4', 0, 0, 0, 0.9, 0.42, 0.5, far ? 7 : 12),
      )
      b.rework(from, (v) =>
        v.set(v.x * 0.8 - v.y * 0.6, v.y * 0.8 + v.x * 0.6 + 0.9, v.z),
      )
    })
    b.kind = KIND.plain
  },
  boot(b: Bag, far: boolean) {
    // One left boot, size 47.
    lathe(
      b,
      (j) => (j === 2 ? RED : '#9a5a32'),
      -0.7,
      0.7,
      0,
      [
        [1, 0],
        [0.95, 2.2],
        [1.15, 2.3],
        [1.15, 2.9],
      ],
      far ? 7 : 12,
    )
    b.lump('#9a5a32', 0.7, 1.1, 0, 1.6, 1, 1, 3, far ? 0 : 1)
    b.box('#5d3520', 0.2, 0.36, 0, 4, 0.5, 2)
    if (!far)
      for (let i = 0; i < 4; i++)
        b.box(CREAM, 0.25 - i * 0.02, 1.7 + i * 0.4, 0, 0.12, 0.1, 1.2, {
          z: 0.5,
        })
  },
  acorn(b: Bag, far: boolean) {
    const n = far ? 7 : 12
    lathe(
      b,
      '#c98d3f',
      0,
      0,
      0,
      [
        [0.05, 0],
        [1.2, 1.1],
        [1.3, 1.9],
      ],
      n,
    )
    lathe(
      b,
      '#7a4a2a',
      0,
      1.8,
      0,
      [
        [1.62, 0],
        [1.5, 0.5],
        [0.8, 1],
        [0.12, 1.1],
        [0.1, 1.6],
      ],
      n,
    )
    // A squirrel guards it.
    if (far) return
    b.lump('#c2683a', 1.9, 0.6, 0.2, 0.42, 0.6, 0.4, 1)
    ball(b, '#c2683a', 1.9, 1.36, 0.36, 0.34, 0.32, 7, 5)
    b.lump('#a5522c', 2.4, 1.1, -0.2, 0.3, 0.9, 0.3, 3)
    for (const s of [-1, 1]) {
      b.box('#1d2333', 1.9 + s * 0.13, 1.42, 0.68, 0.08, 0.1, 0.05)
      b.box('#8f4524', 1.9 + s * 0.18, 1.74, 0.34, 0.1, 0.2, 0.08)
    }
  },
  cone(b: Bag, far: boolean) {
    const n = far ? 7 : 12
    lathe(
      b,
      (_, k) => (k % 2 ? '#e2a552' : '#cf9040'),
      0,
      0,
      0,
      [
        [0.1, 0],
        [1.1, 2.6],
      ],
      n,
    )
    ball(b, '#ff9ec2', 0, 3, 0, 1.24, 1.1, n, 6)
    ball(b, '#fff3dc', 0.1, 4.3, 0, 1, 0.9, n, 6)
    ball(b, '#8fd6b0', 0, 5.4, 0, 0.8, 0.7, n, 6)
    ball(b, RED, 0, 6.2, 0, 0.3, 0.3, 7, 5)
  },
  train(b: Bag, far: boolean) {
    // A wooden toy engine with bright wheels.
    b.kind = KIND.wood
    b.box('#ffc531', 0, 0.7, 0, 4.4, 0.5, 1.7)
    b.box(RED, -1.2, 1.9, 0, 1.6, 2, 1.7)
    b.box('#2f7fd0', -1.2, 3, 0, 2.1, 0.34, 2.1)
    b.kind = KIND.plain
    b.tube('#36a657', -0.4, 1.6, 0, 0.75, 2, 1.6, 0, 0.75, far ? 7 : 12)
    lathe(
      b,
      RED,
      1.3,
      2.2,
      0,
      [
        [0.24, 0],
        [0.24, 0.7],
        [0.5, 1.2],
      ],
      8,
    )
    for (const x of [-1.4, 0, 1.4])
      for (const s of [-1, 1])
        b.tube(
          x ? '#7a55c4' : RED,
          x,
          0.6,
          s * 0.86,
          0.6,
          x,
          0.6,
          s * 1.1,
          0.6,
          far ? 7 : 12,
        )
  },
  umbrella(b: Bag, far: boolean) {
    sub(b, 0, 0, 0, 0, () => umbrella(b, far, '#2f7fd0', GOLD, 0, 0, 2.6), 1.5)
    if (far) return
    // It rains only below the umbrella.
    b.glow = 0.2
    for (let i = 0; i < 10; i++)
      b.lump(
        '#8fd6ff',
        Math.cos(i * 2.4) * (0.5 + i * 0.13),
        0.7 + (i % 4) * 0.55,
        Math.sin(i * 2.4) * (0.5 + i * 0.13),
        0.1,
        0.2,
        0.1,
        i,
      )
    b.glow = 0
  },
  bone(b: Bag, far: boolean) {
    b.box('#f3dcae', 0, 1.6, 0, 3, 0.9, 0.7)
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        ball(
          b,
          '#f3dcae',
          s * 1.8,
          1.6 + t * 0.5,
          0,
          0.72,
          0.68,
          far ? 6 : 10,
          6,
        )
    for (const s of [-1, 1]) b.box('#7d5233', s * 1.1, 0.6, 0, 0.2, 1.3, 0.2)
  },
  cup(b: Bag, far: boolean) {
    const n = far ? 8 : 14
    lathe(
      b,
      (j) => ['#fff8ea', '#fff8ea', '#fff8ea', '#6b4028'][j],
      0,
      0.3,
      0,
      [
        [0.9, 0],
        [1.5, 0.6],
        [1.8, 2.2],
        [1.62, 2.2],
        [0, 1.9],
      ],
      n,
    )
    lathe(
      b,
      '#fff8ea',
      0,
      0,
      0,
      [
        [2.4, 0.2],
        [1, 0.05],
        [0, 0.05],
      ],
      n,
    )
    pipe(
      b,
      '#fff8ea',
      [
        [1.6, 2.1, 0],
        [2.6, 1.9, 0],
        [2.6, 1.1, 0],
        [1.5, 0.9, 0],
      ],
      0.2,
      6,
    )
  },
  masks(b: Bag, far: boolean) {
    // A great film reel.
    b.kind = KIND.metal
    sub(b, 0, 2, 0, Math.PI / 2, () => {
      hoop(b, '#aab4be', 0, 0, 0, 2, 0.4, 0.5, far ? 9 : 16)
      for (let i = 0; i < 5; i++)
        b.box('#c4ccd4', 0, 0, 0, 0.3, 3.4, 0.5, { x: (i * Math.PI) / 5 })
      b.tube('#c4ccd4', -0.3, 0, 0, 0.6, 0.3, 0, 0, 0.6, 8)
    })
    b.kind = KIND.plain
  },
  book(b: Bag, far: boolean) {
    for (const s of [-1, 1]) {
      b.box('#2f7f6a', s * 1.35, 1.7, -0.14, 2.8, 3.2, 0.2, { y: s * -0.3 })
      b.box('#fff8ea', s * 1.3, 1.7, 0.05, 2.5, 2.9, 0.3, { y: s * -0.3 })
      if (!far)
        for (let i = 0; i < 5; i++)
          b.box(
            '#8d93a4',
            s * 1.3,
            2.7 - i * 0.45,
            0.24 + 0.02,
            1.8,
            0.1,
            0.06,
            { y: s * -0.3 },
          )
    }
  },
  pole(b: Bag, far: boolean) {
    const n = far ? 6 : 10
    lathe(
      b,
      (j, k) => ((j + k) % 3 ? '#fff8ea' : (j + k) % 2 ? RED : '#2f7fd0'),
      0,
      0.5,
      0,
      Array.from(
        { length: far ? 4 : 9 },
        (_, i, m = far ? 3 : 8) => [0.7, (i / m) * 3.6] as const,
      ),
      n,
    )
    for (const y of [0.3, 4])
      lathe(
        b,
        GOLD,
        0,
        y,
        0,
        [
          [0.5, 0],
          [0.95, 0.2],
          [0.5, 0.5],
          [0, 0.6],
        ],
        n,
      )
  },
}

const crate = (b: Bag, x: number, z: number, fruit: string) => {
  b.kind = KIND.wood
  b.box('#b98552', x, 0.55, z, 1.1, 0.3, 0.8, { x: 0.3 })
  b.box('#8a5a34', x, 0.3, z - 0.1, 1, 0.5, 0.6)
  b.kind = KIND.plain
  for (let i = 0; i < 6; i++)
    ball(
      b,
      fruit,
      x - 0.34 + (i % 3) * 0.34,
      0.78 - Math.floor(i / 3) * 0.1,
      z - 0.14 + Math.floor(i / 3) * 0.34,
      0.17,
      0.17,
      6,
      4,
    )
}
const table = (b: Bag, x: number, z: number, c: string, seed: number) => {
  umbrella(b, false, c, CREAM, x, z)
  b.tube('#e8edf2', x, 0.74, z, 0.6, x, 0.82, z, 0.6, 9)
  folk(b, x - 0.9, -0.2, z, 1.4, false, {
    top: ['#7a55c4', '#36a657', '#ff8a3d'][seed % 3],
  })
  folk(b, x + 0.9, -0.2, z, -1.4, false, {
    top: ['#2f7fd0', '#ef7fb2', '#ffc531'][seed % 3],
    size: 0.9,
  })
}

/** From the straight round the hairpin to the woods. */
export const SHOPS: Shop[] = [
  {
    sign: "MARY'S PIES",
    back: '#8f2440',
    wall: '#f3c9a8',
    kind: KIND.wood,
    trim: CREAM,
    awn: ['#d8405a', CREAM],
    h: 6.6,
    top: 'round',
    door: '#8f2440',
    giant: giants.pie,
    wares(b) {
      table(b, -2.6, 5.6, '#d8405a', 0)
      for (let i = 0; i < 4; i++)
        lathe(
          b,
          (j) => (j ? '#e0a552' : '#c4ccd4'),
          1.6 + i * 0.62,
          1,
          4.4,
          [
            [0.18, 0],
            [0.28, 0.12],
            [0, 0.22],
          ],
          8,
        )
      b.kind = KIND.wood
      b.box('#b98552', 2.6, 0.5, 4.4, 2.9, 1, 0.7)
      b.kind = KIND.plain
    },
  },
  {
    sign: "STEVE'S FIX-IT",
    back: '#24466b',
    wall: '#a4523c',
    trim: '#d8c8a8',
    awn: ['#24466b', '#ffc531'],
    h: 7,
    top: 'step',
    door: '#24466b',
    giant: giants.wrench,
    wares(b) {
      // The mower he will fix tomorrow, and the wheel left over.
      b.box(RED, -2.8, 0.55, 5, 1.1, 0.4, 1.5)
      for (const x of [-3.3, -2.3])
        for (const z of [4.5, 5.5])
          b.tube('#23283a', x - 0.06, 0.28, z, 0.28, x + 0.06, 0.28, z, 0.28, 8)
      pipe(
        b,
        '#c4ccd4',
        [
          [-3.1, 0.7, 5.6],
          [-3.1, 1.5, 6.4],
          [-2.5, 1.5, 6.4],
          [-2.5, 0.7, 5.6],
        ],
        0.05,
        4,
      )
      sub(b, 2.8, 0.5, 4.4, 0.4, () =>
        hoop(b, '#23283a', 0, 0, 0, 0.5, 0.1, 0.14, 12),
      )
      folk(b, 1.7, 0.1, 5, -0.4, false, { top: '#3f5f8f', hat: '#c9402f' })
    },
  },
  {
    sign: 'BIGFOOT SHOES',
    back: '#5d3520',
    wall: '#8fae6a',
    kind: KIND.wood,
    trim: '#fff3dc',
    awn: ['#5d7f3a', CREAM],
    h: 6,
    top: 'false',
    door: '#5d3520',
    giant: giants.boot,
    wares(b) {
      // The right boot lies waiting for its owner.
      sub(b, -2.8, 0.1, 5, 0.5, () => giants.boot(b, false), 0.42)
      sub(b, 2.6, 0.1, 5.2, 0, () => bench(b))
    },
  },
  {
    sign: 'FIRST NUT BANK',
    back: '#3b4a63',
    wall: '#cfc6b4',
    kind: KIND.rock,
    trim: '#efe7d4',
    awn: ['#3b4a63', '#c9b06a'],
    h: 7.4,
    top: 'gable',
    door: '#7a4a2a',
    giant: giants.acorn,
    wares(b) {
      for (const x of [-4, -1.2, 1.2, 4])
        lathe(
          b,
          '#efe7d4',
          x,
          0,
          4.5,
          [
            [0.5, 0],
            [0.36, 0.3],
            [0.32, 5.4],
            [0.52, 5.8],
          ],
          9,
        )
      b.box('#efe7d4', 0, 6, 4.4, 9.4, 0.5, 1.4)
    },
  },
  {
    sign: 'ELK TRACKS',
    back: '#d8407a',
    wall: '#ffd7e2',
    kind: KIND.stucco,
    trim: '#ffffff',
    awn: ['#ff8fb8', '#ffffff'],
    h: 5.8,
    top: 'round',
    door: '#4fae8c',
    giant: giants.cone,
    wares(b) {
      table(b, -2.8, 5.5, '#ff8fb8', 1)
      table(b, 2.8, 5.8, '#4fae8c', 2)
    },
  },
  {
    sign: 'TOYS & TRAINS',
    back: '#7a2fa0',
    wall: '#ffc94a',
    kind: KIND.wood,
    trim: '#2f7fd0',
    awn: [RED, GOLD],
    h: 7.2,
    top: 'step',
    door: '#36a657',
    giant: giants.train,
    wares(b) {
      for (let i = 0; i < 5; i++) {
        const a = i * 1.9
        ball(
          b,
          [RED, GOLD, '#36a657', '#2f7fd0', '#ff8fc2'][i],
          3 + Math.cos(a) * 0.5,
          2.5 + i * 0.3,
          4.8 + Math.sin(a) * 0.4,
          0.34,
          0.4,
          8,
          6,
        )
        b.tube(
          CREAM,
          3,
          0.8,
          4.8,
          0.015,
          3 + Math.cos(a) * 0.5,
          2.2 + i * 0.3,
          4.8 + Math.sin(a) * 0.4,
          0.015,
          3,
          false,
        )
      }
      folk(b, 3, 0.1, 4.8, 0, false, { top: '#ff8a3d', hat: RED })
      folk(b, 1.9, 0.1, 5.4, 0.8, false, { top: '#36a657', size: 0.66 })
      folk(b, -2.4, 0.1, 5.2, 0.2, false, { top: '#ef7fb2', size: 0.62 })
    },
  },
  {
    sign: 'RAIN CO.',
    back: '#1f4a7a',
    wall: '#5f8fb8',
    trim: '#e9f1f6',
    awn: ['#1f4a7a', '#8fd0ea'],
    h: 6.8,
    top: 'flat',
    door: '#ffc531',
    giant: giants.umbrella,
    wares(b) {
      // Umbrellas by the dozen. One pair of sunglasses, dusty.
      tub(b, '#8a5232', -3, 0.1, 4.8, 0.42, 0.8)
      for (let i = 0; i < 6; i++) {
        const c = [RED, GOLD, '#36a657', '#7a55c4', '#ff8a3d', '#ef7fb2'][i]
        b.tube(
          c,
          -3 + Math.cos(i) * 0.2,
          0.7,
          4.8 + Math.sin(i) * 0.2,
          0.09,
          -3 + Math.cos(i) * 0.5,
          1.7,
          4.8 + Math.sin(i) * 0.5,
          0.04,
          5,
        )
      }
      folk(b, 2.4, 0.1, 5, 0.3, false, { top: GOLD, legs: GOLD, hat: GOLD })
    },
  },
  {
    sign: 'DOG BISCUITS',
    back: '#8a4a1f',
    wall: '#e58a4a',
    kind: KIND.stucco,
    trim: '#fff3dc',
    awn: ['#8a4a1f', '#ffd98a'],
    h: 5.6,
    top: 'round',
    door: '#2f7f6a',
    giant: giants.bone,
    wares(b) {
      b.box('#2f7f6a', 2.8, 0.3, 4.8, 1, 0.4, 0.7)
      crate(b, -2.8, 4.8, '#d9a552')
    },
  },
  {
    sign: 'MOVIES',
    back: '#1b1230',
    wall: '#6d3f8f',
    kind: KIND.stucco,
    trim: '#ffd24a',
    awn: [RED, '#ffd24a'],
    h: 8,
    top: 'step',
    door: '#ffd24a',
    giant: giants.masks,
  },
  {
    sign: 'BEARDS & TRIMS',
    back: '#a02a2a',
    wall: '#d9e4d4',
    kind: KIND.wood,
    trim: '#a02a2a',
    awn: ['#2f7fd0', '#ffffff'],
    h: 6,
    top: 'false',
    door: '#2f7fd0',
    giant: giants.pole,
    wares(b) {
      sub(b, -2.8, 0.1, 5, 0, () => bench(b, '#a02a2a'))
      folk(b, 2.4, 0.1, 5, 0, false, { top: '#ffffff', hat: '' })
    },
  },
  {
    sign: 'COFFEE',
    back: '#3a2418',
    wall: '#7f9f8a',
    trim: '#f3dcae',
    awn: ['#3a2418', '#f3dcae'],
    h: 6.6,
    top: 'flat',
    door: '#c9402f',
    giant: giants.cup,
    wares(b) {
      table(b, -2.7, 5.5, '#3a2418', 1)
      table(b, 2.7, 5.5, '#c9402f', 0)
    },
  },
]

/** The town hall, with a tower that can be seen from the starting grid. */
export function hall(b: Bag, far: boolean) {
  footing(b, 18, 9.4, 3)
  b.kind = KIND.brick
  b.box('#b5583c', 0, 3.6, 0, 17, 7.2, 8.6)
  b.kind = KIND.plain
  b.box('#efe2c4', 0, 3.7, 0, 17.3, 0.3, 8.9)
  hip(b, '#4a6f7f', 7.4, 17, 8.6, 3.6, { over: 0.8 })
  // The porch.
  if (!far)
    for (const x of [-3, -1.2, 1.2, 3])
      lathe(
        b,
        '#fff6e2',
        x,
        0.4,
        6,
        [
          [0.42, 0],
          [0.32, 0.3],
          [0.28, 3.8],
          [0.44, 4.1],
        ],
        9,
      )
  b.box('#d8c8a8', 0, 0.1, 5.4, 8.4, 0.6, 3)
  sub(b, 0, 0, 4.3, 0, () => roof(b, '#4a6f7f', 4.8, 8, 3.6, 2, '#efe2c4', 0.3))
  // The tower stands over the door.
  b.kind = KIND.brick
  b.box('#b5583c', 0, 9.5, 1.6, 4.6, 8, 4.6)
  b.kind = KIND.plain
  b.box('#efe2c4', 0, 10, 1.6, 5, 0.3, 5)
  b.box('#efe2c4', 0, 13.6, 1.6, 5.2, 0.4, 5.2)
  for (let i = 0; i < 4; i++)
    sub(b, 0, 0, 1.6, (i * Math.PI) / 2, () =>
      clock(b, 0, 11.8, 2.36, 1.35, far || i > 0),
    )
  for (const x of [-1.7, 1.7])
    for (const z of [-0.1, 3.3]) b.box('#fff6e2', x, 15, z, 0.4, 2.6, 0.4)
  lathe(
    b,
    GOLD,
    0,
    13.9,
    1.6,
    [
      [0.9, 0],
      [0.7, 0.5],
      [0.4, 1.1],
      [0, 1.3],
    ],
    far ? 6 : 10,
  )
  b.box('#efe2c4', 0, 16.3, 1.6, 4.8, 0.3, 4.8)
  b.kind = KIND.wood
  lathe(
    b,
    '#4a6f7f',
    0,
    16.4,
    1.6,
    [
      [3.7, 0],
      [2, 1.4],
      [1, 3],
      [0.05, 6],
    ],
    4,
    Math.PI / 4,
  )
  b.kind = KIND.plain
  b.tube(GOLD, 0, 22, 1.6, 0.08, 0, 24, 1.6, 0.03, 4)
  b.sway = 0.2
  b.box(GOLD, 0.9, 23.4, 1.6, 1.6, 0.9, 0.05)
  b.sway = 0
  for (const s of [-1, 1]) {
    panes(b, s * 4.6, s * 7.2, 2, 2.1, 4.3, 1.4, 2, 3 + s, far)
    panes(b, s * 4.6, s * 7.2, 2, 5.7, 4.3, 1.4, 1.9, 8 + s, far)
  }
  door(b, '#2f5f4a', 0, 0.4, 4.3, far, 2.2, 3.2)
  if (far) return
  for (const s of [-1, 1]) {
    tub(b, '#8a5232', s * 4.6, 0.1, 6.4, 0.6, 0.8, true, s + 3)
    folk(b, s * 2, 0.4, 6.4, 0, false, {
      top: s < 0 ? '#7a2fa0' : '#22283c',
      hat: s < 0 ? '' : '#22283c',
    })
  }
}

/** A house on the hill with lamplight in its windows. */
export function house(b: Bag, far: boolean, seed: number) {
  const walls = [
    '#e9c46a',
    '#8fb8d0',
    '#d98a6a',
    '#a8c68f',
    '#f0e2c4',
    '#c79bbf',
  ]
  const tops = ['#5a6b86', '#8f3f33', '#4f6a55', '#6d4a3a']
  const wall = walls[Math.floor(hash(seed) * 6)]
  const top = tops[Math.floor(hash(seed * 3) * 4)]
  const w = 7 + hash(seed * 5) * 2
  const h = 4.4 + Math.floor(hash(seed * 7) * 2) * 1.6
  footing(b, w + 0.3, 8.3, 7)
  b.kind = KIND.wood
  b.box(wall, 0, h / 2, 0, w, h, 8)
  b.kind = KIND.plain
  roof(b, top, h, w, 8, 3, wall, 0.7)
  b.kind = KIND.brick
  b.box('#a4523c', w * 0.28, h + 2.2, -1.6, 0.9, 3, 0.9)
  b.kind = KIND.plain
  panes(b, -w * 0.28, w * 0.28, 2, h - 1.4, 4, 1.2, 1.4, seed, far)
  pane(b, 0, h + 1.1, 4, 0.9, 0.9, seed + 4, { frame: far ? '' : CREAM })
  if (h > 5)
    pane(b, w * 0.27, 1.6, 4, 1.3, 1.5, seed + 6, { frame: far ? '' : CREAM })
  door(
    b,
    [RED, '#2f7f6a', '#2f5f8f'][Math.floor(seed) % 3],
    -w * 0.18,
    0.1,
    4,
    far,
  )
  if (far) return
  for (const s of [-1, 1])
    sub(b, s * (w / 2), 0, 0, (s * Math.PI) / 2, () =>
      panes(b, -2, 2, 2, h - 1.4, 0, 1.1, 1.3, seed + s, false),
    )
  b.box('#c9b79a', -w * 0.18, -0.1, 5, 2.6, 0.4, 2)
}

/** A white church with a pointed steeple. */
export function church(b: Bag, far: boolean) {
  footing(b, 8.4, 15.4, 8)
  b.kind = KIND.wood
  b.box('#fbf4e6', 0, 2.8, 0, 8, 5.6, 15)
  b.box('#fbf4e6', 0, 5.4, 7, 3.6, 10.8, 3.6)
  b.kind = KIND.plain
  roof(b, '#4f5f78', 5.6, 8, 15, 4, '#fbf4e6', 0.5)
  b.box('#e4dac4', 0, 10.9, 7, 4.2, 0.4, 4.2)
  lathe(
    b,
    '#4f5f78',
    0,
    11,
    7,
    [
      [2.9, 0],
      [1.3, 1.6],
      [0.05, 9],
    ],
    4,
    Math.PI / 4,
  )
  b.box(GOLD, 0, 20.6, 7, 0.16, 1.6, 0.16)
  b.box(GOLD, 0, 20.8, 7, 0.9, 0.16, 0.16)
  for (const s of [-1, 1])
    sub(b, s * 4, 0, 0, (s * Math.PI) / 2, () =>
      panes(b, -5, 5, 4, 3.1, 0, 1, 2.6, 5 + s, far),
    )
  door(b, '#8f2440', 0, 0.1, 8.8, far, 1.6, 2.8)
  b.glow = 0.3
  b.tube('#ff8fb8', 0, 6.6, 8.7, 0.8, 0, 6.6, 8.86, 0.8, far ? 6 : 10)
  b.glow = 0
  pane(b, 0, 9.2, 8.8, 1.1, 1.8, 5, { frame: far ? '' : CREAM })
}

/** Where the town band plays, badly but gladly. */
export function bandstand(b: Bag, far: boolean) {
  const n = 8
  b.kind = KIND.rock
  lathe(
    b,
    '#a59d90',
    0,
    -1,
    0,
    [
      [4.4, 0],
      [4.2, 1.8],
      [0, 1.8],
    ],
    n,
  )
  b.kind = KIND.wood
  lathe(
    b,
    '#c98d52',
    0,
    0.8,
    0,
    [
      [4.3, 0],
      [4.3, 0.14],
      [0, 0.14],
    ],
    n,
  )
  lathe(
    b,
    '#3f8a62',
    0,
    4.4,
    0,
    [
      [5, 0],
      [2.6, 1.2],
      [1, 2],
      [0.9, 2.6],
      [0, 3.6],
    ],
    n,
  )
  lathe(
    b,
    '#c98d52',
    0,
    4.3,
    0,
    [
      [0, 0.5],
      [4.9, 0],
    ],
    n,
  )
  b.kind = KIND.plain
  ball(b, GOLD, 0, 8.1, 0, 0.34, 0.34, 7, 5)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const [x, z] = [Math.cos(a) * 3.9, Math.sin(a) * 3.9]
    b.tube(CREAM, x, 0.9, z, 0.13, x, 4.5, z, 0.13, 6, false)
    if (far || i === 2) continue
    const c = ((i + 1) / n) * Math.PI * 2
    for (const y of [1.3, 1.8])
      b.tube(
        CREAM,
        x,
        y,
        z,
        0.06,
        Math.cos(c) * 3.9,
        y,
        Math.sin(c) * 3.9,
        0.06,
        4,
        false,
      )
  }
  b.glow = 0.6
  ball(b, WARM, 0, 4.1, 0, 0.4, 0.4, 8, 5)
  b.glow = 0
  const band = [
    ['#c9402f', -2, 0.4],
    ['#c9402f', -0.7, 1.4],
    ['#c9402f', 0.8, 1.3],
    ['#c9402f', 2.1, 0.3],
  ] as const
  b.cheer = 0.3
  for (const [c, x, z] of band) {
    b.phase = hash(x)
    folk(b, x, 0.94, z, x * -0.2, far, { top: c, hat: '#22283c' })
  }
  if (!far) {
    // Tuba, drum and trumpet.
    b.kind = KIND.gloss
    lathe(
      b,
      GOLD,
      -2,
      2.2,
      0.8,
      [
        [0.12, 0],
        [0.16, 0.5],
        [0.7, 1.1],
      ],
      9,
    )
    b.tube(GOLD, 0.8, 2.2, 1.6, 0.04, 0.8, 2.3, 2.6, 0.2, 7)
    b.tube(RED, 2.1, 1.6, 1, 0.6, 2.1, 1.6, 1.5, 0.6, 12)
    b.kind = KIND.plain
    b.tube(CREAM, 2.1, 1.6, 1.5, 0.56, 2.1, 1.6, 1.54, 0.56, 12)
    b.tube('#2b2b2b', -0.7, 2.2, 1.6, 0.05, -0.7, 1.9, 2.4, 0.09, 6)
  }
  b.cheer = 0
  b.phase = 0
}

/** The founder on a pedestal. Nobody remembers who he was. */
export function statue(b: Bag, far: boolean) {
  b.kind = KIND.rock
  b.box('#a59d90', 0, 0.3, 0, 3.4, 1.6, 3.4)
  b.box('#bdb4a4', 0, 2, 0, 2, 2.4, 2)
  b.kind = KIND.metal
  sub(b, 0, 3.2, 0, 0, () => {
    const c = '#6fa58a'
    b.box(c, -0.3, 0.9, 0, 0.4, 1.8, 0.5)
    b.box(c, 0.3, 0.9, 0.1, 0.4, 1.8, 0.5)
    b.box(c, 0, 2.5, 0, 1.2, 1.7, 0.7)
    ball(b, c, 0, 3.8, 0, 0.45, 0.5, far ? 6 : 9, 6)
    b.box(c, 0, 4.2, 0, 1.2, 0.12, 1.2)
    b.tube(c, 0, 4.2, 0, 0.42, 0, 4.9, 0, 0.36, 8)
    b.box(c, 0.95, 3.1, 0.5, 0.34, 0.34, 1.6, { x: -0.3 })
    b.box(c, -0.75, 2.3, 0.1, 0.32, 1.4, 0.36)
    // A spare wheel, for luck.
    hoop(b, c, -0.95, 1.2, 0.2, 0.7, 0.2, 0.24, far ? 7 : 12)
  })
  b.kind = KIND.plain
  // A pigeon sits on his hat.
  if (!far) {
    b.lump('#c4ccd4', 0, 8.25, 0, 0.2, 0.18, 0.3, 2)
    ball(b, '#c4ccd4', 0, 8.45, 0.24, 0.12, 0.12, 6, 4)
  }
}

/** A mailbox, a hydrant and a pump: every pavement needs them. */
export function hydrant(b: Bag) {
  lathe(
    b,
    RED,
    0,
    0,
    0,
    [
      [0.24, 0],
      [0.2, 0.1],
      [0.2, 0.66],
      [0.26, 0.7],
      [0.14, 0.9],
      [0, 1],
    ],
    8,
  )
  b.tube(GOLD, -0.32, 0.5, 0, 0.09, 0.32, 0.5, 0, 0.09, 6)
}
export function mailbox(b: Bag) {
  b.box('#2f5fae', 0, 0.8, 0, 0.7, 1.1, 0.6)
  b.tube('#2f5fae', -0.35, 1.34, 0, 0.3, 0.35, 1.34, 0, 0.3, 10)
  b.box('#22283c', 0, 1.3, 0.3, 0.5, 0.08, 0.05)
  card(b, CREAM, 0, 0.9, 0.31, 0.4, 0.26)
}

/** A painted pie on the end wall of a shop, and the painter on his ladder. */
export function mural(b: Bag, far: boolean) {
  const x = -4.52
  b.box('#8f2440', x, 0.9, 0, 0.08, 1.8, DEEP)
  b.box('#fff3dc', x, 1.9, 0, 0.1, 0.24, DEEP)
  const round = (c: string, r: number, out: number) =>
    b.tube(c, x, 3.2, 0, r, x - out, 3.2, 0, r, far ? 8 : 18)
  round('#fff3dc', 1.75, 0.06)
  round('#e0a552', 1.55, 0.1)
  round('#b3152a', 1.1, 0.13)
  for (let i = 0; i < 3; i++)
    b.box('#e9b868', x - 0.1, 3.2, 0, 0.1, 0.2, 2.9, { x: (i * Math.PI) / 3 })
  if (far) return
  // Steam, in three strokes. The third one still drips.
  for (const z of [-0.7, 0, 0.7])
    b.box('#ffffff', x - 0.06, 4.75, z, 0.06, 0.7, 0.16, { x: z * 0.3 })
  b.kind = KIND.wood
  for (const z of [1.9, 2.7])
    b.box('#d9a05f', x - 0.9, 1.9, z, 0.12, 4.3, 0.12, { z: -0.36 })
  for (let i = 0; i < 6; i++)
    b.box('#d9a05f', x - 1.5 + i * 0.24, 0.5 + i * 0.62, 2.3, 0.1, 0.1, 0.8)
  b.kind = KIND.plain
  folk(b, x - 1.2, 1.7, 2.3, Math.PI / 2, false, {
    top: '#fff3dc',
    hat: '#e5382f',
    size: 1.2,
  })
  b.tube('#54606f', x - 1.8, 0, 1.2, 0.26, x - 1.8, 0.5, 1.2, 0.3, 8)
  b.tube('#ffffff', x - 1.8, 0.42, 1.2, 0.27, x - 1.8, 0.46, 1.2, 0.27, 8)
}
