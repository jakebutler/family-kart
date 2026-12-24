// Grown-ups and children in one race: a wind that keeps them together, a salmon
// that carries whoever has lost the others, a hand that turns back whoever faces
// a wall, and a computer driver who waits to be overtaken.
import { afterEach, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import * as gp from '../packages/gp'
import { tailOf } from '../packages/gp/physics'
import { blowTailwind } from '../packages/gp/together'
import { createRace } from '../packages/sim'
import { drive, put, startAt } from './gp-drive'

afterEach(() => gp.setGpTrack(null))

const track = gp.compileTrack(gp.COURSES.lindsay)

function start(klass: gp.GpClass, cpu: number[], seed = 5) {
  const race = createRace([0, 1, 2, 3], seed)
  race.cpu = cpu
  gp.initGp(race, track, {
    klass,
    laps: 3,
    hazards: true,
    tune: gp.defaultTune(),
    liveTune: false,
    assists: [true, true, true, true],
    autoGas: [true, false, false, false],
    cornering: 0,
  })
  return race
}

/** What the wind gives four karts at these distances along the race. */
function wind(klass: gp.GpClass, cpu: number[], far: number[]) {
  const race = start(klass, cpu)
  race.karts.forEach((k) => (k.s = far[k.seat]))
  blowTailwind(race, race.gp!)
  return race.gp!.karts.map((k) => Number((tailOf(k) - 1).toFixed(3)))
}

describe('a wind that keeps everybody together', () => {
  it('blows harder the further apart they are, and hardest for Family', () => {
    const far = [100, 500, 520, 540]
    expect(wind('picnic', [], far)).toEqual([0.18, 0.028, -0.017, -0.034])
    expect(wind('rally', [], far)).toEqual([0.12, 0.019, -0.011, -0.022])
    expect(wind('gp', [], far)).toEqual([0, 0, 0, 0])
    // Close together there is none.
    expect(wind('picnic', [], [526, 530, 535, 540])).toEqual([0, 0, 0, 0])
  })

  it('helps a computer driver only to chase the leading player', () => {
    expect(wind('picnic', [2, 3], [600, 590, 400, 200])).toEqual([0, 0, 0, 0])
    expect(wind('picnic', [2, 3], [600, 100, 400, 90])).toEqual([
      -0.06, 0.18, 0.14, 0,
    ])
  })

  it('never blows into the face of somebody who plays alone', () => {
    expect(wind('picnic', [1, 2, 3], [900, 580, 400, 200])[0]).toBe(0)
    expect(wind('rally', [1, 2, 3], [900, 580, 400, 200])[0]).toBe(0)
  })
})

describe('the salmon', () => {
  /** Seat 0 stands still until the others are gone, then uses a salmon. */
  function left(klass: gp.GpClass, wait: number) {
    const race = start(klass, [])
    const state = race.gp!
    const drive = (hands: Partial<Input>) => {
      const inputs = new Map<number, Input>()
      for (let s = 1; s < 4; s++) inputs.set(s, gp.gpBot(race, s, 'normal'))
      inputs.set(0, { steer: 0, brake: false, ...hands })
      gp.stepGp(race, inputs)
    }
    while (state.flow !== 'race') drive({})
    for (let i = 0; i < 4 * 60; i++) drive({})
    for (let i = 0; i < wait; i++) drive({ brake: true })
    const me = state.karts[0]
    me.item = 'salmon'
    me.rouletteTicks = 0
    drive({ use: true })
    const gap = () => {
      const s = (seat: number) => race.karts.find((k) => k.seat === seat)!.s
      return Math.min(s(1), s(2), s(3)) - s(0)
    }
    return { me, drive, gap }
  }

  it('carries whoever is far behind up to the others, by itself', () => {
    const { me, drive, gap } = left('picnic', 300)
    expect(me.carry).toBeGreaterThan(0)
    const before = gap()
    expect(before).toBeGreaterThan(60)
    // The stick hard over the whole time: it does not listen.
    let ticks = 0
    while (me.carry && ticks++ < 700) {
      drive({ steer: 1 })
      expect(me.mode).not.toBe('rescue')
      expect(me.mode).not.toBe('spin')
    }
    expect(ticks).toBeLessThan(600)
    expect(gap()).toBeLessThan(before - 40)
  })

  it('only leaps for somebody close behind, and on the Expert level', () => {
    expect(left('picnic', 0).me.carry).toBeUndefined()
    expect(left('gp', 300).me.carry).toBeUndefined()
  })
})

describe('steering help', () => {
  /**
   * Turned right round on an ordinary road, or with the nose against the wall
   * and rolling back: how far off is it a little later?
   */
  function turned(help: boolean, wall = false) {
    const race = start('rally', [])
    race.gp!.assists![0] = help
    const drive = (steer: number) => {
      const inputs = new Map<number, Input>()
      for (let s = 0; s < 4; s++) inputs.set(s, gp.gpBot(race, s, 'normal'))
      if (race.tick > 400) inputs.set(0, { steer, brake: false, gas: true })
      gp.stepGp(race, inputs)
    }
    while (race.tick < 402) drive(0)
    const me = race.gp!.karts[0]
    const road = () => track.samples[Math.round(me.wrapS / 2)]
    const at = road()
    me.yaw = at.yaw + (wall ? -1.6 : 2.6)
    me.vx = wall ? -3 * at.tx : 0
    me.vz = wall ? -3 * at.tz : 0
    if (wall) {
      me.x = at.x + (at.leftW - 1) * at.nx
      me.z = at.z + (at.leftW - 1) * at.nz
    }
    for (let i = 0; i < 75; i++) drive(wall ? -1 : 1)
    const off = me.yaw - road().yaw
    return Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))
  }

  it('turns back whoever faces the wrong way, and nobody without it', () => {
    expect(turned(true)).toBeLessThan(0.9)
    expect(turned(false)).toBeGreaterThan(0.9)
  })

  it('gets whoever rolls back along a wall away from it', () => {
    expect(turned(true, true)).toBeLessThan(0.9)
    expect(turned(false, true)).toBeGreaterThan(0.9)
  })

  it('stops in front of a train, never on the rails, and then drives on', () => {
    const falls = gp.compileTrack(gp.COURSES.falls)
    const rails = falls.hazards.find((h) => h.kind === 'train')!
    // The train comes at the end of its period, 210 ticks long.
    const comes = rails.periodTicks * 2 - 210
    for (const early of [30, 60, 90, 120, 240])
      for (const v of [18, 24, 30]) {
        const race = startAt(falls, comes - early, {
          klass: 'picnic',
          assists: [true, true, true, true],
        })
        const k = race.gp!.karts[0]
        put(falls, k, 30, 0, v)
        const events = drive(race, 480, { gas: true }, () => {
          if (Math.abs(k.wrapS - rails.s) < 2.7)
            expect(Math.hypot(k.vx, k.vz)).toBeGreaterThan(3)
        })
        expect(events.map((e) => e.kind)).not.toContain('crash')
        expect(k.wrapS).toBeGreaterThan(rails.s + 5)
      }
  })
})

it('leaves a slow child alone for less than half of a race', () => {
  const race = start('picnic', [1, 2, 3])
  // Steers a third of a second late, all or nothing.
  const seen: number[] = []
  let alone = 0
  let all = 0
  while (!race.done && race.tick < 330 * 60) {
    const inputs = new Map<number, Input>()
    for (let s = 0; s < 4; s++) inputs.set(s, gp.gpBot(race, s, 'easy'))
    seen.push(inputs.get(0)!.steer)
    const then = seen.length > 20 ? seen.shift()! : 0
    const steer = Math.abs(then) < 0.12 ? 0 : Math.sign(then)
    inputs.set(0, { steer, brake: false })
    gp.stepGp(race, inputs)
    const me = race.karts.find((k) => k.seat === 0)!
    if (race.gp!.flow !== 'race' || me.finish !== null) continue
    all++
    if (race.karts.every((k) => k === me || Math.abs(k.s - me.s) > 80)) alone++
  }
  expect(all).toBeGreaterThan(100 * 60)
  expect(alone / all).toBeLessThan(0.5)
})
