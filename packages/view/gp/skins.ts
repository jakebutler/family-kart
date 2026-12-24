import { compiled } from './compile'
import * as T from 'three'
import type { Steps } from './steps'

/**
 * What things are made of, up close: one tiling picture for each material,
 * drawn by the graphics chip itself when the first course is opened. Nothing is
 * downloaded.
 *
 * Each material is a layer of two texture arrays:
 *
 * - `uSkin`: slope of the surface in red and green, how deep a spot lies in
 *   blue (1 is on top, 0 at the bottom of a crack), and roughness in alpha.
 * - `uTone`: with alpha 1 a tint, where half grey changes nothing. With alpha
 *   0 a colour of its own, such as mortar or the head of a nail.
 */

export type Skin = {
  /** Metres that one tile covers. */
  tile: number
  /** The steepest slope in it. Small ones keep glossy things smooth. */
  steep: number
  /** Sets h (metres), r (roughness), c (tint, 1 is none) and a. */
  glsl: string
}

export const SKINS = {
  asphalt: {
    tile: 1.6,
    steep: 0.9,
    glsl: `
      vec4 big = cells(uv, 88, 1), small = cells(uv + 0.31, 190, 2);
      float s1 = smoothstep(0.62, 0.2, big.x) * step(0.3, big.z), s2 = smoothstep(0.6, 0.15, small.x);
      // Wheels have worn the tops flat.
      h = 0.004 * min(max(s1, s2 * 0.7), 0.62) + 0.0006 * fbm(uv, 64, 3, 3);
      float on = max(s1, s2 * 0.75);
      float id = mix(small.z, big.z, step(s2 * 0.75, s1));
      c = vec3(mix(0.62, 0.8 + 0.62 * id, on));
      c *= mix(vec3(1.0), vec3(1.07, 1.0, 0.9), step(0.72, id) * on);
      c *= 0.9 + 0.2 * fbm(uv, 5, 4, 5);
      r = mix(0.93, 0.62 + 0.2 * id, on);`,
  },
  concrete: {
    tile: 3,
    steep: 0.35,
    glsl: `
      float cloud = fbm(uv, 4, 5, 1), fine = fbm(uv, 90, 2, 2);
      vec4 pit = cells(uv, 120, 3), pit2 = cells(uv + 0.4, 240, 7);
      float hole = step(pit.z, 0.09) * smoothstep(0.34, 0.12, pit.x);
      hole = max(hole, step(pit2.z, 0.1) * smoothstep(0.36, 0.12, pit2.x) * 0.7);
      float broom = noise(uv * vec2(6.0, 380.0), ivec2(6, 380), 4);
      float crack = line_(uv, 3, 0.0035, 9) * smoothstep(0.5, 0.62, fbm(uv, 3, 2, 12));
      h = 0.0009 * fine + 0.0005 * broom - 0.004 * hole - 0.004 * crack;
      c = vec3(0.72 + 0.56 * cloud) * (0.94 + 0.12 * fine);
      c *= mix(vec3(1.0), vec3(1.05, 1.0, 0.93), smoothstep(0.4, 0.7, fbm(uv, 3, 3, 6)));
      c *= 1.0 - 0.5 * hole - 0.55 * crack;
      r = 0.72 + 0.16 * fine + 0.1 * hole;`,
  },
  dirt: {
    tile: 3,
    steep: 0.8,
    glsl: `
      vec2 q = warp(uv, 7, 0.02, 1);
      vec4 a1 = cells(q, 30, 2), b1 = cells(uv + 0.2, 76, 3), g1 = cells(uv, 210, 4);
      float peb = step(0.7, a1.z) * smoothstep(0.46, 0.3, a1.x);
      float dome = step(0.7, a1.z) * sqrt(max(0.0, 1.0 - a1.x * a1.x * 5.0));
      float gravel = step(0.58, b1.z) * smoothstep(0.5, 0.3, b1.x);
      float clod = fbm(uv, 12, 5, 6);
      h = 0.012 * dome * a1.w + 0.004 * gravel * b1.w + 0.012 * clod + 0.0012 * g1.z;
      c = vec3(0.78 + 0.44 * clod) * (0.88 + 0.24 * g1.z);
      c = mix(c, vec3(1.18, 1.16, 1.14) * (0.7 + 0.5 * a1.w), peb * 0.8);
      c = mix(c, vec3(1.1, 1.06, 1.0) * (0.7 + 0.5 * b1.w), gravel * 0.7);
      // Damp and dry patches.
      c *= mix(vec3(0.9, 0.88, 0.86), vec3(1.06, 1.05, 1.02), smoothstep(0.35, 0.65, fbm(uv, 3, 4, 8)));
      r = 0.95 - 0.2 * peb;`,
  },
  lawn: {
    tile: 2,
    steep: 1.4,
    glsl: `
      c = vec3(0.34, 0.4, 0.3);
      for (int k = 0; k < 6; k++) {
        vec4 b = blades(uv + float(k) * 0.137, 34 + k * 3, 20 + k, 0.085, 1.15);
        float top = b.x * (0.4 + 0.12 * float(k));
        if (top > h) {
          h = top;
          c = mix(vec3(0.62, 0.74, 0.5), vec3(1.2, 1.24, 0.92), b.z) * (0.6 + 0.12 * float(k));
          c *= mix(vec3(1.0), b.y > 0.82 ? vec3(1.5, 1.2, 0.8) : vec3(0.86, 1.06, 0.92), step(0.55, b.y));
        }
      }
      h *= 0.02;
      c *= 0.86 + 0.28 * fbm(uv, 4, 3, 9);
      r = 0.72;`,
  },
  bark: {
    tile: 1.5,
    steep: 1.4,
    glsl: `
      vec2 q = uv + vec2(0.035, 0.05) * (vec2(fbm(uv, 7, 4, 1), fbm(uv + 0.5, 7, 4, 2)) - 0.5);
      vec4 a1 = cellsAt(q * vec2(13.0, 3.0), ivec2(13, 3), 3);
      vec4 b1 = cellsAt(q * vec2(30.0, 9.0), ivec2(30, 9), 4);
      float plate = smoothstep(0.02, 0.4, a1.y - a1.x);
      float split_ = smoothstep(0.0, 0.24, b1.y - b1.x);
      float fibre = noise(q * vec2(150.0, 14.0), ivec2(150, 14), 5);
      h = 0.03 * plate + 0.008 * split_ * plate + 0.003 * fibre;
      c = mix(vec3(0.34, 0.3, 0.28), vec3(1.05, 1.0, 0.96) * (0.82 + 0.4 * a1.z), plate);
      c *= mix(0.72, 1.04, split_) * (0.84 + 0.32 * fibre);
      c = mix(c, c * vec3(0.82, 1.02, 0.7), smoothstep(0.55, 0.75, fbm(uv, 5, 4, 6)) * 0.6);
      r = 0.95 - 0.1 * fibre;`,
  },
  planks: {
    tile: 2.4,
    steep: 0.9,
    glsl: `
      float row = floor(uv.y * 12.0);
      float shift = rnd(ivec2(int(row), 5), 3);
      float along = fract(uv.x + shift);
      vec2 edge = vec2(min(along, 1.0 - along) * 2.4, (0.5 - abs(fract(uv.y * 12.0) - 0.5)) * 0.2);
      float gap = smoothstep(0.0015, 0.0045, min(edge.x, edge.y));
      float bevel = smoothstep(0.002, 0.012, min(edge.x, edge.y));
      vec3 g = grain(vec2(uv.x + shift, uv.y + shift * 7.0), 12, 7);
      float tone = rnd(ivec2(int(row), 8), 4);
      h = 0.006 * bevel + 0.0018 * g.x - 0.0008 * g.y + 0.002 * tone;
      c = vec3(0.8 + 0.34 * tone) * (0.8 + 0.36 * g.x) * (1.0 - 0.38 * g.y);
      c *= mix(vec3(1.06, 1.0, 0.92), vec3(0.96, 1.0, 1.05), rnd(ivec2(int(row), 9), 6));
      vec2 at = vec2(min(along, 1.0 - along) * 2.4 - 0.05, abs(fract(uv.y * 12.0) - 0.5) * 0.2 - 0.055);
      float nail = 1.0 - smoothstep(0.004, 0.0065, length(at));
      c = mix(c * mix(0.62, 1.0, bevel), vec3(0.11, 0.1, 0.1), nail);
      a = 1.0 - nail;
      c = mix(vec3(0.02, 0.016, 0.012), c, gap);
      a = min(a, gap);
      h -= 0.002 * nail;
      r = mix(0.95, 0.7 - 0.12 * g.x, gap) - 0.3 * nail;`,
  },
  wood: {
    tile: 1.2,
    steep: 0.5,
    glsl: `
      vec3 g = grain(uv, 6, 2);
      h = 0.0014 * g.x - 0.0007 * g.y;
      c = vec3(0.84 + 0.32 * g.x) * (1.0 - 0.34 * g.y);
      c *= mix(vec3(1.0), vec3(0.62, 0.52, 0.44), g.z * 0.8);
      c *= mix(vec3(1.05, 1.0, 0.94), vec3(0.95, 1.0, 1.04), fbm(uv, 3, 3, 5));
      r = 0.68 - 0.14 * g.x + 0.12 * g.y;`,
  },
  paint: {
    tile: 2,
    steep: 0.09,
    glsl: `
      float peel = fbm(uv, 80, 3, 1), wide = fbm(uv, 5, 5, 2);
      float brush = noise(uv * vec2(260.0, 5.0), ivec2(260, 5), 3);
      float strokes = noise(uv * vec2(34.0, 2.0), ivec2(34, 2), 9);
      vec4 speck = cells(uv, 60, 4);
      float dot_ = step(speck.z, 0.035) * smoothstep(0.2, 0.06, speck.x);
      float scratch = scratches(uv, 9, 0.0012, 5);
      // Here and there it has flaked off down to the first coat.
      vec4 flake = cells(warp(uv, 26, 0.012, 7), 17, 8);
      float chip = step(flake.z, 0.07) * smoothstep(0.3, 0.24, flake.x) * step(0.5, fbm(uv, 3, 2, 12));
      h = 0.00055 * peel + 0.0002 * brush + 0.0008 * wide - 0.0002 * scratch - 0.0005 * chip;
      c = vec3(0.86 + 0.28 * wide) * (0.97 + 0.06 * strokes) * (0.98 + 0.04 * peel);
      c *= 1.0 - 0.25 * dot_ - 0.08 * scratch - 0.22 * chip;
      r = 0.36 + 0.3 * wide + 0.06 * peel + 0.16 * scratch + 0.3 * chip;`,
  },
  brick: {
    tile: 2,
    steep: 0.9,
    glsl: `
      vec2 q = warp(uv, 40, 0.0022, 2);
      vec2 b = q * vec2(5.0, 16.0);
      b.x += 0.5 * mod(floor(b.y), 2.0);
      ivec2 id = ivec2(int(mod(floor(b.x), 5.0)), int(mod(floor(b.y), 16.0)));
      vec2 f = fract(b);
      vec2 e = min(f, 1.0 - f) * vec2(0.4, 0.125);
      float d = min(0.014 - length(max(vec2(0.014) - e, 0.0)), min(e.x, e.y));
      float on = smoothstep(0.0045, 0.0075, d), edge = smoothstep(0.004, 0.018, d);
      float tone = rnd(id, 7), warm = rnd(id, 8);
      float pits = fbm(uv, 70, 3, 3), cloud = fbm(uv, 24, 3, 4);
      h = 0.011 * edge + 0.0022 * pits * on + 0.003 * tone * on;
      vec3 clay = vec3(0.72 + 0.5 * tone) * (0.78 + 0.44 * cloud) * (0.88 + 0.24 * pits);
      clay *= mix(vec3(1.0), vec3(0.6, 0.56, 0.62), step(0.88, warm));
      clay *= mix(vec3(1.08, 0.98, 0.9), vec3(0.95, 1.0, 1.05), warm);
      vec3 mortar = vec3(0.5, 0.47, 0.42) * (0.8 + 0.3 * pits);
      c = mix(mortar, clay, on);
      a = on;
      r = mix(0.95, 0.8 + 0.12 * pits, on);`,
  },
  plaster: {
    tile: 2,
    steep: 0.55,
    glsl: `
      vec2 q = warp(uv, 5, 0.06, 1);
      float swirl = fbm(q, 9, 4, 2), grit = fbm(uv, 110, 2, 3);
      vec4 lump = cells(warp(uv, 20, 0.012, 9), 44, 4);
      float knock = smoothstep(0.55, 0.25, lump.x) * step(0.45, lump.z);
      float crack = line_(uv, 2, 0.0022, 6) * smoothstep(0.55, 0.66, fbm(uv, 3, 2, 7));
      h = 0.004 * swirl + 0.0016 * knock + 0.0011 * grit - 0.003 * crack;
      c = vec3(0.82 + 0.34 * swirl) * (0.95 + 0.1 * grit) * (1.0 + 0.05 * knock);
      c *= 1.0 - 0.45 * crack;
      r = 0.84 + 0.12 * grit;`,
  },
  rock: {
    tile: 6,
    steep: 1.4,
    glsl: `
      vec2 q = warp(uv, 5, 0.035, 1);
      // Broad faces, each struck off at its own slant, then smaller ones.
      vec3 a1 = chips(q * vec2(3.0, 4.0), ivec2(3, 4), 2), b1 = chips(warp(uv, 9, 0.02, 3) * vec2(8.0, 11.0), ivec2(8, 11), 4);
      vec3 g1 = chips(uv * vec2(22.0, 27.0), ivec2(22, 27), 5);
      float fine = fbm(uv, 80, 3, 6), broad = fbm(uv, 3, 4, 7);
      // Few cracks, and none that runs all the way round a stone.
      float open_ = smoothstep(0.5, 0.68, fbm(uv, 4, 3, 11));
      float rift = line_(uv, 3, 0.007, 12) * open_, split_ = line_(uv + 0.3, 8, 0.0035, 13) * (1.0 - open_) * smoothstep(0.42, 0.6, broad);
      h = 0.62 * a1.x + 0.17 * b1.x + 0.035 * g1.x + 0.004 * fine - 0.05 * rift - 0.02 * split_;
      c = vec3(0.8 + 0.26 * a1.z + 0.16 * (b1.z - 0.5)) * (0.8 + 0.34 * fine);
      // Worn edges are pale, and dust and damp stay in between.
      c *= 1.0 + 0.3 * smoothstep(0.08, 0.0, a1.y) * smoothstep(0.35, 0.6, a1.x) + 0.12 * smoothstep(0.1, 0.0, b1.y);
      c *= mix(0.72, 1.08, smoothstep(0.3, 0.75, a1.x * 0.6 + b1.x * 0.4));
      c *= 1.0 - 0.55 * max(rift, split_ * 0.8);
      c *= mix(vec3(1.08, 1.0, 0.91), vec3(0.93, 0.99, 1.07), smoothstep(0.3, 0.7, broad));
      vec4 lichen = cells(warp(uv, 30, 0.012, 8), 17, 9);
      c = mix(c, vec3(1.22, 1.24, 1.0), step(0.86, lichen.z) * smoothstep(0.4, 0.26, lichen.x) * 0.45);
      r = 0.84 + 0.12 * fine;`,
  },
  sand: {
    tile: 2.4,
    steep: 0.55,
    glsl: `
      vec2 q = warp(uv, 3, 0.09, 1);
      float w = fract(q.y * 13.0 + 0.6 * sin(6.2831853 * q.x));
      float ripple = smoothstep(0.0, 0.66, w) * (1.0 - smoothstep(0.66, 1.0, w));
      float soft = fbm(uv, 6, 4, 2);
      vec4 g = cells(uv, 240, 3);
      ripple *= smoothstep(0.25, 0.6, fbm(uv, 3, 3, 4));
      h = 0.011 * ripple + 0.02 * soft + 0.0008 * g.z;
      c = vec3(0.87 + 0.13 * ripple + 0.12 * soft) * (0.86 + 0.28 * g.z);
      c = mix(c, vec3(0.62, 0.55, 0.5), step(g.w, 0.05) * smoothstep(0.5, 0.3, g.x) * 0.7);
      vec4 shell = cells(uv + 0.17, 22, 6);
      float bit = step(0.95, shell.z) * smoothstep(0.2, 0.14, shell.x);
      c = mix(c, vec3(1.35, 1.32, 1.3), bit);
      h += 0.003 * bit;
      r = 0.92 - 0.35 * step(0.9, g.w);`,
  },
  snow: {
    tile: 3,
    steep: 0.5,
    glsl: `
      float soft = fbm(uv, 5, 5, 1), crisp = fbm(uv, 60, 3, 2);
      vec4 g = cells(uv, 200, 3), pock = cells(warp(uv, 18, 0.01, 7), 26, 4);
      float dent = step(0.75, pock.z) * smoothstep(0.42, 0.1, pock.x);
      h = 0.05 * soft + 0.0026 * crisp - 0.0024 * dent + 0.0006 * g.z;
      c = mix(vec3(0.86, 0.93, 1.04), vec3(1.03, 1.02, 1.0), smoothstep(0.3, 0.6, soft)) * (0.96 + 0.08 * g.z);
      c *= 1.0 - 0.04 * dent;
      r = 0.72 - 0.4 * step(0.93, g.w);`,
  },
  brushed: {
    tile: 1,
    steep: 0.14,
    glsl: `
      float l1 = noise(uv * vec2(4.0, 420.0), ivec2(4, 420), 1), l2 = noise(uv * vec2(11.0, 230.0), ivec2(11, 230), 2);
      float smear = fbm(uv, 4, 4, 3), scratch = scratches(uv, 8, 0.0011, 4);
      h = 0.00008 * l1 + 0.0001 * l2 - 0.0001 * scratch;
      c = vec3(0.92 + 0.08 * l1 + 0.08 * l2) * (0.96 + 0.08 * smear);
      r = 0.26 + 0.1 * l1 + 0.16 * smear + 0.15 * scratch;`,
  },
  panel: {
    tile: 2.4,
    steep: 0.45,
    glsl: `
      vec2 f = fract(uv * vec2(1.0, 2.0));
      vec2 at = f * vec2(2.4, 1.2);
      vec2 e = min(f, 1.0 - f) * vec2(2.4, 1.2);
      float near = min(e.x, e.y);
      float seam = smoothstep(0.003, 0.008, near), lip = smoothstep(0.004, 0.02, near);
      vec2 riv = abs(fract(at / 0.2) - 0.5) * 0.2;
      float d = min(length(vec2(e.x - 0.045, riv.y)), length(vec2(riv.x, e.y - 0.045)));
      float dome = sqrt(max(0.0, 1.0 - d * d / 0.00016));
      float dents = fbm(uv, 4, 4, 1), fine = fbm(uv, 80, 2, 2);
      float drip = noise(vec2(uv.x * 60.0, uv.y * 3.0), ivec2(60, 3), 5) * smoothstep(0.6, 1.0, f.y);
      float scratch = scratches(uv, 9, 0.0014, 7);
      h = 0.004 * lip + 0.0035 * dome + 0.004 * dents + 0.0002 * fine;
      c = vec3(0.95 + 0.1 * dents) * (1.0 - 0.16 * drip) * (1.0 - 0.1 * scratch);
      c *= mix(0.8, 1.0, lip);
      c = mix(vec3(0.03), c, seam);
      a = seam;
      r = 0.34 + 0.22 * dents + 0.16 * drip + 0.1 * scratch;`,
  },
  fabric: {
    tile: 0.6,
    steep: 1.1,
    glsl: `
      vec2 b = uv * 40.0;
      vec2 id = floor(b), g = fract(b) - 0.5;
      float over = mod(id.x + id.y, 2.0) > 0.5 ? 1.0 : -1.0;
      float up1 = cos(g.x * 3.1416) * (0.55 + 0.45 * over * cos(g.y * 3.1416));
      float up2 = cos(g.y * 3.1416) * (0.55 - 0.45 * over * cos(g.x * 3.1416));
      float up = max(up1, up2);
      float who = up1 > up2 ? rnd(ivec2(int(id.x), 1), 2) : rnd(ivec2(int(id.y), 2), 3);
      float fuzz = fbm(uv, 150, 2, 4), fold = fbm(uv, 3, 3, 5);
      h = 0.0032 * up + 0.0006 * fuzz + 0.004 * fold;
      c = vec3(0.6 + 0.44 * up) * (0.86 + 0.26 * who) * (0.9 + 0.2 * fuzz);
      r = 0.92;`,
  },
  cardboard: {
    tile: 1.2,
    steep: 0.3,
    glsl: `
      float flute = 0.5 + 0.5 * cos(uv.y * 6.2831853 * 96.0);
      float cloud = fbm(uv, 5, 4, 1), fine = fbm(uv, 120, 3, 2);
      vec4 dark = blades(uv, 26, 3, 0.05, 0.5), pale = blades(uv + 0.4, 23, 4, 0.05, 0.5);
      float fleck = dark.x * step(0.72, dark.y), fleck2 = pale.x * step(0.72, pale.y);
      float crease = line_(uv, 2, 0.003, 7) * smoothstep(0.5, 0.6, fbm(uv, 3, 2, 8));
      h = 0.0004 * flute + 0.0004 * fine + 0.002 * cloud - 0.0012 * crease;
      c = vec3(0.9 + 0.16 * cloud) * (0.95 + 0.1 * fine) * (0.985 + 0.03 * flute);
      c *= 1.0 - 0.22 * fleck + 0.16 * fleck2 + 0.1 * crease;
      r = 0.82 + 0.1 * fine;`,
  },
  /** The cut edge of a board: waves between two liners, 12 cm for each. */
  flute: {
    tile: 0.48,
    steep: 1.2,
    glsl: `
      vec2 b = uv * vec2(12.0, 4.0);
      float v = fract(b.y);
      float fibre = fbm(uv, 60, 3, 2);
      float wave = 0.5 + 0.3 * sin(b.x * 6.2831853 + 0.6 * sin(b.x * 12.566));
      float slope = 0.3 * 6.2831853 * abs(cos(b.x * 6.2831853)) / 4.0 * 12.0 / 10.0;
      float sheet = 1.0 - smoothstep(0.05, 0.075, abs(v - wave) / sqrt(1.0 + slope * slope));
      float liner = 1.0 - smoothstep(0.075, 0.1, min(v, 1.0 - v));
      float on = max(sheet, liner);
      h = 0.012 * on + 0.0008 * fibre;
      c = mix(vec3(0.16, 0.12, 0.09), vec3(1.08), on) * (0.86 + 0.28 * fibre);
      r = 0.9;`,
  },
  /** Metal wrap that somebody has crushed and smoothed again. */
  foil: {
    tile: 0.7,
    steep: 0.9,
    glsl: `
      float sum = 0.0, gain = 0.5;
      for (int k = 0; k < 4; k++) {
        vec4 g = cells(warp(uv, 7, 0.02, k), 5 << k, 3 + k);
        // Every facet is a flat of its own that leans its own way.
        vec2 lean = vec2(g.z, g.w) - 0.5;
        sum += (dot(lean, fract(uv * float(5 << k)) - 0.5) * 1.1 + 0.5 * (g.y - g.x)) * gain;
        gain *= 0.55;
      }
      h = 0.022 * sum;
      c = vec3(0.92 + 0.16 * sum);
      r = 0.16 + 0.1 * fbm(uv, 30, 2, 9);`,
  },
  hedge: {
    tile: 1.7,
    steep: 1.4,
    glsl: `
      c = vec3(0.12, 0.17, 0.12);
      r = 0.9;
      for (int k = 0; k < 6; k++) {
        vec4 b = leaves(uv + float(k) * 0.171, 10 + k, 30 + k);
        float top = b.x > 0.0 ? 0.25 + 0.13 * float(k) + 0.12 * b.x : 0.0;
        if (top > h) {
          h = top;
          c = vec3(0.9, 1.0, 0.84) * (0.34 + 0.15 * float(k));
          c *= (0.8 + 0.4 * b.y) * (0.82 + 0.3 * b.x) * (1.0 + 0.2 * b.z);
          c *= b.y > 0.86 ? vec3(1.35, 1.12, 0.7) : vec3(1.0);
          r = 0.46 + 0.14 * b.y;
        }
      }
      h *= 0.075;`,
  },
  roof: {
    tile: 1.6,
    steep: 1.4,
    glsl: `
      // Barrel tiles: a row laps over the one below it.
      vec2 b = uv * vec2(8.0, 5.0);
      b.y += (rnd(ivec2(int(floor(b.x)), 1), 3) - 0.5) * 0.12;
      ivec2 id = wrap(ivec2(floor(b)), ivec2(8, 5));
      vec2 g = fract(b);
      float x = g.x - 0.5;
      float barrel = sqrt(max(0.0, 1.0 - 4.6 * x * x));
      float tone = rnd(id, 5), fine = fbm(uv, 60, 3, 6);
      h = 0.07 * max(barrel, 0.25) + 0.03 * (1.0 - g.y) + 0.0015 * fine;
      c = vec3(0.68 + 0.52 * tone) * (0.86 + 0.28 * fine) * mix(0.4, 1.0, max(barrel, 0.35));
      c *= mix(vec3(1.08, 0.97, 0.88), vec3(0.94, 1.0, 1.06), rnd(id, 7));
      c *= mix(0.42, 1.0, smoothstep(0.0, 0.05, g.y)) * mix(1.0, 0.72, smoothstep(0.5, 1.0, g.y));
      c = mix(c, vec3(0.7, 0.78, 0.6), smoothstep(0.62, 0.8, fbm(uv, 9, 4, 8)) * 0.4);
      r = 0.76 + 0.16 * fine;`,
  },
  rubber: {
    tile: 0.5,
    steep: 0.35,
    glsl: `
      float fine = fbm(uv, 90, 3, 1), scuff = fbm(uv, 7, 4, 2);
      vec4 g = cells(uv, 100, 3);
      h = 0.0004 * fine + 0.0003 * smoothstep(0.5, 0.1, g.x);
      c = vec3(0.86 + 0.3 * scuff) * (0.92 + 0.16 * fine);
      r = 0.62 + 0.26 * scuff;`,
  },
  carpet: {
    tile: 0.6,
    steep: 1.2,
    glsl: `
      vec4 g = cells(warp(uv, 30, 0.006, 1), 46, 2), g2 = cells(uv + 0.4, 120, 5);
      float tuft = sqrt(max(0.0, 1.0 - g.x * g.x * 2.2));
      float lean = noise(uv * 9.0, ivec2(9), 3);
      h = 0.007 * tuft + 0.0014 * g2.z + 0.004 * lean;
      c = vec3(0.42 + 0.66 * tuft) * (0.8 + 0.4 * g.z) * (0.88 + 0.24 * g2.z) * (0.92 + 0.16 * lean);
      r = 0.97;`,
  },
  peel: {
    tile: 0.5,
    steep: 0.5,
    glsl: `
      vec4 g = cells(uv, 30, 1), g2 = cells(uv + 0.37, 64, 2);
      float pit = smoothstep(0.42, 0.08, g.x) * (0.45 + 0.55 * g.z);
      float pit2 = smoothstep(0.4, 0.1, g2.x) * step(0.5, g2.z);
      float soft = fbm(uv, 6, 4, 3);
      h = 0.003 * soft - 0.0021 * pit - 0.0006 * pit2;
      c = vec3(1.03 + 0.06 * soft) * mix(vec3(1.0), vec3(0.86, 0.72, 0.6), pit * 0.75);
      c *= 0.94 + 0.12 * fbm(uv, 3, 3, 5);
      r = 0.3 + 0.24 * pit + 0.1 * soft;`,
  },
  candy: {
    tile: 0.4,
    steep: 1.2,
    glsl: `
      vec4 g = cells(uv, 34, 1), g2 = cells(uv + 0.3, 70, 4);
      float cube = smoothstep(0.62, 0.42, g.x);
      h = 0.004 * cube * (0.5 + 0.8 * g.z) + 0.0016 * smoothstep(0.6, 0.35, g2.x) * g2.z;
      c = mix(vec3(0.86), vec3(1.1 + 0.4 * g.w), cube * 0.7);
      r = mix(0.6, 0.12 + 0.3 * g.w, cube);`,
  },
  glaze: {
    tile: 1.2,
    steep: 0.6,
    glsl: `
      vec2 b = uv * 4.0;
      ivec2 id = ivec2(floor(b));
      vec2 f = fract(b);
      vec2 e = min(f, 1.0 - f) * 0.3;
      float d = min(min(e.x, e.y), 0.02 - length(max(vec2(0.02) - e, 0.0)));
      float on = smoothstep(0.0035, 0.006, d), edge = smoothstep(0.003, 0.02, d);
      float tone = rnd(id, 2), wave = fbm(uv, 14, 3, 3), stain = fbm(uv, 5, 4, 4);
      // No two tiles lie quite level.
      h = 0.0045 * edge + 0.0009 * wave + on * 0.002 * dot(f - 0.5, vec2(rnd(id, 5), rnd(id, 6)) - 0.5);
      vec3 body = vec3(0.84 + 0.32 * tone) * (0.94 + 0.12 * wave);
      c = mix(vec3(0.4, 0.38, 0.35) * (0.7 + 0.5 * stain), body * mix(0.86, 1.0, edge), on);
      a = on;
      r = mix(0.9, 0.1 + 0.12 * stain, on);`,
  },
  thatch: {
    tile: 1.5,
    steep: 1.2,
    glsl: `
      // Straw and hay: long stalks, most of them one way.
      c = vec3(0.4, 0.36, 0.3);
      for (int k = 0; k < 5; k++) {
        vec4 b = blades(uv.yx + float(k) * 0.21, 26 + k * 2, 50 + k, 0.05, 1.3);
        float top = b.x * (0.45 + 0.13 * float(k));
        if (top > h) {
          h = top;
          c = vec3(1.0 + 0.2 * b.z) * (0.66 + 0.55 * b.y) * mix(vec3(1.0), vec3(1.04, 0.98, 0.84), b.y);
        }
      }
      h *= 0.02;
      r = 0.85;`,
  },
  /** Ripples on water: the slope counts, and lace for foam is in alpha. */
  ripple: {
    tile: 7,
    steep: 0.6,
    glsl: `
      for (int k = 0; k < 40; k++) {
        float turn = 2.0 * rnd(ivec2(k, 3), 1) - 0.6;
        float len = 2.0 + 26.0 * pow(rnd(ivec2(k, 5), 2), 1.5);
        vec2 dir = floor(vec2(cos(turn), sin(turn)) * len + 0.5);
        if (dot(dir, dir) < 1.0) dir = vec2(1.0, 0.0);
        float wave = 0.5 + 0.5 * sin(6.2831853 * (dot(dir, uv) + rnd(ivec2(k, 7), 3)));
        h += wave * wave * 0.06 / length(dir);
      }
      vec4 g = cells(warp(uv, 6, 0.05, 4), 9, 5), g2 = cells(warp(uv, 14, 0.02, 6), 24, 7);
      float web = min(g.y - g.x, (g2.y - g2.x) * 0.8 + 0.08);
      r = 1.0 - smoothstep(0.0, 0.22, web);`,
  },
  /**
   * Broad stains that hide the tiles: `uSkin` holds blotches, streaks that run
   * down a wall, moss, and dust, one in each channel.
   */
  stain: {
    tile: 23,
    steep: 1,
    glsl: `
      raw = vec4(
        fbm(uv, 4, 6, 1),
        smoothstep(0.35, 0.75, noise(uv * vec2(70.0, 3.0), ivec2(70, 3), 2) * 0.55
          + noise(uv * vec2(190.0, 6.0), ivec2(190, 6), 3) * 0.3 + fbm(uv, 6, 3, 4) * 0.3),
        smoothstep(0.42, 0.72, fbm(warp(uv, 8, 0.03, 8), 9, 6, 5)),
        fbm(uv, 23, 5, 6));`,
  },
  /** Clouds: broad heaps, their round tops, fine edges and high streaks. */
  cloud: {
    tile: 1,
    steep: 1,
    glsl: `
      float puff = 0.0, all = 0.0, gain = 0.5;
      ivec2 per = ivec2(5);
      vec2 q = warp(uv, 6, 0.03, 3);
      for (int k = 0; k < 6; k++) {
        puff += (1.0 - min(1.0, cellsAt(q * vec2(per), per, 10 + k).x * 1.25)) * gain;
        all += gain;
        gain *= 0.52;
        per *= 2;
      }
      puff /= all;
      raw = vec4(clamp(fbm(uv, 3, 7, 1) * 0.62 + puff * 0.5, 0.0, 1.0), puff,
        fbm(warp(uv, 9, 0.03, 5), 17, 6, 6), fbm(warp(uv, 3, 0.12, 7), 4, 7, 9));`,
  },
} satisfies Record<string, Skin>

export type SkinName = keyof typeof SKINS
const NAMES = Object.keys(SKINS) as SkinName[]
export const LAYERS = NAMES.length
/** The number of a material's layer. */
export const layerOf = (name: SkinName) => NAMES.indexOf(name)

const TOOLS = `
uint mixed(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float rnd(ivec2 p, int seed) {
  return float(mixed(uint(p.x) + mixed(uint(p.y) + mixed(uint(seed + 77))))) / 4294967295.0;
}
ivec2 wrap(ivec2 p, ivec2 per) { return ((p % per) + per) % per; }
/** Smooth noise from 0 to 1 that repeats after per squares. */
float noise(vec2 p, ivec2 per, int seed) {
  ivec2 i = ivec2(floor(p));
  vec2 f = p - floor(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float sum = 0.0;
  for (int y = 0; y < 2; y++)
    for (int x = 0; x < 2; x++) {
      float a = 6.2831853 * rnd(wrap(i + ivec2(x, y), per), seed);
      sum += dot(vec2(cos(a), sin(a)), f - vec2(x, y)) * (x == 0 ? 1.0 - u.x : u.x) * (y == 0 ? 1.0 - u.y : u.y);
    }
  return clamp(0.5 + sum * 0.78, 0.0, 1.0);
}
float fbm(vec2 uv, int per, int many, int seed) {
  float sum = 0.0, gain = 0.5, all = 0.0;
  for (int k = 0; k < many; k++) {
    sum += noise(uv * float(per), ivec2(per), seed * 31 + k) * gain;
    all += gain;
    gain *= 0.52;
    per *= 2;
  }
  return clamp((sum / all - 0.5) * 1.35 + 0.5, 0.0, 1.0);
}
float ridged(vec2 uv, int per, int many, int seed) {
  float sum = 0.0, gain = 0.5, all = 0.0;
  for (int k = 0; k < many; k++) {
    sum += (1.0 - abs(noise(uv * float(per), ivec2(per), seed * 31 + k) * 2.0 - 1.0)) * gain;
    all += gain;
    gain *= 0.5;
    per *= 2;
  }
  return sum / all;
}
vec2 warp(vec2 uv, int per, float by, int seed) {
  return uv + by * 2.0 * (vec2(fbm(uv, per, 3, seed + 40), fbm(uv, per, 3, seed + 41)) - 0.5);
}
/** Distance to the nearest point and to the next, then two dice of the nearest. */
vec4 cellsAt(vec2 p, ivec2 per, int seed) {
  ivec2 i = ivec2(floor(p));
  vec2 f = p - floor(p);
  float a = 9.0, b = 9.0;
  ivec2 best = ivec2(0);
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      ivec2 c = wrap(i + ivec2(x, y), per);
      vec2 at = vec2(x, y) + 0.5 + 0.78 * (vec2(rnd(c, seed), rnd(c, seed + 500)) - 0.5);
      float d = distance(f, at);
      if (d < a) { b = a; a = d; best = c; }
      else if (d < b) b = d;
    }
  return vec4(a, b, rnd(best, seed + 1000), rnd(best, seed + 1500));
}
vec4 cells(vec2 uv, int per, int seed) { return cellsAt(uv * float(per), ivec2(per), seed); }
/** Stone struck into flat faces. x: height, y: to the next face, z: a die. */
vec3 chips(vec2 p, ivec2 per, int seed) {
  ivec2 i = ivec2(floor(p));
  vec2 f = p - floor(p);
  vec3 best = vec3(-9.0, 9.0, 0.0);
  float next = -9.0;
  for (int y = -2; y <= 2; y++)
    for (int x = -2; x <= 2; x++) {
      ivec2 c = wrap(i + ivec2(x, y), per);
      vec2 d = f - vec2(x, y) - vec2(rnd(c, seed), rnd(c, seed + 500));
      float turn = rnd(c, seed + 700) * 6.2831853, die = rnd(c, seed + 900);
      float up = 0.75 + 0.35 * die + dot(d, vec2(cos(turn), sin(turn))) * 0.58 - 0.42 * dot(d, d);
      if (up > best.x) { next = best.x; best = vec3(up, 0.0, die); }
      else next = max(next, up);
    }
  return vec3(clamp(best.x - 0.4, 0.0, 1.2), best.x - next, best.z);
}
/** Thin, bent lines, as cracks run. */
float line_(vec2 uv, int per, float wide, int seed) {
  vec4 g = cells(warp(uv, per * 5, 0.03, seed), per, seed);
  return 1.0 - smoothstep(wide * 0.4, wide, (g.y - g.x) / float(per));
}
/** Strokes thrown at random. x: height, y: a die, z: how far up the stroke. */
vec4 blades(vec2 uv, int per, int seed, float wide, float long_) {
  vec2 p = uv * float(per);
  ivec2 i = ivec2(floor(p));
  vec2 f = p - floor(p);
  vec4 best = vec4(0.0);
  for (int y = -2; y <= 2; y++)
    for (int x = -2; x <= 2; x++) {
      ivec2 c = wrap(i + ivec2(x, y), ivec2(per));
      vec2 at = vec2(x, y) + vec2(rnd(c, seed), rnd(c, seed + 500));
      float die = rnd(c, seed + 900);
      float turn = (rnd(c, seed + 700) - 0.5) * 3.6;
      vec2 dir = vec2(sin(turn), cos(turn));
      vec2 d = f - at;
      float u = clamp(dot(d, dir) / long_, 0.0, 1.0);
      vec2 bend = vec2(-dir.y, dir.x) * u * u * (die - 0.5) * 0.7;
      float away = length(d - dir * u * long_ - bend) / (wide * (1.15 - u) * 1.6);
      float up = (1.0 - away) * (0.5 + 0.5 * die);
      if (away < 1.0 && up > best.x) best = vec4(up, die, u, 0.0);
    }
  return best;
}
/** Leaves with a rib down the middle. x: height, y: a die, z: rib. */
vec4 leaves(vec2 uv, int per, int seed) {
  vec2 p = uv * float(per);
  ivec2 i = ivec2(floor(p));
  vec2 f = p - floor(p);
  vec4 best = vec4(0.0);
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      ivec2 c = wrap(i + ivec2(x, y), ivec2(per));
      vec2 at = vec2(x, y) + vec2(rnd(c, seed), rnd(c, seed + 500));
      float die = rnd(c, seed + 900);
      float turn = rnd(c, seed + 700) * 6.2831853;
      vec2 d = f - at;
      d = vec2(d.x * cos(turn) + d.y * sin(turn), d.y * cos(turn) - d.x * sin(turn));
      d.y -= d.x * d.x * (die - 0.5) * 0.8;
      float u = d.x / 0.62;
      float half_ = 0.3 * (1.0 - u * u) * (1.0 - 0.25 * u);
      float v = abs(d.y) / max(half_, 0.001);
      if (abs(u) > 1.0 || v > 1.0) continue;
      float rib = smoothstep(0.0, 0.07, abs(d.y));
      float vein = smoothstep(0.0, 0.3, abs(fract((u - v * 0.35) * 4.0) - 0.5));
      float up = (0.35 + 0.65 * sqrt(1.0 - v * v)) * (0.72 + 0.28 * rib) * (0.9 + 0.1 * vein);
      if (up * (0.5 + die) > best.x) best = vec4(up * (0.5 + die), die, 1.0 - rib, 0.0);
    }
  return best;
}
/** Wood that grows along x. x: light and dark years, y: pores, z: knots. */
vec3 grain(vec2 uv, int rows, int seed) {
  vec4 k = cellsAt(uv * vec2(2.0, float(rows)), ivec2(2, rows), seed);
  float knot = k.z > 0.8 ? smoothstep(0.3, 0.0, k.x) : 0.0;
  float v = uv.y + fbm(uv, 3, 3, seed + 1) * 0.12 + knot * 0.05;
  float years = noise(vec2(uv.x * 3.0, v * float(rows * 14)), ivec2(3, rows * 14), seed + 2) * 0.65
    + noise(vec2(uv.x * 6.0, v * float(rows * 34)), ivec2(6, rows * 34), seed + 3) * 0.35;
  float pore = noise(vec2(uv.x * 46.0, uv.y * float(rows * 70)), ivec2(46, rows * 70), seed + 4);
  return vec3(clamp((years - 0.5) * 1.7 + 0.5, 0.0, 1.0), smoothstep(0.62, 0.86, pore), smoothstep(0.25, 0.9, knot));
}
/** A few long, thin scratches. */
float scratches(vec2 uv, int per, float wide, int seed) {
  vec4 b = blades(uv, per, seed, wide * float(per) * 1.4, 1.3);
  return b.x > 0.0 && b.y > 0.62 ? 1.0 : 0.0;
}
`

const FULL = `
out vec2 uv0;
void main() {
  uv0 = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  gl_Position = vec4(uv0 * 2.0 - 1.0, 0.0, 1.0);
}`

const isRaw = (n: SkinName) => SKINS[n].glsl.includes('raw =')

const DRAW = `
layout(location = 0) out vec4 outShape;
layout(location = 1) out vec4 outTone;
in vec2 uv0;
uniform int uLayer;
${TOOLS}
void main() {
  vec2 uv = uv0;
  float h = 0.0, r = 0.8, a = 1.0;
  vec3 c = vec3(1.0);
  vec4 raw = vec4(-1.0);
  ${NAMES.map((n, i) => `${i ? 'else ' : ''}if (uLayer == ${i}) {${SKINS[n].glsl}\n  }`).join('\n  ')}
  outShape = raw.x < 0.0 ? vec4(h, clamp(r, 0.04, 1.0), a, 0.0) : raw;
  outTone = vec4(max(c, 0.0), a);
}`

/** Turns height into slopes and depth. */
const CARVE = `
out vec4 outColor;
in vec2 uv0;
uniform sampler2D uShape;
uniform float uTile, uSteep, uRaw;
void main() {
  vec2 uv = uv0;
  vec4 here = texture(uShape, uv);
  if (uRaw > 0.5) { outColor = here; return; }
  vec2 d = 1.0 / vec2(textureSize(uShape, 0));
  float x0 = textureLod(uShape, uv - vec2(d.x, 0.0), 0.0).r, x1 = textureLod(uShape, uv + vec2(d.x, 0.0), 0.0).r;
  float y0 = textureLod(uShape, uv - vec2(0.0, d.y), 0.0).r, y1 = textureLod(uShape, uv + vec2(0.0, d.y), 0.0).r;
  vec2 slope = vec2(x1 - x0, y1 - y0) / (2.0 * d * uTile);
  // How far this spot lies below what is round it, near and wider.
  float low = 0.0;
  for (int k = 2; k < 7; k++)
    low += max(0.0, textureLod(uShape, uv, float(k)).r - here.r) / (float(1 << k) * d.x * uTile * 0.34);
  outColor = vec4(0.5 + 0.5 * clamp(slope / uSteep, -1.0, 1.0), 1.0 / (1.0 + low * 0.55), here.g);
}`

const DYE = `
out vec4 outColor;
in vec2 uv0;
uniform sampler2D uShape;
void main() {
  vec4 c = texture(uShape, uv0);
  // Every tint is as light as no tint, seen from afar.
  vec4 all = textureLod(uShape, uv0, 12.0);
  if (all.a > 0.995) c.rgb /= dot(all.rgb, vec3(0.3, 0.59, 0.11));
  outColor = vec4(clamp(mix(c.rgb, c.rgb * 0.5, c.a), 0.0, 1.0), c.a);
}`

const array = (size: number, anisotropy: number) =>
  new T.WebGLArrayRenderTarget(size, size, LAYERS, {
    depthBuffer: false,
    wrapS: T.RepeatWrapping,
    wrapT: T.RepeatWrapping,
    magFilter: T.LinearFilter,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: false,
    anisotropy,
  })

const program = (fragmentShader: string, uniforms: Record<string, unknown>) =>
  new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    vertexShader: FULL,
    fragmentShader,
    uniforms: Object.fromEntries(
      Object.entries(uniforms).map(([k, value]) => [k, { value }]),
    ),
    depthTest: false,
    depthWrite: false,
  })

/** The two texture arrays, made once and kept for every course. */
export class Skins {
  readonly skin: T.WebGLArrayRenderTarget
  readonly tone: T.WebGLArrayRenderTarget
  done = false
  private shape: T.WebGLRenderTarget
  private draw = program(DRAW, { uLayer: 0 })
  private carve = program(CARVE, { uShape: null, uTile: 1, uSteep: 1, uRaw: 0 })
  private dye = program(DYE, { uShape: null })
  private scene = new T.Scene()
  private cam = new T.Camera()
  private quad: T.Mesh

  constructor(readonly size: number) {
    this.skin = array(size, 8)
    this.tone = array(size / 2, 4)
    this.shape = new T.WebGLRenderTarget(size, size, {
      count: 2,
      type: T.HalfFloatType,
      depthBuffer: false,
      wrapS: T.RepeatWrapping,
      wrapT: T.RepeatWrapping,
      minFilter: T.LinearMipmapLinearFilter,
      generateMipmaps: true,
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(new Float32Array(9), 3),
    )
    this.quad = new T.Mesh(geo, this.draw)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    this.scene.matrixWorldAutoUpdate = false
  }

  /** Has the driver build the shaders, and waits for them. */
  async ready(gl: T.WebGLRenderer) {
    if (this.done) return
    const wait = [this.draw, this.carve, this.dye].map((m) => {
      this.quad.material = m
      gl.setRenderTarget(m === this.draw ? this.shape : this.skin)
      return compiled(gl, this.scene, this.cam)
    })
    gl.setRenderTarget(null)
    await Promise.all(wait)
  }

  private pass(
    gl: T.WebGLRenderer,
    mat: T.ShaderMaterial,
    to: T.WebGLRenderTarget,
    layer = 0,
  ) {
    this.quad.material = mat
    gl.setRenderTarget(to, layer)
    gl.render(this.scene, this.cam)
  }

  /** Paints one layer after the other. */
  *paint(gl: T.WebGLRenderer): Steps<void> {
    if (this.done) return
    for (const [i, name] of NAMES.entries()) {
      const { tile, steep } = SKINS[name]
      const old = gl.getRenderTarget()
      this.draw.uniforms.uLayer.value = i
      this.pass(gl, this.draw, this.shape)
      const { uShape, uTile, uSteep, uRaw } = this.carve.uniforms
      uShape.value = this.shape.textures[0]
      uTile.value = tile
      uSteep.value = steep
      uRaw.value = isRaw(name) ? 1 : 0
      const last = i === LAYERS - 1
      this.skin.texture.generateMipmaps = last
      this.tone.texture.generateMipmaps = last
      this.pass(gl, this.carve, this.skin, i)
      this.dye.uniforms.uShape.value = this.shape.textures[1]
      this.pass(gl, this.dye, this.tone, i)
      gl.setRenderTarget(old)
      yield 'skin ' + name
    }
    this.done = true
    this.shape.dispose()
    for (const m of [this.draw, this.carve, this.dye]) m.dispose()
    this.quad.geometry.dispose()
  }

  dispose() {
    for (const t of [this.skin, this.tone, this.shape]) t.dispose()
  }
}

const kept = new WeakMap<T.WebGLRenderer, Skins>()

/**
 * The materials for this renderer. They are kept from course to course, and
 * made again if the graphics chip has forgotten them or more detail is wanted.
 */
export function skinsOf(gl: T.WebGLRenderer, size: number) {
  const old = kept.get(gl)
  if (old && old.size >= size) return old
  old?.dispose()
  const made = new Skins(size)
  kept.set(gl, made)
  gl.domElement.addEventListener(
    'webglcontextlost',
    () => {
      if (kept.get(gl) === made) kept.delete(gl)
    },
    { once: true },
  )
  return made
}

const f = (v: number) => v.toFixed(4)

/** Needs GLSL 3. A material is read by the number of its layer. */
export const SKIN_PARS = `
uniform highp sampler2DArray uSkin;
uniform highp sampler2DArray uTone;
/** Tiles in a metre, and the steepest slope, of each layer. */
const vec2 SKIN[${LAYERS}] = vec2[${LAYERS}](${NAMES.map(
  (n) => `vec2(${f(1 / SKINS[n].tile)}, ${f(SKINS[n].steep)})`,
).join(', ')});
`

/** GLSL for the number of a layer. */
export const skinAt = (name: SkinName) => layerOf(name).toFixed(1)
