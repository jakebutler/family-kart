import type { Input } from '../contracts'
import {
  applyBoost,
  BOOST_PAD,
  cancelBoost,
  driveOpen,
  driveBrake,
  driveGas,
  driveSteer,
  driveUse,
  DT,
  fwdX,
  fwdZ,
  HZ,
  pushEvent,
  speedXZ,
  spinTurn,
  startTrick,
  stickCurve,
  tickTimers,
  turnRateAt,
  wrapPi,
} from '../gp/physics'
import type { GpHit, GpKart, GpState, GpSurface } from '../gp/types'
import type { Kart } from '../sim'
import { navOf } from './nav'
import {
  floorAt,
  groundAt,
  rimGap,
  roofAt,
  sight,
  slopeOf,
  stand,
  TALL,
  touch,
  touching,
  wayFree,
  within,
  type Space,
} from './space'
import type { BattleDriver, BattleState, Portal } from './types'

/** Level or sloping ground straight ahead, in the form that the tires read. */
const hit: GpHit = {
  i: 0,
  s: 0,
  lateral: 0,
  y: 0,
  dist: 0,
  level: 0,
  sample: {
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
    leftW: 60,
    rightW: 60,
    leftShoulder: 0,
    rightShoulder: 0,
    surface: 'road',
    wallL: 'rail',
    wallR: 'rail',
    zones: 0,
    level: 0,
    line: 0,
  },
}

/** Part of gravity that is left while a globe is shaken. */
const FLOAT = 0.13
/** How long a globe rattles, and then floats. */
export const RATTLE = Math.round(2.3 * HZ)
export const FLOATS = 5 * HZ

export function floating(st: BattleState, room: number) {
  const { shake } = st
  return shake.room === room && shake.t >= RATTLE && shake.t < RATTLE + FLOATS
}

/** Reads the controls, with a hand on the wheel for those who want one. */
export function readControls(
  s: Space,
  gp: GpState,
  k: GpKart,
  d: BattleDriver,
  input: Input | undefined,
  /** A person, and not the computer. */
  human = true,
) {
  const seat = k.seat
  let steer = stickCurve(input?.steer ?? 0)
  const brake = !!input?.brake
  const gas = !brake && (!!gp.autoGas?.[seat] || !!input?.gas)
  const help = gp.assists?.[seat] ? 1 : human ? HAND : 0
  const drives = !brake && k.mode === 'ground'
  // Children, mostly: whoever has the driving help switched on.
  const child = human && !!gp.assists?.[seat]
  tight[seat] = human && !child && drives && runsOut(s, k, d.room, steer)
  if (help && drives) {
    const foe = human && d.aim >= 0 && gp.karts.find((o) => o.seat === d.aim)
    const eager = !!k.item && k.rouletteTicks <= 0
    const off = foe && wrapPi(Math.atan2(foe.x - k.x, k.z - foe.z) - k.yaw)
    if (off && (eager || k.starTicks > 0 || k.boostTicks > 0))
      steer = towards(steer, off, help)
    if (child) steer = wayRound(s, gp, k, d.room, steer)
    // Right in front of somebody, walls do not matter.
    else if (!tight[seat] && (!foe || Math.hypot(foe.x - k.x, foe.z - k.z) > 9))
      steer = keepOff(s, k, d.room, steer, help)
  }
  driveSteer[seat] = steer
  driveBrake[seat] = brake
  driveGas[seat] = gas
  driveUse[seat] = !!input?.use
}

/** Part of the steering help that people get who have not asked for it. */
const HAND = 0.85

/** With something to use, a loose stick drifts towards who is in the sights. */
function towards(steer: number, off: number, help: number) {
  const loose = 1 - Math.abs(steer) / 0.75
  if (loose <= 0 || Math.abs(off) > 0.7) return steer
  // Whoever steers away from somebody means it.
  if (steer * off < 0 && Math.abs(steer) > 0.2) return steer
  const pull = Math.max(-0.55, Math.min(0.55, off * 1.9))
  return Math.max(-1, Math.min(1, steer + pull * loose * help))
}

/** Karts that turn back where there is no room for it at full speed. */
const tight = [false, false, false, false]
/** How a kart turns then: slower, down to so many metres a second. */
const EASY = 6.5
const SLOWS = 17
const EXTRA = 1.5

/**
 * Would a person who steers as far as it goes run into a wall on the way
 * round, and not at walking pace? Mostly they want to face somebody behind
 * them.
 */
function runsOut(s: Space, k: GpKart, room: number, steer: number) {
  const v = speedXZ(k)
  if (Math.abs(steer) < 0.8 || v < 4.5) return false
  const side = Math.sign(steer)
  const free = (radius: number) => {
    // Three chords of 40 degrees.
    const step = 2 * radius * Math.sin(0.35)
    let [x, z, yaw] = [k.x, k.z, k.yaw + side * 0.35]
    for (let i = 0; i < 3; i++) {
      if (wayFree(s, room, x, k.y, z, yaw, step) < 1) return false
      x += Math.sin(yaw) * step
      z -= Math.cos(yaw) * step
      yaw += side * 0.7
    }
    return true
  }
  return !free(v / 2.2) && free(2.2)
}

/**
 * How much of the next second is free with the stick like this, 0 to 1. The
 * wheel, the nose and the tires all lag behind, more so at speed.
 */
function bend(s: Space, gp: GpState, k: GpKart, room: number, steer: number) {
  const { tune } = gp
  const v = Math.max(4, speedXZ(k))
  const fast = Math.max(0, v - tune.turnRatePeakSpeed)
  const most =
    turnRateAt(k, v, tune) / (1 + tune.steerSpeedFalloff * fast * 0.07)
  let { yaw, yawRate: rate } = k
  let wheel = k.steerSmooth ?? 0
  let way = Math.atan2(k.vx, -k.vz)
  at.x = k.x
  at.y = k.y
  at.z = k.z
  for (let i = 0; i < STEPS; i++) {
    wheel += (steer - wheel) * 0.75
    rate += (wheel * most - rate) * 0.75
    yaw += rate * STEP
    way += wrapPi(yaw - way) * 0.55
    const { x, z } = at
    at.x += Math.sin(way) * v * STEP
    at.z -= Math.cos(way) * v * STEP
    // A portal is a way out, not a wall.
    if (portalHit(s, room, at, x, z) >= 0) return 1
    if (touching(s, room, at.x, at.z, at.y, 1.02)) return i / STEPS
    at.y = floorAt(s, room, at.x, at.z, at.y)
  }
  return 1
}
const at: Body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0 }
const STEPS = 10
const STEP = 0.1

/**
 * Children push the stick all the way over to somebody behind a wall, and see
 * the wall too late. With the driving help, the kart goes past the wall first,
 * as near to what they want as it can, and turns when there is room. Where
 * there is no way past, it slows down and turns on the spot.
 */
function wayRound(
  s: Space,
  gp: GpState,
  k: GpKart,
  room: number,
  steer: number,
) {
  if (speedXZ(k) < 3) return steer
  let best = bend(s, gp, k, room, steer)
  let found = steer
  const first = steer > 0 ? -0.25 : 0.25
  for (let i = 1; i <= 8 && best < 1; i++)
    for (const c of [steer + first * i, steer - first * i]) {
      if (best >= 1 || Math.abs(c) > 1) continue
      const free = bend(s, gp, k, room, c)
      if (free <= best + 0.08) continue
      best = free
      found = c
    }
  tight[k.seat] = best < 1
  return found
}

/** Feels for walls ahead and leans to the free side. */
function keepOff(
  s: Space,
  k: GpKart,
  room: number,
  steer: number,
  help: number,
) {
  const v = speedXZ(k)
  if (v < 3) return steer
  const far = 4 + v * 0.55
  const look = (a: number) => wayFree(s, room, k.x, k.y, k.z, k.yaw + a, far)
  const ahead = look(0)
  const left = look(-0.42)
  const right = look(0.42)
  if (ahead >= 1 && left >= 1 && right >= 1) return steer
  const need = 1 - Math.min(ahead, left, right)
  const wide = look(0.95) - look(-0.95)
  const side = right - left + wide * 0.6
  const pull = Math.max(-1, Math.min(1, side * 1.6)) * (0.35 + need)
  // Close to a wall, nobody steers into it on purpose.
  const free = 1 - 0.7 * Math.min(1, Math.abs(steer)) * Math.min(1, ahead * 1.2)
  return Math.max(-1, Math.min(1, steer + pull * free * help))
}

/** Holds a kart off everything solid. Returns true if it could not. */
function holdOff(
  s: Space,
  gp: GpState,
  k: GpKart,
  d: BattleDriver,
  tick: number,
  answer: boolean,
) {
  const tune = gp.tune
  const r = tune.kartRadius
  for (let pass = 0; pass < 4; pass++) {
    if (!touching(s, d.room, k.x, k.z, k.y, r)) return false
    const { nx, nz, depth, on } = touch
    k.x += nx * depth
    k.z += nz * depth
    if (!answer) continue
    const b = on >= 0 ? s.blocks[on] : null
    const into = -(k.vx * nx + k.vz * nz)
    const loud = (kind: 'wall' | 'scrape' | 'bump') => {
      if (tick - d.thud > 10) pushEvent(gp, tick, kind, k.seat, into, on)
      d.thud = tick
    }
    if (b?.bumper && into > 0.5) {
      k.vx += nx * (into + b.bumper)
      k.vz += nz * (into + b.bumper)
      pushEvent(gp, tick, 'bump', k.seat, -1, on)
      continue
    }
    if (pass > 0 || d.stuck > SWING) {
      // In a corner, nothing but a way out matters.
      if (into > 0) {
        k.vx += nx * into
        k.vz += nz * into
      }
      continue
    }
    // Which way along the wall? The one that it faces, or else steers to.
    let tx = -nz
    let tz = nx
    const face = tx * fwdX(k.yaw) + tz * fwdZ(k.yaw)
    const right = tx * Math.cos(k.yaw) + tz * Math.sin(k.yaw)
    const lean = driveSteer[k.seat]
    let wrong =
      Math.abs(face) > 0.12 || Math.abs(lean) < 0.05
        ? face < 0
        : right * lean < 0
    // Head on, without a wish: to where there is more room.
    if (Math.abs(face) < 0.4 && Math.abs(lean) < 0.25)
      wrong = roomy(s, k, d.room, tx, tz) < roomy(s, k, d.room, -tx, -tz)
    if (wrong) {
      tx = -tx
      tz = -tz
    }
    let along = k.vx * tx + k.vz * tz
    let out = -into
    const speed = speedXZ(k)
    // Along the wall, and a little off it.
    const want = Math.atan2(tx + nx * 0.16, -(tz + nz * 0.16))
    if (into > 0.2) {
      const impact = Math.min(1, into / Math.max(6, speed))
      out = into * tune.wallRestitution
      let loss = tune.wallSpeedLoss * impact
      if (into < 4) loss *= 0.28
      loss *= 1 - 0.04 * (k.stats.mass - 1)
      if (gp.wallSoft?.[k.seat]) loss *= tune.wallSoftMul
      along *= 1 - loss
      along *= tune.wallSlideKeep + (1 - tune.wallSlideKeep) * (1 - impact)
      // A wall turns a kart and never stops it.
      if (driveGas[k.seat] && k.mode === 'ground') {
        along = Math.max(along, Math.min(speed, k.stats.speed) * GLANCE)
        d.glance = want
        d.glanceT = TURNS
      }
      k.vx = tx * along + nx * out
      k.vz = tz * along + nz * out
      if (along > -0.4 && k.mode === 'ground')
        k.yaw = wrapPi(
          k.yaw + wrapPi(want - k.yaw) * tune.wallAlign * (0.4 + 0.6 * impact),
        )
      if (into > 4) loud('wall')
      else if (into > 1.15) loud('scrape')
    } else if (out < 0) {
      k.vx = tx * along
      k.vz = tz * along
    }
    if (speedXZ(k) < 2.4 && driveGas[k.seat] && k.mode === 'ground') {
      k.vx = tx * 5.8
      k.vz = tz * 5.8
      k.yaw = wrapPi(k.yaw + wrapPi(want - k.yaw) * 0.35)
    }
  }
  return touching(s, d.room, k.x, k.z, k.y, r) && touch.depth > 0.35
}

/** Part of its speed that a kart keeps that drives straight at a wall. */
const GLANCE = 0.68
/** Ticks that a wall takes to turn it. */
const TURNS = 16

/** How far it is free along a wall, up to 9 m. */
function roomy(s: Space, k: GpKart, room: number, tx: number, tz: number) {
  const [x, z] = [k.x + tx * 9, k.z + tz * 9]
  const y = k.y + 0.7
  const t = sight(s, room, k.x, y, k.z, x, y, z, 0.5, false)
  return t + Math.min(0, rimGap(s.def.rooms[room], x, z)) / 9
}

/** Ticks without getting anywhere before a kart is helped round. */
const SWING = 26
/** Half the width that a way out needs. */
const WIDE = 1.03
/** And before it is lifted out of there. */
const HOPELESS = 210

/** The nearest place with room on all sides becomes the one to go back to. */
function nearOpen(s: Space, k: GpKart, d: BattleDriver) {
  const nav = navOf(s.def)
  let gap = Infinity
  for (let i = 0; i < nav.n; i++) {
    if (nav.room[i] !== d.room || nav.tight[i] || nav.shut[i]) continue
    const far =
      Math.hypot(nav.x[i] - k.x, nav.z[i] - k.z) + Math.abs(nav.y[i] - k.y) * 3
    if (far >= gap) continue
    gap = far
    d.safeX = nav.x[i]
    d.safeY = nav.y[i]
    d.safeZ = nav.z[i]
  }
}

/** Swings a kart towards open ground that gets nowhere by itself. */
function freeUp(s: Space, k: GpKart, d: BattleDriver) {
  const tries = driveGas[k.seat] || driveBrake[k.seat]
  if (!tries || Math.hypot(k.x - d.fromX, k.z - d.fromZ) > 1.6) {
    d.fromX = k.x
    d.fromZ = k.z
    d.stuck = 0
    return
  }
  if (driveGas[k.seat] && (k.mode === 'ground' || k.airTicks > 90)) d.stuck++
  if (d.stuck <= SWING) return
  // The way that is free the furthest, rather one that it nearly faces.
  let best = -1
  let yaw = k.yaw
  const room = s.def.rooms[d.room]
  const y = k.y + 0.7
  for (let i = 0; i < 16; i++) {
    const a = k.yaw + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 8
    const fx = fwdX(a)
    const fz = fwdZ(a)
    let free = 1
    for (let side = -1; side <= 1; side++) {
      // As wide as the kart, which stands right beside the wall.
      const x = k.x - fz * side * 0.75
      const z = k.z + fx * side * 0.75
      const ex = x + fx * 7
      const ez = z + fz * 7
      free = Math.min(
        free,
        sight(s, d.room, x, y, z, ex, y, ez, 0, false),
        1 + Math.min(0, rimGap(room, ex, ez)) / 7,
      )
    }
    // A gap that lets light through, but no kart, is no way out.
    for (const far of [1.1, 2.2])
      if (touching(s, d.room, k.x + fx * far, k.z + fz * far, k.y, WIDE))
        free = Math.min(free, far / 14)
    free -= i * 0.012
    if (free > best) {
      best = free
      yaw = a
    }
  }
  const off = wrapPi(yaw - k.yaw)
  k.yaw = wrapPi(k.yaw + Math.max(-0.11, Math.min(0.11, off)))
  k.yawRate = 0
  if (Math.abs(off) < 0.25) {
    k.vx = fwdX(k.yaw) * 5
    k.vz = fwdZ(k.yaw) * 5
  }
}

/** Turns a vector by `a` clockwise from above. */
export const turned = { x: 0, z: 0 }
export function turn(x: number, z: number, a: number) {
  const c = Math.cos(a)
  const s = Math.sin(a)
  turned.x = x * c - z * s
  turned.z = x * s + z * c
}

/** How much a trip from one portal to the other turns whoever makes it. */
export function portalTurn(from: Portal, to: Portal) {
  return wrapPi(to.yaw - from.yaw + Math.PI)
}

type Body = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  yaw: number
}

/** The portal that a step from (px, pz) went into, or -1. */
export function portalHit(
  s: Space,
  room: number,
  b: Body,
  px: number,
  pz: number,
) {
  const list = s.def.portals
  for (let i = 0; i < list.length; i++) {
    const p = list[i]
    if (p.room !== room) continue
    const nx = fwdX(p.yaw)
    const nz = fwdZ(p.yaw)
    const now = (b.x - p.x) * nx + (b.z - p.z) * nz
    const was = (px - p.x) * nx + (pz - p.z) * nz
    if (now > 0 || was < 0 || now === was) continue
    const across = (b.x - p.x) * -nz + (b.z - p.z) * nx
    if (Math.abs(across) > p.w / 2) continue
    if (b.y < p.y - 0.6 || b.y > p.y + p.h) continue
    return i
  }
  return -1
}

/** Carries anything over to the other side, with all its motion. */
export function carry(from: Portal, to: Portal, b: Body) {
  const a = portalTurn(from, to)
  turn(b.x - from.x, b.z - from.z, a)
  b.x = to.x + turned.x
  b.z = to.z + turned.z
  b.y += to.y - from.y
  turn(b.vx, b.vz, a)
  b.vx = turned.x
  b.vz = turned.z
  b.yaw = wrapPi(b.yaw + a)
  return a
}

function surfaceUnder(s: Space, room: number, k: GpKart, on: number) {
  let found: GpSurface = (on >= 0 && s.blocks[on].surface) || 'road'
  if (on < 0) found = s.def.rooms[room].surface
  for (const p of s.def.patches)
    if (p.surface && k.y < p.y + 1 && on < 0 && within(p, k.x, k.z))
      found = p.surface
  return found
}

/** Puts a kart that went wrong back where all was well. */
export function putBack(
  gp: GpState,
  k: GpKart,
  d: BattleDriver,
  legacy: Kart,
  tick: number,
) {
  k.x = d.safeX
  k.y = d.safeY + 1.2
  k.z = d.safeZ
  k.yaw = d.safeYaw
  k.vx = k.vy = k.vz = k.yawRate = 0
  k.mode = 'air'
  k.airTicks = 0
  k.invulnTicks = Math.max(k.invulnTicks, 90)
  d.stuck = 0
  legacy.resets++
  pushEvent(gp, tick, 'rescue', k.seat)
}

/** Brake and steer: a kart swings round on the spot, to face somebody. */
const SPOT = 2.3
function swing(s: Space, k: GpKart, room: number, steer: number) {
  const v = speedXZ(k)
  k.yaw = wrapPi(k.yaw + steer * SPOT * Math.max(0, 1 - v / 16) * DT)
  const [fx, fz] = [fwdX(k.yaw), fwdZ(k.yaw)]
  const vf = k.vx * fx + k.vz * fz
  // It does not back away meanwhile, unless there is something in front.
  if (vf > 0.6) return
  const [x, z] = [k.x + fx * 3, k.z + fz * 3]
  const y = k.y + 0.7
  if (sight(s, room, k.x, y, k.z, x, y, z, 0.6, false) < 1) return
  k.vx += fx * (0.6 - vf)
  k.vz += fz * (0.6 - vf)
}

/** One step of one kart: controls, motion, ground, walls and portals. */
export function stepKart(
  s: Space,
  st: BattleState,
  gp: GpState,
  k: GpKart,
  d: BattleDriver,
  legacy: Kart,
  tick: number,
) {
  const tune = gp.tune
  const seat = k.seat
  const { def } = s
  const px = k.x
  const pz = k.z
  tickTimers(k)
  if (d.portalCool > 0) d.portalCool--
  if (driveBrake[seat] && k.starTicks <= 0) cancelBoost(k)

  if (k.mode === 'spin') {
    k.spinLeft = (k.spinLeft ?? 0) - 1
    k.yaw = wrapPi(k.yaw + spinTurn(k))
    k.vx *= 0.96
    k.vz *= 0.96
    if (k.spinLeft <= 0) k.mode = 'air'
  }
  const free = k.mode !== 'spin'
  const drives = free && k.rocket !== 1
  const gas = drives && driveGas[seat]
  const brake = drives && driveBrake[seat]
  const light = floating(st, d.room)

  const b = d.on >= 0 ? s.blocks[d.on] : null
  const grounded = k.mode === 'ground'
  const sm = hit.sample
  sm.tx = fwdX(k.yaw)
  sm.tz = fwdZ(k.yaw)
  sm.yaw = k.yaw
  sm.ty = grounded ? slope(s, d.room, k, d.on) : 0
  sm.surface = k.surface === 'water' ? 'road' : k.surface
  const swept =
    d.glanceT > 0 && grounded && gas ? speedXZ(k) : ((d.glanceT = 0), 0)
  if (swept) {
    d.glanceT--
    // Whoever steers the other way on purpose may.
    const off = wrapPi(d.glance - k.yaw)
    if (off * driveSteer[seat] < 0 && Math.abs(driveSteer[seat]) > 0.6)
      d.glanceT = 0
    else k.yaw = wrapPi(k.yaw + off * 0.2)
  }
  if (free) {
    const steer = driveOpen(
      gp,
      k,
      hit,
      drives ? driveSteer[seat] : 0,
      gas,
      brake,
    )
    legacy.turn += (steer - legacy.turn) * 0.28
    if (grounded && brake && Math.abs(steer) > 0.35) swing(s, k, d.room, steer)
    if (grounded && tight[seat] && drives) {
      k.yaw = wrapPi(k.yaw + steer * EXTRA * DT)
      const v = speedXZ(k)
      const slow = v > EASY ? Math.max(EASY, v - SLOWS * DT) / v : 1
      k.vx *= slow
      k.vz *= slow
    }
  } else legacy.turn *= 0.8
  if (swept > 1) {
    // The tires do not eat up the speed that the wall has left.
    const v = speedXZ(k)
    const keep = v > 0.1 && v < swept ? (swept / v) * 0.995 : 1
    k.vx *= keep
    k.vz *= keep
  }
  k.skid = grounded && brake && speedXZ(k) > 7

  if (!grounded && light) {
    // Afloat, a kart still goes where it points, only lazily.
    const fx = fwdX(k.yaw)
    const fz = fwdZ(k.yaw)
    const vf = k.vx * fx + k.vz * fz
    k.vx += (fx * vf - k.vx) * 2.4 * DT
    k.vz += (fz * vf - k.vz) * 2.4 * DT
  }

  k.x += k.vx * DT
  k.z += k.vz * DT
  if (grounded) ride(s, k, d.room, b)

  // Up and down.
  const was = d.on
  const g = tune.gravity * (light ? FLOAT : 1)
  let ground = floorAt(s, d.room, k.x, k.z, k.y)
  let on = stand.on
  if (k.mode === 'ground') {
    const rise = slope(s, d.room, k, on) * speedXZ(k)
    const arc = k.y + k.vy * DT - g * DT * DT
    const left = was >= 0 && was !== on ? s.blocks[was] : null
    if (left?.kick && k.y > ground + 0.3 && speedXZ(k) > 5) {
      // Off the end of a jump ramp, not off its side.
      const up = Math.cos(k.yaw - left.yaw)
      if (up > 0.5) {
        k.vy = left.kick * Math.min(1, speedXZ(k) / 12) * up
        startTrick(gp, k, tick)
      }
    }
    if (light) k.vy = Math.max(k.vy, 2.6)
    if (
      light ||
      (arc > ground + 0.03 && (k.y - ground > 0.4 || speedXZ(k) > 6))
    ) {
      k.mode = 'air'
      k.y = Math.max(ground, k.y + k.vy * DT)
      k.airTicks = 0
      k.groundedTicks = 0
    } else {
      k.y = ground
      k.vy = rise
      k.groundedTicks++
      k.airTicks = 0
    }
  } else {
    k.vy -= g * DT
    if (light) k.vy *= 0.992
    k.y += k.vy * DT
    k.airTicks++
    const roof = roofAt(s, d.room, k.x, k.z, k.y) - TALL
    if (k.y > roof && roof > ground) {
      k.y = roof
      k.vy = Math.min(0, k.vy)
    }
    ground = floorAt(s, d.room, k.x, k.z, k.y)
    on = stand.on
    const cat = on >= 0 && s.blocks[on].springy
    if (cat && k.y <= ground + 0.15 && k.vy < 1) {
      // She is as soft as a trampoline.
      k.y = ground + 0.05
      k.vy = cat
      k.mode = 'air'
      if (speedXZ(k) < 7) {
        k.vx += fwdX(k.yaw) * 5
        k.vz += fwdZ(k.yaw) * 5
      }
      st.cat.stir += 0.34
      pushEvent(gp, tick, 'spring', seat, -1)
      startTrick(gp, k, tick)
    } else if (k.y <= ground + 0.06) {
      const rise = slope(s, d.room, k, on) * speedXZ(k)
      if (k.mode !== 'air') {
        k.y = ground
        k.vy = 0
      } else if (k.vy <= 0.6 + Math.max(0, rise)) {
        const drop = -k.vy
        k.y = ground
        k.vy = rise
        k.mode = 'ground'
        k.groundedTicks = 1
        k.airTicks = 0
        pushEvent(gp, tick, 'land', seat, drop > 9 ? 1 : 0, drop)
      }
    }
  }
  d.on = k.y <= ground + 0.4 ? on : -1

  if (d.on >= 0 && !s.blocks[d.on].drive && k.mode === 'ground') {
    // Nobody perches on a wall: slip off its nearer side.
    const top = s.blocks[d.on]
    if (touching(s, d.room, k.x, k.z, top.y0, 0.1)) {
      k.x += touch.nx * 3.4 * DT
      k.z += touch.nz * 3.4 * DT
    }
  }

  // Straight through, before the rim behind it can stop anybody.
  if (d.portalCool <= 0) {
    const i = portalHit(s, d.room, k, px, pz)
    if (i >= 0 && st.dark[def.portals[def.portals[i].to].room] < DARK_WARN) {
      const from = def.portals[i]
      const to = def.portals[from.to]
      const a = carry(from, to, k)
      d.safeYaw = wrapPi(d.safeYaw + a)
      d.room = to.room
      d.trips++
      d.portalCool = 14
      d.on = -1
      pushEvent(gp, tick, 'portal', seat, i, from.to)
    }
  }

  const squeezed = holdOff(s, gp, k, d, tick, true)
  freeUp(s, k, d)
  k.surface = surfaceUnder(s, d.room, k, d.on)
  if (k.mode === 'ground') {
    const ty = slope(s, d.room, k, d.on)
    k.pitch += (Math.atan(ty) - k.pitch) * 0.22
    k.roll += (bankOf(s, d.room, k, d.on) + k.yawRate * 0.1 - k.roll) * 0.18
  } else {
    k.pitch += (Math.max(-0.4, Math.min(0.3, k.vy * 0.03)) - k.pitch) * 0.08
    k.roll *= 0.95
  }

  const lost =
    !Number.isFinite(k.x + k.y + k.z + k.vx + k.vy + k.vz + k.yaw) ||
    k.y < def.rooms[d.room].y - 6 ||
    rimGap(def.rooms[d.room], k.x, k.z) < -1.5
  if (!lost && d.stuck > HOPELESS) nearOpen(s, k, d)
  if (lost || d.stuck > HOPELESS || (squeezed && ++d.stuck > 40))
    putBack(gp, k, d, legacy, tick)
  else if (
    k.mode === 'ground' &&
    !squeezed &&
    k.groundedTicks > 20 &&
    (d.on < 0 || s.blocks[d.on].drive) &&
    tick % 12 === 0
  ) {
    d.safeX = k.x
    d.safeY = k.y
    d.safeZ = k.z
    d.safeYaw = k.yaw
  }
}

/** Ticks of warning before a globe goes dark. */
export const DARK_WARN = 5 * HZ

function slope(s: Space, room: number, k: GpKart, on: number) {
  if (on >= 0) return slopeOf(s.blocks[on], k.yaw)
  const r = s.def.rooms[room]
  if (!r.mounds.length) return 0
  const fx = fwdX(k.yaw) * 0.6
  const fz = fwdZ(k.yaw) * 0.6
  return (
    (groundAt(r, k.x + fx, k.z + fz) - groundAt(r, k.x - fx, k.z - fz)) / 1.2
  )
}

function bankOf(s: Space, room: number, k: GpKart, on: number) {
  if (on >= 0) return Math.atan(slopeOf(s.blocks[on], k.yaw + Math.PI / 2)) * -1
  const r = s.def.rooms[room]
  if (!r.mounds.length) return 0
  const rx = Math.cos(k.yaw) * 0.6
  const rz = Math.sin(k.yaw) * 0.6
  return -Math.atan(
    (groundAt(r, k.x + rx, k.z + rz) - groundAt(r, k.x - rx, k.z - rz)) / 1.2,
  )
}

/** Moving ground takes along whoever stands on it. */
function ride(
  s: Space,
  k: GpKart,
  room: number,
  b: Space['blocks'][number] | null,
) {
  void room
  if (b?.spin) {
    const a = b.spin * DT
    turn(k.x - b.x, k.z - b.z, a)
    k.x = b.x + turned.x
    k.z = b.z + turned.z
    k.yaw = wrapPi(k.yaw + a)
    return
  }
  for (const p of s.def.patches)
    if (p.flow && Math.abs(k.y - p.y) < 1 && within(p, k.x, k.z)) {
      k.x += p.flow[0] * DT
      k.z += p.flow[1] * DT
    }
}

/** Boost pads and springs. */
export function takePads(
  s: Space,
  gp: GpState,
  k: GpKart,
  d: BattleDriver,
  tick: number,
) {
  if (k.mode !== 'ground') return
  const { pads, springs } = s.def
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i]
    const dx = k.x - p.x
    const dz = k.z - p.z
    if (Math.abs(k.y - p.y) > 0.9) continue
    const c = Math.cos(p.yaw)
    const q = Math.sin(p.yaw)
    if (Math.abs(dx * c + dz * q) > p.hw || Math.abs(dx * q - dz * c) > p.hl)
      continue
    const full = Math.round(gp.tune.padBoostSec * HZ)
    const fresh = k.boostSrc !== BOOST_PAD || k.boostTicks < full - 3
    applyBoost(k, full, gp.tune.padBoostMul, BOOST_PAD)
    if (fresh) pushEvent(gp, tick, 'pad', k.seat, i)
  }
  for (let i = 0; i < springs.length; i++) {
    const p = springs[i]
    const dx = p.x - k.x
    const dz = p.z - k.z
    if (Math.abs(k.y - p.y) > 0.9 || Math.hypot(dx, dz) > p.r) continue
    k.vy = p.vy
    k.mode = 'air'
    k.airTicks = 0
    if (p.to) {
      // Just as fast as it takes to come down there.
      const t = (2 * p.vy) / gp.tune.gravity
      k.vx = (p.to[0] - k.x) / t
      k.vz = (p.to[1] - k.z) / t
    }
    d.on = -1
    pushEvent(gp, tick, 'spring', k.seat, i)
    startTrick(gp, k, tick)
  }
}

/** Once more off the walls, after others have pushed. */
export function settle(
  s: Space,
  gp: GpState,
  k: GpKart,
  d: BattleDriver,
  tick: number,
) {
  holdOff(s, gp, k, d, tick, false)
}
