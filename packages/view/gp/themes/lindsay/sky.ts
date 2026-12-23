import type { LapSky } from '../../sky'
import { SKIES } from '../../skies'
import type { Theme } from '../../theme'

/** Golden morning, harvest in a low sun, then the night of the big frost. */
const laps: LapSky[] = [
  {
    ...SKIES.noon,
    zenith: '#3f97dd',
    horizon: '#ffe9c0',
    fog: '#f2e2c4',
    near: 100,
    far: 330,
    sun: '#ffe6b0',
    hemiSky: '#e2f0ff',
    hemiGround: '#b5a468',
    at: [112, 34],
    cloud: '#fffdf4',
    cover: 0.4,
    sunPower: 2.7,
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
    cover: 0.42,
  },
  {
    ...SKIES.frost,
    near: 55,
    far: 250,
    // A little violet, so that the small fires look warmer still.
    zenith: '#14205f',
    horizon: '#7f8fd6',
    fog: '#5566ac',
    at: [140, 40],
  },
]

const horizon = `
  // The Sierra Nevada stands in the east, the low Coast Range in the west.
  float east = az - 0.75;
  float tall = exp(-east * east * 34.0);
  float base = 0.02 + 0.115 * tall;
  float crest = base + (0.05 + 0.07 * tall) * peak(az, 30.0, 3.0) + 0.02 * peak(az, 84.0, 7.0) + 0.012 * peak(az, 190.0, 2.0);
  if (d.y < crest) {
    float facet = peak(az, 170.0, 4.0);
    float line = 0.085 + 0.03 * peak(az, 60.0, 8.0);
    float snow = smoothstep(line, line + 0.012, d.y + 0.022 * (facet - 0.5)) * step(0.05, tall);
    vec3 rock = mix(uZenith, uHorizon, 0.42) * (0.82 + 0.3 * facet);
    vec3 white = mix(vec3(1.0, 0.985, 0.96), vec3(0.6, 0.7, 0.98), uNight) * (0.84 + 0.18 * facet);
    col = mix(rock, mix(white, uSun, 0.2 * (1.0 - uNight)), snow);
    col = mix(uFog, col, smoothstep(-0.02, 0.1, d.y));
  }
  // Foothills in front, golden by day.
  float foot = 0.012 + (0.03 + 0.045 * tall) * peak(az, 17.0, 5.0) + 0.02 * tall;
  if (d.y < foot) {
    vec3 hill = mix(vec3(0.66, 0.56, 0.32), vec3(0.24, 0.3, 0.55), uNight);
    col = mix(uFog, mix(hill, uFog, 0.45), smoothstep(-0.01, 0.07, d.y));
  }
`

export const sky: Theme['sky'] = { laps, horizon }
