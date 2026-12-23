import { SKIES } from '../../skies'
import type { LapSky } from '../../sky'
import type { Theme } from '../../theme'

/** Marine haze that burns off, a long gold evening, then a night flight. */
const laps: LapSky[] = [
  {
    ...SKIES.noon,
    zenith: '#3f93dc',
    horizon: '#dff0f3',
    fog: '#cfe4ea',
    near: 60,
    far: 290,
    sun: '#fff1d2',
    hemiSky: '#eef6fa',
    hemiGround: '#b7ab86',
    at: [152, 46],
    cover: 0.46,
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
    hemiPower: 1.15,
  },
]

export const sky: Theme['sky'] = { laps, horizon: '' }
