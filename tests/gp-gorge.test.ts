import { afterEach, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { gpBot } from '../packages/gp/ai'
import { fallsCourse } from '../packages/gp/courses/falls'
import { hazardPoseLap } from '../packages/gp/hazards'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { at, ceilingAt, compileTrack, project } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import type { GpEventKind, GpInit, GpItemId } from '../packages/gp/types'
import { createRace } from '../packages/sim'

const track = compileTrack(fallsCourse)
/** The same course with nothing that lifts or pushes a kart by itself. */
const still = compileTrack({
  ...fallsCourse,
  rings: [],
  updrafts: [],
  currents: [],
})

afterEach(() => setGpTrack(null))

const GAS: Input = { steer: 0, brake: false, gas: true, drift: false, pitch: 0 }

function boot(on = track, init: Partial<GpInit> = {}, seats = [0]) {
  setGpTrack(on)
  const race = createRace(seats, 1)
  initGp(race, on, {
    klass: 'rally',
    laps: 3,
    hazards: false,
    tune: defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [false, false, false, false],
    ...init,
  })
  for (let i = 0; i < 180; i++) stepGp(race, new Map())
  return race
}

type Race = ReturnType<typeof boot>

function place(race: Race, s: number, lat: number, v: number, seat = 0) {
  const p = at(track, s, lat)
  const k = race.gp!.karts[seat]
  Object.assign(k, {
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: p.yaw,
    vx: Math.sin(p.yaw) * v,
    vy: 0,
    vz: -Math.cos(p.yaw) * v,
    mode: 'ground',
    wrapS: s,
    prevS: s,
    projI: p.i,
    lap: 1,
    armed: 1,
    groundedTicks: 12,
  })
  return k
}

/** Steers along the middle of the road with a fixed pitch. */
function follow(race: Race, pitch: number, extra: Partial<Input> = {}) {
  const k = race.gp!.karts[0]
  const p = at(track, (k.wrapS + 14) % track.lapLength, 0)
  let err = Math.atan2(p.x - k.x, -(p.z - k.z)) - k.yaw
  while (err > Math.PI) err -= Math.PI * 2
  while (err < -Math.PI) err += Math.PI * 2
  const steer = Math.max(-1, Math.min(1, err * 2))
  return new Map([[0, { ...GAS, steer, pitch, ...extra }]])
}

function fly(pitch: number, ticks: number, on = still) {
  const race = boot(on)
  const k = place(race, 640, 0, 22)
  for (let i = 0; i < 200 && k.mode !== 'glide'; i++)
    stepGp(race, follow(race, 0))
  expect(k.mode).toBe('glide')
  const y0 = k.y
  let top = 0
  for (let i = 0; i < ticks; i++) {
    stepGp(race, follow(race, pitch))
    top = Math.max(top, Math.hypot(k.vx, k.vz))
  }
  return { race, k, climb: k.y - y0, top, v: Math.hypot(k.vx, k.vz) }
}

function saw(race: Race, kind: GpEventKind) {
  return race.gp!.events.some((e) => e.kind === kind)
}

describe('GP flight', () => {
  it('trades height for speed in both directions', () => {
    const level = fly(0, 75)
    const up = fly(1, 75)
    const down = fly(-1, 75)
    expect(up.climb).toBeGreaterThan(level.climb + 3)
    expect(down.climb).toBeLessThan(level.climb - 6)
    expect(up.v).toBeLessThan(level.v - 2)
    expect(down.v).toBeGreaterThan(level.v + 3)
  })

  it('keeps a full climb under the ceiling and never stalls', () => {
    const race = boot(still)
    const k = place(race, 640, 0, 22)
    let slowest = Infinity
    for (let i = 0; i < 1200 && k.wrapS < 930; i++) {
      stepGp(race, follow(race, 1))
      if (k.mode !== 'glide') continue
      slowest = Math.min(slowest, Math.hypot(k.vx, k.vz))
      expect(k.y).toBeLessThan(ceilingAt(track, k.wrapS) + 1.5)
    }
    expect(k.wrapS).toBeGreaterThan(925)
    expect(slowest).toBeGreaterThan(9)
  })

  it('brings a kart back however hard it steers', () => {
    for (const steer of [-1, 1]) {
      const race = boot()
      const k = place(race, 640, 0, 22)
      for (let i = 0; i < 150; i++) stepGp(race, follow(race, 0))
      for (let i = 0; i < 1500 && k.wrapS < 1040; i++)
        stepGp(race, new Map([[0, { ...GAS, steer, pitch: 0 }]]))
      expect(race.karts[0].resets).toBe(0)
      expect(k.wrapS).toBeGreaterThan(780)
    }
  })

  it('sends high flyers over the landing stage and divers under water', () => {
    const run = (pitch: number) => {
      const race = boot(still)
      const k = place(race, 640, 0, 22)
      let wet = false
      for (let i = 0; i < 1200 && k.wrapS < 935; i++) {
        stepGp(race, follow(race, pitch))
        if (k.inWater) wet = true
      }
      return { wet, y: k.y }
    }
    expect(run(1).wet).toBe(false)
    expect(run(1).y).toBeGreaterThan(2)
    expect(run(-1).wet).toBe(true)
  })

  it('counts each ring once and pays with speed', () => {
    const race = boot()
    const k = place(race, 640, 0, 22)
    const ring = track.rings[0]
    let rings = 0
    for (let i = 0; i < 260 && k.wrapS < ring.s + 14; i++) {
      stepGp(race, follow(race, (ring.y - k.y) * 0.3))
      if (saw(race, 'ring')) rings++
    }
    expect(rings).toBe(1)
    expect(k.boostTicks).toBeGreaterThan(0)
  })
})

describe('GP swimming', () => {
  function swim(s = 855, y = -4) {
    const race = boot(still)
    const k = place(race, s, 0, 17)
    k.y = y
    k.mode = 'swim'
    k.inWater = true
    return { race, k }
  }

  it('climbs and dives on the stick and holds depth when it is level', () => {
    const y = (pitch: number) => {
      const { race, k } = swim()
      for (let i = 0; i < 40; i++) stepGp(race, follow(race, pitch))
      return k.y
    }
    expect(y(1)).toBeGreaterThan(-2)
    expect(y(-1)).toBeLessThan(-6)
    expect(Math.abs(y(0) + 4)).toBeLessThan(0.6)
  })

  it('leaps clear of the surface after a fast rise', () => {
    const { race, k } = swim(850, -6)
    let breach = false
    let peak = -9
    for (let i = 0; i < 120; i++) {
      stepGp(race, follow(race, breach ? 0 : 1))
      breach ||= saw(race, 'breach')
      peak = Math.max(peak, k.y)
    }
    expect(breach).toBe(true)
    expect(peak).toBeGreaterThan(0.4)
  })

  it('settles back onto the riverbed after a hop', () => {
    const race = boot(still)
    const k = place(race, 840, 0, 17)
    stepGp(race, follow(race, 0))
    stepGp(race, follow(race, 0, { drift: true }))
    let down = -1
    for (let i = 0; i < 120 && down < 0; i++) {
      stepGp(race, follow(race, 0))
      if (i > 6 && k.mode === 'ground') down = i
    }
    expect(down).toBeGreaterThan(0)
  })

  it('drives out of the pool without any pitch', () => {
    const { race, k } = swim(915, -5)
    for (let i = 0; i < 700 && k.wrapS < 1000; i++)
      stepGp(race, follow(race, 0))
    expect(k.wrapS).toBeGreaterThanOrEqual(1000)
    expect(k.inWater).toBe(false)
    expect(race.karts[0].resets).toBe(0)
  })

  it('rides a current faster than open water', () => {
    const c = track.currents[1]
    const run = (on: typeof track) => {
      const race = boot(on)
      const k = place(race, c.s0 + 1, c.lateral, 17)
      k.y = c.y - 0.6
      k.mode = 'swim'
      k.inWater = true
      let ticks = 0
      while (k.wrapS < c.s1 - 2 && ticks < 400) {
        stepGp(race, follow(race, 0))
        ticks++
      }
      return ticks
    }
    expect(run(track)).toBeLessThan(run(still) * 0.93)
  })
})

describe('GP split roads', () => {
  it('holds a kart on a raised lane and lets another pass below', () => {
    const deck = track.decks[0]
    const mid = (deck.lat0 + deck.lat1) / 2
    const s = 66
    const up = at(track, s, mid)
    expect(up.y - at(track, s, 0).y).toBeCloseTo(5, 0)
    expect(project(track, up.x, up.y, up.z, -1, 0).y).toBeCloseTo(up.y, 2)
    expect(project(track, up.x, up.y - 5, up.z, -1, 0).y).toBeLessThan(up.y - 4)
  })

  it('carries a kart over a train that is blocking the crossing', () => {
    const race = boot(track, { hazards: true })
    const active = () =>
      hazardPoseLap(track, race.tick, true, 1, 'rally').find(
        (h) => h.kind === 'train',
      )!.active
    while (!active()) stepGp(race, new Map())
    const deck = track.decks[0]
    const mid = (deck.lat0 + deck.lat1) / 2
    const k = place(race, 50, mid, 20)
    let crash = false
    for (let i = 0; i < 90; i++) {
      stepGp(race, new Map([[0, { ...GAS }]]))
      crash ||= saw(race, 'crash')
    }
    expect(crash).toBe(false)
    expect(k.wrapS).toBeGreaterThan(75)
  })

  it('steers a kart round the cedars instead of stopping it', () => {
    const race = boot()
    const k = place(race, 226, 0.4, 20)
    let slowest = 99
    for (let i = 0; i < 240 && k.wrapS < 296; i++) {
      const p = at(track, k.wrapS + 10, 0.4)
      const err = Math.atan2(p.x - k.x, -(p.z - k.z)) - k.yaw
      const steer = Math.max(-1, Math.min(1, Math.sin(err) * 2))
      stepGp(race, new Map([[0, { ...GAS, steer }]]))
      slowest = Math.min(slowest, Math.hypot(k.vx, k.vz))
    }
    expect(k.wrapS).toBeGreaterThan(290)
    expect(slowest).toBeGreaterThan(8)
  })
})

describe('GP hazards and power-ups together', () => {
  function give(race: Race, item: GpItemId, count = 1, seat = 0) {
    const k = race.gp!.karts[seat]
    k.item = item
    k.itemCount = count
    k.prevUse = 0
    return k
  }
  const use = (seat = 0) => new Map([[seat, { ...GAS, use: true }]])

  it('clears a rolling log with a hop but not without one', () => {
    const run = (hop: boolean) => {
      const race = boot(track, { hazards: true })
      const log = track.hazards.find((h) => h.kind === 'log')!
      const pose = () =>
        hazardPoseLap(track, race.tick, true, 1, 'rally').find(
          (h) => h.id === log.id,
        )!
      while (!(pose().active && Math.abs(pose().lateral) < 1))
        stepGp(race, new Map())
      const k = place(race, log.s - 2.4, pose().lateral + 0.8, 18)
      k.invulnTicks = 0
      if (hop) {
        k.mode = 'air'
        k.y += 0.3
        k.vy = 3
      }
      let crash = false
      let clear = false
      for (let i = 0; i < 14; i++) {
        stepGp(race, new Map([[0, { ...GAS }]]))
        crash ||= saw(race, 'crash')
        clear ||= saw(race, 'clear')
      }
      return { crash, clear }
    }
    expect(run(false)).toEqual({ crash: true, clear: false })
    expect(run(true)).toEqual({ crash: false, clear: true })
  })

  it('spends three mushrooms one press at a time', () => {
    const race = boot()
    const k = place(race, 1150, 0, 15)
    give(race, 'tripleMushroom', 3)
    for (const left of [2, 1, 0]) {
      stepGp(race, use())
      expect(k.itemCount).toBe(left)
      expect(k.boostTicks).toBeGreaterThan(30)
      stepGp(race, new Map([[0, GAS]]))
    }
    expect(k.item).toBeNull()
  })

  it('pops a bubble instead of spinning the kart', () => {
    const race = boot(track, {}, [0, 1])
    const k = place(race, 1150, 0, 15)
    place(race, 1138, 0, 15, 1)
    give(race, 'bubble')
    stepGp(race, use())
    expect(k.bubbleTicks).toBeGreaterThan(0)
    give(race, 'bouncer', 1, 1)
    stepGp(race, use(1))
    let popped = false
    for (let i = 0; i < 60; i++) {
      stepGp(race, new Map([[0, GAS]]))
      popped ||= saw(race, 'pop')
      expect(k.mode).not.toBe('spin')
    }
    expect(popped).toBe(true)
  })

  it('blasts shells and rivals with the horn', () => {
    const race = boot(track, {}, [0, 1])
    place(race, 1150, 0, 15)
    const rival = place(race, 1147, 3, 15, 1)
    give(race, 'bouncer', 1, 1)
    stepGp(race, use(1))
    expect(race.gp!.projectiles.some((p) => p.live)).toBe(true)
    const before = Math.hypot(rival.vx, rival.vz)
    give(race, 'horn')
    stepGp(race, use())
    expect(race.gp!.projectiles.some((p) => p.live)).toBe(false)
    expect(rival.shockTicks).toBeGreaterThan(0)
    expect(Math.hypot(rival.vx, rival.vz)).not.toBeCloseTo(before, 0)
  })

  it('keeps a shell on the road when the road climbs', () => {
    const race = boot(track)
    place(race, 440, 0, 15)
    give(race, 'bouncer')
    stepGp(race, use())
    for (let i = 0; i < 40; i++) stepGp(race, new Map([[0, GAS]]))
    const p = race.gp!.projectiles.find((q) => q.live)!
    const road = project(track, p.x, p.y, p.z, -1, 1)
    expect(p.y - road.y).toBeGreaterThan(0.1)
    expect(p.y - road.y).toBeLessThan(1)
  })
})

describe('GP drivers', () => {
  it('steer away from the side that a hazard is really on', () => {
    for (const side of [-1, 1]) {
      const cone = { id: 0, kind: 'pinecone', s: 1150 } as const
      const course = compileTrack({
        ...fallsCourse,
        hazards: [{ ...cone, periodTicks: 420, a: side, b: 0, c: 0 }],
      })
      const race = boot(course, { hazards: true }, [0, 1, 2, 3])
      const pose = () => hazardPoseLap(course, race.tick, true, 1, 'rally')[0]
      while (!(pose().active && pose().phase > 0.9)) stepGp(race, new Map())
      expect(pose().lateral).toBe(side)
      place(race, cone.s - 18, 0, 18)
      const away = gpBot(race, 0, 'hard').steer
      race.gp!.hazards = false
      const free = gpBot(race, 0, 'hard').steer
      expect(Math.sign(away - free)).toBe(-side)
    }
  })

  it('finish a race hands-off with steering help on', () => {
    const race = boot(track, {
      klass: 'picnic',
      hazards: true,
      assists: [true, false, false, false],
      autoGas: [true, false, false, false],
    })
    const idle = new Map([[0, { steer: 0, brake: false, gas: false }]])
    for (let i = 0; i < 60 * 300 && race.karts[0].finish === null; i++)
      stepGp(race, idle)
    expect(race.karts[0].finish).not.toBeNull()
    expect(race.karts[0].resets).toBe(0)
  })
})
