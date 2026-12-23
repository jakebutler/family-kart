import { type Bag, ink } from '../../mesh'
import { joint } from '../../rig'
import { reach } from '../../land'
import type { Stage } from '../../stage'
import { loft, neon } from './shops'
import {
  bar,
  BUTTER,
  CORAL,
  CREAM,
  CYAN,
  lookNeon,
  MAT,
  off,
  type P3,
  PINK,
  WHITE,
} from './kit'
import { bulb } from './timber'
import { between } from './wave'

/** Where bulbs hang. They run in three groups, one after the other. */
const chasing: [P3, string][] = []
const HOT = ['#ffcf5a', '#ff6a4a', '#ff5fae', '#48dcf5']

/** A trestle of two chords and a zigzag, along a list of points. */
function truss(
  b: Bag,
  far: boolean,
  low: readonly P3[],
  high: readonly P3[],
  color = WHITE,
  edge = CORAL,
) {
  b.kind = MAT.gloss
  b.glow = 0.1
  for (let i = 0; i + 1 < low.length; i++) {
    bar(b, edge, low[i], low[i + 1], 0.2, far ? 3 : 4)
    bar(b, color, high[i], high[i + 1], 0.18, far ? 3 : 4)
    if (far) continue
    bar(b, color, low[i], high[i], 0.11, 3)
    bar(
      b,
      color,
      i % 2 ? low[i] : high[i],
      i % 2 ? high[i + 1] : low[i + 1],
      0.1,
      3,
    )
  }
  b.glow = 0
  b.kind = MAT.plain
}

/**
 * A great arch over the road, with its feet `l` metres left and `r` metres
 * right, as high as `top` above the road there.
 */
function arch(
  stage: Stage,
  s: number,
  l: number,
  r: number,
  top: number,
  i: number,
  foot = -3,
) {
  const p = stage.sample(s)
  const ground = (lat: number) => {
    const [x, , z] = off(p, lat)
    return Math.max(foot, stage.land.height(x, z) - p.y - 0.4)
  }
  const N = 10
  const at = (u: number, out: number): P3 => {
    const a = Math.PI * u
    const [mid, half] = [(r - l) / 2, (r + l) / 2]
    const spring = Math.max(1.5, top - 7)
    const lat = mid - Math.cos(a) * (half + out)
    const up = spring + Math.sin(a) * (top - spring + out)
    const h = Math.hypot(p.nx, p.nz) || 1
    return [p.x - (p.nx / h) * lat, p.y + up, p.z - (p.nz / h) * lat]
  }
  const low = Array.from({ length: N + 1 }, (_, k) => at(k / N, 0))
  const high = Array.from({ length: N + 1 }, (_, k) => at(k / N, 1.3))
  const down = (q: P3, lat: number): P3 => [q[0], p.y + ground(lat), q[2]]
  stage.plot.at(s).forEach((b, far) => {
    truss(b, !!far, low, high)
    // Legs, braced.
    for (const [a, c, lat] of [
      [low[0], high[0], -l],
      [low[N], high[N], r],
    ] as const) {
      const [a1, c1] = [down(a, lat), down(c, lat)]
      const parts = Math.max(1, Math.round((a[1] - a1[1]) / 4))
      const on = (x: P3, y: P3, u: number): P3 => [
        x[0] + (y[0] - x[0]) * u,
        x[1] + (y[1] - x[1]) * u,
        x[2] + (y[2] - x[2]) * u,
      ]
      truss(
        b,
        !!far,
        Array.from({ length: parts + 1 }, (_, k) => on(a1, a, k / parts)),
        Array.from({ length: parts + 1 }, (_, k) => on(c1, c, k / parts)),
      )
    }
  })
  for (let k = 0; k < 22; k++) {
    const q = at((k + 0.5) / 22, -0.35)
    chasing.push([q, HOT[(i + (k >> 1)) % 4]])
  }
  stage.lamp(p, HOT[i % 4], 14, 1.2, top - 2)
}

/** Walls of white trestle beside the road, as high as a house. */
function walls(
  stage: Stage,
  s0: number,
  s1: number,
  step: number,
  tall: number,
  sides: readonly number[] = [-1, 1],
) {
  for (let s = s0, i = 0; s < s1; s += step, i++)
    for (const side of sides) {
      const [p, q] = [stage.sample(s), stage.sample(Math.min(s1, s + step))]
      const at = (r: typeof p, up: number, out = 0): P3 =>
        off(r, side * (reach(r, side) + 1.1 + out), up)
      stage.plot.at(s).forEach((b, far) => {
        b.kind = MAT.wood
        bar(b, WHITE, at(p, -1.4), at(p, tall), 0.2, far ? 3 : 4)
        bar(b, CORAL, at(p, tall), at(q, tall), 0.22, far ? 3 : 4)
        if (!far) {
          bar(b, WHITE, at(p, tall * 0.52), at(q, tall * 0.52), 0.13, 3)
          bar(b, CREAM, at(p, 1.2), at(q, tall - 0.2), 0.11, 3)
          bar(b, CREAM, at(q, 1.2), at(p, tall - 0.2), 0.11, 3)
          // A strut that leans on the outside.
          bar(b, CREAM, at(p, -1.6, 2.6), at(p, tall * 0.7), 0.12, 3)
        }
        b.kind = MAT.plain
      })
      const n = Math.round(step / 1.4)
      for (let k = 0; k < n; k++) {
        const [a, c] = [at(p, tall + 0.36), at(q, tall + 0.36)]
        const u = k / n
        chasing.push([
          [
            a[0] + (c[0] - a[0]) * u,
            a[1] + (c[1] - a[1]) * u,
            a[2] + (c[2] - a[2]) * u,
          ],
          HOT[side > 0 ? 0 : 2],
        ])
      }
    }
}

/** A strip of paint or iron on the road. */
function ribbon(
  stage: Stage,
  s0: number,
  s1: number,
  lat: number,
  wide: number,
  color: (i: number) => string,
  kind: number,
  up = 0.05,
) {
  for (let s = s0, i = 0; s < s1; s += 2, i++) {
    const [p, q] = [stage.sample(s), stage.sample(Math.min(s1, s + 2))]
    stage.plot.both(s, (b) => {
      b.kind = kind
      const c = ink(color(i))
      const v = [
        off(p, lat - wide / 2, up),
        off(p, lat + wide / 2, up),
        off(q, lat - wide / 2, up),
        off(q, lat + wide / 2, up),
      ].map((o) => b.vert(o[0], o[1], o[2], c))
      b.quad(v[0], v[1], v[2], v[3])
      b.kind = MAT.plain
    })
  }
}

/** A shed over the track: dark, striped with neon, and then the drop. */
function shed(stage: Stage, s0: number, s1: number) {
  const N = 12
  const ring = (s: number, k: number): P3[] => {
    const p = stage.sample(s)
    const [l, r] = [reach(p, -1) + 1.4, reach(p, 1) + 1.4]
    const [mid, half] = [(r - l) / 2, ((r + l) / 2) * k]
    return Array.from({ length: N + 1 }, (_, i) => {
      const a = (i / N) * Math.PI
      const c = Math.cos(a)
      // Upright walls and a flat round roof.
      const lat = mid + Math.sign(c) * Math.abs(c) ** 0.45 * half
      return off(p, lat, -1 + Math.max(0, Math.sin(a)) ** 0.62 * 9.6 * k)
    })
  }
  const step = (s1 - s0) / 7
  for (let j = 0; j < 7; j++) {
    const [a, c] = [s0 + j * step, s0 + (j + 1) * step]
    stage.plot.at(a).forEach((b, far) => {
      b.kind = MAT.wood
      loft(b, () => (j % 2 ? CREAM : CORAL), [ring(a, 1.05), ring(c, 1.05)])
      b.kind = MAT.plain
      b.glow = 0.16
      loft(b, (_, k) => ((k + j) % 2 ? '#ff7fa8' : '#5b4bb0'), [
        ring(c, 1),
        ring(a, 1),
      ])
      b.glow = 0
      const tube = ring(a + step / 2, 0.985)
      if (!far || j % 2)
        neon(b, [PINK, CYAN, BUTTER][j % 3], tube.slice(1, -1), 0.13)
    })
    stage.lamp(
      stage.sample(a + step / 2),
      [PINK, CYAN, '#ffb84a'][j % 3],
      10,
      1.2,
      5,
    )
  }
  // The rims at both ends.
  for (const s of [s0, s1])
    stage.plot.at(s === s1 ? s - 1 : s).forEach((b) => {
      const low = ring(s, 1)
      const lip = ring(s, 1.07)
      b.glow = 0.2
      loft(
        b,
        (_, k) => (k % 2 ? BUTTER : CORAL),
        s === s0 ? [low, lip] : [lip, low],
      )
      b.glow = 0
    })
  const p = stage.sample(s0)
  const [x, y, z] = off(p, (reach(p, 1) - reach(p, -1)) / 2, 10.6)
  const [dx, dz] = [Math.sin(p.yaw) * 0.6, -Math.cos(p.yaw) * 0.6]
  stage.signs.add(
    'TOO LATE NOW',
    lookNeon('#5c1230', BUTTER, '#ffe27a'),
    x - dx,
    y,
    z - dz,
    p.yaw,
    12,
    2.8,
  )
}

/** Neon below the bridge at the foot of the lift, where it is dark at noon. */
function under(stage: Stage) {
  const bridge = stage.sample(614)
  const y = bridge.y - 1.5
  stage.plot.both(100, (b) => {
    for (const [i, n] of [87, 91, 95, 99].entries())
      neon(
        b,
        [PINK, BUTTER, CYAN, PINK][i],
        [
          [-9.4, y - 0.9, -n],
          [-6, y, -n],
          [6, y, -n],
          [9.4, y - 0.9, -n],
        ],
        0.14,
      )
  })
}

/** Everything that stands beside and above the coaster. */
export function* structure(stage: Stage) {
  chasing.length = 0
  // The lift: a tunnel of white timber, with a chain down its middle.
  walls(stage, 104, 156, 5.2, 5.4)
  yield 'lift walls'
  for (const [i, s] of [108, 125, 142].entries())
    arch(stage, s, 10.6, 10.6, 10.5, i)
  ribbon(stage, 102, 160, 0, 1.1, () => '#2c3148', MAT.metal)
  for (let s = 102.6, i = 0; s < 160; s += 0.95, i++) {
    const p = between(stage, s)
    const [x, y, z] = off(p, 0, 0.07)
    stage.plot.at(s).forEach((b, far) => {
      if (far) return
      b.place(x, y, z, p.yaw)
      b.kind = MAT.metal
      b.box(BUTTER, 0, 0, 0, i % 2 ? 0.26 : 0.52, 0.08, 0.72, { x: p.pitch })
      b.kind = MAT.plain
      b.home()
    })
  }
  yield 'chain'
  // Round the top, then through the shed.
  for (const [i, s] of [170, 187, 205].entries()) {
    const p = stage.sample(s)
    arch(stage, s, reach(p, -1) + 1.6, reach(p, 1) + 1.6, 11.5, i + 1)
  }
  yield 'arches'
  shed(stage, 220, 248)
  yield 'shed'
  // The drop: arches that hold the high track, and the train runs inside.
  for (const [i, s, top] of [
    [0, 273, 13],
    [1, 282, 14.5],
    [2, 292, 18],
    [3, 330, 16],
    [0, 340, 15],
  ])
    arch(stage, s, s < 300 ? 20.4 : 16.6, 10.2, top, i, s < 300 ? -12 : -0.8)
  yield 'drop'
  // Five more hold the lamps over the bowl.
  for (const [i, s] of [388, 414, 440, 466, 492].entries()) {
    const p = stage.sample(s)
    arch(stage, s, reach(p, -1) + 1.7, reach(p, 1) + 1.4, 12.5, i)
  }
  yield 'bowl arches'
  walls(stage, 268, 300, 5.4, 3.6, [1])
  walls(stage, 344, 366, 5.5, 3.4)
  under(stage)
  // Red rails that lead down into the yawn.
  for (const lat of [-7, 6.6]) {
    ribbon(stage, 250, 302, lat, 0.8, () => '#d94a3a', MAT.gloss)
  }
}

/** The bulbs of the coaster: joints `run0`, `run1` and `run2`. */
export function chase(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let j = 0; j < 3; j++)
    joint(root, 0, 0, 0, (b) => {
      b.glow = 1
      chasing.forEach(([p, c], i) => {
        if (i % 3 !== j || (far && i % 2)) return
        bulb(b, c, p[0], p[1], p[2], far ? 0.3 : 0.24)
      })
    }).name = `run${j}`
  return root
}
