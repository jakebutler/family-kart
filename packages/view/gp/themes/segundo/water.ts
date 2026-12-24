import type { Theme } from '../../theme'
import { FLOW } from '../../water'

/** The ocean, from under the bluff to beyond the haze. */
export const water: NonNullable<Theme['water']> = {
  calm: true,
  front(sheet) {
    sheet.flat(-700, -520, -196, 470, 0, FLOW.river, 0.05, 32)
    sheet.flat(-196, 86, 150, 470, 0, FLOW.river, 0.05, 32)
  },
  fog: { color: '#1f93a8', near: 5, far: 70 },
}
