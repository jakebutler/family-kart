import * as T from 'three'
import { hash2 } from './mesh'
import type { Steps } from './steps'

/**
 * What each `KIND` looks like up close on medium and high quality. Phones use
 * the plain grain in world.ts.
 */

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

/** Goes in place of `color_fragment`. Leaves `bump`, `coat` and `glowing`. */
export const RICH_TINT = `
#include <color_fragment>
{
  facing = normalize(cross(dFdx(vPlace), dFdy(vPlace)));
  // Rolling ground is smooth. Everything else keeps its crisp facets.
  if (vCalm.w > 0.5 && dot(facing, normalize(vCalm.xyz)) > 0.55) facing = normalize(mix(facing, vCalm.xyz, 0.82));
  vec3 side = abs(facing);
  bool flat_ = side.y > 0.55;
  vec2 q = flat_ ? vPlace.xz : side.x > side.z ? vPlace.zy : vPlace.xy;
  vec3 along = flat_ || side.x <= side.z ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
  vec3 across = flat_ ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  float kind = floor(vFx.z * 16.0 + 0.5);
  float eye = length(vViewPosition);
  // Fine detail fades before it can shimmer.
  float close = 1.0 - smoothstep(14.0, 60.0, eye);
  vec2 push = vec2(0.0);
  vec3 c = diffuseColor.rgb;
  // On the road: metres along and across it, and its best line.
  bool paved = vLane.y > 4.0 && flat_ && (vFx.w <= 0.0 || vFx.w > 0.5);
  bool laid = vLane.y > 1604.0;
  float s = vLane.y - (laid ? 1608.0 : 8.0);
  float lat = vLane.x;
  vec2 wide = fwidth(vLane) + 1e-4;
  vec4 way = vec4(0.0);
  // Metres from the best line, how much wheels wear this spot, and to the edge.
  float off = 0.0, worn = 0.0, hard = 0.0, edge = 9.0;
  float rubber = 0.0;
  if (paved) {
    way = wayAt(s, 0.0);
    vec4 to = wayAt(s, 1.0);
    to.xy = normalize(to.xy);
    hard = to.z;
    along = vec3(to.x, 0.0, to.y);
    across = vec3(-to.y, 0.0, to.x);
    off = lat - way.z;
    worn = hard * exp(-off * off * 0.12);
    if (!laid) edge = min(way.x + lat, way.y - lat);
    if (kind < 0.5 || kind > 2.5 && kind < 10.5) rubber = hard * rubberOn(s, lat, way, wide);
  }
  if (kind < 0.5 || kind > 5.5 && kind < 6.5) {
    // Asphalt: chips of stone and worn patches.
    vec4 far = texture2D(uNoise, q * 0.043);
    vec4 r = texture2D(uRelief, q * 0.62);
    float chips = texture2D(uNoise, q * 0.55).r;
    float grit = texture2D(uRelief, q * 0.83).a;
    float pale = smoothstep(0.24, 0.34, dot(c, vec3(0.3, 0.59, 0.11)));
    c *= 1.0 + ((chips - 0.5) * 0.3 + (grit - 0.5) * 0.34 * close) * (1.0 - 0.55 * pale) + (far.g - 0.5) * 0.2;
    c *= 1.0 + 0.55 * smoothstep(0.86, 1.0, grit) * close * (1.0 - 0.7 * pale);
    push = (r.rg - 0.5) * 0.4 * close;
    if (paved) {
      vec3 sheet = c;
      // Concrete is poured in slabs. Asphalt cracks, and tar mends it.
      float lanes = max(1.0, floor((way.x + way.y) / 4.4));
      float strip = (way.x + way.y) / lanes;
      float slab = hash11(floor(s / 5.0) + 31.0 * floor((lat + way.x) / strip));
      float joint = max(seam(s, 5.0, 0.022, wide.y), seam(lat + way.x, strip, 0.02, wide.x));
      float soft = max(seam(s, 5.0, 0.12, 0.3 + wide.y), seam(lat + way.x, strip, 0.12, 0.3 + wide.x));
      vec3 poured = c * (0.96 + 0.08 * slab) * (1.0 - 0.14 * soft * far.g) * (1.0 - 0.5 * joint);
      vec2 tar = tarOn(s, lat, way, wide, far.g);
      c *= 1.0 - 0.42 * tar.x;
      c = mix(c, c * 0.55, tar.y);
      c = mix(c, poured, pale);
      push *= 1.0 - max(tar.x, 0.6 * rubber);
      coat += 0.25 * tar.x * (1.0 - pale);
      // Dust gathers where no wheel goes.
      float swept = 1.0 - smoothstep(0.0, 1.5, edge + (chips - 0.5) * 1.4 + (far.g - 0.5) * 1.2);
      c = mix(c, mix(c, vec3(0.34, 0.29, 0.22), 0.4), swept * (1.0 - 0.5 * pale));
    }
    roadness = step(0.55, side.y);
    float wet = max(uRain, step(5.5, kind));
    float pool = smoothstep(0.44, 0.6, texture2D(uNoise, q * 0.03).g) * roadness;
    puddle = wet * pool;
    push *= 1.0 - puddle;
    if (wet > 0.0) push += (texture2D(uRelief, q * 0.3 + uTime * 0.05).rg - 0.5) * 0.1 * puddle * uRain;
    coat += 0.1 * roadness + wet * roadness * (0.3 + 0.7 * pool);
    c *= 1.0 - wet * (0.3 + 0.2 * pool) * roadness;
  } else if (kind < 1.5) {
    bool leafy = vFx.x > 0.0 || !flat_;
    vec4 r = texture2D(uRelief, q * (leafy ? 0.36 : 0.21));
    if (leafy) {
      // Tufts of leaves with dark gaps between them.
      float tuft = r.b * 0.55 + texture2D(uRelief, q.yx * 0.79 + 0.37).b * 0.45;
      float veins = texture2D(uNoise, q * 0.33).g;
      c *= 0.76 + 0.42 * smoothstep(0.08, 0.6, tuft) + (veins - 0.5) * 0.5 * (0.4 + 0.6 * close);
      push = (r.rg - 0.5) * 1.5;
      through = 1.0;
    } else {
      // Meadow: broad drifts of dry and lush, then blades.
      float broad = texture2D(uNoise, q * 0.0085).g;
      float drift = texture2D(uNoise, q * 0.037 + 0.3).g;
      // Turned, so that the rows of the two layers never line up.
      vec2 t = vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6);
      float blades = texture2D(uNoise, q * 0.42).g * 0.6 + texture2D(uNoise, t * 1.13).g * 0.4;
      float dry = smoothstep(0.35, 0.8, broad * 0.6 + drift * 0.5);
      c *= mix(vec3(0.82, 0.98, 0.9), vec3(1.42, 1.17, 0.78), dry);
      c *= 1.0 + (blades - 0.5) * mix(0.35, 1.0, close) + (drift - 0.5) * 0.28;
      push = (r.rg - 0.5) * 1.1 + (texture2D(uRelief, t * 0.83).rg - 0.5) * 0.9 * close;
    }
  } else if (kind < 2.5) {
    vec4 fine = texture2D(uRelief, q * 0.34);
    // Trodden ground has pebbles where a cliff has layers.
    float floor_ = smoothstep(0.72, 0.92, side.y);
    vec4 grit = texture2D(uRelief, q * 0.85);
    vec3 earth = c * (0.96 + (texture2D(uNoise, q * 0.5).r - 0.5) * 0.5 + (0.24 * smoothstep(0.3, 0.75, grit.b) - 0.08) * close
      + (texture2D(uNoise, q * 0.045).b - 0.5) * 0.3);
    push = (grit.rg - 0.5) * 0.75 * close + (fine.rg - 0.5) * 0.7;
    if (floor_ < 1.0) {
      // Rock lies in layers: level, a little bent, each split by its own cracks.
      float x = side.x > side.z ? vPlace.z : vPlace.x;
      float y = vPlace.y + x * 0.05 + (texture2D(uNoise, vec2(x * 0.009, vPlace.y * 0.012)).g - 0.5) * 3.2
        + (texture2D(uNoise, vec2(x * 0.05, vPlace.y * 0.04)).g - 0.5) * 0.3;
      // Thick ones and thin ones.
      y += sin(y * 0.9) * 0.55 + sin(y * 0.37) * 0.8;
      float t = y / 1.7;
      float id = floor(t);
      float f = t - id;
      float thin = fwidth(t) + 0.01;
      float clear = 1.0 - smoothstep(0.25, 0.8, thin);
      float tone = hash11(id);
      float bands = texture2D(uNoise, vec2(x * 0.012, y * 0.042)).b;
      float grain = texture2D(uNoise, vec2(x * 0.05, y * 0.21)).b;
      // The gap below a layer is dark, and its upper edge catches the light.
      float gape = smoothstep(0.3, 0.62, texture2D(uNoise, vec2(x * 0.043, id * 0.37)).g);
      float gap = (1.0 - smoothstep(0.02, 0.07 + 0.05 * gape + thin, f)) * (0.12 + 0.88 * gape) * clear;
      float lip = smoothstep(0.8, 0.98, f) * clear;
      // Cracks run down from layer to layer, and now and then through several.
      float w = 2.0 + 3.4 * tone;
      float g = x / w + tone * 9.0 + (texture2D(uNoise, vec2(x * 0.1, vPlace.y * 0.16)).g - 0.5) * 0.42;
      float block = hash11(id + floor(g) * 13.0);
      float split_ = seam(g * w, w, 0.02 + 0.035 * gape, fwidth(g) * w) * step(0.35, block);
      float cleft = abs(texture2D(uNoise, vec2(x * 0.031, vPlace.y * 0.0042)).g - 0.5);
      cleft = (1.0 - smoothstep(0.004, 0.011 + 0.0015 * eye * 0.1, cleft)) * close;
      vec3 cliff = c * (0.9 + 0.26 * (tone - 0.5) * clear + 0.12 * (block - 0.5) * clear
        + (bands - 0.5) * 0.5 + (grain - 0.5) * 0.34 + 0.14 * lip);
      cliff *= 1.0 - 0.5 * max(gap, max(split_ * 0.9, cleft));
      cliff = mix(cliff, cliff * vec3(1.16, 1.03, 0.86), smoothstep(0.4, 0.75, texture2D(uNoise, q * 0.013).g));
      earth = mix(cliff, earth, floor_);
      push = mix(vec2(0.0, (gap - lip) * 0.55) + (fine.rg - 0.5) * (0.5 + 0.8 * close), push, floor_);
    }
    c = earth;
    if (paved) {
      // Packed earth where karts go, loose stones beside it.
      float few = texture2D(uNoise, q * 0.11).g;
      float loose = clamp(1.1 - 1.2 * worn, 0.0, 1.0);
      vec4 pebble = texture2D(uRelief, q.yx * 0.27 + 0.2);
      float stone = smoothstep(0.55, 0.75, pebble.b) * smoothstep(0.52, 0.66, few * 0.7 + 0.3 * loose) * close;
      c *= 1.0 - 0.1 * worn;
      c = mix(c, c * 1.22 + 0.02, stone);
      push = push * (1.0 - 0.65 * worn) + (pebble.rg - 0.5) * 1.6 * stone;
    }
  } else if (kind < 3.5 && paved) {
    // Boards across the road, each with its own tone, grain and nails.
    float row = s / 0.46;
    float id = floor(row);
    float shift = hash11(id);
    float col = lat / 3.8 + shift * 5.0;
    float board = hash11(id * 1.31 + floor(col) * 17.0);
    float clear = 1.0 - smoothstep(0.3, 0.9, wide.y / 0.46);
    float grain = texture2D(uNoise, vec2(s * 0.31 + board, lat * 0.055 + board * 7.0)).a;
    float knots = texture2D(uNoise, vec2(s * 0.9 + board * 3.0, lat * 0.12)).a;
    c *= 1.0 + clear * (0.34 * board - 0.17);
    c = mix(c, c * vec3(1.07, 0.98, 0.88), clear * (hash11(board * 91.0) - 0.3));
    c *= 1.0 + (grain - 0.5) * 0.36 * (0.4 + 0.6 * clear) + (knots - 0.5) * 0.26 * close;
    float gap = max(seam(s, 0.46, 0.014, wide.y), seam(col * 3.8, 3.8, 0.012, wide.x) * clear);
    float bevel = seam(s, 0.46, 0.035, 0.04 + wide.y) * clear;
    c *= 1.0 - 0.62 * gap - 0.12 * bevel;
    vec2 nail = vec2(abs(fract(row) - 0.5) * 0.46 - 0.13, 1.9 - abs(fract(col) - 0.5) * 3.8 - 0.09);
    float dots = 1.0 - smoothstep(0.012, 0.022 + wide.x, length(nail));
    c *= 1.0 - 0.5 * dots * close * step(wide.x, 0.02);
    push = vec2((fract(row) - 0.5) * bevel * 0.9, (knots - 0.5) * 0.25 * close);
    coat = 0.08 + 0.05 * worn;
  } else if (kind < 3.5) {
    float g = texture2D(uNoise, q * 0.085).a * 0.5 + texture2D(uNoise, q * 0.31).a * 0.5;
    float pores = texture2D(uNoise, q * 0.93).a;
    c *= 1.0 + (g - 0.5) * 0.62 + (pores - 0.5) * 0.4 * close;
    push = (texture2D(uRelief, q * 0.3).rg - 0.5) * 0.45 * close;
    coat = 0.07;
  } else if (kind < 4.5) {
    // Paint: a hint of weather and a soft sheen.
    float g = texture2D(uNoise, q * 0.05).g;
    c *= 1.0 + (g - 0.5) * 0.1;
    coat = 0.1;
    if (paved && !laid && way.x > 0.0) {
      // A painted floor: joints, scuffs and a dull film of dust.
      float lanes = max(1.0, floor((way.x + way.y) / 4.4));
      float strip = (way.x + way.y) / lanes;
      float joint = max(seam(s, 5.0, 0.018, wide.y), seam(lat + way.x, strip, 0.016, wide.x));
      float soft = max(seam(s, 5.0, 0.1, 0.3 + wide.y), seam(lat + way.x, strip, 0.1, 0.3 + wide.x));
      float scuff = texture2D(uNoise, vec2(s * 0.021, lat * 0.13)).g;
      float dust = texture2D(uNoise, q * 0.6).r;
      c *= 1.0 - hard * (0.34 * joint + 0.12 * soft + 0.16 * smoothstep(0.45, 0.8, scuff) - 0.1 * (dust - 0.5) * close);
    }
  } else if (kind < 5.5) {
    // Snow and frost: soft drifts, blue hollows, sparks of light.
    vec4 r = texture2D(uRelief, q * 0.05);
    vec4 fine = texture2D(uRelief, q * 0.5);
    c = mix(c, c * vec3(0.84, 0.93, 1.08), smoothstep(0.35, 0.75, texture2D(uNoise, q * 0.06).g));
    push = (r.rg - 0.5) * 0.9 + (fine.rg - 0.5) * 0.4 * close;
    sparkle = 1.0;
    coat = 0.12;
  } else if (kind < 7.5) {
    // Brick in running bond, 0.8 by 0.28 m so that it reads at speed.
    vec2 b = q / vec2(0.8, 0.28);
    b.x += 0.5 * mod(floor(b.y), 2.0);
    vec2 id = floor(b);
    vec2 f = b - id;
    vec2 w = fwidth(b) + vec2(0.03, 0.08);
    vec2 e = smoothstep(vec2(0.0), w, f) * smoothstep(vec2(0.0), w, 1.0 - f);
    float clear = 1.0 - smoothstep(0.3, 1.1, max(fwidth(b.x), fwidth(b.y)));
    float tone = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5);
    vec3 brick = c * (0.78 + 0.42 * tone) * (0.88 + 0.24 * texture2D(uNoise, q * 0.6).r);
    c = mix(c * 0.95, mix(mix(c, vec3(0.72, 0.68, 0.6), 0.6), brick, e.x * e.y), clear);
    push = (vec2(1.0) - e) * sign(f - 0.5) * -0.5 * clear;
  } else if (kind < 8.5) {
    // Glazed tile, 0.7 m square.
    vec2 b = q / 0.7;
    vec2 id = floor(b);
    vec2 f = b - id;
    vec2 w = fwidth(b) + 0.05;
    vec2 e = smoothstep(vec2(0.0), w, f) * smoothstep(vec2(0.0), w, 1.0 - f);
    float clear = 1.0 - smoothstep(0.25, 0.9, max(fwidth(b.x), fwidth(b.y)));
    float tone = fract(sin(dot(id, vec2(26.65, 41.31))) * 24634.6);
    c = mix(c, c * mix(0.6, 0.86 + 0.26 * tone, e.x * e.y), clear);
    push = (vec2(1.0) - e) * sign(f - 0.5) * -0.4 * clear;
    coat = 0.45;
  } else if (kind < 9.5) {
    // Metal panels with seams, brushed one way.
    vec2 b = q / vec2(2.4, 1.6);
    vec2 f = fract(b);
    vec2 w = fwidth(b) + 0.012;
    vec2 e = smoothstep(vec2(0.0), w, f) * smoothstep(vec2(0.0), w, 1.0 - f);
    float clear = 1.0 - smoothstep(0.1, 0.5, max(fwidth(b.x), fwidth(b.y)));
    c *= mix(1.0, 0.62 + 0.38 * e.x * e.y, clear);
    c *= 0.94 + 0.12 * texture2D(uNoise, q * vec2(0.02, 0.7)).r;
    coat = 0.95;
    steel = 0.55;
  } else if (kind < 10.5) {
    // Glass: sky by day. At night a room behind it, lit in its own colour.
    float room = fract(vFx.y * 7.31 + 0.61);
    glowing = c * uNight * (room > 0.28 ? 0.9 + 0.6 * room : 0.06);
    c = mix(c, vec3(0.06, 0.12, 0.18), 0.86);
    tinted = 0.0;
    coat = 1.0;
    steel = 0.75 * (1.0 - 0.8 * uNight);
  } else if (kind < 11.5) {
    // Sand: ripples and bright grains.
    float bend = texture2D(uNoise, q * 0.03).g * 9.0;
    float ripple = sin((q.x * 0.6 + q.y) * 5.0 + bend);
    c *= 1.0 + 0.09 * ripple * close + (texture2D(uNoise, q * 0.7).r - 0.5) * 0.3 * close
      + (texture2D(uNoise, q * 0.02).g - 0.5) * 0.25;
    push = vec2(0.6, 1.0) * cos((q.x * 0.6 + q.y) * 5.0 + bend) * 0.13 * close
      + (texture2D(uRelief, q * 0.16).rg - 0.5) * 0.6;
    sparkle = 0.25;
  } else if (kind < 12.5) {
    // Foam at the water's edge comes and goes.
    vec2 sway = vec2(sin(uTime * 0.5 + q.y * 0.3), cos(uTime * 0.43 + q.x * 0.3)) * 0.02;
    vec2 bend = (texture2D(uNoise, q * 0.05 + sway * 0.3).rg - 0.5) * 0.12;
    float lace = min(texture2D(uRelief, q * 0.06 + bend + sway).b, texture2D(uRelief, q * 0.11 - bend + 0.4).b + 0.12);
    float wash = texture2D(uNoise, q * 0.045 - sway).g + 0.1 * sin(uTime * 0.8 + q.x * 0.2 + q.y * 0.13);
    c = mix(c, vec3(1.0), 0.95 * smoothstep(0.5, 0.05, lace - (wash - 0.55) * 1.1));
  } else if (kind < 13.5) {
    // Stucco: a rough coat with rain marks.
    float g = texture2D(uNoise, q * vec2(0.11, 0.035)).g;
    c *= 0.96 + (g - 0.5) * 0.2 + (texture2D(uNoise, q * 0.8).r - 0.5) * 0.12 * close;
    push = (texture2D(uRelief, q * 0.7).rg - 0.5) * 0.9 * close;
  } else if (kind < 14.5) {
    // Lacquer: car bodies, ships and aircraft.
    coat = 0.9;
  } else {
    // Indoors: clean paint, and floors that mirror the lamps.
    c *= 1.0 + (texture2D(uNoise, q * 0.05).g - 0.5) * 0.08;
    coat = facing.y > 0.9 ? 0.5 : 0.1;
  }
  if (paved) {
    // Loose ground keeps the ruts of two lanes of karts.
    if (kind > 0.5 && kind < 2.5 || kind > 10.5 && kind < 11.5) {
      vec4 bend = texture2D(uNoise, vec2(s * 0.007, 0.4));
      vec2 x = vec2(off + (bend.g - 0.5) * 1.5, off + (way.z > 0.0 ? 3.1 : -3.1) + (bend.r - 0.5) * 2.4);
      vec2 y = abs(x) - 0.62;
      float rough = texture2D(uNoise, vec2(s * 0.03, lat * 0.24)).g;
      vec2 rut = exp(-y * y * 13.0) * vec2(1.0, 0.6) * smoothstep(0.1, 0.55, vec2(rough, 1.0 - rough) + vec2(0.35, 0.0));
      float deep = kind < 1.5 ? 0.5 : 1.0;
      c *= 1.0 - deep * (0.24 * max(rut.x, rut.y) + 0.05 * worn);
      push.y += dot(y * sign(x) * rut, vec2(1.0)) * 3.4 * deep;
      // Waves that brakes push up.
      push.x += cos(s * 8.0 + bend.a * 6.0 + lat * 0.4) * way.w * worn * 0.3 * close * deep;
      // Treads, right in front of the lens.
      push.x += sin(s * 34.0 + abs(y.x) * 24.0) * rut.x * 0.35 * deep * (1.0 - smoothstep(0.05, 0.12, wide.y));
    }
    float bite = kind < 0.5 || kind > 5.5 && kind < 6.5 ? 1.0 : kind > 2.5 && kind < 3.5 ? 0.55 : 0.4;
    c *= 1.0 - 0.72 * rubber * bite;
    coat += 0.06 * rubber;
    if (!laid) {
      vec4 bank = wayAt(s, lat < 0.0 ? 2.0 : 3.0);
      if (bank.a > 0.0 && edge < 2.0) {
        float tuft = texture2D(uNoise, q * 0.21).g * 0.55 + texture2D(uNoise, q * 0.77).g * 0.45;
        float creep = bank.a * smoothstep(0.0, 0.12, tuft - 0.3 - edge * 0.42);
        c = mix(c, bank.rgb * (0.55 + 0.75 * tuft), creep);
        push = mix(push, (texture2D(uRelief, q * 0.6).rg - 0.5) * 1.4, creep);
        coat *= 1.0 - creep;
      }
    }
    vec4 dirt = wayAt(s, 4.0);
    if (dirt.a > 0.0) {
      float streak = texture2D(uNoise, vec2(s * 0.017, lat * 0.33)).g * 0.6 + texture2D(uNoise, q * 0.3).g * 0.4;
      c = mix(c, dirt.rgb * (0.75 + 0.5 * streak), smoothstep(0.62, 0.3, streak + 0.42 - 0.72 * dirt.a * (0.5 + 0.5 * worn)) * 0.8);
    }
  }
  if (uFrost > 0.0 && (kind < 9.5 || kind > 10.5) && vFx.w <= 0.5) {
    float patchy = texture2D(uNoise, q * 0.023 + 0.2).g * 0.4
      + texture2D(uNoise, vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6) * 0.09).g * 0.35
      + texture2D(uNoise, q * 0.41).g * 0.25;
    float white = frostOn(facing.y, patchy);
    // Not on the bed of a river.
    if (vFx.w > 0.0) white *= smoothstep(0.0, 0.3, vPlace.y);
    // Wheels keep the road clear, and roofs keep it dry below them.
    if (roadness > 0.0) white *= 0.24;
    else if (kind > 2.5 && kind < 3.5) white *= 0.7;
    else if (kind > 1.5 && kind < 2.5) white *= 1.0 - 0.6 * smoothstep(0.85, 0.96, facing.y);
    if (uOpenOn > 0.5) white *= 1.0 - smoothstep(1.5, 4.0,
      texture2D(uOpen, (vPlace.xz - uOpenBox.xy) * uOpenBox.zw).r - vPlace.y);
    if (paved) white *= 1.0 - 0.75 * exp(-off * off * 0.09);
    c = mix(c, RIME * (0.86 + 0.2 * patchy), white);
    sparkle = max(sparkle, white * 0.9);
    through *= 1.0 - white;
    push *= 1.0 - 0.5 * white;
  }
  bump = -(along * push.x + across * push.y);
  diffuseColor.rgb = max(c, 0.0) * (1.0 - uRain * 0.14);
}`

export const RICH_VARS = `
varying vec4 vCalm;
uniform sampler2D uRelief;
/** Slope of small bumps, in world space. */
vec3 bump = vec3(0.0);
/** How shiny, how much of that is metal, and light of its own. */
float coat = 0.0, steel = 0.0, sparkle = 0.0, through = 0.0, puddle = 0.0;
float sunlit = 1.0, open = 1.0, tinted = 0.7;
vec3 glowing = vec3(0.0);
vec3 solid = vec3(0.0, 1.0, 0.0);
`

/** After the normal is known: bend it, then find what light arrives. */
export const RICH_NORMAL = `
#include <normal_fragment_begin>
{
  float seat = 1.0 - smoothstep(60.0, 150.0, length(vViewPosition)) * 0.7;
  solid = normalize(facing + bump * 0.55 * seat);
  normal = normalize((viewMatrix * vec4(solid, 0.0)).xyz);
  sunlit = sunAt(vPlace, facing) * cloudAt(vPlace.xz);
  // A face turned away is in its own shade. Leaves let some light through.
  // Cliffs that the sun just grazes fade in slowly, or their facets would flash.
  float graze = vFx.z > 0.09 && vFx.z < 0.16 && facing.y < 0.7 ? 0.5 : 0.1;
  if (through < 0.5) sunlit *= smoothstep(0.0, graze, dot(facing, uSunDir));
  open = openAt(vPlace);
  if (vPlace.y < 0.0 && vFx.w > 0.0) {
    // Water scatters light into every corner.
    sunlit = mix(0.4, 1.0, sunlit);
    open = mix(1.25, 1.0, open);
  }
}`

/** Ambient light is dimmer in corners and bluer in the shade. */
export const RICH_SHADE = `
#include <aomap_fragment>
{
  float far = smoothstep(90.0, 200.0, length(vViewPosition));
  float ao = mix(open, 1.0, far);
  reflectedLight.indirectDiffuse *= ao * mix(vec3(0.8, 0.93, 1.14), vec3(1.05, 1.02, 0.97), sunlit);
  reflectedLight.directDiffuse *= mix(1.0, ao, 0.3);
  vec3 lamp = lampAt(vPlace, solid);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * lamp * (0.4 + 0.6 * ao);
  vec3 back = normalize(cameraPosition - vPlace);
  if (through > 0.0) {
    // Leaves with the sun behind them light up from within.
    float behind = pow(max(0.0, dot(-back, uSunDir)), 3.0);
    float wrap = max(0.0, 0.35 - dot(solid, uSunDir)) * 0.5;
    reflectedLight.directDiffuse += diffuseColor.rgb * uSunHue * sunlit
      * (behind * 0.55 + wrap * 0.3) * vec3(1.05, 1.1, 0.5);
    float rim = pow(1.0 - clamp(dot(back, solid), 0.0, 1.0), 3.0);
    reflectedLight.directDiffuse += diffuseColor.rgb * uSunHue * sunlit * rim * 0.16;
  }
  if (coat > 0.0) {
    vec3 up = normalize(mix(solid, facing, max(puddle, 0.4)));
    vec3 shine = coatAt(up, back, sunlit, mix(24.0, 90.0, max(coat, puddle)));
    float f = pow(1.0 - clamp(dot(back, up), 0.0, 1.0), 4.0);
    shine = mix(shine, skyAt(reflect(-back, up)) * mix(vec3(1.0), diffuseColor.rgb * 1.4, tinted), steel);
    reflectedLight.directDiffuse *= 1.0 - steel * 0.45;
    reflectedLight.indirectDiffuse *= 1.0 - max(steel, coat * f * 0.8) * 0.7;
    reflectedLight.indirectDiffuse += shine * coat * mix(ao, 1.0, 0.4);
    if (coat > 0.25) reflectedLight.indirectDiffuse += lampGleam(vPlace, reflect(-back, up))
      * coat * (0.12 + 0.5 * f + 0.3 * puddle) * step(0.5, facing.y);
  }
  if (sparkle > 0.0) {
    // Each grain faces its own way and flashes as the camera moves.
    vec3 cell = floor(vPlace * 11.0);
    vec3 way = fract(sin(vec3(dot(cell, vec3(127.1, 311.7, 74.7)), dot(cell, vec3(269.5, 183.3, 246.1)),
      dot(cell, vec3(113.5, 271.9, 124.6)))) * 43758.5) - 0.5;
    vec3 dot_ = fract(vPlace * 11.0) - 0.5;
    float hit = pow(max(0.0, dot(normalize(way + facing * 0.55), normalize(back + uSunDir))), 90.0);
    float near = 1.0 - smoothstep(12.0, 34.0, length(vViewPosition));
    reflectedLight.directDiffuse += (uSunHue * sunlit + lamp * 2.0) * hit * near * sparkle * 5.0
      * smoothstep(0.42, 0.1, length(dot_));
  }
}`
