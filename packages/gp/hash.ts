import type { GpFlat } from './rides/types'
import type { Race } from '../sim'
import type {
  GpClass,
  GpFlow,
  GpItemId,
  GpKart,
  GpMode,
  GpProjectile,
  GpState,
  GpSurface,
  GpTune,
} from './types'

export const GpChannel = {
  itemRoll: 1,
  cpuRocket: 2,
  cpuTrick: 3,
  cpuHop: 4,
  cpuLine: 5,
  roulette: 6,
  hazard: 7,
  slip: 8,
  cpuRoute: 9,
} as const

const FNV_OFFSET = 2166136261
const FNV_PRIME = 16777619
const MODES: readonly GpMode[] = [
  'ground',
  'air',
  'glide',
  'spin',
  'squash',
  'rescue',
  'bullet',
  'leap',
  'swim',
  'rail',
]
const SURFACES: readonly GpSurface[] = [
  'road',
  'dirt',
  'grass',
  'ice',
  'water',
  'boost',
]
const ITEMS: readonly GpItemId[] = [
  'peel',
  'seeker',
  'mushroom',
  'bubble',
  'horn',
  'jay',
  'star',
  'salmon',
  'bouncer',
]
const FLOWS: readonly GpFlow[] = [
  'flyover',
  'sting',
  'countdown',
  'race',
  'finish',
]
const PROJ: readonly GpProjectile['kind'][] = [
  'seeker',
  'jay',
  'peel',
  'bouncer',
]
const CLASSES: readonly GpClass[] = ['picnic', 'rally', 'gp', 'dash']

let buf = new Int32Array(512)
let n = 0

export function gpSample(seed: number, seat: number, channel: number) {
  let x =
    seed ^ Math.imul(seat + 1, 0x9e3779b1) ^ Math.imul(channel, 0x517cc1b7)
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function reset() {
  n = 0
}

function push(v: number) {
  if (n >= buf.length) {
    const next = new Int32Array(buf.length * 2)
    next.set(buf)
    buf = next
  }
  buf[n++] = v | 0
}

function qM(v: number) {
  return Math.round(v * 1000)
}

function qA(v: number) {
  return Math.round(v * 10000)
}

function bit(v: boolean) {
  return v ? 1 : 0
}

export function hashStr(s: string) {
  let h = FNV_OFFSET
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), FNV_PRIME) >>> 0
  return h | 0
}

function digest() {
  let h = FNV_OFFSET
  for (let i = 0; i < n; i++) {
    const w = buf[i] >>> 0
    h = Math.imul(h ^ (w & 255), FNV_PRIME) >>> 0
    h = Math.imul(h ^ ((w >>> 8) & 255), FNV_PRIME) >>> 0
    h = Math.imul(h ^ ((w >>> 16) & 255), FNV_PRIME) >>> 0
    h = Math.imul(h ^ ((w >>> 24) & 255), FNV_PRIME) >>> 0
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

function idx(list: readonly string[], v: string | null) {
  if (v == null) return -1
  return list.indexOf(v)
}

function opt(v: number | undefined) {
  return v ?? 0
}

function feedKart(k: GpKart) {
  push(k.seat)
  push(qM(k.x))
  push(qM(k.y))
  push(qM(k.z))
  push(qM(k.vx))
  push(qM(k.vy))
  push(qM(k.vz))
  push(qA(k.yaw))
  push(qA(k.yawRate))
  push(qA(k.pitch))
  push(qA(k.roll))
  push(idx(MODES, k.mode))
  push(bit(k.inWater))
  push(idx(SURFACES, k.surface))
  push(k.groundedTicks)
  push(k.airTicks)
  push(k.hopTicks)
  push(qM(k.hopVy))
  push(k.boostTicks)
  push(qM(k.boostMul))
  push(k.boostSrc)
  push(bit(k.trickPending))
  push(k.trickKind)
  push(k.coins)
  push(idx(ITEMS, k.item))
  push(bit(k.trail))
  push(k.rouletteTicks)
  push(k.starTicks)
  push(k.shockTicks)
  push(k.invulnTicks)
  push(k.lap)
  push(qM(k.wrapS))
  push(k.projI)
  push(qM(k.lastSafeS))
  push(qM(k.lastSafeX))
  push(qA(k.lastSafeYaw))
  push(k.lastSafeI)
  push(k.rescueTicks)
  push(k.slipTicks)
  push(k.rocket)
  push(k.gasOn3)
  push(k.gasFirstAfter2)
  push(k.wrongWayTicks)
  const s = k.stats
  push(qM(s.speed))
  push(qM(s.accel))
  push(qM(s.mass))
  push(qA(s.turnRate))
  push(qM(s.grip))
  push(qM(s.exit))
  push(qM(s.offroad))
  push(qM(s.glide))
}

function feedKartExtra(k: GpKart) {
  push(opt(k.cloakTicks))
  push(opt(k.leapTicks))
  push(opt(k.hopCool))
  push(opt(k.launched))
  push(opt(k.ringMask))
  push(opt(k.rescueAge))
  push(opt(k.wallPin))
  push(opt(k.offWrong))
  push(qM(opt(k.farS)))
  push(opt(k.lostTicks))
  push(opt(k.slipHold))
  push(opt(k.spinLeft))
  push(opt(k.squashLeft))
  push(qM(opt(k.prevS)))
  push(opt(k.armed))
  push(qM(opt(k.rescueX)))
  push(qM(opt(k.rescueY)))
  push(qM(opt(k.rescueZ)))
  push(opt(k.hitLevel))
  push(opt(k.pickups))
  push(opt(k.prevUse))
  push(opt(k.prevHold))
  push(opt(k.starWas))
  push(qM(opt(k.steerSmooth)))
  push(qM(opt(k.pitchSmooth)))
  push(opt(k.bubbleTicks))
  push(qM(opt(k.airBest)))
  push(opt(k.rollTicks))
  push(opt(k.rollDir))
  push(opt(k.corner))
  push(opt(k.cornerRun))
  push(opt(k.wideTicks))
  push(bit(!!k.skid))
  if (k.stuntTicks) push(k.stuntTicks)
  if (k.carry) push(k.carry)
  if (k.astray) push(k.astray)
  if (k.mode === 'spin') push(opt(k.spinOf))
  if (k.kickedAt) push(k.kickedAt * 64 + opt(k.kickedBy))
  if (k.small !== undefined) push(k.small + 1)
  if (k.spareTicks) {
    push(k.sparedBy ?? 0)
    push(k.spareTicks)
  }
  if (k.flat) feedFlat(k.flat)
  if (k.ride === undefined) return
  push(k.ride)
  push(opt(k.rideTicks))
  push(qM(opt(k.rideN)))
  push(qM(opt(k.rideU)))
  push(qM(opt(k.rideLat)))
  push(qM(opt(k.rideV)))
  if (k.rideT !== undefined) {
    push(qM(k.rideT))
    push(qM(opt(k.rideOwe)))
  }
}

function feedFlat(f: GpFlat) {
  push(f.c)
  push(bit(f.out))
  for (const v of [f.x, f.y, f.z, f.vx, f.vy, f.vz]) push(qM(v))
  for (const v of [f.yaw, f.pitch, f.roll]) push(qA(v))
}

function feedProj(p: GpProjectile) {
  push(p.id)
  push(idx(PROJ, p.kind))
  push(p.owner)
  push(qM(p.x))
  push(qM(p.y))
  push(qM(p.z))
  push(qM(p.vx))
  push(qM(p.vy))
  push(qM(p.vz))
  push(qA(p.yaw))
  push(p.age)
  push(p.bounce)
  push(p.target)
  push(bit(p.live))
  if (p.flat) feedFlat(p.flat)
}

export function hashTune(tune: GpTune) {
  reset()
  const keys = Object.keys(tune).sort()
  for (const key of keys) {
    push(hashStr(key))
    push(Math.round((tune as Record<string, number>)[key] * 1e6))
  }
  return digest()
}

export function hashGp(race: Race) {
  const gp = race.gp as GpState
  reset()
  push(race.seed)
  push(race.tick)
  push(idx(FLOWS, gp.flow))
  push(gp.countdownTick)
  push(hashStr(gp.tuneHash))
  let maxSeat = -1
  for (let i = 0; i < gp.karts.length; i++)
    if (gp.karts[i].seat > maxSeat) maxSeat = gp.karts[i].seat
  for (let seat = 0; seat <= maxSeat; seat++)
    for (let i = 0; i < gp.karts.length; i++)
      if (gp.karts[i].seat === seat) feedKart(gp.karts[i])
  let lastId = -1
  for (let nProj = 0; nProj < gp.projectiles.length; nProj++) {
    let best = -1
    let bestId = 0x7fffffff
    for (let i = 0; i < gp.projectiles.length; i++) {
      const id = gp.projectiles[i].id
      if (id > lastId && id < bestId) {
        best = i
        bestId = id
      }
    }
    if (best < 0) break
    feedProj(gp.projectiles[best])
    lastId = bestId
  }
  for (let i = 0; i < gp.boxes.length; i++) push(gp.boxes[i].cool)
  for (let i = 0; i < gp.coins.length; i++) push(gp.coins[i].cool)
  push(gp.nextProjId)
  for (const c of gp.crates ?? []) push(c.cool)
  for (const b of gp.balls ?? []) {
    for (const v of [b.x, b.y, b.z, b.vx, b.vy, b.vz]) push(qM(v))
    for (const v of [b.i, b.last, b.age, b.net, bit(b.live)]) push(v)
  }
  for (const g of gp.goals ?? []) {
    push(qM(g.lat))
    push(g.dive)
    push(g.n)
  }
  for (let seat = 0; seat <= maxSeat; seat++)
    for (let i = 0; i < gp.karts.length; i++)
      if (gp.karts[i].seat === seat) feedKartExtra(gp.karts[i])
  for (let seat = 0; seat <= maxSeat; seat++) {
    push(bit(!!gp.assists?.[seat]))
    push(bit(!!gp.autoGas?.[seat]))
    push(bit(!!gp.autoItem?.[seat]))
    push(bit(!!gp.wallSoft?.[seat]))
    push(bit(!!gp.rescueFast?.[seat]))
    push(idx(CLASSES, gp.seatClass?.[seat] ?? gp.klass))
  }
  push(bit(!!gp.school))
  push(gp.cornering ?? 0)
  push(gp.jayTick ?? -9999)
  return digest()
}
