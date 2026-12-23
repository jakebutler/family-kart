import type { LapSky } from '../../sky'
import { SKIES } from '../../skies'
import type { Theme } from '../../theme'

/** Golden morning, harvest in a low sun, then the night of the big frost. */
const laps: LapSky[] = [
  {
    ...SKIES.noon,
    zenith: '#2f86d6',
    horizon: '#ffdfae',
    fog: '#ecdfc0',
    near: 120,
    far: 400,
    sun: '#ffe6b0',
    hemiSky: '#e2f0ff',
    hemiGround: '#b5a468',
    at: [132, 38],
    cloud: '#fffdf4',
    cover: 0.32,
    sunPower: 2.8,
    hemiPower: 1.65,
  },
  {
    ...SKIES.sunset,
    zenith: '#4f74bd',
    horizon: '#ffc878',
    fog: '#f6c286',
    near: 80,
    far: 290,
    sun: '#ffc070',
    hemiSky: '#ffe2c8',
    hemiGround: '#a5835a',
    at: [250, 17],
    cloud: '#ffd8a6',
    cover: 0.36,
  },
  {
    ...SKIES.frost,
    near: 80,
    far: 330,
    // Darker than usual: hundreds of small fires light this one.
    zenith: '#0a1145',
    horizon: '#5a68b8',
    fog: '#38478f',
    hemiSky: '#7f98e6',
    sunPower: 1.3,
    hemiPower: 0.86,
    exposure: 1.14,
    // The green still shows through, and the fruit even more.
    frost: 0.66,
    at: [140, 40],
  },
]

const horizon = `
  // The Sierra Nevada stands in the east, the low Coast Range in the west.
  float east = az - 0.75;
  float tall = exp(-east * east * 34.0);
  float base = 0.02 + 0.115 * tall;
  float ridge = peak(az, 30.0, 3.0);
  float crest = base + (0.05 + 0.08 * tall) * ridge + 0.022 * peak(az, 84.0, 7.0) + 0.012 * peak(az, 190.0, 2.0);
  if (d.y < crest) {
    // Every spur has a sunny side and a blue one.
    float a1 = az + d.y * 0.11 * (ridge - 0.5);
    float a2 = az - d.y * 0.16 * (ridge - 0.5);
    float slope = peak(a1 + 0.004, 84.0, 7.0) - peak(a1, 84.0, 7.0) + 0.6 * (peak(a2 + 0.003, 150.0, 2.0) - peak(a2, 150.0, 2.0));
    float bright = smoothstep(-0.3, 0.3, slope + 0.6 * (peak(az + d.y * 0.3, 70.0, 4.0) - 0.5));
    float line = 0.075 + 0.045 * peak(az, 60.0, 8.0);
    float snow = smoothstep(line, line + 0.01, d.y) * step(0.05, tall);
    vec3 slate = mix(uZenith, vec3(0.42, 0.45, 0.55), 0.45) * mix(0.62, 0.95, bright);
    vec3 white = mix(mix(vec3(0.5, 0.63, 0.86), uZenith, 0.15), vec3(1.0, 0.97, 0.92), bright);
    white = mix(white, vec3(0.3, 0.38, 0.72) * (0.7 + 0.7 * bright), uNight);
    slate = mix(slate, slate * 0.8, uNight);
    col = mix(slate, white, snow);
    col = mix(uFog, col, smoothstep(-0.03, 0.12, d.y) * mix(0.7, 0.95, tall));
  }
  // Foothills in front, golden by day.
  float foot = 0.012 + (0.03 + 0.045 * tall) * peak(az, 17.0, 5.0) + 0.02 * tall;
  if (d.y < foot) {
    vec3 hill = mix(vec3(0.66, 0.56, 0.32), vec3(0.24, 0.3, 0.55), uNight);
    col = mix(uFog, mix(hill, uFog, 0.45), smoothstep(-0.01, 0.07, d.y));
  }
`

export const sky: Theme['sky'] = { laps, horizon }
