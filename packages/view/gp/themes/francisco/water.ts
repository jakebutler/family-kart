import { JAPANTOWN } from '../../../../gp/courses/francisco'
import type { Theme } from '../../theme'
import { ease } from '../../mesh'
import { FLOW } from '../../water'

const {
  water: [WATER0],
} = JAPANTOWN

export const water: Theme['water'] = {
  // Out in the bay the water reaches to the horizon.
  wide(s, side) {
    const open = 1 - ease(1088, 1112, s)
    return side > 0 ? 3 + open * 330 : 2.5 + open * 30
  },
  behind(sheet, stage) {
    // The rest of the bay, north of the flight.
    const p = stage.sample(WATER0 - 6)
    const rows: number[][] = []
    for (let j = 0; j <= 14; j++) {
      const row: number[] = []
      for (let i = 0; i <= 14; i++) {
        const lat = -20 + (i / 14) * 367
        const x = p.x - p.nx * lat
        const z = p.z - p.nz * lat - j * 18
        row.push(sheet.vert(x, 0, z, x, z, FLOW.river, 0))
      }
      rows.push(row)
    }
    sheet.grid(rows)
  },
  fog: { color: '#1f8f9c', near: 6, far: 74 },
}
