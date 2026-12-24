import type { Input } from '../contracts'
import type { Kart, Race } from '../sim'
import { gpBot } from './ai'
import {
  applyBoost,
  BOOST_MUSHROOM,
  DT,
  HZ,
  pushEvent,
  speedXZ,
  wrapPi,
} from './physics'
import type { GpHit, GpItemId, GpKart, GpState } from './types'

/**
 * Grown-ups and children race together on one screen. What evens that out never
 * touches the steering of somebody who keeps to the road: a salmon that carries
 * whoever is far behind, and a hand that turns round whoever faces a wall.
 */
export const FAIR = {
  /** So many metres behind the next kart, the salmon carries its rider. */
  far: 70,
  /** And sets them down so close behind it. */
  near: 14,
  most: 9,
  pace: { picnic: 1.55, rally: 1.45, gp: 0, dash: 0 },
  astray: 0.8,
  patience: 18,
  turn: 4.2,
  after: 1.3,
  odds: 1,
}

const isCpu = (race: Race, seat: number) => !!race.cpu?.includes(seat)

/** Metres to the next kart ahead, or 0 for the leader. */
export function gapAhead(race: Race, seat: number) {
  const me = race.karts.find((o) => o.seat === seat)
  let gap = Infinity
  if (!me) return 0
  for (const o of race.karts)
    if (o !== me && !o.retired && o.s > me.s) gap = Math.min(gap, o.s - me.s)
  return gap === Infinity ? 0 : gap
}

/** Has this player lost the others? Computer drivers never have. */
export function isFar(race: Race, seat: number) {
  const gp = race.gp as GpState
  if (!FAIR.pace[gp.klass] || isCpu(race, seat)) return false
  return gapAhead(race, seat) > FAIR.far
}

/** What a box holds for somebody who has lost the others. */
export const FAR_ROLL: Partial<Record<GpItemId, number>> = {
  salmon: 60,
  star: 22,
  mushroom: 18,
}

export function startCarry(k: GpKart) {
  k.carry = FAIR.most * HZ
}

/**
 * Whoever rides the salmon has nothing to do but hold on: it knows the way, and
 * nothing in the road stops it. Returns the controls for this step.
 */
export function carry(race: Race, inputs: ReadonlyMap<number, Input>) {
  const gp = race.gp as GpState
  let out: Map<number, Input> | null = null
  for (const k of gp.karts) {
    if (!k.carry) continue
    const legacy = race.karts.find((o) => o.seat === k.seat) as Kart
    const gap = gapAhead(race, k.seat)
    k.carry--
    if (k.mode === 'rescue' || legacy.finish !== null || gap < FAIR.near)
      k.carry = 0
    if (!k.carry) {
      k.carry = undefined
      k.invulnTicks = Math.max(k.invulnTicks, 60)
      continue
    }
    out ??= new Map(inputs)
    out.set(k.seat, {
      ...gpBot(race, k.seat, 'hard'),
      use: false,
      itemHold: false,
    })
    k.invulnTicks = Math.max(k.invulnTicks, 2)
    applyBoost(k, 3, FAIR.pace[gp.klass], BOOST_MUSHROOM)
  }
  return out ?? inputs
}

/**
 * Small children hold the stick over until they face the wall, and then do not
 * know what to do. With steering help, the kart turns back to the road alone.
 */
export function turnBack(gp: GpState, k: GpKart, hit: GpHit) {
  if (!gp.assists?.[k.seat]) return
  const off = wrapPi(hit.sample.yaw - k.yaw)
  const going = (k.astray ?? 0) > FAIR.patience
  if (
    k.mode !== 'ground' ||
    k.ride !== undefined ||
    Math.abs(off) < (going ? 0.25 : FAIR.astray)
  ) {
    if (k.astray) k.astray = undefined
    return
  }
  k.astray = (k.astray ?? 0) + 1
  if (!going) return
  k.yaw = wrapPi(
    k.yaw + Math.sign(off) * Math.min(Math.abs(off), FAIR.turn * DT),
  )
  void speedXZ
  void pushEvent
}

/** With steering help, a hard knock ends with a push. */
export function pickUp(gp: GpState, k: GpKart) {
  if (!gp.assists?.[k.seat] || !FAIR.pace[gp.klass]) return
  applyBoost(k, 60, FAIR.after, BOOST_MUSHROOM)
}
