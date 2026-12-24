// Where things are. The living room is a box of its own under the golden hill;
// the drain, the creek and the lawn are worlds twelve times too big. What can
// be seen from where is settled by ROOMS, so that small and big never meet.
import { ROSEMARY, yAt } from '../../../../gp/courses/rosemary'
import type { Room } from '../../scenery'

export const R = ROSEMARY
export const LAP = 1442

/** The floor of the living room, and its walls. */
export const ROOM = {
  y: yAt(60),
  top: yAt(60) + 29,
  x0: -21,
  x1: 78.4,
  z0: -79,
  z1: 41,
} as const

export const roomAt = (s: number) => s >= R.room[0] || s < R.room[1]
export const smallAt = (s: number) =>
  s >= R.toys[0] || s < R.toys[1] || (s >= R.drain[0] && s < R.drain[1])

const TOWN = [
  [201, 799],
  [1201, 1399],
] as const
const HOUSE = [
  [1401, LAP],
  [0, 199],
] as const
const GARDEN = [921, 1239] as const

export const ROOMS: readonly Room[] = [
  { s0: 0, s1: 190, sees: HOUSE },
  { s0: 190, s1: 214, sees: [[161, 399]] },
  { s0: 214, s1: 800, sees: TOWN },
  { s0: 800, s1: 914, sees: [[761, 959]] },
  { s0: 914, s1: R.lawn[1], sees: [GARDEN] },
  { s0: R.lawn[1], s1: 1386, sees: TOWN },
  {
    s0: 1386,
    s1: LAP,
    sees: [
      [1361, LAP],
      [0, 199],
    ],
  },
]
