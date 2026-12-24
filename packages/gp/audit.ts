import { createRace } from '../sim'
import type { Input } from '../contracts'
import { gpBot, type GpSkill } from './ai'
import { checkToys, rollsDown } from './audit-toys'
import { cornersOf } from './corners'
import { hazardCueTicks, hazardPoseLap } from './hazards'
import { boxHeight, coinHeight } from './items'
import { isMob } from './mobs'
import { turnRateAt } from './physics'
import { initGp, stepGp } from './race'
import { gravityAt } from './rides/gravity'
import { checkRides, onCables, posesFor, roadFor } from './rides/audit'
import { chartsOf, paceOf } from './rides/mag'
import { cableAt } from './rides/rail'
import { gpTrack, setGpTrack } from './session'
import { statsFor } from './stats'
import {
  ceilingAt,
  compileTrack,
  deckRise,
  segmentIndex,
  stationGap,
} from './track'
import { DEFAULT_TUNE, defaultTune } from './tune'
import {
  GP_ZONE,
  type GpCourse,
  type GpEventKind,
  type GpKart,
  type GpTrack,
} from './types'

export type GpFinding = { level: 'error' | 'warn'; s: number; message: string }

/** What a course may ask of the engine and of a driver. Metres and m/s. */
export const GP_LIMITS = {
  lap: [1000, 1400],
  /** Air between a road and the underside of the next one up. */
  floor: 4.6,
  /** Rise over run. Steeper than `steep` works but looks like a wall. */
  steep: 0.34,
  grade: 0.5,
  /** Full width of the road, without shoulders. */
  narrow: 9,
  slim: 7,
  /** Half width. Beyond this a flyer can lose the road. */
  broad: 30,
  /** Gap between solids that a kart fits through with a little to spare. */
  gap: 3,
  /** Smallest centre-line radius, and the least left inside the inner edge. */
  radius: 14,
  inner: 4,
  /** Bits that a kart has for the rings that it took. */
  rings: 31,
  /** Seconds that a hazard may shut the whole road. */
  shut: 2.5,
} as const

const HZ = 60
const G = DEFAULT_TUNE.gravity

/** Tightest line a kart can hold at a speed without lifting off the gas. */
export function turnRadius(v: number, seat: number) {
  const tune = DEFAULT_TUNE
  const kart = { stats: statsFor(seat, 'rally', tune) } as GpKart
  const extra = Math.max(0, v - tune.turnRatePeakSpeed)
  return (
    (v * (1 + tune.steerSpeedFalloff * extra * 0.07)) /
    turnRateAt(kart, v, tune)
  )
}

/** Fastest that every kart can take a bend of this centre-line radius. */
export function bendSpeed(radius: number) {
  let worst = Infinity
  for (let seat = 0; seat < 4; seat++) {
    const top = statsFor(seat, 'rally').speed
    let v = 6
    // A driver uses the width of the road: the line is wider than its middle.
    while (v < top && turnRadius(v + 0.25, seat) < radius * 1.15) v += 0.25
    worst = Math.min(worst, v / top)
  }
  return worst * statsFor(2, 'rally').speed
}

/** Flat metres that a ramp carries a kart arriving at `v`. */
export function jumpLength(vy: number, v: number, drop = 0) {
  return (v * (vy + Math.sqrt(vy * vy + 2 * G * drop))) / G
}

type Report = (
  level: GpFinding['level'],
  s: number,
  message: string,
) => undefined

const metres = (v: number) => v.toFixed(1) + ' m'

function edges(track: GpTrack, s: number) {
  const sm = track.samples[segmentIndex(track, s)]
  return {
    sm,
    lo: -(sm.leftW + sm.leftShoulder),
    hi: sm.rightW + sm.rightShoulder,
  }
}

function roadAt(track: GpTrack, s: number, lateral = 0) {
  const { sm } = edges(track, s)
  return sm.y - lateral * sm.ny + deckRise(track, s, lateral)
}

function zoned(track: GpTrack, s: number, zone: number) {
  return (edges(track, s).sm.zones & zone) !== 0
}

/** Joins stations that come one after another into stretches. */
function stretches(flags: boolean[]) {
  const out: [number, number][] = []
  for (let i = 0; i < flags.length; i++) {
    if (!flags[i]) continue
    const last = out[out.length - 1]
    if (last && last[1] >= i - 2) last[1] = i
    else out.push([i, i])
  }
  return out
}

function checkRoad(track: GpTrack, say: Report) {
  const { samples, lapLength: lap } = track
  const n = samples.length
  if (lap < GP_LIMITS.lap[0] || lap > GP_LIMITS.lap[1])
    say(
      'warn',
      0,
      `A lap of ${lap} m is outside ${GP_LIMITS.lap.join(' to ')} m.`,
    )
  if (track.laps !== 3) say('warn', 0, `It has ${track.laps} laps, not 3.`)
  let far = 0
  for (let i = 0; i < n; i++) {
    const a = samples[i]
    const b = samples[(i + 1) % n]
    const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
    far += d
    if (Math.abs(d - lap / n) > 0.4)
      say('error', a.s, `The road has a gap or a fold here: ${metres(d)}.`)
    let turn = Math.abs(b.yaw - a.yaw)
    if (turn > Math.PI) turn = Math.PI * 2 - turn
    // On a mag road the compass spins round at the top of a loop.
    if (a.mag || b.mag)
      turn = Math.acos(Math.min(1, a.tx * b.tx + a.ty * b.ty + a.tz * b.tz))
    if (turn > 0.3) say('error', a.s, 'The road has a kink here.')
  }
  if (Math.abs(far - lap) > lap * 0.01)
    say('error', 0, `The road measures ${metres(far)}, not ${lap} m.`)

  const steep: boolean[] = []
  const wall: boolean[] = []
  const narrow: boolean[] = []
  let worst = 0
  for (let i = 0; i < n; i++) {
    const p = samples[i]
    const grade = Math.abs(p.ty) / Math.hypot(p.tx, p.tz)
    // Mag roads may stand on end, and nobody drives below cables.
    if (p.mag || onCables(track, p.s)) {
      wall.push(false)
      steep.push(false)
      narrow.push(false)
      continue
    }
    const drop =
      (p.zones & GP_ZONE.fall) !== 0 ||
      // A ball likes it steep.
      (rollsDown(track, p.s) && p.ty < 0 && grade < 0.8)
    worst = drop ? worst : Math.max(worst, grade)
    wall.push(!drop && grade > GP_LIMITS.grade)
    steep.push(!drop && grade > GP_LIMITS.steep && grade <= GP_LIMITS.grade)
    const wide = p.leftW + p.rightW
    narrow.push(wide < GP_LIMITS.narrow)
    if (wide < GP_LIMITS.slim)
      say('error', p.s, `The road is only ${metres(wide)} wide.`)
    if (Math.max(p.leftW, p.rightW) > GP_LIMITS.broad)
      say('error', p.s, 'The road is so broad that a flyer can lose it.')
    if (p.line < -p.leftW + 1 || p.line > p.rightW - 1)
      say('warn', p.s, 'The best line runs off the road.')
  }
  const most = (a: number, b: number) => {
    let v = 0
    for (let i = a; i <= b; i++)
      v = Math.max(
        v,
        Math.abs(samples[i].ty) / Math.hypot(samples[i].tx, samples[i].tz),
      )
    return Math.round(v * 100) + '%'
  }
  for (const [a, b] of stretches(wall))
    say('error', samples[a].s, `Too steep to drive: ${most(a, b)}.`)
  for (const [a, b] of stretches(steep))
    say('warn', samples[a].s, `Very steep: ${most(a, b)}.`)
  for (const [a, b] of stretches(narrow))
    say(
      'warn',
      samples[a].s,
      `Narrow for four karts until ${samples[b].s} m along.`,
    )

  for (const c of cornersOf(track)) {
    const mid = (c.s0 + c.s1) / 2
    const { sm } = edges(track, mid)
    if (sm.zones & (GP_ZONE.water | GP_ZONE.glide)) continue
    if (sm.mag || onCables(track, mid)) continue
    const inside = c.radius - (c.dir > 0 ? sm.rightW : sm.leftW)
    if (c.radius < GP_LIMITS.radius || inside < GP_LIMITS.inner)
      say(
        'error',
        c.s0,
        `A bend of radius ${metres(c.radius)} is too tight to steer round.`,
      )
    else {
      const v = bendSpeed(c.radius)
      if (v < statsFor(2, 'rally').speed * 0.7)
        say(
          'warn',
          c.s0,
          `A bend of radius ${metres(c.radius)} slows karts to ${v.toFixed(0)} m/s even on Family.`,
        )
    }
  }
}

/** Lowest road that passes above each station, or Infinity. */
function checkFloors(track: GpTrack, say: Report) {
  const { samples } = track
  const n = samples.length
  const above = new Float64Array(n).fill(Infinity)
  const clash: boolean[] = new Array(n).fill(false)
  const least = new Float64Array(n).fill(Infinity)
  const odd = samples.map((p) => !!p.mag || onCables(track, p.s))
  let reach = 0
  for (const p of samples)
    reach = Math.max(
      reach,
      p.leftW + p.leftShoulder,
      p.rightW + p.rightShoulder,
    )
  for (let i = 0; i < n; i++) {
    const a = samples[i]
    const lo = -(a.leftW + a.leftShoulder)
    const hi = a.rightW + a.rightShoulder
    for (let j = 0; j < n; j++) {
      const b = samples[j]
      if (stationGap(track, a.s, b.s) < 24) continue
      // `checkRides` looks after these, whatever way is up there.
      if (odd[i] || odd[j]) continue
      const span = reach * 2 + 2
      if (Math.abs(a.x - b.x) > span || Math.abs(a.z - b.z) > span) continue
      const flat = Math.hypot(b.tx, b.tz) || 1
      const side = b.nx * b.nx + b.nz * b.nz || 1
      for (let lat = lo; lat <= hi; lat += 1.5) {
        const px = a.x - a.nx * lat - b.x
        const pz = a.z - a.nz * lat - b.z
        if (Math.abs(px * b.tx + pz * b.tz) / flat > 1.1) continue
        const across = -(px * b.nx + pz * b.nz) / side
        if (across < -(b.leftW + b.leftShoulder)) continue
        if (across > b.rightW + b.rightShoulder) continue
        const gap = b.y - across * b.ny - (a.y - lat * a.ny)
        if (gap > 0) above[i] = Math.min(above[i], gap)
        if (Math.abs(gap) >= GP_LIMITS.floor) continue
        // Report each pair once, from its earlier station.
        if (j < i) continue
        clash[i] = true
        least[i] = Math.min(least[i], Math.abs(gap))
      }
    }
  }
  for (const [a, b] of stretches(clash)) {
    let low = Infinity
    for (let i = a; i <= b; i++) low = Math.min(low, least[i])
    const drop = samples[a].zones & GP_ZONE.fall
    say(
      drop ? 'warn' : 'error',
      samples[a].s,
      `The road runs into itself until ${samples[b].s} m along, with only ${metres(low)} between floors.`,
    )
  }
  return above
}

function checkMarks(track: GpTrack, say: Report) {
  const splits = track.checkpoints.filter((c) => c.kind === 'split')
  if (splits.length !== 3)
    say('error', 0, `It needs exactly 3 splits, not ${splits.length}.`)
  let last = 40
  for (const c of splits) {
    if (c.s < last || c.s > track.lapLength - 40)
      say('error', c.s, 'Splits must come in order, away from the start line.')
    last = c.s
  }
  for (const kind of ['arm', 'lap'] as const)
    if (!track.checkpoints.some((c) => c.kind === kind && c.s === 0))
      say('error', 0, `It has no "${kind}" checkpoint at the start line.`)
  let at = 0
  for (const c of track.sections) {
    if (Math.abs(c.s0 - at) > 0.01)
      say('error', at, `Sections leave a gap or overlap before "${c.key}".`)
    at = c.s1
  }
  if (Math.abs(at - track.lapLength) > 0.01)
    say('error', at, 'The last section must end at the start line.')
}

function inBlock(track: GpTrack, s: number, lat: number, pad: number, y = 0) {
  return track.blocks.some(
    (b) =>
      s >= b.s0 - pad &&
      s <= b.s1 + pad &&
      lat > b.lat0 - pad &&
      lat < b.lat1 + pad &&
      (b.top === undefined || y < b.top),
  )
}

/** Metres past the last ramp in which karts may still be in the air. */
const HOP = 42

function checkPickups(track: GpTrack, say: Report) {
  const spot = (what: string, s: number, lat: number, y?: number) => {
    if (s < 0 || s >= track.lapLength) {
      say('error', s, `A ${what} is off the lap.`)
      return
    }
    const { sm } = edges(track, s)
    const road = roadAt(roadFor(track, s), s, lat)
    const cable = cableAt(track, s, lat)
    if (cable !== null || onCables(track, s)) {
      const high = (y ?? road + (cable ?? 0) + 1) - road
      if (cable === null || Math.abs(high - cable - 1) > 1.6)
        say('warn', s, `No cable passes this ${what}.`)
      return
    }
    // A pipe has no walls: it goes all the way round.
    const round = sm.mag && sm.pipe && !sm.leftShoulder
    if (round) {
      if (Math.abs(lat) > sm.leftW)
        say('error', s, `A ${what} lies more than once round the pipe.`)
    } else if (lat < -sm.leftW - sm.leftShoulder + 0.6)
      say('error', s, `A ${what} is in the left wall.`)
    if (!round && lat > sm.rightW + sm.rightShoulder - 0.6)
      say('error', s, `A ${what} is in the right wall.`)
    if (inBlock(track, s, lat, 0.4, y ?? road))
      say('error', s, `A ${what} is inside something solid.`)
    if (y === undefined) {
      if (zoned(track, s, GP_ZONE.fall))
        say('warn', s, `A ${what} lies on the face of a drop.`)
      return
    }
    if (y < road - 0.5) say('error', s, `A ${what} is under the road.`)
    if (y > ceilingAt(track, s) + 1)
      say('error', s, `A ${what} is above the highest flight.`)
    const fly = zoned(track, s, GP_ZONE.glide) || ceilingAt(track, s) < Infinity
    const wet = zoned(track, s, GP_ZONE.water)
    const hop = track.ramps.some((r) => s > r.s && s < r.s + r.length + HOP)
    if (y > road + 2.4 && !fly && !wet && !hop)
      say('warn', s, `A ${what} hangs where no kart can reach it.`)
  }
  // Heights on a mag road and on cables count from there.
  const height = (s: number, lat: number, y?: number) => {
    const ground = roadAt(roadFor(track, s), s, lat)
    if (y !== undefined) return edges(track, s).sm.mag ? ground + y : y
    if (!onCables(track, s)) return undefined
    return boxHeight(track, { s, lanes: [], id: 0 }, lat, ground)
  }
  for (const b of track.boxes) {
    for (const lane of b.lanes) spot('box', b.s, lane, height(b.s, lane, b.y))
    if (b.lanes.length < 3)
      say('warn', b.s, `A row of ${b.lanes.length} boxes is short for 4 karts.`)
  }
  for (const c of track.coins) {
    const ground = roadAt(roadFor(track, c.s), c.s, c.lateral)
    const y = coinHeight(track, c, ground)
    const over = c.y !== undefined || onCables(track, c.s)
    spot('coin', c.s, c.lateral, over ? y : undefined)
  }
  for (const p of track.pads) {
    spot('pad', p.s, p.lateral)
    const raised = deckRise(track, p.s, p.lateral) > 0.6
    if (!raised && zoned(track, p.s, GP_ZONE.water | GP_ZONE.fall))
      say('warn', p.s, 'A pad only works on dry road.')
  }
  for (const r of track.rings)
    spot('ring', r.s, r.lateral, height(r.s, r.lateral, r.y))
  if (track.rings.length > GP_LIMITS.rings)
    say('error', 0, `It has more than ${GP_LIMITS.rings} rings.`)
  if (track.boxes.length < 5) say('warn', 0, 'It has few rows of boxes.')
}

function checkJumps(track: GpTrack, above: Float64Array, say: Report) {
  const lap = track.lapLength
  for (const r of track.ramps) {
    const lip = (r.s + r.length) % lap
    const own = roadFor(track, r.s)
    const lat = r.lat0 !== undefined ? (r.lat0 + r.lat1!) / 2 : 0
    for (const v of [15, 22, 28]) {
      let y = roadAt(own, lip - 0.5, lat)
      const i = segmentIndex(track, lip - 1)
      let vy = Math.max(own.samples[i].ty * v + 2.4, r.vy)
      let d = 0
      let over = Infinity
      for (; d < 160; d += v / HZ) {
        y += vy / HZ
        const s = (lip + d) % lap
        vy -= (G * gravityAt(track, s)) / HZ
        const road = roadAt(own, s, lat)
        over = Math.min(over, above[segmentIndex(track, s)] - (y - road))
        if (y <= road && d > 1) break
        // Cables catch whoever flies by.
        if (onCables(track, s)) break
      }
      if (d >= 160) {
        say('error', lip, `At ${v} m/s this jump never lands.`)
        continue
      }
      // Nobody can steer much in the air, so the road must not bend away.
      const from = own.samples[segmentIndex(track, lip - 1)]
      const { sm, lo, hi } = edges(own, lip + d)
      const x = from.x + from.tx * d - from.nx * lat - sm.x
      const z = from.z + from.tz * d - from.nz * lat - sm.z
      const off = -(x * sm.nx + z * sm.nz)
      if (off < lo || off > hi)
        say(
          'warn',
          lip,
          `At ${v} m/s this jump drifts ${metres(Math.max(lo - off, off - hi))} into the outer wall, because the road bends.`,
        )
      if (inBlock(track, (lip + d) % lap, off, 0))
        say('warn', lip, `At ${v} m/s this jump lands in something solid.`)
      if (over < 1.8)
        say('error', lip, `At ${v} m/s this jump hits the floor above.`)
    }
  }
  for (const g of track.glide) {
    const air = track.air.find((a) => g.s >= a.s0 && g.s <= a.s1)
    if (!air) {
      say('error', g.s, 'A glide needs an airspace that starts before it.')
      continue
    }
    if (ceilingAt(track, g.s) < roadAt(track, g.s) + 3)
      say('warn', g.s, 'The airspace is lower than the launch.')
    const both = GP_ZONE.glide | GP_ZONE.fall
    if ((edges(track, g.s + 4).sm.zones & both) !== both)
      say(
        'warn',
        g.s,
        'Mark the drop after a launch as glide and fall, or karts land at once.',
      )
    if (zoned(track, air.s1, GP_ZONE.fall))
      say('error', air.s1, 'The airspace ends over a drop.')
    if (roadAt(track, g.s) - roadAt(track, (g.s + 40) % lap) < 3)
      say('warn', g.s, 'A glide needs the road to fall away at least 3 m.')
  }
}

function checkWater(track: GpTrack, say: Report) {
  for (const w of track.water) {
    const mid = (w.s0 + w.s1) / 2
    if (!zoned(track, mid, GP_ZONE.water))
      say('warn', mid, 'Mark the samples under water with the water zone.')
    const next = track.water.find((o) => o !== w && Math.abs(o.s0 - w.s1) < 1)
    const out = roadAt(track, w.s1)
    if (!next && out < w.yMax - 1.3)
      say(
        'error',
        w.s1,
        `The water ends ${metres(w.yMax - out)} above the road. Bring the ramp up to the surface first.`,
      )
    const into = roadAt(track, w.s0)
    if (into < w.yMax - 1.3 && !zoned(track, w.s0 - 4, GP_ZONE.glide))
      say('error', w.s0, 'Karts would drive into a wall of water here.')
    for (let s = w.s0; s <= w.s1; s += 2)
      if (roadAt(track, s) < w.yMin - 0.5) {
        say('warn', s, 'The bed is lower than the water says.')
        break
      }
  }
}

/** Free widths across the road at a station, for the middle of a kart. */
function gapsAt(track: GpTrack, s: number, shut: readonly [number, number][]) {
  const { lo, hi } = edges(track, s)
  const cuts: [number, number][] = [...shut]
  for (const b of track.blocks)
    if (s >= b.s0 && s <= b.s1) cuts.push([b.lat0, b.lat1])
  cuts.sort((a, b) => a[0] - b[0])
  let at = lo
  let best = 0
  for (const [a, b] of cuts) {
    best = Math.max(best, Math.min(a, hi) - at)
    at = Math.max(at, b)
  }
  return Math.max(best, hi - at)
}

function checkSolids(track: GpTrack, say: Report) {
  for (const b of track.blocks) {
    if (b.s1 <= b.s0 || b.lat1 <= b.lat0)
      say('error', b.s0, `A "${b.look}" block has no size.`)
    if (b.s1 - b.s0 < 5)
      say('warn', b.s0, `A "${b.look}" block is short: its ends taper by 5 m.`)
  }
  const tight: boolean[] = track.samples.map(
    (p) => gapsAt(track, p.s, []) < GP_LIMITS.gap,
  )
  for (const [a] of stretches(tight))
    say('error', track.samples[a].s, 'Solids leave no way through here.')
  for (const d of track.decks) {
    const { lo, hi } = edges(track, (d.s0 + d.s1) / 2)
    if (d.lat1 - d.lat0 < 3) say('warn', d.s0, 'A raised lane is very narrow.')
    if (d.lat0 < lo - 1 || d.lat1 > hi + 1)
      say('warn', d.s0, 'A raised lane reaches beyond the road.')
    const start = d.rise[0][1]
    if (start > 0.6 && ceilingAt(track, d.s0) === Infinity)
      say(
        'error',
        d.s0,
        'A raised lane must start level with the road, unless karts fly onto it.',
      )
    // The road under the middle of the lane, which may lean.
    const below = (s: number) => {
      const { sm } = edges(track, s)
      return sm.y - ((d.lat0 + d.lat1) / 2) * sm.ny
    }
    for (let i = 1; i < d.rise.length; i++) {
      const [s0, h0] = d.rise[i - 1]
      const [s1, h1] = d.rise[i]
      const grade = (h1 - h0) / (s1 - s0)
      const road = (below(s1) - below(s0)) / (s1 - s0)
      if (Math.abs(grade + road) > GP_LIMITS.grade)
        say('error', s0, 'A raised lane is too steep here.')
    }
  }
}

/** Runs the hazards on an empty road and looks for a way past them. */
function checkHazards(track: GpTrack, say: Report) {
  const seen = new Set<string>()
  const once = (level: 'error' | 'warn', id: number, message: string) => {
    if (seen.has(id + message)) return
    seen.add(id + message)
    const h = track.hazards[id]
    say(level, h.s, `${h.look ?? h.kind} (${h.kind} ${id}): ${message}`)
  }
  for (let i = 0; i < track.hazards.length; i++) {
    const h = track.hazards[i]
    if (h.id !== i) {
      say('error', h.s, 'Hazards must be numbered from 0 in order.')
      return
    }
    if (h.s < 0 || h.s >= track.lapLength)
      once('error', i, 'starts off the lap.')
    if (
      (h.path ?? h.sway ?? []).some((q, j, a) => j > 0 && q[0] <= a[j - 1][0])
    )
      once('error', i, 'list its path by rising station.')
    if (!isMob(h.kind)) continue
    if (h.periodTicks > 1 && !['patrol', 'spinner'].includes(h.kind)) {
      const moves = h.kind === 'cross' || h.kind === 'roll'
      if (moves && hazardCueTicks(h, 'rally') < 45)
        once('warn', i, 'gives less than 0.75 s of warning.')
    }
    // The slowest class has the longest journeys and warnings.
    let live = 0
    let cue = 0
    for (let t = 6000; t < 6000 + h.periodTicks; t += 4) {
      const road = roadFor(track, h.s)
      const p = hazardPoseLap(road, t, true, h.lap0 ?? 1, 'picnic')[i]
      if (p.active) live += 4
      if (p.cue) cue += 4
    }
    if (h.periodTicks > 60 && cue + 8 < hazardCueTicks(h, 'picnic'))
      once(
        'error',
        i,
        `its period is too short for the warning and the ${(live / HZ).toFixed(1)} s that it is live on Picnic.`,
      )
  }
  const shut = new Map<number, number>()
  const longest = track.hazards.map(() => 0)
  for (let lap = 1; lap <= 3; lap++) {
    shut.clear()
    for (let tick = 600; tick < 600 + 90 * HZ; tick += 6) {
      const poses = posesFor(track, (road) =>
        hazardPoseLap(road, tick, true, lap, 'rally'),
      )
      for (const p of poses) {
        const solid = p.active && (p.fx === 'spin' || p.fx === 'bump')
        const cuts: [number, number][] = []
        if (solid)
          for (const o of poses) {
            if (!o.active || (o.fx !== 'spin' && o.fx !== 'bump')) continue
            if (stationGap(track, o.s, p.s) > 5) continue
            const home = roadFor(track, o.s)
            const road = roadAt(home, o.s, o.lateral)
            if (o.y > road + 1.6 || o.y + o.height < road) continue
            const { sm } = edges(home, o.s)
            const wide =
              o.radius + Math.abs(Math.sin(o.yaw - sm.yaw)) * o.halfLength
            cuts.push([o.lateral - wide, o.lateral + wide])
          }
        const wet = zoned(track, p.s, GP_ZONE.water)
        const deck = track.decks.some((d) => p.s > d.s0 && p.s < d.s1)
        const open =
          !cuts.length ||
          wet ||
          deck ||
          gapsAt(track, p.s, cuts) >= GP_LIMITS.gap - 0.4
        const time = open ? 0 : (shut.get(p.id) ?? 0) + 6
        shut.set(p.id, time)
        longest[p.id] = Math.max(longest[p.id], time / HZ)
      }
    }
  }
  longest.forEach((sec, id) => {
    if (sec > GP_LIMITS.shut)
      once(
        sec > GP_LIMITS.shut * 2 ? 'error' : 'warn',
        id,
        `shuts the whole road for ${sec.toFixed(0)} s.`,
      )
  })
  for (const h of track.hazards) {
    if (h.kind !== 'patrol' && h.kind !== 'spinner') continue
    const half = h.kind === 'spinner' ? (h.len ?? 6) / 2 : (h.wide ?? 6) / 2
    for (const b of track.boxes)
      for (const lane of b.lanes)
        if (
          h.s1 === undefined &&
          Math.abs(b.s - h.s) < 4 &&
          Math.abs(lane - (h.lat ?? 0)) < half + 1.5
        )
          once('warn', h.id, 'stands on a row of boxes.')
  }
}

/** Looks a course over without racing it. Empty means nothing to fix. */
export function auditCourse(course: GpCourse): GpFinding[] {
  const out: GpFinding[] = []
  let track: GpTrack
  try {
    track = compileTrack(course)
  } catch (e) {
    return [{ level: 'error', s: 0, message: (e as Error).message }]
  }
  const told = new Set<string>()
  const say: Report = (level, s, message) => {
    const key = message + Math.round(s / 10)
    if (told.has(key)) return
    told.add(key)
    out.push({ level, s: Math.round(s), message })
  }
  checkRoad(track, say)
  const above = checkFloors(track, say)
  checkMarks(track, say)
  checkPickups(track, say)
  checkJumps(track, above, say)
  checkWater(track, say)
  checkSolids(track, say)
  checkHazards(track, say)
  checkRides(track, say)
  checkToys(track, say)
  return out.sort((a, b) => a.level.localeCompare(b.level) || a.s - b.s)
}

export type GpRideReport = {
  kind: string
  look?: string
  s0: number
  s1: number
  /** Share of kart laps. */
  share: number
  /** Metres a second along it. `low`: a twentieth of the time is slower. */
  enter: number
  mean: number
  low: number
  seconds: number
}

export type GpRaceReport = {
  races: number
  /** Seconds. */
  finish: { mean: number; best: number; last: number }
  /** First kart home to last, mean seconds. */
  spread: number
  lap: { mean: number; best: number; worst: number }
  /** Karts still driving when time ran out. */
  lost: number
  /** Per kart and lap. */
  rescues: number
  walls: number
  wides: number
  /** Changes at the front per race. */
  leads: number
  /** Hits per race, by kind and look. */
  hits: Record<string, number>
  /** Stunt boosts per race. */
  stunts: number
  /** Share of kart laps that used each thing, by its place in the course. */
  used: {
    decks: number[]
    ramps: number[]
    glide: number[]
    rings: number[]
    pads: number[]
    boxes: number[]
    currents: number[]
    /** Left and right of each long splitter. */
    forks: { s: number; left: number; right: number }[]
  }
  /** Each new way to move: how fast karts are there, and who takes it. */
  rides: GpRideReport[]
  coins: { share: number; never: number[] }
  /** Share of time in each part of the water and of the air. */
  water: { surface: number; deep: number }
  air: { low: number; high: number }
  /** Longest stretch in which a kart meets less than one thing every two laps. */
  quiet: { s0: number; s1: number; seconds: number }
  /** Stations where karts needed rescue or hit walls most. */
  trouble: { s: number; what: 'rescue' | 'wall'; count: number }[]
}

const NEWS: ReadonlySet<GpEventKind> = new Set<GpEventKind>([
  'hop',
  'pad',
  'corner',
  'coin',
  'box',
  'ring',
  'crash',
  'snatch',
  'stunt',
  'trick',
  'waterIn',
  'waterOut',
  'glideOn',
  'glideOff',
  'breach',
  'current',
  'struck',
  'bump',
  'clear',
  'slipFire',
  'wide',
  'swap',
  'enter',
  'squeeze',
  'bounce',
  'smash',
  'launch',
  'float',
  'flipper',
  'bumper',
  'kick',
  'goal',
  'debris',
  'shrink',
  'grow',
])

const BIN = 10

/** The speed below which karts spend a twentieth of their time. */
function slowest(at: Float64Array) {
  const all = at.reduce((a, b) => a + b, 0)
  let sum = 0
  for (let v = 0; v < at.length; v++) if ((sum += at[v]) > all / 20) return v
  return 0
}

/** Races CPU drivers and counts what happens. */
export function auditRace(
  course: GpCourse,
  seeds: readonly number[] = [11, 23, 37, 51],
  how: { skill?: GpSkill; cornering?: 0 | 1 | 2; hazards?: boolean } = {},
): GpRaceReport {
  const was = gpTrack()
  const track = compileTrack(course)
  const { lapLength: lap } = track
  const bins = Math.ceil(lap / BIN)
  const news = new Float64Array(bins)
  const times = new Float64Array(bins)
  const walls = new Float64Array(bins)
  const falls = new Float64Array(bins)
  const tally = (n: number) => new Array<number>(n).fill(0)
  const forks = track.blocks
    .filter((b) => b.s1 - b.s0 >= 16)
    .map((b) => ({ s: b.s0, left: 0, right: 0, block: b }))
  const used = {
    decks: tally(track.decks.length),
    ramps: tally(track.ramps.length),
    glide: tally(track.glide.length),
    rings: tally(track.rings.length),
    pads: tally(track.pads.length),
    boxes: tally(track.boxes.length),
    currents: tally(track.currents.length),
  }
  const rides = (track.rides ?? []).map(() => ({
    times: 0,
    enter: 0,
    sum: 0,
    ticks: 0,
    /** Ticks at each speed. */
    at: new Float64Array(80),
  }))
  const roads = chartsOf(track)
  const row: number[] = []
  track.boxes.forEach((b, i) => b.lanes.forEach(() => row.push(i)))
  const coins = tally(track.coins.length)
  const hits: Record<string, number> = {}
  const ends: number[] = []
  const laps: number[] = []
  let [spread, lost, leads, stunts, wides, wall, rescue] = tally(7)
  let [surface, deep, low, high] = tally(4)
  let ticks = 0

  for (const seed of seeds) {
    const race = createRace([0, 1, 2, 3], seed)
    race.cpu = [0, 1, 2, 3]
    initGp(race, track, {
      klass: 'rally',
      laps: track.laps,
      hazards: how.hazards ?? true,
      tune: defaultTune(),
      liveTune: false,
      cornering: how.cornering ?? 1,
      assists: [false, false, false, false],
      autoGas: [false, false, false, false],
    })
    const gp = race.gp!
    const inputs = new Map<number, Input>()
    const began = [0, 0, 0, 0]
    const cool = gp.coins.map(() => 0)
    // What each kart has used since it last crossed the line.
    const mine = gp.karts.map(() => new Set<string>())
    const riding: (number | undefined)[] = []
    let front = -1
    let rival = -1
    let since = 0
    const count = (seat: number, what: keyof typeof used, i: number) => {
      const key = what + i
      if (mine[seat].has(key)) return
      mine[seat].add(key)
      used[what][i]++
    }
    for (let t = 0; t < 400 * HZ && !race.done; t++) {
      for (let seat = 0; seat < 4; seat++)
        inputs.set(seat, gpBot(race, seat, how.skill ?? 'normal'))
      const masks = gp.karts.map((k) => k.ringMask ?? 0)
      stepGp(race, inputs)
      if (gp.flow === 'countdown') continue
      const poses = hazardPoseLap(
        track,
        race.tick,
        gp.hazards !== false,
        gp.leaderLap || 1,
        gp.klass,
      )
      for (const e of gp.events) {
        const k = gp.karts[e.seat]
        const bin = Math.min(bins - 1, Math.floor(k.wrapS / BIN))
        if (NEWS.has(e.kind)) news[bin]++
        if (e.kind === 'wall') {
          wall++
          walls[bin]++
        } else if (e.kind === 'rescue') {
          rescue++
          falls[Math.min(bins - 1, Math.floor(k.wrapS / BIN))]++
        } else if (e.kind === 'wide') wides++
        else if (e.kind === 'stunt') stunts++
        else if (e.kind === 'pad') count(e.seat, 'pads', e.a)
        else if (e.kind === 'current') count(e.seat, 'currents', e.a)
        else if (e.kind === 'box') count(e.seat, 'boxes', row[e.a])
        else if (e.kind === 'glideOn') {
          const i = track.glide.findIndex(
            (g) => k.wrapS >= g.s - 1 && k.wrapS <= g.s + 17,
          )
          if (i >= 0) count(e.seat, 'glide', i)
        } else if (e.kind === 'trick') {
          const i = track.ramps.findIndex(
            (r) => Math.abs(k.wrapS - r.s - r.length) < 4,
          )
          if (i >= 0) count(e.seat, 'ramps', i)
        } else if (e.kind === 'lap' || e.kind === 'finish') {
          laps.push((race.tick - began[e.seat]) / HZ)
          began[e.seat] = race.tick
          mine[e.seat].clear()
        }
        if (e.kind === 'crash' || e.kind === 'snatch') {
          const h = track.hazards[e.b]
          // Things on cables are no hazards of the course.
          const key = !h ? 'snag' : h.look ? `${h.kind}:${h.look}` : h.kind
          hits[key] = (hits[key] ?? 0) + 1
        }
      }
      gp.coins.forEach((c, i) => {
        if (c.cool > cool[i]) coins[i]++
        cool[i] = c.cool
      })
      let ahead = -1
      let most = -Infinity
      for (const k of gp.karts) {
        const driver = race.karts.find((o) => o.seat === k.seat)!
        if (k.lap === 1 && began[k.seat] === 0) began[k.seat] = race.tick
        const far = k.lap > 0 ? (k.lap - 1) * lap + k.wrapS : k.wrapS - lap
        if (driver.finish === null && far > most) {
          most = far
          ahead = k.seat
        }
        if (driver.finish !== null || k.lap < 1) continue
        const s = k.wrapS
        const bin = Math.min(bins - 1, Math.floor(s / BIN))
        times[bin]++
        ticks++
        const on = k.flat ? roads!.index[k.flat.c - 1] : k.ride
        if (on !== riding[k.seat] && on !== undefined) {
          rides[on].times++
          rides[on].enter += paceOf(k)
        }
        riding[k.seat] = on
        if (on !== undefined) {
          const r = rides[on]
          const v = paceOf(k)
          r.sum += v
          r.ticks++
          r.at[Math.min(79, Math.floor(v))]++
          // A loop is an event all the way round.
          if (race.tick % 12 === 0) news[bin] += 0.2
        }
        const got = (k.ringMask ?? 0) & ~masks[k.seat]
        for (let i = 0; got && i < track.rings.length; i++)
          if (got & (1 << i)) count(k.seat, 'rings', i)
        for (let i = 0; i < track.decks.length; i++) {
          const d = track.decks[i]
          const mid = (d.s0 + d.s1) / 2
          if (Math.abs(s - mid) > 1.5) continue
          if (k.y > roadAt(track, s, (d.lat0 + d.lat1) / 2) - 1.2)
            if (k.mode === 'ground') count(k.seat, 'decks', i)
        }
        if (k.inWater) {
          const bed = track.samples[segmentIndex(track, s)].y
          const w = track.water.find((o) => s >= o.s0 && s <= o.s1)
          if (w && k.y > (bed + w.yMax) / 2) surface++
          else deep++
        } else if (k.mode === 'glide') {
          const bed = track.samples[segmentIndex(track, s)].y
          if (k.y - bed > 9) high++
          else low++
        }
        for (const f of forks) {
          if (Math.abs(s - (f.block.s0 + f.block.s1) / 2) > 0.25) continue
          const { sm } = edges(track, s)
          const lat = -((k.x - sm.x) * sm.nx + (k.z - sm.z) * sm.nz)
          if (lat < (f.block.lat0 + f.block.lat1) / 2) f.left++
          else f.right++
        }
        // A live hazard close ahead is something to deal with, hit or not.
        if (race.tick % 12 === 0)
          for (const p of poses) {
            if (!(p.active || p.cue) || p.kind === 'drone') continue
            const ds = (p.s - s + lap) % lap
            if (ds < 34) news[Math.min(bins - 1, Math.floor(s / BIN))] += 0.2
          }
      }
      // A lead counts once it has held for half a second.
      if (ahead !== front) {
        if (ahead !== rival) {
          rival = ahead
          since = 0
        } else if (++since > 30) {
          if (front >= 0) leads++
          front = ahead
        }
      } else rival = -1
    }
    const done = race.karts
      .filter((k) => k.finish !== null)
      .map((k) => k.finish! / 1000)
    lost += race.karts.length - done.length
    ends.push(...done)
    if (done.length) spread += Math.max(...done) - Math.min(...done)
  }
  setGpTrack(was)

  const races = seeds.length
  const runs = Math.max(1, laps.length)
  const mean = (v: number[]) =>
    v.reduce((a, b) => a + b, 0) / Math.max(1, v.length)
  const share = (v: number[]) => v.map((x) => x / runs)
  // Slide a window round the lap for the longest quiet stretch.
  let quiet = { s0: 0, s1: 0, seconds: 0 }
  for (let from = 0; from < bins; from++) {
    let sum = 0
    let time = 0
    for (let i = 0; i < bins; i++) {
      const b = (from + i) % bins
      sum += news[b] / runs
      if (sum > 0.5) break
      time += times[b] / runs / HZ
      if (time > quiet.seconds)
        quiet = {
          s0: from * BIN,
          s1: ((from + i + 1) * BIN) % lap,
          seconds: time,
        }
    }
  }
  const trouble: GpRaceReport['trouble'] = []
  for (let i = 0; i < bins; i++) {
    if (falls[i]) trouble.push({ s: i * BIN, what: 'rescue', count: falls[i] })
    if (walls[i] > runs * 0.15)
      trouble.push({ s: i * BIN, what: 'wall', count: walls[i] })
  }
  trouble.sort((a, b) => b.count - a.count)
  for (const key in hits) hits[key] /= races
  const wet = Math.max(1, surface + deep)
  const flown = Math.max(1, low + high)
  return {
    races,
    finish: {
      mean: mean(ends),
      best: ends.length ? Math.min(...ends) : 0,
      last: ends.length ? Math.max(...ends) : 0,
    },
    spread: spread / races,
    lap: {
      mean: mean(laps),
      best: laps.length ? Math.min(...laps) : 0,
      worst: laps.length ? Math.max(...laps) : 0,
    },
    lost,
    rescues: rescue / runs,
    walls: wall / runs,
    wides: wides / runs,
    leads: leads / races,
    hits,
    stunts: stunts / races,
    used: {
      decks: share(used.decks),
      ramps: share(used.ramps),
      glide: share(used.glide),
      rings: share(used.rings),
      pads: share(used.pads),
      boxes: share(used.boxes),
      currents: share(used.currents),
      forks: forks.map((f) => {
        const all = Math.max(1, f.left + f.right)
        return { s: f.s, left: f.left / all, right: f.right / all }
      }),
    },
    rides: rides.map((r, i) => {
      const { kind, s0, s1 } = track.rides![i]
      const { look } = track.rides![i] as { look?: string }
      const n = Math.max(1, r.times)
      return {
        kind,
        look,
        s0,
        s1,
        share: r.times / runs,
        enter: r.enter / n,
        mean: r.sum / Math.max(1, r.ticks),
        low: slowest(r.at),
        seconds: r.ticks / n / HZ,
      }
    }),
    coins: {
      share: coins.filter((c) => c > 0).length / Math.max(1, coins.length),
      never: coins.flatMap((c, i) => (c ? [] : [track.coins[i].s])),
    },
    water: { surface: surface / wet, deep: deep / wet },
    air: { low: low / flown, high: high / flown },
    quiet,
    trouble: trouble.slice(0, 8),
  }
}

/** Turns the numbers of a race into findings, by the design brief. */
export function judgeRace(course: GpCourse, r: GpRaceReport): GpFinding[] {
  const out: GpFinding[] = []
  const say = (level: GpFinding['level'], s: number, message: string) =>
    out.push({ level, s, message })
  if (r.lost) say('error', 0, `${r.lost} karts never finished.`)
  if (!r.lap.mean) return out
  if (r.rescues > 0.5)
    say('error', 0, `${r.rescues.toFixed(2)} rescues per kart and lap.`)
  else if (r.rescues > 0.12)
    say('warn', 0, `${r.rescues.toFixed(2)} rescues per kart and lap.`)
  if (r.walls > 3)
    say('warn', 0, `${r.walls.toFixed(1)} hard wall hits per kart and lap.`)
  const mean = r.finish.mean
  if (mean < 140 || mean > 200)
    say('warn', 0, `A race takes ${mean.toFixed(0)} s, not 150 to 180 s.`)
  if (r.spread > 25)
    say('warn', 0, `The last kart is ${r.spread.toFixed(0)} s behind.`)
  if (r.leads < 2)
    say('warn', 0, `The lead changes ${r.leads.toFixed(1)} times per race.`)
  if (r.quiet.seconds > 6)
    say(
      'warn',
      r.quiet.s0,
      `Little happens for ${r.quiet.seconds.toFixed(1)} s, until ${r.quiet.s1} m along.`,
    )
  const idle = (what: string, v: number[], at: (i: number) => number) =>
    v.forEach((x, i) => {
      if (x === 0) say('warn', at(i), `CPU drivers never used this ${what}.`)
    })
  const { used } = r
  idle('raised lane', used.decks, (i) => course.decks[i].s0)
  idle('ramp', used.ramps, (i) => course.ramps[i].s)
  idle('launch', used.glide, (i) => course.glide[i].s)
  idle('pad', used.pads, (i) => course.pads[i].s)
  idle('row of boxes', used.boxes, (i) => course.boxes[i].s)
  idle('ring', used.rings, (i) => course.rings[i].s)
  // The others change a stretch of road for whoever is there.
  for (const o of r.rides)
    if (!o.share && !['gravity', 'trough'].includes(o.kind))
      say('warn', o.s0, `CPU drivers never took this ${o.look ?? o.kind}.`)
  for (const f of used.forks)
    if (!f.left || !f.right)
      say('warn', f.s, 'CPU drivers always take the same side of this fork.')
  return out
}
