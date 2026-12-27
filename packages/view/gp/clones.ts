import * as T from 'three'
import {
  Bag,
  geometryFrom,
  hash,
  ink,
  kindOf,
  plantlike,
  rawSteps,
} from './mesh'
import type { Raw } from './normals'
import type { GpCaps } from './quality'
import { type Model, sketch, type Spot } from './stamps'
import { rush, type Run, type Steps } from './steps'

export { LIMB, type Model, type Spot, type Stamp } from './stamps'

/** Numbers of one clone: place and phase, turn, size and fade, four colours. */
const WIDE = 16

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
 * For vertex shaders with CLONED set. They declare `uniform float uTime`,
 * `attribute vec4 fx` and `attribute vec2 lane` before it.
 *
 * - `cloneAt(position)` is the place in the world, moved by wind or cheering
 * - `cloneTurn(normal)` is the normal there, not of length 1
 * - `cloneHue()` is what the colour of the corner is multiplied by
 */
export const CLONE_PARS = `
uniform float uCalm;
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
    float gust = fx.x * 1.5 * (1.0 - 0.6 * uCalm);
    float flutter = fx.x * (1.0 - 0.85 * uCalm);
    float near = uTime * 3.7 + fx.y * 47.0 + spot.w * 19.0;
    at.x += sin(uTime * 1.35 + w + at.x * 0.05) * gust + sin(near) * flutter * 0.16;
    at.z += cos(uTime * 1.1 + w + at.z * 0.06) * gust * 0.7 + cos(near * 1.13) * flutter * 0.16;
    at.y += sin(near * 0.9) * flutter * 0.2;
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

/**
 * Leaves out some pixels of a clone that changes from one level to another. They
 * are others in every picture, so that the eye sees a blend and no pattern. In
 * four small views that would be a flicker in every wood, so there they stay.
 */
export const CLONE_FADE = `
#ifdef CLONE_FADING
{
  float speck = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588 * floor(fract(uTime * (1.0 - uCalm) * 7.3) * 64.0), vec2(0.06711056, 0.00583715))));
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
export const DETAIL = {
  high: { first: 0, alone: 1, split: 0.33 },
  medium: { first: 1, alone: 0.6, split: 0.4 },
  low: { first: 2, alone: 0.08, split: 0.08 },
} as const

const sun = new T.Frustum()
const sunMat = new T.Matrix4()

/**
 * In split screen, small plants farther off than this many times their size are
 * no more than two pixels high, and haze has taken their colour.
 */
const SPECK = 110
/** Metres high that a plant is at most to be left out there. */
const LOW = 1.6
/**
 * Taller ones are thinned out from this many times their size, where they are
 * eight pixels high. Those that stay grow by so much to fill the gaps.
 */
const THIN = 45
const STOUT = 1.28

/** Metres, as `reach` has them, from which no pattern shows on a plant. */
const FAR = 100
/** Is it only what `plantlike` allows, and is it always far off? */
export type Plants = false | 'any' | 'far'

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
    paint: (fading: boolean, plants: Plants) => T.Material,
    run: Run = rush,
  ) {
    this.group.matrixAutoUpdate = false
    run(this.raise(spots, paint))
  }

  private *raise(
    spots: readonly Spot[],
    paint: (fading: boolean, plants: Plants) => T.Material,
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
    const green = new Set(by.keys())
    let start = 0
    for (const model of by.keys()) {
      const own: Shape[] = []
      const last = model.reach.length - 1
      for (let level = Math.min(first, last); level <= last; level++) {
        const raw = yield* template(model, level, this.caps.quality === 'low')
        raws.push(raw)
        for (let i = 2; i < raw.fx.length; i += 4)
          if (!plantlike(kindOf(raw.fx[i]))) green.delete(model)
        own[level] = { start, count: raw.idx.length }
        start += raw.idx.length
      }
      shapes.set(model, own)
    }
    const all = geometryFrom(yield* joined(raws))
    this.all = all
    yield 'clones'
    const paints = new Map<string, T.Material>()
    const paintOf = (fading: boolean, plants: Plants) => {
      const key = `${fading} ${plants}`
      const mat = paints.get(key) ?? paint(fading, plants)
      paints.set(key, mat)
      return mat
    }
    for (const [model, list] of by) {
      const own = shapes.get(model)!
      const last = model.reach.length - 1
      const crew = (fading: boolean, level: number) => {
        const shape = own[level]
        if (!shape?.count) return undefined
        const from = level && level === last ? model.reach[level - 1] : 0
        const plants = green.has(model) && (from >= FAR ? 'far' : 'any')
        const mesh = new T.Mesh(all, paintOf(fading, plants))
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
        whole: levels.map((i) => crew(false, i)),
        fading: levels.map((i) => crew(true, i)),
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
      // Lengths of `reach` in metres, for one that is as large as it was drawn.
      const reach = model.reach.map((r) => r * zoom)
      const wild = split && !!model.wild
      if (wild && model.size < LOW)
        reach.push(Math.min(reach.pop()!, SPECK * model.size))
      const last = reach.length - 1
      const thin = wild && model.size >= LOW ? THIN * model.size : Infinity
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
        while (level < last && near > reach[level] * tall * (1 + BLEND)) level++
        const limit = reach[level] * tall
        if (near > limit * (1 + BLEND)) continue
        if (end < limit * (1 - BLEND)) {
          const crew = whole[level]
          if (!crew) continue
          const t = level === last ? (d / (thin * tall) - 1) / BLEND : 0
          if (t > 0) {
            const half = cell.from + Math.ceil((cell.to - cell.from) / 2)
            const many = half - cell.from
            const to = crew.add(many)
            crew.list.set(list.subarray(cell.from * WIDE, half * WIDE), to)
            const grown = 1 + (STOUT - 1) * Math.min(1, t)
            for (let i = 0; i < many * WIDE; i += WIDE)
              for (let c = 8; c < 11; c++) crew.list[to + i + c] *= grown
            const leaves = t < 1 && half < cell.to && fading[level]
            if (!leaves) continue
            const at = leaves.add(cell.to - half)
            leaves.list.set(list.subarray(half * WIDE, cell.to * WIDE), at)
            for (let i = 0; i < (cell.to - half) * WIDE; i += WIDE)
              leaves.list[at + i + 11] = 1 - t
            continue
          }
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
          while (k < last && away > reach[k] * tall * (1 + BLEND)) k++
          const edge = reach[k] * tall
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
    // Any part of the row is spread over the whole cell.
    home.sort((a, b) => a.phase - b.phase)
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
