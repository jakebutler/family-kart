import { paceOf } from '../../gp/rides/mag'
import type { GpKart } from '../../gp/types'

/** As far as a neck goes, in radians. */
const NECK = 1.9
/** Ticks that a driver spares for a rival, and rests from it afterwards. */
const LONG = 75
const REST = 200

type Mind = { rival: number; until: number; rest: number }

/**
 * Drivers glance back at whoever comes up behind them, and watch them go by.
 * This is for show: the race never asks where anybody looks.
 */
export class Attention {
  private minds = new Map<number, Mind>()
  /** For each pair, how far the second was ahead of the first. */
  private gaps = new Map<number, number>()
  private looks = new Map<number, number>()
  private tick = -1

  /** Where this driver looks: 0 is ahead, right is more, left is less. */
  of(seat: number) {
    return this.looks.get(seat) ?? 0
  }

  update(karts: readonly GpKart[], tick: number) {
    if (tick === this.tick) return
    if (tick < this.tick || tick > this.tick + 60) {
      this.minds.clear()
      this.gaps.clear()
    }
    this.tick = tick
    for (const k of karts) this.looks.set(k.seat, this.think(k, karts, tick))
  }

  private think(k: GpKart, karts: readonly GpKart[], tick: number) {
    let mind = this.minds.get(k.seat)
    if (!mind) this.minds.set(k.seat, (mind = { rival: -1, until: 0, rest: 0 }))
    const fx = Math.sin(k.yaw)
    const fz = -Math.cos(k.yaw)
    const slow = paceOf(k) < 5
    const busy = slow || (k.mode !== 'ground' && k.mode !== 'swim')
    let look = 0
    for (const o of karts) {
      if (o === k) continue
      const [dx, dz] = [o.x - k.x, o.z - k.z]
      const ahead = dx * fx + dz * fz
      const side = dz * fx - dx * fz
      const pair = k.seat * 100 + o.seat
      const before = this.gaps.get(pair)
      this.gaps.set(pair, ahead)
      const near = Math.hypot(dx, dz) < 8 && Math.abs(o.y - k.y) < 2.5
      if (busy || !near || before === undefined) continue
      const gains = ahead - before > 0.004
      const passes = before < 0 && ahead >= 0
      if (passes || (gains && ahead < -1 && tick > mind.rest)) {
        if (mind.rival !== o.seat || tick > mind.until || passes) {
          mind.rival = o.seat
          mind.until = tick + (passes ? LONG / 2 : LONG)
          mind.rest = mind.until + REST
        }
      }
      if (mind.rival === o.seat && tick <= mind.until)
        look = Math.max(-NECK, Math.min(NECK, Math.atan2(side, ahead)))
    }
    return look
  }
}
