import * as T from 'three'
import { partDetail } from '../geometry'
import { MAT, type Mat } from './mats'

/**
 * The modelling kit for drivers and their karts. Shapes have smooth normals, so
 * fur and paintwork look round, and creases stay crisp. Each corner also knows
 * what it is made of, which the shader in `gp/coat.ts` turns into fur, cloth,
 * lacquer, chrome and glass.
 */

export type Hue = string | T.Color
/**
 * Two colours and where one gives way to the other: `m` below 0 is the first,
 * above 0 the second, and 1 is one hundred per cent. The edge is drawn for each
 * pixel, so it stays sharp however few corners a shape has. `m` should change
 * steadily, like the distance to the edge.
 */
export type Dye = {
  a: Hue
  b: Hue
  m: number
  /** A dark marking on fur or hide: above 0 it shows. */
  mark?: number
  /** A share of the pen's length of fur, for short hair around the eyes. */
  nap?: number
}
export type Tint = Hue | Dye
/** A colour, or one for each corner of a shape. */
export type Paint = Tint | ((x: number, y: number, z: number) => Tint)
export type Turn = { x?: number; y?: number; z?: number }
export type Triple = [number, number, number]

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

/** The first colour where `m` is below 0 and the second above it. */
export const split = (
  a: Hue,
  b: Hue,
  m: number,
  mark?: number,
  nap?: number,
): Dye => ({ a, b, m, mark, nap })

/** 0 below `a`, 1 above `b`, and smooth between them. */
export function rise(a: number, b: number, v: number) {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

/** Shapes smaller than this are left out of the simpler models. */
const SMALLEST = [0, 0.004, 0.016, 0.042, 0.13]

type Mould = { at: number[]; idx: number[] }
const globes = new Map<number, Mould>()
/**
 * A unit sphere of so many slices and rows. The last corner of each row lies on
 * the first, so that a pattern can run all the way round.
 */
function globe(cols: number, rows: number) {
  const key = cols * 1000 + rows
  let hit = globes.get(key)
  if (hit) return hit
  const at = [0, 1, 0]
  const idx: number[] = []
  for (let r = 1; r < rows; r++) {
    const v = (r / rows) * Math.PI
    for (let c = 0; c <= cols; c++) {
      const u = ((c % cols) / cols) * Math.PI * 2
      at.push(Math.sin(v) * Math.sin(u), Math.cos(v), Math.sin(v) * Math.cos(u))
    }
  }
  at.push(0, -1, 0)
  const last = at.length / 3 - 1
  const ring = (r: number, c: number) => 1 + (r - 1) * (cols + 1) + c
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

/** Metres covered by one repeat of the shader's grain. */
const TILE = 0.16
/** How many times a pattern goes round something so far across. */
const turns = (r: number) => Math.max(1, Math.round((r * Math.PI * 2) / TILE))

/** Sides that a round shape of size 1 would have, at each level of detail. */
const ROUND = [78, 50, 27, 15, 10.5]
const MOST = [72, 48, 24, 16, 16]
/** How much finer each level is than the numbers given in a model. */
const FINER = [1.9, 1.35, 1, 0.68, 0.42]
let thrift = 1

/** Draws with this share of the usual corners along each line. */
export function thriftily<X>(share: number, draw: () => X): X {
  const old = thrift
  thrift = share
  try {
    return draw()
  } finally {
    thrift = old
  }
}
/**
 * How many sides make a shape of this size look round. The gap between a circle
 * and its corners grows with the size and shrinks with the square of the
 * corners, so this keeps it below a pixel for a head as well as for a button.
 */
function grain(r: number, least = 5) {
  const level = partDetail()
  return Math.max(
    level > 2 ? Math.min(least, 7 - level) : least,
    Math.round(Math.min(MOST[level], ROUND[level] * Math.sqrt(r)) * thrift),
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
  /** How many ribs to draw, at the middle level of detail. */
  steps?: number
  /** Leaves the ends open. */
  open?: boolean
  /** Goes straight from one rib to the next. */
  straight?: boolean
  /** Lays the pattern out flat, from -1 to 1 across, for feathers. */
  flat?: boolean
}
/** Paint for a skin: by how far along it is, and by its angle and place. */
export type SkinPaint =
  | Tint
  | readonly Hue[]
  | ((along: number, angle: number, x: number, y: number, z: number) => Tint)

const isDye = (c: Tint): c is Dye =>
  typeof c === 'object' && !(c instanceof T.Color)

/** Everything drawn so far, for one joint. */
export class Lump {
  pos: number[] = []
  nor: number[] = []
  /** The colour, then the mask in 0..1 with its edge at 0.5. */
  col: number[] = []
  /** The second colour. */
  alt: number[] = []
  /** What it is made of, how glossy, how long its fur, and how worn. */
  surf: number[] = []
  uv: number[] = []
  idx: number[] = []
}

/** How the pen draws what follows. */
type Nib = {
  /** Gives each face one colour, instead of blending from corner to corner. */
  sharp: boolean
  mat: Mat
  gloss: number
  fur: number
  wear: number
}

/** A field that is 0 on a surface, below it inside and above it outside. */
export type Field = (x: number, y: number, z: number) => number

/** A lump of clay for one joint, or a pen that adds to it from elsewhere. */
export class Clay {
  constructor(
    readonly lump: Lump = new Lump(),
    private frame = new T.Matrix4(),
    private nib: Nib = {
      sharp: false,
      mat: MAT.plain,
      gloss: 0.5,
      fur: 0,
      wear: 0,
    },
  ) {
    this.normal = new T.Matrix3().getNormalMatrix(frame)
    this.flipped = frame.determinant() < 0
    this.size = frame.getMaxScaleOnAxis()
  }

  private normal: T.Matrix3
  private flipped: boolean
  private size: number

  get idx() {
    return this.lump.idx
  }
  get pos() {
    return this.lump.pos
  }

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
    return new Clay(this.lump, m.premultiply(this.frame), this.nib)
  }

  /** A pen that starts at one place and whose y axis points at another. */
  toward(from: Triple, to: Triple, twist = 0) {
    const way = new T.Vector3(...to).sub(p3.set(...from)).normalize()
    const m = new T.Matrix4().compose(
      new T.Vector3(...from),
      new T.Quaternion()
        .setFromUnitVectors(new T.Vector3(0, 1, 0), way)
        .multiply(
          new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), twist),
        ),
      new T.Vector3(1, 1, 1),
    )
    return new Clay(this.lump, m.premultiply(this.frame), this.nib)
  }

  /**
   * A pen for another material. `gloss` runs from 0 dull to 1 polished, `fur`
   * is its length in metres, and `wear` is for each material to use.
   */
  as(mat: Mat, gloss = 0.5, fur = 0, wear = 0) {
    return new Clay(this.lump, this.frame, {
      ...this.nib,
      mat,
      gloss,
      fur,
      wear,
    })
  }

  /** A pen whose colours meet at a hard edge. */
  get crisp() {
    return new Clay(this.lump, this.frame, { ...this.nib, sharp: true })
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
    uv: ArrayLike<number>,
    idx: ArrayLike<number>,
    paint: (i: number) => Tint,
  ) {
    const { lump, frame, nib } = this
    const m = frame.elements
    const n = this.normal.elements
    const add = (i: number, c: Tint) => {
      const k = lump.pos.length / 3
      const [x, y, z] = [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]]
      lump.pos.push(
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
      )
      const [u, v, w] = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]
      const a = n[0] * u + n[3] * v + n[6] * w
      const b = n[1] * u + n[4] * v + n[7] * w
      const d = n[2] * u + n[5] * v + n[8] * w
      const len = Math.hypot(a, b, d) || 1
      lump.nor.push(a / len, b / len, d / len)
      if (isDye(c)) {
        const [p, q] = [tone(c.a), tone(c.b)]
        lump.col.push(p.r, p.g, p.b, Math.max(0, Math.min(1, c.m / 2 + 0.5)))
        lump.alt.push(q.r, q.g, q.b)
      } else {
        const p = tone(c)
        lump.col.push(p.r, p.g, p.b, 0)
        lump.alt.push(p.r, p.g, p.b)
      }
      const dye = isDye(c) ? c : null
      lump.surf.push(
        nib.mat,
        nib.gloss,
        nib.fur * (dye?.nap ?? 1),
        dye?.mark === undefined
          ? nib.wear
          : Math.max(0, Math.min(1, dye.mark / 2 + 0.5)),
      )
      lump.uv.push(uv[i * 2] ?? 0, uv[i * 2 + 1] ?? 0)
      return k
    }
    const b = this.flipped ? 2 : 1
    if (!nib.sharp) {
      const base = lump.pos.length / 3
      const count = at.length / 3
      for (let i = 0; i < count; i++) add(i, paint(i))
      for (let i = 0; i < idx.length; i += 3)
        lump.idx.push(base + idx[i], base + idx[i + b], base + idx[i + 3 - b])
      return this
    }
    const known = new Map<number, number>()
    let face: T.Color | null = null
    const plain = (i: number) => {
      const c = paint(i)
      return isDye(c) ? tone(c.m > 0 ? c.b : c.a) : tone(c)
    }
    for (let i = 0; i < idx.length; i += 3) {
      const corners = [idx[i], idx[i + b], idx[i + 3 - b]]
      // Both halves of a square take the colour of most of its corners.
      const twin = i % 6 === 3 && idx[i] === idx[i - 3]
      if (!twin || !face) {
        const four = idx[i + 3] === idx[i] ? [idx[i + 5]] : []
        const votes = [...corners, ...four].map(plain)
        const count = (c: T.Color) => votes.filter((o) => o.equals(c)).length
        face = votes.reduce((x, y) => (count(y) > count(x) ? y : x))
      }
      for (const k of corners) {
        const key = k * 0x1000000 + face.getHex()
        let at = known.get(key)
        if (at === undefined) known.set(key, (at = add(k, face)))
        lump.idx.push(at)
      }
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
    const level = partDetail()
    const cols = Math.max(
      level < 2 ? 8 : fine > 0.5 && level < 3 ? 5 : 4,
      Math.round(grain(r * this.size) * (level < 2 ? Math.max(1, fine) : fine)),
    )
    const { at, idx } = globe(cols, cols < 5 ? 2 : Math.round(cols * 0.63))
    const pos: number[] = []
    const nor: number[] = []
    const uv: number[] = []
    const about = turns(((w + d) / 2) * this.size)
    const down = (Math.PI * h * this.size) / TILE
    for (let i = 0; i < at.length; i += 3) {
      pos.push(x + at[i] * w, y + at[i + 1] * h, z + at[i + 2] * d)
      nor.push(at[i] / w, at[i + 1] / h, at[i + 2] / d)
      uv.push(
        ((Math.max(0, i / 3 - 1) % (cols + 1)) / cols) * about,
        (Math.acos(Math.max(-1, Math.min(1, at[i + 1]))) / Math.PI) * down,
      )
    }
    return this.put(pos, nor, uv, idx, (i) =>
      typeof c === 'function' ? c(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]) : c,
    )
  }

  /**
   * An eyeball that looks along -z. `big` is the size of its iris, where 1 is
   * a right angle, and `slit` makes its pupil tall and narrow.
   */
  eye(iris: Hue, white: Hue, r: number, big = 0.6, slit = 0): Clay {
    if (this.tiny(r)) return this
    const level = partDetail()
    const cols = Math.max(7, Math.round(grain(r * this.size) * 1.2))
    const { at, idx } = globe(cols, Math.max(4, Math.round(cols * 0.6)))
    const uv: number[] = []
    const pos: number[] = []
    const nor: number[] = []
    for (let i = 0; i < at.length; i += 3) {
      // The mould has its poles above and below: turn one to the front.
      const [x, y, z] = [at[i], at[i + 2], -at[i + 1]]
      pos.push(x * r, y * r, z * r)
      nor.push(x, y, z)
      const off = Math.acos(Math.max(-1, Math.min(1, -z))) / (Math.PI / 2)
      const len = Math.hypot(x, y) || 1
      uv.push((x / len) * off, (y / len) * off)
    }
    const pen = this.as(MAT.eye, big, 0, slit ? 0.5 + slit / 2 : 0.18)
    if (level > 3) return pen.put(pos, nor, uv, idx, () => iris)
    return pen.put(pos, nor, uv, idx, () => ({ a: iris, b: white, m: -1 }))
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
      snug || partDetail() < 3 ? 1 : 0.2 + 0.8 / Math.cos(Math.PI / cols)
    const pen = this.at(x, y, z, turn, room)
    const end = Math.acos(low)
    const rows = Math.max(2, Math.round((cols * end) / 5.4))
    const unit = [0, 1, 0]
    const uv = [0, 0]
    const idx: number[] = []
    const row = cols + 1
    const about = turns(r * this.size)
    for (let i = 1; i <= rows; i++)
      for (let k = 0; k <= cols; k++) {
        const v = (i / rows) * end
        const u = ((k % cols) / cols) * Math.PI * 2
        unit.push(
          Math.sin(v) * Math.sin(u),
          Math.cos(v),
          Math.sin(v) * Math.cos(u),
        )
        uv.push((k / cols) * about, (v * r * this.size) / TILE)
        if (k === cols) continue
        const a = 1 + (i - 1) * row + k
        if (i === 1) idx.push(0, a, a + 1)
        else idx.push(a - row, a, a + 1, a - row, a + 1, a + 1 - row)
      }
    const at = unit.map((v, i) => v * [w, h, d][i % 3])
    const nor = unit.map((v, i) => v / [w, h, d][i % 3])
    return pen.put(at, nor, uv, idx, (i) =>
      typeof c === 'function'
        ? c(unit[i * 3], unit[i * 3 + 1], unit[i * 3 + 2])
        : c,
    )
  }

  /**
   * A surface modelled as one piece: everything where `field` is below 0, seen
   * from `centre`, from where a straight line must meet the surface once. The
   * corners lie closest together around the `pole`, which is the front.
   */
  sculpt(
    c: Paint,
    field: Field,
    centre: Triple,
    reach: number,
    opts: {
      fine?: number
      pole?: Triple
      /** Above 1 gathers the corners around the pole. */
      front?: number
      /**
       * Leaves holes about the pole and opposite it: the angles from the pole
       * where the surface starts and ends, by the angle around it.
       */
      open?: [(around: number) => number, (around: number) => number]
      /** Hears where the rims of those holes lie. */
      rims?: (first: Triple[], last: Triple[]) => void
    } = {},
  ): Clay {
    if (this.tiny(reach * 0.7)) return this
    const { fine = 1, front = 1.25 } = opts
    const level = partDetail()
    const least = level < 2 ? 14 : level < 4 ? 8 : 6
    const cols = Math.max(
      least,
      Math.round(grain(reach * 0.8 * this.size) * fine * (level < 2 ? 1.1 : 1)),
    )
    const rows = Math.max(level < 4 ? 6 : 4, Math.round(cols * 0.72))
    const z = new T.Vector3(...(opts.pole ?? [0, 0, -1])).normalize()
    const y = new T.Vector3(0, 1, 0)
    if (Math.abs(z.y) > 0.9) y.set(0, 0, 1)
    const x = new T.Vector3().crossVectors(y, z).normalize()
    y.crossVectors(z, x)
    const [cx, cy, cz] = centre
    const at: number[] = []
    const uv: number[] = []
    // From outside inward, in steps as long as the way to the surface.
    const meet = (dx: number, dy: number, dz: number, from: number) => {
      let t = from
      for (let i = 0; i < 26; i++) {
        const d = field(cx + dx * t, cy + dy * t, cz + dz * t)
        t -= d * 0.92
        if (Math.abs(d) < 3e-4) break
        if (t < 0.01) return 0.01
      }
      return t
    }
    const last: number[] = []
    const point = (u: number, v: number, slot: number) => {
      const [s, k] = [Math.sin(v), Math.cos(v)]
      const [a, b] = [Math.cos(u) * s, Math.sin(u) * s]
      const dx = x.x * a + y.x * b + z.x * k
      const dy = x.y * a + y.y * b + z.y * k
      const dz = x.z * a + y.z * b + z.z * k
      const near = last[slot]
      let t = reach
      if (near) {
        const guess = Math.min(reach, near * 1.12 + 0.02)
        if (field(cx + dx * guess, cy + dy * guess, cz + dz * guess) > 0)
          t = guess
      }
      t = meet(dx, dy, dz, t)
      last[slot] = t
      at.push(cx + dx * t, cy + dy * t, cz + dz * t)
      uv.push((u / Math.PI / 2) * about, (v * reach * 0.8 * this.size) / TILE)
    }
    const about = turns(reach * 0.7 * this.size)
    const idx: number[] = []
    const { open } = opts
    const base = open ? 0 : 1
    if (!open) point(0, 0, 0)
    const row = cols + 1
    const rings = open ? rows + 1 : rows - 1
    for (let r = 0; r < rings; r++) {
      for (let k = 0; k < cols; k++) {
        const u = (k / cols) * Math.PI * 2
        const v = ((r + base) / rows) ** front
        const [a, b] = open ? [open[0](u), open[1](u)] : [0, Math.PI]
        point(u, a + (b - a) * v, k)
      }
      // The seam lies exactly on the first corner of the row.
      const from = (base + r * row) * 3
      at.push(at[from], at[from + 1], at[from + 2])
      uv.push(about, uv[uv.length - 1])
    }
    for (let r = 0; r + 1 < rings; r++)
      for (let k = 0; k < cols; k++) {
        const a = base + r * row + k
        idx.push(a, a + row, a + row + 1, a, a + row + 1, a + 1)
      }
    if (!open) {
      point(0, Math.PI, 0)
      const end = at.length / 3 - 1
      const back = base + (rings - 1) * row
      for (let k = 0; k < cols; k++)
        idx.push(0, 1 + k, 2 + k, end, back + k + 1, back + k)
    }
    if (opts.rims) {
      const ring = (r: number) =>
        Array.from(
          { length: cols + 1 },
          (_, k) =>
            at.slice((r * row + k) * 3, (r * row + k) * 3 + 3) as Triple,
        )
      opts.rims(ring(0), ring(rings - 1))
    }
    const nor: number[] = []
    const e = 0.004 * reach
    for (let i = 0; i < at.length; i += 3) {
      const [a, b, d] = [at[i], at[i + 1], at[i + 2]]
      // Four corners of a pyramid give the slope.
      const f0 = field(a + e, b - e, d - e)
      const f1 = field(a - e, b - e, d + e)
      const f2 = field(a - e, b + e, d - e)
      const f3 = field(a + e, b + e, d + e)
      nor.push(f0 - f1 - f2 + f3, -f0 - f1 + f2 + f3, -f0 + f1 - f2 + f3)
    }
    return this.put(at, nor, uv, idx, (i) =>
      typeof c === 'function' ? c(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]) : c,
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
    const usual = grain(most * this.size, 6)
    const given = opts.sides && Math.round(opts.sides * FINER[level] * thrift)
    const sides = Math.max(
      square > 2 && level < 2 ? 8 : 4,
      given ? (level < 2 ? Math.max(given, usual) : given) : usual,
    )
    const gaps = ribs.length - 1
    const steps = straight
      ? gaps
      : Math.max(
          Math.min(gaps, level === 4 ? 2 : 3),
          Math.round(
            (opts.steps ?? gaps * 2) * [2.4, 1.6, 1, 0.6, 0.34][level] * thrift,
          ),
        )
    const rows = Array.from({ length: steps + 1 }, (_, i) =>
      ribAt(ribs, i / steps, straight),
    )
    const wide = new T.Vector3(...(opts.across ?? [1, 0, 0]))
    const along = new T.Vector3()
    const side = new T.Vector3()
    const deep = new T.Vector3()
    const at: number[] = []
    const uv: number[] = []
    let gone = 0
    const about = turns(most * this.size)
    rows.forEach((r, i) => {
      const a = rows[Math.max(0, i - 1)]
      const b = rows[Math.min(steps, i + 1)]
      if (i) gone += Math.hypot(r[0] - a[0], r[1] - a[1], r[2] - a[2])
      along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      side.copy(wide).addScaledVector(along, -wide.dot(along))
      if (side.lengthSq() < 1e-5) side.set(0, 0, 1)
      side.normalize()
      deep.crossVectors(along, side)
      for (let k = 0; k <= sides; k++) {
        const t = (((k % sides) + 0.5 * +(square > 2)) / sides) * Math.PI * 2
        const pow = (v: number) =>
          square === 2 ? v : Math.sign(v) * Math.pow(Math.abs(v), 2 / square)
        const u = pow(Math.cos(t)) * r[3]
        const v = pow(Math.sin(t)) * r[4] + (cup * (u * u)) / (r[3] || 1)
        at.push(
          r[0] + side.x * u + deep.x * v,
          r[1] + side.y * u + deep.y * v,
          r[2] + side.z * u + deep.z * v,
        )
        uv.push(
          opts.flat ? Math.cos(t) : (k / sides) * about,
          (gone * this.size) / TILE,
        )
      }
    })
    const row = sides + 1
    const spot = (i: number, k: number) => i * row + ((k + sides) % sides)
    const nor: number[] = []
    const du = new T.Vector3()
    const dv = new T.Vector3()
    const get = (i: number, k: number, out: T.Vector3) =>
      out.fromArray(at, spot(i, k) * 3)
    for (let i = 0; i <= steps; i++)
      for (let k = 0; k <= sides; k++) {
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
        const a = i * row + k
        const [b, d, e] = [a + 1, a + row, a + row + 1]
        if (rows[i][3] > 1e-4 || rows[i][4] > 1e-4) idx.push(a, b, e)
        if (rows[i + 1][3] > 1e-4 || rows[i + 1][4] > 1e-4) idx.push(a, e, d)
      }
    const colour = (i: number): Tint => {
      const u = Math.floor(i / row) / steps
      if (typeof c === 'string' || c instanceof T.Color) return tone(c)
      if (typeof c === 'function')
        return c(
          u,
          (((i % row) % sides) / sides) * Math.PI * 2,
          at[i * 3],
          at[i * 3 + 1],
          at[i * 3 + 2],
        )
      if (!Array.isArray(c)) return c as Dye
      const f = u * (c.length - 1)
      const k = Math.min(c.length - 2, Math.floor(f))
      return c.length < 2 ? tone(c[0]) : mix(c[k], c[k + 1], f - k)
    }
    this.put(at, nor, uv, idx, colour)
    if (open) return this
    for (const end of [0, steps]) {
      if (rows[end][3] < 0.012 && rows[end][4] < 0.012) continue
      const from = end * row * 3
      const ring = at.slice(from, from + sides * 3)
      const [a, b] = [rows[end], rows[end ? steps - 1 : 1]]
      along.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize()
      const flat = ring.map((_, i) => along.getComponent(i % 3))
      const fan: number[] = []
      for (let k = 1; k < sides - 1; k++)
        fan.push(0, end ? k : k + 1, end ? k + 1 : k)
      this.put(ring, flat, uv.slice(end * row * 2), fan, (i) =>
        colour(end * row + i),
      )
    }
    return this
  }

  /**
   * A skin through rings of places. Each ring ends where it began, and holds as
   * many as the others. Its outside is on the right going from ring to ring
   * with the places running to the left.
   */
  loft(c: Paint, rings: readonly (readonly Triple[])[], flip = false): Clay {
    const n = rings[0].length
    const at = rings.flat(2) as number[]
    const uv: number[] = []
    const nor: number[] = []
    const idx: number[] = []
    const du = new T.Vector3()
    const dv = new T.Vector3()
    const get = (r: number, k: number, out: T.Vector3) =>
      out.set(...rings[Math.max(0, Math.min(rings.length - 1, r))][k])
    let gone = 0
    rings.forEach((ring, r) => {
      if (r) gone += get(r, 0, du).distanceTo(get(r - 1, 0, dv))
      for (let k = 0; k < n; k++) {
        get(r + 1, k, du).sub(get(r - 1, k, p3))
        get(r, k + 1 < n ? k + 1 : 1, dv).sub(get(r, k ? k - 1 : n - 2, p3))
        n3.crossVectors(du, dv)
          .normalize()
          .multiplyScalar(flip ? 1 : -1)
        nor.push(n3.x, n3.y, n3.z)
        uv.push((k / (n - 1)) * 8, (gone * this.size) / TILE)
        if (r + 1 === rings.length || k + 1 === n) continue
        const a = r * n + k
        if (flip) idx.push(a, a + n + 1, a + 1, a, a + n, a + n + 1)
        else idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n)
      }
    })
    return this.put(at, nor, uv, idx, (i) =>
      typeof c === 'function' ? c(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]) : c,
    )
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
    const level = partDetail()
    const usual = grain(most * this.size, 8)
    // Five sides are meant to be five: a star, or a patch on a ball.
    const n = !sides
      ? usual
      : sides < 7
        ? Math.max(
            4,
            level > 2 ? Math.round(sides * FINER[level] * thrift) : sides,
          )
        : Math.max(
            4,
            level < 2 ? usual : 0,
            Math.round(sides * FINER[level] * thrift),
          )
    const at: number[] = []
    const nor: number[] = []
    const uv: number[] = []
    const idx: number[] = []
    const own: Hue[] = []
    const slope = (i: number) => {
      const [a, b] = [line[i], line[i + 1]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [(b[1] - a[1]) / len, (a[0] - b[0]) / len]
    }
    let gone = 0
    const about = turns(most * this.size)
    const ring = (p: readonly [number, number], s: number[], paint: Hue) => {
      const from = at.length / 3
      for (let k = 0; k <= n; k++) {
        const t = ((k % n) / n) * Math.PI * 2
        at.push(x + Math.sin(t) * p[0], y + p[1], z + Math.cos(t) * p[0])
        nor.push(Math.sin(t) * s[0], s[1], Math.cos(t) * s[0])
        uv.push((k / n) * about, (gone * this.size) / TILE)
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
      gone += Math.hypot(
        line[i + 1][0] - line[i][0],
        line[i + 1][1] - line[i][1],
      )
      const b = ring(line[i + 1], blend(i + 1), paint)
      for (let k = 0; k < n; k++) {
        if (line[i][0] > 1e-4) idx.push(a + k, a + k + 1, b + k + 1)
        if (line[i + 1][0] > 1e-4) idx.push(a + k, b + k + 1, b + k)
      }
    }
    return this.put(at, nor, uv, idx, (i) => tone(own[i]))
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
    const level = partDetail()
    const e = level === 4 ? 0 : edge
    const round = (from: number, to: number): [number, number][] => {
      const n = level < 2 ? 3 : 1
      return Array.from({ length: n + 1 }, (_, i) => {
        const a = from + ((to - from) * i) / n
        return [
          r - e + Math.cos(a) * e,
          Math.sign(a || from + to) * (h - e) + Math.sin(a) * e,
        ]
      })
    }
    const line: [number, number][] = e
      ? [[0, -h], ...round(-Math.PI / 2, 0), ...round(0, Math.PI / 2), [0, h]]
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
    c: Hue,
    x: number,
    y: number,
    z: number,
    r: number,
    thick: number,
    turn?: Turn,
    arc = Math.PI * 2,
    flat = 1,
  ): Clay {
    const level = partDetail()
    if (
      this.tiny(r) ||
      thick * this.size < [0, 0.002, 0.006, 0.012, 0.045][level]
    )
      return this
    const pen = this.at(x, y, z, turn)
    const round = grain(r * this.size, 8) + 2
    const n = Math.max(3, Math.round((round * arc) / (Math.PI * 2)))
    const fat = thick * this.size > 0.06
    const m = [fat ? 14 : 8, fat ? 10 : 7, fat ? 6 : 5, 4, 3][level]
    const at: number[] = []
    const nor: number[] = []
    const uv: number[] = []
    const idx: number[] = []
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * arc
      for (let k = 0; k <= m; k++) {
        const a = ((k % m) / m) * Math.PI * 2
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
        uv.push(k / m, (t * r * this.size) / TILE)
        if (i < n && k < m) {
          const p = i * (m + 1) + k
          idx.push(p, p + m + 1, p + m + 2, p, p + m + 2, p + 1)
        }
      }
    }
    return pen.put(at, nor, uv, idx, () => tone(c))
  }

  /**
   * A block that stands on a surface, with its top edges cut off. It has no
   * underside. Good for what is drawn by the dozen, such as tread.
   */
  stud(
    c: Hue,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    taper = 0.8,
    cut = 0.006,
  ): Clay {
    if (this.tiny(Math.hypot(w, h, d) / 2)) return this
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)]
    const e = partDetail() > 2 ? 0 : Math.min(cut, h * 0.4, w * 0.2, d * 0.2)
    const [a, b] = [(w / 2) * taper, (d / 2) * taper]
    const rings: [number, number, number][] = [
      [w / 2, 0, d / 2],
      [a, h - e, b],
      [a - e, h, b - e],
    ]
    const at: number[] = []
    const nor: number[] = []
    const uv: number[] = []
    const idx: number[] = []
    const quad = (list: [number, number, number][]) => {
      const [p, q, , s] = list
      const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
      const v = [s[0] - p[0], s[1] - p[1], s[2] - p[2]]
      const n = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ]
      const len = Math.hypot(n[0], n[1], n[2]) || 1
      const from = at.length / 3
      for (const [i, j, k] of list) {
        at.push(x + i * cos + k * sin, y + j, z - i * sin + k * cos)
        nor.push(
          (n[0] * cos + n[2] * sin) / len,
          n[1] / len,
          (-n[0] * sin + n[2] * cos) / len,
        )
        uv.push((i * this.size) / TILE, ((k + j) * this.size) / TILE)
      }
      idx.push(from, from + 1, from + 2, from, from + 2, from + 3)
    }
    for (let i = 0; i < (e ? 2 : 1); i++) {
      const [w0, y0, d0] = rings[i]
      const [w1, y1, d1] = e ? rings[i + 1] : [a, h, b]
      const low = [
        [-w0, d0],
        [w0, d0],
        [w0, -d0],
        [-w0, -d0],
      ]
      const top = [
        [-w1, d1],
        [w1, d1],
        [w1, -d1],
        [-w1, -d1],
      ]
      for (let k = 0; k < 4; k++) {
        const m = (k + 1) % 4
        quad([
          [low[k][0], y0, low[k][1]],
          [low[m][0], y0, low[m][1]],
          [top[m][0], y1, top[m][1]],
          [top[k][0], y1, top[k][1]],
        ])
      }
    }
    const [w2, y2, d2] = e ? rings[2] : [a, h, b]
    quad([
      [-w2, y2, d2],
      [w2, y2, d2],
      [w2, y2, -d2],
      [-w2, y2, -d2],
    ])
    return this.put(at, nor, uv, idx, () => c)
  }

  /** A box with its edges rounded. `top` narrows it upward: across and along. */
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
    const level = partDetail()
    const half = [w / 2, h / 2, d / 2]
    const cut =
      level === 4
        ? 0
        : Math.min(
            level < 2 ? Math.max(r, 0.004) : r,
            w / 2.2,
            h / 2.2,
            d / 2.2,
          )
    // How many steps each edge takes to turn.
    const m =
      !cut || level > 2
        ? 0
        : level === 2
          ? 1
          : cut * this.size > 0.028
            ? 4 - level
            : cut * this.size > 0.012
              ? 2 - +(level > 0)
              : 1
    const at: number[] = []
    const nor: number[] = []
    const uv: number[] = []
    const unit: number[] = []
    const idx: number[] = []
    const n = 2 * m + 2
    for (let axis = 0; axis < 3; axis++)
      for (const s of [-1, 1]) {
        const j = (axis + 1) % 3
        const k = (axis + 2) % 3
        const base = at.length / 3
        for (let a = 0; a < n; a++)
          for (let b = 0; b < n; b++) {
            const [sa, sb] = [a > m ? 1 : -1, b > m ? 1 : -1]
            const lean = (i: number) =>
              m
                ? Math.tan(((i > m ? i - m - 1 : i - m) / m) * (Math.PI / 4))
                : 0
            const dir = [0, 0, 0]
            dir[axis] = s
            dir[j] = lean(a)
            dir[k] = lean(b)
            const len = Math.hypot(...dir)
            const p = [0, 0, 0]
            p[axis] = s * (half[axis] - cut)
            p[j] = sa * (half[j] - cut)
            p[k] = sb * (half[k] - cut)
            for (let i = 0; i < 3; i++) p[i] += (dir[i] / len) * cut
            // Without steps the corners of a face stay where they are.
            if (!m) p[axis] = s * half[axis]
            const u = p[1] / h + 0.5
            at.push(
              x + p[0] * (1 + (top[0] - 1) * u),
              y + p[1],
              z + p[2] * (1 + (top[1] - 1) * u),
            )
            unit.push(p[0] / half[0], p[1] / half[1], p[2] / half[2])
            const slope = axis === 0 ? (1 - top[0]) * w : (1 - top[1]) * d
            if (axis !== 1) dir[1] += slope / 2 / h
            nor.push(...dir)
            uv.push((p[j] * this.size) / TILE, (p[k] * this.size) / TILE)
          }
        for (let a = 0; a + 1 < n; a++)
          for (let b = 0; b + 1 < n; b++) {
            const q = base + a * n + b
            if (s > 0) idx.push(q, q + n, q + n + 1, q, q + n + 1, q + 1)
            else idx.push(q, q + n + 1, q + n, q, q + 1, q + n + 1)
          }
      }
    if (!m && cut) {
      // One flat bevel along each edge, and a corner where three meet.
      const v = (axis: number, sign: number[]) => {
        const face = axis * 2 + +(sign[axis] > 0)
        const [j, k] = [(axis + 1) % 3, (axis + 2) % 3]
        return face * 4 + +(sign[j] > 0) * 2 + +(sign[k] > 0)
      }
      const flat = (a: number, b: number, e: number, out: number[]) => {
        const g = (i: number, o: number) => at[i * 3 + o]
        const [ux, uy, uz] = [0, 1, 2].map((o) => g(b, o) - g(a, o))
        const [tx, ty, tz] = [0, 1, 2].map((o) => g(e, o) - g(a, o))
        const turn =
          (uy * tz - uz * ty) * out[0] +
          (uz * tx - ux * tz) * out[1] +
          (ux * ty - uy * tx) * out[2]
        if (turn > 0) idx.push(a, b, e)
        else idx.push(a, e, b)
      }
      for (let axis = 0; axis < 3; axis++) {
        const [j, k] = [(axis + 1) % 3, (axis + 2) % 3]
        for (const sj of [-1, 1])
          for (const sk of [-1, 1]) {
            const [lo, hi] = [-1, 1].map((s) => {
              const o = [0, 0, 0]
              o[axis] = s
              o[j] = sj
              o[k] = sk
              return o
            })
            const out = [0, 0, 0]
            out[j] = sj
            out[k] = sk
            flat(v(j, lo), v(j, hi), v(k, hi), out)
            flat(v(j, lo), v(k, hi), v(k, lo), out)
          }
      }
      for (let i = 0; i < 8; i++) {
        const o = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]
        flat(v(0, o), v(1, o), v(2, o), o)
      }
    }
    return this.put(at, nor, uv, idx, (i) =>
      typeof c === 'function'
        ? c(unit[i * 3], unit[i * 3 + 1], unit[i * 3 + 2])
        : c,
    )
  }

  /** A flat tile that faces up: a tread, or a sticker. */
  tile(c: Hue, x: number, y: number, z: number, w: number, d: number) {
    const [i, k] = [w / 2, d / 2]
    const at = [x - i, y, z - k, x - i, y, z + k, x + i, y, z + k]
    at.push(x + i, y, z - k)
    const up = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]
    return this.put(at, up, [0, 0, 0, 1, 1, 1, 1, 0], [0, 1, 2, 0, 2, 3], () =>
      tone(c),
    )
  }

  /**
   * A sheet through a grid of places, `cols` to a row, for stickers that follow
   * the bodywork. `uv` says which part of the picture each corner shows.
   */
  sheet(
    c: Tint,
    cols: number,
    at: number[],
    nor: number[],
    uv: number[],
  ): Clay {
    const idx: number[] = []
    const rows = at.length / 3 / cols
    for (let r = 0; r + 1 < rows; r++)
      for (let k = 0; k + 1 < cols; k++) {
        const a = r * cols + k
        idx.push(a, a + 1, a + cols + 1, a, a + cols + 1, a + cols)
      }
    // Turn them to face the way their normals point.
    const [p, q, r] = [idx[0] * 3, idx[1] * 3, idx[2] * 3]
    const u = [0, 1, 2].map((i) => at[q + i] - at[p + i])
    const v = [0, 1, 2].map((i) => at[r + i] - at[p + i])
    const face =
      (u[1] * v[2] - u[2] * v[1]) * nor[p] +
      (u[2] * v[0] - u[0] * v[2]) * nor[p + 1] +
      (u[0] * v[1] - u[1] * v[0]) * nor[p + 2]
    if (face < 0)
      for (let i = 0; i < idx.length; i += 3)
        [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]
    return this.put(at, nor, uv, idx, () => c)
  }

  /** A flat shape cut from a board, facing the back. */
  plate(
    c: Hue,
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
    const bevel = partDetail() < 2 ? Math.min(depth * 0.3, far * 0.06) : 0
    const geo = new T.ExtrudeGeometry(shape, {
      depth: depth - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
    })
    geo.translate(0, 0, bevel - depth / 2)
    const at = geo.getAttribute('position').array
    const nor = geo.getAttribute('normal').array
    const uv = geo.getAttribute('uv').array
    const idx = Array.from({ length: at.length / 3 }, (_, i) => i)
    geo.dispose()
    return this.at(x, y, z, turn).put(at, nor, uv, idx, () => tone(c))
  }

  get tris() {
    return this.lump.idx.length / 3
  }

  geometry() {
    const g = new T.BufferGeometry()
    const { pos, nor, col, alt, surf, uv, idx } = this.lump
    const set = (name: string, list: number[], n: number) =>
      g.setAttribute(name, new T.Float32BufferAttribute(list, n))
    set('position', pos, 3)
    set('normal', nor, 3)
    set('color', col, 4)
    set('alt', alt, 3)
    set('surf', surf, 4)
    set('uv', uv, 2)
    g.setIndex(idx)
    return g
  }
}

/** A place on the smooth curve through the ribs. */
export function ribAt(ribs: readonly Rib[], u: number, straight = false) {
  const gaps = ribs.length - 1
  const f = Math.max(0, Math.min(1, u)) * gaps
  const i = Math.min(gaps - 1, Math.floor(f))
  const t = f - i
  const at = (k: number, j: number) => {
    const r = ribs[Math.max(0, Math.min(gaps, k))]
    return j === 4 ? (r[4] ?? r[3]) : (r[j] as number)
  }
  return [0, 1, 2, 3, 4].map((j) => {
    const [a, b, d, e] = [at(i - 1, j), at(i, j), at(i + 1, j), at(i + 2, j)]
    if (straight) return b + (d - b) * t
    const v =
      b +
      0.5 *
        t *
        (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)))
    return j > 2 ? Math.max(0, v) : v
  })
}

/** Marks a part that a `Rig` should draw. Its shader comes from there. */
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
  if (draw) mold(g, draw)
  return g
}

/** Adds a shape that moves with this part. From afar it may be too small to draw. */
export function mold(part: T.Object3D, draw: (pen: Clay) => unknown) {
  const clay = new Clay()
  draw(clay)
  if (clay.idx.length) part.add(new T.Mesh(clay.geometry(), COAT))
}

/** Which of its joints a corner follows, and how much. */
export type Hold = (
  x: number,
  y: number,
  z: number,
) => readonly [joint: number, share: number][]

/**
 * One smooth shape over several joints, which bend it. `draw` works in the
 * space of the first joint, with all the others at rest.
 */
export function flesh(
  joints: readonly T.Object3D[],
  hold: Hold,
  draw: (pen: Clay) => unknown,
) {
  const clay = new Clay()
  draw(clay)
  for (const j of joints) {
    j.userData.bone = true
    // Bones are bound as they stand now, before anything moves them.
    j.updateMatrix()
    j.userData.rest = j.matrix.clone()
  }
  if (!clay.idx.length) return
  const geo = clay.geometry()
  const { pos } = clay.lump
  const n = pos.length / 3
  const bone = new Uint8Array(n * 4)
  const weight = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    const list = hold(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
    let sum = 0
    for (const [, w] of list) sum += w
    list.forEach(([j, w], k) => {
      bone[i * 4 + k] = j
      weight[i * 4 + k] = w / (sum || 1)
    })
  }
  geo.setAttribute('skinIndex', new T.BufferAttribute(bone, 4))
  geo.setAttribute('skinWeight', new T.BufferAttribute(weight, 4))
  const mesh = new T.Mesh(geo, COAT)
  mesh.userData.joints = joints
  joints[0].add(mesh)
}

/** Leaves a part out of the shade that parts throw on each other. */
export function loose<O extends T.Object3D>(o: O) {
  o.userData.loose = true
  return o
}

/**
 * Joints along a line, such as a tail or an arm, and how to bend a shape over
 * them. `line` starts at the first joint and ends at the tip.
 */
export function chain(
  parent: T.Object3D,
  at: Triple,
  line: readonly Triple[],
  draw: (pen: Clay) => unknown,
  soft = 0.42,
) {
  const joints: T.Group[] = []
  for (let i = 0; i + 1 < line.length; i++) {
    const from = i ? line[i - 1] : [0, 0, 0]
    joints.push(
      limb(
        i ? joints[i - 1] : parent,
        ...((i
          ? line[i].map((v, k) => v - from[k])
          : at.map((v, k) => v + line[0][k])) as Triple),
      ),
    )
  }
  // How far each joint reaches, for those who only want its bones.
  joints.forEach((j, i) => {
    j.userData.along = line[i + 1].map((v, k) => v - line[i][k])
  })
  const origin = line[0]
  const pts = line.map((p) => p.map((v, k) => v - origin[k]))
  flesh(
    joints,
    (x, y, z) => {
      // The nearest place on the line, counted in joints.
      let best = Infinity
      let s = 0
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i], pts[i + 1]]
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
        const len = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1
        const raw =
          ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / len
        const u = Math.max(0, Math.min(1, raw))
        const far =
          (x - a[0] - d[0] * u) ** 2 +
          (y - a[1] - d[1] * u) ** 2 +
          (z - a[2] - d[2] * u) ** 2
        if (far < best - 1e-9) {
          best = far
          s = i + u
        }
      }
      const i = Math.min(joints.length - 1, Math.floor(s))
      const u = s - i
      if (i > 0 && u < soft) {
        const w = 0.5 + 0.5 * rise(0, soft, u)
        return [
          [i, w],
          [i - 1, 1 - w],
        ]
      }
      if (i + 1 < joints.length && u > 1 - soft) {
        const w = 0.5 * rise(1 - soft, 1, u)
        return [
          [i, 1 - w],
          [i + 1, w],
        ]
      }
      return [[i, 1]]
    },
    (pen) => draw(pen.at(-origin[0], -origin[1], -origin[2])),
  )
  return joints
}
