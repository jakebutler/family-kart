import { PIPE1 } from '../../../../gp/courses/longbeach'
import { type Bag, hash } from '../../mesh'
import { person } from '../../people'
import { shrub } from '../../plants'
import { ball, hoop, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { clone } from './clones'
import { broadleaf, bungalow, palm, stringLights, umbrella } from '../../town'
import { tabby } from './art'
import { board } from './front'
import { dry } from './ground'
import {
  bar,
  BUTTER,
  CORAL,
  CREAM,
  MAT,
  NAVY,
  type P3,
  PINK,
  some,
  spot,
  TURQ,
  WHITE,
} from './kit'
import { midway, taken } from './midway'
import { house } from './street'
import { uptown } from './uptown'

/** What lies on dry land: a beach, a park under the coaster, and the town. */

const TOWELS = [CORAL, TURQ, BUTTER, PINK, '#4f7fd0', '#8cd05a', '#ffffff']

/** Metres from a place to the edge of the nearest road or hop. */
const clear = (stage: Stage, x: number, n: number) => {
  let best = 1e9
  for (const p of stage.track.samples) {
    const d = Math.hypot(p.x - x, p.z + n)
    best = Math.min(best, d - Math.max(p.leftW, p.rightW))
  }
  return best
}

/** A towel with stripes that follows the sand. */
function towel(b: Bag, c: string, stripe: string) {
  b.kind = MAT.fabric
  for (let i = 0; i < 5; i++)
    b.box(
      i % 2 ? stripe : c,
      0,
      0.05 + Math.sin(i) * 0.01,
      i * 0.4 - 0.8,
      0.95,
      0.05,
      0.4,
    )
  b.kind = MAT.plain
}

/** Somebody flat on their back who will be sorry tomorrow. */
function sunbather(b: Bag, seed: number) {
  towel(b, some(TOWELS, seed), some(TOWELS, seed + 5))
  const from = b.pos.length
  person(b, seed, {})
  b.rework(from, (v) => v.set(v.x, 0.2 + v.z * 0.9, 0.85 - v.y))
}

/** A lifeguard's tower: a hut on stilts, with a ramp and a flag. */
function tower(b: Bag, far: boolean, c: string) {
  b.kind = MAT.wood
  for (const x of [-1.5, 1.5])
    for (const z of [-1.5, 1.5])
      b.tube(
        WHITE,
        x * 1.25,
        -0.5,
        z * 1.25,
        0.12,
        x,
        2.2,
        z,
        0.12,
        far ? 5 : 10,
      )
  b.box('#e6cfa4', 0, 2.2, 0.3, 4.4, 0.18, 4.8)
  b.box(c, 0, 3.5, -0.4, 3, 2.5, 2.9)
  b.box(WHITE, 0, 2.6, 1.06, 3.04, 0.6, 0.08)
  b.kind = MAT.glass
  b.phase = 0.06
  b.box('#bfe9f5', 0, 3.85, 1.07, 2.5, 1, 0.08)
  b.phase = 0
  b.kind = MAT.wood
  b.box(WHITE, 0, 4.9, -0.1, 4.2, 0.2, 4.4, { x: 0.1 })
  // The ramp down to the sand.
  const from = b.pos.length
  b.box('#d9b27c', 0, 0, 0, 1.2, 0.12, 4.8)
  b.rework(from, (v) => v.set(v.x + 1.3, 1.1 - v.z * 0.46, 4.7 + v.z * 0.9))
  if (far) return void (b.kind = MAT.plain)
  for (const x of [-2.1, 2.1]) {
    b.box(WHITE, x, 3.1, 0.6, 0.08, 0.08, 4)
    for (const z of [-1.2, 0.8, 2.6]) b.box(WHITE, x, 2.7, z, 0.08, 0.9, 0.08)
  }
  b.tube(WHITE, -1.7, 4.8, -1.4, 0.05, -1.7, 7.4, -1.4, 0.05, 8)
  b.kind = MAT.fabric
  b.sway = 0.2
  b.box('#ffd23c', -1, 6.9, -1.4, 1.3, 0.8, 0.04)
  b.sway = 0
  b.kind = MAT.gloss
  const ring = b.pos.length
  hoop(b, '#ff5a3c', 0, 0, 0, 0.44, 0.11, 0.11, 22)
  b.rework(ring, (v) => v.set(1.56, 3.2 + v.y, -0.4 + v.z))
  b.kind = MAT.plain
}

/** A cat of sand, four metres long, that children have nearly finished. */
function sandcat(b: Bag, far: boolean) {
  const sand = '#d9b678'
  const n = far ? 1 : 3
  b.kind = MAT.sand
  b.lump('#cfa968', 0, 0, 0, 3.6, 0.35, 2.6, 3, n)
  // A loaf: body, chest, head, ears, paws and a tail that goes round.
  b.lump(sand, 0.4, 0.8, 0, 2.2, 1.25, 1.4, 1, n)
  b.lump(sand, -1.6, 1.4, 0, 1.05, 0.95, 1.05, 2, n)
  for (const s of [-1, 1]) {
    b.cone(sand, -1.6, 2.05, s * 0.55, 0.36, 0.62, far ? 6 : 16)
    b.lump('#e6c78c', -2.35, 0.5, s * 0.5, 0.5, 0.3, 0.32, 5, n)
    b.lump('#e6c78c', -2.5, 1.2, s * 0.26, 0.26, 0.22, 0.3, 6, n)
  }
  pipe(
    b,
    sand,
    [
      [2.4, 0.5, 0.2],
      [2.5, 0.45, 1.2],
      [1.4, 0.4, 1.8],
      [0, 0.4, 1.8],
    ],
    0.3,
    far ? 5 : 14,
  )
  if (far) return void (b.kind = MAT.plain)
  // Shut eyes, a shell for a nose, whiskers of straw, stripes by rake.
  b.kind = MAT.plain
  for (const s of [-1, 1]) {
    pipe(
      b,
      '#6b4a2a',
      [0.1, 0.24, 0.4, 0.56].map((z, i): P3 => [
        -2.56 + i * 0.05,
        1.62 - [0, 0.07, 0.07, 0][i],
        s * z,
      ]),
      0.03,
      6,
    )
    for (const k of [0, 1, 2])
      bar(
        b,
        '#e9d9a8',
        [-2.55, 1.24, s * 0.3],
        [-2.5, 1.1 + k * 0.17, s * 1.35],
        0.015,
        5,
      )
  }
  ball(b, '#ff9ec2', -2.72, 1.36, 0, 0.12, 0.1, 10, 6)
  for (let i = 0; i < 5; i++) {
    const from = b.pos.length
    hoop(b, '#b98f52', 0, 0, 0, 1.34, 0.05, 0.05, 26)
    const x = -0.4 + i * 0.45
    b.rework(from, (v) =>
      v.set(x + v.x, 0.8 + v.y * (0.95 - Math.abs(i - 2) * 0.05), v.z * 1.05),
    )
  }
  b.kind = MAT.gloss
  for (const [x, z, c] of [
    [-3.2, 1.8, CORAL],
    [2.6, -1.9, '#2f7fd6'],
  ] as const) {
    lathe(
      b,
      c,
      x,
      0.1,
      z,
      [
        [0.26, 0],
        [0.34, 0.5],
        [0.3, 0.5],
        [0.24, 0.1],
      ],
      18,
    )
    bar(b, WHITE, [x - 0.34, 0.6, z], [x + 0.34, 0.6, z], 0.03, 6)
  }
  b.kind = MAT.plain
  person(b, 71, { x: -3.5, z: 1, turn: 1.2, who: 'curls', size: 0.68 })
  person(b, 74, { x: 1.4, z: 2.6, turn: 3, who: 'lad', size: 0.62 })
  person(b, 78, { x: 3.2, z: -0.6, turn: -1.6, who: 'bob', size: 0.72 })
}

/** A net, two teams, and a ball that never comes down. */
function volley(b: Bag, far: boolean) {
  b.kind = MAT.wood
  for (const x of [-4.4, 4.4])
    b.tube('#e8c08a', x, -0.4, 0, 0.1, x, 2.8, 0, 0.09, far ? 5 : 10)
  b.kind = MAT.fabric
  for (const y of [1.7, 2.6]) b.box(WHITE, 0, y, 0, 8.8, 0.1, 0.03)
  if (!far) {
    for (let x = -4.2; x <= 4.2; x += 0.35)
      b.box(WHITE, x, 2.15, 0, 0.025, 0.9, 0.02)
    for (const y of [1.92, 2.15, 2.38]) b.box(WHITE, 0, y, 0, 8.8, 0.025, 0.02)
  }
  b.kind = MAT.gloss
  ball(b, BUTTER, 1, 4, 0.8, 0.26, 0.26, 16, 10)
  b.kind = MAT.plain
  for (let i = 0; i < 4; i++)
    person(b, 131 + i * 7, {
      x: (i % 2) * 4 - 2,
      z: i < 2 ? 2.4 : -2.4,
      turn: i < 2 ? Math.PI : 0,
    })
}

function* beach(stage: Stage) {
  const s = PIPE1 + 4
  const put = (
    x: number,
    n: number,
    face: number,
    draw: (b: Bag, far: boolean) => void,
  ) => stage.stand(spot(stage, x, n, { face, s }), draw)
  put(-268, -78, 210, (b, far) => tower(b, far, CORAL))
  put(-306, -100, 40, (b, far) => tower(b, far, TURQ))
  put(-271, -92, 290, sandcat)
  put(-304, -122, 20, volley)
  const [x, n] = [-262, -84]
  const ground = stage.land.height(x, -n)
  stage.signs.add(
    'CAT ON DUTY. ASLEEP.',
    { back: '#ffd23c', edge: NAVY, ink: NAVY },
    x,
    ground + 2.2,
    -n,
    (-20 * Math.PI) / 180,
    4.4,
    1.1,
    true,
  )
  put(x, n, 340, (b) => {
    b.kind = MAT.wood
    for (const k of [-1.6, 1.6])
      b.tube('#a5774c', k, -0.4, 0.1, 0.09, k, 2.7, 0.1, 0.08, 9)
    b.kind = MAT.plain
  })
  yield 'towers'
  // Parasols and those below them, where the sand is wide enough.
  let many = 0
  for (let i = 0; i < 420 && many < 74; i++) {
    const u = hash(i * 3.7)
    const [px, pn] =
      i % 3
        ? [-318 + u * 62, -74 - hash(i * 5.1) * 60]
        : [
            -256 + u * 190,
            i % 2 ? -100 - hash(i * 5.1) * 9 : -186 - hash(i * 5.1) * 14,
          ]
    if (dry(px, pn) < 3 || clear(stage, px, pn) < 3) continue
    if (
      Math.hypot(px + 268, pn + 82) < 11 ||
      Math.hypot(px + 304, pn + 116) < 10
    )
      continue
    many++
    const at = spot(stage, px, pn, { face: hash(i) * 360, s: i % 3 ? s : 1150 })
    stage.stand(at, (b, far) => {
      if (i % 4 === 0) {
        umbrella(b, far, some(TOWELS, i), CREAM, 0, 0, 2.5)
        if (!far) {
          b.kind = MAT.gloss
          b.box('#2f7fd6', 1.4, 0.26, 0.4, 0.6, 0.46, 0.4)
          b.box(WHITE, 1.4, 0.52, 0.4, 0.64, 0.1, 0.44)
          b.kind = MAT.plain
        }
      }
      if (!far) sunbather(b, i * 1.9)
      else towel(b, some(TOWELS, i * 1.9), CREAM)
    })
  }
  yield 'sunbathers'
  // Boards in the sand, like a fence.
  for (const [px, pn] of [
    [-299, -92],
    [-276, -104],
  ])
    put(px, pn, 60, (b) => {
      for (let i = 0; i < 6; i++)
        board(
          b,
          i * 1 - 2.5,
          -0.1,
          0,
          2.3 + (i % 3) * 0.25,
          some(TOWELS, i * 3 + px),
          some(TOWELS, i + 9),
        )
    })
  for (let i = 0; i < 26; i++) {
    const px = i < 9 ? -322 + i * 1.6 : -258 + (i - 9) * 11.4
    const pn = i < 9 ? -132 + (i % 3) * 7 : i % 2 ? -98 : -194
    if (dry(px, pn) < 5 || clear(stage, px, pn) < 4) continue
    const at = spot(stage, px, pn, { face: 0, s: i < 9 ? s : 1150 })
    stage.stand(at, (b, far) =>
      palm(b, far, 9 + hash(i) * 5, i * 3.3, 1, i % 4 === 0),
    )
  }
  yield 'palms'
}

// --------------------------------------------------------------------- the park

/** Popcorn, balloons or lemonade on two wheels. */
function cart(b: Bag, far: boolean, i: number) {
  const c = [CORAL, TURQ, '#ffb53a'][i % 3]
  b.kind = MAT.gloss
  b.box(c, 0, 1, 0, 1.8, 0.9, 1)
  b.box(CREAM, 0, 1.5, 0, 2, 0.12, 1.2)
  b.kind = MAT.glass
  b.phase = 0.05
  b.box('#fff0c0', 0, 2, 0, 1.5, 0.9, 0.8)
  b.phase = 0
  b.kind = MAT.fabric
  lathe(
    b,
    (_j, k) => (k % 2 ? c : WHITE),
    0,
    2.55,
    0,
    [
      [1.4, 0],
      [1.3, 0.2],
      [0.5, 0.75],
      [0, 0.85],
    ],
    far ? 8 : 24,
  )
  b.kind = MAT.wood
  for (const s of [-1, 1]) {
    if (far) b.tube('#7a4630', s * 0.95, 0.5, 0, 0.5, s, 0.5, 0, 0.5, 10)
    else {
      hoop(b, '#7a4630', s * 0.98, 0.5, 0, 0.46, 0.05, 0.05, 26)
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4
        const [y, z] = [Math.sin(a) * 0.45, Math.cos(a) * 0.45]
        bar(
          b,
          '#a5774c',
          [s * 0.98, 0.5 - y, -z],
          [s * 0.98, 0.5 + y, z],
          0.025,
          5,
        )
      }
    }
  }
  b.kind = MAT.plain
  if (far) return
  if (i % 3 === 1)
    for (let k = 0; k < 9; k++) {
      const [x, y, z] = [
        1.2 + hash(k) * 1.1 - 0.5,
        3.6 + hash(k * 3) * 1.4,
        hash(k * 7) - 0.5,
      ]
      b.kind = MAT.gloss
      ball(b, some(TOWELS, k), x, y, z, 0.32, 0.38, 14, 9)
      b.kind = MAT.plain
      bar(b, '#ffffff', [1.1, 1.6, 0], [x, y - 0.38, z], 0.01, 4)
    }
  person(b, i * 13 + 5, { z: -1.1 })
}

/** A carousel of cats, dolphins and ponies: here it rests between two turns. */
function carousel(b: Bag, far: boolean) {
  const n = far ? 12 : 36
  b.kind = MAT.gloss
  lathe(
    b,
    (j) => [CORAL, CREAM, '#d9b27c'][Math.min(j, 2)],
    0,
    0,
    0,
    [
      [6, 0],
      [6, 0.5],
      [5.9, 0.6],
      [0, 0.6],
    ],
    n,
  )
  b.kind = MAT.chrome
  b.tube('#ffe08a', 0, 0.6, 0, 1.1, 0, 5, 0, 1.1, far ? 8 : 18, false)
  b.kind = MAT.fabric
  lathe(
    b,
    (_j, k) => (k % 2 ? '#ee2f5b' : CREAM),
    0,
    4.7,
    0,
    [
      [6.3, 0],
      [6.2, 0.5],
      [3, 2],
      [0.4, 3],
      [0, 3.1],
    ],
    far ? 12 : 24,
  )
  b.kind = MAT.gloss
  ball(b, '#ffd23c', 0, 8, 0, 0.45, 0.45, 14, 9)
  b.glow = 1
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    ball(
      b,
      i % 2 ? '#ffe7a6' : '#ff9ad0',
      Math.cos(a) * 6.3,
      4.8,
      Math.sin(a) * 6.3,
      0.13,
      0.13,
      7,
      4,
    )
  }
  b.glow = 0
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const r = i % 2 ? 4.9 : 3.3
    const y = 1.6 + Math.sin(i * 2.2) * 0.3
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    b.kind = MAT.chrome
    b.tube('#ffe08a', x, 0.6, z, 0.05, x, 5, z, 0.05, far ? 4 : 8, false)
    b.kind = MAT.gloss
    const c = some([CORAL, TURQ, BUTTER, '#ff9ec2', '#ffffff'], i * 3)
    const from = b.pos.length
    // Every beast is a body, a neck, a head, four legs and a tail.
    ball(b, c, 0, 0, 0, 0.72, 0.42, far ? 6 : 16, far ? 4 : 10)
    b.tube(c, 0.45, 0.1, 0, 0.26, 0.85, 0.7, 0, 0.17, far ? 5 : 12)
    ball(b, c, 1, 0.78, 0, 0.32, 0.22, far ? 6 : 14, far ? 4 : 8)
    if (!far) {
      b.box('#ee2f5b', -0.05, 0.4, 0, 0.55, 0.12, 0.62)
      for (const [u, w] of [
        [0.45, 0.2],
        [0.4, -0.2],
        [-0.45, 0.2],
        [-0.5, -0.2],
      ])
        b.tube(c, u, -0.2, w, 0.1, u + 0.16, -0.85, w, 0.07, 9)
      pipe(
        b,
        '#fff4dc',
        [
          [-0.65, 0.1, 0],
          [-0.95, 0.15, 0],
          [-1.1, -0.3, 0],
        ],
        0.09,
        8,
      )
      for (const k of [-1, 1]) b.cone(c, 0.95, 0.95, k * 0.12, 0.08, 0.2, 8)
      if (i % 3 === 0)
        person(b, i * 7, {
          x: 0,
          y: 0.35,
          z: 0,
          turn: Math.PI / 2,
          sits: true,
          who: i % 2 ? 'curls' : 'lad',
        })
    }
    const turn = -a - Math.PI / 2
    const [co, si] = [Math.cos(turn), Math.sin(turn)]
    b.rework(from, (v) =>
      v.set(x + v.x * co + v.z * si, y + v.y, z - v.x * si + v.z * co),
    )
  }
  b.kind = MAT.plain
}

function* park(stage: Stage) {
  const s = 330
  stage.stand(spot(stage, 47, 106, { face: 180, s: 520 }), carousel)
  stage.lamp(spot(stage, 47, 106, { s: 520 }), '#ffd08a', 16, 1.6, 5)
  for (const [i, [x, n]] of [
    [28, 119],
    [60, 110],
    [92, 130],
    [38, 130],
    [84, 121],
  ].entries())
    if (clear(stage, x, n) > 2)
      stage.stand(spot(stage, x, n, { face: 160 + i * 20, s: 480 }), (b, far) =>
        cart(b, far, i),
      )
  yield 'carousel'
  // Trees and flowers wherever there is room between the frames.
  let trees = 0
  for (let i = 0; i < 900 && trees < 95; i++) {
    const [x, n] = [-14 + hash(i * 2.3) * 200, 84 + hash(i * 4.1) * 130]
    const wide = clear(stage, x, n)
    const beside =
      n > 176 || x > 158 || (x > 20 && x < 130 && n > 108 && n < 150)
    if (wide < (beside ? 5 : 9)) continue
    if (Math.hypot(x - 47, n - 106) < 11 || taken(x, n)) continue
    trees++
    const at = spot(stage, x, n, { face: hash(i) * 360 })
    const tall = 5.5 + hash(i * 7) * 4.5
    if (i % 4 === 0)
      stage.stand(at, (b, far) => palm(b, far, tall + 5, i, 1, i % 8 === 0))
    else if (i % 4 === 1)
      stage.stand(at, (b) => {
        shrub(b, 2.4, 1.3, i)
        shrub(b, 1.8, 1, i + 3, ['#a83a5c', '#ff8fb8'])
      })
    else stage.stand(at, (b, far) => broadleaf(b, far, tall, i))
    if (i % 4) stage.land.cast(at.x, at.z, 2.6, 2.6, 0.3)
  }
  yield 'trees'
  // Those who look up, and those who queue again.
  for (let i = 0; i < 70; i++) {
    const [x, n] = [18 + hash(i * 5.3) * 110, 98 + hash(i * 3.9) * 52]
    if (clear(stage, x, n) < 2 || Math.hypot(x - 47, n - 106) < 8) continue
    stage.close(spot(stage, x, n, { face: hash(i) * 360, s }), (b) =>
      person(b, i * 5.9),
    )
  }
  for (const [x0, n0, x1, n1] of [
    [20, 100, 74, 100],
    [74, 100, 104, 124],
    [28, 128, 84, 134],
  ]) {
    const from: P3 = [x0, 8.4, -n0]
    const to: P3 = [x1, 8.4, -n1]
    const [near, far] = stage.plot.at(480)
    stringLights(near, from, to, {
      sag: 1.6,
      n: 34,
      colors: ['#ffd36b', '#ff9ad0', '#8cf0ff'],
      size: 0.2,
    })
    stringLights(far, from, to, {
      sag: 1.6,
      n: 9,
      colors: ['#ffd36b'],
      size: 0.3,
    })
    for (const [x, , z] of [from, to])
      stage.plot.both(480, (b) => {
        b.kind = MAT.wood
        b.tube(WHITE, x, 2.6, z, 0.12, x, 8.6, z, 0.09, 8)
        b.kind = MAT.plain
      })
  }
  yield 'people'
}

// --------------------------------------------------------------------- the town

function* town(stage: Stage) {
  const walls = [
    '#f0dcb4',
    '#bfe3d6',
    '#f6c8b0',
    '#cfdcf0',
    '#f3e2a4',
    '#e4c6dc',
  ]
  const tiles = ['#a24b36', '#7a4a3c', '#4f6a72', '#8a5a86']
  // Bungalows on streets that run north, each with a lawn and a palm.
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 9; i++) {
      const [x, n] = [
        62 + row * 31 + (row % 2) * 2,
        -112 + i * 20 + hash(row * 9 + i) * 2,
      ]
      if (clear(stage, x, n) < 12) continue
      const at = spot(stage, x, n, { face: row % 2 ? 90 : 270, s: 1400 })
      const seed = row * 17 + i
      const kind = seed % 7
      stage.stand(at, (b) =>
        clone(b, `bungalow ${kind}`, 7, (bag, level) =>
          bungalow(bag, level > 1, {
            wall: some(walls, kind),
            roof: some(tiles, kind * 3),
            seed: kind,
          }),
        ),
      )
      const side = row % 2 ? 1 : -1
      const tree = spot(stage, x + side * 8.5, n + 7.5, { face: 0, s: 1400 })
      stage.stand(tree, (b, far) =>
        i % 3
          ? palm(b, far, 11 + hash(seed) * 6, seed)
          : broadleaf(b, far, 6 + hash(seed) * 2, seed, ['#6a4aa8', '#b48cf0']),
      )
    }
  yield 'bungalows'
  // Taller houses where the avenues meet.
  for (const [i, [x, n, w, h, face]] of [
    [72, 84, 18, 18, 180],
    [58, -128, 16, 20, 300],
    [190, 20, 18, 26, 270],
    [196, 80, 18, 20, 270],
    [204, -40, 20, 30, 270],
    [110, -140, 18, 24, 330],
    [26, -146, 17, 17, 320],
  ].entries()) {
    if (clear(stage, x, n) < 10) continue
    const at = spot(stage, x, n, { face, s: 1330 })
    stage.stand({ ...at, y: at.y - 0.5 }, (b, far) =>
      house(b, far, w, h, some(walls, i * 5), i % 2 === 0, i + 40),
    )
  }
  yield 'houses'
  // A mural of the town's favourite resident.
  stage.signs.picture(
    'mural',
    1,
    mural,
    63.3,
    12,
    129.6,
    (-60 * Math.PI) / 180,
    12,
    12,
    { back: false },
  )
  yield 'mural'
}

function mural(c: CanvasRenderingContext2D, w: number, h: number) {
  const rays = ['#ff7a63', '#ffd66b', '#2fc4bd', '#fff4dc']
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    c.fillStyle = rays[i % 4]
    c.beginPath()
    c.moveTo(w / 2, h * 0.62)
    c.arc(w / 2, h * 0.62, w, a, a + Math.PI / 12 + 0.01)
    c.fill()
  }
  tabby(c, w / 2, h * 0.56, h * 0.4, {})
  c.fillStyle = '#20182e'
  c.textAlign = 'center'
  c.font = `900 ${h * 0.12}px "Barlow Condensed", Impact, sans-serif`
  c.fillText('EST. AFTER LUNCH', w / 2, h * 0.97, w * 0.9)
}

export function* shore(stage: Stage) {
  yield* beach(stage)
  yield* park(stage)
  yield* midway(stage)
  yield* town(stage)
  yield* uptown(stage)
}
