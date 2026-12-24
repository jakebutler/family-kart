import * as T from 'three'
import { JAPANTOWN } from '../../../../gp/courses/francisco'
import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import { type Bag, ease, hash, KIND } from '../../mesh'
import { ball, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import type { Act } from '../../theme'
import { finial, lantern, type Rib, round, strip, tower } from './draw'
import { wave } from './market'
import {
  COPPER,
  CREAM,
  DEEP,
  GOLD,
  INK,
  LANTERN,
  PATINA,
  RED,
  STONE,
} from './palette'
import {
  events,
  furnish,
  NICHE,
  roomAt,
  type Storey,
  storeyAt,
} from './storeys'

const {
  spiral: [FOOT, CROWN],
  lip: LIP,
} = JAPANTOWN
/** Radius of the lit tower that the gallery winds round. */
const CORE = 22.6
/** Metres from the floor to the ceiling of a room, and on up to its roof. */
const CEILING = 9.4
const SLAB = 1.1
/** Little daylight comes in under the roofs: walls and ceilings bring some. */
const UNDER = 0.16

/** Edge of the floor on either side. The tower stands on the right. */
const L = (p: GpSample) => -reach(p, -1)
const R = (p: GpSample) => reach(p, 1)

/** The floor's edges, its little eave outside, and the rafters below it. */
function floorOf(p: GpSample, k: number): Rib[] {
  const l = L(p)
  const r = R(p)
  const rafter = k % 2 ? DEEP : '#c4553b'
  const inner = p.s > CROWN - 2 ? r + 0.7 : r + 4
  return [
    [inner, 0, RED],
    [inner, -SLAB, rafter, KIND.wood, UNDER],
    [l - 2.6, -SLAB - 0.5, GOLD],
    [l - 2.7, -SLAB - 0.1, COPPER[k % 3], KIND.tile],
    [l - 0.7, -0.5, RED],
    [l - 0.7, 0, GOLD],
    [l, 0, GOLD],
  ]
}

/** How much of a room stands at a station: 0 on a balcony, 1 well inside. */
function within(s: number) {
  const room = roomAt(s)
  if (!room) return 0
  return Math.min(
    ease(room[0], room[0] + 9, s),
    1 - ease(room[1] - 9, room[1], s),
  )
}

/**
 * The roof of a room seen across the road, from its eave over the rail to the
 * tower. Both ends sweep up, as on a temple.
 */
function roofOf(p: GpSample, k: number): Rib[] {
  const l = L(p)
  const r = R(p)
  const lift = (1 - within(p.s)) ** 2 * 2.6
  const y = CEILING + lift
  const tile = COPPER[k % 3]
  const out = l - 4.6 - lift * 0.5
  return [
    // Over the top, from the eave to the tower.
    [out, y - 0.9 + lift * 0.3, GOLD],
    [out, y - 0.3 + lift * 0.3, tile, KIND.roof],
    [l - 1.8, y + 0.3, tile, KIND.roof],
    [l + 3, y + 1.7, COPPER[(k + 1) % 3], KIND.roof],
    [r - 2, y + 4, COPPER[(k + 1) % 3], KIND.roof],
    [r + 3.9, y + 7.4, PATINA],
  ]
}
function ceilingOf(p: GpSample, k: number, f: Storey): Rib[] {
  const l = L(p)
  const r = R(p)
  const lift = (1 - within(p.s)) ** 2 * 2.6
  const y = CEILING + lift
  // From the tower back to the eave it faces down.
  return [
    [r + 0.2, y, f.rafters[k % 2], KIND.wood, UNDER],
    [l, y - 0.1, f.rafters[k % 2], KIND.wood, UNDER],
    [l - 4.6 - lift * 0.5, y - 0.9 + lift * 0.3, GOLD],
  ]
}

/** The wall between road and tower, with niches at its foot. It faces left. */
function wallOf(p: GpSample, k: number, f: Storey): Rib[] {
  const r = R(p)
  const { deep, high } = NICHE
  const inside = roomAt(p.s) !== null
  const top = inside ? CEILING + 0.2 : 7.6
  const back = k % 2 ? f.back : (f.panel ?? f.back)
  return [
    [r, 0, f.mat, KIND.wood, UNDER * 0.6],
    [r + deep, 0, back, KIND.plain, UNDER],
    [r + deep, high, f.wood],
    [r, high, f.wall, KIND.stucco, UNDER],
    [r, 6, GOLD],
    [r, 6.2, f.band, KIND.plain, UNDER],
    [r, 7.3, GOLD],
    [r, 7.6, f.wall, KIND.stucco, UNDER],
    [r, top, f.wood],
  ]
}

/** Pillar and brackets of one bay, and what its niche holds. +z is the road. */
function bay(b: Bag, far: boolean, n: number, f: Storey, tall: number) {
  const wide = 6.1
  const post = f.key === 'cats' || f.key === 'drums' ? RED : f.wood
  b.glow = 0.1
  b.kind = KIND.wood
  b.tube(
    post,
    -wide / 2,
    0,
    0.1,
    0.44,
    -wide / 2,
    tall,
    0.1,
    0.4,
    far ? 4 : 12,
    false,
  )
  b.kind = KIND.plain
  b.glow = 0
  if (!far) {
    b.kind = KIND.gloss
    for (const y of [0.9, 5.5]) b.box(GOLD, -wide / 2, y, 0.1, 1, 0.24, 1)
    b.kind = KIND.wood
    // Brackets like hands that hold up the ceiling.
    for (const [y, w, d] of [
      [tall - 1.5, 1.4, 1.1],
      [tall - 0.95, 2.4, 1.9],
      [tall - 0.4, 3.4, 2.7],
    ])
      b.box(
        f.rafters[y > tall - 1 ? 0 : 1],
        -wide / 2,
        y,
        d / 2 - 0.3,
        w,
        0.42,
        d,
      )
    b.kind = KIND.plain
    for (const x of [-1.6, 0.1, 1.8]) {
      b.box(f.crest, x, 6.75, 0.05, 0.62, 0.62, 0.12, { z: Math.PI / 4 })
      b.box(f.band, x, 6.75, 0.1, 0.28, 0.28, 0.1, { z: Math.PI / 4 })
    }
  }
  furnish(b, far, n, f)
}

/** Floors, roofs and walls of the climb. */
function* climb(stage: Stage) {
  const { samples } = stage.track
  const { plot } = stage
  for (let i = FOOT / 2 - 2; i * 2 < LIP; i += 2) {
    if (i % 20 === 0) yield 'climb'
    const p = samples[i]
    const q = samples[Math.min(i + 2, Math.floor(LIP / 2))]
    const [near, far] = plot.at(p.s)
    const k = Math.floor(i / 2)
    const both = (one: (s: GpSample) => Rib[]) => {
      strip(near, p, q, one(p), one(q))
      strip(far, p, q, one(p), one(q))
    }
    // The strip runs from the tower outwards, so it is drawn the other way.
    both((s) => floorOf(s, k))
    if (p.s >= CROWN) continue
    const f = storeyAt(p.s)
    const mid = p.s + 2
    if (p.s > FOOT + 2) both((s) => wallOf(s, k, f))
    if (!roomAt(mid)) continue
    both((s) => roofOf(s, k))
    both((s) => ceilingOf(s, k, f))
    // The gilded edge of the eave, thicker than a sheet of paper.
    const lip = (s: GpSample): Rib[] => {
      const lift = (1 - within(s.s)) ** 2 * 2.6
      const x = L(s) - 4.6 - lift * 0.5
      const y = CEILING + lift * 1.3
      return [
        [x - 0.25, y - 1.1, GOLD, KIND.gloss, 0.08],
        [x - 0.3, y - 0.2, GOLD, KIND.gloss, 0.08],
        [x + 0.35, y - 0.1, GOLD],
      ]
    }
    both(lip)
  }
  let n = 0
  for (let s = FOOT + 8; s < CROWN - 4; s += 8, n++) {
    if (n % 4 === 0) yield 'bays'
    const p = stage.sample(s)
    const f = storeyAt(s)
    const inside = roomAt(s) !== null
    const k = n
    stage.stand(stage.site(s, R(p), p.y), (b, far) =>
      bay(b, far, k, f, inside ? CEILING : 7.6),
    )
    if (!inside) continue
    // Pillars by the rail hold up the eave.
    stage.stand(stage.onRoad(s, L(p) - 0.5), (b, far) => {
      const top = CEILING - 0.2 + (1 - within(s)) ** 2 * 2.6
      b.kind = KIND.wood
      b.glow = 0.05
      b.tube(
        f.key === 'drums' || f.key === 'cats' ? RED : f.wood,
        0,
        -0.4,
        0,
        0.34,
        0,
        top,
        0,
        0.3,
        far ? 4 : 12,
        false,
      )
      b.glow = 0
      if (!far) {
        b.box(f.rafters[0], 0, top - 0.9, 0, 0.5, 0.42, 3.2)
        b.box(f.rafters[1], 0.9, top - 0.45, 0, 3.4, 0.42, 0.5)
        b.kind = KIND.gloss
        b.box(GOLD, 0, 1.6, 0, 0.8, 0.2, 0.8)
      }
      b.kind = KIND.plain
    })
    // Lanterns under the eave glow for the whole town.
    stage.stand(stage.onRoad(s + 4, L(p) - 2.6), (b, far) => {
      b.sway = 0.08
      b.phase = hash(s)
      lantern(b, far, 0, CEILING - 1.2, 0, 0.62, f.lanterns[k % 2], 1.5)
      b.sway = 0
      b.phase = 0
    })
    if (n % 2 === 0)
      stage.lamp(stage.onRoad(s + 2, n % 4 ? 2 : -3), f.light, 17, 1.6, 6)
  }
}

type Below = { y: number } | 'road' | null
/** What lies under a place in the tower: a lower roof, a road or the ground. */
function below(stage: Stage, x: number, z: number, y: number): Below {
  let out: Below = null
  for (let s = 400; s < LIP; s += 4) {
    const p = stage.sample(s)
    if (p.y > y - 9) continue
    const d = Math.hypot(p.x - x, p.z - z)
    if (d > reach(p, 1) + 5) continue
    if (s < FOOT + 10) return 'road'
    out = { y: p.y + CEILING + 3 }
  }
  return out
}

/** Red timbers, storey over storey, as under a temple on a mountainside. */
function* stilts(stage: Stage) {
  for (let s = FOOT + 14, n = 0; s < LIP - 6; s += 9, n++) {
    if (n % 5 === 0) yield 'stilts'
    const p = stage.sample(s)
    const q = stage.sample(s + 9)
    for (const lat of [L(p) + 0.2, -1]) {
      const x = p.x - p.nx * lat
      const z = p.z - p.nz * lat
      const low = below(stage, x, z, p.y)
      if (low === 'road') continue
      const foot = low ? low.y : stage.land.height(x, z) - 1
      const top = p.y - SLAB - 0.2
      if (top - foot < 2) continue
      stage.stand({ x, y: 0, z, yaw: p.yaw, s, p }, (b, far) => {
        b.kind = KIND.wood
        b.tube(RED, 0, foot, 0, 0.55, 0, top, 0, 0.42, far ? 4 : 10, false)
        const long = Math.hypot(q.x - p.x, q.z - p.z) * (lat < -2 ? 1.22 : 1)
        for (let y = top - 1.2, k = 0; y > foot + 1.5; y -= 5, k++) {
          b.box(k % 2 ? DEEP : '#c4553b', 0, y, -long / 2, 0.42, 0.5, long, {
            y: 0.13,
          })
          if (far) continue
          if (lat < -2) b.box(DEEP, 3.4, y - 0.7, 0, 7.6, 0.44, 0.42)
          b.kind = KIND.gloss
          b.box(GOLD, 0, y, 0.44, 0.7, 0.3, 0.12)
          b.kind = KIND.wood
        }
        b.kind = KIND.stucco
        if (!low) b.box(STONE[1], 0, foot + 0.8, 0, 2.2, 1.8, 2.2)
        b.kind = KIND.plain
      })
    }
  }
}

/** Bearings at which a storey of the gallery passes a height of the tower. */
function crossed(stage: Stage, c: { x: number; z: number }) {
  const list: [turn: number, y: number][] = []
  for (let s = FOOT; s < CROWN; s += 4) {
    const p = stage.sample(s)
    list.push([Math.atan2(p.x - c.x, p.z - c.z), p.y])
  }
  // `under` metres below the road it has to end, or it would stick out there.
  return (turn: number, y: number, under = 2.4) =>
    list.some(([a, h]) => {
      const d = Math.abs(((a - turn + Math.PI * 3) % (Math.PI * 2)) - Math.PI)
      return d < 0.2 && y > h - under && y < h + CEILING + 8.4
    })
}

/** The tower in the middle, storey over storey of lit windows. */
function* core(stage: Stage) {
  const c = tower(stage)
  const at = { x: c.x, y: 0, z: c.z, yaw: 0, s: 640, p: stage.sample(640) }
  const hidden = crossed(stage, c)
  const TOPS = 66
  stage.stand(at, (b, far) => {
    b.kind = KIND.stucco
    b.glow = 0.05
    lathe(
      b,
      CREAM,
      0,
      4,
      0,
      [
        [CORE, 0],
        [CORE, TOPS - 4],
      ],
      far ? 20 : 48,
    )
    b.glow = 0
    b.kind = KIND.plain
  })
  yield 'core'
  const SIDES = 20
  for (let y = 9; y < TOPS - 3; y += 6.2) {
    yield 'windows'
    stage.stand(at, (b, far) => {
      round(SIDES, (sin, cos, k, turn) => {
        if (hidden(turn, y + 1)) return
        const half = Math.PI / SIDES
        if (hidden(turn + half * 2, y + 1)) return
        const [s2, c2] = [Math.sin(turn + half), Math.cos(turn + half)]
        // A red pillar, a window with a lattice, and a band of brackets.
        b.kind = KIND.wood
        b.box(
          RED,
          sin * (CORE + 0.1),
          y + 1.8,
          cos * (CORE + 0.1),
          0.8,
          5.4,
          0.8,
          { y: turn },
        )
        b.kind = KIND.room
        b.box(
          '#ffdc9a',
          s2 * (CORE + 0.02),
          y + 1.7,
          c2 * (CORE + 0.02),
          4.6,
          3.1,
          0.3,
          { y: turn + half },
        )
        b.kind = KIND.wood
        if (!far) {
          for (const o of [-1.5, 0, 1.5])
            b.box(
              '#5b3226',
              s2 * (CORE + 0.2) + c2 * o,
              y + 1.7,
              c2 * (CORE + 0.2) - s2 * o,
              0.14,
              3.1,
              0.2,
              { y: turn + half },
            )
          for (const v of [0.2, 1.7, 3.2])
            b.box(
              '#5b3226',
              s2 * (CORE + 0.2),
              y + v,
              c2 * (CORE + 0.2),
              4.9,
              0.16,
              0.2,
              { y: turn + half },
            )
        }
        b.box(
          DEEP,
          s2 * (CORE + 0.3),
          y + 4.5,
          c2 * (CORE + 0.3),
          7.3,
          0.5,
          1,
          { y: turn + half },
        )
        // A small eave of copper over the window, where there is room for it.
        if (hidden(turn, y + 1, 9) || hidden(turn + half * 2, y + 1, 9)) return
        b.kind = KIND.roof
        b.box(
          COPPER[k % 3],
          s2 * (CORE + 1.5),
          y + 5.2,
          c2 * (CORE + 1.5),
          7.7,
          0.24,
          3.4,
          { x: 0.36, y: turn + half },
        )
        b.kind = KIND.gloss
        b.box(GOLD, s2 * (CORE + 3), y + 4.62, c2 * (CORE + 3), 8, 0.26, 0.22, {
          y: turn + half,
        })
        b.kind = KIND.plain
      })
    })
  }
}

/** The classic roofs above the last floor, and the spire with its gold rings. */
function* crown(stage: Stage) {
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
    const sides = far ? 20 : 48
    // The eave sweeps up at eight corners.
    const up = (k: number) =>
      Math.abs(Math.cos((k / sides) * Math.PI * 8)) ** 6 * wide * 0.06
    const ring = (r: number, h: number, k: number, lift = 0) => {
      const a = (k / sides) * Math.PI * 2
      const w = r + up(k) * lift * 0.8
      return [Math.sin(a) * w, y + h + up(k) * lift, Math.cos(a) * w] as const
    }
    const band = (
      from: [number, number, number],
      to: [number, number, number],
      paint: (k: number) => string,
      kind: number,
      glow = 0,
    ) => {
      b.kind = kind
      b.glow = glow
      for (let k = 0; k < sides; k++)
        b.geo(
          quadOf([
            ring(from[0], from[1], k, from[2]),
            ring(from[0], from[1], k + 1, from[2]),
            ring(to[0], to[1], k, to[2]),
            ring(to[0], to[1], k + 1, to[2]),
          ]),
          paint(k),
        )
      b.glow = 0
    }
    band(
      [wide, 0, 1],
      [core, -0.6, 0],
      (k) => (k % 2 ? DEEP : '#c4553b'),
      KIND.wood,
      0.1,
    )
    band([wide + 0.3, 0.8, 1], [wide, 0, 1], () => GOLD, KIND.gloss, 0.06)
    const mid = (wide + next) / 2 - wide * 0.06
    band(
      [mid, high * 0.36 + 0.4, 0.2],
      [wide + 0.3, 0.8, 1],
      (k) => COPPER[k % 3],
      KIND.roof,
    )
    band(
      [next, high, 0],
      [mid, high * 0.36 + 0.4, 0.2],
      (k) => COPPER[(k + 1) % 3],
      KIND.roof,
    )
    b.kind = KIND.plain
    if (far) return
    round(8, (sin, cos, k) => {
      // Ridges run to the corners, with a bell at the end of each.
      const lift = wide * 0.06
      b.kind = KIND.gloss
      b.tube(
        PATINA,
        sin * next,
        y + high + 0.2,
        cos * next,
        0.42,
        sin * mid,
        y + high * 0.4 + 1,
        cos * mid,
        0.42,
        8,
      )
      b.tube(
        PATINA,
        sin * mid,
        y + high * 0.4 + 1,
        cos * mid,
        0.42,
        sin * (wide + lift),
        y + 1.2 + lift,
        cos * (wide + lift),
        0.36,
        8,
      )
      ball(
        b,
        GOLD,
        sin * (wide + lift + 0.3),
        y + 1.6 + lift,
        cos * (wide + lift + 0.3),
        0.7,
        0.7,
        10,
        6,
      )
      b.sway = 0.1
      b.phase = hash(k)
      lathe(
        b,
        GOLD,
        sin * (wide + lift - 0.3),
        y - 1.6 + lift,
        cos * (wide + lift - 0.3),
        [
          [0.7, 0],
          [0.55, 0.9],
          [0.2, 1.3],
          [0, 1.4],
        ],
        12,
      )
      b.sway = 0
      b.phase = 0
      b.kind = KIND.plain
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
    b.kind = KIND.stucco
    lathe(
      b,
      CREAM,
      0,
      y0,
      0,
      [
        [r, 0],
        [r, h],
      ],
      far ? 16 : posts * 3,
    )
    b.kind = KIND.plain
    round(posts, (sin, cos, _k, turn) => {
      b.kind = KIND.wood
      b.tube(
        RED,
        sin * r,
        y0,
        cos * r,
        0.56,
        sin * r,
        y1,
        cos * r,
        0.5,
        far ? 4 : 10,
        false,
      )
      const half = Math.PI / posts
      const [s2, c2] = [Math.sin(turn + half), Math.cos(turn + half)]
      const w = r * half * 1.5
      b.kind = KIND.room
      b.box('#ffdc9a', s2 * r, y0 + h * 0.46, c2 * r, w, h * 0.52, 0.4, {
        y: turn + half,
      })
      b.kind = KIND.wood
      if (!far)
        for (const o of [-0.25, 0.25])
          b.box(
            '#5b3226',
            s2 * (r + 0.24) + c2 * o * w,
            y0 + h * 0.46,
            c2 * (r + 0.24) - s2 * o * w,
            0.16,
            h * 0.52,
            0.2,
            { y: turn + half },
          )
      b.kind = KIND.plain
    })
    if (far) return
    // A balcony with a gilded rail.
    b.kind = KIND.wood
    lathe(
      b,
      (j) => (j === 1 ? GOLD : DEEP),
      0,
      y0 + 0.4,
      0,
      [
        [r + 2.2, 0],
        [r + 2.2, 0.9],
        [r + 2.2, 1.15],
        [r + 1.9, 1.15],
      ],
      posts * 3,
    )
    b.kind = KIND.plain
  }
  const at = { x: c.x, y: 0, z: c.z, yaw: 0, s: 780, p: stage.sample(780) }
  for (const [y, core, wide, next, high, r, top] of [
    [66, CORE, 30, 17.4, 6.6, 16.6, 79],
    [79, 16.6, 23.5, 11.6, 5.6, 11, 90.6],
    [90.6, 11, 17, 4.6, 5.4, 0, 0],
  ]) {
    stage.stand(at, (b, far) => {
      canopy(b, far, y, core, wide, next, high)
      if (r) drum(b, far, r, y + high - 0.4, top - 0.4, r > 14 ? 16 : 12)
    })
    yield 'canopy'
  }
  stage.stand(at, (b, far) => {
    // The spire: nine rings and a golden ball.
    b.kind = KIND.gloss
    lathe(
      b,
      (j) => (j < 2 ? CREAM : GOLD),
      0,
      95.6,
      0,
      [
        [5, 0],
        [4.2, 1.6],
        [2.1, 2.6],
        [1.2, 4],
        [0.6, 22],
      ],
      far ? 8 : 20,
    )
    for (let k = 0; k < 9; k++) {
      const r = 3.1 - k * 0.22
      lathe(
        b,
        k % 2 ? GOLD : '#ffe08a',
        0,
        100.4 + k * 1.5,
        0,
        [
          [r * 0.4, 0],
          [r, 0.3],
          [r, 0.62],
          [r * 0.4, 0.9],
        ],
        far ? 8 : 24,
      )
    }
    b.glow = 0.3
    ball(b, GOLD, 0, 116.6, 0, 2, 2, far ? 8 : 22, far ? 5 : 14)
    b.glow = 0
    b.kind = KIND.plain
    finial(b, 0, 118.4, 0, 0.7)
  })
}

/** Two triangles that face their front. Corners: a b above, c d below. */
function quadOf(p: readonly (readonly [number, number, number])[]) {
  const g = new T.BufferGeometry()
  const [a, b, c, d] = p
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([a, c, b, b, c, d].flat() as number[], 3),
  )
  g.computeVertexNormals()
  return g
}

/** The roof where everybody leaps: a runway of copper with a great drum. */
function runway(stage: Stage) {
  for (const [s, deep] of [
    [LIP - 14, 7],
    [LIP - 6, 4],
  ])
    stage.stand(stage.onRoad(s), (b, far) => {
      b.kind = KIND.wood
      for (const x of [-6, 6]) {
        b.tube(RED, x, -1.4, -2, 0.7, x * 0.8, -deep - 6, 12, 0.6, far ? 5 : 12)
        b.kind = KIND.gloss
        b.box(GOLD, x, -1.7, -2, 1.8, 0.5, 1.8)
        b.kind = KIND.wood
      }
      b.kind = KIND.plain
    })
}

/** A great gate where the road drives in below the tower. */
function door(stage: Stage) {
  const s = FOOT + 2
  const at = stage.onRoad(s)
  const l = reach(at.p, -1) + 1
  const r = reach(at.p, 1) + 1
  const mid = (r - l) / 2
  stage.stand(at, (b, far) => {
    const wide = l + r
    for (const x of [-l, r]) {
      b.kind = KIND.wood
      b.tube(RED, x, -1.4, 0, 0.95, x, 9.4, 0, 0.8, far ? 6 : 16, false)
      if (far) continue
      b.kind = KIND.gloss
      b.box('#3a2430', x, 0.2, 0, 2.3, 1.6, 2.3)
      b.box(GOLD, x, 7.7, 0, 2, 0.4, 2)
    }
    b.kind = KIND.wood
    b.box(RED, mid, 8.6, 0, wide + 3.4, 0.9, 1.1)
    b.box(INK, mid, 7, 0, wide - 1, 1.7, 0.5)
    // A curved gable of copper.
    const n = far ? 5 : 16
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
      const long = Math.hypot(x1 - x0, y1 - y0) + 0.12
      const z = Math.atan2(y1 - y0, x1 - x0)
      b.kind = KIND.roof
      b.box(COPPER[i % 3], (x0 + x1) / 2, (y0 + y1) / 2, 0, long, 0.5, 5, { z })
      b.kind = KIND.gloss
      if (!far)
        b.box(
          GOLD,
          (x0 + x1) / 2,
          (y0 + y1) / 2 - 0.1,
          2.55,
          long,
          0.62,
          0.24,
          { z },
        )
    }
    b.kind = KIND.plain
    finial(b, mid, 13, 0, 0.7)
    for (const x of [-l + 2, r - 2])
      lantern(b, far, x, 6, 0.4, 1.1, LANTERN[0], 1.5)
  })
  const { p } = at
  stage.signs.add(
    'NO ELEVATOR. JUST GAS.',
    { back: INK, edge: GOLD, ink: CREAM, lit: true },
    p.x - p.nx * mid - Math.sin(p.yaw) * 0.32,
    p.y + 7,
    p.z - p.nz * mid + Math.cos(p.yaw) * 0.32,
    p.yaw,
    9.4,
    1.6,
    false,
  )
}

/** A framed picture on the bare wall beside the gate, lit from below. */
function mural(stage: Stage) {
  const c = tower(stage)
  const from = stage.sample(462)
  const a = Math.atan2(from.x - c.x, from.z - c.z)
  const out = CORE + 0.95
  const y = stage.sample(FOOT + 4).y + 8.4
  const at = { x: c.x + Math.sin(a) * out, z: c.z + Math.cos(a) * out }
  const yaw = Math.atan2(-Math.sin(a), Math.cos(a))
  stage.stand({ ...at, y, yaw, s: FOOT, p: stage.sample(FOOT) }, (b, far) => {
    b.kind = KIND.gloss
    b.box('#3a2430', 0, 0, -0.3, 13.6, 9.4, 0.5)
    if (far) return
    for (const v of [-4.55, 4.55]) b.box(GOLD, 0, v, 0, 13.6, 0.3, 0.3)
    for (const u of [-6.65, 6.65]) b.box(GOLD, u, 0, 0, 0.3, 9.4, 0.3)
    b.kind = KIND.plain
    for (const u of [-4.4, 0, 4.4])
      lantern(b, far, u, 6.2, 0.6, 0.62, LANTERN[0], 1.2)
  })
  stage.signs.picture('festival wave', 2, wave, at.x, y, at.z, yaw, 13, 8.8, {
    lit: true,
  })
}

/** Its shadow falls over the streets beside it. */
function shadow(stage: Stage) {
  const c = tower(stage)
  stage.land.cast(c.x, c.z, 44, 10, 0.4)
}

export const pagoda: Act = [
  climb,
  stilts,
  core,
  crown,
  runway,
  door,
  mural,
  events,
  shadow,
]
