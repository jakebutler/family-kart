import * as T from 'three'
import { inline, type Model, type Spot, spotOf, type Stamp } from './clones'
import * as form from './forms'
import { grainOf, GRAIN, MEETS, type Raw, smoothed, UNIT } from './normals'
import { soften } from './soften'
import { rush, type Steps } from './steps'

/**
 * Surfaces the scenery shader can lay over a vertex colour. Set `bag.kind` and
 * every shape that follows gets it. Patterns are laid out in metres in world
 * space, so no texture coordinates are needed. Each has relief, roughness and
 * wear of its own: see `LOOKS` in paint.ts. Phones show the nearest of the
 * first sixteen.
 *
 * - `road` asphalt: chips, cracks and wear; puddles that mirror when it rains.
 *   A pale colour makes it concrete
 * - `leaf` meadow where it lies flat, leaves where it stands or has `sway`
 * - `rock` strata and cracks; packed dirt where it lies flat
 * - `wood` grain, and boards where it is the road. `plain` paint
 * - `snow` drifts with blue hollows, and sparks near the lens
 * - `wet` asphalt after rain: mirrors the sky, and lamps at night
 * - `brick` running bond with mortar. `tile` glazed squares, shiny
 * - `metal` panels with seams and rivets; bare metal if grey, else painted
 * - `glass` a window: rooms behind it, sky on it. At night it glows in its own
 *   colour. Give each window its own `phase` (0..1): a quarter stays dark
 * - `sand` ripples and bright grains
 * - `foam` white water that comes and goes: a strip along a shore
 * - `stucco` rough plaster for walls. `plaster` the same, smooth
 * - `gloss` lacquer under a clear coat: cars, ships and aircraft
 * - `room` the inside of a building. Floors are polished, and its `glow` is
 *   as strong by day as at night, because lamps there never go out
 * - `concrete` poured, with pores and hairline cracks. `dirt` packed earth
 * - `bark` ridges that run up a trunk. `planks` boards laid side by side
 * - `roof` clay tiles in rows that run level. `straw` thatch, baskets, hay
 * - `hedge` a wall of small leaves. `lawn` mown grass, without tufts
 * - `foliage` single leaves made of a few triangles: light shines through
 * - `fabric` woven cloth and canvas. `carpet` loops of wool
 * - `cardboard` with the ribs of its core. `rubber` dull and black
 * - `peel` the skin of an orange. `candy` hundreds and thousands
 * - `chrome` a mirror. `steel` brushed bare metal
 * - `flute` the cut edge of cardboard: waves between two liners, 12 cm for
 *   each board, along the longer side. `phase` shifts them
 * - `foil` crinkled metal wrap. `tape` clear parcel tape, glossy
 * - `bulb` glowing glass that breathes (`phase` below 0.5) or blinks
 *
 * `glow` works with every kind, and is three times as strong at night.
 */
export const KIND = {
  road: 0,
  leaf: 1,
  rock: 2,
  wood: 3,
  plain: 4,
  snow: 5,
  wet: 6,
  brick: 7,
  tile: 8,
  metal: 9,
  glass: 10,
  sand: 11,
  foam: 12,
  stucco: 13,
  gloss: 14,
  room: 15,
  concrete: 16,
  bark: 17,
  planks: 18,
  roof: 19,
  hedge: 20,
  fabric: 21,
  cardboard: 22,
  rubber: 23,
  peel: 24,
  carpet: 25,
  candy: 26,
  dirt: 27,
  plaster: 28,
  chrome: 29,
  lawn: 30,
  foliage: 31,
  straw: 32,
  steel: 33,
  flute: 34,
  foil: 35,
  tape: 36,
  bulb: 37,
} as const

/** Kinds are kept in one byte of `fx`, as a share of this. */
export const KINDS = 64
/** The kind that a byte of `fx` stands for. */
export const kindOf = (byte: number) => Math.round((byte / 255) * KINDS)

export function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function hash2(x: number, z: number) {
  const n = Math.sin(x * 127.1 + z * 269.5) * 43758.5453
  return n - Math.floor(n)
}

/** Smooth value noise in 0..1. */
export function noise2(x: number, z: number) {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const u = fx * fx * (3 - 2 * fx)
  const v = fz * fz * (3 - 2 * fz)
  const a = hash2(ix, iz)
  const b = hash2(ix + 1, iz)
  const c = hash2(ix, iz + 1)
  const d = hash2(ix + 1, iz + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

export function clamp(v: number, a: number, b: number) {
  return v < a ? a : v > b ? b : v
}

export function ease(a: number, b: number, v: number) {
  const u = clamp((v - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

const paints = new Map<string, T.Color>()
/** A shared colour. Never write to the result. */
export function ink(c: string | T.Color) {
  if (typeof c !== 'string') return c
  let hit = paints.get(c)
  if (!hit) paints.set(c, (hit = new T.Color(c)))
  return hit
}

/** The same colour, `by` times as light. */
export const dimmed = (c: string | T.Color, by: number) =>
  ink(c).clone().multiplyScalar(by)

const mixed = new T.Color()
export function blendInk(a: string, b: string, u: number, out = mixed) {
  return out.copy(ink(a)).lerp(ink(b), u)
}

const e3 = new T.Euler()
const q4 = new T.Quaternion()
const p3 = new T.Vector3()
const s3 = new T.Vector3()
const v3 = new T.Vector3()
const w3 = new T.Vector3()
const n3 = new T.Matrix3()

/**
 * Collects triangles for one merged mesh. Shapes are given in the frame set by
 * `place`; the pen (`kind`, `sway`, `glow`, `wet`) applies to what follows.
 */
const unframe = new T.Matrix4()

/**
 * A growing list of plain numbers. A course needs millions of them, and lists
 * of the usual sort keep the browser busy tidying up.
 */
export class Nums<A extends Float32Array | Uint32Array | Int16Array> {
  length = 0
  constructor(private list: A) {}

  /** Makes room for `more` numbers and returns where they go. */
  room(more: number) {
    const at = this.length
    const { list } = this
    if (at + more > list.length) {
      const Kind = list.constructor as new (n: number) => A
      this.list = new Kind(Math.max(at + more, list.length * 2))
      this.list.set(list)
    }
    this.length = at + more
    return at
  }

  /** What is in it. It stands still, so read it before adding more. */
  get all() {
    return this.list.subarray(0, this.length) as A
  }

  get raw() {
    return this.list
  }

  /** Three or six. */
  push(a: number, b: number, c: number, d?: number, e?: number, f?: number) {
    const i = this.room(d === undefined ? 3 : 6)
    const { list } = this
    list[i] = a
    list[i + 1] = b
    list[i + 2] = c
    if (d === undefined) return
    list[i + 3] = d
    list[i + 4] = e!
    list[i + 5] = f!
  }
}
const reals = (n: number) => new Nums(new Float32Array(n))
const wholes = (n: number) => new Nums(new Uint32Array(n))
const shorts = (n: number) => new Nums(new Int16Array(n))

/**
 * Kinds that roll smoothly where they lie as open ground, instead of showing
 * their triangles.
 */
export const ROLLING: readonly number[] = [
  KIND.leaf,
  KIND.snow,
  KIND.sand,
  KIND.dirt,
  KIND.lawn,
]

/** Faces that meet at less than this many degrees look like one round shape. */
const CREASE = 48
/** Rock keeps more of its edges. */
const CRAG = 30
/** Open ground hardly has any. No pen should ask for exactly this. */
const ROLL = 75
/** The road runs on where the next stretch begins, as rock does. */
export const JOINED = 47

/** What new bags start with. Models that move set it: see `withFine`. */
export const pen = { fine: 0 }

/** Everything that `make` draws in new bags is this fine. */
export function withFine<R>(fine: number, make: () => R): R {
  const old = pen.fine
  pen.fine = fine
  try {
    return make()
  } finally {
    pen.fine = old
  }
}

export class Bag {
  pos = reals(96)
  col = reals(96)
  fx = reals(128)
  idx = wholes(96)
  /** Four for each corner: see `Raw` in normals.ts. */
  nor = shorts(128)
  /** Road only: a corner's number, metres right of the middle and its code. */
  lane = reals(6)
  kind: number = KIND.plain
  /** 0..1: how far wind moves it. */
  sway = 0
  /** 0..1: how high it bounces with the crowd. */
  cheer = 0
  phase = 0
  /** 0..1: light of its own. */
  glow = 0
  /** 0..1: lies under water. */
  wet = 0
  /** Multiplies every colour that follows. */
  shade = 1
  /** How dark the foot of a box is: 1 is no darker. */
  foot = 0.8
  /**
   * Faces that meet at less than this many degrees are shaded as one round
   * shape. 0 makes every facet show, 180 none. Unset it is 48, and 30 for rock.
   */
  crease: number | undefined = undefined
  /**
   * How finely shapes are drawn: 1 as the eye can see on a large screen, less
   * for a lighter picture, 0 with just the sides that were asked for.
   */
  fine = pen.fine
  /** Draws shapes exactly as asked: no more sides, and no bevels. */
  crisp = false
  /** Draws for a phone: half as many leaves on the trees at the horizon. */
  lite = false
  /** Metres of bevel on every edge. Unset it fits the shape. 0 is a knife. */
  bevel: number | undefined = undefined
  /** Metres to where a lens can come. Set by `place` on a course. */
  away = 0
  /** How much `place` scales. */
  size = 1
  /** Tells how far a place is from the nearest road. */
  reach: ((x: number, z: number) => number) | null = null
  /** Stretches of `idx` that only the near version has, from and to. */
  only = wholes(16)
  /** Triangles that only the middle version has. */
  mid = wholes(96)
  /**
   * In models that are cloned, what to colour next: 0 with the colours given,
   * 1 to 4 with one of the clone's own, which the given colour is multiplied
   * with. 1.5 is halfway from the first to the second.
   */
  slot = 0
  /** In models of people, the limb that moves: see `LIMB` in clones.ts. */
  limb = 0
  /** Keeps stamps for later, or leaves them out. Unset it draws them here. */
  keep: boolean | undefined = undefined
  /** What was stamped and kept. */
  stamps: Spot[] = []
  private frame = new T.Matrix4()
  private set = false

  place(x: number, y: number, z: number, yaw = 0, scale = 1, tilt = 0) {
    this.frame.compose(
      p3.set(x, y, z),
      q4.setFromEuler(e3.set(tilt, -yaw, 0, 'YXZ')),
      s3.setScalar(scale),
    )
    this.set = true
    this.size = scale
    this.away = this.reach?.(x, z) ?? 0
    return this
  }

  home() {
    this.set = false
    this.size = 1
    this.away = 0
    return this
  }

  /** Forgets every shape, and keeps the pen. */
  empty() {
    this.pos = reals(96)
    this.col = reals(96)
    this.fx = reals(128)
    this.idx = wholes(96)
    this.nor = shorts(128)
    this.lane = reals(6)
    this.only = wholes(16)
    this.mid = wholes(96)
    this.stamps = []
  }

  /** Puts a clone of a model there: trees, people and all else in numbers. */
  stamp(model: Model, at: Stamp = {}) {
    if (this.keep === false) return
    const frame = this.set ? this.frame : null
    const spot = spotOf(model, this.corners, at, frame)
    if (this.keep) this.stamps.push(spot)
    else {
      const { fine } = this
      inline(this, spot, fine > 0.8 ? 0 : fine > 0.4 ? 1 : fine > 0 ? 2 : 3)
    }
  }

  /** Turns what was drawn since `from` within the frame of the last `place`. */
  rework(from: number, turn: (v: T.Vector3) => void) {
    if (this.set) unframe.copy(this.frame).invert()
    for (let i = this.stamps.length - 1; i >= 0; i--) {
      const s = this.stamps[i]
      if (s.after * 3 < from) break
      // A clone stays as it is, but goes along.
      if (this.set) s.at.applyMatrix4(unframe)
      turn(s.at)
      if (this.set) s.at.applyMatrix4(this.frame)
    }
    for (let i = from; i < this.pos.length; i += 3) {
      v3.fromArray(this.pos.raw, i)
      if (this.set) v3.applyMatrix4(unframe)
      turn(v3)
      if (this.set) v3.applyMatrix4(this.frame)
      v3.toArray(this.pos.raw, i)
      // Its normal is found anew from the faces around it.
      const n = (i / 3) * 4
      const { raw } = this.nor
      if (!raw[n] && !raw[n + 1] && !raw[n + 2]) continue
      raw[n] = raw[n + 1] = raw[n + 2] = 0
      raw[n + 3] = this.crease ?? CREASE
    }
  }

  get tris() {
    return this.idx.length / 3
  }

  /** How many corners there are, which is the number of the next one. */
  get corners() {
    return this.pos.length / 3
  }

  /** A triangle that every version has. */
  readonly both = (a: number, b: number, c: number) => {
    this.idx.push(a, b, c)
  }

  /** A triangle that is seen from both sides, such as cloth. */
  sheet(a: number, b: number, c: number) {
    this.idx.push(a, b, c, a, c, b)
  }

  /** A triangle for the near version, which `rest` replaces farther off. */
  readonly near = (a: number, b: number, c: number) => {
    const at = this.idx.length
    this.idx.push(a, b, c)
    const { raw, length } = this.only
    if (length && raw[length - 1] === at) raw[length - 1] = at + 3
    else {
      const k = this.only.room(2)
      this.only.raw[k] = at
      this.only.raw[k + 1] = at + 3
    }
  }

  /** A triangle for the middle version alone. */
  readonly rest = (a: number, b: number, c: number) => {
    this.mid.push(a, b, c)
  }

  /** Grain of a face with this normal that runs along `g`: see normals.ts. */
  grain(
    nx: number,
    ny: number,
    nz: number,
    gx: number,
    gy: number,
    gz: number,
  ) {
    if (!this.set) return grainOf(nx, ny, nz, gx, gy, gz)
    const m = this.frame.elements
    const k = 1 / this.size
    return grainOf(
      (m[0] * nx + m[4] * ny + m[8] * nz) * k,
      (m[1] * nx + m[5] * ny + m[9] * nz) * k,
      (m[2] * nx + m[6] * ny + m[10] * nz) * k,
      m[0] * gx + m[4] * gy + m[8] * gz,
      m[1] * gx + m[5] * gy + m[9] * gz,
      m[2] * gx + m[6] * gy + m[10] * gz,
    )
  }

  /** A corner whose normal is known. It need not be of length 1. */
  put(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    grain: number,
    c: T.Color,
    shade = 1,
  ) {
    const i = this.vert(x, y, z, c, shade)
    if (this.set) {
      const m = this.frame.elements
      const ax = m[0] * nx + m[4] * ny + m[8] * nz
      const ay = m[1] * nx + m[5] * ny + m[9] * nz
      nz = m[2] * nx + m[6] * ny + m[10] * nz
      nx = ax
      ny = ay
    }
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz)
    if (l < 1e-9) return i
    const { raw } = this.nor
    const at = i * 4
    raw[at] = Math.round((nx / l) * UNIT)
    raw[at + 1] = Math.round((ny / l) * UNIT)
    raw[at + 2] = Math.round((nz / l) * UNIT)
    raw[at + 3] = grain * GRAIN
    return i
  }

  vert(x: number, y: number, z: number, c: T.Color, shade = 1) {
    const p = this.pos.room(3)
    const pos = this.pos.raw
    if (this.set) {
      const m = this.frame.elements
      pos[p] = m[0] * x + m[4] * y + m[8] * z + m[12]
      pos[p + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]
      pos[p + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]
    } else {
      pos[p] = x
      pos[p + 1] = y
      pos[p + 2] = z
    }
    const k = shade * this.shade
    this.col.room(3)
    const col = this.col.raw
    col[p] = c.r * k
    col[p + 1] = c.g * k
    col[p + 2] = c.b * k
    // Two effects share a byte: the halves of the range tell them apart.
    const at = this.fx.room(4)
    const fx = this.fx.raw
    fx[at] = this.cheer > 0 ? 0.5 + this.cheer / 2 : this.sway * 0.49
    fx[at + 1] = this.phase
    fx[at + 2] = this.kind / KINDS
    fx[at + 3] = this.glow > 0 ? 0.5 + this.glow / 2 : this.wet * 0.49
    const n = this.nor.room(4)
    const nor = this.nor.raw
    nor[n] = nor[n + 1] = nor[n + 2] = 0
    nor[n + 3] =
      this.crease ??
      (this.kind === KIND.rock
        ? CRAG
        : !this.sway && !this.cheer && ROLLING.includes(this.kind)
          ? ROLL
          : CREASE)
    if (this.slot || this.limb) this.lane.push(p / 3, this.slot, this.limb)
    return p / 3
  }

  tri(a: number, b: number, c: number) {
    this.idx.push(a, b, c)
  }

  /** Tells the road's surface where on the road this corner lies. */
  pave(i: number, lat: number, code: number) {
    this.lane.push(i, lat, code)
    return i
  }

  /** `a b` is the near edge and `c d` the far one, both left to right. */
  quad(a: number, b: number, c: number, d: number) {
    this.idx.push(a, b, d, a, d, c)
  }

  /**
   * Any geometry of three's. Balls, cylinders and rings are made again with as
   * many sides as can be seen. Other shapes have their gentle bends rounded.
   */
  geo(g: T.BufferGeometry, color: string | T.Color, m?: T.Matrix4) {
    const c = ink(color)
    const round = this.fine && !this.crisp ? form.finer(this, g, m) : null
    const from = this.mark()
    const base = this.corners
    const flip = m ? m.determinant() < 0 : false
    const shape = round ?? g
    const p = shape.getAttribute('position')
    const n = shape.getAttribute('normal')
    const own = this.crease
    this.crease ??= 62
    if (round && m) n3.getNormalMatrix(m)
    for (let i = 0; i < p.count; i++) {
      v3.fromBufferAttribute(p, i)
      if (m) v3.applyMatrix4(m)
      if (round) {
        w3.fromBufferAttribute(n, i)
        if (m) w3.applyMatrix3(n3)
        this.put(v3.x, v3.y, v3.z, w3.x, w3.y, w3.z, 0, c)
      } else this.vert(v3.x, v3.y, v3.z, c)
    }
    this.crease = own
    const { index } = shape
    const count = index ? index.count : p.count
    for (let i = 0; i < count; i += 3) {
      const a = base + (index ? index.getX(i) : i)
      const b = base + (index ? index.getX(i + 1) : i + 1)
      const d = base + (index ? index.getX(i + 2) : i + 2)
      if (flip) this.idx.push(a, d, b)
      else this.idx.push(a, b, d)
    }
    g.dispose()
    if (round) round.dispose()
    else this.soften(from)
  }

  /** Centred on x, y and z. Its edges are bevelled where that can be seen. */
  box(
    color: string | T.Color,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    turn?: { x?: number; y?: number; z?: number },
  ) {
    form.box(this, color, x, y, z, w, h, d, turn)
  }

  /** A tapered post between two points. `sides` counts only from afar. */
  tube(
    color: string | T.Color,
    x0: number,
    y0: number,
    z0: number,
    r0: number,
    x1: number,
    y1: number,
    z1: number,
    r1: number,
    sides = 5,
    cap = true,
  ) {
    form.tube(this, color, x0, y0, z0, r0, x1, y1, z1, r1, sides, cap)
  }

  /** An upright cone whose foot is darker than its tip. 3 or 4 `sides` stay. */
  cone(
    color: string | T.Color,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    sides: number,
    turn = 0,
    low = 0.62,
  ) {
    form.cone(this, color, x, y, z, r, h, sides, turn, low)
  }

  /** A rough lump: rocks, cushions, bushes and leaf crowns. */
  lump(
    color: string | T.Color,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    seed: number,
    detail = 0,
    top?: string,
  ) {
    if (this.leafy(rx, ry, rz)) {
      this.stamp(grow.bush!((rx + ry + rz) / 3), {
        x,
        y,
        z,
        turn: seed * 2.7,
        // Its leaves stand out by a little.
        size: [rx * 0.96, ry * 0.96, rz * 0.96],
        hues: [dimmed(color, 0.86), top ?? dimmed(color, 1.4)],
      })
      return
    }
    form.lump(this, color, x, y, z, rx, ry, rz, seed, detail, top)
  }

  /** On a course, lumps of leaves are bushes. Moss and hills stay smooth. */
  private leafy(rx: number, ry: number, rz: number) {
    if (this.keep === undefined || this.kind !== KIND.leaf || !grow.bush)
      return false
    const wide = (rx + rz) / 2
    return wide > 0.25 && wide < 5 && (this.sway > 0 || ry > wide * 0.55)
  }

  /** Where the pen is now, for `soften`. */
  mark() {
    return this.idx.length
  }

  /**
   * Rounds what was drawn since `from` with triangles of its own: faces that
   * meet at less than the crease become one curved skin. `cuts` is how often
   * each edge is divided, by the size of the thing if not given.
   */
  soften(from: number, cuts?: number) {
    if (this.fine && !this.crisp) soften(this, from, cuts)
  }
}

/** Filled in by foliage.ts, which needs this file first. */
export const grow: { bush: ((r: number) => Model) | null } = { bush: null }

/** Steps in a metre of the `lane` attribute. */
export const LANE_ACROSS = 256
export const LANE_ALONG = 10

// These run over millions of numbers, so each is a small function of its own.
function bytes(from: Float32Array, to: Uint8Array, at: number) {
  for (let i = 0; i < from.length; i++) {
    const v = from[i]
    to[at + i] = v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0
  }
}
function shifted(from: Uint32Array, to: Uint32Array, at: number, by: number) {
  for (let i = 0; i < from.length; i++) to[at + i] = from[i] + by
}
function paved(from: Float32Array, to: Int16Array, corner: number) {
  for (let i = 0; i < from.length; i += 3) {
    const k = (corner + from[i]) * 2
    to[k] = Math.round(clamp(from[i + 1], -127, 127) * LANE_ACROSS)
    to[k + 1] = Math.round(from[i + 2] * LANE_ALONG)
  }
}

/** One mesh of all bags, with a normal at every corner. */
export function* geometrySteps(
  bags: readonly Bag[],
  /** Adds the triangles of all middle versions after all others. */
  middle = false,
): Steps<T.BufferGeometry> {
  return geometryFrom(yield* rawSteps(bags, middle))
}

/** The numbers of all bags in one, with a normal at every corner. */
export function* rawSteps(bags: readonly Bag[], middle = false): Steps<Raw> {
  let verts = 0
  let count = 0
  for (const b of bags) {
    verts += b.pos.length / 3
    count += b.idx.length + (middle ? b.mid.length : 0)
  }
  const pos = new Float32Array(verts * 3)
  const col = new Float32Array(verts * 3)
  const fx = new Uint8Array(verts * 4)
  const nor = new Int16Array(verts * 4)
  const idx = new Uint32Array(count)
  // Whole numbers save half the memory: 4 mm across, 10 cm along.
  const lane = bags.some((b) => b.lane.length)
    ? new Int16Array(verts * 2)
    : null
  const parts: [number, number][][] = []
  let v = 0
  let at = 0
  let work = 0
  for (const b of bags) {
    pos.set(b.pos.all, v * 3)
    col.set(b.col.all, v * 3)
    nor.set(b.nor.all, v * 4)
    bytes(b.fx.all, fx, v * 4)
    shifted(b.idx.all, idx, at, v)
    if (lane) paved(b.lane.all, lane, v)
    v += b.pos.length / 3
    parts.push([[at, at + b.idx.length]])
    at += b.idx.length
    if ((work += b.idx.length) > 60_000) {
      work = 0
      yield 'merge'
    }
  }
  if (middle) {
    v = 0
    for (const [i, b] of bags.entries()) {
      shifted(b.mid.all, idx, at, v)
      if (b.mid.length) parts[i].push([at, at + b.mid.length])
      at += b.mid.length
      v += b.pos.length / 3
      if ((work += b.mid.length) > 200_000) {
        work = 0
        yield 'merge'
      }
    }
  }
  return yield* smoothed(
    { pos, col, fx, nor, lane, idx },
    (v) => {
      const crease = nor[v * 4 + 3]
      if (crease === ROLL) return MEETS.ground
      return crease === CRAG || crease === JOINED ? MEETS.all : MEETS.near
    },
    parts,
  )
}

export function geometryFrom(all: Raw) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(all.pos, 3))
  g.setAttribute('color', new T.BufferAttribute(all.col, 3))
  g.setAttribute('fx', new T.BufferAttribute(all.fx, 4, true))
  // The fourth number is the grain of a flat face, and 0 on a round one.
  // Shaders of three read three of them, so there is a second name for all four.
  const normal = new T.BufferAttribute(all.nor, 4, true)
  g.setAttribute('normal', normal)
  g.setAttribute('turned', normal)
  if (all.lane) g.setAttribute('lane', new T.BufferAttribute(all.lane, 2))
  const small = all.pos.length / 3 <= 65535
  g.setIndex(
    new T.BufferAttribute(small ? new Uint16Array(all.idx) : all.idx, 1),
  )
  return g
}

/** The same, all at once. */
export const geometryOf = (bags: readonly Bag[]) => rush(geometrySteps(bags))

export function canvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!, w, h)
  const tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function disposeObject(root: T.Object3D) {
  const items = new Set<{ dispose(): void }>()
  root.traverse((m) => {
    if (m instanceof T.InstancedMesh) items.add(m)
    if (m instanceof T.SkinnedMesh) items.add(m.skeleton)
    if (!(m instanceof T.Mesh)) return
    items.add(m.geometry)
    const list = Array.isArray(m.material) ? m.material : [m.material]
    for (const mat of list) {
      items.add(mat)
      const map = (mat as T.MeshLambertMaterial).map
      if (map) items.add(map)
      const uniforms = (mat as T.ShaderMaterial).uniforms
      if (uniforms)
        for (const u of Object.values(uniforms))
          if (u.value instanceof T.Texture && !u.value.isRenderTargetTexture)
            items.add(u.value)
    }
  })
  for (const item of items) item.dispose()
}
