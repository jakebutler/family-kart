// Shapes that several places on this course use.
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, plate } from '../../shapes'
import { PLANTS } from '../../foliage'
import { face } from './draw'
import { CHALK, GOLD, INK, RED, TERRACOTTA } from './palette'

const { sin, cos, PI, max, hypot } = Math
export const BULBS = ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4']
const TILE = ['#c4552f', '#cf6238', '#b84c2a']

/** A roof with four slopes, its ridge along the longer side. */
export function hip(
  b: Bag,
  far: boolean,
  x: number,
  z: number,
  w: number,
  d: number,
  y: number,
  rise: number,
  tones: readonly string[] = TILE,
) {
  const turned = d > w
  const a = (turned ? d : w) / 2 + 1.2
  const c = (turned ? w : d) / 2 + 1.2
  const ridge = a - c
  const rows = far ? 1 : 5
  const from = b.pos.length
  b.kind = KIND.roof
  const at = (u: number, lift = 0) => ({
    a: a + (ridge - a) * u,
    c: c * (1 - u),
    y: y + rise * u + lift,
  })
  type Ring = ReturnType<typeof at>
  const band = (p: Ring, q: Ring, tone: string) => {
    const corners = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ]
    corners.forEach(([i, k], n) => {
      const [j, m] = corners[(n + 1) % 4]
      face(
        b,
        tone,
        [i * p.a, p.y, k * p.c],
        [j * p.a, p.y, m * p.c],
        [i * q.a, q.y, k * q.c],
        [j * q.a, q.y, m * q.c],
      )
    })
  }
  const lip = far ? 0 : 0.14
  for (let r = 0; r < rows; r++) {
    band(at(r / rows, lip), at((r + 1) / rows), tones[r % tones.length])
    if (lip) band(at(r / rows), at(r / rows, lip), '#93391f')
  }
  b.kind = KIND.plain
  b.box('#f3dcb4', 0, y - 0.1, 0, a * 2, 0.3, c * 2)
  if (!far)
    b.tube(
      '#b84c2a',
      -ridge,
      y + rise + 0.05,
      0,
      0.2,
      ridge,
      y + rise + 0.05,
      0,
      0.2,
      7,
    )
  b.rework(from, (v) =>
    turned ? v.set(x + v.z, v.y, z - v.x) : v.set(x + v.x, v.y, z + v.z),
  )
}

/** A window with lamplight behind it, on a wall that faces +z. */
export function glazing(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  flowers = true,
) {
  b.kind = KIND.gloss
  b.box(CHALK, x, y, z, w + 0.36, h + 0.36, 0.24)
  b.kind = KIND.glass
  b.phase = hash(x * 3 + y)
  b.box('#ffd98a', x, y, z + 0.08, w, h, 0.2)
  b.phase = 0
  b.kind = KIND.gloss
  if (!far) {
    b.box(CHALK, x, y, z + 0.18, 0.1, h, 0.08)
    b.box(CHALK, x, y, z + 0.18, w, 0.1, 0.08)
    b.box(CHALK, x, y - h / 2 - 0.24, z + 0.24, w + 0.7, 0.14, 0.5)
  }
  b.kind = KIND.plain
  if (far || !flowers) return
  b.box(TERRACOTTA, x, y - h / 2 - 0.46, z + 0.5, w + 0.2, 0.36, 0.5)
  for (let i = 0; i < 5; i++)
    b.stamp(PLANTS.flowers, {
      x: x - w / 2 + (w * (i + 0.5)) / 5,
      y: y - h / 2 - 0.3,
      z: z + 0.5,
      size: 0.9,
      turn: i,
    })
}

/** A row of bulbs by somebody who was called to dinner. */
export function crooked(
  b: Bag,
  far: boolean,
  x0: number,
  x1: number,
  y: number,
  z: number,
  seed: number,
  size = 0.2,
) {
  const n = Math.round(Math.abs(x1 - x0) / (far ? 1.8 : 0.8))
  let old: readonly [number, number, number] | null = null
  b.kind = KIND.bulb
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const drop =
      Math.abs(sin(u * PI * 3.5 + seed)) *
      (0.2 + hash(seed + Math.floor(u * 3.5)) * 0.6)
    const loose = max(0, u - 0.9) * 16
    const p = [x0 + (x1 - x0) * Math.min(u, 0.94), y - drop - loose, z] as const
    if (old && !far) {
      b.kind = KIND.plain
      b.tube('#24543c', ...old, 0.03, ...p, 0.03, 3, false)
      b.kind = KIND.bulb
    }
    old = p
    b.glow = 0.9
    b.phase = hash(i + seed) * 0.49
    const s = far ? size * 1.6 : size
    ball(b, BULBS[i % 5], p[0], p[1] - s * 0.7, z, s, s * 1.3, 6, 4)
    b.glow = b.phase = 0
  }
  b.kind = KIND.plain
}

/** Black pentagons on white. */
export function soccerBall(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  b.kind = KIND.gloss
  ball(b, '#ffffff', x, y, z, r, undefined, far ? 10 : 32, far ? 6 : 18)
  const phi = (1 + Math.sqrt(5)) / 2
  const c = ink('#20263a')
  const seam = ink('#c3c8d4')
  // Corners of an icosahedron are the middles of the black patches.
  const mids: [number, number, number][] = []
  for (const [p, q] of [
    [1, phi],
    [-1, phi],
    [1, -phi],
    [-1, -phi],
  ])
    mids.push([0, p, q], [p, q, 0], [q, 0, p])
  const unit = 1 / hypot(1, phi)
  for (const [i, j, m] of mids) {
    const [ux, uy, uz] = [i * unit, j * unit, m * unit]
    // The nearest neighbour gives a corner its way.
    const near = mids.find(([a, e, f]) => {
      const d = (a * i + e * j + f * m) * unit * unit
      return d > 0.4 && d < 0.5
    })!
    const d = (near[0] * i + near[1] * j + near[2] * m) * unit * unit
    let [tx, ty, tz] = [
      near[0] * unit - ux * d,
      near[1] * unit - uy * d,
      near[2] * unit - uz * d,
    ]
    const tl = hypot(tx, ty, tz)
    ;[tx, ty, tz] = [tx / tl, ty / tl, tz / tl]
    const [bx, by, bz] = [
      uy * tz - uz * ty,
      uz * tx - ux * tz,
      ux * ty - uy * tx,
    ]
    const at = (a: number, out: number, lift: number, hue = c) => {
      const [p, q] = [cos(a) * out, sin(a) * out]
      const v = [
        ux + tx * p + bx * q,
        uy + ty * p + by * q,
        uz + tz * p + bz * q,
      ]
      const l = (r * lift) / hypot(v[0], v[1], v[2])
      return b.vert(x + v[0] * l, y + v[1] * l, z + v[2] * l, hue)
    }
    const hub = at(0, 0, 1.012)
    const n = far ? 5 : 10
    // Inner ring too, so that the patch follows the ball.
    const mid = Array.from({ length: n }, (_, k) =>
      at((k / n) * PI * 2, 0.2 * (k % 2 && !far ? 0.84 : 1), 1.012),
    )
    const rim = Array.from({ length: n }, (_, k) =>
      at((k / n) * PI * 2, 0.38 * (k % 2 && !far ? 0.82 : 1), 1.008),
    )
    for (let k = 0; k < n; k++) {
      const e = (k + 1) % n
      b.tri(hub, mid[k], mid[e])
      b.quad(rim[k], rim[e], mid[k], mid[e])
    }
    if (far) continue
    // Seams run from each corner to the next patch.
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * PI * 2
      const w = 0.035
      const v = [
        at(a - w, 0.38, 1.009, seam),
        at(a + w, 0.38, 1.009, seam),
        at(a - w * 0.6, 0.68, 1.009, seam),
        at(a + w * 0.6, 0.68, 1.009, seam),
      ]
      b.quad(v[0], v[1], v[2], v[3])
    }
  }
  b.kind = KIND.plain
}

/** Two seams of red stitches on white leather. */
export function baseball(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  b.kind = KIND.peel
  ball(b, '#fffaf0', x, y, z, r, undefined, far ? 8 : 24, far ? 5 : 14)
  b.kind = KIND.fabric
  const n = far ? 14 : 34
  for (let i = 0; i < n; i++) {
    const t = (i / n) * PI * 2
    // The curve on a ball that looks like a seam.
    const at = (q: number) => {
      const v = [
        0.75 * cos(q) + 0.25 * cos(3 * q),
        0.75 * sin(q) - 0.25 * sin(3 * q),
        0.866 * sin(2 * q),
      ]
      const l = (r * 1.004) / hypot(v[0], v[1], v[2])
      return [x + v[0] * l, y + v[1] * l, z + v[2] * l] as const
    }
    const p = at(t)
    const q = at(t + (PI * 2) / n)
    b.tube(RED, ...p, r * 0.03, ...q, r * 0.03, 4, false)
    if (far) continue
    // A stitch across, shaped like a V.
    const m = [(p[0] - x) / r, (p[1] - y) / r, (p[2] - z) / r]
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
    const dl = hypot(...d)
    const s = [
      (m[1] * d[2] - m[2] * d[1]) / dl,
      (m[2] * d[0] - m[0] * d[2]) / dl,
      (m[0] * d[1] - m[1] * d[0]) / dl,
    ]
    for (const e of [-1, 1])
      b.tube(
        RED,
        p[0],
        p[1],
        p[2],
        r * 0.026,
        p[0] + s[0] * e * r * 0.17 - d[0] * 0.7,
        p[1] + s[1] * e * r * 0.17 - d[1] * 0.7,
        p[2] + s[2] * e * r * 0.17 - d[2] * 0.7,
        r * 0.02,
        3,
      )
  }
  b.kind = KIND.plain
}

/** The duck of all ducks. About 4 m high, faces +z. */
export function rubberDuck(b: Bag, far: boolean) {
  const n = far ? 9 : 26
  b.kind = KIND.gloss
  ball(b, '#ffd22e', 0, 1.2, 0, 1.7, 1.25, n, far ? 5 : 14)
  ball(b, '#ffd22e', 0, 1.7, -1.35, 0.9, 0.62, n, far ? 4 : 9)
  b.cone('#ffd22e', 0, 1.6, -1.7, 0.62, 1.4, far ? 6 : 12)
  ball(b, '#ffd22e', 0, 2.95, 0.7, 1.08, undefined, n, far ? 5 : 13)
  for (const s of [-1, 1])
    ball(
      b,
      '#ffc414',
      s * 1.45,
      1.45,
      -0.2,
      0.5,
      0.72,
      far ? 6 : 14,
      far ? 4 : 9,
    )
  plate(
    b,
    '#ff8a2e',
    [
      [-0.55, 2.7],
      [-0.3, 2.95],
      [0, 3.02],
      [0.3, 2.95],
      [0.55, 2.7],
      [0.3, 2.58],
      [0, 2.54],
      [-0.3, 2.58],
    ],
    1.5,
    2.36,
  )
  for (const x of [-0.46, 0.46]) {
    ball(b, '#ffffff', x, 3.24, 1.5, 0.25, 0.3, 10, 7)
    ball(b, INK, x, 3.24, 1.66, 0.15, 0.2, 9, 6)
  }
  b.kind = KIND.plain
  void GOLD
}
