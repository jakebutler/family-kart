// The Packer: a machine with a sweet tooth. It looks at whoever comes along
// the belts, swallows them, and packs each one into an orange.
import type { Role } from '../../cast'
import { part } from '../../cast'
import { sampleAt } from '../../course'
import { type Bag, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { TAU } from './actors'
import { heap } from './fruit'
import {
  GREEN,
  INK,
  MINT,
  ORANGE,
  PACKER,
  PEEL,
  RED,
  RUN,
  SHED,
  WHITE,
  YOLK,
} from './place'
import { across, type Cut, roadSite, sweep } from './sweep'

const PITH = '#fff1cf'
const PINK = '#ff8fa3'

/** Where its lips are, and where the halves of the orange meet behind them. */
export const LIPS = PACKER
const DEEP = RUN.s0 - LIPS
const EYE = { x: 3.1, y: 9.35, r: 1.5 }

/** Half an orange, hollow, open toward +y. Its rim is at y = 0. */
export function halfShell(b: Bag, far: boolean, r: number) {
  const n = far ? 12 : 36
  const m = far ? 5 : 10
  const out = Array.from({ length: m + 1 }, (_, i) => {
    const a = (i / m) * (Math.PI / 2)
    return [Math.sin(a) * r, -Math.cos(a) * r] as const
  })
  b.kind = KIND.peel
  lathe(b, (_, k) => (k % 7 ? ORANGE : '#fb7d14'), 0, 0, 0, out, n)
  b.kind = KIND.plain
  lathe(
    b,
    (_, k) => (k % 3 ? PITH : '#ffe3a8'),
    0,
    0,
    0,
    [
      [r, 0],
      [r * 0.86, 0],
      ...[...out].reverse().map(([x, y]) => [x * 0.86, y * 0.86] as const),
    ],
    n,
  )
}

/** The edge of its mouth: a wide smile with round corners. */
const mouth = (a: number, q = 1) => {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const k = q / Math.pow(Math.abs(c) ** 3 + Math.abs(s) ** 3, 1 / 3)
  return [c * 6 * k, 3.1 + s * 4.1 * k] as const
}

/** The face, as wide as the hall and up to its roof. */
export function* packer(stage: Stage) {
  const s = LIPS
  // How far a ray from the middle of the mouth runs inside the hall.
  const inside = (x: number, y: number) =>
    Math.abs(x) < SHED.half - 0.1 &&
    y > -1.2 &&
    y < SHED.ridge - 1.4 - Math.max(0, Math.abs(x) - 3.2) * 0.31
  const edge = (a: number) => {
    let k = 1
    for (let step = 1; step > 0.02; step /= 2) {
      while (inside(...mouth(a, k + step)) && k < 6) k += step
    }
    return mouth(a, k)
  }
  across(stage, s, (b, far) => {
    const n = far ? 20 : 56
    b.kind = KIND.gloss
    const ring = Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * TAU
      const [ix, iy] = mouth(a, 1.02)
      const [ox, oy] = edge(a)
      const mid = [ix + (ox - ix) * 0.32, iy + (oy - iy) * 0.32] as const
      return [
        b.vert(ix, iy, 0.2, ink('#7fc9aa')),
        b.vert(mid[0], mid[1], 0.55, ink(MINT)),
        b.vert(ox, oy, -0.2, ink('#79c2a4')),
      ]
    })
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 2; k++)
        b.quad(ring[i][k], ring[i][k + 1], ring[i + 1][k], ring[i + 1][k + 1])
    // Lips, shiny and padded.
    b.kind = KIND.gloss
    const lip = Array.from({ length: n + 1 }, (_, i) => {
      const [x, y] = mouth((i / n) * TAU, 1)
      return [x, y, 0.4] as const
    })
    pipe(b, '#ff6a2a', lip, 0.62, far ? 6 : 14)
    // Eyes. The lids and the pupils belong to the cast.
    for (const e of [-1, 1]) {
      b.kind = KIND.chrome
      b.tube(
        '#eef4f5',
        e * EYE.x,
        EYE.y,
        0,
        1.78,
        e * EYE.x,
        EYE.y,
        0.5,
        1.72,
        n,
      )
      b.kind = KIND.gloss
      ball(
        b,
        '#fffdf6',
        e * EYE.x,
        EYE.y,
        0.35,
        EYE.r,
        undefined,
        far ? 10 : 28,
        far ? 6 : 16,
      )
      // Rosy cheeks, with a gauge that shows how hungry it is.
      b.tube('#ff9c8a', e * 8.5, 5.4, 0.3, 1.25, e * 8.5, 5.4, 0.62, 1.2, n)
      if (far) continue
      b.tube(INK, e * 11.6, 3.3, 0.2, 0.95, e * 11.6, 3.3, 0.6, 0.95, 26)
      b.glow = 0.5
      b.tube(WHITE, e * 11.6, 3.3, 0.5, 0.78, e * 11.6, 3.3, 0.66, 0.78, 26)
      b.glow = 0
      b.kind = KIND.plain
      for (let i = 0; i < 7; i++) {
        const a = -0.6 + (i / 6) * 4.3
        b.box(
          i > 4 ? RED : INK,
          e * 11.6 + Math.cos(a) * 0.6,
          3.3 + Math.sin(a) * 0.6,
          0.68,
          0.16,
          0.05,
          0.03,
          { z: a },
        )
      }
      // Pipes that run up to the whistles.
      b.kind = KIND.chrome
      for (const [x, r] of [
        [12.4, 0.3],
        [11.5, 0.2],
      ])
        pipe(
          b,
          '#dfe7ea',
          [
            [e * x, -0.4, 0.8],
            [e * x, 1.2, 0.8],
            [e * (x + 0.2), 2, 0.8],
            [e * (x + 0.2), 8.2, 0.6],
          ],
          r,
          12,
        )
      // Rivets along the rim.
      for (let i = 0; i < 9; i++)
        ball(b, '#e8eef0', e * (6.2 + i * 0.8), 0.5, 0.42, 0.11, 0.11, 8, 4)
      b.kind = KIND.rubber
      for (let i = 0; i < 8; i++)
        b.box(
          i % 2 ? INK : YOLK,
          e * (6.4 + i * 0.94),
          0.02,
          0.62,
          0.94,
          0.6,
          0.3,
          { y: 0 },
        )
    }
    b.kind = KIND.gloss
    // A paper hat, as everybody wears in here.
    b.kind = KIND.fabric
    b.box(WHITE, 0, 12.2, 0.2, 9.4, 1.5, 0.8)
    b.box(GREEN, 0, 11.55, 0.24, 9.5, 0.26, 0.9)
    b.kind = KIND.plain
    if (far) return
    // Bulbs run round the smile.
    b.glow = 1
    for (let i = 0; i < 40; i++) {
      const [x, y] = mouth((i / 40) * TAU, 1.24)
      if (y < 0.4) continue
      ball(b, i % 2 ? '#ffd24a' : '#fff3c8', x, y, 0.62, 0.17, undefined, 8, 5)
    }
    b.glow = 0
  })
  const face = roadSite(stage, s)
  stage.letter(face, 'THE PACKER', 12.25, 0.64, 7.4, 1.3, {
    back: '#fffaf0',
    edge: '#c8321f',
    ink: '#c8321f',
    lit: true,
  })
  yield 'face'
  // Behind the lips: a room with quilted walls, where it happens.
  const wide = 9.4
  const quilt = (a: number, k: number) =>
    (Math.floor(a) + k) % 2 ? '#ff9fb0' : '#ffb3bf'
  sweep(
    stage,
    s + 0.2,
    SHED.s1 - 0.2,
    () => {
      const cut: [number, number][] = [
        [wide, -0.2],
        [wide, 2],
        [wide, 4.2],
        [wide, 6.4],
        [wide - 0.8, 8],
        [wide - 2.6, 8.9],
        [3, 9.3],
        [0, 9.4],
      ]
      return [
        ...cut,
        ...cut
          .slice(0, -1)
          .reverse()
          .map(([x, y]) => [-x, y] as const),
      ] as Cut
    },
    (q, k) => quilt(q / 2, k),
    { step: 2, long: 4, kind: KIND.fabric, glow: 0.3 },
  )
  for (const e of [-1, 1])
    sweep(
      stage,
      s + 0.2,
      SHED.s1,
      () =>
        e < 0
          ? [
              [-wide, 0],
              [-5.4, 0.04],
            ]
          : [
              [5.4, 0.04],
              [wide, 0],
            ],
      () => '#e8647c',
      { step: 2, long: 4, kind: KIND.fabric, glow: 0.2 },
    )
  across(stage, s + DEEP, (b, far) => {
    // Cylinders that the arms run in.
    for (const e of [-1, 1]) {
      b.kind = KIND.gloss
      b.tube(
        RED,
        e * wide,
        2,
        0,
        1.25,
        e * (wide - 1),
        2,
        0,
        1.15,
        far ? 8 : 24,
      )
      b.kind = KIND.chrome
      hoop(b, '#eef4f5', e * (wide - 1), 2, 0, 1.2, 0.2, 0.3, far ? 8 : 24)
      if (far) continue
      b.kind = KIND.steel
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU
        ball(
          b,
          '#e8eef0',
          e * (wide - 0.08),
          2 + Math.cos(a) * 1.6,
          Math.sin(a) * 1.6,
          0.13,
          undefined,
          7,
          4,
        )
      }
      // Leaves and stickers wait in hoppers on both sides.
      b.kind = KIND.gloss
      lathe(
        b,
        e < 0 ? '#5fae3e' : '#2f86c9',
        e * 7,
        5.6,
        2,
        [
          [0.4, 0],
          [1.5, 1.6],
          [1.6, 1.7],
          [1.3, 1.7],
        ],
        18,
      )
      b.kind = KIND.plain
      heap(b, e * 7, 2, 1.2, 1.2, 0.5, 0.3, e + 4, 7.1)
    }
    b.kind = KIND.plain
  })
  stage.lamp(roadSite(stage, s - 9), '#ffc074', 15, 2, 6)
  stage.lamp(roadSite(stage, s + DEEP), '#ff9a9a', 12, 1.8, 6)
  yield 'throat'
}

/** Everything of it that moves. It stands where its lips are. */
export function packerRig(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 12 : 30
  for (const e of [-1, 1]) {
    const side = e < 0 ? 'left' : 'right'
    joint(root, e * 6, 2, -DEEP, (b) => {
      const from = b.pos.length
      halfShell(b, far, 2.9)
      // The mouth of each half looks at the other one.
      b.rework(from, (v) => v.set(-e * v.y, e * v.x, v.z))
      b.kind = KIND.gloss
      b.tube(RED, e * 2.6, 0, 0, 1.2, e * 3.4, 0, 0, 0.9, n)
      b.kind = KIND.plain
    }).name = side
    // One metre of chrome, stretched as far as the half has gone.
    joint(root, e * 9.2, 2, -DEEP, (b) => {
      b.kind = KIND.chrome
      b.tube('#eef4f5', 0, 0, 0, 0.5, -e, 0, 0, 0.5, n)
      b.kind = KIND.plain
    }).name = side + 'arm'
    // Ears: cogs that turn faster the hungrier it is.
    joint(root, e * 11.4, 6.7, 0.5, (b) => {
      b.kind = KIND.gloss
      b.tube(YOLK, 0, 0, -0.2, 1.4, 0, 0, 0.2, 1.4, n)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU
        b.box(YOLK, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0, 0.5, 0.42, 0.4, {
          z: a,
        })
      }
      b.tube(ORANGE, 0, 0, 0.2, 0.95, 0, 0, 0.32, 0.95, n)
      b.tube(RED, 0, 0, 0.3, 0.36, 0, 0, 0.6, 0.3, 14)
      if (!far)
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU
          b.box(
            PITH,
            Math.cos(a) * 0.62,
            Math.sin(a) * 0.62,
            0.34,
            0.6,
            0.08,
            0.04,
            { z: a },
          )
        }
      b.kind = KIND.plain
    }).name = e < 0 ? 'cog0' : 'cog1'
    joint(root, e * EYE.x, EYE.y, 0.35, (b) => {
      b.kind = KIND.gloss
      ball(b, '#3f7fbf', 0, 0, EYE.r * 0.62, EYE.r * 0.56, undefined, n, 12)
      ball(b, '#1c1a24', 0, 0, EYE.r * 0.86, EYE.r * 0.36, undefined, n, 10)
      b.glow = 1
      ball(b, '#ffffff', 0.24, 0.3, EYE.r * 1.14, 0.17, undefined, 8, 5)
      b.glow = 0
      b.kind = KIND.plain
    }).name = e < 0 ? 'eye0' : 'eye1'
    joint(root, e * EYE.x, EYE.y, 0.35, (b) => {
      // Half a ball over the eye, with lashes. It turns down to blink.
      b.kind = KIND.gloss
      lathe(
        b,
        '#6fbf9f',
        0,
        0,
        0,
        Array.from({ length: 8 }, (_, i) => {
          const a = (i / 7) * (Math.PI / 2)
          return [
            Math.cos(a) * EYE.r * 1.07,
            Math.sin(a) * EYE.r * 1.07,
          ] as const
        }),
        n,
      )
      if (!far)
        for (let i = -2; i <= 2; i++)
          b.tube(
            INK,
            i * 0.36,
            0,
            EYE.r * 1.02 - Math.abs(i) * 0.12,
            0.07,
            i * 0.52,
            0.16,
            EYE.r * 1.42 - Math.abs(i) * 0.14,
            0.03,
            5,
          )
      b.kind = KIND.plain
    }).name = e < 0 ? 'lid0' : 'lid1'
    joint(root, e * EYE.x, 11.15, 0.9, (b) => {
      b.kind = KIND.rubber
      b.box('#5a3420', 0, 0, 0, 2.5, 0.42, 0.42, { z: -e * 0.14 })
      b.kind = KIND.plain
    }).name = e < 0 ? 'brow0' : 'brow1'
  }
  // A moustache of soft brushes, that dusts whoever comes in.
  joint(root, 0, 7.5, 1.1, (b) => {
    b.kind = KIND.straw
    for (const e of [-1, 1])
      for (let i = 0; i < (far ? 3 : 9); i++) {
        const u = i / (far ? 2 : 8)
        b.tube(
          i % 2 ? '#6b4226' : '#7d5230',
          e * u * 1.6,
          0.24,
          0,
          0.42,
          e * (0.5 + u * 3.7),
          -0.75 + u * 1.15,
          0.16 - u * 0.3,
          0.1,
          far ? 5 : 9,
        )
      }
    b.kind = KIND.gloss
    // And a nose to honk.
    ball(b, RED, 0, 0.62, 0.35, 0.78, 0.7, n, 12)
    b.kind = KIND.plain
  }).name = 'brush'
  // Two marshmallow teeth.
  joint(root, 0, 7.15, 0.3, (b) => {
    b.kind = KIND.gloss
    const { bevel } = b
    b.bevel = 0.18
    for (const e of [-1, 1])
      b.box('#fffdf4', e * 0.78, -0.62, 0, 1.44, 1.3, 0.6)
    b.bevel = bevel
    b.kind = KIND.plain
  }).name = 'teeth'
  // A drum of stickers above the place where the halves meet.
  joint(root, 0, 7.4, -DEEP, (b) => {
    b.kind = KIND.gloss
    b.tube('#2f86c9', -2.6, 0, 0, 0.95, 2.6, 0, 0, 0.95, n)
    b.kind = KIND.plain
    for (let k = 0; k < 6; k++)
      for (let i = 0; i < 5; i++) {
        const a = (k / 6) * TAU
        const x = -2 + i
        const [c, s] = [Math.cos(a), Math.sin(a)]
        b.tube(WHITE, x, c * 0.9, s * 0.9, 0.36, x, c * 1, s * 1, 0.36, 14)
        b.tube(
          PEEL,
          x,
          c * 0.95,
          s * 0.95,
          0.24,
          x,
          c * 1.03,
          s * 1.03,
          0.24,
          12,
        )
      }
  }).name = 'drum'
  return root
}

/** How far the halves are apart, `t` seconds after somebody got in. */
export function clap(t: number) {
  if (t < 0.2) return 0
  if (t < 0.95) {
    const u = (t - 0.2) / 0.75
    return u * u * (3 - 2 * u)
  }
  return 1
}

/** `t` seconds after the last bite. `t0` is the clock, `hungry` 0..1. */
export function chew(
  o: Parameters<NonNullable<Role['play']>>[0],
  t: number,
  t0: number,
  hungry: number,
) {
  const open = clap(t)
  // The halves run along with the kart while they are shut.
  const run =
    -DEEP -
    Math.min(t, 0.24) * 17 * (1 - Math.min(1, Math.max(0, t - 0.24) / 0.6))
  const jolt = t < 0.5 ? Math.sin(t * 60) * (0.5 - t) * 0.4 : 0
  const pump = Math.sin(t0 * 3.4) * 0.12 * open
  for (const e of [-1, 1]) {
    const side = e < 0 ? 'left' : 'right'
    const x = 0.05 + open * (6.1 + pump)
    const half = part(o, side)
    half.position.set(e * x, 2.05 + jolt, run)
    const arm = part(o, side + 'arm')
    arm.scale.x = Math.max(0.05, 9.2 - x - 2.7)
    arm.position.set(e * 9.2, 2.05 + jolt, run)
    const i = e < 0 ? 0 : 1
    const bite = t < 0.55 ? 1 : t < 0.8 ? 1 - (t - 0.55) / 0.25 : 0
    const blink = Math.sin(t0 * 0.9) > 0.985 ? 1 : 0
    // Shut tight while it bites, wide open for the next one.
    part(o, `lid${i}`).rotation.x =
      -0.85 + Math.max(bite * 1.9, blink * 1.7, (1 - hungry) * 0.5)
    part(o, `brow${i}`).position.y = 11.05 + hungry * 0.25 - bite * 0.5
    part(o, `brow${i}`).rotation.z = e * (bite * 0.3 - hungry * 0.12)
    const roll = t > 0.6 && t < 2 ? (t - 0.6) * 9 : 0
    part(o, `eye${i}`).rotation.set(
      0.34 + Math.sin(t0 * 0.7) * 0.06 + Math.sin(roll) * 0.4,
      Math.sin(t0 * 0.5) * 0.35 * (1 - hungry) +
        Math.cos(roll) * (roll ? 0.4 : 0),
      0,
    )
    part(o, `cog${i}`).rotation.z = -e * t0 * 1.6
  }
  const munch = t < 1.4 ? Math.sin(t * 16) * (1.4 - t) * 0.16 : 0
  part(o, 'brush').position.y = 7.5 + munch + Math.sin(t0 * 1.7) * 0.03
  part(o, 'brush').rotation.z = munch * 0.4
  part(o, 'teeth').position.y = 7.15 + munch * 0.6
  part(o, 'drum').rotation.x = t0 * 2.2
}

/** Its own ground, for the smoke that comes out of the whistles. */
export const whistles = (stage: Pick<Stage, 'track'>) => {
  const p = sampleAt(stage.track, LIPS)
  return [-1, 1].map((e) => ({
    x: p.x - p.nx * e * 12.6,
    y: p.y + 8.4,
    z: p.z - p.nz * e * 12.6,
  }))
}
