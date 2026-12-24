import { afterEach, describe, expect, it } from 'vitest'
import { neutral, type Input } from '../packages/contracts'
import {
  compileProject,
  sampleProject,
  type RaceRoute,
} from '../packages/routes'
import { rosemary } from '../packages/routes/rosemary'
import {
  active,
  createRace,
  ordered,
  pose,
  setRoute,
  step,
  type Race,
} from '../packages/sim'
import { Rival } from '../packages/sim/rivals'
import {
  hazardFrame,
  indexHazards,
  resolveHazards,
  setupDrift,
  type Skill,
} from '../packages/sim/skill'

const skills = ['easy', 'normal', 'hard'] as const
const seats = [0, 1, 2, 3]
const idle = new Map<number, Input>()
const wait = { steer: 0, brake: true }
const courses = [null, rosemary(), compileProject(sampleProject())]
afterEach(() => setRoute(null))
function race(difficulty: Skill, roster = [0], seed = 1): Race {
  const r = createRace(roster, seed)
  r.difficulty = difficulty
  r.hazards = true
  return r
}
function drive(r: Race, ticks: number, cmd: Input = neutral()) {
  const inputs = new Map(r.karts.map((k) => [k.seat, cmd]))
  for (let i = 0; i < ticks; i++) step(r, inputs)
}
function press(ticks: number, steer = 0.6) {
  const r = race('normal')
  Object.assign(r.karts[0], { s: 52, next: 0, v: 14 })
  drive(r, ticks, { steer, brake: false })
  return r
}
describe('Corner charge and release', () => {
  it('requires sustained inward steering, accepts analog release and rewards full charge longer', () => {
    for (const [ticks, duration] of [
      [17, 0],
      [18, 42],
      [27, 42],
      [28, 60],
      [48, 60],
    ]) {
      const r = press(ticks)
      const d = r.karts[0].drift!
      expect(d.charge).toBe(Math.min(ticks, 30))
      drive(r, 1, { steer: 0.05, brake: false })
      expect(d.burst).toBe(duration)
      expect(d.chains).toBe(duration ? 1 : 0)
    }
    const wrong = press(28, -0.75)
    drive(wrong, 1)
    expect(wrong.karts[0].drift?.burst).toBe(0)
  })
  it('awards real progress on release, caps stacked boosts and cancels on braking or scraping', () => {
    const r = press(30)
    const normal = structuredClone(r),
      stacked = structuredClone(r)
    normal.karts[0].drift = setupDrift()
    stacked.karts[0].gift.ticks = 90
    for (const copy of [r, normal, stacked]) drive(copy, 50)
    expect(r.karts[0].s - normal.karts[0].s).toBeGreaterThan(2)
    expect(stacked.karts[0].s).toBe(r.karts[0].s)
    drive(r, 1, wait)
    expect(r.karts[0].drift?.burst).toBe(0)
    drive(r, 32, { steer: 0.6, brake: false })
    expect(r.karts[0].drift?.charge).toBe(0)
    const edge = press(28)
    edge.karts[0].x = 4.5
    drive(edge, 1)
    expect(edge.karts[0].drift).toMatchObject({ charge: 0, burst: 0 })
  })
  it('prevents resets from neutral drift at every assistance level, while timed steering beats hands-off', () => {
    for (const route of courses)
      for (const difficulty of skills) {
        setRoute(route, !!route)
        const r = race(difficulty, seats),
          taps = race(difficulty, seats)
        while (!r.done) step(r, idle)
        while (!taps.done) {
          const inputs = new Map<number, Input>()
          for (const k of taps.karts) {
            const frame = pose(k.s)
            inputs.set(k.seat, {
              steer:
                frame.curve && taps.tick % 80 < 26
                  ? Math.sign(frame.curvature)
                  : 0,
              brake: false,
            })
          }
          step(taps, inputs)
        }
        const times = r.karts.map((k) => k.finish!)
        expect(Math.max(...times) - Math.min(...times)).toBeLessThan(350)
        for (const k of r.karts) {
          expect(k.finish).not.toBeNull()
          expect(k.resets).toBe(0)
          expect(taps.karts[k.seat].finish).toBeLessThan(k.finish! - 500)
          expect(taps.karts[k.seat].drift?.chains).toBeGreaterThan(0)
        }
      }
  })
})
type Hazard = RaceRoute['hazards'][number]
function hazard(kind: Hazard['kind']): Hazard {
  return { kind, s: 30, name: kind, offset: 0 }
}
function approach(...hazards: Hazard[]) {
  setRoute({ ...courses[1]!, hazards })
  const r = race('normal', [0, 1])
  for (const [i, k] of r.karts.entries())
    Object.assign(k, { s: 29.9, next: 0, v: 14, x: i ? 3 : 0 })
  return r
}
describe('Visible hazards and lane safety', () => {
  it('changes grip for 45 ticks on entry, without repeated refresh when stopped', () => {
    const r = approach(hazard('puddle'))
    for (const k of r.karts) k.v = 0
    drive(r, 1, wait)
    expect(r.karts[0].drift?.grip).toBe(45)
    expect(r.karts[1].drift?.grip).toBe(0)
    drive(r, 1, { steer: 1, brake: true })
    expect(r.karts[0].turn / r.karts[1].turn).toBeCloseTo(0.75)
    drive(r, 44, wait)
    expect(r.karts[0].drift?.grip).toBe(0)
    drive(r, 50, wait)
    expect(r.karts[0].drift?.grip).toBe(0)
  })
  it('caps speed over sand, fades after exit and leaves an open lane', () => {
    const r = approach(hazard('sand'))
    drive(r, 2)
    expect(r.karts[0].drift?.slow).toBe(30)
    expect(r.karts[0].v).toBeLessThanOrEqual(17 * 0.75)
    expect(r.karts[1].v).toBeGreaterThan(17 * 0.75)
    drive(r, 60)
    expect(r.karts[0].drift?.slow).toBe(0)
  })
  it('signals before crossing, applies only the strongest impact and honors the shared cooldown', () => {
    const jet = hazard('sprinkler'),
      ball = hazard('ball')
    expect(hazardFrame(jet, 329)).toMatchObject({
      active: false,
      cue: true,
      phase: 89,
    })
    expect(hazardFrame(jet, 0)).toMatchObject({
      active: true,
      cue: false,
      phase: 90,
    })
    expect(hazardFrame(jet, 60).active).toBe(false)
    expect(hazardFrame(ball, 29)).toMatchObject({
      active: false,
      cue: true,
      phase: 119,
    })
    expect(hazardFrame(ball, 30).active).toBe(true)
    expect(hazardFrame(ball, 138).active).toBe(false)
    const combined = approach(jet, hazard('barrier'))
    const reference = structuredClone(combined)
    reference.hazards = false
    drive(combined, 1)
    drive(reference, 1)
    const a = combined.karts[0],
      b = reference.karts[0]
    expect(a.v / b.v).toBeCloseTo(0.73)
    expect(a.drift?.shield).toBe(90)
    expect(combined.karts[1].v).toBe(reference.karts[1].v)
    const after = a.v
    drive(combined, 1)
    expect(a.v).toBeGreaterThan(after)
    expect(a.drift?.shield).toBe(89)
    drive(combined, 89)
    expect(a.drift?.shield).toBe(0)
  })
  it('resolves a rolling ball by swept entry time, then seat, and consumes one per cycle', () => {
    for (const roster of [
      [0, 1],
      [1, 0],
    ])
      for (const tied of [false, true]) {
        const h = hazard('ball'),
          r = race('normal', roster),
          index = indexHazards([h])
        r.tick = 105
        const moves = r.karts.map((k) => {
          Object.assign(k, {
            drift: setupDrift(),
            s: 28.59,
            x: 0,
            next: 0,
            v: 14,
          })
          return { k, s: k.seat === 1 && !tied ? 28.42 : 28.39, x: 0 }
        })
        resolveHazards(r, moves, index)
        expect(r.spent).toEqual({ 0: 0 })
        expect(r.karts.find((k) => k.drift!.shield)!.seat).toBe(tied ? 0 : 1)
        resolveHazards(r, moves, index)
        expect(r.karts.filter((k) => k.drift!.shield)).toHaveLength(1)
      }
  })
})
describe('Seeded racing rivals', () => {
  it('uses the same gift edges as a driver and respects theft immunity', () => {
    const r = race('hard', [0, 1]),
      driver = new Rival('hard'),
      [k, o] = r.karts
    Object.assign(o, { s: 25, next: 0 })
    k.gift.held = 'Swap'
    o.gift.held = 'Dash'
    o.gift.immunity = 30
    for (; r.tick < 12; r.tick++) expect(driver.input(r, k).use).toBeFalsy()
    o.gift.immunity = 0
    expect(driver.input(r, k).use).toBe(true)
    o.retired = true
    expect(driver.input(r, o)).toEqual(neutral())
  })
  it('finishes 100 four-driver heats with valid controls, neutral seat ordering and measurable difficulty', () => {
    const pace = [0, 0, 0],
      wins = [0, 0, 0, 0],
      n = 100
    for (let seed = 1; seed <= n; seed++) {
      const skill = skills[seed % 3]
      const route = courses[Math.floor(seed / 3) % 3]
      setRoute(route, !!route)
      const r = race(skill, seats, seed)
      const rivals = seats.map(() => new Rival(skill)),
        inputs = new Map<number, Input>()
      const gates = seats.map(() => -1)
      while (!r.done && r.tick < 14401) {
        for (const k of r.karts) {
          const cmd = rivals[k.seat].input(r, k)
          if (
            !(Math.abs(cmd.steer) <= 1) ||
            typeof cmd.brake !== 'boolean' ||
            (cmd.brake && cmd.use)
          )
            throw Error('Bad command on seed ' + seed)
          inputs.set(k.seat, cmd)
        }
        step(r, inputs)
        for (const k of r.karts) {
          const last = gates[k.seat]
          if (
            k.next < last ||
            k.next > last + 1 ||
            Math.abs(k.x) > 5 ||
            k.resets
          )
            throw Error('Bad progress on seed ' + seed)
          gates[k.seat] = k.next
        }
      }
      expect(
        r.karts.every((k) => !active(k) && k.finish !== null && k.next === 4),
      ).toBe(true)
      wins[ordered(r)[0].seat]++
      if (!route && seed < n)
        pace[seed % 3] += r.karts.reduce((sum, k) => sum + k.finish!, 0) / 4
    }
    expect(Math.min(...wins)).toBeGreaterThan(8)
    expect(Math.max(...wins)).toBeLessThan(45)
    expect(pace[0]).toBeGreaterThan(pace[1] + 5000)
    expect(pace[1]).toBeGreaterThan(pace[2] + 3000)
  }, 180_000)
})
