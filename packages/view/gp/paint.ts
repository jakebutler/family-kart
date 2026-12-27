import * as T from 'three'
import { CLONE_FADE } from './clones'
import { CALMED, LIT_PARS, PEEP_PARS } from './light'
import { hash2, KIND, KINDS, LANE_ACROSS, LANE_ALONG, plantlike } from './mesh'
import { SKIN_PARS, skinAt, type SkinName } from './skins'
import type { Steps } from './steps'
import { WAY_PARS } from './way'

/**
 * What each `KIND` looks like up close on medium and high quality. Phones use
 * the plain grain in world.ts.
 */

type Look = {
  /** Its surface in `skins.ts`, how many times its true size, and its relief. */
  skin: SkinName
  size?: number
  relief?: number
  /** Multiplies the roughness of the surface. */
  rough?: number
  /** 0..1: metal, and a coat of clear lacquer over all. */
  metal?: number
  coat?: number
  /** The pattern runs along the grain of the shape. Otherwise it lies level. */
  grain?: boolean
  /** How much of the tint in the surface shows. */
  tint?: number
  /**
   * How much of the surface shows once more, four times as large. It is what
   * the eye sees of a wall across the road, where the fine grain has blurred.
   */
  wide?: number
}

/** The plain facts of each kind. The shader below adds what is special. */
export const LOOKS: Record<keyof typeof KIND, Look> = {
  road: { skin: 'asphalt', wide: 0.5 },
  leaf: { skin: 'lawn' },
  rock: { skin: 'rock', wide: 0.8 },
  wood: { skin: 'wood', wide: 0.5, grain: true },
  plain: { skin: 'paint', wide: 0.8 },
  snow: { skin: 'snow', wide: 0.5 },
  wet: { skin: 'asphalt', wide: 0.4 },
  brick: { skin: 'brick', size: 1.5 },
  tile: { skin: 'glaze', size: 1.4 },
  metal: { skin: 'panel', wide: 0.5, metal: 0.85 },
  glass: { skin: 'paint', relief: 0.25, rough: 0.12, tint: 0 },
  sand: { skin: 'sand', wide: 0.5 },
  foam: { skin: 'snow', relief: 0.5 },
  stucco: { skin: 'plaster', wide: 0.9 },
  gloss: { skin: 'paint', wide: 0.25, relief: 0.5, rough: 0.8, coat: 1 },
  room: { skin: 'plaster', wide: 0.5, relief: 0.4 },
  concrete: { skin: 'concrete', wide: 0.9 },
  bark: { skin: 'bark' },
  planks: { skin: 'planks', grain: true },
  roof: { skin: 'roof' },
  hedge: { skin: 'hedge' },
  fabric: { skin: 'fabric' },
  cardboard: { skin: 'cardboard', wide: 0.4, grain: true },
  rubber: { skin: 'rubber', wide: 0.5 },
  peel: { skin: 'peel', wide: 0.4 },
  carpet: { skin: 'carpet' },
  candy: { skin: 'candy' },
  dirt: { skin: 'dirt', wide: 0.6 },
  plaster: { skin: 'plaster', wide: 0.8, relief: 0.35 },
  chrome: { skin: 'brushed', metal: 1, rough: 0.25, relief: 0.4, grain: true },
  lawn: { skin: 'lawn' },
  foliage: { skin: 'paint', relief: 0, tint: 0 },
  straw: { skin: 'thatch', grain: true },
  steel: { skin: 'brushed', metal: 1, grain: true },
  flute: { skin: 'flute', grain: true },
  foil: { skin: 'foil', metal: 1 },
  tape: { skin: 'foil', relief: 0.12, rough: 0.6, coat: 1, tint: 0.4 },
  bulb: { skin: 'paint', relief: 0, rough: 0.3, tint: 0, coat: 0.6 },
}

const f3 = (v: number) => v.toFixed(3)
const all = Object.entries(LOOKS).sort(
  ([a], [b]) => KIND[a as keyof typeof KIND] - KIND[b as keyof typeof KIND],
)
const TABLES = `
/** Layer, size, relief and tint of each kind. */
const vec4 MAKE[${all.length}] = vec4[${all.length}](${all
  .map(
    ([, l]) =>
      `vec4(${skinAt(l.skin)}, ${f3(1 / (l.size ?? 1))}, ${f3(l.relief ?? 1)}, ${f3(l.tint ?? 1)})`,
  )
  .join(', ')});
/** Roughness, metal, coat, and whether it follows the grain. */
const vec4 SHEEN[${all.length}] = vec4[${all.length}](${all
  .map(
    ([, l]) =>
      `vec4(${f3(l.rough ?? 1)}, ${f3(l.metal ?? 0)}, ${f3(l.coat ?? 0)}, ${l.grain ? '1.0' : '0.0'})`,
  )
  .join(', ')});
/** How much of it shows once more, larger. */
const float WIDE[${all.length}] = float[${all.length}](${all.map(([, l]) => f3(l.wide ?? 0)).join(', ')});
`

/** Slopes of a bumpy field in red and green, cells in blue, speckle in alpha. */
export function* relief(): Steps<T.DataTexture> {
  const n = 256
  const high = new Float32Array(n * n)
  const wave = (cells: number, seed: number, gain: number) => {
    const g = new Float32Array(cells * cells)
    for (let i = 0; i < g.length; i++)
      g[i] = hash2((i % cells) + seed, Math.floor(i / cells) + seed * 3)
    for (let y = 0; y < n; y++) {
      const v = (y / n) * cells
      const iy = Math.floor(v)
      const t = (v - iy) ** 2 * (3 - 2 * (v - iy))
      const r0 = (iy % cells) * cells
      const r1 = ((iy + 1) % cells) * cells
      for (let x = 0; x < n; x++) {
        const u = (x / n) * cells
        const ix = Math.floor(u)
        const s = (u - ix) ** 2 * (3 - 2 * (u - ix))
        const a = g[r0 + ix] + (g[r0 + ((ix + 1) % cells)] - g[r0 + ix]) * s
        const b = g[r1 + ix] + (g[r1 + ((ix + 1) % cells)] - g[r1 + ix]) * s
        high[y * n + x] += (a + (b - a) * t) * gain
      }
    }
  }
  wave(8, 1, 1)
  wave(18, 2, 0.6)
  yield 'relief'
  wave(41, 3, 0.36)
  wave(96, 4, 0.2)
  yield 'relief'
  // One point in each square; blue is the distance to the nearest.
  const cells = 16
  const px = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) {
    if (y % 32 === 31) yield 'relief'
    for (let x = 0; x < n; x++) {
      const at = (i: number, j: number) =>
        high[((j + n) % n) * n + ((i + n) % n)]
      const u = (x / n) * cells
      const v = (y / n) * cells
      let best = 9
      let next = 9
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const cx = Math.floor(u) + i
          const cy = Math.floor(v) + j
          const mx = (cx + cells) % cells
          const my = (cy + cells) % cells
          const d = Math.hypot(
            cx + hash2(mx + 5, my) - u,
            cy + hash2(mx, my + 7) - v,
          )
          if (d < best) [best, next] = [d, best]
          else if (d < next) next = d
        }
      const i = (y * n + x) * 4
      px[i] =
        128 + Math.max(-127, Math.min(127, (at(x + 1, y) - at(x - 1, y)) * 900))
      px[i + 1] =
        128 + Math.max(-127, Math.min(127, (at(x, y + 1) - at(x, y - 1)) * 900))
      px[i + 2] = Math.min(255, (next - best) * 300)
      px[i + 3] = hash2(x + 3, y + 11) * 255
    }
  }
  const tex = new T.DataTexture(px, n, n, T.RGBAFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

/** `motion` moves `transformed`, reads `vFx`, and sets `vPlace`. */
export const RICH_VERTEX = (motion: string, head = '') => `
attribute vec4 fx;
attribute vec4 turned;
attribute vec3 color;
attribute vec2 lane;
uniform float uTime;
// Two shaders draw this, one after the other, and must agree where it is.
invariant gl_Position;
varying vec3 vPlace;
varying vec4 vFacing;
varying vec4 vFx;
// Read inside the triangle: outside, at its edge, paint can be less than nothing.
centroid varying vec3 vPaint;
varying vec2 vLane;
${head}
void main() {
  vec3 transformed = position;
  vFacing = turned;
  vFx = fx;
  vPaint = color;
  vLane = lane / vec2(${LANE_ACROSS}.0, ${LANE_ALONG}.0);
  ${motion}
  gl_Position = projectionMatrix * viewMatrix * vec4(transformed, 1.0);
  // A bulb of a garland right at the lens would fill the picture: cut it away.
  if (abs(fx.z * ${KINDS}.0 - ${KIND.bulb}.0) < 0.5 && gl_Position.w < 2.8 && projectionMatrix[3][3] < 0.5)
    gl_Position.z = -1.5 * gl_Position.w;
  // Leaves, flags and blades right at the lens would be great flat shards. The
  // near plane bends round it for them, so they end in a clean edge.
  if (fx.x > 0.0 && fx.x < 0.5 && gl_Position.w > 0.0 && projectionMatrix[3][3] < 0.5)
    gl_Position.z = min(gl_Position.z, (3.0 * distance(transformed, cameraPosition) - 9.4) * gl_Position.w);
}`

/**
 * The same for a model with joints, or for many copies of one that move. The
 * pattern lies on it as it was built, and the light falls on it where it is.
 */
export const RIGGED_VERTEX = `
#include <skinning_pars_vertex>
attribute vec4 fx;
attribute vec4 turned;
attribute vec3 color;
varying vec3 vPlace;
varying vec4 vFacing;
varying vec4 vFx;
centroid varying vec3 vPaint;
varying vec2 vLane;
varying vec3 vRest;
varying vec3 vLying;
varying mat3 vTurn;
void main() {
#ifdef USE_INSTANCING
  mat4 bone = modelMatrix * instanceMatrix;
#else
  mat4 bone = getBoneMatrix(skinIndex.x);
#endif
  vec4 at = bone * vec4(position, 1.0);
  vTurn = mat3(bone);
  // Hidden joints have shrunk to nothing.
  float size = length(vTurn[0]);
  if (size > 0.0) vTurn = mat3(vTurn[0] / size, vTurn[1] / max(length(vTurn[1]), 1e-6), vTurn[2] / max(length(vTurn[2]), 1e-6));
  vRest = position;
  vLying = turned.xyz;
  vFacing = vec4(vTurn * turned.xyz, turned.w);
  vFx = fx;
  vPaint = color;
  vLane = vec2(0.0);
  vPlace = at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`

const IS = (k: keyof typeof KIND) =>
  `(kind > ${KIND[k] - 0.5} && kind < ${KIND[k] + 0.5})`

/** Everything before `main`. `FRAGMENT` in world.ts has the usual uniforms. */
const HEAD = `
uniform float uTime, uRain;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec3 vPlace;
varying vec4 vFacing;
varying vec4 vFx;
centroid varying vec3 vPaint;
#ifdef RIGGED
varying vec3 vRest;
varying vec3 vLying;
varying mat3 vTurn;
#define REST vRest
#define TURNED(v) (vTurn * (v))
#define BACK(v) ((v) * vTurn)
#else
#define REST vPlace
#define TURNED(v) (v)
#define BACK(v) (v)
#endif
#include <common>
${LIT_PARS}
${CALMED}
${PEEP_PARS}
${WAY_PARS}
${SKIN_PARS}
${TABLES}
/** Mean height of the paint that leaves are covered with. */
const float LEAF = 0.75;
/** Share of a plane of the world below which a round shape does without it. */
const float LEAST = 0.1;
/** 2 where panes are a quarter of the screen, so that all looks twice as far. */
uniform float uSmall;
uniform float uCalm;
#ifdef CLONED
/** Metres over which the pattern on plants and props fades to its mean. */
uniform vec2 uPlain;
#endif
/** What lies on this spot: slope, depth, roughness and tint, all summed up. */
vec4 skin = vec4(0.0), tone = vec4(0.0);
vec3 tilt = vec3(0.0);
/** Reads a surface at q, metres along t and b, and adds a share of it. */
void lay(float layer, vec2 q, vec3 t, vec3 b, float size, float share) {
  vec2 k = SKIN[int(layer)];
  vec3 at = vec3(q * k.x * size, layer);
  vec4 s = texture(uSkin, at);
  vec2 m = (s.rg - 0.5) * 2.0 * k.y;
  tilt += (t * m.x + b * m.y) * share;
  skin += s * share;
  tone += texture(uTone, at) * share;
}
/** The same with slopes of q given, for where the plane may change. */
void layAt(float layer, vec2 q, vec2 dx, vec2 dy, vec3 t, vec3 b, float size, float share) {
  vec2 k = SKIN[int(layer)];
  k.x *= size;
  vec3 at = vec3(q * k.x, layer);
  vec4 s = textureGrad(uSkin, at, dx * k.x, dy * k.x);
  vec2 m = (s.rg - 0.5) * 2.0 * k.y;
  tilt += (t * m.x + b * m.y) * share;
  skin += s * share;
  tone += textureGrad(uTone, at, dx * k.x, dy * k.x) * share;
}
/** Two layers of one surface that hide where its tiles repeat. */
void broken(float layer, vec2 q, vec3 t, vec3 b, float size, float near) {
  if (near < 0.02) { lay(layer, q, t, b, size, 1.0); return; }
  float m = smoothstep(0.42, 0.58, texture2D(uNoise, q * 0.031 + 0.17).g) * near;
  // Turned by the angle of a 3-4-5 triangle.
  vec2 r = vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6);
  if (m < 0.99) lay(layer, q, t, b, size, 1.0 - m);
  if (m > 0.01) lay(layer, r * 0.83 + 3.7, t * 0.8 - b * 0.6, t * 0.6 + b * 0.8, size, m);
}
float die2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`

/**
 * A room behind a window, worked out from the way the eye looks in. `q` is
 * metres along the wall and up it.
 */
const ROOM = `
vec3 roomAt(vec2 q, vec3 view, vec3 t, vec3 b, vec3 n, float die, vec3 hue, out float curtain) {
  vec3 size = vec3(3.2, 2.8, 3.4);
  vec2 cell = floor(q / size.xy);
  float a = die2(cell + die * 91.0), c = die2(cell + 7.3 + die * 37.0);
  vec3 ray = -vec3(dot(view, t), dot(view, b), dot(view, n));
  vec3 at = vec3(q - cell * size.xy, 0.0);
  ray.z = min(ray.z, -0.02);
  vec3 to = vec3(ray.x > 0.0 ? size.x : 0.0, ray.y > 0.0 ? size.y : 0.0, -size.z);
  vec3 d = (to - at) / (ray + vec3(equal(ray, vec3(0.0))) * 1e-4);
  float far = min(d.x, min(d.y, d.z));
  vec3 hit = at + ray * far;
  vec3 wall = mix(vec3(0.78, 0.7, 0.58), mix(vec3(0.62, 0.72, 0.74), vec3(0.82, 0.62, 0.5), c), step(0.4, a));
  if (far == d.y) wall = ray.y > 0.0 ? vec3(0.86) : vec3(0.36, 0.24, 0.16);
  else {
    // A skirting board, a picture and some furniture.
    wall *= hit.y < 0.14 ? 0.6 : 1.0;
    vec2 e = far == d.z ? hit.xy : vec2(-hit.z, hit.y);
    vec2 pic = abs(e - vec2(1.0 + a, 1.7)) - vec2(0.42, 0.3);
    if (max(pic.x, pic.y) < 0.0) wall = max(pic.x, pic.y) > -0.05 ? vec3(0.2, 0.13, 0.08) : vec3(c, 0.5, 1.0 - a) * 0.7;
    if (e.y < 0.62 + 0.3 * c && abs(e.x - 1.9) < 0.7 + 0.4 * a) wall = mix(vec3(0.3, 0.16, 0.12), vec3(0.15, 0.24, 0.3), step(0.5, a)) * (0.7 + 0.4 * step(0.4, e.y));
  }
  // A lamp hangs from the ceiling.
  vec3 lamp = vec3(size.x * 0.5, size.y - 0.5, -size.z * 0.5);
  float glow = 1.0 / (0.35 + dot(hit - lamp, hit - lamp) * 0.5);
  vec2 off = (at + ray * ((lamp.z - at.z) / ray.z)).xy - lamp.xy;
  float bulb = smoothstep(0.2, 0.12, length(off));
  // Some have drawn their curtains.
  float side = abs(at.x / size.x - 0.5) * 2.0;
  curtain = step(0.45 + 0.75 * c, side + 0.05 * sin(at.x * 26.0));
  vec3 cloth = hue * (0.5 + 0.24 * sin(at.x * 26.0 + a * 9.0));
  vec3 room = wall * hue * glow + vec3(1.0, 0.86, 0.6) * bulb * 2.0;
  return mix(room, cloth * 0.8, curtain);
}
`

export const RICH = `
${HEAD}
${ROOM}
#ifdef CLONED
varying float vFade;
#endif
void main() {
${CLONE_FADE}
#ifdef PEEP
  peep(vPlace, normalize(vFacing.xyz).y);
#endif
  float kind = floor(vFx.z * ${KINDS}.0 + 0.5);
  int id = int(kind);
  vec3 view = cameraPosition - vPlace;
  float eye = length(view);
  view /= eye;
  vec3 facing = normalize(vFacing.xyz);
#ifdef CLONED
  // Leaves take the light of the crown they are part of, on both sides.
  if (!gl_FrontFacing && !${IS('foliage')}) facing = -facing;
#else
  if (!gl_FrontFacing) facing = -facing;
#endif
  float grainy = floor(vFacing.w * 127.0 + 0.5);
#ifdef RIGGED
  // Patterns lie on it as it was built.
  vec3 lying = normalize(vLying) * (gl_FrontFacing ? 1.0 : -1.0);
#else
  vec3 lying = facing;
#endif
  vec3 side = abs(lying);
  bool level = side.y > 0.55;
  vec3 c = vPaint;
#ifdef AFAR
  // All of it is at least forty metres away.
  const bool afar = true;
  const float close = 0.0;
#else
  const bool afar = false;
  float close = 1.0 - smoothstep(14.0, 60.0, eye);
#endif
  vec4 make = MAKE[id], sheen = SHEEN[id];
  float layer = make.x, size = make.y, relief = make.z, tint = make.w;
  float rough = 1.0, metal = sheen.y, coat = sheen.z;
  // Light of its own, sparks of snow, light through leaves, and standing water.
  vec3 glowing = vec3(0.0);
  float sparkle = 0.0, through = 0.0, puddle = 0.0, wet = 0.0;
  // What no surface in skins.ts knows: slope in t and b.
  vec2 push = vec2(0.0);
  float dirtier = 1.0;

  // On the road: metres along and across it, and its best line.
#ifdef CLONED
  // Clones are no road. Said like this, all that is about one drops out.
  const bool paved = false, fence = false;
#else
  bool paved = vLane.y > 4.0 && level && (vFx.w <= 0.0 || vFx.w > 0.5);
  bool fence = vLane.y < -4.0 && !level;
#endif
  bool laid = vLane.y > 1604.0;
  float s = vLane.y - (laid ? 1608.0 : 8.0);
  float lat = vLane.x;
  vec2 wide = fwidth(vLane) + 1e-4;
  // Beside it: metres along a barrier and above the road.
  vec4 way = vec4(0.0);
  // Metres from the best line, how much wheels wear this spot, and to the edge.
  float off = 0.0, worn = 0.0, hard = 0.0, edge = 9.0;
  float marks = 0.0;

  // Which way the pattern lies: t along it, b across, q metres of both.
  vec3 t = vec3(1.0, 0.0, 0.0), b = vec3(0.0, 0.0, 1.0);
  vec2 q = REST.xz;
  bool curved = false;
  if (paved) {
    way = wayAt(s, 0.0);
    vec4 to = wayAt(s, 1.0);
    to.xy = normalize(to.xy);
    hard = to.z;
    t = vec3(-to.y, 0.0, to.x);
    b = vec3(to.x, 0.0, to.y);
    q = vec2(lat, s);
    off = lat - way.z;
    worn = hard * exp(-off * off * 0.12);
    if (!laid) edge = min(way.x + lat, way.y - lat);
    if (kind < 0.5 || kind > 2.5 && kind < 10.5 || ${IS('concrete')} || ${IS('planks')}) marks = hard * rubberOn(s, lat, way, wide);
  } else if (fence) {
    // Runs round bends with the barrier.
    t = normalize(vec3(lying.z, 0.0, -lying.x));
    b = cross(lying, t);
    float along = dot(t, dFdx(vPlace)) * dFdx(vLane.y) + dot(t, dFdy(vPlace)) * dFdy(vLane.y);
    q = vec2(along < 0.0 ? -vLane.y : vLane.y, vLane.x);
  } else if (grainy > 0.5) {
    // A flat face has its own frame, whatever way it turns.
    t = side.y > 0.99 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(lying.z, 0.0, -lying.x));
    b = cross(lying, t);
    if (sheen.w > 0.5) {
      float a = (grainy - 1.0) * 0.0249332;
      vec3 g = t * cos(a) + b * sin(a);
      b = cross(lying, g);
      t = g;
    }
    q = vec2(dot(REST, t), dot(REST, b));
    if (${IS('flute')}) q += vFx.y * vec2(0.48, 0.12);
  } else curved = side.y < 0.8;

  // Each kind may choose another surface for what it lies on.
  if (kind < 0.5 || ${IS('wet')}) {
    if (dot(c, vec3(0.3, 0.59, 0.11)) > 0.26) layer = ${skinAt('concrete')};
    if (paved && layer < 0.5) size = 1.3;
  } else if (${IS('leaf')}) {
    if (vFx.x > 0.0 || !level) { layer = ${skinAt('hedge')}; through = 1.0; }
  } else if (${IS('rock')}) {
    if (side.y > 0.8) layer = ${skinAt('dirt')};
  } else if (${IS('wood')}) {
    if (paved) { layer = ${skinAt('planks')}; size = 0.5; }
  } else if (${IS('metal')}) {
    if (curved || grainy < 0.5) layer = ${skinAt('brushed')};
  } else if (${IS('room')}) {
    if (level) { layer = ${skinAt('concrete')}; relief = 0.15; }
  }

  // Lay it on. The colour of a leaf is all its own: nothing of a surface shows,
  // so it needs none. Half of a wood would be read from memory for nothing.
  bool leafy = ${IS('foliage')};
#ifndef CLONED
  const float drawn = 1.0;
#elif defined(AFAR)
  const float drawn = 0.0;
#else
  // Afar the pattern on a plant is finer than a pixel and only flickers. What
  // is left of it is the mean of its surface: one texel, in place of a dozen.
  float drawn = 1.0 - smoothstep(uPlain.x, uPlain.y, eye);
#endif
  if (leafy) skin = vec4(0.5, 0.5, LEAF, 0.5);
  else if (drawn < 0.01) {
    skin = textureLod(uSkin, vec3(0.5, 0.5, layer), 12.0);
    tone = textureLod(uTone, vec3(0.5, 0.5, layer), 12.0);
  } else if (curved) {
    // Two of three planes of the world, joined where the shape turns.
    vec3 w = pow(side, vec3(6.0));
    vec3 dx = dFdx(REST), dy = dFdy(REST);
    float sum = w.x + w.z + w.y * step(0.02, w.y);
    w /= sum;
    vec3 up = vec3(0.0, 1.0, 0.0);
    if (w.x > LEAST) layAt(layer, REST.zy, dx.zy, dy.zy, vec3(0.0, 0.0, 1.0), up, size, w.x);
    if (w.z > LEAST) layAt(layer, REST.xy, dx.xy, dy.xy, vec3(1.0, 0.0, 0.0), up, size, w.z);
    if (w.y > LEAST) layAt(layer, REST.xz, dx.xz, dy.xz, vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), size, w.y);
    float got = w.x * step(LEAST, w.x) + w.z * step(LEAST, w.z) + w.y * step(LEAST, w.y);
    skin /= got;
    tone /= got;
  } else if (level && layer < 3.5 || layer > ${(Number(skinAt('sand')) - 0.5).toFixed(1)} && layer < ${(Number(skinAt('snow')) + 0.5).toFixed(1)}) {
    broken(layer, q, t, b, size, close);
  } else lay(layer, q, t, b, size, 1.0);
  // From the seat of a kart most things are 5 to 40 metres away. What is left
  // of a pattern there has to be stronger to be seen at all.
#ifdef CLONED
  if (drawn < 0.99 && drawn >= 0.01 && !leafy) {
    skin = mix(textureLod(uSkin, vec3(0.5, 0.5, layer), 12.0), skin, drawn);
    tone = mix(textureLod(uTone, vec3(0.5, 0.5, layer), 12.0), tone, drawn);
    tilt *= drawn;
  }
#endif
  float across = afar ? 1.0 : smoothstep(3.0, 22.0, eye);
  float more = WIDE[id];
  if (more > 0.0 && !curved && !leafy && drawn > 0.01 && eye < 120.0) {
    vec2 k = SKIN[int(layer)];
    vec3 at = vec3((q.yx + 5.3) * k.x * size * 0.24, layer);
    vec4 s2 = texture(uSkin, at);
    more *= (0.4 + 0.6 * across) * drawn;
    vec2 m = (s2.gr - 0.5) * 2.0 * k.y * more;
    tilt += t * m.x + b * m.y;
    tone.rgb *= mix(vec3(1.0), texture(uTone, at).rgb * 2.0, more);
    skin.a = mix(skin.a, s2.a, more * 0.4);
    skin.b *= mix(1.0, s2.b, more * 0.5);
  }

  // Broad stains: blotches, streaks, moss and dust.
  vec4 stain = vec4(0.5);
  if (!leafy || fence || uFrost > 0.0) stain = texture(uSkin, vec3(REST.xz * 0.0434 + REST.y * 0.017, ${skinAt('stain')}));
  stain.ra = smoothstep(vec2(0.28), vec2(0.72), stain.ra);
  // Rain does not run down the walls of a living room.
  float housed = 0.0;
  if (!level && uOpenOn > 0.5 && (${IS('plain')} || ${IS('plaster')} || ${IS('stucco')} || ${IS('concrete')} || ${IS('wood')})) {
    housed = smoothstep(1.2, 3.0, texture2D(uOpen, (vPlace.xz + facing.xz * 1.5 - uOpenBox.xy) * uOpenBox.zw).r - vPlace.y);
    stain = mix(stain, vec4(0.5, 0.0, 0.0, 0.3), 0.8 * housed);
  }
  if (!leafy) {
  vec3 stark = max(1.0 + (tone.rgb * 2.0 - 1.0) * mix(1.15, 1.9 - 0.9 * housed, across), 0.0);
  vec3 dyed = mix(tone.rgb / max(1.0 - 0.5 * tone.a, 0.5), c * stark, tone.a);
  c = mix(c, dyed, tint);
  }
  rough = skin.a * sheen.x;
  float deep = skin.b;

  if (kind < 0.5 || ${IS('wet')} || ${IS('concrete')}) {
    float pale = layer > 0.5 ? 1.0 : 0.0;
    c *= 0.88 + 0.24 * stain.r;
    if (paved) {
      // Concrete is poured in slabs. Asphalt cracks, and tar mends it.
      float lanes = max(1.0, floor((way.x + way.y) / 4.4));
      float strip = (way.x + way.y) / lanes;
      if (pale > 0.5) {
        float slab = hash11(floor(s / 5.0) + 31.0 * floor((lat + way.x) / strip));
        float joint = max(seam(s, 5.0, 0.012, wide.y), seam(lat + way.x, strip, 0.012, wide.x));
        float soft = max(seam(s, 5.0, 0.1, 0.24 + wide.y), seam(lat + way.x, strip, 0.1, 0.24 + wide.x));
        c *= (0.93 + 0.14 * slab) * (1.0 - 0.2 * soft * (0.4 + stain.a)) * (1.0 - 0.62 * joint);
        relief *= 1.0 - joint;
      } else {
        c *= 0.84;
        vec2 tar = tarOn(s, lat, way, wide, stain.r);
        c *= 1.0 - 0.45 * tar.x;
        c = mix(c, c * 0.5, tar.y);
        relief *= 1.0 - tar.x;
        rough = mix(rough, 0.34, tar.x);
        // Wheels polish the stones along the line they take.
        rough = mix(rough, 0.58, 0.5 * worn);
      }
      // Dust gathers where no wheel goes.
      float swept = 1.0 - smoothstep(0.0, 1.6, edge + (stain.a - 0.5) * 2.2);
      c = mix(c, mix(c, vec3(0.34, 0.29, 0.22), 0.45), swept * (1.0 - 0.5 * pale));
    }
    if (level) {
      wet = max(uRain, ${IS('wet')} ? 1.0 : 0.0);
      if (wet > 0.0) {
        puddle = wet * smoothstep(0.42, 0.56, texture2D(uNoise, q * 0.03).g + (0.6 - deep) * 0.16);
        relief *= 1.0 - puddle;
        c *= 1.0 - wet * (0.34 + 0.22 * puddle);
        rough = mix(rough, 0.42, wet);
        rough = mix(rough, 0.045, puddle);
        push += (texture(uSkin, vec3(q * 0.21 + uTime * 0.06, ${skinAt('ripple')})).rg - 0.5) * 0.12 * puddle * uRain;
      }
    } else if (${IS('concrete')} && !curved && !fence && side.y < 0.5) {
      // Cast between boards, in panels, with the holes of the bolts.
      vec2 size2 = vec2(2.4, 1.25), cell = floor(q / size2), at = q - (cell + 0.5) * size2;
      vec2 w = fwidth(q) + 1e-4;
      float joint = max(seam(q.x, 2.4, 0.007, w.x), seam(q.y, 1.25, 0.007, w.y));
      float soft = max(seam(q.x, 2.4, 0.05, 0.12 + w.x), seam(q.y, 1.25, 0.05, 0.12 + w.y));
      float hole = smoothstep(0.034, 0.022, length(abs(at) - vec2(0.72, 0.34))) * (1.0 - smoothstep(0.01, 0.04, max(w.x, w.y)));
      c *= (0.9 + 0.2 * hash11(cell.x * 7.0 + cell.y * 31.0)) * (1.0 - 0.16 * soft) * (1.0 - 0.6 * max(joint, hole));
      // Rust and rain below each of them.
      c *= 1.0 - 0.22 * smoothstep(0.05, 0.0, abs(abs(at.x) - 0.72)) * smoothstep(0.6, 0.0, abs(at.y + 0.3) ) * stain.a;
    }
  } else if (${IS('leaf')} || ${IS('lawn')} || ${IS('hedge')}) {
    // Meadow: broad drifts of dry and lush, on slopes too.
    float broad = texture2D(uNoise, vPlace.xz * 0.0085).g;
    float drift = texture2D(uNoise, vPlace.xz * 0.037 + 0.3).g;
    if (vFx.x <= 0.0 && !${IS('hedge')}) c = turfed(c, broad, drift);
    if (through < 0.5) {
      // Against the sun a little light comes through the blades.
      through = 0.22;
      // Tufts, for whoever flies over it: the blades themselves have blurred.
      float tuft = texture2D(uNoise, vPlace.xz * 0.17 + broad).g - 0.5;
      c *= (1.0 + (drift - 0.5) * 0.3) * (1.0 + tuft * mix(0.3, 0.95, across));
      c = mix(c, c * vec3(1.18, 1.02, 0.72), across * smoothstep(0.05, 0.3, tuft));
      // Daisies and buttercups stand together in patches.
      vec2 bed = vPlace.xz * 2.7, plot = floor(bed);
      vec2 luck = fract(sin(vec2(dot(plot, vec2(12.71, 31.17)), dot(plot, vec2(26.95, 18.33)))) * 437.58);
      float reach = length(bed - plot - 0.2 - 0.6 * luck), dot1 = length(fwidth(bed)) * 0.6;
      float patch1 = smoothstep(0.42, 0.62, stain.b) * step(0.45, fract(luck.x * 7.3 + luck.y * 3.1));
      float bloom = patch1 * smoothstep(0.1 + dot1, 0.1 - dot1, reach) * min(1.0, 0.012 / (dot1 * dot1 + 1e-4)) * smoothstep(0.6, 0.8, facing.y);
      vec3 petal = luck.x > 0.42 ? vec3(0.86, 0.87, 0.82) : luck.y > 0.35 ? vec3(0.95, 0.66, 0.04) : vec3(0.55, 0.3, 0.78);
      petal = mix(petal, vec3(0.9, 0.58, 0.03), smoothstep(0.045 + dot1, 0.045 - dot1, reach));
      c = mix(c, petal, bloom);
      deep = mix(deep, 1.0, bloom);
    } else c *= 0.84 + 0.36 * stain.a;
    if (${IS('hedge')}) through = 1.0;
  } else if (${IS('rock')}) {
    if (layer > 2.5) {
      // Rock lies in layers: level, a little bent, each split by its own cracks.
      float x = side.x > side.z ? vPlace.z : vPlace.x;
      float y = vPlace.y + x * 0.05 + (texture2D(uNoise, vec2(x * 0.009, vPlace.y * 0.012)).g - 0.5) * 3.2
        + (texture2D(uNoise, vec2(x * 0.05, vPlace.y * 0.04)).g - 0.5) * 0.3;
      // Thick ones and thin ones.
      y += sin(y * 0.9) * 0.55 + sin(y * 0.37) * 0.8;
      float v = y / 1.7;
      float bed = floor(v);
      float f = v - bed;
      float thin = fwidth(v) + 0.01;
      float clear = (1.0 - smoothstep(0.25, 0.8, thin)) * (1.0 - smoothstep(0.6, 0.8, side.y));
      float die = hash11(bed);
      // The gap below a layer is dark, and its upper edge catches the light.
      float gape = smoothstep(0.3, 0.62, texture2D(uNoise, vec2(x * 0.043, bed * 0.37)).g);
      float gap = (1.0 - smoothstep(0.02, 0.07 + 0.05 * gape + thin, f)) * (0.12 + 0.88 * gape) * clear;
      float lip = smoothstep(0.8, 0.98, f) * clear;
      c *= (0.94 + 0.26 * (die - 0.5) * clear + 0.14 * lip) * (1.0 - 0.5 * gap);
      c = mix(c, c * vec3(1.16, 1.03, 0.86), smoothstep(0.4, 0.75, stain.r));
      c *= 1.0 - 0.3 * stain.g * (1.0 - side.y);
      tilt += vec3(0.0, 1.0, 0.0) * (lip - gap) * 0.5;
    } else c *= 0.85 + 0.3 * stain.r;
    // Moss where rain lies and the sun does not reach.
    c = mix(c, vec3(0.16, 0.21, 0.07) * (0.6 + 0.9 * skin.b), stain.b * smoothstep(0.35, 0.8, facing.y) * step(2.5, layer) * 0.75);
  } else if (${IS('dirt')}) c *= 0.82 + 0.36 * stain.r;
  else if (${IS('wood')} || ${IS('planks')}) {
    c *= 0.9 + 0.2 * stain.r;
    if (paved) coat = 0.0;
  } else if (${IS('plain')}) {
    // Paint: weather, dust, and dirt that rain has washed down.
    c *= 1.0 + (stain.r - 0.5) * mix(0.2, 0.34, across);
    if (!level) c *= 1.0 - mix(0.2, 0.34, across) * stain.g * (0.3 + 0.7 * stain.a);
    if (paved && !laid && way.x > 0.0) {
      // A painted floor: joints, scuffs and a dull film of dust.
      float lanes = max(1.0, floor((way.x + way.y) / 4.4));
      float strip = (way.x + way.y) / lanes;
      float joint = max(seam(s, 5.0, 0.012, wide.y), seam(lat + way.x, strip, 0.012, wide.x));
      float soft = max(seam(s, 5.0, 0.1, 0.3 + wide.y), seam(lat + way.x, strip, 0.1, 0.3 + wide.x));
      float scuff = texture2D(uNoise, vec2(s * 0.021, lat * 0.13)).g;
      c *= 1.0 - hard * (0.4 * joint + 0.12 * soft + 0.16 * smoothstep(0.45, 0.8, scuff));
      rough += 0.2 * scuff * hard;
    }
  } else if (${IS('snow')}) {
    c = mix(c, c * vec3(0.84, 0.93, 1.08), smoothstep(0.35, 0.75, stain.r));
    sparkle = 1.0;
  } else if (${IS('sand')}) {
    c *= 0.88 + 0.24 * stain.r;
    sparkle = 0.25;
  } else if (${IS('metal')} || ${IS('steel')}) {
    c *= 0.9 + 0.2 * stain.r;
    // Some of it is painted, so it is no pure metal.
    float dull = smoothstep(0.03, 0.3, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)));
    metal *= 1.0 - 0.85 * dull;
    rough = mix(rough, rough * 0.8 + 0.1, stain.a);
  } else if (${IS('glass')}) {
    // By day a dim room and the sky over it; at night a room lit up.
    float curtain;
    float on = fract(vFx.y * 7.31 + 0.61);
    vec3 hue = vPaint / max(max(vPaint.r, max(vPaint.g, vPaint.b)), 0.05);
    vec3 room = eye < 90.0 && !curved ? roomAt(q, BACK(view), t, b, lying, vFx.y, mix(vec3(1.0), hue, 0.8), curtain) : hue * 0.6;
    glowing = room * vPaint * uNight * (on > 0.28 ? 1.0 + 0.7 * on : 0.05);
    c = mix(room * 0.1, vec3(0.02, 0.05, 0.07), 0.35) + vPaint * 0.02;
    rough = 0.05;
    coat = 1.0;
#ifndef RIGGED
    if (uOpenOn > 0.5 && side.y < 0.6) {
      // Seen from within a hall it is a window to a bright day.
      float indoors = smoothstep(1.2, 3.0, texture2D(uOpen, (vPlace.xz + facing.xz * 3.2 - uOpenBox.xy) * uOpenBox.zw).r - vPlace.y);
      if (indoors > 0.0) {
        float dust = 0.62 + 0.5 * stain.a * (0.6 + 0.4 * stain.r);
        vec3 day = mix(skyAt(normalize(vec3(-view.x, abs(view.y) * 0.4 + 0.16, -view.z))), uAbove, 0.3);
        // The sun stands in the panes that face it.
        day += uSunHue * pow(max(0.0, dot(-facing, normalize(uSunDir * vec3(1.0, 0.4, 1.0)))), 3.0) * 0.55 * uCast;
        glowing = mix(glowing, day * dust * 1.5 + vPaint * lampAt(vPlace, facing) * 0.2, indoors);
        c = mix(c, vec3(0.02), indoors);
        coat *= 1.0 - 0.5 * indoors;
      }
    }
#endif
  } else if (${IS('foam')}) {
    // Foam at the water's edge comes and goes.
    vec2 sway = vec2(sin(uTime * 0.5 + q.y * 0.3), cos(uTime * 0.43 + q.x * 0.3)) * 0.02;
    float lace = max(texture(uSkin, vec3(vPlace.xz * 0.09 + sway, ${skinAt('ripple')})).a, texture(uSkin, vec3(vPlace.zx * 0.17 - sway, ${skinAt('ripple')})).a * 0.8);
    float wash = texture2D(uNoise, vPlace.xz * 0.045 - sway).g + 0.1 * sin(uTime * 0.8 + q.x * 0.2 + q.y * 0.13);
    c = mix(vPaint, vec3(1.0), 0.95 * smoothstep(0.1, 1.0, lace * 0.8 + (wash - 0.5) * 2.2 + 0.12));
  } else if (${IS('stucco')} || ${IS('plaster')}) {
    c *= 1.0 + (stain.r - 0.55) * mix(0.22, 0.32, across);
    if (!level) c *= 1.0 - mix(0.2, 0.3, across) * stain.g * (0.3 + 0.7 * stain.a);
  } else if (${IS('room')}) {
    if (level) {
      // Polished floors mirror the lamps.
      rough = 0.16 + 0.2 * stain.a;
      coat = 0.6 * step(0.0, facing.y);
    }
  } else if (${IS('foliage')}) {
    through = 1.0;
    rough = 0.42;
  } else if (${IS('roof')}) {
    c = mix(c, vec3(0.2, 0.24, 0.1) * (0.6 + 0.8 * skin.b), stain.b * 0.5);
  } else if (${IS('peel')}) {
    through = 0.35;
    coat = 0.35;
  } else if (${IS('candy')}) sparkle = 0.5;
  else if (${IS('bulb')}) {
    // Glass that breathes at its own pace, or blinks.
    float beat = uTime * (0.7 + 1.1 * fract(vFx.y * 5.7)) + vFx.y * 40.0;
    float up = vFx.y < 0.5 ? 0.66 + 0.34 * sin(beat) : mix(0.12, 1.0, smoothstep(-0.2, 0.2, sin(beat * 2.4)));
    glowing = c * up * (0.9 + 1.6 * uNight);
  }

  if (paved) {
    // Loose ground keeps the ruts of two lanes of karts.
    bool earth = ${IS('leaf')} || ${IS('rock')} || ${IS('sand')} || ${IS('dirt')} || ${IS('lawn')};
    if (earth) {
      vec4 bend = texture2D(uNoise, vec2(s * 0.007, 0.4));
      vec2 x = vec2(off + (bend.g - 0.5) * 1.5, off + (way.z > 0.0 ? 3.1 : -3.1) + (bend.r - 0.5) * 2.4);
      vec2 y = abs(x) - 0.62;
      float ragged = texture2D(uNoise, vec2(s * 0.03, lat * 0.24)).g;
      vec2 rut = exp(-y * y * 13.0) * vec2(1.0, 0.6) * smoothstep(0.1, 0.55, vec2(ragged, 1.0 - ragged) + vec2(0.35, 0.0));
      float soft = ${IS('leaf')} || ${IS('lawn')} ? 0.5 : 1.0;
      c *= 1.0 - soft * (0.26 * max(rut.x, rut.y) + 0.06 * worn);
      relief *= 1.0 - 0.55 * max(rut.x, rut.y);
      push.x += dot(y * sign(x) * rut, vec2(1.0)) * 3.4 * soft;
      // Waves that brakes push up.
      push.y += cos(s * 8.0 + bend.a * 6.0 + lat * 0.4) * way.w * worn * 0.3 * close * soft;
      // Treads, right in front of the lens.
      push.y += sin(s * 34.0 + abs(y.x) * 24.0) * rut.x * 0.35 * soft * (1.0 - smoothstep(0.05, 0.12, wide.y));
    }
    float bite = kind < 0.5 || ${IS('wet')} ? 1.0 : ${IS('wood')} || ${IS('planks')} || ${IS('concrete')} ? 0.6 : 0.4;
    c *= 1.0 - 0.72 * marks * bite;
    rough = mix(rough, 0.55, marks * 0.5);
    if (!laid) {
      vec4 bank = wayAt(s, lat < 0.0 ? 2.0 : 3.0);
      if (bank.a > 0.0 && edge < 2.0) {
        // Grass creeps in from the side.
        vec3 at = vec3(vPlace.xz * 0.5, ${skinAt('lawn')});
        vec4 blade = texture(uSkin, at);
        float creep = bank.a * smoothstep(0.0, 0.1, blade.b * 0.34 + stain.a * 0.46 - 0.24 - edge * 0.42);
        vec3 verge = turfed(bank.rgb, texture2D(uNoise, vPlace.xz * 0.0085).g, texture2D(uNoise, vPlace.xz * 0.037 + 0.3).g);
        c = mix(c, verge * texture(uTone, at).rgb * 2.0, creep);
        rough = mix(rough, 0.75, creep);
      }
    }
    vec4 dirt = wayAt(s, 4.0);
    if (dirt.a > 0.0) {
      float streak = texture2D(uNoise, vec2(s * 0.017, lat * 0.33)).g * 0.6 + stain.a * 0.4;
      float on = smoothstep(0.62, 0.3, streak + 0.42 - 0.72 * dirt.a * (0.5 + 0.5 * worn)) * 0.8;
      c = mix(c, dirt.rgb * (0.75 + 0.5 * streak), on);
      rough = mix(rough, 0.92, on);
    }
#ifndef RIGGED
  } else if (fence) {
    // Pieces of four metres that differ a little, and meet in a gap.
    float at = -vLane.y - 8.0, up = vLane.x;
    bool woody = ${IS('wood')} || ${IS('planks')};
    float paint = woody ? 0.45 : ${IS('leaf')} || ${IS('hedge')} || ${IS('foliage')} ? 0.0 : 1.0;
    float gap = seam(at, 4.0, 0.016, wide.y), lip = seam(at, 4.0, 0.05, 0.04 + wide.y);
    c *= mix(1.0, 0.86 + 0.24 * hash11(floor(at / 4.0)), paint);
    c *= 1.0 + paint * (0.12 * lip - 0.8 * gap);
    // Rubber where karts have scraped along, some of it down to the metal.
    float run = texture2D(uNoise, vec2(at * 0.019, up * 0.9)).g * 0.62 + texture2D(uNoise, vec2(at * 0.0083 + 0.3, 0.2)).g * 0.5;
    float band = smoothstep(0.02, 0.14, up) * (1.0 - smoothstep(0.42, 0.86, up)) * paint;
    float rub = smoothstep(0.52, 0.7, run) * band;
    c = mix(c, vec3(0.03, 0.03, 0.034), rub * 0.62);
    rough = mix(rough, 0.6, rub);
    float line = smoothstep(0.66, 0.74, texture2D(uNoise, vec2(at * 0.037, up * 5.3 + 0.4)).g) * smoothstep(0.4, 0.6, run) * band;
    c = mix(c, vec3(0.5, 0.49, 0.47), line * 0.5 * close);
    // Splashes and dust at its foot.
    float foot = 1.0 - smoothstep(0.0, 0.4, up + (stain.a - 0.5) * 0.4);
    c = mix(c, vec3(0.17, 0.135, 0.09), foot * 0.72 * max(paint, 0.4));
    rough = mix(rough, 0.95, foot * 0.7);
  } else if (side.y < 0.6 && uOpenOn > 0.5 && vFx.x <= 0.0 && eye < 90.0) {
    // Walls are dirty at the foot, where rain splashes.
    float foot = vPlace.y - texture2D(uOpen, (vPlace.xz + facing.xz * 1.9 - uOpenBox.xy) * uOpenBox.zw).r;
    float grime = (1.0 - smoothstep(-0.1, 1.15, foot + (stain.a - 0.5) * 1.3)) * step(-1.5, foot);
    grime *= ${IS('gloss')} || ${IS('glass')} || ${IS('chrome')} ? 0.2 : 0.7;
    c = mix(c, c * vec3(0.56, 0.47, 0.36), grime);
    rough = mix(rough, 0.95, grime * 0.6);
#endif
  }

  float bend = length(fwidth(lying)) / (length(fwidth(REST)) + 1e-5);
  if (!afar && !leafy && eye < 16.0 && (${IS('plain')} || ${IS('metal')} || ${IS('concrete')} || ${IS('wood')} || ${IS('planks')} || ${IS('stucco')} || ${IS('tile')})) {
    // Rounded edges are rubbed pale, here and there down to what is below.
    float rubbed = smoothstep(9.0, 26.0, bend) * (1.0 - smoothstep(6.0, 16.0, eye)) * smoothstep(0.25, 0.75, stain.a * 0.6 + skin.a * 0.6);
    c = mix(c, c * 0.62 + vec3(0.2, 0.19, 0.18), rubbed * 0.6);
  }

  if (uFrost > 0.0 && !${IS('glass')} && vFx.w <= 0.5) {
    float patchy = stain.r * 0.4 + stain.a * 0.35 + (1.0 - deep) * 0.25;
    float white = frostOn(facing.y, patchy);
    // Not on the bed of a river.
    if (vFx.w > 0.0) white *= smoothstep(0.0, 0.3, vPlace.y);
    // Wheels keep the road clear, and roofs keep it dry below them.
    if (level && (kind < 0.5 || ${IS('wet')} || ${IS('concrete')})) white *= 0.24;
    else if (${IS('wood')} || ${IS('planks')}) white *= 0.7;
    else if (${IS('rock')} || ${IS('dirt')}) white *= 1.0 - 0.6 * smoothstep(0.85, 0.96, facing.y);
    if (uOpenOn > 0.5) white *= 1.0 - smoothstep(1.5, 4.0,
      texture2D(uOpen, (vPlace.xz - uOpenBox.xy) * uOpenBox.zw).r - vPlace.y);
    if (paved) white *= 1.0 - 0.75 * exp(-off * off * 0.09);
    c = mix(c, RIME * (0.86 + 0.2 * patchy), white);
    sparkle = max(sparkle, white * 0.9);
    through *= 1.0 - white;
    rough = mix(rough, 0.7, white);
    metal *= 1.0 - white;
    coat *= 1.0 - white;
  }
  float sealed = 0.0;
#ifndef RIGGED
  if (paved && uOpenOn > 0.5 && eye < 120.0 && !(vFx.w > 0.0) &&
    (${IS('concrete')} || ${IS('plain')} || ${IS('wood')} || ${IS('planks')} || ${IS('tile')})) {
    // Under a roof floors are sealed, and wheels keep them polished.
    sealed = smoothstep(2.0, 4.0, texture2D(uOpen, (vPlace.xz - uOpenBox.xy) * uOpenBox.zw).r - vPlace.y);
    sealed *= 0.35 + 0.65 * (1.0 - stain.a);
    rough = mix(rough, 0.24, sealed * 0.8);
    relief *= 1.0 - 0.6 * sealed;
  }
#endif
  c = max(c, 0.0) * (1.0 - uRain * 0.14);
  if (vFx.w > 0.5) {
    // Pale things that glow are paper: bright in the middle, where the lamp
    // is, and warm and dim toward the rim. Coloured ones are neon.
    float pale = max(smoothstep(0.3, 0.8, min(c.r, min(c.g, c.b))), 0.7 * smoothstep(0.35, 0.75, dot(c, vec3(0.2126, 0.7152, 0.0722))));
    float mid = clamp(dot(facing, view), 0.0, 1.0);
    vec3 paper = mix(vec3(0.5, 0.3, 0.16), vec3(0.62, 0.55, 0.44), mid * mid);
    glowing += c * (vFx.w - 0.5) * (${IS('room')} ? 3.2 : 2.0 + 3.0 * uNight) * mix(vec3(1.0), paper, pale);
  }

  // Under water the bed is tinted, and nets of light slide over it.
  bool sunk = vFx.w > 0.0 && vFx.w <= 0.5 && vPlace.y < 0.0;
  if (vFx.w > 0.0 && vFx.w <= 0.5) {
    float down = clamp(-vPlace.y / 8.0, 0.0, 1.0);
    if (sunk) {
      vec2 drift = vec2(uTime * 0.021, uTime * 0.013);
      float web = min(texture(uSkin, vec3(vPlace.xz * 0.05 + drift, ${skinAt('ripple')})).a,
        texture(uSkin, vec3(vPlace.zx * 0.067 - drift.yx, ${skinAt('ripple')})).a);
      c *= mix(vec3(0.72, 0.95, 0.95), vec3(0.4, 0.66, 0.76), down);
      glowing += vec3(0.3, 0.55, 0.5) * web * (1.0 - 0.55 * down) * max(0.15, abs(facing.y)) * (1.0 - 0.7 * uNight);
    } else {
      float damp = 1.0 - smoothstep(0.0, 1.6, vPlace.y);
      c *= 1.0 - 0.38 * damp;
      rough = mix(rough, 0.3, damp * 0.7);
    }
  }

  // Light. Far off, small bumps are gone.
  float seat = relief * mix(1.15, 2.2, across) * (1.0 - 0.75 * smoothstep(50.0, 140.0, eye));
  vec3 n = normalize(facing - TURNED(tilt * seat + (t * push.x + b * push.y) * 0.55));
  if (dot(n, view) < 0.02) n = normalize(n + view * (0.02 - dot(n, view)));
  rough = calmed(clamp(rough, 0.04, 1.0), n);
  float sunlit = sunAt(vPlace, facing) * cloudAt(vPlace.xz);
  // A face turned away is in its own shade. Leaves let some light through.
  if (through < 0.3) sunlit *= smoothstep(0.0, 0.1, dot(facing, uSunDir));
  float open = openAt(vPlace);
  if (sunk) {
    // Water scatters light into every corner.
    sunlit = mix(0.4, 1.0, sunlit);
    open = mix(1.25, 1.0, open);
  }
  open = mix(open, 1.0, smoothstep(90.0, 200.0, eye));
  float ao = open * mix(1.0, deep, clamp(relief, 0.0, 1.0));
  vec3 f0 = mix(vec3(0.04), c, metal);
  vec3 body = c * (1.0 - metal);
  float nl = max(0.0, dot(n, uSunDir));
  vec3 direct = body * uSunHue * nl * sunlit * mix(1.0, ao, 0.3);
  direct += glintAt(f0, rough, n, view) * sunlit * mix(1.0, deep, 0.7);
  // What stands round the lens lights things near it from every side. It
  // knows of roofs and walls by itself.
  float here = afar ? 0.0 : 1.0 - smoothstep(16.0, 80.0, eye * uSmall);
  float nook = mix(1.0, deep, clamp(relief, 0.0, 1.0));
  vec3 around = ambientAt(n) * open;
  if (here > 0.0) around = mix(around, roundAt(n) * mix(open, 1.0, 0.7), 0.7 * here);
  vec3 ambient = body * nook * (around * mix(vec3(0.94, 0.97, 1.03), vec3(1.03, 1.01, 0.98), sunlit)
    + bounceAt(vPlace, n, sunlit));
  float nv = clamp(dot(n, view), 0.0, 1.0);
  float shade = clamp(pow(nv + ao, exp2(-8.0 * rough - 1.0)) - 1.0 + ao, 0.0, 1.0);
  // Dull things far off mirror no more than the light that falls on them.
  vec3 gleam = here > 0.0 || rough < 0.5 || metal > 0.1 ? mirrorAt(f0, rough, n, view)
    : ambientAt(reflect(-view, n)) * returned(f0, rough, nv);
  // Little of the sky gets under a roof or into a corner.
  ambient += gleam * shade * mix(open, 1.0, 0.3);
  vec3 to, hot;
  vec3 lamp = lampFrom(vPlace, n, to, hot);
  direct += body * lamp * (0.5 + 0.5 * ao);
#ifdef LAMPS
  if (uLamps > 0.01) direct += glint(f0, max(rough, 0.2), n, view, to) * hot;
#endif
  if (through > 0.0) {
    // Leaves with the sun behind them light up from within.
    float behind = pow(max(0.0, -dot(view, uSunDir)), 3.0);
    float wrap = max(0.0, 0.4 - dot(n, uSunDir)) * 0.6;
    direct += c * uSunHue * sunlit * through * (behind * 0.6 + wrap * 0.45) * vec3(1.1, 1.12, 0.45);
  }
  if (coat > 0.0) {
    // Lacquer: a smooth layer over whatever is below. It hides small bumps.
    vec3 up = normalize(mix(facing, n, 0.15));
    float f = 0.05 + 0.95 * pow(1.0 - clamp(dot(view, up), 0.0, 1.0), 4.5);
    float slick = ${IS('glass')} ? 0.02 : 0.05 + 0.13 * stain.a;
    direct = direct * (1.0 - f * coat) + glintAt(vec3(0.04), slick, up, view) * sunlit * coat;
    ambient = ambient * (1.0 - f * coat) + envAt(reflect(-view, up), slick) * f * coat * mix(ao, 1.0, 0.4);
  }
  if (puddle > 0.0 || ${IS('room')} && level) {
    float f = pow(1.0 - nv, 4.0);
    direct += lampGleam(vPlace, reflect(-view, n)) * (0.12 + 0.5 * f + 0.3 * puddle) * max(puddle, 0.4) * step(0.5, facing.y);
  }
  if (!afar && sparkle > 0.0 && eye < 34.0) {
    // Each grain faces its own way and flashes as the camera moves.
    vec3 cell = floor(vPlace * 11.0);
    vec3 grain = fract(sin(vec3(dot(cell, vec3(127.1, 311.7, 74.7)), dot(cell, vec3(269.5, 183.3, 246.1)),
      dot(cell, vec3(113.5, 271.9, 124.6)))) * 43758.5) - 0.5;
    float hit = pow(max(0.0, dot(normalize(grain + facing * 0.55), normalize(view + uSunDir))), 90.0);
    direct += (uSunHue * sunlit + lamp * 2.0) * hit * (1.0 - smoothstep(12.0, 34.0, eye)) * sparkle * 5.0
      * smoothstep(0.42, 0.1, length(fract(vPlace * 11.0) - 0.5));
  }
  vec3 sum = direct + ambient + glowing;
  // Wet ground tells the finish how much of the picture it mirrors.
  float share = shareOf(ambient, sum);
  float polish = max(puddle, 0.4 * wet);
  if (level && ${IS('room')}) polish = 0.5 * (1.0 - 0.5 * stain.a);
  else if (level && coat > 0.0) polish = max(polish, 0.8 * coat);
  else polish = max(polish, 0.7 * sealed);
  if (polish > 0.05 && facing.y > 0.5) share = 1.0 + polish * (0.06 + 0.94 * pow(1.0 - nv, 5.0));
#ifndef RIGGED
  // Far scenery is paler in small views. Whatever moves keeps all its colour.
  sum = mix(sum, vec3(dot(sum, vec3(0.2126, 0.7152, 0.0722))), 0.3 * uCalm * smoothstep(25.0, 90.0, eye));
#endif
#ifdef PEEP
  sum += (sum * 0.5 + vec3(0.09, 0.08, 0.065)) * peepRim * peepRim;
#endif
  gl_FragColor = vec4(airOver(gloomy(max(sum, vec3(0.0)), vPlace), vPlace), share);
  #include <colorspace_fragment>
}`

/**
 * The same for trees, bushes and flowers alone, without what the shader knows of anything else. It
 * draws the same picture, and a wood is a great many small leaves.
 */
export const RICH_PLANT = (Object.keys(KIND) as (keyof typeof KIND)[])
  .filter((k) => !plantlike(KIND[k]))
  .reduce((text, k) => text.replaceAll(IS(k), 'false'), RICH)
