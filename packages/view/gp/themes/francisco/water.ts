import { JAPANTOWN } from '../../../../gp/courses/francisco'
import type { GpSample } from '../../../../gp/types'
import type { Theme } from '../../theme'
import { ease, noise2 } from '../../mesh'
import { FLOW } from '../../water'
import { shore } from './road'

const {
  water: [WATER0],
  lip,
} = JAPANTOWN

export const water: Theme['water'] = {
  calm: true,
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
  front(sheet, stage) {
    // A sea of fog, layer upon layer. It hides the bay, but not the pond.
    const flight: GpSample[] = []
    for (let s = lip; s < 1140; s += 6) flight.push(stage.sample(s))
    const [x0, x1, z0, z1] = [-430, -96, -400, 84]
    const [nx, nz] = [26, 38]
    // Phones have no strength to spare for glass over glass.
    const LAYERS = stage.caps.phone ? 3 : 6
    const thick = Array.from({ length: (nx + 1) * (nz + 1) }, (_, i) => {
      const x = x0 + ((x1 - x0) * (i % (nx + 1))) / nx
      const z = z0 + ((z1 - z0) * Math.floor(i / (nx + 1))) / nz
      let near = Infinity
      let at = 0
      for (const p of flight) {
        const d = Math.hypot(p.x - x, p.z - z)
        if (d < near) [near, at] = [d, p.s]
      }
      // Thin below the flyers, so that the rings and the landing show.
      const lane = 0.62 + 0.38 * ease(10, 40, near)
      const end =
        near < 90 ? 1 - ease(1050, 1096, at) * (1 - ease(40, 90, near)) : 1
      const rim = ease(0, 60, Math.min(x - x0, z - z0, z1 - z))
      return ease(-4, 26, shore(x, z)) * lane * end * rim
    })
    for (let layer = 0; layer < LAYERS; layer++) {
      const v = layer / (LAYERS - 1)
      const rows: number[][] = []
      for (let j = 0; j <= nz; j++) {
        const row: number[] = []
        for (let i = 0; i <= nx; i++) {
          const x = x0 + ((x1 - x0) * i) / nx
          const z = z0 + ((z1 - z0) * j) / nz
          const swell = noise2(x / 46 + 5, z / 46) * 4.5
          const y = 0.7 + v * 5.4 + swell * (0.25 + v * 0.75)
          row.push(
            sheet.vert(x, y, z, x, v, FLOW.mist, thick[j * (nx + 1) + i]),
          )
        }
        rows.push(row)
      }
      sheet.grid(rows)
      sheet.cut()
    }
  },
  fog: { color: '#1f8f9c', near: 6, far: 74 },
}
