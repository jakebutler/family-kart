/** Places that both the scenery and the cast have to know. North is +n. */

/** Where cars show off beside the row: east, north, bearing and colour. */
export const SHOWS: readonly (readonly [number, number, number, number])[] = [
  [13, 20, 180, 1],
  [-13, 26, 0, 2],
]

/** Where Jojo sleeps: in a hat box on Julia's roof. */
export const ROOF = { x: -12.8, y: 14.1, n: -77, face: 180, size: 3.4 }
