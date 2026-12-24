import type { Object3D } from 'three'
import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { part } from '../../cast'
import { reach } from '../../land'
import { type Bag, clamp, ease, hash, ink, KIND, noise2 } from '../../mesh'
import { joint } from '../../rig'
import type { Stage } from '../../stage'
import { ISLAND, onBridge, shore } from './coast'

// Karl the fog, whom San Francisco knows by his first name. He lies in the bay
// like a white sea and looks over the rail of the bridge. Each sheet is one
// skin of heaped domes, thick and lit from above, and two of them slide through
// each other slowly, so that the hollows between never stay the same.

const { deck: DECK, cables: DOWN } = JAPANTOWN
export const SHEETS = 2

type P2 = readonly [x: number, z: number]
export type Sheet = {
  /** Corners in rows. */
  rows: { x: number; z: number; y: number; high: number }[][]
}

/** Domes on a grid that is not one, melted together: 0 in a crease, 1 on top. */
function domes(x: number, z: number, size: number, seed: number) {
  const [u, v] = [x / size, z / size]
  const [iu, iv] = [Math.floor(u), Math.floor(v)]
  let sum = 0
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const n = (iu + i) * 7.13 + (iv + j) * 31.7 + seed
      const du = u - iu - i - 0.5 - (hash(n) - 0.5) * 0.7
      const dv = v - iv - j - 0.5 - (hash(n + 3.1) - 0.5) * 0.7
      const r = 0.72 + hash(n + 5.7) * 0.42
      const w = 1 - (du * du + dv * dv) / (r * r)
      if (w > 0) sum += w * w * w * w
    }
  return Math.min(1.12, Math.sqrt(Math.sqrt(sum)))
}

/**
 * Height of a heap above its foot, where `much` of the fog is: it rises
 * steeply from the edge, as clouds do, and rolls on in three sizes.
 */
function heap(x: number, z: number, much: number, big: number, seed: number) {
  if (much <= 0) return { y: -3, high: 0 }
  const a = (noise2(x / 19 + seed, z / 19) - 0.5) * 9
  const b = (noise2(x / 19, z / 19 + seed) - 0.5) * 9
  const one = domes(x + a, z + b, big * 2.1, seed)
  const two = domes(x + b, z - a, big * 0.95, seed + 9)
  const three = domes(x, z, big * 0.42, seed + 17)
  const high = one * 0.56 + two * 0.31 + three * 0.13
  const edge = 1 - (1 - clamp(much * 1.15, 0, 1)) ** 2.2
  return { y: -3 + (3 + big * (0.25 + high * 1.05)) * edge, high: high * edge }
}

/** What has to stay in sight: ships on their way and at their moorings. */
const MOORED: P2[] = [
  [900, 34],
  [936, -44],
  [1004, 30],
  [1040, -32],
  [1088, 40],
]

/** Sheets that `laySea` has already worked out, for each course that is built. */
const laid = new WeakMap<object, Map<string, Sheet>>()

/** Lays the sea a few rows at a time, so that nothing jolts while it loads. */
export function* laySea(stage: Stage) {
  const done = new Map<string, Sheet>()
  laid.set(stage.track, done)
  for (const coarse of [1, 2])
    for (let k = 0; k < SHEETS; k++) {
      const rows: Sheet['rows'] = []
      for (const row of seaRows(stage, k, coarse))
        if (rows.push(row) % (16 * coarse) === 0) yield 'fog'
      done.set(`${k}/${coarse}`, { rows })
      yield 'fog'
    }
}

/** The sea of fog round the bridge. Between its islands one sees the bay. */
export const sea = (stage: Stage, k: number, coarse = 1): Sheet =>
  laid.get(stage.track)?.get(`${k}/${coarse}`) ?? {
    rows: [...seaRows(stage, k, coarse)],
  }

function* seaRows(stage: Stage, k: number, coarse: number) {
  const [S0, S1] = [842, 1134]
  const lats: number[] = [0]
  while (lats[lats.length - 1] < 205)
    lats.push(
      lats[lats.length - 1] + (1.7 + lats[lats.length - 1] * 0.02) * coarse,
    )
  const across = [
    ...lats
      .slice(1)
      .map((l) => -l)
      .reverse(),
    ...lats,
  ]
  const step = 2 * coarse
  for (let s = S0; s <= S1; s += step)
    yield across.map((lat) => {
      const at = onBridge(stage, s, lat, 0)
      const wide = Math.abs(lat)
      // More of it far out, less where one looks straight down.
      let much =
        noise2(s / 41 + k * 7, lat / 41 + 7 - k * 3) * 0.7 +
        noise2(s / 17 - k, lat / 17) * 0.3 -
        0.5 +
        0.17 * ease(20, 120, wide)
      much *= 4.2
      const rim = Math.min(s - S0, S1 - s, 205 - wide)
      much = Math.min(much, rim / 14)
      much = Math.min(much, (Math.abs(s - 958) - 15 - wide * 0.05) / 9)
      for (const [ms, ml] of MOORED)
        much = Math.min(much, (Math.hypot(s - ms, lat - ml) - 15) / 8)
      much = Math.min(much, (shore(at.x, at.z) - 3) / 9)
      const big = 6.5 + ease(16, 130, wide) * 7
      const { y, high } = heap(at.x, at.z, much, big, k * 13.7)
      // The deck and its cars look out of it.
      const low = DECK - 9 + ease(9, 26, wide) * 8
      return { x: at.x, z: at.z, y: Math.min(y, low - (1 - high) * 3), high }
    })
}

/** Where the road runs through the fog, a bank leans on each rail. */
export function banks(stage: Stage, side: number, coarse = 1): Sheet {
  const rows: Sheet['rows'] = []
  for (let s = DOWN + 3; s <= 1268; s += 1.5 * coarse) {
    const p = stage.sample(s)
    const row: Sheet['rows'][number] = []
    for (let i = 0, out = 0; i <= 26; i += coarse) {
      out = 1.6 + i * 1.15 + i * i * 0.03
      // On the left there is a second deck in between.
      if (side < 0) out += 10.6
      const lat = side * (reach(p, side) + out)
      const [x, z] = [p.x - p.nx * lat, p.z - p.nz * lat]
      let much =
        (noise2(s / 13 + side * 5, 3) * 0.75 + noise2(s / 5, 8) * 0.25 - 0.4) *
          3 +
        (out - (side < 0 ? 10.6 : 0)) * 0.05
      const rim = Math.min(s - DOWN - 3, 1268 - s) / 7
      much = Math.min(
        much,
        rim,
        (out - (side < 0 ? 11.6 : 1)) / 3.2,
        (50 - out) / 8,
      )
      // The horn wants to be seen, and so do the sea lions.
      if (side > 0) much = Math.min(much, (Math.abs(s - 1171) - 11) / 5)
      const isle = Math.hypot(x - ISLAND.x, z - ISLAND.z) - ISLAND.r
      much = Math.min(much, isle / 6, shore(x, z) / 5)
      const { y, high } = heap(x, z, much, 4.4 + i * 0.07, side * 5.3)
      row.push({ x, z, y: much > 0 ? p.y - 5.4 + y : p.y - 12, high })
    }
    rows.push(side > 0 ? row : row.reverse())
  }
  return { rows }
}

const TOP = '#ffffff'
const FOLD = '#8f9fcb'

function skin(b: Bag, { rows }: Sheet) {
  const [top, fold] = [ink(TOP), ink(FOLD)]
  const tone = ink(TOP).clone()
  const at = rows.map((row, i) =>
    row.map((p, j) => {
      const a = rows[Math.max(0, i - 1)][j]
      const c = rows[Math.min(rows.length - 1, i + 1)][j]
      const d = row[Math.max(0, j - 1)]
      const e = row[Math.min(row.length - 1, j + 1)]
      const [ux, uy, uz] = [c.x - a.x, c.y - a.y, c.z - a.z]
      const [vx, vy, vz] = [e.x - d.x, e.y - d.y, e.z - d.z]
      let nx = uy * vz - uz * vy
      let ny = uz * vx - ux * vz
      let nz = ux * vy - uy * vx
      if (ny < 0) [nx, ny, nz] = [-nx, -ny, -nz]
      // Light sinks into it, so slopes are softer than they stand.
      const l = Math.hypot(nx, ny, nz) || 1
      tone.copy(fold).lerp(top, ease(0.3, 0.86, p.high))
      return b.put(p.x, p.y, p.z, nx / l, ny / l + 0.45, nz / l, 0, tone)
    }),
  )
  const p = rows[0][0]
  const q = rows[0][1]
  const r = rows[1][0]
  const turned =
    (r.z - p.z) * (q.x - p.x) - (r.x - p.x) * (q.z - p.z) > 0 ? 1 : 0
  for (let i = 0; i + 1 < rows.length; i++)
    for (let j = 0; j + 1 < rows[i].length; j++) {
      if (
        rows[i][j].high +
          rows[i + 1][j].high +
          rows[i][j + 1].high +
          rows[i + 1][j + 1].high <=
        0
      )
        continue
      const [a, c, d, e] = [
        at[i][j],
        at[i][j + 1],
        at[i + 1][j],
        at[i + 1][j + 1],
      ]
      if (turned) {
        b.tri(a, d, c)
        b.tri(c, d, e)
      } else {
        b.tri(a, c, d)
        b.tri(c, e, d)
      }
    }
}

/** Sheets of cotton, each of which can slide by itself. */
export const cotton = (sheets: (coarse: number) => Sheet[]) =>
  function cotton(far: boolean) {
    const root = joint(null, 0, 0, 0)
    sheets(far ? 2 : 1).forEach((sheet, i) => {
      joint(root, 0, 0, 0, (b) => {
        b.kind = KIND.plaster
        b.glow = 0.03
        skin(b, sheet)
        b.glow = 0
      }).name = `sheet${i}`
    })
    return root
  }

/** They breathe, and go nowhere in particular. */
export function drift(root: Object3D, t: number, wide: number, up = 0) {
  for (let i = 0; i < SHEETS; i++)
    part(root, `sheet${i}`).position.set(
      Math.sin(t * 0.05 + i * 2.9) * wide,
      up + Math.sin(t * 0.19 + i * 2.6) * 0.12 * wide,
      Math.cos(t * 0.043 + i * 2.3) * wide,
    )
}

/** Tufts along the edges and on some of the heaps, where the wind tears. */
export function tufts(sheet: Sheet, many: number, size: number) {
  const list = sheet.rows
    .flat()
    .filter((p) => p.high > 0.12)
    .map((p, i) => ({
      p,
      // Edges first: that is where a skin would show that it is one.
      die: hash(i * 1.37 + p.x) * (p.high < 0.42 ? 1 : 5),
    }))
    .sort((a, b) => a.die - b.die)
    .slice(0, many)
  return list.map(({ p }, i) => ({
    x: p.x,
    y: p.y + size * 0.05,
    z: p.z,
    size: size * (0.6 + hash(i * 3.3) * 0.8),
  }))
}
