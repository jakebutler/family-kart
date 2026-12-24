import type { Race } from '../sim'
import { rideOf } from './rides'
import { gravityAt } from './rides/gravity'
import { gpTrack } from './session'
import type { GpKart, GpState, GpTrack } from './types'

/** Ways to move that ask something new of a driver. Loops and pipes do not. */
export type HintKind = 'ball' | 'cannon' | 'rail' | 'gravity' | 'goals'

export type Hint = {
  kind: HintKind
  words: string
  /** What the driver has learnt once this is over: course, kind and seat. */
  key: string
  /** When it began. Pictures move by it. */
  tick: number
}

const WORDS: Record<HintKind, string> = {
  ball: 'ROLL!',
  cannon: 'RINGS!',
  rail: 'HOP!',
  gravity: 'FLOAT!',
  goals: 'SHOOT!',
}

/** Ticks that a hint stays, and how many of them count as having seen it. */
const STAY = 96
const READ = 48
/** Ticks of steering that show that somebody has understood. */
const GRASP = 30
/** Metres before a goal. */
const NEAR = 60

type Seat = {
  /** What there was to learn at the last look. */
  here: HintKind | null
  hint: Hint | null
  /** The tick of the last look, and ticks of steering since the hint began. */
  tick: number
  steered: number
  line?: number
}

/** What a kart has just met that its driver may not know yet. */
function lesson(track: GpTrack, gp: GpState, k: GpKart): HintKind | null {
  if (k.mode === 'rescue') return null
  const ride = rideOf(track, k)
  if (ride?.kind === 'cannon')
    return ride.rings?.length || ride.debris?.length ? 'cannon' : null
  if (ride?.kind === 'ball' || ride?.kind === 'rail') return ride.kind
  if (gravityAt(track, k.wrapS) < 0.6) return 'gravity'
  // A ball that lies between the kart and a goal.
  const shot = track.goals?.some((g) => {
    const far = g.s - k.wrapS
    if ((g.dir ?? 1) < 0 || far < 12 || far > NEAR) return false
    return gp.balls?.some((b, i) => {
      if (!b.live || (g.balls && !g.balls.includes(track.balls![i].id)))
        return false
      const s = track.samples[b.i]?.s ?? -1
      return s > k.wrapS && s < g.s
    })
  })
  return shot ? 'goals' : null
}

/**
 * One-picture hints for each new way to move: for a second and a half on the
 * first lap, and never again once a driver has seen or done it. Keep `memory`
 * for the evening.
 */
export function createHints(memory: Set<string> = new Set()) {
  const seats = new Map<number, Seat>()

  const grasped = (o: Seat, gp: GpState, k: GpKart, seat: number) => {
    if (o.hint!.kind === 'rail') return (k.rideN ?? o.line) !== o.line
    if (o.hint!.kind === 'goals')
      return !!gp.balls?.some((b) => b.last === seat && b.age < GRASP)
    return o.steered >= GRASP
  }

  return {
    /**
     * What to show a seat now. Ask once a frame. `steer` is what the player's
     * own hand does; without it steering help counts as the player.
     */
    at(race: Race, seat: number, steer?: number): Hint | null {
      const track = gpTrack()
      const gp = race.gp
      const k = gp?.karts.find((o) => o.seat === seat)
      if (!track || !gp || !k || race.cpu?.includes(seat)) return null
      let o = seats.get(seat)
      // Another race has begun.
      if (!o || race.tick < o.tick)
        seats.set(seat, (o = { here: null, hint: null, tick: 0, steered: 0 }))
      const passed = Math.min(10, race.tick - o.tick)
      o.tick = race.tick
      const ended = race.karts.find((c) => c.seat === seat)?.finish != null
      const here =
        gp.flow === 'race' && !ended && k.lap <= 1 ? lesson(track, gp, k) : null
      if (o.hint) {
        const hand =
          steer ??
          (o.hint.kind === 'cannon'
            ? (k.rideV ?? 0) / 12
            : (k.steerSmooth ?? 0))
        if (Math.abs(hand) > 0.3) o.steered += passed
        const age = race.tick - o.hint.tick
        const done = grasped(o, gp, k, seat)
        // Whoever has driven past the ball may still read about it.
        const gone = here !== o.hint.kind && (here || o.hint.kind !== 'goals')
        if (done || age >= STAY || gone) {
          if (done || age >= READ) memory.add(o.hint.key)
          o.hint = null
        }
      } else if (here && here !== o.here) {
        const key = `${track.key}/${here}/${seat}`
        if (!memory.has(key)) {
          o.hint = { kind: here, words: WORDS[here], key, tick: race.tick }
          o.steered = 0
          o.line = k.rideN
        }
      }
      o.here = here
      return o.hint
    },
  }
}

/** Does the item have to wait? Nobody can use one in the air of a cannon. */
export function locked(track: GpTrack, k: GpKart) {
  return rideOf(track, k)?.kind === 'cannon'
}

/** Is this a ride that goes well with no hand on the wheel at all? */
export function steersItself(track: GpTrack, k: GpKart) {
  const ride = rideOf(track, k)
  if (ride?.kind === 'cannon' || ride?.kind === 'rail') return true
  return ride?.kind === 'mag' && (ride.guide ?? 0) >= 1
}
