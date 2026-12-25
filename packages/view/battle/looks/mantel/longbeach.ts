import type { Block, Room } from '../../../../battle'
import { PLANTS } from '../../../gp/foliage'
import { type Bag, hash, KIND, noise2 } from '../../../gp/mesh'
import { surfer } from './folk'
import {} from '../../../gp/shapes'
import type { Site } from '../../site'
import { at } from '../../stock'
import {
  as,
  ball,
  bow,
  garland,
  GOLD,
  lathe,
  lit,
  mix,
  pane,
  ring,
  sagged,
  skin,
  SNOW,
  snowPad,
  string,
  tone,
  type V3,
} from './kit'
import { along } from './globe'
import { bender, clearOf, onRim, spotFor } from './rim'
import type { Paint } from './decking'
import { close, coarse, deck, facing, star, tiltOf, topOf } from './stuff'

const PI = Math.PI
const PINK = '#ff7fb6'
const AQUA = '#36c9c6'
const CANDY = ['#ff5fa8', '#ffd24a', '#36d6d0', '#ffffff']
const DRIFTWOOD = '#c9a77c'

/** A striped awning: slopes down towards +z from (y, z) by `drop`. */
function awning(
  b: Bag,
  far: boolean,
  w: number,
  y: number,
  z: number,
  out: number,
  drop: number,
  hues: readonly [string, string],
) {
  const n = far ? 6 : Math.max(6, Math.round(w / 0.36))
  as(b, KIND.fabric, () => {
    skin(
      b,
      n,
      far ? 1 : 4,
      (u, v) => [
        (u - 0.5) * w,
        y - drop * (1 - v) - 0.12 * Math.sin(v * PI),
        z + out * (1 - v),
      ],
      (u) => hues[Math.floor(u * n) % 2],
      { cells: true },
    )
    // Scallops along its edge.
    if (!far)
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * w
        const r = w / n / 2
        lathe(
          b,
          hues[i % 2],
          x,
          y - drop - 0.12,
          z + out,
          [
            [0, -0.1],
            [r, 0],
            [r, 0.14],
          ],
          8,
        )
      }
  })
  snowPad(
    b,
    0,
    y - drop * 0.42,
    z + out * 0.42,
    w * 0.46,
    out * 0.4,
    0.16,
    w + z,
    5,
  )
}

/** A stand by the beach: a counter with a lamp, an awning, and a sign. */
function hut(
  b: Bag,
  far: boolean,
  w: number,
  d: number,
  h: number,
  style: number,
) {
  const hue = style ? AQUA : PINK
  const n = far ? 1 : Math.round(w / 0.42)
  as(b, KIND.gloss, () => {
    b.box(tone(hue, 0.1), 0, h / 2 - 0.1, 0, w, h + 0.2, d)
    if (!far)
      for (let i = 0; i < n; i++)
        if (i % 2)
          for (const s of [-1, 1])
            b.box(
              '#fffaf0',
              ((i + 0.5) / n - 0.5) * w,
              0.55,
              s * (d / 2 + 0.005),
              w / n,
              1.1,
              0.03,
            )
    b.box('#fffaf0', 0, 1.12, d / 2 + 0.16, w + 0.1, 0.09, 0.5)
    b.box('#fffaf0', 0, h - 0.1, 0, w + 0.24, 0.24, d + 0.24)
  })
  // Inside it is warm: shelves with jars and mugs.
  as(b, KIND.room, () =>
    lit(b, 0.28, () => {
      b.box('#ffc777', 0, 1.72, d / 2 + 0.015, w * 0.86, 1.06, 0.02)
    }),
  )
  if (!far)
    close(b, () =>
      as(b, KIND.gloss, () => {
        b.box('#a86a34', 0, 1.62, d / 2 + 0.05, w * 0.84, 0.05, 0.12)
        for (let i = 0; i < 13; i++) {
          const x = (i / 12 - 0.5) * w * 0.8
          lathe(
            b,
            CANDY[i % 4],
            x,
            1.65,
            d / 2 + 0.07,
            [
              [0.07, 0],
              [0.08, 0.12],
              [0.05, 0.17],
              [0, 0.18],
            ],
            9,
          )
          if (i % 2)
            lathe(
              b,
              i % 4 === 1 ? '#fffaf0' : '#c8302c',
              x,
              1.17,
              d / 2 + 0.2,
              [
                [0.075, 0],
                [0.085, 0.15],
                [0.06, 0.15],
                [0, 0.12],
              ],
              10,
            )
        }
      }),
    )
  awning(b, far, w * 0.98, h - 0.12, d / 2, 0.86, 0.42, [
    style ? '#ffffff' : '#ffffff',
    style ? '#ff8a4a' : '#26b5c4',
  ])
  snowPad(b, 0, h, 0, w * 0.53, d * 0.54, 0.3, w, 6)
  // At the back: the sea in paint, with the sun going down behind it.
  as(b, KIND.gloss, () => {
    const [cw, ch] = [w * 0.86, h * 0.62]
    skin(
      b,
      far ? 12 : 60,
      far ? 8 : 30,
      (u, v) => [(0.5 - u) * cw, h * 0.56 + (v - 0.5) * ch, -d / 2 - 0.035],
      (u, v) => {
        const [x, y] = [(u - 0.5) * cw, (v - 0.36) * ch]
        const wave = 0.05 * Math.sin(x * 5) + 0.02 * Math.sin(x * 13)
        if (y < wave) {
          const band = Math.floor((wave - y) / 0.14)
          const foam = (wave - y) % 0.14 < 0.03
          return foam ? '#f4fbff' : ['#29b6c6', '#1b93b4', '#14719c'][band % 3]
        }
        const o = Math.hypot(x - (style ? 0.7 : -0.6), y - 0.12)
        if (o < 0.42) return '#fff1b0'
        const ray = Math.sin(
          Math.atan2(y - 0.12, x - (style ? 0.7 : -0.6)) * 14,
        )
        return ray > 0 ? '#ff9a5c' : '#ffc06a'
      },
      { cells: true },
    )
    for (const s of [-1, 1]) {
      b.box(
        '#fffaf0',
        s * (cw / 2),
        h * 0.56,
        -d / 2 - 0.04,
        0.1,
        ch + 0.1,
        0.07,
      )
      b.box('#fffaf0', 0, h * 0.56 + (s * ch) / 2, -d / 2 - 0.04, cw, 0.1, 0.07)
    }
    if (!far)
      // Two boards lean there, and a ring for whoever falls off the pier.
      for (const [x, hue] of [
        [w * 0.33, '#ff5fa8'],
        [w * 0.22, '#ffd24a'],
      ] as const)
        b.lump(hue, x, 1.02, -d / 2 - 0.2, 0.24, 1.02, 0.05, 0, 3)
    ring(b, '#fffaf0', -w * 0.3, h * 0.42, -d / 2 - 0.1, 0.3, 0.09, true, 24)
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * PI * 2 + 0.6
      b.box(
        '#e23a3f',
        -w * 0.3 + Math.cos(a) * 0.3,
        h * 0.42 + Math.sin(a) * 0.3,
        -d / 2 - 0.1,
        0.2,
        0.12,
        0.2,
        { z: a },
      )
    }
  })
  string(
    b,
    sagged(
      [-w / 2, h + 0.02, d / 2 + 0.18],
      [w / 2, h + 0.02, d / 2 + 0.18],
      0.16,
      8,
    ),
    0.3,
    0.07,
    CANDY,
  )
}

const PIER: Paint = {
  star: ['#ff7a59', '#d8263c', '#fff6e6'],
  line: '#fff6e6',
  sky: '#1f8f98',
  gold: '#fff2c4',
}

/** Everything of Long Beach that karts can touch. */
export const LONGBEACH: Record<
  string,
  (b: Bag, far: boolean, blk: Block, room: Room) => void
> = {
  planks: (b, far, blk) =>
    deck(b, far, blk, {
      board: DRIFTWOOD,
      beam: '#8e6d48',
      step: 0.4,
      skirt: '#b5926a',
      bulbs: CANDY,
      paint: PIER,
    }),
  pier: (b, far, blk) => {
    deck(b, far, blk, {
      board: DRIFTWOOD,
      beam: '#8e6d48',
      step: 0.4,
      bulbs: CANDY,
      paint: PIER,
    })
    at(b, blk, 0)
    if (far) return
    // Garlands of light hang from beam to beam, below where one drives.
    for (const s of [-1, 1]) {
      const n = Math.round(blk.hz / 1.6)
      for (let i = 0; i < n; i++) {
        const [z0, z1] = [
          mix(-blk.hz, blk.hz, i / n),
          mix(-blk.hz, blk.hz, (i + 1) / n),
        ]
        const line = sagged(
          [s * (blk.hx + 0.06), blk.y1 - 0.42, z0],
          [s * (blk.hx + 0.06), blk.y1 - 0.42, z1],
          0.36,
          6,
        )
        close(b, () => garland(b, line, 0.12, i + s, { step: 0.09 }))
        string(
          b,
          line.map(([x, y, z]): V3 => [x + s * 0.06, y - 0.05, z]),
          0.34,
          0.07,
          CANDY,
        )
      }
    }
  },
  pile: (b, far, blk) => {
    at(b, blk, 0)
    const { r, y1 } = blk
    as(b, KIND.wood, () => {
      b.tube('#7d6547', 0, -2.4, 0, r, 0, y1, 0, r * 0.92, far ? 7 : 14)
      if (!far)
        for (const y of [0.5, y1 - 0.5])
          b.tube(
            '#5d4a35',
            0,
            y - 0.09,
            0,
            r * 1.06,
            0,
            y + 0.09,
            0,
            r * 1.06,
            14,
          )
    })
    if (far) return
    // Rope, starfish and what the tide left.
    as(b, KIND.gloss, () => {
      coarse(b, 0.5, () => {
        for (let i = 0; i < 3; i++)
          ring(b, '#e9d9b0', 0, 1.25 + i * 0.085, 0, r * 1.05, 0.05, false, 12)
      })
      const a = blk.x * 3 + blk.z
      for (let q = 0; q < 5; q++) {
        const e = (q / 5) * PI * 2
        const [u, h] = [Math.cos(e) * 0.2, 0.95 + Math.sin(e) * 0.2]
        const [c, s] = [Math.cos(a), Math.sin(a)]
        b.tube(
          '#ff7a4a',
          s * r,
          0.95,
          c * r,
          0.07,
          s * r + c * u,
          h,
          c * r - s * u,
          0.02,
          6,
        )
      }
    })
    snowPad(b, 0, -0.05, 0, r + 0.45, r + 0.45, 0.24, blk.x, 2)
  },
  track: (b, far, blk) => {
    // White lattice below, boards on top, and red rails let into them.
    deck(b, far, blk, {
      board: '#f3e3c4',
      beam: '#fffaf2',
      step: 0.55,
      kind: KIND.gloss,
      bulbs: ['#ff5fa8', '#ffd24a'],
      snow: blk.y2 === undefined,
    })
    at(b, blk, 0)
    const { hx, hz } = blk
    const long = Math.hypot(2 * hz, (blk.y2 ?? blk.y1) - blk.y1)
    const lean = { x: tiltOf(blk) }
    as(b, KIND.gloss, () => {
      for (const s of [-1, 1]) {
        b.box(
          '#d8263c',
          s * hx * 0.52,
          topOf(blk, 0) + 0.006,
          0,
          0.2,
          0.03,
          long,
          lean,
        )
        b.box(
          '#ff8a94',
          s * hx * 0.52,
          topOf(blk, 0) + 0.02,
          0,
          0.07,
          0.02,
          long,
          lean,
        )
      }
      if (blk.y0 > 0.2) return
      const n = far ? 3 : Math.round(hz / 0.72)
      for (const s of [-1, 1])
        for (let i = 0; i < n; i++) {
          const z0 = mix(hz, -hz, i / n)
          const z1 = mix(hz, -hz, (i + 1) / n)
          const [h0, h1] = [topOf(blk, z0) - 0.3, topOf(blk, z1) - 0.3]
          const x = s * (hx - 0.1)
          if (h1 > 0.1)
            b.tube('#fffaf2', x, -0.2, z1, 0.075, x, h1, z1, 0.075, 6)
          if (far || h1 < 0.5) continue
          b.tube('#fffaf2', x, 0, z0, 0.045, x, h1, z1, 0.045, 5)
          b.tube('#fffaf2', x, Math.max(0, h0), z0, 0.045, x, 0, z1, 0.045, 5)
        }
      // What fills it: painted boards, set back behind the lattice.
      const e = topOf(blk, -hz) - 0.3
      for (const s of [-1, 1])
        skin(
          b,
          far ? 2 : 14,
          1,
          (u, v) => {
            const z = mix(hz, -hz, u)
            return [
              s * (hx - 0.3),
              -0.2 + v * Math.max(0.05, topOf(blk, z) - 0.1),
              s > 0 ? z : -z,
            ]
          },
          '#2aa7a8',
          { flip: s < 0 },
        )
      if (e > 0.3)
        b.box('#2aa7a8', 0, e / 2, 0.2 - hz, 2 * hx - 0.4, e + 0.4, 0.1)
    })
  },
  booth: (b, far, blk) => {
    // Tickets: eight sides, stripes, and a tent roof with a star.
    at(b, blk, 0)
    const r = Math.min(blk.hx, blk.hz)
    const h = blk.y1
    as(b, KIND.gloss, () => {
      const n = 16
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * PI * 2
        b.box(
          i % 2 ? PINK : '#fffaf0',
          Math.sin(a) * r * 0.97,
          h * 0.3 - 0.1,
          Math.cos(a) * r * 0.97,
          ((2 * PI * r) / n) * 1.03,
          h * 0.6,
          0.1,
          { y: a },
        )
      }
      ring(b, GOLD, 0, 0.12, 0, r * 1.02, 0.08)
      ring(b, GOLD, 0, h * 0.6, 0, r * 1.03, 0.08)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2
        b.tube(
          GOLD,
          Math.sin(a) * r * 0.94,
          h * 0.6,
          Math.cos(a) * r * 0.94,
          0.06,
          Math.sin(a) * r * 0.94,
          h,
          Math.cos(a) * r * 0.94,
          0.06,
          7,
        )
      }
    })
    as(b, KIND.room, () =>
      lit(b, 0.35, () =>
        lathe(
          b,
          '#ffca7a',
          0,
          0,
          0,
          [
            [r * 0.8, h * 0.6],
            [r * 0.8, h],
          ],
          far ? 8 : 24,
        ),
      ),
    )
    as(b, KIND.fabric, () =>
      skin(
        b,
        far ? 16 : 64,
        far ? 3 : 10,
        (u, v) => {
          const a = -u * PI * 2
          const q = (1 - v) ** 1.35 * (r * 1.22) * (1 + 0.02 * Math.cos(a * 8))
          return [Math.cos(a) * q, h - 0.14 + v * 1.9, Math.sin(a) * q]
        },
        (u) => (Math.floor(u * 16) % 2 ? '#ff4f93' : '#fffaf0'),
        { cells: true },
      ),
    )
    as(b, KIND.snow, () =>
      skin(
        b,
        far ? 12 : 40,
        far ? 2 : 6,
        (u, v) => {
          const a = -u * PI * 2
          const t = mix(
            0.5 + 0.24 * noise2(Math.cos(a) * 2 + 4, Math.sin(a) * 2),
            1,
            v,
          )
          const q = (1 - t) ** 1.35 * (r * 1.22) + 0.07 * Math.sin(v * 3) + 0.03
          return [Math.cos(a) * q, h - 0.1 + t * 1.9 + 0.06, Math.sin(a) * q]
        },
        SNOW,
      ),
    )
    star(b, h + 1.76, 0.42)
    lit(b, 1, () => {
      const n = far ? 12 : 30
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2
        ball(
          b,
          CANDY[i % 4],
          Math.sin(a) * r * 1.23,
          h - 0.22,
          Math.cos(a) * r * 1.23,
          0.085,
          0.1,
          7,
          5,
        )
      }
    })
  },
  hut: (b, far, blk, room) => {
    const f = facing(blk, room)
    b.place(blk.x, 0, blk.z, f.yaw)
    hut(b, far, f.w, f.d, blk.y1, blk.style ?? 0)
  },
  palm: (b, far, blk) => {
    at(b, blk, 0)
    const seed = blk.x * 1.3 + blk.z
    const k = (blk.y1 + 1.2) / 11
    b.stamp(PLANTS.palm, { size: k, turn: hash(seed) * 6 })
    // Wound with lights from the sand to the crown.
    const n = far ? 26 : 72
    const line = Array.from({ length: n + 1 }, (_, i): V3 => {
      const u = i / n
      const a = u * PI * 2 * 11
      const r = mix(0.42, 0.26, u) * k * 1.12 + 0.06
      return [Math.cos(a) * r, 0.2 + u * 9.2 * k, Math.sin(a) * r]
    })
    coarse(b, 0.5, () =>
      string(
        b,
        line,
        far ? 0.6 : 0.3,
        0.09,
        hash(seed) > 0.5 ? ['#ff5fa8', '#ffd24a'] : ['#36d6d0', '#ffffff'],
      ),
    )
    snowPad(b, 0, -0.05, 0, 1, 1, 0.24, seed, 2)
    if (!far) close(b, () => bow(b, '#e8325a', 0, 1.6, 0.44 * k + 0.2, 0.34))
  },
}

/** The wheel by the pier: hub, spokes, rims of light. Its axle runs along z. */
export const WHEEL = { r: 7.4, y: 9.4 }
export function wheelFrame(b: Bag, far: boolean) {
  const { y } = WHEEL
  as(b, KIND.gloss, () => {
    for (const z of [-1.02, 0.5])
      for (const s of [-1, 1]) {
        b.tube('#fffaf2', s * 4.4, 0, z * 1.1, 0.2, 0, y, z, 0.15, far ? 6 : 12)
        if (!far)
          b.tube(
            '#fffaf2',
            s * 3.2,
            2.6,
            z * 1.1,
            0.09,
            -s * 3.2,
            2.6,
            z * 1.1,
            0.09,
            8,
          )
      }
    b.tube(GOLD, 0, y, -1.2, 0.34, 0, y, 0.72, 0.34, 16)
    b.box('#ff5fa8', 0, 0.35, -0.2, 10, 0.7, 1.9)
    b.box('#fffaf2', 0, 0.74, -0.2, 10.2, 0.1, 2)
  })
  snowPad(b, 0, 0.78, -0.2, 5, 0.95, 0.16, 3, 7)
  string(
    b,
    [
      [-5, 0.72, 0.85],
      [5, 0.72, 0.85],
    ],
    0.36,
    0.09,
    CANDY,
  )
  star(b, y - 0.62, 0.62, '#ffd45a', 0, 0.8)
}
/** What turns: drawn about its axle. */
export function wheelSpokes(b: Bag, far: boolean) {
  const { r } = WHEEL
  const n = 12
  as(b, KIND.gloss, () => {
    for (const z of [-0.62, 0.22]) {
      ring(b, '#fffaf2', 0, 0, z, r, 0.1, true, far ? 24 : 72)
      ring(b, PINK, 0, 0, z, r * 0.62, 0.07, true, far ? 20 : 56)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2
        const [c, s] = [Math.cos(a), Math.sin(a)]
        b.tube(
          i % 2 ? '#fffaf2' : AQUA,
          0,
          0,
          z,
          0.07,
          c * r,
          s * r,
          z,
          0.05,
          6,
        )
      }
    }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2
      b.tube(
        '#fffaf2',
        Math.cos(a) * r,
        Math.sin(a) * r,
        -0.7,
        0.07,
        Math.cos(a) * r,
        Math.sin(a) * r,
        0.3,
        0.07,
        6,
      )
    }
  })
  lit(b, 1, () => {
    const m = far ? 24 : 84
    for (let i = 0; i < m; i++) {
      const a = (i / m) * PI * 2
      ball(
        b,
        CANDY[i % 4],
        Math.cos(a) * r,
        Math.sin(a) * r,
        0.36,
        0.13,
        0.13,
        7,
        5,
      )
    }
    for (let i = 0; i < n; i++)
      for (let k = 1; k < (far ? 3 : 8); k++) {
        const a = (i / n) * PI * 2
        const q = (k / (far ? 3 : 8)) * r
        ball(
          b,
          i % 2 ? '#ffd24a' : '#36d6d0',
          Math.cos(a) * q,
          Math.sin(a) * q,
          0.32,
          0.09,
          0.09,
          6,
          4,
        )
      }
  })
}
export function gondola(b: Bag, far: boolean, hue: string) {
  as(b, KIND.gloss, () => {
    lathe(
      b,
      hue,
      0,
      -1.34,
      0,
      [
        [0, 0],
        [0.36, 0.04],
        [0.56, 0.24],
        [0.6, 0.52],
        [0.54, 0.54],
      ],
      far ? 8 : 18,
    )
    ring(b, GOLD, 0, -0.81, 0, 0.59, 0.045, false, 18)
    lathe(
      b,
      hue,
      0,
      -0.16,
      0,
      [
        [0.7, 0],
        [0.44, 0.17],
        [0.1, 0.27],
        [0, 0.34],
      ],
      far ? 8 : 18,
    )
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.7
      b.tube(
        GOLD,
        Math.cos(a) * 0.54,
        -0.82,
        Math.sin(a) * 0.54,
        0.028,
        Math.cos(a) * 0.54,
        -0.14,
        Math.sin(a) * 0.54,
        0.028,
        5,
      )
    }
    // Two who hold on to each other.
    if (!far)
      for (const s of [-1, 1]) {
        ball(
          b,
          s > 0 ? '#2c4f8f' : '#b7242f',
          s * 0.2,
          -0.76,
          0,
          0.17,
          0.22,
          10,
          7,
        )
        ball(b, '#f3c3a2', s * 0.2, -0.47, 0, 0.12, 0.13, 10, 7)
        ball(
          b,
          s > 0 ? '#ffd24a' : '#1f6a4a',
          s * 0.2,
          -0.4,
          -0.02,
          0.125,
          0.1,
          10,
          6,
        )
      }
  })
  snowPad(b, 0, 0.02, 0, 0.4, 0.4, 0.14, 2, 2)
}

/** The bow of the Queen Mary, with three funnels, at anchor behind the pier. */
export function drawShip(site: Site, i: number, a: number) {
  onRim(site, i, a, (b, far) => {
    const W = 17
    const x0 = -W / 2
    // How far the hull has got at u, 0 aft to 1 at the stem, and its sheer.
    const top = (u: number) => 3.9 + 1.5 * u ** 3
    const seaY = 0.5
    as(b, KIND.gloss, () => {
      skin(
        b,
        far ? 14 : 72,
        far ? 4 : 18,
        (u, v) => {
          const y = seaY - 0.6 + v * (top(u) - seaY + 0.6)
          // The stem leans forward and the bow is sharp.
          const x = x0 + u * (W - 2.2 + 2.1 * v)
          const beam =
            1.7 *
            (1 - Math.max(0, (u - 0.62) / 0.38) ** 1.8) *
            (0.72 + 0.28 * v)
          return [x, y, -1.9 + beam]
        },
        (_u, v) =>
          v < 0.19
            ? '#a3242b'
            : v < 0.23
              ? '#fffaf2'
              : v > 0.93
                ? '#fffaf2'
                : '#1b1d27',
        { cells: true },
      )
      // Decks above, each a little shorter.
      const decks: [number, number, number][] = [
        [0.02, 0.74, 3.98],
        [0.04, 0.64, 4.98],
        [0.1, 0.55, 5.86],
      ]
      for (const [k, [p, q, y]] of decks.entries()) {
        const [l, r] = [x0 + p * W, x0 + q * W]
        b.bevel = 0.06
        b.box(
          '#fffaf2',
          (l + r) / 2,
          y + 0.42,
          -1.3,
          r - l,
          0.86,
          1.5 - k * 0.3,
        )
        b.bevel = undefined
        b.box(
          '#c98f5a',
          (l + r) / 2,
          y + 0.88,
          -1.24,
          r - l + 0.3,
          0.07,
          1.74 - k * 0.3,
        )
        if (far) continue
        const n = Math.round((r - l) / 0.52)
        b.kind = KIND.glass
        for (let i = 0; i < n; i++) {
          b.phase = hash(i + k * 31)
          b.box(
            '#ffc65c',
            mix(l, r, (i + 0.5) / n),
            y + 0.46,
            -0.545 - k * 0.15,
            0.24,
            0.3,
            0.02,
          )
        }
        b.phase = 0
        b.kind = KIND.gloss
      }
      // Portholes with somebody awake behind them.
      if (!far)
        for (let row = 0; row < 2; row++)
          for (let i = 0; i < 24; i++) {
            const u = 0.03 + (i / 24) * 0.8
            const v = 0.52 + row * 0.2
            const y = seaY - 0.6 + v * (top(u) - seaY + 0.6)
            const beam =
              1.7 *
              (1 - Math.max(0, (u - 0.62) / 0.38) ** 1.8) *
              (0.72 + 0.28 * v)
            const x = x0 + u * (W - 2.2 + 2.1 * v)
            if (hash(i * 3 + row) > 0.25)
              lit(b, 0.85, () =>
                ball(b, '#ffc65c', x, y, -1.9 + beam, 0.085, 0.085, 8, 5),
              )
          }
      // Three funnels in her red, with black tops, raked aft.
      for (const [k, u] of [0.14, 0.3, 0.45].entries()) {
        const x = x0 + u * W
        const y = 6.6
        const h = 2.5 - k * 0.12
        b.tube(
          '#d8482c',
          x,
          y,
          -1.35,
          0.62,
          x - 0.3,
          y + h * 0.74,
          -1.35,
          0.6,
          far ? 8 : 22,
        )
        b.tube(
          '#17181f',
          x - 0.3,
          y + h * 0.74,
          -1.35,
          0.61,
          x - 0.4,
          y + h,
          -1.35,
          0.6,
          far ? 8 : 22,
        )
        if (!far)
          for (const t of [0.2, 0.42])
            ring(
              b,
              '#17181f',
              x - 0.3 * t,
              y + h * t,
              -1.35,
              0.63,
              0.035,
              false,
              20,
            )
      }
      // A mast, and lamps from stem to stern.
      b.tube(
        '#c98f5a',
        x0 + 0.7 * W,
        4.8,
        -1.4,
        0.09,
        x0 + 0.68 * W,
        10.4,
        -1.4,
        0.05,
        7,
      )
      if (!far)
        for (let i = 0; i < 9; i++)
          b.box(
            '#fffaf2',
            x0 + (0.66 + i * 0.036) * W,
            4.1 + 0.1 * i,
            -0.7 - i * 0.1,
            0.03,
            0.5,
            0.03,
          )
    })
    const mast: V3 = [x0 + 0.68 * W, 10.3, -1.3]
    string(
      b,
      sagged([x0 + W - 0.4, 5.5, -1.7], mast, 0.6, 10),
      0.4,
      0.09,
      CANDY,
    )
    string(b, sagged(mast, [x0 + 0.42 * W, 9, -1.3], 0.4, 6), 0.4, 0.09, CANDY)
    string(
      b,
      sagged([x0 + 0.42 * W, 9, -1.3], [x0 + 0.1 * W, 9.1, -1.3], 0.4, 6),
      0.4,
      0.09,
      CANDY,
    )
    for (const u of [0.13, 0.29, 0.44])
      snowPad(b, x0 + u * W - 0.38, 9.02, -1.35, 0.5, 0.5, 0.18, u, 2)
    snowPad(b, x0 + 0.4 * W, 6.84, -1.3, 3.9, 0.5, 0.14, 2, 7)
    // She lies in ice and a little open water.
    as(b, KIND.gloss, () =>
      skin(
        b,
        far ? 8 : 40,
        3,
        (u, v) => [
          (u - 0.5) * (W + 5),
          0.55 + 0.1 * noise2(u * 30, v * 4),
          0.35 - v * 2.4,
        ],
        (u, v) => (noise2(u * 34, v * 5) > 0.55 ? '#e8f6ff' : '#2a8fa8'),
      ),
    )
  })
}

export function* dressLongBeach(site: Site, i: number) {
  drawShip(site, i, spotFor(site, i, SHIP, 20))
  yield 'ship'
  onRim(site, i, spotFor(site, i, 1.24, 4.5), surfer)
  yield 'folk'
  // Two stands by the beach, each with a sign over its counter.
  const [w, h] = [5, 3.1]
  const SAYS = ["JOJO'S FISH TACOS", "JULIA'S HOT COCOA"]
  for (const [k, want] of [-0.27, 0.38].entries()) {
    const a = spotFor(site, i, want, w + 1)
    onRim(site, i, a, (b, far) => {
      const from = b.pos.length
      hut(b, far, w, 3, h, 1 - k)
      b.rework(from, (v) => v.set(v.x, v.y + 0.25, v.z * 0.4 - 0.8))
    })
    const [x, y, z] = bender(site, i, a)(0, h + 0.42, 0.05)
    site.signs.add(
      SAYS[k],
      {
        back: k ? '#a8285c' : '#0f6f78',
        edge: '#ffd24a',
        ink: '#fff3c8',
        slim: true,
      },
      x,
      y,
      z,
      a,
      w * 0.92,
      0.7,
      false,
    )
  }
  yield 'stands'
  const r = site.def.rooms[i].r
  const palms = [-1.36, -1.22, -0.17, 0.27, 0.5, 1.1, 1.38]
  onRim(site, i, 0, (b, far) => {
    for (const [k, a] of palms.entries())
      if (clearOf(site, i, a) > 0.02)
        LONGBEACH.palm(
          b,
          far,
          { x: a * r, z: -0.85, yaw: 0, y1: 5.6 + 1.6 * hash(k) } as Block,
          site.def.rooms[i],
        )
  })
  yield 'palms'
  for (const [k, a] of along(site, i, 'longbeach', 7).entries()) {
    onRim(site, i, a, (b, far) => {
      // A lamp like a stick of candy.
      as(b, KIND.gloss, () => {
        b.tube('#fffaf2', 0, 0, -0.1, 0.09, 0, 2.9, -0.1, 0.08, 10)
        if (!far)
          for (let q = 0; q < 9; q++)
            b.tube(
              '#ff5fa8',
              0,
              0.2 + q * 0.3,
              -0.1,
              0.098,
              0,
              0.34 + q * 0.3,
              -0.1,
              0.098,
              10,
              false,
            )
      })
      lit(b, 1, () =>
        ball(
          b,
          k % 2 ? '#ff8ac6' : '#5ff0e4',
          0,
          3.12,
          -0.1,
          0.24,
          0.24,
          12,
          8,
        ),
      )
    })
    site.lamps.add(
      ...bender(site, i, a)(0, 3.1, 0.4),
      k % 2 ? '#ff6ab4' : '#3fe0d8',
      8.5,
      0.9,
    )
  }
}
/** Bearings of the ship and of the wheel, if no portal is in the way. */
export const SHIP = -0.78
export const WHEEL_AT = 0.78
