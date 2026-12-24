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
