// The vegetable patch, the back fence, the pool and the patio.
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { stringLights, umbrella } from '../../town'
import { FLOW, type Sheet } from '../../water'
import { patch, prop } from './draw'
import {
  CHALK,
  CREAM,
  DIRT,
  FENCE,
  GOLD,
  INK,
  PARTY,
  RED,
  ROYAL,
  STEEL,
  TERRACOTTA,
} from './palette'
import { tag } from './tags'
import { FAMILY, fanLooks, person } from './people'

const R = ROSEMARY

/** Turns a site beside the road, so that drivers see its front in time. */
const turned = <P extends { yaw: number }>(at: P, by: number): P => ({
  ...at,
  yaw: at.yaw + by,
})
type Veg = (b: Bag, far: boolean, seed: number) => void

// ---- Vegetables -------------------------------------------------------

function leaves(
  b: Bag,
  x: number,
  y: number,
  z: number,
  n: number,
  long: number,
  seed: number,
  c = '#5cab3f',
) {
  b.kind = KIND.leaf
  b.sway = 0.07
  for (let i = 0; i < n; i++) {
    const a = seed + (i / n) * Math.PI * 2
    const out = long * (0.45 + hash(seed + i) * 0.35)
    b.tube(
      i % 2 ? c : '#79c24f',
      x,
      y,
      z,
      0.12 * long * 0.5,
      x + Math.cos(a) * out,
      y + long * (0.75 + hash(i) * 0.3),
      z + Math.sin(a) * out,
      0.02,
      4,
      false,
    )
  }
  b.sway = 0
  b.kind = KIND.plain
}

const carrot: Veg = (b, far, seed) => {
  lathe(
    b,
    (j) => (j % 2 ? '#ff8a2e' : '#f77a1c'),
    0,
    -0.5,
    0,
    [
      [0.95, 0],
      [1.15, 0.9],
      [1.2, 1.7],
      [0.8, 2.3],
      [0.3, 2.45],
    ],
    far ? 6 : 12,
  )
  leaves(b, 0, 1.9, 0, far ? 4 : 9, 3, seed)
}
export const pumpkin: Veg = (b, far, seed) => {
  const n = far ? 8 : 20
  b.kind = KIND.gloss
  lathe(
    b,
    (_, k) => (k % 2 ? '#f58220' : '#e06c14'),
    0,
    0,
    0,
    [
      [0.7, 0],
      [1.75, 0.5],
      [2, 1.2],
      [1.7, 2],
      [0.6, 2.35],
    ],
    n,
    seed,
  )
  b.kind = KIND.plain
  b.tube('#5f8a3a', 0, 2.2, 0, 0.3, 0.3, 3, 0, 0.2, 5)
}
const melon: Veg = (b, far) => {
  const n = far ? 8 : 18
  ball(
    b,
    (_, k) => (k % 3 ? '#3f9a45' : '#a9d86a'),
    0,
    1.4,
    0,
    2.1,
    1.5,
    n,
    far ? 4 : 8,
  )
}
const cabbage: Veg = (b, far, seed) => {
  b.kind = KIND.leaf
  const n = far ? 4 : 9
  for (let i = 0; i < n; i++) {
    const a = seed + i * 2.4
    const r = i < n / 2 ? 1.3 : 0.8
    b.lump(
      i % 2 ? '#a8d86a' : '#86c455',
      Math.cos(a) * r,
      0.7 + (i / n) * 0.6,
      Math.sin(a) * r,
      0.95,
      0.75,
      0.95,
      seed + i,
      0,
      '#c4e88a',
    )
  }
  b.lump('#d2f09a', 0, 1.2, 0, 1.1, 1, 1.1, seed)
  b.kind = KIND.plain
}
const tomato: Veg = (b, far, seed) => {
  for (const [x, z] of [
    [-0.9, 0],
    [0.9, 0],
  ])
    b.tube('#d9b27a', x, -0.4, z, 0.12, x * 0.5, 6.6, z, 0.1, 4)
  b.kind = KIND.leaf
  b.sway = 0.04
  for (let i = 0; i < (far ? 2 : 5); i++)
    b.lump(
      i % 2 ? '#4f9a3c' : '#62ad45',
      (hash(seed + i) - 0.5) * 1.2,
      1.3 + i * (far ? 2.6 : 1.05),
      (hash(seed * 3 + i) - 0.5) * 1.2,
      1.3,
      far ? 1.7 : 1,
      1.3,
      seed + i,
    )
  b.kind = KIND.gloss
  for (let i = 0; i < (far ? 4 : 11); i++) {
    const a = seed + i * 2.4
    ball(
      b,
      i % 5 ? '#e8342a' : '#ffa63a',
      Math.cos(a) * 1.35,
      0.9 + (i / (far ? 4 : 11)) * 5,
      Math.sin(a) * 1.35,
      0.5,
      0.44,
      far ? 5 : 9,
      far ? 3 : 6,
    )
  }
  b.sway = 0
  b.kind = KIND.plain
}
const corn: Veg = (b, far, seed) => {
  b.phase = hash(seed)
  for (let i = 0; i < (far ? 2 : 3); i++) {
    const a = seed + i * 2.2
    const [x, z] = [Math.cos(a) * 1.1, Math.sin(a) * 1.1]
    b.kind = KIND.leaf
    b.sway = 0.05
    b.tube(
      '#79b04a',
      x,
      -0.4,
      z,
      0.2,
      x,
      7.4 + hash(i + seed),
      z,
      0.08,
      far ? 3 : 5,
    )
    for (let k = 0; k < (far ? 3 : 7); k++) {
      const t = a + k * 2.3
      const y = 1 + k * (far ? 2 : 0.85)
      b.sway = 0.12
      pipe(
        b,
        k % 2 ? '#5fa63f' : '#86c455',
        [
          [x, y, z],
          [x + Math.cos(t) * 1.1, y + 1.1, z + Math.sin(t) * 1.1],
          [x + Math.cos(t) * 2, y + 0.5, z + Math.sin(t) * 2],
        ],
        (u) => 0.26 * (1 - u) + 0.03,
        3,
      )
    }
    b.sway = 0.05
    b.kind = KIND.plain
    if (!far) b.tube('#ffd23a', x + 0.35, 3.4, z, 0.34, x + 0.8, 5, z, 0.16, 7)
    b.cone('#d9b86a', x, 7.4, z, 0.4, 1.5, 5)
  }
  b.sway = b.phase = 0
}
/** Sunflowers watch the race. */
const sunflower: Veg = (b, far, seed) => {
  const tall = 7.5 + hash(seed) * 2.5
  b.phase = hash(seed)
  b.kind = KIND.leaf
  b.sway = 0.05
  b.tube('#5f9a3a', 0, -0.4, 0, 0.26, 0, tall, 0, 0.17, far ? 3 : 6)
  if (!far)
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1
      b.box('#6fb044', s * 0.9, 1.8 + i * 1.2, 0, 1.7, 0.1, 0.9, { z: s * 0.5 })
    }
  b.kind = KIND.plain
  const n = far ? 8 : 16
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const [x, y] = [Math.cos(a), Math.sin(a)]
    b.tube(
      i % 2 ? '#ffc928' : '#ffb01c',
      x * 0.9,
      tall + y * 0.9,
      0.3,
      far ? 0.6 : 0.36,
      x * 2,
      tall + y * 2,
      0.15,
      0.06,
      4,
    )
  }
  b.tube('#7a4a24', 0, tall, 0.1, 1.15, 0, tall, 0.6, 1.05, far ? 7 : 14)
  if (!far) {
    // It is glad that you came.
    for (const x of [-0.36, 0.36])
      ball(b, '#fff8ec', x, tall + 0.25, 0.62, 0.2, 0.26, 7, 5)
    for (const x of [-0.34, 0.34])
      ball(b, INK, x, tall + 0.24, 0.76, 0.1, 0.14, 6, 4)
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (1.18 + i * 0.16)
      b.box(
        '#fff8ec',
        Math.cos(a) * 0.55,
        tall + 0.05 + Math.sin(a) * 0.5,
        0.64,
        0.24,
        0.12,
        0.1,
        { z: a + Math.PI / 2 },
      )
    }
  }
  b.sway = b.phase = 0
}
const beans: Veg = (b, far, seed) => {
  for (let i = 0; i < 4; i++) {
    const a = seed + (i * Math.PI) / 2
    b.tube(
      '#c99a60',
      Math.cos(a) * 2.2,
      -0.4,
      Math.sin(a) * 2.2,
      0.13,
      0,
      8,
      0,
      0.1,
      4,
    )
    b.kind = KIND.leaf
    for (let k = 0; k < (far ? 2 : 5); k++) {
      const u = (k + 0.6) / (far ? 2.6 : 5.8)
      b.sway = 0.04
      b.lump(
        k % 2 ? '#4f9a3c' : '#86c455',
        Math.cos(a) * 2.2 * (1 - u),
        u * 7.4,
        Math.sin(a) * 2.2 * (1 - u),
        0.8 * (1.3 - u),
        far ? 1.6 : 0.9,
        0.8 * (1.3 - u),
        seed + i * 5 + k,
      )
      b.sway = 0
    }
    b.kind = KIND.plain
  }
}

function* garden(stage: Stage): Generator<string, void> {
  // Which vegetable stands where: nearest the road first, tall ones behind.
  const plan: [s0: number, s1: number, side: number, near: Veg, back: Veg][] = [
    [1030, 1050, -1, cabbage, corn],
    [1030, 1046, 1, carrot, tomato],
    [1052, 1072, -1, pumpkin, sunflower],
    [1048, 1068, 1, cabbage, beans],
    [1074, 1092, -1, carrot, sunflower],
    [1070, 1088, 1, melon, corn],
    [1094, 1110, -1, melon, corn],
    [1090, 1108, 1, pumpkin, tomato],
  ]
  for (const [n, [s0, s1, side, near, back]] of plan.entries()) {
    const gap = side > 0 ? 5.4 : 4.4
    for (let s = s0 + 2, i = 0; s <= s1; s += gap, i++) {
      const edge = reach(stage.sample(s), side)
      for (const [out, veg, size] of [
        [3.2, near, 0.92],
        [8, back, 1.05],
        [13, n % 2 ? back : sunflower, 1.1],
      ] as const) {
        const at = stage.site(s + (out > 5 ? 2 : 0), side * (edge + out))
        const k = n * 31 + i * 7 + out
        stage.stand(
          at,
          (b, far) => veg(b, far, k),
          size * (0.88 + hash(k) * 0.24),
          veg === sunflower ? (side < 0 ? 0.7 : -0.7) : 0,
        )
      }
    }
    // Beds of dug earth between planks.
    for (let s = s0; s < s1; s += 4) {
      const lat = side * (reach(stage.sample(s), side) + 3.2)
      const at = stage.site(s + 2, lat)
      stage.stand(at, (b) => {
        b.kind = KIND.rock
        b.box(DIRT[((s / 4) % 3) | 0], 0, 0.1, 0, 4.5, 0.7, 3.4)
        b.kind = KIND.wood
        b.box('#b97c44', 0, 0.2, 1.8, 4.6, 1, 0.24)
        b.kind = KIND.plain
      })
    }
    yield 'bed'
  }
  stage.notice(
    1032,
    -12.4,
    'THE VEGGIE PATCH. TRESPASSERS WILL BE FED',
    8.6,
    2,
    'wood',
    4.4,
  )
  stage.notice(1070, 12.6, 'SCARECROW ON DUTY. MOSTLY.', 7, 1.8, 'warn', 4.2)
  stage.notice(1096, -12.6, 'BEWARE OF THE ZUCCHINI', 7, 1.8, 'warn', 4.2)
  // A wheelbarrow and a watering can.
  stage.stand(
    stage.site(1048, -12),
    (b, far) => {
      b.kind = KIND.gloss
      plate(
        b,
        RED,
        [
          [-2, 1],
          [1.6, 1],
          [2.4, 2.6],
          [-2.6, 2.6],
        ],
        -1.1,
        1.1,
      )
      b.kind = KIND.plain
      b.box(DIRT[0], 0, 2.6, 0, 4, 0.5, 1.9)
      b.tube(INK, 2, 0.7, -0.2, 0.75, 2, 0.7, 0.2, 0.75, far ? 6 : 12)
      for (const z of [-0.9, 0.9])
        b.tube('#b97c44', 2, 0.8, z * 0.4, 0.12, -4, 2.3, z, 0.12, 4)
      ball(b, '#f58220', -0.4, 3.2, 0, 0.9, 0.7, 10, 6)
    },
    1.2,
    0.4,
  )
  stage.stand(
    stage.site(1090, 12.4),
    (b, far) => {
      const n = far ? 7 : 14
      b.kind = KIND.gloss
      lathe(
        b,
        '#2fa08c',
        0,
        0,
        0,
        [
          [1.5, 0],
          [1.6, 0.3],
          [1.35, 2.8],
          [1.2, 3],
        ],
        n,
      )
      b.tube('#2fa08c', 1.2, 1, 0, 0.3, 3.4, 3, 0, 0.22, 6)
      b.tube('#ffc531', 3.3, 2.8, 0, 0.3, 3.8, 3.4, 0, 0.7, n)
      pipe(
        b,
        '#ffc531',
        [
          [-1.3, 2.6, 0],
          [-2.8, 2.6, 0],
          [-2.6, 0.9, 0],
          [-1.4, 0.7, 0],
        ],
        0.16,
        5,
      )
      pipe(
        b,
        '#ffc531',
        [
          [-0.9, 2.9, 0],
          [0, 4, 0],
          [0.9, 2.9, 0],
        ],
        0.16,
        5,
      )
      b.kind = KIND.plain
    },
    1,
    0.8,
  )
  for (let s = 1040; s < 1110; s += 22) {
    const p = stage.onRoad(s, s % 44 ? 9.6 : -9.6)
    stage.lamps.add(p.x, p.y + 4.6, p.z, '#ffb566', 15, 1.2)
    stage.close({ ...p }, (b) => {
      b.tube('#7d5233', 0, -0.4, 0, 0.18, 0, 4.6, 0, 0.14, 5)
      b.box(INK, 0, 5.3, 0, 1, 0.16, 1)
      b.glow = 1
      b.box('#ffb84a', 0, 4.8, 0, 0.66, 0.8, 0.66)
      b.glow = 0
    })
  }
}

// ---- Fence ------------------------------------------------------------

/** One board of the fence, with a pointed top. */
function board(
  b: Bag,
  x: number,
  y: number,
  z: number,
  w: number,
  high: number,
  c: string,
) {
  b.box(c, x, y + high / 2 - 0.4, z, w - 0.08, high + 0.8, 0.22)
}

function fences(stage: Stage) {
  const high = 6.4
  crossing(stage, high)
  // Along both sides of the yard.
  for (const side of [-1, 1])
    for (let s = 1130; s < 1212; s += 1.7) {
      const p = stage.sample(s)
      const u = (s - p.s) as number
      const lat = side * (reach(p, side) + 9.5)
      const at = stage.site(s, lat)
      const x = at.x + p.tx * u
      const z = at.z + p.tz * u
      const k = Math.round(s / 1.7)
      stage.plot.at(s).forEach((b, level) => {
        if (level && k % 2) return
        b.kind = KIND.wood
        b.place(x, at.y, z, p.yaw + Math.PI / 2)
        board(
          b,
          0,
          0,
          0,
          level ? 3.4 : 1.7,
          high + (k % 2) * 0.24,
          FENCE[k % 3],
        )
        if (level === 0)
          for (const y of [1.2, 4.6])
            b.box('#a9875a', 0, y, side * -0.2, 1.74, 0.4, 0.16)
        b.home()
        b.kind = KIND.plain
      })
    }
}

/** The fence that the karts fly over. */
function crossing(stage: Stage, high: number) {
  const p = stage.onRoad(R.fence)
  const w = reach(p.p, 1)
  for (const side of [-1, 1])
    for (let i = 0; i < 26; i++) {
      const lat = side * (w + 1.2 + i * 1.7)
      const at = stage.site(R.fence, lat)
      stage.plot.at(R.fence).forEach((b, level) => {
        if (level && i % 2) return
        b.kind = KIND.wood
        b.place(at.x, at.y, at.z, p.yaw)
        board(
          b,
          0,
          0,
          0,
          level ? 3.4 : 1.7,
          high + (i % 2) * 0.24,
          FENCE[i % 3],
        )
        if (level === 0)
          for (const y of [1.2, 4.6])
            b.box('#a9875a', 0, y, 0.2, 1.74, 0.4, 0.16)
        b.home()
        b.kind = KIND.plain
      })
    }
  // Below the jump the boards end in the air.
  prop(stage, R.fence, p.x, p.y, p.z, p.yaw, (b, far) => {
    b.kind = KIND.wood
    const n = far ? 6 : 12
    for (let i = 0; i < n; i++)
      b.box(
        FENCE[i % 3],
        -w + ((i + 0.5) * 2 * w) / n,
        -3.4,
        -0.4,
        (2 * w) / n - 0.06,
        6.4,
        0.24,
      )
    b.kind = KIND.plain
    for (const x of [-w - 0.6, w + 0.6]) {
      b.box(RED, x, 1.6, 0, 0.9, 6.4, 0.9)
      b.box(CREAM, x, 5, 0, 1.3, 0.5, 1.3)
      ball(b, GOLD, x, 5.9, 0, 0.7, undefined, far ? 6 : 10, 6)
    }
  })
  stage.signs.add(
    'KEEP OUT. (KARTS WELCOME)',
    'wood',
    p.x,
    p.y + 7.4,
    p.z,
    p.yaw,
    15,
    2.4,
  )
  stage.plot.both(R.fence, (b) => {
    b.place(p.x, p.y, p.z, p.yaw)
    for (const x of [-7, 7]) b.box('#7d5233', x, 5.6, -0.1, 0.4, 4.4, 0.4)
    b.box('#7d5233', 0, 6, -0.1, 2 * w + 1, 0.4, 0.4)
    b.home()
  })
}

// ---- Pool and patio ---------------------------------------------------

/** Moving water in the pool. */
export function poolWater(sheet: Sheet, stage: Stage) {
  const [s0, s1] = R.pool
  const rows: number[][] = []
  for (let s = s0; s <= s1; s += 2) {
    const p = stage.sample(s)
    const end = s === s0 || s === s1
    rows.push(
      [-7.5, -4.5, -1.5, 1.5, 4.5].map((lat, i) => {
        const x = p.x - p.nx * lat
        const z = p.z - p.nz * lat
        return sheet.vert(
          x,
          p.y - p.ny * lat + 0.12,
          z,
          s * 0.4,
          lat,
          FLOW.creek,
          end || i % 4 === 0 ? 0.7 : 0.12,
        )
      }),
    )
  }
  sheet.grid(rows)
}

function pool(stage: Stage) {
  const [s0, s1] = R.pool
  patch(stage, s0, s1, -7.5, 4.5, '#1f9fd8', { lift: 0.04 })
  // A rim of pale stone, lanes, and a number for how shallow it is.
  for (const [a, c] of [
    [-8.7, -7.5],
    [4.5, 5.7],
  ])
    patch(stage, s0 - 1.2, s1 + 1.2, a, c, '#f3ead8', {
      lift: 0.09,
      kind: KIND.tile,
    })
  for (const [a, c] of [
    [s0 - 1.2, s0],
    [s1, s1 + 1.2],
  ])
    patch(stage, a, c, -8.7, 5.7, '#f3ead8', { lift: 0.09, kind: KIND.tile })
  // A slide with a loop that nobody approved.
  const at = stage.site(1152, -19.4)
  stage.stand(
    at,
    (b, far) => {
      const n = far ? 7 : 18
      const path = Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n
        const a = u * Math.PI * 2.6
        return [
          Math.cos(a) * 3.4 * (1 - u * 0.2),
          9.4 - u * 8.4,
          Math.sin(a) * 3.4 + u * 6 - 1,
        ] as const
      })
      b.kind = KIND.gloss
      pipe(b, '#ff8a3d', path, 1.05, far ? 5 : 9)
      b.kind = KIND.plain
      b.tube(CHALK, 0, 0, -1, 0.4, 0, 10, -1, 0.4, 6)
      b.box(ROYAL, 3.4, 9.4, -2.4, 3.4, 0.3, 3)
      for (let i = 0; i < (far ? 4 : 10); i++)
        b.box(CHALK, 4.4, 0.8 + i * (far ? 2.2 : 0.9), -3.6, 1.6, 0.16, 0.3)
      for (const x of [3.6, 5.2])
        b.tube(CHALK, x, 0, -3.7, 0.12, x, 11, -3.7, 0.12, 4)
      umbrella(b, far, RED, CREAM, 3.4, -2.4, 13)
    },
    1.05,
  )
  // The diving board and its jury.
  const dive = stage.site(1139, 15.4)
  stage.stand(dive, (b, far) => {
    b.box(CHALK, 0, 1.5, -1, 2.6, 3.6, 3)
    b.box('#3fb4e0', 0, 3.5, 3, 2, 0.24, 9)
    if (!far)
      for (let i = 0; i < 3; i++) b.box(CHALK, 0, 0.6 + i, -2.7, 1.8, 0.2, 0.7)
  })
  const jury = stage.site(1158, 15.6)
  stage.stand(
    jury,
    (b, far) => {
      b.box(ROYAL, 0, 1.1, 1.4, 10, 2.6, 0.5)
      b.box(GOLD, 0, 2.5, 1.2, 10.4, 0.24, 1.4)
      ;[0, 1, 2].forEach((i) => {
        const from = b.pos.length
        b.cheer = 0.3
        b.phase = i / 3
        person(b, far, {
          ...fanLooks(i * 5 + 2),
          shirt: PARTY[i],
          arms: [2.9, 2.9],
        })
        b.rework(from, (v) =>
          v.set(v.x * 1.5 + (i - 1) * 3.2, v.y * 1.5 + 0.4, v.z * 1.5),
        )
        b.cheer = 0
        b.phase = 0
      })
    },
    1,
  )
  ;['10', '10', '9.9'].forEach((n, i) =>
    tag(stage, jury, n, 6.4, 0.6, 2.4, 1.8, (i - 1) * 3.2),
  )
  stage.letter(jury, 'CANNONBALL JURY', 1.2, 1.7, 9, 1.4, {
    back: '#2352b8',
    edge: '#2352b8',
    ink: '#ffffff',
    bare: true,
  })
  stage.notice(
    1140,
    -13.6,
    'NO RUNNING. SPLASHING REQUIRED.',
    7.4,
    1.8,
    'street',
    4.4,
  )
  for (const [s, lat, c] of [
    [1172, 15, '#2fae5e'],
    [1132, -14.4, '#e5382f'],
  ] as const)
    stage.stand(
      stage.site(s, lat),
      (b, far) => {
        umbrella(b, far, c, CREAM, 0, 0, 3)
        for (const x of [-1.7, 1.7]) {
          b.box(CREAM, x, 0.5, 0.6, 0.9, 0.16, 2.6)
          b.box(CREAM, x, 0.95, -0.95, 0.9, 0.16, 1.2, { x: -0.9 })
          b.box(c, x, 0.6, 0.9, 0.7, 0.08, 1.6)
        }
      },
      1.7,
    )
  const mid = stage.onRoad((s0 + s1) / 2, -1.5)
  stage.lamps.add(mid.x, mid.y + 1.6, mid.z, '#4fd0ff', 15, 1.7)
}

export function rubberDuck(b: Bag, far: boolean) {
  const n = far ? 7 : 14
  b.kind = KIND.gloss
  ball(b, '#ffd22e', 0, 1.2, 0, 1.7, 1.2, n, far ? 4 : 8)
  b.cone('#ffd22e', 0, 1.6, -1.5, 0.7, 1.3, 6)
  ball(b, '#ffd22e', 0, 2.9, 0.7, 1.05, undefined, n, far ? 4 : 8)
  b.box('#ff8a2e', 0, 2.75, 1.85, 0.9, 0.3, 0.8)
  b.kind = KIND.plain
  for (const x of [-0.46, 0.46]) ball(b, INK, x, 3.2, 1.55, 0.18, 0.22, 6, 4)
}

/** Jed cooks for everybody, all day. */
function grill(stage: Stage) {
  const at = turned(stage.site(1190, -16), 0.75)
  stage.stand(
    at,
    (b, far) => {
      const n = far ? 7 : 14
      // A grill as big as a car.
      b.kind = KIND.gloss
      b.box('#2b3145', 0, 1.7, 0, 5.6, 1.7, 2.4)
      b.tube(RED, -2.8, 2.9, -0.4, 1.4, 2.8, 2.9, -0.4, 1.4, n)
      b.kind = KIND.metal
      b.tube(STEEL, -1.9, 3.7, 1, 0.12, 1.9, 3.7, 1, 0.12, 6)
      b.box(STEEL, 3.9, 2.4, 0, 2.2, 0.16, 2.2)
      b.box(STEEL, -3.9, 2.4, 0, 2.2, 0.16, 2.2)
      b.kind = KIND.plain
      for (const x of [-2.4, 2.4]) b.box('#2b3145', x, 0.5, 0, 0.3, 1.4, 2)
      for (const x of [-1.6, 0, 1.6])
        b.tube(GOLD, x, 1.7, 1.2, 0.24, x, 1.7, 1.4, 0.24, 8)
      b.glow = 1
      b.box('#ff6a1e', 0, 2.62, 1.21, 4.8, 0.2, 0.06)
      b.glow = 0
      if (far) return
      // Burgers and sausages wait on the side.
      for (let i = 0; i < 3; i++) {
        ball(
          b,
          '#d99a4a',
          3.4 + (i % 2) * 0.9,
          2.72 + (i > 1 ? 0.4 : 0),
          i === 1 ? -0.4 : 0.4,
          0.42,
          0.24,
          9,
          5,
        )
        ball(
          b,
          '#6b3a20',
          3.4 + (i % 2) * 0.9,
          2.6 + (i > 1 ? 0.4 : 0),
          i === 1 ? -0.4 : 0.4,
          0.45,
          0.12,
          9,
          4,
        )
        b.tube(
          '#c4552f',
          -4.6 + i * 0.6,
          2.65,
          -0.7,
          0.18,
          -4.6 + i * 0.6,
          2.65,
          0.7,
          0.18,
          6,
        )
      }
    },
    1.25,
  )
  stage.letter(at, "JED'S GRILL", 9, -2.6, 9.4, 2.4, {
    back: '#e5382f',
    edge: '#ffc531',
    ink: '#ffffff',
    lit: true,
  })
  stage.letter(at, 'MEDIUM RARE OR MEDIUM ACCIDENT', 7, -2.55, 9.4, 1.5, 'wood')
  stage.stand(at, (b) => {
    for (const x of [-4.4, 4.4]) b.box('#7d5233', x, 4.8, -2.9, 0.4, 11, 0.4)
  })
  stage.stand(
    at,
    (b, far) => {
      const from = b.pos.length
      b.cheer = 0.12
      person(b, far, { ...FAMILY.jed, arms: [0.8, 2.6] })
      b.rework(from, (v) => v.set(v.x * 2.4 - 6.2, v.y * 2.4, v.z * 2.4 + 1.4))
      b.cheer = 0
      // Tongs.
      for (const z of [-0.12, 0.12])
        b.tube(STEEL, -7.7, 5.5, 1.6 + z, 0.07, -8.2, 7.2, 1.6 + z * 3, 0.05, 4)
    },
    1.1,
  )
  stage.lamp(at, '#ff9a4a', 15, 1.7, 4)
}

/** Theresa has said no. She waves a towel all the same. */
function theresa(stage: Stage) {
  const at = turned(stage.site(1196, 15.4), -0.75)
  stage.stand(
    at,
    (b, far) => {
      const from = b.pos.length
      b.cheer = 0.2
      b.phase = 0.4
      person(b, far, { ...FAMILY.theresa, arms: [2.8, 2.5] })
      b.rework(from, (v) => v.set(v.x * 2.4, v.y * 2.4, v.z * 2.4))
      b.cheer = 0
      b.sway = 0.2
      plate(
        b,
        '#ff8fc0',
        [
          [-3.4, 6.2],
          [-1.6, 5.8],
          [-1.4, 8.6],
          [-3.2, 9],
        ],
        0.3,
        0.4,
      )
      plate(
        b,
        CHALK,
        [
          [-3.4, 6.8],
          [-1.6, 6.4],
          [-1.55, 6.9],
          [-3.35, 7.3],
        ],
        0.24,
        0.46,
      )
      b.sway = 0
      b.phase = 0
    },
    1.1,
  )
  stage.letter(
    at,
    'THERESA SAID NO',
    9.8,
    -1.6,
    9,
    2,
    { back: '#fff8ec', edge: '#ff8fc0', ink: '#c2347a', lit: true },
    1.4,
  )
  tag(stage, at, '(ASK JED)', 8, -1.55, 5, 1.8, 1.4)
  stage.stand(at, (b) => {
    for (const x of [-2.4, 5.2]) b.box('#7d5233', x, 5, -1.9, 0.36, 11, 0.36)
  })
  // The long table is laid.
  const table = stage.site(1180, 15.2)
  stage.stand(
    table,
    (b, far) => {
      b.box(CHALK, 0, 2, 0, 9, 0.26, 3)
      b.box(RED, 0, 2.06, 0, 9.04, 0.2, 1)
      for (const x of [-4, 4]) b.box('#b97c44', x, 0.9, 0, 0.3, 2, 2.4)
      if (far) return
      // Cake, melon, jug and plates.
      lathe(
        b,
        (j) => ['#fff3f8', '#ff8fc0', '#fff3f8', '#ff8fc0'][j % 4],
        0,
        2.1,
        0,
        [
          [1.1, 0],
          [1.1, 0.7],
          [0.75, 0.7],
          [0.75, 1.3],
          [0, 1.35],
        ],
        14,
      )
      ball(b, RED, 0, 3.6, 0, 0.2, undefined, 7, 4)
      for (const x of [-3.4, -2.2, 2.2, 3.4]) {
        b.tube('#ffffff', x, 2.14, 0.8, 0.5, x, 2.2, 0.8, 0.56, 10)
        ball(
          b,
          ['#e8342a', '#86c455', '#ffb01c'][Math.round(x + 4) % 3],
          x,
          2.36,
          0.8,
          0.26,
          undefined,
          7,
          4,
        )
        b.tube(ROYAL, x, 2.1, -0.7, 0.18, x, 2.7, -0.7, 0.22, 7)
      }
    },
    1,
  )
  stage.lamp(at, '#ffc27a', 14, 1.3, 6)
}

/** Bulbs from the fence to the eaves. */
function overhead(stage: Stage) {
  for (let s = 1172, k = 0; s <= 1206; s += 8, k++) {
    const p = stage.onRoad(s, -16)
    const q = stage.onRoad(s + (k % 2 ? 6 : 0), 16)
    stage.plot.at(s).forEach((b, level) => {
      for (const o of [p, q])
        b.tube(
          TERRACOTTA,
          o.x,
          o.y - 0.6,
          o.z,
          0.24,
          o.x,
          o.y + 9,
          o.z,
          0.18,
          level ? 4 : 6,
        )
      stringLights(b, [p.x, p.y + 8.9, p.z], [q.x, q.y + 8.9, q.z], {
        sag: 1.6,
        n: level ? 7 : 17,
        colors: ['#ffc56a'],
        size: level ? 0.4 : 0.26,
      })
    })
    if (k % 2 === 0) {
      const m = stage.onRoad(s + 2)
      stage.lamps.add(m.x, m.y + 6.4, m.z, '#ffbe6e', 15, 1.2)
    }
  }
}

export function* yard(stage: Stage): Generator<string, void> {
  yield* garden(stage)
  yield 'garden'
  fences(stage)
  yield 'fences'
  pool(stage)
  yield 'pool'
  grill(stage)
  yield 'grill'
  theresa(stage)
  yield 'theresa'
  overhead(stage)
}
