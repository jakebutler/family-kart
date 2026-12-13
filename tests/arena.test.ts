import { describe, it, expect } from 'vitest'
import type { Input } from '../packages/contracts'
import { createRace } from '../packages/sim'
import {
  ARENA,
  OBSTACLES,
  PADS,
  SPAWNS,
  initArena,
  arenaBot,
  arenaOrder,
  arenaWinners,
  retireArena,
  stepArena,
  type ArenaEffect,
} from '../packages/sim/arena'

function game(seats = [0, 1], seed = 1) {
  return initArena(createRace(seats, seed))
}
type Game = ReturnType<typeof game>
const coast: Input = { steer: 0, brake: false }
const brake: Input = { steer: 0, brake: true }
const use: Input = { ...coast, use: true }
const stop = new Map([0, 1, 2, 3].map((i) => [i, brake]))
function step(r: Game, n = 1, a: Input = brake, b: Input = brake) {
  const commands = new Map(stop)
  commands.set(0, a)
  commands.set(1, b)
  for (let i = 0; i < n; i++) stepArena(r, commands)
}
function contact(
  r: Game,
  owner: number,
  target: number,
  kind: ArenaEffect['kind'] = 'Bubble',
) {
  const a = r.arena,
    d = a.drivers[target]
  a.effects.push({
    id: a.nextId++,
    owner,
    kind,
    x: d.x,
    z: d.z,
    yaw: d.yaw,
    age: kind === 'Bubble' ? 0 : 30,
  })
}

describe('Arena movement', () => {
  it('starts with four inward-facing karts, each able to reach an unblocked pad', () => {
    const r = game([0, 1, 2, 3])
    expect(r.deadline).toBe(120000)
    for (const k of r.karts) {
      const d = r.arena.drivers[k.seat]
      expect(d).toMatchObject({ ...SPAWNS[k.seat], balloons: 3, held: null })
      expect(
        PADS.every((p) => Math.hypot(d.x - p.x, d.z - p.z) > ARENA.padRadius),
      ).toBe(true)
    }
    for (let i = 0; i < 100; i++) stepArena(r, new Map())
    for (const k of r.karts) {
      expect(k.v).toBe(11)
      expect(k.next).toBe(-1)
      expect(k.gift.gates).toEqual([])
      expect(r.arena.drivers[k.seat].held).toBe('Bubble')
    }
  })
  it('offers at least two clear approaches to different pads from every spawn', () => {
    for (const p of SPAWNS) {
      const routes = PADS.filter((q) =>
        OBSTACLES.every((o) => {
          const x = q.x - p.x,
            z = q.z - p.z
          const t = Math.max(
            0,
            Math.min(1, ((o.x - p.x) * x + (o.z - p.z) * z) / (x * x + z * z)),
          )
          return (
            Math.hypot(p.x + x * t - o.x, p.z + z * t - o.z) >
            o.r + ARENA.kartRadius
          )
        }),
      )
      expect(routes.length).toBeGreaterThanOrEqual(2)
    }
  })
  it('allows a braked kart to pivot without moving or using its item', () => {
    const r = game(),
      d = r.arena.drivers[0]
    d.held = 'Bubble'
    step(r, 30, { steer: 1, brake: true, use: true })
    expect(d.x).toBe(SPAWNS[0].x)
    expect(d.z).toBe(SPAWNS[0].z)
    expect(d.yaw).not.toBe(SPAWNS[0].yaw)
    expect(d.held).toBe('Bubble')
    expect(r.arena.effects).toEqual([])
  })
  it('slides at the fence, blocks obstacles, then recovers to a free spawn after exactly 180 trapped ticks', () => {
    const r = game(),
      k = r.karts[0],
      d = r.arena.drivers[0]
    Object.assign(d, { x: 0, z: 0, yaw: Math.PI / 2, balloons: 2 })
    k.v = 11
    while (k.edgeTicks === 0 && r.tick < 90) step(r, 1, coast)
    expect(k.edgeTicks).toBe(1)
    expect(d.x).toBeCloseTo(13 - 3.2 - 1)
    step(r, 178, coast)
    expect(k.resets).toBe(0)
    step(r, 1, coast)
    expect(k.resets).toBe(1)
    expect(d).toMatchObject({
      ...SPAWNS[0],
      balloons: 2,
      held: null,
      protection: 120,
    })
    expect(r.arena.pads.every((n) => !n)).toBe(true)
    Object.assign(d, { x: 34.9, z: 4, yaw: Math.PI / 3 })
    k.v = 11
    step(r, 6, coast)
    expect(d.x).toBe(35)
    expect(d.z).toBeLessThan(4)
    expect(k.edgeTicks).toBe(0)
  })
})

describe('Shared arena pickups', () => {
  function approach(r: Game, seat: number, dx: number) {
    const p = PADS[0]
    Object.assign(r.arena.drivers[seat], {
      x: p.x - dx,
      z: p.z,
      yaw: Math.PI / 2,
    })
    r.karts.find((k) => k.seat === seat)!.v = 11
  }
  it('arbitrates by entry time then seat independent of roster order', () => {
    for (const order of [
      [1, 0],
      [0, 1],
    ])
      for (const gap of [2, 2.05]) {
        const r = game(order)
        approach(r, 0, gap)
        approach(r, 1, 2)
        step(r, 1, coast, coast)
        const owner = gap === 2 ? 0 : 1
        expect(r.arena.drivers[owner].held).toBe('Bubble')
        expect(r.arena.drivers[1 - owner].held).toBeNull()
        expect(r.arena.pads[0]).toBe(300)
      }
  })
  it('requires exit and re-entry, even after cooldown or emptying a full inventory', () => {
    const r = game()
    const d = r.arena.drivers[0]
    approach(r, 0, 2)
    d.held = 'Shield'
    step(r, 1, coast)
    expect(d.held).toBe('Shield')
    expect(r.arena.pads[0]).toBe(0)
    d.held = null
    step(r, 1, coast)
    expect(d.held).toBeNull()
    approach(r, 0, 2)
    step(r, 1, coast)
    expect(d.held).toBe('Bubble')
    d.held = null
    r.karts[0].v = 0
    step(r, 299)
    expect(r.arena.pads[0]).toBe(1)
    step(r, 1)
    expect(r.arena.pads[0]).toBe(0)
    expect(d.held).toBeNull()
    approach(r, 0, 2)
    step(r, 1, coast)
    expect(d.held).toBe('Shield')
    expect(d.grants).toBe(2)
  })
})
describe('Arena contacts and simultaneous resolution', () => {
  it('aims at the closest visible opponent and moves only on the tick after A', () => {
    const r = game([0, 1, 2]),
      a = r.arena,
      d = a.drivers
    Object.assign(d[0], { x: 0, z: 0, yaw: 0, held: 'Bubble' })
    Object.assign(d[1], { x: 0, z: -11 })
    Object.assign(d[2], { x: 2, z: -8 })
    step(r)
    expect(d[0].aim).toBe(2)
    step(r, 1, use)
    const e = a.effects[0]
    expect(e).toMatchObject({ owner: 0, x: d[0].x, z: d[0].z, age: 0 })
    expect(e.yaw).toBeCloseTo(Math.atan2(2, d[0].z + 8))
    step(r)
    expect(Math.hypot(d[0].x - e.x, d[0].z - e.z)).toBeCloseTo(16 / 60)
    step(r, 40)
    expect(d[2].balloons).toBe(2)
    expect(d[1].balloons).toBe(3)
    expect(d[0].balloons).toBe(3)
    expect(a.effects).toEqual([])
  })
  it('blocks targeting and bubble contact through an obstacle and removes bubbles at the rounded fence', () => {
    const r = game(),
      a = r.arena,
      d = a.drivers
    Object.assign(d[0], { x: 7, z: 0, yaw: Math.PI / 2, held: 'Bubble' })
    Object.assign(d[1], { x: 19, z: 0 })
    step(r)
    expect(d[0].aim).toBeNull()
    step(r, 1, use)
    step(r, 15)
    expect(a.effects).toEqual([])
    expect(d[1].balloons).toBe(3)
    Object.assign(d[0], {
      x: 32,
      z: 20,
      yaw: (3 * Math.PI) / 4,
      held: 'Bubble',
    })
    step(r, 1, use)
    step(r, 10)
    expect(a.effects).toEqual([])
  })
  it('drops one ribbon per driver, waits 30 full ticks, exempts its owner, and expires it after 300 ticks', () => {
    const r = game(),
      a = r.arena,
      d = a.drivers
    d[0].held = 'Ribbon'
    step(r, 1, use)
    const first = a.effects[0].id
    d[0].held = 'Ribbon'
    step(r, 1, use)
    expect(a.effects).toHaveLength(1)
    const ribbon = a.effects[0]
    expect(ribbon.id).toBeGreaterThan(first)
    Object.assign(d[1], { x: ribbon.x, z: ribbon.z })
    step(r, 30)
    expect(d[1].balloons).toBe(3)
    step(r, 1)
    expect(d[1].balloons).toBe(2)
    expect(d[0].balloons).toBe(3)
    expect(a.effects).toEqual([])
    d[0].held = 'Ribbon'
    Object.assign(d[1], SPAWNS[1])
    step(r, 1, use)
    step(r, 299)
    expect(a.effects).toHaveLength(1)
    step(r)
    expect(a.effects).toEqual([])
  })
  it('expires unused bubbles and shields, resolves contacts before A and protects exactly 120 later ticks', () => {
    const r = game(),
      a = r.arena,
      d = a.drivers[0]
    Object.assign(d, { x: 0, z: 18, yaw: 0, held: 'Bubble' })
    step(r, 1, use)
    step(r, 89)
    expect(a.effects).toHaveLength(1)
    step(r)
    expect(a.effects).toHaveLength(0)
    d.held = 'Shield'
    contact(r, 1, 0)
    step(r, 1, use)
    expect(d).toMatchObject({ balloons: 2, protection: 120, shield: 240 })
    step(r, 119)
    contact(r, 1, 0)
    step(r)
    expect(d).toMatchObject({ balloons: 2, protection: 0, shield: 120 })
    expect(a.effects).toEqual([])
    contact(r, 1, 0)
    contact(r, 1, 0, 'Ribbon')
    step(r)
    expect(d).toMatchObject({ balloons: 2, protection: 120, shield: 0 })
    d.held = 'Shield'
    step(r, 1, use)
    step(r, 239)
    expect(d.shield).toBe(1)
    step(r)
    expect(d.shield).toBe(0)
  })
  it('limits simultaneous contacts to one loss and allows a final draw from the pre-hit actors', () => {
    for (const seats of [
      [0, 1],
      [1, 0],
    ]) {
      const r = game(seats),
        a = r.arena
      contact(r, 0, 1)
      contact(r, 0, 1, 'Ribbon')
      step(r)
      expect(a.drivers[1].balloons).toBe(2)
      expect(a.effects).toEqual([])
      for (const d of Object.values(a.drivers))
        Object.assign(d, { balloons: 1, protection: 0, held: 'Shield' })
      contact(r, 0, 1)
      contact(r, 1, 0)
      step(r, 1, use, use)
      expect(r.done).toBe(true)
      expect(arenaWinners(r)).toEqual([0, 1])
      expect(r.karts.every((k) => k.retired)).toBe(true)
      expect(
        Object.values(a.drivers).every(
          (d) => d.held === null && d.balloons === 0,
        ),
      ).toBe(true)
    }
  })
})

describe('Arena match rules and controller', () => {
  it('honors a paused disconnect, clears withdrawn effects and never promotes an empty roster', () => {
    const r = game([0, 1, 2])
    contact(r, 2, 0)
    const paused = structuredClone(r)
    arenaBot(r, r.karts[0], 'normal')
    expect(r).toEqual(paused)
    retireArena(r, 2)
    expect(r.arena.effects).toEqual([])
    retireArena(r, 1)
    step(r)
    expect(arenaWinners(r)).toEqual([0])
    expect(arenaOrder(r)[0].seat).toBe(0)
    expect(r.tick).toBe(0)
    const empty = game()
    retireArena(empty, 0)
    retireArena(empty, 1)
    step(empty)
    expect(empty.done).toBe(true)
    expect(arenaWinners(empty)).toEqual([])
  })
  it('resolves final tick contacts, shares the lead on time, freezes when done, and resets a rematch completely', () => {
    const r = game([0, 1, 2])
    r.tick = 7199
    r.arena.pads[0] = 58
    contact(r, 0, 1)
    step(r)
    expect(r.tick).toBe(7200)
    expect(arenaWinners(r)).toEqual([0, 2])
    const final = structuredClone(r)
    step(r, 10, use, use)
    expect(r).toEqual(final)
    initArena(r)
    expect(r).toEqual(game([0, 1, 2]))
  })
  it('replays emitted bot controls from a JSON snapshot without navigation state', () => {
    const r = game([0, 1, 2, 3], 55)
    const inputs = new Map<number, Input>()
    let replay: Game | undefined
    for (let i = 0; i < 720; i++) {
      if (i === 123) replay = JSON.parse(JSON.stringify(r))
      for (const k of r.karts) inputs.set(k.seat, arenaBot(r, k, 'normal'))
      stepArena(r, inputs)
      if (replay) stepArena(replay, inputs)
    }
    expect(replay).toEqual(r)
  })
  it('runs 100 seeded matches through the human input contract within geometry, frame and clock limits', () => {
    let largest = 0,
      resets = 0,
      blocked = 0,
      finished = 0
    const skills = ['easy', 'normal', 'hard'] as const
    for (let seed = 1; seed <= 100; seed++) {
      const roster =
        seed % 4 === 0 ? [0, 1] : seed % 4 === 1 ? [0, 1, 2] : [0, 1, 2, 3]
      const r = game(roster, seed),
        inputs = new Map<number, Input>()
      while (!r.done && r.tick < 7201) {
        for (const k of r.karts) {
          const command = arenaBot(r, k, skills[(seed + k.seat) % 3])
          if (
            !(Math.abs(command.steer) <= 1) ||
            typeof command.brake !== 'boolean' ||
            (command.use && command.brake)
          )
            throw Error('Invalid command, seed ' + seed)
          inputs.set(k.seat, command)
        }
        stepArena(r, inputs)
        for (const d of Object.values(r.arena.drivers)) {
          const fence = Math.hypot(
            Math.max(0, Math.abs(d.x) - 28),
            Math.max(0, Math.abs(d.z) - 16),
          )
          if (
            !(fence <= 7.000001) ||
            OBSTACLES.some(
              (o) =>
                Math.hypot(d.x - o.x, d.z - o.z) <
                o.r + ARENA.kartRadius - 0.000001,
            )
          )
            throw Error('Invalid pose, seed ' + seed)
        }
        if (r.tick % 60 === 0)
          largest = Math.max(
            largest,
            JSON.stringify({ t: 'view', epoch: 3, race: r }).length,
          )
      }
      if (r.done && r.tick <= 7200 && r.arena.winners.length) finished++
      resets += r.karts.reduce((n, k) => n + k.resets, 0)
      if (Object.values(r.arena.drivers).some((d) => !d.grants)) blocked++
    }
    expect(finished).toBe(100)
    expect(blocked).toBe(0)
    expect(resets).toBeLessThan(10)
    expect(largest).toBeLessThan(8192)
  }, 30000)
})
