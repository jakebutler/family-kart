import { pushEvent, wrapPi } from '../gp/physics'
import type { GpItemId, GpKart } from '../gp/types'
import type { Race } from '../sim'
import { sight, type Space } from './space'

/** Metres within which somebody can be aimed at. */
export const SIGHTS = 48
/** Half the cone in front of a kart, and what is left of it for a new target. */
const CONE = 0.62
const HOLDS = 0.95
/** Close by, the cone is wider: whoever is right there is meant. */
const NEAR = 11

/** What is thrown at somebody. */
export const throws = (item: GpItemId | null) =>
  item === 'bouncer' || item === 'seeker'

const standing = (race: Race, seat: number) => {
  const d = race.battle!.drivers[seat]
  return !d.gone && d.balloons > 0
}

/** Whom a kart has in front of it, or -1. Rather keeps whom it had. */
export function inSights(s: Space, race: Race, k: GpKart, had: number) {
  const st = race.battle!
  const { room } = st.drivers[k.seat]
  let best = -1
  let least = Infinity
  for (const o of race.gp!.karts) {
    if (o === k || !standing(race, o.seat)) continue
    if (st.drivers[o.seat].room !== room) continue
    const dx = o.x - k.x
    const dz = o.z - k.z
    const far = Math.hypot(dx, dz)
    if (far > SIGHTS || far < 0.5 || Math.abs(o.y - k.y) > 4.5) continue
    const off = Math.abs(wrapPi(Math.atan2(dx, -dz) - k.yaw))
    const cone =
      (o.seat === had ? HOLDS : CONE) * (1 + 0.7 * Math.max(0, 1 - far / NEAR))
    if (off > cone) continue
    // A star cannot be hit, and whoever was just hit is safe for a while.
    const waste = o.starTicks > 30 || o.invulnTicks > 60 ? 16 : 0
    const score = off * 26 + far * 0.45 + waste - (o.seat === had ? 7 : 0)
    if (score >= least) continue
    const y = 0.9
    if (
      sight(s, room, k.x, k.y + y, k.z, o.x, o.y + y, o.z, 0.15, true) < 1 &&
      sight(s, room, k.x, k.y + 1.5, k.z, o.x, o.y + 1.5, o.z, 0, true) < 1
    )
      continue
    least = score
    best = o.seat
  }
  return best
}

/** Every driver's sights, once a tick. */
export function stepAim(s: Space, race: Race) {
  const st = race.battle!
  const gp = race.gp!
  for (const k of gp.karts) {
    const d = st.drivers[k.seat]
    const on =
      gp.flow === 'race' && standing(race, k.seat) && k.mode !== 'spin'
        ? inSights(s, race, k, d.aim)
        : -1
    const armed = throws(k.item) && k.rouletteTicks <= 0
    if (on !== d.aim) d.aimT = 0
    else if (on >= 0) d.aimT++
    d.aim = on
    // Said once, when there is something to throw at somebody.
    const ready = on >= 0 && armed
    if (ready && !d.locked) pushEvent(gp, race.tick, 'lock', k.seat, on)
    d.locked = ready
  }
}

/** Yaw at which something this fast, thrown now, meets a kart that goes on. */
export function lead(k: GpKart, o: GpKart, speed: number) {
  let t = Math.hypot(o.x - k.x, o.z - k.z) / speed
  for (let i = 0; i < 3; i++)
    t = Math.hypot(o.x + o.vx * t - k.x, o.z + o.vz * t - k.z) / speed
  t = Math.min(t, 1.6)
  return Math.atan2(o.x + o.vx * t - k.x, -(o.z + o.vz * t - k.z))
}
