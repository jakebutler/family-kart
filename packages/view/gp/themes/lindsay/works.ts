// Single things that stand somewhere in Lindsay, built where nothing else is.
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, lathe, pipe, plate } from '../../shapes'
import { CREAM, INK, ORANGE, PEEL, RED, WHITE } from './place'

const STEEL = '#c3ced4'

/** Height of the pump's hub above the ground. */
export const HUB = 12.4

/** A steel windmill that lifts water into a wooden tank. */
export function pump(b: Bag, far: boolean) {
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      b.tube(
        '#c3ced4',
        x * 2.2,
        -0.4,
        z * 2.2,
        0.17,
        x * 0.35,
        HUB - 0.5,
        z * 0.35,
        0.12,
        far ? 3 : 5,
        false,
      )
  for (const [y, w] of [
    [3.2, 1.72],
    [6.2, 1.28],
    [9.2, 0.86],
  ])
    for (const s of [-1, 1]) {
      b.box(STEEL, 0, y, s * w, w * 2, 0.14, 0.1)
      b.box(STEEL, s * w, y, 0, 0.1, 0.14, w * 2)
    }
  // The tank, on legs of its own, with a leak that nobody minds.
  b.kind = KIND.wood
  b.tube('#b5814a', 7, 2.6, 0, 2.5, 7, 6.4, 0, 2.5, far ? 8 : 14)
  b.kind = KIND.metal
  b.cone('#d8502a', 7, 6.4, 0, 2.8, 1.5, far ? 8 : 14)
  b.kind = KIND.plain
  for (const y of [3.2, 5.8])
    b.tube('#5d6875', 7, y, 0, 2.56, 7, y + 0.18, 0, 2.56, far ? 8 : 14, false)
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      b.box('#8a5a36', 7 + x * 1.6, 1.2, z * 1.6, 0.34, 2.8, 0.34)
  pipe(
    b,
    STEEL,
    [
      [0, 1, 0],
      [2.6, 1, 0],
      [3.4, 5.4, 0],
      [4.6, 5.6, 0],
    ],
    0.13,
    4,
  )
}

/** A rubber duck, for scale. `cool` ones wear sunglasses. */
export function duck(b: Bag, far: boolean, cool = false) {
  const n = far ? 8 : 26
  const yolk = '#ffd02e'
  b.kind = KIND.gloss
  // A boat of a body: flat below, and a tail that points up.
  const rows = far ? 4 : 10
  const grid = Array.from({ length: rows + 1 }, (_, j) => {
    const v = j / rows
    const low = Math.sin(v * Math.PI)
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2
      const [x, z] = [Math.sin(a), Math.cos(a)]
      const back = Math.max(0, -z)
      const y = -0.5 + v * 1.5 + back ** 3 * v * 0.75
      const w = Math.max(0.02, low ** 0.6) * (1 - v * 0.12)
      return b.vert(
        x * 1.22 * w,
        y,
        z * 1.42 * w - back ** 2 * v * 0.35,
        ink(yolk),
        0.86 + v * 0.18,
      )
    })
  })
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++)
      b.quad(grid[j][i], grid[j][i + 1], grid[j + 1][i], grid[j + 1][i + 1])
  ball(b, yolk, 0, 1.72, 0.5, 0.84, 0.8, n, far ? 5 : 16)
  // A beak that is always about to say something.
  for (const [y, tall, c] of [
    [1.62, 0.16, '#ff8a1e'],
    [1.42, 0.1, '#e86f10'],
  ] as const) {
    const at = b.pos.length
    ball(b, c, 0, 0, 0, 0.42, tall, far ? 6 : 16, far ? 3 : 6)
    b.rework(at, (v) =>
      v.set(v.x, y + v.y + v.z * (y > 1.5 ? 0.12 : -0.2), 1.32 + v.z * 1.2),
    )
  }
  if (far) return
  for (const s of [-1, 1]) {
    // Wings with three feathers each.
    for (let i = 0; i < 3; i++)
      b.tube(
        i === 1 ? '#ffda55' : '#f7be22',
        s * 1.06,
        0.72 - i * 0.24,
        0.5 - i * 0.1,
        0.26 - i * 0.03,
        s * (1.28 - i * 0.05),
        0.86 - i * 0.26,
        -0.75 + i * 0.16,
        0.07,
        10,
      )
    if (cool) {
      b.box(INK, s * 0.36, 1.92, 1.2, 0.58, 0.38, 0.14, { y: s * 0.26 })
      b.box('#5fd0e8', s * 0.3, 1.98, 1.29, 0.16, 0.1, 0.05, {
        y: s * 0.26,
        z: 0.5,
      })
      b.box(INK, s * 0.72, 1.98, 0.86, 0.07, 0.09, 0.8, { y: -s * 0.24 })
    } else {
      ball(b, WHITE, s * 0.36, 1.92, 1.14, 0.2, undefined, 12, 7)
      ball(b, INK, s * 0.38, 1.93, 1.24, 0.13, undefined, 10, 6)
      ball(b, WHITE, s * 0.4, 1.99, 1.35, 0.045, undefined, 6, 4)
    }
  }
  if (cool) b.box(INK, 0, 1.99, 1.3, 0.3, 0.09, 0.1)
  // One curl on top.
  pipe(
    b,
    '#f7be22',
    [
      [0, 2.44, 0.42],
      [0.02, 2.72, 0.34],
      [0.1, 2.82, 0.16],
      [0.18, 2.7, 0.1],
    ],
    0.07,
    7,
  )
  b.kind = KIND.plain
}

export function shed(b: Bag, far: boolean, wall: string, roofTone: string) {
  // A long shed whose mouth, at +z, swallows a train.
  b.kind = KIND.wood
  for (const s of [-1, 1]) b.box(wall, s * 3.6, 2.6, -9, 0.4, 5.6, 18)
  b.box(wall, 0, 2.6, -17.9, 7.4, 5.6, 0.4)
  b.box(wall, 0, 5.3, 0, 7.6, 1.6, 0.5)
  b.kind = KIND.metal
  for (const s of [-1, 1])
    b.box(roofTone, s * 2.2, 7, -8.8, 5, 0.26, 19.4, { z: -s * 0.42 })
  b.kind = KIND.wood
  plate(
    b,
    wall,
    [
      [-3.9, 6],
      [3.9, 6],
      [0, 7.8],
    ],
    -0.25,
    0.25,
  )
  b.kind = KIND.plain
  b.box(INK, 0, 2.4, -3, 6.8, 5, 0.2)
  for (let i = 0; i < (far ? 3 : 9); i++) {
    const w = 7.6 / (far ? 3 : 9)
    b.box(i % 2 ? CREAM : RED, -3.8 + (i + 0.5) * w, 4.6, 0.32, w, 0.45, 0.12)
  }
}

/** A wind machine without its blades: they turn with the cast. */
export const MACHINE = 12.4

export function machine(b: Bag, far: boolean) {
  b.tube('#eef3f4', 0, -0.4, 0, 0.42, 0, MACHINE, 0, 0.26, far ? 5 : 9, false)
  b.box('#e5b53a', 0, 0.8, 0, 2.6, 1.6, 1.7)
  b.box('#c9992a', 0, 1.72, 0, 2.8, 0.2, 1.9)
  if (far) return
  b.box(INK, 0.2, 0.9, 0.88, 1.5, 0.9, 0.06)
  for (let i = 0; i < 5; i++)
    b.box('#6b7480', 0.2, 0.55 + i * 0.17, 0.92, 1.4, 0.05, 0.04)
  b.tube('#8f9aa6', -0.9, 1.7, 0.4, 0.09, -0.9, 2.7, 0.4, 0.09, 5)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.7
    b.tube(
      '#aab6bc',
      Math.cos(a) * 3.2,
      0,
      Math.sin(a) * 3.2,
      0.03,
      0,
      9,
      0,
      0.03,
      3,
    )
  }
  for (let i = 0; i < 14; i++)
    b.box('#aab6bc', 0.42, 2 + i * 0.7, 0, 0.1, 0.07, 0.5)
}

/** The world's largest olive, on a pedestal in the middle of its own bend. */
export function olive(b: Bag, far: boolean) {
  const n = far ? 12 : 24
  b.kind = KIND.rock
  lathe(
    b,
    '#cfc3ab',
    0,
    0,
    0,
    [
      [9.4, -1],
      [9, 0.9],
      [8.2, 0.95],
    ],
    n,
  )
  b.kind = KIND.leaf
  lathe(
    b,
    (_, k) => (k % 4 ? '#7fae4a' : '#ff8a5a'),
    0,
    0.9,
    0,
    [
      [8.2, 0],
      [5.2, 0.8],
    ],
    n,
  )
  b.kind = KIND.stucco
  lathe(
    b,
    '#fff3dc',
    0,
    1.4,
    0,
    [
      [4.6, 0],
      [4.2, 0.4],
      [3.4, 0.8],
      [3.2, 3],
      [4.2, 3.7],
      [4.2, 4.3],
      [0, 4.4],
    ],
    n,
  )
  // It stands on end, with a pimento for a hat.
  b.kind = KIND.gloss
  ball(
    b,
    (r, k) => ((k * 3 + r * 5) % 11 === 0 ? '#a3ba45' : '#86a332'),
    0,
    12.6,
    0,
    5.6,
    7.4,
    n,
    far ? 8 : 16,
  )
  ball(b, '#e0452f', 0, 19.4, 0, 2.2, 1.7, far ? 8 : 14, far ? 4 : 7)
  b.kind = KIND.plain
  lathe(
    b,
    '#5f7a22',
    0,
    19,
    0,
    [
      [2.7, -0.4],
      [2.7, 0.35],
      [2.1, 0.4],
    ],
    n,
  )
  // A cheerful face: it is on every postcard of the town.
  const at = (x: number, y: number, out: number) => {
    const h = (y - 12.6) / 7.4
    const w = 5.6 * Math.sqrt(Math.max(0, 1 - h * h))
    return Math.sqrt(Math.max(0, w * w - x * x)) + out
  }
  for (const s of [-1, 1]) {
    ball(
      b,
      WHITE,
      s * 1.7,
      14.4,
      at(1.7, 14.4, -0.25),
      1,
      1.25,
      far ? 6 : 12,
      far ? 4 : 7,
    )
    ball(
      b,
      INK,
      s * 1.55,
      14.3,
      at(1.6, 14.3, 0.45),
      0.5,
      0.62,
      far ? 5 : 9,
      far ? 3 : 5,
    )
    ball(b, '#d9684a', s * 3.3, 12.3, at(3.3, 12.3, -0.15), 0.6, 0.45, 7, 4)
    if (!far)
      b.box('#5f7a22', s * 1.75, 16.1, at(1.75, 16.1, 0.1), 1.6, 0.3, 0.3, {
        z: -s * 0.2,
      })
  }
  for (let i = 0; i < (far ? 5 : 11); i++) {
    const u = (i + 0.5) / (far ? 5 : 11) - 0.5
    const x = u * 4.4
    const y = 11.9 - (0.25 - u * u) * 3.4
    b.box('#4a2a16', x, y, at(x, y, 0.05), far ? 1 : 0.5, 0.3, 0.3, {
      z: u * 1.7,
    })
  }
}

/** An old postcard, painted on the side of a shop. */
export function mural(ctx: CanvasRenderingContext2D, wide: number, h: number) {
  const w = h * 1.6
  ctx.scale(wide / w, 1)
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#2f86c9')
  sky.addColorStop(0.55, '#ffd98a')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  // The sun is an orange, of course.
  ctx.fillStyle = '#ff8a1e'
  ctx.beginPath()
  ctx.arc(w * 0.74, h * 0.4, h * 0.2, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#6f86c4'
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (const [x, y] of [
    [0, 0.5],
    [0.14, 0.36],
    [0.26, 0.48],
    [0.42, 0.32],
    [0.56, 0.5],
    [0.7, 0.42],
    [0.86, 0.52],
    [1, 0.44],
  ])
    ctx.lineTo(w * x, h * y)
  ctx.lineTo(w, h)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  for (const [x, y] of [
    [0.14, 0.36],
    [0.42, 0.32],
  ]) {
    ctx.beginPath()
    ctx.moveTo(w * x, h * y)
    ctx.lineTo(w * (x + 0.05), h * (y + 0.07))
    ctx.lineTo(w * x, h * (y + 0.05))
    ctx.lineTo(w * (x - 0.05), h * (y + 0.06))
    ctx.fill()
  }
  ctx.fillStyle = '#2f7d3a'
  ctx.fillRect(0, h * 0.56, w, h)
  // Rows that run to the hills.
  for (let r = 0; r < 6; r++)
    for (let i = -9; i <= 9; i++) {
      const u = r / 5
      const x = w / 2 + i * (18 + u * 74)
      const y = h * (0.58 + u * u * 0.36)
      ctx.fillStyle = r % 2 ? '#3f9a46' : '#4fae50'
      ctx.beginPath()
      ctx.arc(x, y, 7 + u * 26, 0, 7)
      ctx.fill()
      ctx.fillStyle = '#ff9a2e'
      for (let k = 0; k < 3; k++) {
        ctx.beginPath()
        ctx.arc(
          x + (k - 1) * (3 + u * 13),
          y + ((k % 2) - 0.4) * (3 + u * 12),
          1.5 + u * 5,
          0,
          7,
        )
        ctx.fill()
      }
    }
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  const word = (text: string, y: number, size: number, fill: string) => {
    ctx.font = `900 ${size}px "Barlow Condensed", Impact, "Arial Narrow", sans-serif`
    ctx.lineWidth = size * 0.16
    ctx.strokeStyle = '#7a1f16'
    ctx.strokeText(text, w / 2, y)
    ctx.fillStyle = fill
    ctx.fillText(text, w / 2, y)
  }
  word('GREETINGS FROM', h * 0.2, h * 0.13, '#fff6d8')
  word('LINDSAY', h * 0.62, h * 0.42, '#fffaf0')
  word('WHERE MOM AND DAD LIVE', h * 0.9, h * 0.12, '#ffd257')
  ctx.strokeStyle = '#fff3dc'
  ctx.lineWidth = 16
  ctx.strokeRect(8, 8, w - 16, h - 16)
}

/** A faded advertisement on bricks. */
export function advert(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#f0d9a4'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#e8792a'
  ctx.beginPath()
  ctx.arc(w * 0.8, h * 0.5, h * 0.36, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#fff1cf'
  ctx.beginPath()
  ctx.arc(w * 0.8, h * 0.5, h * 0.3, 0, 7)
  ctx.fill()
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    ctx.fillStyle = i % 2 ? '#ff9a2e' : '#ffb143'
    ctx.beginPath()
    ctx.moveTo(w * 0.8, h * 0.5)
    ctx.arc(w * 0.8, h * 0.5, h * 0.27, a + 0.06, a + 0.62)
    ctx.fill()
  }
  ctx.textAlign = 'center'
  const word = (text: string, y: number, size: number, c: string) => {
    ctx.font = `900 ${size}px "Barlow Condensed", Impact, "Arial Narrow", sans-serif`
    ctx.fillStyle = c
    ctx.fillText(text, w * 0.35, h * y)
  }
  word('AN ORANGE A DAY', 0.36, h * 0.17, '#a8382a')
  word('KEEPS THE SCURVY', 0.6, h * 0.17, '#2f5a8f')
  word('SAFELY AT SEA', 0.84, h * 0.17, '#2f5a8f')
}

/** An old stake-bed truck that has just lost its load. */
export function truck(b: Bag, far: boolean) {
  const red = '#d8382e'
  b.kind = KIND.gloss
  b.box(red, 0, 1.5, 3.4, 2.3, 1.1, 2)
  b.box(red, 0, 2.2, 1.7, 2.5, 2.2, 1.8)
  b.box('#b32a22', 0, 3.36, 1.7, 2.3, 0.2, 1.6)
  for (const s of [-1, 1]) {
    b.box(red, s * 1.35, 1.15, 3.4, 0.8, 0.5, 1.7)
    b.kind = KIND.glass
    b.box('#ffd98a', s * 1.26, 2.7, 1.7, 0.06, 0.8, 1.1)
    b.kind = KIND.gloss
  }
  b.kind = KIND.glass
  b.box('#ffd98a', 0, 2.7, 2.62, 2.1, 0.8, 0.06)
  b.kind = KIND.wood
  b.box('#8a5a36', 0, 1.35, -1.9, 2.7, 0.3, 5.4)
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      b.box('#c98d52', s * 1.34, 1.8 + i * 0.55, -1.9, 0.12, 0.34, 5.4)
  for (let i = 0; i < 3; i++)
    b.box('#c98d52', 0, 1.8 + i * 0.55, 0.76, 2.7, 0.34, 0.12)
  // The tailgate has given way.
  b.box('#c98d52', 0, 0.95, -5.1, 2.6, 0.14, 1.2, { x: -0.6 })
  b.kind = KIND.plain
  for (const [x, z] of [
    [-1.2, 3.2],
    [1.2, 3.2],
    [-1.2, -3],
    [1.2, -3],
  ]) {
    b.tube(
      '#2d3340',
      x - 0.22,
      0.6,
      z,
      0.62,
      x + 0.22,
      0.6,
      z,
      0.62,
      far ? 7 : 12,
    )
    b.tube(CREAM, x - 0.24, 0.6, z, 0.3, x + 0.24, 0.6, z, 0.3, 8)
  }
  const n = far ? 6 : 20
  for (let i = 0; i < n; i++)
    ball(
      b,
      i % 3 ? ORANGE : PEEL,
      (hash(i * 3) - 0.5) * 1.9,
      1.9 + hash(i * 5) * 0.9,
      0.2 - (i / n) * 4.6,
      0.48,
      undefined,
      far ? 5 : 8,
      far ? 3 : 5,
    )
  if (far) return
  b.box('#e8eef0', 0, 1.35, 4.42, 1.7, 0.7, 0.08)
  for (const s of [-1, 1]) {
    b.glow = 0.9
    ball(b, '#fff0b0', s * 0.95, 1.5, 4.45, 0.24, undefined, 8, 5)
    b.glow = 0
  }
  b.box('#c3ced4', 0, 0.85, 4.6, 2.7, 0.22, 0.2)
}
