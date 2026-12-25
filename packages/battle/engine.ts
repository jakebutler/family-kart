import type { Input } from '../contracts'
import { applyRocketGo, landTrick, sampleRocket } from '../gp/boosts'
import { gpSample, hashGp, hashStr, hashTune } from '../gp/hash'
import {
  BOOST_MUSHROOM,
  BOOST_PAD,
  BOOST_TRICK,
  driveBrake,
  driveSteer,
  fwdX,
  fwdZ,
  HZ,
  popBubble,
  pushEvent,
  resetPhysicsScratch,
  resolveContacts,
  speedXZ,
  spinTicksFor,
  startSpin,
} from '../gp/physics'
import { blankKart, blankProj } from '../gp/race'
import { statsFor } from '../gp/stats'
import { clampTune, DEFAULT_TUNE } from '../gp/tune'
import type { GpClass, GpKart, GpState, GpTune } from '../gp/types'
import type { Race } from '../sim'
import { stepAim } from './aim'
import {
  DARK_WARN,
  FLOATS,
  floating,
  RATTLE,
  readControls,
  settle,
  stepKart,
  takePads,
} from './drive'
import {
  carryHeld,
  dropPeel,
  letGo,
  pressItem,
  stepShells,
  takeBoxes,
} from './items'
import { navOf } from './nav'
import { arenaOf } from './session'
import {
  groundAt,
  nearestRoom,
  placeSliders,
  sight,
  spaceOf,
  type Space,
} from './space'
import {
  CAUSES,
  MOST_BALLOONS,
  PRANK_EVERY,
  START_BALLOONS,
  type ArenaDef,
  type ArenaKey,
  type BattleDriver,
  type BattleState,
  type Cause,
} from './types'

/** How long nothing can touch a driver who has just lost a balloon. */
export const MERCY = Math.round(2.8 * HZ)
/** When the last part begins, and when it is over whatever happens. */
export const SUDDEN_AT = 90 * HZ
export const LIMIT = 150 * HZ
/** Children lose interest sooner, and hit each other less often at the end. */
const LIMIT_EASY = 120 * HZ
/** On Family the last part begins earlier: small children want another go. */
const SUDDEN_EASY = 68 * HZ
/** How long the ring takes to close. */
const CLOSING = 28 * HZ
const limitOf = (st: BattleState) => (st.level === 'easy' ? LIMIT_EASY : LIMIT)
const suddenAt = (st: BattleState) =>
  st.level === 'easy' ? SUDDEN_EASY : SUDDEN_AT
/** Walls: every so often, after a warning, and how long they take. */
export const SLIDE_EVERY = 25 * HZ
export const SLIDE_WARN = Math.round(2.6 * HZ)
export const SLIDE_TICKS = Math.round(2.4 * HZ)
/** Time in the dark until it costs a balloon. */
export const DREAD = Math.round(3.2 * HZ)
/** The paw: warning, blow and way back. */
export const PAW_WARN = Math.round(1.35 * HZ)
export const PAW_HIT = 10
export const PAW_BACK = 50
/** The moments after the last pop, until the results. */
export const ENCORE = 84
const SHAKE_EVERY = 24 * HZ

export type BattleInit = {
  arena: ArenaKey
  klass: GpClass
  tune?: GpTune
  assists: boolean[]
  autoGas: boolean[]
  autoItem?: boolean[]
  wallSoft?: boolean[]
  seatClass?: GpClass[]
  builds?: number[]
  level?: BattleState['level']
}

/** How fast karts turn here, in radians a second, slow and at full speed. */
const TURN_LOW = 2.85
const TURN_TOP = 2.5

/** The rules of the road for an arena: a Grand Prix with a tighter wheel. */
export function battleTune(tune: GpTune | undefined, def: ArenaDef): GpTune {
  const t = clampTune(tune ?? ({} as GpTune))
  void def
  return {
    ...t,
    // Tighter than on a road: one wants to face somebody, and at once.
    turnRatePeak: TURN_LOW,
    turnRateFloor: TURN_TOP,
    steerSpeedFalloff: 0.2,
    wallRestitution: 0.16,
    wallSpeedLoss: 0.1,
    wallSlideKeep: 0.98,
    wallAlign: 0.5,
    mushroomMul: 1.62,
    mushroomSec: 1.15,
    padBoostMul: 1.45,
    padBoostSec: 0.8,
    trickBoostMul: 1.3,
    trickBoostSec: 0.6,
    starVmax: 1.22,
    starTicks: 330,
    boxRespawn: 150,
    rouletteTicks: 48,
    rouletteStopAfter: 20,
  }
}

function blankDriver(seat: number): BattleDriver {
  return {
    seat,
    balloons: 0,
    pops: 0,
    steals: 0,
    out: -1,
    gone: true,
    room: 0,
    trips: 0,
    portalCool: 0,
    lastFoe: -1,
    grudge: -1,
    prank: 0,
    safeX: 0,
    safeY: 0,
    safeZ: 0,
    safeYaw: 0,
    dread: 0,
    stuck: 0,
    fromX: 0,
    fromZ: 0,
    thud: -99,
    on: -1,
    aim: -1,
    aimT: 0,
    locked: false,
    shots: 0,
    glance: 0,
    glanceT: 0,
  }
}

const REST: Input = { steer: 0, brake: false }

export function initBattle(race: Race, init: BattleInit) {
  const def = arenaOf(init.arena)
  // Worked out here, and not when the lights go green.
  navOf(def)
  const tune = battleTune(init.tune, def)
  resetPhysicsScratch(4)
  const drivers = [0, 1, 2, 3].map(blankDriver)
  const karts: GpKart[] = race.karts.map((legacy, i) => {
    const { seat } = legacy
    const build = init.builds?.[seat] ?? seat
    const k = blankKart(seat, build, init.seatClass?.[seat] ?? init.klass, tune)
    // Slower, but off the line just as quickly.
    k.stats = {
      ...k.stats,
      speed: k.stats.speed * def.pace,
      accel: k.stats.accel * def.pace,
      // How well it handles on a road counts here too, on top of the tight wheel.
      turnRate:
        TURN_LOW * (statsFor(build).turnRate / DEFAULT_TUNE.turnRatePeak),
    }
    const p = def.spawns[(i + 2 * race.seed) % def.spawns.length]
    k.x = p.x
    k.z = p.z
    k.yaw = p.yaw
    const room = nearestRoom(def, p.x, p.z)
    k.y = groundAt(def.rooms[room], p.x, p.z)
    Object.assign(drivers[seat], {
      balloons: START_BALLOONS,
      gone: false,
      room,
      safeX: k.x,
      safeY: k.y,
      safeZ: k.z,
      safeYaw: k.yaw,
    })
    Object.assign(legacy, {
      s: 0,
      x: 0,
      v: 0,
      turn: 0,
      next: 0,
      finish: null,
      retired: false,
      resets: 0,
    })
    return k
  })
  const gp: GpState = {
    v: 1,
    key: def.key,
    trackHash: hashStr(JSON.stringify(def)).toString(16),
    tune,
    tuneHash: hashTune(tune),
    liveTune: false,
    flow: 'countdown',
    flowTick: 0,
    countdownTick: 0,
    lapLength: 1,
    laps: 1,
    klass: init.klass,
    karts,
    projectiles: Array.from({ length: 40 }, (_, i) => blankProj(i + 1)),
    nextProjId: 41,
    boxes: def.boxes.map((_, id) => ({ id, cool: 0 })),
    coins: [],
    events: [],
    eventCap: 64,
    leaderLap: 0,
    finished: 0,
    hazards: true,
    assists: init.assists.slice(),
    autoGas: init.autoGas.slice(),
    cornering: 0,
    autoItem: init.autoItem?.slice(),
    wallSoft: init.wallSoft?.slice(),
    seatClass: init.seatClass?.slice(),
  }
  const st: BattleState = {
    arena: def.key,
    drivers,
    clock: -1,
    pattern: 0,
    slide: -1,
    out: {},
    flapTick: def.flaps.map(() => -9999),
    flapDir: def.flaps.map(() => 1),
    cat: { mood: 'sleep', stir: 0, swat: -1, t: 0, next: 14 * HZ },
    shake: { room: -1, t: 0, next: 13 * HZ },
    spare: { at: -1, next: SPARE_FIRST * HZ },
    sudden: -1,
    dark: def.rooms.map(() => 0),
    ring: 0,
    winners: [],
    hits: [],
    level: init.level ?? 'normal',
  }
  def.blocks.forEach((b, i) => {
    if (b.slide) st.out[i] = 0
  })
  race.gp = gp
  race.battle = st
  race.deadline = Math.round((LIMIT / HZ) * 1000)
  race.done = false
  race.tick = 0
}

/** Is this seat still in it? */
export function standing(race: Race, seat: number) {
  const d = race.battle?.drivers[seat]
  return !!d && !d.gone && d.balloons > 0
}

export function battleClock(race: Race) {
  return Math.max(0, race.battle?.clock ?? 0)
}

/** Seconds until the last part begins, or until the end once it has. */
export function secondsLeft(race: Race) {
  const st = race.battle!
  const to = st.sudden >= 0 ? limitOf(st) : suddenAt(st)
  return Math.max(0, Math.ceil((to - Math.max(0, st.clock)) / HZ))
}

/** Everyone from first to last. Pops decide between equals who are in. */
export function battleOrder(race: Race) {
  const { drivers } = race.battle!
  return race.karts.slice().sort((a, b) => {
    const p = drivers[a.seat]
    const q = drivers[b.seat]
    return (
      q.balloons - p.balloons ||
      (p.gone ? 1 : 0) - (q.gone ? 1 : 0) ||
      (p.balloons ? 0 : q.out - p.out) ||
      q.pops - p.pops ||
      a.seat - b.seat
    )
  })
}

/** 1 for the best. Those who went out in the same moment share a place. */
export function battlePlace(race: Race, seat: number) {
  const { drivers } = race.battle!
  const me = drivers[seat]
  let place = 1
  for (const { seat: other } of race.karts) {
    const d = drivers[other]
    if (d === me) continue
    if (
      d.balloons > me.balloons ||
      (d.balloons === me.balloons &&
        (d.balloons ? d.pops > me.pops : d.out > me.out))
    )
      place++
  }
  return place
}

/** Somebody leaves the game for good. */
export function leaveBattle(race: Race, seat: number) {
  const st = race.battle
  const d = st?.drivers[seat]
  const k = race.karts.find((o) => o.seat === seat)
  if (!st || !d || !k || d.gone) return
  d.gone = true
  if (d.balloons > 0) {
    d.balloons = 0
    d.out = race.tick
  }
  k.retired = true
  const kart = race.gp!.karts.find((o) => o.seat === seat)
  if (kart) letGo(race.gp!, kart)
  settleScore(race)
}

function settleScore(race: Race, over = false) {
  const st = race.battle!
  const gp = race.gp!
  if (race.done) return
  if (gp.flow === 'finish') {
    if (gp.flowTick >= ENCORE) race.done = true
    return
  }
  const left = race.karts.filter((k) => standing(race, k.seat))
  if (left.length > 1 && !over) return
  // Alone in the arena, there is nobody to beat.
  if (race.karts.length === 1 && left.length === 1 && !over) return
  if (left.length) {
    const best = battleOrder(race).filter((k) => left.includes(k))
    st.winners = best
      .filter((k) => battlePlace(race, k.seat) === 1)
      .map((k) => k.seat)
  } else {
    const last = Math.max(...st.drivers.map((d) => (d.gone ? -1 : d.out)))
    st.winners = race.karts
      .filter((k) => {
        const d = st.drivers[k.seat]
        return !d.gone && d.out === last
      })
      .map((k) => k.seat)
  }
  gp.flow = 'finish'
  gp.flowTick = 0
}

/** How fast time runs, 1 as a rule. The last pop is seen in slow motion. */
export function battlePace(race: Race) {
  const { gp } = race
  if (!race.battle || gp?.flow !== 'finish') return 1
  const t = gp.flowTick / ENCORE
  return t < 0.42 ? 0.26 : Math.min(1, 0.26 + (t - 0.42) * 1.6)
}

/** On Family nobody goes out before this. */
const EARLY = 40 * HZ

/** Takes a balloon, unless something protects the driver. */
function pop(race: Race, seat: number, by: number, cause: Cause) {
  const gp = race.gp!
  const st = race.battle!
  const tick = race.tick
  const d = st.drivers[seat]
  const k = gp.karts.find((o) => o.seat === seat)
  if (!k || d.balloons <= 0 || gp.flow === 'finish') return false
  if (k.invulnTicks > 0) return false
  if (k.starTicks > 0 && cause !== 'dark') return false
  if (cause !== 'dark' && popBubble(gp, k, tick)) return false
  if (st.level === 'easy' && d.balloons === 1 && st.clock < EARLY) {
    letGo(gp, k)
    startSpin(gp, k, spinTicksFor(gp), tick)
    k.invulnTicks = MERCY
    pushEvent(gp, tick, 'phew', seat, by)
    return false
  }
  d.balloons--
  const foe = by >= 0 && by !== seat ? st.drivers[by] : null
  if (foe) {
    foe.pops++
    foe.lastFoe = seat
    d.lastFoe = by
    if (foe.grudge === seat) {
      foe.grudge = -1
      pushEvent(gp, tick, 'revenge', by, seat)
    }
    d.grudge = by
    // Whoever hangs by the last balloon wins one back with every pop.
    if (foe.balloons === 1 && cause !== 'ram') {
      foe.balloons++
      foe.steals++
      pushEvent(gp, tick, 'steal', by, seat, 1)
    }
  }
  st.hits.push({ tick, seat, by, cause })
  letGo(gp, k)
  if (cause !== 'dark') startSpin(gp, k, spinTicksFor(gp), tick)
  k.invulnTicks = MERCY
  pushEvent(gp, tick, 'balloon', seat, by, CAUSES.indexOf(cause))
  if (d.balloons <= 0) {
    d.out = tick
    k.item = null
    d.shots = 0
    k.rouletteTicks = 0
    k.starTicks = 0
    k.bubbleTicks = 0
    const legacy = race.karts.find((o) => o.seat === seat)!
    legacy.retired = true
    const left = race.karts.filter((o) => standing(race, o.seat)).length
    d.prank = PRANK_EVERY * 0.4 * HZ
    pushEvent(gp, tick, 'out', seat, by, left)
  } else if (d.balloons === 1) {
    // Down to the last one: something to fight back with.
    if (!k.item) {
      k.item = 'mushroom'
      k.rouletteTicks = 0
    }
    pushEvent(gp, tick, 'lastOne', seat, by)
  }
  return true
}

/**
 * Somebody without balloons drops a peel out of the air in front of a driver.
 * It makes them slip, but costs no balloon.
 */
export function prank(race: Race, seat: number, target: number) {
  const { gp, battle: st } = race
  const d = st?.drivers[seat]
  const t = gp?.karts.find((o) => o.seat === target)
  if (!gp || !st || !d || !t || gp.flow !== 'race') return false
  if (d.out < 0 || d.gone || d.prank > 0 || !standing(race, target))
    return false
  const s = spaceOf(arenaOf(st.arena))
  if (!dropPeel(s, race, seat, t)) return false
  d.prank = PRANK_EVERY * HZ
  pushEvent(gp, race.tick, 'prank', seat, target)
  return true
}

/** Seconds until the first spare balloon, and from one to the next. */
const SPARE_FIRST = 15
const SPARE_EVERY = 14

/**
 * Every now and then a balloon hangs over an item box. Everybody sees where,
 * so everybody meets there.
 */
function stepSpare(s: Space, race: Race) {
  const gp = race.gp!
  const st = race.battle!
  const { spare } = st
  const { boxes } = s.def
  if (st.sudden >= 0) {
    if (spare.at >= 0) pushEvent(gp, race.tick, 'spare', -1, 2, spare.at)
    spare.at = -1
    return
  }
  if (spare.at < 0) {
    if (st.clock < spare.next) return
    // About as far for all of them.
    let best = Infinity
    boxes.forEach((b, i) => {
      let near = Infinity
      let far = 0
      for (const k of gp.karts) {
        if (!standing(race, k.seat)) continue
        const d = Math.hypot(k.x - b.x, k.z - b.z)
        near = Math.min(near, d)
        far = Math.max(far, d)
      }
      const bad =
        far -
        near +
        (near < 13 ? 60 : 0) +
        gpSample(race.seed, i, st.clock) * 14
      if (bad < best) {
        best = bad
        spare.at = i
      }
    })
    pushEvent(gp, race.tick, 'spare', -1, 0, spare.at)
    return
  }
  const b = boxes[spare.at]
  for (const k of gp.karts) {
    const d = st.drivers[k.seat]
    if (!standing(race, k.seat) || k.mode === 'spin') continue
    if (Math.hypot(k.x - b.x, k.z - b.z) > 2.1 || Math.abs(k.y - b.y) > 3)
      continue
    if (d.balloons < MOST_BALLOONS) d.balloons++
    pushEvent(gp, race.tick, 'spare', k.seat, 1, spare.at)
    spare.at = -1
    spare.next = st.clock + SPARE_EVERY * HZ
    return
  }
}

/** Boosts that count as a ram. */
const rams = (k: GpKart) =>
  k.boostTicks > 0 &&
  (k.boostSrc === BOOST_MUSHROOM ||
    k.boostSrc === BOOST_PAD ||
    k.boostSrc === BOOST_TRICK)

/** Rams, stars, and those who come down on somebody's head. */
function clashes(race: Race) {
  const gp = race.gp!
  const st = race.battle!
  const tick = race.tick
  const near = gp.tune.kartRadius * 2 + 0.25
  for (const a of gp.karts)
    for (const b of gp.karts) {
      if (a === b || !standing(race, a.seat) || !standing(race, b.seat))
        continue
      const p = st.drivers[a.seat]
      if (p.room !== st.drivers[b.seat].room) continue
      const dx = b.x - a.x
      const dz = b.z - a.z
      const far = Math.hypot(dx, dz) || 1e-6
      const dy = a.y - b.y
      if (far > near || Math.abs(dy) > 2) continue
      // From above: a balloon goes, and the one on top bounces off.
      if (dy > 0.45 && a.vy < -2.5 && a.mode === 'air') {
        if (pop(race, b.seat, a.seat, 'stomp'))
          pushEvent(gp, tick, 'stomp', a.seat, b.seat)
        a.vy = 8
        continue
      }
      if (Math.abs(dy) > 1.6) continue
      if (a.starTicks > 0) {
        pop(race, b.seat, a.seat, 'star')
        continue
      }
      const nx = dx / far
      const nz = dz / far
      const mine = a.vx * nx + a.vz * nz
      const theirs = -(b.vx * nx + b.vz * nz)
      if (!rams(a) || mine < 6 || mine + theirs < 4.5) continue
      // Head on, two rams cancel out.
      if (rams(b) && theirs > 6) continue
      const last = p.balloons === 1
      const loot = a.boostSrc === BOOST_MUSHROOM || last
      if (!pop(race, b.seat, a.seat, 'ram')) continue
      b.vx += nx * 9
      b.vz += nz * 9
      if (loot && p.balloons < MOST_BALLOONS) {
        p.balloons++
        p.steals++
        pushEvent(gp, tick, 'steal', a.seat, b.seat, last ? 1 : 0)
      }
    }
}

/** Two karts nose to nose do not hold each other up: each slips to its right. */
function passBy(race: Race) {
  const gp = race.gp!
  const near = gp.tune.kartRadius * 2 + 0.4
  for (const a of gp.karts)
    for (const b of gp.karts) {
      if (a.seat >= b.seat || a.mode !== 'ground' || b.mode !== 'ground')
        continue
      if (!standing(race, a.seat) || !standing(race, b.seat)) continue
      const dx = b.x - a.x
      const dz = b.z - a.z
      const far = Math.hypot(dx, dz) || 1e-6
      if (far > near || Math.abs(a.y - b.y) > 1) continue
      const at = (dx * fwdX(a.yaw) + dz * fwdZ(a.yaw)) / far
      const back = -(dx * fwdX(b.yaw) + dz * fwdZ(b.yaw)) / far
      if (at < 0.5 || back < 0.5) continue
      for (const k of [a, b]) {
        k.x += Math.cos(k.yaw) * SLIP
        k.z += Math.sin(k.yaw) * SLIP
      }
    }
}
/** Metres a tick. */
const SLIP = 0.06

/** Walls that slide: which pattern comes next, and how far they are. */
function stepWalls(s: Space, race: Race) {
  const st = race.battle!
  const gp = race.gp!
  if (s.def.patterns < 2) return
  const t = st.clock % SLIDE_EVERY
  if (t === SLIDE_EVERY - SLIDE_WARN)
    pushEvent(gp, race.tick, 'slide', -1, 0, (st.pattern + 1) % s.def.patterns)
  if (st.clock > 0 && t === 0) {
    st.pattern = (st.pattern + 1) % s.def.patterns
    st.slide = 0
    pushEvent(gp, race.tick, 'slide', -1, 1, st.pattern)
  }
  if (st.slide < 0) return
  st.slide++
  const step = 1 / SLIDE_TICKS
  for (const i of s.sliders) {
    const goal = s.def.blocks[i].slide!.on.includes(st.pattern) ? 1 : 0
    const u = st.out[i]
    st.out[i] =
      Math.abs(goal - u) <= step ? goal : u + Math.sign(goal - u) * step
  }
  if (st.slide >= SLIDE_TICKS) {
    st.slide = -1
    pushEvent(gp, race.tick, 'slide', -1, 2, st.pattern)
  }
  placeSliders(s, st.out)
}

/** A cat sleeps, stirs, and swats at whoever is near a hole. */
function stepCat(s: Space, race: Race) {
  const st = race.battle!
  const gp = race.gp!
  const { cat } = st
  const { swats } = s.def
  if (!s.def.cat || !swats.length) return
  const tick = race.tick
  if (cat.mood === 'awake') {
    cat.t++
    const w = swats[cat.swat]
    if (cat.t === PAW_WARN) pushEvent(gp, tick, 'paw', -1, 1, cat.swat)
    if (cat.t >= PAW_WARN && cat.t < PAW_WARN + PAW_HIT)
      for (const k of gp.karts) {
        if (!standing(race, k.seat) || k.y > 2) continue
        const dx = k.x - w.x
        const dz = k.z - w.z
        if (Math.hypot(dx, dz) > w.r || k.invulnTicks > 0) continue
        pushEvent(gp, tick, 'paw', k.seat, 2, cat.swat)
        // She sweeps them along, away from her hole.
        const ax = w.x - w.holeX
        const az = w.z - w.holeZ
        const far = Math.hypot(ax, az) || 1
        const costs =
          st.level === 'hard' || (st.sudden >= 0 && st.level !== 'easy')
        if (costs) pop(race, k.seat, -1, 'paw')
        k.vx = (ax / far) * 9 + (dx / w.r) * 5
        k.vz = (az / far) * 9 + (dz / w.r) * 5
        k.vy = 8
        k.mode = costs ? k.mode : 'air'
        k.invulnTicks = Math.max(k.invulnTicks, 60)
      }
    if (cat.t < PAW_WARN + PAW_HIT + PAW_BACK) return
    cat.stir -= 1
    // In the last part she keeps going, wherever somebody hides.
    if (cat.stir > 0.4 || st.sudden >= 0) {
      cat.t = 0
      cat.swat = pickHole(s, race)
      if (cat.swat >= 0) {
        pushEvent(gp, tick, 'paw', -1, 0, cat.swat)
        return
      }
    }
    cat.mood = 'sleep'
    cat.stir = 0
    cat.swat = -1
    cat.t = 0
    cat.next =
      st.clock + 17 * HZ + Math.round(gpSample(race.seed, 0, st.clock) * 9 * HZ)
    pushEvent(gp, tick, 'jojo', -1, 0)
    return
  }
  // Stars and boosts next to her ear.
  for (const k of gp.karts) {
    if (!standing(race, k.seat)) continue
    const far = Math.hypot(k.x - s.def.cat.x, k.z - s.def.cat.z)
    if (far < s.def.cat.r + 6 && (k.boostTicks > 0 || k.starTicks > 0))
      cat.stir += 0.004
  }
  cat.stir = Math.max(0, cat.stir - 0.0006)
  if (st.clock >= cat.next || st.sudden >= 0) cat.stir = Math.max(cat.stir, 1.5)
  if (cat.mood === 'sleep' && cat.stir > 0.6) {
    cat.mood = 'stir'
    cat.t = 0
    pushEvent(gp, tick, 'jojo', -1, 1)
  }
  if (cat.mood === 'stir') {
    cat.t++
    if (cat.stir < 0.3) {
      cat.mood = 'sleep'
      pushEvent(gp, tick, 'jojo', -1, 0)
    } else if (cat.stir >= 1 && cat.t > 50) {
      const hole = pickHole(s, race)
      if (hole < 0) return
      cat.mood = 'awake'
      cat.swat = hole
      cat.t = 0
      pushEvent(gp, tick, 'jojo', -1, 2)
      pushEvent(gp, tick, 'paw', -1, 0, hole)
    }
  }
}

/** The hole nearest to where somebody will be, not always the same one. */
function pickHole(s: Space, race: Race) {
  const { swats } = s.def
  let best = -1
  let gap = 34
  swats.forEach((w, i) => {
    let near = Infinity
    for (const k of race.gp!.karts) {
      if (!standing(race, k.seat) || k.y > 2) continue
      const t = 0.9
      near = Math.min(
        near,
        Math.hypot(k.x + k.vx * t - w.x, k.z + k.vz * t - w.z),
      )
    }
    near += gpSample(race.seed, i, race.tick) * 6
    if (near < gap) {
      gap = near
      best = i
    }
  })
  return best
}

/** Now and then somebody shakes a globe. */
function stepShake(s: Space, race: Race) {
  const st = race.battle!
  const gp = race.gp!
  if (!s.def.shakes) return
  const { shake } = st
  if (shake.room < 0) {
    if (st.clock < shake.next) return
    // Rather one with more going on.
    let best = -1
    let most = -1
    s.def.rooms.forEach((_, i) => {
      if (st.dark[i]) return
      const n =
        st.drivers.filter((d) => d.balloons > 0 && d.room === i).length +
        gpSample(race.seed, i, st.clock) * 1.6
      if (n > most) {
        most = n
        best = i
      }
    })
    shake.room = best
    shake.t = 0
    pushEvent(gp, race.tick, 'shake', -1, 0, best)
    return
  }
  shake.t++
  if (shake.t === RATTLE) {
    pushEvent(gp, race.tick, 'shake', -1, 1, shake.room)
    for (const k of gp.karts)
      if (st.drivers[k.seat].room === shake.room && standing(race, k.seat)) {
        k.vy = 6.4
        if (k.mode === 'ground') k.mode = 'air'
        k.y += 0.12
        k.airTicks = 0
      }
  }
  if (shake.t === RATTLE + FLOATS)
    pushEvent(gp, race.tick, 'shake', -1, 2, shake.room)
  if (shake.t > RATTLE + FLOATS + 40) {
    shake.next = st.clock + (st.sudden >= 0 ? 0.7 : 1) * SHAKE_EVERY
    shake.room = -1
    shake.t = 0
  }
}

/**
 * Which way to safety, for whoever is outside the ring or in a globe that goes
 * dark. `gone` is false while there is still time to leave.
 */
export function refuge(race: Race, seat: number) {
  const st = race.battle!
  const { def } = spaceOf(arenaOf(st.arena))
  const k = race.gp!.karts.find((o) => o.seat === seat)
  if (!k || st.sudden < 0 || !standing(race, seat)) return null
  const { sudden } = def
  if (sudden.kind === 'close') {
    const [x, z] = [sudden.x - k.x, sudden.z - k.z]
    return Math.hypot(x, z) > st.ring ? { x, z, gone: true } : null
  }
  const { room } = st.drivers[seat]
  if (!st.dark[room]) return null
  let best = null
  let least = Infinity
  for (const p of def.portals) {
    if (p.room !== room || st.dark[def.portals[p.to].room]) continue
    const [x, z] = [p.x - k.x, p.z - k.z]
    const far = Math.hypot(x, z)
    if (far >= least) continue
    least = far
    best = { x, z, gone: st.dark[room] >= DARK_WARN }
  }
  return best
}

/** The last part: less and less light, and nobody wants to be outside it. */
function stepSudden(s: Space, race: Race) {
  const st = race.battle!
  const gp = race.gp!
  const { sudden } = s.def
  if (st.sudden < 0) {
    if (st.clock < suddenAt(st)) return
    st.sudden = st.clock
    pushEvent(gp, race.tick, 'sudden', -1)
  }
  const t = st.clock - st.sudden
  if (sudden.kind === 'close') {
    const u = Math.min(1, t / CLOSING)
    st.ring = sudden.from + (sudden.to - sudden.from) * u
  } else {
    const left = st.dark.filter((d) => !d).length
    // One globe after the other, first the ones that nobody is in.
    const due = Math.floor(t / ((st.level === 'easy' ? 8 : 11) * HZ)) + 1
    if (left > 1 && st.dark.length - left < due) {
      let best = -1
      let least = Infinity
      st.dark.forEach((d, i) => {
        if (d) return
        const n =
          st.drivers.filter((o) => o.balloons > 0 && o.room === i).length +
          gpSample(race.seed, i, 911)
        if (n < least) {
          least = n
          best = i
        }
      })
      st.dark[best] = 1
      pushEvent(gp, race.tick, 'dark', -1, 0, best)
    }
    st.dark.forEach((d, i) => {
      if (!d) return
      st.dark[i]++
      if (d === DARK_WARN) pushEvent(gp, race.tick, 'dark', -1, 1, i)
    })
  }
  for (const k of gp.karts) {
    const d = st.drivers[k.seat]
    if (!standing(race, k.seat)) continue
    const out =
      sudden.kind === 'close'
        ? Math.hypot(k.x - sudden.x, k.z - sudden.z) > st.ring
        : st.dark[d.room] >= DARK_WARN
    if (out) {
      // Every second outside is told, and the last one costs a balloon.
      if (d.dread % HZ === 0)
        pushEvent(gp, race.tick, 'dread', k.seat, d.dread / HZ)
      d.dread++
    } else d.dread = Math.max(0, d.dread - 3)
    if (d.dread >= DREAD) {
      d.dread = 0
      k.invulnTicks = 0
      pop(race, k.seat, -1, 'dark')
    }
  }
}

function stepFlaps(s: Space, race: Race, k: GpKart, px: number, pz: number) {
  const st = race.battle!
  const list = s.flapsIn[st.drivers[k.seat].room]
  for (const i of list) {
    const f = s.def.flaps[i]
    if (k.y > f.y + f.h) continue
    const nx = fwdX(f.yaw)
    const nz = fwdZ(f.yaw)
    // The nose pushes it, not the driver.
    const lead = Math.sign(k.vx * nx + k.vz * nz) * 1.1
    const now = (k.x - f.x) * nx + (k.z - f.z) * nz + lead
    const was = (px - f.x) * nx + (pz - f.z) * nz + lead
    if (now * was > 0 || now === was) continue
    const across = (k.x - f.x) * -nz + (k.z - f.z) * nx
    if (Math.abs(across) > f.w / 2) continue
    st.flapTick[i] = race.tick
    st.flapDir[i] = now > was ? 1 : -1
    pushEvent(race.gp!, race.tick, 'flap', k.seat, i)
  }
}

export function stepBattle(race: Race, inputs: ReadonlyMap<number, Input>) {
  const gp = race.gp
  const st = race.battle
  if (race.done || !gp || !st) return
  const s = spaceOf(arenaOf(st.arena))
  placeSliders(s, st.out)
  const tick = race.tick
  gp.events.length = 0
  const { recent } = gp
  while (recent?.length && recent[0].tick < tick - 20) recent.shift()
  gp.flowTick++

  if (gp.flow === 'countdown') {
    for (const k of gp.karts) {
      const input = inputs.get(k.seat) ?? REST
      const auto = !!gp.autoGas?.[k.seat]
      sampleRocket(
        k,
        !auto && !!input.gas && !input.brake,
        gp.countdownTick,
        auto,
      )
    }
    gp.countdownTick++
    if (gp.countdownTick >= gp.tune.countdownTicks) {
      gp.flow = 'race'
      gp.flowTick = 0
      st.clock = 0
      for (const k of gp.karts) {
        const input = inputs.get(k.seat) ?? REST
        const auto = !!gp.autoGas?.[k.seat]
        applyRocketGo(gp, k, !input.brake && (auto || !!input.gas), auto, tick)
      }
    }
    race.tick++
    return
  }

  const hurt = (seat: number, by: number, cause: Cause) =>
    pop(race, seat, by, cause)
  for (const d of st.drivers) if (d.prank > 0) d.prank--
  st.clock++
  stepWalls(s, race)
  stepShake(s, race)
  stepCat(s, race)

  for (const legacy of race.karts) {
    if (!standing(race, legacy.seat)) continue
    const k = gp.karts.find((o) => o.seat === legacy.seat)!
    const d = st.drivers[k.seat]
    const input = inputs.get(k.seat) ?? REST
    const px = k.x
    const pz = k.z
    readControls(s, gp, k, d, input, !race.cpu?.includes(k.seat))
    stepKart(s, st, gp, k, d, legacy, tick)
    landTrick(gp, k, tick)
    takePads(s, gp, k, d, tick)
    stepFlaps(s, race, k, px, pz)
    pressItem(
      s,
      race,
      k,
      !!input.use,
      !!input.itemHold,
      driveBrake[k.seat] && Math.abs(driveSteer[k.seat]) < 0.9,
      hurt,
    )
  }
  carryHeld(race)
  stepShells(s, race, hurt)
  clashes(race)

  const parked = [false, false, false, false]
  for (const k of race.karts) parked[k.seat] = !standing(race, k.seat)
  resolveContacts(gp, tick, parked)
  passBy(race)
  for (const k of gp.karts)
    if (!parked[k.seat]) settle(s, gp, k, st.drivers[k.seat], tick)
  takeBoxes(s, race)
  stepAim(s, race)
  if (gp.flow === 'race') {
    stepSpare(s, race)
    stepSudden(s, race)
  }

  for (const legacy of race.karts) {
    const k = gp.karts.find((o) => o.seat === legacy.seat)!
    legacy.v = standing(race, k.seat) ? speedXZ(k) : 0
    legacy.turn = Math.max(-1, Math.min(1, legacy.turn))
  }
  race.tick++
  settleScore(race, st.clock >= limitOf(st))
}

export function hashBattle(race: Race) {
  const round = (_: string, v: unknown) =>
    typeof v === 'number' ? Math.round(v * 1000) : v
  return hashGp(race) + (hashStr(JSON.stringify(race.battle, round)) >>> 0)
}

export { floating, groundAt, sight }
