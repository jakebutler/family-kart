// The flume was mended by people who like toys: a stretch of it is a
// xylophone, and another one the table of a pinball machine.
import type { GpSample } from '../../../../gp/types'
import { sampleAt } from '../../course'
import { type Bag, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball } from '../../shapes'
import type { Stage } from '../../stage'
import { CREAM, ORANGE, RED, WHITE, YOLK } from './place'
import { across, BENDS, floorAt, skinAt, sweep } from './sweep'

const TAU = Math.PI * 2

/** Bars from low to high, three metres and a bit each. */
export const TUNE = { s0: 398, s1: 444, step: 3.2 }
export const NOTES = [
  '#e5533d',
  '#f5862a',
  '#ffc531',
  '#7cc24a',
  '#27a79c',
  '#2f86c9',
  '#7a63cf',
  '#e76fa0',
] as const
export const inTune = (s: number) => s >= TUNE.s0 && s < TUNE.s1
export const noteAt = (s: number) => Math.floor((s - TUNE.s0) / TUNE.step)

/** The table, between the crates and the three chutes. */
export const TABLE = { s0: 502, s1: 556 }
export const onTable = (s: number) => s >= TABLE.s0 && s < TABLE.s1
/** Where the tyres stand on it. */
export const TARGETS = [
  { s: 516, lat: -5, color: '#ff5a4a' },
  { s: 526, lat: 1.6, color: '#ffc531' },
  { s: 538, lat: -3.4, color: '#3fc7b8' },
] as const

function xylophone(stage: Stage) {
  const many = Math.round((TUNE.s1 - TUNE.s0) / TUNE.step)
  for (let i = 0; i < many; i++) {
    const s = TUNE.s0 + i * TUNE.step
    const wide = 0.94 - (i / many) * 0.3
    const long = TUNE.step - 0.42
    const line = (up: number) => (_: number, p: GpSample, far: boolean) =>
      [-wide, ...BENDS.filter((u) => Math.abs(u) < wide - 0.02), wide].map(
        (u) => {
          const lat = u * (u < 0 ? p.leftW : p.rightW)
          return [lat, skinAt(p, lat, far) + up] as const
        },
      )
    const c = NOTES[i % NOTES.length]
    // Its edges are a little lower, so that every bar catches the light.
    sweep(stage, s, s + long, line(0.05), () => c, {
      step: long,
      long,
      kind: KIND.gloss,
    })
    sweep(stage, s + 0.24, s + long - 0.24, line(0.1), () => c, {
      step: long,
      long,
      kind: KIND.gloss,
      glow: 0.12,
      near: true,
    })
    for (const at of [0.62, -0.62])
      across(stage, s + long / 2, (b, far, p) => {
        const lat = at * wide * (at < 0 ? p.leftW : p.rightW)
        b.kind = KIND.chrome
        ball(
          b,
          '#f2f6f7',
          lat,
          floorAt(p, lat) + 0.1,
          0,
          0.24,
          0.12,
          far ? 5 : 12,
          4,
        )
        b.kind = KIND.plain
      })
  }
}

/** A flat shape on the floor of the flume, point by point. */
export function paint(
  stage: Stage,
  s: number,
  lat: number,
  shape: readonly (readonly [side: number, on: number])[],
  color: string,
  up = 0.04,
  glow = 0,
  kind: number = KIND.gloss,
) {
  const at = (b: Bag, side: number, on: number, far: boolean) => {
    const p = sampleAt(stage.track, s + on)
    const x = lat + side
    return b.vert(
      p.x - p.nx * x,
      p.y - p.ny * x + skinAt(p, x, far) + up,
      p.z - p.nz * x,
      c,
    )
  }
  const c = ink(color)
  for (const [level, b] of stage.plot.at(s).entries()) {
    const far = level === 1
    b.kind = kind
    b.glow = glow
    const mid = at(b, 0, 0, far)
    for (let i = 0; i < shape.length; i++) {
      const [q, r] = [shape[i], shape[(i + 1) % shape.length]]
      b.tri(mid, at(b, r[0], r[1], far), at(b, q[0], q[1], far))
    }
    b.glow = 0
    b.kind = KIND.plain
  }
}

const round = (r: number, n = 28) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU
    return [Math.cos(a) * r, -Math.sin(a) * r] as const
  })
const star = (r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU + Math.PI / 2
    const q = i % 2 ? r * 0.46 : r
    return [Math.cos(a) * q, Math.sin(a) * q] as const
  }).reverse()

function table(stage: Stage) {
  for (const { s, lat, color } of TARGETS) {
    disc(stage, s, lat, [0.1, 1, 2, 2.7, 3], 36, (i, k) =>
      i === 2 ? color : i === 1 && k % 6 < 3 ? YOLK : CREAM,
    )
    // Lamps in a ring round each of them.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      paint(
        stage,
        s + Math.sin(a) * 2.35,
        lat + Math.cos(a) * 2.35,
        round(0.2, 8),
        '#fff6c8',
        0.075,
        1,
      )
    }
  }
  for (const [s, lat, r] of [
    [508, 4.4, 1.2],
    [512, 1, 0.8],
    [521, 6.6, 1],
    [521, -1.6, 0.8],
    [532, 5.4, 1.4],
    [533, -7.6, 1],
    [545, 2.6, 1.1],
    [546, -7, 0.8],
    [506, -4, 0.9],
  ])
    paint(stage, s, lat, star(r), YOLK, 0.05, 0.25)
  // Arrows of light into each of the chutes.
  for (const [lat, color] of [
    [-8.2, YOLK],
    [0, '#7ff0d8'],
    [8.4, '#ff7a5a'],
  ] as const)
    for (let i = 0; i < 3; i++) {
      const w = 1.5
      const s = 547 + i * 3
      const x = lat * (0.8 + i * 0.09)
      paint(
        stage,
        s,
        x,
        [
          [0, 1.5],
          [w, 0],
          [w, -0.9],
          [0, 0.6],
          [-w, -0.9],
          [-w, 0],
        ],
        color,
        0.05,
        0.8,
      )
    }
}

/** A round picture on the floor, drawn as rings of small tiles. */
export function disc(
  stage: Stage,
  s: number,
  lat: number,
  rings: readonly number[],
  n: number,
  tone: (ring: number, k: number) => string,
  kind: number = KIND.gloss,
) {
  const [near, away] = stage.plot.at(s)
  for (const b of [near, away]) {
    b.kind = kind
    const by = b === near ? 1 : 2
    for (let i = 0; i + 1 < rings.length; i++)
      for (let k = 0; k < n; k += by) {
        const c = ink(tone(i, k))
        const at = (r: number, j: number) => {
          const a = (j / n) * TAU
          const x = lat + Math.cos(a) * r
          const p = sampleAt(stage.track, s + Math.sin(a) * r)
          return b.vert(
            p.x - p.nx * x,
            p.y - p.ny * x + skinAt(p, x, b === away) + 0.05,
            p.z - p.nz * x,
            c,
          )
        }
        b.quad(
          at(rings[i], k),
          at(rings[i + 1], k),
          at(rings[i], k + by),
          at(rings[i + 1], k + by),
        )
      }
    b.kind = KIND.plain
  }
}

/** Slices of orange, painted on the walls of the half-pipe. */
function murals(stage: Stage) {
  for (const [s, lat, r] of [
    [643, 6.4, 2.9],
    [652, -5.6, 3.2],
    [661, 5.4, 2.6],
    [669, -5.2, 2.8],
  ])
    disc(
      stage,
      s,
      lat,
      [0.02, 0.14, 0.3, 0.55, 0.8, 0.9, 1].map((u) => u * r),
      50,
      (i, k) =>
        i === 5
          ? '#ff8a1e'
          : i === 0 || i === 4 || k % 5 === 0
            ? '#fff1cf'
            : Math.floor(k / 5) % 2
              ? '#ffa62e'
              : '#ffb648',
    )
}

export function* toys(stage: Stage) {
  xylophone(stage)
  yield 'xylophone'
  table(stage)
  yield 'table'
  murals(stage)
  yield 'murals'
}

/** A mallet as long as a car. It stands at the lip and swings down. */
export function mallet(color: string) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    joint(root, 0, 0, 0, (b) => {
      b.kind = KIND.steel
      b.box('#3a4152', 0, -0.4, 0, 0.9, 1.4, 0.9)
      b.kind = KIND.gloss
      b.tube(RED, 0, 0.3, -0.7, 0.42, 0, 0.3, 0.7, 0.42, far ? 6 : 16)
      b.kind = KIND.plain
    })
    joint(root, 0, 0.3, 0, (b) => {
      b.kind = KIND.wood
      b.tube('#e2b676', 0, 0, 0, 0.13, -4.6, 0, 0, 0.1, far ? 4 : 10)
      b.kind = KIND.gloss
      ball(b, color, -4.9, 0, 0, 0.85, 0.85, far ? 8 : 22, far ? 5 : 12)
      b.kind = KIND.rubber
      b.tube(WHITE, -4.5, 0, 0, 0.5, -4.2, 0, 0, 0.3, far ? 6 : 16)
      b.kind = KIND.plain
    }).name = 'arm'
    return root
  }
}
export const MALLETS = [
  { s: 405, side: 1, color: ORANGE },
  { s: 414, side: -1, color: '#2f86c9' },
  { s: 425, side: 1, color: '#7cc24a' },
  { s: 435, side: -1, color: '#e76fa0' },
] as const
