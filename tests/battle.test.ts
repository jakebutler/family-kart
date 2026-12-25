import { describe, expect, it } from 'vitest'
import {
  ARENA_KEYS,
  arenaOf,
  battleBot,
  battlePlace,
  ENCORE,
  hashBattle,
  initBattle,
  leaveBattle,
  prank,
  refuge,
  START_BALLOONS,
  stepBattle,
  type ArenaKey,
} from '../packages/battle'
import type { BattleSkill } from '../packages/battle/bots'
import { carry, portalTurn } from '../packages/battle/drive'
import { groundAt, rimGap } from '../packages/battle/space'
import type { Input } from '../packages/contracts'
import { defaultTune, statsFor } from '../packages/gp'
import { turnRateAt } from '../packages/gp/physics'
import { createRace, type Race } from '../packages/sim'

const NO = [false, false, false, false]
const ALL = [0, 1, 2, 3]

function start(
  arena: ArenaKey,
  seed = 1,
  seats = ALL,
  level: 'easy' | 'normal' | 'hard' = 'normal',
) {
  const race = createRace(seats, seed)
  race.cpu = seats.slice()
  initBattle(race, { arena, klass: 'rally', assists: NO, autoGas: NO, level })
  return race
}

const bots = (race: Race, skill: BattleSkill | BattleSkill[] = 'normal') =>
  new Map(
    race.karts.map((k): [number, Input] => [
      k.seat,
      battleBot(race, k.seat, Array.isArray(skill) ? skill[k.seat] : skill),
    ]),
  )

/** Past the countdown, with nobody touching anything. */
function go(race: Race) {
  while (race.gp!.flow === 'countdown') stepBattle(race, new Map())
  return race
}

const kart = (race: Race, seat: number) =>
  race.gp!.karts.find((k) => k.seat === seat)!

/** Two karts, one 5 m behind the other, in the open part of the park. */
function pair(arena: ArenaKey = 'park') {
  const race = go(start(arena, 1, [0, 1]))
  const a = kart(race, 0)
  const b = kart(race, 1)
  Object.assign(a, { x: 0, y: 0, z: -21, yaw: Math.PI / 2, vx: 0, vz: 0 })
  Object.assign(b, { x: 5, y: 0, z: -21, yaw: Math.PI / 2, vx: 0, vz: 0 })
  return { race, a, b, drivers: race.battle!.drivers }
}

describe.each(ARENA_KEYS)('a battle in %s', (arena) => {
  it('comes out the same every time', () => {
    const run = () => {
      const race = start(arena, 5)
      while (!race.done) stepBattle(race, bots(race))
      return hashBattle(race)
    }
    expect(run()).toBe(run())
  })

  it('leaves nobody stuck or outside in ten minutes', () => {
    const def = arenaOf(arena)
    let ticks = 0
    let worst = 0
    let out = Infinity
    let below = Infinity
    for (let seed = 1; ticks < 10 * 3600; seed++) {
      const race = start(arena, seed)
      const from = ALL.map((s) => ({ x: kart(race, s).x, z: 0, t: 0 }))
      while (!race.done) {
        stepBattle(race, bots(race))
        for (const k of race.gp!.karts) {
          const d = race.battle!.drivers[k.seat]
          if (d.balloons <= 0 || race.gp!.flow !== 'race') continue
          const room = def.rooms[d.room]
          out = Math.min(out, rimGap(room, k.x, k.z))
          below = Math.min(below, k.y - groundAt(room, k.x, k.z))
          const f = from[k.seat]
          if (Math.hypot(k.x - f.x, k.z - f.z) > 2)
            Object.assign(f, { x: k.x, z: k.z, t: race.tick })
          worst = Math.max(worst, race.tick - Math.max(f.t, 180))
        }
      }
      expect(race.karts.reduce((n, k) => n + k.resets, 0)).toBe(0)
      ticks += race.tick
    }
    expect(out).toBeGreaterThan(-0.2)
    expect(below).toBeGreaterThan(-0.6)
    expect(worst / 60).toBeLessThan(6)
  }, 900_000)

  it('ends in good time, with a winner', () => {
    for (let seed = 20; seed < 26; seed++) {
      const race = start(arena, seed)
      while (!race.done) stepBattle(race, bots(race))
      expect(race.tick / 60).toBeLessThan(170)
      const { winners } = race.battle!
      expect(winners.length).toBeGreaterThan(0)
      for (const w of winners) expect(battlePlace(race, w)).toBe(1)
    }
  }, 900_000)

  it('holds a kart that only drives straight on', () => {
    const def = arenaOf(arena)
    let out = Infinity
    for (let i = 0; i < 24; i++) {
      const race = go(start(arena, 1 + (i % 4), [0, 1]))
      const k = kart(race, 0)
      k.yaw = (i / 24) * Math.PI * 2
      const input = new Map([[0, { steer: 0, brake: false, gas: true }]])
      for (let t = 0; t < 900 && !race.done; t++) {
        stepBattle(race, input)
        const room = def.rooms[race.battle!.drivers[0].room]
        out = Math.min(out, rimGap(room, k.x, k.z))
      }
    }
    expect(out).toBeGreaterThan(-0.2)
  }, 900_000)
})

describe('rules', () => {
  it('turns a kart round in little room, at any speed', () => {
    const race = start('park', 1, [0])
    const k = kart(race, 0)
    const { tune } = race.gp!
    const road = defaultTune()
    const there = { ...k, stats: statsFor(k.build!, 'rally', road) }
    for (const v of [5, 9, 11, k.stats.speed]) {
      const rate = turnRateAt(k, v, tune)
      expect(rate).toBeGreaterThan(turnRateAt(there, v, road))
      // The circle that it drives, from side to side.
      expect((2 * v) / rate).toBeLessThan(13)
    }
  })

  it('swings a kart round on the spot with brake and wheel', () => {
    const { race, a } = pair()
    a.vx = a.stats.speed
    const input = new Map([[0, { steer: 1, brake: true }]])
    const from = { x: a.x, z: a.z, yaw: a.yaw }
    let turned = 0
    let last = a.yaw
    let ticks = 0
    while (turned < Math.PI && ticks++ < 200) {
      stepBattle(race, input)
      turned += Math.atan2(Math.sin(a.yaw - last), Math.cos(a.yaw - last))
      last = a.yaw
    }
    expect(ticks).toBeLessThan(75)
    expect(Math.hypot(a.x - from.x, a.z - from.z)).toBeLessThan(11)
  })

  it('never stops a kart at a wall that drives on', () => {
    const race = go(start('park', 1, [0]))
    const a = kart(race, 0)
    Object.assign(a, { x: 0, y: 0, z: -21, yaw: Math.PI / 2 })
    a.vx = a.stats.speed
    const gas = new Map([[0, { steer: 0, brake: false, gas: true }]])
    let slow = Infinity
    for (let t = 0; t < 600; t++) {
      stepBattle(race, gas)
      if (a.mode === 'ground' && t > 30)
        slow = Math.min(slow, Math.hypot(a.vx, a.vz))
    }
    expect(slow).toBeGreaterThan(a.stats.speed * 0.6)
  })

  it('helps nobody away from a ramp or a hill', () => {
    const race = go(start('park', 1, [0]))
    race.cpu = []
    race.gp!.assists = [true, false, false, false]
    const a = kart(race, 0)
    const { blocks } = arenaOf('park')
    const ramps = blocks.filter((b) => b.y2 !== undefined && b.hx > 3)
    expect(ramps.length).toBeGreaterThan(0)
    const gas = new Map([[0, { steer: 0, brake: false, gas: true }]])
    for (const r of ramps) {
      const up = r.y2! > r.y1 ? 1 : -1
      const [dx, dz] = [Math.sin(r.yaw) * up, -Math.cos(r.yaw) * up]
      Object.assign(a, {
        x: r.x - dx * (r.hz + 7),
        z: r.z - dz * (r.hz + 7),
        y: 0,
        yaw: Math.atan2(dx, -dz),
        vx: dx * 12,
        vz: dz * 12,
      })
      let top = 0
      for (let t = 0; t < 120; t++) {
        stepBattle(race, gas)
        top = Math.max(top, a.y)
      }
      expect(top).toBeGreaterThan(Math.max(r.y1, r.y2!) - 0.3)
    }
  })

  it('keeps children off the walls who only look at each other', () => {
    // Everybody steers as far as it goes towards the nearest, and sees it late.
    const walls = (arena: ArenaKey, help: boolean) => {
      const race = go(start(arena, 3, ALL, 'easy'))
      race.cpu = []
      race.gp!.assists = ALL.map(() => help)
      race.gp!.wallSoft = ALL.map(() => help)
      const late = ALL.map((): Input[] => [])
      let n = 0
      let sum = 0
      for (let t = 0; t < 60 * 40; t++) {
        const { karts } = race.gp!
        const { drivers } = race.battle!
        const input = new Map<number, Input>()
        for (const k of karts) {
          const far = (o: typeof k) =>
            Math.hypot(o.x - k.x, o.z - k.z) +
            (drivers[o.seat].room === drivers[k.seat].room ? 0 : 999)
          const foe = karts
            .filter((o) => o !== k)
            .sort((p, q) => far(p) - far(q))[0]
          const right =
            (foe.x - k.x) * Math.cos(k.yaw) + (foe.z - k.z) * Math.sin(k.yaw)
          const steer = Math.abs(right) < 1.5 ? 0 : Math.sign(right)
          late[k.seat].push({ steer, brake: false, gas: true })
          if (late[k.seat].length > 24) input.set(k.seat, late[k.seat].shift()!)
        }
        stepBattle(race, input)
        n += race.gp!.events.filter((e) => e.kind === 'wall').length
        for (const k of karts) sum += Math.hypot(k.vx, k.vz) / 4
      }
      return { n, speed: sum / (60 * 40) }
    }
    let helped = 0
    let alone = 0
    for (const arena of ARENA_KEYS) {
      const one = walls(arena, true)
      const other = walls(arena, false)
      helped += one.n
      alone += other.n
      // Not by creeping along.
      expect(one.speed).toBeGreaterThan(other.speed * 0.9)
    }
    expect(alone).toBeGreaterThan(20)
    expect(helped).toBeLessThan(alone * 0.25)
  })

  it('lets two karts pass that meet nose to nose', () => {
    const { race, a, b } = pair()
    Object.assign(b, { x: 9, yaw: -Math.PI / 2 })
    const gas = new Map(
      [0, 1].map((s) => [s, { steer: 0, brake: false, gas: true }]),
    )
    for (let t = 0; t < 150; t++) stepBattle(race, gas)
    expect(a.x).toBeGreaterThan(b.x + 3)
  })

  it('throws a shell to where whoever is aimed at will be', () => {
    const { race, a, b, drivers } = pair()
    // Across the way of the shell, and well off the nose.
    Object.assign(b, { x: 13, z: -17, yaw: 0, vx: 0, vz: -9 })
    b.vz = -9
    a.item = 'bouncer'
    drivers[0].shots = 3
    const still = new Map<number, Input>([
      [1, { steer: 0, brake: false, gas: true }],
    ])
    stepBattle(race, still)
    expect(drivers[0].aim).toBe(1)
    expect(drivers[0].locked).toBe(true)
    stepBattle(
      race,
      new Map([...still, [0, { steer: 0, brake: false, use: true }]]),
    )
    expect(a.item).toBe('bouncer')
    expect(drivers[0].shots).toBe(2)
    for (let t = 0; t < 60; t++) stepBattle(race, still)
    expect(drivers[1].balloons).toBe(START_BALLOONS - 1)
  })

  it('pops a balloon with a ball that comes off a wall', () => {
    const { race, a, b, drivers } = pair()
    a.item = 'bouncer'
    // At the rim behind the other kart's back, straight there and back.
    Object.assign(a, { x: 0, z: -30, yaw: 0 })
    Object.assign(b, { x: 0, z: -25.6, yaw: 0 })
    stepBattle(race, new Map([[0, { steer: 0, brake: false, use: true }]]))
    for (let t = 0; t < 60; t++) {
      if (t === 6) Object.assign(a, { x: 5 })
      stepBattle(race, new Map())
    }
    expect(drivers[1].balloons).toBe(START_BALLOONS - 1)
    expect(drivers[0].pops).toBe(1)
    expect(race.battle!.hits[0]).toMatchObject({ seat: 1, by: 0 })
  })

  it('steals a balloon with a mushroom, and not twice at once', () => {
    const { race, a, drivers } = pair()
    a.item = 'mushroom'
    const input = { steer: 0, brake: false, gas: true, use: true }
    for (let t = 0; t < 90; t++) stepBattle(race, new Map([[0, input]]))
    expect(drivers[0].balloons).toBe(START_BALLOONS + 1)
    expect(drivers[1].balloons).toBe(START_BALLOONS - 1)
  })

  it('lets a bubble take the hit', () => {
    const { race, a, b, drivers } = pair()
    a.item = 'mushroom'
    b.bubbleTicks = 300
    const input = { steer: 0, brake: false, gas: true, use: true }
    for (let t = 0; t < 40; t++) stepBattle(race, new Map([[0, input]]))
    expect(drivers[1].balloons).toBe(START_BALLOONS)
    expect(b.bubbleTicks).toBe(0)
  })

  it('pops the balloon of whoever is jumped on', () => {
    const { race, a, b, drivers } = pair()
    Object.assign(a, { x: b.x, y: 3, z: b.z, vy: -4, mode: 'air' })
    for (let t = 0; t < 30; t++) stepBattle(race, new Map())
    expect(drivers[1].balloons).toBe(START_BALLOONS - 1)
  })

  it('gives a balloon back to whoever pops one with the last', () => {
    const { race, a, b, drivers } = pair()
    drivers[0].balloons = 1
    drivers[0].grudge = 1
    a.item = 'horn'
    Object.assign(a, { x: b.x - 3 })
    const kinds: string[] = []
    const input = { steer: 0, brake: false, use: true }
    for (let t = 0; t < 3; t++) {
      stepBattle(race, new Map([[0, input]]))
      kinds.push(...race.gp!.events.map((e) => e.kind))
    }
    expect(drivers[0].balloons).toBe(2)
    expect(drivers[1].balloons).toBe(START_BALLOONS - 1)
    expect(kinds).toContain('revenge')
    expect(drivers[0].grudge).toBe(-1)
    expect(drivers[1].grudge).toBe(0)
  })

  it('lets those who are out drop a peel that costs no balloon', () => {
    const race = go(start('park', 1, [0, 1, 2]))
    const { drivers } = race.battle!
    const b = kart(race, 1)
    Object.assign(b, { x: 0, y: 0, z: -21, yaw: Math.PI / 2, vx: 8, vz: 0 })
    Object.assign(kart(race, 2), { x: 0, z: 20 })
    expect(prank(race, 0, 1)).toBe(false)
    drivers[0].balloons = 0
    drivers[0].out = race.tick
    race.karts[0].retired = true
    expect(prank(race, 0, 1)).toBe(true)
    expect(prank(race, 0, 1)).toBe(false)
    let slipped = false
    const gas = new Map([[1, { steer: 0, brake: false, gas: true }]])
    for (let t = 0; t < 120; t++) {
      stepBattle(race, gas)
      slipped ||= b.mode === 'spin'
    }
    expect(slipped).toBe(true)
    expect(drivers[1].balloons).toBe(START_BALLOONS)
  })

  it('lets them drop it in the dark too, and while everybody floats', () => {
    for (const what of ['dark', 'float']) {
      const race = go(start('mantel', 1, [0, 1, 2]))
      const st = race.battle!
      const { room } = st.drivers[1]
      Object.assign(st.drivers[0], { balloons: 0, out: race.tick, prank: 216 })
      if (what === 'dark') {
        st.sudden = st.clock
        st.dark[room] = 900
        st.dark[st.drivers[0].room] = 900
      } else Object.assign(st.shake, { room, t: 1 })
      // Not a tick later than anywhere else.
      for (let i = 0; i < 215; i++) stepBattle(race, new Map())
      expect(prank(race, 0, 1)).toBe(false)
      stepBattle(race, new Map())
      expect(prank(race, 0, 1)).toBe(true)
    }
  })

  it('hangs up a spare balloon for whoever gets there first', () => {
    const { race, a, drivers } = pair()
    const st = race.battle!
    for (let t = 0; t < 16 * 60 && st.spare.at < 0; t++)
      stepBattle(race, new Map())
    expect(st.spare.at).toBeGreaterThanOrEqual(0)
    const box = arenaOf('park').boxes[st.spare.at]
    Object.assign(a, { x: box.x, y: box.y, z: box.z, vx: 0, vz: 0 })
    stepBattle(race, new Map())
    expect(drivers[0].balloons).toBe(START_BALLOONS + 1)
    expect(st.spare.at).toBe(-1)
  })

  it('lets nobody go out early on Family', () => {
    const { race, a, b, drivers } = pair()
    race.battle!.level = 'easy'
    drivers[1].balloons = 1
    Object.assign(a, { starTicks: 60, x: b.x, z: b.z + 1.5 })
    stepBattle(race, new Map())
    expect(drivers[1].balloons).toBe(1)
    expect(race.gp!.events.map((e) => e.kind)).toContain('phew')
    race.battle!.clock = 41 * 60
    Object.assign(a, { starTicks: 60, x: b.x, z: b.z + 1.5 })
    b.invulnTicks = 0
    stepBattle(race, new Map())
    expect(drivers[1].balloons).toBe(0)
  })

  it('shows the way back into the ring, and takes a balloon at last', () => {
    const { race, a, drivers } = pair()
    expect(refuge(race, 0)).toBeNull()
    race.battle!.clock = 118 * 60
    race.battle!.sudden = 90 * 60
    const told: number[] = []
    for (let i = 0; i < 200 && drivers[0].balloons === START_BALLOONS; i++) {
      Object.assign(a, { x: 0, z: -21, vx: 0, vz: 0 })
      stepBattle(race, new Map())
      for (const e of race.gp!.events)
        if (e.kind === 'dread' && !e.seat) told.push(e.a)
      if (i === 30) expect(refuge(race, 0)).toMatchObject({ x: 0, gone: true })
    }
    expect(told).toEqual([0, 1, 2, 3])
    expect(drivers[0].balloons).toBe(START_BALLOONS - 1)
    expect(race.gp!.events.map((e) => e.kind)).toContain('balloon')
  })

  it('leads out of a globe that goes dark through a portal', () => {
    const race = go(start('mantel', 1, [0, 1]))
    const st = race.battle!
    st.sudden = st.clock
    const { room } = st.drivers[0]
    st.dark[room] = 1
    const way = refuge(race, 0)!
    const k = kart(race, 0)
    const door = arenaOf('mantel').portals.find(
      (p) => Math.hypot(p.x - k.x - way.x, p.z - k.z - way.z) < 0.01,
    )
    expect(way.gone).toBe(false)
    expect(door?.room).toBe(room)
  })

  it('ends when all but one have gone', () => {
    const race = go(start('fort', 1, [0, 1, 2]))
    leaveBattle(race, 1)
    expect(race.done).toBe(false)
    leaveBattle(race, 0)
    // The last pop is seen in slow motion before it is over.
    expect(race.gp!.flow).toBe('finish')
    for (let t = 0; t <= ENCORE; t++) stepBattle(race, new Map())
    expect(race.done).toBe(true)
    expect(race.battle!.winners).toEqual([2])
  })

  type Driver = (race: Race, seat: number) => Input
  const bot =
    (skill: BattleSkill): Driver =>
    (race, seat) =>
      battleBot(race, seat, skill)
  /**
   * Two of a kind against two others, as often in each arena. Gives the
   * share of battles that the first two win, and of the pops.
   */
  const contest = (
    ours: () => Driver,
    others: BattleSkill,
    people: boolean,
    matches = 6,
  ) => {
    let [wins, pops, all] = [0, 0, 0]
    for (let n = 0; n < matches; n++) {
      const race = start(ARENA_KEYS[n % 3], 100 + n * 7, ALL, others)
      const mine = (s: number) => (s + n) % 2 === 0
      if (people) race.cpu = ALL.filter((s) => !mine(s))
      const drivers = ALL.map((s) => (mine(s) ? ours() : bot(others)))
      while (!race.done)
        stepBattle(race, new Map(ALL.map((s) => [s, drivers[s](race, s)])))
      const { winners } = race.battle!
      wins += winners.filter(mine).length / winners.length
      for (const d of race.battle!.drivers) {
        all += d.pops
        if (mine(d.seat)) pops += d.pops
      }
    }
    return { wins: wins / matches, pops: pops / all }
  }
  /** Sees everything a fifth of a second late, and wobbles. */
  const child = (): Driver => {
    const late: Input[] = []
    return (race, seat) => {
      late.push(battleBot(race, seat, 'normal'))
      const now = late.length > 13 ? late.shift()! : late[0]
      const wobble =
        0.28 * Math.sin(race.tick * 0.037 + race.seed) +
        0.18 * Math.sin(race.tick * 0.091 + seat)
      const steer = Math.max(-1, Math.min(1, now.steer * 1.1 + wobble))
      return { ...now, steer }
    }
  }

  it('lets Expert drivers beat those of Family', () => {
    const r = contest(() => bot('hard'), 'easy', false, 12)
    expect(r.wins).toBeGreaterThan(0.6)
    expect(r.pops).toBeGreaterThan(0.6)
  }, 1_800_000)

  it('is kind to children on Family, and hard on Expert', () => {
    // Six battles say little: one that goes the other way is a sixth of them.
    const family = contest(child, 'easy', true, 30)
    expect(family.wins).toBeGreaterThan(0.5)
    const expert = contest(child, 'hard', true)
    expect(expert.wins).toBeLessThan(0.45)
    expect(expert.pops).toBeLessThan(family.pops)
  }, 1_800_000)
})

describe('portals', () => {
  const def = arenaOf('mantel')
  it('carries speed, height and direction over', () => {
    def.portals.forEach((from, i) => {
      const to = def.portals[from.to]
      expect(to.to).toBe(i)
      const yaw = from.yaw + Math.PI + 0.3
      const body = {
        x: from.x + Math.cos(from.yaw) * 1.2,
        y: 0.7,
        z: from.z + Math.sin(from.yaw) * 1.2,
        vx: Math.sin(yaw) * 12,
        vy: 2,
        vz: -Math.cos(yaw) * 12,
        yaw,
      }
      carry(from, to, body)
      expect(Math.hypot(body.vx, body.vz)).toBeCloseTo(12, 6)
      expect(body.vy).toBe(2)
      // It still goes where it points, out of the other side.
      expect(Math.sin(body.yaw)).toBeCloseTo(body.vx / 12, 6)
      const out = body.vx * Math.sin(to.yaw) - body.vz * Math.cos(to.yaw)
      expect(out).toBeGreaterThan(10)
      expect(
        Math.abs(portalTurn(from, to) + portalTurn(to, from)) % (2 * Math.PI),
      ).toBeCloseTo(0, 6)
    })
  })

  it.each([false, true])('is driven through at speed, help: %s', (help) => {
    for (const p of def.portals) {
      const race = go(start('mantel', 1, [0, 1]))
      const k = kart(race, 0)
      const yaw = p.yaw + Math.PI
      const v = 11
      Object.assign(k, {
        x: p.x + Math.sin(p.yaw) * 2.5,
        y: p.y,
        z: p.z - Math.cos(p.yaw) * 2.5,
        yaw,
        vx: Math.sin(yaw) * v,
        vz: -Math.cos(yaw) * v,
      })
      race.battle!.drivers[0].room = p.room
      race.cpu = []
      race.gp!.assists = [help, false, false, false]
      const input = new Map([[0, { steer: 0, brake: false, gas: true }]])
      for (let t = 0; t < 22; t++) {
        const was = Math.hypot(k.vx, k.vz)
        stepBattle(race, input)
        expect(Math.hypot(k.vx, k.vz)).toBeGreaterThan(was - 0.2)
      }
      expect(race.battle!.drivers[0].room).toBe(def.portals[p.to].room)
      expect(race.battle!.drivers[0].trips).toBe(1)
    }
  })
})
