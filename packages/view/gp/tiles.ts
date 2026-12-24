import * as T from 'three'
import type { GpTrack } from '../../gp/types'
import type { Spot } from './clones'
import { MIDDLE } from './forms'
import { Lamps } from './lamps'
import { Bag, KIND, kindOf, ROLLING } from './mesh'
import { Grid } from './normals'
import type { GpCaps } from './quality'
import type { Steps } from './steps'

/** Metres of road whose surroundings are built and swapped together. */
export const CHUNK = 40
/** Metres along each side of the squares that are left out together. */
export const TILE = 26

export type Turf = {
  /** 1 is a lush meadow, 0 is none. */
  density: number
  height: number
  /** Colour that blades fade to: straw, frost or fresh green. */
  tip: string
  flowers: string[]
  /** Lawns cut so short that no blade shows, such as a soccer field. */
  bare?(x: number, z: number): boolean
}

/**
 * Lets the colours of open ground run into each other. Corners that stand in
 * one place share theirs, whichever stretch drew them.
 */
export function* calmed(geo: T.BufferGeometry): Steps<void> {
  const pos = geo.getAttribute('position').array
  const fx = geo.getAttribute('fx').array
  const list = geo.index!.array
  const n = pos.length / 3
  const col = geo.getAttribute('color').array
  const spots = new Grid(n)
  const which = new Int32Array(n).fill(-1)
  const sums: number[] = []
  const [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const kind = (v: number) => kindOf(fx[v * 4 + 2])
  const rolls = (v: number) => fx[v * 4] === 0 && ROLLING.includes(kind(v))
  const cliff = (v: number) => fx[v * 4] === 0 && kind(v) === KIND.rock
  for (let i = 0; i < list.length; i += 3) {
    if (i % 90_000 === 0) yield 'calm ground'
    const rock = cliff(list[i])
    if (!rock && !rolls(list[i])) continue
    a.fromArray(pos, list[i] * 3)
    b.fromArray(pos, list[i + 1] * 3).sub(a)
    c.fromArray(pos, list[i + 2] * 3).sub(a)
    const face = b.cross(c)
    // Banks and hills roll. A lump or a cut face does not.
    if (rock ? face.y > 0.85 * face.length() : face.y < 0.42 * face.length())
      continue
    if (face.lengthSq() < 0.09) continue
    const size = Math.sqrt(face.length())
    for (let k = 0; k < 3; k++) {
      const v = list[i + k]
      const at =
        4 *
        spots.at(
          Math.round(pos[v * 3] * 20),
          // Rock and grass keep apart.
          Math.round(pos[v * 3 + 1] * 10) * 2 + (rock ? 1 : 0),
          Math.round(pos[v * 3 + 2] * 20),
        )
      while (sums.length <= at) sums.push(0, 0, 0, 0)
      which[v] = at
      for (let c = 0; c < 3; c++) sums[at + c] += col[v * 3 + c] * size
      sums[at + 3] += size
    }
  }
  for (let v = 0; v < n; v++) {
    if (v % 300_000 === 299_999) yield 'calm ground'
    if (which[v] < 0) continue
    const share = cliff(v) ? 0.75 : 0.85
    for (let c = 0; c < 3; c++) {
      const even = sums[which[v] + c] / sums[which[v] + 3]
      col[v * 3 + c] += (even - col[v * 3 + c]) * share
    }
  }
}

/**
 * Metres from a place to where a lens can be, roughly: the nearest road, less
 * its width and some of the thing's own size.
 */
function besideRoad(track: GpTrack) {
  const { samples } = track
  const cell = 6
  const known = new Map<number, number>()
  return (x: number, z: number) => {
    const ix = Math.round(x / cell)
    const iz = Math.round(z / cell)
    const key = (ix + 4096) * 8192 + iz + 4096
    const old = known.get(key)
    if (old !== undefined) return old
    let best = Infinity
    for (let i = 0; i < samples.length; i += 3) {
      const p = samples[i]
      const d =
        Math.hypot(p.x - ix * cell, p.z - iz * cell) -
        Math.max(p.leftW, p.rightW)
      if (d < best) best = d
    }
    const away = Math.max(0, best * 0.8 - 3)
    known.set(key, away)
    return away
  }
}

/** A stretch of road from which only some of the course can be seen. */
export type Room = {
  s0: number
  s1: number
  /** Stretches whose scenery is drawn while the lens is in here. */
  sees: readonly (readonly [s0: number, s1: number])[]
}

/** Scenery in the making: one near and one far bag for every 40 m of course. */
export class Plot {
  readonly near: Bag[]
  readonly far: Bag[]
  /** Grass and flowers that stand on the meadows near the road. */
  readonly turf: Turf = {
    density: 1,
    height: 1,
    tip: '#b4dc58',
    flowers: ['#ffffff', '#ffe25a', '#ff9ecb'],
  }
  /** Up to 30 of them. Elsewhere all that is near enough is drawn. */
  rooms: readonly Room[] = []
  private n: number

  constructor(
    readonly track: GpTrack,
    /** Lights for the night. See `Lamps.add`. */
    readonly lamps = new Lamps(),
    /** How round near shapes are: see `Bag.fine`. */
    fine = 0,
    /** Phones draw the far shapes only. */
    phone = false,
  ) {
    this.n = Math.ceil(track.lapLength / CHUNK)
    this.near = Array.from({ length: this.n }, () => new Bag())
    this.far = Array.from({ length: this.n }, () => new Bag())
    const reach = besideRoad(track)
    // A clone looks after its own distance, so one of the two is enough.
    for (const b of this.near) b.keep = !phone
    for (const b of this.far) b.keep = phone
    for (const b of this.near) {
      b.fine = fine
      b.reach = reach
    }
  }

  private index(s: number) {
    const lap = this.n * CHUNK
    return Math.floor((((s % lap) + lap) % lap) / CHUNK) % this.n
  }

  /** One bit for each room from which the stretch `i` can be seen. */
  seenFrom(i: number) {
    const lap = this.track.lapLength
    const [a, b] = [i * CHUNK, (i + 1) * CHUNK]
    let bits = 0
    this.rooms.forEach(({ sees }, k) => {
      for (const [s0, s1] of sees)
        for (const turn of [-lap, 0, lap])
          if (s0 + turn < b && s1 + turn > a) bits |= 1 << k
    })
    return bits
  }

  /** The bags of the stretch that holds station `s`: near, then far. */
  at(s: number): [Bag, Bag] {
    const i = this.index(s)
    return [this.near[i], this.far[i]]
  }

  /**
   * Forgets the shapes once they are on their way to the graphics chip: they
   * take a hundred megabytes. `far` false keeps the simple ones.
   */
  empty(far = true) {
    for (const b of this.near) b.empty()
    if (far) for (const b of this.far) b.empty()
  }

  /** Draws the same shape into both. */
  both(s: number, draw: (b: Bag) => void) {
    for (const b of this.at(s)) draw(b)
  }
}

const frustum = new T.Frustum()
const matrix = new T.Matrix4()

/**
 * Lets three draw many stretches of a mesh's index in one call, as it does for
 * its `BatchedMesh`. Shaders built from three's chunks must undefine
 * USE_BATCHING, as nothing here moves on its own. See `place` in world.ts.
 */
export class Stretches {
  private starts = new Int32Array(64)
  private counts = new Int32Array(64)
  private many = 0

  constructor(
    readonly mesh: T.Mesh,
    /** Bytes of one number in the index. */
    private bytes = mesh.geometry.index!.array.BYTES_PER_ELEMENT,
  ) {
    Object.assign(mesh, {
      isBatchedMesh: true,
      colorTexture: null,
      _colorsTexture: null,
      _multiDrawInstances: null,
      _multiDrawStarts: this.starts,
      _multiDrawCounts: this.counts,
      _multiDrawCount: 0,
    })
  }

  clear() {
    this.many = 0
  }

  add(from: number, count: number) {
    const { many, starts, counts, bytes } = this
    // Neighbours are one stretch.
    if (many && starts[many - 1] + counts[many - 1] * bytes === from * bytes) {
      counts[many - 1] += count
      return
    }
    if (many === starts.length) {
      this.starts = new Int32Array(many * 2)
      this.counts = new Int32Array(many * 2)
      this.starts.set(starts)
      this.counts.set(counts)
      Object.assign(this.mesh, {
        _multiDrawStarts: this.starts,
        _multiDrawCounts: this.counts,
      })
    }
    this.starts[many] = from * bytes
    this.counts[many] = count
    this.many++
  }

  /** Call it after the last `add`. */
  done() {
    this.mesh.visible = this.many > 0
    ;(this.mesh as T.Mesh & { _multiDrawCount: number })._multiDrawCount =
      this.many
  }
}

/** Triangles that stand close together. */
export type Tile = {
  /**
   * Stretches of index: what only the near version has, then what the middle
   * one shares with it, then what only that one has.
   */
  start: number
  shared: number
  mid: number
  end: number
  /** Where its plain shapes begin in the index for shadows. */
  plain: number
  box: T.Box3
  ball: T.Sphere
}

export type Chunk = {
  near: Tile[]
  /** The simple shapes that its theme draws for the distance. */
  far: Tile[]
  box: T.Box3
  ball: T.Sphere
  /** Points along its road. */
  spine: T.Vector3[]
  /** See `Plot.seenFrom`. */
  rooms: number
}

/** Metres at which shapes change, for each quality. */
export type Reach = {
  /** Round and bevelled shapes up to here, plainer ones beyond. */
  near: number
  /** The theme's own simple shapes from here. */
  far: number
}

/** How round near shapes are drawn. */
export const fineOf = ({ quality }: Pick<GpCaps, 'quality'>) =>
  ({ high: 1, medium: 0.55, low: 0 })[quality]

/** Where shapes change for a pane, which may be one of several. */
export function reachOf({ quality }: GpCaps, split: boolean): Reach {
  if (quality === 'low') return { near: Infinity, far: Infinity }
  if (quality === 'medium')
    return split ? { near: 18, far: 80 } : { near: 28, far: 130 }
  return split ? { near: 26, far: 120 } : { near: MIDDLE, far: 260 }
}

/** Stretches of triangles, from the first to before the last. */
export type Spans = readonly (readonly [from: number, to: number])[]

/** Sorts triangles into the tiles that they lie in. */
class Sorter {
  /** The tile of each triangle, in the order in which they come. */
  private home: Uint16Array
  private n = 0
  private cells = new Map<number, number>()
  private key = NaN
  private cell = 0
  /** Triangles of each version in each tile. */
  private counts: number[] = []
  /** Six for each tile: its lowest corner, then its highest. */
  private bounds: number[] = []
  private next: number[] = []

  constructor(
    private pos: ArrayLike<number>,
    private from: Uint32Array,
    /** The version of each triangle: 0 near, 1 both or 2 middle. */
    private kinds: Uint8Array,
    many: number,
  ) {
    this.home = new Uint16Array(many)
  }

  look(a: number, b: number) {
    const { pos, from, kinds, home, counts, bounds, cells } = this
    let { n, key, cell } = this
    for (let t = a; t < b; t++) {
      const p = from[t * 3] * 3
      const q = from[t * 3 + 1] * 3
      const r = from[t * 3 + 2] * 3
      const x = Math.floor((pos[p] + pos[q] + pos[r]) / 3 / TILE)
      const z = Math.floor((pos[p + 2] + pos[q + 2] + pos[r + 2]) / 3 / TILE)
      const own = (x + 512) * 1024 + z + 512
      if (own !== key) {
        key = own
        const known = cells.get(key)
        cell = known ?? cells.size
        if (known === undefined) {
          cells.set(key, cell)
          counts.push(0, 0, 0)
          for (let k = 0; k < 6; k++) bounds.push(k < 3 ? 1e9 : -1e9)
        }
      }
      home[n++] = cell
      counts[cell * 3 + kinds[t]]++
      for (let c = 0; c < 3; c++) {
        const [u, v, w] = [pos[p + c], pos[q + c], pos[r + c]]
        const low = cell * 6 + c
        const least = u < v ? (u < w ? u : w) : v < w ? v : w
        const most = u > v ? (u > w ? u : w) : v > w ? v : w
        if (least < bounds[low]) bounds[low] = least
        if (most > bounds[low + 3]) bounds[low + 3] = most
      }
    }
    this.n = n
    this.key = key
    this.cell = cell
  }

  /** The tiles, whose triangles will lie from `at` on. */
  tiles(at: number) {
    const { counts, bounds } = this
    this.n = 0
    return Array.from({ length: this.cells.size }, (_, c): Tile => {
      const start = at
      const shared = start + counts[c * 3] * 3
      const mid = shared + counts[c * 3 + 1] * 3
      at = mid + counts[c * 3 + 2] * 3
      this.next.push(start, shared, mid)
      const box = new T.Box3(
        new T.Vector3().fromArray(bounds, c * 6),
        new T.Vector3().fromArray(bounds, c * 6 + 3),
      )
      // Leaves sway and fans jump.
      box.expandByScalar(0.6)
      const ball = box.getBoundingSphere(new T.Sphere())
      return { start, shared, mid, end: at, plain: 0, box, ball }
    })
  }

  write(into: Uint32Array, a: number, b: number) {
    const { from, kinds, home, next } = this
    let { n } = this
    for (let t = a; t < b; t++) {
      const slot = home[n++] * 3 + kinds[t]
      const put = next[slot]
      next[slot] = put + 3
      into[put] = from[t * 3]
      into[put + 1] = from[t * 3 + 1]
      into[put + 2] = from[t * 3 + 2]
    }
    this.n = n
  }
}

/** Triangles sorted before the browser gets a turn. */
const GO = 40_000

/** Writes some triangles into an index, those of one tile side by side. */
export function* tiles(
  pos: ArrayLike<number>,
  from: Uint32Array,
  spans: Spans,
  kinds: Uint8Array,
  into: Uint32Array,
  at: number,
): Steps<[Tile[], number]> {
  const many = spans.reduce((n, [a, b]) => n + b - a, 0)
  const all = new Sorter(pos, from, kinds, many)
  for (const [a, b] of spans)
    for (let t = a; t < b; t += GO) {
      all.look(t, Math.min(b, t + GO))
      if (b - a > GO) yield 'tiles'
    }
  const out = all.tiles(at)
  for (const [a, b] of spans)
    for (let t = a; t < b; t += GO) {
      all.write(into, t, Math.min(b, t + GO))
      if (b - a > GO) yield 'tiles'
    }
  return [out, at + many * 3]
}

/** A merged mesh whose parts are each shown only when they are in view. */
export class Pieces {
  readonly mesh: T.Mesh
  readonly parts: { start: number; end: number; ball: T.Sphere }[] = []

  /** `marks` holds the first index of each part, then the end of the last. */
  constructor(
    geo: T.BufferGeometry,
    mat: T.Material,
    marks: readonly number[],
  ) {
    const p = geo.getAttribute('position')
    const index = geo.index!
    const v = new T.Vector3()
    for (let k = 0; k + 1 < marks.length; k++) {
      const box = new T.Box3()
      for (let i = marks[k]; i < marks[k + 1]; i++)
        box.expandByPoint(v.fromBufferAttribute(p, index.getX(i)))
      this.parts.push({
        start: marks[k],
        end: marks[k + 1],
        ball: box.getBoundingSphere(new T.Sphere()),
      })
    }
    this.mesh = new T.Mesh(geo, [mat])
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
  }

  view(cam: T.PerspectiveCamera, fogFar: number) {
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const geo = this.mesh.geometry
    geo.clearGroups()
    this.parts.forEach((p) => {
      if (p.ball.distanceToPoint(cam.position) > fogFar) return
      if (!frustum.intersectsSphere(p.ball)) return
      const last = geo.groups[geo.groups.length - 1]
      if (last && last.start + last.count === p.start)
        last.count = p.end - last.start
      else geo.addGroup(p.start, p.end - p.start, 0)
    })
    this.mesh.visible = geo.groups.length > 0
  }
}
