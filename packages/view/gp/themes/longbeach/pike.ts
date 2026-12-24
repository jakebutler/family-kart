import {
  BUMP,
  DRAIN,
  FLIP1,
  FLIP2,
  LANES,
  POPS,
  PLUNGER,
  RAMP,
} from '../../../../gp/courses/longbeach'
import { sampleAt } from '../../../../gp/track'
import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import { type Bag, hash, ink } from '../../mesh'
import { person } from '../../people'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { clone } from './clones'
import { bunting, stringLights } from '../../town'
import { backglass } from './art'
import { Paint } from './floor'
import {
  bar,
  BUTTER,
  CORAL,
  CREAM,
  CYAN,
  MAT,
  type P3,
  PINK,
  some,
  TURQ,
  WHITE,
} from './kit'
import { strokes } from './strokes'
import { overhead } from './wireform'

/**
 * The Pike: an old amusement pier whose main street is a pinball table, two
 * hundred metres long, on legs of chrome. Whoever comes up the shooter lane
 * looks down on all of it, with the score at the far end.
 */

const LONG = DRAIN - LANES
/** Height of the pier's planks, and its edges east and north. */
export const PIER = { y: 3.9, x0: -262, x1: -42, n0: -178, n1: -112 }
/** The glass with the score stands where the road turns away. */
export const GLASS = { x: 16, n: -138, w: 38, h: 20, y: 12.6 }
/** Middle of the big wheel. It turns its face to those who come down. */
export const WHEEL = { x: -150, n: -192, y: 33, r: 25, face: 308 }

const p = {} as GpSample

/** A place on the road or beside it. */
function at(stage: Stage, s: number, lat: number, up = 0): P3 {
  sampleAt(stage.track, s, p)
  return [p.x - p.nx * lat, p.y - p.ny * lat + up, p.z - p.nz * lat]
}

const quad = (b: Bag, c: string, a: P3, d: P3, e: P3, f: P3, shade = 1) => {
  const i = ink(c)
  b.quad(
    b.vert(a[0], a[1], a[2], i, shade),
    b.vert(d[0], d[1], d[2], i, shade),
    b.vert(e[0], e[1], e[2], i, shade),
    b.vert(f[0], f[1], f[2], i, shade),
  )
}

/** Paint for the near and the far version of what lies `d` metres down. */
function* brushes(stage: Stage, d: number) {
  const bags = stage.plot.at(LANES + d)
  for (const [far, b] of bags.entries())
    yield [new Paint(stage, b, LANES), far > 0] as const
}

const NIGHT = '#241a6b'
const LEMON = '#ffd23c'
const ORANGE = '#ff8a2a'
const LIME = '#7be04a'

/** Where lamps lie in the floor. The cast lights them in turn. */
export const LAMPS: { d: number; lat: number; color: string }[] = []
{
  const row = (n: number, make: (i: number) => [number, number, string]) => {
    for (let i = 0; i < n; i++) {
      const [d, lat, color] = make(i)
      LAMPS.push({ d, lat, color })
    }
  }
  // Up the wire ramp, round the orbit, and between the bumpers.
  row(6, (i) => [19 + i * 3, -10.6 + i * 0.1, PINK])
  row(6, (i) => [19 + i * 3, 10.7, LIME])
  row(5, (i) => [24 + i * 3, 0, CREAM])
  // An arc before each pair of flippers, and a line down to the drain.
  row(11, (i) => {
    const a = ((i / 10) * 2 - 1) * 1.25
    return [FLIP1 - LANES - 1 - Math.cos(a) * 13, Math.sin(a) * 9.6, LEMON]
  })
  row(11, (i) => {
    const a = ((i / 10) * 2 - 1) * 1.25
    return [FLIP2 - LANES - 1 - Math.cos(a) * 13, Math.sin(a) * 9.6, CYAN]
  })
  row(8, (i) => [FLIP2 - LANES + 4 + i * 4, 0, i % 2 ? PINK : LEMON])
  // Along both walls.
  for (const side of [-1, 1])
    row(15, (i) => [82 + i * 8, side * 11.9, [CYAN, PINK, LEMON][i % 3]])
}

/** Four lanes with a letter each, and a banner of the pier's name before. */
function* lanes(stage: Stage) {
  for (const [a] of brushes(stage, -12)) {
    for (const [layer, color, thick] of [
      [1, NIGHT, 1.5],
      [2, BUTTER, 0.72],
    ] as const) {
      a.layer = layer
      a.text(color, 'THE PIKE', -13, 0, 11, 3, thick)
    }
  }
  for (const [i, [letter, bed]] of (
    [
      ['P', '#d92c6b'],
      ['I', '#f08a1d'],
      ['K', '#149bb0'],
      ['E', '#4aa832'],
    ] as const
  ).entries()) {
    const lat = (i - 1.5) * 6.4
    for (const [a, far] of brushes(stage, 7)) {
      a.layer = 1
      a.poly(bed, [
        [-3, lat - 2.7],
        [14, lat - 2.7],
        [18, lat],
        [14, lat + 2.7],
        [-3, lat + 2.7],
      ])
      a.layer = 2
      a.glow = 0.35
      a.text(CREAM, letter, 6, lat, 7, 4.4, 0.95)
      a.glow = 0
      if (far) continue
      a.line(
        CREAM,
        [
          [-2.6, lat - 2.35],
          [13.7, lat - 2.35],
          [17, lat],
          [13.7, lat + 2.35],
          [-2.6, lat + 2.35],
        ],
        0.16,
      )
      for (const k of [0, 1]) a.arrow(LEMON, 11.4 + k * 2.2, lat, 1.6, 1.8)
    }
  }
}

/** A sun that bursts from the middle of the bumpers. */
function* burst(stage: Stage) {
  const mid = BUMP - LANES + 14
  const edge = (a: number): [number, number] => {
    const [x, y] = [Math.cos(a), Math.sin(a)]
    // It ends at the walls, and as an oval before and behind.
    const r = Math.min(
      12.7 / Math.max(1e-3, Math.abs(y)),
      27 / Math.hypot(x, y * 0.6),
    )
    return [mid + x * r, y * r]
  }
  for (const [a, far] of brushes(stage, mid)) {
    a.layer = 1
    const n = 40
    for (let i = 0; i < n; i++) {
      const [u, v] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
      a.poly(i % 2 ? LEMON : ORANGE, [[mid, 0], edge(u), edge(v)])
    }
    a.layer = 2
    a.line(
      '#d92c6b',
      Array.from({ length: 61 }, (_, i) => edge((i / 60) * Math.PI * 2)),
      0.6,
      false,
    )
    for (const [d, lat] of POPS) {
      const at = BUMP - LANES + d
      a.layer = 3
      a.disc('#d92c6b', at, lat, 3.6)
      a.layer = 4
      a.star(CREAM, at, lat, 3.5, 12, 0.72)
      a.layer = 5
      a.disc(NIGHT, at, lat, 2.4)
      if (far) continue
      a.layer = 6
      a.ring(CYAN, at, lat, 2.1, 2.3)
    }
    a.layer = 3
    if (!far)
      for (let i = 0; i < 26; i++) {
        const u = hash(i * 7.1) * Math.PI * 2
        const r = 0.4 + hash(i * 3.3) * 0.45
        const [d, lat] = edge(u)
        a.star(
          CREAM,
          mid + (d - mid) * r,
          lat * r,
          0.35 + hash(i) * 0.3,
          4,
          0.3,
          1.6,
        )
      }
  }
}

/** Jojo, twenty metres wide, with her heart shades. Mind her nose. */
function* herself(stage: Stage) {
  const mid = 100
  const r = 9.4
  const stretch = 1.75
  /** Right and up on her face, which is wide 1 and looks at you. */
  const q = (x: number, y: number) => [mid + y * r * stretch, x * r] as const
  const COAL = '#2a1f1c'
  const FUR = '#7a543a'
  const MILK = '#fff6ea'
  for (const [a, far] of brushes(stage, mid)) {
    const dot = (c: string, x: number, y: number, w: number, h = w) => {
      const [d, lat] = q(x, y)
      a.disc(c, d, lat, w * r, h * r * stretch, 32)
    }
    const shape = (c: string, pts: readonly [number, number][]) =>
      a.poly(
        c,
        pts.map(([x, y]) => q(x, y)),
      )
    const line = (pts: readonly [number, number][], wide: number, c = COAL) =>
      a.line(
        c,
        pts.map(([x, y]) => q(x, y)),
        wide * r,
      )
    a.layer = 1
    dot('#e2447e', 0, 0, 1.3, 1.16)
    a.layer = 2
    dot('#ff9ec2', 0, 0, 1.22, 1.08)
    a.layer = 3
    for (const s of [-1, 1]) {
      shape(FUR, [
        [s * 0.95, 0.1],
        [s * 0.9, 1.06],
        [s * 0.16, 0.62],
      ])
    }
    a.layer = 4
    for (const s of [-1, 1])
      shape('#e8a49a', [
        [s * 0.8, 0.36],
        [s * 0.8, 0.84],
        [s * 0.42, 0.62],
      ])
    dot(FUR, 0, 0, 1, 0.84)
    a.layer = 5
    dot(FUR, 0, -0.2, 1.08, 0.68)
    a.layer = 6
    dot('#97694a', 0, 0.48, 0.44, 0.24)
    a.layer = 7
    for (const x of [-0.26, 0, 0.26])
      line(
        [
          [x, 0.8 - Math.abs(x) * 0.3],
          [x * 0.8, 0.42],
        ],
        0.085,
      )
    for (const s of [-1, 1])
      for (const k of [0, 1, 2])
        line(
          [
            [s * (1 - k * 0.03), 0.12 - k * 0.26],
            [s * (0.7 - k * 0.02), -0.02 - k * 0.22],
          ],
          0.09,
        )
    dot(MILK, 0, -0.46, 0.54, 0.34)
    a.layer = 8
    for (const s of [-1, 1]) dot(MILK, s * 0.25, -0.36, 0.32, 0.24)
    a.layer = 9
    shape('#e8788a', [
      [-0.15, -0.14],
      [0.15, -0.14],
      [0, -0.3],
    ])
    for (const s of [-1, 1])
      line(
        [
          [0, -0.32],
          [s * 0.1, -0.45],
          [s * 0.28, -0.42],
        ],
        0.045,
      )
    // The shades.
    line(
      [
        [-0.9, 0.16],
        [0.9, 0.16],
      ],
      0.09,
      '#ff2f7d',
    )
    for (const s of [-1, 1])
      for (const [k, size, c] of [
        [0, 0.4, '#ff2f7d'],
        [1, 0.29, '#3b0f2c'],
      ] as const) {
        a.layer = 10 + k
        const heart = Array.from({ length: 25 }, (_, i) => {
          const t = (i / 24) * Math.PI * 2
          const y =
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t)
          return [
            s * 0.44 + Math.sin(t) ** 3 * size,
            0.1 + (y / 16) * size,
          ] as [number, number]
        })
        for (let i = 0; i < 24; i++)
          shape(c, [[s * 0.44, 0.08], heart[i], heart[i + 1]])
      }
    a.layer = 12
    a.glow = 0.2
    for (const s of [-1, 1])
      line(
        [
          [s * 0.44 - 0.14, 0.18],
          [s * 0.44 - 0.04, 0.24],
        ],
        0.05,
        '#ffffff',
      )
    a.glow = 0
    if (!far)
      for (const s of [-1, 1])
        for (const k of [0, 1, 2])
          line(
            [
              [s * 0.44, -0.38 - k * 0.07],
              [s * 1.2, -0.24 - k * 0.16],
            ],
            0.018,
            '#ffffff',
          )
  }
}

/** Guides to the flippers, the bull's-eye, and the way out. */
function* below(stage: Stage) {
  for (const [f, tone] of [
    [FLIP1 - LANES, LEMON],
    [FLIP2 - LANES, CYAN],
  ] as const) {
    for (const [a] of brushes(stage, f)) {
      a.layer = 1
      // A fan of light behind each pair.
      for (let i = 0; i < 9; i++) {
        const u = ((i / 9) * 2 - 1) * 1.1
        const v = (((i + 0.55) / 9) * 2 - 1) * 1.1
        a.poly(i % 2 ? '#8a3fd0' : '#5b35c4', [
          [f + 2, 0],
          [f + 2 + Math.cos(u) * 21, Math.sin(u) * 14 * 0.88],
          [f + 2 + Math.cos(v) * 21, Math.sin(v) * 14 * 0.88],
        ])
      }
      a.layer = 2
      for (const s of [-1, 1]) {
        a.line(
          CREAM,
          [
            [f - 22, s * 9],
            [f - 9, s * 9],
            [f - 2, s * 5.4],
          ],
          0.34,
        )
        a.poly(tone, [
          [f - 20, s * 9.6],
          [f - 9, s * 9.6],
          [f - 9, s * 12.6],
          [f - 20, s * 12.6],
        ])
      }
      a.layer = 3
      a.glow = 0.3
      for (const s of [-1, 1]) a.arrow(NIGHT, f - 17.5, s * 11.1, 2.2, 6)
      a.glow = 0
    }
  }
  const eye = FLIP1 - LANES + 25
  for (const [a, far] of brushes(stage, eye)) {
    for (const [i, c] of [CREAM, '#e2304f', CREAM, '#e2304f'].entries()) {
      a.layer = 4 + i
      a.disc(c, eye, 0, 6.4 - i * 1.6, (6.4 - i * 1.6) * 1.15)
    }
    a.layer = 3
    for (const s of [-1, 1])
      a.text(CREAM, s < 0 ? 'BULLS' : 'EYE', eye, s * 9.4, 4.6, 1.25, 0.42)
    if (far) continue
    a.layer = 8
    a.star(LEMON, eye, 0, 0.9, 5)
  }
  const out = FLIP2 - LANES
  for (const [a] of brushes(stage, out + 26)) {
    a.layer = 3
    a.text(LEMON, 'SAME PLAYER', out + 15, 0, 4.2, 1.9, 0.44)
    a.text(CREAM, 'SHOOTS AGAIN', out + 21.4, 0, 4.2, 1.75, 0.44)
    for (let i = 0; i < 4; i++) {
      const d = out + 27 + i * 3.4
      const w = 10.4 - i * 0.5
      for (const s of [-1, 1])
        a.poly(i % 2 ? '#20204a' : LEMON, [
          [d, s * w],
          [d + 3.4, s * 1.2],
          [d + 6.8, s * 1.2],
          [d + 3.4, s * w],
        ])
    }
  }
}

/** Small things between the pictures, and a border along both walls. */
function* trim(stage: Stage) {
  for (let d = 20; d < LONG - 12; d += 6)
    for (const [a, far] of brushes(stage, d)) {
      a.layer = 2
      for (const s of [-1, 1]) {
        a.poly(Math.round(d / 6) % 2 ? '#e2304f' : CREAM, [
          [d, s * 12.45],
          [d + 6, s * 12.45],
          [d + 6, s * 12.95],
          [d, s * 12.95],
        ])
        if (far) continue
        for (let k = 0; k < 3; k++) {
          const n = hash(d * 3.1 + k + s * 7)
          a.star(
            [CREAM, CYAN, '#ff9ec2'][k],
            d + n * 6,
            s * (4 + hash(n * 91) * 7.6),
            0.3 + n * 0.5,
            4,
            0.28,
            1.8,
          )
        }
      }
    }
  yield 'stars'
  // Sockets of the lamps: a dark ring and glass that shines a little.
  for (const { d, lat, color } of LAMPS)
    for (const [a, far] of brushes(stage, d)) {
      a.layer = 9
      a.disc('#1a1440', d, lat, 0.62, 0.95, far ? 10 : 20)
      a.layer = 10
      a.glow = 0.22
      a.disc(color, d, lat, 0.46, 0.74, far ? 10 : 20)
      a.glow = 0
    }
}

const inner = (stage: Stage, s: number, side: number) =>
  side * (reach(stage.sample(s), side) + 0.75)

/** The case of the machine: walls with a rail of chrome, a floor and legs. */
function* cabinet(stage: Stage) {
  const from = LANES - 14
  const to = DRAIN + 1
  const DEEP = -3.1
  const wave = (s: number, k: number) =>
    -1.5 + k * 0.62 + Math.sin(s * 0.19 + k) * 0.7 + Math.sin(s * 0.47) * 0.34
  for (let s = from; s < to; s += 3) {
    const e = Math.min(to, s + 3)
    for (const [far, b] of stage.plot.at(s + 1).entries()) {
      for (const side of [-1, 1]) {
        const [l0, l1] = [inner(stage, s, side), inner(stage, e, side)]
        const wall = (
          c: string,
          off: number,
          a0: number,
          a1: number,
          b0: number,
          b1: number,
          out: boolean,
        ) => {
          const v = [
            at(stage, s, l0 + side * off, a0),
            at(stage, e, l1 + side * off, a1),
            at(stage, s, l0 + side * off, b0),
            at(stage, e, l1 + side * off, b1),
          ] as const
          if (side > 0 === out) quad(b, c, v[0], v[1], v[2], v[3])
          else quad(b, c, v[1], v[0], v[3], v[2])
        }
        b.kind = MAT.gloss
        wall('#3a2f8c', 0, -0.1, -0.1, 1.9, 1.9, false)
        // The picture on its side: a sea of three colours under a red sky.
        const tones = ['#20205c', '#1f7fb8', '#39d0d8', '#ffd66b', '#e2304f']
        const edges = [
          [DEEP, DEEP],
          ...[0, 1, 2, 3].map((k) => [wave(s, k), wave(e, k)]),
          [1.9, 1.9],
        ]
        tones.forEach((c, k) =>
          wall(
            c,
            0.9,
            edges[k][0],
            edges[k][1],
            edges[k + 1][0],
            edges[k + 1][1],
            true,
          ),
        )
        // The rail on top, and lamps along it.
        b.kind = MAT.chrome
        const [q, r] = [
          at(stage, s, l0 + side * 0.45, 1.98),
          at(stage, e, l1 + side * 0.45, 1.98),
        ]
        b.tube('#eef4fa', ...q, 0.52, ...r, 0.52, far ? 5 : 12, false)
        if (Math.round((s - from) / 3) % 2) continue
        b.kind = MAT.plain
        b.glow = 1
        const m = at(stage, s, l0 - side * 0.12, 1.3)
        b.lump(
          [CYAN, PINK, LEMON][Math.round((s - from) / 6) % 3],
          ...m,
          0.24,
          0.24,
          0.24,
          1,
        )
        b.glow = 0
      }
      // Its floor, seen from the pier.
      b.kind = MAT.wood
      const v = [s, e].flatMap((x) =>
        [-1, 1].map((side) =>
          at(stage, x, inner(stage, x, side) + side * 0.9, DEEP),
        ),
      )
      quad(b, '#6e4a30', v[1], v[0], v[3], v[2], 0.8)
      b.kind = MAT.plain
    }
  }
  yield 'case'
  // The boards that close it at the top and at the bottom.
  for (const [s, turn] of [
    [from, 1],
    [to, -1],
  ])
    stage.plot.both(s, (b) => {
      const v = [-1, 1].flatMap((side) =>
        [DEEP, -0.05].map((up) =>
          at(stage, s, inner(stage, s, side) + side * 0.9, up),
        ),
      )
      b.kind = MAT.gloss
      if (turn > 0) quad(b, '#e2304f', v[0], v[2], v[1], v[3])
      else quad(b, '#e2304f', v[2], v[0], v[3], v[1])
      b.kind = MAT.plain
    })
  // Legs with feet that screw in and out.
  for (const d of [-10, 36, 82, 128])
    for (const side of [-1, 1]) {
      const s = LANES + d
      const l = inner(stage, s, side) + side * 0.4
      stage.plot.at(s).forEach((b, far) => {
        const top = at(stage, s, l, -2.4)
        const foot = at(stage, s, l + side * 1.6)
        b.kind = MAT.chrome
        b.tube(
          '#e6edf5',
          ...top,
          0.95,
          foot[0],
          PIER.y + 0.9,
          foot[2],
          0.42,
          far ? 6 : 14,
        )
        b.tube(
          '#aebac6',
          foot[0],
          PIER.y,
          foot[2],
          1.1,
          foot[0],
          PIER.y + 0.34,
          foot[2],
          0.8,
          far ? 8 : 18,
        )
        b.tube(
          '#8593a1',
          foot[0],
          PIER.y + 0.3,
          foot[2],
          0.26,
          foot[0],
          PIER.y + 1,
          foot[2],
          0.26,
          8,
          false,
        )
        b.kind = MAT.plain
      })
    }
  for (let d = 4; d < LONG; d += 26)
    for (const side of [-1, 1]) {
      const [x, y, z] = at(stage, LANES + d, side * 11)
      stage.lamps.add(
        x,
        y + 3.4,
        z,
        [PINK, CYAN, '#ffd08a'][Math.round(d / 26) % 3],
        17,
        1,
      )
    }
}

/** Trestles below the shooter lane, and the bridge with P, I, K and E. */
function* shooter(stage: Stage) {
  for (let s = PLUNGER + 14; s < LANES - 16; s += 8)
    stage.plot.at(s).forEach((b, far) => {
      const q = stage.sample(s)
      b.kind = MAT.steel
      for (const side of [-1, 1]) {
        const l = side * (reach(q, side) - 1)
        const top = at(stage, s, l, -0.5)
        const foot = at(stage, s, l + side * (q.y - 3) * 0.16)
        const y = stage.land.height(foot[0], foot[2]) - 0.6
        b.tube(TURQ, foot[0], y, foot[2], 0.34, ...top, 0.28, far ? 5 : 10)
        if (far || q.y < 7) continue
        const over = at(stage, s, -l, -0.8)
        bar(b, CREAM, [foot[0], y + 1.4, foot[2]], over, 0.13, 6)
      }
      const [l, r] = [-1, 1].map((side) =>
        at(stage, s, side * reach(q, side), -0.62),
      )
      b.tube(CREAM, ...l, 0.3, ...r, 0.3, far ? 5 : 10)
      b.kind = MAT.plain
    })
  yield 'trestles'
  // The bridge over the four lanes.
  const s = LANES - 3
  const q = stage.sample(s)
  const wide = reach(q, 1) + 1.2
  stage.plot.at(s).forEach((b, far) => {
    b.place(q.x, q.y, q.z, q.yaw)
    b.kind = MAT.chrome
    for (const x of [-wide, wide]) {
      b.tube('#e8eff6', x, -1, 0, 0.62, x, 9.6, 0, 0.5, far ? 7 : 16)
      ball(b, '#ff4fa0', x, 10.2, 0, 0.9, 0.9, far ? 8 : 18, far ? 5 : 12)
    }
    b.kind = MAT.gloss
    // A board like a wing, thicker in the middle.
    const n = 24
    const edge = (u: number): [number, number] => [
      6.1 - 0.5 * (1 - u * u),
      9 + 1.9 * (1 - u * u),
    ]
    for (let i = 0; i < n; i++) {
      const [u, v] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1]
      const [a0, a1] = edge(u)
      const [c0, c1] = edge(v)
      plate(
        b,
        '#2a2278',
        [
          [u * wide, a0],
          [v * wide, c0],
          [v * wide, c1],
          [u * wide, a1],
        ],
        -0.45,
        0.45,
        '#2a2278',
      )
    }
    b.kind = MAT.plain
    b.glow = 1
    if (!far)
      for (let i = 0; i <= 44; i++) {
        const u = (i / 44) * 2 - 1
        for (const y of [edge(u)[0] + 0.24, edge(u)[1] - 0.24])
          ball(
            b,
            i % 2 ? '#ffe7a6' : '#ffc24a',
            u * wide * 0.985,
            y,
            0.5,
            0.15,
            0.15,
            8,
            5,
          )
      }
    b.glow = 0
    b.home()
  })
}

/** The four big letters on the bridge. The cast lights them. */
export function letterTube(
  b: Bag,
  text: string,
  color: string,
  high: number,
  thick: number,
  sides: number,
  z = 0,
) {
  for (const line of strokes(text))
    pipe(
      b,
      color,
      line.map(([x, y]): P3 => [x * high, y * high, z]),
      thick,
      sides,
    )
}

/** Wires and hoops that make a cage of the ramp on the left. */
function* wires(stage: Stage) {
  const [s0, s1] = [RAMP[0][0], RAMP[RAMP.length - 1][0]]
  const height = (s: number) => {
    for (let i = 0; i + 1 < RAMP.length; i++) {
      const [[a, u], [c, v]] = [RAMP[i], RAMP[i + 1]]
      if (s <= c) return u + ((v - u) * (s - a)) / (c - a)
    }
    return RAMP[RAMP.length - 1][1]
  }
  const spot = (s: number, lat: number, up: number): P3 => {
    const [x, , z] = at(stage, s, lat)
    return [x, height(s) + up, z]
  }
  const rods = [
    [-13.3, 0.5],
    [-13.3, 1.2],
    [-7.7, 0.5],
    [-7.7, 1.2],
    [-11.6, -0.34],
    [-9.4, -0.34],
  ]
  for (let s = s0 + 6; s < s1; s += 4)
    stage.plot.at(s).forEach((b, far) => {
      b.kind = MAT.chrome
      const e = Math.min(s1, s + 4)
      for (const [lat, up] of far ? rods.slice(1, 4) : rods)
        b.tube(
          '#eaf1f8',
          ...spot(s, lat, up),
          0.11,
          ...spot(e, lat, up),
          0.11,
          far ? 4 : 8,
          false,
        )
      const hoop: P3[] = [
        [-13.3, 1.4],
        [-13.35, 0.2],
        [-12.4, -0.5],
        [-10.5, -0.66],
        [-8.6, -0.5],
        [-7.65, 0.2],
        [-7.7, 1.4],
      ].map(([lat, up]) => spot(s, lat, up))
      if (!far) pipe(b, '#cfdae4', hoop, 0.1, 8)
      // Posts down to the table where it is high.
      const y = at(stage, s, -10.5)[1]
      if (height(s) - y > 1.6 && Math.round((s - s0) / 4) % 3 === 0)
        for (const lat of [-13.1, -7.9])
          b.tube(
            '#ff4fa0',
            ...at(stage, s, lat),
            0.2,
            ...spot(s, lat, -0.4),
            0.16,
            far ? 5 : 10,
          )
      b.kind = MAT.plain
    })
  yield 'wires'
}

/** Rubber posts, targets and the plastics over the slingshots. */
function* plastics(stage: Stage) {
  // A row of targets on the left wall: J, O, J, O, and one for luck.
  const list = ['J', 'O', 'J', 'O', '!']
  list.forEach((letter, i) => {
    const s = LANES + 114 - 22 + i * 3.4
    stage.stand(
      { ...stage.onRoad(s, -13.2), yaw: stage.sample(s).yaw + Math.PI / 2 },
      (b, far) => {
        b.kind = MAT.gloss
        b.box(
          some([PINK, TURQ, LEMON, LIME, ORANGE], i * 3 + 1),
          0,
          1.5,
          0,
          2.7,
          3,
          0.4,
        )
        b.box(CREAM, 0, 1.5, 0.12, 2.3, 2.6, 0.3)
        b.kind = MAT.plain
        const from = b.pos.length
        letterTube(b, letter, '#e2304f', 1.7, 0.17, far ? 4 : 8)
        b.rework(from, (v) => v.set(v.x, v.y + 1.5, v.z * 0.5 + 0.3))
      },
    )
  })
  for (const f of [FLIP1, FLIP2])
    for (const side of [-1, 1]) {
      const q = stage.onRoad(f - 1, side * 13.1)
      stage.stand(q, (b, far) => {
        // The arm that guides a ball to its flipper.
        b.kind = MAT.chrome
        b.tube('#e6edf5', 0, 0, 0, 0.5, 0, 1.7, 0, 0.4, far ? 8 : 16)
        b.kind = MAT.rubber
        lathe(
          b,
          '#e2304f',
          0,
          0.5,
          0,
          [
            [0.5, 0],
            [0.78, 0.12],
            [0.78, 0.42],
            [0.5, 0.54],
          ],
          far ? 8 : 18,
        )
        b.kind = MAT.gloss
        ball(b, LEMON, 0, 1.8, 0, 0.56, 0.4, far ? 8 : 16, 8)
      })
    }
  yield 'posts'
  // Posts with a star on top wherever the art leaves room at the wall.
  for (let d = 24; d < LONG - 20; d += 13)
    for (const side of [-1, 1]) {
      if (side > 0 && d < 100) continue
      if (side < 0 && d > 28 && d < 112) continue
      const s = LANES + d
      stage.stand(stage.onRoad(s, side * 13.5), (b, far) => {
        b.kind = MAT.chrome
        b.tube('#dfe7ef', 0, 0, 0, 0.16, 0, 2.7, 0, 0.16, far ? 5 : 10)
        b.kind = MAT.gloss
        b.glow = 0.62
        const c = [PINK, CYAN, LEMON, LIME][Math.round(d / 13) % 4]
        plate(
          b,
          c,
          Array.from({ length: 10 }, (_, i): [number, number] => {
            const a = (i / 10) * Math.PI * 2 + Math.PI / 2
            const r = i % 2 ? 0.56 : 1.25
            return [Math.cos(a) * r, 3.3 + Math.sin(a) * r]
          }),
          -0.16,
          0.16,
          CREAM,
        )
        b.glow = 0
      })
    }
}

/** The pier itself: planks on piles over the sand, with rails and lamps. */
function* pier(stage: Stage) {
  const { y, x0, x1, n0, n1 } = PIER
  const owner = (x: number) => LANES + Math.max(0, Math.min(LONG, x + 250))
  const STEP = 11
  for (let x = x0; x < x1; x += STEP) {
    const e = Math.min(x1, x + STEP)
    for (const [far, b] of stage.plot.at(owner(x)).entries()) {
      b.kind = MAT.planks
      for (let n = n0; n < n1; n += STEP) {
        const m = Math.min(n1, n + STEP)
        const c = some(['#b98a5c', '#ae8052', '#c29566'], x * 3.1 + n)
        quad(b, c, [x, y, -n], [e, y, -n], [x, y, -m], [e, y, -m])
      }
      b.kind = MAT.wood
      // Beams at the edges, and piles down to the sand.
      for (const n of [n0, n1]) {
        b.box('#7d5636', (x + e) / 2, y - 0.5, -n, e - x, 1, 0.5)
        if (!far)
          for (const [up, r, c] of [
            [1.1, 0.09, CREAM],
            [0.6, 0.05, CREAM],
          ] as const)
            b.tube(c, x, y + up, -n, r, e, y + up, -n, r, 6, false)
        for (let k = 0; k < (far ? 1 : 4); k++)
          b.box(TURQ, x + (k * STEP) / 4, y + 0.6, -n, 0.18, 1.3, 0.18)
      }
      for (let n = n0; n <= n1; n += 22) {
        const low = stage.land.height(x, -n) - 1
        if (y - low < 1.6) continue
        b.tube('#6d4a30', x, low, -n, 0.52, x, y - 0.2, -n, 0.46, far ? 5 : 10)
      }
      b.kind = MAT.plain
    }
  }
  yield 'planks'
  for (const x of [x0])
    for (let n = n0; n < n1; n += STEP)
      for (const [far, b] of stage.plot.at(owner(x)).entries()) {
        b.kind = MAT.wood
        const m = Math.min(n1, n + STEP)
        b.box('#7d5636', x, y - 0.5, -(n + m) / 2, 0.5, 1, m - n)
        if (!far)
          for (const up of [0.6, 1.1])
            b.tube(CREAM, x, y + up, -n, 0.07, x, y + up, -m, 0.07, 6, false)
        b.kind = MAT.plain
      }
  // Rows of lamps on ropes above both walks.
  for (const n of [n0 + 3, n1 - 3])
    for (let x = x0 + 6; x + 22 < x1; x += 22) {
      const s = owner(x)
      stage.plot.at(s).forEach((b, far) => {
        b.kind = MAT.gloss
        b.tube(TURQ, x, y, -n, 0.2, x, y + 7, -n, 0.13, far ? 5 : 10)
        lathe(
          b,
          CREAM,
          x,
          y,
          -n,
          [
            [0.5, 0],
            [0.46, 0.5],
            [0.22, 0.9],
          ],
          far ? 6 : 12,
        )
        b.kind = MAT.plain
        const next = Math.min(x + 22, x1 - 4)
        b.crisp = true
        stringLights(b, [x, y + 7, -n], [next, y + 7, -n], {
          sag: 1.5,
          n: far ? 7 : 16,
          colors: ['#ffe3a0', '#ffc36a', '#fff1cf'],
          size: far ? 0.4 : 0.26,
        })
        b.crisp = false
        if (!far)
          bunting(b, [x, y + 6.6, -n], [next, y + 6.6, -n], {
            sag: 1.9,
            n: 14,
            colors: [CORAL, BUTTER, TURQ, CREAM],
            size: 0.8,
          })
      })
      stage.lamps.add(x, y + 6, -n, '#ffcf80', 16, 1)
    }
}

/** The score: a case as high as a house, a glass with Jojo on it, and wheels. */
function* backbox(stage: Stage) {
  const { x, n, w, h, y } = GLASS
  // It faces the west, where everybody comes from.
  const yaw = Math.PI / 2
  const s = DRAIN + 22
  const floor = 3.6
  stage.signs.picture(
    'glass',
    4,
    backglass,
    x - 0.35,
    y + h / 2,
    -n,
    yaw,
    w,
    h,
    {
      lit: true,
    },
  )
  stage.plot.at(s).forEach((b, far) => {
    b.place(x, floor, -n, yaw)
    b.kind = MAT.gloss
    const top = y - floor
    // The front looks to +z.
    b.box('#31246f', 0, (top + h + 1.6) / 2, -3.6, w + 3.2, top + h + 1.6, 6.8)
    // Side cheeks with a wave cut into their edge.
    for (const side of [-1, 1]) {
      const from = b.pos.length
      const rim: [number, number][] = [
        [-7.4, 0],
        [1.4, 0],
        [1.8, top - 5],
        [0.5, top - 2],
        [0.7, top + h * 0.6],
        [2, top + h + 1],
        [0.4, top + h + 3],
        [-7.4, top + h + 2.4],
      ]
      plate(b, '#1f7fb8', rim, -0.5, 0.5, '#39d0d8')
      b.rework(from, (v) => v.set(side * (w / 2 + 2.1) + v.z, v.y, v.x))
    }
    b.kind = MAT.chrome
    for (const up of [top - 0.35, top + h + 0.35])
      b.box('#e8eff6', 0, up, 0.1, w + 3, 0.7, 0.8)
    // The coin door.
    b.box('#c9d3dc', 0, 2.05, 0.1, 9, 3.6, 0.4)
    b.kind = MAT.gloss
    b.box('#20204a', 0, 2.05, 0.24, 8.2, 3, 0.3)
    b.kind = MAT.chrome
    for (const side of [-1, 1]) {
      b.box('#e6edf5', side * 1.7, 2.2, 0.4, 1.7, 2.2, 0.3)
      b.box('#15131f', side * 1.7, 2.5, 0.56, 0.22, 1.2, 0.1)
    }
    b.kind = MAT.plain
    // Cloth of the loudspeakers.
    b.kind = MAT.fabric
    for (const side of [-1, 1])
      b.tube(
        '#46386f',
        side * 13,
        3.4,
        -0.2,
        2.9,
        side * 13,
        3.4,
        0.25,
        2.7,
        far ? 12 : 30,
      )
    b.kind = MAT.plain
    // Lamps run round the glass.
    b.glow = 1
    const count = far ? 12 : 38
    for (let i = 0; i <= count; i++)
      for (const up of [top - 0.35, top + h + 0.35])
        ball(
          b,
          [LEMON, PINK, CYAN][i % 3],
          -w / 2 + (i / count) * w,
          up,
          0.6,
          0.3,
          0.3,
          far ? 6 : 12,
          far ? 4 : 8,
        )
    b.glow = 0
    b.home()
  })
  stage.signs.add(
    'NO TOKENS. NO TILTING. NO NAPS, JOJO.',
    { back: '#20204a', edge: '#20204a', ink: '#ffe27a', lit: true, slim: true },
    x - 0.5,
    floor + 4.2,
    -n,
    yaw,
    16,
    0.72,
    false,
  )
  for (const side of [-1, 1])
    stage.lamps.add(x - 9, y + 3, -n + side * 11, '#ff7ac0', 30, 1.6)
  yield 'score'
}

/** What carries the wheel. The wheel itself moves, so the cast has it. */
function* wheelStand(stage: Stage) {
  const { x, n, y, face } = WHEEL
  const yaw = ((face + 180) * Math.PI) / 180
  const foot = PIER.y - 1.4
  stage.plot.at(LANES + 90).forEach((b, far) => {
    b.place(x, 0, -n, yaw)
    b.kind = MAT.steel
    for (const z of [-3.2, 3.2])
      for (const side of [-1, 1]) {
        b.tube(
          WHITE,
          side * 13,
          foot,
          z * 1.9,
          0.8,
          0,
          y,
          z,
          0.55,
          far ? 5 : 12,
        )
        if (far) continue
        for (const u of [0.3, 0.56, 0.78]) {
          const half = 13 * (1 - u)
          const h = foot + (y - foot) * u
          const d = z * (1.9 - 0.9 * u)
          if (side > 0) bar(b, TURQ, [-half, h, d], [half, h, d], 0.24, 8)
        }
        b.glow = 1
        b.kind = MAT.plain
        for (let k = 1; k < 13; k++) {
          const u = k / 13
          ball(
            b,
            k % 2 ? CYAN : PINK,
            side * 13 * (1 - u),
            foot + (y - foot) * u,
            z * (1.9 - 0.9 * u) + Math.sign(z) * 0.7,
            0.28,
            0.28,
            8,
            5,
          )
        }
        b.glow = 0
        b.kind = MAT.steel
      }
    b.tube(CORAL, 0, y, -4.2, 1.7, 0, y, 4.2, 1.7, far ? 8 : 20)
    b.kind = MAT.concrete
    for (const side of [-1, 1])
      b.box('#cfc6ba', side * 13, foot - 0.8, 0, 4, 3, 15)
    b.kind = MAT.plain
    b.home()
  })
  yield 'wheel'
}

/** A booth with a striped roof. The front looks to +z. */
export const booth = (b: Bag, _far: boolean, seed: number) =>
  clone(b, `booth ${seed % 5}`, 3.4, (bag, level) =>
    stall(bag, level > 1, seed % 5),
  )

function stall(b: Bag, far: boolean, seed: number) {
  const c = some([CORAL, TURQ, '#e2304f', '#8a5fd6', '#2f7fd0'], seed)
  b.kind = MAT.gloss
  b.box('#fff4dc', 0, 1.7, -1.4, 5, 3.4, 0.2)
  for (const x of [-2.4, 2.4]) b.box('#fff4dc', x, 1.7, 0, 0.2, 3.4, 3)
  b.box(c, 0, 0.55, 1.5, 5, 1.1, 0.24)
  b.kind = MAT.wood
  b.box('#c68b54', 0, 1.14, 1.5, 5.3, 0.12, 0.6)
  b.kind = MAT.fabric
  const n = 10
  for (let i = 0; i < n; i++) {
    const x = -2.8 + ((i + 0.5) * 5.6) / n
    const tint = i % 2 ? CREAM : c
    b.box(tint, x, 3.75, 0.55, 5.6 / n, 0.08, 4.4, { x: 0.24 })
    b.box(tint, x, 3.06, 2.72, 5.6 / n, 0.5, 0.07)
  }
  b.kind = MAT.plain
  if (far) return
  // What you can win.
  for (let i = 0; i < 8; i++) {
    const x = -2 + (i % 4) * 1.33
    const y = 1.9 + Math.floor(i / 4) * 0.75
    b.kind = MAT.fabric
    ball(b, some([PINK, BUTTER, TURQ, '#9a6a48'], seed + i), x, y, -1, 0.3, 0.3)
    ball(
      b,
      some([PINK, BUTTER, TURQ, '#9a6a48'], seed + i),
      x,
      y + 0.36,
      -1,
      0.2,
      0.2,
    )
  }
  b.kind = MAT.plain
  b.glow = 1
  for (let i = 0; i < 9; i++)
    ball(b, '#ffe3a0', -2.5 + i * 0.62, 2.78, 2.78, 0.1, 0.1, 8, 5)
  b.glow = 0
}

const SIGNS = [
  'RING TOSS',
  'KNOCK 3 CANS',
  'CHURROS',
  "JULIA'S FRESH WAVES",
  'LOST CHILDREN & DADS',
  'JOJO WEIGHS YOU',
  'TICKETS',
  'COTTON CANDY',
  'GUESS HER WEIGHT',
  'SQUID ON A STICK',
]

/** Booths along both walks, and people between them. */
function* fair(stage: Stage) {
  const { y, x0, n0, n1 } = PIER
  let k = 0
  for (const [n, face] of [
    [n1 - 2.6, 180],
    [n0 + 2.6, 0],
  ] as const)
    for (let x = x0 + 14; x < -70; x += 19) {
      // Leave room for the wheel and for the way in.
      if (face === 0 && Math.abs(x - WHEEL.x) < 20) continue
      const s = LANES + Math.max(0, x + 250)
      const yaw = ((face + 180) * Math.PI) / 180
      const spot = { x, y, z: -n, yaw, s, p: stage.sample(s) }
      const seed = ++k
      stage.stand(spot, (b, far) => booth(b, far, seed))
      stage.letter(spot, SIGNS[seed % SIGNS.length], 4.5, 1.4, 5.2, 0.98, {
        back: '#26304d',
        edge: '#ffd66b',
        ink: '#fff4dc',
        lit: true,
        slim: true,
      })
    }
  yield 'booths'
  for (let i = 0; i < 190; i++) {
    const north = i % 2 === 0
    const x = x0 + 6 + hash(i * 1.7) * 205
    const s = LANES + Math.max(0, x + 250)
    const n = north ? n1 - 6 - hash(i * 2.3) * 5 : n0 + 7 + hash(i * 2.3) * 9
    if (!north && Math.abs(x - WHEEL.x) < 15 && n < n0 + 12) continue
    stage.plot.both(s, (b) =>
      person(b, i * 3.7 + 2, {
        x,
        y,
        z: -n,
        // Most of them look up at the table.
        turn: (north ? Math.PI : 0) + (hash(i * 5.1) - 0.5) * 2.4,
      }),
    )
  }
  yield 'people'
}

export function* pike(stage: Stage) {
  yield* lanes(stage)
  yield 'lanes'
  yield* burst(stage)
  yield 'burst'
  yield* herself(stage)
  yield 'jojo on the floor'
  yield* below(stage)
  yield 'flippers'
  yield* trim(stage)
  yield 'trim'
  yield* cabinet(stage)
  yield 'cabinet'
  yield* shooter(stage)
  yield 'shooter'
  yield* wires(stage)
  yield* overhead(stage)
  yield* plastics(stage)
  yield 'plastics'
  yield* pier(stage)
  yield 'pier'
  yield* backbox(stage)
  yield* wheelStand(stage)
  yield* fair(stage)
}
