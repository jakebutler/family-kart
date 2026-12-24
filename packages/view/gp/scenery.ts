import * as T from 'three'
import type { GpTrack } from '../../gp/types'
import { MIDDLE } from './forms'
import { Lamps } from './lamps'
import type { Spot } from './clones'
import { Bag, geometrySteps, KIND, kindOf, ROLLING } from './mesh'
import { Grid } from './normals'
import type { GpCaps } from './quality'
import { rush, type Run, type Steps } from './steps'
import { prepare, sceneryMaterial } from './world'

/** Metres of road whose surroundings are built and swapped together. */
const CHUNK = 40
/** Metres along each side of the squares that are left out together. */
const TILE = 26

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
type Tile = {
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

type Chunk = {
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
type Spans = readonly (readonly [from: number, to: number])[]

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
function* tiles(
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

/**
 * All static scenery that is drawn once, in one mesh. Each camera gets the
 * tiles it can see: round and bevelled ones close by, plainer ones farther
 * off, and the theme's simple shapes in the distance.
 */
export class Scenery {
  mesh!: T.Mesh
  readonly chunks: Chunk[] = []
  /** Triangles that the last camera got, and all there are. */
  tris = 0
  total = 0
  /** Everything that was stamped, for `Clones`. */
  stamps: Spot[] = []
  private base!: T.BufferGeometry
  private shape!: T.BufferGeometry
  private stretches!: Stretches
  private rooms: readonly Room[] = []
  private lap = 1
  private suns = new WeakMap<T.Mesh, Stretches>()

  constructor(plot: Plot, phone: boolean, run: Run = rush) {
    run(this.raise(plot, phone))
  }

  private *raise(plot: Plot, phone: boolean): Steps<void> {
    const near = phone ? plot.far : plot.near
    const far = phone ? [] : plot.far
    // Versions of every triangle, in the order in which they are merged.
    const bags = [...near, ...far]
    let count = 0
    for (const b of bags) count += (b.idx.length + b.mid.length) / 3
    const kinds = new Uint8Array(count).fill(1)
    let at = 0
    const first = bags.map((b): [number, number] => {
      const { raw, length } = b.only
      for (let k = 0; k < length; k += 2)
        kinds.fill(0, at + raw[k] / 3, at + raw[k + 1] / 3)
      return [at, (at += b.idx.length / 3)]
    })
    const spans = bags.map((b, i): Spans => {
      kinds.fill(2, at, at + b.mid.length / 3)
      return [first[i], [at, (at += b.mid.length / 3)]]
    })
    const geo = yield* geometrySteps(bags, true)
    this.base = geo
    this.rooms = plot.rooms
    this.lap = plot.track.lapLength
    near.forEach((b, i) => {
      const rooms = plot.seenFrom(i)
      for (const spot of b.stamps) this.stamps.push({ ...spot, rooms })
    })
    plot.empty()
    yield 'merge'
    yield* calmed(geo)
    const from = Uint32Array.from(geo.index!.array)
    const pos = geo.getAttribute('position').array
    const into = new Uint32Array(from.length)
    const { samples } = plot.track
    let put = 0
    const box = (list: Tile[]) => {
      const all = new T.Box3()
      for (const t of list) all.union(t.box)
      return all
    }
    for (let i = 0; i < near.length; i++) {
      let mine: Tile[]
      ;[mine, put] = yield* tiles(pos, from, spans[i], kinds, into, put)
      const first = (i * CHUNK) / 2
      const spine = [0, 4, 8, 12, 16, 20].map((k) => {
        const q = samples[(first + k) % samples.length]
        return new T.Vector3(q.x, q.y, q.z)
      })
      const all = box(mine)
      this.chunks.push({
        near: mine,
        far: mine,
        box: all,
        ball: all.getBoundingSphere(new T.Sphere()),
        spine,
        rooms: plot.seenFrom(i),
      })
      yield 'tiles'
    }
    for (let i = 0; i < far.length; i++) {
      const c = this.chunks[i]
      const span = spans[near.length + i]
      ;[c.far, put] = yield* tiles(pos, from, span, kinds, into, put)
      c.box.union(box(c.far))
      c.box.getBoundingSphere(c.ball)
    }
    this.total = put / 3
    const small = pos.length / 3 <= 65535
    geo.setIndex(new T.BufferAttribute(small ? new Uint16Array(into) : into, 1))
    yield 'tiles'
    // What casts shadows and carries grass: every shape once, plainly.
    this.shape = new T.BufferGeometry()
    for (const [name, a] of Object.entries(geo.attributes))
      this.shape.setAttribute(name, a)
    if (!phone) {
      let many = 0
      for (const c of this.chunks)
        for (const t of c.near) many += t.end - t.shared
      const plain = new Uint32Array(many)
      many = 0
      for (const c of this.chunks)
        for (const t of c.near) {
          plain.set(into.subarray(t.shared, t.end), many)
          t.plain = many
          many += t.end - t.shared
        }
      this.shape.setIndex(new T.BufferAttribute(plain, 1))
      this.shape.setDrawRange(0, many)
    }
    // A phone is short of memory, and builds all again if the chip forgets.
    if (phone)
      for (const a of Object.values(geo.attributes))
        (a as T.BufferAttribute).onUpload(function (this: T.BufferAttribute) {
          this.array = new Float32Array(0)
        })
    // Three would measure every point again.
    const all = new T.Box3()
    for (const c of this.chunks) all.union(c.box)
    geo.boundingSphere = all.getBoundingSphere(new T.Sphere())
    this.shape.boundingSphere = geo.boundingSphere
    yield* prepare()
    this.mesh = new T.Mesh(geo, sceneryMaterial())
    this.stretches = new Stretches(this.mesh)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
  }

  /**
   * Has `mesh`, which shows `solid`, draw what a camera of the sun sees, or all
   * of it if there is no camera.
   */
  readonly cast = (cam: T.Camera | null, mesh: T.Mesh) => {
    let list = this.suns.get(mesh)
    if (!list) this.suns.set(mesh, (list = new Stretches(mesh)))
    list.clear()
    if (cam)
      frustum.setFromProjectionMatrix(
        matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      )
    for (const c of this.chunks) {
      if (cam && !frustum.intersectsSphere(c.ball)) continue
      for (const t of c.near)
        if (!cam || frustum.intersectsSphere(t.ball))
          list.add(t.plain, t.end - t.shared)
    }
    list.done()
  }

  /** All of it without bevels, for shadows and for whatever grows on it. */
  get solid() {
    return this.shape
  }

  /** The bit of the room at station `s`, or 0 out in the open. */
  roomAt(s: number) {
    const at = ((s % this.lap) + this.lap) % this.lap
    const k = this.rooms.findIndex(({ s0, s1 }) => at >= s0 && at < s1)
    return k < 0 ? 0 : 1 << k
  }

  /**
   * Chooses what this camera draws. Call it just before rendering. `room` comes
   * from `roomAt`.
   */
  view(cam: T.PerspectiveCamera, fogFar: number, reach: Reach, room = 0) {
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const { stretches } = this
    const at = cam.position
    const seen: { from: number; to: number; d: number }[] = []
    for (const c of this.chunks) {
      if (room && !(c.rooms & room)) continue
      if (c.box.distanceToPoint(at) > fogFar) continue
      if (!frustum.intersectsSphere(c.ball) || !frustum.intersectsBox(c.box))
        continue
      let road = Infinity
      for (const q of c.spine) road = Math.min(road, q.distanceTo(at))
      const list = road < reach.far ? c.near : c.far
      for (const t of list) {
        const d = t.box.distanceToPoint(at)
        if (d > fogFar) continue
        if (!frustum.intersectsSphere(t.ball) || !frustum.intersectsBox(t.box))
          continue
        const [from, to] = d < reach.near ? [t.start, t.mid] : [t.shared, t.end]
        if (to > from) seen.push({ from, to, d })
      }
    }
    // What is close hides what is behind it.
    seen.sort((a, b) => a.d - b.d)
    stretches.clear()
    this.tris = 0
    for (const { from, to } of seen) {
      stretches.add(from, to - from)
      this.tris += (to - from) / 3
    }
    stretches.done()
    return this.tris
  }

  dispose() {
    this.base.dispose()
    this.shape.dispose()
  }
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
