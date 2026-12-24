import * as T from 'three'
import { lit, look } from './light'
import { layerOf } from './skins'
import { clock } from './world'

export type LapSky = {
  zenith: string
  horizon: string
  fog: string
  near: number
  far: number
  sun: string
  hemiSky: string
  hemiGround: string
  /** Where the sun hangs: degrees clockwise from north, then up. */
  at: [number, number]
  cloud: string
  cover: number
  rain: number
  /** Streets still wet when no rain falls: 0 is dry, 1 mirrors the lamps. */
  wet?: number
  sunPower: number
  hemiPower: number
  /** 0 by day, 1 on a dark night: lamps, windows, stars and glowing paint. */
  night?: number
  /** How much of the lamps shows by day, for courses under a roof: 0 to 1. */
  lamps?: number
  /** Frost on everything that faces up: 0 is none, 1 is a hard white frost. */
  frost?: number
  /** Brightness of the finished picture. 1 if left out. */
  exposure?: number
  /** Glare around lamps, fire and sun: 0 is none, 1 is usual. */
  bloom?: number
  /** Strength of colours: 1 leaves them as they are. */
  saturation?: number
  /** Tints of bright and of dark parts: white and black change nothing. */
  gain?: string
  lift?: string
  /** Snow that falls, 0 to 1. */
  snow?: number
  /** Beams that dust and mist show in the air: 0 is none, 1 is usual. */
  dust?: number
}

/**
 * Air of its own for a stretch of the lap: a hall, a tunnel, a fog bank. What
 * it leaves out stays as the lap has it. The sun keeps its place, and so do
 * the clouds.
 */
export type Place = {
  s0: number
  s1: number
  /** Metres over which it comes and goes. 0 is at once, 12 if left out. */
  ease?: number
  air: Partial<LapSky> | ((lap: number) => Partial<LapSky>)
  /** 0..1 for a lens at this station and height, in place of `ease`. */
  share?(s: number, y: number): number
  /** A world of its own, such as an orbit. `uPlace` tells the sky of it. */
  apart?: string
  /** No water shows from there, as from above the clouds. */
  dry?: boolean
}

/** What a sky has where it does not say. */
const USUAL = {
  wet: 0,
  night: 0,
  lamps: 0,
  frost: 0,
  exposure: 1,
  bloom: 1,
  saturation: 1.08,
  gain: '#ffffff',
  lift: '#000000',
  dust: 1,
  snow: 0,
}

const HUES = [
  'zenith',
  'horizon',
  'fog',
  'sun',
  'hemiSky',
  'hemiGround',
  'cloud',
] as const
const SIZES = ['near', 'far', 'cover', 'rain', 'sunPower', 'hemiPower'] as const
const EXTRAS = [
  'wet',
  'night',
  'lamps',
  'frost',
  'exposure',
  'bloom',
  'saturation',
  'dust',
  'snow',
] as const
const GRADES = ['gain', 'lift'] as const

/** The view under water, unless the theme has its own. */
export const WATER_FOG = { color: '#1c8fa6', near: 3, far: 62 }

/** Sky settings part-way between two laps, so that weather rolls in. */
export class SkyMix {
  readonly zenith = new T.Color()
  readonly horizon = new T.Color()
  readonly fog = new T.Color()
  readonly sun = new T.Color()
  readonly hemiSky = new T.Color()
  readonly hemiGround = new T.Color()
  readonly cloud = new T.Color()
  readonly dir = new T.Vector3()
  near = 0
  far = 0
  cover = 0
  rain = 0
  wet = 0
  sunPower = 0
  hemiPower = 0
  night = 0
  lamps = 0
  frost = 0
  exposure = 1
  bloom = 1
  saturation = 1
  dust = 1
  snow = 0
  readonly gain = new T.Color(1, 1, 1)
  readonly lift = new T.Color(0, 0, 0)
  private lap = -1
  private from = 0
  private u = 1
  private a = new T.Color()

  constructor(readonly laps: readonly LapSky[]) {}

  /** The lap that the sky comes from, and how far it has gone from there. */
  get last() {
    return this.from + 1
  }
  get part() {
    return this.u * this.u * (3 - 2 * this.u)
  }

  /** Returns true while the sky is still changing. */
  step(lap: number, dt: number, instant: boolean) {
    const to = Math.max(0, Math.min(this.laps.length - 1, lap - 1))
    if (to !== this.lap) {
      this.from = this.lap < 0 || instant ? to : this.lap
      this.lap = to
      this.u = this.from === to ? 1 : 0
    } else if (this.u >= 1) return false
    this.u = instant ? 1 : Math.min(1, this.u + dt / 5)
    const p = this.laps[this.from]
    const q = this.laps[to]
    const u = this.u * this.u * (3 - 2 * this.u)
    for (const k of HUES) this[k].set(p[k]).lerp(this.a.set(q[k]), u)
    for (const k of SIZES) this[k] = p[k] + (q[k] - p[k]) * u
    for (const k of EXTRAS) {
      const a = p[k] ?? USUAL[k]
      this[k] = a + ((q[k] ?? USUAL[k]) - a) * u
    }
    // Grades are read as they look on the screen.
    for (const k of GRADES)
      this[k]
        .set(p[k] ?? USUAL[k])
        .convertLinearToSRGB()
        .lerp(this.a.set(q[k] ?? USUAL[k]).convertLinearToSRGB(), u)
    const az = ((p.at[0] + (q.at[0] - p.at[0]) * u) * Math.PI) / 180
    const up = ((p.at[1] + (q.at[1] - p.at[1]) * u) * Math.PI) / 180
    this.dir.set(
      Math.sin(az) * Math.cos(up),
      Math.sin(up),
      -Math.cos(az) * Math.cos(up),
    )
    return true
  }

  /** Takes over another sky as it is now. */
  like(o: SkyMix) {
    for (const k of [...HUES, ...GRADES]) this[k].copy(o[k])
    for (const k of [...SIZES, ...EXTRAS]) this[k] = o[k]
    this.dir.copy(o.dir)
    return this
  }

  /** Moves toward the air of a place, `u` of the way. */
  toward(air: Partial<LapSky>, u: number) {
    for (const k of HUES)
      if (air[k] !== undefined) this[k].lerp(this.a.set(air[k]), u)
    for (const k of [...SIZES, ...EXTRAS]) {
      const to = air[k]
      if (to !== undefined) this[k] += (to - this[k]) * u
    }
    for (const k of GRADES)
      if (air[k] !== undefined)
        this[k].lerp(this.a.set(air[k]).convertLinearToSRGB(), u)
  }
}

/** How far inside a place this station is: 0 is outside, 1 is well within. */
export function within(p: Place, s: number, y: number, lap: number) {
  if (p.share) return Math.min(1, Math.max(0, p.share(s, y)))
  const { ease = 12 } = p
  const round = (v: number) => ((v % lap) + lap) % lap
  const long = round(p.s1 - p.s0) || lap
  const from = round(s - p.s0 + ease)
  if (from > long + 2 * ease) return 0
  if (ease <= 0) return from <= long ? 1 : 0
  const u = Math.min(
    1,
    from / (2 * ease),
    (long + 2 * ease - from) / (2 * ease),
  )
  return u * u * (3 - 2 * u)
}

const VERTEX = `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(position * 200.0 + cameraPosition, 1.0);
  gl_Position = p.xyww;
}`

const fragment = (horizon: string) => `
uniform vec3 uZenith, uHorizon, uFog, uSun, uCloud, uDir;
uniform float uTime, uCover, uNight, uFrost, uDisc, uPlace;
uniform vec3 uEye;
uniform sampler2D uNoise;
varying vec3 vDir;
#ifdef FINE
#define NORTHERN
uniform highp sampler2DArray uSkin;
/** How thick the heaps of cloud are here. Below 0 there is none. */
float heapAt(vec2 q) {
  float a = texture(uSkin, vec3(q + vec2(uTime * 0.00045, 0.0), CLOUD)).r;
  vec4 b = texture(uSkin, vec3(q * 3.1 + 0.37 + vec2(uTime * 0.0011, uTime * 0.0002), CLOUD));
  float c = texture(uSkin, vec3(q * 9.0 - vec2(uTime * 0.002, 0.0), CLOUD)).b;
  return (a - 0.5) * 1.75 + (b.g - 0.45) * 0.62 + (c - 0.5) * 0.12 + uCover - 0.42;
}
#endif
float peak(float a, float n, float seed) {
  float u = a * n;
  float i = floor(u);
  float f = u - i;
  float h0 = fract(sin(mod(i, n) * 91.7 + seed) * 4375.5);
  float h1 = fract(sin(mod(i + 1.0, n) * 91.7 + seed) * 4375.5);
  return mix(h0, h1, f);
}
/**
 * Ridges side by side, n of them round the sky: how high this place lies
 * between valley and ridge, and on which side of it, from -1 to 1.
 */
vec2 ridgeAt(float x, float n, float seed) {
  float i = floor(x), f = x - i;
  float die = fract(sin(mod(i, n) * 57.3 + seed) * 4375.5);
  float top = 0.28 + 0.44 * die, soft = 0.07 + fwidth(x);
  return vec2(f < top ? f / top : (1.0 - f) / (1.0 - top),
    1.0 - 2.0 * smoothstep(top - soft, top + soft, f) + smoothstep(1.0 - soft, 1.0, f) - (1.0 - smoothstep(0.0, soft, f)));
}
/**
 * A firework, in light to be added. \`p\` is measured from where it bursts, in
 * the units of \`d.y\`, and \`t\` runs from 0 to 1: a rocket climbs, stars fly out
 * with tails, slow down and sink, and at the end they glitter. \`seed\` is a
 * whole number that makes each one different.
 */
vec3 fireworkAt(vec2 p, float t, float seed) {
  float size = 0.11 + 0.09 * fract(seed * 0.37);
  if (abs(p.x) > size * 1.35 || p.y > size * 1.35) return vec3(0.0);
  vec3 hue = 0.55 + 0.45 * cos(6.28318 * (fract(seed * 0.381) + vec3(0.0, 0.33, 0.67)));
  if (t < 0.16) {
    // The rocket sways on its way up and leaves a thread of sparks.
    float up = 1.0 - t / 0.16, head = -0.3 * up * up;
    float x = p.x - 0.006 * sin(p.y * 40.0 + seed);
    float low = head - p.y;
    float thread = exp(-x * x * 4e5) * step(0.0, low) * exp(-low * 26.0);
    return vec3(1.0, 0.72, 0.4) * (thread * 1.2 + exp(-(x * x + low * low) * 1.6e5) * 3.0);
  }
  t = (t - 0.16) / 0.84;
  bool willow = fract(seed * 0.29) > 0.62;
  if (willow) hue = vec3(1.0, 0.68, 0.28);
  float out_ = 1.0 - exp(-4.4 * t), before = 1.0 - exp(-4.4 * max(0.0, t - (willow ? 0.42 : 0.24)));
  float sink = (willow ? 0.17 : 0.1) * t * t, sank = (willow ? 0.17 : 0.1) * pow(max(0.0, t - 0.2), 2.0);
  float wide = 0.0011 + 0.0011 * (1.0 - t);
  vec3 sum = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    // A ball of stars, seen from the side: rings of them, one in the other.
    float f = float(k), many = 38.0 - f * 7.0, share = 1.0 - f * 0.235;
    vec2 q = p + vec2(0.0, sink);
    float turn = atan(q.y, q.x) / 6.28318 * many + f * 0.37 + seed;
    float cell = floor(turn);
    vec2 die = fract(sin(vec2(mod(cell, many) + f * 57.0 + seed * 3.1) * vec2(12.9898, 78.233)) * 43758.5453);
    float a = (cell + 0.3 + 0.4 * die.x - f * 0.37 - seed) / many * 6.28318;
    vec2 way = vec2(cos(a), sin(a));
    float far = size * share * (0.56 + 0.56 * sqrt(fract(die.x * 7.0 + die.y)));
    vec2 head = way * far * out_, tail = way * far * before + vec2(0.0, sink - sank);
    vec2 line = head - tail;
    float on = clamp(dot(q - tail, line) / max(dot(line, line), 1e-7), 0.0, 1.0);
    vec2 off = q - tail - line * on;
    // Stars go out one after the other, and flicker before they do.
    float dies = 0.55 + 0.45 * die.y;
    float flicker = mix(1.0, step(0.35, fract(die.x * 17.0 + uTime * (7.0 + 5.0 * die.y))), smoothstep(0.3, 0.6, t));
    float burns = (1.0 - smoothstep(dies * 0.7, dies, t)) * flicker;
    // A tail is a string of sparks, thinner the older they are.
    float thin = wide * (0.4 + 0.6 * on);
    float beads = 0.45 + 0.75 * smoothstep(0.2, 0.8, 0.5 + 0.5 * sin(on * (30.0 + 26.0 * die.x) + die.y * 40.0 + uTime * 9.0));
    float streak = exp(-dot(off, off) / (thin * thin)) * on * on * on * mix(1.0, beads, smoothstep(0.02, 0.16, t));
    vec2 to = q - head;
    float star = exp(-dot(to, to) / (wide * wide * 1.3));
    sum += burns * (hue * streak * 2.1 + mix(hue, vec3(1.0), 0.35) * star * mix(1.2, 2.6, smoothstep(0.05, 0.4, t)));
  }
  // What is left glitters down.
  vec2 g = (p + vec2(0.0, sink * 1.25)) * 210.0, c = floor(g);
  vec2 luck = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3))) + seed) * 43758.5453);
  float speck = step(0.9, luck.x) * exp(-dot(g - c - 0.5, g - c - 0.5) * 14.0)
    * step(0.55, fract(luck.y * 9.0 + uTime * 5.0));
  sum += (hue * 0.5 + 0.5) * speck * 2.0 * smoothstep(0.3, 0.5, t) * (1.0 - smoothstep(0.6, 1.0, t))
    * (1.0 - smoothstep(size * 0.5, size * 1.0, length(p + vec2(0.0, sink))));
  // The bang lights up its own smoke.
  float r2 = dot(p, p);
  sum += (hue * 0.6 + 0.4) * (exp(-r2 * 900.0) * 1.8 * exp(-t * 22.0) + exp(-r2 / (size * size) * 2.2) * 0.16 * exp(-t * 5.0));
  return sum;
}
/**
 * A far mountain or hill in the light of the sun, for horizon code. crest
 * is how high its outline is here, lean on which side of the summit this
 * is, from -1 to 1. Snow lies above snow, trees grow below wood: heights
 * like that of d. rough is 1 for bare rock and 0.3 for rolling hills.
 * Mix it with uFog afterwards, more the farther away it is.
 */
vec3 cragAt(vec3 d, float az, float crest, float lean, vec3 rock, float snow, float wood, float rough) {
  // Ridges wander down and fan out, and spurs branch off to both sides.
  vec2 p = vec2(az * 7.0, d.y * 2.4);
  float bend = texture2D(uNoise, p * vec2(0.428571, 0.5) + 0.1).g - 0.5;
  float blot = texture2D(uNoise, p * vec2(1.285714, 1.1) + 0.6).g;
  vec2 big = ridgeAt(az * 56.0 - lean * (crest - d.y) * 5.0 + bend * 0.9, 56.0, 3.0);
  vec2 spur = ridgeAt(az * 168.0 + big.y * d.y * 30.0 + bend * 1.2 + blot * 0.3, 168.0, 9.0);
  float h = big.x * 0.6 + spur.x * 0.4;
  vec3 n = vec3(-(big.y * 0.75 + spur.y * 0.5) * rough + lean * 0.45, 0.55, 0.6);
  // Snow lies in broad fields: more the higher up, less where it is steep.
  float high = clamp((d.y - snow) / max(crest - snow, 0.02), 0.0, 1.0);
  float field = high * 0.9 + (blot - 0.5) * 1.5 + spur.x * 0.3 - 0.12 * spur.y;
#ifdef FINE
  vec4 stone = texture(uSkin, vec3(p * vec2(5.0, 3.4), CRAG));
  field += (stone.b - 0.6) * 0.8;
  n.xy -= (stone.rg - 0.5) * 0.8 * rough;
  rock *= 0.55 + 0.6 * stone.b;
#endif
  n = normalize(n);
  float way = (az - 0.5) * 6.2831853;
  vec3 sun = vec3(dot(uDir.xz, vec2(cos(way), sin(way))), uDir.y, dot(uDir.xz, vec2(-sin(way), cos(way))));
  float nl = max(0.0, dot(n, sun));
  float cap = smoothstep(-0.012, 0.018, d.y - snow + (h - 0.45) * 0.05) * smoothstep(0.12, 0.3, field);
  float trees = smoothstep(0.012, -0.02, d.y - wood + (h - 0.45) * 0.05);
  float tuft = texture2D(uNoise, vec2(az * 60.0, d.y * 34.0)).g;
  vec3 c = mix(rock * (0.5 + 0.6 * h), vec3(0.035, 0.075, 0.035) * (0.5 + 1.3 * tuft), trees * 0.9);
  c = mix(c, vec3(0.9, 0.94, 1.0), cap);
  vec3 round_ = mix(uZenith, uHorizon, 0.45) * (0.42 + 0.3 * n.y);
  return c * (uSun * nl * mix(1.35, 0.5, uNight) + round_ * mix(1.0, 0.8, uNight));
}
void main() {
  vec3 d = normalize(vDir);
  float az = atan(d.x, -d.z) / 6.2831853 + 0.5;
  float az0 = az;
  float up = max(0.0, d.y);
#ifdef FINE
  // Under a high sun the blue comes far down. A low one lights a wide band.
  float clear = smoothstep(0.2, 0.6, uDir.y) * (1.0 - uNight);
  vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, mix(0.75, 0.55, clear), up), mix(0.72, 0.6, clear)));
#else
  vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.75, up), 0.72));
#endif
  float s = max(0.0, dot(d, uDir));
  col += uSun * (pow(s, 7.0) * 0.22 + pow(s, 60.0) * 0.4);
  if (uNight > 0.0 && d.y > 0.0) {
    // Stars that twinkle a little.
    vec3 g = d * 90.0;
    vec3 cell = floor(g);
    float seed = fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5);
    vec3 spot = 0.3 + 0.4 * fract(seed * vec3(17.0, 131.0, 977.0));
    float glint = smoothstep(0.16, 0.0, length(g - cell - spot)) * step(0.93, seed);
    col += vec3(0.85, 0.92, 1.0) * glint * uNight * smoothstep(0.02, 0.25, d.y)
      * (1.2 + 0.6 * sin(uTime * 2.0 + seed * 900.0)) * (0.4 + 40.0 * (seed - 0.93));
  }
  // The sun glares. The moon is a cool, larger disc with grey seas.
  float disc = mix(smoothstep(0.9982, 0.9990, s), smoothstep(0.9968, 0.9974, s), uNight);
  vec3 moon = vec3(1.5, 1.6, 1.8) * (0.72 + 0.5 * texture2D(uNoise, d.xz * 2.3).g);
#ifdef FINE
  // A low sun sets the haze below it alight.
  col += uSun * pow(s, 4.0) * exp(-up * 7.0) * 0.3 * (1.0 - 0.7 * uNight) * (1.0 - uPlace);
  col += uSun * pow(s, 700.0) * 1.6 * uDisc * (1.0 - uNight);
  col = mix(col, mix(uSun * vec3(15.0, 13.5, 11.0), moon, uNight), disc * uDisc);
#else
  col = mix(col, mix(vec3(5.0, 4.6, 3.6), moon, uNight), disc);
#endif
#ifdef FINE
  if (d.y > 0.004) {
    vec2 q = d.xz / (d.y + 0.17) * 0.15;
    // Thin streaks of ice, high up.
    float ice = texture(uSkin, vec3(q * vec2(0.62, 1.5) + uTime * 0.0004, CLOUD)).a;
    col = mix(col, uCloud * (1.0 + 0.25 * s), smoothstep(0.5, 0.78, ice) * 0.4 * smoothstep(0.05, 0.4, d.y) * (1.0 - 0.6 * uNight) * (1.0 - uPlace));
    float thick = heapAt(q) - uPlace * 2.0;
    float body = smoothstep(0.0, 0.2, thick) * smoothstep(0.004, 0.09, d.y);
    if (body > 0.0) {
      // Light comes from the sun and from above, through what is in between.
      vec2 to = uDir.xz / (max(uDir.y, 0.05) + 0.17) * 0.15 - q;
      vec2 l = normalize(normalize(to + 1e-4) * 0.75 - normalize(q + 1e-4) * 0.6);
      float over = max(0.0, heapAt(q + l * 0.012)) + max(0.0, heapAt(q + l * 0.032)) * 0.9 + max(0.0, heapAt(q + l * 0.075)) * 0.5;
      float through = exp(-over * 3.4);
      float fair = 1.0 - 0.75 * uNight;
      vec3 dim = mix(uCloud * 0.62, mix(uZenith, uHorizon, 0.55), 0.42);
      vec3 bright = uCloud * (1.0 + 0.3 * fair) + uSun * 0.12 * fair;
      vec3 puff = mix(dim, bright, through);
      // Edges light up in front of the sun.
      puff += uSun * pow(s, 9.0) * through * (1.0 - smoothstep(0.05, 0.4, thick)) * 1.4 * (1.0 - 0.5 * uNight);
      // Far heaps stand in the haze.
      puff = mix(uHorizon, puff, smoothstep(0.0, 0.2, d.y) * 0.85 + 0.15);
      col = mix(col, puff, body * 0.97);
    }
  }
#ifdef NORTHERN
  if (uFrost * uNight > 0.1 && d.y > 0.05) {
    // Northern lights: folds that wander, with rays that run up them.
    vec2 q = d.xz / (d.y + 0.25);
    float fold = texture2D(uNoise, q * vec2(0.034, 0.05) + vec2(uTime * 0.0012, 0.2)).g
      + 0.35 * texture2D(uNoise, q * 0.11 - uTime * 0.0016).g;
    float ray = 0.55 + 0.9 * texture2D(uNoise, vec2(az0 * 26.0 + fold * 2.0, uTime * 0.006)).g;
    float band = pow(max(0.0, 1.0 - abs(fold - 0.68) * 7.0), 2.2);
    vec3 hue = mix(vec3(0.1, 1.0, 0.45), vec3(0.55, 0.25, 1.0), smoothstep(0.25, 0.75, d.y + 0.2 * fold));
    col += hue * band * ray * 0.62 * smoothstep(0.05, 0.25, d.y) * smoothstep(1.0, 0.6, d.y) * uFrost;
  }
#endif
#else
  // Puffy, two-tone clouds.
  if (d.y > 0.015) {
    vec2 q = d.xz / (d.y + 0.22) * 0.075 + vec2(uTime * 0.0011, 0.0);
    float a = texture2D(uNoise, q).g * 0.62 + texture2D(uNoise, q * 2.7 + 0.3).g * 0.38;
    float body = smoothstep(1.0 - uCover, 1.06 - uCover, a) * smoothstep(0.015, 0.13, d.y);
    float lit = smoothstep(1.02 - uCover, 1.2 - uCover, a);
    vec3 shadeTone = mix(uCloud * 0.8, uHorizon, 0.35);
    col = mix(col, mix(shadeTone, uCloud, lit), body * 0.9);
  }
#endif
  ${horizon}
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`

/** One dome with everything beyond the fog painted by its shader. */
export function buildSky(mix: SkyMix, horizon = '') {
  const mat = new T.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: fragment(horizon),
    side: T.BackSide,
    depthWrite: false,
    defines: look.fine
      ? {
          FINE: '',
          CLOUD: layerOf('cloud').toFixed(1),
          CRAG: layerOf('rock').toFixed(1),
        }
      : {},
    uniforms: {
      uSkin: lit.uSkin,
      uFrost: lit.uFrost,
      uDisc: { value: 1 },
      uPlace: { value: 0 },
      uEye: { value: new T.Vector3() },
      uZenith: { value: mix.zenith },
      uHorizon: { value: mix.horizon },
      uFog: { value: mix.fog },
      uSun: { value: mix.sun },
      uCloud: { value: mix.cloud },
      uDir: { value: mix.dir },
      uCover: { value: 0.5 },
      uTime: clock.uTime,
      uNight: clock.uNight,
      uNoise: clock.uNoise,
    },
  })
  const mesh = new T.Mesh(new T.SphereGeometry(1, 24, 16), mat)
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  // After the scenery, so that hidden sky costs nothing.
  mesh.renderOrder = 9
  return {
    mesh,
    /** Leaves out the sun itself, which shaders put on shiny things. */
    disc(on: boolean) {
      mat.uniforms.uDisc.value = on ? 1 : 0
    },
    /** How much of a world apart this lens sees, and where it is. */
    eye(at: T.Vector3, place: number) {
      mat.uniforms.uPlace.value = place
      mat.uniforms.uEye.value.copy(at)
    },
    refresh() {
      mat.uniforms.uCover.value = mix.cover
    },
  }
}
