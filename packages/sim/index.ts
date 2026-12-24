import { bumpers, type Bump } from './contacts'
import {
  handling,
  indexHazards,
  isRally,
  resolveHazards,
  setupDrift,
  type Move,
  type Drift,
} from './skill'
import { grantState, checkGifts, effectiveBoost, type GiftState } from './gifts'
import { neutral, type Input } from '../contracts'

import type { RaceRoute } from '../routes'
import { pathSampler } from './studio'

export let LENGTH = 320
export const STRAIGHT = 80,
  HALF = 5,
  HZ = 60
export const RADIUS = (LENGTH / 2 - STRAIGHT) / Math.PI
export let gates: readonly number[] = [80, 160, 240, LENGTH]
export let giftRows: number[] = []
export let course: RaceRoute | null = null
let gravel = false
let indexed = indexHazards([])
let sample: ReturnType<typeof pathSampler> | null = null
// One immutable course per browser room. Select once, before any race or
// renderer is constructed. No route or network state enters step().
export function setRoute(route: RaceRoute | null, party = false) {
  course = route
  gravel = isRally(route)
  indexed = indexHazards(route?.hazards ?? [])
  giftRows =
    route && party
      ? [0.125, 0.32, 0.52, 0.64, 0.76, 0.86].map((t) => t * route.length)
      : []
  sample = route ? pathSampler(route) : null
  LENGTH = route?.length ?? 320
  gates = route ? [...route.gates, LENGTH] : [80, 160, 240, 320]
}

export type Kart = {
  bump?: Bump
  drift?: Drift
  gift: GiftState
  seat: number
  s: number
  x: number
  v: number
  turn: number
  next: number
  finish: number | null
  retired: boolean
  edgeTicks: number
  resets: number
}
export type Race = {
  ghost?: { seat: number; s: number; x: number; turn: number; ms: number }
  /** The ghost of a Grand Prix time trial. It is only ever drawn. */
  gpGhost?: import('./ghost').GhostPose
  gp?: import('../gp/types').GpState
  /** A balloon battle. Its karts, items and events are in `gp`. */
  battle?: import('../battle/types').BattleState
  spent?: Record<number, number>
  views?: number[]
  /** Whom each seat watches once its own driver is out. Only for showing. */
  focus?: (number | undefined)[]
  cpu?: number[]
  /** Who drives each seat, and in what. Only pictures read this. */
  looks?: number[]
  difficulty?: 'easy' | 'normal' | 'hard'
  hazards?: boolean
  seed: number
  tick: number
  karts: Kart[]
  deadline: number
  done: boolean
}
export const active = (k: Kart) => k.finish === null && !k.retired

const GRACE_MS = 45_000
const HARD_LIMIT_MS = 240_000
const GRID_S = -4
const REST = neutral()

// Draw lanes, never seats. Rotate the whole grid, then vary relative order
// by unranking the remaining positions. Positive seeds visit all assignments
// in each n! cycle for n drivers. The default seed keeps lobby order. A saved
// cup heat reproduces everyone's original starting lane on restart.
function startingLanes(count: number, seed: number) {
  const lanes = Array.from({ length: count }, (_, i) => i)
  if (count < 2) return lanes
  const serial = (seed - 1) >>> 0,
    rotation = serial % count
  let rank = Math.floor(serial / count)
  for (let end = count - 1; end > 1; end--) {
    const j = end - (rank % end)
    ;[lanes[end], lanes[j]] = [lanes[j], lanes[end]]
    rank = Math.floor(rank / end)
  }
  return lanes.map((lane) => (lane + rotation) % count)
}
export function createRace(seats: number[], seed = 1): Race {
  const lanes = startingLanes(seats.length, seed)
  return {
    tick: 0,
    seed,
    deadline: Math.max(HARD_LIMIT_MS, Math.ceil(LENGTH / 7) * 1000),
    done: false,
    karts: seats.map((seat, i) => ({
      seat,
      gift: grantState(),
      s: GRID_S,
      x: (lanes[i] - (seats.length - 1) / 2) * 2.15,
      v: 0,
      turn: 0,
      next: -1,
      finish: null,
      retired: false,
      edgeTicks: 0,
      resets: 0,
    })),
  }
}

// Clockwise stadium. s is unwrapped centerline distance, x is rightward lane offset.
// Race progress is kept separately from this wrapped presentation coordinate.
export function pose(s: number, x = 0) {
  if (sample) return sample(s, x)
  const d = (((s + STRAIGHT / 2) % LENGTH) + LENGTH) % LENGTH
  const mirror = d >= LENGTH / 2 ? -1 : 1
  const local = d % (LENGTH / 2)
  const angle = Math.max(0, local - STRAIGHT) / RADIUS
  return {
    x: mirror * (x - RADIUS) * Math.cos(angle),
    z:
      mirror *
      (local < STRAIGHT
        ? STRAIGHT / 2 - local
        : -STRAIGHT / 2 - (RADIUS - x) * Math.sin(angle)),
    yaw: (mirror < 0 ? Math.PI : 0) + angle,
    curve: local >= STRAIGHT,
    curvature: local >= STRAIGHT ? 1 / RADIUS : 0,
  }
}

// At the speed cap a tick spans less than half a meter. Each update may cross
// at most one trigger. The first H crossing arms the kart and awards no lap.
export function crossing(k: Kart, old: number, tick: number) {
  if (!active(k) || k.s <= old || Math.abs(k.x) > HALF) return
  const line = k.next < 0 ? 0 : gates[k.next]
  if (old >= line || k.s < line) return
  k.next++
  k.gift.gates[k.next] = Math.round(
    ((tick + (line - old) / (k.s - old)) * 1000) / HZ,
  )
  if (line === LENGTH) {
    k.finish = Math.round(((tick + (line - old) / (k.s - old)) * 1000) / HZ)
    k.s = LENGTH
    k.v = 0
    k.turn = 0
  }
}

export function recover(k: Kart) {
  if (!active(k)) return
  // The approved corridor is convex across its width. Recenter at the
  // current legal distance instead of looping a child back to the last turn.
  // A position past a missed gate must be reset upstream of it.
  const lower = k.next < 0 ? GRID_S : k.next === 0 ? 0 : gates[k.next - 1]
  const upper = k.next < 0 ? 0 : gates[k.next]
  k.s = Math.min(upper - 0.01, Math.max(lower, k.s))
  k.v = 4
  k.turn = k.x = k.edgeTicks = 0
  k.resets++
  if (k.drift) k.drift = { ...setupDrift(), chains: k.drift.chains }
  k.gift.ticks = 0
}

function drive(k: Kart, input: Input, r: Race) {
  const tick = r.tick
  const old = k.s,
    { curve, curvature } = pose(old)
  const grip = k.drift?.grip
  const sand = k.drift?.slow ?? 0
  const d = r.difficulty ? handling(r, k, input, curvature) : undefined
  const easy = r.difficulty === 'easy',
    hard = r.difficulty === 'hard'
  // Loose gravel carries the rear end through a release. Countersteering
  // or braking restores normal response. The low-speed grid stays precise.
  const slide = gravel && k.v > 7 && !input.brake && k.turn * input.steer >= 0
  const gripFactor = slide ? (easy ? 0.8 : 0.58) : 1
  k.turn +=
    (input.steer - k.turn) *
    (hard ? 0.32 : easy ? 0.18 : 0.22) *
    (grip ? 0.75 : 1) *
    gripFactor
  const boost = effectiveBoost(k.gift, input.brake)
  const speedLimit = curve ? 14 : 17
  // Steering toward an apex shortens the racing line. Sustained full
  // lock scrubs speed progressively at either shoulder instead.
  const shoulder =
    Math.max(0, (Math.abs(k.x) - 3.9) / (HALF - 3.9)) *
    (d ? Math.min(1, Math.abs(k.turn) * 2.5) : 1)
  const obstacle =
    !r.difficulty &&
    course?.hazards.find(
      (h) => Math.abs(k.x - h.offset) <= 1.3 && Math.abs(old - h.s) < 1.3,
    )
  if (obstacle) {
    const limit = {
      ball: 6,
      puddle: 9,
      barrier: 4,
      sprinkler: 10,
      sand: 7,
      traffic: 5,
    }[obstacle.kind]
    k.v = Math.min(k.v, limit)
  }
  const target = speedLimit - (speedLimit - 7.2) * shoulder
  const sandLimit = sand ? speedLimit * (1 - sand / 120) : Infinity
  const acceleration = input.brake ? -25 : Math.min(8, (target - k.v) * 4)
  k.v = Math.min(sandLimit, Math.max(0, k.v + acceleration / HZ))

  // Deliberately slight road-following assist. Without steering, drivers
  // drift to the outer lane in a bend but never get pinned to the barrier.
  const drift = curve ? Math.sign(curvature) * 1.85 : 0
  const correction = easy ? 0.72 : hard ? 0.22 : 0.48
  // The novice assist adds centering on release. All presets resist outward
  // drift in the last lane so a neutral kart can never lodge in a hairpin.
  const guard = d ? Math.sign(k.x) * Math.max(0, Math.abs(k.x) - 3.1) * 1.35 : 0
  const dx =
    (k.turn * 6.6 - drift * (easy ? 0.85 : 1) - k.x * correction - guard) *
    Math.min(1, k.v / 8)
  k.x = Math.max(-HALF, Math.min(HALF, k.x + dx / HZ))
  // Bursts and gifts never multiply. A skill release also works on a bend.
  const forward =
    obstacle || (!d?.burst && boost === 1)
      ? k.v
      : Math.min(
          sandLimit,
          k.v * Math.max(boost, d?.burst ? 1.2 : 1),
          curve ? (d?.burst ? 16.8 : 14) : 20.4,
        )
  // Ease in the line advantage after the grid. Starting in the inside slot
  // should not decide a short race, even on a course that opens on a turn.
  const line = d
    ? Math.max(0, Math.min(1, old / 26, Math.abs(k.turn) * 2.5))
    : 1
  // Auto-steer follows the reference pace across the grid. Committing to
  // the inside shortens the line, but a pack squeezing a driver outside
  // must not penalize a correctly held turn.
  const apex = curvature * k.x
  const gain = d && k.turn * curvature > 0 ? Math.max(0, apex) : apex
  k.s += forward / HZ / (1 - line * gain)
  crossing(k, old, tick)

  const pinned =
    Math.abs(k.x) >= HALF && !input.brake && Math.sign(dx) === Math.sign(k.x)
  k.edgeTicks = pinned ? k.edgeTicks + 1 : 0
  if (k.edgeTicks >= 3 * HZ) recover(k)
}

export function step(
  r: Race,
  inputs: ReadonlyMap<number, Input>,
  onSwap?: (from: number, to: number) => void,
) {
  if (r.done) return
  const moves: Move[] | null =
    r.difficulty && r.hazards && indexed.size ? [] : null
  for (const k of r.karts) {
    if (!active(k)) continue
    const prior = k.resets
    if (moves) moves.push({ k, x: k.x, s: k.s })
    drive(k, inputs.get(k.seat) ?? REST, r)
    if (moves && k.resets !== prior) moves.pop()
    if (k.finish !== null) {
      if (k.finish > r.deadline) {
        k.finish = null
        k.retired = true
      } else {
        r.deadline = Math.min(r.deadline, k.finish + GRACE_MS)
      }
    }
  }
  if (r.difficulty && r.karts.length > 1) bumpers(r)
  if (moves) resolveHazards(r, moves, indexed)
  if (giftRows.length) checkGifts(r, inputs, giftRows, onSwap)
  r.tick++
  if ((r.tick * 1000) / HZ >= r.deadline) {
    for (const k of r.karts) if (active(k)) k.retired = true
  }
  r.done = r.karts.every((k) => !active(k))
  if (r.done && giftRows.length) for (const k of r.karts) k.gift = grantState()
}

export function ordered(r: Race) {
  return [...r.karts].sort((a, b) => {
    if (a.finish !== null || b.finish !== null) {
      return (a.finish ?? Infinity) - (b.finish ?? Infinity) || a.seat - b.seat
    }
    return (
      Number(a.retired) - Number(b.retired) ||
      b.next - a.next ||
      b.s - a.s ||
      a.seat - b.seat
    )
  })
}
export function rank(r: Race, k: Kart) {
  return k.finish === null
    ? ordered(r).indexOf(k) + 1
    : 1 +
        r.karts.filter((o) => o.finish !== null && o.finish < k.finish!).length
}
/**
 * What the race clock shows, in ms. A Grand Prix counts steps from the moment
 * the karts stand on the grid, but its clock starts at the green light.
 */
export const raceMs = (r: Race, tick = r.tick) =>
  (Math.max(0, tick - (r.gp?.tune.countdownTicks ?? 0)) * 1000) / HZ
export function clock(ms: number) {
  const n = Math.round(ms)
  return (
    Math.floor(n / 60000) +
    ':' +
    String(Math.floor(n / 1000) % 60).padStart(2, '0') +
    '.' +
    String(n % 1000).padStart(3, '0')
  )
}

// Repeatable, time-based traces for the keyboard rehearsal. These drivers
// never read another kart's position or change decisions based on race state.
export function trace(tick: number, seat: number): Input {
  const t = tick / HZ
  const cornering = (t > 3.3 && t < 9) || (t > 13.5 && t < 19.5)
  return {
    steer: cornering ? 0.55 - seat * 0.065 : Math.sin(t * 1.6 + seat) * 0.22,
    brake: t > 5 + seat && t < 5 + seat * 1.16,
  }
}
