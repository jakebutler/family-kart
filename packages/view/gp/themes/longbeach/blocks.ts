import type { GpBlock } from '../../../../gp/types'
import { beam } from '../../course'
import { ease } from '../../mesh'
import { shrub } from '../../plants'
import { ball, hoop } from '../../shapes'
import type { Stage } from '../../stage'
import { CREAM, MAT, off, PINK, TURQ } from './kit'
import { between } from './street'

/** What stands in the road and splits it. None of it hides the way ahead. */
export function block(stage: Stage, b: GpBlock): boolean {
  if (b.look === 'chain') chain(stage, b)
  else if (b.look === 'lane') lane(stage, b)
  else if (b.look === 'island') island(stage, b)
  // The stacks belong to the ship, and the racks to Julia's house.
  else if (b.look !== 'shop' && b.look !== 'funnel') return false
  return true
}

/** The chain that pulls trains up the lift, in a trough of timber. */
function chain(stage: Stage, { s0, s1 }: GpBlock) {
  for (let s = s0; s < s1; s += 2) {
    const [p, q] = [between(stage, s), between(stage, Math.min(s1, s + 2))]
    stage.plot.at(s).forEach((b, far) => {
      const cheek = (
        lat: number,
        y0: number,
        y1: number,
        w: number,
        c: string,
      ) => beam(b, p, q, lat, lat, y0, y1, w, c)
      b.kind = MAT.wood
      cheek(-0.4, 0, 0.72, 0.18, '#f7efe0')
      cheek(0.4, 0, 0.72, 0.18, '#f7efe0')
      cheek(0, 0, 0.36, 0.7, '#8c5a36')
      b.kind = MAT.gloss
      cheek(-0.4, 0.72, 0.84, 0.26, '#ff7a63')
      cheek(0.4, 0.72, 0.84, 0.26, '#ff7a63')
      if (far) {
        b.kind = MAT.steel
        cheek(0, 0.36, 0.54, 0.24, '#8d99a5')
        b.kind = MAT.plain
        return
      }
      // Links, flat and upright by turns.
      b.kind = MAT.chrome
      for (let k = 0; k < 6; k++) {
        const r = between(stage, s + (k + 0.5) / 3)
        const [x, y, z] = off(r, 0)
        b.place(x, y + 0.52, z, r.yaw)
        const from = b.pos.length
        hoop(b, '#cfd8e2', 0, 0, 0, 0.13, 0.034, 0.034, 10)
        // Its slope, by the metre.
        const slope = (q.y - p.y) / 2
        b.rework(from, (v) => {
          // The ring lies across x; make it long, and lay every other one flat.
          const [a, h, l] = [v.x, v.y, v.z * 1.75]
          v.set(k % 2 ? h : a, (k % 2 ? a : h) - l * slope, l)
        })
        b.home()
      }
      b.kind = MAT.plain
      if (Math.round((s - s0) / 2) % 3 === 0) {
        const [x, y, z] = off(p, 0)
        b.place(x, y, z, p.yaw)
        b.glow = 1
        for (const k of [-0.4, 0.4])
          ball(b, k < 0 ? '#ffd23c' : '#ff4fa0', k, 0.94, 0, 0.1, 0.1, 10, 7)
        b.glow = 0
        b.home()
      }
    })
  }
  buffer(stage, s0)
}

/** It has stripes, and stands in front for those who cannot decide. */
function buffer(stage: Stage, s0: number) {
  const p = between(stage, s0)
  const [x, y, z] = off(p, 0)
  stage.plot.both(s0, (b) => {
    b.place(x, y, z, p.yaw)
    b.kind = MAT.rubber
    b.tube('#20253a', 0, 0, 0.1, 0.62, 0, 1, 0.1, 0.56, 24)
    b.kind = MAT.gloss
    for (const [k, c] of ['#ffd23c', '#e2304f', '#ffd23c'].entries())
      b.tube(
        c,
        0,
        0.2 + k * 0.26,
        0.1,
        0.65,
        0,
        0.36 + k * 0.26,
        0.1,
        0.64,
        24,
        false,
      )
    b.kind = MAT.plain
    b.glow = 1
    ball(b, '#ff5a3a', 0, 1.12, 0.1, 0.2, 0.2, 14, 9)
    b.glow = 0
    b.home()
  })
}

/** A guide between two lanes: a rail of plastic with light in it. */
function lane(stage: Stage, { s0, s1, lat0, lat1 }: GpBlock) {
  const lat = (lat0 + lat1) / 2
  const step = 1
  // Round in front and behind.
  const wide = (s: number) =>
    0.36 * Math.sqrt(ease(0, 1.6, s - s0 + 0.15) * ease(0, 1.6, s1 - s + 0.15))
  for (let s = s0; s < s1; s += step) {
    const [p, q] = [between(stage, s), between(stage, s + step)]
    stage.plot.at(s).forEach((b) => {
      const w = wide(s + step / 2) * 2
      b.kind = MAT.gloss
      beam(b, p, q, lat, lat, 0, 0.5, w, '#2a2278')
      beam(b, p, q, lat, lat, 0.5, 0.86, w * 0.94, CREAM)
      b.kind = MAT.plain
      b.glow = 1
      beam(b, p, q, lat, lat, 0.86, 0.96, w * 0.5, PINK)
      b.glow = 0
    })
  }
  for (const s of [s0 + 0.2, s1 - 0.2]) {
    const p = between(stage, s)
    const [x, y, z] = off(p, lat)
    stage.plot.both(Math.min(s, s1 - 1), (b) => {
      b.place(x, y, z, p.yaw)
      b.kind = MAT.chrome
      b.tube('#eef4fa', 0, 0, 0, 0.36, 0, 1.3, 0, 0.3, 20)
      b.kind = MAT.rubber
      b.tube('#ff4fa0', 0, 0.34, 0, 0.48, 0, 0.74, 0, 0.48, 24)
      b.kind = MAT.plain
      b.glow = 1
      ball(b, TURQ, 0, 1.42, 0, 0.26, 0.26, 16, 10)
      b.glow = 0
      b.home()
    })
  }
}

const BLOOMS: readonly (readonly [string, string])[] = [
  ['#e24a86', '#ffb0d0'],
  ['#2f6b34', '#7dbb4c'],
  ['#e8a01e', '#ffe27a'],
  ['#2f6b34', '#8fce58'],
]

/** The middle of Retro Row: a bed of flowers with a kerb, and lamps in it. */
function island(stage: Stage, { s0, s1 }: GpBlock) {
  const step = 1
  // Round at both ends.
  const wide = (s: number) =>
    Math.sqrt(ease(0, 1.8, s - s0 + 0.3) * ease(0, 1.8, s1 - s + 0.3))
  for (let s = s0; s < s1; s += step) {
    const [p, q] = [between(stage, s), between(stage, s + step)]
    const w = wide(s + step / 2)
    stage.plot.at(s).forEach((b) => {
      b.kind = MAT.gloss
      const red = Math.round(s - s0) % 2 === 0
      beam(b, p, q, 0, 0, 0, 0.34, 1.4 * w, red ? '#e2304f' : CREAM)
      b.kind = MAT.plain
      beam(b, p, q, 0, 0, 0.34, 0.4, 1.1 * w, '#5b3a2b')
    })
  }
  for (let s = s0 + 1.6, i = 0; s < s1 - 1; s += 1.3, i++) {
    const [x, y, z] = off(between(stage, s), 0)
    const p = between(stage, s)
    if (i % 5 === 2) {
      stage.plot.both(s, (b) => {
        b.place(x, y, z, p.yaw)
        b.kind = MAT.chrome
        b.tube('#eef4fa', 0, 0.3, 0, 0.05, 0, 1.75, 0, 0.05, 10)
        b.kind = MAT.plain
        b.glow = 1
        ball(b, i % 2 ? PINK : TURQ, 0, 1.95, 0, 0.26, 0.26, 16, 10)
        b.glow = 0
        b.home()
      })
      continue
    }
    stage.plot.at(s).forEach((b) => {
      b.place(x, y + 0.34, z, p.yaw)
      shrub(b, 0.62, 0.6, i, BLOOMS[i % 4])
      b.home()
    })
  }
  buffer(stage, s0)
}
