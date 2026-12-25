import type { Plot } from '../../../gp/scenery'
import { type Bag, hash, ink, KIND, noise2 } from '../../../gp/mesh'
import type { Site } from '../../site'
import {
  as,
  ball,
  bathe,
  bauble,
  blend,
  bow,
  BULBS,
  card,
  cut,
  garland,
  GOLD,
  jit,
  lathe,
  lit,
  mix,
  pipe,
  ring,
  sagged,
  shade,
  skin,
  smooth,
  sprig,
  string,
  tone,
  type V3,
} from './kit'
import { drawBooks, drawCandles, drawCocoa, drawFrame } from './keepsakes'
import { hearthOf, type Shelf, shelfOf } from './shelf'

const PI = Math.PI

/** Everybody whose stocking hangs there, about where their town stands. */
const NAMES: readonly [name: string, pattern: number, a: string, b: string][] =
  [
    ['STEVE', 0, '#1f5d8c', '#eef4ff'],
    ['MARY', 1, '#b3202c', '#fff4e0'],
    ['OTTO', 2, '#6a4a2c', '#f2d9a8'],
    ['BILL', 1, '#1f6a3e', '#fff4e0'],
    ['CAROLYN', 0, '#d9722a', '#fff1d0'],
    ['JED', 3, '#26406e', '#ffd46a'],
    ['THERESA', 2, '#a8285c', '#ffe3ee'],
    ['EMERSON', 0, '#1d7a57', '#ffe06a'],
    ['ELIZA', 1, '#7a3fa0', '#ffeaff'],
    ['EVERLYN', 3, '#d63f6e', '#fff0f4'],
    ['JULIA', 0, '#1a8f9c', '#fff4e0'],
    ['JOJO', 2, '#4a3326', '#fffaf0'],
    ['JAKE', 3, '#a3262e', '#ffe9b8'],
    ['KRISTA', 1, '#2b5fa8', '#fff4e0'],
  ]

/** Warm light from the fire below the shelf, a lamp and a thousand bulbs. */
function glowOf(s: Shelf) {
  return (x: number, y: number, z: number) => {
    const fire = Math.max(0, z - s.front) / (s.back - s.front)
    const low = smooth(70, -30, y)
    const lamp = Math.exp(
      -(
        ((x - LAMP[0]) / 95) ** 2 +
        ((y - LAMP[1]) / 80) ** 2 +
        ((z - LAMP[2]) / 95) ** 2
      ),
    )
    const tree = Math.exp(
      -(
        ((x - TREE[0]) / 110) ** 2 +
        ((y - 10) / 90) ** 2 +
        ((z - TREE[2]) / 100) ** 2
      ),
    )
    return 0.02 + 0.07 * fire * low + 0.3 * lamp + 0.1 * tree
  }
}
/** How the evening falls into the room: pools of light, and dusk between. */
function duskOf(s: Shelf) {
  const lamps: readonly [at: V3, wide: number, hue: V3][] = [
    // The fire, the lamp, the tree and the moon in the window.
    [[s.middle, s.floor + 30, s.front - 20], 92, [1.15, 0.62, 0.3]],
    [LAMP, 74, [1.35, 0.92, 0.5]],
    [[TREE[0], 0, TREE[2] + 30], 84, [0.85, 0.72, 0.42]],
    [[s.middle - 108, 30, s.far + 40], 60, [0.3, 0.42, 0.78]],
  ]
  return (x: number, y: number, z: number): V3 => {
    // Along the mantel all the candles and small bulbs are close by.
    const shelf = Math.max(
      0.6 * smooth(s.front - 60, -10, z) * smooth(58, 14, y),
      0.22 * smooth(s.front - 40, 20, z),
    )
    const out: [number, number, number] = [
      0.2 + shelf,
      0.17 + shelf * 0.92,
      0.25 + shelf * 0.82,
    ]
    for (const [at, wide, hue] of lamps) {
      const d2 =
        ((x - at[0]) ** 2 + (y - at[1]) ** 2 + (z - at[2]) ** 2) / wide ** 2
      const p = 1 / (1 + d2 * d2 * 0.4 + d2 * 0.7)
      for (let i = 0; i < 3; i++) out[i] += hue[i] * p
    }
    return out
  }
}
const TREE: V3 = [62, 0, -232]
const LAMP: V3 = [-206, 46, -236]

/** The bags nearest to an x: near, then far. */
function bagsAt(plot: Plot, s: Shelf, x: number): [Bag, Bag] {
  let best = 0
  s.rooms.forEach((r, i) => {
    if (Math.abs(r.x - x) < Math.abs(s.rooms[best].x - x)) best = i
  })
  return [plot.near[best], plot.far[best]]
}

export function* buildRoom(site: Site, plot: Plot): Generator<string, void> {
  const s = shelfOf(site.def)
  const glow = glowOf(s)
  const dusk = duskOf(s)
  /** Draws near and far, sets the pen down at (x, y, z) and bathes it in light. */
  const put = (
    x: number,
    y: number,
    z: number,
    yaw: number,
    draw: (b: Bag, far: boolean) => void,
    more = 0,
    away = Math.max(14, Math.abs(z) - s.r),
  ) => {
    bagsAt(plot, s, x).forEach((b, i) => {
      const from = b.corners
      b.place(x, y, z, yaw)
      // Nobody ever comes closer to it than the glass.
      b.away = away
      draw(b, i === 1)
      shade(b, from, dusk)
      bathe(b, from, (p, q, r) => glow(p, q, r) + more)
      b.home()
      b.kind = KIND.plain
    })
  }
  const { signs } = site

  // ---- The shelf --------------------------------------------------------
  const long = s.x1 - s.x0
  const deep = s.back - s.front
  // Five lengths, so that no joint shows between the globes.
  for (let i = 0; i < 5; i++) {
    const w = long / 5
    const x = s.x0 + w * (i + 0.5)
    put(x, 0, 0, 0, (b) => {
      b.kind = KIND.wood
      // Boards along the shelf, waxed for a hundred years.
      const rows = 7
      for (let k = 0; k < rows; k++) {
        const d = deep / rows
        b.box(
          tone('#7b4526', jit(i * 9 + k) * 0.12),
          0,
          s.top - 4,
          s.front + d * (k + 0.5),
          w - 0.12,
          8,
          d - 0.14,
        )
      }
      // A moulded edge that looks out over the fire.
      const edge: [number, number, number][] = [
        [0.4, 1.7, 0],
        [-2.6, 1.3, -1.6],
        [-5.4, 1.9, 0.5],
        [-9.5, 2.6, 2.6],
      ]
      for (const [y, r, z] of edge)
        b.tube(
          '#6a3a1f',
          -w / 2,
          s.top + y,
          s.front + z,
          r,
          w / 2,
          s.top + y,
          s.front + z,
          r,
          14,
          false,
        )
    })
    yield 'shelf'
  }
  // A runner of cotton snow with fir, cones and small lights round the bases.
  for (const [i, r] of s.rooms.entries()) {
    put(r.x, s.top, 0, 0, (b) => {
      const wide = (s.rooms[1].x - s.rooms[0].x) / 2 + 0.05
      as(b, KIND.snow, () =>
        skin(
          b,
          cut(b, 30, 10),
          cut(b, 24, 8),
          (u, v) => {
            const x = (u * 2 - 1) * wide
            const z = (1 - v * 2) * (s.r + 13)
            const e = 1 - Math.max(0, Math.abs(1 - v * 2) - 0.9) / 0.1
            return [
              x,
              0.2 +
                (0.7 + 1.5 * noise2((x + r.x) * 0.11 + 40, z * 0.12)) *
                  Math.sqrt(Math.max(0, e)),
              z + (noise2((x + r.x) * 0.23, z * 0.1 + 7) - 0.5) * 3,
            ]
          },
          (u, v) =>
            noise2(((u * 2 - 1) * wide + r.x) * 0.14 + 60, v * 9) > 0.6
              ? '#d7e2f4'
              : '#f3f6fc',
        ),
      )
      const loop = Array.from({ length: 29 }, (_, k): V3 => {
        const a = (k / 28) * PI * 2
        const d = r.r + 7.2 + 0.7 * Math.sin(k * 1.9)
        return [Math.sin(a) * d, 1.9 + 0.5 * Math.sin(k * 2.7), Math.cos(a) * d]
      })
      garland(b, loop, 2.6, i * 40, { berries: true, step: 1.5 })
      string(
        b,
        loop.map(([x, y, z]): V3 => [x, y + 1.9, z]),
        3.4,
        0.36,
        [
          ['#8fd0ff', '#ffffff'],
          ['#ffb03a', '#ffe08a'],
          ['#ff6ac0', '#58e0e0'],
          ['#ff4a3c', '#ffc84a'],
        ][i % 4],
      )
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4 + i
        const d = r.r + 9.6
        const [x, z] = [Math.sin(a) * d, Math.cos(a) * d]
        if (k % 3 === 0) cone(b, x, 1.2, z, 2.2, k + i)
        else
          bauble(
            b,
            ['#c8202e', '#1f7a4a', '#e0a530', '#2e63b8'][(k + i) % 4],
            x,
            2.4,
            z,
            1.8 + hash(k + i) * 0.9,
            k % 2 ? '#fff0c4' : undefined,
          )
      }
    })
    yield 'runner'
  }

  // ---- The fireplace below --------------------------------------------------
  const { mid: hx, wide: hw, high: hh, z: hz } = hearthOf(s)
  for (const side of [-1, 1]) {
    const edge = side < 0 ? s.x0 + 10 : s.x1 - 10
    const inner = hx + (side * hw) / 2
    const w = Math.abs(edge - inner)
    put(
      (edge + inner) / 2,
      0,
      hz,
      PI,
      (b, far) => {
        // Painted panels between pilasters, on both sides of the opening.
        as(b, KIND.gloss, () => {
          const top = s.top - 8
          const [y, h] = [(s.floor + top) / 2, top - s.floor]
          b.box('#ded5c0', 0, y, -4, w, h, 6)
          const n = Math.max(1, Math.round(w / 46))
          for (let i = 0; i < n; i++) {
            const x = ((i + 0.5) / n - 0.5) * w
            b.box('#efe7d4', x, y - 1, 0, (w / n) * 0.72, h * 0.72, 2)
            if (!far) b.box('#e4dac4', x, y - 1, 1, (w / n) * 0.6, h * 0.6, 1.6)
          }
          for (let i = 0; i <= n; i++) {
            const x = (i / n - 0.5) * w
            b.box('#f6efdf', x, y, 1.4, 8, h, 5)
            b.box('#fffaf0', x, top - 4, 3, 11, 6, 8)
            b.box('#fffaf0', x, s.floor + 4, 3, 11, 8, 8)
            if (!far)
              for (const q of [-2, 0, 2])
                b.box('#d5cab2', x + q, y, 4, 0.7, h * 0.66, 0.4)
          }
          b.box('#fffaf0', 0, top - 1, 4, w, 3, 12)
        })
      },
      0.05,
      60,
    )
    yield 'hearth'
  }
  put(
    hx,
    s.floor,
    hz,
    PI,
    (b, far) => {
      as(b, KIND.stucco, () => {
        // Sooty bricks behind the fire, and a hearth of slate before it.
        const [nx, ny] = far ? [6, 4] : [16, 9]
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++)
            b.box(
              tone('#4a241a', jit(i * 7 + j) * 0.1),
              ((i + (j % 2) / 2 + 0.25) / nx - 0.5) * hw,
              ((j + 0.5) / ny) * hh,
              -32,
              (hw / nx) * 0.94,
              (hh / ny) * 0.9,
              3,
            )
        for (const q of [-1, 1])
          b.box('#3c1e16', q * (hw / 2 + 1), hh / 2, -17, 3, hh, 32)
        b.box('#3a3f49', 0, 1, 14, hw + 40, 3, 44)
      })
      as(b, KIND.gloss, () => {
        b.box('#fffaf0', 0, hh + 3, 2, hw + 6, 7, 9)
        lathe(
          b,
          GOLD,
          0,
          hh + 1,
          6,
          [
            [5, 0],
            [6, 3],
            [3, 6],
            [0, 6.4],
          ],
          18,
        )
      })
      // Logs on a pair of iron dogs, and red heat under them.
      as(b, KIND.wood, () => {
        for (const [x, y, z, l, turn] of [
          [-14, 7, -14, 62, 0.06],
          [16, 7.5, -20, 58, -0.08],
          [2, 14, -17, 60, 0.13],
        ]) {
          const [c, n] = [(Math.cos(turn) * l) / 2, (Math.sin(turn) * l) / 2]
          b.tube('#3b2519', x - c, y, z - n, 4.6, x + c, y, z + n, 4.2, 14)
        }
      })
      lit(b, 1, () => {
        for (let i = 0; i < (far ? 12 : 44); i++)
          b.lump(
            i % 3 ? '#ff5a1c' : '#ffb03a',
            jit(i * 3) * 34,
            2.6 + hash(i) * 2,
            -17 + jit(i * 5) * 9,
            3.4,
            2,
            3,
            i,
            0,
          )
      })
      as(b, KIND.gloss, () => {
        for (const q of [-1, 1]) {
          b.tube('#20222a', q * 26, 2, 2, 1.2, q * 26, 18, 2, 1, 8)
          ball(b, GOLD, q * 26, 20, 2, 2.6, undefined, 14, 9)
        }
      })
    },
    0.2,
    60,
  )
  yield 'hearth'

  // ---- The chimney --------------------------------------------------------
  const wall = s.back
  const wideWall = s.x1 - s.x0 + 6
  const sections = 6
  for (let k = 0; k < sections; k++) {
    const w = wideWall / sections
    const x = s.x0 - 3 + w * (k + 0.5)
    put(x, 0, wall, PI, (b, far) => {
      // Bricks as large as buses, each one a little different.
      const bw = 12.4
      const bh = 4.5
      card(
        b,
        '#5b4a42',
        0,
        (s.top + s.ceil) / 2,
        -0.9,
        w,
        s.ceil - s.top,
        4,
        10,
      )
      b.kind = KIND.stucco
      const rows = Math.ceil((s.ceil - s.top + 6) / bh)
      for (let j = 0; j < rows; j++) {
        const y = s.top - 6 + (j + 0.5) * bh
        const shift = (j % 2) * 0.5
        const n = Math.round(w / bw)
        for (let i = 0; i < n; i++) {
          const q = -w / 2 + ((i + shift + 0.5) * w) / n
          const cutOff = q + bw / 2 > w / 2 + 0.1
          const seed = k * 97 + j * 31 + i
          const c = tone(
            ['#8d3f2e', '#97492f', '#7e3529', '#a0583a', '#6f2f27'][
              Math.floor(hash(seed) * 5)
            ],
            jit(seed * 3) * 0.1,
          )
          const span = w / n - 0.55
          b.bevel = 0.42
          if (far)
            b.box(
              c,
              cutOff ? q - span / 4 : q,
              y,
              0,
              cutOff ? span / 2 : span,
              bh - 0.55,
              1.6,
            )
          else
            b.box(
              c,
              cutOff ? q - span / 4 : q,
              y,
              jit(seed * 7) * 0.22,
              cutOff ? span / 2 : span,
              bh - 0.55,
              2,
              { y: jit(seed * 5) * 0.012, x: jit(seed * 11) * 0.012 },
            )
          if (shift && i === 0)
            b.box(c, -w / 2 + span / 4, y, 0, span / 2, bh - 0.55, 1.8)
          b.bevel = undefined
        }
      }
    })
    yield 'bricks'
  }

  // ---- The beam with the stockings ------------------------------------------
  const beam = 28.5
  const hooks = NAMES.map((_, i) =>
    mix(s.x0 + 22, s.x1 - 22, (i + 0.5) / NAMES.length),
  )
  for (let k = 0; k < sections; k++) {
    const w = wideWall / sections
    const x = s.x0 - 3 + w * (k + 0.5)
    put(x, beam, wall - 5, PI, (b, far) => {
      b.kind = KIND.wood
      b.box('#5a3119', 0, 0, 0, w, 3.4, 8.4)
      b.box('#6d3f22', 0, 2.3, 0.7, w, 1.3, 10.4)
      b.box('#4d2914', 0, -2.4, -1, w, 1.4, 6)
      const n = 7
      const swag = Array.from({ length: n * 4 + 1 }, (_, i): V3 => {
        const u = i / (n * 4)
        const p = (u * n) % 1
        return [
          (u - 0.5) * w,
          3.6 - 3.6 * Math.sin(p * PI) ** 0.9,
          6.4 - 0.5 * Math.sin(p * PI),
        ]
      })
      garland(b, swag, 2.7, k * 31, { berries: !far, step: 1.35 })
      string(
        b,
        swag.map(([x, y, z]): V3 => [x, y - 0.4, z + 1.7]),
        3.1,
        0.42,
      )
      if (!far)
        for (let i = 0; i < n; i++)
          sprig(
            b,
            '#3b8f58',
            ((i + 0.5) / n - 0.5) * w,
            0.6,
            7,
            0,
            -1,
            0.2,
            3,
            i,
            9,
          )
      for (let i = 0; i <= n; i += 2) {
        const q = (i / n - 0.5) * w
        bow(b, '#c3202f', q, 3.4, 7.6, 2.6)
      }
      const n2 = 5
      for (let i = 0; i < n2; i++) {
        const q = ((i + 0.5) / n2 - 0.5) * w
        bauble(
          b,
          ['#c8202e', '#e0a530', '#1f7a4a', '#e8e4da', '#2e63b8'][i],
          q,
          -2.6,
          7.4,
          1.35,
          '#fff0c4',
        )
        b.tube(GOLD, q, -1.2, 7.4, 0.07, q, 0.6, 7, 0.07, 4)
      }
    })
    yield 'garland'
  }
  for (const [i, [name, pattern, a, c]] of NAMES.entries()) {
    const x = hooks[i]
    const small = name === 'JOJO' || name === 'OTTO' ? 0.8 : 1
    const h = 1.28 * small * (0.96 + 0.08 * hash(i))
    const y = beam - 4.4
    const z = wall - 10.6
    put(
      x,
      y,
      z,
      PI,
      (b, far) => stocking(b, far, pattern, a, c, h, i, i % 2 ? 1 : -1),
      0.1,
    )
    // The name is stitched round the cuff, in pieces that follow its bend.
    const wide = Math.min(8.8, 3 + name.length * 1.05) * h
    for (let k = 0; k < 5; k++) {
      const off = ((k - 2) / 5) * wide
      const t = Math.asin(off / (5.3 * h))
      const lean = Math.atan2(Math.sin(t) / 5.3, Math.cos(t) / 4.16)
      signs.picture(
        `stocking-${name}`,
        1,
        (ctx, W, H) => {
          ctx.fillStyle = '#fdf8ee'
          ctx.fillRect(0, 0, W, H)
          ctx.strokeStyle = a
          ctx.lineWidth = 5
          for (const y of [9, H - 9]) {
            ctx.beginPath()
            for (let q = 0; q <= 32; q++)
              ctx.lineTo((q / 32) * W, y + (q % 2 ? 5 : -5))
            ctx.stroke()
          }
          const font = (n: number) =>
            `700 ${n}px Georgia, "Times New Roman", serif`
          ctx.font = font(84)
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          const long = ctx.measureText(name).width
          ctx.save()
          ctx.translate(W / 2, H / 2 + 4)
          ctx.scale(Math.min(1.5, (W - 44) / long), 1)
          ctx.fillStyle = a
          ctx.fillText(name, 0, 0)
          ctx.restore()
        },
        x - Math.sin(t) * 5.3 * h,
        y - 2.2 * h,
        z - Math.cos(t) * 4.16 * h,
        PI - lean,
        (wide / 5) * 1.12,
        2.5 * h,
        { part: [k / 5, (k + 1) / 5] },
      )
    }
    yield 'stocking'
  }

  // ---- Keepsakes along the back of the shelf ----------------------------------
  const lane = s.r * 1.1 + 13
  const [g0, , g2] = s.gaps
  put(
    g0 - 13,
    s.top,
    lane,
    PI + 0.16,
    (b, far) => drawFrame(b, far, 27, 34),
    0.05,
  )
  put(
    g0 + 15,
    s.top,
    lane + 5,
    PI - 0.2,
    (b, far) => drawFrame(b, far, 22, 28),
    0.05,
  )
  photo(site, 'family', g0 - 13, s.top + 19.2, lane, PI + 0.16, 27, 34)
  photo(site, 'racers', g0 + 15, s.top + 16.2, lane + 5, PI - 0.2, 22, 28)
  yield 'photographs'
  put(
    s.ends[0] - 4,
    s.top,
    lane - 6,
    PI + 0.5,
    (b, far) => drawBooks(b, far),
    0.05,
  )
  books(site, s.ends[0] - 4, s.top, lane - 6, PI + 0.5)
  yield 'books'
  for (const [x, z, seed] of [
    [s.gaps[1] - 27, lane + 4, 1],
    [s.gaps[1] + 27, lane + 4, 2],
    [g2 + 21, lane + 2, 3],
    [s.ends[1], lane - 2, 4],
    [s.ends[0] + 2, -(s.r * 1.1 + 6), 5],
  ] as const) {
    put(x, s.top, z, seed, (b, far) => drawCandles(b, far, seed), 0.16)
    yield 'candles'
  }
  put(
    s.ends[1] + 1,
    s.top,
    -(s.r + 9),
    0.5,
    (b, far) => drawCocoa(b, far),
    0.05,
  )
  yield 'cocoa'

  // ---- The living room ------------------------------------------------------
  yield* walls(site, s, put)
  put(TREE[0], s.floor, TREE[2], 0, (b, far) => bigTree(b, far, 172), 0.1)
  yield 'tree'
  put(LAMP[0], s.floor, LAMP[2], 0, (b) => floorLamp(b, LAMP[1] - s.floor))
  put(-150, s.floor, -212, 2.5, (b, far) => armchair(b, far))
  yield 'chair'
  put(180, s.floor, -300, 0, (b) => {
    as(b, KIND.gloss, () => {
      // A table with a gramophone, whose horn is always in the picture.
      lathe(
        b,
        '#5a3119',
        0,
        40,
        0,
        [
          [2, 0],
          [3, 8],
          [2, 16],
          [24, 20],
          [25, 23],
          [0, 23],
        ],
        24,
      )
      lathe(
        b,
        '#c08a34',
        0,
        66,
        0,
        [
          [1.4, 0],
          [1.6, 9],
          [4, 17],
          [11, 25],
          [21, 30],
          [20, 30.5],
          [9, 25],
          [2, 16],
        ],
        26,
      )
    })
  })
  yield 'gramophone'
}

type Put = (
  x: number,
  y: number,
  z: number,
  yaw: number,
  draw: (b: Bag, far: boolean) => void,
  more?: number,
  away?: number,
) => void

function cone(
  b: Bag,
  x: number,
  y: number,
  z: number,
  r: number,
  seed: number,
) {
  as(b, KIND.wood, () => {
    ball(b, '#4a2f1c', x, y + r * 0.6, z, r * 0.72, r, 8, 5)
    if (!b.fine) return
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 9; i++) {
        const a = (i + (j % 2) / 2) * 0.698 + seed
        const h = -0.75 + j * 0.27
        const w = Math.sqrt(Math.max(0, 1 - h * h))
        sprig(
          b,
          j > 4 ? '#8a6240' : '#6f4a2c',
          x + Math.cos(a) * r * 0.6 * w,
          y + r * 0.6 + h * r,
          z + Math.sin(a) * r * 0.6 * w,
          Math.cos(a),
          0.35,
          Math.sin(a),
          r * 0.45,
          seed + i * j,
          3,
          0.3,
          0.35,
        )
      }
  })
}

function stocking(
  b: Bag,
  far: boolean,
  pattern: number,
  a: string,
  c: string,
  h: number,
  seed: number,
  side: number,
) {
  // Down the leg, round the heel and out to the toe: x, y, half width, depth.
  const line: [number, number, number, number][] = [
    [0, 0, 4.3, 2.9],
    [0, -5, 4.2, 3],
    [0, -10, 4, 2.9],
    [0.1, -13.5, 4.1, 3],
    [1, -17, 4.7, 3.2],
    [3.6, -19.2, 4.3, 3.2],
    [7.2, -19.6, 3.8, 3],
    [10, -19, 3.5, 2.7],
    [12, -18.3, 2.4, 2],
    [12.9, -18, 0.05, 0.05],
  ]
  const n = line.length - 1
  const at = (u: number) => {
    const f = Math.min(n - 1e-6, u * n)
    const i = Math.floor(f)
    const t = f - i
    const p = line[Math.max(0, i - 1)]
    const [q, r, w] = [line[i], line[i + 1], line[Math.min(n, i + 2)]]
    return [0, 1, 2, 3].map(
      (k) =>
        0.5 *
        (2 * q[k] +
          (r[k] - p[k]) * t +
          (2 * p[k] - 5 * q[k] + 4 * r[k] - w[k]) * t * t +
          (3 * q[k] - p[k] - 3 * r[k] + w[k]) * t * t * t),
    )
  }
  const knit = (u: number, v: number) => {
    const row = Math.floor(u * 64)
    const col = Math.floor(v * 42)
    const heel = u > 0.42 && u < 0.56 && Math.abs(v - 0.75) < 0.2
    if (u > 0.86 || heel) return c
    if (pattern === 0) return row % 10 < 4 ? c : a
    if (pattern === 1) {
      // Snowflakes in rows, as in a Nordic jumper.
      const [i, j] = [col % 7, row % 9]
      const [x, y] = [Math.abs(i - 3), Math.abs(j - 4)]
      return j === 8 ||
        (x === y && x < 3) ||
        (x === 0 && y < 4) ||
        (y === 0 && x < 4)
        ? c
        : a
    }
    if (pattern === 2)
      return (row + col) % 8 < 2 || (row - col + 320) % 8 < 1 ? c : a
    return row % 10 < 1 ||
      (row % 10 === 5 && col % 3 === 0) ||
      (row % 10 > 7 && col % 2)
      ? c
      : a
  }
  as(b, KIND.stucco, () =>
    skin(
      b,
      far ? 20 : 64,
      far ? 10 : 42,
      (u, v) => {
        const [x, y, w, d] = at(u)
        const [x1, y1] = at(Math.min(1, u + 0.01))
        const [x0, y0] = at(Math.max(0, u - 0.01))
        const l = Math.hypot(x1 - x0, y1 - y0) || 1
        const [nx, ny] = [-(y1 - y0) / l, (x1 - x0) / l]
        const t = v * PI * 2
        const rib = 1 + (far ? 0 : 0.012 * Math.cos(t * 42))
        const out = Math.cos(t) * w * rib
        return [
          (x + nx * out) * h * side,
          (y + ny * out) * h,
          Math.sin(t) * d * h * rib,
        ]
      },
      knit,
      { cells: true, flip: side < 0 },
    ),
  )
  // The cuff: thick white fur.
  as(b, KIND.snow, () => {
    skin(
      b,
      far ? 12 : 40,
      far ? 4 : 10,
      (u, v) => {
        const t = u * PI * 2
        const s = Math.sin(v * PI) ** 0.35
        const puff = 1 + 0.06 * noise2(u * 40 + seed, v * 9) * s
        const w = (4.35 + 0.9 * s) * puff
        const d = (3.05 + 0.9 * s) * puff
        return [Math.cos(t) * w * h, (-4.6 + 5.2 * v) * h, -Math.sin(t) * d * h]
      },
      '#fdf8ee',
    )
  })
  // Something looks out at the top, and a loop holds it up.
  as(b, KIND.gloss, () => {
    ring(b, a, 3.2 * h * -side, 2.2 * h, 0, 1.3 * h, 0.26 * h, true, 14)
    if (seed % 3 === 0) {
      pipe(
        b,
        '#ffffff',
        [
          [1.2, 0, 0],
          [1.2, 5.4, 0],
          [0.4, 6.8, 0],
          [-0.9, 6.7, 0],
          [-1.3, 5.5, 0],
        ].map(([x, y]): V3 => [x * h, y * h, 0.4]),
        0.5 * h,
        8,
      )
      if (!far)
        for (let i = 0; i < 6; i++)
          ring(
            b,
            '#d3202c',
            1.2 * h,
            (0.6 + i * 0.95) * h,
            0.4,
            0.42 * h,
            0.17 * h,
            false,
            10,
          )
    } else if (seed % 3 === 1) {
      b.box(BULBS[seed % 5], 0.4 * h, 1.6 * h, 0, 3.6 * h, 3.4 * h, 2.6 * h, {
        z: 0.16,
      })
      b.box('#fff3c8', 0.4 * h, 1.6 * h, 0, 0.7 * h, 3.5 * h, 2.7 * h, {
        z: 0.16,
      })
      bow(b, '#fff3c8', 0.2 * h, 3.4 * h, 0.4, 1.5 * h, false)
    } else {
      ball(b, '#c99255', 0.6 * h, 1.9 * h, 0, 1.9 * h, 1.7 * h, 14, 8)
      for (const q of [-1, 1]) {
        ball(
          b,
          '#b57d42',
          (0.6 + q * 1.5) * h,
          3.2 * h,
          0,
          0.8 * h,
          undefined,
          10,
          6,
        )
        ball(
          b,
          '#23160e',
          (0.6 + q * 0.62) * h,
          2.2 * h,
          1.7 * h,
          0.23 * h,
          undefined,
          8,
          5,
        )
      }
      ball(b, '#ecd0a2', 0.6 * h, 1.4 * h, 1.4 * h, 0.8 * h, 0.6 * h, 10, 6)
      ball(b, '#23160e', 0.6 * h, 1.7 * h, 2.1 * h, 0.26 * h, undefined, 8, 5)
    }
  })
}

/** Silhouettes in old frames. */
function photo(
  site: Site,
  key: 'family' | 'racers',
  x: number,
  y: number,
  z: number,
  yaw: number,
  w: number,
  h: number,
) {
  const oval = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    ctx.fillStyle = '#e9dcc0'
    ctx.fillRect(0, 0, W, H)
    const g = ctx.createRadialGradient(
      W / 2,
      H * 0.42,
      20,
      W / 2,
      H / 2,
      H * 0.62,
    )
    g.addColorStop(0, '#fff3d6')
    g.addColorStop(0.7, '#e2bd85')
    g.addColorStop(1, '#a87b4a')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(W / 2, H / 2, W * 0.44, H * 0.46, 0, 0, 7)
    ctx.fill()
    ctx.strokeStyle = '#b08a4a'
    ctx.lineWidth = 6
    ctx.stroke()
    ctx.clip()
  }
  const who = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    hair: 0 | 1 | 2 | 3,
  ) => {
    // Shoulders, neck, head and hair, in one dark shape.
    ctx.beginPath()
    ctx.ellipse(x, y + s * 2.75, s * 1.55, s * 1.5, 0, PI, 0)
    ctx.lineTo(x + s * 1.55, y + s * 9)
    ctx.lineTo(x - s * 1.55, y + s * 9)
    ctx.fill()
    ctx.fillRect(x - s * 0.36, y + s * 0.6, s * 0.72, s)
    ctx.beginPath()
    ctx.ellipse(x, y, s * 0.78, s * 0.98, 0, 0, 7)
    ctx.fill()
    ctx.beginPath()
    if (hair === 1) {
      ctx.ellipse(x, y - s * 0.1, s * 1.02, s * 1.1, 0, PI * 0.86, PI * 0.14)
      ctx.lineTo(x + s * 1.02, y + s * 1.7)
      ctx.lineTo(x + s * 0.6, y + s * 1.7)
      ctx.lineTo(x - s * 0.6, y + s * 1.7)
      ctx.lineTo(x - s * 1.02, y + s * 1.7)
    } else if (hair === 2) {
      ctx.ellipse(x, y - s * 0.22, s * 0.86, s * 0.94, 0, PI, 0)
      ctx.ellipse(x, y - s * 1.24, s * 0.42, s * 0.4, 0, 0, 7)
    } else if (hair === 3) {
      ctx.ellipse(x, y - s * 0.22, s * 0.84, s * 0.9, 0, PI, 0)
      for (const q of [-1, 1])
        ctx.ellipse(
          x + q * s * 1.05,
          y + s * 0.2,
          s * 0.32,
          s * 0.55,
          q * 0.3,
          0,
          7,
        )
    } else ctx.ellipse(x, y - s * 0.28, s * 0.84, s * 0.84, 0, PI, 0)
    ctx.fill()
  }
  site.signs.picture(
    `mantel-${key}`,
    4,
    (ctx, W, H) => {
      oval(ctx, W, H)
      ctx.fillStyle = '#2a1a14'
      if (key === 'family') {
        who(ctx, 175, 165, 46, 0)
        who(ctx, 325, 180, 44, 1)
        who(ctx, 110, 300, 33, 0)
        who(ctx, 250, 315, 33, 3)
        who(ctx, 385, 325, 30, 1)
      } else {
        // A kart, two caps and a dog who thinks that he drives.
        who(ctx, 200, 205, 44, 0)
        who(ctx, 330, 225, 40, 2)
        ctx.beginPath()
        ctx.ellipse(262, 400, 190, 60, 0, 0, 7)
        ctx.fill()
        for (const q of [110, 410]) {
          ctx.beginPath()
          ctx.arc(q, 440, 48, 0, 7)
          ctx.fill()
        }
        ctx.beginPath()
        ctx.ellipse(110, 300, 40, 34, -0.3, 0, 7)
        ctx.ellipse(76, 312, 26, 16, 0.1, 0, 7)
        ctx.fill()
        for (const q of [96, 134]) {
          ctx.beginPath()
          ctx.moveTo(q - 14, 282)
          ctx.lineTo(q + 2, 226)
          ctx.lineTo(q + 18, 284)
          ctx.fill()
        }
      }
    },
    x - Math.sin(yaw) * 1.5,
    y,
    z + Math.cos(yaw) * 1.5,
    yaw,
    w * 0.72,
    h * 0.78,
    {},
  )
}

const SPINES: readonly [string, string, string][] = [
  ['THE KART WHISPERER', '#7a1f28', '#f0c869'],
  ['NAPS, VOL. 9 by Jojo', '#20503c', '#f3e2b0'],
  ['ORANGES I HAVE KNOWN', '#c4702a', '#fff3d0'],
  ['HOW TO LOSE AT UNO', '#26406e', '#f3e2b0'],
]
function books(site: Site, x: number, y: number, z: number, yaw: number) {
  SPINES.forEach(([text, back, ink], i) => {
    const h = 7.2 - i * 0.5
    const up = [0, 7.4, 14.3, 20.7][i] + h / 2
    site.signs.add(
      text,
      {
        back,
        edge: back,
        ink,
        bare: true,
        slim: true,
        lit: false,
        font: 'Georgia, serif',
      },
      x - Math.sin(yaw) * (10.3 - i * 0.7),
      y + up,
      z + Math.cos(yaw) * (10.3 - i * 0.7),
      yaw,
      26 - i * 2,
      h * 0.5,
      false,
    )
  })
}

function* walls(site: Site, s: Shelf, put: Put): Generator<string, void> {
  // Green paper with broad stripes, and sprigs of gold as shapes.
  const STRIPE = 13
  const sprigs = (b: Bag, w: number, y0: number, skip?: readonly number[]) => {
    const nx = Math.round(w / (STRIPE * 2))
    const ny = Math.floor((s.ceil - 14 - y0) / 21)
    as(b, KIND.gloss, () => {
      for (let i = 0; i <= nx * 2; i++) {
        const x = -w / 2 + (i / (nx * 2)) * w
        const each = w / (nx * 2)
        // A stripe runs from the rail to the ceiling, or round the window.
        const strip = (c: string, p: number, wide: number, z: number) => {
          const hole = skip && p > skip[0] && p < skip[1]
          for (const [q0, q1] of hole
            ? [
                [y0, skip[2]],
                [skip[3], s.ceil],
              ]
            : [[y0, s.ceil]])
            if (q1 > q0)
              card(b, c, p, (q0 + q1) / 2, z, wide, q1 - q0, 1, high(q1 - q0))
        }
        strip('#a98a3c', x, 0.7, 0.3)
        if (i % 2) strip('#1b4334', x + each / 2, each, 0.15)
        if (i === nx * 2) break
        for (let j = 0; j < ny; j++) {
          const px = x + w / nx / 4
          const py = y0 + 13 + (j + (i % 2) / 2) * 21
          if (
            skip &&
            px > skip[0] - 9 &&
            px < skip[1] + 9 &&
            py > skip[2] - 9 &&
            py < skip[3] + 9
          )
            continue
          for (let q = -2; q <= 2; q++) {
            const [c, n] = [Math.cos(q * 0.62), Math.sin(q * 0.62)]
            const l = 5.6 - Math.abs(q) * 0.7
            const o = (u: number, v: number) =>
              b.vert(px + u * c + v * n, py - 2 - u * n + v * c, 0.35, gold)
            const [p0, p1, p2, p3] = [
              o(0, 0),
              o(0.85, l / 2),
              o(0, l),
              o(-0.85, l / 2),
            ]
            b.tri(p0, p1, p2)
            b.tri(p0, p2, p3)
          }
        }
      }
    })
  }
  const gold = ink('#c09a44')
  /** Rows of a card, for the light that is painted into its corners. */
  const high = (h: number) => Math.max(1, Math.round(h / 12))
  const panel = (
    x: number,
    z: number,
    yaw: number,
    w: number,
    from: number,
    skip?: [number, number, number, number],
  ) =>
    put(x, 0, z, yaw, (b, far) => {
      const y0 = s.floor + 62
      const piece = (u0: number, u1: number, v0: number, v1: number) =>
        card(
          b,
          '#2a6048',
          (u0 + u1) / 2,
          (v0 + v1) / 2,
          0,
          u1 - u0,
          v1 - v0,
          Math.max(1, Math.round((u1 - u0) / 14)),
          high(v1 - v0),
        )
      if (skip) {
        const [a, c, d, e] = skip
        piece(-w / 2, a, y0, s.ceil)
        piece(c, w / 2, y0, s.ceil)
        piece(a, c, e, s.ceil)
        if (d > y0) piece(a, c, y0, d)
      } else piece(-w / 2, w / 2, y0, s.ceil)
      if (!far) sprigs(b, w, y0, skip)
      // Panelling below, a rail between, a moulding under the ceiling.
      b.kind = KIND.gloss
      card(
        b,
        '#e4ddca',
        0,
        (s.floor + y0) / 2,
        0.5,
        w,
        y0 - s.floor,
        Math.round(w / 14),
        5,
      )
      b.box('#f3ecd9', 0, y0, 1, w, 3.4, 3)
      const n = Math.round(w / 34)
      if (!far)
        for (let i = 0; i < n; i++)
          for (const t of [0.75])
            b.box(
              '#efe7d3',
              ((i + 0.5) / n - 0.5) * w,
              y0 - 24,
              t,
              (w / n) * 0.72,
              32,
              1.2,
            )
      b.box('#f3ecd9', 0, s.ceil - 3, 2, w, 7, 5)
      b.box('#e0d6bd', 0, s.ceil - 8, 1, w, 3, 3)
    })
  const mid = (s.left + s.right) / 2
  const span = s.right - s.left
  // The far wall, with a window in it.
  const win: V3 = [mid - 108, 34, s.far]
  const [ww, wh] = [104, 108]
  panel(mid, s.far, 0, span, 0, [
    win[0] - mid - ww / 2,
    win[0] - mid + ww / 2,
    win[1] - wh / 2,
    win[1] + wh / 2,
  ])
  yield 'far wall'
  const deep = s.back + 20 - s.far
  panel(s.left, (s.far + s.back + 20) / 2, PI / 2 + PI, deep, 0)
  yield 'left wall'
  panel(s.right, (s.far + s.back + 20) / 2, PI / 2, deep, 0)
  yield 'right wall'
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? s.left : s.x1 + 3
    const x1 = side < 0 ? s.x0 - 3 : s.right
    panel((x0 + x1) / 2, s.back + 8, PI, x1 - x0, 0)
  }
  yield 'chimney sides'
  put(
    mid,
    0,
    (s.far + s.back) / 2,
    0,
    (b, far) => {
      b.kind = KIND.wood
      card2(b, '#5a3019', 0, s.floor, 0, span, deep + 60)
      // A plaster ceiling with beams, lit from the fire.
      const c = (u: number, v: number) =>
        blend(
          '#caa27a',
          '#d8c4a4',
          smooth(0, 0.9, Math.hypot(u - 0.5, (1 - v) * 1.2) * 1.4),
        )
      b.kind = KIND.stucco
      skin(
        b,
        far ? 16 : 40,
        far ? 10 : 28,
        (u, v) => [(0.5 - u) * span, s.ceil, (0.5 - v) * -(deep + 60)],
        (u, v) => c(1 - u, v),
        { flip: true },
      )
      b.kind = KIND.wood
      for (let i = 0; i < 7; i++)
        b.box(
          '#5a331c',
          ((i + 0.5) / 7 - 0.5) * span,
          s.ceil - 5,
          0,
          9,
          10,
          deep + 60,
        )
    },
    0,
  )
  yield 'ceiling'
  yield* window(put, win, ww, wh)
  // Strings of paper stars and large bulbs across the room.
  for (const [i, z] of [-120, -190, -262].entries()) {
    for (let k = 0; k < 3; k++) {
      const x0 = mix(s.left, s.right, k / 3)
      const x1 = mix(s.left, s.right, (k + 1) / 3)
      put((x0 + x1) / 2, 0, z, 0, (b) => {
        const w = (x1 - x0) / 2
        string(
          b,
          sagged(
            [-w, s.ceil - 12, 0],
            [w, s.ceil - 12, 0],
            17 + i * 3 + k * 2,
            14,
          ),
          9,
          1.5,
          BULBS,
          '#22301f',
        )
      })
    }
    yield 'bulbs'
  }
  // Pictures and a bookcase, for those in the outer globes.
  put(s.left + 2, 38, -40, -PI / 2, (b, far) => drawFrame(b, far, 62, 46), 0.05)
  site.signs.picture(
    'mantel-falls',
    4,
    (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, '#e8c48a')
      g.addColorStop(0.5, '#8fa58c')
      g.addColorStop(1, '#2f4a3c')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = '#4c5f58'
      ctx.beginPath()
      ctx.moveTo(0, 210)
      ctx.lineTo(140, 90)
      ctx.lineTo(230, 200)
      ctx.lineTo(340, 60)
      ctx.lineTo(W, 230)
      ctx.lineTo(W, H)
      ctx.lineTo(0, H)
      ctx.fill()
      ctx.fillStyle = '#f2ead2'
      ctx.fillRect(238, 210, 46, 200)
      ctx.fillStyle = '#263a2c'
      for (let i = 0; i < 26; i++) {
        const x = i * 21
        const h = 90 + 70 * hash(i)
        ctx.beginPath()
        ctx.moveTo(x - 24, H)
        ctx.lineTo(x, H - h)
        ctx.lineTo(x + 24, H)
        ctx.fill()
      }
    },
    s.left + 4.4,
    38,
    -40,
    -PI / 2,
    50,
    35,
    {},
  )
  put(s.right - 9, 0, -70, PI / 2, (b, far) => bookcase(b, far, s))
  yield 'bookcase'
}

/** Level, looking up. */
function card2(
  b: Bag,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
) {
  skin(b, 36, 26, (u, v) => [x + (u - 0.5) * w, y, z + (0.5 - v) * d], c)
}

function bookcase(b: Bag, far: boolean, s: Shelf) {
  const [w, h] = [150, 160]
  const y0 = s.floor
  b.kind = KIND.wood
  b.box('#4a2814', 0, y0 + h / 2, -7, w, h, 3)
  for (const q of [-1, 0, 1])
    b.box('#5d3520', (q * w) / 2, y0 + h / 2, 0, 5, h, 16)
  b.box('#6a3f26', 0, y0 + h, 1, w + 10, 6, 20)
  const rows = 5
  for (let j = 0; j <= rows; j++) {
    const y = y0 + 8 + (j * (h - 12)) / rows
    b.box('#5d3520', 0, y, 0, w, 3, 16)
    if (j === rows) break
    let x = -w / 2 + 5
    let n = 0
    while (x < w / 2 - 8) {
      const seed = j * 41 + n++
      const t = (far ? 9 : 3.4) + 3 * hash(seed)
      if (Math.abs(x + t / 2) < 4) {
        x += 5
        continue
      }
      if (hash(seed * 7) > 0.1) {
        const tall = 17 + 8 * hash(seed * 3)
        b.kind = KIND.gloss
        b.box(
          [
            '#7a2430',
            '#1f4a3a',
            '#2a3f66',
            '#8a6a2e',
            '#5a2a4a',
            '#a4552a',
            '#d8cba8',
          ][Math.floor(hash(seed * 5) * 7)],
          x + t / 2,
          y + 1.5 + tall / 2,
          1,
          t * 0.94,
          tall,
          12,
        )
        if (!far)
          b.box(GOLD, x + t / 2, y + 1.5 + tall * 0.8, 1.1, t * 0.95, 1, 12)
        b.kind = KIND.wood
      }
      x += t
    }
  }
}

function* window(
  put: Put,
  at: V3,
  w: number,
  h: number,
): Generator<string, void> {
  const [x, y, z] = at
  put(x, y, z - 26, 0, (b, far) => {
    // Night over a snowy hill: a moon, stars, firs and one lit cabin.
    b.kind = KIND.room
    lit(b, 0.42, () => {
      skin(
        b,
        20,
        14,
        (u, v) => [(u - 0.5) * w * 1.7, (v - 0.5) * h * 1.5, 0],
        (u, v) =>
          blend(
            blend('#7fa6e6', '#24468f', smooth(0.25, 0.95, v)),
            '#c9dcff',
            Math.exp(-(((u - 0.66) / 0.13) ** 2) - ((v - 0.68) / 0.15) ** 2) *
              0.8,
          ),
      )
      skin(
        b,
        36,
        3,
        (u, v) => [
          (u - 0.5) * w * 1.7,
          -h * 0.75 +
            v * h * (0.42 + 0.1 * Math.sin(u * 7) + 0.05 * Math.sin(u * 17)),
          2,
        ],
        '#b9ccf2',
      )
      for (let i = 0; i < (far ? 10 : 26); i++) {
        const p = jit(i * 3) * w * 0.75
        const t = 14 + 22 * hash(i * 7)
        const q = -h * 0.36 + jit(i) * 5
        for (let k = 0; k < 3; k++)
          b.cone(
            k === 2 ? '#8fa6d0' : '#3a5a86',
            p,
            q + k * t * 0.24,
            4,
            t * (0.3 - k * 0.07),
            t * 0.46,
            7,
          )
      }
    })
    lit(b, 1, () => {
      ball(b, '#fdf3d8', -w * 0.27, h * 0.27, 3, 8.5, undefined, 24, 14)
      for (let i = 0; i < 26; i++) {
        const r = 0.35 + 0.35 * hash(i)
        b.box(
          '#dfe9ff',
          jit(i * 5) * w * 0.7,
          h * (0.05 + 0.6 * hash(i * 9)),
          1,
          r,
          r,
          r,
        )
      }
      card(b, '#ffb23e', w * 0.2, -h * 0.27, 5, 3.4, 3.6)
      card(b, '#ffb23e', w * 0.26, -h * 0.27, 5, 3.4, 3.6)
    })
  })
  yield 'night'
  put(
    x,
    y,
    z,
    0,
    (b, far) => {
      b.kind = KIND.gloss
      const white = '#efe8d8'
      const t = 5
      for (const s of [-1, 1]) {
        b.box(white, (s * (w + t)) / 2, 0, 1, t, h + 2 * t, 9)
        b.box(white, 0, (s * (h + t)) / 2, 1, w, t, 9)
      }
      for (const q of [-1 / 6, 1 / 6])
        b.box(white, q * w * 1.0, 0, 0, 2.2, h, 3)
      for (let i = 1; i < 4; i++)
        b.box(white, 0, (i / 4 - 0.5) * h, 0, w, 2.2, 3)
      b.box(white, 0, -h / 2 - 5, 6, w + 22, 4, 18)
      // Frost in the corners of each pane, and snow on the bars.
      as(b, KIND.snow, () => {
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 4; j++) {
            const cx = ((i + 0.5) / 3 - 0.5) * w
            const cy = (j / 4 - 0.5) * h + 1.2
            b.lump(
              '#eaf2ff',
              cx,
              cy,
              0.4,
              w / 6.6,
              0.8 + hash(i * 3 + j) * 0.7,
              1.4,
              i + j,
              1,
            )
          }
      })
      // Curtains of red velvet, tied back.
      as(b, KIND.stucco, () => {
        for (const s of [-1, 1])
          skin(
            b,
            far ? 14 : 44,
            far ? 8 : 22,
            (u, v) => {
              const yy = mix(-h * 0.62, h * 0.66, v)
              const tie = Math.exp(-(((yy + h * 0.12) / (h * 0.2)) ** 2))
              const wide = mix(27, 11, tie)
              const edge = s * (w / 2 + 17)
              const fold =
                Math.sin(u * 44) * (2.1 - tie) + Math.sin(u * 19 + v * 2) * 0.9
              return [edge - s * u * wide, yy, 9 + fold]
            },
            (u) => blend('#7c1420', '#b8232f', 0.5 + 0.5 * Math.sin(u * 44)),
            { flip: s > 0 },
          )
      })
      b.kind = KIND.gloss
      for (const s of [-1, 1])
        ring(b, GOLD, s * (w / 2 + 11.5), -h * 0.12, 9, 5.4, 0.9, false, 16)
      b.tube(
        GOLD,
        -w / 2 - 30,
        h * 0.66,
        9,
        1.6,
        w / 2 + 30,
        h * 0.66,
        9,
        1.6,
        12,
      )
      for (const s of [-1, 1]) ball(b, GOLD, s * (w / 2 + 31), h * 0.66, 9, 3.4)
      garland(
        b,
        sagged([-w / 2 - 10, h * 0.6, 14], [w / 2 + 10, h * 0.6, 14], 11, 12),
        5,
        3,
        { step: 2.2 },
      )
      string(
        b,
        sagged([-w / 2 - 10, h * 0.6, 17], [w / 2 + 10, h * 0.6, 17], 11.5, 12),
        6,
        0.9,
        ['#ffd98a'],
      )
      bow(b, '#c3202f', 0, h * 0.44, 18, 8)
    },
    0.12,
  )
  yield 'window'
}

function floorLamp(b: Bag, high: number) {
  b.kind = KIND.gloss
  lathe(
    b,
    '#a5762c',
    0,
    0,
    0,
    [
      [14, 0],
      [13, 3],
      [3, 6],
      [1.2, 12],
      [1.2, high - 12],
      [2.4, high - 8],
    ],
    20,
  )
  b.kind = KIND.room
  lit(b, 0.75, () =>
    lathe(
      b,
      '#ffb65a',
      0,
      high - 14,
      0,
      [
        [25, 0],
        [22, 10],
        [15, 26],
        [13, 30],
      ],
      30,
    ),
  )
  lit(b, 1, () => ball(b, '#ffe6b0', 0, high, 0, 5))
  b.kind = KIND.gloss
  ring(b, '#8a5a20', 0, high - 14, 0, 25, 0.8)
  ring(b, '#8a5a20', 0, high + 16, 0, 13, 0.7)
}

/** A wing chair with a blanket over its back. Its seat looks towards +z. */
export function armchair(b: Bag, far: boolean) {
  b.kind = KIND.fabric
  const [red, deep] = ['#94303c', '#5f1822']
  // Deep buttons in a diamond pattern pull the velvet in.
  const pull = (x: number, y: number) => {
    const [p, q] = [x / 12 + y / 14, x / 12 - y / 14]
    return Math.min(1, 1.5 * Math.abs(Math.sin(p * PI) * Math.sin(q * PI)))
  }
  const crest = (x: number) => 12 * Math.cos((x / 40) * PI * 0.5) ** 1.4
  skin(
    b,
    far ? 14 : 72,
    far ? 8 : 40,
    (u, v) => {
      const t = u * PI * 2
      const p = Math.sin(mix(0.04, 0.96, v) * PI) ** 0.2
      const [c, s] = [Math.cos(t), Math.sin(t)]
      const x = Math.sign(c) * Math.abs(c) ** 0.6 * 37 * p
      const y = mix(20, 108, v) + crest(x) * v ** 2
      const out = s > 0 ? 5 * (pull(x, y) - 0.5) * s ** 0.5 : 0
      return [
        x,
        y,
        -28 - (v - 0.5) * 14 + Math.sign(s) * Math.abs(s) ** 0.6 * 10 * p + out,
      ]
    },
    (u, v) => {
      const c = Math.cos(u * PI * 2)
      const x = Math.sign(c) * Math.abs(c) ** 0.6 * 37
      return blend(deep, red, pull(x, mix(20, 108, v) + crest(x) * v ** 2))
    },
    { flip: true },
  )
  for (const s of [-1, 1]) {
    // Wings at the head, and arms that roll outwards.
    b.lump(red, s * 35, 82, -14, 7, 30, 19, 3, far ? 2 : 3)
    b.lump(red, s * 37, 44, 4, 8, 14, 33, 4, far ? 2 : 3)
    b.tube(red, s * 39, 57, -26, 8.5, s * 39, 57, 34, 8.5, far ? 9 : 26)
    b.lump(tone(red, 0.08), s * 39, 57, 34, 8.4, 8.4, 3, 0, far ? 2 : 3)
    as(b, KIND.gloss, () => {
      b.tube('#e2a93c', s * 39, 57, 35, 2.4, s * 39, 57, 37.6, 1.6, 14)
      lathe(
        b,
        '#5a3018',
        s * 34,
        0,
        30,
        [
          [3, 0],
          [2.2, 6],
          [5, 13],
          [4, 18],
        ],
        far ? 8 : 18,
      )
    })
  }
  // A thick cushion with piping round it, and a skirt with a fringe.
  b.box(deep, 0, 25, 4, 74, 18, 62)
  b.lump(tone(red, 0.06), 0, 41, 4, 33, 11, 34, 0, far ? 2 : 3)
  pipe(
    b,
    '#e2a93c',
    Array.from({ length: 33 }, (_, k) => {
      const t = (k / 32) * PI * 2
      const [c, n] = [Math.cos(t), Math.sin(t)]
      return [
        Math.sign(c) * Math.abs(c) ** 0.5 * 32,
        42,
        4 + Math.sign(n) * Math.abs(n) ** 0.5 * 33,
      ] as const
    }),
    0.9,
    6,
  )
  if (!far) {
    for (let k = 0; k < 44; k++)
      b.box('#e2a93c', (k / 43 - 0.5) * 73, 13, 35.4, 1, 7 + 2 * hash(k), 0.8)
    as(b, KIND.gloss, () => {
      for (let j = 0; j < 7; j++)
        for (let k = -3; k <= 3; k++) {
          const [x, y] = [(k + (j % 2) / 2) * 12, 49 + j * 7]
          if (Math.abs(x) > 32) continue
          const v = (y - 20) / 88
          b.lump('#e2a93c', x, y, -28 - (v - 0.5) * 14 + 8.4, 1.3, 1.3, 1, 0, 2)
        }
    })
  }
  // Grandmother's blanket.
  const wool = ['#d9a441', '#2f7a5a', '#f1e6cc', '#c2542e', '#3a6ea0']
  skin(
    b,
    far ? 8 : 24,
    far ? 8 : 24,
    (u, v) => {
      const a = v * 2 - 1
      const over = 1 - Math.min(1, Math.abs(a) * 3)
      return [
        (u - 0.5) * 44 + 4,
        114 - Math.abs(a) * 34 + over * 3,
        -31 - a * 12 - Math.sign(a) * 2.4,
      ]
    },
    (u, v) => wool[(Math.floor(u * 6) + Math.floor(v * 6) * 2) % 5],
    { cells: true },
  )
}

/** The family's tree: boughs in rows, with everything that ever hung on it. */
export function bigTree(b: Bag, far: boolean, tall: number) {
  const wide = tall * 0.36
  b.kind = KIND.wood
  b.tube('#4d311f', 0, 0, 0, 5, 0, tall * 0.9, 0, 1.4, 10)
  b.kind = KIND.leaf
  const greens = ['#174a34', '#1f6242', '#2b7a50', '#3a8f5c']
  const tiers = far ? 13 : 26
  const at = (u: number, a: number, out = 1): V3 => {
    const r =
      wide * (1 - u) ** 0.9 * (0.9 + 0.1 * Math.sin(a * 9 + u * 60)) * out
    return [Math.cos(a) * r, tall * (0.1 + 0.86 * u), Math.sin(a) * r]
  }
  // From afar there are fewer needles, so skirts of green keep it dense.
  for (let i = 0; far && i < 12; i++) {
    const u = i / 12
    const r = wide * (1 - u) ** 0.9
    const y = tall * (0.1 + 0.86 * u)
    const teeth = Math.round(8 + 14 * (1 - u))
    skin(
      b,
      teeth * 2,
      2,
      (p, v) => {
        const a = p * PI * 2 + i
        const tip = Math.round(p * teeth * 2) % 2 ? 1 : 0.8
        const d = r * mix(0.98 * tip, 0.12, v)
        const h = mix(tip === 1 ? -3.4 : 0, tall * 0.115, v)
        return [Math.sin(a) * d, y + h, Math.cos(a) * d]
      },
      (p, v) =>
        v > 0
          ? greens[v > 0.6 ? 0 : 1]
          : Math.round(p * teeth * 2) % 2
            ? (Math.round(p * teeth) + i) % 3
              ? greens[3]
              : '#cfe0e6'
            : greens[2],
    )
  }
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    const r = wide * (1 - u) ** 0.9
    const n = Math.max(6, Math.round((far ? 15 : 34) * (1 - u) ** 0.8))
    for (let k = 0; k < n; k++) {
      const seed = i * 61 + k
      const a = (k / n) * PI * 2 + i * 0.7 + jit(seed) * 0.08
      // The half that no lens ever sees stays thin.
      if (Math.sin(a) < -0.45) continue
      const [cos, sin] = [Math.cos(a), Math.sin(a)]
      const y = tall * (0.1 + 0.86 * u)
      const layers = far ? 1 : 3
      for (let q = 0; q < layers; q++) {
        const s = 1 - q * 0.26
        sprig(
          b,
          greens[(seed + q) % 4],
          cos * r * s * 0.8,
          y + q * 2.4,
          sin * r * s * 0.8,
          cos,
          -0.34 + q * 0.2,
          sin,
          tall * (far ? 0.1 : 0.062) * (0.8 + 0.4 * hash(seed)),
          seed + q * 9,
          far ? 5 : 9,
          0.13,
          0.62,
        )
      }
      if (!far && hash(seed * 3) < 0.4)
        as(b, KIND.snow, () =>
          b.lump(
            '#eef4ff',
            cos * r * 0.92,
            y + 1.2,
            sin * r * 0.92,
            3,
            0.9,
            3,
            seed,
          ),
        )
    }
  }
  // Beads and ribbon wind round it.
  const turns = 7
  const wind = (off: number, out: number): V3[] =>
    Array.from({ length: turns * (far ? 10 : 22) }, (_, i) => {
      const u = i / (turns * (far ? 10 : 22))
      const [x, y, z] = at(u * 0.95, u * turns * PI * 2 + off, out)
      return [x, y + 2.4 * Math.cos(u * turns * 24), z] as const
    })
  as(b, KIND.gloss, () => {
    pipe(b, '#c3202f', wind(0, 1.03), 0.95, 6)
    const beads = wind(PI, 1.04)
    beads.forEach(([x, y, z], i) => {
      if (z < -8 || (far && i % 2)) return
      ball(b, GOLD, x, y, z, 0.95, undefined, 7, 5)
    })
    const n = far ? 34 : 120
    for (let i = 0; i < n; i++) {
      const u = 0.9 * hash(i * 3.3)
      const a = PI / 2 + jit(i * 7.1) * 2.1
      const [x, y, z] = at(u, a, 1.05)
      const r = (2 + 1.5 * hash(i)) * (1 - u * 0.4)
      const c = [
        '#c8202e',
        '#e3a92f',
        '#f0ead9',
        '#2e63b8',
        '#1fa07a',
        '#a8327a',
      ][i % 6]
      if (i % 9 === 4) bow(b, '#e3a92f', x, y, z + 1, r * 1.5)
      else bauble(b, c, x, y - r, z, r, i % 3 ? undefined : '#fff0c4')
    }
  })
  b.kind = KIND.plain
  lit(b, 1, () => {
    const n = far ? 70 : 300
    for (let i = 0; i < n; i++) {
      const u = (i / n) * 0.97
      const a = Math.sqrt(u) * 170
      if (Math.sin(a) < -0.3) continue
      const [x, y, z] = at(u, a, 1.0)
      const c = i % 4 ? '#ffc04a' : BULBS[(i >> 2) % 5]
      ball(b, c, x, y, z, far ? 1.2 : 0.85, undefined, 6, 4)
    }
    // The star.
    const y = tall * 1.03
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2 + PI / 2
      b.tube(
        '#ffcf4a',
        0,
        y,
        0,
        4,
        Math.cos(a) * 12,
        y + Math.sin(a) * 12,
        0,
        0.1,
        4,
      )
    }
  })
  lathe(
    b,
    '#7a1f28',
    0,
    0,
    0,
    [
      [34, 0],
      [30, 3],
      [5, 7],
    ],
    24,
  )
}
