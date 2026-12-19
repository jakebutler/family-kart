import { afterEach, describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import { hashGp } from '../packages/gp/hash'
import { fallsCourse } from '../packages/gp/courses/falls'
import { initGp, progress01, raceSpan, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { gpScriptedDrive } from '../packages/gp/testing'
import { at, compileTrack } from '../packages/gp/track'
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

  it('does not increment race.tick while flow is flyover, sting or finish', () => {
    const race = boot([0])
    const inputs = new Map<number, Input>()
    for (const flow of ['flyover', 'sting', 'finish'] as const) {
      race.gp!.flow = flow
      const tick = race.tick
      const flowTick = race.gp!.flowTick
      stepGp(race, inputs)
      expect(race.tick).toBe(tick)
      expect(race.gp!.flowTick).toBe(flowTick)
      expect(race.gp!.flow).toBe(flow)
    }
  })

  it('counts a lap wrap only when prev is past mid-lap and wrapS is under 2', () => {
    const race = boot([0])
    const inputs = new Map<number, Input>()
    for (let i = 0; i < 180; i++) stepGp(race, inputs)
    const k = race.gp!.karts[0]
    const p = at(track, 1148, 0)
    k.x = p.x
    k.y = p.y
    k.z = p.z
    k.yaw = p.yaw
    k.vx = Math.sin(p.yaw) * 18
    k.vy = 0
    k.vz = -Math.cos(p.yaw) * 18
    k.mode = 'ground'
    k.wrapS = 1148
    k.prevS = 1148
    k.armed = 1
    k.lap = 1
    k.projI = p.i
    k.hitLevel = p.level
    race.karts[0].next = 3
    race.karts[0].s = 1148
    inputs.set(0, { steer: 0, brake: false, gas: true, drift: false })
    let crossed = false
    for (let i = 0; i < 30; i++) {
      const prev = k.wrapS
      stepGp(race, inputs)
      if (race.karts[0].next >= 4) {
        crossed = true
        expect(prev).toBeGreaterThan(track.lapLength * 0.5)
        expect(k.wrapS).toBeLessThan(2)
        break
      }
    }
    expect(crossed).toBe(true)
    expect(k.lap).toBe(2)
  })

  it('does not count a lap wrap when wrapS is 2 or more', () => {
    const race = boot([0])
    const inputs = new Map<number, Input>()
    for (let i = 0; i < 180; i++) stepGp(race, inputs)
    const k = race.gp!.karts[0]
    const p = at(track, 10, 0)
    k.x = p.x
    k.y = p.y
    k.z = p.z
    k.yaw = p.yaw
    k.vx = 0
    k.vy = 0
    k.vz = 0
    k.mode = 'ground'
    k.wrapS = 10
    k.prevS = 1148
    k.armed = 1
    k.lap = 1
    k.projI = p.i
    k.hitLevel = p.level
    race.karts[0].next = 3
    race.karts[0].s = 10
    inputs.set(0, { steer: 0, brake: false, gas: false, drift: false })
    stepGp(race, inputs)
    expect(k.wrapS).toBeGreaterThanOrEqual(2)
    expect(k.prevS).toBeGreaterThanOrEqual(2)
    expect(race.karts[0].next).toBe(3)
    expect(k.lap).toBe(1)
  })

  it('continues identically for 30 ticks after structuredClone mid-hop, mid-drift and mid-glide', () => {
    const run = (
      setup: (race: ReturnType<typeof boot>) => Map<number, Input>,
      warm: number,
      ready: (race: ReturnType<typeof boot>) => void,
    ) => {
      const race = boot([0])
      const inputs = new Map<number, Input>()
      for (let i = 0; i < 180; i++) stepGp(race, inputs)
      const drive = setup(race)
      for (let i = 0; i < warm; i++) stepGp(race, drive)
      ready(race)
      const clone = structuredClone(race)
      setGpTrack(track)
      for (let i = 0; i < 30; i++) stepGp(race, drive)
      const original = hashGp(race)
      setGpTrack(track)
      for (let i = 0; i < 30; i++) stepGp(clone, drive)
      expect(hashGp(clone)).toBe(original)
    }

    run(
      (race) => {
        const p = at(track, 40, 0)
        const k = race.gp!.karts[0]
        k.x = p.x
        k.y = p.y
        k.z = p.z
        k.yaw = p.yaw
        k.vx = 0
        k.vy = 0
        k.vz = 0
        k.mode = 'ground'
        k.wrapS = 40
        k.prevS = 40
        k.projI = p.i
        k.hitLevel = p.level
        k.groundedTicks = 12
        return new Map<number, Input>([
          [0, { steer: 0, brake: false, gas: false, drift: true }],
        ])
      },
      2,
      (race) => {
        expect(race.gp!.karts[0].mode).toBe('air')
        expect(race.gp!.karts[0].hopTicks).toBeGreaterThan(0)
      },
    )

    run(
      (race) => {
        const p = at(track, 128, -4)
        const k = race.gp!.karts[0]
        k.x = p.x
        k.y = p.y
        k.z = p.z
        k.yaw = p.yaw
        k.vx = Math.sin(p.yaw) * 16
        k.vy = 0
        k.vz = -Math.cos(p.yaw) * 16
        k.mode = 'ground'
        k.wrapS = 128
        k.prevS = 128
        k.projI = p.i
        k.hitLevel = p.level
        k.lap = 1
        k.armed = 1
        k.groundedTicks = 12
        k.stats.mt = 1
        race.karts[0].next = 0
        return new Map<number, Input>([
          [0, { steer: 0.7, brake: false, gas: true, drift: true }],
        ])
      },
      40,
      (race) => {
        expect(race.gp!.karts[0].driftOn).toBe(true)
        expect(race.gp!.karts[0].mode).toBe('ground')
        expect(race.gp!.karts[0].driftCharge).toBeGreaterThan(0)
      },
    )

    run(
      (race) => {
        const p = at(track, 652, 0)
        const k = race.gp!.karts[0]
        k.x = p.x
        k.y = p.y
        k.z = p.z
        k.yaw = p.yaw
        k.vx = Math.sin(p.yaw) * 20
        k.vy = 0
        k.vz = -Math.cos(p.yaw) * 20
        k.mode = 'ground'
        k.wrapS = 652
        k.prevS = 652
        k.projI = p.i
        k.hitLevel = p.level
        k.lap = 1
        k.armed = 1
        k.groundedTicks = 12
        race.karts[0].next = 2
        return new Map<number, Input>([
          [0, { steer: 0, brake: false, gas: true, drift: false, pitch: 0 }],
        ])
      },
      24,
      (race) => {
        expect(race.gp!.karts[0].mode).toBe('glide')
      },
    )
  })
})
