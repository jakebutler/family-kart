import * as T from 'three'
import type { Bag } from '../../mesh'
import { hash, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe, pipe, plate } from '../../shapes'
import { lantern, origami } from './draw'
import { person, puppet } from './festival'
import { CREAM, DEEP, DUSK, GOLD, INK, PAPER, PATINA, RED } from './palette'

// Models that move. They look along -z, and +x is their right.

const BLACK = '#2a2030'

/** Round eyes and a smile on a flat side. `side` is the way along x. */
function face(
  b: Bag,
  side: number,
  x: number,
  y: number,
  z: number,
  k = 1,
  lips = BLACK,
) {
  for (const s of [-1, 1]) {
    b.box(BLACK, side * x, y, z + s * 0.42 * k, 0.08, 0.34 * k, 0.24 * k)
    b.box(
      PAPER,
      side * (x + 0.03),
      y + 0.09 * k,
      z + s * 0.4 * k,
      0.06,
      0.11 * k,
      0.1 * k,
    )
    b.box('#ff8fa8', side * x, y - 0.24 * k, z + s * 0.7 * k, 0.07, 0.14, 0.26)
    b.box(lips, side * x, y - 0.24 * k, z + s * 0.12 * k, 0.07, 0.08, 0.2 * k, {
      x: s * -0.5,
    })
  }
}

/** A phoenix of beaten gold that has just landed on a knob at `y`. */
function phoenix(b: Bag, far: boolean, y: number) {
  const n = far ? 5 : 12
  b.kind = KIND.gloss
  b.glow = 0.16
  ball(b, GOLD, 0, y + 0.42, 0.02, 0.23, 0.3, n + 4, n)
  // Neck, head and a beak that looks where the shrine goes.
  pipe(
    b,
    GOLD,
    [
      [0, y + 0.5, -0.08],
      [0, y + 0.78, -0.26],
      [0, y + 1.02, -0.2],
      [0, y + 1.16, -0.3],
    ],
    (u) => 0.15 - u * 0.075,
    n,
  )
  ball(b, GOLD, 0, y + 1.2, -0.32, 0.1, 0.1, n, n)
  pipe(
    b,
    '#ff8a2e',
    [
      [0, y + 1.2, -0.38],
      [0, y + 1.15, -0.55],
    ],
    (u) => 0.05 * (1 - u) + 0.004,
    n,
  )
  for (let i = 0; i < 3; i++)
    pipe(
      b,
      RED,
      [
        [0, y + 1.27, -0.3 + i * 0.05],
        [0, y + 1.44 - i * 0.03, -0.24 + i * 0.13],
      ],
      (u) => 0.026 * (1 - u) + 0.008,
      far ? 4 : 7,
    )
  // Wings: quills side by side, the longest on top.
  const quills = far ? 4 : 8
  for (const s of [-1, 1])
    for (let i = 0; i < quills; i++) {
      const u = i / (quills - 1)
      const long = 1.35 - u * 0.62
      const up = 1.15 - u * 1.05
      pipe(
        b,
        i % 2 ? '#ffe08a' : GOLD,
        [
          [s * 0.14, y + 0.6 - u * 0.12, -0.05 + u * 0.12],
          [s * long * 0.42, y + 0.6 + up * 0.62, 0.02 + u * 0.18],
          [s * long * 0.86, y + 0.55 + up * 0.98, 0.12 + u * 0.3],
        ],
        (k) => 0.075 * Math.sin(Math.min(1, k * 1.15 + 0.18) * 2.7) + 0.012,
        far ? 4 : 8,
      )
    }
  // Tail plumes that curl, each with an eye of blue enamel.
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.32
    const end = [Math.sin(a) * 1.05, y + 1.5 - Math.abs(a) * 0.6, 0.86] as const
    pipe(
      b,
      GOLD,
      [
        [Math.sin(a) * 0.1, y + 0.4, 0.16],
        [Math.sin(a) * 0.45, y + 0.62, 0.62],
        [Math.sin(a) * 0.8, y + 1.12, 0.98],
        [...end],
      ],
      (u) => 0.05 + Math.sin(u * 3) * 0.03,
      far ? 4 : 8,
    )
    if (!far) {
      ball(b, GOLD, end[0], end[1], end[2], 0.13, 0.15, 12, 8)
      ball(b, '#3fa9d8', end[0], end[1], end[2] + 0.07, 0.075, 0.09, 10, 7)
    }
  }
  b.glow = 0
  b.kind = KIND.plain
}

/** A golden shrine on the shoulders of eight friends. */
export function shrine(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    for (const x of [-0.8, 0.8]) {
      b.tube('#5b3226', x, 1.62, -2.75, 0.13, x, 1.62, 2.75, 0.13, far ? 6 : 16)
      for (const z of [-2.75, 2.75])
        ball(b, GOLD, x, 1.62, z, 0.18, 0.18, far ? 6 : 16, far ? 4 : 10)
    }
    // A floor in three steps, with a fence of gold round it.
    b.box(BLACK, 0, 1.8, 0, 1.9, 0.14, 1.9)
    b.box(RED, 0, 1.92, 0, 2.04, 0.1, 2.04)
    b.box(GOLD, 0, 2.01, 0, 2.16, 0.08, 2.16)
    if (!far)
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const q = (i - 3) * 0.33
          for (const [x, z] of [
            [q, s * 1],
            [s * 1, q],
          ]) {
            b.tube(RED, x, 2.05, z, 0.028, x, 2.3, z, 0.028, 6)
            ball(b, GOLD, x, 2.33, z, 0.045, 0.045, 8, 5)
          }
        }
    for (const x of [-0.7, 0.7])
      for (const z of [-0.7, 0.7]) {
        b.tube(RED, x, 2.05, z, 0.085, x, 3.15, z, 0.085, far ? 5 : 14)
        b.box(GOLD, x, 2.12, z, 0.24, 0.12, 0.24)
        b.box(GOLD, x, 3.02, z, 0.24, 0.1, 0.24)
      }
    // Paper doors with a light behind them, and gilded frames.
    b.kind = KIND.plain
    b.glow = 0.4
    b.box('#ffd98a', 0, 2.58, 0, 1.06, 0.96, 1.06)
    b.glow = 0
    b.kind = KIND.gloss
    if (!far)
      for (const s of [-1, 1])
        for (const k of [-0.36, 0, 0.36]) {
          b.box(GOLD, k, 2.58, s * 0.54, 0.05, 0.98, 0.03)
          b.box(GOLD, s * 0.54, 2.58, k, 0.03, 0.98, 0.05)
          b.box(GOLD, 0, 2.58 + k, s * 0.54, 1.06, 0.04, 0.03)
          b.box(GOLD, s * 0.54, 2.58 + k, 0, 0.03, 0.04, 1.06)
        }
    // The roof: a bell curve of black lacquer whose corners turn up.
    const line: [number, number][] = [
      [1.86, 0.1],
      [1.88, 0.2],
      [1.42, 0.32],
      [1.02, 0.5],
      [0.7, 0.76],
      [0.46, 1.06],
      [0.3, 1.36],
    ]
    lathe(b, (j) => (j === 0 ? GOLD : BLACK), 0, 3.1, 0, line, 4, Math.PI / 4)
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2
      const [cx, cz] = [Math.cos(a), Math.sin(a)]
      pipe(
        b,
        GOLD,
        [
          [cx * 0.3, 4.5, cz * 0.3],
          [cx * 0.72, 3.92, cz * 0.72],
          [cx * 1.42, 3.47, cz * 1.42],
          [cx * 1.95, 3.42, cz * 1.95],
          [cx * 2.2, 3.62, cz * 2.2],
          [cx * 2.14, 3.86, cz * 2.14],
        ],
        (u) => 0.075 - u * 0.04,
        far ? 4 : 9,
      )
      // A bell and a purple tassel at each corner.
      ball(b, GOLD, cx * 1.86, 3.04, cz * 1.86, 0.11, 0.13, far ? 5 : 12, 7)
      if (far) continue
      b.kind = KIND.fabric
      b.tube(
        '#7b3fa0',
        cx * 1.86,
        2.92,
        cz * 1.86,
        0.05,
        cx * 1.86,
        2.55,
        cz * 1.86,
        0.1,
        10,
      )
      // A rope as thick as an arm, from the knob to the poles.
      pipe(
        b,
        '#c93f2c',
        [
          [cx * 0.3, 4.42, cz * 0.3],
          [cx * 1.5, 3.62, cz * 1.5],
          [cx * 1.72, 2.9, cz * 1.72],
          [cx * 1.12, 1.72, cz * 1.12],
        ],
        0.055,
        8,
      )
      b.kind = KIND.gloss
      // The crest of the family on every side of the roof.
      const q = (i * Math.PI) / 2
      const [ux, uz] = [Math.cos(q), Math.sin(q)]
      ball(b, GOLD, ux * 0.66, 3.74, uz * 0.66, 0.2, 0.2, 14, 9)
    }
    ball(b, GOLD, 0, 4.56, 0, 0.32, 0.2, far ? 7 : 18, far ? 5 : 10)
    b.kind = KIND.plain
    phoenix(b, far, 4.62)
  }).name = 'house'
  for (const s of [-1, 1])
    joint(root, s * 1.15, 0, 0, (b) => {
      for (const z of far ? [-1.9, 1.9] : [-2.2, -1.1, 1.1, 2.2])
        person(
          b,
          0,
          0,
          z,
          z + s * 3,
          z > 0 ? RED : INK,
          s * z > 0 ? 1 : 0,
          Math.PI,
        )
    }).name = s < 0 ? 'left' : 'right'
  return root
}

/** A drum that lies on its back: drive onto it and fly. */
export function bounceDrum(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 10 : 18
  joint(root, 0, 0, 0, (b) => {
    lathe(
      b,
      (j) => (j === 1 ? GOLD : '#a33322'),
      0,
      0,
      0,
      [
        [1.9, 0],
        [2.15, 0.18],
        [2.15, 0.3],
        [2, 0.44],
      ],
      n,
    )
    lathe(
      b,
      '#fff0d0',
      0,
      0.44,
      0,
      [
        [2, 0],
        [0, 0.05],
      ],
      n,
    )
    b.glow = 0.5
    // Arrows on the skin say which way it throws you.
    for (const z of [-0.6, 0.5])
      for (const s of [-1, 1])
        b.box('#ff5a2e', s * 0.42, 0.5, z, 1.15, 0.06, 0.36, { y: s * 0.65 })
    b.glow = 0
    if (!far)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        b.box(
          GOLD,
          Math.cos(a) * 2.12,
          0.3,
          Math.sin(a) * 2.12,
          0.16,
          0.16,
          0.16,
        )
      }
  }).name = 'drum'
  return root
}

/** A striped awning that lies across the roofs and throws karts on. */
export function awning(far: boolean) {
  const root = joint(null, 0, 0, 0, (b) => {
    for (const x of [-3.2, 3.2])
      for (const z of [-1.9, 1.9]) b.box(GOLD, x, 0.2, z, 0.24, 0.8, 0.24)
  })
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 4 : 8
    for (let i = 0; i < n; i++) {
      const x = -3.2 + ((i + 0.5) * 6.4) / n
      b.box(i % 2 ? PAPER : RED, x, 0.36, 0, 6.4 / n, 0.16, 3.6)
      if (!far)
        b.tube(
          i % 2 ? PAPER : RED,
          x - 3.2 / n,
          0.34,
          1.84,
          0.34,
          x + 3.2 / n,
          0.34,
          1.84,
          0.34,
          6,
        )
    }
  }).name = 'cloth'
  return root
}

/** Drummers with their backs to the crowd, as at a real festival. */
export function drummers(
  spots: readonly { x: number; y: number; z: number; yaw: number; k: number }[],
) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    spots.forEach((p, i) => {
      const coat = ['#26386a', RED, '#2f7f76'][i % 3]
      const skin = ['#f2c79c', '#c98f63', '#e2b48a'][i % 3]
      const one = joint(root, p.x, p.y, p.z)
      one.rotation.y = -p.yaw
      one.scale.setScalar(p.k)
      puppet(
        one,
        far,
        {
          skin,
          top: coat,
          pants: PAPER,
          size: 1.2,
          seed: i * 3 + 2,
          cut: i % 3 === 1 ? 'tail' : 'short',
          shirt: 'plain',
          legs: 'long',
          belly: 1.12,
        },
        (b) => {
          b.kind = KIND.wood
          b.tube('#f0d9b0', 0, -0.52, 0.12, 0.024, 0, -0.5, -0.62, 0.034, 8)
          b.kind = KIND.plain
        },
      )
      // A twisted band round the head, and the crest on the back of the coat.
      joint(one, 0, 0, 0, (b) => {
        b.tube(PAPER, 0, 1.95, 0, 0.176, 0, 2.02, 0, 0.17, far ? 8 : 20)
        if (far) return
        ball(b, PAPER, 0.06, 1.99, -0.17, 0.05, 0.04, 8, 5)
        b.kind = KIND.fabric
        b.tube(PAPER, 0, 1.46, 0.17, 0.15, 0, 1.46, 0.2, 0.14, 20)
        b.box(coat, 0, 1.46, 0.205, 0.13, 0.13, 0.02, { z: Math.PI / 4 })
        b.kind = KIND.plain
      })
    })
    return root
  }
}

/** Paper cranes that circle the spire. */
export function cranes(count: number) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    for (let i = 0; i < count; i++) {
      const tone = [PAPER, '#ff9fbe', GOLD, '#89cde9'][i % 4]
      const one = joint(root, 0, 0, 0)
      const turned = joint(one, 0, 0, 0)
      turned.rotation.y = Math.PI
      joint(turned, 0, 0, 0, (b) => origami(b, far, 2, tone, '#ffd9e6', 'body'))
      for (const s of [-1, 1])
        joint(turned, 0, 1.3, 0, (b) => {
          b.place(0, -1.3, 0)
          origami(b, far, 2, tone, '#ffd9e6', s < 0 ? 'left' : 'right')
        }).name = s < 0 ? 'wingL' : 'wingR'
    }
    return root
  }
}

/** Lanterns that float up into the last night. */
export function skyLanterns(count: number) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    for (let i = 0; i < count; i++)
      joint(root, 0, 0, 0, (b) => {
        // Bright enough to shine by themselves in the dark.
        b.shade = 3.4
        b.glow = 0.5
        lathe(
          b,
          ['#ffb03a', '#ff8a3a', '#ffd27a'][i % 3],
          0,
          0,
          0,
          [
            [0.62, 0],
            [0.95, 0.9],
            [0.9, 1.7],
            [0, 2.05],
          ],
          far ? 5 : 8,
        )
        b.glow = 1
        b.box('#fff3c0', 0, 0.02, 0, 0.5, 0.12, 0.5)
        b.glow = 0
        b.shade = 1
      })
    return root
  }
}

/** Turns the wings of a flock. */
export function beat(root: T.Object3D, t: number, rate: number, wide: number) {
  root.children.forEach((one, i) => {
    const w = Math.sin(t * rate + i * 1.3) * wide + 0.15
    const l = one.getObjectByName('wingL')
    const r = one.getObjectByName('wingR')
    if (l) l.rotation.z = -w
    if (r) r.rotation.z = w
  })
}

/** Height and width of one leaf of the great paper doors. */
const LEAF = { w: 3.86, h: 6.5 }

/**
 * Three pairs of paper doors across the road. Closed, each makes a picture:
 * the rising sun, a cat that wakes, a wave. Leaves are named `d0l0` and so on,
 * from left to right.
 */
export function paperDoors(
  sites: readonly { x: number; y: number; z: number; yaw: number }[],
) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    sites.forEach((site, d) => {
      const frame = joint(root, site.x, site.y, site.z)
      frame.rotation.y = -site.yaw
      for (let i = 0; i < 4; i++) {
        const mid = (i - 1.5) * LEAF.w
        // The outer leaves run on a track of their own.
        const z = i === 0 || i === 3 ? 0.14 : -0.14
        joint(frame, mid, LEAF.h / 2 + 0.06, z, (b) => {
          b.glow = 0.2
          b.box('#fff3d2', 0, 0, 0, LEAF.w - 0.1, LEAF.h, 0.08)
          b.glow = 0.16
          // Parts of the picture that fall on this leaf, seen from both sides.
          const disc = (
            c: string,
            x: number,
            y: number,
            r: number,
            lift = 0,
            ry = r,
          ) => {
            const n = far ? 12 : 26
            const pts: [number, number][] = []
            for (let k = 0; k < n; k++) {
              const a = (k / n) * Math.PI * 2
              pts.push([
                Math.max(-1.86, Math.min(1.86, x + Math.cos(a) * r - mid)),
                Math.max(-3.1, Math.min(3.1, y + Math.sin(a) * ry)),
              ])
            }
            const wide = pts.map((q) => q[0])
            if (Math.max(...wide) - Math.min(...wide) < 0.05) return
            plate(b, c, pts, -0.06 - lift, 0.06 + lift)
          }
          if (d === 0) {
            disc('#ff5a3c', 0, 0.3, 2.3)
            for (const [x, y, r] of [
              [-5.4, -2.2, 1.5],
              [-3, -2.9, 1.7],
              [3.2, -2.7, 1.7],
              [5.9, -2, 1.5],
              [-6, 2.2, 0.8],
              [5, 2.3, 0.9],
            ])
              disc(GOLD, x, y, r, 0.01, r * 0.62)
          } else if (d === 1) {
            // Mochi sleeps right across the doors.
            disc('#ffc2d2', 0, 0, 9)
            disc('#fffaf2', 0, -1.2, 5, 0.01, 3.6)
            for (const s of [-1, 1]) {
              disc('#ffffff', s * 3.3, 2, 1.1, 0.012, 1.4)
              disc('#ff8fa8', s * 1.9 * 2, -1.5, 0.8, 0.02, 0.5)
              disc('#2a2030', s * 1.93, -0.3, 0.95, 0.02, 0.22)
              for (const y of [-1, -1.6])
                disc('#2a2030', s * 4.6, y - 0.1, 0.9, 0.024, 0.07)
            }
            disc('#ff6f8f', 0, -1.15, 0.4, 0.024, 0.28)
            disc(RED, 0, -3.2, 3.4, 0.02, 0.5)
          } else {
            for (let k = 0; k < 7; k++) {
              const x = -7.2 + k * 2.4
              const y = -2.6 + Math.sin(k * 1.3 + 0.6) * 0.5
              disc('#2f6fb0', x, y, 2, 0, 1.8)
              disc('#fffaf2', x, y + 0.1, 1.5, 0.01, 1.35)
              disc('#4fa3d8', x, y - 0.1, 1.05, 0.016, 0.95)
            }
            disc('#ff9dbd', 3.6, 1.6, 1.1)
            disc(INK, 0, 1.3, 0.01)
          }
          b.glow = 0
          for (const x of [-1, 1])
            b.box('#3a2a24', x * (LEAF.w / 2 - 0.09), 0, 0, 0.18, LEAF.h, 0.24)
          for (const y of [-1, 1])
            b.box('#3a2a24', 0, y * (LEAF.h / 2 - 0.1), 0, LEAF.w, 0.2, 0.24)
          if (!far)
            for (const x of [-0.62, 0.62])
              b.box('#5b4336', x, 0, 0, 0.07, LEAF.h, 0.2)
          // A brass pull, where hands would go.
          const pull = i % 2 ? -1 : 1
          b.tube(GOLD, pull * 1.5, 0, -0.16, 0.2, pull * 1.5, 0, 0.16, 0.2, 8)
        }).name = `d${d}l${i}`
      }
    })
    return root
  }
}
/** How far leaf `i` has moved to the right at `open`, 0 to 1. */
export const slide = (i: number, open: number) =>
  [-7.7, -11.5, 11.5, 7.7][i] * 0.5 * open * (i === 0 || i === 3 ? 1 : 1.34)

/** Paper kites with bold faces, each with a tail that ripples. */
export function kites(count: number) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    for (let i = 0; i < count; i++) {
      const back = ['#ffffff', '#ffcf4a', '#58c0e8', '#ff8fb4', '#ffffff'][
        i % 5
      ]
      const mark = [RED, '#5f3a94', '#ffffff', '#ffffff', INK][i % 5]
      const one = joint(root, 0, 0, 0, (b) => {
        const six = (k: number): [number, number][] => [
          [0, 1.9 * k],
          [1.35 * k, 1 * k],
          [1.35 * k, -1 * k],
          [0, -1.9 * k],
          [-1.35 * k, -1 * k],
          [-1.35 * k, 1 * k],
        ]
        b.glow = 0.22
        plate(b, mark, six(1.08), -0.03, 0.03)
        plate(b, back, six(1), -0.05, 0.05)
        const disc = (c: string, x: number, y: number, r: number) =>
          plate(
            b,
            c,
            Array.from({ length: far ? 8 : 14 }, (_, k) => {
              const a = (k / (far ? 8 : 14)) * Math.PI * 2
              return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const
            }),
            -0.08,
            0.08,
          )
        if (i % 5 === 0) disc(mark, 0, 0, 0.82)
        else if (i % 5 === 1) {
          // A face that means business.
          for (const s of [-1, 1]) {
            disc('#ffffff', s * 0.56, 0.36, 0.36)
            b.box('#2a2030', s * 0.5, 0.34, 0, 0.26, 0.26, 0.2)
            b.box('#2a2030', s * 0.58, 0.82, 0, 0.8, 0.2, 0.2, { z: s * 0.4 })
          }
          b.box(RED, 0, -0.55, 0, 1.2, 0.42, 0.2)
          b.box('#ffffff', 0, -0.5, 0, 0.96, 0.14, 0.24)
        } else if (i % 5 === 2) {
          // Mount Fuji under a white cap.
          b.box(INK, 0, -0.45, 0, 1.9, 0.5, 0.18)
          b.box(INK, 0, 0, 0, 1.2, 0.5, 0.18)
          b.box('#ffffff', 0, 0.42, 0, 0.62, 0.4, 0.2)
        } else if (i % 5 === 3) {
          // Mochi, who had himself painted.
          for (const s of [-1, 1]) {
            plate(
              b,
              '#ffffff',
              [
                [s * 0.3, 0.66],
                [s * 0.96, 1.22],
                [s * 1.02, 0.36],
              ],
              -0.07,
              0.07,
            )
            disc('#2a2030', s * 0.4, 0.1, 0.13)
            for (const k of [-1, 0, 1])
              b.box('#2a2030', s * 0.98, -0.2 + k * 0.16, 0, 0.44, 0.04, 0.24, {
                z: s * k * 0.25,
              })
          }
          disc('#ffffff', 0, 0, 0.92)
          for (const s of [-1, 1]) {
            b.tube(
              '#2a2030',
              s * 0.4,
              0.12,
              -0.12,
              0.13,
              s * 0.4,
              0.12,
              0.12,
              0.13,
              12,
            )
            b.tube(
              '#ff8fb4',
              s * 0.6,
              -0.2,
              -0.11,
              0.15,
              s * 0.6,
              -0.2,
              0.11,
              0.15,
              12,
            )
            b.box('#2a2030', s * 0.11, -0.28, 0, 0.24, 0.05, 0.24, {
              z: -s * 0.5,
            })
          }
          b.tube('#ff5a7a', 0, -0.12, -0.13, 0.09, 0, -0.12, 0.13, 0.09, 10)
        } else {
          // A rising sun with rays from edge to edge.
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2
            const long = 0.92 / Math.max(Math.abs(Math.cos(a)), 0.62)
            b.box(
              RED,
              Math.cos(a) * long * 0.62,
              Math.sin(a) * long * 0.62,
              0,
              long * 0.86,
              0.2,
              0.16,
              { z: a },
            )
          }
          disc('#ffcf4a', 0, 0, 0.62)
          b.tube(RED, 0, 0, -0.1, 0.44, 0, 0, 0.1, 0.44, far ? 8 : 20)
        }
        // Spars of bamboo, a little longer than the paper.
        b.kind = KIND.wood
        b.tube('#c9a05a', 0, -2.15, 0.12, 0.04, 0, 2.15, 0.12, 0.04, 5)
        b.tube('#c9a05a', -1.5, 1, 0.12, 0.035, 1.5, 1, 0.12, 0.035, 5)
        b.kind = KIND.plain
        b.glow = 0
      })
      one.name = `kite${i}`
      let on = one
      for (let k = 0; k < 3; k++) {
        on = joint(on, 0, k ? -1.5 : -1.8, 0, (b) => {
          b.glow = 0.2
          for (const s of [-1, 1])
            b.box(k % 2 ? back : mark, s * 0.36, -0.75, 0, 0.16, 1.5, 0.05)
          // A bow at every joint.
          for (const s of [-1, 1])
            plate(
              b,
              k % 2 ? mark : '#ffcf4a',
              [
                [0, -1.4],
                [s * 0.62, -1.12],
                [s * 0.7, -1.4],
                [s * 0.62, -1.68],
              ],
              -0.06,
              0.06,
            )
          b.glow = 0
        })
        on.name = `tail${k}`
      }
    }
    return root
  }
}
