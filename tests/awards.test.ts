import { describe, expect, it } from 'vitest'
import { battleAwards } from '../apps/host/awards'
import type { Race } from '../packages/sim'

const driver = { out: -1, steals: 0, trips: 0, pops: 0 }
const battle = (drivers: object[], hits: object[] = []) =>
  ({
    tick: 60 * 20,
    karts: drivers.map((_, seat) => ({ seat })),
    battle: { drivers, hits },
  }) as unknown as Race

describe('prizes after a battle', () => {
  it('has one for everybody, also when nothing happened', () => {
    const all = battleAwards(battle([driver, driver, driver, driver]))
    expect(all.map((a) => a.seat)).toEqual([0, 1, 2, 3])
    expect(new Set(all.map((a) => a.title)).size).toBe(4)
  })

  it('has one for somebody who never hit anybody', () => {
    const pops = { ...driver, pops: 5 }
    const hits = [0, 2, 3].map((seat) => ({ seat, by: 1, cause: 'star' }))
    const all = battleAwards(battle([driver, pops, driver, driver], hits))
    expect(all.map((a) => a.seat)).toEqual([0, 1, 2, 3])
    expect(all[1].title).toBe('Bumper car')
  })
})
