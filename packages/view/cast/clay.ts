import * as T from 'three'
import { partDetail } from '../geometry'

/**
 * The modelling kit for drivers and their karts. Shapes have smooth normals, so
 * fur and paintwork look round, and creases stay crisp.
 */

export type Hue = string | T.Color
/** A colour, or one for each corner of a shape. */
export type Paint = Hue | ((x: number, y: number, z: number) => Hue)
export type Turn = { x?: number; y?: number; z?: number }
type Triple = [number, number, number]

const tones = new Map<string, T.Color>()
/** A shared colour. Never write to the result. */
export function tone(c: Hue) {
  if (typeof c !== 'string') return c
  let hit = tones.get(c)
  if (!hit) tones.set(c, (hit = new T.Color(c)))
  return hit
}

/** A colour part of the way from one to another. */
export const mix = (a: Hue, b: Hue, u: number) =>
  new T.Color().copy(tone(a)).lerp(tone(b), Math.max(0, Math.min(1, u)))

/** 0 below `a`, 1 above `b`, and smooth between them. */
export function rise(a: number, b: number, v: number) {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

/** Shapes smaller than this are left out of the simpler models. */
const SMALLEST = [0, 0.042, 0.13]

type Mould = { at: number[]; idx: number[] }
const globes = new Map<number, Mould>()
/** A unit sphere of so many slices and rows. */
function globe(cols: number, rows: number) {
  const key = cols * 100 + rows
  let hit = globes.get(key)
  if (hit) return hit
  const at = [0, 1, 0]
  const idx: number[] = []
  for (let r = 1; r < rows; r++) {
    const v = (r / rows) * Math.PI
    for (let c = 0; c < cols; c++) {
      const u = (c / cols) * Math.PI * 2
      at.push(Math.sin(v) * Math.sin(u), Math.cos(v), Math.sin(v) * Math.cos(u))
    }
  }
  at.push(0, -1, 0)
  const last = at.length / 3 - 1
  const ring = (r: number, c: number) => 1 + (r - 1) * cols + (c % cols)
  for (let c = 0; c < cols; c++) {
    idx.push(0, ring(1, c), ring(1, c + 1))
    for (let r = 1; r < rows - 1; r++)
      idx.push(
        ring(r, c),
        ring(r + 1, c),
        ring(r + 1, c + 1),
        ring(r, c),
        ring(r + 1, c + 1),
        ring(r, c + 1),
      )
    idx.push(last, ring(rows - 1, c + 1), ring(rows - 1, c))
  }
  globes.set(key, (hit = { at, idx }))
  return hit
}

/** Sides that a round shape of size 1 would have, at each level of detail. */
const ROUND = [22, 15, 10.5]
/**
 * How many sides make a shape of this size look round. The gap between a circle
 * and its corners grows with the size and shrinks with the square of the
 * corners, so this keeps it below a pixel for a head as well as for a button.
 */
function grain(r: number, least = 5) {
  const level = partDetail()
  return Math.max(
    level ? Math.min(least, 5 - level + 1) : least,
    Math.min(16, Math.round(ROUND[level] * Math.sqrt(r))),
  )
}

const p3 = new T.Vector3()
const n3 = new T.Vector3()
const e3 = new T.Euler()
const q4 = new T.Quaternion()
const s3 = new T.Vector3()

/** One station of a skin: its middle, half its width and half its depth. */
export type Rib = [x: number, y: number, z: number, w: number, d?: number]
export type SkinOpts = {
  /** Which way the width of a rib goes. */
  across?: Triple
  /** 2 is an ellipse, more is squarer. */
  square?: number
  /** Bends the edges of each rib forward, like a leaf. */
  cup?: number
  sides?: number
  /** How many ribs to draw, at full detail. */
  steps?: number
  /** Leaves the ends open. */
  open?: boolean
  /** Goes straight from one rib to the next. */
  straight?: boolean
}
/** Paint for a skin: by how far along it is, and by its angle and place. */
export type SkinPaint =
  | Hue
  | readonly Hue[]
  | ((along: number, angle: number, x: number, y: number, z: number) => Hue)

/** A lump of clay for one joint, or a pen that adds to it from elsewhere. */
export class Clay {
  constructor(
    readonly pos: number[] = [],
    readonly nor: number[] = [],
    readonly col: number[] = [],
    readonly idx: number[] = [],
    private frame = new T.Matrix4(),
    /** Gives each face one colour, instead of blending from corner to corner. */
    private sharp = false,
  ) {
    this.normal = new T.Matrix3().getNormalMatrix(frame)
    this.flipped = frame.determinant() < 0
    this.size = frame.getMaxScaleOnAxis()
  }

  private normal: T.Matrix3
  private flipped: boolean
  private size: number

  /** A pen that is moved, turned and scaled. */
  at(
    x: number,
    y: number,
    z: number,
    turn: Turn = {},
    scale: number | Triple = 1,
  ) {
    const [a, b, c] = typeof scale === 'number' ? [scale, scale, scale] : scale
    const m = new T.Matrix4().compose(
      p3.set(x, y, z),
      q4.setFromEuler(e3.set(turn.x ?? 0, turn.y ?? 0, turn.z ?? 0, 'XYZ')),
      s3.set(a, b, c),
    )
    return this.pen(m.premultiply(this.frame), this.sharp)
  }

  private pen(frame: T.Matrix4, sharp: boolean) {
    return new Clay(this.pos, this.nor, this.col, this.idx, frame, sharp)
  }

  /** A pen whose colours meet at a hard edge. */
  get crisp() {
    return this.pen(this.frame, true)
  }

  /** Draws the same on both sides. `s` is 1 on the right and -1 on the left. */
  both(draw: (pen: Clay, s: number) => void) {
    draw(this, 1)
    draw(this.at(0, 0, 0, {}, [-1, 1, 1]), -1)
    return this
  }

  private tiny(r: number) {
    return r * this.size < SMALLEST[partDetail()]
  }

  private put(
    at: ArrayLike<number>,
    nor: ArrayLike<number>,
    idx: ArrayLike<number>,
    paint: (i: number) => T.Color,
  ) {
    const v = new Map<number, number>()
    const add = (i: number, c: T.Color) => {
      const key = this.sharp ? i * 0x1000000 + c.getHex() : i
      let n = v.get(key)
      if (n !== undefined) return n
      n = this.pos.length / 3
      v.set(key, n)
      p3.fromArray(at as number[], i * 3).applyMatrix4(this.frame)
      n3.fromArray(nor as number[], i * 3)
        .applyMatrix3(this.normal)
        .normalize()
      this.pos.push(p3.x, p3.y, p3.z)
      this.nor.push(n3.x, n3.y, n3.z)
      this.col.push(c.r, c.g, c.b)
      return n
    }
    const b = this.flipped ? 2 : 1
    let face: T.Color | null = null
    for (let i = 0; i < idx.length; i += 3) {
      const corners = [idx[i], idx[i + b], idx[i + 3 - b]]
      if (this.sharp) {
        // Both halves of a square take the colour of most of its corners.
        const twin = i % 6 === 3 && idx[i] === idx[i - 3]
        if (!twin || !face) {
          const four = idx[i + 3] === idx[i] ? [idx[i + 5]] : []
          const votes = [...corners, ...four].map(paint)
          const count = (c: T.Color) => votes.filter((o) => o.equals(c)).length
          face = votes.reduce((x, y) => (count(y) > count(x) ? y : x))
        }
      }
      for (const k of corners) this.idx.push(add(k, face ?? paint(k)))
    }
    return this
  }

  /** An egg. Its paint is told where on a ball of size 1 each corner is. */
  ball(
    c: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    turn?: Turn,
    fine = 1,
  ): Clay {
    const r = Math.max(w, h, d)
    if (this.tiny(r)) return this
    if (turn) {
      this.at(x, y, z, turn).ball(c, 0, 0, 0, w, h, d, undefined, fine)
      return this
    }
    const cols = Math.max(
      fine > 0.5 && !partDetail() ? 5 : 4,
      Math.round(grain(r * this.size) * fine),
    )
    const { at, idx } = globe(cols, cols < 5 ? 2 : Math.round(cols * 0.63))
    const pos: number[] = []
    const nor: number[] = []
    for (let i = 0; i < at.length; i += 3) {
      pos.push(x + at[i] * w, y + at[i + 1] * h, z + at[i + 2] * d)
      nor.push(at[i] / w, at[i + 1] / h, at[i + 2] / d)
    }
    return this.put(pos, nor, idx, (i) =>
      tone(
        typeof c === 'function'
          ? c(at[i * 3], at[i * 3 + 1], at[i * 3 + 2])
          : c,
      ),
    )
  }

  /**
   * The top of an egg, down to `low` on a ball of size 1. It is a hat with some
   * room for a head from afar, unless it is `snug`.
   */
  dome(
    c: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    low = 0,
    turn?: Turn,
    snug = false,
  ): Clay {
    const r = Math.max(w, h, d)
    if (this.tiny(r)) return this
    const cols = grain(r * this.size, 6)
    // With few corners a hat gets flat sides, and the head would poke through.
    const room =
      snug || !partDetail() ? 1 : 0.2 + 0.8 / Math.cos(Math.PI / cols)
    const pen = this.at(x, y, z, turn, room)
    const end = Math.acos(low)
    const rows = Math.max(2, Math.round((cols * end) / 5.4))
    const unit = [0, 1, 0]
    const idx: number[] = []
    for (let i = 1; i <= rows; i++)
      for (let k = 0; k < cols; k++) {
        const v = (i / rows) * end
        const u = (k / cols) * Math.PI * 2
        unit.push(
          Math.sin(v) * Math.sin(u),
          Math.cos(v),
          Math.sin(v) * Math.cos(u),
        )
        const l = (k + 1) % cols
        const [a, b] = [1 + (i - 1) * cols + k, 1 + (i - 1) * cols + l]
        if (i === 1) idx.push(0, a, b)
        else idx.push(a - cols, a, b, a - cols, b, b - cols)
      }
    const at = unit.map((v, i) => v * [w, h, d][i % 3])
    const nor = unit.map((v, i) => v / [w, h, d][i % 3])
    return pen.put(at, nor, idx, (i) =>
      tone(
        typeof c === 'function'
          ? c(unit[i * 3], unit[i * 3 + 1], unit[i * 3 + 2])
          : c,
      ),
    )
  }

  /** A smooth skin over ribs: tails, ears, scarves, sleeves and bonnets. */
  skin(c: SkinPaint, ribs: readonly Rib[], opts: SkinOpts = {}): this {
    const level = partDetail()
    let most = 0
    let span = 0
    ribs.forEach((r, i) => {
      most = Math.max(most, r[3], r[4] ?? r[3])
      if (i)
        span += Math.hypot(
          r[0] - ribs[i - 1][0],
          r[1] - ribs[i - 1][1],
          r[2] - ribs[i - 1][2],
        )
    })
    if (this.tiny(Math.max(most, span / 2))) return this
    const { square = 2, cup = 0, open, straight } = opts
    const sides = Math.max(
      square > 2 ? 8 : 4,
      opts.sides
        ? Math.round(opts.sides * [1, 0.68, 0.42][level])
        : grain(most * this.size, 6),
    )
    const gaps = ribs.length - 1
    const steps = straight
      ? gaps
      : Math.max(
          Math.min(gaps, level === 2 ? 2 : 3),
          Math.round((opts.steps ?? gaps * 2) * [1, 0.6, 0.34][level]),
        )
    // Ribs along a smooth curve through the given ones.
    const row = (u: number) => {
      const f = u * gaps
      const i = Math.min(gaps - 1, Math.floor(f))
      const t = f - i
      const at = (k: number, j: number) => {
        const r = ribs[Math.max(0, Math.min(gaps, k))]
        return j === 4 ? (r[4] ?? r[3]) : (r[j] as number)
      }
      return [0, 1, 2, 3, 4].map((j) => {
        const [a, b, d, e] = [
          at(i - 1, j),
          at(i, j),
          at(i + 1, j),
          at(i + 2, j),
        ]
        if (straight) return b + (d - b) * t
        const v =
          b +
          0.5 *
            t *
            (d -
              a +
              t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)))
        return j > 2 ? Math.max(0, v) : v
      })
    }
    const rows = Array.from({ length: steps + 1 }, (_, i) => row(i / steps))
    const wide = new T.Vector3(...(opts.across ?? [1, 0, 0]))
    const along = new T.Vector3()
    const side = new T.Vector3()
    const deep = new T.Vector3()
    const at: number[] = []
    rows.forEach((r, i) => {
      const a = rows[Math.max(0, i - 1)]
      const b = rows[Math.min(steps, i + 1)]
      along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      side.copy(wide).addScaledVector(along, -wide.dot(along))
      if (side.lengthSq() < 1e-5) side.set(0, 0, 1)
      side.normalize()
      deep.crossVectors(along, side)
      for (let k = 0; k < sides; k++) {
        const t = ((k + 0.5 * +(square > 2)) / sides) * Math.PI * 2
        const pow = (v: number) =>
          Math.sign(v) * Math.pow(Math.abs(v), 2 / square)
        const u = pow(Math.cos(t)) * r[3]
        const v = pow(Math.sin(t)) * r[4] + (cup * (u * u)) / (r[3] || 1)
        at.push(
          r[0] + side.x * u + deep.x * v,
          r[1] + side.y * u + deep.y * v,
          r[2] + side.z * u + deep.z * v,
        )
      }
    })
    const spot = (i: number, k: number) => i * sides + ((k + sides) % sides)
    const nor: number[] = []
    const du = new T.Vector3()
    const dv = new T.Vector3()
    const get = (i: number, k: number, out: T.Vector3) =>
      out.fromArray(at, spot(i, k) * 3)
    for (let i = 0; i <= steps; i++)
      for (let k = 0; k < sides; k++) {
        get(Math.min(steps, i + 1), k, du).sub(get(Math.max(0, i - 1), k, p3))
        get(i, k + 1, dv).sub(get(i, k - 1, p3))
        // At a point the ring has no size, so look one rib back.
        if (dv.lengthSq() < 1e-8) {
          const j = i ? i - 1 : 1
          get(j, k + 1, dv).sub(get(j, k - 1, p3))
        }
        n3.crossVectors(du, dv).normalize()
        nor.push(-n3.x, -n3.y, -n3.z)
      }
    const idx: number[] = []
    for (let i = 0; i < steps; i++)
      for (let k = 0; k < sides; k++) {
        const [a, b] = [spot(i, k), spot(i, k + 1)]
        const [d, e] = [spot(i + 1, k), spot(i + 1, k + 1)]
        if (rows[i][3] > 1e-4 || rows[i][4] > 1e-4) idx.push(a, b, e)
        if (rows[i + 1][3] > 1e-4 || rows[i + 1][4] > 1e-4) idx.push(a, e, d)
      }
    const colour = (i: number) => {
      const u = Math.floor(i / sides) / steps
      if (typeof c === 'string' || c instanceof T.Color) return tone(c)
      if (typeof c === 'function')
        return tone(
          c(
            u,
            ((i % sides) / sides) * Math.PI * 2,
            at[i * 3],
            at[i * 3 + 1],
            at[i * 3 + 2],
          ),
        )
      const f = u * (c.length - 1)
      const k = Math.min(c.length - 2, Math.floor(f))
      return c.length < 2 ? tone(c[0]) : mix(c[k], c[k + 1], f - k)
    }
    this.put(at, nor, idx, colour)
    if (open) return this
    for (const end of [0, steps]) {
      if (rows[end][3] < 0.012 && rows[end][4] < 0.012) continue
      const from = end * sides * 3
      const ring = at.slice(from, from + sides * 3)
      const [a, b] = [rows[end], rows[end ? steps - 1 : 1]]
      along.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize()
      const flat = ring.map((_, i) => along.getComponent(i % 3))
      const fan: number[] = []
      for (let k = 1; k < sides - 1; k++)
        fan.push(0, end ? k : k + 1, end ? k + 1 : k)
      this.put(ring, flat, fan, (i) => colour(end * sides + i))
    }
    return this
  }

  /** A straight tapered rod. */
  rod(
    c: SkinPaint,
    [x0, y0, z0]: Triple,
    [x1, y1, z1]: Triple,
    r0: number,
    r1 = r0,
    sides?: number,
  ) {
    const up = Math.abs(x1 - x0) > Math.abs(y1 - y0) + Math.abs(z1 - z0)
    return this.skin(
      c,
      [
        [x0, y0, z0, r0],
        [x1, y1, z1, r1],
      ],
      { straight: true, sides, across: up ? [0, 0, 1] : [1, 0, 0] },
    )
  }

  /**
   * Turned on a lathe about the y axis: [radius, height] from the bottom to the
   * top. Corners sharper than about 35 degrees stay sharp.
   */
  lathe(
    c: Hue | readonly Hue[],
    x: number,
    y: number,
    z: number,
    line: readonly [number, number][],
    turn?: Turn,
    sides?: number,
  ): Clay {
    const most = Math.max(...line.map((p) => p[0]))
    if (this.tiny(Math.max(most, (line.at(-1)![1] - line[0][1]) / 2)))
      return this
    if (turn) {
      this.at(x, y, z, turn).lathe(c, 0, 0, 0, line, undefined, sides)
      return this
    }
    const n = sides
      ? Math.max(4, Math.round(sides * [1, 0.66, 0.42][partDetail()]))
      : grain(most * this.size, 8)
    const at: number[] = []
    const nor: number[] = []
    const idx: number[] = []
    const own: Hue[] = []
    const slope = (i: number) => {
      const [a, b] = [line[i], line[i + 1]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [(b[1] - a[1]) / len, (a[0] - b[0]) / len]
    }
    const ring = (p: readonly [number, number], s: number[], paint: Hue) => {
      const from = at.length / 3
      for (let k = 0; k < n; k++) {
        const t = (k / n) * Math.PI * 2
        at.push(x + Math.sin(t) * p[0], y + p[1], z + Math.cos(t) * p[0])
        nor.push(Math.sin(t) * s[0], s[1], Math.cos(t) * s[0])
        own.push(paint)
      }
      return from
    }
    for (let i = 0; i + 1 < line.length; i++) {
      const s = slope(i)
      // Blend with the neighbour where the line bends gently.
      const blend = (j: number) => {
        if (j < 0 || j + 1 >= line.length) return s
        const o = slope(j)
        if (o[0] * s[0] + o[1] * s[1] < 0.8) return s
        const len = Math.hypot(o[0] + s[0], o[1] + s[1])
        return [(o[0] + s[0]) / len, (o[1] + s[1]) / len]
      }
      const paint =
        typeof c === 'string' || c instanceof T.Color
          ? c
          : c[Math.min(i, c.length - 1)]
      const a = ring(line[i], blend(i - 1), paint)
      const b = ring(line[i + 1], blend(i + 1), paint)
      for (let k = 0; k < n; k++) {
        const l = (k + 1) % n
        if (line[i][0] > 1e-4) idx.push(a + k, a + l, b + l)
        if (line[i + 1][0] > 1e-4) idx.push(a + k, b + l, b + k)
      }
    }
    return this.put(at, nor, idx, (i) => tone(own[i]))
  }

  /** A wheel or a coin: its axis along x, y or z. */
  disc(
    c: Hue,
    x: number,
    y: number,
    z: number,
    r: number,
    len: number,
    axis: 'x' | 'y' | 'z' = 'z',
    edge = 0,
    sides?: number,
  ) {
    const h = len / 2
    const e = partDetail() === 2 ? 0 : edge
    const line: [number, number][] = e
      ? [
          [0, -h],
          [r - e, -h],
          [r, -h + e],
          [r, h - e],
          [r - e, h],
          [0, h],
        ]
      : [
          [0, -h],
          [r, -h],
          [r, h],
          [0, h],
        ]
    const turn =
      axis === 'x'
        ? { z: -Math.PI / 2 }
        : axis === 'z'
          ? { x: Math.PI / 2 }
          : undefined
    return this.lathe(c, x, y, z, line, turn, sides)
  }

  /** A ring. It lies flat unless turned. */
  hoop(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    thick: number,
    turn?: Turn,
    arc = Math.PI * 2,
    flat = 1,
  ): Clay {
    if (this.tiny(r) || thick * this.size < [0, 0.012, 0.045][partDetail()])
      return this
    const pen = this.at(x, y, z, turn)
    const round = grain(r * this.size, 8) + 2
    const n = Math.max(3, Math.round((round * arc) / (Math.PI * 2)))
    const m = [thick * this.size > 0.06 ? 6 : 5, 4, 3][partDetail()]
    const at: number[] = []
    const nor: number[] = []
    const idx: number[] = []
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * arc
      for (let k = 0; k < m; k++) {
        const a = (k / m) * Math.PI * 2
        const out = r + Math.cos(a) * thick
        at.push(
          Math.sin(t) * out,
          Math.sin(a) * thick * flat,
          Math.cos(t) * out,
        )
        nor.push(
          Math.sin(t) * Math.cos(a),
          Math.sin(a) / flat,
          Math.cos(t) * Math.cos(a),
        )
        const l = (k + 1) % m
        if (i < n) {
          const [p, q] = [i * m + k, i * m + l]
          idx.push(p, p + m, q + m, p, q + m, q)
        }
      }
    }
    return pen.put(at, nor, idx, () => tone(c))
  }

  /** A box with its edges cut. `top` narrows it upward: across and along. */
  soft(
    c: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.05,
    turn?: Turn,
    top: [number, number] = [1, 1],
  ): Clay {
    if (this.tiny(Math.hypot(w, h, d) / 2)) return this
    if (turn) {
      this.at(x, y, z, turn).soft(c, 0, 0, 0, w, h, d, r, undefined, top)
      return this
    }
    const half = [w / 2, h / 2, d / 2]
    const cut = partDetail() === 2 ? 0 : Math.min(r, w / 2.2, h / 2.2, d / 2.2)
    const at: number[] = []
    const nor: number[] = []
    const unit: number[] = []
    const sign = (corner: number, k: number) => (corner & (1 << k) ? 1 : -1)
    // Each corner has one vertex on each of its three faces.
    for (let corner = 0; corner < 8; corner++)
      for (let axis = 0; axis < 3; axis++) {
        const p = [0, 1, 2].map(
          (k) => sign(corner, k) * (half[k] - (k === axis ? 0 : cut)),
        )
        const u = p[1] / h + 0.5
        const [sx, sz] = [1 + (top[0] - 1) * u, 1 + (top[1] - 1) * u]
        at.push(x + p[0] * sx, y + p[1], z + p[2] * sz)
        unit.push(p[0] / half[0], p[1] / half[1], p[2] / half[2])
        // Leaning sides face up a little.
        const lean = axis === 0 ? (1 - top[0]) * w : (1 - top[1]) * d
        const n = [0, 0, 0]
        n[axis] = sign(corner, axis)
        if (axis !== 1) n[1] = lean / 2 / h
        nor.push(...n)
      }
    const idx: number[] = []
    const v = (corner: number, axis: number) => corner * 3 + axis
    const face = (a: number, b: number, e: number, out: number[]) => {
      const g = (i: number, k: number) => at[i * 3 + k]
      const u = [0, 1, 2].map((k) => g(b, k) - g(a, k))
      const t = [0, 1, 2].map((k) => g(e, k) - g(a, k))
      const n =
        (u[1] * t[2] - u[2] * t[1]) * out[0] +
        (u[2] * t[0] - u[0] * t[2]) * out[1] +
        (u[0] * t[1] - u[1] * t[0]) * out[2]
      if (n > 0) idx.push(a, b, e)
      else idx.push(a, e, b)
    }
    for (let axis = 0; axis < 3; axis++) {
      const j = (axis + 1) % 3
      const k = (axis + 2) % 3
      for (const side of [0, 1 << axis]) {
        const q = [0, 1 << j, (1 << j) | (1 << k), 1 << k].map((o) => o | side)
        const out = [0, 0, 0]
        out[axis] = side ? 1 : -1
        face(v(q[0], axis), v(q[1], axis), v(q[2], axis), out)
        face(v(q[0], axis), v(q[2], axis), v(q[3], axis), out)
      }
      if (cut)
        for (const e of [0, 1 << j, 1 << k, (1 << j) | (1 << k)]) {
          const far = e | (1 << axis)
          const out = [0, 0, 0]
          out[j] = sign(e, j)
          out[k] = sign(e, k)
          face(v(e, j), v(far, j), v(far, k), out)
          face(v(e, j), v(far, k), v(e, k), out)
        }
    }
    if (cut)
      for (let corner = 0; corner < 8; corner++)
        face(
          v(corner, 0),
          v(corner, 1),
          v(corner, 2),
          [0, 1, 2].map((k) => sign(corner, k)),
        )
    return this.put(at, nor, idx, (i) =>
      tone(
        typeof c === 'function'
          ? c(unit[i * 3], unit[i * 3 + 1], unit[i * 3 + 2])
          : c,
      ),
    )
  }

  /** A flat tile that faces up: a tread, or a sticker. */
  tile(c: Hue, x: number, y: number, z: number, w: number, d: number) {
    const [i, k] = [w / 2, d / 2]
    const at = [x - i, y, z - k, x - i, y, z + k, x + i, y, z + k]
    at.push(x + i, y, z - k)
    const up = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]
    return this.put(at, up, [0, 1, 2, 0, 2, 3], () => tone(c))
  }

  /** A flat shape cut from a board, facing the back. */
  plate(
    c: string,
    x: number,
    y: number,
    z: number,
    xy: readonly number[],
    depth = 0.04,
    turn?: Turn,
  ): Clay {
    let far = 0
    for (let i = 0; i < xy.length; i += 2)
      far = Math.max(far, Math.hypot(xy[i] - xy[0], xy[i + 1] - xy[1]) / 2)
    if (this.tiny(far)) return this
    const shape = new T.Shape()
    for (let i = 0; i < xy.length; i += 2)
      shape[i ? 'lineTo' : 'moveTo'](xy[i], xy[i + 1])
    shape.closePath()
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    geo.translate(0, 0, -depth / 2)
    const at = geo.getAttribute('position').array
    const nor = geo.getAttribute('normal').array
    const idx = Array.from({ length: at.length / 3 }, (_, i) => i)
    geo.dispose()
    return this.at(x, y, z, turn).put(at, nor, idx, () => tone(c))
  }

  get tris() {
    return this.idx.length / 3
  }

  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3))
    g.setIndex(this.idx)
    return g
  }
}

/** The coat of every part made here. */
export const COAT = new T.MeshLambertMaterial({ vertexColors: true })

/** Something that can move by itself, with its own shape. */
export function limb(
  parent: T.Object3D | null,
  x: number,
  y: number,
  z: number,
  draw?: (pen: Clay) => void,
) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  if (draw) {
    const clay = new Clay()
    draw(clay)
    if (clay.idx.length) g.add(new T.Mesh(clay.geometry(), COAT))
  }
  return g
}

/** Adds a shape that moves with this part. From afar it may be too small to draw. */
export function mold(part: T.Object3D, draw: (pen: Clay) => unknown) {
  const [mesh] = limb(null, 0, 0, 0, draw as (pen: Clay) => void).children
  if (mesh) part.add(mesh)
}
