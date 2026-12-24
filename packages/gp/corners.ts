import {
  applyBoost,
  BOOST_CORNER,
  driveBrake,
  hitOf,
  HZ,
  pushEvent,
  speedXZ,
  wrapPi,
} from './physics'
import { bearingsOf, chartsOf } from './rides/mag'
import type { GpKart, GpState, GpTrack, GpTune } from './types'

/** How much cornering asks of a driver: Family, Standard, Expert. */
export type GpCornering = 0 | 1 | 2

export type GpCorner = {
  id: number
  s0: number
  s1: number
  /** Smallest centre-line radius in metres. */
  radius: number
  /** Positive is right. */
  dir: -1 | 1
}

/** Bends of a smaller radius than this need the brakes, by level. */
const TIGHT = [0, 27, 30.6] as const
/** A driver uses the width of the road, so the line is wider than its centre. */
const LINE = 1.3
/** Brake from here on to earn the exit boost. */
const APPROACH = 34

const cache = new WeakMap<GpTrack, GpCorner[]>()

/** Every bend sharp enough for the strictest level. */
export function cornersOf(track: GpTrack): GpCorner[] {
  const known = cache.get(track)
  if (known) return known
  // A loop is no bend: what counts is how far a driver has to steer.
  const base = chartsOf(track)?.base ?? track
  if (base !== track) {
    const all = cornersOf(base)
    cache.set(track, all)
    return all
  }
  const bearing = bearingsOf(track)
  const out: GpCorner[] = []
  const n = track.samples.length
  const step = track.lapLength / n
  const reach = Math.max(1, Math.round(5 / step))
  let open: GpCorner | null = null
  for (let i = reach; i < n - reach; i++) {
    const a = track.samples[i - reach]
    const b = track.samples[i + reach]
    const turn = bearing
      ? bearing[i + reach] - bearing[i - reach]
      : wrapPi(b.yaw - a.yaw)
    const curve = turn / (2 * reach * step)
    const dir = curve < 0 ? -1 : 1
    const bends = Math.abs(curve) > 0.02
    if (open && (!bends || open.dir !== dir)) {
      if (open.radius < TIGHT[2]) out.push({ ...open, id: out.length })
      open = null
    }
    if (!bends) continue
    open ??= { id: 0, s0: i * step, s1: 0, radius: Infinity, dir }
    open.s1 = i * step
    open.radius = Math.min(open.radius, 1 / Math.abs(curve))
  }
  cache.set(track, out)
  return out
}

/** Sideways grip in m/s² on the road, or Infinity where there is no limit. */
export function cornerGrip(level: number, tune: GpTune) {
  if (level <= 0) return Infinity
  return level === 1 ? tune.cornerGripStandard : tune.cornerGripExpert
}

/** The bend that a kart is in or nearing, if its level demands brakes there. */
export function nextCorner(track: GpTrack, level: number, s: number) {
  if (level <= 0) return null
  for (const c of cornersOf(track))
    if (c.radius < TIGHT[level >= 2 ? 2 : 1] && s < c.s1 && s > c.s0 - 60)
      return c
  return null
}

export function cornerSpeed(c: GpCorner, level: number, tune: GpTune) {
  return Math.sqrt(cornerGrip(level, tune) * c.radius * LINE)
}

/** Is this kart too fast for the bend ahead, given room to brake? */
export function mustBrake(track: GpTrack, gp: GpState, k: GpKart, margin = 1) {
  const level = gp.cornering ?? 0
  if (k.mode !== 'ground' || k.starTicks > 0) return false
  const c = nextCorner(track, level, k.wrapS)
  // The last stretch already points at the exit: get back on the gas.
  if (!c || k.wrapS > c.s1 - (c.s1 - c.s0) * 0.35) return false
  const goal = cornerSpeed(c, level, gp.tune) * margin
  const room = Math.max(0, c.s0 - k.wrapS)
  return speedXZ(k) > Math.sqrt(goal * goal + 2 * 20 * room)
}

function payOut(track: GpTrack, gp: GpState, k: GpKart, tick: number) {
  const done = k.corner ?? -1
  if (done < 0 || k.cornerRun !== 1 || k.mode !== 'ground') return
  const last = cornersOf(track)[done]
  const out = k.wrapS - last.s1
  if (out < 0 || out > 6) return
  applyBoost(
    k,
    Math.round((gp.tune.cornerBoostSec / k.stats.exit) * HZ),
    gp.tune.cornerBoostMul,
    BOOST_CORNER,
  )
  pushEvent(gp, tick, 'corner', k.seat, last.dir)
}

/**
 * Brake on the way in, stay on the road and off the walls, and the exit pays a
 * short boost. `own` is false when steering help did the braking.
 */
export function stepCorner(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  own: boolean,
  tick: number,
) {
  const level = gp.cornering ?? 0
  const c = nextCorner(track, level, k.wrapS)
  if (!c || c.s0 - k.wrapS > APPROACH) {
    payOut(track, gp, k, tick)
    k.corner = -1
    return
  }
  if (k.corner !== c.id) {
    // One bend can lead straight into the next: settle the last one first.
    payOut(track, gp, k, tick)
    k.corner = c.id
    k.cornerRun = 0
  }
  const into = k.wrapS - c.s0
  const fast = speedXZ(k) > cornerSpeed(c, level, gp.tune) * 1.1
  if (into > 3 && into < 9 && fast && k.mode === 'ground') {
    if (k.starTicks <= 0 && (k.wideTicks ?? 0) <= 0) {
      // In too hot: the kart washes out and has to gather itself.
      k.wideTicks = gp.tune.wideTicks
      pushEvent(gp, tick, 'wide', k.seat, c.dir)
    }
    k.cornerRun = 2
  }
  if (k.cornerRun === 2) return
  // Late, scrappy or off the road: no boost from this one.
  const sm = hitOf(k.seat).sample
  const lat = hitOf(k.seat).lateral
  const off = lat < -sm.leftW || lat > sm.rightW
  let spoiled = off || k.mode === 'spin' || k.mode === 'rescue'
  for (let i = 0; i < gp.events.length && !spoiled; i++) {
    const e = gp.events[i]
    if (e.seat === k.seat && (e.kind === 'wall' || e.kind === 'crash'))
      spoiled = true
  }
  if (spoiled) k.cornerRun = 2
  else if (own && driveBrake[k.seat] && k.wrapS < c.s0 + (c.s1 - c.s0) * 0.5)
    k.cornerRun = 1
}
