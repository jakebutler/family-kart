import { describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import {
  ARENA,
  OBSTACLES,
  initArena,
  stepArena,
  type ArenaEffect,
} from '../packages/sim/arena'
import type { Input } from '../packages/contracts'

const start = (seats = [0, 1, 2, 3]) => initArena(createRace(seats, 37))
type Game = ReturnType<typeof start>
const wait = { steer: 0, brake: true }
const drive = { steer: 0, brake: false }
const use = { ...drive, use: true }
const right = Math.PI / 2
function frame(r: Game, a: Input = wait, b: Input = wait) {
  stepArena(
    r,
    new Map([
      [0, a],
      [1, b],
      [2, wait],
      [3, wait],
    ]),
  )
}
function place(r: Game, seat: number, x: number, z: number, yaw = 0, v = 0) {
  Object.assign(r.arena.drivers[seat], { x, z, yaw })
  r.karts.find((k) => k.seat === seat)!.v = v
  return r.arena.drivers[seat]
}
function bubble(r: Game, x = 0, z = 0, owner = 0, yaw = right) {
  const effect: ArenaEffect = {
    kind: 'Bubble',
    x,
    z,
    yaw,
    owner,
    id: r.arena.nextId++,
    age: 0,
  }
  r.arena.effects.push(effect)
  return effect
}

describe('Swept projectile contacts', () => {
  it('catches a moving glancing hit when both frame endpoints are clear', () => {
    const r = start(),
      radius = ARENA.kartRadius + ARENA.bubbleRadius
    const x = (16 + 11) / 120,
      z = radius - 0.001
    const d = place(r, 1, x, z, -right, 11)
    expect(Math.hypot(x, z)).toBeGreaterThan(radius)
    bubble(r)
    frame(r, wait, drive)
    expect(Math.hypot(d.x - 16 / 60, d.z)).toBeGreaterThan(radius)
    expect(d.balloons).toBe(2)
    expect(r.arena.contacts[0]).toMatchObject({
      kind: 'pop',
      owner: 0,
      target: 1,
      tick: 1,
      item: 'Bubble',
    })
  })
  it('accepts exact tangency and rejects a one-millimeter near miss', () => {
    for (const gap of [0, 0.001]) {
      const r = start()
      const target = place(r, 1, 0.13, 1.65 + gap)
      bubble(r)
      frame(r)
      expect(target.balloons).toBe(gap ? 3 : 2)
      expect(r.arena.effects.length).toBe(gap ? 1 : 0)
      if (!gap) expect(r.arena.contacts[0].x).toBeCloseTo(0.13, 6)
    }
  })
  it('resolves two potential hits by entry time regardless of player order', () => {
    for (const order of [
      [0, 1, 2],
      [2, 1, 0],
    ]) {
      const r = start(order)
      // The two discs do not touch each other, but their combined bubble
      // radii both intersect this segment.
      const late = place(r, 1, 1.4, 1.1),
        early = place(r, 2, 1.3, -1.1)
      bubble(r)
      frame(r)
      expect(early.balloons).toBe(2)
      expect(late.balloons).toBe(3)
      expect(r.arena.effects).toHaveLength(0)
    }
  })
  it('orders a pylon and a glancing hit even inside one tick', () => {
    for (const contactFirst of [true, false]) {
      const r = start(),
        q = place(r, 1, contactFirst ? 14.5 : 14.6, 4)
      bubble(r, 12.8, 3.849)
      frame(r)
      expect(r.arena.contacts[0].kind).toBe(contactFirst ? 'pop' : 'wall')
      expect(q.balloons).toBe(contactFirst ? 2 : 3)
      if (!contactFirst)
        expect(Math.hypot(r.arena.contacts[0].x - 13, 3.849)).toBeCloseTo(
          3.85,
          7,
        )
    }
  })
  it('places the wall burst on the rounded fence, never at the overshot endpoint', () => {
    const r = start()
    bubble(r, 33.1, 21.1, 0, Math.PI * 0.75)
    frame(r)
    const hit = r.arena.contacts[0]
    expect(hit).toMatchObject({ kind: 'wall', owner: 0, target: null })
    expect(Math.hypot(hit.x - 28, hit.z - 16)).toBeCloseTo(
      8 - ARENA.bubbleRadius,
      8,
    )
  })
  it('pops opposing bubbles once at their actual meeting point', () => {
    const r = start()
    bubble(r, -0.75, 0, 0)
    bubble(r, 0.75, 0, 1, -right)
    frame(r)
    expect(r.arena.effects).toEqual([])
    expect(r.arena.contacts).toHaveLength(1)
    expect(r.arena.contacts[0]).toMatchObject({
      kind: 'clash',
      owner: 0,
      target: 1,
    })
    expect(r.arena.contacts[0].z).toBeCloseTo(0, 10)
    expect(r.arena.contacts[0].x).toBeCloseTo(0)
    expect(Object.values(r.arena.drivers).every((d) => d.balloons === 3)).toBe(
      true,
    )
  })
  it('prevents an earlier wall hit from cancelling a later bubble', () => {
    for (const reverse of [true, false]) {
      const r = start()
      bubble(r, 12.8, 3.849)
      const second = bubble(r, 14.45, 3.849, 1, -right)
      if (reverse) r.arena.effects.reverse()
      frame(r)
      expect(r.arena.contacts.map((c) => c.kind)).toEqual(['wall'])
      expect(r.arena.effects).toEqual([second])
      expect(second.age).toBe(1)
    }
  })
  it('applies only one shield or balloon loss per tick and records the glancing hit', () => {
    for (const shield of [0, 20]) {
      const r = start(),
        q = place(r, 1, 0, 0)
      q.shield = shield
      q.shieldId = shield ? 45 : null
      bubble(r, -1.7)
      bubble(r, -1.8)
      frame(r)
      expect(r.arena.contacts.map((c) => c.kind)).toEqual([
        shield ? 'shield' : 'pop',
        'glance',
      ])
      expect(q.balloons).toBe(shield ? 3 : 2)
      expect(q.shield).toBe(0)
      expect(q.shieldId).toBe(null)
      expect(q.protection).toBe(120)
      bubble(r)
      frame(r)
      expect(q.protection).toBe(119)
      expect(r.arena.contacts.at(-1)?.kind).toBe('glance')
    }
  })
  it('ignores the owner and only triggers a ribbon after arming', () => {
    const r = start()
    const owner = place(r, 0, 0, 0),
      q = place(r, 1, 4, 0)
    bubble(r)
    Object.assign(bubble(r, 4, 0), { kind: 'Ribbon', age: 29 })
    frame(r)
    expect(q.balloons).toBe(3)
    expect(owner.balloons).toBe(3)
    frame(r)
    expect(r.arena.contacts[0]).toMatchObject({
      kind: 'pop',
      item: 'Ribbon',
      target: 1,
    })
    expect(r.arena.effects).toHaveLength(1)
  })
})

describe('Readable aim assist', () => {
  it('uses a bounded lead based on motion and never homes after the launch', () => {
    const r = start()
    place(r, 0, 0, 0).held = 'Bubble'
    const q = place(r, 1, 0, -8, right, 11)
    frame(r, use, drive)
    const e = r.arena.effects[0],
      direct = Math.atan2(q.x, e.z - q.z)
    expect(e.yaw).toBeGreaterThan(direct)
    expect(e.yaw - direct).toBeLessThanOrEqual(Math.PI / 15 + 1e-9)
    const saved = e.yaw
    q.yaw = -right
    for (let i = 0; i < 10; i++) frame(r, wait, drive)
    expect(e.yaw).toBe(saved)
    expect(e.x).toBeCloseTo((Math.sin(saved) * 16) / 6)
  })
  it('keeps motion lead inside the cone and skips a currently protected driver', () => {
    const r = start(),
      d = place(r, 0, 0, 0)
    d.held = 'Bubble'
    const protectedDriver = place(r, 2, -0.3, -4)
    protectedDriver.protection = 120
    place(r, 1, 4.3, -8, right, 11)
    frame(r, use, drive)
    expect(r.arena.effects[0].yaw).toBeCloseTo(Math.PI / 6)
  })
  it('keeps a visible lock through a near tie then switches to a clearly nearer kart', () => {
    const r = start(),
      d = place(r, 0, 0, 0)
    d.held = 'Bubble'
    place(r, 1, -2, -7)
    const q = place(r, 2, 2, -8)
    frame(r)
    expect(d.aim).toBe(1)
    q.z = -6.9
    frame(r)
    expect(d.aim).toBe(1)
    q.z = -5.6
    frame(r)
    expect(d.aim).toBe(2)
  })
})
describe('Soft bumper response', () => {
  it('separates head-on karts without swapping identities, popping balloons or pinning steering', () => {
    const r = start()
    const p = place(r, 0, -1.05, 0, right, 11),
      q = place(r, 1, 1.05, 0, -right, 11)
    frame(r, drive, drive)
    expect(r.arena.contacts[0].kind).toBe('bump')
    expect(r.karts[0].v).toBeCloseTo(r.karts[1].v)
    expect(r.karts[0].v).toBeLessThan(11)
    for (let i = 0; i < 45; i++) {
      frame(r, drive, drive)
      expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(1.999)
    }
    expect(p.x).toBeGreaterThan(q.x)
    expect(p.balloons + q.balloons).toBe(6)
  })
  it('keeps both bumpers on the playable side of a fence or prop and debounces sustained scrapes', () => {
    for (const x of [35, 8.8]) {
      const r = start()
      const p = place(r, 0, x - 2.02, 0, right, 11),
        q = place(r, 1, x, 0, right, 11)
      for (let i = 0; i < 12; i++) {
        frame(r, drive, drive)
        expect(q.x).toBeLessThanOrEqual(x + 1e-8)
        expect(q.x - p.x).toBeGreaterThan(1.998)
        expect(
          OBSTACLES.every(
            (c) => Math.hypot(q.x - c.x, q.z - c.z) >= c.r + 1 - 1e-8,
          ),
        ).toBe(true)
      }
      expect(r.arena.contacts.filter((c) => c.kind === 'scrape')).toHaveLength(
        1,
      )
    }
  })
  it('bounds the event list and replays identically through JSON round trips', () => {
    const r = start()
    for (let i = 0; i < 12; i++) bubble(r, 35.3, 0, 0)
    frame(r)
    expect(r.arena.contacts).toHaveLength(8)
    expect(r.arena.contacts.every((c, i, a) => !i || c.id > a[i - 1].id)).toBe(
      true,
    )
    const copy = JSON.parse(JSON.stringify(r))
    for (let i = 0; i < 24; i++) {
      frame(r)
      frame(copy)
    }
    expect(copy).toEqual(r)
    expect(r.arena.contacts).toHaveLength(0)
    expect(JSON.stringify(r).length).toBeLessThan(8192)
  })
})

describe('Contact solver audit', () => {
  it('matches independent closest-approach distances across 512 moving near misses and hits', () => {
    let hitCount = 0
    for (let i = 1; i <= 512; i++) {
      const r = start([0, 1])
      const heading = i * 2.399963,
        yaw = i * 0.7223
      const range = 1.25 + (0.87 * (i % 23)) / 22
      const x = range * Math.cos(i * 0.359),
        z = range * Math.sin(i * 0.359)
      const target = place(r, 1, x, z, heading, 11)
      bubble(r, 0, 0, 0, yaw)
      const vx = (11 * Math.sin(heading) - 16 * Math.sin(yaw)) / 60
      const vz = (16 * Math.cos(yaw) - 11 * Math.cos(heading)) / 60
      // Minimize squared distance over the segment, independently of
      // the quadratic root calculation used by the simulation.
      const nearest = Math.min(
        1,
        Math.max(0, -(x * vx + z * vz) / (vx * vx + vz * vz)),
      )
      const hit = Math.hypot(x + vx * nearest, z + vz * nearest) <= 1.65
      if (hit) hitCount++
      frame(r, wait, drive)
      expect(target.balloons).toBe(hit ? 2 : 3)
    }
    expect(hitCount).toBeGreaterThan(100)
    expect(hitCount).toBeLessThan(420)
  })
  it('uses a reproducible first pair in a three-way clash regardless of storage order', () => {
    const r = start()
    bubble(r, -0.6, 0, 0)
    bubble(r, 0.6, 0, 1, -right)
    bubble(r, 0, 0.6, 2, 0)
    const reversed: Game = structuredClone(r)
    reversed.arena.effects.reverse()
    frame(r)
    frame(reversed)
    expect(reversed).toEqual(r)
    expect(r.arena.effects.map((e) => e.owner)).toEqual([2])
  })
})
