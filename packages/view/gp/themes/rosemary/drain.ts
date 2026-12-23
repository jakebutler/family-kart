// The storm drain under the soccer field, where lost balls go.
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import { type GpBlock } from '../../../../gp/types'
import { beam, sampleAt } from '../../course'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { face, patch, prop } from './draw'
import { strokes, width } from './letters'
import { CHALK, GOLD, INK, LAWN, RED, ROYAL } from './palette'
import { baseball, soccerBall } from './park'

const [S0, S1] = ROSEMARY.drain
/** Height of the ceiling, and the drain's middle line: it runs due south. */
const TOP = 11.1
const X = 237.8
const zAt = (s: number) => -168 + (s - 652)

/** Half the drain's cross-section: metres out, and share of its height. */
const WALL: [out: number, up: number, color: string][] = [
  [12.9, -0.04, '#1f9fb4'],
  [12.9, 0.22, '#35b8c8'],
  [12.7, 0.6, '#e9f3f2'],
  [10.4, 0.88, '#d9e8ea'],
  [5.6, 1, '#c6dadf'],
  [0, 1.02, '#c6dadf'],
]

function shell(stage: Stage) {
  for (let s = S0; s < S1; s += 2) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, s + 2)
    const k = Math.round(s / 2)
    const [near, far] = stage.plot.at(s)
    for (const b of [near, far]) {
      if (b === far && k % 2) continue
      const end = b === far ? sampleAt(stage.track, s + 4) : q
      b.kind = KIND.road
      for (const side of [-1, 1])
        for (let j = 1; j < WALL.length; j++) {
          const at = (o: typeof p, [out, up]: (typeof WALL)[number]) =>
            [
              o.x - o.nx * out * side,
              o.y + (TOP - o.y) * up,
              o.z - o.nz * out * side,
            ] as const
          const [a, c] = [WALL[j - 1], WALL[j]]
          const tone = 0.95 + hash(k * 3 + j) * 0.09
          // Seen from inside: the way ahead lies to the left of one wall.
          const [u, v] = side > 0 ? [end, p] : [p, end]
          // Little sun gets in here, so the paint helps.
          b.glow = 0.12
          face(b, c[2], at(u, a), at(v, a), at(u, c), at(v, c), tone)
        }
      b.glow = 0
      b.kind = KIND.plain
    }
    // A rib every eight metres, painted by somebody with a lot of time.
    if (k % 4 === 0) {
      const tone = ['#ffc531', '#ff7f5c', '#4fd0c4', '#ff8fc0'][(k / 4) % 4]
      for (const b of [near, far]) {
        b.glow = 0.7
        for (const side of [-1, 1])
          for (let j = 1; j < WALL.length; j++) {
            const at = ([out, up]: (typeof WALL)[number]) => [
              p.x - p.nx * (out - 0.12) * side,
              p.y + (TOP - 0.14 - p.y) * up,
              p.z,
            ]
            const [a, c] = [at(WALL[j - 1]), at(WALL[j])]
            b.tube(
              tone,
              a[0],
              a[1],
              a[2],
              0.26,
              c[0],
              c[1],
              c[2],
              0.26,
              4,
              false,
            )
          }
        b.glow = 0
      }
    }
  }
  // Daylight falls through grates.
  for (const s of [674, 694, 728]) {
    const p = stage.onRoad(s)
    stage.plot.both(s, (b) => {
      b.place(p.x, TOP - 0.08, p.z, p.yaw)
      b.glow = 1
      b.box('#d5f4ff', 0, 0, 0, 7, 0.1, 3)
      b.glow = 0
      for (let i = 0; i < 6; i++)
        b.box('#3d4a55', -3 + i * 1.2, -0.12, 0, 0.3, 0.16, 3.1)
      b.home()
    })
    stage.lamps.add(p.x, TOP - 1, p.z, '#bfe6ff', 12, 0.6)
  }
  for (const s of [658, 684, 712, 738])
    for (const lat of [-8.6, 8.6]) {
      const p = stage.onRoad(s, lat)
      stage.close({ ...p, y: TOP - 1.5 }, (b) => {
        b.glow = 1
        b.box(s % 4 ? '#ffb03a' : '#46e0c8', 0, 0, 0, 1.5, 0.4, 0.6)
        b.glow = 0
        b.box('#3d4a55', 0, 0.26, 0, 1.8, 0.2, 0.9)
      })
      stage.lamps.add(p.x, TOP - 2, p.z, s % 4 ? '#ffb566' : '#5fe0cc', 11, 0.8)
    }
}

function portal(stage: Stage, s: number, turn: number, roof: number) {
  const p = stage.onRoad(s)
  const h = (v: number) => (TOP - p.y) * v
  prop(stage, turn ? S1 - 1 : S0, p.x, p.y, p.z, p.yaw + turn, (b) => {
    b.kind = KIND.stucco
    const arch = [...WALL].slice(0, -1).map(([o, u]) => [o, h(u)] as const)
    // Two halves: the opening makes one outline too hollow to fill.
    for (const m of [-1, 1]) {
      const inner = arch.map(([o, u]) => [o * m, u] as const)
      const outline = [
        ...inner,
        [0, h(1.02)] as const,
        [0, roof - p.y] as const,
        [17 * m, roof - p.y] as const,
        [17 * m, -0.4] as const,
      ]
      // In bands, as it is not convex.
      for (let j = 0; j < inner.length; j++) {
        const [a, c] = [outline[j], outline[j + 1]]
        const top = roof - p.y
        const quad = [
          [a[0], a[1]],
          [c[0], c[1]],
          [c[0], top],
          [a[0], top],
        ] as const
        if (Math.abs(a[0] - c[0]) < 0.05) continue
        plate(b, '#c3ccd0', m > 0 ? [...quad].reverse() : quad, -0.6, 0.5)
      }
      const wall = [
        [12.9 * m, -0.4],
        [17 * m, -0.4],
        [17 * m, top0(roof, p.y)],
        [12.7 * m, top0(roof, p.y)],
      ] as const
      plate(b, '#c3ccd0', m > 0 ? wall : [...wall].reverse(), -0.6, 0.5)
    }
    b.kind = KIND.plain
    b.box('#e6ebec', 0, roof - p.y + 0.25, 0, 35, 0.6, 1.6)
  })
}
const top0 = (roof: number, y: number) => roof - y

/** Balls of every game that the neighbours ever lost. */
function heaps(stage: Stage) {
  for (let i = 0; i < 40; i++) {
    const s = S0 + 8 + i * 2.05
    const side = i % 2 ? 1 : -1
    if (hash(i * 3.1) < 0.12) continue
    const r = 0.5 + hash(i * 5.3) * 0.75
    const at = stage.onRoad(s, side * (11.9 - r * 0.6))
    const [near, far] = stage.plot.at(s)
    for (const b of [near, far]) {
      if (b === far && i % 3) continue
      b.place(at.x, at.y, at.z, hash(i) * 6)
      lost(b, b === far, i, r)
      b.home()
      b.kind = KIND.plain
    }
  }
}

function lost(b: Bag, far: boolean, i: number, r: number) {
  const n = far ? 6 : 12
  switch (i % 5) {
    case 0:
      soccerBall(b, far, 0, r, 0, r)
      break
    case 1:
      baseball(b, far, 0, r, 0, r)
      break
    case 2:
      // Tennis.
      ball(b, '#d6ee3a', 0, r, 0, r, undefined, n, n / 2)
      if (!far)
        b.tube(
          '#ffffff',
          -r * 0.3,
          r,
          0,
          r * 1.02,
          -r * 0.18,
          r,
          0,
          r * 1.02,
          12,
          false,
        )
      break
    case 3:
      // Basketball.
      ball(b, '#ee7a2e', 0, r, 0, r, undefined, n, n / 2)
      if (!far)
        for (const d of [0, 1])
          b.tube(
            INK,
            d ? 0 : -0.04,
            r - (d ? 0.04 : 0),
            0,
            r * 1.02,
            d ? 0 : 0.04,
            r + (d ? 0.04 : 0),
            0,
            r * 1.02,
            12,
            false,
          )
      break
    default:
      // A beach ball, or one from a gym.
      ball(
        b,
        (_, k) => [RED, CHALK, ROYAL, GOLD][Math.floor(k / 2) % 4],
        0,
        r,
        0,
        r,
        undefined,
        far ? 8 : 16,
        far ? 4 : 8,
      )
  }
}

/** Grass over the drain, where the ground was cut for its two mouths. */
function roof(stage: Stage) {
  const { land } = stage
  const step = 4
  for (const [z0, z1] of [
    [zAt(S0) - 6, zAt(S0) + 22],
    [zAt(706), zAt(S1) + 14],
  ])
    for (let z = z0; z < z1; z += step)
      for (let x = X - 36; x < X + 36; x += step) {
        // The trenches stay open.
        const open = z < zAt(S0) || z >= zAt(S1)
        if (open && Math.abs(x + 2 - X) < 26) continue
        const b = stage.plot.at(z < -140 ? S0 + 4 : S1 - 14)
        const v = (dx: number, dz: number) => {
          const h = land.height(x + dx, z + dz) + 0.14
          return [x + dx, Math.max(h, TOP + 0.4), z + dz] as const
        }
        const seed = x * 0.7 + z * 1.3
        for (const bag of b) {
          bag.kind = KIND.leaf
          face(
            bag,
            LAWN[Math.floor(hash(seed) * 4)],
            v(0, step),
            v(step, step),
            v(0, 0),
            v(step, 0),
          )
          bag.kind = KIND.plain
        }
      }
  // Letters for those who fly over.
  const text = 'HOME RUN!'
  const cell = 1.36
  const left = X + (width(text) * cell) / 2
  strokes(text, (col, row, run) => {
    // Read by karts that fly south, so east is on their left.
    const x1 = left - col * cell
    const x0 = x1 - run * cell
    const zt = zAt(724) + (4 - row) * cell * -1.7 + 4
    const [a, c] = [zt, zt + cell * 1.7]
    const v = (x: number, z: number) =>
      [x, Math.max(land.height(x, z) + 0.14, TOP + 0.4) + 0.6, z] as const
    for (const b of stage.plot.at(S1 - 14))
      face(b, CHALK, v(x0, c), v(x1, c), v(x0, a), v(x1, a))
  })
}

/** The pillar between the two barrels. */
export function pier(stage: Stage, o: GpBlock) {
  for (let s = o.s0; s < o.s1; s += 2) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, s + 2)
    const k = Math.round(s / 2)
    for (const b of stage.plot.at(s)) {
      b.kind = KIND.road
      beam(b, p, q, 0, 0, -0.2, TOP - p.y, 1.9, '#9fb0b6')
      b.kind = KIND.plain
      beam(b, p, q, 0, 0, 0.1, 1.5, 2, k % 2 ? GOLD : INK)
    }
  }
  const p = stage.onRoad(o.s0)
  prop(stage, o.s0, p.x, p.y, p.z, p.yaw, (b, far) => {
    // Its nose is padded with old tires.
    for (let i = 0; i < 4; i++)
      b.tube(
        i % 2 ? '#f4f6f8' : RED,
        0,
        i * 0.9,
        0.3,
        1.25,
        0,
        i * 0.9 + 0.8,
        0.3,
        1.25,
        far ? 6 : 12,
      )
    b.glow = 1
    for (const m of [-1, 1])
      plate(
        b,
        '#ffc531',
        [
          [m * 0.35, 4.1],
          [m * 1.9, 4.7],
          [m * 0.35, 5.3],
        ],
        0.1,
        0.4,
      )
    b.glow = 0
  })
}

export function* drain(stage: Stage): Generator<string, void> {
  shell(stage)
  yield 'shell'
  portal(stage, S0, 0, 12.9)
  portal(stage, S1, Math.PI, 12.2)
  heaps(stage)
  yield 'heaps'
  roof(stage)
  yield 'roof'
  const p = stage.onRoad(S0)
  stage.signs.add(
    'LOST BALLS THIS WAY',
    'board',
    p.x,
    p.y + 6.05,
    p.z + -0.62,
    p.yaw,
    12,
    1.6,
    false,
  )
  const wall = (
    s: number,
    side: number,
    text: string,
    w: number,
    h: number,
    up: number,
  ) => {
    const at = stage.onRoad(s, side * 12.3)
    stage.signs.add(
      text,
      { back: '#2f8f9a', edge: '#ffc531', ink: '#ffffff', lit: true },
      at.x,
      at.y + up,
      at.z,
      at.p.yaw + side * 0.9,
      w,
      h,
      false,
    )
  }
  wall(676, -1, 'BALL RETIREMENT HOME', 9, 2, 3)
  wall(690, 1, 'THE ALLIGATOR IS ON VACATION', 9, 2, 3)
  wall(734, -1, 'ECHO! ECHO! ECHO!', 8, 2, 3)
  // A trickle down the middle that points the way.
  for (let s = 656; s < 700; s += 7) {
    patch(stage, s, s + 2.4, 4, 6.4, '#46e0c8')
  }
  void ink
}
