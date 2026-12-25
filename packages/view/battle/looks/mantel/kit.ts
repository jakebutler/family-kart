import * as T from 'three'
import { type Bag, clamp, hash, ink, KIND, noise2 } from '../../../gp/mesh'
import { ball, lathe, pipe } from '../../../gp/shapes'

/** Brushes for a village of painted porcelain, and for the room around it. */

export type V3 = readonly [number, number, number]
type Hue = string | ((u: number, v: number) => string | T.Color)

export const GOLD = '#e2a93c'
export const SNOW = '#f4f8ff'
export const BLUE = '#cfdff6'
/** Lamplight behind a pane. */
export const GLOW = '#ffc65c'
export const BULBS = ['#ff3b30', '#ffc21f', '#24d06a', '#3a8dff', '#ff5fb8']

const PI = Math.PI
export const mix = (a: number, b: number, u: number) => a + (b - a) * u
export const smooth = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
/** -1 to 1. */
export const jit = (n: number) => hash(n) * 2 - 1

/** The same colour, a little lighter or darker: `by` from -1 to 1. */
export function tone(c: string, by: number, warm = 0) {
  const o = new T.Color().copy(ink(c))
  if (by > 0) o.lerp(new T.Color(1, 1, 1), by)
  else o.multiplyScalar(1 + by)
  if (warm) o.lerp(new T.Color(1, 0.55, 0.2), warm)
  return `#${o.getHexString()}`
}
export function blend(a: string, b: string, u: number) {
  const o = new T.Color().copy(ink(a)).lerp(ink(b), clamp(u, 0, 1))
  return `#${o.getHexString()}`
}

/** Draws with this surface, and lays it down again. */
export function as(b: Bag, kind: number, draw: () => void) {
  const old = b.kind
  b.kind = kind
  draw()
  b.kind = old
}
export function lit(b: Bag, glow: number, draw: () => void) {
  const old = b.glow
  b.glow = glow
  draw()
  b.glow = old
}

/**
 * A curved skin of `nu` by `nv` cells. Its front is where u to the right and v
 * away from the eye look up. With `cells` each cell has one flat colour.
 */
export function skin(
  b: Bag,
  nu: number,
  nv: number,
  at: (u: number, v: number) => V3,
  hue: Hue,
  opts: { cells?: boolean; flip?: boolean; shade?: number } = {},
) {
  const { cells = false, flip = false, shade = 1 } = opts
  const of = (u: number, v: number) => {
    const c = typeof hue === 'string' ? hue : hue(u, v)
    return typeof c === 'string' ? ink(c) : c
  }
  const face = (a: number, c: number, d: number, e: number) =>
    flip ? b.quad(c, a, e, d) : b.quad(a, c, d, e)
  if (cells) {
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const c = of((i + 0.5) / nu, (j + 0.5) / nv)
        const v = [
          [i, j],
          [i + 1, j],
          [i, j + 1],
          [i + 1, j + 1],
        ].map(([p, q]) => b.vert(...at(p / nu, q / nv), c, shade))
        face(v[0], v[1], v[2], v[3])
      }
    return
  }
  const base = b.corners
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++)
      b.vert(...at(i / nu, j / nv), of(i / nu, j / nv), shade)
  const w = nu + 1
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const p = base + j * w + i
      face(p, p + 1, p + w, p + w + 1)
    }
}

/** How many cells for something this wide: fewer from afar. */
export const cut = (b: Bag, n: number, least = 2) =>
  Math.max(least, Math.round(n * (b.fine ? 0.4 + 0.6 * b.fine : 0.34)))

/** A sheet of paint in the plane of x and y that looks towards +z. */
export function card(
  b: Bag,
  color: Hue,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  nu = 1,
  nv = 1,
  cells = false,
) {
  skin(b, nu, nv, (u, v) => [x + (u - 0.5) * w, y + (v - 0.5) * h, z], color, {
    cells,
  })
}

/** A ring that lies flat, or that stands facing z. */
export function ring(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
  thick: number,
  up = false,
  sides = 28,
  from = 0,
  to = 1,
) {
  const n = b.fine ? sides : Math.max(8, sides >> 1)
  pipe(
    b,
    color,
    Array.from({ length: n + 1 }, (_, i): V3 => {
      const a = mix(from, to, i / n) * PI * 2
      const c = Math.cos(a) * r
      const s = Math.sin(a) * r
      return up ? [x + c, y + s, z] : [x + c, y, z + s]
    }),
    thick,
    8,
  )
}

/** Snow that lies on a roof with two slopes, soft and thick, ridge along z. */
export function snowRoof(
  b: Bag,
  y: number,
  w: number,
  d: number,
  rise: number,
  over: number,
  thick: number,
  seed: number,
) {
  const half = w / 2 + over
  const drop = (rise / (w / 2)) * over
  const long = d + over * 2 + 0.1
  as(b, KIND.snow, () => {
    b.crease = 80
    const nu = cut(b, Math.min(24, long * 3), 4)
    const nv = cut(b, 18, 6)
    skin(
      b,
      nu,
      nv,
      (u, v) => {
        // From the eave on the left over the ridge to the one on the right.
        const s = v * 2 - 1
        const a = Math.abs(s)
        const rag =
          0.92 +
          0.09 *
            (noise2(u * long * 0.9 + seed, Math.sign(s) * 9 + 20) - 0.5) *
            2
        const end = Math.abs(u * 2 - 1)
        const lip = Math.sqrt(Math.max(0, 1 - ((a - 0.93) / 0.075) ** 2))
        const fall = a > 0.93 ? lip : 1
        const side = end > 0.94 ? Math.sqrt(1 - ((end - 0.94) / 0.062) ** 2) : 1
        const puff =
          0.75 + 0.5 * noise2(u * long * 0.55 + seed * 3, s * half * 0.6 + 40)
        const lift = thick * puff * fall * (side || 0)
        const x = s * half * rag
        const ridge = Math.sqrt(x * x + 0.05)
        return [
          x + Math.sign(s) * lift * 0.35 * a,
          y + rise - (ridge * (rise + drop)) / half + lift + 0.03,
          (u - 0.5) * long,
        ]
      },
      (u, v) => (noise2(u * 9 + seed, v * 7) > 0.56 ? BLUE : SNOW),
    )
    b.crease = undefined
  })
}

/** A cushion of snow on something level. */
export function snowPad(
  b: Bag,
  x: number,
  y: number,
  z: number,
  rx: number,
  rz: number,
  h: number,
  seed = 0,
  round = 3.2,
) {
  as(b, KIND.snow, () => {
    b.crease = 85
    const n = cut(b, 14, 5)
    skin(
      b,
      n,
      n,
      (u, v) => {
        const p = u * 2 - 1
        const q = 1 - v * 2
        const k = (Math.abs(p) ** round + Math.abs(q) ** round) ** (1 / round)
        const up = Math.max(0, 1 - Math.min(1, k) ** 4)
        return [
          x + p * rx,
          y + h * up * (0.8 + 0.4 * noise2(p * 2 + seed, q * 2 + 7)) - 0.02,
          z + q * rz,
        ]
      },
      SNOW,
    )
    b.crease = undefined
  })
}

/** A bank of snow that lies along a line, higher in the middle. */
export function drift(
  b: Bag,
  path: readonly V3[],
  wide: number,
  high: number,
  seed = 0,
) {
  const n = path.length - 1
  as(b, KIND.snow, () => {
    skin(
      b,
      cut(b, n * 3, n),
      cut(b, 8, 4),
      (u, v) => {
        const f = Math.min(n - 1e-6, u * n)
        const i = Math.floor(f)
        const [p, q] = [path[i], path[i + 1]]
        const [dx, dz] = [q[0] - p[0], q[2] - p[2]]
        const l = Math.hypot(dx, dz) || 1
        const s = v * 2 - 1
        const tip = Math.sin(clamp(u, 0, 1) * PI) ** 0.4
        const h =
          high * tip * (1 - s * s) * (0.65 + 0.7 * noise2(f * 1.3 + seed, 3))
        const w = wide * (0.8 + 0.4 * noise2(f * 0.9 + seed, 9)) * s * tip
        return [
          mix(p[0], q[0], f - i) + (dz / l) * w,
          mix(p[1], q[1], f - i) + h - 0.03,
          mix(p[2], q[2], f - i) - (dx / l) * w,
        ]
      },
      SNOW,
    )
  })
}

export function icicles(
  b: Bag,
  x0: number,
  x1: number,
  y: number,
  z: number,
  n: number,
  long: number,
  seed: number,
  along: 'x' | 'z' = 'x',
) {
  as(b, KIND.gloss, () => {
    for (let i = 0; i < n; i++) {
      const p = mix(x0, x1, (i + 0.5 + jit(seed + i) * 0.35) / n)
      const l = long * (0.35 + 0.65 * hash(seed + i * 3.7))
      const [x, q] = along === 'x' ? [p, z] : [z, p]
      b.tube('#dcefff', x, y, q, long * 0.075, x, y - l, q, 0.004, 5, false)
    }
  })
}

/** A string of small lights on a wire, with bulbs that glow. */
export function string(
  b: Bag,
  path: readonly V3[],
  gap: number,
  size: number,
  hues: readonly string[] = BULBS,
  wire = '#1d3a2a',
  /** Where a kart may fly by: round bulbs with a cap and a highlight. */
  by = false,
) {
  // There are thousands of them, and each is a point of light.
  const { fine } = b
  if (!by) b.fine = fine * (size < 0.2 ? 0.45 : 0.8)
  // Bulbs as large as a kart show their shape from anywhere.
  const round = fine || size > 1
  if (round) pipe(b, wire, path, size * 0.16, 4)
  let left = gap / 2
  let k = 0
  for (let i = 0; i + 1 < path.length; i++) {
    const [p, q] = [path[i], path[i + 1]]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
    while (left < l) {
      const u = left / l
      const c = hues[k++ % hues.length]
      const [x, y, z] = [0, 1, 2].map((n) => mix(p[n], q[n], u))
      if (by && fine) {
        const top = y - size * 0.7
        as(b, KIND.gloss, () => {
          lit(b, 0.62, () => ball(b, c, x, top, z, size, size * 1.45, 16, 11))
          b.tube(
            GOLD,
            x,
            top + size * 1.2,
            z,
            size * 0.5,
            x,
            y + size,
            z,
            size * 0.42,
            9,
          )
        })
      } else
        lit(b, 1, () => {
          if (round) ball(b, c, x, y - size * 0.7, z, size, size * 1.45, 6, 4)
          else
            b.box(c, x, y - size * 0.7, z, size * 1.7, size * 2.2, size * 1.7)
        })
      left += round ? gap : gap * 2.5
    }
    left -= l
  }
  b.fine = fine
}

/** Points along an arc of a circle that lies flat. */
export const arcOf = (
  x: number,
  y: number,
  z: number,
  r: number,
  a0: number,
  a1: number,
  n: number,
): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = mix(a0, a1, i / n)
    return [x + Math.sin(a) * r, y, z - Math.cos(a) * r] as const
  })

/** A cable between two points that sags. */
export const sagged = (p: V3, q: V3, sag: number, n = 8): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n
    return [
      mix(p[0], q[0], u),
      mix(p[1], q[1], u) - sag * 4 * u * (1 - u),
      mix(p[2], q[2], u),
    ] as const
  })

const d3 = new T.Vector3()
const u3 = new T.Vector3()
const w3 = new T.Vector3()
/** A few needles or leaves that spread from a point along (dx, dy, dz). */
export function sprig(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  long: number,
  seed: number,
  many = 6,
  wide = 0.1,
  spread = 0.7,
) {
  d3.set(dx, dy, dz).normalize()
  u3.set(0, 1, 0)
  if (Math.abs(d3.y) > 0.85) u3.set(1, 0, 0)
  u3.cross(d3).normalize()
  w3.crossVectors(d3, u3)
  const n = b.fine ? many : Math.max(2, many >> 1)
  const fat = b.fine ? wide : wide * 1.8
  for (let i = 0; i < n; i++) {
    const a = seed * 7 + (i / n) * PI * 2 + jit(seed + i) * 0.4
    const s = spread * (0.55 + 0.6 * hash(seed + i * 2.3)) * (i ? 1 : 0.15)
    const l = long * (0.75 + 0.4 * hash(seed * 3 + i))
    const c = Math.cos(a) * s
    const e = Math.sin(a) * s
    const t = [
      d3.x + u3.x * c + w3.x * e,
      d3.y + u3.y * c + w3.y * e,
      d3.z + u3.z * c + w3.z * e,
    ]
    // Across the leaf: around the stem.
    const sx = (-u3.x * Math.sin(a) + w3.x * Math.cos(a)) * fat * long
    const sy = (-u3.y * Math.sin(a) + w3.y * Math.cos(a)) * fat * long
    const sz = (-u3.z * Math.sin(a) + w3.z * Math.cos(a)) * fat * long
    const k = ink(color)
    const foot = b.vert(x, y, z, k, 0.55)
    const m = 0.45
    const p = b.vert(
      x + t[0] * l * m + sx,
      y + t[1] * l * m + sy,
      z + t[2] * l * m + sz,
      k,
      0.85,
    )
    const q = b.vert(
      x + t[0] * l * m - sx,
      y + t[1] * l * m - sy,
      z + t[2] * l * m - sz,
      k,
      0.85,
    )
    const tip = b.vert(x + t[0] * l, y + t[1] * l, z + t[2] * l, k, 1.2)
    b.tri(foot, p, tip)
    b.tri(foot, tip, q)
    b.tri(foot, tip, p)
    b.tri(foot, q, tip)
  }
}

/** A rope of fir, with bulbs and berries if asked. */
export function garland(
  b: Bag,
  path: readonly V3[],
  thick: number,
  seed: number,
  opts: { berries?: boolean; step?: number; greens?: readonly string[] } = {},
) {
  const {
    berries = false,
    step = thick * 0.55,
    greens = ['#1f5f3a', '#2c7a48', '#3d9258', '#17502f'],
  } = opts
  const old = b.kind
  b.kind = KIND.leaf
  b.sway = 0.004
  if (b.fine) pipe(b, '#20402a', path, thick * 0.2, 5)
  let left = 0
  let k = 0
  const gap = b.fine ? step : step * 2.6
  for (let i = 0; i + 1 < path.length; i++) {
    const [p, q] = [path[i], path[i + 1]]
    const [dx, dy, dz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
    const l = Math.hypot(dx, dy, dz)
    while (left < l) {
      const u = left / l
      const s = seed + k++
      const a = k * 2.4
      // Out from the rope, and along it.
      const ox = Math.cos(a) * 0.9
      const oy = Math.sin(a) * 0.9
      sprig(
        b,
        greens[k % greens.length],
        p[0] + dx * u,
        p[1] + dy * u,
        p[2] + dz * u,
        dx / l + ox * (Math.abs(dz) / l + 0.25),
        dy / l + oy,
        dz / l + ox * (Math.abs(dx) / l + 0.25),
        thick * (0.85 + 0.4 * hash(s)),
        s,
        7,
        0.085,
        0.75,
      )
      left += gap
    }
    left -= l
  }
  b.sway = 0
  if (berries && b.fine)
    as(b, KIND.gloss, () => {
      let n = 0
      for (let i = 0; i + 1 < path.length; i++)
        for (const u of [0.3, 0.8]) {
          if (hash(seed + n++ * 5) < 0.35) continue
          for (let j = 0; j < 3; j++)
            ball(
              b,
              '#d3202c',
              mix(path[i][0], path[i + 1][0], u) + jit(n + j) * thick * 0.3,
              mix(path[i][1], path[i + 1][1], u) +
                thick * (0.32 + 0.2 * jit(n * 3 + j)),
              mix(path[i][2], path[i + 1][2], u) + jit(n * 7 + j) * thick * 0.4,
              thick * 0.13,
              undefined,
              6,
              4,
            )
        }
    })
  b.kind = old
}

/** A bow of ribbon, facing z. */
export function bow(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
  tails = true,
) {
  as(b, KIND.gloss, () => {
    const n = cut(b, 14, 6)
    for (const s of [-1, 1]) {
      // A loop: a band that goes out and comes back.
      skin(
        b,
        n,
        2,
        (u, v) => {
          const a = u * PI * 2
          const out = (1 - Math.cos(a)) * 0.5 * r
          return [
            x + s * out,
            y + Math.sin(a) * r * 0.34 * (0.35 + out / r) + r * 0.1 * (out / r),
            z + (v - 0.5) * r * (0.34 + 0.2 * (out / r)) + r * 0.1,
          ]
        },
        color,
        { flip: s < 0 },
      )
      skin(
        b,
        n,
        2,
        (u, v) => {
          const a = u * PI * 2
          const out = (1 - Math.cos(a)) * 0.5 * r
          return [
            x + s * out * 0.99,
            y + Math.sin(a) * r * 0.32 * (0.35 + out / r) + r * 0.1 * (out / r),
            z + (v - 0.5) * r * (0.34 + 0.2 * (out / r)) + r * 0.1,
          ]
        },
        tone(color, -0.35),
        { flip: s > 0 },
      )
      if (tails)
        for (const back of [false, true])
          skin(
            b,
            2,
            cut(b, 8, 3),
            (u, v) => [
              x +
                s * r * (0.12 + 0.55 * v + 0.05 * Math.sin(v * 9)) +
                (u - 0.5) * r * 0.3,
              y - r * 1.25 * v,
              z + r * (0.12 + 0.07 * Math.sin(v * 8 + s)),
            ],
            tone(color, back ? -0.3 : -0.06),
            { flip: !back },
          )
    }
    ball(b, tone(color, -0.1), x, y, z + r * 0.14, r * 0.2, r * 0.19, 10, 6)
  })
}

/** A glass bauble with a gilded cap. */
export function bauble(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
  band?: string,
) {
  as(b, KIND.gloss, () => {
    if (band && b.fine)
      ball(
        b,
        (row) =>
          row === 4 || row === 6 ? band : row === 5 ? '#fff6dc' : color,
        x,
        y,
        z,
        r,
        r,
        18,
        11,
      )
    else ball(b, color, x, y, z, r, r, 10, 6)
    if (!b.fine) return
    lathe(
      b,
      GOLD,
      x,
      y + r * 0.94,
      z,
      [
        [r * 0.24, 0],
        [r * 0.24, r * 0.2],
        [r * 0.1, r * 0.24],
        [0, r * 0.24],
      ],
      9,
    )
  })
}

/** Turns whatever was drawn since `from` into something lit by lamplight. */
export function bathe(
  b: Bag,
  from: number,
  light: (x: number, y: number, z: number) => number,
) {
  const { raw: pos } = b.pos
  const { raw: fx } = b.fx
  for (let i = from; i < b.corners; i++) {
    const at = i * 4 + 3
    if (fx[at] > 0) continue
    const g = light(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
    if (g > 0.01) fx[at] = 0.5 + Math.min(1, g) / 2
  }
}

/** Paints light and shade into whatever was drawn since `from`. */
export function shade(
  b: Bag,
  from: number,
  light: (x: number, y: number, z: number) => V3,
) {
  const { raw: pos } = b.pos
  const { raw: fx } = b.fx
  const { raw: col } = b.col
  for (let i = from; i < b.corners; i++) {
    if (fx[i * 4 + 3] > 0) continue
    const [r, g, c] = light(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
    col[i * 3] *= r
    col[i * 3 + 1] *= g
    col[i * 3 + 2] *= c
  }
}

/** A pane with light behind it, in a frame. Looks towards +z. */
export function pane(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  seed: number,
  opts: {
    frame?: string
    glow?: string
    bars?: [number, number]
    arch?: boolean
    sill?: boolean
    snow?: boolean
  } = {},
) {
  const {
    frame = '#fffaf0',
    glow = GLOW,
    bars = [2, 2],
    arch = false,
    sill = true,
    snow = true,
  } = opts
  b.phase = 0.1 + 0.02 * (Math.floor(seed) % 5)
  as(b, KIND.glass, () => {
    if (arch && !far) {
      const n = cut(b, 12, 6)
      const c = ink(glow)
      const r = w / 2
      const mid = b.vert(x, y + h / 2 - r, z, c, 1.1)
      const v = Array.from({ length: n + 1 }, (_, i) => {
        const a = (i / n) * PI
        return b.vert(
          x + Math.cos(a) * r,
          y + h / 2 - r + Math.sin(a) * r,
          z,
          c,
        )
      })
      for (let i = 0; i < n; i++) b.tri(mid, v[i], v[i + 1])
      card(b, glow, x, y - r / 2, z, w, h - r)
    } else card(b, glow, x, y, z, w, h)
  })
  b.phase = 0
  if (far) return
  as(b, KIND.gloss, () => {
    const t = Math.min(w, h) * 0.11
    if (arch) {
      const r = w / 2 + t / 2
      pipe(
        b,
        frame,
        [
          [x - r, y - h / 2, z + 0.02],
          [x - r, y + h / 2 - w / 2, z + 0.02],
          ...Array.from({ length: 9 }, (_, i): V3 => {
            const a = PI - ((i + 1) / 10) * PI
            return [
              x + Math.cos(a) * r,
              y + h / 2 - w / 2 + Math.sin(a) * r,
              z + 0.02,
            ]
          }),
          [x + r, y + h / 2 - w / 2, z + 0.02],
          [x + r, y - h / 2, z + 0.02],
        ],
        t * 0.62,
        6,
      )
    } else {
      for (const s of [-1, 1]) {
        b.box(frame, x + (s * (w + t)) / 2, y, z + 0.03, t, h + 2 * t, 0.1)
        b.box(frame, x, y + (s * (h + t)) / 2, z + 0.03, w, t, 0.1)
      }
    }
    for (let i = 1; i < bars[0]; i++)
      b.box(frame, x + (i / bars[0] - 0.5) * w, y, z + 0.02, t * 0.4, h, 0.05)
    for (let i = 1; i < bars[1]; i++)
      b.box(frame, x, y + (i / bars[1] - 0.5) * h, z + 0.02, w, t * 0.4, 0.05)
    if (sill) b.box(frame, x, y - h / 2 - t, z + 0.08, w + 3 * t, t * 0.9, 0.22)
  })
  if (sill && snow) {
    const { fine } = b
    b.fine = fine * 0.45
    snowPad(b, x, y - h / 2 - t2(w, h), z + 0.1, w * 0.56, 0.11, 0.1, seed)
    b.fine = fine
  }
}
const t2 = (w: number, h: number) => Math.min(w, h) * 0.06

/** A lantern on a post, for the village. */
export function lantern(b: Bag, far: boolean, high: number, color = '#24352f') {
  as(b, KIND.gloss, () => {
    lathe(
      b,
      color,
      0,
      0,
      0,
      [
        [0.22, 0],
        [0.2, 0.18],
        [0.1, 0.34],
        [0.075, 0.5],
        [0.06, high * 0.62],
        [0.1, high * 0.64],
        [0.05, high * 0.68],
        [0.045, high],
      ],
      8,
    )
    lathe(
      b,
      color,
      0,
      high,
      0,
      [
        [0.05, 0],
        [0.17, 0.06],
        [0.17, 0.1],
      ],
      6,
    )
    lathe(
      b,
      color,
      0,
      high + 0.5,
      0,
      [
        [0.25, 0],
        [0.13, 0.16],
        [0.04, 0.22],
        [0.04, 0.3],
        [0, 0.33],
      ],
      6,
    )
    if (!far)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2
        b.tube(
          color,
          Math.cos(a) * 0.17,
          high + 0.08,
          Math.sin(a) * 0.17,
          0.012,
          Math.cos(a) * 0.23,
          high + 0.52,
          Math.sin(a) * 0.23,
          0.012,
          4,
          false,
        )
      }
  })
  lit(b, 1, () => ball(b, '#ffb43c', 0, high + 0.28, 0, 0.13, 0.18, 8, 6))
  snowPad(b, 0, high + 0.68, 0, 0.2, 0.2, 0.12, high)
}

/** A fir as a carver would make it: whorls of drooping boughs under snow. */
export function pine(
  b: Bag,
  far: boolean,
  tall: number,
  wide: number,
  seed: number,
  snow = 0.7,
  greens: readonly [string, string, string] = ['#14483a', '#1f6a4c', '#3f936a'],
  lights = false,
) {
  as(b, KIND.wood, () =>
    b.tube(
      '#5d3f2a',
      0,
      -0.2,
      0,
      wide * 0.13,
      0,
      tall * 0.4,
      0,
      wide * 0.07,
      7,
    ),
  )
  const tiers = far ? 5 : 9
  const boughs = far ? 7 : 13
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    const y = tall * (0.13 + 0.8 * u ** 0.92)
    const r = wide * (1 - u) ** 0.85 * (0.94 + 0.12 * hash(seed + i)) + 0.12
    const drop = r * (0.34 + 0.1 * hash(seed * 2 + i))
    const rise = Math.min(tall - y, (tall / tiers) * 1.9)
    const n = Math.max(5, Math.round(boughs * (1 - u * 0.45)))
    const turn = seed + i * 1.1
    // Each bough is a tongue: a rib down its middle and a ragged edge.
    for (let k = 0; k < n; k++) {
      const a = turn + (k / n) * PI * 2
      const lean = 0.84 + 0.3 * hash(seed + i * 13 + k)
      const w = ((PI * r) / n) * 1.22
      const cos = Math.cos(a)
      const sin = Math.sin(a)
      const steps = far ? 2 : 4
      const put = (
        s: number,
        side: number,
        up: number,
        c: string,
        k: number,
      ) => {
        const out = r * lean * s
        const h = y + rise * Math.max(0, 1 - s) ** 1.5 - drop * s * s + up
        const q = side * w * Math.sin(PI * (0.12 + 0.72 * s)) ** 0.8
        b.sway = 0.02 + 0.05 * s
        return b.vert(cos * out - sin * q, h, sin * out + cos * q, ink(c), k)
      }
      b.phase = hash(seed + i + k)
      b.kind = KIND.leaf
      let old: number[] | null = null
      for (let j = 0; j <= steps; j++) {
        const s = 0.06 + (0.94 * j) / steps
        const edge = j === steps ? 0.2 : 1
        const c = blend(greens[1], greens[2], s)
        const row = [
          put(s, -edge, -w * 0.32, greens[0], 0.8),
          put(s, 0, w * 0.08, c, 1.05),
          put(s, edge, -w * 0.32, greens[0], 0.8),
        ]
        if (old) {
          b.idx.push(old[0], row[1], row[0], old[0], old[1], row[1])
          b.idx.push(old[1], row[2], row[1], old[1], old[2], row[2])
          if (!far) {
            b.idx.push(old[0], row[0], row[1], old[0], row[1], old[1])
            b.idx.push(old[1], row[1], row[2], old[1], row[2], old[2])
          }
        }
        old = row
      }
      if (hash(seed * 5 + i * 7 + k) < snow) {
        // Snow lies along the bough and hangs over its end.
        b.kind = KIND.snow
        const m = far ? 1 : 3
        let last: number[] | null = null
        for (let j = 0; j <= m; j++) {
          const s = 0.4 + (0.6 * j) / m
          const f = j === m ? 0.08 : j ? 0.42 : 0.2
          const row = [
            put(s, -f, -w * 0.14, BLUE, 1),
            put(s, 0, w * (j === m ? 0.1 : 0.3), SNOW, 1.04),
            put(s, f, -w * 0.14, BLUE, 1),
          ]
          if (last) {
            b.idx.push(last[0], row[1], row[0], last[0], last[1], row[1])
            b.idx.push(last[1], row[2], row[1], last[1], last[2], row[2])
          }
          last = row
        }
      }
      if (lights && !far && hash(seed * 11 + i * 5 + k) < 0.55) {
        b.sway = 0
        b.kind = KIND.plain
        const out = r * lean
        const c = BULBS[(i * 3 + k) % 5]
        lit(b, 1, () =>
          ball(b, c, cos * out, y - drop + 0.02, sin * out, 0.075, 0.1, 6, 4),
        )
      }
    }
  }
  b.sway = 0
  b.phase = 0
  b.kind = KIND.plain
}

export { ball, lathe, pipe }
