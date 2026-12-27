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
  hitOf,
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
import { FAR_ROLL, isFar, startCarry } from './together'
import { rideOf } from './rides'
import { chartOf, handBack, lend, share, twice } from './rides/mag'
import { cableAt } from './rides/rail'
import { gpTrack } from './session'
import {
  at,
  clearLane,
  groundHeight,
  otherFloor,
  project,
  type GpAtPose,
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

/** Metres from the road to the middle of an item box. */
export const BOX_HOVER = 1.55
/** How far beside a kart a box may be for a driver who can use it. */
const BOX_PAD = 2
/** How near a box has to be to break when its item is of no use. */
const BOX_TOUCH = 1.25
const COIN_PAD = 0.85
const COIN_Y = 2.6
const TRAIL_BACK = 1.5
const PEEL_BACK = 1.6
const PEEL_LIFE = 20 * HZ
const SEEKER_HOME = 48
const SEEKER_CONE = (28 * Math.PI) / 180
const JAY_BLAST = 4.2
const OWNER_SAFE = 30
const PROJ_R = 0.48
const TRAIL_FLAG = -1
const BUBBLE_TICKS = 11 * HZ

// Weights by race position, leader first. Every column adds up to 100.
const ROLL: readonly (readonly [GpItemId, ...number[]])[] = [
  ['peel', 34, 16, 8, 3],
  ['seeker', 0, 22, 22, 14],
  ['mushroom', 22, 22, 22, 20],
  ['bubble', 26, 16, 9, 5],
  ['horn', 18, 12, 6, 3],
  ['salmon', 0, 12, 17, 20],
  ['jay', 0, 0, 8, 15],
  ['star', 0, 0, 8, 20],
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
  place: number,
  seats: number,
  lap: number,
  firstRow: boolean,
  far: boolean,
) {
  const col = tableCol(place, seats)
  let sum = 0
  for (let i = 0; i < ROLL.length; i++) {
    const id = ROLL[i][0]
    let w = far ? (FAR_ROLL[id] ?? 0) : (ROLL[i][col + 1] as number)
    if (firstRow && lap <= 1 && place <= 2 && (id === 'jay' || id === 'star'))
      w = 0
    weights[i] = w
    sum += w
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
  const sum = fillWeights(
    place,
    gp.karts.length,
    lap,
    firstRow,
    isFar(race, seat),
  )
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
      box.push(p.x, boxHeight(track, row, lane, p.y), p.z)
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

/** Boxes float at `y`, or above the road or the cable below them. */
export function boxHeight(
  track: GpTrack,
  row: GpTrack['boxes'][number],
  lane: number,
  ground: number,
) {
  return row.y ?? ground + (cableAt(track, row.s, lane) ?? 0) + BOX_HOVER
}

/** Coins float at `y` when it is given, or above whatever lies below them. */
export function coinHeight(track: GpTrack, coin: GpCoin, ground: number) {
  if (coin.y === undefined)
    return ground + (cableAt(track, coin.s, coin.lateral) ?? 0) + 0.85
  // Over a gap the authored height is measured from the road, but for flyers
  // and swimmers from the sea.
  return keepsRoad(track, coin.s) ? ground + coin.y : coin.y
}

function keepsRoad(track: GpTrack, s: number) {
  const over = (r: { s0: number; s1: number }) => s >= r.s0 && s <= r.s1
  return !track.air.some(over) && !track.water.some(over)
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
    p.flat = p.hang = undefined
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
  p.kind = k.item === 'peel' ? 'peel' : 'seeker'
  p.owner = k.seat
  p.bounce = TRAIL_FLAG
  p.target = k.seat
  p.yaw = k.yaw
  placeBehind(k, TRAIL_BACK)
  p.x = pose.x
  p.y = pose.y
  p.z = pose.z
  share(p, k)
  k.trail = true
}

function fireForward(
  gp: GpState,
  track: GpTrack,
  k: GpKart,
  kind: 'seeker' | 'jay',
  speed: number,
  tick: number,
) {
  const p = allocProj(gp)
  if (!p) return
  const fx = fwdX(k.yaw)
  const fz = fwdZ(k.yaw)
  p.kind = kind
  p.owner = k.seat
  p.x = k.x + fx * 1.7
  p.y = k.y + 0.45
  p.z = k.z + fz * 1.7
  p.vx = fx * speed
  p.vy = 0
  p.vz = fz * speed
  p.yaw = k.yaw
  p.bounce = 0
  p.target = -1
  p.i = k.projI
  share(p, k)
  // In the air or under water a throw keeps the line the kart is on.
  if (k.mode !== 'ground') p.vy = k.vy * (speed / Math.max(8, speedXZ(k)))
  p.target = kind === 'jay' ? leaderSeat(gp) : nextAhead(gp, track, k)
  pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf(kind))
  if (kind === 'jay') pushEvent(gp, tick, 'jay', k.seat, p.target)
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
  return item === 'peel' || item === 'seeker'
}

/** Clears shells and peels nearby and shoves every rival in range. */
function blowHorn(gp: GpState, k: GpKart, tick: number) {
  const r = gp.tune.hornRadius
  for (let i = 0; i < gp.projectiles.length; i++) {
    const p = gp.projectiles[i]
    if (!p.live || p.owner === k.seat) continue
    lend(k, p)
    const far = Math.hypot(p.x - k.x, p.y - k.y, p.z - k.z) > r
    handBack()
    if (far) continue
    if (p.bounce === TRAIL_FLAG) {
      const owner = gpKart(gp, p.owner)
      dropHeld(owner)
    }
    killProj(gp, p, tick, true)
  }
  for (let i = 0; i < gp.karts.length; i++) {
    const o = gp.karts[i]
    if (o.seat === k.seat || o.mode === 'rescue') continue
    lend(k, o)
    honkAt(gp, k, o, r, tick)
    handBack()
  }
}

function honkAt(gp: GpState, k: GpKart, o: GpKart, r: number, tick: number) {
  const dx = o.x - k.x
  const dz = o.z - k.z
  const d = Math.hypot(dx, dz)
  if (d > r || Math.abs(o.y - k.y) > r) return
  if (otherFloor(gp, k.wrapS, k.y, o.wrapS, o.y, d)) return
  if (o.starTicks > 0 || o.invulnTicks > 0) return
  if (popBubble(gp, o, tick)) return
  startShock(o, gp.tune)
  struck(gp, o, k.seat, 'horn', tick)
  o.vx = o.vx * 0.72 + (dx / (d || 1)) * 7
  o.vz = o.vz * 0.72 + (dz / (d || 1)) * 7
  o.invulnTicks = Math.max(o.invulnTicks, 40)
}

function fireItem(race: Race, track: GpTrack, k: GpKart, tick: number) {
  const gp = race.gp as GpState
  const item = k.item
  if (!item) return
  if (k.trail) clearTrail(gp, k, tick, false)
  const tune = gp.tune
  if (item === 'mushroom') {
    applyBoost(
      k,
      Math.round(tune.mushroomSec * HZ),
      tune.mushroomMul,
      BOOST_MUSHROOM,
    )
    dropHeld(k)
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
    if (isFar(race, k.seat)) startCarry(k)
    return
  }
  if (item === 'jay') {
    const lock = Math.round(tune.jayRepeatSec * HZ)
    if (race.tick - (gp.jayTick ?? -9999) < lock) return
    gp.jayTick = race.tick
    const spd = tune.shellJaySpeed * (gp.klass === 'picnic' ? 0.85 : 1)
    fireForward(gp, track, k, 'jay', spd, tick)
    dropHeld(k)
    return
  }
  if (item === 'peel') {
    const p = allocProj(gp)
    if (p) {
      p.kind = 'peel'
      p.owner = k.seat
      placeBehind(k, PEEL_BACK)
      p.x = pose.x
      p.y = pose.y
      p.z = pose.z
      p.yaw = k.yaw
      p.bounce = 0
      p.i = k.projI
      share(p, k)
      // Dropped on a cable, it hangs there.
      p.hang = k.mode === 'rail' || undefined
    }
    dropHeld(k)
    pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf('peel'))
    return
  }
  if (item === 'seeker') {
    fireForward(gp, track, k, 'seeker', tune.shellSeekerSpeed, tick)
    dropHeld(k)
    return
  }
}

export function useItem(race: Race, seat: number, hold = false, use = false) {
  const gp = race.gp
  if (!gp || gp.flow !== 'race') return
  const k = gpKart(gp, seat)
  const tick = race.tick
  const useEdge = use && n0(k.prevUse) === 0
  const holdNow = hold
  k.prevUse = use ? 1 : 0
  k.prevHold = holdNow ? 1 : 0
  // Out of a cannon everybody keeps what they have for the landing.
  const from = gpTrack()
  if (from?.rides && rideOf(from, k)?.kind === 'cannon') return

  if (k.rouletteTicks > 0) {
    const elapsed = gp.tune.rouletteTicks - k.rouletteTicks
    if (useEdge && elapsed >= gp.tune.rouletteStopAfter) {
      k.rouletteTicks = 0
      pushEvent(
        gp,
        tick,
        'rouletteStop',
        seat,
        GP_ITEMS.indexOf(k.item ?? 'peel'),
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
    if (track) fireItem(race, chartOf(track, k), k, tick)
    return
  }
  if (useEdge) {
    const track = gpTrack()
    if (track) fireItem(race, chartOf(track, k), k, tick)
  }
}

/** Names who did it and with what, for both drivers' screens. */
function struck(
  gp: GpState,
  k: GpKart,
  by: number,
  item: GpItemId,
  tick: number,
) {
  pushEvent(gp, tick, 'struck', k.seat, by, GP_ITEMS.indexOf(item))
}

function spinOut(
  gp: GpState,
  k: GpKart,
  by: number,
  item: GpItemId,
  tick: number,
) {
  const was = k.mode
  startSpin(gp, k, spinTicksFor(gp), tick)
  if (k.mode === 'spin' && was !== 'spin') struck(gp, k, by, item, tick)
}

function hitKart(gp: GpState, p: GpProjectile, k: GpKart, tick: number) {
  if (k.mode === 'rescue') return false
  if (k.starTicks > 0) return false
  const r = kartRadius(k, gp.tune) + PROJ_R
  const dx = k.x - p.x
  const dy = k.y - p.y
  const dz = k.z - p.z
  if (dx * dx + dz * dz > r * r) return false
  if (dy > 1.8 || dy < -1.8) return false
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
  spinOut(gp, k, p.owner, p.kind, tick)
  killProj(gp, p, tick, true)
  return true
}

function locate(track: GpTrack, p: GpProjectile) {
  project(track, p.x, p.y, p.z, p.i ?? -1, 0, hit)
  p.i = hit.i
}

/** Is the target upstairs or downstairs, however near it looks on the map? */
function elsewhere(track: GpTrack, p: GpProjectile, k: GpKart, near: number) {
  const s = track.samples[p.i ?? k.projI].s
  return otherFloor(track, s, p.y, k.wrapS, k.y, near)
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
    share(p, owner)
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
    lend(p, lead)
    const dx = lead.x - p.x
    const dz = lead.z - p.z
    const dist = Math.hypot(dx, dz)
    if (dist < 10 && !elsewhere(track, p, lead, dist)) {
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
    const near = dist < JAY_BLAST - 1 && Math.abs(lead.y - p.y) < 3
    handBack()
    if (near && p.age > 12) {
      for (let i = 0; i < gp.karts.length; i++) {
        const k = gp.karts[i]
        lend(p, k)
        const d = Math.hypot(k.x - p.x, k.y - p.y, k.z - p.z)
        if (d <= JAY_BLAST) spinOut(gp, k, p.owner, 'jay', tick)
        handBack()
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
      locate(track, p)
      lend(p, target)
      const dx = target.x - p.x
      const dz = target.z - p.z
      const dist = Math.hypot(dx, dz)
      const want = Math.atan2(dx, -dz)
      const err = Math.abs(wrapPi(want - p.yaw))
      const near = dist < SEEKER_HOME && !elsewhere(track, p, target, dist)
      if (near && err < SEEKER_CONE) steerToward(p, target.x, target.z, 0.18)
      else followTrack(track, p, spd, 8)
      trackHeight(p, near ? target.y + 0.45 : hit.y + 0.45, 6)
      handBack()
    } else {
      followTrack(track, p, spd, 8)
      trackHeight(p, hit.y + 0.45, 6)
    }
    const mag = Math.hypot(p.vx, p.vz) || 1
    p.vx *= spd / mag
    p.vz *= spd / mag
  } else if (p.kind === 'peel') {
    // Dropped in the air it falls; dropped under water it drifts down.
    locate(track, p)
    const floor = groundHeight(track, hit, p.y) + 0.28
    const wet = p.y < waterLevel(track, hit.s)
    if (p.hang) p.vy = 0
    else if (p.y > floor + 0.02)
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

  if (p.kind === 'seeker' && p.age >= 12 * HZ) {
    killProj(gp, p, tick, true)
    return
  }
  if (p.kind === 'peel' && p.age >= PEEL_LIFE) {
    killProj(gp, p, tick, false)
    return
  }
  for (let i = 0; i < gp.karts.length; i++) {
    const k = gp.karts[i]
    if (k.seat === p.owner && p.age < OWNER_SAFE) continue
    lend(p, k)
    hitKart(gp, p, k, tick)
    handBack()
    if (!p.live) return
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
    const p = gp.projectiles[best]
    stepOneProj(race, chartOf(track, p), p, tick)
    last = bestId
  }
}

function pickupBoxes(race: Race, track: GpTrack, k: GpKart) {
  const gp = race.gp as GpState
  const tick = race.tick
  const at3 = spotsOf(track).box
  // Whoever has an item only breaks what they touch, and leaves the rest of the
  // row to others.
  const full = k.item != null || k.rouletteTicks > 0
  // Flyers and swimmers have a height to find too, so they reach further.
  const free = k.mode === 'glide' || k.mode === 'swim'
  const r =
    kartRadius(k, gp.tune) + (full ? BOX_TOUCH : BOX_PAD + (free ? 0.8 : 0))
  const high = free ? 3.2 : 2.4
  // Between two boxes the nearer one is enough.
  let near = r * r
  let found = -1
  for (let b = 0; b < gp.boxes.length; b++) {
    const dx = k.x - at3[b * 3]
    if (dx > r || dx < -r) continue
    const dz = k.z - at3[b * 3 + 2]
    const d2 = dx * dx + dz * dz
    if (d2 > near) continue
    const dy = k.y - at3[b * 3 + 1]
    if (dy > high || dy < -high || gp.boxes[b].cool > 0) continue
    near = d2
    found = b
  }
  if (found < 0) return
  const box = gp.boxes[found]
  box.cool = gp.tune.boxRespawn
  pushEvent(gp, tick, 'box', k.seat, box.id)
  if (full) return
  const n = n0(k.pickups)
  k.item = rollGpItem(race, k.seat, box.id, Math.max(1, k.lap), n)
  k.pickups = n + 1
  k.rouletteTicks = gp.tune.rouletteTicks
  pushEvent(gp, tick, 'roulette', k.seat, GP_ITEMS.indexOf(k.item))
}

function pickupCoins(race: Race, track: GpTrack, k: GpKart) {
  const gp = race.gp as GpState
  const at3 = spotsOf(track).coin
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
          GP_ITEMS.indexOf(k.item ?? 'peel'),
        )
      }
    }
    if (n0(k.starWas) > 0 && k.starTicks <= 0) {
      k.starWas = 0
      pushEvent(gp, tick, 'starOff', k.seat)
    }
    if (n0(k.leapTicks) > 0) k.leapTicks = n0(k.leapTicks) - 1
  }

  for (const take of [pickupBoxes, pickupCoins])
    for (let i = 0; i < gp.karts.length; i++) {
      const k = gp.karts[i]
      if (k.mode === 'rescue') continue
      const road = chartOf(track, k)
      twice(road, k, hitOf(k.seat), () => take(race, road, k))
    }
}
