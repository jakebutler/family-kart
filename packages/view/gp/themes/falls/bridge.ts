// The trestle over the pond: a covered bridge, timber gates with lamps, people
// who fish, and the log railway that runs beside it.
import type { Steps } from '../../steps'
import type { GpTrack } from '../../../../gp/types'
import { fan } from '../../kit'
import { PLANTS } from '../../foliage'
import { reach } from '../../land'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { stringLights, umbrella } from '../../town'
import {
  CREAM,
  folk,
  GOLD,
  RED,
  shopSign,
  spot,
  sub,
  tub,
  WARM,
  WARN_LONG,
  WOOD_LONG,
} from './parts'
import { tunnel } from './station'

const BARN = '#b4402f'
const BEAM = '#8f5b35'
const PLANK = '#c08a55'

/** The covered part, from its first portal to its last. */
export const ROOFED = { s0: 418, s1: 446 }
export const GATES = [460, 474, 488, 502]

// ---- The log railway -----------------------------------------------------------

type P3 = readonly [number, number, number]
export type Line = { at: P3[]; run: number[]; long: number }

/** Its rails, from tunnel to tunnel, `17.5` m to the right of the road. */
export function logLine(track: GpTrack): Line {
  const at: P3[] = []
  for (let s = 420; s <= 500; s += 4) {
    const p = track.samples[s / 2]
    at.push([p.x - p.nx * 17.5, p.y - 1.5, p.z - p.nz * 17.5])
  }
  const run = [0]
  for (let i = 1; i < at.length; i++)
    run.push(run[i - 1] + Math.hypot(...at[i].map((v, k) => v - at[i - 1][k])))
  return { at, run, long: run[run.length - 1] }
}

/** A point `d` metres along the rails. Beyond the ends it goes straight on. */
export function along(line: Line, d: number) {
  let i = 0
  while (i < line.at.length - 2 && line.run[i + 1] < d) i++
  const [p, q] = [line.at[i], line.at[i + 1]]
  const u = (d - line.run[i]) / (line.run[i + 1] - line.run[i])
  const [x, y, z] = p.map((v, k) => v + (q[k] - v) * u)
  return { x, y, z, yaw: Math.atan2(q[0] - p[0], -(q[2] - p[2])) }
}

/** The log train comes by all the time: metres its nose has travelled. */
export const HAUL = { speed: 7.5, train: 42, rest: 5 }
export function hauled(line: Line, t: number) {
  const lap = (line.long + HAUL.train) / HAUL.speed + HAUL.rest
  return (t % lap) * HAUL.speed
}

function railway(stage: Stage) {
  const { track, land, plot } = stage
  const line = logLine(track)
  const n = Math.floor(line.long / 5)
  for (let i = 0; i <= n; i++) {
    const p = along(line, i * 5)
    const { s } = land.nearest(p.x, p.z).p
    const low = Math.min(p.y - 1, land.height(p.x, p.z) - 0.6)
    plot.at(s).forEach((b, level) => {
      const far = level === 1
      b.place(p.x, p.y, p.z, p.yaw)
      b.kind = KIND.wood
      // Two raking legs, a cap and a cross for every five metres.
      const deep = p.y - low
      const foot = 1.2 + deep * 0.16
      if (deep > 1.6)
        for (const e of [-1, 1])
          b.tube(
            '#7a4d2e',
            e * foot,
            -deep,
            0,
            0.26,
            e * 1.2,
            -0.8,
            0,
            0.22,
            far ? 3 : 5,
            false,
          )
      b.box(BEAM, 0, -0.75, 0, 3.6, 0.42, 0.42)
      if (deep > 3 && !far)
        for (const e of [-1, 1])
          b.box('#7a4d2e', 0, -deep * 0.52, 0.2, 0.18, deep * 0.86, 0.14, {
            z: e * Math.atan2(2.6, deep * 0.86),
          })
      if (i < n) {
        const q = along(line, i * 5 + 5)
        const rise = q.y - p.y
        const long = 5.15
        const tilt = { x: Math.atan2(rise, 5) }
        for (const e of [-1, 1]) {
          b.box(BEAM, e * 1.05, -0.4 + rise / 2, -2.5, 0.34, 0.4, long, tilt)
          b.kind = KIND.metal
          b.box(
            '#9aa3ae',
            e * 0.72,
            0.08 + rise / 2,
            -2.5,
            0.1,
            0.14,
            long,
            tilt,
          )
          b.kind = KIND.wood
        }
        if (!far)
          for (let k = 0; k < 5; k++)
            b.box(
              k % 2 ? '#7a5236' : '#6b472f',
              0,
              -0.1 + (rise * (k + 0.5)) / 5,
              -0.5 - k,
              2.9,
              0.18,
              0.34,
            )
      }
      b.home()
      b.kind = KIND.plain
    })
  }
  // A rocky knoll swallows each end.
  for (const end of [0, 1]) {
    const p = along(line, end ? line.long : 0)
    const way = end ? 0 : Math.PI
    const at = {
      ...spot(stage, p.x, p.z, p.yaw + way),
      y: p.y - 0.3,
    }
    stage.stand(at, (b, far) => {
      tunnel(b, far)
      b.kind = KIND.rock
      // Low and narrow on the side of the road.
      const away = end ? 1 : -1
      for (const [x, y, z, r, seed] of [
        [-3.6, 2, -3.4, 3.4, 3],
        [7, 1.4, -3.5, 4.6, 8],
        [0.6, 5.2, -4.6, 4, 5],
        [5, 5.4, -5.6, 4.8, 11],
        [3, 5.6, -9.4, 5.2, 14],
        [9, 0.5, -10, 6, 21],
      ])
        b.lump(
          ['#8d8474', '#a0937f', '#7e776c'][seed % 3],
          x * away,
          y,
          z,
          r,
          r * 0.92,
          r,
          seed,
          far ? 0 : 1,
          '#6f9f48',
        )
      b.kind = KIND.plain
      if (far) return
      // Their feet are well inside the rock.
      for (const [x, y, z, tall, turn] of [
        [2, 7.4, -5.4, 9, 4],
        [5.6, 6.6, -6.2, 12, 9],
      ]) {
        const r = tall / 9.4
        const size = [r, tall / 10, r] as const
        b.stamp(PLANTS.fir, { x: away * x, y, z, turn, size })
      }
    })
  }
}

// ---- The covered bridge ------------------------------------------------------------

/** Four metres of it. Local -z is ahead. */
function bay(b: Bag, far: boolean, w: number, nth: number) {
  const long = 4.8
  const mid = -2
  b.kind = KIND.wood
  for (const e of [-1, 1]) {
    const x = e * w
    b.box(BEAM, x, 3.6, 0, 0.5, 9.2, 0.5)
    b.box(BEAM, x, 0.9, mid, 0.4, 0.44, long)
    b.box(BEAM, x, 5.9, mid, 0.44, 0.5, long)
    // Boards outside: low ones to keep horses calm, and a band at the top.
    b.box(BARN, x + e * 0.34, -0.1, mid, 0.18, 2.2, long)
    b.box(BARN, x + e * 0.34, 7.1, mid, 0.18, 2.4, long)
    b.box(CREAM, x + e * 0.42, 5.94, mid, 0.14, 0.22, long)
    if (!far) {
      const a = Math.atan2(4, 4.6)
      for (const t of [-1, 1])
        b.box('#a56d41', x + t * 0.12, 3.4, mid, 0.2, 6.2, 0.26, { x: t * a })
      b.box(BEAM, e * (w - 1), 7.1, 0, 2.8, 0.28, 0.3, { z: e * 0.8 })
    }
    // Roof, with its boards seen from below.
    const run = w + 1.5
    const rise = 3.4
    const len = Math.hypot(run, rise) + 0.3
    const tilt = { z: -e * Math.atan2(rise, run) }
    b.box(
      nth % 2 ? '#5d6e63' : '#667a6d',
      (e * run) / 2,
      8.1 + rise / 2 + 0.2,
      mid,
      len,
      0.22,
      long,
      tilt,
    )
    if (!far)
      b.box(
        nth % 2 ? '#c89460' : PLANK,
        (e * run) / 2,
        8.1 + rise / 2,
        mid,
        len - 0.4,
        0.1,
        long,
        tilt,
      )
  }
  b.box(BEAM, 0, 8, 0, w * 2, 0.46, 0.46)
  b.box(BEAM, 0, 9.7, 0, 0.36, 3, 0.36)
  if (nth % 2 === 0) {
    b.kind = KIND.plain
    b.glow = 1
    b.tube(WARM, 0, 6.5, -2, 0.34, 0, 7.2, -2, 0.24, far ? 4 : 6)
    b.glow = 0
    b.tube('#3a2c26', 0, 7.2, -2, 0.42, 0, 7.5, -2, 0.1, far ? 4 : 6)
    b.tube('#3a2c26', 0, 7.5, -2, 0.03, 0, 9.6, -2, 0.03, 3, false)
  }
  b.kind = KIND.plain
}

/** The red front of the bridge. Local +z looks at whoever comes. */
function portal(b: Bag, far: boolean, w: number) {
  const run = w + 1.5
  b.kind = KIND.wood
  plate(
    b,
    BARN,
    [
      [-run, 8],
      [-w - 0.3, 8],
      [-w - 0.3, 6.6],
      [-w + 2.4, 7.5],
      [w - 2.4, 7.5],
      [w + 0.3, 6.6],
      [w + 0.3, 8],
      [run, 8],
      [0, 11.7],
    ],
    0.1,
    0.34,
  )
  for (const e of [-1, 1]) {
    b.box(BARN, e * (w + 0.05), 3.4, 0.2, 0.9, 9, 0.5)
    b.box(CREAM, e * (w - 0.42), 3.4, 0.36, 0.16, 7, 0.3)
    b.box(
      CREAM,
      (e * run) / 2,
      9.95,
      0.42,
      Math.hypot(run, 3.7) + 0.3,
      0.34,
      0.26,
      { z: -e * Math.atan2(3.7, run) },
    )
  }
  b.box(CREAM, 0, 7.42, 0.42, (w - 2.2) * 2, 0.2, 0.2)
  b.kind = KIND.plain
  if (far) return
  // Two baskets of flowers, and a brass salmon for a weathervane.
  for (const e of [-1, 1]) {
    b.kind = KIND.leaf
    b.sway = 0.04
    b.lump('#4f9a3c', e * (w - 1.7), 5.9, 0.7, 0.6, 0.5, 0.6, 4, 0, '#ff8fc2')
    b.sway = 0
    b.kind = KIND.plain
  }
  b.tube('#3a4660', 0, 11.6, 0.2, 0.06, 0, 13.6, 0.2, 0.05, 4)
  b.kind = KIND.gloss
  b.tube(GOLD, -0.9, 13.4, 0.2, 0.08, 0.1, 13.4, 0.2, 0.34, 6)
  b.tube(GOLD, 0.1, 13.4, 0.2, 0.34, 1, 13.4, 0.2, 0.05, 6)
  b.box(GOLD, -1.1, 13.4, 0.2, 0.4, 0.7, 0.08)
  b.kind = KIND.plain
}

// ---- Timber gates -----------------------------------------------------------------------

function gateway(b: Bag, far: boolean, w: number) {
  b.kind = KIND.wood
  for (const e of [-1, 1]) {
    b.box(BEAM, e * w, 2.8, 0, 0.62, 11, 0.62, { z: e * 0.03 })
    b.box(BEAM, e * (w + 1.5), -0.4, 0, 0.36, 6.4, 0.36, { z: e * 0.5 })
    b.box('#a56d41', e * (w - 1.5), 6.6, 0, 3.6, 0.36, 0.36, { z: e * 0.8 })
    if (!far) b.box(CREAM, e * w, 8.5, 0, 0.9, 0.3, 0.9)
  }
  b.box(BEAM, 0, 7.9, 0, w * 2 + 2.4, 0.62, 0.62)
  b.kind = KIND.plain
  for (const x of [-3.4, 3.4]) {
    b.tube('#3a2c26', x, 7.2, 0, 0.04, x, 7.7, 0, 0.04, 3, false)
    b.tube('#3a2c26', x, 6.95, 0, 0.46, x, 7.25, 0, 0.12, far ? 4 : 6)
    b.glow = 1
    b.tube(WARM, x, 6.25, 0, 0.2, x, 6.95, 0, 0.34, far ? 4 : 6)
    b.glow = 0
  }
}

// ---- People who fish ----------------------------------------------------------------------

/** A platform outside the railing. Local +z looks at the road. */
function perch(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box(PLANK, 0, -0.1, 0, 7, 0.24, 3.4)
  for (const x of [-3, 3]) b.box(BEAM, x, -1.6, 0.6, 0.3, 4, 0.3, { x: 0.7 })
  b.box(BEAM, 0, 0.95, -1.6, 7, 0.14, 0.18)
  b.box(BEAM, 0, 0.5, -1.6, 7, 0.1, 0.12)
  for (const x of [-3.4, -1.2, 1.2, 3.4])
    if (!far || Math.abs(x) > 3) b.box(BEAM, x, 0.4, -1.6, 0.16, 1.1, 0.16)
  b.kind = KIND.plain
}

/** Someone at the rail with a long rod, a float and a bucket. */
function angler(
  b: Bag,
  x: number,
  far: boolean,
  o: { top: string; hat: string; size?: number },
) {
  folk(b, x, 0, -0.9, Math.PI, far, o)
  if (far) return
  pipe(
    b,
    '#5a3a26',
    [
      [x + 0.35, 1, -1.2],
      [x + 0.5, 2.5, -3],
      [x + 0.6, 3.1, -4.6],
    ],
    0.05,
    3,
  )
  b.tube('#e8edf2', x + 0.6, 3.1, -4.6, 0.02, x + 0.6, -6, -5, 0.02, 3, false)
  b.lump(RED, x + 0.6, -6, -5, 0.24, 0.24, 0.24, 2)
  tub(b, '#7f93a8', x - 0.8, 0, -0.5, 0.34, 0.5)
  b.box('#f0645a', x - 0.8, 0.7, -0.5, 0.1, 0.5, 0.34, { z: 0.3 })
}

/** A bear with a folding chair. He pays his licence in honey. */
function bearAngler(b: Bag, x: number, far: boolean) {
  const fur = '#7a4d30'
  b.box(fur, x, 1.1, -0.4, 1.3, 1.5, 1)
  b.lump(fur, x, 2.25, -0.5, 0.62, 0.58, 0.58, 4)
  b.box('#c9a070', x, 2.12, -1.04, 0.4, 0.32, 0.34)
  for (const e of [-1, 1]) {
    b.lump(fur, x + e * 0.45, 2.75, -0.45, 0.2, 0.22, 0.14, 2)
    b.box(fur, x + e * 0.75, 1.3, -0.8, 0.34, 0.36, 1.1, { x: 0.3 })
    b.box(fur, x + e * 0.4, 0.25, -0.8, 0.44, 0.5, 0.9)
  }
  b.tube('#ffc531', x, 2.7, -0.5, 0.7, x, 2.78, -0.5, 0.66, 9)
  b.tube('#ffc531', x, 2.78, -0.5, 0.42, x, 3.1, -0.5, 0.34, 8)
  if (far) return
  b.box('#1d2333', x, 2.24, -1.22, 0.16, 0.12, 0.06)
  pipe(
    b,
    '#5a3a26',
    [
      [x + 0.8, 1.2, -1.2],
      [x + 1.1, 3, -3],
      [x + 1.2, 3.7, -5],
    ],
    0.07,
    3,
  )
  b.tube('#e8edf2', x + 1.2, 3.7, -5, 0.02, x + 1.2, -6, -5.4, 0.02, 3, false)
  b.lump(RED, x + 1.2, -6, -5.4, 0.3, 0.3, 0.3, 2)
}

/** The fish that Steve talks about, at the size that he says. */
function fishStory(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box(BEAM, -3, 3.6, 0, 0.4, 8, 0.4)
  b.box(BEAM, 3, 3.6, 0, 0.4, 8, 0.4)
  b.box(BEAM, 0, 7.4, 0, 7.4, 0.46, 0.46)
  b.kind = KIND.gloss
  // It hangs by its tail, and is thick enough to feed the whole camp.
  const n = far ? 8 : 24
  const line: [y: number, wide: number, deep: number][] = [
    [6.2, 0.16, 0.08],
    [5.7, 0.4, 0.2],
    [5.1, 0.72, 0.42],
    [4.4, 1.06, 0.66],
    [3.6, 1.24, 0.8],
    [2.8, 1.22, 0.8],
    [2.1, 1.02, 0.7],
    [1.5, 0.74, 0.54],
    [1.05, 0.42, 0.32],
    [0.86, 0.1, 0.08],
  ]
  const [red, back, pale, head] = [
    '#d8362c',
    '#8f1a24',
    '#ffab84',
    '#4d7f52',
  ].map(ink)
  const c = red.clone()
  let old: number[] | null = null
  for (const [y, w, d] of line) {
    const row = Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2
      const u = Math.cos(a)
      c.copy(red).lerp(u > 0 ? pale : back, Math.abs(u) ** 1.7 * 0.85)
      if (y < 2) c.lerp(head, 0.9)
      const dots = Math.sin(y * 9 + a * 5) * Math.sin(a * 11 - y * 7) > 0.7
      return b.vert(u * w, y, Math.sin(a) * d, c, dots && u < 0.3 ? 0.62 : 1)
    })
    if (old)
      for (let i = 0; i < n; i++) b.quad(old[i], old[i + 1], row[i], row[i + 1])
    old = row
  }
  for (const [pts, thick] of [
    // Tail, back fin, belly fin, and the hook of its jaw.
    [
      [
        [-1.3, 7.2],
        [-0.5, 6.75],
        [0, 6.6],
        [0.5, 6.75],
        [1.3, 7.2],
        [0.34, 5.7],
        [-0.34, 5.7],
      ],
      0.07,
    ],
    [
      [
        [-1.1, 4.5],
        [-1.75, 4.2],
        [-1.62, 3.4],
        [-1.1, 3],
      ],
      0.06,
    ],
    [
      [
        [0.8, 4.7],
        [1.5, 5.1],
        [1.3, 4.3],
        [1, 4],
      ],
      0.06,
    ],
    [
      [
        [-0.28, 1.1],
        [0.2, 1.1],
        [0.46, 0.62],
        [0.1, 0.72],
      ],
      0.14,
    ],
  ] as const)
    plate(
      b,
      thick > 0.1 ? '#4d7f52' : '#c9372c',
      pts.map((q) => [...q]),
      -thick,
      thick,
    )
  b.kind = KIND.plain
  for (const e of [-1, 1]) {
    ball(b, '#ffd23a', -0.18, 1.8, e * 0.54, 0.26, 0.26, 7, 5)
    ball(b, '#1d2333', -0.18, 1.8, e * 0.74, 0.13, 0.13, 6, 4)
  }
}

export function* bridge(stage: Stage): Steps<void> {
  const { plot } = stage
  const letter = stage.letter.bind(stage)
  railway(stage)

  // ---- Covered bridge
  for (let s = ROOFED.s0, k = 0; s < ROOFED.s1; s += 4, k++) {
    const at = stage.onRoad(s)
    const w = Math.max(reach(at.p, -1), reach(at.p, 1)) + 0.75
    stage.stand(at, (b, far) => bay(b, far, w, k))
    if (k % 2 === 0) stage.lamp(at, '#ffc877', 15, 1.35, 6)
  }
  const enter = stage.onRoad(ROOFED.s0)
  const leave = stage.onRoad(ROOFED.s1)
  const w0 = reach(enter.p, 1) + 0.75
  const w1 = reach(leave.p, 1) + 0.75
  stage.stand(enter, (b, far) => portal(b, far, w0))
  stage.stand(leave, (b, far) => portal(b, far, w1), 1, Math.PI)
  letter(enter, 'SALMON BRIDGE', 9, 0.55, 7, 1.5, shopSign('#7a2418'))
  stage.notice(396, 11.4, 'FISH HAVE RIGHT OF WAY', 7, 1.12, WARN_LONG, 3)
  yield 'covered bridge'

  // ---- Gates with lamps, and strings of bulbs from one to the next
  const tops = [ROOFED.s1, ...GATES].map((s) => {
    const at = stage.onRoad(s)
    const w = reach(at.p, 1) + 0.9
    return { at, w }
  })
  tops.slice(1).forEach(({ at, w }) => {
    stage.stand(at, (b, far) => gateway(b, far, w))
    stage.lamp(at, '#ffc877', 17, 1.35, 6)
  })
  for (let i = 0; i + 1 < tops.length; i++)
    for (const e of [-1, 1]) {
      const end = ({ at, w }: (typeof tops)[0], up: number): P3 => [
        at.p.x - at.p.nx * e * w,
        at.p.y + up,
        at.p.z - at.p.nz * e * w,
      ]
      const [p, q] = [end(tops[i], 7.4), end(tops[i + 1], 7.8)]
      stringLights(plot.at(tops[i].at.s)[0], p, q, {
        sag: 1.3,
        n: 11,
        colors: ['#ffd98a', '#ffe9c0'],
        size: 0.2,
      })
    }
  yield 'gates and bulbs'

  // ---- People
  const perchAt = (s: number, side: number) => {
    const p = stage.sample(s)
    const at = stage.onRoad(s, side * (reach(p, side) + 2.4))
    return {
      ...at,
      y: at.y - 0.1,
      yaw: at.yaw + (side < 0 ? -Math.PI / 2 : Math.PI / 2),
    }
  }
  let at = perchAt(453, -1)
  stage.stand(at, (b, far) => {
    perch(b, far)
    angler(b, -1.8, far, { top: '#ffc531', hat: '#5f7a4a' })
    angler(b, 1.6, far, { top: '#2f7fd0', hat: RED, size: 0.8 })
  })
  letter(at, 'NO FISHING', 2.5, -1.2, 3.6, 1, 'warn')
  at = perchAt(467, -1)
  stage.stand(at, (b, far) => {
    perch(b, far)
    bearAngler(b, -1.2, far)
    angler(b, 1.9, far, { top: '#8f5bb0', hat: '#ffc531' })
    if (!far) sub(b, 1.9, 0, 0.3, 0, () => umbrella(b, false, RED, CREAM), 0.9)
  })
  at = perchAt(467, 1)
  stage.stand(at, (b, far) => {
    perch(b, far)
    fishStory(b, far)
  })
  letter(at, 'STEVE’S STORY: 9 FEET', 8.5, 0.3, 7.6, 1.2, WOOD_LONG)
  // Not further back: the cabin needs its view of the road.
  at = perchAt(497, -1)
  stage.stand(at, (b, far) => {
    perch(b, far)
    for (let k = 0; k < 6; k++)
      fan(b, -2.6 + k * 1.05, 0, -0.5 + hash(k) * 0.7, 480 + k * 3, far)
  })
  at = perchAt(481, 1)
  stage.stand(at, (b, far) => {
    perch(b, far)
    for (let k = 0; k < 5; k++)
      fan(b, -2.4 + k * 1.2, 0, -0.4 + hash(k + 9) * 0.6, 430 + k * 3, far)
  })
  yield 'anglers'
}
