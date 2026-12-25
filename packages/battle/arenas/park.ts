import type { Spawn, Spot } from '../types'
import { Builder, finish, room } from './build'

/**
 * Balloon Park: a wide, open lawn where everybody sees everybody. Six things
 * stand on it that anybody can name: a bandstand whose floor turns to the
 * music, a broad bridge to go over and under, a fountain that throws whoever
 * drives into it up into the air, two gentle hills, a merry-go-round and a huge
 * present. Only the last two and the sides of the bridge stop a kart, and all
 * of them are round.
 */
const b = new Builder()
const half = Math.PI / 2

/** The middle, a little to the north, so that the bridge has room. */
const MID = { x: 0, z: -4 }
// Up a kerb from all sides. Its roof hangs from balloons, so nothing is in
// the way.
b.disc('bandstand', MID.x, MID.z, 8.5, 0.5, { drive: true, spin: 0.5 })

/** The bridge: its deck, how far out its ramps begin, and their length. */
const DECK = { z: 18.5, wide: 10.5, y: 3, thick: 0.45, end: 9.5, ramp: 13 }
{
  const { z, wide, y, thick, end, ramp } = DECK
  b.box('bridge', 0, z, wide, 2 * end, y, {
    yaw: half,
    y0: y - thick,
    drive: true,
  })
  // Below the deck, the end of a ramp has round corners. These stay lower
  // than the ramp that they reach into, so nobody on top feels them.
  const round = 1.5
  const top = y * (1 - round / ramp)
  for (const s of [-1, 1]) {
    b.ramp('ramp', s * (end + ramp / 2), z, wide, ramp, -s * half, 0, y, {
      style: s < 0 ? 0 : 1,
    })
    b.box('pier', s * (end - round / 2), z, round, wide - 2 * round, top)
    for (const e of [-1, 1])
      b.disc('corner', s * end, z + e * (wide / 2 - round), round, top)
  }
}

// The fountain: the water carries a kart.
b.disc('fountain', -33, MID.z, 5, 0.5, { drive: true })
b.disc('carousel', 33, MID.z, 5, 5.4)
b.disc('gift', -26, -19, 3.6, 4.6)

// Two that face each other across the middle, one up the bridge, and one that
// makes a jump out of a hill.
b.pad(-15.7, MID.z, half)
b.pad(15.7, MID.z, -half)
b.pad(27.5, DECK.z, -half)
b.pad(14.5, -21, half)

/** Boxes abreast for whoever comes along `yaw`, `gap` metres apart. */
const row = (
  x: number,
  z: number,
  yaw: number,
  n: number,
  y = 0,
  gap = 3.5,
): Spot[] =>
  Array.from({ length: n }, (_, i) => {
    const d = (i - (n - 1) / 2) * gap
    return { x: x + Math.cos(yaw) * d, z: z + Math.sin(yaw) * d, y }
  })

/** A place to start from, with a look at the middle. */
const start = (x: number, z: number): Spawn => ({
  x,
  z,
  y: 0,
  yaw: Math.atan2(MID.x - x, z - MID.z),
})

export const PARK = finish(b, {
  key: 'park',
  name: 'Balloon Park',
  tag: 'A wide open lawn, and nowhere to hide',
  pace: 0.6,
  rooms: [
    room({
      id: 'park',
      name: 'Balloon Park',
      hx: 52,
      hz: 38,
      corner: 28,
      ceil: 14,
      look: 'park',
      surface: 'road',
      mounds: [
        { x: -38.5, z: 16, rx: 11, rz: 10.5, h: 2, flat: 0.25 },
        { x: 30, z: -21, rx: 12, rz: 10.5, h: 2, flat: 0.25 },
      ],
    }),
  ],
  boxes: [
    ...row(MID.x, MID.z, 0, 2, 0.5, 5),
    ...row(-21, MID.z, half, 2),
    ...row(21, MID.z, half, 2),
    ...row(0, -28, 0, 3),
    ...row(0, DECK.z, half, 2, DECK.y),
    ...row(0, DECK.z, 0, 2),
    ...row(0, 31, half, 2),
    ...row(-38.5, 16, 0, 2, 2),
    ...row(30, -21, half, 2, 2),
    ...row(37, DECK.z, half, 3),
    ...row(-37, -23, -half / 2, 2),
    ...row(-45, MID.z, 0, 2),
    ...row(45, MID.z, 0, 2),
  ],
  spawns: [start(-28, 9), start(28, 9), start(15, -29), start(-15, -29)],
  springs: [{ x: -33, z: MID.z, y: 0.5, r: 2.6, vy: 11.5, look: 'fountain' }],
  swats: [],
  patterns: 1,
  shakes: false,
  sudden: { kind: 'close', ...MID, from: 54, to: 15 },
})
