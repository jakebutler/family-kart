import { Builder, finish, room } from './build'

/**
 * Balloon Park: small on purpose. A bandstand in the middle whose floor turns
 * to the music, a bridge, a fountain that shoots whoever drives into it up
 * into the air, two hills, and hedges for a moment's cover.
 */
const b = new Builder()
const half = Math.PI / 2
const deg = (a: number) => (a * Math.PI) / 180

// The middle: up a kerb from all sides, and between the pillars.
b.disc('bandstand', 0, 0, 6.6, 0.5, { drive: true, spin: 0.62 })
for (let i = 0; i < 6; i++) {
  const a = deg(i * 60 + 30)
  b.disc('pillar', Math.sin(a) * 5.9, -Math.cos(a) * 5.9, 0.28, 4.6, {
    style: i,
  })
}
b.disc('bandroof', 0, 0, 7.2, 6.4, { y0: 4.6 })

// A bridge to jump off, or to hide under.
b.ramp('ramp', -11, -15.4, 5.6, 9, half, 0, 2.9)
b.ramp('ramp', 11, -15.4, 5.6, 9, -half, 0, 2.9, { style: 1 })
b.box('bridge', 0, -15.4, 5.6, 13, 2.9, { yaw: half, y0: 2.4, drive: true })

// The fountain: the water carries a kart.
b.disc('fountain', 0, 15.6, 3.7, 0.5, { drive: true })

for (const s of [-1, 1]) {
  // Drive up from the back and fly towards the middle.
  b.ramp('ramp', s * -25, s * -12, 6, 7, s * half, 0, 1.9, {
    kick: 7.5,
    style: 2,
  })
  b.box('hedge', s * 29.4, s * 6.4, 1.7, 8.4, 1.6)
  b.box('hedge', s * 12.6, s * -5.4, 1.7, 7, 1.6, { yaw: deg(s * 24) })
  b.box('bed', s * 13.4, s * 7.4, 6.4, 2.2, 0.9, { yaw: deg(-38) })
  b.box('bed', s * 22.6, s * -3, 2.2, 5.4, 0.9, { yaw: deg(12), style: 1 })
  b.disc('tree', s * 22, s * 18.8, 0.7, 5, { style: s })
  b.disc('tree', s * 32, s * -8.4, 0.7, 5, { style: s * 2 })
  b.disc('tree', s * 8.6, s * 21.4, 0.7, 5, { style: s * 3 })
  b.pad(s * 34, s * -1, s > 0 ? Math.PI : 0)
  b.pad(s * 15, s * 13.4, s * half)
}
b.box('picnic', 17, 20.6, 2.4, 2.6, 0.9, { yaw: deg(-8) })
b.box('picnic', -17, -20.6, 2.4, 2.6, 0.9, { yaw: deg(-8), style: 1 })
b.box('stall', -29.4, 17.8, 4.6, 3, 3.2, { yaw: deg(45) })
b.box('stall', 29.4, -17.8, 4.6, 3, 3.2, { yaw: deg(225), style: 1 })

export const PARK = finish(b, {
  key: 'park',
  name: 'Balloon Park',
  tag: 'Small, round and nowhere to hide',
  pace: 0.6,
  rooms: [
    room({
      id: 'park',
      name: 'Balloon Park',
      hx: 38,
      hz: 26,
      corner: 10,
      ceil: 14,
      look: 'park',
      surface: 'road',
      mounds: [
        { x: -21.5, z: 9, rx: 8, rz: 7, h: 1.9, flat: 0.15 },
        { x: 21.5, z: -11, rx: 7.4, rz: 6.4, h: 1.7, flat: 0.15 },
      ],
    }),
  ],
  boxes: [
    { x: 0, z: -15.4, y: 2.9 },
    { x: 0, z: -15.4, y: 0 },
    { x: 0, z: 0, y: 0.5 },
    { x: -21.5, z: 9, y: 1.9 },
    { x: 21.5, z: -11, y: 1.7 },
    { x: 26, z: 18, y: 0 },
    { x: -26, z: -20, y: 0 },
    { x: 33.4, z: 11, y: 0 },
    { x: -33.4, z: -9, y: 0 },
    { x: 6.4, z: 9.6, y: 0 },
    { x: -6.4, z: 9.6, y: 0 },
  ],
  spawns: [
    { x: -31, z: -14.5, y: 0, yaw: Math.PI * 0.85 },
    { x: 31, z: 16, y: 0, yaw: -Math.PI * 0.15 },
    { x: 22, z: -20.5, y: 0, yaw: -1.35 },
    { x: -20, z: 21, y: 0, yaw: Math.PI - 1.35 },
  ],
  springs: [{ x: 0, z: 15.6, y: 0.5, r: 1.9, vy: 11.5, look: 'fountain' }],
  swats: [],
  patterns: 1,
  shakes: false,
  sudden: { kind: 'close', x: 0, z: 0, from: 42, to: 9.5 },
})
