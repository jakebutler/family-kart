// The whole Grand Tour without a picture: six real courses in a row, a careful
// beginner, a good driver and two computer drivers, from the first green light
// to the podium.
import { afterEach, expect, it, vi } from 'vitest'
import { Tally } from '../apps/host/gp-tally'
import { readTour, TourHost, tourRoute } from '../apps/host/tour'
import type { Input } from '../packages/contracts'
import * as gp from '../packages/gp'
import { createRace, HZ, raceMs, type Race } from '../packages/sim'
import { RunRecorder } from '../packages/sim/ghost'
import { MOST_RACES, POINTS } from '../packages/sim/tour'

afterEach(() => vi.restoreAllMocks())

/** Four karts on a real course, set up like the host does it. */
function field(key: string, seed: number) {
  const race = createRace([0, 1, 2, 3], seed)
  race.difficulty = 'easy'
  race.cpu = [1, 3]
  gp.initGp(race, gp.compileTrack(gp.COURSES[key]), {
    klass: 'rally',
    laps: 3,
    hazards: true,
    tune: gp.defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [true, true, true, true],
    cornering: 0,
  })
  return race
}

/** Seat 0 answers a quarter of a second late and forgets the items. */
function family() {
  const late: Input[] = []
  return (race: Race) => {
    const inputs = new Map<number, Input>()
    for (const { seat } of race.karts)
      inputs.set(seat, gp.gpBot(race, seat, seat === 2 ? 'normal' : 'easy'))
    late.push({ ...inputs.get(0)!, use: false })
    inputs.set(0, late.length > 15 ? late.shift()! : late[0])
    return inputs
  }
}

it('runs six races from the first green light to the podium', async () => {
  // The same cup every time: a test must not depend on luck.
  const real = crypto.getRandomValues.bind(crypto)
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((list) =>
    list instanceof Uint32Array
      ? list.map((_, i) => 11 + i)
      : real(list as never),
  )
  let header: unknown = null
  let rows: unknown[] = []
  const store = (async (change?: any) => {
    if (change) {
      header = structuredClone(change.next)
      if (!header) rows = []
      if (change.result) rows.push(structuredClone(change.result))
    }
    return header ? readTour(structuredClone(header), rows) : null
  }) as unknown as ConstructorParameters<typeof TourHost>[0]
  let cup = new TourHost(store)
  await cup.start('tour', tourRoute('tour', false), 'easy', true, null)
  expect(cup.count).toBe(MOST_RACES)

  for (let n = 1; n <= MOST_RACES; n++) {
    expect(cup.label).toBe(`Race ${n} of ${MOST_RACES}`)
    const key = cup.key!
    const race = field(key, await cup.begin(null))
    const tally = new Tally()
    const drive = family()
    while (!race.done && race.tick < HZ * 480) {
      gp.stepGp(race, drive(race))
      tally.update(race)
    }
    expect(race.done, key + ' ends').toBe(true)
    // Nobody is sent home while still driving, not even the beginner.
    for (const k of race.karts) expect(k.finish, key + k.seat).not.toBeNull()
    const times = race.karts.map((k) => k.finish!)
    expect(Math.min(...times)).toBeGreaterThan(120_000)
    expect(Math.max(...times)).toBeLessThan(300_000)
    await cup.commit(race, [0, 2], tally.deeds)
    if (n === 1) expect(cup.table.map((s) => s.moved)).toEqual([0, 0, 0, 0])
    // Every points table adds up, and the lid may close at any time.
    const total = cup.table.reduce((sum, s) => sum + s.total, 0)
    expect(total).toBe(n * POINTS.reduce((a, b) => a + b))
    cup = new TourHost(store)
    await cup.load()
    expect(cup.completed).toBe(n)
  }

  expect(cup.finished).toBe(true)
  const { table, awards } = cup
  expect(table).toHaveLength(4)
  expect(new Set(awards.map((a) => a.title)).size).toBe(4)
})

it('measures a race like a time trial, from the green light', () => {
  const race = field('falls', 7)
  const recorder = new RunRecorder(2)
  const drive = family()
  expect(raceMs(race)).toBe(0)
  while (race.gp!.flow === 'countdown') {
    expect(raceMs(race)).toBe(0)
    gp.stepGp(race, drive(race))
  }
  expect(raceMs(race)).toBeLessThan(100)
  while (!race.done) {
    gp.stepGp(race, drive(race))
    recorder.update(race)
  }
  const { finish } = race.karts.find((k) => k.seat === 2)!
  expect(recorder.ms).toBe(finish)
  expect(finish).toBeLessThan(raceMs(race))
})
