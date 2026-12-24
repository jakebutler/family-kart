// Mag road: it holds karts whatever way it points.
//
// Nothing in the engine knows about driving on a ceiling. Instead every mag
// stretch has a flat copy, laid out far from the course and joined to copies of
// the ordinary road before and after it. While the engine takes a step, karts
// and shells on the stretch are on that copy: there `y` is up and everything
// works as on any road. After the step they are rolled up again, so the rest of
// the game only ever sees where they are in the world.
import { hazardPoseLap } from '../hazards'
import { driveBrake, DT, fwdX, fwdZ, pushEvent, wrapPi } from '../physics'
import {
  at,
  blankFrame,
  eulerOf,
  frameOf,
  project,
  sampleAt,
  type GpFrame,
} from '../track'
import type {
  GpClass,
  GpHazardPose,
  GpHit,
  GpKart,
  GpProjectile,
  GpSample,
  GpState,
  GpTrack,
} from '../types'
import type { GpFlat, GpMag } from './types'

/** Metres of ordinary road that each flat copy has before and after it. */
const APRON = 90
/** Metres between one flat copy and the next, and from the course. */
const APART = 20_000
/** Closer than this to the far side of a pipe, a kart touches both. */
const SEAM = 7
/** Steepest that anybody may drive across the road, in radians. */
const MOST = 1.12

const WEIGHT = 0.24
const LEAST = 12

export type Charts = {
  base: GpTrack
  /** The course itself, then one flat copy for each mag stretch. */
  list: GpTrack[]
  rides: GpMag[]
  /** The place of each in the course's list of rides. */
  index: number[]
  /** How the true road bends at each sample, to its right and to its up. */
  right: Float64Array
  up: Float64Array
}

const known = new WeakMap<GpTrack, Charts | null>()

/** The flat copies of a course's mag stretches, or null if it has none. */
export function chartsOf(track: GpTrack): Charts | null {
  if (!track.rides) return null
  let all = known.get(track)
  if (all === undefined) {
    all = lay(track)
    known.set(track, all)
    // A flat copy knows its course too.
    for (const c of all?.list ?? []) known.set(c, all)
  }
  return all
}

/** Moves a sample along when the road beside it moves from one place to another. */
function shift(p: GpSample, from: GpSample, to: GpSample): GpSample {
  const f = frameOf({ ...from, pipe: undefined }, 0, 0, blankFrame())
  const g = frameOf({ ...to, pipe: undefined }, 0, 0, blankFrame())
  const move = (x: number, y: number, z: number) => {
    const a = x * f.fx + y * f.fy + z * f.fz
    const b = x * f.rx + y * f.ry + z * f.rz
    const c = x * f.ux + y * f.uy + z * f.uz
    return [
      g.fx * a + g.rx * b + g.ux * c,
      g.fy * a + g.ry * b + g.uy * c,
      g.fz * a + g.rz * b + g.uz * c,
    ]
  }
  const [x, y, z] = move(p.x - from.x, p.y - from.y, p.z - from.z)
  const [tx, ty, tz] = move(p.tx, p.ty, p.tz)
  const [nx, ny, nz] = move(p.nx, p.ny, p.nz)
  return {
    ...p,
    x: to.x + x,
    y: to.y + y,
    z: to.z + z,
    tx,
    ty,
    tz,
    nx,
    ny,
    nz,
    yaw: Math.atan2(tx, -tz),
    pitch: Math.asin(Math.max(-1, Math.min(1, ty))),
    bank: Math.atan2(ny, tz * nx - tx * nz),
  }
}

function lay(track: GpTrack): Charts | null {
  const index: number[] = []
  track.rides!.forEach((r, i) => r.kind === 'mag' && index.push(i))
  if (!index.length) return null
  const { samples } = track
  const n = samples.length
  const step = track.lapLength / n
  const apron = Math.round(APRON / step)
  const right = new Float64Array(n)
  const up = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const p = samples[i]
    const a = samples[(i - 1 + n) % n]
    const b = samples[(i + 1) % n]
    const dx = b.tx - a.tx
    const dy = b.ty - a.ty
    const dz = b.tz - a.tz
    const f = frameOf({ ...p, pipe: undefined }, 0, 0, spare)
    right[i] = (dx * f.rx + dy * f.ry + dz * f.rz) / (2 * step)
    up[i] = (dx * f.ux + dy * f.uy + dz * f.uz) / (2 * step)
  }
  const ground = samples.slice()
  const list: GpTrack[] = [{ ...track, samples: ground }]
  const rides = index.map((i) => track.rides![i] as GpMag)
  rides.forEach((ride, c) => {
    const a = Math.round(ride.s0 / step)
    const b = Math.round(ride.s1 / step)
    const flat = samples.slice()
    const y = samples[a].y
    let x = APART * (c + 1)
    let z = 0
    let yaw = 0
    // A pipe is laid out straight, and its bends push karts up its walls.
    const own = ride.pipe ? 0 : 1 - (ride.guide ?? 0)
    for (let i = a; i <= b; i++) {
      const p = samples[i]
      const bend = right[i] * step * own
      flat[i] = {
        ...p,
        x,
        y,
        z,
        tx: Math.sin(yaw),
        ty: 0,
        tz: -Math.cos(yaw),
        nx: -Math.cos(yaw),
        ny: 0,
        nz: -Math.sin(yaw),
        yaw: wrapPi(yaw),
        pitch: 0,
        bank: 0,
        // The flat copy has edges where the pipe has none.
        pipe: undefined,
        mag: undefined,
      }
      if (i === b) break
      const q = samples[i + 1]
      const d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)
      x += Math.sin(yaw + bend / 2) * d
      z -= Math.cos(yaw + bend / 2) * d
      yaw += bend
    }
    const [a0, b0] = [samples[a], samples[b]]
    for (let k = 1; k <= apron; k++) {
      const i = (a - k + n) % n
      const j = (b + k) % n
      flat[i] = shift(samples[i], a0, flat[a])
      flat[j] = shift(samples[j], b0, flat[b])
    }
    const half = Math.min(apron, Math.floor((b - a) / 2))
    for (let k = 0; k <= half; k++) {
      ground[a + k] = shift(flat[a + k], flat[a], a0)
      ground[b - k] = shift(flat[b - k], flat[b], b0)
    }
    const on = (s: number) => s >= ride.s0 && s <= ride.s1
    list.push({
      ...track,
      samples: flat,
      rings: track.rings.map((r) => (on(r.s) ? { ...r, y: y + r.y } : r)),
      boxes: track.boxes.map((r) =>
        r.y !== undefined && on(r.s) ? { ...r, y: y + r.y } : r,
      ),
    })
  })
  return { base: track, list, rides, index, right, up }
}

const spare = blankFrame()

/**
 * The heading of the road at each sample as a driver feels it: laid out flat.
 * Null where the usual one will do.
 */
export function bearingsOf(track: GpTrack): Float64Array | null {
  const charts = chartsOf(track)
  if (!charts) return null
  const { base, list, rides } = charts
  const n = base.samples.length
  const step = base.lapLength / n
  const out = new Float64Array(n)
  for (let i = 1; i < n; i++) {
    const c = rides.findIndex((r) => i * step > r.s0 && i * step <= r.s1) + 1
    const { samples } = c ? list[c] : base
    out[i] = out[i - 1] + wrapPi(samples[i].yaw - samples[i - 1].yaw)
  }
  return out
}

/** Which flat copy covers a station: 0 for the course itself. */
export function chartAt(charts: Charts, s: number) {
  for (let i = 0; i < charts.rides.length; i++) {
    const r = charts.rides[i]
    if (s >= r.s0 && s < r.s1) return i + 1
  }
  return 0
}

/** The copy of the course that a kart or shell is on, during a step. */
export function chartOf(track: GpTrack, o: { flat?: GpFlat }) {
  if (!track.rides) return track
  const charts = chartsOf(track)
  return charts ? charts.list[o.flat?.c ?? 0] : track
}

/** The mag stretch that a kart is on, if any. */
export function magOf(track: GpTrack, k: { flat?: GpFlat }) {
  const c = k.flat?.c
  return c ? (chartsOf(track)?.rides[c - 1] ?? null) : null
}

/** Metres a second along the road, whatever way that points. */
export function paceOf(k: GpKart) {
  const v = k.flat?.out ? k.flat : k
  return Math.hypot(v.vx, v.vz)
}

type Body = GpKart | GpProjectile

const blankSample = (): GpSample => ({
  i: 0,
  s: 0,
  x: 0,
  y: 0,
  z: 0,
  tx: 0,
  ty: 0,
  tz: -1,
  nx: -1,
  ny: 0,
  nz: 0,
  yaw: 0,
  pitch: 0,
  bank: 0,
  leftW: 8,
  rightW: 8,
  leftShoulder: 1,
  rightShoulder: 1,
  surface: 'road',
  wallL: 'rail',
  wallR: 'rail',
  zones: 0,
  level: 0,
  line: 0,
})

const found: GpHit = {
  i: 0,
  s: 0,
  lateral: 0,
  y: 0,
  dist: 0,
  level: 0,
  sample: blankSample(),
}
const there = blankSample()

const hintOf = (o: Body) => ('projI' in o ? o.projI : (o.i ?? -1))

const frameA = blankFrame()
const frameB = blankFrame()

const LEVEL: GpFlat = {
  c: 0,
  out: false,
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  yaw: 0,
  pitch: 0,
  roll: 0,
}

/** Is this road steeper to a side than any that karts drive without help? */
const steepUp = (p: GpSample) => p.tz * p.nx - p.tx * p.nz < 0.85

/** Moves a body from one copy of the road to the same place on another. */
function carry(charts: Charts, o: Body, to: number) {
  const from = o.flat?.c ?? 0
  const at =
    'wrapS' in o && !from ? sampleAt(charts.base, o.wrapS, there) : null
  if (at?.mag && 'pitch' in o && steepUp(at)) {
    // Set down where the road stands on end: there it takes all three axes.
    const spot = locate(charts.base, o, o.wrapS)
    const q = sampleAt(charts.list[to], spot.s, there)
    o.x = q.x - q.nx * spot.lat
    o.y = q.y + spot.up
    o.z = q.z - q.nz * spot.lat
    const v = Math.hypot(o.vx, o.vy, o.vz)
    o.yaw = wrapPi(q.yaw + spot.turn)
    o.vx = fwdX(o.yaw) * v
    o.vy = 0
    o.vz = fwdZ(o.yaw) * v
    o.flat = { ...LEVEL, c: to }
    return
  }
  const hit = project(charts.list[from], o.x, o.y, o.z, hintOf(o), 0, found)
  const p = hit.sample
  const q = sampleAt(charts.list[to], hit.s, there)
  const high = o.y - (p.y - hit.lateral * p.ny)
  // Only the curl of a pipe tells the copies apart, and none of them has it.
  p.pipe = q.pipe = undefined
  const f = frameOf(p, 0, 0, frameA)
  const g = frameOf(q, 0, 0, frameB)
  const a = o.vx * f.fx + o.vy * f.fy + o.vz * f.fz
  const b = o.vx * f.rx + o.vy * f.ry + o.vz * f.rz
  const c = o.vx * f.ux + o.vy * f.uy + o.vz * f.uz
  o.x = q.x - q.nx * hit.lateral
  o.y = q.y - q.ny * hit.lateral + high
  o.z = q.z - q.nz * hit.lateral
  o.vx = g.fx * a + g.rx * b + g.ux * c
  o.vy = g.fy * a + g.ry * b + g.uy * c
  o.vz = g.fz * a + g.rz * b + g.uz * c
  o.yaw = wrapPi(o.yaw + q.yaw - p.yaw)
  if (!to) o.flat = undefined
  else if (o.flat) o.flat.c = to
  else o.flat = { ...LEVEL, c: to }
}

function lift(o: Body) {
  const f = o.flat
  if (!f?.out) return
  f.out = false
  o.x = f.x
  o.y = f.y
  o.z = f.z
  o.vx = f.vx
  o.vy = f.vy
  o.vz = f.vz
  o.yaw = f.yaw
  if (!('pitch' in o)) return
  o.pitch = f.pitch
  o.roll = f.roll
}

let open: Charts | null = null

/**
 * Lays everybody on a mag stretch out flat, before a step. Without a tick it is
 * only for a look: nobody gets on or off.
 */
export function unroll(track: GpTrack, gp: GpState, tick = -1) {
  const charts = chartsOf(track)
  open = charts
  if (!charts) return
  for (let i = 0; i < gp.karts.length; i++) {
    const k = gp.karts[i]
    lift(k)
    if (tick < 0) continue
    const was = k.flat?.c ?? 0
    const back = k.mode === 'rescue'
    const now = chartAt(charts, back ? k.lastSafeS : k.wrapS)
    if (was === now) continue
    if (was) pushEvent(gp, tick, 'exit', k.seat, 0, charts.index[was - 1])
    if (now) pushEvent(gp, tick, 'enter', k.seat, 0, charts.index[now - 1])
    carry(charts, k, now)
    if (!back) continue
    // The way back to the road leads across to the other copy.
    k.rescueX = k.x
    k.rescueY = k.y
    k.rescueZ = k.z
  }
  const step = track.lapLength / track.samples.length
  for (let i = 0; i < gp.projectiles.length; i++) {
    const p = gp.projectiles[i]
    if (!p.live) continue
    lift(p)
    if (tick < 0 || p.i === undefined || p.i < 0) continue
    const now = chartAt(charts, p.i * step)
    if (now !== (p.flat?.c ?? 0)) carry(charts, p, now)
  }
}

const frame = blankFrame()

/** Where a flat body is in the world, and how it is turned. */
function pose(charts: Charts, o: Body, out: GpFrame) {
  const hit = project(
    charts.list[o.flat!.c],
    o.x,
    o.y,
    o.z,
    hintOf(o),
    0,
    found,
  )
  const p = hit.sample
  const high = o.y - (p.y - hit.lateral * p.ny)
  const f = frameOf(
    sampleAt(charts.base, hit.s, there),
    hit.lateral,
    high,
    frame,
  )
  const along = o.vx * p.tx + o.vz * p.tz
  const across = -(o.vx * p.nx + o.vz * p.nz)
  const vx = f.fx * along + f.rx * across + f.ux * o.vy
  const vy = f.fy * along + f.ry * across + f.uy * o.vy
  const vz = f.fz * along + f.rz * across + f.uz * o.vy
  o.vx = vx
  o.vy = vy
  o.vz = vz
  const turn = o.yaw - p.yaw
  return tilt(f, turn, 'pitch' in o ? o.pitch : 0, out)
}

/** Turns a frame about its own up, then lifts its nose. */
export function tilt(f: GpFrame, turn: number, nose: number, out: GpFrame) {
  const ct = Math.cos(turn)
  const st = Math.sin(turn)
  const cp = Math.cos(nose)
  const sp = Math.sin(nose)
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz } = f
  const ax = fx * ct + rx * st
  const ay = fy * ct + ry * st
  const az = fz * ct + rz * st
  out.x = f.x
  out.y = f.y
  out.z = f.z
  out.rx = rx * ct - fx * st
  out.ry = ry * ct - fy * st
  out.rz = rz * ct - fz * st
  out.fx = ax * cp + ux * sp
  out.fy = ay * cp + uy * sp
  out.fz = az * cp + uz * sp
  out.ux = ux * cp - ax * sp
  out.uy = uy * cp - ay * sp
  out.uz = uz * cp - az * sp
  return out
}

const body = blankFrame()

function rollUp(charts: Charts, o: Body) {
  const f = o.flat
  if (!f || f.out) return
  f.out = true
  f.x = o.x
  f.y = o.y
  f.z = o.z
  f.vx = o.vx
  f.vy = o.vy
  f.vz = o.vz
  f.yaw = o.yaw
  if ('pitch' in o) {
    f.pitch = o.pitch
    f.roll = o.roll
  }
  const p = pose(charts, o, body)
  o.x = p.x
  o.y = p.y
  o.z = p.z
  if ('pitch' in o) eulerOf(p, o)
  else o.yaw = Math.atan2(p.fx, -p.fz)
}

/** Puts everybody back into the world after a step. */
export function roll(track: GpTrack, gp: GpState) {
  open = null
  const charts = chartsOf(track)
  if (!charts) return
  for (let i = 0; i < gp.karts.length; i++) rollUp(charts, gp.karts[i])
  for (let i = 0; i < gp.projectiles.length; i++)
    if (gp.projectiles[i].live) rollUp(charts, gp.projectiles[i])
}

/** A thing that a kart leaves behind or throws is on the same road as it. */
export function share(p: GpProjectile, k: GpKart) {
  p.flat = k.flat && { ...k.flat }
}

/** Metres round a closed pipe here, or 0 where there are edges. */
export function roundOf(track: GpTrack, s: number, k: { flat?: GpFlat }) {
  const c = k.flat?.c
  if (!c) return 0
  const { base } = chartsOf(track)!
  const n = base.samples.length
  const p = base.samples[Math.floor((s / base.lapLength) * n) % n]
  return p.pipe && !p.leftShoulder ? p.leftW + p.rightW : 0
}

/** Past the top of a pipe a kart comes down on the other side. */
export function goRound(track: GpTrack, k: GpKart, hit: GpHit) {
  const round = roundOf(track, hit.s, k)
  if (!round || Math.abs(hit.lateral) <= round / 2) return round
  slip(k, hit, hit.lateral > 0 ? -round : round)
  return round
}

function slip(o: { x: number; z: number }, hit: GpHit, by: number) {
  o.x -= hit.sample.nx * by
  o.z -= hit.sample.nz * by
  hit.lateral += by
}

/**
 * Runs something that looks at what is near a kart. Close to the top of a pipe
 * it runs again with the kart on the other side of the seam.
 */
export function twice(track: GpTrack, k: GpKart, hit: GpHit, look: () => void) {
  look()
  if (!k.flat) return
  const round = roundOf(track, hit.s, k)
  if (!round || round / 2 - Math.abs(hit.lateral) > SEAM) return
  const by = hit.lateral > 0 ? -round : round
  slip(k, hit, by)
  look()
  slip(k, hit, -by)
}

/** Somebody who was taken to another copy for a moment, and how they were. */
type Lent = {
  o: Body
  by: number
  flat?: GpFlat
  at: number[]
  then: number[]
  yaw: number
  turned: number
  from: GpFrame
  to: GpFrame
}
let lent: Lent | null = null
const beside: GpHit = { ...found, sample: blankSample() }

function stationOf(charts: Charts, o: Body) {
  if ('wrapS' in o) return o.wrapS
  const { samples } = charts.base
  return samples[Math.max(0, o.i ?? 0) % samples.length].s
}

/**
 * Brings `b` to the copy of the road that `a` is on, or round the seam of a
 * pipe to its side, for as long as something happens between the two. Say
 * `handBack` afterwards.
 */
export function lend(a: Body, b: Body) {
  lent = null
  if (!open || (!a.flat && !b.flat)) return
  const ca = a.flat?.c ?? 0
  const cb = b.flat?.c ?? 0
  const s = stationOf(open, b)
  if (ca !== cb) {
    const { lapLength } = open.base
    const gap = Math.abs(stationOf(open, a) - s)
    if (Math.min(gap, lapLength - gap) > APRON - 10) return
    const at = [b.x, b.y, b.z]
    const { yaw } = b
    const flat = b.flat && { ...b.flat }
    carry(open, b, ca)
    lent = {
      o: b,
      by: 0,
      flat,
      at,
      then: [b.x, b.y, b.z],
      yaw,
      turned: b.yaw,
      // The way between the two copies where it stood.
      from: { ...frameA },
      to: { ...frameB },
    }
    return
  }
  const round = roundOf(open.base, s, b)
  if (!round) return
  const p = sampleAt(open.list[ca], s, beside.sample)
  const la = -((a.x - p.x) * p.nx + (a.z - p.z) * p.nz)
  const lb = -((b.x - p.x) * p.nx + (b.z - p.z) * p.nz)
  if (Math.abs(la - lb) < round / 2) return
  const by = la > lb ? round : -round
  slip(b, beside, by)
  lent = { ...IDLE, o: b, by }
}
const IDLE = {
  at: [],
  then: [],
  yaw: 0,
  turned: 0,
  from: blankFrame(),
  to: blankFrame(),
}

export function handBack() {
  if (!lent) return
  const { o, by, at, then, from: f, to: g } = lent
  if (by) slip(o, beside, -by)
  else {
    // Only what has changed goes back. To look its place up again could find
    // another one: the copies of a loop's two halves lie across each other.
    const back = (x: number, y: number, z: number) => {
      const a = x * g.fx + y * g.fy + z * g.fz
      const b = x * g.rx + y * g.ry + z * g.rz
      const c = x * g.ux + y * g.uy + z * g.uz
      return [
        f.fx * a + f.rx * b + f.ux * c,
        f.fy * a + f.ry * b + f.uy * c,
        f.fz * a + f.rz * b + f.uz * c,
      ]
    }
    const [dx, dy, dz] = back(o.x - then[0], o.y - then[1], o.z - then[2])
    const [vx, vy, vz] = back(o.vx, o.vy, o.vz)
    o.x = at[0] + dx
    o.y = at[1] + dy
    o.z = at[2] + dz
    o.vx = vx
    o.vy = vy
    o.vz = vz
    o.yaw = wrapPi(lent.yaw + wrapPi(o.yaw - lent.turned))
    o.flat = lent.flat
  }
  lent = null
}

const here = blankFrame()

/** What a mag road does to a kart, over and above any other road. */
export function magPull(track: GpTrack, gp: GpState, k: GpKart, hit: GpHit) {
  const ride = magOf(track, k)
  if (!ride) return
  const charts = chartsOf(track)!
  const p = sampleAt(charts.base, hit.s, there)
  const f = frameOf(p, hit.lateral, 0, here)
  const q = hit.sample
  const turn = wrapPi(k.yaw - q.yaw)
  // Up is slower and down is faster, but never as much as on a real hill.
  const climb = f.fy * Math.cos(turn) + f.ry * Math.sin(turn)
  const pull = gp.tune.gravity * (ride.weight ?? WEIGHT) * climb * DT
  if (k.mode === 'ground') {
    k.vx -= fwdX(k.yaw) * pull
    k.vz -= fwdZ(k.yaw) * pull
  }
  if (ride.pipe) {
    // Where a pipe bends, a kart that goes straight on climbs its outer wall.
    const a = p.pipe ? hit.lateral / p.pipe : 0
    const i = hit.i
    const bend = charts.right[i] * Math.cos(a) + charts.up[i] * Math.sin(a)
    const v = Math.hypot(k.vx, k.vz)
    if (k.mode === 'ground')
      k.yaw = wrapPi(k.yaw - bend * v * (1 - (ride.guide ?? 0.45)) * DT)
    // Before it opens, everybody slides down to where the road will be.
    const ahead = charts.base.samples
    const j = Math.min(Math.round(ride.s1 / 2), i + 16)
    const room = Math.min(ahead[j].leftW, ahead[j].rightW) - 2.2
    const over = Math.abs(hit.lateral) - room
    if (over > 0) {
      const least = Math.max(8, v) / ((j - i) * 2 + 2)
      const by = -Math.sign(hit.lateral) * over * least * 1.5 * DT
      k.x -= q.nx * by
      k.z -= q.nz * by
      const want = -Math.sign(hit.lateral) * Math.min(0.5, over * 0.08)
      k.yaw = wrapPi(k.yaw + (want - turn) * 0.05)
    }
  }
  // Nobody turns round here, and nobody is left standing.
  if (Math.abs(turn) > MOST && k.mode !== 'spin')
    k.yaw = wrapPi(k.yaw - (turn - Math.sign(turn) * MOST) * 0.14)
  const along = k.vx * q.tx + k.vz * q.tz
  const least = (ride.least ?? LEAST) * (k.mode === 'spin' ? 0.5 : 1)
  if (along < least) {
    // A push from behind, over and above whatever the brake takes.
    const brake = driveBrake[k.seat] ? gp.tune.brakeDecel : 0
    const push = Math.min(least - along, (24 + brake) * DT)
    k.vx += q.tx * push
    k.vz += q.tz * push
  }
}

/** A kart that jumps inside a pipe stays below its middle. */
export function magLid(track: GpTrack, k: GpKart, hit: GpHit) {
  const ride = magOf(track, k)
  if (!ride?.pipe || ride.out) return
  const lid = hit.sample.y + ride.pipe * 0.8
  if (k.y <= lid) return
  k.y = lid
  k.vy = Math.min(k.vy, 0)
}

/**
 * A place in the world on any road: `up` metres above its surface there, with
 * the ways that are forward, right and up.
 */
export function place(
  track: GpTrack,
  s: number,
  lateral: number,
  up = 0,
  out: GpFrame = blankFrame(),
) {
  const base = chartsOf(track)?.base ?? track
  const p = sampleAt(base, s, there)
  if (p.mag) return frameOf(p, lateral, up, out)
  const q = at(base, s, lateral)
  frameOf(p, lateral, 0, out)
  out.x = q.x
  out.y = q.y + up
  out.z = q.z
  return out
}

export type MagSpot = {
  s: number
  lat: number
  up: number
  /** Turned from the way of the road, to the right, and nose up. */
  turn: number
  nose: number
}

const seek = blankFrame()
const nose = blankFrame()

/** Where on a mag road something in the world is. `s` is about where. */
export function locate(
  track: GpTrack,
  o: { x: number; y: number; z: number; yaw?: number; pitch?: number },
  s: number,
  out: MagSpot = { s: 0, lat: 0, up: 0, turn: 0, nose: 0 },
) {
  const base = chartsOf(track)?.base ?? track
  let at = s
  for (let k = 0; k < 4; k++) {
    const p = sampleAt(base, at, there)
    const { pipe } = p
    p.pipe = undefined
    const f = frameOf(p, 0, 0, seek)
    const x = o.x - f.x
    const y = o.y - f.y
    const z = o.z - f.z
    const along = x * f.fx + y * f.fy + z * f.fz
    const a = x * f.rx + y * f.ry + z * f.rz
    const b = x * f.ux + y * f.uy + z * f.uz
    out.s = at
    out.lat = a
    out.up = b
    if (pipe) {
      const r = Math.abs(pipe)
      const down = pipe > 0 ? r - b : r + b
      out.lat = r * Math.atan2(a, down)
      out.up = pipe > 0 ? r - Math.hypot(a, down) : Math.hypot(a, down) - r
    }
    if (Math.abs(along) < 0.02) break
    // Bends squeeze stations together on their inner side.
    at += along * 0.8
  }
  if (o.yaw !== undefined) {
    const f = place(track, out.s, out.lat, 0, nose)
    const p = o.pitch ?? 0
    const x = Math.sin(o.yaw) * Math.cos(p)
    const y = Math.sin(p)
    const z = -Math.cos(o.yaw) * Math.cos(p)
    const a = x * f.fx + y * f.fy + z * f.fz
    const b = x * f.rx + y * f.ry + z * f.rz
    const c = x * f.ux + y * f.uy + z * f.uz
    out.turn = Math.atan2(b, a)
    out.nose = Math.asin(Math.max(-1, Math.min(1, c)))
  }
  return out
}

/** Moves a pose from a flat copy to its place in the world. For the views. */
export function raisePose<
  P extends { x: number; y: number; z: number; yaw: number; s: number },
>(track: GpTrack, c: number, p: P): P & { pitch: number; roll: number } {
  const charts = chartsOf(track)!
  const i = Math.round((p.s / track.lapLength) * track.samples.length)
  const hit = project(charts.list[c], p.x, p.y, p.z, i, 0, found)
  const q = hit.sample
  const high = p.y - (q.y - hit.lateral * q.ny)
  const f = frameOf(
    sampleAt(charts.base, hit.s, there),
    hit.lateral,
    high,
    frame,
  )
  const o = tilt(f, p.yaw - q.yaw, 0, body)
  const turn = eulerOf(o, { yaw: 0, pitch: 0, roll: 0 })
  return {
    ...p,
    x: o.x,
    y: o.y,
    z: o.z,
    yaw: turn.yaw,
    pitch: turn.pitch,
    roll: turn.roll,
  }
}

/**
 * Every hazard where it stands in the world, for the views. On a mag road that
 * needs the flat copy: a boulder falls toward the road there, not toward the
 * ground.
 */
export function worldPoses(
  track: GpTrack,
  ...rest: [tick: number, on: boolean, lap: number, klass?: GpClass]
): GpHazardPose[] {
  const poses = hazardPoseLap(track, ...rest)
  const charts = chartsOf(track)
  if (!charts) return poses
  let out = poses
  charts.rides.forEach((r, k) => {
    const mine = (p: { s: number }) => p.s >= r.s0 && p.s < r.s1
    if (!track.hazards.some(mine)) return
    const flat = hazardPoseLap(charts.list[k + 1], ...rest)
    if (out === poses) out = poses.slice()
    track.hazards.forEach((h, i) => {
      if (mine(h)) out[i] = raisePose(track, k + 1, flat[i])
    })
  })
  return out
}
