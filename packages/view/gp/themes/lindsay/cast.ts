// Everything in Lindsay that moves.
import * as T from 'three'
import {
  type Actor,
  actor,
  type Cast,
  castRoles,
  part,
  type Role,
} from '../../cast'
import { type Bag, ease, hash, ink, KIND } from '../../mesh'
import { reach } from '../../land'
import { joint } from '../../rig'
import { sampleAt } from '../../course'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import type { Frame } from '../../theme'
import { folk, type Folk } from './folk'
import { letters } from './letters'
import { TOWER } from './models'
import {
  CREAM,
  FLUME,
  HALL,
  INK,
  LEAF,
  ORANGE,
  PEEL,
  RED,
  spot,
  WHITE,
} from './place'
import {
  frozen,
  heaters,
  HOUSE,
  type Icy,
  MACHINES,
  PUMP,
  TOWER_AT,
  WHEEL,
} from './plan'
import { duck, HUB, MACHINE, railway, TRACK } from './works'

const TAU = Math.PI * 2
/** Radius of the oranges that thunder down the hill. */
const ORANGES = 3

/** Models are built with their front at +z. This turns them to face the way they go. */
function body(root: T.Object3D, y = 0) {
  const g = joint(root, 0, y, 0)
  g.rotation.y = Math.PI
  return g
}

// ---- Oranges ---------------------------------------------------------------

/** An orange with a dimpled peel, a stalk and a leaf. */
function orange(b: Bag, far: boolean, r: number) {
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

function leaf(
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
function face(b: Bag, far: boolean, r: number, awake: boolean) {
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
function crown(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    orange(b, far, TOWER.r)
    face(b, far, TOWER.r, false)
  }).name = 'fruit'
  return root
}

/** The balloon that drifts across the leap: an orange in a hurry to be a sun. */
function drifter(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 3.4, 0, (b) => {
    b.glow = 0.1
    ball(
      b,
      (_, k) => (k % 4 < 2 ? '#ff8a1e' : '#fff3dc'),
      0,
      1,
      0,
      3.2,
      3.6,
      far ? 8 : 16,
      far ? 5 : 9,
    )
    b.glow = 0
    leaf(b, 0.2, 4.6, 0, 1.6, 0.5)
    b.box('#a9713f', 0, -4, 0, 1.3, 1, 1.3)
    for (const x of [-0.5, 0.5])
      for (const z of [-0.5, 0.5]) b.box('#6e4630', x, -3, z, 0.06, 1.6, 0.06)
    if (far) return
    // Its captain has a telescope and the wrong map.
    folkBust(b, 0, -3.3, 0)
  }).name = 'bag'
  return root
}

function folkBust(b: Bag, x: number, y: number, z: number) {
  ball(b, '#f0cba6', x, y + 0.3, z, 0.34, undefined, 8, 5)
  ball(b, RED, x, y + 0.46, z, 0.36, 0.26, 8, 4)
  b.box('#2f86c9', x, y - 0.1, z, 0.66, 0.44, 0.5)
  for (const s of [-1, 1]) {
    b.tube(
      '#5d6875',
      x + s * 0.12,
      y + 0.34,
      z - 0.3,
      0.07,
      x + s * 0.12,
      y + 0.4,
      z - 0.95,
      0.12,
      6,
    )
    b.box('#2f86c9', x + s * 0.4, y + 0.12, z - 0.3, 0.14, 0.14, 0.5)
  }
}

function runaway(far: boolean) {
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
function scream(b: Bag, far: boolean, r: number, round = true) {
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
const monster = (r: number, round: boolean) => (far: boolean) => {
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

const tumble: Role['play'] = (o, p, f) => {
  part(o, 'fruit').rotation.x = -p.turn
  const g = part(o, 'face')
  g.rotation.z = Math.sin(f.t * 5 + p.s * 0.1) * 0.12
  g.rotation.x = Math.sin(f.t * 7) * 0.07
}

const rolling =
  (r: number, draw: (b: Bag, far: boolean) => void) => (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    joint(root, 0, r, 0, (b) => draw(b, far)).name = 'fruit'
    return root
  }

function tire(b: Bag, far: boolean) {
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

function greenOlive(b: Bag, far: boolean) {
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
const spin: Role['play'] = (o, p) => {
  part(o, 'fruit').rotation.x = -p.turn
}

// ---- Packing house ----------------------------------------------------------

/** A ribbed squeezer on a piston, big enough for a car-sized orange. */
function juicer(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 8 : 18
    lathe(
      b,
      (ring, k) => (ring === 0 ? '#ffe6a0' : k % 2 ? '#f4f7f8' : '#cfdadf'),
      0,
      0,
      0,
      [
        [0.3, 0.15],
        [1.5, 0.7],
        [1.75, 1.3],
        [1.75, 1.7],
        [0.6, 2.4],
        [0, 2.45],
      ],
      n,
    )
    b.tube('#9fb3ba', 0, 2.3, 0, 0.42, 0, 11, 0, 0.42, far ? 5 : 10)
    b.tube(RED, 0, 2.3, 0, 0.62, 0, 3.1, 0, 0.62, far ? 5 : 10)
    if (far) return
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU
      b.box(
        i % 2 ? '#ffd24a' : INK,
        Math.cos(a) * 1.75,
        1.5,
        Math.sin(a) * 1.75,
        0.5,
        0.36,
        0.5,
        { y: -a },
      )
    }
  }).name = 'head'
  return root
}

/** Bristles in three colours on a turning pole. */
function brush(far: boolean) {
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

const SLAT = 2.8
/** The moving part of the two belts, and the fruit that rides overhead. */
function belts(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const long = 84
  const n = Math.round(long / SLAT)
  for (const [name, lat, wide, tone, mark] of [
    ['fast', -8, 4.5, '#e8703a', '#ffe08a'],
    ['slow', 0.9, 3.9, '#4f8fb0', '#cfeaf2'],
  ] as const)
    joint(root, lat, 0.075, 0, (b) => {
      const flat = (c: string, pts: [number, number][], y: number) => {
        const v = pts.map(([x, z]) => b.vert(x, y, z, ink(c)))
        b.quad(v[0], v[1], v[2], v[3])
      }
      const h = wide / 2
      for (let i = 0; i < n; i++) {
        // Chevrons point the way that the belt runs.
        const z = long / 2 - i * SLAT
        flat(
          i % 2 ? tone : tone,
          [
            [-h, z],
            [h, z],
            [-h, z - SLAT + 0.12],
            [h, z - SLAT + 0.12],
          ],
          0,
        )
        if (far && i % 2) continue
        for (const s of [-1, 1]) {
          const v = [
            [0, z - SLAT + 0.5],
            [0, z - SLAT + 1.2],
            [s * h * 0.72, z - 0.9],
            [s * h * 0.72, z - 0.2],
          ].map(([x, zz]) => b.vert(x, 0.012, zz, ink(mark)))
          if (s > 0) b.idx.push(v[0], v[1], v[3], v[0], v[3], v[2])
          else b.idx.push(v[0], v[3], v[1], v[0], v[2], v[3])
        }
      }
    }).name = name
  const gap = 5.6
  joint(root, -3.4, 8.6, 0, (b) => {
    const m = Math.floor((long + 12) / gap)
    for (let i = 0; i < m; i++) {
      const z = (long + 12) / 2 - (i + 0.5) * gap
      b.tube('#5d6875', 0, 0, z, 0.05, 0, 1.6, z, 0.05, 3, false)
      lathe(
        b,
        i % 2 ? '#3f8f6a' : '#2f86c9',
        0,
        -0.9,
        z,
        [
          [0.45, 0],
          [0.75, 0.75],
        ],
        far ? 5 : 9,
      )
      ball(
        b,
        i % 3 ? ORANGE : PEEL,
        0,
        0.1,
        z,
        0.78,
        undefined,
        far ? 6 : 10,
        far ? 4 : 6,
      )
    }
  }).name = 'rail'
  joint(root, -3.4, 10.3, 0, (b) =>
    b.box('#5d6875', 0, 0, 0, 0.3, 0.3, HALL.s1 - HALL.s0 - 2),
  ).name = 'beam'
  return root
}

// ---- Animals and people -----------------------------------------------------

function cow(far: boolean) {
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
function latheZ(
  b: Bag,
  rows: [number, number][],
  color: string | ((ring: number, side: number) => string),
  sides: number,
) {
  const from = b.pos.length
  lathe(b, color, 0, 0, 0, rows, sides)
  b.rework(from, (v) => v.set(v.x, -v.z, v.y))
}

const PLAYERS: (Folk & {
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
function band(far: boolean) {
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
function lathe2(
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
function porch(far: boolean) {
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

// ---- Machines ----------------------------------------------------------------

/** A small yellow biplane that dusts the crops with petals. */
function plane(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const g = body(root, 0.4)
  g.name = 'plane'
  const yellow = '#ffc62e'
  joint(g, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    latheZ(
      b,
      [
        [0.12, -3.6],
        [0.42, -2],
        [0.72, -0.2],
        [0.8, 1.4],
        [0.72, 2.2],
        [0.3, 2.5],
      ],
      (r) => (r === 3 ? RED : yellow),
      far ? 7 : 12,
    )
    for (const [y, z] of [
      [1.35, 1],
      [-0.35, 0.7],
    ]) {
      b.box(yellow, 0, y, z, 9.4, 0.16, 1.6)
      for (const s of [-1, 1]) {
        b.box(RED, s * 4.1, y + 0.01, z, 0.9, 0.18, 1.62)
        if (!far) b.box(WHITE, s * 3.2, y + 0.01, z, 0.5, 0.18, 1.62)
      }
    }
    for (const x of [-3.4, -1.1, 1.1, 3.4])
      for (const z of far ? [0.9] : [0.4, 1.4])
        b.box('#8a5a36', x, 0.5, z, 0.09, 1.7, 0.09)
    b.box(yellow, 0, 0.2, -3.2, 3.4, 0.12, 0.9)
    b.box(RED, 0, 0.8, -3.4, 0.14, 1.5, 1)
    for (const s of [-1, 1]) {
      b.tube(
        INK,
        s * 0.9 - 0.12,
        -1.25,
        1.2,
        0.36,
        s * 0.9 + 0.12,
        -1.25,
        1.2,
        0.36,
        far ? 6 : 10,
      )
      b.box('#8a5a36', s * 0.6, -0.8, 1.2, 0.09, 1, 0.12, { z: s * 0.6 })
    }
    if (far) return
    // The pilot has a scarf, and waves.
    ball(b, '#8a5a36', 0, 1.0, -0.4, 0.32, undefined, 9, 6)
    ball(b, '#f0cba6', 0, 0.96, -0.3, 0.27, undefined, 8, 5)
    for (const s of [-1, 1]) b.box(INK, s * 0.1, 1.04, -0.02, 0.16, 0.12, 0.06)
    b.box(RED, 0.25, 0.72, -0.85, 0.24, 0.12, 0.9, { y: 0.3 })
    b.box(CREAM, 0, 0.75, 0.05, 0.7, 0.3, 0.05, { x: -0.4 })
  })
  joint(g, 0, 0, 2.6, (b) => {
    b.box('#8a5a36', 0, 0, 0, 0.22, 3, 0.1)
    ball(b, RED, 0, 0, 0.05, 0.24, undefined, 7, 4)
  }).name = 'prop'
  return root
}

/** A scrub jay that has just stolen somebody's lunch. */
function jay(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const g = body(root)
  g.name = 'jay'
  const blue = '#2f74c8'
  joint(g, 0, 0, 0, (b) => {
    latheZ(
      b,
      [
        [0.1, -1.5],
        [0.5, -0.7],
        [0.62, 0.1],
        [0.4, 0.75],
      ],
      (r, k) => (k > 5 ? '#e9edf2' : blue),
      far ? 7 : 11,
    )
    b.box(blue, 0, 0.05, -2, 0.55, 0.09, 1.5)
    ball(b, blue, 0, 0.42, 0.95, 0.46, undefined, far ? 6 : 10, far ? 4 : 7)
    b.box(WHITE, 0, 0.62, 1.05, 0.8, 0.1, 0.5)
    b.cone(INK, 0, 0, 0, 0, 0, 3)
    b.tube(INK, 0, 0.36, 1.3, 0.15, 0, 0.3, 1.85, 0.02, 5)
    if (far) return
    for (const s of [-1, 1]) {
      ball(b, WHITE, s * 0.26, 0.5, 1.24, 0.13, undefined, 7, 4)
      ball(b, INK, s * 0.26, 0.5, 1.34, 0.07, undefined, 5, 3)
      b.tube('#5d6875', s * 0.2, -0.4, -0.1, 0.05, s * 0.2, -0.8, 0, 0.05, 4)
    }
    ball(b, ORANGE, 0, -1.15, 0, 0.52, undefined, 10, 6)
    leaf(b, 0, -0.65, 0, 0.5, 0.4)
  })
  for (const s of [-1, 1])
    joint(g, s * 0.4, 0.25, 0.1, (b) => {
      const c = ink(blue)
      const d = ink('#1f4f94')
      const v = [
        b.vert(0, 0, 0.6, c),
        b.vert(0, 0, -0.6, c),
        b.vert(s * 1.4, 0.1, 0.5, c),
        b.vert(s * 1.4, 0.1, -0.9, d),
        b.vert(s * 2.8, 0, -0.2, d),
      ]
      for (const [i, j, k] of [
        [0, 1, 3],
        [0, 3, 2],
        [2, 3, 4],
      ]) {
        b.tri(v[i], v[j], v[k])
        b.tri(v[i], v[k], v[j])
      }
    }).name = s < 0 ? 'wingL' : 'wingR'
  return root
}

/** A steel gate that slides down into the canal. */
function gate(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 4 : 8
    b.wet = 0
    // It hangs across the canal: long in the road's own direction of travel.
    for (let i = 0; i < n; i++)
      b.box(
        i % 2 ? '#fff3dc' : '#e5382f',
        0,
        5,
        -3.5 + ((i + 0.5) * 7) / n,
        0.34,
        0.8,
        7 / n,
      )
    b.box('#4f9fb0', 0, 2.3, 0, 0.3, 4.6, 7)
    b.box('#ffd24a', 0, 0.12, 0, 0.42, 0.3, 7)
    if (far) return
    for (const y of [1, 2.2, 3.4]) b.box('#3a8292', 0, y, 0, 0.44, 0.22, 7)
    for (let i = 0; i < 4; i++)
      b.box('#3a8292', 0, 2.3, -3 + i * 2, 0.42, 4.6, 0.2)
    for (const s of [-1, 1])
      b.tube('#c3ced4', 0, 5.2, s * 1.6, 0.09, 0, 10, s * 1.6, 0.09, 5)
  }).name = 'panel'
  return root
}

function turtle(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const g = body(root)
  g.name = 'turtle'
  const skin = '#6fae5a'
  joint(g, 0, 0, 0, (b) => {
    lathe(
      b,
      (r, k) => ((k + r) % 2 ? '#3f7f4a' : '#5a9a4e'),
      0,
      0,
      0,
      [
        [1.25, -0.1],
        [1.15, 0.35],
        [0.75, 0.8],
        [0, 0.95],
      ],
      far ? 7 : 12,
    )
    lathe(
      b,
      '#e9d79a',
      0,
      0,
      0,
      [
        [0, -0.35],
        [1, -0.28],
        [1.25, -0.1],
      ],
      far ? 7 : 12,
    )
    ball(b, skin, 0, 0.35, 1.6, 0.48, undefined, far ? 6 : 10, far ? 4 : 7)
    if (far) return
    // Sunglasses. It has nowhere to be.
    for (const s of [-1, 1]) b.box(INK, s * 0.22, 0.5, 2.0, 0.36, 0.26, 0.12)
    b.box(INK, 0, 0.55, 2.02, 0.7, 0.07, 0.1)
    b.box('#a8322a', 0, 0.2, 2.03, 0.26, 0.05, 0.08)
    b.lump(ORANGE, 0, 1.2, -0.1, 0.34, 0.34, 0.34, 2, 1)
  })
  for (const [k, x, z] of [
    [0, -1, 0.9],
    [1, 1, 0.9],
    [2, -0.9, -0.9],
    [3, 0.9, -0.9],
  ])
    joint(g, x, 0, z, (b) =>
      b.lump(skin, Math.sign(x) * 0.45, 0, 0, 0.62, 0.14, 0.34, k),
    ).name = `fin${k}`
  return root
}

function carp(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const g = body(root)
  g.name = 'carp'
  joint(g, 0, 0, 0, (b) => {
    latheZ(
      b,
      [
        [0.12, -1.6],
        [0.5, -0.7],
        [0.68, 0.3],
        [0.5, 1.2],
        [0.15, 1.6],
      ],
      (r, k) => ((r * 3 + k) % 5 < 2 ? '#fff6e8' : '#ff7a2a'),
      far ? 6 : 10,
    )
    b.box('#ff7a2a', 0, 0.75, 0, 0.08, 0.6, 1)
    if (far) return
    for (const s of [-1, 1]) {
      ball(b, WHITE, s * 0.42, 0.2, 1.05, 0.17, undefined, 7, 4)
      ball(b, INK, s * 0.52, 0.2, 1.1, 0.09, undefined, 5, 3)
      b.box('#ffb06a', s * 0.6, -0.3, 0.4, 0.6, 0.07, 0.4, { z: -s * 0.5 })
      b.tube('#ffb06a', s * 0.12, -0.2, 1.5, 0.03, s * 0.35, -0.5, 1.7, 0.02, 3)
    }
  })
  joint(g, 0, 0, -1.5, (b) =>
    plate(
      b,
      '#ffb06a',
      [
        [0, 0.1],
        [0.5, 0.85],
        [1.1, 0.95],
        [0.75, 0],
        [1.1, -0.95],
        [0.5, -0.85],
        [0, -0.1],
      ],
      -0.05,
      0.05,
    ),
  ).name = 'tail'
  return root
}

/** A mother and five ducklings. They have not heard about the race. */
function ducks(far: boolean) {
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
function geese(far: boolean) {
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
function tractor(far: boolean) {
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

/** A flat patch on the road: ice, or a puddle below a sprinkler. */
const patch =
  (
    long: number,
    wide: number,
    rim: string,
    mid: string,
    seed: number,
    shiny = true,
  ) =>
  (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    joint(root, 0, 0.05, 0, (b) => {
      const n = far ? 8 : 18
      const at = (k: number, u: number) => {
        const a = (k / n) * TAU
        const r = u * (0.86 + 0.2 * hash(seed + (k % n)))
        return [Math.cos(a) * wide * 0.5 * r, Math.sin(a) * long * 0.5 * r]
      }
      const hub = b.vert(0, 0.02, 0, ink(mid))
      for (let k = 0; k < n; k++) {
        const [x0, z0] = at(k, 0.8)
        const [x1, z1] = at(k + 1, 0.8)
        const [x2, z2] = at(k, 1)
        const [x3, z3] = at(k + 1, 1)
        const v0 = b.vert(x0, 0.02, z0, ink(mid))
        const v1 = b.vert(x1, 0.02, z1, ink(mid))
        b.tri(hub, v1, v0)
        const r = ink(rim)
        const w = [
          b.vert(x0, 0.02, z0, r),
          b.vert(x1, 0.02, z1, r),
          b.vert(x2, 0, z2, r),
          b.vert(x3, 0, z3, r),
        ]
        b.tri(w[0], w[1], w[3])
        b.tri(w[0], w[3], w[2])
      }
      if (!shiny) return
      // Crystals along the edge, so that it is seen from far away.
      b.glow = 0.3
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * TAU + hash(seed + k)
        const h = 0.35 + hash(seed * 2 + k) * 0.55
        // Inside the rim, which is nowhere narrower than 0.86.
        const x = Math.cos(a) * wide * 0.4
        const z = Math.sin(a) * long * 0.41
        b.cone(k % 2 ? '#d6f1ff' : WHITE, x, 0, z, 0.2, h, 4, k, 1)
        b.cone('#bfe6ff', x + 0.24, 0, z + 0.1, 0.13, h * 0.6, 4, k * 2, 1)
      }
      b.glow = 0
      if (far) return
      // Scratches of light.
      for (let k = 0; k < 7; k++) {
        const x = (hash(seed + k * 3) - 0.5) * wide * 0.6
        const z = (hash(seed + k * 5) - 0.5) * long * 0.6
        const v = [
          b.vert(x - 0.5, 0.04, z + 0.5, ink(WHITE)),
          b.vert(x - 0.4, 0.04, z + 0.5, ink(WHITE)),
          b.vert(x + 0.4, 0.04, z - 0.5, ink(WHITE)),
          b.vert(x + 0.5, 0.04, z - 0.5, ink(WHITE)),
        ]
        b.quad(v[0], v[1], v[2], v[3])
      }
    })
    return root
  }

/** Wet earth below a sprinkler, and the rainbow that comes with it. */
function rainbow(far: boolean) {
  const root = patch(20, 8, '#5d6a70', '#4a7d96', 4, false)(far)
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 8 : 18
    b.glow = 0.5
    ;['#e5382f', '#ff9a2e', '#ffd23f', '#46c86a', '#4aa8ff', '#9a6be0'].forEach(
      (c, k) => {
        const r = 5 - k * 0.24
        for (let i = 0; i < n; i++) {
          const [a, e] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI]
          b.tube(
            c,
            Math.cos(a) * r,
            Math.sin(a) * r,
            0,
            0.13,
            Math.cos(e) * r,
            Math.sin(e) * r,
            0,
            0.13,
            4,
            false,
          )
        }
      },
    )
    b.glow = 0
  })
  return root
}

const WAGON = 9.4
const WAGONS = 11
/** The citrus train: a small red engine and ten open wagons. */
function train(far: boolean) {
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

/** A Ferris wheel that is a slice of orange. */
function wheel(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const r = WHEEL.r
  joint(root, 0, 0, 0, (b) => {
    const parts = 10
    for (const s of [-1, 1]) {
      const from = b.pos.length
      hoop(b, PEEL, s * 0.9, 0, 0, r, 0.7, 0.36, far ? 16 : 30)
      hoop(b, '#fff1cf', s * 0.9, 0, 0, r - 0.7, 0.4, 0.3, far ? 16 : 30)
      b.rework(from, (v) => v.set(v.z, v.y, v.x))
    }
    for (let i = 0; i < parts; i++) {
      const a = (i / parts) * TAU
      const at = (u: number, q: number, z: number) =>
        b.vert(
          Math.cos(a + u) * q,
          Math.sin(a + u) * q,
          z,
          ink(i % 2 ? '#ff9a2e' : '#ffb143'),
        )
      const w = Math.PI / parts
      for (const s of [-1, 1]) {
        // Juicy wedges with sky between them.
        const v = [
          at(0, 2.2, s * 0.5),
          at(-w * 0.78, r * 0.72, s * 0.5),
          at(0, r * 0.82, s * 0.5),
          at(w * 0.78, r * 0.72, s * 0.5),
        ]
        for (const [i0, i1, i2] of [
          [0, 1, 2],
          [0, 2, 3],
        ]) {
          b.tri(v[i0], v[i1], v[i2])
          b.tri(v[i0], v[i2], v[i1])
        }
      }
      const e = a + w
      b.tube(
        '#fff1cf',
        0,
        0,
        0,
        0.16,
        Math.cos(e) * r,
        Math.sin(e) * r,
        0,
        0.16,
        4,
        false,
      )
      b.glow = 1
      if (!far)
        for (let k = 0; k < 3; k++) {
          const q = a + (k / 3) * w * 2
          ball(
            b,
            '#ffe08a',
            Math.cos(q) * (r + 0.1),
            Math.sin(q) * (r + 0.1),
            1.15,
            0.2,
            undefined,
            5,
            3,
          )
        }
      b.glow = 0
    }
    const hub = b.pos.length
    lathe(
      b,
      '#ffd24a',
      0,
      0,
      0,
      [
        [0, -1.6],
        [1.5, -1.5],
        [1.5, 1.5],
        [0, 1.6],
      ],
      12,
    )
    b.rework(hub, (v) => v.set(v.x, v.z, v.y))
  }).name = 'wheel'
  for (let i = 0; i < 10; i++)
    joint(root, 0, 0, 0, (b) => {
      const c = ['#e5382f', '#2f86c9', '#46a35b', '#ffc531', '#e77fa6'][i % 5]
      b.box(INK, 0, -0.5, 0, 0.12, 1, 0.12)
      lathe(
        b,
        c,
        0,
        -2.3,
        0,
        [
          [0.6, 0],
          [1, 0.4],
          [1, 0.95],
        ],
        far ? 5 : 8,
      )
      b.cone(c, 0, -0.75, 0, 1.15, 0.5, far ? 5 : 8, 0, 0.9)
      if (far) return
      for (const s of [-1, 1])
        b.tube(WHITE, s * 0.8, -1.5, 0, 0.05, s * 0.8, -0.7, 0, 0.05, 4)
      ball(b, '#f0cba6', 0.25, -1.1, 0.2, 0.27, undefined, 7, 5)
      ball(
        b,
        ['#6b4226', '#d9a441'][i % 2],
        0.25,
        -1.0,
        0.13,
        0.28,
        undefined,
        7,
        4,
      )
    }).name = `cab${i}`
  return root
}

/** All the blades of the wind machines. */
function blades(far: boolean) {
  const root = joint(null, 0, 0, 0)
  MACHINES.forEach((_, i) => {
    const head = joint(root, 0, 0, 0, (b) => {
      b.box('#e5b53a', 0, 0, -0.2, 0.8, 0.8, 1.7)
      b.tube('#c9992a', 0, 0, 0.5, 0.26, 0, 0, 1.05, 0.2, 7)
    })
    head.name = `head${i}`
    joint(head, 0, 0, 1, (b) => {
      for (const s of [-1, 1]) {
        b.box(WHITE, 0, s * 1.75, 0, 0.62, 3.3, 0.1, { y: s * 0.5 })
        b.box(RED, 0, s * 3.5, 0, 0.56, 0.7, 0.12, { y: s * 0.5 })
      }
      ball(b, '#c9992a', 0, 0, 0.05, 0.36, undefined, 8, 5)
    }).name = `prop${i}`
  })
  // The pump's wheel turns in any breeze.
  const vane = joint(root, 0, 0, 0, (b) => {
    b.box('#5d6875', 0, 0, -1.6, 0.16, 0.16, 3.4)
    b.box(RED, 0, 0.1, -3.9, 0.1, 1.7, 2.2)
    b.box(WHITE, 0, 0.1, -3.9, 0.14, 0.5, 2.24)
  })
  vane.name = 'vane'
  joint(vane, 0, 0, 0.5, (b) => {
    const n = far ? 8 : 14
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU
      b.box(
        k % 2 ? '#dfe7ea' : ORANGE,
        Math.sin(a) * 2,
        Math.cos(a) * 2,
        0,
        0.62,
        2.3,
        0.07,
        { z: -a, y: 0.3 },
      )
    }
    ball(b, RED, 0, 0, 0.1, 0.4, undefined, 7, 4)
  }).name = 'rotor'
  return root
}

/** Flames above every orchard heater. Only the frost night lights them. */
/** Ice that hangs from fruit, branches and eaves. */
function icicles(b: Bag, icy: Icy[], ox: number, oy: number, oz: number) {
  b.kind = KIND.gloss
  icy.forEach(([x, y, z, long], i) => {
    b.glow = 0.22
    b.tube(
      i % 3 ? '#d6f1ff' : '#ffffff',
      x - ox,
      y - oy,
      z - oz,
      long * 0.13,
      x - ox,
      y - oy - long,
      z - oz,
      0.01,
      3,
      false,
    )
  })
  b.glow = 0
  b.kind = KIND.plain
}

const flames =
  (list: [number, number, number][], icy: Icy[]) => (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    if (icy.length)
      joint(root, 0, 0, 0, (b) => {
        const [ox, oy, oz] = list[0]
        if (!far) icicles(b, icy, ox, oy, oz)
        else b.box('#ff7a18', 0, 0, 0, 0.1, 0.1, 0.1)
      })
    for (let phase = 0; phase < 4; phase++)
      joint(root, 0, 0, 0, (b) => {
        const [ox, oy, oz] = list[0]
        b.glow = 1
        list.forEach(([x, y, z], i) => {
          if (i % 4 !== phase) return
          const h = 1.1 + hash(i) * 0.5
          b.cone(
            '#ff7a18',
            x - ox,
            y - oy,
            z - oz,
            0.34,
            h,
            far ? 3 : 5,
            i,
            0.95,
          )
          if (!far)
            b.cone(
              '#ffd24a',
              x - ox,
              y - oy + 0.02,
              z - oz,
              0.2,
              h * 0.62,
              4,
              i * 2,
              1,
            )
        })
        b.glow = 0
      }).name = `f${phase}`
    return root
  }

/** Where ice hangs in the town: along the flume and both ends of the hall. */
function eaves(stage: Stage) {
  const out: Icy[] = []
  for (let s = FLUME; s < FLUME + 74; s += 0.8) {
    const p = sampleAt(stage.track, s)
    for (const side of [-1, 1]) {
      const lat = side * (reach(p, side) + 0.5)
      const long = 0.3 + hash(s * 3.7 + side) ** 3 * 1.9
      out.push([p.x - p.nx * lat, p.y - 0.5, p.z - p.nz * lat, long])
    }
  }
  const front = stage.onRoad(HALL.s0)
  for (let x = -6.6; x < 6.7; x += 0.45) {
    const long = 0.3 + hash(x * 5.1) ** 2 * 1.5
    out.push([
      front.x + Math.cos(front.yaw) * x - Math.sin(front.yaw) * 0.9,
      front.y + 9.1,
      front.z + Math.sin(front.yaw) * x + Math.cos(front.yaw) * 0.9,
      long,
    ])
  }
  return out
}

// ---- Staging -------------------------------------------------------------------

/** Smoothly turns `m.a` toward an angle. */
function toward(from: number, to: number, u: number) {
  let d = (to - from) % TAU
  if (d > Math.PI) d -= TAU
  if (d < -Math.PI) d += TAU
  return from + d * Math.min(1, u)
}

export function cast(stage: Stage, phone: boolean): Cast {
  const { track, land } = stage
  const legs = (o: T.Object3D, names: string[], turn: number, swing: number) =>
    names.forEach((n, i) => {
      part(o, n).rotation.x = Math.sin(turn + (i % 3 ? Math.PI : 0)) * swing
    })

  const roles: Record<string, Role> = {
    band: {
      make: band,
      radius: 7,
      reach: 150,
      play(o, p, f, m) {
        // The band wheels round at either end instead of flipping over.
        m.a = toward(m.a, p.vAlong < 0 ? Math.PI : 0, f.dt * 2.5)
        o.rotation.y = -(p.vAlong < 0 ? p.yaw - Math.PI : p.yaw) + m.a
        PLAYERS.forEach((_, i) => {
          const g = part(o, `m${i}`)
          const beat = f.t * 7 + (i % 2) * Math.PI
          g.position.y = Math.abs(Math.sin(beat)) * 0.14
          g.rotation.z = Math.sin(beat) * 0.07
        })
      },
    },
    tower: {
      make: runaway,
      radius: 5.5,
      play(o, p, _f, m) {
        const back = p.vAlong < 0
        o.rotation.y = -(back ? p.yaw - Math.PI : p.yaw)
        m.a += ((m.far - m.b) * (back ? -1 : 1)) / 3.7
        m.b = m.far
        const g = part(o, 'fruit')
        g.rotation.x = -m.a
        g.position.y = 3.7 + Math.abs(Math.sin(m.a * 0.5)) * 0.25
      },
    },
    juicer: {
      make: juicer,
      radius: 12,
      reach: 70,
      always: true,
      play(o, p, f, m) {
        // It falls like a stone and rises on its piston.
        if (p.active) m.a = p.y
        else {
          m.a ||= p.y
          m.a += (p.y - m.a) * Math.min(1, f.dt * 3.4)
        }
        o.position.y = m.a
        o.position.x += p.cue ? Math.sin(f.t * 50) * 0.05 : 0
      },
    },
    brush: {
      make: brush,
      radius: 3,
      reach: 60,
      always: true,
      play(o, _p, f) {
        part(o, 'arm').position.y = 0.75 + Math.sin(f.t * 9) * 0.03
      },
    },
    loose: {
      make: rolling(0.9, (b, far) => orange(b, far, 0.9)),
      radius: 1.6,
      reach: 80,
      play: spin,
    },
    orange: {
      make: monster(ORANGES, true),
      radius: ORANGES * 1.5,
      lens: ORANGES + 2.6,
      reach: 190,
      play: tumble,
    },
    baby: {
      make: monster(1.05, false),
      radius: 1.6,
      lens: 3,
      reach: 120,
      play: tumble,
    },
    bigolive: {
      make(far) {
        const root = joint(null, 0, 0, 0)
        joint(root, 0, 1.3, 0, (b) => {
          b.glow = 0.12
          ball(
            b,
            (r, k) => ((k + r) % 6 === 0 ? '#a2b542' : '#86a032'),
            0,
            0,
            0,
            1.3,
            1.5,
            far ? 8 : 12,
            far ? 6 : 8,
          )
          ball(b, '#e0452f', 0, 1.4, 0, 0.5, 0.36, 8, 4)
          b.glow = 0
        }).name = 'fruit'
        joint(root, 0, 1.3, 0, (b) => scream(b, far, 1.3, true)).name = 'face'
        return root
      },
      radius: 2.2,
      reach: 110,
      lens: 3.4,
      play: tumble,
    },
    ducks: {
      make: ducks,
      radius: 4,
      always: true,
      reach: 130,
      play(o, p, f, m) {
        // They turn round on the pavement, and always in single file.
        m.a = toward(m.a, p.vLat > 0 ? -Math.PI / 2 : Math.PI / 2, f.dt * 3)
        o.rotation.y = -(p.yaw - Math.PI) + m.a
        for (let i = 0; i < 6; i++) {
          const g = part(o, `d${i}`)
          g.rotation.z = Math.sin(f.t * 9 + i * 1.3) * 0.16
          g.position.y = Math.abs(Math.sin(f.t * 9 + i * 1.3)) * 0.1
        }
      },
    },
    tire: {
      make: rolling(1.3, tire),
      radius: 2,
      lens: 3.6,
      reach: 170,
      play: spin,
    },
    olive: {
      make: rolling(2.4, greenOlive),
      radius: 4,
      lens: 5.4,
      reach: 190,
      play: spin,
    },
    cow: {
      make: cow,
      radius: 3.2,
      lens: 5.8,
      reach: 130,
      always: true,
      play(o, p, f, m) {
        m.a = toward(m.a, p.vLat > 0 ? -Math.PI / 2 : Math.PI / 2, f.dt * 2.2)
        o.rotation.y = -(p.yaw - Math.PI) + m.a * 1 + Math.PI
        const g = part(o, 'cow')
        g.rotation.y = Math.PI
        legs(o, ['leg0', 'leg1', 'leg2', 'leg3'], m.far * 2.4, 0.4)
        const head = part(o, 'head')
        head.rotation.y = Math.sin(f.t * 0.9) * 0.35
        head.rotation.x = Math.sin(f.t * 6) * 0.06
      },
    },
    plane: {
      make: plane,
      radius: 6,
      reach: 190,
      play(o, _p, f) {
        o.position.y += Math.sin(f.t * 1.7) * 0.35
        const g = part(o, 'plane')
        g.rotation.z = Math.sin(f.t * 0.9) * 0.16
        g.rotation.x = Math.sin(f.t * 1.7 + 1) * 0.05
        part(o, 'prop').rotation.z = f.t * 34
      },
    },
    drifter: {
      make: drifter,
      radius: 7,
      reach: 230,
      play(o, _p, f) {
        const g = part(o, 'bag')
        g.rotation.z = Math.sin(f.t * 1.1) * 0.09
        g.rotation.x = Math.sin(f.t * 0.8) * 0.06
      },
    },
    jay: {
      make: jay,
      radius: 3.4,
      reach: 110,
      play(o, _p, f) {
        const flap = Math.sin(f.t * 13)
        part(o, 'wingL').rotation.z = -flap * 0.7
        part(o, 'wingR').rotation.z = flap * 0.7
        part(o, 'jay').rotation.x = 0.2
      },
    },
    gate: {
      make: gate,
      radius: 9,
      reach: 120,
      always: true,
      play(o, p, f, m) {
        const up = 5.9
        const to = p.active ? 0 : p.cue ? up * (1 - ease(0.15, 1, p.warn)) : up
        if (!m.b) {
          m.a = to
          m.b = 1
        }
        m.a += (to - m.a) * Math.min(1, f.dt * (p.active ? 14 : 4))
        o.position.y = -2.6 + m.a
        part(o, 'panel').position.x = p.cue ? Math.sin(f.t * 40) * 0.03 : 0
      },
    },
    turtle: {
      make: turtle,
      radius: 3,
      reach: 70,
      play(o, _p, f) {
        for (let k = 0; k < 4; k++)
          part(o, `fin${k}`).rotation.set(
            0,
            Math.sin(f.t * 3 + (k % 3 ? 2 : 0)) * 0.5,
            0,
          )
        part(o, 'turtle').rotation.z = Math.sin(f.t * 1.3) * 0.1
      },
    },
    carp: {
      make: carp,
      radius: 3,
      reach: 70,
      play(o, _p, f) {
        part(o, 'tail').rotation.y = Math.PI / 2 + Math.sin(f.t * 11) * 0.5
        part(o, 'carp').rotation.y = Math.PI + Math.sin(f.t * 11 + 1) * 0.1
      },
    },
    spray: { make: rainbow, radius: 11, reach: 110 },
    ice: {
      make: patch(12.5, 5.6, '#ffffff', '#a9dcff', 9),
      radius: 9,
      reach: 90,
    },
    tractor: {
      make: tractor,
      radius: 6,
      reach: 130,
      play(o, _p, f, m) {
        const r = [0.95, 0.95, 0.5, 0.5, 0.55, 0.55]
        r.forEach((v, i) => (part(o, `w${i}`).rotation.x = m.far / v))
        part(o, 'rig').rotation.z = Math.sin(f.t * 8) * 0.012
        part(o, 'hitch').rotation.y = Math.sin(f.t * 1.5) * 0.24
        part(o, 'hitch').rotation.z = Math.sin(f.t * 3 + 1) * 0.05
      },
    },
  }

  // Things with a place of their own.
  const mine: { a: Actor; play(f: Frame, o: T.Object3D): boolean | void }[] = []
  const stand = (
    make: (far: boolean) => T.Group,
    radius: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    play: (f: Frame, o: T.Object3D) => boolean | void,
    reach?: number,
  ) => {
    const a = { ...actor(make, phone, radius), reach }
    a.rig.root.position.set(x, y, z)
    a.rig.root.rotation.y = -yaw
    a.at.set(x, y, z)
    mine.push({ a, play })
  }

  const top = spot(stage, ...TOWER_AT)
  stand(
    crown,
    8,
    top.x,
    top.y + TOWER.high + TOWER.r * 0.86,
    top.z,
    top.yaw,
    (f, o) => {
      if (f.lap >= 3) return false
      // It breathes in its sleep, and wobbles on the second lap.
      const g = part(o, 'fruit')
      g.rotation.z = Math.sin(f.t * 1.4) * (f.lap === 2 ? 0.075 : 0.015)
      g.rotation.y = Math.sin(f.t * 0.5) * 0.12
      g.scale.y = 1 + Math.sin(f.t * 1.1) * 0.012
    },
  )

  const house = spot(stage, ...HOUSE)
  const along = (d: number, out: number) => ({
    x: house.x + Math.cos(house.yaw) * d - Math.sin(house.yaw) * out,
    z: house.z + Math.sin(house.yaw) * d + Math.cos(house.yaw) * out,
  })
  const seat = along(-4.1, 2.2)
  stand(
    porch,
    4,
    seat.x,
    house.y + 0.95,
    seat.z,
    house.yaw,
    (f, o) => {
      part(o, 'swing').rotation.x = Math.sin(f.t * 1.6) * 0.16
      part(o, 'bill').rotation.z = 0.15 + Math.sin(f.t * 6) * 0.4
      part(o, 'carolyn').rotation.z = -0.15 + Math.sin(f.t * 6 + 1) * 0.4
    },
    90,
  )

  const hall = stage.onRoad((172 + 256) / 2)
  // The floor climbs a little on its way through.
  const climb = Math.atan2(stage.onRoad(256).y - stage.onRoad(172).y, 84)
  stand(
    belts,
    50,
    hall.x,
    hall.y + 0.03,
    hall.z,
    hall.yaw,
    (f, o) => {
      o.rotation.set(climb, -hall.yaw, 0, 'YXZ')
      part(o, 'fast').position.z = -((f.t * 9) % SLAT)
      part(o, 'slow').position.z = -((f.t * 2.2) % SLAT)
      part(o, 'rail').position.z = -((f.t * 3.4) % 5.6)
    },
    30,
  )

  const t = railway(stage)
  const span = TRACK.to - TRACK.from + WAGON * 2
  const cycle = Math.max(span, WAGON * WAGONS + 34)
  stand(
    train,
    62,
    t.x,
    t.y + 0.2,
    t.z,
    t.yaw + Math.PI / 2,
    (f, o) => {
      // It heads west, from the packing shed to the depot, and round again.
      const head = (f.t * 7.5) % cycle
      let any = false
      for (let i = 0; i < WAGONS; i++) {
        const g = part(o, `c${i}`)
        const d = (((head - i * WAGON) % cycle) + cycle) % cycle
        const k = TRACK.to - 2 - d
        const seen = k > TRACK.from - 2 && k < TRACK.to - 2
        g.visible = seen
        any ||= seen
        // The model's front is +z, which lies to the west of here.
        g.position.set(0, Math.sin(f.t * 9 + i) * 0.02, -k)
      }
      return any
    },
    90,
  )

  const w = spot(stage, WHEEL.e, WHEEL.n, WHEEL.face)
  stand(wheel, WHEEL.r + 3, w.x, w.y + WHEEL.r + 3.4, w.z, w.yaw, (f, o) => {
    const a = f.t * 0.22
    part(o, 'wheel').rotation.z = a
    for (let i = 0; i < 10; i++) {
      const q = a + (i / 10) * TAU + Math.PI / 10
      const cab = part(o, `cab${i}`)
      cab.position.set(Math.cos(q) * WHEEL.r, Math.sin(q) * WHEEL.r, 0)
      cab.rotation.z = Math.sin(f.t * 1.3 + i) * 0.08
    }
  })

  // Round and round above the leap, beside the flyers and across their way.
  const sky = spot(stage, 118, 66, 0)
  stand(
    geese,
    20,
    sky.x,
    26,
    sky.z,
    0,
    (f, o) => {
      const a = f.t * 0.2
      const [x, z] = [Math.cos(a) * 62, Math.sin(a) * 27]
      o.position.set(sky.x + x, 25 + Math.sin(f.t * 0.4) * 2, sky.z + z)
      o.rotation.set(0, Math.atan2(Math.sin(a) * 62, -Math.cos(a) * 27), 0)
      for (let i = 0; i < 8; i++) {
        const flap = Math.sin(f.t * (i === 7 ? 9 : 5.5) - i * 0.8) * 0.55
        part(o, `g${i}l`).rotation.z = -flap
        part(o, `g${i}r`).rotation.z = flap
      }
    },
    190,
  )

  const base = MACHINES.map(([e, n, face]) => spot(stage, e, n, face))
  const centre = base.reduce(
    (v, m) => v.add(new T.Vector3(m.x / base.length, 0, m.z / base.length)),
    new T.Vector3(),
  )
  const mill = spot(stage, ...PUMP)
  const speed = { a: 0 }
  stand(blades, 150, centre.x, 0, centre.z, 0, (f, o) => {
    speed.a += f.dt * (f.lap >= 3 ? 11 : 1.2)
    base.forEach((m, i) => {
      const head = part(o, `head${i}`)
      head.position.set(
        m.x - centre.x,
        land.height(m.x, m.z) + MACHINE,
        m.z - centre.z,
      )
      // Each head looks slowly round, nodding down at the trees.
      head.rotation.set(0.1, -m.yaw + Math.sin(f.t * 0.18 + i) * 0.7, 0, 'YXZ')
      part(o, `prop${i}`).rotation.z = speed.a * (1 + (i % 3) * 0.08) + i
    })
    const vane = part(o, 'vane')
    vane.position.set(mill.x - centre.x, mill.y + HUB, mill.z - centre.z)
    vane.rotation.y = -mill.yaw + Math.sin(f.t * 0.23) * 0.35
    part(o, 'rotor').rotation.z = f.t * 1.7
  })

  const icy = frozen(track)
  // The flume, the packing house and the arches of the town freeze as well.
  const cold = eaves(stage)
  const mid = stage.onRoad(40)
  stand(
    () => {
      const root = joint(null, 0, 0, 0)
      joint(root, 0, 0, 0, (b) => icicles(b, cold, mid.x, mid.y, mid.z))
      return root
    },
    90,
    mid.x,
    mid.y,
    mid.z,
    0,
    (f) => f.lap >= 3,
    60,
  )
  heaters(stage).forEach((list, group) => {
    if (!list.length) return
    let r = 0
    for (const [x, , z] of list)
      r = Math.max(r, Math.hypot(x - list[0][0], z - list[0][2]))
    stand(
      flames(list, icy[group] ?? []),
      r + 2,
      ...list[0],
      0,
      (f, o) => {
        if (f.lap < 3) return false
        for (let k = 0; k < 4; k++) {
          const flick =
            Math.sin(f.t * (7 + k) + k * 2) * 0.12 +
            Math.sin(f.t * 17 + k * 5) * 0.08
          part(o, `f${k}`).scale.set(1, 1 + flick * 0.5, 1)
        }
      },
      110,
    )
  })

  const poses = castRoles(track, phone, roles, {
    actors: mine.map((m) => m.a),
    play(f) {
      for (const m of mine) {
        m.a.live = m.play(f, m.a.rig.root) !== false
        m.a.at.copy(m.a.rig.root.position)
      }
    },
  })
  return poses
}
