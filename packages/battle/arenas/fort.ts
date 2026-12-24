import type { ArenaDef, Swat } from '../types'
import { Builder, finish, room } from './build'

/**
 * Jojo's Box Fort: a maze of cardboard, 11 cells by 7 of 9 m each, drawn
 * below. It looks the same turned round by 180 degrees, so that every corner
 * is as good a start as the next. No aisle runs straight for more than two
 * cells without something in the way, so that everybody meets round corners.
 *
 * Cells: `#` a box to drive on, `=` a corridor with a deck above it, `^v<>` a
 * ramp up that way, `J` the cat's room, `.` a corridor, `~` and `!` a corridor
 * from side to side or up and down with a hump in it, `/` and `\` two corners
 * back to back with a wall between them, `z` and `s` the same with a flap in
 * that wall.
 * Edges: `-` and `|` are walls, `f` a cat flap. A pair of letters is one wall
 * that slides: it begins at the small letter and goes to the capital.
 */
const PLAN = [
  '+ + + + + + + + + + + +',
  ' . . ~ . ~ . .f.B.f. . ',
  '+ +-+-+ + + + + + + + +',
  ' . . > = # = # =b.|v|. ',
  '+a+A+-+f+ +f+ + + + + +',
  ' . = ~ .CJ J Jc. s = . ',
  '+ + +-+-+ + + +-+ + + +',
  ' ! # . . J J J . . # ! ',
  '+ + + +-+ + + +-+-+ + +',
  ' . = s .cJ J JC. ~ = . ',
  '+ + + + + +f+ +f+-+A+a+',
  ' .|^|.b= # = # = < . . ',
  '+ + + + + + + + +-+-+ +',
  ' . .f.B.f. . ~ . ~ . . ',
  '+ + + + + + + + + + + +',
]
const SIZE = 9
export const DECK = 3.4
const WALL = 2.95
const THICK = 1.1
const HUMP = 1.45
/** Patterns in which each pair of sliding walls is out, of four. */
const OUT: Record<string, number[]> = { a: [1, 2], b: [2, 3], c: [0, 1] }
const deg45 = Math.PI / 4
const CAT = 5.6
/** Loose boxes: across the four corners, and in the way of a long look. */
const COVER = [
  { x: -47.4, z: -29.4, w: 5, l: 2.4, h: 2.2, yaw: -deg45, style: 0 },
  { x: 47.4, z: -29.4, w: 5, l: 2.4, h: 1.8, yaw: deg45, style: 2 },
  { x: -25.6, z: 2.4, w: 2.8, l: 2.8, h: 1.6, yaw: 0.3, style: 4 },
  { x: 9.6, z: -10.4, w: 3, l: 2.4, h: 1.7, yaw: 0.5, style: 6 },
]

/** Every edge: its letter, its middle, and whether it runs along x. */
type Edge = { mark: string; x: number; z: number; flat: boolean }

/** Things for one half of the fort, and the same turned round for the other. */
const twice = <P extends { x: number; z: number }>(list: P[]) =>
  list.flatMap((p) => [p, { ...p, x: -p.x || 0, z: -p.z || 0 }])

const SWATS: Swat[] = [
  { x: -19, z: 0, r: 3.7, holeX: -13.5, holeZ: 0 },
  { x: -9.5, z: 4, r: 4.2, holeX: -4, holeZ: 0 },
  { x: 0, z: -18.6, r: 3.6, holeX: 0, holeZ: -13.5 },
].flatMap((s) => [
  s,
  {
    x: -s.x || 0,
    z: -s.z || 0,
    r: s.r,
    holeX: -s.holeX || 0,
    holeZ: -s.holeZ || 0,
  },
])

export function layFort(PLAN: string[]): ArenaDef {
  const rows = (PLAN.length - 1) / 2
  const cols = (Math.max(...PLAN.map((l) => l.length)) - 1) / 2
  const b = new Builder()
  const cellX = (c: number) => (c - (cols - 1) / 2) * SIZE
  const cellZ = (r: number) => (r - (rows - 1) / 2) * SIZE
  const cellAt = (c: number, r: number) => PLAN[2 * r + 1]?.[2 * c + 1] ?? ' '
  const solid = (cell: string) => '#^v<> '.includes(cell)

  /** A wall with a flap in the middle of it. */
  const door = (x: number, z: number, yaw: number, l: number, n: number) => {
    b.flap(x, z, yaw, 4.4, 2.5)
    // Cardboard on both sides of the hole, and a strip above it.
    const w = (l - 4.4) / 2
    for (const s of [-1, 1]) {
      const d = s * (2.2 + w / 2)
      const [jx, jz] = [x + Math.cos(yaw) * d, z + Math.sin(yaw) * d]
      b.box('jamb', jx, jz, w, THICK, WALL, { yaw, style: n })
    }
    b.box('lintel', x, z, 4.4, THICK, WALL, { y0: 2.5, yaw, style: n })
  }

  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const cell = cellAt(c, r)
      const x = cellX(c)
      const z = cellZ(r)
      const style = r * cols + c
      if (cell === '#')
        b.box('stack', x, z, SIZE, SIZE, DECK, { drive: true, style })
      else if (cell === '=')
        b.box('deck', x, z, SIZE, SIZE, DECK, { y0: 2.98, drive: true, style })
      else if ('^v<>'.includes(cell)) {
        const yaw = [0, Math.PI / 2, Math.PI, -Math.PI / 2][
          '^>v<'.indexOf(cell)
        ]
        b.ramp('ramp', x, z, SIZE - THICK, SIZE, yaw, 0, DECK, { style })
      } else if ('~!'.includes(cell))
        for (const s of [1, -1]) {
          const flat = cell === '~'
          const d = (-s * SIZE) / 4
          b.ramp(
            'hump',
            x + (flat ? d : 0),
            z + (flat ? 0 : -d),
            SIZE - THICK,
            SIZE / 2,
            flat ? (s * Math.PI) / 2 : s > 0 ? 0 : Math.PI,
            0,
            HUMP,
            { style },
          )
        }
      else if ('/\\zs'.includes(cell)) {
        const yaw = '/z'.includes(cell) ? -deg45 : deg45
        const l = SIZE * Math.SQRT2
        if ('zs'.includes(cell)) door(x, z, yaw, l, style)
        else b.box('diag', x, z, l, THICK, WALL, { yaw, style })
      }
    }

  const edges: Edge[] = []
  for (let line = 0; line < PLAN.length; line++)
    for (let i = 0; i < PLAN[line].length; i++) {
      const flat = line % 2 === 0
      if (flat === (i % 2 === 0)) continue
      const mark = PLAN[line][i]
      if (mark === ' ' || mark === '+') continue
      edges.push({
        mark,
        x: cellX((i - 1) / 2),
        z: cellZ((line - 1) / 2),
        flat,
      })
    }

  const turn = (e: Edge) => (e.flat ? 0 : Math.PI / 2)
  const gone = new Set<Edge>()
  edges.forEach((e, style) => {
    if (gone.has(e)) return
    const yaw = turn(e)
    if (e.mark === '-' || e.mark === '|')
      b.box('wall', e.x, e.z, SIZE + THICK, THICK, WALL, { yaw, style })
    else if (e.mark === 'f') door(e.x, e.z, yaw, SIZE + THICK, style)
    else if (e.mark >= 'a') {
      // Its other place is the nearest capital that is in line with it.
      const far = (o: Edge) => Math.hypot(o.x - e.x, o.z - e.z)
      const to = edges
        .filter((o) => o.mark === e.mark.toUpperCase() && o.flat === e.flat)
        .sort((p, q) => far(p) - far(q))[0]
      gone.add(to)
      b.box('slider', e.x, e.z, SIZE + THICK - 0.1, THICK * 0.8, WALL - 0.1, {
        id: 'slider-' + e.mark + (e.x > 0 || (!e.x && e.z > 0) ? 2 : 1),
        yaw,
        style,
        slide: { dx: to.x - e.x, dz: to.z - e.z, on: OUT[e.mark] },
      })
    }
  })
  // A post where walls meet or end keeps corners whole.
  const posts = new Set<string>()
  const half = SIZE / 2
  const post = (x: number, z: number) =>
    posts.add([Math.round(x * 10) / 10, Math.round(z * 10) / 10].join())
  for (const e of edges)
    if ('-|f'.includes(e.mark))
      for (const s of [-1, 1])
        post(e.x + (e.flat ? s * half : 0), e.z + (e.flat ? 0 : s * half))
  const hx = (cols * SIZE) / 2
  const hz = (rows * SIZE) / 2
  for (const p of posts) {
    const [x, z] = p.split(',').map(Number)
    if (Math.abs(x) > hx - 1 || Math.abs(z) > hz - 1) continue
    const c = Math.floor((x + hx) / SIZE + 0.01) - 1
    const r = Math.floor((z + hz) / SIZE + 0.01) - 1
    const beside = [0, 1].flatMap((i) =>
      [0, 1].map((j) => cellAt(c + i, r + j)),
    )
    if (!beside.some(solid)) b.disc('post', x, z, 0.85, WALL + 0.02)
  }
  for (const c of COVER) {
    const { x, z, w, l, h: y1, yaw, style } = c
    b.box('carton', x, z, w, l, y1, { yaw, style })
    b.box('carton', -x, -z, w, l, y1, { yaw, style: style + 1 })
  }
  for (const s of [1, -1]) {
    // Up on the deck a pad flings a kart over the edge, onto the cat.
    b.pad(s * -1.6, s * -18, s > 0 ? Math.PI : 0, DECK)
    b.pad(s * -45, s * 11.6, s > 0 ? 0 : Math.PI)
  }
  b.disc('cat', 0, 0, CAT, 2.5, { springy: 9.5, drive: false })
  return finish(b, {
    key: 'fort',
    name: 'Jojo’s Box Fort',
    tag: 'A maze with a very big cat in it',
    pace: 0.63,
    rooms: [
      room({
        id: 'fort',
        name: 'Box Fort',
        hx,
        hz,
        corner: 1.5,
        ceil: 16,
        look: 'fort',
      }),
    ],
    boxes: twice([
      { x: -9.4, z: -9.4, y: 0 },
      { x: 2, z: -18, y: DECK },
      { x: -36, z: 0, y: DECK },
      { x: -36, z: -9, y: 0 },
      { x: -18, z: 0, y: 0 },
      { x: 36, z: -27, y: 0 },
      { x: -18, z: -27, y: 0 },
      { x: -45, z: -19, y: 0 },
      { x: 27, z: -18, y: 0 },
      { x: 0, z: -27, y: 0 },
    ]),
    spawns: [
      { x: -45.6, z: -24, y: 0, yaw: Math.PI },
      { x: 45.6, z: 24, y: 0, yaw: 0 },
      { x: 42, z: -27.6, y: 0, yaw: -Math.PI / 2 },
      { x: -42, z: 27.6, y: 0, yaw: Math.PI / 2 },
    ],
    springs: [],
    swats: SWATS,
    cat: { x: 0, z: 0, r: CAT },
    patterns: 4,
    shakes: false,
    sudden: { kind: 'close', x: 0, z: 0, from: 62, to: 15.5 },
  })
}

export const FORT = layFort(PLAN)
