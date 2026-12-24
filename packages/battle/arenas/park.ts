import { Builder, finish, room } from './build'

/**
 * Balloon Park: small on purpose. A carousel that turns in the middle, two
 * bouncy drums, two jump ramps and four hedges for a moment's cover.
 */
const b = new Builder()
const half = Math.PI / 2

b.disc('carousel', 0, 0, 6.4, 0.5, { drive: true, spin: 0.62 })
b.disc('pole', 0, 0, 1.5, 6)
for (const s of [-1, 1]) {
  b.disc('drum', s * 15, s * 2, 2.6, 2.3, { bumper: 9 })
  // Drive up from the short side and fly over the hedge.
  b.ramp('ramp', s * 21, s * -13.5, 6.4, 7, s * half, 0, 1.9, { kick: 7.5 })
  b.ramp('ramp', s * -4, s * 15.5, 6.4, 7, s * half, 0, 1.9, { kick: 7.5 })
  b.box('hedge', s * 27.5, s * 5.5, 1.7, 9, 1.5)
  b.box('hedge', s * -12, s * 9.5, 8, 1.7, 1.5)
  b.box('bench', s * 8.5, s * -19.5, 4.4, 1.7, 1.2)
  b.pad(s * 32, s * -3, s > 0 ? Math.PI : 0)
  b.pad(s * -12, s * 20, s * half)
}

export const PARK = finish(b, {
  key: 'park',
  name: 'Balloon Park',
  tag: 'Small, round and nowhere to hide',
  pace: 0.6,
  rooms: [
    room({
      id: 'park',
      name: 'Balloon Park',
      hx: 36,
      hz: 24,
      corner: 9,
      look: 'park',
      surface: 'road',
    }),
  ],
  boxes: [
    { x: 0, z: -11.5, y: 0 },
    { x: 0, z: 11.5, y: 0 },
    { x: 3.9, z: 0, y: 0.5 },
    { x: -3.9, z: 0, y: 0.5 },
    { x: 23, z: 17, y: 0 },
    { x: -23, z: -17, y: 0 },
    { x: 31, z: -13, y: 0 },
    { x: -31, z: 13, y: 0 },
    { x: 21.5, z: 1, y: 0 },
    { x: -21.5, z: -1, y: 0 },
  ],
  spawns: [
    { x: -30, z: -9, y: 0, yaw: 1.9 },
    { x: 30, z: 9, y: 0, yaw: 1.9 - Math.PI },
    { x: 27, z: -19, y: 0, yaw: -1.35 },
    { x: -27, z: 19, y: 0, yaw: Math.PI - 1.35 },
  ],
  springs: [],
  swats: [],
  patterns: 1,
  shakes: false,
  sudden: { kind: 'close', x: 0, z: 0, from: 40, to: 9 },
})
