import * as T from 'three'
import { at } from '../../gp/track'
import type { GpTrack } from '../../gp/types'
import { MAT } from '../cast/mats'
import { placeOf, stickers } from './decal-sheet'
import { lit, litDefines, litKey, LIT_PARS, look } from './light'
import { hash } from './mesh'
import { clock } from './world'

/**
 * What drivers and karts are made of: fur, cloth, lacquer, chrome, rubber,
 * glass. One shader draws all of it, so that a kart is one draw call. Each
 * corner carries its material (`cast/mats.ts`), two colours with a mask between
 * them, and how hidden it lies.
 */

/** Noise in a cube that tiles: two of fine grain, cells, and slow clouds. */
let grain: T.Data3DTexture | null = null
function grainOf() {
  if (grain) return grain
  const n = 32
  const px = new Uint8Array(n * n * n * 4)
  const at = (x: number, y: number, z: number) =>
    ((x + n) % n) + (((y + n) % n) + ((z + n) % n) * n) * n
  const cells = 8
  const spots: number[] = []
  for (let i = 0; i < cells ** 3 * 3; i++) spots.push(hash(i * 1.37 + 4))
  const slow = (x: number, y: number, z: number, m: number, seed: number) => {
    const [fx, fy, fz] = [(x / n) * m, (y / n) * m, (z / n) * m]
    const [ix, iy, iz] = [Math.floor(fx), Math.floor(fy), Math.floor(fz)]
    const s = (v: number) => v * v * (3 - 2 * v)
    const [u, v, w] = [s(fx - ix), s(fy - iy), s(fz - iz)]
    const g = (a: number, b: number, c: number) =>
      hash(((ix + a) % m) + ((iy + b) % m) * 17 + ((iz + c) % m) * 289 + seed)
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t
    return lerp(
      lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v),
      lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v),
      w,
    )
  }
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = at(x, y, z) * 4
        px[i] = hash(i + 0.5) * 255
        px[i + 1] = hash(i * 1.7 + 91) * 255
        // How far to the nearest of one spot in each cell.
        const size = n / cells
        const [cx, cy, cz] = [x, y, z].map((v) => Math.floor(v / size))
        let near = 9
        for (let a = -1; a < 2; a++)
          for (let b = -1; b < 2; b++)
            for (let c = -1; c < 2; c++) {
              const wrap = (v: number) => (v + cells) % cells
              const k =
                (wrap(cx + a) + (wrap(cy + b) + wrap(cz + c) * cells) * cells) *
                3
              const d = Math.hypot(
                (cx + a + spots[k]) * size - x,
                (cy + b + spots[k + 1]) * size - y,
                (cz + c + spots[k + 2]) * size - z,
              )
              near = Math.min(near, d / size)
            }
        px[i + 2] = Math.min(1, near) * 255
        px[i + 3] =
          (slow(x, y, z, 4, 3) * 0.62 + slow(x, y, z, 11, 7) * 0.38) * 255
      }
  grain = new T.Data3DTexture(px, n, n, n)
  grain.format = T.RGBAFormat
  grain.wrapS = grain.wrapT = grain.wrapR = T.RepeatWrapping
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.needsUpdate = true
  return grain
}

/** What can change from kart to kart and from frame to frame. */
export type CoatUniforms = {
  /** Mud, up to 1, and how wet it is. */
  uMud: { value: number }
  uWet: { value: number }
  /** Which way the air pushes fur, in the world. */
  uWind: { value: T.Vector3 }
  /** Longest fur in metres, and layers it is drawn in. */
  uPelt: { value: number }
  uLayers: { value: number }
  /** How large the pattern of fur and cloth is. */
  uWeave: { value: number }
}

const VERTEX = `
varying vec3 vViewPosition;
varying vec3 vPlace;
varying vec3 vRest;
varying vec3 vRestN;
// At the edge of a tiny triangle a value may be read from outside it, where
// paint and shade fall below nothing: black specks. Centroid stays inside.
centroid varying vec3 vBend;
varying vec2 vMap;
centroid varying vec4 vTone;
centroid varying vec4 vAlt;
centroid varying vec3 vSurf;
flat varying int vKind;
#ifdef CRYSTAL
varying vec3 vRay;
flat varying vec3 vHeart;
flat varying mat3 vTurn;
#endif
attribute vec4 tone;
attribute vec4 alt;
attribute vec4 surf;
#ifdef SHELL
varying float vLayer;
uniform float uPelt, uLayers;
uniform vec3 uWind;
#endif
#include <common>
#include <fog_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
  // Colours are stored as their square roots, which keeps the dark ones smooth.
  vTone = vec4(tone.rgb * tone.rgb, tone.a);
  vAlt = vec4(alt.rgb * alt.rgb, alt.a);
  vKind = int(surf.x * 255.0 + 0.5);
  vSurf = surf.yzw;
  if (vKind == ${MAT.glow}) vTone.rgb *= 1.0 + surf.y * 4.0;
  vMap = uv;
  vRest = position;
  #include <beginnormal_vertex>
  vRestN = objectNormal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
#ifdef USE_INSTANCING
  mat3 own3 = mat3(instanceMatrix);
  objectNormal = own3 * (objectNormal / vec3(dot(own3[0], own3[0]), dot(own3[1], own3[1]), dot(own3[2], own3[2])));
  transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
#ifdef CRYSTAL
  // The way from the lens to here, as the box sees it.
  float grown = dot(own3[0], own3[0]);
  vRay = position - transpose(own3) * (cameraPosition - instanceMatrix[3].xyz) / grown;
  vHeart = instanceMatrix[3].xyz;
  vTurn = own3 / sqrt(grown);
#endif
#endif
#ifdef USE_INSTANCING_COLOR
  // Copies of one thing in many colours: only what is drawn white takes it.
  float blank = step(0.985, min(tone.r, min(tone.g, tone.b)));
  vTone.rgb *= mix(vec3(1.0), instanceColor, blank);
  vAlt.rgb *= mix(vec3(1.0), instanceColor, step(0.985, min(alt.r, min(alt.g, alt.b))));
#endif
  vec4 at = modelMatrix * vec4(transformed, 1.0);
  vec3 out3 = normalize(mat3(modelMatrix) * objectNormal);
#ifdef SHELL
  vLayer = (float(gl_InstanceID) + 1.0) / uLayers;
  float len = surf.z * uPelt * length(mat3(modelMatrix) * objectNormal);
  at.xyz += out3 * len * vLayer;
  // Hair hangs a little and gives way to the wind, its tips the most.
  vec3 pull = vec3(0.0, -0.45, 0.0) + uWind;
  pull -= out3 * dot(pull, out3);
  at.xyz += pull * len * vLayer * vLayer;
#endif
  vPlace = at.xyz;
  vBend = mat3(viewMatrix) * out3;
  vec4 mvPosition = viewMatrix * at;
  gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
  #include <clipping_planes_vertex>
  vViewPosition = -mvPosition.xyz;
  #include <fog_vertex>
#ifdef USE_FOG
  vFogDepth = length(mvPosition.xyz);
#endif
}`

const FRAGMENT = `
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
uniform float uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
uniform sampler2D uStickers;
uniform highp sampler3D uGrain;
uniform float uMud, uWet, uShine, uWeave;
varying vec3 vPlace;
#ifdef SCAN
/** Two planes across the road: normal and distance. Between them all is bare. */
uniform vec4 uScanIn, uScanOut;
uniform float uScan;
#endif
varying vec3 vRest;
varying vec3 vRestN;
centroid varying vec3 vBend;
varying vec2 vMap;
centroid varying vec4 vTone;
centroid varying vec4 vAlt;
centroid varying vec3 vSurf;
flat varying int vKind;
#ifdef CRYSTAL
varying vec3 vRay;
flat varying vec3 vHeart;
flat varying mat3 vTurn;
#endif
#ifdef SHELL
varying float vLayer;
uniform float uLayers;
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
${LIT_PARS}
uniform float uBrakes, uBeams;
#ifdef CRYSTAL
uniform vec4 uAsk;
#endif
uniform float uFade, uMask;
/** Roughness that also covers bumps too small to see, or they would flash. */
float steadied(float rough, vec3 n) {
  vec3 x = dFdx(n), y = dFdy(n);
  float a = rough * rough;
  return sqrt(sqrt(min(1.0, a * a + min(0.5 * (dot(x, x) + dot(y, y)), 0.2))));
}
vec3 toWorld(vec3 v) { return normalize((vec4(v, 0.0) * viewMatrix).xyz); }

/** What a mirror sees that points this way: a studio, or the course. */
vec3 around(vec3 d, float rough) {
#if defined(STUDIO)
  // Two long soft lamps over a pale floor.
  float up = d.y;
  vec3 c = mix(vec3(0.42, 0.42, 0.5), vec3(0.75, 0.84, 1.0), smoothstep(-0.2, 0.9, up));
  c = mix(vec3(0.3, 0.26, 0.28), c, smoothstep(-0.25 - rough, 0.12 + rough, up));
  float soft = 0.05 + rough * 0.6;
  float key = smoothstep(0.42 + soft, 0.42 - soft, abs(d.x + 0.45)) * smoothstep(0.3 - soft, 0.3 + soft, up) * smoothstep(0.92 + soft, 0.92 - soft, up);
  float rim = smoothstep(0.16 + soft, 0.16 - soft, abs(d.x - 0.72)) * smoothstep(-0.1 - soft, -0.1 + soft, up);
  return c + (vec3(1.0, 0.93, 0.82) * key * 2.6 + vec3(0.6, 0.8, 1.0) * rim * 1.7) / (1.0 + rough * 2.4);
#elif defined(ENV_AT)
  return envAt(d, rough);
#else
  // Rough things see a wide patch, so the horizon between sky and ground blurs.
  vec3 far = skyAt(normalize(d + vec3(0.0, rough * 0.25, 0.0)));
  return mix(far, mix(uEarth, uSky, 0.5) * 0.7, rough * 0.35);
#endif
}
/** How much a surface mirrors at this angle, by its roughness. */
vec3 mirror(vec3 f0, float rough, float facing) {
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a = min(r.x * r.x, exp2(-9.28 * facing)) * r.x + r.y;
  vec2 ab = vec2(-1.04, 1.04) * a + r.zw;
  return f0 * ab.x + ab.y;
}
/** One lamp mirrored in a surface. */
vec3 gleam(vec3 n, vec3 v, vec3 l, float rough, vec3 f0) {
  vec3 h = normalize(v + l);
  float a = rough * rough, a2 = a * a;
  float nl = clamp(dot(n, l), 0.0, 1.0), nv = clamp(dot(n, v), 0.001, 1.0);
  float nh = clamp(dot(n, h), 0.0, 1.0), vh = clamp(dot(v, h), 0.0, 1.0);
  float d = nh * nh * (a2 - 1.0) + 1.0;
  float D = a2 / (3.14159 * d * d + 1e-6);
  float k = a * 0.5 + 0.001;
  float G = 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));
  vec3 F = f0 + (1.0 - f0) * exp2(-9.0 * vh);
  return F * min(D * G * nl, 60.0);
}
#ifdef CRYSTAL
/**
 * What is inside a box of thick glass: walls that glow in all colours, bright
 * where they meet, and a question mark that turns in the middle. Alpha is how
 * much of it hides the road behind.
 */
vec4 insideOf(vec3 p, vec3 n) {
  vec3 ray = normalize(vRay);
  vec3 bent = refract(ray, n, 0.7);
  const float H = 0.54;
  vec3 p0 = clamp(p, -H, H);
  vec3 far = (sign(bent) * H - p0) * sign(bent) / max(abs(bent), vec3(1e-4));
  float t = min(far.x, min(far.y, far.z));
  vec3 q = p0 + bent * t;
  float turn = dot(q, vec3(0.55, 0.75, 0.4)) * 0.62 + uTime * 0.16 + vHeart.x * 0.07;
  vec3 hue = 0.5 + 0.5 * cos(6.2832 * (turn + vec3(0.0, 0.33, 0.67)));
  vec3 c = mix(hue * hue * 1.05, vec3(1.0), 0.02);
  vec3 a = abs(q) / H;
  float hi = max(a.x, max(a.y, a.z)), lo = min(a.x, min(a.y, a.z)), mid = a.x + a.y + a.z - hi - lo;
  float edge = smoothstep(0.84, 1.0, mid);
  c = c * (0.55 + 0.35 * mid) + edge * (0.5 + 0.5 * hue) * 1.1;
  // Sparks that drift inside.
  vec3 dust = texture(uGrain, q * 0.9 + vec3(0.0, uTime * 0.05, 0.0)).rgb;
  c += smoothstep(0.93, 1.0, dust.r) * 1.4 * step(0.4, dust.g);
  float solid = 0.62 + 0.3 * edge;
  // The mark: layers behind each other give it a side.
  // Seen straight through the glass, or its faces would cut it up.
  vec3 out3 = normalize(vTurn * ray), from = vTurn * p;
  vec3 look = normalize(vec3(vHeart.x - cameraPosition.x, 0.0, vHeart.z - cameraPosition.z));
  float swing = sin(uTime * 1.7 + vHeart.x + vHeart.z) * 0.55;
  look = vec3(look.x * cos(swing) - look.z * sin(swing), 0.0, look.x * sin(swing) + look.z * cos(swing));
  vec3 side = vec3(-look.z, 0.0, look.x);
  float down = max(dot(out3, look), 0.12);
  for (int i = 5; i >= 0; i--) {
    float at = (float(i) - 2.5) * 0.036;
    vec3 x = from + out3 * ((at - dot(from, look)) / down);
    vec2 uv = vec2(dot(x, side), x.y) / 0.84 + 0.5;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) continue;
    float ink = textureLod(uStickers, vec2(uAsk.x + uv.x * uAsk.z, uAsk.y + uv.y * uAsk.w), 0.0).a;
    ink = smoothstep(0.4, 0.6, ink);
    vec3 tone = i == 0 ? mix(vec3(1.25, 0.86, 0.2), vec3(1.7, 1.62, 1.4), uv.y) : vec3(0.7, 0.24, 0.03);
    c = mix(c, tone, ink);
    solid = max(solid, ink);
  }
  return vec4(c, solid);
}
#endif
#ifdef RICH
/** Bends a normal by a height and how it changes across and up the picture. */
vec3 emboss(vec3 n, float hx, float hy) {
  vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition);
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1);
  vec3 g = sign(det) * (hx * r1 + hy * r2);
  return normalize(abs(det) * n + g);
}
float weave(vec2 q, float slant) {
  // Threads over and under each other.
  vec2 a = abs(fract(q) - 0.5);
  float turn = step(0.5, fract((floor(q.x) + floor(q.y) * (1.0 + slant)) * 0.5));
  return mix(1.0 - a.x * 2.0 * 0.8 - a.y * 0.5, 1.0 - a.y * 2.0 * 0.8 - a.x * 0.5, turn);
}
float braid(vec2 q) {
  // Rows of knitted loops, each a V.
  q.x += abs(fract(q.y) - 0.5) * 0.0;
  vec2 c = fract(q) - 0.5;
  float v = abs(abs(c.x) - 0.24 + c.y * 0.24);
  return smoothstep(0.24, 0.02, v) * (0.75 + 0.25 * cos(c.y * 6.283));
}
float hide(vec2 q) {
  // Scales in rows, each over the next.
  float best = 0.0;
  for (int i = 0; i < 2; i++) {
    float row = floor(q.y) + float(i);
    vec2 c = vec2(fract(q.x + 0.5 * mod(row, 2.0)) - 0.5, q.y - row);
    float d = length(c * vec2(1.15, 0.92));
    best = max(best, (1.0 - smoothstep(0.5, 0.66, d)) * (0.45 + 0.55 * clamp(c.y + 0.6, 0.0, 1.0)));
  }
  return best;
}
/** The height of what a surface is woven or grown of, in 0..1. */
float reliefAt(vec3 p, vec2 q) {
  if (vKind == ${MAT.fur}) {
    float a = textureLod(uGrain, vec3(q.x, q.y * 0.16, 0.3) * uWeave, 0.0).r;
    float b = textureLod(uGrain, vec3(q.x * 0.36, q.y * 0.07, 0.7) * uWeave, 0.0).g;
    return a * 0.5 + b * 0.5;
  }
  if (vKind == ${MAT.cloth}) {
    float n = mix(34.0, 12.0, vSurf.z) * uWeave;
    vec3 w = abs(vRestN);
    vec2 s = w.x > max(w.y, w.z) ? p.zy : w.y > w.z ? p.xz : p.xy;
    return weave(s / 0.16 * n, 0.0);
  }
  if (vKind == ${MAT.knit}) return braid(q * vec2(7.0, 7.0) * uWeave);
  if (vKind == ${MAT.leather}) return textureLod(uGrain, p * 7.0 * uWeave, 0.0).b;
  if (vKind == ${MAT.scale}) return hide(q * vec2(3.0, 3.4) * uWeave);
  if (vKind == ${MAT.straw}) {
    vec2 c = q * vec2(9.0, 7.0) * uWeave;
    return sqrt(max(0.0, 1.0 - pow(abs(fract(c.y) - 0.5) * 2.0, 2.0))) * (0.7 + 0.3 * sin((c.x + floor(c.y) * 0.5) * 6.283));
  }
  if (vKind == ${MAT.wood}) return textureLod(uGrain, p * vec3(9.0, 9.0, 0.9), 0.0).r * 0.6 + textureLod(uGrain, p * vec3(2.4, 2.4, 0.25), 0.0).g * 0.4;
  if (vKind == ${MAT.feather}) return 0.5 + 0.5 * sin((q.y * 24.0 + abs(q.x) * 16.0) * uWeave);
  if (vKind == ${MAT.rubber}) return textureLod(uGrain, p * 5.0, 0.0).r;
  if (vKind == ${MAT.skin}) return textureLod(uGrain, p * 9.0 * uWeave, 0.0).b;
  return 0.0;
}
#endif

void main() {
  #include <clipping_planes_fragment>
  #include <logdepthbuf_fragment>
#ifdef SCAN
  float scan = min(dot(vPlace, uScanIn.xyz) - uScanIn.w, uScanOut.w - dot(vPlace, uScanOut.xyz));
  if (uScan < 0.5) scan = -1.0;
#if SCAN == 1
  if (scan > 0.0) discard;
#else
  if (scan < 0.0) discard;
#endif
#endif
  if (uMask > 0.5) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec4 diffuseColor = vec4(diffuse, opacity);
  vec3 normal = normalize(vBend);
  vec3 sleek = normal;
  vec3 view = normalize(vViewPosition);
  vec3 solid = toWorld(normal);
  float gloss = vSurf.x, wear = vSurf.z;
  float hidden = vAlt.a;
  vec3 step3 = fwidth(vRest);
  /** Metres of the model in one pixel. */
  float px = max(length(step3) * 0.7, 1e-5);

#ifdef SHELL
  // Each hair stands in a cell of its own, thinner toward its tip.
  vec3 p = vRest * 135.0 * uWeave;
  vec3 cell = floor(p);
  vec4 luck = texelFetch(uGrain, ivec3(mod(cell, 32.0)), 0);
  vec3 off = fract(p) - 0.5 - (luck.xyz - 0.5) * 0.5;
  off -= vRestN * dot(off, vRestN);
  float tall = 0.45 + 0.55 * fract(luck.x * 7.0 + luck.y * 3.0);
  float thick = 0.62 * (1.0 - vLayer / tall);
  float blur = clamp(px * 135.0 * uWeave, 0.04, 1.0);
  float cover = smoothstep(-blur, blur, (thick - length(off)) * 1.2);
  // From afar the hairs run together.
  float haze = smoothstep(0.6, 1.5, px * 135.0 * uWeave);
  cover = mix(cover, clamp(1.15 - vLayer * 1.5, 0.0, 1.0), haze);
  if (cover < 0.06 || vLayer > tall + blur) discard;
#endif

  // Where one colour gives way to the other, and how ragged that edge is.
  float mask = vTone.a * 2.0 - 1.0;
  float slope = length(fwidth(mask)) / px;
  float torn = 0.0;
#ifdef RICH
  float high = 0.0, hx = 0.0, hy = 0.0;
  float fine = 1.0 - smoothstep(0.0016, 0.007, px * uWeave);
  if (vKind != ${MAT.paint} && vKind != ${MAT.metal} && vKind != ${MAT.eye} && fine > 0.0) {
    vec3 rx = dFdx(vRest), ry = dFdy(vRest);
    vec2 ux = dFdx(vMap), uy = dFdy(vMap);
    // Where a pattern runs together, such as at the tip of a nose, it fades.
    if (vKind == ${MAT.scale}) fine *= 1.0 - smoothstep(15.0, 26.0, length(vec2(length(ux), length(uy))) / px * 0.7);
    high = reliefAt(vRest, vMap);
    hx = reliefAt(vRest + rx, vMap + ux) - high;
    hy = reliefAt(vRest + ry, vMap + uy) - high;
  }
#endif
  if (vKind == ${MAT.fur}) {
    float n = texture(uGrain, vec3(vMap.x * 0.8, vMap.y * 0.12, 0.3) * uWeave).r;
    torn = (n - 0.5) * 0.05 / uWeave;
  }
  float soft = max(length(fwidth(mask)) * 0.75, 0.002);
  vec3 base = mix(vTone.rgb, vAlt.rgb, smoothstep(-soft, soft, mask + torn * min(slope, 14.0)));

  if (vKind == 1 || vKind == 15 || vKind == 18) {
    float mark = vSurf.z * 2.0 - 1.0;
    float edge2 = max(fwidth(mark) * 0.75, 0.002);
    float drawn = smoothstep(-edge2, edge2, mark + torn * min(fwidth(mark) / px, 14.0));
    base *= mix(vec3(1.0), vec3(0.17, 0.145, 0.135), drawn * step(0.004, vSurf.z));
    wear = 0.0;
  }

  float rough = mix(0.95, 0.22, gloss);
  /** How much the sun glints on it, beside a polished thing. */
  float glint = 0.35 + 0.65 * gloss;
  vec3 f0 = vec3(0.04);
  /** Light that bends round: fur and cloth catch it past the edge. */
  float wrap = 0.12, fuzz = 0.0, lacquer = 0.0, metal = 0.0, own = 0.0;
  vec3 through = vec3(0.0);

  if (vKind == ${MAT.fur}) {
    rough = 0.82; wrap = 0.36; fuzz = 0.75; f0 = vec3(0.03); glint = 0.2;
    // White hair lets light through, so its roots are not dark.
    float pale = smoothstep(0.3, 0.8, min(base.r, min(base.g, base.b)));
#ifdef RICH
    base *= mix(1.0, mix(0.7, 0.86, pale) + mix(0.6, 0.28, pale) * high, fine);
    normal = emboss(normal, hx, hy, 0.012 / uWeave * fine);
#endif
    // Hair is never one colour.
    float drift = texture(uGrain, vRest * 0.9 * uWeave).a;
    base *= 0.86 + 0.28 * drift;
#ifdef SHELL
    base *= mix(0.62, 0.84, pale) + mix(0.62, 0.24, pale) * vLayer;
    base *= mix(0.86 + 0.28 * luck.z, 1.0, max(haze, pale * 0.7));
#endif
  } else if (vKind == ${MAT.cloth}) {
    rough = 0.86; wrap = 0.24; fuzz = 0.5; glint = 0.12;
#ifdef RICH
    base *= mix(1.0, 0.72 + 0.42 * high, fine * 0.9);
    normal = emboss(normal, hx, hy, 0.0022 / uWeave * fine);
#endif
    base *= 0.93 + 0.14 * texture(uGrain, vRest * 0.7).a;
  } else if (vKind == ${MAT.knit}) {
    rough = 0.95; wrap = 0.36; fuzz = 0.9; glint = 0.0;
#ifdef RICH
    base *= mix(0.86, 0.5 + 0.62 * high, fine);
    normal = emboss(normal, hx, hy, 0.012 / uWeave * fine);
#endif
  } else if (vKind == ${MAT.leather}) {
    rough = mix(0.72, 0.36, gloss); fuzz = 0.08;
#ifdef RICH
    base *= mix(1.0, 0.8 + 0.34 * high, fine);
    normal = emboss(normal, hx, hy, 0.0035 * fine);
#endif
    base *= 0.85 + 0.3 * texture(uGrain, vRest * 0.8).a;
  } else if (vKind == ${MAT.paint}) {
    lacquer = gloss; rough = 0.42; f0 = mix(vec3(0.04), base * 0.6 + 0.04, wear * 0.6);
#ifdef RICH
    // Flakes, each tilted its own way. They blend into a shimmer from afar.
    vec3 q = vRest * 230.0;
    vec4 f = texelFetch(uGrain, ivec3(mod(floor(q), 32.0)), 0);
    float glitter = wear * (1.0 - smoothstep(0.0025, 0.008, px));
    normal = normalize(normal + (f.xyz - 0.5) * 0.36 * glitter);
    base *= 1.0 + (f.y - 0.5) * 0.5 * glitter;
#endif
    // Deeper where it turns away, as good paint is.
    float turn = clamp(dot(sleek, view), 0.0, 1.0);
    base *= mix(0.62, 1.08, smoothstep(0.0, 0.8, turn));
  } else if (vKind == ${MAT.metal}) {
    // Gold is half enamel: a flat coin that only mirrors is as dark as the
    // woods behind the lens.
    float gilt = smoothstep(0.45, 0.8, 1.0 - min(base.r, min(base.g, base.b)) / max(max(base.r, max(base.g, base.b)), 0.01));
    metal = 1.0 - 0.45 * gilt; own = 0.14 * gilt; rough = mix(0.55, 0.07, gloss);
#ifdef RICH
    float brush = texture(uGrain, vec3(vMap.x * 0.3, vMap.y * 9.0, 0.4)).r - 0.5;
    rough = clamp(rough + brush * 0.24 * (1.0 - gloss), 0.05, 1.0);
    base *= 1.0 + brush * 0.3 * (1.0 - gloss);
#endif
    // Straw, purple, then blue, as steel turns when it has been hot.
    float heat = wear * (0.75 + 0.5 * texture(uGrain, vRest * 2.0).a);
    vec3 burnt = mix(vec3(0.95, 0.75, 0.42), vec3(0.62, 0.32, 0.6), smoothstep(0.25, 0.6, heat));
    burnt = mix(burnt, vec3(0.24, 0.42, 0.85), smoothstep(0.55, 0.95, heat));
    base = mix(base, burnt, smoothstep(0.05, 0.35, heat) * 0.8);
  } else if (vKind == ${MAT.rubber}) {
    rough = mix(0.92, 0.5, gloss); f0 = vec3(0.03);
#ifdef RICH
    base *= mix(1.0, 0.8 + 0.4 * high, fine);
#endif
    // Dust from the road.
    base = mix(base, vec3(0.2, 0.17, 0.14), 0.16 * smoothstep(0.35, 0.8, texture(uGrain, vRest * 1.4).a));
  } else if (vKind == ${MAT.glass}) {
    lacquer = 1.0; rough = 0.3; f0 = vec3(0.05);
    // Coated like good goggles: deep in the middle, another colour at the rim,
    // and a window or two that slide over it.
    float turn = 1.0 - clamp(dot(sleek, view), 0.0, 1.0);
    base = mix(base * 0.42, base.brg * 0.5 + base * 0.7, smoothstep(0.05, 0.75, turn));
    base *= 0.75 + 0.7 * smoothstep(-0.2, 0.6, sleek.y);
    float slide = sleek.x * 0.8 - sleek.y * 0.45;
    float pane = smoothstep(0.05, 0.075, slide) * smoothstep(0.24, 0.215, slide) + 0.6 * smoothstep(0.28, 0.3, slide) * smoothstep(0.37, 0.35, slide);
    base += vec3(0.3, 0.34, 0.4) * pane;
    own = max(wear, pane * 0.5);
  } else if (vKind == ${MAT.skin}) {
    rough = mix(0.7, 0.18, gloss); wrap = 0.4; f0 = vec3(0.045);
    through = base * vec3(0.5, 0.16, 0.12);
#ifdef RICH
    normal = emboss(normal, hx, hy, -0.0025 * wear / uWeave * fine);
#endif
  } else if (vKind == ${MAT.eye}) {
    // Uv is the angle from the middle of the pupil: 1 is a right angle.
    float r = length(vMap), side = atan(vMap.y, vMap.x);
    float big = gloss;
    float edge = max(fwidth(r), 0.004);
    float in1 = 1.0 - smoothstep(big - edge, big + edge, r);
    float k = clamp(r / max(big, 0.01), 0.0, 1.0);
    // Threads in the iris, dark at its rim, lit from below.
    float thread = texture(uGrain, vec3(side * 1.6, k * 0.12, 0.2)).r;
    vec3 iris = vTone.rgb * (0.55 + 0.75 * thread * smoothstep(0.2, 0.7, k) + 0.5 * smoothstep(0.2, -0.75, vMap.y / big));
    iris *= mix(1.0, 0.22, smoothstep(0.78, 1.0, k));
    // A round pupil, or a tall narrow one.
    vec2 pq = wear > 0.5 ? vMap / vec2(mix(0.16, 0.62, (wear - 0.5) * 2.0), 0.8) : vMap / max(0.2 + wear, 0.01);
    float pupil = 1.0 - smoothstep(big - edge * 1.5, big + edge * 1.5, length(pq));
    iris = mix(iris, vec3(0.012, 0.01, 0.02), pupil);
    base = mix(vAlt.rgb * (0.82 + 0.18 * smoothstep(1.0, 0.4, r)), iris, in1);
    // Two windows, always on the same side.
    vec2 w1 = (vMap - vec2(0.2, 0.3) * (0.4 + big * 0.75)) / (big * 0.34), w2 = (vMap - vec2(-0.24, -0.3) * (0.4 + big * 0.7)) / (big * 0.17);
    own = 0.0;
    float win = 1.0 - smoothstep(0.85, 1.05, length(w1));
    win = max(win, 0.7 * (1.0 - smoothstep(0.8, 1.1, length(w2))));
    base = mix(base, vec3(1.0), win);
    own = win * 0.85;
    lacquer = 0.3; rough = 0.3; wrap = 0.3; hidden *= 0.8;
  } else if (vKind == ${MAT.wood}) {
    rough = mix(0.85, 0.4, gloss); lacquer = gloss * 0.35;
#ifdef RICH
    base *= mix(1.0, 0.62 + 0.72 * high, max(fine, 0.35));
    normal = emboss(normal, hx, hy, 0.006 * fine);
#endif
  } else if (vKind == ${MAT.feather}) {
    rough = mix(0.8, 0.4, gloss); wrap = 0.4; fuzz = 0.35;
#ifdef RICH
    base *= mix(1.0, 0.84 + 0.24 * high, fine);
    base *= mix(0.72, 1.0, smoothstep(0.01, 0.06, abs(vMap.x)));
    normal = emboss(normal, hx, hy, 0.004 * fine);
#endif
  } else if (vKind == ${MAT.decal}) {
    vec4 pic = texture2D(uStickers, vMap);
    // A sticker on the back stays easy to read in the shade.
    hidden = max(hidden, 0.8);
    if (wear > 0.5) {
      // Printed on rubber: small letters blend into it from afar.
      base = mix(vec3(0.014, 0.015, 0.021), pic.rgb, pic.a * 0.9); rough = 0.6;
    } else {
      if (pic.a < 0.5) discard;
      base = pic.rgb * vTone.rgb; lacquer = gloss; rough = 0.45;
    }
  } else if (vKind == ${MAT.glow}) {
    own = 1.0;
    // Brake lamps and head lamps wait for their switch.
    float on = wear > 0.75 ? uBeams : wear > 0.25 ? uBrakes : 1.0;
    base *= mix(wear > 0.75 ? 0.62 : 0.16, 1.0, on);
    lacquer = 0.9;
  } else if (vKind == ${MAT.scale}) {
    rough = mix(0.6, 0.3, gloss); wrap = 0.24; f0 = vec3(0.05);
    through = base * 0.12;
#ifdef RICH
    base *= mix(1.0, 0.55 + 0.6 * high, fine * 0.85);
    normal = emboss(normal, hx, hy, 0.006 / uWeave * fine);
#endif
  } else if (vKind == ${MAT.straw}) {
    rough = 0.7; wrap = 0.24; fuzz = 0.2;
#ifdef RICH
    base *= mix(0.92, 0.42 + 0.74 * high, fine);
    normal = emboss(normal, hx, hy, 0.006 * fine);
#endif
  } else if (vKind == ${MAT.latex}) {
    // Seen flat on, the skin is thin and light comes through. At its edge one
    // looks through more of it, so its colour is deeper there.
    float turn = 1.0 - clamp(dot(sleek, view), 0.0, 1.0);
    lacquer = gloss * 0.9; rough = 0.6; wrap = 0.55; glint = 0.12;
    vec3 deep = base * base * 0.85 + base * 0.12;
    base = mix(base, deep, smoothstep(0.25, 1.0, turn) * 0.85);
    through = base * 0.8;
  } else if (vKind == ${MAT.stitch}) {
    rough = 0.8;
    float dash = abs(fract(vMap.y * 8.0) - 0.5);
    if (dash > 0.36) base = vAlt.rgb;
  }

  else if (vKind == ${MAT.paper}) {
    // Paper with foil in its print, laid on from the side that it faces.
    vec3 side = abs(vRestN);
    vec2 q = 4.5 * (side.y > 0.7 ? vRest.xz : side.x > side.z ? vRest.zy : vRest.xy);
    float ink = 0.0;
    if (wear < 0.17) {
      vec2 c = fract(q) - 0.5;
      float odd = mod(floor(q.x) + floor(q.y), 2.0);
      float a = atan(c.x, c.y), r = length(c);
      ink = odd < 0.5 ? smoothstep(0.03, -0.03, r - 0.2 - 0.1 * cos(a * 5.0)) : smoothstep(0.03, -0.03, r - 0.13);
    } else if (wear < 0.5) {
      float d = fract((q.x + q.y) * 0.9);
      ink = smoothstep(0.02, 0.05, d) * smoothstep(0.46, 0.43, d) + smoothstep(0.6, 0.62, d) * smoothstep(0.7, 0.68, d);
    } else if (wear < 0.83) {
      vec2 c = fract(q * 0.8 + vec2(0.5 * mod(floor(q.y * 0.8), 2.0), 0.0)) - 0.5;
      float r = length(c), a = mod(atan(c.x, c.y), 1.0472) - 0.5236;
      vec2 arm = r * vec2(cos(a), abs(sin(a)));
      float d = min(arm.y, min(abs(arm.x - 0.2 - arm.y * 0.6) + step(0.11, arm.y), abs(arm.x - 0.3 - arm.y * 0.6) + step(0.08, arm.y)) * 0.8);
      ink = smoothstep(0.045, 0.02, d) * step(r, 0.42);
    } else {
      vec2 c = fract(q * 0.85 + vec2(0.5 * mod(floor(q.y * 0.85), 2.0), 0.0)) - 0.5;
      float tier = c.y < 0.0 ? 0.0 : 1.0;
      float half2 = tier > 0.5 ? (0.36 - c.y) * 0.6 : (0.1 - c.y) * 0.62;
      ink = smoothstep(0.02, -0.02, abs(c.x) - half2) * step(-0.3, c.y) + step(abs(c.x), 0.045) * step(-0.4, c.y) * step(c.y, -0.28);
    }
    ink = clamp(ink, 0.0, 1.0);
    base = mix(vTone.rgb, vAlt.rgb, ink);
    metal = ink * 0.55; rough = mix(0.42, 0.28, ink); lacquer = gloss * 0.6; f0 = vec3(0.05);
  }

#ifdef CRYSTAL
  vec4 inside = insideOf(vRest, normalize(vRestN));
  lacquer = 1.0; rough = 0.1;
  base = vec3(0.0);
#endif
#ifndef SHELL
  // Mud thrown up from below. It dries and dulls whatever it covers.
  if (uMud > 0.01 && vKind != ${MAT.glow} && vKind != ${MAT.eye}) {
    float blot = texture(uGrain, vRest * vec3(1.1, 0.8, 0.9)).a * 0.55 + texture(uGrain, vRest * 5.0).a * 0.3 + texture(uGrain, vRest * 3.0).r * 0.15;
    float low = 1.0 - smoothstep(0.15, 1.25, vRest.y);
    float mud = smoothstep(0.66, 0.74, blot * 0.62 + low * 0.34 + uMud * 0.3 - 0.06) * min(1.0, uMud * 2.5);
    base = mix(base, vec3(0.115, 0.07, 0.04) * (0.7 + 0.6 * blot), mud * 0.9);
    rough = mix(rough, 0.92, mud); lacquer *= 1.0 - mud; metal *= 1.0 - mud; fuzz *= 1.0 - mud;
  }
#endif
  // Water darkens cloth and fur and lays a film on all of it.
  if (uWet > 0.01) {
    float soak = uWet * (1.0 - lacquer) * (1.0 - metal);
    base *= 1.0 - 0.42 * soak;
    rough = mix(rough, 0.3, soak * 0.75);
    fuzz *= 1.0 - soak;
    lacquer = max(lacquer, uWet * 0.35);
  }

  // Light. The sun may be behind something; the sky may be hidden.
  float sunlit = 1.0, open = 1.0;
#ifdef FINE
  // Drivers are the heroes: shade never swallows them.
  sunlit = mix(0.2, 1.0, sunAt(vPlace, solid) * cloudAt(vPlace.xz));
  open = openAt(vPlace + vec3(0.0, 0.5, 0.0));
#endif
  vec3 bumped = toWorld(normal);
  float facing = clamp(dot(sleek, view), 0.0, 1.0);
  f0 = mix(f0, base, metal);
  vec3 matt = base * (1.0 - metal);
  vec3 lamp = vec3(0.0), shine = vec3(0.0), sky = vec3(0.0), film = vec3(0.0);
  float shut = mix(1.0, hidden, 0.7);
#if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
    vec3 l = directionalLights[i].direction;
    vec3 c = directionalLights[i].color * (i == 0 ? sunlit * shut : 1.0);
    float nl = dot(normal, l);
    lamp += c * max(0.0, (nl + wrap) / (1.0 + wrap)) * RECIPROCAL_PI;
    lamp += c * through * max(0.0, 0.4 - abs(nl)) * RECIPROCAL_PI;
#ifndef SHELL
    shine += c * gleam(normal, view, l, rough, f0) * mix(glint, 1.0, metal);
    if (lacquer > 0.01) film += c * gleam(sleek, view, l, 0.09, vec3(0.05)) * lacquer;
#endif
    // Fuzz lights up along the edge, most of all with the sun behind it.
    float edge = pow(1.0 - facing, 2.6);
    lamp += c * fuzz * edge * (0.25 + 0.75 * max(0.0, dot(-view, l))) * RECIPROCAL_PI * smoothstep(-0.5, 0.2, nl);
  }
#endif
#if defined(ENV_AT) && defined(FINE) && !defined(STUDIO)
  sky = roundAt(bumped) * mix(open, 1.0, 0.4) + bounceAt(vPlace, bumped, sunlit);
#elif NUM_HEMI_LIGHTS > 0
  for (int i = 0; i < NUM_HEMI_LIGHTS; i++)
    sky += getHemisphereLightIrradiance(hemisphereLights[i], normal) * RECIPROCAL_PI;
#endif
#if !defined(STUDIO) && defined(FINE) && !defined(ENV_AT)
  sky *= mix(open, 1.0, 0.4) * mix(vec3(1.04, 1.12, 1.24), vec3(1.14), sunlit);
#endif
  sky *= hidden;
  sky += sky * fuzz * pow(1.0 - facing, 3.0) * 0.6;
#ifndef STUDIO
  sky += lampAt(vPlace, bumped);
  // After dark a little light of their own keeps drivers easy to find.
  sky += uNight * vec3(0.13, 0.12, 0.12);
#endif
  vec3 ambient = matt * sky;
#ifndef SHELL
  rough = steadied(rough, normal);
  vec3 ray = toWorld(reflect(-view, normal));
  vec3 mirrored = around(ray, rough) * mirror(f0, rough, clamp(dot(normal, view), 0.0, 1.0));
  // What lies hidden mirrors other parts of itself, not the sky.
  mirrored *= hidden * mix(0.55, 1.0, open) * uShine;
  if (lacquer > 0.01) {
    vec3 top = toWorld(reflect(-view, sleek));
    vec3 f = mirror(vec3(0.045), 0.06, facing) * lacquer;
    matt *= 1.0 - f;
    film += around(top, 0.06) * f * mix(hidden, 1.0, 0.25) * mix(0.55, 1.0, open);
  }
  ambient += mirrored;
#endif
  vec3 outgoingLight = matt * lamp + ambient + shine + film + emissive * (0.35 + 0.65 * base);
  outgoingLight = mix(outgoingLight, base, own);
  // Glass that burns: hottest where it faces the lens, and still shiny.
  if (vKind == ${MAT.glow}) outgoingLight = base * mix(0.62, 1.18, pow(facing, 1.4)) + film;
#ifndef STUDIO
  outgoingLight = gloomy(outgoingLight, vPlace);
#endif
#if defined(FINE) && !defined(STUDIO)
  float total = dot(outgoingLight, vec3(0.333)) + 1e-4;
  diffuseColor.a = clamp(dot(ambient, vec3(0.333)) / total, 0.0, 1.0);
#endif
#ifdef SHELL
  diffuseColor.a = cover;
#endif
#ifdef SOAP
  // A film of water: clear in the middle, and all colours toward its rim.
  float bent = 1.0 - facing;
  float thick = bent * 2.2 + 0.5 * texture(uNoise, vRest.xy * 0.35 + uTime * 0.03).r + vRest.y * 0.5 + uTime * 0.06;
  vec3 hue = 0.55 + 0.45 * cos(6.2832 * (thick + vec3(0.0, 0.33, 0.67)));
  outgoingLight = hue * (0.35 + 0.9 * bent) + film * 1.6 + shine;
  diffuseColor.a = clamp(0.16 + 0.75 * pow(bent, 1.7) + dot(film + shine, vec3(0.4)), 0.0, 1.0);
#endif
#ifdef CRYSTAL
  float skin = pow(1.0 - facing, 3.0);
  outgoingLight = inside.rgb * (1.0 - skin * 0.7) + film * 1.4 + skin * 0.3;
  diffuseColor.a = clamp(max(inside.a, skin) + dot(film, vec3(0.5)), 0.0, 1.0);
#endif
#if defined(SCAN) && SCAN == 2
  // Bodywork that rays go through: an outline, and little more.
  float hull = pow(1.0 - facing, 3.0);
  outgoingLight = mix(vec3(0.01, 0.09, 0.32), vec3(0.2, 0.6, 1.3), hull);
  diffuseColor.a = 0.07 + 0.5 * hull;
#endif
#if defined(SCAN) && SCAN == 3
  // Bones shine by themselves, and are thinner toward their rims.
  outgoingLight = vTone.rgb * mix(vec3(0.05, 0.3, 0.75), vec3(1.15), pow(facing, 1.3)) * (0.35 + 0.65 * vAlt.a);
#endif
#ifdef SCAN
  // The edge of the rays runs over everything as a line of light.
  float edge = exp(-pow(scan / 0.035, 2.0)) * step(0.5, uScan);
  outgoingLight += vec3(0.5, 1.3, 2.4) * edge;
  diffuseColor.a = max(diffuseColor.a, edge);
#endif
#if defined(GHOST) && !defined(SCAN)
  // Mostly an outline, so that the road shows through.
  float veil = pow(1.0 - facing, 1.6);
  outgoingLight = mix(outgoingLight * 1.1, vec3(0.62, 0.92, 1.0), 0.42 + 0.5 * veil);
  diffuseColor.a = uFade * (0.34 + 0.6 * veil);
#endif
#ifndef GHOST
  // A rival that leaves the picture. See veiled() below.
  if (uFade < 0.99) {
#if defined(SHELL) || defined(SOAP) || defined(CRYSTAL) || defined(SCAN) && SCAN == 2
    diffuseColor.a *= uFade;
#else
    diffuseColor.a = uFade;
#endif
  }
#endif
  gl_FragColor = vec4(max(outgoingLight, vec3(0.0)), diffuseColor.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`.replaceAll(/emboss\(normal, hx, hy, ([^;]+)\);/g, (_, k) => {
  // Heights are shares of 1: give them their depth in metres.
  return `emboss(normal, hx * (${k}), hy * (${k}));`
})

export type CoatOpts = {
  /** Draws fur in layers instead of the surface itself. */
  shell?: boolean
  /** Lit by lamps in a room instead of by a course. */
  studio?: boolean
  /** Seen through. `uFade` from 0 to 1 is how much of it there is. */
  ghost?: boolean
  /**
   * For a course with an X-ray tunnel: 1 is left out where the rays are, 2 is
   * a see-through skin that is only there, and 3 are the bones in it.
   */
  scan?: 1 | 2 | 3
  /** The glass box that items come in. */
  crystal?: boolean
  /** Soap bubbles. */
  soap?: boolean
  /** Leaves its depth behind and no colour. */
  mask?: boolean
}

/** The one material of a driver in a kart. */
export function coatMaterial(uniforms: CoatUniforms, opts: CoatOpts = {}) {
  const { shell = false, studio = false, ghost = false } = opts
  const { crystal = false, soap = false, scan = 0, mask = false } = opts
  const rich = studio || look.fine
  const mat = new T.MeshLambertMaterial()
  const defines: Record<string, string> = studio ? {} : litDefines()
  defines.COAT = '1'
  if (rich) defines.RICH = ''
  if (studio) defines.STUDIO = ''
  if (shell) defines.SHELL = ''
  if (ghost) {
    defines.GHOST = ''
    mat.transparent = true
    mat.depthWrite = false
  }
  if (scan) defines.SCAN = String(scan)
  if (scan === 2) {
    mat.transparent = true
    mat.depthWrite = false
  }
  if (crystal) {
    defines.CRYSTAL = ''
    mat.transparent = true
  }
  if (soap) {
    defines.SOAP = ''
    mat.transparent = true
    mat.depthWrite = false
  }
  Object.assign(mat, { defines })
  if (shell) {
    mat.alphaToCoverage = true
    // The skin below is drawn first and hides most of the hairs behind it.
    mat.polygonOffset = false
    if (studio) {
      // These pictures are laid over the colours of a menu. A hair must not
      // make a hole in the skin that it grows on.
      mat.blending = T.CustomBlending
      mat.blendSrc = T.OneFactor
      mat.blendDst = T.ZeroFactor
      mat.blendSrcAlpha = T.OneFactor
      mat.blendDstAlpha = T.OneFactor
    }
  }
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, clock, lit, scans, uniforms, {
      uGrain: { value: grainOf() },
      uStickers: { value: stickers() },
      uMask: { value: +mask },
    })
    if (crystal) {
      const [x0, y0, x1, y1] = placeOf('ask')
      s.uniforms.uAsk = { value: new T.Vector4(x0, y0, x1 - x0, y1 - y0) }
    }
    s.vertexShader = VERTEX
    s.fragmentShader = FRAGMENT
  }
  const key = `coat${studio ? '-studio' : litKey()}${rich ? '-rich' : ''}${shell ? '-shell' : ''}${ghost ? '-ghost' : ''}${crystal ? '-crystal' : ''}${soap ? '-soap' : ''}${scan ? '-scan' + scan : ''}`
  mat.customProgramCacheKey = () => key
  if (mask) mat.colorWrite = false
  // Three gives a solid thing with usual blending a shader of its own. Without
  // blending a coat looks the same, and keeps its shader when it fades: a new
  // one in the middle of a race would hold up the picture. See veiled().
  if (!mat.transparent && mat.blending === T.NormalBlending)
    mat.blending = T.NoBlending
  // While it is half there. The film keeps the share of ambient light in its
  // alpha, and that stays as it is.
  mat.blendSrc = T.SrcAlphaFactor
  mat.blendDst = T.OneMinusSrcAlphaFactor
  mat.blendSrcAlpha = T.ZeroFactor
  mat.blendDstAlpha = T.OneFactor
  return mat
}

/**
 * Lets a coat be half there, like glass: its depth is drawn first and then its
 * colours once, so that nobody sees the seat through the driver. The mask has
 * the same shader, so nothing new has to be linked.
 */
export function veiled(
  mat: T.MeshLambertMaterial,
  uniforms: CoatUniforms,
  opts: CoatOpts,
) {
  let mask: T.Material | null = null
  mat.onBeforeRender = (gl, scene, cam, shape, o, group) => {
    if (!mat.transparent) return
    mask ??= coatMaterial(uniforms, { ...opts, mask: true })
    gl.renderBufferDirect(cam, scene as T.Scene, shape, mask, o, group as never)
  }
  const set = (half: boolean) => {
    mat.transparent = half
    mat.blending = half ? T.CustomBlending : T.NoBlending
  }
  fading.set(mat, set)
  return { set, dispose: () => mask?.dispose() }
}

/**
 * Coats that can fade. A graphics driver finishes a shader once more for each
 * way to blend it, which takes a moment, so `GpWorld.rehearse` shows them half
 * there before anybody drives.
 */
export const fading = new WeakMap<T.Material, (half: boolean) => void>()

/** Where the rays of a tunnel are. There is one tunnel in the world at a time. */
export const scans = {
  uScanIn: { value: new T.Vector4() },
  uScanOut: { value: new T.Vector4() },
}

/** Puts the planes of the rays across the road at these two stations. */
export function scanAt(track: GpTrack, [s0, s1]: readonly [number, number]) {
  for (const [s, plane] of [
    [s0, scans.uScanIn.value],
    [s1, scans.uScanOut.value],
  ] as const) {
    const p = at(track, s, 0)
    const [x, z] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
    plane.set(x, 0, z, p.x * x + p.z * z)
  }
}

export const coatUniforms = (): CoatUniforms & {
  uShine: { value: number }
  uFade: { value: number }
  /** From 0 to 1: brake lamps, and head lamps. */
  uBrakes: { value: number }
  uBeams: { value: number }
  /** 1 while it is near the rays. */
  uScan: { value: number }
} => ({
  uMud: { value: 0 },
  uWet: { value: 0 },
  uWind: { value: new T.Vector3() },
  uPelt: { value: 0.1 },
  uLayers: { value: 12 },
  uWeave: { value: 1 },
  uShine: { value: 1 },
  uFade: { value: 1 },
  uBrakes: { value: 0 },
  uBeams: { value: 0 },
  uScan: { value: 0 },
})
