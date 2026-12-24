import { kartRadius, pushEvent, speedXZ } from './physics'
import { chartOf } from './rides/mag'
import { at, onLap, type GpAtPose } from './track'
import type { GpCrate, GpState, GpTrack } from './types'

/**
 * Light boxes that burst when a kart runs into them. They cost a little speed,
 * some hold a coin, and new ones stand there when the karts come round again.
 */

const BACK = 9 * 60
export const CRATE_R = 0.85
const TALL = 1.7

/** Numbers crates as a course writes them. */
export function crates(list: readonly Omit<GpCrate, 'id'>[]): GpCrate[] {
  return list.map((c, id) => ({ id, ...c }))
}

/** A row `n` wide and centred on `lateral`. Every third one holds a coin. */
export function crateRow(
  s: number,
  lateral: number,
  n: number,
  more: Partial<GpCrate> = {},
): Omit<GpCrate, 'id'>[] {
  const r = more.r ?? CRATE_R
  return Array.from({ length: n }, (_, i) => ({
    s,
    lateral: lateral + (i - (n - 1) / 2) * r * 2.08,
    ...more,
    coin: more.coin ?? i % 3 === 1,
  }))
}

const spots = new WeakMap<GpTrack, Float64Array>()
/** World places of every crate: x, y, z. */
export function crateSpots(track: GpTrack) {
  let list = spots.get(track)
  if (list) return list
  const pose = {} as GpAtPose
  list = Float64Array.from(
    (track.crates ?? []).flatMap((c) => {
      const p = at(track, c.s, c.lateral, pose)
      return [p.x, p.y, p.z]
    }),
  )
  spots.set(track, list)
  return list
}

export function initCrates(track: GpTrack) {
  if (!track.crates?.length) return {}
  return { crates: track.crates.map(({ id }) => ({ id, cool: 0 })) }
}

export function stepCrates(
  track: GpTrack,
  gp: GpState,
  tick: number,
  parked: readonly boolean[],
) {
  const defs = track.crates
  if (!defs || !gp.crates) return
  for (const c of gp.crates) if (c.cool > 0) c.cool--
  for (const k of gp.karts) {
    if (k.mode === 'rescue' || parked[k.seat]) continue
    const own = kartRadius(k, gp.tune)
    const at3 = crateSpots(chartOf(track, k))
    for (let i = 0; i < defs.length; i++) {
      const d = defs[i]
      const reach = own + (d.r ?? CRATE_R)
      const dx = k.x - at3[i * 3]
      if (dx > reach || dx < -reach || gp.crates[i].cool > 0) continue
      const dz = k.z - at3[i * 3 + 2]
      if (dx * dx + dz * dz > reach * reach) continue
      const up = k.y - at3[i * 3 + 1]
      if (up > (d.tall ?? TALL) || up < -2.5) continue
      if (!onLap(d, gp.leaderLap)) continue
      gp.crates[i].cool = d.back ?? BACK
      pushEvent(gp, tick, 'smash', k.seat, speedXZ(k), i)
      if (k.starTicks <= 0) {
        const keep = k.ride === undefined ? 0.94 : 0.985
        k.vx *= keep
        k.vz *= keep
      }
      if (d.coin && k.coins < 10) {
        k.coins++
        pushEvent(gp, tick, 'coin', k.seat, k.coins)
      }
    }
  }
}
