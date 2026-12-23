import { SKIES } from '../../skies'
import type { LapSky } from '../../sky'
import type { Theme } from '../../theme'

/** Marine haze that burns off, a long gold evening, then a night flight. */
const laps: LapSky[] = [
  {
    ...SKIES.noon,
    zenith: '#1560c4',
    horizon: '#a9dcf2',
    fog: '#a4d2e8',
    near: 90,
    far: 330,
    sun: '#ffedc4',
    hemiSky: '#d6e9fb',
    hemiGround: '#b39f72',
    at: [152, 44],
    cover: 0.34,
    sunPower: 2.95,
    hemiPower: 1.5,
    saturation: 1.16,
  },
  {
    ...SKIES.sunset,
    zenith: '#4a5fb0',
    horizon: '#ffca7e',
    fog: '#f6bd86',
    near: 70,
    far: 320,
    sun: '#ffbe6a',
    hemiSky: '#ffdfc4',
    hemiGround: '#a4766a',
    // Straight ahead as karts leave the runway, and low over the sea.
    at: [252, 13],
    cloud: '#ffb48c',
    cover: 0.44,
    night: 0.25,
  },
  {
    ...SKIES.night,
    near: 60,
    far: 320,
    at: [215, 38],
    // Moonlight on pale sand: a bright, blue night.
    zenith: '#0c1a58',
    horizon: '#5267b8',
    fog: '#3a4d92',
    hemiSky: '#8ea6f2',
    hemiGround: '#5a5a86',
    sunPower: 1.5,
    hemiPower: 1.45,
  },
]

/**
 * What lies beyond the fog. The bay in the south and west, mountains to the
 * north-west, a wooded headland to the south and the city in the east, where
 * planes come down one behind the other like beads on a string.
 */
const horizon = `
  float deg = az * 360.0 - 180.0;
  float flat_ = smoothstep(64.0, 56.0, abs(mod(deg + 105.0 + 540.0, 360.0) - 180.0));
  if (d.y < 0.004 && flat_ > 0.0) {
    vec3 deep = mix(vec3(0.03, 0.34, 0.44), uZenith * 0.7, 0.35) * mix(1.0, 0.3, uNight);
    vec3 bay = mix(deep, uFog, 0.2 + 0.7 * smoothstep(-0.12, -0.004, d.y));
    // The path of the sun, or of the moon.
    float path = pow(max(0.0, dot(normalize(d.xz), normalize(uDir.xz))), 60.0);
    float wink = texture2D(uNoise, vec2(az * 60.0, 0.4 / (0.012 - d.y)) + uTime * 0.01).g;
    bay += uSun * path * smoothstep(0.5, 0.7, wink) * 0.9;
    col = mix(col, bay, flat_);
  }
  // Mountains that run down into the sea.
  float range = 1.0 - smoothstep(4.0, 52.0, abs(mod(deg + 30.0 + 540.0, 360.0) - 180.0));
  float back = range * (0.075 + 0.035 * peak(az, 60.0, 3.0) + 0.012 * peak(az, 170.0, 7.0));
  float fore = range * (0.04 + 0.03 * peak(az, 44.0, 9.0) + 0.012 * peak(az, 130.0, 2.0));
  if (d.y < back)
    col = mix(uFog, mix(uZenith, uHorizon, 0.5), smoothstep(-0.02, 0.1, d.y) * 0.8);
  if (d.y < fore)
    col = mix(uFog, mix(uZenith * 0.7 + vec3(0.08, 0.05, 0.0), uHorizon, 0.25), smoothstep(-0.03, 0.08, d.y) * 0.85);
  // The headland, with one lighthouse at its end.
  float head = 1.0 - smoothstep(10.0, 34.0, abs(mod(deg - 172.0 + 540.0, 360.0) - 180.0));
  float hill = head * (0.052 + 0.014 * peak(az, 70.0, 4.0));
  if (d.y < hill)
    col = mix(uFog, mix(uZenith * 0.5 + vec3(0.05, 0.12, 0.05), uHorizon, 0.3), smoothstep(-0.02, 0.05, d.y) * 0.85);
  // Down town.
  float mid = abs(mod(deg - 74.0 + 540.0, 360.0) - 180.0);
  if (mid < 26.0 && d.y < 0.2) {
    float lot = floor(deg / 1.15);
    float r = fract(sin(lot * 12.9898) * 43758.5);
    float tall = (0.02 + 0.1 * r * r) * smoothstep(26.0, 6.0, mid) + 0.012;
    float gap = step(0.08 + 0.2 * fract(r * 7.0), fract(deg / 1.15));
    if (d.y < tall * gap) {
      vec3 wall = mix(uZenith * 0.6 + vec3(0.1, 0.09, 0.1), uHorizon, 0.42 + 0.2 * r);
      col = mix(uFog, wall, 0.25 + 0.6 * smoothstep(-0.01, 0.07, d.y));
      vec2 pane = vec2(fract(deg * 5.0), fract(d.y * 170.0));
      float on = step(0.45, fract(sin(floor(deg * 5.0) * 7.1 + floor(d.y * 170.0) * 31.7) * 4375.5));
      col += vec3(1.0, 0.76, 0.4) * uNight * on * step(0.3, pane.x) * step(0.4, pane.y) * 1.1;
    }
  }
  for (int i = 0; i < 5; i++) {
    float u = fract(float(i) * 0.2 + uTime * 0.008);
    float r = 1.4708 + 0.3 * u * u;
    vec3 spot = normalize(vec3(sin(r), mix(0.34, 0.035, u), -cos(r)));
    float near_ = dot(d, spot);
    col += vec3(1.0, 0.9, 0.7) * (0.35 + 1.3 * uNight)
      * (smoothstep(0.999975, 0.999992, near_) * 2.0 + pow(max(0.0, near_), 24000.0) * 0.7)
      * smoothstep(0.0, 0.08, u) * smoothstep(1.0, 0.94, u);
  }
`

export const sky: Theme['sky'] = { laps, horizon }
