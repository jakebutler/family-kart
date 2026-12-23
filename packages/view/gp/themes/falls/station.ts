// The railway: depot, old engines, roundhouse, water tower and tunnels.
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hoop, lathe, pipe, plate, roof } from '../../shapes'
import { bench } from '../../town'
import {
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
  STONE,
  sub,
  tub,
} from './parts'

const IRON = '#2b3246'
const GREEN = '#3f6f57'
const WALL = '#efdfb6'

/** A round clock that faces +z. */
export function clock(
  b: Bag,
  x: number,
  y: number,
  z: number,
  r: number,
  far: boolean,
) {
  b.tube(IRON, x, y, z - 0.1, r * 1.16, x, y, z, r * 1.16, far ? 8 : 14)
  b.glow = 0.35
  b.tube('#fff6dc', x, y, z - 0.05, r, x, y, z + 0.04, r, far ? 8 : 14)
  b.glow = 0
  if (!far)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      b.box(
        IRON,
        x + Math.cos(a) * r * 0.82,
        y + Math.sin(a) * r * 0.82,
        z + 0.05,
        r * 0.09,
        r * 0.09,
        0.03,
      )
    }
  // Always five to three: time to race.
  b.box(IRON, x + r * 0.24, y + r * 0.06, z + 0.07, r * 0.56, r * 0.12, 0.03, {
    z: 0.2,
  })
  b.box(IRON, x - r * 0.19, y + r * 0.34, z + 0.07, r * 0.09, r * 0.78, 0.03, {
    z: 0.52,
  })
}

export function depot(b: Bag, far: boolean) {
  footing(b, 27, 9, 3)
  b.kind = KIND.wood
  b.box(GREEN, 0, 1, 0, 24, 1.6, 7.6)
  b.box(WALL, 0, 3.1, 0, 23.8, 2.9, 7.4)
  b.kind = KIND.plain
  b.box(RED, 0, 1.84, 0, 24.3, 0.16, 7.9)
  hip(b, '#3f8a62', 4.6, 23.6, 7.4, 4.3, { over: 2.6 })
  // The ladies' waiting room is round and wears a witch's hat.
  const n = far ? 8 : 14
  lathe(
    b,
    (j) => [GREEN, RED, WALL, CREAM][j],
    8.6,
    0.1,
    2.6,
    [
      [3.3, 0],
      [3.3, 1.7],
      [3.36, 1.9],
      [3.3, 5.7],
      [3.7, 5.9],
    ],
    n,
  )
  b.kind = KIND.wood
  lathe(
    b,
    '#3f8a62',
    8.6,
    5.9,
    2.6,
    [
      [4.5, 0],
      [3.1, 0.9],
      [0.12, 6.2],
    ],
    n,
  )
  b.kind = KIND.plain
  b.tube(GOLD, 8.6, 12, 2.6, 0.12, 8.6, 14, 2.6, 0.03, 4)
  ball(b, GOLD, 8.6, 12.4, 2.6, 0.3, 0.3, 6, 4)
  b.sway = 0.2
  b.box(RED, 9.5, 13.5, 2.6, 1.7, 0.8, 0.05)
  b.sway = 0
  // The clock gable over the platform door.
  sub(b, -3, 0, 2.2, 0, () => {
    roof(b, '#3f8a62', 5.2, 6, 5, 3.6, WALL, 0.5)
    clock(b, 0, 6.7, 2.6, 0.95, far)
  })
  // A chimney, and iron lace along the ridge.
  b.kind = KIND.brick
  b.box('#a4523c', -8.6, 8.2, -0.6, 1.1, 3.6, 1.1)
  b.kind = KIND.plain
  b.box('#c9b79a', -8.6, 10.05, -0.6, 1.4, 0.24, 1.4)
  if (!far)
    for (let i = 0; i < 15; i++)
      b.box(
        i % 2 ? RED : CREAM,
        -7.4 + i * 0.95,
        9.05,
        0,
        0.12,
        i % 2 ? 0.55 : 0.34,
        0.1,
      )
  // Windows and doors under the deep eaves.
  panes(b, -10.6, -7, 3, 3, 3.74, 1.1, 1.8, 3, far)
  panes(b, 0.6, 3.6, 2, 3, 3.74, 1.2, 1.8, 7, far)
  door(b, '#b7452f', -3, 0.2, 3.74, far, 2, 2.9)
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i - 2) * 0.62
    sub(
      b,
      8.6 + Math.cos(a) * 3.26,
      0,
      2.6 + Math.sin(a) * 3.26,
      Math.PI / 2 - a,
      () =>
        pane(b, 0, 3.7, 0, 1.05, 2.1, i, { frame: far ? '' : CREAM, bars: 2 }),
    )
  }
  if (far) return
  for (let i = 0; i < 7; i++) {
    const x = -11.6 + i * 2.6
    if (x > 5) continue
    b.box(CREAM, x, 2.3, 5.7, 0.2, 4.4, 0.2)
    b.box(CREAM, x, 4, 5.1, 0.14, 0.14, 1.5, { x: 0.7 })
    b.box(CREAM, x + 0.5, 4.05, 5.7, 1.1, 0.14, 0.14, { z: 0.6 })
    b.box(CREAM, x - 0.5, 4.05, 5.7, 1.1, 0.14, 0.14, { z: -0.6 })
    if (i % 2) basket(b, x + 1.3, 3, 5.8, i)
  }
  sub(b, -7.2, 0.16, 4.9, 0, () => bench(b, '#a4523c'))
  sub(b, 1.8, 0.16, 4.9, 0, () => bench(b, '#a4523c'))
  // Trunks that have waited since 1890.
  b.kind = KIND.wood
  for (const [x, z, w, h, c] of [
    [4.6, 5.6, 1.4, 0.8, '#8a5232'],
    [4.5, 5.6, 1, 1.4, '#a4683f'],
    [5.6, 6.3, 0.9, 0.7, '#6d4a7a'],
  ] as const)
    b.box(c, x, h / 2 + 0.16, z, w, h, 0.8)
  b.kind = KIND.plain
}

/** The boards that travellers wait on, `len` metres long. */
export function platform(b: Bag, far: boolean, len: number) {
  b.kind = KIND.rock
  b.box(STONE, 0, -0.9, 0, len, 2.5, 4.4)
  b.kind = KIND.wood
  b.box('#c49a68', 0, 0.4, 0, len + 0.3, 0.16, 4.7)
  b.kind = KIND.plain
  b.box(GOLD, 0, 0.5, 2.1, len, 0.03, 0.24)
  if (far) return
  const tops = ['#c9402f', '#2f7fd0', '#7a55c4', '#ff8a3d', '#36a657']
  for (let i = 0; i < 9; i++) {
    const x = -len / 2 + 1.6 + i * ((len - 3) / 8.6)
    folk(b, x, 0.48, -0.6 + hash(i * 3) * 1.8, (hash(i) - 0.5) * 1.6, false, {
      top: tops[i % 5],
      hat: ['', '#22283c', '#8a5a34'][i % 3],
      size: i % 4 === 2 ? 0.7 : 1,
    })
    b.box(
      ['#8a5232', '#3f5f8f', '#b06a2e'][i % 3],
      x + 0.6,
      0.76,
      0.6,
      0.5,
      0.5,
      0.28,
    )
  }
}

/** A steam engine of 1910, 9.6 m long, nose toward +z. */
export function engine(b: Bag, far: boolean, paint = '#1f5a43', trim = RED) {
  const n = far ? 8 : 16
  b.kind = KIND.gloss
  // Boiler, smokebox and its door.
  const barrel = (
    c: string,
    y: number,
    z0: number,
    r0: number,
    z1: number,
    r1: number,
    cap = false,
  ) => b.tube(c, 0, y, z0, r0, 0, y, z1, r1, n, cap)
  barrel(paint, 2.5, -1.6, 1.18, 2.6, 1.08)
  barrel(IRON, 2.5, 2.6, 1.1, 4.3, 1.1, true)
  barrel('#3c455e', 2.5, 4.3, 0.92, 4.42, 0.84, true)
  if (!far) {
    barrel(GOLD, 2.5, 4.42, 0.16, 4.56, 0.12, true)
    for (const z of [-1.5, -0.1, 1.3, 2.6])
      barrel(
        GOLD,
        2.5,
        z,
        1.2 - (z + 1.5) * 0.02,
        z + 0.14,
        1.2 - (z + 1.5) * 0.02,
      )
  }
  // Balloon stack, sand dome, steam dome, bell and whistle.
  lathe(
    b,
    IRON,
    0,
    3.5,
    3.4,
    [
      [0.46, 0],
      [0.3, 0.3],
      [0.32, 0.9],
      [0.86, 1.7],
      [0.62, 2.1],
      [0.5, 2.1],
    ],
    far ? 7 : 12,
  )
  for (const [z, c] of [
    [1.5, paint],
    [-0.5, GOLD],
  ] as const)
    lathe(
      b,
      c,
      0,
      3.4,
      z,
      [
        [0.56, 0],
        [0.5, 0.5],
        [0.34, 0.8],
        [0, 0.92],
      ],
      far ? 6 : 10,
    )
  if (!far) {
    b.box(IRON, 0, 3.9, 2.4, 0.7, 0.08, 0.1)
    lathe(
      b,
      GOLD,
      0,
      3.62,
      2.4,
      [
        [0.26, 0],
        [0.18, 0.12],
        [0.12, 0.34],
        [0, 0.4],
      ],
      8,
    )
    b.tube(GOLD, 0.3, 4.2, -0.5, 0.06, 0.3, 4.7, -0.5, 0.08, 5)
  }
  // Cab with a curved roof and brass numbers.
  b.box(trim, 0, 2.7, -3, 2.7, 2.9, 2.3)
  plate(
    b,
    IRON,
    [
      [-1.7, 4.1],
      [1.7, 4.1],
      [1.1, 4.62],
      [0, 4.8],
      [-1.1, 4.62],
    ],
    -4.5,
    -1.6,
  )
  b.kind = KIND.glass
  for (const s of [-1, 1]) {
    b.phase = 0.3
    sub(b, s * 1.37, 3.3, -3, (s * Math.PI) / 2, () =>
      card(b, '#ffd98a', 0, 0, 0, 1.3, 0.9),
    )
  }
  card(b, '#ffd98a', -0.86, 3.4, -1.83, 0.6, 0.7)
  card(b, '#ffd98a', 0.86, 3.4, -1.83, 0.6, 0.7)
  b.kind = KIND.plain
  b.phase = 0
  if (!far)
    for (const s of [-1, 1]) {
      // The number 7, in brass.
      b.box(GOLD, s * 1.38, 2.62, -3, 0.05, 0.14, 0.6)
      b.box(GOLD, s * 1.38, 2.3, -3 - s * 0.14, 0.05, 0.76, 0.14, {
        x: s * -0.35,
      })
      pipe(
        b,
        GOLD,
        [
          [s * 1.2, 2.9, -1.8],
          [s * 1.2, 2.9, 3],
          [s * 0.7, 2.5, 4.2],
        ],
        0.045,
        4,
      )
    }
  // Frame, cylinders, running board and pilot.
  b.box(IRON, 0, 1.1, 0.3, 1.9, 0.5, 8.6)
  b.box(trim, 0, 1.62, 0.6, 2.9, 0.14, 7)
  for (const s of [-1, 1]) {
    b.kind = KIND.gloss
    b.tube(
      paint,
      s * 1.2,
      1.05,
      2.5,
      0.46,
      s * 1.2,
      1.05,
      3.9,
      0.46,
      far ? 6 : 10,
    )
    b.kind = KIND.plain
    for (const z of [-2.6, -0.8, 1]) wheel(b, far, s * 1.02, 0.82, z, 0.8, trim)
    if (!far)
      for (const z of [2.7, 3.7]) wheel(b, far, s * 1, 0.42, z, 0.42, IRON)
    b.box('#c4ccd4', s * 1.22, 0.74, -0.2, 0.1, 0.2, 5)
  }
  b.box(trim, 0, 1.05, 4.5, 2.6, 0.5, 0.3)
  const slats = far ? 3 : 7
  for (let i = 0; i < slats; i++) {
    const u = i / (slats - 1) - 0.5
    b.tube(
      trim,
      u * 2.2,
      0.9,
      4.6,
      far ? 0.3 : 0.12,
      u * 2.7,
      0.16,
      5.7 - Math.abs(u) * 1.2,
      far ? 0.3 : 0.1,
      4,
    )
  }
  // Headlamp.
  b.box(IRON, 0, 3.95, 4.05, 0.8, 0.8, 0.6)
  b.glow = 1
  b.tube('#fff1b8', 0, 3.95, 4.3, 0.34, 0, 3.95, 4.44, 0.34, far ? 6 : 12)
  b.glow = 0
}

function wheel(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
  c: string,
) {
  hoop(b, IRON, x, y, z, r, r * 0.22, 0.22, far ? 7 : 14)
  if (far) {
    b.tube(c, x - 0.06, y, z, r * 0.8, x + 0.06, y, z, r * 0.8, 7)
    return
  }
  for (let i = 0; i < 4; i++)
    b.box(c, x, y, z, 0.1, r * 1.66, r * 0.12, { x: (i * Math.PI) / 4 })
  b.tube(GOLD, x - 0.16, y, z, r * 0.2, x + 0.16, y, z, r * 0.2, 7)
}

/** Coal and water for the engine. */
export function tender(b: Bag, far: boolean, paint = '#1f5a43') {
  b.box(IRON, 0, 1.05, 0, 2, 0.4, 5.4)
  b.kind = KIND.gloss
  b.box(paint, 0, 2.2, 0, 2.6, 2, 5.2)
  b.kind = KIND.plain
  b.box(GOLD, 0, 3.12, 0, 2.7, 0.14, 5.3)
  b.kind = KIND.rock
  for (let i = 0; i < (far ? 1 : 5); i++)
    b.lump(
      '#23283a',
      (i % 2) * 0.7 - 0.35,
      3.2,
      far ? 0 : -1.6 + i * 0.8,
      far ? 1.1 : 0.8,
      0.6,
      far ? 2.2 : 0.8,
      i,
    )
  b.kind = KIND.plain
  for (const s of [-1, 1])
    for (const z of far ? [-1.5, 1.5] : [-1.9, -0.9, 0.9, 1.9])
      wheel(b, true, s * 0.98, 0.46, z, 0.46, IRON)
}

/** A little red caboose with a lookout on its roof. */
export function caboose(b: Bag, far: boolean) {
  b.box(IRON, 0, 0.95, 0, 2, 0.36, 7.4)
  b.kind = KIND.wood
  b.box('#c9402f', 0, 2.4, 0, 2.6, 2.5, 5.4)
  b.box('#c9402f', 0, 4.3, 0.4, 2.1, 1, 2)
  b.kind = KIND.plain
  b.box(IRON, 0, 3.74, 0, 3, 0.18, 7.2)
  b.box(IRON, 0, 4.86, 0.4, 2.5, 0.14, 2.4)
  for (const s of [-1, 1]) {
    sub(b, s * 1.3, 0, 0, (s * Math.PI) / 2, () => {
      pane(b, -1.4, 2.7, 0, 0.8, 0.9, 5, { frame: far ? '' : CREAM })
      pane(b, 1.4, 2.7, 0, 0.8, 0.9, 6, { frame: far ? '' : CREAM })
    })
    for (const z of [-2.4, 2.4]) wheel(b, true, s * 0.98, 0.46, z, 0.46, IRON)
    if (far) continue
    for (const x of [-1.2, 0, 1.2])
      b.box(GOLD, x, 1.7, s * 3.4, 0.07, 1.2, 0.07)
    b.box(GOLD, 0, 2.3, s * 3.4, 2.6, 0.08, 0.08)
    b.box(IRON, 0, 1.14, s * 3.1, 2.4, 0.1, 0.9)
  }
}

/** Ballast, ties and rails along z, `len` metres. */
export function siding(b: Bag, far: boolean, len: number) {
  b.kind = KIND.rock
  b.box('#8d8274', 0, -0.5, 0, 3.4, 1.2, len)
  b.kind = KIND.wood
  if (!far)
    for (let z = -len / 2 + 0.4; z < len / 2; z += 1.1)
      b.box('#6d4a35', 0, 0.12, z, 2.5, 0.14, 0.34)
  b.kind = KIND.metal
  for (const x of [-0.8, 0.8]) b.box('#aab4be', x, 0.24, 0, 0.12, 0.16, len)
  b.kind = KIND.plain
  // Where the line ends.
  b.box(RED, 0, 1, len / 2 - 0.3, 2.6, 0.5, 0.4)
  b.box(CREAM, 0, 1, len / 2 - 0.08, 0.9, 0.52, 0.05)
  for (const x of [-0.8, 0.8]) b.box(IRON, x, 0.6, len / 2 - 0.5, 0.2, 1.4, 0.2)
}

/** Old engines live in stalls behind tall doors. */
export function roundhouse(b: Bag, far: boolean) {
  footing(b, 26, 11, 3)
  b.kind = KIND.brick
  b.box('#a4523c', 0, 2.9, -0.6, 24.6, 5.4, 9.4)
  b.kind = KIND.plain
  b.box('#d8c8a8', 0, 5.7, -0.6, 25.2, 0.4, 10)
  for (let i = 0; i < 4; i++) {
    const x = -9 + i * 6
    // Each stall has a gable of its own.
    sub(b, x, 0, -0.6, 0, () =>
      roof(b, '#4d5a73', 5.8, 5.6, 9.4, 1.9, '#a4523c', 0.3),
    )
    b.kind = KIND.brick
    for (const s of [-1, 1])
      b.box('#8f4433', x + s * 2.7, 2.8, 4.3, 0.7, 5.6, 0.8)
    b.kind = KIND.plain
    plate(
      b,
      '#1a1c28',
      [
        [-2.2, 0.1],
        [2.2, 0.1],
        [2.2, 3.9],
        [1.3, 4.8],
        [0, 5.1],
        [-1.3, 4.8],
        [-2.2, 3.9],
      ].map(([u, v]) => [u + x, v] as const),
      4.1,
      4.16,
    )
    if (i === 2) {
      // This stall is open, and someone is polishing.
      b.glow = 0.5
      card(b, '#ffbf6a', x, 2.4, 4.2, 4, 4.4)
      b.glow = 0
    }
    if (!far) {
      b.kind = KIND.wood
      for (const s of [-1, 1])
        if (i !== 1)
          sub(b, x + s * 2.3, 0, 4.3, s * (i === 2 ? 1.2 : 0.06), () =>
            b.box(GREEN, -s * 1.05, 2.3, 0, 2.1, 4.3, 0.14),
          )
      b.kind = KIND.plain
    }
    pane(b, x, 6.7, 4.16, 1, 0.8, i * 7, { frame: far ? '' : CREAM })
  }
  // Two noses look out.
  for (const [x, z, c] of [
    [3, 2.6, '#2f3f75'],
    [-3, 4.4, '#6b2a35'],
  ] as const) {
    if (!far) {
      sub(b, x, 0, z, 0, () => engine(b, true, c, GOLD), 0.94)
      continue
    }
    b.tube(c, x, 2.4, 3, 1.1, x, 2.4, z + 4, 1.1, 8)
    b.box(GOLD, x, 0.7, z + 4.2, 2.4, 0.8, 0.8)
    b.box(IRON, x, 4.4, z + 3.2, 1, 1.6, 1)
  }
}

/** The tank that fills the tenders. */
export function waterTower(b: Bag, far: boolean) {
  b.kind = KIND.wood
  for (const x of [-1.9, 1.9])
    for (const z of [-1.9, 1.9])
      b.tube('#7d5233', x * 1.25, -2, z * 1.25, 0.24, x, 6.4, z, 0.2, 5, false)
  if (!far)
    for (const s of [-1, 1])
      for (const y of [1, 3.8]) {
        b.tube(
          '#95613a',
          -2.2,
          y,
          s * 2.2,
          0.1,
          2,
          y + 2.6,
          s * 2,
          0.1,
          4,
          false,
        )
        b.tube(
          '#95613a',
          s * 2.2,
          y,
          2.2,
          0.1,
          s * 2,
          y + 2.6,
          -2,
          0.1,
          4,
          false,
        )
      }
  b.box('#95613a', 0, 6.3, 0, 5.8, 0.3, 5.8)
  b.tube('#b5653b', 0, 6.4, 0, 3, 0, 10.8, 0, 2.75, far ? 8 : 16)
  b.kind = KIND.metal
  if (!far)
    for (const y of [6.9, 8, 9.1, 10.2])
      b.tube(
        '#4b5670',
        0,
        y,
        0,
        3.06 - (y - 6.4) * 0.05,
        0,
        y + 0.16,
        0,
        3.06 - (y - 6.4) * 0.05,
        16,
        false,
      )
  b.kind = KIND.wood
  b.cone('#5a6b86', 0, 10.7, 0, 3.5, 2.2, far ? 8 : 16, 0, 0.8)
  b.kind = KIND.plain
  ball(b, GOLD, 0, 13, 0, 0.28, 0.28, 6, 4)
  if (far) return
  pipe(
    b,
    '#3a4660',
    [
      [2.6, 7.2, 0],
      [3.6, 7, 0],
      [4.8, 5.6, 0],
      [4.9, 4.6, 0],
    ],
    0.16,
    6,
  )
  for (let i = 0; i < 9; i++)
    b.box('#95613a', -3.1, 0.6 + i * 0.8, 0, 0.1, 0.08, 0.8)
}

/** A stone mouth in the hill, facing +z. Its throat is dark. */
export function tunnel(b: Bag, far: boolean) {
  const arch = (r: number, h: number, n = far ? 6 : 10) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI
      return [Math.cos(a) * r, h + Math.sin(a) * r] as const
    })
  plate(
    b,
    '#12131c',
    [[-2.5, -0.6], [2.5, -0.6], ...arch(2.5, 3.2)],
    -0.2,
    0.02,
  )
  b.kind = KIND.rock
  const ring = arch(2.5, 3.2)
  const outer = arch(3.4, 3.2)
  for (let i = 0; i + 1 < ring.length; i++) {
    const mx = (ring[i][0] + outer[i + 1][0]) / 2
    const my = (ring[i][1] + outer[i + 1][1]) / 2
    b.box(
      i % 2 ? '#a59d90' : '#8d857b',
      mx,
      my,
      0.1,
      1,
      (Math.PI * 3) / (ring.length - 1) + 0.12,
      1.4,
      { z: ((i + 0.5) / (ring.length - 1)) * Math.PI },
    )
  }
  for (const s of [-1, 1]) {
    b.box('#8d857b', s * 3, 1.2, 0.1, 1, 4, 1.4)
    b.box('#96907f', s * 5.2, 1.6, -0.5, 4.2, 6.4, 1.4)
    b.box('#96907f', s * 8.8, 0.6, -0.6, 3.6, 4.6, 1.4)
  }
  b.box('#a59d90', 0, 6.9, -0.4, 14.8, 0.7, 1.7)
  b.box('#96907f', 0, 6.2, -0.7, 9, 1.4, 1)
  b.kind = KIND.leaf
  for (let i = 0; i < (far ? 2 : 7); i++)
    b.lump(
      ['#4f8a3a', '#5fa040'][i % 2],
      -6.6 + i * 2.2,
      7.2 - (i % 3) * 0.3,
      0.1,
      1.2,
      0.7,
      0.8,
      i,
      0,
      '#7dab50',
    )
  b.kind = KIND.plain
}

/** Signals with round arms beside the line. */
export function semaphore(b: Bag, up: boolean) {
  b.tube(CREAM, 0, -1, 0, 0.14, 0, 6.6, 0, 0.1, 6)
  ball(b, RED, 0, 6.7, 0, 0.2, 0.2, 6, 4)
  b.box(RED, 0.95, up ? 6.5 : 5.9, 0.1, 1.9, 0.34, 0.08, { z: up ? 0.7 : 0 })
  b.box(CREAM, 1.4, up ? 6.9 : 5.9, 0.12, 0.24, 0.36, 0.08, { z: up ? 0.7 : 0 })
  b.glow = 1
  ball(b, up ? '#4dff9a' : '#ff5a48', -0.24, 5.9, 0.16, 0.16, 0.16, 6, 4)
  b.glow = 0
}

/** A cart of milk churns and a hand car with two pumpers. */
export function handcar(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#a4683f', 0, 0.8, 0, 1.9, 0.18, 2.6)
  b.kind = KIND.plain
  for (const s of [-1, 1])
    for (const z of [-0.9, 0.9]) wheel(b, true, s * 0.8, 0.44, z, 0.36, RED)
  b.box(IRON, 0, 1.4, 0, 0.16, 1.1, 0.5)
  b.box(IRON, 0, 1.95, 0, 0.12, 0.12, 2.2, { x: 0.22 })
  folk(b, 0, 0.88, -1, 0, far, { top: '#3f5f8f', hat: '#3f5f8f' })
  folk(b, 0, 0.88, 1, Math.PI, far, {
    top: '#c9402f',
    hat: '#22283c',
    size: 0.9,
  })
  tub(b, '#aab4be', 0.7, 0.88, 0, 0.22, 0.6)
}
