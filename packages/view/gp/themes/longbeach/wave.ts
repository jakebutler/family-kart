import { PIPE0, PIPE1 } from '../../../../gp/courses/longbeach'
import { sampleAt } from '../../../../gp/track'
import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import { onMag } from '../../mag'
import { type Bag, clamp, ease, hash, ink, noise2 } from '../../mesh'
import { ball } from '../../shapes'
import type { Stage } from '../../stage'
import { BARREL_PANES, FLOW, type Sheet } from '../../water'
import { MAT, type P3 } from './kit'

/**
 * The Big One: a wave as high as a house that breaks round the road. All of it
 * is water, so it throws no shadow on whoever is inside, and what swims in its
 * wall shows through.
 */

/** Between the hollow and the outside, by the angle round it. */
type Skin = readonly [turn: number, thick: number, foam: number]

/** From the crest down its back, which faces the open sea. */
const BACK: readonly Skin[] = [
  [1, 3.4, 0.75],
  [0.93, 4.4, 0.5],
  [0.84, 5, 0.16],
  [0.74, 5.4, 0.04],
  [0.64, 5.8, 0],
  [0.55, 6.2, 0],
]
/** From the crest over the lip and down its front, toward the harbor. */
const FRONT: readonly Skin[] = [
  [-1, 3.4, 0.75],
  [-0.92, 3.2, 0.85],
  [-0.83, 2.4, 0.7],
  [-0.73, 1.7, 0.6],
  [-0.62, 1.3, 0.55],
  [-0.5, 1.2, 0.6],
  [-0.38, 1.5, 0.8],
  [-0.28, 2.6, 1],
]
/** Metres on, and what is left of its height, where the back meets the sea. */
const SLOPE = [
  [5, 0.72],
  [12, 0.44],
  [21, 0.2],
  [32, 0.05],
  [44, -0.08],
] as const

const stations = (s0: number, s1: number, step: number) => {
  const out: number[] = []
  for (let s = s0; s < s1 - 0.1; s += step) out.push(s)
  out.push(s1)
  return out
}

/** Foam where it begins and where it runs up the sand. */
const ends = (s: number) =>
  Math.max(1 - ease(PIPE0, PIPE0 + 16, s), ease(PIPE1 - 20, PIPE1 - 3, s))

export function wave(sheet: Sheet, stage: Stage) {
  const { track } = stage
  const at = (s: number, turn: number, up: number): P3 => {
    const p = sampleAt(track, s, {} as GpSample)
    const lat = turn * reach(p, turn < 0 ? -1 : 1)
    const f = onMag(track, s, lat, up)
    return [f.x, f.y, f.z]
  }
  const put = (p: P3, u: number, v: number, kind: number, k: number) =>
    sheet.vert(p[0], p[1], p[2], u, v, kind, clamp(k, 0, 1))
  /** Rows that face the left of the way they run, or the right. */
  const lay = (rows: number[][], flip: boolean) => {
    sheet.grid(flip ? rows.map((r) => [...r].reverse()) : rows)
    sheet.cut()
  }
  // Farthest first, because water hides nothing by itself. Inside you look
  // ahead, so that is from its end back to its beginning.
  const cuts = stations(PIPE0, PIPE1, 31)
  const outside = (list: readonly Skin[], s: number, side: number) => {
    const pts: { p: P3; k: number }[] = list.map(([turn, thick, foam]) => ({
      p: at(s, turn, -thick * ease(PIPE0 - 6, PIPE0 + 20, s) - 0.25),
      k: foam,
    }))
    const last = pts[pts.length - 1].p
    const p = sampleAt(track, s, {} as GpSample)
    const h = Math.hypot(p.nx, p.nz) || 1
    if (side > 0)
      for (const [out, left] of SLOPE)
        pts.push({
          p: [
            last[0] - (p.nx / h) * out,
            last[1] * left - (left < 0 ? 0.8 : 0),
            last[2] - (p.nz / h) * out,
          ],
          k: left < 0.1 ? 0.25 : 0.02,
        })
    else {
      const wash = 2.5 + noise2(s * 0.13, 4) * 5
      for (const [out, y, k] of [
        [0.8, 0.9, 1],
        [wash, 0.25, 0.85],
        [wash + 5, -0.12, 0.35],
      ])
        pts.push({
          p: [last[0] + (p.nx / h) * out, y, last[2] + (p.nz / h) * out],
          k,
        })
    }
    return pts
  }
  const hull = (list: readonly Skin[], side: number) => {
    for (let c = 0; c + 1 < cuts.length; c++) {
      const rows = stations(cuts[c], cuts[c + 1], 3.1).map((s) => {
        let v = 0
        let old: P3 | null = null
        return outside(list, s, side).map(({ p, k }) => {
          if (old) v += Math.hypot(p[0] - old[0], p[1] - old[1], p[2] - old[2])
          old = p
          return put(p, s, side * v, FLOW.swell, Math.max(k, ends(s) * 0.8))
        })
      })
      lay(rows, side < 0)
    }
  }
  hull(BACK, 1)
  // The hollow, which is also the road.
  const ROUND = BARREL_PANES
  for (let c = cuts.length - 2; c >= 0; c--) {
    const list = stations(cuts[c], cuts[c + 1], 2.2).reverse()
    const rows = list.map((s) =>
      Array.from({ length: ROUND + 1 }, (_, i) => {
        const turn = (i / ROUND) * 2 - 1
        const a = turn * Math.PI
        // The lip comes down on the left, and froths all the way.
        const land = Math.exp(-(((turn + 0.24) / 0.09) ** 2)) * 0.5
        const seam = ease(0.9, 1, Math.abs(turn)) * 0.35
        return put(
          at(s, turn, 0),
          s,
          a,
          FLOW.barrel,
          Math.max(land, seam, ends(s)),
        )
      }),
    )
    lay(rows, true)
  }
  hull(FRONT, -1)
  apron(sheet, stage)
}

/** The swell that lifts whoever comes off the bow, and the wash on the sand. */
function apron(sheet: Sheet, stage: Stage) {
  const p = stage.sample(PIPE0)
  const h = Math.hypot(p.tx, p.tz) || 1
  const [fx, fz] = [p.tx / h, p.tz / h]
  const rows = [
    [-26, -0.3, 0.2],
    [-17, 0.4, 0.3],
    [-9, 1.6, 0.6],
    [-3.5, p.y - 0.35, 0.9],
    [0.6, p.y - 0.03, 1],
  ].map(([ahead, y, k]) =>
    Array.from({ length: 15 }, (_, i) => {
      const lat = ((i / 14) * 2 - 1) * (11 + Math.max(0, -ahead) * 0.7)
      const edge = Math.abs(lat) / (11 + Math.max(0, -ahead) * 0.7)
      const low = y * (1 - ease(0.7, 1, edge)) - ease(0.7, 1, edge) * 0.4
      return sheet.vert(
        p.x + fx * ahead - p.nx * lat,
        low + noise2(lat * 0.3, ahead) * 0.3,
        p.z + fz * ahead - p.nz * lat,
        ahead,
        lat,
        FLOW.swell,
        k,
      )
    }),
  )
  sheet.grid(rows)
  sheet.cut()
}

/** Kelp and fish in the wall of the wave: you see them through the water. */
export function* inTheWave(stage: Stage) {
  const { track } = stage
  for (let i = 0, s = PIPE0 + 30; s < PIPE1 - 34; s += 7.5, i++) {
    const turn = [0.42, -0.55, 0.66, 0.3, -0.72, 0.52][i % 6]
    const p = stage.sample(s)
    const lat = turn * reach(p, 1)
    const [near] = stage.plot.at(s)
    if (i % 3 === 0) kelp(stage, near, s, lat, i)
    else
      for (let k = 0; k < 5; k++) {
        const f = onMag(
          track,
          s + hash(i + k) * 6,
          lat + k * 1.4,
          -1.5 - hash(k) * 0.8,
        )
        fish(near, f, i * 5 + k)
      }
  }
  yield 'kelp'
}

function kelp(stage: Stage, b: Bag, s: number, lat: number, seed: number) {
  const { track } = stage
  const c = ink('#8f7a24')
  const leaf = ['#a08a2a', '#7d6d1e', '#b59b38']
  b.kind = MAT.gloss
  for (let j = 0; j < 3; j++) {
    let old: P3 | null = null
    for (let i = 0; i <= 14; i++) {
      const f = onMag(
        track,
        s + j * 1.7 + Math.sin(i * 0.6 + seed) * 0.7,
        lat + (i - 7) * 1.1,
        -1.4 - 0.4 * Math.sin(i * 0.5 + j),
      )
      const p: P3 = [f.x, f.y, f.z]
      if (old) b.tube(c, ...old, 0.07, ...p, 0.07, 4, false)
      if (i % 2)
        b.lump(
          leaf[(i + j) % 3],
          p[0] + f.fx * 0.6,
          p[1] + f.fy * 0.6 + 0.1,
          p[2] + f.fz * 0.6,
          0.24 + Math.abs(f.fx) * 0.7,
          0.16,
          0.24 + Math.abs(f.fz) * 0.7,
          i + seed,
        )
      old = p
    }
  }
  b.kind = MAT.plain
}

function fish(b: Bag, f: ReturnType<typeof onMag>, seed: number) {
  const c = ['#ff7a1f', '#ff9a35', '#ffd24a', '#4a7de0'][seed % 4]
  const from = b.pos.length
  b.kind = MAT.gloss
  ball(b, c, 0, 0, 0, 0.42, 0.3, 10, 7)
  b.cone(c, 0, -0.18, 0.62, 0.32, 0.5, 4)
  b.kind = MAT.plain
  b.rework(from, (v) => {
    const [x, y, z] = [v.x * 0.45, v.y, v.z * 1.3]
    v.set(
      f.x + f.rx * y + f.ux * x + f.fx * -z,
      f.y + f.ry * y + f.uy * x + f.fy * -z,
      f.z + f.rz * y + f.uz * x + f.fz * -z,
    )
  })
}
