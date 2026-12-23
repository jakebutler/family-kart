// Things that several courses share. Each stands on y = 0 and faces +z.
import { fan } from './kit'
import { type Bag, hash, ink, KIND } from './mesh'
import { ball, hang, lathe, pipe, plate, roof } from './shapes'
import type { Stage } from './stage'

const tone = (list: readonly string[], n: number) =>
  list[Math.floor(hash(n) * list.length) % list.length]

/** One long leaf, folded along its rib, that arches out and hangs down. */
function frond(
  b: Bag,
  a: number,
  y: number,
  len: number,
  wide: number,
  c: string,
  droop: number,
) {
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const steps = 4
  let old: number[] | null = null
  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    b.sway = 0.05 + u * 0.2
    const out = len * (u - 0.1 * u * u)
    const h = y + len * (0.42 * u - droop * u * u)
    const w = wide * Math.sin(Math.PI * Math.min(0.96, u * 0.86 + 0.1))
    const at = (side: number, up: number, shade: number) =>
      b.vert(
        cos * out - sin * side * w,
        h + up,
        sin * out + cos * side * w,
        ink(c),
        shade,
      )
    const row = [at(-1, -w * 0.4, 0.8), at(0, 0, 1.1), at(1, -w * 0.4, 0.8)]
    if (old) {
      b.idx.push(old[0], row[1], row[0], old[0], old[1], row[1])
      b.idx.push(old[1], row[2], row[1], old[1], old[2], row[2])
      b.idx.push(old[0], row[0], row[1], old[0], row[1], old[1])
      b.idx.push(old[1], row[1], row[2], old[1], row[2], old[2])
    }
    old = row
  }
  b.sway = 0
}

/** A palm. `fat` 1 is a tall fan palm, 2 a date palm. `lights` wraps the trunk. */
export function palm(
  b: Bag,
  far: boolean,
  tall: number,
  seed: number,
  fat = 1,
  lights = false,
) {
  const lean = (hash(seed) - 0.5) * 0.16 * tall
  const turn = hash(seed * 3) * 6
  const [lx, lz] = [Math.cos(turn) * lean, Math.sin(turn) * lean]
  const path = [0, 0.35, 0.7, 1].map(
    (u) => [lx * u * u, tall * u - (u ? 0 : 0.6), lz * u * u] as const,
  )
  b.kind = KIND.wood
  pipe(
    b,
    '#9a7650',
    far ? [path[0], path[2], path[3]] : path,
    (u) => (0.34 - 0.13 * u) * fat,
    far ? 4 : 7,
  )
  if (lights) {
    b.kind = KIND.plain
    b.glow = 1
    for (let i = 0; i < (far ? 6 : 26); i++) {
      const u = (i + 0.5) / (far ? 6 : 26)
      const a = i * 1.1
      const r = (0.36 - 0.13 * u) * fat
      b.box(
        '#ffe7a8',
        lx * u * u + Math.cos(a) * r,
        tall * u,
        lz * u * u + Math.sin(a) * r,
        far ? 0.3 : 0.13,
        0.13,
        far ? 0.3 : 0.13,
      )
    }
    b.glow = 0
  }
  b.kind = KIND.leaf
  const [x, y, z] = path[3]
  // Dead leaves hang as a skirt below the crown.
  if (!far && fat < 2)
    lathe(
      b,
      '#a98b54',
      x,
      y - 1.5,
      z,
      [
        [0.36, 0],
        [0.62, 0.5],
        [0.5, 1.5],
      ],
      7,
    )
  const n = far ? 7 : fat > 1 ? 15 : 12
  const base = b.pos.length
  b.phase = hash(seed * 7)
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2 + hash(seed + i) * 0.3
    const low = i % 3
    const c = ['#5da23f', '#4a8f3a', '#77b34a'][(i + Math.floor(seed)) % 3]
    frond(
      b,
      a,
      y - 0.1,
      (fat > 1 ? 4.2 : 3.6) * (0.9 + hash(seed * i) * 0.25),
      far ? 0.85 : 0.62,
      c,
      0.35 + low * 0.28,
    )
  }
  // The leaves were drawn round the origin: carry them to the crown.
  b.rework(base, (v) => {
    v.x += x
    v.z += z
  })
  b.kind = KIND.plain
}

/** A leafy tree with a rounded crown: oak, sycamore, ficus, citrus. */
export function broadleaf(
  b: Bag,
  far: boolean,
  tall: number,
  seed: number,
  leaves: readonly [low: string, high: string] = ['#3f8a3c', '#6cb44c'],
  fruit?: string,
) {
  b.kind = KIND.wood
  b.tube(
    '#7a5136',
    0,
    -0.5,
    0,
    tall * 0.05 + 0.08,
    0,
    tall * 0.5,
    0,
    tall * 0.03 + 0.05,
    far ? 4 : 6,
    false,
  )
  b.kind = KIND.leaf
  b.phase = hash(seed * 2.1)
  b.sway = 0.1
  const r = tall * 0.33
  const lobes = far ? 2 : 8
  for (let i = 0; i < lobes; i++) {
    const a = seed + i * 2.399
    const off = i ? r * (0.55 + 0.35 * hash(seed + i * 7)) : 0
    b.lump(
      i % 2 ? leaves[1] : leaves[0],
      Math.cos(a) * off,
      tall * (0.7 + (i ? 0.2 * (hash(seed + i) - 0.6) : 0)),
      Math.sin(a) * off,
      r * (i ? 0.62 : 1),
      r * (i ? 0.5 : 0.8),
      r * (i ? 0.62 : 1),
      seed + i * 5,
      0,
      leaves[1],
    )
  }
  b.sway = 0
  b.kind = KIND.plain
  if (!fruit) return
  for (let i = 0; i < (far ? 5 : 16); i++) {
    const a = seed + i * 2.399
    const h = 1 - (2 * (i + 0.5)) / (far ? 5 : 16)
    const w = Math.sqrt(1 - h * h)
    b.sway = 0.1
    ball(
      b,
      fruit,
      Math.cos(a) * w * r * 1.04,
      tall * 0.7 + h * r * 0.72,
      Math.sin(a) * w * r * 1.04,
      far ? 0.3 : 0.19,
      undefined,
      far ? 4 : 6,
      far ? 2 : 4,
    )
    b.sway = 0
  }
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

export type CarLook = 'sedan' | 'van' | 'pickup' | 'beetle' | 'fifties'
/** A parked car, about 4 m long, nose toward +z. */
export function car(
  b: Bag,
  far: boolean,
  color: string,
  look: CarLook = 'sedan',
) {
  const glass = '#9fd3e6'
  const side = (outline: [number, number][], w: number, c: string) => {
    // The outline is a side view: x runs to the nose, y up.
    const from = b.pos.length
    plate(b, c, outline, -w / 2, w / 2)
    // A quarter turn puts the nose at +z.
    b.rework(from, (v) => v.set(-v.z, v.y, v.x))
  }
  const wheels = (z: number[], r = 0.36) => {
    for (const k of z)
      for (const x of [-0.82, 0.82]) {
        b.tube('#23283a', x - 0.13, r, k, r, x + 0.13, r, k, r, far ? 6 : 10)
        if (!far)
          b.tube(
            '#dfe5ea',
            x + Math.sign(x) * 0.13,
            r,
            k,
            r * 0.55,
            x + Math.sign(x) * 0.16,
            r,
            k,
            r * 0.5,
            7,
          )
      }
  }
  const body: Record<CarLook, [number, number][]> = {
    sedan: [
      [-2, 0.3],
      [2, 0.3],
      [2.05, 0.75],
      [1.05, 0.95],
      [-1.4, 1],
      [-2.05, 0.9],
    ],
    van: [
      [-2.1, 0.3],
      [2, 0.3],
      [2.1, 0.8],
      [1.9, 1.15],
      [-2.1, 1.15],
    ],
    pickup: [
      [-2.2, 0.35],
      [2.1, 0.35],
      [2.15, 0.9],
      [0.9, 1.1],
      [-2.2, 1.1],
    ],
    beetle: [
      [-1.8, 0.35],
      [1.8, 0.35],
      [1.85, 0.6],
      [1.4, 0.95],
      [0.7, 1.05],
      [-1.1, 1.05],
      [-1.7, 0.85],
    ],
    fifties: [
      [-2.4, 0.35],
      [2.3, 0.35],
      [2.4, 0.7],
      [2.2, 0.92],
      [0.7, 1],
      [-1.2, 1],
      [-2.6, 1.28],
      [-2.45, 0.7],
    ],
  }
  const cabin: Record<CarLook, [number, number][]> = {
    sedan: [
      [-1.35, 1],
      [0.95, 0.95],
      [0.35, 1.5],
      [-0.95, 1.5],
    ],
    van: [
      [-2.05, 1.15],
      [1.85, 1.15],
      [1.3, 1.95],
      [-2, 1.95],
    ],
    pickup: [
      [-0.5, 1.1],
      [0.95, 1.1],
      [0.5, 1.75],
      [-0.45, 1.75],
    ],
    beetle: [
      [-1.25, 1.03],
      [0.75, 1.03],
      [0.3, 1.5],
      [-0.35, 1.62],
      [-0.9, 1.45],
    ],
    fifties: [
      [-1.2, 1],
      [0.7, 1],
      [0.25, 1.46],
      [-0.8, 1.46],
    ],
  }
  side(body[look], 1.72, color)
  side(cabin[look], 1.4, glass)
  // A painted roof over the glass.
  const top = Math.max(...cabin[look].map((p) => p[1]))
  const flat = cabin[look].filter((p) => p[1] > top - 0.18).map((p) => p[0])
  const [z0, z1] = [Math.min(...flat), Math.max(...flat)]
  b.box(
    look === 'fifties' ? '#fff6e6' : color,
    0,
    top + 0.02,
    (z0 + z1) / 2,
    1.44,
    0.09,
    z1 - z0 + 0.12,
  )
  wheels(look === 'van' || look === 'pickup' ? [-1.35, 1.3] : [-1.25, 1.25])
  if (look === 'pickup') b.box('#3a3f4c', 0, 1.1, -1.35, 1.4, 0.06, 1.5)
  if (far) return
  const nose = Math.max(...body[look].map((p) => p[0]))
  const tail = Math.min(...body[look].map((p) => p[0]))
  b.box('#dfe5ea', 0, 0.45, nose, 1.76, 0.16, 0.14)
  b.box('#dfe5ea', 0, 0.45, tail + 0.05, 1.76, 0.16, 0.14)
  b.glow = 0.5
  for (const x of [-0.6, 0.6]) {
    b.box('#fff6cf', x, 0.68, nose - 0.02, 0.3, 0.2, 0.1)
    b.box('#ff4b3a', x, 0.72, tail + 0.12, 0.3, 0.16, 0.1)
  }
  b.glow = 0
}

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
    b.lump(colors[i % colors.length], x, y - size, z, size, size * 1.2, size, i)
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
  for (const x of [-1.45, 1.45])
    for (const z of [-1.2, 1.2]) b.box('#e8edf2', x, 1.1, z, 0.09, 2.3, 0.09)
  const n = far ? 1 : 6
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 2
    for (let i = 0; i < n; i++) {
      const u0 = -1.7 + (3.4 * i) / n
      const u1 = u0 + 3.4 / n
      const c = ink(i % 2 ? stripe : color)
      const at = (u: number, out: number, y: number, shade: number) =>
        b.vert(
          Math.cos(a) * u - Math.sin(a) * out,
          y,
          Math.sin(a) * u + Math.cos(a) * out,
          c,
          shade,
        )
      const v = [
        at(u0, 1.7, 2.2, 0.95),
        at(u1, 1.7, 2.2, 0.95),
        at(0, 0, 3.15, 1.1),
      ]
      b.tri(v[0], v[2], v[1])
      const w = [at(u0, 1.7, 1.9, 0.9), at(u1, 1.7, 1.9, 0.9)]
      b.tri(w[0], v[0], v[1])
      b.tri(w[0], v[1], w[1])
      b.idx.push(w[0], v[1], v[0], w[0], w[1], v[1], v[0], v[1], v[2])
    }
  }
  b.kind = KIND.wood
  b.box('#c98d52', 0, 0.5, 1, 2.9, 1, 0.6)
  b.kind = KIND.plain
  if (goods && !far)
    for (let i = 0; i < 14; i++)
      ball(
        b,
        goods,
        -1.2 + (i % 7) * 0.4,
        1.12,
        0.86 + Math.floor(i / 7) * 0.28,
        0.17,
        undefined,
        6,
        4,
      )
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
  b.kind = KIND.wood
  b.box('#e3c46a', x, y + 0.42, z, 1.5, 0.84, 0.9)
  b.kind = KIND.plain
  if (!far)
    for (const k of [-0.4, 0.4])
      b.box('#c0563a', x + k, y + 0.43, z, 0.05, 0.88, 0.94)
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
  b.tube('#e8edf2', x, -0.2, z, 0.05, x, high, z, 0.05, 4)
  const n = far ? 6 : 10
  lathe(
    b,
    (_, k) => (k % 2 ? color : other),
    x,
    high - 0.55,
    z,
    [
      [1.6, 0],
      [1.05, 0.35],
      [0, 0.62],
    ],
    n,
  )
  // Seen from below too.
  lathe(
    b,
    color,
    x,
    high - 0.55,
    z,
    [
      [0, 0.56],
      [1.55, -0.02],
    ],
    n,
  )
}

export function bench(b: Bag, color = '#b97c44') {
  b.kind = KIND.wood
  b.box(color, 0, 0.5, 0, 1.9, 0.1, 0.5)
  b.box(color, 0, 0.92, -0.25, 1.9, 0.4, 0.08, { x: -0.15 })
  b.kind = KIND.plain
  for (const x of [-0.8, 0.8]) b.box('#39424f', x, 0.25, 0, 0.1, 0.5, 0.5)
}

/** A stack of tyres, for the outside of a corner. */
export function tires(b: Bag, far: boolean, color: string, n = 3) {
  for (let i = 0; i < n; i++)
    lathe(
      b,
      i % 2 ? '#fff8ec' : color,
      0,
      i * 0.34,
      0,
      [
        [0.3, 0],
        [0.52, 0.06],
        [0.52, 0.28],
        [0.3, 0.34],
      ],
      far ? 6 : 10,
    )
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
