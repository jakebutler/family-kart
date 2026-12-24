import * as T from 'three'
import { LEAN, leanPlace, leanTurn } from './lean'
import { clock, ROUND_FOG, tagged, UNTAG } from './world'

export const SHELL = {
  bubble: 0,
  funnel: 1,
  column: 2,
  jet: 3,
  ring: 4,
  beam: 5,
} as const

const VERTEX = `
attribute vec4 spot;
attribute vec4 size;
attribute vec4 tone;
attribute vec4 lean;
uniform float uTime;
uniform vec4 uHide;
varying vec2 vUv;
varying vec4 vTone;
varying float vKind;
varying float vEdge;
#include <common>
#include <fog_pars_vertex>
${LEAN}
void main() {
  // spot: centre and yaw. size: x, y, z and kind. tone: colour and strength.${UNTAG('size.w')}
  float a = position.x * 6.2831853;
  float v = position.y;
  vec3 p;
  if (kind < 0.5) {
    float b = v * 3.1415927;
    p = vec3(sin(b) * cos(a), cos(b), sin(b) * sin(a));
    p *= 1.0 + 0.03 * sin(uTime * 5.0 + a * 2.0 + b * 3.0);
  } else if (kind < 1.5) {
    float r = 0.12 + 0.88 * v * v;
    a += (1.0 - v) * 2.6 + uTime * 2.2;
    p = vec3(cos(a) * r, v, sin(a) * r);
  } else if (kind < 2.5) {
    float r = 0.72 + 0.28 * v + 0.07 * sin(v * 9.0 - uTime * 7.0);
    p = vec3(cos(a) * r, v, sin(a) * r);
  } else if (kind < 3.5) {
    float r = (1.0 - v) * (0.75 + 0.9 * v) * (0.9 + 0.1 * sin(uTime * 40.0 + v * 9.0));
    p = vec3(cos(a) * r, sin(a) * r, v * (0.88 + 0.12 * sin(uTime * 31.0 + spot.x)));
  } else if (kind < 4.5) {
    float r = 0.8 + 0.2 * v;
    p = vec3(cos(a) * r, sin(v * 3.1415927), sin(a) * r);
  } else p = vec3(cos(a) * (0.4 + 0.6 * v), v, sin(a) * (0.4 + 0.6 * v));
  vUv = vec2(position.x, v);
  vTone = tone;
  // Tall columns thin out before the lens passes through them.
  if (kind > 0.5 && kind < 2.5)
    vTone.a *= 0.12 + 0.88 * smoothstep(size.x, size.x + 6.5, distance(cameraPosition.xz, spot.xz));
  vKind = kind;
  p *= size.xyz;
  float s = sin(spot.w), c = cos(spot.w);
  p = leant(lean, vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c)) + spot.xyz;
  vec4 mvPosition = viewMatrix * vec4(p, 1.0);
  gl_Position = gone ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mvPosition;
  vEdge = 0.0;
  if (kind < 0.5) {
    vec3 n = normalize((viewMatrix * vec4(p - spot.xyz, 0.0)).xyz);
    vEdge = 1.0 - abs(dot(n, normalize(-mvPosition.xyz)));
  }
  ${ROUND_FOG}
}`

const FRAGMENT = `
uniform float uTime;
uniform sampler2D uNoise;
varying vec2 vUv;
varying vec4 vTone;
varying float vKind;
varying float vEdge;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec3 col = vTone.rgb;
  float a = 0.0;
  float u = vUv.x, v = vUv.y;
  if (vKind < 0.5) {
    a = (0.1 + 0.75 * vEdge * vEdge) * vTone.a;
    col = mix(col, vec3(1.0), smoothstep(0.75, 1.0, vEdge));
  } else if (vKind < 1.5) {
    float n = texture2D(uNoise, vec2(u * 2.0, v * 0.35 - uTime * 0.12)).g;
    float line = smoothstep(0.48, 0.62, n);
    col = mix(col, vec3(1.0), line);
    a = (0.18 + 0.6 * line) * smoothstep(0.0, 0.12, v) * (1.0 - smoothstep(0.86, 1.0, v)) * vTone.a;
  } else if (vKind < 2.5) {
    float n = texture2D(uNoise, vec2(u * 2.0, v * 0.6 - uTime * 0.7)).g;
    float line = smoothstep(0.46, 0.64, n);
    col = mix(col, vec3(1.0), line * 0.8);
    a = (0.1 + 0.55 * line) * (1.0 - smoothstep(0.7, 1.0, v)) * vTone.a;
  } else if (vKind < 3.5) {
    col = mix(vec3(1.0, 0.98, 0.8), col, smoothstep(0.0, 0.55, v));
    a = (1.0 - v * 0.8) * vTone.a;
  } else if (vKind < 4.5) {
    a = sin(v * 3.1415927) * vTone.a;
    col = mix(col, vec3(1.0), 0.4 * v);
  } else a = (1.0 - v) * 0.6 * vTone.a;
  if (a < 0.012) discard;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`

const AROUND = 14
const ALONG = 5

/** See-through shapes with moving light, all in one draw. */
export class Shells {
  readonly mesh: T.Mesh
  /** The seat that the next shapes belong to, or -1. */
  owner = -1
  private geo = new T.InstancedBufferGeometry()
  private spot: T.InstancedBufferAttribute
  private size: T.InstancedBufferAttribute
  private tone: T.InstancedBufferAttribute
  private lean: T.InstancedBufferAttribute
  private n = 0
  private color = new T.Color()

  constructor(readonly max: number) {
    const pos: number[] = []
    const idx: number[] = []
    for (let j = 0; j <= ALONG; j++)
      for (let i = 0; i <= AROUND; i++) pos.push(i / AROUND, j / ALONG, 0)
    for (let j = 0; j < ALONG; j++)
      for (let i = 0; i < AROUND; i++) {
        const a = j * (AROUND + 1) + i
        const b = a + AROUND + 1
        idx.push(a, a + 1, b + 1, a, b + 1, b)
      }
    this.geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    this.geo.setIndex(idx)
    const make = () => {
      const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4)
      a.setUsage(T.DynamicDrawUsage)
      return a
    }
    this.spot = make()
    this.size = make()
    this.tone = make()
    this.lean = make()
    this.geo.setAttribute('spot', this.spot)
    this.geo.setAttribute('size', this.size)
    this.geo.setAttribute('tone', this.tone)
    this.geo.setAttribute('lean', this.lean)
    const mat = new T.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      fog: true,
      uniforms: {
        ...T.UniformsUtils.clone(T.UniformsLib.fog),
        uTime: clock.uTime,
        uNoise: clock.uNoise,
        uHide: clock.uHide,
      },
    })
    this.mesh = new T.Mesh(this.geo, mat)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
    this.mesh.renderOrder = 2
  }

  begin() {
    this.n = 0
    this.owner = -1
  }

  add(
    kind: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    sx: number,
    sy: number,
    sz: number,
    color: string,
    alpha = 1,
  ) {
    if (this.n >= this.max || alpha <= 0) return
    const c = this.color.set(color)
    const at = leanPlace(x, y, z)
    this.spot.setXYZW(this.n, at.x, at.y, at.z, yaw)
    const q = leanTurn()
    this.lean.setXYZW(this.n, q.x, q.y, q.z, q.w)
    this.size.setXYZW(this.n, sx, sy, sz, tagged(kind, this.owner))
    this.tone.setXYZW(this.n, c.r, c.g, c.b, alpha)
    this.n++
  }

  end() {
    this.geo.instanceCount = this.n
    this.mesh.visible = this.n > 0
    for (const a of [this.spot, this.size, this.tone, this.lean]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, this.n * 4)
      a.needsUpdate = true
    }
  }
}
