import { type Bag, hash, ink } from '../../mesh'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import { clone } from './clones'
import { folk, type Look } from './folk'
import { fresco, FRESCOES } from './gable'
import { CHROME, CREAM, MAT, type P3, some, WHITE } from './kit'
import { letterTube } from './pike'
import { pour } from './pour'
import { widthOf } from './strokes'

/** Houses of the street, with real windows: what is for sale stands in them. */

type Hole = {
  x0: number
  x1: number
  y0: number
  y1: number
  deep: number
  /** Colour of the way in. */
  side: string
}

/** A rectangle that looks along +z. */
export function panel(
  b: Bag,
  color: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  z: number,
  shade = 1,
) {
  const c = ink(color)
  b.quad(
    b.vert(x0, y0, z, c, shade),
    b.vert(x1, y0, z, c, shade),
    b.vert(x0, y1, z, c),
    b.vert(x1, y1, z, c),
  )
}

/** The four sides of a hole, seen from within. */
function reveal(b: Bag, h: Hole) {
  const c = ink(h.side)
  const { x0, x1, y0, y1 } = h
  const z = -h.deep
  const face = (p: P3, q: P3, r: P3, s: P3, k: number) =>
    b.quad(
      b.vert(...p, c, k),
      b.vert(...q, c, k),
      b.vert(...r, c, k),
      b.vert(...s, c, k),
    )
  face([x0, y0, 0], [x1, y0, 0], [x0, y0, z], [x1, y0, z], 1)
  face([x0, y1, z], [x1, y1, z], [x0, y1, 0], [x1, y1, 0], 0.7)
  face([x0, y0, z], [x0, y1, z], [x0, y0, 0], [x0, y1, 0], 0.85)
  face([x1, y0, 0], [x1, y1, 0], [x1, y0, z], [x1, y1, z], 0.85)
}

/** A wall from x0 to x1 and up to `h`, with holes in it. */
export function wall(
  b: Bag,
  color: string,
  x0: number,
  x1: number,
  h: number,
  holes: readonly Hole[],
) {
  const cuts = (list: number[]) => [...new Set(list)].sort((p, q) => p - q)
  const xs = cuts([x0, x1, ...holes.flatMap((o) => [o.x0, o.x1])])
  const ys = cuts([0, h, ...holes.flatMap((o) => [o.y0, o.y1])])
  for (let i = 0; i + 1 < xs.length; i++)
    for (let k = 0; k + 1 < ys.length; k++) {
      const [x, y] = [(xs[i] + xs[i + 1]) / 2, (ys[k] + ys[k + 1]) / 2]
      if (holes.some((o) => x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1))
        continue
      panel(b, color, xs[i], ys[k], xs[i + 1], ys[k + 1], 0, ys[k] ? 1 : 0.86)
    }
  for (const o of holes) reveal(b, o)
}

export type Goods =
  | 'boards'
  | 'records'
  | 'flowers'
  | 'washers'
  | 'cakes'
  | 'clothes'
  | 'skates'
  | 'radios'
  | 'lamps'
  | 'hats'

export type Front = {
  w: number
  h: number
  d?: number
  wall: string
  /** Surface of the wall. Plaster if unset. */
  kind?: number
  trim: string
  tile: string
  top: 'step' | 'curve' | 'flat' | 'gable'
  awning?: readonly [string, string]
  /** Colours of its neon: the name and the outline. */
  neon: readonly [string, string]
  name: string
  goods: Goods
  door?: -1 | 1
  /** How many floors with windows stand on the shop. */
  floors?: number
  /** The painting on its side to the south, at -x or +x. */
  art?: readonly [-1 | 1, keyof typeof FRESCOES]
}

const CLOTHES = [
  '#ff7a63',
  '#2fc4bd',
  '#ffd66b',
  '#ff9ec2',
  '#8a6fd0',
  '#6fbf73',
  '#4f7fd0',
]

/** Somebody without a face, who wears last year's clothes well. */
const dummyLook = (seed: number): Look => ({
  skin: '#ecd9bd',
  hair: '#ecd9bd',
  cut: 'none',
  hat: (['straw', 'cap', 'none', 'sailor'] as const)[seed % 4],
  hatTone: some(CLOTHES, seed + 5),
  top: some(CLOTHES, seed * 3 + 1),
  stripe: seed % 2 ? CREAM : undefined,
  sleeves: (['none', 'short', 'long'] as const)[seed % 3],
  pants: some(CLOTHES, seed * 7 + 2),
  legs: (['bell', 'shorts', 'long'] as const)[seed % 3],
  shoes: '#ffffff',
  skates: seed % 5 === 0,
})

export function dummy(b: Bag, seed: number, x = 0, y = 0, z = 0, size = 1) {
  b.kind = MAT.gloss
  b.tube(CHROME, x, y, z, 0.32 * size, x, y + 0.05, z, 0.3 * size, 14)
  b.kind = MAT.plain
  // It faces +z here, and -z in clay.
  pour(b, () => folk(null, [0, 0, 0], dummyLook(seed)).root, false, {
    x,
    y: y + 0.06,
    z,
    turn: Math.PI + (hash(seed * 3) - 0.5) * 0.7,
    size,
    pose(o) {
      const bend = (name: string, rx: number, rz: number) =>
        o.getObjectByName(name)!.rotation.set(rx, 0, rz)
      const wave = hash(seed * 11)
      bend('arm0', 0.2, -0.3 - wave * 0.5)
      bend('fore0', 0.9 * wave, 0)
      bend('arm1', 0.4 * wave, 1.7 * hash(seed * 5) + 0.2)
      bend('fore1', 1.2, 0)
      bend('leg0', 0.12, -0.05)
      bend('leg1', -0.12, 0.05)
    },
  })
}

/** A surfboard that stands on its tail. */
export function board(
  b: Bag,
  x: number,
  y: number,
  z: number,
  high: number,
  color: string,
  stripe: string,
) {
  const n = 28
  const shape = Array.from({ length: n }, (_, i): [number, number] => {
    const a = (i / n) * Math.PI * 2
    return [
      x + Math.cos(a) * high * 0.125 * (1 - Math.sin(a) * 0.16),
      y + (0.5 + Math.sin(a) * 0.5) * high,
    ]
  })
  b.kind = MAT.gloss
  plate(b, color, shape, z - 0.05, z + 0.05, WHITE)
  b.box(stripe, x, y + high * 0.5, z + 0.055, high * 0.022, high * 0.86, 0.012)
  b.box(stripe, x, y + high * 0.66, z + 0.055, high * 0.2, high * 0.05, 0.012)
  b.kind = MAT.plain
}

/** One thing for sale, at 0 on the floor of the window. */
function ware(b: Bag, what: Goods, i: number, x: number, y: number, z: number) {
  const c = some(CLOTHES, i * 5 + 3)
  const d = some(CLOTHES, i * 3 + 11)
  if (what === 'boards') board(b, x, y, z - 0.3, 2.3, c, d)
  else if (what === 'records') {
    b.kind = MAT.gloss
    b.box(c, x, y + 0.4, z - 0.1, 0.72, 0.72, 0.04, { x: -0.16 })
    b.tube(
      '#241f38',
      x + 0.2,
      y + 1.3,
      z - 0.3,
      0.36,
      x + 0.2,
      y + 1.3,
      z - 0.27,
      0.36,
      24,
    )
    b.tube(
      d,
      x + 0.2,
      y + 1.3,
      z - 0.27,
      0.13,
      x + 0.2,
      y + 1.3,
      z - 0.26,
      0.13,
      16,
    )
  } else if (what === 'flowers') {
    b.kind = MAT.steel
    lathe(
      b,
      '#cfd9e2',
      x,
      y,
      z,
      [
        [0.16, 0],
        [0.22, 0.42],
        [0.2, 0.42],
      ],
      14,
    )
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4
      const r = 0.05 + (k % 3) * 0.08
      const [px, pz] = [x + Math.cos(a) * r * 2, z + Math.sin(a) * r * 2]
      const h = y + 0.75 + hash(i + k) * 0.4
      b.kind = MAT.plain
      b.tube('#4f9a5c', x, y + 0.4, z, 0.014, px, h, pz, 0.014, 4, false)
      b.kind = MAT.fabric
      ball(b, k % 3 ? c : d, px, h, pz, 0.1, 0.075, 9, 6)
      ball(b, '#ffd66b', px, h + 0.05, pz, 0.036, 0.036, 6, 4)
    }
  } else if (what === 'washers') {
    b.kind = MAT.gloss
    b.box('#f4f8fb', x, y + 0.55, z - 0.3, 0.86, 1.1, 0.7)
    b.kind = MAT.chrome
    hoop2(b, '#dfe7ef', x, y + 0.5, z + 0.06, 0.29, 0.05)
    b.kind = MAT.gloss
    b.tube(
      '#27436b',
      x,
      y + 0.5,
      z + 0.05,
      0.27,
      x,
      y + 0.5,
      z + 0.06,
      0.25,
      20,
    )
    ball(b, c, x - 0.05, y + 0.42, z + 0.05, 0.15, 0.1, 10, 6)
    b.box(d, x, y + 0.98, z + 0.06, 0.7, 0.12, 0.02)
  } else if (what === 'cakes') {
    b.kind = MAT.gloss
    lathe(
      b,
      WHITE,
      x,
      y,
      z,
      [
        [0.2, 0],
        [0.05, 0.1],
        [0.05, 0.5],
        [0.34, 0.56],
        [0.34, 0.6],
        [0, 0.6],
      ],
      20,
    )
    b.kind = MAT.plain
    lathe(
      b,
      (j) => [d, CREAM, c, CREAM][j % 4],
      x,
      y + 0.6,
      z,
      [
        [0.28, 0],
        [0.28, 0.1],
        [0.28, 0.14],
        [0.28, 0.26],
        [0.24, 0.32],
        [0, 0.32],
      ],
      22,
    )
    ball(b, '#e2304f', x, y + 0.98, z, 0.06, 0.06, 9, 6)
  } else if (what === 'clothes') dummy(b, i * 7 + 1, x, y, z - 0.2, 1.12)
  else if (what === 'skates') {
    b.kind = MAT.gloss
    b.box(CREAM, x, y + 0.35, z - 0.2, 0.8, 0.7, 0.6)
    for (const s of [-0.17, 0.17]) {
      b.box(c, x + s, y + 0.98, z - 0.26, 0.17, 0.36, 0.2)
      b.box(c, x + s, y + 0.88, z - 0.14, 0.17, 0.15, 0.42)
      for (const k of [-0.28, 0.02])
        b.tube(
          d,
          x + s - 0.08,
          y + 0.75,
          z + k,
          0.06,
          x + s + 0.08,
          y + 0.75,
          z + k,
          0.06,
          12,
        )
    }
  } else if (what === 'radios') {
    b.kind = MAT.wood
    b.box('#8a5a34', x, y + 0.3, z - 0.2, 0.7, 0.6, 0.5)
    b.kind = MAT.gloss
    b.box(c, x, y + 0.86, z - 0.2, 0.74, 0.5, 0.36)
    b.kind = MAT.fabric
    b.tube(
      '#ead9b4',
      x - 0.13,
      y + 0.86,
      z - 0.02,
      0.17,
      x - 0.13,
      y + 0.86,
      z,
      0.17,
      18,
    )
    b.kind = MAT.plain
    b.glow = 0.7
    b.box('#ffd98a', x + 0.2, y + 0.94, z - 0.015, 0.2, 0.2, 0.02)
    b.glow = 0
  } else if (what === 'lamps') {
    b.kind = MAT.chrome
    lathe(
      b,
      '#e6edf5',
      x,
      y + 0.02,
      z,
      [
        [0.2, 0],
        [0.12, 0.3],
        [0.2, 0.36],
      ],
      16,
    )
    b.kind = MAT.plain
    b.glow = 0.8
    lathe(
      b,
      c,
      x,
      y + 0.38,
      z,
      [
        [0.19, 0],
        [0.24, 0.3],
        [0.1, 1],
        [0, 1],
      ],
      18,
    )
    b.glow = 0
    for (let k = 0; k < 4; k++)
      ball(
        b,
        d,
        x + (hash(k + i) - 0.5) * 0.16,
        y + 0.55 + k * 0.2,
        z + 0.13,
        0.07,
        0.09,
        8,
        6,
      )
  } else {
    b.kind = MAT.wood
    b.tube('#a5774c', x, y, z, 0.03, x, y + 1 + (i % 2) * 0.5, z, 0.03, 6)
    b.kind = MAT.straw
    const h = y + 1 + (i % 2) * 0.5
    lathe(
      b,
      i % 3 ? '#e8c67e' : c,
      x,
      h,
      z,
      [
        [0.36, 0],
        [0.36, 0.02],
        [0.19, 0.04],
        [0.17, 0.2],
        [0, 0.22],
      ],
      22,
    )
    b.kind = MAT.fabric
    lathe(
      b,
      d,
      x,
      h + 0.05,
      z,
      [
        [0.195, 0],
        [0.19, 0.06],
      ],
      22,
    )
  }
  b.kind = MAT.plain
}

/** A ring that faces +z. */
function hoop2(
  b: Bag,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  thick: number,
) {
  const from = b.pos.length
  hoop(b, c, 0, 0, 0, r, thick, thick, 28)
  b.rework(from, (v) => v.set(v.z + x, v.y + y, v.x + z))
}

const arc = (
  r: number,
  a0: number,
  a1: number,
  n: number,
  ry = r,
): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (a0 + ((a1 - a0) * i) / n) * Math.PI * 2
    return [Math.cos(a) * r, Math.sin(a) * ry]
  })

/** Canvas in stripes that sags a little, with scallops along its edge. */
export function awning(
  b: Bag,
  far: boolean,
  x0: number,
  x1: number,
  y: number,
  out: number,
  tones: readonly [string, string],
) {
  const n = Math.max(3, Math.round((x1 - x0) / 0.8))
  const w = (x1 - x0) / n
  const steps = far ? 2 : 6
  b.kind = MAT.fabric
  const at = (u: number): [number, number] => [
    y - 1.15 * u - 0.16 * Math.sin(u * Math.PI),
    0.05 + out * u,
  ]
  for (let i = 0; i < n; i++) {
    const c = ink(tones[i % 2])
    const [l, r] = [x0 + i * w, x0 + (i + 1) * w]
    for (let k = 0; k < steps; k++) {
      const [[y0, z0], [y1, z1]] = [at(k / steps), at((k + 1) / steps)]
      const v = [
        b.vert(l, y1, z1, c),
        b.vert(r, y1, z1, c),
        b.vert(l, y0, z0, c),
        b.vert(r, y0, z0, c),
      ]
      b.quad(v[0], v[1], v[2], v[3])
      const u = [
        b.vert(l, y1 - 0.02, z1, c, 0.6),
        b.vert(r, y1 - 0.02, z1, c, 0.6),
        b.vert(l, y0 - 0.02, z0, c, 0.6),
        b.vert(r, y0 - 0.02, z0, c, 0.6),
      ]
      b.quad(u[2], u[3], u[0], u[1])
    }
    // The scallop hangs from the edge.
    const [ye, ze] = at(1)
    const m = (l + r) / 2
    const drop = arc(w / 2, 0.5, 1, far ? 2 : 8, 0.42)
    const mid = [b.vert(m, ye, ze, c), b.vert(m, ye, ze - 0.01, c, 0.7)]
    for (let k = 0; k + 1 < drop.length; k++) {
      const [p, q] = [drop[k], drop[k + 1]]
      const f = [p, q].map(([dx, dy]) => b.vert(m + dx, ye + dy, ze, c))
      b.both(mid[0], f[0], f[1])
      const g = [p, q].map(([dx, dy]) =>
        b.vert(m + dx, ye + dy, ze - 0.01, c, 0.7),
      )
      b.both(mid[1], g[1], g[0])
    }
  }
  b.kind = MAT.plain
  for (const x of [x0 + 0.05, x1 - 0.05])
    b.tube('#dfe7ef', x, y - 1.15, 0, 0.03, x, y - 1.17, out, 0.03, 5, false)
}

/** A sash window that looks along +z: frame, bars, a sill and what grows there. */
export function sash(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  w: number,
  h: number,
  frame: string,
  seed: number,
) {
  b.kind = MAT.glass
  b.phase = hash(seed * 3.3)
  panel(b, '#ffcf80', x - w / 2, y - h / 2, x + w / 2, y + h / 2, -0.2)
  b.phase = 0
  b.kind = MAT.plain
  if (far) return
  casement(b, x, y, w, h, frame, seed)
}

/** The same, drawn once for each colour of frame and way to live behind it. */
export function window(
  b: Bag,
  x: number,
  y: number,
  w: number,
  h: number,
  frame: string,
  seed: number,
) {
  const kind = Math.floor(hash(seed * 5.3) * 8)
  clone(
    b,
    `sash ${frame} ${kind}`,
    1.4,
    (bag, level) => sash(bag, level > 2, 0, 0, 1.4, 1.9, frame, kind * 3 + 1),
    { x, y, size: [w / 1.4, h / 1.9, 1] },
    [13, 32, 90, Infinity],
  )
}

function casement(
  b: Bag,
  x: number,
  y: number,
  w: number,
  h: number,
  frame: string,
  seed: number,
) {
  b.box(frame, x, y, -0.16, 0.06, h, 0.08)
  b.box(frame, x, y + 0.06, -0.14, w, 0.1, 0.1)
  for (const s of [-1, 1])
    b.box(frame, x + (s * w) / 2, y, 0.02, 0.16, h + 0.3, 0.14)
  b.box(frame, x, y + h / 2 + 0.1, 0.05, w + 0.44, 0.22, 0.24)
  b.box(frame, x, y - h / 2 - 0.08, 0.1, w + 0.44, 0.14, 0.36)
  // Curtains, half of the time.
  if (hash(seed) > 0.5) {
    b.kind = MAT.fabric
    const c = some(['#fff4dc', '#ffc2c7', '#bfe3f0', '#ffe9ae'], seed)
    for (const s of [-1, 1])
      b.box(c, x + s * w * 0.36, y + 0.04, -0.18, w * 0.26, h * 0.96, 0.03)
    b.kind = MAT.plain
  }
  if (hash(seed * 7) > 0.45) {
    b.kind = MAT.wood
    b.box('#b9683f', x, y - h / 2 + 0.1, 0.36, w + 0.1, 0.3, 0.34)
    b.kind = MAT.plain
    for (let i = 0; i < 6; i++) {
      const px = x + ((i + 0.5) / 6 - 0.5) * w
      b.lump(
        '#4f9a4c',
        px,
        y - h / 2 + 0.3,
        0.36,
        0.17,
        0.15,
        0.17,
        i + seed,
        1,
      )
      ball(
        b,
        some(['#ff5f7a', '#ffd23c', '#ff9ec2', WHITE], i + seed),
        px,
        y - h / 2 + 0.43,
        0.42,
        0.075,
        0.07,
        7,
        5,
      )
    }
  }
}

/** What the top of a front looks like from the street, from left to right. */
function crownOf(top: Front['top'], w: number, h: number): [number, number][] {
  const half = w / 2
  if (top === 'curve') {
    const mid = arc(w * 0.36, 0.5, 0, 20, 2.2).map(
      ([x, y]): [number, number] => [x, y + h + 0.4],
    )
    return [[-half, h + 0.4], ...mid, [half, h + 0.4]]
  }
  if (top === 'gable')
    return [
      [-half, h + 0.3],
      [-half + 0.8, h + 0.3],
      [0, h + 2.5],
      [half - 0.8, h + 0.3],
      [half, h + 0.3],
    ]
  if (top === 'step') {
    const left: [number, number][] = [
      [-half, h + 0.5],
      [-half * 0.72, h + 0.5],
      [-half * 0.72, h + 1.2],
      [-half * 0.42, h + 1.2],
      [-half * 0.42, h + 2],
    ]
    return [
      ...left,
      ...left.map(([x, y]): [number, number] => [-x, y]).reverse(),
    ]
  }
  return [
    [-half, h + 0.9],
    [half, h + 0.9],
  ]
}

/** Height of the middle of the board that has the shop's name on it. */
const BAND = 4.75
const FLOOR = 6.1

/** A shop. Its front stands on z = 0 and looks along +z. */
export function facade(b: Bag, far: boolean, o: Front, seed = 1) {
  const { w, h, trim } = o
  const d = o.d ?? 10
  const half = w / 2
  const door = (o.door ?? 1) * (half - 1.35)
  const [s0, s1] =
    (o.door ?? 1) > 0 ? [-half + 0.7, half - 2.5] : [-half + 2.5, half - 0.7]
  const holes: Hole[] = [
    { x0: s0, x1: s1, y0: 0.62, y1: 3.45, deep: 1.7, side: '#fff0d2' },
    {
      x0: door - 0.72,
      x1: door + 0.72,
      y0: 0.06,
      y1: 2.95,
      deep: 0.9,
      side: trim,
    },
  ]
  const floors = o.floors ?? 0
  const n = Math.max(2, Math.floor(w / 3))
  const panes: [number, number][] = []
  for (let f = 0; f < floors; f++)
    for (let i = 0; i < n; i++) {
      const x = -half + ((i + 0.5) * w) / n
      const y = FLOOR + 1.6 + f * 3
      panes.push([x, y])
      holes.push({
        x0: x - 0.7,
        x1: x + 0.7,
        y0: y - 0.95,
        y1: y + 0.95,
        deep: 0.2,
        side: trim,
      })
    }
  b.kind = o.kind ?? MAT.stucco
  wall(b, o.wall, -half, half, h, far ? holes.slice(0, 1) : holes)
  // The other three walls and the roof.
  const c = ink(o.wall)
  for (const s of [-1, 1]) {
    const v = [
      b.vert(s * half, 0, s > 0 ? 0 : -d, c, 0.86),
      b.vert(s * half, 0, s > 0 ? -d : 0, c, 0.86),
      b.vert(s * half, h, s > 0 ? 0 : -d, c),
      b.vert(s * half, h, s > 0 ? -d : 0, c),
    ]
    b.quad(v[0], v[1], v[2], v[3])
  }
  if (o.art) {
    const [s, name] = o.art
    const from = b.pos.length
    fresco(b, far, FRESCOES[name], d, h)
    b.rework(from, (v) =>
      s < 0 ? v.set(-half - v.z, v.y, v.x - d) : v.set(half + v.z, v.y, -v.x),
    )
    b.kind = o.kind ?? MAT.stucco
  }
  const from = b.pos.length
  panel(b, o.wall, -half, 0, half, h, 0, 0.86)
  b.rework(from, (v) => v.set(-v.x, v.y, -d))
  b.kind = MAT.concrete
  const roof = b.pos.length
  panel(b, '#b9b2a8', -half, -d, half, 0, h)
  b.rework(roof, (v) => v.set(v.x, v.z, -v.y - d))
  // The parapet, in the shape of the street's better days.
  b.kind = o.kind ?? MAT.stucco
  const crown = crownOf(o.top, w + 0.3, h)
  plate(
    b,
    o.wall,
    [[-half - 0.15, h - 0.4], [half + 0.15, h - 0.4], ...[...crown].reverse()],
    -0.42,
    0.08,
    trim,
  )
  b.kind = MAT.plain
  for (const s of [-1, 1])
    b.box(o.wall, s * (half - 0.1), h + 0.25, -d / 2, 0.36, 0.7, d)
  b.box(trim, 0, h - 0.5, 0.16, w + 0.5, 0.26, 0.5)
  if (!far) {
    b.box(trim, 0, h - 0.78, 0.1, w + 0.3, 0.2, 0.28)
    for (let i = 0; i < w / 0.7; i++)
      b.box(trim, -half + 0.35 + i * 0.7, h - 0.98, 0.1, 0.24, 0.26, 0.24)
  }
  // A line of neon follows its edge.
  b.glow = 0.85
  pipe(
    b,
    o.neon[1],
    crown.map(([x, y]): P3 => [x * 0.985, y - 0.14, 0.2]),
    0.055,
    far ? 3 : 7,
  )
  b.glow = 0
  // The window: a lit room with things in it.
  b.kind = MAT.room
  b.glow = 0.34
  panel(
    b,
    some(['#ffd9a8', '#bfe3e6', '#ffc9d6', '#fbe6a8'], seed),
    s0,
    0.62,
    s1,
    3.45,
    -1.7,
  )
  b.glow = 0.9
  b.box('#fff2cf', (s0 + s1) / 2, 3.4, -0.7, s1 - s0 - 0.4, 0.05, 0.2)
  b.glow = 0
  b.kind = MAT.tile
  b.box(o.tile, (s0 + s1) / 2, 0.31, 0.05, s1 - s0 + 0.3, 0.62, 0.16)
  b.kind = MAT.chrome
  if (!far) {
    const many = Math.max(2, Math.round((s1 - s0) / 2.4))
    for (let i = 0; i <= many; i++)
      b.box(
        '#eaf0f6',
        s0 + ((s1 - s0) * i) / many,
        2.03,
        0.02,
        0.09,
        2.84,
        0.12,
      )
    for (const y of [0.62, 3.45])
      b.box('#eaf0f6', (s0 + s1) / 2, y, 0.04, s1 - s0 + 0.2, 0.1, 0.16)
  }
  b.kind = MAT.plain
  const gap = o.goods === 'clothes' ? 1.25 : 0.92
  const count = Math.floor((s1 - s0 - 0.3) / gap)
  for (let i = 0; i < count; i++) {
    const x = (s0 + s1) / 2 + (i - (count - 1) / 2) * gap
    if (far) b.box(some(CLOTHES, i * 5 + 3), x, 1.4, -0.9, 0.5, 1.5, 0.3)
    else {
      const kind = (i + seed * 3) % 9
      clone(
        b,
        `${o.goods} ${kind}`,
        1.5,
        (bag) => ware(bag, o.goods, kind, 0, 0, 0),
        { x, y: 0.64, z: -0.8 - (i % 2) * 0.35 },
        [9, 26, 80, 200],
      )
    }
  }
  // The door.
  b.kind = MAT.gloss
  b.box(trim, door, 1.5, -0.86, 1.42, 2.9, 0.1)
  b.kind = MAT.glass
  b.phase = 0.05
  b.box('#ffd68c', door, 1.72, -0.8, 0.96, 1.9, 0.08)
  b.phase = 0
  if (!far) {
    b.kind = MAT.chrome
    b.box('#eaf0f6', door + 0.52, 1.3, -0.74, 0.06, 0.6, 0.1)
    b.box('#eaf0f6', door, 0.3, -0.78, 1.1, 0.34, 0.04)
  }
  b.kind = MAT.plain
  // Upstairs.
  if (!far)
    for (const [i, [x, y]] of panes.entries())
      window(b, x, y, 1.4, 1.9, trim, seed * 9 + i)
  else {
    b.kind = MAT.glass
    for (const [i, [x, y]] of panes.entries()) {
      b.phase = hash(i * 3.3 + seed)
      panel(b, '#ffcf80', x - 0.75, y - 1, x + 0.75, y + 1, 0.03)
    }
    b.phase = 0
    b.kind = MAT.plain
  }
  if (o.awning) awning(b, far, s0 - 0.3, s1 + 0.3, 4, 1.8, o.awning)
  name(b, far, o)
  if (!far) back(b, o, d, seed)
}

/** The name in neon on a board with round ends. */
function name(b: Bag, far: boolean, o: Front) {
  const wide = o.w - 0.9
  const high = Math.min(1.05, (wide - 1.4) / widthOf(o.name))
  const long = Math.min(wide, widthOf(o.name) * high + 1.8) / 2
  const y = BAND + 0.05
  const r = high * 0.86
  const shape: [number, number][] = [
    ...arc(r, -0.25, 0.25, 10).map(([x, q]): [number, number] => [
      x + long - r,
      q + y,
    ]),
    ...arc(r, 0.25, 0.75, 10).map(([x, q]): [number, number] => [
      x - long + r,
      q + y,
    ]),
  ]
  b.kind = MAT.gloss
  plate(b, '#231c46', shape, 0.06, 0.34, o.trim)
  b.kind = MAT.plain
  b.glow = 0.9
  if (!far)
    pipe(
      b,
      o.neon[1],
      [...shape, shape[0]].map(([x, q]): P3 => [
        x * 0.985,
        y + (q - y) * 0.9,
        0.4,
      ]),
      0.035,
      6,
    )
  const from = b.pos.length
  letterTube(b, o.name, o.neon[0], high, 0.06, far ? 3 : 7, 0.46)
  b.rework(from, (v) => v.set(v.x, v.y + y, v.z))
  b.glow = 0
}

/** Things on its roof, and a door to the yard. */
function back(b: Bag, o: Front, d: number, seed: number) {
  const { w, h } = o
  b.kind = MAT.steel
  b.box('#cfd6dc', w * 0.2, h + 0.75, -d * 0.62, 1.9, 1.3, 1.5)
  for (let i = 0; i < 6; i++)
    b.box(
      '#8d99a5',
      w * 0.2 - 0.7 + i * 0.28,
      h + 0.8,
      -d * 0.62 + 0.77,
      0.1,
      0.9,
      0.04,
    )
  b.tube(
    '#b9c1c9',
    -w * 0.25,
    h,
    -d * 0.6,
    0.3,
    -w * 0.25,
    h + 1.7,
    -d * 0.6,
    0.3,
    12,
  )
  b.cone('#b9c1c9', -w * 0.25, h + 1.8, -d * 0.6, 0.55, 0.4, 14)
  b.kind = MAT.gloss
  b.box(o.trim, w * 0.24, 1.3, -d - 0.03, 1.2, 2.6, 0.12)
  b.kind = MAT.plain
  const n = Math.max(2, Math.floor(w / 3.4))
  b.kind = MAT.glass
  for (let y = 4.6; y < h - 1; y += 3)
    for (let i = 0; i < n; i++) {
      b.phase = hash(seed + i * 5 + y)
      b.box(
        '#ffd08a',
        -w / 2 + ((i + 0.5) * w) / n,
        y,
        -d - 0.04,
        1.3,
        1.5,
        0.1,
      )
    }
  b.phase = 0
  b.kind = MAT.plain
}
