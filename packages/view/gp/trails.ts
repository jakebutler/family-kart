import * as T from 'three'
import { leanPlace, leanWay } from './lean'
import { lit, litDefines, LIT_PARS } from './light'
import { glowing } from './particles'
import { clock } from './world'

export const TRAIL = {
  /** Rubber on the road. */
  rubber: 0,
  /** A rut in loose ground or snow. */
  rut: 1,
  /** A ribbon of light that faces the lens. */
  light: 2,
  /** Foam on water, which spreads and breaks up. */
  foam: 3,
} as const

/** Seconds until each is gone. */
const SPAN = [16, 9, 0.55, 2.6]

const VERTEX = `
attribute vec4 a;
attribute vec4 b;
attribute vec4 hue;
attribute vec4 more;
attribute vec3 rise;
uniform float uNow, uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec4 vHue;
varying vec4 vAt;
varying vec3 vLight;
varying vec4 vPlace;
#include <common>
${LIT_PARS}
void main() {
  // a, b: both ends and when each was made. hue: colour and strength.
  // more: kind, half width, metres so far, metres of this piece. rise: up.
  float kind = more.x;
  float back = position.y;
  vec3 at = mix(a.xyz, b.xyz, back);
  float span = kind < 0.5 ? ${SPAN[0]}.0 : kind < 1.5 ? ${SPAN[1]}.0 : kind < 2.5 ? ${SPAN[2]} : ${SPAN[3]};
  float u = (uNow - mix(a.w, b.w, back)) / span;
  if (uNow - a.w >= span) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 along = normalize(b.xyz - a.xyz + vec3(0.0, 0.0, 1e-4));
  vec3 to = cameraPosition - at;
  vec3 up = kind > 1.5 && kind < 2.5 ? normalize(to) : rise;
  vec3 side = normalize(cross(along, up));
  float wide = more.y;
  if (kind > 2.5) wide *= 1.0 + 3.4 * sqrt(clamp(u, 0.0, 1.0));
  if (kind > 1.5 && kind < 2.5) wide *= 1.0 - 0.7 * u;
  at += side * position.x * wide;
  vAt = vec4(position.x, more.z + more.w * back, clamp(u, 0.0, 1.0), kind);
  vHue = hue;
  // A ribbon of light right at the lens would be a wall of light.
  if (kind > 1.5) vHue.a *= smoothstep(1.0, 3.6, length(to));
  // For ruts: how much their one side turns to the sun.
  vPlace = vec4(at, dot(side, uSunDir) / max(0.35, uSunDir.y));
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
  // Lift it toward the eye so that it never fights the road.
  gl_Position.z -= 0.0005 * gl_Position.w;
#ifdef FINE
  vLight = ambientAt(vec3(0.0, 1.0, 0.0)) * openAt(at) + uSunHue * max(uSunDir.y, 0.1) * sunAt(at, vec3(0.0, 1.0, 0.0));
#else
  vLight = vec3(0.9) * (1.0 - 0.6 * uNight);
#endif
  vLight += lampAt(at, vec3(0.0, 1.0, 0.0));
}`

const FRAGMENT = `
uniform float uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec4 vHue;
varying vec4 vAt;
varying vec3 vLight;
varying vec4 vPlace;
#include <common>
${LIT_PARS}
void main() {
  float kind = vAt.w, u = vAt.z, x = abs(vAt.x);
  vec3 col = vHue.rgb;
  float a = vHue.a, glow = 0.0;
  if (kind < 0.5) {
    // Two edges of a tyre press harder than its middle.
    // It skips, wears thin, and stays off the pits between the stones.
    float skip = texture2D(uNoise, vec2(vAt.x * 0.04 + 0.3, vAt.y * 0.045)).g;
    float thin = texture2D(uNoise, vec2(vAt.x * 0.21, vAt.y * 0.013)).g;
    float stone = texture2D(uNoise, vPlace.xz * 1.9).g * 0.6 + texture2D(uNoise, vPlace.zx * 5.3).b * 0.4;
    float ribs = 0.6 + 0.4 * smoothstep(0.2, 0.5, abs(fract(vAt.x * 2.5) - 0.5));
    a *= (1.0 - smoothstep(0.6 + 0.3 * stone, 0.8 + 0.3 * stone, x)) * (0.5 + 0.5 * x) * ribs * (1.0 - u * u)
      * smoothstep(0.24, 0.62, skip * 0.6 + thin * 0.55) * (0.35 + 0.9 * smoothstep(0.3, 0.62, stone));
    col *= vLight;
  } else if (kind < 1.5) {
    // A groove with lugs, torn at its rims: one side in the light, one in shade.
    float torn = texture2D(uNoise, vPlace.xz * 0.9).g * 0.5 + texture2D(uNoise, vPlace.zx * 3.1).g * 0.5;
    float deep = smoothstep(0.28, 0.6, texture2D(uNoise, vec2(vAt.y * 0.037, 0.21)).g * 0.7 + torn * 0.4);
    float far = clamp(fwidth(vAt.y) * 10.0, 0.0, 1.0);
    float lug = mix(0.5 + 0.5 * sin(vAt.y * 30.0 + x * 7.0), 0.5, far);
    float wall = sin(3.1416 * vAt.x) * vPlace.w;
    a *= (1.0 - smoothstep(0.35 + 0.6 * torn, 0.6 + 0.6 * torn, x)) * (1.0 - u * u) * mix(0.25, 1.0, deep) * (0.7 + 0.3 * lug);
    col *= vLight * clamp(1.0 + 1.3 * wall + 0.35 * (lug - 0.5), 0.35, 2.4);
  } else if (kind < 2.5) {
    float s = 1.0 - x;
    a *= s * s * (1.0 - u) * (1.0 - u);
    col = mix(col * 1.6, vec3(2.4), s * s * s * 0.7);
    glow = 0.92;
  } else {
    float lace = texture2D(uNoise, vPlace.xz * 0.19).g * 0.55 + texture2D(uNoise, vPlace.zx * 0.47 + uTime * 0.01).g * 0.45;
    float edge = smoothstep(0.2, 0.95, x);
    a *= smoothstep(0.36 + 0.3 * u, 0.62 + 0.3 * u, lace + 0.2 * edge * (1.0 - u) + 0.08) * (1.0 - u) * (1.0 - smoothstep(0.86, 1.0, x));
    col *= vLight;
  }
  if (a < 0.006) discard;
  gl_FragColor = vec4(glow > 0.5 ? col : airOver(col, vPlace.xyz), a);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - glow));
}`

type Last = { x: number; y: number; z: number; now: number; far: number }

/**
 * Whatever karts draw behind them: rubber, ruts, foam and light. Each piece is
 * written once, and the graphics chip lets it fade.
 */
export class Trails {
  readonly mesh: T.Mesh
  private geo = new T.InstancedBufferGeometry()
  private lists: T.InstancedBufferAttribute[]
  private rise: T.InstancedBufferAttribute
  private now = { value: 0 }
  private last = new Map<string, Last>()
  private head = 0
  private sent = 0
  private top = 0
  private until = 0
  private color = new T.Color()

  constructor(readonly max: number) {
    this.geo.setAttribute(
      'position',
      new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3),
    )
    this.geo.setIndex([0, 1, 2, 0, 2, 3])
    this.lists = ['a', 'b', 'hue', 'more'].map((name) => {
      const list = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4)
      list.setUsage(T.DynamicDrawUsage)
      this.geo.setAttribute(name, list)
      return list
    })
    this.rise = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3)
    this.rise.setUsage(T.DynamicDrawUsage)
    this.geo.setAttribute('rise', this.rise)
    this.geo.instanceCount = 0
    const mat = new T.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      ...glowing(),
      side: T.DoubleSide,
      forceSinglePass: true,
      defines: litDefines(),
      uniforms: {
        ...lit,
        uNow: this.now,
        uTime: clock.uTime,
        uSky: clock.uSky,
        uNoise: clock.uNoise,
      },
    })
    this.mesh = new T.Mesh(this.geo, mat)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
    // After the water, so that foam lies on it.
    this.mesh.renderOrder = 1.5
  }

  /**
   * Goes on with the trail of this name, or begins it. A gap in time ends one,
   * and so does `lift`.
   */
  draw(
    name: string,
    kind: number,
    x: number,
    y: number,
    z: number,
    wide: number,
    color: string,
    alpha: number,
  ) {
    const now = this.now.value
    ;({ x, y, z } = leanPlace(x, y, z))
    const old = this.last.get(name)
    if (!old || now - old.now > 0.25) {
      this.last.set(name, { x, y, z, now, far: Math.random() * 9 })
      return
    }
    const long = Math.hypot(x - old.x, y - old.y, z - old.z)
    if (long < (kind === TRAIL.light ? 0.18 : 0.3)) return
    if (long > 6) {
      this.last.delete(name)
      return
    }
    const i = this.head
    this.head = (i + 1) % this.max
    this.top = Math.max(this.top, i + 1)
    this.until = Math.max(this.until, now + SPAN[kind])
    const c = this.color.set(color)
    const [a, b, hue, more] = this.lists
    // The newer end comes first, for its age decides when all of it is gone.
    a.setXYZW(i, x, y, z, now)
    b.setXYZW(i, old.x, old.y, old.z, old.now)
    hue.setXYZW(i, c.r, c.g, c.b, alpha)
    more.setXYZW(i, kind, wide, old.far + long, -long)
    const up = leanWay(0, 1, 0)
    this.rise.setXYZ(i, up.x, up.y, up.z)
    Object.assign(old, { x, y, z, now, far: old.far + long })
  }

  lift(name: string) {
    this.last.delete(name)
  }

  clear() {
    this.last.clear()
    this.head = this.sent = this.top = this.until = 0
    this.geo.instanceCount = 0
    this.mesh.visible = false
  }

  update(dt: number) {
    const { head, sent, top, max } = this
    if (head !== sent)
      for (const a of [...this.lists, this.rise]) {
        const k = a.itemSize
        a.clearUpdateRanges()
        if (head > sent) a.addUpdateRange(sent * k, (head - sent) * k)
        else {
          a.addUpdateRange(sent * k, (max - sent) * k)
          a.addUpdateRange(0, head * k)
        }
        a.needsUpdate = true
      }
    this.sent = head
    const alive = this.now.value < this.until
    this.geo.instanceCount = alive ? top : 0
    this.mesh.visible = alive
    this.now.value += dt
  }
}
