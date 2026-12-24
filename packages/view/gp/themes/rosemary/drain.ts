// The drain: a rusty pipe that a kart can drive all the way round, and the
// concrete that leads to it.
import { onMag, type MagLook } from '../../mag'
import { type Bag, hash, ink, KIND, noise2 } from '../../mesh'
import { ball, hoop, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { pick } from '../../course'
import { prop } from './draw'
import { R } from './layout'
import { rubberDuck } from './models'
import { CONCRETE, CREAM, GOLD, RED, ROYAL } from './palette'
import { lettering } from './room'

const { sin, cos, PI, abs, max } = Math
const [S0, S1] = R.pipe
const RAD = 7.4
/** Where daylight falls in through a grating: stations from the mouth. */
export const GRATES = [828, 862, 896, 924] as const

const RUST = ['#9a5a34', '#a8633a', '#8c4f2d', '#b06d40', '#97583a']
const TIN = ['#8b8f8e', '#7f8584', '#979a96']
const SLIME = ['#5f8a4a', '#6d9a52', '#507a42']

/** Rust that ran down for forty years, and a green line where the water was. */
export const drainLook = (): MagLook => ({
  kind: KIND.metal,
  cell: 1.16,
  row: 1,
  paint: ({ u, d, row, col, p }) => {
    const s = p.s
    const a = abs(u)
    for (const g of GRATES) if (a > 0.86 && abs(s - g) < 3.4) return '#cfe9f4'
    // A trickle on the floor, wandering a little.
    const wander = 0.03 * sin(d * 0.21) + 0.02 * sin(d * 0.53)
    if (abs(u - wander) < 0.055)
      return pick(['#5fa7ad', '#6fb6ba', '#548f9a'], row * 1.7)
    if (abs(u - wander) < 0.12)
      return pick(['#4f6a4a', '#5a7551'], row * 2.3 + col)
    const wet = noise2(col * 0.6 + 3, d * 0.09)
    const high = 0.26 + 0.05 * sin(d * 0.3 + (u > 0 ? 2 : 0))
    if (a < high && a > high - 0.06) return pick(SLIME, row * 1.3 + col)
    // Streaks run from the top toward the floor.
    const streak = noise2(col * 1.7 + (u > 0 ? 40 : 0), d * 0.04)
    if (streak > 0.6 && a > 0.3)
      return pick(['#c98550', '#bd7746'], col + row * 0.2)
    if (wet > 0.62) return pick(TIN, row * 0.7 + col * 1.9)
    return pick(RUST, Math.floor(row / 2) * 1.1 + col * 0.37)
  },
  // Light through the gratings, and a little that has lost its way.
  glow: ({ u, p }) => {
    let g = 0.05
    for (const at of GRATES) {
      const near = max(0, 1 - abs(p.s - at) / 3.4)
      if (abs(u) > 0.86) g = max(g, near > 0 ? 1 : 0)
    }
    return g
  },
  back: () => '#6b4a34',
  backKind: KIND.metal,
  thick: 0.4,
  ribs: {
    every: 7,
    color: (n) => (n % 3 ? '#6b4632' : '#7a7f7e'),
    glow: 0.03,
    wide: 0.55,
    out: 0.35,
    front: true,
  },
})

/** Draws on the wall of the pipe: +y points inward, +z back to the drivers. */
function onWall(
  stage: Stage,
  s: number,
  lat: number,
  draw: (b: Bag, far: boolean) => void,
  scale = 1,
) {
  const f = onMag(stage.track, s, lat)
  stage.plot.at(s).forEach((b, level) => {
    b.home()
    const from = b.pos.length
    draw(b, level === 1)
    b.rework(from, (v) => {
      const [x, y, z] = [v.x * scale, v.y * scale, v.z * scale]
      v.set(
        f.x + f.rx * x + f.ux * y - f.fx * z,
        f.y + f.ry * x + f.uy * y - f.fy * z,
        f.z + f.rz * x + f.uz * y - f.fz * z,
      )
    })
    b.kind = KIND.plain
    b.glow = 0
  })
}

const TOP = PI * RAD

function gratings(stage: Stage) {
  for (const s of GRATES)
    onWall(stage, s, TOP - 0.01, (b, far) => {
      b.kind = KIND.steel
      hoop(b, '#4a4f55', 0, 0, 0, 0.1, 0.1, 0.1, 4)
      const c = '#3f444b'
      for (let k = -3; k <= 3; k++) b.box(c, k * 0.92, 0.32, 0, 0.3, 0.42, 6.6)
      for (const z of [-3.2, -1.1, 1.1, 3.2])
        b.box(c, 0, 0.4, z, 6.4, 0.34, 0.34)
      if (far) return
      for (const x of [-3.1, 3.1])
        for (const z of [-3.2, 3.2])
          ball(b, '#8a6a4a', x, 0.62, z, 0.2, undefined, 8, 5)
      // What fell through and stayed.
      b.kind = KIND.foliage
      for (let k = 0; k < 9; k++) {
        const x = -2.8 + k * 0.7
        b.box(
          pick(SLIME, k),
          x,
          0.8 + hash(k + s) * 0.6,
          -2.4 + hash(k * 3 + s) * 4.6,
          0.09,
          1 + hash(k * 7) * 1.6,
          0.05,
          {
            z: (hash(k * 5) - 0.5) * 0.5,
          },
        )
      }
    })
}

/** Holes in the wall. Somebody is at home. */
function holes(stage: Stage) {
  const spots: [number, number, number][] = [
    [816, 12.5, 2.1],
    [838, -13, 1.8],
    [872, 14, 2.2],
    [884, -11.5, 1.6],
    [908, 11, 1.9],
    [932, -14, 2],
  ]
  spots.forEach(([s, lat, r], i) =>
    onWall(stage, s, lat, (b, far) => {
      const n = far ? 10 : 28
      b.kind = KIND.metal
      lathe(
        b,
        (_r, k) => (k % 5 ? '#7a4a30' : '#9a5a34'),
        0,
        -0.3,
        0,
        [
          [r * 1.24, 0],
          [r * 1.24, 0.9],
          [r * 1.05, 1.05],
          [r, 0.9],
          [r, 0.42],
        ],
        n,
      )
      b.kind = KIND.plain
      lathe(
        b,
        '#14100e',
        0,
        0.1,
        0,
        [
          [r * 1.02, 0],
          [0, 0.02],
        ],
        n,
      )
      // Eyes that were there first.
      b.glow = 0.9
      b.kind = KIND.bulb
      b.phase = 0.62 + hash(i) * 0.3
      for (const x of [-0.36, 0.36])
        ball(
          b,
          i % 2 ? '#ffe27a' : '#b8ff9a',
          x * r * 0.6,
          0.55,
          -0.1,
          0.3,
          undefined,
          far ? 5 : 12,
          far ? 4 : 8,
        )
      b.glow = 0
      b.kind = KIND.gloss
      for (const x of [-0.36, 0.36])
        ball(b, '#14100e', x * r * 0.6, 0.8, -0.1, 0.12, undefined, 8, 5)
      // A tongue of slime under the hole, down to the water.
      b.kind = KIND.wet
      const side = lat > 0 ? -1 : 1
      for (let k = 0; k < (far ? 2 : 5); k++)
        b.box(
          pick(SLIME, k + i),
          side * (r + 1.3 + k * 0.5),
          0.1,
          (k - 2) * 0.5,
          3 + hash(k + i) * 2.5,
          0.12,
          0.44,
        )
    }),
  )
}

/** Toadstools, a sock, a marble or two: what the rain brought. */
function finds(stage: Stage) {
  const caps = ['#ff7a5a', '#ffb84a', '#7fd6c4', '#c79af0']
  for (let i = 0; i < 16; i++) {
    const s = 812 + i * 8.1
    const lat = (i % 2 ? 1 : -1) * (8.6 + hash(i * 3.3) * 5)
    onWall(stage, s, lat, (b, far) => {
      for (let k = 0; k < (far ? 2 : 4); k++) {
        const [x, z] = [
          (hash(i + k * 5) - 0.5) * 2.4,
          (hash(i * 2 + k * 3) - 0.5) * 2.4,
        ]
        const h = 0.7 + hash(i * 7 + k) * 1.1
        const r = 0.34 + hash(i + k * 11) * 0.42
        b.kind = KIND.plain
        lathe(
          b,
          '#fff0d8',
          x,
          0,
          z,
          [
            [0.16, 0],
            [0.1, h * 0.6],
            [0.12, h],
          ],
          far ? 5 : 10,
        )
        // They glow, or nobody would find them.
        b.glow = 0.5
        b.kind = KIND.gloss
        lathe(
          b,
          caps[(i + k) % 4],
          x,
          h,
          z,
          [
            [0.1, -0.06],
            [r, -0.1],
            [r * 0.92, 0.12],
            [r * 0.5, 0.34],
            [0, 0.4],
          ],
          far ? 6 : 18,
        )
        b.glow = 0.7
        if (!far)
          for (let j = 0; j < 5; j++) {
            const a = j * 1.4
            ball(
              b,
              '#ffffff',
              x + sin(a) * r * 0.6,
              h + 0.22,
              z + cos(a) * r * 0.6,
              0.06,
              undefined,
              6,
              4,
            )
          }
        b.glow = 0
      }
    })
  }
  // One sock: see the boards in the stadium.
  onWall(stage, 856, -9.4, (b, far) => {
    b.kind = KIND.fabric
    pipe(
      b,
      RED,
      [
        [0, 0.5, 2.4],
        [0, 0.56, 0.8],
        [0.1, 0.5, -0.4],
        [0.9, 0.42, -1.2],
        [2.1, 0.4, -1.4],
      ],
      (u) => 0.72 - 0.16 * abs(u - 0.4),
      far ? 7 : 18,
    )
    if (far) return
    for (const z of [1.9, 1.2, 0.5]) b.box(CREAM, 0, 1.18, z, 1.0, 0.1, 0.3)
    ball(b, CREAM, 2.2, 0.42, -1.4, 0.6, undefined, 14, 8)
  })
  const marbles: [number, number, string][] = [
    [823, 9.4, '#ff5a4d'],
    [868, 8.8, '#46b4ff'],
    [902, -9.2, '#9be36a'],
    [916, 9.8, '#ffc531'],
  ]
  for (const [s, lat, tone] of marbles)
    onWall(stage, s, lat, (b, far) => {
      b.kind = KIND.glass
      b.phase = 0
      ball(
        b,
        (r, k) => ((k + r * 2) % 9 < 2 ? '#ffffff' : tone),
        0,
        0.9,
        0,
        0.95,
        undefined,
        far ? 8 : 26,
        far ? 5 : 16,
      )
    })
  // Paint that was wet in 1987.
  const words: [number, number, string, string][] = [
    [822, -9.5, 'ECHO!', '#ffd24a'],
    [842, 10, 'ECHO!', '#ffb84a'],
    [880, 10.5, 'MIND THE DUCK', '#7fd6c4'],
    [912, -10.5, 'NEARLY OUT', '#ff9ad0'],
  ]
  for (const [s, lat, text, tone] of words)
    onWall(stage, s, lat, (b, far) => {
      if (far) return
      b.glow = 0.3
      const from = b.pos.length
      lettering(b, text, 0, 0, 0, 1.7, tone, 0.05)
      // They lie along the wall, to be read on the way past.
      const side = lat > 0 ? 1 : -1
      b.rework(from, (v) =>
        v.set(-side * (v.y - 0.8), 0.12 + v.z * 0.2, -side * v.x),
      )
      b.glow = 0
    })
}

/** A web between the ribs, for the spider at 848. */
function web(stage: Stage) {
  const f = onMag(stage.track, 851, 0)
  prop(stage, 851, f.x, f.y + RAD, f.z, stage.sample(851).yaw, (b, far) => {
    b.kind = KIND.plain
    b.glow = 0.35
    const c = '#e8f2f6'
    const n = 13
    const at = (k: number, r: number) => {
      // It hangs in the upper half only, with a hole for karts.
      const a = PI * (0.06 + (k / (n - 1)) * 0.88)
      return [cos(a) * r, sin(a) * r, 0] as const
    }
    for (let k = 0; k < n; k++) {
      const [x0, y0] = at(k, 7.3)
      const [x1, y1] = at(k, 3.1)
      b.tube(c, x0, y0, 0, 0.035, x1, y1, 0, 0.028, 4)
    }
    for (let r = 3.1; r < 7.2; r += far ? 1.4 : 0.62)
      for (let k = 0; k + 1 < n; k++) {
        const [x0, y0] = at(k, r)
        const [x1, y1] = at(k + 1, r)
        const [mx, my] = [((x0 + x1) / 2) * 0.965, ((y0 + y1) / 2) * 0.965]
        b.tube(c, x0, y0, 0, 0.022, mx, my, 0, 0.022, 3)
        b.tube(c, mx, my, 0, 0.022, x1, y1, 0, 0.022, 3)
        if (!far && hash(k * 7 + r * 3) > 0.62) {
          b.kind = KIND.glass
          ball(b, '#dff4ff', mx, my, 0, 0.09, undefined, 7, 5)
          b.kind = KIND.plain
        }
      }
    b.glow = 0
  })
}

/** The mouth: concrete, a bent grating, and a sign that says do not. */
function mouth(stage: Stage) {
  const s = S0 - 3
  const p = stage.onRoad(s)
  prop(stage, s - 4, p.x, p.y, p.z, p.yaw, (b, far) => {
    const tone = (k: number) => pick(CONCRETE, k)
    const [W, H] = [17, 19]
    const mid = RAD
    b.kind = KIND.concrete
    // A wall with a round hole in it.
    const n = far ? 16 : 40
    const c = ink(tone(1))
    const outer = (a: number) => {
      const [x, y] = [cos(a), sin(a)]
      const k = Math.min(
        W / max(1e-3, abs(x)),
        (y > 0 ? H - mid : mid + 1.4) / max(1e-3, abs(y)),
      )
      return [x * k, mid + y * k] as const
    }
    for (let k = 0; k < n; k++) {
      const [a, e] = [(k / n) * PI * 2, ((k + 1) / n) * PI * 2]
      const r = RAD + 0.35
      const v = [
        b.vert(cos(a) * r, mid + sin(a) * r, 0, c, 0.9),
        b.vert(cos(e) * r, mid + sin(e) * r, 0, c, 0.9),
        b.vert(...outer(a), 0, c),
        b.vert(...outer(e), 0, c),
      ]
      b.tri(v[0], v[2], v[3])
      b.tri(v[0], v[3], v[1])
    }
    b.box(tone(4), 0, H + 0.4, -0.6, W * 2 + 1.2, 1, 2.4)
    for (const x of [-W, W]) {
      b.box(tone(6), x, H / 2 - 1, 5, 1, H + 2, 11, { x: 0 })
      b.box(tone(8), x, H + 0.4, 5, 1.6, 0.8, 11)
    }
    b.kind = KIND.metal
    hoop(b, '#8c4f2d', 0, mid, 0.5, RAD + 0.55, 0.9, 1.9, far ? 16 : 44)
    b.kind = KIND.steel
    // Bars, bent apart by something in a hurry.
    for (const [x, lean] of [
      [-6.3, -0.14],
      [-5.1, -0.22],
      [5.1, 0.2],
      [6.2, 0.12],
    ]) {
      const h = Math.sqrt(RAD * RAD - x * x)
      pipe(
        b,
        '#6b4a34',
        [
          [x, mid - h, 1.4],
          [x + lean * 6, mid, 1.9],
          [x, mid + h, 1.4],
        ],
        0.24,
        far ? 5 : 10,
      )
    }
    b.kind = KIND.gloss
    b.box(GOLD, 0, H - 1.4, 0.3, 15, 2.6, 0.3)
    b.box('#1d2333', 0, H - 1.4, 0.36, 14.5, 2.1, 0.3)
    b.kind = KIND.plain
    lettering(b, 'NO KARTS IN DRAIN', 0, H - 1.95, 0.56, 1.15, GOLD, 0.08)
    if (far) return
    b.glow = 0.1
    lettering(b, 'WELL...', -12, 5.4, 0.12, 1.5, '#ff7ac4', 0.05)
    lettering(b, 'OK', 12.4, 6, 0.12, 2.2, '#46b4ff', 0.05)
    b.glow = 0
    // Moss in the corners.
    for (let k = 0; k < 14; k++) {
      b.kind = KIND.leaf
      b.lump(
        pick(SLIME, k),
        -W + 1.4 + hash(k) * 4 + (k % 2 ? W * 2 - 6 : 0),
        hash(k * 3) * 1.4,
        0.6 + hash(k * 5) * 5,
        0.9,
        0.5,
        0.9,
        k,
      )
    }
    b.kind = KIND.plain
  })
  // Out of the other end, under roots.
  const q = stage.onRoad(S1 + 1)
  prop(stage, S1 - 4, q.x, q.y, q.z, q.yaw, (b, far) => {
    b.kind = KIND.metal
    for (let k = 0; k < (far ? 10 : 26); k++) {
      const a = (k / (far ? 10 : 26)) * PI * 2
      const r = RAD + 0.3
      const long = 0.7 + hash(k * 3.7) * 1.8
      b.box(
        pick(RUST, k),
        cos(a) * r,
        RAD + sin(a) * r,
        -long * 0.4,
        far ? 5 : 2,
        0.3,
        long,
        { z: a + PI / 2 },
      )
    }
    b.kind = KIND.plain
  })
}

/** Ducks have been getting lost in here for years. */
function lost(stage: Stage) {
  for (const [s, lat, size] of [
    [835, 11, 0.9],
    [903, -13, 0.7],
  ] as const)
    onWall(stage, s, lat, (b, far) => rubberDuck(b, far), size)
}

export function* drain(stage: Stage): Generator<string, void> {
  mouth(stage)
  yield 'mouth of the drain'
  gratings(stage)
  holes(stage)
  yield 'gratings'
  finds(stage)
  web(stage)
  lost(stage)
  yield 'drain'
  void ROYAL
}
