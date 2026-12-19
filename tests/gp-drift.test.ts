import { afterEach, describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import { fallsCourse } from '../packages/gp/courses/falls'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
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

function boot(klass: GpInit['klass'] = 'gp') {
  setGpTrack(track)
  const race = createRace([0], 1)
  initGp(race, track, initOf({ klass }))
  const inputs = new Map<number, Input>()
  for (let i = 0; i < 180; i++) stepGp(race, inputs)
  return race
}

function place(race: ReturnType<typeof boot>, speed: number, lat = 0, s = 40) {
  const p = at(track, s, lat)
  const k = race.gp!.karts[0]
  k.x = p.x
  k.y = p.y
  k.z = p.z
  k.yaw = p.yaw
  k.vx = Math.sin(p.yaw) * speed
  k.vy = 0
  k.vz = -Math.cos(p.yaw) * speed
  k.mode = 'ground'
  k.wrapS = s
  k.projI = p.i
  k.lap = 1
  k.groundedTicks = 12
  race.karts[0].next = s >= 280 ? 1 : 0
}

describe('GP drift', () => {
  it('does not lock drift on a neutral hop', () => {
    const race = boot()
    place(race, 14)
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true, drift: true }],
    ])
    stepGp(race, inputs)
    expect(race.gp!.karts[0].mode).toBe('air')
    expect(race.gp!.karts[0].driftOn).toBe(false)
  })

  it('locks and snaps a steered hop', () => {
    const race = boot()
    place(race, 14)
    const yaw0 = race.gp!.karts[0].yaw
    const inputs = new Map<number, Input>([
      [0, { steer: 0.8, brake: false, gas: true, drift: true }],
    ])
    for (let i = 0; i < 8; i++) stepGp(race, inputs)
    const k = race.gp!.karts[0]
    expect(k.driftOn).toBe(true)
    expect(k.driftDir).toBe(1)
    expect(Math.abs(k.yaw - yaw0)).toBeGreaterThan(0.04)
  })

  it('raises mini-turbo tiers at the plan ticks for a stat-3 kart', () => {
    const race = boot()
    place(race, 16, -4, 128)
    const k = race.gp!.karts[0]
    k.stats.mt = 1
    const inputs = new Map<number, Input>([
      [0, { steer: 0.7, brake: false, gas: true, drift: true }],
    ])
    let blue = -1
    let orange = -1
    let purple = -1
    for (let i = 0; i < 200; i++) {
      stepGp(race, inputs)
      if (k.mode === 'ground' && k.driftOn) {
        if (blue < 0 && k.driftTier >= 1) blue = Math.round(k.driftCharge)
        if (orange < 0 && k.driftTier >= 2) orange = Math.round(k.driftCharge)
        if (purple < 0 && k.driftTier >= 3) purple = Math.round(k.driftCharge)
      }
      if (k.driftTier >= 3 && k.mode === 'ground') break
    }
    expect(blue).toBeGreaterThanOrEqual(54)
    expect(blue).toBeLessThan(62)
    expect(orange).toBeGreaterThanOrEqual(108)
    expect(orange).toBeLessThan(118)
    expect(purple).toBeGreaterThanOrEqual(168)
    expect(purple).toBeLessThan(180)
  })

  it('fires mini-turbo durations from the tune table', () => {
    const race = boot()
    place(race, 16)
    const k = race.gp!.karts[0]
    k.stats.mt = 1
    const hold = new Map<number, Input>([
      [0, { steer: 0.9, brake: false, gas: true, drift: true }],
    ])
    for (let i = 0; i < 80; i++) stepGp(race, hold)
    expect(k.driftTier).toBeGreaterThanOrEqual(1)
    const release = new Map<number, Input>([
      [0, { steer: 0.2, brake: false, gas: true, drift: false }],
    ])
    let landed = false
    for (let i = 0; i < 30; i++) {
      stepGp(race, release)
      if (k.boostTicks > 0) {
        landed = true
        break
      }
    }
    expect(landed).toBe(true)
    const start = k.boostTicks
    expect(start).toBeGreaterThanOrEqual(Math.round(0.55 * 60) - 2)
    expect(k.boostMul).toBeGreaterThanOrEqual(1.22)
  })

  it('cancels drift on brake in gp and holds it on dash', () => {
    const gpRace = boot('gp')
    place(gpRace, 16)
    const hold = new Map<number, Input>([
      [0, { steer: 0.9, brake: false, gas: true, drift: true }],
    ])
    for (let i = 0; i < 24; i++) stepGp(gpRace, hold)
    expect(gpRace.gp!.karts[0].driftOn).toBe(true)
    hold.set(0, { steer: 0.9, brake: true, gas: false, drift: true })
    stepGp(gpRace, hold)
    expect(gpRace.gp!.karts[0].driftOn).toBe(false)

    const dash = boot('dash')
    place(dash, 16)
    const hold2 = new Map<number, Input>([
      [0, { steer: 0.9, brake: false, gas: true, drift: true }],
    ])
    for (let i = 0; i < 24; i++) stepGp(dash, hold2)
    expect(dash.gp!.karts[0].driftOn).toBe(true)
    hold2.set(0, { steer: 0.9, brake: true, gas: false, drift: true })
    stepGp(dash, hold2)
    expect(dash.gp!.karts[0].driftOn).toBe(true)
  })

  it('buffers a mini-turbo release until landing', () => {
    const race = boot()
    place(race, 16)
    const k = race.gp!.karts[0]
    k.stats.mt = 1
    const hold = new Map<number, Input>([
      [0, { steer: 0.9, brake: false, gas: true, drift: true }],
    ])
    for (let i = 0; i < 20; i++) stepGp(race, hold)
    k.driftCharge = 60
    k.driftTier = 1
    k.mode = 'air'
    k.vy = 3.2
    k.y += 0.45
    k.hopTicks = 4
    const release = new Map<number, Input>([
      [0, { steer: 0.4, brake: false, gas: true, drift: false }],
    ])
    stepGp(race, release)
    expect(k.boostTicks).toBe(0)
    for (let i = 0; i < 40; i++) {
      stepGp(race, release)
      if ((k.mode as string) === 'ground') break
    }
    expect(k.boostTicks).toBeGreaterThan(0)
  })

  it('multiplies drift charge by waterCharge while in water', () => {
    const dry = boot()
    place(dry, 16, 0, 40)
    const wet = boot()
    place(wet, 16, 0, 840)
    const wk = wet.gp!.karts[0]
    wk.inWater = true
    wk.y = -3.4
    wk.surface = 'water'
    const hold = new Map<number, Input>([
      [0, { steer: 0.7, brake: false, gas: true, drift: true }],
    ])
    const dryK = dry.gp!.karts[0]
    for (let i = 0; i < 80; i++) {
      if (dryK.mode === 'ground' && dryK.driftOn && dryK.driftCharge > 0) break
      stepGp(dry, hold)
    }
    for (let i = 0; i < 80; i++) {
      if (wk.mode === 'ground' && wk.driftOn && wk.inWater) break
      stepGp(wet, hold)
    }
    expect(dryK.driftOn).toBe(true)
    expect(wk.driftOn).toBe(true)
    expect(wk.inWater).toBe(true)
    expect(dryK.mode).toBe('ground')
    expect(wk.mode).toBe('ground')
    const dry0 = dryK.driftCharge
    const wet0 = wk.driftCharge
    for (let i = 0; i < 20; i++) {
      stepGp(dry, hold)
      stepGp(wet, hold)
      expect(dryK.mode).toBe('ground')
      expect(wk.mode).toBe('ground')
      expect(wk.inWater).toBe(true)
    }
    const dryGain = dryK.driftCharge - dry0
    const wetGain = wk.driftCharge - wet0
    expect(dryGain).toBeGreaterThan(10)
    expect(wetGain / dryGain).toBeGreaterThan(0.86)
    expect(wetGain / dryGain).toBeLessThan(0.94)
    expect(wet.gp!.tune.waterCharge).toBe(0.9)
  })
})
