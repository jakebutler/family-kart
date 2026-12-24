import * as T from 'three'
import { LEAN, leanPlace, leanTurn } from './lean'
import { lit, litDefines, LIT_PARS, look } from './light'
import { glowing } from './particles'
import { clock, tagged, UNTAG } from './world'

export const SHELL = {
  bubble: 0,
  funnel: 1,
  column: 2,
  /** The flame of an exhaust. */
  jet: 3,
  ring: 4,
  beam: 5,
  /** A window to somewhere else, `sx` by `sy`, that a kart drives through. */
  portal: 6,
  /** Exhaust of a rocket: long and thin, with knots of light in it. */
  plume: 7,
  /** Air that burns in front of whatever falls from the sky. */
  plasma: 8,
} as const

const VERTEX = `
attribute vec4 spot;
attribute vec4 size;
attribute vec4 tone;
attribute vec4 lean;
uniform float uTime;
uniform vec3 uSky;
uniform vec4 uHide;
uniform float uMine;
uniform sampler2D uNoise;
varying vec2 vUv;
centroid varying vec4 vTone;
varying float vKind;
centroid varying float vEdge;
varying float vOther;
varying vec3 vRay;
centroid varying vec3 vNormal_;
varying vec3 vHaze;
varying vec3 vClear;
#include <common>
${LIT_PARS}
${LEAN}
void main() {
  // spot: centre and yaw. size: x, y, z and kind. tone: colour and strength.${UNTAG('size.w')}
  float a = position.x * 6.2831853;
  float v = position.y;
  vec3 p;
  // Points out of the shape, for how much of its skin the eye looks along.
  vec3 n = vec3(cos(a), 0.0, sin(a));
  if (kind < 0.5) {
    float b = v * 3.1415927;
    p = vec3(sin(b) * cos(a), cos(b), sin(b) * sin(a));
    n = p;
    p *= 1.0 + 0.03 * sin(uTime * 5.0 + a * 2.0 + b * 3.0);
  } else if (kind < 1.5) {
    float r = 0.12 + 0.88 * v * v;
    a += (1.0 - v) * 2.6 + uTime * 2.2;
    p = vec3(cos(a) * r, v, sin(a) * r);
  } else if (kind < 2.5) {
    // Thick at its foot, slim above, and wide again where it breaks.
    float r = mix(1.0, 0.55, smoothstep(0.0, 0.4, v)) + 0.8 * pow(max(0.0, v - 0.45) * 1.8, 2.0)
      + (0.03 + 0.08 * v) * sin(a * 3.0 + v * 9.0 - uTime * 7.0);
    p = vec3(cos(a) * r, v, sin(a) * r);
  } else if (kind < 3.5) {
    float r = pow(1.0 - v, 0.6) * (0.72 + 1.5 * v) * (0.94 + 0.06 * sin(uTime * 47.0 + v * 9.0));
    p = vec3(cos(a) * r, sin(a) * r, v * (0.9 + 0.1 * sin(uTime * 31.0 + spot.x)));
    n = vec3(cos(a), sin(a), 0.3);
  } else if (kind < 4.5) {
    float r = 0.8 + 0.2 * v;
    p = vec3(cos(a) * r, sin(v * 3.1415927), sin(a) * r);
  } else if (kind < 5.5) p = vec3(cos(a) * (0.4 + 0.6 * v), v, sin(a) * (0.4 + 0.6 * v));
  else if (kind < 6.5) {
    // The rim stands out a little, and the middle is drawn in.
    p = vec3(cos(a) * v, sin(a) * v, 0.0);
    p.z = 0.12 * sin(v * 3.1415927 * 1.5) + 0.02 * sin(a * 3.0 + uTime * 3.0) * v;
    n = vec3(0.0, 0.0, 1.0);
  } else if (kind < 7.5) {
    float r = mix(0.5, 1.0, smoothstep(0.0, 0.22, v)) * (1.0 + 0.5 * v) * pow(1.0 - v, 0.35);
    p = vec3(cos(a) * r, sin(a) * r, v);
    n = vec3(cos(a), sin(a), 0.1);
  } else {
    // A cap that sweeps back into a tail.
    float r = sqrt(min(1.0, v * 2.6)) * (1.0 - 0.45 * smoothstep(0.35, 1.0, v));
    p = vec3(cos(a) * r, sin(a) * r, v * v * 1.0 + v * 0.16 - 0.1);
    n = normalize(vec3(cos(a) * v, sin(a) * v, -0.5 + v));
  }
  vUv = vec2(position.x, v);
  vTone = tone;
  // Tall columns thin out before the lens passes through them.
  if (kind > 0.5 && kind < 2.5)
    vTone.a *= 0.12 + 0.88 * smoothstep(size.x, size.x + 6.5, distance(cameraPosition.xz, spot.xz));
  vKind = kind;
  p *= size.xyz;
  float s = sin(spot.w), c = cos(spot.w);
  p = leant(lean, vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c)) + spot.xyz;
  n = leant(lean, vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c));
  vec4 mvPosition = viewMatrix * vec4(p, 1.0);
  gl_Position = gone ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mvPosition;
  vRay = p - cameraPosition;
  // What a kart behind sets off must not fill the lens.
  vOther = who > 0.5 && who != uMine ? 1.0 : 0.0;
  float off = length(vRay);
  if (kind < 6.0) vTone.a *= smoothstep(0.9, 4.2, off);
  else if (kind > 6.5) vTone.a *= mix(1.0, smoothstep(1.8, 5.0, off), vOther);
  // From within a bubble there is nothing to see of it.
  if (kind < 0.5) vTone.a *= smoothstep(1.1, 1.9, distance(cameraPosition, spot.xyz) / max(size.x, size.z));
  // Nor may a ring round somebody else, or round nobody, lie before the lens.
  if (kind > 0.5 && kind < 1.5 || kind > 3.5 && kind < 5.5)
    vTone.a *= max(1.0 - max(vOther, 1.0 - step(0.5, who)), smoothstep(1.3, 2.4, distance(cameraPosition.xz, spot.xz) / max(size.x, size.z)));
  vTone.a *= left;
  vNormal_ = normalize(n);
  vEdge = 1.0 - abs(dot(vNormal_, normalize(vRay)));
  vHaze = airOver(vec3(0.0), p);
  vClear = airOver(vec3(1.0), p) - vHaze;
}`

const FRAGMENT = `
uniform float uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec2 vUv;
centroid varying vec4 vTone;
varying float vKind;
centroid varying float vEdge;
varying float vOther;
varying vec3 vRay;
centroid varying vec3 vNormal_;
varying vec3 vHaze;
varying vec3 vClear;
#include <common>
${LIT_PARS}
float tex(vec2 p) { return texture2D(uNoise, p).g; }
void main() {
  vec3 col = vTone.rgb;
  float a = 0.0, glow = 0.0;
  float u = vUv.x, v = vUv.y;
  if (vKind < 0.5) {
    // A soap film: bands of colour that wander, and the place mirrored in it.
    float skin = tex(vUv * vec2(2.0, 1.0) * 0.4 + uTime * vec2(0.02, 0.05));
    vec3 film = 0.5 + 0.5 * cos(6.2831853 * (vec3(0.0, 0.33, 0.67) + skin * 1.8 + vEdge * 1.4));
    a = (0.08 + 0.8 * vEdge * vEdge * vEdge) * vTone.a;
    vec3 ray = normalize(vRay);
    // Of length 1, or the glint below grows past all numbers at the rim.
    vec3 n = normalize(vNormal_);
    if (dot(ray, n) > 0.0) n = -n;
#ifdef FINE
    vec3 seen = envAt(reflect(ray, n), 0.05);
    vec3 h = normalize(uSunDir - ray);
    float spot = pow(clamp(dot(n, h), 0.0, 1.0), 700.0) * 30.0 * (1.0 - uNight);
#else
    vec3 seen = skyAt(reflect(ray, n));
    float spot = pow(clamp(dot(n, normalize(uSunDir - ray)), 0.0, 1.0), 90.0);
#endif
    col = mix(col, film * 0.9 + 0.2, 0.4) * (0.6 + vEdge) + seen * (0.2 + 0.8 * vEdge * vEdge) * 0.7 + spot;
    a = min(1.0, a + spot * 0.5);
    // Of others there is a thin rim, or they would hide the race.
    a *= mix(1.0, smoothstep(0.55, 0.95, vEdge) * 0.7, vOther);
    glow = 0.45;
  } else if (vKind < 1.5) {
    float n = tex(vec2(u * 2.0, v * 0.35 - uTime * 0.12)) * 0.65 + tex(vec2(u * 5.0, v * 0.9 - uTime * 0.31)) * 0.35;
    float line = smoothstep(0.46, 0.62, n);
    col = mix(col, vec3(1.0), line);
    a = (0.16 + 0.62 * line) * smoothstep(0.0, 0.12, v) * (1.0 - smoothstep(0.86, 1.0, v)) * vTone.a;
  } else if (vKind < 2.5) {
    // Water thrown up: a thick round stem of threads that tears into drops at
    // its head. The threads are long and soft, or they would look like paint.
    float n = tex(vec2(u * 5.0, v * 0.22 - uTime * 0.7)) * 0.42 + tex(vec2(u * 13.0 + 0.3, v * 0.6 - uTime * 1.5)) * 0.33
      + tex(vec2(u * 24.0, v * 3.2 - uTime * 3.6)) * 0.25;
    // Only the near side, or the far one would show through in teeth.
    float mid = max(0.0, -dot(vNormal_, normalize(vRay)));
    float torn = smoothstep(0.15, 0.95, v);
    float body = smoothstep(0.1 + 0.32 * torn, 0.75 + 0.05 * torn, n + 0.12 * (1.0 - torn));
    a = body * smoothstep(0.0, 0.55, mid) * mix(0.95, 0.75, torn) * smoothstep(-0.02, 0.1, v) * (1.0 - smoothstep(0.82, 1.0, v)) * vTone.a;
    col = mix(col * vec3(0.3, 0.52, 0.64), vec3(0.95, 0.98, 1.0), clamp((n - 0.36) * 2.4 + 0.25 * v, 0.0, 1.0));
    col *= 0.7 + 0.45 * mid;
#ifdef FINE
    float behind = pow(max(0.0, dot(normalize(vRay), uSunDir)), 3.0);
    col *= ambientAt(vNormal_) + uSunHue * (0.18 + 0.55 * max(0.0, dot(vNormal_, uSunDir)) + 0.5 * behind);
#endif
  } else if (vKind < 3.5) {
    // Fire torn into tongues: blue at the root, then its own colour, with
    // yellow inside that and white only where it comes out.
    float n = tex(vec2(u * 2.0, v * 0.42 - uTime * 1.9)) * 0.6 + tex(vec2(u * 5.0 + 0.3, v * 0.9 - uTime * 3.1)) * 0.4;
    float core = 1.0 - vEdge;
    float body = core * (1.25 - v) + (n - 0.5) * (0.5 + 1.5 * v);
    a = smoothstep(0.12, 0.62, body) * vTone.a;
    float heat = smoothstep(0.3, 1.05, body);
    vec3 hot = mix(col, vec3(1.0, 0.8, 0.34), 0.62) * 2.3;
    col = mix(col * col * 1.5 + col * 0.35, hot, heat);
    col = mix(col, vec3(3.0, 2.8, 2.4), smoothstep(0.8, 1.15, body) * (1.0 - smoothstep(0.1, 0.45, v)));
    col = mix(col, vec3(0.3, 0.7, 2.8), (1.0 - smoothstep(0.0, 0.2, v)) * (0.35 + 0.5 * vEdge));
    glow = 0.9;
  } else if (vKind < 4.5) {
    float n = tex(vec2(u * 3.0, v * 0.3 + uTime * 0.3));
    a = sin(v * 3.1415927) * vTone.a * (0.65 + 0.7 * smoothstep(0.35, 0.65, n));
    col = mix(col, vec3(1.0), 0.4 * v) * 1.5;
    glow = 0.6;
  } else if (vKind < 5.5) {
    float n = tex(vec2(u * 2.0 + uTime * 0.02, 0.3));
    a = (1.0 - v) * (0.35 + 0.5 * n) * (1.0 - vEdge * 0.6) * vTone.a;
    glow = 0.8;
  } else if (vKind < 6.5) {
    // Spirals fall into the middle, where another sky waits.
    float turn = u + v * 0.9 - uTime * 0.12;
    float arm = tex(vec2(turn * 2.0, v * 0.5 + uTime * 0.23)) * 0.6 + tex(vec2(turn * 5.0, v * 1.1 + uTime * 0.41)) * 0.4;
    float rim = smoothstep(0.8, 0.93, v) * (1.0 - smoothstep(0.95, 1.0, v));
    float ember = smoothstep(0.72, 0.9, v + (arm - 0.5) * 0.5) * (1.0 - smoothstep(0.96, 1.0, v));
    float deep = 1.0 - v;
    // Round stars, which are drawn in slowly.
    vec2 disc = v * vec2(cos(u * 6.2831853), sin(u * 6.2831853)) * 13.0;
    vec2 cell = floor(disc);
    float die = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
    float star = 1.0 - smoothstep(0.0, 0.05 + 0.15 * fract(die * 7.0), length(disc - cell - 0.5 - 0.5 * (vec2(fract(die * 13.0), fract(die * 29.0)) - 0.5)));
    star *= step(0.62, die) * (0.6 + 0.4 * sin(uTime * 3.0 + die * 90.0));
    vec3 far = col * 0.12 + vec3(1.6) * star;
    col = mix(far, col * 1.5, smoothstep(0.42, 0.7, arm + v * 0.18)) + vec3(1.0, 0.95, 0.9) * pow(deep, 5.0) * 1.6;
    col = mix(col, vTone.rgb * 2.4 + 0.8 * rim, max(rim, ember * 0.85));
    a = min(1.0, (0.86 + rim) * (1.0 - smoothstep(0.97, 1.0, v))) * vTone.a;
    glow = 0.25 + 0.6 * max(rim, ember);
  } else if (vKind < 7.5) {
    float n = tex(vec2(u * 2.0, v * 0.9 - uTime * 2.6));
    float core = 1.0 - vEdge;
    // Knots of light where the shocks in the jet cross.
    float knot = pow(0.5 + 0.5 * cos(v * 44.0), 5.0) * (1.0 - smoothstep(0.1, 0.62, v)) * core;
    float body = core * core * (1.0 - v) + (n - 0.5) * 0.5 * v;
    a = clamp(smoothstep(0.02, 0.6, body) + knot * 0.6, 0.0, 1.0) * vTone.a;
    col = mix(vec3(0.35, 0.6, 2.6), col * 1.7, smoothstep(0.02, 0.3, v));
    col = mix(col, vec3(3.6, 3.3, 3.0), clamp(core * core * (1.0 - v * 1.4) + knot, 0.0, 1.0));
    glow = 0.95;
  } else {
    float n = tex(vec2(u * 3.0, v * 0.8 - uTime * 2.2)) * 0.6 + tex(vec2(u * 9.0, v * 1.7 - uTime * 3.7)) * 0.4;
    float streak = smoothstep(0.3, 0.7, n + (0.35 - v) * 0.6);
    a = streak * (1.0 - smoothstep(0.3, 1.0, v)) * (0.35 + 0.65 * vEdge) * vTone.a;
    col = mix(vec3(3.4, 2.6, 2.2), col * 1.9, smoothstep(0.02, 0.4, v));
    glow = 0.95;
  }
  if (a < 0.01) discard;
  gl_FragColor = vec4(col * vClear + vHaze * (1.0 - glow), a);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - glow));
}`

const turned = new T.Quaternion()
const tipped = new T.Quaternion()
const across = new T.Vector3()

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
    const [AROUND, ALONG] = look.fine ? [32, 14] : [14, 5]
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
      ...glowing(),
      side: T.DoubleSide,
      forceSinglePass: true,
      defines: litDefines(),
      uniforms: {
        ...lit,
        uTime: clock.uTime,
        uSky: clock.uSky,
        uNoise: clock.uNoise,
        uHide: clock.uHide,
        uMine: clock.uMine,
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
    /** Radians that it is tipped nose up. */
    tip = 0,
  ) {
    if (this.n >= this.max || alpha <= 0) return
    const c = this.color.set(color)
    const at = leanPlace(x, y, z)
    this.spot.setXYZW(this.n, at.x, at.y, at.z, yaw)
    const q = turned.copy(leanTurn())
    if (tip) {
      across.set(Math.cos(yaw), 0, Math.sin(yaw))
      q.multiply(tipped.setFromAxisAngle(across, tip))
    }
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
      a.addUpdateRange(0, this.n * a.itemSize)
      a.needsUpdate = true
    }
  }
}
