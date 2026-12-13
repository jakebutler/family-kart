import { describe, expect, it } from 'vitest'
import {
  createRace,
  crossing,
  giftRows,
  pose,
  recover,
  setRoute,
  step,
  type Race,
} from '../packages/sim'
import { checkGifts, effectiveBoost, grantState } from '../packages/sim/gifts'
import { compileProject, sampleProject } from '../packages/routes'

function race(...positions: number[]) {
  const r = createRace(positions.map((_, i) => i))
  for (const k of r.karts) {
    k.s = positions[k.seat]
    k.next = 0
    k.gift.gates[0] = 0
  }
  return r
}
function press(...seats: number[]) {
  return new Map(
    seats.map((seat) => [seat, { steer: 0, brake: false, use: true }]),
  )
}
function tick(r: Race, use: number[] = [], rows: number[] = []) {
  checkGifts(r, press(...use), rows)
  r.tick++
}

describe('K09 • per-driver row triggers', () => {
  it('sweeps the forward line once, independently, before resolving the fresh use edge', () => {
    const r = race(9.9, 9.9)
    const [a, b] = r.karts
    tick(r, [1], [10])
    a.s = 10
    b.s = 10.2
    tick(r, [0], [10])
    expect(a.gift).toMatchObject({ held: null, ticks: 90, grants: 1 })
    // The controller emitted an earlier press only. Holding it sends no new edge.
    expect(b.gift).toMatchObject({ held: 'Dash', ticks: 0, grants: 1 })
    a.s = 9
    tick(r, [], [10])
    a.s = 11
    tick(r, [], [10])
    expect(a.gift.held).toBeNull()
    expect(a.gift.grants).toBe(1)
  })

  it('uses up a skipped row with a full slot even if the item fires that tick', () => {
    const r = race(10)
    const [k] = r.karts
    tick(r, [], [10, 20])
    k.s = 20
    tick(r, [0], [10, 20])
    k.s = 19
    tick(r, [], [10, 20])
    k.s = 21
    tick(r, [], [10, 20])
    expect(k.gift).toMatchObject({
      held: null,
      grants: 1,
      usedRows: [true, true],
    })
  })

  it('keeps inventory and used rows across recovery without sweeping the teleport', () => {
    const r = race(10)
    const [k] = r.karts
    tick(r, [], [10, 15])
    k.gift.ticks = 45
    k.s = 20
    recover(k)
    tick(r, [], [10, 15])
    expect(k.gift).toMatchObject({
      held: 'Dash',
      ticks: 0,
      grants: 1,
      usedRows: [true],
    })
  })

  it('isolates random draws by seed, seat and row', () => {
    function sequence(seed: number, shuffled: boolean) {
      const r = race(0, 0)
      const k = r.karts[0]
      r.seed = seed
      if (shuffled) r.karts.reverse()
      const rows = Array.from({ length: 20 }, (_, i) => i + 1)
      return rows.map((s) => {
        k.s = s
        if (shuffled) r.karts[0].s = s
        tick(r, [], rows)
        const item = k.gift.held
        k.gift.held = null
        return item
      })
    }
    const a = sequence(41, false)
    expect(sequence(41, true)).toEqual(a)
    expect(sequence(42, false)).not.toEqual(a)
    expect(new Set(a)).toEqual(new Set(['Dash', 'Swap']))
  })
})

describe('K09 • use, protection and transfers', () => {
  it('brake wins over A, stops boost immediately and keeps a fresh grant', () => {
    const r = race(10)
    const g = r.karts[0].gift
    g.ticks = 15
    expect(effectiveBoost(g, true)).toBe(1)
    expect(g.ticks).toBe(0)
    checkGifts(r, new Map([[0, { steer: 0, brake: true, use: true }]]), [10])
    expect(g).toMatchObject({ held: 'Dash', ticks: 0 })
    tick(r)
    expect(g.held).toBe('Dash')
  })
  it.each([
    ['Dash', 90],
    ['Swap', 60],
    ['Catch-up', 150],
  ] as const)(
    'refreshes %s for exactly %i future ticks without stacking',
    (item, duration) => {
      const r = race(1)
      const g = r.karts[0].gift
      g.ticks = 45
      g.held = item
      tick(r, [0])
      expect(g.ticks).toBe(duration)
      expect(g.held).toBeNull()
      for (let i = 0; i < duration; i++) {
        expect(effectiveBoost(g, false)).toBe(1.2)
        tick(r)
      }
      expect(effectiveBoost(g, false)).toBe(1)
    },
  )

  it.each([
    ['I01', 60, 'Dash', 0, 90],
    ['I02', 60.01, 'Dash', 0, 60],
    ['I03', 12, 'Catch-up', 0, 60],
    ['I04', 12, 'Dash', 15, 60],
    ['level', 0, 'Dash', 0, 60],
    ['behind', -4, 'Dash', 0, 60],
  ] as const)(
    '%s · checks distance, gift and protection',
    (_, gap, held, immunity, ticks) => {
      const r = race(8, 8 + gap)
      const [a, b] = r.karts
      a.gift.held = 'Swap'
      Object.assign(b.gift, { held, immunity })
      tick(r, [0])
      expect(a.gift).toMatchObject({ held: null, ticks })
      expect(b.gift.held).toBe(ticks === 90 ? null : held)
      expect([a.s, b.s]).toEqual([8, 8 + gap])
    },
  )

  it('resolves simultaneous Swaps by seat against the updated inventory', () => {
    const r = race(10, 11, 12, 13)
    const [a, b, c, d] = r.karts
    r.karts.reverse()
    a.gift.held = b.gift.held = 'Swap'
    c.gift.held = d.gift.held = 'Dash'
    tick(r, [1, 0])
    expect(a.gift.notice).toContain('P3')
    expect(c.gift.notice).toContain('P1')
    expect(b.gift.notice).toContain('P4')
    expect(d.gift.notice).toContain('P2')
    expect(r.karts.every((k) => k.gift.held === null)).toBe(true)
    for (let i = 0; i < 90; i++) tick(r)
    expect(r.karts.every((k) => k.gift.notice === '')).toBe(true)
  })

  it('lets an earlier seat steal a fresh pickup before its owner can use it', () => {
    const r = race(8, 10)
    const [a, b] = r.karts
    a.gift.held = 'Swap'
    r.karts.reverse()
    tick(r, [0, 1], [10])
    expect(a.gift).toMatchObject({ held: null, ticks: 90 })
    expect(b.gift).toMatchObject({
      held: null,
      ticks: 0,
      grants: 1,
      immunity: 300,
    })
  })

  it('increases forward movement by 20% immediately on a straight, preserving the corner limit', () => {
    try {
      const route = compileProject(sampleProject())
      setRoute({ ...route, hazards: [] }, true)
      for (const bend of [false, true]) {
        const start = route.path.find(
          (p) => p.s > 0 && pose(p.s).curve === bend,
        )!.s
        const plain = race(start),
          boosted = race(start)
        plain.karts[0].v = boosted.karts[0].v = bend ? 14 : 17
        boosted.karts[0].gift.ticks = 1
        step(plain, press())
        step(boosted, press())
        const ratio = (boosted.karts[0].s - start) / (plain.karts[0].s - start)
        expect(ratio).toBeCloseTo(bend ? 1 : 1.2, 8)
        expect(boosted.karts[0].gift.ticks).toBe(0)
      }
    } finally {
      setRoute(null)
    }
  })

  it('blocks a second theft of a new Dash until the 300-tick boundary', () => {
    const r = race(10, 15)
    const [a, b] = r.karts
    a.gift.held = 'Swap'
    b.gift.held = 'Dash'
    tick(r, [0])
    expect(b.gift.immunity).toBe(300)
    b.gift.held = 'Dash'
    for (let i = 1; i < 299; i++) tick(r)
    a.gift.held = 'Swap'
    tick(r, [0])
    expect(a.gift.ticks).toBe(60)
    a.gift.held = 'Swap'
    tick(r, [0])
    expect(a.gift.ticks).toBe(90)
    expect(b.gift.held).toBeNull()
  })

  it('ignores finished and retired drivers and clears their gifts before use', () => {
    const r = race(10, 11, 12)
    const [a, b, c] = r.karts
    a.gift.held = 'Swap'
    b.gift.held = c.gift.held = 'Dash'
    b.finish = 10
    c.retired = true
    tick(r, [0, 1, 2])
    expect(a.gift.ticks).toBe(60)
    expect(b.gift).toEqual(grantState())
    expect(c.gift).toEqual(grantState())
  })
})

describe('K09 • latest shared gate', () => {
  it.each([
    ['I05', 5999, 1, 'ordinary'],
    ['I06', 6000, 1, 'Catch-up'],
    ['I07', 6500, 0, 'Dash'],
  ] as const)(
    '%s · exact elapsed milliseconds from H',
    (_, deficit, prior, want) => {
      const r = race(10, 20)
      const [a, b] = r.karts
      a.gift.grants = prior
      a.gift.gates = [100 + deficit]
      b.gift.gates = [100]
      tick(r, [], [10])
      if (want === 'ordinary') expect(['Dash', 'Swap']).toContain(a.gift.held)
      else expect(a.gift.held).toBe(want)
    },
  )
  it('compares the latest common gate, ignoring earlier deficits and retired leaders', () => {
    const r = race(92, 110, 140)
    const [a, b, c] = r.karts
    a.gift.grants = 1
    a.next = b.next = c.next = 1
    a.gift.gates = [7500, 16000]
    b.gift.gates = [0, 13000]
    c.gift.gates = [0, 9000]
    c.retired = true
    tick(r, [], [90])
    expect(['Dash', 'Swap']).toContain(a.gift.held)
  })
  it('does not infer catch-up rights from rank or a missing gate time', () => {
    const r = race(100, 700)
    r.karts[0].gift.grants = 1
    r.karts[0].gift.gates = []
    tick(r, [], [100])
    expect(['Dash', 'Swap']).toContain(r.karts[0].gift.held)
  })
  it('records sub-tick time at H and gates via the movement reducer', () => {
    const [k] = createRace([0]).karts
    k.s = 0.1
    crossing(k, -0.1, 60)
    k.s = 80.1
    crossing(k, 79.9, 420)
    expect(k.gift.gates).toEqual([1008, 7008])
  })
  it('runs only on opt-in routes and clears effects at race end', () => {
    try {
      const route = compileProject(sampleProject())
      setRoute(route)
      expect(giftRows).toEqual([])
      setRoute(route, true)
      const r = race(giftRows[0] - 0.01)
      const k = r.karts[0]
      k.v = 12
      step(r, press(0))
      expect(k.gift.ticks).toBe(90)
      r.deadline = 1
      step(r, press())
      expect(r.done).toBe(true)
      expect(k.gift).toEqual(grantState())
    } finally {
      setRoute(null)
    }
  })
})
