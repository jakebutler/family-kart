import type { Block, Room } from '../../../../battle'
import { type Bag, hash, KIND, noise2 } from '../../../gp/mesh'
import type { Site } from '../../site'
import { at } from '../../stock'
import {
  as,
  ball,
  blend,
  bow,
  garland,
  GOLD,
  icicles,
  jit,
  lantern,
  lit,
  mix,
  pane,
  pine,
  skin,
  smooth,
  SNOW,
  snowPad,
  snowRoof,
  string,
  tone,
  type V3,
} from './kit'
import { COLD } from './frost'
import { carols, sled } from './folk'
import { along, WAY } from './globe'
import { bender, clearOf, footAt, onRim, spotFor } from './rim'
import {
  close,
  coarse,
  crag,
  deck,
  facing,
  snowman,
  star,
  strata,
  topOf,
} from './stuff'

const PI = Math.PI
const STONE = ['#565c6b', '#6b7180', '#474d5b', '#7d8290']
const LOGS = '#8a5a36'

/** Log cabin: `w` along x, `d` along z, its door towards +z. */
export function cabin(
  b: Bag,
  far: boolean,
  w: number,
  d: number,
  h: number,
  seed = 0,
) {
  const wall = h * 0.56
  const rows = far ? 1 : Math.max(4, Math.round(wall / 0.3))
  as(b, KIND.wood, () => {
    if (far) b.box(LOGS, 0, wall / 2, 0, w, wall, d)
    else {
      b.box('#5b3a22', 0, wall / 2, 0, w - 0.3, wall, d - 0.3)
      const r = wall / rows / 2
      for (let i = 0; i < rows; i++) {
        const y = r * (2 * i + 1)
        const c = tone(LOGS, jit(i * 3 + seed) * 0.16)
        for (const s of [-1, 1]) {
          b.tube(
            c,
            -w / 2 - 0.2,
            y,
            s * (d / 2 - r),
            r,
            w / 2 + 0.2,
            y,
            s * (d / 2 - r),
            r,
            8,
          )
          b.tube(
            tone(c, 0.06),
            s * (w / 2 - r),
            y + r * 0.5,
            -d / 2 - 0.2,
            r,
            s * (w / 2 - r),
            y + r * 0.5,
            d / 2 + 0.2,
            r,
            8,
          )
        }
      }
    }
    // Gables of upright boards.
    for (const s of [-1, 1]) {
      const z = s * (d / 2 - 0.12)
      const n = far ? 1 : 9
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n) * 2 - 1
        const y = (1 - Math.abs(u)) * (h - wall)
        if (far) break
        b.box(
          tone('#a06c42', jit(i + seed) * 0.12),
          (u * w) / 2,
          wall + y / 2,
          z,
          (w / n) * 0.95,
          y + 0.1,
          0.12,
        )
      }
      if (far)
        b.box(
          '#a06c42',
          0,
          wall + (h - wall) * 0.3,
          z,
          w * 0.6,
          (h - wall) * 0.6,
          0.12,
        )
    }
  })
  snowRoof(b, wall, w, d, h - wall, 0.42, 0.24, seed)
  as(b, KIND.wood, () => {
    const a = Math.atan2(h - wall, w / 2)
    const l = Math.hypot(h - wall, w / 2) + 0.45
    for (const s of [-1, 1]) {
      const x = s * (w / 4 + 0.13)
      b.box('#6b4226', x, (wall + h) / 2 - 0.14, 0, l, 0.12, d + 0.8, {
        z: -s * a,
      })
    }
  })
  const z = d / 2 + 0.02
  // Its door has a wreath, and its windows look at the snow.
  as(b, KIND.gloss, () => {
    b.box('#a3242b', 0, 0.62, z, 0.7, 1.24, 0.1)
    b.box('#f4e6c8', 0, 1.28, z, 0.86, 0.1, 0.14)
    if (!far) {
      ball(b, GOLD, 0.24, 0.6, z + 0.08, 0.04, 0.04, 7, 5)
      garland(
        b,
        Array.from({ length: 13 }, (_, i): V3 => [
          Math.cos((i / 6) * PI) * 0.2,
          0.92 + Math.sin((i / 6) * PI) * 0.2,
          z + 0.1,
        ]),
        0.09,
        seed,
        { berries: true, step: 0.05 },
      )
      bow(b, '#d3202c', 0, 0.74, z + 0.14, 0.12)
    }
  })
  for (const s of [-1, 1]) {
    pane(b, far, s * w * 0.31, wall * 0.55, z, w * 0.2, wall * 0.42, seed + s)
    pane(
      b,
      far,
      s * w * 0.31,
      wall * 0.55,
      -z,
      w * 0.2,
      wall * 0.42,
      seed + s + 4,
    )
  }
  pane(
    b,
    far,
    0,
    wall + (h - wall) * 0.38,
    d / 2 + 0.02,
    w * 0.17,
    (h - wall) * 0.36,
    seed + 9,
    { arch: true },
  )
  // A chimney of round stones.
  const cx = w * 0.28
  as(b, KIND.rock, () => {
    b.box('#6d6a70', cx, h * 0.86, -d * 0.18, 0.56, h * 0.62, 0.56)
    if (!far)
      close(b, () => {
        for (let i = 0; i < 26; i++) {
          const f = i % 4
          const a = (f * PI) / 2
          const u = jit(i * 7) * 0.2
          b.lump(
            STONE[i % 4],
            cx + Math.sin(a) * 0.28 + Math.cos(a) * u,
            h * 0.62 + (i / 26) * h * 0.5,
            -d * 0.18 + Math.cos(a) * 0.28 - Math.sin(a) * u,
            0.13,
            0.1,
            0.13,
            i,
            1,
          )
        }
      })
  })
  snowPad(b, cx, h * 1.16, -d * 0.18, 0.36, 0.36, 0.2, seed)
  if (!far) {
    icicles(
      b,
      -d / 2 - 0.3,
      d / 2 + 0.3,
      wall - 0.12,
      w / 2 + 0.36,
      14,
      0.4,
      seed,
      'z',
    )
    icicles(
      b,
      -d / 2 - 0.3,
      d / 2 + 0.3,
      wall - 0.12,
      -w / 2 - 0.36,
      14,
      0.4,
      seed + 5,
      'z',
    )
    string(
      b,
      [
        [-w / 2 - 0.3, wall - 0.02, z + 0.36],
        [0, h - 0.04, z + 0.36],
        [w / 2 + 0.3, wall - 0.02, z + 0.36],
      ],
      0.28,
      0.06,
    )
  }
}

/** The lodge above the falls: three gables, stone below, lit on every floor. */
export function lodge(b: Bag, far: boolean) {
  const parts: [x: number, w: number, h: number, z: number][] = [
    [-3.1, 3.2, 3.2, -0.2],
    [0, 3.6, 4.3, 0],
    [3.1, 3, 3.4, -0.15],
  ]
  for (const [k, [x, w, h, z]] of parts.entries()) {
    const wall = h * 0.62
    as(b, KIND.rock, () =>
      b.box('#7a7680', x, 0.35, z - 0.7, w + 0.1, 0.9, 1.6),
    )
    as(b, KIND.wood, () => {
      b.box('#c79a5e', x, wall / 2 + 0.3, z - 0.7, w, wall, 1.46)
      if (!far)
        for (let i = 0; i <= 4; i++) {
          b.box(
            '#6b4226',
            x + (i / 4 - 0.5) * w,
            wall / 2 + 0.3,
            z + 0.05,
            0.1,
            wall,
            0.08,
          )
          if (i < 3)
            b.box(
              '#6b4226',
              x,
              0.8 + (i * (wall - 0.5)) / 2,
              z + 0.06,
              w,
              0.09,
              0.08,
            )
        }
    })
    b.kind = KIND.wood
    // The gable, and its roof whose ridge runs away from the eye.
    const rise = h - wall
    skin(
      b,
      1,
      1,
      (u, v) => [x + (u - 0.5) * w * (1 - v), 0.3 + wall + v * rise, z + 0.03],
      '#b5854c',
    )
    const from = b.pos.length
    snowRoof(b, 0.3 + wall, w, 1.7, rise, 0.36, 0.2, k * 7)
    b.kind = KIND.wood
    const a = Math.atan2(rise, w / 2)
    for (const s of [-1, 1])
      b.box(
        '#5b3a22',
        s * (w / 4 + 0.12),
        0.3 + wall + rise / 2 - 0.12,
        0,
        Math.hypot(rise, w / 2) + 0.4,
        0.1,
        2.3,
        { z: -s * a },
      )
    b.rework(from, (v) => v.set(v.x + x, v.y, v.z + z - 0.7))
    const n = k === 1 ? 3 : 2
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 2; j++)
        pane(
          b,
          far,
          x + ((i + 0.5) / n - 0.5) * w * 0.88,
          1.02 + j * (wall * 0.44),
          z + 0.1,
          (w / n) * 0.52,
          wall * 0.26,
          k * 9 + i * 3 + j,
          { snow: false },
        )
    pane(
      b,
      far,
      x,
      0.3 + wall + rise * 0.34,
      z + 0.08,
      w * 0.2,
      rise * 0.4,
      k * 5,
      { arch: true, snow: false },
    )
    if (!far)
      string(
        b,
        [
          [x - w / 2 - 0.3, 0.3 + wall - 0.1, z + 0.34],
          [x, h + 0.34, z + 0.34],
          [x + w / 2 + 0.3, 0.3 + wall - 0.1, z + 0.34],
        ],
        0.26,
        0.055,
        ['#ffd98a'],
      )
  }
  as(b, KIND.rock, () => {
    for (const x of [-1.62, 1.66]) {
      b.box('#6d6a70', x, 2.6, -0.7, 0.55, 5, 0.6)
      snowPad(b, x, 5.08, -0.7, 0.36, 0.38, 0.2, x)
    }
  })
}

/** The hillside at the falls: a cliff, trees, the lodge and a frozen curtain. */
const FALLS = { wide: 7.4, high: 13, all: 36 }
export function drawFalls(site: Site, i: number, a: number, foot = 0) {
  const { wide, high, all } = FALLS
  const top = (x: number) =>
    high *
      smooth(all / 2 - 0.5, all / 2 - 5.4, Math.abs(x)) *
      (0.88 + 0.18 * noise2(x * 0.35 + 4, 2)) +
    3 * Math.exp(-(((x + 11) / 3) ** 2)) -
    0.9 * Math.exp(-((x / (wide * 0.42)) ** 4)) +
    0.6
  const out = (x: number, y: number) =>
    0.12 +
    0.24 *
      y *
      (1 - 0.35 * Math.exp(-((x / 2.6) ** 2))) *
      // A shoulder that the lodge stands on.
      (1 - 0.5 * smooth(5.6, 4, Math.abs(x - 8.2))) +
    0.9 * (noise2(x * 0.55, y * 0.5) - 0.4)
  onRim(
    site,
    i,
    a,
    (b, far) => {
      as(b, KIND.rock, () =>
        skin(
          b,
          far ? 26 : 130,
          far ? 8 : 60,
          (u, v) => {
            const x = (u - 0.5) * all
            const y = v * top(x) - 0.2
            return [
              x,
              y,
              -Math.max(-0.1, out(x, y) + strata([x, y, 0], 3, 0.95).out),
            ]
          },
          (u, v) => {
            const x = (u - 0.5) * all
            return strata([x, v * top(x) - 0.2, 0], 3, 0.95).hue
          },
        ),
      )
      // Snow on the brow.
      as(b, KIND.snow, () =>
        skin(
          b,
          far ? 26 : 120,
          far ? 2 : 6,
          (u, v) => {
            const x = (u - 0.5) * all
            const y = top(x)
            const t = v * PI * 0.55
            return [
              x,
              y - 0.32 + Math.sin(t) * (0.42 + 0.3 * noise2(x * 0.9, 8)),
              -(out(x, y) - 0.34 + (1 - Math.cos(t)) * 2.4),
            ]
          },
          SNOW,
        ),
      )
      // Ice: columns that froze on both sides of the water.
      as(b, KIND.gloss, () => {
        const n = far ? 14 : 58
        for (let k = 0; k < n; k++) {
          const side = k % 2 ? 1 : -1
          const x = side * mix(wide * 0.33, wide * 0.98, hash(k * 3))
          const y1 = top(x) - 0.1
          const y0 = hash(k * 7) < 0.4 ? 0 : y1 * hash(k * 5) * 0.7
          const r = 0.16 + 0.24 * hash(k)
          const z = -out(x, (y0 + y1) / 2) + 0.12
          const c = blend('#8fc8f4', '#e4f4ff', hash(k * 11))
          lit(b, 0.05, () => {
            b.tube(
              c,
              x,
              y1,
              -out(x, y1) + 0.1,
              r,
              x + jit(k) * 0.1,
              mix(y0, y1, 0.4),
              z,
              r * 0.8,
              far ? 5 : 8,
              false,
            )
            b.tube(
              c,
              x + jit(k) * 0.1,
              mix(y0, y1, 0.4),
              z,
              r * 0.8,
              x,
              y0,
              z + 0.1,
              y0 ? 0.01 : r * 1.4,
              far ? 5 : 8,
              false,
            )
          })
        }
      })
      // Firs on ledges, and the lodge up on the right.
      const firs: [number, number, number][] = [
        [-16.4, 4.4, 1.3],
        [-14.2, 5.8, 1.7],
        [-11.4, 5, 1.5],
        [-8.4, 4.4, 1.3],
        [12.2, 5, 1.5],
        [14.4, 4.6, 1.4],
        [16.6, 3.8, 1.2],
      ]
      for (const [k, [x, tall, w]] of firs.entries()) {
        const y = Math.min(top(x) * 0.6, 6.6)
        const from = b.pos.length
        pine(b, far || k > 3, tall, w, k * 5 + 1, 0.85)
        b.rework(from, (v) =>
          v.set(v.x * 0.9 + x, v.y + y, v.z * 0.62 - out(x, y) - 0.1),
        )
      }
      const from = b.pos.length
      lodge(b, far)
      const y = top(7.4) - 0.5
      b.rework(from, (v) =>
        v.set(v.x * 0.86 + 8.2, v.y * 0.86 + y, v.z * 0.6 - 2.3),
      )
    },
    foot,
  )
}
/** Where water runs down: a sheet of points for the shader in glass.ts. */
export function fallsSheet(site: Site, i: number, a: number) {
  const bend = bender(site, i, a, footOf(site, i))
  const { wide, high } = FALLS
  return (u: number, v: number): V3 => {
    const x = (u - 0.5) * wide * (0.62 + 0.1 * v)
    const y = high * 0.86 * (1 - v)
    return bend(x, y, -(0.24 * y * 0.7 + 0.1) + 0.42 + 0.35 * v)
  }
}
/** In the middle of its half, above the terrace. */
export const fallsAt = (site: Site, i: number) =>
  spotFor(site, i, WAY.snoqualmie, 24)
/** How high the terrace is that the water falls on. */
export const footOf = (site: Site, i: number) =>
  footAt(site, i, fallsAt(site, i))

const TIMBER = '#7b5538'
/** Everything of Snoqualmie that karts can touch. */
/** Coloured bulbs that wind up a fir, on a wire. */
function fairy(b: Bag, far: boolean, tall: number, seed: number) {
  if (far) return
  const line = Array.from({ length: 33 }, (_, i): V3 => {
    const u = i / 32
    const a = u * 23 + seed
    const r = 0.27 * tall * 1.5 * 0.68 * (1 - u * 0.96) ** 0.86 + 0.06
    return [Math.cos(a) * r, tall * (0.16 + 0.78 * u), Math.sin(a) * r]
  })
  coarse(b, 0.5, () => string(b, line, 0.46, 0.1))
}

export const SNOQUALMIE: Record<
  string,
  (b: Bag, far: boolean, blk: Block, room: Room) => void
> = {
  path: (b, far, blk) =>
    crag(b, far, blk, {
      side: 0.62,
      top: (x, z) =>
        blend(
          '#ffffff',
          '#c6d6ee',
          Math.min(
            1,
            1.2 * Math.exp(-(((Math.abs(x) - 1.1) / 0.45) ** 2)) +
              0.3 * noise2(x, z),
          ),
        ),
      soft: 0.25,
      over: 0.12,
    }),
  rock: (b, far, blk) => {
    crag(b, far, blk, {
      side: 0.62,
      soft: 0.9,
      over: 0.18,
      rough: 0.34,
    })
    if (!far && blk.y0 <= 0.2)
      close(b, () => {
        // Stones at its foot.
        for (let i = 0; i < 9; i++) {
          const t = i * 0.7 + blk.x
          const [w, d] = blk.r ? [blk.r, blk.r] : [blk.hx, blk.hz]
          b.lump(
            STONE[i % 4],
            Math.sin(t) * w,
            0.05,
            Math.cos(t) * d,
            0.24,
            0.18,
            0.24,
            i,
            1,
            SNOW,
          )
        }
      })
  },
  ledge: (b, far, blk) => {
    crag(b, far, blk, {
      side: 0.62,
      soft: 0.2,
      over: 0.2,
      rough: 0.2,
    })
    if (far) return
    const n = Math.round(blk.hx * 6)
    const y = blk.y0 > 0.2 ? blk.y0 + 0.1 : blk.y1 - 0.2
    icicles(b, -blk.hx, blk.hx, y, blk.hz - 0.05, n, 0.8, blk.x)
    icicles(b, -blk.hx, blk.hx, y, 0.05 - blk.hz, n, 0.8, blk.z)
    // Where it falls into the pool.
    for (const s of [-1, 1])
      icicles(
        b,
        s * 4.2,
        s * blk.hz,
        y,
        blk.hx + 0.02,
        Math.round(blk.hz * 4),
        1.1,
        blk.x + s,
        'z',
      )
  },
  boulder: (b, far, blk) =>
    crag(b, far, blk, {
      side: 0.62,
      soft: 0.9,
      over: 0.2,
      rough: 0.4,
    }),
  fir: (b, far, blk) => {
    at(b, blk, 0)
    const seed = blk.x * 1.3 + blk.z
    const tall = Math.max(4.6, blk.y1)
    b.stamp(COLD.fir, {
      size: [0.068 * tall * 1.5, tall / 10, 0.068 * tall * 1.5],
      turn: hash(seed) * 6,
    })
    if (hash(seed) > 0.4) fairy(b, far, tall, seed)
    if (!far) snowPad(b, 0, -0.04, 0, 1.3, 1.3, 0.22, seed, 2)
    if (hash(seed) > 0.4) star(b, Math.max(4.6, blk.y1) + 0.1, 0.34)
  },
  log: (b, far, blk) => {
    at(b, blk, 0)
    const long = Math.max(blk.hx, blk.hz)
    const along = blk.hx > blk.hz
    const r = Math.min(Math.min(blk.hx, blk.hz), blk.y1 / 2 || 0.4)
    const turn = (u: number, y: number, v: number): V3 =>
      along ? [u, y, v] : [v, y, u]
    as(b, KIND.bark, () => {
      const [p, q] = [turn(-long, r, 0), turn(long, r, 0)]
      b.tube('#6f4e36', ...p, r, ...q, r * 0.92, far ? 7 : 16)
      if (!far)
        for (const [u, s] of [
          [-0.4, 1],
          [0.35, -1],
        ] as const) {
          const [c, d] = [
            turn(u * long, r * 1.2, s * r * 0.5),
            turn(u * long + 0.2, r * 2.1, s * r * 1.3),
          ]
          b.tube('#6f4e36', ...c, 0.12, ...d, 0.07, 7)
        }
    })
    as(b, KIND.wood, () => {
      for (const s of [-1, 1])
        for (let k = 0; k < (far ? 1 : 4); k++) {
          const [p, q] = [
            turn(s * (long + 0.005 * k), r, 0),
            turn(s * (long + 0.02 + 0.005 * k), r, 0),
          ]
          b.tube(
            k % 2 ? '#c99b66' : '#e6c08c',
            ...p,
            r * (0.88 - k * 0.22),
            ...q,
            r * (0.88 - k * 0.22),
            14,
          )
        }
    })
    snowPad(
      b,
      0,
      r * 1.72,
      0,
      along ? long * 0.97 : r * 0.85,
      along ? r * 0.85 : long * 0.97,
      r * 0.5,
      blk.x,
      5,
    )
  },
  cabin: (b, far, blk, room) => {
    const f = facing(blk, room)
    b.place(blk.x, 0, blk.z, f.yaw)
    cabin(b, far, f.w - 0.5, f.d - 0.5, Math.max(3, blk.y1), blk.x)
  },
  trestle: (b, far, blk) => {
    // A deck of ties with two rails let in, so that karts can drive on it.
    const long = blk.hz >= blk.hx
    deck(b, far, blk, {
      board: TIMBER,
      beam: '#5a3c28',
      step: 0.62,
      edge: ['#f4f7ff', '#c8372c'],
    })
    if (blk.y0 > 0.2 && !far) {
      at(b, blk, 0)
      as(b, KIND.wood, () => {
        const e = long ? blk.hz : blk.hx
        const n = Math.max(2, Math.round(e / 1.1))
        for (const s of [-1, 1])
          for (let i = 0; i < n; i++) {
            const u = ((i + 0.5) / n) * 2 * e - e
            const x = s * ((long ? blk.hx : blk.hz) - 0.2)
            const y = blk.y0 - 0.1
            const w = e / n
            for (const k of [-1, 1])
              b.tube(
                '#5a3c28',
                long ? x : u,
                y,
                long ? u : x,
                0.07,
                long ? x : u + k * w,
                y - 0.75,
                long ? u + k * w : x,
                0.07,
                6,
              )
          }
      })
    }
    at(b, blk, 0)
    as(b, KIND.metal, () => {
      for (const s of [-1, 1])
        for (const [o, c] of [
          [0, '#8d929c'],
          [0.07, '#c9ced6'],
        ] as const) {
          const h = topOf(blk, 0) + 0.005 + o * 0.12
          if (long) b.box(c, s * 0.72, h, 0, 0.12 - o, 0.03, 2 * blk.hz)
          else b.box(c, 0, h, s * 0.72, 2 * blk.hx, 0.03, 0.12 - o)
        }
    })
  },
  trestleleg: (b, far, blk) => {
    at(b, blk, 0)
    const r = blk.r || Math.min(blk.hx, blk.hz)
    as(b, KIND.wood, () => {
      for (const s of [-1, 1]) {
        b.tube(
          TIMBER,
          s * r * 1.05,
          -0.3,
          0,
          0.17,
          s * r * 0.5,
          blk.y1,
          0,
          0.14,
          8,
        )
        if (!far)
          b.box(
            '#5a3c28',
            0,
            blk.y1 * 0.45,
            s * 0.14,
            Math.hypot(r * 2, blk.y1 * 0.8),
            0.14,
            0.08,
            { z: s * Math.atan2(blk.y1 * 0.8, r * 2) },
          )
      }
      b.box(TIMBER, 0, blk.y1 - 0.14, 0, r * 2 + 0.3, 0.24, 0.34)
    })
    snowPad(b, 0, -0.05, 0, r + 0.5, 0.6, 0.3, blk.x, 2)
  },
}

/** Where smoke leaves the chimney of a cabin. */
export function cabinSmoke(blk: Block, room: Room): V3 {
  const f = facing(blk, room)
  const [x, z] = [(f.w - 0.5) * 0.28, (f.d - 0.5) * -0.18]
  const [c, s] = [Math.cos(f.yaw), Math.sin(f.yaw)]
  const h = Math.max(3, blk.y1) * 1.2 + 0.2
  return [blk.x + x * c - z * s, h, blk.z + x * s + z * c]
}

/** People, lamps and small things that nobody can bump into. */
export function* dressSnoqualmie(site: Site, i: number) {
  drawFalls(site, i, fallsAt(site, i), footOf(site, i))
  yield 'falls'
  const spots: [number, (b: Bag, far: boolean) => void][] = [
    [-0.72, (b, far) => snowman(b, far, 0, -0.15, 0.95)],
    [-0.5, sled],
    [-2.55, carols],
  ]
  for (const [want, draw] of spots)
    onRim(site, i, spotFor(site, i, want, 4), draw)
  yield 'folk'
  // Cabins and a wood along the glass, on either side of the water.
  for (const [k, [a, w, h]] of (
    [
      [-0.34, 4.4, 4.2],
      [-2.32, 4.8, 4.6],
      [-2.84, 4.2, 4],
    ] as const
  ).entries()) {
    const spot = spotFor(site, i, a, w + 1)
    onRim(site, i, spot, (b, far) => {
      const from = b.pos.length
      cabin(b, far, w, 3.4, h, k * 7 + 2)
      b.rework(from, (v) => v.set(v.x, v.y + 0.25, v.z * 0.42 - 0.95))
    })
    yield 'cabin'
  }
  onRim(site, i, 0, (b, far) => {
    const r = site.def.rooms[i].r
    for (let k = 0; k < 46; k++) {
      const a = -PI * ((k + 0.5 + jit(k) * 0.3) / 46)
      // The falls have trees of their own.
      if (Math.abs(a - WAY.snoqualmie) < 0.5 || clearOf(site, i, a) < 0.04)
        continue
      const tall = 4 + 4.4 * hash(k * 3)
      const foot = footAt(site, i, a)
      const from = b.pos.length
      pine(b, far || k % 3 > 0, tall, tall * 0.29, k * 5 + 1, 0.85)
      b.rework(from, (v) =>
        v.set(v.x + a * r, v.y + foot + 0.15, v.z * 0.5 - 1.5),
      )
    }
  })
  yield 'wood'
  for (const a of along(site, i, 'snoqualmie', 7)) {
    if (Math.abs(a - WAY.snoqualmie) < 0.3) continue
    const foot = footAt(site, i, a)
    onRim(
      site,
      i,
      a,
      (b, far) => {
        const from = b.pos.length
        lantern(b, far, 2.1)
        b.rework(from, (v) => v.set(v.x, v.y + 0.3, v.z - 0.05))
      },
      foot,
    )
    const p = bender(site, i, a, foot)(0, 2.9, 0.4)
    site.lamps.add(...p, '#ffa552', 8, 0.8)
  }
}
