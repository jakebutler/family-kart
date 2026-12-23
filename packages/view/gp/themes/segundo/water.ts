import { reach } from '../../land'
import { ease, noise2 } from '../../mesh'
import type { Stage } from '../../stage'
import type { Theme } from '../../theme'
import { FLOW, type Sheet } from '../../water'
import { inland, shoreAt } from './ground'

/** How far the open sea runs out from the road. */
const OPEN = 150

/** Rows of water that carry on from the bay to the north and to the east. */
function ocean(sheet: Sheet, stage: Stage) {
  const [w] = stage.track.water
  const row = (s: number) => {
    const p = stage.sample(s)
    const r = reach(p, 1)
    return [0, 0.2, 0.45, 0.7, 1].map((u) => {
      const lat = r + OPEN * u
      return [p.x - p.nx * lat, p.z - p.nz * lat] as const
    })
  }
  const lay = (rows: (readonly [number, number])[][]) => {
    for (let j = 0; j + 1 < rows.length; j++) {
      sheet.grid(
        [rows[j], rows[j + 1]].map((list) =>
          list.map(([x, z]) => {
            const l = inland(x, z)
            const foam = ease(-9, -1, l) * 0.8
            return sheet.vert(x, 0, z, z, x, FLOW.river, foam)
          }),
        ),
      )
      sheet.cut()
    }
  }
  // North: from the last row of the glide up the coast.
  const north = row(w.s0 - 6)
  lay([
    ...[300, 210, 140, 90, 50, 20].map((d) =>
      [0, 0.2, 0.45, 0.7, 1].map((u, i) => {
        const z = north[i][1] - d
        const x0 = shoreAt(z) + 26
        return [x0 + (north[4][0] - 40 - x0) * u, z] as const
      }),
    ),
    north,
  ])
  // South-east: along the beach and under the bluff.
  const east = row(w.s1 + 8)
  lay([
    east,
    ...[30, 70, 120, 180, 260].map((d) =>
      [0, 0.2, 0.45, 0.7, 1].map((u) => {
        const x = east[0][0] + d
        const z0 = 106 + d * 0.08
        return [x, z0 + (OPEN + 30) * u] as const
      }),
    ),
  ])
}

export const water: NonNullable<Theme['water']> = {
  wide(s, side) {
    if (side > 0) return OPEN
    return 24 + 26 * ease(812, 850, s) * (1 - ease(980, 1008, s))
  },
  // It opens into the bay, so there is no weir at its upper end.
  calm: true,
  foam(s, edge) {
    return Math.max(0, noise2(s / 7, edge / 3) - 0.86) * 3
  },
  behind() {},
  front: ocean,
  fog: { color: '#1f93a8', near: 5, far: 70 },
}
