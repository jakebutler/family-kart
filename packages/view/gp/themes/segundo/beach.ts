// Home by way of the sea: fires, campers, a match that nobody wins, the pier,
// and the refinery with all its lights on.
import * as T from 'three'
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { PLANTS } from '../../foliage'
import { type Bag, hash, ink, KIND, noise2 } from '../../mesh'
import { person } from '../../people'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import type { Site, Stage } from '../../stage'
import {
  boat,
  car,
  crowd,
  palm,
  stall,
  stringLights,
  umbrella,
} from '../../town'
import { across, anywhere, bedOf, C, hull, loft, trail } from './draw'
import { inland } from './ground'
import { otto } from './things'

const TAU = Math.PI * 2
const DOWN = S.down
const GAY = ['#e5382f', '#ffc42e', '#1fa7a0', '#ff6fa0', '#2f7fd0', '#ff7a2f']
const hue = (i: number) => GAY[((Math.floor(i) % 6) + 6) % 6]

/** Every open fire, for the sparks in fx.ts. `size` is the ring's radius. */
export const fires: { x: number; y: number; z: number; size: number }[] = []

/** A place on the ground as it is drawn. */
function onBed(stage: Stage, x: number, z: number, yaw = 0): Site {
  return { ...anywhere(stage, x, bedOf(stage)(x, z), z, yaw) }
}
function beside(stage: Stage, s: number, lat: number): Site {
  const at = stage.site(s, lat)
  return { ...at, y: bedOf(stage)(at.x, at.z) }
}

const HOT = new T.Color('#ffe88c')
const COOL = new T.Color('#e8260a')
const heat = new T.Color()
/** Share of its height, and of its width, from the foot of a flame to its tip. */
const LICK = [
  [0, 0.45],
  [0.12, 0.86],
  [0.27, 1],
  [0.44, 0.84],
  [0.62, 0.55],
  [0.82, 0.24],
  [1, 0.01],
] as const

/** One leaf of fire: pale at its narrow foot, red at its long, bent tip. */
function tongue(
  b: Bag,
  color: string,
  x: number,
  z: number,
  y: number,
  h: number,
  w: number,
  m: number,
) {
  const bend = hash(x * 3.1 + z * 7.7) * TAU
  const rows = LICK.map(([up, wide]) => {
    heat.copy(ink(color)).lerp(HOT, Math.max(0, 1 - up * 2.2) * 0.8)
    heat.lerp(COOL, Math.max(0, up - 0.5) * 1.1)
    const off = up * up * w * 1.3
    const hue = heat.clone()
    return Array.from({ length: m }, (_, k) => {
      const c = (k / m) * TAU
      return b.vert(
        x + Math.cos(c) * w * wide + Math.cos(bend) * off,
        y + h * up,
        z + Math.sin(c) * w * wide + Math.sin(bend) * off,
        hue,
        1.05,
      )
    })
  })
  for (let r = 0; r + 1 < rows.length; r++)
    for (let k = 0; k < m; k++) {
      const l = (k + 1) % m
      const [p, q] = [rows[r], rows[r + 1]]
      b.idx.push(p[k], q[k], q[l], p[k], q[l], p[l])
    }
}

/** Stones, logs that lean together, and flames between them. */
function fire(b: Bag, far: boolean, r = 1, high = 1.6, many = 1) {
  b.kind = KIND.rock
  const stones = far ? 7 : 13
  for (let i = 0; i < stones; i++) {
    const a = (i / stones) * TAU
    const k = (TAU * r) / stones / 2
    b.lump(
      ['#a89c88', '#8f8576', '#bdb19c'][i % 3],
      Math.cos(a) * r,
      k * 0.5,
      Math.sin(a) * r,
      k * 1.15,
      k * 0.95,
      k * 1.1,
      i,
    )
  }
  b.kind = KIND.wood
  const logs = far ? 4 : 7
  for (let i = 0; i < logs; i++) {
    const a = (i / logs) * TAU + 0.3
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const l = r * 0.74
    b.tube(
      i % 2 ? '#6b4a2f' : '#8a6240',
      c * l,
      0.1,
      s * l,
      r * 0.13,
      c * -l * 0.16,
      high * 0.62 + hash(i) * high * 0.12,
      s * -l * 0.16,
      r * 0.08,
      far ? 5 : 9,
    )
  }
  b.kind = KIND.plain
  b.glow = 1
  const rows: [string, number, number, number][] = [
    ['#ff3d12', 0.52, 0.74, 7],
    ['#ff7a12', 0.34, 0.94, 5],
    ['#ffb81e', 0.14, 1.15, 3],
  ]
  rows.forEach(([color, out, tall, some], ring) => {
    const n = Math.round(some * many * (far ? 0.6 : 1))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ring
      b.phase = hash(i * 7.7 + ring * 3)
      b.sway = 0.3
      tongue(
        b,
        color,
        Math.cos(a) * r * out,
        Math.sin(a) * r * out,
        0.3,
        // Close by, fx.ts lets real fire dance on these embers.
        high * tall * (0.7 + hash(i * 3.1 + ring) * 0.5) * (far ? 1 : 0.62),
        (r * (0.28 - ring * 0.03)) / Math.sqrt(many),
        far ? 5 : 12,
      )
    }
  })
  b.sway = b.phase = b.glow = 0
}

/** The great fire in the middle of the beach. */
function bonfire(stage: Stage) {
  const at = across(stage, DOWN + 60.5, 0)
  fires.push({ x: at.x, y: at.y, z: at.z, size: 2.2 })
  stage.stand(at, (b, far) => {
    const from = b.pos.length
    fire(b, far, 1.9, 4.4, 2.2)
    // Longer than it is wide, as the way past it is.
    b.rework(from, (v) => v.setZ(v.z * 1.4))
    if (far) return
    // Marshmallows on sticks as long as a bus.
    for (const [x, z] of [
      [-2.2, 2.6],
      [2.2, 2.6],
      [2.2, -2.6],
    ]) {
      b.kind = KIND.wood
      b.tube('#7d5233', x, 0, z, 0.07, x * 0.4, 3.4, z * 0.3, 0.05, 6)
      b.kind = KIND.plain
      ball(b, '#fff6ea', x * 0.38, 3.6, z * 0.28, 0.42, 0.4, 14, 9)
      ball(b, '#d99a58', x * 0.34, 3.72, z * 0.24, 0.38, 0.34, 14, 9)
    }
  })
  stage.lamp(at, '#ffa050', 24, 1.25, 3.4)
}

/** Friends round a fire pit, on logs. */
function party(stage: Stage, s: number, lat: number, seed: number) {
  const at = beside(stage, s, lat)
  if (at.y < 0.6 || stage.land.nearest(at.x, at.z).d < 3) return
  fires.push({ x: at.x, y: at.y, z: at.z, size: 0.8 })
  stage.stand(at, (b, far) => {
    fire(b, far, 0.8, 1.7)
    const n = 6
    for (let i = 0; i < n; i++) {
      if (hash(seed + i) < 0.16) continue
      const a = (i / n) * TAU + 0.4
      const [x, z] = [Math.sin(a) * 2.6, Math.cos(a) * 2.6]
      if (i % 2 && !far) {
        b.kind = KIND.wood
        const [c, k] = [Math.cos(a), -Math.sin(a)]
        b.tube(
          '#8a6240',
          x - c * 1.1,
          0.28,
          z - k * 1.1,
          0.3,
          x + c * 1.1,
          0.28,
          z + k * 1.1,
          0.28,
          10,
        )
        b.kind = KIND.plain
      }
      // Local +z of a person is their front.
      person(b, seed * 7 + i, {
        x,
        y: i % 2 ? 0.56 : 0,
        z,
        turn: a + Math.PI,
        sits: i % 2 === 1,
      })
    }
  })
  stage.lamp(at, '#ffa858', 12, 1.1, 1.6)
}

/** The pale blue hut on stilts that every beach here has. */
function guardTower(b: Bag, far: boolean) {
  b.kind = KIND.wood
  for (const x of [-1.5, 1.5])
    for (const z of [-1.5, 1.5])
      b.tube('#e8edf2', x * 1.2, -0.6, z * 1.2, 0.16, x, 3, z, 0.14, 8)
  if (!far)
    for (const z of [-1.6, 1.6]) {
      b.tube('#e8edf2', -1.7, 0.4, z, 0.08, 1.6, 2.8, z, 0.08, 6)
      b.tube('#e8edf2', 1.7, 0.4, z, 0.08, -1.6, 2.8, z, 0.08, 6)
    }
  for (let i = 0; i < 7; i++)
    b.box(i % 2 ? '#dfe7ee' : '#eef3f7', 0, 3.06, -2.1 + i * 0.82, 5, 0.16, 0.8)
  // Clapboard walls round a real window.
  for (let i = 0; i < 9; i++) {
    const y = 3.3 + i * 0.32
    const c = i % 2 ? '#7cc3dc' : '#74bbd5'
    b.box(c, 0, y, -1.9, 3.6, 0.31, 0.14)
    for (const x of [-1.75, 1.75])
      if (i < 3 || i > 6) b.box(c, x, y, -0.4, 0.14, 0.31, 3.1)
      else {
        b.box(c, x, y, -1.7, 0.14, 0.31, 0.5)
        b.box(c, x, y, 1, 0.14, 0.31, 0.3)
      }
    if (i < 3 || i > 6) b.box(c, 0, y, 1.1, 3.6, 0.31, 0.14)
    else for (const x of [-1.6, 1.6]) b.box(c, x, y, 1.1, 0.4, 0.31, 0.14)
  }
  b.kind = KIND.plain
  b.glow = 0.8
  b.box('#ffe2a0', 0, 6.05, -0.4, 1.2, 0.08, 1.2)
  b.glow = 0
  b.kind = KIND.planks
  b.box('#fffaf0', 0, 6.3, -0.3, 4.9, 0.2, 4.6, { x: 0.05 })
  b.kind = KIND.wood
  b.box('#5fa9c6', 0, 5.9, 1.9, 3.2, 0.08, 1.4, { x: -0.3 })
  // The ramp down to the sand, and a rail all round.
  b.box('#e8edf2', 0, 1.4, 5.2, 1.7, 0.14, 6, { x: 0.52 })
  for (const x of [-2.4, 2.4])
    b.tube('#ffffff', x, 4.1, -2.2, 0.06, x, 4.1, 3, 0.06, 6)
  for (const x of [-1.7, 1.7])
    b.tube('#ffffff', x * 1.4, 4.1, 3, 0.06, x * 0.6, 4.1, 3, 0.06, 6)
  if (!far)
    for (const x of [-2.4, 2.4])
      for (let i = 0; i < 5; i++)
        b.tube(
          '#ffffff',
          x,
          3.1,
          -2.2 + i * 1.3,
          0.05,
          x,
          4.1,
          -2.2 + i * 1.3,
          0.05,
          6,
        )
  b.kind = KIND.gloss
  hoop(b, C.red, 1.9, 4.3, 3.1, 0.42, 0.13, 0.13, far ? 8 : 20)
  b.kind = KIND.plain
  person(b, 8, {
    x: -1.2,
    y: 3.14,
    z: 2,
    who: 'runner',
    shirt: '#e5382f',
    pants: '#e5382f',
  })
  b.tube('#e8edf2', 2, 6.2, -1.8, 0.06, 2, 9.6, -1.8, 0.04, 6)
  b.sway = 0.24
  for (const [a, c] of [
    [0, 1],
    [1, 0],
  ]) {
    const v = [
      b.vert(2, 9.5, -1.8, ink(C.yellow)),
      b.vert(2, 8.2, -1.8, ink(C.yellow)),
      b.vert(4.4, 8.8, -1.8, ink(C.yellow)),
    ]
    b.idx.push(v[a], v[c], v[2])
  }
  b.sway = 0
}

/** A surfboard that stands in the sand. */
function board(
  b: Bag,
  far: boolean,
  color: string,
  x: number,
  z: number,
  lean = 0,
) {
  const from = b.pos.length
  b.kind = KIND.gloss
  hull(
    b,
    [
      [-1.5, 0.02, 0.02, 0.12],
      [-1.3, 0.2, 0.05, 0.06],
      [-0.7, 0.34, 0.06, 0],
      [0.3, 0.36, 0.06, 0],
      [1.1, 0.24, 0.05, 0.02],
      [1.42, 0.04, 0.02, 0.04],
    ],
    far ? 6 : 12,
    (_, a) => (Math.abs(Math.cos(a)) < 0.3 ? '#fffaf0' : color),
  )
  b.rework(from, (v) => v.set(x + v.x + lean * -v.z, 1.3 - v.z, z + v.y))
  b.kind = KIND.plain
}

/** Boards laid side by side on a heap of sand: a ramp for the brave. */
function surfRamp(stage: Stage) {
  const { s0, s1, lat0, lat1, rise } = stage.track.decks[0]
  const lat = (lat0 + lat1) / 2
  const high = rise.at(-1)![1]
  const half = (lat1 - lat0) / 2
  stage.stand(across(stage, s1, lat), (b, far) => {
    b.kind = KIND.sand
    // Sand banked up under it.
    for (let i = 0; i < 5; i++)
      b.lump(
        '#dcc186',
        (i / 4 - 0.5) * (half * 2 + 0.4),
        high * 0.2,
        0.8,
        1.2,
        high * 0.62,
        1.1,
        i,
      )
    for (const o of [-1, 1])
      b.lump('#e3ca90', o * (half + 0.5), 0, 3.4, 0.9, 0.7, 4, 3)
    b.kind = KIND.gloss
    // Noses of the boards stick out over the end.
    for (let i = 0; i < 5; i++) {
      const from = b.pos.length
      hull(
        b,
        [
          [-1.5, 0.02, 0.02, 0.2],
          [-1.2, 0.24, 0.07, 0.1],
          [-0.5, 0.44, 0.08, 0],
          [1.6, 0.5, 0.08, -0.32],
        ],
        far ? 6 : 14,
        (_, a) => (Math.abs(Math.cos(a)) < 0.26 ? '#fffaf0' : hue(i)),
        (i - 2) * half * 0.4,
      )
      b.rework(from, (v) => v.setY(v.y + high - 0.06))
    }
    b.kind = KIND.plain
  })
  stage.notice(
    s0 - 6,
    lat0 - 3.4,
    'SURF SCHOOL: LESSON ONE, UP',
    6,
    1.6,
    { slim: true, back: '#ffc42e', edge: '#1f5f8f', ink: '#1f5f8f' },
    2.6,
  )
  for (let i = 0; i < 7; i++) {
    const at = beside(stage, s0 - 14 + i * 1.5, lat0 - 3.6)
    stage.stand(at, (b, far) =>
      board(b, far, hue(i * 5), 0, 0, (hash(i) - 0.5) * 0.3),
    )
  }
}

/** A silver trailer with an awning, lamps and somebody's supper. */
function camper(b: Bag, far: boolean, color: string, seed: number) {
  const n = far ? 10 : 26
  const from = b.pos.length
  b.kind = KIND.chrome
  lathe(
    b,
    (_, k) => {
      const a = (k + 0.5) / n
      return a > 0.4 && a < 0.6 ? color : '#e6ebee'
    },
    0,
    0,
    0,
    [
      [0.02, -3.4],
      [0.6, -3.3],
      [1.06, -2.9],
      [1.28, -2.1],
      [1.32, 0],
      [1.28, 2.1],
      [1.06, 2.9],
      [0.6, 3.3],
      [0.02, 3.4],
    ],
    n,
  )
  b.rework(from, (v) => v.set(v.y, 1.78 + v.z * 1.02, v.x))
  b.kind = KIND.rubber
  for (const z of [-1.1, 1.1])
    b.tube(
      '#20262f',
      0.1,
      0.46,
      z - 0.14,
      0.46,
      0.1,
      0.46,
      z + 0.14,
      0.46,
      far ? 8 : 18,
    )
  b.kind = KIND.plain
  b.glow = 0.7
  b.box('#ffd98a', -1.6, 2.1, 1.26, 1.1, 0.7, 0.1)
  b.box('#ffd98a', 1.7, 2.1, 1.26, 0.9, 0.7, 0.1)
  b.glow = 0
  b.kind = KIND.gloss
  b.box(color, 0.2, 1.6, 1.3, 0.9, 2, 0.08)
  b.kind = KIND.fabric
  for (let i = 0; i < 6; i++)
    b.box(
      i % 2 ? color : '#fffaf0',
      -2.1 + i * 0.84,
      2.95,
      2.4,
      0.84,
      0.06,
      2.4,
      {
        x: 0.2,
      },
    )
  b.kind = KIND.plain
  for (const x of [-2.4, 2.4])
    b.tube('#e8edf2', x, 0, 3.5, 0.04, x, 2.7, 3.5, 0.04, 6)
  person(b, seed, { x: -0.8, z: 2.6 })
  person(b, seed + 3, { x: 1.4, z: 3 })
  if (far) return
  b.kind = KIND.gloss
  b.box('#7cc3dc', -2, 0.3, 2.9, 0.8, 0.6, 0.5)
  b.box('#fffaf0', -2, 0.64, 2.9, 0.84, 0.1, 0.54)
  b.kind = KIND.plain
  stringLights(b, [-2.4, 2.7, 3.5], [2.4, 2.7, 3.5], {
    n: 9,
    colors: ['#ff5a4a', '#ffd24a', '#6fe0a0', '#6fc8ff'],
  })
}

/** Narrow houses of glass and stucco that all want to see the sea. */
function beachHouse(
  b: Bag,
  far: boolean,
  wall: string,
  trim: string,
  seed: number,
) {
  const w = 7.4
  b.kind = KIND.stucco
  b.box(wall, 0, 4.4, -4, w, 10.4, 9)
  b.box(trim, -w * 0.3, 9.9, -4.6, w * 0.4, 3, 6)
  for (let f = 0; f < 3; f++) {
    const y = 0.4 + f * 3.1
    b.kind = KIND.plaster
    b.box('#fffaf0', 0, y + 2.9, 0.9, w + 0.4, 0.26, 2.6)
    b.kind = KIND.glass
    for (let i = 0; i < 2; i++) {
      b.phase = hash(seed + f * 3 + i)
      b.box('#ffd98a', -1.7 + i * 3.4, y + 1.5, 0.54, 2.6, 2, 0.08)
    }
    for (const z of [-2, -5.6])
      for (const side of [-1, 1]) {
        b.phase = hash(seed * 3 + f - z * side)
        b.box('#ffd98a', (side * w) / 2, y + 1.6, z, 0.16, 1.3, 1.5)
      }
    b.phase = 0
    b.kind = KIND.metal
    if (!f || far) continue
    b.tube(trim, -w / 2, y + 0.9, 2, 0.05, w / 2, y + 0.9, 2, 0.05, 6)
    for (let i = 0; i < 11; i++)
      b.tube(
        trim,
        -3.6 + i * 0.72,
        y,
        2,
        0.025,
        -3.6 + i * 0.72,
        y + 0.9,
        2,
        0.025,
        4,
      )
    b.kind = KIND.plain
    if ((seed + f) % 3 !== 1)
      person(b, seed * 3 + f, { x: (seed % 3) - 1, y: y - 0.1, z: 1.3 })
    // Christmas is early here, and it stays until March.
    if ((seed + f) % 2)
      stringLights(b, [-w / 2, y + 0.9, 2.1], [w / 2, y + 0.9, 2.1], {
        n: 14,
        sag: 0.3,
        colors: ['#ff5a4a', '#ffd24a', '#6fe0a0', '#6fc8ff'],
      })
  }
  b.kind = KIND.plain
}

/** The match: fourteen all since 2019. */
function court(stage: Stage) {
  const at = beside(stage, S.beach + 6, -24)
  stage.stand(
    at,
    (b, far) => {
      b.kind = KIND.sand
      for (const [x, z, w, d] of [
        [0, -4.4, 17, 0.2],
        [0, 4.4, 17, 0.2],
        [-8.4, 0, 0.2, 9],
        [8.4, 0, 0.2, 9],
      ])
        b.box('#2f7fd0', x, 0.12, z, w, 0.1, d)
      b.kind = KIND.wood
      for (const z of [-5, 5])
        b.tube('#c98f56', 0, -0.4, z, 0.14, 0, 3, z, 0.12, 10)
      b.kind = KIND.plain
      b.box('#fffaf0', 0, 2.72, 0, 0.06, 0.12, 10)
      b.box('#fffaf0', 0, 1.7, 0, 0.06, 0.08, 10)
      if (!far) {
        for (let i = 0; i < 40; i++)
          b.tube(
            '#e9e4d6',
            0,
            1.7,
            -4.9 + i * 0.25,
            0.012,
            0,
            2.7,
            -4.9 + i * 0.25,
            0.012,
            3,
          )
        for (let i = 1; i < 4; i++)
          b.tube(
            '#e9e4d6',
            0,
            1.7 + i * 0.25,
            -5,
            0.012,
            0,
            1.7 + i * 0.25,
            5,
            0.012,
            3,
          )
      }
      ;[
        [-3, -1.6],
        [-5.6, 1.9],
        [-1.2, 1.2],
        [1.2, -0.6],
        [4, 1.9],
        [6, -1.8],
      ].forEach(([x, z], i) =>
        person(b, 40 + i, {
          x,
          z,
          turn: x < 0 ? Math.PI / 2 : -Math.PI / 2,
          who: i % 2 ? 'runner' : 'tail',
          size: 1,
          shirt: x < 0 ? '#ff7a2f' : '#1fa7a0',
        }),
      )
      // A referee on a ladder, with four legs and no whistle.
      b.kind = KIND.wood
      for (const z of [5.7, 6.7]) {
        b.tube('#fffaf0', -0.5, 0, z, 0.08, -0.3, 2.4, z, 0.08, 6)
        b.tube('#fffaf0', 0.5, 0, z, 0.08, 0.3, 2.4, z, 0.08, 6)
      }
      b.box('#fffaf0', 0, 2.4, 6.2, 1, 0.12, 1.3)
      b.kind = KIND.plain
      otto(b, far, 0, 2.46, 6.2, 0.9)
    },
    1.15,
  )
  stage.lamp(at, '#fff0d0', 20, 1.2, 7)
  stage.notice(
    S.beach + 18,
    -13.6,
    '14 ALL SINCE 2019',
    5,
    1.4,
    { slim: true, back: '#1d3f8f', edge: '#ffd24a', ink: '#ffffff' },
    2.6,
  )
}

/** A capsule that came down here last year. It is a hot tub now. */
function spa(b: Bag, far: boolean) {
  const n = far ? 14 : 36
  b.kind = KIND.gloss
  lathe(
    b,
    (j) => (j === 0 ? '#5b3a2a' : j === 2 ? C.orange : '#f1eee6'),
    0,
    -0.5,
    0,
    [
      [2.2, 0],
      [2.9, 0.7],
      [2.6, 1.7],
      [2.5, 1.95],
      [2.3, 2.3],
      [2, 2.3],
      [2, 1.7],
    ],
    n,
  )
  b.kind = KIND.wet
  lathe(
    b,
    '#7fe0dc',
    0,
    1.3,
    0,
    [
      [2.02, 0],
      [0.01, 0.02],
    ],
    n,
  )
  b.kind = KIND.plain
  person(b, 61, { x: -0.9, y: 0.6, z: 0.2, turn: 0.5, who: 'bob' })
  person(b, 62, { x: 0.9, y: 0.6, z: -0.2, turn: -0.5, who: 'gran' })
  // The parachute makes a fine sunshade.
  b.kind = KIND.fabric
  b.tube('#e8edf2', 0, 0, -2.8, 0.09, 0, 5.6, -2.8, 0.07, 8)
  b.sway = 0.05
  lathe(
    b,
    (_, k) => (Math.floor((k * 12) / n) % 2 ? C.orange : '#fffaf0'),
    0,
    4.4,
    -1.6,
    [
      [3.6, 0],
      [3.3, 0.6],
      [2.4, 1.3],
      [1.1, 1.75],
      [0, 1.85],
    ],
    n,
  )
  lathe(
    b,
    C.orange,
    0,
    4.38,
    -1.6,
    [
      [0, 1.8],
      [2.4, 1.24],
      [3.55, 0],
    ],
    n,
  )
  b.sway = 0
  b.kind = KIND.plain
}

/** Capsules of earlier karts bob in the shallows under their parachutes. */
function splashdown(b: Bag, far: boolean, i: number) {
  const n = far ? 12 : 28
  b.phase = hash(i)
  b.sway = 0.05
  b.kind = KIND.gloss
  lathe(
    b,
    (j) => (j === 0 ? '#5b3a2a' : j === 2 ? hue(i) : '#eceae2'),
    0,
    -0.6,
    0,
    [
      [1.7, 0],
      [2.1, 0.5],
      [1.5, 1.9],
      [1.3, 2.3],
      [0.8, 2.8],
      [0, 2.9],
    ],
    n,
  )
  b.kind = KIND.fabric
  // The silk lies on the water behind it, half full of wind.
  lathe(
    b,
    (_, k) => (Math.floor((k * 12) / n) % 2 ? hue(i) : '#fffaf0'),
    1.4,
    0,
    -6.4,
    [
      [4.2, 0],
      [3.7, 0.9],
      [2.4, 1.7],
      [0.9, 2.1],
      [0, 2.16],
    ],
    n,
  )
  b.kind = KIND.plain
  if (!far)
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI
      b.tube(
        '#fffaf0',
        0,
        2,
        -0.6,
        0.02,
        1.4 + Math.cos(a) * 4,
        0.2,
        -6.4 + Math.sin(a) * 3.8,
        0.02,
        3,
      )
    }
  b.sway = b.phase = 0
}

/** A sand castle with a control tower and a runway. */
function sandCastle(b: Bag, far: boolean) {
  const n = far ? 9 : 22
  b.kind = KIND.sand
  b.box('#e0c388', 0, 0.7, 0, 5, 1.8, 3.4)
  for (const [x, z, h] of [
    [-2.5, -1.7, 3],
    [2.5, -1.7, 3.4],
    [-2.5, 1.7, 2.8],
    [2.5, 1.7, 2.8],
  ])
    lathe(
      b,
      '#e0c388',
      x,
      0,
      z,
      [
        [0.9, 0],
        [0.76, h],
        [0.95, h + 0.1],
        [0.95, h + 0.5],
        [0.02, h + 1.6],
      ],
      n,
    )
  lathe(
    b,
    '#ecd6a4',
    0,
    1,
    0,
    [
      [0.9, 0],
      [0.6, 3.6],
      [1.5, 4.4],
      [1.6, 5.2],
      [0.4, 5.7],
    ],
    n,
  )
  b.kind = KIND.plain
  b.tube('#e8edf2', 0, 6.4, 0, 0.05, 0, 8.4, 0, 0.04, 6)
  b.sway = 0.2
  b.box(C.orange, 0.6, 8, 0, 1.2, 0.6, 0.05)
  b.sway = 0
  person(b, 71, { x: 3.8, z: 1, size: 0.66, turn: -1.4 })
  person(b, 72, { x: -3.9, z: 0.4, size: 0.62, turn: 1.4 })
}

/** Torches of bamboo beside the road. */
function torch(b: Bag, far: boolean, i: number) {
  b.kind = KIND.wood
  b.tube('#a5794c', 0, -0.4, 0, 0.09, 0, 2.5, 0, 0.09, far ? 5 : 9)
  b.cone('#c98f56', 0, 3, 0, 0.3, -0.6, far ? 6 : 12)
  b.kind = KIND.plain
  b.glow = 1
  b.sway = 0.2
  b.phase = hash(i)
  tongue(b, '#ff7a12', 0, 0, 2.9, 1, 0.22, far ? 4 : 7)
  tongue(b, '#ffc83a', 0.03, 0, 2.9, 0.66, 0.13, far ? 4 : 6)
  b.sway = b.phase = b.glow = 0
}

function* strand(stage: Stage) {
  bonfire(stage)
  yield 'fire'
  surfRamp(stage)
  yield 'bonfire'
  for (let s = DOWN - 6, i = 0; s < S.beach + 2; s += 9, i++)
    for (const side of [-1, 1]) {
      const p = stage.sample(s)
      const lat = side < 0 ? -p.leftW - 2.2 : p.rightW + 2.2
      const at = beside(stage, s + (side > 0 ? 4 : 0), lat)
      if (at.y < 0.2) continue
      stage.stand(at, (b, far) => torch(b, far, i * 2 + side))
      if (i % 2) stage.lamp(at, '#ffbe84', 10, 0.95, 3.2)
    }
  yield 'torches'
  for (const [s, lat, i] of [
    [DOWN - 14, -20, 1],
    [DOWN + 12, -20, 2],
    [DOWN + 36, -21, 3],
    [DOWN + 60, 18.6, 4],
    [S.beach + 24, 19, 5],
    [S.beach + 34, -17, 6],
    [S.beach + 50, 20, 7],
    [DOWN + 24, 18.8, 8],
  ]) {
    party(stage, s, lat, i)
    yield 'parties'
  }
  const tower = beside(stage, DOWN + 42, 18.8)
  stage.stand(tower, guardTower, 1.15, 0.5)
  stage.lamp(tower, '#ffe2a0', 14, 1.2, 6)
  stage.stand(beside(stage, DOWN + 4, 19), spa, 1, 0.3)
  stage.notice(
    DOWN + 12,
    16.6,
    'SPLASHDOWN SPA',
    4.4,
    1.3,
    { slim: true, back: '#0f5e63', edge: '#ffc42e', ink: '#fff3dc', lit: true },
    2.6,
  )
  stage.stand(beside(stage, S.beach + 12, 18), sandCastle, 1)
  court(stage)
  yield 'court'
  const vans = [
    [DOWN - 20, -30],
    [DOWN - 10, -30.5],
    [DOWN, -30],
    [DOWN + 10, -30.6],
    [DOWN + 20, -30],
    [DOWN + 30, -30.4],
  ]
  for (const [i, [s, lat]] of vans.entries()) {
    const at = beside(stage, s, lat)
    stage.stand(at, (b, far) => camper(b, far, hue(i), i * 7 + 2), 1.1)
    stage.lamp(at, '#ffd98a', 10, 1.3, 3)
  }
  yield 'campers'
  const walls = [
    ['#f7f4ec', '#1fa7a0'],
    ['#ffb39a', '#8f3f5c'],
    ['#8fd3e6', '#1f5f8f'],
    ['#ffe08a', '#d9551f'],
    ['#e8e3f4', '#5b4a8f'],
    ['#bfe0d8', '#0f5e63'],
    ['#ffd9e6', '#d8527f'],
  ]
  for (const [i, [wall, trim]] of walls.entries()) {
    const at = beside(stage, DOWN - 26 + i * 9, -46)
    stage.stand(at, (b, far) => beachHouse(b, far, wall, trim, i + 2))
    stage.lamp(at, '#ffd9a0', 12, 0.9, 4)
  }
  yield 'houses'
  for (const [s, lat, tall] of [
    [DOWN - 16, -25, 11],
    [DOWN + 4, -25.4, 9],
    [DOWN + 24, -25, 12],
    [DOWN + 44, -26, 10],
    [DOWN + 50, -31, 13],
    [S.beach + 30, 16, 10],
    [S.beach + 40, 24, 12],
    [S.beach + 54, 15.4, 9],
    [S.beach + 58, -15, 11],
    [S.dunes - 6, -22, 12],
  ])
    stage.stand(beside(stage, s, lat), (b, far) =>
      palm(b, far, tall, s + lat, 1, tall % 2 === 0),
    )
  for (const [s, lat, many] of [
    [DOWN + 14, -17, 7],
    [DOWN + 44, -17, 6],
    [DOWN + 52, 16.8, 5],
    [S.beach + 20, 15.4, 6],
    [S.beach + 44, 14.6, 8],
    [S.beach + 46, -13.6, 6],
  ])
    crowd(stage, s, lat, many)
  for (const [s, lat, i] of [
    [DOWN - 2, 16.4, 0],
    [DOWN + 32, 17, 1],
    [DOWN + 34, 20.2, 2],
    [S.beach + 4, 17, 3],
  ])
    stage.stand(beside(stage, s, lat), (b, far) => {
      umbrella(b, far, hue(i))
      b.kind = KIND.fabric
      b.box(hue(i + 2), 1.6, 0.08, 0.6, 1, 0.1, 2.2)
      b.box('#fffaf0', 1.6, 0.1, 1.3, 1.01, 0.1, 0.3)
      b.kind = KIND.plain
      person(b, s, { x: 1.6, y: 0.1, z: 0.2, sits: true })
    })
  for (const [i, [s, lat]] of [
    [S.beach + 58, 14.4],
    [S.dunes - 2, 14.6],
  ].entries()) {
    const at = beside(stage, s, lat)
    stage.stand(at, (b, far) => {
      stall(b, far, hue(i * 4), '#fff8ec', ['#ffb01f', '#e5382f'][i])
      person(b, 31 + i, { z: 0.1 })
    })
    stage.lamp(at, '#ffd98a', 9, 1.2, 2.4)
    stage.notice(
      s - 3,
      lat - 0.4,
      ['WISH YOU WERE HOVERING', 'TACOS: NOW WITH GRAVITY'][i],
      4.8,
      1,
      {
        slim: true,
        back: '#5b2433',
        edge: '#ff9a4a',
        ink: '#ffd98a',
        lit: true,
      },
      3.6,
    )
  }
  stage.over(
    DOWN + 34,
    'WELCOME BACK. HOW WAS UP?',
    { back: '#c98d52', edge: '#fff3dc', ink: '#fff8ea' },
    9,
    19,
    2.6,
    '#8a6240',
  )
  yield 'beach life'
}

function* dunes(stage: Stage) {
  const bed = bedOf(stage)
  let seed = 5
  // Tufts, thick near the road and thinner beyond it.
  for (let z = 26, n = 0; z < 112; z += 4.6, n++) {
    for (let x = -112; x < 70; x += 4.6) {
      seed++
      const px = x + (hash(seed) - 0.5) * 4
      const pz = z + (hash(seed * 1.7) - 0.5) * 4
      if (inland(px, pz) < 14) continue
      const { d, p } = stage.land.nearest(px, pz)
      if (d < 2 || d > 46) continue
      const thick = noise2(px / 13 + 5, pz / 13)
      if (hash(seed * 3.1) > (thick > 0.5 ? 0.8 : 0.3)) continue
      const at = { x: px, y: bed(px, pz), z: pz, yaw: seed, s: p.s, p }
      if (hash(seed * 5.3) > 0.8)
        stage.stand(at, (b, far) => icePlant(b, far, seed, 1.4))
      else
        for (let k = 0; k < 2; k++) {
          const gx = px + Math.cos(k * 2.1 + seed) * 1.2
          const gz = pz + Math.sin(k * 2.1 + seed) * 1.2
          stage.close({ ...at, x: gx, z: gz, y: bed(gx, gz) }, (b) =>
            b.stamp(PLANTS.grass, {
              turn: (seed + k) * 2.3,
              size: [1.9, 1.7, 1.9],
              hues: ['#8aa552', '#d9dc92'],
            }),
          )
        }
    }
    if (n % 6 === 0) yield 'dune grass'
  }
  // Paper bags with a candle in each light the boardwalk.
  for (let s = S.beach + 8, i = 0; s < S.dunes; s += 5, i++)
    for (const side of [-1, 1]) {
      const p = stage.sample(s)
      const at = across(stage, s, side < 0 ? -p.leftW - 1 : p.rightW + 1, 0.02)
      stage.stand(at, (b) => {
        b.glow = 0.85
        b.box(i % 3 ? '#ffc46a' : '#ff9a5a', 0, 0.36, 0, 0.5, 0.72, 0.5)
        b.glow = 0
      })
      if ((i + (side > 0 ? 1 : 0)) % 2) stage.lamp(at, '#ffd6a4', 8, 0.8, 1.4)
    }
  yield 'candles'
}

/** A mat of ice plant: fat fingers and pink flowers. */
function icePlant(b: Bag, far: boolean, seed: number, size: number) {
  const n = far ? 3 : 8
  for (let i = 0; i < n; i++) {
    const a = seed + i * 2.4
    const r = Math.sqrt(i / n) * 1.5 * size
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    b.kind = KIND.leaf
    b.lump(
      ['#6d9a4a', '#84ab52', '#a2603f'][i % 3],
      x,
      0.12,
      z,
      0.8 * size,
      0.34,
      0.7 * size,
      seed + i,
    )
    b.kind = KIND.plain
    if (!far)
      b.cone(
        ['#ff5fae', '#ff8fd0', '#ffd23f'][((i + seed) % 3) | 0],
        x + 0.2,
        0.55,
        z,
        0.32,
        -0.2,
        9,
      )
  }
}

/** The refinery, dressed for the holidays by people with a crane. */
function refinery(stage: Stage) {
  const site = {
    ...anywhere(stage, 128, 11, 84, -Math.PI / 2),
    s: S.beach + 20,
  }
  const strung = ['#ff4a3a', '#ffd24a', '#5fe08a', '#5fb8ff', '#ff7ad0']
  stage.stand(site, (b, far) => {
    const n = far ? 9 : 20
    for (const [x, z, h, r, c] of [
      [-44, 0, 26, 1.8, '#dfe5ea'],
      [-36, 8, 36, 1.5, '#f7f3e8'],
      [-26, -4, 22, 2.6, '#c9d2d9'],
      [-14, 6, 32, 1.6, '#dfe5ea'],
      [14, 9, 26, 2.2, '#c9d2d9'],
      [24, 0, 40, 1.6, '#f7f3e8'],
    ] as const) {
      b.kind = KIND.metal
      lathe(
        b,
        (j) => (j === 3 ? C.orange : c),
        x,
        0,
        z,
        [
          [r * 1.2, 0],
          [r, 1.4],
          [r, h - 2],
          [r * 0.9, h - 1.4],
          [r * 0.8, h],
          [0, h + 0.6],
        ],
        n,
      )
      for (let k = 1; k < 5; k++)
        hoop(b, '#8b96a5', x, (h * k) / 5, z, r + 0.5, 0.12, 0.5, n)
      b.kind = KIND.plain
      // Lights wound round every column.
      b.glow = 1
      const many = far ? 12 : 60
      for (let i = 0; i < many; i++) {
        const a = i * (far ? 1.9 : 0.62)
        const y = 1.5 + ((h - 3) * i) / many
        const w = far ? 0.55 : 0.26
        b.box(
          strung[(i + Math.round(x)) % 5 < 0 ? 0 : (i + 60) % 5],
          x + Math.cos(a) * (r + 0.24),
          y,
          z + Math.sin(a) * (r + 0.24),
          w,
          w,
          w,
        )
      }
      b.glow = 0
    }
    for (const [x, z, c] of [
      [-62, 4, C.teal],
      [-78, -4, C.red],
      [-70, 20, '#2f9b5f'],
      [44, 2, C.red],
      [60, 10, '#2f9b5f'],
    ] as const) {
      // Tanks tied up as presents.
      b.kind = KIND.gloss
      lathe(
        b,
        '#f7f3e8',
        x,
        0,
        z,
        [
          [7, 0],
          [7, 8],
          [6.4, 8.8],
          [0, 9.6],
        ],
        far ? 14 : 36,
      )
      for (const [w, d] of [
        [14.3, 1.3],
        [1.3, 14.3],
      ])
        b.box(c, x, 4.4, z, w, 8.8, d)
      if (far) continue
      hoop(b, c, x - 1.2, 10.6, z, 1.3, 0.3, 0.5, 20)
      hoop(b, c, x + 1.2, 10.6, z, 1.3, 0.3, 0.5, 20)
    }
    b.kind = KIND.steel
    for (const y of [5, 9, 14]) {
      b.tube('#aeb9c4', -46, y, 2, 0.5, 26, y, 2, 0.5, far ? 5 : 10)
      if (!far)
        stringLights(b, [-46, y + 0.5, 1], [26, y + 0.5, 1], {
          n: 46,
          sag: 0.8,
          size: 0.24,
          colors: strung,
        })
    }
    // Red and white: the tall one is a candy cane.
    b.kind = KIND.gloss
    const cane = Array.from({ length: far ? 14 : 40 }, (_, i, u = 0) => {
      u = i / (far ? 13 : 39)
      if (u < 0.7) return [2, (u / 0.7) * 44, -8] as const
      const a = ((u - 0.7) / 0.3) * Math.PI
      return [2 + 6 - Math.cos(a) * 6, 44 + Math.sin(a) * 7, -8] as const
    })
    cane.slice(1).forEach((q, i) => {
      const p = cane[i]
      const band = far ? i : Math.floor(i / 2)
      b.tube(
        band % 2 ? '#ffffff' : '#e5382f',
        p[0],
        p[1],
        p[2],
        1.8,
        q[0],
        q[1],
        q[2],
        1.8,
        n,
      )
    })
    // A star on the tallest column.
    b.kind = KIND.plain
    b.glow = 1
    plate(
      b,
      '#ffe27a',
      Array.from({ length: 10 }, (_, i): [number, number] => {
        const a = (i / 10) * TAU + Math.PI / 2
        const r = i % 2 ? 1.6 : 3.8
        return [24 + Math.cos(a) * r, 44 + Math.sin(a) * r]
      }),
      0.5,
      -0.5,
    )
    b.sway = 0.3
    tongue(b, '#ffb04a', -36, 8, 36.4, 7, 1.3, far ? 5 : 9)
    tongue(b, '#fff0a0', -36, 8, 36.4, 4.4, 0.7, far ? 5 : 9)
    b.sway = b.glow = 0
  })
  stage.lamps.add(site.x - 8, 30, site.z, '#ffd9a0', 60, 1.2)
  stage.signs.add(
    'SEASONS GREASINGS',
    { back: '#a8160e', edge: '#ffe27a', ink: '#fff3c8', lit: true },
    site.x - 12,
    22,
    site.z + 6,
    -Math.PI / 2,
    34,
    5,
  )
}

/** The pier, with a round house at its end. */
function pier(stage: Stage) {
  const [x0, z0, x1, z1] = [8, 112, 34, 232]
  const y = 6.4
  const len = Math.hypot(x1 - x0, z1 - z0)
  const [ux, uz] = [(x1 - x0) / len, (z1 - z0) / len]
  const yaw = Math.atan2(ux, -uz)
  for (let d = 0, i = 0; d < len; d += 9, i++) {
    const x = x0 + ux * (d + 4.5)
    const z = z0 + uz * (d + 4.5)
    stage.stand({ ...anywhere(stage, x, 0, z, yaw), s: S.beach }, (b, far) => {
      b.kind = KIND.planks
      b.box('#a9764a', 0, y, 0, 8, 0.4, 9)
      b.kind = KIND.wood
      for (const px of [-2.8, 2.8]) {
        b.tube('#7a5232', px, -9.6, 0, 0.42, px, y, 0, 0.36, far ? 6 : 12)
        b.tube(
          '#fffaf0',
          px * 1.36,
          y + 1.1,
          -4.5,
          0.07,
          px * 1.36,
          y + 1.1,
          4.5,
          0.07,
          6,
        )
        for (const pz of far ? [0] : [-3, 0, 3])
          b.tube(
            '#fffaf0',
            px * 1.36,
            y,
            pz,
            0.07,
            px * 1.36,
            y + 1.2,
            pz,
            0.07,
            6,
          )
      }
      b.kind = KIND.plain
      if (i % 2) {
        if (!far) person(b, i * 7, { x: 2, y: y + 0.2, z: -1, turn: 1.4 })
        return
      }
      b.tube('#5b6675', -3.4, y, 0, 0.1, -3.4, y + 3.6, 0, 0.08, 8)
      b.glow = 1
      ball(
        b,
        '#ffdf9a',
        -3.4,
        y + 3.9,
        0,
        0.46,
        0.46,
        far ? 8 : 16,
        far ? 5 : 10,
      )
      b.glow = 0
    })
    if (i % 2 === 0) stage.lamps.add(x, y + 4, z, '#ffd9a0', 13, 1.1)
  }
  const end = {
    ...anywhere(stage, x1 + ux * 6, 0, z1 + uz * 6, yaw + Math.PI),
    s: S.beach,
  }
  stage.stand(end, (b, far) => {
    const n = far ? 12 : 32
    b.kind = KIND.wood
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU
      const [x, z] = [Math.cos(a) * 9, Math.sin(a) * 9]
      b.tube('#7a5232', x, -9.8, z, 0.5, x, y, z, 0.44, 8)
    }
    lathe(
      b,
      '#a9764a',
      0,
      y - 0.6,
      0,
      [
        [12, 0],
        [12, 0.8],
        [0.1, 0.84],
      ],
      n,
    )
    b.kind = KIND.plaster
    lathe(
      b,
      '#fffaf0',
      0,
      y,
      0,
      [
        [7.4, 0],
        [7.4, 4.2],
      ],
      n,
    )
    b.kind = KIND.glass
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU
      b.phase = hash(i)
      b.box(
        '#ffd98a',
        Math.cos(a) * 7.2,
        y + 2.3,
        Math.sin(a) * 7.2,
        0.5,
        2,
        2.4,
        { y: -a },
      )
    }
    b.phase = 0
    b.kind = KIND.tile
    lathe(
      b,
      '#d9551f',
      0,
      y + 4,
      0,
      [
        [8.8, 0],
        [3, 3.2],
        [3, 4.2],
      ],
      n,
    )
    b.kind = KIND.plaster
    lathe(
      b,
      '#fffaf0',
      0,
      y + 8,
      0,
      [
        [2.8, 0],
        [2.8, 1.6],
      ],
      n,
    )
    b.kind = KIND.tile
    lathe(
      b,
      '#c8492f',
      0,
      y + 9.6,
      0,
      [
        [3.4, 0],
        [0.1, 2.6],
      ],
      n,
    )
    b.kind = KIND.plain
    b.glow = 1
    // Strings of lamps from the roof to the rail.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      for (let k = 1; k < 9; k++) {
        const u = k / 9
        const r = 1 + 10.4 * u
        const h = y + 12 - 10.6 * u - Math.sin(u * Math.PI) * 1.4
        b.lump(
          GAY[(i + k) % 6],
          Math.cos(a) * r,
          h,
          Math.sin(a) * r,
          0.2,
          0.2,
          0.2,
          k,
        )
      }
    }
    b.glow = 0
  })
  stage.lamps.add(end.x, y + 6, end.z, '#ffd98a', 26, 1.6)
}

function offshore(stage: Stage) {
  for (const [x, z, i] of [
    [-104, 128, 0],
    [-66, 134, 1],
    [-34, 146, 5],
  ]) {
    const at = { ...anywhere(stage, x, 0, z, i * 1.7), s: DOWN + 20 }
    stage.stand(at, (b, far) => splashdown(b, far, i))
    stage.lamps.add(x, 3, z, '#ffd98a', 9, 1)
  }
  for (const [x, z, sail, yaw] of [
    [-150, 178, '#ffffff', 0.4],
    [-86, 196, '#ff7a2f', 2.4],
    [-20, 190, '#1fa7a0', 1],
    [76, 224, '#ffc42e', 0.2],
    [-196, 146, '#ff6fa0', 2.9],
  ] as const) {
    const at = { ...anywhere(stage, x, 0, z, yaw), s: DOWN + 20 }
    stage.stand(at, (b, far) => boat(b, far, '#fffaf0', sail, sail), 2)
    stage.lamps.add(x, 5, z, '#ffe2a0', 10, 1)
  }
}

/** Concentric rings in the sand: here is a good place to land. */
function target(stage: Stage) {
  const s = DOWN + 8
  const m = 40
  const at = (a: number, r: number) =>
    [s + Math.sin(a) * r, Math.cos(a) * r] as const
  for (const [r0, r1, color] of [
    [5.6, 6.6, '#fffaf0'],
    [3.2, 4.4, '#ff5a3a'],
    [0, 1.6, '#ffc42e'],
  ] as const)
    stage.plot.both(s, (b) => {
      b.kind = KIND.sand
      for (let i = 0; i < m; i++) {
        const [a, c] = [(i / m) * TAU, ((i + 1) / m) * TAU]
        const v = [at(a, r0), at(a, r1), at(c, r0), at(c, r1)].map(
          ([t, lat]) => {
            const q = across(stage, t, lat, 0.05)
            return b.vert(q.x, q.y, q.z, ink(color))
          },
        )
        b.quad(v[2], v[0], v[3], v[1])
      }
      b.kind = KIND.plain
    })
  // Beside it two towels as long as a runway, with a fringe at both ends.
  for (const side of [-1, 1]) {
    const tones = side < 0 ? ['#1fa7a0', '#fffaf0'] : ['#ff7a2f', '#fffaf0']
    const wide = Array.from({ length: 8 }, (_, i): [number, number] => [
      side * 10.2 - 2.1 + i * 0.6,
      0.05,
    ])
    loft(stage, DOWN + 1, DOWN + 23, 1, wide, (i, k) => ({
      color:
        k === 0 || k === 21
          ? tones[1]
          : k === 2 || k === 19
            ? '#ffc42e'
            : tones[i % 2],
      kind: KIND.fabric,
      shade: k === 0 || k === 21 ? 0.86 : 1,
    }))
  }
  // The line that the last wave left.
  loft(
    stage,
    DOWN + 2,
    S.beach - 2,
    1,
    (s) => {
      const lat = 12.6 + Math.sin(s * 0.31) * 0.5 + Math.sin(s * 0.83) * 0.22
      return [
        [lat, 0.05],
        [lat + 0.32 + Math.sin(s * 1.7) * 0.12, 0.05],
      ]
    },
    () => ({ color: '#fffdf4', kind: KIND.foam }),
  )
}

/** Where the road begins, a bank of sand runs down to the shore. */
function bank(stage: Stage) {
  const s = S.fall[1] - 8
  const p = across(stage, s, 0)
  const { leftW, rightW } = p.p
  const bed = bedOf(stage)
  const flat = Math.hypot(p.p.tx, p.p.tz)
  const [tx, tz] = [p.p.tx / flat, p.p.tz / flat]
  const [cols, rows] = [14, 6]
  stage.plot.both(s + 1, (b) => {
    b.kind = KIND.sand
    const v: number[] = []
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols
        const back = (j / rows) * (9 + 2.4 * noise2(i * 0.6, 3))
        // Wider at the foot, as sand lies.
        const lat = (u * (leftW + rightW) - leftW) * (1 + back * 0.02)
        const x = p.x - p.p.nx * lat - tx * back
        const z = p.z - p.p.nz * lat - tz * back
        const drop = (j / rows) ** 1.4
        const y = p.y + 0.01 + (bed(x, z) - 0.25 - p.y) * drop
        v.push(b.vert(x, y, z, ink('#e2c48c'), 1 - 0.12 * drop))
      }
    const row = cols + 1
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = j * row + i
        b.quad(v[a + row], v[a + row + 1], v[a], v[a + 1])
      }
    b.kind = KIND.plain
  })
}

/**
 * What one sees below on the last metres of the way down: arrows that lead to
 * the runway, people who came for the show, and a sun raked into the sand.
 */
function* approach(stage: Stage) {
  const bed = bedOf(stage)
  const on = (s: number, lat: number, up = 0.09) => {
    const q = across(stage, s, lat)
    return [q.x, bed(q.x, q.z) + up, q.z] as const
  }
  /** A stripe over the sand between two places given as station and side. */
  const stripe = (
    b: Bag,
    [s0, l0]: readonly [number, number],
    [s1, l1]: readonly [number, number],
    wide: number,
    color: string,
  ) => {
    const n = 4
    const long = Math.hypot(s1 - s0, l1 - l0)
    const [us, ul] = [(s1 - s0) / long, (l1 - l0) / long]
    const row: number[] = []
    for (let i = 0; i <= n; i++) {
      const [s, l] = [s0 + ((s1 - s0) * i) / n, l0 + ((l1 - l0) * i) / n]
      for (const o of [-1, 1]) {
        const [x, y, z] = on(s - ul * o * wide, l + us * o * wide)
        row.push(b.vert(x, y, z, ink(color)))
      }
    }
    for (let i = 0; i < n; i++)
      b.quad(row[i * 2], row[i * 2 + 1], row[i * 2 + 2], row[i * 2 + 3])
  }
  stage.plot.both(DOWN - 9, (b) => {
    b.kind = KIND.fabric
    b.glow = 0.3
    for (let i = 0; i < 6; i++) {
      const s = DOWN - 92 + i * 12
      const color = i % 2 ? '#fffaf0' : '#ff7a2f'
      for (const o of [-1, 1]) stripe(b, [s, o * 6.4], [s + 6, 0], 0.8, color)
    }
    b.glow = 0
    // The sun: a round face with rays, a smile and two eyes.
    b.kind = KIND.sand
    const [ms, ml] = [DOWN - 62, -27]
    const dark = '#a97b45'
    const ring = (r: number, a0: number, a1: number, m: number, w: number) => {
      const at = (k: number) => {
        const a = a0 + ((a1 - a0) * k) / m
        return [ms + Math.cos(a) * r, ml + Math.sin(a) * r] as const
      }
      for (let k = 0; k < m; k++) stripe(b, at(k), at(k + 1), w, dark)
    }
    ring(8, 0, TAU, 22, 0.42)
    ring(4.6, Math.PI * 0.62, Math.PI * 1.38, 8, 0.36)
    for (const o of [-1, 1])
      stripe(b, [ms + 1.4, ml + o * 2.8], [ms + 3.4, ml + o * 2.8], 0.7, dark)
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU
      const at = (r: number) =>
        [ms + Math.cos(a) * r, ml + Math.sin(a) * r] as const
      stripe(b, at(9.6), at(k % 2 ? 12 : 13.6), 0.42, dark)
    }
    b.kind = KIND.plain
  })
  yield 'raked sun'
  // Towels, shades and those who lie there with a good view up.
  for (let i = 0; i < 16; i++) {
    const s = DOWN - 100 + ((i * 31.7) % 84)
    const lat = (i % 2 ? 1 : -1) * (10.5 + hash(i * 3.3) * 7)
    const [x, , z] = on(s, lat)
    if (inland(x, z) < 0.5) continue
    const tone = hue(i * 5)
    stage.stand(
      onBed(stage, x, z, hash(i) * TAU),
      (b, far) => {
        b.kind = KIND.fabric
        for (let k = 0; k < 5; k++)
          b.box(k % 2 ? '#fffaf0' : tone, 0, 0.06, -1 + k * 0.5, 1.3, 0.07, 0.5)
        b.kind = KIND.plain
        if (i % 3 !== 2) umbrella(b, far, tone, '#fff8ec', 1.4, 0.6, 2.6)
        person(b, i * 7 + 3, { y: 0.1, sits: true })
        if (i % 4 === 0) person(b, i * 5 + 1, { x: -1.6, z: 0.8 })
      },
      1,
    )
  }
  yield 'sunbathers'
}

export function* beach(stage: Stage) {
  fires.length = 0
  target(stage)
  bank(stage)
  yield 'target'
  yield* approach(stage)
  yield* strand(stage)
  yield* dunes(stage)
  refinery(stage)
  yield 'refinery'
  pier(stage)
  yield 'pier'
  offshore(stage)
  yield 'boats'
  trail(
    stage,
    [
      [-140, 68],
      [-96, 67],
      [-62, 66.5],
    ],
    4,
    (k, l) =>
      l === 0 && k % 3 === 0 ? '#ffe08a' : k % 2 ? '#cfc9bb' : '#d8d2c4',
  )
  stage.stand(onBed(stage, -108, 58, 0.7), (b, far) =>
    car(b, far, '#6fd0c4', 'van'),
  )
  yield 'offshore'
}
