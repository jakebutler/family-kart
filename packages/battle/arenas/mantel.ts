import type { Room, Spawn, Spot, Spring } from '../types'
import { Builder, finish, room } from './build'

/**
 * The Mantelpiece: two great snow globes on a shelf over a fire, each with two
 * towns of the family in it. Wide open snow, one thing to drive over in each,
 * and doors of light: red and blue ones lead to the other globe, and the pair
 * of the globe's own colour faces itself, so that whoever drives in at one
 * side comes out at the other, behind whoever was chasing.
 */
const b = new Builder()
const R = 38
const deg = (a: number) => (a * Math.PI) / 180
/** The middles of the globes. */
const WEST = -53
const EAST = 53

/** How high one drives on the falls and on the bridge. */
const DECK = 3.4
/** Room under the bridge. */
const UNDER = 2.9

const rooms: Room[] = [
  room({
    id: 'snoqualmie-lindsay',
    name: 'Snoqualmie and Lindsay',
    x: WEST,
    r: R,
    ceil: 18,
    look: 'globe',
    mounds: [
      // Lindsay lies on a low hill, with its tower on top.
      { x: WEST + 14, z: 0, rx: 13, rz: 13, h: 1.5, flat: 0.34 },
    ],
  }),
  room({
    id: 'longbeach-sanfrancisco',
    name: 'Long Beach and San Francisco',
    x: EAST,
    r: R,
    ceil: 18,
    look: 'globe',
    mounds: [
      // San Francisco has its hills, Long Beach a dune and a hollow.
      { x: EAST - 18, z: 19.5, rx: 13, rz: 12, h: 3, flat: 0.2 },
      { x: EAST + 18, z: 20, rx: 12, rz: 11, h: 2.1, flat: 0.16 },
      { x: EAST - 18, z: -20, rx: 12, rz: 10, h: 1.7, flat: 0.12 },
      { x: EAST + 17, z: -20, rx: 11, rz: 10, h: -1.5, flat: 0.3 },
    ],
  }),
]
const springs: Spring[] = []

// Snoqualmie: along the glass up over the falls, and down on the other side.
{
  const x = WEST - 28
  for (const s of [-1, 1])
    b.ramp('path', x, s * 14, 12, 13, s < 0 ? Math.PI : 0, 0, DECK)
  b.box('ledge', x, 0, 12, 15.2, DECK, { drive: true })
  // The cliff that the water comes from fills the room up to the glass.
  b.disc('cliff', x - 9, 0, 5.4, 9)
  b.patch({ x: WEST - 17, z: 0, r: 5.2, look: 'pool' })
  springs.push({
    x: WEST - 16,
    z: 0,
    y: 0,
    r: 2,
    vy: 13.6,
    to: [x + 1, 0],
    look: 'geyser',
  })
}
// Lindsay: an orange as big as a house, on a tower.
b.disc('tower', WEST + 14, 0, 3.2, 8)

// The Golden Gate, right through the middle of its globe.
{
  const x = EAST
  const [hw, hl, long] = [6.4, 8, 12.4]
  for (const s of [-1, 1]) {
    b.ramp(
      'street',
      x + s * (hl + long / 2),
      0,
      2 * hw,
      long,
      deg(-90 * s),
      0,
      DECK,
    )
    for (const q of [-1, 1])
      b.disc('bridgetower', x + s * (hl + 0.7), q * (hw - 0.3), 0.95, 13)
  }
  b.box('bridge', x, 0, 2 * hw, 2 * hl, DECK, {
    yaw: deg(90),
    y0: UNDER,
    drive: true,
  })
  springs.push({
    x: x + 17,
    z: -20,
    y: -1.5,
    r: 2.2,
    vy: 14,
    to: [x + 2, -1],
    look: 'trampoline',
  })
}

const WIDE = 9.6
const TALL = 6.2
type Way = [room: number, dir: number]
/** Two doors of one colour, each with its back to the glass. */
function portals(color: string, one: Way, two: Way) {
  const n = b.portals.length
  ;[one, two].forEach(([i, dir], k) => {
    const r = rooms[i]
    const yaw = deg(dir)
    const d = r.r - 1.7
    const x = r.x + Math.sin(yaw) * d
    const z = r.z - Math.cos(yaw) * d
    // Round pots at the sides, up against the glass.
    for (const s of [-1, 1])
      b.disc(
        'gate',
        x + Math.sin(yaw) * 0.5 + Math.cos(yaw) * s * (WIDE / 2 + 0.9),
        z - Math.cos(yaw) * 0.5 + Math.sin(yaw) * s * (WIDE / 2 + 0.9),
        0.95,
        5,
        { clear: true, style: n },
      )
    b.portals.push({
      id: color + i + dir,
      to: n + 1 - k,
      room: i,
      x,
      z,
      y: 0,
      yaw: yaw + Math.PI,
      w: WIDE,
      h: TALL,
      color,
    })
  })
}
portals('#ff3b3b', [0, 52], [1, 0])
portals('#2f86ff', [0, 128], [1, 180])
portals('#2fd45f', [0, 0], [0, 180])
portals('#ffc21a', [1, 270], [1, 90])

/** Boxes in rows, with room for a kart between one and the next. */
const boxes: Spot[] = []
function row(
  x: number,
  z: number,
  y: number,
  n: number,
  /** Along which way they stand abreast. */
  yaw = 0,
) {
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * 3.4
    boxes.push({ x: x + Math.cos(yaw) * u, z: z + Math.sin(yaw) * u, y })
  }
}
row(WEST, -17, 0, 3)
row(WEST, 17, 0, 3)
row(WEST - 28, 0, DECK, 3)
row(WEST + 27, 0, 0, 3)
row(EAST, 0, DECK, 3, deg(90))
row(EAST, -20, 0, 3)
row(EAST, 20, 0, 3)
row(EAST - 25, 0, 0, 2, deg(90))
row(EAST + 25, 0, 0, 2, deg(90))

const spawns: Spawn[] = [
  { x: WEST - 5, z: -26, y: 0, yaw: Math.PI },
  { x: WEST - 5, z: 26, y: 0, yaw: 0 },
  { x: EAST - 5, z: -27, y: 0, yaw: Math.PI },
  { x: EAST + 5, z: 27, y: 0, yaw: 0 },
]

export const MANTEL = finish(b, {
  key: 'mantel',
  name: 'The Mantelpiece',
  tag: 'Two snow globes and eight magic doors',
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
