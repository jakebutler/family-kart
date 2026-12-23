import * as T from 'three'
import { keyed } from '../../../../gp/track'
import { reach } from '../../land'
import type { Stage } from '../../stage'
import { bar, CORAL, MAT, TURQ, WHITE } from './kit'
import { type Bent, bulbs, lattice, type Room, soffit, trough } from './timber'

/** Roads that pass below another: is there room for a post here? */
export function roomIn({ track }: Stage): Room {
  return (x, z, y0, y1) => {
    for (let i = 0; i < track.samples.length; i += 2) {
      const p = track.samples[i]
      if (p.y < y0 - 2 || p.y > y1 - 1.5) continue
      const dx = x - p.x
      const dz = z - p.z
      if (dx * dx + dz * dz > 400) continue
      const along = dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)
      if (Math.abs(along) > 3) continue
      const lat = -(dx * p.nx + dz * p.nz)
      if (lat > -reach(p, -1) - 1 && lat < reach(p, 1) + 1) return false
    }
    return true
  }
}

const bentsOf = (stage: Stage, s0: number, s1: number, gap: number) => {
  const out: Bent[] = []
  for (let s = s0; s <= s1; s += gap) {
    const p = stage.sample(s)
    const h = Math.hypot(p.nx, p.nz) || 1
    out.push({
      s: p.s,
      x: p.x,
      y: p.y,
      z: p.z,
      rx: -p.nx / h,
      rz: -p.nz / h,
      l: reach(p, -1) - 0.4,
      r: reach(p, 1) - 0.4,
      tilt: -p.ny / h,
    })
  }
  return out
}

/**
 * The twin track: up beside the lift, round the top, over the heads of
 * everybody at the end of the shed, down on the right side of the drop, and
 * home below the road. Metres east and north of the start, and height.
 */
const TWIN: readonly (readonly [x: number, n: number, y: number])[] = [
  [-13.5, 112, 9],
  [-13.5, 126, 14.5],
  [-13.5, 140, 20.5],
  [-13.5, 153, 26.6],
  [-17, 163, 31],
  [-26, 169, 34.4],
  [-40, 170, 35.8],
  [-54, 167.4, 36],
  [-67, 164.4, 35.4],
  [-75.4, 158, 32.8],
  [-78, 149, 25.6],
  [-78.4, 139, 16.4],
  [-80.4, 129, 9.6],
  [-86.6, 121, 8.6],
  [-96, 118.6, 11.4],
  [-104, 125, 14],
  [-104.6, 135, 13.4],
  [-98, 144, 11],
  [-84, 149, 8.8],
  [-64, 147, 8.4],
  [-46, 141, 8.8],
  [-31, 130, 9.4],
  [-22, 116, 8.8],
  [-17, 109, 8.6],
]

/** The train's way round, closed. */
export const twin = new T.CatmullRomCurve3(
  TWIN.map(([x, n, y]) => new T.Vector3(x, y, -n)),
  true,
  'centripetal',
)

function* twinTrack(stage: Stage) {
  const free = roomIn(stage)
  const N = 52
  const near = (x: number, z: number) => stage.land.nearest(x, z).p.s
  const bents: Bent[] = []
  const pts = Array.from({ length: N + 1 }, (_, i) => {
    const u = (i % N) / N
    const p = twin.getPointAt(u)
    const t = twin.getTangentAt(u)
    const h = Math.hypot(t.x, t.z) || 1
    // Right of travel.
    return { p, rx: -t.z / h, rz: t.x / h, s: near(p.x, p.z) }
  })
  for (const { p, rx, rz, s } of pts)
    bents.push({
      s: Math.min(290, Math.max(104, s > 400 ? 290 : s)),
      x: p.x,
      y: p.y - 0.3,
      z: p.z,
      rx,
      rz,
      l: 1.5,
      r: 1.5,
      tilt: 0,
    })
  yield* lattice(stage, bents, { posts: 2, spread: 1.7, free, thick: 0.17 })
  const M = 140
  for (let i = 0; i < M; i++) {
    if (i % 20 === 0) yield 'coaster track'
    const a = twin.getPointAt(i / M)
    const b = twin.getPointAt(((i + 1) % M) / M)
    const t = b.clone().sub(a)
    const h = Math.hypot(t.x, t.z) || 1
    const [rx, rz] = [-t.z / h, t.x / h]
    const s = Math.min(290, Math.max(104, near(a.x, a.z)))
    stage.plot.at(s).forEach((bag, far) => {
      bag.kind = MAT.metal
      for (const side of far ? [0] : [-0.8, 0.8])
        bar(
          bag,
          CORAL,
          [a.x + rx * side, a.y, a.z + rz * side],
          [b.x + rx * side, b.y, b.z + rz * side],
          far ? 0.3 : 0.12,
          3,
        )
      bag.kind = MAT.wood
      if (!far)
        bar(
          bag,
          WHITE,
          [a.x - rx * 1.5, a.y - 0.22, a.z - rz * 1.5],
          [a.x + rx * 1.5, a.y - 0.22, a.z + rz * 1.5],
          0.14,
          3,
        )
      bag.kind = MAT.plain
    })
  }
}

export function* coaster(stage: Stage) {
  const free = roomIn(stage)
  yield* lattice(stage, bentsOf(stage, 108, 372, 6), { free })
  // The outside of the bowl stands on its own posts; the inside lies low.
  yield* lattice(stage, bentsOf(stage, 378, 508, 6.5), { free, posts: 3 })
  yield 'bowl'
  trough(stage, 102, 366)
  yield 'track'
  trough(stage, 366, 524, TURQ, '#8c6a48')
  yield 'bowl track'
  bulbs(stage, 106, 364, 4, ['#ffe7a0', '#ffd0dc'])
  bulbs(stage, 368, 520, 6, ['#7ff0f0', '#ffe7a0'])
  yield 'bulbs'
  yield* twinTrack(stage)
  // The high track, and the two raised lanes farther on.
  const [high, sun, pier] = stage.track.decks
  soffit(stage, high, '#a98a68')
  soffit(stage, sun, '#d8cbb2', false)
  soffit(stage, pier, '#8f6f50')
  yield 'lanes'
  const mid = (high.lat0 + high.lat1) / 2
  const wide = (high.lat1 - high.lat0) / 2 - 0.4
  yield* lattice(
    stage,
    bentsOf(stage, high.s0 + 4, high.s1 - 3, 7).map((b) => {
      const rise = keyed(high.rise, b.s)
      return {
        ...b,
        x: b.x + b.rx * mid,
        y: b.y + rise,
        z: b.z + b.rz * mid,
        l: wide,
        r: wide,
        tilt: 0,
      }
    }),
    { free, posts: 2, spread: 1.4 },
  )
}

export { bentsOf }
