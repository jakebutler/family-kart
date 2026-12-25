import type * as T from 'three'
import type { ArenaDef, Portal } from '../../battle'
import { carry } from '../../battle/drive'
import { floorAt, rimGap, roofAt, sight, type Space } from '../../battle/space'
import type { GpKart, GpTune } from '../../gp/types'
import { HORIZON } from '../gp/chase'
import { clamp } from '../gp/mesh'

/** The lens behind one kart in an arena. */
export type LensState = {
  ready: boolean
  yaw: number
  /** How fast it is turning, in radians a second. */
  swing: number
  x: number
  y: number
  z: number
  /** Part of the usual distance that there is room for. */
  room: number
  /** How far it leans out of a corner to look round it. */
  peek: number
  low: number
  dip: number
  fov: number
  shake: number
  /** Smoothed climb of the kart. */
  slope: number
  /** How much steeper than usual it looks down, in radians. */
  tilt: number
  /** How far a roof or a floor keeps it from where it wants to be. */
  duck: number
  /** Was it looking through a portal a moment ago? */
  door: boolean
  /** How far it looks aside, to somebody whom its driver aims at. */
  aside: number
}

export const blankLens = (): LensState => ({
  ready: false,
  yaw: 0,
  swing: 0,
  x: 0,
  y: 0,
  z: 0,
  room: 1,
  peek: 0,
  low: 0,
  dip: 0,
  fov: 62,
  shake: 0,
  slope: 0,
  tilt: 0,
  duck: 0,
  door: false,
  aside: 0,
})

function wrapPi(a: number) {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

/** Metres that a lens keeps from walls. */
const NEAR = 0.45

/** How far a lens stands behind its kart, how high over it, and what it sees. */
const BACK = 6.7
const HIGH = 3.4
const FOV = 65
/**
 * How firmly it turns after its kart. It takes up a turn softly and comes out
 * of it softly, for karts here swing round within a second. And it never lags
 * so far behind that the way ahead leaves the picture.
 */
const FIRM = 10
const LAG = 0.6
/** How far below the middle of the picture a kart may be, in radians. */
const LOW = 0.46
/** The most that it looks aside, and how much of the way to somebody. */
const ASIDE = 0.15
const PART = 0.4

/** How far a lens may rise over its kart when there is a wall at its back. */
const TILTS = [0, 0.24, 0.42, -0.17, -0.3]
/** Under a roof it may only stoop. */
const STOOPS = [0, -0.17, -0.3]

/** Is there a cat flap between two places? Then the lens goes through too. */
function flapBetween(
  space: Space,
  room: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
) {
  for (const i of space.flapsIn[room]) {
    const f = space.def.flaps[i]
    if (f.look !== 'flap') continue
    const [nx, nz] = [Math.sin(f.yaw), -Math.cos(f.yaw)]
    const a = (ax - f.x) * nx + (az - f.z) * nz
    const b = (bx - f.x) * nx + (bz - f.z) * nz
    if (a * b >= 0) continue
    const u = a / (a - b)
    const across =
      (ax + (bx - ax) * u - f.x) * -nz + (az + (bz - az) * u - f.z) * nx
    if (Math.abs(across) < f.w / 2 - 0.2) return true
  }
  return false
}

/** The rim of a room seen from inside: 0 to 1 along a line. */
export function rimSight(
  def: ArenaDef,
  room: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
) {
  const r = def.rooms[room]
  if (rimGap(r, bx, bz) >= NEAR) return 1
  let lo = 0
  let hi = 1
  for (let i = 0; i < 9; i++) {
    const m = (lo + hi) / 2
    if (rimGap(r, ax + (bx - ax) * m, az + (bz - az) * m) >= NEAR) lo = m
    else hi = m
  }
  return lo
}

/** How far a lens gets, 0 to 1. A kart may start right beside a wall. */
function clearTo(
  space: Space,
  room: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
) {
  const free = sight(space, room, ax, ay, az, bx, by, bz, 0.3, false)
  if (free > 0.12) return free
  return sight(space, room, ax, ay, az, bx, by, bz, 0.02, false)
}

const body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0 }

/** The portal of this room that a line goes out through, and how far along. */
function doorway(
  def: ArenaDef,
  room: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
) {
  for (let i = 0; i < def.portals.length; i++) {
    const p = def.portals[i]
    if (p.room !== room) continue
    const [nx, nz] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
    const da = (ax - p.x) * nx + (az - p.z) * nz
    const db = (bx - p.x) * nx + (bz - p.z) * nz
    if (da < -0.05 || db >= 0) continue
    const t = Math.max(0, da) / (Math.max(0, da) - db)
    const across =
      (ax + (bx - ax) * t - p.x) * -nz + (az + (bz - az) * t - p.z) * nx
    const y = ay + (by - ay) * t - p.y
    if (Math.abs(across) < p.w / 2 - 0.1 && y < p.h - 0.1) return { i, t }
  }
  return null
}

/** Carries what the lens remembers to the other side of a portal. */
export function carryLens(st: LensState, from: Portal, to: Portal) {
  Object.assign(body, { x: st.x, y: st.y, z: st.z, yaw: st.yaw, vx: 0, vz: 0 })
  carry(from, to, body)
  Object.assign(st, { x: body.x, y: body.y, z: body.z, yaw: body.yaw })
}

/**
 * The chase view in an arena. It keeps behind its kart, far enough to see much
 * of the ground and of the others. With a wall at its
 * back it rises and looks down, before it comes any closer. It ducks under
 * what is overhead, and leans to the inside of a corner to look round it. Right
 * after a portal the lens is still
 * on the near side of it. It is then set up as if the wall were not there, and
 * the index of that portal is returned, or else -1.
 */
export function frameLens(
  cam: T.PerspectiveCamera,
  k: GpKart,
  tune: GpTune,
  st: LensState,
  dt: number,
  aspect: number,
  reduced: boolean,
  t: number,
  space: Space,
  room: number,
  /** 1 at the start of a countdown, 0 when it is over. */
  intro = 0,
  /** Whom its driver aims at: the lens looks a little that way. */
  aim: { x: number; z: number } | null = null,
) {
  const v = Math.hypot(k.vx, k.vz)
  const u = Math.min(1, v / Math.max(6, k.stats.speed))
  if (!st.ready || Math.hypot(k.x - st.x, k.z - st.z) > 12) {
    Object.assign(st, blankLens(), {
      ready: true,
      yaw: k.yaw,
      x: k.x,
      y: k.y,
      z: k.z,
    })
  }
  const toward = (seconds: number) =>
    1 - Math.exp(-dt / Math.max(0.01, seconds))
  const spin = k.mode === 'spin'
  if (!spin) {
    const firm = reduced ? 3 * FIRM : FIRM
    const off = wrapPi(st.yaw - k.yaw)
    const push = (st.swing + firm * off) * dt
    const calm = Math.exp(-firm * dt)
    st.swing = (st.swing - firm * push) * calm
    let lag = wrapPi((off + push) * calm)
    // Quicker, but never at once: after a spin a kart may look anywhere.
    const over = Math.abs(lag) - LAG
    if (over > 0) lag -= Math.sign(lag) * over * toward(0.16)
    st.yaw = wrapPi(k.yaw + lag)
  }
  st.x += (k.x - st.x) * toward(0.05)
  st.z += (k.z - st.z) * toward(0.05)
  // Hops and kerbs do not shake the view, falls do not leave it behind.
  st.y += (k.y - st.y) * toward(Math.abs(k.y - st.y) > 1.2 ? 0.07 : 0.14)
  st.slope +=
    (clamp(k.pitch, -0.5, 0.45) * (spin ? 0 : 1) - st.slope) * toward(0.25)
  st.peek += (clamp(k.yawRate * 0.05, -0.12, 0.12) - st.peek) * toward(0.3)
  const off =
    aim && !reduced && !spin
      ? wrapPi(Math.atan2(aim.x - k.x, -(aim.z - k.z)) - st.yaw)
      : 0
  st.aside += (clamp(off * PART, -ASIDE, ASIDE) - st.aside) * toward(0.45)
  if (k.groundedTicks === 1 && !reduced) st.dip = tune.camLandDip
  st.dip *= Math.exp(-dt * 8)
  if (!reduced && spin && (k.spinLeft ?? 0) > 34) st.shake = 0.3
  st.shake = Math.max(0, st.shake - dt)

  const yaw = st.yaw + (reduced ? 0 : st.peek) + intro * intro * 2.4
  const fx = Math.sin(yaw)
  const fz = -Math.cos(yaw)
  const roof = roofAt(space, room, k.x, k.z, k.y) - k.y
  const under = roof < 3.6
  st.low += ((under ? 1 : 0) - st.low) * toward(0.12)
  // Panes that stand side by side are narrow, and a big kart fills them.
  const away = 1 + Math.max(0, Math.min(0.35, (1.2 - aspect) * 0.8))
  const dist = (BACK + 0.6 * u) * away + 4 * intro
  const high = (HIGH + 0.1 * u) * (0.4 + 0.6 * away) + 4 * intro
  const height = high + (Math.min(high, roof - 0.5) - high) * st.low
  const rise = Math.sin(st.slope) * 0.6
  const px = k.x
  const py = st.y + 1.15
  const pz = k.z
  const { def } = space
  const back = -rise * dist - st.dip
  const flat = Math.atan2(height - 1.15, dist)
  const arm = Math.hypot(height - 1.15, dist)
  /** The place behind the kart that looks down by so much more. */
  const place = (tilt: number) => {
    const wide = Math.cos(flat + tilt) * arm
    return [
      st.x - fx * wide,
      st.y + 1.15 + Math.sin(flat + tilt) * arm + back,
      st.z - fz * wide,
    ] as const
  }
  let [cx, cy, cz] = place(0)
  const stoop = under || flapBetween(space, room, px, pz, cx, cz)
  let free = clearTo(space, room, px, py, pz, cx, cy, cz)
  const door = doorway(def, room, px, py, pz, cx, cy, cz)
  const into = !!door && free >= door.t
  if (into !== st.door) {
    // Behind a portal it never tilts. It sinks to there, and rises again.
    st.duck += (place(st.tilt)[1] - cy) * st.room * (into ? 1 : -1)
    st.door = into
  }
  if (door && into) {
    // The rest of the way lies in the room that it came from.
    const p = def.portals[door.i]
    const q = def.portals[p.to]
    const { t: at } = door
    const over = (x: number, y: number, z: number) => {
      Object.assign(body, { x, y, z, vx: 0, vz: 0 })
      carry(p, q, body)
      return [body.x, body.y, body.z] as const
    }
    const [ax, ay, az] = over(
      px + (cx - px) * at,
      py + (cy - py) * at,
      pz + (cz - pz) * at,
    )
    const [bx, by, bz] = over(cx, cy, cz)
    const rest = Math.min(
      clearTo(space, q.room, ax, ay, az, bx, by, bz),
      rimSight(def, q.room, ax, az, bx, bz),
    )
    free = at + (1 - at) * rest
    st.tilt += (0 - st.tilt) * toward(0.12)
  } else {
    let best = Infinity
    let tilt = 0
    for (const more of intro > 0.3 ? [0] : stoop ? STOOPS : TILTS) {
      const [x, y, z] = place(more)
      const far = Math.min(
        more ? clearTo(space, room, px, py, pz, x, y, z) : free,
        rimSight(def, room, px, pz, x, z),
      )
      const cost = (1 - far) * arm + (more < 0 ? 0.35 - more * 3 : more * 1.7)
      if (cost >= best - 0.05) continue
      best = cost
      tilt = more
    }
    st.tilt +=
      (tilt - st.tilt) *
      toward(Math.abs(tilt) > Math.abs(st.tilt) ? 0.12 : 0.42)
    ;[cx, cy, cz] = place(st.tilt)
    free = Math.min(
      clearTo(space, room, px, py, pz, cx, cy, cz),
      rimSight(def, room, px, pz, cx, cz),
    )
  }
  // Quickly in, slowly out: a post that flits by hardly shows.
  const want = Math.max(0.42, free * 0.97)
  st.room += (want - st.room) * toward(want < st.room ? 0.055 : 0.4)
  const part = st.room
  const lift = (1 - part) * (under ? 0.25 : 0.7)
  cx = px + (cx - px) * part
  cz = pz + (cz - pz) * part
  cy = py + (cy - py) * (0.55 + 0.45 * part) + lift
  const beyond = door ? def.portals[door.i] : null
  const side =
    beyond &&
    (cx - beyond.x) * Math.sin(beyond.yaw) -
      (cz - beyond.z) * Math.cos(beyond.yaw)
  const outside = side !== null && side < 0
  let y = cy
  if (!outside) {
    // A deck that it looks over is no roof.
    const top = roofAt(space, room, cx, cz, under ? k.y + 0.8 : cy - 0.6)
    y = Math.min(cy, Math.max(top - 0.3, k.y + 1.1))
    y = Math.max(y, floorAt(space, room, cx, cz, Math.max(st.y, y - 1)) + 0.5)
  }
  st.duck += (y - cy - st.duck) * toward(y < cy + st.duck ? 0.06 : 0.12)
  cy += st.duck
  const shake = reduced ? 0 : st.shake * 0.5
  cam.position.set(
    cx + Math.sin(t * 40) * shake,
    cy + Math.cos(t * 36) * shake,
    cz,
  )
  // From high up it looks as far ahead as it can with the kart still low in
  // the picture. That way one also sees whom one drives at from there.
  const wide = Math.hypot(cx - st.x, cz - st.z)
  const over = cy - st.y - 1.2
  const down = Math.max(0.15, Math.atan2(over + 0.5, wide) - LOW)
  const look =
    Math.max(
      0.6,
      Math.min(8 * (0.45 + 0.55 * part), over / Math.tan(down) - wide),
    ) *
    (1 - 0.8 * intro)
  cam.up.set(0, 1, 0)
  const to = st.yaw + st.peek * 1.6 + st.aside
  cam.lookAt(
    st.x + Math.sin(to) * look,
    st.y + 1.2 - st.tilt * 0.5 + rise * look * 1.1,
    st.z - Math.cos(to) * look,
  )
  if (!reduced) cam.rotateZ(-clamp(k.yawRate * 0.008, -0.02, 0.02))
  let fov = FOV + 3 * u + (1 - part) * 6
  if (k.boostTicks > 0) fov += tune.camFovBoost
  if (k.starTicks > 0) fov += tune.camFovStar
  st.fov += (fov - st.fov) * toward(0.12)
  finishLens(cam, st.fov, aspect)
  return outside ? door!.i : -1
}

export function finishLens(
  cam: T.PerspectiveCamera,
  fov: number,
  aspect: number,
) {
  // Side by side panes are narrow: keep the width of the view.
  const tall =
    aspect < 1.2 ? Math.min(82, fov * (1 + (1.2 - aspect) * 0.35)) : fov
  cam.fov = tall
  cam.aspect = aspect
  cam.near = 0.1
  cam.far = HORIZON
  cam.updateProjectionMatrix()
}
