import { gravityAt } from './rides/gravity'
import { isTrough, slopeOf } from './rides/trough'
import {
  applyBoost,
  BOOST_STUNT,
  DT,
  HZ,
  kartRadius,
  pushEvent,
  speedXZ,
} from './physics'
import { at, groundHeight, onLap, project, type GpAtPose } from './track'
import type {
  GpGoal,
  GpGoalState,
  GpHit,
  GpKart,
  GpLoose,
  GpLooseState,
  GpSample,
  GpState,
  GpTrack,
} from './types'

/**
 * Loose balls that karts push, bump and shoot, and goals to shoot them into.
 * Balls are part of the race: every one is simulated by the host, hashed, and
 * sent to phones. They never stop a kart, because small children would hang
 * there; they fly off instead.
 */

const R = 1.1
/** Share of its speed that a ball loses in a second of rolling. */
const ROLL_DRAG = 0.42
const HOP = 0.62
const WALL = 0.78
/** A shot leaves this much faster than the kart came at the ball. */
const SHOT = 1.55
const LEAST = 5
const TOP = 46
/** Who touched it last gets the goal for so long. */
const MINE = 9 * HZ
const NET = Math.round(1.7 * HZ)
/** A ball that left its place and was forgotten comes back after this. */
const BORED = 14 * HZ
const DROP = 9
/** One that missed and rolls about behind the goal comes back sooner. */
const SPENT = 3 * HZ
export const KEEPER_R = 0.95
export const KEEPER_OUT = 1.3

/** Balls and goals as a course writes them: the numbers are given out here. */
export function looseBalls(balls: readonly Omit<GpLoose, 'id'>[]): GpLoose[] {
  return balls.map((b, id) => ({ id, ...b }))
}
export function goalsOf(goals: readonly Omit<GpGoal, 'id'>[]): GpGoal[] {
  return goals.map((g, id) => ({ id, ...g }))
}

const spot: GpAtPose = {
  x: 0,
  y: 0,
  z: 0,
  tx: 0,
  ty: 0,
  tz: -1,
  yaw: 0,
  pitch: 0,
  bank: 0,
  leftW: 8,
  rightW: 8,
  i: 0,
  level: 0,
}

const hit: GpHit = {
  i: 0,
  s: 0,
  lateral: 0,
  y: 0,
  dist: 0,
  level: 0,
  sample: {} as GpSample,
}

export const looseR = (d: GpLoose) => d.r ?? R

/** Puts a ball where it belongs: at rest, or falling onto its spot. */
function place(track: GpTrack, d: GpLoose, b: GpLooseState, up: number) {
  const p = at(track, d.s, d.lateral, spot)
  b.x = p.x
  b.z = p.z
  b.y = p.y + looseR(d) + up
  b.vx = b.vy = b.vz = 0
  b.i = p.i
  b.last = -1
  b.age = 0
  b.net = 0
}

export function initLoose(track: GpTrack): {
  balls?: GpLooseState[]
  goals?: GpGoalState[]
} {
  if (!track.balls?.length && !track.goals?.length) return {}
  const balls = (track.balls ?? []).map((d) => {
    const b: GpLooseState = {
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      i: 0,
      last: -1,
      age: 0,
      net: 0,
      live: true,
    }
    place(track, d, b, 0)
    return b
  })
  const goals = (track.goals ?? []).map((g) => ({
    lat: g.lateral,
    dive: 0,
    n: 0,
  }))
  return { balls, goals }
}

/** Speeds along the road and to its right. */
const way = { fx: 0, fz: -1, rx: 1, rz: 0, vf: 0, vr: 0 }
function frame(sm: GpSample, vx: number, vz: number) {
  const f = Math.hypot(sm.tx, sm.tz) || 1
  const r = Math.hypot(sm.nx, sm.nz) || 1
  way.fx = sm.tx / f
  way.fz = sm.tz / f
  way.rx = -sm.nx / r
  way.rz = -sm.nz / r
  way.vf = vx * way.fx + vz * way.fz
  way.vr = vx * way.rx + vz * way.rz
}
function turnTo(b: GpLooseState, vf: number, vr: number) {
  b.vx = way.fx * vf + way.rx * vr
  b.vz = way.fz * vf + way.rz * vr
}

function shiftTo(b: GpLooseState, sm: GpSample, ds: number, dl: number) {
  b.x += way.fx * ds - sm.nx * dl
  b.z += way.fz * ds - sm.nz * dl
}

/** Whoever is nearest hears what happens to a ball that nobody touched. */
function witness(gp: GpState, b: GpLooseState) {
  let near = Infinity
  let seat = 0
  for (const k of gp.karts) {
    const d = Math.hypot(k.x - b.x, k.z - b.z)
    if (d >= near) continue
    near = d
    seat = k.seat
  }
  return seat
}

function thud(gp: GpState, tick: number, hard: number, id: number) {
  if (hard > 5)
    pushEvent(gp, tick, 'thud', witness(gp, gp.balls![id]), hard, id)
}

/** Metres that the pen of a ball reaches to either side of its spot. */
const PEN = 40

function roll(
  track: GpTrack,
  gp: GpState,
  d: GpLoose,
  b: GpLooseState,
  id: number,
  tick: number,
) {
  const r = looseR(d)
  const x0 = b.x
  const z0 = b.z
  project(track, x0, b.y, z0, b.i, 0, hit)
  const before = hit.s
  const g = gp.tune.gravity * gravityAt(track, hit.s, tick, gp.leaderLap)
  let ground = groundHeight(track, hit, b.y - r) + r
  const rests = b.y <= ground + 0.05 && b.vy <= 0.5
  if (rests) {
    const sm = hit.sample
    frame(sm, b.vx, b.vz)
    const up = sm.ty / (Math.hypot(sm.tx, sm.tz) || 1)
    let across = -sm.ny / (Math.hypot(sm.nx, sm.nz) || 1)
    if (isTrough(sm)) across += slopeOf(sm, hit.lateral)
    // A little friction, so that a ball lies still on a road that is not level.
    const pull = (v: number) => (Math.abs(v) < 0.03 ? 0 : v)
    let vf = way.vf - pull(up) * g * 0.7 * DT
    let vr = way.vr - pull(across) * g * 0.7 * DT
    const v = Math.hypot(vf, vr)
    const keep =
      v < 0.4 ? 0.9 : Math.max(0, 1 - ROLL_DRAG * DT - 0.6 * (DT / v))
    vf *= keep
    vr *= keep
    turnTo(b, vf, vr)
  } else b.vy -= g * DT
  const v = Math.hypot(b.vx, b.vz)
  if (v > TOP) {
    b.vx *= TOP / v
    b.vz *= TOP / v
  }
  b.x += b.vx * DT
  b.y += b.vy * DT
  b.z += b.vz * DT

  project(track, b.x, b.y, b.z, b.i, 0, hit)
  b.i = hit.i
  const sm = hit.sample
  frame(sm, b.vx, b.vz)
  // Sides of the road, then the two ends of its pen.
  const lo = -(sm.leftW + sm.leftShoulder) + r
  const hi = sm.rightW + sm.rightShoulder - r
  const lat = Math.max(lo, Math.min(hi, hit.lateral))
  if (lat !== hit.lateral) {
    const out = hit.lateral < lo ? -way.vr : way.vr
    shiftTo(b, sm, 0, lat - hit.lateral)
    hit.lateral = lat
    if (out > 0) {
      turnTo(b, way.vf * 0.95, -way.vr * WALL)
      thud(gp, tick, out, id)
    }
  }
  const s0 = d.s0 ?? d.s - PEN
  const s1 = d.s1 ?? d.s + PEN
  if (!b.net) {
    goalLine(track, gp, d, b, id, before, tick)
    const past = hit.s < s0 ? s0 - hit.s : hit.s > s1 ? s1 - hit.s : 0
    if (past) {
      frame(sm, b.vx, b.vz)
      shiftTo(b, sm, past, 0)
      if (way.vf * past < 0) {
        thud(gp, tick, Math.abs(way.vf), id)
        turnTo(b, -way.vf * 0.6, way.vr)
      }
    }
  }
  rebound(track, gp, b, r, id, tick)

  ground = groundHeight(track, hit, b.y - r) + r
  if (b.y > ground) return
  const slope = (b.vx * sm.tx + b.vz * sm.tz) * sm.ty
  const fell = slope - b.vy
  b.y = ground
  if (fell > 2.4) {
    b.vy = slope + fell * HOP
    thud(gp, tick, fell, id)
  } else b.vy = slope
}

/** Off road splitters and everything else that stands still. */
function rebound(
  track: GpTrack,
  gp: GpState,
  b: GpLooseState,
  r: number,
  id: number,
  tick: number,
) {
  for (const q of track.blocks) {
    if (q.top !== undefined && b.y - r > q.top) continue
    const ds = hit.s - Math.max(q.s0, Math.min(q.s1, hit.s))
    const dl = hit.lateral - Math.max(q.lat0, Math.min(q.lat1, hit.lateral))
    const away = Math.hypot(ds, dl)
    if (away >= r) continue
    const sm = hit.sample
    frame(sm, b.vx, b.vz)
    // Inside it: out by the nearer side.
    let nf = away ? ds / away : 0
    let nr = away ? dl / away : 0
    let push = r - away
    if (!away) {
      const right = hit.lateral > (q.lat0 + q.lat1) / 2
      nr = right ? 1 : -1
      push = r + (right ? q.lat1 - hit.lateral : hit.lateral - q.lat0)
    }
    shiftTo(b, sm, nf * push, nr * push)
    const into = way.vf * nf + way.vr * nr
    if (into >= 0) continue
    turnTo(b, way.vf - nf * into * 1.75, way.vr - nr * into * 1.75)
    thud(gp, tick, -into, id)
  }
}

function dirOf(g: GpGoal) {
  return g.dir ?? 1
}

/** The keeper stands a little in front of the line. */
export function keeperS(g: GpGoal) {
  return g.s - dirOf(g) * KEEPER_OUT
}

function goalLine(
  track: GpTrack,
  gp: GpState,
  d: GpLoose,
  b: GpLooseState,
  id: number,
  before: number,
  tick: number,
) {
  const goals = track.goals
  if (!goals || !gp.goals) return
  const r = looseR(d)
  const sm = hit.sample
  for (let i = 0; i < goals.length; i++) {
    const g = goals[i]
    if (!onLap(g, gp.leaderLap)) continue
    const dir = dirOf(g)
    const off = hit.lateral - g.lateral
    const half = g.wide / 2
    const low = b.y - r - (sm.y - hit.lateral * sm.ny)
    if (low > (g.tall ?? 3)) continue
    const state = gp.goals[i]
    if (g.keeper && state.dive >= 0) {
      const ds = (hit.s - keeperS(g)) * dir
      const reach = r * 0.7 + KEEPER_R * 0.75
      const dl = hit.lateral - state.lat
      frame(sm, b.vx, b.vz)
      if (
        Math.abs(ds) < reach &&
        ds < 0.4 &&
        Math.abs(dl) < reach &&
        way.vf * dir > 1 &&
        low < 2.4
      ) {
        // Caught it with both arms, and cannot believe it either.
        turnTo(b, -way.vf * 0.55 - dir * 4, dl * 5 + way.vr * 0.4)
        b.vy = 5
        state.dive = -80
        const by = b.last < 0 ? witness(gp, b) : b.last
        pushEvent(gp, tick, 'save', by, i, id)
        return
      }
    }
    const was = (before - g.s) * dir
    const now = (hit.s - g.s) * dir
    if (was > 0 || now <= 0 || now > 3 || Math.abs(off) > half + r * 0.6)
      continue
    frame(sm, b.vx, b.vz)
    if (Math.abs(off) > half - r * 0.35) {
      // Off the post, and more likely in than out.
      const side = off < 0 ? -1 : 1
      const hard = Math.abs(way.vf)
      shiftTo(b, sm, -dir * (now + 0.1), 0)
      turnTo(b, -way.vf * 0.6, -side * Math.max(3, hard * 0.35))
      b.vy = Math.max(b.vy, 3)
      pushEvent(gp, tick, 'post', witness(gp, b), hard, i)
      return
    }
    b.net = NET
    const by = b.last
    if (by < 0) return
    state.n++
    pushEvent(gp, tick, 'goal', by, i, id)
    for (const k of gp.karts) {
      if (k.seat !== by) continue
      k.coins = Math.min(10, k.coins + (g.coins ?? 3))
      applyBoost(k, Math.round((g.boost ?? 1.6) * HZ), 1.3, BOOST_STUNT)
    }
    return
  }
}

/** In the net it slows down, hangs a moment, and is thrown back in. */
function inNet(b: GpLooseState, track: GpTrack, d: GpLoose) {
  b.net--
  b.vx *= 0.9
  b.vz *= 0.9
  if (b.net <= 0) place(track, d, b, DROP)
}

function shoot(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  d: GpLoose,
  b: GpLooseState,
  id: number,
  tick: number,
) {
  const r = looseR(d)
  const reach = r + kartRadius(k, gp.tune)
  const dx = b.x - k.x
  const dz = b.z - k.z
  const flat = Math.hypot(dx, dz)
  if (flat > reach) return
  const low = b.y - r - k.y
  if (low > 1.6 || low < -r * 2) return
  let nx = flat ? dx / flat : Math.sin(k.yaw)
  let nz = flat ? dz / flat : -Math.cos(k.yaw)
  b.x += nx * (reach - flat + 0.02)
  b.z += nz * (reach - flat + 0.02)
  const closing = (k.vx - b.vx) * nx + (k.vz - b.vz) * nz
  if (closing <= 0) return
  // It goes where the kart goes as much as where the kart touched it.
  const fast = speedXZ(k)
  if (fast > 2) {
    nx = nx * 0.55 + (k.vx / fast) * 0.45
    nz = nz * 0.55 + (k.vz / fast) * 0.45
    const n = Math.hypot(nx, nz) || 1
    nx /= n
    nz /= n
  }
  const goal = aim(track, gp, b, id, nx, nz)
  if (goal) {
    // A shot that is nearly right bends towards the nearest part of the goal.
    const tx = Math.cos(spot.yaw)
    const tz = Math.sin(spot.yaw)
    let gx = spot.x - b.x
    let gz = spot.z - b.z
    const deep = gx * tz - gz * tx || 1
    const go = nx * tz - nz * tx || 1
    const across = (nx * deep) / go - gx
    const wild = (nz * deep) / go - gz
    const room = Math.max(0, goal.wide / 2 - r - 0.4)
    const by = Math.max(-room, Math.min(room, across * tx + wild * tz))
    gx += tx * by
    gz += tz * by
    const far = Math.hypot(gx, gz) || 1
    const fair = (nx * gx + nz * gz) / far
    if (fair > 0.3) {
      const help = gp.assists?.[k.seat] ? 0.95 : 0.88
      nx += (gx / far - nx) * help
      nz += (gz / far - nz) * help
      const n = Math.hypot(nx, nz) || 1
      nx /= n
      nz /= n
    }
  }
  const light = 1 / Math.max(0.3, d.mass ?? 1)
  const go = Math.max(LEAST, closing * SHOT) * Math.min(1.25, Math.sqrt(light))
  b.vx += nx * go
  b.vz += nz * go
  if (closing > 3)
    b.vy = Math.max(b.vy, Math.min(9, 1.2 + closing * 0.2) * (d.loft ?? 1))
  b.last = k.seat
  b.age = 0
  // The kart hardly feels it.
  const lost = Math.min(0.05, closing * 0.003) * (d.mass ?? 1)
  k.vx *= 1 - lost
  k.vz *= 1 - lost
  if (closing > 2.5) pushEvent(gp, tick, 'kick', k.seat, closing, id)
}

/**
 * The goal that a shot this way comes nearest to: writes its middle into
 * `spot`.
 */
function aim(
  track: GpTrack,
  gp: GpState,
  b: GpLooseState,
  id: number,
  nx: number,
  nz: number,
) {
  const goals = track.goals
  if (!goals) return null
  const s = track.samples[b.i].s
  let best: GpGoal | null = null
  let fair = -1
  for (let i = 0; i < goals.length; i++) {
    const g = goals[i]
    if (g.balls && !g.balls.includes(id)) continue
    if (!onLap(g, gp.leaderLap)) continue
    const ds = (g.s - s) * dirOf(g)
    if (ds < 2 || ds > 70) continue
    at(track, g.s, g.lateral, spot)
    const gx = spot.x - b.x
    const gz = spot.z - b.z
    const straight = (nx * gx + nz * gz) / (Math.hypot(gx, gz) || 1)
    if (straight <= fair) continue
    fair = straight
    best = g
  }
  if (best) at(track, best.s, best.lateral, spot)
  return best
}

/** Is this ball past every goal that it could still go into? */
function beyond(track: GpTrack, gp: GpState, b: GpLooseState) {
  const goals = track.goals
  if (!goals?.length) return false
  const s = track.samples[b.i].s
  return goals.every((g) => !onLap(g, gp.leaderLap) || (g.s - s) * dirOf(g) < 1)
}

function meetEach(gp: GpState, defs: readonly GpLoose[], tick: number) {
  const balls = gp.balls!
  for (let i = 0; i < balls.length; i++) {
    const a = balls[i]
    if (!a.live || a.net) continue
    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j]
      if (!b.live || b.net) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dz = b.z - a.z
      const reach = looseR(defs[i]) + looseR(defs[j])
      const d = Math.hypot(dx, dy, dz)
      if (d >= reach || d < 1e-4) continue
      const nx = dx / d
      const ny = dy / d
      const nz = dz / d
      const ma = defs[i].mass ?? 1
      const mb = defs[j].mass ?? 1
      const sum = ma + mb
      const deep = reach - d
      a.x -= (nx * deep * mb) / sum
      a.z -= (nz * deep * mb) / sum
      b.x += (nx * deep * ma) / sum
      b.z += (nz * deep * ma) / sum
      const closing =
        (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + (a.vz - b.vz) * nz
      if (closing <= 0) continue
      const j1 = (1.9 * closing) / sum
      a.vx -= nx * j1 * mb
      a.vy -= ny * j1 * mb
      a.vz -= nz * j1 * mb
      b.vx += nx * j1 * ma
      b.vy += ny * j1 * ma
      b.vz += nz * j1 * ma
      if (a.last < 0) a.last = b.last
      else if (b.last < 0) b.last = a.last
      thud(gp, tick, closing, i)
    }
  }
}

/** Steps sideways to where the ball will cross, but no faster than it can. */
function stepKeepers(track: GpTrack, gp: GpState, tick: number) {
  const goals = track.goals ?? []
  for (let i = 0; i < goals.length; i++) {
    const g = goals[i]
    if (!g.keeper) continue
    const state = gp.goals![i]
    if (state.dive < 0) {
      state.dive++
      continue
    }
    const dir = dirOf(g)
    const line = keeperS(g)
    let near = 22
    // Nothing to do: to and fro, watching.
    let want = g.lateral + Math.sin(tick / 55 + i) * g.wide * 0.22
    for (let n = 0; n < gp.balls!.length; n++) {
      const b = gp.balls![n]
      if (!b.live || b.net) continue
      const sm = track.samples[b.i]
      const ds = (line - sm.s) * dir
      if (ds < 0 || ds > near) continue
      frame(sm, b.vx, b.vz)
      if (way.vf * dir < 2) continue
      near = ds
      const lat = -((b.x - sm.x) * sm.nx + (b.z - sm.z) * sm.nz)
      want = lat + (way.vr * ds) / Math.max(4, way.vf * dir)
    }
    const edge = Math.max(0, g.wide / 2 - KEEPER_R)
    want = Math.max(g.lateral - edge, Math.min(g.lateral + edge, want))
    const pace = (g.pace ?? 2.3) * (gp.klass === 'picnic' ? 0.7 : 1)
    const step = Math.max(-pace, Math.min(pace, (want - state.lat) * 5)) * DT
    state.lat += step
    state.dive = near < 9 && Math.abs(want - state.lat) > 0.5 ? 1 : 0
  }
}

export function stepLoose(
  track: GpTrack,
  gp: GpState,
  tick: number,
  parked: readonly boolean[],
) {
  const balls = gp.balls
  const defs = track.balls
  if (!balls || !defs) return
  stepKeepers(track, gp, tick)
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i]
    const d = defs[i]
    const live = onLap(d, Math.max(1, gp.leaderLap))
    if (live !== b.live) {
      b.live = live
      place(track, d, b, live && gp.leaderLap > 1 ? DROP : 0)
    }
    if (!live) continue
    b.age++
    if (b.net) inNet(b, track, d)
    else if (b.last >= 0 && b.age > MINE) b.last = -1
    roll(track, gp, d, b, i, tick)
    if (b.net) continue
    const home = at(track, d.s, d.lateral, spot)
    const away = Math.hypot(b.x - home.x, b.z - home.z)
    const lost = !Number.isFinite(b.x + b.y + b.z) || b.y < home.y - 40
    const idle = Math.hypot(b.vx, b.vz) < 9 ? b.age : 0
    const spent = idle > SPENT && beyond(track, gp, b)
    if (lost || spent || (b.age > BORED && away > 4))
      place(track, d, b, lost ? DROP : 6)
    for (const k of gp.karts) {
      if (k.mode === 'rescue' || k.flat || parked[k.seat]) continue
      if (Math.abs(k.x - b.x) > 6 || Math.abs(k.z - b.z) > 6) continue
      shoot(track, gp, k, d, b, i, tick)
    }
  }
  meetEach(gp, defs, tick)
}

/**
 * Where a computer driver should aim to send a ball into its goal, as a
 * lateral, or null. `s` and `lat` are the driver's own.
 */
export function ballLane(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  lat: number,
  reach = 40,
) {
  const balls = gp.balls
  if (!balls || !track.balls) return null
  let best: number | null = null
  let near = reach
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i]
    if (!b.live || b.net) continue
    const sm = track.samples[b.i]
    const ds = sm.s - k.wrapS
    if (ds < 1 || ds > near) continue
    const bl = -((b.x - sm.x) * sm.nx + (b.z - sm.z) * sm.nz)
    if (Math.abs(bl - lat) > 1.5 + ds * 0.35) continue
    const g = aim(track, gp, b, i, b.x - k.x, b.z - k.z)
    // Behind the ball, on the far side from the goal.
    let off = 0
    if (g) {
      const gap = Math.max(4, (g.s - sm.s) * dirOf(g))
      off = -Math.max(-1, Math.min(1, ((g.lateral - bl) / gap) * 1.4))
    }
    near = ds
    best = bl + off * Math.min(1, speedXZ(k) / 10)
  }
  return best
}
