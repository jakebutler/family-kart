import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import type { Stage } from '../../stage'
import { FLOW, type Sheet } from '../../water'
import { FALLS_ALL } from './cascade'
import { FALLS } from './falls'
import { POND } from './ground'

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

export function behind(sheet: Sheet, stage: Stage) {
  const sample = stage.sample.bind(stage)
  // The river on the rim, before it goes over: see cascade.ts.
  const feeder: number[][] = []
  for (let out = 11; out <= 51; out += 10) {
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
  shafts(sheet, stage)
}

/** The river fills the gorge from wall to wall. */
export const wide = (s: number) => (s > 690 && s < 960 ? 6 : 1.6)

export function front(sheet: Sheet, stage: Stage) {
  const { land } = stage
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
          s + e * 1.1,
          FLOW.draft,
          (e ? 0 : k * 1.5) * Math.min(1, (1 - h) * 3.4) * (h ? 1 : 0.5),
        ),
      )
    })
    sheet.grid(rows)
    sheet.cut()
  }
}

/** Where the falls land, the river boils. */
export const churn = (stage: Stage) =>
  FALLS_ALL.slice(0, 6).map(({ s0, s1, side, power }) => {
    const p = stage.sample((s0 + s1) / 2)
    const lat = side * (reach(p, side) - 0.5)
    return {
      x: p.x - p.nx * lat,
      z: p.z - p.nz * lat,
      r: (s1 - s0) / 2 + (power === 1 ? 5 : 2.5),
      power,
    }
  })
