// The rocks that stand in the river. Karts can hit them, so they keep to their
// boxes, but nobody says that they cannot have a face.
import * as T from 'three'
import { hash } from '../../mesh'
import type { GpBlock } from '../../../../gp/types'
import { type Bag, ease, ink, KIND, noise2 } from '../../mesh'
import { PLANTS } from '../../foliage'
import type { Stage } from '../../stage'
import { ALGA, beds, DARK, dice, roadAt, slabs } from './crag'

const c0 = new T.Color()
const MOSS = ink('#5f8f35')
const FERNY = ink('#8fb545')
const LEAF = ['#5d873a', '#7da546', '#4f7a34']

/** A bump of this width and height round a middle. */
const bump = (x: number, y: number, w: number, h: number) =>
  Math.exp(-((x / w) ** 2) - (y / h) ** 2)

/**
 * The old man of the river looks at everyone who flies in. From -1 to 1 across
 * his face, and metres above the water. Out is more than 0.
 */
function features(x: number, y: number) {
  const a = Math.abs(x)
  return (
    // Brows, and the nose that hangs from them.
    0.75 * bump(a - 0.42, y - 10.1 + a * 0.6, 0.38, 0.5) +
    1.15 * bump(x, y - 7.7, 0.17, 0.95) +
    0.6 * bump(x, y - 9, 0.13, 1) +
    0.42 * bump(a - 0.2, y - 7.2, 0.13, 0.42) -
    // Eyes under them.
    0.95 * bump(a - 0.42, y - 8.95, 0.24, 0.52) +
    0.42 * bump(a - 0.42, y - 8.8, 0.15, 0.3) +
    // Cheeks, two lips and a chin.
    0.5 * bump(a - 0.62, y - 7, 0.24, 0.9) +
    0.42 * bump(x, y - 5.9, 0.42, 0.24) -
    0.7 * bump(x, y - 5.42, 0.46, 0.18) +
    0.5 * bump(x, y - 4.95, 0.36, 0.26) +
    0.75 * bump(x, y - 3.5, 0.34, 0.62)
  )
}

/** Which way he looks: right, and along the road. */
const LOOK = [0.5, -0.866] as const

/** One block in the river, from its foot in the sand to the trees on top. */
export function stack(stage: Stage, b: GpBlock) {
  const { track, plot, caps } = stage
  const mid = (b.lat0 + b.lat1) / 2
  const half = (b.lat1 - b.lat0) / 2
  const long = (b.s1 - b.s0) / 2
  const s0 = (b.s0 + b.s1) / 2
  const { p } = roadAt(track, s0)
  const [ax, ay, az] = [p.x - p.nx * mid, p.y - p.ny * mid, p.z - p.nz * mid]
  const base = ay - 0.7
  const top = b.top ?? base + 20
  const face = top > 12
  const [fx, fz] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
  const place = (lat: number, along: number, y: number) => ({
    x: ax - p.nx * lat + fx * along,
    y,
    z: az - p.nz * lat + fz * along,
  })
  const seed = Math.round(b.s0)
  plot.at(p.s).forEach((bag, level) => {
    const fine = level === 0 && !caps.phone
    const sides = fine ? (face ? 140 : 48) : 14
    const rows = Math.max(3, Math.round((top - base) / (fine ? 0.34 : 1.6)))
    const at = (k: number, r: number) => {
      const a = (k / sides) * Math.PI * 2
      const u = r / rows
      const y = base + (top - base) * u
      const [c, s] = [Math.cos(a), Math.sin(a)]
      // A squared circle, which is close to the box that karts collide with.
      const sq = 1 / Math.max(Math.abs(c), Math.abs(s))
      const round = 1 + (sq - 1) * 0.5
      const w = a * (half + long) * 0.72 + seed
      // It broke along its joints, in slabs and ledges, and flares at the foot.
      const jut =
        slabs(w, y, 2.6, 3.1, seed) * 0.62 +
        slabs(w, y, 1.05, 1.25, seed + 9) * 0.3
      const ring = noise2(y / 1.7 + seed, a * 0.6) - 0.5
      let out = 0.96 - 0.24 * u * u + 0.1 * ease(0.16, 0, u) + ring * 0.09
      // Water wore a waist into it.
      out -= 0.09 * Math.exp(-(((y - 0.4) / 0.55) ** 2))
      out -= 0.12 * ease(0.93, 1, u)
      let lat = c * half * round * out + c * (jut - 0.62)
      let along = s * long * round * out + s * (jut - 0.62)
      let front = 0
      let x = 9
      if (face) {
        // He looks at the place where everyone jumps, a little to the right.
        x = (lat * LOOK[1] - along * LOOK[0] - 0.7) / 2.5
        const to = lat * LOOK[0] + along * LOOK[1]
        front = ease(1.3, 0.85, Math.abs(x)) * ease(2, 3.6, to)
        const d = (features(x, y) * 1.5 - (jut - 0.62) * 0.6) * front
        lat += LOOK[0] * d
        along += LOOK[1] * d
      }
      return { q: place(lat, along, y), y, a, w, jut, x: front > 0 ? x : 9 }
    }
    const paint = (g: ReturnType<typeof at>, steep: number) => {
      c0.copy(beds(g.w + seed * 3, g.y, seed))
      c0.multiplyScalar(0.66 + 0.45 * ease(0.1, 0.85, g.jut))
      // Moss on every step, weed below the water, and a dark line where it laps.
      const moss = noise2(g.w / 2.3, g.y / 1.9 + seed) + steep * 0.8
      if (g.y > 0.8) c0.lerp(MOSS, 0.85 * ease(0.72, 1.05, moss))
      c0.lerp(DARK, 0.7 * Math.exp(-(((g.y - 0.35) / 0.6) ** 2)))
      if (g.y < 0) c0.lerp(ALGA, 0.5)
      return c0
    }
    bag.kind = KIND.rock
    const grid: number[][] = []
    const spots = Array.from({ length: rows + 1 }, (_, r) =>
      Array.from({ length: sides + 1 }, (_, k) => at(k % sides, r)),
    )
    for (let r = 0; r <= rows; r++)
      grid.push(
        spots[r].map((g, k) => {
          const up = spots[Math.min(rows, r + 1)][k].q
          const run = Math.hypot(up.x - g.q.x, up.z - g.q.z)
          const lean =
            Math.hypot(g.q.x - ax, g.q.z - az) -
            Math.hypot(up.x - ax, up.z - az)
          bag.wet = g.y < 0.3 ? 1 : 0
          return bag.vert(
            g.q.x,
            g.q.y,
            g.q.z,
            paint(g, lean > 0.12 ? Math.min(1, run * 1.6) : 0),
            1,
          )
        }),
      )
    bag.wet = 0
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < sides; k++)
        bag.quad(grid[r][k + 1], grid[r][k], grid[r + 1][k + 1], grid[r + 1][k])
    // Turf on top, thicker than its rim.
    crown(
      bag,
      spots[rows].map((g) => g.q),
      top,
      seed,
    )
    if (top < 0) return
    trim(stage, bag, place, { half, long, top, seed, fine, face }, (x, y) => {
      const row = Math.round(((y - base) / (top - base)) * rows)
      let best: Spot | undefined
      let gap = 0.3
      for (const g of spots[row] ?? [])
        if (Math.abs(g.x - x) < gap) {
          gap = Math.abs(g.x - x)
          best = g.q
        }
      return best
    })
  })
}

type Spot = { x: number; y: number; z: number }

function crown(b: Bag, rim: Spot[], top: number, seed: number) {
  const sunk = top < 0
  b.kind = sunk ? KIND.rock : KIND.leaf
  b.wet = sunk ? 1 : 0
  const mx = rim.reduce((a, q) => a + q.x, 0) / rim.length
  const mz = rim.reduce((a, q) => a + q.z, 0) / rim.length
  const rings = [
    [1.05, -0.28],
    [1.07, 0.02],
    [0.8, 0.34],
    [0.4, 0.55],
    [0, 0.6],
  ].map(([k, up], r) =>
    rim.map((q, i) => {
      const wild = 0.12 * noise2(i * 0.9 + seed, r * 3)
      const c = ink(LEAF[Math.floor(noise2(q.x / 2, q.z / 2 + r) * 2.99)])
      return b.vert(
        mx + (q.x - mx) * (k + (k && wild)),
        top + up + (r ? wild : -wild * 3),
        mz + (q.z - mz) * (k + (k && wild)),
        sunk ? ALGA : c,
        r === 0 ? 0.6 : 1,
      )
    }),
  )
  for (let r = 0; r + 1 < rings.length; r++)
    for (let k = 0; k + 1 < rim.length; k++)
      b.quad(rings[r][k + 1], rings[r][k], rings[r + 1][k + 1], rings[r + 1][k])
  b.wet = 0
  b.kind = KIND.plain
}

/** Trees, ferns and whatever else has moved in. */
function trim(
  { plot }: Stage,
  b: Bag,
  place: (lat: number, along: number, y: number) => Spot,
  k: {
    half: number
    long: number
    top: number
    seed: number
    fine: boolean
    face: boolean
  },
  /** The place on his face, across from -1 to 1 and up from the water. */
  on: (x: number, y: number) => Spot | undefined,
) {
  void plot
  const { half, long, top, seed, face } = k
  const stand = (lat: number, along: number, y: number, turn = 0) => {
    const q = place(lat, along, y)
    b.place(q.x, q.y, q.z, turn)
  }
  // Firs that the wind has bent, the largest in the middle.
  const firs = face ? 5 : 3
  for (let i = 0; i < firs; i++) {
    const a = i * 2.4 + seed
    const r = i ? 0.52 : 0.1
    stand(Math.cos(a) * half * r, Math.sin(a) * long * r, top + 0.35, a)
    b.stamp(i % 3 === 2 ? PLANTS.pine : PLANTS.fir, {
      turn: a,
      size: (i ? 0.42 : 0.72) * (0.85 + hash(seed + i) * 0.4),
    })
    b.home()
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + seed * 2
    const r = 0.5 + 0.24 * hash(i + seed)
    stand(Math.cos(a) * half * r, Math.sin(a) * long * r, top + 0.18, a)
    b.stamp(i % 3 ? PLANTS.fern : PLANTS.grass, {
      turn: a,
      size: 0.7 + 0.5 * hash(i * 3 + seed),
    })
    b.home()
  }
  if (!face) return
  // Moss for his brows, and lichen on his chin.
  b.kind = KIND.leaf
  for (let i = 0; i < 26; i++) {
    const s = i % 2 ? 1 : -1
    const brow = i < 17
    const x = brow ? s * (0.1 + (i / 17) * 0.66) : s * (i - 17) * 0.045
    const q = brow
      ? on(x, 10.45 - Math.abs(x) * 0.62 + 0.22 * dice(i, 3, 5))
      : on(x, 2.7 - 0.7 * dice(i, 3, 5))
    if (q)
      b.lump(
        i % 3 ? MOSS : FERNY,
        q.x,
        q.y,
        q.z,
        0.36,
        brow ? 0.2 : 0.5,
        0.36,
        i,
        1,
      )
  }
  b.kind = KIND.plain
}
