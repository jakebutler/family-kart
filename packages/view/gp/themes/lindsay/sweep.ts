// Long things that follow the road: flumes, halls, tanks and belts.
import type { GpSample } from '../../../../gp/types'
import { riseOf } from '../../../../gp/rides/trough'
import { sampleAt } from '../../course'
import { type Bag, hash, ink, KIND } from '../../mesh'
import type { Site, Stage } from '../../stage'

/** Metres right of the middle, and metres above the road's plane there. */
export type Cut = readonly (readonly [lat: number, up: number])[]

type Path = {
  /** Metres of road for each piece, near and far. */
  step?: number
  long?: number
  kind?: number
  /** Light of its own. */
  glow?: number
  /** Leaves out the version seen from afar. */
  near?: boolean
  /** Shows the back of it too. */
  both?: boolean
}

/** Floor of the road there, with the curve of a flume. */
export const floorAt = (p: GpSample, lat: number) => riseOf(p, lat)

/** Where the lanes of a flume bend, and how often: as the road is drawn. */
const EDGES = [-1, -0.62, -0.3, 0.3, 0.62, 1]
const CUTS = [4, 3, 2, 3, 4]
export const BENDS = CUTS.flatMap((n, k) =>
  Array.from(
    { length: n },
    (_, i) => EDGES[k] + ((EDGES[k + 1] - EDGES[k]) * i) / n,
  ),
).concat(1)

/** The same as it is drawn from afar, and always on phones. */
const FAR_BENDS = [-1, -0.8, -0.5, 0, 0.5, 0.8, 1]

/**
 * Height of what one sees there: flat pieces lie a little above the curve.
 * From afar they are longer as well, so what lies on them keeps its distance.
 */
export function skinAt(p: GpSample, lat: number, far = false) {
  const w = (u: number) => u * (u < 0 ? p.leftW : p.rightW)
  const bends = far ? FAR_BENDS : BENDS
  for (let i = 0; i + 1 < bends.length; i++) {
    const [a, b] = [w(bends[i]), w(bends[i + 1])]
    if (lat > b && i + 2 < bends.length) continue
    const u = (lat - a) / (b - a)
    return floorAt(p, a) * (1 - u) + floorAt(p, b) * u + (far ? 0.07 : 0)
  }
  return floorAt(p, lat)
}

/**
 * Pulls an outline along the road. A piece from left to right shows its upper
 * face, one that goes up shows its left, and one that comes back its lower.
 */
export function sweep(
  stage: Stage,
  s0: number,
  s1: number,
  cut: (s: number, p: GpSample, far: boolean) => Cut,
  tone: (s: number, k: number) => string | null,
  o: Path = {},
) {
  const { step = 2, long = 8, kind = KIND.plain, glow = 0, near, both } = o
  const points = (s: number, far: boolean) => {
    const p = sampleAt(stage.track, s)
    return cut(s, p, far).map(
      ([lat, up]) =>
        [p.x - p.nx * lat, p.y - p.ny * lat + up, p.z - p.nz * lat] as const,
    )
  }
  for (const far of near ? [false] : [false, true]) {
    const by = far ? long : step
    let last = points(s0, far)
    for (let s = s0; s < s1 - 0.01; s += by) {
      const t = Math.min(s1, s + by)
      const next = points(t, far)
      const b = stage.plot.at(s)[far ? 1 : 0]
      b.kind = kind
      b.glow = glow
      for (let k = 0; k + 1 < last.length; k++) {
        const color = tone(s, k)
        if (!color) continue
        const c = ink(color)
        const v = [last[k], last[k + 1], next[k], next[k + 1]].map((q) =>
          b.vert(q[0], q[1], q[2], c),
        )
        b.quad(v[0], v[1], v[2], v[3])
        if (!both) continue
        const w = [last[k], last[k + 1], next[k], next[k + 1]].map((q) =>
          b.vert(q[0], q[1], q[2], c),
        )
        b.quad(w[1], w[0], w[3], w[2])
      }
      b.kind = KIND.plain
      b.glow = 0
      last = next
    }
  }
}

/** Something that stands across the road, in the road's own frame. */
export function across(
  stage: Stage,
  s: number,
  draw: (b: Bag, far: boolean, p: GpSample) => void,
  lat = 0,
) {
  const p = sampleAt(stage.track, s)
  stage.plot.at(s).forEach((b, level) => {
    b.place(p.x - p.nx * lat, p.y - p.ny * lat, p.z - p.nz * lat, p.yaw)
    draw(b, level === 1, p)
    b.home()
    b.kind = KIND.plain
    b.glow = 0
  })
}

/** A place on the road, also between samples. +z looks at coming drivers. */
export function roadSite(stage: Stage, s: number, lat = 0, up = 0): Site {
  const p = sampleAt(stage.track, s)
  return {
    x: p.x - p.nx * lat,
    y: p.y - p.ny * lat + up,
    z: p.z - p.nz * lat,
    yaw: p.yaw,
    s: p.s,
    p,
  }
}

/** A flat patch on the road with a ragged edge: juice, straw or mud. */
export function blotch(
  stage: Stage,
  s: number,
  lat: number,
  r: number,
  seed: number,
  tone: (k: number, i: number) => string,
  o: Path & { wide?: number; up?: number } = {},
) {
  const { wide = 1, up = 0.03 } = o
  sweep(
    stage,
    s - r,
    s + r,
    (q) => {
      const u = (q - s) / r
      const w = r * wide * Math.sqrt(Math.max(0, 1 - u * u))
      // Each side has bays and tongues of its own.
      const bay = (k: number) =>
        0.84 +
        0.2 * Math.sin((q * 2.3) / Math.max(0.6, r * 0.5) + seed * k) +
        0.1 * Math.sin((q * 5.1) / Math.max(0.6, r * 0.5) + seed * k * 2.7)
      const [l, m] = [bay(1.7), bay(4.3)]
      return [-l, -l * 0.8, 0.1, m * 0.84, m].map(
        (v) => [lat + v * w, up] as const,
      )
    },
    (q, k) => tone(k === 0 || k === 3 ? 1 : 0, q * 1.7 + k * 5 + seed),
    { step: Math.min(0.5, r / 5), long: r / 2, ...o },
  )
}
