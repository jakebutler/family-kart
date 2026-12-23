import type { LapSky } from '../../sky'
import type { Theme } from '../../theme'

/** Marine haze that burns off, a long gold evening, then a night flight. */
const laps: LapSky[] = [
  {
    zenith: '#4a97d6',
    horizon: '#e3eef0',
    fog: '#d3e3e6',
    near: 46,
    far: 250,
    sun: '#fff3d6',
    hemiSky: '#eef6fa',
    hemiGround: '#b7ab86',
    at: [140, 46],
    cloud: '#ffffff',
    cover: 0.52,
    rain: 0,
    sunPower: 2.3,
    hemiPower: 1.85,
  },
  {
    zenith: '#3f6fb5',
    horizon: '#ffd08a',
    fog: '#f6c48c',
    near: 70,
    far: 300,
    sun: '#ffc474',
    hemiSky: '#ffe2bd',
    hemiGround: '#a4805f',
    at: [262, 14],
    cloud: '#ffcfa0',
    cover: 0.44,
    rain: 0,
    sunPower: 2.8,
    hemiPower: 1.6,
  },
  {
    zenith: '#0c1440',
    horizon: '#3b4a8f',
    fog: '#26346f',
    near: 60,
    far: 300,
    sun: '#a9c1ff',
    hemiSky: '#8fa6ee',
    hemiGround: '#4a4a7c',
    at: [215, 40],
    cloud: '#55639f',
    cover: 0.4,
    rain: 0,
    sunPower: 1.05,
    hemiPower: 1.5,
  },
]

export const sky: Theme['sky'] = { laps, horizon: '' }
