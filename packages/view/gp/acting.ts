import { driverOf } from '../../contracts/crew'
import { gravityAt } from '../../gp/rides/gravity'
import type { GpKart, GpState, GpTrack } from '../../gp/types'
import type { Race } from '../../sim'
import type { Cue, Cues } from '../cast/cues'
import { Attention } from './attention'

/**
 * Drivers act: they shake a fist at whoever hit them, wave at those they pass,
 * hide from what flies at them, hold on to their hats, and sulk or dance at
 * the end. Everyone does it in a way of their own. It is all for show: the
 * race never asks.
 */

type Self = {
  /** When somebody hits them, or drives past. */
  hit: Cue
  passed: Cue | null
  /** When they pass somebody, and when their throw hits. */
  passes: Cue | null
  wins: Cue
  /** Thrown through the air. */
  flies: Cue
  /** Nobody near and nothing to do. */
  bored: Cue
  water: Cue | null
  /** How often anything of this comes over them, 0 to 1. */
  lively: number
}

/** In the order of the drivers. */
const SELVES: readonly Self[] = [
  // Blaze: every race is about honour.
  {
    hit: 'fist',
    passed: 'fist',
    passes: 'pump',
    wins: 'pump',
    flies: 'whee',
    bored: 'pump',
    water: 'nose',
    lively: 0.9,
  },
  // Hopper: friends with everybody.
  {
    hit: 'cover',
    passed: 'wave',
    passes: 'wave',
    wins: 'whee',
    flies: 'whee',
    bored: 'wave',
    water: 'nose',
    lively: 1,
  },
  // Bruno: strong, kind, and afraid of heights.
  {
    hit: 'thump',
    passed: 'wave',
    passes: 'wave',
    wins: 'pump',
    flies: 'cover',
    bored: 'yawn',
    water: null,
    lively: 0.6,
  },
  // Moss: small dragon, big temper.
  {
    hit: 'fist',
    passed: 'thump',
    passes: 'pump',
    wins: 'whee',
    flies: 'whee',
    bored: 'awe',
    water: 'nose',
    lively: 0.8,
  },
  // Otto: head out of the window.
  {
    hit: 'awe',
    passed: 'wave',
    passes: 'lean',
    wins: 'whee',
    flies: 'whee',
    bored: 'lean',
    water: null,
    lively: 1,
  },
  // Clementine: a lady with a hat.
  {
    hit: 'fist',
    passed: 'wave',
    passes: 'wave',
    wins: 'pump',
    flies: 'hat',
    bored: 'hat',
    water: 'hat',
    lively: 0.6,
  },
  // Mochi: luck comes to those who beckon.
  {
    hit: 'thump',
    passed: 'beckon',
    passes: 'beckon',
    wins: 'beckon',
    flies: 'whee',
    bored: 'beckon',
    water: 'nose',
    lively: 0.8,
  },
  // Jojo: not impressed.
  {
    hit: 'fist',
    passed: 'yawn',
    passes: 'yawn',
    wins: 'wave',
    flies: 'yawn',
    bored: 'yawn',
    water: 'sulk',
    lively: 0.7,
  },
  // Gil: a captain greets every ship.
  {
    hit: 'fist',
    passed: 'salute',
    passes: 'salute',
    wins: 'salute',
    flies: 'hat',
    bored: 'salute',
    water: null,
    lively: 0.8,
  },
  // Sage: gone before you see her.
  {
    hit: 'thump',
    passed: 'awe',
    passes: 'wave',
    wins: 'whee',
    flies: 'whee',
    bored: 'wave',
    water: 'nose',
    lively: 0.8,
  },
]

type Act = { cue: Cue; until: number; at: number }
type Mind = {
  act: Act | null
  /** No new act of its own accord before this tick. */
  rest: number
  /** When it was last hurt, and by whom. */
  hurt: number
  by: number
  /** When it went under water, or into the air. */
  under: number
  up: number
  place: number
}

/** What a driver shows in one frame. */
export type Part = {
  cue: Partial<Cues>
  /** The hand that is nearest to whoever it is about. */
  hand: 1 | -1
  /** An angle to look at, right is more. */
  look: number
  joy: number
  /** Hurt or cross, for longer than the race says. */
  woe: number
}
const NOBODY: Part = { cue: {}, hand: 1, look: 0, joy: 0, woe: 0 }

/** The same for everyone who watches: chance by tick and seat. */
const dice = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453
  return x - Math.floor(x)
}
const SECOND = 60

export class Acting {
  private attention = new Attention()
  private minds = new Map<number, Mind>()
  private parts = new Map<number, Part>()
  private tick = -1

  of(seat: number) {
    return this.parts.get(seat) ?? NOBODY
  }

  update(race: Race, gp: GpState, track?: GpTrack) {
    const { tick } = race
    if (tick === this.tick) return
    if (tick < this.tick || tick > this.tick + SECOND) {
      this.minds.clear()
      this.tick = tick - 1
    }
    this.attention.update(gp.karts, tick)
    this.hear(race, gp)
    for (const k of gp.karts)
      this.parts.set(k.seat, this.play(race, gp, k, track))
    this.tick = tick
  }

  private mind(seat: number) {
    let m = this.minds.get(seat)
    if (!m)
      this.minds.set(
        seat,
        (m = {
          act: null,
          rest: 0,
          hurt: -999,
          by: -1,
          under: -1,
          up: -1,
          place: 0,
        }),
      )
    return m
  }

  private self(race: Race, seat: number) {
    return SELVES[driverOf(race.looks?.[seat] ?? seat * 10)] ?? SELVES[0]
  }

  private begin(
    seat: number,
    cue: Cue,
    at: number,
    long: number,
    tick: number,
  ) {
    const m = this.mind(seat)
    m.act = { cue, at, until: tick + long }
    m.rest = m.act.until + SECOND * 2
  }

  /** What has happened since the last frame. */
  private hear(race: Race, gp: GpState) {
    const { tick } = race
    const events = (gp.recent ?? gp.events).filter((e) => e.tick > this.tick)
    for (const e of events) {
      const self = this.self(race, e.seat)
      const mind = this.mind(e.seat)
      if (e.kind === 'spin' || e.kind === 'squash') {
        mind.hurt = e.tick
        const shot = events.find(
          (o) => o.kind === 'explode' && o.seat !== e.seat,
        )
        mind.by = shot ? shot.seat : nearest(gp, e.seat, 14)
        if (shot) {
          const cue = this.self(race, shot.seat).wins
          this.begin(shot.seat, cue, e.seat, 84, tick)
        }
      } else if (e.kind === 'bump' && e.b >= 0 && e.a !== e.b) {
        // Only the one who was bumped from behind minds.
        for (const [a, b] of [
          [e.a, e.b],
          [e.b, e.a],
        ]) {
          const [k, o] = [a, b].map((s) => gp.karts.find((q) => q.seat === s))
          if (!k || !o || ahead(k, o) > 0 || dice(e.tick, a) > 0.7) continue
          const cue = this.self(race, a).hit
          if (this.mind(a).rest < tick) this.begin(a, cue, b, 65, tick)
        }
      } else if (e.kind === 'goal' || e.kind === 'steal')
        this.begin(e.seat, self.wins, -1, 80, tick)
      else if (e.kind === 'balloon' && e.a >= 0)
        this.begin(e.a, this.self(race, e.a).wins, e.seat, 60, tick)
      else if (e.kind === 'rouletteStop' && dice(e.tick, e.seat) < 0.35)
        this.begin(e.seat, 'pump', -1, 40, tick)
      else if (e.kind === 'finalLap' && mind.place === 0)
        this.begin(e.seat, self.wins, -1, 70, tick)
    }
  }

  private play(race: Race, gp: GpState, k: GpKart, track?: GpTrack): Part {
    const { tick } = race
    const self = this.self(race, k.seat)
    const m = this.mind(k.seat)
    const part: Part = { cue: {}, hand: 1, look: 0, joy: 0, woe: 0 }
    const show = (cue: Cue, much = 1) => {
      part.cue[cue] = Math.max(part.cue[cue] ?? 0, much)
    }
    part.look = this.attention.of(k.seat)

    const own = race.karts.find((o) => o.seat === k.seat)
    const place = race.karts.filter(
      (o) => (o.finish ?? Infinity) < (own?.finish ?? Infinity),
    ).length
    if (own && own.finish !== null) return this.end(self, k, tick, place, part)
    if (gp.flow === 'countdown') return this.wait(self, gp, k, tick, part)

    // Who drives past whom.
    const order = gp.karts.filter(
      (o) => o.lap * gp.lapLength + o.wrapS > k.lap * gp.lapLength + k.wrapS,
    ).length
    const quiet = k.mode === 'ground' && k.shockTicks === 0
    if (
      order !== m.place &&
      quiet &&
      tick > m.rest &&
      dice(tick, k.seat) < self.lively
    ) {
      const o = nearest(gp, k.seat, 7)
      const cue = order < m.place ? self.passes : self.passed
      if (o >= 0 && cue) this.begin(k.seat, cue, o, 62, tick)
    }
    m.place = order

    // Once it stands again, it knows whom to blame.
    if (m.hurt > 0 && k.mode === 'ground') {
      if (m.by >= 0) this.begin(k.seat, self.hit, m.by, 85, tick)
      m.hurt = -999
    }

    // Something comes flying.
    const danger = (gp.projectiles ?? []).some((p) => {
      if (!p.live || p.owner === k.seat || p.kind === 'peel') return false
      const d = Math.hypot(p.x - k.x, p.z - k.z)
      if (p.target === k.seat) return d < 17
      return d < 5
    })
    if (danger && k.starTicks === 0 && !k.bubbleTicks) {
      show('cover')
      return part
    }

    const wet = k.mode === 'swim' || (k.inWater && k.mode !== 'ground')
    m.under = wet ? (m.under < 0 ? tick : m.under) : -1
    if (wet && self.water) {
      const since = tick - m.under
      if (self.water === 'sulk') part.woe = 0.45
      else if (since < SECOND * 2.5) show(self.water)
    }
    const high = k.mode === 'air' || k.mode === 'bullet' || k.mode === 'leap'
    m.up = high ? (m.up < 0 ? tick : m.up) : -1
    const light = track ? gravityAt(track, k.wrapS) : 1
    const flung =
      k.ride !== undefined && track?.rides?.[k.ride]?.kind === 'cannon'
    if (light < 0.5) show('float', k.mode === 'ground' ? 0.35 : 0.9)
    else if (high && (flung || tick - m.up > 34) && !k.trickPending)
      show(self.flies)
    if (
      k.small !== undefined &&
      k.small >= 0 &&
      (tick + k.seat * 71) % 420 < 90
    )
      show('awe')

    // An act that began some time ago goes on.
    if (m.act && tick >= m.act.until) m.act = null
    if (!m.act && quiet && tick > m.rest) {
      const alone = nearest(gp, k.seat, 9) < 0
      // Now and then, on a road that asks for little.
      if (Math.abs(k.yawRate) < 0.25 && k.boostTicks === 0)
        if (tick % 60 === k.seat * 7 && dice(tick, k.seat) < 0.13 * self.lively)
          this.begin(k.seat, alone ? self.bored : 'awe', -1, 95, tick)
    }
    if (m.act && k.mode !== 'spin' && k.mode !== 'squash') {
      show(m.act.cue)
      const o = gp.karts.find((q) => q.seat === m.act!.at)
      if (o) {
        const a = angle(k, o)
        part.hand = a < 0 ? -1 : 1
        if (Math.hypot(o.x - k.x, o.z - k.z) < 30)
          part.look = Math.max(-2, Math.min(2, a))
      } else part.hand = k.seat % 2 ? -1 : 1
      if (m.act.cue === 'pump' || m.act.cue === 'whee') part.joy = 0.35
    }
    return part
  }

  /** On the grid: they eye each other, then nobody looks aside any more. */
  private wait(self: Self, gp: GpState, k: GpKart, tick: number, part: Part) {
    const slot = Math.floor(tick / 50)
    const roll = dice(slot, k.seat)
    if (gp.countdownTick > 50 || gp.countdownTick === 0) {
      if (roll < 0.45) {
        const o = gp.karts[Math.floor(dice(slot, k.seat + 9) * gp.karts.length)]
        if (o && o !== k) {
          part.look = Math.max(-1.6, Math.min(1.6, angle(k, o)))
          part.hand = part.look < 0 ? -1 : 1
          if (roll < 0.2 * self.lively) part.cue[self.passes ?? self.bored] = 1
        }
      } else if (roll > 1 - 0.18 * self.lively) part.cue[self.bored] = 1
    }
    return part
  }

  /** Over the line: a dance, a wave, or a long face. */
  private end(self: Self, k: GpKart, tick: number, place: number, part: Part) {
    const beat = Math.floor((tick + k.seat * 37) / 100)
    const roll = dice(beat, k.seat)
    if (place === 0) {
      part.joy = roll < 0.45 ? 1 : 0.5
      if (roll >= 0.45) part.cue[roll < 0.75 ? self.wins : 'pump'] = 1
    } else if (place < 3) {
      part.joy = 0.45
      if (roll < 0.6) part.cue[roll < 0.3 ? 'wave' : self.wins] = 1
    } else {
      const bored = self.bored === 'yawn'
      if (roll < 0.35) part.cue.thump = 1
      else if (roll < 0.8) part.cue[bored ? 'yawn' : 'sulk'] = 1
      if (!bored) part.woe = 0.3
    }
    return part
  }
}

/** How far `o` is in front of `k`. */
const ahead = (k: GpKart, o: GpKart) =>
  (o.x - k.x) * Math.sin(k.yaw) - (o.z - k.z) * Math.cos(k.yaw)
/** Where `o` is, seen from `k`: 0 is ahead, right is more. */
function angle(k: GpKart, o: GpKart) {
  const [dx, dz] = [o.x - k.x, o.z - k.z]
  const [fx, fz] = [Math.sin(k.yaw), -Math.cos(k.yaw)]
  return Math.atan2(dz * fx - dx * fz, dx * fx + dz * fz)
}
function nearest(gp: GpState, seat: number, within: number) {
  const k = gp.karts.find((o) => o.seat === seat)
  let [best, who] = [within, -1]
  for (const o of gp.karts) {
    if (!k || o === k) continue
    const d = Math.hypot(o.x - k.x, o.z - k.z)
    if (d < best) [best, who] = [d, o.seat]
  }
  return who
}
