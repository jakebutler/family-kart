// A Bug's Life: the lawn that Jed was going to mow, seen from below.
import { pick, put, sampleAt } from '../../course'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { figure } from '../../people'
import { ball, hoop, lathe, pipe } from '../../shapes'
import type { GpBlock } from '../../../../gp/types'
import type { Stage } from '../../stage'
import type { Model } from '../../stamps'
import { thicket } from './creek'
import { chalk, prop } from './draw'
import {
  BLADES,
  CLOCK,
  CLOVER,
  DAISY,
  dew,
  FALLEN,
  FIDDLE,
  PEBBLES,
  STONE,
  TOADSTOOL,
} from './jungle'
import { CREAM, INK, RED, ROYAL, STEEL, TERRACOTTA } from './palette'
import { words } from './room'

const { sin, cos, PI, abs, sqrt, min, max } = Math

const site = (stage: Stage, s: number, lat: number) => stage.site(s, lat)

function grow(
  stage: Stage,
  m: Model,
  s: number,
  lat: number,
  size: number,
  hues?: string[],
  turn?: number,
) {
  const at = site(stage, s, lat)
  stage.plot.both(at.s, (b) =>
    b.stamp(m, {
      x: at.x,
      y: at.y - 0.2,
      z: at.z,
      turn: turn ?? hash(s * 3.3 + lat) * 6.3,
      size,
      hues,
    }),
  )
}

/** A thing as big as a house that somebody forgot on the grass. */
function leave(
  stage: Stage,
  s: number,
  lat: number,
  draw: (b: Bag, far: boolean) => void,
  scale = 1,
  turn = 0,
  up = 0,
) {
  const at = site(stage, s, lat)
  prop(stage, s, at.x, at.y + up, at.z, at.p.yaw + turn, draw, scale)
}

/** Orange fizz, lying on its side, with a hole to look into. */
function can(b: Bag, far: boolean) {
  const n = far ? 12 : 44
  const from = b.pos.length
  b.kind = KIND.gloss
  lathe(
    b,
    (r: number, k: number) =>
      r === 1 || r === 5 ? '#fff3dc' : (k + r) % 11 < 2 ? '#ffb23c' : '#ff7a1f',
    0,
    0,
    0,
    [
      [1.36, 0.14],
      [1.5, 0.42],
      [1.5, 0.9],
      [1.5, 2.2],
      [1.5, 3.4],
      [1.5, 4.7],
      [1.46, 4.96],
      [1.3, 5.3],
    ],
    n,
  )
  b.kind = KIND.steel
  lathe(
    b,
    '#dfe5ea',
    0,
    0,
    0,
    [
      [0, 0.24],
      [1.1, 0.16],
      [1.2, 0.02],
      [1.36, 0.14],
    ].reverse() as [number, number][],
    n,
  )
  lathe(
    b,
    '#dfe5ea',
    0,
    0,
    0,
    [
      [1.3, 5.3],
      [1.32, 5.42],
      [1.24, 5.42],
      [1.2, 5.26],
      [0, 5.26],
    ],
    n,
  )
  b.kind = KIND.plain
  lathe(
    b,
    '#2a1408',
    0.3,
    5.28,
    0,
    [
      [0.55, 0],
      [0, 0.01],
    ],
    far ? 8 : 22,
  )
  b.kind = KIND.steel
  b.box('#c4ccd4', -0.42, 5.4, 0, 1, 0.08, 0.56)
  b.kind = KIND.plain
  if (!far) {
    const at = b.pos.length
    words(b, 'FIZZ', 0, 0, 0, 1.5, CREAM, 0.05)
    // Printed round the can, to be read when it lies.
    b.rework(at, (v) => {
      const e = v.y / 1.5 - 0.5
      v.set(sin(e) * (1.52 + v.z), 2.7 + v.x, cos(e) * (1.52 + v.z))
    })
  }
  b.rework(from, (v) => v.set(v.y - 2.6, v.x + 1.46, v.z))
  // What ran out of it.
  b.kind = KIND.wet
  const c = ink('#ff9a2e')
  const mid = b.vert(4, 0.12, 0.2, c)
  let old = -1
  for (let k = 0; k <= 26; k++) {
    const e = (k / 26) * PI * 2
    const r = 1.7 + 0.5 * sin(e * 3 + 1) + 0.3 * sin(e * 5)
    const now = b.vert(4 + cos(e) * r * 1.3, 0.1, 0.2 + sin(e) * r, c)
    if (old >= 0) b.tri(mid, now, old)
    old = now
  }
  b.kind = KIND.plain
}

/** Half a cookie: chocolate chips like manholes. */
function cookie(b: Bag, far: boolean) {
  const n = far ? 14 : 48
  const from = b.pos.length
  b.kind = KIND.straw
  lathe(
    b,
    (r: number, k: number) =>
      r < 2 ? '#b97834' : hash(k * 3.1 + r) > 0.5 ? '#dca35a' : '#d3964c',
    0,
    0,
    0,
    [
      [3.1, 0.1],
      [3.5, 0.3],
      [3.5, 0.62],
      [3.2, 0.9],
      [2, 1.04],
      [0, 1.1],
    ],
    n,
  )
  b.kind = KIND.gloss
  for (let k = 0; k < (far ? 7 : 19); k++) {
    const r = 3 * sqrt((k + 0.5) / 19)
    const e = k * 2.4
    ball(
      b,
      k % 3 ? '#4a2412' : '#5c2f18',
      cos(e) * r,
      0.98 - r * 0.03,
      sin(e) * r,
      0.36 + hash(k) * 0.2,
      0.26,
      far ? 6 : 14,
      far ? 4 : 8,
    )
  }
  // It leans on something, as cookies do.
  b.rework(from, (v) =>
    v.set(
      v.x,
      v.z * sin(1.05) + 3.0 + v.y * cos(1.05) * 0.4,
      -v.z * cos(1.05) + v.y,
    ),
  )
  b.kind = KIND.plain
}

function strawberry(b: Bag, far: boolean) {
  const n = far ? 10 : 36
  b.kind = KIND.gloss
  lathe(
    b,
    '#e2263a',
    0,
    0,
    0,
    [
      [0, 0],
      [0.34, 0.14],
      [0.78, 0.72],
      [1.06, 1.42],
      [1.08, 1.9],
      [0.84, 2.3],
      [0.36, 2.44],
      [0, 2.42],
    ],
    n,
  )
  if (!far)
    for (let k = 0; k < 90; k++) {
      const u = (k + 0.5) / 90
      const y = 0.2 + u * 2.05
      const r =
        y < 1.7
          ? 0.2 + 0.9 * sin(min(1, y / 1.7) * PI * 0.5)
          : 1.08 - (y - 1.7) ** 2 * 0.7
      const e = k * 2.4
      ball(b, '#ffd76a', cos(e) * r, y, sin(e) * r, 0.05, 0.08, 6, 4)
    }
  b.kind = KIND.foliage
  for (let k = 0; k < 7; k++) {
    const e = (k / 7) * PI * 2
    const c = ink(k % 2 ? '#4fa03a' : '#5cb646')
    const v = [
      b.vert(cos(e - 0.4) * 0.24, 2.46, sin(e - 0.4) * 0.24, c),
      b.vert(cos(e + 0.4) * 0.24, 2.46, sin(e + 0.4) * 0.24, c),
      b.vert(cos(e) * 0.75, 2.6, sin(e) * 0.75, c, 1.1),
      b.vert(cos(e) * 1.15, 2.2, sin(e) * 1.15, c, 0.9),
    ]
    b.sheet(v[0], v[1], v[2])
    b.sheet(v[0], v[2], v[3])
    b.sheet(v[1], v[2], v[3])
  }
  b.kind = KIND.plain
  pipe(
    b,
    '#7cb84a',
    [
      [0, 2.4, 0],
      [0.1, 2.9, 0],
      [0.4, 3.3, 0.1],
    ],
    0.09,
    far ? 4 : 9,
  )
}

/** A plastic fork, planted like a flag. */
function fork(b: Bag, far: boolean) {
  b.kind = KIND.gloss
  b.bevel = 0.12
  b.box('#ff6a5a', 0, 7, 0, 0.9, 9, 0.34)
  b.box('#ff6a5a', 0, 2.6, 0, 2.6, 1.5, 0.36)
  for (const x of [-1.08, -0.36, 0.36, 1.08])
    b.box('#ff6a5a', x, 0.4, 0, 0.42, 3.8, 0.32)
  b.bevel = 0
  b.kind = KIND.plain
  ball(b, '#ff6a5a', 0, 11.5, 0, 0.52, 0.5, far ? 6 : 14, 8)
}

/** The kind of sprinkler that goes tschik, tschik, tschik. */
function sprinkler(b: Bag, far: boolean) {
  const n = far ? 8 : 30
  b.kind = KIND.metal
  for (const e of [0, 2.1, 4.2])
    b.tube(
      '#3f8f58',
      0,
      3,
      0,
      0.42,
      cos(e) * 4.6,
      0,
      sin(e) * 4.6,
      0.3,
      far ? 5 : 12,
    )
  b.kind = KIND.steel
  lathe(
    b,
    '#d8a83c',
    0,
    2.2,
    0,
    [
      [0.9, 0],
      [1, 0.4],
      [0.7, 0.9],
      [0.62, 3],
      [0.95, 3.3],
      [0.95, 3.9],
      [0.6, 4.2],
      [0.5, 5.2],
      [0, 5.3],
    ],
    n,
  )
  pipe(
    b,
    '#d8a83c',
    [
      [0, 6.4, 0],
      [0, 7.4, 0.6],
      [0, 8, 2.4],
    ],
    (u) => 0.55 - 0.2 * u,
    far ? 5 : 14,
  )
  // The hammer that knocks it on.
  pipe(
    b,
    '#c4ccd4',
    [
      [0, 7, 0],
      [0.6, 7.6, -0.8],
      [0.5, 8.4, 1.4],
      [0.2, 8.3, 2.8],
    ],
    0.16,
    far ? 4 : 8,
  )
  b.kind = KIND.rubber
  pipe(
    b,
    '#3fae5e',
    [
      [0, 1.6, 0],
      [1.2, 0.8, -3],
      [5, 0.6, -8],
      [14, 0.6, -13],
    ],
    0.62,
    far ? 6 : 16,
  )
  b.kind = KIND.plain
}

/** A lamp for garden paths. By night it is the moon down here. */
function solar(b: Bag, far: boolean) {
  const n = far ? 8 : 28
  b.kind = KIND.steel
  b.tube(STEEL, 0, -1, 0, 0.34, 0, 8, 0, 0.3, far ? 5 : 14)
  lathe(
    b,
    '#3a4250',
    0,
    8,
    0,
    [
      [0.6, 0],
      [1.7, 0.4],
      [1.8, 0.7],
      [1.5, 0.8],
    ],
    n,
  )
  b.kind = KIND.bulb
  b.glow = 0.9
  b.phase = 0.2
  lathe(
    b,
    '#ffe6a0',
    0,
    8.8,
    0,
    [
      [1.3, 0],
      [1.5, 1.4],
      [1.3, 2.6],
    ],
    n,
  )
  b.glow = 0
  b.phase = 0
  b.kind = KIND.steel
  lathe(
    b,
    '#3a4250',
    0,
    11.3,
    0,
    [
      [1.4, 0],
      [2.5, 0.1],
      [2.4, 0.5],
      [0.6, 1.2],
      [0, 1.2],
    ],
    n,
  )
  b.kind = KIND.glass
  b.box('#22336e', 0, 12.3, 0, 1.6, 0.2, 1.6)
  b.kind = KIND.plain
}

/** The note on the fridge got no answer, so it is out here now. */
function note(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#e8c48a', 0, 3.6, 0, 0.9, 9, 0.34)
  b.kind = KIND.cardboard
  b.box('#fff27a', 0, 6.4, 0.3, 8.8, 6.6, 0.16, { z: -0.04 })
  b.kind = KIND.tape
  b.box('#e8f0f2', 0, 9.6, 0.42, 3, 0.9, 0.06, { z: 0.06 })
  b.kind = KIND.plain
  if (far) return
  words(b, 'JED,', -2.4, 7.9, 0.42, 0.95, INK, 0.05)
  words(b, 'THE LAWN?', 0, 6.3, 0.42, 0.98, INK, 0.05)
  words(b, 'THERESA', 1.2, 4.2, 0.42, 0.62, RED, 0.05)
}

/** A lost golf ball, a match, a button: the furniture of the undergrowth. */
function golfBall(b: Bag, far: boolean) {
  b.kind = KIND.gloss
  const n = far ? 10 : 40
  ball(
    b,
    (r: number, k: number) => ((r + k) % 2 ? '#ffffff' : '#e4e8ec'),
    0,
    1.7,
    0,
    1.75,
    undefined,
    n,
    far ? 7 : 24,
  )
  b.kind = KIND.plain
}

function acorn(b: Bag, far: boolean) {
  const n = far ? 8 : 28
  b.kind = KIND.gloss
  lathe(
    b,
    '#b9772e',
    0,
    0,
    0,
    [
      [0, 0],
      [0.16, 0.12],
      [0.66, 0.6],
      [0.9, 1.4],
      [0.86, 2],
    ],
    n,
  )
  b.kind = KIND.straw
  lathe(
    b,
    (r: number, k: number) => ((r + k) % 2 ? '#8a5a30' : '#7a4c26'),
    0,
    1.9,
    0,
    [
      [0.9, -0.1],
      [1.12, 0],
      [1.06, 0.5],
      [0.6, 0.9],
      [0, 1],
    ],
    n,
  )
  b.kind = KIND.wood
  pipe(
    b,
    '#6e4a30',
    [
      [0, 2.8, 0],
      [0.1, 3.2, 0],
      [0.4, 3.5, 0],
    ],
    0.13,
    far ? 4 : 8,
  )
  b.kind = KIND.plain
}

/** The mound of somebody who also was told to do something about the lawn. */
function mound(stage: Stage) {
  leave(stage, 1140, -20, (b, far) => {
    b.kind = KIND.dirt
    lathe(
      b,
      (_r: number, k: number) => pick(['#7d5d3c', '#6e4f31', '#8a6844'], k),
      0,
      -0.4,
      0,
      [
        [7.4, 0],
        [5.6, 1.6],
        [3.4, 3.1],
        [2.4, 3.3],
        [1.9, 2.7],
        [0, 1.4],
      ],
      far ? 10 : 34,
    )
    for (let k = 0; k < (far ? 5 : 16); k++) {
      const e = k * 2.4
      const r = 5 + hash(k) * 3.6
      b.lump(
        pick(['#7d5d3c', '#94714c'], k),
        cos(e) * r,
        0.4,
        sin(e) * r,
        0.5 + hash(k * 3) * 0.7,
        0.5,
        0.6,
        k,
        1,
      )
    }
    b.kind = KIND.wood
    b.box('#e8c48a', 5.2, 3, 1.4, 0.4, 5.6, 0.2)
    b.kind = KIND.cardboard
    b.box('#f3dcae', 5.2, 5, 1.6, 5, 2, 0.2, { z: 0.06 })
    b.kind = KIND.plain
    if (!far) words(b, 'NOT IN', 5.2, 4.6, 1.75, 0.8, INK, 0.05)
  })
}

/** What fell over in the middle of the way, and what grew out of it since. */
export function pot(stage: Stage, block: GpBlock): boolean {
  if (block.look !== 'pot') return false
  const mid = (block.lat0 + block.lat1) / 2
  const p = stage.onRoad(1127, mid)
  prop(stage, 1127, p.x, p.y, p.z, p.yaw, (b, far) => {
    // It lies along the way. Whoever comes looks right into it.
    const n = far ? 14 : 48
    const from = b.pos.length
    b.kind = KIND.plaster
    lathe(
      b,
      (r: number, k: number) =>
        hash(k * 1.7 + r * 5) > 0.86 ? '#d98a62' : TERRACOTTA,
      0,
      0,
      0,
      [
        [2.62, 0.1],
        [2.86, 0.14],
        [2.9, 1.5],
        [2.6, 1.62],
        [2.52, 1.7],
        [2.3, 5],
        [2, 8.6],
        [1.9, 9],
        [0, 9],
      ],
      n,
    )
    lathe(
      b,
      '#9a4426',
      0,
      0,
      0,
      [
        [0, 3.4],
        [2.3, 3.2],
        [2.62, 0.1],
      ],
      n,
    )
    b.rework(from, (v) => v.set(v.x, v.z + 2.55, 5.5 - v.y))
    b.kind = KIND.gloss
    // A painted band: Everlyn, aged four.
    for (let k = 0; k < (far ? 0 : 14); k++) {
      const e = (k / 14) * PI * 2
      const [x, y] = [cos(e) * 2.94, sin(e) * 2.94 + 2.55]
      if (y < 0.1) continue
      ball(
        b,
        ['#ffc531', '#46b4ff', '#ff7ac4', '#9be36a'][k % 4],
        x,
        y,
        4.7,
        0.34,
        undefined,
        12,
        8,
      )
    }
    b.kind = KIND.dirt
    b.lump('#4e3826', 0, 0.8, 4.4, 2.3, 1.5, 2.2, 3, 2)
    b.lump('#5c4430', 0.5, 0.2, 7, 1.7, 0.8, 1.3, 5, 2)
    // Two eyes that do not want any trouble.
    b.kind = KIND.bulb
    b.glow = 0.9
    b.phase = 0.86
    for (const x of [-0.5, 0.5])
      ball(b, '#ffe27a', x, 3.1, 2.4, 0.3, undefined, far ? 6 : 14, 8)
    b.glow = 0
    b.phase = 0
    b.kind = KIND.gloss
    for (const x of [-0.5, 0.5])
      ball(b, '#14100e', x, 3.1, 2.66, 0.12, undefined, 8, 6)
    b.kind = KIND.plain
  })
  // Shards, earth, and a geranium that took it well.
  const q = stage.onRoad(1139, mid)
  prop(stage, 1139, q.x, q.y, q.z, q.yaw, (b, far) => {
    b.kind = KIND.dirt
    b.lump('#5c4430', 0, 0.3, 0, 2.1, 1.7, 6.2, 9, 3)
    b.lump('#4e3826', 0.3, 0.6, 3, 1.7, 1.5, 3, 12, 2)
    b.kind = KIND.plaster
    for (let k = 0; k < 5; k++) {
      const v = [0, 1, 2, 3].map((j) => {
        const e = j * 1.57 + k
        return b.vert(
          -1.4 + (k % 3) * 1.3 + cos(e) * (0.8 + hash(k + j) * 0.5),
          1.1 + hash(k * 3) * 0.8 + sin(e) * 0.7,
          -4 + k * 1.9 + sin(e) * 0.5,
          ink(k % 2 ? TERRACOTTA : '#d98a62'),
        )
      })
      b.sheet(v[0], v[1], v[2])
      b.sheet(v[0], v[2], v[3])
    }
    for (let k = 0; k < 7; k++) {
      const [x, z] = [(hash(k * 3) - 0.5) * 2.6, -4.6 + k * 1.5]
      const h = 5.4 + hash(k) * 4.4
      const lean = (hash(k * 5) - 0.5) * 3
      b.kind = KIND.plain
      pipe(
        b,
        '#5c9a3c',
        [
          [x, 1, z],
          [x + lean * 0.3, h * 0.6, z],
          [x + lean, h, z + 0.4],
        ],
        (u) => 0.22 - 0.1 * u,
        far ? 4 : 9,
      )
      b.kind = KIND.foliage
      for (let l = 0; l < 3; l++) {
        const [e, y] = [l * 2.2 + k, 2.4 + l * 1.4]
        const R0 = 1.5
        const c = ink('#4f9a3e')
        const m = b.vert(x + cos(e) * 0.4, y, z + sin(e) * 0.4, ink('#a9d86a'))
        let old = -1
        for (let j = 0; j <= (far ? 7 : 18); j++) {
          const g = (j / (far ? 7 : 18)) * PI * 2
          const r = R0 * (0.86 + 0.14 * cos(g * 7))
          const now = b.vert(
            x + cos(e) * R0 + cos(g) * r,
            y + 0.5 + 0.3 * cos(g * 7),
            z + sin(e) * R0 + sin(g) * r,
            c,
          )
          if (old >= 0) b.sheet(m, old, now)
          old = now
        }
      }
      // Heads of many small flowers.
      const tone = k % 3 ? '#ff4a5a' : '#ff86b4'
      for (let f = 0; f < (far ? 8 : 26); f++) {
        const g = f * 2.4
        const v = 1 - f / 18
        const w = sqrt(max(0, 1 - v * v))
        const [fx, fy, fz] = [
          x + lean + cos(g) * w * 1.15,
          h + 0.5 + v * 0.9,
          z + 0.4 + sin(g) * w * 1.15,
        ]
        for (let j = 0; j < 5; j++) {
          const o = (j / 5) * PI * 2
          const a0 = b.vert(fx, fy, fz, ink('#fff0c0'))
          const a1 = b.vert(
            fx + cos(o) * 0.36,
            fy + 0.1,
            fz + sin(o) * 0.36,
            ink(tone),
          )
          const a2 = b.vert(
            fx + cos(o + 1) * 0.36,
            fy + 0.12,
            fz + sin(o + 1) * 0.36,
            ink(tone),
            0.9,
          )
          b.sheet(a0, a1, a2)
        }
      }
    }
    b.kind = KIND.plain
    if (!far) dew(b, 1.2, 2.3, 2, 0.4)
  })
  return true
}

/** The hose, on its way to the sprinkler, makes a gate over the path. */
function gate(stage: Stage) {
  const p = stage.onRoad(1212)
  prop(stage, 1199, p.x, p.y, p.z, p.yaw, (b, far) => {
    b.kind = KIND.rubber
    const path = Array.from(
      { length: far ? 9 : 26 },
      (_, k): [number, number, number] => {
        const u = k / (far ? 8 : 25)
        const e = u * PI
        return [-cos(e) * 17, sin(e) * 13.4 - 1, 2.4 * sin(e * 2)]
      },
    )
    pipe(b, '#3fae5e', path, 0.95, far ? 7 : 20)
    b.kind = KIND.steel
    for (const [i, x] of [
      [6, 0],
      [18, 0],
    ] as const) {
      void x
      const q = path[min(path.length - 1, far ? Math.round(i / 3.2) : i)]
      hoop(b, '#d8a83c', q[0], q[1], q[2], 1.1, 0.3, 0.7, far ? 8 : 20)
    }
    b.kind = KIND.plain
    if (far) return
    // Drops hang along its belly, waiting for a neck.
    for (let k = 5; k < 21; k += 2) {
      const q = path[k]
      dew(b, q[0], q[1] - 1.15, q[2], 0.18 + 0.12 * hash(k))
    }
  })
}

/** Crumbs, dropped by one kind of traveller for another. */
function picnic(stage: Stage) {
  const at = site(stage, 1080, -24)
  prop(stage, 1080, at.x, at.y + 0.4, at.z, at.p.yaw + 0.3, (b, far) => {
    b.kind = KIND.fabric
    // A corner of the cloth, red and white, that hangs over the grass.
    const n = far ? 6 : 16
    let old: number[] | null = null
    for (let i = 0; i <= n; i++) {
      const now: number[] = []
      for (let j = 0; j <= n; j++) {
        const [x, z] = [(i / n) * 22 - 11, (j / n) * 22 - 11]
        const c =
          (Math.floor((i / n) * 8) + Math.floor((j / n) * 8)) % 2
            ? '#e5382f'
            : '#fff6ea'
        now.push(b.vert(x, 0.5 * sin(x * 0.5) * cos(z * 0.44) + 0.5, z, ink(c)))
      }
      if (old)
        for (let j = 0; j < n; j++) {
          b.sheet(old[j], old[j + 1], now[j + 1])
          b.sheet(old[j], now[j + 1], now[j])
        }
      old = now
    }
    b.kind = KIND.plain
  })
  leave(stage, 1076, -18.5, cookie, 1.1, 0.5)
  leave(stage, 1088, -17.4, strawberry, 1.5, 0.4)
  leave(stage, 1085.5, -20, strawberry, 1.2, 1.4)
  leave(stage, 1094, -19, fork, 1.1, 0.5)
  leave(stage, 1071, 17, can, 1.35, -0.5)
  for (let k = 0; k < 40; k++) {
    const s = 1074 + hash(k * 3.1) * 16
    const side = k % 3 ? -1 : 1
    const lat = side * (10.6 + hash(k * 7.7) * 5)
    const q = site(stage, s, lat)
    prop(stage, s, q.x, q.y + 0.1, q.z, k, (b) => {
      b.kind = KIND.straw
      b.lump(
        pick(['#dca35a', '#e8bc7c', '#c98a44'], k),
        0,
        0.2,
        0,
        0.3 + hash(k) * 0.4,
        0.3,
        0.34,
        k,
        1,
      )
      b.kind = KIND.plain
    })
  }
}

function furniture(stage: Stage) {
  picnic(stage)
  leave(stage, 1062, -16.4, note, 1, 0.3)
  leave(stage, 1108, 17.5, golfBall, 1.3, 0.4)
  leave(stage, 1131, 21, solar, 1.15, 0)
  const lamp = site(stage, 1131, 21)
  stage.lamp(lamp, '#ffdf9a', 34, 1.3, 11.5)
  leave(stage, 1193, 20, sprinkler, 1.25, 0.6)
  leave(stage, 1115, -17, acorn, 1.5, 0.2)
  leave(stage, 1117.5, -18.6, acorn, 1.1, 1.8)
  mound(stage)
  gate(stage)
  leave(
    stage,
    1176,
    -17.4,
    (b, far) => {
      // A gnome who is asleep on the job of looking after the place.
      figure(b, {
        pose: 'hips',
        top: '#2fa05a',
        pants: '#5a4632',
        hair: '#f4f1ea',
        beard: true,
        belly: 1.5,
      })
      b.kind = KIND.gloss
      lathe(
        b,
        ROYAL,
        0,
        1.66,
        -0.01,
        [
          [0.2, -0.02],
          [0.215, 0.02],
          [0.17, 0.2],
          [0.1, 0.48],
          [0.035, 0.74],
          [0, 0.82],
        ],
        far ? 8 : 26,
      )
      lathe(
        b,
        '#fff3dc',
        0,
        1.32,
        0.09,
        [
          [0, -0.42],
          [0.08, -0.26],
          [0.16, 0.02],
          [0.15, 0.16],
          [0, 0.2],
        ],
        far ? 7 : 20,
      )
      b.kind = KIND.plain
    },
    5,
    0.5,
  )
  // Buttons, a penny and a marble for whoever looks.
  leave(
    stage,
    1150,
    16.6,
    (b, far) => {
      b.kind = KIND.gloss
      const from = b.pos.length
      lathe(
        b,
        '#46b4ff',
        0,
        0,
        0,
        [
          [1.7, 0],
          [2, 0.2],
          [2, 0.5],
          [1.6, 0.6],
          [1.5, 0.45],
          [0, 0.45],
        ],
        far ? 12 : 40,
      )
      for (const [x, z] of [
        [-0.5, -0.5],
        [0.5, -0.5],
        [-0.5, 0.5],
        [0.5, 0.5],
      ])
        lathe(
          b,
          '#123a5a',
          x,
          0.45,
          z,
          [
            [0.24, 0.02],
            [0, 0.03],
          ],
          12,
        )
      b.rework(from, (v) => v.set(v.x, v.z * 0.94 + 1.8, v.y - v.z * 0.34))
      b.kind = KIND.plain
    },
    1.1,
  )
}

/** What lies on the path, flat enough to drive over: petals, seeds, straw. */
function litter(stage: Stage) {
  const { track } = stage
  const at = { x: 0, y: 0, z: 0 }
  for (let i = 0; i < 240; i++) {
    const s = 1064 + hash(i * 1.37) * 143
    const p = sampleAt(track, s)
    const h = (k: number) => hash(i * 3.1 + k * 7.7)
    // More of it toward the edges, where no wheels go.
    const u = h(1) * 2 - 1
    const lat = abs(u) ** 0.6 * (u < 0 ? -1 : 1) * (p.leftW - 0.4)
    if (s > 1119 && s < 1149 && lat > -5 && lat < 1.6) continue
    put(p, lat, 0.04, at)
    const turn = h(2) * 6.3
    const pebble = i % 4 === 0
    const [c, x] = [cos(turn), sin(turn)]
    if (pebble)
      stage.plot.both(s, (b) =>
        b.stamp(PEBBLES, {
          x: at.x,
          y: at.y - 0.12,
          z: at.z,
          turn,
          size: 0.5 + h(3) * 0.7,
          hues: ['#9a7a58', '#b59a78', '#7f6b56', '#c9b592'],
        }),
      )
    else {
      const [b] = stage.plot.at(s)
      const petal = i % 4 === 1
      b.kind = petal ? KIND.fabric : KIND.straw
      const long = petal ? 0.9 + h(4) * 0.7 : 1.6 + h(4) * 2.4
      const wide = petal ? 0.36 : 0.09
      const tone = petal
        ? pick(['#fff6ee', '#ffd3e6', '#fff0b8'], i)
        : pick(['#c9a860', '#a9803f', '#8b9a45', '#d8bd7a'], i)
      const n = petal ? 6 : 3
      let old: number[] | null = null
      for (let k = 0; k <= n; k++) {
        const v = k / n
        const w = wide * (petal ? sin(PI * (0.08 + v * 0.84)) : 1)
        const y = (petal ? 0.16 * (v - 0.4) ** 2 : 0.05 * sin(v * PI)) * long
        const row = [-1, 1].map((e) => {
          const [a, d] = [(v - 0.5) * long, e * w]
          return b.vert(
            at.x + a * c + d * x,
            at.y + y,
            at.z + a * x - d * c,
            ink(tone),
            0.9 + 0.1 * e,
          )
        })
        if (old) {
          b.sheet(old[0], old[1], row[1])
          b.sheet(old[0], row[1], row[0])
        }
        old = row
      }
      b.kind = KIND.plain
    }
  }
  // Young grass on the edge, no higher than a kart.
  for (let i = 0; i < 230; i++) {
    const s = 1064 + hash(i * 2.93) * 143
    const p = sampleAt(track, s)
    const side = i % 2 ? 1 : -1
    const lat = side * (p.leftW + 0.9 - hash(i * 5.3) ** 2 * 2.6)
    put(p, lat, -0.05, at)
    stage.plot.both(s, (b) =>
      b.stamp(BLADES[i % BLADES.length], {
        x: at.x,
        y: at.y,
        z: at.z,
        turn: hash(i * 7.1) * 6.3,
        size: 1.1 + hash(i * 4.7) * 2.1,
        phase: hash(i * 1.3),
      }),
    )
  }
}

/** A flat patch with a soft edge, for whatever has pressed on the soil. */
function dent(
  b: Bag,
  x: number,
  y: number,
  rx: number,
  ry: number,
  squeeze = 0,
) {
  const n = squeeze ? 30 : 16
  const ring = (r: number, up: number, c: string) =>
    Array.from({ length: n }, (_, k) => {
      const a = (k / n) * PI * 2
      const v = sin(a)
      // A sole: broad at the ball, narrow in the middle, round at the heel.
      const w = squeeze
        ? rx * (0.74 + 0.22 * sin(v * 2.6 - 0.5) + 0.16 * v * v)
        : rx
      return b.vert(x + cos(a) * w * r, y + v * ry * r, up, ink(c))
    })
  const mid = b.vert(x, y, 0.1, ink('#5a4026'))
  const deep = ring(0.86, 0.1, '#664a2c')
  const rim = ring(1.02, 0.6, '#b58a5a')
  const out = ring(1.18, 0, '#a57a4c')
  for (let k = 0; k < n; k++) {
    const m = (k + 1) % n
    b.tri(mid, deep[k], deep[m])
    for (const [p, q] of [
      [deep, rim],
      [rim, out],
    ]) {
      b.tri(p[k], q[k], q[m])
      b.tri(p[k], q[m], p[m])
    }
  }
}

/** Who ran down here in new trainers, and who ran after them, on four feet. */
function prints(stage: Stage) {
  let n = 0
  for (let s = 1068; s < 1204; s += 8.6) {
    const i = n++
    const path = 4.4 * sin(s * 0.045 + 0.6)
    if (s > 1112 && s < 1152) continue
    chalk(
      stage,
      s,
      path + (i % 2 ? 1.5 : -1.5),
      (b) => {
        b.kind = KIND.dirt
        dent(b, 0, 0, 0.95, 2.35, 1)
        for (let k = 0; k < 6; k++) {
          const y = -1.8 + k * 0.72
          const w = [0.36, 0.46, 0.3, 0.56, 0.62, 0.46][k]
          const c = ink('#8a6640')
          const v = [
            b.vert(-w, y, 0.9, c),
            b.vert(w, y, 0.9, c),
            b.vert(-w, y + 0.24, 0.9, c),
            b.vert(w, y + 0.24, 0.9, c),
          ]
          b.sheet(v[0], v[1], v[3])
          b.sheet(v[0], v[3], v[2])
        }
      },
      0.1 * sin(s) + (i % 2 ? -0.12 : 0.12),
    )
  }
  for (let s = 1066, i = 0; s < 1204; s += 3.4, i++) {
    if (s > 1112 && s < 1152) continue
    const path = -3.2 + 5 * sin(s * 0.06 + 2.4)
    chalk(
      stage,
      s,
      path + (i % 2 ? 0.9 : -0.9),
      (b) => {
        b.kind = KIND.dirt
        dent(b, 0, -0.3, 0.52, 0.42)
        for (const [x, y] of [
          [-0.62, 0.32],
          [-0.24, 0.66],
          [0.24, 0.66],
          [0.62, 0.32],
        ])
          dent(b, x, y, 0.2, 0.27)
      },
      0.3 * cos(s * 0.06 + 2.4),
    )
  }
  // Moss that has begun to take the path back, from both sides.
  const { track } = stage
  const at = { x: 0, y: 0, z: 0 }
  for (let i = 0; i < 120; i++) {
    const s = 1064 + hash(i * 4.31) * 143
    const p = sampleAt(track, s)
    const side = i % 2 ? 1 : -1
    const h = hash(i * 9.7)
    const lat = side * (p.leftW + 0.6 - h * 1.7)
    if (s > 1119 && s < 1149 && lat < 1.6) continue
    put(p, lat, -0.1, at)
    const r = 0.6 + hash(i * 2.9) * 1.3
    stage.plot.at(s).forEach((b, level) => {
      if (level && i % 3) return
      b.kind = KIND.carpet
      b.lump(
        pick(['#5f8a34', '#6f9a3a', '#527c2e', '#86a848'], i),
        at.x,
        at.y,
        at.z,
        r,
        0.16 + r * 0.12,
        r * (0.8 + h * 0.5),
        i,
        level ? 1 : 2,
      )
      b.kind = KIND.plain
    })
  }
}

export function* lawn(stage: Stage): Generator<string, void> {
  furniture(stage)
  yield 'picnic'
  litter(stage)
  yield 'path'
  prints(stage)
  yield 'prints'
  const near = (s: number, side: number) =>
    (side < 0 &&
      ((s > 1069 && s < 1097) ||
        (s > 1056 && s < 1066) ||
        (s > 1133 && s < 1147) ||
        (s > 1172 && s < 1180))) ||
    (side > 0 &&
      ((s > 1064 && s < 1077) ||
        (s > 1127 && s < 1135) ||
        (s > 1186 && s < 1200)))
  const end = 1207
  thicket(stage, 1064, end, {
    every: 2.7,
    from: 1.2,
    to: 4,
    tall: [9, 16],
    seed: 300,
    skip: (s, side) => near(s, side),
  })
  thicket(stage, 1064, end, {
    every: 2.7,
    from: 5,
    to: 12,
    tall: [15, 24],
    seed: 420,
    skip: (s, side) => near(s, side) && hash(s * 3) > 0.3,
  })
  thicket(stage, 1064, end - 4, {
    every: 3.6,
    from: 13,
    to: 28,
    tall: [20, 30],
    seed: 560,
  })
  yield 'jungle'
  // Colour among the green.
  const list: [Model, number, number, number, string[]?][] = [
    [TOADSTOOL, 1098, 15.6, 9, ['#e5382f']],
    [TOADSTOOL, 1101, 18, 13, ['#e5382f']],
    [TOADSTOOL, 1104, 16.4, 6, ['#e5382f']],
    [TOADSTOOL, 1120, -20.5, 10, ['#ffb03a']],
    [TOADSTOOL, 1162, -16, 8, ['#8a6af0']],
    [TOADSTOOL, 1165, -18, 11, ['#8a6af0']],
    [TOADSTOOL, 1200, -16.4, 9, ['#ff7ac4']],
    [CLOVER, 1090, 15, 9],
    [CLOVER, 1112, 16.4, 12],
    [CLOVER, 1126, -18, 10],
    [CLOVER, 1147, 18.5, 12],
    [CLOVER, 1158, 15.4, 8],
    [CLOVER, 1184, -15.4, 10],
    [CLOVER, 1204, 19, 11],
    [FIDDLE, 1068, -14, 9],
    [FIDDLE, 1124, 19.5, 12],
    [FIDDLE, 1170, 16.4, 11],
    [FIDDLE, 1190, -16.4, 12],
    [CLOCK, 1144, 17.6, 19],
    [CLOCK, 1172, 19, 22],
    [CLOCK, 1179, -20, 24],
    [CLOCK, 1156, -17, 17],
  ]
  for (const [m, s, lat, size, hues] of list) grow(stage, m, s, lat, size, hues)
  for (const [s, lat, size] of [
    [1073, 19, 17],
    [1100, -16, 16],
    [1108, -19, 21],
    [1138, 18, 18],
    [1152, -20, 20],
    [1182, 18, 20],
    [1197, -19, 18],
  ])
    grow(stage, DAISY, s, lat, size, undefined, -sampleAt(stage.track, s).yaw)
  for (let i = 0; i < 34; i++) {
    const s = 1060 + i * 4.3
    const side = i % 2 ? 1 : -1
    const at = site(stage, s, side * (12.4 + hash(i * 1.7) * 7))
    if (abs(s - 1080) < 12 && side < 0) continue
    stage.plot.both(at.s, (b) =>
      b.stamp(i % 3 ? FALLEN : STONE, {
        x: at.x,
        y: at.y + 0.2,
        z: at.z,
        turn: hash(i * 3) * 6.3,
        size: i % 3 ? 4 + hash(i * 7) * 3 : 1 + hash(i * 5) * 1.2,
        hues:
          i % 3
            ? [
                pick(['#c4652a', '#a8442a', '#d08a2e'], i),
                pick(['#f0a63c', '#e8703a', '#f4cf5a'], i),
              ]
            : [pick(['#a89f92', '#b9a68c', '#8f9aa0'], i)],
      }),
    )
  }
  yield 'flowers'
}
