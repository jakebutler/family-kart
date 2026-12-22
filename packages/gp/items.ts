import type { Input } from '../contracts'
import type { Race } from '../sim'
import { gpSample, GpChannel } from './hash'
import {
  applyBoost,
  beginHop,
  BOOST_MUSHROOM,
  DT,
  fwdX,
  fwdZ,
  hopReady,
  popBubble,
  HZ,
  kartRadius,
  pushEvent,
  speedXZ,
  spinTicksFor,
  startShock,
  startSpin,
  waterLevel,
  wrapPi,
} from './physics'
import { gpTrack } from './session'
import {
  at,
  clearLane,
  corridor,
  groundHeight,
  project,
  type GpAtPose,
  type GpCorridor,
} from './track'
import type {
  GpCoin,
  GpHit,
  GpItemId,
  GpKart,
  GpProjectile,
  GpSample,
  GpState,
  GpTrack,
} from './types'
import { GP_ITEMS } from './types'

const BOX_HOVER = 1.15
const BOX_PAD = 1.25
const COIN_PAD = 0.85
const COIN_Y = 2.6
const TRAIL_BACK = 1.5
const PEEL_BACK = 1.6
const PEEL_LIFE = 20 * HZ
const BOUNCE_LIFE = Math.round(7.5 * HZ)
const BOUNCE_MAX = 6
const SEEKER_HOME = 48
const SEEKER_CONE = (28 * Math.PI) / 180
const JAY_BLAST = 4.2
const PIE_SPEED = 28
const OWNER_SAFE = 30
const PROJ_R = 0.48
const TRAIL_FLAG = -1
const BUBBLE_TICKS = 11 * HZ

// Weights by race position, leader first. Every column adds up to 100.
const ROLL: readonly (readonly [GpItemId, ...number[]])[] = [
  ['acorn', 22, 8, 2, 0],
  ['peel', 21, 13, 8, 2],
  ['bouncer', 15, 15, 10, 4],
  ['seeker', 5, 15, 15, 9],
  ['mushroom', 5, 11, 13, 9],
  ['tripleMushroom', 0, 0, 7, 14],
  ['bubble', 13, 10, 5, 3],
  ['horn', 7, 7, 3, 1],
  ['jay', 0, 3, 9, 13],
  ['star', 0, 0, 5, 15],
  ['bolt', 0, 0, 3, 11],
  ['salmon', 5, 8, 12, 13],
  ['pie', 7, 10, 8, 6],
]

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

function blankSample(): GpSample {
  return {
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
  }
}

const hit: GpHit = {
  i: 0,
  s: 0,
  lateral: 0,
  y: 0,
  dist: 0,
  level: 0,
  sample: blankSample(),
}

const weights = ROLL.map(() => 0)

function n0(v: number | undefined) {
  return v ?? 0
}

function wrapS(s: number, lap: number) {
  let x = s % lap
  if (x < 0) x += lap
  return x
}

function dsForward(from: number, to: number, lap: number) {
  let d = to - from
  if (d < 0) d += lap
  return d
}

function gpKart(gp: GpState, seat: number) {
  for (let i = 0; i < gp.karts.length; i++)
    if (gp.karts[i].seat === seat) return gp.karts[i]
  return gp.karts[0]
}

function legacyOf(race: Race, seat: number) {
  for (let i = 0; i < race.karts.length; i++)
    if (race.karts[i].seat === seat) return race.karts[i]
  return race.karts[0]
}

function progressOf(gp: GpState, race: Race, seat: number) {
  const k = gpKart(gp, seat)
  const legacy = legacyOf(race, seat)
  if (legacy.finish !== null) return 1e9 - legacy.finish
  if (legacy.retired) return -1e8
  if (n0(k.armed) === 0 && k.lap <= 0) return -4
  return (Math.max(1, k.lap) - 1) * gp.lapLength + k.wrapS
}

export function racePlace(race: Race, seat: number) {
  const gp = race.gp
  if (!gp) return 1
  const mine = progressOf(gp, race, seat)
  let place = 1
  for (let i = 0; i < gp.karts.length; i++) {
    const other = gp.karts[i].seat
    if (other === seat) continue
    const theirs = progressOf(gp, race, other)
    if (theirs > mine || (theirs === mine && other < seat)) place++
  }
  return place
}

function tableCol(place: number, seats: number) {
  if (seats <= 1) return 0
  if (seats === 2) return place <= 1 ? 0 : 2
  if (seats === 3) {
    if (place <= 1) return 0
    if (place === 2) return 1
    return 3
  }
  if (place <= 1) return 0
  if (place === 2) return 1
  if (place === 3) return 2
  return 3
}

function fillWeights(
  gp: GpState,
  place: number,
  seats: number,
  lap: number,
  firstRow: boolean,
) {
  const col = tableCol(place, seats)
  let sum = 0
  for (let i = 0; i < ROLL.length; i++) {
    const id = ROLL[i][0]
    let w = ROLL[i][col + 1] as number
    if (gp.klass === 'picnic' && (id === 'bolt' || id === 'pie'))
      w = Math.floor(w / 2)
    if (
      firstRow &&
      lap <= 1 &&
      place <= 2 &&
      (id === 'jay' || id === 'star' || id === 'bolt')
    )
      w = 0
    if (id === 'bolt' && (gp.boltLap ?? -1) === lap) w = 0
    weights[i] = w
    sum += w
  }
  if (gp.klass === 'picnic') {
    const extra = 100 - sum
    if (extra > 0) {
      weights[0] += Math.ceil(extra / 2)
      weights[1] += Math.floor(extra / 2)
      sum = 100
    }
  }
  if (sum <= 0) {
    weights[0] = 100
    sum = 100
  }
  return sum
}

export function rollGpItem(
  race: Race,
  seat: number,
  boxId: number,
  lap: number,
  pickups: number,
) {
  const gp = race.gp as GpState
  const place = racePlace(race, seat)
  const firstRow = boxId >= 0 && boxId < 4
  const sum = fillWeights(gp, place, gp.karts.length, lap, firstRow)
  const channel = GpChannel.itemRoll + boxId * 19 + lap * 131 + pickups * 1009
  const u = gpSample(race.seed, seat, channel) * sum
  let acc = 0
  for (let i = 0; i < ROLL.length; i++) {
    acc += weights[i]
    if (u < acc) return ROLL[i][0]
  }
  return ROLL[0][0]
}

type Spots = { box: Float64Array; coin: Float64Array }

const spotCache = new WeakMap<GpTrack, Spots>()

/** World positions of every pickup. They never move, so look them up once. */
function spotsOf(track: GpTrack): Spots {
  let spots = spotCache.get(track)
  if (spots) return spots
  const box: number[] = []
  for (const row of track.boxes)
    for (const lane of row.lanes) {
      const p = at(track, row.s, lane, pose)
      box.push(p.x, row.y ?? p.y + BOX_HOVER, p.z)
    }
  const coin: number[] = []
  for (const c of track.coins) {
    const p = at(track, c.s, c.lateral, pose)
    coin.push(p.x, coinHeight(track, c, p.y), p.z)
  }
  spots = { box: Float64Array.from(box), coin: Float64Array.from(coin) }
  spotCache.set(track, spots)
  return spots
}

/** Coins float at `y` when it is given, or above whatever lies below them. */
export function coinHeight(track: GpTrack, coin: GpCoin, ground: number) {
  if (coin.y === undefined) return ground + 0.85
  // Over a gap the authored height is measured from the road.
  return keepsRoad(track, coin.s) ? ground + coin.y : coin.y
}

function keepsRoad(track: GpTrack, s: number) {
  for (let i = 0; i < track.air.length; i++)
    if (s >= track.air[i].s0 && s <= track.air[i].s1) return false
  return true
}

function allocProj(gp: GpState): GpProjectile | null {
  for (let i = 0; i < gp.projectiles.length; i++) {
    const p = gp.projectiles[i]
    if (p.live) continue
    p.id = gp.nextProjId++
    p.live = true
    p.age = 0
    p.bounce = 0
    p.target = -1
    p.vx = 0
    p.vy = 0
    p.vz = 0
    p.i = -1
    return p
  }
  return null
}

function killProj(gp: GpState, p: GpProjectile, tick: number, boom: boolean) {
  if (!p.live) return
  p.live = false
  if (boom) pushEvent(gp, tick, 'explode', p.owner, p.id)
}

function findTrail(gp: GpState, seat: number) {
  for (let i = 0; i < gp.projectiles.length; i++) {
    const p = gp.projectiles[i]
    if (p.live && p.bounce === TRAIL_FLAG && p.owner === seat) return p
  }
  return null
}

function dropHeld(k: GpKart) {
  k.item = null
  k.itemCount = 0
  k.trail = false
}

function clearTrail(gp: GpState, k: GpKart, tick: number, boom: boolean) {
  const p = findTrail(gp, k.seat)
  if (p) killProj(gp, p, tick, boom)
  k.trail = false
}

function placeBehind(k: GpKart, dist: number) {
  const fx = fwdX(k.yaw)
  const fz = fwdZ(k.yaw)
  pose.x = k.x - fx * dist
  pose.y = k.y + 0.28
  pose.z = k.z - fz * dist
}

function spawnTrail(gp: GpState, k: GpKart) {
  if (!k.item) return
  let p = findTrail(gp, k.seat)
  if (!p) p = allocProj(gp)
  if (!p) return
  const kind =
    k.item === 'peel' ? 'peel' : k.item === 'seeker' ? 'seeker' : 'bouncer'
  p.kind = kind
  p.owner = k.seat
  p.bounce = TRAIL_FLAG
  p.target = k.seat
  p.yaw = k.yaw
  placeBehind(k, TRAIL_BACK)
  p.x = pose.x
  p.y = pose.y
  p.z = pose.z
  k.trail = true
}

function fireForward(
  gp: GpState,
  track: GpTrack,
  k: GpKart,
  kind: GpProjectile['kind'],
  speed: number,
  back: boolean,
  tick: number,
) {
  const p = allocProj(gp)
  if (!p) return
  const dir = back ? -1 : 1
  const fx = fwdX(k.yaw) * dir
  const fz = fwdZ(k.yaw) * dir
  p.kind = kind
  p.owner = k.seat
  p.x = k.x + fx * 1.7
  p.y = k.y + 0.45
  p.z = k.z + fz * 1.7
  p.vx = fx * speed
  p.vy = kind === 'pie' ? 7.2 : 0
  p.vz = fz * speed
  p.yaw = back ? wrapPi(k.yaw + Math.PI) : k.yaw
  p.bounce = 0
  p.target = -1
  p.i = k.projI
  // In the air or under water a throw keeps the line the kart is on.
  if (kind !== 'pie' && k.mode !== 'ground')
    p.vy = k.vy * (back ? -1 : 1) * (speed / Math.max(8, speedXZ(k)))
  if (kind === 'seeker' || kind === 'jay') {
    p.target = kind === 'jay' ? leaderSeat(gp) : nextAhead(gp, track, k)
  }
  pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf(kindToItem(kind)))
  if (kind === 'jay') pushEvent(gp, tick, 'jay', k.seat, p.target)
}

function kindToItem(kind: GpProjectile['kind']): GpItemId {
  if (kind === 'peel') return 'peel'
  if (kind === 'seeker') return 'seeker'
  if (kind === 'jay') return 'jay'
  if (kind === 'pie') return 'pie'
  return 'bouncer'
}

function leaderSeat(gp: GpState) {
  let best = gp.karts[0]?.seat ?? 0
  let bestP = -1e12
  for (let i = 0; i < gp.karts.length; i++) {
    const k = gp.karts[i]
    const p = (Math.max(1, k.lap) - 1) * gp.lapLength + k.wrapS
    if (p > bestP || (p === bestP && k.seat < best)) {
      bestP = p
      best = k.seat
    }
  }
  return best
}

function nextAhead(gp: GpState, track: GpTrack, self: GpKart) {
  let best = -1
  let bestD = track.lapLength + 1
  for (let i = 0; i < gp.karts.length; i++) {
    const o = gp.karts[i]
    if (o.seat === self.seat) continue
    const d = dsForward(self.wrapS, o.wrapS, track.lapLength)
    if (d > 0.4 && d < bestD) {
      bestD = d
      best = o.seat
    }
  }
  return best
}

function trailCapable(item: GpItemId | null) {
  return item === 'peel' || item === 'bouncer' || item === 'seeker'
}

/** Clears shells and peels nearby and shoves every rival in range. */
function blowHorn(gp: GpState, k: GpKart, tick: number) {
  const r = gp.tune.hornRadius
  for (let i = 0; i < gp.projectiles.length; i++) {
    const p = gp.projectiles[i]
    if (!p.live || p.owner === k.seat) continue
    if (Math.hypot(p.x - k.x, p.y - k.y, p.z - k.z) > r) continue
    if (p.bounce === TRAIL_FLAG) {
      const owner = gpKart(gp, p.owner)
      dropHeld(owner)
    }
    killProj(gp, p, tick, true)
  }
  for (let i = 0; i < gp.karts.length; i++) {
    const o = gp.karts[i]
    if (o.seat === k.seat || o.mode === 'rescue') continue
    const dx = o.x - k.x
    const dz = o.z - k.z
    const d = Math.hypot(dx, dz)
    if (d > r || Math.abs(o.y - k.y) > r) continue
    if (o.starTicks > 0 || o.invulnTicks > 0) continue
    if (popBubble(gp, o, tick)) continue
    startShock(o, gp.tune)
    o.vx = o.vx * 0.72 + (dx / (d || 1)) * 7
    o.vz = o.vz * 0.72 + (dz / (d || 1)) * 7
    o.invulnTicks = Math.max(o.invulnTicks, 40)
  }
}

function fireItem(
  race: Race,
  track: GpTrack,
  k: GpKart,
  back: boolean,
  tick: number,
) {
  const gp = race.gp as GpState
  const item = k.item
  if (!item) return
  if (k.trail) clearTrail(gp, k, tick, false)
  const tune = gp.tune
  if (item === 'acorn') {
    k.coins = Math.min(10, k.coins + 2)
    dropHeld(k)
    pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf('acorn'))
    pushEvent(gp, tick, 'coin', k.seat, k.coins)
    return
  }
  if (item === 'mushroom' || item === 'tripleMushroom') {
    applyBoost(
      k,
      Math.round(tune.mushroomSec * HZ),
      tune.mushroomMul,
      BOOST_MUSHROOM,
    )
    if (item === 'tripleMushroom' && k.itemCount > 1) {
      k.itemCount--
      if (k.itemCount === 1) k.item = 'mushroom'
    } else dropHeld(k)
    pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf('mushroom'))
    return
  }
  if (item === 'bubble') {
    k.bubbleTicks = BUBBLE_TICKS
    dropHeld(k)
    pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf('bubble'))
    return
  }
  if (item === 'horn') {
    dropHeld(k)
    pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf('horn'))
    blowHorn(gp, k, tick)
    return
  }
  if (item === 'star') {
    k.starTicks = tune.starTicks
    k.starWas = 1
    dropHeld(k)
    pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf('star'))
    pushEvent(gp, tick, 'starOn', k.seat, k.starTicks)
    return
  }
  if (item === 'salmon') {
    k.leapTicks = tune.salmonLeapTicks
    applyBoost(k, tune.salmonLeapTicks, 1.22, BOOST_MUSHROOM)
    if (hopReady(k)) beginHop(gp, k, tick)
    dropHeld(k)
    pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf('salmon'))
    pushEvent(gp, tick, 'leap', k.seat, tune.salmonLeapTicks)
    return
  }
  if (item === 'bolt') {
    const lap = Math.max(1, gp.leaderLap)
    if ((gp.boltLap ?? -1) === lap) return
    gp.boltLap = lap
    const ticks =
      gp.klass === 'picnic' ? tune.lightningPicnicTicks : tune.lightningTicks
    dropHeld(k)
    pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf('bolt'))
    pushEvent(gp, tick, 'bolt', k.seat, ticks)
    for (let i = 0; i < gp.karts.length; i++) {
      const o = gp.karts[i]
      if (o.seat === k.seat) continue
      if (o.starTicks > 0 || popBubble(gp, o, tick)) continue
      o.shrinkTicks = ticks
      dropHeld(o)
      clearTrail(gp, o, tick, true)
      startShock(o, tune)
      pushEvent(gp, tick, 'shrink', o.seat, ticks)
    }
    return
  }
  if (item === 'jay') {
    const lock = Math.round(tune.jayRepeatSec * HZ)
    if (race.tick - (gp.jayTick ?? -9999) < lock) return
    gp.jayTick = race.tick
    const spd = tune.shellJaySpeed * (gp.klass === 'picnic' ? 0.85 : 1)
    fireForward(gp, track, k, 'jay', spd, false, tick)
    dropHeld(k)
    return
  }
  if (item === 'peel') {
    const p = allocProj(gp)
    if (p) {
      p.kind = 'peel'
      p.owner = k.seat
      if (back) {
        const fx = fwdX(k.yaw)
        const fz = fwdZ(k.yaw)
        p.x = k.x + fx * 2.2
        p.y = k.y + 0.28
        p.z = k.z + fz * 2.2
      } else {
        placeBehind(k, PEEL_BACK)
        p.x = pose.x
        p.y = pose.y
        p.z = pose.z
      }
      p.yaw = k.yaw
      p.bounce = 0
      p.i = k.projI
    }
    dropHeld(k)
    pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf('peel'))
    return
  }
  if (item === 'bouncer') {
    const spd = back ? tune.shellBouncerBack : tune.shellBouncerSpeed
    fireForward(gp, track, k, 'bouncer', spd, back, tick)
    dropHeld(k)
    return
  }
  if (item === 'seeker') {
    fireForward(gp, track, k, 'seeker', tune.shellSeekerSpeed, back, tick)
    dropHeld(k)
    return
  }
  if (item === 'pie') {
    fireForward(gp, track, k, 'pie', PIE_SPEED, back, tick)
    dropHeld(k)
    return
  }
}

export function useItem(
  race: Race,
  seat: number,
  back = false,
  hold = false,
  use = false,
) {
  const gp = race.gp
  if (!gp || gp.flow !== 'race') return
  const k = gpKart(gp, seat)
  const tick = race.tick
  const useEdge = use && n0(k.prevUse) === 0
  const holdNow = hold
  k.prevUse = use ? 1 : 0
  k.prevHold = holdNow ? 1 : 0

  if (k.rouletteTicks > 0) {
    const elapsed = gp.tune.rouletteTicks - k.rouletteTicks
    if (useEdge && elapsed >= gp.tune.rouletteStopAfter) {
      k.rouletteTicks = 0
      pushEvent(
        gp,
        tick,
        'rouletteStop',
        seat,
        GP_ITEMS.indexOf(k.item ?? 'acorn'),
      )
    }
    return
  }

  if (holdNow && trailCapable(k.item)) {
    spawnTrail(gp, k)
    return
  }
  if (!holdNow && k.trail && trailCapable(k.item)) {
    const track = gpTrack()
    if (track) fireItem(race, track, k, back, tick)
    return
  }
  if (useEdge) {
    const track = gpTrack()
    if (track) fireItem(race, track, k, back, tick)
  }
}

function hitKart(
  gp: GpState,
  p: GpProjectile,
  k: GpKart,
  tick: number,
  spin: boolean,
) {
  if (k.mode === 'rescue') return false
  if (k.starTicks > 0) return false
  const r = kartRadius(k, gp.tune) + PROJ_R
  const dx = k.x - p.x
  const dy = k.y - p.y
  const dz = k.z - p.z
  if (dx * dx + dz * dz > r * r) return false
  if (dy > 1.8 || dy < -1.8) return false
  if (p.kind === 'pie' && popBubble(gp, k, tick)) {
    killProj(gp, p, tick, true)
    return true
  }
  if (p.kind === 'peel' && k.mode !== 'ground' && k.y > p.y + 0.22) return false
  if (k.trail) {
    const shield = findTrail(gp, k.seat)
    if (shield && shield !== p) {
      killProj(gp, shield, tick, true)
      k.trail = false
      dropHeld(k)
      killProj(gp, p, tick, true)
      return true
    }
  }
  if (p.kind === 'pie') {
    const ticks =
      gp.klass === 'picnic'
        ? gp.tune.pieSplatPicnicTicks
        : gp.tune.pieSplatTicks
    k.pieTicks = ticks
    pushEvent(gp, tick, 'pie', k.seat, ticks)
    killProj(gp, p, tick, true)
    return true
  }
  if (spin) startSpin(gp, k, spinTicksFor(gp), tick)
  killProj(gp, p, tick, true)
  return true
}

function locate(track: GpTrack, p: GpProjectile) {
  project(track, p.x, p.y, p.z, p.i ?? -1, 0, hit)
  p.i = hit.i
}

/** Shells skim the ground, drop off ledges and glance off walls. */
function rollShell(gp: GpState, track: GpTrack, p: GpProjectile, tick: number) {
  locate(track, p)
  const floor = groundHeight(track, hit, p.y) + 0.45
  const wet = p.y < waterLevel(track, hit.s)
  if (p.y <= floor) {
    p.y = floor
    p.vy = Math.max(0, hit.sample.ty * Math.hypot(p.vx, p.vz))
  } else if (!wet) p.vy -= gp.tune.gravity * DT
  corridor(track, hit.s, corr)
  let side: -1 | 0 | 1 = 0
  let edge = 0
  if (hit.lateral - PROJ_R < corr.left) {
    side = -1
    edge = corr.left + PROJ_R
  } else if (hit.lateral + PROJ_R > corr.right) {
    side = 1
    edge = corr.right - PROJ_R
  }
  for (let i = 0; i < track.blocks.length; i++) {
    const b = track.blocks[i]
    if (hit.s < b.s0 || hit.s > b.s1 || p.y > (b.top ?? Infinity)) continue
    if (hit.lateral < b.lat0 - PROJ_R || hit.lateral > b.lat1 + PROJ_R) continue
    side = hit.lateral < (b.lat0 + b.lat1) / 2 ? 1 : -1
    edge = side > 0 ? b.lat0 - PROJ_R : b.lat1 + PROJ_R
  }
  if (!side) return
  const sm = hit.sample
  const rx = -sm.nx
  const rz = -sm.nz
  let vLat = p.vx * rx + p.vz * rz
  if (vLat * side > 0) vLat = -vLat
  const vFwd = p.vx * sm.tx + p.vz * sm.tz
  p.vx = sm.tx * vFwd + rx * vLat
  p.vz = sm.tz * vFwd + rz * vLat
  const push = edge - hit.lateral
  p.x += rx * push
  p.z += rz * push
  p.bounce++
  p.yaw = Math.atan2(p.vx, -p.vz)
  pushEvent(gp, tick, 'bounce', p.owner, p.bounce)
  if (p.bounce > BOUNCE_MAX) killProj(gp, p, tick, true)
}

function steerToward(p: GpProjectile, tx: number, tz: number, rate: number) {
  const dx = tx - p.x
  const dz = tz - p.z
  const want = Math.atan2(dx, -dz)
  const err = wrapPi(want - p.yaw)
  let step = err
  if (step > rate) step = rate
  if (step < -rate) step = -rate
  p.yaw = wrapPi(p.yaw + step)
  const spd = Math.hypot(p.vx, p.vz) || 1
  p.vx = fwdX(p.yaw) * spd
  p.vz = fwdZ(p.yaw) * spd
}

function followTrack(
  track: GpTrack,
  p: GpProjectile,
  speed: number,
  look: number,
) {
  locate(track, p)
  let s = hit.s + look
  if (s >= track.lapLength) s -= track.lapLength
  const lat = hit.lateral
  const lane = clearLane(track, hit.s, s + 6, lat * 0.35, lat, p.y, 1.6)
  at(track, s, lane, pose)
  p.yaw = Math.atan2(pose.x - p.x, -(pose.z - p.z))
  p.vx = fwdX(p.yaw) * speed
  p.vz = fwdZ(p.yaw) * speed
  const floor = groundHeight(track, hit, p.y) + 0.45
  if (p.y < floor) p.y = floor
}

/** Match a target's height, or settle to the road when there is none. */
function trackHeight(p: GpProjectile, y: number, rate: number) {
  p.vy = Math.max(-22, Math.min(22, (y - p.y) * rate))
}

function stepOneProj(
  race: Race,
  track: GpTrack,
  p: GpProjectile,
  tick: number,
) {
  const gp = race.gp as GpState
  const tune = gp.tune
  if (p.bounce === TRAIL_FLAG) {
    const owner = gpKart(gp, p.owner)
    placeBehind(owner, TRAIL_BACK)
    p.x = pose.x
    p.y = pose.y
    p.z = pose.z
    p.yaw = owner.yaw
    p.age++
    if (!owner.trail || owner.item == null) {
      killProj(gp, p, tick, false)
    }
    return
  }

  if (p.kind === 'jay') {
    const spd = tune.shellJaySpeed * (gp.klass === 'picnic' ? 0.85 : 1)
    const lead = gpKart(gp, p.target >= 0 ? p.target : leaderSeat(gp))
    p.target = lead.seat
    const dx = lead.x - p.x
    const dz = lead.z - p.z
    const dist = Math.hypot(dx, dz)
    if (dist < 10) {
      p.yaw = Math.atan2(dx, -dz)
      p.vx = fwdX(p.yaw) * spd
      p.vz = fwdZ(p.yaw) * spd
      p.vy = (lead.y + 0.4 - p.y) * 4
    } else {
      followTrack(track, p, spd, 10)
      trackHeight(p, Math.max(hit.y, waterLevel(track, hit.s)) + 3.1, 5)
    }
    p.x += p.vx * DT
    p.y += p.vy * DT
    p.z += p.vz * DT
    p.age++
    if (dist < JAY_BLAST - 1 && Math.abs(lead.y - p.y) < 3 && p.age > 12) {
      for (let i = 0; i < gp.karts.length; i++) {
        const k = gp.karts[i]
        const d = Math.hypot(k.x - p.x, k.y - p.y, k.z - p.z)
        if (d <= JAY_BLAST) startSpin(gp, k, spinTicksFor(gp), tick)
      }
      killProj(gp, p, tick, true)
    } else if (p.age > 18 * HZ) killProj(gp, p, tick, true)
    return
  }

  if (p.kind === 'seeker') {
    const spd = tune.shellSeekerSpeed
    let target = p.target >= 0 ? gpKart(gp, p.target) : null
    if (!target || target.seat === p.owner) {
      const owner = gpKart(gp, p.owner)
      const nxt = nextAhead(gp, track, owner)
      p.target = nxt
      target = nxt >= 0 ? gpKart(gp, nxt) : null
    }
    if (target) {
      const dx = target.x - p.x
      const dz = target.z - p.z
      const dist = Math.hypot(dx, dz)
      const want = Math.atan2(dx, -dz)
      const err = Math.abs(wrapPi(want - p.yaw))
      if (dist < SEEKER_HOME && err < SEEKER_CONE)
        steerToward(p, target.x, target.z, 0.18)
      else followTrack(track, p, spd, 8)
      trackHeight(p, dist < SEEKER_HOME ? target.y + 0.45 : hit.y + 0.45, 6)
    } else {
      followTrack(track, p, spd, 8)
      trackHeight(p, hit.y + 0.45, 6)
    }
    const mag = Math.hypot(p.vx, p.vz) || 1
    p.vx *= spd / mag
    p.vz *= spd / mag
  } else if (p.kind === 'pie') {
    p.vy -= tune.gravity * DT
  } else if (p.kind === 'peel') {
    // Dropped in the air it falls; dropped under water it drifts down.
    locate(track, p)
    const floor = groundHeight(track, hit, p.y) + 0.28
    const wet = p.y < waterLevel(track, hit.s)
    if (p.y > floor + 0.02)
      p.vy = wet ? Math.max(-0.7, p.vy - 2 * DT) : p.vy - tune.gravity * DT
    else {
      p.y = floor
      p.vy = 0
    }
  }

  p.x += p.vx * DT
  p.y += p.vy * DT
  p.z += p.vz * DT
  p.age++

  if (p.kind === 'bouncer') {
    rollShell(gp, track, p, tick)
    if (!p.live) return
    if (p.age >= BOUNCE_LIFE) {
      killProj(gp, p, tick, true)
      return
    }
  }
  if (p.kind === 'seeker' && p.age >= 12 * HZ) {
    killProj(gp, p, tick, true)
    return
  }
  if (p.kind === 'peel' && p.age >= PEEL_LIFE) {
    killProj(gp, p, tick, false)
    return
  }
  if (p.kind === 'pie') {
    for (let i = 0; i < gp.karts.length; i++) {
      const k = gp.karts[i]
      if (k.seat === p.owner && p.age < OWNER_SAFE) continue
      hitKart(gp, p, k, tick, false)
      if (!p.live) return
    }
    locate(track, p)
    const gh = groundHeight(track, hit, p.y)
    if (p.y <= gh + 0.2 || p.age > 4 * HZ) {
      if (p.live) killProj(gp, p, tick, true)
      return
    }
  }

  for (let i = 0; i < gp.karts.length; i++) {
    const k = gp.karts[i]
    if (k.seat === p.owner && p.age < OWNER_SAFE) continue
    if (p.kind === 'peel' || p.kind === 'bouncer' || p.kind === 'seeker') {
      hitKart(gp, p, k, tick, true)
      if (!p.live) return
    }
  }
}

export function stepProjectiles(race: Race, track: GpTrack) {
  const gp = race.gp
  if (!gp) return
  const tick = race.tick
  let last = 0
  for (let n = 0; n < gp.projectiles.length; n++) {
    let best = -1
    let bestId = 0x7fffffff
    for (let i = 0; i < gp.projectiles.length; i++) {
      const p = gp.projectiles[i]
      if (!p.live) continue
      if (p.id > last && p.id < bestId) {
        best = i
        bestId = p.id
      }
    }
    if (best < 0) break
    stepOneProj(race, track, gp.projectiles[best], tick)
    last = bestId
  }
}

const MULTI: { [K in GpItemId]?: number } = { tripleMushroom: 3 }

function pickupBoxes(race: Race, track: GpTrack) {
  const gp = race.gp as GpState
  const tick = race.tick
  const at3 = spotsOf(track).box
  for (let i = 0; i < gp.karts.length; i++) {
    const k = gp.karts[i]
    if (k.mode === 'rescue') continue
    const r = kartRadius(k, gp.tune) + BOX_PAD
    const r2 = r * r
    for (let b = 0; b < gp.boxes.length; b++) {
      const dx = k.x - at3[b * 3]
      if (dx > r || dx < -r) continue
      const dz = k.z - at3[b * 3 + 2]
      if (dx * dx + dz * dz > r2) continue
      const dy = k.y - at3[b * 3 + 1]
      const box = gp.boxes[b]
      if (dy > 2.4 || dy < -2.4 || box.cool > 0) continue
      box.cool = gp.tune.boxRespawn
      pushEvent(gp, tick, 'box', k.seat, box.id)
      if (k.item != null || k.rouletteTicks > 0) continue
      const n = n0(k.pickups)
      k.item = rollGpItem(race, k.seat, box.id, Math.max(1, k.lap), n)
      k.itemCount = MULTI[k.item] ?? 1
      k.pickups = n + 1
      k.rouletteTicks = gp.tune.rouletteTicks
      pushEvent(gp, tick, 'roulette', k.seat, GP_ITEMS.indexOf(k.item))
    }
  }
}

function pickupCoins(race: Race, track: GpTrack) {
  const gp = race.gp as GpState
  const at3 = spotsOf(track).coin
  for (let i = 0; i < gp.karts.length; i++) {
    const k = gp.karts[i]
    if (k.mode === 'rescue') continue
    // Coins float in open air and water too, so reach a little further there.
    const free = k.mode === 'glide' || k.mode === 'swim'
    const r = kartRadius(k, gp.tune) + COIN_PAD + (free ? 0.8 : 0)
    const r2 = r * r
    for (let c = 0; c < gp.coins.length; c++) {
      const dx = k.x - at3[c * 3]
      if (dx > r || dx < -r) continue
      const dz = k.z - at3[c * 3 + 2]
      if (dx * dx + dz * dz > r2) continue
      const dy = k.y - at3[c * 3 + 1]
      const coin = gp.coins[c]
      if (dy > COIN_Y || dy < -COIN_Y || coin.cool > 0) continue
      coin.cool = gp.tune.coinRespawn
      if (k.coins < 10) k.coins++
      pushEvent(gp, race.tick, 'coin', k.seat, k.coins)
    }
  }
}

export function stepItems(
  race: Race,
  inputs: ReadonlyMap<number, Input>,
  track: GpTrack,
) {
  const gp = race.gp
  if (!gp) return
  const tick = race.tick
  void inputs

  for (let i = 0; i < gp.boxes.length; i++)
    if (gp.boxes[i].cool > 0) gp.boxes[i].cool--
  for (let i = 0; i < gp.coins.length; i++)
    if (gp.coins[i].cool > 0) gp.coins[i].cool--

  for (let i = 0; i < gp.karts.length; i++) {
    const k = gp.karts[i]
    if (k.rouletteTicks > 0) {
      k.rouletteTicks--
      if (k.rouletteTicks <= 0) {
        k.rouletteTicks = 0
        pushEvent(
          gp,
          tick,
          'rouletteStop',
          k.seat,
          GP_ITEMS.indexOf(k.item ?? 'acorn'),
        )
      }
    }
    if (n0(k.starWas) > 0 && k.starTicks <= 0) {
      k.starWas = 0
      pushEvent(gp, tick, 'starOff', k.seat)
    }
    let pieFresh = false
    for (let e = 0; e < gp.events.length; e++)
      if (gp.events[e].kind === 'pie' && gp.events[e].seat === k.seat)
        pieFresh = true
    if (!pieFresh && n0(k.pieTicks) > 0) k.pieTicks = n0(k.pieTicks) - 1
    if (n0(k.pieTicks) > 0) {
      const v = speedXZ(k)
      if (v > 1) {
        k.vx *= 0.82
        k.vz *= 0.82
      }
    }
    if (n0(k.leapTicks) > 0) k.leapTicks = n0(k.leapTicks) - 1
  }

  pickupBoxes(race, track)
  pickupCoins(race, track)
}
