import type { Stage } from '../../stage'
import { FLOW, type Sheet } from '../../water'
import { wild } from './ground'
import { lather } from './surf'

/** Side of one square of open sea. */
const CELL = 30
/** Near the wave they are this many times finer, to carry its foam. */
const FINE = 8

/** The harbor, and the sea as far as the eye reaches. */
export function sea(sheet: Sheet, stage: Stage) {
  const foam = lather(stage.track)
  const add = (x: number, z: number, k = 0) =>
    sheet.vert(x, 0, z, x, z, FLOW.river, k)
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
          const white = [0, 0.5, 1].some((u) =>
            [0, 0.5, 1].some((v) => foam(x + u * CELL, z + v * CELL) > 0),
          )
          const n = white ? FINE : 1
          const rows = Array.from({ length: n + 1 }, (_, b) =>
            Array.from({ length: n + 1 }, (_, a) => {
              const [px, pz] = [x + (a * CELL) / n, z + (b * CELL) / n]
              return add(px, pz, white ? foam(px, pz) : 0)
            }),
          )
          for (let b = 0; b < n; b++)
            for (let a = 0; a < n; a++)
              sheet.idx.push(
                rows[b][a],
                rows[b + 1][a],
                rows[b + 1][a + 1],
                rows[b][a],
                rows[b + 1][a + 1],
                rows[b][a + 1],
              )
        }
      sheet.cut()
    }
}
