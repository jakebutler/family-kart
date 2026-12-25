import type { Block, Room } from '../../../../battle'
import { type Bag, hash, ink, KIND, noise2 } from '../../../gp/mesh'
import { fiddler } from './folk'
import {} from '../../../gp/shapes'
import type { Site } from '../../site'
import { at } from '../../stock'
import {
  as,
  ball,
  blend,
  card,
  bow,
  BULBS,
  garland,
  GOLD,
  icicles,
  jit,
  lathe,
  lit,
  mix,
  pane,
  pipe,
  ring,
  sagged,
  skin,
  SNOW,
  snowPad,
  snowRoof,
  string,
  tone,
  type V3,
} from './kit'
import { along } from './globe'
import { bender, depthAt, onRim, spotFor } from './rim'
import { close, coarse, crag, deck, facing, tiltOf, topOf } from './stuff'

const PI = Math.PI
/** The bridge's own orange. */
const RED = '#d2452c'
const LANTERNS = ['#ff4a2e', '#ff5c36', '#ffb02e']

/** Walls, trim and a second trim of each painted lady. */
const LADIES: readonly [string, string, string][] = [
  ['#f6a9b8', '#fff7ea', '#8c3b5e'],
  ['#8fd0c4', '#fffaf0', '#2d6f70'],
  ['#ffd98a', '#fffaf0', '#b8652a'],
  ['#b7a6ea', '#fff7ea', '#533a8c'],
  ['#ff9f7a', '#fffaf0', '#96382c'],
  ['#9cc8f2', '#fffaf0', '#2c4f8c'],
  ['#c5dd8c', '#fffaf0', '#55702c'],
  ['#f2e2c4', '#ffffff', '#9a4a5c'],
]

/** A Victorian house, `w` wide and `h` to its eaves. Its front looks to +z. */
export function lady(
  b: Bag,
  far: boolean,
  w: number,
  d: number,
  h: number,
  seed: number,
) {
  const [wall, trim, dark] = LADIES[Math.floor(seed) % LADIES.length]
  const f = d / 2
  const rise = w * 0.62
  const floors = 2
  const foot = 0.55
  const tall = (h - foot) / floors
  as(b, KIND.wood, () => b.box(wall, 0, h / 2, -0.12, w - 0.06, h, d - 0.24))
  as(b, KIND.gloss, () => {
    b.box(tone(dark, -0.1), 0, foot / 2 - 0.1, 0, w, foot + 0.2, d)
    // The gable, with shingles like the scales of a fish.
    const rows = far ? 1 : 7
    for (let j = 0; j < rows; j++) {
      const [v0, v1] = [j / rows, (j + 1) / rows]
      const wide = w * 0.94 * (1 - (v0 + v1) / 2)
      const n = far ? 1 : Math.max(1, Math.round(wide / 0.2))
      for (let i = 0; i < n; i++)
        b.box(
          tone(j % 2 ? wall : trim, jit(i + j * 9) * 0.05 - 0.04),
          ((i + 0.5) / n - 0.5) * wide,
          h + ((v0 + v1) / 2) * rise,
          f - 0.18,
          (wide / n) * 0.94,
          (rise / rows) * 0.94,
          0.12,
        )
    }
    // A sunburst at its top.
    if (!far)
      close(b, () => {
        const y = h + rise * 0.42
        for (let i = 0; i <= 8; i++) {
          const a = (i / 8) * PI
          b.tube(
            i % 2 ? GOLD : dark,
            0,
            y,
            f - 0.08,
            0.03,
            Math.cos(a) * w * 0.17,
            y + Math.sin(a) * w * 0.17,
            f - 0.08,
            0.045,
            5,
          )
        }
        ball(b, GOLD, 0, y, f - 0.06, 0.09, 0.09, 10, 6)
      })
    // Cornices with brackets below each floor and under the eaves.
    for (const y of [foot + tall, h]) {
      b.box(trim, 0, y, f - 0.02, w + 0.1, 0.13, 0.3)
      b.box(dark, 0, y - 0.1, f - 0.04, w, 0.07, 0.2)
      if (!far)
        close(b, () => {
          const n = Math.round(w / 0.3)
          for (let i = 0; i < n; i++)
            b.box(
              trim,
              ((i + 0.5) / n - 0.5) * w,
              y - 0.17,
              f + 0.02,
              0.07,
              0.16,
              0.16,
            )
        })
    }
    for (const s of [-1, 1]) {
      b.box(
        trim,
        s * (w / 2 - 0.05),
        h / 2 + foot / 2,
        f - 0.05,
        0.13,
        h - foot,
        0.16,
      )
      // Bargeboards along the gable.
      const l = Math.hypot(rise, w / 2) + 0.16
      b.box(trim, s * w * 0.25, h + rise / 2 + 0.04, f, l, 0.15, 0.12, {
        z: -s * Math.atan2(rise, w / 2),
      })
      b.box(dark, s * w * 0.25, h + rise / 2 - 0.08, f - 0.01, l, 0.07, 0.1, {
        z: -s * Math.atan2(rise, w / 2),
      })
    }
    b.tube(GOLD, 0, h + rise - 0.06, f, 0.05, 0, h + rise + 0.42, f, 0.012, 7)
  })
  // Behind: windows, a painted dado, a pipe and a cat flap's worth of garden.
  const mark = b.pos.length
  const { fine } = b
  b.fine = fine * 0.4
  as(b, KIND.gloss, () => {
    b.box(trim, 0, h - 0.05, f + 0.02, w, 0.12, 0.12)
    const c = ink(wall)
    const z = f - 0.2
    b.tri(
      b.vert(-w / 2, h, z, c),
      b.vert(w / 2, h, z, c),
      b.vert(0, h + rise, z, c, 0.9),
    )
    b.box(trim, 0, foot + tall, f, w, 0.09, 0.08)
    for (const s of [-1, 1])
      b.box(trim, s * (w / 2 - 0.05), (h + foot) / 2, f, 0.12, h - foot, 0.1)
    b.tube(
      '#8f8a96',
      w * 0.36,
      foot,
      f + 0.06,
      0.04,
      w * 0.36,
      h,
      f + 0.06,
      0.04,
      7,
    )
    b.box(dark, -w * 0.24, foot + tall * 0.32, f, w * 0.2, tall * 0.62, 0.08)
  })
  for (const [x, j] of [
    [-0.24, 1],
    [0.1, 1],
    [0.1, 0],
  ])
    pane(
      b,
      far,
      x * w,
      foot + tall * (j + 0.55),
      f - 0.01,
      w * 0.17,
      tall * 0.42,
      seed + x * 9 + j,
      { frame: trim, bars: [1, 2] },
    )
  b.rework(mark, (v) => v.set(-v.x, v.y, -v.z + 0.02))
  if (!far)
    for (const s of [-1, 1]) {
      const from = b.pos.length
      for (const [z, j] of [
        [-0.2, 0],
        [0.2, 1],
        [-0.2, 1],
      ])
        pane(
          b,
          far,
          z * d,
          foot + tall * (j + 0.55),
          w / 2 - 0.05,
          d * 0.11,
          tall * 0.4,
          seed + z * 7 + j * 3 + s,
          { frame: trim, bars: [1, 2] },
        )
      b.rework(from, (v) => v.set(s * v.z, v.y, -s * v.x))
    }
  b.fine = fine
  // Bay windows on one side, the door up some steps on the other.
  const side = Math.floor(seed) % 2 ? 1 : -1
  const bx = side * w * 0.21
  const bw = w * 0.4
  const bz = f + 0.2
  as(b, KIND.gloss, () => {
    for (let j = 0; j < floors; j++) {
      const y = foot + tall * (j + 0.46)
      b.box(j ? wall : tone(wall, -0.05), bx, y, f + 0.06, bw, tall * 0.8, 0.28)
      b.box(trim, bx, y + tall * 0.41, f + 0.1, bw + 0.14, 0.09, 0.38)
      b.box(dark, bx, y - tall * 0.41, f + 0.1, bw + 0.1, 0.08, 0.34)
      if (!far)
        b.box(
          blend(wall, dark, 0.35),
          bx,
          y - tall * 0.27,
          bz + 0.005,
          bw * 0.84,
          tall * 0.18,
          0.02,
        )
    }
  })
  for (let j = 0; j < floors; j++) {
    const y = foot + tall * (j + 0.52)
    for (const s of [-1, 1])
      pane(
        b,
        far,
        bx + s * bw * 0.24,
        y,
        bz + 0.01,
        bw * 0.34,
        tall * 0.46,
        seed + j * 3 + s,
        { frame: trim, bars: [1, 2], snow: false, arch: j === 1 },
      )
  }
  pane(
    b,
    far,
    -bx,
    foot + tall * 1.5,
    f + 0.01,
    w * 0.2,
    tall * 0.5,
    seed + 9,
    { frame: trim, bars: [1, 2], arch: true },
  )
  pane(b, far, 0, h + rise * 0.24, f - 0.1, w * 0.18, rise * 0.28, seed + 4, {
    frame: trim,
    arch: true,
    sill: false,
  })
  as(b, KIND.gloss, () => {
    b.box(dark, -bx, foot + tall * 0.36, f + 0.01, w * 0.21, tall * 0.68, 0.08)
    b.box(trim, -bx, foot + tall * 0.75, f + 0.16, w * 0.3, 0.09, 0.4)
    for (const s of [-1, 1])
      b.tube(
        trim,
        -bx + s * w * 0.13,
        foot,
        f + 0.3,
        0.035,
        -bx + s * w * 0.13,
        foot + tall * 0.73,
        f + 0.3,
        0.035,
        7,
      )
    for (let i = 0; i < 3; i++)
      b.box(
        '#d9cfc0',
        -bx,
        foot * (0.82 - i * 0.3),
        f + 0.16 + i * 0.12,
        w * 0.28,
        foot * 0.36,
        0.3 + i * 0.02,
      )
    if (!far) {
      ball(
        b,
        GOLD,
        -bx + w * 0.06,
        foot + tall * 0.34,
        f + 0.07,
        0.03,
        0.03,
        6,
        4,
      )
      close(b, () => {
        garland(
          b,
          Array.from({ length: 11 }, (_, i): V3 => [
            -bx + Math.cos((i / 5) * PI) * 0.16,
            foot + tall * 0.5 + Math.sin((i / 5) * PI) * 0.16,
            f + 0.08,
          ]),
          0.08,
          seed,
          { step: 0.05 },
        )
        bow(b, '#d3202c', -bx, foot + tall * 0.38, f + 0.13, 0.09)
      })
    }
  })
  snowRoof(b, h, w, d - 0.24, rise, 0.14, 0.17, seed)
  if (far) return
  string(
    b,
    [
      [-w / 2 - 0.12, h + 0.06, f + 0.14],
      [0, h + rise + 0.12, f + 0.14],
      [w / 2 + 0.12, h + 0.06, f + 0.14],
    ],
    0.24,
    0.055,
    seed % 3 < 1 ? ['#ffd98a'] : undefined,
  )
  icicles(
    b,
    bx - bw / 2,
    bx + bw / 2,
    foot + tall * 0.95,
    f + 0.28,
    6,
    0.24,
    seed,
  )
}

/** A cable car in maroon, cream and gold, ahead along -z. `l` by `w`. */
export function cableCar(
  b: Bag,
  far: boolean,
  w: number,
  l: number,
  h: number,
) {
  const red = '#8c1f2c'
  const x = w / 2
  as(b, KIND.gloss, () => {
    b.box('#2a2024', 0, 0.26, 0, w * 0.8, 0.34, l * 0.94)
    b.box('#b98a4a', 0, 0.5, 0, w, 0.13, l)
    // A closed cabin behind, open benches ahead.
    b.box(red, 0, 0.92, l * 0.24, w * 0.86, 0.74, l * 0.46)
    b.box('#f4e3bd', 0, 1.34, l * 0.24, w * 0.87, 0.12, l * 0.465)
    b.box(red, 0, 0.78, -l * 0.2, w * 0.4, 0.5, l * 0.38)
    b.box('#c98f4e', 0, 0.98, -l * 0.2, w * 0.8, 0.07, l * 0.38)
    b.box('#c98f4e', 0, 1.24, -l * 0.2, 0.08, 0.5, l * 0.38)
    for (const s of [-1, 1]) {
      b.box(red, 0, 0.84, s * (l / 2 - 0.08), w * 0.84, 0.6, 0.12)
      b.box(GOLD, 0, 1.14, s * (l / 2 - 0.02), w * 0.86, 0.05, 0.05)
      const n = 7
      for (let i = 0; i < n; i++) {
        const z = mix(-l / 2 + 0.14, l / 2 - 0.14, i / (n - 1))
        b.tube(
          i % 2 ? '#f4e3bd' : GOLD,
          s * x * 0.86,
          0.54,
          z,
          0.035,
          s * x * 0.86,
          h - 0.42,
          z,
          0.035,
          6,
        )
      }
      b.box('#c98f4e', s * x * 0.96, 0.36, -l * 0.02, 0.2, 0.07, l * 0.9)
      for (const z of [-0.3, 0.3])
        b.tube(
          '#2a2024',
          s * x * 0.5,
          0.24,
          z * l,
          0.26,
          s * x * 0.62,
          0.24,
          z * l,
          0.26,
          far ? 8 : 18,
        )
    }
    // Roof with a clerestory, and a bell on top.
    b.bevel = 0.07
    b.box('#f4e3bd', 0, h - 0.34, 0, w * 1.02, 0.14, l * 1.02)
    b.box(red, 0, h - 0.18, 0, w * 0.55, 0.24, l * 0.8)
    b.box('#f4e3bd', 0, h - 0.04, 0, w * 0.64, 0.08, l * 0.86)
    b.bevel = undefined
    b.box(GOLD, 0, h - 0.42, 0, w * 1.03, 0.04, l * 1.03)
    lathe(
      b,
      GOLD,
      0,
      h,
      -l * 0.28,
      [
        [0.16, 0],
        [0.13, 0.1],
        [0.06, 0.18],
        [0, 0.2],
      ],
      14,
    )
    for (const s of [-1, 1])
      b.tube(
        GOLD,
        0,
        0.98,
        s * (l / 2),
        0.17,
        0,
        0.98,
        s * (l / 2 + 0.08),
        0.15,
        16,
      )
  })
  lit(b, 1, () => {
    for (const s of [-1, 1])
      ball(b, '#fff0b8', 0, 0.98, s * (l / 2 + 0.06), 0.13, 0.13, 10, 6)
  })
  as(b, KIND.glass, () => {
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        b.phase = 0.1 + i * 0.02
        b.box(
          '#ffce74',
          s * w * 0.435,
          1.74,
          l * (0.08 + i * 0.107),
          0.03,
          0.62,
          l * 0.085,
        )
      }
    b.phase = 0.14
    b.box('#ffce74', 0, 1.74, l * 0.465, w * 0.66, 0.62, 0.03)
    b.phase = 0
  })
  snowPad(b, 0, h - 0.02, 0, w * 0.36, l * 0.46, 0.18, 3, 5)
  if (far) return
  for (const s of [-1, 1]) {
    string(
      b,
      [
        [s * w * 0.53, h - 0.44, -l / 2],
        [s * w * 0.53, h - 0.44, l / 2],
      ],
      0.3,
      0.06,
    )
    close(b, () =>
      garland(
        b,
        sagged(
          [s * w * 0.46, 1.2, -l * 0.48],
          [s * w * 0.46, 1.2, l * 0.48],
          0.14,
          9,
        ),
        0.1,
        s * 5,
        { berries: true, step: 0.08 },
      ),
    )
  }
  bow(b, '#e2b13c', 0, 0.62, -l / 2 - 0.12, 0.2)
}

/** Round roofs of copper, one above the other, with a gilded spire. */
function pagoda(b: Bag, far: boolean, blk: Block) {
  at(b, blk, 0)
  const r = Math.min(blk.hx, blk.hz)
  const tiers = 5
  let y = blk.y0
  const n = far ? 20 : 72
  for (let k = 0; k < tiers; k++) {
    const u = k / tiers
    const wide = r * 1.2 * (1 - u * 0.52)
    const wall = wide * 0.5
    const h = 1.5 - u * 0.36
    as(b, KIND.gloss, () => {
      lathe(
        b,
        '#f6eddc',
        0,
        y,
        0,
        [
          [wall, 0],
          [wall, h * 0.55],
        ],
        far ? 14 : 36,
      )
      ring(b, '#c8302c', 0, y + 0.1, 0, wall + 0.02, 0.06, false, 40)
      // Eaves that curl up at the edge.
      skin(
        b,
        n,
        far ? 4 : 14,
        (p, v) => {
          const a = -p * PI * 2
          const q = mix(wide, wall * 0.72, v)
          const up = 0.34 * (1 - v) ** 3 + 0.05 * Math.cos(a * 24) * (1 - v)
          return [
            Math.cos(a) * q,
            y + h * 0.5 + v ** 1.4 * h * 0.62 + up * 0.5 - 0.16,
            Math.sin(a) * q,
          ]
        },
        (p, v) =>
          v < 0.06
            ? GOLD
            : blend(
                '#2f8a78',
                '#57b59c',
                Math.abs(Math.sin(p * PI * 24)) * 0.7 + v * 0.3,
              ),
      )
      skin(
        b,
        n,
        2,
        (p, v) => {
          const a = p * PI * 2
          const q = mix(wide, wall, v)
          const up = 0.34 * (1 - v) ** 3 + 0.05 * Math.cos(a * 24) * (1 - v)
          return [
            Math.cos(a) * q,
            y + h * 0.5 + up * 0.5 - 0.2 - v * 0.05,
            Math.sin(a) * q,
          ]
        },
        // Rafters, and a gilded edge.
        (p, v) =>
          v < 0.5
            ? Math.floor(p * n) % 2
              ? '#d8463a'
              : '#8f241f'
            : Math.floor(p * n) % 4
              ? '#2f8a78'
              : GOLD,
        { cells: true },
      )
    })
    // Paper windows, lit all the way round.
    as(b, KIND.room, () =>
      lit(b, 0.5, () => {
        const m = far ? 6 : 12
        for (let i = 0; i < m; i++) {
          const a = ((i + 0.5) / m) * PI * 2
          b.box(
            '#ffb95a',
            Math.sin(a) * wall,
            y + h * 0.3,
            Math.cos(a) * wall,
            ((wall * 2 * PI) / m) * 0.62,
            h * 0.32,
            0.05,
            { y: a },
          )
        }
      }),
    )
    // Snow lies on every roof, thicker towards the wall.
    as(b, KIND.snow, () =>
      skin(
        b,
        far ? 16 : 56,
        far ? 2 : 6,
        (p, v) => {
          const a = -p * PI * 2
          const t = mix(
            0.24 + 0.3 * noise2(Math.cos(a) * 3 + k * 7, Math.sin(a) * 3),
            1,
            v,
          )
          const q = mix(wide, wall * 0.72, t)
          return [
            Math.cos(a) * q,
            y +
              h * 0.5 +
              t ** 1.4 * h * 0.62 -
              0.14 +
              0.13 * Math.sin(Math.min(1, v * 3) * PI * 0.5) +
              0.17 * (1 - t) ** 3,
            Math.sin(a) * q,
          ]
        },
        SNOW,
      ),
    )
    if (k < 3) {
      const m = far ? 4 : 8
      for (let i = 0; i < m; i++) {
        const a = (i / m) * PI * 2 + k * 0.4
        lanternOf(
          b,
          far,
          Math.sin(a) * wide * 0.96,
          y + h * 0.42,
          Math.cos(a) * wide * 0.96,
          0.2 - k * 0.03,
          LANTERNS[i % 3],
        )
      }
    }
    y += h * 1.06
  }
  // From the hill one looks up into it: rafters with gilded ends, a painted
  // ceiling and one great lantern.
  as(b, KIND.gloss, () => {
    const [wide, wall] = [r * 1.2, r * 0.6]
    const y0 = blk.y0
    skin(
      b,
      far ? 16 : 48,
      far ? 3 : 8,
      (p, v) => {
        const a = p * PI * 2
        const q = Math.max(0.001, wall * (1 - v))
        return [Math.cos(a) * q, y0 + 0.02 + 0.22 * v, Math.sin(a) * q]
      },
      (p, v) => {
        if (v < 0.13 || (v > 0.4 && v < 0.5)) return GOLD
        const leaf = Math.abs(((p * 12) % 1) - 0.5) * 2
        if (v < 0.4) return leaf > 0.55 ? '#f6eddc' : '#1f6f78'
        return leaf > v ? '#e8b04a' : '#a3242b'
      },
      { cells: true },
    )
    const m = far ? 12 : 28
    for (let i = 0; i < m; i++) {
      const a = (i / m) * PI * 2
      const [c, n] = [Math.cos(a), Math.sin(a)]
      const mid = (wide + wall) / 2
      b.box('#8c2a22', c * mid, y0 + 0.6, n * mid, wide - wall, 0.16, 0.12, {
        y: -a,
      })
      if (!far)
        b.box(
          GOLD,
          c * wide * 0.985,
          y0 + 0.62,
          n * wide * 0.985,
          0.08,
          0.2,
          0.16,
          {
            y: -a,
          },
        )
    }
  })
  lanternOf(b, far, 0, blk.y0 + 0.1, 0, 0.62, '#ff5a2e')
  as(b, KIND.gloss, () => {
    b.tube(GOLD, 0, y - 0.5, 0, 0.16, 0, y + 3, 0, 0.03, 10)
    for (let i = 0; i < 8; i++)
      ring(b, GOLD, 0, y + 0.1 + i * 0.27, 0, 0.42 - i * 0.036, 0.05, false, 20)
    ball(b, GOLD, 0, y + 2.6, 0, 0.17, 0.2, 14, 9)
  })
}

/** A paper lantern that hangs from y, with a tassel. */
export function lanternOf(
  b: Bag,
  far: boolean,
  ...at: [x: number, y: number, z: number, r: number, hue?: string]
) {
  coarse(b, r9(at[3]), () => paperLantern(b, far, ...at))
}
/** Small ones need fewer sides. */
const r9 = (r: number) => (r > 0.24 ? 0.45 : 0.32)
function paperLantern(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
  hue = '#ff4a2e',
) {
  lit(b, 0.62, () =>
    lathe(
      b,
      hue,
      x,
      y - r * 2.1,
      z,
      [
        [r * 0.45, 0],
        [r * 0.86, r * 0.34],
        [r, r * 0.95],
        [r * 0.86, r * 1.56],
        [r * 0.45, r * 1.9],
      ],
      far ? 7 : 14,
    ),
  )
  if (far) return
  as(b, KIND.gloss, () => {
    ring(b, GOLD, x, y - r * 2.1, z, r * 0.45, r * 0.09, false, 12)
    ring(b, GOLD, x, y - r * 0.2, z, r * 0.45, r * 0.09, false, 12)
    b.tube(GOLD, x, y - r * 2.1, z, r * 0.07, x, y - r * 3, z, r * 0.16, 5)
  })
}

/** A wall of small tiles: waves with foam, and a light in the sky. */
function mosaic(x: number, y: number, q: number) {
  const seed = hash(Math.round(x * 9) * 13 + Math.round(y * 9) * 31 + q)
  const by = (seed - 0.5) * 0.24
  const swell = 0.52 + 0.14 * Math.sin(x * 1.9 + q) + 0.05 * Math.sin(x * 5)
  if (y < swell) {
    const band = (swell - y) * 7 + 0.5 * Math.sin(x * 3.1 + y * 6)
    return tone(
      band < 0.8
        ? '#f4fbff'
        : ['#1d9bb0', '#1f6fb5', '#2fc0b4', '#174f94'][Math.floor(band) % 4],
      by,
    )
  }
  for (const s of [-1, 1]) {
    const d = Math.hypot(x - s * 1.9, y - 0.86)
    if (d < 0.24) return tone(s > 0 ? '#ffc93a' : '#eef2ff', by)
    if (d < 0.34) return tone(s > 0 ? '#e8542c' : '#8f9ff0', by)
    if (d < 0.6 && Math.sin(Math.atan2(y - 0.86, x - s * 1.9) * 12) > 0)
      return tone(s > 0 ? '#ff9a3c' : '#5a63c8', by)
  }
  return tone(seed > 0.93 ? '#ffe9a0' : '#3a2f86', by)
}

/** Everything of San Francisco that karts can touch. */
export const SANFRANCISCO: Record<
  string,
  (b: Bag, far: boolean, blk: Block, room: Room) => void
> = {
  street: (b, far, blk) => {
    crag(b, far, blk, {
      side: (u, v) =>
        (Math.floor(v * 9) + Math.floor(u * 60)) % 2 ? '#a4513c' : '#b8634a',
      kind: KIND.brick,
      topKind: KIND.gloss,
      top: '#5c5f6b',
      rough: 0.01,
      soft: 0.06,
      over: 0.02,
    })
    rails(b, far, blk)
    // Its high end shows below the bridge: the sea, a moon and a sun in
    // mosaic, like the tiled steps on the hill.
    const end = topOf(blk, blk.hz) > topOf(blk, -blk.hz) ? 1 : -1
    const [w, h] = [2 * blk.hx - 0.3, Math.max(blk.y1, blk.y2 ?? 0) - 0.3]
    at(b, blk, 0)
    as(b, KIND.gloss, () =>
      skin(
        b,
        Math.round(w / (far ? 0.6 : 0.28)),
        Math.round(h / (far ? 0.6 : 0.28)),
        (u, v) => [
          (u - 0.5) * w * end,
          0.02 + v * h,
          end * (blk.hz + (v > 0.97 ? 0 : 0.06)),
        ],
        (u, v) => mosaic(((u - 0.5) * w) / 2.5, (v * h) / 2.5, 0),
        { cells: true },
      ),
    )
  },
  bridge: (b, far, blk) => {
    const { hx, hz, y1 } = blk
    at(b, blk, 0)
    as(b, KIND.gloss, () => {
      b.box('#5a5d69', 0, y1 - 0.12, 0, 2 * hx - 0.24, 0.24, 2 * hz)
      for (const s of [-1, 1]) {
        b.box(RED, s * (hx - 0.06), y1 - 0.24, 0, 0.18, 0.46, 2 * hz)
        b.box('#ffffff', s * hx * 0.03, y1 + 0.004, 0, 0.09, 0.015, 2 * hz)
      }
      if (!far)
        for (let i = 0; i < 9; i++)
          b.box(
            RED,
            0,
            y1 - 0.36,
            mix(-hz, hz, (i + 0.5) / 9),
            2 * hx - 0.3,
            0.22,
            0.14,
          )
    })
    // Lights along both edges. Nothing hangs lower than the road is thick:
    // the lens follows a kart that drives through below.
    for (const s of [-1, 1])
      string(
        b,
        [-1, 1].map((k): V3 => [s * (hx + 0.08), y1 - 0.42, k * (hz - 0.8)]),
        far ? 1.6 : 0.8,
        0.11,
        ['#ffd98a', '#ff7a4a'],
      )
    if (far) return
    for (const s of [-1, 1]) {
      const n = Math.round(hz * 0.9)
      for (let i = 0; i < n; i++)
        snowPad(
          b,
          s * (hx - 0.3),
          y1 - 0.02,
          mix(-hz, hz, (i + 0.5) / n),
          0.22 + 0.14 * hash(i),
          0.7,
          0.1,
          i * 3 + s,
          2.4,
        )
    }
  },
  bridgetower: (b, far, blk) => {
    // One leg of a tower: stepped, fluted, and lit from below.
    at(b, blk, 0)
    const { r, y1 } = blk
    as(b, KIND.gloss, () => {
      b.box('#c9c3b8', 0, -0.3, 0, r * 2.3, 1.4, r * 2.3)
      let y = 0.3
      for (let k = 0; k < 4; k++) {
        const h = (y1 - 0.3) / 4
        const w = r * (2.05 - k * 0.2)
        b.box(RED, 0, y + h / 2, 0, w * 0.8, h, w)
        b.box(tone(RED, 0.1), 0, y + h / 2, 0, w, h * 0.96, w * 0.66)
        b.box(tone(RED, -0.12), 0, y + h, 0, w * 1.06, 0.12, w * 1.06)
        if (!far)
          for (const s of [-1, 1])
            b.box(
              tone(RED, -0.2),
              s * w * 0.5,
              y + h / 2,
              0,
              0.04,
              h * 0.8,
              0.12,
            )
        y += h
      }
      b.box(RED, 0, y1 + 0.2, 0, r * 1.1, 0.4, r * 1.1)
    })
    lit(b, 1, () => ball(b, '#ff4030', 0, y1 + 0.6, 0, 0.16, 0.16, 10, 6))
    snowPad(b, 0, 0.38, 0, r * 1.25, r * 1.25, 0.16, blk.z, 4)
    snowPad(b, 0, y1 + 0.4, 0, r * 0.55, r * 0.55, 0.14, blk.z, 3)
  },
  steps: (b, far, blk) => {
    if (blk.y0 > 0.2) {
      deck(b, far, blk, {
        board: '#e3d6c2',
        beam: '#b23a2a',
        step: 0.62,
        kind: KIND.gloss,
        bulbs: LANTERNS,
        paint: {
          star: ['#d9a441', '#c0432e', '#f3e8d4'],
          line: '#c0432e',
          sky: '#8c2a22',
          gold: '#ffd46a',
        },
      })
      at(b, blk, 0)
      const n = far ? 3 : Math.round(blk.hz * 1.1)
      for (const s of [-1, 1])
        for (let i = 0; i < n; i++)
          lanternOf(
            b,
            far,
            s * (blk.hx + 0.05),
            blk.y1 - 0.42,
            mix(-blk.hz, blk.hz, (i + 0.5) / n),
            0.17,
            LANTERNS[i % 3],
          )
      return
    }
    crag(b, far, blk, {
      side: '#efe6d6',
      rough: 0.01,
      soft: 0.12,
      over: 0.16,
    })
    // Like the tiled steps on the hill: the sea, a moon and a sun in mosaic.
    at(b, blk, 0)
    as(b, KIND.gloss, () => {
      const high = blk.y1 - 0.32
      for (let q = 0; q < 4; q++) {
        const long = q % 2 ? blk.hz : blk.hx
        const out = (q % 2 ? blk.hx : blk.hz) + 0.015
        const turn = (q * PI) / 2
        const [c, n] = [Math.cos(turn), Math.sin(turn)]
        const w = 2 * long - 0.4
        skin(
          b,
          Math.round(w / (far ? 0.5 : 0.11)),
          Math.round(high / (far ? 0.4 : 0.11)),
          (u, v) => {
            const x = (u - 0.5) * w
            return [x * c + out * n, 0.06 + v * high, out * c - x * n]
          },
          (u, v) => mosaic((u - 0.5) * w, v * high, q),
          { cells: true },
        )
      }
    })
    if (far) return
    // Clipped trees in pots along its top would be in the way: a hedge will do.
    icicles(
      b,
      -blk.hx,
      blk.hx,
      blk.y1 - 0.2,
      blk.hz + 0.02,
      Math.round(blk.hx * 6),
      0.3,
      3,
    )
    icicles(
      b,
      -blk.hx,
      blk.hx,
      blk.y1 - 0.2,
      -blk.hz - 0.02,
      Math.round(blk.hx * 6),
      0.3,
      8,
    )
  },
  pillar: (b, far, blk) => {
    at(b, blk, 0)
    const { r, y1 } = blk
    const g = 4.4
    as(b, KIND.gloss, () => {
      lathe(
        b,
        '#c8302c',
        0,
        0,
        0,
        [
          [r * 1.4, g - 0.8],
          [r * 1.4, g + 0.24],
          [r * 0.95, g + 0.36],
          [r * 0.9, y1 - 0.5],
          [r * 1.3, y1 - 0.2],
          [r * 1.3, y1],
        ],
        far ? 9 : 28,
      )
      for (const y of [g + 0.34, y1 - 0.52])
        ring(b, GOLD, 0, y, 0, r, 0.07, false, 26)
      if (!far)
        for (let i = 0; i < 26; i++) {
          // A gilded dragon's tail winds up it.
          const a = i * 0.5 + blk.x
          const y = mix(g + 0.6, y1 - 0.8, i / 26)
          ball(
            b,
            GOLD,
            Math.cos(a) * r * 0.95,
            y,
            Math.sin(a) * r * 0.95,
            0.09,
            0.07,
            8,
            5,
          )
        }
    })
  },
  pagoda: (b, far, blk) => pagoda(b, far, blk),
  house: (b, far, blk, room) => {
    const f = facing(blk, room)
    const s = blk.style ?? 0
    for (const k of [-1, 1]) {
      b.place(blk.x, 0, blk.z, f.yaw)
      const from = b.pos.length
      lady(
        b,
        far,
        f.w / 2 - 0.06,
        f.d - 0.5,
        blk.y1 + (k > 0 ? 0.3 : -0.1),
        s * 2 + (k > 0 ? 1 : 0) + 0.01,
      )
      b.rework(from, (v) => v.set(v.x + (k * f.w) / 4, v.y, v.z - 0.2))
    }
  },
  cablecar: (b, far, blk) => {
    at(b, blk, 0)
    cableCar(b, far, 2 * blk.hx, 2 * blk.hz, blk.y1)
  },
}

/** Two rails and the slot for the cable between, laid flush in a street. */
function rails(b: Bag, far: boolean, blk: Block) {
  at(b, blk, 0)
  const long = Math.hypot(2 * blk.hz, (blk.y2 ?? blk.y1) - blk.y1)
  const y = topOf(blk, 0)
  as(b, KIND.gloss, () => {
    for (const [x, w, c] of [
      [-0.8, 0.12, '#c9ced6'],
      [0.8, 0.12, '#c9ced6'],
      [0, 0.09, '#2a2c34'],
    ] as const)
      b.box(c, x, y + 0.016, 0, w, 0.03, long, { x: tiltOf(blk) })
    if (far) return
    for (const s of [-1, 1])
      b.box('#e9e4d8', s * (blk.hx - 0.16), y + 0.02, 0, 0.28, 0.1, long, {
        x: tiltOf(blk),
      })
  })
}

/** Beams between the legs, the great cables, and ropes down to the deck. */
function cables(site: Site, i: number) {
  const { def } = site
  const room = def.rooms[i]
  const mine = def.blocks.filter(
    (q) => Math.hypot(q.x - room.x, q.z - room.z) < room.r,
  )
  const road = mine.find((q) => q.look === 'bridge')
  const legs = mine.filter((q) => q.look === 'bridgetower')
  if (!road || legs.length < 2) return
  site.both(i, (b, far) => {
    // In the frame of the road: x across, z along.
    b.place(road.x, 0, road.z, road.yaw)
    const [c, s] = [Math.cos(road.yaw), Math.sin(road.yaw)]
    const at = legs.map((q) => {
      const [x, z] = [q.x - road.x, q.z - road.z]
      return { u: x * c + z * s, w: z * c - x * s, y: q.y1, r: q.r }
    })
    const rows = [...new Set(at.map((q) => Math.round(q.w)))].sort(
      (p, q) => p - q,
    )
    const tall = Math.max(...at.map((q) => q.y))
    const x = Math.max(...at.map((q) => q.u))
    as(b, KIND.gloss, () => {
      for (const w of rows)
        for (const [y, h] of [
          [road.y1 + 4.9, 0.7],
          [tall - 0.4, 0.9],
        ] as const) {
          b.box(RED, 0, y, w, 2 * x, h, 0.44)
          if (!far) {
            b.box(tone(RED, 0.12), 0, y, w, 2 * x - 1.1, h * 0.5, 0.52)
            for (let k = 0; k < 7; k++)
              b.box(
                tone(RED, -0.2),
                ((k - 3) / 7) * 2 * x * 0.86,
                y,
                w,
                0.08,
                h * 0.5,
                0.56,
              )
          }
        }
    })
    // From the foot of one ramp over both towers to the foot of the other.
    const foot = Math.max(
      road.hz + 1,
      ...mine
        .filter((q) => q.look === 'street')
        .map((q) => Math.hypot(q.x - road.x, q.z - road.z) + q.hz - 0.6),
    )
    const deckAt = (z: number) =>
      road.y1 * Math.min(1, (foot - Math.abs(z)) / (foot - road.hz))
    const ends = [-foot, ...rows, foot]
    for (const s of [-1, 1])
      for (let k = 0; k + 1 < ends.length; k++) {
        const outer = k === 0 || k === ends.length - 2
        const y = (z: number) =>
          rows.some((w) => Math.abs(w - z) < 0.1) ? tall + 0.3 : 0.5
        const [z0, z1] = [ends[k], ends[k + 1]]
        const [y0, y1] = [y(z0), y(z1)]
        const line = sagged(
          [s * x, y0, z0],
          [s * x, y1, z1],
          outer ? 1.6 : tall - road.y1 - 1.6,
          far ? 8 : 22,
        )
        as(b, KIND.gloss, () => {
          pipe(b, RED, line, 0.11, far ? 5 : 8)
          if (!far)
            line.forEach(([px, py, pz], q) => {
              if (q && q < line.length - 1 && py > deckAt(pz) + 0.5)
                b.tube(
                  '#c4513a',
                  px,
                  py,
                  pz,
                  0.026,
                  px,
                  deckAt(pz) - 0.2,
                  pz,
                  0.026,
                  4,
                )
            })
        })
        string(
          b,
          line.map(([px, py, pz]): V3 => [px, py + 0.13, pz]),
          0.8,
          0.1,
          ['#ffd98a', '#ffb45a'],
        )
      }
  })
}

/** The city behind the glass, seen across the bay in the fog. */
function skyline(site: Site, i: number, a: number, seed: number, wide: number) {
  onRim(site, i, a, (b, far) => {
    const hill = (x: number) =>
      2.4 +
      2.2 * Math.cos(((x + seed) / wide) * 2.6) +
      0.8 * noise2(x * 0.3 + seed, 2)
    as(b, KIND.snow, () =>
      skin(
        b,
        far ? 16 : 60,
        far ? 2 : 6,
        (u, v) => {
          const x = (u - 0.5) * wide
          const e = Math.min(1, (1 - Math.abs(u * 2 - 1)) * 6)
          return [x, v * hill(x) * e, -0.3 - 1.7 * v]
        },
        (u, v) => (noise2(u * 30, v * 5) > 0.45 ? '#e9effa' : '#a9b6cf'),
      ),
    )
    const foot = Math.max(0, depthAt(site, i, 0) - 0.12)
    const n = Math.round(wide * 1.1)
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) / n - 0.5) * (wide - 2)
      const w = 0.7 + 0.5 * hash(k + seed)
      const top =
        hill(x) +
        1.2 +
        5.2 * hash(k * 3 + seed) ** 2 * Math.cos((x / wide) * 2.4)
      const hue = ['#6f7fae', '#8a86b8', '#5f7aa0', '#a08db0', '#7a93b8'][k % 5]
      as(b, KIND.gloss, () =>
        b.box(hue, x, top / 2, -1.5 - 0.3 * hash(k), w, top, 0.9),
      )
      snowPad(b, x, top, -1.5 - 0.3 * hash(k), w * 0.55, 0.5, 0.16, k, 5)
      // From afar fewer windows, but larger ones.
      const [du, dv] = far ? [0.42, 0.62] : [0.24, 0.36]
      as(b, KIND.gloss, () =>
        lit(b, 0.95, () => {
          const [c, r] = [
            Math.max(1, Math.floor(w / du)),
            Math.floor((top - hill(x) * 0.6) / dv),
          ]
          for (let p = 0; p < c; p++)
            for (let q = 0; q < r; q++)
              if (hash(k * 91 + p * 7 + q * 13) > 0.42) {
                const y = top - 0.3 - q * dv
                // The glass is closer at the foot, so that the front leans.
                const lean = mix(foot, 1.05 + 0.3 * hash(k), y / top)
                card(
                  b,
                  hash(k * 7 + p + q * 3) > 0.8 ? '#ffe9b8' : '#ffc466',
                  x + ((p + 0.5) / c - 0.5) * w * 0.9,
                  y,
                  0.03 - lean,
                  du * 0.44,
                  dv * 0.48,
                )
              }
        }),
      )
    }
    // The pyramid, and the tower on its hill.
    as(b, KIND.gloss, () => {
      const x = -wide * 0.12
      const from = b.pos.length
      b.crisp = true
      lathe(
        b,
        '#dfe3ee',
        0,
        1,
        0,
        [
          [1.15, 0],
          [0.12, 11],
        ],
        4,
      )
      lathe(
        b,
        '#c9d2ea',
        0,
        11.9,
        0,
        [
          [0.13, 0],
          [0, 1.9],
        ],
        4,
      )
      b.crisp = false
      b.rework(from, (v) =>
        v.set((v.x - v.z) * 0.71 + x, v.y, (v.x + v.z) * 0.5 - 1.3),
      )
      lathe(
        b,
        '#efe6d2',
        wide * 0.24,
        hill(wide * 0.24) - 0.4,
        -1.1,
        [
          [0.5, 0],
          [0.46, 4.2],
          [0.56, 4.3],
          [0.56, 4.9],
          [0.4, 5],
        ],
        far ? 8 : 22,
      )
    })
    lit(b, 1, () => {
      ball(b, '#fff2c0', -wide * 0.12, 13.8, -1.3, 0.14, 0.14, 8, 5)
      if (!far)
        for (let q = 0; q < 24; q++)
          for (const s of [-1, 1]) {
            const u = q / 24
            b.box(
              '#ffcf7a',
              -wide * 0.12 + s * 0.22 * (1 - u),
              1.6 + q * 0.38,
              -1.3 + 0.62 * (1 - u) + 0.04,
              0.12 * (1 - u * 0.6),
              0.14,
              0.02,
            )
          }
      for (let q = 0; q < 8; q++) {
        const e = (q / 8) * PI * 2
        b.box(
          '#ffd98a',
          wide * 0.24 + Math.sin(e) * 0.56,
          hill(wide * 0.24) + 4.2,
          -1.1 + Math.cos(e) * 0.56,
          0.14,
          0.36,
          0.05,
          { y: e },
        )
      }
    })
  })
}

/** An island with a lighthouse, out in the bay. Its lamp turns: see cast. */
export const LIGHT_AT = 2.76
export function island(site: Site, i: number) {
  const a = spotFor(site, i, LIGHT_AT, 14)
  onRim(site, i, a, (b, far) => {
    as(b, KIND.gloss, () => {
      skin(
        b,
        far ? 14 : 50,
        far ? 3 : 8,
        (u, v) => {
          const x = (u - 0.5) * 13
          const h = (1.9 + 0.9 * noise2(x * 0.6, 4)) * Math.sin(u * PI) ** 0.4
          return [
            x,
            v * h,
            -0.25 - 1.5 * v ** 1.6 + 0.2 * noise2(x * 1.2, v * 4),
          ]
        },
        (u, v) =>
          v > 0.72
            ? '#f2f6ff'
            : blend('#6d6a72', '#9a8f86', noise2(u * 22, v * 5)),
      )
      b.box('#e8dcc4', -0.6, 3, -1.2, 4.6, 1.5, 0.9)
      lathe(
        b,
        '#fffaf2',
        3.1,
        2,
        -1.1,
        [
          [0.44, 0],
          [0.3, 3.4],
          [0.42, 3.5],
          [0.42, 3.62],
        ],
        far ? 9 : 24,
      )
      ring(b, '#c8302c', 3.1, 3.3, -1.1, 0.4, 0.12, false, 24)
      ring(b, '#c8302c', 3.1, 4.4, -1.1, 0.36, 0.12, false, 24)
      lathe(
        b,
        '#c8302c',
        3.1,
        6.1,
        -1.1,
        [
          [0.36, 0],
          [0.14, 0.24],
          [0, 0.4],
        ],
        far ? 9 : 20,
      )
    })
    lit(b, 1, () => {
      ball(b, '#fff2b0', 3.1, 5.86, -1.1, 0.22, 0.24, 12, 8)
      if (!far)
        for (let k = 0; k < 9; k++)
          b.box('#ffcf7a', -2.6 + k * 0.5, 3.1, -0.74, 0.2, 0.3, 0.02)
    })
    snowPad(b, -0.6, 3.74, -1.2, 2.5, 0.5, 0.2, 4, 6)
  })
}
/** Where its lamp is. */
export const islandLamp = (site: Site, i: number) =>
  bender(site, i, spotFor(site, i, LIGHT_AT, 14))(3.1, 5.9, -1.1)

export function* dressSanFrancisco(site: Site, i: number) {
  cables(site, i)
  yield 'cables'
  // Paper lanterns over the city, and coloured bulbs over the beach.
  const { def } = site
  const room = def.rooms[i]
  const tops = def.blocks.filter(
    (q) =>
      q.look === 'bridgetower' &&
      Math.hypot(q.x - room.x, q.z - room.z) < room.r,
  )
  for (const q of tops) {
    const city = q.z > room.z
    const from = Math.atan2(q.x - room.x, room.z - q.z)
    for (const turn of [-0.42, 0.04, 0.5]) {
      const a = from + (q.x > room.x === city ? -turn : turn)
      const [x, y, z] = bender(site, i, a)(0, 12.6, 0.4)
      const line = sagged([q.x, q.y1 + 0.3, q.z], [x, y, z], 2.6, 22)
      site.both(i, (b, far) => {
        // High up, where no lens ever comes close.
        b.away = 6
        if (!city) return string(b, line, far ? 2.6 : 1.3, 0.17, BULBS)
        pipe(b, '#3a1c22', line, 0.025, 4)
        const long = Math.hypot(x - q.x, z - q.z)
        const n = Math.round(long / (far ? 3.6 : 1.8))
        for (let m = 1; m < n; m++)
          lanternOf(
            b,
            far,
            ...line[Math.round((m / n) * 22)],
            0.3,
            LANTERNS[m % 3],
          )
      })
    }
  }
  yield 'strings'
  skyline(site, i, spotFor(site, i, 2.1, 24), 9, 25)
  yield 'city'
  island(site, i)
  yield 'island'
  // A row of painted ladies up the hill, each in colours of her own.
  const row = 7
  onRim(site, i, spotFor(site, i, 3.82, 28), (b, far) => {
    for (let k = 0; k < row; k++) {
      const from = b.pos.length
      const w = 3.9
      lady(b, far, w - 0.1, 3.2, 4.9 + 0.3 * (k % 2), k * 3 + 0.01)
      const up = 0.3 + 1.5 * Math.sin((k / (row - 1)) * PI)
      b.rework(from, (v) =>
        v.set(v.x + (k - (row - 1) / 2) * w, v.y + up, v.z * 0.44 - 0.85),
      )
    }
    // The street that they stand on.
    const wide = row * 3.9 + 2
    as(b, KIND.gloss, () =>
      skin(
        b,
        far ? 14 : 60,
        2,
        (u, v) => {
          const x = (u - 0.5) * wide
          const h =
            0.42 + 1.5 * Math.max(0, Math.cos((x / (row * 3.9)) * PI)) ** 0.9
          return [x, v < 0.5 ? 0 : h, v < 0.9 ? 0 : -1.6]
        },
        (u) => (Math.floor(u * 60) % 2 ? '#a4513c' : '#b8634a'),
      ),
    )
  })
  yield 'ladies'
  onRim(site, i, spotFor(site, i, 3.36, 4), fiddler)
  for (const a of along(site, i, 'sanfrancisco', 7)) {
    onRim(site, i, a, (b, far) => {
      as(b, KIND.gloss, () => {
        lathe(
          b,
          '#2c5a4c',
          0,
          0.2,
          -0.1,
          [
            [0.2, 0],
            [0.12, 0.3],
            [0.07, 0.5],
            [0.06, 2.6],
            [0.12, 2.7],
          ],
          far ? 7 : 14,
        )
        for (const s of [-1, 1])
          pipe(
            b,
            '#2c5a4c',
            [
              [0, 2.5, -0.1],
              [s * 0.3, 2.86, -0.1],
              [s * 0.5, 2.62, -0.1],
            ],
            0.045,
            6,
          )
      })
      for (const s of [-1, 1]) lanternOf(b, far, s * 0.5, 2.66, -0.1, 0.2)
    })
    site.lamps.add(...bender(site, i, a)(0, 2.7, 0.4), '#ff7436', 8, 0.85)
  }
}
