import type { LapSky, Place } from '../../sky'
import { SKIES } from '../../skies'
import type { Theme } from '../../theme'

/** Golden morning, harvest in a low sun, then the night of the big frost. */
const laps: LapSky[] = [
  {
    ...SKIES.noon,
    zenith: '#2478d2',
    horizon: '#e2e6e0',
    fog: '#c6d6de',
    near: 190,
    far: 640,
    sun: '#ffe6b0',
    hemiSky: '#e2f0ff',
    hemiGround: '#b5a468',
    dust: 0.5,
    at: [132, 38],
    cloud: '#fffdf4',
    cover: 0.32,
    sunPower: 2.8,
    hemiPower: 1.65,
  },
  {
    ...SKIES.sunset,
    zenith: '#3a63b8',
    horizon: '#ffc79a',
    fog: '#d9b4a8',
    near: 130,
    far: 470,
    sun: '#ffc788',
    hemiSky: '#cfdcf6',
    hemiGround: '#a5835a',
    dust: 0.7,
    at: [250, 17],
    cloud: '#ffd8a6',
    cover: 0.36,
  },
  {
    ...SKIES.frost,
    near: 80,
    far: 330,
    // Darker than usual: hundreds of small fires light this one.
    zenith: '#050a30',
    horizon: '#2f3f92',
    fog: '#1a2562',
    hemiSky: '#5f7be0',
    hemiGround: '#3a4684',
    sunPower: 1.05,
    hemiPower: 0.56,
    exposure: 1.02,
    // Lamps and flames carry the colour, not the air between them.
    dust: 0.4,
    saturation: 1.16,
    frost: 0.96,
    at: [140, 40],
  },
]

const horizon = `
  // The Sierra Nevada stands in the east, the low Coast Range in the west.
  // It is turned a little, so that the rows of the grove run toward it.
  float east = fract(az - 0.86 + 0.5) - 0.5;
  float tall = exp(-east * east * 17.0);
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
      float r = fract(apex / n - 0.86 + 0.5) - 0.5;
      float big = exp(-r * r * 17.0);
      float top = 0.03 + 0.02 * h + big * (k == 0 ? 0.125 + 0.13 * h : 0.05 + 0.1 * h);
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
    vec3 granite = mix(vec3(0.27, 0.28, 0.32), uZenith, 0.2);
    col = cragAt(d, az, crest, clamp(fan, -1.0, 1.0), granite, 0.062 + 0.02 * own + (1.0 - tall) * 0.3, 0.045, 1.0);
    col = mix(uFog, col, smoothstep(-0.03, 0.045, d.y) * mix(0.72, 0.98, tall));
  }
  // Foothills in front, one chain behind the other, in the haze of the valley.
  for (int k = 0; k < 2; k++) {
    float n = k == 0 ? 23.0 : 37.0;
    float seed = k == 0 ? 5.0 : 9.0;
    float bump = peak(az, n, seed) * 0.65 + peak(az, n * 3.0, seed + 2.0) * 0.35;
    float foot = k == 0
      ? 0.022 + (0.034 + 0.04 * tall) * bump
      : 0.008 + (0.026 + 0.018 * tall) * bump;
    if (d.y < foot) {
      vec3 hill = cragAt(d, az, foot, 0.0, k == 0 ? vec3(0.42, 0.4, 0.27) : vec3(0.36, 0.4, 0.2), 9.0, k == 0 ? 0.02 : 0.03, 0.4);
      float clear = smoothstep(-0.004, foot, d.y);
      col = mix(uFog, hill, (k == 0 ? 0.5 : 0.66) * (0.3 + 0.7 * clear));
    }
  }
`

/** The hall is full of golden dust, and at dawn tule fog lies in the grove. */
const places: Place[] = [
  {
    s0: 164,
    s1: 351,
    ease: 9,
    air: (lap) =>
      lap < 3
        ? {
            fog: '#efdfc0',
            near: 80,
            far: 520,
            dust: 1.7,
            lamps: 0.45,
            hemiSky: '#fff0d8',
            hemiGround: '#d8a878',
            hemiPower: 1.95,
          }
        : {
            fog: '#3c2c40',
            near: 90,
            far: 420,
            dust: 1.2,
            lamps: 0.6,
            hemiSky: '#ffd0a0',
            hemiGround: '#a06a4a',
            hemiPower: 1.1,
          },
  },
  {
    s0: 806,
    s1: 1150,
    ease: 40,
    air: (lap) =>
      lap === 1
        ? { fog: '#dfe2da', near: 130, far: 560, dust: 1.1 }
        : lap === 2
          ? { dust: 1 }
          : { fog: '#161f5a', near: 60, far: 280, dust: 0.45 },
  },
]

export const sky: Theme['sky'] = { laps, horizon, places }
