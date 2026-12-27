import * as T from 'three'
import { coatMaterial, coatUniforms, veiled } from './coat'
import { look } from './light'
import { CASTS } from './shadow'
import { rush, type Steps } from './steps'

/** Longest fur there is, in metres. Corners hold a share of it. */
export const PELT = 0.12

/** Whose bones have moved since a chip last got them. */
export const posed = new Set<T.Skeleton>()

export type DollOpts = {
  /** A simpler model that throws the shadow. */
  caster?: T.Object3D
  /** Stands in a scene of its own, as a child of its root. */
  studio?: boolean
  /** An outline to look through. */
  ghost?: boolean
  /**
   * Draws fur in layers on the first so many models. Hair needs fewer corners
   * than what it grows on, so each takes the shape of the model after it, or
   * that of `pelt`.
   */
  furry?: number
  pelt?: T.Object3D | (() => T.Object3D)
  /** The same model without its skin, for a course with an X-ray tunnel. */
  bones?: T.Object3D
  /** How fine the grain of fur and cloth is: more for a giant. */
  weave?: number
}

/** What stage hands need of a model that is drawn in one call. */
export interface Puppet {
  readonly root: T.Object3D
  readonly meshes: T.SkinnedMesh[]
  readonly shine: { value: number }
  pose(): void
  show(level: number, casts?: boolean, fur?: number): void
  addTo(scene: T.Object3D): unknown
  /** How much of it there is, from 0 to 1. */
  fade(left: number): void
}

type Part = T.Mesh<T.BufferGeometry>

/** Was this modelled in clay? Then it needs a doll and not a `Rig`. */
export function isClay(o: T.Object3D) {
  let found = false
  o.traverse((c) => {
    if (c instanceof T.Mesh && c.geometry.hasAttribute('surf')) found = true
  })
  return found
}

const isPart = (o: T.Object3D): o is Part =>
  o instanceof T.Mesh && o.geometry.hasAttribute('surf')

function nodesOf(root: T.Object3D) {
  const out: T.Object3D[] = []
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) out.push(o)
  })
  return out
}

function shown(o: T.Object3D | null) {
  for (; o; o = o.parent) if (!o.visible) return false
  return true
}

type Baked = { geo: T.BufferGeometry; ends: number[] }
type Plan = ReturnType<typeof planOf>

/** Which joints a doll needs, and all the models that it is made of. */
function planOf(
  root: T.Object3D,
  models: readonly T.Object3D[],
  opts: DollOpts,
) {
  // A model may bring its own wishes.
  const own = (root.userData.doll ?? {}) as DollOpts
  const { furry = look.fine ? (own.furry ?? 0) : 0 } = opts
  const { weave = own.weave ?? 1 } = opts
  const skinned = furry ? (opts.pelt ?? own.pelt) : undefined
  const pelt = typeof skinned === 'function' ? skinned() : skinned
  const all = [...models]
  if (opts.caster) all.push(opts.caster)
  if (pelt) all.push(pelt)
  if (opts.bones) all.push(opts.bones)
  const nodes = all.map(nodesOf)
  if (nodes.some((list) => list.length !== nodes[0].length))
    throw Error('Models of one doll need the same joints.')
  const used = nodes[0].filter((_, i) =>
    nodes.some(
      (list) => list[i].userData.bone || list[i].children.some(isPart),
    ),
  )
  const slot = new Map(used.map((o, i) => [nodes[0].indexOf(o), i]))
  const binds = nodes.map((list) => bindPose(list))
  return { all, nodes, used, slot, binds, weave, furry, pelt }
}

/**
 * Draws a jointed clay model in one call, and its fur in another. The model's
 * groups stay behind as a skeleton: animate them as usual, then call `pose`.
 */
export class Doll implements Puppet {
  readonly meshes: T.SkinnedMesh[] = []
  /** The fur of each model, if it has any. */
  readonly fur: (T.SkinnedMesh | null)[] = []
  readonly material: T.MeshLambertMaterial
  readonly look = coatUniforms()
  readonly shine = this.look.uShine
  private hide: T.MeshLambertMaterial | null = null
  private caster: T.SkinnedMesh | null = null
  /** A see-through skin, and the bones in it. */
  private bare: T.SkinnedMesh[] = []
  private skeleton: T.Skeleton
  private joints: T.Object3D[] = []
  /** Where each joint's triangles end in each model's index. */
  private ends: number[][] = []
  private fill: () => void

  /**
   * `models` share one hierarchy and differ only in how finely it is built.
   * `made` are their shapes, if `Doll.steps` has put them together.
   */
  constructor(
    readonly root: T.Object3D,
    models: readonly T.Object3D[] = [root],
    opts: DollOpts = {},
    { all, nodes, used, slot, binds, weave, furry, pelt }: Plan = planOf(
      root,
      models,
      opts,
    ),
    made: Baked[] = nodes.map((list, i) => rush(bake(list, binds[i], slot))),
  ) {
    const { caster, studio = false, ghost = false } = opts
    const scan = opts.bones && 1
    this.look.uPelt.value = PELT
    this.look.uWeave.value = weave
    this.joints = used
    this.material = coatMaterial(this.look, { studio, ghost, scan })
    if (!ghost) this.veil = veiled(this.material, this.look, { studio, scan })
    if (furry)
      this.hide = coatMaterial(this.look, { studio, shell: true, scan })
    const back = used.map((o) => binds[0][nodes[0].indexOf(o)].clone().invert())
    this.skeleton = new T.Skeleton(used as unknown as T.Bone[], back)
    this.skeleton.computeBoneTexture()
    const fill = this.skeleton.update.bind(this.skeleton)
    this.fill = fill
    // `pose` fills the bones once a frame. Do not repeat it for each pane. In a
    // scene of its own the doll does it whenever it is drawn.
    this.skeleton.update = studio ? () => this.pose(false) : () => {}
    models.forEach((_, i) => {
      const mesh = this.skin(made[i].geo, this.material, studio)
      this.ends.push(made[i].ends)
      if (!caster) mesh.layers.enable(CASTS)
      this.meshes.push(mesh)
      const thin =
        made[pelt ? all.indexOf(pelt) : Math.min(i + 1, models.length - 1)]
      const hair = i < furry ? hairOf(thin.geo, thin.ends) : null
      this.fur.push(hair && this.skin(hair, this.hide!, studio))
    })
    if (caster) {
      const { geo, ends } = made[models.length]
      this.caster = this.skin(geo, this.material, studio)
      this.caster.layers.set(CASTS)
      this.ends.push(ends)
    }
    if (opts.bones) {
      const thin = made[Math.min(2, models.length - 1)].geo
      const inside = made[all.indexOf(opts.bones)].geo
      this.bare = [
        this.skin(thin, coatMaterial(this.look, { scan: 2 }), studio),
        this.skin(inside, coatMaterial(this.look, { scan: 3 }), studio),
      ]
      this.bare[0].renderOrder = 3
    }
    nodes.forEach((list, i) => {
      if (!i) noteBoxes(list)
      for (const node of list)
        for (const part of [...node.children])
          if (isPart(part)) {
            part.removeFromParent()
            part.geometry.dispose()
          }
    })
  }

  /** The same, one shape at a time, for whoever cannot wait. */
  static *steps(
    root: T.Object3D,
    models: readonly T.Object3D[] = [root],
    opts: DollOpts = {},
  ): Steps<Doll> {
    const plan = planOf(root, models, opts)
    const made: Baked[] = []
    for (const [i, list] of plan.nodes.entries()) {
      made.push(yield* bake(list, plan.binds[i], plan.slot))
      yield 'doll'
    }
    return new Doll(root, models, opts, plan, made)
  }

  private skin(geo: T.BufferGeometry, mat: T.Material, studio: boolean) {
    const mesh = new T.SkinnedMesh(geo, mat)
    mesh.bindMode = studio ? T.AttachedBindMode : T.DetachedBindMode
    mesh.bind(this.skeleton, new T.Matrix4())
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    mesh.visible = false
    return mesh
  }

  /** Copies the skeleton to the GPU's bones. Hidden groups shrink to nothing. */
  pose(fresh = true) {
    if (fresh) this.root.updateMatrixWorld(true)
    let last = 0
    this.joints.forEach((j, i) => {
      if (shown(j)) last = i
      else j.matrixWorld.makeScale(0, 0, 0)
    })
    this.fill()
    posed.add(this.skeleton)
    // Hidden joints at the end of the list, such as a folded glider, are left
    // out of the draw.
    this.meshes.forEach((m, i) => {
      m.geometry.setDrawRange(0, this.ends[i][last])
    })
    this.caster?.geometry.setDrawRange(0, this.ends.at(-1)![last])
  }

  /**
   * Shows one of the models, or none. Distant ones need cast no shadow. `fur`
   * is how many layers of hair to draw, if this model has them. If the shadow
   * is `plain`, the last model casts it for all of them.
   */
  show(level: number, casts = true, fur = 12, plain = false) {
    const last = this.meshes.length - 1
    this.meshes.forEach((m, i) => {
      const shade = plain && casts && !this.caster && level >= 0 && i === last
      m.visible = i === level || shade
      if (i === level || !shade) m.layers.enable(0)
      else m.layers.disable(0)
      if (shade || (!this.caster && casts && !plain)) m.layers.enable(CASTS)
      else m.layers.disable(CASTS)
    })
    this.fur.forEach((m, i) => {
      if (!m) return
      m.visible = i === level && fur > 0
      if (!m.visible) return
      this.look.uLayers.value = fur
      ;(m.geometry as T.InstancedBufferGeometry).instanceCount = fur
    })
    if (this.caster) this.caster.visible = casts && level >= 0
    for (const m of this.bare)
      m.visible = level >= 0 && this.look.uScan.value > 0
  }

  private veil: ReturnType<typeof veiled> | null = null
  fade(left: number) {
    this.look.uFade.value = left
    const half = left < 0.99
    if (half === this.material.transparent) return
    this.veil?.set(half)
    // Through half a kart one sees the water behind it.
    for (const m of this.meshes) m.renderOrder = half ? 1.8 : 0
  }

  /** Stands in or near the rays of an X-ray tunnel. See `scans`. */
  scan(on: boolean) {
    this.look.uScan.value = +on
    if (!on) for (const m of this.bare) m.visible = false
  }

  addTo(scene: T.Object3D) {
    for (const m of this.all) scene.add(m)
    return this
  }

  /** Everything that is drawn. */
  get all() {
    const hair = this.fur.filter((m) => m !== null)
    const caster = this.caster ? [this.caster] : []
    return [...this.meshes, ...hair, ...caster, ...this.bare]
  }

  dispose() {
    for (const m of this.all) {
      m.removeFromParent()
      m.geometry.dispose()
    }
    posed.delete(this.skeleton)
    this.skeleton.dispose()
    this.material.dispose()
    this.veil?.dispose()
    this.hide?.dispose()
    for (const m of this.bare) (m.material as T.Material).dispose()
  }
}

/**
 * Where each group stands when its bones are bound. Those that bend a shape
 * return to how they were when it was drawn.
 */
function bindPose(list: T.Object3D[]) {
  const out: T.Matrix4[] = []
  const at = new Map<T.Object3D, T.Matrix4>()
  for (const o of list) {
    const rest = o.userData.rest as T.Matrix4 | undefined
    if (!rest) o.updateMatrix()
    const m = new T.Matrix4()
    const up = o.parent && at.get(o.parent)
    // The first is the root: the model lies as if it stood at nought.
    if (up) m.multiplyMatrices(up, rest ?? o.matrix)
    at.set(o, m)
    out.push(m)
  }
  return out
}

/** Notes the room that each joint's own shape takes up, for cameras. */
function noteBoxes(list: T.Object3D[]) {
  for (const o of list) {
    const box = new T.Box3()
    for (const m of o.children)
      if (isPart(m)) {
        m.geometry.computeBoundingBox()
        box.union(m.geometry.boundingBox!)
      }
    if (!box.isEmpty()) o.userData.box = box
  }
}

/** The box around a part of a doll and all that hangs on it. */
export function boxOf(o: T.Object3D) {
  const out = new T.Box3()
  const one = new T.Box3()
  o.traverse((c) => {
    if (c.userData.box && shown(c))
      out.union(one.copy(c.userData.box).applyMatrix4(c.matrixWorld))
  })
  return out
}

/** The shape of a clay model that has no joints, for many copies of it. */
export function solidOf(o: T.Object3D) {
  const list = nodesOf(o)
  const slot = new Map(list.map((_, i) => [i, 0]))
  const { geo } = rush(bake(list, bindPose(list), slot))
  geo.deleteAttribute('skinIndex')
  geo.deleteAttribute('skinWeight')
  geo.computeBoundingSphere()
  for (const node of list)
    for (const part of [...node.children])
      if (isPart(part)) {
        part.removeFromParent()
        part.geometry.dispose()
      }
  return geo
}

/** Side of a cell in the grid that tells how hidden a corner lies. */
const CELL = 0.055

function* bake(
  nodes: T.Object3D[],
  binds: T.Matrix4[],
  slot: Map<number, number>,
): Steps<Baked> {
  const ends: number[] = []
  let verts = 0
  let count = 0
  const parts: { m: Part; bone: number; at: T.Matrix4; free: boolean }[] = []
  nodes.forEach((node, i) => {
    let free = false
    for (let o: T.Object3D | null = node; o; o = o.parent)
      if (o.userData.loose) free = true
    for (const m of node.children) {
      if (!isPart(m)) continue
      parts.push({ m, bone: slot.get(i)!, at: binds[i], free })
      verts += m.geometry.getAttribute('position').count
      count += m.geometry.index!.count
    }
  })
  const pos = new Float32Array(verts * 3)
  const nor = new Int16Array(verts * 4)
  const tone = new Uint8Array(verts * 4)
  const alt = new Uint8Array(verts * 4)
  const surf = new Uint8Array(verts * 4)
  const map = new Float32Array(verts * 2)
  const bone = new Uint8Array(verts * 4)
  const weight = new Uint8Array(verts * 4)
  const idx = verts > 65535 ? new Uint32Array(count) : new Uint16Array(count)
  const flat = new Float32Array(verts * 3)
  const solid = new Uint8Array(verts)
  const slots = new Map(nodes.map((o, i) => [o, slot.get(i) ?? 0]))
  const m4 = new T.Matrix4()
  const turn = new T.Matrix3()
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)))
  const root = (v: number) => byte(Math.sqrt(Math.max(0, v)))
  let at = 0
  let end = 0
  let since = 0
  for (const { m: mesh, bone: b, at: place, free } of parts) {
    const g = mesh.geometry
    mesh.updateMatrix()
    m4.multiplyMatrices(place, mesh.matrix)
    turn.getNormalMatrix(m4)
    const e = m4.elements
    const n = turn.elements
    const p = g.getAttribute('position').array
    const q = g.getAttribute('normal').array
    const c = g.getAttribute('color').array
    const d = g.getAttribute('alt').array
    const s = g.getAttribute('surf').array
    const u = g.getAttribute('uv').array
    const own = g.getAttribute('skinIndex')?.array
    const share = g.getAttribute('skinWeight')?.array
    const links = own
      ? (mesh.userData.joints as T.Object3D[]).map((o) => slots.get(o)!)
      : []
    const size = g.getAttribute('position').count
    for (let i = 0; i < size; i++) {
      const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]
      const k = at + i
      pos[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]
      pos[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
      pos[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
      const [r, t, v] = [q[i * 3], q[i * 3 + 1], q[i * 3 + 2]]
      const nx = n[0] * r + n[3] * t + n[6] * v
      const ny = n[1] * r + n[4] * t + n[7] * v
      const nz = n[2] * r + n[5] * t + n[8] * v
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
      flat[k * 3] = nx / len
      flat[k * 3 + 1] = ny / len
      flat[k * 3 + 2] = nz / len
      nor[k * 4] = (nx / len) * 32767
      nor[k * 4 + 1] = (ny / len) * 32767
      nor[k * 4 + 2] = (nz / len) * 32767
      for (let o = 0; o < 3; o++) {
        tone[k * 4 + o] = root(c[i * 4 + o])
        alt[k * 4 + o] = root(d[i * 3 + o])
      }
      tone[k * 4 + 3] = byte(c[i * 4 + 3])
      alt[k * 4 + 3] = 255
      surf[k * 4] = s[i * 4]
      surf[k * 4 + 1] = byte(s[i * 4 + 1])
      surf[k * 4 + 2] = byte(s[i * 4 + 2] / PELT)
      surf[k * 4 + 3] = byte(s[i * 4 + 3])
      map[k * 2] = u[i * 2]
      map[k * 2 + 1] = u[i * 2 + 1]
      solid[k] = free ? 0 : 1
      if (!own) {
        bone[k * 4] = b
        weight[k * 4] = 255
      } else {
        let left = 255
        for (let o = 0; o < 4; o++) {
          const w = o < 3 ? byte(share![i * 4 + o]) : 0
          bone[k * 4 + o] = links[own[i * 4 + o]] ?? 0
          weight[k * 4 + o] = w
          left -= w
        }
        weight[k * 4] += left
      }
    }
    const list = g.index!.array
    const flip = m4.determinant() < 0
    for (let i = 0; i < list.length; i += 3) {
      idx[end++] = at + list[i]
      idx[end++] = at + list[i + (flip ? 2 : 1)]
      idx[end++] = at + list[i + (flip ? 1 : 2)]
    }
    at += size
    ends[b] = end
    since += size
    if (since < 20000) continue
    since = 0
    yield 'doll: joints'
  }
  for (let i = 0; i < slot.size; i++) ends[i] ??= ends[i - 1] ?? 0
  // A joint without a shape of its own ends where the one before it does.
  for (let i = 1; i < slot.size; i++) ends[i] = Math.max(ends[i], ends[i - 1])
  yield* shade(pos, flat, solid, idx, alt)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.BufferAttribute(nor, 4, true))
  geo.setAttribute('tone', new T.BufferAttribute(tone, 4, true))
  geo.setAttribute('alt', new T.BufferAttribute(alt, 4, true))
  geo.setAttribute('surf', new T.BufferAttribute(surf, 4, true))
  geo.setAttribute('uv', new T.BufferAttribute(map, 2))
  geo.setAttribute('skinIndex', new T.BufferAttribute(bone, 4))
  geo.setAttribute('skinWeight', new T.BufferAttribute(weight, 4, true))
  geo.setIndex(new T.BufferAttribute(idx, 1))
  geo.boundingSphere = new T.Sphere(new T.Vector3(), Infinity)
  return { geo, ends }
}

/**
 * Darkens corners that lie in folds, under rims and between parts. It counts
 * how much stands in front of each one, in a coarse grid of the whole model.
 */
function* shade(
  pos: Float32Array,
  nor: Float32Array,
  solid: Uint8Array,
  idx: Uint16Array | Uint32Array,
  alt: Uint8Array,
): Steps<void> {
  const count = pos.length / 3
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < count; i++) {
    if (!solid[i]) continue
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], pos[i * 3 + k])
      max[k] = Math.max(max[k], pos[i * 3 + k])
    }
  }
  if (min[0] === Infinity) return
  const span = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2])
  const cell = Math.max(CELL, span / 72)
  const pad = 5
  const [w, h, d] = [0, 1, 2].map(
    (k) => Math.ceil((max[k] - min[k]) / cell) + pad * 2,
  )
  const start = min.map((v) => v - pad * cell)
  let full = new Float32Array(w * h * d)
  const mark = (x: number, y: number, z: number) => {
    const i = Math.floor((x - start[0]) / cell)
    const j = Math.floor((y - start[1]) / cell)
    const k = Math.floor((z - start[2]) / cell)
    full[i + (j + k * h) * w] = 1
  }
  const gap = (a: number, b: number) => {
    const x = pos[a] - pos[b]
    const y = pos[a + 1] - pos[b + 1]
    const z = pos[a + 2] - pos[b + 2]
    return x * x + y * y + z * z
  }
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3]
    if (!solid[idx[t]]) continue
    // Points across the triangle, no further apart than a cell.
    const long = Math.sqrt(Math.max(gap(a, b), gap(a, c), gap(c, b)))
    const n = Math.min(24, Math.ceil(long / cell / 0.9))
    if (n < 2) {
      mark(
        (pos[a] + pos[b] + pos[c]) / 3,
        (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3,
        (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3,
      )
      continue
    }
    for (let i = 0; i <= n; i++)
      for (let j = 0; i + j <= n; j++) {
        const [u, v] = [i / n, j / n]
        const o = 1 - u - v
        mark(
          pos[a] * o + pos[b] * u + pos[c] * v,
          pos[a + 1] * o + pos[b + 1] * u + pos[c + 1] * v,
          pos[a + 2] * o + pos[b + 2] * u + pos[c + 2] * v,
        )
      }
  }
  yield 'doll: grid'
  // Blur it, so that shade is soft and has no steps.
  for (const step of [1, w, w * h]) {
    const out = new Float32Array(full.length)
    for (let i = step; i < full.length - step; i++)
      out[i] = full[i] * 0.5 + (full[i - step] + full[i + step]) * 0.25
    full = out
  }
  const [slab, sx, sy, sz] = [w * h, start[0], start[1], start[2]]
  const read = (x: number, y: number, z: number) => {
    const fx = (x - sx) / cell - 0.5
    const fy = (y - sy) / cell - 0.5
    const fz = (z - sz) / cell - 0.5
    const i = Math.floor(fx)
    const j = Math.floor(fy)
    const k = Math.floor(fz)
    if (i < 0 || j < 0 || k < 0 || i > w - 2 || j > h - 2 || k > d - 2) return 0
    const u = fx - i
    const v = fy - j
    const at = i + j * w + k * slab
    const far = at + slab
    const p = full[at] + (full[at + 1] - full[at]) * u
    const q = full[at + w] + (full[at + w + 1] - full[at + w]) * u
    const r = full[far] + (full[far + 1] - full[far]) * u
    const s = full[far + w] + (full[far + w + 1] - full[far + w]) * u
    const near = p + (q - p) * v
    return near + (r + (s - r) * v - near) * (fz - k)
  }
  for (let i = 0; i < count; i++) {
    if (i % 24000 === 23999) yield 'doll: shade'
    if (!solid[i]) continue
    const x = pos[i * 3]
    const y = pos[i * 3 + 1]
    const z = pos[i * 3 + 2]
    const a = nor[i * 3] * cell
    const b = nor[i * 3 + 1] * cell
    const c = nor[i * 3 + 2] * cell
    // On an open flat face this far out there is nothing in the way.
    const sum =
      read(x + a * 2.2, y + b * 2.2, z + c * 2.2) +
      read(x + a * 3.6, y + b * 3.6, z + c * 3.6) * 0.85 +
      read(x + a * 5.4, y + b * 5.4, z + c * 5.4) * 0.6
    alt[i * 4 + 3] = Math.round(255 * Math.max(0.3, 1 - sum * 0.62))
  }
}

/** The same shape, but only where it has fur, to be drawn layer on layer. */
function hairOf(geo: T.BufferGeometry, ends: number[]) {
  const surf = geo.getAttribute('surf').array
  const idx = geo.index!.array
  const kept: number[] = []
  const last = ends.at(-1) ?? idx.length
  for (let i = 0; i < last; i += 3)
    if (
      surf[idx[i] * 4 + 2] ||
      surf[idx[i + 1] * 4 + 2] ||
      surf[idx[i + 2] * 4 + 2]
    )
      kept.push(idx[i], idx[i + 1], idx[i + 2])
  if (!kept.length) return null
  const out = new T.InstancedBufferGeometry()
  for (const [name, a] of Object.entries(geo.attributes))
    out.setAttribute(name, a)
  out.setIndex(kept)
  out.instanceCount = 12
  out.boundingSphere = new T.Sphere(new T.Vector3(), Infinity)
  return out
}
