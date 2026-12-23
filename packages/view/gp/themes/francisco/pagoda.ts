import { JAPANTOWN } from '../../../../gp/courses/francisco'
import type { GpSample } from '../../../../gp/types'
import { LAMP } from '../../kit'
import { reach } from '../../land'
import { type Bag, ease, hash, KIND } from '../../mesh'
import { ball, lathe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { finial, lantern, type Rib, round, strip, tower } from './draw'
import {
  BRASS,
  COPPER,
  CREAM,
  DEEP,
  DUSK,
  GOLD,
  INK,
  LANTERN,
  PAPER,
  PATINA,
  PLUM,
  RED,
  STONE,
} from './palette'

const {
  spiral: [FOOT, CROWN],
  hall: [HALL0, HALL1],
  lip: LIP,
} = JAPANTOWN
/** Metres of road in one turn of the tower. */
export const TURN = 209
const UPPER = FOOT + TURN
/** The wall under the first turn stops where the road drives in below it. */
const DOOR = 676
/** Height of the third roof, over the upper turn. */
export const ROOF_Y = 47
const SLAB = 1.5

/** How far the copper eave reaches out, 0 to 1. */
const eave = (s: number) => ease(584, 624, s)

/** From the road's right edge over the eave, and back below the floor. */
function floorOf(p: GpSample, k: number): Rib[] {
  const r = reach(p, 1)
  const l = -reach(p, -1)
  const g = eave(p.s)
  const flap = p.s > CROWN - 4 ? ease(CROWN - 4, LIP, p.s) : 0
  const e = 0.6 + g * 6
  const drop = SLAB + g * 0.7
  const rafter = k % 2 ? DEEP : '#c4553b'
  const out: Rib[] = [
    [r, 0, GOLD],
    [r + 0.6, 0, RED],
    [r + 0.6, -0.75, COPPER[k % 3], KIND.plain],
    [r + 0.6 + (e - 0.6) * 0.5, -0.75 - g * 1.05, COPPER[(k + 1) % 3]],
    [r + 0.6 + (e - 0.6) * 0.86, -0.75 - g * 1.4, COPPER[2]],
    [r + e + 0.1, -0.75 - g * 0.95, GOLD],
    [r + e + 0.1, -drop + 0.05, rafter, KIND.wood],
    [r + 0.6, -SLAB, rafter, KIND.wood],
    [l, -SLAB, RED],
  ]
  // Off the wall, the roof has a left edge as well.
  const w = 0.02 + flap * 3.2
  out.push(
    [l - 0.6 - w, -SLAB + flap * 0.3, GOLD],
    [l - 0.6 - w, -0.75 - flap * 0.1, COPPER[k % 3]],
    [l - 0.6, -0.3, GOLD],
    [l, 0, GOLD],
  )
  return out
}

/** The wall of the tower, seen from the road. It goes down, so it faces right. */
function wallOf(p: GpSample, k: number): Rib[] {
  const l = -reach(p, -1)
  const upper = p.s >= UPPER
  const top = upper ? ROOF_Y - p.y : TURN * 0.068 - SLAB + 0.3
  const main = upper ? PLUM : CREAM
  const band = upper ? '#4d2c57' : INK
  const inside = p.s > HALL0 - 4 && p.s < HALL1 + 4
  const out: Rib[] = [
    [l, top, upper ? '#543062' : '#e9d2b0'],
    [l, 11.2, DEEP],
    [l, 10.4, upper ? '#7c4676' : PAPER],
    [l, 8.8, GOLD],
    [l, 8.5, band],
    [l, 6.4, GOLD],
    [l, 6.1, RED],
    [l, 5.4, inside ? '#e9c26a' : main],
    [l, 1, upper ? '#3d2348' : STONE[k % 3]],
    [l, 0, RED],
  ]
  return out
}

/** Pillars, windows and brackets of one bay. +z faces the road. */
function bay(b: Bag, far: boolean, n: number, upper: boolean, tall: number) {
  const frame = upper ? '#3a2146' : '#7a3325'
  const wide = 6.1
  // The pillar at the bay's edge, with its brackets.
  b.tube(
    RED,
    -wide / 2,
    0,
    0.1,
    0.46,
    -wide / 2,
    tall,
    0.1,
    0.42,
    far ? 4 : 7,
    false,
  )
  if (far) {
    b.glow = 0.22
    b.box(LAMP, 0.1, 3.1, 0.06, 3.4, 3.2, 0.14)
    b.glow = 0
    return
  }
  for (const y of [1, 5.6, 10.6])
    b.box(GOLD, -wide / 2, y, 0.1, 1.06, 0.24, 1.06)
  for (const [y, w, d] of [
    [tall - 1.7, 1.5, 1.2],
    [tall - 1.1, 2.5, 2],
    [tall - 0.5, 3.6, 2.9],
  ])
    b.box(y > tall - 1 ? DEEP : RED, -wide / 2, y, d / 2 - 0.3, w, 0.46, d)
  const kind = n % 4
  if (kind === 1) {
    // A round moon window with a branch of bamboo.
    const disc = (r: number, z: number, c: string) =>
      plate(
        b,
        c,
        Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2
          return [0.1 + Math.cos(a) * r, 3.2 + Math.sin(a) * r] as const
        }),
        0,
        z,
      )
    disc(2.1, 0.16, frame)
    b.glow = 0.24
    disc(1.8, 0.2, upper ? '#ffc27a' : LAMP)
    b.glow = 0
    for (const [x, t] of [
      [-0.7, 0.1],
      [0.4, -0.06],
      [0.95, 0.05],
    ])
      b.box('#2f4a3a', x, 3.2, 0.24, 0.1, 3, 0.06, { z: t })
    for (let i = 0; i < 6; i++)
      b.box(
        '#2f4a3a',
        -0.6 + (i % 3) * 0.7,
        2.4 + i * 0.32,
        0.25,
        0.7,
        0.12,
        0.05,
        { z: i % 2 ? 0.6 : -0.5 },
      )
  } else {
    // Sliding paper doors.
    b.box(frame, 0.1, 3.15, 0.08, 4.1, 4.1, 0.2)
    b.glow = 0.24
    b.box(kind === 3 ? '#ffc27a' : LAMP, 0.1, 3.15, 0.14, 3.7, 3.7, 0.16)
    b.glow = 0
    for (let i = -1; i < 2; i++)
      b.box(frame, 0.1 + i * 0.93, 3.15, 0.2, i ? 0.09 : 0.18, 3.7, 0.12)
    for (let i = 0; i < 3; i++)
      b.box(frame, 0.1, 2.2 + i * 0.92, 0.2, 3.7, 0.09, 0.12)
  }
  // Gold crests along the dark band.
  for (const x of [-1.6, 0.1, 1.8]) {
    b.box(GOLD, x, 7.45, 0.05, 0.9, 0.9, 0.12, { z: Math.PI / 4 })
    b.box(upper ? '#4d2c57' : INK, x, 7.45, 0.1, 0.42, 0.42, 0.1, {
      z: Math.PI / 4,
    })
  }
  for (const x of [-1.5, 0.1, 1.7]) {
    b.box(frame, x, 9.6, 0.05, 1, 1.1, 0.12)
    b.glow = 0.22
    b.box(LAMP, x, 9.6, 0.1, 0.76, 0.86, 0.1)
    b.glow = 0
  }
}

/** The storey below the first turn, seen from outside. */
function base(stage: Stage) {
  const { samples } = stage.track
  const { land, plot } = stage
  for (let i = FOOT / 2 + 2; i * 2 < DOOR; i += 2) {
    const p = samples[i]
    const q = samples[i + 2]
    const out = reach(p, 1) + 0.55
    const low = (s: GpSample) => {
      const x = s.x - s.nx * out
      const z = s.z - s.nz * out
      return land.height(x, z) - 1.2 - s.y
    }
    const [lp, lq] = [low(p), low(q)]
    const wall = (y: number): Rib[] => {
      const deep = -SLAB - y
      return [
        [out, -SLAB + 0.8, RED],
        [out, -SLAB - deep * 0.08, CREAM],
        [out, y + Math.min(deep * 0.45, 3.4), STONE[i % 3], KIND.rock],
        [out + 0.5, y, STONE[1]],
      ]
    }
    const [near, far] = plot.at(p.s)
    strip(near, p, q, wall(lp), wall(lq))
    strip(far, p, q, wall(lp), wall(lq))
    const tall = -SLAB - lp - 1.2
    if (tall < 3.4 || i % 4) continue
    const at = stage.site(p.s, out, p.y + lp + 1.2)
    // The front looks away from the road here.
    stage.stand(
      at,
      (b, dim) => {
        const h = Math.min(tall - 0.8, 4.6)
        b.tube(
          RED,
          -3.8,
          0,
          0.1,
          0.5,
          -3.8,
          tall,
          0.1,
          0.42,
          dim ? 4 : 6,
          false,
        )
        b.box('#5b3226', 0, h / 2, 0.1, 3.4, h, 0.3)
        b.glow = 0.24
        b.box(LAMP, 0, h / 2 - 0.1, 0.18, 2.8, h - 0.6, 0.26)
        b.glow = 0
        if (dim) return
        for (const x of [-0.7, 0, 0.7])
          b.box('#5b3226', x, h / 2, 0.3, 0.1, h - 0.4, 0.1)
        b.box('#5b3226', 0, h * 0.6, 0.3, 2.9, 0.12, 0.1)
        if (tall > 8) {
          b.box('#5b3226', 0, tall - 2, 0.1, 3, 1.7, 0.3)
          b.glow = 0.22
          b.box(LAMP, 0, tall - 2, 0.2, 2.5, 1.2, 0.26)
          b.glow = 0
        }
      },
      1,
      Math.PI,
    )
  }
}

/** Floors, eaves and walls of the climb. */
function climb(stage: Stage) {
  const { samples } = stage.track
  const { plot, land } = stage
  for (let i = FOOT / 2 - 6; i * 2 < LIP; i += 2) {
    const p = samples[i]
    const q = samples[i + 2]
    const [near, far] = plot.at(p.s)
    const k = Math.floor(i / 2)
    if (p.s >= FOOT - 2) {
      strip(near, p, q, floorOf(p, k), floorOf(q, k))
      if (k % 2 === 0) {
        const r = samples[Math.min(i + 4, LIP / 2)]
        const lean = (s: GpSample) =>
          floorOf(s, k).filter((_, j) => ![1, 3, 5, 9, 11].includes(j))
        strip(far, p, r, lean(p), lean(r))
      }
    }
    if (p.s < CROWN - 6) {
      const wall = wallOf(p, k)
      strip(near, p, q, wall, wallOf(q, k))
      if (k % 2 === 0) {
        const r = samples[i + 4]
        const few = (s: GpSample) =>
          wallOf(s, k).filter((_, j) => [0, 1, 4, 5, 7, 9].includes(j))
        strip(far, p, r, few(p), few(r))
      }
    }
    // Where the road drives in, the tower goes down to the ground.
    if (p.s >= DOOR && p.s < UPPER + 4) {
      const lowest = (s: GpSample): Rib[] => {
        const l = -reach(s, -1)
        const x = s.x - s.nx * l
        const z = s.z - s.nz * l
        const y = land.height(x, z) - 1 - s.y
        return [
          [l, -SLAB, RED],
          [l, -SLAB - 1, CREAM],
          [l, y + 2, STONE[0], KIND.rock],
          [l, y, STONE[1]],
        ]
      }
      strip(near, p, q, lowest(p), lowest(q))
      strip(far, p, q, lowest(p), lowest(q))
    }
  }
  // Bays, pillars and lanterns.
  let n = 0
  for (let s = FOOT; s < CROWN - 8; s += 8, n++) {
    const p = stage.sample(s)
    const upper = s >= UPPER
    const l = -reach(p, -1)
    const inside = s > HALL0 - 8 && s < HALL1 + 4
    const tall = upper ? Math.min(14, ROOF_Y - p.y) : 12.7
    stage.stand(stage.site(s, l, p.y), (b, far) => {
      if (inside) screen(b, far, n)
      else bay(b, far, n, upper, tall)
    })
    // Posts along the rail hold up the floor above.
    if (!upper && s > FOOT + 6 && n % 2 === 0)
      stage.stand(stage.onRoad(s, reach(p, 1) + 0.6), (b, far) => {
        b.tube(RED, 0, -0.6, 0, 0.34, 0, 12.8, 0, 0.3, far ? 4 : 7, false)
        if (far) return
        b.box(GOLD, 0, 1.6, 0, 0.8, 0.2, 0.8)
        b.box(DEEP, 0, 11.9, 0, 0.6, 0.5, 3.4)
        b.box(RED, -1.4, 12.4, 0, 3.4, 0.4, 0.5)
      })
    // Lanterns under the ceiling, or on the edge of the great roof.
    const y = upper ? ROOF_Y - p.y - 1.4 : 12.4
    if (y > 5.4)
      stage.stand(stage.onRoad(s + 4, 0), (b, far) => {
        for (const [x, c] of upper
          ? [[-0.6, 1]]
          : [
              [-3.6, n % 2 ? 0 : 1],
              [3.8, n % 2 ? 1 : 2],
            ]) {
          const long = upper ? Math.max(1, y - 9) : 2.4
          if (!far) b.box('#3a2430', x, y - long / 2, 0, 0.06, long, 0.06)
          lantern(b, far, x, y - long, 0, 0.85, LANTERN[c])
        }
      })
  }
}

/** Gold folding screens in the lantern hall. +z faces the road. */
function screen(b: Bag, far: boolean, n: number) {
  b.tube(RED, -3, 0, 0.1, 0.4, -3, 12.7, 0.1, 0.4, far ? 4 : 6, false)
  for (let i = 0; i < 4; i++) {
    b.glow = 0.12
    b.box('#f0c65a', -2 + i * 1.35, 2.6, 0.7, 1.36, 3.4, 0.1, {
      y: i % 2 ? 0.5 : -0.5,
    })
    b.glow = 0
  }
  if (far) return
  // A crane, or a pine on a hill, across the panels.
  if (n % 2) {
    b.box(PAPER, -0.5, 2.6, 1.15, 1.7, 0.42, 0.06, { z: 0.35 })
    b.box(PAPER, 0.55, 3.3, 1.15, 1.2, 0.3, 0.06, { z: 0.9 })
    b.box(INK, -1.4, 2.3, 1.15, 0.6, 0.3, 0.06, { z: 0.2 })
    b.box(RED, 0.95, 3.85, 1.17, 0.3, 0.2, 0.06)
    for (const x of [-0.6, -0.2]) b.box(INK, x, 1.7, 1.15, 0.07, 1, 0.05)
  } else {
    b.box('#5b3226', 0, 2, 1.12, 0.3, 1.8, 0.06, { z: 0.25 })
    for (const [x, y, w] of [
      [-0.8, 3.2, 1.7],
      [0.7, 2.8, 1.5],
      [0.1, 3.8, 1.6],
    ])
      b.box('#3f7f5c', x, y, 1.16, w, 0.5, 0.06)
  }
  b.box(DUSK, 0, 0.75, 0.6, 5.6, 0.24, 1.3)
}

/** The three round roofs over the climb, and the spire with its gold rings. */
function crown(stage: Stage) {
  const c = tower(stage)
  const canopy = (
    b: Bag,
    far: boolean,
    y: number,
    core: number,
    wide: number,
    next: number,
    high: number,
  ) => {
    const sides = far ? 18 : 40
    const seam = (j: number, k: number) =>
      j === 0
        ? k % 2
          ? DEEP
          : '#c4553b'
        : j === 1
          ? GOLD
          : COPPER[(k + (j % 2)) % (far ? 1 : 3)]
    lathe(
      b,
      seam,
      0,
      y,
      0,
      [
        [core, -0.9],
        [wide, 0],
        [wide + 0.7, 0.75],
        [wide * 0.86, 0.75],
        [wide * 0.66 + next * 0.1, high * 0.38],
        [next + 0.6, high],
      ],
      sides,
    )
    if (far) return
    // Seams, and a bell at the end of every fourth.
    round(sides / 2, (sin, cos, k, turn) => {
      const r0 = wide * 0.88
      const r1 = next + 1
      const mid = (r0 + r1) / 2
      const len = Math.hypot(r0 - r1, high * 0.72)
      b.box(PATINA, sin * mid, y + high * 0.5, cos * mid, 0.3, 0.36, len, {
        x: Math.atan2(high * 0.8, r0 - r1),
        y: turn,
      })
      if (k % 2) return
      b.box(BRASS, sin * wide, y - 0.5, cos * wide, 0.08, 1, 0.08)
      lathe(
        b,
        GOLD,
        sin * wide,
        y - 1.9,
        cos * wide,
        [
          [0.5, 0],
          [0.42, 0.6],
          [0, 1],
        ],
        6,
      )
    })
  }
  const drum = (
    b: Bag,
    far: boolean,
    r: number,
    y0: number,
    y1: number,
    posts: number,
  ) => {
    const h = y1 - y0
    lathe(
      b,
      (j) => [STONE[1], CREAM, GOLD, CREAM, RED][j],
      0,
      y0,
      0,
      [
        [r, 0],
        [r, h * 0.12],
        [r, h * 0.72],
        [r, h * 0.77],
        [r, h * 0.9],
        [r, h],
      ],
      far ? 12 : posts * 2,
    )
    round(posts, (sin, cos, _k, turn) => {
      b.tube(
        RED,
        sin * r,
        y0,
        cos * r,
        0.6,
        sin * r,
        y1,
        cos * r,
        0.52,
        far ? 3 : 6,
        false,
      )
      const [s2, c2] = [
        Math.sin(turn + Math.PI / posts),
        Math.cos(turn + Math.PI / posts),
      ]
      b.glow = 0.24
      b.box(LAMP, s2 * r, y0 + h * 0.44, c2 * r, r * 0.26, h * 0.5, 0.5, {
        y: turn + Math.PI / posts,
      })
      b.glow = 0
      if (far) return
      for (const o of [-0.09, 0.09])
        b.box(
          '#5b3226',
          s2 * (r + 0.2) + c2 * o * r,
          y0 + h * 0.44,
          c2 * (r + 0.2) - s2 * o * r,
          0.16,
          h * 0.5,
          0.3,
          { y: turn + Math.PI / posts },
        )
    })
    if (far) return
    // A balcony.
    lathe(
      b,
      (j) => (j === 1 ? GOLD : DEEP),
      0,
      y0 + 0.5,
      0,
      [
        [r + 2.2, 0],
        [r + 2.2, 0.9],
        [r + 2.2, 1.15],
        [r + 1.9, 1.15],
      ],
      posts * 2,
    )
  }
  const at = { x: c.x, y: 0, z: c.z, yaw: 0, s: 900, p: stage.sample(900) }
  stage.stand(at, (b, far) => {
    canopy(b, far, ROOF_Y, 26.2, 35.5, 18.6, 7.4)
    drum(b, far, 18, 54, 62.4, 16)
    canopy(b, far, 63, 18, 27.5, 12, 6.2)
    drum(b, far, 11.4, 68.8, 75.4, 12)
    canopy(b, far, 76, 11.4, 19.5, 5, 6)
    // The spire: nine rings and a golden ball.
    lathe(
      b,
      (j) => (j < 2 ? CREAM : GOLD),
      0,
      81.4,
      0,
      [
        [5.2, 0],
        [4.4, 1.6],
        [2.2, 2.6],
        [1.3, 4],
        [0.7, 26],
      ],
      far ? 6 : 10,
    )
    for (let k = 0; k < 9; k++) {
      const r = 3.4 - k * 0.24
      lathe(
        b,
        k % 2 ? GOLD : '#ffe08a',
        0,
        86.6 + k * 1.75,
        0,
        [
          [r * 0.4, 0],
          [r, 0.3],
          [r, 0.62],
          [r * 0.4, 0.9],
        ],
        far ? 6 : 12,
      )
    }
    b.glow = 0.25
    ball(b, GOLD, 0, 105, 0, 2.3, 2.3, far ? 6 : 12, far ? 4 : 7)
    b.glow = 0
    finial(b, 0, 107, 0, 0.8)
  })
}

/** Big red timbers under the end of the roof ramp. */
function brackets(stage: Stage) {
  for (const [s, deep] of [
    [936, 9],
    [944, 6],
  ]) {
    const at = stage.onRoad(s)
    stage.stand(at, (b) => {
      for (const x of [-5, 5]) {
        b.tube(RED, x, -1.4, -4, 0.7, x * 0.6, -deep - 4, 12, 0.7, 6)
        b.box(GOLD, x, -1.7, -4, 1.8, 0.5, 1.8)
      }
    })
  }
}

/** A great gate where the road drives in below the tower. */
function door(stage: Stage) {
  const s = 500
  const p = stage.sample(s)
  const l = reach(p, -1) + 1
  const r = reach(p, 1) + 1
  stage.stand(stage.onRoad(s), (b, far) => {
    const mid = (r - l) / 2
    const wide = l + r
    for (const x of [-l, r]) {
      b.tube(RED, x, -1.4, 0, 0.95, x, 9.4, 0, 0.8, far ? 5 : 9, false)
      if (far) continue
      b.box('#3a2430', x, 0.2, 0, 2.3, 1.6, 2.3)
      b.box(GOLD, x, 7.7, 0, 2, 0.4, 2)
    }
    b.box(RED, mid, 8.6, 0, wide + 3.4, 0.9, 1.1)
    b.box(INK, mid, 7, 0, wide - 1, 1.7, 0.5)
    // A curved gable of copper.
    const n = far ? 4 : 10
    const half = wide / 2 + 3.6
    const yAt = (u: number) =>
      9.6 + 3.4 * Math.exp(-((u * 2.1) ** 2)) + 0.8 * u ** 4
    for (let i = 0; i < n; i++) {
      const u0 = -1 + (2 * i) / n
      const u1 = -1 + (2 * (i + 1)) / n
      const [x0, y0, x1, y1] = [
        mid + u0 * half,
        yAt(u0),
        mid + u1 * half,
        yAt(u1),
      ]
      b.box(
        COPPER[i % 3],
        (x0 + x1) / 2,
        (y0 + y1) / 2,
        0,
        Math.hypot(x1 - x0, y1 - y0) + 0.12,
        0.5,
        5,
        { z: Math.atan2(y1 - y0, x1 - x0) },
      )
      if (!far)
        b.box(
          GOLD,
          (x0 + x1) / 2,
          (y0 + y1) / 2 - 0.1,
          2.55,
          Math.hypot(x1 - x0, y1 - y0) + 0.12,
          0.62,
          0.24,
          { z: Math.atan2(y1 - y0, x1 - x0) },
        )
    }
    finial(b, mid, 13, 0, 0.7)
    for (const x of [-l + 2, r - 2])
      lantern(b, far, x, 6, 0.4, 1.1, LANTERN[0], 1.5)
  })
}

export function pagoda(stage: Stage) {
  climb(stage)
  base(stage)
  crown(stage)
  brackets(stage)
  door(stage)
  // Its shadow falls over the streets beside it.
  const c = tower(stage)
  stage.land.cast(c.x, c.z, 44, 10, 0.4)
  void hash
}
