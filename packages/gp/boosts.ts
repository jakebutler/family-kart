import {
  applyBoost,
  BOOST_ROCKET,
  BOOST_TRICK,
  HZ,
  pushEvent,
  startSpin,
} from './physics'
import type { GpKart, GpState } from './types'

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

/** Ramps and leaps out of the river trick by themselves. This pays it out. */
export function landTrick(gp: GpState, k: GpKart, tick: number) {
  if (k.rocket === 1 && k.invulnTicks <= 0) k.rocket = 0
  if (k.mode !== 'ground' || !k.trickPending) return
  applyBoost(
    k,
    Math.round(gp.tune.trickBoostSec * HZ),
    gp.tune.trickBoostMul,
    BOOST_TRICK,
  )
  pushEvent(gp, tick, 'trickLand', k.seat, k.trickKind)
  k.trickPending = false
}
