import { LIP } from '../../../../gp/courses/longbeach'
import { type Bag, blendInk, clamp, hash, ink, noise2 } from '../../mesh'
import { joint } from '../../rig'
import { ball, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { back, between, curve, lay, type P2, W0 } from './wave'

/** The crest of the last lap, from inside the lip over the top to the back. */
const HIGH: readonly P2[] = [
  [11.9, 7.4],
  [15, 8],
  [16.2, 13],
  [13, 19.4],
  [6, 24],
  [-3.4, 26],
  [-13, 24],
  [-22.4, 17.8],
  [-31, 8.6],
  [-41, -2],
]
const TONES = ['#ffffff', '#c9fff4', '#4fe0dc', '#17a5bb', '#0b7f9c', '#07506e']

/**
 * The wave is bigger on the last lap: a second crest stands on the first. Its
 * paint is brighter than white near the lip, for the water shines at night.
 */
export function surge(stage: Stage, far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => crest(stage, b, far)).name = 'crest'
  return root
}

const rise = (s: number) => clamp((s - W0 - 20) / 40, 0, 1)

function crest(stage: Stage, b: Bag, far: boolean) {
  const n = far ? 9 : 27
  // It grows out of the back of the first crest, so it never crosses the road.
  const line = (s: number, u: number): P2 => {
    const w = rise(s) ** 0.7
    const [x0, y0] = back(s, u * 7)
    const [x1, y1] = curve(HIGH, u * 9)
    return [x0 + (x1 - x0) * w, y0 - 0.2 + (y1 - y0 + 0.2) * w]
  }
  const top = (s: number, u: number) => lay(between(stage, s), line(s, u))
  const end = LIP + 0.3
  const list: number[] = []
  for (let s = W0 + 22; s < end; s += far ? 8 : 3) list.push(s)
  list.push(end)
  let last: number[] | null = null
  for (const s of list) {
    const row = Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n
      const k = Math.min(4.999, u * 5)
      const tone = blendInk(TONES[Math.floor(k)], TONES[Math.ceil(k)], k % 1)
      const o = top(s, u)
      // Foam runs down it in long bands.
      const run = noise2(s * 0.5 + u * 5, u * 2.4) ** 3
      return b.vert(
        o[0],
        o[1],
        o[2],
        tone,
        (2.7 - 1.7 * Math.min(1, u * 1.5)) * (0.86 + run * 1.3),
      )
    })
    if (last)
      for (let i = 0; i < n; i++)
        b.quad(last[i + 1], last[i], row[i + 1], row[i])
    last = row
  }
  // Its open end, between the old mouth and the new top.
  const p = between(stage, end)
  const c0 = ink('#eafffb')
  const c1 = ink('#5fe6e0')
  let was: [number, number] | null = null
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const o = top(end, u)
    const q =
      u > 0.88
        ? ([-24 - (u - 0.88) * 120, 7.6 - (u - 0.88) * 80] as P2)
        : back(LIP, Math.min(7, (u / 0.88) * 7))
    const r = lay(p, q)
    const next: [number, number] = [
      b.vert(o[0], o[1], o[2], c0, 1.9),
      b.vert(r[0], r[1], r[2], c1, 1.3),
    ]
    if (was) {
      b.quad(was[0], was[1], next[0], next[1])
      b.quad(next[0], next[1], was[0], was[1])
    }
    was = next
  }
  // Heaps of foam along the edge, and fingers longer than those below them.
  b.glow = 0.8
  for (let s = W0 + 44, i = 0; s < end; s += far ? 5 : 1.7, i++) {
    const at = between(stage, s)
    const [tipLat, tipUp] = line(s, 0)
    const size = 0.7 + hash(i * 3.3) * 1.2
    const heap = lay(at, [
      tipLat + 3.1 + hash(i * 7) * 0.8,
      tipUp + 0.8 + hash(i * 5) * 2.4,
    ])
    ball(
      b,
      '#f4fffd',
      heap[0],
      heap[1],
      heap[2],
      size,
      size * 0.7,
      far ? 5 : 7,
      far ? 3 : 4,
    )
    if (i % 2 && !far) {
      const path = (
        [
          [3.1, 1.2],
          [3.7 + size * 0.5, -size * 0.4],
          [3.3 + size * 0.3, -0.8 - size * 1.1],
          [2.7, -1.2 - size * 1.7],
        ] as const
      ).map(([lat, up]) => lay(at, [tipLat + lat, tipUp + up]))
      pipe(b, '#e2fffa', path, (w) => (0.5 - w * 0.42) * size, 5)
    }
  }
  b.glow = 0
}
