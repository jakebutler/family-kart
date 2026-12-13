import type { Kart, Race } from './index'
import type { Input } from '../contracts'
import type { RaceRoute } from '../routes'
export type Skill = 'easy' | 'normal' | 'hard'
// Split the seed into separate streams for reactions, style and steering lapses.
// CPU decisions never consume the gift generator or depend on roster order.
export function rivalSample(seed: number, seat: number, channel: number) {
  let x =
    seed ^ Math.imul(seat + 1, 0x9e3779b1) ^ Math.imul(channel, 0x517cc1b7)
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

export type Drift = {
  charge: number
  burst: number
  grip: number
  slow: number
  cooldown: number
  shield: number
  slide: number
  chains: number
  wet: boolean
}
export function setupDrift(): Drift {
  return {
    charge: 0,
    burst: 0,
    grip: 0,
    slow: 0,
    cooldown: 0,
    shield: 0,
    slide: 0,
    chains: 0,
    wet: false,
  }
}
export function isRally(route: RaceRoute | null) {
  return (
    route?.name === 'Evergreen Rally' ||
    !!route?.landmarks.some((l) => l.name === 'Snoqualmie Valley Trail')
  )
}
type Hazard = RaceRoute['hazards'][number]
const clamp = (x: number, v: number) => Math.max(-v, Math.min(v, x))

// Keep the racing line and the visuals on the very same tick. The warning
// stripe appears before a crossing, allowing time to take the open lane.
export function hazardFrame(h: Hazard, tick: number) {
  const period = h.kind === 'traffic' ? 420 : 330
  // Bring early crossings into view for ordinary grid acceleration.
  const lead =
    h.kind === 'traffic' ? (h.s < 300 ? 180 : h.s < 500 ? 240 : 0) : 0
  const elapsed = tick + Math.round(h.s * 3) + lead
  const phase = elapsed % period
  const cycle = Math.floor(elapsed / period)
  const side = h.offset < 0 ? -1 : 1
  let offset = h.offset,
    active = true,
    cue = false
  if (h.kind === 'traffic') {
    // A cross-street shuttle waits beyond the shoulder, then drives through.
    // Its tail clears the far lane before the next warning begins.
    cue = phase < 120
    active = phase >= 120 && phase < 258
    offset = side * (8.4 - 16.8 * Math.max(0, Math.min(1, (phase - 120) / 138)))
  } else if (h.kind === 'ball') {
    cue = phase < 120
    active = phase >= 120 && phase < 228
    offset = side * (5.65 - 8.1 * Math.min(1, Math.max(0, (phase - 120) / 108)))
  } else if (h.kind === 'sprinkler') {
    cue = phase < 90
    active = phase >= 90 && phase < 150
  } else if (h.kind === 'barrier') {
    offset = clamp(
      h.offset + side * 1.22 * Math.sin((phase * Math.PI) / 165),
      3.5,
    )
    cue = true
  }
  return { offset, active, cue, cycle, phase }
}
// Grip only changes on entry. A long stop in one puddle cannot repeatedly
// renew it. Sand is a speed cap while inside, with a half-second fade out.
type Indexed = { h: Hazard; i: number }
export function indexHazards(hazards: readonly Hazard[]) {
  const buckets = new Map<number, Indexed[]>()
  for (const [i, h] of hazards.entries()) {
    // Every possible old station for contact, including a full boosted step.
    for (
      let cell = Math.floor((h.s - 2.2) / 8);
      cell <= Math.floor((h.s + 1.55) / 8);
      cell++
    ) {
      if (!buckets.has(cell)) buckets.set(cell, [])
      buckets.get(cell)!.push({ i, h })
    }
  }
  return buckets
}
export type Move = { k: Kart; s: number; x: number }
function touch(move: Move, h: Hazard, oldOffset: number, newOffset: number) {
  // Intersect the longitudinal and lateral intervals in normalized tick time.
  // A moving ball can clip a kart even if both endpoints are clear.
  let min = 0,
    max = 1
  const axis = (start: number, end: number, r: number) => {
    const delta = end - start
    if (!delta) return Math.abs(start) <= r
    const a = (-r - start) / delta,
      b = (r - start) / delta
    min = Math.max(min, Math.min(a, b))
    max = Math.min(max, Math.max(a, b))
    return min <= max
  }
  return axis(move.s - h.s, move.k.s - h.s, 1.54) &&
    axis(
      move.x - oldOffset,
      move.k.x - newOffset,
      h.kind === 'ball' ? 1.15 : h.kind === 'traffic' ? 2.45 : 1.36,
    )
    ? min
    : Infinity
}
export function resolveHazards(
  r: Race,
  moves: Move[],
  index: ReturnType<typeof indexHazards>,
) {
  const balls = new Map<number, { k: Kart; t: number; cycle: number }>()
  const impacts = new Map<Kart, number>()
  for (const move of moves) {
    const { k } = move
    if (k.retired || k.finish !== null) continue
    const d = k.drift!
    let wet = false
    const entries = index.get(Math.floor(move.s / 8))
    if (entries)
      for (const { h, i } of entries) {
        const now = hazardFrame(h, r.tick)
        if (!now.active || (h.kind === 'ball' && r.spent?.[i] === now.cycle))
          continue
        const next = hazardFrame(h, r.tick + 1)
        const t = touch(
          move,
          h,
          now.offset,
          next.active ? next.offset : now.offset,
        )
        if (!Number.isFinite(t)) continue
        switch (h.kind) {
          case 'puddle':
            wet = true
            break
          case 'sand':
            d.slow = 30
            break
          case 'ball': {
            const first = balls.get(i)
            if (
              !first ||
              first.t > t ||
              (first.t === t && first.k.seat > k.seat)
            )
              balls.set(i, { k, t, cycle: now.cycle })
            break
          }
          case 'traffic':
            impacts.set(k, 0.62)
            break
          case 'barrier':
            impacts.set(k, Math.min(impacts.get(k) ?? 1, 0.73))
            break
          case 'sprinkler':
            if (!impacts.has(k)) impacts.set(k, 0.85)
            break
        }
      }
    if (wet && !d.wet && !d.grip) d.grip = 45
    d.wet = wet
  }
  for (const [i, { k, cycle }] of balls) {
    ;(r.spent ??= {})[i] = cycle
    if (!impacts.has(k)) impacts.set(k, 0.85)
  }
  for (const { k } of moves) {
    const d = k.drift!
    if (d.shield) {
      d.shield--
      continue
    }
    const multiplier = impacts.get(k)
    if (!multiplier) continue
    k.v *= multiplier
    d.shield = 90
    d.charge = d.burst = 0
  }
}
export const CHARGE_READY = 18,
  CHARGE_FULL = 28,
  CHARGE_MAX = 30
// Turn into a bend, then center the controls. A small dead zone lets a thumb
// release the stick without needing an exactly-zero analog sample.
export function handling(r: Race, k: Kart, input: Input, curve: number) {
  const d = (k.drift ??= setupDrift())
  for (const name of ['cooldown', 'burst', 'grip', 'slow'] as const)
    if (d[name]) d[name]--
  const direction = Math.sign(curve)
  const inward = input.steer * direction
  if (input.brake || Math.abs(k.x) > 4.35 || k.v < 6) {
    d.charge = d.burst = 0
  } else if (
    !d.cooldown &&
    Math.abs(curve) > 0.008 &&
    inward > (r.difficulty === 'easy' ? 0.29 : 0.35)
  ) {
    if (d.slide !== direction) d.charge = 0
    d.slide = direction
    d.charge = Math.min(CHARGE_MAX, d.charge + 1)
  } else if (Math.abs(input.steer) < 0.12 && d.charge >= CHARGE_READY) {
    d.burst = d.charge >= CHARGE_FULL ? 60 : 42
    d.charge = 0
    d.cooldown = 138
    d.chains++
  } else if (
    d.charge &&
    Math.sign(input.steer) === -d.slide &&
    Math.abs(input.steer) > 0.35
  ) {
    d.charge = 0
  } else d.charge = Math.max(0, d.charge - 2)
  return d
}
