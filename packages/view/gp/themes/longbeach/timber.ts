import { keyed } from '../../../../gp/track'
import type { GpDeck, GpSample } from '../../../../gp/types'
import { beam } from '../../course'
import { reach } from '../../land'
import { type Bag, hash, ink } from '../../mesh'
import type { Stage } from '../../stage'
import { globe } from './bulbs'
import { bar, CORAL, MAT, WHITE } from './kit'

/** One post line across a track: where it stands and how high it reaches. */
export type Bent = {
  s: number
  /** Middle of the track, and the direction to its right. */
  x: number
  y: number
  z: number
  rx: number
  rz: number
  /** Metres to the outer posts, left and right. */
  l: number
  r: number
  /** Tilt across, for a banked track: metres gained per metre to the right. */
  tilt: number
}

/** Metres to the right of the middle, and a height. */
type Place = readonly [lat: number, y: number]

/** Is this place free for a post between two heights? */
export type Room = (x: number, z: number, y0: number, y1: number) => boolean

/** Metres between two levels of cross beams. They line up along the ride. */
const STOREY = 4.4
const BASE = 3

const point = (b: Bent, lat: number, y: number): [number, number, number] => [
  b.x + b.rx * lat,
  y,
  b.z + b.rz * lat,
]

/**
 * A white lattice of timber below a track, as on the old seaside coasters.
 * Posts leave room for every other road that runs through it.
 */
export function* lattice(
  stage: Stage,
  bents: readonly Bent[],
  {
    posts = 4,
    spread = 1.12,
    free = (() => true) as Room,
    tone = WHITE,
    dark = '#e4d9c6',
    thick = 0.2,
  } = {},
) {
  const { land } = stage
  const foot = (x: number, z: number) => Math.max(-3, land.height(x, z)) - 0.5
  const lats = (b: Bent, y: number) => {
    // The structure stands wider at its foot.
    const flare = 1 + (spread - 1) * Math.max(0, b.y - y) * 0.09
    return Array.from({ length: posts }, (_, i) => {
      const u = i / (posts - 1)
      return (-b.l + (b.l + b.r) * u) * flare
    })
  }
  const top = (b: Bent, lat: number) => b.y - 0.35 + b.tilt * lat
  /**
   * What is left below a banked road of a beam between two places, given as
   * metres to the right and a height: without this it comes out of the planks.
   */
  const under = (b: Bent, from: Place, to: Place) => {
    const room = ([lat, y]: Place) => top(b, lat) - 0.55 - y
    const [f, g] = [room(from), room(to)]
    if (f <= 0 && g <= 0) return null
    const at = (u: number) =>
      point(b, from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u)
    const cut = f / (f - g)
    return [at(f < 0 ? cut : 0), at(g < 0 ? cut : 1)] as const
  }
  const levels = (b: Bent) => {
    const out: number[] = []
    for (let y = BASE + STOREY; y < b.y - 1.2; y += STOREY) out.push(y)
    return out
  }
  for (const [i, b] of bents.entries()) {
    if (i % 6 === 5) yield 'timber'
    const [near, far] = stage.plot.at(b.s)
    const next = bents[i + 1]
    const ys = levels(b)
    const ls = lats(b, BASE)
    const lt = lats(b, b.y)
    const ok = ls.map((lat, k) => {
      const [x, , z] = point(b, lat, 0)
      const [x1, , z1] = point(b, lt[k], 0)
      const y0 = foot(x, z)
      return free(x, z, y0, b.y - 1) && free(x1, z1, y0, b.y - 1)
    })
    for (const bag of [near, far]) {
      bag.kind = MAT.wood
      ls.forEach((lat, k) => {
        if (!ok[k]) return
        if (bag === far && k > 0 && k < posts - 1) return
        const p = point(b, lat, 0)
        p[1] = foot(p[0], p[2])
        if (p[1] > top(b, lt[k]) - 0.8) return
        const q = point(b, lt[k], top(b, lt[k]))
        bar(bag, k % 2 ? dark : tone, p, q, thick, bag === far ? 3 : 4)
      })
    }
    // Beams across, and a cross in each storey.
    let y0 = BASE - 0.4
    ;[...ys, NaN].forEach((level, j) => {
      const last = Number.isNaN(level)
      const y1 = last ? b.y - 0.8 : level
      const [a, c] = [lats(b, y0), lats(b, y1)]
      if (!last) {
        const beam = under(b, [c[0], y1], [c[posts - 1], y1])
        if (beam && ok[0] && ok[posts - 1]) {
          bar(near, dark, ...beam, 0.13, 3)
          if (j % 2) bar(far, dark, ...beam, 0.16, 3)
        }
      }
      if (ok[0] && ok[posts - 1] && y1 - y0 > 1.8) {
        const flip = (i + j) % 2
        const slant = under(
          b,
          [a[flip ? 0 : posts - 1], y0],
          [c[flip ? posts - 1 : 0], y1],
        )
        if (slant) bar(near, tone, ...slant, 0.1, 3)
      }
      y0 = y1
    })
    // Lengthwise: a rail at every level, and crosses on both faces.
    if (next && Math.hypot(next.x - b.x, next.z - b.z) < 12)
      for (const k of [0, posts - 1]) {
        const free0 = ok[k]
        const nx = point(next, lats(next, BASE)[k], 0)
        const free1 = free(nx[0], nx[2], foot(nx[0], nx[2]), next.y - 1)
        let low = BASE - 0.4
        for (
          let y = BASE + STOREY;
          y < Math.min(b.y, next.y) + 3;
          y += STOREY
        ) {
          const high0 = Math.min(y, top(b, lt[k]) - 0.2)
          const high1 = Math.min(y, top(next, lats(next, next.y)[k]) - 0.2)
          const p = point(b, lats(b, high0)[k], high0)
          const q = point(next, lats(next, high1)[k], high1)
          if (free0 && free1) {
            bar(near, tone, p, q, 0.12, 3)
            bar(far, tone, p, q, 0.16, 3)
            if (high0 - low > 1.4 && high1 - low > 1.4) {
              const c0 = point(b, lats(b, low)[k], low)
              const c1 = point(next, lats(next, low)[k], low)
              const up = (i + Math.round(y)) % 2
              bar(near, dark, up ? c0 : p, up ? q : c1, 0.09, 3)
            }
          }
          low = y
        }
      }
    near.kind = far.kind = MAT.plain
  }
}

/** Sides and underside of a timber road, with a painted edge. */
export function trough(
  stage: Stage,
  s0: number,
  s1: number,
  edge = CORAL,
  under = '#a98a68',
) {
  const { track, plot } = stage
  const tone = ink(under)
  for (let i = Math.round(s0 / 2); i < s1 / 2; i += 2) {
    const p = track.samples[i]
    const q = track.samples[Math.min(track.samples.length - 1, i + 2)]
    plot.both(p.s, (b) => {
      b.kind = MAT.wood
      for (const side of [-1, 1]) {
        const lp = side * (reach(p, side) + 0.05)
        const lq = side * (reach(q, side) + 0.05)
        beam(b, p, q, lp, lq, -0.34, 0.1, 0.24, edge)
        beam(
          b,
          p,
          q,
          lp - side * 0.4,
          lq - side * 0.4,
          -0.95,
          -0.34,
          0.3,
          WHITE,
        )
      }
      const at = (r: GpSample, side: number) => {
        const lat = side * reach(r, side)
        return b.vert(
          r.x - r.nx * lat,
          r.y - r.ny * lat - 0.4,
          r.z - r.nz * lat,
          tone,
          0.75,
        )
      }
      b.quad(at(p, 1), at(p, -1), at(q, 1), at(q, -1))
      b.kind = MAT.plain
    })
  }
}

/** Bulbs along both edges: the outline of the ride at night. */
export function bulbs(
  stage: Stage,
  s0: number,
  s1: number,
  gap: number,
  colors: readonly string[],
  up = 1.42,
) {
  for (let s = s0, i = 0; s < s1; s += gap, i++) {
    const p = stage.sample(s)
    for (const side of [-1, 1]) {
      const lat = side * (reach(p, side) + 0.25)
      const [b, far] = stage.plot.at(s)
      for (const bag of i % 2 ? [b] : [b, far]) {
        const [x, y, z] = [p.x - p.nx * lat, p.y - p.ny * lat, p.z - p.nz * lat]
        if (bag === b) bag.box(WHITE, x, y + up - 0.5, z, 0.1, 0.9, 0.1)
        if (bag === b) {
          globe(bag, [x, y + up, z], 0.36, colors[i % colors.length])
          continue
        }
        bag.glow = 1
        bulb(bag, colors[i % colors.length], x, y + up, z, 0.2)
        bag.glow = 0
      }
    }
  }
}

/** A light bulb of eight triangles, for far away. */
export function bulb(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const c = ink(color)
  const top = b.vert(x, y + r, z, c, 1.1)
  const low = b.vert(x, y - r, z, c, 0.9)
  const rim = [0, 1, 2, 3].map((k) => {
    const a = (k * Math.PI) / 2
    return b.vert(x + Math.cos(a) * r, y, z + Math.sin(a) * r, c)
  })
  for (let k = 0; k < 4; k++) {
    const m = (k + 1) % 4
    b.tri(top, rim[m], rim[k])
    b.tri(low, rim[k], rim[m])
  }
}

export const rough = (n: number) => hash(n)

/** The boards that you see when you look up at a raised lane. */
export function soffit(stage: Stage, d: GpDeck, under: string, white = true) {
  const tone = ink(under)
  for (let s = d.s0; s < d.s1; s += 3) {
    const e = Math.min(d.s1, s + 3)
    const [p, q] = [stage.sample(s), stage.sample(e)]
    const [h0, h1] = [keyed(d.rise, s), keyed(d.rise, e)]
    if (Math.max(h0, h1) < 0.6) continue
    const at = (b: Bag, r: GpSample, h: number, lat: number) =>
      b.vert(
        r.x - r.nx * lat,
        r.y - r.ny * lat + h - 0.34,
        r.z - r.nz * lat,
        tone,
        0.8,
      )
    stage.plot.both(s, (b) => {
      b.kind = MAT.wood
      b.quad(
        at(b, p, h0, d.lat1),
        at(b, p, h0, d.lat0),
        at(b, q, h1, d.lat1),
        at(b, q, h1, d.lat0),
      )
      if (white)
        for (const [lat, side] of [
          [d.lat0, -1],
          [d.lat1, 1],
        ] as const)
          beam(
            b,
            { ...p, y: p.y + h0 },
            { ...q, y: q.y + h1 },
            lat - side * 0.4,
            lat - side * 0.4,
            -0.95,
            -0.34,
            0.3,
            WHITE,
          )
      b.kind = MAT.plain
    })
  }
}
