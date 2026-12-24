import type { Spot, Swat } from '../types'
import { Builder, finish, room } from './build'

/**
 * Jojo's Box Fort: a maze of cardboard, 9 cells by 7 of 10 m each, drawn
 * below. It looks the same turned round by 180 degrees, so that every corner
 * is as good a start as the next.
 *
 * Cells: `#` a box to drive on, `=` a corridor with a deck above it, `^v<>` a
 * ramp up that way, `J` the cat's room, `.` a corridor.
 * Edges: `-` and `|` are walls, `f` a cat flap. A pair of letters is one wall
 * that slides: it begins at the small letter and goes to the capital.
 */
const PLAN = [
  '+ + + + + + + + + +',
  ' . . .f. .a. . . . ',
  '+c+C+ + + + + + + +',
  ' . # = # =A= # < . ',
  '+ + + + + +f+ +-+ +',
  ' .|^|.|J J Jf.b.f. ',
  '+f+ + + + + + + + +',
  ' . .B. J J J .B. . ',
  '+ + + + + + + + +f+',
  ' .f.b.fJ J J|.|v|. ',
  '+ +-+ +f+ + + + + +',
  ' . > # =A= # = # . ',
  '+ + + + + + + +C+c+',
  ' . . . .a. .f. . . ',
  '+ + + + + + + + + +',
]
const SIZE = 10
const DECK = 3.4
const WALL = 2.95
const THICK = 1.1
/** Patterns in which each pair of sliding walls is out, of four. */
const OUT: Record<string, number[]> = { a: [1, 2], b: [2, 3], c: [0, 1] }

const b = new Builder()
const cellX = (c: number) => (c - 4) * SIZE
const cellZ = (r: number) => (r - 3) * SIZE
const cellAt = (c: number, r: number) => PLAN[2 * r + 1]?.[2 * c + 1] ?? ' '
const open = (cell: string) => '.J='.includes(cell)

for (let r = 0; r < 7; r++)
  for (let c = 0; c < 9; c++) {
    const cell = cellAt(c, r)
    const x = cellX(c)
    const z = cellZ(r)
    const style = r * 9 + c
    if (cell === '#')
      b.box('stack', x, z, SIZE, SIZE, DECK, { drive: true, style })
    else if (cell === '=')
      b.box('deck', x, z, SIZE, SIZE, DECK, { y0: 2.98, drive: true, style })
    else if ('^v<>'.includes(cell)) {
      const yaw = { '^': 0, '>': Math.PI / 2, v: Math.PI, '<': -Math.PI / 2 }[
        cell as '^'
      ]
      b.ramp('ramp', x, z, SIZE - THICK, SIZE, yaw, 0, DECK, { style })
    }
  }

/** Every edge: its letter, its middle, and whether it runs along x. */
type Edge = { mark: string; x: number; z: number; flat: boolean }
const edges: Edge[] = []
for (let line = 0; line < PLAN.length; line++)
  for (let i = 0; i < PLAN[line].length; i++) {
    const flat = line % 2 === 0
    if (flat === (i % 2 === 0)) continue
    const mark = PLAN[line][i]
    if (mark === ' ' || mark === '+') continue
    edges.push({
      mark,
      x: ((i - 1) / 2 - 4) * SIZE,
      z: ((line - 1) / 2 - 3) * SIZE,
      flat,
    })
  }

const turn = (e: Edge) => (e.flat ? 0 : Math.PI / 2)
const gone = new Set<Edge>()
edges.forEach((e, style) => {
  if (gone.has(e)) return
  if (e.mark === '-' || e.mark === '|')
    b.box('wall', e.x, e.z, SIZE + THICK, THICK, WALL, { yaw: turn(e), style })
  else if (e.mark === 'f') {
    b.flap(e.x, e.z, turn(e), 4.4, 2.5)
    // Cardboard on both sides of the hole, and a strip above it.
    const w = (SIZE + THICK - 4.4) / 2
    for (const s of [-1, 1]) {
      const d = s * (2.2 + w / 2)
      b.box(
        'jamb',
        e.x + (e.flat ? d : 0),
        e.z + (e.flat ? 0 : d),
        w,
        THICK,
        WALL,
        { yaw: turn(e), style },
      )
    }
    b.box('lintel', e.x, e.z, 4.4, THICK, WALL, {
      y0: 2.5,
      yaw: turn(e),
      style,
    })
  } else if (e.mark >= 'a') {
    // Its other place is the nearest capital that is in line with it.
    const far = (o: Edge) => Math.hypot(o.x - e.x, o.z - e.z)
    const to = edges
      .filter((o) => o.mark === e.mark.toUpperCase() && o.flat === e.flat)
      .sort((p, q) => far(p) - far(q))[0]
    gone.add(to)
    b.box('slider', e.x, e.z, SIZE + THICK - 0.1, THICK * 0.8, WALL - 0.1, {
      id: 'slider-' + e.mark + (e.x > 0 ? 2 : 1),
      yaw: turn(e),
      style,
      slide: { dx: to.x - e.x, dz: to.z - e.z, on: OUT[e.mark] },
    })
  }
})
// A post where walls meet or end keeps corners whole.
const posts = new Set<string>()
for (const e of edges)
  if ('-|f'.includes(e.mark))
    for (const s of [-1, 1])
      posts.add([e.x + (e.flat ? s * 5 : 0), e.z + (e.flat ? 0 : s * 5)].join())
for (const p of posts) {
  const [x, z] = p.split(',').map(Number)
  if (Math.abs(x) > 44 || Math.abs(z) > 34) continue
  const beside = [0, 1].flatMap((i) =>
    [0, 1].map((j) => cellAt((x - 5) / SIZE + 4 + i, (z - 5) / SIZE + 3 + j)),
  )
  if (beside.every(open)) b.disc('post', x, z, 0.85, WALL + 0.02)
}

// Loose boxes that break up the long outer corridors, mirrored like the rest.
const cover: [x: number, z: number, w: number, l: number, h: number][] = [
  [-24, -33, 5, 3.4, 1.9],
  [14, -27.4, 4.6, 3.6, 2.3],
  [27, -33, 5.4, 3.2, 1.6],
  [-43, -13.5, 3, 5, 2.2],
  [-37.2, 6, 3, 4.4, 1.7],
  [-13.2, -13, 3.2, 3.2, 1.5],
  [12.6, -7.6, 3, 4.2, 1.8],
]
cover.forEach(([x, z, w, l, h], i) => {
  for (const s of [1, -1])
    b.box('carton', s * x, s * z, w, l, h, { style: i * 2 + (s > 0 ? 0 : 1) })
})

// Up on the deck a pad flings a kart over the edge, onto the cat.
b.pad(-1.6, -21, Math.PI, DECK)
b.pad(1.6, 21, 0, DECK)
b.pad(-40, 21, 0)
b.pad(40, -21, Math.PI)
b.pad(-16, 0.5, -Math.PI / 2)
b.pad(16, -0.5, Math.PI / 2)

const CAT = 5.6
b.disc('cat', 0, 0, CAT, 2.5, { springy: 9.5, drive: false })

const mirrored = (list: Spot[]) =>
  list.flatMap((p) => [p, { x: -p.x || 0, z: -p.z || 0, y: p.y }])
const swats: Swat[] = [
  { x: -20, z: -10, r: 3.6, holeX: -15, holeZ: -10 },
  { x: -10.5, z: 3, r: 4.2, holeX: -4, holeZ: 0 },
  { x: 1, z: -20, r: 3.8, holeX: 1, holeZ: -14.5 },
]

export const FORT = finish(b, {
  key: 'fort',
  name: 'Jojo’s Box Fort',
  tag: 'A maze with a very big cat in it',
  pace: 0.58,
  rooms: [
    room({
      id: 'fort',
      name: 'Box Fort',
      hx: 45,
      hz: 35,
      corner: 1.5,
      ceil: 16,
      look: 'fort',
    }),
  ],
  boxes: mirrored([
    { x: -40, z: -30, y: 0 },
    { x: 5, z: -30, y: 0 },
    { x: -20, z: -20, y: 0 },
    { x: 11, z: -20, y: 0 },
    { x: 0, z: -11, y: 0 },
    { x: 11, z: 11, y: 0 },
    { x: -40, z: 1, y: 0 },
    { x: -30, z: 0, y: 0 },
    { x: -21, z: 9, y: 0 },
    { x: -8, z: -21, y: DECK },
    { x: 20, z: -20, y: DECK },
    { x: 41, z: -11, y: 0 },
  ]),
  spawns: [
    { x: -41, z: -27, y: 0, yaw: Math.PI },
    { x: 41, z: 27, y: 0, yaw: 0 },
    { x: 41, z: -31, y: 0, yaw: -Math.PI / 2 },
    { x: -41, z: 31, y: 0, yaw: Math.PI / 2 },
  ],
  springs: [],
  swats: swats.flatMap((s) => [
    s,
    { x: -s.x, z: -s.z, r: s.r, holeX: -s.holeX, holeZ: -s.holeZ },
  ]),
  cat: { x: 0, z: 0, r: CAT },
  patterns: 4,
  shakes: false,
  sudden: { kind: 'close', x: 0, z: 0, from: 58, to: 15.5 },
})
