// Looks over the new ways to move: loops, pipes and cables. What a level road
// may not do they may, and they have rules of their own.
import { blankFrame, frameOf, onLap, stationGap, type GpFrame } from '../track'
import {
  GP_ZONE,
  type GpHazardPose,
  type GpSample,
  type GpTrack,
} from '../types'
import { chartsOf } from './mag'
import { lineAt, nextLine } from './rail'
import type { GpMag, GpRail } from './types'

type Report = (level: 'error' | 'warn', s: number, message: string) => void

const metres = (v: number) => v.toFixed(1) + ' m'

/** Metres that a kart on its road needs above it. */
const HEAD = 4.2
/** Metres that spots are apart in the search for that room. */
const GRAIN = 2

/** Cables that catch whoever comes along: nobody drives on the road there. */
export const onCables = (track: GpTrack, s: number) =>
  !!track.rides?.some(
    (r) => r.kind === 'rail' && r.board !== 'air' && s >= r.s0 && s < r.s1,
  )

/** The copy of the road on which something at a station belongs. */
export function roadFor(track: GpTrack, s: number): GpTrack {
  const charts = chartsOf(track)
  if (!charts) return track
  const c = charts.rides.findIndex((r) => s >= r.s0 && s < r.s1)
  return charts.list[c + 1]
}

/** Hazards where the engine meets them: on the flat copy of a mag road. */
export function posesFor(
  track: GpTrack,
  look: (road: GpTrack) => GpHazardPose[],
) {
  const poses = look(track)
  if (!chartsOf(track)) return poses
  return poses.map((p, i) => {
    const road = roadFor(track, track.hazards[i].s)
    return road === track ? p : look(road)[i]
  })
}

export function checkRides(track: GpTrack, say: Report) {
  if (!track.rides?.length) return
  const mags = track.rides.filter((r): r is GpMag => r.kind === 'mag')
  mags.sort((a, b) => a.s0 - b.s0)
  mags.forEach((r, i) => {
    const next = mags[i + 1]
    if (next && next.s0 - r.s1 < 20)
      say(
        'error',
        r.s1,
        `Only ${metres(next.s0 - r.s1)} of ordinary road between two mag roads: 20 m at least.`,
      )
    checkMag(track, r, say)
  })
  for (const r of track.rides) if (r.kind === 'rail') checkRail(track, r, say)
  checkRoom(track, say)
}

/** The worst place of a stretch for something. */
class Worst {
  s = 0
  v = 0
  add(s: number, v: number) {
    if (v <= this.v) return
    this.s = s
    this.v = v
  }
}

function checkMag(track: GpTrack, r: GpMag, say: Report) {
  const { samples, lapLength: lap } = track
  const charts = chartsOf(track)!
  const [a, b] = [Math.round(r.s0 / 2), Math.round(r.s1 / 2)]
  const what = r.look ?? (r.pipe ? 'pipe' : 'mag road')
  if (r.s0 < 20 || r.s1 > lap - 20) {
    say('error', r.s0, `The ${what} must stay 20 m away from the start line.`)
    return
  }
  for (const [s, i] of [
    [r.s0, a - 3],
    [r.s1, b + 3],
  ]) {
    const p = samples[i]
    const grade = Math.abs(p.ty) / Math.hypot(p.tx, p.tz)
    if (grade > 0.25 || Math.abs(p.bank) > 0.35)
      say('warn', s, `The ${what} should meet a level road here.`)
  }
  const roll = new Worst()
  const fold = new Worst()
  const curl = new Worst()
  for (let i = a; i < b; i++) {
    const p = samples[i]
    // How fast the road rolls about itself, in degrees a metre.
    const f = frameOf({ ...p, pipe: undefined }, 0, 0, blankFrame())
    const q = { ...samples[i + 1], pipe: undefined }
    const g = frameOf(q, 0, 0, blankFrame())
    const side = g.ux * f.rx + g.uy * f.ry + g.uz * f.rz
    const spin = (Math.asin(Math.max(-1, Math.min(1, side))) * 180) / Math.PI
    roll.add(p.s, Math.abs(spin) / 2)
    // Round a bend its inner edge must not fold over.
    const right = charts.right[i]
    const wide = r.pipe ? r.pipe + 6 : (right > 0 ? p.rightW : p.leftW) + 3
    fold.add(p.s, Math.abs(right) * wide)
    curl.add(p.s, Math.abs(charts.up[i]))
    if (p.zones & (GP_ZONE.glide | GP_ZONE.water | GP_ZONE.fall))
      say('error', p.s, `No water, drops or gliding on a ${what}.`)
  }
  if (roll.v > 6.8)
    say(
      roll.v > 8.5 ? 'error' : 'warn',
      roll.s,
      `The ${what} rolls ${roll.v.toFixed(1)} degrees a metre: 6 is a lot. Make it longer.`,
    )
  if (fold.v > 1)
    say('error', fold.s, `The ${what} bends too tightly for its width here.`)
  if (curl.v > 1 / 6)
    say(
      'error',
      curl.s,
      `The ${what} curves up or down in ${metres(1 / curl.v)}: 7 m at least.`,
    )
  if (r.pipe) {
    if (r.pipe < 5.5 || r.pipe > 11)
      say('warn', r.s0, `A pipe of radius ${r.pipe} m: 6.5 to 9 is good.`)
    if (r.s1 - r.s0 < 2 * (r.ease ?? 24) + 30)
      say('warn', r.s0, 'The pipe is over before it has closed.')
  }
  const lies = (name: string, list: readonly { s0: number; s1: number }[]) => {
    for (const o of list)
      if (o.s0 < r.s1 && o.s1 > r.s0)
        say('error', o.s0, `No ${name} on a mag road.`)
  }
  lies('raised lanes', track.decks)
  lies('splitters', track.blocks)
  lies('water', track.water)
  lies('airspace', track.air)
  lies('currents', track.currents)
  for (const h of track.hazards)
    if (h.s >= r.s0 && h.s < r.s1 && (h.s < r.s0 + 16 || h.s > r.s1 - 16))
      say('warn', h.s, 'A hazard right where a mag road begins or ends.')
}

function checkRail(track: GpTrack, r: GpRail, all: Report) {
  const { samples } = track
  const n = r.lines.length
  const told = new Set<string>()
  // The first place is enough: the rest is the same mistake.
  const say: Report = (level, s, message) => {
    if (told.has(message)) return
    told.add(message)
    all(level, s, message)
  }
  for (let i = 0; i < n; i++) {
    const { at, gaps } = r.lines[i]
    if (at.length < 2) {
      say('error', r.s0, `Cable ${i} needs two points at least.`)
      return
    }
    for (let j = 1; j < at.length; j++)
      if (at[j][0] <= at[j - 1][0])
        say('error', at[j][0], `List cable ${i} by rising station.`)
    if (at[0][0] < r.s0 || at[at.length - 1][0] > r.s1)
      say('error', at[0][0], `Cable ${i} is longer than its ride.`)
    for (const g of gaps ?? [])
      if (g[1] - g[0] > 16 || g[1] - g[0] < 4)
        say('warn', g[0], `A gap of ${metres(g[1] - g[0])}: 6 to 14 m is good.`)
  }
  if (r.s1 - r.s0 > 330)
    say('warn', r.s0, `Cables for ${r.s1 - r.s0} m are a long way.`)
  const start = r.s0 + (r.fly ?? 0)
  for (let lap = 1; lap <= track.laps; lap++) {
    const open = r.lines.map((l) => onLap(l, lap))
    // Beside a road, cables may keep a whole lap to themselves.
    if (r.board === 'air' && !open.includes(true)) continue
    for (let s = start + 1; s < r.s1 - 1; s += 2) {
      const out = r.lines.map((l) => lineAt(l, s))
      const on = out.map((l, i) => open[i] && l.on)
      if (!on.includes(true)) {
        const gap = r.lines.some(
          (l, i) => open[i] && l.gaps?.some((g) => s > g[0] && s < g[1]),
        )
        if (gap) say('warn', s, 'Every cable has a gap here.')
        else say('error', s, 'There is no cable here.')
      }
      for (let i = 0; i < n; i++) {
        if (!on[i]) continue
        const l = out[i]
        if (Math.abs(l.dup) > 0.7)
          say('warn', s, `Cable ${i} is very steep here.`)
        if (Math.abs(l.dlat) > 0.45)
          say('warn', s, `Cable ${i} swings sideways too quickly here.`)
        let near = Infinity
        for (let j = 0; j < n; j++) {
          if (j === i || !on[j]) continue
          const side = Math.abs(out[j].lat - l.lat)
          near = Math.min(near, side)
          if (j > i && side < 2.6 && Math.abs(out[j].up - l.up) < 1.6)
            say('warn', s, `Karts on cables ${i} and ${j} overlap here.`)
        }
        if (near > 6.5 && near < Infinity && r.board !== 'air')
          say('warn', s, `Cable ${i} is far from any other here.`)
      }
    }
    // Whatever is in the way needs a way round it.
    const free = (i: number, s0: number, s1: number) =>
      [-1, 1].some((side) => {
        const j = nextLine(r, i, side, s0, lap)
        if (j < 0) return false
        for (let s = s0 - 8; s <= s1 + 6; s += 2)
          if (!lineAt(r.lines[j], s).on) return false
        return !r.snags?.some(
          (g) => g.line === j && onLap(g, lap) && g.s > s0 - 9 && g.s < s1 + 7,
        )
      })
    for (const g of r.snags ?? []) {
      if (!onLap(g, lap)) continue
      if (!r.lines[g.line]) say('error', g.s, `There is no cable ${g.line}.`)
      else if (!lineAt(r.lines[g.line], g.s).on)
        say('error', g.s, `Something stands in a gap of cable ${g.line}.`)
      else if (r.board !== 'air' && open[g.line] && !free(g.line, g.s, g.s))
        say('warn', g.s, `No free cable beside the thing at ${g.s} m.`)
    }
    if (r.board !== 'air')
      r.lines.forEach((l, i) => {
        for (const g of (open[i] && l.gaps) || [])
          if (!free(i, g[0], g[1]))
            say('warn', g[0], `No free cable beside the gap at ${g[0]} m.`)
      })
    const ends = r.lines.some(
      (l, i) => open[i] && l.at[l.at.length - 1][0] >= r.s1 - 2,
    )
    if (!ends) say('error', r.s1, 'No cable reaches the end.')
  }
  const after = samples[Math.round((r.s1 + 14) / 2) % samples.length]
  for (const { at } of r.lines) {
    const [s, lat, up] = at[at.length - 1]
    if (s < r.s1 - 2) continue
    if (lat < -after.leftW + 0.8 || lat > after.rightW - 0.8)
      say('error', r.s1, 'A cable ends beside the road.')
    if (up > 14) say('warn', r.s1, `A cable ends ${metres(up)} up.`)
  }
}

/** Nothing may stand in the room that karts need, whatever way is up. */
function checkRoom(track: GpTrack, say: Report) {
  type Spot = { s: number; f: GpFrame; own: boolean }
  const cells = new Map<string, Spot[]>()
  const cellOf = (x: number, y: number, z: number) =>
    `${Math.floor(x / 5)},${Math.floor(y / 5)},${Math.floor(z / 5)}`
  const spots: Spot[] = []
  const add = (s: number, f: GpFrame, own: boolean) => {
    const spot = { s, f, own }
    spots.push(spot)
    const at = cellOf(f.x, f.y, f.z)
    const cell = cells.get(at)
    if (cell) cell.push(spot)
    else cells.set(at, [spot])
  }
  const put = (p: GpSample, own: boolean) => {
    const lo = -(p.leftW + p.leftShoulder)
    const hi = p.rightW + p.rightShoulder
    const n = Math.ceil((hi - lo) / GRAIN)
    for (let i = 0; i <= n; i++)
      add(p.s, frameOf(p, lo + ((hi - lo) * i) / n, 0, blankFrame()), own)
  }
  for (const p of track.samples) if (!onCables(track, p.s)) put(p, !!p.mag)
  for (const r of track.rides ?? [])
    if (r.kind === 'rail')
      for (const l of r.lines)
        for (let s = r.s0; s < r.s1; s += GRAIN) {
          const o = lineAt(l, s)
          const p = track.samples[Math.round(s / 2) % track.samples.length]
          if (o.on) add(s, frameOf(p, o.lat, o.up, blankFrame()), true)
        }
  const bad = new Map<string, { s: number; other: number; high: number }>()
  const near = [-5, 0, 5]
  for (const { s, f, own } of spots) {
    const look = (q: Spot) => {
      if (!own && !q.own) return
      const x = q.f.x - f.x
      const y = q.f.y - f.y
      const z = q.f.z - f.z
      const high = x * f.ux + y * f.uy + z * f.uz
      if (high < 0.25 || high > HEAD) return
      if (Math.abs(x * f.fx + y * f.fy + z * f.fz) > 1.1) return
      if (Math.abs(x * f.rx + y * f.ry + z * f.rz) > 1.1) return
      if (stationGap(track, s, q.s) < 24) return
      const at = `${Math.floor(s / 40)},${Math.floor(q.s / 40)}`
      const was = bad.get(at)
      if (!was || high < was.high) bad.set(at, { s, other: q.s, high })
    }
    for (const dx of near)
      for (const dy of near)
        for (const dz of near)
          cells.get(cellOf(f.x + dx, f.y + dy, f.z + dz))?.forEach(look)
  }
  for (const { s, other, high } of bad.values())
    say(
      'error',
      s,
      `The road of ${Math.round(other)} m runs ${metres(high)} over this one.`,
    )
}
