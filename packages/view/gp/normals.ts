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
  private slots: Int32Array
  private mask: number
  private keys: Int32Array
  size = 0

  constructor(most: number) {
    let n = 1024
    while (n < most * 2) n *= 2
    this.slots = new Int32Array(n).fill(-1)
    this.mask = n - 1
    this.keys = new Int32Array(most * 3)
  }

  /** The number of this place, new or known. */
  at(x: number, y: number, z: number) {
    const { slots, keys, mask } = this
    let h =
      Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)
    h = (h ^ (h >>> 13)) & mask
    for (;;) {
      const k = slots[h]
      if (k < 0) break
      if (keys[k * 3] === x && keys[k * 3 + 1] === y && keys[k * 3 + 2] === z)
        return k
      h = (h + 1) & mask
    }
    const k = this.size++
    slots[h] = k
    keys[k * 3] = x
    keys[k * 3 + 1] = y
    keys[k * 3 + 2] = z
    return k
  }
}

/**
 * Finds every normal that is missing. `rolls` says that a corner lies on open
 * ground, which bends as one sheet across small gaps.
 */
export function* smoothed(
  raw: Raw,
  rolls: (v: number) => boolean = () => false,
): Steps<Raw> {
  const { pos, nor, idx } = raw
  const verts = pos.length / 3
  const known = (v: number) =>
    nor[v * 4] !== 0 || nor[v * 4 + 1] !== 0 || nor[v * 4 + 2] !== 0

  // Faces that have a corner without a normal.
  const todo: number[] = []
  for (let i = 0; i < idx.length; i += 3) {
    if (i % 600_000 === 599_997) yield 'normals'
    if (!known(idx[i]) || !known(idx[i + 1]) || !known(idx[i + 2])) todo.push(i)
  }
  if (!todo.length) return raw
  yield 'normals'

  const n = todo.length
  const face = new Float32Array(n * 3)
  /** Area times the angle at each corner. */
  const heft = new Float32Array(n * 3)
  const spot = new Int32Array(verts).fill(-1)
  const grid = new Grid(Math.min(verts, n * 3))
  for (let f = 0; f < n; f++) {
    if (f % 16_000 === 15_999) yield 'normals'
    const i = todo[f]
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]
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
      face[f * 3] = x / area
      face[f * 3 + 1] = y / area
      face[f * 3 + 2] = z / area
      const lu = Math.sqrt(ux * ux + uy * uy + uz * uz)
      const lv = Math.sqrt(vx * vx + vy * vy + vz * vz)
      const lw = Math.hypot(ux - vx, uy - vy, uz - vz)
      const angle = (d: number) => Math.acos(d < -1 ? -1 : d > 1 ? 1 : d)
      const at = angle((ux * vx + uy * vy + uz * vz) / (lu * lv))
      const bt = angle(
        (ux * (ux - vx) + uy * (uy - vy) + uz * (uz - vz)) / (lu * lw),
      )
      heft[f * 3] = area * at
      heft[f * 3 + 1] = area * bt
      heft[f * 3 + 2] = area * Math.max(0, Math.PI - at - bt)
    }
    for (let k = 0; k < 3; k++) {
      const v = idx[i + k]
      if (spot[v] >= 0) continue
      const ground = rolls(v)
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
  yield 'normals'

  // The corners at each spot, one list after the other.
  const from = new Uint32Array(grid.size + 1)
  for (let f = 0; f < n; f++) {
    if (f % 100_000 === 99_999) yield 'normals'
    for (let k = 0; k < 3; k++) from[spot[idx[todo[f] + k]] + 1]++
  }
  for (let i = 0; i < grid.size; i++) from[i + 1] += from[i]
  const fill = from.slice()
  const around = new Uint32Array(n * 3)
  yield 'normals'
  for (let f = 0; f < n; f++) {
    if (f % 60_000 === 59_999) yield 'normals'
    for (let k = 0; k < 3; k++)
      around[fill[spot[idx[todo[f] + k]]]++] = f * 3 + k
  }
  yield 'normals'

  // The normals found so far for each corner, as a chain of copies.
  const next = new Int32Array(verts).fill(-1)
  const used = new Uint8Array(verts)
  const more: number[] = []
  const moreNor: number[] = []
  const moreNext: number[] = []
  const chain = (v: number) => (v < verts ? next[v] : moreNext[v - verts])
  const same = (v: number, x: number, y: number, z: number, w: number) => {
    const [list, at] = v < verts ? [nor, v * 4] : [moreNor, (v - verts) * 4]
    return (
      list[at] === x &&
      list[at + 1] === y &&
      list[at + 2] === z &&
      list[at + 3] === w
    )
  }
  const fresh = new Uint8Array(verts)
  const crease = new Uint8Array(verts)
  for (let v = 0; v < verts; v++) {
    if (v % 400_000 === 399_999) yield 'normals'
    if (known(v)) continue
    fresh[v] = 1
    crease[v] = nor[v * 4 + 3]
  }
  const cos = Float32Array.from({ length: 256 }, (_, d) =>
    d >= 180 ? -2 : Math.cos((d * Math.PI) / 180) - 1e-4,
  )
  for (let f = 0; f < n; f++) {
    if (f % 10_000 === 9_999) yield 'normals'
    const i = todo[f]
    const fx = face[f * 3]
    const fy = face[f * 3 + 1]
    const fz = face[f * 3 + 2]
    let grain = -1
    for (let k = 0; k < 3; k++) {
      const v = idx[i + k]
      if (!fresh[v]) continue
      const s = spot[v]
      const least = cos[crease[v]]
      let [x, y, z] = [0, 0, 0]
      let flat = true
      for (let j = from[s]; j < from[s + 1]; j++) {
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
      if (len < 1e-14) {
        ;[x, y, z] = fx || fy || fz ? [fx, fy, fz] : [0, 1, 0]
      } else {
        x /= len
        y /= len
        z /= len
      }
      if (flat && grain < 0) grain = grainAlong(pos, idx, i, fx, fy, fz)
      const w = flat ? grain * GRAIN : 0
      x = Math.round(x * UNIT)
      y = Math.round(y * UNIT)
      z = Math.round(z * UNIT)
      if (!used[v]) {
        used[v] = 1
        const at = v * 4
        nor[at] = x
        nor[at + 1] = y
        nor[at + 2] = z
        nor[at + 3] = w
        continue
      }
      let c = v
      let last = v
      while (c >= 0 && !same(c, x, y, z, w)) {
        last = c
        c = chain(c)
      }
      if (c < 0) {
        c = verts + more.length
        more.push(v)
        moreNor.push(x, y, z, w)
        moreNext.push(-1)
        if (last < verts) next[last] = c
        else moreNext[last - verts] = c
      }
      idx[i + k] = c
    }
  }
  if (!more.length) return raw
  yield 'normals'

  const grow = <A extends Float32Array | Uint8Array | Int16Array>(
    list: A,
    wide: number,
  ) => {
    const Kind = list.constructor as new (n: number) => A
    const out = new Kind((verts + more.length) * wide)
    out.set(list)
    for (let j = 0; j < more.length; j++)
      for (let c = 0; c < wide; c++)
        out[(verts + j) * wide + c] = list[more[j] * wide + c]
    return out
  }
  const wide = grow(nor, 4)
  wide.set(moreNor, verts * 4)
  yield 'normals'
  const places = grow(pos, 3)
  yield 'normals'
  const col = grow(raw.col, 3)
  yield 'normals'
  const fx = grow(raw.fx, 4)
  yield 'normals'
  const lane = raw.lane && grow(raw.lane, 2)
  return { pos: places, col, fx, nor: wide, lane, idx }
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
