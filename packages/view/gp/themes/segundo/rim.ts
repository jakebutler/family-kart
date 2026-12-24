// Who lives on the great wheel: neighbours, gardens and washing beside the road
// that goes round it, all with their heads outwards.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { PLANTS } from '../../foliage'
import { onMag } from '../../mag'
import { type Bag, hash, KIND } from '../../mesh'
import { person } from '../../people'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { umbrella } from '../../town'
import { C } from './draw'
import { tank } from './orbit'

type Pen = (b: Bag, far: boolean, i: number) => void

/** A deck with a kerb, on struts from the side of the rim. The road is at -x. */
function deck(b: Bag, far: boolean, tone: string) {
  b.kind = KIND.metal
  b.box('#c3ccd7', 0, -0.35, 0, 5.4, 0.5, 7)
  b.kind = KIND.gloss
  b.box(tone, 2.62, 0.05, 0, 0.26, 0.4, 7)
  for (const s of [-1, 1]) b.box(tone, 0, 0.05, s * 3.4, 5.4, 0.4, 0.26)
  b.kind = KIND.steel
  for (const s of [-1, 1])
    b.tube(
      '#8b96a5',
      1.8,
      -0.5,
      s * 2.4,
      0.16,
      -3,
      -3.6,
      s * 2,
      0.16,
      far ? 5 : 10,
    )
  b.kind = KIND.plain
  b.glow = 1
  for (const s of [-1, 1])
    ball(b, '#ffe2a0', 2.6, 0.5, s * 3.4, 0.16, 0.16, 10, 6)
  b.glow = 0
}

/** Half a hoop over the deck, for what is under glass. */
function rib(b: Bag, far: boolean, r: number, turn: number) {
  const n = far ? 5 : 12
  const arc = Array.from({ length: n + 1 }, (_, i) => {
    const a = (Math.PI * i) / n
    const x = Math.cos(a) * r
    return [x * Math.cos(turn), Math.sin(a) * r, x * Math.sin(turn)] as const
  })
  pipe(b, '#f7f4ec', arc, 0.07, far ? 4 : 8)
}

/** A level ring. */
function band(
  b: Bag,
  far: boolean,
  color: string,
  y: number,
  r: number,
  wide: number,
  z = 0,
) {
  const n = far ? 10 : 28
  const round = Array.from({ length: n + 1 }, (_, i) => {
    const a = (Math.PI * 2 * i) / n
    return [Math.cos(a) * r, y, z + Math.sin(a) * r] as const
  })
  pipe(b, color, round, wide, far ? 4 : 8)
}

/** A garden under a glass bell: one palm, flowers, and somebody who waters. */
const garden: Pen = (b, far, i) => {
  deck(b, far, C.teal)
  b.kind = KIND.dirt
  lathe(
    b,
    (r) => (r < 2 ? '#f7f4ec' : '#6b4a34'),
    0,
    -0.1,
    0,
    [
      [2.5, 0],
      [2.6, 0.5],
      [2.4, 0.56],
      [0, 0.7],
    ],
    far ? 12 : 30,
  )
  b.kind = KIND.plain
  b.stamp(PLANTS.palm, { y: 0.4, size: 0.42, turn: i })
  for (let k = 0; k < 6; k++)
    b.stamp(k % 2 ? PLANTS.flowers : PLANTS.fern, {
      x: Math.cos(k * 1.05) * 1.7,
      y: 0.6,
      z: Math.sin(k * 1.05) * 1.7,
      size: 0.6,
      turn: k,
    })
  b.kind = KIND.gloss
  for (let k = 0; k < 4; k++) rib(b, far, 2.6, (k / 4) * Math.PI)
  band(b, far, C.teal, 1.7, 2, 0.08)
  ball(b, C.orange, 0, 2.7, 0, 0.3, 0.2, 14, 8)
  b.kind = KIND.plain
}

/** A neighbour in a deck chair, with a fish bowl on for the air. */
const sunny: Pen = (b, far, i) => {
  deck(b, far, C.orange)
  // The chair: a seat, a back that leans and somewhere for the feet.
  b.kind = KIND.fabric
  for (let k = 0; k < 6; k++) {
    const tone = k % 2 ? '#ffffff' : C.teal
    const x = -0.5 + k * 0.2
    b.box(tone, x, 0.6, -0.55, 0.2, 0.08, 1.5)
    b.box(tone, x, 1.12, 0.5, 0.2, 0.08, 1.3, { x: -0.95 })
  }
  b.kind = KIND.wood
  for (const s of [-0.66, 0.66]) {
    b.box('#a5673a', s, 0.6, -0.5, 0.09, 0.09, 1.7)
    b.box('#a5673a', s, 1.12, 0.5, 0.09, 0.09, 1.4, { x: -0.95 })
    for (const z of [-1.2, 0.2]) b.box('#a5673a', s, 0.3, z, 0.09, 0.6, 0.09)
  }
  b.kind = KIND.plain
  person(b, 31 + i * 7, { z: -0.1, y: 0.64, turn: Math.PI, sits: true })
  b.kind = KIND.gloss
  // Of the bowl on the head only the rims show.
  band(b, far, '#dff4ff', 1.32, 0.42, 0.045, -0.1)
  band(b, far, '#dff4ff', 2, 0.24, 0.03, -0.1)
  // Shade, although there is nothing overhead.
  umbrella(b, far, C.red, '#fff8ec', 1.7, 0.6, 3.4)
  b.kind = KIND.gloss
  b.box('#33b7ff', -1.5, 0.3, 1.2, 0.8, 0.6, 0.6)
  b.box('#ffffff', -1.5, 0.64, 1.2, 0.86, 0.12, 0.66)
  b.kind = KIND.plain
}

/** Mary's washing. It never hangs down, for there is no down. */
const washing: Pen = (b, far, i) => {
  deck(b, far, C.yellow)
  b.kind = KIND.gloss
  for (const s of [-1, 1]) {
    b.tube('#f7f4ec', 0.4, 0, s * 3, 0.09, 0.4, 3.4, s * 3, 0.07, 8)
    ball(b, C.red, 0.4, 3.5, s * 3, 0.16, 0.16, 10, 6)
  }
  b.tube('#fff3dc', 0.4, 3.1, -3, 0.03, 0.4, 3.1, 3, 0.03, 5)
  b.kind = KIND.fabric
  const tones = [C.red, '#ffffff', '#33b7ff', C.yellow, '#ff6fa0', C.teal]
  b.sway = 0.35
  for (let k = 0; k < 6; k++) {
    const z = -2.4 + k * 0.95
    const tone = tones[(k + i) % 6]
    b.phase = hash(k + i * 3)
    if (k % 3 === 0) {
      // A shirt.
      b.box(tone, 0.4, 2.5, z, 0.08, 1.1, 0.62)
      b.box(tone, 0.4, 2.86, z, 0.08, 0.3, 1.1)
    } else if (k % 3 === 1) {
      // Socks, one of them too few.
      b.box(tone, 0.4, 2.75, z, 0.08, 0.7, 0.2)
      b.box(tone, 0.4, 2.42, z + 0.1, 0.08, 0.2, 0.4)
    } else {
      // Trousers with legs apart.
      b.box(tone, 0.4, 2.9, z, 0.08, 0.36, 0.6)
      for (const s of [-1, 1])
        b.box(tone, 0.4, 2.35, z + s * 0.17, 0.08, 0.9, 0.25)
    }
  }
  b.sway = 0
  b.kind = KIND.gloss
  b.tube('#33b7ff', -1.2, 0, 1.6, 0.42, -1.2, 0.6, 1.6, 0.54, far ? 8 : 20)
  b.kind = KIND.plain
  person(b, 55 + i, { x: -1.2, z: 0.2, turn: 1.4, who: 'gran' })
}

/** Somebody's holiday home, docked for the week. */
const caravan: Pen = (b, far, i) => {
  deck(b, far, C.red)
  const from = b.pos.length
  tank(b, far, {
    z0: -3.2,
    z1: 3.2,
    r: 1.6,
    y: 1.9,
    stripe: i % 2 ? C.teal : C.orange,
  })
  b.rework(from, (v) => v.setX(v.x + 0.5))
  b.kind = KIND.gloss
  b.box('#7a5134', -1.02, 1.5, 0.4, 0.3, 2.2, 1.1)
  b.kind = KIND.fabric
  for (let k = 0; k < 8; k++)
    b.box(
      k % 2 ? '#ffffff' : C.orange,
      -1.7,
      2.95,
      -1.4 + k * 0.45,
      1.5,
      0.07,
      0.45,
      {
        z: 0.28,
      },
    )
  b.kind = KIND.plain
  b.glow = 0.9
  b.box('#ffe2a0', -1.06, 2.05, -1.6, 0.16, 0.7, 0.9)
  b.glow = 0
  person(b, 71 + i * 3, { x: -2, z: 1.7, turn: -1.3, who: 'dad' })
  b.stamp(PLANTS.flowers, { x: -1.7, y: 0.1, z: -2.6, size: 0.8 })
}

/** Dishes that all listen the same way, and one that does not. */
const ears: Pen = (b, far, i) => {
  deck(b, far, '#8b96a5')
  for (let k = 0; k < 3; k++) {
    const z = -2.2 + k * 2.2
    const r = 1.05 - k * 0.12
    b.kind = KIND.steel
    b.tube(
      '#aab4c1',
      0.2,
      0,
      z,
      0.22,
      0.2,
      1.6 + k * 0.3,
      z,
      0.12,
      far ? 6 : 14,
    )
    const from = b.pos.length
    b.kind = KIND.gloss
    lathe(
      b,
      (n) => (n === 2 ? C.orange : '#ffffff'),
      0,
      0,
      0,
      [
        [0.06, 0],
        [r * 0.7, 0.2],
        [r, 0.62],
        [r * 0.95, 0.62],
        [r * 0.62, 0.26],
        [0, 0.1],
      ],
      far ? 12 : 32,
    )
    b.tube('#aab4c1', 0, 0.1, 0, 0.04, 0, 0.9, 0, 0.04, 6)
    b.glow = 1
    ball(b, '#ff4636', 0, 0.95, 0, 0.12, 0.12, 10, 6)
    b.glow = 0
    const lean = k === (i + 1) % 3 ? -1 : 0.7
    b.rework(from, (v) => {
      const { x, y } = v
      v.set(
        0.2 + x * Math.cos(lean) + y * Math.sin(lean),
        1.6 + k * 0.3 - x * Math.sin(lean) + y * Math.cos(lean),
        v.z + z,
      )
    })
  }
  b.kind = KIND.plain
  person(b, 83 + i, { x: -1.6, z: 0.6, turn: -1, who: 'lad' })
}

export const HOMES = { garden, sunny, washing, caravan, ears }

export function* rim(stage: Stage) {
  const n = 15
  const homes = Object.values(HOMES)
  const long = S.wheel - S.lab - 34
  for (let i = 0; i < n; i++) {
    const s = S.lab + 17 + (long * (i + 0.5)) / n
    const side = i % 2 ? 1 : -1
    const f = onMag(stage.track, s, side * 12.4, 0.5)
    stage.plot.at(s).forEach((b, level) => {
      // Its front looks at the road, on whichever side of it.
      b.lodge(
        [f.x, f.y, f.z],
        [f.ux, f.uy, f.uz],
        [f.fx, f.fy, f.fz],
        side < 0 ? Math.PI : 0,
      )
      homes[(i * 2) % homes.length](b, level === 1, i)
      b.home()
    })
    yield 'neighbour'
  }
}
