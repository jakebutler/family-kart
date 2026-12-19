import {
  applyBoost,
  beginHop,
  BOOST_MT,
  BOOST_ROCKET,
  BOOST_TRICK,
  driveBrake,
  driveDrift,
  driveGas,
  driveSteer,
  hopReady,
  HZ,
  pushEvent,
  speedXZ,
  startSpin,
} from './physics'
import type { GpKart, GpState, GpTune } from './types'

const prevDrift = [false, false, false, false]
const hopAge = [0, 0, 0, 0]
const airBuf = [0, 0, 0, 0]
const pendingMt = [0, 0, 0, 0]
const driftHeldAir = [false, false, false, false]
const trickArmed = [false, false, false, false]

export function resetDriftScratch() {
  for (let i = 0; i < 4; i++) {
    prevDrift[i] = false
    hopAge[i] = 0
    airBuf[i] = 0
    pendingMt[i] = 0
    driftHeldAir[i] = false
    trickArmed[i] = false
  }
}

function tierOf(k: GpKart, tune: GpTune) {
  const mt = k.stats.mt
  const c = k.driftCharge
  if (c >= tune.tierPurple * mt) return 3
  if (c >= tune.tierOrange * mt) return 2
  if (c >= tune.tierBlue * mt) return 1
  return 0
}

function mtSec(tier: number, tune: GpTune) {
  if (tier >= 3) return tune.mtPurpleSec
  if (tier >= 2) return tune.mtOrangeSec
  return tune.mtBlueSec
}

function mtMul(tier: number, tune: GpTune) {
  if (tier >= 3) return tune.mtPurpleMul
  if (tier >= 2) return tune.mtOrangeMul
  return tune.mtBlueMul
}

function clearDrift(k: GpKart) {
  k.driftOn = false
  k.driftDir = 0
  k.driftCharge = 0
  k.driftTier = 0
  k.snapTicks = 0
  k.driftAngle = 0
}

function fireMt(gp: GpState, k: GpKart, tick: number, tier: number) {
  if (tier < 1) return
  applyBoost(
    k,
    Math.round(mtSec(tier, gp.tune) * HZ),
    mtMul(tier, gp.tune),
    BOOST_MT,
  )
  pushEvent(gp, tick, 'mt', k.seat, tier)
}

export function sampleRocket(
  k: GpKart,
  gas: boolean,
  countdownTick: number,
  autoGas: boolean,
) {
  if (autoGas) return
  if (countdownTick < 60) {
    if (gas) k.gasOn3++
  } else if (gas && k.gasFirstAfter2 < 0) k.gasFirstAfter2 = countdownTick
}

export function applyRocketGo(
  gp: GpState,
  k: GpKart,
  gasHeld: boolean,
  autoGas: boolean,
  tick: number,
) {
  const tune = gp.tune
  if (!autoGas && k.gasOn3 >= 10) {
    k.rocket = 1
    startSpin(gp, k, Math.round(0.75 * HZ), tick)
    pushEvent(gp, tick, 'burnout', k.seat, k.gasOn3)
    return
  }
  if (!autoGas && gasHeld && k.gasFirstAfter2 >= 60 && k.gasOn3 < 10) {
    const perfect =
      k.gasFirstAfter2 >= 60 && k.gasFirstAfter2 < 60 + tune.rocketPerfectTicks
    k.rocket = perfect ? 3 : 2
    applyBoost(
      k,
      Math.round((perfect ? tune.rocketPerfectSec : tune.rocketGoodSec) * HZ),
      perfect ? 1.3 : 1.22,
      BOOST_ROCKET,
    )
    pushEvent(gp, tick, 'rocket', k.seat, k.rocket)
    return
  }
  k.rocket = 0
}

export function stepDrift(gp: GpState, k: GpKart, tick: number) {
  const tune = gp.tune
  const seat = k.seat
  const drift = driveDrift[seat]
  const steer = driveSteer[seat]
  const brake = driveBrake[seat]
  const press = drift && !prevDrift[seat]
  const release = !drift && prevDrift[seat]
  prevDrift[seat] = drift

  if (k.mode === 'rescue' || k.mode === 'spin' || k.mode === 'squash') {
    if (k.mode !== 'spin') clearDrift(k)
    return
  }

  if (k.rocket === 1 && k.invulnTicks <= 0) k.rocket = 0

  const grounded = k.mode === 'ground'
  const speed = speedXZ(k)

  if (brake && k.driftOn && gp.klass !== 'dash') {
    clearDrift(k)
    pendingMt[seat] = 0
  }

  if (press && k.mode === 'air' && k.trickWindow > 0 && !k.trickPending) {
    k.trickPending = true
    k.trickKind = steer < -0.3 ? 1 : steer > 0.3 ? 2 : 3
    trickArmed[seat] = true
    pushEvent(gp, tick, 'trick', k.seat, k.trickKind)
  }

  if (press && hopReady(k)) {
    beginHop(gp, k, tick)
    hopAge[seat] = 0
    if (
      Math.abs(steer) > tune.driftEnterSteer &&
      speed > tune.driftEnterSpeed
    ) {
      k.driftOn = true
      k.driftDir = steer > 0 ? 1 : -1
      k.driftType = k.stats.driftType
      k.snapTicks = tune.snapTicks
      k.driftCharge = 0
      k.driftTier = 0
      pushEvent(gp, tick, 'snap', k.seat, k.driftDir)
      const kick = k.driftType === 'in' ? tune.snapKickIn : tune.snapKickOut
      const rx = Math.cos(k.yaw)
      const rz = Math.sin(k.yaw)
      k.vx += rx * kick * k.driftDir
      k.vz += rz * kick * k.driftDir
    }
  } else if (
    drift &&
    !k.driftOn &&
    (grounded || k.mode === 'air') &&
    Math.abs(steer) > tune.driftEnterSteer &&
    speed > tune.driftEnterSpeed &&
    hopAge[seat] < 10
  ) {
    k.driftOn = true
    k.driftDir = steer > 0 ? 1 : -1
    k.driftType = k.stats.driftType
    k.snapTicks = tune.snapTicks
    pushEvent(gp, tick, 'snap', k.seat, k.driftDir)
  }

  if (k.mode === 'air') {
    hopAge[seat]++
    if (drift) driftHeldAir[seat] = true
    if (release) {
      airBuf[seat] = tune.hopBuffer
      if (k.driftOn && k.driftTier >= 1) pendingMt[seat] = k.driftTier
      if (pendingMt[seat] < 1) clearDrift(k)
    }
    if (airBuf[seat] > 0) airBuf[seat]--
  }

  if (k.driftOn && k.mode === 'ground') {
    if (k.snapTicks > 0) k.snapTicks--
    const dir = k.driftDir || 1
    const into = steer * dir
    let mul = tune.chargeNeutralMul
    if (into > 0.2) mul = tune.chargeIntoMul
    else if (into < -0.2) mul = tune.chargeCounterMul
    if (k.driftType === 'in') mul *= 1.08
    if (k.inWater) mul *= 0.9
    k.driftCharge += mul
    const next = tierOf(k, tune)
    if (next > k.driftTier) {
      k.driftTier = next as 0 | 1 | 2 | 3
      pushEvent(gp, tick, 'tier', k.seat, next)
    } else k.driftTier = next as 0 | 1 | 2 | 3
    if ((k.driftCharge | 0) % 8 === 0)
      pushEvent(gp, tick, 'spark', k.seat, k.driftTier)
    const target =
      k.driftType === 'in'
        ? 0.18 + 0.12 * Math.max(0, into)
        : 0.32 + 0.22 * Math.max(0, into)
    k.driftAngle += (dir * target - k.driftAngle) * 0.25
    k.roll += (k.driftAngle * 0.45 - k.roll) * 0.2
  }

  if (release && grounded && k.driftOn) {
    const tier = k.driftTier
    fireMt(gp, k, tick, tier)
    clearDrift(k)
  }

  if (grounded && pendingMt[seat] >= 1) {
    fireMt(gp, k, tick, pendingMt[seat])
    pendingMt[seat] = 0
    clearDrift(k)
  }

  if (grounded && airBuf[seat] > 0 && press) {
    beginHop(gp, k, tick)
    airBuf[seat] = 0
  }

  if (grounded && k.trickPending) {
    applyBoost(
      k,
      Math.round(tune.trickBoostSec * HZ),
      tune.trickBoostMul,
      BOOST_TRICK,
    )
    pushEvent(gp, tick, 'trickLand', k.seat, k.trickKind)
    k.trickPending = false
    trickArmed[seat] = false
  }

  if (!drift && grounded && !k.driftOn) driftHeldAir[seat] = false

  if (k.mode === 'ground') hopAge[seat] = 99
}

export function flushLandBoosts(gp: GpState, k: GpKart, tick: number) {
  if (k.mode !== 'ground') return
  const seat = k.seat
  if (pendingMt[seat] >= 1) {
    fireMt(gp, k, tick, pendingMt[seat])
    pendingMt[seat] = 0
    clearDrift(k)
  }
  if (k.trickPending) {
    applyBoost(
      k,
      Math.round(gp.tune.trickBoostSec * HZ),
      gp.tune.trickBoostMul,
      BOOST_TRICK,
    )
    pushEvent(gp, tick, 'trickLand', k.seat, k.trickKind)
    k.trickPending = false
    trickArmed[seat] = false
  }
}

export function cancelDriftCharge(k: GpKart) {
  clearDrift(k)
  pendingMt[k.seat] = 0
}
