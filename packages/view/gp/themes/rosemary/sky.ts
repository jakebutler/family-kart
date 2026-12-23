import { SKIES } from '../../skies'
import type { LapSky } from '../../sky'
import type { Theme } from '../../theme'

/** Saturday morning, then golden hour, then Friday night lights. */
const laps: LapSky[] = [
  {
    ...SKIES.noon,
    zenith: '#3a97e0',
    horizon: '#d8f0ee',
    fog: '#c6e4e4',
    near: 80,
    far: 280,
    // Low enough for the long shadows of a morning.
    at: [128, 33],
    hemiGround: '#a3a878',
    sunPower: 2.7,
  },
  {
    ...SKIES.sunset,
    zenith: '#4a78c4',
    horizon: '#ffd08c',
    fog: '#f2c894',
    near: 70,
    far: 260,
    sun: '#ffc673',
    hemiSky: '#ffe3c4',
    hemiGround: '#a08a5c',
    at: [262, 19],
    cloud: '#ffd2a0',
    exposure: 1.04,
  },
  {
    ...SKIES.night,
    zenith: '#0f1a52',
    horizon: '#5a56a8',
    fog: '#3a4288',
    near: 60,
    far: 260,
    hemiSky: '#8494e0',
    hemiGround: '#4c4a78',
    hemiPower: 1.15,
    at: [300, 36],
  },
]

const horizon = `
  // Golden hills with rows of vines, and one far, snowy ridge.
  float range = 0.06 + 0.07 * peak(az, 17.0, 3.0) + 0.02 * peak(az, 70.0, 5.0);
  float hill = 0.02 + 0.055 * peak(az, 21.0, 8.0);
  hill = max(hill, 0.02 + 0.05 * (0.5 + 0.5 * sin(az * 44.0)) * peak(az, 9.0, 2.0));
  if (d.y < range) {
    float facet = peak(az, 110.0, 4.0);
    // Snow on the tops only. Lower down it would be a white stripe in the sky.
    float snow = smoothstep(0.098, 0.104, d.y + 0.016 * (facet - 0.5));
    vec3 rock = mix(uZenith, uHorizon, 0.42) * (0.74 + 0.16 * facet);
    col = mix(rock, vec3(0.97, 0.98, 1.0) * mix(1.0, 0.4, uNight), snow * 0.85);
    col = mix(uFog, col, smoothstep(-0.01, 0.07, d.y));
  }
  if (d.y < hill) {
    float rows = step(0.5, fract((d.y * 160.0 + az * 900.0) * 0.5)) * step(0.45, peak(az, 13.0, 6.0));
    vec3 straw = mix(vec3(0.62, 0.55, 0.26), vec3(0.36, 0.45, 0.2), 0.45 + 0.4 * peak(az, 26.0, 1.0));
    straw *= 1.0 - 0.14 * rows;
    straw = mix(straw, uZenith * 0.7, uNight * 0.85);
    // Windows of the town on the far side.
    vec2 g = vec2(az * 420.0, d.y * 190.0);
    float seed = fract(sin(dot(floor(g), vec2(12.99, 78.23))) * 43758.5);
    float lamp = step(0.93, seed) * step(length(fract(g) - 0.5), 0.26) * step(d.y, hill * 0.6);
    straw += vec3(1.6, 1.0, 0.4) * lamp * uNight;
    col = mix(uFog, straw, 0.35 + 0.5 * smoothstep(-0.01, 0.06, d.y));
  }
`

export const sky: Theme['sky'] = { laps, horizon }
