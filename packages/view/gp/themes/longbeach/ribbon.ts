import { LANES, PLUNGER, RIDE } from '../../../../gp/courses/longbeach'
import { reach } from '../../land'
import { magAt, onMag } from '../../mag'
import { ink } from '../../mesh'
import type { Stage } from '../../stage'
import { CREAM, MAT } from './kit'

/**
 * Bands of paint with straight edges on a road that may turn over. The cells
 * of the road itself are too coarse for a slant.
 */

type Edge = (s: number) => number

/** A band from `s0` to `s1`, between two lines given as metres to the right. */
function band(
  stage: Stage,
  s0: number,
  s1: number,
  lo: Edge,
  hi: Edge,
  color: string,
  kind: number,
  up = 0.035,
) {
  const { track } = stage
  const mag = !!magAt(track, (s0 + s1) / 2)
  const vert = (s: number, lat: number) => {
    if (mag) {
      const f = onMag(track, s, lat, up)
      return [f.x, f.y, f.z] as const
    }
    // On the chord between two samples, as the road is drawn.
    const seam = Math.floor(s / 2 + 1e-6) * 2
    const p = stage.sample(seam)
    const q = stage.sample(seam + 2)
    const u = (s - seam) / 2
    const on = (k: 'x' | 'y' | 'z', n: 'nx' | 'ny' | 'nz') =>
      (p[k] - p[n] * lat) * (1 - u) + (q[k] - q[n] * lat) * u
    return [on('x', 'nx'), on('y', 'ny') + up, on('z', 'nz')] as const
  }
  // Pieces end where the road has its own seams, so that none cuts a corner.
  for (let a = s0; a < s1 - 1e-6;) {
    const b = Math.min(s1, Math.floor(a) + 1)
    const m = stage.sample(Math.floor(a / 2) * 2)
    const [left, right] = [-reach(m, -1), reach(m, 1)]
    const clip = (v: number) => Math.max(left, Math.min(right, v))
    const e = [lo(a), hi(a), lo(b), hi(b)].map(clip)
    if (e[1] - e[0] > 0.01 || e[3] - e[2] > 0.01)
      stage.plot.both(a, (bag) => {
        bag.kind = kind
        const c = ink(color)
        const v = [
          vert(a, e[0]),
          vert(a, e[1]),
          vert(b, e[2]),
          vert(b, e[3]),
        ].map((p) => bag.vert(p[0], p[1], p[2], c))
        bag.quad(v[0], v[1], v[2], v[3])
        bag.kind = MAT.plain
      })
    a = b
  }
}

/** An arrow head as wide as `wide` to each side, with its tip at `tip`. */
function chevron(
  stage: Stage,
  tip: number,
  wide: number,
  slope: number,
  thick: number,
  color: string,
  kind: number,
) {
  const s0 = tip - wide * slope - thick
  const at = (s: number) => Math.max(0, Math.min(wide, (tip - s) / slope))
  const near = (s: number) =>
    Math.max(0, Math.min(wide, (tip - thick - s) / slope))
  band(stage, s0, tip, near, at, color, kind)
  band(
    stage,
    s0,
    tip,
    (s) => -at(s),
    (s) => -near(s),
    color,
    kind,
  )
}

/** Arrows round the loop, an alley to bowl on, and a barber's pole. */
export function* bands(stage: Stage) {
  const wood = MAT.wood
  for (let s = RIDE.loop + 4; s < RIDE.gap - 4; s += 9)
    chevron(stage, s, 2.9, 0.8, 1.5, '#ffd23c', wood)
  yield 'loop'
  for (let s = RIDE.bowl + 26; s < RIDE.run - 14; s += 26) {
    // Seven darts to aim by, as in every alley.
    for (let k = -3; k <= 3; k++) {
      const lat = k * 1.75
      const tip = s - Math.abs(k) * 2.4
      const c = k ? '#c8452f' : '#7a2f45'
      const half = (v: number) => Math.min(0.42, Math.max(0, (tip - v) * 0.26))
      band(
        stage,
        tip - 1.9,
        tip,
        (v) => lat - half(v),
        (v) => lat + half(v),
        c,
        wood,
      )
    }
    for (const lat of [-2.6, 0, 2.6])
      band(
        stage,
        s + 9,
        s + 9.5,
        () => lat - 0.25,
        () => lat + 0.25,
        '#7a4a2c',
        wood,
      )
  }
  yield 'alley'
  const [a, b] = [RIDE.run + 14, RIDE.end - 4]
  for (let k = -4; k < 22; k++) {
    // Each stripe drifts a metre to the left for every two it runs on.
    const mid = (s: number) => -14 + k * 6 - (s - a) / 2
    band(
      stage,
      a,
      b,
      mid,
      (s) => mid(s) + 2.9,
      k % 2 ? '#e2413a' : '#2f6fc4',
      wood,
    )
  }
  yield 'pole'
  // The shooter lane: yellow heads one after another, up to the table.
  for (let s = PLUNGER + 16; s < LANES - 7; s += 11) {
    const w = reach(stage.sample(s), 1) * 0.62
    chevron(stage, s, w, 0.62, 3.2, '#ffd23c', MAT.gloss)
    chevron(stage, s + 1.1, w, 0.62, 0.5, CREAM, MAT.gloss)
  }
  yield 'shooter'
}
