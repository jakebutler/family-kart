import * as T from 'three'
import { type Clay, type Hue, limb, type Triple } from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import { type Bag, ink, KIND } from '../../mesh'
import { ball, hoop } from '../../shapes'
import { joint } from '../../rig'
import { bar, BUTTER, CORAL, CREAM, CYAN, PINK, TURQ } from './kit'
import { WHEEL } from './pike'
import { strokes } from './strokes'

/** What stands, rolls and flips on the pinball table. */

const TAU = Math.PI * 2
const paint = (c: Clay, flakes = 0.4) => c.as(MAT.paint, 1, 0, flakes)
const chrome = (c: Clay) => c.as(MAT.metal, 0.97)
const rubber = (c: Clay) => c.as(MAT.rubber, 0.4)
const light = (c: Clay, bright = 0.8) => c.as(MAT.glow, bright)
/** Colours brighter than paint, for lamps. */
const hot = (c: string, k = 1.7) => new T.Color(c).multiplyScalar(k)

/** Letters that lie flat and are read by whoever looks along -z. */
function flat(
  c: Clay,
  tone: Hue,
  text: string,
  x: number,
  y: number,
  z: number,
  high: number,
  r: number,
) {
  for (const line of strokes(text))
    for (let i = 0; i + 1 < line.length; i++) {
      const at = (k: number): Triple => [
        x + line[k][0] * high,
        y,
        z - line[k][1] * high,
      ]
      c.rod(tone, at(i), at(i + 1), r, r, 6)
    }
}

/**
 * Joints: ring, which slams down, cap, which jumps, with a head that naps or
 * woke, and flash.
 */
export function bumper() {
  const red = '#ee2f5b'
  const root = limb(null, 0, 0, 0, (c) => {
    paint(c).lathe([CREAM, CREAM, red, red, CREAM], 0, 0, 0, [
      [1.86, 0],
      [1.9, 0.1],
      [1.8, 0.24],
      [1.36, 0.42],
      [1.1, 0.46],
    ])
    light(c, 0.55).lathe(['#ffd884', '#fff0bd', '#ffd884'], 0, 0, 0, [
      [1.02, 0.4],
      [1.1, 0.9],
      [1.02, 1.62],
    ])
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU
      const [x, z] = [Math.cos(a) * 1.13, Math.sin(a) * 1.13]
      chrome(c).rod('#e9f0f7', [x, 0.4, z], [x, 1.66, z], 0.05)
    }
  })
  limb(root, 0, 1.02, 0, (c) => {
    chrome(c).hoop('#f2f7fc', 0, 0, 0, 1.5, 0.13)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.4
      const [x, z] = [Math.cos(a) * 1.42, Math.sin(a) * 1.42]
      chrome(c).rod('#dfe7ef', [x, 0, z], [x * 0.86, 0.66, z * 0.86], 0.05)
    }
  }).name = 'ring'
  const cap = limb(root, 0, 1.66, 0, (c) => {
    paint(c).lathe(['#c81f47', red, CREAM, CREAM], 0, 0, 0, [
      [1.2, 0],
      [1.86, 0.06],
      [2, 0.2],
      [1.94, 0.34],
      [1.7, 0.42],
    ])
    paint(c).dome(red, 0, 0.4, 0, 1.72, 0.34, 1.72)
    // Twelve rays on top.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      const [u, v] = [Math.cos(a), Math.sin(a)]
      paint(c, 0).skin(
        CREAM,
        [0.8, 1.05, 1.3, 1.5, 1.64].map((r, k) => [
          u * r,
          0.405 + 0.34 * Math.sqrt(Math.max(0, 1 - (r / 1.72) ** 2)),
          v * r,
          [0.2, 0.17, 0.12, 0.06, 0.008][k],
          0.022,
        ]),
        { across: [-v, 0, u], sides: 8 },
      )
    }
    paint(c).lathe('#20204a', 0, 0.68, 0, [
      [0.98, 0],
      [0.98, 0.08],
      [0.9, 0.12],
      [0, 0.12],
    ])
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      light(c).ball(
        hot(i % 2 ? '#ffd23c' : '#ffffff'),
        Math.cos(a) * 1.92,
        0.2,
        Math.sin(a) * 1.92,
        0.12,
      )
    }
  })
  cap.name = 'cap'
  // A cat looks over the edge of the cap at whoever comes. She sleeps, until
  // somebody runs into her.
  const head = limb(cap, 0, 0.98, 0.5, (c) => {
    paint(c, 0).lathe(['#5d3f2c', '#6f4c35', '#6f4c35'], 0, 0, 0, [
      [0, -0.14],
      [1.16, -0.1],
      [1.3, 0],
      [1.16, 0.12],
      [0, 0.24],
    ])
  })
  head.name = 'head'
  head.rotation.x = 0.96
  limb(head, 0, 0, 0, (c) => {
    const p = paint(c, 0)
    const pads = (
      tone: string,
      x: number,
      z: number,
      w: number,
      h: number,
      y = 0.2,
    ) => p.dome(tone, x, y, z, w, 0.13, h)
    for (const s of [-1, 1]) {
      // Ears, and what is pink in them.
      p.skin(
        '#5d3f2c',
        [
          [s * 0.72, 0.02, -0.8, 0.46, 0.13],
          [s * 0.86, 0.02, -1.24, 0.27, 0.11],
          [s * 0.96, 0.02, -1.62, 0.05, 0.05],
        ],
        { across: [1, 0, 0], sides: 10 },
      )
      p.skin(
        '#ffa6b8',
        [
          [s * 0.75, 0.12, -0.94, 0.24, 0.05],
          [s * 0.85, 0.12, -1.2, 0.15, 0.05],
          [s * 0.92, 0.1, -1.42, 0.03, 0.03],
        ],
        { across: [1, 0, 0], sides: 8 },
      )
      pads('#fff6ea', s * 0.25, 0.42, 0.36, 0.28, 0.22)
      for (const k of [0, 1])
        p.rod(
          '#2c1f1b',
          [s * 1.16, 0.12, 0.06 + k * 0.3],
          [s * 0.74, 0.24, 0.02 + k * 0.24],
          0.055,
          0.02,
          6,
        )
      for (const k of [-1, 1])
        p.rod(
          '#fffdf6',
          [s * 0.5, 0.32, 0.4 + k * 0.05],
          [s * 1.5, 0.3, 0.42 + k * 0.2],
          0.022,
          0.012,
          5,
        )
    }
    for (const x of [-0.24, 0, 0.24])
      p.rod(
        '#2c1f1b',
        [x, 0.17, -1.08 + Math.abs(x) * 0.3],
        [x * 0.8, 0.27, -0.6],
        0.06,
        0.02,
        6,
      )
    pads('#ff7d98', 0, 0.2, 0.17, 0.12, 0.3)
  })
  const eyes = (name: string, make: (c: Clay, s: number) => void) =>
    (limb(head, 0, 0, 0, (c) => {
      for (const s of [-1, 1]) make(c, s)
    }).name = name)
  eyes('nap', (c, s) => {
    const at = (i: number): Triple => {
      const a = (i / 6) * Math.PI
      return [s * 0.52 - Math.cos(a) * 0.27, 0.3, -0.2 + Math.sin(a) * 0.15]
    }
    for (let i = 0; i < 6; i++)
      paint(c, 0).rod('#20140f', at(i), at(i + 1), 0.05, 0.05, 6)
  })
  eyes('woke', (c, s) => {
    light(c, 1).dome(
      hot('#d8ff5a', 1.5),
      s * 0.52,
      0.21,
      -0.22,
      0.37,
      0.17,
      0.37,
    )
    paint(c, 0).dome('#140d0b', s * 0.52, 0.34, -0.22, 0.13, 0.09, 0.27)
    if (s > 0) paint(c, 0).dome('#a3203c', 0, 0.26, 0.6, 0.24, 0.08, 0.2)
  })
  limb(root, 0, 1.2, 0, (c) => {
    light(c, 0.9).lathe(hot('#ffd98a', 1.15), 0, 0, 0, [
      [1.14, -0.7],
      [1.3, -0.3],
      [1.3, 0.2],
      [1.14, 0.42],
    ])
  }).name = 'flash'
  return root
}

/** A corner of a slingshot: rounded, for a band that runs round it. */
const SLING: readonly [number, number][] = [
  [0.95, -2.5],
  [0.95, 2.5],
  [-1.5, 0.9],
  [-1.5, -0.9],
]
/** The way round posts of radius `r` at those corners. */
function around(pts: readonly [number, number][], r: number, n = 7) {
  const out: [number, number][] = []
  pts.forEach(([x, z], i) => {
    const a = pts[(i + pts.length - 1) % pts.length]
    const b = pts[(i + 1) % pts.length]
    const from = Math.atan2(-(x - a[0]), z - a[1])
    let to = Math.atan2(-(b[0] - x), b[1] - z)
    while (to > from) to -= TAU
    while (to < from - Math.PI) to += TAU
    for (let k = 0; k <= n; k++) {
      const t = from + ((to - from) * k) / n
      out.push([x + Math.cos(t) * r, z + Math.sin(t) * r])
    }
  })
  return out
}

/** Joints: band, which snaps out toward +x, and flash. */
export function sling() {
  const root = limb(null, 0, 0, 0, (c) => {
    for (const [x, z] of SLING) {
      chrome(c).lathe('#dfe7ef', x, 0, z, [
        [0.34, 0],
        [0.3, 0.12],
        [0.18, 0.2],
        [0.18, 1.5],
      ])
      rubber(c).lathe('#ffffff', x, 0.44, z, [
        [0.2, 0],
        [0.36, 0.06],
        [0.36, 0.4],
        [0.2, 0.46],
      ])
    }
    const lid = around(SLING, 0.46)
    const flatten = (pts: readonly [number, number][]) =>
      pts.flatMap(([x, z]) => [x, -z])
    const top = c.at(0, 1.62, 0, { x: -Math.PI / 2 })
    paint(top, 0).plate('#ff4fa0', 0, 0, 0, flatten(lid), 0.14)
    const inside = lid.map(([x, z]) => [x * 0.84, z * 0.86] as [number, number])
    paint(top, 0).plate('#3a1f8f', 0, 0, 0.1, flatten(inside), 0.1)
    // Lightning.
    light(top, 0.7).plate(
      hot('#ffe04a', 1.35),
      0,
      0,
      0.18,
      [
        -0.5, 1.7, 0.45, 1.5, 0.1, 0.4, 0.62, 0.5, -0.5, -1.8, -0.16, -0.36,
        -0.8, -0.26,
      ],
      0.08,
    )
    for (const [x, z] of SLING)
      chrome(c).ball('#f3f8fd', x, 1.76, z, 0.2, 0.14, 0.2)
    light(c, 0.7).ball(hot('#ff7ac0', 1.2), -0.3, 0.7, 0, 0.5, 0.4, 0.9)
  })
  const loop = around(SLING, 0.4)
  rubberBand(limb(root, 0, 0, 0), loop, '#ffffff').name = 'band'
  limb(root, 0, 0, 0, (c) => {
    light(c, 1).rod(
      hot('#fff6c8', 2),
      [1.35, 0.7, -2.4],
      [1.35, 0.7, 2.4],
      0.16,
    )
  }).name = 'flash'
  return root
}

function rubberBand(
  part: T.Object3D,
  loop: readonly [number, number][],
  tone: Hue,
) {
  const c = limb(part, 0, 0, 0, (pen) => {
    const p = rubber(pen)
    for (const y of [0.52, 0.82])
      for (let i = 0; i < loop.length; i++) {
        const [a, b] = [loop[i], loop[(i + 1) % loop.length]]
        p.rod(tone, [a[0], y, a[1]], [b[0], y, b[1]], 0.13, 0.13, 8)
      }
  })
  void c
  return part
}

/** The outline of a flipper from above: a big round end at +z, a small at -z. */
function drop(len: number, r0: number, r1: number, grow: number, n = 12) {
  const [z0, z1] = [len / 2 - r0, r1 - len / 2]
  const tilt = Math.asin((r0 - r1) / (z0 - z1))
  const out: [number, number][] = []
  for (let i = 0; i <= n; i++) {
    const a = -tilt + ((Math.PI + tilt * 2) * i) / n
    out.push([Math.cos(a) * (r0 + grow), z0 + Math.sin(a) * (r0 + grow)])
  }
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + tilt + ((Math.PI - tilt * 2) * i) / n
    out.push([Math.cos(a) * (r1 + grow), z1 + Math.sin(a) * (r1 + grow)])
  }
  return out
}

/** A flipper with a rubber sleeve and a star over its pin. */
export function flipper(len: number, tone: string) {
  const [r0, r1] = [0.95, 0.5]
  return limb(null, 0, 0, 0, (c) => {
    const ring = (y: number, grow: number): Triple[] => {
      const list = drop(len, r0, r1, grow).map(([x, z]): Triple => [x, y, z])
      return [...list, list[0]]
    }
    const slab = (
      pen: Clay,
      hue: Hue,
      rows: readonly [y: number, grow: number][],
    ) => {
      pen.loft(
        hue,
        rows.map(([y, g]) => ring(y, g)),
        true,
      )
      const [y, g] = rows[rows.length - 1]
      const lid = drop(len, r0, r1, g).flatMap(([x, z]) => [x, -z])
      pen.at(0, y - 0.02, 0, { x: -Math.PI / 2 }).plate(hue, 0, 0, 0, lid, 0.04)
    }
    slab(paint(c), CREAM, [
      [0.1, -0.14],
      [0.18, -0.02],
      [1.14, -0.02],
      [1.26, -0.12],
    ])
    // The sleeve, with a groove along its middle.
    rubber(c).loft(
      tone,
      [
        ring(0.3, -0.04),
        ring(0.36, 0.13),
        ring(0.58, 0.17),
        ring(0.68, 0.1),
        ring(0.78, 0.17),
        ring(1, 0.13),
        ring(1.06, -0.04),
      ],
      true,
    )
    const stripe = drop(len, r0, r1, -0.3).flatMap(([x, z]) => [x, -z])
    paint(c)
      .at(0, 1.27, 0, { x: -Math.PI / 2 })
      .plate(tone, 0, 0, 0, stripe, 0.03)
    const pin = len / 2 - r0
    chrome(c).lathe('#f0f5fa', 0, 1.2, pin, [
      [0.56, 0],
      [0.56, 0.2],
      [0.46, 0.28],
      [0.2, 0.32],
      [0, 0.32],
    ])
    const star = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU
      const r = i % 2 ? 0.17 : 0.4
      return [Math.sin(a) * r, Math.cos(a) * r]
    }).flat()
    light(c)
      .at(0, 1.55, pin, { x: -Math.PI / 2 })
      .plate(hot('#ffd23c', 1.3), 0, 0, 0, star, 0.06)
    for (let k = 0; k < 3; k++) {
      const z = pin - 1.7 - k * ((len - 3.4) / 3)
      light(c).ball(hot('#fff2c0', 1.4), 0, 1.3, z, 0.15, 0.08, 0.2)
    }
  })
}

/** Joint: ball. Polished until you can see yourself in it. */
export function pinball() {
  const root = limb(null, 0, 0, 0)
  limb(root, 0, 1.9, 0, (c) => {
    chrome(c).ball('#f4f8fc', 0, 0, 0, 1.9)
    // Something to see it roll by.
    for (const s of [-1, 1])
      chrome(c).hoop('#8fa0b2', s * 1.78, 0, 0, 0.62, 0.035, {
        z: Math.PI / 2,
      })
    c.as(MAT.metal, 0.5).hoop('#93a2b3', 0, 0, 0, 1.895, 0.022, {
      x: Math.PI / 2,
    })
  }).name = 'ball'
  return root
}

/** Joint: board. A bull's-eye that never stands still. */
export function target() {
  const root = limb(null, 0, 0, 0, (c) => {
    c.as(MAT.metal, 0.6).soft('#59637d', 0, 0.2, 0, 2.2, 0.3, 1.2, 0.12)
    for (const x of [-0.8, 0.8])
      for (const z of [-0.5, 0.5])
        c.as(MAT.rubber, 0.4).disc('#20253a', x, 0.2, z, 0.24, 0.2, 'x', 0.05)
  })
  limb(root, 0, 0.3, 0, (c) => {
    // Springs hold it up.
    for (const x of [-0.5, 0.5]) {
      const coil: [number, number, number, number][] = []
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * TAU * 4
        coil.push([
          x + Math.cos(a) * 0.17,
          i * 0.0165,
          Math.sin(a) * 0.17,
          0.05,
        ])
      }
      chrome(c).skin('#e6edf5', coil, { sides: 6, steps: 40 })
    }
    const y = 2.1
    paint(c, 0).disc('#fff3dc', 0, y, 0, 1.55, 0.34, 'z', 0.12)
    for (const [i, tone] of ['#ee2f3f', CREAM, '#ee2f3f', CREAM].entries())
      for (const s of [-1, 1])
        paint(c, 0).disc(
          tone,
          0,
          y,
          s * (0.18 + i * 0.03),
          1.34 - i * 0.3,
          0.06,
          'z',
          0.02,
        )
    for (const s of [-1, 1])
      light(c).disc(hot('#ffd23c', 1.4), 0, y, s * 0.32, 0.3, 0.08, 'z', 0.03)
  }).name = 'board'
  return root
}

/** Joints: coil, which is drawn back and let go, and knob. Its axis is z. */
export function plunger(far: boolean) {
  const R = 11.4
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.chrome
    const turns = 6
    const n = far ? 60 : 150
    let old: Triple | null = null
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU * turns
      const p: Triple = [Math.cos(a) * R, Math.sin(a) * R, -(i / n) * 16]
      // What lies below the road nobody sees.
      if (old && (p[1] > -2.4 || old[1] > -2.4))
        b.tube('#eaf1f8', ...old, 0.46, ...p, 0.46, far ? 5 : 12, false)
      old = p
    }
  }).name = 'coil'
  joint(root, 0, 0, 0, (b) => {
    hoop(b, '#ee2f5b', 0, 0, 0, R, 0.95, 0.8, far ? 24 : 60)
    b.rework(0, (v) => v.set(v.z, v.y, v.x))
    b.glow = 1
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI
      ball(
        b,
        i % 2 ? '#ffe7a6' : CYAN,
        Math.cos(a) * R,
        Math.sin(a) * R,
        1,
        0.3,
        0.3,
        far ? 6 : 12,
        far ? 4 : 8,
      )
    }
    b.glow = 0
  }).name = 'plate'
  return root
}

/** Digits on seven wheels, called w0 to w6 from the left. Fronts face +z. */
export const REEL = { r: 4.6, wide: 2.5 }
export function reels(far: boolean) {
  const { r, wide } = REEL
  const root = joint(null, 0, 0, 0, (b) => {
    b.kind = KIND.chrome
    // Bars between the windows, and a frame of chrome.
    for (let i = 0; i <= 7; i++)
      b.box('#eaf1f8', (i - 3.5) * (wide + 0.24), 0, r - 0.2, 0.24, 4.6, 1)
    for (const y of [-2.25, 2.25])
      b.box('#eaf1f8', 0, y, r - 0.2, 7 * (wide + 0.24) + 0.7, 0.34, 1.2)
  })
  for (let k = 0; k < 7; k++) {
    const wheel = joint(root, (k - 3) * (wide + 0.24), 0, 0, (b) => {
      const n = far ? 24 : 60
      const face = ink(k > 4 ? '#e2304f' : '#fff6e4')
      const dark = ink(k > 4 ? '#fff6e4' : '#1a1626')
      const at = (a: number, x: number, lift: number, c: T.Color) =>
        b.vert(x, Math.sin(a) * (r + lift), Math.cos(a) * (r + lift), c)
      b.kind = KIND.plain
      b.glow = 0.4
      for (let i = 0; i < n; i++) {
        const [u, v] = [(i / n) * TAU, ((i + 1) / n) * TAU]
        b.quad(
          at(u, -wide / 2, 0, face),
          at(u, wide / 2, 0, face),
          at(v, -wide / 2, 0, face),
          at(v, wide / 2, 0, face),
        )
      }
      // Each digit is 2.2 high and wound on to the wheel.
      for (let d = 0; d < 10; d++) {
        const mid = (d / 10) * TAU
        for (const line of strokes(String(d)))
          for (let i = 0; i + 1 < line.length; i++) {
            const [[x0, y0], [x1, y1]] = [line[i], line[i + 1]]
            const len = Math.hypot(x1 - x0, y1 - y0) || 1
            const [ox, oy] = [-(y1 - y0) / len, (x1 - x0) / len]
            const spot = (x: number, y: number, s: number) =>
              at(
                mid + ((y + oy * s * 0.075) * 2.1) / r,
                (x + ox * s * 0.075) * 2.1,
                0.03,
                dark,
              )
            const v = [
              spot(x0, y0, -1),
              spot(x0, y0, 1),
              spot(x1, y1, -1),
              spot(x1, y1, 1),
            ]
            b.quad(v[0], v[2], v[1], v[3])
          }
      }
      b.glow = 0
    })
    wheel.name = `w${k}`
  }
  return root
}

/** The big wheel, hub at 0, axle along z. Joints: rim, a, b and c0 to c15. */
export function ferris(far: boolean) {
  const { r } = WHEEL
  const n = 16
  const root = joint(null, 0, 0, 0)
  const at = (k: number, q: number, z: number): [number, number, number] => {
    const a = (k / n) * TAU
    return [Math.cos(a) * q, Math.sin(a) * q, z]
  }
  const wheel = joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.metal
    for (const z of [-1.8, 1.8]) {
      const from = b.pos.length
      hoop(b, CREAM, z, 0, 0, r, 0.5, 0.34, far ? 20 : 64)
      if (!far) hoop(b, TURQ, z, 0, 0, r * 0.62, 0.34, 0.26, 48)
      b.rework(from, (v) => v.set(v.z, v.y, v.x))
      for (let k = 0; k < n; k += far ? 2 : 1)
        bar(
          b,
          k % 2 ? CREAM : '#ffffff',
          at(k, 1.2, z * 0.7),
          at(k, r, z),
          0.15,
          6,
        )
    }
    if (!far)
      for (let k = 0; k < n; k++)
        bar(b, CORAL, at(k, r, -1.8), at(k, r, 1.8), 0.2, 6)
    b.kind = KIND.plain
    b.glow = 1
    for (let k = 0; k < n; k++)
      for (const z of [-1, 1])
        bar(
          b,
          [PINK, CYAN, BUTTER, '#b26bff'][k % 4],
          at(k, 3.4, z * 1.35),
          at(k, r * 0.94, z * 1.95),
          0.12,
          far ? 3 : 6,
        )
    b.glow = 0
  })
  wheel.name = 'rim'
  for (const k of [0, 1])
    joint(wheel, 0, 0, 0, (b) => {
      b.glow = 1
      const count = far ? 12 : 32
      for (let i = 0; i < count; i++) {
        const a = ((i * 2 + k) / (count * 2)) * TAU
        for (const z of [-2.1, 2.1])
          ball(
            b,
            k ? '#ffd23c' : '#ff4fa0',
            Math.cos(a) * (r + 0.4),
            Math.sin(a) * (r + 0.4),
            z,
            0.36,
            0.36,
            far ? 5 : 10,
            far ? 3 : 6,
          )
      }
      b.glow = 0
    }).name = k ? 'b' : 'a'
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i, r, 0)
    joint(root, x, y, 0, (b) => cabin(b, far, i)).name = `c${i}`
  }
  return root
}

/** It hangs from 0. */
function cabin(b: Bag, far: boolean, i: number) {
  const c = [CORAL, TURQ, BUTTER, '#ff9ec2', '#8a6fd0'][i % 5]
  b.kind = KIND.gloss
  const sides = far ? 7 : 18
  b.tube(c, 0, -3.2, 0, 1.1, 0, -2.5, 0, 1.5, sides)
  b.tube(CREAM, 0, -2.5, 0, 1.56, 0, -2.3, 0, 1.56, sides)
  b.cone(c, 0, -0.9, 0, 1.75, 0.8, sides)
  b.kind = KIND.chrome
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.6
    const [x, z] = [Math.cos(a) * 1.4, Math.sin(a) * 1.4]
    b.tube('#e6edf5', x, -2.4, z, 0.06, x, -0.8, z, 0.06, 5, false)
  }
  b.tube('#e6edf5', 0, -0.4, 0, 0.12, 0, 0.1, 0, 0.12, 6)
  b.kind = KIND.plain
  if (far) return
  for (const x of [-0.5, 0.5]) {
    const skin = ['#f3d2b0', '#c48a62', '#8d5a3c'][(i + (x > 0 ? 1 : 0)) % 3]
    ball(b, skin, x, -1.75, 0, 0.26, 0.29, 12, 8)
    b.lump(
      ['#4a2f20', '#d9a441', '#22202a'][(i * 2) % 3],
      x,
      -1.62,
      0.04,
      0.28,
      0.2,
      0.28,
      i,
      1,
    )
    b.kind = KIND.fabric
    b.lump(
      [PINK, '#5a8fd8', BUTTER][(i + (x > 0 ? 2 : 0)) % 3],
      x,
      -2.3,
      0,
      0.34,
      0.4,
      0.28,
      i,
      1,
    )
    b.kind = KIND.plain
  }
}
