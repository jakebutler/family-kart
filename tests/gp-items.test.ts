import { afterEach, describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import { fallsCourse } from '../packages/gp/courses/falls'
import { rollGpItem } from '../packages/gp/items'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { compactGpView } from '../packages/gp/view-codec'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import { GP_ITEMS } from '../packages/gp/types'
import type { GpInit, GpItemId, GpKart } from '../packages/gp/types'
import type { Input } from '../packages/contracts'

const track = compileTrack(fallsCourse)

afterEach(() => {
  setGpTrack(null)
})

function initOf(partial: Partial<GpInit> = {}): GpInit {
  return {
    klass: 'rally',
    laps: 3,
    hazards: false,
    tune: defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [false, false, false, false],
    ...partial,
  }
}

function boot(seats: number[], init: Partial<GpInit> = {}, seed = 1) {
  setGpTrack(track)
  const race = createRace(seats, seed)
  initGp(race, track, initOf(init))
  return race
}

function go(race: ReturnType<typeof boot>) {
  const inputs = new Map<number, Input>()
  for (let i = 0; i < 180; i++) stepGp(race, inputs)
}

function kartOf(race: ReturnType<typeof boot>, seat: number) {
  return race.gp!.karts.find((c) => c.seat === seat)!
}

function place(
  race: ReturnType<typeof boot>,
  seat: number,
  s: number,
  lat: number,
  speed: number,
) {
  const p = at(track, s, lat)
  const k = kartOf(race, seat)
  k.x = p.x
  k.y = p.y
  k.z = p.z
  k.yaw = p.yaw
  k.vx = Math.sin(p.yaw) * speed
  k.vy = 0
  k.vz = -Math.cos(p.yaw) * speed
  k.mode = 'ground'
  k.wrapS = s
  k.prevS = s
  k.projI = p.i
  k.hitLevel = p.level
  k.lap = 1
  k.armed = 1
  k.groundedTicks = 12
  k.airTicks = 0
  k.hopTicks = 0
  const legacy = race.karts.find((c) => c.seat === seat)!
  legacy.next = 0
  legacy.s = s
}

function rest(): Input {
  return { steer: 0, brake: false, gas: false, use: false }
}

function stepN(
  race: ReturnType<typeof boot>,
  n: number,
  input: Input = rest(),
) {
  const inputs = new Map<number, Input>()
  for (let seat = 0; seat < race.karts.length; seat++)
    inputs.set(race.karts[seat].seat, input)
  for (let i = 0; i < n; i++) stepGp(race, inputs)
}

function give(k: GpKart, item: GpItemId) {
  k.item = item
  k.rouletteTicks = 0
  k.trail = false
}

function fire(
  race: ReturnType<typeof boot>,
  seat: number,
  extra: Partial<Input> = {},
) {
  const inputs = new Map<number, Input>()
  for (let i = 0; i < race.karts.length; i++)
    inputs.set(race.karts[i].seat, rest())
  inputs.set(seat, { ...rest(), gas: true, use: true, ...extra })
  stepGp(race, inputs)
  inputs.set(seat, {
    ...rest(),
    gas: true,
    use: false,
    ...extra,
    brake: extra.brake ?? false,
  })
  return inputs
}

describe('GP items', () => {
  it('allocates 36 box pickups and 81 coins', () => {
    const race = boot([0, 1, 2, 3])
    expect(race.gp!.boxes).toHaveLength(36)
    expect(race.gp!.coins).toHaveLength(81)
    expect(track.boxes).toHaveLength(9)
    // The first 32 in one number, and the other four in a second.
    const view = compactGpView(race)
    expect(view.boxes >>> 0).toBe(0xffffffff)
    expect(view.boxChunks!.map((v) => v >>> 0)).toEqual([0xffffffff, 0xf])
  })

  it('grants an item on drive-through, cools 150 ticks, then respawns', () => {
    const race = boot([0])
    go(race)
    const row = track.boxes[0]
    place(race, 0, row.s - 3, row.lanes[1], 16)
    const k = kartOf(race, 0)
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true }],
    ])
    let picked = false
    for (let i = 0; i < 40; i++) {
      stepGp(race, inputs)
      if (race.gp!.boxes[1].cool > 0) {
        picked = true
        break
      }
    }
    expect(picked).toBe(true)
    expect(race.gp!.boxes[1].cool).toBe(150)
    expect(k.item).not.toBeNull()
    expect(k.rouletteTicks).toBe(84)
    k.item = null
    k.rouletteTicks = 0
    for (let i = 0; i < 149; i++) stepGp(race, inputs)
    expect(race.gp!.boxes[1].cool).toBe(1)
    stepGp(race, inputs)
    expect(race.gp!.boxes[1].cool).toBe(0)
  })

  it('breaks a box without granting when the slot is full', () => {
    const race = boot([0])
    go(race)
    const row = track.boxes[0]
    place(race, 0, row.s - 3, row.lanes[1], 16)
    const k = kartOf(race, 0)
    give(k, 'peel')
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true }],
    ])
    for (let i = 0; i < 40; i++) stepGp(race, inputs)
    expect(race.gp!.boxes[1].cool).toBeGreaterThan(0)
    expect(k.item).toBe('peel')
    expect(k.rouletteTicks).toBe(0)
  })

  it('caps held coins at 10 and respawns pickups', () => {
    const race = boot([0])
    go(race)
    const k = kartOf(race, 0)
    k.coins = 9
    const coin = track.coins[0]
    place(race, 0, coin.s - 2.5, coin.lateral, 14)
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true }],
    ])
    for (let i = 0; i < 30; i++) stepGp(race, inputs)
    expect(k.coins).toBe(10)
    expect(race.gp!.coins[0].cool).toBeGreaterThan(0)
    k.coins = 10
    const coin2 = track.coins[1]
    race.gp!.coins[1].cool = 0
    place(race, 0, coin2.s - 2.5, coin2.lateral, 14)
    for (let i = 0; i < 30; i++) stepGp(race, inputs)
    expect(k.coins).toBe(10)
  })

  it('never rolls a catch-up item for 1st place in 200 draws', () => {
    const race = boot([0, 1, 2, 3], {}, 7)
    go(race)
    place(race, 0, 80, 0, 0)
    place(race, 1, 40, 0, 0)
    place(race, 2, 20, 0, 0)
    place(race, 3, 10, 0, 0)
    const banned = new Set(['jay', 'star', 'seeker', 'salmon'])
    for (let i = 0; i < 200; i++) {
      const item = rollGpItem(race, 0, 8, 2, i)
      expect(banned.has(item)).toBe(false)
    }
  })

  it('lets 4th place roll catch-up items most of the time', () => {
    const race = boot([0, 1, 2, 3], {}, 11)
    go(race)
    place(race, 0, 80, 0, 0)
    place(race, 1, 40, 0, 0)
    place(race, 2, 20, 0, 0)
    place(race, 3, 10, 0, 0)
    const catchup = new Set(['jay', 'star', 'seeker', 'salmon'])
    let hits = 0
    for (let i = 0; i < 200; i++) {
      const item = rollGpItem(race, 3, 8, 2, i)
      if (catchup.has(item)) hits++
    }
    expect(hits).toBeGreaterThan(100)
  })

  it('lets a trailing peel block a seeker', () => {
    const race = boot([0, 1])
    go(race)
    place(race, 0, 40, 0, 0)
    place(race, 1, 18, 0, 0)
    const lead = kartOf(race, 0)
    const chase = kartOf(race, 1)
    give(lead, 'peel')
    give(chase, 'seeker')
    const hold = new Map<number, Input>([
      [0, { ...rest(), itemHold: true }],
      [1, rest()],
    ])
    stepGp(race, hold)
    expect(lead.trail).toBe(true)
    fire(race, 1)
    let blocked = false
    for (let i = 0; i < 180; i++) {
      stepGp(race, hold)
      if (lead.mode !== 'spin' && lead.item == null && !lead.trail) {
        blocked = true
        break
      }
    }
    expect(blocked).toBe(true)
    expect(lead.mode).not.toBe('spin')
  })

  it('lets a seeker reach and spin the kart ahead on a straight', () => {
    const race = boot([0, 1])
    go(race)
    place(race, 0, 70, 0, 0)
    place(race, 1, 40, 0, 0)
    give(kartOf(race, 1), 'seeker')
    fire(race, 1)
    const inputs = new Map<number, Input>([
      [0, rest()],
      [1, rest()],
    ])
    let spun = false
    for (let i = 0; i < 180; i++) {
      stepGp(race, inputs)
      if (kartOf(race, 0).mode === 'spin') {
        spun = true
        break
      }
    }
    expect(spun).toBe(true)
  })

  it('lets jay hit the leader', () => {
    const race = boot([0, 1])
    go(race)
    place(race, 0, 90, 0, 0)
    place(race, 1, 30, 0, 0)
    give(kartOf(race, 1), 'jay')
    fire(race, 1)
    const inputs = new Map<number, Input>([
      [0, rest()],
      [1, rest()],
    ])
    let spun = false
    for (let i = 0; i < 400; i++) {
      stepGp(race, inputs)
      if (kartOf(race, 0).mode === 'spin') {
        spun = true
        break
      }
    }
    expect(spun).toBe(true)
  })

  it('boosts with a mushroom for 1.00 s', () => {
    const race = boot([0])
    go(race)
    place(race, 0, 40, 0, 12)
    const k = kartOf(race, 0)
    give(k, 'mushroom')
    fire(race, 0)
    expect(k.boostTicks).toBe(60)
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true }],
    ])
    for (let i = 0; i < 59; i++) stepGp(race, inputs)
    expect(k.boostTicks).toBeGreaterThan(0)
    stepGp(race, inputs)
    expect(k.boostTicks).toBe(0)
  })

  it('runs a star for 450 ticks and spins whoever it touches', () => {
    const starRace = boot([0, 1])
    go(starRace)
    place(starRace, 0, 40, 0, 0)
    place(starRace, 1, 40, 0.6, 0)
    give(kartOf(starRace, 0), 'star')
    fire(starRace, 0)
    expect(kartOf(starRace, 0).starTicks).toBe(450)
    expect(kartOf(starRace, 1).mode).toBe('spin')
    const bump = new Map<number, Input>([
      [0, rest()],
      [1, rest()],
    ])
    for (let i = 0; i < 449; i++) stepGp(starRace, bump)
    expect(kartOf(starRace, 0).starTicks).toBe(1)
    stepGp(starRace, bump)
    expect(kartOf(starRace, 0).starTicks).toBe(0)
  })

  it('names who hit whom, and with what', () => {
    const race = boot([0, 1])
    go(race)
    place(race, 0, 70, 0, 0)
    place(race, 1, 40, 0, 0)
    give(kartOf(race, 1), 'seeker')
    fire(race, 1)
    for (let i = 0; i < 180; i++) {
      stepN(race, 1)
      const hit = race.gp!.events.find((e) => e.kind === 'struck')
      if (!hit) continue
      expect(hit).toMatchObject({
        seat: 0,
        a: 1,
        b: GP_ITEMS.indexOf('seeker'),
      })
      return
    }
    throw new Error('the seeker never hit')
  })

  it('gives every place a full table with the leader kept off the big items', () => {
    const race = boot([0, 1, 2, 3], {}, 5)
    go(race)
    for (let seat = 0; seat < 4; seat++) place(race, seat, 80 - seat * 15, 0, 0)
    const seen = new Set<string>()
    for (let seat = 0; seat < 4; seat++)
      for (let i = 0; i < 300; i++) seen.add(rollGpItem(race, seat, 8, 2, i))
    // The bouncer belongs to battles alone, wherever somebody drives.
    const ordinary = GP_ITEMS.filter((item) => item !== 'bouncer')
    expect([...seen].sort()).toEqual([...ordinary].sort())
  })
  it('never rolls a bouncer in a race, first or last, near or far', () => {
    const race = boot([0, 1, 2, 3], {}, 11)
    go(race)
    for (const gap of [2, 15, 60, 150]) {
      for (let seat = 0; seat < 4; seat++)
        place(race, seat, 500 - seat * gap, 0, 0)
      for (let seat = 0; seat < 4; seat++)
        for (let i = 0; i < 400; i++)
          expect(rollGpItem(race, seat, 8, 2, i)).not.toBe('bouncer')
    }
  })
})
