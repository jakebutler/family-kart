// Inside the Packer. Teeth on all sides, a tongue on rollers, and behind the
// ribs all that makes it work: pumps, cogs, pipes, gauges, and people who peep
// out of hatches to see who comes down.
import type * as T from 'three'
import { part } from '../../cast'
import { type Bag, hash, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { TAU } from './actors'
import { folk } from './folk'
import {
  CREAM,
  INK,
  ORANGE,
  PACKER,
  pickOf,
  RED,
  RUN,
  WHITE,
  YOLK,
} from './place'
import { across, type Cut, roadSite, sweep } from './sweep'

const S = PACKER
/** Metres from the lips to the way out. */
const DEEP = RUN.s0 - S
/** Half as wide as the room is. */
export const WIDE = 10.6
/** Its walls and its roof, from the floor on the right to the middle. */
const ROOM = [
  [WIDE, 0],
  [WIDE, 2.4],
  [WIDE, 5.2],
  [WIDE - 0.9, 7.3],
  [WIDE - 3.4, 8.8],
  [3.6, 9.5],
  [0, 9.7],
] as const
/** Where the ribs stand. Between them is room for a machine. */
const RIBS = [0.9, 3.7, 6.5, 9.3] as const

const COPPER = '#d98a56'
const PLUSH = ['#ff97ab', '#ff8aa1', '#ffa6b6'] as const

/** The arch at a station, `inward` metres before the wall. */
const arch = (n: number, inward: number, z = 0) => {
  const half = ROOM.map(([x, y]) => [x, y] as const)
  const all = [
    ...half,
    ...half
      .slice(0, -1)
      .reverse()
      .map(([x, y]) => [-x, y] as const),
  ]
  const long: number[] = [0]
  for (let i = 1; i < all.length; i++)
    long.push(
      long[i - 1] +
        Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]),
    )
  const end = long[long.length - 1]
  return Array.from({ length: n + 1 }, (_, k) => {
    const d = (k / n) * end
    let i = 1
    while (i < long.length - 1 && long[i] < d) i++
    const u = (d - long[i - 1]) / (long[i] - long[i - 1])
    const x = all[i - 1][0] + (all[i][0] - all[i - 1][0]) * u
    const y = all[i - 1][1] + (all[i][1] - all[i - 1][1]) * u
    const r = Math.hypot(x, y - 3.4)
    return [x - (x / r) * inward, y - ((y - 3.4) / r) * inward, z] as const
  })
}

/** A gauge on the wall. Its needle belongs to those things that move. */
function dial(
  b: Bag,
  x: number,
  y: number,
  z: number,
  r: number,
  far: boolean,
) {
  const e = Math.sign(x)
  const n = far ? 10 : 24
  b.kind = KIND.chrome
  b.tube('#e9d28a', x, y, z, r * 1.16, x - e * 0.2, y, z, r * 1.1, n)
  b.glow = 0.45
  b.kind = KIND.plain
  b.tube(
    '#fffbee',
    x - e * 0.1,
    y,
    z,
    r * 0.95,
    x - e * 0.22,
    y,
    z,
    r * 0.95,
    n,
  )
  b.glow = 0
  if (far) return
  for (let i = 0; i < 9; i++) {
    const a = -0.7 + (i / 8) * 4.5
    const [c, s] = [Math.cos(a), Math.sin(a)]
    b.box(
      i > 5 ? RED : INK,
      x - e * 0.23,
      y + s * r * 0.74,
      z + c * r * 0.74,
      0.02,
      r * 0.08,
      r * 0.24,
      { x: -a },
    )
  }
}

/** A porthole with a brass ring, light behind it, and somebody who looks out. */
function hatch(
  b: Bag,
  e: number,
  z: number,
  y: number,
  i: number,
  far: boolean,
) {
  const x = e * WIDE
  const n = far ? 10 : 26
  b.kind = KIND.plain
  b.glow = 0.75
  b.tube('#ffd58a', x - e * 0.03, y, z, 1.02, x - e * 0.06, y, z, 1.02, n)
  b.glow = 0
  b.kind = KIND.chrome
  hoop(b, '#e2b04e', x - e * 0.14, y, z, 1.24, 0.24, 0.3, n)
  if (far) return
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU
    ball(
      b,
      '#fff0c0',
      x - e * 0.3,
      y + Math.sin(a) * 1.12,
      z + Math.cos(a) * 1.12,
      0.06,
      undefined,
      7,
      5,
    )
  }
  // The door stands open.
  b.kind = KIND.gloss
  b.tube(
    '#5fb898',
    x - e * 0.5,
    y,
    z - 2.05,
    1.1,
    x - e * 0.62,
    y,
    z - 2.05,
    1.1,
    n,
  )
  b.kind = KIND.plain
  folk(b, false, {
    x: x - e * 0.32,
    y: y - 1.62,
    z,
    turn: -e * Math.PI * 0.5 + 0.5 * e,
    seed: 31 + i * 7,
    size: 1,
    hat: WHITE,
    shirt: ['#5fb898', '#f2a51f', '#ff7d6a'][i % 3],
    apron: WHITE,
    pose: i % 2 ? 'cheer' : 'wave',
  })
  // What is below the ring is behind the wall.
  b.kind = KIND.gloss
  b.box('#79c7a9', x - e * 0.36, y - 1.52, z, 0.8, 0.62, 2)
  b.box(YOLK, x - e * 0.38, y - 1.2, z, 0.9, 0.1, 2.1)
  b.kind = KIND.plain
}

/** A fat cushion with a golden button, on the slope under the roof. */
function cushion(
  b: Bag,
  x: number,
  y: number,
  z: number,
  a: number,
  w: number,
  h: number,
  i: number,
) {
  const { bevel } = b
  b.kind = KIND.fabric
  b.glow = 0.16
  b.bevel = 0.2
  b.box(PLUSH[i % 3], x, y, z, h, 0.42, w, { z: a })
  b.bevel = bevel
  b.glow = 0
  b.kind = KIND.gloss
  ball(
    b,
    '#ffd25a',
    x + Math.sin(a) * 0.23,
    y - Math.cos(a) * 0.23,
    z,
    0.1,
    undefined,
    8,
    6,
  )
  b.kind = KIND.plain
}

export function* throat(stage: Stage) {
  // The shell itself, dark behind all that stands before it.
  const cut = [
    ...ROOM,
    ...ROOM.slice(0, -1)
      .reverse()
      .map(([x, y]) => [-x, y] as const),
  ] as unknown as Cut
  sweep(
    stage,
    S + 0.2,
    RUN.s0 - 0.2,
    () => cut,
    (q, k) => {
      const low = k < 2 || k > 9
      return low
        ? pickOf(['#7fcbae', '#86d0b4', '#78c4a7'], Math.floor(q / 1.4) + k)
        : pickOf(['#d95f7c', '#d25675'], Math.floor(q / 1.4) + k * 3)
    },
    { step: 1.4, long: 4, kind: KIND.gloss, glow: 0.12 },
  )
  // A long wet tongue with a groove, right down the middle.
  sweep(
    stage,
    S - 15,
    RUN.s0 + 1.4,
    (q) => {
      const w =
        3.5 + 0.12 * Math.sin(q * 1.1) - Math.max(0, S - 12.4 - q) ** 2 * 0.5
      return [
        [-w, 0.02],
        [-w * 0.94, 0.07],
        [-w * 0.6, 0.085],
        [-w * 0.14, 0.075],
        [0, 0.035],
        [w * 0.14, 0.075],
        [w * 0.6, 0.085],
        [w * 0.94, 0.07],
        [w, 0.02],
      ]
    },
    (q, k) =>
      k === 3 || k === 4
        ? pickOf(['#d94a6c', '#e05274'], Math.floor(q))
        : pickOf(['#f56f8c', '#f97b95', '#f16886'], Math.floor(q / 1.2) + k),
    { step: 0.7, long: 4, kind: KIND.gloss, glow: 0.16 },
  )
  // Little bumps to taste with, larger ones at the back.
  for (let q = -13, i = 0; q < DEEP - 1; q += 0.85, i++)
    across(stage, S + q, (b, far) => {
      if (far) return
      b.kind = KIND.gloss
      b.glow = 0.12
      for (const e of [-1, 1])
        for (let k = 0; k < 3; k++) {
          if (hash(i * 3 + k + e) < 0.22) continue
          const x = e * (0.9 + k * 0.92 + (i % 2) * 0.42)
          const r = 0.15 + 0.11 * hash(i + k * 7 + e)
          ball(
            b,
            pickOf(['#ff9db2', '#ffabbd', '#f9839c'], i + k),
            x,
            0.07,
            hash(i * k + e) * 0.4,
            r,
            0.055,
            10,
            5,
          )
        }
      b.glow = 0
      b.kind = KIND.plain
    })
  yield 'tongue'
  // It lies on chrome rollers that carry everybody on.
  for (let q = -1.2, i = 0; q < DEEP; q += 1.5, i++)
    across(stage, S + q, (b, far) => {
      for (const e of [-1, 1]) {
        b.kind = KIND.steel
        b.box('#39434d', e * 5.6, 0.0, -0.75, 4, 0.05, 1.5)
        for (let k = 0; k < (far ? 1 : 3); k++) {
          const z = -0.25 - k * 0.5
          b.kind = KIND.chrome
          b.tube(
            '#eaf1f3',
            e * 3.7,
            -0.03,
            z,
            0.13,
            e * 7.4,
            -0.03,
            z,
            0.13,
            far ? 5 : 11,
          )
          b.kind = KIND.rubber
          if (!far)
            for (const x of [4.3, 5.6, 6.9])
              b.tube(
                ORANGE,
                e * x,
                -0.03,
                z,
                0.142,
                e * (x + 0.22),
                -0.03,
                z,
                0.142,
                11,
              )
        }
        // The rail beside them, with lamps that point the way.
        b.kind = KIND.gloss
        b.box(i % 2 ? YOLK : INK, e * 7.72, 0.28, -0.75, 0.42, 0.62, 1.5)
        b.glow = 1
        b.kind = KIND.plain
        if (!far) {
          b.box('#fff2b0', e * 7.49, 0.42, -0.62, 0.04, 0.09, 0.5, { x: 0.6 })
          b.box('#fff2b0', e * 7.49, 0.16, -0.62, 0.04, 0.09, 0.5, { x: -0.6 })
        }
        b.glow = 0
      }
    })
  yield 'rollers'
  // Teeth in an arch right behind the lips. One of them is made of gold.
  across(stage, S + 0.95, (b, far) => {
    const n = 17
    const { bevel } = b
    for (let i = 0; i < n; i++) {
      const a = -0.16 + (i / (n - 1)) * (Math.PI + 0.32)
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const k = 1 / Math.pow(Math.abs(c) ** 3 + Math.abs(s) ** 3, 1 / 3)
      const [x, y] = [c * 8 * k, 3.1 + s * 4.55 * k]
      if (Math.abs(x) < 1.6 && y > 4) continue
      const long = 1.5 + hash(i * 3) * 0.3
      const r = Math.hypot(x / 8, (y - 3.1) / 4.55)
      const [nx, ny] = [-x / 8 / r, -(y - 3.1) / 4.55 / r]
      const turn = Math.atan2(-nx, ny)
      b.kind = KIND.gloss
      b.bevel = 0.2
      b.box(
        i === 12 ? '#ffcb3d' : pickOf(['#fffdf4', '#fff8e6'], i),
        x + nx * 0.3,
        y + ny * 0.3,
        0,
        1.24,
        long,
        0.72,
        { z: turn },
      )
      b.bevel = bevel
      // Gum, round every one of them.
      ball(
        b,
        '#ef6c86',
        x - nx * 0.32,
        y - ny * 0.32,
        0,
        0.82,
        0.7,
        far ? 8 : 16,
        far ? 5 : 10,
      )
    }
    b.kind = KIND.plain
  })
  yield 'teeth'
  for (const [i, q] of RIBS.entries()) {
    across(stage, S + q, (b, far) => {
      const n = far ? 14 : 40
      const p = arch(n, 0.18)
      b.kind = KIND.gloss
      pipe(b, i % 2 ? '#fff0d2' : '#ff8a2a', p, 0.27, far ? 5 : 12)
      if (far) return
      b.kind = KIND.chrome
      for (let k = 3; k < n; k += 5) hoopAt(b, p[k], p[k + 1])
      // Little lamps run along each rib.
      b.kind = KIND.plain
      b.glow = 1
      const lamps = arch(30, 0.5)
      lamps.forEach(([x, y], k) => {
        if (k > 1 && k < 29)
          ball(b, k % 2 ? '#ffd76a' : '#fff6d6', x, y, 0, 0.09, undefined, 8, 6)
      })
      b.glow = 0
    })
    // Cushions between this rib and the next one.
    const long = (RIBS[i + 1] ?? DEEP) - q
    across(stage, S + q + long / 2, (b, far) => {
      if (far) return
      for (const e of [-1, 1])
        for (const [k, [x, y, a, h]] of (
          [
            [9.92, 6.2, 1.16, 2],
            [8.25, 7.92, 0.53, 2.3],
            [5.35, 9.02, 0.2, 2.6],
            [2.0, 9.48, 0.06, 2.9],
          ] as const
        ).entries())
          for (const d of [-1, 1])
            cushion(
              b,
              e * x,
              y,
              d * (long / 4 - 0.02),
              -e * a,
              long / 2 - 0.42,
              h,
              i + k + (d > 0 ? 1 : 0),
            )
    })
    yield 'rib'
  }
  // Pipes of chrome and copper run the length of both walls.
  across(stage, S + DEEP / 2, (b, far) => {
    const n = far ? 5 : 12
    for (const e of [-1, 1]) {
      b.kind = KIND.chrome
      b.tube(
        '#dfe7ea',
        e * (WIDE - 0.3),
        4.85,
        DEEP / 2 - 0.4,
        0.17,
        e * (WIDE - 0.3),
        4.85,
        -DEEP / 2 + 0.4,
        0.17,
        n,
      )
      b.tube(
        COPPER,
        e * (WIDE - 0.26),
        5.32,
        DEEP / 2 - 0.4,
        0.12,
        e * (WIDE - 0.26),
        5.32,
        -DEEP / 2 + 0.4,
        0.12,
        n,
      )
      b.tube(
        COPPER,
        e * (WIDE - 0.26),
        0.55,
        DEEP / 2 - 0.4,
        0.2,
        e * (WIDE - 0.26),
        0.55,
        -DEEP / 2 + 0.4,
        0.2,
        n,
      )
      if (far) continue
      b.kind = KIND.steel
      for (let z = -5; z <= 5; z += 1.25)
        for (const y of [1, 4.4])
          ball(b, '#eef6f2', e * (WIDE - 0.03), y, z, 0.075, undefined, 7, 5)
      // Red wheels to open and shut them.
      b.kind = KIND.gloss
      for (const z of [-2.2, 3.4]) {
        b.tube(
          '#c9d2d6',
          e * (WIDE - 0.4),
          0.55,
          z,
          0.07,
          e * (WIDE - 0.85),
          0.55,
          z,
          0.07,
          8,
        )
        hoop(b, RED, e * (WIDE - 0.85), 0.55, z, 0.36, 0.08, 0.08, 18)
        for (let k = 0; k < 3; k++)
          b.box(RED, e * (WIDE - 0.85), 0.55, z, 0.05, 0.66, 0.06, {
            x: (k * Math.PI) / 3,
          })
      }
      b.kind = KIND.plain
    }
  })
  // Hatches with people in them, between the ribs.
  for (const [q, e, i] of [
    [2.3, -1, 0],
    [7.9, 1, 1],
    [7.9, -1, 2],
  ] as const)
    across(stage, S + q, (b, far) => hatch(b, e, 0, 2.75, i, far))
  yield 'hatches'
  // And two that look back from the wall round the way out.
  across(stage, S + DEEP - 0.25, (b, far) => {
    const n = far ? 10 : 28
    for (const [i, e] of [-1, 1].entries()) {
      const [x, y] = [e * 8.85, 6.35]
      b.kind = KIND.plain
      b.glow = 0.8
      b.tube('#ffe3a0', x, y, 0.02, 1.05, x, y, 0.06, 1.05, n)
      b.glow = 0
      const rim = Array.from({ length: n + 1 }, (_, k) => {
        const a = (k / n) * TAU
        return [x + Math.cos(a) * 1.16, y + Math.sin(a) * 1.16, 0.16] as const
      })
      b.kind = KIND.gloss
      pipe(b, i ? '#2f86c9' : '#3c9a63', rim, 0.19, far ? 4 : 10)
      if (far) continue
      b.kind = KIND.plain
      folk(b, false, {
        x,
        y: y - 1.55,
        z: 0.34,
        seed: 71 + i * 9,
        size: 1.05,
        hat: i ? ORANGE : YOLK,
        shirt: i ? '#ff7d6a' : '#5fb8d8',
        apron: WHITE,
        pose: i ? 'wave' : 'cheer',
      })
      // A counter hides that they stand on nothing.
      b.kind = KIND.gloss
      b.box(i ? '#2f86c9' : '#3c9a63', x, y - 1.36, 0.42, 2.1, 0.5, 0.72)
      b.box(YOLK, x, y - 1.08, 0.44, 2.24, 0.1, 0.84)
      b.box(i ? '#2f86c9' : '#3c9a63', x, y - 1.72, 0.3, 1.5, 0.3, 0.4)
      b.kind = KIND.plain
    }
  })
  // Tanks of juice behind glass, and gauges that tell how it feels.
  for (const [q, e] of [
    [2.3, 1],
    [5.1, -1],
    [5.1, 1],
  ] as const)
    across(stage, S + q, (b, far) => {
      const x = e * (WIDE - 0.75)
      const n = far ? 9 : 22
      b.kind = KIND.gloss
      b.glow = 0.4
      b.tube('#ff9a1f', x, 0.9, 0.55, 0.44, x, 2.5, 0.55, 0.44, n)
      b.glow = 0
      b.tube(RED, x, 0, 0.55, 0.66, x, 0.8, 0.55, 0.6, n)
      b.tube(RED, x, 3.7, 0.55, 0.6, x, 4, 0.55, 0.5, n)
      b.kind = KIND.glass
      b.tube('#dff4f6', x, 0.8, 0.55, 0.52, x, 3.7, 0.55, 0.52, n)
      b.kind = KIND.plain
      dial(b, e * (WIDE - 0.02), 2.9, -0.75, 0.62, far)
      dial(b, e * (WIDE - 0.02), 1.55, -0.95, 0.36, far)
    })
  stage.lamp(roadSite(stage, S + 4), '#ffd9a6', 15, 2.1, 6)
  yield 'tanks'
}

/** A clamp of chrome round a rib. */
function hoopAt(
  b: Bag,
  p: readonly [number, number, number],
  q: readonly [number, number, number],
) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1])
  const u = 0.2 / l
  b.tube(
    '#f0f4f5',
    p[0],
    p[1],
    0,
    0.33,
    p[0] + (q[0] - p[0]) * u,
    p[1] + (q[1] - p[1]) * u,
    0,
    0.33,
    14,
  )
}

/** Cogs, brushes, pistons and needles. The root stands where the lips are. */
export function works(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 10 : 26
  const cog = (
    name: string,
    x: number,
    y: number,
    z: number,
    r: number,
    teeth: number,
    c: string,
  ) => {
    const e = Math.sign(x)
    joint(root, x, y, z, (b) => {
      b.kind = KIND.gloss
      b.tube(c, 0, 0, 0, r, -e * 0.3, 0, 0, r, n)
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU
        b.box(
          c,
          -e * 0.15,
          Math.sin(a) * (r + 0.1),
          Math.cos(a) * (r + 0.1),
          0.3,
          0.3,
          0.3,
          { x: -a },
        )
      }
      b.tube(CREAM, -e * 0.3, 0, 0, r * 0.62, -e * 0.36, 0, 0, r * 0.62, n)
      b.tube(RED, -e * 0.34, 0, 0, r * 0.26, -e * 0.55, 0, 0, r * 0.2, 12)
      if (!far)
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU
          b.box(
            ORANGE,
            -e * 0.37,
            Math.sin(a) * r * 0.42,
            Math.cos(a) * r * 0.42,
            0.04,
            r * 0.09,
            r * 0.34,
            { x: -a },
          )
        }
      b.kind = KIND.plain
    }).name = name
  }
  // Two that mesh, on either wall, high enough for everybody to see.
  cog('w0', WIDE - 0.25, 6.55, -10.6, 0.95, 12, YOLK)
  cog('w1', -(WIDE - 0.25), 6.55, -10.6, 0.95, 12, YOLK)
  cog('w2', WIDE - 0.25, 3.15, -5.1 - 1.55, 0.6, 8, '#7ec4e0')
  cog('w3', -(WIDE - 0.25), 3.15, -5.1 - 1.55, 0.6, 8, '#7ec4e0')
  for (const e of [-1, 1]) {
    const side = e < 0 ? 0 : 1
    // Brushes that stand on both sides and dust whoever passes.
    for (const [k, z] of [-3.7, -6.5].entries())
      joint(root, e * 8.75, 0, z, (b) => {
        b.kind = KIND.chrome
        b.tube('#dfe7ea', 0, 0, 0, 0.12, 0, 5.6, 0, 0.12, 8)
        b.tube(RED, 0, 5.1, 0, 0.42, 0, 5.4, 0, 0.3, n)
        b.tube(RED, 0, 0.3, 0, 0.36, 0, 0.6, 0, 0.46, n)
        // Bristles in a spiral of two colours.
        b.kind = KIND.straw
        const rows = far ? 6 : 15
        const many = far ? 7 : 15
        for (let r = 0; r < rows; r++)
          for (let i = 0; i < many; i++) {
            const a = (i / many) * TAU + r * 0.32
            const y = 0.8 + (r / (rows - 1)) * 4.1
            const wide = 0.55 + 0.05 * Math.sin(r * 2.4 + i)
            b.tube(
              i % 5 < 2 ? '#37a0c9' : i % 5 < 4 ? '#fff6e2' : '#ff8a2a',
              0,
              y,
              0,
              0.16,
              Math.cos(a) * wide,
              y - 0.05,
              Math.sin(a) * wide,
              0.11,
              far ? 3 : 5,
              false,
            )
          }
        b.kind = KIND.plain
      }).name = `brush${side}${k}`
    // Pistons in the tanks.
    for (const [k, z] of [-2.3, -5.1].entries()) {
      if (e < 0 && !k) continue
      joint(root, e * (WIDE - 0.75), 2.6, z + 0.55, (b) => {
        b.kind = KIND.chrome
        b.tube('#eef4f5', 0, 0, 0, 0.42, 0, 0.2, 0, 0.42, n)
        b.tube('#eef4f5', 0, 0.2, 0, 0.11, 0, 1.9, 0, 0.11, 9)
        b.kind = KIND.gloss
        ball(b, RED, 0, 1.95, 0, 0.2, undefined, 12, 8)
        b.kind = KIND.plain
      }).name = `pump${side}${k}`
      joint(root, e * (WIDE - 0.28), 2.9, z - 0.75, (b) => {
        b.kind = KIND.gloss
        b.box(RED, 0, 0, 0.18, 0.04, 0.07, 0.56)
        ball(b, INK, 0, 0, 0, 0.09, undefined, 10, 7)
        b.kind = KIND.plain
      }).name = `needle${side}${k}`
    }
  }
  // An oilcan on a string, for whoever has an itch. It swings.
  joint(root, 4.2, 9.3, -7.9, (b) => {
    b.kind = KIND.plain
    b.tube(INK, 0, 0, 0, 0.02, 0, -1.5, 0, 0.02, 4)
    b.kind = KIND.chrome
    lathe(
      b,
      '#d9b04a',
      0,
      -2.2,
      0,
      [
        [0.36, 0],
        [0.34, 0.3],
        [0.08, 0.62],
        [0.05, 0.95],
      ],
      n,
    )
    b.kind = KIND.plain
  }).name = 'can'
  return root
}

/** `t` is the clock, `since` the seconds after the last bite. */
export function run(o: T.Object3D, t: number, since: number, hungry: number) {
  const rush = 1 + (since < 1.2 ? (1.2 - since) * 4 : 0)
  for (let i = 0; i < 4; i++)
    part(o, `w${i}`).rotation.x = (i < 2 ? -1 : 1.6) * t * 1.5
  for (const side of [0, 1])
    for (const k of [0, 1]) {
      part(o, `brush${side}${k}`).rotation.y = (side ? 1 : -1) * t * 5
      if (!side && !k) continue
      const u = Math.sin(t * 2.6 + side * 2 + k * 1.3)
      part(o, `pump${side}${k}`).position.y = 2.55 + 0.52 * u
      part(o, `needle${side}${k}`).rotation.x =
        -1.6 - 1.5 * hungry - 0.12 * rush * Math.sin(t * 17 + k * 2 + side)
    }
  part(o, 'can').rotation.set(
    Math.sin(t * 1.3) * 0.12,
    0,
    Math.sin(t * 1.9) * 0.16 * rush,
  )
}

/** Where steam comes out of the walls, in metres from the lips. */
export const VENTS = [
  [1.4, WIDE - 0.7, 4.9],
  [4.6, -(WIDE - 0.7), 4.9],
  [8.7, WIDE - 0.7, 4.9],
  [10.2, -(WIDE - 0.7), 0.9],
] as const
