import type { Block, Room } from '../../../../battle'
import { type Bag, hash, KIND } from '../../../gp/mesh'
import { bushFor, PLANTS } from '../../../gp/foliage'
import { person } from '../../../gp/people'
import type { Model } from '../../../gp/stamps'
import { ball, hang, lathe, pipe } from '../../../gp/shapes'
import { groundAt } from '../../stock'
import {
  card,
  lying,
  type P2,
  rect,
  ring,
  upright,
  type V3,
} from '../fort/card'

/** What stands in the park and stops a kart, each drawn from its block. */

export const RED = '#e23b33'
export const CREAM = '#fff4de'
export const TEAL = '#1c9c98'
export const GOLD = '#f7bf34'
export const PINK = '#f2709c'
export const SKY = '#3f8fdc'
const IRON = '#23504a'
const OAK = '#b9824c'

/** Points on a circle, closed. */
const circle = (r: number, y: number, n: number): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  })

/** The round floor of the bandstand, with a painted sun on its boards. */
export function bandfloor(b: Bag, far: boolean, blk: Block) {
  const { r, y1 } = blk
  const n = far ? 16 : 48
  b.kind = KIND.concrete
  lathe(
    b,
    '#ece2cc',
    0,
    0,
    0,
    [
      [r, -0.2],
      [r, y1 - 0.12],
      [r - 0.02, y1 - 0.02],
      [r - 0.3, y1],
    ],
    n,
  )
  b.kind = KIND.wood
  lathe(
    b,
    (i, k) =>
      i === 0
        ? '#c78f58'
        : i === 1
          ? k % 4 < 2
            ? GOLD
            : '#d9a066'
          : i === 2
            ? RED
            : GOLD,
    0,
    0,
    0,
    [
      [r - 0.3, y1],
      [r * 0.72, y1 + 0.001],
      [r * 0.36, y1 + 0.002],
      [r * 0.3, y1 + 0.003],
      [0, y1 + 0.004],
    ],
    n,
  )
  if (far) return
  // Petunias hang over the stone.
  b.kind = KIND.gloss
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    ball(
      b,
      i % 2 ? GOLD : RED,
      Math.cos(a) * (r + 0.01),
      y1 * 0.52,
      Math.sin(a) * (r + 0.01),
      0.09,
    )
  }
}

/** A pillar of cast iron, painted, with a flower basket. */
export function pillar(b: Bag, far: boolean, blk: Block) {
  const { r, y0, y1 } = blk
  const h = y1
  b.kind = KIND.gloss
  lathe(
    b,
    (i) => (i < 3 ? TEAL : i < 7 ? CREAM : TEAL),
    0,
    0,
    0,
    [
      [r, y0 - 0.1],
      [r, y0 + 0.5],
      [r * 0.7, y0 + 0.62],
      [r * 0.62, y0 + 0.8],
      [r * 0.52, h * 0.4],
      [r * 0.52, h * 0.62],
      [r * 0.5, h - 0.7],
      [r * 0.72, h - 0.55],
      [r * 0.62, h - 0.4],
      [r, h],
    ],
    far ? 8 : 20,
  )
  if (far) return
  b.kind = KIND.gloss
  for (const y of [y0 + 1.15, h - 1.1]) {
    const line = circle(r * 0.6, y, 16)
    pipe(b, GOLD, line, 0.05, 6)
  }
  // Scrolls that carry the roof.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const curl = Array.from({ length: 14 }, (_, k): V3 => {
      const t = k / 13
      const q = t * 4.4
      const w = 0.75 * (1 - t * 0.75)
      return [
        c * (r * 0.5 + 0.55 - Math.cos(q) * w * 0.7),
        h - 0.5 - Math.sin(q) * w * 0.55 + 0.2,
        s * (r * 0.5 + 0.55 - Math.cos(q) * w * 0.7),
      ]
    })
    pipe(b, TEAL, curl, 0.045, 6)
  }
}

/** A striped roof like a crown, with bulbs along its rim. */
export function bandroof(b: Bag, far: boolean, blk: Block) {
  const { r, y0 } = blk
  const n = 24
  b.kind = KIND.gloss
  const wide = r + 0.7
  const shape: P2[] = [
    [wide, y0],
    [wide * 0.92, y0 + 0.5],
    [wide * 0.76, y0 + 0.92],
    [wide * 0.52, y0 + 1.28],
    [wide * 0.3, y0 + 1.66],
    [wide * 0.17, y0 + 2.05],
    [wide * 0.13, y0 + 2.25],
  ]
  lathe(b, (_, k) => (k % 2 ? RED : CREAM), 0, 0, 0, shape, n)
  // A lantern stands on top of it.
  b.kind = KIND.gloss
  lathe(
    b,
    (i) => (i % 2 ? CREAM : TEAL),
    0,
    y0 + 2.2,
    0,
    [
      [wide * 0.17, 0],
      [wide * 0.17, 0.16],
      [wide * 0.12, 0.24],
      [wide * 0.12, 0.8],
      [wide * 0.2, 0.88],
      [wide * 0.06, 1.3],
      [0.08, 1.5],
    ],
    16,
  )
  ball(b, GOLD, 0, y0 + 3.75, 0, 0.16)
  // From below: boards, beams and a ring of light.
  b.kind = KIND.wood
  lathe(
    b,
    '#e8cf9f',
    0,
    0,
    0,
    [
      [0, y0 + 0.5],
      [wide * 0.95, y0 + 0.02],
    ],
    n,
  )
  b.kind = KIND.gloss
  lathe(
    b,
    TEAL,
    0,
    0,
    0,
    [
      [wide - 0.12, y0 - 0.38],
      [wide + 0.1, y0 - 0.36],
      [wide + 0.12, y0 + 0.02],
      [wide - 0.12, y0 + 0.04],
    ],
    n * 2,
  )
  if (far) return
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    b.kind = KIND.wood
    b.tube(
      OAK,
      0,
      y0 + 0.42,
      0,
      0.1,
      Math.cos(a) * wide * 0.92,
      y0 - 0.02,
      Math.sin(a) * wide * 0.92,
      0.1,
      6,
    )
  }
  // Swags of cloth and small bulbs.
  const rim = 16
  for (let i = 0; i < rim; i++) {
    const at = (k: number): V3 => {
      const a = (k / rim) * Math.PI * 2
      return [
        Math.cos(a) * (wide + 0.12),
        y0 - 0.32,
        Math.sin(a) * (wide + 0.12),
      ]
    }
    const [p, q] = [at(i), at(i + 1)]
    b.kind = KIND.fabric
    const line = hang(p, q, 0.55, 8)
    const c = i % 2 ? RED : GOLD
    for (let k = 0; k + 1 < line.length; k++) {
      const [s, t] = [line[k], line[k + 1]]
      const l = Math.hypot(t[0] - s[0], t[2] - s[2])
      card(
        b,
        c,
        {
          o: [s[0], y0 - 0.34, s[2]],
          u: [(t[0] - s[0]) / l, 0, (t[2] - s[2]) / l],
          v: [0, 1, 0],
        },
        [
          [0, s[1] - y0 + 0.24],
          [l, t[1] - y0 + 0.24],
          [l, 0.06],
          [0, 0.06],
        ],
        { thick: 0.03, folded: true },
      )
    }
    b.kind = KIND.gloss
    ball(b, CREAM, p[0], p[1] - 0.05, p[2], 0.15)
  }
  b.kind = KIND.plain
  b.glow = 0.5
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2
    ball(
      b,
      '#ffe9a8',
      Math.cos(a) * (wide + 0.16),
      y0 - 0.06,
      Math.sin(a) * (wide + 0.16),
      0.085,
      undefined,
      8,
      5,
    )
  }
  b.glow = 0
}

/** Three bowls of stone and what falls from one into the next. */
export function fountain(b: Bag, far: boolean, blk: Block) {
  const { r, y1 } = blk
  const n = far ? 14 : 44
  const h = Math.max(y1, 0.7)
  b.kind = KIND.concrete
  const stone = '#e7dcc6'
  lathe(
    b,
    stone,
    0,
    0,
    0,
    [
      [r, -0.2],
      [r, 0.16],
      [r - 0.12, 0.24],
      [r - 0.14, h - 0.24],
      [r + 0.02, h - 0.14],
      [r + 0.02, h],
      [r - 0.4, h],
      [r - 0.44, h * 0.55],
      [0, h * 0.5],
    ],
    n,
  )
  // Water that lies still, with a pale rim.
  b.kind = KIND.wet
  lathe(
    b,
    (i) => (i ? '#3fa3c4' : '#a9e2ea'),
    0,
    0,
    0,
    [
      [r - 0.4, h - 0.16],
      [r - 0.7, h - 0.155],
      [0, h - 0.15],
    ],
    n,
  )
  if (far) return
  b.kind = KIND.tile
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    b.kind = KIND.gloss
    ball(
      b,
      [TEAL, GOLD, RED, SKY][i % 4],
      c * (r - 0.08),
      h * 0.46,
      s * (r - 0.08),
      0.13,
      0.13,
    )
  }
}

/** A low bed with stones round it, full to the brim. */
export function bed(b: Bag, far: boolean, blk: Block, seed: number) {
  const { hx, hz, r, y1 } = blk
  const kerb = Math.min(0.32, hx * 0.3)
  b.kind = KIND.concrete
  if (r)
    lathe(
      b,
      '#efe6d2',
      0,
      0,
      0,
      [
        [r, -0.2],
        [r, y1 - 0.08],
        [r - 0.08, y1],
        [r - kerb, y1],
        [r - kerb, y1 - 0.14],
        [0, y1 - 0.1],
      ],
      far ? 12 : 32,
    )
  else {
    b.box('#efe6d2', 0, y1 / 2 - 0.1, 0, 2 * hx, y1 + 0.2, 2 * hz)
  }
  b.kind = KIND.dirt
  if (r)
    lathe(
      b,
      '#5a3f2a',
      0,
      0,
      0,
      [
        [r - kerb, y1 + 0.02],
        [0, y1 + 0.1],
      ],
      20,
    )
  else b.box('#5a3f2a', 0, y1 - 0.02, 0, 2 * (hx - kerb), 0.1, 2 * (hz - kerb))
  const [w, l] = [2 * (hx - kerb), 2 * (hz - kerb)]
  const tones = [
    [RED, GOLD],
    [PINK, CREAM],
    ['#8a55d0', '#f7d24a'],
    [GOLD, RED],
    ['#ffffff', PINK],
  ]
  // Rows with a little disorder, so that no soil shows between the plants.
  const [cols, rows] = [w, l].map((v) => Math.max(1, Math.round(v / 0.52)))
  for (let i = 0; i < cols * rows; i++) {
    const off = (k: number) => 0.5 + 0.7 * (hash(seed * k + i * k) - 0.5)
    const x = (((i % cols) + off(3)) / cols - 0.5) * w
    const z = ((Math.floor(i / cols) + off(7)) / rows - 0.5) * l
    if (r && Math.hypot(x, z) > r - kerb - 0.2) continue
    // Colours lie in bands, as gardeners plant them.
    const away = r ? Math.hypot(x, z) / r : Math.abs(hx > hz ? x / hx : z / hz)
    const band = Math.floor(away * 3)
    const [petal, eye] = tones[(band + seed) % tones.length]
    const tall = r ? 1.35 - 0.5 * away : 1.05
    b.stamp(PLANTS.flowers, {
      x,
      y: y1,
      z,
      turn: hash(i * 3 + seed) * 6,
      size: [0.68, tall * (0.85 + 0.3 * hash(i)), 0.68],
      hues: ['#2c6a34', '#5fae48', eye, petal],
    })
  }
}

/** A hedge that somebody clips every morning, with a ball at each end. */
export function hedge(b: Bag, far: boolean, blk: Block, seed: number) {
  const [w, h, l] = [2 * blk.hx, blk.y1, 2 * blk.hz]
  b.kind = KIND.hedge
  b.bevel = far ? 0 : 0.28
  b.box('#2f7434', 0, h / 2 - 0.1, 0, w - 0.2, h + 0.1, l - 0.2)
  b.bevel = undefined
  const long = w >= l
  const [run, deep] = [Math.max(w, l), Math.min(w, l)]
  const hues = ['#235f2c', '#6fb848']
  // Two rows of clipped hedge, whose small leaves stand out on every side.
  const n = Math.max(1, Math.round(run / 1.42))
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const [u, v] = [((i + 0.5) / n - 0.5) * (run - 0.06), s * deep * 0.235]
      b.stamp(PLANTS.hedge, {
        x: long ? u : v,
        z: long ? v : u,
        turn:
          (long ? Math.PI / 2 : 0) + (hash(i + s + seed) > 0.5 ? Math.PI : 0),
        size: [(deep * 0.56) / 0.86, h / 1.02, (1.05 * run) / n / 1.4],
        hues: ['#2c6b30', '#6fb848', '#6b4a36', '#ffffff'],
      })
    }
  for (const s of [-1, 1]) {
    const end = s * (run / 2 - 0.2)
    b.stamp(PLANTS.hedge, {
      x: long ? end : 0,
      z: long ? 0 : end,
      turn: long ? 0 : Math.PI / 2,
      size: [0.5, h / 1.03, (deep - 0.06) / 1.42],
      hues: ['#2c6b30', '#6fb848', '#6b4a36', '#ffffff'],
    })
    const [x, z] = long
      ? [s * (w / 2 - l * 0.42), 0]
      : [0, s * (l / 2 - w * 0.42)]
    const r = deep * 0.42
    // A clipped ball: the model of a far larger one has leaves as small as these.
    b.stamp(bushFor(3), { x, y: h + r * 0.75, z, size: r, hues })
  }
}
/** Leaves of autumn, from the shade to the sun, and the bark. */
export const COPPER = ['#9c3b1c', '#f0913a', '#6b4a36', '#f0913a']
export const GOLDEN = ['#b5781a', '#ffd65a', '#6b4a36', '#ffd65a']

export function tree(b: Bag, blk: { r: number; style?: number }, seed: number) {
  const kinds: { model: Model; tall: number; hues?: string[] }[] = [
    { model: PLANTS.lime, tall: 0.92 },
    { model: PLANTS.lime, tall: 0.86, hues: COPPER },
    { model: PLANTS.cherry, tall: 1.05 },
    { model: PLANTS.lime, tall: 0.98, hues: GOLDEN },
  ]
  const { model, tall, hues } =
    kinds[Math.abs(blk.style ?? seed) % kinds.length]
  const k = tall * (0.95 + 0.2 * hash(seed))
  b.stamp(model, { turn: seed * 2.1, size: k, hues })
}

/** A table with benches and a cloth of checks, laid for six. */
export function picnic(b: Bag, far: boolean, blk: Block) {
  const { hx, hz, y1 } = blk
  const long = hx >= hz
  const [w, l] = long ? [2 * hx, 2 * hz] : [2 * hz, 2 * hx]
  const at = (x: number, z: number): [number, number] =>
    long ? [x, z] : [z, x]
  const slab = (
    c: string,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ) => {
    const [px, pz] = at(x, z)
    const [qx, qz] = at(sx, sz)
    b.box(c, px, y, pz, qx, sy, qz)
  }
  const top = Math.min(y1, 1.25)
  b.kind = KIND.wood
  const planks = far ? 1 : 5
  const deep = l * 0.5
  for (let i = 0; i < planks; i++)
    slab(
      OAK,
      0,
      top - 0.06,
      ((i + 0.5) / planks - 0.5) * deep,
      w,
      0.12,
      deep / planks - 0.03,
    )
  for (const s of [-1, 1]) {
    slab(OAK, 0, top * 0.55, s * l * 0.42, w, 0.1, l * 0.15)
    if (far) continue
    const x = (s * w) / 2.9
    const legs = (z0: number, z1: number) => {
      const [a, c] = at(x, z0)
      const [d, e] = at(x, z1)
      b.tube('#8f6035', a, 0, c, 0.09, d, top - 0.1, e, 0.09, 6)
    }
    legs(-l * 0.4, -l * 0.1)
    legs(l * 0.4, l * 0.1)
    slab('#8f6035', x, top * 0.5, 0, 0.12, 0.12, l * 0.95)
  }
  if (far) return
  // Four friends, two on each bench, who look at each other.
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const [x, z] = at(k * w * 0.24, s * l * 0.42)
      const turn = long ? (s > 0 ? Math.PI : 0) : (-s * Math.PI) / 2
      const y = top * 0.55 + 0.05
      person(b, blk.x + s * 3 + k * 7, { x, y, z, turn, sits: true, size: 0.9 })
    }
  // Checks, woven.
  b.kind = KIND.fabric
  const [n, m] = [Math.round(w / 0.28), Math.round(deep / 0.28)]
  for (let i = 1; i < n - 1; i++)
    for (let j = 0; j < m; j++) {
      const c =
        i % 2 && j % 2 ? '#d8302c' : i % 2 || j % 2 ? '#ee8f86' : '#fff8ec'
      const [x, z] = at(((i + 0.5) / n - 0.5) * w, ((j + 0.5) / m - 0.5) * deep)
      b.box(c, x, top + 0.012, z, w / n, 0.024, deep / m)
    }
  // Melon, a cake, lemonade and a pie.
  const put = (x: number, z: number) => at(x * w * 0.4, z * deep * 0.3)
  let [x, z] = put(-0.75, 0.2)
  b.kind = KIND.gloss
  lathe(
    b,
    '#ffffff',
    x,
    top + 0.02,
    z,
    [
      [0.3, 0],
      [0.42, 0.05],
      [0.4, 0.06],
      [0, 0.04],
    ],
    24,
  )
  for (let i = 0; i < 3; i++) {
    const c = i * 2.1
    b.kind = KIND.plaster
    card(
      b,
      '#f0483e',
      upright(x - 0.2 + i * 0.12, top + 0.07, z - 0.1 + i * 0.12, c),
      [
        [-0.26, 0],
        [0.26, 0],
        [0, 0.4],
      ],
      { thick: 0.09, folded: true },
    )
    b.kind = KIND.gloss
    card(
      b,
      '#2f8a3e',
      upright(x - 0.2 + i * 0.12, top + 0.05, z - 0.1 + i * 0.12, c),
      rect(0.56, 0.05, -0.28),
      { thick: 0.09, folded: true },
    )
  }
  ;[x, z] = put(0.05, -0.1)
  b.kind = KIND.plaster
  lathe(
    b,
    (i) => ['#f7e2c0', PINK, '#fff6ea', '#fff6ea'][i] ?? PINK,
    x,
    top + 0.03,
    z,
    [
      [0.36, 0],
      [0.36, 0.14],
      [0.36, 0.2],
      [0.36, 0.34],
      [0, 0.36],
    ],
    26,
  )
  b.kind = KIND.gloss
  for (let i = 0; i < 7; i++)
    ball(
      b,
      '#d2182c',
      x + Math.cos(i * 0.9) * 0.27,
      top + 0.44,
      z + Math.sin(i * 0.9) * 0.27,
      0.055,
    )
  ;[x, z] = put(0.8, 0.3)
  lathe(
    b,
    '#ffe57a',
    x,
    top + 0.02,
    z,
    [
      [0.15, 0],
      [0.18, 0.05],
      [0.17, 0.42],
      [0, 0.42],
    ],
    18,
  )
  lathe(
    b,
    '#e8f4f6',
    x,
    top + 0.02,
    z,
    [
      [0.182, 0.4],
      [0.2, 0.56],
      [0.17, 0.56],
    ],
    18,
  )
  for (let i = 0; i < 4; i++) {
    ;[x, z] = put(-0.35 + i * 0.36, i % 2 ? 0.95 : -0.95)
    lathe(
      b,
      [TEAL, RED, SKY, GOLD][i],
      x,
      top + 0.02,
      z,
      [
        [0.07, 0],
        [0.09, 0.2],
        [0.075, 0.2],
        [0, 0.05],
      ],
      14,
    )
  }
}

/** A cart with an awning. Whoever keeps it has more balloons than hands. */
export function stall(
  b: Bag,
  far: boolean,
  blk: Pick<Block, 'hx' | 'hz'>,
  seed: number,
) {
  const [w, l] = [2 * blk.hx, 2 * blk.hz]
  const c = [RED, SKY, PINK, TEAL][seed % 4]
  const h = 1.15
  b.kind = KIND.gloss
  b.box(CREAM, 0, h / 2 + 0.12, 0, w - 0.2, h - 0.2, l - 0.2)
  b.kind = KIND.wood
  b.box(OAK, 0, h + 0.08, 0, w, 0.12, l)
  b.kind = KIND.gloss
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      b.tube(
        GOLD,
        x * (w / 2 - 0.12),
        h,
        z * (l / 2 - 0.12),
        0.055,
        x * (w / 2 - 0.12),
        3.1,
        z * (l / 2 - 0.12),
        0.055,
        far ? 5 : 10,
      )
  if (!far)
    person(b, seed * 17, {
      z: -l * 0.24,
      y: 0.34,
      who: seed % 2 ? 'sunny' : 'lad',
      size: 1,
    })
  // Awning: stripes, and a hem of half moons.
  b.kind = KIND.fabric
  const n = far ? 6 : 12
  const [ax, az] = [w / 2 + 0.45, l / 2 + 0.55]
  for (let i = 0; i < n; i++) {
    const x0 = -ax + (i * 2 * ax) / n
    const tone = i % 2 ? CREAM : c
    const wide = (2 * ax) / n
    for (const s of [-1, 1]) {
      const slope = Math.hypot(az, 0.85)
      card(
        b,
        tone,
        s > 0
          ? {
              o: [x0, 3.05, az],
              u: [1, 0, 0],
              v: [0, 0.85 / slope, -az / slope],
            }
          : {
              o: [x0 + wide, 3.05, -az],
              u: [-1, 0, 0],
              v: [0, 0.85 / slope, az / slope],
            },
        rect(wide, slope),
        { thick: 0.05, folded: true },
      )
      const moon: P2[] = [
        [0, 0],
        [wide * 0.12, -0.2],
        [wide * 0.5, -0.32],
        [wide * 0.88, -0.2],
        [wide, 0],
      ]
      card(
        b,
        tone,
        s > 0
          ? upright(x0, 3.06, az + 0.01)
          : upright(x0 + wide, 3.06, -az - 0.01, Math.PI),
        moon,
        { thick: 0.04, folded: true },
      )
    }
  }
  if (far) return
  // Panels with stars, and wheels.
  for (const s of [-1, 1]) {
    b.kind = KIND.gloss
    for (let i = 0; i < 3; i++)
      card(
        b,
        [c, GOLD, c][i],
        s > 0
          ? upright((i - 1) * w * 0.28, h * 0.52, l / 2 - 0.08)
          : upright((i - 1) * w * 0.28, h * 0.52, -l / 2 + 0.08, Math.PI),
        ring(0, 0, 0.26, 0.26, 10, 0.45),
        { thick: 0.03, folded: true },
      )
    b.tube(
      '#3a2c20',
      s * (w / 2 - 0.05),
      0.36,
      0,
      0.36,
      s * (w / 2 + 0.06),
      0.36,
      0,
      0.36,
      22,
    )
    b.tube(
      GOLD,
      s * (w / 2 + 0.05),
      0.36,
      0,
      0.14,
      s * (w / 2 + 0.1),
      0.36,
      0,
      0.12,
      14,
    )
  }
  // Pots, sweets on sticks and a till.
  const tones = [RED, GOLD, SKY, PINK, TEAL, '#8a55d0']
  for (let i = 0; i < 10; i++) {
    const [x, z] = [((i % 5) - 2) * w * 0.17, i < 5 ? l * 0.2 : -l * 0.2]
    b.kind = KIND.gloss
    lathe(
      b,
      '#eef6f6',
      x,
      h + 0.14,
      z,
      [
        [0.13, 0],
        [0.15, 0.05],
        [0.15, 0.3],
        [0.1, 0.34],
      ],
      14,
    )
    ball(b, tones[(i + seed) % 6], x, h + 0.46, z, 0.13)
  }
  bunch(b, w / 2 - 0.1, h + 0.2, l / 2 + 0.1, seed)
}

const TONES = [RED, GOLD, SKY, PINK, '#58b84a', '#8a55d0', '#ff8a2a', CREAM]
/** Balloons on strings that all end in one knot. */
export function bunch(
  b: Bag,
  x: number,
  y: number,
  z: number,
  seed: number,
  many = 17,
  k = 1,
) {
  b.kind = KIND.gloss
  b.sway = 0.12
  b.phase = hash(seed)
  for (let i = 0; i < many; i++) {
    const a = i * 2.4 + seed
    const d = Math.sqrt(i / many) * 1.35 * k
    const h = (3.4 + 0.95 * (1 - (i / many) ** 1.5) + 0.3 * hash(i)) * k
    const [px, py, pz] = [x + Math.cos(a) * d, y + h, z + Math.sin(a) * d]
    const c = TONES[(i + seed) % TONES.length]
    ball(b, c, px, py, pz, 0.4 * k, 0.48 * k, 20, 12)
    b.cone(c, px, py - 0.56 * k, pz, 0.07 * k, 0.1 * k, 8)
    b.tube('#f4efe4', x, y, z, 0.012, px, py - 0.5 * k, pz, 0.012, 4)
  }
  b.sway = b.phase = 0
}

/** Boards to jump from, with arrows and a skirt of lattice. */
export function ramp(b: Bag, far: boolean, blk: Block, seed: number) {
  const { hx, hz, y1, y2 = y1 } = blk
  const rise = y2 - y1
  const long = Math.hypot(2 * hz, rise)
  const up: V3 = [0, rise / long, (-2 * hz) / long]
  const c = [RED, SKY, GOLD, TEAL][seed % 4]
  b.kind = KIND.wood
  const n = far ? 1 : Math.round(long / 0.62)
  for (let i = 0; i < n; i++) {
    const d = (i * long) / n
    b.shade = 0.94 + 0.12 * hash(seed + i)
    card(
      b,
      '#d9a565',
      { o: [-hx, y1 + up[1] * d, hz + up[2] * d], u: [1, 0, 0], v: up },
      rect(2 * hx, long / n - (far ? 0 : 0.04)),
      { thick: 0.14, ribs: 'u', folded: true },
    )
  }
  b.shade = 1
  const low = Math.min(y1, y2)
  for (const s of [-1, 1]) {
    const e: P2[] =
      s > 0
        ? [
            [0, -0.2],
            [2 * hz, -0.2],
            [2 * hz, y2 - 0.1],
            [0, y1 - 0.08],
          ]
        : [
            [0, -0.2],
            [2 * hz, -0.2],
            [2 * hz, y1 - 0.08],
            [0, y2 - 0.1],
          ]
    b.kind = KIND.gloss
    card(
      b,
      CREAM,
      {
        o: [s * (hx - 0.02), 0, s > 0 ? hz : -hz],
        u: [0, 0, -s],
        v: [0, 1, 0],
      },
      e,
      { thick: 0.12, folded: true },
    )
    // Waves in the colour of the ramp, higher where it is higher.
    if (!far) {
      const x = s * (hx + 0.045)
      const n = Math.round(2 * hz)
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n
        const h = (y1 + (y2 - y1) * u) * 0.62 - 0.08
        if (h < 0.12) continue
        const w = hz / n + 0.02
        const z = hz - u * 2 * hz
        const line: P2[] = [[-w, 0]]
        line.push([w, 0])
        for (let k = 0; k <= 8; k++) {
          const a = (k / 8) * Math.PI
          line.push([w * Math.cos(a), h * (0.6 + 0.4 * Math.sin(a))])
        }
        const o: V3 = [x, 0, z]
        const f = { o, u: [0, 0, -s] as V3, v: [0, 1, 0] as V3 }
        const tone = i % 2 ? c : GOLD
        card(b, tone, f, line, { thick: 0.03, folded: true })
      }
    }
    // A painted rail lies along the edge, flush with the boards.
    const m: V3 = [s * (hx - 0.14), y1 + 0.02, hz]
    card(
      b,
      c,
      { o: [m[0] - 0.14, m[1], m[2]], u: [1, 0, 0], v: up },
      rect(0.28, long),
      { thick: 0.1, folded: true },
    )
  }
  // The high end is closed.
  if (Math.max(y1, y2) - low > 0.2) {
    const back = y2 > y1 ? -1 : 1
    const h = Math.max(y1, y2) - 0.12
    b.kind = KIND.gloss
    card(
      b,
      CREAM,
      back < 0
        ? upright(hx - 0.02, 0, -hz, Math.PI)
        : upright(-hx + 0.02, 0, hz),
      rect(2 * hx - 0.04, h + 0.2, 0, -0.2),
      { thick: 0.12, folded: true },
    )
    if (!far)
      for (let i = 0; i * 1.1 < 2 * hx - 1; i++)
        card(
          b,
          i % 2 ? c : GOLD,
          back < 0
            ? upright(hx - 0.6 - i * 1.1, h * 0.5, -hz - 0.02, Math.PI)
            : upright(-hx + 0.6 + i * 1.1, h * 0.5, hz + 0.02),
          ring(0, 0, 0.3, 0.3, 10, 0.45),
          { thick: 0.03, folded: true },
        )
  }
  if (far) return
  // Arrows brushed onto the boards: thin paint, with the gaps left bare.
  b.kind = KIND.wood
  const nrm: V3 = [0, (2 * hz) / long, rise / long]
  const rows = Math.max(1, Math.floor(long / 2.6))
  const board = long / n
  for (let i = 0; i < rows; i++) {
    const foot = ((i + 0.32) * long) / rows
    for (let k = Math.floor(foot / board); k * board < foot + 1.15; k++) {
      // The part of the arrow that lies on this board.
      const [lo, hi] = [k * board - foot + 0.03, (k + 1) * board - foot - 0.07]
      for (const s of [-1, 1]) {
        const x = (d: number, y: number) =>
          s * Math.max(0, Math.min(1.25, ((d - y) / 0.72) * 1.25))
        const line: P2[] = [
          [x(0.72, lo), lo],
          [x(1.12, lo), lo],
          [x(1.12, hi), hi],
          [x(0.72, hi), hi],
        ]
        if (Math.abs(line[1][0] - line[0][0]) < 0.03 && hi > 0.72) continue
        const o: V3 = [
          0,
          y1 + up[1] * foot + nrm[1] * 0.012,
          hz + up[2] * foot + nrm[2] * 0.012,
        ]
        card(b, i % 2 ? c : '#f3e3c4', { o, u: [1, 0, 0], v: up }, line, {
          thick: 0.01,
          folded: true,
        })
      }
    }
  }
  sill(b, blk, seed)
}

/** Where boards meet the lawn: an iron lip, bare earth and tufts of grass. */
function sill(b: Bag, { hx, hz, y1 }: Block, seed: number) {
  b.kind = KIND.steel
  const lip: P2[] = [
    [0, 0],
    [2 * hx, 0],
    [2 * hx, 0.34],
    [0, 0.34],
  ]
  const lean = 0.14
  card(
    b,
    '#8f9499',
    {
      o: [-hx, y1 + 0.015, hz + 0.3],
      u: [1, 0, 0],
      v: [0, Math.sin(lean), -Math.cos(lean)],
    },
    lip,
    { thick: 0.03, folded: true },
  )
  for (let i = 0; i < 6; i++)
    ball(b, '#6d7277', -hx + ((i + 0.5) * hx) / 3, y1 + 0.05, hz + 0.14, 0.05)
  // Wheels have worn the grass away in front of it.
  b.kind = KIND.dirt
  const n = 22
  const bare: P2[] = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const k = 0.86 + 0.24 * hash(seed * 3 + i)
    return [Math.cos(a) * (hx + 0.35) * k, Math.sin(a) * 1.25 * k]
  })
  card(b, '#8a6a42', lying(0, y1 + 0.022, hz + 0.55), bare, {
    thick: 0.02,
    folded: true,
  })
  for (let i = 0; i < 46; i++) {
    const side = i % 3
    const u = hash(seed * 7 + i)
    const x = side ? (side === 1 ? -1 : 1) * (hx + 0.1) : (u - 0.5) * 2.2 * hx
    const z = side ? hz - u * 2 * hz : hz + 1.35 + 0.4 * hash(i * 3)
    b.stamp(PLANTS.grass, {
      x: x + (hash(i * 5) - 0.5) * 0.2,
      z,
      turn: i * 2.4,
      size: 0.4 + 0.35 * hash(i * 9),
      hues: ['#3f7d2c', '#86c24e', '#6fae42', '#6fae42'],
    })
  }
}

/** The level part of a bridge, on two arches of timber. */
export function bridge(b: Bag, far: boolean, blk: Block) {
  const { hx, hz, y0, y1 } = blk
  const long = hx >= hz
  const [w, l] = [2 * hx, 2 * hz]
  b.kind = KIND.wood
  const n = far ? 1 : Math.round((long ? w : l) / 0.6)
  for (let i = 0; i < n; i++) {
    b.shade = 0.94 + 0.12 * hash(i * 3)
    const u = ((i + 0.5) / n - 0.5) * (long ? w : l)
    const wide = (long ? w : l) / n - (far ? 0 : 0.04)
    if (long) b.box('#d9a565', u, y1 - 0.08, 0, wide, 0.16, l)
    else b.box('#d9a565', 0, y1 - 0.08, u, w, 0.16, wide)
  }
  b.shade = 1
  b.kind = KIND.gloss
  for (const s of [-1, 1]) {
    const e = (long ? l : w) / 2 - 0.12
    if (long) b.box(RED, 0, y1 + 0.01, s * e, w, 0.12, 0.26)
    else b.box(RED, s * e, y1 + 0.01, 0, 0.26, 0.12, l)
    // A beam below each edge, cut as an arch.
    const half = (long ? w : l) / 2
    const bow: P2[] = Array.from({ length: 17 }, (_, i) => {
      const u = 1 - i / 8
      return [u * half, y0 - 0.55 + 0.6 * Math.sqrt(Math.max(0, 1 - u * u))]
    })
    const line: P2[] = [
      [-half, y1 - 0.14],
      ...bow.slice().reverse(),
      [half, y1 - 0.14],
    ]
    card(
      b,
      CREAM,
      long
        ? { o: [0, 0, s * e + 0.08], u: [1, 0, 0], v: [0, 1, 0] }
        : { o: [s * e + 0.08, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
      line,
      { thick: 0.16, folded: true },
    )
  }
}

/** A bench with a back of slats and iron arms. */
export function bench(b: Bag, far: boolean, w: number, l: number, h: number) {
  b.kind = KIND.wood
  const c = '#a9713c'
  for (let i = 0; i < 4; i++)
    b.box(c, 0, h * 0.42, (i / 3 - 0.3) * l * 0.62, w, 0.09, l * 0.17)
  for (let i = 0; i < 3; i++)
    b.box(c, 0, h * (0.62 + i * 0.16), -l * 0.36 - i * 0.05, w, h * 0.12, 0.08)
  if (far) return
  b.kind = KIND.gloss
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.25)
    pipe(
      b,
      IRON,
      [
        [x, 0, l * 0.42],
        [x, h * 0.42, l * 0.36],
        [x, h * 0.62, l * 0.4],
        [x, h * 0.64, -l * 0.3],
      ],
      0.05,
      7,
    )
    pipe(
      b,
      IRON,
      [
        [x, 0, -l * 0.45],
        [x, h * 0.4, -l * 0.3],
        [x, h, -l * 0.46],
      ],
      0.05,
      7,
    )
  }
}

export const onHill = (room: Room, x: number, z: number) => groundAt(room, x, z)
