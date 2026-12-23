// What makes Rosemary Row a street where people live: bikes, chalk, garage
// doors that somebody painted, neighbours, and the lights that Jed put up.
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import type { Draw, Stage } from '../../stage'
import { FLOOR, patch, prop, trail } from './draw'
import { chalkWords } from './clay'
import { CHALK, CREAM, DARK_WOOD, GOLD, INK, PARTY, RED, WOOD } from './palette'
import { fanLooks, person } from './people'
import { tag } from './tags'

const { sin, cos, PI } = Math
const BULBS = ['#ff5a4a', '#ffc53a', '#5ad06a', '#4ab4ff', '#ff8ad0']

/** Pictures on garage doors, 6.3 wide and 3.6 high, about their middle. */
export const MURALS: ((b: Bag, z: number) => void)[] = [
  // A rocket among stars.
  (b, z) => {
    b.box('#27407e', 0, 0, z, 6.3, 3.6, 0.06)
    plate(
      b,
      CHALK,
      [
        [-1.9, -0.5],
        [0.9, -0.5],
        [2, 0],
        [0.9, 0.5],
        [-1.9, 0.5],
      ],
      z,
      z + 0.1,
    )
    plate(
      b,
      RED,
      [
        [0.9, -0.5],
        [2, 0],
        [0.9, 0.5],
      ],
      z,
      z + 0.13,
    )
    plate(
      b,
      RED,
      [
        [-1.9, 0.5],
        [-1, 0.5],
        [-1.9, 1.2],
      ],
      z,
      z + 0.1,
    )
    plate(
      b,
      RED,
      [
        [-1.9, -1.2],
        [-1, -0.5],
        [-1.9, -0.5],
      ],
      z,
      z + 0.1,
    )
    plate(
      b,
      GOLD,
      [
        [-3, 0],
        [-1.9, -0.35],
        [-1.9, 0.35],
      ],
      z,
      z + 0.1,
    )
    b.tube('#4ab4ff', 0.2, 0, z, 0.28, 0.2, 0, z + 0.14, 0.28, 9)
    for (let i = 0; i < 7; i++)
      b.box(
        GOLD,
        hash(i) * 5.4 - 2.7,
        (i % 2 ? 1 : -1) * (0.95 + hash(i * 3) * 0.6),
        z + 0.04,
        0.18,
        0.18,
        0.06,
        { z: 0.78 },
      )
  },
  // A whale with a hat.
  (b, z) => {
    b.box('#8fd8f0', 0, 0, z, 6.3, 3.6, 0.06)
    b.box('#2f8fd0', 0, -1.35, z + 0.03, 6.3, 0.9, 0.06)
    plate(
      b,
      '#3f62b8',
      [
        [-2, -1],
        [1.4, -1],
        [2, 0],
        [1.3, 0.8],
        [-0.4, 0.8],
        [-1.6, 0],
        [-2.6, 0.7],
        [-2.5, -0.2],
      ],
      z,
      z + 0.1,
    )
    ball(b, CHALK, 1.2, 0.2, z + 0.08, 0.16, undefined, 7, 4)
    plate(
      b,
      RED,
      [
        [0.2, 0.8],
        [1, 0.8],
        [0.9, 1.5],
        [0.3, 1.5],
      ],
      z,
      z + 0.12,
    )
    for (const x of [-0.7, -0.3])
      b.box(CHALK, x, 1.2, z + 0.05, 0.1, 0.6, 0.06, { z: x * 1.4 + 0.7 })
  },
  // Sunset over the hills.
  (b, z) => {
    b.box('#ffb45a', 0, 0, z, 6.3, 3.6, 0.06)
    b.tube('#fff0a8', 0.4, 0.1, z, 1.1, 0.4, 0.1, z + 0.07, 1.1, 14)
    plate(
      b,
      '#d8643f',
      [
        [-3.15, -1.8],
        [3.15, -1.8],
        [3.15, 0.2],
        [1.6, -0.5],
        [-0.6, 0.3],
        [-3.15, -0.7],
      ],
      z,
      z + 0.1,
    )
    plate(
      b,
      '#7a4a86',
      [
        [-3.15, -1.8],
        [3.15, -1.8],
        [3.15, -0.8],
        [0.6, -1.2],
        [-1.5, -0.5],
        [-3.15, -1.1],
      ],
      z,
      z + 0.13,
    )
    // A cactus says hello.
    b.box('#2f8f5a', -1.9, -0.5, z + 0.12, 0.3, 1.7, 0.08)
    b.box('#2f8f5a', -2.3, -0.1, z + 0.12, 0.2, 0.7, 0.08)
    b.box('#2f8f5a', -1.5, 0.1, z + 0.12, 0.2, 0.7, 0.08)
    b.box('#2f8f5a', -1.9, -0.3, z + 0.12, 0.9, 0.2, 0.08)
  },
  // The family cat, by the family. It is a good likeness.
  (b, z) => {
    b.box('#ffd9e6', 0, 0, z, 6.3, 3.6, 0.06)
    b.tube('#ff8a2e', 0, -0.2, z, 1.3, 0, -0.2, z + 0.08, 1.3, 16)
    for (const s of [-1, 1]) {
      plate(
        b,
        '#ff8a2e',
        [
          [s * 1.25, 0.2],
          [s * 1.2, 1.6],
          [s * 0.35, 0.95],
        ],
        z,
        z + 0.08,
      )
      ball(b, CHALK, s * 0.5, 0.1, z + 0.08, 0.27, undefined, 9, 4)
      ball(b, INK, s * 0.46, 0.1, z + 0.26, 0.12, undefined, 6, 3)
      for (const y of [-0.4, -0.65])
        b.box(INK, s * 1.35, y, z + 0.1, 1.2, 0.06, 0.05, { z: s * (y + 0.5) })
    }
    b.box('#c2347a', 0, -0.35, z + 0.12, 0.3, 0.2, 0.08)
    b.box(INK, 0, -0.75, z + 0.1, 0.7, 0.08, 0.05)
  },
]

/** A row of bulbs by somebody who was called to dinner. */
export function crooked(
  b: Bag,
  far: boolean,
  x0: number,
  x1: number,
  y: number,
  z: number,
  seed: number,
  size = 0.26,
) {
  const n = Math.round(Math.abs(x1 - x0) / (far ? 2.2 : 1.05))
  let old: readonly [number, number, number] | null = null
  for (let i = 0; i <= n; i++) {
    const u = i / n
    // Hooks are missing, so it hangs as it likes. The end fell off.
    const hang =
      Math.abs(sin(u * PI * 3.5 + seed)) *
      (0.4 + hash(seed + Math.floor(u * 3.5)) * 1.1)
    const loose = Math.max(0, u - 0.86) * 24
    const p = [x0 + (x1 - x0) * Math.min(u, 0.9), y - hang - loose, z] as const
    if (old && !far) b.tube('#24543c', ...old, 0.04, ...p, 0.04, 3, false)
    old = p
    b.glow = 1
    b.phase = hash(i + seed)
    const s = far ? size * 1.6 : size
    b.box(BULBS[i % 5], p[0], p[1] - s * 0.6, z, s, s * 1.4, s)
    b.glow = b.phase = 0
  }
}

/** A bicycle with a basket. Stands along x. */
const bike =
  (c: string): Draw =>
  (b, far) => {
    const n = far ? 7 : 12
    const from = b.pos.length
    for (const z of [-1.05, 1.05]) {
      hoop(b, INK, 0, 0.72, z, 0.72, 0.12, 0.14, n)
      if (!far)
        for (let i = 0; i < 3; i++)
          b.box('#d5dce2', 0, 0.72, z, 0.03, 1.3, 0.03, { x: i * 1.05 })
    }
    b.kind = KIND.gloss
    const bar = (y0: number, z0: number, y1: number, z1: number, r = 0.07) =>
      b.tube(c, 0, y0, z0, r, 0, y1, z1, r, far ? 3 : 5)
    bar(0.72, 1.05, 0.66, 0.1)
    bar(0.66, 0.1, 1.5, 0.42)
    bar(0.66, 0.1, 1.42, -0.72)
    bar(1.4, 0.4, 1.42, -0.72)
    bar(1.4, 0.4, 0.72, 1.05)
    bar(0.72, -1.05, 1.85, -0.62)
    b.kind = KIND.plain
    b.box(INK, 0, 1.56, 0.46, 0.28, 0.12, 0.56)
    b.tube(INK, -0.46, 1.9, -0.56, 0.05, 0.46, 1.9, -0.56, 0.05, 5)
    if (!far) {
      b.box('#d9a466', 0, 1.62, -1.02, 0.6, 0.42, 0.5)
      // Streamers on the handles, for speed.
      b.sway = 0.3
      for (const s of [-1, 1])
        b.box(PARTY[s + 1], s * 0.5, 1.7, -0.4, 0.05, 0.4, 0.12)
      b.sway = 0
    }
    b.rework(from, (v) => v.set(v.z, v.y, v.x))
  }

/** A folding chair and somebody who will not get up before noon. */
const lounger =
  (k: number): Draw =>
  (b, far) => {
    const c = PARTY[k % 5]
    for (const x of [-0.5, 0.5]) {
      b.box('#d5dce2', x, 0.4, 0, 0.08, 0.8, 0.08, { x: 0.5 })
      b.box('#d5dce2', x, 0.4, 0, 0.08, 0.8, 0.08, { x: -0.5 })
    }
    b.box(c, 0, 0.72, 0, 1.1, 0.08, 0.9)
    b.box(c, 0, 1.2, -0.5, 1.1, 1.1, 0.08, { x: -0.25 })
    const from = b.pos.length
    b.cheer = 0.05
    b.phase = hash(k)
    person(b, far, { ...fanLooks(k * 7 + 1), arms: [0.6, 2.7] })
    b.cheer = b.phase = 0
    b.rework(from, (v) => {
      // Sits: the legs go forward.
      const y = v.y - 0.55
      if (y < 0) v.set(v.x, 0.78 + v.z * 0.4, -y + v.z)
      else v.set(v.x, y + 0.78, v.z - 0.1)
    })
  }

/** A child with a hoop, who has not dropped it since lunch. */
const hula: Draw = (b, far) => {
  b.cheer = 0.12
  person(b, far, { ...fanLooks(23), arms: [2.2, 2.2] })
  const n = far ? 8 : 16
  for (let i = 0; i < n; i++) {
    const [a, c] = [i, i + 1].map((k) => (k / n) * PI * 2)
    b.tube(
      PARTY[i % 5],
      cos(a) * 0.85,
      0.95 + sin(a) * 0.14,
      sin(a) * 0.85,
      0.06,
      cos(c) * 0.85,
      0.95 + sin(c) * 0.14,
      sin(c) * 0.85,
      0.06,
      4,
      false,
    )
  }
  b.cheer = 0
}

/** A paddling pool, its owner, and most of the water. */
const paddling: Draw = (b, far) => {
  const n = far ? 8 : 18
  b.kind = KIND.gloss
  for (let r = 0; r < 3; r++)
    lathe(
      b,
      ['#ff7fb0', '#ffc531', '#4ab4ff'][r],
      0,
      r * 0.32,
      0,
      [
        [1.95, 0],
        [2.2, 0.16],
        [1.95, 0.32],
        [1.75, 0.16],
      ],
      n,
    )
  b.wet = 0.5
  lathe(
    b,
    '#7fd8f0',
    0,
    0.7,
    0,
    [
      [1.9, 0],
      [0, 0.01],
    ],
    n,
  )
  b.wet = 0
  b.kind = KIND.plain
  const from = b.pos.length
  b.cheer = 0.1
  person(b, far, { ...fanLooks(31), arms: [2.7, 2.7] })
  b.cheer = 0
  b.rework(from, (v) => v.set(v.x, v.y - 0.1, v.z))
  ball(b, '#ffd62e', 0.9, 0.95, 0.7, 0.32, 0.26, 7, 5)
  ball(b, '#ffd62e', 0.9, 1.28, 0.86, 0.19, undefined, 7, 5)
}

const ladder: Draw = (b) => {
  for (const x of [-0.5, 0.5])
    b.box(GOLD, x, 4.6, -1.2, 0.16, 9.8, 0.16, { x: 0.26 })
  for (let i = 0; i < 9; i++)
    b.box(GOLD, 0, 0.6 + i, -0.1 - i * 0.27, 1, 0.12, 0.16)
}

/** Drawings that the rain will take, but it never rains here. */
function drawings(stage: Stage) {
  // A rainbow from kerb to kerb.
  const tones = [
    '#ff9a9a',
    '#ffc98a',
    '#fff0a0',
    '#b4ecb0',
    '#a4d8ff',
    '#d8bcff',
  ]
  tones.forEach((c, i) => {
    const r = 7.4 - i * 0.72
    const n = 18
    for (let k = 0; k < n; k++) {
      const [a, d] = [k, k + 1].map((o) => (o / n) * PI)
      // Rows across the road, so that it stands on its feet.
      const lat = (u: number) => -cos(u) * r
      const [s, t] = [a, d].map((u) => 170 + sin(u) * r * 1.35)
      trailCorner(stage, s, t, lat(a), lat(d), 0.36, c)
    }
  })
  sunFace(stage, 206, -3.4)
  flowers(stage)
  chalkWords(stage, 'HI!', 112, 4.6, 0.6, '#c8f0ff')
  chalkWords(stage, 'BEEP', 224, 2.6, 0.5, '#ffd6e6')
}

function trailCorner(
  stage: Stage,
  s: number,
  t: number,
  a: number,
  c: number,
  wide: number,
  color: string,
) {
  const [s0, s1] = s < t ? [s, t] : [t, s]
  const [l0, l1] = s < t ? [a, c] : [c, a]
  const w = wide * (1 + (Math.abs(l1 - l0) / Math.max(0.3, s1 - s0)) * 0.6)
  trail(
    stage,
    s0,
    Math.max(s1, s0 + 0.3),
    (u) => l0 + ((l1 - l0) * (u - s0)) / Math.max(0.3, s1 - s0),
    Math.min(w, 2.2),
    color,
    { step: 3, lift: 0.045 },
  )
}

function sunFace(stage: Stage, s: number, lat: number) {
  const disc = (r: number, c: string, s0 = s, l0 = lat, lift = 0.045) => {
    for (let k = -3; k < 3; k++) {
      const [a, d] = [(k * r) / 3, ((k + 1) * r) / 3]
      const m = (a + d) / 2
      const w = Math.sqrt(Math.max(0, r * r - m * m))
      patch(stage, s0 + a * 1.3, s0 + d * 1.3, l0 - w, l0 + w, c, {
        lift,
        far: false,
      })
    }
  }
  disc(2.4, '#ffe07a')
  for (const x of [-0.85, 0.85]) disc(0.36, '#5d6474', s + 0.9, lat + x, 0.06)
  patch(stage, s - 1.5, s - 1, lat - 1, lat + 1, '#5d6474', {
    lift: 0.06,
    far: false,
  })
  for (const x of [-1.2, 0.85])
    patch(stage, s - 1.05, s - 0.4, lat + x, lat + x + 0.35, '#5d6474', {
      lift: 0.06,
      far: false,
    })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + 0.2
    const [x, y] = [cos(a) * 3.4, sin(a) * 3.4]
    patch(
      stage,
      s + y * 1.3 - 0.45,
      s + y * 1.3 + 0.45,
      lat + x - 0.35,
      lat + x + 0.35,
      '#ffe07a',
      { lift: 0.045, far: false },
    )
  }
}

function flowers(stage: Stage) {
  for (let i = 0; i < 7; i++) {
    const s = 186 + i * 5.4
    const lat = i % 2 ? 6 : -7.4
    const c = ['#ffd6e6', '#c8f0ff', '#d2f5c4'][i % 3]
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * PI * 2
      patch(
        stage,
        s + sin(a) * 1.1 - 0.4,
        s + sin(a) * 1.1 + 0.4,
        lat + cos(a) * 0.8 - 0.34,
        lat + cos(a) * 0.8 + 0.34,
        c,
        { lift: 0.045, far: false },
      )
    }
    patch(stage, s - 0.35, s + 0.35, lat - 0.3, lat + 0.3, '#ffe07a', {
      lift: 0.055,
      far: false,
    })
  }
}

export function* porches(stage: Stage): Generator<string, void> {
  // Jed's own work, on his own garage. The front looks to -z.
  prop(stage, 84, 0, FLOOR, 0, PI, (b, far) => {
    crooked(b, far, -20, -46.6, 10, 61.7, 3, 0.4)
    crooked(b, far, -19.8, -33, 13.2, 58.6, 5, 0.4)
    b.place(40.5, FLOOR - 2.4, -61.8, PI)
    ladder(b, far)
  })
  const by = stage.site(97, 25)
  tag(
    stage,
    { ...by, y: FLOOR - 2, x: 28, z: -61.4, yaw: PI },
    'LIGHTS BY JED. LEVEL BY NOBODY.',
    5.2,
    0.4,
    6.4,
    3.4,
  )
  drawings(stage)
  yield 'drawings'
  const lawn = (s: number, lat: number, draw: Draw, scale: number, turn = 0) =>
    stage.stand(stage.site(s, lat), draw, scale, turn)
  for (const [s, lat, c, turn] of [
    [110, -13.4, '#ff5a7a', 0.2],
    [158, -20.5, '#2fae5e', 0.4],
    [193, -13.2, '#ffc531', -0.15],
    [196.5, -13.6, '#4ab4ff', 0.25],
    [230, -14.4, '#8d6be0', 0],
    [148, 17, '#e5532d', -0.4],
  ] as const)
    lawn(s, lat, bike(c), 1.35, turn)
  for (const [s, lat, k] of [
    [122, -18.5, 1],
    [125, -18, 2],
    [171, -15.6, 3],
    [209, -13.8, 5],
    [212, -13.8, 6],
  ])
    lawn(s, lat, lounger(k), 1.8, (hash(k) - 0.5) * 0.6)
  lawn(114, -20, paddling, 1.5)
  lawn(236, -17, hula, 2)
  lawn(146, 21, hula, 1.9)
  yield 'lawns'
  // A sale on the lawn: lamps, records, a rocking horse, one brother.
  const sale = stage.site(178, -15.4)
  stage.stand(
    sale,
    (b, far) => {
      b.box(WOOD, 0, 1.3, 0, 5.4, 0.2, 1.8)
      for (const x of [-2.4, 2.4]) b.box(DARK_WOOD, x, 0.6, 0, 0.2, 1.3, 1.5)
      if (far) return
      for (let i = 0; i < 6; i++) {
        const x = -2.1 + i * 0.84
        const c = PARTY[i % 5]
        if (i % 3 === 0) {
          b.tube(c, x, 1.4, 0, 0.12, x, 2, 0, 0.08, 6)
          b.tube(CREAM, x, 1.9, 0, 0.5, x, 2.5, 0, 0.28, 8, false)
        } else if (i % 3 === 1) b.box(c, x, 1.75, 0.1, 0.6, 0.7, 0.5, { y: i })
        else ball(b, c, x, 1.75, 0, 0.36, undefined, 9, 6)
      }
      const from = b.pos.length
      person(b, false, { ...fanLooks(77), arms: [2.7, 0.4] })
      b.rework(from, (v) => v.set(v.x * 1.3 + 3.6, v.y * 1.3, v.z * 1.3 - 0.4))
    },
    1.5,
    0.15,
  )
  tag(stage, sale, 'GARAGE SALE. KIDS NOT INCLUDED.', 1, 1.7, 5.4, 2)
  // A hose with ideas of its own.
  const hose = stage.site(126, -14.4)
  stage.close(hose, (b) => {
    b.sway = 0.1
    pipe(
      b,
      '#3fae5a',
      [
        [-3, 0.1, 0],
        [-1.6, 0.12, 1.2],
        [0, 0.1, -0.2],
        [1.4, 0.1, 1],
        [2, 0.9, 0.7],
        [2.2, 1.8, 0.4],
        [2.9, 2.2, 0.6],
      ],
      0.14,
      6,
    )
    b.tube(GOLD, 2.8, 2.18, 0.58, 0.18, 3.5, 2.3, 0.7, 0.14, 7)
    b.sway = 0
  })
}
