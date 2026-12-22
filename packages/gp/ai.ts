import type { Input } from '../contracts'
import type { Race } from '../sim'
import { gpSample, GpChannel } from './hash'
import { hazardPoseLap } from './hazards'
import { gpTrack } from './session'
import { hitOf } from './physics'
import {
  at,
  clearLane,
  corridor,
  type GpAtPose,
  type GpCorridor,
} from './track'
import { GP_ZONE, type GpKart, type GpState, type GpTrack } from './types'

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
    const dx = other.x - self.x
    const dz = other.z - self.z
    if ((dx * fx + dz * fz) * direction > 0.4)
      best = Math.min(best, Math.hypot(dx, dz))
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

const plan = { lat: 0, brake: false, hop: false }

/** Bend the lane round whatever is in the way, and time the odd hop. */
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
  plan.brake = plan.hop = false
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
    if (!h.active && !h.cue) continue
    const ds = aheadOf(track, k, h.s)
    if (ds < -2 || ds > 48) continue
    if (h.kind === 'train') {
      // Stop short of the crossing, unless on the bridge above it.
      const shut = h.active || (h.gateClosure ?? 0) > 0.2
      if (shut && ds > 4 && ds < 7 + v * 0.75 && k.y < h.y + 2.5)
        plan.brake = v > 0.8
      continue
    }
    if (h.kind === 'stomp') {
      const d = Math.hypot(h.x - k.x, h.z - k.z)
      if (h.active && skill !== 'easy' && Math.abs(d - h.radius) < 3.4)
        plan.hop = true
      continue
    }
    if (h.kind === 'ranger' || h.kind === 'curtain' || h.kind === 'geyser')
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
    if (h.hop && skill === 'hard' && ds < 3.5 + v * 0.1) plan.hop = true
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
    if ((sampleAt(track, d.s0).zones & GP_ZONE.water) === 0) continue
    if (ds < 0 || ds > 90) continue
    at(track, d.s0 + 9, (d.lat0 + d.lat1) / 2, pose)
    goal.on = true
    goal.lat = (d.lat0 + d.lat1) / 2
    goal.y = pose.y + 0.3
    goal.ds = Math.max(8, ds)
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
): { use: boolean; hold: boolean; brake: boolean } {
  const gp = race.gp as GpState
  const out = { use: false, hold: false, brake: false }
  // Stopping the roulette and firing the item require separate presses.
  // Holding a backward throw would otherwise keep the brake engaged.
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
  const backHalf = place >= Math.ceil(gp.karts.length / 2)

  if (item === 'acorn') {
    out.use = true
    return out
  }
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
    (item === 'mushroom' ||
      item === 'tripleMushroom' ||
      item === 'star' ||
      item === 'salmon') &&
    straight &&
    k.boostTicks < 12
  ) {
    out.use = true
    return out
  }
  if (item === 'bolt' && backHalf) {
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
  if (item === 'bouncer' && (ahead < 40 || behind < 18)) {
    if (behind < 12) out.brake = true
    out.use = true
    return out
  }
  if (item === 'pie' && ahead < 36) {
    out.use = true
    return out
  }
  if (item === 'peel' || item === 'bouncer' || item === 'seeker') {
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
  const rest: Input = {
    steer: 0,
    brake: false,
    gas: false,
    drift: false,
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
    return { steer: 0, brake: false, gas, drift: false, use: false }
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

  // Choose a side at each fork and hold it: raised lanes, then splitters.
  for (let i = 0; i < track.decks.length; i++) {
    const d = track.decks[i]
    if ((sampleAt(track, d.s0).zones & GP_ZONE.water) !== 0) continue
    const ds = aheadOf(track, k, d.s0)
    if (ds > 34 || k.wrapS > d.s1 - 6) continue
    const mid = (d.lat0 + d.lat1) / 2
    const up = ds < 0 && hit.lateral > d.lat0 && hit.lateral < d.lat1
    const bold = skill === 'easy' ? 0.3 : 0.5
    const trainDue = d.rail && crossingShut(race, track, d.s1 - k.wrapS)
    if (up || (ds > 0 && (trainDue || (!d.rail && choice(race, k, i) < bold))))
      lat = mid
  }
  dodge(race, track, k, skill, lat, v)
  lat = clearLane(track, s - 4, s + 12, plan.lat, hit.lateral, k.y, 2.5)

  const afloat = k.mode === 'glide' || k.mode === 'swim'
  let pitch = 0
  if (afloat) {
    const high = choice(race, k, 9) < (skill === 'easy' ? 0.35 : 0.55)
    pickGoal(race, track, k, hit.lateral, high)
    const rest = k.mode === 'glide' ? -2.5 : 0
    const bed = here.y
    let y = !high ? bed + 3.4 : k.wrapS > 936 ? bed : Math.max(3.4, k.y - 2)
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
  if (lat < corr.left + pad) lat = corr.left + pad
  if (lat > corr.right - pad) lat = corr.right - pad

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
  if (k.mode === 'ground' && !k.driftOn) {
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
  // Weaker drivers lift now and then, so a new player can keep up.
  const lift = gpSample(
    race.seed,
    seat,
    GpChannel.slip + ((race.tick / 40) | 0) * 7,
  )
  if (lift < LIFT[skill] && k.mode === 'ground') gas = false
  if (plan.brake) {
    brake = true
    gas = false
  }
  if (brake) gas = false

  let drift = false
  const wantTier = skill === 'easy' ? 1 : skill === 'hard' ? 3 : 2
  if (k.mode === 'ground' && !k.inWater && !plan.brake) {
    if (k.driftOn)
      drift =
        steer * k.driftDir > -0.55 &&
        !(k.driftTier >= wantTier && curv < 0.3) &&
        curv > 0.12
    else if (curv > 0.42 && v > 12 && Math.abs(steer) > 0.45)
      drift =
        k.prevDrift === 0 &&
        (skill !== 'easy' ||
          gpSample(race.seed, seat, GpChannel.cpuHop + (k.wrapS >> 6)) > 0.6)
    if (plan.hop && !k.driftOn) drift = k.prevDrift === 0
  } else if (k.mode === 'air') {
    // Hold a slide through its hop; otherwise trick off every jump.
    if (k.driftOn) drift = true
    else if (k.trickWindow > 0 && (k.launched ?? 0) > 0 && skill !== 'easy')
      drift = k.prevDrift === 0
  }

  const items = itemThink(race, k, skill, curv, placeOf(race, seat))
  if (items.brake) {
    brake = true
    gas = false
  }

  if (k.mode === 'spin' || k.mode === 'squash' || k.mode === 'rescue') {
    gas = true
    brake = false
    drift = false
  }

  return {
    steer,
    brake,
    gas,
    drift,
    use: items.use,
    itemHold: items.hold,
    pitch,
    look: false,
  }
}

/** Will the crossing be shut when a driver `reach` metres short gets there? */
function crossingShut(race: Race, track: GpTrack, reach: number) {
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
    if (poses[i].kind === 'train') return poses[i].cue || poses[i].active
  return false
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
