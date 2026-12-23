import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import type { Stage } from '../../stage'
import { FLOW, type Sheet } from '../../water'
import { FALLS } from './falls'
import { POND, verge } from './ground'

const spot = (p: GpSample, lat: number) => ({
  x: p.x - p.nx * lat,
  z: p.z - p.nz * lat,
})

/** The pool boils where the falls land. */
export function foam(s: number, edge: number) {
  return (
    Math.max(0, 1 - Math.max(0, FALLS.s0 - s, s - FALLS.s1) / 14) *
    Math.max(0, 1 - edge / 15)
  )
}

/** Smaller falls on the walls of the gorge: from, to, side, top and thickness. */
export const CASCADES: [
  s0: number,
  s1: number,
  side: number,
  top: number,
  k: number,
][] = [
  [730, 738, -1, 37, 0.9],
  [840, 850, -1, 30, 1],
  [762, 768, 1, 19.6, 0.8],
  [806, 816, 1, 16, 1],
  [874, 880, -1, 21, 0.8],
]

/** Water that jumps from ledge to ledge down a wall of rock. */
function cascade(
  sheet: Sheet,
  stage: Stage,
  s0: number,
  s1: number,
  side: number,
  top: number,
  k: number,
) {
  const n = 14
  const cols: number[][] = []
  for (let s = s0; s <= s1; s += 2) {
    const p = stage.sample(s)
    const foot = p.y - p.ny * side * reach(p, side)
    const rungs = verge(p, side, foot, stage.land)
    if (!rungs) return
    // How far back the rock is at a height, seen from the river.
    const out = (y: number) => {
      for (let i = 1; i < rungs.length; i++) {
        const [o0, y0] = rungs[i - 1]
        const [o1, y1] = rungs[i]
        if (y1 >= y && y1 > y0)
          return o0 + ((o1 - o0) * Math.max(0, y - y0)) / (y1 - y0)
      }
      return rungs[rungs.length - 1][0]
    }
    const col: number[] = []
    let run = 0
    for (let j = 0; j <= n; j++) {
      const y = top * (1 - j / n) - 0.2
      const o = spot(p, side * (reach(p, side) + Math.max(-0.4, out(y) - 0.7)))
      const edge = s === s0 || s === s1 ? 0.4 : 1
      run += top / n
      col.push(sheet.vert(o.x, y, o.z, run * 2.6, s * 1.7, FLOW.fall, edge * k))
    }
    cols.push(col)
  }
  sheet.grid(side < 0 ? cols : cols.reverse())
  sheet.cut()
}

export function behind(sheet: Sheet, stage: Stage) {
  for (const c of CASCADES) cascade(sheet, stage, ...c)
  shafts(sheet, stage)
  const { track } = stage
  const w = track.water[0]
  const lip = track.glide[0].s
  const sample = stage.sample.bind(stage)
  // The great falls, from the river on the rim to the pool.
  const curve: [number, number][] = [
    [9, 0.2],
    [5.4, 0],
    [2.2, -1.6],
    [0.9, -7],
    [0.4, -18],
    [0.1, -FALLS.top - 0.4],
  ]
  const falls: number[][] = []
  curve.forEach(([out, drop], j) => {
    const row: number[] = []
    for (let s = FALLS.s0; s <= FALLS.s1; s += 4) {
      const p = sample(s)
      const o = spot(p, -reach(p, -1) - out)
      const edge = Math.min(1, (s - FALLS.s0 + 1) / 5, (FALLS.s1 - s + 1) / 5)
      row.push(
        sheet.vert(
          o.x,
          FALLS.top + drop,
          o.z,
          -drop * 2.6,
          s * 1.7,
          FLOW.fall,
          0.45 + edge * 0.7,
        ),
      )
    }
    falls.push(row)
  })
  sheet.grid(falls)
  const feeder: number[][] = []
  for (let out = 7; out <= 47; out += 10) {
    const row: number[] = []
    for (let i = 0; i <= 4; i++) {
      const p = sample(FALLS.s0 + ((FALLS.s1 - FALLS.s0) * i) / 4)
      const o = spot(p, -reach(p, -1) - out)
      row.push(
        sheet.vert(o.x, FALLS.top + 0.25, o.z, -out, i * 10, FLOW.creek, 0.2),
      )
    }
    feeder.push(row)
  }
  sheet.grid(feeder)
  sheet.cut()
  // Two small cascades beside the leap.
  for (const side of [-1, 1]) {
    const rows: number[][] = []
    for (let s = lip + 4; s <= w.s0 + 4; s += 4) {
      const p = sample(s)
      const row: number[] = []
      for (let i = 0; i <= 2; i++) {
        const lat = side * (reach(p, side) - 0.4 - i * 1.6)
        const o = spot(p, lat)
        row.push(
          sheet.vert(
            o.x,
            p.y - p.ny * lat + 0.35,
            o.z,
            (s - lip) * 8,
            i * 1.6 + side * 9,
            FLOW.fall,
            i === 1 ? 1.1 : 0.55,
          ),
        )
      }
      rows.push(side < 0 ? row : row.reverse())
    }
    sheet.grid(rows)
  }
}

export function front(sheet: Sheet, stage: Stage) {
  const { track, land } = stage
  const sample = stage.sample.bind(stage)
  // A wide, faint bow in the spray. It has no hard edge and no hard end.
  const bow = sample(806)
  const arc: number[][] = [[], [], []]
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI
    const fade = 0.62 * Math.min(1, i / 9, (28 - i) / 9)
    ;[25, 28, 31].forEach((r, j) => {
      const o = spot(bow, 1 + Math.cos(a) * r * 0.62)
      arc[j].push(
        sheet.vert(o.x, Math.sin(a) * r - 1, o.z, i, j / 2, FLOW.rainbow, fade),
      )
    })
  }
  sheet.grid(arc)
  sheet.cut()

  // The creek under the log jump runs into the pond below the trestle.
  sheet.flat(258, -104, 338, -26, POND.y, FLOW.river, 0.05, 20)
  for (const [s, wide, y] of [[393, 5.4, -5.5]]) {
    const p = sample(s)
    const rows: number[][] = []
    for (let lat = -54; lat <= 54; lat += 9) {
      const o = spot(p, lat)
      const bend = Math.sin(lat * 0.07) * 3
      rows.push(
        [-1, -0.5, 0.5, 1].map((e) => {
          const along = e * wide + bend
          return sheet.vert(
            o.x + p.tx * along,
            Math.max(y, Math.min(y + 1.5, land.height(o.x, o.z) + 0.2)),
            o.z + p.tz * along,
            lat,
            e * wide,
            FLOW.creek,
            Math.abs(e) === 1 ? 0.6 : 0.1,
          )
        }),
      )
    }
    sheet.grid(rows)
    sheet.cut()
  }
}

/** Beams of light between the old trees. */
function shafts(sheet: Sheet, stage: Stage) {
  for (const [s, lat, wide, k] of [
    [204, -13, 3.4, 0.5],
    [222, 14, 4, 0.55],
    [238, -14, 3, 0.45],
    [256, 12.5, 3.6, 0.55],
    [264, -12.5, 4.2, 0.5],
    [282, 14, 3.2, 0.5],
    [298, -13, 3.8, 0.55],
    [316, 13, 4.2, 0.5],
    [330, -13.5, 3.2, 0.5],
    [532, 13, 3.6, 0.4],
    [586, 15, 4, 0.4],
  ]) {
    const p = stage.sample(s)
    const o = spot(p, lat)
    const y = stage.land.height(o.x, o.z)
    // They lean with the morning sun, and widen on their way down.
    const rows = [0, 0.4, 0.75, 1].map((h) => {
      const up = h * 21
      const w = wide * (1 - h * 0.45)
      return [-1, 0, 1].map((e) =>
        sheet.vert(
          o.x + p.nx * up * 0.34 + p.tx * e * w,
          y + up,
          o.z + p.nz * up * 0.34 + p.tz * e * w,
          s * 3,
          s + e * w * 2.4,
          FLOW.draft,
          (e ? 0 : k * 1.5) * Math.min(1, (1 - h) * 3.4) * (h ? 1 : 0.5),
        ),
      )
    })
    sheet.grid(rows)
    sheet.cut()
  }
}
