import { afterEach, describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import { fallsCourse } from '../packages/gp/courses/falls'
import { rollGpItem } from '../packages/gp/items'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { compactGpView } from '../packages/gp/view-codec'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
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
  return { steer: 0, brake: false, gas: false, drift: false, use: false }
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
  k.itemCount = 1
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
  it('allocates 28 box pickups and 56 coins', () => {
    const race = boot([0, 1, 2, 3])
    expect(race.gp!.boxes).toHaveLength(28)
    expect(race.gp!.coins).toHaveLength(56)
    expect(track.boxes).toHaveLength(7)
    const view = compactGpView(race)
    expect(view.boxes >>> 0).toBe(0x0fffffff)
  })

  it('grants an item on drive-through, cools 150 ticks, then respawns', () => {
    const race = boot([0])
    go(race)
    const row = track.boxes[0]
    place(race, 0, row.s - 3, row.lanes[1], 16)
    const k = kartOf(race, 0)
    const inputs = new Map<number, Input>([
      [0, { steer: 0, brake: false, gas: true, drift: false }],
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
    k.itemCount = 0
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
      [0, { steer: 0, brake: false, gas: true, drift: false }],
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
      [0, { steer: 0, brake: false, gas: true, drift: false }],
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

  it('never rolls jay, star or bolt for 1st place in 200 draws', () => {
    const race = boot([0, 1, 2, 3], {}, 7)
    go(race)
    place(race, 0, 80, 0, 0)
    place(race, 1, 40, 0, 0)
    place(race, 2, 20, 0, 0)
    place(race, 3, 10, 0, 0)
    const banned = new Set(['jay', 'star', 'bolt'])
    for (let i = 0; i < 200; i++) {
      const item = rollGpItem(race, 0, 8, 2, i)
      expect(banned.has(item)).toBe(false)
    }
  })

  it('lets 4th place roll catch-up items at least sometimes', () => {
    const race = boot([0, 1, 2, 3], {}, 11)
    go(race)
    place(race, 0, 10, 0, 0)
    place(race, 1, 20, 0, 0)
    place(race, 2, 30, 0, 0)
    place(race, 3, 80, 0, 0)
    const catchup = new Set(['jay', 'star', 'bolt', 'seeker', 'salmon'])
    let hits = 0
    for (let i = 0; i < 200; i++) {
      const item = rollGpItem(race, 3, 8, 2, i)
      if (catchup.has(item)) hits++
    }
    expect(hits).toBeGreaterThan(0)
  })

  it('lets a trailing peel or shell block a seeker', () => {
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

  it('reflects a bouncer off a wall and expires it after 7.5 s', () => {
    const race = boot([0])
    go(race)
    place(race, 0, 50, 8.5, 0)
    const k = kartOf(race, 0)
    give(k, 'bouncer')
    k.yaw = at(track, 50, 8.5).yaw + Math.PI / 2
    fire(race, 0)
    let bounced = false
    let live = 0
    const inputs = new Map<number, Input>([[0, rest()]])
    for (let i = 0; i < 460; i++) {
      stepGp(race, inputs)
      for (let e = 0; e < race.gp!.events.length; e++)
        if (race.gp!.events[e].kind === 'bounce') bounced = true
      live = 0
      for (let p = 0; p < race.gp!.projectiles.length; p++)
        if (race.gp!.projectiles[p].live) live++
    }
    expect(bounced).toBe(true)
    expect(live).toBe(0)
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

  it('ends a pie splat at 42 ticks', () => {
    const race = boot([0, 1])
    go(race)
    place(race, 0, 48, 0, 0)
    place(race, 1, 36, 0, 0)
    give(kartOf(race, 1), 'pie')
    fire(race, 1)
    const inputs = new Map<number, Input>([
      [0, rest()],
      [1, rest()],
    ])
    const victim = kartOf(race, 0)
    let hit = false
    for (let i = 0; i < 120; i++) {
      stepGp(race, inputs)
      if ((victim.pieTicks ?? 0) > 0) {
        hit = true
        break
      }
    }
    expect(hit).toBe(true)
    expect(victim.pieTicks).toBe(42)
    expect(victim.mode).not.toBe('spin')
    let n = 0
    while ((victim.pieTicks ?? 0) > 0 && n < 80) {
      stepGp(race, inputs)
      n++
    }
    expect(n).toBe(42)
    expect(victim.pieTicks ?? 0).toBe(0)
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
      [0, { steer: 0, brake: false, gas: true, drift: false }],
    ])
    for (let i = 0; i < 59; i++) stepGp(race, inputs)
    expect(k.boostTicks).toBeGreaterThan(0)
    stepGp(race, inputs)
    expect(k.boostTicks).toBe(0)
  })

  it('runs star and bolt for 450 ticks, star contact spins, shrink squashes', () => {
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

    const boltRace = boot([0, 1])
    go(boltRace)
    place(boltRace, 0, 40, -3, 0)
    place(boltRace, 1, 40, 3, 0)
    give(kartOf(boltRace, 1), 'bolt')
    fire(boltRace, 1)
    expect(kartOf(boltRace, 0).shrinkTicks).toBe(450)
    expect(kartOf(boltRace, 1).shrinkTicks).toBe(0)
    place(boltRace, 0, 40, 0, 0)
    place(boltRace, 1, 40, 0.4, 0)
    let squashed = false
    for (let i = 0; i < 20; i++) {
      stepGp(boltRace, bump)
      if (kartOf(boltRace, 0).mode === 'squash') squashed = true
    }
    expect(squashed).toBe(true)
    for (let i = 0; i < 430; i++) stepGp(boltRace, bump)
    expect(kartOf(boltRace, 0).shrinkTicks).toBe(0)
  })
})
