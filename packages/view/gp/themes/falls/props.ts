import { balloon, fan, gable, LAMP, windows } from '../../kit'
import { type Bag, hash, KIND } from '../../mesh'
import type { Stage } from '../../stage'
import type { Clearing } from '../../theme'
import { bridge } from './bridge'
import { mill } from './mill'
import { street } from './street'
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
  { s: 720, lat: -36, r: 19 },
  { s: 742, lat: -36, r: 14 },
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

function lodge(b: Bag, far: boolean) {
  b.kind = KIND.rock
  b.box('#8a7d80', 0, 0.2, 0, 27, 4.4, 13)
  b.kind = KIND.plain
  b.box('#c27a46', 0, 5, 0, 26, 5.4, 12)
  b.box('#f2dfb8', 0, 7.9, 0, 26.6, 0.5, 12.6)
  b.foot = 1
  gable(b, '#3b6a56', 7.8, 28.4, 14, 5.4)
  b.foot = 0.8
  // A cross gable over the entrance.
  b.box('#c27a46', 0, 8.4, 4, 8, 4.6, 6)
  for (const s of [-1, 1])
    b.box('#2f5a48', s * 2.6, 12, 3.6, 6.4, 0.34, 8.4, { z: -s * 0.74 })
  b.kind = KIND.rock
  b.box('#7b7078', 9.4, 9.6, -2, 2.1, 9, 2.1)
  b.box('#7b7078', -9.4, 9, -2, 1.7, 7.6, 1.7)
  b.kind = KIND.plain
  windows(b, -10.8, -4.6, 5.2, 6.02, far ? 1 : 3, far ? 6 : 1.7, 2.2)
  windows(b, 4.6, 10.8, 5.2, 6.02, far ? 1 : 3, far ? 6 : 1.7, 2.2)
  b.glow = 0.6
  b.box(LAMP, 0, 5, 7.05, 4.6, 5.2, 0.12)
  b.glow = 0
  if (far) return
  b.kind = KIND.wood
  b.box('#c98d52', 0, 2.5, 9, 27, 0.3, 5.4)
  for (let i = 0; i < 10; i++)
    b.box('#8f5a33', -13 + i * 2.9, 3.1, 11.6, 0.2, 1.2, 0.2)
  b.box('#d9a05f', 0, 3.7, 11.6, 27, 0.18, 0.24)
  b.kind = KIND.plain
}

function engineWreck(b: Bag) {
  b.wet = 1
  b.kind = KIND.rock
  b.tube('#5b7268', 0, 1.6, -3.4, 1.15, 0, 1.9, 2, 1.15, 9)
  b.box('#6a5a4c', 0, 2.1, 3.1, 2.7, 3, 2.4)
  b.box('#4c5f58', 0, 0.55, -0.2, 2.2, 0.7, 7.4)
  b.tube('#5b7268', 0, 2.6, -2.5, 0.34, 0, 4, -2.7, 0.46, 7)
  for (const x of [-1.2, 1.2])
    for (const z of [-2.2, 0, 2.2])
      b.tube('#7a5a44', x - 0.12, 0.6, z, 0.72, x + 0.12, 0.6, z, 0.72, 8)
  b.wet = 0
  b.kind = KIND.plain
}

function chest(b: Bag) {
  b.wet = 1
  b.kind = KIND.wood
  b.box('#9c6240', 0, 0.5, 0, 1.9, 1, 1.2)
  b.box('#8a5232', 0, 1.35, -0.75, 1.9, 0.3, 1.2, { x: -0.9 })
  b.kind = KIND.plain
  b.wet = 0
  b.glow = 0.7
  b.lump('#ffc531', 0, 1, 0, 0.8, 0.4, 0.45, 3)
  b.glow = 0
}

export function build(stage: Stage) {
  const { track, land, plot, signs } = stage
  const site = stage.site.bind(stage)
  const stand0 = stage.stand.bind(stage)
  const letter = stage.letter.bind(stage)
  const over = stage.over.bind(stage)

  street(stage)
  woodland(stage)
  bridge(stage)
  mill(stage)
  valley(stage)
  let at = site(0, 0)

  over(0, 'FALLS GP', 'check', 7.2, 13, 2.7, '#e5382f')
  over(646, 'GLIDER LEAP', 'neon', 8.2, 12, 2.5, '#5b3a8f')
  over(176, 'TIMBER RUN', 'wood', 7, 10, 2.1, '#8a5232')

  // Groups at the fences.
  for (const [s, lat, many] of [
    [30, -14, 6],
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

  // The lodge keeps watch from the rim beside the falls.
  at = site(742, -36, 37)
  stand0(at, lodge)
  letter(at, 'SALISH LODGE', 9.4, 7.2, 5.4, 1.3)
  // A viewpoint on the other rim.
  at = site(716, 24, 26.4)
  stand0(at, (b, far) => {
    b.kind = KIND.wood
    b.box('#c98d52', 0, 0, 0, 13, 0.4, 5)
    for (const x of [-6, -2, 2, 6]) b.box('#7d5233', x, -2.4, 1.8, 0.4, 5, 0.4)
    b.box('#d9a05f', 0, 1.15, 2.3, 13, 0.2, 0.2)
    b.kind = KIND.plain
    for (let k = 0; k < 7; k++)
      fan(b, -5 + k * 1.7, 0.2, 0.9 + (k % 2) * 0.5, 700 + k, far)
  })

  // On the river bed.
  const wreck = track.samples[422]
  plot
    .at(wreck.s)[0]
    .place(
      wreck.x - wreck.nx * 11,
      wreck.y,
      wreck.z - wreck.nz * 11,
      wreck.yaw + 0.5,
      1.15,
      0.1,
    )
  engineWreck(plot.at(wreck.s)[0])
  plot.at(wreck.s)[0].home()
  for (const [s, lat] of [
    [778, -13],
    [876, 9],
    [918, -9],
  ]) {
    const p = track.samples[s / 2]
    const b = plot.at(s)[0]
    b.place(p.x - p.nx * lat, p.y, p.z - p.nz * lat, p.yaw + s)
    chest(b)
    b.home()
  }

  for (const [s, lat, up, k] of [
    [1106, 58, 24, 0],
    [610, -62, 58, 1],
    [430, 74, 30, 1],
  ]) {
    at = site(s, lat)
    stand0({ ...at, y: at.y + up }, (b, far) => balloon(b, far, k))
  }
}
