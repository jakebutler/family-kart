import { BARREL, PIPE0, PIPE1 } from '../../../../gp/courses/longbeach'
import { sampleAt } from '../../../../gp/track'
import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import { onMag } from '../../mag'
import type { Model } from '../../stamps'
import { type Bag, clamp, ease, hash, ink, noise2 } from '../../mesh'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { BARREL_PANES, FLOW, type Sheet } from '../../water'
import { MAT, type P3 } from './kit'
import { strokes } from './strokes'

/**
 * The Big One: a wave as high as a house that breaks round the road. All of it
 * is water, so it throws no shadow on whoever is inside, and what swims in its
 * wall shows through.
 */

/** Between the hollow and the outside, by the angle round it. */
type Skin = readonly [turn: number, thick: number, foam: number]

/** From the crest down its back, which faces the open sea. */
const BACK: readonly Skin[] = [
  [1, 3.4, 0.62],
  [0.93, 4.4, 0.4],
  [0.84, 5, 0.14],
  [0.74, 5.4, 0.04],
  [0.64, 5.8, 0],
  [0.55, 6.2, 0],
]
/** From the crest over the lip and down its front, toward the harbor. */
const FRONT: readonly Skin[] = [
  [-1, 3.4, 0.62],
  [-0.92, 3.4, 0.5],
  [-0.83, 2.8, 0.34],
  [-0.73, 2.1, 0.24],
  [-0.62, 1.6, 0.2],
  [-0.5, 1.4, 0.26],
  [-0.38, 1.7, 0.5],
  [-0.28, 2.8, 0.85],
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
  // Pieces share the row where they meet, so that light runs on across it.
  const hull = (list: readonly Skin[], side: number) => {
    const row = (s: number) => {
      let v = 0
      let old: P3 | null = null
      return outside(list, s, side).map(({ p, k }, i) => {
        if (old) v += Math.hypot(p[0] - old[0], p[1] - old[1], p[2] - old[2])
        old = p
        // Torn: here a sheet of foam, there clear water.
        const torn = k * (0.45 + 1.1 * noise2(s * 0.11 + i * 0.4, i * 0.7))
        const froth = Math.max(torn, ends(s) * 0.55)
        return put(p, s, side * v, FLOW.swell, froth)
      })
    }
    let last = row(cuts[0])
    for (let c = 0; c + 1 < cuts.length; c++) {
      const rows = [
        last,
        ...stations(cuts[c], cuts[c + 1], 3.1)
          .slice(1)
          .map(row),
      ]
      last = rows[rows.length - 1]
      lay(rows, side < 0)
    }
  }
  hull(BACK, 1)
  // The hollow, which is also the road.
  const ROUND = BARREL_PANES
  const ring = (s: number) =>
    Array.from({ length: ROUND + 1 }, (_, i) => {
      const turn = (i / ROUND) * 2 - 1
      // The lip comes down on the left, and froths all the way.
      const sway = turn + 0.24 + noise2(s * 0.06, 3) * 0.05 - 0.025
      const land =
        Math.exp(-((sway / 0.075) ** 2)) * (0.3 + 0.4 * noise2(s * 0.16, 9))
      const seam = ease(0.9, 1, Math.abs(turn)) * 0.3
      const white = Math.max(land, seam, ends(s) * 0.82)
      return put(at(s, turn, 0), s, turn * Math.PI, FLOW.barrel, white)
    })
  let first = ring(PIPE1)
  for (let c = cuts.length - 2; c >= 0; c--) {
    const list = stations(cuts[c], cuts[c + 1], 2.2)
      .reverse()
      .slice(1)
    const rows = [first, ...list.map(ring)]
    first = rows[rows.length - 1]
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
    [-26, -0.3, 0.1],
    [-17, 0.4, 0.2],
    [-9, 1.6, 0.34],
    [-3.5, p.y - 0.35, 0.5],
    [0.6, p.y - 0.03, 0.7],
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
  secret(stage)
  yield* froth(stage)
}

/**
 * The secret of the course: on the roof of the wave, where only those come who
 * drive upside down, somebody has kept a place for a nap.
 */
function secret(stage: Stage) {
  const { track } = stage
  const s0 = PIPE0 + 128
  const roof = Math.PI * BARREL
  const [near] = stage.plot.at(s0 + 8)
  near.kind = MAT.foam
  near.glow = 0.25
  const text = (words: string, d: number, high: number, wide: number) => {
    for (const line of strokes(words))
      pipe(
        near,
        '#ffffff',
        line.map(([x, y]): P3 => {
          const f = onMag(track, s0 + d + y * high, roof + x * wide, 0.06)
          return [f.x, f.y, f.z]
        }),
        0.13,
        7,
      )
  }
  text('RESERVED', 0, 3.4, 2)
  text('FOR JOJO', 5, 3.4, 2)
  near.glow = 0
  // Her basket, with a cushion. It is not empty for long.
  const f = onMag(track, s0 + 14, roof, 0)
  const from = near.pos.length
  near.kind = MAT.straw
  const rim: [number, number][] = [
    [0, 0.06],
    [1.3, 0.06],
    [1.62, 0.3],
    [1.72, 0.66],
    [1.56, 0.8],
    [1.44, 0.62],
    [1.3, 0.36],
  ]
  lathe(near, (j) => (j % 2 ? '#b9843f' : '#d9a85e'), 0, 0, 0, rim, 36)
  near.kind = MAT.fabric
  near.lump('#ff5f86', 0, 0.42, 0, 1.3, 0.24, 1.3, 4, 3)
  near.kind = MAT.plain
  near.rework(from, (v) => {
    const [x, y, z] = [v.x, v.y, -v.z]
    v.set(
      f.x + f.rx * x + f.ux * y + f.fx * z,
      f.y + f.ry * x + f.uy * y + f.fy * z,
      f.z + f.rz * x + f.uz * y + f.fz * z,
    )
  })
}

const FOAM = ['#f4fbfd', '#e3f3f8', '#ffffff', '#d3eaf2']
/** Four heaps of foam. Hundreds of them stand along the wave. */
const HEAPS = [0, 1, 2, 3].map((seed): Model => ({
  key: `foam ${seed}`,
  size: 1.2,
  hues: ['#ffffff'],
  reach: [16, 45, 130, Infinity],
  draw(b, level) {
    b.kind = MAT.foam
    b.slot = 1
    // White water glows with all the light inside it.
    b.glow = 0.34
    const [n, fine] = [
      [26, 2],
      [16, 1],
      [8, 0],
      [3, 0],
    ][level]
    b.crisp = level > 0
    // Low and ragged: bubbles on bubbles, or it would be a boulder.
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + seed * 1.3
      const out = Math.sqrt((i + 0.4) / n) * 0.95
      const k = (1.2 - out) * 0.42 + hash(i * 3 + seed) * 0.13
      const wide = level > 1 ? k * 1.6 : k
      const y = (1 - out * out) * 0.5 * (0.5 + hash(i + seed * 7) * 0.7)
      const [x, z] = [Math.cos(a) * out, Math.sin(a) * out]
      b.lump('#ffffff', x, y, z, wide, wide * 0.8, wide, i + seed, fine)
    }
    b.glow = 0
    b.crisp = false
    b.kind = MAT.plain
  },
}))

/** Heaps of foam: along the crest, where the lip lands, and at both ends. */
function* froth(stage: Stage) {
  const { track } = stage
  const heap = (s: number, [x, y, z]: P3, r: number, seed: number) => {
    const w = r * (0.9 + hash(seed) * 0.5)
    const h = r * (0.62 + hash(seed * 3) * 0.3)
    const at = {
      x,
      y,
      z,
      turn: seed * 1.9,
      size: [w, h, r] as const,
      hues: [FOAM[seed % 4]],
    }
    for (const b of stage.plot.at(Math.min(PIPE1 - 1, s)))
      b.stamp(HEAPS[seed % 4], at)
  }
  const on = (s: number, turn: number, up: number): P3 => {
    const p = stage.sample(s)
    const lat = turn * reach(p, turn < 0 ? -1 : 1)
    const f = onMag(track, s, lat, up)
    return [f.x, f.y, f.z]
  }
  // Outside, the foot of the falling water boils.
  for (let s = PIPE0 + 6, i = 0; s < PIPE1 - 4; s += 0.8, i++) {
    const p = stage.sample(s)
    const h = Math.hypot(p.nx, p.nz) || 1
    const foot = on(s, -0.28, -2.9)
    const out = hash(i * 1.7) ** 1.6 * 9
    const r = (1.7 - out * 0.13) * (0.45 + hash(i * 5) * 0.75)
    const y = Math.max(-0.2, 1.1 - out * 0.3)
    heap(s, [foot[0] + (p.nx / h) * out, y, foot[2] + (p.nz / h) * out], r, i)
  }
  yield 'boil'
  // Its crest is torn, which shows against the sky from everywhere.
  for (let s = PIPE0 + 12, i = 0; s < PIPE1 - 14; s += 1.3, i++) {
    const turn = 0.98 + (hash(i * 3) - 0.5) * 0.14
    const r = 0.4 + hash(i * 7) ** 2 * 1.2
    const side = turn > 1 ? turn - 2 : turn
    heap(s, on(s, side, -3.5 - r * 0.15), r, i + 200)
  }
  yield 'crest'
  // The mouth, and where it runs out over the sand.
  for (let i = 0; i < 150; i++) {
    const end = i % 2
    const s = end ? PIPE1 - 1 - hash(i) * 9 : PIPE0 + hash(i) * 5
    const turn = (hash(i * 3.1) * 2 - 1) * 0.95
    // Never on the way of those who drive in or out.
    if (Math.abs(turn) < 0.36) continue
    heap(
      s,
      on(s, turn, -0.4 - hash(i * 9) * 1.4),
      0.35 + hash(i * 5) * 0.75,
      i + 400,
    )
  }
  for (let i = 0; i < 40; i++) {
    const side = i % 2 ? 1 : -1
    const p = stage.sample(PIPE1 + hash(i) * 12 - 4)
    const lat = side * (10.5 + hash(i * 3) * 12)
    const r = 0.35 + hash(i * 7) * 0.8
    const [x, z] = [p.x - p.nx * lat, p.z - p.nz * lat]
    heap(
      PIPE1 - 2,
      [x, Math.max(0.1, stage.land.height(x, z) + 0.1), z],
      r,
      i + 600,
    )
  }
  yield 'ends'
}

/**
 * The outside of the falling lip, seen from inside, would be painted over the
 * wall of the hollow, because water does not hide what is behind it. This
 * sheet does: it faces the lens only from inside, and has no colour.
 */
export function veil(track: Stage['track'], b: Bag, home: P3) {
  const c = ink('#ffffff')
  const rows = stations(PIPE0 + 2, PIPE1 - 2, 4).map((s) =>
    Array.from({ length: 15 }, (_, i) => {
      const p = sampleAt(track, s, {} as GpSample)
      const turn = -1 + (i / 14) * 0.98
      const f = onMag(track, s, turn * reach(p, -1), -0.55)
      return b.vert(f.x - home[0], f.y - home[1], f.z - home[2], c)
    }),
  )
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i < 14; i++)
      b.quad(rows[j][i], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1])
}

function kelp(stage: Stage, b: Bag, s: number, lat: number, seed: number) {
  const { track } = stage
  const c = ink('#8f7a24')
  const leaf = ['#a08a2a', '#7d6d1e', '#b59b38']
  b.kind = MAT.gloss
  b.crisp = true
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
          1,
        )
      old = p
    }
  }
  b.crisp = false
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
