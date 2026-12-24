import type { Room, Spawn, Spot, Spring } from '../types'
import { Builder, finish, room } from './build'

/**
 * The Mantelpiece: four snow globes on a shelf over a fire, each with a small
 * town in it. The only way from one to the next is through a portal, and from
 * each globe there is one to each of the others. Every town has a storey of
 * its own to climb to, and a loop round something in the middle.
 */
const b = new Builder()
const GAP = 78
const deg = (a: number) => (a * Math.PI) / 180
const at = (i: number) => (i - 1.5) * GAP

const DECK = 3.2
/** Room under a deck. */
const UNDER = 2.75
const over = { y0: UNDER, drive: true }

const rooms: Room[] = [
  room({
    id: 'snoqualmie',
    name: 'Snoqualmie',
    x: at(0),
    r: 29,
    ceil: 16,
    look: 'globe',
    mounds: [{ x: at(0) + 13, z: 13.5, rx: 9, rz: 8, h: 1.9, flat: 0.1 }],
  }),
  room({
    id: 'lindsay',
    name: 'Lindsay',
    x: at(1),
    r: 28,
    ceil: 16,
    look: 'globe',
  }),
  room({
    id: 'longbeach',
    name: 'Long Beach',
    x: at(2),
    r: 29,
    ceil: 16,
    look: 'globe',
    // The coaster lands in a dip, and shoots up again out of it.
    mounds: [
      { x: at(2) - 8.5, z: -12.5, rx: 6.5, rz: 5.4, h: -1.9 },
      { x: at(2) - 18.6, z: -10.5, rx: 5.6, rz: 5.4, h: 1.8 },
    ],
  }),
  room({
    id: 'sanfrancisco',
    name: 'San Francisco',
    x: at(3),
    r: 30,
    ceil: 17,
    look: 'globe',
    mounds: [
      { x: at(3) + 8, z: 3, rx: 17, rz: 17, h: 4.6, flat: 0.3 },
      { x: at(3) - 13, z: -5, rx: 8, rz: 14, h: -1.3 },
    ],
  }),
]
const springs: Spring[] = []

// Snoqualmie: over the falls, behind the water, and off along the trestle.
{
  const x = at(0)
  b.ramp('path', x - 18, -12, 6, 11, deg(90), 0, DECK)
  b.ramp('path', x + 18, -12, 6, 11, deg(-90), 0, DECK)
  for (const s of [-1, 1])
    b.box('rock', x + s * 9.2, -12, 6.6, 8, DECK, { drive: true })
  b.box('ledge', x, -12, 11.8, 8, DECK, over)
  b.flap(x, -8.05, 0, 11.8, UNDER, 'veil')
  // Straight as an arrow over the whole valley, and out through the glass.
  b.box('trestle', x - 9.6, 8.6, 5.4, 33.2, DECK, over)
  for (const z of [0, 8.4, 16.8])
    for (const s of [-1, 1])
      b.disc('trestleleg', x - 9.6 + s * 2.35, z, 0.34, UNDER)
  b.patch({ x: x + 0.5, z: -1.6, r: 5.4, look: 'pool', surface: 'dirt' })
  springs.push({
    x: x + 0.5,
    z: 6.6,
    y: 0,
    r: 1.7,
    vy: 13.4,
    to: [x, -13],
    look: 'geyser',
  })
  b.box('cabin', x + 20.5, 0.5, 4.4, 5.4, 3.4, { yaw: deg(-12) })
  b.box('log', x + 11, -3.4, 7.4, 1.5, 1.4, { yaw: deg(28) })
  b.box('log', x - 18.5, 3.6, 6.4, 1.5, 1.4, { yaw: deg(-52), style: 1 })
  b.disc('boulder', x - 2.6, 12.6, 1.7, 1.6)
  b.disc('boulder', x - 21, -3.4, 1.3, 1.3, { style: 1 })
  for (const [tx, tz] of [
    [5.4, 19.5],
    [-17.5, 13.6],
    [21, 8.4],
    [0.5, 24],
    [-24.1, 3.9],
    [15.4, -21.4],
    [-14.6, -21.6],
    [2.4, -23.4],
  ])
    b.disc('fir', x + tx, tz, 0.8, 6)
}
// Lindsay: a packing shed, a water tower to drive round, and an orchard.
{
  const x = at(1)
  // The shed is open at both ends and has a gate in each long wall.
  for (const s of [-1, 1])
    for (const q of [-1, 1])
      b.box('shedwall', x + 9 + s * 5, -4 + q * 5.6, 0.8, 5.8, UNDER)
  b.box('shedroof', x + 9, -4, 10.8, 17, DECK, over)
  b.ramp('crates', x + 9, -17.4, 4.4, 10, deg(180), 0, DECK)
  b.patch({
    x: x + 9,
    z: -4,
    hx: 2.3,
    hz: 8.5,
    look: 'belt',
    flow: [0, 4.2],
  })
  b.disc('tower', x - 11, -1, 1.9, 9.5)
  b.disc('towerring', x - 11, -1, 6.6, DECK, over)
  for (const a of [20, 110, 200, 290])
    b.disc(
      'towerleg',
      x - 11 + Math.sin(deg(a)) * 5.7,
      -1 - Math.cos(deg(a)) * 5.7,
      0.34,
      UNDER,
    )
  // The belt goes on, up in the air, from the shed to the tower.
  b.box('conveyor', x - 0.4, -2, 4.6, 9.4, DECK, { yaw: deg(90), ...over })
  b.patch({
    x: x - 0.4,
    z: -2,
    y: DECK,
    hx: 4.7,
    hz: 1.7,
    look: 'belt',
    flow: [-3.4, 0],
  })
  b.ramp('crates', x - 11, 10, 5.2, 10, 0, 0, DECK, { style: 1 })
  b.box('truck', x - 1.6, -14.4, 2.6, 6.4, 2.5, { yaw: deg(62) })
  b.box('crate', x - 1, 5, 3, 3, 2.4, { yaw: deg(20) })
  b.box('crate', x + 21, -5.6, 3, 4.6, 1.8, { yaw: deg(-8), style: 1 })
  b.box('crate', x - 22.4, -7, 3, 3.6, 2.2, { yaw: deg(24), style: 2 })
  for (const [tx, tz] of [
    [-3.4, 13],
    [3.4, 10.6],
    [10, 9.6],
    [16.6, 9],
    [0.4, 19.4],
    [7, 17.4],
    [13.6, 16.4],
    [6.4, 24],
    [-20.6, 8],
    [-17.4, 15.6],
  ])
    b.disc('orange', x + tx, tz, 0.75, 4)
}
// Long Beach: a pier into thin air, and a coaster that drops into the sand.
{
  const x = at(2)
  b.ramp('planks', x - 16, 9, 6, 10, deg(90), 0, DECK)
  b.box('pier', x + 1.5, 9, 6, 25, DECK, { yaw: deg(90), ...over })
  for (const px of [-10, -3, 11])
    for (const s of [-1, 1]) b.disc('pile', x + px, 9 + s * 2.6, 0.34, UNDER)
  b.pad(x + 11, 9, deg(90), DECK)
  b.ramp('track', x + 17, -12.5, 5.4, 11, deg(-90), 0, DECK)
  b.box('track', x + 5.8, -12.5, 5.4, 11.4, DECK, { yaw: deg(-90), ...over })
  // The drop: the end of the track throws whoever is quick enough.
  b.ramp('track', x - 1, -12.5, 5.4, 2.2, deg(-90), DECK, DECK + 0.35, {
    y0: UNDER,
    kick: 3.4,
  })
  b.box('track', x + 5.8, -1.9, 4.8, 15.8, DECK, { ...over, style: 1 })
  for (const pz of [-14.9, -10.1])
    for (const px of [0.8, 11]) b.disc('pile', x + px, pz, 0.34, UNDER)
  for (const s of [-1, 1]) b.disc('pile', x + 5.8 + s * 2, -2, 0.34, UNDER)
  springs.push({
    x: x - 9.5,
    z: 0.2,
    y: 0,
    r: 1.8,
    vy: 13,
    to: [x - 5, 9],
    look: 'trampoline',
  })
  b.box('booth', x - 1.4, -3.4, 3.4, 3.4, 3.2, { yaw: deg(45) })
  b.box('hut', x + 15.6, 0.6, 5, 3.2, 2.9, { yaw: deg(-10) })
  b.box('hut', x - 1, 20, 6.4, 3, 2.9, { yaw: deg(6), style: 1 })
  for (const [tx, tz] of [
    [-21.4, 1],
    [-15, 18.6],
    [12.4, 17.8],
    [21.6, -4],
    [-4, -21],
    [11.6, -21.4],
  ])
    b.disc('palm', x + tx, tz, 0.55, 6)
}
// San Francisco: the bridge, and a steep hill with a pagoda on top.
{
  const x = at(3)
  b.ramp('street', x - 13, 17, 6, 10, 0, 0, DECK)
  b.box('bridge', x - 13, -7, 6, 38.2, DECK, over)
  for (const z of [5, -15])
    for (const s of [-1, 1])
      b.disc('bridgetower', x - 13 + s * 3.55, z, 0.55, 11)
  b.patch({ x: x - 13, z: -5, hx: 7, hz: 12, look: 'bay' })
  // From the bridge straight over to the top of the hill.
  b.box('steps', x - 6, 3, 5, 9, DECK, { yaw: deg(90), ...over })
  for (const s of [-1, 1])
    for (const q of [-1, 1])
      b.disc('pillar', x + 8 + s * 3, 3 + q * 3, 0.45, 8.2, {
        style: s + q * 2,
      })
  b.box('pagoda', x + 8, 3, 8.4, 8.4, 12.4, { y0: 8.2 })
  // Rows of painted houses with their backs to the glass.
  ;[22, 36, 50, 108, 122, 136, 150, 214].forEach((a, style) =>
    b.box(
      'house',
      x + Math.sin(deg(a)) * 27.3,
      -Math.cos(deg(a)) * 27.3,
      4.4,
      5.4,
      4 + (style % 3) * 0.4,
      { yaw: deg(a + 90), style },
    ),
  )
  b.box('cablecar', x + 1.4, -16.6, 2.8, 6.6, 2.8, { yaw: deg(74) })
  b.box('steps', x + 3, 21.6, 7, 3, 1.5, { yaw: deg(-14), style: 1 })
  b.pad(x - 4.4, 22, deg(38), 0)
}

const WIDE = 5.6
type Way = [
  room: number,
  /** Direction of the portal from the middle of its globe. */
  dir: number,
  /** Where it stands instead, and how high, if it is not on the ground. */
  spot?: [x: number, y: number, z: number],
]
function portals(color: string, one: Way, two: Way) {
  const n = b.portals.length
  ;[one, two].forEach(([i, dir, spot], k) => {
    const r = rooms[i]
    const yaw = deg(dir)
    const d = r.r - 1.35
    const x = r.x + (spot ? spot[0] : Math.sin(yaw) * d)
    const z = spot ? spot[2] : r.z - Math.cos(yaw) * d
    const y = spot?.[1] ?? 0
    // The posts reach back to the glass, so that nobody is caught behind.
    for (const s of [-1, 1])
      b.box(
        'gate',
        x + Math.sin(yaw) * 0.55 + Math.cos(yaw) * s * (WIDE / 2 + 0.3),
        z - Math.cos(yaw) * 0.55 + Math.sin(yaw) * s * (WIDE / 2 + 0.3),
        0.6,
        1.5,
        y + 4.2,
        { yaw, y0: y && UNDER, clear: true, style: n },
      )
    b.portals.push({
      id: color + i,
      to: n + 1 - k,
      room: i,
      x,
      z,
      y,
      yaw: yaw + Math.PI,
      w: WIDE,
      h: 3.9,
      color,
    })
  })
}
portals('#ff4a4a', [0, 78], [1, 276])
portals('#ffd021', [1, 82], [2, 292])
portals('#3c8cff', [2, 108], [3, 78])
// High up: the end of the trestle is the end of the great bridge.
portals('#35d368', [0, 180, [-9.6, DECK, 23.6]], [3, 0, [-13, DECK, -24.6]])
portals('#b266ff', [0, 262], [2, 352])
portals('#ff9226', [1, 184], [3, 182])

const boxes: Spot[] = [
  [0, 0, -12, 0],
  [0, 0, -12, DECK],
  [0, -9.6, 6, DECK],
  [0, 13, 13.5, 1.9],
  [0, -20, 9, 0],
  [0, 19.6, -5.4, 0],
  [1, 9, -4, 0],
  [1, 9, -1, DECK],
  [1, -15.6, -1, DECK],
  [1, -11, -13.4, 0],
  [1, 3.6, 14.6, 0],
  [1, 18.6, 3, 0],
  [2, -8.5, -12.5, -1.9],
  [2, 5.8, -5, DECK],
  [2, -3, 9, DECK],
  [2, 3, 14.6, 0],
  [2, 19, 6, 0],
  [2, -20, -3.4, 0],
  [3, 8, 3, 4.6],
  [3, -13, -6, DECK],
  [3, -13, -5, -1.3],
  [3, 10, 22, 0],
  [3, 14, -17, 0],
  [3, -22, 8, 0],
].map(([i, x, z, y]) => ({ x: at(i) + x, z, y }))

const spawns: Spawn[] = [
  { x: at(0) + 4, z: 15.5, y: 0, yaw: 0 },
  { x: at(1) + 1, z: 9, y: 0, yaw: 0 },
  { x: at(2) + 14, z: 5, y: 0, yaw: -Math.PI / 2 },
  { x: at(3) - 4, z: 13, y: 0, yaw: deg(60) },
]

export const MANTEL = finish(b, {
  key: 'mantel',
  name: 'The Mantelpiece',
  tag: 'Four snow globes and twelve magic doors',
  pace: 0.62,
  rooms,
  boxes,
  spawns,
  springs,
  swats: [],
  patterns: 1,
  shakes: true,
  sudden: { kind: 'dark' },
})
