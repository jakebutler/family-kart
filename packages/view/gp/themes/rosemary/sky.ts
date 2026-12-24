import { SKIES } from '../../skies'
import type { LapSky } from '../../sky'
import type { Theme } from '../../theme'
import { ease } from '../../mesh'
import { R } from './layout'

/** Christmas morning, a golden afternoon, and an evening full of lamps. */
const laps: LapSky[] = [
  {
    ...SKIES.noon,
    zenith: '#3a97e0',
    horizon: '#e4f1ea',
    fog: '#cfe4e0',
    near: 80,
    far: 300,
    // Low enough for the long shadows of a morning.
    at: [112, 31],
    hemiGround: '#a3a878',
    sunPower: 2.7,
  },
  {
    ...SKIES.sunset,
    zenith: '#4a86d0',
    horizon: '#ffe0a6',
    fog: '#f4d6a4',
    near: 80,
    far: 290,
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
    near: 60,
    far: 280,
    hemiSky: '#8494e0',
    hemiGround: '#4c4a78',
    hemiPower: 1.15,
    at: [300, 36],
  },
]

/** Lamps, a fire and dust in the light: indoors it is always Christmas. */
const indoors = (lap: number): Partial<LapSky> => ({
  fog: ['#f7e2b8', '#f6d49c', '#6a4a52'][lap - 1],
  near: 40,
  far: 190,
  hemiSky: ['#fff0d2', '#ffe3b8', '#c79a86'][lap - 1],
  hemiGround: ['#c99a66', '#c08a54', '#6e4a3c'][lap - 1],
  hemiPower: [3.4, 3.2, 1.7][lap - 1],
  lamps: 1,
  dust: 5,
  rain: 0,
  bloom: 1.2,
  saturation: 1.14,
})
/** Green light under the grass, and a haze that makes it large. */
const jungle = (lap: number): Partial<LapSky> => ({
  fog: ['#cfe6a8', '#f0d890', '#2c4a5c'][lap - 1],
  near: 18,
  far: 120,
  dust: 3,
  saturation: 1.16,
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

const horizon = `
  // Golden hills with rows of vines, and one far, dark ridge.
  float range = 0.06 + 0.07 * peak(az, 17.0, 3.0) + 0.02 * peak(az, 70.0, 5.0);
  float hill = 0.02 + 0.055 * peak(az, 21.0, 8.0);
  hill = max(hill, 0.02 + 0.05 * (0.5 + 0.5 * sin(az * 44.0)) * peak(az, 9.0, 2.0));
  if (d.y < range) {
    float facet = peak(az, 110.0, 4.0);
    // No snow: from here it would be a white stripe in the sky.
    vec3 rock = mix(uZenith, uHorizon, 0.42) * (0.74 + 0.16 * facet);
    col = mix(uFog, rock, smoothstep(-0.01, 0.07, d.y));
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

export const sky: Theme['sky'] = {
  laps,
  horizon,
  places: [
    { s0: 0, s1: R.duct[1], ease: 10, air: indoors, share: indoorsAt },
    { s0: R.pipe[0], s1: R.pipe[1], ease: 14, air: drain },
    { s0: R.pipe[1], s1: R.lawn[1], ease: 14, air: jungle },
  ],
}
