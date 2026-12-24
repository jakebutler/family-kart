import type * as T from 'three'
import type { GpCrate } from '../../../../gp/types'
import { Bag, hash, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import { car } from '../../town'
import { person } from './festival'
import { shell } from './tram'
import { CREAM, DUSK, GOLD, INK, PAPER, RED } from './palette'

// Machines that share the road with the karts. They look along -z.

const BLACK = '#2a2030'

/** A delivery robot: a warm box on six wheels, with a flag and a screen face. */
export function robot(far: boolean) {
  const n = far ? 8 : 26
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    // Chassis: rocker arms on both sides, as on something sent to Mars.
    b.kind = KIND.steel
    b.box('#5b6270', 0, 0.42, 0, 1.36, 0.2, 1.5)
    for (const s of [-1, 1]) {
      pipe(
        b,
        '#7a8494',
        [
          [s * 0.8, 0.32, -0.66],
          [s * 0.82, 0.56, -0.34],
          [s * 0.82, 0.34, 0],
          [s * 0.82, 0.56, 0.34],
          [s * 0.8, 0.32, 0.66],
        ],
        0.055,
        far ? 4 : 10,
      )
    }
    // The body: a loaf of lacquered plastic, longer than it is wide.
    b.kind = KIND.gloss
    const from = b.pos.length
    lathe(
      b,
      (j) => (j < 1 ? '#5b6270' : j < 3 ? '#e2e6ee' : '#ffffff'),
      0,
      0.5,
      0,
      [
        [0.7, 0],
        [0.92, 0.1],
        [1, 0.26],
        [1, 0.56],
        [0.95, 0.68],
        [0.95, 0.71],
        [0.99, 0.72],
        [0.94, 0.86],
        [0.74, 0.96],
        [0, 1],
      ],
      n,
    )
    // Round corners in place of a circle.
    b.rework(from, (v) => {
      const r = Math.hypot(v.x, v.z)
      if (r < 1e-4) return
      const c = Math.max(Math.abs(v.x), Math.abs(v.z)) / r
      const k = 1 + (1 / c - 1) * 0.55
      v.x *= k * 0.86
      v.z *= k * 1.02
    })
    // A stripe in the colours of the shop.
    for (const s of [-1, 1]) {
      b.box('#ff8a2e', s * 0.87, 0.86, 0.1, 0.03, 0.16, 1.1)
      b.box(RED, s * 0.87, 0.98, 0.1, 0.03, 0.05, 1.1)
    }
    // Lid with a hinge, a handle and a rack of steaming buns.
    b.box('#ff8a2e', 0, 1.5, 0.16, 0.92, 0.05, 0.86)
    b.kind = KIND.steel
    b.tube(
      '#c9d0d8',
      -0.42,
      1.5,
      0.62,
      0.045,
      0.42,
      1.5,
      0.62,
      0.045,
      far ? 5 : 12,
    )
    pipe(
      b,
      '#c9d0d8',
      [
        [-0.22, 1.5, -0.2],
        [-0.2, 1.6, -0.24],
        [0.2, 1.6, -0.24],
        [0.22, 1.5, -0.2],
      ],
      0.025,
      far ? 4 : 8,
    )
    // Bumper, whiskers of rubber and two headlamps.
    b.kind = KIND.rubber
    pipe(
      b,
      BLACK,
      [
        [-0.8, 0.56, -0.66],
        [-0.62, 0.56, -1],
        [0, 0.56, -1.12],
        [0.62, 0.56, -1],
        [0.8, 0.56, -0.66],
      ],
      0.075,
      far ? 5 : 12,
    )
    b.kind = KIND.gloss
    for (const s of [-1, 1]) {
      b.glow = 0.9
      ball(b, '#fff6d8', s * 0.66, 0.78, -0.86, 0.1, 0.1, far ? 5 : 14, 8)
      ball(b, '#ff3a2a', s * 0.6, 0.86, 0.96, 0.08, 0.08, far ? 5 : 12, 7)
      b.glow = 0
    }
    // Its face is a screen under one pane of glass.
    b.box('#10162e', 0, 1.02, -0.92, 1.08, 0.44, 0.2)
    b.kind = KIND.steel
    b.tube(
      '#3a3d4a',
      0.62,
      1.4,
      0.62,
      0.035,
      0.74,
      2.6,
      0.66,
      0.016,
      far ? 4 : 8,
    )
    b.kind = KIND.plain
  }).name = 'body'
  joint(root, 0, 1.04, -1.03, (b) => {
    b.glow = 1
    for (const s of [-1, 1])
      ball(b, '#7ff0ff', s * 0.26, 0.04, 0, 0.1, 0.13, far ? 6 : 16, 9)
    if (far) b.box('#7ff0ff', 0, -0.11, 0, 0.2, 0.05, 0.05)
    else
      pipe(
        b,
        '#7ff0ff',
        [
          [-0.13, -0.08, 0],
          [0, -0.13, 0],
          [0.13, -0.08, 0],
        ],
        0.022,
        8,
      )
    b.glow = 0
  }).name = 'eyes'
  joint(root, 0.74, 2.6, 0.66, (b) => {
    b.kind = KIND.fabric
    b.box('#ff7a2e', 0.34, -0.2, 0, 0.66, 0.4, 0.03)
    b.box(PAPER, 0.34, -0.2, 0, 0.3, 0.2, 0.05)
    b.kind = KIND.plain
  }).name = 'flag'
  for (const [i, z] of [-0.66, 0, 0.66].entries())
    for (const s of [-1, 1])
      joint(root, s * 0.92, 0.3, z, (b) => {
        b.kind = KIND.rubber
        hoop(b, BLACK, 0, 0, 0, 0.3, 0.13, 0.22, far ? 8 : 24)
        if (!far)
          for (let k = 0; k < 14; k++) {
            const a = (k / 14) * Math.PI * 2
            b.box(
              BLACK,
              0,
              Math.sin(a) * 0.3,
              Math.cos(a) * 0.3,
              0.2,
              0.05,
              0.05,
              {
                x: -a,
              },
            )
          }
        b.kind = KIND.steel
        b.tube('#d9dde3', -0.09, 0, 0, 0.17, 0.09, 0, 0, 0.17, far ? 5 : 18)
        b.kind = KIND.gloss
        b.tube('#ff8a2e', -0.115, 0, 0, 0.07, 0.115, 0, 0, 0.07, far ? 4 : 12)
        if (!far)
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2
            b.tube(
              '#5b6270',
              s * 0.085,
              Math.sin(a) * 0.12,
              Math.cos(a) * 0.12,
              0.018,
              s * 0.105,
              Math.sin(a) * 0.12,
              Math.cos(a) * 0.12,
              0.018,
              6,
            )
          }
        b.kind = KIND.plain
      }).name = `wheel${i}${s < 0 ? 'l' : 'r'}`
  return root
}

/** Two bamboo whisks on one spindle: the tea is stirred by machine. */
export function whisk(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 8 : 16
  joint(root, 0, 0, 0, (b) => {
    // The hub is a tea caddy.
    b.kind = KIND.gloss
    lathe(
      b,
      (j) => (j === 1 ? GOLD : '#7a1f16'),
      0,
      -0.3,
      0,
      [
        [0.8, 0],
        [0.86, 0.5],
        [0.86, 0.62],
        [0.8, 1.5],
        [0, 1.66],
      ],
      n,
    )
    b.kind = KIND.wood
    for (const s of [-1, 1]) {
      b.tube('#d9b26a', s * 0.7, 0.42, 0, 0.17, s * 2.2, 0.42, 0, 0.2, n, false)
      b.tube(BLACK, s * 2.1, 0.42, 0, 0.23, s * 2.24, 0.42, 0, 0.23, n, false)
      const tines = far ? 7 : 20
      for (let i = 0; i < tines; i++) {
        const a = (i / tines) * Math.PI * 2
        const [y, z] = [Math.cos(a), Math.sin(a)]
        pipe(
          b,
          '#eccb84',
          [
            [s * 2.2, 0.42 + y * 0.18, z * 0.18],
            [s * 2.9, 0.42 + y * 0.42, z * 0.42],
            [s * 3.6, 0.42 + y * 0.44, z * 0.44],
            [s * 3.98, 0.42 + y * 0.26, z * 0.26],
          ],
          far ? 0.07 : 0.045,
          far ? 3 : 5,
        )
      }
    }
    b.kind = KIND.plain
  }).name = 'arms'
  return root
}

const PAINT = ['#ffcf3f', '#4fb0d8', '#f2f0ea', '#e2563f', '#6fbf8a']
/** A car that is late, with its lamps on. */
export const traffic =
  (n = 0) =>
  (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    joint(root, 0, 0, 0, (b) => {
      const from = b.pos.length
      car(
        b,
        far,
        PAINT[n % PAINT.length],
        (['sedan', 'beetle', 'van', 'fifties', 'pickup'] as const)[n % 5],
      )
      b.rework(from, (v) => v.set(-v.x * 1.18, v.y * 1.18, -v.z * 1.18))
      // Every make has a nose of its own: the lamps sit where it ends.
      const { raw } = b.pos
      let nose = 0
      for (let i = from; i < b.pos.length; i += 3) {
        if (Math.abs(raw[i + 1] - 0.88) > 0.3) continue
        if (Math.abs(Math.abs(raw[i]) - 0.76) > 0.34) continue
        nose = Math.min(nose, raw[i + 2])
      }
      b.glow = 1
      for (const s of [-1, 1])
        ball(
          b,
          '#fff6d8',
          s * 0.72,
          0.86,
          nose + 0.1,
          0.2,
          0.2,
          far ? 6 : 12,
          6,
        )
      b.glow = 0
    })
    return root
  }

/** An orange and cream city bus. It stops for nobody. */
export function bus(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 8 : 22
  const TAN = '#ff8a2e'
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    shell(b, far, [
      [0.36, 1.2, -3.6, 3.6, 0.5, '#8a3a1c'],
      [0.5, 1.3, -3.72, 3.72, 0.56, TAN],
      [1.3, 1.33, -3.78, 3.76, 0.58, TAN],
      [1.32, 1.35, -3.8, 3.78, 0.58, '#e2472d'],
      [1.48, 1.35, -3.8, 3.78, 0.58, CREAM],
      [1.72, 1.33, -3.76, 3.76, 0.58, CREAM],
      [1.74, 1.24, -3.68, 3.68, 0.54, DUSK],
    ])
    b.kind = KIND.glass
    b.glow = 0.42
    shell(b, far, [
      [1.72, 1.27, -3.7, 3.7, 0.54, '#ffe6ac'],
      [2.78, 1.21, -3.5, 3.62, 0.52, '#ffe6ac'],
    ])
    b.glow = 0
    b.kind = KIND.gloss
    shell(b, far, [
      [2.72, 1.24, -3.55, 3.64, 0.54, '#c96a1e'],
      [2.76, 1.3, -3.62, 3.7, 0.56, TAN],
      [2.96, 1.28, -3.58, 3.68, 0.56, CREAM],
      [3.18, 1.12, -3.36, 3.5, 0.52, CREAM],
      [3.27, 0.7, -2.9, 3.1, 0.4, CREAM],
      [3.3, 0.05, -2.3, 2.5, 0.05, CREAM],
    ])
    b.box(CREAM, 0, 3.24, 0.1, 0.3, 0.1, 5)
    // Window posts, and the driver's wide screen.
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++)
        b.box(TAN, s * 1.255, 2.25, -2.9 + i * 1.18, 0.07, 1.06, 0.13)
    b.box(TAN, 0, 2.25, -3.62, 0.1, 1.06, 0.1)
    if (!far) {
      // Mirrors like ears, wipers, and a bumper that has met people.
      b.kind = KIND.steel
      for (const s of [-1, 1]) {
        pipe(
          b,
          '#3a3d4a',
          [
            [s * 1.2, 2.7, -3.5],
            [s * 1.6, 2.75, -3.8],
            [s * 1.66, 2.4, -3.86],
          ],
          0.035,
          6,
        )
        b.box('#3a3d4a', s * 1.68, 2.1, -3.86, 0.1, 0.5, 0.28)
        b.box(BLACK, s * 0.55, 2, -3.8, 0.5, 0.03, 0.03, { z: s * 0.4 })
      }
      b.box('#c9ced6', 0, 0.58, -3.86, 2.3, 0.2, 0.18)
      b.kind = KIND.plain
      // Passengers lean out of the windows: this is their stop.
      for (let i = 0; i < 5; i++)
        for (const s of [-1, 1])
          if (hash(i * 3 + s) > 0.3) {
            const from = b.pos.length
            person(
              b,
              s * 1.14,
              0.95,
              -2.3 + i * 1.18,
              i * 7 + s,
              undefined,
              1,
              (s * Math.PI) / 2,
            )
            // Whatever is below the sill stays indoors.
            b.rework(from, (v) => {
              if (v.y < 1.76) v.x = s * Math.min(1.1, Math.abs(v.x))
            })
          }
    }
    for (const z of [-2.3, 2.3])
      for (const s of [-1, 1]) {
        b.kind = KIND.rubber
        b.tube(BLACK, s * 1.02, 0.5, z, 0.5, s * 1.36, 0.5, z, 0.5, n)
        b.kind = KIND.steel
        b.tube('#d9dde3', s * 1.3, 0.5, z, 0.3, s * 1.39, 0.5, z, 0.24, n)
      }
    b.kind = KIND.plain
    b.glow = 1
    for (const s of [-1, 1]) {
      ball(b, '#fff6d8', s * 0.86, 0.98, -3.72, 0.24, 0.24, n, 8)
      b.box('#ff3a2a', s * 0.9, 1.05, 3.76, 0.36, 0.2, 0.08)
    }
    b.box('#ffcf4a', 0, 2.88, -3.66, 1.7, 0.26, 0.06)
    b.box('#ffcf4a', 0, 2.88, 3.72, 1.7, 0.26, 0.06)
    b.glow = 0
  })
  return root
}

/** A spark that eats its way along a cable. */
export function fuse(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 5 : 9
  joint(root, 0, 0.6, 0, (b) => {
    b.glow = 1
    b.shade = 2.4
    ball(b, '#fff6d0', 0, 0, 0, 0.42, 0.42, 12, 8)
    for (let i = 0; i < n * 3; i++) {
      const y = 1 - (2 * (i + 0.5)) / (n * 3)
      const w = Math.sqrt(1 - y * y)
      const a = i * 2.39996
      const r = 0.9 + hash(i) * 0.7
      const [x, z] = [Math.cos(a) * w, Math.sin(a) * w]
      b.tube(
        i % 2 ? '#ffcf4a' : '#ff7a2e',
        x * 0.3,
        y * 0.3,
        z * 0.3,
        0.1,
        x * r,
        y * r,
        z * r,
        0.01,
        4,
      )
    }
    b.shade = 1
    b.glow = 0
  }).name = 'star'
  return root
}

/** A flat shape laid round a barrel whose radius at each height is known. */
function wrapped(
  b: Bag,
  color: string,
  pts: readonly (readonly [number, number])[],
  y0: number,
  r: (y: number) => number,
) {
  const c = ink(color)
  const at = (x: number, y: number) => {
    const k = r(y0 + y)
    const a = x / k
    return b.put(
      Math.sin(a) * k,
      y0 + y,
      Math.cos(a) * k,
      Math.sin(a),
      0,
      Math.cos(a),
      0,
      c,
    )
  }
  const mid = at(
    pts.reduce((m, p) => m + p[0], 0) / pts.length,
    pts.reduce((m, p) => m + p[1], 0) / pts.length,
  )
  const rim = pts.map(([x, y]) => at(x, y))
  rim.forEach((v, i) => b.tri(mid, v, rim[(i + 1) % rim.length]))
}

/** A barrel of rice wine in its coat of straw, tied with rope. */
function barrel(r: number, h: number) {
  const b = new Bag()
  const wide = (y: number) =>
    r * (0.8 + 0.18 * Math.sin(Math.PI * Math.min(1, Math.max(0, y / h))))
  b.kind = KIND.straw
  lathe(
    b,
    '#f4e9cf',
    0,
    0,
    0,
    [
      ...Array.from({ length: 9 }, (_, i): [number, number] => [
        wide((i / 8) * h),
        (i / 8) * h,
      ]),
      [wide(h) * 0.86, h + 0.06],
    ],
    30,
  )
  b.kind = KIND.wood
  b.tube(
    '#d9b47a',
    0,
    h - 0.06,
    0,
    wide(h) * 0.86,
    0,
    h + 0.02,
    0,
    wide(h) * 0.86,
    30,
  )
  b.kind = KIND.straw
  const loop = (y: number, k: number) =>
    pipe(
      b,
      '#c79b4e',
      Array.from({ length: 31 }, (_, i) => {
        const a = (i / 30) * Math.PI * 2
        return [Math.sin(a) * wide(y), y, Math.cos(a) * wide(y)] as const
      }),
      k,
      7,
    )
  for (const y of [0.1, 0.13 * h, 0.87 * h, h - 0.04]) loop(y, 0.045)
  // Rope runs up and down it, and is tied on top.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52
    pipe(
      b,
      '#c79b4e',
      Array.from({ length: 9 }, (_, k) => {
        const y = (k / 8) * h
        return [Math.sin(a) * wide(y), y, Math.cos(a) * wide(y)] as const
      }),
      0.032,
      6,
    )
  }
  b.kind = KIND.fabric
  b.lump(RED, 0, h + 0.08, 0, 0.2, 0.1, 0.2, 4, 2)
  b.kind = KIND.plain
  const disc = (k: number) =>
    Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2
      return [Math.cos(a) * k, Math.sin(a) * k] as const
    })
  // Its brand: a flower in a red sun, seen from both sides.
  const skin = (out: number) => (y: number) => wide(y) + out
  const from = b.pos.length
  for (const back of [false, true]) {
    const start = back ? b.pos.length : from
    wrapped(b, '#26386a', disc(0.5), h * 0.52, skin(0.012))
    wrapped(b, '#e2342a', disc(0.44), h * 0.52, skin(0.018))
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.PI / 2
      wrapped(
        b,
        '#fff6e6',
        disc(0.13).map(([x, y]) => [
          x + Math.cos(a) * 0.19,
          y + Math.sin(a) * 0.19,
        ]),
        h * 0.52,
        skin(0.024),
      )
    }
    wrapped(b, GOLD, disc(0.075), h * 0.52, skin(0.03))
    if (back) b.rework(start, (v) => v.set(-v.x, v.y, -v.z))
  }
  return b
}

/** Two parcels, taped and labelled, that nobody was at home for. */
function parcel(r: number, h: number) {
  const b = new Bag()
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    tall: number,
    turn: number,
    tone: string,
  ) => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const on = (
      color: string,
      px: number,
      py: number,
      pz: number,
      pw: number,
      ph: number,
      pd: number,
    ) =>
      b.box(
        color,
        x + px * cos + pz * sin,
        y + py,
        z - px * sin + pz * cos,
        pw,
        ph,
        pd,
        { y: turn },
      )
    b.kind = KIND.cardboard
    on(tone, 0, tall / 2, 0, w, tall, w)
    b.kind = KIND.tape
    on('#e8d9b4', 0, tall / 2, 0, w * 0.16, tall + 0.02, w + 0.02)
    b.kind = KIND.plain
    for (const s of [-1, 1]) {
      const z1 = s * (w / 2 + 0.012)
      on(PAPER, -w * 0.27, tall * 0.62, z1, w * 0.34, tall * 0.3, 0.02)
      for (const k of [0.68, 0.6, 0.53])
        on('#39405a', -w * 0.27, tall * k, z1 * 1.008, w * 0.26, 0.03, 0.02)
      // This way up, as if anybody cared.
      for (const e of [0.2, 0.34]) {
        on(RED, w * e, tall * 0.26, z1, 0.045, tall * 0.2, 0.02)
        for (const t of [-1, 1])
          b.box(
            RED,
            x + (w * e + t * 0.045) * cos + z1 * sin,
            y + tall * 0.34,
            z - (w * e + t * 0.045) * sin + z1 * cos,
            0.045,
            0.16,
            0.02,
            { y: turn, z: t * 0.8 },
          )
      }
    }
  }
  box(0, 0, 0, r * 1.72, h * 0.56, 0.08, '#c99a63')
  box(0.08, h * 0.56, -0.04, r * 1.2, h * 0.42, -0.3, '#d8ad76')
  return b
}

/** One leaf of a paper door: a wooden frame, paper, and part of a picture. */
export function shoji(c: GpCrate): Bag | undefined {
  if (c.look === 'barrel') return barrel(c.r ?? 0.85, (c.tall ?? 1.8) - 0.2)
  if (c.look === 'parcel') return parcel(c.r ?? 0.85, c.tall ?? 1.8)
  if (!c.look?.startsWith('door')) return undefined
  const b = new Bag()
  const r = c.r ?? 1.6
  const h = c.tall ?? 5
  const wide = r * 2.04
  b.glow = 0.22
  b.box('#fff3d2', 0, h / 2, 0, wide - 0.1, h, 0.07)
  b.glow = 0.14
  const door = c.look.slice(4)
  if (door === '548') {
    // The rising sun, once on every leaf.
    const disc = (color: string, y: number, k: number, d: number) =>
      plate(
        b,
        color,
        Array.from({ length: 28 }, (_, i) => {
          const a = (i / 28) * Math.PI * 2
          return [Math.cos(a) * k, y + Math.sin(a) * k] as const
        }),
        -d,
        d,
      )
    disc('#ff5a3c', 3.3, 1.05, 0.05)
    for (const [y, k] of [
      [1.1, 0.5],
      [1.5, 0.36],
    ])
      for (const s of [-1, 1])
        b.box(GOLD, s * 0.5, y, 0, 1.3 * k * 2, 0.12, 0.12)
  } else if (door === '572') {
    // A cat looks over a wall.
    for (const s of [-1, 1]) {
      plate(
        b,
        '#2f2a3c',
        [
          [s * 0.9, 3.5],
          [s * 0.95, 4.3],
          [s * 0.3, 3.8],
        ],
        -0.05,
        0.05,
      )
      ball(b, '#ffd24a', s * 0.42, 3.05, 0, 0.26, 0.3, 14, 8)
    }
    plate(
      b,
      '#2f2a3c',
      Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2
        return [Math.cos(a) * 1.05, 2.9 + Math.sin(a) * 0.95] as const
      }),
      -0.045,
      0.045,
    )
    b.box('#e2472d', 0, 1.2, 0, wide - 0.2, 1.4, 0.1)
  } else if (door === '486' || door === '661' || door === '723') {
    const oval = (x: number, y: number, k: number, ky = k) =>
      Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * Math.PI * 2
        return [x + Math.cos(a) * k, y + Math.sin(a) * ky] as const
      })
    if (door === '486') {
      // The skin of a drum: three commas in a ring.
      plate(b, '#8f2f22', oval(0, 2.7, 1.3), -0.045, 0.045)
      plate(b, '#fff0d0', oval(0, 2.7, 1.1), -0.055, 0.055)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2
        plate(
          b,
          '#26386a',
          oval(Math.cos(a) * 0.52, 2.7 + Math.sin(a) * 0.52, 0.36),
          -0.065,
          0.065,
        )
        plate(
          b,
          '#26386a',
          [
            ...Array.from({ length: 12 }, (_, k) => {
              const t = a + (k / 11) * 1.75
              return [Math.cos(t) * 0.9, 2.7 + Math.sin(t) * 0.9] as const
            }),
            ...Array.from({ length: 12 }, (_, k) => {
              const t = a + ((11 - k) / 11) * 1.75
              const q = 0.9 - 0.62 * (1 - (11 - k) / 11) ** 0.7
              return [Math.cos(t) * q, 2.7 + Math.sin(t) * q] as const
            }),
          ],
          -0.064,
          0.064,
        )
      }
    } else if (door === '661') {
      // Coins of gold rain on the cats.
      for (const [x, y, k] of [
        [-0.6, 4.2, 0.4],
        [0.7, 3.5, 0.5],
        [-0.5, 2.5, 0.55],
        [0.6, 1.6, 0.42],
        [-0.7, 1, 0.36],
      ]) {
        plate(b, '#b8701a', oval(x, y, k, k * 1.35), -0.045, 0.045)
        plate(b, GOLD, oval(x, y, k * 0.84, k * 1.16), -0.055, 0.055)
        plate(b, '#e09a2a', oval(x, y, k * 0.3, k * 0.5), -0.062, 0.062)
      }
    } else {
      // Bamboo, as thick as an arm.
      for (const [x, w, tone] of [
        [-0.9, 0.3, '#4f8a46'],
        [0.1, 0.38, '#6fa84f'],
        [1, 0.26, '#3f7a4a'],
      ] as const)
        for (let k = 0; k < 4; k++)
          b.box(tone, x, 0.75 + k * 1.28, 0, w, 1.2, 0.11)
      for (const [x, y, a] of [
        [-0.45, 3.4, 0.7],
        [0.6, 2.4, 2.3],
        [0.55, 4.2, 0.5],
        [-0.4, 1.6, 2.5],
      ])
        for (const d of [-0.35, 0.2])
          plate(
            b,
            '#8cc466',
            oval(0, 0, 0.5, 0.12).map(
              ([u, v]) =>
                [
                  x + u * Math.cos(a + d) - v * Math.sin(a + d),
                  y + u * Math.sin(a + d) + v * Math.cos(a + d),
                ] as const,
            ),
            -0.06,
            0.06,
          )
    }
  } else {
    // Waves, and more waves.
    for (let row = 0; row < 3; row++)
      for (const [k, color] of [
        [0.8, '#26386a'],
        [0.56, '#fff3dc'],
        [0.34, '#3f8fc0'],
      ] as const)
        plate(
          b,
          color,
          Array.from({ length: 15 }, (_, i) => {
            const a = (i / 14) * Math.PI
            return [
              (row % 2 ? 0.8 : -0.8) * 0 + Math.cos(a) * k * 1.7,
              0.5 + row * 0.9 + Math.sin(a) * k,
            ] as const
          }),
          -0.05 - (0.8 - k) * 0.05 - (2 - row) * 0.02,
          0.05 + (0.8 - k) * 0.05 + (2 - row) * 0.02,
        )
  }
  b.glow = 0
  b.kind = KIND.wood
  for (const x of [-1, 1])
    b.box('#4a3226', x * (wide / 2 - 0.08), h / 2, 0, 0.16, h, 0.2)
  for (const y of [0.1, h - 0.1]) b.box('#4a3226', 0, y, 0, wide, 0.2, 0.2)
  for (const x of [-0.33, 0.33])
    b.box('#5b4336', x * wide * 0.5, h / 2, 0, 0.06, h, 0.13)
  for (let y = 1; y < h - 0.4; y += 1)
    b.box('#5b4336', 0, y, 0, wide - 0.2, 0.06, 0.13)
  b.kind = KIND.plain
  return b
}

/** Slats of the maki belt, with a roll of rice painted on some. */
export const BELT = 13
export function belt(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < BELT; i++)
    joint(root, 0, 0, 0, (b) => {
      b.kind = KIND.gloss
      b.box(i % 2 ? '#33304a' : '#3d3a58', 0, 0.03, 0, 4.9, 0.05, 3.7)
      b.kind = KIND.plain
      if (i % 2) {
        // An arrow of light.
        b.glow = 0.9
        for (const s of [-1, 1])
          b.box('#ffb52e', s * 0.62, 0.07, 0, 1.7, 0.04, 0.42, { y: s * -0.6 })
        b.glow = 0
        return
      }
      for (const x of [-1.3, 1.3]) {
        const n = far ? 8 : 22
        b.tube('#1f3a35', x, 0.05, 0, 0.98, x, 0.09, 0, 0.98, n)
        b.tube(PAPER, x, 0.09, 0, 0.84, x, 0.11, 0, 0.84, n)
        b.tube(
          ['#ff8a4f', '#ffd23f', '#6fbf5a'][(i / 2) % 3],
          x,
          0.11,
          0,
          0.36,
          x,
          0.13,
          0,
          0.36,
          n,
        )
      }
    }).name = `slat${i}`
  return root
}

export type Maker = (far: boolean) => T.Group
