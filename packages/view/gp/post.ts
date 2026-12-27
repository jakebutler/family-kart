import { compiled } from './compile'
import * as T from 'three'
import { lit, look } from './light'
import { layerOf } from './skins'

/** How one pane is finished. */
export type Finishing = {
  exposure: number
  /** 0 is none, 1 is a warm glow around bright things. */
  bloom: number
  saturation: number
  contrast: number
  /** Added to shadows, and multiplied into highlights. */
  lift: T.Color
  gain: T.Color
  vignette: number
  /** Under water the picture sways. */
  wobble: number
  /** Hot air: place on the pane, its radius there, and how much it bends. */
  heat: T.Vector4[]
  /** Metres from the lens to each. What stands before it stays as it is. */
  hot: number[]
  time: number
  /** 0..1: the edges of the picture streak past, for boosts. */
  rush: number
  /** Metres to what is sharp, and how soft the rest gets. 0 is all sharp. */
  focus: number
  soft: number
  /** Light that the air catches: 0 is none, 1 is usual. */
  air: number
  /** The eye gets used to the light at once, for pictures and cuts. */
  cut: boolean
}

export const blankFinishing = (): Finishing => ({
  exposure: 1,
  bloom: 1,
  saturation: 1,
  contrast: 0,
  lift: new T.Color(0, 0, 0),
  gain: new T.Color(1, 1, 1),
  vignette: 0,
  wobble: 0,
  heat: [],
  hot: [],
  time: 0,
  rush: 0,
  focus: 0,
  soft: 0,
  air: 1,
  cut: false,
})

/** What a pane gets of all this. */
export type Work = {
  /** Steps of bloom. */
  bloom: number
  /** Contact shade, light in the air, and wet ground that mirrors. */
  shade: boolean
  air: boolean
  mirror: boolean
}

const VERTEX = `
varying vec2 vAt;
void main() {
  vAt = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

const DECODE = `
vec3 decode(vec3 c) {
  c = max(c, 0.0);
  return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThan(c, vec3(0.04045))));
}`

/** Places in the view of the lens. `uLens` is x and y for z 1, then its middle. */
const VIEW = `
uniform highp sampler2D uDepth;
uniform vec4 uLens;
vec3 viewAt(vec2 at, float z) {
  return vec3((at * 2.0 - 1.0 + uLens.zw) * uLens.xy * z, -z);
}
/** Noise that a small blur can remove: every 4 by 4 dots hold all of it. */
float dots(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}`

/** Metres ahead of the lens, at half size. */
const DEPTH = `
varying vec2 vAt;
uniform highp sampler2D uFrom;
uniform vec2 uRange;
void main() {
  float d = texelFetch(uFrom, ivec2(gl_FragCoord.xy) * 2, 0).r;
  gl_FragColor = vec4(uRange.x * uRange.y / (uRange.y - d * (uRange.y - uRange.x)), 0.0, 0.0, 1.0);
}`

/**
 * Shade where things meet. From each spot it looks along a few lines for how
 * high the horizon stands, and works out how much light gets in between.
 */
const SHADE = `
varying vec2 vAt;
uniform vec2 uStep;
uniform float uFar;
${VIEW}
float zAt(vec2 at) { return textureLod(uDepth, at, 0.0).r; }
void main() {
  float z = zAt(vAt);
  if (z > 160.0) { gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; }
  vec3 p = viewAt(vAt, z);
  // The face here, from whichever neighbours lie on it.
  float l = zAt(vAt - vec2(uStep.x, 0.0)), r = zAt(vAt + vec2(uStep.x, 0.0));
  float d = zAt(vAt - vec2(0.0, uStep.y)), u = zAt(vAt + vec2(0.0, uStep.y));
  vec3 dx = abs(l - z) < abs(r - z) ? p - viewAt(vAt - vec2(uStep.x, 0.0), l) : viewAt(vAt + vec2(uStep.x, 0.0), r) - p;
  vec3 dy = abs(d - z) < abs(u - z) ? p - viewAt(vAt - vec2(0.0, uStep.y), d) : viewAt(vAt + vec2(0.0, uStep.y), u) - p;
  vec3 n = normalize(cross(dx, dy));
  vec3 v = normalize(-p);
  // Off the surface, or far floors shade themselves.
  p += n * z * 0.0012;
  float reach = mix(1.3, 4.5, smoothstep(6.0, 60.0, z));
  vec2 wide = reach / (uLens.xy * 2.0 * z);
  wide *= min(1.0, 0.16 / max(wide.x, wide.y));
  if (max(wide.x / uStep.x, wide.y / uStep.y) < 1.5) { gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; }
  float noise = dots(gl_FragCoord.xy);
  float jump = fract(noise * 7.13 + 0.37);
  float open = 0.0;
  for (int k = 0; k < LINES; k++) {
    float a = (float(k) + noise) * 3.14159265 / float(LINES);
    vec2 w = vec2(cos(a), sin(a));
    vec3 along = vec3(w, 0.0);
    vec3 ortho = along - dot(along, v) * v;
    vec3 axis = normalize(cross(along, v));
    vec3 flat_ = n - axis * dot(n, axis);
    float long_ = length(flat_) + 1e-4;
    float cosn = clamp(dot(flat_, v) / long_, -1.0, 1.0);
    float bend = sign(dot(ortho, flat_)) * acos(cosn);
    float sum = 0.0;
    for (int s = 0; s < 2; s++) {
      float way = s == 0 ? -1.0 : 1.0;
      float top = cos(bend + way * 1.5708);
      float least = top;
      for (int i = 0; i < STEPS; i++) {
        float t = (float(i) + jump) / float(STEPS);
        vec2 at = vAt + way * w * wide * (t * t + 0.004);
        vec3 to = viewAt(at, zAt(at)) - p;
        float len = length(to);
        float c = dot(to, v) / max(len, 1e-4);
        // What stands far in front is a thing of its own.
        top = max(top, mix(c, least, smoothstep(0.45, 1.0, len / reach)));
      }
      float h = bend + clamp(way * acos(clamp(top, -1.0, 1.0)) - bend, -1.5708, 1.5708);
      sum += (cosn + 2.0 * h * sin(bend) - cos(2.0 * h - bend)) * 0.25;
    }
    open += long_ * sum;
  }
  open = clamp(open / float(LINES), 0.0, 1.0);
  gl_FragColor = vec4(mix(open, 1.0, smoothstep(90.0, 160.0, z)), z, 0.0, 1.0);
}`

/** Evens out the shade along one line, but never across an edge. */
const EVEN = `
varying vec2 vAt;
uniform sampler2D uFrom;
uniform vec2 uStep;
void main() {
  vec2 here = textureLod(uFrom, vAt, 0.0).rg;
  vec2 a = textureLod(uFrom, vAt + uStep, 0.0).rg, b = textureLod(uFrom, vAt - uStep, 0.0).rg;
  // The slope of this surface, so that floors seen flat still blend.
  float slope = abs(a.g - here.g) < abs(b.g - here.g) ? a.g - here.g : here.g - b.g;
  float sum = here.r * 1.2, all = 1.2;
  for (int i = -3; i <= 3; i++) {
    if (i == 0) continue;
    vec2 s = i == 1 ? a : i == -1 ? b : textureLod(uFrom, vAt + uStep * float(i), 0.0).rg;
    float w = exp(-abs(s.g - here.g - slope * float(i)) * 40.0 / (0.4 + here.g * 0.35)) * (1.0 - abs(float(i)) * 0.14);
    sum += s.r * w;
    all += w;
  }
  gl_FragColor = vec4(sum / all, here.g, 0.0, 1.0);
}`

/**
 * Light that dust, mist and water catch on its way to the lens: beams through
 * windows and crowns, and a glow round lamps at night.
 */
const AIR = `
varying vec2 vAt;
uniform mat4 uBack;
uniform vec3 uSunDir, uSunHue;
uniform vec4 uAir;
uniform float uTime, uMid, uCast, uNight, uLamps, uOpenOn, uUnder;
uniform highp sampler2DShadow uSunMap, uMidMap;
uniform mat4 uSunMat, uMidMat;
uniform sampler2D uOpen, uNoise;
uniform highp sampler2DArray uSkin;
uniform vec4 uOpenBox;
#ifdef LAMPS
uniform sampler2D uLampHue, uLampAim;
uniform vec4 uLampBox;
#endif
${VIEW}
float inside(vec3 q) {
  return step(0.002, min(min(q.x, q.y), q.z)) * step(max(max(q.x, q.y), q.z), 0.998);
}
void main() {
  float z = textureLod(uDepth, vAt, 0.0).r;
  vec3 ray = mat3(uBack) * viewAt(vAt, 1.0);
  vec3 from = uBack[3].xyz;
  float stretch = length(ray);
  float far = min(z, uAir.y / stretch);
  vec3 dir = ray / stretch;
  float s = dot(dir, uSunDir);
  // Air throws light forward, so beams glow most toward the sun.
  float phase = 0.16 + 0.5 * pow(max(0.0, s), 4.0) + 1.7 * pow(max(0.0, s), 24.0);
  if (uUnder > 0.5) phase = 0.35 + 0.8 * pow(max(0.0, s), 3.0);
  float noise = dots(gl_FragCoord.xy + floor(fract(uTime * 7.0) * 8.0) * 5.588);
  vec3 sum = vec3(0.0), lamps = vec3(0.0);
  float last = 0.0;
  for (int i = 0; i < MARCH; i++) {
    float u = (float(i) + noise) / float(MARCH);
    float t = far * u * (0.35 + 0.65 * u);
    float dt = (t - last) * stretch;
    last = t;
    vec3 p = from + ray * t;
    vec3 q = (uSunMat * vec4(p, 1.0)).xyz;
    float open = 1.0, known = inside(q);
    if (uMid > 0.0) {
      vec3 m = (uMidMat * vec4(p, 1.0)).xyz;
      if (inside(m) > 0.5) {
        open = texture(uMidMap, m);
        known = 1.0;
      } else if (inside(q) > 0.5) open = texture(uSunMap, q);
    } else if (inside(q) > 0.5) open = texture(uSunMap, q);
    float thick = exp(-max(0.0, p.y - from.y + 2.0) * uAir.z);
    if (uUnder > 0.5) {
      // Beams come from where waves gather the light.
      vec2 top = p.xz - uSunDir.xz / max(uSunDir.y, 0.35) * p.y;
      float net = texture(uSkin, vec3(top * 0.031 + uTime * vec2(0.011, 0.007), RIPPLE)).a
        + texture(uSkin, vec3(top.yx * 0.047 - uTime * vec2(0.013, 0.009), RIPPLE)).a;
      open *= 0.12 + 2.6 * smoothstep(0.35, 1.5, net) * smoothstep(-26.0, 0.0, p.y);
      thick = p.y < 0.0 ? 1.0 : 0.0;
    } else if (uOpenOn > 0.5) {
      // There is more dust in the air under a roof. Beyond the maps nobody
      // knows where the sun comes in, and there it must not glow.
      float roof = texture2D(uOpen, (p.xz - uOpenBox.xy) * uOpenBox.zw).g - p.y;
      thick *= 1.0 + (5.0 * known * uCast - 0.8 * (1.0 - known * uCast)) * smoothstep(1.0, 3.5, roof);
      // Right before the lens it would be a brown veil over everything.
      thick *= 0.12 + 0.88 * smoothstep(2.0, 16.0, t * stretch);
    }
    open = mix(1.0, open, uCast);
    sum += uSunHue * open * phase * thick * uAir.x * dt * exp(-t * 0.018);
#ifdef LAMPS
    if (uLamps > 0.05) {
      vec2 k = (p.xz - uLampBox.xy) * uLampBox.zw;
      vec3 hue = texture2D(uLampHue, k).rgb;
      if (hue.r + hue.g + hue.b > 0.01) {
        vec4 aim = texture2D(uLampAim, k);
        float gone = (aim.z - p.y) / max(aim.w, 1.0);
        // What is near stays clear: the glow hangs round lamps farther off.
        lamps += hue * max(0.0, 1.0 - gone * gone) * uLamps * uAir.w * dt * exp(-t * 0.03) * (0.25 + 0.75 * smoothstep(8.0, 40.0, t * stretch));
      }
    }
#endif
  }
  // A room full of lamps has a glow, but its far wall keeps its colours.
  float halo = max(lamps.r, max(lamps.g, lamps.b));
  sum += lamps * 0.6 * halo / (halo + 0.2) / (1.0 + 14.0 * halo);
  gl_FragColor = vec4(sum / (1.0 + 0.4 * max(sum.r, max(sum.g, sum.b))), 1.0);
}`

/** Sixteen dots at once: exactly what it takes to be rid of the noise. */
const CALM = `
varying vec2 vAt;
uniform sampler2D uFrom;
uniform vec2 uStep;
void main() {
  vec3 c = vec3(0.0);
  for (int y = 0; y < 4; y++)
    for (int x = 0; x < 4; x++)
      c += texture2D(uFrom, vAt + uStep * (vec2(float(x), float(y)) - 1.5)).rgb;
  gl_FragColor = vec4(c / 16.0, 1.0);
}`

/** What wet ground and polished floors mirror of the picture itself. */
const MIRROR = `
varying vec2 vAt;
uniform sampler2D uFrom;
uniform vec2 uStep;
uniform float uRipple;
${VIEW}
${DECODE}
vec2 seen(vec3 p) {
  return (p.xy / (uLens.xy * -p.z) - uLens.zw) * 0.5 + 0.5;
}
void main() {
  float shine = textureLod(uFrom, vAt, 0.0).a - 1.0;
  gl_FragColor = vec4(0.0);
  if (shine < 0.02) return;
  float z = textureLod(uDepth, vAt, 0.0).r;
  if (z > 120.0) return;
  vec3 p = viewAt(vAt, z);
  float l = textureLod(uDepth, vAt - vec2(uStep.x * 2.0, 0.0), 0.0).r, r = textureLod(uDepth, vAt + vec2(uStep.x * 2.0, 0.0), 0.0).r;
  float d = textureLod(uDepth, vAt - vec2(0.0, uStep.y * 2.0), 0.0).r, u = textureLod(uDepth, vAt + vec2(0.0, uStep.y * 2.0), 0.0).r;
  vec3 dx = abs(l - z) < abs(r - z) ? p - viewAt(vAt - vec2(uStep.x * 2.0, 0.0), l) : viewAt(vAt + vec2(uStep.x * 2.0, 0.0), r) - p;
  vec3 dy = abs(d - z) < abs(u - z) ? p - viewAt(vAt - vec2(0.0, uStep.y * 2.0), d) : viewAt(vAt + vec2(0.0, uStep.y * 2.0), u) - p;
  vec3 n = normalize(cross(dx, dy));
  vec3 ray = reflect(normalize(p), n);
  float noise = dots(gl_FragCoord.xy);
  p += n * (0.02 + z * 0.002);
  float t = 0.12 * (1.0 + noise) + z * 0.006, last = 0.0;
  float hit = -1.0;
  for (int i = 0; i < 26; i++) {
    vec3 q = p + ray * t;
    if (q.z > -0.3) break;
    vec2 at = seen(q);
    if (any(lessThan(at, vec2(0.0))) || any(greaterThan(at, vec2(1.0)))) break;
    float behind = -q.z - textureLod(uDepth, at, 0.0).r;
    if (behind > 0.0 && behind < 0.25 + (t - last) * 1.6) { hit = t; break; }
    last = t;
    t *= 1.26 + 0.05 * noise;
  }
  if (hit < 0.0) return;
  float a = last, b = hit;
  for (int i = 0; i < 5; i++) {
    float m = (a + b) * 0.5;
    vec3 q = p + ray * m;
    if (-q.z > textureLod(uDepth, seen(q), 0.0).r) b = m;
    else a = m;
  }
  vec2 at = seen(p + ray * b);
  vec2 rim = smoothstep(vec2(0.0), vec2(0.12), 0.5 - abs(at - 0.5));
  float sure = rim.x * rim.y * smoothstep(-0.2, 0.25, -ray.z + 0.2);
  gl_FragColor = vec4(min(decode(textureLod(uFrom, at, 0.0).rgb), vec3(6.0)) * sure, sure);
}`

/** How light the picture is, all in all. The eye follows slowly. */
const EYE = `
varying vec2 vAt;
uniform sampler2D uFrom, uOld;
uniform float uPace;
${DECODE}
/** One broken dot must not blind the eye for the rest of the race. */
bool sound(float v) {
  return (floatBitsToUint(v) & 0x7f800000u) != 0x7f800000u;
}
void main() {
  float sum = 0.0, all = 0.0;
  for (int y = 0; y < 7; y++)
    for (int x = 0; x < 9; x++) {
      vec2 at = (vec2(float(x), float(y)) + 0.5) / vec2(9.0, 7.0);
      vec3 c = decode(textureLod(uFrom, at, 0.0).rgb);
      vec2 q = at - vec2(0.5, 0.45);
      // Drivers look at the road, not at a sky that shines through leaves.
      float w = (1.2 - dot(q, q) * 2.0) * mix(1.5, 0.4, smoothstep(0.4, 0.8, at.y));
      float light = dot(c, vec3(0.2126, 0.7152, 0.0722));
      if (!sound(light)) continue;
      sum += log2(clamp(light, 0.01, 4.0)) * w;
      all += w;
    }
  float now = sum / max(all, 0.001);
  float old = texture2D(uOld, vec2(0.5)).r;
  if (!sound(old)) old = now;
  gl_FragColor = vec4(mix(old, now, uPace), 0.0, 0.0, 1.0);
}`

/** Four soft fetches, 13 texels wide. The first step keeps only what glares. */
const DOWN = `
varying vec2 vAt;
uniform sampler2D uFrom;
uniform vec2 uStep;
uniform float uFirst;
${DECODE}
vec3 take(vec2 at) {
  vec3 c = min(texture2D(uFrom, at).rgb, vec3(12.0));
  if (uFirst < 0.5) return c;
  c = decode(c);
  float m = max(c.r, max(c.g, c.b));
  float over = max(0.0, m - 1.15);
  // Even out single hot pixels, which would flicker.
  return c * over / (max(m, 0.001) * (1.0 + m * 0.35));
}
void main() {
  vec3 c = take(vAt + uStep * vec2(-1.0, -1.0)) + take(vAt + uStep * vec2(1.0, -1.0))
    + take(vAt + uStep * vec2(-1.0, 1.0)) + take(vAt + uStep * vec2(1.0, 1.0));
  gl_FragColor = vec4(c * 0.25, 1.0);
}`

/** Wider and wider glows, each fainter than the one inside it. */
const UP = `
varying vec2 vAt;
uniform sampler2D uFrom, uFine;
uniform vec2 uStep;
void main() {
  vec3 c = texture2D(uFrom, vAt).rgb * 4.0;
  for (int i = 0; i < 4; i++) {
    float a = float(i) * 1.5708;
    vec2 d = vec2(cos(a), sin(a));
    c += texture2D(uFrom, vAt + uStep * d * 1.5).rgb * 2.0;
    c += texture2D(uFrom, vAt + uStep * (d + vec2(-d.y, d.x))).rgb;
  }
  gl_FragColor = vec4(c / 16.0 * 0.8 + texture2D(uFine, vAt).rgb, 1.0);
}`

const COPY = `
varying vec2 vAt;
uniform sampler2D uFrom;
void main() { gl_FragColor = vec4(texture2D(uFrom, vAt).rgb, 1.0); }`

const FINISH = `
varying vec2 vAt;
uniform sampler2D uFrom, uGlow, uShade, uBeams, uMirror, uEye;
uniform highp sampler2D uDeep;
uniform vec2 uStep, uRange;
uniform float uNight, uExposure, uBloom, uSaturation, uContrast, uVignette, uWobble, uTime;
uniform float uRush, uFocus, uSoft, uSharp;
uniform vec4 uHeat[4];
uniform float uHot[4];
uniform vec3 uLift, uGain, uOn;
${DECODE}
/**
 * Film: a toe that keeps shade deep, a straight middle, and a shoulder that
 * lets bright light roll off to white.
 */
vec3 film(vec3 x) {
  const float m = 0.18, l = 0.34, c = 1.06, a = 1.05;
  const float l0 = (1.0 - m) * l / a;
  const float s0 = m + l0, s1 = m + a * l0;
  const float c2 = a / (1.0 - s1);
  vec3 w0 = 1.0 - smoothstep(vec3(0.0), vec3(m), x);
  vec3 w2 = step(vec3(s0), x);
  vec3 toe = m * pow(max(x, 0.0) / m, vec3(c));
  vec3 line = m + a * (x - m);
  vec3 top = 1.0 - (1.0 - s1) * exp(-c2 * (x - s0));
  return toe * w0 + line * (1.0 - w0 - w2) + top * w2;
}
float deepAt(vec2 at) {
  float d = textureLod(uDeep, at, 0.0).r;
  return uRange.x * uRange.y / (uRange.y - d * (uRange.y - uRange.x));
}
/** The picture here with its shade and mirrors, in linear light. */
vec3 developed(vec2 at) {
  vec4 here = textureLod(uFrom, at, 0.0);
  vec3 c = here.rgb;
  if (uSharp > 0.0) {
    // Crisp again after scaling, but never past what is there.
    vec3 a = textureLod(uFrom, at + vec2(uStep.x, 0.0), 0.0).rgb, b = textureLod(uFrom, at - vec2(uStep.x, 0.0), 0.0).rgb;
    vec3 e = textureLod(uFrom, at + vec2(0.0, uStep.y), 0.0).rgb, f = textureLod(uFrom, at - vec2(0.0, uStep.y), 0.0).rgb;
    vec3 low = min(c, min(min(a, b), min(e, f))), high = max(c, max(max(a, b), max(e, f)));
    c = clamp(c + (c * 4.0 - a - b - e - f) * uSharp, mix(c, low, 0.6), mix(c, high, 0.6));
  }
  c = decode(c);
  if (uOn.x > 0.5) {
    // Shade is half as fine as the picture: take what lies as deep as this.
    float z = deepAt(at);
    ivec2 size = textureSize(uShade, 0);
    vec2 q = at * vec2(size) - 0.5;
    ivec2 i = ivec2(floor(q));
    vec2 k = q - vec2(i);
    float sum = 0.0, all = 0.0;
    for (int n = 0; n < 4; n++) {
      ivec2 o = ivec2(n & 1, n >> 1);
      vec2 s = texelFetch(uShade, clamp(i + o, ivec2(0), size - 1), 0).rg;
      float w = (o.x == 1 ? k.x : 1.0 - k.x) * (o.y == 1 ? k.y : 1.0 - k.y) + 0.02;
      w /= 0.02 + abs(s.g - z) / z;
      sum += s.r * w;
      all += w;
    }
    float open = sum / all;
    // Light comes off the walls of a corner too, in their own colour.
    vec3 hue = clamp(c * 1.4, 0.0, 0.85);
    vec3 most = max(vec3(open), ((2.04 * hue - 0.33) * open + (0.64 - 4.8 * hue)) * open * open + (2.76 * hue + 0.69) * open);
    c *= 1.0 - min(here.a, 1.0) * (1.0 - most);
  }
  if (uOn.z > 0.5 && here.a > 1.02) {
    vec4 m = texture2D(uMirror, at);
    float f = clamp(here.a - 1.0, 0.0, 1.0);
    c = c * (1.0 - f * m.a) + m.rgb * f;
  }
  return c;
}
void main() {
  vec2 at = vAt;
  // Hot air bends what is behind it, and nothing that stands before it.
  float deep = uHeat[0].w > 0.0 ? deepAt(vAt) : 0.0;
  for (int i = 0; i < 4; i++) {
    if (uHeat[i].w <= 0.0) break;
    if (deep < uHot[i]) continue;
    vec2 to = (vAt - uHeat[i].xy) * vec2(uStep.y / uStep.x, 1.0) / uHeat[i].z;
    float k = max(0.0, 1.0 - dot(to, to)) * uHeat[i].w * smoothstep(uHot[i], uHot[i] + 4.0, deep);
    if (k > 0.0) {
      vec2 q = vAt * vec2(uStep.y / uStep.x, 1.0) / uHeat[i].z * 5.0;
      vec2 bent = at + k * 0.022 * uHeat[i].z * vec2(sin(q.y * 3.1 + uTime * 17.0 + sin(q.x * 2.0 + uTime * 9.0) * 1.6),
        cos(q.x * 2.7 - uTime * 13.0 + sin(q.y * 2.3 - uTime * 11.0) * 1.4));
      if (deepAt(bent) > uHot[i]) at = bent;
    }
  }
  if (uWobble > 0.0)
    at += uWobble * vec2(sin(at.y * 19.0 + uTime * 1.7), cos(at.x * 15.0 + uTime * 1.3))
      * smoothstep(0.0, 0.08, 0.5 - abs(at.x - 0.5)) * smoothstep(0.0, 0.08, 0.5 - abs(at.y - 0.5));
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 c = developed(at);
  if (uRush > 0.0) {
    // Streaks away from where the road vanishes. The kart itself stays sharp.
    vec2 way = at - vec2(0.5, 0.56);
    float far = length(way * vec2(1.0, 0.8));
    float reach = uRush * 0.055 * smoothstep(0.22, 0.7, far)
      * (1.0 - 0.85 * smoothstep(0.2, 0.08, abs(at.x - 0.5)) * step(at.y, 0.56));
    if (reach > 0.001) {
      vec3 sum = c;
      for (int i = 1; i < 7; i++)
        sum += decode(textureLod(uFrom, at - way * reach * (float(i) - noise) / 6.0, 0.0).rgb);
      c = sum / 7.0;
    }
  }
  if (uSoft > 0.0) {
    // A lens that is wide open: what is out of focus melts into discs.
    float z = deepAt(at);
    float blur = clamp(abs(1.0 / uFocus - 1.0 / z) * uFocus * uSoft, 0.0, 1.0) * 0.011;
    if (blur > 0.0008) {
      vec3 sum = c;
      float all = 1.0;
      for (int i = 1; i < 22; i++) {
        float a = float(i) * 2.39996 + noise * 6.28;
        vec2 to = at + vec2(cos(a), sin(a) * uStep.y / uStep.x) * sqrt(float(i) / 22.0) * blur;
        float y = deepAt(to);
        float w = y > z - 1.0 ? 1.0 : clamp(abs(1.0 / uFocus - 1.0 / y) * uFocus * uSoft, 0.0, 1.0);
        vec3 s = min(decode(textureLod(uFrom, to, 0.0).rgb), vec3(8.0));
        // Lights in the distance turn into bright discs.
        w *= 1.0 + dot(s, vec3(0.3));
        sum += s * w;
        all += w;
      }
      c = sum / all;
    }
  }
  if (uOn.y > 0.5) c += texture2D(uBeams, at).rgb;
  c += texture2D(uGlow, at).rgb * uBloom;
  // An eye that comes in from the sun sees more after a moment.
  float light = exp2(texture2D(uEye, vec2(0.5)).r);
  c *= uExposure * clamp(pow(0.24 / max(light, 0.001), 0.5), 0.64, mix(1.75, 1.2, uNight));
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // By night an eye makes out what lies at its feet, also where no lamp stands.
  // What is bright stays as it is, and the distance keeps its blacks.
  float feet = uNight > 0.01 ? uNight * (1.0 - smoothstep(9.0, 46.0, deepAt(at))) : 0.0;
  c *= 1.0 + 1.4 * feet * (1.0 - smoothstep(0.0, 0.2, grey)) * (1.0 - 0.85 * smoothstep(0.03, 0.14, light));
  c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uSaturation), 0.0);
  // Half by the brightest channel, which keeps hues; half by each, which lets
  // fire and lamps burn out to white.
  float top = max(c.r, max(c.g, c.b));
  c = mix(film(c), c * (film(vec3(top)).r / max(top, 0.0001)), 0.5);
  vec2 q = (vAt - 0.5) * vec2(1.0, 0.92);
  c *= 1.0 - uVignette * smoothstep(0.16, 0.62, dot(q, q) * 1.5);
  c = mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThan(c, vec3(0.0031308))));
  float black = 0.035 * uNight * (1.0 - 0.6 * feet);
  c = max(c - black, 0.0) / (1.0 - black);
  c = mix(c, c * c * (3.0 - 2.0 * c), uContrast);
  c = c * uGain + uLift * (1.0 - c);
  // Break up bands in the sky.
  gl_FragColor = vec4(c + (noise - 0.5) / 255.0, 1.0);
}`

/** What the eye of each pane has got used to. */
type Eye = {
  now: T.WebGLRenderTarget
  old: T.WebGLRenderTarget
  fresh: boolean
}

const share = (...names: (keyof typeof lit)[]) =>
  Object.fromEntries(names.map((n) => [n, lit[n]]))

/**
 * Gives each pane its film look. The scene is drawn to a target that can hold
 * more than white. Corners get their shade, wet ground its mirrors and the air
 * its beams; glare is spread, bright light rolls off gently and the colours are
 * graded. All panes share the targets, one after another.
 *
 * The target holds colours in sRGB's curve, past 1 where they glare. Edges then
 * smooth as they do on the screen, and glass, water and haze mix as they would
 * without any of this. Its alpha is the share of light that is ambient, which
 * is all that contact shade may dim. Past 1 the rest is how much it mirrors.
 */
export class Finish {
  private target: T.WebGLRenderTarget
  private down: T.WebGLRenderTarget[]
  private up: T.WebGLRenderTarget[]
  /** What each pane showed last, and how far away it was. */
  private pasts: {
    hue: T.WebGLRenderTarget
    deep: T.WebGLRenderTarget
    mat: T.Matrix4
    ready: boolean
  }[]
  /** The depth of the pane in work. */
  private near = { value: null as T.Texture | null }
  private shades: T.WebGLRenderTarget[]
  private beams: T.WebGLRenderTarget[]
  private glass: T.WebGLRenderTarget
  private eyes: Eye[] = []
  private quad: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  private scene = new T.Scene()
  private cam = new T.Camera()
  private first: T.ShaderMaterial
  private wide: T.ShaderMaterial
  private depth: T.ShaderMaterial
  private shade: T.ShaderMaterial
  private even: T.ShaderMaterial
  private air: T.ShaderMaterial
  private calm: T.ShaderMaterial
  private mirror: T.ShaderMaterial
  private eye: T.ShaderMaterial
  private copy: T.ShaderMaterial
  private last: T.ShaderMaterial
  private lens = new T.Vector4()
  private range = new T.Vector2()

  static supported(gl: T.WebGLRenderer) {
    return (
      gl.extensions.has('EXT_color_buffer_float') ||
      gl.extensions.has('EXT_color_buffer_half_float')
    )
  }

  /**
   * Bloom takes up to `levels` passes down and one fewer up. `rich` looks for
   * shade along more lines.
   */
  constructor(samples: number, levels = 4, rich = true) {
    this.target = new T.WebGLRenderTarget(4, 4, {
      type: T.HalfFloatType,
      colorSpace: T.SRGBColorSpace,
      samples,
    })
    this.target.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType)
    // Three writes a target in linear light unless told it is a screen.
    Object.assign(this.target, { isXRRenderTarget: true })
    const soft = (options: T.RenderTargetOptions = {}) =>
      new T.WebGLRenderTarget(4, 4, {
        type: T.HalfFloatType,
        depthBuffer: false,
        ...options,
      })
    const nearest = {
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    } as const
    this.down = Array.from({ length: levels }, () => soft())
    this.up = Array.from({ length: levels - 1 }, () => soft())
    this.pasts = [0, 1, 2, 3].map(() => ({
      hue: soft(),
      deep: soft({ format: T.RedFormat, type: T.FloatType, ...nearest }),
      mat: new T.Matrix4(),
      ready: false,
    }))
    this.shades = [0, 1].map(() => soft({ format: T.RGFormat, ...nearest }))
    this.beams = [soft(), soft()]
    this.glass = soft()
    const { lens, range } = this
    const make = (
      fragmentShader: string,
      values: Record<string, unknown> = {},
      shared: Record<string, T.IUniform> = {},
      defines: Record<string, unknown> = {},
    ) =>
      new T.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        defines,
        uniforms: {
          ...Object.fromEntries(
            Object.entries({
              uFrom: null,
              uStep: new T.Vector2(),
              ...values,
            }).map(([k, value]) => [k, { value }]),
          ),
          ...shared,
        },
      })
    const view = { uLens: lens }
    const near = { uDepth: this.near }
    this.first = make(DOWN, { uFirst: 0 })
    this.wide = make(UP, { uFine: null })
    this.depth = make(DEPTH, { uRange: range })
    this.shade = make(SHADE, view, near, { LINES: rich ? 3 : 2, STEPS: 4 })
    this.even = make(EVEN)
    this.air = make(
      AIR,
      {
        ...view,
        uBack: new T.Matrix4(),
        uAir: new T.Vector4(),
        uTime: 0,
        uUnder: 0,
      },
      Object.assign(
        near,
        share(
          'uSunDir',
          'uSunHue',
          'uMid',
          'uCast',
          'uNight',
          'uLamps',
          'uOpenOn',
          'uSunMap',
          'uMidMap',
          'uSunMat',
          'uMidMat',
          'uOpen',
          'uOpenBox',
          'uSkin',
          'uLampHue',
          'uLampAim',
          'uLampBox',
        ),
      ),
      {
        MARCH: rich ? 20 : 12,
        RIPPLE: layerOf('ripple').toFixed(1),
        ...(look.lamps ? { LAMPS: '' } : {}),
      },
    )
    this.calm = make(CALM)
    this.mirror = make(MIRROR, view, { uDepth: this.near })
    this.copy = make(COPY)
    this.eye = make(EYE, { uOld: null, uPace: 1 })
    const finish = {
      uGlow: null,
      uShade: null,
      uBeams: null,
      uMirror: null,
      uEye: null,
      uDeep: this.target.depthTexture,
      uRange: range,
      uOn: new T.Vector3(),
      uExposure: 1,
      uBloom: 1,
      uSaturation: 1,
      uContrast: 0,
      uVignette: 0,
      uWobble: 0,
      uHeat: [0, 1, 2, 3].map(() => new T.Vector4()),
      uHot: [0, 0, 0, 0],
      uTime: 0,
      uRush: 0,
      uFocus: 1,
      uSoft: 0,
      uSharp: 0,
      uLift: null,
      uGain: null,
    }
    this.last = make(FINISH, finish, share('uNight'))
    // One triangle over the screen has no seam.
    const geo = new T.BufferGeometry()
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
    )
    geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
    this.quad = new T.Mesh(geo, this.last)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    this.scene.matrixWorldAutoUpdate = false
  }

  private get all() {
    const { first, wide, depth, shade, even, air, calm, mirror } = this
    const { eye, copy, last } = this
    return [first, wide, depth, shade, even, air, calm, mirror, eye, copy, last]
  }

  /** Has the driver build all shaders side by side, and waits for them. */
  async ready(gl: T.WebGLRenderer) {
    const wait = this.all.map((mat) => {
      this.quad.material = mat
      gl.setRenderTarget(mat === this.last ? null : this.down[0])
      return compiled(gl, this.scene, this.cam)
    })
    gl.setRenderTarget(null)
    await Promise.all(wait)
  }

  /** Whatever is drawn next lands on this pane's film, `w` by `h` pixels. */
  begin(gl: T.WebGLRenderer, w: number, h: number, pane = 0) {
    const t = this.target
    const past = this.pasts[pane]
    const half = [Math.max(1, (w / 2) | 0), Math.max(1, (h / 2) | 0)] as const
    if (past.deep.width !== half[0] || past.deep.height !== half[1]) {
      past.deep.setSize(...half)
      past.hue.setSize(...half)
      past.ready = false
    }
    lit.uPast.value = past.hue.texture
    lit.uPastDeep.value = past.deep.texture
    lit.uPastMat.value.copy(past.mat)
    lit.uPastOn.value = past.ready ? 1 : 0
    if (t.width !== w || t.height !== h) {
      const fit = (to: T.WebGLRenderTarget, k: number) =>
        to.setSize(Math.max(1, (w / k) | 0), Math.max(1, (h / k) | 0))
      t.setSize(w, h)
      this.down.forEach((d, i) => {
        fit(d, 4 << i)
        this.up[i]?.setSize(d.width, d.height)
      })
      for (const s of [...this.shades, this.glass]) fit(s, 2)
      for (const b of this.beams) fit(b, 4)
    }
    gl.setRenderTarget(t)
  }

  private pass(
    gl: T.WebGLRenderer,
    mat: T.ShaderMaterial,
    from: T.WebGLRenderTarget | null,
    to: T.WebGLRenderTarget | null,
    x = 1,
    y = x,
  ) {
    const { uFrom, uStep } = mat.uniforms
    if (from) {
      uFrom.value = from.texture
      uStep.value.set(x / from.width, y / from.height)
    }
    this.quad.material = mat
    gl.setRenderTarget(to)
    gl.render(this.scene, this.cam)
  }

  /** How the lens sees, for all steps that look at the depth. */
  private aim(cam: T.PerspectiveCamera) {
    const p = cam.projectionMatrix.elements
    this.lens.set(1 / p[0], 1 / p[5], p[8], p[9])
    this.range.set(cam.near, cam.far)
  }

  private look(gl: T.WebGLRenderer, pane: number, f: Finishing) {
    const spot = () =>
      new T.WebGLRenderTarget(1, 1, {
        type: T.HalfFloatType,
        depthBuffer: false,
      })
    const eye = (this.eyes[pane] ??= { now: spot(), old: spot(), fresh: true })
    ;[eye.now, eye.old] = [eye.old, eye.now]
    const u = this.eye.uniforms
    u.uOld.value = eye.old.texture
    u.uPace.value = eye.fresh || f.cut ? 1 : 0.035
    eye.fresh = false
    this.pass(gl, this.eye, this.target, eye.now)
    return eye.now.texture
  }

  /** Puts the finished pane on the canvas. */
  end(
    gl: T.WebGLRenderer,
    cam: T.PerspectiveCamera,
    left: number,
    bottom: number,
    w: number,
    h: number,
    f: Finishing,
    work: Work,
    pane = 0,
  ) {
    const { up, target, shades } = this
    const past = this.pasts[pane]
    const { deep } = past
    this.near.value = deep.texture
    this.aim(cam)
    const shade = work.shade
    const air = work.air && f.air > 0
    this.depth.uniforms.uFrom.value = target.depthTexture
    this.pass(gl, this.depth, null, deep)
    // Water will mirror this picture in the next one.
    this.pass(gl, this.copy, target, past.hue)
    past.mat.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    past.ready = true
    if (shade) {
      this.shade.uniforms.uStep.value.set(1 / deep.width, 1 / deep.height)
      this.pass(gl, this.shade, null, shades[0])
      this.pass(gl, this.even, shades[0], shades[1], 1, 0)
      this.pass(gl, this.even, shades[1], shades[0], 0, 1)
    }
    if (air) {
      const u = this.air.uniforms
      u.uBack.value.copy(cam.matrixWorld)
      u.uTime.value = f.time
      this.pass(gl, this.air, null, this.beams[0])
      this.pass(gl, this.calm, this.beams[0], this.beams[1])
    }
    if (work.mirror) this.pass(gl, this.mirror, target, this.glass)
    const eye = this.look(gl, pane, f)
    const down = this.down.slice(0, work.bloom)
    down.forEach((d, i) => {
      this.first.uniforms.uFirst.value = i ? 0 : 1
      this.pass(gl, this.first, i ? down[i - 1] : target, d)
    })
    // Each step up adds the finer glare of its own size.
    let from = down[down.length - 1]
    for (let i = down.length - 2; i >= 0; i--) {
      this.wide.uniforms.uFine.value = down[i].texture
      this.pass(gl, this.wide, from, up[i])
      from = up[i]
    }
    const u = this.last.uniforms
    u.uGlow.value = from.texture
    u.uShade.value = shades[0].texture
    u.uBeams.value = this.beams[1].texture
    u.uMirror.value = this.glass.texture
    u.uEye.value = eye
    u.uOn.value.set(+shade, +air, +work.mirror)
    u.uExposure.value = f.exposure
    u.uBloom.value = f.bloom / down.length
    u.uSaturation.value = f.saturation
    u.uContrast.value = f.contrast
    u.uVignette.value = f.vignette
    u.uWobble.value = f.wobble
    u.uHeat.value.forEach((h: T.Vector4, i: number) =>
      f.heat[i] ? h.copy(f.heat[i]) : h.set(0, 0, 1, 0),
    )
    f.heat.forEach((_, i) => (u.uHot.value[i] = f.hot[i] ?? 0))
    u.uTime.value = f.time
    u.uRush.value = f.rush
    u.uFocus.value = Math.max(0.5, f.focus)
    u.uSoft.value = f.focus > 0 ? f.soft : 0
    // The more it has to be stretched, the more it needs.
    u.uSharp.value = 0.1 + 0.5 * Math.max(0, 1 - target.width / w)
    u.uLift.value = f.lift
    u.uGain.value = f.gain
    gl.setRenderTarget(null)
    gl.setScissor(left, bottom, w, h)
    gl.setViewport(left, bottom, w, h)
    this.pass(gl, this.last, target, null)
  }

  /** Sets what the air does. `thin` is how fast it thins out with height. */
  breeze(
    dust: number,
    reach: number,
    thin: number,
    glow: number,
    under = false,
  ) {
    this.air.uniforms.uAir.value.set(dust, reach, thin, glow)
    this.air.uniforms.uUnder.value = under ? 1 : 0
  }

  dispose() {
    lit.uPast.value = lit.uPastDeep.value = null
    lit.uPastOn.value = 0
    const eyes = this.eyes.flatMap((e) => [e.now, e.old])
    this.target.depthTexture?.dispose()
    for (const t of [
      this.target,
      ...this.pasts.flatMap((p) => [p.hue, p.deep]),
      ...this.beams,
      this.glass,
      ...this.shades,
      ...this.down,
      ...this.up,
      ...eyes,
    ])
      t.dispose()
    for (const m of this.all) m.dispose()
    this.quad.geometry.dispose()
  }
}
