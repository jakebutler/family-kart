import { afterEach, describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import { gpBot } from '../packages/gp/ai'
import { resolveContacts } from '../packages/gp/physics'
import { gpSample, hashGp } from '../packages/gp/hash'
import { fallsCourse } from '../packages/gp/courses/falls'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { gpRest, gpScriptedDrive } from '../packages/gp/testing'
import { hazardHit, hazardPoseLap } from '../packages/gp/hazards'
import {
  at,
  corridor,
  compileTrack,
  groundHeight,
  project,
} from '../packages/gp/track'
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

/** Falls with nothing that pushes a kart along: rings, updrafts, currents. */
const still = compileTrack({
  ...fallsCourse,
  rings: [],
  updrafts: [],
  currents: [],
})

function boot(seats = [0], init: Partial<GpInit> = {}, on = track) {
  setGpTrack(on)
  const race = createRace(seats, 1)
  initGp(race, on, initOf(init))
  return race
}

function go(race: ReturnType<typeof boot>) {
  const inputs = new Map<number, Input>()
  for (let i = 0; i < 180; i++) stepGp(race, inputs)
}

function place(
  race: ReturnType<typeof boot>,
  seat: number,
  s: number,
  lat: number,
  speed: number,
) {
  const p = at(track, s, lat)
  const k = race.gp!.karts.find((c) => c.seat === seat)!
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
  k.airTicks = 0
  k.hopTicks = 0
  const legacy = race.karts.find((c) => c.seat === seat)!
  legacy.next = 0
  legacy.s = s
}

function finiteKart(k: {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  yaw: number
}) {
  return (
    Number.isFinite(k.x) &&
    Number.isFinite(k.y) &&
    Number.isFinite(k.z) &&
    Number.isFinite(k.vx) &&
    Number.isFinite(k.vy) &&
    Number.isFinite(k.vz) &&
    Number.isFinite(k.yaw)
  )
}

describe('GP physics', () => {
  it('keeps lateral impact momentum and plays one bump for sustained contact', () => {
    const race = boot([0, 1])
    const gp = race.gp!
    const [a, b] = gp.karts
    Object.assign(a, { x: 0, y: 0, z: 0, yaw: 0, vx: 6, vz: -14 })
    Object.assign(b, { x: 1, y: 0, z: 0, yaw: 0, vx: 0, vz: -14 })
    resolveContacts(gp, 0)
    expect(b.vx).toBeGreaterThan(1)
    expect(a.vx).toBeLessThan(b.vx)
    expect(gp.events.filter((e) => e.kind === 'bump')).toHaveLength(1)
    for (let tick = 1; tick <= 60; tick++) {
      a.x = 0
      b.x = 1
      a.vx = b.vx = 0
      resolveContacts(gp, tick)
    }
    expect(gp.events.filter((e) => e.kind === 'bump')).toHaveLength(1)
  })

  it('applies class and grip tuning at race initialization', () => {
    const tune = defaultTune()
    const normal = boot([0], { klass: 'rally' }).gp!.karts[0].stats
    tune.classRallyVmax = 1
    tune.gripRoad = 13
    const custom = boot([0], { klass: 'rally', tune }).gp!.karts[0].stats
    expect(custom.speed).toBeGreaterThan(normal.speed)
    expect(custom.grip).toBeGreaterThan(normal.grip)
  })

  it('releases the roulette button before firing and ignores parked rivals', () => {
    const race = boot([0, 1])
    go(race)
    place(race, 0, 35, 0, 12)
    place(race, 1, 42, 0, 12)
    const k = race.gp!.karts[0]
    k.item = 'bouncer'
    k.prevUse = 1
    expect(gpBot(race, 0, 'hard')).toMatchObject({ brake: false, use: false })
    k.prevUse = 0
    expect(gpBot(race, 0, 'hard')).toMatchObject({ brake: false, use: true })
    place(race, 1, 28, 0, 12)
    expect(gpBot(race, 0, 'hard')).toMatchObject({ brake: true, use: true })
    race.karts[1].finish = 1000
    expect(gpBot(race, 0, 'hard')).toMatchObject({ brake: false, use: false })
  })

  it('hops to a peak near 0.32 m', () => {
    const race = boot([0])
    go(race)
    place(race, 0, 40, 0, 0)
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: false, drift: true }],
    ])
    stepGp(race, inputs)
    inputs.set(0, { steer: 0, brake: false, gas: false, drift: false })
    const k = race.gp!.karts[0]
    let peak = 0
    for (let i = 0; i < 40; i++) {
      stepGp(race, inputs)
      const hit = project(track, k.x, k.y, k.z, k.projI, 0)
      const h = k.y - groundHeight(track, hit)
      if (h > peak) peak = h
      if (k.mode === 'ground' && i > 4) break
    }
    expect(peak).toBeGreaterThan(0.29)
    expect(peak).toBeLessThan(0.35)
  })

  it('caps grass speed near the offroad fraction', () => {
    const race = boot([0])
    go(race)
    place(race, 0, 1150, 10.35, 4)
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true, drift: false }],
    ])
    for (let i = 0; i < 100; i++) stepGp(race, inputs)
    const v = Math.hypot(race.gp!.karts[0].vx, race.gp!.karts[0].vz)
    const vmax = race.gp!.karts[0].stats.speed
    expect(race.gp!.karts[0].surface).toBe('grass')
    expect(v).toBeLessThan(vmax * 0.62)
    expect(v).toBeGreaterThan(vmax * 0.38)
  })

  it('bounces off a rail with restitution and speed loss', () => {
    const race = boot([0])
    go(race)
    place(race, 0, 40, 10.4, 16)
    const k = race.gp!.karts[0]
    k.yaw += 0.55
    k.vx = Math.sin(k.yaw) * 16
    k.vz = -Math.cos(k.yaw) * 16
    const before = Math.hypot(k.vx, k.vz)
    const inputs = new Map<number, Input>([
      [0, { steer: 1, brake: false, gas: true, drift: false }],
    ])
    let hit = false
    let after = before
    for (let i = 0; i < 40; i++) {
      stepGp(race, inputs)
      if (
        race.gp!.events.some((e) => e.kind === 'wall' || e.kind === 'scrape')
      ) {
        hit = true
        after = Math.hypot(k.vx, k.vz)
        break
      }
    }
    expect(hit).toBe(true)
    expect(after).toBeLessThan(before * 0.95)
    expect(after).toBeGreaterThan(before * 0.45)
  })

  it('turns less than 40 degrees on a 0.5 s digital steer tap', () => {
    const race = boot([0], { klass: 'rally' })
    go(race)
    place(race, 0, 40, 0, 12)
    const k = race.gp!.karts[0]
    const yaw0 = k.yaw
    const inputs = new Map<number, Input>([
      [0, { steer: 1, brake: false, gas: true, drift: false }],
    ])
    for (let i = 0; i < 30; i++) stepGp(race, inputs)
    inputs.set(0, { steer: 0, brake: false, gas: true, drift: false })
    for (let i = 0; i < 12; i++) stepGp(race, inputs)
    const turned = Math.abs(k.yaw - yaw0)
    expect(turned).toBeGreaterThan(0.18)
    expect(turned).toBeLessThan((40 * Math.PI) / 180)
  })

  it('slides along a rail after a shallow hit instead of pinning', () => {
    const race = boot([0])
    go(race)
    place(race, 0, 40, 8.6, 17)
    const k = race.gp!.karts[0]
    k.yaw += 0.18
    k.vx = Math.sin(k.yaw) * 17
    k.vz = -Math.cos(k.yaw) * 17
    const inputs = new Map<number, Input>([
      [0, { steer: 0.15, brake: false, gas: true, drift: false }],
    ])
    let hit = false
    for (let i = 0; i < 90; i++) {
      stepGp(race, inputs)
      if (race.gp!.events.some((e) => e.kind === 'wall' || e.kind === 'scrape'))
        hit = true
    }
    const v = Math.hypot(k.vx, k.vz)
    expect(hit).toBe(true)
    expect(v).toBeGreaterThan(8)
    expect(k.mode).toBe('ground')
    expect(race.karts[0].resets).toBe(0)
  })

  it('stays finite through 600 gpSample-driven ticks', () => {
    const race = boot([0, 1, 2, 3])
    go(race)
    const inputs = new Map<number, Input>()
    for (let t = 0; t < 600; t++) {
      for (let seat = 0; seat < 4; seat++) {
        const u = gpSample(race.seed, seat, t + 1)
        const v = gpSample(race.seed, seat, t + 9)
        inputs.set(seat, {
          steer: u * 2 - 1,
          brake: v > 0.92,
          gas: v < 0.85,
          drift: gpSample(race.seed, seat, t + 17) > 0.7,
        })
      }
      stepGp(race, inputs)
      for (const k of race.gp!.karts) expect(finiteKart(k)).toBe(true)
    }
  })

  it('keeps the angled large kart inside both underwater walls and the culvert taper', () => {
    const race = boot([2])
    go(race)
    const k = race.gp!.karts[0]
    for (const s of [820, 836, 850, 868, 888]) {
      for (const side of [-1, 1]) {
        const bounds = corridor(track, s)
        const edge = side < 0 ? bounds.left : bounds.right
        place(race, 2, s, edge - side * 0.4, 0)
        k.yaw += side * 0.65
        k.inWater = true
        stepGp(race, new Map())
        const h = project(track, k.x, k.y, k.z, k.projI, -1)
        const corrected = corridor(track, h.s)
        expect(k.mode).not.toBe('rescue')
        expect(h.lateral).toBeGreaterThanOrEqual(corrected.left + 1.42)
        expect(h.lateral).toBeLessThanOrEqual(corrected.right - 1.42)
      }
    }
  })

  it('caps speed inside the Falls water volume', () => {
    const race = boot([0], undefined, still)
    go(race)
    place(race, 0, 852, -5, 18)
    const k = race.gp!.karts[0]
    k.inWater = true
    k.y = -3.4
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true, drift: false }],
    ])
    for (let i = 0; i < 90; i++) {
      inputs.set(0, gpScriptedDrive(race, 0))
      stepGp(race, inputs)
    }
    const v = Math.hypot(k.vx, k.vz)
    expect(k.inWater).toBe(true)
    expect(v).toBeLessThan(k.stats.speed * 0.92)
    expect(v).toBeGreaterThan(k.stats.speed * 0.7)
  })

  it('rescues onto the road and increments resets', () => {
    const race = boot([0])
    go(race)
    place(race, 0, 40, 0, 10)
    const k = race.gp!.karts[0]
    k.lastSafeS = 40
    k.lastSafeX = 0
    k.lastSafeYaw = k.yaw
    k.lastSafeI = k.projI
    k.mode = 'air'
    k.vy = -2
    k.y -= 12
    const inputs = new Map<number, Input>([[0, gpRest()]])
    let saw = false
    for (let i = 0; i < 200; i++) {
      stepGp(race, inputs)
      if ((k.mode as string) === 'rescue') saw = true
      if (saw && (k.mode as string) === 'ground' && race.karts[0].resets > 0)
        break
    }
    expect(saw).toBe(true)
    expect(race.karts[0].resets).toBeGreaterThan(0)
    const hit = project(track, k.x, k.y, k.z, k.projI, 0)
    expect(Math.abs(hit.lateral)).toBeLessThan(hit.sample.leftW + 1.5)
    expect(k.mode).toBe('ground')
  })

  it('glides from the leap to the far road with gas and neutral pitch', () => {
    const race = boot([0])
    go(race)
    place(race, 0, 640, 0, 20)
    const k = race.gp!.karts[0]
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true, drift: false, pitch: 0 }],
    ])
    let glided = false
    let fell = false
    for (let i = 0; i < 480; i++) {
      const drive = gpScriptedDrive(race, 0)
      drive.pitch = 0
      drive.gas = true
      inputs.set(0, drive)
      stepGp(race, inputs)
      if (k.mode === 'glide') glided = true
      if (k.mode === 'rescue') fell = true
      if (glided && k.mode === 'ground' && k.wrapS > 760 && k.wrapS < 820) break
    }
    expect(glided).toBe(true)
    expect(fell).toBe(false)
    expect(k.wrapS).toBeGreaterThan(758)
    expect(k.mode as string).not.toBe('rescue')
  })

  it('does not accelerate a rest input that omits gas when auto-gas is off', () => {
    const race = boot([0])
    go(race)
    place(race, 0, 40, 0, 0)
    const inputs = new Map<number, Input>([[0, { steer: 0, brake: false }]])
    for (let i = 0; i < 60; i++) stepGp(race, inputs)
    const v = Math.hypot(race.gp!.karts[0].vx, race.gp!.karts[0].vz)
    expect(v).toBeLessThan(0.6)

    const auto = boot([0], { autoGas: [true, false, false, false] })
    go(auto)
    place(auto, 0, 40, 0, 0)
    const autoIn = new Map<number, Input>([[0, { steer: 0, brake: false }]])
    for (let i = 0; i < 60; i++) stepGp(auto, autoIn)
    const va = Math.hypot(auto.gp!.karts[0].vx, auto.gp!.karts[0].vz)
    expect(va).toBeGreaterThan(4)
  })

  it('glides from s=652 and still lands on the far road', () => {
    const race = boot([0])
    go(race)
    place(race, 0, 652, 0, 20)
    const k = race.gp!.karts[0]
    const inputs = new Map<number, Input>()
    let glided = false
    let fell = false
    for (let i = 0; i < 480; i++) {
      const drive = gpScriptedDrive(race, 0)
      drive.pitch = 0
      drive.gas = true
      inputs.set(0, drive)
      stepGp(race, inputs)
      if (k.mode === 'glide') glided = true
      if (k.mode === 'rescue') fell = true
      if (glided && k.mode === 'ground' && k.wrapS > 760 && k.wrapS < 820) break
    }
    expect(glided).toBe(true)
    expect(fell).toBe(false)
    expect(k.wrapS).toBeGreaterThan(758)
    expect(k.mode as string).not.toBe('rescue')
  })

  it('glides with a small launch rise and then a steady descent', () => {
    const race = boot([0], undefined, still)
    go(race)
    place(race, 0, 640, 0, 20)
    const k = race.gp!.karts[0]
    const inputs = new Map<number, Input>()
    let launched = false
    let peak = -Infinity
    let launchY = 0
    let dropThenClimb = 0
    let falling = false
    let prevY = k.y
    for (let i = 0; i < 480; i++) {
      const drive = gpScriptedDrive(race, 0)
      drive.pitch = 0
      drive.gas = true
      inputs.set(0, drive)
      stepGp(race, inputs)
      if (k.mode === 'glide') {
        if (!launched) {
          launched = true
          launchY = k.y
        }
        if (k.y > peak) peak = k.y
        if (k.y < prevY - 0.02) falling = true
        if (falling && k.y > prevY + 0.04) dropThenClimb++
        prevY = k.y
      }
      if (launched && k.mode === 'ground' && k.wrapS > 760) break
    }
    expect(launched).toBe(true)
    expect(peak - launchY).toBeLessThan(1.4)
    expect(peak - launchY).toBeGreaterThan(0.15)
    expect(dropThenClimb).toBe(0)
    expect(k.wrapS).toBeGreaterThan(758)
    expect(k.mode as string).not.toBe('rescue')
  })

  it('counts wall pinning once per tick including the contact pass', () => {
    const race = boot()
    go(race)
    const k = race.gp!.karts[0]
    const road = at(track, 1150, 0)
    for (let tick = 1; tick <= 3; tick++) {
      place(race, 0, 1150, road.rightW + 3, 0)
      stepGp(race, new Map())
      expect(k.wallPin).toBe(tick)
    }
    place(race, 0, 1150, 0, 0)
    stepGp(race, new Map())
    expect(k.wallPin).toBe(0)
  })

  it('stops a kart at the train instead of letting it drive through', () => {
    const race = boot([0], { hazards: true, klass: 'rally' })
    go(race)
    const k = race.gp!.karts[0]
    const brake = new Map<number, Input>([
      [0, { steer: 0, brake: true, gas: false }],
    ])
    let trainOn = false
    for (let i = 0; i < 3000; i++) {
      const train = hazardPoseLap(
        track,
        race.tick,
        true,
        Math.max(1, race.gp!.leaderLap || 1),
        'rally',
      ).find((p) => p.kind === 'train')!
      if (train.active) {
        trainOn = true
        break
      }
      stepGp(race, brake)
    }
    expect(trainOn).toBe(true)
    place(race, 0, 62, 0, 16)
    k.invulnTicks = 0
    k.lap = 1
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true, drift: false }],
    ])
    let maxS = k.wrapS
    let crashed = false
    let inside = false
    let recoil = false
    for (let i = 0; i < 180; i++) {
      stepGp(race, inputs)
      if (k.wrapS > maxS) maxS = k.wrapS
      if (race.gp!.events.some((e) => e.kind === 'crash' || e.kind === 'spin'))
        crashed = true
      const train = hazardPoseLap(
        track,
        race.tick - 1,
        true,
        Math.max(1, race.gp!.leaderLap || 1),
        'rally',
      ).find((p) => p.kind === 'train')!
      if (race.gp!.events.some((e) => e.kind === 'crash')) {
        const road = at(track, 78, 0)
        recoil ||= k.vx * road.tx + k.vz * road.tz < -1
      }
      if (train.active && hazardHit(train, k.x, k.z, 0.15)) inside = true
    }
    expect(crashed).toBe(true)
    expect(recoil).toBe(true)
    expect(inside).toBe(false)
    expect(maxS).toBeLessThan(82)
  })
})
