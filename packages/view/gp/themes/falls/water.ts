import { spanOf } from '../../../../gp/track'
import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import type { Stage } from '../../stage'
import { FLOW, type Sheet } from '../../water'

/** The great falls stand where the gorge bends, straight ahead of the leap. */
export const FALLS = { s0: 782, s1: 822, top: 37.4 }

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
          -drop * 6,
          s,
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
  const bow = sample(772)
  const arc: number[][] = [[], []]
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI
    const fade = Math.min(1, i / 3, (18 - i) / 3)
    ;[17, 20.4].forEach((r, j) => {
      const o = spot(bow, -7 + Math.cos(a) * r * 0.86)
      arc[j].push(
        sheet.vert(o.x, Math.sin(a) * r, o.z, i, j, FLOW.rainbow, fade),
      )
    })
  }
  sheet.grid(arc)
  sheet.cut()

  // Creeks under the log jump and the trestle.
  const trestle = spanOf(track, 'trestle')
  for (const [s, wide, y] of [
    [393, 5.4, -5.5],
    [trestle.s0 + 38, 7, -6.7],
  ]) {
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
