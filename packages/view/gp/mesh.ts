import * as T from 'three'
import { type Raw, smoothed } from './normals'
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

const mixed = new T.Color()
export function blendInk(a: string, b: string, u: number, out = mixed) {
  return out.copy(ink(a)).lerp(ink(b), u)
}

const e3 = new T.Euler()
const q4 = new T.Quaternion()
const p3 = new T.Vector3()
const s3 = new T.Vector3()
const m4 = new T.Matrix4()
const n4 = new T.Matrix4()
const v3 = new T.Vector3()
const axis = new T.Vector3()
const up = new T.Vector3(0, 1, 0)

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

  /** In threes. */
  push(a: number, b: number, c: number, ...more: number[]) {
    let i = this.room(3 + more.length)
    const { list } = this
    list[i++] = a
    list[i++] = b
    list[i++] = c
    for (const n of more) list[i++] = n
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
  private frame = new T.Matrix4()
  private set = false

  place(x: number, y: number, z: number, yaw = 0, scale = 1, tilt = 0) {
    this.frame.compose(
      p3.set(x, y, z),
      q4.setFromEuler(e3.set(tilt, -yaw, 0, 'YXZ')),
      s3.setScalar(scale),
    )
    this.set = true
    return this
  }

  home() {
    this.set = false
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
  }

  /** Turns what was drawn since `from` within the frame of the last `place`. */
  rework(from: number, turn: (v: T.Vector3) => void) {
    if (this.set) unframe.copy(this.frame).invert()
    for (let i = from; i < this.pos.length; i += 3) {
      v3.fromArray(this.pos.raw, i)
      if (this.set) v3.applyMatrix4(unframe)
      turn(v3)
      if (this.set) v3.applyMatrix4(this.frame)
      v3.toArray(this.pos.raw, i)
    }
  }

  get tris() {
    return this.idx.length / 3
  }

  vert(x: number, y: number, z: number, c: T.Color, shade = 1) {
    const i = this.pos.length / 3
    if (this.set) {
      const m = this.frame.elements
      this.pos.push(
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
      )
    } else this.pos.push(x, y, z)
    const k = shade * this.shade
    this.col.push(c.r * k, c.g * k, c.b * k)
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
    return i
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

  geo(g: T.BufferGeometry, color: string | T.Color, m?: T.Matrix4) {
    const c = ink(color)
    const p = g.getAttribute('position')
    const base = this.pos.length / 3
    for (let i = 0; i < p.count; i++) {
      v3.fromBufferAttribute(p, i)
      if (m) v3.applyMatrix4(m)
      this.vert(v3.x, v3.y, v3.z, c)
    }
    const flip = m ? m.determinant() < 0 : false
    const n = g.index ? g.index.count : p.count
    for (let i = 0; i < n; i += 3) {
      const a = base + (g.index ? g.index.getX(i) : i)
      const b = base + (g.index ? g.index.getX(i + 1) : i + 1)
      const d = base + (g.index ? g.index.getX(i + 2) : i + 2)
      if (flip) this.idx.push(a, d, b)
      else this.idx.push(a, b, d)
    }
    g.dispose()
  }

  /** Centred on x, y and z. */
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
    const c = ink(color)
    if (turn)
      m4.compose(
        p3.set(x, y, z),
        q4.setFromEuler(e3.set(turn.x ?? 0, turn.y ?? 0, turn.z ?? 0, 'XYZ')),
        s3.set(1, 1, 1),
      )
    const base = this.pos.length / 3
    const low = h > 0.8 ? this.foot : 1
    for (let i = 0; i < 8; i++) {
      const px = (i & 1 ? 0.5 : -0.5) * w
      const py = (i & 2 ? 0.5 : -0.5) * h
      const pz = (i & 4 ? 0.5 : -0.5) * d
      if (turn) axis.set(px, py, pz).applyMatrix4(m4)
      else axis.set(px + x, py + y, pz + z)
      this.vert(axis.x, axis.y, axis.z, c, i & 2 ? 1 : low)
    }
    // Nobody sees under something that stands on the ground.
    const faces = h > 1.2 ? 5 : 6
    for (let i = 0; i < faces; i++) {
      const [a, b, e, f] = BOX[i]
      this.idx.push(base + a, base + b, base + e, base + a, base + e, base + f)
    }
  }

  /** A tapered post between two points. */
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
    const c = ink(color)
    axis.set(x1 - x0, y1 - y0, z1 - z0)
    const len = axis.length() || 1
    q4.setFromUnitVectors(up, axis.divideScalar(len))
    n4.compose(p3.set(x0, y0, z0), q4, s3.set(1, 1, 1))
    const base = this.pos.length / 3
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2
      const dx = Math.cos(a)
      const dz = Math.sin(a)
      axis.set(dx * r0, 0, dz * r0).applyMatrix4(n4)
      this.vert(axis.x, axis.y, axis.z, c, 0.86)
      axis.set(dx * r1, len, dz * r1).applyMatrix4(n4)
      this.vert(axis.x, axis.y, axis.z, c)
    }
    for (let i = 0; i < sides; i++) {
      const a = base + i * 2
      const b = base + ((i + 1) % sides) * 2
      if (r1 > 0) this.idx.push(a, a + 1, b + 1, a, b + 1, b)
      else this.idx.push(a, a + 1, b)
    }
    if (cap && r1 > 0)
      for (let i = 1; i < sides - 1; i++)
        this.idx.push(base + 1, base + (i + 1) * 2 + 1, base + i * 2 + 1)
  }

  /** An upright cone whose foot is darker than its tip. */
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
    const c = ink(color)
    const base = this.pos.length / 3
    const sway = this.sway
    this.vert(x, y + h, z, c, 1.12)
    this.sway = sway * 0.55
    for (let i = 0; i < sides; i++) {
      const a = turn + (i / sides) * Math.PI * 2
      this.vert(x + Math.cos(a) * r, y, z + Math.sin(a) * r, c, low)
    }
    this.sway = sway
    for (let i = 0; i < sides; i++)
      this.idx.push(base, base + 1 + ((i + 1) % sides), base + 1 + i)
  }

  /** A rough lump: rocks, bushes and leaf crowns. */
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
    const g = new T.IcosahedronGeometry(1, detail)
    const p = g.getAttribute('position')
    const c = ink(color)
    const cap = top ? ink(top) : c
    const base = this.pos.length / 3
    for (let i = 0; i < p.count; i += 3) {
      // One colour for each facet keeps the edges crisp.
      let high = 0
      for (let k = 0; k < 3; k++) high += p.getY(i + k) / 3
      const tone = high > 0.45 ? cap : c
      const shade = 0.78 + 0.3 * clamp(high * 0.5 + 0.5, 0, 1)
      for (let k = 0; k < 3; k++) {
        const vx = p.getX(i + k)
        const vy = p.getY(i + k)
        const vz = p.getZ(i + k)
        const bump =
          0.82 +
          0.36 * hash2(Math.round(vx * 50) + seed, Math.round(vz * 50 + vy * 9))
        this.vert(
          x + vx * rx * bump,
          y + vy * ry * bump,
          z + vz * rz * bump,
          tone,
          shade,
        )
      }
      this.idx.push(base + i, base + i + 1, base + i + 2)
    }
    g.dispose()
  }
}

const BOX = [
  [0, 4, 6, 2],
  [5, 1, 3, 7],
  [1, 0, 2, 3],
  [4, 5, 7, 6],
  [2, 6, 7, 3],
  [0, 1, 5, 4],
] as const

/** Steps in a metre of the `lane` attribute. */
export const LANE_ACROSS = 256
export const LANE_ALONG = 10

/** One mesh of all bags, with a normal at every corner. */
export function* geometrySteps(bags: readonly Bag[]): Steps<T.BufferGeometry> {
  let verts = 0
  let count = 0
  for (const b of bags) {
    verts += b.pos.length / 3
    count += b.idx.length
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
  let v = 0
  let at = 0
  let work = 0
  for (const b of bags) {
    pos.set(b.pos.all, v * 3)
    col.set(b.col.all, v * 3)
    nor.set(b.nor.all, v * 4)
    const from = b.fx.raw
    for (let i = 0; i < b.fx.length; i++)
      fx[v * 4 + i] = Math.round(clamp(from[i], 0, 1) * 255)
    const list = b.idx.raw
    for (let i = 0; i < b.idx.length; i++) idx[at + i] = list[i] + v
    const way = b.lane.raw
    for (let i = 0; lane && i < b.lane.length; i += 3) {
      const k = (v + way[i]) * 2
      lane[k] = Math.round(clamp(way[i + 1], -127, 127) * LANE_ACROSS)
      lane[k + 1] = Math.round(way[i + 2] * LANE_ALONG)
    }
    v += b.pos.length / 3
    at += b.idx.length
    if ((work += b.idx.length) > 150_000) {
      work = 0
      yield 'merge'
    }
  }
  const all: Raw = yield* smoothed(
    { pos, col, fx, nor, lane, idx },
    (v) => nor[v * 4 + 3] === ROLL,
  )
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
