import { LANES } from '../../../../gp/courses/longbeach'
import { sampleAt } from '../../../../gp/track'
import type { GpSample, GpTrack } from '../../../../gp/types'
import { clamp } from '../../mesh'
import { ball, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { bar, CYAN, CREAM, MAT, type P3, PINK, RED } from './kit'
import { letterTube } from './pike'

/**
 * What hangs over a pinball table: a rail of chrome wire that swings across it
 * from wall to wall with steel balls on it, banks of targets, and gates.
 */

/** Metres down the table, to the right, and over the floor. */
const WAY: readonly (readonly [d: number, lat: number, up: number])[] = [
  [-16, -15.4, 4.4],
  [-2, -14.6, 5.6],
  [12, -8.5, 8.2],
  [26, 2, 9.2],
  [40, 11.5, 8.2],
  [52, 14.7, 6],
  [70, 14.7, 4.8],
  [90, 14.7, 4.6],
  [104, 12.2, 7],
  [118, 1.5, 9],
  [132, -10.5, 8.2],
  [144, -14.7, 6],
  [160, -14.7, 4.8],
  [172, -12, 7.2],
  [184, -1, 9.4],
  [196, 11, 8],
  [206, 14.9, 5],
]
const END = WAY[WAY.length - 1][0]

/** The middle of the rail: how far across, and how high. */
function wayAt(d: number) {
  let i = 1
  while (i < WAY.length - 2 && WAY[i + 1][0] < d) i++
  const [a, b] = [WAY[i], WAY[i + 1]]
  const [o, c] = [WAY[i - 1], WAY[Math.min(WAY.length - 1, i + 2)]]
  if (d < a[0]) {
    const u = (d - o[0]) / (a[0] - o[0])
    return [o[1] + (a[1] - o[1]) * u, o[2] + (a[2] - o[2]) * u]
  }
  const h = b[0] - a[0]
  const u = clamp((d - a[0]) / h, 0, 1)
  return [1, 2].map((k) => {
    const m0 = ((b[k] - o[k]) / (b[0] - o[0])) * h
    const m1 = ((c[k] - a[k]) / (c[0] - a[0] || 1)) * h
    const [q, w] = [u * u, u * u * u]
    return (
      a[k] * (2 * w - 3 * q + 1) +
      b[k] * (3 * q - 2 * w) +
      m0 * (w - 2 * q + u) +
      m1 * (w - q)
    )
  })
}

const p = {} as GpSample
/** A place on the rail, with the way it runs and the way across it. */
export function onRail(track: GpTrack, d: number) {
  const at = (e: number): P3 => {
    const [lat, up] = wayAt(e)
    sampleAt(track, LANES + e, p)
    return [p.x - p.nx * lat, p.y + up, p.z - p.nz * lat]
  }
  const m = at(d)
  const [a, b] = [at(d - 0.4), at(d + 0.4)]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const f = [0, 1, 2].map((k) => (b[k] - a[k]) / l) as unknown as P3
  const h = Math.hypot(f[0], f[2])
  return { p: m, f, r: [-f[2] / h, 0, f[0] / h] as P3, steep: l / 0.8 }
}
export const RAIL = { d0: WAY[0][0] + 1, d1: END - 1 }

/** Half its width: a ball of 0.62 m lies on the lower two wires. */
const HALF = 0.62

function* rail(stage: Stage) {
  const side = (d: number, x: number, y: number): P3 => {
    const { p, r } = onRail(stage.track, d)
    return [p[0] + r[0] * x, p[1] + y, p[2] + r[2] * x]
  }
  const wires: [number, number, string, number, boolean][] = [
    [-0.42, 0, '#e9f0f7', 0.075, false],
    [0.42, 0, '#e9f0f7', 0.075, false],
    [-HALF - 0.12, 0.72, '#dfe7ef', 0.06, false],
    [HALF + 0.12, 0.72, '#dfe7ef', 0.06, false],
    [0, -0.3, PINK, 0.07, true],
  ]
  const LONG = 11
  for (let d0 = RAIL.d0, n = 0; d0 < RAIL.d1; d0 += LONG, n++) {
    const d1 = Math.min(RAIL.d1, d0 + LONG)
    for (const [far, b] of stage.plot.at(LANES + d0).entries()) {
      const steps = far ? 4 : 10
      for (const [x, y, color, thick, lit] of wires) {
        if (far && y > 0.5) continue
        b.kind = lit ? MAT.plain : MAT.chrome
        b.glow = lit ? 1 : 0
        pipe(
          b,
          lit && n % 2 ? CYAN : color,
          Array.from({ length: steps + 1 }, (_, i) =>
            side(d0 + ((d1 - d0) * i) / steps, x, y),
          ),
          far ? thick * 1.5 : thick,
          far ? 4 : 8,
        )
      }
      b.glow = 0
      if (far) continue
      // Hoops hold the wires apart.
      b.kind = MAT.chrome
      for (let d = d0 + 1; d < d1; d += 2.75) {
        const hoop = Array.from({ length: 11 }, (_, i): P3 => {
          const a = Math.PI * (-0.12 + (i / 10) * 1.24)
          return side(d, -Math.cos(a) * (HALF + 0.12), 0.5 - Math.sin(a) * 0.62)
        })
        pipe(b, '#cfd8e2', hoop, 0.05, 6)
      }
    }
    // Where it runs along a wall it stands on legs.
    for (const d of [d0 + 2, d0 + 7.5]) {
      const [lat, up] = wayAt(d)
      if (Math.abs(lat) < 13.6 || d > d1) continue
      for (const [far, b] of stage.plot.at(LANES + d).entries()) {
        const [x, y, z] = side(d, 0, -0.1)
        b.kind = MAT.chrome
        b.tube('#dfe7ef', x, y - up - 0.6, z, 0.13, x, y, z, 0.1, far ? 5 : 12)
        b.kind = MAT.gloss
        ball(b, RED, x, y - 0.12, z, 0.24, 0.2, far ? 5 : 14, far ? 3 : 8)
        b.kind = MAT.plain
      }
    }
    if (n % 5 === 4) yield 'wire'
  }
  yield 'wire'
}

const TONES = ['#ff4fa0', '#ffd23c', '#3fd0c9', '#7be04a', '#ff8a2a', '#8a5fd6']

/** Four targets that stand up to be knocked down, turned to the drivers. */
function bank(stage: Stage, word: string, d: number, side: number) {
  word.split('').forEach((letter, i) => {
    const s = LANES + d + i * 3.1
    const at = {
      ...stage.onRoad(s, side * 13.1),
      yaw: stage.sample(s).yaw - side * 0.85,
    }
    stage.stand(at, (b, far) => {
      const tone = TONES[(i + word.length + d) % TONES.length]
      b.kind = MAT.gloss
      b.box('#20204a', 0, 0.16, 0, 2.7, 0.34, 1.1)
      b.box(tone, 0, 1.72, 0, 2.3, 2.9, 0.42)
      b.box(CREAM, 0, 1.72, 0.14, 1.94, 2.5, 0.3)
      b.kind = MAT.chrome
      for (const x of [-1.25, 1.25])
        b.tube('#dfe7ef', x, 0.2, 0, 0.09, x, 3.3, 0, 0.09, far ? 4 : 10)
      b.kind = MAT.plain
      b.glow = 0.5
      const from = b.pos.length
      letterTube(b, letter, tone, 1.65, 0.19, far ? 4 : 9)
      b.rework(from, (v) => v.set(v.x, v.y + 0.9, v.z * 0.5 + 0.34))
      b.glow = 0
    })
  })
}

/** A gate of bulbs over the start of a lane, with its name. */
function gate(
  stage: Stage,
  d: number,
  l: number,
  r: number,
  name: string,
  tone: string,
) {
  const at = stage.onRoad(LANES + d, 0)
  stage.stand(at, (b, far) => {
    const mid = (l + r) / 2
    const half = (r - l) / 2
    const rim: P3[] = Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * Math.PI
      return [mid - Math.cos(a) * half, 3 + Math.sin(a) * 1.7, 0]
    })
    b.kind = MAT.gloss
    pipe(b, tone, [[l, -0.2, 0], ...rim, [r, -0.2, 0]], 0.26, far ? 6 : 14)
    b.kind = MAT.plain
    b.glow = 1
    for (const [k, [x, y]] of rim.entries())
      if (!far || k % 3 === 0)
        for (const z of [-0.24, 0.24])
          ball(b, k % 2 ? '#fff0b8' : '#ffb347', x, y, z, 0.15, 0.15, 9, 6)
    // Three arrows of light that point down into it.
    for (let k = 0; k < 3; k++) {
      const y = 7.6 - k * 0.62
      for (const x of [-1, 1])
        bar(
          b,
          CREAM,
          [mid + x * 0.9, y, 0],
          [mid, y - 0.6, 0],
          0.11,
          far ? 4 : 8,
        )
    }
    b.glow = 0
  })
  const look = {
    back: '#20204a',
    edge: tone,
    ink: '#fff4dc',
    lit: true,
    slim: true,
  }
  stage.letter(at, name, 5.3, 0.3, 4.6, 0.86, look, (l + r) / 2)
}

export function* overhead(stage: Stage) {
  yield* rail(stage)
  bank(stage, 'CATS', 102, 1)
  bank(stage, 'NAP', 146, -1)
  bank(stage, 'SURF', 148, 1)
  bank(stage, 'TILT', 184, -1)
  yield 'targets'
  gate(stage, 32.6, -13.4, -7.5, 'JACKPOT', '#ff4fa0')
  gate(stage, 36.6, 7.8, 13.4, 'ORBIT', '#7be04a')
  yield 'gates'
}
