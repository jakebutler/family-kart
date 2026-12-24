import { PIPE0, PIPE1 } from '../../../../gp/courses/longbeach'
import type { Theme } from '../../theme'

/**
 * A clear noon; a golden hour with the sun low behind the wave, so that it
 * stands in the bright end of the barrel; and a neon night with the moon there.
 */
export const sky: Theme['sky'] = {
  laps: [
    {
      zenith: '#0f62c4',
      horizon: '#9fdcf0',
      fog: '#9fd6e8',
      near: 120,
      far: 560,
      sun: '#ffe9bd',
      hemiSky: '#bcdcff',
      hemiGround: '#b08a5e',
      at: [212, 46],
      cloud: '#ffffff',
      cover: 0.34,
      rain: 0,
      sunPower: 2.7,
      hemiPower: 1.25,
      exposure: 0.96,
      saturation: 1.1,
    },
    {
      zenith: '#3f3f9e',
      horizon: '#ffb163',
      fog: '#f3a27c',
      near: 90,
      far: 500,
      sun: '#ffb45e',
      hemiSky: '#d9c2f0',
      hemiGround: '#b06a6a',
      at: [196, 12],
      cloud: '#ff9a86',
      cover: 0.4,
      rain: 0,
      sunPower: 3,
      hemiPower: 1.3,
      night: 0.34,
      bloom: 1.15,
      saturation: 1.08,
    },
    {
      zenith: '#0c1138',
      horizon: '#43307e',
      fog: '#2a2260',
      near: 60,
      far: 430,
      sun: '#a9b8ff',
      hemiSky: '#7a78d8',
      hemiGround: '#46366e',
      at: [194, 24],
      cloud: '#4a3f86',
      cover: 0.34,
      rain: 0,
      sunPower: 1.1,
      hemiPower: 1.15,
      night: 1,
      exposure: 1.1,
      bloom: 1.35,
      saturation: 1.12,
      lift: '#05041c',
    },
  ],
  // Inside the wave the air itself is full of light: what is far is bright.
  places: [
    {
      s0: PIPE0 + 6,
      s1: PIPE1 - 2,
      ease: 16,
      air: (lap) =>
        [
          { fog: '#b9f3e6', near: 34, far: 300, bloom: 1.15 },
          { fog: '#ffd9a0', near: 30, far: 270, bloom: 1.4 },
          { fog: '#2f7fc8', near: 40, far: 330, bloom: 1.6 },
        ][Math.min(3, Math.max(1, lap)) - 1],
    },
  ],
  horizon: `
  float dark = uNight;
  if (d.y < 0.0) col = uFog;
  else {
    // Hills to the west and north, and an island far out to sea.
    float west = smoothstep(0.17, 0.22, az) * smoothstep(0.62, 0.5, az);
    float ridge = (0.035 + 0.04 * peak(az, 40.0, 3.0) + 0.012 * peak(az, 170.0, 9.0)) * west;
    vec3 far = mix(uFog, uZenith, 0.34) * (1.0 - 0.25 * dark);
    col = mix(col, far, step(d.y, ridge));
    float isle = smoothstep(0.03, 0.05, az) * smoothstep(0.115, 0.09, az);
    float hump = (0.02 + 0.022 * peak(az, 60.0, 21.0)) * isle;
    col = mix(col, mix(uFog, uZenith, 0.22), step(d.y, hump));
    // The towers of downtown, with lights at night.
    float town = smoothstep(0.36, 0.38, az) * smoothstep(0.49, 0.47, az);
    float n = 420.0;
    float cell = floor(az * n);
    float h = fract(sin(cell * 91.7) * 4375.5);
    float block = fract(sin(floor(az * n / 3.0) * 57.3) * 917.1);
    float tall = (0.02 + 0.075 * h * h + 0.03 * block) * town;
    if (d.y < tall) {
      vec3 wall = mix(uFog, uZenith, 0.5 + 0.18 * h) * (1.0 - 0.45 * dark);
      vec2 w = vec2(fract(az * n * 3.0), fract(d.y * 160.0));
      float lit = step(0.3, w.x) * step(0.35, w.y)
        * step(0.45, fract(sin(floor(az * n * 3.0) * 12.9 + floor(d.y * 160.0) * 78.2) * 43758.5));
      col = mix(wall, mix(vec3(1.0, 0.8, 0.45), vec3(0.5, 0.9, 1.0), step(0.8, h)), lit * dark * 0.85);
    }
  }`,
}
