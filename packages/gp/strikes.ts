import { hazardContact, type GpHazardContact } from './hazards'
import {
  applyBoost,
  BOOST_STUNT,
  DT,
  fwdX,
  fwdZ,
  hitOf,
  HZ,
  kartRadius,
  popBubble,
  pushEvent,
  speedXZ,
  spare,
  spared,
  wedged,
  spinTicksFor,
  startShock,
  startSpin,
  startTrick,
} from './physics'
import { onLap, stationGap } from './track'
import type { GpHazardPose, GpKart, GpState, GpTrack } from './types'

/** What the first number of a `stunt` event says. The second is the hazard. */
export const STUNT = { launch: 1, spring: 2, escort: 3, under: 4 } as const

const STUNT_SEC = 0.75
const STUNT_MUL = 1.2
/** One stunt pays at most this often. */
const STUNT_REST = 90
/** Metres of kart above its wheels. */
const KART_TALL = 1.5
/** Fastest that a rolling body shoves a kart aside, in metres per tick. */
const SHOVE = 0.3

/** A short boost for something bold. Needs no button. */
export function stunt(
  gp: GpState,
  k: GpKart,
  kind: number,
  hazard: number,
  tick: number,
) {
  if ((k.stuntTicks ?? 0) > 0) return
  k.stuntTicks = STUNT_REST
  applyBoost(k, Math.round(STUNT_SEC * HZ), STUNT_MUL, BOOST_STUNT)
  pushEvent(gp, tick, 'stunt', k.seat, kind, hazard)
}

/** Neither the floor above nor a part of the road that passes close by. */
export function sameStretch(track: GpTrack, k: GpKart, p: GpHazardPose) {
  return stationGap(track, k.wrapS, p.s) < p.halfLength + p.radius + 30
}

/** Is the kart on the stretch that a wind or a patch of road covers? */
function onStretch(track: GpTrack, k: GpKart, p: GpHazardPose) {
  if (stationGap(track, k.wrapS, p.s) > p.halfLength) return false
  return Math.abs(hitOf(k.seat).lateral - p.lateral) <= p.radius
}

/** Carries a kart along, whatever its tires do. */
export function blow(track: GpTrack, k: GpKart, p: GpHazardPose) {
  if (k.starTicks > 0 || !onStretch(track, k, p)) return
  const road = track.samples[k.projI]
  if (k.y < road.y - 12 || k.y > road.y + p.height) return
  k.x += (road.tx * p.vAlong - road.nx * p.vLat) * DT
  k.z += (road.tz * p.vAlong - road.nz * p.vLat) * DT
}

export function overZone(track: GpTrack, k: GpKart, p: GpHazardPose) {
  return k.mode === 'ground' && k.starTicks <= 0 && onStretch(track, k, p)
}

function damp(k: GpKart, keep: number) {
  k.vx *= keep
  k.vz *= keep
}

/** Turns a head-on hit into a slide past, so that nobody is left standing. */
function glance(k: GpKart, nx: number, nz: number) {
  const into = k.vx * nx + k.vz * nz
  if (into >= 0) return
  k.vx -= nx * into
  k.vz -= nz * into
  const least = Math.min(9, -into * 0.6)
  if (speedXZ(k) >= least) return
  const { sample, lateral } = hitOf(k.seat)
  let way = -k.vx * nz + k.vz * nx
  if (Math.abs(way) < 0.5) way = lateral * (-sample.nx * -nz + -sample.nz * nx)
  // Along the obstacle, but never back down the road.
  const go = way < 0 ? -1 : 1
  k.vx = -nz * go * least
  k.vz = nx * go * least
  if (k.vx * sample.tx + k.vz * sample.tz < -1) {
    k.vx = -k.vx
    k.vz = -k.vz
  }
}

/** Slides a kart to the side of something that rolls down the road. */
function shoveAside(k: GpKart, p: GpHazardPose, deep: number) {
  const { sample, lateral } = hitOf(k.seat)
  const rx = -sample.nx
  const rz = -sample.nz
  let way = (k.x - p.x) * rx + (k.z - p.z) * rz < 0 ? -1 : 1
  // Not into a wall: go round the other side.
  const room = way < 0 ? lateral + sample.leftW : sample.rightW - lateral
  if (room < 1.6) way = -way
  const step = Math.min(SHOVE, deep) * way
  k.x += rx * step
  k.z += rz * step
  return way
}

/** Speeds along the road and to its right. */
function onRoad(k: GpKart) {
  const sm = hitOf(k.seat).sample
  const f = Math.hypot(sm.tx, sm.tz) || 1
  const r = Math.hypot(sm.nx, sm.nz) || 1
  const fx = sm.tx / f
  const fz = sm.tz / f
  const rx = -sm.nx / r
  const rz = -sm.nz / r
  return {
    vf: k.vx * fx + k.vz * fz,
    vr: k.vx * rx + k.vz * rz,
    /** To the right, of something that points along (x, z). */
    right: (x: number, z: number) => x * rx + z * rz,
    ahead: (x: number, z: number) => x * fx + z * fz,
    go(vf: number, vr: number) {
      k.vx = fx * vf + rx * vr
      k.vz = fz * vf + rz * vr
    },
  }
}

const reachOf: GpHazardContact = { hit: false, nx: 0, nz: 1, overlap: 0 }

/**
 * A flipper throws a kart on down the road and over to the other side, also one
 * that runs into it while it draws back. While it rests it lies along the road
 * and leads karts past its tip.
 */
export function flip(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  p: GpHazardPose,
  tick: number,
) {
  if (!onLap(track.hazards[p.id], gp.leaderLap || 1)) return
  if (!sameStretch(track, k, p)) return
  if (k.y > p.y + p.height || k.y < p.y - 2) return
  const active = p.active
  const live = active || p.warn > 0.35
  p.active = true
  const c = hazardContact(p, k.x, k.z, kartRadius(k, gp.tune), reachOf)
  p.active = active
  if (!c.hit) return
  const road = onRoad(k)
  const over = (track.hazards[p.id].side ?? -1) < 0 ? 1 : -1
  if (!live) {
    const { sample } = hitOf(k.seat)
    const by = Math.min(0.34, c.overlap + 0.02) * over
    k.x -= sample.nx * by
    k.z -= sample.nz * by
    road.go(road.vf * 0.998, over * Math.max(4, road.vr * over))
    return
  }
  if (k.mode === 'air' && k.vy > 0) return
  const hard = p.power
  road.go(Math.max(road.vf, hard), road.vr * 0.25 + over * hard * 0.2)
  k.vy = Math.max(k.vy, 0) + 5.6
  k.y += k.vy * DT
  k.mode = 'air'
  k.airTicks = 0
  k.groundedTicks = 0
  k.launched = 1
  startTrick(gp, k, tick)
  applyBoost(k, Math.round(0.8 * HZ), 1.3, BOOST_STUNT)
  pushEvent(gp, tick, 'flipper', k.seat, hard, p.id)
}

/** A bumper kicks a kart off, but always on along the road. */
function kick(
  gp: GpState,
  k: GpKart,
  p: GpHazardPose,
  c: GpHazardContact,
  tick: number,
) {
  k.x += c.nx * (c.overlap + 0.04)
  k.z += c.nz * (c.overlap + 0.04)
  const into = k.vx * c.nx + k.vz * c.nz
  const road = onRoad(k)
  if (k.kickedBy === p.id && tick - k.kickedAt! < 12) {
    // Still on its way round it.
    const { sample } = hitOf(k.seat)
    const by = Math.sign(road.vr) * 0.16
    k.x -= sample.nx * by
    k.z -= sample.nz * by
    return
  }
  k.kickedBy = p.id
  k.kickedAt = tick
  const hard = p.power + Math.max(0, -into) * 0.75
  const was = road.vf
  let vf = was + road.ahead(c.nx, c.nz) * (hard - Math.min(0, into))
  let vr = road.vr + road.right(c.nx, c.nz) * (hard - Math.min(0, into))
  // Never back, and never to a stop: what is lost forward goes sideways.
  const least = Math.max(9, was * 0.62)
  if (vf < least) {
    const { lateral, sample } = hitOf(k.seat)
    let way = road.right(c.nx, c.nz)
    if (Math.abs(way) < 0.25)
      way = lateral > (sample.rightW - sample.leftW) / 2 ? -1 : 1
    vr = Math.sign(way) * Math.max(Math.abs(vr), hard)
    vf = least
  }
  const most = 17
  road.go(vf, Math.max(-most, Math.min(most, vr)))
  applyBoost(k, 26, 1.14, BOOST_STUNT)
  pushEvent(gp, tick, 'bumper', k.seat, hard, p.id)
}

/** Everything that the kinds in mobs.ts can do to one kart. */
export function strike(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  p: GpHazardPose,
  tick: number,
) {
  if (p.kind === 'wind' || p.kind === 'zone' || p.kind === 'flipper') return
  if (!sameStretch(track, k, p)) return
  const r = kartRadius(k, gp.tune)
  if (p.draft > 0 && k.y < p.y + p.height + 4 && k.y > p.y - 9) {
    if (hazardContact(p, k.x, k.z, r + p.draft).hit) {
      if (k.boostSrc !== BOOST_STUNT) stunt(gp, k, STUNT.escort, p.id, tick)
      applyBoost(k, 10, p.power, BOOST_STUNT)
    }
  }
  if (p.fx === 'none') return
  const full = p.radius
  const ball = p.kind === 'roll' || p.kind === 'drop'
  let above = p.y > k.y + KART_TALL
  if (ball) {
    // A ball is narrower at the height of a kart than at its middle.
    const mid = p.y + full
    const near = Math.max(k.y + 0.2, Math.min(k.y + KART_TALL, mid))
    const dy = mid - near
    // A kart on a raised lane passes over a ball on the road below.
    if (dy <= -full) return
    if (dy < full) p.radius = Math.sqrt(full * full - dy * dy)
    else above = true
  }
  const contact = hazardContact(p, k.x, k.z, r)
  p.radius = full
  if (!contact.hit || k.y > p.y + p.height) return
  if (above) {
    // Ducking through under a bouncing ball is a stunt of its own.
    if (p.kind === 'roll' && p.y < k.y + 9 && k.mode === 'ground')
      stunt(gp, k, STUNT.under, p.id, tick)
    return
  }

  if (p.fx === 'kick') {
    kick(gp, k, p, contact, tick)
    return
  }
  if (p.fx === 'launch') {
    if (k.mode !== 'ground' && k.mode !== 'swim') return
    if (p.kind === 'spring' && k.mode !== 'ground') return
    k.vy = Math.max(k.vy, p.power)
    k.y += k.vy * DT
    k.mode = 'air'
    k.airTicks = 0
    k.groundedTicks = 0
    k.launched = 1
    startTrick(gp, k, tick)
    const kind = p.kind === 'spring' ? STUNT.spring : STUNT.launch
    k.stuntTicks = 0
    stunt(gp, k, kind, p.id, tick)
    return
  }
  if (wedged(k, p.id)) return
  const rolls = ball || Math.abs(p.vAlong) > 0.5
  let way = 0
  if (p.fx === 'bump' || p.fx === 'spin') {
    if (rolls) way = shoveAside(k, p, contact.overlap)
    else {
      k.x += contact.nx * (contact.overlap + 0.04)
      k.z += contact.nz * (contact.overlap + 0.04)
      glance(k, contact.nx, contact.nz)
    }
  }
  if (k.invulnTicks > 0 || k.starTicks > 0) return
  if (p.fx === 'snatch') {
    if ((k.rollTicks ?? 0) > 0 || popBubble(gp, k, tick)) return
    k.coins = Math.max(0, k.coins - 2)
    if (k.mode === 'glide') k.vy -= 3
    k.invulnTicks = 70
    pushEvent(gp, tick, 'snatch', k.seat, k.coins, p.id)
    return
  }
  if (p.fx === 'push') {
    // Along with whatever is moving, or straight off it.
    const road = hitOf(k.seat).sample
    let dx = road.tx * p.vAlong - road.nx * p.vLat
    let dz = road.tz * p.vAlong - road.nz * p.vLat
    const d = Math.hypot(dx, dz)
    dx = d > 0.5 ? dx / d : contact.nx
    dz = d > 0.5 ? dz / d : contact.nz
    k.vx += dx * (p.power || 6)
    k.vz += dz * (p.power || 6)
    k.invulnTicks = 24
    pushEvent(gp, tick, 'bump', k.seat, k.seat, p.id)
    return
  }
  if (spared(k, p.id)) return
  spare(k, p.id)
  if (popBubble(gp, k, tick)) return
  pushEvent(gp, tick, 'crash', k.seat, contact.overlap, p.id)
  const knock = gp.tune.hazardKnock * (p.fx === 'spin' ? 1 : 0.35)
  if (p.fx === 'spin') startSpin(gp, k, spinTicksFor(gp), tick)
  else {
    startShock(k, gp.tune)
    if (p.fx === 'slow') damp(k, 0.85)
    k.invulnTicks = Math.max(k.invulnTicks, 48)
  }
  if (p.fx === 'slow') return
  if (way) {
    const road = hitOf(k.seat).sample
    k.vx -= road.nx * way * knock
    k.vz -= road.nz * way * knock
  } else {
    k.vx += contact.nx * knock
    k.vz += contact.nz * knock
  }
  // Never leave a kart standing: this is a nudge, not a stop.
  if (speedXZ(k) < 5 && p.fx === 'bump' && way) {
    k.vx += fwdX(k.yaw) * 4
    k.vz += fwdZ(k.yaw) * 4
  }
}
