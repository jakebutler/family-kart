// What a station is made of underfoot: seams with rivets, hatches, grilles,
// lamps, scuffs, and windows from which those inside wave at the traffic.
import { SEGUNDO as S, WALKWAYS } from '../../../../gp/courses/segundo'
import { at as land } from '../../../../gp/track'
import { onMag } from '../../mag'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { between, C } from './draw'

type Pen = (b: Bag, far: boolean, n: number) => void

/** A flat disc, `high` metres thick, with its top at that height. */
const disc = (
  b: Bag,
  tone: string,
  x: number,
  z: number,
  r: number,
  high: number,
  sides: number,
) => b.tube(tone, x, -0.02, z, r, x, high, z, r * 0.97, sides)

const DARK = '#2b313b'
const STEEL = '#c3ccd7'

/** Where two modules meet: a strip of rubber between two rows of rivets. */
const seam: Pen = (b, far, n) => {
  b.kind = KIND.rubber
  b.box(DARK, 0, 0.01, 0, 14.6, 0.05, 0.42)
  b.kind = KIND.steel
  for (const s of [-1, 1]) b.box(STEEL, 0, 0.01, s * 0.42, 14.6, 0.06, 0.4)
  if (far) return
  for (const s of [-1, 1])
    for (let i = 0; i < 25; i++)
      disc(b, '#8b96a5', -7.1 + i * 0.592, s * 0.44, 0.075, 0.065, 7)
  b.kind = KIND.gloss
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      b.box(
        (i + n) % 2 ? C.yellow : DARK,
        s * (7.05 - i * 0.3),
        0.012,
        0,
        0.3,
        0.055,
        0.43,
      )
}

/** The way in, for whoever lost the key to the front door. */
const hatch: Pen = (b, far, n) => {
  const sides = far ? 10 : 32
  b.kind = KIND.gloss
  disc(b, n % 2 ? C.orange : C.teal, 0, 0, 1.36, 0.03, sides)
  b.kind = KIND.steel
  disc(b, DARK, 0, 0, 1.18, 0.034, sides)
  disc(b, '#dfe5ec', 0, 0, 1.1, 0.045, sides)
  if (far) return
  disc(b, '#aab4c4', 0, 0, 0.78, 0.05, sides)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    disc(b, '#7b8797', Math.cos(a) * 0.94, Math.sin(a) * 0.94, 0.07, 0.065, 6)
  }
  // A small round window, and a wheel to turn.
  b.kind = KIND.plain
  b.glow = 0.8
  disc(b, '#ffd98a', 0, 0, 0.3, 0.056, 18)
  b.glow = 0
  b.kind = KIND.gloss
  const ring = Array.from({ length: 21 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2
    return [Math.cos(a) * 0.56, 0.07, Math.sin(a) * 0.56] as const
  })
  pipe(b, C.red, ring, 0.035, 6)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2
    const [x, z] = [Math.cos(a), Math.sin(a)]
    b.tube(
      C.red,
      x * 0.3,
      0.07,
      z * 0.3,
      0.03,
      x * 0.56,
      0.07,
      z * 0.56,
      0.03,
      5,
    )
  }
}

/** Warm air comes out here. Cats know every one of them. */
const grille: Pen = (b, far) => {
  b.kind = KIND.steel
  b.box('#dfe5ec', 0, 0.01, 0, 2.7, 0.05, 1.7)
  b.kind = KIND.rubber
  b.box('#14181f', 0, 0.016, 0, 2.4, 0.05, 1.4)
  if (far) return
  b.kind = KIND.steel
  for (let i = 0; i < 11; i++)
    b.box('#8b96a5', -1.1 + i * 0.22, 0.026, 0, 0.07, 0.05, 1.4)
  for (const x of [-1.27, 1.27])
    for (const z of [-0.77, 0.77]) disc(b, '#7b8797', x, z, 0.06, 0.05, 6)
}

/** Who looks up through the floor: drawn standing, then laid down flat. */
const VIEWS: Pen[] = [
  // Somebody with both arms in the air.
  (b) => {
    ball(b, '#6b3a2a', 0, 0.42, 0, 0.26, 0.28, 16, 10)
    b.tube('#6b3a2a', 0, -0.8, 0, 0.42, 0, 0.06, 0, 0.3, 12)
    for (const s of [-1, 1]) {
      b.tube('#6b3a2a', s * 0.26, 0, 0, 0.1, s * 0.66, 0.32, 0, 0.09, 8)
      b.tube('#6b3a2a', s * 0.66, 0.32, 0, 0.09, s * 0.62, 0.74, 0, 0.1, 8)
    }
  },
  // A cat in the warm.
  (b) => {
    ball(b, '#4a2f28', -0.36, 0.12, 0, 0.32, 0.3, 16, 10)
    for (const s of [-1, 1])
      b.tube(
        '#4a2f28',
        -0.36 + s * 0.2,
        0.3,
        0,
        0.14,
        -0.36 + s * 0.26,
        0.62,
        0,
        0.01,
        6,
      )
    ball(b, '#4a2f28', 0.3, -0.34, 0, 0.6, 0.42, 18, 10)
    pipe(
      b,
      '#4a2f28',
      [
        [0.8, -0.3, 0],
        [1.12, 0, 0],
        [1.04, 0.5, 0],
        [0.8, 0.56, 0],
      ],
      0.09,
      8,
    )
  },
  // A plant, and a cup of tea beside it.
  (b) => {
    b.tube('#7a4a2a', -0.3, -0.8, 0, 0.26, -0.3, -0.3, 0, 0.36, 12)
    for (let i = 0; i < 7; i++) {
      const a = 0.3 + (i / 6) * 2.5
      b.tube(
        '#2f6b41',
        -0.3,
        -0.3,
        0,
        0.05,
        -0.3 + Math.cos(a) * 0.8,
        -0.24 + Math.sin(a) * 0.95,
        0,
        0.11,
        7,
      )
    }
    b.tube('#5a3a4a', 0.76, -0.8, 0, 0.2, 0.76, -0.34, 0, 0.26, 12)
    pipe(
      b,
      '#5a3a4a',
      [
        [0.98, -0.42, 0],
        [1.2, -0.5, 0],
        [1.14, -0.7, 0],
        [0.94, -0.72, 0],
      ],
      0.05,
      6,
    )
  },
]

const skylight: Pen = (b, far, n) => {
  b.kind = KIND.gloss
  b.box('#f1f4f8', 0, 0.01, 0, 3.1, 0.05, 2.3)
  b.kind = KIND.plain
  b.glow = 0.75
  b.box(['#ffcf8a', '#ffe2a8', '#ffc27a'][n % 3], 0, 0.02, 0, 2.7, 0.05, 1.9)
  b.glow = 0
  if (far) return
  const from = b.pos.length
  VIEWS[n % VIEWS.length](b, far, n)
  b.rework(from, (v) => v.set(v.x, 0.05 + v.z * 0.02, -v.y))
  b.kind = KIND.steel
  for (const x of [-1.42, 1.42])
    for (const z of [-1.02, 0, 1.02]) disc(b, '#8b96a5', x, z, 0.06, 0.05, 6)
}

/** Lamps let into the floor, as on a runway, and what karts leave behind. */
const lamps: Pen = (b, far, n) => {
  b.kind = KIND.steel
  for (const x of [-6.2, -1.5, 1.5, 6.2]) {
    disc(b, '#5b6675', x, 0, 0.22, 0.03, far ? 6 : 16)
    b.kind = KIND.plain
    b.glow = 1
    ball(
      b,
      Math.abs(x) > 3 ? '#ffb347' : '#8ff0ff',
      x,
      0.02,
      0,
      0.14,
      0.06,
      far ? 6 : 12,
      far ? 3 : 6,
    )
    b.glow = 0
    b.kind = KIND.steel
  }
  if (far) return
  b.kind = KIND.rubber
  for (let i = 0; i < 7; i++) {
    const h = hash(n * 7.3 + i * 3.1)
    const x = (hash(n * 3.7 + i * 5.9) - 0.5) * 11
    b.box(
      '#6b788b',
      x,
      0.004,
      (h - 0.5) * 3,
      0.02 + h * 0.04,
      0.01,
      0.8 + h * 2.2,
      { y: (hash(i + n) - 0.5) * 0.9 },
    )
  }
}

type V = readonly [number, number, number]

/** The road as it lies at a place, also where it curls up into a bowl. */
function onRoad(stage: Stage, s: number, lat: number) {
  const spot = (d: number, l: number) => land(stage.track, s + d, l)
  const p = spot(0, lat)
  const to = (d: number, l: number): V => {
    const [a, b] = [spot(-d, lat - l), spot(d, lat + l)]
    const v = [b.x - a.x, b.y - a.y, b.z - a.z] as const
    const n = Math.hypot(...v)
    return [v[0] / n, v[1] / n, v[2] / n]
  }
  const [f, r] = [to(0.6, 0), to(0, 0.6)]
  const up: V = [
    r[1] * f[2] - r[2] * f[1],
    r[2] * f[0] - r[0] * f[2],
    r[0] * f[1] - r[1] * f[0],
  ]
  const k = up[1] < 0 ? -1 : 1
  return {
    at: [p.x, p.y, p.z] as V,
    up: [up[0] * k, up[1] * k, up[2] * k] as V,
    ahead: f,
  }
}

/** A rib across the road that follows its curve, with bolts on both sides. */
function rib(stage: Stage, s: number, tone: string, half: number) {
  const { leftW, rightW } = between(stage, s)
  const [l0, l1] = [0.35 - leftW, rightW - 0.35]
  stage.plot.at(s).forEach((b, level) => {
    const n = level ? 8 : 22
    b.kind = KIND.steel
    const c = ink(tone)
    const line = [-half - 0.04, -half, half, half + 0.04].map((d, j) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const p = land(stage.track, s + d, l0 + ((l1 - l0) * i) / n)
        return b.vert(p.x, p.y + (j % 3 ? 0.055 : 0), p.z, c)
      }),
    )
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < n; i++)
        b.quad(line[j][i], line[j][i + 1], line[j + 1][i], line[j + 1][i + 1])
    b.kind = KIND.plain
  })
  const many = Math.floor((l1 - l0) / 0.95)
  for (let i = 0; i <= many; i++) {
    const f = onRoad(stage, s, l0 + 0.15 + ((l1 - l0 - 0.3) * i) / many)
    stage.plot.at(s).forEach((b, level) => {
      // Every fourth bolt is a lamp.
      const lamp = i % 4 === 2
      if (level && !lamp) return
      b.lodge(f.at, f.up, f.ahead)
      if (lamp) {
        b.kind = KIND.plain
        b.glow = 1
        ball(b, '#ffd27a', 0, 0.05, 0, 0.13, 0.06, level ? 6 : 12, 4)
        b.glow = 0
      } else {
        b.kind = KIND.steel
        disc(b, '#7b8797', 0, 0, 0.09, 0.075, 7)
      }
      b.home()
      b.kind = KIND.plain
    })
  }
}

/** Ribs, hatches and lamps on the roads of the station that are not the wheel. */
export function* ribs(stage: Stage) {
  const put = (s: number, lat: number, draw: Pen, n: number) => {
    const f = onRoad(stage, s, lat)
    stage.plot.at(s).forEach((b, level) => {
      b.lodge(f.at, f.up, f.ahead)
      draw(b, level === 1, n)
      b.home()
      b.kind = KIND.plain
    })
  }
  // The dish: a rib between any two petals, and little doors for the cleaner.
  let n = 0
  for (let s = S.gap; s < S.dish + 4; s += 8, n++) {
    rib(stage, s, '#aab7cc', 0.16)
    const { leftW } = between(stage, s)
    put(s + 4, 1.4 - leftW, n % 2 ? grille : hatch, n)
    if (n % 4 === 3) yield 'ribs of the dish'
  }
  // The dock, the module after the leap, and the hall with the shields.
  for (const [a, e] of [
    [S.up + 8, S.leap[0] - 10],
    [S.leap[1] + 8, S.gap - 8],
    [S.wheel + 3, S.hatch - 3],
  ])
    for (let s = a; s < e; s += 5, n++) {
      rib(stage, s, STEEL, 0.2)
      const side = n % 2 ? 1 : -1
      if (s + 2.5 < e) {
        put(s + 2.5, side * 4.6, n % 3 ? skylight : hatch, n)
        put(s + 2.5, -side * 4.2, grille, n)
      }
    }
  yield 'ribs of the docks'
  // Frames round the solar panels.
  for (let s = S.dish + 12; s < S.solar - 2; s += 8) rib(stage, s, STEEL, 0.14)
  yield 'frames of the panels'
}

/** Everything that lies on the road round the wheel, module by module. */
export function* plating(stage: Stage) {
  const [s0, s1] = [S.lab + 7, S.wheel - 7]
  const step = 3.6
  const put = (s: number, lat: number, draw: Pen, n: number) => {
    const f = onMag(stage.track, s, lat)
    stage.plot.at(s).forEach((b, level) => {
      b.lodge([f.x, f.y, f.z], [f.ux, f.uy, f.uz], [f.fx, f.fy, f.fz])
      draw(b, level === 1, n)
      b.home()
      b.kind = KIND.plain
    })
  }
  /** Walkways move there, and nothing else fits. */
  const busy = (s: number, lat: number) =>
    WALKWAYS.some(
      ([a, e], i) => s > a - 3 && s < e + 3 && (i ? lat > 0 : lat < 0),
    )
  const parts = [hatch, skylight, grille, skylight]
  for (let s = s0, n = 0; s < s1; s += step, n++) {
    if (n % 3 === 0) put(s, 0, seam, n)
    else {
      put(s, 0, lamps, n)
      const side = n % 2 ? 1 : -1
      const lat = side * (3.2 + hash(n * 2.3) * 1.4)
      if (!busy(s, lat)) put(s, lat, parts[n % 4], n)
      if (n % 3 === 2 && !busy(s, -lat)) put(s, -lat, parts[(n + 2) % 4], n + 1)
    }
    if (n % 12 === 11) yield 'plating'
  }
}
