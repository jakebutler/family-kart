import * as T from 'three'
import { Bag, geometryFrom, hash, ink, rawSteps } from './mesh'
import type { Raw } from './normals'
import type { GpCaps } from './quality'
import { rush, type Run, type Steps } from './steps'

/**
 * Things of which there are many: trees, bushes and people. A model is drawn
 * once for each level of detail and then stamped wherever it is wanted, turned,
 * stretched and in colours of its own. One that is close is rich, and one at
 * the horizon costs next to nothing. Between levels it fades from one to the
 * other, so that nothing pops.
 */

/** Limbs that move by themselves: see CLONE_PARS. */
export const LIMB = {
  none: 0,
  left: 1,
  right: 2,
  head: 3,
} as const

export type Model = {
  key: string
  /**
   * Draws it standing at 0, 0, 0. Level 0 is the finest. Colours that differ
   * from one to the next are drawn with `b.slot`.
   */
  draw(b: Bag, level: number): void
  /**
   * Metres up to which each level is shown, for a thing of its own size on a
   * large screen. The last is Infinity, or where it vanishes for good.
   */
  reach: readonly number[]
  /** What `b.slot` 1 to 4 stand for, if the stamp does not say. */
  hues: readonly string[]
  /** Metres that it covers from its foot in any direction. */
  size: number
}

export type Stamp = {
  x?: number
  y?: number
  z?: number
  /** Radians about the upright axis. */
  turn?: number
  /** Leans over to its side. */
  lean?: number
  /** Stretches it: one number, or one for each axis. */
  size?: number | readonly [number, number, number]
  hues?: readonly (string | T.Color | undefined)[]
  /** 0 to 1. Keeps neighbours out of step. By its place if not given. */
  phase?: number
}

/** One that was stamped: where in the world, and how. */
export type Spot = {
  model: Model
  /** Corners in the bag before it, for `rework`. */
  after: number
  at: T.Vector3
  turn: T.Quaternion
  size: T.Vector3
  hues: number[]
  phase: number
  /** Rooms that see it: see `Plot.seenFrom`. */
  rooms?: number
}

/** Numbers of one clone: place and phase, turn, size and fade, four colours. */
const WIDE = 16

const e3 = new T.Euler()
const v3 = new T.Vector3()
const tone = new T.Color()

export function spotOf(
  model: Model,
  after: number,
  s: Stamp,
  frame: T.Matrix4 | null,
): Spot {
  const at = new T.Vector3(s.x ?? 0, s.y ?? 0, s.z ?? 0)
  const turn = new T.Quaternion().setFromEuler(
    e3.set(0, s.turn ?? 0, s.lean ?? 0, 'YXZ'),
  )
  const [a, b, c] =
    typeof s.size === 'object'
      ? s.size
      : [s.size ?? 1, s.size ?? 1, s.size ?? 1]
  const size = new T.Vector3(a, b, c)
  if (frame) {
    const q = new T.Quaternion()
    frame.decompose(v3, q, tmp)
    at.applyMatrix4(frame)
    turn.premultiply(q)
    size.multiply(tmp)
  }
  return {
    model,
    after,
    at,
    turn,
    size,
    hues: model.hues.map((c, i) => ink(s.hues?.[i] ?? c).getHex()),
    phase: s.phase ?? hash(at.x * 0.37 + at.z * 0.73),
  }
}
const tmp = new T.Vector3()
const ACROSS = new T.Vector3(1, 0, 0)

/** Levels drawn into bags, for bags that take the triangles themselves. */
const known = new WeakMap<Model, (Bag | undefined)[]>()

function levelOf(m: Model, level: number) {
  let all = known.get(m)
  if (!all) known.set(m, (all = []))
  return (all[level] ??= sketch(new Bag(), m, level))
}

/** Draws one level of a model into an empty bag. */
function sketch(b: Bag, m: Model, level: number) {
  b.fine = [1, 0.6, 0.35][level] ?? 0
  b.away = level ? m.reach[level - 1] : 0
  m.draw(b, level)
  return b
}

/** Levels with all their normals. The next course uses them again. */
const templates = new WeakMap<Model, (Raw | undefined)[]>()

function* template(m: Model, level: number, lite: boolean): Steps<Raw> {
  let all = templates.get(m)
  if (!all) templates.set(m, (all = []))
  const slot = lite ? level + 8 : level
  const hit = all[slot]
  if (hit) return hit
  const b = new Bag()
  b.lite = lite
  sketch(b, m, level)
  // Makes sure that there are slots at all.
  if (!b.lane.length) b.pave(0, 0, 0)
  yield `clones ${m.key}`
  const raw = yield* rawSteps([b])
  yield `clones ${m.key}`
  return (all[slot] = raw)
}

/** Several shapes as one. */
function* joined(list: readonly Raw[]): Steps<Raw> {
  let [verts, count] = [0, 0]
  for (const r of list) {
    verts += r.pos.length / 3
    count += r.idx.length
  }
  const out: Raw = {
    pos: new Float32Array(verts * 3),
    col: new Float32Array(verts * 3),
    fx: new Uint8Array(verts * 4),
    nor: new Int16Array(verts * 4),
    lane: new Int16Array(verts * 2),
    idx: new Uint32Array(count),
  }
  let [v, i] = [0, 0]
  for (const [k, r] of list.entries()) {
    out.pos.set(r.pos, v * 3)
    out.col.set(r.col, v * 3)
    out.fx.set(r.fx, v * 4)
    out.nor.set(r.nor, v * 4)
    if (r.lane) out.lane!.set(r.lane, v * 2)
    for (let n = 0; n < r.idx.length; n++) out.idx[i + n] = r.idx[n] + v
    v += r.pos.length / 3
    i += r.idx.length
    if (k % 6 === 5) yield 'clones'
  }
  return out
}

/**
 * Puts the triangles of a model into a bag, for models that move and for
 * everything else that is not part of a course.
 */
export function inline(b: Bag, spot: Spot, level: number) {
  const { model, at, turn, size, hues } = spot
  const from = levelOf(model, Math.min(level, model.reach.length - 1))
  const n = from.corners
  const base = b.corners
  const pos = from.pos.raw
  const col = from.col.raw
  const fx = from.fx.raw
  const nor = from.nor.raw
  const paint = hues.map((h) => new T.Color(h))
  const slots = new Float32Array(n)
  const limbs = new Uint8Array(n)
  const { raw: lane, length } = from.lane
  for (let i = 0; i < length; i += 3) {
    slots[lane[i]] = lane[i + 1]
    limbs[lane[i]] = lane[i + 2]
  }
  // Nothing moves their arms here, so some hold them up for good.
  const lifts = [0, 1].map((k) => {
    const mood = hash(spot.phase * 91 + k * 0.7)
    return mood < 0.3 ? -0.15 : -2.2 - mood * 0.7
  })
  const P = b.pos.room(n * 3)
  const C = b.col.room(n * 3)
  const F = b.fx.room(n * 4)
  const N = b.nor.room(n * 4)
  for (let i = 0; i < n; i++) {
    v3.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
    const arm = limbs[i] === LIMB.left || limbs[i] === LIMB.right
    const lift = lifts[limbs[i] === LIMB.left ? 0 : 1]
    if (arm) {
      v3.y -= 1.36
      v3.applyAxisAngle(ACROSS, lift)
      v3.y += 1.36
    }
    v3.multiply(size)
      .applyQuaternion(turn)
      .add(at)
      .toArray(b.pos.raw, P + i * 3)
    const slot = Math.floor(slots[i])
    if (slot) {
      tone.copy(paint[slot - 1] ?? paint[0])
      if (paint[slot]) tone.lerp(paint[slot], slots[i] - slot)
    } else tone.setRGB(1, 1, 1)
    b.col.raw[C + i * 3] = col[i * 3] * tone.r
    b.col.raw[C + i * 3 + 1] = col[i * 3 + 1] * tone.g
    b.col.raw[C + i * 3 + 2] = col[i * 3 + 2] * tone.b
    for (let c = 0; c < 4; c++) b.fx.raw[F + i * 4 + c] = fx[i * 4 + c]
    b.fx.raw[F + i * 4 + 1] = (fx[i * 4 + 1] + spot.phase) % 1
    v3.set(nor[i * 4], nor[i * 4 + 1], nor[i * 4 + 2])
    if (v3.lengthSq() > 0) {
      if (arm) v3.applyAxisAngle(ACROSS, lift)
      v3.divide(size).applyQuaternion(turn).normalize()
      for (let c = 0; c < 3; c++)
        b.nor.raw[N + i * 4 + c] = Math.round(v3.getComponent(c) * 32767)
      b.nor.raw[N + i * 4 + 3] = 0
    } else for (let c = 0; c < 4; c++) b.nor.raw[N + i * 4 + c] = nor[i * 4 + c]
  }
  const { raw: idx, length: count } = from.idx
  const I = b.idx.room(count)
  for (let i = 0; i < count; i++) b.idx.raw[I + i] = idx[i] + base
}

/**
 * For vertex shaders with CLONED set. They declare `uniform float uTime`,
 * `attribute vec4 fx` and `attribute vec2 lane` before it.
 *
 * - `cloneAt(position)` is the place in the world, moved by wind or cheering
 * - `cloneTurn(normal)` is the normal there, not of length 1
 * - `cloneHue()` is what the colour of the corner is multiplied by
 */
export const CLONE_PARS = `
attribute vec4 spot;
attribute vec4 spin;
attribute vec4 grow;
attribute vec4 hues;
vec3 cloneSpin(vec3 v) {
  return v + 2.0 * cross(spin.xyz, cross(spin.xyz, v) + spin.w * v);
}
vec3 aboutX(vec3 v, float a) {
  float c = cos(a), s = sin(a);
  return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z);
}
vec3 aboutZ(vec3 v, float a) {
  float c = cos(a), s = sin(a);
  return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z);
}
// How high the arms are (0 hangs, 1 straight up), how far they are spread, and
// the jump, for the left and right arm of somebody who cheers.
vec4 cloneMood(float t, float side) {
  float who = fract(spot.w * 7.13);
  float beat = t * (5.2 + who * 2.6) + spot.w * 40.0;
  float busy = smoothstep(-0.35, 0.2, sin(t * 0.55 + spot.w * 31.0));
  float mood = fract(spot.w * 3.71);
  if (mood < 0.3) {
    // Claps before the chest.
    return vec4(0.42 * busy, mix(0.1, -0.34 - 0.2 * sin(beat * 1.7), busy), 0.0, 0.03 * sin(beat));
  }
  if (mood < 0.55) {
    // Waves with one arm.
    float on = side * (who - 0.5) > 0.0 ? busy : 0.0;
    return vec4(0.93 * on, 0.1 + on * (0.12 + 0.32 * sin(beat)), 0.0, 0.05 * sin(beat * 0.5));
  }
  if (mood < 0.85) {
    // Jumps with both arms in the air.
    float up = max(0.0, sin(beat)) * busy;
    return vec4((0.8 + 0.12 * up) * busy, 0.12 + 0.16 * busy, up * up * 0.2 + up * 0.08, 0.0);
  }
  // Pumps a fist.
  float on = side * (who - 0.5) > 0.0 ? busy : 0.0;
  return vec4(on * (0.72 + 0.2 * sin(beat * 1.3)), 0.12, abs(sin(beat * 0.65)) * 0.04 * busy, 0.04 * sin(beat * 0.65));
}
vec3 cloneLimb(vec3 p, float pivot) {
  float limb = floor(lane.y * 0.1 + 0.5);
  if (fx.x <= 0.5) return p;
  vec4 mood = cloneMood(uTime, limb > 1.5 ? 1.0 : -1.0);
  if (limb > 0.5 && limb < 2.5) {
    float side = limb > 1.5 ? 1.0 : -1.0;
    vec3 joint = vec3(side * 0.2, 1.36, 0.0) * pivot;
    vec3 q = aboutZ(p - joint, side * mood.y);
    p = joint + aboutX(q, -mood.x * 3.0);
  }
  if (limb > 2.5 && limb < 3.5) {
    vec3 joint = vec3(0.0, 1.45, 0.0) * pivot;
    p = joint + aboutZ(p - joint, mood.w * 2.2);
  }
  return p;
}
vec3 cloneAt(vec3 p) {
  if (fx.x > 0.5) {
    p = cloneLimb(p, 1.0);
    vec4 mood = cloneMood(uTime, 1.0);
    p.y += mood.z;
    p.x += mood.w * p.y;
  }
  vec3 at = spot.xyz + cloneSpin(p * grow.xyz);
  if (fx.x > 0.0 && fx.x <= 0.5) {
    float w = fx.y * 6.3 + spot.w * 6.3;
    float gust = fx.x * 1.5;
    float near = uTime * 3.7 + fx.y * 47.0 + spot.w * 19.0;
    at.x += sin(uTime * 1.35 + w + at.x * 0.05) * gust + sin(near) * fx.x * 0.16;
    at.z += cos(uTime * 1.1 + w + at.z * 0.06) * gust * 0.7 + cos(near * 1.13) * fx.x * 0.16;
    at.y += sin(near * 0.9) * fx.x * 0.2;
  }
  return at;
}
vec3 cloneTurn(vec3 n) {
  return cloneSpin(cloneLimb(n, 0.0) / grow.xyz);
}
vec3 clonePaint(float code) {
  vec3 c = vec3(floor(code / 65536.0), floor(mod(code, 65536.0) / 256.0), mod(code, 256.0)) / 255.0;
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}
vec3 cloneHue() {
  float code = lane.x / 256.0;
  float slot = floor(code + 0.001);
  if (slot < 0.5) return vec3(1.0);
  float a = slot < 1.5 ? hues.x : slot < 2.5 ? hues.y : slot < 3.5 ? hues.z : hues.w;
  float b = slot < 1.5 ? hues.y : slot < 2.5 ? hues.z : hues.w;
  return mix(clonePaint(a), clonePaint(b), clamp(code - slot, 0.0, 1.0));
}`

/** Leaves out some pixels of a clone that changes from one level to another. */
export const CLONE_FADE = `
#ifdef CLONE_FADING
{
  float speck = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  if (vFade >= 0.0 ? speck >= vFade : speck < 1.0 + vFade) discard;
}
#endif`

/** Metres along each side of the squares that are left out together. */
const CELL = 20

type Cell = {
  from: number
  to: number
  ball: T.Sphere
  /** How large its clones are on average. */
  tall: number
  /** Rooms that see it: see `Plot.seenFrom`. */
  rooms: number
}

type Shape = { start: number; count: number }

/** Gives a geometry its clones. */
function dress(
  g: T.InstancedBufferGeometry,
  data: T.InstancedInterleavedBuffer,
) {
  for (const [i, name] of ['spot', 'spin', 'grow', 'hues'].entries())
    g.setAttribute(name, new T.InterleavedBufferAttribute(data, 4, i * 4))
}

/** Part of the shared templates, for clones. */
function part(all: T.BufferGeometry, { start, count }: Shape) {
  const g = new T.InstancedBufferGeometry()
  g.setIndex(all.index)
  for (const [name, a] of Object.entries(all.attributes))
    g.setAttribute(name, a)
  g.setDrawRange(start, count)
  g.boundingSphere = new T.Sphere()
  return g
}

/** Frees what is its own, and keeps what it shares. */
function drop(g: T.BufferGeometry, all: T.BufferGeometry) {
  g.setIndex(null)
  for (const name of Object.keys(all.attributes)) g.deleteAttribute(name)
  g.dispose()
}

/** What a camera shows of one level of one model, either whole or fading. */
class Crew {
  count = 0
  list = new Float32Array(32 * WIDE)
  private geo: T.InstancedBufferGeometry[] = []
  private data: T.InstancedInterleavedBuffer[] = []

  constructor(
    readonly mesh: T.Mesh,
    private all: T.BufferGeometry,
    private shape: Shape,
  ) {
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    mesh.visible = false
  }

  get tris() {
    return (this.count * this.shape.count) / 3
  }

  /** Makes room for `more` and returns where they go in `list`. */
  add(more: number) {
    const at = this.count * WIDE
    this.count += more
    if (this.count * WIDE > this.list.length) {
      const old = this.list
      this.list = new Float32Array(Math.max(this.count * WIDE, old.length * 2))
      this.list.set(old)
    }
    return at
  }

  /** Hands the list to the chip, for this pane. */
  show(pane: number) {
    this.mesh.visible = this.count > 0
    if (!this.count) return
    let data = this.data[pane]
    if (!data || data.array.length < this.list.length) {
      if (this.geo[pane]) drop(this.geo[pane], this.all)
      const g = part(this.all, this.shape)
      data = new T.InstancedInterleavedBuffer(
        new Float32Array(this.list.length),
        WIDE,
      )
      data.setUsage(T.DynamicDrawUsage)
      dress(g, data)
      this.data[pane] = data
      this.geo[pane] = g
    }
    const count = this.count * WIDE
    ;(data.array as Float32Array).set(this.list.subarray(0, count))
    data.clearUpdateRanges()
    data.addUpdateRange(0, count)
    data.needsUpdate = true
    this.geo[pane].instanceCount = this.count
    this.mesh.geometry = this.geo[pane]
  }

  dispose() {
    for (const g of this.geo) if (g) drop(g, this.all)
  }
}

type Kind = {
  model: Model
  /** All clones of it, sorted into cells. */
  list: Float32Array
  cells: Cell[]
  /** One for each level, or none for levels that are never shown. */
  whole: (Crew | undefined)[]
  fading: (Crew | undefined)[]
  shapes: Shape[]
}

/** Finest level, and what `reach` is multiplied by: alone and in split screen. */
const DETAIL = {
  high: { first: 0, alone: 1, split: 0.5 },
  medium: { first: 1, alone: 0.6, split: 0.4 },
  low: { first: 2, alone: 0.08, split: 0.08 },
} as const

const sun = new T.Frustum()
const sunMat = new T.Matrix4()

/** Share of a level's reach over which it fades into the next. */
const BLEND = 0.12

/** Every clone of a course, and what each camera sees of them. */
export class Clones {
  readonly group = new T.Group()
  /** Triangles that the last camera got. */
  tris = 0
  private all!: T.BufferGeometry
  private kinds: Kind[] = []
  private shadows: { all: T.InstancedBufferGeometry; crew: Crew }[] = []

  constructor(
    spots: readonly Spot[],
    private caps: GpCaps,
    paint: (fading: boolean) => T.Material,
    run: Run = rush,
  ) {
    this.group.matrixAutoUpdate = false
    run(this.raise(spots, paint))
  }

  private *raise(
    spots: readonly Spot[],
    paint: (fading: boolean) => T.Material,
  ): Steps<void> {
    const by = new Map<Model, Spot[]>()
    for (const s of spots) {
      const list = by.get(s.model)
      if (list) list.push(s)
      else by.set(s.model, [s])
    }
    if (!by.size) return
    const { first } = DETAIL[this.caps.quality]
    const raws: Raw[] = []
    const shapes = new Map<Model, Shape[]>()
    let start = 0
    for (const model of by.keys()) {
      const own: Shape[] = []
      const last = model.reach.length - 1
      for (let level = Math.min(first, last); level <= last; level++) {
        const raw = yield* template(model, level, this.caps.quality === 'low')
        raws.push(raw)
        own[level] = { start, count: raw.idx.length }
        start += raw.idx.length
      }
      shapes.set(model, own)
    }
    const all = geometryFrom(yield* joined(raws))
    this.all = all
    yield 'clones'
    const [solid, faded] = [paint(false), paint(true)]
    for (const [model, list] of by) {
      const own = shapes.get(model)!
      const crew = (mat: T.Material, level: number) => {
        const shape = own[level]
        if (!shape?.count) return undefined
        const mesh = new T.Mesh(all, mat)
        // What is close hides what is behind it.
        mesh.renderOrder = level + 1
        this.group.add(mesh)
        return new Crew(mesh, all, shape)
      }
      const levels = model.reach.map((_, i) => i)
      this.kinds.push({
        model,
        ...sorted(list),
        shapes: own,
        whole: levels.map((i) => crew(solid, i)),
        fading: levels.map((i) => crew(faded, i)),
      })
      yield 'clones'
    }
  }

  /**
   * Each model once with all its clones, at a middle level: for the maps of the
   * sun. `cull` leaves only those that one camera of the sun sees.
   */
  casters() {
    return this.kinds.map(({ model, list, cells, shapes }) => {
      const shape = shapes[Math.min(2, model.reach.length - 1)]
      const all = part(this.all, shape)
      dress(all, new T.InstancedInterleavedBuffer(list, WIDE))
      all.instanceCount = list.length / WIDE
      let crew: Crew | null = null
      const cull = (cam: T.Camera | null, mesh: T.Mesh) => {
        if (!cam) {
          mesh.geometry = all
          mesh.visible = true
          return
        }
        if (!crew) {
          crew = new Crew(mesh, this.all, shape)
          this.shadows.push({ all, crew })
        }
        sun.setFromProjectionMatrix(
          sunMat.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
        )
        crew.count = 0
        for (const { ball, from, to } of cells) {
          if (!sun.intersectsSphere(ball)) continue
          const at = crew.add(to - from)
          crew.list.set(list.subarray(from * WIDE, to * WIDE), at)
        }
        crew.show(0)
      }
      return { geo: all as T.BufferGeometry, cull }
    })
  }

  /** Chooses what this camera draws. Call it just before rendering. */
  view(
    cam: T.PerspectiveCamera,
    frustum: T.Frustum,
    fogFar: number,
    pane: number,
    split: boolean,
    room = 0,
  ) {
    const { first, ...far } = DETAIL[this.caps.quality]
    const zoom = split ? far.split : far.alone
    const at = cam.position
    this.tris = 0
    for (const { model, list, cells, whole, fading } of this.kinds) {
      const { reach } = model
      const last = reach.length - 1
      const least = Math.min(first, last)
      for (const c of [...whole, ...fading]) if (c) c.count = 0
      for (const cell of cells) {
        const { ball, tall } = cell
        if (room && !(cell.rooms & room)) continue
        const d = ball.center.distanceTo(at)
        const near = Math.max(0, d - ball.radius)
        if (near > fogFar || !frustum.intersectsSphere(ball)) continue
        const end = d + ball.radius
        // Larger ones are seen from farther off.
        let level = least
        while (level < last && near > reach[level] * zoom * tall * (1 + BLEND))
          level++
        const limit = reach[level] * zoom * tall
        if (near > limit * (1 + BLEND)) continue
        if (end < limit * (1 - BLEND)) {
          const crew = whole[level]
          if (!crew) continue
          const to = crew.add(cell.to - cell.from)
          crew.list.set(list.subarray(cell.from * WIDE, cell.to * WIDE), to)
          continue
        }
        for (let i = cell.from * WIDE; i < cell.to * WIDE; i += WIDE) {
          const away = Math.hypot(
            list[i] - at.x,
            list[i + 1] - at.y,
            list[i + 2] - at.z,
          )
          let k = level
          while (k < last && away > reach[k] * zoom * tall * (1 + BLEND)) k++
          const edge = reach[k] * zoom * tall
          const u = (away - edge * (1 - BLEND)) / (2 * BLEND * edge)
          if (u >= 1) continue
          if (!(u > 0)) {
            const crew = whole[k]
            if (!crew) continue
            const to = crew.add(1)
            for (let c = 0; c < WIDE; c++) crew.list[to + c] = list[i + c]
            continue
          }
          for (const [crew, fade] of [
            [fading[k], 1 - u],
            [fading[k + 1], -u],
          ] as const) {
            if (!crew) continue
            const to = crew.add(1)
            for (let c = 0; c < WIDE; c++) crew.list[to + c] = list[i + c]
            crew.list[to + 11] = fade
          }
        }
      }
      for (const c of [...whole, ...fading]) {
        c?.show(pane)
        if (c) this.tris += c.tris
      }
    }
    return this.tris
  }

  dispose() {
    for (const { whole, fading } of this.kinds)
      for (const c of [...whole, ...fading]) c?.dispose()
    for (const { all, crew } of this.shadows) {
      drop(all, this.all)
      crew.dispose()
    }
    this.all?.dispose()
  }
}

/** All clones of one model as numbers, those that stand together in a row. */
function sorted(spots: readonly Spot[]) {
  const homes = new Map<string, Spot[]>()
  for (const s of spots) {
    const cell = [s.at.x / CELL, s.at.z / CELL].map(Math.floor)
    const key = [...cell, s.rooms ?? 0].join()
    const home = homes.get(key)
    if (home) home.push(s)
    else homes.set(key, [s])
  }
  const list = new Float32Array(spots.length * WIDE)
  const cells: Cell[] = []
  let n = 0
  for (const home of homes.values()) {
    const from = n
    const box = new T.Box3()
    let wide = 0
    let sum = 0
    for (const { model, at, turn, size, hues, phase } of home) {
      list.set([at.x, at.y, at.z, phase], n * WIDE)
      list.set([turn.x, turn.y, turn.z, turn.w], n * WIDE + 4)
      list.set([size.x, size.y, size.z, 1], n * WIDE + 8)
      list.set(
        [0, 1, 2, 3].map((i) => hues[i] ?? hues[0]),
        n * WIDE + 12,
      )
      const most = Math.max(size.x, size.y, size.z)
      box.expandByPoint(at)
      wide = Math.max(wide, most * model.size)
      sum += most
      n++
    }
    const ball = box.getBoundingSphere(new T.Sphere())
    ball.radius += wide
    const { rooms = 0 } = home[0]
    cells.push({ from, to: n, ball, tall: sum / home.length, rooms })
  }
  return { list, cells }
}
