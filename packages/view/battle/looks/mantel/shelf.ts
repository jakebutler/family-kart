import type { ArenaDef, Room } from '../../../../battle'

/** Metres from the floor of a globe down to the shelf. */
export const BASE = 13

/** The mantelpiece and the room around it, measured from the globes. */
export type Shelf = {
  rooms: readonly Room[]
  /** Where keepsakes stand along the back, and a place beyond each end. */
  gaps: [number, number, number]
  ends: [number, number]
  middle: number
  /** The largest globe's rim. */
  r: number
  /** Where the ends, the edge to the room and the chimney are. */
  x0: number
  x1: number
  front: number
  back: number
  top: number
  /** Walls, floor and ceiling of the living room. */
  far: number
  left: number
  right: number
  floor: number
  ceil: number
}

export function shelfOf(def: ArenaDef): Shelf {
  const { rooms } = def
  const r = Math.max(...rooms.map((o) => o.r))
  const xs = rooms.map((o) => o.x)
  const [a, z] = [Math.min(...xs), Math.max(...xs)]
  const middle = (a + z) / 2
  return {
    rooms,
    gaps: [middle - 80, middle, middle + 80],
    ends: [a - r * 1.9, z + r * 1.9],
    middle,
    r,
    x0: middle - 198,
    x1: middle + 198,
    front: -(r * 1.1 + 43),
    back: r * 1.1 + 30,
    top: -BASE,
    far: -345,
    left: middle - 307,
    right: middle + 307,
    floor: -82,
    ceil: 112,
  }
}

/** The ball of glass on a base: its middle above the floor, and its radius. */
export function domeOf(room: Room) {
  const rim = room.r + 0.55
  const up = room.r * 0.4
  return { x: room.x, z: room.z, y: room.y + up, r: Math.hypot(rim, up), rim }
}

/** The opening of the fireplace under the shelf. */
export const hearthOf = (s: Shelf) => ({
  mid: s.middle,
  wide: 150,
  high: 46,
  z: s.front + 34,
})
