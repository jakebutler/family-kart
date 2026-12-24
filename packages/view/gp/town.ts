// Things that several courses share. Each stands on y = 0 and faces +z.
import { fan } from './kit'
import { PLANTS } from './foliage'
import { type Bag, dimmed, hash, ink, KIND } from './mesh'
import { ball, hang, lathe, pipe, plate, roof } from './shapes'
import type { Stage } from './stage'

const tone = (list: readonly string[], n: number) =>
  list[Math.floor(hash(n) * list.length) % list.length]

/** A palm. `fat` 1 is a tall fan palm, 2 a date palm. `lights` wraps the trunk. */
export function palm(
  b: Bag,
  far: boolean,
  tall: number,
  seed: number,
  fat = 1,
  lights = false,
) {
  const lean = (hash(seed) - 0.5) * 0.16
  const turn = hash(seed * 3) * 6
  const date = fat > 1.2
  const k = (date ? 1 : 1.1) * (0.92 + hash(seed * 5) * 0.2)
  b.stamp(date ? PLANTS.date : PLANTS.palm, {
    lean,
    turn,
    size: [k, tall / 10, k],
    hues: ['#2f6d2c', ['#a3cf58', '#8fc24e', '#b7d766'][Math.floor(seed) % 3]],
  })
  if (!lights) return
  // Up the trunk in a spiral.
  const [ux, uy] = [-Math.sin(lean), Math.cos(lean)]
  const many = far ? 8 : 40
  b.glow = 1
  for (let i = 0; i < many; i++) {
    const h = (tall * (i + 0.5)) / many
    const a = i * (far ? 2.4 : 0.8)
    const r = (date ? 0.5 : 0.32) * k * (1.1 - (0.35 * h) / tall)
    b.box(
      '#ffe7a8',
      ux * Math.cos(turn) * h + Math.cos(a) * r,
      uy * h,
      -ux * Math.sin(turn) * h + Math.sin(a) * r,
      far ? 0.3 : 0.11,
      far ? 0.2 : 0.11,
      far ? 0.3 : 0.11,
    )
  }
  b.glow = 0
}

/** A leafy tree with a rounded crown: oak, sycamore, ficus, citrus. */
export function broadleaf(
  b: Bag,
  _far: boolean,
  tall: number,
  seed: number,
  leaves: readonly [low: string, high: string] = ['#3f8a3c', '#6cb44c'],
  fruit?: string,
) {
  const k = tall / 8
  b.stamp(fruit ? PLANTS.fruited : PLANTS.oak, {
    turn: seed * 2.1,
    size: [k * (0.94 + hash(seed) * 0.14), k, k],
    hues: [dimmed(leaves[0], 0.8), dimmed(leaves[1], 1.25), undefined, fruit],
  })
}

/** A street lamp. Give its place to `stage.lamp` too, for light on the ground. */
export function streetLamp(
  b: Bag,
  far: boolean,
  color = '#2f4a45',
  high = 5.2,
  arm = 1.3,
) {
  b.tube(color, 0, -0.4, 0, 0.13, 0, high, 0, 0.08, far ? 4 : 7)
  if (!far)
    lathe(
      b,
      color,
      0,
      0,
      0,
      [
        [0.3, 0],
        [0.26, 0.4],
        [0.14, 0.6],
      ],
      8,
    )
  if (arm)
    pipe(
      b,
      color,
      [
        [0, high - 0.5, 0],
        [0, high, arm * 0.4],
        [0, high, arm],
      ],
      0.06,
      4,
    )
  b.glow = 1
  ball(
    b,
    '#fff0bd',
    0,
    high - 0.12,
    arm,
    0.27,
    undefined,
    far ? 5 : 9,
    far ? 3 : 5,
  )
  b.glow = 0
  if (!far)
    lathe(
      b,
      color,
      0,
      high,
      arm,
      [
        [0.36, 0],
        [0.12, 0.24],
        [0, 0.32],
      ],
      8,
    )
}

export { car, type CarLook } from './cars'

/** A string of bulbs from one point to another. */
export function stringLights(
  b: Bag,
  p: readonly [number, number, number],
  q: readonly [number, number, number],
  {
    sag = 0.8,
    n = 10,
    colors = ['#ffe7a8'],
    size = 0.16,
    wire = '#2b3145',
  } = {},
) {
  const path = hang(p, q, sag, n)
  pipe(b, wire, path, 0.025, 3)
  b.glow = 1
  path.slice(1, -1).forEach(([x, y, z], i) => {
    ball(
      b,
      colors[i % colors.length],
      x,
      y - size * 1.25,
      z,
      size * 0.8,
      size,
      9,
      6,
    )
    b.glow = 0
    b.tube(wire, x, y - size * 0.45, z, size * 0.34, x, y, z, size * 0.24, 6)
    b.glow = 1
  })
  b.glow = 0
}

/** Small flags on a rope. */
export function bunting(
  b: Bag,
  p: readonly [number, number, number],
  q: readonly [number, number, number],
  {
    sag = 0.7,
    n = 12,
    colors = ['#e5382f', '#ffc531', '#fff3dc', '#2f7fd0'],
    size = 0.45,
  } = {},
) {
  const path = hang(p, q, sag, n)
  pipe(b, '#e9dcc0', path, 0.025, 3)
  const dx = q[0] - p[0]
  const dz = q[2] - p[2]
  const len = Math.hypot(dx, dz) || 1
  b.phase = hash(p[0])
  path.slice(0, -1).forEach(([x, y, z], i) => {
    const c = ink(colors[i % colors.length])
    const [ux, uz] = [(dx / len) * size * 0.45, (dz / len) * size * 0.45]
    const mx = (x + path[i + 1][0]) / 2
    const my = (y + path[i + 1][1]) / 2
    const mz = (z + path[i + 1][2]) / 2
    b.sway = 0
    const l = b.vert(mx - ux, my, mz - uz, c)
    const r = b.vert(mx + ux, my, mz + uz, c)
    b.sway = 0.08
    const t = b.vert(mx, my - size, mz, c, 0.9)
    b.sway = 0
    b.idx.push(l, t, r, l, r, t)
  })
}

/** A pop-up canopy on four legs, 3 m square, with a counter. */
export function stall(
  b: Bag,
  far: boolean,
  color: string,
  stripe = '#fff8ec',
  goods?: string,
) {
  b.kind = KIND.steel
  for (const x of [-1.45, 1.45])
    for (const z of [-1.2, 1.2]) {
      b.tube('#e8edf2', x, 0, z, 0.045, x, 2.25, z, 0.04, 6)
      if (!far) b.box('#8a929c', x, 0.02, z, 0.2, 0.03, 0.2)
    }
  // Cloth that sags between the poles, with a scalloped edge.
  b.kind = KIND.fabric
  const n = far ? 1 : 6
  const rows = far ? 1 : 4
  const cuts = far ? 1 : 3
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 2
    for (let i = 0; i < n; i++) {
      const c = ink(i % 2 ? stripe : color)
      const at = (k: number, v: number, drop: number, dim: number) => {
        // From -1 to 1 along this side, narrower towards the top.
        const u = ((i + k / cuts) / n) * 2 - 1
        const out = 1.7 * v
        const across = u * out
        const sag = 0.16 * Math.sin(v * Math.PI) * (1 - 0.4 * u * u)
        const w = Math.sin((k / cuts) * Math.PI)
        return b.vert(
          Math.cos(a) * across - Math.sin(a) * out,
          3.15 - 0.95 * v - sag - drop * (0.72 + 0.28 * w),
          Math.sin(a) * across + Math.cos(a) * out,
          c,
          dim,
        )
      }
      const row = (v: number, drop: number, dim: number) =>
        Array.from({ length: cuts + 1 }, (_, k) => at(k, v, drop, dim))
      for (const under of [false, true])
        for (let j = 0; j < rows; j++) {
          const dim = under ? 0.7 : 1.05
          const [p, q] = [
            row(j / rows, 0, dim),
            row((j + 1) / rows, 0, dim - 0.06),
          ]
          for (let k = 0; k < cuts; k++)
            if (under) b.quad(q[k], q[k + 1], p[k], p[k + 1])
            else b.quad(q[k + 1], q[k], p[k + 1], p[k])
        }
      const [p, q] = [row(1, 0, 0.95), row(1, 0.34, 0.82)]
      for (let k = 0; k < cuts; k++) {
        b.sheet(p[k], p[k + 1], q[k + 1])
        b.sheet(p[k], q[k + 1], q[k])
      }
    }
  }
  if (far) {
    b.kind = KIND.wood
    b.box('#c98d52', 0, 0.5, 1, 2.9, 1, 0.6)
    b.kind = KIND.plain
    return
  }
  b.kind = KIND.planks
  for (let i = 0; i < 5; i++)
    b.box(
      dimmed('#c98d52', 0.88 + hash(i) * 0.2),
      0,
      0.12 + i * 0.185,
      1.26,
      2.8,
      0.17,
      0.05,
    )
  for (const x of [-1.38, 1.38]) b.box('#a9713f', x, 0.48, 1, 0.07, 0.96, 0.56)
  b.box('#d9a468', 0, 0.98, 1, 3, 0.07, 0.72)
  if (goods)
    for (let k = 0; k < 4; k++) {
      // Crates, tipped towards the customer.
      const x = -1.08 + k * 0.72
      b.kind = KIND.wood
      for (const z of [0.78, 1.26])
        b.box('#b98a55', x, 1.08 + (z < 1 ? 0.08 : 0), z, 0.64, 0.13, 0.03)
      for (const dx of [-0.31, 0.31])
        b.box('#a87a48', x + dx, 1.11, 1.02, 0.03, 0.13, 0.48, { x: 0.16 })
      b.kind = KIND.peel
      const c = k % 2 ? dimmed(goods, 0.86) : ink(goods)
      for (let i = 0; i < 12; i++)
        ball(
          b,
          c,
          x - 0.21 + (i % 4) * 0.14 + (Math.floor(i / 4) % 2) * 0.03,
          1.15 + 0.07 * (2 - Math.floor(i / 4)) * 0.6 + hash(i + k) * 0.02,
          1.17 - 0.0 - (2 - Math.floor(i / 4)) * 0.15,
          0.078,
          undefined,
          9,
          6,
        )
    }
  b.kind = KIND.plain
}

/** A small Californian bungalow, 10 m wide, with a porch and a gable. */
export function bungalow(
  b: Bag,
  far: boolean,
  {
    wall = '#f0dcb4',
    trim = '#fffaf0',
    roof: tiles = '#a24b36',
    door = '#2f6a8f',
    seed = 1,
  } = {},
) {
  b.box(wall, 0, 1.6, -1, 10, 3.2, 7)
  const from = b.pos.length
  roof(b, tiles, 3.2, 7, 10, 1.9, wall)
  // The ridge runs along the street; a smaller gable covers the porch.
  b.rework(from, (v) => v.set(v.z, v.y, -v.x - 1))
  const porch = b.pos.length
  roof(b, tiles, 2.7, 4.6, 2.4, 1.5, wall)
  b.rework(porch, (v) => v.set(v.x - 2.6, v.y, v.z + 3.2))
  if (far) {
    b.glow = 0.5
    b.box('#ffe9a8', 2.6, 1.7, 2.55, 2.2, 1.1, 0.08)
    b.glow = 0
    return
  }
  for (const x of [-4.6, -0.6]) b.box(trim, x, 1.3, 4.2, 0.3, 2.7, 0.3)
  b.box('#c9b79a', -2.6, 0.1, 3.4, 4.6, 0.24, 2.2)
  b.box(door, -2.6, 1.25, 2.56, 1.1, 2.3, 0.1)
  b.box(trim, -2.6, 1.3, 2.53, 1.4, 2.6, 0.08)
  for (const [x, w] of [
    [2.6, 2.4],
    [-4.2, 0.9],
  ]) {
    b.box(trim, x, 1.8, 2.54, w + 0.3, 1.5, 0.1)
    b.glow = 0.5
    b.box('#ffe9a8', x, 1.8, 2.6, w, 1.2, 0.06)
    b.glow = 0
    b.box(trim, x, 1.8, 2.65, 0.08, 1.2, 0.05)
  }
  // Flowers below the window.
  b.kind = KIND.leaf
  for (let i = 0; i < 6; i++)
    b.lump(
      tone(['#4f9a3c', '#5aa843'], seed + i),
      1.2 + i * 0.6,
      0.3,
      3,
      0.42,
      0.4,
      0.4,
      seed + i,
      0,
      tone(['#ff6f91', '#ffd23f', '#fff', '#b78cff'], seed * 3 + i),
    )
  b.kind = KIND.plain
}

export function hayBale(b: Bag, far: boolean, x = 0, y = 0, z = 0) {
  b.kind = KIND.straw
  const { bevel } = b
  b.bevel = 0.09
  b.box('#e3c46a', x, y + 0.42, z, 1.5, 0.84, 0.9)
  b.bevel = bevel
  if (!far) {
    // Straws that stick out, and the twine that holds the rest.
    const seed = x * 3.1 + y * 5.3 + z * 7.7
    for (let i = 0; i < 46; i++) {
      const [p, q, r] = [1.7, 2.3, 3.1].map((k) => hash(seed + i * k))
      const face = i % 4
      const [u, v] = [p - 0.5, q - 0.5]
      const at =
        face === 0
          ? [u * 1.4, 0.84, v * 0.8]
          : face === 1
            ? [u * 1.4, 0.42 + v * 0.7, 0.45]
            : face === 2
              ? [u * 1.4, 0.42 + v * 0.7, -0.45]
              : [p > 0.5 ? 0.75 : -0.75, 0.42 + v * 0.7, (r - 0.5) * 0.8]
      const out = [0, 1, 2].map(
        (c) =>
          (at[c] - [0, 0.42, 0][c]) * 0.16 +
          (hash(seed + i + c * 9) - 0.5) * 0.24,
      )
      const c = ink(r > 0.5 ? '#f2dc8a' : '#cfa94e')
      const [px, py, pz] = [x + at[0], y + at[1], z + at[2]]
      b.sheet(
        b.vert(px, py, pz, c, 0.8),
        b.vert(px + 0.018, py + 0.012, pz + 0.012, c, 0.8),
        b.vert(px + out[0], py + out[1], pz + out[2], c, 1.1),
      )
    }
    b.kind = KIND.fabric
    for (const k of [-0.4, 0.4]) {
      const [h, d] = [0.435, 0.46]
      pipe(
        b,
        '#c0563a',
        [
          [-d, -h + 0.02],
          [-d, h - 0.08],
          [-d + 0.08, h],
          [d - 0.08, h],
          [d, h - 0.08],
          [d, -h + 0.02],
        ].map(([dz, dy]) => [x + k, y + 0.42 + dy, z + dz] as const),
        0.014,
        5,
      )
    }
  }
  b.kind = KIND.plain
}

export function trafficCone(b: Bag, x = 0, z = 0) {
  b.box('#e8632c', x, 0.03, z, 0.5, 0.06, 0.5)
  lathe(
    b,
    (j) => (j === 1 ? '#ffffff' : '#ff6a2b'),
    x,
    0.05,
    z,
    [
      [0.19, 0],
      [0.13, 0.28],
      [0.09, 0.44],
      [0.03, 0.68],
    ],
    7,
  )
}

/** A beach or cafe umbrella. */
export function umbrella(
  b: Bag,
  far: boolean,
  color: string,
  other = '#fff8ec',
  x = 0,
  z = 0,
  high = 2.5,
) {
  b.tube('#e8edf2', x, -0.2, z, 0.045, x, high + 0.06, z, 0.035, 6)
  const n = far ? 6 : 8
  const cuts = far ? 1 : 4
  const rows = far ? 2 : 6
  const top = high + 0.02
  // Cloth hangs a little between its ribs, and ends in a fringe.
  const at = (u: number, k: number) => {
    const a = (k / (n * cuts)) * Math.PI * 2
    const w = Math.abs(Math.sin(((k / cuts) % 1) * Math.PI))
    const r = 1.6 * u * (1 - 0.055 * w * u)
    return [
      x + Math.cos(a) * r,
      top - 0.6 * u ** 1.55 - 0.05 * w * u + 0.02 * w * u * u,
      z + Math.sin(a) * r,
    ] as const
  }
  b.kind = KIND.fabric
  for (let g = 0; g < n; g++) {
    const c = ink(g % 2 ? color : other)
    const strip = (j: number, dim: number, drop = 0) =>
      Array.from({ length: cuts + 1 }, (_, k) => {
        const [px, py, pz] = at(j / rows, g * cuts + k)
        return b.vert(
          px,
          py - drop * (0.65 + 0.35 * Math.abs(Math.sin((k / cuts) * Math.PI))),
          pz,
          c,
          dim,
        )
      })
    for (const [dim, under] of [
      [1, false],
      [0.72, true],
    ] as const)
      for (let j = 0; j < rows; j++) {
        const [p, q] = [strip(j, dim), strip(j + 1, dim)]
        for (let k = 0; k < cuts; k++)
          if (under) b.quad(p[k], p[k + 1], q[k], q[k + 1])
          else b.quad(p[k + 1], p[k], q[k + 1], q[k])
      }
    if (far) continue
    const [p, q] = [strip(rows, 0.95), strip(rows, 0.86, 0.17)]
    for (let k = 0; k < cuts; k++) {
      b.sheet(p[k], p[k + 1], q[k + 1])
      b.sheet(p[k], q[k + 1], q[k])
    }
  }
  b.kind = KIND.plain
  if (far) return
  ball(b, color, x, high + 0.08, z, 0.055, 0.075, 8, 6)
  for (let g = 0; g < n; g++) {
    const [px, py, pz] = at(0.97, g * cuts)
    pipe(
      b,
      '#c9d0d6',
      [
        [x, high - 0.55, z],
        [
          (x * 2 + px) / 3 + (px - x) * 0.2,
          high - 0.36,
          (z * 2 + pz) / 3 + (pz - z) * 0.2,
        ],
        [px, py - 0.02, pz],
      ],
      0.009,
      4,
    )
  }
}

export function bench(b: Bag, color = '#b97c44') {
  b.kind = KIND.planks
  for (let i = 0; i < 4; i++)
    b.box(
      dimmed(color, 0.94 + hash(i) * 0.12),
      0,
      0.5,
      -0.19 + i * 0.13,
      1.9,
      0.045,
      0.105,
    )
  for (let i = 0; i < 3; i++)
    b.box(
      dimmed(color, 0.94 + hash(i + 9) * 0.12),
      0,
      0.68 + i * 0.14,
      -0.27 - i * 0.03,
      1.9,
      0.11,
      0.04,
      { x: -0.2 },
    )
  b.kind = KIND.metal
  for (const x of [-0.78, 0.78]) {
    const iron = '#39424f'
    pipe(
      b,
      iron,
      [
        [x, 0.02, 0.24],
        [x, 0.24, 0.17],
        [x, 0.46, 0.22],
        [x, 0.47, -0.2],
        [x, 0.7, -0.29],
        [x, 1.02, -0.38],
      ],
      0.026,
      7,
    )
    pipe(
      b,
      iron,
      [
        [x, 0.46, -0.16],
        [x, 0.24, -0.14],
        [x, 0.02, -0.28],
      ],
      0.026,
      7,
    )
    // An arm that ends in a curl.
    pipe(
      b,
      iron,
      [
        [x, 0.74, -0.3],
        [x, 0.75, 0.1],
        [x, 0.71, 0.24],
        [x, 0.62, 0.25],
        [x, 0.6, 0.17],
      ],
      0.022,
      7,
    )
    pipe(
      b,
      iron,
      [
        [x, 0.46, 0.14],
        [x, 0.73, 0.12],
      ],
      0.018,
      6,
    )
    for (const z of [0.24, -0.28])
      b.tube(iron, x, 0, z, 0.05, x, 0.03, z, 0.035, 8)
  }
  b.kind = KIND.plain
}

/** A stack of tyres, for the outside of a corner. */
export function tires(b: Bag, far: boolean, color: string, n = 3) {
  for (let i = 0; i < n; i++) {
    const [dx, dz] = [hash(i * 3.1) - 0.5, hash(i * 5.7) - 0.5].map(
      (v) => v * (far || !i ? 0 : 0.07),
    )
    const y = i * 0.34
    const c = i % 2 ? '#fff8ec' : color
    b.kind = KIND.rubber
    // Paint on the outside, bare rubber within.
    lathe(
      b,
      (j) => (j > 0 && j < 6 ? c : '#2b2a30'),
      dx,
      y,
      dz,
      far
        ? [
            [0.3, 0],
            [0.52, 0.06],
            [0.52, 0.28],
            [0.3, 0.34],
          ]
        : [
            [0.27, 0.07],
            [0.31, 0.015],
            [0.45, 0],
            [0.515, 0.05],
            [0.53, 0.17],
            [0.515, 0.29],
            [0.45, 0.34],
            [0.31, 0.325],
            [0.27, 0.27],
            [0.3, 0.17],
            [0.27, 0.07],
          ],
      far ? 6 : 14,
    )
    if (far) continue
    // Tread.
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2
      const at = (da: number, h: number, r: number) =>
        b.vert(
          dx + Math.cos(a + da) * r,
          y + h,
          dz + Math.sin(a + da) * r,
          ink(c),
          0.34,
        )
      const [p, q, r, t] = [
        at(-0.03, 0.06, 0.521),
        at(0.02, 0.17, 0.533),
        at(0.05, 0.17, 0.533),
        at(0, 0.06, 0.521),
      ]
      b.sheet(p, q, r)
      b.sheet(p, r, t)
      const [p1, q1, r1, t1] = [
        at(0.02, 0.17, 0.533),
        at(-0.03, 0.28, 0.521),
        at(0, 0.28, 0.521),
        at(0.05, 0.17, 0.533),
      ]
      b.sheet(p1, q1, r1)
      b.sheet(p1, r1, t1)
    }
  }
  b.kind = KIND.plain
}

/** A sailing boat or skiff, 5 m long, on water at y = 0. */
export function boat(
  b: Bag,
  far: boolean,
  hull = '#fffaf0',
  stripe = '#2f7fd0',
  sail?: string,
) {
  const rows: [number, number, number][] = [
    [-2.4, 0.85, 0.7],
    [-1, 1, 0.65],
    [0.8, 0.85, 0.7],
    [2.6, 0.04, 0.95],
  ]
  const ring = rows.map(([z, w, h]) => [
    b.vert(-w * 0.6, -0.3, z, ink(hull), 0.7),
    b.vert(-w, h, z, ink(stripe)),
    b.vert(w, h, z, ink(stripe)),
    b.vert(w * 0.6, -0.3, z, ink(hull), 0.7),
  ])
  for (let i = 0; i + 1 < ring.length; i++)
    for (const [p, q] of [
      [0, 1],
      [2, 3],
      [1, 2],
    ]) {
      const v = [ring[i][p], ring[i][q], ring[i + 1][p], ring[i + 1][q]]
      b.idx.push(v[0], v[2], v[3], v[0], v[3], v[1])
      b.idx.push(v[0], v[3], v[2], v[0], v[1], v[3])
    }
  b.idx.push(
    ring[0][0],
    ring[0][1],
    ring[0][2],
    ring[0][0],
    ring[0][2],
    ring[0][3],
  )
  if (!sail) return
  b.tube('#d9a05f', 0, 0.4, 0.3, 0.07, 0, 6.2, 0.3, 0.04, far ? 3 : 5)
  b.sway = 0.03
  const c = ink(sail)
  const a = [
    b.vert(0, 1.1, 0.1, c),
    b.vert(0, 6, 0.2, c),
    b.vert(0.5, 1.2, -2.3, c, 0.9),
  ]
  const j = [
    b.vert(0, 1, 0.5, c),
    b.vert(0, 5.2, 0.4, c),
    b.vert(0.3, 1, 2.3, c, 0.94),
  ]
  for (const t of [a, j]) b.idx.push(t[0], t[1], t[2], t[0], t[2], t[1])
  b.sway = 0
}

/** People at the fence, cheering the karts on. */
export function crowd(
  stage: Stage,
  s: number,
  lat: number,
  many: number,
  gap = 1.1,
) {
  for (let k = 0; k < many; k++) {
    const q = stage.site(
      s + ((k - many / 2) * gap * 2) / 2,
      lat + (hash(k + s) - 0.5),
    )
    stage.plot.at(q.s).forEach((b, level) => {
      b.place(q.x, q.y, q.z, q.yaw)
      fan(b, 0, 0, 0, s + k * 3, level === 1)
      b.home()
    })
  }
}
