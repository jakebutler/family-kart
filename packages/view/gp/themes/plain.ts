import { pick } from '../course'
import { hash, KIND } from '../mesh'
import { fir, maple } from '../plants'
import { RAILS } from '../rails'
import { Grove } from '../stage'
import type { Theme } from '../theme'

const CREAM = '#fff3dc'

/** Road, grass and trees: somewhere to start from. */
export function plain(key: string): Theme {
  return {
    key,
    land: { left: [], right: [] },
    tones: {
      grass: ['#4f9a3c', '#5aa843', '#458c38', '#67b34a'],
      woods: ['#2f7038', '#377d3d', '#2a6635', '#418a42'],
      rock: ['#7f747b', '#8a7d80', '#746a73', '#938685'],
      cliff: ['#93705c', '#a07a62', '#876554', '#ad8769'],
    },
    look: () => () => ({
      kind: KIND.road,
      paint: (p, u) =>
        Math.abs(u) < 0.42
          ? pick(['#565f70', '#525b6c'], p.i * 1.7 + u)
          : pick(['#626c7d', '#5d6778'], p.i * 2.3 + u),
      kerb: (p) =>
        Math.abs(p.bank) > 0.03 && Math.floor(p.s / 4) % 2 ? '#e5382f' : CREAM,
      line: '#ffe9b0',
      shoulder: (p, side) => pick(['#4f9a3c', '#5aa843'], p.i * 3 + side),
    }),
    rail: (_p, _side, i, bend) => (bend ? RAILS.arrows(i) : RAILS.party(i)),
    clearings: [],
    plant(stage) {
      const grove = new Grove(stage, [])
      const tree = (x: number, z: number, seed: number) => {
        const tall = 8 + hash(seed) * 6
        grove.take(x, z)
        stage.land.cast(x, z, 3, 4, 0.4)
        const { s } = stage.land.nearest(x, z).p
        stage.plot.at(s).forEach((b, level) => {
          b.place(x, stage.land.height(x, z), z, seed)
          if (hash(seed * 3) < 0.3) maple(b, tall * 0.7, 1, level === 1, seed)
          else fir(b, tall, tall * 0.28, 0, level === 1)
          b.home()
        })
      }
      grove.line({ density: () => 0.4, out: () => 8, tree })
      grove.wood({ count: 120, tree })
    },
    build(stage) {
      stage.over(0, 'START', 'check', 7.2, 13, 2.7, '#e5382f')
    },
    cast: () => ({ actors: [], pose() {} }),
    sky: {
      laps: [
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
      ],
      horizon: '',
    },
  }
}
