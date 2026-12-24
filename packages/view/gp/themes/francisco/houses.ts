import { type Bag, hash, ink, KIND } from '../../mesh'
import { lathe, plate } from '../../shapes'
import { one } from './draw'
import {
  BRASS,
  CEDAR,
  CREAM,
  DUSK,
  GOLD,
  INK,
  PAPER,
  PASTEL,
  RED,
} from './palette'

/** Panes for `glass`: warm behind the curtain, or paler. */
const PANES = ['#ffd98a', '#ffca70', '#ffe7ae', '#ffb866']

/** A window with a frame. Some stay dark at night. */
export function pane(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  frame: string,
  seed: number,
  turn = 0,
) {
  const sin = Math.sin(turn)
  const cos = Math.cos(turn)
  b.kind = KIND.glass
  b.phase = hash(seed * 3.3)
  b.box(one(PANES, seed), x + sin * 0.06, y, z + cos * 0.06, w, h, 0.12, {
    y: turn,
  })
  b.phase = 0
  b.kind = KIND.plain
  if (far) return
  b.box(frame, x, y, z, w + 0.34, h + 0.34, 0.1, { y: turn })
  // Curtains, or a blind at half height, so that no two windows are alike.
  const taste = hash(seed * 9.1)
  const cloth = one(
    ['#fff3dc', '#ffc9d2', '#bfe0ea', '#ffdf9a', '#e2472d'],
    seed * 4,
  )
  if (taste < 0.4)
    b.box(
      cloth,
      x + sin * 0.1,
      y + h * 0.27,
      z + cos * 0.1,
      w * 0.96,
      h * 0.44,
      0.08,
      {
        y: turn,
      },
    )
  else if (taste < 0.8)
    for (const s of [-1, 1])
      b.box(
        cloth,
        x + sin * 0.1 + cos * s * w * 0.35,
        y,
        z + cos * 0.1 - sin * s * w * 0.35,
        w * 0.26,
        h * 0.96,
        0.08,
        { y: turn },
      )
  b.box(frame, x + sin * 0.12, y, z + cos * 0.12, w, 0.09, 0.06, { y: turn })
}

export type House = {
  wall?: string
  door?: string
  trim?: string
  /** Storeys above the garage. */
  tall?: number
  roof?: string
  /** 0 a pointed gable, 1 a flat top with a heavy cornice, 2 a round turret, 3 nothing. */
  top?: number
  /** Windows in the wall on this side: -1 or 1. */
  sides?: number
}

/** Storeys above the garage, when nobody says how many. */
export const storeysOf = (seed: number) => (hash(seed * 11) > 0.55 ? 3 : 2)

/**
 * A painted wooden row house, 7.4 m wide, its front at z = 5. It stands on a
 * deep foot, so that it can step down a hill.
 */
export function victorian(b: Bag, far: boolean, seed: number, o: House = {}) {
  const wall = o.wall ?? one(PASTEL, seed * 1.7)
  const trim = o.trim ?? PAPER
  const door =
    o.door ?? one(['#24466b', '#7a3150', '#2f6a5b', '#8a4a2a'], seed * 5)
  const tiles =
    o.roof ?? one(['#5a5f76', '#6b5a6e', '#4f6a72', '#7a5a52'], seed * 7)
  const n = o.tall ?? storeysOf(seed)
  const top = o.top ?? Math.floor(hash(seed * 13) * 3)
  const h = 2.6 + n * 3.2
  const w = 7.4
  b.kind = KIND.stucco
  b.box('#a89f98', 0, -1.4, 0, w - 0.1, 3.4, 10)
  b.kind = far ? KIND.plain : KIND.wood
  b.box(wall, 0, 0.3 + h / 2, 0, w, h - 0.6, 10)
  b.kind = KIND.plain
  // The bay: three storeys of window, pushed out over the pavement.
  const bx = -1.55
  b.kind = far ? KIND.plain : KIND.wood
  b.box(wall, bx, 2.6 + (h - 2.6) / 2, 5.5, 3, h - 2.6, 1.6)
  b.kind = KIND.plain
  for (let k = 0; k < n; k++) {
    const y = 4.3 + k * 3.2
    if (far) {
      pane(b, true, bx, y, 6.3, 2.2, 1.7, trim, seed + k)
      pane(b, true, 2, y, 5, 1.5, 1.7, trim, seed + k + 9)
      continue
    }
    pane(b, false, bx, y, 6.32, 1.3, 1.9, trim, seed + k)
    for (const s of [-1, 1])
      pane(
        b,
        false,
        bx + s * 1.52,
        y,
        5.6,
        0.8,
        1.9,
        trim,
        seed + k + s * 3,
        (s * Math.PI) / 2,
      )
    pane(b, false, 2.05, y, 5.02, 1.2, 1.9, trim, seed + k + 9)
    // A small hood over the window, and a band of trim round the bay.
    b.box(trim, 2.05, y + 1.3, 5.2, 1.9, 0.22, 0.6)
    b.box(trim, bx, y - 1.34, 5.55, 3.3, 0.24, 1.9)
    b.box(door, bx, y - 1.05, 6.34, 2.4, 0.34, 0.1)
  }
  // Windows in a side wall that a cross street leaves open.
  for (const s of [-1, 1])
    if (o.sides && Math.sign(o.sides) === s)
      for (let k = 0; k < n; k++)
        for (const z of [-2.8, 0.2, 3])
          pane(
            b,
            far,
            (s * w) / 2,
            4.3 + k * 3.2,
            z,
            1.2,
            1.7,
            trim,
            seed + k * 5 + z,
            (s * Math.PI) / 2,
          )
  // The garage, and steps up to the front door.
  if (!far) {
    b.box(trim, bx, 1.35, 5.04, 3.1, 2.5, 0.12)
    b.box(door, bx, 1.25, 5.1, 2.7, 2.2, 0.14)
    for (const y of [0.8, 1.4, 2]) b.box(trim, bx, y, 5.18, 2.5, 0.07, 0.06)
    for (let i = 0; i < 4; i++)
      b.box(
        '#cfc4b4',
        2.05,
        0.2 + i * 0.36,
        6.7 - i * 0.42,
        1.9,
        0.4 + i * 0.72,
        0.44,
      )
    b.box(trim, 2.05, 2.5, 5.05, 1.7, 2.7, 0.14)
    b.box(door, 2.05, 2.4, 5.12, 1.2, 2.3, 0.16)
    b.box(GOLD, 2.5, 2.4, 5.24, 0.12, 0.12, 0.1)
  } else b.box(door, bx, 1.25, 5.05, 2.7, 2.2, 0.14)
  // Cornice and roof.
  const y = h + 0.1
  b.box(trim, 0, y, 0.2, w + 0.5, 0.5, 10.8)
  if (!far) {
    for (let i = 0; i < 7; i++)
      b.box(trim, -3.3 + i * 1.1, y - 0.45, 5.35, 0.26, 0.5, 0.5)
    b.box(trim, bx, y - 0.1, 5.9, 3.5, 0.5, 1.7)
  }
  if (top === 0) {
    plate(
      b,
      wall,
      [
        [-w / 2, y + 0.2],
        [w / 2, y + 0.2],
        [0, y + 3.5],
      ],
      5,
      4.7,
    )
    plate(
      b,
      wall,
      [
        [-w / 2, y + 0.2],
        [w / 2, y + 0.2],
        [0, y + 3.5],
      ],
      -4.7,
      -5,
    )
    for (const s of [-1, 1]) {
      const a = Math.atan2(3.4, w / 2)
      b.box(tiles, (s * w) / 4, y + 1.95, 0.2, 5.3, 0.3, 10.8, { z: -s * a })
      if (!far)
        b.box(trim, (s * w) / 4, y + 1.95, 5.65, 5.3, 0.42, 0.24, { z: -s * a })
    }
    if (!far) {
      // A sunburst under the gable.
      for (let i = 0; i < 5; i++) {
        const a = ((i - 2) / 2) * 1.1
        b.box(
          i % 2 ? GOLD : trim,
          Math.sin(a) * 0.8,
          y + 0.75 + Math.cos(a) * 0.75,
          5.06,
          0.24,
          1.3,
          0.12,
          { z: -a },
        )
      }
      b.tube(trim, 0, y + 3.3, 5.6, 0.12, 0, y + 4.6, 5.6, 0.03, 4)
    }
  } else if (top === 1) {
    b.box(tiles, 0, y + 0.45, 0, w, 0.5, 10)
    plate(
      b,
      wall,
      [
        [-3.7, y],
        [3.7, y],
        [3.7, y + 1],
        [1.6, y + 1.2],
        [0, y + 2],
        [-1.6, y + 1.2],
        [-3.7, y + 1],
      ],
      5.1,
      4.8,
      trim,
    )
    if (!far) b.box(GOLD, 0, y + 1.1, 5.14, 0.8, 0.5, 0.1)
  } else if (top === 2) {
    b.box(tiles, 0, y + 0.45, 0, w, 0.5, 10)
    lathe(
      b,
      (j) => (j === 0 ? wall : j === 1 ? trim : tiles),
      bx,
      y,
      4.4,
      [
        [1.8, 0],
        [1.8, 1.7],
        [2.2, 1.9],
        [1.2, 3.2],
        [0, 5.6],
      ],
      far ? 6 : 8,
      Math.PI / 8,
    )
    if (!far) b.tube(GOLD, bx, y + 5.3, 4.4, 0.08, bx, y + 6.6, 4.4, 0.03, 4)
  }
}

/** A closed outline in z and y, drawn out along x. It runs front to back over the top. */
export function loaf(
  b: Bag,
  color: string | ((k: number) => string),
  pts: readonly (readonly [z: number, y: number])[],
  x0: number,
  x1: number,
  ends?: string,
) {
  const n = pts.length
  for (let k = 0; k < n; k++) {
    const p = pts[k]
    const q = pts[(k + 1) % n]
    const c = ink(typeof color === 'string' ? color : color(k))
    const v = [
      b.vert(x0, p[1], p[0], c),
      b.vert(x1, p[1], p[0], c),
      b.vert(x1, q[1], q[0], c),
      b.vert(x0, q[1], q[0], c),
    ]
    b.tri(v[0], v[1], v[2])
    b.tri(v[0], v[2], v[3])
  }
  if (!ends) return
  b.kind = KIND.stucco
  const cz = pts.reduce((a, p) => a + p[0], 0) / n
  const cy = pts.reduce((a, p) => a + p[1], 0) / n
  const e = ink(ends)
  for (const [x, flip] of [
    [x0, false],
    [x1, true],
  ] as const) {
    const hub = b.vert(x, cy, cz, e, 0.9)
    const rim = pts.map(([z, y]) => b.vert(x, y, z, e, 0.9))
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n
      if (flip) b.tri(hub, rim[m], rim[k])
      else b.tri(hub, rim[k], rim[m])
    }
  }
}

/** A tiled roof with swept-up eaves. The ridge runs along x, the street. */
export function kawara(
  b: Bag,
  far: boolean,
  color: string,
  y: number,
  w: number,
  d: number,
  rise: number,
  over = 1.1,
  gable = CREAM,
) {
  const z = d / 2 + over
  const x = w / 2 + over * 0.8
  b.kind = far ? KIND.plain : KIND.tile
  loaf(
    b,
    color,
    [
      [z, y + 0.25],
      [z * 0.55, y + rise * 0.42],
      [0.3, y + rise],
      [-0.3, y + rise],
      [-z * 0.55, y + rise * 0.42],
      [-z, y + 0.25],
      [-z, y - 0.05],
      [z, y - 0.05],
    ],
    -x,
    x,
    gable,
  )
  b.kind = KIND.plain
  if (far) return
  b.box(DUSK, 0, y + rise + 0.22, 0, x * 2 + 0.2, 0.5, 0.7)
  for (const s of [-1, 1]) {
    b.box(DUSK, s * x, y + rise + 0.6, 0, 0.5, 0.9, 0.9)
    b.box(BRASS, 0, y + 0.1, s * z, x * 2, 0.16, 0.1)
  }
}

/** Cloth strips that hang over a shop's door. */
export function noren(
  b: Bag,
  x: number,
  y: number,
  z: number,
  w: number,
  color: string,
  n = 4,
  h = 1.15,
) {
  b.box(CEDAR[1], x, y + 0.05, z, w + 0.5, 0.1, 0.1)
  for (let i = 0; i < n; i++) {
    b.sway = 0.14
    b.phase = hash(x + i)
    b.box(
      color,
      x - w / 2 + ((i + 0.5) * w) / n,
      y - h / 2,
      z,
      w / n - 0.07,
      h,
      0.05,
    )
    b.sway = 0
    b.phase = 0
  }
}

export type Shop = {
  wall: string
  tiles: string
  cloth: string
  /** What the window shows: colours of the goods. */
  goods: readonly string[]
  tall?: number
}
export const SHOPS: readonly Shop[] = [
  {
    wall: '#f3dfbd',
    tiles: '#39507e',
    cloth: '#2c4a8c',
    goods: ['#ff9fbe', '#fff0c8', '#8fd48a'],
  },
  {
    wall: '#7a4a35',
    tiles: '#2f7f76',
    cloth: RED,
    goods: ['#ffcf4a', '#ff7a4a', '#fff0c8'],
  },
  {
    wall: '#e8b9c6',
    tiles: '#5b3f70',
    cloth: '#7a3150',
    goods: ['#ff8fb0', '#b39dec', '#fff0c8'],
    tall: 1,
  },
  {
    wall: '#dfe4e2',
    tiles: '#4a5470',
    cloth: '#2f7f5b',
    goods: ['#6fbf73', '#e8e2b0', '#4fae9b'],
  },
  {
    wall: '#f0c15a',
    tiles: '#8a3f2c',
    cloth: INK,
    goods: ['#89cde9', '#fff0c8', '#ff7a4a'],
    tall: 1,
  },
  {
    wall: '#4f6d92',
    tiles: '#28344f',
    cloth: '#ffcf4a',
    goods: ['#ff5b3a', '#ffcf4a', '#89cde9'],
  },
]

/** A paper screen: warm by day, a lantern by night. */
export function shoji(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  seed: number,
  bars = 3,
) {
  const lit = hash(seed * 2.7) > 0.25
  b.glow = lit ? 0.2 : 0
  b.box(
    lit ? one(['#ffe6b0', '#ffd99a', '#fff0cc'], seed) : '#c9c2c8',
    x,
    y,
    z,
    w,
    h,
    0.12,
  )
  b.glow = 0
  if (far) return
  const wood = '#5b3226'
  for (let i = 0; i <= bars; i++)
    b.box(wood, x - w / 2 + (i * w) / bars, y, z + 0.08, 0.09, h, 0.08)
  for (const k of [-0.5, 0, 0.5])
    b.box(wood, x, y + k * h, z + 0.08, w, 0.09, 0.08)
}

/** A narrow shop with a flat above it, 8 m wide, its front at z = 4. */
export function shop(b: Bag, far: boolean, n: number) {
  const { wall, tiles, cloth, goods, tall = 0 } = SHOPS[n % SHOPS.length]
  const h = 7.4 + tall * 3
  b.kind = KIND.stucco
  b.box(wall, 0, h / 2 - 0.4, 0, 8, h + 0.8, 8)
  b.kind = KIND.plain
  const wood = '#6b3d2a'
  // The open shop front.
  b.box('#3a2430', 0, 1.7, 4.02, 7.4, 3.2, 0.1)
  b.glow = 0.26
  b.box('#ffc56a', -1.2, 1.8, 4.08, 4.4, 2.3, 0.12)
  b.glow = 0
  if (!far) {
    for (const x of [-3.7, 1.15, 3.7]) b.box(wood, x, 1.8, 4.15, 0.3, 3.4, 0.3)
    b.box(wood, -1.2, 0.5, 4.3, 4.6, 0.9, 0.7)
    goods.forEach((c, i) => {
      for (let k = 0; k < 2; k++)
        b.box(
          c,
          -2.9 + i * 1.5 + k * 0.62,
          1.2,
          4.35,
          0.5,
          0.5 + hash(n + i + k) * 0.3,
          0.5,
        )
    })
    for (const x of [-2.3, -1.2, -0.1])
      b.box(wood, x, 1.9, 4.18, 0.1, 2.2, 0.08)
    noren(b, 2.4, 3, 4.45, 2.1, cloth, 3, 1.3)
    b.box(cloth, 2.4, 1.2, 4.1, 2, 2.2, 0.1)
  }
  // Tiles over the front, then shutters and a lattice above.
  b.kind = far ? KIND.plain : KIND.tile
  b.box(tiles, 0, 3.75, 4.7, 8.5, 0.24, 2, { x: 0.32 })
  b.kind = KIND.plain
  for (let f = 0; f <= tall; f++) {
    const y = 5.9 + f * 3
    if (far) {
      shoji(b, true, 0, y, 4, 5.6, 1.5, n + f * 7)
      continue
    }
    for (const x of [-2.3, 0, 2.3])
      shoji(b, false, x, y, 4.03, 1.9, 1.8, n * 3 + x + f)
    b.box(wood, 0, y - 1.2, 4.5, 7.6, 0.14, 0.9)
    b.box(wood, 0, y - 0.5, 4.9, 7.6, 0.12, 0.1)
    for (let i = 0; i < 9; i++)
      b.box(wood, -3.7 + i * 0.925, y - 0.85, 4.9, 0.08, 0.7, 0.08)
  }
  kawara(b, far, tiles, h, 8, 8, 2.1, 1, wall)
  if (!far) timbers(b, 4, 0.1, h, n)
}

/** Beams, boards and a round window on both ends of a shop, `out` from its middle. */
export function timbers(
  b: Bag,
  out: number,
  y0: number,
  y1: number,
  seed: number,
) {
  const wood = '#6b3d2a'
  const h = y1 - y0
  for (const turn of [1, 3]) {
    // Boards burnt black against the weather, as far up as a kart may hit them.
    panel(b, '#4a2f2c', turn, 0, y0 + 1.1, out + 0.03, 8, 2.2)
    for (let i = 0; i < 9; i++)
      panel(
        b,
        '#382322',
        turn,
        -3.8 + i * 0.95,
        y0 + 1.1,
        out + 0.05,
        0.08,
        2.2,
      )
    for (const x of [-3.85, 0, 3.85])
      panel(b, wood, turn, x, y0 + h / 2, out + 0.07, 0.3, h)
    for (const y of [y0 + 2.3, y1 - 0.2])
      panel(b, wood, turn, 0, y, out + 0.08, 8, 0.28)
    if (h > 5) {
      panel(b, wood, turn, 0, y0 + 4.4, out + 0.08, 8, 0.22)
      for (const x of [-1.95, 1.95]) {
        panel(b, PAPER, turn, x, y0 + 5.8, out + 0.05, 1.9, 1.7)
        b.kind = KIND.glass
        b.phase = hash(seed + x + turn)
        panel(b, '#ffe2a0', turn, x, y0 + 5.8, out + 0.08, 1.6, 1.4)
        b.phase = 0
        b.kind = KIND.plain
        panel(b, wood, turn, x, y0 + 5.8, out + 0.1, 0.09, 1.5)
        panel(b, wood, turn, x, y0 + 5.8, out + 0.1, 1.7, 0.09)
      }
    }
  }
}

/** A flat panel on a wall. `turn` 0 faces +z, 1 faces +x, and so on round. */
function panel(
  b: Bag,
  color: string,
  turn: number,
  along: number,
  y: number,
  out: number,
  w: number,
  h: number,
) {
  const a = (turn * Math.PI) / 2
  const [sin, cos] = [Math.sin(a), Math.cos(a)]
  const c = ink(color)
  const at = (u: number, v: number) =>
    b.vert(cos * u + sin * out, v, -sin * u + cos * out, c)
  const [l, r] = [along - w / 2, along + w / 2]
  const [low, top] = [y - h / 2, y + h / 2]
  b.quad(at(l, low), at(r, low), at(l, top), at(r, top))
}

/** Windows painted on the sides and the back of a `victorian`. */
export function bareWalls(
  b: Bag,
  seed: number,
  floors: number,
  seen: (turn: number) => boolean,
) {
  for (const turn of [1, 2, 3]) {
    if (!seen(turn)) continue
    const back = turn === 2
    const out = back ? 5 : 3.7
    for (let k = 0; k < floors; k++) {
      const y = 4.3 + k * 3.2
      for (const x of back ? [-1.9, 1.9] : [-3, 0, 3]) {
        panel(b, PAPER, turn, x, y, out + 0.03, 1.6, 2.1)
        b.kind = KIND.glass
        b.phase = hash(seed + x * 1.3 + y + turn * 5)
        panel(b, one(PANES, seed + y + x), turn, x, y, out + 0.06, 1.2, 1.7)
        b.phase = 0
        b.kind = KIND.plain
      }
      panel(b, PAPER, turn, 0, 2.8 + k * 3.2, out + 0.02, back ? 7.4 : 10, 0.24)
    }
  }
}

/**
 * A house of the hills behind, with all its windows painted on. Its front is
 * at +z. `seen` leaves out the windows of walls that nobody ever sees; walls
 * are numbered as in `panel`.
 */
export function hut(
  b: Bag,
  far: boolean,
  seed: number,
  seen: (turn: number) => boolean = () => true,
) {
  const wall = one(PASTEL, seed * 2.3)
  const trim = hash(seed * 11) > 0.3 ? PAPER : '#ffe9c2'
  const dark = one(['#3f4a6e', '#6b3a4e', '#2f5f5a', '#6a4a3a'], seed * 6)
  const floors = 2 + Math.floor(hash(seed) * 2.6)
  const h = floors * 2.9 + 0.7
  const w = 7 + hash(seed * 3) * 1.4
  const d = 9
  b.box(wall, 0, h / 2 - 1.5, 0, w, h + 3, d)
  const window = (
    turn: number,
    x: number,
    y: number,
    out: number,
    pw: number,
    ph: number,
  ) => {
    if (!seen(turn)) return
    if (!far) panel(b, trim, turn, x, y, out + 0.03, pw + 0.36, ph + 0.4)
    b.kind = KIND.glass
    b.phase = hash(seed * 3 + x * 1.7 + y * 2.3 + turn)
    panel(b, one(PANES, seed + y + x), turn, x, y, out + 0.06, pw, ph)
    b.phase = 0
    b.kind = KIND.plain
    // The bar across the middle, and a sill that throws a line of shade.
    if (!far) panel(b, trim, turn, x, y + ph * 0.08, out + 0.09, pw, 0.1)
  }
  // A bay runs up the front, its own little roof on top.
  const bay = floors > 2 || hash(seed * 8) > 0.4
  const side = hash(seed * 13) > 0.5 ? 1 : -1
  const [bx, bw] = [side * w * 0.2, w * 0.46]
  if (bay) {
    b.box(wall, bx, h / 2 + 1.3, d / 2 + 0.4, bw, h - 2.9, 1.1)
    if (!far) b.box(trim, bx, 2.95, d / 2 + 0.45, bw + 0.24, 0.3, 1.3)
    b.box(trim, bx, h + 0.1, d / 2 + 0.45, bw + 0.4, 0.5, 1.4)
  }
  for (let k = 0; k < floors; k++) {
    const y = 1.75 + k * 2.9
    if (far) {
      if (k) window(0, 0, y, d / 2 + (bay ? 1 : 0), w * 0.62, 1.3)
      window(2, 0, y, d / 2, w * 0.62, 1.3)
      for (const t of [1, 3])
        for (const o of [-2.2, 2]) window(t, o, y, w / 2, 1.1, 1.5)
      continue
    }
    if (k) {
      for (const o of [-0.95, 0.95])
        window(0, bx + o, y, d / 2 + (bay ? 0.95 : 0), 1.15, 1.75)
      window(0, -side * w * 0.29, y, d / 2, 1.2, 1.75)
      panel(b, trim, 0, 0, k * 2.9 + 0.25, d / 2 + 0.02, w, 0.2)
      panel(b, trim, 2, 0, k * 2.9 + 0.25, d / 2 + 0.02, w, 0.2)
    }
    for (const o of [-1, 1]) window(2, o * w * 0.24, y, d / 2, 1.5, 1.6)
    for (const t of [1, 3])
      for (const o of [-2.2, 2]) window(t, o, y, w / 2, 1.1, 1.6)
  }
  // A garage below the bay, and steps up to the front door.
  if (!far) {
    panel(b, trim, 0, bx, 1.35, d / 2 + 0.03, 2.9, 2.5)
    panel(b, dark, 0, bx, 1.25, d / 2 + 0.05, 2.5, 2.2)
    for (const y of [0.9, 1.6])
      panel(b, trim, 0, bx, y, d / 2 + 0.07, 2.3, 0.07)
    const dx = -side * w * 0.29
    panel(b, trim, 0, dx, 1.75, d / 2 + 0.03, 1.6, 2.7)
    panel(
      b,
      one([RED, INK, '#2f7f5b', '#d99a3a'], seed * 9),
      0,
      dx,
      1.65,
      d / 2 + 0.06,
      1.15,
      2.4,
    )
    b.box(trim, dx, 3.2, d / 2 + 0.5, 2, 0.22, 1)
    for (let k = 0; k < 2; k++)
      b.box('#c9ccd4', dx, 0.1 - k * 0.3, d / 2 + 0.4 + k * 0.5, 1.6, 0.36, 0.9)
  }
  // The cornice, then one of three roofs.
  b.box(trim, 0, h + 0.1, 0, w + 0.56, 0.46, d + 0.56)
  if (!far) b.box(dark, 0, h - 0.28, 0, w + 0.24, 0.3, d + 0.24)
  const tiles = one(['#5a5f7a', '#7d5a6c', '#4f7078', '#8f5a4e'], seed * 7)
  const style = hash(seed * 5)
  if (style > 0.5) {
    loaf(
      b,
      tiles,
      [
        [d / 2 + 0.5, h + 0.2],
        [0, h + 2.9],
        [-d / 2 - 0.5, h + 0.2],
      ],
      -w / 2 - 0.3,
      w / 2 + 0.3,
      far ? undefined : wall,
    )
    if (!far) {
      // A gable with a round window over the bay.
      b.cone(
        tiles,
        bx,
        h + 0.3,
        d / 2 - 0.6,
        bw * 0.72,
        2.6,
        4,
        Math.PI / 4,
        0.9,
      )
    }
  } else {
    b.box(tiles, 0, h + 0.32, 0, w - 0.3, 0.1, d - 0.3)
    if (!far && style > 0.24) {
      // A roof terrace: planters, and washing on the line.
      b.box('#c98d52', 0, h + 0.42, -1, w * 0.7, 0.12, 4.4)
      b.box('#4f8a4a', -w * 0.24, h + 0.8, 0.7, 1.4, 0.7, 0.6)
      for (let k = 0; k < 4; k++)
        b.box(
          one([RED, '#89cde9', PAPER, '#ffd772'], seed + k),
          -1.5 + k,
          h + 1.7,
          -2.6,
          0.72,
          0.9,
          0.06,
        )
      for (const x of [-2.1, 2.1]) b.box(DUSK, x, h + 1.2, -2.6, 0.1, 1.9, 0.1)
    } else if (!far) {
      // A tank on legs.
      b.tube(
        '#a9714e',
        w * 0.18,
        h + 1.1,
        -1.8,
        1,
        w * 0.18,
        h + 2.9,
        -1.8,
        1,
        8,
      )
      b.cone('#5b3f52', w * 0.18, h + 2.9, -1.8, 1.2, 0.8, 8)
      for (const x of [-0.6, 0.6])
        for (const z of [-0.6, 0.6])
          b.box(DUSK, w * 0.18 + x, h + 0.7, -1.8 + z, 0.14, 1, 0.14)
    }
  }
  if (!far) b.box('#a85f4e', -w * 0.32, h + 1.5, 1.4, 0.8, 2.4, 0.8)
}
