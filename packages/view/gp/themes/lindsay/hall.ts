// The packing house: one long shed that winds up the hill. Belts run through
// it, a tower of chutes stands in the middle of its bend, and at its end waits
// the machine that packs karts into oranges.
import { sampleAt } from '../../course'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { crate, slice } from './models'
import { folk } from './folk'
import { fruit, heap } from './fruit'
import {
  CREAM,
  GREEN,
  INK,
  MINT,
  ORANGE,
  PACKER,
  PEEL,
  pickOf,
  RED,
  RUST,
  SHED,
  WHITE,
  YOLK,
} from './place'
import { across, type Cut, roadSite, sweep } from './sweep'

const { s0, s1, half, eave, ridge } = SHED
/** Where the inner wall is open to the tower of chutes. */
export const WELL = { s0: 214, s1: 316 }
const inWell = (s: number) => s >= WELL.s0 && s < WELL.s1

/** The middle of the bend, on the floor of the hall's lower end. */
export function wellAt(stage: Stage) {
  const p = sampleAt(stage.track, 268)
  const r = 32
  // It bends to the left, so the middle lies there.
  return { x: p.x + p.nx * r, z: p.z + p.nz * r, y: 17.5, p }
}

/** Boards, windows and roof, outside and in. */
function* shell(stage: Stage) {
  const board = (s: number, k = 0) =>
    pickOf(['#c9512f', '#c24c2b', '#cf5a35'], Math.floor(s / 2) + k * 7)
  // Outside: red boards, white trim, a tin roof.
  const wall = (side: number, a: number, z: number) =>
    sweep(
      stage,
      a,
      z,
      () => {
        const x = side * (half + 0.3)
        const low: Cut = [
          [x, -7],
          [x, 3.2],
          [x, 7.6],
          [x, eave],
        ]
        return side < 0 ? low : [...low].reverse()
      },
      (s, k) => {
        const mid = k === 1
        if (mid) return null
        return k === (side < 0 ? 0 : 2) ? board(s) : '#d9643f'
      },
      { step: 4, long: 8, kind: KIND.planks },
    )
  wall(1, s0, s1)
  wall(-1, s0, WELL.s0)
  wall(-1, WELL.s1, s1)
  yield 'boards'
  const tin = ['#e9e2d2', '#ded6c4', '#f1ebdd', '#d3c9b4']
  sweep(
    stage,
    s0 - 1.2,
    s1 + 0.6,
    () => [
      [-half - 1.6, eave - 0.5],
      [-3.2, ridge - 1],
      [-3.2, ridge + 0.7],
      [0, ridge + 1.7],
      [3.2, ridge + 0.7],
      [3.2, ridge - 1],
      [half + 1.6, eave - 0.5],
    ],
    (s, k) =>
      k === 1 || k === 4
        ? '#bfe3ea'
        : k === 2 || k === 3
          ? RUST
          : tin[Math.floor(s / 4) % 4],
    { step: 4, long: 8, kind: KIND.metal },
  )
  // Inside: a green foot, cream boards, long windows and a warm ceiling.
  const lining = (side: number, a: number, z: number) =>
    sweep(
      stage,
      a,
      z,
      () => {
        const x = side * half
        const up: Cut = [
          [x, 0],
          [x, 1.3],
          [x, 3.2],
          [x, 7.6],
          [x, eave],
        ]
        return side > 0 ? up : [...up].reverse()
      },
      (_, k) => {
        const n = side > 0 ? k : 3 - k
        return n === 0 ? GREEN : n === 2 ? null : '#f4e4c0'
      },
      { step: 4, long: 8, kind: KIND.room, glow: 0.3 },
    )
  lining(1, s0, s1)
  lining(-1, s0, WELL.s0)
  lining(-1, WELL.s1, s1)
  sweep(
    stage,
    s0,
    s1,
    () => [
      [half + 1.4, eave - 0.4],
      [3.2, ridge - 1.2],
      [-3.2, ridge - 1.2],
      [-half - 1.4, eave - 0.4],
    ],
    (s, k) =>
      k === 1 ? null : pickOf(['#c08a54', '#b57f4a', '#ca955f'], s + k),
    { step: 4, long: 8, kind: KIND.room, glow: 0.2 },
  )
  // Daylight from the lantern in the ridge.
  sweep(
    stage,
    s0,
    s1,
    () => [
      [3.2, ridge + 0.4],
      [-3.2, ridge + 0.4],
    ],
    () => '#fff0c8',
    { step: 4, long: 8, kind: KIND.room, glow: 0.85 },
  )
  yield 'roof'
  // Windows: panes of old glass in white bars.
  for (const side of [-1, 1])
    for (let s = s0 + 2; s < s1 - 2; s += 4) {
      if (side < 0 && inWell(s)) continue
      across(
        stage,
        s,
        (b, far) => {
          b.kind = KIND.glass
          b.phase = hash(s * 1.7 + side)
          b.glow = far ? 0 : 0.12
          b.box('#ffe2a4', 0, 5.4, 0, 0.12, 4.2, 3.9)
          b.phase = b.glow = 0
          b.kind = KIND.plain
          if (far) return
          for (const z of [-2, -0.7, 0.7])
            b.box(WHITE, 0, 5.4, z, 0.4, 4.4, z < -1 ? 0.32 : 0.1)
          for (const y of [3.25, 4.7, 6.1, 7.55])
            b.box(WHITE, 0, y, 0, y > 4 && y < 7 ? 0.24 : 0.7, 0.12, 4)
        },
        side * (half + 0.15),
      )
    }
  yield 'windows'
}

/** Posts, trusses and lamps, one for every eight metres. */
function bay(b: Bag, far: boolean, n: number, open: boolean) {
  b.kind = KIND.wood
  for (const s of [-1, 1]) {
    b.box('#c98d52', s * (half - 0.35), eave / 2, 0, 0.5, eave, 0.5)
    if (far) continue
    b.box('#b97c44', s * (half - 1.5), eave - 1.2, 0, 0.26, 3.2, 0.26, {
      z: s * 0.82,
    })
  }
  b.box('#b97c44', 0, eave, 0, half * 2, 0.5, 0.36)
  if (open) b.box(GREEN, -half, 0.6, 0, 0.3, 1.2, 0.3)
  if (far) return
  for (const s of [-1, 1]) {
    b.box(
      '#a8703f',
      s * (half / 2 + 1),
      eave + 1.5,
      0,
      half - 1.6,
      0.32,
      0.26,
      {
        z: -s * Math.atan2(ridge - 1.4 - eave, half - 3.2),
      },
    )
    for (const [x, h] of [
      [4.4, 2.6],
      [8.6, 1.5],
    ])
      b.box('#a8703f', s * x, eave + h / 2, 0, 0.2, h, 0.2)
  }
  b.kind = KIND.plain
  const x = n % 2 ? -7.4 : 7.4
  b.tube(INK, x, eave, 0, 0.03, x, 7.6, 0, 0.03, 3)
  b.kind = KIND.gloss
  lathe(
    b,
    GREEN,
    x,
    6.9,
    0,
    [
      [1.05, 0],
      [0.4, 0.55],
      [0.14, 0.8],
      [0, 0.85],
    ],
    12,
  )
  b.kind = KIND.plain
  b.glow = 1
  ball(b, '#ffd98a', x, 6.9, 0, 0.42, 0.34, 9, 5)
  b.glow = 0
}

/** The doorway that a whole race drives through. */
function front(b: Bag, far: boolean) {
  const [w, top] = [half + 1.2, 17]
  b.kind = KIND.planks
  // A false front in the shape of an old fruit crate label.
  plate(
    b,
    '#c9512f',
    [
      [-w, 8],
      [w, 8],
      [w, 11.4],
      [w - 2, 13.4],
      [8, 13.8],
      [6.6, top],
      [-6.6, top],
      [-8, 13.8],
      [-w + 2, 13.4],
      [-w, 11.4],
    ],
    -0.3,
    0.3,
    CREAM,
  )
  for (const s of [-1, 1]) b.box('#c24c2b', s * (w - 1), 2.5, 0, 2, 11.2, 0.6)
  b.kind = KIND.plain
  b.box(CREAM, 0, 8, 0.35, w * 2 + 0.6, 0.5, 0.5)
  if (far) return
  for (const s of [-1, 1]) {
    b.box(CREAM, s * (w - 2), 4, 0.35, 0.5, 8, 0.5)
    b.box(CREAM, s * w, 4, 0.35, 0.5, 13, 0.5)
    // Barn doors, rolled aside, with a slice of orange on each.
    b.kind = KIND.planks
    b.box(GREEN, s * (w + 3.4), 3.4, -0.4, 6, 7.6, 0.3)
    b.kind = KIND.plain
    slice(b, far, s * (w + 3.4), 3.6, -0.2, 2.4)
  }
  // Bulbs all along its edge.
  b.glow = 1
  for (let i = 0; i <= 26; i++) {
    const x = -w + 1 + (i / 26) * (w - 1) * 2
    ball(b, i % 2 ? YOLK : '#ff7a2a', x, 8.35, 0.72, 0.19, undefined, 6, 4)
  }
  b.glow = 0
}

/** Rails and rollers that the belts lie between, and the guard. */
function belts(stage: Stage) {
  const [a, z] = [196, 332]
  const rail = (x: number, w: number, h: number, tone: (s: number) => string) =>
    sweep(
      stage,
      a,
      z,
      () => [
        [x - w / 2, 0],
        [x - w / 2, h],
        [x + w / 2, h],
        [x + w / 2, 0],
      ],
      (s) => tone(s),
      { step: 2, long: 8, kind: KIND.plain },
    )
  const warn = (s: number) => (Math.floor(s / 2) % 2 ? YOLK : INK)
  for (const x of [-11, 11]) rail(x, 0.34, 0.5, warn)
  // The guard carries a gutter full of oranges along with the race.
  sweep(
    stage,
    226,
    304,
    () => [
      [2.9, 0],
      [2.9, 1.15],
      [3.05, 1.15],
      [3.15, 0.85],
      [3.65, 0.85],
      [3.75, 1.15],
      [3.9, 1.15],
      [3.9, 0],
    ],
    (s, k) =>
      k === 0 || k === 6
        ? Math.floor(s / 4) % 2
          ? ORANGE
          : WHITE
        : k === 3
          ? '#7d5233'
          : MINT,
    { step: 2, long: 8 },
  )
  for (let s = 226; s < 303.4; s += 0.62) {
    const at = roadSite(stage, s, 3.4, 1.1)
    stage.close(at, (b) => fruit(b, 0, 0, 0, 0.29, s))
  }
}

/** What the workers have to do, along both walls. */
function* work(stage: Stage) {
  const wall = half - 1.35
  for (let s = s0 + 5, n = 0; s < s1 - 26; s += 5.4, n++)
    for (const side of [-1, 1]) {
      if (side < 0 && inWell(s)) continue
      const seed = s * 1.3 + side
      const what = hash(seed)
      across(
        stage,
        s,
        (b, far) => {
          const from = b.pos.length
          if (what < 0.3) {
            // A sorter at her table, waving.
            folk(b, far, {
              seed,
              pose: hash(seed * 3) < 0.6 ? 'cheer' : 'hold',
              hat: hash(seed * 5) < 0.5 ? WHITE : ORANGE,
              apron: WHITE,
              hop: 0.35,
            })
            b.kind = KIND.wood
            b.box('#c98d52', 0, 0.86, 0.9, 2.6, 0.1, 0.9)
            for (const x of [-1.1, 1.1])
              b.box('#a8703f', x, 0.4, 0.9, 0.12, 0.8, 0.7)
            b.kind = KIND.plain
            if (!far) heap(b, 0.2, 0.9, 1, 0.3, 0.3, 0.15, seed, 0.9)
          } else if (what < 0.75) {
            const tall = 1 + Math.floor(hash(seed * 7) * 4)
            for (let y = 0; y < tall; y++) {
              const k = b.pos.length
              crate(b, far, 1.7, y === tall - 1, seed + y)
              b.rework(k, (v) =>
                v.set(v.x + (hash(seed + y) - 0.5) * 0.3, v.y + y * 1.5, v.z),
              )
            }
          } else {
            // A polishing drum, humming.
            b.kind = KIND.gloss
            b.box(MINT, 0, 0.9, 0, 3.2, 1.8, 1.8)
            b.box(CREAM, 0, 1.86, 0, 3.4, 0.16, 2)
            b.kind = KIND.chrome
            b.tube('#e8eef0', -1.5, 2.6, 0, 0.8, 1.5, 2.6, 0, 0.8, 14)
            for (const x of [-1.2, 0, 1.2])
              hoop(b, RED, x, 2.6, 0, 0.86, 0.1, 0.16, 14)
            b.kind = KIND.plain
            b.glow = 0.9
            ball(b, '#4ee07a', 1.2, 1.3, 0.95, 0.14, undefined, 7, 4)
            b.glow = 0
            b.tube('#9fb3ba', 0, 3.4, 0, 0.2, 0, eave, 0, 0.2, 8)
          }
          b.rework(from, (v) => v.set(-side * v.z, v.y, side * v.x))
        },
        side * wall,
      )
    }
  yield 'work'
}

/** Signs hang from the beams, one before each decision. */
function signs(stage: Stage) {
  const hang = (
    s: number,
    lat: number,
    up: number,
    text: string,
    w: number,
    h: number,
    back: string,
    ink = WHITE,
  ) => {
    stage.letter(roadSite(stage, s, lat), text, up, 0.14, w, h, {
      back,
      edge: CREAM,
      ink,
      lit: true,
    })
    across(stage, s, (b) => {
      b.box('#7d5233', lat, up, 0, w + 0.4, h + 0.4, 0.2)
      for (const e of [-1, 1])
        b.tube(
          INK,
          lat + (e * w) / 2.4,
          up + h / 2,
          0,
          0.05,
          lat + (e * w) / 2.4,
          eave,
          0,
          0.05,
          3,
        )
    })
  }
  hang(190, -7.4, 6.6, 'NAP BELT', 5.4, 1.5, '#2f6a8f')
  hang(190, 7.4, 6.6, 'EXPRESS BELT', 6.2, 1.5, RUST)
  hang(218, 7.4, 6.7, 'MIND THE STAMP', 6, 1.4, YOLK, INK)
  hang(254, -2, 6.8, 'SORTING: GOOD / SILLY', 8, 1.5, GREEN)
  hang(300, 0, 6.8, 'ONE KART PER ORANGE', 9, 1.6, PEEL)
}

/** The frames that the stamps fall from. */
function stamps(stage: Stage) {
  for (const s of [236, 262, 288])
    across(stage, s, (b, far) => {
      b.kind = KIND.gloss
      for (const z of [-2.2, 2.2]) {
        b.box(RUST, 11.4, 4, z, 0.6, 8, 0.6)
        b.box(RUST, 3.4, 4, z, 0.5, 8, 0.5)
        b.box(RUST, 7.4, 8, z, 8.6, 0.7, 0.6)
      }
      b.box(YOLK, 7.4, 8.5, 0, 3.6, 1.6, 4.6)
      b.kind = KIND.plain
      if (far) return
      for (let i = 0; i < 8; i++)
        b.box(i % 2 ? INK : YOLK, 4 + i, 8, 2.56, 1, 0.5, 0.1)
      // What it leaves on the belt.
      b.kind = KIND.rubber
      for (const z of [-5.4, 0, 5.4])
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2
          b.box(
            '#e5382f',
            7.4 + Math.cos(a) * 1.35,
            0.07,
            z + Math.sin(a) * 1.35,
            0.46,
            0.02,
            0.2,
            { y: -a + Math.PI / 2 },
          )
        }
    })
}

/** A tower that oranges run down, round and round, inside the bend. */
function well(stage: Stage) {
  const at = wellAt(stage)
  const site = { ...roadSite(stage, 268), x: at.x, y: at.y, z: at.z, yaw: 0 }
  stage.stand(site, (b, far) => {
    b.kind = KIND.gloss
    b.tube(MINT, 0, -2, 0, 1.7, 0, 33, 0, 1.4, far ? 8 : 18)
    b.kind = KIND.plain
    for (let y = 2; y < 32; y += 5) {
      b.kind = KIND.gloss
      b.tube(y % 2 ? ORANGE : CREAM, 0, y, 0, 1.85, 0, y + 1.2, 0, 1.82, 16)
    }
    // Three and a half turns of slide.
    const turns = 3.6
    const n = far ? 44 : 130
    const point = (u: number, r: number, up: number) => {
      const a = u * turns * Math.PI * 2
      return [Math.cos(a) * r, 29 * (1 - u) + up, Math.sin(a) * r] as const
    }
    b.kind = KIND.gloss
    const cut = [
      [4.1, 0.9],
      [4.2, 0.1],
      [7.2, 0.3],
      [7.5, 1.4],
    ] as const
    const color = [RED, YOLK, RED]
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const tone = ink(color[k]).clone()
        const v = [
          point(i / n, cut[k][0], cut[k][1]),
          point(i / n, cut[k + 1][0], cut[k + 1][1]),
          point((i + 1) / n, cut[k][0], cut[k][1]),
          point((i + 1) / n, cut[k + 1][0], cut[k + 1][1]),
        ]
        const q = v.map((p) => b.vert(p[0], p[1], p[2], tone))
        b.quad(q[1], q[0], q[3], q[2])
        const w = v.map((p) => b.vert(p[0], p[1] - 0.06, p[2], tone, 0.7))
        b.quad(w[0], w[1], w[2], w[3])
      }
    if (!far)
      for (let i = 0; i < 30; i++) {
        const [x, y, z] = point(i / 30, 5.6, -0.1)
        b.kind = KIND.chrome
        b.tube('#cfdadf', 0, y - 1.4, 0, 0.12, x, y, z, 0.1, 5)
      }
    // A funnel on top, heaped with fruit, and a pit below.
    b.kind = KIND.gloss
    lathe(
      b,
      (_, k) => (k % 2 ? ORANGE : CREAM),
      0,
      30,
      0,
      [
        [1.6, 0],
        [5.4, 4.4],
        [5.7, 4.6],
        [5.2, 4.7],
        [1.4, 0.6],
      ],
      far ? 10 : 20,
    )
    b.kind = KIND.plain
    heap(b, 0, 0, 4.8, 4.8, 2, 0.5, 3, 33.8)
    heap(b, 0, 0, 14, 14, 3.4, far ? 1.1 : 0.72, 7, -0.6)
  })
  stage.lamp(site, '#ffcf8a', 26, 1.4, 14)
  stage.lamp(site, '#ffcf8a', 26, 1.4, 26)
  // Its glass roof, held by the hall on three sides.
  stage.stand(site, (b, far) => {
    b.kind = KIND.glass
    lathe(
      b,
      (_, k) => (k % 2 ? '#cfeef2' : '#bfe3ea'),
      0,
      38,
      0,
      [
        [19.5, 0],
        [10, 6],
        [0, 8.4],
      ],
      far ? 12 : 24,
    )
    b.kind = KIND.plain
  })
}

/** The machine at the end. Its moving parts are with the cast. */
function packer(stage: Stage) {
  const s = PACKER
  across(stage, s, (b, far) => {
    b.kind = KIND.gloss
    // Two towers and a boiler lying across them.
    for (const e of [-1, 1]) {
      b.box(MINT, e * 9.2, 3.4, 0, 6, 7.4, 9)
      b.box(CREAM, e * 9.2, 7.2, 0, 6.4, 0.5, 9.4)
      b.box(GREEN, e * 9.2, 0.4, 0, 6.3, 1, 9.3)
    }
    b.kind = KIND.gloss
    b.tube(ORANGE, -10.4, 9.6, 0, 2.6, 10.4, 9.6, 0, 2.6, far ? 10 : 26)
    b.kind = KIND.chrome
    for (const x of [-10.2, -5.2, 0, 5.2, 10.2])
      hoop(b, '#f2f6f7', x, 9.6, 0, 2.7, 0.2, 0.5, far ? 10 : 26)
    if (far) return
    b.kind = KIND.gloss
    for (const e of [-1, 1]) {
      ball(b, ORANGE, e * 10.4, 9.6, 0, 2.6, undefined, 20, 10)
      // Hoppers on top, full of peel.
      lathe(
        b,
        YOLK,
        e * 6.4,
        11.8,
        0,
        [
          [0.8, 0],
          [2.3, 2.2],
          [2.4, 2.3],
          [2.1, 2.3],
        ],
        14,
      )
      b.kind = KIND.plain
      heap(b, e * 6.4, 0, 1.8, 1.8, 0.8, 0.36, e + 4, 13.8)
      b.kind = KIND.gloss
      // Gauges, pipes and rivets.
      for (const [x, y, r] of [
        [e * 7.4, 5.6, 0.7],
        [e * 9.4, 5.2, 0.5],
        [e * 10.9, 5.8, 0.6],
      ]) {
        b.tube(INK, x, y, 4.5, r, x, y, 4.75, r, 16)
        b.glow = 0.5
        b.tube(WHITE, x, y, 4.7, r * 0.82, x, y, 4.8, r * 0.82, 16)
        b.glow = 0
        b.box(RED, x + r * 0.2, y + r * 0.2, 4.84, r * 0.9, 0.09, 0.05, {
          z: 0.8,
        })
      }
      b.kind = KIND.chrome
      pipe(
        b,
        '#dfe7ea',
        [
          [e * 11.6, 7.4, 3],
          [e * 12.8, 8.4, 3],
          [e * 12.8, 12, 3],
          [e * 11, 13, 3],
          [e * 10, 11.6, 1],
        ],
        0.34,
        10,
      )
      b.kind = KIND.plain
      for (let i = 0; i < 9; i++)
        for (const y of [0.95, 6.9]) {
          b.kind = KIND.chrome
          ball(b, '#e8eef0', e * (6.6 + i * 0.66), y, 4.55, 0.1, 0.1, 6, 3)
        }
      // Stripes round the mouth.
      b.kind = KIND.plain
      for (let i = 0; i < 8; i++)
        b.box(
          i % 2 ? INK : YOLK,
          e * 6.1,
          0.45 + i * 0.88,
          4.56,
          0.6,
          0.88,
          0.14,
        )
    }
    b.glow = 1
    for (let i = 0; i < 24; i++) {
      const x = -8.6 + i * 0.748
      ball(
        b,
        i % 2 ? '#ffd24a' : '#ff5a2a',
        x,
        7.75,
        4.72,
        0.17,
        undefined,
        6,
        4,
      )
    }
    b.glow = 0
  })
  const face = roadSite(stage, s)
  stage.letter(face, 'THE PACKER', 9.9, 2.78, 11.6, 2.5, {
    back: '#c8321f',
    edge: '#ffe9a8',
    ink: '#fff8e8',
    lit: true,
  })
  stage.lamp(roadSite(stage, s - 8), '#ffb03c', 15, 2, 6)
  // Out through the end wall: a round door with a slice of sky in it.
  across(stage, s1, (b, far) => {
    const n = far ? 14 : 30
    const r = 6.4
    const y0 = 4.2
    const outer = (a: number) => {
      const [c, q] = [Math.cos(a), Math.sin(a)]
      const k = Math.min(
        (half + 1.2) / Math.max(1e-3, Math.abs(c)),
        (q > 0 ? 9.5 : 11) / Math.max(1e-3, Math.abs(q)),
      )
      return [c * k, y0 + q * k] as const
    }
    for (const [z, flip, tone] of [
      [0.2, 1, '#f4e4c0'],
      [-0.2, -1, '#c9512f'],
    ] as const) {
      b.kind = flip > 0 ? KIND.room : KIND.planks
      b.glow = flip > 0 ? 0.3 : 0
      const c = ink(tone)
      for (let i = 0; i < n; i++) {
        const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
        const v = [
          [Math.cos(a0) * r, y0 + Math.sin(a0) * r],
          outer(a0),
          [Math.cos(a1) * r, y0 + Math.sin(a1) * r],
          outer(a1),
        ].map(([x, y]) => b.vert(x, Math.max(y, -7), z, c))
        if (flip > 0) b.quad(v[0], v[1], v[2], v[3])
        else b.quad(v[1], v[0], v[3], v[2])
      }
    }
    b.glow = 0
    b.kind = KIND.peel
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
      b.tube(
        i % 2 ? ORANGE : PEEL,
        Math.cos(a0) * r,
        y0 + Math.sin(a0) * r,
        0,
        0.45,
        Math.cos(a1) * r,
        y0 + Math.sin(a1) * r,
        0,
        0.45,
        8,
        false,
      )
    }
    b.kind = KIND.plain
  })
}

export function* packingHouse(stage: Stage) {
  yield* shell(stage)
  for (let s = s0 + 4, n = 0; s < s1 - 14; s += 8, n++) {
    across(stage, s, (b, far) => bay(b, far, n, inWell(s)))
    stage.lamp(roadSite(stage, s, n % 2 ? -7.4 : 7.4), '#ffcf8a', 12, 1.3, 6.5)
  }
  yield 'bays'
  // A low wall and a white rail where the hall looks into the well.
  sweep(
    stage,
    WELL.s0,
    WELL.s1,
    () => [
      [-half - 0.15, -6],
      [-half - 0.15, 1.2],
      [-half + 0.15, 1.2],
      [-half + 0.15, 0],
    ],
    (_, k) => (k === 1 ? WHITE : GREEN),
    { step: 4, long: 8, kind: KIND.planks },
  )
  across(stage, s0, front)
  stage.letter(roadSite(stage, s0), "BILL'S PACKING HOUSE", 11, 0.75, 21, 3, {
    back: '#2f7f5e',
    edge: '#ffd98a',
    ink: '#fffaf0',
    lit: true,
  })
  stage.letter(
    roadSite(stage, s0),
    'EST. 1911 - ORANGE YOU GLAD YOU CAME?',
    14.8,
    0.5,
    11.6,
    1.3,
    { back: '#fff3dc', edge: '#c8321f', ink: '#c8321f', slim: true, lit: true },
  )
  belts(stage)
  yield 'belts'
  yield* work(stage)
  stamps(stage)
  signs(stage)
  well(stage)
  yield 'well'
  packer(stage)
}
