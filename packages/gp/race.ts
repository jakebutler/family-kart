import type { Input } from '../contracts'
import { LENGTH, raceMs, type Kart, type Race } from '../sim'
import { applyRocketGo, landTrick, sampleRocket } from './boosts'
import { stepCorner } from './corners'
import { initCrates, stepCrates } from './crates'
import { hashTune } from './hash'
import { stepItems, stepProjectiles, useItem } from './items'
import { initLoose, stepLoose } from './loose'
import {
  applyPads,
  applyWalls,
  blowTailwind,
  fillDrive,
  GRID_S,
  HZ,
  hitOf,
  ownBrake,
  poseHazards,
  projectKart,
  pushEvent,
  resetPhysicsScratch,
  resolveContacts,
  resolveHazards,
  resolveSlipstream,
  speedXZ,
  startRescue,
  stepKartPhysics,
} from './physics'
import { chartOf, chartsOf, roll, unroll } from './rides/mag'
import { resize, smallIndex } from './rides/small'
import { setGpTrack, gpTrack } from './session'
import { statsFor } from './stats'
import { at, groundHeight } from './track'
import { carry, pickUp, turnBack } from './together'
import { clampTune, defaultTune } from './tune'
import type {
  GpClass,
  GpInit,
  GpKart,
  GpProjectile,
  GpState,
  GpTrack,
} from './types'

const REST: Input = { steer: 0, brake: false, gas: false }
const seatOrder = [0, 1, 2, 3]
const KNOCKED = ['spin', 'squash', 'rescue']
let bound: GpTrack | null = null

export function blankProj(id: number): GpProjectile {
  return {
    id,
    kind: 'seeker',
    owner: 0,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    age: 0,
    bounce: 0,
    target: -1,
    live: false,
  }
}

export function blankKart(
  seat: number,
  build: number,
  klass: GpClass,
  tune: GpState['tune'],
): GpKart {
  return {
    seat,
    build,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    yawRate: 0,
    pitch: 0,
    roll: 0,
    mode: 'ground',
    inWater: false,
    surface: 'road',
    groundedTicks: 8,
    airTicks: 0,
    hopTicks: 0,
    hopVy: 0,
    boostTicks: 0,
    boostMul: 1,
    boostSrc: 0,
    trickPending: false,
    trickKind: 0,
    coins: 0,
    item: null,
    trail: false,
    rouletteTicks: 0,
    starTicks: 0,
    shockTicks: 0,
    invulnTicks: 0,
    lap: 0,
    wrapS: 0,
    projI: 0,
    lastSafeS: 0,
    lastSafeX: 0,
    lastSafeYaw: 0,
    lastSafeI: 0,
    rescueTicks: 0,
    slipTicks: 0,
    rocket: 0,
    gasOn3: 0,
    gasFirstAfter2: -1,
    wrongWayTicks: 0,
    stats: statsFor(build, klass, tune),
    cloakTicks: 0,
    leapTicks: 0,
    hopCool: 0,
    launched: 0,
    ringMask: 0,
    rescueAge: 0,
    wallPin: 0,
    offWrong: 0,
    farS: GRID_S,
    lostTicks: 0,
    slipHold: 0,
    spinLeft: 0,
    squashLeft: 0,
    prevS: 0,
    armed: 0,
    rescueX: 0,
    rescueY: 0,
    rescueZ: 0,
    hitLevel: 0,
    pickups: 0,
    prevUse: 0,
    prevHold: 0,
    starWas: 0,
    steerSmooth: 0,
    pitchSmooth: 0,
    bubbleTicks: 0,
    airBest: 0,
    rollTicks: 0,
    rollDir: 1,
    corner: -1,
    cornerRun: 0,
    wideTicks: 0,
    skid: false,
  }
}

function activeKart(k: Kart) {
  return k.finish === null && !k.retired
}

function sortSeats(race: Race) {
  const n = race.karts.length
  for (let i = 0; i < n; i++) seatOrder[i] = i
  for (let i = 1; i < n; i++) {
    const v = seatOrder[i]
    let j = i
    while (j > 0 && race.karts[seatOrder[j - 1]].seat > race.karts[v].seat) {
      seatOrder[j] = seatOrder[j - 1]
      j--
    }
    seatOrder[j] = v
  }
  return n
}

function gpKart(gp: GpState, seat: number) {
  for (let i = 0; i < gp.karts.length; i++)
    if (gp.karts[i].seat === seat) return gp.karts[i]
  return gp.karts[0]
}

function writeBridge(
  race: Race,
  gp: GpState,
  k: GpKart,
  legacy: Kart,
  hitLat: number,
) {
  const on = (k.armed ?? 0) !== 0 || k.lap > 0
  // Whoever rolls back over the line has not driven that lap yet.
  const back = legacy.next % 4 === 0 && k.wrapS > gp.lapLength * 0.75
  const laps = Math.max(1, k.lap) - (back ? 2 : 1)
  legacy.s = on ? laps * gp.lapLength + k.wrapS : GRID_S
  legacy.x = hitLat
  legacy.v = speedXZ(k)
  legacy.turn = Math.max(-1, Math.min(1, legacy.turn))
}

/** So long may somebody drive in circles or against a wall. */
const LOST = 6 * HZ

/**
 * Carries a driver back to the road who keeps the gas down but gets nowhere: a
 * small child turned round holds the stick over and does not know what to do.
 * Going the wrong way counts twice: every metre of it has to be driven again.
 */
function freeLost(
  gp: GpState,
  k: GpKart,
  s: number,
  gas: boolean,
  tick: number,
) {
  if (k.mode === 'rescue' || s > (k.farS ?? GRID_S) + 1) {
    k.farS = s
    k.lostTicks = 0
    return
  }
  if (gas) k.lostTicks = (k.lostTicks ?? 0) + (k.wrongWayTicks > 0 ? 2 : 1)
  if ((k.lostTicks ?? 0) >= LOST) startRescue(gp, k, tick)
}

/** Station of split `slot`, in driving order after the start line. */
function splitAt(track: GpTrack, slot: number) {
  let n = 0
  for (let i = 0; i < track.checkpoints.length; i++) {
    if (track.checkpoints[i].kind !== 'split') continue
    if (n++ === slot) return track.checkpoints[i].s
  }
  return 0
}

function crossForward(prev: number, now: number, line: number, lap: number) {
  if (line === 0) return prev > lap * 0.5 && now < 2
  // Rolling back over the start line jumps to the end of the lap: that passes
  // no line forward.
  return prev < line && now >= line && now - prev < lap * 0.5
}

function stepCheckpoints(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  legacy: Kart,
  tick: number,
) {
  if (!activeKart(legacy) || k.mode === 'rescue') return
  const now = k.wrapS
  const prev = k.prevS ?? 0
  if ((k.armed ?? 0) === 0) {
    if (crossForward(prev, now, 0, gp.lapLength)) {
      k.armed = 1
      k.lap = 1
      legacy.next = 0
      gp.leaderLap = Math.max(gp.leaderLap, 1)
    }
    k.prevS = now
    return
  }
  const need = legacy.next
  const lapMarks = 4
  const slot = need % lapMarks
  if (slot === 3) {
    if (crossForward(prev, now, 0, gp.lapLength)) {
      legacy.next++
      if (legacy.next >= gp.laps * lapMarks) {
        legacy.next = gp.laps * lapMarks
        legacy.finish = Math.round(
          ((tick - gp.tune.countdownTicks) * 1000) / HZ,
        )
        k.lap = gp.laps
        gp.finished++
        pushEvent(gp, tick, 'finish', k.seat, legacy.finish)
      } else {
        k.lap++
        // A flight clears the list of rings. Without one, a new lap does.
        if (!track.glide.length) k.ringMask = k.airBest = 0
        pushEvent(gp, tick, 'lap', k.seat, k.lap)
        if (k.lap > gp.leaderLap) {
          const was = gp.leaderLap
          gp.leaderLap = k.lap
          if (was < gp.laps && k.lap === gp.laps)
            pushEvent(gp, tick, 'finalLap', k.seat, k.lap)
        }
      }
    }
  } else {
    const line = splitAt(track, slot)
    if (line > 0 && crossForward(prev, now, line, gp.lapLength)) legacy.next++
  }
  k.prevS = now
}

function compactProjectiles(gp: GpState) {
  const arr = gp.projectiles
  let w = 0
  for (let i = 0; i < arr.length; i++) {
    if (!arr[i].live) continue
    if (w !== i) {
      const tmp = arr[w]
      arr[w] = arr[i]
      arr[i] = tmp
    }
    w++
  }
}

export function initGp(race: Race, track: GpTrack, init: GpInit) {
  setGpTrack(track)
  bound = track
  const tune = clampTune(init.tune ?? defaultTune())
  const klass = init.klass
  const karts: GpKart[] = []
  const n = race.karts.length
  resetPhysicsScratch(Math.max(4, n))
  for (let i = 0; i < n; i++) {
    const seat = race.karts[i].seat
    const seatKlass = init.seatClass?.[seat] ?? klass
    const k = blankKart(seat, init.builds?.[seat] ?? seat, seatKlass, tune)
    const row = i < 2 ? 0 : 1
    const col = i % 2
    const back = 4 + row * 4.2
    const lat = (col === 0 ? -1 : 1) * (2.15 + row * 0.35)
    const p = at(track, 0, lat)
    k.x = p.x - p.tx * back
    k.y = p.y - p.ty * back
    k.z = p.z - p.tz * back
    k.yaw = p.yaw
    k.wrapS = (track.lapLength - back) % track.lapLength
    k.projI = 0
    k.lastSafeS = 0
    k.lastSafeX = lat
    k.lastSafeYaw = p.yaw
    k.lastSafeI = 0
    karts.push(k)
    const legacy = race.karts[i]
    legacy.s = GRID_S
    legacy.x = lat
    legacy.v = 0
    legacy.turn = 0
    legacy.next = -1
    legacy.finish = null
    legacy.retired = false
    legacy.resets = 0
    k.prevS = k.wrapS
    k.armed = 0
  }
  const projectiles: GpProjectile[] = []
  for (let i = 0; i < 40; i++) projectiles.push(blankProj(i + 1))
  const boxes = []
  let pickupId = 0
  for (let r = 0; r < track.boxes.length; r++) {
    const lanes = track.boxes[r].lanes
    for (let lane = 0; lane < lanes.length; lane++)
      boxes.push({ id: pickupId++, cool: 0 })
  }
  const coins = []
  for (let i = 0; i < track.coins.length; i++)
    coins.push({ id: track.coins[i].id, cool: 0 })
  const gp: GpState = {
    v: 1,
    key: track.key,
    trackHash: track.hash,
    tune,
    tuneHash: hashTune(tune),
    liveTune: init.liveTune,
    flow: 'countdown',
    flowTick: 0,
    countdownTick: 0,
    lapLength: track.lapLength,
    laps: init.laps || track.laps,
    klass,
    karts,
    projectiles,
    nextProjId: 41,
    boxes,
    coins,
    events: [],
    eventCap: 64,
    leaderLap: 0,
    finished: 0,
    hazards: init.hazards,
    assists: init.assists.slice(),
    autoGas: init.autoGas.slice(),
    cornering: init.cornering ?? 0,
    autoItem: init.autoItem?.slice(),
    wallSoft: init.wallSoft?.slice(),
    rescueFast: init.rescueFast?.slice(),
    seatClass: init.seatClass?.slice(),
    school: init.school,
    jayTick: -9999,
    ...initCrates(track),
    ...initLoose(track),
  }
  if (track.small)
    for (const k of gp.karts) {
      const i = smallIndex(track, k.wrapS)
      if (i >= 0) k.small = i
    }
  race.gp = gp
  race.hazards = init.hazards
  race.deadline = 420_000
  race.done = false
  race.tick = 0
}

function trackOf() {
  return gpTrack() ?? bound
}

export function stepGp(race: Race, inputs: ReadonlyMap<number, Input>) {
  if (race.done) return
  const gp = race.gp
  const track = trackOf()
  if (!gp || !track) return
  gp.events.length = 0
  const tick = race.tick
  const recent = gp.recent
  while (recent?.length && recent[0].tick < tick - 20) recent.shift()

  if (gp.flow === 'countdown') {
    const n = sortSeats(race)
    for (let s = 0; s < n; s++) {
      const legacy = race.karts[seatOrder[s]]
      const k = gpKart(gp, legacy.seat)
      const input = inputs.get(legacy.seat) ?? REST
      const auto = !!gp.autoGas?.[legacy.seat]
      let gas = input.gas
      if (gas === undefined) gas = false
      if (auto) gas = false
      sampleRocket(k, !!gas && !input.brake, gp.countdownTick, auto)
      writeBridge(race, gp, k, legacy, legacy.x)
      legacy.v = 0
    }
    gp.countdownTick++
    gp.flowTick++
    if (gp.countdownTick >= gp.tune.countdownTicks) {
      gp.flow = 'race'
      gp.flowTick = 0
      for (let s = 0; s < n; s++) {
        const legacy = race.karts[seatOrder[s]]
        const k = gpKart(gp, legacy.seat)
        const input = inputs.get(legacy.seat) ?? REST
        const auto = !!gp.autoGas?.[legacy.seat]
        const gas = auto ? !input.brake : !!(input.gas && !input.brake)
        applyRocketGo(gp, k, gas, auto, tick)
      }
    }
    race.tick++
    return
  }

  if (gp.flow !== 'race') return

  inputs = carry(race, inputs)
  // Everybody on a mag road goes to its flat copy until the step is over.
  unroll(track, gp, tick)
  const roads = chartsOf(track)?.list ?? [track]
  const poses = roads.map((road, c) => poseHazards(road, gp, tick, c))
  blowTailwind(race, gp)
  const n = sortSeats(race)
  for (let s = 0; s < n; s++) {
    const legacy = race.karts[seatOrder[s]]
    if (!activeKart(legacy)) continue
    const k = gpKart(gp, legacy.seat)
    const input = inputs.get(legacy.seat) ?? REST
    const road = chartOf(track, k)
    const hit = projectKart(road, k)
    turnBack(gp, k, hit)
    const was = k.mode
    fillDrive(road, gp, k, input, hit, poses[k.flat?.c ?? 0])
    stepKartPhysics(road, gp, k, tick, legacy)
    if (was !== k.mode && KNOCKED.includes(was)) pickUp(gp, k)
    landTrick(gp, k, tick)
    stepCorner(road, gp, k, ownBrake[k.seat], tick)
    useItem(race, k.seat, !!input.itemHold, !!input.use)
  }

  stepProjectiles(race, track)

  const parked = [false, false, false, false]
  for (let i = 0; i < race.karts.length; i++) {
    const legacy = race.karts[i]
    parked[legacy.seat] = legacy.finish !== null || !!legacy.retired
  }
  resolveContacts(gp, tick, parked, track)
  roads.forEach((road, c) =>
    resolveHazards(road, poses[c], gp, tick, parked, c),
  )
  stepCrates(track, gp, tick, parked)
  stepLoose(track, gp, tick, parked)
  resolveSlipstream(gp, tick)
  stepItems(race, inputs, track)

  for (let s = 0; s < n; s++) {
    const legacy = race.karts[seatOrder[s]]
    if (!activeKart(legacy)) continue
    const k = gpKart(gp, legacy.seat)
    if (k.mode !== 'rescue') {
      // A log or a neighbouring kart can push a driver past a solid edge
      // after the movement step. Recheck before granting pickups or progress.
      const road = chartOf(track, k)
      const hit = projectKart(road, k)
      // Active rides keep a kart where it belongs by themselves.
      const free = k.mode === 'glide' || k.ride !== undefined
      if (!free) applyWalls(road, gp, k, hit, tick, false)
      applyPads(road, gp, k, tick)
      if (!free && k.y < groundHeight(road, hit, k.y) - gp.tune.fallDrop)
        startRescue(gp, k, tick)
    }
    const hit = hitOf(k.seat)
    stepCheckpoints(track, gp, k, legacy, tick)
    if (track.small) resize(track, gp, k, tick)
    writeBridge(race, gp, k, legacy, hit.lateral)
    const input = inputs.get(k.seat) ?? REST
    const gas = !input.brake && (!!gp.autoGas?.[k.seat] || !!input.gas)
    freeLost(gp, k, legacy.s, gas, tick)
  }

  compactProjectiles(gp)
  roll(track, gp)

  let firstFinish = Infinity
  for (let i = 0; i < race.karts.length; i++) {
    const f = race.karts[i].finish
    if (f !== null && f < firstFinish) firstFinish = f
  }
  if (firstFinish < Infinity)
    race.deadline = Math.min(race.deadline, firstFinish + 90_000)

  race.tick++
  if (raceMs(race) >= race.deadline) {
    for (let i = 0; i < race.karts.length; i++)
      if (activeKart(race.karts[i])) race.karts[i].retired = true
  }
  let any = false
  for (let i = 0; i < race.karts.length; i++)
    if (activeKart(race.karts[i])) any = true
  race.done = !any
  if (race.done) gp.flow = 'finish'
}

export function raceSpan(race: Race) {
  return race.gp ? race.gp.laps * race.gp.lapLength : LENGTH
}

export function progress01(race: Race, seat: number) {
  const span = raceSpan(race) || 1
  for (let i = 0; i < race.karts.length; i++) {
    if (race.karts[i].seat !== seat) continue
    const k = race.karts[i]
    if (k.finish !== null) return 1
    if (k.next < 0) return 0
    const p = k.s / span
    if (p < 0) return 0
    if (p > 1) return 1
    return p
  }
  return 0
}
