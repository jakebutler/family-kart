import type { Input } from '../contracts'
import type { Race } from '../sim'
import { gpSample, GpChannel } from './hash'
import { hazardPoseLap } from './hazards'
import { gpTrack } from './session'
import { at, corridor, type GpAtPose, type GpCorridor } from './track'
import type { GpKart, GpState } from './types'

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

const pose2: GpAtPose = {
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

function lineAt(track: NonNullable<ReturnType<typeof gpTrack>>, s: number) {
  at(track, s, 0, pose)
  const sm = track.samples[pose.i] ?? track.samples[0]
  return sm.line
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

function nearestBehind(gp: GpState, self: GpKart) {
  let best = 1e9
  for (let i = 0; i < gp.karts.length; i++) {
    const o = gp.karts[i]
    if (o.seat === self.seat) continue
    const dx = self.x - o.x
    const dz = self.z - o.z
    const dist = Math.hypot(dx, dz)
    const fx = Math.sin(self.yaw)
    const fz = -Math.cos(self.yaw)
    const behind = -(dx * fx + dz * fz)
    if (behind > 0.4 && dist < best) best = dist
  }
  return best
}

function nearestAhead(gp: GpState, self: GpKart) {
  let best = 1e9
  for (let i = 0; i < gp.karts.length; i++) {
    const o = gp.karts[i]
    if (o.seat === self.seat) continue
    const dx = o.x - self.x
    const dz = o.z - self.z
    const dist = Math.hypot(dx, dz)
    const fx = Math.sin(self.yaw)
    const fz = -Math.cos(self.yaw)
    const ahead = dx * fx + dz * fz
    if (ahead > 0.4 && dist < best) best = dist
  }
  return best
}

function curvatureAhead(
  track: NonNullable<ReturnType<typeof gpTrack>>,
  s: number,
  look: number,
) {
  at(track, s, 0, pose)
  const yaw0 = pose.yaw
  let s1 = s + look
  if (s1 >= track.lapLength) s1 -= track.lapLength
  at(track, s1, 0, pose2)
  return Math.abs(wrapPi(pose2.yaw - yaw0))
}

function hazardShift(
  race: Race,
  track: NonNullable<ReturnType<typeof gpTrack>>,
  k: GpKart,
  lat: number,
) {
  const gp = race.gp as GpState
  const on = gp.hazards !== false
  const poses = hazardPoseLap(track, race.tick, on, gp.leaderLap || 1, gp.klass)
  let shift = 0
  for (let i = 0; i < poses.length; i++) {
    const h = poses[i]
    if (!h.active && !h.cue) continue
    at(track, k.wrapS, 0, pose)
    const dx = h.x - k.x
    const dz = h.z - k.z
    const dist = Math.hypot(dx, dz)
    if (dist > 60) continue
    projectLat(track, h.x, h.y, h.z, k.wrapS)
    const hLat = pose.bank
    if (Math.abs(hLat - lat) > 3.4) continue
    const side = lat >= hLat ? 1 : -1
    const mag = h.kind === 'train' || h.kind === 'bigfoot' ? 3.2 : 2.2
    shift += side * mag * (1 - dist / 60)
  }
  return shift
}

function projectLat(
  track: NonNullable<ReturnType<typeof gpTrack>>,
  x: number,
  y: number,
  z: number,
  sHint: number,
) {
  at(track, sHint, 0, pose)
  const rx = -Math.cos(pose.yaw)
  const rz = -Math.sin(pose.yaw)
  pose.bank = (x - pose.x) * rx + (z - pose.z) * rz
  void y
  void track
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
  const behind = nearestBehind(gp, k)
  const ahead = nearestAhead(gp, k)
  const straight = curv < 0.12
  const leading = place === 1
  const backHalf = place >= Math.ceil(gp.karts.length / 2)

  if (item === 'acorn') {
    out.use = true
    return out
  }
  if (
    (item === 'mushroom' || item === 'star' || item === 'salmon') &&
    straight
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
    if (skill !== 'easy') out.use = true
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
  let look = 8 + v * skillLook(skill)
  if (k.mode === 'glide' || k.mode === 'air') look = 14
  if (k.wrapS > 118 && k.wrapS < 220) look = 7
  if (k.wrapS > 430 && k.wrapS < 510) look = 8
  let s = wrapS(k.wrapS + look, track.lapLength)
  let lat = lineAt(track, s)
  lat += hazardShift(race, track, k, lat)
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
  const dx = pose.x - k.x
  const dz = pose.z - k.z
  const want = Math.atan2(dx, -dz)
  const err = wrapPi(want - k.yaw)
  let steer = err * (skill === 'easy' ? 1.55 : 1.9)
  if (steer > 1) steer = 1
  if (steer < -1) steer = -1

  const curv = curvatureAhead(track, k.wrapS, 18 + v * 0.4)
  let brake = false
  let gas = true
  const brakeAt = skill === 'easy' ? 0.42 : skill === 'hard' ? 0.72 : 0.58
  if (curv > brakeAt && v > (skill === 'easy' ? 13 : 17)) brake = true
  if (Math.abs(err) > 0.55 && v > 16) brake = true
  if (brake) gas = false

  const humanBehind = humanGap(race, seat)
  const cap = rubberCap(gp.klass)
  if (humanBehind > 40) {
    if (skill !== 'hard' && gpSample(race.seed, seat, GpChannel.slip) < cap)
      gas = false
  } else if (humanBehind < -25 && skill !== 'easy') {
    gas = true
    brake = false
  }

  let drift = false
  const wantTier = skill === 'easy' ? 1 : skill === 'hard' ? 3 : 2
  const longBend = curv > 0.22 && k.wrapS > 110 && k.wrapS < 520
  if (
    longBend &&
    v > 10 &&
    Math.abs(steer) > 0.28 &&
    k.mode === 'ground' &&
    skill !== 'easy'
  ) {
    drift = true
    if (k.driftOn && k.driftTier >= wantTier && curv < 0.18) drift = false
  }
  if (skill === 'easy' && longBend && v > 12 && Math.abs(steer) > 0.34) {
    if (gpSample(race.seed, seat, GpChannel.cpuHop) > 0.55) drift = true
    if (k.driftOn && k.driftTier >= 1) drift = false
  }

  let pitch = 0
  if (k.mode === 'glide') {
    gas = true
    brake = false
    drift = false
    if (k.y > 18) pitch = -1
    else if (k.y < 8) pitch = 1
    else pitch = 0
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
