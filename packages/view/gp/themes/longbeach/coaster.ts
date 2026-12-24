import { BAIL, LIFT, RIDE, TOP } from '../../../../gp/courses/longbeach'
import {
  blankFrame,
  frameOf,
  type GpFrame,
  sampleAt,
} from '../../../../gp/track'
import type { GpSample, GpTrack } from '../../../../gp/types'
import { reach } from '../../land'
import { type MagLook, onMag } from '../../mag'
import { type Bag, clamp, ease } from '../../mesh'
import { ball, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import {
  bar,
  BUTTER,
  CORAL,
  CREAM,
  letters,
  MAT,
  NAVY,
  type P3,
  PINK,
  spot,
  TURQ,
  WHITE,
} from './kit'
import { bands } from './ribbon'
import { globe } from './bulbs'
import { type Bent, bulb, lattice, type Room, trough } from './timber'

/**
 * The Cyclone Racer: a wooden coaster with karts on one track and a train on
 * the other. Its road is a mag road from the top of the lift to the ship.
 */

const STEEL = '#c9d2da'
const TIMBER = '#f7efe0'
const DIM = '#e2d6c1'

/** Where Jojo's mouth is: the middle of the straight part of the dive. */
export const YAWN = Math.round((RIDE.fall + RIDE.out) / 2)
export const YAWN_SIZE = 18

/** How the road of the coaster is painted, part by part. */
export function cycloneLook(): MagLook {
  const tongue = (s: number) =>
    s > YAWN - YAWN_SIZE * 0.44 && s < YAWN + YAWN_SIZE * 0.44
  return {
    kind: MAT.wood,
    cell: 1,
    row: 2,
    paint: ({ p, u, row, col, d }) => {
      const s = TOP + d
      const rail = Math.abs(Math.abs(u) - 0.5) < 0.075
      if (tongue(s)) return Math.abs(u) < 0.1 ? '#cf5a72' : '#ee7f90'
      if (s >= RIDE.bowl + 8 && s < RIDE.run - 8) {
        // A bowling alley: pale maple and a gutter. ribbon.ts has the arrows.
        if (Math.abs(u) > 0.9) return '#6d4730'
        return ['#d6a670', '#cf9d66', '#ddb17c'][(col * 7 + (row >> 2)) % 3]
      }
      // A barber's pole, for the hair's sake. ribbon.ts has the stripes.
      if (s >= RIDE.run + 14 && s < RIDE.end - 4)
        return ['#fbf3e4', '#f6ecda'][(row + col) % 2]
      if (rail) return '#7d8893'
      if (s >= RIDE.loop - 2 && s < RIDE.gap) {
        return ['#b06d3e', '#a76437', '#ba7748'][p.i % 3]
      }
      if (Math.abs(u) > 0.86) return CORAL
      return ['#b97b4a', '#ae7141', '#c38655'][(row * 5 + col) % 3]
    },
    glow: ({ d }) => (tongue(TOP + d) ? 0.12 : 0),
    back: ({ row }) => (row % 2 ? '#e9dcc6' : '#d8c8ae'),
    backKind: MAT.wood,
    thick: 0.5,
    rim: (p, _side, d) => {
      const s = TOP + d
      if (tongue(s)) return []
      const wide = s > RIDE.bowl && s < RIDE.run
      return [
        { y0: -0.5, y1: 0.24, thick: 0.34, color: wide ? TURQ : CORAL },
        { y0: 0.98, y1: 1.14, thick: 0.2, color: p.i % 8 < 4 ? WHITE : CORAL },
        { y0: 0.58, y1: 0.68, thick: 0.1, color: WHITE },
      ]
    },
    ribs: {
      every: 4,
      color: () => '#8f5a35',
      wide: 0.34,
      out: 0.3,
    },
  }
}

/**
 * Is there room for a post here, between every road that passes? The posts
 * carry the road from `s0` to `s1`, which is not in their way.
 */
function roomIn(
  track: GpTrack,
  twin: readonly GpFrame[],
  s0 = 0,
  s1 = 0,
): Room {
  return (x, z, y0, y1) => {
    for (let i = 0; i < track.samples.length; i += 2) {
      const p = track.samples[i]
      if (p.pipe || (p.s > s0 - 9 && p.s < s1 + 9)) continue
      const h = Math.hypot(p.nx, p.nz)
      const dx = x - p.x
      const dz = z - p.z
      if (dx * dx + dz * dz > 400) continue
      const lat = -(dx * p.nx + dz * p.nz) / (h || 1)
      const side = lat < 0 ? -1 : 1
      const wide = Math.max(reach(p, side) * Math.max(h, 0.35), 1) + 0.7
      if (Math.hypot(dx, dz) > Math.hypot(wide, 2.4) || Math.abs(lat) > wide)
        continue
      const tilt = Math.abs(p.ny) * reach(p, side)
      const [low, high] =
        p.tz * p.nx - p.tx * p.nz < 0
          ? [p.y - 6, p.y + 1]
          : [p.y - tilt - 0.8, p.y + tilt + 6.5]
      if (y1 > low && y0 < high) return false
    }
    for (const q of twin) {
      // Its own posts end just below it.
      if (q.y > y1 - 3 || Math.hypot(x - q.x, z - q.z) > 2.6) continue
      if (y0 < q.y + 3.4) return false
    }
    return true
  }
}

const bentAt = (p: GpSample, s: number): Bent => {
  const h = Math.hypot(p.nx, p.nz) || 1
  return {
    s,
    x: p.x,
    y: p.y - 0.5,
    z: p.z,
    rx: -p.nx / h,
    rz: -p.nz / h,
    l: reach(p, -1) * h,
    r: reach(p, 1) * h,
    tilt: -p.ny / h,
  }
}

// ------------------------------------------------------- the train's own track

/** Metres to the left of the karts' road, and how far it moves in the loop. */
const ASIDE = 17
const AWAY = 27

export type Twin = {
  spots: GpFrame[]
  /** Metres along it at each spot. */
  far: Float64Array
  length: number
  /** Seconds at each spot, with a chain, hills and brakes. */
  when: Float64Array
  period: number
}
const twins = new WeakMap<GpTrack, Twin>()

/**
 * The other track. It runs beside the road where that is a ride, and goes home
 * across the street and under the corkscrew.
 */
export function twinOf(track: GpTrack): Twin {
  const known = twins.get(track)
  if (known) return known
  const knots: { at: P3; up: P3 }[] = []
  const add = (at: P3, up: P3 = [0, 1, 0]) => knots.push({ at, up })
  // Home and the chain lift: x east, height, and z south.
  add([-24, 6, -87])
  add([-30, 4.6, -98])
  add([-26, 4.4, -109])
  add([-19, 5, -114])
  add([-ASIDE, 8.4, -119])
  add([-ASIDE, 19, -136])
  add([-ASIDE, 29.4, -152])
  for (let s = TOP + 6; s < RIDE.run + 14; s += 3.2) {
    const p = sampleAt(track, s, {} as GpSample)
    const f = frameOf(p, 0, 0, blankFrame())
    // The road's right, laid level.
    const h = Math.hypot(p.nx, p.nz) || 1
    const [rx, rz] = [-p.nx / h, -p.nz / h]
    const loop = ease(RIDE.loop, RIDE.gap, s)
    const back = ease(RIDE.bowl + 10, RIDE.run, s)
    const lat = -ASIDE - AWAY * loop * (1 - back)
    const inside = s > RIDE.loop - 4 && s < RIDE.gap
    // In the bowl the train leans less than the karts do.
    const k = inside ? 1 : 0.55
    const rise = s > RIDE.bowl ? 1.5 : 0.4
    add(
      [p.x + rx * lat, p.y + rise, p.z + rz * lat],
      [f.ux * k, f.uy * k + (1 - k), f.uz * k],
    )
  }
  add([36, 16.6, -83])
  add([14, 16, -83])
  add([-8, 13.6, -83])
  const n = knots.length
  const at = (i: number) => knots[((i % n) + n) % n]
  const curve = (i: number, u: number, key: 'at' | 'up'): P3 => {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => at(i + k)[key])
    return [0, 1, 2].map(
      (k) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * u +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u),
    ) as unknown as P3
  }
  const pts: { p: P3; up: P3 }[] = []
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i).at, at(i + 1).at]
    const cuts = Math.max(
      2,
      Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.9),
    )
    for (let k = 0; k < cuts; k++)
      pts.push({ p: curve(i, k / cuts, 'at'), up: curve(i, k / cuts, 'up') })
  }
  const m = pts.length
  const spots: GpFrame[] = pts.map(({ p, up }, i) => {
    const a = pts[(i - 1 + m) % m].p
    const b = pts[(i + 1) % m].p
    let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const l = Math.hypot(t[0], t[1], t[2]) || 1
    t = t.map((v) => v / l)
    // Upright to the way it goes.
    const k = up[0] * t[0] + up[1] * t[1] + up[2] * t[2]
    let u = [up[0] - t[0] * k, up[1] - t[1] * k, up[2] - t[2] * k]
    const h = Math.hypot(u[0], u[1], u[2]) || 1
    u = u.map((v) => v / h)
    return {
      ...blankFrame(),
      x: p[0],
      y: p[1],
      z: p[2],
      ux: u[0],
      uy: u[1],
      uz: u[2],
      fx: t[0],
      fy: t[1],
      fz: t[2],
      rx: t[1] * u[2] - t[2] * u[1],
      ry: t[2] * u[0] - t[0] * u[2],
      rz: t[0] * u[1] - t[1] * u[0],
    }
  })
  const far = new Float64Array(m + 1)
  const when = new Float64Array(m + 1)
  for (let i = 0; i < m; i++) {
    const [a, b] = [spots[i], spots[(i + 1) % m]]
    const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
    far[i + 1] = far[i] + d
    // The chain pulls it up; after that it falls, less what the wind takes.
    const lift = a.z > -153 && a.z < -112 && a.x < -14 && a.x > -19
    const home = a.x < -14 && !lift
    const v = lift
      ? 7.5
      : home
        ? 9
        : clamp(Math.sqrt(40 + 15 * (30.5 - a.y)), 8, 25)
    when[i + 1] = when[i] + d / v
  }
  const twin = { spots, far, length: far[m], when, period: when[m] }
  twins.set(track, twin)
  return twin
}

/** Where the train is, `s` metres along its track. */
export function alongTwin(twin: Twin, s: number, out: GpFrame): GpFrame {
  const { spots, far, length } = twin
  const at = ((s % length) + length) % length
  let [lo, hi] = [0, spots.length - 1]
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (far[mid] <= at) lo = mid
    else hi = mid - 1
  }
  const [a, b] = [spots[lo], spots[(lo + 1) % spots.length]]
  const u = (at - far[lo]) / (far[lo + 1] - far[lo] || 1)
  for (const k of Object.keys(a) as (keyof GpFrame)[])
    out[k] = a[k] + (b[k] - a[k]) * u
  return out
}

/** Metres along it at a time in seconds. */
export function twinAt({ when, far, period }: Twin, t: number) {
  const at = ((t % period) + period) % period
  let [lo, hi] = [0, when.length - 2]
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (when[mid] <= at) lo = mid
    else hi = mid - 1
  }
  const u = (at - when[lo]) / (when[lo + 1] - when[lo] || 1)
  return far[lo] + (far[lo + 1] - far[lo]) * u
}

/** Two rails on ties, with the timber beam below. */
function twinTrack(stage: Stage, twin: Twin) {
  const { spots } = twin
  const sOf = (q: GpFrame) => stage.land.nearest(q.x, q.z).p.s
  const put = (q: GpFrame, r: number, u: number): P3 => [
    q.x + q.rx * r + q.ux * u,
    q.y + q.ry * r + q.uy * u,
    q.z + q.rz * r + q.uz * u,
  ]
  for (let i = 0; i < spots.length; i += 2) {
    const a = spots[i]
    const b = spots[(i + 2) % spots.length]
    const [near, far] = stage.plot.at(sOf(a))
    for (const bag of [near, far]) {
      const sides = bag === far ? 3 : 5
      for (const r of [-0.72, 0.72]) {
        bag.kind = MAT.steel
        bar(bag, '#e2413a', put(a, r, 0), put(b, r, 0), 0.1, sides)
        if (bag === far) continue
        bag.kind = MAT.wood
        bar(bag, '#a8683c', put(a, r, -0.24), put(b, r, -0.24), 0.13, 4)
      }
      bag.kind = MAT.wood
      if (bag === near || i % 4 === 0)
        bar(bag, '#7a4c2d', put(a, -1.25, -0.42), put(a, 1.25, -0.42), 0.13, 4)
      if (bag === near && i % 8 === 0) {
        // A walkway for the brave.
        bar(bag, WHITE, put(a, 1.3, -0.4), put(a, 1.3, 0.7), 0.05, 4)
      }
      bag.kind = MAT.plain
    }
  }
}

const twinBents = (twin: Twin): Bent[] => {
  const out: Bent[] = []
  let last = -9
  twin.spots.forEach((q, i) => {
    // Not where it stands on its head, nor on the ground.
    if (twin.far[i] - last < 4.6 || q.uy < 0.45 || q.y < 5.6) return
    last = twin.far[i]
    const h = Math.hypot(q.rx, q.rz) || 1
    out.push({
      s: 0,
      x: q.x,
      y: q.y - 0.5,
      z: q.z,
      rx: q.rx / h,
      rz: q.rz / h,
      l: 1.5,
      r: 1.5,
      tilt: q.ry / h,
    })
  })
  return out
}

// ----------------------------------------------------------------- structure

/** Struts, chords and crosses round the outside of the loop. */
function loopFrame(stage: Stage) {
  const { track } = stage
  const [s0, s1] = [RIDE.loop + 2, RIDE.gap - 2]
  const n = Math.round((s1 - s0) / 3.6)
  const at = (i: number, side: number, up: number): P3 => {
    const f = onMag(track, s0 + ((s1 - s0) * i) / n, side * 6.5, up)
    return [f.x, f.y, f.z]
  }
  const dry = (p: P3) => p[1] > 0.2
  for (let i = 0; i <= n; i++) {
    const [near, far] = stage.plot.at(s0 + ((s1 - s0) * i) / n)
    for (const bag of [near, far]) {
      const fine = bag === near
      bag.kind = MAT.wood
      for (const side of [-1, 1]) {
        const [p, q] = [at(i, side, -0.5), at(i, side, -2.7)]
        if (!dry(q)) continue
        bar(bag, TIMBER, p, q, 0.15, 4)
        if (i < n) {
          const [p1, q1] = [at(i + 1, side, -0.5), at(i + 1, side, -2.7)]
          if (dry(q1)) {
            bar(bag, TIMBER, q, q1, 0.17, 4)
            if (fine) bar(bag, DIM, i % 2 ? p : q, i % 2 ? q1 : p1, 0.09, 4)
          }
        }
      }
      const [l, r] = [at(i, -1, -2.7), at(i, 1, -2.7)]
      if (dry(l) && dry(r)) {
        bar(bag, DIM, l, r, 0.13, 4)
        if (fine && i < n) {
          const next = at(i + 1, i % 2 ? 1 : -1, -2.7)
          if (dry(next)) bar(bag, DIM, i % 2 ? l : r, next, 0.08, 4)
        }
      }
      bag.kind = MAT.plain
    }
  }
  // Two towers carry it. They lean on its crown from both sides.
  const top = RIDE.loop + (RIDE.gap - RIDE.loop) / 2
  const [near, far] = stage.plot.at(top)
  for (const bag of [near, far]) {
    bag.kind = MAT.wood
    for (const [side, foot] of [
      [-1, 185.4],
      [1, 141],
    ] as const) {
      const legs = [-11, -4.5, 4.5, 11].map((dx) => {
        const s = top + dx * 0.9
        const f = onMag(stage.track, s, side * 6.6, -2.7)
        const up: P3 = [f.x, f.y, f.z]
        const low: P3 = [79 + dx * 1.35, 2, -foot]
        bar(bag, TIMBER, low, up, 0.26, 4)
        return [low, up] as const
      })
      const on = ([a, b]: readonly [P3, P3], u: number): P3 =>
        [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * u) as unknown as P3
      for (let j = 1; j <= 5; j++) {
        const u = j / 5.4
        for (let i = 0; i < 3; i++) {
          bar(bag, DIM, on(legs[i], u), on(legs[i + 1], u), 0.13, 4)
          if (bag === far) continue
          const v = (j - 1) / 5.4
          const flip = (i + j) % 2
          bar(
            bag,
            TIMBER,
            on(legs[i + flip], v),
            on(legs[i + 1 - flip], u),
            0.09,
            4,
          )
          bolt(bag, on(legs[i], u))
        }
      }
    }
    bag.kind = MAT.plain
  }
}

/** A steel plate with its bolts, where timbers meet. */
function bolt(b: Bag, [x, y, z]: P3) {
  const old = b.kind
  b.kind = MAT.steel
  b.box('#8b959e', x, y, z, 0.62, 0.5, 0.62)
  b.kind = old
}

/** Frames that hang the corkscrew over the street. */
function screwFrame(stage: Stage) {
  const wide = 9.6
  const [low, high] = [2.6, 33.4]
  const n = -99.4
  const xs = [47, 38, 29, 19, -19, -28, -37, -46]
  const put = (x: number, side: number, y: number): P3 => [
    x,
    y,
    n + side * wide,
  ]
  const s = (x: number) => stage.land.nearest(x, n).p.s
  xs.forEach((x, i) => {
    const [near, far] = stage.plot.at(s(x))
    for (const bag of [near, far]) {
      bag.kind = MAT.wood
      for (const side of [-1, 1]) {
        bar(bag, TIMBER, put(x, side * 1.12, low), put(x, side, high), 0.3, 4)
        if (bag === near)
          for (const y of [10, 18, 26])
            bolt(bag, put(x, side * (1.09 - y * 0.0036), y))
      }
      bar(bag, TIMBER, put(x, -1, high), put(x, 1, high), 0.28, 4)
      bar(bag, TIMBER, put(x, -1, high - 2.4), put(x, 1, high - 2.4), 0.16, 4)
      if (bag === near)
        for (let k = 0; k < 6; k++) {
          const [a, c] = [-1 + k / 3, -1 + (k + 1) / 3]
          bar(
            bag,
            DIM,
            put(x, a, k % 2 ? high : high - 2.4),
            put(x, c, k % 2 ? high - 2.4 : high),
            0.09,
            4,
          )
        }
      const next = xs[i + 1]
      if (next !== undefined)
        for (const side of [-1, 1]) {
          const span = next - x < -20
          bar(bag, TIMBER, put(x, side, high), put(next, side, high), 0.24, 4)
          bar(
            bag,
            TIMBER,
            put(x, side, high - 3.2),
            put(next, side, high - 3.2),
            0.18,
            4,
          )
          const cuts = span ? 8 : 2
          for (let k = 0; k < cuts; k++) {
            const [a, c] = [
              x + ((next - x) * k) / cuts,
              x + ((next - x) * (k + 1)) / cuts,
            ]
            bar(
              bag,
              DIM,
              put(a, side, k % 2 ? high : high - 3.2),
              put(c, side, k % 2 ? high - 3.2 : high),
              0.11,
              4,
            )
          }
          if (span || bag === far) continue
          for (const [y0, y1] of [
            [low, 11],
            [11, 20],
            [20, high - 3.2],
          ]) {
            bar(bag, DIM, put(x, side, y0), put(next, side, y1), 0.1, 4)
            bar(bag, DIM, put(next, side, y0), put(x, side, y1), 0.1, 4)
            bar(bag, TIMBER, put(x, side, y1), put(next, side, y1), 0.12, 4)
          }
        }
      bag.kind = MAT.plain
    }
  })
}

/** Lamps along both edges of a mag road, on short posts. */
function rimLamps(stage: Stage, s0: number, s1: number, gap: number) {
  const { track, plot } = stage
  const colors = ['#ffcf6a', '#ff6f91', '#ffcf6a', '#5fe3ea']
  for (let s = s0, i = 0; s < s1; s += gap, i++) {
    if (s > YAWN - 10 && s < YAWN + 10) continue
    const p = sampleAt(track, s, {} as GpSample)
    const [near, far] = plot.at(s)
    for (const side of [-1, 1]) {
      const lat = side * (reach(p, side) + 0.05)
      const a = onMag(track, s, lat, 0.2)
      const c = onMag(track, s, lat, 1.5)
      bar(near, WHITE, [a.x, a.y, a.z], [c.x, c.y, c.z], 0.06, 4)
      for (const bag of i % 2 ? [near] : [near, far]) {
        if (bag === near) {
          globe(bag, [c.x, c.y, c.z], 0.36, colors[i % 4])
          continue
        }
        bag.glow = 1
        bulb(bag, colors[i % 4], c.x, c.y, c.z, 0.24)
        bag.glow = 0
      }
    }
  }
}

/** The lift: a chain in its trough, a walkway and lamps. */
function lift(stage: Stage) {
  const { plot } = stage
  for (let s = LIFT + 6; s < TOP - 1; s += 2) {
    const p = stage.sample(s)
    const q = stage.sample(s + 2)
    const [near, far] = plot.at(s)
    const at = (r: GpSample, lat: number, up: number): P3 => [
      r.x - r.nx * lat,
      r.y - r.ny * lat + up,
      r.z - r.nz * lat,
    ]
    for (const bag of [near, far]) {
      bag.kind = MAT.wood
      for (const lat of [-0.62, 0.62])
        bar(bag, '#e8dcc4', at(p, lat, 0.34), at(q, lat, 0.34), 0.2, 4)
      bag.kind = MAT.steel
      bar(bag, '#3c454e', at(p, 0, 0.2), at(q, 0, 0.2), 0.24, 4)
      if (bag === far) continue
      for (const u of [0.25, 0.75]) {
        const m = at(p, 0, 0.42)
        const k = at(q, 0, 0.42)
        const c = [0, 1, 2].map((i) => m[i] + (k[i] - m[i]) * u)
        bag.box('#6d7882', c[0], c[1], c[2], 0.34, 0.16, 0.5, { x: 0.4 })
      }
      // The train's rails, down the left half.
      for (const lat of [-6.3, -3.3])
        bar(bag, '#aab4bc', at(p, lat, 0.07), at(q, lat, 0.07), 0.09, 4)
      bag.kind = MAT.plain
    }
  }
  // Steps for the painters, and pots of paint.
  for (let s = LIFT + 12, i = 0; s < TOP - 6; s += 9, i++) {
    const at = stage.onRoad(s, 7.9)
    stage.close(at, (b) => {
      b.kind = MAT.gloss
      const c = [CORAL, TURQ, BUTTER, PINK][i % 4]
      b.tube('#dfe5ea', 0, 0, 0, 0.26, 0, 0.5, 0, 0.29, 10)
      b.tube(c, 0, 0.44, 0, 0.27, 0, 0.51, 0, 0.27, 10)
      b.kind = MAT.plain
    })
  }
}

/** What you read at the top, and while you hang upside down. */
function names(stage: Stage) {
  const crest = stage.onRoad(TOP - 5)
  stage.stand(crest, (b, far) => {
    const w = 10.4
    b.kind = MAT.wood
    for (const x of [-w, w]) {
      b.box(TIMBER, x, 4, 0, 0.5, 9.4, 0.5)
      b.box(TIMBER, x, 4, -1.6, 0.4, 9.4, 0.4)
      if (!far)
        for (const y of [1, 3, 5, 7]) b.box(DIM, x, y, -0.8, 0.2, 0.2, 2)
    }
    b.kind = MAT.gloss
    b.box(NAVY, 0, 8.6, -0.3, w * 2 + 1, 4.6, 0.5)
    b.kind = MAT.plain
    b.box(CORAL, 0, 11.1, -0.3, w * 2 + 2, 0.5, 0.9)
    b.box(CORAL, 0, 6.2, -0.3, w * 2 + 2, 0.5, 0.9)
    b.glow = 0.75
    letters(b, 'CYCLONE', '#ffcf55', 0, 8.6, 0.1, 2.1, far ? 0.1 : 0.24)
    letters(b, 'RACER', '#ff5f86', 0, 6.75, 0.1, 1.45, far ? 0.1 : 0.24)
    b.glow = 1
    const n = far ? 12 : 26
    for (let i = 0; i <= n; i++)
      for (const y of [11.1, 6.2])
        ball(
          b,
          i % 2 ? '#fff0b8' : '#ffb347',
          -w + (i / n) * w * 2,
          y,
          0.3,
          0.17,
          0.17,
          far ? 4 : 10,
          far ? 2 : 6,
        )
    b.glow = 0
    // Flags on top.
    for (const x of [-w, 0, w]) {
      b.box(WHITE, x, 12.8, -0.3, 0.12, 3, 0.12)
      b.sway = 0.5
      b.box(
        [CORAL, BUTTER, TURQ][(x / w + 1) | 0],
        x + 0.9,
        13.8,
        -0.3,
        1.7,
        0.9,
        0.06,
      )
      b.sway = 0
    }
  })
  stage.lamp({ ...crest, y: crest.y }, '#ffd58a', 20, 1.4, 9)
}

/** The sign that hangs over the street, below the corkscrew. */
function marquee(stage: Stage) {
  const at = spot(stage, 0, 88.6, { y: 27.6, face: 180, s: 60 })
  stage.stand(at, (b, far) => {
    b.kind = MAT.gloss
    b.box('#3a1d5e', 0, 2.3, 0, 21, 4.6, 0.5)
    b.kind = MAT.plain
    for (const y of [0, 4.6]) b.box(CORAL, 0, y, 0, 21.6, 0.4, 0.9)
    for (const x of [-10.6, 10.6]) b.box(CORAL, x, 2.3, 0, 0.4, 5, 0.9)
    b.glow = 0.85
    letters(b, 'THE HAIRDO', '#ff5fb0', 0, 2.45, 0.34, 1.6, far ? 0.1 : 0.2)
    letters(b, 'RUINER', '#5ff0f4', 0, 0.45, 0.34, 1.6, far ? 0.1 : 0.2)
    b.glow = 1
    const n = far ? 10 : 24
    for (let i = 0; i <= n; i++)
      for (const y of [0, 4.6])
        ball(
          b,
          i % 2 ? '#ffe08a' : '#ff9ad0',
          -10.4 + (i / n) * 20.8,
          y,
          0.55,
          0.16,
          0.16,
          far ? 4 : 10,
          far ? 2 : 6,
        )
    b.glow = 0
    if (far) return
    // It hangs from the frame on rods.
    b.kind = MAT.steel
    for (const x of [-9, -3, 3, 9])
      b.tube(STEEL, x, 4.6, 0, 0.07, x, 5.8, -0.6, 0.07, 6)
    b.kind = MAT.plain
  })
  // A barber's pole on each side, as tall as a house.
  for (const x of [-17.5, 17.5]) {
    const foot = spot(stage, x, 90, { face: 180, s: 70 })
    stage.stand(foot, (b, far) => {
      const n = far ? 5 : 22
      b.kind = MAT.steel
      lathe(
        b,
        STEEL,
        0,
        0,
        0,
        [
          [1.3, 0],
          [1.3, 0.5],
          [0.9, 0.9],
          [0.9, 1.4],
        ],
        16,
      )
      lathe(
        b,
        STEEL,
        0,
        9.4,
        0,
        [
          [0.9, 0],
          [0.9, 0.5],
          [1.2, 0.8],
          [0.5, 1.4],
          [0, 1.5],
        ],
        16,
      )
      b.kind = MAT.gloss
      b.glow = 0.35
      for (let i = 0; i < n; i++)
        b.tube(
          ['#fbf3e4', '#e2413a', '#fbf3e4', '#2f6fc4'][i % 4],
          0,
          1.4 + (i / n) * 8,
          0,
          0.78,
          0,
          1.4 + ((i + 1) / n) * 8,
          0,
          0.78,
          16,
          false,
        )
      b.kind = MAT.plain
      b.glow = 1
      b.lump('#fff0c4', 0, 11.4, 0, 0.7, 0.7, 0.7, 3, 1)
      b.glow = 0
    })
    stage.lamp(foot, '#ff9ad0', 13, 1, 8)
  }
}

/** The station of the train, under the corkscrew by the quay. */
function station(stage: Stage) {
  const at = spot(stage, -36.5, 101, { face: 90, s: 584 })
  stage.stand(at, (b, far) => {
    b.kind = MAT.planks
    b.box('#b9834f', 0, 0.75, -0.4, 17, 1.5, 4.6)
    b.kind = MAT.wood
    for (const x of [-7.6, -2.6, 2.6, 7.6]) {
      b.box(WHITE, x, 3.4, -1.6, 0.26, 4, 0.26)
      if (!far) b.box(WHITE, x, 4.9, -0.9, 0.16, 0.16, 1.9, { x: -0.7 })
    }
    b.kind = MAT.plain
    const n = far ? 4 : 16
    for (let i = 0; i < n; i++)
      b.box(
        i % 2 ? CREAM : CORAL,
        -8.4 + ((i + 0.5) * 16.8) / n,
        5.6,
        -0.6,
        16.8 / n,
        0.16,
        5,
        { x: 0.14 },
      )
    b.glow = 0.8
    letters(b, 'SCREAM HERE', '#ffcf55', 0, 6, 1.7, 1.1, 0.16)
    b.glow = 0
  })
  stage.lamp(at, '#ffd58a', 12, 1.1, 5)
}

export function* coaster(stage: Stage) {
  const { track } = stage
  const twin = twinOf(track)
  const bents = (s0: number, s1: number, gap: number) => {
    const out: Bent[] = []
    for (let s = s0; s <= s1; s += gap)
      out.push(bentAt(sampleAt(track, s, {} as GpSample), s))
    return out
  }
  trough(stage, LIFT + 6, TOP, CORAL, '#b18c66')
  yield 'lift'
  // The road itself is in the way of nobody but others.
  const wood = { tone: TIMBER, dark: DIM }
  for (const [s0, s1, posts] of [
    [LIFT + 13, TOP, 5],
    [TOP + 4, RIDE.over + 8, 4],
    [RIDE.over + 12, RIDE.out + 4, 4],
    [RIDE.bowl + 8, RIDE.run + 30, 4],
  ])
    yield* lattice(stage, bents(s0, s1, 4.4), {
      ...wood,
      posts,
      free: roomIn(track, twin.spots, s0, s1),
    })
  yield 'bowl'
  const beside = twinBents(twin).map((b) => ({
    ...b,
    s: stage.land.nearest(b.x, b.z).p.s,
  }))
  yield* lattice(stage, beside, {
    ...wood,
    free: roomIn(track, twin.spots),
    posts: 2,
    spread: 1.5,
    thick: 0.17,
  })
  twinTrack(stage, twin)
  yield 'twin'
  loopFrame(stage)
  screwFrame(stage)
  yield 'frames'
  lift(stage)
  yield* bands(stage)
  rimLamps(stage, TOP + 2, BAIL - 2, 3)
  names(stage)
  marquee(stage)
  station(stage)
  for (let s = TOP; s < BAIL; s += 22) {
    const f = onMag(track, s, 0, 0)
    if (f.uy > 0.3) stage.lamps.add(f.x, f.y + 5, f.z, '#ffc98a', 15, 1)
  }
  yield 'lamps'
}
