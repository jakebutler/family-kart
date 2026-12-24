import * as T from 'three'
import type { Spot } from './clones'
import { geometrySteps, kindOf } from './mesh'
import { rush, type Run, type Steps } from './steps'
import {
  calmed,
  CHUNK,
  type Chunk,
  type Plot,
  type Reach,
  type Room,
  type Spans,
  Stretches,
  type Tile,
  tiles,
} from './tiles'
import { prepare, sceneryMaterial } from './world'

export { fineOf, Plot, reachOf, type Room } from './tiles'

const frustum = new T.Frustum()
const matrix = new T.Matrix4()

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
      // In an arena the next stretch is another room.
      const end = samples[(first + 19) % samples.length]
      if (Math.hypot(spine[5].x - end.x, spine[5].z - end.z) > 9)
        spine[5].set(end.x, end.y, end.z)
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

  /** The rooms that see each stretch of `solid`: up to this index, these bits. */
  get wards(): [number, number][] {
    if (!this.rooms.length) return []
    return this.chunks.map((c) => {
      const last = c.near.at(-1)
      return [last ? last.plain + last.end - last.shared : 0, c.rooms]
    })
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
