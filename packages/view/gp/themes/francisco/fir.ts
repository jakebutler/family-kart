import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, pipe } from '../../shapes'
import type { Model } from '../../stamps'
import type { P3 } from './draw'

/** Fir, berries and ribbon: whatever the city hangs up for Christmas. */

export const BULBS = ['#ff4a3a', '#ffc83a', '#4fe08a', '#4ab8ff', '#ff7ad0']
export const FIR = ['#2b7d48', '#1f6a3c', '#3c9658', '#358a50']
const CLOTH = '#d8283a'

/** A twig: a stem with two rows of flat needles that point to its tip. */
function twig(b: Bag, from: P3, to: P3, up: P3, wide: number, rows: number) {
  const go = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
  const long = Math.hypot(go[0], go[1], go[2])
  const [ax, ay, az] = go.map((v) => v / long)
  // Across the twig, in the plane that faces `up`.
  let [sx, sy, sz] = [
    ay * up[2] - az * up[1],
    az * up[0] - ax * up[2],
    ax * up[1] - ay * up[0],
  ]
  const k = Math.hypot(sx, sy, sz) || 1
  ;[sx, sy, sz] = [sx / k, sy / k, sz / k]
  const at = (u: number, side: number, lift: number): P3 => [
    from[0] + go[0] * u + sx * side + up[0] * lift,
    from[1] + go[1] * u + sy * side + up[1] * lift,
    from[2] + go[2] * u + sz * side + up[2] * lift,
  ]
  const hue = ink(FIR[Math.floor(hash(from[0] * 9 + from[1] * 5) * 4)]).clone()
  const tip = hue.clone().offsetHSL(0.01, 0.04, 0.12)
  const put = (p: P3, c: typeof hue, lean: number) =>
    b.put(
      p[0],
      p[1],
      p[2],
      up[0] + sx * lean,
      up[1] + sy * lean,
      up[2] + sz * lean,
      0,
      c,
    )
  for (let i = 0; i < rows; i++) {
    const u = (i + 0.2) / rows
    const w = wide * (1 - 0.55 * u) * (0.85 + 0.3 * hash(i * 7 + from[0]))
    const thick = (0.62 / rows) * (1 + 0.4 * u)
    for (const side of [-1, 1]) {
      const a = put(at(u, 0, 0.012), hue, 0)
      const c = put(at(u + thick, 0, 0.012), hue, 0)
      const d = put(at(u + 0.3 + thick * 0.5, side * w, 0.03 * i), tip, side)
      b.sheet(a, c, d)
    }
  }
}

/** Fir on a ring with berries, bulbs and a bow of cloth. It faces +z. */
export const wreathed: Model = {
  key: 'japantown wreath',
  size: 1.6,
  hues: [CLOTH],
  reach: [16, 60, 400],
  draw(b, level) {
    b.kind = KIND.leaf
    const turns = [30, 16, 10][level]
    pipe(
      b,
      FIR[1],
      Array.from({ length: turns + 2 }, (_, i): P3 => {
        const a = (i / turns) * Math.PI * 2
        return [Math.cos(a), Math.sin(a), 0]
      }),
      [0.1, 0.17, 0.27][level],
      [8, 6, 4][level],
    )
    b.kind = KIND.foliage
    // Twigs lie round it like the feathers of a bird, all the same way.
    const around = [26, 17, 0][level]
    const rows = level ? 3 : 7
    for (let i = 0; i < around; i++)
      for (let k = 0; k < 7; k++) {
        const a = ((i + k * 0.37) / around) * Math.PI * 2
        const v = ((k - 3) / 3) * 1.6 + (hash(i * 5 + k) - 0.5) * 0.6
        const [c, s] = [Math.cos(a), Math.sin(a)]
        const [out, front] = [Math.sin(v), Math.cos(v)]
        const up: P3 = [c * out, s * out, front]
        const r = 1 + out * 0.13
        const lift = 0.09
        const wild = hash(i + k * 9)
        const turn = 0.26 + 0.14 * wild
        const far = r + out * (0.16 + 0.16 * wild)
        twig(
          b,
          [c * r, s * r, front * lift],
          [
            Math.cos(a + turn) * far,
            Math.sin(a + turn) * far,
            front * (lift + 0.1 + 0.12 * wild),
          ],
          up,
          level ? 0.2 : 0.13,
          rows,
        )
      }
    if (level < 2) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.31
        const r = 1 + (hash(i * 3) - 0.5) * 0.16
        const [x, y] = [Math.cos(a) * r, Math.sin(a) * r]
        if (i % 2) {
          b.kind = KIND.gloss
          for (let k = 0; k < 3; k++) {
            const w = (k / 3) * Math.PI * 2 + i
            ball(
              b,
              '#e23030',
              x + Math.cos(w) * 0.055,
              y + Math.sin(w) * 0.055,
              0.27,
              0.05,
              0.05,
              10,
              7,
            )
          }
        } else {
          b.kind = KIND.plain
          b.glow = 0.42
          ball(b, BULBS[(i / 2) % 5], x, y, 0.27, 0.085, 0.085, 14, 9)
          b.glow = 0
        }
      }
    }
    bow(b, 0, -1.02, 0.3, 0.62, level)
    b.kind = KIND.plain
  },
}

/** A ribbon along `path`, `wide` across, with folds. `out` is its good side. */
function ribbon(b: Bag, path: readonly P3[], wide: (u: number) => P3) {
  const n = path.length - 1
  const c = ink('#ffffff')
  let last: [number, number, number] | null = null
  for (let i = 0; i <= n; i++) {
    const p = path[i]
    const [q0, q1] = [path[Math.max(0, i - 1)], path[Math.min(n, i + 1)]]
    const w = wide(i / n)
    const t = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]]
    const nor = [
      t[1] * w[2] - t[2] * w[1],
      t[2] * w[0] - t[0] * w[2],
      t[0] * w[1] - t[1] * w[0],
    ]
    const l = Math.hypot(nor[0], nor[1], nor[2]) || 1
    const [x, y, z] = nor.map((v) => v / l)
    // Hollow along its middle, as a ribbon with wire in its edges.
    const row = [-1, 0, 1].map((k) =>
      b.put(
        p[0] + w[0] * k - (k ? 0 : x * 0.035),
        p[1] + w[1] * k - (k ? 0 : y * 0.035),
        p[2] + w[2] * k - (k ? 0 : z * 0.035),
        x - w[0] * k * 2.4,
        y - w[1] * k * 2.4,
        z - w[2] * k * 2.4,
        0,
        c,
        k ? 1 : 0.82,
      ),
    ) as [number, number, number]
    if (last)
      for (const k of [0, 1]) {
        b.sheet(last[k], last[k + 1], row[k])
        b.sheet(last[k + 1], row[k + 1], row[k])
      }
    last = row
  }
}

/** A bow with two loops, two tails and a knot, in the colour of slot 1. */
export function bow(
  b: Bag,
  x: number,
  y: number,
  z: number,
  r: number,
  level = 0,
) {
  b.kind = KIND.fabric
  b.slot = 1
  const n = [14, 7, 4][level]
  const at = (px: number, py: number, pz: number): P3 => [
    x + px * r,
    y + py * r,
    z + pz * r,
  ]
  for (const side of [-1, 1]) {
    // A loop goes out in front and comes back behind.
    ribbon(
      b,
      Array.from({ length: n + 1 }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        const out = (1 - Math.cos(a)) / 2
        return at(
          side * (0.08 + out * 1.02),
          0.12 * out + Math.sin(out * 3) * 0.1,
          Math.sin(a) * 0.34 * (0.4 + out) + 0.05,
        )
      }),
      (u) => {
        const out = Math.sin(u * Math.PI)
        const w = (0.12 + 0.32 * out) * r
        return [-side * w * 0.24, w, 0]
      },
    )
    // Its tail hangs, waves and ends in a point.
    ribbon(
      b,
      Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n
        return at(
          side * (0.06 + 0.5 * u + 0.09 * Math.sin(u * 7)),
          -0.1 - 1.5 * u,
          0.06 + 0.14 * Math.sin(u * 6 + side),
        )
      }),
      (u) => {
        const w = (0.1 + 0.15 * Math.min(1, u * 2.5)) * r
        return [w, side * w * 0.42 * u, 0]
      },
    )
  }
  b.lump(
    '#ffffff',
    x,
    y + 0.02 * r,
    z + 0.12 * r,
    r * 0.17,
    r * 0.2,
    r * 0.15,
    5,
    2,
  )
  b.slot = 0
  b.kind = KIND.plain
}

export const wreath = (b: Bag, x: number, y: number, z: number, r: number) =>
  b.stamp(wreathed, { x, y, z, size: r })

/** A tuft of a garland, about a metre long. Twigs all round, along +x. */
const tuft: Model = {
  key: 'japantown garland',
  size: 0.8,
  hues: [],
  reach: [14, 50, 260],
  draw(b, level) {
    b.kind = KIND.leaf
    const thick = [0.07, 0.12, 0.2][level]
    b.tube(FIR[1], -0.5, 0, 0, thick, 0.5, 0, 0, thick, [7, 5, 4][level], false)
    b.kind = KIND.foliage
    const n = [34, 13, 0][level]
    for (let i = 0; i < n; i++) {
      const v = i * 2.4
      const x = -0.5 + (i / n) * 0.95
      const [c, s] = [Math.cos(v), Math.sin(v)]
      twig(
        b,
        [x, c * 0.06, s * 0.06],
        [x + 0.26, c * 0.3, s * 0.3],
        [-0.3, c, s],
        level ? 0.18 : 0.12,
        level ? 3 : 6,
      )
    }
    b.kind = KIND.plain
  },
}

const lamp: Model = {
  key: 'japantown bulb',
  size: 0.6,
  hues: [BULBS[0]],
  reach: [18, 60, 260],
  draw(b, level) {
    b.slot = 1
    b.glow = 0.85
    ball(b, '#ffffff', 0, 0, 0, 0.5, 0.62, [14, 8, 5][level], [9, 5, 3][level])
    b.glow = 0
    b.slot = 0
    if (level < 2)
      b.tube('#1c3a2c', 0, 0.5, 0, 0.22, 0, 0.8, 0, 0.2, level ? 5 : 9)
  },
}

/** One round bulb, `size` metres across. */
export const bulb = (b: Bag, p: P3, size: number, color: string) =>
  b.stamp(lamp, { x: p[0], y: p[1], z: p[2], size, hues: [color] })

/** A garland of fir along a path in the plane of x and y, with bulbs. */
export function swag(b: Bag, path: readonly P3[], r = 0.3, bulbs = 0.3) {
  for (let i = 0; i + 1 < path.length; i++) {
    const [p, q] = [path[i], path[i + 1]]
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]]
    const long = Math.hypot(dx, dy)
    b.stamp(tuft, {
      x: (p[0] + q[0]) / 2,
      y: (p[1] + q[1]) / 2,
      z: (p[2] + q[2]) / 2,
      lean: Math.atan2(dy, dx),
      size: [long * 1.05, r / 0.27, r / 0.27],
    })
    if (bulbs)
      bulb(b, [p[0], p[1] - r * 0.5, p[2] + r * 0.9], bulbs, BULBS[i % 5])
  }
}
