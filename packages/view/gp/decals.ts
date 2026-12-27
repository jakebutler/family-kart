import * as T from 'three'
import { LEAN, leanPlace, leanTurn } from './lean'
import { lit, litDefines, LIT_PARS } from './light'
import { clock, ROUND_FOG, tagged, UNTAG } from './world'

export const DECAL = { shadow: 0, skid: 1, pad: 2, target: 3, box: 4 } as const

const VERTEX = `
attribute vec4 spot;
attribute vec4 turn;
attribute vec3 look;
attribute vec4 lean;
uniform vec4 uHide;
varying vec2 vAt;
varying vec3 vLook;
varying vec3 vPlace;
varying vec2 vSize;
#include <common>
#include <fog_pars_vertex>
${LEAN}
void main() {
  vAt = position.xy;
${UNTAG('look.x')}
  vLook = vec3(kind, look.y * left, look.z);
  // spot: centre and yaw. turn: half width, half length, nose-up pitch and right-up bank.
  vec3 f = vec3(sin(spot.w) * cos(turn.z), sin(turn.z), -cos(spot.w) * cos(turn.z));
  vec3 r = vec3(cos(spot.w), tan(turn.w), sin(spot.w));
  vec3 p = spot.xyz + leant(lean, r * position.x * turn.x + f * position.y * turn.y);
  vPlace = p;
  vSize = turn.xy;
  vec4 mvPosition = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  // Lift it toward the eye so that it never fights the road.
  gl_Position.z -= 0.0006 * gl_Position.w;
  if (gone) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  ${ROUND_FOG}
}`

const FRAGMENT = `
uniform float uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec2 vAt;
varying vec3 vLook;
varying vec3 vPlace;
varying vec2 vSize;
#include <common>
#include <fog_pars_fragment>
${LIT_PARS}
void main() {
  float kind = floor(vLook.x + 0.5);
  vec3 col = vec3(0.03, 0.05, 0.12);
  float a = 0.0;
  float d = length(vAt);
  if (kind < 0.5) {
#ifdef FINE
    // On dark asphalt anything but black would glow.
    col = vec3(0.004, 0.005, 0.009);
#endif
    a = (1.0 - smoothstep(0.35, 1.0, d)) * vLook.y;
    // Dark right under the tyres, or a kart seems to hover in the shade.
    vec2 at = abs(vAt) * vec2(1.15, 1.55);
    float tyre = length(max(abs(at - vec2(0.7, 0.63)) - vec2(0.15, 0.07), 0.0));
    float belly = length(max(at - vec2(0.5, 0.75), 0.0));
    float close = max(0.86 * (1.0 - smoothstep(0.0, 0.2, tyre)), 0.6 * (1.0 - smoothstep(0.0, 0.5, belly)));
    a = mix(a, max(a * 0.7, close), vLook.z);
  }
  else if (kind < 1.5) {
    col = vec3(0.07, 0.07, 0.1);
    a = (1.0 - smoothstep(0.55, 1.0, abs(vAt.x))) * vLook.y;
  } else if (kind < 2.5) {
    // Boost pad: arrows run toward the front.
    // Rows of lamps under glass that light up one after another, in a frame of
    // steel with hazard stripes.
    vec2 q = vec2(abs(vAt.x), vAt.y);
    float w = max(fwidth(q.x), 0.003), h = max(fwidth(q.y), 0.003);
    float run = q.y * 1.55 + q.x * 0.62;
    float row = floor(run * 1.6);
    float v = fract(run * 1.6);
    float fine = max(fwidth(run) * 1.6, 0.01);
    float arrow = smoothstep(0.3 - fine, 0.3 + fine, v) * (1.0 - smoothstep(0.86 - fine, 0.86 + fine, v)) * (1.0 - smoothstep(0.76 - w, 0.76 + w, q.x));
    float beat = fract(row * 0.21 - uTime * 1.55);
    float lit = pow(beat, 3.0) + 0.16;
    // A grid of small lamps, unless they are too small to see.
    vec2 cell = fract(vec2(vAt.x * 13.0, vAt.y * 13.0)) - 0.5;
    float dot2 = 1.0 - smoothstep(0.32, 0.5, length(cell));
    float lamps = mix(dot2 * 1.35 + 0.25, 0.92, smoothstep(0.02, 0.09, max(w, h) * 6.0));
    col = vec3(0.035, 0.012, 0.03) + vec3(0.32, 0.04, 0.02) * (1.0 - q.x) * 0.5;
    vec3 fire = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.82, 0.2), lit) * (0.55 + 2.1 * lit) * lamps;
    float rim = smoothstep(0.84 - w, 0.84 + w, q.x);
    float stripe = smoothstep(0.44, 0.56, abs(fract(vAt.y * 3.0 + q.x * 1.2) - 0.5) * 2.0);
    float lip = max(smoothstep(0.955 - w, 0.955 + w, q.x), smoothstep(0.955 - h, 0.955 + h, abs(q.y)));
    vec3 edging = mix(vec3(0.05, 0.05, 0.07), vec3(1.0, 0.68, 0.05), stripe);
    edging = mix(edging, vec3(0.75, 0.8, 0.88), lip);
    rim = max(rim, lip);
    arrow *= 1.0 - rim;
    a = 1.0;
#ifdef FINE
    // Glass, paint and steel take the light of the place, and lamps give it.
    vec3 n = vec3(0.0, 1.0, 0.0), view = normalize(cameraPosition - vPlace);
    float sun = sunAt(vPlace, n) * cloudAt(vPlace.xz);
    vec3 falls = ambientAt(n) * openAt(vPlace) + uSunHue * max(0.0, uSunDir.y) * sun + lampAt(vPlace, n);
    vec3 gleam = envAt(reflect(-view, n), mix(0.12, 0.35, rim));
    float grit = texture2D(uNoise, vPlace.xz * 0.7).g;
    float f = 0.04 + 0.96 * pow(1.0 - max(0.0, view.y), 5.0);
    col = mix(col * falls * (1.0 - arrow) + gleam * f + fire * arrow * 1.5,
      edging * (falls * mix(0.85, 0.35, lip) + gleam * mix(f, 0.7, lip)) * (0.7 + 0.5 * grit), rim);
#else
    col = mix(mix(col, fire, arrow), edging, rim);
#endif
  } else if (kind > 3.5) {
    // Under an item box: a ring in the colours of its glass, and ripples that
    // run in to the middle, where a kart should go.
    float w = max(fwidth(d), 0.01);
    float ring = smoothstep(0.76 - w, 0.76 + w, d) * (1.0 - smoothstep(0.95 - w, 0.95 + w, d));
    float ripple = pow(fract(d * 1.6 + uTime * 0.9), 4.0) * smoothstep(0.1, 0.4, d) * (1.0 - smoothstep(0.7, 0.78, d));
    vec3 hue = 0.5 + 0.5 * cos(atan(vAt.y, vAt.x) + uTime * 1.2 + vec3(0.0, 2.1, 4.2));
    col = mix(vec3(1.0, 0.72, 0.12), hue * hue * 1.2, ring * 0.75);
    a = max(max(ring * 0.95, ripple * 0.7), (1.0 - smoothstep(0.9, 1.0, d)) * 0.24) * vLook.y;
  } else {
    // A ring closes in on the spot where something will land.
    float ring = 1.0 - smoothstep(0.0, 0.09, abs(d - (1.0 - 0.72 * vLook.z)));
    float edge = 1.0 - smoothstep(0.0, 0.07, abs(d - 0.93));
    col = mix(vec3(1.0, 0.24, 0.1), vec3(1.0, 0.85, 0.3), ring);
    a = max(max(ring, edge), (1.0 - smoothstep(0.8, 1.0, d)) * 0.28 * vLook.z) * vLook.y;
  }
  if (a < 0.01) discard;
#ifdef FINE
  if (kind > 2.5) col *= 1.6;
  gl_FragColor = vec4(airOver(col, vPlace), a);
  #include <colorspace_fragment>
#else
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
  #include <fog_fragment>
#endif
}`

/** Everything flat on the ground, in one draw: shadows, skids, pads, targets. */
export class Decals {
  readonly mesh: T.Mesh
  /** The seat that the next marks belong to, or -1. */
  owner = -1
  private spot: T.InstancedBufferAttribute
  private turn: T.InstancedBufferAttribute
  private look: T.InstancedBufferAttribute
  private lean: T.InstancedBufferAttribute
  private geo = new T.InstancedBufferGeometry()
  private n = 0

  constructor(readonly max: number) {
    this.geo.setAttribute(
      'position',
      new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
    )
    this.geo.setIndex([0, 1, 2, 0, 2, 3])
    const make = (size: number) => {
      const a = new T.InstancedBufferAttribute(
        new Float32Array(max * size),
        size,
      )
      a.setUsage(T.DynamicDrawUsage)
      return a
    }
    this.spot = make(4)
    this.turn = make(4)
    this.look = make(3)
    this.lean = make(4)
    this.geo.setAttribute('spot', this.spot)
    this.geo.setAttribute('turn', this.turn)
    this.geo.setAttribute('look', this.look)
    this.geo.setAttribute('lean', this.lean)
    const mat = new T.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      fog: true,
      defines: litDefines(),
      uniforms: {
        ...T.UniformsUtils.clone(T.UniformsLib.fog),
        ...lit,
        uTime: clock.uTime,
        uHide: clock.uHide,
        uSky: clock.uSky,
        uNoise: clock.uNoise,
      },
    })
    this.mesh = new T.Mesh(this.geo, mat)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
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
    halfW: number,
    halfL: number,
    pitch = 0,
    bank = 0,
    alpha = 1,
    u = 0,
  ) {
    if (this.n >= this.max) return
    const at = leanPlace(x, y, z)
    this.spot.setXYZW(this.n, at.x, at.y, at.z, yaw)
    const q = leanTurn()
    this.lean.setXYZW(this.n, q.x, q.y, q.z, q.w)
    this.turn.setXYZW(this.n, halfW, halfL, pitch, bank)
    this.look.setXYZ(this.n, tagged(kind, this.owner), alpha, u)
    this.n++
  }

  end() {
    this.geo.instanceCount = this.n
    this.mesh.visible = this.n > 0
    for (const a of [this.spot, this.turn, this.look, this.lean]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, this.n * a.itemSize)
      a.needsUpdate = true
    }
  }
}
