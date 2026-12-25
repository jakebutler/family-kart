import type { Block } from '../../../../battle'
import { pickers } from './folk'
import { COLD } from './frost'
import { type Bag, hash, KIND, noise2 } from '../../../gp/mesh'
import { hoop } from '../../../gp/shapes'
import type { Site } from '../../site'
import { at } from '../../stock'
import {
  as,
  ball,
  blend,
  bow,
  garland,
  GOLD,
  jit,
  lantern,
  lathe,
  lit,
  mix,
  pane,
  pipe,
  ring,
  sagged,
  skin,
  smooth,
  SNOW,
  snowPad,
  snowRoof,
  string,
  tone,
  type V3,
} from './kit'
import { along, WAY } from './globe'
import { bender, onRim, spotFor } from './rim'
import type { Paint } from './decking'
import { close, crate, deck, footOf, tiltOf, topOf } from './stuff'

const PI = Math.PI
const BARN = '#b03a2c'
const CREAM = '#fff3dc'

/** An orange with its dimples, a stem and a leaf; frost on top. */
export function giantOrange(b: Bag, far: boolean, y: number, r: number) {
  // It is a lamp as well, like a sweet with a light behind it.
  lit(b, 0.34, () =>
    as(b, KIND.peel, () =>
      ball(b, '#ff8a16', 0, y, 0, r, r * 0.95, far ? 14 : 44, far ? 9 : 26),
    ),
  )
  b.kind = KIND.leaf
  b.tube(
    '#5b7a33',
    0,
    y + r * 0.88,
    0,
    r * 0.07,
    r * 0.05,
    y + r * 1.16,
    0,
    r * 0.05,
    8,
  )
  for (const s of [-1, 1])
    skin(
      b,
      far ? 3 : 12,
      far ? 2 : 6,
      (u, v) => {
        const w = Math.sin(u * PI) ** 0.8 * r * 0.22
        const x = u * r * 0.95
        const z = (0.5 - v) * 2 * w
        return [
          s * x,
          y + r * 1.08 + Math.sin(u * 2.4) * r * 0.24 + Math.abs(z) * 0.3,
          s * z,
        ]
      },
      (_u, v) => (Math.abs(v - 0.5) < 0.1 ? '#9fd05a' : '#3d8f3c'),
    )
  // A cap of snow that has begun to slip.
  as(b, KIND.snow, () =>
    skin(
      b,
      far ? 12 : 48,
      far ? 4 : 12,
      (u, v) => {
        const a = -u * PI * 2
        const low =
          0.62 + 0.24 * noise2(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2)
        const t = (1 - v) * low
        const q = r * (1 + 0.05 * Math.sin(v * PI * 0.9 + 0.12))
        return [
          Math.cos(a) * Math.sin(t) * q,
          y + Math.cos(t) * q * 0.95,
          Math.sin(a) * Math.sin(t) * q,
        ]
      },
      SNOW,
    ),
  )
}

/** A water tower whose tank is an orange. Karts bump into its legs' drum. */
function tower(b: Bag, far: boolean, blk: Block) {
  at(b, blk, 0)
  const r = blk.r || blk.hx
  const h = blk.y1
  as(b, KIND.wood, () => {
    // Below the ring it is a round shed of boards.
    const n = far ? 10 : 30
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2
      b.box(
        tone(i % 2 ? '#c9713b' : CREAM, jit(i) * 0.06),
        Math.sin(a) * r * 0.97,
        h / 2 - 0.1,
        Math.cos(a) * r * 0.97,
        ((PI * 2 * r) / n) * 1.02,
        h + 0.2,
        0.12,
        { y: a },
      )
    }
  })
  as(b, KIND.gloss, () => {
    ring(b, '#8a2f22', 0, h * 0.24, 0, r * 1.02, 0.07)
    ring(b, '#8a2f22', 0, h * 0.8, 0, r * 1.02, 0.07)
  })
  const legs = 6
  const up = Math.max(2.4, r * 1.2)
  as(b, KIND.metal, () => {
    for (let i = 0; i < legs; i++) {
      const a = (i / legs) * PI * 2
      const e = ((i + 1) / legs) * PI * 2
      const p = (t: number, k: number, y: number): V3 => [
        Math.sin(t) * k,
        y,
        Math.cos(t) * k,
      ]
      b.tube(
        '#e8e2d2',
        ...p(a, r * 0.86, h - 0.1),
        0.13,
        ...p(a, r * 0.7, h + up),
        0.11,
        7,
      )
      if (!far) {
        b.tube(
          '#c9c2b0',
          ...p(a, r * 0.86, h),
          0.045,
          ...p(e, r * 0.71, h + up),
          0.045,
          5,
        )
        b.tube(
          '#c9c2b0',
          ...p(e, r * 0.86, h),
          0.045,
          ...p(a, r * 0.71, h + up),
          0.045,
          5,
        )
      }
    }
  })
  as(b, KIND.gloss, () => {
    b.tube('#d8d0be', 0, h, 0, r * 0.16, 0, h + up, 0, r * 0.2, 12)
    ring(b, '#ffffff', 0, h + up, 0, r * 0.95, 0.1)
  })
  const big = Math.max(2.3, r * 1.18)
  giantOrange(b, far, h + up + big * 0.86, big)
  string(
    b,
    Array.from({ length: 33 }, (_, i): V3 => {
      const a = (i / 32) * PI * 2
      return [
        Math.sin(a) * r,
        h + up - 0.16 - 0.24 * Math.abs(Math.sin(a * 4)),
        Math.cos(a) * r,
      ]
    }),
    0.5,
    0.09,
    ['#ffcf5a', '#ff8a2a'],
  )
}

/** A farm truck of the forties with a load of crates. Its nose is ahead. */
export function truck(b: Bag, far: boolean, blk: Block) {
  at(b, blk, 0)
  const along = blk.hz >= blk.hx
  const [w, d] = along ? [blk.hx, blk.hz] : [blk.hz, blk.hx]
  const k = Math.min(w / 1.05, d / 2.35)
  const paint = '#1d7a86'
  const from = b.pos.length
  const slab = (
    c: string,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    turn = {},
  ) => b.box(c, x, y, z, sx, sy, sz, turn)
  as(b, KIND.gloss, () => {
    b.bevel = 0.09
    slab(paint, 0, 1.24, -0.42, 1.62, 1.3, 1.24)
    slab(paint, 0, 0.98, -1.5, 1.24, 0.76, 1.2)
    b.bevel = undefined
    ball(b, paint, 0, 1.3, -1.5, 0.64, 0.3, far ? 8 : 20, 8)
    // Fenders, over wheels that show.
    for (const s of [-1, 1]) {
      for (const z of [-1.45, 1.25]) {
        hoop(b, '#26242a', s * 0.84, 0.42, z, 0.42, 0.16, 0.3, far ? 9 : 22)
        ball(b, '#f3ead8', s * 0.93, 0.42, z, 0.2, 0.2, 10, 6)
        const arch = Array.from({ length: 9 }, (_, i): V3 => {
          const a = PI * (i / 8)
          return [s * 0.84, 0.46 + Math.sin(a) * 0.5, z - Math.cos(a) * 0.62]
        })
        pipe(b, tone(paint, -0.12), arch, 0.17, far ? 5 : 9)
      }
      b.tube(
        '#c9ccd4',
        s * 0.5,
        1.06,
        -2.12,
        0.2,
        s * 0.5,
        1.06,
        -2.2,
        0.18,
        14,
      )
      lit(b, 0.9, () =>
        ball(b, '#fff0b8', s * 0.5, 1.06, -2.2, 0.16, 0.16, 12, 6),
      )
      slab(tone(paint, -0.2), s * 0.78, 0.5, -0.2, 0.24, 0.07, 1.3)
    }
    slab('#c9ccd4', 0, 0.48, -2.24, 1.7, 0.16, 0.12)
    if (!far)
      for (let i = 0; i < 7; i++)
        slab('#dfe3ea', (i - 3) * 0.11, 0.96, -2.12, 0.045, 0.56, 0.06)
  })
  // Windows, lit as if somebody were in.
  for (const s of [-1, 1])
    b.box('#3f5866', s * 0.815, 1.54, -0.44, 0.03, 0.44, 0.74)
  as(b, KIND.glass, () => {
    b.phase = 0.2
    slab('#ffce74', 0, 1.56, -1.05, 1.3, 0.44, 0.03)
    b.phase = 0
  })
  as(b, KIND.wood, () => {
    slab('#a0703f', 0, 0.86, 1.16, 1.74, 0.12, 2.1)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        slab(
          tone('#b98149', jit(i) * 0.1),
          s * 0.87,
          1.06 + i * 0.2,
          1.16,
          0.05,
          0.13,
          2.1,
        )
    slab('#b98149', 0, 1.14, 2.2, 1.7, 0.4, 0.06)
  })
  b.kind = KIND.plain
  for (let i = 0; i < 6; i++)
    crate(
      b,
      far,
      [
        ((i % 2) - 0.5) * 0.8,
        0.92 + (i > 3 ? 0.44 : 0),
        0.56 + (Math.floor(i / 2) % 2) * 0.86 + (i > 3 ? 0.4 : 0),
      ],
      [0.74, 0.42, 0.78],
      jit(i) * 0.08,
      i * 3,
    )
  snowPad(b, 0, 1.86, -0.42, 0.82, 0.64, 0.2, 5, 4)
  snowPad(b, 0, 1.52, -1.52, 0.5, 0.5, 0.1, 9, 2.4)
  if (!far) {
    garland(
      b,
      Array.from({ length: 13 }, (_, i): V3 => [
        Math.cos((i / 6) * PI) * 0.26,
        0.98 + Math.sin((i / 6) * PI) * 0.26,
        -2.2,
      ]),
      0.12,
      4,
      { berries: true, step: 0.05 },
    )
    bow(b, '#d3202c', 0, 0.72, -2.32, 0.16)
  }
  b.rework(from, (v) =>
    v.set(
      v.x * k * (along ? 1 : 0) + (along ? 0 : -v.z * k),
      v.y * k,
      along ? v.z * k : v.x * k,
    ),
  )
}

/** Behind the glass: rows of trees on low hills, the farm, and the Sierra. */
export function drawGrove(site: Site, i: number, a: number) {
  const hill = (x: number) =>
    1.5 + 1.3 * noise2(x * 0.16 + 3, 1) + 0.7 * Math.sin(x * 0.2 + 1)
  // Peaks with sharp points, big ones and little ones in between.
  const point = (t: number) => 1 - 2 * Math.abs((((t % 1) + 1) % 1) - 0.5)
  const peak = (x: number) =>
    4.7 +
    2.5 * point(x * 0.093 + 0.62) +
    1.5 * point(x * 0.21 + 0.1) +
    0.5 * point(x * 0.63 + 0.3) +
    0.5 * noise2(x * 0.9, 7)
  // Ribs of rock run down from the points, and branch on their way.
  const rib = (x: number, y: number) => {
    const down = Math.max(0, peak(x) - y)
    const q = x + 0.5 * noise2(x * 0.7 + 4, y * 0.5) * down * 0.5
    return (
      0.62 * point(q * 0.63 + 0.3 + down * 0.05) +
      0.38 * point(q * 1.7 - down * 0.22)
    )
  }
  onRim(site, i, a, (b, far) => {
    const W = 36
    const ends = (x: number) => smooth(W / 2, W / 2 - 4, Math.abs(x))
    // The mountains, blue with distance, white on top. They glow a little, as
    // they do when the sun is down for everybody else.
    lit(b, 0.24, () =>
      skin(
        b,
        far ? 34 : 150,
        far ? 5 : 24,
        (u, v) => {
          const x = (u - 0.5) * W
          const y = v * peak(x) * ends(x)
          return [x, y, -1.95 + rib(x, y) * 0.75 * Math.min(1, 2.4 - 2 * v)]
        },
        (u, v) => {
          const x = (u - 0.5) * W
          const y = v * peak(x)
          // The evening sun is on the right of every rib.
          const lee = rib(x + 0.16, y) - rib(x - 0.16, y)
          const day = smooth(0.1, -0.1, lee)
          const n = noise2(x * 1.7, y * 1.1 + 3)
          const snow = smooth(-0.35, 0.3, y - 3.3 - n * 2.2 + lee * 2.4)
          return blend(
            blend(blend('#46507f', '#7f6f94', day), '#8f9ac8', 0.35 * (1 - v)),
            blend('#8fa6ea', '#ffe3cc', day),
            snow,
          )
        },
      ),
    )
    as(b, KIND.leaf, () =>
      skin(
        b,
        far ? 20 : 70,
        far ? 3 : 8,
        (u, v) => {
          const x = (u - 0.5) * W
          return [x, v * hill(x) * ends(x), -0.1 - 1.5 * v * v]
        },
        (u, v) => {
          const n = noise2(u * 26, v * 6)
          return n > 0.55 ? '#dfe8e4' : blend('#4f7a3a', '#8fa75a', n)
        },
      ),
    )
    // Orange trees by the dozen, the size of a hat.
    const n = far ? 22 : 40
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) / n - 0.5) * (W - 3)
      const row = k % 3
      if (x > 3.4 && x < 11.4) continue
      const t = 0.3 + row * 0.27
      const size = 0.42 - row * 0.07
      const y = t * hill(x) - 0.1
      const z = -0.3 - 1.5 * t * t
      b.stamp(COLD.orange, { x, y, z, size, turn: k * 1.9 })
      snowPad(b, x, y + 4.2 * size, z, size * 1.3, size * 1.2, 0.14, k, 2)
    }
    // The farmhouse with a porch, and smoke from its chimney.
    const from = b.pos.length
    farmhouse(b, far)
    b.rework(from, (v) =>
      v.set(v.x * 0.92 + 7.4, v.y * 0.92 + 0.5, v.z * 0.62 - 0.5),
    )
    fence(b, far, -W / 2 + 2, 3, 0.16)
  })
}

function fence(b: Bag, far: boolean, x0: number, x1: number, z: number) {
  const n = Math.round((x1 - x0) / (far ? 2.4 : 0.42))
  as(b, KIND.gloss, () => {
    for (let i = 0; i <= n; i++) {
      const x = mix(x0, x1, i / n)
      b.box(CREAM, x, 0.32, z, 0.1, 0.72, 0.05)
      if (!far) b.cone(CREAM, x, 0.68, z, 0.07, 0.12, 4)
    }
    for (const y of [0.24, 0.5])
      b.box(CREAM, (x0 + x1) / 2, y, z - 0.03, x1 - x0, 0.07, 0.04)
  })
}

export function farmhouse(b: Bag, far: boolean) {
  as(b, KIND.wood, () => {
    b.box('#fff6e2', 0, 1.35, -0.8, 5.4, 2.7, 1.8)
    b.box('#fff6e2', 1.5, 2, -0.2, 2.2, 4, 1.8)
    if (!far)
      close(b, () => {
        for (let i = 1; i < 12; i++)
          b.box('#e2d6bc', 0, i * 0.22, 0.11, 5.42, 0.03, 0.02)
      })
  })
  const from = b.pos.length
  snowRoof(b, 2.7, 1.9, 5.5, 1, 0.3, 0.2, 3)
  as(b, KIND.roof, () => {
    for (const s of [-1, 1])
      b.box('#7a4a3a', s * 0.6, 3.1, 0, 1.6, 0.1, 6, {
        z: -s * Math.atan2(1, 0.95),
      })
  })
  b.rework(from, (v) => v.set(v.z, v.y, -v.x - 0.8))
  const next = b.pos.length
  snowRoof(b, 4, 2.2, 1.9, 1.1, 0.3, 0.2, 8)
  as(b, KIND.wood, () => {
    skin(
      b,
      1,
      1,
      (u, v) => [(u - 0.5) * 2.2 * (1 - v), 4 + v * 1.1, 0.92],
      '#fff6e2',
    )
  })
  b.rework(next, (v) => v.set(v.x + 1.5, v.y, v.z - 0.2))
  for (const [x, y, z] of [
    [-2, 1.5, 0.12],
    [-1, 1.5, 0.12],
    [1.5, 1.4, 0.74],
    [1, 3, 0.74],
    [2, 3, 0.74],
  ] as const)
    pane(b, far, x, y, z, 0.6, 0.86, x * 3 + y, { frame: '#3f7a5a' })
  // The porch.
  as(b, KIND.gloss, () => {
    b.box('#fffaf0', -1.35, 2.36, 0.62, 2.9, 0.1, 1.1)
    for (const x of [-2.7, -1.35, 0])
      b.tube('#fffaf0', x, 0, 1.06, 0.07, x, 2.32, 1.06, 0.06, 8)
    b.box('#a3242b', -0.32, 0.86, 0.13, 0.62, 1.5, 0.06)
  })
  snowPad(b, -1.35, 2.38, 0.62, 1.5, 0.6, 0.18, 4, 5)
  string(
    b,
    [
      [-2.8, 2.3, 1.16],
      [-1.35, 2.16, 1.18],
      [0.1, 2.3, 1.16],
    ],
    0.24,
    0.06,
  )
}

/** The star that farmers paint on their barns, and straw from the loft. */
const QUILT: Paint = {
  star: ['#ffb23c', '#c8372c', '#f7ecd6'],
  line: '#f7ecd6',
  sky: '#27386e',
  gold: '#ffd76a',
  straw: ['#e2c15a', '#d1a93f', '#f0d684'],
}

/** Everything of Lindsay that karts can touch. */
export const LINDSAY: Record<
  string,
  (b: Bag, far: boolean, blk: Block) => void
> = {
  orange: (b, far, blk) => {
    at(b, blk, 0)
    const tall = Math.max(4, blk.y1)
    const seed = blk.x * 1.7 + blk.z
    const k = tall / 4.6
    b.stamp(COLD.orange, {
      size: [k * 0.92, k, k * 0.92],
      turn: hash(seed) * 6,
    })
    snowPad(b, 0, -0.04, 0, 1.2, 1.2, 0.2, seed, 2)
    if (far) return
    close(b, () =>
      as(b, KIND.peel, () => {
        for (let i = 0; i < 5; i++) {
          const a = i * 1.9 + seed
          ball(
            b,
            '#ff8f1f',
            Math.cos(a) * (1.1 + hash(i) * 0.5),
            0.12,
            Math.sin(a) * (1.1 + hash(i) * 0.5),
            0.14,
            0.14,
            12,
            7,
          )
        }
      }),
    )
  },
  shedwall: (b, far, blk) => {
    at(b, blk, 0)
    const { hx, hz, y1 } = blk
    const along = hz >= hx
    const e = along ? hz : hx
    const t = along ? hx : hz
    const n = far ? 1 : Math.round((2 * e) / 0.44)
    as(b, KIND.wood, () => {
      b.box('#7e261c', 0, y1 / 2 - 0.1, 0, 2 * hx - 0.1, y1 + 0.2, 2 * hz - 0.1)
      if (!far)
        for (let i = 0; i < n; i++)
          for (const s of [-1, 1]) {
            const u = ((i + 0.5) / n - 0.5) * 2 * e
            const c = tone(BARN, jit(i * 3 + s) * 0.12)
            const w = ((2 * e) / n) * 0.94
            if (along) b.box(c, s * (t - 0.02), y1 / 2, u, 0.08, y1, w)
            else b.box(c, u, y1 / 2, s * (t - 0.02), w, y1, 0.08)
          }
      for (const s of [-1, 1]) {
        if (along)
          b.box(CREAM, 0, y1 / 2, s * (e - 0.08), 2 * t + 0.14, y1 + 0.1, 0.2)
        else
          b.box(CREAM, s * (e - 0.08), y1 / 2, 0, 0.2, y1 + 0.1, 2 * t + 0.14)
      }
    })
    const from = b.pos.length
    // Windows on both faces, drawn as if they looked along z.
    for (const s of [-1, 1])
      for (let k = 0; k < Math.max(1, Math.floor(e / 1.7)); k++) {
        const m = Math.max(1, Math.floor(e / 1.7))
        const mark = b.pos.length
        pane(
          b,
          far,
          ((k + 0.5) / m - 0.5) * 2 * e * 0.9,
          y1 * 0.56,
          0,
          0.95,
          0.9,
          k + s * 4,
          { bars: [3, 2] },
        )
        b.rework(mark, (v) => {
          const [u, z] = [v.x, t + 0.05 + v.z]
          v.set(along ? s * z : s * u, v.y, along ? -s * u : s * z)
        })
      }
    void from
  },
  shedroof: (b, far, blk) => {
    deck(b, far, blk, {
      board: '#d9b98a',
      beam: '#a83a2c',
      step: 0.5,
      bulbs: ['#ffcf5a', '#ff8a2a', '#fff2c8'],
      paint: QUILT,
    })
    at(b, blk, 0)
    if (blk.y0 <= 0.2 || far) return
    // Lamps under the roof, and bunting of leaves along the eaves.
    for (const u of [-0.5, 0.5]) {
      const z = u * blk.hz
      as(b, KIND.gloss, () =>
        lathe(
          b,
          '#2f5f52',
          0,
          blk.y0 - 0.5,
          z,
          [
            [0.36, 0],
            [0.12, 0.2],
            [0.04, 0.26],
            [0.04, 0.6],
          ],
          16,
        ),
      )
      lit(b, 1, () => ball(b, '#ffdf9a', 0, blk.y0 - 0.5, z, 0.13, 0.13, 10, 6))
    }
    for (const s of [-1, 1])
      garland(
        b,
        Array.from({ length: 15 }, (_, i): V3 => [
          s * (blk.hx + 0.1),
          blk.y0 - 0.08 - 0.22 * Math.abs(Math.sin((i / 14) * PI * 4)),
          mix(-blk.hz, blk.hz, i / 14),
        ]),
        0.2,
        s * 9,
        { berries: true, step: 0.13 },
      )
  },
  crates: (b, far, blk) => {
    // Crates in steps, with a gangway of planks laid over them.
    deck(b, far, blk, {
      board: '#e2b374',
      beam: '#a9743c',
      step: 0.52,
      skirt: undefined,
      paint: { ...QUILT, straw: undefined },
    })
    at(b, blk, 0)
    const { hx, hz } = blk
    const n = Math.max(2, Math.round((2 * hz) / 0.98))
    const d = (2 * hz) / n
    const h = 0.52
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const z = hz - (i + 0.5) * d
        const high =
          Math.min(topOf(blk, z + d / 2), topOf(blk, z - d / 2)) - 0.16
        const m = Math.floor(high / h)
        for (let k = 0; k < m; k++)
          crate(
            b,
            far,
            [s * (hx - 0.52), k * h, z],
            [1, h * 0.96, d * 0.94],
            jit(i * 7 + k) * 0.03,
            i * 5 + k + s,
            false,
          )
      }
    if (blk.y0 > 0.2) return
    b.kind = KIND.wood
    const y = topOf(blk, -hz) - 0.14
    b.box('#c98f4c', 0, y / 2 - 0.1, -hz + 0.25, 2 * hx - 1, y + 0.2, 0.3)
  },
  crate: (b, far, blk) => {
    at(b, blk, 0)
    const { hx, hz, y1 } = blk
    const nx = Math.max(1, Math.round(hx / 0.75))
    const nz = Math.max(1, Math.round(hz / 0.75))
    const ny = Math.max(1, Math.round(y1 / 0.8))
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < nz; k++)
        for (let j = 0; j < ny; j++) {
          const x = ((i + 0.5) / nx - 0.5) * 2 * hx
          const z = ((k + 0.5) / nz - 0.5) * 2 * hz
          crate(
            b,
            far,
            [x, (j * (y1 - 0.12)) / ny, z],
            [
              ((2 * hx) / nx) * 0.95,
              ((y1 - 0.12) / ny) * 0.97,
              ((2 * hz) / nz) * 0.95,
            ],
            jit(i * 3 + k * 7 + j) * 0.05,
            i + k * 3 + j * 11 + blk.x,
            j === ny - 1,
          )
        }
  },
  truck,
  conveyor: (b, far, blk) => {
    deck(b, far, blk, {
      board: '#8c9399',
      beam: '#2f6f5a',
      step: 0.34,
      kind: KIND.metal,
      snow: false,
      bulbs: ['#ffcf5a', '#ff8a2a'],
    })
    at(b, blk, 0)
    if (far) return
    // Oranges ride along in a gutter on either side.
    const n = Math.round(blk.hz * 2.6)
    close(b, () =>
      as(b, KIND.peel, () => {
        for (const s of [-1, 1])
          for (let i = 0; i < n; i++) {
            const z = blk.hz - ((i + 0.5) / n) * 2 * blk.hz
            ball(
              b,
              i % 3 ? '#ff8f1f' : '#ffab36',
              s * (blk.hx + 0.2),
              topOf(blk, z) - 0.02,
              z,
              0.14,
              0.14,
              10,
              6,
            )
          }
      }),
    )
    as(b, KIND.gloss, () => {
      for (const s of [-1, 1])
        b.box(
          '#2f6f5a',
          s * (blk.hx + 0.2),
          topOf(blk, 0) - 0.18,
          0,
          0.36,
          0.08,
          2 * blk.hz,
          { x: tiltOf(blk) },
        )
    })
  },
  towerring: (b, far, blk) => {
    at(b, blk, 0)
    const r = blk.r || Math.min(blk.hx, blk.hz)
    const foot = footOf(blk)
    as(b, KIND.wood, () => {
      const n = far ? 12 : 48
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * PI * 2
        b.box(
          tone('#dcb27a', jit(i) * 0.12),
          Math.sin(a) * r * 0.6,
          blk.y1 - 0.07,
          Math.cos(a) * r * 0.6,
          ((PI * 2 * r) / n) * 0.93,
          0.13,
          r * 0.8,
          { y: a },
        )
      }
      lathe(
        b,
        '#c99a60',
        0,
        0,
        0,
        [
          [r * 0.98, Math.max(foot, blk.y1 - 0.5)],
          [r * 0.98, blk.y1 - 0.03],
          [0, blk.y1 - 0.03],
        ],
        far ? 14 : 40,
      )
    })
    as(b, KIND.gloss, () =>
      ring(b, '#a83a2c', 0, blk.y1 - 0.24, 0, r + 0.02, 0.14, false, 48),
    )
    lit(b, 1, () => {
      const m = far ? 12 : 34
      for (let i = 0; i < m; i++) {
        const a = (i / m) * PI * 2
        ball(
          b,
          i % 2 ? '#ffcf5a' : '#ff8a2a',
          Math.sin(a) * (r + 0.14),
          blk.y1 - 0.14,
          Math.cos(a) * (r + 0.14),
          0.085,
          0.1,
          6,
          4,
        )
      }
    })
    if (blk.y0 > 0.2)
      as(b, KIND.wood, () => {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * PI * 2
          b.tube(
            '#a83a2c',
            Math.sin(a) * r * 0.4,
            blk.y0 - 1.1,
            Math.cos(a) * r * 0.4,
            0.1,
            Math.sin(a) * r * 0.9,
            blk.y0 + 0.1,
            Math.cos(a) * r * 0.9,
            0.1,
            7,
          )
        }
      })
  },
  towerleg: (b, far, blk) => {
    at(b, blk, 0)
    const { r, y1 } = blk
    as(b, KIND.gloss, () => {
      // Turned like a stick of candy.
      skin(
        b,
        far ? 8 : 18,
        far ? 6 : 24,
        (u, v) => {
          const a = -u * PI * 2
          return [Math.cos(a) * r, -0.1 + v * (y1 + 0.1), Math.sin(a) * r]
        },
        (u, v) => (Math.floor((u + v * 1.6) * 6) % 2 ? '#d8302c' : '#fffaf0'),
        { cells: true },
      )
      ring(b, GOLD, 0, 0.08, 0, r + 0.03, 0.07, false, 16)
      ring(b, GOLD, 0, y1 - 0.08, 0, r + 0.03, 0.07, false, 16)
    })
    snowPad(b, 0, -0.04, 0, r + 0.5, r + 0.5, 0.24, blk.x, 2)
  },
  tower,
}

export function* dressLindsay(site: Site, i: number) {
  drawGrove(site, i, spotFor(site, i, WAY.lindsay, 30))
  yield 'grove'
  // Lights from the tower to the glass all round.
  const room = site.def.rooms[i]
  const top = site.def.blocks.find((q) => q.look === 'tower')
  if (top)
    for (let k = 0; k < 9; k++) {
      const a = 0.35 + (k / 9) * PI * 2
      const [x, z] = [top.x + Math.sin(a) * 3.1, top.z - Math.cos(a) * 3.1]
      const at = Math.atan2(
        x + Math.sin(a) * 24 - room.x,
        room.z - z + Math.cos(a) * 24,
      )
      const line = sagged(
        [x, top.y1 + 3.5, z],
        bender(site, i, at)(0, 11.4, 0.4),
        2.2,
        20,
      )
      site.both(i, (b, far) => {
        // Whoever the geyser throws up in a shaken globe comes close.
        const hues = ['#ffd27a', k % 2 ? '#ff9a3c' : '#8fd4ff']
        string(b, line, far ? 2.4 : 1.2, 0.16, hues, undefined, true)
      })
    }
  yield 'strings'
  onRim(site, i, spotFor(site, i, 0.42, 4.5), pickers)
  yield 'folk'
  for (const a of along(site, i, 'lindsay', 7)) {
    onRim(site, i, a, (b, far) => {
      const from = b.pos.length
      lantern(b, far, 2.1, '#5a3a22')
      b.rework(from, (v) => v.set(v.x, v.y + 0.3, v.z - 0.05))
    })
    site.lamps.add(...bender(site, i, a)(0, 2.9, 0.4), '#ffa040', 8, 0.8)
  }
}
