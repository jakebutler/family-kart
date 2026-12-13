import {
  pose,
  course,
  giftRows,
  LENGTH,
  type Kart,
  type Race,
  active,
  HZ,
} from './index'
import {
  hazardFrame,
  rivalSample,
  CHARGE_FULL,
  CHARGE_READY,
  type Skill,
} from './skill'
import { neutral, type Input } from '../contracts'

const clamp = (n: number, max = 1) => Math.max(-max, Math.min(max, n))
const profiles = {
  easy: {
    interval: 12,
    noise: 1.55,
    apex: 0.34,
    lead: 0.63,
    curveSpeed: 12.2,
    charge: 0,
    delay: 30,
    reaction: 23,
  },
  normal: {
    interval: 8,
    noise: 0.96,
    apex: 1.65,
    lead: 0.88,
    curveSpeed: 14,
    charge: 20,
    delay: 14,
    reaction: 16,
  },
  hard: {
    interval: 6,
    noise: 0.5,
    apex: 2.94,
    lead: 1.14,
    curveSpeed: 15.5,
    charge: CHARGE_FULL,
    delay: 6,
    reaction: 11,
  },
}

// Keep the opening straight wide. A kart catches up to the next one by
// taking a free lane. It can cut back to the apex after clearing the pass.
type Occupied = { x: number; distance: number; penalty: number }
function racingLine(
  r: Race,
  k: Kart,
  goal: number,
  look: number,
  prior: number,
  challenge: boolean,
) {
  const zones: Occupied[] = []
  if (r.hazards && course) {
    for (const [i, h] of course.hazards.entries()) {
      const delta = h.s - k.s
      if (delta < -1.6 || delta > look) continue
      const f = hazardFrame(h, r.tick)
      if (
        (!f.active && !f.cue) ||
        (h.kind === 'ball' && r.spent?.[i] === f.cycle)
      )
        continue
      const speed =
        Math.max(6, k.v) * (k.gift.ticks || k.drift?.burst ? 1.2 : 1)
      const eta = r.tick + Math.max(0, Math.round((HZ * delta) / speed))
      const contact = hazardFrame(h, eta)
      if (contact.active)
        zones.push({
          x: contact.offset,
          distance: h.kind === 'traffic' ? 3.48 : 2.1,
          penalty: 25,
        })
    }
  }
  const hazard = zones.length > 0
  for (const o of r.karts) {
    if (o === k || !active(o)) continue
    const ahead = o.s - k.s
    const gaining =
      k.v * (k.gift.ticks || k.drift?.burst ? 1.2 : 1) -
      o.v * (o.gift.ticks || o.drift?.burst ? 1.2 : 1)
    if (ahead < -1.95 || ahead > 3.3 + Math.max(0, gaining) * 0.65) continue
    const attack = challenge && ahead > 0 && Math.abs(goal - o.x) > 1.6
    zones.push({
      x: o.x,
      distance: 2.08,
      penalty: attack ? 0.85 : ahead < -1 ? 1.6 : 5.8,
    })
  }
  if (!zones.length) return { goal, hazard }
  let best = goal,
    score = Infinity
  for (const candidate of [
    goal,
    clamp(prior, 3.5),
    -3.5,
    -3,
    -2.4,
    -1.8,
    -1.2,
    -0.6,
    0,
    0.6,
    1.2,
    1.8,
    2.4,
    3,
    3.5,
  ]) {
    let cost =
      Math.abs(goal - candidate) +
      0.55 * Math.abs(k.x - candidate) +
      0.26 * Math.abs(prior - candidate)
    // Avoid the outside edge without giving up an open gap.
    for (const z of zones)
      cost += Math.max(0, z.distance - Math.abs(z.x - candidate)) * z.penalty
    if (cost < score) {
      score = cost
      best = candidate
    }
  }
  return { goal: best, hazard }
}

// Rivals plan in the same Frenet (distance, lane) frame as human steering.
// All speed changes use the normal brake, line, release and gift mechanics.
export class Rival {
  private steering = 0
  private target = 0
  private brakeUntil = 0
  private nextBrake = 0
  private releaseUntil = 0
  private heldAt = -1
  private lane = 0
  private hazard = false
  private slot = 0
  constructor(private skill: Skill) {}
  input(r: Race, k: Kart): Input {
    if (!active(k) || r.done) return neutral()
    const p = profiles[this.skill]
    const d = k.drift
    // Reusing a heat seed on another circuit or skill level should not
    // reproduce an identical set of launch delays and corner decisions.
    const pattern =
      r.seed ^ Math.imul(Math.round(LENGTH), 0x2c1b3c6d) ^ p.interval
    if (!r.tick) {
      this.steering = this.target = this.nextBrake = this.releaseUntil = 0
      this.heldAt = -1
      this.lane = k.x
      this.hazard = false
      // Defend the assigned lane before the first overtake. The reaction
      // delay uses the brake, so no kart gets a faster launch than a player.
      this.slot = k.x
      this.brakeUntil =
        k.next < 0 && !k.gift.held
          ? Math.floor(rivalSample(pattern, k.seat, 43) * p.reaction)
          : 0
    }
    if (r.tick % p.interval === 0) {
      const look = Math.max(6, Math.min(28, k.v * p.lead))
      const near = pose(k.s),
        bend = pose(k.s + look * 0.7)
      const inward = near.curve ? Math.sign(near.curvature) : 0
      const phase = rivalSample(pattern, k.seat, 83) * Math.PI * 2
      // Jitter varies by sector rather than assigning a whole race of
      // consistently perfect (or awful) driving to a single seat.
      const confidence =
        0.38 * Math.cos(phase * 2 + (2 * Math.PI * k.s) / LENGTH) +
        1.24 *
          (rivalSample(pattern, k.seat, 100 + Math.floor(r.tick / 260)) - 0.5)
      const sway =
        0.68 * Math.sin(r.tick * 0.029 + phase) +
        0.32 * Math.cos(r.tick * 0.013 + phase * 3.1)
      const apex = p.apex + confidence * (this.skill === 'hard' ? 0.56 : 1.25)
      const line =
        (bend.curve ? Math.sign(bend.curvature) * apex : 0) + p.noise * sway
      const { goal, hazard } =
        k.s < 17
          ? { goal: this.slot, hazard: false }
          : racingLine(
              r,
              k,
              clamp(line, 3.35),
              look + 2,
              this.lane,
              confidence > 0.1 && bend.curve,
            )
      this.lane = goal
      this.hazard = hazard
      const assist =
        r.difficulty === 'easy' ? 0.72 : r.difficulty === 'hard' ? 0.22 : 0.48
      const track = (goal - k.x) * 0.54 + (goal * assist + inward * 1.85) / 6.6
      this.target = clamp(track)
      // A kart near the inside edge can tap a short drift and bank a
      // smaller boost rather than dragging a fully charged turn into a wall.
      if (
        p.charge &&
        inward &&
        !d?.cooldown &&
        !hazard &&
        r.tick >= this.releaseUntil &&
        inward * k.x < 3.08 &&
        inward * track > -0.09
      ) {
        this.target = inward * Math.max(0.47, inward * this.target)
      }
      const speed =
        p.curveSpeed +
        0.85 * confidence +
        (Math.abs(bend.curvature) < 0.025 ? 1.3 : 0)
      if (
        bend.curve &&
        k.v > speed + 0.5 &&
        !d?.burst &&
        !k.gift.ticks &&
        r.tick >= this.nextBrake
      ) {
        this.brakeUntil =
          r.tick +
          Math.min(
            this.skill === 'easy' ? 7 : 5,
            Math.ceil(((k.v - speed) * HZ) / 25),
          )
        this.nextBrake = r.tick + Math.round(60 + 16 * confidence)
      }
    }
    this.steering += (this.target - this.steering) * 0.35
    const brake = r.tick < this.brakeUntil
    if (
      p.charge &&
      d &&
      d.charge >= CHARGE_READY &&
      (d.charge >= p.charge ||
        this.hazard ||
        k.x * d.slide > 3.26 ||
        this.steering * d.slide < 0.36)
    )
      this.releaseUntil = r.tick + 5
    const cmd: Input = {
      steer: r.tick < this.releaseUntil ? 0 : this.steering,
      brake,
    }
    if (!k.gift.held) this.heldAt = -1
    else {
      if (this.heldAt < 0) this.heldAt = r.tick
      const elapsed = r.tick - this.heldAt
      if (!brake && elapsed >= p.delay && !k.gift.ticks) {
        const swap = k.gift.held === 'Swap'
        const canSteal =
          swap &&
          r.karts.some(
            (o) =>
              active(o) &&
              o.next >= k.next &&
              o.s > k.s &&
              o.s <= k.s + 60 &&
              o.gift.held === 'Dash' &&
              !o.gift.immunity,
          )
        const closeToLine = LENGTH - k.s < 25
        const nextGift = giftRows.some((s) => s > k.s && s - k.s < 12)
        // Dash into daylight, hold Swap to steal from a leader and spend
        // a spare item before the next row even if no target appeared.
        const clear = !d?.slow && !d?.burst && !this.hazard
        const straight = clear && !pose(k.s).curve && !pose(k.s + 11).curve
        if (
          canSteal ||
          closeToLine ||
          nextGift ||
          (straight && (!swap || elapsed > 72)) ||
          (elapsed > 180 && clear)
        )
          cmd.use = true
      }
    }
    return cmd
  }
}
