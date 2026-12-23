// The river gorge: the lodge on the rim, a cable car, bears, climbers, jokes.
import { fan } from '../../kit'
import { reach } from '../../land'
import { type Bag, KIND } from '../../mesh'
import { hang, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { stringLights, umbrella } from '../../town'
import { FALLS } from './falls'
import { canoe, tent } from './camp'
import {
  CREAM,
  door,
  folk,
  footing,
  GOLD,
  hip,
  panes,
  RED,
  shopSign,
  spot,
  STONE,
  sub,
  tub,
  WARM,
  WOOD_LONG,
} from './parts'
import { from } from './woodland'

const LOG = '#b5733f'
const DARK = '#7a4a2c'
const ROOF = '#2f6a58'
const PLANK = '#c98d52'

export const LODGE = { x: 342, y: 38.2, z: 145, yaw: 2.84 }
/** Its terrace, in its own frame: where Otto takes his exercise. */
export const TERRACE = { x0: -15, x1: 15, y: 0.55, z: 13.4 }
/** The cable car goes from a tower by the lodge to one on the other rim. */
export const TRAM = {
  p: [322, 53, 128] as const,
  q: [300, 41, 88] as const,
  sag: 2.2,
}

function gableEnd(
  b: Bag,
  x: number,
  z: number,
  w: number,
  y: number,
  rise: number,
  far: boolean,
  seed: number,
) {
  const a = Math.atan2(rise, w / 2)
  const len = Math.hypot(rise, w / 2) + 1.2
  b.kind = KIND.wood
  b.box(LOG, x, y / 2, z - 2, w - 0.8, y, 4)
  for (const e of [-1, 1])
    b.box(ROOF, x + (e * w) / 4, y + rise / 2 + 0.2, z - 1.8, len, 0.34, 7.6, {
      z: -e * a,
    })
  // The triangle under the roof, in steps of planks.
  const n = far ? 2 : 5
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n
    b.box(
      i % 2 ? LOG : '#c08048',
      x,
      y + (rise * (i + 0.5)) / n,
      z - 0.5,
      (w - 0.6) * (1 - u) + 0.3,
      rise / n + 0.02,
      1,
    )
  }
  b.kind = KIND.plain
  panes(b, x, x, 1, y + rise * 0.3, z + 0.02, 1.8, 1.7, seed, far)
  if (far) return
  for (const e of [-1, 1])
    b.box(
      CREAM,
      x + (e * w) / 4,
      y + rise / 2 + 0.24,
      z + 2.05,
      len,
      0.42,
      0.16,
      {
        z: -e * a,
      },
    )
}

function lodge(b: Bag, far: boolean) {
  footing(b, 34, 14, 12, 0, -0.5)
  b.kind = KIND.rock
  b.box(STONE, 0, 1.3, 0, 33, 2.8, 13)
  b.kind = KIND.wood
  b.box(LOG, 0, 6.6, 0, 32, 8, 12)
  if (!far)
    for (let i = 0; i < 9; i++)
      b.box(DARK, 0, 3 + i * 0.9, 6.02, 32.1, 0.1, 0.1)
  b.kind = KIND.plain
  hip(b, ROOF, 10.7, 32, 12, 6.4, { over: 1.4, flare: 0.2 })
  // Three gables look down into the gorge.
  sub(b, 0, 0, 0, 0, () => gableEnd(b, 0, 8, 11, 10.6, 5.4, far, 3))
  sub(b, 0, 0, 0, 0, () => gableEnd(b, -11.4, 7.6, 7.4, 10.6, 3.8, far, 8))
  sub(b, 0, 0, 0, 0, () => gableEnd(b, 11.4, 7.6, 7.4, 10.6, 3.8, far, 13))
  // Rows of lit windows, floor by floor.
  for (const [x, z, w] of [
    [-11.4, 7.62, 4],
    [11.4, 7.62, 4],
    [0, 8.02, 7],
  ]) {
    const n = x ? 2 : 3
    panes(b, x - w / 2 + 0.4, x + w / 2 - 0.4, n, 8.4, z, 1.5, 1.8, x + 20, far)
    panes(b, x - w / 2 + 0.4, x + w / 2 - 0.4, n, 5.2, z, 1.5, 1.8, x + 31, far)
  }
  for (const x of [-6.4, 6.4]) {
    panes(b, x, x, 1, 8.4, 6.04, 1.6, 1.8, x + 40, far)
    panes(b, x, x, 1, 5.2, 6.04, 1.6, 1.8, x + 44, far)
  }
  // The great hall: glass from the floor up, with a fire behind it.
  b.kind = KIND.glass
  b.phase = 0.3
  b.box('#ffb65a', 0, 2.2, 8.06, 7.4, 3.2, 0.1)
  b.phase = 0
  b.kind = KIND.wood
  for (const x of far ? [0] : [-3.6, -1.2, 1.2, 3.6])
    b.box(DARK, x, 2.2, 8.14, 0.24, 3.4, 0.2)
  b.kind = KIND.plain
  door(b, RED, 9, 0.6, 7.64, far, 1.6, 2.6)
  door(b, RED, -9, 0.6, 7.64, far, 1.6, 2.6)
  // A round tower at the corner nearest the falls.
  const n = far ? 7 : 12
  b.kind = KIND.rock
  b.tube(STONE, 17.4, -9, 3.4, 4, 17.4, 5, 3.4, 3.8, n, false)
  b.kind = KIND.wood
  b.tube(LOG, 17.4, 5, 3.4, 3.9, 17.4, 14, 3.4, 3.9, n, false)
  lathe(
    b,
    ROOF,
    17.4,
    14,
    3.4,
    [
      [5, -0.4],
      [3, 2.6],
      [1.3, 5.6],
      [0, 8.6],
    ],
    n,
  )
  b.kind = KIND.plain
  for (let i = 0; i < 4; i++) {
    const a = 0.2 + i * 0.62
    sub(
      b,
      17.4 + Math.cos(a) * 3.7,
      0,
      3.4 + Math.sin(a) * 3.7,
      Math.PI / 2 - a,
      () => {
        panes(b, 0, 0, 1, 11.4, 0.1, 1.5, 2, i * 3 + 2, far)
        panes(b, 0, 0, 1, 7.2, 0.1, 1.5, 2, i * 5 + 1, far)
      },
    )
  }
  b.tube('#3a4660', 17.4, 22.4, 3.4, 0.08, 17.4, 26, 3.4, 0.05, 4, false)
  b.sway = 0.12
  b.box(RED, 18.6, 25, 3.4, 2.4, 1.4, 0.06)
  b.sway = 0
  // Chimneys of river stone.
  b.kind = KIND.rock
  for (const x of [-15, 5.4]) {
    b.box('#8d857b', x, 11, -2, 2.4, 13, 2.4)
    b.box('#a59d90', x, 17.6, -2, 2.9, 0.5, 2.9)
  }
  // The terrace hangs out over the edge on struts.
  b.kind = KIND.wood
  b.box(PLANK, 0, 0.36, 11.4, 34, 0.36, 7.4)
  b.box(DARK, 0, -0.1, 14.8, 34, 0.6, 0.5)
  for (const x of far ? [-15, 0, 15] : [-15.6, -9.4, -3.2, 3.2, 9.4, 15.6])
    b.box(DARK, x, -3.2, 11.6, 0.5, 0.5, 9.6, { x: 0.78 })
  b.box('#e0ad6c', 0, 1.75, 14.9, 34, 0.2, 0.3)
  if (far) return
  b.box('#e0ad6c', 0, 1.15, 14.9, 34, 0.12, 0.2)
  for (let i = 0; i < 18; i++)
    b.box(DARK, -17 + i * 2, 1.1, 14.9, 0.2, 1.3, 0.2)
  b.kind = KIND.plain
  for (const [x, c] of [
    [-12.6, RED],
    [-5, GOLD],
    [6.4, '#2f7fd0'],
    [13, RED],
  ] as const) {
    sub(b, x, 0.55, 10.4, 0, () => umbrella(b, false, c), 1.15)
    b.tube('#e9d5ae', x, 1.4, 10.4, 0.9, x, 1.5, 10.4, 0.9, 9)
    for (const e of [-1, 1])
      folk(b, x + e * 1.3, 0.5, 10.4, e * -1.4, false, {
        top: ['#8f5bb0', '#36a657', '#ff8a3d'][(Math.abs(x + e) % 3) | 0],
        size: 1.1,
      })
  }
  for (const x of [-15.8, -9, 9, 15.8])
    tub(b, DARK, x, 0.5, 13.9, 0.6, 0.8, true, Math.abs(x) | 0)
  const posts = [-16.8, -8.4, 0, 8.4, 16.8]
  posts.forEach((x, i) => {
    b.box(DARK, x, 2.8, 14.9, 0.24, 4.8, 0.24)
    if (i)
      stringLights(b, [posts[i - 1], 5.1, 14.9], [x, 5.1, 14.9], {
        sag: 0.9,
        n: 9,
        size: 0.22,
        colors: ['#ffd98a', '#ffe9c0'],
      })
  })
}

/** Where people pay a quarter to look at people who race for nothing. */
function overlook(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box(PLANK, 0, 0, 0, 15, 0.4, 6)
  for (const x of [-7, -2.4, 2.4, 7]) {
    b.box(DARK, x, -2.6, 1.8, 0.45, 5.4, 0.45)
    if (!far) b.box(DARK, x, -1.8, 1, 0.3, 5, 0.3, { x: 0.7 })
  }
  b.box('#d9a05f', 0, 1.25, 2.8, 15, 0.2, 0.24)
  for (const x of [-7.2, 7.2])
    for (const z of [-2.6, 2.6]) b.box(DARK, x, 2.3, z, 0.34, 4.6, 0.34)
  for (const e of [-1, 1])
    b.box(ROOF, 0, 5.2, e * 1.9, 17, 0.3, 4.4, { x: e * 0.42 })
  b.kind = KIND.plain
  for (let k = 0; k < 8; k++)
    fan(b, -5.8 + k * 1.6, 0.2, 1.2 + (k % 2) * 0.6, 700 + k * 3, far)
  if (far) return
  for (let i = 0; i < 9; i++)
    b.box('#d9a05f', -7 + i * 1.75, 0.7, 2.8, 0.12, 1.1, 0.12)
  // Two of the big binoculars.
  for (const x of [-6.6, 6.2]) {
    b.tube('#54606f', x, 0.2, 2.2, 0.12, x, 1.6, 2.2, 0.1, 5)
    b.box('#7f93a8', x, 1.9, 2.3, 0.9, 0.6, 0.8)
  }
}

/** A tower for the cable car. */
function pylon(b: Bag, far: boolean, high: number, deep: number) {
  b.kind = KIND.metal
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      b.tube(
        '#c9503c',
        x * 1.9,
        -deep,
        z * 1.9,
        0.26,
        x * 0.6,
        high,
        z * 0.6,
        0.2,
        far ? 3 : 5,
        false,
      )
  b.box('#c9503c', 0, high, 0, 4.6, 0.6, 2)
  if (!far)
    for (let i = 0; i < 4; i++) {
      const y = -1 + ((high + 1) * (i + 0.4)) / 4
      const w = 1.9 - (1.3 * (y + deep)) / (high + deep)
      for (const e of [-1, 1]) {
        b.box('#e8755c', 0, y, e * w, w * 2.6, 0.16, 0.14, { z: e * 0.6 })
        b.box('#e8755c', e * w, y, 0, 0.14, 0.16, w * 2.6, { x: e * 0.6 })
      }
    }
  b.kind = KIND.plain
}

/** A bear who fishes the old way, up to his knees in the shallows. */
function bear(b: Bag, far: boolean, fur: string) {
  b.lump(fur, 0, 1.5, 0.2, 1.1, 1, 1.5, 3, far ? 0 : 1)
  b.lump(fur, 0, 2.3, -1.3, 0.72, 0.68, 0.68, 6)
  b.box('#c9a070', 0, 2.12, -1.95, 0.5, 0.4, 0.5)
  for (const x of [-0.6, 0.6]) {
    for (const z of [-0.7, 1.1]) b.box(fur, x, 0.5, z, 0.54, 1.3, 0.56)
    b.lump(fur, x * 0.8, 2.9, -1.2, 0.22, 0.24, 0.16, 2)
    if (!far) b.box('#1d2333', x * 0.44, 2.44, -1.93, 0.13, 0.14, 0.06)
  }
  if (far) return
  b.box('#1d2333', 0, 2.24, -2.22, 0.2, 0.14, 0.06)
  // Lunch.
  b.tube('#e8655a', -0.9, 1.9, -2.2, 0.08, 0, 2, -2.3, 0.26, 6)
  b.tube('#5f8f6a', 0, 2, -2.3, 0.26, 0.8, 1.9, -2.2, 0.06, 6)
  b.box('#f28a5c', -1.05, 1.9, -2.2, 0.36, 0.46, 0.06)
}

/** Somebody on a rope, who has been nearly there since spring. */
function climber(b: Bag, far: boolean, top: string, up: number) {
  b.tube('#ffd98a', 0, 1, 0.1, 0.04, 0, up, -0.6, 0.04, 3, false)
  b.box(top, 0, 0.9, 0.2, 0.6, 0.8, 0.4, { x: 0.3 })
  b.box('#e2b48a', 0, 1.5, 0.36, 0.38, 0.38, 0.36)
  b.tube(RED, 0, 1.62, 0.34, 0.27, 0, 1.86, 0.32, 0.18, far ? 5 : 8)
  for (const e of [-1, 1]) {
    b.box('#33405c', e * 0.24, 0.1, 0, 0.22, 0.9, 0.24, { z: e * 0.4, x: -0.3 })
    b.box(top, e * 0.44, 1.4, 0, 0.18, 0.8, 0.2, { z: -e * 0.5 })
  }
}

/** Boulders at the lip and halfway down, where the falls break. */
function breakers(b: Bag, far: boolean) {
  b.kind = KIND.rock
  b.wet = 0.4
  for (const [x, y, z, r, tall, seed] of [
    [-12.4, 37, -1.4, 3, 3, 3],
    [-4, 37.4, -2.4, 2.6, 2.4, 7],
    [9.4, 37.2, -1.6, 2.8, 3.4, 11],
    [19, 36.6, -1, 3.6, 3, 14],
    [-7.6, 21, 0.6, 2.2, 3, 18],
    [5.4, 14, 1, 2.6, 3.4, 22],
    [13.4, 24, 0.4, 1.9, 2.6, 25],
    [-15, 9, 0.6, 3.4, 5, 29],
    [18.4, 6, 0.8, 3.8, 5.4, 33],
    [-9, 0.4, 2.6, 2.6, 1.9, 37],
    [2.4, 0.2, 3.2, 2.2, 1.6, 41],
    [12, 0.4, 2.8, 2.9, 2, 45],
  ])
    b.lump(
      ['#5f5b54', '#6d6860', '#54514c'][seed % 3],
      x,
      y,
      z,
      r,
      tall,
      r * 0.9,
      seed,
      far ? 0 : 1,
      y > 30 ? '#5f8f3f' : undefined,
    )
  b.wet = 0
  b.kind = KIND.plain
}

export function gorge(stage: Stage) {
  const { land, plot } = stage
  const letter = stage.letter.bind(stage)
  const home = spot(stage, LODGE.x, LODGE.z, LODGE.yaw, LODGE.y)
  stage.stand(home, lodge)
  land.cast(home.x, home.z, 17, 10, 0.4)
  letter(home, 'FALLS LODGE', 11.2, 8.4, 10.5, 1.9, shopSign('#24503c'))
  for (const [x, z, power] of [
    [-12, 11, 1.3],
    [0, 12, 1.6],
    [12, 11, 1.3],
  ])
    stage.lamp(from(home, x, 0, z), '#ffc877', 18, power, 4)

  // ---- The cable car's towers and rope
  const { p, q, sag } = TRAM
  const near = spot(stage, p[0], p[2], 0.5)
  const far0 = spot(stage, q[0], q[2], 0.5)
  stage.stand(near, (b, far) => pylon(b, far, p[1] - near.y, 3))
  stage.stand(far0, (b, far) => pylon(b, far, q[1] - far0.y, 3))
  for (const e of [-1, 1])
    pipe(
      plot.at(near.s)[0],
      '#2b3145',
      hang(
        [p[0] + e * 1.8, p[1], p[2] - e],
        [q[0] + e * 1.8, q[1], q[2] - e],
        sag,
        12,
      ),
      0.07,
      3,
    )

  // ---- The other rim
  const view = stage.site(716, 24, 26.4)
  stage.stand(view, overlook)
  letter(view, 'VIEW 25¢. BLINKING FREE.', 6.4, 1, 9.6, 1.5, WOOD_LONG)
  stage.lamp(from(view, 0, 0, 1), '#ffcf8a', 14, 1.2, 3.4)
  stage.stand(
    spot(stage, 310, 76, 1),
    (b, far) => tent(b, far, '#ffc531', 5),
    1.2,
  )

  // ---- On the walls and by the water
  for (const [s, side, y, top, up] of [
    [716, -1, 14, '#ffc531', 22],
    [722, -1, 20, '#36a657', 16],
    [842, -1, 15, '#8f5bb0', 14],
  ] as const) {
    const p0 = stage.sample(s)
    const lat = side * (reach(p0, side) + 1.6 + y * 0.14)
    const at = stage.site(s, lat, y)
    stage.stand(at, (b, far) => climber(b, far, top, up), 1.5)
  }
  const wall = (s: number, side: number, y: number, out: number) => {
    const p0 = stage.sample(s)
    return stage.site(s, side * (reach(p0, side) + out), y)
  }
  const board = (
    at: ReturnType<typeof wall>,
    text: string,
    w: number,
    h: number,
    turn: number,
  ) => {
    const yaw = at.yaw + turn
    letter({ ...at, yaw }, text, 0, 0.4, w, h, 'warn')
    stage.stand({ ...at, yaw }, (b) => {
      b.kind = KIND.wood
      for (const e of [-1, 1]) b.box(DARK, e * w * 0.36, -1, -0.6, 0.3, 4, 0.3)
      b.kind = KIND.plain
    })
  }
  board(wall(776, -1, 8.4, 1.6), 'NO RUNNING', 8, 2, 0.75)
  board(wall(838, -1, 7, 1.2), 'WATERFALL: ALWAYS ON', 9, 1.9, 0.5)
  for (const [s, side, fur, turn] of [
    [862, 1, '#7a4d30', 0.5],
    [868, 1, '#5a3a26', -0.4],
    [902, -1, '#8f5f3a', 0.3],
  ] as const) {
    const p0 = stage.sample(s)
    const at = stage.site(s, side * (reach(p0, side) + 0.4), -0.7)
    stage.stand(at, (b, far) => bear(b, far, fur), 1.35, Math.PI + turn)
  }
  stage.stand(
    { ...stage.site(884, 13.2, 0.05), yaw: stage.sample(884).yaw + 0.2 },
    (b, far) => canoe(b, far, GOLD),
    1.3,
  )
  // Rocks break the falls into veils.
  const mid = stage.sample((FALLS.s0 + FALLS.s1) / 2)
  const lat = -reach(mid, -1) - 1.6
  stage.stand(
    { ...stage.site(mid.s, lat, 0), yaw: mid.yaw - Math.PI / 2 },
    breakers,
  )
  // Light behind the water, for the evening.
  for (const s of [788, 802, 816]) {
    const p0 = stage.sample(s)
    const at = stage.site(s, -reach(p0, -1) + 3, 0)
    stage.lamp(at, '#8fd8ff', 20, 1.1, 7)
  }
  b0(stage)
}

/** Lanterns on the ledges, so that the walls are not black at night. */
function b0(stage: Stage) {
  for (const [s, side, y] of [
    [704, -1, 6],
    [748, -1, 9],
    [762, 1, 7],
    [846, -1, 6],
    [880, 1, 5],
    [910, -1, 5],
  ]) {
    const p = stage.sample(s)
    const at = stage.site(s, side * (reach(p, side) + 0.9 + y * 0.12), y)
    stage.stand(at, (b, far) => {
      b.box(DARK, 0, 0.6, -0.4, 0.3, 0.3, 1.8)
      b.tube('#3a2c26', 0, 0.3, 0.5, 0.5, 0, 0.7, 0.5, 0.12, far ? 4 : 6)
      b.glow = 1
      b.tube(WARM, 0, -0.5, 0.5, 0.24, 0, 0.3, 0.5, 0.4, far ? 4 : 6)
      b.glow = 0
    })
    stage.lamp(at, '#ffb45a', 16, 1.2, 0)
  }
}
