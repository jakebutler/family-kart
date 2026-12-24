import * as T from 'three'
import type { GpTrack } from '../../gp/types'
import { Lamps } from './lamps'
import { lit, litDefines, litKey, LIT_PARS, look } from './light'
import {
  Bag,
  clamp,
  geometrySteps,
  hash2,
  KIND,
  kindOf,
  KINDS,
  LANE_ACROSS,
  LANE_ALONG,
  ROLLING,
} from './mesh'
import { relief, RICH, RICH_VERTEX } from './paint'
import { type CourseSight, readSight, type Sight } from './sight'
import { readShown } from './shown'
import { rush, type Run, type Steps } from './steps'
import { WAY_PARS } from './way'

const CHUNK = 40

/** Lists of what to draw: one for each pane, then these. */
export const SPARE = 4
const SUN = 5

/** Shared by every shader that needs the time, the weather or the water. */
export const clock = {
  uTime: { value: 0 },
  uRain: { value: 0 },
  uSky: { value: new T.Color('#b7d4c4') },
  uNoise: { value: null as T.Texture | null },
  /** 1 for each seat whose kart this camera leaves out. */
  uHide: { value: new T.Vector4() },
  /** 0 by day, 1 on a dark night. */
  uNight: lit.uNight,
}

/** Tiling grain: red road, green leaves, blue rock strata, alpha wood. */
function* grain(): Steps<T.DataTexture> {
  const n = 256
  const px = new Uint8Array(n * n * 4)
  const tile = (x: number, y: number, fx: number, fy: number, seed: number) => {
    const u = (x / n) * fx
    const v = (y / n) * fy
    const ix = Math.floor(u)
    const iy = Math.floor(v)
    const a = u - ix
    const b = v - iy
    const s = a * a * (3 - 2 * a)
    const t = b * b * (3 - 2 * b)
    const g = (i: number, j: number) =>
      hash2(((i + fx) % fx) + seed, ((j + fy) % fy) + seed * 3)
    const p = g(ix, iy)
    const q = g(ix + 1, iy)
    const r = g(ix, iy + 1)
    const w = g(ix + 1, iy + 1)
    return p + (q - p) * s + (r - p) * t + (p - q - r + w) * s * t
  }
  for (let y = 0; y < n; y++) {
    if (y % 32 === 31) yield 'grain'
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      const road = hash2(x, y) * 0.45 + tile(x, y, 12, 12, 1) * 0.55
      const leaf =
        tile(x, y, 6, 6, 2) * 0.5 +
        tile(x, y, 20, 20, 3) * 0.3 +
        tile(x, y, 64, 64, 4) * 0.2
      const rock =
        tile(x, y, 4, 26, 5) * 0.6 +
        tile(x, y, 24, 40, 6) * 0.25 +
        hash2(x + 9, y) * 0.15
      const wood = tile(x, y, 3, 90, 7) * 0.7 + tile(x, y, 30, 40, 8) * 0.3
      px[i] = road * 255
      px[i + 1] = clamp((leaf - 0.5) * 1.7 + 0.5, 0, 1) * 255
      px[i + 2] = clamp((rock - 0.5) * 1.6 + 0.5, 0, 1) * 255
      px[i + 3] = clamp((wood - 0.5) * 1.5 + 0.5, 0, 1) * 255
    }
  }
  const tex = new T.DataTexture(px, n, n, T.RGBAFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/** Leaves that sway and things that jump. Sets `transformed` and `vPlace`. */
const MOTION = `
if (vFx.x > 0.5) {
  float hop = sin(uTime * (4.6 + vFx.y * 2.4) + vFx.y * 40.0);
  transformed.y += max(0.0, hop) * (vFx.x - 0.5) * 0.9;
} else if (vFx.x > 0.0) {
  float gust = vFx.x * 1.5;
  transformed.x += sin(uTime * 1.35 + vFx.y * 6.3 + transformed.x * 0.05) * gust;
  transformed.z += cos(uTime * 1.1 + vFx.y * 9.1 + transformed.z * 0.06) * gust * 0.7;
}
vPlace = transformed;`

const VERTEX = `
attribute vec4 fx;
attribute vec2 lane;
uniform float uTime;
varying vec3 vPlace;
varying vec3 vFacing;
varying vec4 vFx;
varying vec2 vLane;
#include <common>`

const MOVE = `
vec3 transformed = position;
vFacing = normal;
vFx = fx;
vLane = lane / vec2(${LANE_ACROSS}.0, ${LANE_ALONG}.0);
${MOTION}`

// Fog by true distance, so that far stretches can be dropped without a pop.
/**
 * Instanced effects keep their owner's seat in the `kind` slot, so that they
 * can vanish together with a kart that steps out of the way.
 */
export const tagged = (kind: number, seat: number) => kind + 8 * (seat + 1)

/** Unpacks `tagged` into `kind` and `gone`. */
export const UNTAG = (slot: string) => `
  float code = floor(${slot} + 0.5);
  float who = floor(code / 8.0);
  float kind = code - who * 8.0;
  bool gone = dot(uHide, vec4(equal(vec4(who), vec4(1.0, 2.0, 3.0, 4.0)))) > 0.5;`

export const ROUND_FOG = `
#ifdef USE_FOG
  vFogDepth = length(mvPosition.xyz);
#endif`

const FRAGMENT = `
uniform float uTime;
uniform float uRain;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec3 vPlace;
varying vec3 vFacing;
varying vec4 vFx;
float roadness = 0.0;
vec3 glowing = vec3(0.0);
vec3 facing = vec3(0.0, 1.0, 0.0);
#include <common>
${LIT_PARS}
${WAY_PARS}`

/** What phones show for the newer kinds, from 16 on. */
const PLAINER = [
  'road rock wood brick leaf plain plain plain plain plain plain rock stucco',
  'gloss leaf leaf wood metal wood metal gloss plain',
]
  .join(' ')
  .split(' ')
  .map((k) => KIND[k as keyof typeof KIND].toFixed(1))

const TINT = `
#include <color_fragment>
{
  facing = normalize(vFacing);
  vec3 side = abs(facing);
  vec2 q = side.y > 0.55 ? vPlace.xz : side.x > side.z ? vPlace.zy : vPlace.xy;
  const float plainer[${PLAINER.length}] = float[${PLAINER.length}](${PLAINER.join(', ')});
  float kind = floor(vFx.z * ${KINDS}.0 + 0.5);
  if (kind > 15.5) kind = plainer[int(kind) - 16];
  if (kind > 5.5 && kind < 6.5) kind = 0.0;
  if (kind > 9.5 && kind < 10.5) {
    // A window is lit from within at night.
    glowing = diffuseColor.rgb * uNight * (fract(vFx.y * 7.31 + 0.61) > 0.28 ? 1.0 : 0.06);
    diffuseColor.rgb *= 1.0 - 0.6 * uNight;
  }
  if (kind < 3.5) {
    vec4 pick = vec4(kind < 0.5, kind > 0.5 && kind < 1.5, kind > 1.5 && kind < 2.5, kind > 2.5);
    vec4 depth = vec4(0.34, 0.5, 0.62, 0.42);
    float g = dot(texture2D(uNoise, q * 0.085), pick) * 0.65
      + dot(texture2D(uNoise, q * 0.31), pick) * 0.35;
    diffuseColor.rgb *= 1.0 + (g - 0.5) * dot(depth, pick);
    roadness = pick.x * step(0.55, side.y);
  }
  if (vLane.y > 4.0 && side.y > 0.55) {
    float s = mod(vLane.y - 8.0, 1600.0);
    float lat = vLane.x;
    vec4 way = wayAt(s, 0.0);
    vec2 wide = fwidth(vec2(lat, s)) + 1e-4;
    bool loose = kind > 1.5 && kind < 2.5 || kind > 10.5 && kind < 11.5;
    if (vFx.w > 0.0 && vFx.w <= 0.5) {
      // The bed of a river: no wheel wears it.
    } else if (loose) {
      float x = lat - way.z + (texture2D(uNoise, vec2(s * 0.007, 0.4)).g - 0.5) * 1.6;
      diffuseColor.rgb *= 1.0 - 0.2 * exp(-square((abs(x) - 0.62) * 3.0)) - 0.1 * exp(-x * x * 0.2);
    } else diffuseColor.rgb *= 1.0 - 0.6 * rubberOn(s, lat, way, wide) * (kind > 2.5 && kind < 3.5 ? 0.6 : 1.0);
    if (kind > 2.5 && kind < 3.5) {
      float clear = 1.0 - smoothstep(0.3, 0.9, wide.y / 0.46);
      float board = floor(s / 0.46);
      diffuseColor.rgb *= 1.0 + clear * (0.3 * hash11(board) - 0.15 - 0.45 * seam(s, 0.46, 0.014, wide.y));
    }
    if (vLane.y < 1600.0 && (loose || kind < 0.5)) {
      vec4 bank = wayAt(s, lat < 0.0 ? 2.0 : 3.0);
      float tuft = texture2D(uNoise, q * 0.21).g * 0.6 + texture2D(uNoise, q * 0.73).g * 0.4;
      float e = min(way.x + lat, way.y - lat);
      diffuseColor.rgb = mix(diffuseColor.rgb, bank.rgb * (0.7 + 0.5 * tuft),
        bank.a * smoothstep(0.0, 0.16, tuft - 0.3 - e * 0.4));
    }
  }
  if (uFrost > 0.0 && (kind < 9.5 || kind > 10.5) && vFx.w <= 0.5) {
    float patchy = texture2D(uNoise, q * 0.027).g * 0.5
      + texture2D(uNoise, vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6) * 0.13).g * 0.5;
    float white = frostOn(facing.y, patchy) * (roadness > 0.0 ? 0.24 : 0.9);
    if (vFx.w > 0.0) white *= smoothstep(0.0, 0.3, vPlace.y);
    if (kind > 1.5 && kind < 2.5) white *= 1.0 - 0.6 * smoothstep(0.85, 0.96, facing.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, RIME, white);
  }
  diffuseColor.rgb *= 1.0 - uRain * (0.16 + 0.24 * roadness);
}`

const LIGHT = `
#include <emissivemap_fragment>
totalEmissiveRadiance += glowing;
// Glowing paint burns brighter once the sun is down.
if (vFx.w > 0.5) totalEmissiveRadiance += diffuseColor.rgb * (vFx.w - 0.5)
  * (abs(vFx.z * ${KINDS}.0 - ${KIND.room}.0) < 0.5 ? 3.2 : 2.0 + 4.0 * uNight);
else if (vFx.w > 0.0) {
  float deep = clamp(-vPlace.y / 8.0, 0.0, 1.0);
  if (vPlace.y < 0.0) {
    float a = texture2D(uNoise, vPlace.xz * 0.055 + vec2(uTime * 0.021, uTime * 0.013)).g;
    float b = texture2D(uNoise, vPlace.zx * 0.062 - vec2(uTime * 0.017, uTime * 0.024)).g;
    float web = 1.0 - smoothstep(0.0, 0.13, abs(a - b));
    diffuseColor.rgb *= mix(vec3(0.72, 0.95, 0.95), vec3(0.4, 0.66, 0.76), deep);
    totalEmissiveRadiance += vec3(0.2, 0.42, 0.4) * web * web * (1.0 - 0.55 * deep) * max(0.15, abs(facing.y));
  } else diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.0, 1.6, vPlace.y));
}`

const DIM = `
#include <aomap_fragment>
#ifdef LAMPS
reflectedLight.indirectDiffuse += diffuseColor.rgb * lampAt(vPlace, facing) * 0.8;
#endif`

const GLOSS = `
if (uRain * roadness > 0.0) {
  float graze = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
  float pool = smoothstep(0.42, 0.62, texture2D(uNoise, vPlace.xz * 0.03).g);
  outgoingLight = mix(outgoingLight, uSky, uRain * roadness * (0.12 + 0.55 * graze) * (0.35 + 0.65 * pool));
}
#include <opaque_fragment>`

/**
 * One material for all scenery. Vertex data says what it looks like. The fine
 * one does all of its own light: see paint.ts and light.ts.
 */
export function sceneryMaterial(both = false): T.Material {
  clock.uNoise.value ??= rush(grain())
  const side = both ? T.DoubleSide : T.FrontSide
  if (look.fine) {
    lit.uRelief.value ??= rush(relief())
    return new T.ShaderMaterial({
      vertexShader: RICH_VERTEX(MOTION),
      fragmentShader: RICH,
      defines: litDefines(),
      uniforms: { ...clock, ...lit },
      side,
    })
  }
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side })
  Object.assign(mat, { defines: litDefines() })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, clock, lit)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', VERTEX)
      .replace('#include <begin_vertex>', MOVE)
      .replace('#include <fog_vertex>', ROUND_FOG)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', FRAGMENT)
      .replace('#include <color_fragment>', TINT)
      .replace('#include <emissivemap_fragment>', LIGHT)
      .replace('#include <aomap_fragment>', DIM)
      .replace('#include <opaque_fragment>', GLOSS)
  }
  mat.customProgramCacheKey = () => 'gp-scenery' + litKey()
  return mat
}

export function dropGrain() {
  clock.uNoise.value?.dispose()
  clock.uNoise.value = null
  lit.uRelief.value?.dispose()
  lit.uRelief.value = null
  lit.uWay.value?.dispose()
  lit.uWay.value = null
}

type Chunk = {
  /** First index of its full shapes, and the one after the last. */
  near: [number, number]
  far: [number, number]
  box: T.Box3
  ball: T.Sphere
  /** Points along its road. */
  spine: T.Vector3[]
}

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
  const spots = new Map<string, number>()
  const which = new Int32Array(n).fill(-1)
  const sums: number[] = []
  const [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const kind = (v: number) => kindOf(fx[v * 4 + 2])
  const rolls = (v: number) => fx[v * 4] === 0 && ROLLING.includes(kind(v))
  const cliff = (v: number) => fx[v * 4] === 0 && kind(v) === KIND.rock
  for (let i = 0; i < list.length; i += 3) {
    if (i % 60_000 === 0) yield 'calm ground'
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
    for (let k = 0; k < 3; k++) {
      const v = list[i + k]
      const key = `${rock ? 'r' : 'g'}${Math.round(pos[v * 3] * 20)},${Math.round(pos[v * 3 + 1] * 10)},${Math.round(pos[v * 3 + 2] * 20)}`
      let at = spots.get(key)
      if (at === undefined) {
        spots.set(key, (at = sums.length))
        sums.push(0, 0, 0, 0)
      }
      which[v] = at
      const size = Math.sqrt(face.length())
      for (let c = 0; c < 3; c++) sums[at + c] += col[v * 3 + c] * size
      sums[at + 3] += size
    }
  }
  for (let v = 0; v < n; v++) {
    if (which[v] < 0) continue
    const share = cliff(v) ? 0.75 : 0.85
    for (let c = 0; c < 3; c++) {
      const even = sums[which[v] + c] / sums[which[v] + 3]
      col[v * 3 + c] += (even - col[v * 3 + c]) * share
    }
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
  ) {
    this.n = Math.ceil(track.lapLength / CHUNK)
    this.near = Array.from({ length: this.n }, () => new Bag())
    this.far = Array.from({ length: this.n }, () => new Bag())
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

/** Neighbouring triangles that face one way, drawn or left out together. */
export type Part = {
  start: number
  end: number
  ball: T.Sphere
  box: T.Box3
  /** Mean direction it faces, and the sine of the widest angle from that. */
  face: T.Vector3
  spread: number
}

/** Most triangles in a part, and the most metres it may span. */
const PART_TRIS = 24
const PART_SPAN = 20
/** Metres between the lines that sort triangles by place. */
const TILE = 14

/** Up, down or one of four sides. */
function facing(x: number, y: number, z: number) {
  const steep = Math.hypot(x, y, z) * 0.75
  if (y > steep) return 0
  if (y < -steep) return 1
  return Math.abs(x) > Math.abs(z) ? (x > 0 ? 2 : 3) : z > 0 ? 4 : 5
}

/**
 * Sorts a stretch of index by size, place and facing, then cuts it up. When
 * `shown` is given, triangles that it leaves out go last and to no part.
 * Returns where those start.
 */
function cut(
  geo: T.BufferGeometry,
  from: number,
  to: number,
  out: Part[],
  shown: Uint8Array | null,
) {
  const pos = geo.getAttribute('position').array
  const list = geo.index!.array
  const [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const box = new T.Box3()
  const size = new T.Vector3()
  const read = (i: number) => {
    a.fromArray(pos, list[i] * 3)
    b.fromArray(pos, list[i + 1] * 3)
    c.fromArray(pos, list[i + 2] * 3)
  }
  const tile = (u: number) => Math.floor(u / 3 / TILE) + 32
  const keys: [key: number, i: number][] = []
  for (let i = from; i < to; i += 3) {
    read(i)
    box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
    box.getSize(size)
    let key = Math.max(size.x, size.y, size.z) > TILE ? 1 : 0
    key = key * 128 + tile(a.x + b.x + c.x)
    key = key * 128 + tile(a.z + b.z + c.z)
    key = key * 128 + tile(a.y + b.y + c.y)
    const n = c.sub(a).cross(b.sub(a)).negate()
    keys.push([key * 8 + facing(n.x, n.y, n.z), i])
  }
  keys.sort((p, q) => p[0] - q[0] || p[1] - q[1])
  if (shown) {
    const kept = keys.filter((_, n) => shown[from / 3 + n])
    const rest = keys.filter((_, n) => !shown[from / 3 + n])
    keys.splice(0, keys.length, ...kept, ...rest)
    to = from + kept.length * 3
  }
  const copy = list.slice(from, from + keys.length * 3)
  keys.forEach(([, i], n) => {
    for (let k = 0; k < 3; k++) list[from + n * 3 + k] = copy[i - from + k]
  })

  let start = from
  const grown = new T.Box3()
  const normal = (i: number, out: T.Vector3) => {
    read(i)
    return out.crossVectors(b.sub(a), c.sub(a)).normalize()
  }
  const close = (end: number) => {
    // Leaves sway and fans jump.
    const room = box.clone().expandByScalar(0.6)
    const face = new T.Vector3()
    const n = new T.Vector3()
    for (let i = start; i < end; i += 3) face.add(normal(i, n))
    face.normalize()
    let least = 1
    for (let i = start; i < end; i += 3)
      if (normal(i, n).lengthSq() > 0.5) least = Math.min(least, n.dot(face))
    out.push({
      start,
      end,
      ball: room.getBoundingSphere(new T.Sphere()),
      box: room,
      face,
      // Leaves turn a little in the wind.
      spread: least > 0.1 ? Math.min(1, Math.sqrt(1 - least * least) + 0.1) : 2,
    })
    start = end
    box.makeEmpty()
  }
  box.makeEmpty()
  for (let i = from; i < to; i += 3) {
    read(i)
    grown.copy(box).expandByPoint(a).expandByPoint(b).expandByPoint(c)
    if (
      i > start &&
      (i - start >= PART_TRIS * 3 ||
        keys[(i - from) / 3][0] % 8 !== keys[(start - from) / 3][0] % 8 ||
        grown.getSize(size).length() > PART_SPAN)
    ) {
      close(i)
      read(i)
    }
    box.expandByPoint(a).expandByPoint(b).expandByPoint(c)
  }
  if (to > start) close(to)
  return to
}

/**
 * All static scenery in one mesh. For each camera it gathers what to draw into
 * one call. On the course, `sight` says which parts can be seen from where, and
 * those are drawn in full. Elsewhere distant stretches use simpler shapes.
 */
export class Scenery {
  mesh!: T.Mesh
  /** Full-detail scenery in small parts. */
  readonly parts: Part[] = []
  /** Triangles that no driver can see, but that still cast shadows. */
  private unseen: Pick<Part, 'start' | 'end' | 'ball'>[] = []
  /** Every triangle there is, near shapes first. */
  source!: Uint16Array | Uint32Array
  readonly chunks: Chunk[] = []
  private seen: Uint16Array[] | null = null
  /** One index per pane, so that no pane waits for another's draw. */
  private panes: T.BufferGeometry[] = []
  private base!: T.BufferGeometry
  private most = 0
  private fill = 0
  private into!: Uint16Array | Uint32Array

  constructor(
    plot: Plot,
    /** Metres within which a stretch is drawn in full. */
    readonly detail: number,
    phone: boolean,
    sight?: Pick<CourseSight, 'shown'> & Partial<CourseSight>,
    run: Run = rush,
  ) {
    run(this.raise(plot, phone, sight))
  }

  private *raise(
    plot: Plot,
    phone: boolean,
    sight?: Pick<CourseSight, 'shown'> & Partial<CourseSight>,
  ): Steps<void> {
    const near = phone ? plot.far : plot.near
    const geo = yield* geometrySteps(
      phone ? plot.far : [...plot.near, ...plot.far],
    )
    this.base = geo
    yield 'merge'
    yield* calmed(geo)
    this.source = geo.index!.array as Uint16Array | Uint32Array
    const p = geo.getAttribute('position')
    const index = geo.index!
    let at = 0
    const range = (b: Bag): [number, number] => {
      const r: [number, number] = [at, at + b.idx.length]
      at += b.idx.length
      return r
    }
    const v = new T.Vector3()
    const count = near.reduce((n, b) => n + b.idx.length / 3, 0)
    const shown = readShown(sight?.shown, [count], count)
    for (const b of near) {
      const r = range(b)
      const box = new T.Box3()
      for (let i = r[0]; i < r[1]; i++)
        box.expandByPoint(v.fromBufferAttribute(p, index.getX(i)))
      const ball = box.getBoundingSphere(new T.Sphere())
      const { samples } = plot.track
      const first = (this.chunks.length * CHUNK) / 2
      const spine = [0, 4, 8, 12, 16, 20].map((i) => {
        const q = samples[(first + i) % samples.length]
        return new T.Vector3(q.x, q.y, q.z)
      })
      this.chunks.push({ near: r, far: r, box, ball, spine })
      if (!phone) {
        const start = cut(geo, r[0], r[1], this.parts, shown)
        if (start < r[1]) this.unseen.push({ start, end: r[1], ball })
      }
      yield 'cut'
    }
    this.most = at
    geo.setDrawRange(0, at)
    if (!phone) plot.far.forEach((b, i) => (this.chunks[i].far = range(b)))
    plot.empty()
    // A phone is short of memory, and builds all again if the chip forgets.
    if (phone)
      for (const a of Object.values(geo.attributes))
        (a as T.BufferAttribute).onUpload(function (this: T.BufferAttribute) {
          this.array = new Float32Array(0)
        })
    // Three would measure every point again, once for each pane.
    const all = new T.Box3()
    for (const c of this.chunks) all.union(c.box)
    geo.boundingSphere = all.getBoundingSphere(new T.Sphere())
    if (!phone && sight?.land) this.seen = readSight(sight.land, this.parts)
    yield 'sight'
    clock.uNoise.value ??= yield* grain()
    yield 'grain'
    if (look.fine) lit.uRelief.value ??= yield* relief()
    yield 'relief'
    this.mesh = new T.Mesh(this.pane(0), sceneryMaterial())
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
  }

  /** All of it at full detail, for shadows and for whatever grows on it. */
  get solid() {
    return this.base
  }

  /** Is there a list of what can be seen that fits this scenery? */
  get sighted() {
    return !!this.seen
  }

  private pane(i: number) {
    const old = this.panes[i]
    if (old) return old
    const geo = new T.BufferGeometry()
    for (const [name, a] of Object.entries(this.base.attributes))
      geo.setAttribute(name, a)
    const Kind = this.source instanceof Uint32Array ? Uint32Array : Uint16Array
    const index = new T.BufferAttribute(new Kind(this.most), 1)
    index.setUsage(T.DynamicDrawUsage)
    geo.setIndex(index)
    geo.boundingSphere = this.base.boundingSphere
    return (this.panes[i] = geo)
  }

  private add(start: number, end: number) {
    const { source, into } = this
    let k = this.fill
    for (let i = start; i < end; i++) into[k++] = source[i]
    this.fill = k
  }

  /**
   * Chooses what this camera draws. `bin` is its place in the list of what can
   * be seen, or -1 where that list does not reach. Returns the triangle count.
   */
  view(
    cam: T.PerspectiveCamera,
    fogFar: number,
    detail = this.detail,
    bin = -1,
    pane = 0,
  ) {
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const geo = this.pane(pane)
    const index = geo.index!
    this.into = index.array as Uint16Array | Uint32Array
    this.fill = 0
    const list = bin < 0 ? undefined : this.seen?.[bin]
    if (list) {
      const { x, y, z } = cam.position
      for (let i = 0; i < list.length; i++) {
        const { start, end, ball, box, face, spread } = this.parts[list[i]]
        const c = ball.center
        const dx = c.x - x
        const dy = c.y - y
        const dz = c.z - z
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (d > fogFar + ball.radius) continue
        // Every triangle in it faces the other way.
        const away = dx * face.x + dy * face.y + dz * face.z
        if (away > d * spread + ball.radius) continue
        if (frustum.intersectsSphere(ball) && frustum.intersectsBox(box))
          this.add(start, end)
      }
    } else
      for (const c of this.chunks) {
        if (c.box.distanceToPoint(cam.position) > fogFar) continue
        if (!frustum.intersectsSphere(c.ball) || !frustum.intersectsBox(c.box))
          continue
        let road = Infinity
        for (const q of c.spine)
          road = Math.min(road, q.distanceTo(cam.position))
        const [start, end] = road < detail ? c.near : c.far
        this.add(start, end)
      }
    this.sent(geo)
    this.mesh.geometry = geo
    return this.fill / 3
  }

  /**
   * Gives `mesh` the shapes that a camera of the sun sees, or all of them if
   * there is no camera.
   */
  readonly cast = (cam: T.Camera | null, mesh: T.Mesh) => {
    if (!cam || !this.parts.length) {
      mesh.geometry = this.base
      return
    }
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const geo = this.pane(SUN)
    this.into = geo.index!.array as Uint16Array | Uint32Array
    this.fill = 0
    for (const list of [this.parts, this.unseen])
      for (const { start, end, ball } of list)
        if (frustum.intersectsSphere(ball)) this.add(start, end)
    this.sent(geo)
    mesh.geometry = geo
  }

  private sent(geo: T.BufferGeometry) {
    const index = geo.index!
    index.clearUpdateRanges()
    index.addUpdateRange(0, this.fill)
    index.needsUpdate = true
    geo.setDrawRange(0, this.fill)
  }

  dispose() {
    for (const g of this.panes) g.dispose()
    this.base.dispose()
  }
}

/** A merged mesh whose parts are each shown only when they are in view. */
export class Pieces {
  readonly mesh: T.Mesh
  readonly parts: { start: number; end: number; ball: T.Sphere }[] = []
  private seen: Uint16Array[] | null = null

  /** `marks` holds the first index of each part, then the end of the last. */
  constructor(
    geo: T.BufferGeometry,
    mat: T.Material,
    marks: readonly number[],
    sight?: Sight,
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
    if (sight) this.seen = readSight(sight, this.parts)
    this.mesh = new T.Mesh(geo, [mat])
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
  }

  /** Is there a list of what can be seen that fits these parts? */
  get sighted() {
    return !!this.seen
  }

  /** `bin` is the camera's place in the list of what can be seen, or -1. */
  view(cam: T.PerspectiveCamera, fogFar: number, bin = -1) {
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const geo = this.mesh.geometry
    const list = bin < 0 ? undefined : this.seen?.[bin]
    geo.clearGroups()
    this.parts.forEach((p, i) => {
      if (list && !list.includes(i)) return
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
