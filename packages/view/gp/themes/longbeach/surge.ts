import { LIP } from '../../../../gp/courses/longbeach'
import { type Bag, clamp, hash, ink } from '../../mesh'
import { joint } from '../../rig'
import { pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { between, face, grown, lay, W0 } from './wave'

type P2 = readonly [lat: number, up: number]

/** The crest of the last lap, from inside the lip over the top to the back. */
const HIGH: readonly P2[] = [
  [11.7, 7.6],
  [15.4, 8.6],
  [15.6, 14],
  [11.6, 20],
  [4.6, 24.6],
  [-4.4, 26.4],
  [-14, 24.2],
  [-23, 17.6],
  [-31, 8.6],
  [-41, -2],
]
const TONES = [
  '#ffffff',
  '#eafffb',
  '#b6fbf0',
  '#59dcd6',
  '#2bbcc6',
  '#1a9fb4',
  '#128aa3',
  '#0d7690',
  '#0a6580',
]

/**
 * The wave is bigger on the last lap: a second crest stands on the first, and
 * the sea lights up where it breaks, as it does on warm nights.
 */
export function surge(stage: Stage, far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    crest(stage, b, far)
    shine(stage, b, far)
  }).name = 'crest'
  return root
}

const rise = (s: number) => clamp((s - W0 - 20) / 40, 0, 1)

function crest(stage: Stage, b: Bag, far: boolean) {
  const step = far ? 8 : 4
  const ring = (s: number) => {
    const p = between(stage, s)
    const u = rise(s) ** 0.7
    return HIGH.map(([lat, up], k) => {
      const q: P2 = [lat, up * u - (1 - u) * (k > 1 ? 4 : 0)]
      return lay(p, q)
    })
  }
  const end = LIP + 0.3
  const list: number[] = []
  for (let s = W0 + 22; s < end; s += step) list.push(s)
  list.push(end)
  for (let j = 0; j + 1 < list.length; j++) {
    const [p, q] = [ring(list[j]), ring(list[j + 1])]
    for (let k = 0; k + 1 < HIGH.length; k++) {
      const white = k > 1 && hash(j * 5.3 + k) > 0.82
      const c = ink(white ? '#d8f8f4' : TONES[k])
      const v = [p[k + 1], p[k], q[k + 1], q[k]].map((o) =>
        b.vert(o[0], o[1], o[2], c, 0.9 + hash(j * 1.7 + k) * 0.2),
      )
      b.quad(v[0], v[1], v[2], v[3])
    }
  }
  // Its open end, between the old mouth and the new top.
  const last = ring(end)
  const p = between(stage, end)
  const inner: P2[] = [
    [11.7, 7.6],
    [12.4, 8.4],
    [11.5, 12],
    [7.4, 15.4],
    [2.4, 17.4],
    [-4, 18.2],
    [-10.6, 17],
    [-17, 13.4],
    [-24, 7.6],
    [-38, -2],
  ]
  for (let k = 0; k + 1 < last.length; k++) {
    const c = ink(k % 3 ? '#8cebe2' : '#f2fffc')
    const v = [last[k + 1], last[k], lay(p, inner[k + 1]), lay(p, inner[k])]
    const ids = v.map((o) => b.vert(o[0], o[1], o[2], c, 1))
    b.quad(ids[2], ids[3], ids[0], ids[1])
    b.quad(ids[0], ids[1], ids[2], ids[3])
  }
  // Fingers of foam, longer than those below them.
  for (let s = W0 + 46, i = 0; s < end; s += far ? 6 : 3, i++) {
    const at = between(stage, s)
    const u = rise(s) ** 0.7
    const size = 1.2 + hash(i * 3.3) * 1.3
    const path = (
      [
        [15.2, 9.6],
        [15.8 + size * 0.7, 8.2 - size * 0.4],
        [15.4 + size * 0.5, 7 - size * 1.4],
        [14.4, 6 - size * 2],
      ] as const
    ).map(([lat, up]) => lay(at, [lat, up * u]))
    pipe(b, '#ffffff', path, (w) => (0.62 - w * 0.5) * size, far ? 3 : 5)
  }
}

/** Threads of blue light that run up the hollow and along it. */
function shine(stage: Stage, b: Bag, far: boolean) {
  b.glow = 1
  const n = far ? 6 : 15
  for (let i = 0; i < n; i++) {
    const k0 = 1.2 + hash(i * 7.7) * 8.6
    const from = W0 + 24 + hash(i * 3.1) * 52
    const long = 9 + hash(i * 1.9) * 16
    const c = i % 3 ? '#38e6ff' : '#8dfff0'
    let was: { a: number; b: number } | null = null
    const wide = 0.1 + hash(i) * 0.12
    for (let j = 0; j <= 8; j++) {
      const u = j / 8
      const s = Math.min(LIP, from + long * u)
      // The threads climb as they run, for the water does so too.
      const k = clamp(k0 + u * 1.6 + Math.sin(j * 1.3 + i) * 0.18, 0, 10.9)
      const f = Math.floor(k)
      const p = between(stage, s)
      const at = (q: number) => {
        const e = Math.min(10.99, Math.max(0, q))
        const g = Math.floor(e)
        const [a, d] = [face(s, g, 0.5), face(s, Math.min(11, g + 1), 0.5)]
        return lay(p, [
          a[0] + (d[0] - a[0]) * (e - g),
          a[1] + (d[1] - a[1]) * (e - g),
        ])
      }
      if (f > 11 || grown(s) < 0.2) continue
      const w = wide * Math.sin(Math.PI * (0.06 + u * 0.88))
      const blue = ink(c)
      const [up, down] = [at(k + w), at(k - w)]
      const next = {
        a: b.vert(up[0], up[1], up[2], blue, 1),
        b: b.vert(down[0], down[1], down[2], blue, 1),
      }
      if (was) b.quad(was.a, was.b, next.a, next.b)
      was = next
    }
  }
  b.glow = 0
}
