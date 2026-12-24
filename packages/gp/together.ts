import type { Input } from '../contracts'
import type { Kart, Race } from '../sim'
import { gpBot } from './ai'
import { applyBoost, BOOST_MUSHROOM, DT, HZ, wrapPi } from './physics'
import type { GpClass, GpHit, GpItemId, GpKart, GpState } from './types'

/**
 * Grown-ups and children race together on one screen, and nobody should drive
 * alone for a whole race. None of this touches the steering of somebody who
 * keeps to the road, and nothing of it blows on the Expert level.
 */
export const FAIR = {
  /** So many metres behind the leader, a salmon carries its rider. */
  far: 80,
  /** So close behind the leader, or after so many seconds, it sets them down. */
  near: 9,
  most: 9,
  /** Its last flick of the tail is often enough to get past: so many ticks. */
  flick: 75,
  /** Radians away from the road at which somebody counts as turned round. */
  astray: 0.8,
  /** After so many ticks of that, help turns the kart by so much a second. */
  patience: 18,
  turn: 4.2,
}

/** How much faster the salmon is than its rider, where it carries anybody. */
const SALMON: Record<GpClass, number> = {
  picnic: 1.55,
  rally: 1.45,
  gp: 0,
  dash: 0,
}
/** What the wind in the back adds to top speed, and that in the face takes. */
const TAILWIND: Record<GpClass, number> = {
  picnic: 0.14,
  rally: 0.09,
  gp: 0,
  dash: 0,
}
/** In the back of whoever is behind the leader, where several people race. */
const LEE: Record<GpClass, number> = {
  picnic: 0.18,
  rally: 0.12,
  gp: 0,
  dash: 0,
}
const HEADWIND: Record<GpClass, number> = {
  picnic: 0.06,
  rally: 0.04,
  gp: 0,
  dash: 0,
}

/** What a box holds for somebody who has lost the others. */
export const FAR_ROLL: Partial<Record<GpItemId, number>> = {
  salmon: 60,
  star: 22,
  mushroom: 18,
}

const isCpu = (race: Race, seat: number) => !!race.cpu?.includes(seat)
const kartIn = (gp: GpState, seat: number) =>
  gp.karts.find((k) => k.seat === seat) as GpKart
/** 0 up to `from` metres, 1 from `to` on. */
const share = (metres: number, from: number, to: number) =>
  Math.max(0, Math.min(1, (metres - from) / (to - from)))

/** Metres to the next kart ahead, or 0 for the leader. */
function gapAhead(race: Race, me: Kart) {
  let gap = Infinity
  for (const o of race.karts)
    if (o !== me && !o.retired && o.s > me.s) gap = Math.min(gap, o.s - me.s)
  return gap === Infinity ? 0 : gap
}

/**
 * Metres to the leader. Two children far behind keep each other company, but
 * wind and salmon are there to bring them back to those in front.
 */
const gapToFront = (race: Race, me: Kart) =>
  race.karts.reduce(
    (far, o) => (o.retired ? far : Math.max(far, o.s - me.s)),
    0,
  )

/**
 * A player far behind the next kart is a little faster, and so is the computer
 * driver who chases the leading player. Where several people race, all of them
 * behind the leader have the wind in the back, and whoever is far ahead of their
 * middle has it in the face. Computer drivers never feel that, and whoever plays
 * alone keeps their full speed.
 */
export function blowTailwind(race: Race, gp: GpState) {
  const people = race.karts.filter((o) => !isCpu(race, o.seat) && !o.retired)
  const mid = people.reduce((sum, o) => sum + o.s, 0) / people.length
  for (const me of race.karts) {
    let gap = gapAhead(race, me)
    if (isCpu(race, me.seat)) {
      const next = race.karts.find((o) => o !== me && o.s === me.s + gap)
      const front = people.every((o) => o.s <= me.s + gap)
      if (!next || !people.includes(next) || !front) gap = 0
    }
    let wind = share(gap, 35, 140) * TAILWIND[gp.klass]
    if (people.length > 1 && people.includes(me)) {
      const back = share(gapToFront(race, me), 15, 110) * LEE[gp.klass]
      wind = Math.max(wind, back)
      wind -= share(me.s - mid, 30, 200) * HEADWIND[gp.klass]
    }
    kartIn(gp, me.seat).wind = wind
  }
}

/** Has this player lost the others? Computer drivers never have. */
export function isFar(race: Race, seat: number) {
  if (!SALMON[race.gp!.klass] || isCpu(race, seat)) return false
  const me = race.karts.find((o) => o.seat === seat)
  return !!me && gapToFront(race, me) > FAIR.far
}

export function startCarry(k: GpKart) {
  k.carry = FAIR.most * HZ
}

/**
 * Whoever sits on the salmon has nothing to do but hold on: it knows the way,
 * and nothing on the road stops it. Returns the controls for this step.
 */
export function carry(race: Race, inputs: ReadonlyMap<number, Input>) {
  const gp = race.gp as GpState
  let out: Map<number, Input> | null = null
  for (const k of gp.karts) {
    if (!k.carry) continue
    const legacy = race.karts.find((o) => o.seat === k.seat) as Kart
    const there = gapToFront(race, legacy) < FAIR.near || legacy.finish !== null
    if (--k.carry <= 0 || there || k.mode === 'rescue') {
      k.carry = undefined
      k.invulnTicks = Math.max(k.invulnTicks, 60)
      applyBoost(k, FAIR.flick, 1.3, BOOST_MUSHROOM)
      continue
    }
    out ??= new Map(inputs)
    const { steer, brake, gas, pitch } = gpBot(race, k.seat, 'hard')
    out.set(k.seat, { steer, brake, gas, pitch })
    k.invulnTicks = Math.max(k.invulnTicks, 2)
    applyBoost(k, 3, SALMON[gp.klass], BOOST_MUSHROOM)
  }
  return out ?? inputs
}

/**
 * Small children hold the stick over until they face the wall, and then do not
 * know what to do. With steering help the kart turns back to the road alone.
 */
export function turnBack(gp: GpState, k: GpKart, hit: GpHit) {
  if (!gp.assists?.[k.seat]) return
  const off = wrapPi(hit.sample.yaw - k.yaw)
  const turning = (k.astray ?? 0) > FAIR.patience
  if (
    k.mode !== 'ground' ||
    k.ride !== undefined ||
    Math.abs(off) < (turning ? 0.25 : FAIR.astray)
  ) {
    k.astray = undefined
    return
  }
  k.astray = (k.astray ?? 0) + 1
  if (!turning) return
  const step = Math.min(Math.abs(off), FAIR.turn * DT)
  k.yaw = wrapPi(k.yaw + Math.sign(off) * step)
}

/** With steering help, a hard knock ends with a push. */
export function pickUp(gp: GpState, k: GpKart) {
  if (gp.assists?.[k.seat] && SALMON[gp.klass])
    applyBoost(k, 60, 1.3, BOOST_MUSHROOM)
}
