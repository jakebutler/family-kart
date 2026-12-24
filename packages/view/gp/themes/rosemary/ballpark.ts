// What stands round the diamond: the board with the line-up, a glove for giants,
// team flags, an airship, and the dirt that the ground crew has just raked.
import { put, sampleAt } from '../../course'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { person } from '../../people'
import { ball, hang, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { chalk, prop } from './draw'
import { baseball } from './models'
import { CREAM, GOLD, INK, NAVY, PARTY, RED, ROYAL, STEEL } from './palette'
import { flag, floodlight } from './park'
import { words } from './room'

const { sin, cos, PI } = Math

const TEAM: [string, string, string][] = [
  ['1', 'EVERLYN', 'SHORTSTOP. VERY SHORT'],
  ['2', 'ELIZA', 'STEALS BASES. KEEPS THEM'],
  ['3', 'EMERSON', 'HITS. MOSTLY BALLS'],
  ['4', 'THERESA', 'CATCHES EVERYTHING'],
  ['5', 'JED', 'BRINGS THE SNACKS'],
  ['6', 'DITTO', 'WILL NOT GIVE IT BACK'],
]

/** The board beyond the outfield wall. Everybody on it bats first. */
function lineup(b: Bag, far: boolean) {
  const [w, h, up] = [25, 12.6, 6.4]
  b.kind = KIND.steel
  for (const x of [-9.5, 0, 9.5]) {
    b.tube(STEEL, x, -4, -0.6, 0.42, x, up + h, -0.6, 0.34, far ? 5 : 12)
    b.tube(STEEL, x, -4, -5, 0.3, x, up + h - 2, -0.7, 0.2, far ? 4 : 8)
  }
  b.kind = KIND.gloss
  b.box('#174a39', 0, up + h / 2, 0, w, h, 0.5)
  b.box(GOLD, 0, up + h + 0.2, 0.05, w + 0.8, 0.5, 0.9)
  b.box(GOLD, 0, up - 0.2, 0.05, w + 0.8, 0.5, 0.9)
  for (const x of [-1, 1])
    b.box(GOLD, (x * (w + 0.3)) / 2, up + h / 2, 0.05, 0.5, h + 0.8, 0.9)
  b.box(NAVY, 0, up + h - 1.3, 0.3, w - 0.8, 1.9, 0.12)
  b.kind = KIND.plain
  words(b, 'HOME TEAM', 0, up + h - 1.9, 0.38, 1.25, GOLD, 0.08)
  TEAM.forEach(([n, name, what], k) => {
    const y = up + h - 3.9 - k * 1.52
    b.kind = KIND.gloss
    b.box(k % 2 ? '#1c5743' : '#205f4a', 0, y + 0.36, 0.28, w - 0.8, 1.36, 0.08)
    b.box(RED, -w / 2 + 1.5, y + 0.36, 0.36, 1.1, 1.1, 0.1)
    b.kind = KIND.plain
    words(b, n, -w / 2 + 1.5, y, 0.44, 0.74, CREAM, 0.06)
    // Names left, what they are known for on the right.
    words(b, name, -w / 2 + 5.6, y, 0.34, 0.8, CREAM, 0.06)
    if (!far) words(b, what, 4.5, y + 0.1, 0.34, 0.52, GOLD, 0.05)
  })
  // Bulbs that chase each other round the frame.
  b.kind = KIND.bulb
  const n = far ? 0 : 74
  for (let k = 0; k < n; k++) {
    const u = (k / n) * 2 * (w + h)
    const [x, y] =
      u < w
        ? [u - w / 2, h]
        : u < w + h
          ? [w / 2, h - (u - w)]
          : u < 2 * w + h
            ? [w / 2 - (u - w - h), 0]
            : [-w / 2, u - 2 * w - h]
    b.phase = (k % 6) / 6
    b.glow = 0.9
    ball(b, PARTY[k % PARTY.length], x, up + y, 0.6, 0.2, undefined, 9, 6)
  }
  b.glow = b.phase = 0
  b.kind = KIND.plain
}

/** An inflatable glove with a ball in it, as high as a house. */
function glove(b: Bag, far: boolean) {
  const [n, m] = far ? [7, 5] : [22, 14]
  const [hide, dark, lace] = ['#b5652f', '#8f4a20', '#f0d2a0']
  b.kind = KIND.gloss
  b.sway = 0.03
  // The heel, and four fingers that lean toward each other.
  ball(b, hide, 0, 2.9, 0, 3.5, 3.1, n, m)
  const tips: [number, number, number, number][] = [
    [-2.7, 7.9, 0.95, -0.5],
    [-0.95, 9.1, 1.02, -0.15],
    [0.9, 9, 1.02, 0.15],
    [2.6, 7.7, 0.95, 0.5],
  ]
  for (const [x, y, r, lean] of tips) {
    pipe(
      b,
      hide,
      [
        [x * 0.8, 3.4, 0],
        [x, 5.4, 0.2],
        [x + lean * 0.4, y - 0.8, 0.55],
        [x + lean * 0.5, y, 0.9],
      ],
      (u) => r * (1 - 0.12 * u),
      far ? 6 : 16,
    )
    ball(b, hide, x + lean * 0.5, y, 0.9, r * 0.9, undefined, n, m)
  }
  // The thumb, and a web between it and the first finger.
  pipe(
    b,
    hide,
    [
      [-2.2, 2.4, 0.4],
      [-4.1, 3.6, 0.7],
      [-4.8, 5.2, 1.1],
      [-4.7, 6.3, 1.4],
    ],
    (u) => 1.15 - 0.2 * u,
    far ? 6 : 16,
  )
  ball(b, hide, -4.7, 6.3, 1.4, 0.92, undefined, n, m)
  ball(b, dark, 0.1, 3.7, 2.1, 2.5, 2.3, n, m)
  if (!far) {
    b.kind = KIND.fabric
    for (let k = 0; k < 5; k++)
      pipe(
        b,
        lace,
        hang(
          [-4.4 + k * 0.1, 4.2 + k * 0.5, 1.5],
          [-3, 5 + k * 0.6, 1],
          0.12,
          5,
        ),
        0.1,
        6,
      )
    for (let k = 0; k < 9; k++) {
      const a = PI * (1.12 + (k / 8) * 0.76)
      b.box(lace, cos(a) * 2.9, 2.9 + sin(a) * 2.5, 2.3, 0.16, 0.62, 0.3, {
        z: a,
      })
    }
  }
  baseball(b, far, 0.2, 4.6, 3.3, 1.75)
  b.sway = 0
  b.kind = KIND.fabric
  for (const [x, z] of [
    [-6, 4],
    [6, 4],
    [5, -5],
    [-5, -5],
  ])
    b.tube('#e8dcc4', x, -0.4, z, 0.05, x * 0.45, 5.6, z * 0.15, 0.05, 4)
  b.kind = KIND.plain
}

/** An airship over the ground, in no hurry at all. Its nose points to -x. */
function airship(b: Bag, far: boolean) {
  const [n, m] = far ? [12, 8] : [40, 26]
  b.kind = KIND.gloss
  const tones = [ROYAL, CREAM]
  const at = (i: number, j: number) => {
    const u = i / m
    const x = -cos(u * PI) * 17
    // Fuller at the nose than at the tail.
    const r = 5.4 * sin(u * PI) ** 0.62 * (1 - 0.16 * u)
    const a = (j / n) * PI * 2
    return [x, cos(a) * r, sin(a) * r] as const
  }
  for (let j = 0; j < n; j++) {
    const c = ink(tones[Math.floor((j / n) * 12) % 2])
    let old: number[] | null = null
    for (let i = 0; i <= m; i++) {
      const now = [j, j + 1].map((k) => {
        const [x, y, z] = at(i, k)
        return b.vert(x, y, z, c)
      })
      if (old) b.quad(old[1], old[0], now[1], now[0])
      old = now
    }
  }
  // Fins, a cabin with a light on, two small engines.
  for (const a of [0, PI / 2, PI, -PI / 2]) {
    const [y, z] = [cos(a), sin(a)]
    const v = [
      [10.5, 2.6],
      [15, 1.2],
      [16.6, 6.2],
      [13.4, 6.4],
    ].map(([x, r]) => b.vert(x, y * r, z * r, ink(RED)))
    b.sheet(v[0], v[1], v[2])
    b.sheet(v[0], v[2], v[3])
  }
  b.box(NAVY, -2, -6.1, 0, 7, 1.7, 2.6)
  b.kind = KIND.bulb
  b.glow = 0.9
  for (let k = 0; k < 5; k++)
    for (const z of [-1.34, 1.34])
      b.box('#ffe9b0', -4.8 + k * 1.4, -5.9, z, 0.9, 0.7, 0.06)
  b.glow = 0
  b.kind = KIND.steel
  for (const z of [-2.6, 2.6]) {
    b.tube(STEEL, 1, -6, 0, 0.12, 1, -5.4, z, 0.12, 6)
    b.box(GOLD, 1, -5.4, z, 2, 0.8, 0.8)
  }
  b.kind = KIND.plain
  // Words on both flanks.
  for (const side of [1, -1]) {
    const from = b.pos.length
    words(b, 'HO HO HOMERUN', 0, -0.8, 5.5, 1.9, GOLD, 0.1)
    if (side < 0) b.rework(from, (v) => v.set(-v.x, v.y, -v.z))
  }
}

/** Dirt with the marks of the rake, spare balls, and lime for the boxes. */
function dirt(stage: Stage) {
  const { track } = stage
  // The rake went across in bows, a little askew, twice a day.
  for (let s = 503; s < 566; s += 2.7) {
    const k = Math.round(s)
    chalk(stage, s, 0, (b) => {
      b.kind = KIND.sand
      const c = ink(k % 2 ? '#cf8154' : '#b86b42')
      const p = sampleAt(track, s)
      const [l, r] = [-4.4 + hash(k) * 1.2, p.rightW - 1.4]
      let old: number[] | null = null
      for (let i = 0; i <= 22; i++) {
        const u = i / 22
        const x = l + (r - l) * u
        const y = 1.3 * sin(u * PI) + 0.16 * sin(u * 17 + k)
        const w = 0.11 + 0.05 * sin(u * 9 + k)
        const now = [-w, w].map((e) => b.vert(x, y + e, -0.2, c))
        if (old) {
          b.sheet(old[0], old[1], now[1])
          b.sheet(old[0], now[1], now[0])
        }
        old = now
      }
    })
  }
  // Balls that nobody has picked up, all at the edges.
  const at = { x: 0, y: 0, z: 0 }
  for (let k = 0; k < 26; k++) {
    const s = 502 + hash(k * 2.7) * 84
    const p = sampleAt(track, s)
    const lat =
      k % 3 ? -p.leftW + hash(k * 5.1) * 2.4 : p.rightW - hash(k * 5.1) * 1.2
    put(p, lat, 0.3, at)
    prop(stage, s, at.x, at.y, at.z, k, (b, far) =>
      baseball(b, far, 0, 0, 0, 0.32),
    )
  }
}

export function* ballpark(stage: Stage): Generator<string, void> {
  dirt(stage)
  yield 'dirt'
  const yawOf = (s: number) => stage.onRoad(s).yaw - PI / 2
  const board = stage.onRoad(556, -29)
  prop(stage, 556, board.x, board.y, board.z, yawOf(548) + 0.34, lineup)
  const mitt = stage.onRoad(584, -27)
  prop(stage, 584, mitt.x, mitt.y + 0.6, mitt.z, yawOf(584) + 0.7, glove, 1.6)
  yield 'board and glove'
  for (const [s, lat] of [
    [512, -33],
    [592, -34],
    [520, 47],
  ]) {
    const p = stage.site(s, lat)
    prop(stage, s, p.x, p.y, p.z, yawOf(s) + (lat > 0 ? PI : 0), floodlight)
  }
  // Flags along the wall, one for every team that has lost here.
  for (let k = 0; k < 7; k++) {
    const s = 505 + k * 12.4
    const p = stage.onRoad(s, -18.4)
    prop(stage, s, p.x, p.y, p.z, yawOf(s), (b, far) => {
      b.kind = KIND.steel
      b.tube(CREAM, 0, -1, 0, 0.13, 0, 9.4, 0, 0.09, far ? 4 : 10)
      ball(b, GOLD, 0, 9.5, 0, 0.24, undefined, far ? 6 : 12, far ? 4 : 8)
      flag(b, [RED, GOLD, ROYAL, '#31b58f', '#8d5be0'][k % 5], 0.1, 9.1, 4, 2.2)
      b.kind = KIND.plain
    })
  }
  yield 'lights and flags'
  // Bats, a bucket and somebody who is next, on the other side.
  for (const [s, lat, seed] of [
    [518, 15.6, 3],
    [541, 16.2, 9],
    [566, 16.4, 15],
  ]) {
    const p = stage.site(s, lat)
    prop(stage, s, p.x, p.y, p.z, stage.onRoad(s).yaw + PI / 2, (b, far) => {
      b.kind = KIND.planks
      b.box('#8a5a34', 0, 0.9, 0, 4.6, 0.18, 0.5)
      b.box('#8a5a34', 0, 0.14, 0, 4.6, 0.18, 0.9)
      for (const x of [-2.2, 2.2]) b.box('#7a4a28', x, 0.6, 0, 0.18, 1.3, 0.6)
      b.kind = KIND.gloss
      for (let k = 0; k < 7; k++)
        lathe(
          b,
          ['#d9a441', '#c98a4a', '#e2c39a', INK, RED][(k + seed) % 5],
          -1.8 + k * 0.6,
          0.2,
          0.12,
          [
            [0.07, 0],
            [0.09, 0.1],
            [0.06, 0.2],
            [0.07, 0.8],
            [0.16, 1.5],
            [0.16, 1.9],
            [0, 2],
          ],
          far ? 5 : 12,
        )
      b.kind = KIND.gloss
      lathe(
        b,
        '#ff7a2e',
        3.4,
        0,
        0.2,
        [
          [0.5, 0],
          [0.55, 1.1],
          [0.6, 1.1],
          [0.6, 1.3],
          [0, 1.34],
        ],
        far ? 8 : 20,
      )
      b.kind = KIND.plain
      person(b, seed, {
        x: -3.6,
        y: 0,
        size: 1.25,
        shirt: GOLD,
        who: seed % 2 ? 'runner' : 'tail',
      })
    })
  }
  yield 'bats'
  const sky = stage.onRoad(604)
  const [x, z] = [
    sky.x + sin(sky.yaw) * 96 + cos(sky.yaw) * 34,
    sky.z - cos(sky.yaw) * 96 + sin(sky.yaw) * 34,
  ]
  prop(stage, 604, x, sky.y + 47, z, sky.yaw + 0.35, airship)
}
