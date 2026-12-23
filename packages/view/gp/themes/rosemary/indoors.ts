// Everything in the living room, the kitchen and the hall. Furniture stands on
// y = 0 and faces +z.
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, hang, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { FLOOR, face, prop, room, stationAt } from './draw'
import { HOUSE, roofAt } from './house'
import { CHALK, CREAM, GOLD, INK, RED, ROYAL } from './palette'
import { drawing, portrait, telly } from './pictures'

const { north: N, south: S, half: W, wall: H } = HOUSE
const CRAYON = [
  RED,
  GOLD,
  '#2fae5e',
  '#1f8bd6',
  '#8d6be0',
  '#ff8a3d',
  '#ff7fb0',
]

/** Crayons, laid end to end, keep the karts on the floor. */
function crayons(stage: Stage) {
  let k = 0
  for (let z = S - 4; z > N + 6; z -= 7.2)
    for (const side of [-1, 1]) {
      const c = CRAYON[k++ % CRAYON.length]
      room(stage, z, (b, far) => {
        const [x, y, r] = [side * 12.1, 0.52, 0.52]
        const n = far ? 4 : 7
        const [z0, z1] = [z + 3.4, z - 3.4]
        const band = (color: string, at: number, wide: number, thick: number) =>
          b.tube(color, x, y, at, thick, x, y, at - wide, thick, n, false)
        b.tube(c, x, y, z0, r, x, y, z1 + 1.3, r, n)
        b.tube(c, x, y, z1 + 1.3, 0.42, x, y, z1, 0.14, n)
        if (far) return
        band(CHALK, z0 - 0.7, 0.25, 0.56)
        band(INK, z0 - 1.1, 0.12, 0.55)
        band(CHALK, z1 + 2.4, 0.25, 0.56)
      })
    }
}

/** The tree. It should have come down in January. */
export const TREE = { x: 14.8, z: -14, tall: 15 }

/** How far the boughs reach at a height, and where each tier starts. */
const tier = (t: number) => ({ r: 5 * (1 - t * 0.86), y: 1.8 + t * 11.6 })

/** Places on the tree's outside, from the foot to the top. */
export function boughs(n: number, out = 1): [number, number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const u = ((i + 0.5) / n) * 6
    const t = Math.floor(u) / 6
    const f = u - Math.floor(u)
    const { r, y } = tier(t)
    const a = i * 2.39996
    const w = r * (0.95 - 0.52 * f) * out
    return [Math.cos(a) * w, y + f * (4 - t) * 0.5, Math.sin(a) * w]
  })
}

function tree(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.tube('#6e4630', 0, 0, 0, 0.8, 0, 4, 0, 0.6, far ? 5 : 8, false)
  b.kind = KIND.plain
  lathe(
    b,
    RED,
    0,
    0,
    0,
    [
      [3, 0],
      [2.6, 0.5],
      [0.9, 0.8],
    ],
    far ? 7 : 14,
  )
  b.kind = KIND.leaf
  const tiers = far ? 3 : 6
  const tones = [
    '#1f6b45',
    '#267a4e',
    '#2f8a56',
    '#38985f',
    '#44a669',
    '#52b475',
  ]
  for (let i = 0; i < tiers; i++) {
    const { r, y } = tier(i / tiers)
    const sides = far ? 7 : 13
    const h = far ? 6 : 4.4 - (i / tiers) * 1.3
    b.cone(tones[far ? i * 2 : i], 0, y, 0, r, h, sides, i * 0.7, 0.6)
    // A darker underside closes each tier from below.
    lathe(
      b,
      '#174f36',
      0,
      y,
      0,
      [
        [0.4, 0.4],
        [r, 0],
      ],
      sides,
      i * 0.7,
    )
  }
  b.kind = KIND.gloss
  boughs(far ? 10 : 60).forEach(([x, y, z], i) =>
    ball(
      b,
      [RED, GOLD, '#fff8ec', '#3a9be8', '#ff7fb0'][i % 5],
      x,
      y,
      z,
      far ? 0.5 : 0.36,
      undefined,
      far ? 4 : 7,
      far ? 3 : 5,
    ),
  )
  b.kind = KIND.plain
  b.glow = 0.7
  const star = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5
    const r = i % 2 ? 0.55 : 1.4
    return [Math.cos(a) * r, 15.9 + Math.sin(a) * r] as const
  })
  plate(b, '#ffc22e', star, -0.24, 0.24)
  b.glow = 0
}

export function present(
  b: Bag,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color: string,
  bow: string,
) {
  b.box(color, x, y + h / 2, z, w, h, w * 0.9)
  b.box(bow, x, y + h / 2 + 0.02, z, w * 0.2, h + 0.06, w * 0.94)
  b.box(bow, x, y + h / 2 + 0.02, z, w * 1.04, h + 0.06, w * 0.18)
  for (const s of [-1, 1])
    b.box(
      bow,
      x + s * w * 0.18,
      y + h + 0.1 * w,
      z,
      w * 0.34,
      w * 0.14,
      w * 0.2,
      { z: s * 0.6 },
    )
}

/** Its back is to the wall. */
function fireplace(b: Bag, far: boolean) {
  b.kind = KIND.brick
  for (const s of [-1, 1]) b.box('#c4603f', s * 4.2, 3.6, 0, 2.4, 7.2, 3)
  b.box('#c4603f', 0, 6.2, 0, 6.4, 2, 3)
  b.box('#b5553a', 0, 12, -0.4, 8, 10, 2.2)
  b.kind = KIND.plain
  b.box('#4a2f2a', 0, 2.8, -1.2, 6.4, 5.4, 0.3)
  b.kind = KIND.wood
  b.box('#8f5a33', 0, 7.5, 0.5, 12, 0.7, 4.2)
  for (const s of [-1, 1])
    b.tube(
      '#6e4630',
      s * -1.8,
      0.7 + (s + 1) * 0.2,
      0.4,
      0.45,
      s * 1.8,
      0.7,
      -0.2,
      0.45,
      6,
    )
  b.kind = KIND.rock
  b.box('#8b8f96', 0, 0.2, 1.8, 11, 0.4, 3.4)
  b.kind = KIND.plain
  b.glow = 1
  for (let i = 0; i < (far ? 2 : 6); i++) {
    b.sway = 0.08
    b.phase = i * 0.17
    b.cone(
      i % 2 ? '#ffa31e' : '#ff5a14',
      -1.6 + i * 0.66,
      1,
      0.1 + (i % 2) * 0.3,
      0.6,
      1.8 + (i % 3) * 0.7,
      5,
      i,
      0.9,
    )
  }
  b.sway = b.phase = b.glow = 0
  if (far) return
  for (const x of [-5, 5]) {
    b.tube(GOLD, x, 7.8, 0.7, 0.4, x, 9, 0.7, 0.16, 7)
    b.tube(CHALK, x, 9, 0.7, 0.2, x, 10.2, 0.7, 0.2, 6)
    b.glow = 1
    b.cone('#ffa31e', x, 10.2, 0.7, 0.16, 0.6, 5)
    b.glow = 0
  }
}

/** A sofa's parts, for the armchair too. `w` is the width of the seat. */
export function couch(
  b: Bag,
  far: boolean,
  w: number,
  c: string,
  light: string,
  cushions: readonly string[] = [],
) {
  b.box(c, 0, 1.4, 0, w, 2.2, 5.4)
  b.box(c, 0, 4, -2.2, w, 5, 1.6)
  const n = far ? 5 : 9
  b.tube(light, -w / 2, 6.4, -2.2, 0.85, w / 2, 6.4, -2.2, 0.85, n)
  for (const s of [-1, 1]) {
    const x = (s * (w - 0.2)) / 2
    b.box(c, x, 2.4, 0.2, 1.4, 3.2, 5.6)
    b.tube(light, x, 4, -2.4, 0.85, x, 4, 3.1, 0.85, n)
  }
  const seats = Math.max(1, Math.round((w - 1.4) / 3.6))
  const wide = (w - 1.6) / seats
  for (let i = 0; i < seats; i++)
    b.box(light, -w / 2 + 0.8 + wide * (i + 0.5), 2.9, 0.4, wide - 0.1, 1, 4.6)
  if (far) return
  for (const s of [-1, 1])
    for (const z of [-2.2, 2.4])
      b.tube(
        '#6e4630',
        s * (w / 2 - 0.6),
        0.4,
        z,
        0.3,
        s * (w / 2 - 0.6),
        0,
        z,
        0.2,
        6,
      )
  cushions.forEach((k, i) =>
    b.box(
      k,
      -w / 2 + 1.9 + ((w - 3.8) * i) / Math.max(1, cushions.length - 1),
      4.5,
      -1,
      2.3,
      2.1,
      0.8,
      { x: -0.3, z: 0.2 - i * 0.3 },
    ),
  )
}

export function floorLamp(b: Bag, far: boolean, shade = '#ffc76a') {
  b.tube(GOLD, 0, 0, 0, 1.2, 0, 0.3, 0, 1, far ? 6 : 10)
  b.tube(GOLD, 0, 0.3, 0, 0.16, 0, 9, 0, 0.12, far ? 4 : 6)
  b.glow = 0.7
  const n = far ? 7 : 14
  for (const profile of [
    [
      [1.8, 0],
      [1.1, 2.4],
    ],
    [
      [1.05, 2.4],
      [1.75, 0],
    ],
  ] as const)
    lathe(b, shade, 0, 8, 0, profile, n)
  b.glow = 0
}

const SPINES = [
  '#c9402f',
  '#2f7fd0',
  '#ffc531',
  '#2fae5e',
  '#8d6be0',
  '#fff3dc',
  '#e8674a',
  '#2b3a63',
]

/** Shelves as high as a house, full of books and toys. */
function shelves(b: Bag, far: boolean) {
  b.kind = KIND.wood
  for (const x of [-5.6, 5.6]) b.box('#9a6438', x, 6, 0, 0.5, 12, 2.6)
  b.box('#7d5233', 0, 6, -1.1, 11, 12, 0.3)
  for (let r = 0; r < 5; r++)
    b.box('#a8703f', 0, 0.3 + r * 2.9, 0, 11.6, 0.4, 2.6)
  b.kind = KIND.plain
  for (let r = 0; r < 4; r++) {
    let x = -5.1
    for (let k = 0; x < 4.6; k++) {
      const seed = r * 31 + k * 7
      const w = far ? 2.4 : 0.35 + hash(seed) * 0.5
      const h = 1.5 + hash(seed * 3) * 0.8
      if (r === 1 && x > -1.6 && x < 2) {
        // Room for a globe.
        x = 2
        continue
      }
      b.box(
        SPINES[Math.floor(hash(seed * 5) * 8)],
        x + w / 2,
        0.5 + r * 2.9 + h / 2,
        0.2,
        w - 0.05,
        h,
        1.7,
      )
      x += w
    }
  }
  if (far) return
  b.tube(GOLD, 0.2, 3.4, 0.3, 0.6, 0.2, 3.7, 0.3, 0.2, 8)
  ball(
    b,
    (r, s) => ((r * 3 + s) % 5 < 2 ? '#5db85a' : '#3a9be8'),
    0.2,
    4.7,
    0.3,
    1,
    undefined,
    12,
    7,
  )
}

/** A bear who has seen every race. */
export function teddy(b: Bag, far: boolean) {
  const [c, l] = ['#c08044', '#e8ba82']
  const n = far ? 7 : 12
  const m = far ? 4 : 8
  ball(b, c, 0, 2.2, 0, 2.1, 2.3, n, m)
  ball(b, l, 0, 2, 0.8, 1.5, 1.7, n, m)
  ball(b, c, 0, 5.5, 0.1, 1.8, 1.6, n, m)
  for (const s of [-1, 1]) {
    ball(b, c, s * 1.4, 6.8, 0, 0.7, undefined, far ? 5 : 9, far ? 3 : 5)
    b.tube(c, s * 1.5, 3.4, 0.3, 0.75, s * 2.6, 1.9, 1.6, 0.7, far ? 5 : 8)
    b.tube(c, s * 1, 0.8, 0.6, 0.95, s * 1.6, 0.8, 3, 0.9, far ? 5 : 9)
    if (far) continue
    b.tube(l, s * 1.6, 0.8, 3, 0.7, s * 1.62, 0.8, 3.1, 0.6, 9)
    ball(b, l, s * 1.4, 6.8, 0.42, 0.42, undefined, 7, 4)
    ball(b, INK, s * 0.62, 5.8, 1.62, 0.2, 0.26, 7, 4)
  }
  ball(b, l, 0, 5.1, 1.5, 0.8, 0.62, far ? 6 : 10, far ? 3 : 6)
  if (far) return
  ball(b, INK, 0, 5.45, 2.2, 0.28, 0.2, 7, 4)
  for (const s of [-1, 1])
    b.box(RED, s * 0.8, 3.95, 1.65, 1.2, 0.9, 0.4, { z: s * 0.3 })
  b.box('#b82a22', 0, 3.95, 1.8, 0.5, 0.5, 0.5)
}

/** Building blocks, stacked into a castle. */
function blocks(b: Bag, far: boolean) {
  const cube = (c: string, x: number, y: number, z: number, s = 1.6) =>
    b.box(c, x, y + s / 2, z, s, s, s, { y: x * 0.1 })
  cube(RED, -1.8, 0, 0)
  cube(ROYAL, 0, 0, 0.2)
  cube(GOLD, 1.9, 0, 0)
  cube('#2fae5e', -0.9, 1.6, 0)
  cube('#ff8a3d', 1, 1.6, 0.1)
  if (far) return
  cube('#8d6be0', 0, 3.2, 0)
  b.cone(RED, 0, 4.8, 0, 1.1, 1.7, 4, Math.PI / 4)
  cube('#ff7fb0', 3.6, 0, 1.2)
}

function fridge(b: Bag, far: boolean) {
  b.kind = KIND.gloss
  b.box('#dfeaec', 0, 6, 0, 7, 12, 5.4)
  b.kind = KIND.plain
  b.box('#a9b9be', 0, 8.4, 2.75, 7, 0.16, 0.1)
  if (far) return
  for (const y of [6, 10.4])
    b.tube('#8fa2aa', -2.9, y - 1, 3, 0.16, -2.9, y + 1, 3, 0.16, 6)
  for (let i = 0; i < 12; i++)
    b.box(
      [RED, GOLD, '#2fae5e', '#1f8bd6', '#8d6be0'][i % 5],
      -1.4 + hash(i) * 4.4,
      0.8 + hash(i * 3) * 2.4,
      2.8,
      0.36,
      0.36,
      0.14,
    )
}

/** Worktops, and a snack as big as a car. */
function counters(b: Bag, far: boolean) {
  b.box('#5f8a6c', 0, 2.4, 0, 14, 4.8, 5)
  b.kind = KIND.gloss
  b.box('#f4ead6', 0, 4.95, 0.2, 14.6, 0.5, 5.6)
  b.kind = KIND.plain
  if (!far)
    for (let i = 0; i < 4; i++) {
      b.box('#6f9c7c', -5.1 + i * 3.4, 2.3, 2.55, 2.9, 3.8, 0.16)
      b.tube(
        GOLD,
        -4 + i * 3.4,
        3.4,
        2.7,
        0.12,
        -4 + i * 3.4,
        2.6,
        2.7,
        0.12,
        5,
      )
    }
  const n = far ? 7 : 14
  lathe(
    b,
    (j) => (j < 1 ? '#ffffff' : '#c9e6ef'),
    -4.4,
    5.2,
    0.6,
    [
      [0.9, 0],
      [1.05, 2.4],
      [1.1, 3.2],
    ],
    n,
  )
  lathe(
    b,
    '#ffffff',
    -1,
    5.2,
    0.8,
    [
      [1.2, 0],
      [2.2, 0.35],
      [2.2, 0.45],
      [0, 0.4],
    ],
    n,
  )
  for (let i = 0; i < 4; i++) {
    const x = -1.4 + (i % 2) * 0.9
    const y = 5.6 + i * 0.24
    const z = 0.8 + (i > 1 ? 0.4 : -0.4)
    lathe(
      b,
      '#c98645',
      x,
      y,
      z,
      [
        [0.9, 0],
        [1, 0.14],
        [0.8, 0.32],
        [0, 0.34],
      ],
      far ? 6 : 10,
    )
    if (!far)
      for (let k = 0; k < 5; k++)
        ball(
          b,
          '#4a2c1f',
          x + Math.cos(k * 1.3) * 0.5,
          y + 0.33,
          z + Math.sin(k * 1.3) * 0.5,
          0.12,
          undefined,
          5,
          3,
        )
  }
  if (far) return
  lathe(
    b,
    (j) => (j < 3 ? '#3a7fc4' : CHALK),
    3,
    5.2,
    0.2,
    [
      [1, 0],
      [1.4, 0.6],
      [1.4, 1.8],
      [1, 2.3],
      [0.9, 2.6],
      [0.2, 2.9],
      [0.3, 3.2],
      [0, 3.4],
    ],
    12,
  )
}

function table(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#b97c44', 0, 5.2, 0, 7, 0.6, 14)
  for (const x of [-2.8, 2.8])
    for (const z of [-6, 6]) b.box('#9a6438', x, 2.5, z, 0.7, 5, 0.7)
  b.kind = KIND.plain
  b.box(CHALK, 0, 5.54, 0, 2.6, 0.1, 14.4)
  lathe(
    b,
    '#3a7fc4',
    0,
    5.6,
    0,
    [
      [0.8, 0],
      [2, 1],
      [1.9, 1.1],
      [0, 0.7],
    ],
    far ? 7 : 14,
  )
  for (let i = 0; i < (far ? 3 : 7); i++)
    ball(
      b,
      ['#ff8a1f', RED, '#8cc63f'][i % 3],
      Math.cos(i * 2.4) * 0.9,
      6.7 + (i > 4 ? 0.7 : 0),
      Math.sin(i * 2.4) * 0.9,
      0.65,
      undefined,
      far ? 5 : 9,
      far ? 3 : 6,
    )
  if (far) return
  for (const z of [-4.4, 0, 4.4]) {
    // Chairs along the side that drivers see.
    b.kind = KIND.wood
    b.box('#caa06a', 5.2, 3, z, 2.8, 0.4, 2.8)
    b.box('#caa06a', 6.5, 5.2, z, 0.4, 4.4, 2.8)
    for (const s of [-1, 1])
      for (const k of [-1, 1])
        b.box('#a8703f', 5.2 + s * 1.2, 1.5, z + k * 1.2, 0.3, 3, 0.3)
    b.kind = KIND.plain
    lathe(
      b,
      '#ffffff',
      2.3,
      5.5,
      z,
      [
        [0.7, 0],
        [1.1, 0.16],
        [0, 0.1],
      ],
      12,
    )
  }
}

/** Stairs to the bedrooms. They climb toward -x; their open side is +z. */
function stairs(b: Bag, far: boolean) {
  const n = far ? 5 : 11
  for (let i = 0; i < n; i++) {
    const x = 8 - (16 * (i + 0.5)) / n
    const y = (9.5 * (i + 1)) / n
    b.kind = KIND.wood
    b.box(i % 2 ? '#d9a466' : '#cf985a', x, y / 2, 0, 16 / n, y, 5.6)
    b.kind = KIND.plain
    b.box('#c9402f', x, y + 0.03, 0.2, 16 / n + 0.02, 0.08, 3)
    if (!far) b.box(CHALK, x, y + 1.3, 2.6, 0.26, 2.6, 0.26)
  }
  b.kind = KIND.wood
  b.tube('#8f5a33', 8.2, 3.6, 2.6, 0.3, -8, 12.4, 2.6, 0.3, far ? 4 : 7)
  b.box('#8f5a33', 8.6, 2.2, 2.6, 1, 4.4, 1)
  ball(b, '#a8703f', 8.6, 5, 2.6, 0.8, undefined, far ? 6 : 10, far ? 3 : 6)
  b.kind = KIND.plain
}

function coats(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#9a6438', 0, 8, 0, 11, 0.9, 0.5)
  b.box('#9a6438', 0, 0.9, 1.2, 9, 0.4, 2.6)
  for (const x of [-4, 4]) b.box('#7d5233', x, 0.4, 1.2, 0.5, 0.9, 2.2)
  b.kind = KIND.plain
  const tones = ['#2f7fd0', '#ffc531', '#ff7fb0', '#2fae5e']
  tones.forEach((c, i) => {
    const x = -4 + i * 2.7
    const up = i % 2
    b.box(GOLD, x, 7.8, 0.5, 0.3, 0.3, 0.7)
    lathe(
      b,
      c,
      x,
      2.8 + up * 1.2,
      0.9,
      [
        [1.2, 0],
        [1, 2.6],
        [0.5, 4 - up * 0.6],
        [0.2, 4.6 - up * 0.8],
      ],
      far ? 5 : 9,
    )
    if (far) return
    // Boots, more or less in pairs.
    for (const s of [-0.4, 0.4]) {
      b.box(tones[(i + 2) % 4], x + s, 1.75, 1.2, 0.6, 1.2, 0.7)
      b.box(tones[(i + 2) % 4], x + s, 1.35, 1.6, 0.6, 0.5, 1.2)
    }
  })
}

/** Rails of a toy train. It goes from one tunnel to the other. */
function trainTrack(stage: Stage) {
  room(stage, -32, (b, far) => {
    const z = -32
    b.kind = KIND.metal
    for (const k of [-1, 1])
      b.box('#c4ccd4', 0, 0.06, z + k * 0.85, W * 2 - 8, 0.12, 0.14)
    b.kind = KIND.wood
    for (let i = 0; i < (far ? 0 : 22); i++)
      b.box('#8f5a33', -W + 4.4 + i * 1.55, 0.03, z, 0.5, 0.06, 2.6)
    b.kind = KIND.plain
    for (const s of [-1, 1]) {
      const from = b.pos.length
      plate(
        b,
        s < 0 ? RED : ROYAL,
        [
          [-3.4, 0],
          [-1.7, 0],
          [-1.7, 3.4],
          [1.7, 3.4],
          [1.7, 0],
          [3.4, 0],
          [3.4, 5],
          [0, 7],
          [-3.4, 5],
        ],
        -0.6,
        4,
        CREAM,
      )
      b.box(INK, 0, 1.8, 3.6, 3.4, 3.4, 0.2)
      b.rework(from, (v) => v.set(s * (14.2 + v.z), v.y, z - s * v.x))
    }
  })
}

/** Rings, stars and a fringe on the rug where the karts line up. */
function rug(stage: Stage) {
  const y = 0.035
  const [z0, z1] = [21, -21]
  const strip = (
    b: Bag,
    c: string,
    x0: number,
    x1: number,
    a: number,
    d: number,
    lift = 0,
  ) =>
    face(
      b,
      c,
      [x0, y + lift, a],
      [x1, y + lift, a],
      [x0, y + lift, d],
      [x1, y + lift, d],
    )
  for (let z = z0; z > z1; z -= 7)
    room(stage, z - 3.5, (b, far) => {
      const e = z - 7
      strip(b, '#c23a33', -9.6, 9.6, z, e)
      strip(b, GOLD, -9, -8.3, z, e, 0.012)
      strip(b, GOLD, 8.3, 9, z, e, 0.012)
      if (far) return
      strip(b, '#8f2430', -8.1, -7.1, z, e, 0.012)
      strip(b, '#8f2430', 7.1, 8.1, z, e, 0.012)
      // Diamonds down the borders, and a star in every field.
      const h = y + 0.02
      for (let k = 0; k < 4; k++)
        for (const x of [-7.6, 7.6]) {
          const c = z - 0.9 - k * 1.75
          face(
            b,
            CREAM,
            [x, h, c + 0.55],
            [x + 0.36, h, c],
            [x - 0.36, h, c],
            [x, h, c - 0.55],
          )
        }
      const c = z - 3.5
      for (const x of [-3.6, 0, 3.6]) {
        const hub = b.vert(x, h, c, ink(GOLD))
        const rim = Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2
          const r = i % 2 ? 0.62 : 1.5
          return b.vert(
            x + Math.cos(a) * r,
            h,
            c + Math.sin(a) * r,
            ink(i % 4 ? '#ffd97a' : CREAM),
          )
        })
        rim.forEach((v, i) => b.tri(hub, rim[(i + 1) % 16], v))
      }
    })
  for (const [z, d] of [
    [z0, 1],
    [z1, -1],
  ])
    room(stage, z - d, (b, far) => {
      strip(b, GOLD, -9.6, 9.6, d > 0 ? z : z + 0.9, d > 0 ? z - 0.9 : z, 0.015)
      if (far) return
      for (let i = 0; i < 24; i++)
        b.box(CREAM, -9.4 + i * 0.817, 0.04, z + d * 0.45, 0.3, 0.05, 0.9)
    })
}

/** A picture on a wall, with a frame. `yaw` is the way that a viewer looks. */
function picture(
  stage: Stage,
  key: string,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  [x, y, z]: readonly [number, number, number],
  yaw: number,
  w: number,
  h: number,
  frame: string | null,
  lit = false,
) {
  stage.signs.picture(key, 2, draw, x, FLOOR + y, z, yaw, w, h, { lit })
  if (!frame) return
  prop(
    stage,
    stationAt(z),
    x + Math.sin(yaw) * 0.2,
    FLOOR + y,
    z - Math.cos(yaw) * 0.2,
    yaw,
    (b) => {
      b.foot = 1
      b.box(frame, 0, 0, 0, w + 0.9, h + 0.9, 0.3)
      b.foot = 0.8
    },
  )
}

export function* indoors(stage: Stage): Generator<string, void> {
  crayons(stage)
  yield 'crayons'
  rug(stage)
  yield 'rug'
  trainTrack(stage)
  yield 'trainTrack'
  const west = -W + 0.9
  const [L, R] = [-Math.PI / 2, Math.PI / 2]
  const put = (
    x: number,
    z: number,
    yaw: number,
    draw: (b: Bag, far: boolean) => void,
    scale = 1,
  ) => prop(stage, stationAt(z), x, FLOOR, z, yaw, draw, scale)

  put(TREE.x, TREE.z, 0, tree)
  room(stage, TREE.z, (b, far) => {
    const heap: [number, number, number, number, string, string][] = [
      [11.9, -18.6, 2, 1.6, ROYAL, GOLD],
      [14.4, -20.4, 2.6, 2.2, '#2fae5e', '#ffffff'],
      [17.6, -20, 1.8, 2.8, GOLD, RED],
      [18.2, -9.4, 2.4, 1.6, '#ff7fb0', '#ffffff'],
      [15.8, -7.6, 1.8, 1.8, RED, GOLD],
      [13.4, -8.4, 1.5, 1.1, '#8d6be0', GOLD],
    ]
    for (const [x, z, w, h, c, bow] of far ? heap.slice(0, 4) : heap)
      present(b, x, 0, z, w, h, c, bow)
  })
  put(west + 0.6, -14, L, fireplace)
  picture(
    stage,
    'portrait',
    portrait,
    [west + 2.1, 11.4, -14],
    L,
    7.6,
    3.8,
    GOLD,
  )
  put(west + 4, 4.6, L - 0.5, (b, far) =>
    couch(b, far, 6, '#3f8f86', '#4ba69c', [GOLD]),
  )
  put(west + 2, 9.6, 0, floorLamp)
  put(west + 0.8, 16.6, L, shelves, 0.86)
  put(-16, -26, L - 0.35, teddy)
  put(17, -27.4, R, blocks)
  // The television. It is not a good influence.
  room(stage, 3.4, (b) => {
    b.kind = KIND.wood
    b.box('#8f5a33', 17.6, 1.2, 3.4, 3.4, 2.4, 11)
    b.kind = KIND.plain
    b.box(INK, 18, 6.4, 3.4, 0.7, 6.4, 11.4)
    b.box('#39424f', 18, 2.8, 3.4, 1.2, 1, 3)
  })
  picture(stage, 'telly', telly, [17.55, 6.4, 3.4], R, 10.6, 5.6, null, true)
  stage.signs.add(
    'THE TREE COMES DOWN TOMORROW',
    'board',
    15.86,
    FLOOR + 1.25,
    3.4,
    R,
    8,
    1.7,
    false,
  )
  // Kitchen.
  put(16.6, 41, R, fridge)
  put(17.4, 29.6, R, counters)
  put(-16.4, 34, 0, table)
  picture(stage, 'drawing0', drawing(0), [13.8, 5.4, 40.4], R, 3.6, 2, null)
  picture(stage, 'drawing1', drawing(1), [13.8, 10.4, 41.2], R, 3.6, 2, null)
  // Hall.
  put(-15.6, -52, L, stairs)
  put(W - 1.5, -42, R, coats)
  for (const z of [34, -46])
    room(stage, z, (b, far) => {
      for (const x of [-6, 6]) {
        b.tube(INK, x, roofAt(x), z, 0.06, x, 11.6, z, 0.06, 3)
        lathe(
          b,
          '#2f8f83',
          x,
          10.4,
          z,
          [
            [1.5, 0],
            [1.1, 0.8],
            [0.3, 1.3],
          ],
          far ? 6 : 12,
        )
        b.glow = 1
        ball(b, '#ffc76a', x, 10.4, z, 0.7, undefined, far ? 5 : 9, far ? 3 : 5)
        b.glow = 0
      }
    })
  // Bunting under the beams, for the start.
  room(stage, 8, (b, far) => {
    if (far) return
    const path = hang([-W + 1, H - 1, 8], [W - 1, H - 1, 8], 1.6, 20)
    pipe(b, CREAM, path, 0.05, 3)
    path.slice(0, -1).forEach(([x, y, z], i) => {
      const c = ink([RED, GOLD, CREAM, '#2fae5e', ROYAL][i % 5])
      const v = [
        b.vert(x, y, z, c),
        b.vert(x + 1.5, y - 0.1, z, c),
        b.vert(x + 0.75, y - 1.5, z, c, 0.9),
      ]
      b.idx.push(v[0], v[2], v[1], v[0], v[1], v[2])
    })
  })
  // Lamplight for the last lap.
  const light = (x: number, y: number, z: number, r: number, power = 1.2) =>
    stage.lamps.add(x, FLOOR + y, z, '#ffbe73', r, power)
  for (const z of [34, -46]) for (const x of [-6, 6]) light(x, 9, z, 17)
  for (const z of [14, -4, -24]) light(0, 9, z, 18, 1)
  light(-16, 3, -14, 9, 2)
  light(west + 2, 8, 9.6, 9)
}
