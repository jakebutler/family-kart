import * as T from 'three'
import { type Bag, hash, ink, KIND, noise2 } from '../../../gp/mesh'
import { joint } from '../../../gp/rig'
import { plate } from '../../../gp/shapes'
import type { ArenaFrame } from '../../site'
import {
  as,
  ball,
  bow,
  cut,
  GOLD,
  jit,
  lathe,
  lit,
  mix,
  pipe,
  ring,
  skin,
  sprig,
  tone,
  type V3,
} from './kit'

/** What stands on the mantelpiece. Everything looks towards +z, foot at 0. */

const PI = Math.PI

/** A gilded picture frame that leans back a little, `w` by `h` outside. */
export function drawFrame(b: Bag, far: boolean, w: number, h: number) {
  as(b, KIND.gloss, () => {
    const t = Math.min(w, h) * 0.13
    const y = h / 2 + 2
    b.box('#efe4c8', 0, y, 0, w - t, h - t, 0.8)
    for (const [k, d, c] of [
      [0, 2.4, '#c98f2e'],
      [0.36, 3.2, GOLD],
      [0.7, 2.2, '#a87420'],
    ] as const) {
      const q = t * (0.18 + k)
      const s = t * 0.34
      for (const g of [-1, 1]) {
        b.box(c, g * (w / 2 - q), y, 0, s, h - 2 * q + s, d)
        b.box(c, 0, y + g * (h / 2 - q), 0, w - 2 * q + s, s, d)
      }
    }
    if (far) return
    // Leaves in the corners and beads between.
    for (const g of [-1, 1])
      for (const e of [-1, 1]) {
        const [x, z] = [g * (w / 2 - t * 0.5), y + e * (h / 2 - t * 0.5)]
        ball(b, GOLD, x, z, 1.5, t * 0.34, t * 0.34, 14, 8)
        for (let i = 0; i < 5; i++)
          sprig(
            b,
            '#d89c34',
            x,
            z,
            1.4,
            -g * Math.cos(i * 0.4),
            -e * Math.sin(i * 0.4),
            0.1,
            t * 1.2,
            i,
            3,
            0.24,
            0.3,
          )
      }
    const beads = Math.round(w / 1.6)
    for (let i = 1; i < beads; i++)
      for (const e of [-1, 1])
        ball(
          b,
          '#f0c25e',
          (i / beads - 0.5) * (w - t * 2),
          y + e * (h / 2 - t * 1.05),
          1.1,
          0.34,
          undefined,
          7,
          5,
        )
    for (const g of [-1, 1]) b.box('#8a5a20', g * w * 0.3, 1.2, -1.5, 2, 2.4, 5)
  })
}

/** Three candles on a brass tray, with wax that has run down. */
export function drawCandles(b: Bag, far: boolean, seed: number) {
  as(b, KIND.gloss, () => {
    lathe(
      b,
      GOLD,
      0,
      0,
      0,
      [
        [9.5, 0],
        [10, 0.8],
        [9.2, 1.4],
        [8.6, 0.9],
        [0, 0.8],
      ],
      26,
    )
    ring(b, '#f0c25e', 0, 1.3, 0, 9.7, 0.45)
  })
  const wax = ['#c4202c', '#f6ead0', '#1f6a45'][seed % 3]
  const list: [number, number, number, number][] = [
    [-3.6, 1.4, 3, 24 + 5 * hash(seed)],
    [3.8, 0.4, 2.7, 17 + 5 * hash(seed + 1)],
    [0.4, 5, 2.4, 11 + 3 * hash(seed + 2)],
  ]
  for (const [i, [x, z, r, h]] of list.entries()) {
    const c = i === 1 ? '#f6ead0' : wax
    as(b, KIND.gloss, () => {
      const n = far ? 10 : 30
      skin(
        b,
        n,
        far ? 4 : 14,
        (u, v) => {
          const a = -u * PI * 2
          const run = noise2(Math.cos(a) * 2 + i * 9 + seed, Math.sin(a) * 2)
          const long = 1 - run * 0.85
          const q =
            r *
            (1 +
              (v > long ? 0.09 * Math.min(1, (v - long) * 12) : 0) +
              (v < 0.06 ? 0.16 : 0))
          return [
            x + Math.cos(a) * q,
            0.8 + v * (h - run * 0.7),
            z + Math.sin(a) * q,
          ]
        },
        (_u, v) => tone(c, 0.3 * Math.max(0, v - 0.7)),
      )
      // The hollow at the top is lit through.
    })
    lit(b, 0.75, () => {
      lathe(
        b,
        tone(c, 0.35, 0.35),
        x,
        0.8 + h - 1.6,
        z,
        [
          [r * 0.99, 0.6],
          [r * 0.95, 1.4],
          [r * 0.6, 0.9],
          [0, 0.7],
        ],
        18,
      )
    })
    b.tube('#2b1c14', x, h - 0.6, z, 0.16, x + 0.1, h + 1.2, z, 0.12, 5)
    b.sway = 0.05
    b.phase = hash(seed + i)
    lit(b, 1, () => {
      lathe(
        b,
        '#ff8a1e',
        x,
        h + 0.7,
        z,
        [
          [0, 0],
          [0.75, 0.7],
          [0.95, 1.5],
          [0.62, 2.9],
          [0.2, 4.4],
          [0, 5],
        ],
        12,
      )
      lathe(
        b,
        '#fff0a8',
        x,
        h + 0.8,
        z + 0.3,
        [
          [0, 0],
          [0.5, 0.6],
          [0.6, 1.2],
          [0.35, 2.2],
          [0, 3.1],
        ],
        10,
      )
    })
    b.sway = 0
    b.phase = 0
  }
  if (far) return
  b.kind = KIND.leaf
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * PI * 2
    sprig(
      b,
      i % 2 ? '#1f6a42' : '#2f8a56',
      Math.cos(a) * 7,
      1.6,
      Math.sin(a) * 7,
      Math.cos(a),
      0.25,
      Math.sin(a),
      5,
      i,
      6,
      0.12,
    )
  }
  as(b, KIND.gloss, () => {
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4
      ball(
        b,
        '#d3202c',
        Math.cos(a) * 7.6,
        2.4,
        Math.sin(a) * 7.6,
        0.62,
        undefined,
        8,
        6,
      )
    }
  })
}

/** Four fat books, with their backs to +z and a pair of glasses on top. */
export function drawBooks(b: Bag, far: boolean) {
  const hue = ['#7a1f28', '#20503c', '#c4702a', '#26406e']
  let y = 0
  hue.forEach((c, i) => {
    const h = 7.2 - i * 0.5
    const w = 33 - i * 2.4
    const d = 22 - i * 1.4
    const turn = { y: jit(i * 7) * 0.05 }
    as(b, KIND.gloss, () => {
      b.box(c, 0, y + 0.45, 0, w, 0.9, d, turn)
      b.box(c, 0, y + h - 0.45, 0, w, 0.9, d, turn)
      // A round back with gilded bands.
      skin(
        b,
        far ? 4 : 16,
        far ? 4 : 10,
        (u, v) => {
          const a = (v - 0.5) * PI
          return [
            (u - 0.5) * w,
            y + h / 2 + (Math.sin(a) * h) / 2,
            d / 2 - 1 + Math.cos(a) * 1.1,
          ]
        },
        (u) => (Math.abs(Math.abs(u - 0.5) - 0.44) < 0.02 ? GOLD : c),
        { cells: true },
      )
    })
    b.box('#efe2c2', 0, y + h / 2, -0.8, w - 1.6, h - 1.8, d - 1.6, turn)
    if (!far)
      for (let k = 0; k < 4; k++)
        b.box(
          '#cdbb92',
          0,
          y + 1.4 + (k * (h - 2.6)) / 3,
          -0.8,
          w - 1.5,
          0.12,
          d - 1.5,
          turn,
        )
    y += h + 0.05
  })
  if (far) return
  as(b, KIND.gloss, () => {
    for (const s of [-1, 1]) {
      pipe(
        b,
        '#2a2320',
        Array.from({ length: 13 }, (_, i): V3 => {
          const a = (i / 12) * PI * 2
          return [s * 4.6 + Math.cos(a) * 3.6, y + 2.6 + Math.sin(a) * 2.7, 6]
        }),
        0.36,
        6,
      )
      pipe(
        b,
        '#2a2320',
        [
          [s * 8.2, y + 3, 6],
          [s * 8.4, y + 2.6, -2],
          [s * 7.8, y + 0.6, -7],
        ],
        0.32,
        6,
      )
    }
    b.tube('#2a2320', -1, y + 3, 6, 0.34, 1, y + 3, 6, 0.34, 6)
  })
}

/** A mug of cocoa with marshmallows, a cane, and a plate of biscuits. */
export function drawCocoa(b: Bag, far: boolean) {
  const n = far ? 14 : 44
  as(b, KIND.gloss, () => {
    skin(
      b,
      n,
      far ? 5 : 20,
      (u, v) => {
        const a = -u * PI * 2
        const r = 8.6 + 0.5 * Math.sin(v * PI) - (v < 0.06 ? 1 : 0)
        return [Math.cos(a) * r, v * 19, Math.sin(a) * r]
      },
      (_, v) => (v < 0.08 ? '#8f1720' : v < 0.5 ? '#bf2430' : '#cf2f38'),
    )
    // A white forest is painted on it, and big flakes over that.
    const on = (a: number, y: number): V3 => {
      const r = 8.66 + 0.5 * Math.sin((y / 19) * PI)
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }
    const paint = ink('#fff8ec')
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * PI * 2
      const high = 4.6 + 4.6 * hash(k + 3)
      const wide = 0.125 + 0.03 * hash(k * 3)
      const tiers = far ? 1 : 4
      for (let q = 0; q < tiers; q++) {
        const y = 2.4 + (high * q) / tiers
        const w = wide * (1 - (q / tiers) * 0.72)
        const top = b.vert(...on(a, y + (high / tiers) * 1.45), paint)
        const l = b.vert(...on(a - w, y), paint)
        const m = b.vert(...on(a, y + 0.24), paint)
        const r = b.vert(...on(a + w, y), paint)
        b.tri(top, l, m)
        b.tri(top, m, r)
        b.tri(top, m, l)
        b.tri(top, r, m)
      }
    }
    if (!far)
      for (let k = 0; k < 26; k++) {
        const a = (k * 2.4) % (PI * 2)
        const y = 11.6 + 5.4 * hash(k * 5)
        const size = 0.42 + 0.4 * hash(k * 7)
        for (let q = 0; q < 6; q++) {
          const e = (q / 6) * PI * 2 + k
          const [c, n] = [Math.cos(e), Math.sin(e)]
          const at = (r: number, t: number) =>
            b.vert(...on(a + (c * r - n * t) / 9, y + (n * r + c * t)), paint)
          const f = [
            at(0, 0),
            at(size * 0.55, 0.11),
            at(size, 0),
            at(size * 0.55, -0.11),
          ]
          b.quad(f[0], f[1], f[3], f[2])
          b.quad(f[1], f[0], f[2], f[3])
        }
      }
    ring(b, '#fff8ec', 0, 19, 0, 8.4, 0.62, false, 34)
    pipe(
      b,
      '#bf2430',
      [
        [8.4, 15.5, 0],
        [12.6, 15.2, 0],
        [14.2, 10.6, 0],
        [12.4, 6, 0],
        [8.4, 5.2, 0],
      ],
      1.35,
      10,
    )
    lathe(
      b,
      '#5b3018',
      0,
      17.2,
      0,
      [
        [8.3, 0],
        [0, 0.15],
      ],
      24,
    )
  })
  as(b, KIND.snow, () => {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4
      const d = i ? 4.6 : 0
      b.box(
        '#fffaf2',
        Math.cos(a) * d,
        18.4 + 0.5 * hash(i),
        Math.sin(a) * d,
        3.4,
        2.9,
        3.4,
        { y: i, x: jit(i) * 0.4, z: jit(i * 3) * 0.4 },
      )
    }
  })
  as(b, KIND.gloss, () => {
    const stick: V3[] = [
      [3, 8, -3],
      [5.4, 27, -4],
      [7.4, 30.4, -4.2],
      [10, 29.6, -4.4],
      [10.8, 26.6, -4.4],
    ]
    pipe(b, '#fffaf2', stick, 1.05, 10)
    if (!far)
      for (let i = 0; i < 12; i++) {
        const u = i / 12
        const [p, q] =
          u < 0.62
            ? [stick[0], stick[1]]
            : u < 0.8
              ? [stick[1], stick[2]]
              : [stick[2], stick[3]]
        const t =
          u < 0.62 ? u / 0.62 : u < 0.8 ? (u - 0.62) / 0.18 : (u - 0.8) / 0.2
        const at = [0, 1, 2].map((k) => mix(p[k], q[k], t))
        const to = [0, 1, 2].map((k) => mix(p[k], q[k], t + 0.09))
        b.tube(
          '#d3202c',
          at[0],
          at[1],
          at[2],
          1.12,
          to[0],
          to[1],
          to[2],
          1.12,
          12,
          false,
        )
      }
    lathe(
      b,
      '#fff8ec',
      24,
      0,
      5,
      [
        [6, 0],
        [6, 0.6],
        [13, 2.4],
        [13.2, 3],
        [6, 1.4],
        [0, 1.2],
      ],
      30,
    )
    ring(b, GOLD, 24, 2.9, 5, 13, 0.3, false, 34)
    ring(b, '#bf2430', 24, 2.3, 5, 11, 0.25, false, 34)
  })
  for (let i = 0; i < 4; i++) {
    const [x, z] = [24 + jit(i * 3) * 5, 5 + jit(i * 5) * 5]
    // Gingerbread: a star, iced.
    const y = 2.4 + i * 1.25
    as(b, KIND.stucco, () => {
      lathe(
        b,
        '#b26a30',
        x,
        y,
        z,
        [
          [5.4, 0],
          [5.7, 0.5],
          [5.3, 1.1],
          [0, 1.25],
        ],
        18,
      )
      if (!far) {
        ring(b, '#fffaf2', x, y + 1.15, z, 4.2, 0.28, false, 20)
        for (let k = 0; k < 9; k++)
          ball(
            b,
            k % 2 ? '#5a2f16' : '#d3202c',
            x + jit(i * 9 + k) * 3,
            y + 1.3,
            z + jit(i * 5 + k * 3) * 3,
            0.55,
            0.4,
            7,
            5,
          )
      }
    })
  }
}

/** Metres from the shelf to the middle of the clock's face. */
export const CLOCK = { y: 28.5, r: 11.5 }

/** The clock's case. Its face is a picture, and its hands move by themselves. */
export function drawClock(b: Bag, far: boolean) {
  const { y, r } = CLOCK
  as(b, KIND.wood, () => {
    const w = 17
    const arch = (g: number, z0: number, z1: number, c: string) => {
      const n = far ? 8 : 20
      const line: [number, number][] = [
        [-g, 3],
        [g, 3],
      ]
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * PI
        line.push([Math.cos(a) * g, y + 1 + Math.sin(a) * g])
      }
      plateOf(b, c, line, z0, z1)
    }
    arch(w, -9, 6, '#6a2f1a')
    arch(w - 1.8, 5.5, 7.4, '#7d3a20')
    b.box('#5a2716', 0, 1.6, 0, 41, 3.2, 22)
    b.box('#6a2f1a', 0, 4, 0, 38, 2, 19)
    for (const s of [-1, 1]) {
      lathe(
        b,
        '#7d3a20',
        s * 17.5,
        5,
        6,
        [
          [2, 0],
          [2.4, 1.2],
          [1.5, 2.4],
          [1.7, 10],
          [1.4, 18],
          [2.4, 19.4],
          [2, 20.6],
        ],
        16,
      )
    }
  })
  as(b, KIND.gloss, () => {
    ring(b, GOLD, 0, y, 8.2, r + 0.9, 1.1, true, 44)
    ring(b, '#f0c25e', 0, y, 8.8, r + 0.1, 0.35, true, 44)
    for (const s of [-1, 1]) {
      ball(b, GOLD, s * 17.5, 27.6, 6, 2, undefined, 14, 8)
      ball(b, GOLD, s * 17, 1.4, 10.6, 1.8, undefined, 14, 8)
    }
    lathe(
      b,
      GOLD,
      0,
      y + 17.6,
      0,
      [
        [2.4, 0],
        [1.4, 1.2],
        [2.6, 3.4],
        [1.2, 6],
        [0, 7.6],
      ],
      16,
    )
    ring(b, GOLD, 0, 11, 7.6, 4.6, 0.5, true, 28)
  })
  // The small window in front of the pendulum.
  lit(b, 0.3, () => {
    as(b, KIND.room, () => lathe2(b, '#c8772e', 0, 11, 7.3, 4.6))
  })
  if (!far) {
    b.kind = KIND.leaf
    for (let i = 0; i < 24; i++) {
      const s = i % 2 ? 1 : -1
      sprig(
        b,
        i % 3 ? '#1f6a42' : '#2f8a56',
        s * (0.5 + i * 0.32),
        y + 17 - i * 0.12,
        7.6,
        s,
        0.4 * jit(i),
        0.3,
        5,
        i,
        7,
        0.12,
      )
    }
    bow(b, '#c3202f', 0, y + 15.4, 9, 4.6)
  }
}
/** A disc that looks towards +z. */
function lathe2(b: Bag, c: string, x: number, y: number, z: number, r: number) {
  const n = cut(b, 26, 10)
  skin(
    b,
    n,
    2,
    (u, v) => [
      x + Math.cos(u * PI * 2) * r * v,
      y + Math.sin(u * PI * 2) * r * v,
      z,
    ],
    c,
    { flip: true },
  )
}

const plateOf = (
  b: Bag,
  c: string,
  line: [number, number][],
  z0: number,
  z1: number,
) => plate(b, c, line, z0, z1)

/** Paints the clock's face. */
export function clockFace(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const [x, y, r] = [W / 2, H / 2, W / 2]
  const g = ctx.createRadialGradient(x, y, 10, x, y, r)
  g.addColorStop(0, '#fffaf0')
  g.addColorStop(0.8, '#f6e8c8')
  g.addColorStop(1, '#dcbf86')
  // Walnut in the corners, each with a sprig of gold leaf.
  ctx.fillStyle = '#5a2614'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#e2b04a'
  for (const p of [-1, 1])
    for (const q of [-1, 1]) {
      const [cx, cy] = [x + p * r * 0.86, y + q * r * 0.86]
      for (let i = 0; i < 5; i++) {
        const a = Math.atan2(-q, -p) + (i - 2) * 0.5
        const long = i === 2 ? 34 : 62 - Math.abs(i - 2) * 8
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(a)
        ctx.beginPath()
        ctx.ellipse(long / 2, 0, long / 2, 7, 0, 0, 7)
        ctx.fill()
        ctx.restore()
      }
      ctx.beginPath()
      ctx.arc(cx, cy, 13, 0, 7)
      ctx.fill()
    }
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r * 0.985, 0, 7)
  ctx.fill()
  ctx.strokeStyle = '#3a2a1c'
  ctx.lineWidth = 3
  for (const q of [0.93, 0.86]) {
    ctx.beginPath()
    ctx.arc(x, y, r * q, 0, 7)
    ctx.stroke()
  }
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * PI * 2
    ctx.lineWidth = i % 5 ? 2 : 7
    ctx.beginPath()
    ctx.moveTo(x + Math.sin(a) * r * 0.86, y - Math.cos(a) * r * 0.86)
    ctx.lineTo(x + Math.sin(a) * r * 0.93, y - Math.cos(a) * r * 0.93)
    ctx.stroke()
  }
  ctx.fillStyle = '#2a1a12'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 60px Georgia, "Times New Roman", serif'
  ;[
    'XII',
    'I',
    'II',
    'III',
    'IV',
    'V',
    'VI',
    'VII',
    'VIII',
    'IX',
    'X',
    'XI',
  ].forEach((t, i) => {
    const a = (i / 12) * PI * 2
    ctx.save()
    ctx.translate(x + Math.sin(a) * r * 0.7, y - Math.cos(a) * r * 0.7)
    ctx.rotate(a)
    ctx.fillText(t, 0, 0)
    ctx.restore()
  })
  ctx.font = 'italic 700 28px Georgia, serif'
  ctx.fillStyle = '#a3262e'
  ctx.fillText('Nearly Christmas', x, y + r * 0.34)
}

/** Hands and pendulum. The origin is the middle of the face. */
export function clockWorks() {
  const root = new T.Group()
  const hand = (long: number, wide: number, z: number, name: string) => {
    const g = joint(root, 0, 0, z, (b) => {
      b.kind = KIND.gloss
      b.box('#1c1310', 0, long * 0.42, 0, wide, long, 0.24)
      b.box('#1c1310', 0, long * 0.93, 0, wide * 1.7, wide * 1.7, 0.24, {
        z: PI / 4,
      })
      ring(b, '#1c1310', 0, long * 0.66, 0, wide * 1.4, wide * 0.4, true, 16)
      ball(b, GOLD, 0, 0, 0.1, wide * 1.3, wide * 1.3, 12, 7)
    })
    g.name = name
  }
  hand(6, 0.85, 0.1, 'hour')
  hand(9.6, 0.6, 0.45, 'minute')
  const bob = joint(root, 0, -9, -0.2, (b) => {
    b.kind = KIND.gloss
    b.tube(GOLD, 0, -3.6, 0, 0.16, 0, -9, 0, 0.16, 6)
    ball(b, '#f0c25e', 0, -9.6, 0, 1.9, 1.9, 18, 10)
  })
  bob.name = 'bob'
  return root
}

/** Eight minutes to midnight when a battle begins, and midnight in the dark. */
export function tellTime(o: T.Object3D, f: ArenaFrame) {
  const { battle, t } = f
  const now = Math.max(0, battle.clock) / 60
  const late = battle.sudden >= 0
  const minutes = late ? 720 : 712 + Math.min(7.6, now / 18)
  const tick = Math.floor(t) + Math.min(1, (t % 1) * 9)
  o.getObjectByName('hour')!.rotation.z = (-minutes / 720) * PI * 2
  o.getObjectByName('minute')!.rotation.z =
    -((minutes % 60) / 60) * PI * 2 - tick * 0.0004
  o.getObjectByName('bob')!.rotation.z = Math.sin(t * PI) * 0.17
}

/** A nutcracker, 41 m tall. Joints: `jaw`, `armL`, `armR` and `head`. */
export function nutcracker(far: boolean) {
  const root = new T.Group()
  const red = '#b81f2c'
  const white = '#fff6e6'
  const black = '#1d1a20'
  const skinTone = '#f2c49a'
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    lathe(
      b,
      '#2c5a3e',
      0,
      0,
      0,
      [
        [9, 0],
        [9, 2],
        [8.2, 2.8],
        [0, 3],
      ],
      26,
    )
    ring(b, GOLD, 0, 2.2, 0, 8.9, 0.3)
    for (const s of [-1, 1]) {
      lathe(
        b,
        black,
        s * 2.7,
        2.8,
        0.4,
        [
          [2.7, 0],
          [2.6, 1.6],
          [2.1, 3],
          [2.05, 6.4],
          [2.5, 6.6],
          [2.5, 7.4],
        ],
        18,
      )
      ball(b, black, s * 2.7, 3.7, 2.2, 2.2, 1.4, 14, 8)
      lathe(
        b,
        white,
        s * 2.7,
        10,
        0.2,
        [
          [2.1, 0],
          [2.4, 4],
          [2.6, 6.4],
        ],
        18,
      )
      ring(b, GOLD, s * 2.7, 10, 0.4, 2.45, 0.24, false, 18)
    }
    // The coat, its belt and its braid.
    lathe(
      b,
      red,
      0,
      14.6,
      0,
      [
        [6.2, 0],
        [6.4, 0.8],
        [5.2, 3.4],
        [5, 5],
        [5.8, 9],
        [6.1, 11],
        [5.4, 12.6],
        [2.4, 13.4],
      ],
      28,
    )
    ring(b, white, 0, 15, 0, 6.2, 0.5)
    lathe(
      b,
      white,
      0,
      18.6,
      0,
      [
        [5.3, 0],
        [5.35, 0.8],
        [5.2, 1.6],
      ],
      26,
    )
    b.box(GOLD, 0, 19.4, 5.3, 2.4, 2, 0.6)
    for (let i = 0; i < 4; i++) {
      const y = 21.2 + i * 1.55
      for (const s of [-1, 1])
        ball(b, GOLD, s * 2, y, 5.1 + 0.18 * i, 0.5, undefined, 10, 6)
      pipe(
        b,
        GOLD,
        [
          [-2, y, 5.3 + 0.18 * i],
          [0, y - 0.4, 5.8 + 0.15 * i],
          [2, y, 5.3 + 0.18 * i],
        ],
        0.18,
        6,
      )
    }
    if (!far)
      for (const s of [-1, 1])
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * PI * 2
          b.tube(
            GOLD,
            s * 6.2 + Math.cos(a) * 1.6,
            27,
            Math.sin(a) * 1.6,
            0.16,
            s * 6.4 + Math.cos(a) * 2.1,
            24.8,
            Math.sin(a) * 2.1,
            0.12,
            5,
          )
        }
    for (const s of [-1, 1])
      lathe(
        b,
        GOLD,
        s * 6.2,
        26.6,
        0,
        [
          [2.1, 0],
          [1.9, 0.8],
          [0, 1.4],
        ],
        16,
      )
  })
  for (const s of [-1, 1]) {
    const arm = joint(root, s * 6.6, 26, 0, (b) => {
      b.kind = KIND.gloss
      b.tube(red, 0, 0, 0, 1.75, s * 0.8, -5.6, 0.4, 1.5, 14)
      b.tube(red, s * 0.8, -5.6, 0.4, 1.5, s * 0.4, -9.6, 2, 1.45, 14)
      b.tube(white, s * 0.44, -9.2, 1.9, 1.75, s * 0.4, -10.3, 2.2, 1.75, 14)
      ball(b, skinTone, s * 0.4, -11.4, 2.5, 1.5, undefined, 12, 8)
      if (s > 0) {
        // A candy cane instead of a sword.
        pipe(
          b,
          white,
          [
            [0.4, -21, 3.4],
            [0.4, 3, 3.4],
            [0.8, 5.4, 3.4],
            [2.8, 6.6, 3.4],
            [4.8, 5.4, 3.4],
            [5, 3.2, 3.4],
          ],
          0.75,
          10,
        )
        for (let i = 0; i < 12; i++)
          b.tube(
            '#c81f2c',
            0.4,
            -20.4 + i * 2,
            3.4,
            0.8,
            0.4,
            -19.6 + i * 2,
            3.4,
            0.8,
            12,
            false,
          )
      }
    })
    arm.name = s > 0 ? 'armR' : 'armL'
  }
  const head = joint(root, 0, 28, 0, (b) => {
    b.kind = KIND.gloss
    lathe(
      b,
      skinTone,
      0,
      -0.4,
      0,
      [
        [2.6, 0],
        [4.2, 0.9],
        [4.5, 3],
        [4.5, 7.4],
        [4.2, 8.6],
      ],
      28,
    )
    // Hair and beard, combed in strands.
    const strands = far ? 12 : 34
    for (let i = 0; i < strands; i++) {
      const a = PI * (1.02 + 0.96 * ((i + 0.5) / strands))
      const [x, z] = [Math.cos(a) * 4.5, Math.sin(a) * 4.5]
      b.tube(
        white,
        x,
        7.6,
        z,
        0.62,
        x * 1.12,
        -0.6 - hash(i) * 1.2,
        z * 1.12,
        0.3,
        6,
      )
    }
    for (const s of [-1, 1]) {
      ball(b, '#ffffff', s * 1.7, 5.7, 4, 0.95, 0.95, 14, 8)
      ball(b, '#2a5a9c', s * 1.6, 5.7, 4.66, 0.52, 0.55, 10, 6)
      ball(b, '#101018', s * 1.58, 5.7, 5, 0.26, 0.28, 8, 5)
      pipe(
        b,
        white,
        [
          [s * 0.7, 6.9, 4.5],
          [s * 1.7, 7.3, 4.5],
          [s * 2.8, 6.8, 3.9],
        ],
        0.4,
        8,
      )
      ball(b, '#ef8d84', s * 2.9, 3.9, 3.4, 0.95, 0.75, 12, 6)
      // A moustache that somebody waxes.
      pipe(
        b,
        white,
        [
          [0, 3.1, 4.9],
          [s * 1.6, 2.9, 5.1],
          [s * 3.2, 3.4, 4.6],
          [s * 4, 4.4, 4],
        ],
        (u) => 0.72 * (1 - u * 0.8),
        8,
      )
    }
    b.tube('#eea67c', 0, 5.6, 4.4, 0.55, 0, 4.2, 5.7, 0.85, 10)
    // Teeth, in two rows.
    if (!far)
      for (let i = 0; i < 6; i++)
        b.box('#fffdf6', -1.65 + i * 0.66, 2.2, 4.65, 0.6, 0.9, 0.4)
    // The hat.
    lathe(
      b,
      black,
      0,
      8,
      0,
      [
        [4.9, 0],
        [4.8, 1.2],
        [4.3, 1.4],
        [4.9, 9],
        [5.1, 9.6],
        [0, 9.8],
      ],
      28,
    )
    ring(b, GOLD, 0, 8.6, 0, 4.9, 0.42)
    ring(b, GOLD, 0, 17.2, 0, 5, 0.42)
    lathe(
      b,
      GOLD,
      0,
      17.6,
      0,
      [
        [1, 0],
        [0.5, 1],
        [0, 1.4],
      ],
      12,
    )
    b.box(black, 0, 8.3, 4.6, 6.4, 0.5, 2.6, { x: 0.3 })
    ball(b, GOLD, 0, 12.4, 4.6, 1.5, 1.7, 14, 8)
    ball(b, '#c81f2c', 0, 12.4, 5.5, 0.8, 0.9, 12, 7)
    b.tube('#d3202c', 0, 14, 4.4, 0.8, 0, 20.5, 3.6, 1.15, 10)
    ball(b, '#e8434f', 0, 20.7, 3.6, 1.2, 1.2, 12, 7)
  })
  head.name = 'head'
  const jaw = joint(head, 0, 1.5, 2.6, (b) => {
    b.kind = KIND.gloss
    b.box(skinTone, 0, -0.9, 1.1, 4.4, 1.8, 2.6)
    b.box('#5a1a20', 0, 0.05, 1.2, 3.8, 0.12, 2)
    if (!far)
      for (let i = 0; i < 6; i++)
        b.box('#fffdf6', -1.65 + i * 0.66, 0.3, 2.2, 0.6, 0.7, 0.4)
    const n = far ? 7 : 17
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      const x = (u - 0.5) * 5
      b.tube(
        white,
        x,
        -1,
        2.3,
        0.45,
        x * 0.8,
        -4.6 - 1.6 * Math.sin(u * PI) - hash(i) * 0.5,
        2.7,
        0.2,
        6,
      )
    }
  })
  jaw.name = 'jaw'
  return root
}

/** Once in a while it cracks a nut, or a joke. */
export function crack(o: T.Object3D, t: number) {
  const u = t % 9
  const chew = u > 6.6 && u < 8.6 ? Math.abs(Math.sin((u - 6.6) * PI * 2)) : 0
  o.getObjectByName('jaw')!.position.y = 1.5 - chew * 1.5
  o.getObjectByName('head')!.rotation.y = Math.sin(t * 0.23) * 0.42
  o.getObjectByName('armL')!.rotation.x =
    -0.1 - 1.7 * Math.max(0, Math.sin(t * 0.35) - 0.72) * 3.4
}
