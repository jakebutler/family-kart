import * as T from 'three'
import type { GpTrack } from '../../gp/types'
import { MIDDLE } from './forms'
import { Lamps } from './lamps'
import { look } from './light'
import type { Spot } from './clones'
import { Bag, geometrySteps, KIND, ROLLING } from './mesh'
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
 * Smooth normals and colours for open ground. The last byte says that a corner has one.
 * Corners that stand in one place share theirs, whichever stretch drew them.
 */
export function* calmed(geo: T.BufferGeometry): Steps<T.BufferAttribute> {
  const pos = geo.getAttribute('position').array
  const fx = geo.getAttribute('fx').array
  const list = geo.index!.array
  const n = pos.length / 3
  const col = geo.getAttribute('color').array
  const out = new Int8Array(n * 4)
  const spots = new Grid(n)
  const which = new Int32Array(n).fill(-1)
  const sums: number[] = []
  const [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const kind = (v: number) => Math.round((fx[v * 4 + 2] / 255) * 16)
  const rolls = (v: number) => fx[v * 4] === 0 && ROLLING.includes(kind(v))
  // Rock keeps its facets, but its colour runs on from one to the next.
  const cliff = (v: number) => fx[v * 4] === 0 && kind(v) === KIND.rock
  // The road bends light as one sheet, and its paint keeps every edge.
  const lane = geo.getAttribute('lane')?.array
  const paved = (v: number) =>
    !!lane && lane[v * 2 + 1] > 0 && !ROLLING.includes(kind(v))
  for (let i = 0; i < list.length; i += 3) {
    if (i % 60_000 === 0) yield 'calm ground'
    const road = paved(list[i])
    const rock = !road && cliff(list[i])
    if (!road && !rock && !rolls(list[i])) continue
    a.fromArray(pos, list[i] * 3)
    b.fromArray(pos, list[i + 1] * 3).sub(a)
    c.fromArray(pos, list[i + 2] * 3).sub(a)
    const face = b.cross(c)
    // Banks and hills roll. A lump or a cut face does not.
    if (rock ? face.y > 0.85 * face.length() : face.y < 0.42 * face.length())
      continue
    if (face.lengthSq() < 0.09) continue
    for (let k = 0; k < 3; k++) {
      const v = list[i + k]
      const at =
        7 *
        spots.at(
          Math.round(pos[v * 3] * 20),
          // Road, rock and grass keep apart.
          Math.round(pos[v * 3 + 1] * 10) * 3 + (road ? 0 : rock ? 1 : 2),
          Math.round(pos[v * 3 + 2] * 20),
        )
      while (sums.length <= at) sums.push(0, 0, 0, 0, 0, 0, 0)
      which[v] = at
      sums[at] += face.x
      sums[at + 1] += face.y
      sums[at + 2] += face.z
      const size = Math.sqrt(face.length())
      for (let c = 0; c < 3; c++) sums[at + 3 + c] += col[v * 3 + c] * size
      sums[at + 6] += size
    }
  }
  for (let v = 0; v < n; v++) {
    if (which[v] < 0) continue
    const road = paved(v)
    const rock = !road && cliff(v)
    if (!rock) {
      a.fromArray(sums, which[v]).normalize()
      out[v * 4] = Math.round(a.x * 127)
      out[v * 4 + 1] = Math.round(a.y * 127)
      out[v * 4 + 2] = Math.round(a.z * 127)
      out[v * 4 + 3] = 127
    }
    if (road) continue
    // One field's green runs into the next.
    for (let c = 0; c < 3; c++) {
      const even = sums[which[v] + 3 + c] / sums[which[v] + 6]
      col[v * 3 + c] += (even - col[v * 3 + c]) * (rock ? 0.75 : 0.85)
    }
  }
  return new T.BufferAttribute(out, 4, true)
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

/** A stretch of index sorted into tiles. `kinds` is 0, 1 or 2 by version. */
function tiles(
  pos: ArrayLike<number>,
  from: Uint32Array,
  /** First index of each triangle, and its version: near, both or middle. */
  list: readonly number[],
  kinds: Uint8Array,
  into: Uint32Array,
  at: number,
): [Tile[], number] {
  const cells = new Map<number, number[]>()
  for (const i of list) {
    const x = pos[from[i] * 3] + pos[from[i + 1] * 3] + pos[from[i + 2] * 3]
    const z =
      pos[from[i] * 3 + 2] + pos[from[i + 1] * 3 + 2] + pos[from[i + 2] * 3 + 2]
    const key =
      (Math.floor(x / 3 / TILE) + 512) * 1024 + Math.floor(z / 3 / TILE) + 512
    const cell = cells.get(key)
    if (cell) cell.push(i)
    else cells.set(key, [i])
  }
  const out: Tile[] = []
  for (const cell of cells.values()) {
    const t = {
      start: at,
      shared: at,
      mid: at,
      end: at,
      box: new T.Box3(),
      ball: new T.Sphere(),
    }
    for (let kind = 0; kind < 3; kind++) {
      if (kind === 1) t.shared = at
      if (kind === 2) t.mid = at
      for (const i of cell) {
        if (kinds[i / 3] !== kind) continue
        for (let k = 0; k < 3; k++) {
          const v = from[i + k]
          into[at++] = v
          const { min, max } = t.box
          const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]]
          if (x < min.x) min.x = x
          if (y < min.y) min.y = y
          if (z < min.z) min.z = z
          if (x > max.x) max.x = x
          if (y > max.y) max.y = y
          if (z > max.z) max.z = z
        }
      }
    }
    t.end = at
    // Leaves sway and fans jump.
    t.box.expandByScalar(0.6)
    t.box.getBoundingSphere(t.ball)
    out.push(t)
  }
  return [out, at]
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

  constructor(plot: Plot, phone: boolean, run: Run = rush) {
    run(this.raise(plot, phone))
  }

  private *raise(plot: Plot, phone: boolean): Steps<void> {
    const near = phone ? plot.far : plot.near
    const far = phone ? [] : plot.far
    // Versions of every triangle, in the order in which they are merged.
    const bags = [...near, ...far]
    const lists: number[][] = bags.map(() => [])
    let count = 0
    for (const b of bags) count += b.idx.length / 3 + b.mid.length / 3
    const kinds = new Uint8Array(count).fill(1)
    let at = 0
    bags.forEach((b, i) => {
      const { raw, length } = b.only
      for (let k = 0; k < length; k += 2)
        kinds.fill(0, at + raw[k] / 3, at + raw[k + 1] / 3)
      const end = at + b.idx.length / 3
      for (; at < end; at++) lists[i].push(at * 3)
    })
    bags.forEach((b, i) => {
      const end = at + b.mid.length / 3
      for (; at < end; at++) {
        kinds[at] = 2
        lists[i].push(at * 3)
      }
    })
    const geo = yield* geometrySteps(bags, true)
    this.base = geo
    this.stamps = near.flatMap((b) => b.stamps)
    plot.empty()
    yield 'merge'
    // The simple look only takes the colours, which run into each other.
    const calm = yield* calmed(geo)
    if (look.fine) geo.setAttribute('calm', calm)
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
      ;[mine, put] = tiles(pos, from, lists[i], kinds, into, put)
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
      })
      yield 'tiles'
    }
    for (let i = 0; i < far.length; i++) {
      const c = this.chunks[i]
      ;[c.far, put] = tiles(pos, from, lists[near.length + i], kinds, into, put)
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

  /** All of it without bevels, for shadows and for whatever grows on it. */
  get solid() {
    return this.shape
  }

  /** Chooses what this camera draws. Call it just before rendering. */
  view(cam: T.PerspectiveCamera, fogFar: number, reach: Reach) {
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const { stretches } = this
    const at = cam.position
    const seen: { from: number; to: number; d: number }[] = []
    for (const c of this.chunks) {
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
