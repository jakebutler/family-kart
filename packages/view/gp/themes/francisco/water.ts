import { ease, noise2 } from '../../mesh'
import type { Theme } from '../../theme'
import { FLOW } from '../../water'
import { ISLAND, shore } from './coast'

/** The bay reaches from the quays of the market to the open sea. */
const BAY = [-40, 560, -330, 620] as const

/** Top of the sea of fog. The deck of the bridge clears it by a few metres. */
export const FOG_TOP = 13

export const water: Theme['water'] = {
  calm: true,
  behind(sheet) {
    const [x0, x1, z0, z1] = BAY
    // Only where there is water: the town hides the rest.
    const step = 24
    for (let z = z0; z < z1; z += step * 4) {
      const rows: number[][] = []
      let any = false
      for (let j = 0; j <= 4; j++) {
        const row: number[] = []
        for (let x = x0; x <= x1; x += step) {
          const pz = z + j * step
          const wet = shore(x, pz)
          any ||= wet > -30
          const foam = 0.5 * (1 - ease(0, 9, Math.abs(wet - 3)))
          row.push(sheet.vert(x, 0, pz, x, pz, FLOW.river, foam))
        }
        rows.push(row)
      }
      if (any) sheet.grid(rows)
      sheet.cut()
    }
  },
  front(sheet, stage) {
    // A sea of fog, layer upon layer, with swells that roll in from the ocean.
    const [x0, x1, z0, z1] = [44, 540, -230, 330]
    const [nx, nz] = [34, 38]
    // Phones have no strength to spare for glass over glass.
    const LAYERS = stage.caps.phone ? 3 : 6
    const bank = (x: number, z: number) => {
      const isle = Math.hypot(x - ISLAND.x, z - ISLAND.z)
      // It thins towards the market and leaves holes to look down through.
      const holes = ease(0.3, 0.62, noise2(x / 37 + 2, z / 37 + 8))
      return (
        ease(2, 34, shore(x, z)) *
        ease(52, 120, x - Math.max(0, z - 60) * 0.1) *
        (0.35 + 0.65 * holes) *
        (0.55 + 0.45 * ease(30, 70, isle))
      )
    }
    const thick = Array.from({ length: (nx + 1) * (nz + 1) }, (_, i) => {
      const x = x0 + ((x1 - x0) * (i % (nx + 1))) / nx
      const z = z0 + ((z1 - z0) * Math.floor(i / (nx + 1))) / nz
      return bank(x, z) * ease(0, 70, Math.min(x1 - x, z - z0, z1 - z))
    })
    for (let layer = 0; layer < LAYERS; layer++) {
      const v = layer / (LAYERS - 1)
      const rows: number[][] = []
      for (let j = 0; j <= nz; j++) {
        const row: number[] = []
        for (let i = 0; i <= nx; i++) {
          const x = x0 + ((x1 - x0) * i) / nx
          const z = z0 + ((z1 - z0) * j) / nz
          const swell = noise2(x / 46 + 5, z / 46) * 5
          const y = 2.5 + v * (FOG_TOP - 6) + swell * (0.25 + v * 0.75)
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
}
