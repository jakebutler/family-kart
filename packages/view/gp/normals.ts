import type { Steps } from './steps'

/**
 * Smooth normals for shapes that were drawn without any. Faces that meet at
 * less than the pen's `crease` share a normal, all others keep an edge between
 * them. A corner that needs two normals is split in two.
 */

/** Numbers of a mesh in the making. `extra` holds corners added by splits. */
export type Raw = {
  pos: Float32Array
  col: Float32Array
  fx: Uint8Array
  /**
   * Four for each corner. A normal that is known has its length and the grain
   * in its last number. One that is not is 0 0 0, then the crease in degrees.
   */
  nor: Int16Array
  lane: Int16Array | null
  idx: Uint32Array
}

/** What a full normal measures in `nor`. */
export const UNIT = 32767
/** The last number of a normal is a whole number up to 127 over this. */
export const GRAIN = 258

/** Corners closer than this are one: a few millimetres, or 5 cm of ground. */
const FINE = 1 / 0.004
const LOOSE = 1 / 0.05
/** Keeps round numbers away from where rounding turns. */
const SHIFT = 0.137

/**
 * How the grain of a flat face lies: 1 to 127 for 0 to 180 degrees round its
 * normal `n`, from the level direction. `g` is any direction in the face.
 */
export function grainOf(
  nx: number,
  ny: number,
  nz: number,
  gx: number,
  gy: number,
  gz: number,
) {
  // t runs level: up x n. b = n x t.
  let [tx, tz] = [nz, -nx]
  const l = Math.hypot(tx, tz)
  if (Math.abs(ny) > 0.99 || l < 1e-6) [tx, tz] = [1, 0]
  else {
    tx /= l
    tz /= l
  }
  const bx = ny * tz
  const by = nz * tx - nx * tz
  const bz = -ny * tx
  let a = Math.atan2(gx * bx + gy * by + gz * bz, gx * tx + gz * tz)
  if (a < 0) a += Math.PI
  if (a > Math.PI - 0.013) a = 0
  return 1 + Math.round((126 * a) / Math.PI)
}

/** Numbers places from 0, each different one once. */
export class Grid {
  /** Four for each slot: a place, and its number plus 1. */
  private slots: Int32Array
  private mask: number
  size = 0

  constructor(most: number) {
    let n = 1024
    while (n < most * 1.4) n *= 2
    this.slots = new Int32Array(n * 4)
    this.mask = n - 1
  }

  /** Forgets all places, and makes room for so many. */
  clear(most: number) {
    let n = 1024
    while (n < most * 1.4) n *= 2
    this.size = 0
    this.mask = n - 1
    if (n * 4 > this.slots.length) this.slots = new Int32Array(n * 4)
    else this.slots.fill(0, 0, n * 4)
  }

  /** The number of this place, new or known. */
  at(x: number, y: number, z: number) {
    const { slots, mask } = this
    let h =
      Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)
    h = (h ^ (h >>> 13)) & mask
    for (;;) {
      const i = h * 4
      const k = slots[i + 3]
      if (!k) {
        slots[i] = x
        slots[i + 1] = y
        slots[i + 2] = z
        return (slots[i + 3] = ++this.size) - 1
      }
      if (slots[i] === x && slots[i + 1] === y && slots[i + 2] === z)
        return k - 1
      h = (h + 1) & mask
    }
  }
}

/** The angle whose cosine this is, to a hundredth of a degree. */
function angle(d: number) {
  const x = d < 0 ? -d : d
  if (x >= 1) return d < 0 ? Math.PI : 0
  const a =
    Math.sqrt(1 - x) *
    (1.5707288 + x * (-0.2121144 + x * (0.074261 - 0.0187293 * x)))
  return d < 0 ? Math.PI - a : a
}

/** How a corner looks for its neighbours. */
export const MEETS = {
  /** Within the shapes that were drawn in the same part. */
  near: 0,
  /** Everywhere: for road and rock, which run on from part to part. */
  all: 1,
  /** Everywhere and across small gaps: open ground bends as one sheet. */
  ground: 2,
} as const

/** Faces done in one go. */
const GO = 12_000

/**
 * Finds every normal that is missing. `parts` are stretches of the index that
 * were drawn by one pen: most shapes lie in one of them, and small lists are
 * much quicker to search than one of everything.
 */
export function* smoothed(
  raw: Raw,
  meets: (v: number) => number = () => MEETS.near,
  parts: readonly (readonly (readonly [number, number])[])[] = [
    [[0, raw.idx.length]],
  ],
): Steps<Raw> {
  // Faces that have a corner without a normal: part by part from the front,
  // and from the back those that look everywhere.
  const todo = new Uint32Array(raw.idx.length / 3)
  let front = 0
  let back = todo.length
  const lists: [number, number][] = []
  const gather = (from: number, to: number) => {
    const { nor, idx } = raw
    for (let i = from; i < to; i += 3) {
      for (let k = 0; k < 3; k++) {
        const n = idx[i + k] * 4
        if (nor[n] !== 0 || nor[n + 1] !== 0 || nor[n + 2] !== 0) continue
        if (meets(idx[i + k])) todo[--back] = i
        else todo[front++] = i
        break
      }
    }
  }
  for (const spans of parts) {
    const from = front
    for (const [a, b] of spans)
      for (let i = a; i < b; i += 150_000) {
        gather(i, Math.min(b, i + 150_000))
        yield 'normals'
      }
    if (front > from) lists.push([from, front])
  }
  if (back < todo.length) lists.push([back, todo.length])
  if (!lists.length) return raw

  const most = lists.reduce((n, [a, b]) => Math.max(n, b - a), 0)
  const w = new Smoother(raw, meets, todo, most)
  for (const [a, b] of lists) {
    w.begin(a, b)
    for (const pass of [w.measure, w.count, w.fill, w.solve])
      for (let i = a; i < b; i += GO) {
        pass.call(w, i, Math.min(b, i + GO))
        if (b - a > GO / 4) yield 'normals'
      }
    yield 'normals'
  }
  return yield* w.done()
}

class Smoother {
  private face: Float32Array
  /** Area times the angle at each corner. */
  private heft: Float32Array
  private spot: Int32Array
  private grid = new Grid(1000)
  /** Where the corners at each spot begin in `around`. */
  private from: Uint32Array
  private put: Uint32Array
  private around: Uint32Array
  private a = 0
  // The normals found so far for each corner, as a chain of copies.
  private verts: number
  private next: Int32Array
  private used: Uint8Array
  private fresh: Uint8Array
  private crease: Uint8Array
  private more: number[] = []
  private moreNor: number[] = []
  private moreNext: number[] = []
  private cos = Float32Array.from({ length: 256 }, (_, d) =>
    d >= 180 ? -2 : Math.cos((d * Math.PI) / 180) - 1e-4,
  )

  constructor(
    private raw: Raw,
    private meets: (v: number) => number,
    private todo: Uint32Array,
    most: number,
  ) {
    const verts = (this.verts = raw.pos.length / 3)
    this.face = new Float32Array(most * 3)
    this.heft = new Float32Array(most * 3)
    this.spot = new Int32Array(verts).fill(-1)
    this.from = new Uint32Array(most * 3 + 1)
    this.put = new Uint32Array(most * 3 + 1)
    this.around = new Uint32Array(most * 3)
    this.next = new Int32Array(verts).fill(-1)
    this.used = new Uint8Array(verts)
    this.fresh = new Uint8Array(verts)
    this.crease = new Uint8Array(verts)
  }

  begin(a: number, b: number) {
    this.a = a
    this.grid.clear(Math.min(this.verts, (b - a) * 3))
    this.from.fill(0, 0, (b - a) * 3 + 1)
  }

  measure(f0: number, f1: number) {
    const { face, heft, spot, grid, todo, a: base, fresh, crease } = this
    const { pos, idx, nor } = this.raw
    for (let f = f0; f < f1; f++) {
      const i = todo[f]
      const o = (f - base) * 3
      const a = idx[i] * 3
      const b = idx[i + 1] * 3
      const c = idx[i + 2] * 3
      const ux = pos[b] - pos[a]
      const uy = pos[b + 1] - pos[a + 1]
      const uz = pos[b + 2] - pos[a + 2]
      const vx = pos[c] - pos[a]
      const vy = pos[c + 1] - pos[a + 1]
      const vz = pos[c + 2] - pos[a + 2]
      const x = uy * vz - uz * vy
      const y = uz * vx - ux * vz
      const z = ux * vy - uy * vx
      const area = Math.sqrt(x * x + y * y + z * z)
      if (area > 1e-12) {
        face[o] = x / area
        face[o + 1] = y / area
        face[o + 2] = z / area
        const wx = ux - vx
        const wy = uy - vy
        const wz = uz - vz
        const lu = Math.sqrt(ux * ux + uy * uy + uz * uz)
        const lv = Math.sqrt(vx * vx + vy * vy + vz * vz)
        const lw = Math.sqrt(wx * wx + wy * wy + wz * wz)
        const at = angle((ux * vx + uy * vy + uz * vz) / (lu * lv))
        const bt = angle((ux * wx + uy * wy + uz * wz) / (lu * lw))
        heft[o] = area * at
        heft[o + 1] = area * bt
        heft[o + 2] = area * Math.max(0, Math.PI - at - bt)
      } else {
        face[o] = face[o + 1] = face[o + 2] = 0
        heft[o] = heft[o + 1] = heft[o + 2] = 0
      }
      for (let k = 0; k < 3; k++) {
        const v = idx[i + k]
        if (spot[v] >= 0) continue
        const n = v * 4
        if (nor[n] === 0 && nor[n + 1] === 0 && nor[n + 2] === 0) {
          fresh[v] = 1
          crease[v] = nor[n + 3]
        }
        const ground = this.meets(v) === MEETS.ground
        const q = ground ? LOOSE : FINE
        const p = v * 3
        spot[v] = grid.at(
          Math.round(pos[p] * q + SHIFT),
          // Ground never meets a model.
          Math.round(pos[p + 1] * q + SHIFT) * 2 + (ground ? 1 : 0),
          Math.round(pos[p + 2] * q + SHIFT),
        )
      }
    }
  }

  count(f0: number, f1: number) {
    const { spot, from, todo } = this
    const { idx } = this.raw
    for (let f = f0; f < f1; f++) {
      const i = todo[f]
      from[spot[idx[i]] + 1]++
      from[spot[idx[i + 1]] + 1]++
      from[spot[idx[i + 2]] + 1]++
    }
  }

  fill(f0: number, f1: number) {
    const { spot, from, put, todo, around, a, grid } = this
    const { idx } = this.raw
    if (f0 === a) {
      for (let i = 0; i < grid.size; i++) from[i + 1] += from[i]
      put.set(from.subarray(0, grid.size + 1))
    }
    for (let f = f0; f < f1; f++) {
      const i = todo[f]
      const o = (f - a) * 3
      around[put[spot[idx[i]]]++] = o
      around[put[spot[idx[i + 1]]]++] = o + 1
      around[put[spot[idx[i + 2]]]++] = o + 2
    }
  }

  solve(f0: number, f1: number) {
    const { face, heft, spot, from, around, todo, a, fresh, crease, cos } = this
    const { pos, idx, nor } = this.raw
    for (let f = f0; f < f1; f++) {
      const i = todo[f]
      const o = (f - a) * 3
      const fx = face[o]
      const fy = face[o + 1]
      const fz = face[o + 2]
      let grain = -1
      for (let k = 0; k < 3; k++) {
        const v = idx[i + k]
        if (!fresh[v]) continue
        const s = spot[v]
        const least = cos[crease[v]]
        let x = 0
        let y = 0
        let z = 0
        let flat = true
        const end = from[s + 1]
        for (let j = from[s]; j < end; j++) {
          const c = around[j]
          const g = c - (c % 3)
          const dot = face[g] * fx + face[g + 1] * fy + face[g + 2] * fz
          if (dot < least) continue
          if (dot < 0.9995) flat = false
          const w = heft[c]
          x += face[g] * w
          y += face[g + 1] * w
          z += face[g + 2] * w
        }
        const len = Math.sqrt(x * x + y * y + z * z)
        if (len >= 1e-14) {
          x /= len
          y /= len
          z /= len
        } else if (fx || fy || fz) {
          x = fx
          y = fy
          z = fz
        } else {
          x = z = 0
          y = 1
        }
        if (flat && grain < 0) grain = grainAlong(pos, idx, i, fx, fy, fz)
        idx[i + k] = this.copy(
          v,
          nor,
          Math.round(x * UNIT),
          Math.round(y * UNIT),
          Math.round(z * UNIT),
          flat ? grain * GRAIN : 0,
        )
      }
    }
  }

  /** The corner at the place of `v` that has this normal, new or known. */
  private copy(
    v: number,
    nor: Int16Array,
    x: number,
    y: number,
    z: number,
    w: number,
  ) {
    const { verts, used, next, more, moreNor, moreNext } = this
    const at = v * 4
    if (!used[v]) {
      used[v] = 1
      nor[at] = x
      nor[at + 1] = y
      nor[at + 2] = z
      nor[at + 3] = w
      return v
    }
    if (
      nor[at] === x &&
      nor[at + 1] === y &&
      nor[at + 2] === z &&
      nor[at + 3] === w
    )
      return v
    let last = -1
    for (let c = next[v]; c >= 0; c = moreNext[c]) {
      const m = c * 4
      if (
        moreNor[m] === x &&
        moreNor[m + 1] === y &&
        moreNor[m + 2] === z &&
        moreNor[m + 3] === w
      )
        return verts + c
      last = c
    }
    const c = more.length
    more.push(v)
    moreNor.push(x, y, z, w)
    moreNext.push(-1)
    if (last < 0) next[v] = c
    else moreNext[last] = c
    return verts + c
  }

  *done(): Steps<Raw> {
    const { raw, more, verts } = this
    if (!more.length) return raw
    const from = Uint32Array.from(more)
    yield 'normals'
    const grow = <A extends Float32Array | Uint8Array | Int16Array>(
      list: A,
      wide: number,
    ) => {
      const Kind = list.constructor as new (n: number) => A
      const out = new Kind((verts + from.length) * wide)
      out.set(list)
      for (let j = 0; j < from.length; j++) {
        const [a, b] = [(verts + j) * wide, from[j] * wide]
        for (let c = 0; c < wide; c++) out[a + c] = list[b + c]
      }
      return out
    }
    const nor = new Int16Array((verts + from.length) * 4)
    nor.set(raw.nor)
    nor.set(this.moreNor, verts * 4)
    yield 'normals'
    const pos = grow(raw.pos, 3)
    yield 'normals'
    const col = grow(raw.col, 3)
    yield 'normals'
    const fx = grow(raw.fx, 4)
    yield 'normals'
    const lane = raw.lane && grow(raw.lane, 2)
    return { pos, col, fx, nor, lane, idx: raw.idx }
  }
}

/**
 * Half of a long board tells which way its grain runs: along the longer of the
 * two sides that meet at a right angle. Anything else has level grain.
 */
function grainAlong(
  pos: Float32Array,
  idx: Uint32Array,
  i: number,
  nx: number,
  ny: number,
  nz: number,
) {
  for (let k = 0; k < 3; k++) {
    const a = idx[i + k] * 3
    const b = idx[i + ((k + 1) % 3)] * 3
    const c = idx[i + ((k + 2) % 3)] * 3
    const ux = pos[b] - pos[a]
    const uy = pos[b + 1] - pos[a + 1]
    const uz = pos[b + 2] - pos[a + 2]
    const vx = pos[c] - pos[a]
    const vy = pos[c + 1] - pos[a + 1]
    const vz = pos[c + 2] - pos[a + 2]
    const u = ux * ux + uy * uy + uz * uz
    const v = vx * vx + vy * vy + vz * vz
    const dot = ux * vx + uy * vy + uz * vz
    if (dot * dot > u * v * 0.0025) continue
    if (u > v * 1.7) return grainOf(nx, ny, nz, ux, uy, uz)
    if (v > u * 1.7) return grainOf(nx, ny, nz, vx, vy, vz)
    return 1
  }
  return 1
}
