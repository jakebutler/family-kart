import type { Stage } from '../../stage'
import { FLOW, type Sheet } from '../../water'
import { wild } from './ground'

/** Side of one square of open sea. */
const CELL = 30

/** The harbor, and the sea as far as the eye reaches. */
export function sea(sheet: Sheet, _stage: Stage) {
  const add = (x: number, z: number) => sheet.vert(x, 0, z, x, z, FLOW.river, 0)
  for (let bz = -420; bz < 660; bz += CELL * 4)
    for (let bx = -900; bx < 420; bx += CELL * 4) {
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          const x = bx + i * CELL
          const z = bz + j * CELL
          const low = Math.min(
            ...[0, 0.5, 1].flatMap((u) =>
              [0, 0.5, 1].map((v) => wild(x + u * CELL, z + v * CELL)),
            ),
          )
          // Water under dry land would only cost.
          if (low > -0.6) continue
          const v = [
            add(x, z),
            add(x + CELL, z),
            add(x, z + CELL),
            add(x + CELL, z + CELL),
          ]
          sheet.idx.push(v[0], v[2], v[3], v[0], v[3], v[1])
        }
      sheet.cut()
    }
}
