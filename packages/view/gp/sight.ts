import { ceilingAt } from '../../gp/track'
import type { GpTrack } from '../../gp/types'
import { poolAt, reach } from './land'
import type { Shown } from './shown'

/** Which parts of something can be seen from each stretch of road. */
export type Sight = {
  parts: number
  /** Road samples in one stretch when this was made. */
  step: number
  /** Tells whether the parts are still cut the same way. */
  mark: number
  /**
   * For each part, lengths of hidden and visible runs along the road: first
   * for a lens near the road, then for one above it.
   */
  runs: string
}

/**
 * What can be seen on one course. Made by `node tools/gp-sight.mjs course`
 * whenever its scenery changes. Until then `mark` no longer matches and simpler
 * distant shapes are used.
 */
export type CourseSight = {
  /** Scenery triangles that can be seen from anywhere on the course. */
  shown: Shown
  land: Sight
  water: Sight
}

/** Road samples in one stretch: 10 m. */
export const SIGHT_STEP = 5

const FIRST = 40
const BACKSLASH = 92
/** Longest run that one character can hold. */
const MOST = 85
const END = '!'

const char = (n: number) =>
  String.fromCharCode(FIRST + n + (FIRST + n >= BACKSLASH ? 1 : 0))

/** Something that is drawn whole or not at all. */
export type SightPart = {
  /** End of its stretch of index. */
  end: number
  ball: { center: { x: number; y: number; z: number } }
}

function markOf(parts: readonly SightPart[]) {
  let h = 7
  const add = (n: number) => (h = (Math.imul(h, 31) + n) >>> 0)
  for (const { end, ball } of parts) {
    add(end)
    // The shift keeps round numbers away from where rounding turns.
    for (const v of [ball.center.x, ball.center.y, ball.center.z])
      add(Math.round(v * 4 + 0.137))
  }
  return h
}

export function writeSight(
  seen: readonly boolean[][],
  parts: readonly SightPart[],
): Sight {
  let runs = ''
  for (const row of seen) {
    let on = false
    let n = 0
    const put = () => {
      for (; n > MOST; n -= MOST) runs += char(MOST) + char(0)
      runs += char(n)
      n = 0
    }
    for (let b = 0; b < row.length; b++) {
      if (row[b] !== on) {
        put()
        on = !on
      }
      n++
    }
    if (on) put()
    runs += END
  }
  return { parts: seen.length, step: SIGHT_STEP, mark: markOf(parts), runs }
}

/** For each stretch of road, the parts that can be seen from it. */
export function readSight(sight: Sight, parts: readonly SightPart[]) {
  if (sight.step !== SIGHT_STEP || sight.parts !== parts.length) return null
  if (sight.mark !== markOf(parts)) return null
  const lists: number[][] = []
  let part = 0
  let bin = 0
  let on = false
  for (let i = 0; i < sight.runs.length; i++) {
    const code = sight.runs.charCodeAt(i)
    if (code < FIRST) {
      part++
      bin = 0
      on = false
      continue
    }
    const n = code - FIRST - (code > BACKSLASH ? 1 : 0)
    for (let k = 0; k < n; k++, bin++) {
      const list = (lists[bin] ??= [])
      if (on) list.push(part)
    }
    on = !on
  }
  return lists.map((l) => Uint16Array.from(l))
}

/**
 * Heights of the lens above sample `i`: the lowest, the one that divides the
 * two layers of the list, and the highest. A lens near the road sees much less
 * than one that flies.
 */
export function sightSpan(track: GpTrack, i: number, lateral: number) {
  const p = track.samples[i]
  const road = p.y - lateral * p.ny
  const roof = ceilingAt(track, p.s)
  const river = !!poolAt(track, p.s)
  return [
    road + 0.2,
    river ? 0 : road + 4.5,
    Number.isFinite(roof) ? roof + 3.5 : road + 10,
  ]
}

export const sightBins = (track: GpTrack) =>
  2 * Math.ceil(track.samples.length / SIGHT_STEP)

/**
 * The road sample nearest to a lens. `s` is where its kart is: where a course
 * crosses itself, only the road within 60 m of there counts.
 */
export function nearestSample(
  track: GpTrack,
  x: number,
  y: number,
  z: number,
  s?: number,
) {
  const { samples } = track
  const n = samples.length
  let best = Infinity
  let hit = 0
  const look = (i: number) => {
    const p = samples[i]
    // A lens may fly high above its own road, so height counts for less.
    const d = (p.x - x) ** 2 + (p.z - z) ** 2 + ((p.y - y) * 0.6) ** 2
    if (d < best) {
      best = d
      hit = i
    }
  }
  if (s === undefined) for (let i = 0; i < n; i += 3) look(i)
  else for (let k = -30; k <= 30; k++) look((Math.round(s / 2) + k + n) % n)
  return hit
}

/** Where a lens stands in the list, or -1 when it is off the course. */
export function sightBin(
  track: GpTrack,
  /** Nearest road sample. */
  i: number,
  x: number,
  y: number,
  z: number,
) {
  const p = track.samples[i]
  // In a loop the lens may look anywhere.
  if (p.mag) return -1
  const lateral = -((x - p.x) * p.nx + (z - p.z) * p.nz)
  if (lateral < -reach(p, -1) || lateral > reach(p, 1)) return -1
  const [low, middle, high] = sightSpan(track, i, lateral)
  if (y < low || y > high) return -1
  const along = Math.floor(i / SIGHT_STEP)
  return y < middle ? along : along + sightBins(track) / 2
}
