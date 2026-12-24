// Real fire for the smudge pots: a card for each, turned to the lens, on which
// flames lick upward, tear off and go out.
import * as T from 'three'
import type { Actor } from '../../cast'
import { clock } from '../../world'
import { SHINE, still } from './still'

/** Metres that a card is wide and tall. */
const CARD = [1.5, 2.7]

const VERTEX = `
attribute vec4 from;
varying vec2 vAt;
varying float vSeed;
varying float vThin;
void main() {
  vAt = position.xy;
  vSeed = from.w;
  vec3 to = cameraPosition - from.xyz;
  vec2 side = normalize(vec2(to.z, -to.x) + 1e-4);
  vec3 p = from.xyz + vec3(side.x, 0.0, side.y) * position.x * ${(CARD[0] / 2).toFixed(2)};
  p.y += position.y * ${CARD[1].toFixed(2)};
  // Those far away are small lights in the haze.
  float d = length(to);
  vThin = exp(-d * 0.006) * smoothstep(0.8, 2.6, d);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`

const FRAGMENT = `
uniform float uTime;
varying vec2 vAt;
varying float vSeed;
varying float vThin;
float dice(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float soft(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0)), f.x), f.y);
}
void main() {
  float y = vAt.y;
  float t = uTime * (1.5 + 0.3 * fract(vSeed * 3.7)) + vSeed * 31.0;
  // It leans one way and then the other, more at the tip.
  float x = vAt.x + (soft(vec2(t * 0.6, vSeed * 9.0)) - 0.5) * 0.9 * y * y;
  x += (soft(vec2(x * 2.4 + vSeed * 7.0, y * 3.2 - t * 2.1)) - 0.5) * 0.75 * y;
  float tall = 0.72 + 0.28 * soft(vec2(t * 1.3, vSeed * 17.0));
  float u = y / tall;
  // Narrow in the pipe, widest a hand above it, and drawn out to a tip.
  float wide = 0.5 * pow(max(0.0, 1.0 - u), 0.8) * (0.32 + 0.68 * smoothstep(0.0, 0.24, u)) + 0.015;
  float rough = soft(vec2(x * 4.5 + vSeed * 13.0, y * 5.5 - t * 3.4)) * 0.65 + soft(vec2(x * 9.0, y * 11.0 - t * 5.2)) * 0.35;
  float body = 1.0 - abs(x) / wide;
  float heat = body * 1.25 - (rough - 0.32) * (0.35 + 1.5 * u) - u * 0.22;
  heat = clamp(heat, 0.0, 1.0);
  // Red at the rim, then orange and gold, and cream in the heart.
  vec3 c = mix(vec3(0.75, 0.05, 0.01), vec3(1.0, 0.27, 0.02), smoothstep(0.02, 0.26, heat));
  c = mix(c, vec3(1.0, 0.62, 0.1), smoothstep(0.24, 0.55, heat));
  c = mix(c, vec3(1.0, 0.9, 0.55), smoothstep(0.55, 0.95, heat));
  // The gas burns blue where it leaves the pipe.
  c = mix(c, vec3(0.18, 0.3, 1.0), 0.55 * (1.0 - smoothstep(0.0, 0.07, y)));
  float a = smoothstep(0.0, 0.16, heat) * smoothstep(0.0, 0.02, y);
  // A glow round it all, so that the edge is never hard.
  float halo = exp(-dot(vec2(vAt.x * 2.0, (y - 0.24) * 3.2), vec2(vAt.x * 2.0, (y - 0.24) * 3.2)) * 1.5) * (1.0 - smoothstep(0.55, 1.0, abs(vAt.x)));
  halo *= smoothstep(0.0, 0.08, y) * (1.0 - smoothstep(0.75, 1.0, y));
  vec3 light = c * a * (0.75 + 1.05 * heat) + vec3(1.0, 0.36, 0.08) * halo * 0.16;
  if (max(light.r, a) < 0.004) discard;
  gl_FragColor = vec4(light * vThin, a * 0.72 * vThin);
  #include <colorspace_fragment>
}`

/** One mesh for all of them. `list` holds the tops of the pipes. */
export function fires(
  list: readonly { x: number; y: number; z: number }[],
): Actor {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3),
  )
  geo.setIndex([0, 1, 2, 1, 3, 2])
  geo.setAttribute(
    'from',
    new T.InstancedBufferAttribute(
      new Float32Array(
        list.flatMap(({ x, y, z }, i) => [x, y, z, (i * 0.618034) % 1]),
      ),
      4,
    ),
  )
  geo.instanceCount = list.length
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: { uTime: clock.uTime },
      ...SHINE,
    }),
  )
  const box = new T.Box3().setFromPoints(
    list.map(({ x, y, z }) => new T.Vector3(x, y, z)),
  )
  const ball = box.getBoundingSphere(new T.Sphere())
  return still(mesh, ball.center, ball.radius + 3)
}
