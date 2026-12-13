import { afterEach, describe, expect, it } from 'vitest'
import { compileProject } from '../packages/routes'
import { rosemary } from '../packages/routes/rosemary'
import { snoqualmie } from '../packages/routes/snoqualmie'
import { segundo } from '../packages/routes/segundo'
import { longbeach } from '../packages/routes/longbeach'
import { createRace, setRoute, step, type Race } from '../packages/sim'
import { arenaBot, initArena, type ArenaItem } from '../packages/sim/arena'
import { Rival } from '../packages/sim/rivals'
import { hazardFrame, isRally, setupDrift } from '../packages/sim/skill'
import type { Input } from '../packages/contracts'

const all = [0, 1, 2, 3]
const neutral = { steer: 0, brake: false }
const sprint = (seed = 1, seats = all) => {
  const r = createRace(seats, seed)
  r.hazards = true
  r.difficulty = 'hard'
  return r
}
function driverTick(r: Race, bots: Rival[], inputs: Map<number, Input>) {
  for (const k of r.karts) inputs.set(k.seat, bots[k.seat].input(r, k))
  step(r, inputs)
}
afterEach(() => setRoute(null))

describe('A fair grid and a pack of rivals', () => {
  it('draws each lane assignment exactly once per full cycle without reassigning a seat', () => {
    for (const [seats, permutations] of [
      [[2], 1],
      [[2, 0], 2],
      [[3, 2, 1], 6],
      [[2, 3, 0, 1], 24],
    ] as const) {
      const positions = new Set<string>()
      const base = createRace([...seats]).karts.map((k) => k.x)
      for (let seed = 1; seed <= permutations; seed++) {
        const r = createRace([...seats], seed)
        expect(r.karts.map((k) => k.seat)).toEqual(seats)
        expect(r).toEqual(createRace([...seats], seed))
        const lanes = r.karts.map((k) => k.x)
        positions.add(lanes.join('/'))
        expect(lanes.sort((a, b) => a - b)).toEqual(base)
      }
      expect(positions.size).toBe(permutations)
    }
  })
  it('keeps four experts visibly separated on the short clockwise course', () => {
    let overlaps = 0,
      samples = 0
    const wins = [0, 0, 0, 0]
    for (let seed = 1; seed <= 48; seed++) {
      const r = sprint(seed),
        bots = all.map(() => new Rival('hard')),
        inputs = new Map<number, Input>()
      while (!r.done) {
        driverTick(r, bots, inputs)
        if (r.tick % 20 !== 0 || r.karts.some((k) => k.finish !== null))
          continue
        for (const k of r.karts) {
          samples++
          if (
            r.karts.some(
              (o) =>
                o !== k &&
                Math.abs(k.x - o.x) < 1.5 &&
                Math.abs(k.s - o.s) < 2.2,
            )
          )
            overlaps++
        }
      }
      const best = Math.min(...r.karts.map((k) => k.finish ?? Infinity))
      for (const k of r.karts) if (k.finish === best) wins[k.seat]++
    }
    expect(overlaps / samples).toBeLessThan(0.18)
    expect(Math.min(...wins)).toBeGreaterThan(3)
    expect(Math.max(...wins)).toBeLessThan(23)
  })
  it('takes the inside when alone and a passing lane when occupied', () => {
    const karts = (lateral: number) => {
      const r = sprint(5, [0, 1]),
        [k, o] = r.karts
      Object.assign(k, {
        s: 54,
        v: 14,
        x: 1,
        next: 0,
        drift: { ...setupDrift(), cooldown: 100 },
      })
      Object.assign(o, { s: 55, v: 14, x: lateral, next: 0 })
      return new Rival('hard').input(r, k).steer
    }
    expect(karts(-3)).toBeGreaterThan(karts(2.5))
  })
  it('saves a Dash through a charged drift then uses the clear straight', () => {
    const r = sprint(77, [0]),
      k = r.karts[0],
      bot = new Rival('hard')
    Object.assign(k, {
      s: 140,
      v: 16,
      next: 1,
      drift: { ...setupDrift(), burst: 8 },
    })
    k.gift.held = 'Dash'
    for (; r.tick < 18; r.tick++) expect(bot.input(r, k).use).toBeFalsy()
    k.drift!.burst = 0
    expect(bot.input(r, k).use).toBe(true)
  })
})

const shuttle = { name: 'Shuttle', kind: 'traffic' as const, s: 700, offset: 2 }
describe('Airport shuttle crossings', () => {
  it('warns for two seconds, crosses in the indicated direction and clears both lanes', () => {
    for (const sign of [1, -1]) {
      const f = (t: number) => hazardFrame({ ...shuttle, offset: sign }, t)
      expect(f(0)).toMatchObject({ cue: true, active: false })
      expect(f(119)).toMatchObject({ cue: true, active: false })
      expect(f(120)).toMatchObject({
        cue: false,
        active: true,
        offset: sign * 8.4,
      })
      expect(f(189).offset).toBeCloseTo(0)
      expect(f(257).offset * sign).toBeLessThan(-8)
      expect(f(258).active).toBe(false)
      expect(f(420)).toMatchObject({ cycle: 6, cue: true, active: false })
    }
  })
  it('lets a kart dodge laterally, slows both center karts, and applies one penalty even with two hazards', () => {
    setRoute({
      ...rosemary(),
      hazards: [shuttle, { ...shuttle, kind: 'barrier' }],
    })
    const r = sprint()
    r.tick = 189
    for (const [i, k] of r.karts.entries())
      Object.assign(k, {
        s: shuttle.s - 0.1,
        next: 2,
        v: 14,
        x: [-4, -1, 1, 4][i],
      })
    const noHazards = structuredClone(r)
    noHazards.hazards = false
    step(r, new Map())
    step(noHazards, new Map())
    for (const [i, k] of r.karts.entries()) {
      const hit = i === 1 || i === 2
      expect(k.v / noHazards.karts[i].v).toBeCloseTo(hit ? 0.62 : 1)
      expect(k.drift!.shield).toBe(hit ? 90 : 0)
    }
    const before = r.karts[1].v
    step(r, new Map())
    expect(r.karts[1].v).toBeGreaterThan(before)
  })
  it('replans a visible crossing but ignores a dormant crossing', () => {
    const approach = (tick: number, enabled = true) => {
      setRoute({ ...rosemary(), hazards: [shuttle] })
      const r = sprint(1, [0]),
        k = r.karts[0]
      r.tick = tick
      r.hazards = enabled
      Object.assign(k, { s: shuttle.s - 17, v: 17, next: 2, x: 0 })
      const bot = new Rival('hard')
      for (let n = 0; n < 60; n++) {
        step(r, new Map([[0, bot.input(r, k)]]))
      }
      return Math.abs(k.x)
    }
    expect(approach(126)).toBeGreaterThan(2.4)
    expect(approach(300)).toBe(approach(300, false))
    expect(approach(126, false)).toBeLessThan(1.9)
  })
})

describe('Evergreen Rally handling and family courses', () => {
  it('slides longer on release while braking and countersteering restore control', () => {
    const template = rosemary()
    const turn = (gravel: boolean, steer: number, brake: boolean, v = 16) => {
      setRoute(gravel ? { ...template, name: 'Evergreen Rally' } : template)
      const r = sprint(1, [0]),
        k = r.karts[0]
      Object.assign(k, { s: 111, v, next: 0, turn: 0.9 })
      step(r, new Map([[0, { steer, brake }]]))
      return k.turn
    }
    expect(isRally(compileProject(snoqualmie))).toBe(true)
    expect(
      isRally({ ...compileProject(snoqualmie), name: 'Renamed trail' }),
    ).toBe(true)
    expect(turn(true, 0, false)).toBeGreaterThan(turn(false, 0, false))
    expect(turn(true, 0, true)).toBe(turn(false, 0, true))
    expect(turn(true, -1, false)).toBe(turn(false, -1, false))
    expect(turn(true, 0, false, 4)).toBe(turn(false, 0, false, 4))
  })
  it('lets a neutral driver and three opponents finish every new course at every level', () => {
    for (const route of [segundo, longbeach, snoqualmie]) {
      setRoute(compileProject(route), true)
      for (const level of ['easy', 'normal', 'hard'] as const) {
        const r = sprint(29),
          bots = all.map(() => new Rival(level))
        r.difficulty = level
        const inputs = new Map<number, Input>([[0, neutral]])
        while (!r.done && r.tick < 15000) {
          for (const k of r.karts)
            if (k.seat) inputs.set(k.seat, bots[k.seat].input(r, k))
          step(r, inputs)
        }
        for (const k of r.karts) {
          expect(k.finish).not.toBeNull()
          expect(k.resets).toBe(0)
          expect(k.next).toBe(4)
        }
      }
    }
  }, 15000)
})

describe('Tactical balloon opponents', () => {
  function encounter(item: ArenaItem) {
    const r = initArena(createRace([0, 1])),
      [k, o] = r.karts
    const { drivers: d } = r.arena
    Object.assign(d[0], { x: 0, z: 0, yaw: 0, held: item })
    Object.assign(d[1], { x: 0, z: 8, yaw: 0 })
    const choose = () => arenaBot(r, k, 'hard')
    expect(choose().use).toBe(false)
    r.tick = 12
    return { r, d, k, o, choose }
  }
  it('reserves protection until a visible incoming bubble threatens the kart', () => {
    const { r, choose } = encounter('Shield')
    const bubble = {
      id: 1,
      owner: 1,
      kind: 'Bubble' as const,
      x: 0,
      z: -6,
      yaw: 0,
      age: 9,
    }
    r.arena.effects.push(bubble)
    expect(choose().use).toBe(false)
    bubble.yaw = Math.PI
    expect(choose()).toMatchObject({ use: true, brake: false })
  })
  it('lays a ribbon behind the kart when a pursuer approaches, avoiding a departing rival', () => {
    const { d, o, choose } = encounter('Ribbon')
    o.v = 10
    d[1].yaw = Math.PI
    expect(choose().use).toBe(false)
    d[1].yaw = 0
    expect(choose().use).toBe(true)
  })
  it('waits for a crossing rival to turn into the line of the bubble', () => {
    const { d, o, choose } = encounter('Bubble')
    d[0].aim = 1
    Object.assign(d[1], { z: -8, yaw: Math.PI / 2 })
    o.v = 10
    expect(choose().use).toBe(false)
    d[1].yaw = Math.PI
    expect(choose().use).toBe(true)
    d[1].protection = 120
    expect(choose().use).toBe(false)
  })
})
