import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Input } from '../packages/contracts'
import { gpBot } from '../packages/gp/ai'
import { auditCourse } from '../packages/gp/audit'
import { hazardPoseLap } from '../packages/gp/hazards'
import { hitOf, startRescue } from '../packages/gp/physics'
import { stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import {
  at,
  compileTrack,
  groundHeight,
  otherFloor,
  project,
  stationGap,
} from '../packages/gp/track'
import type { GpKart } from '../packages/gp/types'
import { drive, put, startAt } from './gp-drive'
import { TOWER, towerCourse } from './gp-tower'

const track = compileTrack(towerCourse)
const FLOORS = [0, 1].map((n) => 230 + n * TOWER.turn)

// Some of these race for minutes of game time.
vi.setConfig({ testTimeout: 60_000 })

afterEach(() => {
  setGpTrack(null)
})

describe('a road that winds up a tower over itself', () => {
  it('passes the audit', () => {
    expect(auditCourse(towerCourse).filter((f) => f.level === 'error')).toEqual(
      [],
    )
  })

  it('has one floor straight above the other', () => {
    const [a, b] = FLOORS.map((s) => at(track, s, 0)).map((p) => ({ ...p }))
    const low = { ...at(track, FLOORS[0], 0) }
    expect(Math.hypot(b.x - low.x, b.z - low.z)).toBeLessThan(2)
    expect(b.y - low.y).toBeCloseTo(TOWER.rise, 0)
    expect(a).toBeDefined()
    expect(otherFloor(track, FLOORS[0], low.y, FLOORS[1], b.y, 3)).toBe(true)
  })

  it('finds the floor that a thing is on, wherever it looks from', () => {
    for (let s = 150; s < TOWER.roof; s += 3)
      for (const lat of [-5, 0, 5]) {
        const p = { ...at(track, s, lat) }
        // Resting on the floor, and at the top of a hop.
        for (const up of [0, 1.6]) {
          const near = project(track, p.x, p.y + up, p.z, p.i, p.level)
          expect(stationGap(track, near.s, s)).toBeLessThan(1.5)
          expect(Math.abs(groundHeight(track, near) - p.y)).toBeLessThan(0.3)
          const fresh = project(track, p.x, p.y + up, p.z, -1, p.level)
          expect(stationGap(track, fresh.s, s)).toBeLessThan(1.5)
        }
      }
  })

  it('never lets a kart, a hit or a rescue jump between floors', () => {
    const race = startAt(track, 0)
    race.cpu = [0, 1, 2, 3]
    const gp = race.gp!
    gp.karts.forEach((k, i) => put(track, k, 120 - i * 6, i * 2 - 3, 10))
    const last = gp.karts.map((k) => k.wrapS)
    const inputs = new Map<number, Input>()
    const seen = { landed: 0, swam: 0, hits: 0 }
    for (let t = 0; t < 60 * 130; t++) {
      for (let s = 0; s < 4; s++) inputs.set(s, gpBot(race, s, 'normal'))
      stepGp(race, inputs)
      const poses = hazardPoseLap(track, race.tick, true, gp.leaderLap, 'rally')
      gp.karts.forEach((k, i) => {
        if (k.mode !== 'rescue')
          expect(stationGap(track, k.wrapS, last[i])).toBeLessThan(3)
        last[i] = k.wrapS
      })
      for (const e of gp.events) {
        const k = gp.karts[e.seat]
        if (e.kind === 'land' && k.wrapS > TOWER.landing && k.wrapS < 640) {
          expect(k.mode).toBe('ground')
          seen.landed++
        }
        if (e.kind === 'waterOut') seen.swam++
        if (e.kind !== 'crash') continue
        seen.hits++
        const p = poses[e.b]
        expect(stationGap(track, k.wrapS, p.s)).toBeLessThan(12)
      }
    }
    expect(seen.landed).toBeGreaterThan(6)
    expect(seen.swam).toBeGreaterThan(6)
    expect(seen.hits).toBeGreaterThan(0)
  })

  it('drops a rescued kart on the floor that it fell from', () => {
    for (const s of FLOORS) {
      const race = startAt(track)
      const gp = race.gp!
      const k = gp.karts[0]
      put(track, k, s, 1, 12)
      drive(race, 5, { gas: true })
      const from = k.wrapS
      startRescue(gp, k, race.tick)
      let ticks = 0
      while (k.mode === 'rescue' && ticks++ < 400) drive(race, 1)
      expect(k.mode).toBe('ground')
      expect(stationGap(track, k.wrapS, from)).toBeLessThan(4)
      expect(k.y).toBeCloseTo(groundHeight(track, hitOf(0)), 0)
    }
  })

  const upstairs = (speed = 0) => {
    const race = startAt(track)
    const [low, high] = race.gp!.karts
    put(track, low, FLOORS[0], 0, speed)
    put(track, high, FLOORS[1], 0, speed)
    return { race, low, high }
  }
  const still = (k: GpKart) => ({ x: k.x, z: k.z, y: k.y })

  it('keeps karts on different floors from touching or drafting', () => {
    const { race, low, high } = upstairs()
    const was = still(high)
    drive(race, 30)
    // Only the slope moves it.
    expect(Math.hypot(high.x - was.x, high.z - was.z)).toBeLessThan(0.2)
    // A slipstream needs a gap of 5 to 13 m.
    put(track, low, FLOORS[0] - 8, 0, 18)
    put(track, high, FLOORS[1], 0, 18)
    for (let i = 0; i < 20; i++) {
      drive(race, 1)
      expect(low.slipTicks).toBe(0)
      put(track, low, FLOORS[0] - 8, 0, 18)
      put(track, high, FLOORS[1], 0, 18)
    }
  })

  it('keeps items on their own floor', () => {
    for (const item of ['horn', 'peel', 'seeker', 'jay'] as const) {
      const { race, low, high } = upstairs()
      // The jay is after the leader, who is one floor up.
      low.item = item
      low.rouletteTicks = 0
      const events = drive(race, 1, { use: true })
      const struck: number[] = []
      let last = low.wrapS
      for (let t = 0; t < 90; t++) {
        stepGp(race, new Map())
        for (const e of race.gp!.events)
          if (e.kind === 'struck' && e.seat === high.seat) struck.push(t)
        for (const p of race.gp!.projectiles) {
          if (!p.live) continue
          // It climbs with the road, but never through a floor.
          const road = track.samples[p.i ?? low.projI]
          expect(stationGap(track, road.s, last)).toBeLessThan(12)
          expect(Math.abs(p.y - road.y)).toBeLessThan(3.4)
          last = road.s
        }
      }
      expect(events.some((e) => e.kind === 'itemFire')).toBe(true)
      expect(struck, item).toEqual([])
    }
  })

  it('keeps tall hazards on their own floor', () => {
    // The monk on the first floor is taller than the gap to the next one.
    const race = startAt(track)
    const monk = track.hazards[0]
    const k = race.gp!.karts[0]
    let hits = 0
    for (let t = 0; t < 400; t++) {
      put(track, k, monk.s + TOWER.turn, 0, 0)
      hits += drive(race, 1).filter((e) => e.kind === 'crash').length
    }
    expect(hits).toBe(0)
    for (let t = 0; t < 400; t++) {
      put(track, k, monk.s, 0, 0)
      hits += drive(race, 1).filter((e) => e.kind === 'crash').length
    }
    expect(hits).toBeGreaterThan(0)
  })
})

describe('other shapes that courses need', () => {
  it('steers CPU drivers between rows of seats', () => {
    const race = startAt(track, 0)
    race.cpu = [0, 1, 2, 3]
    const gp = race.gp!
    gp.karts.forEach((k, i) => put(track, k, 6 + i * 3, i * 3 - 5, 14))
    const inputs = new Map<number, Input>()
    let walls = 0
    for (let t = 0; t < 60 * 7; t++) {
      for (let s = 0; s < 4; s++) inputs.set(s, gpBot(race, s, 'normal'))
      stepGp(race, inputs)
      for (const e of gp.events) if (e.kind === 'wall') walls++
    }
    for (const k of gp.karts) expect(k.wrapS).toBeGreaterThan(TOWER.cabin[1])
    expect(walls).toBeLessThan(4)
  })

  it('floats at the surface of each pool, whatever its height', () => {
    for (const w of track.water) {
      const race = startAt(track)
      const k = race.gp!.karts[0]
      put(track, k, (w.s0 + w.s1) / 2 - 12, 0, 12, 1)
      k.mode = 'swim'
      const tops: number[] = []
      drive(race, 60, { gas: true, pitch: 1 }, (kart) => tops.push(kart.y))
      const top = Math.max(...tops)
      // Karts sit half a metre deep, and leap a little when they get there.
      expect(top).toBeGreaterThan(w.yMax - 0.6)
      expect(tops[20]).toBeLessThan(w.yMax + 0.1)
    }
  })
})
