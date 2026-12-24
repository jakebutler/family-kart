import { balloon, fan } from '../../kit'
import { type Bag, hash, KIND } from '../../mesh'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import type { Clearing } from '../../theme'
import { bridge } from './bridge'
import { clings } from './basalt'
import { crags } from './crag'
import { gorge } from './gorge'
import { mill } from './mill'
import { riverbed } from './riverbed'
import { street } from './street'
import { trail } from './trail'
import { valley } from './valley'
import { woodland } from './woodland'

/** Keeps the trees off every building. */
export const CLEARINGS: Clearing[] = [
  { s: 20, lat: -29, r: 17 },
  { s: 1184, lat: -21, r: 12 },
  { s: 1184, lat: 21, r: 12 },
  { s: 6, lat: 21, r: 12 },
  { s: 46, lat: 33, r: 17 },
  { s: 84, lat: -20, r: 7 },
  { s: 66, lat: -34, r: 16 },
  { s: 66, lat: 34, r: 16 },
  { s: 116, lat: -22, r: 9 },
  { s: 126, lat: -22, r: 9 },
  { s: 136, lat: -22, r: 9 },
  { s: 146, lat: -22, r: 9 },
  { s: 156, lat: -22, r: 9 },
  { s: 206, lat: -19, r: 8 },
  { s: 296, lat: 21, r: 6 },
  { s: 652, lat: 17, r: 8 },
  { s: 790, lat: -34, r: 20 },
  { s: 812, lat: -34, r: 20 },
  { s: 1040, lat: 22, r: 12 },
  { s: 1130, lat: 24, r: 16 },
  { s: 1150, lat: 24, r: 16 },
  { s: 1168, lat: 24, r: 16 },
  { s: 1130, lat: -22, r: 13 },
  { s: 1150, lat: -22, r: 13 },
  { s: 1168, lat: -22, r: 13 },
]

function logPile(b: Bag, far: boolean) {
  b.kind = KIND.wood
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4 - j; i++) {
      const x = 1.06 * (i + j * 0.5 - 1.5)
      const y = 0.5 + j * 0.9
      b.tube(
        j % 2 ? '#8a5232' : '#9c6240',
        x,
        y,
        -3.4,
        0.52,
        x,
        y,
        3.4,
        0.5,
        far ? 5 : 8,
      )
      if (!far) b.tube('#e2b77e', x, y, 3.38, 0.42, x, y, 3.44, 0.42, 7)
    }
  b.kind = KIND.plain
}

export function* build(stage: Stage): Steps<void> {
  const { plot } = stage
  const site = stage.site.bind(stage)
  const stand0 = stage.stand.bind(stage)
  const letter = stage.letter.bind(stage)
  const over = stage.over.bind(stage)

  yield* crags(stage)
  yield* clings(stage)
  yield* street(stage)
  yield* woodland(stage)
  yield* bridge(stage)
  yield* gorge(stage)
  yield* mill(stage)
  yield* valley(stage)
  let at = site(0, 0)

  over(0, 'FALLS GP', 'check', 7.2, 13, 2.7, '#e5382f')
  over(646, 'GLIDER LEAP', 'neon', 8.2, 12, 2.5, '#5b3a8f')
  over(176, 'TIMBER RUN', 'wood', 7, 10, 2.1, '#8a5232')

  // Groups at the fences.
  for (const [s, lat, many] of [
    [15, 13.8, 7],
    [108, -13.4, 5],
    [160, -13.2, 5],
    [398, -13, 4],
  ])
    for (let k = 0; k < many; k++) {
      const q = site(s + (k - many / 2) * 2, lat + (hash(k + s) - 0.5))
      plot.at(q.s).forEach((b, level) => {
        b.place(q.x, Math.max(q.y, q.p.y - 0.5), q.z, q.yaw)
        fan(b, 0, 0, 0, s + k * 3, level === 1)
        b.home()
      })
    }

  stand0(site(206, -19), logPile, 1, Math.PI / 2)
  stand0(site(346, 17), logPile, 0.9, Math.PI / 2)

  yield* riverbed(stage)
  yield* trail(stage)
  for (const [s, lat, up, k] of [
    [1106, 58, 24, 0],
    [610, -62, 58, 1],
    [430, 74, 30, 1],
  ]) {
    at = site(s, lat)
    stand0({ ...at, y: at.y + up }, (b, far) => balloon(b, far, k))
  }
}
