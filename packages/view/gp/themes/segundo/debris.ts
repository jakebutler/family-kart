// What flies past on the way up, and on the way down.
import type { GpDebris } from '../../../../gp/rides/types'
import { Bag, KIND } from '../../mesh'
import { ball, lathe, pipe } from '../../shapes'
import { array } from './orbit'

const TAU = Math.PI * 2

/** A weather balloon that is having a nice day, with its box of instruments. */
function balloon(b: Bag) {
  b.kind = KIND.rubber
  lathe(
    b,
    (ring) => (ring % 3 === 1 ? '#ff7a2f' : '#fdfaf2'),
    0,
    -0.62,
    0,
    [
      [0.07, 0],
      [0.13, 0.08],
      [0.42, 0.34],
      [0.72, 0.72],
      [0.82, 1.08],
      [0.72, 1.4],
      [0.42, 1.62],
      [0, 1.7],
    ],
    24,
  )
  b.kind = KIND.plain
  for (const x of [-0.24, 0.24]) {
    ball(b, '#ffffff', x, 0.42, 0.72, 0.16, 0.18, 12, 8)
    ball(b, '#14181f', x, 0.42, 0.85, 0.07, 0.09, 10, 6)
  }
  pipe(
    b,
    '#14181f',
    [
      [-0.2, 0.16, 0.76],
      [0, 0.05, 0.78],
      [0.2, 0.16, 0.76],
    ],
    0.03,
    5,
  )
  for (const [x, z] of [
    [-0.12, -0.12],
    [0.12, -0.12],
    [0, 0.14],
  ])
    b.tube('#5b6675', x * 0.4, -0.62, z * 0.4, 0.012, x, -0.86, z, 0.012, 4)
  b.kind = KIND.gloss
  b.box('#ffc42e', 0, -0.96, 0, 0.34, 0.24, 0.34)
  b.kind = KIND.plain
  b.glow = 1
  ball(b, '#ff4636', 0, -0.8, 0.12, 0.04, 0.04, 8, 5)
  b.glow = 0
}

/** The first stage, going home the long way round. */
function stage(b: Bag) {
  b.kind = KIND.gloss
  lathe(
    b,
    (ring) =>
      ['#2b313b', '#f7f4ec', '#ff7a2f', '#f7f4ec', '#1fa7a0', '#f7f4ec'][
        ring % 6
      ],
    0,
    -0.9,
    0,
    [
      [0.36, 0],
      [0.42, 0.04],
      [0.42, 0.42],
      [0.42, 0.62],
      [0.42, 1.24],
      [0.42, 1.4],
      [0.42, 1.62],
      [0.34, 1.7],
      [0, 1.72],
    ],
    24,
  )
  b.kind = KIND.steel
  // Three bells underneath, still hot.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU
    const [x, z] = [Math.cos(a) * 0.2, Math.sin(a) * 0.2]
    b.tube('#8b96a5', x, -0.88, z, 0.07, x, -1.1, z, 0.15, 12)
    b.glow = 0.9
    b.tube('#ff8a2a', x, -1.08, z, 0.12, x, -1.1, z, 0.13, 10)
    b.glow = 0
  }
  b.kind = KIND.metal
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU
    b.box(
      '#ff7a2f',
      Math.cos(a) * 0.56,
      -0.68,
      Math.sin(a) * 0.56,
      0.32,
      0.38,
      0.04,
      { y: -a },
    )
  }
  b.kind = KIND.plain
}

/** Somebody let go of the toolbox. */
function toolbox(b: Bag) {
  b.kind = KIND.metal
  b.box('#e5382f', 0, -0.24, 0, 1.3, 0.56, 0.6)
  b.box('#c92a22', 0, 0.16, -0.34, 1.3, 0.12, 0.6, { x: -1.1 })
  b.box('#20262f', 0, -0.14, 0.32, 1.32, 0.06, 0.04)
  for (const x of [-0.4, 0.4]) b.box('#ffc42e', x, 0, 0.33, 0.16, 0.2, 0.06)
  b.kind = KIND.steel
  pipe(
    b,
    '#c9d1da',
    [
      [-0.3, 0.5, -0.5],
      [-0.3, 0.72, -0.56],
      [0.3, 0.72, -0.56],
      [0.3, 0.5, -0.5],
    ],
    0.04,
    6,
  )
  // A spanner, a hammer and a screwdriver have gone for a walk.
  b.tube('#dfe5ec', 0.5, 0.5, 0.3, 0.06, 0.9, 0.86, 0.46, 0.06, 8)
  ball(b, '#dfe5ec', 0.92, 0.9, 0.47, 0.13, 0.08, 8, 6)
  b.tube('#b8743a', -0.5, 0.5, 0.36, 0.05, -0.86, 0.92, 0.2, 0.05, 8)
  b.box('#5b6675', -0.88, 0.94, 0.2, 0.34, 0.16, 0.16, { z: 0.8 })
  b.kind = KIND.gloss
  b.tube('#ffc42e', 0.04, 0.6, 0.5, 0.08, 0.1, 0.86, 0.6, 0.07, 8)
  b.tube('#dfe5ec', 0.1, 0.86, 0.6, 0.03, 0.17, 1.12, 0.7, 0.02, 6)
  b.kind = KIND.plain
}

/** A lump of ice, straight from the tank, with a fish in it. */
function ice(b: Bag) {
  b.kind = KIND.glass
  b.lump('#bfe6fb', 0, 0, 0, 0.9, 0.78, 0.84, 7, 1, '#f2fbff')
  b.kind = KIND.gloss
  b.lump('#ff9a4a', 0.1, 0.1, 0.72, 0.4, 0.2, 0.18, 3, 1)
  b.box('#ff9a4a', -0.38, 0.12, 0.74, 0.18, 0.3, 0.06, { z: 0.7 })
  b.kind = KIND.plain
  ball(b, '#ffffff', 0.34, 0.16, 0.86, 0.08, 0.08, 8, 6)
  ball(b, '#14181f', 0.37, 0.16, 0.92, 0.04, 0.04, 8, 5)
}

/** A tile of the heat shield that glows at its edges. */
function tile(b: Bag) {
  b.kind = KIND.rock
  b.lump('#4a3630', 0, 0, 0, 0.9, 0.34, 0.8, 11, 1, '#2f2523')
  b.kind = KIND.plain
  b.glow = 1
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU
    b.lump(
      i % 2 ? '#ff7a2a' : '#ffc24a',
      Math.cos(a) * 0.78,
      0.04 * (i % 3) - 0.04,
      Math.sin(a) * 0.7,
      0.2,
      0.14,
      0.2,
      i,
      0,
    )
  }
  for (const [x, z] of [
    [-0.2, 0.1],
    [0.3, -0.2],
    [0.1, 0.36],
  ])
    b.box('#ff5a2a', x, 0.31, z, 0.44, 0.05, 0.06, { y: x * 5 })
  b.glow = 0
}

/** An old satellite that still sends greetings. */
function satellite(b: Bag) {
  b.kind = KIND.gloss
  b.box('#e6b04c', 0, 0, 0, 0.56, 0.66, 0.56)
  b.kind = KIND.plain
  const from = b.pos.length
  for (const side of [-1, 1]) array(b, true, side * 3, side * 9, 0, 0, 5)
  b.rework(from, (v) => {
    v.multiplyScalar(0.105)
  })
  for (const x of [-0.12, 0.12]) {
    ball(b, '#ffffff', x, 0.1, 0.28, 0.1, 0.1, 10, 6)
    ball(b, '#14181f', x + 0.02, 0.08, 0.36, 0.045, 0.045, 8, 5)
  }
  b.kind = KIND.steel
  b.tube('#c9d1da', 0, 0.32, 0, 0.03, 0, 0.62, 0, 0.02, 5)
  b.kind = KIND.plain
  b.glow = 1
  ball(b, '#ff4636', 0, 0.66, 0, 0.06, 0.06, 8, 5)
  b.glow = 0
}

const SHAPES: Record<string, (b: Bag) => void> = {
  balloon,
  stage,
  toolbox,
  ice,
  tile,
  satellite,
}

/** Drawn one metre in radius, then as large as it says. */
export function debris(d: GpDebris) {
  const make = SHAPES[d.look]
  if (!make) return
  const b = new Bag()
  b.fine = 1
  make(b)
  b.rework(0, (v) => {
    v.multiplyScalar(d.r)
  })
  return b
}
