import * as T from 'three'
import type { GpKart, GpTrack } from '../../gp/types'
import { lit, litDefines, LIT_PARS } from './light'
import { rush, type Run, type Steps } from './steps'
import { hash, ink, KIND, kindOf } from './mesh'
import { clock, type Turf } from './world'

/** Metres to where the last blades have shrunk away. */
const REACH = 46
const CELL = 10
/** Tufts for each square metre beside the road. */
const THICK = 6
const MOST = 190000
/** Keys of cells stay below this; the rooms that see one come above. */
const WARD = 2 ** 26

/** What part of the tufts still stands at this distance. */
const SHARE = (far: string) =>
  `clamp(1.18 - 1.18 * ${far} / ${REACH.toFixed(1)}, 0.0, 1.0)`

const VERTEX = `
attribute vec4 spot;
attribute vec4 hue;
uniform float uTime, uTall, uFull;
uniform vec3 uHemi, uTip;
uniform vec4 uPress[4];
uniform sampler2D uNoise;
uniform vec3 uSky;
varying vec4 vHue;
#include <common>
${LIT_PARS}
void main() {
  // position: across, up the blade 0..1, and which blade. spot.w: a seed.
  float seed = spot.w;
  float dice = fract(seed * 91.7 + spot.x * 7.31 + spot.z * 3.17);
  float far = distance(spot.xyz, cameraPosition);
  float blade = position.z;
  float turn = dice * 40.0 + blade * 2.4;
  float bloom = step(0.5, hue.a);
  float size = (0.62 + 0.75 * fract(dice * 17.3 + blade * 0.37)) * uTall;
  // Farther off there are fewer. Each has a rank, and shrinks when its turn comes.
  size *= smoothstep(0.0, 0.12, ${SHARE('far')} * uFull - seed);
  vec2 out_ = vec2(cos(turn), sin(turn));
  float up = position.y;
  // Far blades are wider, or they would twinkle.
  float wide = (0.042 + 0.003 * far) * (1.0 + bloom * step(0.9, up) * 2.4);
  vec3 p = spot.xyz;
  vec2 lean = out_ * (0.16 + 0.2 * fract(blade * 0.61 + dice * 5.0));
  float gust = sin(uTime * 1.5 + spot.x * 0.21 + spot.z * 0.16) + 0.5 * sin(uTime * 3.1 + dice * 30.0);
  lean += vec2(0.09, 0.05) * gust;
  // Karts part the grass.
  for (int i = 0; i < 4; i++) {
    vec2 d = spot.xz - uPress[i].xz;
    float near = 1.0 - smoothstep(0.9, 2.4, length(d));
    lean += normalize(d + 0.001) * near * 0.9 * uPress[i].w;
    size *= 1.0 - near * 0.65 * uPress[i].w;
  }
  p.xz += out_ * 0.16 * fract(blade * 0.37 + dice) + lean * up * up * size;
  p.xz += vec2(-out_.y, out_.x) * position.x * wide;
  p.y += up * size * (bloom > 0.5 ? 1.25 : 1.0) - 0.03;
  vec3 n = vec3(0.0, 1.0, 0.0);
  float sun = 1.0;
  float open = 1.0;
#ifdef FINE
  vec3 q = (uSunMat * vec4(spot.xyz + vec3(0.0, 0.25, 0.0), 1.0)).xyz;
  if (inside(q)) sun = texture(uSunMap, q);
  if (uNear > 0.0) {
    q = (uNearMat * vec4(spot.xyz + vec3(0.0, 0.2, 0.0), 1.0)).xyz;
    if (inside(q)) sun *= texture(uNearMap, q);
  }
  sun = mix(1.0, sun, uCast) * (1.0 - 0.42 * smoothstep(0.5, 0.72,
    textureLod(uNoise, spot.xz * 0.0021 + vec2(uTime * 0.0016, uTime * 0.0007), 2.0).g) * uCast);
  if (uOpenOn > 0.5) {
    vec2 h = textureLod(uOpen, (spot.xz - uOpenBox.xy) * uOpenBox.zw, 0.0).rg - spot.y;
    float near = max(0.0, h.x - 0.12);
    open = 1.0 - 0.42 * near / (near + 1.1);
  }
#endif
  vec3 falls = uHemi * open * mix(vec3(0.88, 0.95, 1.08), vec3(1.05, 1.02, 0.97), sun);
  vec3 light = falls + uSunHue * sun * (0.25 + 0.75 * max(0.0, uSunDir.y));
  vec3 back = normalize(p - cameraPosition);
  float behind = pow(max(0.0, dot(back, uSunDir)), 3.0);
  // The same drifts of dry and lush as the ground below.
  float broad = textureLod(uNoise, spot.xz * 0.0085, 0.0).g;
  float drift = textureLod(uNoise, spot.xz * 0.037 + 0.3, 0.0).g;
  vec3 dry = mix(vec3(0.82, 0.98, 0.9), vec3(1.42, 1.17, 0.78), smoothstep(0.35, 0.8, broad * 0.6 + drift * 0.5));
  vec3 base = (bloom > 0.5 ? vec3(0.03, 0.2, 0.03) : hue.rgb * dry) * 0.86;
  vec3 tip = bloom > 0.5 && up > 0.5 ? hue.rgb * 1.3
    : mix(base * (1.35 + 0.5 * fract(dice * 9.7)), uTip, bloom > 0.5 ? 0.1 : 0.16 + 0.16 * fract(dice * 23.0));
  if (uFrost > 0.0) {
    float patchy = textureLod(uNoise, spot.xz * 0.023 + 0.2, 0.0).g * 0.6 + dice * 0.35;
    float white = frostOn(1.0, patchy);
    base = mix(base, RIME * 0.6, white * 0.6);
    tip = mix(tip, RIME * 1.1, white * (bloom > 0.5 ? 0.45 : 1.0));
  }
  vec3 all = mix(base, tip, up) * RECIPROCAL_PI * light;
  all += tip * up * uSunHue * sun * behind * 0.3;
#ifdef LAMPS
  if (uNight > 0.01) {
    vec2 at = (spot.xz - uLampBox.xy) * uLampBox.zw;
    all += mix(base, tip, up) * textureLod(uLampHue, at, 0.0).rgb * uNight * 0.7;
  }
#endif
  // Contact shade dims only what comes from the sky.
  vHue = vec4(airOver(all, p), shareOf(falls, light));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  if (size < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`

const FRAGMENT = `
varying vec4 vHue;
void main() {
  gl_FragColor = vHue;
  #include <colorspace_fragment>
}`

type Cell = {
  from: number
  to: number
  x: number
  y: number
  z: number
  /** The bits of the rooms that see it. */
  rooms: number
}

/** Blades in a tuft, each one a thin triangle with a bend. */
function tuft(blades: number) {
  const at: number[] = []
  const idx: number[] = []
  for (let b = 0; b < blades; b++) {
    const k = at.length / 3
    at.push(-1, 0, b, 1, 0, b, -0.7, 0.55, b, 0.7, 0.55, b, 0, 1, b)
    idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4)
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setIndex(idx)
  return g
}

/**
 * Grass and flowers on the meadows beside the road. Every tuft is planted once,
 * on scenery of kind `leaf` that lies flat. Each pane then draws those near it.
 */
export class Grass {
  mesh!: T.Mesh
  planted = 0
  private geo: T.InstancedBufferGeometry[] = []
  private spots!: Float32Array
  private hues!: Uint8Array
  private cells: Cell[] = []
  private mat!: T.ShaderMaterial
  private sphere = new T.Sphere(new T.Vector3(), CELL * 1.1)
  private press = [0, 1, 2, 3].map(() => new T.Vector4())

  constructor(
    solid: T.BufferGeometry,
    track: GpTrack,
    turf: Turf,
    /** Most tufts in one pane. */
    readonly most: number,
    run: Run = rush,
    /** See `Scenery.wards`. */
    wards: readonly [number, number][] = [],
  ) {
    run(this.raise(solid, track, turf, wards))
  }

  private *raise(
    solid: T.BufferGeometry,
    track: GpTrack,
    turf: Turf,
    wards: readonly [number, number][],
  ): Steps<void> {
    const pos = solid.getAttribute('position').array
    const col = solid.getAttribute('color').array
    const fx = solid.getAttribute('fx').array
    const list = solid.index!.array
    const end = Math.min(list.length, solid.drawRange.count)
    // How far each 4 m square is from the road.
    const beside = new Map<number, number>()
    const key = (x: number, z: number) =>
      (Math.floor(x / 4) + 4096) * 8192 + Math.floor(z / 4) + 4096
    const { samples } = track
    for (let i = 0; i < samples.length; i += 2) {
      const p = samples[i]
      for (let a = -7; a <= 7; a++)
        for (let b = -7; b <= 7; b++) {
          const d = Math.hypot(a, b) * 4
          if (d > 28) continue
          const k = key(p.x + a * 4, p.z + b * 4)
          const old = beside.get(k)
          if (old === undefined || d < old) beside.set(k, d)
        }
    }
    const homes = new Map<number, number[]>()
    const spots: number[] = []
    const hues: number[] = []
    const flowers = turf.flowers.map(ink)
    const A = new T.Vector3()
    const B = new T.Vector3()
    const C = new T.Vector3()
    const N = new T.Vector3()
    let seed = 1
    let ward = 0
    yield 'verge'
    for (let i = 0; i < end; i += 3) {
      if (i % 60_000 === 0) yield 'grass'
      while (ward < wards.length - 1 && i >= wards[ward][0]) ward++
      const v = list[i]
      if (fx[v * 4] > 0 || kindOf(fx[v * 4 + 2]) !== KIND.leaf) continue
      A.fromArray(pos, v * 3)
      B.fromArray(pos, list[i + 1] * 3).sub(A)
      C.fromArray(pos, list[i + 2] * 3).sub(A)
      N.crossVectors(B, C)
      const area = N.length() / 2
      if (area < 0.2 || N.y < area * 2 * 0.72) continue
      const near = beside.get(key(A.x + (B.x + C.x) / 3, A.z + (B.z + C.z) / 3))
      // A large triangle may start close and end far away.
      if (near === undefined && area < 60) continue
      const many = area * THICK * turf.density
      const count = Math.floor(many + hash(seed++))
      for (let k = 0; k < count && spots.length < MOST * 4; k++) {
        const s = seed++
        let u = hash(s * 1.7)
        let w = hash(s * 2.9 + 4)
        if (u + w > 1) [u, w] = [1 - u, 1 - w]
        const x = A.x + B.x * u + C.x * w
        const y = A.y + B.y * u + C.y * w
        const z = A.z + B.z * u + C.z * w
        const d = beside.get(key(x, z)) ?? 99
        if (hash(s * 5.3) > 1.15 - d / 26 || turf.bare?.(x, z)) continue
        const cell =
          key((x / CELL) * 4, (z / CELL) * 4) +
          (wards.length ? wards[ward][1] : 0) * WARD
        let home = homes.get(cell)
        if (!home) homes.set(cell, (home = []))
        home.push(spots.length / 4)
        spots.push(x, y, z, hash(s * 7.7))
        // Flowers keep company: they come in drifts.
        const patch = Math.sin(x * 0.13) + Math.sin(z * 0.17 + x * 0.05)
        const flower =
          flowers.length > 0 &&
          hash(s * 3.1) < 0.02 + 0.13 * Math.max(0, patch - 0.9)
        if (flower) {
          const f =
            flowers[
              Math.floor(Math.abs(patch * 7 + hash(s) * 0.8)) % flowers.length
            ]
          hues.push(f.r * 255, f.g * 255, f.b * 255, 255)
        } else {
          for (let c = 0; c < 3; c++)
            hues.push(
              Math.min(
                255,
                (col[v * 3 + c] * (1 - u - w) +
                  col[list[i + 1] * 3 + c] * u +
                  col[list[i + 2] * 3 + c] * w) *
                  255,
              ),
            )
          hues.push(0)
        }
      }
    }
    yield 'grass'
    this.planted = spots.length / 4
    this.spots = new Float32Array(spots.length)
    this.hues = new Uint8Array(hues.length)
    let n = 0
    for (const [cell, home] of homes) {
      const from = n
      // Shuffled, so that the first few are spread over the whole cell.
      for (let i = home.length - 1; i > 0; i--) {
        const j = Math.floor(hash(i * 3.3 + n) * (i + 1))
        ;[home[i], home[j]] = [home[j], home[i]]
      }
      let [x, y, z] = [0, 0, 0]
      for (const o of home) {
        for (let c = 0; c < 4; c++) {
          this.spots[n * 4 + c] = spots[o * 4 + c]
          this.hues[n * 4 + c] = hues[o * 4 + c]
        }
        this.spots[n * 4 + 3] = (n - from) / home.length
        x += spots[o * 4]
        y += spots[o * 4 + 1]
        z += spots[o * 4 + 2]
        n++
      }
      const k = home.length
      const rooms = Math.floor(cell / WARD)
      this.cells.push({ from, to: n, x: x / k, y: y / k, z: z / k, rooms })
    }
    this.mat = new T.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      side: T.DoubleSide,
      defines: litDefines(),
      uniforms: {
        ...lit,
        uTime: clock.uTime,
        uNoise: clock.uNoise,
        uSky: clock.uSky,
        uHemi: { value: new T.Color() },
        uTip: { value: new T.Color(turf.tip) },
        uTall: { value: 0.34 * turf.height },
        uFull: { value: 1 },
        uPress: { value: this.press },
      },
    })
    this.mesh = new T.Mesh(this.pane(0), this.mat)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
    this.mesh.visible = this.planted > 0
  }

  private pane(i: number) {
    if (this.geo[i]) return this.geo[i]
    const g = tuft(4)
    const spot = new T.InstancedBufferAttribute(
      new Float32Array(this.most * 4),
      4,
    )
    const hue = new T.InstancedBufferAttribute(
      new Uint8Array(this.most * 4),
      4,
      true,
    )
    spot.setUsage(T.DynamicDrawUsage)
    hue.setUsage(T.DynamicDrawUsage)
    g.setAttribute('spot', spot)
    g.setAttribute('hue', hue)
    return (this.geo[i] = g)
  }

  /** Light from above, and karts that press the blades down. */
  update(sky: T.Color, power: number, karts: readonly GpKart[]) {
    this.mat.uniforms.uHemi.value.copy(sky).multiplyScalar(power)
    this.press.forEach((p, i) => {
      const k = karts[i]
      if (k) p.set(k.x, k.y, k.z, 1)
      else p.w = 0
    })
  }

  /** `share` thins the grass out where panes are small. */
  view(
    cam: T.PerspectiveCamera,
    frustum: T.Frustum,
    pane: number,
    share = 1,
    room = 0,
  ) {
    if (!this.planted) return 0
    const geo = this.pane(pane)
    const spot = geo.getAttribute('spot') as T.InstancedBufferAttribute
    const hue = geo.getAttribute('hue') as T.InstancedBufferAttribute
    const { x, y, z } = cam.position
    const near: [number, Cell][] = []
    for (const c of this.cells) {
      if (room && !(c.rooms & room)) continue
      const d = Math.hypot(c.x - x, c.y - y, c.z - z)
      if (d > REACH + CELL * 0.6) continue
      this.sphere.center.set(c.x, c.y, c.z)
      if (frustum.intersectsSphere(this.sphere)) near.push([d, c])
    }
    near.sort((p, q) => p[0] - q[0])
    let n = 0
    this.mat.uniforms.uFull.value = share
    for (const [d, c] of near) {
      const all = c.to - c.from
      const left = 1.18 - (1.18 * Math.max(0, d - CELL)) / REACH
      const k = Math.min(
        Math.ceil(all * Math.min(1, left) * share),
        this.most - n,
      )
      if (n >= this.most) break
      if (k <= 0) continue
      spot.array.set(this.spots.subarray(c.from * 4, (c.from + k) * 4), n * 4)
      hue.array.set(this.hues.subarray(c.from * 4, (c.from + k) * 4), n * 4)
      n += k
    }
    geo.instanceCount = n
    for (const a of [spot, hue]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, n * 4)
      a.needsUpdate = true
    }
    this.mesh.geometry = geo
    this.mesh.visible = n > 0
    return n
  }

  dispose() {
    for (const g of this.geo) g.dispose()
    this.mat.dispose()
  }
}
