import type { Room, Spawn, Spot } from '../types'
import { Builder, finish, room } from './build'

/**
 * The Mantelpiece: four snow globes on a shelf over a fire, each with a small
 * town in it. The only way from one to the next is through a portal, and from
 * each globe there is one to each of the others.
 */
const b = new Builder()
const GAP = 52
const deg = (a: number) => (a * Math.PI) / 180
const at = (i: number) => (i - 1.5) * GAP

const DECK = 2.8
const UNDER = 2.35

const rooms: Room[] = [
  room({
    id: 'snoqualmie',
    name: 'Snoqualmie',
    x: at(0),
    r: 19,
    ceil: 9,
    look: 'globe',
  }),
  room({
    id: 'lindsay',
    name: 'Lindsay',
    x: at(1),
    r: 18,
    ceil: 9,
    look: 'globe',
  }),
  room({
    id: 'longbeach',
    name: 'Long Beach',
    x: at(2),
    r: 19,
    ceil: 9,
    look: 'globe',
    // A stretch of the old coaster: up, down below the ground, and up again.
    mounds: [
      { x: at(2) - 8.6, z: -8.2, rx: 4.4, rz: 4, h: 1.7 },
      { x: at(2) - 0.6, z: -8.2, rx: 4.8, rz: 4.2, h: -1.7 },
      { x: at(2) + 7.4, z: -8.2, rx: 4.4, rz: 4, h: 1.7 },
    ],
  }),
  room({
    id: 'sanfrancisco',
    name: 'San Francisco',
    x: at(3),
    r: 20,
    ceil: 12,
    look: 'globe',
    mounds: [{ x: at(3), z: 0, rx: 17, rz: 17, h: 4.4, flat: 0.28 }],
  }),
]

// Snoqualmie: over the falls, or behind the water.
{
  const x = at(0)
  b.ramp('path', x - 12, -7.5, 5, 8, deg(90), 0, DECK)
  b.ramp('path', x + 12, -7.5, 5, 8, deg(-90), 0, DECK)
  for (const s of [-1, 1])
    b.box('rock', x + s * 6.4, -7.5, 3.2, 5, DECK, { drive: true })
  // No nook between a path and the glass in which to get lost.
  for (const s of [-1, 1]) b.disc('rock', x + s * 13.6, -12.6, 2.6, 2.4)
  b.box('ledge', x, -7.5, 9.6, 5, DECK, { y0: UNDER, drive: true })
  b.flap(x, -4.9, 0, 9.6, UNDER, 'veil')
  b.patch({ x, z: -1.4, r: 4.6, look: 'pool', surface: 'dirt' })
  b.disc('fir', x - 8.5, 6, 0.8, 5)
  b.disc('fir', x + 8.5, 6, 0.8, 5)
  b.disc('fir', x - 3.6, 9.5, 0.8, 5)
  b.disc('fir', x + 5, 11.6, 0.8, 5)
  b.disc('boulder', x + 1.6, 4.4, 1.5, 1.5)
}
// Lindsay: orange trees in rows, and a packing shed with its belt.
{
  const x = at(1)
  b.box('shedwall', x + 0.7, -1, 0.8, 10, UNDER)
  b.box('shedwall', x + 8.3, -1, 0.8, 10, UNDER)
  b.box('shedroof', x + 4.5, -1, 8.4, 10, DECK, { y0: UNDER, drive: true })
  b.ramp('crates', x - 3.7, -1, 4.6, 8, deg(90), 0, DECK)
  b.patch({
    x: x + 4.5,
    z: -1,
    hx: 2.4,
    hz: 5.6,
    look: 'belt',
    flow: [0, -3.6],
  })
  for (const [tx, tz] of [
    [-10.5, -8.5],
    [-4.5, -11],
    [1.5, -11.5],
    [-11, 6.5],
    [-5, 8],
    [1, 8.5],
    [7, 9],
    [12.6, 3.5],
  ])
    b.disc('orange', x + tx, tz, 0.75, 3.6)
}
// Long Beach: a pier that ends in the air, right before a portal.
{
  const x = at(2)
  b.ramp('planks', x - 11, 6.2, 5.6, 8, deg(90), 0, DECK)
  b.box('pier', x + 0.5, 6.2, 5.6, 15, DECK, {
    yaw: deg(90),
    y0: UNDER,
    drive: true,
  })
  for (const px of [-6, 0.5, 7])
    for (const s of [-1, 1]) b.disc('pile', x + px, 6.2 + s * 2.5, 0.32, UNDER)
  b.pad(x + 4.6, 6.2, deg(90), DECK)
  b.pad(x - 14.4, -7.6, deg(95))
  b.disc('palm', x - 7, 0, 0.5, 5)
  b.disc('palm', x + 6, -0.6, 0.5, 5)
  b.disc('palm', x - 1, 13.6, 0.5, 5)
  b.box('hut', x + 0.4, -15, 4, 2.4, 2.4)
}
// San Francisco: a steep hill with a pagoda on top.
{
  const x = at(3)
  for (const s of [-1, 1])
    for (const q of [-1, 1])
      b.disc('pillar', x + s * 2.7, q * 2.7, 0.42, 7.4, { style: s + q * 2 })
  b.box('pagoda', x, 0, 7.6, 7.6, 11, { y0: 7.4 })
  // Rows of painted houses with their backs to the glass.
  ;[84, 101, 118, 202, 220, 322, 339, 356].forEach((a, style) =>
    b.box(
      'house',
      x + Math.sin(deg(a)) * 17.7,
      -Math.cos(deg(a)) * 17.7,
      3.4,
      4.6,
      3.4 + (style % 3) * 0.3,
      { yaw: deg(a + 90), style },
    ),
  )
  b.pad(x - 1, 15.4, 0, 0)
}

const WIDE = 5.2
/** Direction of each portal as seen from the middle of its globe. */
function portals(
  color: string,
  a: number,
  aimA: number,
  c: number,
  aimC: number,
) {
  const n = b.portals.length
  ;[
    [a, aimA, n + 1],
    [c, aimC, n],
  ].forEach(([i, aim, to]) => {
    const r = rooms[i]
    const yaw = deg(aim)
    const d = r.r - 1.35
    const x = r.x + Math.sin(yaw) * d
    const z = r.z - Math.cos(yaw) * d
    // The posts reach back to the glass, so that nobody is caught behind.
    const back = d + 0.55
    for (const s of [-1, 1])
      b.box(
        'gate',
        r.x + Math.sin(yaw) * back + Math.cos(yaw) * s * (WIDE / 2 + 0.3),
        r.z - Math.cos(yaw) * back + Math.sin(yaw) * s * (WIDE / 2 + 0.3),
        0.6,
        1.5,
        4,
        { yaw, clear: true, style: n },
      )
    b.portals.push({
      id: color + i,
      to,
      room: i,
      x,
      z,
      y: 0,
      yaw: yaw + Math.PI,
      w: WIDE,
      h: 3.7,
      color,
    })
  })
}
portals('#ff4a4a', 0, 98, 1, 300)
portals('#ffd021', 1, 62, 2, 285)
portals('#3c8cff', 2, 109, 3, 280)
portals('#35d368', 3, 40, 0, 262)
portals('#b266ff', 0, 180, 2, 30)
portals('#ff9226', 1, 182, 3, 160)

const boxes: Spot[] = [
  [0, 0, -14.5, 0],
  [0, 0, -7.5, DECK],
  [0, -12.6, 6, 0],
  [0, 12.6, 5.4, 0],
  [1, 4.5, -1, 0],
  [1, 4.5, 2, DECK],
  [1, -8, 1, 0],
  [1, 7.8, -11.8, 0],
  [2, -0.6, -8.2, -1.7],
  [2, 0.5, 6.2, 0],
  [2, -3, 6.2, DECK],
  [2, 13.5, -3, 0],
  [3, 0, 0, 4.4],
  [3, 0, -13.4, 0],
  [3, -13.6, 4, 0],
  [3, 10, 10.6, 0],
].map(([i, x, z, y]) => ({ x: at(i) + x, z, y }))

const spawns: Spawn[] = [
  { x: at(0), z: 13.5, y: 0, yaw: 0 },
  { x: at(1) - 8, z: 11, y: 0, yaw: 0.3 },
  { x: at(2) - 5, z: -3.5, y: 0, yaw: Math.PI },
  { x: at(3) + 7, z: 12.4, y: 0, yaw: -Math.PI / 2 },
]

export const MANTEL = finish(b, {
  key: 'mantel',
  name: 'The Mantelpiece',
  tag: 'Four snow globes and twelve magic doors',
  pace: 0.56,
  rooms,
  boxes,
  spawns,
  springs: [],
  swats: [],
  patterns: 1,
  shakes: true,
  sudden: { kind: 'dark' },
})
