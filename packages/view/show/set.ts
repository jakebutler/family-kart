import * as T from 'three'
import { type Bag, hash, ink, KIND } from '../gp/mesh'
import { ball, hang, lathe, pipe } from '../gp/shapes'
import type { Plot } from '../gp/scenery'
import type { Signs } from '../gp/signs'
import { letter } from './letters'
import {
  book,
  CRANBERRY,
  CREAM,
  MARIGOLD,
  OAK,
  type Paper,
  parcel,
} from './wrap'

/**
 * Christmas morning as a toy kart sees it: the floor under the tree, the rug on
 * which four turntables stand, the name of the game on a pile of books, and far
 * behind it the fire and the window. +z is toward the sofa.
 */

type P3 = readonly [number, number, number]

/** Where the four turntables stand, and the height of their tops. */
export const STANDS = [-6.15, -2.05, 2.05, 6.15].map((x) => ({ x, z: 4.6 }))
export const STAND_Y = 0.52
export const STAND_R = 1.86

/** Where Jojo lies. */
export const NEST = { x: 7.7, y: 1.25, z: -2.6 }

const FONT = "'Grandstander', 'Trebuchet MS', sans-serif"

const PAPERS: readonly Paper[] = [
  { color: '#c9243a', other: '#fff0d6', ribbon: '#ffcf4a', print: 'stripes' },
  { color: '#1c6b57', other: '#ffcf4a', ribbon: '#fff0d6', print: 'stars' },
  { color: '#ffb21e', other: '#c9243a', ribbon: '#c9243a', print: 'dots' },
  { color: '#2f62b8', other: '#fff0d6', ribbon: '#ff8a78', print: 'dots' },
  { color: '#fff0d6', other: '#c9243a', ribbon: '#1c6b57', print: 'checks' },
  { color: '#7b3f8f', other: '#ffb9d2', ribbon: '#ffcf4a', print: 'stripes' },
  { color: '#ff8a78', other: '#fff0d6', ribbon: '#2f62b8', print: 'stars' },
]

/** Boards of a polished floor, each in a tone of its own. */
function floor(b: Bag, hx: number, z0: number, z1: number) {
  b.kind = KIND.room
  const wide = 2.6
  const n = Math.ceil((z1 - z0) / wide)
  const sheet = (
    x0: number,
    x1: number,
    y: number,
    front: number,
    back: number,
    c: T.Color,
  ) => {
    const v = [
      b.vert(x0, y, front, c),
      b.vert(x1, y, front, c),
      b.vert(x0, y, back, c),
      b.vert(x1, y, back, c),
    ]
    b.quad(v[0], v[1], v[2], v[3])
  }
  for (let j = 0; j < n; j++) {
    const z = z0 + j * wide
    let x = -hx - hash(j * 7) * 9
    for (let i = 0; x < hx; i++) {
      const long = 9 + hash(j * 31 + i) * 8
      const c = ink('#9c5f30').clone()
      c.lerp(ink('#c88a4c'), hash(j * 13 + i * 5))
      sheet(x + 0.03, x + long - 0.03, 0, z + wide - 0.03, z + 0.03, c)
      x += long
    }
  }
  // What shows in the gaps.
  sheet(-hx * 1.4, hx * 1.4, -0.03, z1, z0, ink('#3a2214'))
  b.kind = KIND.plain
}

/** A snowflake, knitted. */
const FLAKE = [
  '.....#.....',
  '...#.#.#...',
  '....###....',
  '.#...#...#.',
  '..#.###.#..',
  '#####.#####',
  '..#.###.#..',
  '.#...#...#.',
  '....###....',
  '...#.#.#...',
  '.....#.....',
]

/** A knitted rug, stitch by stitch. */
function rug(b: Bag, hx: number, hz: number, zc: number, cell: number) {
  const nx = Math.round((2 * hx) / 0.25)
  const nz = Math.round((2 * hz) / 0.25)
  const skip = Math.round(cell / 0.25)
  const hue = {
    r: ink('#b81f35').clone(),
    c: ink('#ffeccb').clone(),
    g: ink('#0f4a3e').clone(),
    y: ink('#f0a321').clone(),
    d: ink('#961629').clone(),
  }
  const pick = (i: number, j: number): keyof typeof hue => {
    const d = Math.min(i, j, nx - 1 - i, nz - 1 - j)
    const along = Math.min(i, nx - 1 - i) === d ? j : i
    if (d < 1) return 'r'
    if (d < 2) return 'c'
    if (d < 3) return 'g'
    if (d < 7) {
      // Little trees.
      const k = Math.abs((along % 8) - 4)
      return k <= d - 3 && k < 4 ? 'c' : 'g'
    }
    if (d < 8) return 'g'
    if (d < 9) return 'y'
    const u = (i - 9 + 400) % 16
    const v = (j - 10 + 400) % 14
    if (FLAKE[v]?.[u] === '#') return 'c'
    if (u === 13 && v === 12) return 'y'
    return (i + j) % 2 ? 'r' : 'd'
  }
  b.kind = KIND.carpet
  b.box('#7c1525', 0, 0.06, zc, 2 * hx + 0.1, 0.14, 2 * hz + 0.1)
  for (let j = 0; j < nz; j += skip)
    for (let i = 0; i < nx; i += skip) {
      const c = hue[pick(i, j)]
      const x = -hx + i * 0.25
      const z = zc - hz + j * 0.25
      const v = [
        b.vert(x, 0.15, z + cell, c),
        b.vert(x + cell, 0.15, z + cell, c),
        b.vert(x, 0.15, z, c),
        b.vert(x + cell, 0.15, z, c),
      ]
      b.quad(v[0], v[1], v[2], v[3])
    }
  // Tassels at both ends.
  b.kind = KIND.fabric
  for (const s of [-1, 1])
    for (let j = 0; j < nz; j += 2) {
      const z = zc - hz + (j + 1) * 0.25
      const end = z + (hash(j) - 0.5) * 0.3
      b.tube(CREAM, s * hx, 0.09, z, 0.07, s * (hx + 0.75), 0.05, end, 0.1, 5)
    }
  b.kind = KIND.plain
}

/** A turntable: a wooden disc in a lacquered ring with little lamps. */
function stand(b: Bag, x: number, z: number, color: string) {
  b.place(x, 0.15, z)
  b.kind = KIND.gloss
  lathe(
    b,
    color,
    0,
    0,
    0,
    [
      [STAND_R + 0.12, 0],
      [STAND_R + 0.12, 0.2],
      [STAND_R, 0.27],
    ],
    40,
  )
  b.kind = KIND.wood
  lathe(
    b,
    (ring) => (ring === 1 ? CREAM : '#e2b57c'),
    0,
    0,
    0,
    [
      [STAND_R, 0.27],
      [STAND_R - 0.04, STAND_Y - 0.15],
      [STAND_R - 0.24, STAND_Y - 0.149],
      [0, STAND_Y - 0.149],
    ],
    40,
  )
  b.kind = KIND.bulb
  b.glow = 0.55
  const r = STAND_R + 0.13
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2
    b.phase = (i % 2) * 0.25
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    ball(b, '#ffe1a0', x, 0.12, z, 0.06, 0.06, 8, 6)
  }
  b.glow = b.phase = 0
  b.kind = KIND.plain
  b.home()
}

/** A row of thick painted letters with bulbs along their edges. */
function words(
  b: Bag,
  text: string,
  em: number,
  x: number,
  y: number,
  z: number,
  face: string,
  side: string,
) {
  const at = new T.Vector3()
  let pen = x
  for (const [i, sign] of [...text].entries()) {
    const { wide, shapes } = letter(sign)
    const wild = (n: number, by: number) => (hash(i * n + em) - 0.5) * by
    const m = new T.Matrix4()
      .compose(
        at.set(pen + (wide * em) / 2, y, z + wild(7, 0.5)),
        new T.Quaternion().setFromEuler(
          new T.Euler(0, wild(3, 0.24), wild(5, 0.07)),
        ),
        new T.Vector3(em, em, em),
      )
      .multiply(new T.Matrix4().makeTranslation(-wide / 2, 0.022, 0))
    b.kind = KIND.gloss
    b.geo(
      new T.ExtrudeGeometry(shapes, {
        depth: 0.2,
        bevelThickness: 0.022,
        bevelSize: 0.022,
        bevelSegments: 4,
        curveSegments: 5,
      }),
      side,
      m,
    )
    b.geo(
      new T.ExtrudeGeometry(shapes, {
        depth: 0.018,
        bevelThickness: 0.012,
        bevelSize: 0.004,
        bevelOffset: -0.014,
        bevelSegments: 3,
        curveSegments: 5,
      }),
      face,
      m.clone().multiply(new T.Matrix4().makeTranslation(0, 0, 0.222)),
    )
    b.kind = KIND.bulb
    b.glow = 0.75
    for (const s of shapes)
      for (const line of [s, ...s.holes]) {
        const many = Math.round(line.getLength() / 0.082)
        const pts = line.getSpacedPoints(many)
        const inner = line !== s
        const off = T.ShapeUtils.isClockWise(pts) !== inner ? 0.05 : -0.05
        for (let k = 0; k < many; k++) {
          const p = pts[k]
          const way = pts[(k + 1) % many].clone()
          way.sub(pts[(k + many - 1) % many]).normalize()
          at.set(p.x + way.y * off, p.y - way.x * off, 0.256).applyMatrix4(m)
          b.phase = (k % 3) / 7
          const r = 0.012 * em
          ball(b, '#ffdc9a', at.x, at.y, at.z, r, r, 8, 6)
        }
      }
    b.glow = b.phase = 0
    pen += (wide + 0.018) * em
  }
  b.kind = KIND.plain
}

/** A wooden ruler that lies along x, with marks on its front. */
function ruler(b: Bag, x0: number, x1: number, y: number, z: number) {
  const w = x1 - x0
  b.kind = KIND.wood
  b.box('#e8bd74', (x0 + x1) / 2, y + 0.13, z, w, 0.26, 2.1)
  b.kind = KIND.plain
  for (let i = 0; i * 0.25 < w - 0.3; i++) {
    const tall = i % 8 === 0 ? 0.2 : i % 4 === 0 ? 0.15 : 0.09
    const x = x0 + 0.2 + i * 0.25
    b.box('#4a2a18', x, y + 0.26 - tall / 2, z + 1.055, 0.03, tall, 0.01)
  }
}

/** A branch of the great tree with its needles. */
function branch(
  b: Bag,
  path: readonly P3[],
  thick: number,
  long: number,
  seed: number,
) {
  b.kind = KIND.bark
  pipe(b, '#6b4630', path, (u) => thick * (1 - u * 0.75), 7)
  b.kind = KIND.foliage
  const line = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
  const n = Math.round(line.getLength() / 0.085)
  const [at, way, u, v, o, tip] = Array.from(
    { length: 6 },
    () => new T.Vector3(),
  )
  const dark = ink('#0d4634').clone()
  const pale = ink('#4fae74').clone()
  const foot = (by: T.Vector3, w: number) =>
    b.vert(at.x + by.x * w, at.y + by.y * w, at.z + by.z * w, dark)
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n
    line.getPointAt(s, at)
    line.getTangentAt(s, way)
    u.set(0, 1, 0).cross(way).normalize()
    v.crossVectors(way, u)
    for (let k = 0; k < 7; k++) {
      const a = ((k + hash(seed + i * 7 + k * 3)) / 7) * Math.PI * 2
      const l = long * (0.75 + 0.5 * hash(seed + i * 5 + k)) * (1 - s * 0.35)
      // Needles point outward and on, and hang a little.
      o.set(0, 0, 0)
        .addScaledVector(u, Math.cos(a) * 0.8)
        .addScaledVector(v, Math.sin(a) * 0.8)
        .addScaledVector(way, 0.6)
      tip.copy(at).addScaledVector(o, l)
      tip.y -= 0.06 * l
      const [p, q, r] = [foot(u, 0.036), foot(u, -0.036), foot(v, 0.036)]
      const t = b.vert(tip.x, tip.y, tip.z, pale)
      b.sheet(p, q, t)
      b.sheet(q, r, t)
    }
  }
  b.kind = KIND.plain
}

function bauble(b: Bag, x: number, y: number, z: number, r: number, c: string) {
  b.kind = KIND.plain
  b.tube('#d8c8a0', x, y + r * 1.1, z, 0.02, x, y + r * 1.1 + 0.8, z, 0.02, 4)
  b.kind = KIND.chrome
  const top = y + r * 0.92
  b.tube('#e0b84a', x, top, z, r * 0.24, x, y + r * 1.18, z, r * 0.2, 12)
  ball(b, c, x, y, z, r, r, 32, 20)
  b.kind = KIND.plain
}

const BULBS = ['#ffd27a', '#ff6a5a', '#7dffb0', '#7ac8ff', '#ffb0e0']

/** Little lamps on a wire. */
function fairy(b: Bag, from: P3, to: P3, sag: number, size = 0.13, gap = 0.9) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const path = hang(from, to, sag, Math.max(3, Math.round(long / gap)))
  b.kind = KIND.rubber
  pipe(b, '#12362c', path, 0.03, 5)
  path.slice(1, -1).forEach(([x, y, z], i) => {
    b.kind = KIND.plain
    b.tube('#12362c', x, y, z, 0.05, x, y - 0.12, z, 0.055, 7)
    b.kind = KIND.bulb
    b.glow = 0.95
    b.phase = hash(i * 3 + from[0]) * 0.5
    const c = BULBS[i % BULBS.length]
    ball(b, c, x, y - 0.12 - size, z, size, size * 1.35, 12, 8)
    b.glow = b.phase = 0
  })
  b.kind = KIND.plain
}

function hearth(b: Bag, x: number, z: number) {
  const [w, h] = [24, 15.5]
  const [ow, oh] = [13, 9.4]
  b.kind = KIND.brick
  for (const s of [-1, 1])
    b.box('#8f4a3a', x + (s * (w + ow)) / 4, h / 2, z, (w - ow) / 2, h, 3)
  b.box('#8f4a3a', x, (h + oh) / 2, z, ow, h - oh, 3)
  b.box('#3a1f1a', x, oh / 2, z - 2.6, ow + 1, oh, 0.4)
  b.kind = KIND.concrete
  b.box('#6d6460', x, 0.35, z + 2.4, w + 2, 0.7, 5)
  b.kind = KIND.wood
  b.box('#f2e3c8', x, h + 0.5, z + 0.6, w + 3, 1, 5)
  b.box('#e3cfa8', x, h - 0.3, z + 0.3, w + 2, 0.7, 4)
  // Logs and flames.
  b.kind = KIND.bark
  for (const [dx, y, r] of [
    [-2, 1.2, 0.8],
    [1.8, 1.1, 0.75],
    [0, 2.3, 0.7],
  ]) {
    const [x0, x1] = [x + dx - 3, x + dx + 3]
    b.tube('#4a2c1c', x0, y, z - 0.4, r, x1, y + 0.3, z - 0.8, r * 0.9, 9)
  }
  b.kind = KIND.bulb
  b.glow = 1
  b.sway = 0.5
  for (let i = 0; i < 16; i++) {
    const u = (i + 0.5) / 16 - 0.5
    const tall = (4.8 - 18 * u * u) * (0.6 + 0.6 * hash(i * 3))
    const c = ['#ff5a18', '#ff8a1e', '#ffc04a'][i % 3]
    b.phase = hash(i) * 0.5
    b.cone(c, x + u * 8.4, 1.6, z - 0.2 + hash(i * 9), 0.9, tall, 7, i, 1.3)
  }
  b.glow = b.phase = b.sway = 0
  // Four stockings.
  b.kind = KIND.fabric
  for (const [i, c] of ['#ff5940', '#3e9aff', '#ffc427', '#20dda4'].entries()) {
    const sx = x - 7.5 + i * 5
    const sz = z + 2.7
    b.tube(c, sx, h - 0.6, sz, 0.8, sx, h - 4, sz, 0.75, 10)
    b.tube(c, sx, h - 3.9, sz, 0.78, sx + 1.4, h - 4.7, sz, 0.66, 10)
    b.lump(c, sx + 1.5, h - 4.7, sz, 0.7, 0.66, 0.68, i, 1)
    b.tube(CREAM, sx, h - 0.2, sz, 0.98, sx, h - 1.3, sz, 0.98, 10)
  }
  b.kind = KIND.plain
}

function pane(b: Bag, x: number, y: number, z: number, w: number, h: number) {
  b.kind = KIND.wood
  const f = '#efe2cc'
  b.box(f, x, y + h + 0.5, z + 0.4, w + 3, 1, 1.4)
  b.box(f, x, y - 0.5, z + 0.8, w + 3, 1, 2.6)
  for (const s of [-1, 0, 1])
    b.box(f, x + (s * w) / 2, y + h / 2, z + 0.3, s ? 1 : 0.6, h, 0.9)
  for (const k of [1, 2]) b.box(f, x, y + (h * k) / 3, z + 0.3, w, 0.45, 0.8)
  // The night, with a moon, and snow on every sill.
  b.kind = KIND.bulb
  b.glow = 0.18
  b.box('#27408c', x, y + h / 2, z - 0.1, w, h, 0.1)
  b.glow = 0.7
  ball(b, '#fff6dc', x + w * 0.24, y + h * 0.78, z - 0.4, 1.5, 1.5, 24, 16)
  b.glow = 0.5
  for (let i = 0; i < 60; i++) {
    const fx = x + (hash(i) - 0.5) * w
    const r = 0.06 + hash(i * 7) * 0.1
    ball(b, '#f4f8ff', fx, y + hash(i * 3 + 1) * h, z + 0.02, r, r, 6, 4)
  }
  b.glow = 0
  b.kind = KIND.snow
  for (const k of [0, 1, 2])
    for (const s of [-1, 1]) {
      const sy = y + (h * k) / 3 + 0.2
      b.lump('#f7fbff', x + (s * w) / 4, sy, z + 0.1, w * 0.22, 0.5, 0.4, k, 1)
    }
  // Curtains.
  b.kind = KIND.fabric
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const c = i % 2 ? '#a81c32' : '#8a1428'
      const x0 = x + s * (w / 2 + 0.6 + i * 0.7)
      const x1 = x + s * (w / 2 + 0.3 + i * 0.66)
      b.tube(c, x0, y - 4, z + 1.4, 0.62, x1, y + h + 1.6, z + 1.4, 0.4, 9)
    }
  b.kind = KIND.wood
  const rod = y + h + 1.7
  b.tube(OAK, x - w, rod, z + 1.4, 0.35, x + w, rod, z + 1.4, 0.35, 10)
  b.kind = KIND.plain
}

/** Paper, then x, y, z, width, height, depth, yaw and whether it has a bow. */
const PILE: readonly (readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  boolean,
])[] = [
  [0, -14.5, 0, -1.5, 4.6, 3.6, 4.4, 0.3, false],
  [1, -14.8, 3.6, -1.6, 3, 2.2, 3, -0.2, true],
  [2, -11.8, 0, 1.6, 2.6, 2, 2.6, -0.35, true],
  [3, -18.4, 0, 1.4, 3.6, 5, 3.6, 0.1, true],
  [4, -12.2, 0, -8, 5.4, 7.6, 4, 0.16, true],
  [5, 15.4, 0, 0.6, 3.4, 2.8, 3.4, -0.3, true],
  [6, 17.6, 0, -4.4, 5, 6.4, 4.4, 0.2, true],
  [1, 13.4, 0, -9, 4.4, 3.4, 4, 0.1, true],
  [2, 12.9, 0, 4.4, 2, 1.5, 2, 0.4, true],
]

/** The great tree reaches over everything. The first ones are the thickest. */
const TWIGS: readonly (readonly P3[])[] = [
  [
    [-24, 15, -2],
    [-17, 13.6, -0.5],
    [-10, 12.2, 1],
    [-4, 11.2, 1.6],
  ],
  [
    [-22, 17, -4],
    [-13, 14.6, -3],
    [-4, 12.8, -2.4],
    [5, 12.2, -1.6],
  ],
  [
    [24, 16, -2],
    [17, 14.2, -0.4],
    [10.5, 12.6, 0.8],
    [5.5, 11.8, 1.4],
  ],
  [
    [-15, 13.3, 0],
    [-13, 11.8, 2.2],
    [-11.6, 10.4, 3.4],
  ],
  [
    [-9, 12.1, 1],
    [-7.6, 11, 2.6],
    [-6.4, 10.2, 3.4],
  ],
  [
    [14, 13.6, 0],
    [12.6, 12, 2.2],
    [11.6, 10.8, 3.2],
  ],
  [
    [-19, 14, -1],
    [-18, 12, 2],
    [-17, 10, 3.4],
  ],
  [
    [19, 14.8, -1],
    [18, 12.4, 2],
    [17, 10.6, 3],
  ],
]

export type SetOpts = {
  plot: Plot
  signs: Signs
  colors: readonly string[]
}

/** Draws it all, near and far. */
export function* drawSet({ plot, signs, colors }: SetOpts) {
  const { lamps } = plot
  const [near, far] = [plot.near[0], plot.far[0]]
  const both = (draw: (b: Bag) => void) => {
    for (const b of [near, far]) {
      draw(b)
      b.home()
    }
  }
  both((b) => floor(b, 52, -34, 40))
  both((b) => rug(b, 11.5, 5.5, 5, b === near ? 0.25 : 0.5))
  yield 'rug'
  STANDS.forEach(({ x, z }, i) => both((b) => stand(b, x, z, colors[i])))
  yield 'stands'

  // The pile of books, and on it the name of the game.
  const spine = (
    color: string,
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw: number,
  ) =>
    signs.add(
      text,
      {
        back: color,
        edge: color,
        ink: '#ffd98a',
        font: FONT,
        bare: true,
        slim: true,
      },
      x,
      y,
      z,
      yaw,
      w,
      h,
      false,
    )
  both((b) => {
    book(b, '#1c5a4c', -2.7, 0, -3, 15.4, 0.78, 6.4, 0.02)
    book(b, '#a51f34', -3, 0.78, -3.1, 13.6, 0.66, 5.8, -0.05)
    book(b, '#2c4a94', -2.8, 1.44, -3.1, 14.2, 0.7, 5.4, 0.015)
  })
  spine(
    '#1c5a4c',
    'HOW TO LOSE TO A SEVEN-YEAR-OLD',
    -2.7,
    0.39,
    0.42,
    9,
    0.62,
    0.02,
  )
  spine(
    '#a51f34',
    'THE CAT WHO SAT ON THE FINISH LINE',
    -3,
    1.11,
    0.04,
    8.6,
    0.54,
    -0.05,
  )
  spine(
    '#2c4a94',
    'ARE WE THERE YET?  VOLUME 12',
    -2.8,
    1.79,
    -0.17,
    8,
    0.56,
    0.015,
  )
  both((b) => {
    words(b, 'KART', 4.6, -7.9, 2.14, -3.6, MARIGOLD, CRANBERRY)
    ruler(b, -11.2, 5.4, 5.48, -3.1)
    words(b, 'FAMILY', 4.6, -10.3, 5.74, -3.6, CREAM, CRANBERRY)
  })
  yield 'name'

  // Jojo's cushion.
  both((b) => {
    b.kind = KIND.fabric
    b.place(NEST.x, 0, NEST.z, 0.3)
    b.lump('#e0a02a', 0, 0.75, 0, 4.7, 1.05, 4.4, 3, 3)
    b.lump('#c9243a', 0, 0.55, 0, 4.95, 0.35, 4.65, 3, 3)
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        b.cone('#ffcf4a', sx * 3.7, 0.2, sz * 3.4, 0.45, 1, 9)
    b.kind = KIND.plain
  })
  both((b) => {
    for (const [p, x, y, z, w, h, d, yaw, knot] of PILE)
      parcel(b, PAPERS[p], x, y, z, w, h, d, yaw, knot)
  })
  yield 'presents'

  for (const [i, path] of TWIGS.entries()) {
    both((b) => branch(b, path, i < 3 ? 0.34 : 0.17, 0.95, i * 100))
    yield 'tree'
  }
  both((b) => {
    bauble(b, -10.6, 9.3, 2.2, 0.72, '#d3263c')
    bauble(b, -5.4, 9.7, 2.8, 0.55, '#ffcf4a')
    bauble(b, 1.2, 11, -1.6, 0.62, '#2f86d8')
    bauble(b, -15.4, 8.6, 2.6, 0.9, '#20a884')
    bauble(b, 11.4, 9.5, 3, 0.66, '#ffcf4a')
    bauble(b, 16.4, 9.2, 2.6, 0.9, '#d3263c')
    fairy(b, [-20, 13.2, 1.6], [-9.4, 11.3, 2.2], 1.1)
    fairy(b, [-9.4, 11.3, 2.2], [0.6, 11.6, 0.4], 1)
    fairy(b, [0.6, 11.6, 0.4], [10.6, 12, 1.6], 1.2)
    fairy(b, [10.6, 12, 1.6], [21, 13.4, 1], 1.1)
    // One has slipped down onto the floor. It lies clear of the presents that
    // make the podium.
    fairy(b, [-11.4, 0.5, 10.2], [-6.4, 0.42, 12.7], 0.1, 0.15, 0.95)
    fairy(b, [-6.4, 0.42, 12.7], [9.4, 0.42, 12.7], 0.1, 0.15, 0.95)
    fairy(b, [9.4, 0.42, 12.7], [13.4, 0.45, 10.4], 0.1, 0.15, 0.95)
  })
  yield 'lights'

  // The room, far away and out of focus.
  both((b) => {
    b.kind = KIND.fabric
    for (let i = -14; i < 14; i++)
      b.box(i % 2 ? '#17564a' : '#134a40', i * 4 + 2, 24, -33.5, 4, 36, 0.4)
    b.kind = KIND.wood
    b.box('#efe2cc', 0, 6.2, -33, 112, 0.7, 1.2)
    b.box('#d9c6a4', 0, 3, -33.3, 112, 6, 0.6)
    b.box('#efe2cc', 0, 0.7, -33, 112, 1.4, 1)
    hearth(b, 13, -31)
    pane(b, -21, 10, -33.2, 13, 17)
    // The mantel wears a garland.
    for (let i = 0; i < 4; i++) {
      const x = 0.4 + i * 6.4
      fairy(b, [x, 16.2, -27.6], [x + 6.4, 16.2, -27.6], 1.5, 0.36, 1.3)
    }
  })
  yield 'room'

  // Warm light from the sofa's side, the fire, and what the bulbs shed.
  for (const [x, y, z, color, reach, power] of [
    [0, 7, 15, '#ffcf9a', 26, 0.9],
    [-13, 8, 3, '#ffc890', 12, 0.6],
    [12, 8, 3, '#ffb070', 13, 0.8],
    [13, 4, -25, '#ff8a3a', 34, 2.6],
    [-9, 7, 0, '#ffd9a0', 9, 0.5],
    [-3, 7, 0, '#ffd9a0', 9, 0.5],
    [3, 7, 0, '#ffd9a0', 9, 0.5],
    [-9, 0.8, 11, '#ffb070', 6, 0.7],
    [0, 0.8, 12.8, '#ffd27a', 6, 0.7],
    [8, 0.8, 12.6, '#ff9a80', 6, 0.7],
  ] as const)
    lamps.add(x, y, z, color, reach, power)
}
