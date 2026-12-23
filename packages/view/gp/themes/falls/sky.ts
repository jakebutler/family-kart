import type { LapSky } from '../../sky'
import type { Theme } from '../../theme'

/** A bright morning, a mountain shower, then the last lap at sunset. */
const laps: LapSky[] = [
  {
    zenith: '#2f86d8',
    horizon: '#c4ecf4',
    fog: '#b4deea',
    near: 60,
    far: 225,
    sun: '#fff0cc',
    hemiSky: '#e4f4ff',
    hemiGround: '#8fa86a',
    at: [232, 38],
    cloud: '#ffffff',
    cover: 0.5,
    rain: 0,
    sunPower: 2.5,
    hemiPower: 1.75,
  },
  {
    zenith: '#51708c',
    horizon: '#b3c8cc',
    fog: '#a3bcc2',
    near: 26,
    far: 165,
    sun: '#e2ecf0',
    hemiSky: '#d5e4ea',
    hemiGround: '#758a80',
    at: [232, 46],
    cloud: '#dbe6ea',
    cover: 0.78,
    rain: 1,
    sunPower: 1.35,
    hemiPower: 1.95,
  },
  {
    zenith: '#4c3b8f',
    horizon: '#ffc185',
    fog: '#f0ac86',
    near: 40,
    far: 200,
    sun: '#ffcf96',
    hemiSky: '#ffd6bd',
    hemiGround: '#7a5a78',
    at: [250, 13],
    cloud: '#ffb3a0',
    cover: 0.46,
    rain: 0,
    sunPower: 2.55,
    hemiPower: 1.6,
  },
]

const horizon = `
  // The Cascades, then Mount Si standing over the valley.
  float far = 0.035 + 0.075 * peak(az, 34.0, 1.0) + 0.02 * peak(az, 90.0, 5.0);
  float si = az * 6.2831853 - 3.1415927 - 1.02;
  si = atan(sin(si), cos(si));
  float crag = 0.27 - abs(si) * (si < 0.0 ? 0.75 : 0.42) + 0.035 * (peak(az, 60.0, 9.0) - 0.5);
  crag = max(crag, 0.2 - abs(si - 0.34) * 0.8 + 0.03 * (peak(az, 74.0, 3.0) - 0.5));
  float front = max(0.018 + 0.045 * peak(az, 22.0, 8.0), crag);
  if (d.y < far) {
    float snow = smoothstep(far - 0.03, far - 0.022, d.y + 0.012 * peak(az, 120.0, 2.0)) * step(0.075, far);
    vec3 rock = mix(uZenith, uHorizon, 0.55);
    col = mix(rock, vec3(0.96, 0.98, 1.0) * mix(vec3(1.0), vec3(0.16, 0.22, 0.42), uNight), snow * 0.8);
    col = mix(uFog, col, smoothstep(-0.01, 0.09, d.y));
  }
  if (d.y < front) {
    float facet = peak(az, 150.0, 4.0);
    float snow = step(0.17, front) * smoothstep(0.17, 0.176, d.y + 0.05 * (facet - 0.5));
    vec3 rock = mix(uZenith * 0.55 + vec3(0.03, 0.07, 0.06), uHorizon, 0.22) * (0.86 + 0.28 * facet);
    col = mix(rock, vec3(0.97, 0.99, 1.0) * mix(vec3(1.0), vec3(0.16, 0.22, 0.42), uNight) * (0.86 + 0.16 * facet), snow);
    col = mix(uFog, col, smoothstep(-0.02, 0.13, d.y));
  }
`

export const sky: Theme['sky'] = { laps, horizon }
