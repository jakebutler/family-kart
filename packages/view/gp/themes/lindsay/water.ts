import { sampleAt } from '../../course'
import { reach } from '../../land'
import type { Stage } from '../../stage'
import { FLOW, type Sheet } from '../../water'
import { FLUME, SLIDE } from './place'

/** Water runs down the flume and shoots into the canal. */
export function front(sheet: Sheet, stage: Stage) {
  const { track } = stage
  for (let s0 = FLUME; s0 < SLIDE + 6; s0 += 34) {
    const rows: number[][] = []
    const s1 = Math.min(SLIDE + 6, s0 + 34)
    for (let s = s0; s <= s1; s += 2) {
      const p = sampleAt(track, s)
      const l = reach(p, -1)
      const r = reach(p, 1)
      const row: number[] = []
      for (let i = 0; i <= 6; i++) {
        const u = [0, 0.05, 0.25, 0.5, 0.75, 0.95, 1][i]
        const lat = -l + (l + r) * u
        const edge = i === 0 || i === 6 ? 0.6 : 0
        // White streaks with green water between them down the last slope.
        const quick = s > 742 ? [0, 0.3, 0.12, 0.34, 0.1, 0.32, 0][i] : 0.08
        row.push(
          sheet.vert(
            p.x - p.nx * lat,
            p.y + 0.16,
            p.z - p.nz * lat,
            s,
            lat,
            FLOW.creek,
            Math.max(edge, quick),
          ),
        )
      }
      rows.push(row)
    }
    sheet.grid(rows)
    sheet.cut()
  }
  // Two spouts fill it.
  const p = sampleAt(track, FLUME + 3)
  for (const side of [-1, 1]) {
    const lat = side * 10.4
    const x = p.x - p.nx * lat
    const z = p.z - p.nz * lat
    const rows = [0, 0.3, 0.65, 1].map((u) =>
      [-1, 0, 1].map((k) => {
        const inward = side * (1 + u * 3.4)
        return sheet.vert(
          x + p.nx * inward + p.tx * k * 1.1,
          p.y + 3.3 - 3 * u * u,
          z + p.nz * inward + p.tz * k * 1.1,
          u * 22,
          k * 1.2,
          FLOW.creek,
          k ? 0.34 : 0.12,
        )
      }),
    )
    sheet.grid(rows)
    sheet.cut()
  }
}
