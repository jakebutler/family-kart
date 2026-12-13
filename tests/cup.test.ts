import { describe, expect, it } from 'vitest'
import { CupHost } from '../apps/host/cup'
import { createRace } from '../packages/sim'
import { checkGifts } from '../packages/sim/gifts'
import {
  champions,
  reserve,
  roster,
  score,
  standings,
  type CupRules,
  type CupHeat,
} from '../packages/sim/cup'

const track = {
  key: 'rosemary',
  hash: 'test-version-a',
  difficulty: 'Normal',
  hazards: true,
}
const seats = [0, 1, 2, 3]
function finish(cup: CupHost, times: (number | null)[]) {
  const r = createRace(cup.seats, cup.seed)
  for (const [i, k] of r.karts.entries()) {
    k.finish = times[i]
    k.retired = k.finish === null
  }
  r.karts.reverse()
  r.done = true
  return r
}
describe('K15 • fixed roster, three committed heats', () => {
  it('scores the family example in seat order even when kart order changes', async () => {
    const cup = new CupHost(true)
    for (const results of [
      [1, 2, null, 3],
      [2, 1, 3, 4],
      [3, 1, 2, 4],
    ]) {
      await cup.begin([2, 3, 0, 1], track)
      await cup.commit(finish(cup, results))
    }
    expect(cup.completed).toBe(3)
    expect(cup.seats.map((s) => cup.total(s))).toEqual([6, 8, 3, 1])
    expect(cup.title).toBe('P2 wins the cup!')
    expect(cup.html()).toContain('Champion · P2')
    await expect(cup.begin(seats, track)).rejects.toThrow(/complete/)
    await cup.end()
    expect(cup.active).toBe(false)
    expect(cup.total(1)).toBe(0)
  })
  it('skips places on ties, preserves the top of the ladder and awards zero for DNF', () => {
    expect(score([100, 100, 300, null]).map((s) => s.earned)).toEqual([
      3, 3, 1, 0,
    ])
    expect(score([400, 200]).map((s) => s.earned)).toEqual([2, 3])
    expect(score([null, 100, 100]).map((s) => s.place)).toEqual([null, 1, 1])
  })
  it('supports sparse seat IDs and shared leaders with fixed CPUs', async () => {
    const cup = new CupHost(true)
    for (let i = 0; i < 3; i++) {
      await cup.begin([3, 1], track, false, [3])
      await cup.commit(finish(cup, [100, 100]))
    }
    expect(champions(cup.snapshot().standings)).toEqual([1, 3])
    expect(cup.title).toMatch(/Shared/)
    expect(cup.html()).toContain('P4 CPU')
    expect(cup.html()).toContain('P2 & P4')
  })
  it.each([
    [[1], []],
    [[1, 1], []],
    [[0, 4], []],
    [[0, 1], [3]],
    [
      [0, 1],
      [0, 1],
    ],
    [
      [0, 1],
      [1, 1],
    ],
  ])('rejects invalid participants %s %s', (human, bots) => {
    expect(() => roster(human, bots)).toThrow()
  })
  it('pins the participants, course, difficulty, hazards and stealing option', async () => {
    const cup = new CupHost(true)
    const initial = await cup.begin(seats, track, false, [2])
    const id = cup.snapshot().tournament!.attempt
    cup.interrupt()
    await expect(cup.begin([0, 1, 2], track, false, [2])).rejects.toThrow(
      /players/,
    )
    await expect(cup.begin(seats, track, false, [1])).rejects.toThrow(/CPU/)
    await expect(cup.begin(seats, track, true, [2])).rejects.toThrow(/settings/)
    for (const change of [
      { hash: 'different' },
      { difficulty: 'Hard' },
      { hazards: false },
      { key: 'other' },
    ])
      await expect(
        cup.begin(seats, { ...track, ...change }, false, [2]),
      ).rejects.toThrow(/course/)
    expect(await cup.begin(seats, track, false, [2])).toBe(initial)
    expect(cup.snapshot().tournament!.attempt).not.toBe(id)
    expect(cup.completed).toBe(0)
  })
  it('rejects unfinished, mismatched, duplicate and concurrent commits', async () => {
    const cup = new CupHost(true)
    await cup.begin(seats, track)
    await expect(cup.commit(createRace(seats, cup.seed))).rejects.toThrow(
      /result/,
    )
    const race = finish(cup, [1, 2, 3, 4])
    await expect(cup.commit({ ...race, seed: race.seed + 1 })).rejects.toThrow(
      /seed/,
    )
    const both = await Promise.allSettled([cup.commit(race), cup.commit(race)])
    expect(both.map((b) => b.status)).toEqual(['fulfilled', 'rejected'])
    await expect(cup.commit(race)).rejects.toThrow(/not open/)
    expect(cup.completed).toBe(1)
    expect(cup.total(0)).toBe(3)
  })
})

describe('K16 • optional point transfers', () => {
  it('resolves contested claims in source order with no incoming or future points', () => {
    const prior = [0, 0, 1, 2].map((total, seat) => ({
      seat,
      total,
      place: null,
      earned: 0,
      received: 0,
      sent: 0,
    }))
    const accepted = reserve(prior, [
      { from: 2, to: 0 },
      { from: 2, to: 1 },
      { from: 0, to: 3 },
    ])
    expect(accepted).toEqual([{ from: 2, to: 0 }])
    const totals = prior.map(
      ({ seat, total }) =>
        total +
        3 -
        seat +
        accepted.filter((t) => t.to === seat).length -
        accepted.filter((t) => t.from === seat).length,
    )
    expect(totals).toEqual([4, 2, 1, 2])
    expect(
      reserve(prior, [
        { from: 0, to: 1 },
        { from: 3, to: 1 },
      ]),
    ).toEqual([])
  })
  it('fires the transfer callback only on actual steals and in acting seat order', () => {
    const r = createRace([3, 2, 1, 0])
    for (const k of r.karts) {
      k.s = 10 + k.seat
      k.next = 0
      k.gift.held = k.seat === 2 ? 'Dash' : 'Swap'
    }
    const actions = new Map(
      seats.map((s) => [s, { steer: 0, brake: false, use: true }]),
    )
    const events: number[][] = []
    checkGifts(r, actions, [], (from, to) => events.push([from, to]))
    expect(events).toEqual([[2, 0]])
  })
  it('never transfers in heat one or with the variant disabled', async () => {
    for (const enabled of [true, false]) {
      const cup = new CupHost(true)
      for (let i = 0; i < 2; i++) {
        await cup.begin(seats, track, enabled)
        cup.onSwap(0, 1)
        cup.onSwap(0, 1)
        await cup.commit(finish(cup, [1, 2, 3, 4]))
      }
      expect(cup.snapshot().heats[0].transfers).toEqual([])
      expect(cup.snapshot().heats[1].transfers).toHaveLength(enabled ? 1 : 0)
      expect(cup.total(0)).toBe(enabled ? 5 : 6)
      expect(cup.total(1)).toBe(enabled ? 5 : 4)
      if (enabled) expect(cup.html()).toContain('P1 → P2')
    }
  })
  it('drops reservations when a heat is retried', async () => {
    const cup = new CupHost(true)
    await cup.begin(seats, track, true)
    await cup.commit(finish(cup, [1, 2, 3, 4]))
    const seed = await cup.begin(seats, track, true)
    cup.onSwap(0, 1)
    cup.interrupt()
    expect(await cup.begin(seats, track, true)).toBe(seed)
    await cup.commit(finish(cup, [null, 1, null, 2]))
    expect(cup.snapshot().heats[1].transfers).toEqual([])
    expect(cup.total(0)).toBe(3)
  })
  it('balances every transfer and cannot overdraw across every four-driver claim combination', () => {
    const prior = [0, 1, 2, 3].map((total, seat) => ({
      seat,
      total,
      place: null,
      earned: 0,
      received: 0,
      sent: 0,
    }))
    for (let n = 0; n < 81; n++) {
      const claims = seats.map((to) => ({
        to,
        from: (to + 1 + (Math.floor(n / 3 ** to) % 3)) % 4,
      }))
      const accepted = reserve(prior, claims)
      const points = prior.map(
        ({ seat, total }) =>
          total +
          accepted.filter((t) => t.to === seat).length -
          accepted.filter((t) => t.from === seat).length,
      )
      expect(Math.min(...points)).toBeGreaterThanOrEqual(0)
      expect(points.reduce((a, b) => a + b)).toBe(6)
    }
  })
  it('rejects out-of-order ledger entries, duplicate attempts, overdraws and forged transfers', () => {
    const rules: CupRules = {
      id: 'cup',
      version: 1,
      course: track,
      seeds: [10, 20, 30],
      seats,
      cpu: [],
      steal: true,
    }
    const first: CupHeat = {
      index: 0,
      cupId: 'cup',
      seed: 10,
      attempt: 'a',
      times: [1, 2, 3, 4],
      transfers: [],
    }
    const next: CupHeat = { ...first, attempt: 'b', index: 1, seed: 20 }
    expect(() => standings(rules, [next])).toThrow()
    expect(() => standings(rules, [first, { ...next, attempt: 'a' }])).toThrow()
    for (const transfers of [
      [{ from: 3, to: 1 }],
      [
        { from: 0, to: 1 },
        { from: 2, to: 1 },
      ],
      [{ from: 0, to: 0 }],
      [{ from: 9, to: 0 }],
    ])
      expect(() => standings(rules, [first, { ...next, transfers }])).toThrow()
  })
})
