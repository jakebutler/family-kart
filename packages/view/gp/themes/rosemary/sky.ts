import { SKIES } from '../../skies'
import type { LapSky } from '../../sky'
import type { Theme } from '../../theme'
import { ease } from '../../mesh'
import { R } from './layout'

/** Christmas morning, a golden afternoon, and an evening full of lamps. */
const laps: LapSky[] = [
  {
    ...SKIES.noon,
    zenith: '#2583dc',
    horizon: '#cde6f4',
    fog: '#b2d2e6',
    near: 100,
    far: 640,
    sun: '#ffe6bd',
    // Low enough for the long shadows of a morning.
    at: [112, 28],
    hemiGround: '#a3a878',
    sunPower: 3.1,
    saturation: 1.08,
  },
  {
    ...SKIES.sunset,
    zenith: '#4a86d0',
    horizon: '#ffe0a6',
    fog: '#f0c78e',
    near: 90,
    far: 600,
    sun: '#ffd28a',
    hemiSky: '#ffe9cc',
    hemiGround: '#a08a5c',
    at: [246, 27],
    cloud: '#ffe0b4',
    exposure: 1.04,
  },
  {
    ...SKIES.night,
    zenith: '#141f5c',
    horizon: '#8a5aa0',
    fog: '#4a4488',
    near: 70,
    far: 520,
    hemiSky: '#8494e0',
    hemiGround: '#4c4a78',
    // A big moon over the valley: one drives by it, not by guess.
    sun: '#b9ceff',
    sunPower: 1.75,
    hemiPower: 1.6,
    at: [300, 36],
  },
]

/** Lamps, a fire and dust in the light: indoors it is always Christmas. */
const indoors = (lap: number): Partial<LapSky> => ({
  // Clear air: the far wall keeps its colours, and motes do the rest.
  fog: ['#f1dcb4', '#f2cf98', '#7a5450'][lap - 1],
  near: 85,
  far: 460,
  hemiSky: ['#fff0d2', '#ffe3b8', '#ffc79a'][lap - 1],
  hemiGround: ['#c99a66', '#c08a54', '#9a6a4c'][lap - 1],
  hemiPower: [3.4, 3.2, 2.5][lap - 1],
  lamps: 1,
  dust: 2.4,
  rain: 0,
  bloom: 1.2,
  saturation: 1.14,
})
/** Green light under the grass, and a haze that makes it large. */
const jungle = (lap: number): Partial<LapSky> => ({
  fog: ['#bcdc8c', '#e8c878', '#2f5268'][lap - 1],
  near: 22,
  far: 135,
  dust: 3,
  saturation: 1.16,
  // By night the garden has a thousand small lamps, and the moon.
  ...(lap > 2
    ? { hemiSky: '#9fc4ff', hemiGround: '#5f7a58', hemiPower: 1.9 }
    : {}),
})
const drain = (lap: number): Partial<LapSky> => ({
  fog: ['#54705c', '#6e6a48', '#22363c'][lap - 1],
  near: 14,
  far: 110,
  hemiSky: '#a8c4b4',
  hemiGround: '#6e5a40',
  hemiPower: [2.1, 2.1, 1.3][lap - 1],
  lamps: 1,
  dust: 5,
  rain: 0,
})

/** From the bottom of the chimney to the neighbour's garage. */
const indoorsAt = (s: number) =>
  s > 1000 ? ease(1372, 1396, s) : 1 - ease(R.duct[0] + 12, R.duct[1] + 4, s)

/** Broad folds that run down a far slope, lit from one side. */
const RIB = (n: string, m: string, deep: string) =>
  `(0.6 + 0.25 * sin(6.2831853 * (az * ${n} + 0.55 * sin(az * 6.2831853 * ${m}) + ${deep})) + 0.15 * sin(6.2831853 * (az * ${n} * 3.0 + 0.4 * sin(az * 6.2831853 * ${m} * 2.0) - (${deep}) * 1.7)))`

const horizon = `
  float dusk = 1.0 - uNight;
  float low = clamp(1.0 - uDir.y * 1.6, 0.0, 1.0) * dusk;
  if (d.y >= -0.004) {
    // In the west the coast range, dark with chaparral.
    float west = exp(-pow((az - 0.26) / 0.13, 2.0));
    float range = 0.012 + west * (0.052 + 0.05 * peak(az, 23.0, 3.0) + 0.02 * peak(az, 71.0, 5.0))
      + 0.022 * peak(az, 17.0, 9.0);
    // In the east, over the golden hills, one great mountain with snow on it.
    float side = (az - 0.815) / 0.052;
    float mount = exp(-side * side) * (0.135 + 0.03 * peak(az, 97.0, 2.0)) + 0.02 * peak(az, 41.0, 6.0);
    if (d.y < mount) {
      vec3 rock = mix(vec3(0.3, 0.28, 0.32), uZenith, 0.3);
      float deep = mount - d.y;
      float l = ${RIB('38.0', '11.0', 'deep * 5.0')};
      float cap = smoothstep(-0.03, 0.012, d.y - 0.088 + (l - 0.6) * 0.09);
      vec3 hue = mix(rock, vec3(0.92, 0.95, 1.0), cap) * (0.35 + 0.95 * l) * (uSun * mix(1.0, 0.35, uNight) + uZenith * 0.5);
      hue *= 1.0 - 0.22 * clamp(side, -1.0, 1.0);
      col = mix(uFog, hue, 0.24 + 0.5 * smoothstep(0.0, 0.13, d.y));
    }
    if (d.y < range) {
      vec3 hue = vec3(0.2, 0.23, 0.14) * (0.3 + 1.1 * ${RIB('47.0', '9.0', '(range - d.y) * 7.0')}) * (uSun * mix(1.0, 0.35, uNight) + uZenith * 0.5);
      col = mix(uFog, mix(hue, uZenith * 0.5, 0.2), 0.3 + 0.42 * smoothstep(0.0, 0.09, d.y));
    }
    // Golden hills in front, with oaks in their folds.
    float hill = 0.008 + 0.034 * peak(az, 19.0, 8.0) + 0.012 * peak(az, 57.0, 4.0);
    if (d.y < hill) {
      vec3 hue = vec3(0.6, 0.47, 0.2) * (0.5 + 0.8 * ${RIB('61.0', '13.0', '(hill - d.y) * 9.0')}) * (uSun * mix(1.0, 0.35, uNight) + uZenith * 0.5);
      float oak = texture2D(uNoise, vec2(az * 26.0, d.y * 15.0)).g;
      hue = mix(hue, vec3(0.1, 0.15, 0.05) * (uSun * mix(1.0, 0.35, uNight) + uZenith * 0.5), 0.7 * smoothstep(0.58, 0.68, oak + (0.5 - ${RIB('61.0', '13.0', '(hill - d.y) * 9.0')}) * 0.3));
      col = mix(uFog, hue, 0.42 + 0.3 * smoothstep(0.0, 0.05, d.y));
    }
  } else {
    // The valley goes on behind the last tree: vines, groves and other streets.
    float t = max(uEye.y - 7.0, 5.0) / -d.y;
    vec2 g = uEye.xz + d.xz * t;
    vec2 w = g + 16.0 * vec2(sin(g.y * 0.0061 + 1.0) + 0.5 * sin(g.y * 0.017), sin(g.x * 0.0053) + 0.5 * sin(g.x * 0.019 + 2.0));
    vec2 f = vec2(w.x * 0.94 + w.y * 0.34, w.y * 0.94 - w.x * 0.34) / vec2(94.0, 66.0);
    vec2 cell = floor(f), q = fract(f);
    float seed = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5);
    float tint = texture2D(uNoise, g * 0.007).g;
    float fine = 1.0 - smoothstep(220.0, 800.0, t);
    // At night the valley is a carpet of lamps. Seen from the side a point of
    // light is as high as it is wide.
    vec2 along = normalize(vec2(d.x * 0.94 + d.z * 0.34, d.z * 0.94 - d.x * 0.34) + 1e-5);
    float slope = max(0.03, -d.y), size = 0.9 + t * 0.0016;
    vec3 lamps = vec3(0.0);
    vec3 land = mix(vec3(0.17, 0.27, 0.06), vec3(0.46, 0.38, 0.15), smoothstep(0.3, 0.7, seed * 0.6 + tint * 0.5));
    if (seed < 0.3) {
      float row = smoothstep(0.35, 0.65, abs(fract(q.y * 12.0) - 0.5) * 2.0);
      land = mix(vec3(0.34, 0.26, 0.13), vec3(0.11, 0.2, 0.045), mix(0.55, row, fine));
    } else if (seed < 0.52) {
      vec2 o = fract(q * vec2(13.0, 9.0)) - 0.5;
      vec3 crown = vec3(0.065, 0.15, 0.03) * (1.0 + 1.6 * dot(o, uDir.xz));
      land = mix(vec3(0.33, 0.28, 0.12), crown, mix(0.55, smoothstep(0.44, 0.34, length(o)), fine));
    } else if (seed > 0.7) {
      vec2 h = q * vec2(5.0, 3.0), o = fract(h) - 0.5;
      float own = fract(sin(dot(floor(h) + cell * 7.0, vec2(12.99, 78.23))) * 43758.5);
      float yard = smoothstep(0.5, 0.42, abs(o.y));
      land = mix(vec3(0.2, 0.2, 0.21), mix(vec3(0.12, 0.23, 0.05), vec3(0.3, 0.3, 0.12), own), yard);
      float roof = step(abs(o.x), 0.27) * step(abs(o.y), 0.24) * step(0.12, own);
      vec3 tile = mix(vec3(0.42, 0.15, 0.07), vec3(0.34, 0.24, 0.17), step(0.7, own));
      land = mix(land, tile * (o.y * uDir.z > 0.0 ? 1.25 : 0.72), roof * mix(0.5, 1.0, fine));
      vec2 to = (o - vec2(0.1, 0.12)) * vec2(18.8, 22.0);
      to = vec2(dot(to, along) * slope, dot(to, vec2(-along.y, along.x))) / size;
      vec3 hue = own > 0.86 ? vec3(0.3, 1.0, 0.5) : own > 0.74 ? vec3(1.0, 0.25, 0.2) : vec3(1.0, 0.68, 0.3);
      lamps += hue * step(0.3, own) * exp(-dot(to, to) * 1.6) * 1.5;
    }
    vec2 rim = min(q, 1.0 - q) * vec2(94.0, 66.0);
    float edge = min(rim.x, rim.y);
    land = mix(land, mix(vec3(0.05, 0.11, 0.03), vec3(0.36, 0.3, 0.2), step(edge, 1.6)), smoothstep(4.4, 3.2, edge) * (0.3 + 0.6 * fine));
    // Lamps along the lanes, one every twenty metres or so.
    vec2 near = (step(0.5, q) - q) * vec2(94.0, 66.0);
    vec2 post = rim.x < rim.y ? vec2(near.x, (0.5 - fract(q.y * 3.0)) * 22.0) : vec2((0.5 - fract(q.x * 4.0)) * 23.5, near.y);
    post = vec2(dot(post, along) * slope, dot(post, vec2(-along.y, along.x))) / size;
    lamps += vec3(1.0, 0.74, 0.42) * exp(-dot(post, post) * 1.6) * step(0.35, fract(seed * 7.3)) * 1.7;
    // Shadows of clouds, and light as strong as on the real ground.
    land *= 0.72 + 0.62 * texture2D(uNoise, g * 0.0017 + 0.31).g;
    vec3 light = mix(uSun * 1.15 + uZenith * 0.35, uZenith * 1.6 + 0.05, uNight);
    col = mix(land * light, uFog, smoothstep(90.0, 900.0, t) * 0.74);
    col += lamps * uNight * exp(-t / 1500.0);
  }
  // Toward a low sun the haze glows.
  col += uSun * low * pow(s, 5.0) * exp(-abs(d.y) * 26.0) * 0.16;
`

export const sky: Theme['sky'] = {
  laps,
  horizon,
  places: [
    { s0: 0, s1: R.duct[1], ease: 10, air: indoors, share: indoorsAt },
    { s0: R.pipe[0], s1: R.pipe[1], ease: 14, air: drain },
    { s0: R.pipe[1], s1: R.lawn[1], ease: 14, air: jungle },
  ],
}
