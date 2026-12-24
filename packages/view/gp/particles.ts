import * as T from 'three'
import { leanPlace, leanWay } from './lean'
import { clock, ROUND_FOG } from './world'

export const MOTE = {
  puff: 0,
  spark: 1,
  bubble: 2,
  chip: 3,
  star: 4,
  rain: 5,
} as const

const VERTEX = `
attribute vec4 spot;
attribute vec4 tone;
attribute vec4 pull;
uniform float uTime;
varying vec2 vAt;
varying vec4 vTone;
varying float vKind;
#include <common>
#include <fog_pars_vertex>
void main() {
  // spot: centre and size. tone: colour and alpha. pull: velocity and kind.
  float kind = floor(pull.w + 0.5);
  vec3 at = spot.xyz;
  float alpha = tone.a;
  vec4 mvPosition;
  if (kind > 4.5) {
    // Rain is a box of streaks that travels with the camera.
    vec3 size = vec3(34.0, 18.0, 34.0);
    at += vec3(1.5, -23.0, 0.6) * uTime;
    at = mod(at - cameraPosition + size * 0.5, size) - size * 0.5 + cameraPosition;
  }
  vec3 eye = (viewMatrix * vec4(at, 1.0)).xyz;
  vec2 q = position.xy;
  if (kind > 0.5 && kind < 1.5 || kind > 4.5) {
    // A streak lies along its path on the screen.
    vec3 v = (viewMatrix * vec4(kind > 4.5 ? vec3(1.5, -23.0, 0.6) : pull.xyz, 0.0)).xyz;
    vec2 d = v.xy + vec2(0.0001, 0.0);
    float len = length(d);
    d /= len;
    float stretch = kind > 4.5 ? 0.42 : spot.w * (1.0 + min(5.0, len * 0.34));
    float thin = kind > 4.5 ? 0.02 : spot.w * 0.5;
    eye.xy += d * q.y * stretch + vec2(-d.y, d.x) * q.x * thin;
  } else if (kind > 2.5 && kind < 3.5) {
    float a = uTime * 7.0 + spot.x * 9.0 + spot.z;
    q.x *= cos(a * 1.3);
    eye.xy += vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)) * spot.w;
  } else eye.xy += q * spot.w;
  mvPosition = vec4(eye, 1.0);
  // Never let a cloud fill the lens.
  float d = length(eye);
  alpha *= kind > 4.5 ? smoothstep(0.8, 3.0, d) : smoothstep(1.2, 3.6, d);
  vAt = position.xy;
  vTone = vec4(tone.rgb, alpha);
  vKind = kind;
  gl_Position = projectionMatrix * mvPosition;
  if (alpha < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  ${ROUND_FOG}
}`

const FRAGMENT = `
uniform float uNight;
varying vec2 vAt;
varying vec4 vTone;
varying float vKind;
#include <common>
#include <fog_pars_fragment>
void main() {
  float d = length(vAt);
  vec3 col = vTone.rgb;
  float a = vTone.a;
  if (vKind < 0.5) {
    a *= 1.0 - smoothstep(0.45, 1.0, d);
    col *= 0.88 + 0.2 * smoothstep(-0.6, 0.7, vAt.y);
  } else if (vKind < 1.5) {
    a *= (1.0 - abs(vAt.x)) * (1.0 - smoothstep(0.5, 1.0, abs(vAt.y)));
    col = mix(col, vec3(1.0), 1.0 - smoothstep(0.0, 0.5, abs(vAt.x)));
  } else if (vKind < 2.5) {
    float ring = smoothstep(0.55, 0.85, d) * (1.0 - smoothstep(0.9, 1.0, d));
    float glint = 1.0 - smoothstep(0.1, 0.24, length(vAt - vec2(-0.35, 0.4)));
    a *= max(max(ring * 0.9, glint), (1.0 - step(1.0, d)) * 0.16);
  } else if (vKind < 3.5) a *= step(max(abs(vAt.x), abs(vAt.y)), 0.9);
  else if (vKind < 4.5) {
    float s = max(0.0, 1.0 - abs(vAt.x) * 5.0 - abs(vAt.y)) + max(0.0, 1.0 - abs(vAt.y) * 5.0 - abs(vAt.x));
    a *= min(1.0, s * 2.0);
    col = mix(col, vec3(1.0), min(1.0, s));
  } else a *= (1.0 - vAt.y * vAt.y) * (1.0 - abs(vAt.x));
  if (a < 0.012) discard;
  // Dust and rain are dark at night. Sparks are not.
  if (vKind < 0.5 || vKind > 1.5 && vKind < 3.5 || vKind > 4.5) col *= 1.0 - 0.6 * uNight;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`

type Mote = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  size: number
  grow: number
  life: number
  span: number
  fall: number
  drag: number
  kind: number
  r: number
  g: number
  b: number
  a: number
}

export type MoteSpec = {
  kind: number
  color: string
  size: number
  life: number
  grow?: number
  /** Downward acceleration. Negative floats up. */
  fall?: number
  drag?: number
  alpha?: number
}

/** All loose bits in the air or the water, in one draw call. */
export class Particles {
  readonly mesh: T.Mesh
  private geo = new T.InstancedBufferGeometry()
  private spot: T.InstancedBufferAttribute
  private tone: T.InstancedBufferAttribute
  private pull: T.InstancedBufferAttribute
  private live: Mote[] = []
  private spare: Mote[] = []
  private color = new T.Color()

  constructor(
    readonly max: number,
    readonly drops: number,
  ) {
    this.geo.setAttribute(
      'position',
      new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
    )
    this.geo.setIndex([0, 1, 2, 0, 2, 3])
    const n = max + drops
    const make = () => {
      const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)
      a.setUsage(T.DynamicDrawUsage)
      return a
    }
    this.spot = make()
    this.tone = make()
    this.pull = make()
    this.geo.setAttribute('spot', this.spot)
    this.geo.setAttribute('tone', this.tone)
    this.geo.setAttribute('pull', this.pull)
    const mat = new T.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      fog: true,
      uniforms: {
        ...T.UniformsUtils.clone(T.UniformsLib.fog),
        uTime: clock.uTime,
        uNight: clock.uNight,
      },
    })
    this.mesh = new T.Mesh(this.geo, mat)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
    this.mesh.renderOrder = 3
    for (let i = 0; i < max; i++)
      this.spare.push({
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 0,
        grow: 0,
        life: 0,
        span: 1,
        fall: 0,
        drag: 0,
        kind: 0,
        r: 1,
        g: 1,
        b: 1,
        a: 1,
      })
  }

  add(
    q: MoteSpec,
    x: number,
    y: number,
    z: number,
    vx = 0,
    vy = 0,
    vz = 0,
    scale = 1,
  ) {
    const m = this.spare.pop()
    if (!m) return
    const c = this.color.set(q.color)
    const at = leanPlace(x, y, z)
    m.x = at.x
    m.y = at.y
    m.z = at.z
    const way = leanWay(vx, vy, vz)
    m.vx = way.x
    m.vy = way.y
    m.vz = way.z
    m.size = q.size * scale
    m.grow = q.grow ?? 0
    m.life = m.span = q.life * (0.75 + Math.random() * 0.5)
    m.fall = q.fall ?? 0
    m.drag = q.drag ?? 1.5
    m.kind = q.kind
    m.r = c.r
    m.g = c.g
    m.b = c.b
    m.a = q.alpha ?? 1
    this.live.push(m)
  }

  /** A burst of `n` in every direction. */
  burst(
    q: MoteSpec,
    n: number,
    x: number,
    y: number,
    z: number,
    speed: number,
    up: number,
    vx = 0,
    vz = 0,
  ) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const r = speed * (0.45 + Math.random() * 0.7)
      this.add(
        q,
        x + Math.cos(a) * 0.3,
        y,
        z + Math.sin(a) * 0.3,
        vx + Math.cos(a) * r,
        up * (0.4 + Math.random() * 0.9),
        vz + Math.sin(a) * r,
      )
    }
  }

  clear() {
    while (this.live.length) this.spare.push(this.live.pop()!)
  }

  update(dt: number, rain: number) {
    let n = 0
    for (let i = this.live.length - 1; i >= 0; i--) {
      const m = this.live[i]
      m.life -= dt
      if (m.life <= 0) {
        this.live[i] = this.live[this.live.length - 1]
        this.live.pop()
        this.spare.push(m)
        continue
      }
      const slow = Math.max(0, 1 - m.drag * dt)
      m.vx *= slow
      m.vz *= slow
      m.vy = m.vy * slow - m.fall * dt
      m.x += m.vx * dt
      m.y += m.vy * dt
      m.z += m.vz * dt
      m.size += m.grow * dt
      const u = m.life / m.span
      this.spot.setXYZW(n, m.x, m.y, m.z, m.size)
      this.tone.setXYZW(
        n,
        m.r,
        m.g,
        m.b,
        m.a * Math.min(1, u * 2.2, (1 - u) * 12 + 0.25),
      )
      this.pull.setXYZW(n, m.vx, m.vy, m.vz, m.kind)
      n++
    }
    const drops = Math.round(this.drops * rain)
    for (let i = 0; i < drops; i++) {
      const a = i * 12.9898
      this.spot.setXYZW(
        n,
        ((Math.sin(a) * 43758.5) % 1) * 34,
        ((Math.sin(a * 1.7) * 24634.6) % 1) * 18,
        ((Math.sin(a * 2.3) * 56445.2) % 1) * 34,
        1,
      )
      this.tone.setXYZW(n, 0.86, 0.94, 1, 0.5)
      this.pull.setXYZW(n, 0, 0, 0, MOTE.rain)
      n++
    }
    this.geo.instanceCount = n
    this.mesh.visible = n > 0
    for (const a of [this.spot, this.tone, this.pull]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, n * 4)
      a.needsUpdate = true
    }
  }
}
