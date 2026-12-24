// Things that several courses share. Each stands on y = 0 and faces +z.
import { fan } from './kit'
import { bushFor, PLANTS } from './foliage'
import { type Bag, dimmed, hash, ink, KIND } from './mesh'
import { ball, hang, lathe, pipe, plate, roof } from './shapes'
import type { Stage } from './stage'
import type { Model } from './stamps'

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

/** Models that depend on a measure or two, each made once. */
const made = new Map<string, Model>()
function piece(key: string, make: () => Omit<Model, 'key'>) {
  let model = made.get(key)
  if (!model) made.set(key, (model = { key, ...make() }))
  return model
}
/** For paint that comes from the stamp's own hues. */
const PALE = '#ffffff'

function lamp(b: Bag, level: number, high: number, arm: number) {
  const light = '#fff0bd'
  b.slot = 1
  if (level > 1) {
    const n = level > 2 ? 3 : 6
    b.tube(PALE, 0, -0.4, 0, 0.13, 0, high, 0, 0.08, n)
    if (arm) b.tube(PALE, 0, high - 0.1, 0, 0.06, 0, high + 0.1, arm, 0.05, 3)
    if (level < 3) b.cone(PALE, 0, high - 0.06, arm, 0.32, 0.3, 6)
    b.slot = 0
    b.glow = 1
    ball(b, light, 0, high - 0.2, arm, 0.24, 0.24, n + 2, 3)
    b.glow = 0
    return
  }
  b.kind = KIND.gloss
  // A cast foot, a slim post with rings, all turned in one piece.
  const foot: [number, number][] = [
    [0.34, -0.4],
    [0.34, 0.06],
    [0.3, 0.1],
    [0.3, 0.16],
    [0.21, 0.24],
    [0.17, 0.5],
    [0.18, 0.8],
    [0.15, 0.86],
    [0.17, 0.9],
    [0.17, 0.95],
    [0.12, 1],
    [0.095, 1.1],
  ]
  lathe(
    b,
    PALE,
    0,
    0,
    0,
    [
      ...foot,
      [0.068, high * 0.62],
      [0.095, high * 0.63],
      [0.095, high * 0.65],
      [0.064, high * 0.66],
      [0.055, high - 0.1],
      [0.09, high - 0.06],
      [0.09, high],
      [0.05, high + 0.04],
      [0.055, high + 0.12],
      [0, high + 0.2],
    ],
    9,
  )
  // Ribs on the post.
  for (let k = 0; k < (level ? 0 : 8); k++) {
    const a = (k / 8) * Math.PI * 2
    const [c, t] = [Math.cos(a), Math.sin(a)]
    b.tube(
      PALE,
      c * 0.093,
      1.08,
      t * 0.093,
      0.016,
      c * 0.068,
      high * 0.61,
      t * 0.068,
      0.011,
      5,
      false,
    )
  }
  if (arm) {
    // A swan neck, and a scroll that carries it.
    pipe(
      b,
      PALE,
      [
        [0, high - 0.35, 0.04],
        [0, high + 0.1, arm * 0.22],
        [0, high + 0.3, arm * 0.6],
        [0, high + 0.26, arm * 0.92],
        [0, high + 0.08, arm],
      ],
      (u) => 0.045 - 0.012 * u,
      9,
    )
    if (!level)
      pipe(
        b,
        PALE,
        Array.from({ length: 12 }, (_, k) => {
          const u = k / 11
          const a = -1.9 + u * 6.4
          const r = arm * 0.21 * (1 - 0.62 * u)
          return [
            0,
            high - 0.26 + Math.sin(a) * r,
            arm * 0.27 + Math.cos(a) * r,
          ] as const
        }),
        0.018,
        6,
      )
  }
  // The lantern: a hood, a glass with ribs, and the lamp inside it.
  const y = high - 0.42
  lathe(
    b,
    PALE,
    0,
    y,
    arm,
    [
      [0.3, 0.36],
      [0.315, 0.38],
      [0.3, 0.41],
      [0.2, 0.49],
      [0.09, 0.55],
      [0.06, 0.6],
      [0.075, 0.63],
      [0.03, 0.67],
      [0, 0.7],
    ],
    12,
  )
  lathe(
    b,
    PALE,
    0,
    y,
    arm,
    [
      [0, -0.075],
      [0.03, -0.055],
      [0.06, -0.02],
      [0.17, 0.0],
      [0.18, 0.025],
      [0.165, 0.04],
    ],
    12,
  )
  for (let k = 0; k < (level ? 0 : 6); k++) {
    const a = (k / 6) * Math.PI * 2
    const [c, t] = [Math.cos(a), Math.sin(a)]
    pipe(
      b,
      PALE,
      [
        [c * 0.17, y + 0.03, arm + t * 0.17],
        [c * 0.268, y + 0.22, arm + t * 0.268],
        [c * 0.288, y + 0.37, arm + t * 0.288],
      ],
      0.011,
      5,
    )
  }
  b.kind = KIND.plain
  b.slot = 0
  b.glow = 1
  lathe(
    b,
    light,
    0,
    y,
    arm,
    [
      [0.155, 0.03],
      [0.215, 0.1],
      [0.258, 0.22],
      [0.275, 0.37],
    ],
    12,
  )
  b.glow = 0
}

/** A street lamp. Give its place to `stage.lamp` too, for light on the ground. */
export function streetLamp(
  b: Bag,
  _far: boolean,
  color = '#2f4a45',
  high = 5.2,
  arm = 1.3,
) {
  const model = piece(`lamp ${high} ${arm}`, () => ({
    size: high + 0.4,
    hues: [color],
    reach: [16, 40, 120, Infinity],
    draw: (b, level) => lamp(b, level, high, arm),
  }))
  b.stamp(model, { hues: [color] })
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
  pipe(b, '#e9dcc0', path, 0.02, 5)
  const dx = q[0] - p[0]
  const dz = q[2] - p[2]
  const len = Math.hypot(dx, dz) || 1
  const [ux, uz] = [dx / len, dz / len]
  b.phase = hash(p[0])
  b.kind = KIND.fabric
  const rows = b.fine > 0.4 ? 4 : 1
  path.slice(0, -1).forEach(([x, y, z], i) => {
    const c = ink(colors[i % colors.length])
    const m = path[i + 1]
    const [mx, my, mz] = [(x + m[0]) / 2, (y + m[1]) / 2, (z + m[2]) / 2]
    // Hangs along the rope, a little to one side, as if a breeze had it.
    const tilt = (m[1] - y) / Math.hypot(m[0] - x, m[2] - z)
    const puff = (hash(i * 3.7 + p[0]) - 0.35) * size * 0.5
    const wide = size * (rows > 1 ? 0.46 : 0.45)
    const at = (across: number, v: number, dim: number) => {
      const w = across * wide * (1 - v)
      const out =
        puff * (v * v + 0.4 * v * (1 - across * across)) +
        size * 0.05 * across * Math.sin(v * 3)
      b.sway = 0.09 * v
      return b.vert(
        mx + ux * w - uz * out,
        my + tilt * w - size * 1.06 * v,
        mz + uz * w + ux * out,
        c,
        dim,
      )
    }
    let old: number[] | null = null
    for (let j = 0; j < rows; j++) {
      const v = j / rows
      const row = [-1, 0, 1].map((a) => at(a, v, 1 - 0.1 * v))
      if (old)
        for (const k of [0, 1]) {
          b.sheet(old[k], old[k + 1], row[k + 1])
          b.sheet(old[k], row[k + 1], row[k])
        }
      old = row
    }
    const tip = at(0, 1, 0.88)
    b.sheet(old![0], old![1], tip)
    b.sheet(old![1], old![2], tip)
    b.sway = 0
    if (rows > 1) {
      // The hem that the rope runs through.
      const hem = dimmed(c, 0.8)
      b.tube(
        hem,
        mx - ux * wide,
        my - tilt * wide,
        mz - uz * wide,
        0.028,
        mx + ux * wide,
        my + tilt * wide,
        mz + uz * wide,
        0.028,
        5,
      )
    }
  })
  b.kind = KIND.plain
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

/** A window on a wall that looks along +z, with its sill, bars and shutters. */
export function sash(
  b: Bag,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  { trim = '#fffaf0', shutter = '', panes = 2, light = '#ffe9a8' } = {},
) {
  b.kind = KIND.gloss
  // The casing round it, deeper than the glass.
  for (const s of [-1, 1])
    b.box(trim, x + s * (w / 2 + 0.07), y, z + 0.05, 0.14, h + 0.02, 0.14)
  b.box(trim, x, y + h / 2 + 0.09, z + 0.06, w + 0.36, 0.18, 0.18)
  b.box(trim, x, y - h / 2 - 0.07, z + 0.09, w + 0.42, 0.13, 0.26)
  for (let i = 1; i < panes; i++)
    b.box(trim, x - w / 2 + (w * i) / panes, y, z + 0.05, 0.055, h, 0.07)
  b.box(trim, x, y + h * 0.12, z + 0.05, w, 0.055, 0.07)
  if (shutter) {
    const wide = Math.min(0.5, w * 0.3)
    for (const s of [-1, 1]) {
      const at = x + s * (w / 2 + 0.18 + wide / 2)
      b.box(shutter, at, y, z + 0.05, wide, h + 0.1, 0.06)
      for (let k = 0; k < 7; k++)
        b.box(
          shutter,
          at,
          y - h * 0.42 + (h * 0.84 * k) / 6,
          z + 0.09,
          wide - 0.12,
          (h * 0.84) / 9,
          0.05,
          { x: 0.5 },
        )
    }
  }
  b.kind = KIND.glass
  b.glow = 0.5
  b.box(light, x, y, z, w, h, 0.05)
  b.glow = 0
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
  const { bevel } = b
  b.kind = KIND.stucco
  b.box(wall, 0, 1.6, -1, 10, 3.2, 7)
  const from = b.pos.length
  b.kind = KIND.roof
  roof(b, tiles, 3.2, 7, 10, 1.9, wall)
  // The ridge runs along the street; a smaller gable covers the porch.
  b.rework(from, (v) => v.set(v.z, v.y, -v.x - 1))
  const porch = b.pos.length
  roof(b, tiles, 2.7, 4.6, 2.4, 1.5, wall)
  b.rework(porch, (v) => v.set(v.x - 2.6, v.y, v.z + 3.2))
  b.kind = KIND.brick
  b.box('#a8604a', 3.3, 4.9, -2.2, 0.9, 2.2, 0.75)
  b.kind = KIND.plain
  if (far) {
    b.glow = 0.5
    b.box('#ffe9a8', 2.6, 1.7, 2.55, 2.2, 1.1, 0.08)
    b.glow = 0
    return
  }
  b.box('#e8ddc8', 3.3, 6.02, -2.2, 1.08, 0.14, 0.92)
  b.tube('#b5583c', 3.3, 6, -2.2, 0.2, 3.3, 6.45, -2.2, 0.17, 10)
  // Round tiles close the ridges, and a gutter runs along the eave.
  const ridge = dimmed(tiles, 0.9)
  for (let i = 0; i < 18; i++) {
    const x = -5.4 + i * 0.6
    b.tube(ridge, x, 5.3, -1, 0.17, x + 0.64, 5.33, -1, 0.14, 8)
  }
  for (let i = 0; i < 5; i++) {
    const z = 1.6 + i * 0.6
    b.tube(ridge, -2.6, 4.43, z + 0.64, 0.17, -2.6, 4.46, z, 0.14, 8)
  }
  b.kind = KIND.gloss
  b.tube(trim, 0.35, 2.9, 3.12, 0.09, 5.5, 2.9, 3.12, 0.09, 8)
  pipe(
    b,
    trim,
    [
      [4.85, 2.85, 3.1],
      [4.85, 2.6, 2.85],
      [4.85, 2.4, 2.62],
      [4.85, 0.25, 2.62],
      [4.85, 0.1, 2.85],
    ],
    0.055,
    8,
  )
  // The porch: a floor with a step, brick piers and posts that taper.
  b.kind = KIND.concrete
  b.box('#c9b79a', -2.6, 0.1, 3.4, 4.8, 0.26, 2.3)
  b.box('#bdab8e', -2.6, 0.02, 4.75, 1.9, 0.16, 0.5)
  b.box('#b5a88f', 2.65, 0.14, 2.56, 5, 0.34, 0.14)
  for (const x of [-4.6, -0.6]) {
    b.kind = KIND.brick
    b.box('#a8604a', x, 0.62, 4.2, 0.56, 0.84, 0.56)
    b.kind = KIND.gloss
    b.box(trim, x, 1.09, 4.2, 0.66, 0.1, 0.66)
    const post = b.pos.length
    b.box(trim, 0, 0.72, 0, 0.4, 1.42, 0.4)
    b.rework(post, (v) => {
      const k = 1 - 0.32 * (v.y / 1.42)
      v.set(x + v.x * k, 1.13 + v.y, 4.2 + v.z * k)
    })
    b.box(trim, x, 2.56, 4.2, 0.42, 0.1, 0.42)
  }
  b.box(trim, -2.6, 2.72, 4.2, 4.7, 0.24, 0.3)
  // A vent in the gable.
  for (let k = 0; k < 4; k++)
    b.box(trim, -2.6, 3.12 + k * 0.13, 4.44, 0.8 - k * 0.16, 0.06, 0.08, {
      x: 0.5,
    })
  // The door with its panels, a knob, a lamp and a mat.
  b.kind = KIND.gloss
  b.box(trim, -2.6, 1.4, 2.54, 1.46, 2.56, 0.1)
  b.box(door, -2.6, 1.36, 2.6, 1.14, 2.26, 0.1)
  b.bevel = 0.03
  for (const [x, y, h] of [
    [-0.26, 0.78, 0.78],
    [0.26, 0.78, 0.78],
    [-0.26, 1.62, 0.6],
    [0.26, 1.62, 0.6],
  ])
    b.box(dimmed(door, 1.12), -2.6 + x, y, 2.65, 0.4, h, 0.06)
  b.bevel = bevel
  b.kind = KIND.chrome
  ball(b, '#e8b84a', -2.16, 1.25, 2.74, 0.055, undefined, 8, 6)
  b.kind = KIND.fabric
  b.box('#8a6a45', -2.6, 0.25, 3.2, 1, 0.04, 0.6)
  b.kind = KIND.glass
  b.glow = 0.5
  b.box('#ffe9a8', -2.6, 2.2, 2.64, 0.86, 0.3, 0.06)
  b.glow = 0
  b.kind = KIND.gloss
  b.box('#33353f', -1.55, 1.98, 2.6, 0.12, 0.2, 0.14)
  b.kind = KIND.plain
  b.glow = 0.8
  ball(b, '#fff0bd', -1.55, 1.86, 2.72, 0.1, 0.13, 10, 7)
  b.glow = 0
  sash(b, 2.6, 1.8, 2.52, 2.4, 1.25, { trim, shutter: door, panes: 3 })
  sash(b, -4.25, 1.75, 2.52, 0.7, 1.15, { trim })
  // Bushes and flowers below the window.
  for (let i = 0; i < 4; i++)
    b.stamp(bushFor(0.45), {
      x: 1.1 + i * 1.05,
      y: 0.32,
      z: 3.05 + 0.12 * (hash(seed + i) - 0.5),
      turn: seed + i * 2.1,
      size: 0.5 + 0.12 * hash(seed * 3 + i),
      hues: ['#2f6b34', tone(['#7dbb4c', '#8fbf5a'], seed + i)],
    })
  for (let i = 0; i < 6; i++)
    b.stamp(PLANTS.flowers, {
      x: 0.9 + i * 0.68,
      z: 3.65 + 0.2 * hash(seed + i * 3),
      turn: seed + i,
      size: 0.9,
      hues: [
        undefined,
        undefined,
        '#ffd23f',
        tone(['#ff6f91', '#ffd23f', '#ffffff', '#b78cff'], seed * 3 + i),
      ],
    })
  b.kind = KIND.plain
}

const bale: Model = {
  key: 'hay bale',
  size: 0.95,
  hues: ['#e3c46a'],
  reach: [13, 34, 110, Infinity],
  draw(b, level) {
    b.kind = KIND.straw
    const { bevel } = b
    b.bevel = 0.09
    b.box('#e3c46a', 0, 0.42, 0, 1.5, 0.84, 0.9)
    b.bevel = bevel
    if (level < 2) {
      // Straws that stick out, and the twine that holds the rest.
      for (let i = 0; i < (level ? 14 : 46); i++) {
        const [p, q, r] = [1.7, 2.3, 3.1].map((k) => hash(i * k))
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
            (at[c] - [0, 0.42, 0][c]) * 0.09 + (hash(i + c * 9) - 0.5) * 0.15,
        )
        const c = ink(r > 0.5 ? '#f2dc8a' : '#cfa94e')
        const [px, py, pz] = at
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
          ].map(([dz, dy]) => [k, 0.42 + dy, dz] as const),
          0.014,
          5,
        )
      }
    }
    b.kind = KIND.plain
  },
}

export function hayBale(b: Bag, _far: boolean, x = 0, y = 0, z = 0) {
  b.stamp(bale, { x, y, z })
}

const cone: Model = {
  key: 'cone',
  size: 0.8,
  hues: ['#ff6a2b'],
  reach: [10, 30, 90],
  draw(b, level) {
    b.kind = KIND.rubber
    const { bevel } = b
    b.bevel = 0.025
    b.box('#2c2a30', 0, 0.03, 0, 0.5, 0.06, 0.5)
    b.bevel = bevel
    b.kind = KIND.plain
    const rows: [number, number][] = [
      [0.2, 0.055],
      [0.2, 0.075],
      [0.178, 0.09],
      [0.142, 0.26],
      [0.144, 0.262],
      [0.112, 0.41],
      [0.11, 0.412],
      [0.092, 0.5],
      [0.094, 0.502],
      [0.077, 0.58],
      [0.075, 0.582],
      [0.047, 0.715],
      [0.034, 0.73],
      [0.026, 0.7],
    ]
    lathe(
      b,
      (j) => (j === 4 || j === 8 ? '#ffffff' : '#ff6a2b'),
      0,
      0,
      0,
      rows,
      level ? 6 : 12,
    )
  },
}

export function trafficCone(b: Bag, x = 0, z = 0) {
  b.stamp(cone, { x, z, turn: hash(x * 3 + z * 5) })
}

function shade(b: Bag, level: number, high: number) {
  b.tube('#e8edf2', 0, -0.2, 0, 0.045, 0, high + 0.06, 0, 0.035, 6)
  const n = level > 1 ? 6 : 8
  const cuts = level > 1 ? 1 : 4
  const rows = level > 1 ? 2 : 6
  const top = high + 0.02
  // Cloth hangs a little between its ribs, and ends in a fringe.
  const at = (u: number, k: number) => {
    const a = (k / (n * cuts)) * Math.PI * 2
    const w = Math.abs(Math.sin(((k / cuts) % 1) * Math.PI))
    const r = 1.6 * u * (1 - 0.055 * w * u)
    return [
      Math.cos(a) * r,
      top - 0.6 * u ** 1.55 - 0.05 * w * u + 0.02 * w * u * u,
      Math.sin(a) * r,
    ] as const
  }
  b.kind = KIND.fabric
  for (let g = 0; g < n; g++) {
    const c = ink(PALE)
    b.slot = g % 2 ? 1 : 2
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
    if (level > 1) continue
    const [p, q] = [strip(rows, 0.95), strip(rows, 0.86, 0.17)]
    for (let k = 0; k < cuts; k++) {
      b.sheet(p[k], p[k + 1], q[k + 1])
      b.sheet(p[k], q[k + 1], q[k])
    }
  }
  b.kind = KIND.plain
  if (level > 1) return
  b.slot = 1
  ball(b, PALE, 0, high + 0.08, 0, 0.055, 0.075, 8, 6)
  b.slot = 0
  if (level) return
  for (let g = 0; g < n; g++) {
    const [px, py, pz] = at(0.97, g * cuts)
    pipe(
      b,
      '#c9d0d6',
      [
        [0, high - 0.55, 0],
        [px * 0.53, high - 0.36, pz * 0.53],
        [px, py - 0.02, pz],
      ],
      0.009,
      4,
    )
  }
}

/** A beach or cafe umbrella. */
export function umbrella(
  b: Bag,
  _far: boolean,
  color: string,
  other = '#fff8ec',
  x = 0,
  z = 0,
  high = 2.5,
) {
  const model = piece(`umbrella ${high}`, () => ({
    size: high + 0.2,
    hues: [color, other],
    reach: [15, 40, 120, Infinity],
    draw: (b, level) => shade(b, level, high),
  }))
  b.stamp(model, { x, z, turn: hash(x + z * 3), hues: [color, other] })
}

const seat: Model = {
  key: 'bench',
  size: 1.2,
  hues: ['#b97c44'],
  reach: [14, 40, 130],
  draw(b, level) {
    b.kind = KIND.planks
    b.slot = 1
    for (let i = 0; i < 4; i++)
      b.box(
        dimmed(PALE, 0.94 + hash(i) * 0.12),
        0,
        0.5,
        -0.19 + i * 0.13,
        1.9,
        0.045,
        0.105,
      )
    for (let i = 0; i < 3; i++)
      b.box(
        dimmed(PALE, 0.94 + hash(i + 9) * 0.12),
        0,
        0.68 + i * 0.14,
        -0.27 - i * 0.03,
        1.9,
        0.11,
        0.04,
        { x: -0.2 },
      )
    if (level > 1) return
    b.slot = 0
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
  },
}

export function bench(b: Bag, color = '#b97c44') {
  b.stamp(seat, { hues: [color] })
}

/** A stack of tyres, for the outside of a corner. */
const tyre: Model = {
  key: 'tyre',
  size: 0.6,
  hues: ['#fff8ec'],
  reach: [11, 32, 90, 260],
  draw(b, level) {
    b.kind = KIND.rubber
    b.slot = 1
    // Paint on the outside, bare rubber within.
    lathe(
      b,
      (j) => (j > 0 && j < 6 ? PALE : '#2b2a30'),
      0,
      0,
      0,
      level > 1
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
      [14, 14, 11, 7][level],
    )
    if (level) return
    // Tread.
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2
      const at = (da: number, h: number, r: number) =>
        b.vert(Math.cos(a + da) * r, h, Math.sin(a + da) * r, ink(PALE), 0.34)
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

    b.kind = KIND.plain
  },
}

export function tires(b: Bag, _far: boolean, color: string, n = 3) {
  for (let i = 0; i < n; i++) {
    const [x, z] = [3.1, 5.7].map((k) => (hash(i * k) - 0.5) * (i ? 0.07 : 0))
    b.stamp(tyre, {
      x,
      y: i * 0.34,
      z,
      turn: i * 1.9,
      hues: [i % 2 ? '#fff8ec' : color],
    })
  }
}

/** A sailing boat or skiff, 5 m long, on water at y = 0. */
export function boat(
  b: Bag,
  far: boolean,
  hull = '#fffaf0',
  stripe = '#2f7fd0',
  sail?: string,
) {
  const rich = !far
  const many = rich ? 13 : 5
  const girth = rich ? 5 : 2
  /** Half the width at the rim, the rim's height, and the keel's. */
  const line = (u: number) => {
    const w =
      1.02 *
      (1 - Math.max(0, (u - 0.34) / 0.66) ** 2.4) *
      (0.84 + 0.16 * Math.min(1, u / 0.3))
    return {
      z: -2.4 + 5.05 * u,
      w: Math.max(0.03, w),
      h: 0.66 + 0.34 * Math.max(0, u - 0.35) ** 1.6 * 1.6 + 0.05 * (1 - u) ** 3,
      k: -0.34 + 0.5 * Math.max(0, u - 0.7) ** 1.5 * 3,
    }
  }
  const spot = (u: number, v: number, inset: number) => {
    const { z, w, h, k } = line(u)
    // From the keel round the bilge up to the rim.
    const a = v * Math.PI * 0.5
    const wide = Math.max(0.004, w - inset)
    return [
      wide * Math.sin(a) ** 0.62,
      k + inset + (h - k - inset) * (1 - Math.cos(a)) ** 0.9,
      z - inset * 0.4 * u,
    ] as const
  }
  const skin = (inside: boolean) => {
    const inset = inside ? 0.07 : 0
    for (const s of [-1, 1])
      for (let j = 0; j < girth; j++) {
        const top = j === girth - 1
        const c = ink(inside ? '#c99a62' : top ? stripe : hull)
        const row = (i: number) =>
          [j, j + 1].map((g) => {
            const [x, y, z] = spot(i / (many - 1), g / girth, inset)
            return b.vert(
              s * x,
              y,
              z,
              c,
              inside ? 0.62 + 0.3 * (g / girth) : 0.7 + 0.3 * (g / girth),
            )
          })
        for (let i = 0; i + 1 < many; i++) {
          const [p, q] = [row(i), row(i + 1)]
          if (s > 0 !== inside) b.quad(p[0], p[1], q[0], q[1])
          else b.quad(p[1], p[0], q[1], q[0])
        }
        // The board across the stern.
        const [p, q] = [
          spot(0, j / girth, inset),
          spot(0, (j + 1) / girth, inset),
        ]
        const dim = 0.82
        const v = [
          b.vert(0, p[1], p[2], c, dim),
          b.vert(s * p[0], p[1], p[2], c, dim),
          b.vert(0, q[1], q[2], c, dim),
          b.vert(s * q[0], q[1], q[2], c, dim),
        ]
        if (s > 0 !== inside) b.quad(v[1], v[0], v[3], v[2])
        else b.quad(v[0], v[1], v[2], v[3])
      }
  }
  b.kind = KIND.gloss
  skin(false)
  b.kind = KIND.planks
  skin(true)
  if (rich) {
    // A rail round the rim, seats, a floor and a rudder.
    b.kind = KIND.wood
    const rim = (s: number) =>
      Array.from({ length: many }, (_, i) => {
        const [x, y, z] = spot(i / (many - 1), 1, 0.03)
        return [s * x, y + 0.012, z] as const
      })
    for (const s of [-1, 1]) pipe(b, '#a9713f', rim(s), 0.045, 7)
    const { w, h } = line(0)
    b.box('#a9713f', 0, h, -2.38, w * 1.94, 0.1, 0.1)
    for (const u of [0.16, 0.5, 0.74]) {
      const at = line(u)
      b.box('#c98d52', 0, at.h - 0.24, at.z, at.w * 1.8, 0.055, 0.34)
    }
    b.box('#a87d4c', 0, -0.1, -0.5, 0.9, 0.04, 3.2)
    b.box('#8a5a34', 0, 0.1, -2.5, 0.05, 1, 0.3)
    b.tube('#c98d52', 0, 0.72, -2.5, 0.03, 0, 0.86, -1.7, 0.022, 6)
  }
  b.kind = KIND.plain
  if (!sail) return
  const wood = '#d9a05f'
  b.kind = KIND.wood
  b.tube(wood, 0, 0, 0.5, 0.075, 0, 6.3, 0.42, 0.04, far ? 3 : 8)
  if (rich) {
    b.tube(wood, 0, 1.15, 0.42, 0.045, 0.42, 1.12, -2.35, 0.035, 7)
    ball(b, wood, 0, 6.34, 0.42, 0.07, undefined, 8, 5)
    for (const [x, z] of [
      [-0.95, 0.1],
      [0.95, 0.1],
      [0, 2.55],
    ])
      b.tube('#3a4152', x, 0.75, z, 0.012, 0, 6.1, 0.43, 0.01, 4, false)
  }
  b.kind = KIND.fabric
  b.sway = 0.03
  const c = ink(sail)
  /** A sail between three corners that the wind has filled. */
  const cloth = (
    foot: readonly [number, number, number],
    head: readonly [number, number, number],
    clew: readonly [number, number, number],
    belly: number,
  ) => {
    const n = rich ? 7 : 1
    const row = (j: number) => {
      const v = j / n
      return Array.from({ length: n - j + 1 }, (_, k) => {
        const u = n === j ? 0 : (k / (n - j)) * (1 - v)
        const f =
          Math.sin(Math.PI * Math.min(1, u / Math.max(1e-6, 1 - v))) *
          (1 - v) *
          Math.sin(Math.PI * (0.18 + 0.82 * v))
        const mix = (i: 0 | 1 | 2) =>
          foot[i] + (head[i] - foot[i]) * v + (clew[i] - foot[i]) * u
        const seam = rich && j % 3 === 2 ? 0.93 : 1
        return b.vert(
          mix(0) + belly * f,
          mix(1),
          mix(2),
          c,
          seam * (0.92 + 0.1 * v),
        )
      })
    }
    let old = row(0)
    for (let j = 1; j <= n; j++) {
      const next = row(j)
      for (let k = 0; k + 1 < old.length; k++) {
        b.sheet(old[k], old[k + 1], next[k])
        if (k + 1 < next.length) b.sheet(old[k + 1], next[k + 1], next[k])
      }
      old = next
    }
  }
  cloth([0, 1.25, 0.34], [0, 6.05, 0.38], [0.42, 1.22, -2.3], 0.55)
  cloth([0, 1, 2.45], [0, 5.3, 0.55], [0.3, 1.05, 0.62], 0.4)
  b.sway = 0
  b.kind = KIND.plain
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
