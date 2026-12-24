import * as T from 'three'
import { at, ceilingAt } from '../../gp/track'
import type { GpSample, GpTrack } from '../../gp/types'
import { poolAt, reach } from './land'
import { lit, litDefines, LIT_PARS, SEEN } from './light'
import { SKIN_PARS, skinAt } from './skins'
import { clamp, hash } from './mesh'
import type { Stage } from './stage'
import type { Theme } from './theme'
import { clock, Pieces, ROUND_FOG } from './world'

/** What a sheet of water looks like. */
export const FLOW = {
  /** Calm, deep water that a kart can dive into. */
  river: 0,
  /** Shallow and quick. Foam below 0 thins it out, down to nothing at -1. */
  creek: 1,
  fall: 2,
  current: 3,
  draft: 4,
  shaft: 5,
  rainbow: 6,
  veil: 7,
  /** Fog that lies low. `v` is its layer, from 0 below to 1 on top. */
  mist: 8,
  /**
   * The hollow of a breaking wave, seen from inside: `u` is metres along it and
   * `v` the angle round it from its floor. Only faces that look at the lens show.
   */
  barrel: 9,
  /** The outside of such a wave. `v` is metres round it. */
  swell: 10,
} as const

/** Flat panes round the hollow of a wave: draw it with this many. */
export const BARREL_PANES = 56

/** Most places of `churn` on one course. */
const CHURNS = 8

const VERTEX = `
attribute vec4 flow;
varying vec4 vFlow;
varying vec3 vPlace;
varying vec3 vNormal;
#include <common>
#include <fog_pars_vertex>
void main() {
  vFlow = flow;
  vNormal = normal;
  vPlace = position;
  vec4 mvPosition = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  ${ROUND_FOG}
}`

const FRAGMENT = `
uniform float uTime, uUnder, uRain;
uniform vec3 uSky, uSunTint;
uniform sampler2D uNoise;
varying vec4 vFlow;
varying vec3 vPlace;
varying vec3 vNormal;
#include <common>
#include <fog_pars_fragment>
${LIT_PARS}
#ifdef FINE
uniform vec3 uShoal, uBasin;
uniform vec4 uChurn[CHURNS];
${SKIN_PARS}
${SEEN}
/** Slope in red and green, height in blue, and a net of light in alpha. */
vec4 ripple(vec2 p) { return texture(uSkin, vec3(p, ${skinAt('ripple')})); }
#endif
float tex(vec2 p) { return texture2D(uNoise, p).g; }
void main() {
  float kind = floor(vFlow.z + 0.5);
  float u = vFlow.x, v = vFlow.y, k = vFlow.w;
  float left_ = clamp(1.0 + k, 0.0, 1.0);
  k = max(k, 0.0);
  vec3 col = vec3(1.0);
  float a = 0.0;
  if (kind < 1.5) {
#ifdef FINE
    // Boiling water where something falls in, and rings that run out from it.
    vec2 heave = vec2(0.0);
    for (int i = 0; i < CHURNS; i++) {
      vec4 one = uChurn[i];
      if (one.w <= 0.0) break;
      vec2 to = vPlace.xz - one.xy;
      float far = length(to) / one.z;
      if (far > 2.6) continue;
      float torn = tex(to * 0.07 - uTime * 0.05) - 0.5;
      k = max(k, one.w * (1.0 - smoothstep(0.25, 1.0, far + torn * 0.7)));
      heave += to / (length(to) + 0.1) * cos(far * one.z * 2.1 - uTime * 5.0) * one.w * smoothstep(0.3, 0.9, far) * smoothstep(2.6, 1.0, far) * 0.55;
    }
#endif
    float speed = kind < 0.5 ? 1.0 : 2.4;
    vec2 p = vec2(u * 0.028 - uTime * 0.03 * speed, v * 0.05);
    float r = tex(p) * 0.55 + tex(p * 2.3 + vec2(uTime * -0.021, 0.013 * uTime)) * 0.45;
    float line = 1.0 - smoothstep(0.0, 0.035, abs(r - 0.5));
    float foam = smoothstep(0.66 - k * 0.59, 0.76 - k * 0.56, r + k * 0.25);
    vec3 deep = kind < 0.5 ? vec3(0.02, 0.29, 0.36) : vec3(0.06, 0.40, 0.46);
    vec3 view = normalize(cameraPosition - vPlace);
    float graze = pow(1.0 - abs(view.y), 2.2);
    col = mix(deep, uSky, 0.18 + 0.62 * graze);
    col = mix(col, vec3(0.86, 0.98, 1.0), line * 0.16);
    // Out in the open there is hardly any: foam needs a bank, a rock or a weir.
    float froth = foam * (0.14 + 0.86 * k);
    col = mix(col, vec3(1.0), froth);
    a = mix(kind < 0.5 ? 0.6 : 0.88, 0.96, max(graze * 0.6, froth));
    if (!gl_FrontFacing) {
      // Seen from below: a bright, moving ceiling.
      float glow = 1.0 - smoothstep(0.0, 0.16, abs(r - 0.5));
      col = mix(vec3(0.10, 0.56, 0.62), vec3(0.62, 0.96, 0.92), glow * 0.45 + foam * k * 0.6);
      a = 0.62;
    }
#ifdef FINE
    {
      // Slopes of the water: slow swell, ripples across it, and a fine chop.
      vec2 at = vec2(u, v);
      vec2 run = vec2(uTime * 0.42 * speed, uTime * 0.09);
      float eye = distance(cameraPosition, vPlace);
      vec2 w1 = ripple(at * 0.045 - run * 0.05).rg, w2 = ripple(at.yx * 0.13 + run.yx * vec2(0.1, -0.13)).rg;
      vec4 r3 = ripple(at * 0.37 - run * vec2(0.31, -0.2));
      float fine = 1.0 / (1.0 + eye * 0.05), mid = 1.0 / (1.0 + eye * 0.012);
      vec2 w = (w1 + w1 - 1.0) * 0.5 + (w2 + w2 - 1.0).yx * 0.62 * mid + (r3.rg + r3.rg - 1.0) * 0.5 * fine;
      if (kind > 0.5) w *= 1.7;
      w -= heave;
      float up = gl_FrontFacing ? 1.0 : -1.0;
      vec3 n = normalize(vec3(-w.x * 0.2, 1.0, -w.y * 0.2)) * up;
      // What flies over water throws no crisp shadow on it.
      float sun = stillAt(vPlace, vec3(0.0, 1.0, 0.0)) * cloudAt(vPlace.xz);
      vec3 sunIn = uSunHue * sun * max(uSunDir.y, 0.12);
      vec3 round_ = ambientAt(vec3(0.0, 1.0, 0.0));
      if (up < 0.0) {
        // Seen from below: a round window to the sky, and round it a mirror of
        // the deep. Every ripple bends the edge between them.
        vec3 ray = -view;
        float window = smoothstep(0.6, 0.76, dot(ray, -n));
        vec3 out_ = normalize(vec3(ray.x * 1.33, max(0.08, ray.y), ray.z * 1.33));
        vec3 above = skyAt(out_) * 0.85 + uSunHue * pow(max(0.0, dot(out_, uSunDir)), 90.0) * 5.0 * sun;
        vec3 below = vec3(0.02, 0.2, 0.25) * (round_ + sunIn) * 1.6;
        float web = min(ripple(at * 0.11 - run * 0.1).a, ripple(at.yx * 0.16 + run * 0.08).a);
        col = mix(below, above, window) + (sunIn + round_ * 0.3) * web * vec3(0.5, 0.9, 0.85) * 0.7;
        col = mix(col, (round_ + sunIn) * 0.8, foam * k * 0.7);
        a = 0.8;
      } else {
        // Nobody measured the bed far from the course. The sea is deep there.
        vec2 spot = (vPlace.xz - uOpenBox.xy) * uOpenBox.zw;
        vec2 known = step(abs(spot - 0.5), vec2(0.495));
        float bed = mix(-20.0, texture2D(uOpen, spot).b, known.x * known.y);
        float depth = kind < 0.5 ? max(0.0, vPlace.y - bed) : 0.7;
        // How much of the bed is left after the way that light goes down here.
        float path = depth / max(0.25, dot(view, n)) * 0.8;
        vec3 left = exp(-path * vec3(0.62, 0.17, 0.15) * (kind < 0.5 ? 1.0 : 1.5));
        vec3 body = mix(uShoal, uBasin, smoothstep(0.4, 6.0, depth));
        body *= (round_ * 1.1 + sunIn * 1.25) * (0.9 + 0.2 * tex(at * 0.011 - run * 0.03));
        // Light that comes through the crest of a ripple toward the eye.
        body += uShoal * uSunHue * sun * pow(max(0.0, dot(-view, uSunDir)), 3.0) * max(0.0, w.x * 0.5 + 0.35) * 0.5;
        float nv = max(0.02, dot(view, n));
        float f = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
        // Far off, slopes too small to see still scatter what is mirrored.
        f = mix(f, f * 0.72, smoothstep(30.0, 160.0, eye));
        float rough = 0.05 + 0.13 * (1.0 - fine);
        vec3 ray = reflect(-view, n);
        ray.y = abs(ray.y) + 0.01;
        vec3 sky = envAt(ray, rough);
        if (eye < 140.0) {
          vec4 seen = seenAt(vPlace, normalize(ray), fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))));
          sky = mix(sky, seen.rgb, seen.a * (1.0 - smoothstep(100.0, 140.0, eye)));
        }
        // White only where water meets something: banks, rocks, weirs and wakes.
        float bank = kind < 0.5 ? 1.0 - smoothstep(0.2, 1.9, depth) : 0.3;
        float lace = ripple(at * 0.21 - run * 0.09 + w * 0.02).a * 0.65 + ripple(at.yx * 0.47 + run * 0.07).a * 0.5;
        float roll = 0.5 + 0.5 * sin(depth * 5.2 + uTime * 1.3 + r * 7.0);
        float wash = kind < 0.5 ? (1.0 - smoothstep(0.1, 1.5, depth)) * (0.45 + 0.55 * roll) : 0.0;
        float thick = max(foam * k * 1.25, max(wash, bank * 0.35));
        float white = smoothstep(1.0 - thick, 1.35 - thick, lace * 0.75 + r * 0.55) * smoothstep(0.02, 0.2, thick);
        white = clamp(white + smoothstep(0.75, 1.1, foam * k * r * 1.6), 0.0, 1.0);
        vec3 glitter = glintAt(vec3(0.02), 0.085 + 0.14 * (1.0 - fine), n, view) * sun;
        glitter += lampGleam(vPlace, ray) * (0.3 + f);
        vec3 lamp = lampAt(vPlace, vec3(0.0, 1.0, 0.0));
        float clear = (1.0 - f) * (1.0 - white) * dot(left, vec3(0.3, 0.4, 0.3));
        a = clamp(1.0 - clear, 0.0, 1.0);
        vec3 froth = vec3(0.92, 0.96, 0.98) * (round_ * 1.1 + sunIn * 1.05 + lamp);
        col = body * (1.0 - left) * (1.0 - f) + sky * f;
        col = mix(col, froth, white) + glitter * (1.0 - white * 0.9) + lamp * uShoal * 0.5;
        // Blending takes the whole share of the water again.
        col /= max(a, 0.05);
      }
    }
#endif
  } else if (kind > 8.5) {
    // A breaking wave: thick green glass that the sun shines through.
    if (!gl_FrontFacing) discard;
    bool hollow = kind < 9.5;
    vec3 view = normalize(cameraPosition - vPlace);
    float eye = distance(cameraPosition, vPlace);
    vec3 px = dFdx(vPlace), py = dFdy(vPlace);
    vec3 n = normalize(cross(px, py));
    if (dot(n, view) < 0.0) n = -n;
    if (hollow) {
      // It is drawn with flat panes, ${BARREL_PANES} round. This makes them one round wall.
      float vx = dFdx(v), vy = dFdy(v);
      vec3 round_ = normalize(cross(n, px * vy - py * vx));
      if (vx * dot(px, round_) + vy * dot(py, round_) < 0.0) round_ = -round_;
      float pane = 6.28318 / ${BARREL_PANES}.0;
      n = normalize(n - round_ * (fract(v / pane) - 0.5) * pane);
    }
#ifdef FINE
    n = normalize(vNormal);
    if (dot(n, view) < 0.0) n = -n;
#endif
    float arc = hollow ? v * 9.0 : v;
    // 0 on its floor, 1 under its crest.
    float high = hollow ? 0.5 - 0.5 * cos(v) : clamp(vPlace.y / 20.0, 0.0, 1.0);
    // Water climbs the wall, and is carried off behind you.
    vec2 q = vec2(u * 0.92 + arc * 0.4, arc * 0.92 - u * 0.4);
    float run = uTime * (hollow ? 1.0 : 0.35);
    float s1 = tex(vec2(q.x * 0.009 + run * 0.16, q.y * 0.075));
    float s2 = tex(vec2(q.x * 0.021 + run * 0.27, q.y * 0.19 + 0.3));
    float s3 = tex(vec2(q.x * 0.05 + run * 0.4, q.y * 0.52 + 0.7));
    float body = s1 * 0.5 + s2 * 0.32 + s3 * 0.18;
    float fine = 1.0 / (1.0 + eye * 0.02);
    float line = smoothstep(0.52, 0.6, body + (s3 - 0.5) * 0.3 * fine);
    vec2 bump = vec2(s2 - 0.5, s3 - 0.5) * vec2(0.5, 0.34) * fine;
    vec3 side = normalize(vec3(-n.z, 0.001, n.x));
    vec3 m = normalize(n + side * bump.x + cross(n, side) * bump.y);
#ifdef FINE
    // Long cords that run with the water, and a chop across them.
    vec4 r1 = ripple(vec2(q.x * 0.05 + run * 0.5, q.y * 0.16)), r2 = ripple(vec2(q.y * 0.43, q.x * 0.14 + run * 1.3));
    vec2 w = (r1.rg - 0.5) * vec2(0.5, 1.1) + (r2.gr - 0.5) * vec2(0.4, 0.8) * fine;
    m = normalize(n + (side * w.x + cross(n, side) * w.y) * 0.55);
#endif
    // The sun shines through where the wall is thin, and most where it is behind.
    vec3 out_ = hollow ? -n : n;
    float through = pow(clamp(dot(out_, uSunDir) * 0.6 + 0.5, 0.0, 1.0), 2.4);
    float thin = 0.25 + 0.75 * high * high;
    vec3 deep = vec3(0.004, 0.105, 0.150);
    vec3 mid = vec3(0.012, 0.36, 0.40);
    vec3 glass = vec3(0.16, 0.80, 0.62);
    vec3 sun = uSunHue / max(0.6, max(uSunHue.r, max(uSunHue.g, uSunHue.b)));
    float day = 1.0 - uNight * 0.86;
    col = mix(deep, mid, 0.15 + 0.85 * high + (body - 0.5) * 0.5);
    col = mix(col, glass * mix(vec3(1.0), sun, 0.8), clamp(through * thin * 1.25 + (body - 0.5) * 0.35, 0.0, 1.0));
    col *= day * (0.75 + 0.5 * body);
    float f = 0.03 + 0.8 * pow(1.0 - max(0.0, dot(view, m)), 4.0);
    vec3 ray = reflect(-view, m);
    col = mix(col, skyAt(ray) * (hollow ? 0.75 : 1.0), f);
    // Bright ropes of light and thin foam, all running one way.
    col += mix(vec3(0.30, 0.95, 0.82), sun, 0.35) * line * (0.10 + 0.34 * through * thin) * day;
    float lace = smoothstep(0.62 - k * 0.5, 0.74 - k * 0.42, body + (s3 - 0.5) * 0.24 + k * 0.16);
    vec3 white = (uSky * 0.35 + sun * 0.62) * mix(1.0, 0.24, uNight);
    float froth = lace * min(1.0, k * 1.5);
    col = mix(col, white, froth);
    // Glints of the sun, or of the moon.
    vec3 h = normalize(view + uSunDir);
    col += uSunHue * pow(max(0.0, dot(m, h)), 140.0) * 0.8;
    // At night small lights wake where the water breaks.
    float wake = uNight * uNight;
    float spark = smoothstep(0.60, 0.72, tex(q * vec2(0.11, 0.23) + run * vec2(0.21, 0.02)) * 0.5 + body * 0.5);
    col += wake * (vec3(0.01, 0.20, 0.52) * (0.35 + 0.9 * line + high * 0.3) + vec3(0.10, 0.85, 1.0) * (spark * 1.1 + froth * 0.5));
#ifdef FINE
    // The same once more in the light of the place.
    vec3 round_ = ambientAt(m), sunIn = uSunHue * mix(0.45, 1.0, sunAt(vPlace, uSunDir)) * cloudAt(vPlace.xz);
    vec3 falls = round_ * 1.15 + sunIn * 0.55;
    float clear = through * thin;
    vec3 inner = mix(deep, mid, clamp(0.12 + 0.75 * high + (body - 0.5) * 0.9 + w.y * 0.25, 0.0, 1.0)) * falls;
    // Light that comes through is greener and warmer the thinner the wall is,
    // and each cord on it is a lens that gathers it into a bright line.
    float net = min(r1.a, ripple(vec2(q.x * 0.034 + run * 0.33, q.y * 0.11 + 0.4)).a);
    inner += glass * sunIn * (clear * (0.85 + 1.5 * net + 0.8 * (body - 0.5)) + 0.05 * net);
    inner += vec3(0.5, 1.0, 0.75) * sunIn * pow(clear, 3.0) * 0.7;
    float g = 0.02 + 0.98 * pow(1.0 - max(0.02, dot(view, m)), 5.0);
    inner = mix(inner, envAt(reflect(-view, m), 0.06), g * (hollow ? 0.8 : 1.0));
    // Foam stands proud of the water: lit from one side, and torn into holes.
    float holes = r2.a * 0.6 + r1.a * 0.4;
    float crust = smoothstep(0.62 - k * 0.62, 0.86 - k * 0.55, body * 0.75 + holes * 0.55 + k * 0.1) * min(1.0, k * 1.8);
    vec3 fn = normalize(n + (side * (r2.r - 0.5) + cross(n, side) * (r2.g - 0.5)) * 1.6 + vec3(0.0, 0.25, 0.0));
    vec3 snow = vec3(0.93, 0.97, 0.98) * (ambientAt(fn) * (0.7 + 0.5 * holes) + sunIn * (max(0.0, dot(fn, uSunDir)) * 0.9 + 0.35 * clear));
    inner = mix(inner, snow, crust);
    inner += glintAt(vec3(0.02), 0.1 + 0.1 * (1.0 - fine), m, view) * mix(0.3, 1.0, sunAt(vPlace, uSunDir)) * (1.0 - crust);
    inner += lampAt(vPlace, m) * (0.08 + 0.5 * crust) + lampGleam(vPlace, reflect(-view, m)) * g;
    // At night the small lights sit where the water is torn: along its bright
    // lines, in its foam, and as single grains between them.
    float woke = smoothstep(0.38, 0.8, tex(q * vec2(0.11, 0.23) + run * vec2(0.21, 0.02)) * 0.5 + body * 0.5);
    float seed = smoothstep(0.66, 0.84, tex(q * vec2(0.7, 1.9) + run * vec2(1.3, 0.1))) * fine;
    float plankton = woke * (0.05 + 1.5 * net * net + 0.9 * seed) + crust * (0.35 + 0.5 * woke);
    col = inner + uNight * uNight * (vec3(0.01, 0.17, 0.46) * (0.14 + 0.8 * net + high * 0.25) + vec3(0.08, 0.8, 1.0) * plankton);
    froth = max(froth, crust);
    f = g;
#endif
    // Glass is clear where it is thin, and hides what is behind it at a slant.
    a = clamp(mix(0.90, 0.74, thin * through) + f * 0.3 + froth, 0.0, 1.0);
    if (!hollow) a = max(a, 0.86);
  } else if (kind < 2.5) {
    // Three speeds of falling water, darker where it breaks up.
    float d = -uTime * 0.62;
    float s1 = tex(vec2(v * 0.045, u * 0.006 + d * 0.35));
    float s2 = tex(vec2(v * 0.13, u * 0.011 + d * 0.62));
    float s3 = tex(vec2(v * 0.31, u * 0.021 + d));
    float body = s1 * 0.45 + s2 * 0.35 + s3 * 0.2;
#ifdef FINE
    // Fine threads break up the edges of the sheets.
    body += (tex(vec2(v * 0.71, u * 0.034 + d * 1.5)) - 0.5) * 0.3 + (tex(vec2(v * 1.7, u * 0.06 + d * 2.1)) - 0.5) * 0.14;
#endif
    col = mix(vec3(0.33, 0.68, 0.80), vec3(0.97, 1.0, 1.0), smoothstep(0.34, 0.6, body));
#ifndef FINE
    col *= 0.9 + 0.1 * uSunTint;
#endif
    a = smoothstep(0.0, 0.3, k - (0.62 - body) * 0.8) * 0.96;
  } else if (kind < 3.5) {
    float s = tex(vec2(v * 0.11, u * 0.012 - uTime * 0.21));
    float t = tex(vec2(v * 0.23 + 0.4, u * 0.02 - uTime * 0.34));
    float line = smoothstep(0.58, 0.72, s * 0.6 + t * 0.4);
    col = mix(vec3(0.35, 0.95, 1.0), vec3(1.0), line);
    a = (0.07 + line * 0.55) * k * smoothstep(3.0, 16.0, distance(cameraPosition, vPlace));
  } else if (kind < 4.5) {
    float s = tex(vec2(v * 0.09 + u * 0.006, u * 0.012 - uTime * 0.16));
    float line = smoothstep(0.6, 0.74, s);
    col = mix(vec3(0.82, 0.97, 1.0), vec3(1.0, 0.95, 0.7), line * 0.5);
    a = (0.04 + line * 0.5) * k * smoothstep(5.0, 26.0, distance(cameraPosition, vPlace));
  } else if (kind < 5.5) {
    float s = 0.6 + 0.4 * sin(uTime * 0.7 + v);
    col = vec3(0.75, 1.0, 0.95);
    a = k * 0.2 * s * uUnder;
  } else if (kind > 7.5) {
    // Soft heaps that drift. Each layer has more holes than the one below it.
    vec2 q = vPlace.xz;
    float big = tex(q * 0.0036 + uTime * vec2(0.0024, 0.001));
    float mid = tex(q * 0.0105 - uTime * vec2(0.001, 0.0032));
    float body = big * 0.62 + mid * 0.3 + tex(q * 0.034 + uTime * 0.005) * 0.08 - (1.0 - k) * 0.42;
    // Grain hides the steps between the few greys of the noise.
    body += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) - 0.5) * 0.035;
    float low = 0.24 + v * 0.22;
    a = smoothstep(low, low + 0.34, body) * smoothstep(0.0, 0.2, k) * 0.9;
    // Karts that fly through it still see where they go.
    a *= smoothstep(5.0, 34.0, distance(cameraPosition, vPlace)) * (1.0 - uUnder);
    float crown = smoothstep(low, low + 0.36, body);
    col = mix(mix(vec3(0.78, 0.85, 0.93), uSky, 0.35), vec3(1.0), 0.35 + 0.65 * crown);
#ifndef FINE
    col *= mix(vec3(1.0), uSunTint, 0.55);
#endif
  } else if (kind > 6.5) {
    // Ropes of water with clear gaps, so the road beyond stays in view. A rope
    // hangs from top to bottom; only the light in it runs down.
    float sway = sin(u * 0.09 - uTime * 1.6 + v) * 0.05;
    float rope = tex(vec2((v + sway) * 0.37, uTime * 0.017 + u * 0.0011));
    float thread = tex(vec2((v + sway) * 1.31, uTime * 0.03 - u * 0.0017));
    float run = tex(vec2(v * 0.62, u * 0.013 - uTime * 0.78));
    float thick = smoothstep(0.42, 0.7, rope * 0.62 + thread * 0.38 + (run - 0.5) * 0.16);
    col = mix(vec3(0.55, 0.84, 0.94), vec3(1.0), smoothstep(0.35, 0.65, run) * 0.7 + thick * 0.3);
    a = (0.1 + thick * (0.42 + 0.34 * run)) * (0.45 + 0.55 * k);
  } else {
    vec3 hue = clamp(abs(fract(v * 0.82 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
    col = mix(vec3(1.0), hue, 0.75);
    a = sin(v * 3.1416) * 0.42 * k * (1.0 - uRain * 0.8);
  }
  if (kind > 0.5 && kind < 1.5) a *= left_ * left_ * (3.0 - 2.0 * left_);
  if (a < 0.012) discard;
#ifdef FINE
  if (kind > 1.5 && kind < 2.5 || kind > 6.5 && kind < 8.5) {
    // White water takes the light of the place. Some of it comes through.
    vec3 n = kind > 7.5 ? vec3(0.0, 1.0, 0.0) : normalize(vNormal);
    if (dot(n, cameraPosition - vPlace) < 0.0) n = -n;
    float sun = sunAt(vPlace, uSunDir) * cloudAt(vPlace.xz);
    col *= ambientAt(n) * 1.15 + uSunHue * sun * (0.45 + 0.6 * max(0.0, dot(n, uSunDir)));
    col += lampAt(vPlace, n) * 0.6;
  } else if (kind > 1.5 && kind < 8.5) {
    if (!(kind > 5.5 && kind < 6.5)) col *= 1.0 - 0.72 * uNight;
    col += lampAt(vPlace, vec3(0.0, 1.0, 0.0)) * 0.2;
  }
  gl_FragColor = vec4(airOver(col, vPlace), a);
  #include <colorspace_fragment>
#else
  if (kind > 0.5 && kind < 8.5 && !(kind > 5.5 && kind < 6.5)) col *= 1.0 - 0.72 * uNight;
  if (kind < 8.5) col += lampAt(vPlace, vec3(0.0, 1.0, 0.0)) * 0.2;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
  #include <fog_fragment>
#endif
}`

/** Collects moving water for one draw call. */
export class Sheet {
  pos: number[] = []
  flow: number[] = []
  idx: number[] = []
  marks: number[] = [0]

  vert(
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    kind: number,
    k = 0,
  ) {
    this.pos.push(x, y, z)
    this.flow.push(u, v, kind, k)
    return this.pos.length / 3 - 1
  }

  /** Rows of vertices, joined into quads. */
  grid(rows: number[][]) {
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i + 1 < rows[j].length; i++) {
        const a = rows[j][i]
        const b = rows[j][i + 1]
        const c = rows[j + 1][i]
        const d = rows[j + 1][i + 1]
        this.idx.push(a, b, d, a, d, c)
      }
  }

  /** Ends one piece that is shown or hidden as a whole. */
  cut() {
    if (this.idx.length > this.marks[this.marks.length - 1])
      this.marks.push(this.idx.length)
  }

  /** Level water between two corners, in pieces: a harbour, pond or canal. */
  flat(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    y: number,
    kind: number = FLOW.river,
    foam = 0,
    step = 24,
  ) {
    const nx = Math.max(1, Math.round((x1 - x0) / step))
    const nz = Math.max(1, Math.round((z1 - z0) / step))
    const size = 4
    for (let j = 0; j < nz; j += size)
      for (let i = 0; i < nx; i += size) {
        const rows: number[][] = []
        for (let b = j; b <= Math.min(nz, j + size); b++) {
          const row: number[] = []
          for (let a = i; a <= Math.min(nx, i + size); a++) {
            const x = x0 + ((x1 - x0) * a) / nx
            const z = z0 + ((z1 - z0) * b) / nz
            row.push(this.vert(x, y, z, x, z, kind, foam))
          }
          rows.push(row.reverse())
        }
        this.grid(rows)
        this.cut()
      }
  }

  /** Falling water along a line, from `top` to `low`, bulging `out` metres. */
  drop(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    top: number,
    low: number,
    out = 0.8,
    thick = 1,
    kind: number = FLOW.fall,
  ) {
    const wide = Math.hypot(x1 - x0, z1 - z0) || 1
    const ox = (-(z1 - z0) / wide) * out
    const oz = ((x1 - x0) / wide) * out
    const n = Math.max(2, Math.round(wide / 4))
    const rows = [0, 0.12, 0.4, 1].map((u) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const a = i / n
        const bulge = Math.sqrt(u)
        const edge = Math.min(
          1,
          (a * wide + 0.6) / 2,
          ((1 - a) * wide + 0.6) / 2,
        )
        return this.vert(
          x0 + (x1 - x0) * a + ox * bulge,
          top + (low - top) * u,
          z0 + (z1 - z0) * a + oz * bulge,
          (top - low) * u * 6,
          a * wide,
          kind,
          (0.4 + edge * 0.7) * thick,
        )
      }),
    )
    this.grid(rows)
    this.cut()
  }
}

const spot = (p: GpSample, lat: number) => ({
  x: p.x - p.nx * lat,
  z: p.z - p.nz * lat,
})

export function buildWater(stage: Stage, theme: Theme) {
  const { track } = stage
  const own = theme.water
  const sheet = new Sheet()
  const sample = (s: number) => stage.sample(s)

  // Tubes of fast water, and shafts of light, lie below the surface.
  for (const c of track.currents) {
    const rows: number[][] = []
    for (let s = c.s0; s <= c.s1; s += 4) {
      const p = at(track, s, c.lateral)
      const fade = Math.min(1, (s - c.s0) / 8, (c.s1 - s) / 8)
      const row: number[] = []
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const r = c.radius * 0.92
        row.push(
          sheet.vert(
            p.x + Math.cos(p.yaw) * Math.cos(a) * r,
            c.y + Math.sin(a) * r,
            p.z + Math.sin(p.yaw) * Math.cos(a) * r,
            s,
            i,
            FLOW.current,
            fade,
          ),
        )
      }
      rows.push(row)
    }
    sheet.grid(rows)
  }
  for (const w of track.water)
    for (let i = 0, s = w.s0 + 14; s <= w.s1 - 43; s += 15, i++) {
      const p = sample(s)
      if (p.y > -2.5) continue
      const low = p.y < -5 ? -8 : p.y
      const wide = Math.min(22, reach(p, 1) + reach(p, -1))
      const o = spot(p, (hash(i * 3.3) - 0.5) * wide)
      const size = 1.2 + hash(i) * 2
      const lean = 3 + hash(i * 7) * 2
      const ray = (x: number, y: number, z: number, u: number, k: number) =>
        sheet.vert(x, y, z, u, i, FLOW.shaft, k)
      sheet.grid([
        [ray(o.x - size, 0, o.z, 0, 1), ray(o.x + size, 0, o.z + 0.6, 0, 1)],
        [
          ray(o.x - size * 2 + lean, low, o.z + lean, 8, 0),
          ray(o.x + size * 2 + lean, low, o.z + lean, 8, 0),
        ],
      ])
    }
  own?.behind?.(sheet, stage)
  sheet.cut()
  // Water fills its bed from wall to wall. It hides what lies behind it, seen
  // from above or from below, so it comes after those parts.
  for (const w of track.water) {
    const river: number[][] = []
    for (let s = w.s0 - 6; s <= w.s1 + 8; s += 4) {
      const p = sample(s)
      const l = -reach(p, -1) - (own?.wide?.(s, -1) ?? 1.6)
      const r = reach(p, 1) + (own?.wide?.(s, 1) ?? 1.6)
      const row: number[] = []
      for (let i = 0; i <= 6; i++) {
        const u = [0, 0.09, 0.28, 0.5, 0.72, 0.91, 1][i]
        const lat = l + (r - l) * u
        const o = spot(p, lat)
        const weir = own?.calm ? 0 : Math.max(0, 1 - (s - w.s0 + 6) / 14)
        const shore = !own?.calm && (i === 0 || i === 6) ? 0.55 : 0
        const beach = Math.max(0, (s - w.s1 + 14) / 24)
        const foam = Math.max(own?.foam?.(s, lat - l) ?? 0, weir, shore, beach)
        row.push(sheet.vert(o.x, 0, o.z, s, lat, FLOW.river, foam))
      }
      river.push(row)
    }
    for (let j = 0; j + 1 < river.length; j += 8) {
      sheet.grid(river.slice(j, j + 9))
      sheet.cut()
    }
  }

  for (const d of track.updrafts) {
    const p = at(track, d.s, d.lateral)
    const wet = !!poolAt(track, d.s)
    const base = wet ? 0 : p.y
    const roof = ceilingAt(track, d.s)
    const tall = wet ? 25.6 : clamp(roof - base + 3, 6, 25.6)
    const rows: number[][] = []
    for (let j = 0; j <= 4; j++) {
      const y = base + 0.4 + (j * tall) / 4
      const row: number[] = []
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * Math.PI * 2
        const r = d.radius * (0.55 + j * 0.1)
        row.push(
          sheet.vert(
            p.x + Math.cos(a) * r,
            y,
            p.z + Math.sin(a) * r,
            y,
            i * 1.1,
            FLOW.draft,
            j === 0 || j === 4 ? 0 : 1,
          ),
        )
      }
      rows.push(row)
    }
    sheet.grid(rows)
    sheet.cut()
  }
  own?.front?.(sheet, stage)
  sheet.cut()

  // Water that always falls across the road.
  for (const h of track.hazards) {
    if (h.kind !== 'curtain' || h.periodTicks > 1) continue
    const p = sample(h.s)
    const l = -reach(p, -1)
    const r = reach(p, 1)
    const rows = [6.1, 4, 2, 0].map((y) =>
      Array.from({ length: 6 }, (_, i) => {
        const o = spot(p, l + ((r - l) * i) / 5)
        return sheet.vert(o.x, p.y + y, o.z, (6 - y) * 7, i * 3.4, FLOW.veil, 1)
      }),
    )
    sheet.grid(rows)
    sheet.cut()
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(sheet.pos, 3))
  geo.setAttribute('flow', new T.Float32BufferAttribute(sheet.flow, 4))
  geo.setIndex(sheet.idx)
  const mat = new T.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    // Draw both faces in one call; the shader tells them apart.
    forceSinglePass: true,
    fog: true,
    defines: { ...litDefines(), CHURNS },
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ...lit,
      uUnder: { value: 0 },
      uSunTint: { value: new T.Color('#ffffff') },
      uTime: clock.uTime,
      uRain: clock.uRain,
      uSky: clock.uSky,
      uNoise: clock.uNoise,
      uShoal: { value: new T.Color(theme.water?.shoal ?? '#3fb8a8') },
      uChurn: {
        value: Array.from({ length: CHURNS }, (_, i) => {
          const c = theme.water?.churn?.(stage)[i]
          return new T.Vector4(c?.x, c?.z, c?.r ?? 1, c?.power ?? 0)
        }),
      },
      uBasin: { value: new T.Color(theme.water?.basin ?? '#07587f') },
    },
  })
  geo.computeVertexNormals()
  const pieces = new Pieces(geo, mat, sheet.marks)
  pieces.mesh.renderOrder = 1
  return {
    pieces,
    mesh: pieces.mesh,
    view(cam: T.PerspectiveCamera, fogFar: number, under: number) {
      mat.uniforms.uUnder.value = under
      pieces.view(cam, fogFar)
    },
    tint(sun: T.Color) {
      mat.uniforms.uSunTint.value.copy(sun)
    },
  }
}
