// The saw mill between the landing and the valley.
import type { Steps } from '../../steps'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import {
  CREAM,
  door,
  folk,
  footing,
  GOLD,
  lampPost,
  longSign,
  panes,
  RED,
  shopSign,
  spot,
  sub,
  WARM,
  WARN_LONG,
  WOOD_LONG,
} from './parts'
import { from } from './woodland'

const WALL = '#a4532f'
const BEAM = '#7d4d2e'
const PLANK = '#c98d52'
const STEEL = '#8d99a8'

/** The hall turns its open front to whoever lands on the river. */
export const MILL = { x: 90, y: 1.9, z: 149, yaw: -2.29 }
/** Where its saws, wheel and chain are, in its own frame. */
export const SAWS = [
  { x: -3.6, y: 3.2, z: 5.2, r: 2.5 },
  { x: 4, y: 3.2, z: 5.2, r: 2.5 },
]
export const WHEEL = { x: -20, y: 3.8, z: 4, r: 4.6 }
export const CHAIN = { x: -10.6, y0: 0.9, z0: 20.5, y1: 5.4, z1: 5.5 }
export const CRANE = { x: 107, z: 92, y: 2.4, high: 11, arm: 11 }
export const BURNER = { x: 66, z: 88, y: 2.6 }
export const STACK = { x: 11, y: 23, z: -5 }

const yawTo = (yaw: number) => ({ c: Math.cos(yaw), s: Math.sin(yaw) })
/** A point of the hall in the world. */
export function hallAt(x: number, y: number, z: number) {
  const { c, s } = yawTo(MILL.yaw)
  return { x: MILL.x + x * c - z * s, y: MILL.y + y, z: MILL.z + x * s + z * c }
}

function hall(b: Bag, far: boolean) {
  footing(b, 31, 16, 5)
  b.kind = KIND.wood
  b.box('#b07c4a', 0, 0.35, 0.6, 30, 0.3, 16.4)
  // Back wall, ends and the band above the open front.
  b.box('#8a452a', 0, 4, -7, 30, 7.6, 0.4)
  for (const e of [-1, 1]) b.box(WALL, e * 14.8, 4, -1.4, 0.4, 7.6, 11.6)
  b.box(WALL, 0, 7, 7, 30, 1.8, 0.4)
  b.box(CREAM, 0, 6.05, 7.1, 30, 0.24, 0.5)
  for (let i = 0; i < 5; i++) {
    const x = -14.6 + i * 7.3
    b.box(BEAM, x, 3.2, 7, 0.7, 6.2, 0.7)
    if (!far)
      for (const e of [-1, 1])
        if (Math.abs(x + e) < 14.6)
          b.box(BEAM, x + e * 0.9, 5.3, 7, 2, 0.28, 0.3, { z: e * 0.8 })
  }
  // Four steep roofs in a row, each with a window that shines at night.
  for (let i = 0; i < 4; i++) {
    const x = -10.95 + i * 7.3
    b.kind = KIND.wood
    for (const e of [-1, 1])
      b.box(
        i % 2 ? '#5f7a72' : '#6d8a80',
        x + e * 1.9,
        9.6,
        0,
        5.1,
        0.3,
        16.2,
        { z: -e * 0.76 },
      )
    plate(
      b,
      WALL,
      [
        [x - 3.6, 7.7],
        [x + 3.6, 7.7],
        [x, 11.2],
      ],
      6.7,
      7,
    )
    b.kind = KIND.plain
    if (!far)
      for (const e of [-1, 1])
        b.box(CREAM, x + e * 1.9, 9.65, 8.1, 5.2, 0.4, 0.18, { z: -e * 0.76 })
    panes(b, x, x, 1, 9, 7.02, 1.7, 1.5, i * 3 + 1, far, CREAM)
  }
  // The brick stack.
  b.kind = KIND.brick
  b.tube(
    '#a5553c',
    STACK.x,
    6,
    STACK.z,
    1.35,
    STACK.x,
    STACK.y - 1,
    STACK.z,
    0.95,
    far ? 6 : 10,
  )
  b.kind = KIND.plain
  b.tube(
    CREAM,
    STACK.x,
    18.6,
    STACK.z,
    1.12,
    STACK.x,
    19.8,
    STACK.z,
    1.08,
    far ? 6 : 10,
  )
  b.tube(
    '#3a3440',
    STACK.x,
    STACK.y - 1.2,
    STACK.z,
    1.2,
    STACK.x,
    STACK.y,
    STACK.z,
    1.2,
    far ? 6 : 10,
  )
  // The cyclone that collects the dust, and its pipe.
  b.kind = KIND.metal
  b.tube(STEEL, 3.6, 11.6, -3, 0.4, 3.6, 13.4, -3, 1.7, far ? 6 : 9)
  b.tube(STEEL, 3.6, 13.4, -3, 1.7, 3.6, 15.4, -3, 1.7, far ? 6 : 9)
  if (!far)
    pipe(
      b,
      '#a3aebb',
      [
        [3.6, 15.2, -3],
        [3.6, 16.6, -3],
        [6.4, 16.8, -3],
        [8.4, 14, -4],
        [9.8, 11, -5],
      ],
      0.42,
      6,
    )
  b.kind = KIND.plain
  // Inside: lamps, benches for the saws, boards that wait, people.
  for (let i = 0; i < 4; i++) {
    const x = -10.95 + i * 7.3
    b.glow = 0.9
    b.tube(WARM, x, 5.7, 3, 0.7, x, 5.95, 3, 0.4, far ? 4 : 7)
    b.glow = 0
  }
  b.kind = KIND.wood
  for (const w of SAWS) {
    b.box('#6b7686', w.x, 1.3, w.z, 1.4, 1.8, 1.4)
    b.box('#54606f', w.x, 2.6, w.z - 0.9, 0.5, 1.4, 0.5)
    b.box(BEAM, w.x, 1, w.z + 1.2, 6.6, 0.3, 0.4)
    b.box(BEAM, w.x, 1, w.z + 2.2, 6.6, 0.3, 0.4)
  }
  b.kind = KIND.plain
  if (far) return
  for (let i = 0; i < 5; i++)
    stack(b, 11 + (i % 2) * 0.2, 0.5 + i * 0.62, 1.4, i)
  for (let i = 0; i < 3; i++) stack(b, 11.2, 0.5 + i * 0.62, 4.6, i + 2)
  folk(b, 0.4, 0.5, 5.6, 0.5, false, {
    top: '#ffc531',
    hat: '#ffc531',
    size: 1.2,
  })
  folk(b, 8, 0.5, 6, -0.4, false, { top: '#e5382f', hat: '#ffc531', size: 1.2 })
  folk(b, -7.4, 0.5, 6.4, 0.8, false, {
    top: '#2f7fd0',
    hat: '#ffc531',
    size: 1.2,
  })
  // A brass whistle, a rope to pull it.
  b.tube(GOLD, -14, 8.2, 7.4, 0.2, -14, 9.6, 7.4, 0.2, 6)
}

/** One layer of sawn boards. */
function stack(b: Bag, x: number, y: number, z: number, i: number) {
  b.kind = KIND.wood
  b.box(['#ecca92', '#e2b97a', '#f0d3a0'][i % 3], x, y + 0.26, z, 2.6, 0.44, 5)
  b.box('#8f5a33', x, y, z + 1.4, 2.6, 0.12, 0.3)
  b.box('#8f5a33', x, y, z - 1.4, 2.6, 0.12, 0.3)
  b.kind = KIND.plain
}

/** Boards that are stacked as high as anyone dares. */
function boards(b: Bag, far: boolean, high: number, seed: number) {
  b.kind = KIND.wood
  // Long sleepers, for the grass is never level.
  for (const z of [-1.8, 1.8]) b.box('#6e4630', 0, -0.7, z, 3.4, 1.5, 0.5)
  for (let j = 0; j < high; j++) {
    const off = (hash(seed + j * 3) - 0.5) * 0.3
    b.box(
      ['#ecca92', '#e2b97a', '#f0d3a0', '#d8ab6a'][(j + seed) % 4],
      off,
      0.4 + j * 0.72,
      0,
      3.6,
      0.56,
      6,
    )
    if (!far)
      for (const z of [-1.8, 1.8])
        b.box('#8f5a33', 0, 0.06 + j * 0.72, z, 3.6, 0.14, 0.34)
  }
  if (!far) {
    // Ends dipped in the paint of the house.
    for (let j = 0; j < high; j += 1)
      b.box(j % 2 ? RED : '#2f7f6a', 0, 0.4 + j * 0.72, 3.02, 3.5, 0.5, 0.06)
  }
  b.kind = KIND.plain
}

/** Whole trunks in a heap, held by posts. */
function deck(b: Bag, far: boolean, wide: number, seed: number) {
  b.kind = KIND.wood
  const n = far ? 5 : 8
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < wide - j; i++) {
      const r = 0.62 + hash(seed + i * 3 + j * 7) * 0.12
      const x = (i + j * 0.5 - (wide - 1) / 2) * 1.36
      const y = 0.62 + j * 1.14
      const long = 5.2 + hash(seed + i + j * 11) * 1.2
      b.tube(
        j % 2 ? '#7d4d30' : '#8f5a38',
        x,
        y,
        -long,
        r * 1.06,
        x,
        y,
        long,
        r,
        n,
        false,
      )
      b.tube('#edc88f', x, y, long, r, x, y, long + 0.03, r, n)
      b.tube('#edc88f', x, y, -long, r * 1.06, x, y, -long - 0.03, r, n)
      if (!far)
        b.tube(
          '#b9834f',
          x,
          y,
          long + 0.03,
          r * 0.45,
          x,
          y,
          long + 0.05,
          r * 0.45,
          6,
        )
    }
  for (const e of [-1, 1])
    for (const z of far ? [0] : [-3.4, 3.4])
      b.box(BEAM, e * (wide * 0.68 + 0.5), 2, z, 0.4, 5, 0.4, { z: -e * 0.12 })
  b.kind = KIND.plain
}

/** Endless chains carry trunks up into the hall. The trunks move by themselves. */
function chainWay(b: Bag, far: boolean) {
  const { x, y0, z0, y1, z1 } = CHAIN
  const long = Math.hypot(z0 - z1, y1 - y0)
  const tilt = { x: Math.atan2(y1 - y0, z0 - z1) }
  b.kind = KIND.wood
  const [my, mz] = [(y0 + y1) / 2, (z0 + z1) / 2]
  for (const e of [-1, 1]) {
    b.box(BEAM, x + e * 2.4, my - 0.4, mz, 0.4, 0.7, long + 1, tilt)
    if (!far)
      for (let i = 1; i < 4; i++) {
        const u = i / 4
        const y = y0 + (y1 - y0) * u - 0.6
        b.box(
          BEAM,
          x + e * 2.4,
          y / 2 - 1,
          z0 + (z1 - z0) * u,
          0.36,
          y + 2,
          0.36,
        )
      }
  }
  b.kind = KIND.metal
  for (const e of [-1, 0, 1])
    b.box('#5a6678', x + e * 1.4, my - 0.2, mz, 0.26, 0.2, long, tilt)
  b.kind = KIND.plain
  if (far) return
  for (let i = 0; i < 16; i++) {
    const u = i / 16
    for (const e of [-1, 1])
      b.box(
        '#ffc531',
        x + e * 1.4,
        y0 + (y1 - y0) * u + 0.02,
        z0 + (z1 - z0) * u,
        0.2,
        0.34,
        0.2,
      )
  }
}

/** Sawdust burns all night under a dome of wire. */
function burner(b: Bag, far: boolean) {
  const n = far ? 8 : 14
  b.kind = KIND.metal
  lathe(
    b,
    (j) => ['#8a6a58', '#97725c', '#a07a62', '#8a6a58'][j % 4],
    0,
    0,
    0,
    [
      [5.8, -1.4],
      [5, 3],
      [4.2, 7],
      [3.4, 10.6],
    ],
    n,
  )
  b.kind = KIND.plain
  for (const [y, r] of [
    [3, 5.1],
    [7, 4.3],
    [10.6, 3.5],
  ])
    b.tube('#5c4640', 0, y - 0.2, 0, r, 0, y + 0.2, 0, r, n, false)
  // The fire shows through the dome and the doors.
  b.glow = 1
  lathe(
    b,
    (j) => (j % 2 ? '#ff7a2a' : '#ffb03a'),
    0,
    10.6,
    0,
    [
      [3.3, 0],
      [2.7, 1.5],
      [1.5, 2.5],
      [0, 2.9],
    ],
    n,
  )
  for (let i = 0; i < (far ? 3 : 7); i++) {
    const a = (i / (far ? 3 : 7)) * Math.PI * 2 + 0.4
    b.box(
      '#ffa53a',
      Math.cos(a) * 5.36,
      0.9,
      Math.sin(a) * 5.36,
      0.7,
      1.4,
      0.7,
      { y: -a },
    )
  }
  b.glow = 0
  if (far) return
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI
    for (const [r, y, r2, y2] of [
      [3.4, 10.6, 2.8, 12.2],
      [2.8, 12.2, 0, 13.6],
    ])
      for (const e of [-1, 1])
        b.tube(
          '#4a3c3a',
          Math.cos(a) * r * e,
          y,
          Math.sin(a) * r * e,
          0.07,
          Math.cos(a) * r2 * e,
          y2,
          Math.sin(a) * r2 * e,
          0.07,
          3,
          false,
        )
  }
}

/** Mast and cab of the crane. Its arm turns with a trunk on two chains. */
function craneFoot(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box(BEAM, 0, 0.3, 0, 6, 0.8, 6)
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      b.box(BEAM, x * 1.5, CRANE.high / 2, z * 1.5, 0.4, CRANE.high, 0.4, {
        x: z * -0.1,
        z: x * 0.1,
      })
  if (!far)
    for (let i = 0; i < 4; i++)
      for (const e of [-1, 1]) {
        const w = 3.6 - i * 0.55
        const y = 1.8 + i * 2.5
        b.box('#9a6a42', 0, y, e * (1.75 - i * 0.28), w * 1.15, 0.22, 0.2, {
          z: e * (i % 2 ? 0.62 : -0.62),
        })
        b.box('#9a6a42', e * (1.75 - i * 0.28), y, 0, 0.2, 0.22, w * 1.15, {
          x: e * (i % 2 ? 0.62 : -0.62),
        })
      }
  b.kind = KIND.plain
}

/** The shed that the road runs through. Local -z is ahead. */
function shed(b: Bag, far: boolean, w: number) {
  b.kind = KIND.wood
  for (const z of [-9.5, 0, 9.5]) {
    for (const x of [-w, w]) {
      b.box(BEAM, x, 3.4, z, 0.8, 9, 0.8)
      b.box(CREAM, x, 1.1, z, 0.94, 0.5, 0.94)
      b.box(RED, x, 1.6, z, 0.94, 0.5, 0.94)
      if (!far)
        b.box('#9c6240', x * 0.86, 6.7, z, 4, 0.36, 0.36, {
          z: x > 0 ? 0.75 : -0.75,
        })
    }
    b.box('#9c6240', 0, 8, z, w * 2 + 1, 0.6, 0.6)
    b.box('#9c6240', 0, 9.6, z, 0.4, 3, 0.4)
  }
  const run = w + 1.8
  const rise = 3.9
  const len = Math.hypot(run, rise) + 0.3
  for (const e of [-1, 1]) {
    const tilt = { z: -e * Math.atan2(rise, run) }
    b.box('#b7452f', (e * run) / 2, 8.4 + rise / 2, 0, len, 0.24, 23, tilt)
    if (!far)
      for (let i = 0; i < 4; i++)
        b.box(
          '#9a6a42',
          (e * run) / 2,
          8.1 + rise / 2,
          -8.4 + i * 5.6,
          len - 0.3,
          0.24,
          0.3,
          tilt,
        )
  }
  b.box('#5a6b86', 0, 12.4, 0, 1.4, 0.4, 23.4)
  for (const e of [-1, 1])
    plate(
      b,
      WALL,
      [
        [-run + 1, 8.4],
        [run - 1, 8.4],
        [0, 12],
      ],
      e * 9.9,
      e * 10.2,
    )
  // The shaft that turns every belt.
  b.kind = KIND.metal
  b.tube('#54606f', -w, 7.3, 0, 0.18, w, 7.3, 0, 0.18, 6)
  b.kind = KIND.plain
  for (const z of [-6, 6])
    for (const x of [-4.6, 4.6]) {
      b.glow = 1
      b.box('#fff1b8', x, 7.2, z, 1.5, 0.3, 1.5)
      b.glow = 0
    }
}

/** An axe as high as a house, in a stump to match. */
function bigAxe(b: Bag, far: boolean) {
  const n = far ? 8 : 16
  b.kind = KIND.wood
  lathe(
    b,
    (j) => (j > 2 ? '#e3b57c' : '#7a5138'),
    0,
    0,
    0,
    [
      [4.6, -2],
      [3.6, 0.4],
      [3.1, 1.6],
      [3, 2.2],
      [0, 2.3],
    ],
    n,
  )
  if (!far) {
    for (const r of [2.4, 1.6, 0.8])
      b.tube('#c18d55', 0, 2.22, 0, r, 0, 2.34 - r * 0.02, 0, r - 0.14, n)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.3
      b.tube(
        '#6b4631',
        Math.cos(a) * 3,
        0.9,
        Math.sin(a) * 3,
        0.8,
        Math.cos(a) * 5.4,
        -0.9,
        Math.sin(a) * 5.4,
        0.3,
        6,
      )
    }
  }
  // The handle leans back, and the blade is still in the wood.
  sub(b, 0.6, 2, 0, 0, () => {
    const from = b.pos.length
    b.tube('#d9a05f', 0, 0.9, 0, 0.42, 0, 11.4, 0, 0.34, far ? 5 : 9)
    b.tube(RED, 0, 9.2, 0, 0.45, 0, 11.6, 0, 0.5, far ? 5 : 9)
    b.kind = KIND.metal
    plate(
      b,
      '#c9d3dd',
      [
        [-0.8, 0.5],
        [0.9, 0.6],
        [2.4, -0.5],
        [2.6, 2.9],
        [0.9, 2],
        [-0.8, 2.1],
      ],
      -0.34,
      0.34,
      RED,
    )
    b.rework(from, (v) => {
      const a = 0.62
      return v.set(
        v.x * Math.cos(a) - v.y * Math.sin(a),
        v.x * Math.sin(a) * 0.9 + v.y * Math.cos(a) + 0.6,
        v.z,
      )
    })
  })
  b.kind = KIND.plain
}

/** Two people, one saw, and a log that has seen it all before. */
function sawyers(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.tube('#8f5a38', -2.6, 1.5, 0, 0.62, 2.6, 1.5, 0, 0.58, far ? 6 : 10, false)
  for (const e of [-1, 1]) {
    b.tube('#edc88f', e * 2.6, 1.5, 0, 0.6, e * 2.62, 1.5, 0, 0.6, far ? 6 : 10)
    for (const z of [-1, 1])
      b.box(BEAM, e * 1.7, 0.8, 0, 0.2, 2.6, 0.2, { x: z * 0.62 })
  }
  b.kind = KIND.metal
  b.box('#dfe6ee', 0.5, 2.1, 0, 0.06, 0.44, 4.4)
  b.kind = KIND.plain
  for (const z of [-1, 1]) {
    b.box(RED, 0.5, 2.4, z * 2.2, 0.14, 0.7, 0.14)
    folk(b, 0.5, 0, z * 2.9, z > 0 ? Math.PI : 0, far, {
      top: z > 0 ? '#e5382f' : '#36a657',
      hat: z > 0 ? '#ffc531' : '#2f5f8a',
      size: 1.3,
    })
  }
}

export function* mill(stage: Stage): Steps<void> {
  const { land } = stage
  const letter = stage.letter.bind(stage)
  const home = spot(stage, MILL.x, MILL.z, MILL.yaw, MILL.y)
  stage.stand(home, hall)
  land.cast(home.x, home.z, 15, 8, 0.4)
  letter(home, 'SNOQUALMIE MILL CO', 12.9, 7.4, 17, 2.7, shopSign('#24503c'))
  stage.stand(home, (b, far) => {
    b.kind = KIND.wood
    for (const x of far ? [-6, 6] : [-7.4, -2.5, 2.5, 7.4])
      b.box(BEAM, x, 11.6, 6.8, 0.3, 4, 0.3)
    b.kind = KIND.plain
  })
  letter(home, 'DAYS WITHOUT A SPLINTER: 0', 7, 7.3, 11.4, 1.6, WARN_LONG, 5.4)
  letter(home, 'BOARD MEETING', 7, 7.3, 6.6, 1.25, 'wood', -10)
  stage.stand(home, chainWay)
  // Water for the wheel comes down a trough on stilts.
  stage.stand(home, (b, far) => {
    const top = WHEEL.y + WHEEL.r + 0.6
    const { x, z } = WHEEL
    b.kind = KIND.wood
    b.box(PLANK, x - 9, top, z, 18, 0.2, 1.7)
    for (const e of [-1, 1])
      b.box(BEAM, x - 9, top + 0.35, z + e * 0.85, 18, 0.8, 0.2)
    for (const out of far ? [-13] : [-7, -13])
      for (const e of [-1, 1])
        b.box(BEAM, x + out, top / 2 - 1, z + e * 0.9, 0.34, top + 2, 0.34, {
          x: e * -0.06,
        })
    // Two posts carry the axle.
    for (const e of [-1, 1])
      b.box(BEAM, x, WHEEL.y / 2 - 1, z + e * 1.5, 1, WHEEL.y + 2.4, 0.5)
    b.wet = 0.5
    b.kind = KIND.foam
    b.box('#d8f2f5', x - 9, top + 0.24, z, 18, 0.1, 1.5)
    b.box('#e6f8fa', x + 1.4, top - 2.4, z, 0.2, 5.6, 1.4, { z: 0.26 })
    b.wet = 0
    b.kind = KIND.plain
  })
  for (const [x, z] of [
    [-10, 9],
    [-3, 9.5],
    [4, 9.5],
    [11, 9],
  ])
    stage.lamp(from(home, x, 0, z), '#ffcf8a', 15, 1.2, 5)

  // ---- The lawn by the river: the axe of a very large lumberjack
  const axe = spot(stage, 126, 135, -2.1)
  stage.stand(axe, bigAxe)
  land.cast(axe.x, axe.z, 4.5, 4, 0.4)
  letter(axe, 'BACK IN 5 MINUTES. PAUL', 3.1, 4.5, 8.6, 1.4, WOOD_LONG)
  stage.notice(
    1001,
    -11.4,
    'LOST: 1 STICK. BIG.',
    6.6,
    1.06,
    longSign('#24466b'),
    2.9,
  )
  stage.stand(spot(stage, 116, 137, -2.3), sawyers)
  stage.stand(spot(stage, 134, 130, 0.9), (b, far) => boards(b, far, 4, 9))
  yield 'mill lawn'

  // ---- The yard on the other side of the road
  const crane = spot(stage, CRANE.x, CRANE.z, 0, CRANE.y)
  stage.stand(crane, craneFoot)
  for (const [x, z, turn, wide, seed] of [
    [121, 91, 1.25, 7, 3],
    [97, 82, 0.2, 8, 9],
  ])
    stage.stand(spot(stage, x, z, turn), (b, far) => deck(b, far, wide, seed))
  for (const [x, z, turn, high, seed] of [
    [92, 101, 1.4, 5, 1],
    [88, 96, 1.4, 7, 2],
    [84, 101, 1.35, 4, 3],
    [82, 95, 1.3, 8, 4],
    [131, 82, 0.6, 5, 5],
    [141, 82, 0.6, 7, 6],
    [102, 141, -1.2, 5, 7],
  ])
    stage.stand(spot(stage, x, z, turn), (b, far) => boards(b, far, high, seed))
  letter(spot(stage, 92, 103.6, 0.1), 'KNOT FOR SALE', 4.6, 0, 6, 1.4, 'wood')
  const fire = spot(stage, BURNER.x, BURNER.z, 0, BURNER.y)
  stage.stand(fire, burner)
  land.cast(fire.x, fire.z, 6, 6, 0.4)
  stage.lamp(fire, '#ff8a3a', 30, 1.8, 12)
  stage.lamp({ ...fire, z: fire.z + 7 }, '#ff9a4a', 14, 1.2, 1.5)
  // The office, where the splinters are counted.
  const office = stage.site(1032, 16)
  stage.stand(office, (b, far) => {
    footing(b, 7, 6, 3)
    b.kind = KIND.wood
    b.box('#d9a05f', 0, 1.9, 0, 6.6, 3.6, 5.4)
    for (const e of [-1, 1])
      b.box('#3f6a58', e * 1.9, 4.5, 0, 4.6, 0.26, 6.8, { z: -e * 0.5 })
    b.box('#d9a05f', 0, 4.2, 0, 3.4, 1.4, 5.2)
    b.kind = KIND.plain
    door(b, RED, -1.6, 0.2, 2.72, far)
    panes(b, 1.4, 1.4, 1, 2, 2.72, 1.8, 1.4, 5, far)
    if (!far)
      folk(b, 3.6, 0.1, 4, 0.4, false, {
        top: '#2f7fd0',
        hat: CREAM,
        size: 1.2,
      })
  })
  stage.lamp(from(office, 0, 0, 5), '#ffcf8a', 11, 1, 3)
  stage.notice(1016, 14, 'SAW IT. SAWED IT.', 6.6, 1.05, WOOD_LONG, 3)
  for (const [s, side] of [
    [978, -1],
    [992, 1],
    [1010, -1],
    [1034, -1],
    [1064, 1],
  ])
    lampPost(stage, s, side * (reach(stage.sample(s), side) + 0.9))
  yield 'mill yard'

  // ---- The shed over the road. Its posts stand well away from every camera.
  const roof = stage.onRoad(1048)
  const w = Math.max(reach(roof.p, -1), reach(roof.p, 1)) + 3.4
  stage.stand(roof, (b, far) => shed(b, far, w))
  for (const lat of [-7, 0, 7])
    for (const ds of [-8, 0, 8]) {
      const p = stage.sample(1048 + ds)
      land.cast(p.x - p.nx * lat, p.z - p.nz * lat, 6, 0, 0.32)
    }
  letter(roof, 'DUCK! SAWS OVERHEAD', 9.5, 10.4, 12, 1.9, WARN_LONG)
  for (const z of [-6, 6])
    stage.lamp(from(roof, 0, 0, z), '#ffdf9a', 17, 1.4, 6.4)
  yield 'mill shed'
}
