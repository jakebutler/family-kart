import * as T from 'three'
import { lit, litDefines, litKey, LIT_PARS, look } from './light'
import { clock } from './world'

/** How a thing takes the light: see `polished`. */
export type Sheen = {
  /** 0 is a mirror and 1 is chalk. */
  rough?: number
  metal?: number
  /** A clear, smooth layer on top. */
  coat?: number
  /** Light that comes through it, as through a balloon. */
  through?: number
}

const PLACE = `
#include <project_vertex>
{
  vec4 spot = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  spot = instanceMatrix * spot;
#endif
  vPlace = (modelMatrix * spot).xyz;
}`

const PARS = `
uniform float uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
uniform vec4 uSheen;
varying vec3 vPlace;
#include <common>
${LIT_PARS}`

/** Everything that three worked out about light is thrown away again. */
const OUT = `
{
  vec3 n = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  vec3 view = cameraPosition - vPlace;
  view = normalize(view);
  vec3 base = min(diffuseColor.rgb, vec3(1.0));
  float rough = uSheen.x, metal = uSheen.y, coat = uSheen.z, through = uSheen.w;
  float sun = sunAt(vPlace, n) * cloudAt(vPlace.xz), open = mix(openAt(vPlace), 1.0, 0.3);
  vec3 f0 = mix(vec3(0.04), base, metal), body = base * (1.0 - metal);
  vec3 ambient = body * (mix(ambientAt(n) * open, roundAt(n), 0.6) + bounceAt(vPlace, n, sun));
  ambient += mirrorAt(f0, rough, n, view) * open;
  vec3 direct = body * (uSunHue * max(0.0, dot(n, uSunDir)) * sun + lampAt(vPlace, n));
  direct += glintAt(f0, max(rough, 0.09), n, view) * sun;
  if (through > 0.0) {
    float behind = pow(max(0.0, dot(-view, uSunDir)), 2.0) * 0.8 + 0.35 * max(0.0, 0.5 - dot(n, uSunDir));
    direct += base * base * uSunHue * sun * through * behind;
    ambient += base * base * ambientAt(-n) * through * 0.6;
  }
  if (coat > 0.0) {
    float f = (0.05 + 0.95 * pow(1.0 - clamp(dot(view, n), 0.0, 1.0), 5.0)) * coat;
    ambient = ambient * (1.0 - f) + envAt(reflect(-view, n), 0.06) * f * mix(open, 1.0, 0.4);
    direct = direct * (1.0 - f) + glintAt(vec3(0.05), 0.1, n, view) * sun * coat;
  }
  vec3 all = direct + ambient + totalEmissiveRadiance + max(diffuseColor.rgb - 1.0, 0.0) * 1.6;
  gl_FragColor = vec4(airOver(all, vPlace), diffuseColor.a < 1.0 ? diffuseColor.a : shareOf(ambient, all));
}`

/**
 * Lets a plain material of three's take the light of the place: sun and its
 * shadows, sky, lamps, and whatever stands round it in its shine. Its colour,
 * its picture and its own glow stay. On phones nothing changes.
 */
export function polished<M extends T.MeshLambertMaterial | T.MeshPhongMaterial>(
  mat: M,
  { rough = 0.35, metal = 0, coat = 0, through = 0 }: Sheen = {},
): M {
  if (!look.fine) return mat
  const uSheen = { value: new T.Vector4(rough, metal, coat, through) }
  const own = mat.onBeforeCompile
  Object.assign(mat, { defines: litDefines() })
  mat.onBeforeCompile = (s, gl) => {
    own.call(mat, s, gl)
    Object.assign(s.uniforms, clock, lit, { uSheen })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', 'varying vec3 vPlace;\n#include <common>')
      .replace('#include <project_vertex>', PLACE)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', PARS)
      .replace('#include <opaque_fragment>', OUT)
      .replace('#include <fog_fragment>', '')
  }
  mat.customProgramCacheKey = () => 'gp-polish' + litKey() + own.toString()
  return mat
}

/** A box of side 2 `h` with round edges, for things that catch the light. */
export function roundBox(h: number, r: number, arc = 4) {
  const n = arc * 2 + 1
  const line = Array.from({ length: n + 1 }, (_, i) => {
    const k = i <= arc ? arc - i : i - arc - 1
    const far = h - r + r * Math.tan((Math.PI / 4) * (k / arc))
    return i <= arc ? -far : far
  })
  const geo = new T.BoxGeometry(2, 2, 2, n, n, n)
  const p = geo.getAttribute('position')
  const nor = geo.getAttribute('normal')
  const v = new T.Vector3()
  const core = new T.Vector3()
  const at = (x: number) => line[Math.round(((x + 1) / 2) * n)]
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), p.getY(i), p.getZ(i))
    for (let c = 0; c < 3; c++) {
      const x = v.getComponent(c)
      // The side itself lies out at `h`.
      const flat = Math.abs(nor.getComponent(i, c)) > 0.5
      v.setComponent(c, flat ? Math.sign(x) * h : at(x))
      core.setComponent(c, T.MathUtils.clamp(v.getComponent(c), r - h, h - r))
    }
    v.sub(core).normalize()
    nor.setXYZ(i, v.x, v.y, v.z)
    v.multiplyScalar(r).add(core)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  return geo
}

const BOX = 0.63

const PRIZE_VERTEX = `
varying vec3 vPlace, vAt, vFace, vEye, vUp;
varying mat3 vTurn;
varying float vDie;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  float size = max(length(m[0].xyz), 1e-4);
  vTurn = mat3(m) / size;
  vAt = position;
  vFace = normal;
  vEye = (cameraPosition - m[3].xyz) * vTurn / size;
  vUp = vec3(0.0, 1.0, 0.0) * vTurn;
  vDie = fract(dot(m[3].xz, vec2(0.137, 0.071)));
  vec4 at = m * vec4(position, 1.0);
  vPlace = at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`

const PRIZE_FRAGMENT = `
uniform float uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec3 vPlace, vAt, vFace, vEye, vUp;
varying mat3 vTurn;
varying float vDie;
#include <common>
${LIT_PARS}
const float H = ${BOX.toFixed(3)};
/** The middle one of three numbers. */
float between(vec3 a) { return a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z)); }
/** How far q lies outside a question mark. */
float markAt(vec2 q) {
  vec2 c = q - vec2(0.0, 0.34);
  float a = atan(c.x, -c.y);
  // The hook runs from the left over the top and down to the middle.
  float hook = abs(length(c) - 0.33);
  if (a > -1.75 && a < 0.55 && c.x < 0.28) hook = min(length(c - vec2(-0.33, 0.05)), length(c - vec2(0.17, -0.28)));
  vec2 stem = q - vec2(0.05, 0.0);
  stem.y -= clamp(stem.y, -0.2, 0.06);
  stem.x -= clamp(stem.y * 0.3, 0.0, 0.1);
  return min(min(hook, length(stem)) - 0.125, length(q - vec2(0.05, -0.56)) - 0.16);
}
void main() {
  vec3 n = normalize(vTurn * vFace);
  vec3 view = normalize(cameraPosition - vPlace);
  vec3 ray = normalize(vAt - vEye);
  // The far side of the box, seen through this one.
  vec3 to = (sign(ray) * (H - 0.03) - vAt) / (ray + vec3(equal(ray, vec3(0.0))) * 1e-4);
  vec3 far = vAt + ray * min(to.x, min(to.y, to.z));
  float turn = dot(far, vec3(0.55, 0.75, 0.35)) * 0.9 + uTime * 0.16 + vDie;
  float swirl = texture2D(uNoise, far.xy * 0.35 + far.z * 0.2 + uTime * 0.03).g;
  vec3 hue = 0.52 + 0.48 * cos(6.2831853 * (turn + swirl * 0.35 + vec3(0.0, 0.33, 0.67)));
  float ribs = smoothstep(0.84, 0.9, between(abs(far) / (H - 0.03)));
  float sun = sunAt(vPlace, n) * cloudAt(vPlace.xz);
  vec3 falls = ambientAt(vec3(0.0, 1.0, 0.0)) * openAt(vPlace) + uSunHue * sun * 0.35 + lampAt(vPlace, n);
  vec3 inner = hue * hue * (falls * (0.5 + 0.7 * swirl) + 0.3 + 0.25 * uNight);
  inner += hue * ribs * 0.45;
  // Something burns in its heart.
  float near = length(vAt + ray * max(0.0, dot(-vAt, ray)));
  inner += mix(hue, vec3(1.0, 0.95, 0.85), 0.6) * exp(-near * near * 11.0) * 0.55;
  // The mark in the middle always looks at the lens.
  vec3 front = normalize(vEye), side = normalize(cross(vUp, front)), top = cross(front, side);
  float run = dot(-vAt, front) / dot(ray, front);
  vec3 p = vAt + ray * run;
  float mark = markAt(vec2(dot(p, side), dot(p, top)) / 0.42);
  float soft = fwidth(mark) + 0.01;
  inner = mix(inner, vec3(0.03, 0.05, 0.2), (1.0 - smoothstep(0.09, 0.09 + soft * 2.0, mark)) * 0.85);
  inner = mix(inner, vec3(1.55, 1.5, 1.35), 1.0 - smoothstep(0.0, soft, mark));
  // Clear glass over it, in a frame of polished gold.
  float f = 0.04 + 0.96 * pow(1.0 - clamp(dot(view, n), 0.0, 1.0), 5.0);
  vec3 glass = inner * (1.0 - f) + envAt(reflect(-view, n), 0.03) * f + glintAt(vec3(0.05), 0.08, n, view) * sun;
  float rim = between(abs(vAt) / H);
  float frame = smoothstep(0.83, 0.85, rim);
  const vec3 GOLD = vec3(1.0, 0.74, 0.32);
  vec3 trim = mirrorAt(GOLD, 0.2, n, view) * 1.1 + glintAt(GOLD, 0.22, n, view) * sun + GOLD * falls * 0.22;
  trim *= 1.0 - 0.55 * smoothstep(0.03, 0.0, abs(rim - 0.85));
  vec3 col = mix(glass, trim, frame);
  gl_FragColor = vec4(airOver(col, vPlace), 0.35);
  #include <colorspace_fragment>
}`

/** Shape and paint of an item box: something bright behind glass. */
export const prizeBox = () => ({
  shape: roundBox(BOX, 0.13),
  paint: new T.ShaderMaterial({
    vertexShader: PRIZE_VERTEX,
    fragmentShader: PRIZE_FRAGMENT,
    defines: litDefines(),
    uniforms: {
      ...lit,
      uTime: clock.uTime,
      uSky: clock.uSky,
      uNoise: clock.uNoise,
    },
  }),
})
