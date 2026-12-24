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
  float tall = exp(-(az - 0.75) * (az - 0.75) * 30.0);
  float crest = -1.0;
  float fan = 0.0;
  float own = 0.0;
  // Every mountain is a pyramid. The highest one at this place is in front.
  for (int k = 0; k < 2; k++) {
    float n = k == 0 ? 24.0 : 41.0;
    float u = az * n;
    for (int j = -1; j <= 1; j++) {
      float c = floor(u) + float(j);
      float h = fract(sin(mod(c, n) * 91.7 + float(k) * 3.0) * 4375.5);
      float g = fract(sin(mod(c, n) * 47.3 + float(k) * 5.0) * 7213.1);
      float apex = c + 0.25 + 0.5 * g;
      float r = apex / n - 0.75;
      float big = exp(-r * r * 30.0);
      float top = 0.03 + 0.02 * h + big * (k == 0 ? 0.1 + 0.115 * h : 0.05 + 0.1 * h);
      float wide = (u - apex) / n;
      float slope = 1.5 + 2.6 * big + 1.4 * g * big;
      float y = top - abs(wide) * slope + 0.12 * top * (texture2D(uNoise, vec2(az * 11.0, 0.3 * float(k))).g - 0.5);
      if (y > crest) {
        crest = y;
        fan = wide * slope / max(0.004, top - d.y);
        own = h;
      }
    }
  }
  if (d.y < crest) {
    vec3 granite = mix(vec3(0.3, 0.29, 0.3), uZenith, 0.15);
    col = cragAt(d, az, crest, clamp(fan, -1.0, 1.0), granite, 0.075 + 0.02 * own + (1.0 - tall) * 0.3, 0.045, 1.0);
    col = mix(uFog, col, smoothstep(-0.03, 0.1, d.y) * mix(0.62, 0.93, tall));
  }
  // Foothills in front, golden by day.
  float foot = 0.012 + (0.03 + 0.045 * tall) * peak(az, 17.0, 5.0) + 0.02 * tall;
  if (d.y < foot) {
    vec3 hill = cragAt(d, az, foot, 0.0, vec3(0.6, 0.47, 0.24), 9.0, 0.02, 0.3);
    col = mix(uFog, hill, smoothstep(-0.01, 0.07, d.y) * 0.6);
  }
`

export const sky: Theme['sky'] = { laps, horizon }
