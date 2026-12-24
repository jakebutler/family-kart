import type { GpSample } from '../types'

/** One number for the whole stretch, or [station, value] keys. */
export type GpKeys = number | readonly (readonly [s: number, value: number])[]

/**
 * A road that curves up at its sides: a flume, a gutter or a half-pipe, with
 * or without a ball. It may overlap any ride.
 */
export type GpTrough = {
  kind: 'trough'
  s0: number
  s1: number
  /** Metres that the left and the right edge stand above the road's plane. */
  left: GpKeys
  right: GpKeys
  /** Metres of flat floor on each side of the middle. */
  flat?: GpKeys
  /** Metres over which it rises out of the flat road at either end. */
  ease?: number
}

function valueAt(v: GpKeys | undefined, s: number, usual: number) {
  if (v === undefined) return usual
  if (typeof v === 'number') return v
  if (s <= v[0][0]) return v[0][1]
  for (let i = 1; i < v.length; i++) {
    const [s1, b] = v[i]
    if (s > s1) continue
    const [s0, a] = v[i - 1]
    const u = (s - s0) / (s1 - s0 || 1)
    return a + (b - a) * u * u * (3 - 2 * u)
  }
  return v[v.length - 1][1]
}

const EASE = 16
const FLAT = 0.6

/**
 * Writes a course's troughs into the samples of its road. The surface between
 * the edges is a parabola, and it runs on straight past them.
 */
export function cutTroughs(
  samples: GpSample[],
  rides: readonly { kind: string }[] | undefined,
) {
  for (const ride of rides ?? []) {
    if (ride.kind !== 'trough') continue
    const t = ride as GpTrough
    const ease = Math.max(1, Math.min(t.ease ?? EASE, (t.s1 - t.s0) / 2))
    for (const sm of samples) {
      if (sm.s <= t.s0 || sm.s >= t.s1) continue
      const u = Math.min(1, (sm.s - t.s0) / ease, (t.s1 - sm.s) / ease)
      const grown = u * u * (3 - 2 * u)
      sm.lipL = valueAt(t.left, sm.s, 0) * grown
      sm.lipR = valueAt(t.right, sm.s, 0) * grown
      sm.flat = Math.max(0, valueAt(t.flat, sm.s, FLAT))
    }
  }
}

type Cut = Pick<GpSample, 'lipL' | 'lipR' | 'flat' | 'leftW' | 'rightW'>

/** Does the road curve up here? */
export function isTrough(sm: Cut) {
  return !!(sm.lipL || sm.lipR)
}

/** Metres above the plane of the road at a lateral. */
export function riseOf(sm: Cut, lateral: number) {
  const lip = (lateral < 0 ? sm.lipL : sm.lipR) ?? 0
  if (!lip) return 0
  const flat = sm.flat ?? 0
  const out = Math.abs(lateral) - flat
  if (out <= 0) return 0
  const u = out / Math.max(1, (lateral < 0 ? sm.leftW : sm.rightW) - flat)
  return u <= 1 ? lip * u * u : lip * (2 * u - 1)
}

/** Rise over run to the right: below 0 on the left wall, above on the right. */
export function slopeOf(sm: Cut, lateral: number) {
  const left = lateral < 0
  const lip = (left ? sm.lipL : sm.lipR) ?? 0
  if (!lip) return 0
  const flat = sm.flat ?? 0
  const out = Math.abs(lateral) - flat
  if (out <= 0) return 0
  const span = Math.max(1, (left ? sm.leftW : sm.rightW) - flat)
  return ((left ? -2 : 2) * lip * Math.min(1, out / span)) / span
}
