// Everybody and everything in Lindsay that moves: fruit, animals, the band.
import * as T from 'three'
import type { Role } from '../../cast'
import { part } from '../../cast'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import { folk, type Folk } from './folk'
import { letters } from './letters'
import { TOWER } from './models'
import { CREAM, INK, LEAF, ORANGE, PEEL, RED, WHITE } from './place'
import { duck } from './works'

export const TAU = Math.PI * 2

/** Models are built with their front at +z. This turns them to face the way they go. */
export function body(root: T.Object3D, y = 0) {
  const g = joint(root, 0, y, 0)
  g.rotation.y = Math.PI
  return g
}

/** An orange with a dimpled peel, a stalk and a leaf. */
export function orange(b: Bag, far: boolean, r: number) {
  const n = far ? 8 : 16
  // A little light of its own, so that the last lap does not hide it.
  b.glow = 0.12
  ball(
    b,
    (ring, k) =>
      (ring * 5 + k * 3) % 7 < 2
        ? PEEL
        : (ring + k) % 5 === 0
          ? '#ff9b34'
          : ORANGE,
    0,
    0,
    0,
    r,
    r * 0.96,
    n,
    far ? 6 : 10,
  )
  b.tube('#6b7f35', 0, r * 0.92, 0, r * 0.13, 0, r * 1.12, 0, r * 0.08, 6)
  leaf(b, r * 0.05, r * 1.02, 0, r * 0.75, 0.5)
}

export function leaf(
  b: Bag,
  x: number,
  y: number,
  z: number,
  len: number,
  up: number,
) {
  const c = ink(LEAF)
  const light = ink('#74b84c')
  const w = len * 0.3
  const at = (u: number, side: number, lift: number, tone: T.Color) =>
    b.vert(
      x + u * len,
      y + Math.sin(u * 2.6) * len * up * 0.6 + lift,
      z + side * w,
      tone,
    )
  const root = at(0, 0, 0, c)
  const mid = [
    at(0.5, -1, 0.02, c),
    at(0.5, 0, -0.04 * len, light),
    at(0.5, 1, 0.02, c),
  ]
  const tip = at(1, 0, 0, light)
  for (const [i, j, k] of [
    [root, mid[1], mid[0]],
    [root, mid[2], mid[1]],
    [mid[0], mid[1], tip],
    [mid[1], mid[2], tip],
  ]) {
    b.tri(i, j, k)
    b.tri(i, k, j)
  }
}

/** The face of the water tower. `awake` on the night that it runs away. */
export function face(b: Bag, far: boolean, r: number, awake: boolean) {
  const on = (a: number, h: number, out: number, draw: (b: Bag) => void) => {
    const from = b.pos.length
    draw(b)
    b.rework(from, (v) => {
      // Lift to the skin, then swing round to its place.
      const e = new T.Euler(-h, a, 0, 'YXZ')
      v.z += r * out
      v.applyEuler(e)
    })
  }
  for (const s of [-1, 1]) {
    on(s * 0.33, 0.2, 0.93, () =>
      ball(
        b,
        WHITE,
        0,
        0,
        0,
        r * 0.17,
        r * (awake ? 0.22 : 0.19),
        far ? 7 : 12,
        far ? 4 : 7,
      ),
    )
    on(s * 0.3, awake ? 0.24 : 0.17, 1.06, () =>
      ball(
        b,
        INK,
        0,
        0,
        0,
        r * (awake ? 0.075 : 0.09),
        undefined,
        far ? 6 : 10,
        5,
      ),
    )
    on(s * 0.33, awake ? 0.56 : 0.47, 0.99, () =>
      b.box('#a8441c', 0, 0, 0, r * 0.3, r * 0.06, r * 0.07, {
        z: s * (awake ? 0.35 : -0.16),
      }),
    )
    on(s * 0.62, -0.1, 0.985, () =>
      ball(b, '#ff6a4a', 0, 0, 0, r * 0.12, r * 0.09, 8, 4),
    )
  }
  const n = far ? 5 : 11
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n
    const a = (u - 0.5) * (awake ? 0.8 : 0.86)
    const dip = Math.sin(u * Math.PI)
    if (awake)
      on(a, -0.2 - dip * 0.1, 0.985, () =>
        b.box(
          '#7a1f16',
          0,
          -dip * r * 0.08,
          0,
          (r * 0.9) / n,
          r * (0.08 + dip * 0.24),
          r * 0.05,
        ),
      )
    else
      on(a, -0.14 - dip * 0.2, 0.99, () =>
        b.box('#7a1f16', 0, 0, 0, r * 0.1, r * 0.06, r * 0.05, {
          z: (u - 0.5) * 1.5,
        }),
      )
  }
  if (awake && !far)
    on(0, -0.2, 1.0, () =>
      b.box(WHITE, 0, r * 0.02, 0, r * 0.42, r * 0.07, r * 0.05),
    )
}

/** Asleep on its legs, with the name of the town. */
export function crown(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    orange(b, far, TOWER.r)
    face(b, far, TOWER.r, false)
  }).name = 'fruit'
  return root
}

export function runaway(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 3.7, 0, (b) => {
    const from = b.pos.length
    orange(b, far, 3.7)
    face(b, far, 3.7, true)
    // It looks ahead, down the road.
    b.rework(from, (v) => v.set(-v.x, v.y, -v.z))
  }).name = 'fruit'
  return root
}

/** Eyes and a wide open mouth, on the side that comes at you. */
export function scream(b: Bag, far: boolean, r: number, round = true) {
  const from = b.pos.length
  b.glow = 0.14
  for (const s of [-1, 1]) {
    ball(
      b,
      WHITE,
      s * r * 0.3,
      r * 0.3,
      r * 0.86,
      r * 0.23,
      r * 0.29,
      far ? 7 : 12,
      far ? 4 : 7,
    )
    ball(
      b,
      INK,
      s * r * 0.27,
      r * 0.3,
      r * 1.07,
      r * 0.09,
      r * 0.11,
      far ? 5 : 9,
      5,
    )
    b.box(
      '#a8441c',
      s * r * 0.34,
      r * 0.68,
      r * 0.84,
      r * 0.42,
      r * 0.09,
      r * 0.12,
      { z: s * -0.42 },
    )
  }
  ball(
    b,
    '#7a1f16',
    0,
    -r * 0.24,
    r * 0.86,
    r * (round ? 0.25 : 0.32),
    r * (round ? 0.27 : 0.18),
    far ? 7 : 12,
    far ? 4 : 7,
  )
  if (!far) {
    ball(b, '#ff6a4a', 0, -r * 0.36, r * 0.98, r * 0.15, r * 0.11, 9, 5)
    b.box(WHITE, 0, -r * 0.06, r * 1.03, r * 0.24, r * 0.07, r * 0.06)
  }
  b.glow = 0
  b.rework(from, (v) => v.set(-v.x, v.y, -v.z))
}

/**
 * The star of the hill: the fruit rolls, but the face stays upright and stares
 * at whoever is in its way.
 */
export const monster = (r: number, round: boolean) => (far: boolean) => {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, r, 0, (b) => {
    orange(b, far, r)
    // Mud and a bruise or two show how fast it turns.
    if (!far)
      for (let i = 0; i < 7; i++) {
        const [a, h] = [i * 2.4, Math.sin(i * 1.7) * 0.7]
        const w = Math.sqrt(1 - h * h) * r * 0.96
        ball(
          b,
          i % 2 ? '#c9551a' : '#a87038',
          Math.cos(a) * w,
          h * r * 0.93,
          Math.sin(a) * w,
          r * 0.17,
          r * 0.12,
          6,
          3,
        )
      }
  }).name = 'fruit'
  joint(root, 0, r, 0, (b) => scream(b, far, r, round)).name = 'face'
  return root
}

export const tumble: Role['play'] = (o, p, f) => {
  part(o, 'fruit').rotation.x = -p.turn
  const g = part(o, 'face')
  g.rotation.z = Math.sin(f.t * 5 + p.s * 0.1) * 0.12
  g.rotation.x = Math.sin(f.t * 7) * 0.07
}

export const rolling =
  (r: number, draw: (b: Bag, far: boolean) => void) => (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    joint(root, 0, r, 0, (b) => draw(b, far)).name = 'fruit'
    return root
  }

export function tire(b: Bag, far: boolean) {
  const n = far ? 9 : 16
  hoop(b, '#2d3340', 0, 0, 0, 1.3, 0.5, 0.9, n)
  hoop(b, '#d8dee2', 0, 0, 0, 0.82, 0.2, 0.6, n)
  if (!far)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      b.box(
        '#1d2230',
        0,
        Math.sin(a) * 1.3,
        Math.cos(a) * 1.3,
        0.92,
        0.18,
        0.2,
        { x: -a },
      )
    }
}

export function greenOlive(b: Bag, far: boolean) {
  const n = far ? 8 : 14
  const from = b.pos.length
  b.glow = 0.14
  ball(
    b,
    (r, k) => ((k + r) % 6 === 0 ? '#a2b542' : '#86a032'),
    0,
    0,
    0,
    2.3,
    3,
    n,
    far ? 6 : 9,
  )
  ball(b, '#e0452f', 0, 2.75, 0, 0.95, 0.6, n, 5)
  b.glow = 0
  // Its long way lies across the road, so that it rolls.
  b.rework(from, (v) => v.set(v.y, -v.x, v.z))
}

/** Rolls by the distance covered. */
export const spin: Role['play'] = (o, p) => {
  part(o, 'fruit').rotation.x = -p.turn
}

/** Bristles in three colours on a turning pole. */
export function brush(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0.75, 0, (b) => {
    const tones = ['#2f9fd0', '#ffd24a', '#ef6f9a', '#46b06a']
    const n = far ? 4 : 9
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const u = 0.35 + ((i + 0.5) / n) * 1.95
        const w = 1.95 / n
        const from = b.pos.length
        lathe(
          b,
          (_, k) => (k % 2 ? tones[i % 4] : '#ffffff'),
          0,
          0,
          0,
          [
            [0.18, 0],
            [0.62, w * 0.2],
            [0.62, w * 0.8],
            [0.18, w],
          ],
          far ? 6 : 12,
        )
        b.rework(from, (v) => v.set(s * (v.y + u - w / 2), v.x, v.z))
      }
    b.tube('#5d6875', -2.35, 0, 0, 0.14, 2.35, 0, 0, 0.14, 6)
    b.tube('#5d6875', 0, -0.75, 0, 0.3, 0, 0.8, 0, 0.3, 8)
    b.tube('#ffd24a', 0, 0.75, 0, 0.42, 0, 0.95, 0, 0.3, 8)
  }).name = 'arm'
  return root
}

export function cow(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const g = joint(root, 0, 0, 0)
  g.name = 'cow'
  // Not white: headlights would burn it out at night.
  const hide = '#e3d6c0'
  const spot = '#5a3a2a'
  // Middles of the spots, as the ring and the side of the barrel.
  const spots = [
    [3, 2, 1.7],
    [6, 5, 1.5],
    [4, 9, 1.8],
    [8, 12, 1.6],
    [2, 14, 1.3],
  ]
  const barrel: [number, number][] = [
    [0, -1.5],
    [0.42, -1.44],
    [0.74, -1.26],
    [0.95, -0.94],
    [1.05, -0.5],
    [1.1, 0],
    [1.06, 0.46],
    [0.94, 0.84],
    [0.76, 1.14],
    [0.5, 1.36],
    [0, 1.46],
  ]
  joint(g, 0, 1.72, 0, (b) => {
    if (far) latheZ(b, [barrel[0], barrel[3], barrel[6], barrel[10]], hide, 7)
    else {
      latheZ(
        b,
        barrel,
        (ring, side) =>
          spots.some(([r, k, wide]) => {
            const d = Math.abs(side - k)
            return Math.hypot(ring - r, Math.min(d, 16 - d)) < wide
          })
            ? spot
            : hide,
        16,
      )
      ball(b, '#ff9fa8', 0, -0.92, -0.62, 0.42, 0.32, 10, 6)
      for (const x of [-0.16, 0.16])
        b.tube('#f0808c', x, -1.12, -0.62, 0.07, x, -1.34, -0.62, 0.05, 6)
    }
    pipe(
      b,
      hide,
      [
        [0, 0.45, -1.4],
        [0, 0.5, -1.75],
        [0.1, -0.3, -1.88],
      ],
      0.07,
      5,
    )
    ball(b, spot, 0.1, -0.45, -1.88, 0.15, 0.26, far ? 4 : 7, far ? 2 : 5)
  }).name = 'trunk'
  joint(g, 0, 2.3, 1.3, (b) => {
    // A round head on a short neck, with a broad soft muzzle.
    b.tube(hide, 0, -0.42, -0.3, 0.62, 0, -0.08, 0.3, 0.46, far ? 6 : 12)
    ball(b, hide, 0, 0.12, 0.42, 0.55, 0.56, far ? 6 : 14, far ? 4 : 9)
    const from = b.pos.length
    ball(b, '#ffb6ae', 0, 0, 0, 0.44, 0.31, far ? 6 : 14, far ? 3 : 8)
    b.rework(from, (v) => v.set(v.x, v.y - 0.16, v.z * 0.86 + 0.84))
    if (far) return
    ball(b, spot, 0.2, 0.3, 0.52, 0.42, 0.42, 12, 8)
    for (const s of [-1, 1]) {
      ball(b, WHITE, s * 0.24, 0.3, 0.86, 0.19, 0.22, 11, 7)
      ball(b, INK, s * 0.22, 0.31, 1.0, 0.1, 0.12, 9, 6)
      ball(b, WHITE, s * 0.22 + 0.04, 0.36, 1.08, 0.035, undefined, 5, 3)
      // Ears that hang a little, and small horns.
      const ear = b.pos.length
      ball(b, s < 0 ? hide : spot, 0, 0, 0, 0.36, 0.13, 9, 5)
      b.rework(ear, (v) =>
        v.set(
          s * 0.8 + v.x,
          0.28 + v.y - (s * v.x + 0.36) * 0.3,
          0.32 + v.z * 0.5,
        ),
      )
      b.tube(
        '#e9d6a6',
        s * 0.26,
        0.58,
        0.32,
        0.1,
        s * 0.42,
        0.78,
        0.32,
        0.07,
        7,
      )
      b.tube(
        '#e9d6a6',
        s * 0.42,
        0.78,
        0.32,
        0.07,
        s * 0.42,
        0.98,
        0.34,
        0.02,
        7,
      )
      ball(b, '#c97a72', s * 0.16, -0.08, 1.2, 0.055, undefined, 6, 4)
    }
    // What it is thinking about.
    ball(b, ORANGE, 0, -0.36, 1.16, 0.23, undefined, 12, 8)
    b.box(LEAF, 0.06, -0.12, 1.2, 0.2, 0.03, 0.1, { z: 0.5 })
    b.tube(RED, 0, -0.62, 0.05, 0.6, 0, -0.48, 0.0, 0.62, 14, false)
    ball(b, '#ffd24a', 0, -0.9, 0.52, 0.17, undefined, 9, 6)
  }).name = 'head'
  for (const [k, x, z] of [
    [0, -0.56, 0.82],
    [1, 0.56, 0.82],
    [2, -0.56, -0.86],
    [3, 0.56, -0.86],
  ])
    joint(g, x, 1.15, z, (b) => {
      const n = far ? 5 : 10
      if (!far) ball(b, hide, 0, 0.12, 0, 0.36, 0.42, n, 6)
      b.tube(hide, 0, 0.1, 0, 0.29, 0, -0.9, 0, 0.19, n, false)
      b.tube(spot, 0, -0.88, 0, 0.21, 0, -1.14, 0, 0.25, n)
    }).name = `leg${k}`
  return root
}

/** A shape turned on the z axis. */
export function latheZ(
  b: Bag,
  rows: [number, number][],
  color: string | ((ring: number, side: number) => string),
  sides: number,
) {
  const from = b.pos.length
  lathe(b, color, 0, 0, 0, rows, sides)
  b.rework(from, (v) => v.set(v.x, -v.z, v.y))
}

export const PLAYERS: (Folk & {
  play: 'baton' | 'tuba' | 'drum' | 'horn' | 'cymbal' | 'flute'
})[] = [
  { play: 'baton', seed: 2 },
  { play: 'horn', seed: 5 },
  { play: 'flute', seed: 9, skirt: true, cut: 'bob' },
  { play: 'cymbal', seed: 14 },
  { play: 'drum', seed: 21 },
  { play: 'tuba', seed: 33 },
]

/** The high-school band, marching in pairs. */
export function band(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const g = body(root)
  g.name = 'band'
  PLAYERS.forEach((o, i) => {
    const row = Math.floor((i + 1) / 2)
    const x = i ? (i % 2 ? -0.85 : 0.85) : 0
    const z = 3.6 - row * 2.3
    joint(g, x, 0, z, (b) => {
      const gold = '#ffd24a'
      folk(b, far, {
        ...o,
        size: 1.05,
        shirt: '#d8382e',
        pants: '#fff6e4',
        hat: '#d8382e',
        brim: 0.3,
        pose: o.play === 'baton' ? 'wave' : 'hold',
      })
      // A tall hat with a plume, braid and belt.
      b.box(gold, 0, 1.0, 0.24, 0.36, 0.08, 0.06)
      b.cone(WHITE, 0, 1.95, 0.05, 0.13, 0.42, 5)
      if (far) return
      for (const y of [1.12, 1.24]) b.box(gold, 0, y, 0.25, 0.26, 0.04, 0.04)
      if (o.play === 'baton')
        b.tube(gold, 0.5, 1.6, 0.06, 0.03, 0.5, 2.7, 0.06, 0.03, 5)
      if (o.play === 'tuba') {
        lathe(
          b,
          gold,
          -0.36,
          1.3,
          -0.1,
          [
            [0.12, 0],
            [0.16, 0.6],
            [0.3, 1],
            [0.62, 1.35],
          ],
          12,
        )
        lathe(
          b,
          '#c98a1e',
          -0.36,
          2.5,
          -0.1,
          [
            [0, 0],
            [0.5, 0.12],
          ],
          12,
        )
        hoop(b, gold, 0, 1.0, 0.1, 0.52, 0.14, 0.14, 12)
      }
      if (o.play === 'drum') {
        const from = b.pos.length
        lathe(
          b,
          (r) => (r === 1 ? '#2f86c9' : WHITE),
          0,
          0,
          0,
          [
            [0.02, -0.26],
            [0.62, -0.25],
            [0.62, 0.25],
            [0.02, 0.26],
          ],
          14,
        )
        b.rework(from, (v) => v.set(v.y, 1 + v.x, 0.62 + v.z))
      }
      if (o.play === 'horn') lathe2(b, gold, 0, 1.18, 0.4, 0.5)
      if (o.play === 'flute')
        b.tube('#dfe8ec', -0.1, 1.42, 0.34, 0.03, 0.6, 1.3, 0.34, 0.03, 5)
      if (o.play === 'cymbal')
        for (const s of [-1, 1]) {
          const from = b.pos.length
          lathe(
            b,
            gold,
            0,
            0,
            0,
            [
              [0.36, 0],
              [0.1, 0.05],
              [0, 0.12],
            ],
            12,
          )
          b.rework(from, (v) => v.set(s * (0.1 + v.y), 1.2 + v.x, 0.55 + v.z))
        }
    }).name = `m${i}`
  })
  return root
}

/** A trumpet that points forward. */
export function lathe2(
  b: Bag,
  c: string,
  x: number,
  y: number,
  z: number,
  len: number,
) {
  const from = b.pos.length
  lathe(
    b,
    c,
    0,
    0,
    0,
    [
      [0.04, 0],
      [0.05, len * 0.6],
      [0.2, len],
    ],
    9,
  )
  b.rework(from, (v) => v.set(x + v.x, y - v.z, z + v.y))
}

/** Bill and Carolyn on their porch swing. */
export function porch(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const swing = joint(root, 0, 3.1, 0, (b) => {
    b.kind = KIND.wood
    b.box('#c98a4a', 0, -2.12, 0, 3.1, 0.12, 0.86)
    for (let i = 0; i < (far ? 1 : 4); i++)
      b.box(
        '#d99a58',
        0,
        far ? -1.6 : -1.9 + i * 0.24,
        -0.42,
        3.1,
        far ? 0.9 : 0.17,
        0.08,
      )
    for (const s of [-1, 1]) {
      b.box('#c98a4a', s * 1.5, -1.7, 0, 0.12, 0.1, 0.86)
      b.box('#c98a4a', s * 1.5, -1.9, 0.36, 0.1, 0.5, 0.1)
      b.tube(INK, s * 1.5, -2.1, 0.3, 0.03, s * 1.5, 0, 0, 0.03, 4, false)
      b.tube(INK, s * 1.5, -1.3, -0.4, 0.03, s * 1.5, 0, 0, 0.03, 4, false)
    }
    // Cushions in gingham.
    if (!far)
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 2; j++)
          b.box(
            (i + j) % 2 ? RED : WHITE,
            -1.25 + i * 0.5,
            -2.02,
            -0.2 + j * 0.4,
            0.5,
            0.12,
            0.4,
          )
  })
  swing.name = 'swing'
  const seat = joint(swing, 0, -2.0, 0)
  joint(seat, 0, 0, 0, (b) => {
    const k = 1.18
    const from = b.pos.length
    folk(b, far, {
      sit: true,
      size: k,
      skin: '#f0cba6',
      shirt: '#3f76b8',
      pants: '#4a5a7a',
      hair: '#d9d9d6',
      hat: ORANGE,
      glasses: true,
      pose: 'none',
      seed: 3,
    })
    b.rework(from, (v) => v.set(v.x - 0.62, v.y, v.z))
    if (!far) {
      // Braces, and a white moustache.
      for (const s of [-1, 1])
        b.box('#c8402f', -0.62 + s * 0.13, 0.5, 0.29, 0.07, 0.55, 0.04)
    }
    const other = b.pos.length
    folk(b, far, {
      sit: true,
      skirt: true,
      size: k * 0.95,
      skin: '#f3d0ae',
      shirt: '#f08aa8',
      pants: '#f08aa8',
      hair: '#e6d3a2',
      cut: 'bob',
      hat: '#f6e2ae',
      brim: 0.5,
      pose: 'none',
      seed: 8,
    })
    if (!far) {
      // Flowers in her hat and a sleeping cat on her lap.
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05
        ball(
          b,
          i % 2 ? WHITE : '#ff8a5a',
          Math.cos(a) * 0.36,
          1.18,
          Math.sin(a) * 0.36,
          0.09,
          undefined,
          5,
          3,
        )
      }
      b.lump('#e8a04a', 0, 0.32, 0.36, 0.3, 0.17, 0.22, 5, 1)
      ball(b, '#e8a04a', 0.24, 0.4, 0.42, 0.13, undefined, 7, 4)
      for (const s of [-1, 1])
        b.cone('#e8a04a', 0.24 + s * 0.07, 0.48, 0.42, 0.05, 0.1, 4)
    }
    b.rework(other, (v) => v.set(v.x + 0.62, v.y, v.z))
    // Arms round each other.
    if (!far) {
      pipe(
        b,
        '#3f76b8',
        [
          [-0.42, 0.85, -0.05],
          [0, 0.98, -0.26],
          [0.42, 0.88, -0.24],
        ],
        0.08,
        5,
      )
      ball(b, '#f0cba6', 0.5, 0.86, -0.18, 0.1, undefined, 6, 4)
      pipe(
        b,
        '#f08aa8',
        [
          [0.42, 0.78, 0.05],
          [0.24, 0.52, 0.2],
          [0.2, 0.42, 0.34],
        ],
        0.07,
        5,
      )
    }
  }).name = 'pair'
  for (const [name, x, shirt, skin] of [
    ['bill', -0.88, '#3f76b8', '#f0cba6'],
    ['carolyn', 0.88, '#f08aa8', '#f3d0ae'],
  ] as const)
    joint(seat, x, 0.82, 0.03, (b) => {
      const s = Math.sign(x)
      pipe(
        b,
        shirt,
        [
          [0, 0, 0],
          [s * 0.2, 0.3, 0.06],
        ],
        0.08,
        5,
      )
      pipe(
        b,
        skin,
        [
          [s * 0.2, 0.3, 0.06],
          [s * 0.2, 0.68, 0.1],
        ],
        0.06,
        5,
      )
      ball(b, skin, s * 0.2, 0.76, 0.1, 0.11, 0.13, 7, 5)
    }).name = name
  return root
}

/** A mother and five ducklings. They have not heard about the race. */
export function ducks(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < 6; i++)
    joint(root, 0, 0, i ? -1.4 - i * 1.15 + 3.2 : 3.2, (b) => {
      const from = b.pos.length
      b.glow = 0.08
      duck(b, far || i > 0, false)
      b.glow = 0
      const k = i ? 0.42 : 1
      b.rework(from, (v) => v.set(-v.x * k, (v.y + 0.55) * k, -v.z * k))
      for (const s of [-1, 1])
        b.box('#ff8a1e', s * 0.4 * k, 0.06, -0.2 * k, 0.4 * k, 0.12, 0.6 * k)
    }).name = `d${i}`
  return root
}

/** Seven geese on their way south, and one that is late. */
export function geese(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1
    const n = Math.ceil(i / 2)
    const g = joint(
      root,
      side * n * 2.6,
      (i % 3) * 0.3,
      i === 7 ? 17 : n * 2.7,
      (b) => {
        b.lump('#f4efe4', 0, 0, 0, 0.42, 0.4, 1.05, 2, 0)
        b.tube('#f4efe4', 0, 0.1, -0.8, 0.16, 0, 0.5, -1.9, 0.1, far ? 3 : 5)
        b.lump('#3a3a44', 0, 0.56, -2, 0.2, 0.18, 0.28, 1, 0)
        b.cone(ORANGE, 0, 0.5, -2.3, 0.1, 0.2, 4)
      },
    )
    g.name = `g${i}`
    for (const s of [-1, 1])
      joint(g, s * 0.25, 0.15, 0, (b) => {
        const c = ink('#f4efe4')
        const d = ink('#5d6875')
        const v = [
          b.vert(0, 0, -0.55, c),
          b.vert(0, 0, 0.5, c),
          b.vert(s * 1.3, 0.1, -0.4, c),
          b.vert(s * 1.3, 0.1, 0.5, c),
          b.vert(s * 2.5, 0, 0.35, d),
        ]
        for (const [x, y, z] of [
          [0, 1, 3],
          [0, 3, 2],
          [2, 3, 4],
        ]) {
          b.tri(v[x], v[y], v[z])
          b.tri(v[x], v[z], v[y])
        }
      }).name = `g${i}${s < 0 ? 'l' : 'r'}`
  }
  return root
}

/** The slowest tractor in the valley, with a load of crates. */
export function tractor(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const g = body(root)
  g.name = 'rig'
  const red = '#d8382e'
  const wheel = (
    parent: T.Object3D,
    name: string,
    x: number,
    z: number,
    r: number,
    wide: number,
  ) => {
    joint(parent, x, r, z, (b) => {
      b.tube('#2d3340', -wide / 2, 0, 0, r, wide / 2, 0, 0, r, far ? 8 : 14)
      const s = Math.sign(x)
      b.tube(
        '#ffd24a',
        s * wide * 0.5,
        0,
        0,
        r * 0.6,
        s * (wide * 0.5 + 0.03),
        0,
        0,
        r * 0.55,
        far ? 6 : 10,
      )
      if (!far)
        for (let i = 0; i < (r > 0.9 ? 12 : 0); i++) {
          const a = (i / 12) * TAU
          b.box(
            '#1d2230',
            0,
            Math.sin(a) * r,
            Math.cos(a) * r,
            wide + 0.04,
            0.16,
            0.2,
            { x: -a },
          )
        }
    }).name = name
  }
  joint(g, 0, 0, 1.6, (b) => {
    b.kind = KIND.gloss
    b.box(red, 0, 1.45, 1.4, 1, 0.95, 2.2)
    b.box('#b32a22', 0, 1.0, 0.6, 0.7, 0.5, 3.4)
    b.box(WHITE, 0, 1.4, 2.52, 0.8, 0.7, 0.06)
    for (const s of [-1, 1]) b.box(red, s * 0.95, 1.75, -0.6, 0.6, 0.12, 1.6)
    b.tube(INK, 0.3, 1.9, 1.6, 0.08, 0.3, 3.1, 1.6, 0.08, 6)
    b.box(INK, 0, 1.5, -0.9, 0.7, 0.16, 0.6)
    b.box(INK, 0, 1.85, -1.15, 0.7, 0.7, 0.12)
    b.tube(INK, 0, 1.7, 0.1, 0.05, 0, 2.2, -0.2, 0.05, 5)
    b.tube(INK, 0, 2.18, -0.2, 0.3, 0, 2.24, -0.24, 0.3, 10)
    b.glow = 0.7
    for (const s of [-1, 1])
      ball(b, '#fff3b8', s * 0.36, 1.6, 2.55, 0.15, undefined, 7, 4)
    b.glow = 0
    const from = b.pos.length
    folk(b, far, {
      sit: true,
      seed: 6,
      size: 1.1,
      hat: '#46a35b',
      shirt: '#ffc531',
      pose: 'hold',
    })
    b.rework(from, (v) => v.set(v.x, v.y + 1.52, v.z - 0.75))
  })
  // The trailer swings about its hitch.
  const hitch = joint(g, 0, 0, 0)
  hitch.name = 'hitch'
  joint(hitch, 0, 0, -2.2, (b) => {
    b.kind = KIND.wood
    b.box('#c98d52', 0, 1.15, 0, 2.4, 0.24, 3.9)
    b.box('#8a5a36', 0, 0.9, 2.3, 0.16, 0.16, 1.4)
    for (const s of [-1, 1])
      for (const y of [1.6, 2]) b.box('#d9a865', s * 1.16, y, 0, 0.1, 0.26, 3.9)
    b.kind = KIND.plain
    for (let i = 0; i < (far ? 4 : 14); i++)
      ball(
        b,
        i % 3 ? ORANGE : PEEL,
        -0.75 + (i % 4) * 0.5,
        1.7 + (i > 7 ? 0.35 : 0),
        -1.4 + Math.floor((i % 8) / 4) * 1.2 + (i > 7 ? 0.6 : 0),
        0.42,
        undefined,
        6,
        4,
      )
    // The board on the back.
    b.box('#ffd24a', 0, 2.7, -1.98, 3, 1.5, 0.12)
    b.box(INK, 0, 2.7, -1.94, 3.16, 1.66, 0.08)
    if (!far) {
      const text = b.pos.length
      letters(b, 'STUDENT', 0, 0.12, 0, 0.52, INK)
      letters(b, 'DRIVER', 0, -0.6, 0, 0.52, INK)
      b.rework(text, (v) => v.set(-v.x, v.y + 2.75, -2.05 - v.z))
    }
  })
  wheel(g, 'w0', -1.05, 0.8, 0.95, 0.5)
  wheel(g, 'w1', 1.05, 0.8, 0.95, 0.5)
  wheel(g, 'w2', -0.75, 3.4, 0.5, 0.3)
  wheel(g, 'w3', 0.75, 3.4, 0.5, 0.3)
  wheel(hitch, 'w4', -1.25, -2.4, 0.55, 0.3)
  wheel(hitch, 'w5', 1.25, -2.4, 0.55, 0.3)
  return root
}

export const WAGON = 9.4

export const WAGONS = 11

/** The citrus train: a small red engine and ten open wagons. */
export function train(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const wheels = (b: Bag, zs: number[], r: number) => {
    for (const z of zs)
      for (const x of [-0.95, 0.95])
        b.tube('#2a3148', x - 0.1, r, z, r, x + 0.1, r, z, r, far ? 6 : 8)
  }
  for (let i = 0; i < WAGONS; i++)
    joint(root, 0, 0, 0, (b) => {
      if (!i) {
        b.box('#2a3148', 0, 0.75, 0, 2, 0.3, 7.2)
        const from = b.pos.length
        lathe(
          b,
          (r) => (r % 2 ? '#ffd24a' : '#d8382e'),
          0,
          0,
          0,
          [
            [0.85, 0],
            [0.85, 1.6],
            [0.9, 1.62],
            [0.9, 1.85],
            [0.85, 1.87],
            [0.85, 3.6],
            [0.7, 3.7],
            [0, 3.72],
          ],
          far ? 7 : 12,
        )
        b.rework(from, (v) => v.set(v.x, 1.65 - v.z, v.y - 0.2))
        b.box('#d8382e', 0, 1.85, -1.7, 2.1, 1.9, 2.4)
        b.box('#2f6a4a', 0, 2.95, -1.7, 2.5, 0.2, 3)
        b.box('#bfe7ea', 0, 2.25, -1.6, 2.16, 0.7, 1.3)
        b.tube(INK, 0, 2.3, 2.7, 0.2, 0, 3.05, 2.7, 0.34, far ? 6 : 10)
        ball(b, '#ffd24a', 0, 2.5, 1.2, 0.32, undefined, 8, 5)
        b.glow = 1
        ball(b, '#fff3b8', 0, 1.9, 3.55, 0.28, undefined, 8, 5)
        b.glow = 0
        b.box('#ffd24a', 0, 0.45, 3.7, 1.9, 0.5, 0.6, { x: 0.5 })
        wheels(b, far ? [-1.8, 2] : [-2.2, -0.9, 0.9, 2.2], 0.45)
        return
      }
      const c = ['#3f8f6a', '#2f86c9', '#e8a02e', '#c8502f'][i % 4]
      b.kind = KIND.wood
      b.box('#5a4236', 0, 0.75, 0, 2.1, 0.26, 7.8)
      for (const s of [-1, 1]) {
        b.box(c, s * 1.05, 1.35, 0, 0.12, 1, 7.6)
        b.box(c, 0, 1.35, s * 3.75, 2.1, 1, 0.12)
      }
      b.kind = KIND.plain
      if (far) b.box(ORANGE, 0, 1.75, 0, 1.8, 0.7, 7)
      else
        for (let k = 0; k < 10; k++)
          ball(
            b,
            k % 4 ? ORANGE : PEEL,
            -0.48 + (k % 2) * 0.96,
            1.8 + (Math.floor(k / 2) % 2) * 0.16,
            -3 + Math.floor(k / 2) * 1.5,
            0.72,
            undefined,
            7,
            3,
          )
      if (!far && i % 4 === 2) {
        const from = b.pos.length
        folk(b, far, { seed: i * 3, pose: 'cheer', size: 0.8 })
        b.rework(from, (v) => v.set(v.x, v.y + 1.7, v.z))
      }
      wheels(b, [-2.4, 2.4], 0.38)
    }).name = `c${i}`
  return root
}
