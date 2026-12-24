import { type Bag, hash, KIND } from '../../../gp/mesh'
import { ball, lathe, pipe } from '../../../gp/shapes'
import { bow, crate, gift, kraft } from './boxes'
import {
  BULB,
  card,
  FOIL,
  type Frame,
  lying,
  type P2,
  rect,
  ring,
  tape,
  upright,
  type V3,
} from './card'
import type { Corner } from './corners'

/**
 * What children and a cat leave lying about. Every piece stands on y = 0 round
 * the middle of its place. Small ones are no higher than a wheel, because
 * karts drive through them.
 */

const TOYS = ['#e23a2e', '#2f7ad6', '#ffc62e', '#3fae5a', '#f07ab0', '#f6f0e2']
const toy = (k: number) => TOYS[Math.floor(hash(k * 5.7) * TOYS.length)]

type Bit = (b: Bag, seed: number) => void

const marble: Bit = (b, k) => {
  b.kind = KIND.gloss
  for (let i = 0; i < 3; i++) {
    const r = 0.13 + 0.09 * hash(k + i)
    ball(b, toy(k + i), i * 0.5 - 0.4, r, hash(k * 3 + i) * 0.5 - 0.2, r)
  }
}

const pencil: Bit = (b, k) => {
  const c = toy(k)
  const y = 0.12
  b.kind = KIND.gloss
  b.crisp = true
  b.tube(c, -1.3, y, 0, 0.12, 0.9, y, 0, 0.12, 6)
  b.crisp = false
  b.kind = KIND.wood
  b.tube('#e6c596', 0.9, y, 0, 0.115, 1.22, y, 0, 0.035, 10)
  b.kind = KIND.plain
  b.tube(c, 1.2, y, 0, 0.04, 1.32, y, 0, 0.006, 8)
  b.kind = KIND.steel
  b.tube('#cfc7b0', -1.52, y, 0, 0.125, -1.28, y, 0, 0.125, 12)
  b.kind = KIND.rubber
  b.tube('#e88a90', -1.72, y, 0, 0.11, -1.5, y, 0, 0.115, 12)
}

const crayon: Bit = (b, k) => {
  for (let i = 0; i < 2; i++) {
    const [z, y] = [i * 0.42 - 0.2, 0.15]
    const c = toy(k + i * 3)
    b.kind = KIND.plain
    b.tube(c, -0.62, y, z, 0.15, 0.55, y, z + 0.1, 0.15, 14)
    b.tube(c, 0.55, y, z + 0.1, 0.12, 0.82, y, z + 0.13, 0.05, 12)
    b.kind = KIND.fabric
    b.tube('#f3ead6', -0.42, y, z + 0.01, 0.158, 0.36, y, z + 0.08, 0.158, 14)
  }
}

/** A mouse of felt. It has seen a lot. */
const mouse: Bit = (b, k) => {
  b.kind = KIND.fabric
  const c = hash(k) > 0.5 ? '#8f8b94' : '#c78f8a'
  ball(b, c, 0, 0.24, 0, 0.3, 0.25)
  ball(b, c, 0, 0.2, -0.3, 0.2, 0.18)
  for (const s of [-1, 1]) {
    ball(b, '#e8a7a0', s * 0.17, 0.42, -0.2, 0.12, 0.13)
    b.kind = KIND.gloss
    ball(b, '#15110f', s * 0.1, 0.28, -0.44, 0.035)
    b.kind = KIND.fabric
  }
  ball(b, '#e8838a', 0, 0.2, -0.5, 0.045)
  const tail: V3[] = Array.from({ length: 9 }, (_, i) => [
    0.16 * Math.sin(i * 0.9),
    0.08,
    0.26 + i * 0.13,
  ])
  pipe(b, '#d9c2a8', tail, 0.035, 5)
}

const crumbs: Bit = (b, k) => {
  b.kind = KIND.plaster
  for (let i = 0; i < 11; i++) {
    const r = 0.05 + 0.13 * hash(k + i) ** 2
    const [x, z] = [hash(k + i * 3) * 1.8 - 0.9, hash(k + i * 5) * 0.9 - 0.45]
    b.lump(i % 4 ? '#c98a48' : '#3a2012', x, r * 0.5, z, r, r * 0.8, r, i, 1)
  }
}

/** Fur that comes off a brown cat in rolls. */
const tuft: Bit = (b, k) => {
  b.kind = KIND.carpet
  b.sway = 0.25
  b.phase = hash(k)
  for (let i = 0; i < 5; i++) {
    const c = ['#4a3526', '#2a1e16', '#e9e0d0'][i % 3]
    const [x, z] = [hash(k + i) * 0.7 - 0.35, hash(k + i * 3) * 0.6 - 0.3]
    b.lump(c, x, 0.09, z, 0.24, 0.11, 0.19, k + i, 1)
  }
  b.sway = 0
}

const bell: Bit = (b, k) => {
  b.kind = KIND.gloss
  const c = toy(k)
  ball(b, c, 0, 0.32, 0, 0.32)
  b.kind = KIND.plain
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    ball(b, '#241a14', Math.cos(a) * 0.27, 0.42, Math.sin(a) * 0.27, 0.075)
  }
  b.kind = FOIL
  ball(b, '#e8c25a', 0.62, 0.17, 0.3, 0.17)
}

const bricks: Bit = (b, k) => {
  b.kind = KIND.gloss
  for (let i = 0; i < 3; i++) {
    const c = toy(k + i)
    const [x, z] = [i * 0.75 - 0.7, hash(k + i) * 0.4 - 0.2]
    const y = i === 2 ? 0.17 : 0.17
    b.box(c, x, y, z, 0.64, 0.32, 0.36, { y: hash(k + i * 3) * 2 })
    for (const s of [-1, 1])
      b.tube(c, x + s * 0.14, 0.32, z, 0.08, x + s * 0.14, 0.4, z, 0.08, 10)
  }
}

const plane: Bit = (b) => {
  b.kind = KIND.plain
  const white = '#f3f0e6'
  for (const s of [-1, 1])
    card(
      b,
      white,
      { o: [0, 0.34, 0.7], u: [s * 0.98, 0.18, 0], v: [0, 0, -1] },
      s > 0
        ? [
            [0, 0],
            [0.62, 0],
            [0, 1.5],
          ]
        : [
            [0, 0],
            [0.62, 0],
            [0, 1.5],
          ],
      { thick: 0.015, folded: true },
    )
  card(
    b,
    '#dcd8cc',
    { o: [0, 0.02, 0.7], u: [0, 0, -1], v: [0, 1, 0] },
    [
      [0, 0],
      [0.5, 0],
      [1.5, 0.33],
      [0, 0.33],
    ],
    { thick: 0.02, folded: true },
  )
}

/** Small things, in the order of how often they lie about. */
export const BITS: Bit[] = [
  crumbs,
  tuft,
  marble,
  pencil,
  mouse,
  crayon,
  bricks,
  bell,
  plane,
]

type Top = (b: Bag, far: boolean, seed: number, c: Corner) => void

/** A bear that has fallen asleep on guard. */
const bear: Top = (b, far, k) => {
  b.kind = KIND.carpet
  const [c, p] = hash(k) > 0.5 ? ['#a8713e', '#e4c69c'] : ['#7d8fb8', '#e8ecf4']
  ball(b, c, 0, 0.85, 0, 0.82, 0.88)
  ball(b, p, 0, 0.82, 0.22, 0.66, 0.68)
  ball(b, c, 0, 1.98, 0.08, 0.62, 0.56)
  ball(b, p, 0, 1.84, 0.52, 0.27, 0.22)
  for (const s of [-1, 1]) {
    ball(b, c, s * 0.46, 2.42, 0, 0.22)
    pipe(
      b,
      c,
      [
        [s * 0.55, 1.35, 0.1],
        [s * 0.95, 0.95, 0.35],
        [s * 0.8, 0.55, 0.65],
      ],
      0.23,
      12,
    )
    pipe(
      b,
      c,
      [
        [s * 0.4, 0.3, 0.2],
        [s * 0.6, 0.28, 0.85],
        [s * 0.68, 0.32, 1.2],
      ],
      0.28,
      12,
    )
    if (far) continue
    b.kind = KIND.gloss
    ball(b, '#16110e', s * 0.22, 2.08, 0.62, 0.075)
    b.kind = KIND.carpet
    ball(b, p, s * 0.68, 0.34, 1.42, 0.2, 0.2)
  }
  if (far) return
  b.kind = KIND.gloss
  ball(b, '#16110e', 0, 1.92, 0.78, 0.1, 0.07)
  bow(b, '#d8392c', 0, 1.45, 0.62, 0.42)
}

const duck: Top = (b, far) => {
  b.kind = KIND.gloss
  const c = '#ffd028'
  ball(b, c, 0, 0.7, 0, 0.98, 0.72)
  ball(b, c, 0, 1.6, 0.42, 0.62, 0.58)
  pipe(
    b,
    c,
    [
      [0, 0.8, -0.6],
      [0, 1.05, -1.02],
      [0, 1.4, -1.2],
    ],
    (u) => 0.42 * (1 - u * 0.8),
    12,
  )
  ball(b, '#ff8a1c', 0, 1.5, 1.05, 0.3, 0.1)
  if (far) return
  for (const s of [-1, 1]) {
    ball(b, '#16110e', s * 0.28, 1.76, 0.9, 0.09)
    ball(b, '#f7c01c', s * 0.82, 0.8, -0.1, 0.34, 0.36)
  }
}

/** A torch that nobody switched off. It shines along +x. */
export const torch: Top = (b, far, k) => {
  b.kind = KIND.gloss
  const c = toy(k)
  const y = 0.42
  b.tube(c, -1.5, y, 0, 0.34, 0.6, y, 0, 0.34, 18)
  b.tube('#25252b', 0.55, y, 0, 0.36, 1.05, y, 0, 0.54, 18)
  b.tube('#25252b', 1.05, y, 0, 0.55, 1.3, y, 0, 0.55, 18)
  b.kind = BULB
  b.glow = 1
  b.phase = 0
  b.tube('#fff2c4', 1.28, y, 0, 0.47, 1.33, y, 0, 0.47, 18)
  b.glow = 0
  if (far) return
  b.kind = KIND.rubber
  for (let i = 0; i < 7; i++)
    b.tube(
      '#1d1d22',
      -1.3 + i * 0.2,
      y,
      0,
      0.362,
      -1.22 + i * 0.2,
      y,
      0,
      0.362,
      18,
    )
  b.kind = KIND.gloss
  b.box('#e23a2e', 0.3, y + 0.34, 0, 0.36, 0.1, 0.2)
}

const books: Top = (b, far, k) => {
  let y = 0
  for (let i = 0; i < 4; i++) {
    const h = 0.34 + 0.2 * hash(k + i)
    const [w, d] = [2.3 - i * 0.14, 1.5 - i * 0.08]
    const turn = (hash(k + i * 3) - 0.5) * 0.5
    b.kind = KIND.fabric
    b.box(toy(k + i), 0, y + h / 2, 0, w, h, d, { y: turn })
    if (!far) {
      b.kind = KIND.plain
      b.box('#f4ecd8', 0.05, y + h / 2, 0.05, w - 0.02, h - 0.12, d - 0.02, {
        y: turn,
      })
    }
    y += h
  }
}

const mug: Top = (b, far, k) => {
  b.kind = KIND.gloss
  const c = toy(k + 2)
  const body: P2[] = [
    [0.72, 0],
    [0.86, 0.1],
    [0.9, 1.7],
    [0.82, 1.72],
    [0.78, 1.5],
    [0, 1.46],
  ]
  lathe(b, (i) => (i > 3 ? '#5b3018' : c), 0, 0, 0, body, 24)
  pipe(
    b,
    c,
    [
      [0.82, 1.4, 0],
      [1.4, 1.35, 0],
      [1.42, 0.5, 0],
      [0.8, 0.35, 0],
    ],
    0.13,
    8,
  )
  if (far) return
  b.kind = KIND.fabric
  for (let i = 0; i < 4; i++)
    b.box(
      i % 2 ? '#ffffff' : '#ffd9e4',
      Math.cos(i * 1.7) * 0.36,
      1.56,
      Math.sin(i * 1.7) * 0.36,
      0.34,
      0.24,
      0.34,
      { y: i },
    )
}

const yarn: Top = (b, far, k) => {
  const c = toy(k + 4)
  b.kind = KIND.fabric
  ball(b, c, 0, 0.95, 0, 0.93)
  if (far) return
  for (let i = 0; i < 9; i++) {
    const [p, q] = [hash(k + i) * 3, hash(k + i * 3) * 3]
    const loop = Array.from({ length: 21 }, (_, j): V3 => {
      const a = (j / 20) * Math.PI * 2
      const [x, y] = [Math.cos(a) * 0.95, Math.sin(a) * 0.95]
      const z = y * Math.sin(p)
      const h = y * Math.cos(p)
      return [
        x * Math.cos(q) - z * Math.sin(q),
        0.95 + h,
        x * Math.sin(q) + z * Math.cos(q),
      ]
    })
    pipe(b, c, loop, 0.055, 5)
  }
}

/** A robot that somebody built out of small boxes and foil. */
const robot: Top = (b, far, k) => {
  b.kind = FOIL
  const c = '#c9d0da'
  b.box(c, 0, 1.25, 0, 1.3, 1.4, 0.8)
  b.box(c, 0, 2.4, 0, 0.95, 0.8, 0.75)
  for (const s of [-1, 1]) {
    b.box(c, s * 0.36, 0.28, 0.05, 0.42, 0.58, 0.62)
    b.tube(c, s * 0.68, 1.7, 0, 0.14, s * 1.05, 1.1, 0.4, 0.14, 10)
    b.kind = KIND.gloss
    b.glow = 0.7
    ball(b, '#7fe3ff', s * 0.22, 2.48, 0.38, 0.14)
    b.glow = 0
    b.kind = FOIL
  }
  if (far) return
  b.kind = KIND.gloss
  for (let i = 0; i < 3; i++)
    ball(b, toy(k + i), -0.32 + i * 0.32, 1.35, 0.41, 0.1)
  b.box('#c42b1c', 0, 2.2, 0.38, 0.5, 0.08, 0.05)
  b.kind = KIND.steel
  b.tube('#9aa2ad', 0, 2.8, 0, 0.03, 0, 3.3, 0, 0.03, 6)
  b.kind = BULB
  b.glow = 1
  b.phase = 0.7
  ball(b, '#ff4438', 0, 3.36, 0, 0.12)
  b.glow = b.phase = 0
}

/** Things that stand on walls, where nobody drives. */
export const TOPS: Top[] = [torch, bear, duck, books, mug, yarn, robot]

/**
 * Loose cover in the corridors, `w` by `h` by `l`: solid, so each fills its
 * box to the corners.
 */
export function carton(
  b: Bag,
  far: boolean,
  w: number,
  h: number,
  l: number,
  seed: number,
  c: Corner,
) {
  const kind = seed % 5
  if (kind === 0) {
    // A pile of books about racing and cats.
    const n = Math.max(3, Math.round(h / 0.5))
    let y = 0
    for (let i = 0; i < n; i++) {
      const t = h / n
      const [dx, dz] = [0.1 * hash(seed + i), 0.1 * hash(seed + i * 3)]
      const tone = [c.hue, '#2f5a86', '#c89a3e', '#8c2b2a', '#3f6e4a'][i % 5]
      b.kind = KIND.fabric
      if (far) b.box(tone, 0, y + t / 2, 0, w, t, l)
      else {
        for (const s of [0, 1])
          b.box(
            tone,
            dx - 0.05,
            y + (s ? t - 0.04 : 0.04),
            dz - 0.05,
            w - 0.1,
            0.08,
            l - 0.1,
          )
        b.box(tone, dx - w / 2, y + t / 2, dz - 0.05, 0.1, t, l - 0.1)
        b.kind = KIND.planks
        b.box('#f1e8d0', dx, y + t / 2, dz - 0.05, w - 0.35, t - 0.16, l - 0.35)
        b.kind = KIND.plain
        b.box(
          '#ffe9b0',
          dx - w / 2 - 0.045,
          y + t / 2,
          dz,
          0.03,
          t * 0.4,
          l * 0.6,
        )
      }
      y += t
    }
  } else if (kind === 1) {
    // Building blocks with letters on every side.
    const size = Math.min(l, w / Math.max(1, Math.round(w / l)))
    const n = Math.max(1, Math.round(w / size))
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n
      const tone = [c.hue, '#ffc62e', c.deep][i % 3]
      b.kind = KIND.wood
      b.bevel = 0.14
      b.box('#ecd4a4', x, h / 2, 0, w / n - 0.03, h, l)
      b.bevel = undefined
      if (far) continue
      b.kind = KIND.plain
      for (const s of [-1, 1]) {
        const f =
          s > 0
            ? upright(x, h / 2, l / 2 + 0.02)
            : upright(x, h / 2, -l / 2 - 0.02, Math.PI)
        const [p, q] = [(w / n) * 0.38, h * 0.38]
        card(b, tone, f, rect(2 * p, 2 * q, -p, -q), {
          thick: 0.03,
          folded: true,
          holes: [rect(2 * p - 0.3, 2 * q - 0.3, 0.15 - p, 0.15 - q)],
        })
        card(
          b,
          tone,
          f,
          i % 2
            ? ring(0, 0, p * 0.62, p * 0.62, 10, 0.45)
            : ring(0, 0, p * 0.55, p * 0.55, 20),
          { thick: 0.03, folded: true },
        )
      }
    }
  } else if (kind === 2) gift(b, far, w, h, l, seed, c)
  else if (kind === 3) {
    crate(b, far, w, h, l, { seed, open: true })
    if (far) return
    // Full of socks and one ball.
    b.kind = KIND.fabric
    for (let i = 0; i < 7; i++) {
      const [x, z] = [
        (hash(seed + i) - 0.5) * w * 0.7,
        (hash(seed + i * 3) - 0.5) * l * 0.6,
      ]
      b.lump(toy(seed + i), x, h - 0.3, z, 0.7, 0.4, 0.55, i, 1)
    }
    b.kind = KIND.rubber
    ball(b, '#e2632a', 0.2, h - 0.1, 0, Math.min(w, l) * 0.26)
  } else crate(b, far, w, h, l, { seed, color: kraft(seed) })
}

/**
 * A hole that a paw has made in a wall, looking towards +z: ragged card bent
 * outward, darkness behind it and marks of claws all round.
 */
export function pawHole(b: Bag, far: boolean, r: number, seed: number) {
  b.kind = KIND.plain
  const n = 17
  const rim: P2[] = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const k = r * (0.82 + 0.3 * hash(seed + i * 1.3))
    return [Math.cos(a) * k, Math.max(0.03, r * 0.92 + Math.sin(a) * k)]
  })
  card(b, '#0c0807', upright(0, 0, 0.03), rim, { thick: 0.02, folded: true })
  if (far) return
  b.kind = KIND.cardboard
  rim.forEach(([x, y], i) => {
    const [p, q] = rim[(i + 1) % n]
    if (y < 0.1 && q < 0.1) return
    // Torn flaps that stand up from the rim.
    const l = Math.hypot(p - x, q - y)
    const u: V3 = [(p - x) / l, (q - y) / l, 0]
    const out: V3 = [u[1], -u[0], 0]
    const lift = 0.5 + 0.7 * hash(seed + i * 7)
    const v: V3 = [
      out[0] * Math.cos(lift),
      out[1] * Math.cos(lift),
      Math.sin(lift),
    ]
    const long = 0.24 + 0.4 * hash(seed + i * 5)
    card(
      b,
      kraft(seed),
      { o: [x, y, 0.05], u, v },
      [
        [0, 0],
        [l, 0],
        [l * (0.55 + 0.3 * hash(i)), long],
        [l * 0.2, long * 0.7],
      ],
      { thick: 0.09 },
    )
  })
  scratches(b, r * 1.5, 1.9, seed)
  scratches(b, -r * 1.6, 1.5, seed + 4)
}

/**
 * A strip of card high above an open doorway, from wall to wall. Somebody with
 * claws has torn its lower edge.
 */
export function gate(
  b: Bag,
  far: boolean,
  w: number,
  y: number,
  h: number,
  seed: number,
) {
  const n = far ? 8 : 26
  const line: P2[] = [
    [w / 2, h],
    [w * 0.3, h + 0.7],
    [-w * 0.3, h + 0.7],
    [-w / 2, h],
  ]
  for (let i = 0; i <= n; i++) {
    const u = i / n
    // High in the middle, where she passes, with teeth all along.
    const up = 0.75 * Math.sin(u * Math.PI) ** 0.7
    line.push([
      (u - 0.5) * w,
      up + (i % 2 ? 0.3 : 0) * (0.4 + 0.8 * hash(seed + i)),
    ])
  }
  card(b, kraft(seed), upright(0, y, 0.16), line, { thick: 0.32 })
  if (far) return
  for (const turn of [0, Math.PI]) {
    const s = turn ? -1 : 1
    for (const k of [-1, 1]) {
      const f = upright(k * w * 0.4, y + h * 0.72, s * 0.175, turn)
      print(b, f, '#5a3a24', 0.34)
    }
  }
}

/** The print of a paw, `r` big. */
export function print(b: Bag, f: Frame, color: string, r: number) {
  b.kind = KIND.plain
  const dab = (x: number, y: number, rx: number, ry: number) =>
    card(b, color, f, ring(x * r, y * r, rx * r, ry * r, 16), {
      thick: 0.02,
      folded: true,
    })
  dab(0, -0.25, 0.75, 0.6)
  dab(-0.95, 0.4, 0.28, 0.36)
  dab(-0.35, 0.82, 0.29, 0.38)
  dab(0.35, 0.82, 0.29, 0.38)
  dab(0.95, 0.4, 0.28, 0.36)
}

/** Four lines that claws draw on card. */
export function scratches(b: Bag, x: number, y: number, seed: number) {
  b.kind = KIND.plain
  for (let i = 0; i < 4; i++) {
    const l = 0.75 + 0.35 * hash(seed + i)
    const f = upright(x + i * 0.17, y + 0.1 * hash(seed + i * 3), 0.03)
    const lean = 0.22
    card(
      b,
      '#5b3a1f',
      f,
      [
        [0, 0],
        [0.055, l * 0.5],
        [lean, l],
        [lean - 0.05, l],
        [-0.02, l * 0.5],
      ],
      { thick: 0.02, folded: true },
    )
    card(
      b,
      '#edcfa0',
      { ...f, o: [f.o[0] + 0.06, f.o[1], f.o[2]] },
      [
        [0, 0],
        [0.03, l * 0.5],
        [lean, l],
        [-0.005, l * 0.5],
      ],
      { thick: 0.02, folded: true },
    )
  }
}

/** Paper rings in a chain, from p to q. */
export function chain(
  b: Bag,
  line: readonly V3[],
  tones: readonly string[],
  size = 0.2,
) {
  b.kind = KIND.plain
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i], line[i + 1]]
    const mid = [0, 1, 2].map((k) => (p[k] + q[k]) / 2)
    const d = [0, 1, 2].map((k) => q[k] - p[k])
    const l = Math.hypot(...d)
    const u = d.map((v) => (v / l) * (l * 0.68)) as unknown as V3
    // Every other ring stands across the one before.
    const flat = Math.hypot(d[0], d[2]) || 1
    const w: V3 =
      i % 2 ? [0, size, 0] : [(-d[2] / flat) * size, 0, (d[0] / flat) * size]
    const loop = Array.from({ length: 11 }, (_, k): V3 => {
      const a = (k / 10) * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      return [
        mid[0] + u[0] * c + w[0] * s,
        mid[1] + u[1] * c + w[1] * s,
        mid[2] + u[2] * c + w[2] * s,
      ]
    })
    pipe(b, tones[i % tones.length], loop, 0.05, 4)
  }
}

/** Tape on the floor along a line, in dashes. */
export function dashes(
  b: Bag,
  p: P2,
  q: P2,
  wide: number,
  tones: readonly string[],
  y = 0.03,
  long = 0.9,
) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1])
  const n = Math.max(1, Math.round(l / long))
  const at = (u: number): V3 => [
    p[0] + (q[0] - p[0]) * u,
    y,
    p[1] + (q[1] - p[1]) * u,
  ]
  for (let i = 0; i < n; i++) {
    const c = tones[i % tones.length]
    if (c)
      tape(b, at(i / n), at((i + 1) / n), [0, 1, 0], wide, c, i, [false, false])
  }
}

export { lying }
