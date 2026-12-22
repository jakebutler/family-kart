import * as T from 'three'
import type { GpTrack } from '../../gp/types'
import { Bag, clamp, geometryOf, hash2 } from './mesh'

const CHUNK = 40

/** Shared by every shader that needs the time, the weather or the water. */
export const clock = {
  uTime: { value: 0 },
  uRain: { value: 0 },
  uSky: { value: new T.Color('#b7d4c4') },
  uNoise: { value: null as T.Texture | null },
  /** 1 for each seat whose kart this camera leaves out. */
  uHide: { value: new T.Vector4() },
}

/** Tiling grain: red road, green leaves, blue rock strata, alpha wood. */
function grain() {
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
  for (let y = 0; y < n; y++)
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
  const tex = new T.DataTexture(px, n, n, T.RGBAFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

const VERTEX = `
attribute vec4 fx;
uniform float uTime;
varying vec3 vPlace;
varying vec4 vFx;
#include <common>`

const MOVE = `
vec3 transformed = position;
vFx = fx;
if (fx.x > 0.5) {
  float hop = sin(uTime * (4.6 + fx.y * 2.4) + fx.y * 40.0);
  transformed.y += max(0.0, hop) * (fx.x - 0.5) * 0.9;
} else if (fx.x > 0.0) {
  float gust = fx.x * 1.5;
  transformed.x += sin(uTime * 1.35 + fx.y * 6.3 + position.x * 0.05) * gust;
  transformed.z += cos(uTime * 1.1 + fx.y * 9.1 + position.z * 0.06) * gust * 0.7;
}
vPlace = transformed;`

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
varying vec4 vFx;
float roadness = 0.0;
vec3 facing = vec3(0.0, 1.0, 0.0);
#include <common>`

const TINT = `
#include <color_fragment>
{
  facing = normalize(cross(dFdx(vPlace), dFdy(vPlace)));
  vec3 side = abs(facing);
  vec2 q = side.y > 0.55 ? vPlace.xz : side.x > side.z ? vPlace.zy : vPlace.xy;
  float kind = floor(vFx.z * 4.0 + 0.5);
  if (kind < 3.5) {
    vec4 pick = vec4(kind < 0.5, kind > 0.5 && kind < 1.5, kind > 1.5 && kind < 2.5, kind > 2.5);
    vec4 depth = vec4(0.34, 0.5, 0.62, 0.42);
    float g = dot(texture2D(uNoise, q * 0.085), pick) * 0.65
      + dot(texture2D(uNoise, q * 0.31), pick) * 0.35;
    diffuseColor.rgb *= 1.0 + (g - 0.5) * dot(depth, pick);
    roadness = pick.x * step(0.55, side.y);
  }
  diffuseColor.rgb *= 1.0 - uRain * (0.16 + 0.24 * roadness);
}`

const LIGHT = `
#include <emissivemap_fragment>
if (vFx.w > 0.5) totalEmissiveRadiance += diffuseColor.rgb * (vFx.w - 0.5) * 2.0;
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

const GLOSS = `
if (uRain * roadness > 0.0) {
  float graze = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
  float pool = smoothstep(0.42, 0.62, texture2D(uNoise, vPlace.xz * 0.03).g);
  outgoingLight = mix(outgoingLight, uSky, uRain * roadness * (0.12 + 0.55 * graze) * (0.35 + 0.65 * pool));
}
#include <opaque_fragment>`

/** One lambert material for all scenery. Vertex data says what it looks like. */
export function sceneryMaterial(both = false) {
  clock.uNoise.value ??= grain()
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
    side: both ? T.DoubleSide : T.FrontSide,
  })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, clock)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', VERTEX)
      .replace('#include <begin_vertex>', MOVE)
      .replace('#include <fog_vertex>', ROUND_FOG)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', FRAGMENT)
      .replace('#include <color_fragment>', TINT)
      .replace('#include <emissivemap_fragment>', LIGHT)
      .replace('#include <opaque_fragment>', GLOSS)
  }
  mat.customProgramCacheKey = () => 'gp-scenery'
  return mat
}

export function dropGrain() {
  clock.uNoise.value?.dispose()
  clock.uNoise.value = null
}

type Chunk = {
  near: [number, number]
  far: [number, number]
  box: T.Box3
  ball: T.Sphere
  /** Points along its road. */
  spine: T.Vector3[]
}

/** Scenery in the making: one near and one far bag for every 40 m of course. */
export class Plot {
  readonly near: Bag[]
  readonly far: Bag[]
  private n: number

  constructor(readonly track: GpTrack) {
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

  /** Draws the same shape into both. */
  both(s: number, draw: (b: Bag) => void) {
    for (const b of this.at(s)) draw(b)
  }
}

const frustum = new T.Frustum()
const matrix = new T.Matrix4()

/**
 * All static scenery in one mesh. For each camera it draws only the stretches
 * in view, distant ones in less detail. Neighbouring stretches share a call.
 */
export class Scenery {
  readonly mesh: T.Mesh
  private chunks: Chunk[] = []
  private groups: { start: number; count: number; materialIndex: number }[] = []
  private spare: { start: number; count: number; materialIndex: number }[] = []

  constructor(
    plot: Plot,
    /** Metres within which a stretch is drawn in full. */
    readonly detail: number,
    phone: boolean,
  ) {
    const near = phone ? plot.far : plot.near
    const geo = geometryOf(phone ? plot.far : [...plot.near, ...plot.far])
    const p = geo.getAttribute('position')
    const index = geo.index!
    let at = 0
    const range = (b: Bag): [number, number] => {
      const r: [number, number] = [at, b.idx.length]
      at += b.idx.length
      return r
    }
    const v = new T.Vector3()
    for (const b of near) {
      const r = range(b)
      const box = new T.Box3()
      for (let i = r[0]; i < r[0] + r[1]; i++)
        box.expandByPoint(v.fromBufferAttribute(p, index.getX(i)))
      const ball = box.getBoundingSphere(new T.Sphere())
      const { samples } = plot.track
      const first = (this.chunks.length * CHUNK) / 2
      const spine = [0, 4, 8, 12, 16, 20].map((i) => {
        const q = samples[(first + i) % samples.length]
        return new T.Vector3(q.x, q.y, q.z)
      })
      this.chunks.push({ near: r, far: r, box, ball, spine })
    }
    if (!phone) plot.far.forEach((b, i) => (this.chunks[i].far = range(b)))
    this.mesh = new T.Mesh(geo, [sceneryMaterial()])
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
  }

  /** Chooses what this camera draws. Returns the number of triangles. */
  view(cam: T.PerspectiveCamera, fogFar: number, detail = this.detail) {
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const groups = this.groups
    while (groups.length) this.spare.push(groups.pop()!)
    let total = 0
    for (let pass = 0; pass < 2; pass++)
      for (const c of this.chunks) {
        let road = Infinity
        for (const q of c.spine)
          road = Math.min(road, q.distanceTo(cam.position))
        if (road < detail !== (pass === 0)) continue
        if (c.box.distanceToPoint(cam.position) > fogFar) continue
        if (!frustum.intersectsSphere(c.ball) || !frustum.intersectsBox(c.box))
          continue
        const [start, count] = pass ? c.far : c.near
        if (!count) continue
        total += count / 3
        const last = groups[groups.length - 1]
        if (last && last.start + last.count === start) last.count += count
        else {
          const g = this.spare.pop() ?? { start, count, materialIndex: 0 }
          g.start = start
          g.count = count
          groups.push(g)
        }
      }
    this.mesh.geometry.groups = groups
    return total
  }
}

/** A merged mesh whose parts are each shown only when they are in view. */
export class Pieces {
  readonly mesh: T.Mesh
  private parts: { start: number; count: number; ball: T.Sphere }[] = []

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
        count: marks[k + 1] - marks[k],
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
    for (const p of this.parts)
      if (
        p.ball.distanceToPoint(cam.position) < fogFar &&
        frustum.intersectsSphere(p.ball)
      )
        geo.addGroup(p.start, p.count, 0)
    this.mesh.visible = geo.groups.length > 0
  }
}
