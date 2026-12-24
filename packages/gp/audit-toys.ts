import { CRATE_R } from './crates'
import { looseR } from './loose'
import { BALL_R } from './rides/ball'
import { flightHeight, flightStation } from './rides/cannon'
import { slopeOf } from './rides/trough'
import { at, segmentIndex, type GpAtPose } from './track'
import { GP_ZONE, type GpTrack } from './types'

type Say = (level: 'error' | 'warn', s: number, message: string) => undefined

const here = (track: GpTrack, s: number) =>
  track.samples[segmentIndex(track, s)]

const metres = (v: number) => `${v.toFixed(1)} m`

/** Checks balls, flumes, cannons and all that karts push, smash or shoot at. */
export function checkToys(track: GpTrack, say: Say) {
  checkRides(track, say)
  const edge = (s: number, lat: number, r: number, what: string) => {
    if (!(s >= 0 && s < track.lapLength)) {
      say('error', s, `A ${what} is off the lap.`)
      return
    }
    const p = here(track, s)
    const lo = -(p.leftW + p.leftShoulder)
    const hi = p.rightW + p.rightShoulder
    if (lat - r < lo - 0.2 || lat + r > hi + 0.2)
      say('error', s, `A ${what} stands in the wall.`)
    if (p.zones & GP_ZONE.fall) say('error', s, `A ${what} is on a drop.`)
    const inside = track.blocks.some(
      (b) =>
        s > b.s0 - r && s < b.s1 + r && lat > b.lat0 - r && lat < b.lat1 + r,
    )
    if (inside) say('error', s, `A ${what} is inside something solid.`)
  }
  for (const r of track.small ?? []) {
    const long = r.s1 - r.s0 + (r.s1 < r.s0 ? track.lapLength : 0)
    if (long < 80)
      say('warn', r.s0, `Karts are toys for ${long} m only: too short to see.`)
  }
  for (const c of track.crates ?? [])
    edge(c.s, c.lateral, (c.r ?? CRATE_R) * 0.8, 'crate')
  const goals = track.goals ?? []
  const balls = track.balls ?? []
  for (const d of balls) {
    edge(d.s, d.lateral, looseR(d) * 0.8, 'loose ball')
    const s0 = d.s0 ?? d.s - 40
    const s1 = d.s1 ?? d.s + 40
    if (d.s <= s0 || d.s >= s1)
      say('error', d.s, 'A loose ball lies outside its own pen.')
    if (s0 < 0 || s1 > track.lapLength)
      say('error', d.s, 'The pen of a loose ball crosses the start line.')
    for (let s = s0; s < s1; s += 4)
      if (here(track, s).zones & (GP_ZONE.fall | GP_ZONE.water)) {
        say('error', s, 'The pen of a loose ball holds a drop or water.')
        break
      }
    const mine = goals.filter((g) => !g.balls || g.balls.includes(d.id))
    if (
      goals.length &&
      !mine.some((g) => {
        const ds = (g.s - d.s) * (g.dir ?? 1)
        return ds >= 14 && ds <= 62 && g.s > s0 && g.s < s1
      })
    )
      say(
        'warn',
        d.s,
        'No goal lies 14 to 62 m ahead of this ball and inside its pen.',
      )
  }
  for (const g of goals) {
    const p = here(track, g.s)
    if (
      g.lateral - g.wide / 2 < -(p.leftW + p.leftShoulder) - 0.2 ||
      g.lateral + g.wide / 2 > p.rightW + p.rightShoulder + 0.2
    )
      say('error', g.s, 'A goal stands in the wall.')
    if (g.wide < 5)
      say('warn', g.s, `A goal of ${metres(g.wide)} is hard to hit.`)
  }
}

const spot = {} as GpAtPose

function checkRides(track: GpTrack, say: Say) {
  for (const r of track.rides ?? []) {
    if (r.kind === 'trough' || r.kind === 'ball') {
      for (let s = r.s0 + 1; s < r.s1; s += 2) {
        const p = here(track, s)
        const steep = Math.max(
          Math.abs(slopeOf(p, -p.leftW)),
          Math.abs(slopeOf(p, p.rightW)),
        )
        if (steep > 2.4)
          say(
            'error',
            s,
            `The side of this trough is a cliff (${steep.toFixed(1)}).`,
          )
        if (r.kind === 'trough') continue
        if (Math.min(p.leftW, p.rightW) < BALL_R * 2)
          say('warn', s, 'Two balls cannot pass each other here.')
      }
    }
    if (r.kind === 'ball' && r.s1 - r.s0 > 60) {
      const fall = here(track, r.s0).y - here(track, r.s1).y
      if (fall < (r.s1 - r.s0) * 0.03)
        say('warn', r.s0, 'A marble run ought to go downhill.')
    }
    if (r.kind === 'gravity' && (r.g < 0.15 || r.g > 1))
      say('warn', r.s0, `Gravity of ${r.g}: 0.25 to 0.5 plays best.`)
    if (r.kind !== 'cannon') continue
    const long = r.s1 - r.s0
    const v = long / r.seconds
    if (v < 35)
      say('warn', r.s0, `This cannon flies at only ${v.toFixed(0)} m/s.`)
    if (r.seconds > 7) say('warn', r.s0, 'Nobody should fly for so long.')
    if (here(track, r.s1).zones & GP_ZONE.fall)
      say('error', r.s1, 'This cannon shoots karts into a drop.')
    if (!(here(track, r.s0 + long * 0.5).zones & GP_ZONE.fall))
      say('warn', r.s0, 'Mark the road under this flight with the fall zone.')
    let turn = 0
    for (let ds = 0; ds < 24; ds += 2) {
      const a = here(track, r.s1 + ds)
      const b = here(track, r.s1 + ds + 2)
      turn += Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw))
    }
    if (Math.abs(turn) > 0.5)
      say('warn', r.s1, 'The road bends right behind this landing.')
    for (let u = 0.02; u < 1; u += 0.02) {
      const s = flightStation(r, u)
      const y = flightHeight(track, r, u)
      at(track, s, 0, spot)
      if (y < spot.y - 1)
        say('error', s, 'This flight dips below its own road.')
      // Any other road on the way? Look from here for the nearest one.
      for (const q of track.samples) {
        const gap = Math.abs(q.s - s)
        if (Math.min(gap, track.lapLength - gap) < 40) continue
        if (q.s > r.s0 && q.s < r.s1) continue
        const flat = Math.hypot(q.x - spot.x, q.z - spot.z)
        if (flat > Math.max(q.leftW, q.rightW) + 3) continue
        if (Math.abs(q.y - y) < 5)
          say('error', s, 'This flight goes through another road.')
      }
    }
    for (const [u, lat] of r.rings ?? []) {
      const p = here(track, flightStation(r, u))
      const room = r.spread ?? Math.min(p.leftW, p.rightW) - 1.6
      if (u < 0.15 || u > 0.95)
        say('warn', r.s0, `A ring at ${u} of a flight comes too early or late.`)
      if (Math.abs(lat) > room + 1.5)
        say('error', r.s0, 'A ring of this flight is out of reach.')
    }
    for (const d of r.debris ?? []) {
      const p = here(track, flightStation(r, d.u))
      const room = r.spread ?? Math.min(p.leftW, p.rightW) - 1.6
      // The worst moment is when it hangs nearest to the middle.
      const mid = Math.max(0, Math.abs(d.lat) - (d.sway ?? 0))
      if (room + mid - d.r - 1.2 < 1)
        say('warn', r.s0, `The ${d.look} at ${d.u} leaves no way round it.`)
      if (d.u < 0.2 || d.u > 0.92)
        say('warn', r.s0, `The ${d.look} at ${d.u} comes too early or late.`)
      if (r.rings?.some(([u]) => u > d.u && u - d.u < 0.05))
        say('warn', r.s0, `The ${d.look} at ${d.u} hangs right before a ring.`)
    }
  }
}

/** Is this a stretch that karts roll down in balls? */
export function rollsDown(track: GpTrack, s: number) {
  return !!track.rides?.some((r) => r.kind === 'ball' && s >= r.s0 && s < r.s1)
}
