import * as T from 'three'
import { CLONE_FADE, CLONE_PARS } from './clones'
import { lit, litDefines, litKey, LIT_LOOP, LIT_PARS, look } from './light'
import { clamp, hash2, LANE_ACROSS, LANE_ALONG } from './mesh'
import { relief, RICH_NORMAL, RICH_SHADE, RICH_TINT, RICH_VARS } from './paint'
import { rush, type Steps } from './steps'
import { WAY_PARS } from './way'

export { calmed, Pieces, Plot, Scenery, type Turf } from './scenery'

/** Shared by every shader that needs the time, the weather or the water. */
export const clock = {
  uTime: { value: 0 },
  uRain: { value: 0 },
  uSky: { value: new T.Color('#b7d4c4') },
  uNoise: { value: null as T.Texture | null },
  /** 1 for each seat whose kart this camera leaves out. */
  uHide: { value: new T.Vector4() },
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

const VERTEX = `
attribute vec4 fx;
attribute vec2 lane;
uniform float uTime;
varying vec3 vPlace;
varying vec3 vFacing;
varying vec4 vFx;
varying vec2 vLane;
#ifdef FINE
attribute vec4 calm;
varying vec4 vCalm;
#endif
#ifdef CLONED
varying float vFade;
${CLONE_PARS}
#endif
#include <common>`

const MOVE = `
vFx = fx;
#ifdef CLONED
vec3 transformed = cloneAt(position);
vFacing = cloneTurn(normal.xyz);
vColor *= cloneHue();
vFade = grow.w;
vFx.x = 0.0;
vFx.y = fract(fx.y + spot.w);
vLane = vec2(0.0);
#else
vec3 transformed = position;
vFacing = normal;
vLane = lane / vec2(${LANE_ACROSS}.0, ${LANE_ALONG}.0);
if (fx.x > 0.5) {
  float hop = sin(uTime * (4.6 + fx.y * 2.4) + fx.y * 40.0);
  transformed.y += max(0.0, hop) * (fx.x - 0.5) * 0.9;
} else if (fx.x > 0.0) {
  float gust = fx.x * 1.5;
  transformed.x += sin(uTime * 1.35 + fx.y * 6.3 + position.x * 0.05) * gust;
  transformed.z += cos(uTime * 1.1 + fx.y * 9.1 + position.z * 0.06) * gust * 0.7;
}
#endif
vPlace = transformed;
#ifdef FINE
vCalm = calm;
#endif`

// Fog by true distance, so that far stretches can be dropped without a pop.
/**
 * Instanced effects keep their owner's seat in the `kind` slot, so that they
 * can vanish together with a kart that steps out of the way.
 */
export const tagged = (kind: number, seat: number) => kind + 8 * (seat + 1)

/** Unpacks `tagged` into `kind` and `gone`. */
export const UNTAG = (slot: string) => `
  float code = floor(${slot} + 0.5);
  float who = floor(code / 8.0);
  float kind = code - who * 8.0;
  bool gone = dot(uHide, vec4(equal(vec4(who), vec4(1.0, 2.0, 3.0, 4.0)))) > 0.5;`

export const ROUND_FOG = `
#ifdef USE_FOG
  vFogDepth = length(mvPosition.xyz);
#endif`

const FRAGMENT = `
uniform float uTime;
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
#ifndef FINE
vec3 glowing = vec3(0.0);
#endif
vec3 facing = vec3(0.0, 1.0, 0.0);
#include <common>
${LIT_PARS}
${WAY_PARS}`

const TINT = `
#include <color_fragment>
{
  facing = normalize(vFacing);
  vec3 side = abs(facing);
  vec2 q = side.y > 0.55 ? vPlace.xz : side.x > side.z ? vPlace.zy : vPlace.xy;
  float kind = floor(vFx.z * 16.0 + 0.5);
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
  * (vFx.z > 0.92 ? 3.2 : 2.0 + 4.0 * uNight);
else if (vFx.w > 0.0) {
  float deep = clamp(-vPlace.y / 8.0, 0.0, 1.0);
  if (vPlace.y < 0.0) {
#ifdef FINE
    // Two nets of light that slide over each other.
    vec2 drift = vec2(uTime * 0.013, uTime * 0.009);
    vec2 bend = (texture2D(uNoise, vPlace.xz * 0.03 + drift).rg - 0.5) * 0.05;
    float web = min(texture2D(uRelief, vPlace.xz * 0.023 + bend + drift).b, texture2D(uRelief, vPlace.zx * 0.031 - bend - drift.yx).b + 0.06);
    web = 0.9 * (1.0 - smoothstep(0.0, 0.42, web));
#else
    float a = texture2D(uNoise, vPlace.xz * 0.055 + vec2(uTime * 0.021, uTime * 0.013)).g;
    float b = texture2D(uNoise, vPlace.zx * 0.062 - vec2(uTime * 0.017, uTime * 0.024)).g;
    float web = 1.0 - smoothstep(0.0, 0.13, abs(a - b));
#endif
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

/** One lambert material for all scenery. Vertex data says what it looks like. */
export function sceneryMaterial(
  both = false,
  /** For `Clones`, and for those that change from one level to the next. */
  clones: 'CLONED' | 'CLONE_FADING' | null = null,
) {
  clock.uNoise.value ??= rush(grain())
  const { fine } = look
  if (fine) lit.uRelief.value ??= rush(relief())
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: both ? T.DoubleSide : T.FrontSide,
  })
  const defines: Record<string, unknown> = litDefines()
  if (clones) defines.CLONED = defines[clones] = 1
  Object.assign(mat, { defines })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, clock, lit)
    // Scenery is drawn in stretches, not in batches: see scenery.ts.
    shader.vertexShader = `#undef USE_BATCHING\n${shader.vertexShader}`
      .replace('#include <common>', VERTEX)
      .replace('#include <begin_vertex>', MOVE)
      .replace('#include <fog_vertex>', ROUND_FOG)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', fine ? FRAGMENT + RICH_VARS : FRAGMENT)
      .replace(
        '#include <color_fragment>',
        CLONE_FADE + (fine ? RICH_TINT : TINT),
      )
      .replace('#include <emissivemap_fragment>', LIGHT)
    shader.fragmentShader = fine
      ? shader.fragmentShader
          .replace('#include <normal_fragment_begin>', RICH_NORMAL)
          .replace('#include <lights_fragment_begin>', LIT_LOOP)
          .replace('#include <aomap_fragment>', RICH_SHADE)
      : shader.fragmentShader
          .replace('#include <aomap_fragment>', DIM)
          .replace('#include <opaque_fragment>', GLOSS)
  }
  mat.customProgramCacheKey = () => 'gp-scenery' + litKey()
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
