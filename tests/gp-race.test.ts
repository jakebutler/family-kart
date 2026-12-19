import { afterEach, describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import { hashGp } from '../packages/gp/hash'
import { fallsCourse } from '../packages/gp/courses/falls'
import { initGp, progress01, raceSpan, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { gpScriptedDrive } from '../packages/gp/testing'
import { compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import type { GpInit } from '../packages/gp/types'
import type { Input } from '../packages/contracts'

const track = compileTrack(fallsCourse)

afterEach(() => {
  setGpTrack(null)
})

function initOf(partial: Partial<GpInit> = {}): GpInit {
  return {
    klass: 'gp',
    laps: 3,
    hazards: false,
    tune: defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [false, false, false, false],
    ...partial,
  }
}

function boot(seats: number[], init: Partial<GpInit> = {}) {
  setGpTrack(track)
  const race = createRace(seats, 1)
  initGp(race, track, initOf(init))
  return race
}

describe('GP race', () => {
  it('runs countdown for exactly 180 stepGp calls', () => {
    const race = boot([0, 1, 2, 3])
    expect(race.gp!.flow).toBe('countdown')
    expect(race.deadline).toBe(420_000)
    const inputs = new Map<number, Input>()
    for (let i = 0; i < 179; i++) stepGp(race, inputs)
    expect(race.gp!.flow).toBe('countdown')
    expect(race.gp!.countdownTick).toBe(179)
    stepGp(race, inputs)
    expect(race.gp!.flow).toBe('race')
    expect(race.gp!.countdownTick).toBe(180)
    expect(race.tick).toBe(180)
  })

  it('scores rocket perfect, good and burnout from countdown gas', () => {
    const perfect = boot([0])
    const inputs = new Map<number, Input>()
    for (let i = 0; i < 60; i++) stepGp(perfect, inputs)
    inputs.set(0, { steer: 0, brake: false, gas: true })
    for (let i = 0; i < 120; i++) stepGp(perfect, inputs)
    expect(perfect.gp!.karts[0].rocket).toBe(3)
    expect(perfect.gp!.karts[0].boostTicks).toBeGreaterThan(50)

    const good = boot([0])
    const gIn = new Map<number, Input>()
    for (let i = 0; i < 80; i++) stepGp(good, gIn)
    gIn.set(0, { steer: 0, brake: false, gas: true })
    for (let i = 0; i < 100; i++) stepGp(good, gIn)
    expect(good.gp!.karts[0].rocket).toBe(2)

    const burn = boot([0])
    const bIn = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true }],
    ])
    for (let i = 0; i < 180; i++) stepGp(burn, bIn)
    expect(burn.gp!.karts[0].rocket).toBe(1)
  })

  it('lets auto-gas seats skip burnout', () => {
    const race = boot([0], { autoGas: [true, false, false, false] })
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true }],
    ])
    for (let i = 0; i < 180; i++) stepGp(race, inputs)
    expect(race.gp!.karts[0].rocket).toBe(0)
  })

  it('hashes identically for the same inputs and diverges when one differs', () => {
    const run = (nudge: number) => {
      const race = boot([0, 1])
      const inputs = new Map<number, Input>()
      for (let i = 0; i < 180; i++) stepGp(race, inputs)
      inputs.set(0, { steer: 0.2, brake: false, gas: true, drift: false })
      inputs.set(1, { steer: -0.1, brake: false, gas: true, drift: false })
      for (let i = 0; i < 90; i++) stepGp(race, inputs)
      if (nudge) {
        inputs.set(0, { steer: 0.21, brake: false, gas: true, drift: false })
        stepGp(race, inputs)
      }
      return hashGp(race)
    }
    expect(run(0)).toBe(run(0))
    expect(run(0)).not.toBe(run(1))
  })

  it('finishes 3 laps of Falls with four scripted drivers', () => {
    const race = boot([0, 1, 2, 3])
    const inputs = new Map<number, Input>()
    for (let i = 0; i < 180; i++) stepGp(race, inputs)
    const maxTicks = 60 * 400
    let finishedAt = -1
    for (let t = 0; t < maxTicks; t++) {
      for (let seat = 0; seat < 4; seat++)
        inputs.set(seat, gpScriptedDrive(race, seat))
      stepGp(race, inputs)
      if (race.karts.every((k) => k.finish !== null)) {
        finishedAt = t
        break
      }
    }
    for (const k of race.karts) {
      expect(k.finish).not.toBeNull()
      expect(k.next).toBe(12)
      expect(k.retired).toBe(false)
    }
    expect(raceSpan(race)).toBe(3450)
    expect(progress01(race, 0)).toBe(1)
    expect(finishedAt).toBeGreaterThan(0)
    const times = race.karts.map((k) => k.finish)
    console.log('scripted finish ms', times, 'ticks', finishedAt)
  })

  it('keeps 4-kart stepGp under the CI perf cap', () => {
    const race = boot([0, 1, 2, 3])
    const inputs = new Map<number, Input>()
    for (let i = 0; i < 180; i++) stepGp(race, inputs)
    for (let i = 0; i < 30; i++) {
      for (let seat = 0; seat < 4; seat++)
        inputs.set(seat, gpScriptedDrive(race, seat))
      stepGp(race, inputs)
    }
    const n = 3600
    const t0 = performance.now()
    for (let i = 0; i < n; i++) {
      for (let seat = 0; seat < 4; seat++)
        inputs.set(seat, gpScriptedDrive(race, seat))
      stepGp(race, inputs)
    }
    const avg = (performance.now() - t0) / n
    console.log('stepGp avg ms', avg)
    expect(avg).toBeLessThan(1)
  })
})
