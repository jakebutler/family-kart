import * as T from 'three'
import { lit, litDefines, LIT_PARS } from './light'
import { hash2 } from './mesh'
import { glowing } from './particles'
import { clock } from './world'

/**
 * Rain and snow in a box round the lens. Nothing of it falls through roofs, and
 * rain leaves little crowns where it lands.
 */

const VERTEX = `
attribute vec4 die;
uniform float uTime, uSnow;
uniform vec3 uSky, uDrift;
uniform sampler2D uNoise;
varying vec2 vAt;
varying vec4 vTone;
varying float vKind;
#include <common>
${LIT_PARS}
const vec4 AWAY = vec4(2.0, 2.0, 2.0, 1.0);
void main() {
  vAt = position.xy;
  vec2 q = position.xy;
  vec3 at;
  float alpha = 1.0;
  // A few of the drops are drawn where they land instead.
  bool crown = uSnow < 0.5 && die.w > 0.72;
  vKind = uSnow > 0.5 ? 2.0 : crown ? 1.0 : 0.0;
  float roof = -99.0;
  if (crown) {
    float t = uTime * (2.2 + die.x) + die.y * 40.0;
    float turn = floor(t);
    float u = t - turn;
    vec2 spot = fract(sin(vec2(turn * 12.98 + die.x * 78.2, turn * 39.3 + die.z * 11.1)) * 4375.85);
    vec2 size = vec2(34.0);
    at.xz = mod(spot * size - cameraPosition.xz, size) - size * 0.5 + cameraPosition.xz;
    at.y = 0.0;
#ifdef FINE
    if (uOpenOn < 0.5) { gl_Position = AWAY; return; }
    at.y = texture2D(uOpen, (at.xz - uOpenBox.xy) * uOpenBox.zw).r;
    // Onto the water, not onto its bed.
    if (at.y > cameraPosition.y + 1.0) { gl_Position = AWAY; return; }
#else
    gl_Position = AWAY;
    return;
#endif
    float wide = 0.05 + 0.13 * u;
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    at += right * q.x * wide + vec3(0.0, (q.y + 1.0) * 0.075 * sin(u * 3.14159) + 0.01, 0.0);
    alpha = 1.0 - u;
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
    alpha *= 1.0 - smoothstep(10.0, 17.0, distance(at, cameraPosition));
  } else {
    vec3 size = uSnow > 0.5 ? vec3(40.0, 18.0, 40.0) : vec3(36.0, 20.0, 36.0);
    vec3 fall = uSnow > 0.5 ? vec3(0.6, -1.3 - 0.7 * die.w, 0.35) : vec3(1.5, -21.0 - 5.0 * die.w, 0.6);
    at = die.xyz * size + fall * uTime;
    if (uSnow > 0.5) at += vec3(sin(uTime * 0.9 + die.x * 60.0), 0.0, cos(uTime * 0.7 + die.y * 60.0)) * (0.3 + 0.5 * die.w);
    at = mod(at - cameraPosition + size * 0.5, size) - size * 0.5 + cameraPosition;
#ifdef FINE
    if (uOpenOn > 0.5) {
      roof = texture2D(uOpen, (at.xz - uOpenBox.xy) * uOpenBox.zw).r;
      if (at.y < roof) { gl_Position = AWAY; return; }
    }
#endif
    vec3 eye = (viewMatrix * vec4(at, 1.0)).xyz;
    float d = length(eye);
    if (uSnow > 0.5) {
      // Never smaller than a pixel or so, or flakes would flash.
      float wide = max(0.018 + 0.022 * die.w, d * 0.0011);
      eye.xy += q * wide;
      alpha = 0.95 * smoothstep(0.5, 1.6, d) * (1.0 - smoothstep(14.0, 20.0, d));
    } else {
      // Seen from a fast kart, rain comes from ahead.
      vec3 go = (viewMatrix * vec4(fall - uDrift * 0.5, 0.0)).xyz;
      vec3 way = normalize(go);
      vec3 tail = eye + way * q.y * 0.34;
      vec2 side = normalize(vec2(-way.y, way.x) + vec2(1e-4, 0.0));
      eye = tail + vec3(side * q.x * max(0.0045, d * 0.0007), 0.0);
      alpha = 0.42 * smoothstep(0.6, 2.4, d) * (1.0 - smoothstep(12.0, 18.0, d));
    }
    gl_Position = projectionMatrix * vec4(eye, 1.0);
  }
  vec3 up = vec3(0.0, 1.0, 0.0);
#ifdef FINE
  float ahead = pow(max(0.0, dot(normalize(at - cameraPosition), uSunDir)), 4.0);
  vec3 light = ambientAt(up) * 1.5 + uSunHue * sunAt(at, up) * (0.5 + 1.6 * ahead);
#else
  vec3 light = vec3(0.95) * (1.0 - 0.6 * uNight);
#endif
  light += lampAt(at, up) * 1.4;
  vTone = vec4(light, alpha);
}`

const FRAGMENT = `
varying vec2 vAt;
varying vec4 vTone;
varying float vKind;
void main() {
  float a = vTone.a;
  if (vKind < 0.5) a *= (1.0 - vAt.y * vAt.y) * (1.0 - abs(vAt.x));
  else if (vKind < 1.5) {
    // A few drops that leap up out of a ring and fall apart.
    float y = vAt.y * 0.5 + 0.5;
    vec2 q = vec2(vAt.x * 5.0, y * 4.0);
    float cell = floor(q.x);
    float hop = fract(sin(cell * 12.9898 + 4.1) * 43758.5);
    vec2 to = vec2(fract(q.x) - 0.5, (q.y - 0.5 - 2.6 * hop * (1.0 - abs(cell + 0.5) * 0.3)) * 0.8);
    float bead = 1.0 - smoothstep(0.1, 0.34, length(to));
    float ring = 1.0 - smoothstep(0.0, 0.5, abs(length(vec2(vAt.x, (y - 0.12) * 4.0)) - 0.7) * 4.0);
    a *= max(bead * 0.8, ring * 0.45) * (1.0 - smoothstep(0.7, 1.0, abs(vAt.x)));
  } else a *= 1.0 - smoothstep(0.3, 1.0, length(vAt));
  if (a < 0.006) discard;
  gl_FragColor = vec4(vTone.rgb, a);
  #include <colorspace_fragment>
  gl_FragColor.rgb *= a;
}`

export class Weather {
  readonly group = new T.Group()
  /** Metres a second that the lens moves, so that rain slants. */
  readonly drift = new T.Vector3()
  /** Share of the drops that fall. */
  share = 1
  private geo = new T.InstancedBufferGeometry()
  private rain: T.Mesh
  private snow: T.Mesh
  private flakes = new T.InstancedBufferGeometry()

  constructor(readonly max: number) {
    const die = new Float32Array(max * 4)
    for (let i = 0; i < die.length; i++) die[i] = hash2(i * 1.37 + 5, i * 0.71)
    const each = new T.InstancedBufferAttribute(die, 4)
    const quad = new T.Float32BufferAttribute(
      [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
      3,
    )
    const make = (geo: T.InstancedBufferGeometry, snow: number) => {
      geo.setAttribute('position', quad)
      geo.setAttribute('die', each)
      geo.setIndex([0, 1, 2, 0, 2, 3])
      geo.instanceCount = 0
      const mat = new T.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        ...glowing(),
        defines: litDefines(),
        uniforms: {
          ...lit,
          uSnow: { value: snow },
          uDrift: { value: this.drift },
          uTime: clock.uTime,
          uSky: clock.uSky,
          uNoise: clock.uNoise,
        },
      })
      const mesh = new T.Mesh(geo, mat)
      mesh.frustumCulled = false
      mesh.matrixAutoUpdate = false
      mesh.renderOrder = 4
      mesh.visible = false
      this.group.add(mesh)
      return mesh
    }
    this.rain = make(this.geo, 0)
    this.snow = make(this.flakes, 1)
  }

  /** How hard it rains and snows, 0 to 1 each. */
  update(rain: number, snow: number) {
    const max = this.max * this.share
    this.geo.instanceCount = Math.round(max * Math.min(1, rain))
    this.flakes.instanceCount = Math.round(max * 0.8 * Math.min(1, snow))
    this.rain.visible = rain > 0.01
    this.snow.visible = snow > 0.01
  }
}
