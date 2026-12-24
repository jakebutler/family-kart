import { beforeEach, describe, expect, it } from 'vitest'
import { gpCourses, gpKeys, gpRename } from '../apps/host/gp-courses'
import { options } from '../apps/host/setup'
import { Passport } from '../apps/host/passport'
import { readTour, TourHost, tourRoute } from '../apps/host/tour'
import { COURSES } from '../packages/gp/courses'
import { createRace } from '../packages/sim'
import {
  CUPS,
  noDeeds,
  shuffle,
  tourAwards,
  tourScore,
  type Deeds,
} from '../packages/sim/tour'

/** A finished race for the cup, with these times by seat. */
function finish(seed: number, times: (number | null)[]) {
  const r = createRace([0, 1, 2, 3], seed)
  r.karts.forEach((k) => {
    k.finish = times[k.seat]
    k.retired = k.finish === null
  })
  r.done = true
  return r
}
/** Stands in for the browser's database, and copies like it does. */
function memory() {
  let header: unknown = null
  let rows: unknown[] = []
  const access = async (change?: any) => {
    if (change) {
      expect(change.previous).toEqual(header)
      header = structuredClone(change.next)
      if (!header) rows = []
      if (change.result) rows.push(structuredClone(change.result))
    }
    return header ? readTour(structuredClone(header), rows) : null
  }
  return access as unknown as ConstructorParameters<typeof TourHost>[0]
}

describe('the course list', () => {
  it('names every Grand Prix course and no other', () => {
    expect([...gpKeys].sort()).toEqual(Object.keys(COURSES).sort())
    for (const key of gpKeys) {
      expect(gpCourses[key].tease.length).toBeLessThan(45)
      expect(gpCourses[key].place).toBeTruthy()
    }
    expect([...CUPS.tour.keys].sort()).toEqual([...gpKeys].sort())
    expect([...CUPS.country.keys, ...CUPS.coast.keys].sort()).toEqual(
      [...gpKeys].sort(),
    )
  })

  const read = (q: string) => options(new URLSearchParams(q))
  it('opens a Grand Prix the first time, and maps old settings onto it', () => {
    expect(read('')).toMatchObject({ mode: 'race', key: 'falls', fill: true })
    expect(read('course=rosemary').key).toBe('rosemary')
    expect(read('course=snoqualmie').key).toBe('falls')
    expect(read('course=snow').key).toBe('snow')
    expect(read('course=nowhere').key).toBe('falls')
    expect(read('course=constructor').key).toBe('falls')
  })
  it('has the old circuits behind gp=0', () => {
    expect(read('gp=0')).toMatchObject({ key: 'snow', fill: false })
    expect(read('gp=0&course=falls').key).toBe('snoqualmie')
    expect(read('gp=0&course=francisco').key).toBe('francisco')
    expect(gpRename('falls', false)).toBe('snoqualmie')
  })
  it('keeps the order of a cup, unless its courses do not fit', () => {
    const cup = read('mode=cup&cup=coast&route=segundo-longbeach-francisco')
    expect(cup.route).toEqual(['segundo', 'longbeach', 'francisco'])
    expect(cup.key).toBe('segundo')
    expect(
      read('mode=cup&cup=coast&route=segundo-segundo-falls').route,
    ).toEqual(CUPS.coast.keys)
    expect(read('mode=cup&course=snow').key).toBe(CUPS.country.keys[0])
  })
  it('shuffles without losing a course', () => {
    let n = 0
    const mixed = shuffle(CUPS.tour.keys, () => (n = (n + 0.37) % 1))
    expect(mixed).not.toEqual(CUPS.tour.keys)
    expect([...mixed].sort()).toEqual([...CUPS.tour.keys].sort())
    expect(tourRoute('tour', false)).toEqual(CUPS.tour.keys)
  })
})

describe('Grand Prix Cup', () => {
  let access: ReturnType<typeof memory>
  beforeEach(() => (access = memory()))
  const start = async () => {
    const cup = new TourHost(access)
    await cup.start('country', tourRoute('country', false), 'easy', true, 0)
    return cup
  }
  const race = async (cup: TourHost, times: (number | null)[]) => {
    const seed = await cup.begin(0)
    await cup.commit(
      finish(seed, times),
      [0],
      [0, 1, 2, 3].map(() => noDeeds()),
    )
  }

  it('gives points for places, and one for trying', () => {
    expect(tourScore([400, 100, 300, 200]).map((s) => s.earned)).toEqual([
      3, 10, 5, 7,
    ])
    expect(tourScore([null, 100, 100, 200])).toEqual([
      { finish: null, earned: 1 },
      { finish: 1, earned: 10 },
      { finish: 1, earned: 10 },
      { finish: 3, earned: 5 },
    ])
  })

  it('counts points and places over three courses', async () => {
    const cup = await start()
    expect(cup.key).toBe('lindsay')
    await race(cup, [400, 100, 200, 300])
    expect(cup.key).toBe('falls')
    expect(cup.table.map((s) => s.seat)).toEqual([1, 2, 3, 0])
    // Nobody had a place before the first race, so nobody can have lost one.
    expect(cup.table.map((s) => s.moved)).toEqual([0, 0, 0, 0])
    await race(cup, [100, 400, 200, 300])
    const top = cup.table[0]
    expect(top).toMatchObject({ seat: 2, total: 14, place: 1, moved: 1 })
    expect(cup.table[1]).toMatchObject({ seat: 0, total: 13, moved: 2 })
    await race(cup, [100, 200, 400, 300])
    expect(cup.finished).toBe(true)
    expect(cup.table[0]).toMatchObject({ seat: 0, total: 23, wins: 2 })
    await expect(cup.begin(0)).rejects.toThrow(/over/)
    await cup.end()
    expect(await new TourHost(access).load()).toBe(false)
  })

  it('comes back after a reload, also in the middle of a race', async () => {
    const cup = await start()
    await race(cup, [100, 200, 300, 400])
    await cup.begin(0)
    // The browser goes away here.
    const again = new TourHost(access)
    expect(await again.load()).toBe(true)
    expect(again.completed).toBe(1)
    expect(again.label).toBe('Race 2 of 3')
    expect(again.key).toBe('falls')
    expect(again.rules?.driver).toBe(0)
    await race(again, [100, 200, 300, 400])
    expect(again.table[0].total).toBe(20)
  })

  it('carries on without a database', async () => {
    const cup = new TourHost((async () => {
      throw Error('private window')
    }) as never)
    await cup.start('coast', tourRoute('coast', false), 'hard', true, null)
    await race(cup, [100, 200, 300, 400])
    expect(cup.kept).toBe(false)
    expect(cup.completed).toBe(1)
  })

  it('does not take a race that is not its own', async () => {
    const cup = await start()
    const seed = await cup.begin(0)
    const deeds = [0, 1, 2, 3].map(() => noDeeds())
    await expect(
      cup.commit(finish(seed + 1, [1, 2, 3, 4]), [0], deeds),
    ).rejects.toThrow()
    cup.interrupt()
    await expect(
      cup.commit(finish(seed, [1, 2, 3, 4]), [0], deeds),
    ).rejects.toThrow()
  })

  it('has a different kind word for everyone, people first', () => {
    const deeds = (over: Partial<Deeds>) => ({ ...noDeeds(), ...over })
    const awards = tourAwards([
      {
        humans: [2],
        deeds: [
          deeds({ coins: 90, air: 5000 }),
          deeds({}),
          deeds({ coins: 80 }),
          deeds({ hits: 5 }),
        ],
      },
    ])
    expect(awards.map((a) => a.title)).toEqual([
      'Allergic to roads',
      'Best smile',
      'Pocket money',
      'Not sorry at all',
    ])
    expect(awards[2].detail).toBe('Picked up 80 coins')
  })
})

describe('road trip stamps on the Grand Prix courses', () => {
  it('keeps old stamps without comparing their times', () => {
    const data = new Map<string, string>()
    const store = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    }
    const old = new Passport(store)
    const r = finish(1, [25000, 26000, 27000, 28000])
    r.cpu = [1, 2, 3]
    old.finish('snoqualmie', r)
    const book = new Passport(store, true)
    expect(book.count).toBe(1)
    expect(book.line('snoqualmie')).toContain('No time yet')
    r.karts[0].finish = 170_000
    expect(book.finish('falls', r)).toBe('best')
    expect(book.finish('lindsay', r)).toBe('first')
    expect(new Passport(store, true).stamps.get('snoqualmie')?.ms).toBe(170_000)
    // And the first engine still has its own time.
    expect(new Passport(store).stamps.get('snoqualmie')?.ms).toBe(25000)
    expect(new Passport(store).count).toBe(1)
  })
})
