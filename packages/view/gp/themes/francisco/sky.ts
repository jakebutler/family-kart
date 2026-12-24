import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { SKIES } from '../../skies'
import type { LapSky } from '../../sky'
import type { Theme } from '../../theme'

/**
 * Morning fog low over the bay, then a sunset right behind the bridge, then
 * lantern night.
 */
const laps: LapSky[] = [
  {
    zenith: '#2c82dc',
    horizon: '#fdebcf',
    fog: '#dbe3e2',
    near: 120,
    far: 440,
    sun: '#ffe0a8',
    hemiSky: '#d4e6ff',
    hemiGround: '#c39c80',
    // Late in the afternoon. It lights the bridge from its left.
    at: [140, 30],
    cloud: '#fff6e6',
    cover: 0.36,
    rain: 0,
    sunPower: 2.9,
    hemiPower: 1.5,
    // The lanterns under the roofs of the tower are lit all day.
    lamps: 0.6,
    saturation: 1.14,
  },
  {
    zenith: '#3c4aa6',
    horizon: '#ffa050',
    fog: '#ee9a78',
    near: 90,
    far: 400,
    sun: '#ffae62',
    hemiSky: '#ffc9c2',
    hemiGround: '#8d5a7a',
    // The leap off the roof heads straight for it.
    at: [212, 10],
    cloud: '#ff8f8f',
    cover: 0.5,
    rain: 0,
    sunPower: 2.9,
    hemiPower: 1.4,
    night: 0.35,
    lamps: 0.65,
    exposure: 1.05,
    bloom: 1.25,
    saturation: 1.16,
  },
  {
    ...SKIES.night,
    zenith: '#050a2c',
    horizon: '#263a86',
    fog: '#17245a',
    near: 80,
    far: 420,
    sun: '#b4ccff',
    hemiSky: '#5f7ad0',
    hemiGround: '#2b3058',
    at: [150, 38],
    cloud: '#3a4a8c',
    cover: 0.3,
    // Clear air after the rain: pink is for the lamps and what they light.
    dust: 0.35,
    lift: '#010208',
    bloom: 1.15,
    // A shower has just passed: every lantern shines twice.
    wet: 0.85,
  },
]

const horizon = `
  float night = uNight;
  // The sea lies from east over south to south-west, the city elsewhere.
  float round = fract(az + 0.28);
  float west = smoothstep(0.02, 0.09, round) * (1.0 - smoothstep(0.42, 0.5, round));
  // Kept for the last lap.
  float show = smoothstep(0.55, 0.9, night);
  if (show > 0.01) {
    // Fireworks over the water, half of them low and ahead of whoever leaps.
    for (int i = 0; i < 6; i++) {
      float n = float(i);
      float clockwork = uTime * 0.42 + n * 0.37;
      float t = fract(clockwork);
      float seed = floor(clockwork) + n * 7.0;
      float ahead = step(2.5, n);
      float a0 = mix(0.16, 0.02, ahead) + mix(0.2, 0.1, ahead) * fract(sin(seed * 12.7) * 437.5);
      float y0 = mix(0.24, 0.16, ahead) + 0.14 * fract(sin(seed * 31.3) * 215.3);
      vec2 p = vec2((az - a0) * 6.2831853, d.y - y0 + t * t * 0.05);
      float r = length(p);
      float size = (0.1 + 0.07 * fract(seed * 0.37)) * (1.0 - exp(-4.5 * t));
      float spoke = 0.5 + 0.5 * cos(atan(p.y, p.x) * (13.0 + 2.0 * mod(seed, 4.0)));
      float trail = smoothstep(size * 0.25, size, r) * (1.0 - smoothstep(size, size * 1.05 + 0.003, r));
      vec3 hue = 0.55 + 0.45 * cos(6.28318 * (fract(seed * 0.381) + vec3(0.0, 0.33, 0.67)));
      col += hue * trail * pow(spoke, 6.0) * (1.0 - t) * 2.2 * show;
      col += hue * exp(-r * 26.0) * (1.0 - smoothstep(0.0, 0.35, t)) * 1.6 * show;
    }
  }
  // Headlands across the water.
  float marin = (0.03 + 0.06 * peak(az, 26.0, 2.0) + 0.015 * peak(az, 80.0, 6.0)) * west;
  if (d.y < marin) {
    vec3 hill = mix(uZenith * 0.7 + vec3(0.04, 0.05, 0.02), uHorizon, 0.45);
    col = mix(uFog, hill, smoothstep(-0.02, 0.07, d.y));
  }
  // Twin hills with a tall red and white mast, and streets of houses below.
  float town = 1.0 - west;
  float peaks = az * 6.2831853;
  float twin = max(0.15 - abs(peaks - 3.35) * 0.35, 0.13 - abs(peaks - 3.72) * 0.35);
  twin = max(twin, 0.035 + 0.05 * peak(az, 19.0, 4.0)) * town;
  float mast = step(abs(peaks - 3.35), 0.004) + step(abs(abs(peaks - 3.35) - 0.012), 0.002) * step(d.y, 0.24);
  if (mast > 0.0 && d.y < 0.27 && d.y > 0.1)
    col = mix(uHorizon, mix(vec3(0.75, 0.25, 0.2), vec3(0.9), step(0.5, fract(d.y * 18.0))), 0.6 - 0.3 * night);
  if (d.y < twin) {
    vec3 hill = mix(uZenith * 0.5 + vec3(0.07, 0.11, 0.05), uHorizon, 0.35);
    vec2 lot = vec2(az * 420.0, d.y * 150.0);
    // Too small to tell apart, windows and roofs become an even tone.
    float near1 = 1.0 - smoothstep(0.12, 0.4, max(fwidth(d.y) * 150.0, fwidth(d.y) * 67.0));
    float roof = fract(sin(dot(floor(lot), vec2(41.3, 289.1))) * 4375.5);
    float slope = step(0.45, roof) * step(0.15, fract(lot.x)) * step(0.3, fract(lot.y));
    vec3 paint = 0.72 + 0.22 * cos(6.28318 * (roof * 3.0 + vec3(0.0, 0.33, 0.67)));
    hill = mix(hill, paint * mix(uHorizon, vec3(1.0), 0.4), mix(0.38, slope, near1) * 0.55 * (1.0 - night));
    hill += vec3(1.0, 0.72, 0.32) * step(0.72, roof) * step(0.4, fract(lot.x)) * step(0.45, fract(lot.y)) * night * 0.8;
    col = mix(uFog, hill, smoothstep(-0.03, 0.09, d.y));
  }
  // Downtown: towers in a row, one of them a slim pyramid.
  float col0 = floor(az * 190.0);
  float tall = fract(sin(col0 * 91.7) * 4375.5);
  float centre = 1.0 - smoothstep(0.0, 0.07, abs(az - 0.36));
  float block = (0.04 + 0.17 * tall * tall) * centre;
  float slim = 0.3 - abs(az - 0.355) * 34.0;
  if (d.y < max(block, slim) && d.y > -0.05) {
    vec3 wall = mix(uZenith * 0.62 + 0.1, uHorizon, 0.4 + 0.25 * tall);
    vec2 pane = vec2(az * 1140.0, d.y * 130.0);
    float near2 = 1.0 - smoothstep(0.12, 0.4, max(fwidth(d.y) * 130.0, fwidth(d.y) * 181.0));
    float lamp = step(0.55, fract(sin(dot(floor(pane), vec2(12.9, 78.2))) * 43758.5)) * step(0.35, fract(pane.x)) * step(0.4, fract(pane.y));
    lamp = mix(0.18, lamp, near2);
    wall += vec3(1.0, 0.75, 0.38) * lamp * night * 0.9;
    wall *= 1.0 - 0.12 * lamp * (1.0 - night);
    col = mix(uFog, wall, smoothstep(-0.03, 0.08, d.y));
  }
  // A bank of fog that never quite goes away.
  float bank = 0.02 + 0.055 * texture2D(uNoise, vec2(az * 3.0 + uTime * 0.0015, 0.3)).g + 0.02 * texture2D(uNoise, vec2(az * 11.0 - uTime * 0.002, 0.7)).g;
  float inFog = (1.0 - smoothstep(bank - 0.012, bank, d.y)) * west;
  vec3 wool = mix(uFog, uHorizon + 0.06, smoothstep(0.0, 0.06, d.y));
  col = mix(col, wool, inFog * 0.92);
`

/** What the fog on the bridge looks like: honey, then peaches, then ink. */
const WOOL: Partial<LapSky>[] = [
  {
    // The sun stands behind it: gold low down, and blue where it is thin.
    zenith: '#7fb4ec',
    horizon: '#ffe6b4',
    fog: '#ffdca4',
    near: 18,
    far: 190,
    sun: '#ffd590',
    hemiSky: '#fff1da',
    hemiGround: '#d0a58a',
    sunPower: 3,
    hemiPower: 1.9,
    cover: 0.35,
    cloud: '#fff4de',
    dust: 1.7,
    // Everything drips, and mirrors the lamps.
    wet: 0.6,
    lamps: 1,
  },
  {
    zenith: '#c98aa0',
    horizon: '#ffc39a',
    fog: '#f0ab8c',
    near: 8,
    far: 104,
    sunPower: 2,
    hemiPower: 1.8,
    night: 0.55,
    cover: 1,
  },
  {
    zenith: '#0a1240',
    horizon: '#34478f',
    fog: '#22306c',
    near: 16,
    far: 150,
    hemiPower: 1.05,
    cover: 1,
    dust: 0.6,
  },
]
/** High over the bay the air is clear, and the light is gold. */
const GILT: Partial<LapSky>[] = [
  {
    horizon: '#ffdda2',
    fog: '#f4dcb8',
    sun: '#ffcf86',
    near: 150,
    far: 620,
    sunPower: 3.3,
    dust: 1.4,
  },
  { near: 120, far: 560, sunPower: 3.3, dust: 1.6 },
  { near: 90, far: 480 },
]
const of = (list: Partial<LapSky>[]) => (lap: number) =>
  list[Math.max(0, Math.min(2, lap - 1))]

const { lip, cables: DOWN } = JAPANTOWN
const places: Theme['sky']['places'] = [
  { s0: lip - 14, s1: DOWN - 26, ease: 22, air: of(GILT) },
  { s0: DOWN + 2, s1: 1284, ease: 26, air: of(WOOL) },
]

export const sky: Theme['sky'] = { laps, horizon, places }
