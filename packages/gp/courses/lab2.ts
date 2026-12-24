import { crateRow, crates } from '../crates'
import { goalsOf, looseBalls } from '../loose'
import { hazards } from '../mobs'
import { GP_ZONE } from '../types'
import { buildPlan, coinRows, pad, PLAIN, type Attr } from './kit'

/**
 * Trial ground: a marble run in balls, a cannon up to a stretch with little
 * gravity, a pitch with loose balls, and a pinball table.
 */

const LAP = 1420
export const RUN = { s0: 96, s1: 470 }
export const SHOT = { s0: 520, s1: 720 }
export const ORBIT = { s0: 745, s1: 965 }
export const PITCH = { s0: 1010, s1: 1130 }
export const TABLE = { s0: 1170, s1: 1330 }

const { coins, row } = coinRows()
row(5, 30, 6, () => -2)
row(8, 130, 5, (i) => Math.sin(i / 2) * 5)
row(6, 250, 5, () => 0)
row(6, 420, 5, (i) => Math.sin(i / 1.6) * 6)
row(6, 780, 6, () => 3)
row(6, 880, 6, () => -3)
row(6, 1140, 5, () => 0)
row(5, 1370, 6, () => 2)

function attr(s: number): Attr {
  if (s >= SHOT.s0 + 4 && s <= SHOT.s1 - 6)
    return { ...PLAIN, zones: GP_ZONE.fall, wall: 'none' }
  if (s >= RUN.s0 && s <= RUN.s1)
    return { ...PLAIN, leftShoulder: 0, rightShoulder: 0 }
  return PLAIN
}

export const lab2Course = buildPlan({
  key: 'lab2',
  name: 'Lab two',
  lap: LAP,
  legs: [
    { len: 128 },
    { r: 52, deg: 85 },
    { len: 12 },
    { r: 38, deg: -75 },
    { len: 46 },
    { r: 42, deg: 95 },
    { len: 8 },
    { r: 40, deg: -60 },
    { len: 50 },
    { r: 46, deg: 60 },
    { len: 250, flex: true },
    { r: 52, deg: 75 },
    { len: 90, flex: true },
    { r: 50, deg: 80 },
    { len: 170 },
    { r: 55, deg: 40 },
    { len: 190 },
    { r: 60, deg: 60 },
    { len: 40 },
  ],
  y: [
    [0, 52],
    [100, 52],
    [140, 45],
    [215, 36],
    [262, 26],
    [330, 18],
    [380, 14],
    [398, 14],
    [404, 11],
    [470, 5],
    [520, 5],
    [724, 58],
    [970, 58],
    [1010, 55],
    [1130, 55],
    [1170, 58],
    [1330, 52],
    [LAP, 52],
  ],
  soft: [
    [0, 9],
    [390, 6],
    [398, 1.5],
    [408, 3],
    [430, 9],
    [510, 5],
    [530, 2],
    [715, 2],
    [735, 6],
    [LAP, 9],
  ],
  left: [
    [0, 9],
    [100, 9],
    [116, 8],
    [235, 8],
    [250, 12],
    [300, 12],
    [320, 8],
    [470, 8],
    [500, 7],
    [520, 7],
    [724, 9],
    [1005, 9],
    [1020, 13],
    [1125, 13],
    [1140, 9],
    [1165, 10],
    [1330, 10],
    [LAP, 9],
  ],
  right: [
    [0, 9],
    [100, 9],
    [116, 8],
    [235, 8],
    [250, 12],
    [300, 12],
    [320, 8],
    [470, 8],
    [500, 7],
    [520, 7],
    [724, 9],
    [1005, 9],
    [1020, 13],
    [1125, 13],
    [1140, 9],
    [1165, 10],
    [1330, 10],
    [LAP, 9],
  ],
  attr,
  flat: (s) => s > RUN.s0 - 10 && s < RUN.s1 + 10,
  fittings: {
    rides: [
      { kind: 'ball', ...RUN },
      {
        kind: 'trough',
        s0: 104,
        s1: 246,
        left: [
          [104, 2.6],
          [150, 6],
          [190, 5],
          [225, 3],
        ],
        right: [
          [104, 2.6],
          [150, 3],
          [195, 6.5],
          [225, 5],
        ],
      },
      { kind: 'trough', s0: 306, s1: 466, left: 5.5, right: 5.5, flat: 1 },
      {
        kind: 'cannon',
        ...SHOT,
        seconds: 3.4,
        up: 26,
        hold: 0.45,
        style: 'tumble',
        rings: [
          [0.35, -3],
          [0.35, 4, 1.7, 3],
          [0.55, 2],
          [0.75, 0],
        ],
        debris: [
          { u: 0.46, lat: 0, r: 1.3, sway: 4, every: 3, look: 'rock' },
          { u: 0.66, lat: -2, r: 1.3, look: 'rock', lap0: 2 },
        ],
      },
      { kind: 'gravity', ...ORBIT, g: 0.3 },
    ],
    small: [{ s0: 1385, s1: 60 }],
    crates: crates([
      ...crateRow(178, 1, 4),
      ...crateRow(342, -2, 3),
      ...crateRow(346, 3, 3),
      ...crateRow(436, 0, 5),
    ]),
    balls: looseBalls(
      [-6, 0, 6].map((lateral, i) => ({
        s: 1052 + (i % 2) * 8,
        lateral,
        s0: PITCH.s0 + 4,
        s1: PITCH.s1,
      })),
    ),
    goals: goalsOf([
      { s: 1098, lateral: -7, wide: 8, keeper: 'keeper' },
      { s: 1098, lateral: 7, wide: 8, keeper: 'keeper' },
    ]),
    ramps: [
      { s: 388, length: 7, vy: 7 },
      { s: 790, length: 7, vy: 11 },
      { s: 880, length: 7, vy: 9 },
    ],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [pad(500, -3), pad(500, 3), pad(990, 0)],
    water: [],
    falls: [],
    boxes: [
      { id: 0, s: 60, lanes: [-5, -1.7, 1.7, 5] },
      { id: 1, s: 494, lanes: [-4, 0, 4] },
      { id: 2, s: 985, lanes: [-5, -1.7, 1.7, 5] },
    ],
    coins,
    checkpoints: [
      { s: 0, kind: 'arm' },
      { s: 340, kind: 'split' },
      { s: 740, kind: 'split' },
      { s: 1150, kind: 'split' },
      { s: 0, kind: 'lap' },
    ],
    hazards: hazards([
      { kind: 'bumper', look: 'post', s: 150, lat: -2.5, r: 0.9, power: 7 },
      { kind: 'bumper', look: 'post', s: 326, lat: 3, r: 0.9, power: 7 },
      { kind: 'bumper', s: 1200, lat: -3.5 },
      { kind: 'bumper', s: 1200, lat: 3.5 },
      { kind: 'bumper', s: 1212, lat: 0 },
      { kind: 'flipper', s: 1236, lat: -10.5, side: -1 },
      { kind: 'flipper', s: 1236, lat: 10.5, side: 1 },
      { kind: 'bumper', s: 1266, lat: 0, wide: 9, every: 4 },
      { kind: 'bumper', s: 1282, lat: -5 },
      { kind: 'bumper', s: 1282, lat: 5 },
      {
        kind: 'flipper',
        s: 1306,
        lat: -10.5,
        side: -1,
        every: 1.4,
        len: 7,
        look: 'longflipper',
      },
      {
        kind: 'flipper',
        s: 1306,
        lat: 10.5,
        side: 1,
        every: 1.4,
        len: 7,
        look: 'longflipper',
      },
    ]),
    decks: [],
    blocks: [
      { s0: 248, s1: 306, lat0: -4.6, lat1: -3.4, look: 'divider', top: 60 },
      { s0: 248, s1: 306, lat0: 3.4, lat1: 4.6, look: 'divider', top: 60 },
    ],
    currents: [],
    air: [],
    sections: [
      { key: 'grid', name: 'Grid', s0: 0, s1: RUN.s0 },
      { key: 'run', name: 'Marble run', s0: RUN.s0, s1: RUN.s1 },
      { key: 'shot', name: 'Cannon', s0: RUN.s1, s1: SHOT.s1 },
      { key: 'orbit', name: 'Orbit', s0: SHOT.s1, s1: PITCH.s0 },
      { key: 'pitch', name: 'Pitch', s0: PITCH.s0, s1: PITCH.s1 },
      { key: 'table', name: 'Pinball', s0: PITCH.s1, s1: LAP },
    ],
  },
  tour: [{ s: 0, back: 20, side: 6, up: 8 }],
})
