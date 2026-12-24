import type { Input } from '../contracts'
import type { Race } from '../sim'
import { gpSample, GpChannel } from './hash'
import { hazardPoseLap } from './hazards'
import { ballLane } from './loose'
import { isMob } from './mobs'
import { rideAim, rideBot } from './rides'
import { chartOf, handBack, lend, roll, roundOf, unroll } from './rides/mag'
import { gpTrack } from './session'
import { mustBrake } from './corners'
import { hitOf } from './physics'
import {
  at,
  clearLane,
  ownSide,
  corridor,
  onLap,
  otherFloor,
  type GpAtPose,
  type GpCorridor,
} from './track'
import type { GpDeck, GpHazardPose, GpKart, GpState, GpTrack } from './types'

export type GpSkill = 'easy' | 'normal' | 'hard'

const pose: GpAtPose = {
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

const corr: GpCorridor = {
  left: 0,
  right: 0,
  leftShoulder: 0,
  rightShoulder: 0,
  wallL: 'rail',
  wallR: 'rail',
}

function wrapPi(a: number) {
  let x = a
  while (x > Math.PI) x -= Math.PI * 2
  while (x < -Math.PI) x += Math.PI * 2
  return x
}

function wrapS(s: number, lap: number) {
  let x = s % lap
  if (x < 0) x += lap
  return x
}

function kartOf(gp: GpState, seat: number) {
  for (let i = 0; i < gp.karts.length; i++)
    if (gp.karts[i].seat === seat) return gp.karts[i]
  return gp.karts[0]
}

function skillNoise(skill: GpSkill) {
  if (skill === 'easy') return 0.22
  if (skill === 'hard') return 0.04
  return 0.1
}

function skillLook(skill: GpSkill) {
  if (skill === 'easy') return 0.34
  if (skill === 'hard') return 0.48
  return 0.45
}

const LIFT = { easy: 0.3, normal: 0.12, hard: 0 }

function rocketChance(klass: GpState['klass']) {
  if (klass === 'picnic') return 0
  if (klass === 'rally') return 0.35
  if (klass === 'dash') return 0.9
  return 0.7
}

function rubberCap(klass: GpState['klass']) {
  if (klass === 'picnic') return 0.12
  if (klass === 'rally') return 0.08
  if (klass === 'dash') return 0.03
  return 0.05
}

function placeOf(race: Race, seat: number) {
  const gp = race.gp as GpState
  const me = kartOf(gp, seat)
  const mine = (Math.max(1, me.lap) - 1) * gp.lapLength + me.wrapS
  let place = 1
  for (let i = 0; i < gp.karts.length; i++) {
    const o = gp.karts[i]
    if (o.seat === seat) continue
    const p = (Math.max(1, o.lap) - 1) * gp.lapLength + o.wrapS
    if (p > mine || (p === mine && o.seat < seat)) place++
  }
  return place
}

function nearestOpponent(race: Race, self: GpKart, direction: 1 | -1) {
  let best = Infinity
  const fx = Math.sin(self.yaw)
  const fz = -Math.cos(self.yaw)
  const gp = race.gp as GpState
  for (let i = 0; i < gp.karts.length; i++) {
    const other = gp.karts[i]
    if (other.seat === self.seat || other.mode === 'rescue') continue
    const driver = race.karts[i]
    if (driver.finish !== null || driver.retired) continue
    lend(self, other)
    const dx = other.x - self.x
    const dz = other.z - self.z
    const { y } = other
    handBack()
    const d = Math.hypot(dx, dz)
    if (otherFloor(gp, self.wrapS, self.y, other.wrapS, y, d)) continue
    if ((dx * fx + dz * fz) * direction > 0.4) best = Math.min(best, d)
  }
  return best
}

function sampleAt(track: GpTrack, s: number) {
  const n = track.samples.length
  return track.samples[Math.floor((s / track.lapLength) * n) % n]
}

/** How far the road turns over the next `look` metres. Positive is right. */
function bendAhead(track: GpTrack, s: number, look: number) {
  const a = sampleAt(track, s)
  const b = sampleAt(track, wrapS(s + look, track.lapLength))
  return wrapPi(b.yaw - a.yaw)
}

/** One steady choice per driver, lap and fork. */
function choice(race: Race, k: GpKart, fork: number) {
  return gpSample(
    race.seed,
    k.seat,
    GpChannel.cpuRoute + fork * 31 + Math.max(1, k.lap) * 977,
  )
}

/** Distance ahead along the lap, negative when just passed. */
function aheadOf(track: GpTrack, k: GpKart, s: number) {
  let d = s - k.wrapS
  if (d < -track.lapLength / 2) d += track.lapLength
  else if (d > track.lapLength / 2) d -= track.lapLength
  return d
}

const plan = { lat: 0, brake: false }

/** Bend the lane round a hazard from mobs.ts, or towards one that helps. */
function meet(
  race: Race,
  track: GpTrack,
  k: GpKart,
  h: GpHazardPose,
  skill: GpSkill,
  ds: number,
  v: number,
) {
  const near = ds - h.halfLength
  const self = hitOf(k.seat).lateral
  const keen = skill !== 'easy' && choice(race, k, 40 + h.id) < 0.65
  if (h.kind === 'wind') {
    if (Math.abs(ds) < h.halfLength + 4) plan.lat -= h.vLat * 0.6
    return
  }
  if (h.kind === 'spring' || h.kind === 'zone') {
    if (near > 40 || ds < -h.halfLength) return
    const def = track.hazards[h.id]
    const good = h.kind === 'spring' || (def.pace ?? 1) > 1
    const off = plan.lat - h.lateral
    if (good) {
      if (keen && h.active && Math.abs(off) < 3 + near * 0.25)
        plan.lat = h.lateral
    } else if (near > 0 && Math.abs(off) < h.radius + 1.4)
      steerRound(track, h.s, h.lateral, h.radius + 1.6, 0, self)
    return
  }
  if (h.kind === 'escort' && h.draft > 0 && Math.abs(ds) < h.halfLength + 24) {
    // Tuck in beside it, or right inside a wave.
    const solid = h.fx !== 'none'
    const side = plan.lat < h.lateral ? -1 : 1
    if (keen)
      plan.lat = h.lateral + (solid ? side * (h.radius + 1.6 + h.draft / 3) : 0)
    if (!solid || keen) return
  }
  if (h.fx === 'none') return
  if (k.y > h.y + h.height + 1.5 || k.y < h.y - 3) return
  const closing = v - h.vAlong
  const reach = (skill === 'easy' ? 18 : 30) + Math.max(0, -h.vAlong) * 1.2
  const long = h.vLat === 0 && h.kind !== 'spinner' ? h.halfLength : 0
  if (closing < 1 || ds - long > reach || ds + long < 0.4) return
  // A thing that crosses lies across the road; a bar sweeps all round.
  const wide =
    h.kind === 'cross' || h.kind === 'spinner' || h.kind === 'swim'
      ? h.halfLength
      : 0
  const room = 2.1 + h.radius + wide
  const time = Math.max(0, ds - long) / Math.max(8, closing)
  const drift = h.kind === 'roll' || h.kind === 'patrol' ? 0 : h.vLat
  const there = h.lateral + drift * Math.min(time, 1.5)
  if (Math.abs(plan.lat - there) > room) return
  const behind = drift ? -Math.sign(drift) : 0
  if (steerRound(track, h.s, there, room, behind, self) || h.vAlong) return
  // Something as wide as the road: wait for it to clear.
  if (ds > 4 && ds < 7 + v * 0.75) plan.brake = v > 3
}

/** Heads for the middle of the flipper on its own side of the road. */
function seekFlipper(
  race: Race,
  track: GpTrack,
  k: GpKart,
  h: GpHazardPose,
  skill: GpSkill,
) {
  const def = track.hazards[h.id]
  const ds = aheadOf(track, k, def.s)
  if (ds > 38 || ds < -2) return
  if (!onLap(def, (race.gp as GpState).leaderLap || 1)) return
  if (hitOf(k.seat).lateral * (h.side ?? 1) < 0) return
  // The same answer for both of a pair, or it would change its mind.
  const fork = 60 + Math.round(def.s)
  if (choice(race, k, fork) > (skill === 'easy' ? 0.4 : 0.65)) return
  plan.lat = (def.lat ?? 0) - (h.side ?? 1) * (def.len ?? 5.5) * 0.6
}

/** Picks a side with room. False if the road is shut from edge to edge. */
function steerRound(
  track: GpTrack,
  s: number,
  lat: number,
  room: number,
  side: number,
  self: number,
) {
  corridor(track, s, corr)
  const left = lat - room
  const right = lat + room
  const canLeft = left > corr.left + 1
  const canRight = right < corr.right - 1
  if (!canLeft && !canRight) return false
  // Stay on the side that the kart is on already.
  const from = Math.abs(self - lat) > 1 ? self : plan.lat
  const go = side || (from >= lat ? 1 : -1)
  plan.lat = go > 0 ? (canRight ? right : left) : canLeft ? left : right
  return true
}

/** Bend the lane round whatever is in the way. */
function dodge(
  race: Race,
  track: GpTrack,
  k: GpKart,
  skill: GpSkill,
  lat: number,
  v: number,
) {
  const gp = race.gp as GpState
  plan.lat = lat
  plan.brake = false
  if (gp.hazards === false || gp.school) return
  const poses = hazardPoseLap(
    track,
    race.tick,
    true,
    gp.leaderLap || 1,
    gp.klass,
  )
  const reach = skill === 'easy' ? 18 : 30
  for (let i = 0; i < poses.length; i++) {
    const h = poses[i]
    if (h.kind === 'flipper') {
      seekFlipper(race, track, k, h, skill)
      continue
    }
    if (!h.active && !h.cue) continue
    const ds = aheadOf(track, k, h.s)
    if (isMob(h.kind)) {
      if (ds < 90 + h.halfLength && ds > -h.halfLength - 24)
        meet(race, track, k, h, skill, ds, v)
      continue
    }
    if (ds < -2 || ds > 48) continue
    if (h.kind === 'train') {
      // Stop short of the crossing, unless on the bridge above it.
      const shut = h.active || (h.gateClosure ?? 0) > 0.2
      if (shut && ds > 4 && ds < 7 + v * 0.75 && k.y < h.y + 2.5)
        plan.brake = v > 0.8
      continue
    }
    if (
      h.kind === 'stomp' ||
      h.kind === 'ranger' ||
      h.kind === 'curtain' ||
      h.kind === 'geyser'
    )
      continue
    if (h.kind === 'drone' || ds > reach || ds < 0.4) continue
    if (k.y > h.y + h.height + 1.5 || k.y < h.y - 4) continue
    const across = h.vLat !== 0 && h.kind !== 'log' && h.kind !== 'flume'
    const room =
      1.5 +
      (h.kind === 'whirl' ? h.radius * 0.7 : h.radius) +
      (across ? h.halfLength : 0)
    const time = Math.min(ds / Math.max(8, v), h.kind === 'saw' ? 0.5 : 9)
    const there = h.lateral + h.vLat * time
    if (Math.abs(plan.lat - there) > room) continue
    // Pass behind anything that is crossing, else on the nearer side.
    const side = h.vLat ? -Math.sign(h.vLat) : plan.lat >= there ? 1 : -1
    plan.lat = there + side * room
  }
}

const goal = { lat: 0, y: 0, ds: 0, on: false }

/** Next ring worth flying or swimming through, or the landing stage. */
function pickGoal(
  race: Race,
  track: GpTrack,
  k: GpKart,
  lat: number,
  high: boolean,
) {
  goal.on = false
  const swim = k.mode === 'swim'
  let best = 60
  for (let i = 0; i < track.rings.length; i++) {
    const r = track.rings[i]
    const ds = r.s - k.wrapS
    if (ds < 4 || ds > 75) continue
    if (((k.ringMask ?? 0) & (1 << i)) !== 0) continue
    if (!onLap(r, (race.gp as GpState).leaderLap)) continue
    const dy = r.y - 0.6 - k.y
    const slope = dy / ds
    if (slope > (swim ? 0.28 : 0.2) || slope < (swim ? -0.28 : -0.48)) continue
    if (Math.abs(r.lateral - lat) / ds > 0.42) continue
    const cost = ds + (high ? Math.max(0, -dy) * 5 : Math.max(0, dy + 2) * 3)
    if (cost >= best) continue
    best = cost
    goal.on = true
    goal.lat = r.lateral
    goal.y = r.y - 0.6
    goal.ds = ds
  }
  if (goal.on || !high || swim) return
  for (let i = 0; i < track.decks.length; i++) {
    const d = track.decks[i]
    const ds = d.s0 + 9 - k.wrapS
    if (!stage(d)) continue
    if (ds < 0 || ds > 90) continue
    at(track, d.s0 + 9, (d.lat0 + d.lat1) / 2, pose)
    goal.on = true
    goal.lat = (d.lat0 + d.lat1) / 2
    goal.y = pose.y + 0.3
    goal.ds = Math.max(8, ds)
  }
}

/** A deck that starts in mid air: only flyers can land on it. */
function stage(d: GpDeck) {
  return d.rise[0][1] > 0.6
}

const cruise = { base: 0, exit: 0 }

/**
 * What a flyer or swimmer stays above, and the station from which it should
 * come down or swim to the shore.
 */
function plotCruise(track: GpTrack, k: GpKart, bed: number) {
  const s = k.wrapS
  cruise.base = bed
  cruise.exit = -Infinity
  let s0 = s
  let s1 = s
  for (let i = 0; i < track.air.length; i++) {
    const a = track.air[i]
    if (k.mode !== 'glide' || s < a.s0 || s > a.s1) continue
    s0 = a.s0
    s1 = a.s1
    cruise.exit = a.s1 - 40
  }
  for (let i = 0; i < track.water.length; i++) {
    const w = track.water[i]
    if (w.s1 < s0 || w.s0 > s1) continue
    cruise.base = w.yMax
    cruise.exit = w.s1 - 40
    if (w.s1 >= s) break
  }
}

/** A live shell close by and not our own. */
function incoming(gp: GpState, k: GpKart) {
  for (let i = 0; i < gp.projectiles.length; i++) {
    const p = gp.projectiles[i]
    if (!p.live || p.owner === k.seat || p.kind === 'peel') continue
    if (Math.hypot(p.x - k.x, p.z - k.z) < gp.tune.hornRadius) return true
  }
  return false
}

function itemThink(
  race: Race,
  k: GpKart,
  skill: GpSkill,
  curv: number,
  place: number,
): { use: boolean; hold: boolean } {
  const gp = race.gp as GpState
  const out = { use: false, hold: false }
  // Stopping the roulette and firing the item require separate presses.
  if (k.prevUse) return out
  if (k.rouletteTicks > 0) {
    const elapsed = gp.tune.rouletteTicks - k.rouletteTicks
    if (elapsed >= gp.tune.rouletteStopAfter) out.use = true
    return out
  }
  const item = k.item
  if (!item) return out
  const ready =
    gpSample(race.seed, k.seat, GpChannel.cpuTrick + ((race.tick / 12) | 0)) >
    (skill === 'easy' ? 0.35 : 0.08)
  if (!ready && skill !== 'hard') return out
  const behind = nearestOpponent(race, k, -1)
  const ahead = nearestOpponent(race, k, 1)
  const straight = curv < 0.12
  const leading = place === 1

  // Keep the shield for the next hit, but do not sit on it for ever.
  if (item === 'bubble') {
    out.use = behind < 22 || ahead < 12 || curv < 0.05
    return out
  }
  if (item === 'horn') {
    out.use = Math.min(ahead, behind) < gp.tune.hornRadius * 0.8
    if (!out.use) out.use = incoming(gp, k)
    return out
  }
  if (
    (item === 'mushroom' || item === 'star' || item === 'salmon') &&
    straight &&
    k.boostTicks < 12
  ) {
    out.use = true
    return out
  }
  if (item === 'jay' && !leading) {
    out.use = true
    return out
  }
  if (item === 'seeker' && ahead < 55) {
    out.use = true
    return out
  }
  if (item === 'peel' || item === 'seeker') {
    if (leading) {
      out.hold = true
      return out
    }
    if (item === 'peel' && behind < 14) {
      out.use = true
      return out
    }
  }
  if (item === 'mushroom' || item === 'star' || item === 'salmon') {
    if (skill !== 'easy' && k.boostTicks < 12) out.use = true
  }
  return out
}

export function gpBot(race: Race, seat: number, skill: GpSkill): Input {
  const gp = race.gp
  const track = gpTrack()
  if (!gp || !track?.rides) return think(race, seat, skill, track)
  // It steers on the flat copy of a mag road, like everybody else.
  unroll(track, gp)
  const input = think(race, seat, skill, chartOf(track, kartOf(gp, seat)))
  roll(track, gp)
  return input
}

function think(
  race: Race,
  seat: number,
  skill: GpSkill,
  track: GpTrack | null,
): Input {
  const gp = race.gp
  const rest: Input = {
    steer: 0,
    brake: false,
    gas: false,
    use: false,
    itemHold: false,
    pitch: 0,
  }
  if (!gp || !track) return rest
  const k = kartOf(gp, seat)
  if (gp.flow === 'countdown') {
    const chance = rocketChance(gp.klass)
    const roll = gpSample(race.seed, seat, GpChannel.cpuRocket)
    const want = roll < chance
    const t = gp.countdownTick
    let gas = false
    if (want && t >= 60 && t < 70) gas = true
    if (want && t >= 70) gas = true
    if (!want && t >= 120) gas = true
    return { steer: 0, brake: false, gas, use: false }
  }
  if (gp.flow !== 'race') return rest

  const v = Math.hypot(k.vx, k.vz)
  const curv = Math.abs(bendAhead(track, k.wrapS, 18 + v * 0.4))
  const here = sampleAt(track, k.wrapS)
  const lap = track.lapLength
  let look = 7 + v * skillLook(skill)
  if (k.mode === 'glide' || k.mode === 'air') look = 14
  else if (Math.abs(bendAhead(track, k.wrapS, 16)) > 0.34)
    look = Math.min(look, 6.5 + v * 0.22)
  let s = wrapS(k.wrapS + look, lap)
  let lat = sampleAt(track, s).line
  const hit = hitOf(k.seat)

  // Choose a side at each fork and hold it: raised lanes, then splitters. Of
  // two raised lanes side by side it takes the one that it likes better.
  let liked = Infinity
  const early = Math.max(34, v * 1.7)
  for (let i = 0; i < track.decks.length; i++) {
    const d = track.decks[i]
    if (stage(d)) continue
    const ds = aheadOf(track, k, d.s0)
    if (aheadOf(track, k, doorTo(track, d)) > early || k.wrapS > d.s1 - 6)
      continue
    const mid = (d.lat0 + d.lat1) / 2
    const up = ds < 0 && hit.lateral > d.lat0 && hit.lateral < d.lat1
    const bold = skill === 'easy' ? 0.3 : 0.5
    const over = d.rail && crossing(track, d)
    const shut = over && crossingShut(race, track, d, d.s1 - k.wrapS)
    const like = up || (over && shut) ? -1 : choice(race, k, i)
    if (like >= liked) continue
    if (up || (ds > 0 && (shut || (!over && like < bold)))) {
      lat = mid
      liked = like
    }
  }
  const fork = splitter(race, track, k)
  if (fork !== null) lat = fork
  const round = roundOf(track, s, k)
  if (round) lat = roam(race, track, k, round, skill)
  else if (!k.flat && Math.min(here.leftW, here.rightW) > FIELD)
    lat = graze(race, track, k, skill)
  lat = rideAim(race, track, k, hit, skill) ?? lat
  if (gp.balls && choice(race, k, 70) < (skill === 'easy' ? 0.45 : 0.8))
    lat = ballLane(track, gp, k, hit.lateral) ?? lat
  dodge(race, track, k, skill, lat, v)
  lat = clearLane(track, s - 4, s + 12, plan.lat, hit.lateral, k.y, 2.5)
  lat = ownSide(track, k.wrapS, lat, hit.lateral, k.y, 1.8)

  const afloat = k.mode === 'glide' || k.mode === 'swim'
  let pitch = 0
  if (afloat) {
    const high = choice(race, k, 9) < (skill === 'easy' ? 0.35 : 0.55)
    pickGoal(race, track, k, hit.lateral, high)
    const rest = k.mode === 'glide' ? -2.5 : 0
    const bed = here.y
    plotCruise(track, k, bed)
    let y = !high
      ? bed + 3.4
      : k.wrapS > cruise.exit
        ? bed
        : Math.max(cruise.base + 3.4, k.y - 2)
    let ds = 16
    if (goal.on) {
      y = goal.y
      ds = goal.ds
      const near = Math.min(look, ds)
      s = wrapS(k.wrapS + near, lap)
      lat = hit.lateral + ((goal.lat - hit.lateral) * near) / ds
      lat = clearLane(track, s - 4, s + 6, lat, hit.lateral, k.y, 2.5)
    }
    const climb = ((y - k.y) * Math.max(8, v)) / ds
    pitch = (climb - rest) / (climb > rest ? 7 : 8)
    pitch = Math.max(-1, Math.min(1, pitch))
  }

  corridor(track, s, corr)
  const pad = 1.3
  if (!round) {
    if (lat < corr.left + pad) lat = corr.left + pad
    if (lat > corr.right - pad) lat = corr.right - pad
  }

  const noise =
    (gpSample(race.seed, seat, GpChannel.cpuLine + ((race.tick / 8) | 0)) -
      0.5) *
    2 *
    skillNoise(skill)
  lat += noise * 1.6

  at(track, s, lat, pose)
  const want = Math.atan2(pose.x - k.x, -(pose.z - k.z))
  const err = wrapPi(want - k.yaw)
  let steer = err * (skill === 'easy' ? 1.7 : 2.2)
  if (steer > 1) steer = 1
  if (steer < -1) steer = -1

  let brake = false
  let gas = true
  if (k.mode === 'ground') {
    if (Math.abs(err) > 0.62 && v > 15) gas = false
    if (Math.abs(err) > 0.85 && v > 13) brake = true
  }

  const humanBehind = humanGap(race, seat)
  const cap = rubberCap(gp.klass)
  if (humanBehind > 40) {
    if (skill !== 'hard' && gpSample(race.seed, seat, GpChannel.slip) < cap)
      gas = false
  } else if (humanBehind < -25 && skill !== 'easy') {
    gas = true
    brake = false
  }
  // One of them keeps the last player company.
  if (skill !== 'hard' && v > STROLL && isCompany(race, seat)) gas = false
  // Weaker drivers lift now and then, so a new player can keep up.
  const lift = gpSample(
    race.seed,
    seat,
    GpChannel.slip + ((race.tick / 40) | 0) * 7,
  )
  if (lift < LIFT[skill] && k.mode === 'ground') gas = false
  // Brake late for the bends that this level makes too tight to take flat.
  const late = skill === 'hard' ? 1 : 0.95
  if (plan.brake || mustBrake(track, gp, k, late)) {
    brake = true
    gas = false
  }
  if (brake) gas = false

  const items = itemThink(race, k, skill, curv, placeOf(race, seat))
  if (k.ride !== undefined) {
    const input = { steer, brake, gas, pitch, use: false, itemHold: false }
    rideBot(race, track, k, hit, input, skill)
    return { ...input, use: items.use, itemHold: items.hold }
  }

  if (k.mode === 'spin' || k.mode === 'squash' || k.mode === 'rescue') {
    gas = true
    brake = false
  }

  return {
    steer,
    brake,
    gas,
    use: items.use,
    itemHold: items.hold,
    pitch,
  }
}

/**
 * In a closed pipe there is no best line. Each driver roams about its walls and
 * up over the top, towards whatever lies there for the taking.
 */
function roam(
  race: Race,
  track: GpTrack,
  k: GpKart,
  round: number,
  skill: GpSkill,
) {
  const self = hitOf(k.seat).lateral
  // A pickup close to where it is already comes first.
  let best = skill === 'easy' ? 5 : 9
  let lat: number | null = null
  const gp = race.gp as GpState
  const near = (s: number, at: number) => {
    const ds = s - k.wrapS
    if (ds < 8 || ds > 42) return
    let off = at - self
    if (Math.abs(off) > round / 2) off -= Math.sign(off) * round
    const cost = Math.abs(off) + ds * 0.08
    if (cost >= best || Math.abs(off) > ds * 0.45) return
    best = cost
    lat = self + off
  }
  for (let c = 0; c < track.coins.length; c++)
    if (!gp.coins[c].cool) near(track.coins[c].s, track.coins[c].lateral)
  if (!k.item)
    for (const row of track.boxes)
      for (const lane of row.lanes) near(row.s, lane)
  if (lat !== null) return lat
  const leg = Math.floor(k.wrapS / 55)
  const want = (choice(race, k, 300 + leg) - 0.5) * round * 0.92
  let off = want - self
  if (Math.abs(off) > round / 2) off -= Math.sign(off) * round
  return self + Math.max(-11, Math.min(11, off))
}

/** A road broader than this on both sides is a field: it has no best line. */
const FIELD = 18

/**
 * Over an open field each driver finds a way of its own: to coins, pads and
 * boxes that lie about right, and else to a side that changes as it goes.
 */
function graze(race: Race, track: GpTrack, k: GpKart, skill: GpSkill) {
  const self = hitOf(k.seat).lateral
  const gp = race.gp as GpState
  let best = skill === 'easy' ? 6 : 11
  let lat: number | null = null
  const near = (s: number, at: number, worth: number) => {
    const ds = s - k.wrapS
    if (ds < 7 || ds > 46) return
    const off = Math.abs(at - self)
    const cost = off + ds * 0.08 - worth
    if (cost >= best || off > ds * 0.45) return
    best = cost
    lat = at
  }
  for (let c = 0; c < track.coins.length; c++)
    if (!gp.coins[c].cool) near(track.coins[c].s, track.coins[c].lateral, 0)
  for (const p of track.pads)
    if (onLap(p, gp.leaderLap)) near(p.s, p.lateral, 3)
  if (!k.item)
    for (const row of track.boxes)
      for (const lane of row.lanes) near(row.s, lane, 2)
  if (lat !== null) return lat
  const sm = sampleAt(track, k.wrapS)
  const room = Math.min(sm.leftW, sm.rightW) - 4
  const leg = Math.floor(k.wrapS / 60)
  const want = (choice(race, k, 400 + leg) - 0.5) * 2 * room
  return self + Math.max(-9, Math.min(9, want - self))
}

/** Where the way to a raised lane begins: at the splitter just before it. */
function doorTo(track: GpTrack, d: GpDeck) {
  let s = d.s0
  for (let i = 0; i < track.blocks.length; i++) {
    const b = track.blocks[i]
    if (b.s1 < d.s0 && b.s1 > d.s0 - 30) s = Math.min(s, b.s0)
  }
  return s
}

/** Which way round a long splitter, or null where there is none ahead. */
function splitter(race: Race, track: GpTrack, k: GpKart) {
  for (let i = 0; i < track.blocks.length; i++) {
    const b = track.blocks[i]
    if (b.s1 - b.s0 < 16 || k.y > (b.top ?? Infinity)) continue
    const ds = aheadOf(track, k, b.s0)
    if (ds > 34 || ds < 0) continue
    // A raised lane beside it is a fork of its own.
    let own = true
    for (let j = 0; j < track.decks.length; j++) {
      const d = track.decks[j]
      if (d.s0 < b.s1 && d.s1 > b.s0) own = false
    }
    if (!own) continue
    corridor(track, b.s0 + 4, corr)
    const left = b.lat0 - corr.left
    const right = corr.right - b.lat1
    if (left < 3.4 || right < 3.4) continue
    return choice(race, k, 60 + i) < 0.5
      ? b.lat0 - Math.min(2.6, left / 2)
      : b.lat1 + Math.min(2.6, right / 2)
  }
  return null
}

function closes(kind: GpHazardPose['kind']) {
  return kind === 'train' || kind === 'cross'
}

/** Does this deck lead over a level crossing? */
function crossing(track: GpTrack, d: GpDeck) {
  for (let i = 0; i < track.hazards.length; i++) {
    const h = track.hazards[i]
    if (closes(h.kind) && h.s > d.s0 && h.s < d.s1) return true
  }
  return false
}

/** Will the crossing be shut when a driver `reach` metres short gets there? */
function crossingShut(race: Race, track: GpTrack, d: GpDeck, reach: number) {
  if (reach < 0) return false
  const gp = race.gp as GpState
  if (gp.hazards === false || gp.school) return false
  const poses = hazardPoseLap(
    track,
    race.tick,
    true,
    gp.leaderLap || 1,
    gp.klass,
  )
  for (let i = 0; i < poses.length; i++)
    if (closes(poses[i].kind) && poses[i].s > d.s0 && poses[i].s < d.s1)
      return poses[i].cue || poses[i].active
  return false
}

/** How fast a computer driver goes that waits for somebody, in m/s. */
const STROLL = 17
/** How near it lets them come, in metres. */
const COMPANY = 28

/**
 * Is this the computer driver that should wait for the last player? It is the
 * next kart ahead of them, so they always have somebody to chase and overtake.
 */
function isCompany(race: Race, seat: number) {
  if (!race.cpu?.length) return false
  const isCpu = (o: number) => race.cpu!.includes(o)
  const left = race.karts.filter((o) => o.finish === null && !o.retired)
  let last = Infinity
  for (const o of left) if (!isCpu(o.seat)) last = Math.min(last, o.s)
  const me = left.find((o) => o.seat === seat)
  if (!me || last === Infinity || last <= 0) return false
  if (me.s - last < COMPANY) return false
  return !left.some((o) => o.seat !== seat && o.s > last && o.s < me.s)
}

function humanGap(race: Race, seat: number) {
  const cpu = race.cpu
  if (!cpu || cpu.length === 0) return 0
  const gp = race.gp as GpState
  const me = kartOf(gp, seat)
  const mine = (Math.max(1, me.lap) - 1) * gp.lapLength + me.wrapS
  let best = 0
  let found = false
  for (let i = 0; i < race.karts.length; i++) {
    const legacy = race.karts[i]
    let isCpu = false
    for (let c = 0; c < cpu.length; c++)
      if (cpu[c] === legacy.seat) isCpu = true
    if (isCpu) continue
    const o = kartOf(gp, legacy.seat)
    const p = (Math.max(1, o.lap) - 1) * gp.lapLength + o.wrapS
    const gap = mine - p
    if (!found || Math.abs(gap) < Math.abs(best)) {
      best = gap
      found = true
    }
  }
  return found ? best : 0
}
