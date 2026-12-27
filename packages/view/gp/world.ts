import * as T from 'three'
import { CLONE_FADE, CLONE_PARS, type Plants } from './clones'
import { lit, litDefines, litKey, LIT_PARS, look, PEEP_PARS } from './light'
import { clamp, hash2, KIND, KINDS, LANE_ACROSS, LANE_ALONG } from './mesh'
import { relief, RICH, RICH_PLANT, RICH_VERTEX } from './paint'
import { rush, type Steps } from './steps'
import { WAY_PARS } from './way'

export { calmed, Pieces, Plot, type Turf } from './tiles'

/** Lists of what to draw: one for each pane, then these. */
export const SPARE = 4
const SUN = 5

/** Shared by every shader that needs the time, the weather or the water. */
export const clock = {
  uTime: { value: 0 },
  uRain: { value: 0 },
  uSky: { value: new T.Color('#b7d4c4') },
  uNoise: { value: null as T.Texture | null },
  /** For each seat, how far its kart has left this picture: 1 is all of it. */
  uHide: { value: new T.Vector4() },
  /** The seat that this camera follows, plus one. */
  uMine: { value: 0 },
  /** 0 by day, 1 on a dark night. */
  uNight: lit.uNight,
}

/** Tiling grain: red road, green leaves, blue rock strata, alpha wood. */
function* grain(): Steps<T.DataTexture> {
  const n = 256
  const px = new Uint8Array(n * n * 4)
  const tile = (x: number, y: number, fx: number, fy: number, seed: number) => {
    const u = (x / n) * fx
    const v = (y / n) * fy
    const ix = Math.floor(u)
    const iy = Math.floor(v)
    const a = u - ix
    const b = v - iy
    const s = a * a * (3 - 2 * a)
    const t = b * b * (3 - 2 * b)
    const g = (i: number, j: number) =>
      hash2(((i + fx) % fx) + seed, ((j + fy) % fy) + seed * 3)
    const p = g(ix, iy)
    const q = g(ix + 1, iy)
    const r = g(ix, iy + 1)
    const w = g(ix + 1, iy + 1)
    return p + (q - p) * s + (r - p) * t + (p - q - r + w) * s * t
  }
  for (let y = 0; y < n; y++) {
    if (y % 32 === 31) yield 'grain'
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      const road = hash2(x, y) * 0.45 + tile(x, y, 12, 12, 1) * 0.55
      const leaf =
        tile(x, y, 6, 6, 2) * 0.5 +
        tile(x, y, 20, 20, 3) * 0.3 +
        tile(x, y, 64, 64, 4) * 0.2
      const rock =
        tile(x, y, 4, 26, 5) * 0.6 +
        tile(x, y, 24, 40, 6) * 0.25 +
        hash2(x + 9, y) * 0.15
      const wood = tile(x, y, 3, 90, 7) * 0.7 + tile(x, y, 30, 40, 8) * 0.3
      px[i] = road * 255
      px[i + 1] = clamp((leaf - 0.5) * 1.7 + 0.5, 0, 1) * 255
      px[i + 2] = clamp((rock - 0.5) * 1.6 + 0.5, 0, 1) * 255
      px[i + 3] = clamp((wood - 0.5) * 1.5 + 0.5, 0, 1) * 255
    }
  }
  const tex = new T.DataTexture(px, n, n, T.RGBAFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/** Leaves that sway and things that jump. Sets `transformed` and `vPlace`. */
const MOTION = `
if (vFx.x > 0.5) {
  float hop = sin(uTime * (4.6 + vFx.y * 2.4) + vFx.y * 40.0);
  transformed.y += max(0.0, hop) * (vFx.x - 0.5) * 0.9;
} else if (vFx.x > 0.0) {
  float gust = vFx.x * 1.5 * (1.0 - 0.6 * uCalm);
  transformed.x += sin(uTime * 1.35 + vFx.y * 6.3 + transformed.x * 0.05) * gust;
  transformed.z += cos(uTime * 1.1 + vFx.y * 9.1 + transformed.z * 0.06) * gust * 0.7;
}
vPlace = transformed;`

const VERTEX = `
attribute vec4 fx;
attribute vec2 lane;
uniform float uTime;
varying vec3 vPlace;
varying vec3 vFacing;
varying vec4 vFx;
varying vec2 vLane;
#ifdef CLONED
varying float vFade;
${CLONE_PARS}
#else
uniform float uCalm;
#endif
#include <common>`

/** Puts a clone in its place, once everything has been read. */
const CLONING = (paint: string, facing: string) => `
#ifdef CLONED
transformed = cloneAt(position);
${facing} = cloneTurn(normal.xyz);
${paint} *= cloneHue();
vFade = grow.w;
vFx.x = 0.0;
vFx.y = fract(fx.y + spot.w);
vLane = vec2(0.0);
#endif`

const MOVE = `
vec3 transformed = position;
vFacing = normal;
vFx = fx;
vLane = lane / vec2(${LANE_ACROSS}.0, ${LANE_ALONG}.0);
${CLONING('vColor', 'vFacing')}
${MOTION}`

// Fog by true distance, so that far stretches can be dropped without a pop.
/**
 * Instanced effects keep their owner's seat in the `kind` slot, so that they
 * can vanish together with a kart that steps out of the way.
 */
export const tagged = (kind: number, seat: number) => kind + 8 * (seat + 1)

/** Unpacks `tagged` into `kind`, `left` (1 if its kart is there) and `gone`. */
export const UNTAG = (slot: string) => `
  float code = floor(${slot} + 0.5);
  float who = floor(code / 8.0);
  float kind = code - who * 8.0;
  float left = 1.0 - dot(uHide, vec4(equal(vec4(who), vec4(1.0, 2.0, 3.0, 4.0))));
  bool gone = left < 0.03;`

export const ROUND_FOG = `
#ifdef USE_FOG
  vFogDepth = length(mvPosition.xyz);
#endif`

const FRAGMENT = `
uniform float uTime, uCalm;
uniform float uRain;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec3 vPlace;
varying vec3 vFacing;
varying vec4 vFx;
#ifdef CLONED
varying float vFade;
#endif
float roadness = 0.0;
vec3 glowing = vec3(0.0);
vec3 facing = vec3(0.0, 1.0, 0.0);
#include <common>
${LIT_PARS}
${WAY_PARS}
${PEEP_PARS}`

/** What phones show for the newer kinds, from 16 on. */
const PLAINER = [
  'road rock wood brick leaf plain plain plain plain plain plain rock stucco',
  'gloss leaf leaf wood metal wood metal gloss plain',
]
  .join(' ')
  .split(' ')
  .map((k) => KIND[k as keyof typeof KIND].toFixed(1))

const TINT = `
#include <color_fragment>
{
  facing = normalize(vFacing);
  vec3 side = abs(facing);
  vec2 q = side.y > 0.55 ? vPlace.xz : side.x > side.z ? vPlace.zy : vPlace.xy;
  const float plainer[${PLAINER.length}] = float[${PLAINER.length}](${PLAINER.join(', ')});
  float kind = floor(vFx.z * ${KINDS}.0 + 0.5);
  if (kind > 15.5) kind = plainer[int(kind) - 16];
  if (kind > 5.5 && kind < 6.5) kind = 0.0;
  if (kind > 9.5 && kind < 10.5) {
    // A window is lit from within at night.
    glowing = diffuseColor.rgb * uNight * (fract(vFx.y * 7.31 + 0.61) > 0.28 ? 1.0 : 0.06);
    diffuseColor.rgb *= 1.0 - 0.6 * uNight;
  }
  if (kind < 3.5) {
    vec4 pick = vec4(kind < 0.5, kind > 0.5 && kind < 1.5, kind > 1.5 && kind < 2.5, kind > 2.5);
    vec4 depth = vec4(0.34, 0.5, 0.62, 0.42);
    float g = dot(texture2D(uNoise, q * 0.085), pick) * 0.65
      + dot(texture2D(uNoise, q * 0.31), pick) * 0.35;
    diffuseColor.rgb *= 1.0 + (g - 0.5) * dot(depth, pick);
    roadness = pick.x * step(0.55, side.y);
    if (pick.y > 0.5 && vFx.x <= 0.0)
      diffuseColor.rgb = turfed(diffuseColor.rgb, texture2D(uNoise, vPlace.xz * 0.0085).g, texture2D(uNoise, vPlace.xz * 0.037 + 0.3).g);
  }
  if (vLane.y > 4.0 && side.y > 0.55) {
    float s = mod(vLane.y - 8.0, 1600.0);
    float lat = vLane.x;
    vec4 way = wayAt(s, 0.0);
    vec2 wide = fwidth(vec2(lat, s)) + 1e-4;
    bool loose = kind > 1.5 && kind < 2.5 || kind > 10.5 && kind < 11.5;
    if (vFx.w > 0.0 && vFx.w <= 0.5) {
      // The bed of a river: no wheel wears it.
    } else if (loose) {
      float x = lat - way.z + (texture2D(uNoise, vec2(s * 0.007, 0.4)).g - 0.5) * 1.6;
      diffuseColor.rgb *= 1.0 - 0.2 * exp(-square((abs(x) - 0.62) * 3.0)) - 0.1 * exp(-x * x * 0.2);
    } else diffuseColor.rgb *= 1.0 - 0.6 * rubberOn(s, lat, way, wide) * (kind > 2.5 && kind < 3.5 ? 0.6 : 1.0);
    if (kind > 2.5 && kind < 3.5) {
      float clear = 1.0 - smoothstep(0.3, 0.9, wide.y / 0.46);
      float board = floor(s / 0.46);
      diffuseColor.rgb *= 1.0 + clear * (0.3 * hash11(board) - 0.15 - 0.45 * seam(s, 0.46, 0.014, wide.y));
    }
    if (vLane.y < 1600.0 && (loose || kind < 0.5)) {
      vec4 bank = wayAt(s, lat < 0.0 ? 2.0 : 3.0);
      float tuft = texture2D(uNoise, q * 0.21).g * 0.6 + texture2D(uNoise, q * 0.73).g * 0.4;
      float e = min(way.x + lat, way.y - lat);
      diffuseColor.rgb = mix(diffuseColor.rgb, bank.rgb * (0.7 + 0.5 * tuft),
        bank.a * smoothstep(0.0, 0.16, tuft - 0.3 - e * 0.4));
    }
  }
  if (uFrost > 0.0 && (kind < 9.5 || kind > 10.5) && vFx.w <= 0.5) {
    float patchy = texture2D(uNoise, q * 0.027).g * 0.5
      + texture2D(uNoise, vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6) * 0.13).g * 0.5;
    float white = frostOn(facing.y, patchy) * (roadness > 0.0 ? 0.24 : 0.9);
    if (vFx.w > 0.0) white *= smoothstep(0.0, 0.3, vPlace.y);
    if (kind > 1.5 && kind < 2.5) white *= 1.0 - 0.6 * smoothstep(0.85, 0.96, facing.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, RIME, white);
  }
  diffuseColor.rgb *= 1.0 - uRain * (0.16 + 0.24 * roadness);
}`

const LIGHT = `
#include <emissivemap_fragment>
totalEmissiveRadiance += glowing;
// Glowing paint burns brighter once the sun is down.
if (vFx.w > 0.5) totalEmissiveRadiance += diffuseColor.rgb * (vFx.w - 0.5)
  * (abs(vFx.z * ${KINDS}.0 - ${KIND.room}.0) < 0.5 ? 3.2 : 2.0 + 4.0 * uNight);
else if (vFx.w > 0.0) {
  float deep = clamp(-vPlace.y / 8.0, 0.0, 1.0);
  if (vPlace.y < 0.0) {
    float a = texture2D(uNoise, vPlace.xz * 0.055 + vec2(uTime * 0.021, uTime * 0.013)).g;
    float b = texture2D(uNoise, vPlace.zx * 0.062 - vec2(uTime * 0.017, uTime * 0.024)).g;
    float web = 1.0 - smoothstep(0.0, 0.13, abs(a - b));
    diffuseColor.rgb *= mix(vec3(0.72, 0.95, 0.95), vec3(0.4, 0.66, 0.76), deep);
    totalEmissiveRadiance += vec3(0.2, 0.42, 0.4) * web * web * (1.0 - 0.55 * deep) * max(0.15, abs(facing.y));
  } else diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.0, 1.6, vPlace.y));
}`

const DIM = `
#include <aomap_fragment>
#ifdef LAMPS
reflectedLight.indirectDiffuse += diffuseColor.rgb * lampAt(vPlace, facing) * 0.8;
#endif`

const GLOSS = `
if (uRain * roadness > 0.0) {
  float graze = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
  float pool = smoothstep(0.42, 0.62, texture2D(uNoise, vPlace.xz * 0.03).g);
  outgoingLight = mix(outgoingLight, uSky, uRain * roadness * (0.12 + 0.55 * graze) * (0.35 + 0.65 * pool));
}
#include <opaque_fragment>`

const PEEP = `
#include <clipping_planes_fragment>
#ifdef PEEP
peep(vPlace, normalize(vFacing).y);
#endif`

/** Only the outline of scenery, with the same holes: see `Sieve`. */
const BARE = `
uniform float uTime, uCalm;
varying vec3 vPlace;
varying vec4 vFacing;
#ifdef CLONED
varying float vFade;
#endif
${PEEP_PARS}
void main() {
${CLONE_FADE}
#ifdef PEEP
  peep(vPlace, normalize(vFacing.xyz).y);
#endif
  gl_FragColor = vec4(1.0);
}`
/** For each fine material of scenery the one that draws nothing but its depth. */
const bares = new WeakMap<T.Material, T.Material>()

/**
 * Notes how far away the scenery is before any of it is painted. Leaves stand a
 * dozen deep, and painting all that nobody sees took most of each frame.
 */
export class Sieve {
  private scene = new T.Scene()

  constructor() {
    this.scene.matrixWorldAutoUpdate = false
  }

  /** Lends these meshes, which stay where they are, to `draw`. */
  lend(
    meshes: readonly T.Mesh[],
    back: T.Color | null,
    draw: (scene: T.Scene) => void,
  ) {
    const { scene } = this
    const mine = meshes.flatMap((mesh) => {
      const mat = mesh.material as T.Material
      const bare = bares.get(mat)
      return bare ? [{ mesh, mat, bare }] : []
    })
    for (const { mesh, bare } of mine) mesh.material = bare
    scene.children = mine.map((m) => m.mesh)
    scene.background = back
    draw(scene)
    scene.children = []
    for (const { mesh, mat } of mine) mesh.material = mat
  }
}

/**
 * One material for all scenery. Vertex data says what it looks like. The fine
 * one does all of its own light: see paint.ts and light.ts.
 */
export function sceneryMaterial(
  both = false,
  /** For `Clones`, and for those that change from one level to the next. */
  clones: 'CLONED' | 'CLONE_FADING' | null = null,
  /** Only what `plantlike` allows, and only those far off. */
  plants: Plants = false,
): T.Material {
  clock.uNoise.value ??= rush(grain())
  const side = both ? T.DoubleSide : T.FrontSide
  const defines: Record<string, unknown> = { ...litDefines() }
  if (clones) defines.CLONED = defines[clones] = 1
  if (plants === 'far') defines.AFAR = 1
  if (look.fine) {
    lit.uRelief.value ??= rush(relief())
    const make = {
      vertexShader: RICH_VERTEX(
        CLONING('vPaint', 'vFacing.xyz') + MOTION,
        `#ifdef CLONED\nvarying float vFade;\n${CLONE_PARS}\n#else\nuniform float uCalm;\n#endif`,
      ),
      defines,
      uniforms: { ...clock, ...lit },
      side,
    }
    const mat = new T.ShaderMaterial({
      ...make,
      fragmentShader: plants ? RICH_PLANT : RICH,
    })
    const bare = new T.ShaderMaterial({
      ...make,
      fragmentShader: BARE,
      colorWrite: false,
      // A hair behind the true surface, which must still win.
      polygonOffset: true,
      polygonOffsetFactor: 0.5,
      polygonOffsetUnits: 2,
    })
    bares.set(mat, bare)
    mat.addEventListener('dispose', () => bare.dispose())
    return mat
  }
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side })
  Object.assign(mat, { defines })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, clock, lit)
    // Scenery is drawn in stretches, not in batches: see scenery.ts.
    shader.vertexShader = `#undef USE_BATCHING\n${shader.vertexShader}`
      .replace('#include <common>', VERTEX)
      .replace('#include <begin_vertex>', MOVE)
      .replace('#include <fog_vertex>', ROUND_FOG)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', FRAGMENT)
      .replace('#include <clipping_planes_fragment>', PEEP)
      .replace('#include <color_fragment>', CLONE_FADE + TINT)
      .replace('#include <emissivemap_fragment>', LIGHT)
      .replace('#include <aomap_fragment>', DIM)
      .replace('#include <opaque_fragment>', GLOSS)
    if (look.gloom)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight = gloomy(outgoingLight, vPlace);\n#include <opaque_fragment>',
      )
  }
  mat.customProgramCacheKey = () => 'gp-scenery' + litKey() + clones
  return mat
}

export function dropGrain() {
  clock.uNoise.value?.dispose()
  clock.uNoise.value = null
  lit.uRelief.value?.dispose()
  lit.uRelief.value = null
  lit.uWay.value?.dispose()
  lit.uWay.value = null
}

/** Paints what every surface needs, bit by bit, before the first material. */
export function* prepare(): Steps<void> {
  clock.uNoise.value ??= yield* grain()
  yield 'grain'
  if (look.fine) lit.uRelief.value ??= yield* relief()
  yield 'relief'
}
