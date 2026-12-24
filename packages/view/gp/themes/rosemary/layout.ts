// Where things are. The living room is a box of its own under the golden hill;
// the drain, the creek and the lawn are worlds twelve times too big. What can
// be seen from where is settled by ROOMS, so that small and big never meet.
import { ROSEMARY, yAt } from '../../../../gp/courses/rosemary'
import type { GpTrack } from '../../../../gp/types'
import type { Room } from '../../scenery'

export const R = ROSEMARY
export const LAP = 1442

/** The floor of the living room, and its walls. */
export const ROOM = {
  y: yAt(60),
  top: yAt(60) + 29,
  x0: -21,
  x1: 78.4,
  z0: -90,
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
// From the creek one looks back into the pipe.
const GARDEN = [881, 1239] as const

export const ROOMS: readonly Room[] = [
  { s0: 0, s1: 146, sees: HOUSE },
  // Through the pet door one looks down the cardboard tunnel.
  {
    s0: 146,
    s1: 190,
    sees: [
      [1401, LAP],
      [0, 239],
    ],
  },
  { s0: 190, s1: 214, sees: [[161, 399]] },
  { s0: 214, s1: 800, sees: TOWN },
  { s0: 800, s1: 914, sees: [[761, 959]] },
  { s0: 914, s1: R.lawn[1], sees: [GARDEN] },
  { s0: R.lawn[1], s1: 1380, sees: TOWN },
  {
    s0: 1380,
    s1: LAP,
    sees: [
      [1361, LAP],
      [0, 199],
    ],
  },
]

/** The station whose chunk holds a thing in the living room. */
export function roomSpot(track: GpTrack, x: number, z: number) {
  let best = 0
  let far = Infinity
  for (const p of track.samples) {
    if (p.s > 197 && p.s < 1404) continue
    const d = (p.x - x) ** 2 + (p.z - z) ** 2
    if (d < far) {
      far = d
      best = p.s
    }
  }
  return best
}

/** From where to where the play mat, the tape and the foam tiles lie. */
export const LAID = {
  mat: [35, 111],
  tape: [111, 167],
  foam: [167, 193],
} as const
