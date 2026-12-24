// The table of rides, and the one place where the engine asks for them.
import type { Input } from '../../contracts'
import type { Race } from '../../sim'
import { pushEvent } from '../physics'
import { stationGap } from '../track'
import type { GpHit, GpKart, GpState, GpTrack } from '../types'
import { BALL } from './ball'
import { CANNON } from './cannon'
import { RAIL } from './rail'
import { RIDE_KINDS, type GpRide, type GpRideKind, type RideOf } from './types'

/** All that a ride gets to know about one kart in one step. */
export type RideCtx<K extends GpRideKind = GpRideKind> = {
  track: GpTrack
  gp: GpState
  k: GpKart
  ride: RideOf<K>
  /** Its place in the course's list. */
  i: number
  hit: GpHit
  tick: number
  /** What the driver does, after steering help: -1 to 1, and the pedals. */
  steer: number
  gas: boolean
  brake: boolean
  /** The stick, forward to back: -1 to 1. */
  pitch: number
  /** Is steering help on? */
  help: boolean
  car: { resets: number; turn: number }
}

/**
 * How one kind of ride behaves. All of it runs on the flat copy of the road
 * where that is a mag road, so always use the track that is handed over.
 */
export type RideRule<K extends GpRideKind> = {
  /** May this kart get on now? Asked at every step on the stretch. */
  board(ctx: RideCtx<K>): boolean
  /** Sets the kart up. The `enter` event has gone out already. */
  enter?(ctx: RideCtx<K>): void
  /** True when it did all that a step does: move, project, walls. */
  step?(ctx: RideCtx<K>): boolean
  /** Past the end of the stretch, or taken off by `leaveRide`. */
  exit?(ctx: RideCtx<K>): void
  /** Changes what a computer driver does while it is on. */
  bot?(race: Race, ctx: RideCtx<K>, input: Input, skill: string): void
  /** The lateral at which a computer driver heads for it, or null. */
  aim?(race: Race, ctx: RideCtx<K>, skill: string): number | null
  /** Two karts of which at least one is on it. True if it settled that. */
  meet?(
    track: GpTrack,
    gp: GpState,
    a: GpKart,
    b: GpKart,
    tick: number,
  ): boolean
}

type Rules = { [K in GpRideKind]?: RideRule<K> }

let table: Rules | null = null

/**
 * Rides that take over a kart. The others only change a stretch of road. The
 * table is made at first use, since these files know each other.
 */
export const rules = (): Rules =>
  (table ??= { rail: RAIL, ball: BALL, cannon: CANNON })

const ruleOf = (r: GpRide) =>
  rules()[r.kind] as RideRule<GpRideKind> | undefined

/** The ride that a kart is on, or null. */
export function rideOf(track: GpTrack, k: GpKart): GpRide | null {
  return k.ride === undefined ? null : (track.rides?.[k.ride] ?? null)
}

export const kindIndex = (r: GpRide) =>
  (RIDE_KINDS as readonly string[]).indexOf(r.kind)

function context(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  i: number,
  hit: GpHit,
  tick: number,
  drive: Pick<RideCtx, 'steer' | 'gas' | 'brake' | 'pitch' | 'help' | 'car'>,
): RideCtx {
  return { track, gp, k, ride: track.rides![i], i, hit, tick, ...drive }
}

function leave(ctx: RideCtx) {
  const { gp, k, ride, i, tick } = ctx
  ruleOf(ride)?.exit?.(ctx)
  k.ride = k.rideTicks = k.girth = undefined
  k.rideN = k.rideU = k.rideLat = k.rideV = undefined
  k.rideT = k.rideOwe = undefined
  pushEvent(gp, tick, 'exit', k.seat, kindIndex(ride), i)
}

/**
 * Gets karts on and off, and lets the ride take the step. True if it did all
 * that a step does.
 */
export function stepRide(
  track: GpTrack,
  gp: GpState,
  k: GpKart,
  hit: GpHit,
  tick: number,
  drive: Pick<RideCtx, 'steer' | 'gas' | 'brake' | 'pitch' | 'help' | 'car'>,
): boolean {
  const rides = track.rides
  if (!rides) return false
  if (k.ride !== undefined) {
    const r = rides[k.ride]
    const ctx = context(track, gp, k, k.ride, hit, tick, drive)
    // Rides are far shorter than half a lap.
    if (k.mode === 'rescue' || !(hit.s >= r.s0 - 12 && hit.s < r.s1)) leave(ctx)
  }
  if (k.ride === undefined)
    for (let i = 0; i < rides.length; i++) {
      const r = rides[i]
      if (hit.s < r.s0 || hit.s >= r.s1) continue
      const rule = ruleOf(r)
      if (!rule) continue
      const ctx = context(track, gp, k, i, hit, tick, drive)
      if (!rule.board(ctx)) continue
      k.ride = i
      k.rideTicks = 0
      pushEvent(gp, tick, 'enter', k.seat, kindIndex(r), i)
      rule.enter?.(ctx)
      break
    }
  if (k.ride === undefined) return false
  k.rideTicks = (k.rideTicks ?? 0) + 1
  const ctx = context(track, gp, k, k.ride, hit, tick, drive)
  return ruleOf(ctx.ride)?.step?.(ctx) ?? false
}

/** Takes a kart off its ride at once: it was hit, or is being rescued. */
export function dropRide(k: GpKart) {
  k.ride = k.rideTicks = k.girth = undefined
  k.rideN = k.rideU = k.rideLat = k.rideV = undefined
  k.rideT = k.rideOwe = undefined
}

/** Lets a ride settle what happens where two karts touch. */
export function rideMeet(
  track: GpTrack | null,
  gp: GpState,
  a: GpKart,
  b: GpKart,
  tick: number,
) {
  if (!track || (a.ride === undefined && b.ride === undefined)) return false
  for (const k of [a, b]) {
    const r = rideOf(track, k)
    const meet = r && ruleOf(r)?.meet
    if (meet?.(track, gp, a, b, tick)) return true
  }
  return false
}

const REST = {
  steer: 0,
  gas: false,
  brake: false,
  pitch: 0,
  help: false,
  car: { resets: 0, turn: 0 },
}

/** Lets a computer driver make good use of the ride that it is on. */
export function rideBot(
  race: Race,
  track: GpTrack,
  k: GpKart,
  hit: GpHit,
  input: Input,
  skill: string,
) {
  const ride = rideOf(track, k)
  const rule = ride && ruleOf(ride)
  if (!rule?.bot) return
  const ctx = context(track, race.gp!, k, k.ride!, hit, race.tick, REST)
  rule.bot(race, ctx, input, skill)
}

/** Where a computer driver heads to get on the next ride, or null. */
export function rideAim(
  race: Race,
  track: GpTrack,
  k: GpKart,
  hit: GpHit,
  skill: string,
) {
  if (!track.rides || k.ride !== undefined) return null
  const next = rideAhead(track, k, 45)
  const rule = next && ruleOf(next.ride)
  if (!rule?.aim) return null
  const ctx = context(track, race.gp!, k, next!.i, hit, race.tick, REST)
  return rule.aim(race, ctx, skill)
}

/** The next active ride within `reach` metres ahead of a kart, or the one it is on. */
export function rideAhead(track: GpTrack, k: GpKart, reach: number) {
  const { rides } = track
  if (!rides) return null
  if (k.ride !== undefined) return { ride: rides[k.ride], i: k.ride }
  for (let i = 0; i < rides.length; i++) {
    const r = rides[i]
    if (!ruleOf(r)) continue
    const ds = r.s0 - k.wrapS
    if (ds > 0 && ds < reach && stationGap(track, r.s0, k.wrapS) < reach)
      return { ride: r, i }
  }
  return null
}
