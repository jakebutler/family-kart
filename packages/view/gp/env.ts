import { compiled } from './compile'
import * as T from 'three'
import { at } from '../../gp/track'
import type { GpTrack } from '../../gp/types'
import { lit } from './light'

/**
 * What shiny things mirror. At a few places along the lap the surroundings are
 * drawn into a small cube and blurred, once for each roughness. Shaders read
 * the two places nearest to the lens: see `envAt` in light.ts. The cubes are
 * drawn one side at a time while the race goes on, and again when the sky has
 * changed.
 */

/** Only what is on this layer shows in reflections. */
export const STILL = 2

/** Metres between two places, and the most of them. */
const EVERY = 72
const MOST = 20
/** Mips that get rougher and rougher. The next holds light on matt things. */
const SHARP = 5

const FULL = `
varying vec2 vAt;
void main() {
  vAt = uv * 2.0 - 1.0;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

const BLUR = `
varying vec2 vAt;
uniform samplerCube uFrom;
uniform float uFace, uRough, uMatt, uSize;
vec3 toward(vec2 p) {
  if (uFace < 0.5) return vec3(1.0, -p.y, -p.x);
  if (uFace < 1.5) return vec3(-1.0, -p.y, p.x);
  if (uFace < 2.5) return vec3(p.x, 1.0, p.y);
  if (uFace < 3.5) return vec3(p.x, -1.0, -p.y);
  if (uFace < 4.5) return vec3(p.x, -p.y, 1.0);
  return vec3(-p.x, -p.y, -1.0);
}
vec3 decode(vec3 c) {
  c = max(c, 0.0);
  return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThan(c, vec3(0.04045))));
}
void main() {
  vec3 n = normalize(toward(vAt));
  if (uMatt < 0.5 && uRough < 0.01) {
    gl_FragColor = vec4(min(decode(textureLod(uFrom, n, 0.0).rgb), vec3(24.0)), 1.0);
    return;
  }
  vec3 up = abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 t = normalize(cross(up, n)), b = cross(n, t);
  vec3 sum = vec3(0.0);
  float all = 0.0;
  float a = uRough * uRough;
  const float many = 40.0;
  for (float i = 0.0; i < many; i++) {
    float u = (i + 0.5) / many, v = fract(i * 0.61803399) * 6.2831853;
    vec3 l;
    float lod, w;
    if (uMatt > 0.5) {
      float r = sqrt(u);
      l = vec3(r * cos(v), r * sin(v), sqrt(1.0 - u));
      w = 1.0;
      lod = log2(uSize) - 2.6;
    } else {
      float z = sqrt((1.0 - u) / (1.0 + (a * a - 1.0) * u));
      float r = sqrt(1.0 - z * z);
      vec3 h = vec3(r * cos(v), r * sin(v), z);
      l = 2.0 * z * h - vec3(0.0, 0.0, 1.0);
      w = l.z;
      float d = z * z * (a * a - 1.0) + 1.0;
      float pdf = a * a / (3.14159 * d * d) * 0.25;
      lod = max(0.0, 0.5 * log2(6.0 * uSize * uSize / (many * pdf * 12.566)) + 0.8);
    }
    if (w <= 0.0) continue;
    sum += min(decode(textureLod(uFrom, t * l.x + b * l.y + n * l.z, lod).rgb), vec3(12.0)) * w;
    all += w;
  }
  gl_FragColor = vec4(sum / max(all, 0.001), 1.0);
}`

export type Place = {
  s: number
  pos: T.Vector3
  under: boolean
  to: T.WebGLCubeRenderTarget | null
  /** The sky it was drawn under. */
  age: number
}

/** Draws the still world for one side of a cube. */
export type Shot = (cam: T.PerspectiveCamera, place: Place) => void

export class Surroundings {
  readonly places: Place[] = []
  /** Goes up when the sky changes, and all places are out of date. */
  age = 1
  private raw: T.WebGLCubeRenderTarget
  private eyes: T.PerspectiveCamera[]
  private quad: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  private scene = new T.Scene()
  private flat = new T.Camera()
  /** The place in work and its next step. */
  private job: { place: Place; step: number } | null = null
  private wanted = [0, 0, 0, 0]
  private lap: number

  constructor(
    track: GpTrack,
    readonly size: number,
    underwater: (s: number, y: number) => boolean,
    /** Places of its own instead, for an arena: ask for them by their number. */
    spots?: readonly T.Vector3[],
  ) {
    this.lap = spots ? spots.length : track.lapLength
    spots?.forEach((pos, s) =>
      this.places.push({ s, pos, under: false, to: null, age: 0 }),
    )
    const n = spots
      ? 0
      : Math.max(3, Math.min(MOST, Math.round(this.lap / EVERY)))
    for (let i = 0; i < n; i++) {
      const s = (i / n) * this.lap
      const p = at(track, s, 0)
      const pos = new T.Vector3(p.x, p.y + 1.9, p.z)
      const under = underwater(s, pos.y)
      if (!under && underwater(s, p.y)) pos.y = Math.max(pos.y, 1.2)
      this.places.push({ s, pos, under, to: null, age: 0 })
    }
    this.raw = new T.WebGLCubeRenderTarget(size, {
      type: T.HalfFloatType,
      colorSpace: T.SRGBColorSpace,
      minFilter: T.LinearMipmapLinearFilter,
      generateMipmaps: false,
    })
    // As in post.ts: this way things are drawn by the shaders of the race.
    Object.assign(this.raw, { isXRRenderTarget: true })
    const eyes = new T.CubeCamera(0.4, 420, this.raw)
    eyes.coordinateSystem = T.WebGLCoordinateSystem
    eyes.updateCoordinateSystem()
    this.eyes = [...eyes.children] as T.PerspectiveCamera[]
    for (const c of this.eyes) {
      c.removeFromParent()
      c.layers.set(STILL)
    }
    const mat = new T.ShaderMaterial({
      vertexShader: FULL,
      fragmentShader: BLUR,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uFrom: { value: null },
        uFace: { value: 0 },
        uRough: { value: 0 },
        uMatt: { value: 0 },
        uSize: { value: size },
      },
    })
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    this.scene.matrixWorldAutoUpdate = false
  }

  async ready(gl: T.WebGLRenderer) {
    gl.setRenderTarget(this.target())
    const wait = compiled(gl, this.scene, this.flat)
    gl.setRenderTarget(null)
    await wait
  }

  private spare: T.WebGLCubeRenderTarget | null = null
  private target() {
    if (this.spare) return this.spare
    const t = new T.WebGLCubeRenderTarget(this.size, {
      type: T.HalfFloatType,
      minFilter: T.LinearMipmapLinearFilter,
      generateMipmaps: false,
      depthBuffer: false,
    })
    const levels = Math.log2(this.size) + 1
    t.texture.mipmaps = Array.from({ length: levels }, () => ({})) as never
    return (this.spare = t)
  }

  /** Steps that one place takes: six sides, then the blur of each mip. */
  private get steps() {
    return 6 + Math.log2(this.size) + 1
  }

  private work(gl: T.WebGLRenderer, shot: Shot) {
    const { job } = this
    if (!job) return
    const { place, step } = job
    const old = gl.getRenderTarget()
    if (step < 6) {
      const { eyes, raw } = this
      const eye = eyes[step]
      eye.position.copy(place.pos)
      eye.updateMatrixWorld()
      raw.texture.generateMipmaps = step === 5
      gl.setRenderTarget(raw, step)
      gl.clear()
      const on = lit.uEnvOn.value
      // A mirror in a mirror shows the open sky.
      const past = lit.uPastOn.value
      lit.uEnvOn.value = lit.uPastOn.value = 0
      shot(eye, place)
      lit.uEnvOn.value = on
      lit.uPastOn.value = past
    } else {
      const to = this.target()
      const level = step - 6
      const u = this.quad.material.uniforms
      const n = Math.max(1, this.size >> level)
      u.uFrom.value = this.raw.texture
      u.uRough.value = Math.min(1, level / (SHARP - 1))
      u.uMatt.value = level >= SHARP ? 1 : 0
      to.viewport.set(0, 0, n, n)
      to.scissor.set(0, 0, n, n)
      for (let face = 0; face < 6; face++) {
        u.uFace.value = face
        gl.setRenderTarget(to, face, level)
        gl.render(this.scene, this.flat)
      }
    }
    gl.setRenderTarget(old)
    if (++job.step < this.steps) return
    this.job = null
    // The old cube of this place is the next one to draw on.
    const done = this.target()
    this.spare = place.to
    place.to = done
    place.age = this.age
  }

  /** The place that would do most good next, if any is out of date. */
  private next() {
    let best: Place | null = null
    let least = Infinity
    for (const p of this.places) {
      if (p.age === this.age) continue
      for (const s of this.wanted) {
        // What lies ahead comes first.
        const d = (((p.s - s + EVERY * 0.6) % this.lap) + this.lap) % this.lap
        if (d < least) [best, least] = [p, d]
      }
    }
    return best
  }

  /** Does a little of what is left to do. True if there was anything. */
  tick(gl: T.WebGLRenderer, shot: Shot) {
    if (!this.job) {
      const place = this.next()
      if (!place) return false
      this.job = { place, step: 0 }
    }
    this.work(gl, shot)
    return true
  }

  /** Has everything that this station needs at once. */
  now(gl: T.WebGLRenderer, shot: Shot, s: number) {
    const [a, b] = this.pair(s)
    for (const p of [a, b]) {
      if (p.age === this.age) continue
      if (this.job?.place !== p) this.job = { place: p, step: 0 }
      while (this.job) this.work(gl, shot)
    }
  }

  private pair(s: number): [Place, Place, number] {
    const n = this.places.length
    const u = ((((s % this.lap) + this.lap) % this.lap) / this.lap) * n
    const i = Math.floor(u) % n
    const k = u - Math.floor(u)
    return [this.places[i], this.places[(i + 1) % n], k]
  }

  /** Points the shaders at what stands round this station. */
  use(s: number, pane: number) {
    this.wanted[pane] = s
    const [a, b, k] = this.pair(s)
    const first = a.to ?? b.to
    const second = b.to ?? a.to
    lit.uEnvOn.value = first ? 1 : 0
    lit.uEnvA.value = first?.texture ?? null
    lit.uEnvB.value = second?.texture ?? null
    const mix = T.MathUtils.smoothstep(k, 0.3, 0.7)
    lit.uEnvMix.value = first === second ? 0 : mix
    if (mix >= 1 && second) {
      lit.uEnvA.value = second.texture
      lit.uEnvMix.value = 0
    }
  }

  dispose() {
    for (const p of this.places) p.to?.dispose()
    this.spare?.dispose()
    this.raw.dispose()
    this.quad.geometry.dispose()
    this.quad.material.dispose()
    lit.uEnvA.value = lit.uEnvB.value = null
    lit.uEnvOn.value = lit.uEnvMix.value = 0
  }
}
