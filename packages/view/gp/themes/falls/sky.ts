import type { LapSky } from '../../sky'
import type { Theme } from '../../theme'

/** A bright morning, a mountain shower, then the last lap by moonlight. */
const laps: LapSky[] = [
  {
    zenith: '#2379d2',
    horizon: '#c9ecf2',
    fog: '#b3dbe6',
    near: 66,
    far: 285,
    sun: '#fff0cc',
    hemiSky: '#e4f4ff',
    hemiGround: '#8fa86a',
    at: [232, 38],
    cloud: '#ffffff',
    cover: 0.41,
    rain: 0,
    sunPower: 2.55,
    hemiPower: 1.7,
    saturation: 1.12,
  },
  {
    // The street lamps come on early in the rain.
    zenith: '#3b5672',
    horizon: '#93adb6',
    fog: '#7f9ba6',
    near: 26,
    far: 190,
    sun: '#dfe9ee',
    hemiSky: '#c3d6de',
    hemiGround: '#6c8074',
    at: [232, 46],
    cloud: '#b9c9d0',
    cover: 0.72,
    rain: 1,
    sunPower: 1.15,
    hemiPower: 1.75,
    night: 0.38,
    bloom: 1.25,
    saturation: 1.12,
  },
  {
    // The moon hangs over the river, right ahead of the glide.
    zenith: '#141c56',
    horizon: '#6f64ae',
    fog: '#544f92',
    near: 44,
    far: 250,
    sun: '#c3d4ff',
    hemiSky: '#8d97ea',
    hemiGround: '#54467c',
    at: [246, 19],
    cloud: '#8a6fb4',
    cover: 0.36,
    rain: 0,
    sunPower: 1.5,
    hemiPower: 1.12,
    night: 0.86,
    exposure: 1.12,
    bloom: 1.35,
    saturation: 1.16,
    lift: '#060619',
  },
]

/**
 * The Cascades in flat facets that fan out from each summit, lit by the sun or
 * the moon. Mount Si stands behind the trestle, and a white volcano looks up
 * the river.
 */
const horizon = `
#define ROLL(i, s) fract(sin((i) * 91.7 + (s)) * 4375.5)
  float way = az * 6.2831853 - 3.1415927;
  // The last glow of the sunset, over the valley.
  float ember = pow(max(0.0, cos(way + 1.05)), 2.5) * smoothstep(0.52, 0.0, d.y);
  col += vec3(1.0, 0.36, 0.16) * ember * smoothstep(0.45, 0.85, uNight) * 0.75;
  if (d.y < 0.44) {
    float sunWay = atan(uDir.x, -uDir.z);
    vec3 dim = mix(vec3(1.0), vec3(0.3, 0.32, 0.52), uNight);
    vec3 rockLit = mix(vec3(0.36, 0.38, 0.42), uHorizon, 0.3) * mix(vec3(1.0), uSun, 0.5) * dim;
    vec3 rockDark = mix(uZenith * 0.42, uHorizon, 0.16) * mix(1.0, 0.62, uNight);
    vec3 snowLit = mix(vec3(1.0), uSun, 0.5) * mix(1.12, 0.62, uNight);
    vec3 snowDark = mix(uZenith, vec3(1.0), 0.38) * mix(0.86, 0.34, uNight);
    // A blue row far behind.
    float back = 0.07 + 0.085 * peak(az, 44.0, 1.0) + 0.02 * peak(az, 150.0, 5.0);
    if (d.y < back) {
      float cap = step(0.112, d.y + 0.03 * peak(az, 190.0, 2.0));
      col = mix(mix(rockDark, uHorizon, 0.45), mix(snowDark, uHorizon, 0.25), cap);
      col = mix(uFog, col, smoothstep(0.0, 0.12, d.y));
    }
    // Direction, height, half width and snow line of each summit.
    vec4 tops[6] = vec4[6](
      vec4(2.23, 0.21, 0.5, 0.12),
      vec4(3.0, 0.2, 0.46, 0.13),
      vec4(-1.12, 0.3, 0.56, 0.17),
      vec4(0.06, 0.31, 0.5, 0.17),
      vec4(3.86, 0.37, 0.74, 0.11),
      vec4(1.27, 0.37, 0.62, 0.23)
    );
    for (int k = 0; k < 6; k++) {
      vec4 m = tops[k];
      float seed = float(k) * 7.3 + 3.0;
      float dx = way - m.x;
      dx -= 6.2831853 * floor((dx + 3.1415927) / 6.2831853);
      float t = abs(dx) / m.z;
      if (t > 1.0) continue;
      // The volcano is smooth. The others have shoulders and teeth.
      float tooth = k == 4 ? 0.012 : 0.045;
      float h = m.y * pow(1.0 - t, k == 4 ? 1.5 : 1.12);
      if (k != 4) {
        h = max(h, m.y * (0.74 - abs(dx - 0.34 * m.z) / m.z * 1.5));
        h = max(h, m.y * (0.6 - abs(dx + 0.46 * m.z) / m.z * 1.4));
      }
      h += tooth * (peak(az, 120.0, seed) - 0.55) * smoothstep(0.0, 0.1, h);
      if (d.y > h) continue;
      float deep = (m.y - d.y) / m.y;
      float fan = dx / (m.z * (deep + 0.16)) + 0.3 * peak(fract(deep * 0.5), 9.0, seed);
      float cell = floor(fan * 6.5);
      float tilt = ROLL(cell + 1.0, seed) - ROLL(cell, seed);
      float side = dx - m.z * 0.16 * (peak(fract(deep), 7.0, seed + 2.0) - 0.4) > 0.0 ? 1.0 : -1.0;
      float n = clamp(side * 0.55 + tilt * 0.9, -1.0, 1.0);
      float lit = clamp(0.46 - 0.3 * cos(sunWay - m.x) + 0.55 * n * sin(sunWay - m.x) + 0.3 * tilt, 0.0, 1.0);
      float edge = m.w + 0.075 * (ROLL(cell, seed + 5.0) - 0.4) + 0.03 * (peak(az, 210.0, seed) - 0.5);
      float cap = smoothstep(edge - 0.004, edge + 0.004, d.y);
      vec3 hue = mix(mix(rockDark, rockLit, lit), mix(snowDark, snowLit, lit), cap);
      col = mix(uFog, hue, smoothstep(0.02, 0.24, d.y) * 0.82 + 0.1);
    }
    // Wooded foothills.
    float front = 0.03 + 0.055 * peak(az, 26.0, 8.0) + 0.007 * peak(az, 420.0, 3.0);
    if (d.y < front) {
      vec3 firs = mix(vec3(0.06, 0.2, 0.17), uHorizon, 0.24) * dim;
      col = mix(uFog, firs, smoothstep(-0.02, 0.11, d.y) * 0.8);
    }
  }
`

export const sky: Theme['sky'] = { laps, horizon }
